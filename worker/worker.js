/* 语镜 · 法语表达生成 Worker
   部署：Cloudflare Workers，绑定 Workers AI（binding 名 AI）
   接口：POST /  { zh, context }  → { ok, model, data:{ title, variants[], caution } }
   GET  /  → 健康检查 */

const ALLOW = ['https://zanderh-code.github.io', 'http://localhost:8123', 'http://127.0.0.1:8123'];
const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const FALLBACK = '@cf/meta/llama-3.1-8b-instruct';
const N = String.fromCharCode(10);
const MAX_ZH = 400;

const CTX = {
  casual: '日常闲聊，像跟熟人说话',
  social: '朋友聚会，活泼夸张',
  formal: '工作或不太熟的人，礼貌克制',
  affectionate: '对亲近的人或宠物，亲昵'
};

function corsHeaders(origin) {
  return {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': origin || '*',
    'access-control-allow-methods': 'POST, GET, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    'vary': 'origin'
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: corsHeaders(origin)
  });
}

function systemPrompt() {
  return [
    '你是住在巴黎多年的中法双语写作教练，帮中文母语者说出真正地道的法语。',
    '服务对象：一位 ENFJ/ENTJ、九型 2w3 的中文母语者。她在正式场合礼貌、温柔、克制；在朋友聚会里活泼、大胆、放得开。她要能脱口而出，不要直译腔。',
    '工作规则：',
    '1. 先判断中文的真实意图、情绪和场合，再想法国人在这个情境里会怎么说。',
    '2. 绝不逐字翻译。熟语、昵称、抱怨、亲昵、客套，都优先找法语里对应的说法；找不到就换一种自然说法，不要造词，不要生造习语。',
    '3. 给三个语域版本：casual（日常自然）、social（聚会活泼，可夸张、可用口语感叹）、formal（礼貌克制，适合工作和不熟的人）。',
    '4. 如果中文是在对宠物或很亲近的人说话，再加一条 context 为 affectionate 的亲昵版本。',
    '5. 不用粗俗或冒犯性词汇，除非中文原文本身如此；也不要过度书面化。',
    '6. 每条 note 用中文写一句：为什么这么说、和直译差在哪、什么场合别用。',
    '7. patterns 给 2 到 3 个能带走的固定搭配或句型：form 写成法语结构（可带一个简短中文说明），meaning 用中文解释，example 用这句里的真实片段。',
    '8. french 字段只放可直接说出口的法语，不要加引号、不要加中文、不要解释。',
    '格式要求：只输出一个 JSON 对象，不要 markdown，不要代码块，不要任何多余文字。',
    'JSON 结构：title（字符串，中文小标题）；variants（数组，恰好三项，context 依次为 casual、social、formal，若适用再加 affectionate；每项含 context、label、french、note、patterns；patterns 是数组，每项含 form、meaning、example）；caution（可选字符串，写使用禁忌或歧义提醒）。',
    '如果中文有歧义，按最常见的日常意思处理，并在 caution 里说明。'
  ].join(N);
}

function userPrompt(zh, ctxLabel) {
  return '中文原意：' + zh + N + '想要的场合：' + ctxLabel + N + '请只输出 JSON。';
}

function extractText(res) {
  if (!res) return '';
  if (typeof res === 'string') return res;
  if (res.response) return res.response;
  if (res.choices && res.choices[0] && res.choices[0].message) {
    return res.choices[0].message.content || '';
  }
  return '';
}

function parseJson(text) {
  let t = String(text || '').trim();
  const fence = String.fromCharCode(96, 96, 96);
  if (t.indexOf(fence) === 0) {
    t = t.slice(3);
    if (t.indexOf('json') === 0) t = t.slice(4);
    const end = t.lastIndexOf(fence);
    if (end > 0) t = t.slice(0, end);
    t = t.trim();
  }
  const a = t.indexOf('{');
  const b = t.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try {
    return JSON.parse(t.slice(a, b + 1));
  } catch (e) {
    return null;
  }
}

function str(v) {
  return typeof v === 'string' ? v.trim() : '';
}

function normalize(raw) {
  const out = { title: str(raw.title) || '你的说法', variants: [], caution: str(raw.caution) };
  const list = Array.isArray(raw.variants) ? raw.variants : [];
  const order = ['casual', 'social', 'formal', 'affectionate'];
  for (const key of order) {
    const v = list.find(function (x) {
      return x && String(x.context).toLowerCase() === key;
    }) || (key === 'casual' ? list[0] : null);
    if (!v) continue;
    const fr = str(v.french);
    if (!fr) continue;
    const pats = Array.isArray(v.patterns) ? v.patterns : [];
    out.variants.push({
      context: key,
      label: str(v.label) || key,
      french: fr,
      note: str(v.note),
      patterns: pats.filter(function (p) { return p && str(p.form); }).map(function (p) {
        return { form: str(p.form), meaning: str(p.meaning), example: str(p.example) };
      }).slice(0, 3)
    });
  }
  return out;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const isAllowed = origin === '' || origin === 'null' || ALLOW.indexOf(origin) >= 0;

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(isAllowed ? origin : '') });
    }
    if (!isAllowed) return json({ ok: false, error: 'origin not allowed' }, 403, '');
    if (request.method === 'GET') {
      return json({ ok: true, service: 'yujing-fr', model: MODEL }, 200, origin);
    }
    if (request.method !== 'POST') {
      return json({ ok: false, error: 'method not allowed' }, 405, origin);
    }

    let body = null;
    try {
      body = await request.json();
    } catch (e) {
      body = null;
    }
    if (!body) return json({ ok: false, error: 'invalid json' }, 400, origin);

    const zh = String(body.zh || '').trim();
    if (!zh) return json({ ok: false, error: 'missing zh' }, 400, origin);
    if (zh.length > MAX_ZH) return json({ ok: false, error: 'too long' }, 400, origin);

    const ctx = CTX[body.context] ? body.context : 'casual';
    const messages = [
      { role: 'system', content: systemPrompt() },
      { role: 'user', content: userPrompt(zh, CTX[ctx]) }
    ];

    let text = '';
    let used = MODEL;
    try {
      text = extractText(await env.AI.run(MODEL, {
        messages: messages,
        max_tokens: 1100,
        temperature: 0.6
      }));
    } catch (e) {
      text = '';
    }
    if (!text) {
      used = FALLBACK;
      try {
        text = extractText(await env.AI.run(FALLBACK, {
          messages: messages,
          max_tokens: 1100,
          temperature: 0.6
        }));
      } catch (e) {
        text = '';
      }
    }
    if (!text) return json({ ok: false, error: 'generation failed' }, 502, origin);

    const parsed = parseJson(text);
    if (!parsed) {
      return json({ ok: false, error: 'model returned bad json', raw: text.slice(0, 700) }, 502, origin);
    }
    const data = normalize(parsed);
    if (!data.variants.length) {
      return json({ ok: false, error: 'empty variants', raw: text.slice(0, 700) }, 502, origin);
    }
    return json({ ok: true, model: used, data: data }, 200, origin);
  }
};

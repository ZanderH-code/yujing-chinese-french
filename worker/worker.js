/* 语镜 · 法语表达生成 Worker
   Cloudflare Workers + Workers AI（binding: AI）
   POST / { zh, context } → { ok, model, data }
   POST /api/tts { text } → audio/mpeg（法语朗读，按文本缓存 30 天） */

const ALLOW = ['https://zanderh-code.github.io', 'http://localhost:8123', 'http://127.0.0.1:8123'];
const MODEL = '@cf/qwen/qwen3.8-27b';
const FALLBACK = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const N = String.fromCharCode(10);

const CTX = {
  casual: '日常闲聊，像跟熟人说话',
  social: '朋友聚会，活泼夸张',
  formal: '工作或不太熟的人，礼貌克制',
  affectionate: '对亲近的人或宠物，亲昵'
};

const SYS = [
  '你是常驻巴黎的中法双语写作教练，帮中文母语者说出地道法语。',
  '用户：ENFJ/ENTJ、九型 2w3。正式场合礼貌温柔克制，朋友聚会活泼大胆放得开，要能脱口而出。',
  '规则：',
  '1. 先判断中文的真实意图和场合，再想法国人在这个情境里会怎么说；绝不逐字翻译。',
  '2. 熟语、昵称、抱怨、客套，优先找法语里真实存在的对应说法；找不到就用法国人真会说的自然说法描述，不要硬翻，不要造词。',
  '3. 不要保留中文的字面意象。例：称呼宠物亲昵时，不要出现 sale、puant 这类直译的“臭”。',
  '4. variants 必须是数组，严格包含三个对象，context 依次为 casual、social、formal；如果是在对宠物或极亲近的人说话，再加第四个 affectionate。',
  '5. 每条 french 是一句能直接说出口的法语，短、口语、自然；不要加引号，不要夹中文。',
  '6. note 用中文一句话说清：为什么这样说、和直译差在哪、什么时候别用。',
  '7. patterns 给 2 到 3 个能带走的搭配或句型，每项是对象：form（法语结构，可带简短中文提示）、meaning（中文解释）、example（本句里的片段）。',
  '8. 只输出一个 JSON 对象：title（中文小标题）、variants、caution（可选）。不要 markdown，不要代码块。',
  '示例（学风格，不要照抄）：输入「今天天儿可真冷啊，我想吃点热乎的东西！」→ casual 用 Il fait un froid de canard aujourd’hui ! J’ai envie de manger un truc bien chaud.；social 用 Brrr, il caille aujourd’hui ! J’ai trop envie d’un bon truc bien chaud.；formal 用 Il fait vraiment froid aujourd’hui. J’aimerais manger quelque chose de bien chaud.'
].join(N);

function cors(origin) {
  return {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': origin || '*',
    'access-control-allow-methods': 'POST, GET, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    'vary': 'origin'
  };
}

function out(data, status, origin) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: cors(origin) });
}

function textOf(res) {
  if (!res) return '';
  let v = '';
  if (typeof res === 'string') v = res;
  else if (res.choices && res.choices[0] && res.choices[0].message) v = res.choices[0].message.content;
  else if (typeof res.response === 'string') v = res.response;
  else if (res.response) v = res.response;
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) {
    return v.map(function (p) {
      return typeof p === 'string' ? p : (p && (p.text || p.content)) || '';
    }).join('');
  }
  if (v && typeof v === 'object') {
    try { return JSON.stringify(v); } catch (e) { return ''; }
  }
  return '';
}

function parse(text) {
  const t = String(text || '').trim();
  const a = t.indexOf('{');
  const b = t.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
}

function s(v) { return typeof v === 'string' ? v.trim() : ''; }

function patsOf(list) {
  if (!Array.isArray(list)) return [];
  return list.map(function (p) {
    if (typeof p === 'string') return { form: p.trim(), meaning: '', example: '' };
    if (!p) return null;
    return { form: s(p.form) || s(p.pattern), meaning: s(p.meaning), example: s(p.example) };
  }).filter(function (p) { return p && p.form; }).slice(0, 3);
}

function clean(raw) {
  const ORDER = ['casual', 'social', 'formal', 'affectionate'];
  let list = [];
  if (Array.isArray(raw.variants)) {
    list = raw.variants;
  } else if (raw.variants && typeof raw.variants === 'object') {
    list = Object.keys(raw.variants).map(function (k) {
      const v = raw.variants[k] || {};
      if (!v.context) v.context = k;
      return v;
    });
  }
  const out = { title: s(raw.title) || '你的说法', variants: [], caution: s(raw.caution) };
  for (const key of ORDER) {
    const v = list.find(function (x) { return x && String(x.context || '').toLowerCase() === key; });
    if (!v || !s(v.french)) continue;
    out.variants.push({
      context: key,
      label: s(v.label) || key,
      french: s(v.french),
      note: s(v.note),
      patterns: patsOf(v.patterns)
    });
  }
  if (!out.variants.length) {
    list.slice(0, 3).forEach(function (v, i) {
      if (!v || !s(v.french)) return;
      out.variants.push({
        context: ORDER[i] || 'casual',
        label: s(v.label) || ORDER[i] || 'casual',
        french: s(v.french),
        note: s(v.note),
        patterns: patsOf(v.patterns)
      });
    });
  }
  return out;
}

/* 法语朗读：短句转 mp3，按文本缓存 30 天，避免重复消耗 */
async function tts(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 220);
  if (!clean) throw new Error('empty text');

  const key = new Request('https://tts.yujing.local/fr?q=' + encodeURIComponent(clean));
  const cache = caches.default;
  const hit = await cache.match(key);
  if (hit) return hit;

  const url = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=fr&ttsspeed=0.9&q=' + encodeURIComponent(clean);
  const upstream = await fetch(url, {
    headers: {
      'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      'referer': 'https://translate.google.com/'
    }
  });
  if (!upstream.ok || !upstream.body) throw new Error('tts upstream ' + upstream.status);

  const resp = new Response(upstream.body, {
    status: 200,
    headers: {
      'content-type': 'audio/mpeg',
      'cache-control': 'public, max-age=2592000',
      'access-control-allow-origin': '*'
    }
  });
  await cache.put(key, resp.clone());
  return resp;
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (err) {
      const msg = String((err && err.stack) || err);
      return new Response(JSON.stringify({ ok: false, error: 'worker exception', detail: msg.slice(0, 300) }), {
        status: 500,
        headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' }
      });
    }
  }
};

async function handle(request, env) {
  const path = new URL(request.url).pathname.replace(/\/+$/, '');
  const origin = request.headers.get('Origin') || '';
  const ok = origin === '' || origin === 'null' || ALLOW.indexOf(origin) >= 0;
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(ok ? origin : '') });
  if (!ok) return out({ ok: false, error: 'origin not allowed' }, 403, '');
  if (request.method === 'GET') return out({ ok: true, model: MODEL, tts: true }, 200, origin);
  if (request.method !== 'POST') return out({ ok: false, error: 'method not allowed' }, 405, origin);

  let body = null;
  try { body = await request.json(); } catch (e) { body = null; }
  if (!body) return out({ ok: false, error: 'invalid json' }, 400, origin);

  if (path === '/api/tts') {
    try {
      return await tts(body.text);
    } catch (e) {
      return out({ ok: false, error: 'tts failed', detail: String(e).slice(0, 160) }, 502, origin);
    }
  }

  const zh = String(body.zh || '').trim();
  if (!zh) return out({ ok: false, error: 'missing zh' }, 400, origin);
  if (zh.length > 400) return out({ ok: false, error: 'too long' }, 400, origin);

  const ctx = CTX[body.context] ? body.context : 'casual';
  const messages = [
    { role: 'system', content: SYS },
    { role: 'user', content: '中文原意：' + zh + N + '想要的场合：' + ctx + '（' + CTX[ctx] + '）' + N + 'context 字段请用英文键名 casual / social / formal / affectionate。请只输出 JSON。' }
  ];

  let text = '';
  let used = MODEL;
  let detail = '';

  try {
    text = textOf(await env.AI.run(MODEL, {
      messages: messages,
      max_tokens: 1100,
      temperature: 0.5,
      chat_template_kwargs: { enable_thinking: false }
    }));
  } catch (e) {
    detail = String(e).slice(0, 160);
    text = '';
  }

  if (!text) {
    used = FALLBACK;
    try {
      text = textOf(await env.AI.run(FALLBACK, { messages: messages, max_tokens: 1100, temperature: 0.5 }));
    } catch (e) {
      detail = (detail + ' | ' + String(e)).slice(0, 260);
      text = '';
    }
  }

  if (!text) return out({ ok: false, error: 'generation failed', detail: detail }, 502, origin);

  const parsed = parse(text);
  if (!parsed) return out({ ok: false, error: 'bad json', raw: String(text).slice(0, 400) }, 502, origin);

  const result = clean(parsed);
  if (!result.variants.length) return out({ ok: false, error: 'empty variants', raw: String(text).slice(0, 400) }, 502, origin);

  return out({ ok: true, model: used, data: result }, 200, origin);
}



const ALLOW = ['https://zanderh-code.github.io', 'http://localhost:8123', 'http://127.0.0.1:8123'];
const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const FALLBACK = '@cf/meta/llama-3.1-8b-instruct';
const N = String.fromCharCode(10);
const MAX_ZH = 400;

const CTX = {
  casual: '\u65e5\u5e38\u95f2\u804a\uff0c\u50cf\u8ddf\u719f\u4eba\u8bf4\u8bdd',
  social: '\u670b\u53cb\u805a\u4f1a\uff0c\u6d3b\u6cfc\u5938\u5f20',
  formal: '\u5de5\u4f5c\u6216\u4e0d\u592a\u719f\u7684\u4eba\uff0c\u793c\u8c8c\u514b\u5236',
  affectionate: '\u5bf9\u4eb2\u8fd1\u7684\u4eba\u6216\u5ba0\u7269\uff0c\u4eb2\u6635'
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
    '\u4f60\u662f\u4f4f\u5728\u5df4\u9ece\u591a\u5e74\u7684\u4e2d\u6cd5\u53cc\u8bed\u5199\u4f5c\u6559\u7ec3\uff0c\u5e2e\u4e2d\u6587\u6bcd\u8bed\u8005\u8bf4\u51fa\u771f\u6b63\u5730\u9053\u7684\u6cd5\u8bed\u3002',
    '\u670d\u52a1\u5bf9\u8c61\uff1a\u4e00\u4f4d ENFJ/ENTJ\u3001\u4e5d\u578b 2w3 \u7684\u4e2d\u6587\u6bcd\u8bed\u8005\u3002\u5979\u5728\u6b63\u5f0f\u573a\u5408\u793c\u8c8c\u3001\u6e29\u67d4\u3001\u514b\u5236\uff1b\u5728\u670b\u53cb\u805a\u4f1a\u91cc\u6d3b\u6cfc\u3001\u5927\u80c6\u3001\u653e\u5f97\u5f00\u3002\u5979\u8981\u80fd\u8131\u53e3\u800c\u51fa\uff0c\u4e0d\u8981\u76f4\u8bd1\u8154\u3002',
    '\u5de5\u4f5c\u89c4\u5219\uff1a',
    '1. \u5148\u5224\u65ad\u4e2d\u6587\u7684\u771f\u5b9e\u610f\u56fe\u3001\u60c5\u7eea\u548c\u573a\u5408\uff0c\u518d\u60f3\u6cd5\u56fd\u4eba\u5728\u8fd9\u4e2a\u60c5\u5883\u91cc\u4f1a\u600e\u4e48\u8bf4\u3002',
    '2. \u7edd\u4e0d\u9010\u5b57\u7ffb\u8bd1\u3002\u719f\u8bed\u3001\u6635\u79f0\u3001\u62b1\u6028\u3001\u4eb2\u6635\u3001\u5ba2\u5957\uff0c\u90fd\u4f18\u5148\u627e\u6cd5\u8bed\u91cc\u5bf9\u5e94\u7684\u8bf4\u6cd5\uff1b\u627e\u4e0d\u5230\u5c31\u6362\u4e00\u79cd\u81ea\u7136\u8bf4\u6cd5\uff0c\u4e0d\u8981\u9020\u8bcd\uff0c\u4e0d\u8981\u751f\u9020\u4e60\u8bed\u3002',
    '3. \u7ed9\u4e09\u4e2a\u8bed\u57df\u7248\u672c\uff1acasual\uff08\u65e5\u5e38\u81ea\u7136\uff09\u3001social\uff08\u805a\u4f1a\u6d3b\u6cfc\uff0c\u53ef\u5938\u5f20\u3001\u53ef\u7528\u53e3\u8bed\u611f\u53f9\uff09\u3001formal\uff08\u793c\u8c8c\u514b\u5236\uff0c\u9002\u5408\u5de5\u4f5c\u548c\u4e0d\u719f\u7684\u4eba\uff09\u3002',
    '4. \u5982\u679c\u4e2d\u6587\u662f\u5728\u5bf9\u5ba0\u7269\u6216\u5f88\u4eb2\u8fd1\u7684\u4eba\u8bf4\u8bdd\uff0c\u518d\u52a0\u4e00\u6761 context \u4e3a affectionate \u7684\u4eb2\u6635\u7248\u672c\u3002',
    '5. \u4e0d\u7528\u7c97\u4fd7\u6216\u5192\u72af\u6027\u8bcd\u6c47\uff0c\u9664\u975e\u4e2d\u6587\u539f\u6587\u672c\u8eab\u5982\u6b64\uff1b\u4e5f\u4e0d\u8981\u8fc7\u5ea6\u4e66\u9762\u5316\u3002',
    '6. \u6bcf\u6761 note \u7528\u4e2d\u6587\u5199\u4e00\u53e5\uff1a\u4e3a\u4ec0\u4e48\u8fd9\u4e48\u8bf4\u3001\u548c\u76f4\u8bd1\u5dee\u5728\u54ea\u3001\u4ec0\u4e48\u573a\u5408\u522b\u7528\u3002',
    '7. patterns \u7ed9 2 \u5230 3 \u4e2a\u80fd\u5e26\u8d70\u7684\u56fa\u5b9a\u642d\u914d\u6216\u53e5\u578b\uff1aform \u5199\u6210\u6cd5\u8bed\u7ed3\u6784\uff08\u53ef\u5e26\u4e00\u4e2a\u7b80\u77ed\u4e2d\u6587\u8bf4\u660e\uff09\uff0cmeaning \u7528\u4e2d\u6587\u89e3\u91ca\uff0cexample \u7528\u8fd9\u53e5\u91cc\u7684\u771f\u5b9e\u7247\u6bb5\u3002',
    '8. french \u5b57\u6bb5\u53ea\u653e\u53ef\u76f4\u63a5\u8bf4\u51fa\u53e3\u7684\u6cd5\u8bed\uff0c\u4e0d\u8981\u52a0\u5f15\u53f7\u3001\u4e0d\u8981\u52a0\u4e2d\u6587\u3001\u4e0d\u8981\u89e3\u91ca\u3002',
    '\u683c\u5f0f\u8981\u6c42\uff1a\u53ea\u8f93\u51fa\u4e00\u4e2a JSON \u5bf9\u8c61\uff0c\u4e0d\u8981 markdown\uff0c\u4e0d\u8981\u4ee3\u7801\u5757\uff0c\u4e0d\u8981\u4efb\u4f55\u591a\u4f59\u6587\u5b57\u3002',
    'JSON \u7ed3\u6784\uff1atitle\uff08\u5b57\u7b26\u4e32\uff0c\u4e2d\u6587\u5c0f\u6807\u9898\uff09\uff1bvariants\uff08\u6570\u7ec4\uff0c\u6070\u597d\u4e09\u9879\uff0ccontext \u4f9d\u6b21\u4e3a casual\u3001social\u3001formal\uff0c\u82e5\u9002\u7528\u518d\u52a0 affectionate\uff1b\u6bcf\u9879\u542b context\u3001label\u3001french\u3001note\u3001patterns\uff1bpatterns \u662f\u6570\u7ec4\uff0c\u6bcf\u9879\u542b form\u3001meaning\u3001example\uff09\uff1bcaution\uff08\u53ef\u9009\u5b57\u7b26\u4e32\uff0c\u5199\u4f7f\u7528\u7981\u5fcc\u6216\u6b67\u4e49\u63d0\u9192\uff09\u3002',
    '\u5982\u679c\u4e2d\u6587\u6709\u6b67\u4e49\uff0c\u6309\u6700\u5e38\u89c1\u7684\u65e5\u5e38\u610f\u601d\u5904\u7406\uff0c\u5e76\u5728 caution \u91cc\u8bf4\u660e\u3002'
  ].join(N);
}

function userPrompt(zh, ctxLabel) {
  return '\u4e2d\u6587\u539f\u610f\uff1a' + zh + N + '\u60f3\u8981\u7684\u573a\u5408\uff1a' + ctxLabel + N + '\u8bf7\u53ea\u8f93\u51fa JSON\u3002';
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
  const out = { title: str(raw.title) || '\u4f60\u7684\u8bf4\u6cd5', variants: [], caution: str(raw.caution) };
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

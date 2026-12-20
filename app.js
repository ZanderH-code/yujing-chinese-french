(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const TAG_SOFT = {
    same: 'var(--green-soft)', near: 'var(--blue-soft)',
    trap: 'var(--amber-soft)', only: 'var(--purple-soft)'
  };

  /* ================= 语音 =================
     1) audio.js 里预生成的 mp3
     2) 没有预录音频的法语句子 → 请求 TTS Worker 现生成，按文本缓存
     3) 都不行 → 浏览器自带语音合成 */
  const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  let voices = [];
  const warned = {};

  const TTS_URL = 'https://yujing-tts.yujing-fr.workers.dev';
  const audioEl = document.getElementById('player') || new Audio();
  audioEl.preload = 'auto';
  const ttsCache = new Map();

  function audioUrl(lang, text) {
    if (typeof AUDIO_MAP === 'undefined') return null;
    const key = (lang.indexOf('zh') === 0 ? 'zh' : 'fr') + '|' + text;
    return AUDIO_MAP[key] || null;
  }

  function markPlaying(btn) {
    if (!btn || !btn.classList) return;
    btn.classList.add('speaking');
    window.clearTimeout(btn._speakTimer);
    btn._speakTimer = window.setTimeout(() => btn.classList.remove('speaking'), 900);
  }

  function playUrl(url, onFail) {
    try {
      audioEl.pause();
      audioEl.src = url;
      audioEl.currentTime = 0;
      const p = audioEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => { if (onFail) onFail(); });
      }
      return true;
    } catch (err) {
      return false;
    }
  }

  function loadVoices() { if (canSpeak) voices = speechSynthesis.getVoices() || []; }
  if (canSpeak) {
    loadVoices();
    if (typeof speechSynthesis.onvoiceschanged !== 'undefined') speechSynthesis.onvoiceschanged = loadVoices;
  }

  function pickVoice(lang) {
    const l = lang.toLowerCase();
    const base = l.split('-')[0];
    const norm = (v) => (v.lang || '').toLowerCase().replace('_', '-');
    return voices.find((v) => norm(v) === l)
      || voices.find((v) => norm(v).indexOf(base + '-') === 0)
      || voices.find((v) => norm(v).indexOf(base) === 0);
  }

  function ttsSpeak(text, lang) {
    if (!canSpeak) { toast('这句暂时没有音频'); return; }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      const v = pickVoice(lang);
      if (v) u.voice = v;
      u.rate = lang.indexOf('zh') === 0 ? 0.82 : 0.78;
      speechSynthesis.speak(u);
      if (!v && !warned[lang]) {
        warned[lang] = true;
        toast(lang.indexOf('zh') === 0
          ? '没找到中文语音包，已用系统默认声音试读'
          : '没找到法语语音包，已用系统默认声音试读');
      }
    } catch (err) {
      toast('这台设备暂时不能播放语音');
    }
  }

  function remoteTts(text, lang, btn) {
    if (btn && btn.classList) btn.classList.add('is-loading');
    fetch(TTS_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: text })
    }).then((r) => {
      if (!r.ok) throw new Error('tts ' + r.status);
      return r.blob();
    }).then((blob) => {
      const url = URL.createObjectURL(blob);
      ttsCache.set(text, url);
      playUrl(url, () => ttsSpeak(text, lang));
    }).catch(() => {
      ttsSpeak(text, lang);
    }).finally(() => {
      if (btn && btn.classList) btn.classList.remove('is-loading');
    });
  }

  function speak(text, lang, btn) {
    markPlaying(btn);
    const zh = lang.indexOf('zh') === 0;
    const local = audioUrl(lang, text);
    if (local) { playUrl(local, () => ttsSpeak(text, lang)); return; }
    if (zh) { ttsSpeak(text, lang); return; }
    if (ttsCache.has(text)) { playUrl(ttsCache.get(text), () => ttsSpeak(text, lang)); return; }
    remoteTts(text, lang, btn);
  }

  /* 全局试听按钮 */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-play]');
    if (b) speak(b.dataset.play, b.dataset.lang || 'fr-FR', b);
  });

  /* ================= 详情抽屉 ================= */
  const sheet = $('#sheet');
  const backdrop = $('#sheetBackdrop');

  function openSheet(html) {
    $('#sheetBody').innerHTML = html;
    sheet.hidden = false;
    backdrop.hidden = false;
    sheet.scrollTop = 0;
    requestAnimationFrame(() => {
      sheet.classList.add('open');
      backdrop.classList.add('open');
    });
    document.body.style.overflow = 'hidden';
  }
  function closeSheet() {
    sheet.classList.remove('open');
    backdrop.classList.remove('open');
    document.body.style.overflow = '';
    window.setTimeout(() => { sheet.hidden = true; backdrop.hidden = true; }, 300);
  }
  backdrop.addEventListener('click', closeSheet);
  $('#sheetClose').addEventListener('click', closeSheet);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });

  function sayBtn(code, text, sub) {
    const zh = code.indexOf('zh') === 0;
    return '<button class="say ' + (zh ? 'zh' : 'fr') + '" data-play="' + esc(text) + '" data-lang="' + code + '">'
      + '<span class="say-lang">' + (zh ? '中' : '法') + '</span>'
      + '<span class="say-txt"><span class="say-t">' + esc(text) + '</span>'
      + (sub ? '<span class="say-ipa">' + esc(sub) + '</span>' : '') + '</span>'
      + '<span class="tri">▶</span></button>';
  }

  /* ================= ① 音系地图 ================= */
  const MAPS = [
    { sel: '#gridZhInitials', code: 'zh-CN', list: ZH_INITIALS, kind: '声母' },
    { sel: '#gridZhFinals', code: 'zh-CN', list: ZH_FINALS, kind: '韵母' },
    { sel: '#gridFrConsonants', code: 'fr-FR', list: FR_CONSONANTS, kind: '辅音' },
    { sel: '#gridFrVowels', code: 'fr-FR', list: FR_VOWELS, kind: '元音' }
  ];

  function openPhoneme(item, code, kind) {
    const tag = TAGS[item.tag];
    const zh = code.indexOf('zh') === 0;
    let html = '<div class="sh-top"><span class="sh-sym">' + esc(item.s) + '</span>'
      + '<span class="sh-ipa">[' + esc(item.ipa) + ']</span></div>'
      + '<div class="sh-meta">'
      + '<span class="sh-chip">' + kind + ' · ' + (zh ? '普通话' : '法语') + '</span>'
      + (item.place ? '<span class="sh-chip">' + item.place + '</span>' : '')
      + (item.manner ? '<span class="sh-chip">' + item.manner + '</span>' : '')
      + '<span class="sh-chip" style="background:' + TAG_SOFT[item.tag] + ';color:' + tag.color + '">' + tag.label + '</span>'
      + '</div>';
    if (item.hint) html += '<div class="sh-hint"><b>对照</b>' + esc(item.hint) + '</div>';
    if (item.note) html += '<p class="sh-note">' + esc(item.note) + '</p>';
    html += '<p class="sh-sec">例</p><div class="sh-ex">'
      + item.ex.map((e) => sayBtn(code, e.t, e.r)).join('') + '</div>';
    openSheet(html);
  }

  MAPS.forEach((m) => {
    const el = $(m.sel);
    el.innerHTML = m.list.map((x, i) =>
      '<button class="ph" data-tag="' + x.tag + '" data-i="' + i + '" aria-label="' + esc(x.s + ' [' + x.ipa + ']') + '">'
      + '<span class="dot"></span><span class="sym">' + esc(x.s) + '</span>'
      + '<span class="ipa">[' + esc(x.ipa) + ']</span></button>'
    ).join('');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('.ph');
      if (b) openPhoneme(m.list[Number(b.dataset.i)], m.code, m.kind);
    });
  });

  $('#mapFilters').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    $$('#mapFilters .chip').forEach((c) => c.classList.toggle('is-on', c === chip));
    const tag = chip.dataset.tag;
    $$('.maps .ph').forEach((p) => p.classList.toggle('dim', tag !== 'all' && p.dataset.tag !== tag));
  });

  /* ================= ② 对照与陷阱 ================= */
  function bridgeSide(obj, code, text) {
    const zh = code.indexOf('zh') === 0;
    const inner = '<span class="say-lang">' + (zh ? '中' : '法') + '</span>'
      + '<span class="say-txt"><span class="say-t">' + esc(obj.t) + '</span>'
      + (obj.ipa ? '<span class="say-ipa">' + esc(obj.ipa) + '</span>' : '') + '</span>';
    if (text) {
      return '<button class="say ' + (zh ? 'zh' : 'fr') + '" data-play="' + esc(text) + '" data-lang="' + code + '">'
        + inner + '<span class="tri">▶</span></button>';
    }
    return '<div class="say ' + (zh ? 'zh' : 'fr') + '" style="cursor:default">' + inner + '</div>';
  }

  $('#bridgeList').innerHTML = BRIDGES.map((b, i) => {
    const say = BRIDGE_SAY[b.id] || {};
    return '<article class="bridge" data-verdict="' + b.verdict + '">'
      + '<div class="bridge-head"><span class="bridge-no">' + String(i + 1).padStart(2, '0') + '</span>'
      + '<h3>' + esc(b.title) + '</h3>'
      + '<span class="badge ' + b.verdict + '">' + TAGS[b.verdict].label + '</span></div>'
      + '<div class="compare">'
      + bridgeSide(b.zh, 'zh-CN', say.zh)
      + '<span class="vs">⇄</span>'
      + bridgeSide(b.fr, 'fr-FR', say.fr)
      + '</div>'
      + '<p class="body">' + b.body + '</p>'
      + '<p class="drill"><b>练</b>' + b.drill + '</p>'
      + '</article>';
  }).join('');

  $('#bridgeFilters').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    $$('#bridgeFilters .chip').forEach((c) => c.classList.toggle('is-on', c === chip));
    const f = chip.dataset.filter;
    $$('#bridgeList .bridge').forEach((el) => {
      el.classList.toggle('hide', f !== 'all' && el.dataset.verdict !== f);
    });
  });

  /* ================= ③ 声调 ================= */
  const toneList = $('#toneList');
  toneList.innerHTML = TONES.map((t, i) =>
    '<button class="tone-row" data-i="' + i + '">'
    + '<span class="tone-name"><b>' + t.name + '</b><span>' + t.contour + '</span></span>'
    + '<svg viewBox="0 0 120 100" aria-hidden="true"><path d="' + t.path + '"/></svg>'
    + '<span class="tone-char"><b>' + t.t + '</b><i>' + t.r + '</i><em>' + t.desc + '</em></span>'
    + '</button>'
  ).join('');
  toneList.addEventListener('click', (e) => {
    const row = e.target.closest('.tone-row');
    if (row) speak(TONES[Number(row.dataset.i)].t, 'zh-CN', row.querySelector('.tone-char') || row);
  });

  /* ================= ④ 拼写解码 ================= */
  const GROUPS = ['元音组合', '辅音', '词尾', '连诵'];
  $('#spellList').innerHTML = GROUPS.map((g) => {
    const rows = SPELLING.filter((x) => x.group === g).map((r) => {
      const first = r.ex.split(/\s*[·\/]\s*/)[0];
      return '<div class="spell-row">'
        + '<span class="spell-form">' + esc(r.form) + '</span>'
        + '<span class="spell-ipa">' + esc(r.ipa) + '</span>'
        + '<span class="spell-ex"><button class="spell-play" data-play="' + esc(first) + '" data-lang="fr-FR" aria-label="试听 ' + esc(first) + '">▶</button>'
        + '<span>' + esc(r.ex) + '</span><i>' + esc(r.exipa) + '</i></span>'
        + (r.note ? '<span class="spell-note">' + esc(r.note) + '</span>' : '')
        + '</div>';
    }).join('');
    return '<div class="spell-group" data-group="' + g + '"><h3>' + g + '</h3><div class="spell-grid">' + rows + '</div></div>';
  }).join('');

  $('#spellFilters').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    $$('#spellFilters .chip').forEach((c) => c.classList.toggle('is-on', c === chip));
    const g = chip.dataset.group;
    $$('#spellList .spell-group').forEach((el) => el.classList.toggle('hide', g !== 'all' && el.dataset.group !== g));
  });

  /* ================= ⑤ 听辨练习 ================= */
  const quiz = { list: [], idx: 0, score: 0, answer: 'a', locked: false, started: false };

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function quizLang(q) { return q.lang === 'zh' ? 'zh-CN' : 'fr-FR'; }

  function quizPlay() {
    const q = quiz.list[quiz.idx];
    if (q) speak(q[quiz.answer].t, quizLang(q), $('#quizPlay'));
  }

  function quizStart() {
    quiz.started = true;
    quiz.list = shuffle(QUIZ).slice(0, 8);
    quiz.idx = 0;
    quiz.score = 0;
    $('#quizResult').hidden = true;
    $('#quizResult').innerHTML = '';
    quizRender();
  }

  function quizRender() {
    const q = quiz.list[quiz.idx];
    quiz.locked = false;
    $('.quiz').classList.remove('done');
    quiz.answer = Math.random() < 0.5 ? 'a' : 'b';
    const order = quiz.answer === 'a' ? ['a', 'b'] : ['b', 'a'];

    $('#quizProgress').textContent = '第 ' + (quiz.idx + 1) + ' / ' + quiz.list.length + ' 题';
    $('#quizScore').textContent = quiz.score + ' 分';
    $('#quizHint').textContent = '点播放，你听到的是哪一个？';
    $('#quizFb').innerHTML = '';
    $('#quizOptions').innerHTML = order.map((k) =>
      '<button class="opt" data-k="' + k + '"><b>' + esc(q[k].t) + '</b><span></span></button>'
    ).join('');

    quizPlay();
  }

  $('#quizPlay').addEventListener('click', quizPlay);

  $('#quizOptions').addEventListener('click', (e) => {
    const btn = e.target.closest('.opt');
    if (!btn || quiz.locked) return;
    quiz.locked = true;

    const q = quiz.list[quiz.idx];
    const chosen = btn.dataset.k;
    const right = chosen === quiz.answer;
    if (right) quiz.score++;

    $$('#quizOptions .opt').forEach((b) => {
      b.disabled = true;
      const k = b.dataset.k;
      b.querySelector('span').textContent = q[k].ipa;
      if (k === quiz.answer) b.classList.add('correct');
      else if (k === chosen) b.classList.add('wrong');
      else b.classList.add('dim');
    });

    const target = q[quiz.answer];
    const other = q[quiz.answer === 'a' ? 'b' : 'a'];
    const last = quiz.idx === quiz.list.length - 1;

    $('#quizFb').innerHTML =
      '<div class="fb-row">'
      + '<span class="verdict ' + (right ? 'ok' : 'no') + '">' + (right ? '✓ 听对了' : '✗ 没听出来') + '</span>'
      + '<span>' + (right ? '' : '正确答案是 <b>' + esc(target.t) + '</b> ' + esc(target.ipa) + '。') + '</span>'
      + '<button class="quiz-next">' + (last ? '看成绩' : '下一题') + '</button>'
      + '</div>'
      + '<p style="margin:8px 0 0;color:var(--ink-3)">' + esc(q.tip)
      + '（' + esc(target.t) + ' ' + esc(target.ipa) + ' / ' + esc(other.t) + ' ' + esc(other.ipa) + '）</p>';

    $('#quizScore').textContent = quiz.score + ' 分';
    $('#quizFb').querySelector('.quiz-next').addEventListener('click', () => {
      if (last) quizFinish();
      else { quiz.idx++; quizRender(); }
    });
  });

  function quizFinish() {
    const n = quiz.score;
    const total = quiz.list.length;
    let msg;
    if (n === total) msg = '耳朵已经完全分清了。可以去「对照与陷阱」挑一个还没练熟的组合读几遍。';
    else if (n >= total - 2) msg = '很稳，只差一点。把错的那两组再听一遍。';
    else if (n >= total / 2) msg = '方向对了。回到「对照与陷阱」把橙色那几张看一遍，再回来。';
    else msg = '先别急。回到「音系地图」把橙色和紫色的卡各听几次——分清之后再练。';

    $('.quiz').classList.add('done');
    $('#quizHint').textContent = '这一轮结束了。';
    $('#quizProgress').textContent = '完成';
    $('#quizOptions').innerHTML = '';
    $('#quizFb').innerHTML = '';
    const res = $('#quizResult');
    res.hidden = false;
    res.innerHTML = '<div class="big">' + n + '<span style="font-size:22px;color:var(--ink-3)"> / ' + total + '</span></div>'
      + '<p>' + msg + '</p>'
      + '<button class="quiz-again">再来一轮</button>';
    res.querySelector('.quiz-again').addEventListener('click', quizStart);
  }

  /* ================= ⑥ 个人语料库 ================= */
  const CORPUS_KEY = 'yujing.personal-corpus.v1';
  const AI_URL = 'https://yujing-ai.yujing-fr.workers.dev';
  const corpusInput = $('#corpusInput');
  const corpusFrench = $('#corpusFrench');

  let corpusItems = readCorpus();
  let corpusContext = 'casual';
  let current = null;   // { id, title, zh, variants, source, caution, model }
  let view = null;      // 当前显示的 variant
  let genToken = 0;
  let genTimer = 0;
  let elapsedTimer = 0;
  let aiBusy = false;

  function readCorpus() {
    try {
      const saved = localStorage.getItem(CORPUS_KEY);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) { /* 本地数据损坏时回到示例 */ }
    return JSON.parse(JSON.stringify(SEED_CORPUS));
  }

  function writeCorpus() {
    try {
      localStorage.setItem(CORPUS_KEY, JSON.stringify(corpusItems));
      renderShelf();
      return true;
    } catch (err) {
      toast('浏览器没有可用的本地储存空间');
      return false;
    }
  }

  function norm(s) {
    return String(s || '').toLowerCase().replace(/[\s，。！？、；：,.!?;:「」『』“”‘’"']/g, '');
  }

  function matchCorpus(text) {
    const q = norm(text);
    if (!q) return null;
    let best = null;
    let score = 0;
    for (const item of corpusItems) {
      const candidates = [item.title, item.chinese].concat(item.keys || []);
      let local = 0;
      for (const raw of candidates) {
        const token = norm(raw);
        if (!token || token.length < 2) continue;
        if (q === token) local = Math.max(local, 100 + token.length);
        else if (q.includes(token)) local = Math.max(local, 20 + token.length);
        else if (token.includes(q) && q.length >= 3) local = Math.max(local, 10 + q.length);
      }
      if (local > score) { score = local; best = item; }
    }
    return score >= 12 ? best : null;
  }

  function setState(text, cls) {
    const el = $('#corpusState');
    el.textContent = text;
    el.className = 'corpus-state' + (cls ? ' ' + cls : '');
  }

  function renderContexts() {
    $('#corpusContexts').innerHTML = CORPUS_CONTEXTS.map((c) =>
      '<button class="context-chip' + (c.id === corpusContext ? ' is-on' : '') + '" data-context="' + c.id + '">'
      + '<span>' + c.icon + '</span>' + esc(c.label) + '</button>'
    ).join('');
  }

  function renderPatterns(variant) {
    const el = $('#corpusPatterns');
    const patterns = variant && variant.patterns ? variant.patterns : [];
    if (!patterns.length) {
      el.innerHTML = '<div class="pattern-empty">这一条还没有拆出固定句型。改写成你常说的版本后存下来，下次可以直接用。</div>';
      return;
    }
    el.innerHTML = '<div class="pattern-head"><span>这句里可以带走的表达</span><span class="pattern-count">' + patterns.length + '</span></div>'
      + patterns.map((p) => '<article class="pattern-card">'
        + '<div class="pattern-form-row"><b>' + esc(p.form) + '</b>'
        + (p.example ? '<button class="pattern-say" data-play="' + esc(p.example) + '" data-lang="fr-FR" aria-label="播放例句">▶</button>' : '')
        + '</div>'
        + (p.meaning ? '<p>' + esc(p.meaning) + '</p>' : '')
        + (p.example ? '<div class="pattern-example">' + esc(p.example) + '</div>' : '')
        + '</article>').join('');
  }

  function pickVariant() {
    if (!current || !current.variants || !current.variants.length) return null;
    return current.variants.find((v) => v.context === corpusContext) || current.variants[0];
  }

  function show() {
    view = pickVariant();
    const caution = $('#corpusCaution');

    if (!current) {
      $('#corpusResultTitle').textContent = '先写下原意';
      corpusFrench.value = '';
      $('#corpusRegister').textContent = '写下中文后，这里会出现几个不同语气版本。你也可以直接改。';
      caution.hidden = true;
      $('#corpusDelete').hidden = true;
      $('#corpusSource').innerHTML = '';
      renderPatterns(null);
      return;
    }

    $('#corpusResultTitle').textContent = current.title || '你的说法';
    corpusFrench.value = (view && view.french) || '';
    $('#corpusRegister').textContent = (view && view.note) || '这条表达可以按你的习惯继续改。';
    caution.hidden = !current.caution;
    caution.textContent = current.caution ? '使用提醒：' + current.caution : '';
    renderPatterns(view);
    $('#corpusDelete').hidden = !current.id;

    const src = current.source === 'ai'
      ? '<span class="src-ai">AI 生成' + (current.model ? ' · ' + esc(current.model.replace('@cf/', '')) : '') + ' · 还没存进语料库</span>'
      : (current.url
        ? '<a href="' + esc(current.url) + '" target="_blank" rel="noopener noreferrer">参考：' + esc(current.label || '来源') + ' ↗</a>'
        : '');
    $('#corpusSource').innerHTML = src;
  }

  function loadLocal(item) {
    current = {
      id: item.id,
      title: item.title || item.chinese,
      zh: item.chinese,
      variants: item.variants || [],
      source: 'local',
      caution: '',
      url: item.source && item.source.url,
      label: item.source && item.source.label
    };
    if (!current.variants.some((v) => v.context === corpusContext) && current.variants[0]) {
      corpusContext = current.variants[0].context;
      renderContexts();
    }
    setState('个人语料', 'is-match');
    show();
  }

  function generate(zh, ctx) {
    if (!zh || zh.length < 2) return;
    const token = ++genToken;
    aiBusy = true;
    const started = Date.now();
    window.clearInterval(elapsedTimer);
    setState('生成中… 0s', 'is-loading');
    elapsedTimer = window.setInterval(() => {
      if (token !== genToken) { window.clearInterval(elapsedTimer); return; }
      setState('生成中… ' + Math.round((Date.now() - started) / 1000) + 's', 'is-loading');
    }, 1000);
    current = null;
    $('#corpusResultTitle').textContent = '正在按「' + ((CORPUS_CONTEXTS.find((c) => c.id === ctx) || {}).label || '') + '」的语气写…（约十秒）';
    corpusFrench.value = '';
    $('#corpusRegister').textContent = '这一句正在生成，稍等一下。';
    $('#corpusCaution').hidden = true;
    $('#corpusPatterns').innerHTML = '';
    $('#corpusSource').innerHTML = '';
    $('#corpusDelete').hidden = true;

    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 30000);

    fetch(AI_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ zh: zh, context: ctx }),
      signal: ctrl.signal
    }).then((r) => r.json()).then((json) => {
      window.clearTimeout(timer);
      window.clearInterval(elapsedTimer);
      if (token !== genToken) return;
      aiBusy = false;
      if (!json || !json.ok || !json.data || !json.data.variants || !json.data.variants.length) {
        throw new Error((json && json.error) || '生成失败');
      }
      current = {
        id: null,
        title: json.data.title || zh.slice(0, 16),
        zh: zh,
        variants: json.data.variants,
        source: 'ai',
        caution: json.data.caution || '',
        model: json.model
      };
      setState('刚生成 · 可改', 'is-ai');
      show();
    }).catch((err) => {
      window.clearTimeout(timer);
      window.clearInterval(elapsedTimer);
      if (token !== genToken) return;
      aiBusy = false;
      const timeout = err && err.name === 'AbortError';
      setState(timeout ? '超时' : '生成失败', 'is-error');
      $('#corpusResultTitle').textContent = timeout ? '等太久了，服务没回应' : '这次没连上生成服务';
      $('#corpusRegister').textContent = '点「换一种说法」可以重试；也可以直接自己写一句法语存进来。';
      $('#corpusPatterns').innerHTML = '<div class="pattern-empty">错误信息：' + esc(String(err.message || err).slice(0, 120)) + '</div>';
    });
  }

  function handleInput() {
    const zh = corpusInput.value.trim();
    if (zh.length < 2) {
      genToken++;
      current = null;
      setState('等你写一句', '');
      show();
      return;
    }
    const local = matchCorpus(zh);
    if (local) {
      loadLocal(local);
      return;
    }
    generate(zh, corpusContext);
  }

  function renderShelf() {
    $('#corpusCount').textContent = corpusItems.length + ' 条';
    const el = $('#corpusEntries');
    if (!corpusItems.length) {
      el.innerHTML = '<div class="corpus-empty">还没有存下来的表达。写一句中文，挑一个说法存进来。</div>';
      return;
    }
    el.innerHTML = corpusItems.map((item) => {
      const v = item.variants.find((x) => x.context === corpusContext) || item.variants[0] || {};
      return '<article class="corpus-entry" data-entry="' + esc(item.id) + '">'
        + '<button class="corpus-entry-main" data-open-entry="' + esc(item.id) + '">'
        + '<span class="entry-top"><b>' + esc(item.title || item.chinese || '未命名') + '</b>'
        + '<span>' + esc(v.label || '') + '</span></span>'
        + '<span class="entry-zh">' + esc(item.chinese || '') + '</span>'
        + '<span class="entry-fr">' + esc(v.french || '') + '</span></button>'
        + '<button class="entry-delete" data-delete-entry="' + esc(item.id) + '" aria-label="删除">×</button>'
        + '</article>';
    }).join('');
  }

  renderContexts();
  renderShelf();
  show();

  $('#corpusContexts').addEventListener('click', (e) => {
    const b = e.target.closest('[data-context]');
    if (!b) return;
    corpusContext = b.dataset.context;
    renderContexts();
    if (current && current.variants.some((v) => v.context === corpusContext)) {
      show();
      return;
    }
    const zh = corpusInput.value.trim();
    if (zh.length >= 2) generate(zh, corpusContext);
  });

  corpusInput.addEventListener('input', () => {
    window.clearTimeout(genTimer);
    genTimer = window.setTimeout(handleInput, 650);
  });

  $$('.corpus-example').forEach((b) => b.addEventListener('click', () => {
    corpusInput.value = b.dataset.example;
    handleInput();
  }));

  $('#corpusRegen').addEventListener('click', () => {
    const zh = corpusInput.value.trim();
    if (zh.length < 2) { toast('先写下中文原意'); return; }
    generate(zh, corpusContext);
  });

  $('#corpusPlay').addEventListener('click', () => {
    const text = corpusFrench.value.trim();
    if (text) speak(text, 'fr-FR', $('#corpusPlay'));
    else toast('先写下一句法语表达');
  });

  corpusFrench.addEventListener('input', () => {
    setState('已编辑 · 未保存', 'is-dirty');
  });

  $('#corpusSave').addEventListener('click', () => {
    const chinese = corpusInput.value.trim();
    const french = corpusFrench.value.trim();
    if (!chinese || !french) { toast('先写下中文原意和法语表达'); return; }

    const label = (CORPUS_CONTEXTS.find((c) => c.id === corpusContext) || {}).label || '我的表达';
    let item = current && current.id ? corpusItems.find((x) => x.id === current.id) : null;

    if (!item) {
      item = {
        id: 'my-' + Date.now().toString(36),
        title: (current && current.title) || chinese.slice(0, 16),
        chinese: chinese,
        keys: [chinese],
        variants: []
      };
      corpusItems.unshift(item);
    }

    if (current && current.source === 'ai' && current.variants && current.variants.length) {
      current.variants.forEach((v) => {
        const exist = item.variants.find((x) => x.context === v.context);
        if (exist) { exist.french = v.french; exist.label = v.label; exist.note = v.note; exist.patterns = v.patterns; }
        else item.variants.push({ context: v.context, label: v.label, french: v.french, note: v.note, patterns: v.patterns });
      });
    }

    const mine = item.variants.find((v) => v.context === corpusContext);
    if (mine) { mine.french = french; mine.label = label; }
    else item.variants.push({ context: corpusContext, label: label, french: french, note: '这是你存的个人表达。', patterns: [] });

    item.chinese = chinese;
    if (writeCorpus()) {
      current = { id: item.id, title: item.title, zh: chinese, variants: item.variants, source: 'local', caution: '' };
      setState('已存进语料库', 'is-match');
      show();
      toast('已存进你的语料库');
    }
  });

  function deleteItem(id) {
    const item = corpusItems.find((x) => x.id === id);
    if (!item) return;
    corpusItems = corpusItems.filter((x) => x.id !== id);
    writeCorpus();
    if (current && current.id === id) {
      current = null;
      setState('等你写一句', '');
      show();
    }
    toast('这条表达已删除');
  }

  $('#corpusDelete').addEventListener('click', () => { if (current && current.id) deleteItem(current.id); });

  $('#corpusEntries').addEventListener('click', (e) => {
    const del = e.target.closest('[data-delete-entry]');
    if (del) { deleteItem(del.dataset.deleteEntry); return; }
    const open = e.target.closest('[data-open-entry]');
    if (open) {
      const item = corpusItems.find((x) => x.id === open.dataset.openEntry);
      if (item) { corpusInput.value = item.chinese || ''; loadLocal(item); }
    }
  });

  /* ================= 顶部标签 ================= */
  const tabs = $$('.tab');
  $$('.panel').forEach((p) => { p.style.scrollMarginTop = '116px'; });

  function showTab(name) {
    $$('.panel').forEach((p) => p.classList.toggle('is-on', p.id === 'panel-' + name));
    tabs.forEach((t) => t.classList.toggle('is-on', t.dataset.tab === name));
    if (name === 'quiz' && !quiz.started) quizStart();
    const p = $('#panel-' + name);
    if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  tabs.forEach((t) => t.addEventListener('click', () => showTab(t.dataset.tab)));

  /* ================= toast ================= */
  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.classList.remove('show'), 2800);
  }
})();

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
     优先播放预生成音频（tools/make_audio.py 产出，audio.js 是查表）
     找不到音频或播放失败时，才退回浏览器自带的语音合成 */
  const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  let voices = [];
  const warned = {};

  const audioEl = document.getElementById('player') || new Audio();
  audioEl.preload = 'auto';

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

  function playFile(text, lang, onFail) {
    const url = audioUrl(lang, text);
    if (!url) return false;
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

  function speak(text, lang, btn) {
    markPlaying(btn);
    // 先试预生成音频；被浏览器拦住（自动播放策略）或没有这条音频时，退回系统语音
    if (playFile(text, lang, () => ttsSpeak(text, lang))) return;
    ttsSpeak(text, lang);
  }

  function ttsSpeak(text, lang) {
    if (!canSpeak) { toast('这台设备没有可用的发音，试试换个浏览器'); return; }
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

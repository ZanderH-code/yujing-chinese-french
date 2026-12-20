#!/usr/bin/env node
/* 从 data.js 提取所有需要发音的文本，输出 JSON 到 stdout。
   用法：node tools/extract_texts.js > /tmp/audio_texts.json */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8')
  + '\n' + fs.readFileSync(path.join(__dirname, '..', 'corpus.js'), 'utf8')
  + '\n;globalThis.__d = { ZH_INITIALS, ZH_FINALS, FR_CONSONANTS, FR_VOWELS, BRIDGES, TONES, SPELLING, BRIDGE_SAY, QUIZ, SEED_CORPUS };';
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
Object.assign(sandbox, sandbox.__d);

const zh = new Set();
const fr = new Set();

const addZh = (t) => { if (t && typeof t === 'string') zh.add(t.trim()); };
const addFr = (t) => { if (t && typeof t === 'string') fr.add(t.trim()); };

// 声母 / 韵母 / 辅音 / 元音 的例词
for (const item of [...sandbox.ZH_INITIALS, ...sandbox.ZH_FINALS]) {
  (item.ex || []).forEach((e) => addZh(e.t));
}
for (const item of [...sandbox.FR_CONSONANTS, ...sandbox.FR_VOWELS]) {
  (item.ex || []).forEach((e) => addFr(e.t));
}

// 声调
sandbox.TONES.forEach((t) => addZh(t.t));

// 对照卡的试听文本
Object.values(sandbox.BRIDGE_SAY).forEach((v) => { addZh(v.zh); addFr(v.fr); });

// 拼写规则：播放按钮用的是分隔符前的第一个词
const first = (s) => s.split(/\s*[·\/]\s*/)[0].trim();
sandbox.SPELLING.forEach((r) => addFr(first(r.ex)));

// 听辨练习
sandbox.QUIZ.forEach((q) => {
  const bucket = q.lang === 'zh' ? addZh : addFr;
  bucket(q.a.t);
  bucket(q.b.t);
});

// 个人语料库里的法语表达
sandbox.SEED_CORPUS.forEach((entry) => {
  entry.variants.forEach((v) => {
    addFr(v.french);
    (v.patterns || []).forEach((p) => addFr(p.example));
  });
});

// 首页「先收下这九个」的 pill
['妈', '你', '发', '三', '来', '米', '不', '阿', '女'].forEach(addZh);

const out = {
  zh: Array.from(zh).sort(),
  fr: Array.from(fr).sort()
};
process.stdout.write(JSON.stringify(out, null, 2));

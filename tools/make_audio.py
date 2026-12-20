#!/usr/bin/env python3
"""为「语镜」批量合成发音音频。

功能
  1. 调用 tools/extract_texts.js 得到需要发音的文本清单
  2. 用 edge-tts（微软神经语音）逐条合成 mp3
  3. 用 ffmpeg 去掉首尾静音、统一成 24kHz 单声道 40kbps
  4. 写出 audio.js（前端查表用）

用法
  python3 tools/make_audio.py            # 只补缺失的
  python3 tools/make_audio.py --force    # 全部重做

依赖
  pip install edge-tts   （建议放在独立 venv 里）
  ffmpeg
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO_DIR = os.path.join(ROOT, 'audio')
VOICES = {
    'zh': ('zh-CN-XiaoxiaoNeural', '-10%'),
    'fr': ('fr-FR-DeniseNeural', '-10%'),
}
TRIM = (
    'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,'
    'areverse,'
    'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,'
    'areverse'
)


def slug(lang, text):
    return '%s-%s' % (lang, hashlib.md5(text.encode('utf-8')).hexdigest()[:10])


def run(cmd):
    p = subprocess.run(cmd, capture_output=True, text=True)
    if p.returncode != 0:
        raise RuntimeError('%s\n%s' % (' '.join(cmd[:3]), p.stderr.strip()[:400]))
    return p


def synth(lang, text, out_path, force=False):
    if not force and os.path.exists(out_path) and os.path.getsize(out_path) > 1200:
        return 'skip'
    voice, rate = VOICES[lang]
    with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as tmp:
        raw = tmp.name
    try:
        run([os.path.expanduser('~/ttsenv/bin/edge-tts'),
             '--voice', voice, '--rate=' + rate,
             '--text', text, '--write-media', raw])
        run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
             '-i', raw, '-af', TRIM,
             '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '40k',
             out_path])
    finally:
        if os.path.exists(raw):
            os.remove(raw)
    return 'ok'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--force', action='store_true')
    args = ap.parse_args()

    raw = run(['node', os.path.join(ROOT, 'tools', 'extract_texts.js')]).stdout
    data = json.loads(raw)
    items = [('zh', t) for t in data['zh']] + [('fr', t) for t in data['fr']]

    os.makedirs(AUDIO_DIR, exist_ok=True)
    mapping = {}

    def job(item):
        lang, text = item
        name = slug(lang, text) + '.mp3'
        path = os.path.join(AUDIO_DIR, name)
        for attempt in range(3):
            try:
                state = synth(lang, text, path, args.force)
                return (lang, text, 'audio/' + name, state)
            except Exception as e:  # noqa: BLE001
                last = e
        print('FAIL %s %s: %s' % (lang, text, last), file=sys.stderr)
        return (lang, text, None, 'fail')

    with ThreadPoolExecutor(max_workers=4) as ex:
        results = list(ex.map(job, items))

    ok = fail = skip = 0
    for lang, text, url, state in results:
        if state == 'fail':
            fail += 1
            continue
        if state == 'skip':
            skip += 1
        else:
            ok += 1
        mapping['%s|%s' % (lang, text)] = url

    with open(os.path.join(ROOT, 'audio.js'), 'w', encoding='utf-8') as f:
        f.write('/* 自动生成：python3 tools/make_audio.py —— 请勿手改 */\n')
        f.write('const AUDIO_MAP = ')
        json.dump(mapping, f, ensure_ascii=False, indent=0, sort_keys=True)
        f.write(';\n')

    print('生成 %d 条，跳过 %d 条，失败 %d 条，共 %d 条'
          % (ok, skip, fail, len(mapping)))
    total = sum(os.path.getsize(os.path.join(AUDIO_DIR, f))
                for f in os.listdir(AUDIO_DIR) if f.endswith('.mp3'))
    print('音频总体积 %.2f MB' % (total / 1024 / 1024))
    if fail:
        sys.exit(1)


if __name__ == '__main__':
    main()

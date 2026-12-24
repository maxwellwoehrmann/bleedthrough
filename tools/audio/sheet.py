#!/usr/bin/env python3
"""Every take of many effects on one picture, for somebody who has to judge them by eye.

  node tools/audio/bench.mjs "^paper" --out /tmp/fx && python3 tools/audio/sheet.py /tmp/fx [--ms 4] [--cols 6] [--most 16] [--takes 9] [--phone]

One row per sound (and step), one box per take: spectrogram from 60 Hz to 16 kHz on a log scale, 72 dB deep, and the loudness under it. The white line is 270 Hz: what
is under it a phone does not play. One pixel is --ms milliseconds, a tick every 100. --takes 1: only the first of each, for an overview. Writes sheet-1.png, sheet-2.png .. into the same folder. Also
takes a folder of WAVs from render.mjs sfx. --phone: as a phone plays it.
"""
import json, os, sys, wave
import numpy as np
from PIL import Image, ImageDraw

PAL = np.array([[10, 9, 16], [44, 18, 84], [140, 30, 108], [228, 84, 60], [255, 196, 84], [255, 255, 235]], float)


def load(p):
    with wave.open(p) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32).reshape(-1, 2) / 32768; return x, w.getframerate()


def picture(m, sr, ms, H=112, n=1024, phone=False):
    hop = max(1, int(sr * ms / 1000)); k = max(1, len(m) // hop); w = np.hanning(n).astype(np.float32); p = np.pad(m, (n // 2, n)); f = np.fft.rfftfreq(n * 2, 1 / sr)
    S = np.abs(np.fft.rfft(np.stack([p[i * hop:i * hop + n] * w for i in range(k)]), n * 2, axis=1))
    if phone: S *= 1 / np.sqrt(1 + (270 / np.maximum(f, 1)) ** 6)
    fy = 60 * (16000 / 60) ** (np.arange(H) / (H - 1)); out = np.empty((k, H), np.float32)
    for y in range(H):
        a, b = np.searchsorted(f, fy[y] * 0.975), np.searchsorted(f, fy[y] * 1.025); out[:, y] = S[:, a:max(b, a + 1)].max(1) if b > a + 1 else np.interp(fy[y], f[max(0, a - 1):a + 1], [0, 1]) * S[:, min(a, len(f) - 1)] + (1 - np.interp(fy[y], f[max(0, a - 1):a + 1], [0, 1])) * S[:, max(0, a - 1)]
    return out * np.sqrt(fy / 1000)[None, :] ** 0.6


def main(a):
    opt = lambda k, d: (lambda i: d if i < 0 else a[i + 1])(a.index('--' + k) if '--' + k in a else -1)
    ms, cols, most, takes, phone, d = float(opt('ms', 4)), int(opt('cols', 6)), int(opt('most', 16)), int(opt('takes', 99)), '--phone' in a, a[0]
    rows, l, f = [], [], os.path.join(d, 'sheet.json')
    if os.path.exists(f): l = [r for r in json.load(open(f)) if r['take'] < takes]
    else: # a folder of renders from render.mjs
        for n in sorted(x for x in os.listdir(d) if x.endswith('.wav')):
            x, sr = load(os.path.join(d, n)); m = np.abs(x).max(1); e = np.nonzero(m > m.max() * 0.004)[0]; l.append({'id': n[:-4], 'step': 0, 'take': 0, 'file': n, 'len': (e[-1] if len(e) else 0) / sr, 'loud': 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9), 'phone': 0, 'on': 0, 'centre': 0})
    for r in l:
        if not rows or rows[-1][0]['id'] != r['id'] or rows[-1][0]['step'] != r['step'] or len(rows[-1]) >= cols: rows.append([])
        rows[-1].append(r)
    H, L, G = 112, 30, 132
    for page in range(0, len(rows), most):
        part = rows[page:page + most]; cells = []; W = 0
        for row in part:
            c = []
            for r in row: x, sr = load(os.path.join(d, r['file'])); m = x.mean(1); n = min(len(m), int((r['len'] + 0.05) * sr)); m = m[:n]; c.append((r, picture(m, sr, ms, H, phone=phone), m, sr))
            cells.append(c); W = max(W, sum(p.shape[0] + 10 for _, p, _, _ in c))
        img = Image.new('RGB', (G + max(W, 300), len(part) * (H + L + 16) + 6), (24, 23, 30)); dr = ImageDraw.Draw(img)
        for i, c in enumerate(cells):
            y0 = 6 + i * (H + L + 16); r = c[0][0]; top = max(p.max() for _, p, _, _ in c) + 1e-9; tl = max(np.abs(m).max() for _, _, m, _ in c) + 1e-9
            dr.text((4, y0), r['id'] + (f"  step {r['step']}" if r['step'] else ''), fill=(255, 240, 200))
            for j, s in enumerate([f"{np.mean([q['len'] for q, *_ in c]):.2f} s", f"loud {np.mean([q['loud'] for q, *_ in c]):+.1f}", f"phone {min(q['phone'] for q, *_ in c):+.1f}", f"on {max(q['on'] for q, *_ in c)} ms", f"centre {int(np.mean([q['centre'] for q, *_ in c]))}", '' if r.get('alike') is None else f"alike {r['alike']:.1f}"]): dr.text((4, y0 + 16 + 14 * j), s, fill=(170, 170, 190))
            x = G
            for q, p, m, sr in c:
                v = np.clip((20 * np.log10(p / top + 1e-7) + 72) / 72, 0, 1); g = v * 5; k = np.minimum(g.astype(int), 4); f = (g - k)[..., None]; rgb = PAL[k] * (1 - f) + PAL[k + 1] * f
                img.paste(Image.fromarray(rgb.transpose(1, 0, 2)[::-1].astype(np.uint8)), (x, y0)); y27 = y0 + H - 1 - int((H - 1) * np.log(270 / 60) / np.log(16000 / 60)); dr.line((x, y27, x + p.shape[0], y27), fill=(120, 120, 140))
                hop = max(1, int(sr * ms / 1000)); e = np.sqrt((m[:len(m) // hop * hop].reshape(-1, hop) ** 2).mean(1)); pk = np.abs(m[:len(m) // hop * hop].reshape(-1, hop)).max(1)
                for t in range(len(e)): dr.line((x + t, y0 + H + L, x + t, y0 + H + L - int(L * pk[t] / tl)), fill=(80, 90, 140)); dr.line((x + t, y0 + H + L, x + t, y0 + H + L - int(L * e[t] / tl)), fill=(190, 210, 255))
                for t in range(0, p.shape[0], int(100 / ms)): dr.line((x + t, y0 + H + L, x + t, y0 + H + L + 3), fill=(200, 200, 200))
                x += p.shape[0] + 10
        o = os.path.join(d, f'sheet-{page // most + 1}.png'); img.save(o); print(o, img.size)


main(sys.argv[1:])

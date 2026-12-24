#!/usr/bin/env python3
"""Look at a render when you cannot listen to it.

  python3 tools/audio/analyze.py song.wav [more.wav ...] [--png DIR] [--short]

Prints loudness (EBU R128 through ffmpeg), true peak, crest, energy per band, stereo width,
onset density and warnings; writes a log-frequency spectrogram with a loudness curve under it.
Needs numpy and PIL. No scipy.
"""
import re, subprocess, sys, os, wave
import numpy as np
from PIL import Image, ImageDraw

BANDS = [('sub', 20, 60), ('bass', 60, 200), ('lowmid', 200, 400), ('mid', 400, 2000), ('pres', 2000, 5000), ('air', 5000, 16000)]
# where a finished mix usually sits, dB relative to total energy
TARGET = {'sub': (-17, -6), 'bass': (-8, -2), 'lowmid': (-13, -6), 'mid': (-12, -4.5), 'pres': (-24, -12), 'air': (-32, -17)}


def read(path):
    with wave.open(path) as w:
        n, ch, sr, sw = w.getnframes(), w.getnchannels(), w.getframerate(), w.getsampwidth()
        raw = w.readframes(n)
    if sw == 2:
        x = np.frombuffer(raw, '<i2').astype(np.float32) / 32768
    elif sw == 3:
        a = np.frombuffer(raw, np.uint8).reshape(-1, 3)
        x = ((a[:, 0].astype(np.int32) << 8 | a[:, 1].astype(np.int32) << 16 | a[:, 2].astype(np.int32) << 24) >> 8).astype(np.float32) / 8388608
    else:
        x = np.frombuffer(raw, '<f4').copy()
    x = x.reshape(-1, ch)
    if ch == 1:
        x = np.repeat(x, 2, 1)
    return x, sr


def r128(path):
    p = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    tail = p[p.rfind('Summary:'):]
    g = lambda k: (lambda m: float(m.group(1)) if m else float('nan'))(re.search(k + r':\s+(-?[\d.]+|-inf)', tail))
    return {'I': g(r'\bI'), 'LRA': g('LRA'), 'TP': g('Peak')}


def stft(m, n=4096, hop=1024):
    if len(m) < n:
        m = np.pad(m, (0, n - len(m)))
    w = np.hanning(n).astype(np.float32)
    k = 1 + (len(m) - n) // hop
    out = np.empty((k, n // 2 + 1), np.float32)
    for i in range(0, k, 512):
        j = np.arange(i, min(k, i + 512))
        fr = m[(j[:, None] * hop) + np.arange(n)[None, :]] * w
        out[i:i + len(j)] = np.abs(np.fft.rfft(fr, axis=1))
    return out


def analyse(path, png=None, short=False):
    x, sr = read(path)
    mid, side = (x[:, 0] + x[:, 1]) / 2, (x[:, 0] - x[:, 1]) / 2
    S = stft(mid); f = np.fft.rfftfreq(4096, 1 / sr); P = (S ** 2).sum(0) + (stft(side) ** 2).sum(0); tot = P[(f > 20) & (f < 16000)].sum() + 1e-12
    band = {n: 10 * np.log10(P[(f >= a) & (f < b)].sum() / tot + 1e-9) for n, a, b in BANDS}
    L = r128(path); pk = np.abs(x).max(); rms = np.sqrt((x ** 2).mean())
    # onsets: spectral flux on a finer hop
    F = np.log1p(200 * stft(mid, 1024, 441)); fl = np.maximum(0, np.diff(F, axis=0)).mean(1); fl = fl / (fl.max() + 1e-9)
    loc = np.array([fl[max(0, i - 40):i + 40].mean() for i in range(len(fl))])
    on = [i for i in range(2, len(fl) - 2) if fl[i] > loc[i] + 0.07 and fl[i] == fl[i - 2:i + 3].max()]
    dur = len(x) / sr; width = np.sqrt((side ** 2).mean() / ((mid ** 2).mean() + 1e-12))
    dc = np.abs(x.mean(0)).max(); hot = int((np.abs(x) > 0.985).sum())
    # clicks: isolated broadband jumps, second difference far above its neighbourhood
    d2 = np.abs(np.diff(x[:, 0], 2)); w = 256; e = d2[:len(d2) // w * w].reshape(-1, w); q = np.median(e, 1) + 1e-5; clicks = int(((e.max(1) / q > 90) & (e.max(1) > 0.09)).sum())
    warn = []
    if not short:
        for n, (lo, hi) in TARGET.items():
            if band[n] > hi: warn.append(f'{n} HIGH {band[n]:.1f} (want {lo}..{hi})')
            if band[n] < lo: warn.append(f'{n} low {band[n]:.1f} (want {lo}..{hi})')
        if not -17.5 < L['I'] < -14.5: warn.append(f"loudness {L['I']} (want -16 +-1)")
        if not 0.12 < width < 0.75: warn.append(f'width {width:.2f}')
    if L['TP'] > -1: warn.append(f"TRUE PEAK {L['TP']}")
    if hot: warn.append(f'{hot} samples at full scale')
    if dc > 0.003: warn.append(f'DC {dc:.4f}')
    print(f"{os.path.basename(path)}  {dur:.1f}s  I {L['I']:.1f} LUFS  LRA {L['LRA']:.1f}  TP {L['TP']:.1f} dBTP  crest {20*np.log10(pk/(rms+1e-9)):.1f}  width {width:.2f}  onsets/s {len(on)/dur:.1f}  clicks {clicks}")
    print('   ' + '  '.join(f'{n} {band[n]:.1f}' for n, _, _ in BANDS))
    if warn: print('   ! ' + '; '.join(warn))
    if png:
        os.makedirs(png, exist_ok=True); W = min(1800, max(500, int(dur * 40))) if not short else 700; H = 420
        n = 4096 if not short else 1024; Z = stft(mid, n, max(64, len(mid) // W)); ff = np.fft.rfftfreq(n, 1 / sr); fy = 30 * (16000 / 30) ** (np.arange(H) / (H - 1)); ix = np.clip(np.searchsorted(ff, fy), 1, len(ff) - 1)
        lo = np.clip(np.searchsorted(ff, fy * 0.985), 0, len(ff) - 2); img = np.empty((Z.shape[0], H), np.float32)
        for y in range(H): img[:, y] = Z[:, lo[y]:max(ix[y], lo[y]) + 1].max(1)
        db = 20 * np.log10(img / (img.max() + 1e-9) + 1e-6) + 6 * np.log2(fy / 200)[None, :] * 0.5; db = np.clip((db + 72) / 72, 0, 1)
        pal = np.array([[8, 8, 20], [48, 16, 90], [150, 30, 110], [235, 90, 60], [255, 200, 90], [255, 255, 235]], float); g = db * 5; i0 = np.minimum(g.astype(int), 4); fr = (g - i0)[..., None]; rgb = pal[i0] * (1 - fr) + pal[i0 + 1] * fr
        im = Image.fromarray(rgb.transpose(1, 0, 2)[::-1].astype(np.uint8)).resize((W, H)); C = Image.new('RGB', (W + 46, H + 96), (18, 18, 24)); C.paste(im, (46, 0)); d = ImageDraw.Draw(C)
        for hz in (50, 100, 200, 400, 800, 1600, 3200, 6400, 12800): y = H - 1 - int((H - 1) * np.log(hz / 30) / np.log(16000 / 30)); d.line((40, y, 46, y), fill=(200, 200, 200)); d.text((4, y - 6), str(hz), fill=(200, 200, 200))
        k = max(1, len(mid) // W); r = np.sqrt((mid[:len(mid) // k * k].reshape(-1, k) ** 2).mean(1)); pkc = np.abs(mid[:len(mid) // k * k].reshape(-1, k)).max(1)
        for i in range(min(W, len(r))): a, b = min(1, pkc[i]), min(1, r[i]); d.line((46 + i, H + 48 - 44 * a, 46 + i, H + 48 + 44 * a), fill=(70, 90, 140)); d.line((46 + i, H + 48 - 44 * b, 46 + i, H + 48 + 44 * b), fill=(150, 190, 255))
        step = 5 if dur > 20 else 1 if dur > 3 else 0.1; t = 0
        while t < dur: xx = 46 + int(t / dur * W); d.line((xx, H, xx, H + 4), fill=(220, 220, 220)); t += step
        out = os.path.join(png, os.path.splitext(os.path.basename(path))[0] + '.png'); C.save(out); print('   ' + out)


if __name__ == '__main__':
    a = sys.argv[1:]; png = None; short = '--short' in a
    if short: a.remove('--short')
    if '--png' in a: i = a.index('--png'); png = a[i + 1]; del a[i:i + 2]
    for p in a: analyse(p, png, short)

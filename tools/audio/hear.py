#!/usr/bin/env python3
"""Judges a take made with ears.mjs (or replay.mjs): is every sound of the thumb clear above the music when it happens?

  python3 tools/audio/hear.py /tmp/ears/class [more takes] [--png DIR] [--from 10 --to 25] [--blows] [--all]

A take is NAME.wav (left, right, music alone, effects alone) and NAME.json (what was asked for, and when).
Prints
  the mix      loudness of the whole, of the music and of the effects; how hard the limiter leans; silences
  each effect  how often it is heard per minute, and its presence: the loudness it adds on top of the music in the 140 ms after it
               was asked for, summed over third octaves the way an ear does it, where 1 is a typical moment of music in this take.
               The median and the worst tenth; 'phone' is the same through a small loudspeaker: mono, nothing under 200 Hz.
               Under 0.15 it is easily missed, under 0.05 it is not there. A blow should be over 1
  each blow    (--blows) the hush before it, its size with and without the bass, and how long it rings
--png draws what the music and the effects do, with the names of the effects over it.
Needs numpy and PIL.
"""
import json, os, sys, wave
import numpy as np
from PIL import Image, ImageDraw

THIRDS = np.array([50 * 2 ** (i / 3) for i in range(24)])          # 50 Hz to 10 kHz
N = 2048


def read(name):
    with wave.open(name + '.wav') as w:
        sr, ch = w.getframerate(), w.getnchannels(); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32).reshape(-1, ch) / 32768
    return x, sr, json.load(open(name + '.json'))


def filt(x, sr, gain):
    """zero-phase filter by blocks: good enough to weigh loudness"""
    n = 1 << 16; out = np.zeros(len(x) + n * 2, np.float32); w = np.hanning(n + 1)[:n].astype(np.float32); g = gain(np.fft.rfftfreq(n * 2, 1 / sr)).astype(np.float32)
    p = np.concatenate([np.zeros(n // 2, np.float32), x, np.zeros(n, np.float32)])
    for i in range(0, len(p) - n, n // 2): out[i:i + n * 2] += np.fft.irfft(np.fft.rfft(p[i:i + n] * w, n * 2) * g, n * 2)[:min(n * 2, len(out) - i)]
    return out[n // 2:n // 2 + len(x)]


def kweight(f):
    hp = f ** 2 / (f ** 2 + 38 ** 2 + 1e-9); sh = 1 + (10 ** (4 / 20) - 1) * f ** 2 / (f ** 2 + 1700 ** 2); return hp * sh


def small(f):
    """a phone: steep below 200-300 Hz, a bump at 1-4 kHz, tired at the top"""
    return 1 / np.sqrt(1 + (270 / np.maximum(f, 1)) ** 6) * (1 + 0.5 * np.exp(-np.log2(np.maximum(f, 1) / 2500) ** 2)) / np.sqrt(1 + (f / 13000) ** 6)


def rms(x, sr, ms=10):
    k = max(1, int(sr * ms / 1000)); m = len(x) // k; return np.sqrt((x[:m * k].reshape(m, k) ** 2).mean(1) + 1e-12)


dB = lambda v: 20 * np.log10(np.maximum(v, 1e-7))


def bands(seg, sr):
    if len(seg) < N: seg = np.pad(seg, (0, N - len(seg)))
    w = np.ones(N, np.float32); k = N // 4; w[-k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 2; w[:24] = np.linspace(0, 1, 24)
    P = np.abs(np.fft.rfft(seg * w)) ** 2; f = np.fft.rfftfreq(N, 1 / sr); return np.array([P[(f >= c * 2 ** (-1 / 6)) & (f < c * 2 ** (1 / 6))].sum() if c > 90 else P[(f >= c * 0.85) & (f < c * 1.17)].sum() for c in THIRDS]) + 1e-9


EAR = 10 ** ((-0.6 * 3.64 * (THIRDS / 1000) ** -0.8 + 6.5 * np.exp(-0.6 * (THIRDS / 1000 - 3.3) ** 2) - 0.001 * (THIRDS / 1000) ** 4) / 10)          # how well we hear each band when it is quiet
FLOOR = 10 ** (-52 / 10) * N * N / 12          # anything under about -52 dB per band is drowned by the room


def sones(E):
    return ((E * EAR / FLOOR + 1) ** 0.25 - 1)


def presence(music, fx, sr, t):
    """(loudness added to the music, the band that adds most)"""
    best = (0, 0)
    for k in (-0.9, 0, 1, 2):          # a busy computer notes the time up to 40 ms late
        a = int((t + 0.001) * sr) + int(k * N)
        if a < 0 or a + 200 > len(fx): break
        S, M = bands(fx[a:a + N], sr), bands(music[a:a + N], sr); M = np.maximum(M, np.maximum(np.append(0, M[:-1]) * 0.06, np.append(M[1:], 0) * 0.01)); r = sones(S + M) - sones(M); q = float(r.sum())
        if q > best[0]: best = (q, float(THIRDS[int(r.argmax())]))
    return best


def typical(music, sr, t0, t1):
    v = [sones(bands(music[int(t * sr):int(t * sr) + N], sr)).sum() for t in np.linspace(t0, max(t0, t1 - 0.1), 160)]; v = [q for q in v if q > 0.5]; return float(np.median(v)) if len(v) > 5 else 20.0


def judge(name, a):
    x, sr, J = read(name); L = J['log']; t0, t1 = a.get('from', 0), a.get('to', len(x) / sr); L = [e for e in L if t0 <= e[0] <= t1]; dur = min(t1, len(x) / sr) - t0
    mid, music, fx = (x[:, 0] + x[:, 1]) / 2, x[:, 2], x[:, 3]; ph = [filt(q, sr, small) for q in (mid, music, fx)]; kw = [filt(q, sr, kweight) for q in (mid, music, fx)]
    cut = lambda q, ms=10: rms(q, sr, ms)[int(t0 * 1000 / ms):int(t1 * 1000 / ms)]
    def lufs(q):
        b = cut(q, 100); m = np.convolve(b ** 2, np.ones(4) / 4, 'valid'); on = m[m > 1e-7]; on = on[on > on.mean() * 0.1] if len(on) else on; return 10 * np.log10(on.mean() * 2 + 1e-12) - 0.7 if len(on) else -99
    print(f"\n== {os.path.basename(name)}  {dur:.0f} s   mix {lufs(kw[0]):.1f}  music {lufs(kw[1]):.1f}  effects {lufs(kw[2]):.1f} LUFS   peak {dB(np.abs(x[int(t0*sr):int(t1*sr), :2]).max()):.1f} dB")
    s = music + fx; ro, rs = cut(mid), cut(s); on = rs > 0.02; red = dB(ro / rs); red[~on] = 0
    print(f"   limiter: holds back more than 3 dB for {100 * (red < -3).mean():.1f}% of the time, more than 6 dB for {100 * (red < -6).mean():.1f}%, at most {-red.min():.1f} dB")
    q = cut(mid, 50) < 0.0012; k = 0; gaps = []
    for i, v in enumerate(list(q) + [False]):
        if v: k += 1
        else:
            if k >= 8: gaps.append((round(t0 + (i - k) * 0.05, 1), round(k * 0.05, 1)))
            k = 0
    if gaps: print('   silences over 0.4 s (at, for): ' + ' '.join(f'{b}:{c}s' for b, c in gaps[:14]))
    for k in ('missed', 'late', 'stolen', 'tier', 'resets', 'NEW CONTEXT'):
        v = [(e[0], e[2]) for e in L if e[1] == k]
        if v: print(f"   {k}: " + ' '.join(f'{v[i][1]}@{v[i][0]:.0f}s' for i in range(max(0, len(v) - 9), len(v))))
    by = {}; none = {}; one, onep = typical(music, sr, t0, t1), typical(ph[1], sr, t0, t1)
    for t, k, v in L:
        if k != 'sfx': continue
        if v.get('takes') == 0: none[v['id']] = none.get(v['id'], 0) + 1
        by.setdefault(v['id'], []).append((presence(music, fx, sr, t), presence(ph[1], ph[2], sr, t), t))
    if none: print('   asked for but not made yet (silent or late): ' + ', '.join(f'{k} {n}' for k, n in sorted(none.items(), key=lambda q: -q[1])))
    print(f"   {'effect':17s} {'n':>4s} {'/min':>5s}   there med low10   phone med low10   band")
    for id, l in sorted(by.items(), key=lambda q: -len(q[1])):
        m = np.array([q[0][0] for q in l]) / one; p = np.array([q[1][0] for q in l]) / onep; f = np.median([q[1][1] for q in l]); flag = '  <<' if np.percentile(p, 10) < 0.15 else ''
        if a.get('all') or len(l) > 2 or flag: print(f"   {id:17s} {len(l):4d} {len(l) / dur * 60:5.1f}   {np.median(m):9.2f} {np.percentile(m, 10):5.2f}   {np.median(p):9.2f} {np.percentile(p, 10):5.2f}   {f:5.0f}{flag}")
    if a.get('blows'): blows(L, mid, music, fx, ph, kw, sr)
    if a.get('png'): picture(name, a['png'], L, music, fx, mid, sr, t0, t1)


def blows(L, mid, music, fx, ph, kw, sr):
    print('   blow       at   step tier   damage   hush  | loudest 100 ms: all  phone  under 100 Hz | rings (to -12 dB)'); E = dB(rms(kw[0], sr)) + 3; P = dB(rms(ph[0], sr)) + 3; low = dB(rms(filt(mid, sr, lambda f: 1 / np.sqrt(1 + (f / 100) ** 8)), sr)) + 3
    last = None
    for t, k, v in L:
        if k == 'rule' and v.get('t') == 'score': last = v
        if k != 'sfx' or not (v['id'].startswith('hit_') or v['id'] == 'slam') or v.get('vol', 1) < 0.9: continue
        if last is None or last.get('own'): last = dict(v, own=1)   # a written take has no rules in it: the blow says itself what it is
        i = int(t * 100); pre = np.median(E[max(0, i - 60):max(1, i - 12)]); hush = E[max(0, i - 7):i].min() if i > 7 else 0; w = lambda q: 10 * np.log10(np.convolve(10 ** (q[i:i + 45] / 10), np.ones(10) / 10, 'valid').max()); top = w(E); j = i
        while j < len(E) - 5 and E[j:j + 5].max() > top - 12 and j < i + 400: j += 1
        print(f"   {v['id']:8s} {t:6.1f}  {last.get('step') or 0:4d} {last.get('tier') or 0:4d} {last.get('damage') or 0:8.0f}  {hush - pre:5.1f}  |  {top:20.1f} {w(P):6.1f} {w(low):13.1f} | {(j - i) / 100:.2f} s")


def picture(name, out, L, music, fx, mid, sr, t0, t1):
    os.makedirs(out, exist_ok=True); W = int(min(2600, max(900, (t1 - t0) * (60 if t1 - t0 > 20 else 160)))); H = 230; n = 2048; C = Image.new('RGB', (W + 40, H * 3 + 250), (16, 16, 22)); d = ImageDraw.Draw(C)
    pal = np.array([[8, 8, 20], [48, 16, 90], [150, 30, 110], [235, 90, 60], [255, 200, 90], [255, 255, 235]], float); f = np.fft.rfftfreq(n, 1 / sr); fy = 40 * (12000 / 40) ** (np.arange(H) / (H - 1)); ix = np.clip(np.searchsorted(f, fy), 1, len(f) - 1); top = None
    for r, q in enumerate((mid, music, fx)):
        at = np.clip((np.linspace(t0, t1, W) * sr).astype(int) - n // 2, 0, max(0, len(q) - n)); Z = np.stack([np.abs(np.fft.rfft(q[i:i + n] * np.hanning(n))) for i in at]); im = Z[:, ix]; top = top or im.max(); v = np.clip((20 * np.log10(im / top + 1e-6) + 3 * np.log2(fy / 200)[None] + 66) / 66, 0, 1) * 5; i0 = np.minimum(v.astype(int), 4); fr = (v - i0)[..., None]
        C.paste(Image.fromarray((pal[i0] * (1 - fr) + pal[i0 + 1] * fr).transpose(1, 0, 2)[::-1].astype(np.uint8)), (40, 150 + r * (H + 6))); d.text((3, 154 + r * (H + 6)), ['all', 'music', 'sfx'][r], fill=(255, 255, 255))
        for hz in (100, 400, 1600, 6400): y = 150 + r * (H + 6) + H - 1 - int((H - 1) * np.log(hz / 40) / np.log(300)); d.text((3, y - 5), str(hz), fill=(150, 150, 150))
    X = lambda t: 40 + int((t - t0) / (t1 - t0) * W); row = [0] * 12
    for t, k, v in L:
        if k not in ('sfx', 'sting', 'playing', 'scene'): continue
        s = v['id'] + (f":{v['step']}" if v.get('step') is not None else '') if k == 'sfx' else f'[{v}]'; xx = X(t); r = next((i for i in range(12) if row[i] <= xx), 11); row[r] = xx + 6 * len(s) + 4; d.text((xx, 4 + r * 11), s, fill=(255, 210, 120) if k == 'sfx' else (130, 220, 255)); d.line((xx, 14 + r * 11, xx, 150), fill=(70, 70, 90))
    y0 = 150 + 3 * (H + 6)
    for q, c in ((mid, (230, 230, 230)), (music, (90, 140, 255)), (fx, (255, 150, 60))):
        e = dB(rms(q, sr, 10)); p = [(X(i / 100), y0 + 84 - int(np.clip(e[i] + 54, 0, 54) * 1.5)) for i in range(int(t0 * 100), min(len(e), int(t1 * 100)))]; d.line(p, fill=c)
    step = 5 if t1 - t0 > 30 else 1; t = np.ceil(t0 / step) * step
    while t < t1: d.text((X(t), y0 + 86), f'{t:.0f}', fill=(200, 200, 200)); t += step
    p = os.path.join(out, os.path.basename(name) + (f'-{t0:.0f}' if t0 else '') + '.png'); C.save(p); print('   ' + p)


if __name__ == '__main__':
    v = sys.argv[1:]; a = {}; names = []
    while v:
        q = v.pop(0)
        if q in ('--blows', '--all'): a[q[2:]] = True
        elif q.startswith('--'): z = v.pop(0); a[q[2:]] = z if q == '--png' else float(z)
        else: names.append(q[:-4] if q.endswith('.wav') else q)
    if not names: print(__doc__)
    for n in names: judge(n, a)

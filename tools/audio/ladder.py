#!/usr/bin/env python3
"""How loud is everything next to everything else, and how fast is it there? Every moment of a fight, one by one, alone in a room without music, through the real graph and with everything
STAGE in sfx.js adds: the count, the strength, the notes.

  python3 tools/audio/ladder.py [OUT.wav] [--src DIR] [--only go_,draw] [--sort]

  loud   K-weighted, the loudest 60 ms, dB over an X of yours (draw_x)          phone  the same through a small loudspeaker: mono, nothing under 270 Hz
  peak   dBFS at the speakers (it has to stay under -3)          there  ms until it is within 6 dB of its loudest two thousandths of a second. Six of them are the limiter, for whatever does not belong to a GO twelve. More than 20: late
  long   s until it is 30 dB down          mid  Hz, the middle of what a phone plays of it
Needs numpy.
"""
import json, os, subprocess, sys, tempfile
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hear import read, filt, kweight

HERE = os.path.dirname(os.path.abspath(__file__))
A = lambda id, **o: (id, o)
LIST = [('a turn', [A('draw_x'), A('draw_o', vol=0.8), A('draw_o', vol=0.4), A('draw_back', step=1), A('red', step=1), A('red', step=2), A('blocked'), A('deny'), A('lit', step=1, n=3), A('lit', step=2, n=3), A('lit', step=2, n=5), A('hold'), A('clock_tic', step=1, vol=0.6), A('clock_tac', step=3, vol=0.8), A('heartbeat', vol=0.8)]),
        ('the page', [A('soak', n=1), A('soak', n=3, deep=1), A('soak', n=5, deep=2, vol=0.8), A('block', tier=0), A('block', tier=1), A('red_drop'), A('page_full'), A('page_big'), A('erase', vol=0.7), A('shatter'), A('bomb')]),
        ('GO!', [A('go_press'), A('go_ink', wet=0), A('go_ink', wet=1), A('go_ink', wet=2), A('go_stamp', len=3), A('go_stamp', len=4), A('go_stamp', len=5), A('go_stamp', wet=True), A('go_knack', what=0), A('go_knack', what=1), A('go_knack', what=2), A('go_crash', tier=0), A('go_crash', tier=2), A('go_crash', tier=5), A('hush', secs=0.18, tier=0), A('hush', secs=0.59, tier=5)]),
        ('the cut', [A('go_cut', tier=1, i=0, of=3), A('go_cut', tier=0, flick=True), A('go_cut', tier=0), A('go_cut', tier=2), A('go_cut', tier=3), A('go_cut', tier=4), A('go_cut', tier=5), A('go_cut', tier=1, k=2), A('go_cut', tier=2, k=5), A('go_number', tier=1), A('go_number', tier=5), A('go_reel'), A('bar_break')]),
        ('theirs', [A('go_o', step=0), A('go_o', step=2), A('go_fly', tier=2), A('go_glass'), A('heart_bite', step=0, vol=0.8), A('go_fall'), A('go_up')]),
        ('the end', [A('go_tic'), A('go_tac'), A('go_go')])]


def main(a):
    opt = lambda k, d=None: a[a.index('--' + k) + 1] if '--' + k in a else d
    only, src, out = (opt('only') or '').split(','), opt('src'), a[0] if a and not a[0].startswith('--') else os.path.join(tempfile.mkdtemp(), 'ladder.wav')
    L = [(g, id, o) for g, l in LIST for id, o in l if any(id.startswith(q) for q in only)]; gap = 3.6
    log = [[0.6 + gap * i, 'sfx', dict(o, id=id)] for i, (_, id, o) in enumerate(L)]; name = out[:-4] if out.endswith('.wav') else out; json.dump({'secs': 0.6 + gap * len(L) + 0.5, 'log': log}, open(name + '.ask.json', 'w'))
    r = subprocess.run(['node', os.path.join(HERE, 'replay.mjs'), name + '.ask.json', '--out', name] + (['--src', src] if src else []), capture_output=True, text=True); print(r.stdout.strip()[-200:], r.stderr[-400:])
    x, sr, _ = read(name); mid = (x[:, 0] + x[:, 1]) / 2; small = lambda f: 1 / np.sqrt(1 + (270 / np.maximum(f, 1)) ** 8); kl, kr, ph = filt(x[:, 0], sr, kweight), filt(x[:, 1], sr, kweight), filt(mid, sr, lambda f: kweight(f) * small(f)); W = int(0.06 * sr); rows = []
    top = lambda e: 10 * np.log10(np.convolve(e, np.ones(W) / W, 'valid')[::64].max() + 1e-12)
    for (g, id, o), (t, _, _) in zip(L, log):
        i, j = int((t + 0.02) * sr), int((t + gap - 0.1) * sr); seg = x[i:j]; pk = np.abs(seg[:, :2]).max(); loud, phone = top((kl[i:j] ** 2 + kr[i:j] ** 2) / 2), top(ph[i:j] ** 2); w = int(0.002 * sr); m = np.sqrt((mid[i:j][: (j - i) // w * w].reshape(-1, w) ** 2).mean(1)); m = np.convolve(m, np.ones(2) / 2, 'same'); on = int(np.argmax(m > m.max() / 2)) * 2; last = int(np.nonzero(m > m.max() * 0.0316)[0][-1]) * 2 / 1000
        P = np.abs(np.fft.rfft(ph[i:j])) ** 2; f = np.fft.rfftfreq(j - i, 1 / sr); c = float(np.exp((np.log(f[1:]) * P[1:]).sum() / P[1:].sum())); rows.append([g, id + ''.join(f' {k}={v}' for k, v in o.items()), loud, 20 * np.log10(pk + 1e-9), phone, on, last, c])
    ref = next((r for r in rows if r[1] == 'draw_x'), rows[0]); lo, pho = ref[2], ref[4]; g0 = None
    for g, n, loud, pk, phone, on, last, c in (sorted(rows, key=lambda r: r[2]) if '--sort' in a else rows):
        if g != g0 and '--sort' not in a: g0 = g; print(f'\n{g:38s}  loud  phone   peak  there   long    mid')
        print(f'  {n:36s} {loud - lo:+5.1f}  {phone - pho:+5.1f}  {pk:5.1f}  {on:4d}   {last:4.2f}  {c:5.0f}' + ('   PEAK' if pk > -3 else '') + ('   LATE' if on > 20 and not n.startswith(('hush', 'page_', 'go_fly', 'go_crash', 'go_fall', 'red', 'hold', 'heartbeat')) else ''))


if __name__ == '__main__': main(sys.argv[1:])

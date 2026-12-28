"""The announcer in src/audio/voice.js: how "TIC! TAC! GO!" came about, and how to have him say it differently.

  python3 tools/audio/voice.py                          writes the three words into src/audio/voice.js, with the rate and the number of bits
  python3 tools/audio/voice.py --take B                 another one of the TAKES below
  python3 tools/audio/voice.py --take B --wav /tmp/b    nothing is written into the game, only what the machine would play, /tmp/b-tic.wav, -tac, -go, 32000 Hz, without the echo

It needs flite (Debian, Ubuntu: apt install flite) and pip install numpy scipy pyworld. The game does not: nothing of this runs in it.

1  Flite's rms says "tick", "tack", "go". That is a synthesiser, not a recording: a model that was learned from a speaker who read for Carnegie Mellon University, and that they give away with the program under this licence:
     Copyright (c) 1999-2016 Language Technologies Institute, Carnegie Mellon University. All Rights Reserved.
     Permission is hereby granted, free of charge, to use and distribute this software and its documentation without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
     copies of this work, and to permit persons to whom this work is furnished to do so, subject to the following conditions: 1. The code must retain the above copyright notice, this list of conditions and the following disclaimer. 2. Any
     modifications must be clearly marked as such. 3. Original authors' names are not deleted. 4. The authors' names are not used to endorse or promote products derived from this software without specific prior written permission.
     CARNEGIE MELLON UNIVERSITY AND THE CONTRIBUTORS TO THIS WORK DISCLAIM ALL WARRANTIES WITH REGARD TO THIS SOFTWARE, INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS, IN NO EVENT SHALL CARNEGIE MELLON UNIVERSITY NOR THE
     CONTRIBUTORS BE LIABLE FOR ANY SPECIAL, INDIRECT OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN
     CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
2  WORLD (pyworld, MIT) takes the vowels apart into pitch, throat and breath. His consonants stay as they are: they are what makes a word a word.
3  The vowels are put together again as long, as high and as hard as somebody in front of a crowd would have them: PITCH, SECS, LOUD. The formants lean towards the ones of THROAT, by `mix`.
4  Into the machine: loud, narrow, few values a second, few steps from top to bottom, one of them silence.
The numbers of the takes were not made up by ear alone: a program changed them a few hundred times and kept what a speech recogniser understood better, in the clear and under the title song.
"""
import argparse, os, re, subprocess, tempfile
from fractions import Fraction
import numpy as np, pyworld as pw, scipy.io.wavfile as wf, scipy.signal as ss

SR, FP, HERE = 16000, 2.0, os.path.dirname(os.path.abspath(__file__)); HZ = np.linspace(0, SR / 2, 513)
SAID = dict(tic=('tick', .150, .222, .372, .445, .53), tac=('tack', .150, .222, .412, .497, .585), go=('go', .234, .250, .575, .575, .64))      # where in rms: the first consonant, his voice comes, his voice goes, the second consonant, the end
THROAT = dict(      # three formants, [how far through the vowel, Hz]
    tic=([[0, 330], [.25, 430], [.7, 440], [1, 350]], [[0, 1850], [.25, 2050], [.7, 2100], [1, 2250]], [[0, 2700], [.25, 2650], [.7, 2620], [1, 2480]]),
    tac=([[0, 420], [.2, 690], [.75, 730], [1, 520]], [[0, 1800], [.25, 1740], [.65, 1690], [1, 1950]], [[0, 2650], [.25, 2480], [.65, 2420], [1, 2250]]),
    go=([[0, 280], [.1, 500], [.5, 530], [1, 400]], [[0, 1300], [.12, 1020], [.5, 940], [1, 800]], [[0, 2050], [.12, 2250], [.5, 2350], [1, 2250]]))
LOUD = dict(tic=[[0, .3], [.12, 1], [.8, 1], [1, .2]], tac=[[0, .3], [.1, 1], [.8, 1], [1, .2]], go=[[0, .5], [.08, 1.1], [.55, 1], [.85, .5], [1, 0]])
TAKES = dict(
    A=dict(      # the one in the game: an announcer, high and proud
        pitch=dict(tic=[[0, 132], [0.3, 130], [1, 112]], tac=[[0, 144], [0.3, 140], [1, 116]], go=[[0, 130], [0.13, 166], [0.45, 150], [0.75, 122], [1, 88]]),
        secs=dict(tic=0.106, tac=0.225, go=0.68), lean=dict(tic=(1.01, 1.009, 0.997), tac=(0.997, 0.909, 1.036), go=(0.935, 0.995, 1.08)),
        mix=dict(tic=0.171, tac=0.531, go=0.187), tilt=9, sharp=1.137, wide=1.124, slope=-4.47, air=0.664, press=0.413, hit=dict(t=1.587, k=1.978, go=1.723), ring=0.049, gap=0.09, low=250, drive=0.481, hz=9000, bits=4),
    B=dict(      # bigger, deeper and rougher
        pitch=dict(tic=[[0, 102], [0.3, 100], [1, 86]], tac=[[0, 108], [0.3, 104], [1, 86]], go=[[0, 98], [0.13, 122], [0.45, 112], [0.75, 96], [1, 70]]),
        secs=dict(tic=0.137, tac=0.219, go=0.72), lean=dict(tic=(1.024, 1, 1.02), tac=(0.981, 0.9, 1.035), go=(0.97, 1, 1.08)),
        mix=dict(tic=0.48, tac=0.64, go=0.187), tilt=4.402, sharp=1.137, wide=1.115, slope=-3.728, air=0.684, press=0.413, size=0.9, rough=0.45, hit=dict(t=1.473, k=1.978, go=1.6), ring=0.06, gap=0.09, low=275, drive=1.5, hz=8500, bits=5),
    C=dict(      # hardly a man any more: every word on one note, A C D, and fewer steps
        pitch=dict(tic=[[0, 110], [1, 110]], tac=[[0, 131], [1, 131]], go=[[0, 147], [0.7, 147], [0.72, 110], [1, 110]]),
        secs=dict(tic=0.103, tac=0.219, go=0.6), lean=dict(tic=(1.016, 1, 1), tac=(0.981, 0.9, 1.018), go=(0.97, 1, 1.08)),
        mix=dict(tic=0.158, tac=0.64, go=0.187), tilt=5, sharp=1.137, wide=1.115, slope=-4.47, air=0.3, press=1, hit=dict(t=1.7, k=1.978, go=1.6), ring=0.05, gap=0.09, low=190, drive=0.719, hz=8000, bits=3))

def at(points, u): p = np.array(points, float); return np.interp(u, p[:, 0], p[:, 1])
def smooth(a, n): k = np.hanning(n + 2)[1:-1]; return np.convolve(np.pad(a, (n // 2, n - 1 - n // 2), 'edge'), k / k.sum(), 'valid')
def lay(y, x, i): x = x[:len(y) - i]; y[i:i + len(x)] += x

def spoken(word):
    """rms says it, and WORLD takes it apart"""
    with tempfile.TemporaryDirectory() as d: f = os.path.join(d, 'x.wav'); subprocess.run(['flite', '-voice', 'rms', '-t', word, '-o', f], check=True); sr, x = wf.read(f)
    assert sr == SR; x = np.ascontiguousarray(x / 32768.0); f0, t = pw.harvest(x, SR, f0_floor=60, f0_ceil=200, frame_period=FP); f0 = pw.stonemask(x, f0, t, SR); return x, pw.cheaptrick(x, f0, t, SR, fft_size=1024), pw.d4c(x, f0, t, SR, fft_size=1024)

def throat(formants, widths, slope):
    """what three formants and two that never move let through, as a log of the power"""
    H = np.ones(513, complex); w = 2j * np.pi * HZ
    for f, b in zip(formants, widths): p = np.pi * b + 2j * np.pi * f; H *= abs(p) ** 2 / ((w + p) * (w + np.conj(p)))
    return np.log(abs(H) ** 2 + 1e-12) + slope * np.log(np.maximum(HZ, 120) / 120) * np.log(10) / 10

def say(w, o):
    name, b0, v0, v1, k0, end = SAID[w]; x, S, A = spoken(name); secs, size = o['secs'][w], o.get('size', 1); n = int(secs * 1000 / FP); u = np.linspace(0, 1, n)
    pos = (v0 + (v1 - v0) * (u if w != 'go' else np.interp(u, [0, .12, .6, 1], [0, .16, .6, 1]))) * 1000 / FP; i = np.clip(pos.astype(int), 0, len(S) - 2); f = (pos - i)[:, None]; L = np.log(S[i] + 1e-12) * (1 - f) + np.log(S[i + 1] + 1e-12) * f; breath = A[i] * (1 - f) + A[i + 1] * f
    F = [at(p, u) * size * (1 + (m - 1) * np.sin(np.pi * np.clip(u, .02, .98)) ** .5) for p, m in zip(THROAT[w], o['lean'][w])]; tilt = np.interp(HZ, [0, 200, 600, 2500, 4500, 8000], [-.5, -.3, 0, 1, 1, .6]) * o['tilt'] / 4.343; out = np.empty_like(L)
    for k in range(n):      # his own throat, its hills a little higher, and as much of the other one as `mix` says
        c = np.fft.irfft(np.interp(HZ / size, HZ, L[k])); q = np.arange(len(c)); q = np.minimum(q, len(c) - q); own = np.fft.rfft(np.where(q < 1, 0, np.where(q < 3, c, np.where(q < 70, c * o['sharp'], 0)))).real
        th = throat([F[0][k], F[1][k], F[2][k], 3500 * size, 4300 * size], np.array([70, 90, 130, 220, 300]) * o['wide'], o['slope']); out[k] = o['mix'][w] * (th - th.mean()) + (1 - o['mix'][w]) * own + tilt
    rough = o.get('rough', 0); P = at(o['pitch'][w], u) * (1 + smooth(np.random.default_rng(4).normal(0, 1, n), 5) * .012 * (1 + 3 * rough)); y = pw.synthesize(np.ascontiguousarray(P), np.exp(np.clip(out, -14, 14)), np.clip(breath * o['air'], 1e-6, .999), SR, FP)[:int(secs * SR)]; t = np.arange(len(y)) / SR
    if rough: y = y * (1 - rough * .45 * (1 + np.cos(np.pi * np.cumsum(np.interp(t, u * secs, P)) / SR)))      # every second pulse is weaker: somebody who shouts for a living
    e = np.sqrt(ss.sosfiltfilt(ss.butter(1, 22 / (SR / 2), output='sos'), y * y).clip(1e-9)); y = y / (e + .05 * e.max()) ** o['press']; y /= np.sqrt(np.mean(y * y)); y *= at(LOUD[w], t / secs); y[:40] *= np.linspace(0, 1, 40); y[-60:] *= np.linspace(1, 0, 60)
    g = np.sqrt(np.mean(x[int(v0 * SR) + 300:int(v1 * SR) - 300] ** 2)); c = x[int(b0 * SR):int(v0 * SR) + 80] * o['hit']['go' if w == 'go' else 't'] / g; c[-80:] *= np.linspace(1, 0, 80); c[:16] *= np.linspace(0, 1, 16); k = np.zeros(0)
    if w != 'go': k = x[int(k0 * SR) - 16:int(end * SR)] * o['hit']['k'] / g; k[:16] *= np.linspace(0, 1, 16); k[-300:] *= np.linspace(1, 0, 300); k *= np.exp(-np.arange(len(k)) / SR / o['ring'])
    lead, gap = len(c) - 80, int(o['gap'] * SR) if w != 'go' else 200; z = np.zeros(lead + len(y) + gap + len(k) + 100); lay(z, c, 0); lay(z, y, lead); lay(z, k, lead + len(y) + gap); return z

def machine(y, o):
    """as whole numbers, 0 in the middle"""
    y = ss.sosfilt(ss.butter(2, o['low'] / (SR / 2), 'high', output='sos'), y); y = np.tanh(y * o['drive']); f = Fraction(o['hz'], SR).limit_denominator(1000); y = ss.resample_poly(y, f.numerator, f.denominator, window=('kaiser', 6)); q = 2 ** (o['bits'] - 1) - 1; v = np.round(y / abs(y).max() * .98 * q).astype(int); return v[:np.nonzero(v)[0][-1] + 2]

if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('--take', default='A', choices=sorted(TAKES)); a.add_argument('--wav'); a.add_argument('--js', default=os.path.join(HERE, '../../src/audio/voice.js')); a = a.parse_args(); o = TAKES[a.take]; q = 2 ** (o['bits'] - 1) - 1; words = {w: machine(say(w, o), o) for w in SAID}
    if a.wav:
        for w, v in words.items(): n = int(len(v) * 32000 / o['hz']); x = v[np.minimum((np.arange(n) * o['hz'] / 32000).astype(int), len(v) - 1)] / q; wf.write(f'{a.wav}-{w}.wav', 32000, np.int16(ss.sosfilt(ss.butter(2, 7500 / 16000, output='sos'), x) * 30000))
    else:
        s = open(a.js).read(); letter = lambda c: chr(65 + c) if c < 26 else chr(71 + c)
        for w, v in words.items(): s, n = re.subn(rf"(\n      {w}: ')\w+'", lambda m: m[1] + ''.join(letter(int(round(c * 15 / q)) + 15) for c in v) + "'", s); assert n == 1, w
        s = re.sub(r'(const HZ = )\d+', rf"\g<1>{o['hz']}", s); s = re.sub(r"\w+ bits, \d+ values a second", f"{ {3: 'three', 4: 'four', 5: 'five'}[o['bits']] } bits, {o['hz']} values a second", s); open(a.js, 'w').write(s); print(f"{a.take}: " + ', '.join(f"{w} {len(v) / o['hz']:.3f} s" for w, v in words.items()) + f', {len(s)} bytes')

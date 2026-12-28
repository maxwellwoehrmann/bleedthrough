"""The announcer in src/audio/voice.js: how "TIC! TAC! GO!" came about, and how to have him say it differently.

  python3 tools/audio/voice.py                          writes the three words into src/audio/voice.js, with the rate and the number of bits
  python3 tools/audio/voice.py --take B2                another one of the TAKES below
  python3 tools/audio/voice.py --take B2 --wav /tmp/b    nothing is written into the game, only what the machine would play, /tmp/b-tic.wav, -tac, -go, 32000 Hz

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
3  Each word becomes a blow, all of them equally long (`long`): a hard front with a fist on the table under it, the vowel right behind it with its pitch falling (`pitch`: from, to, how fast), and shut. The formants lean towards the ones of THROAT, by `mix`.
4  Into the machine: loud, narrow, few values a second, few steps from top to bottom, one of them silence. How loud it is falls from outside, sixty times a second (`fall`).
Length, pitch, fall, bits and rate were chosen; a program changed the other numbers a hundred times or so and kept what a speech recogniser understood better.
"""
import argparse, functools, os, re, subprocess, tempfile
from fractions import Fraction
import numpy as np, pyworld as pw, scipy.io.wavfile as wf, scipy.signal as ss

SR, FP, HERE = 16000, 2.0, os.path.dirname(os.path.abspath(__file__)); HZ = np.linspace(0, SR / 2, 513)
SAID = dict(tic=('tick', .150, .222, .372, .445, .53), tac=('tack', .150, .222, .412, .497, .585), go=('go', .234, .250, .575, .575, .64))      # where in rms: the first consonant, his voice comes, his voice goes, the second consonant, the end
THROAT = dict(      # three formants, [how far through the vowel, Hz]
    tic=([[0, 330], [.25, 430], [.7, 440], [1, 350]], [[0, 1850], [.25, 2050], [.7, 2100], [1, 2250]], [[0, 2700], [.25, 2650], [.7, 2620], [1, 2480]]),
    tac=([[0, 420], [.2, 690], [.75, 730], [1, 520]], [[0, 1800], [.25, 1740], [.65, 1690], [1, 1950]], [[0, 2650], [.25, 2480], [.65, 2420], [1, 2250]]),
    go=([[0, 280], [.1, 500], [.5, 530], [1, 400]], [[0, 1300], [.12, 1020], [.5, 940], [1, 800]], [[0, 2050], [.12, 2250], [.5, 2350], [1, 2250]]))
TAKES = dict(
    A2=dict(      # the one in the game: short, hard, still a man
        pitch=dict(tic=(190, 120, 0.03), tac=(180, 105, 0.035), go=(180, 75, 0.06)),
        front=dict(tic=0.028, tac=0.022, go=0.012), gap=dict(tic=0.05, tac=0.037, go=0), last=dict(tic=0.035, tac=0.032, go=0),
        lean=dict(tic=(1, 0.957, 1.032), tac=(1.016, 0.95, 0.961), go=(0.9, 0.889, 1.066)), mix=dict(tic=0.118, tac=0.4, go=0.065),
        long=0.2, tilt=9.432, sharp=1.131, wide=1.246, slope=-4.5, air=0.5, press=0.736, hit=dict(t=1.372, k=1.225, go=1.518), low=200, drive=0.8, fist=0.8, fall=dict(tic=0.14, tac=0.14, go=0.095), hz=7000, bits=3),
    B2=dict(      # hardly a word any more: the pitch falls much further and faster
        pitch=dict(tic=(330, 120, 0.022), tac=(300, 105, 0.024), go=(290, 70, 0.035)),
        front=dict(tic=0.028, tac=0.025, go=0.012), gap=dict(tic=0.05, tac=0.035, go=0), last=dict(tic=0.033, tac=0.032, go=0),
        lean=dict(tic=(1, 0.957, 1.032), tac=(1.016, 0.95, 1), go=(0.9, 0.912, 1.066)), mix=dict(tic=0.064, tac=0.4, go=0.078),
        long=0.18, tilt=9.432, sharp=1.14, wide=1.246, slope=-4.401, air=0.5, press=0.651, hit=dict(t=1.372, k=1.2, go=1.5), low=200, drive=0.8, fist=1.3, fall=dict(tic=0.065, tac=0.065, go=0.06), hz=6500, bits=3),
    C2=dict(      # bigger, deeper and heavier
        pitch=dict(tic=(140, 88, 0.03), tac=(132, 80, 0.035), go=(135, 55, 0.06)),
        front=dict(tic=0.028, tac=0.023, go=0.012), gap=dict(tic=0.05, tac=0.041, go=0), last=dict(tic=0.036, tac=0.032, go=0),
        lean=dict(tic=(1, 0.957, 1.032), tac=(1.016, 0.951, 0.943), go=(0.9, 0.977, 1.066)), mix=dict(tic=0.064, tac=0.464, go=0),
        long=0.21, tilt=9.432, sharp=1.068, wide=0.994, slope=-4.5, air=0.5, press=0.925, hit=dict(t=0.845, k=1.2, go=1.5), low=130, drive=0.8, fist=1.1, fall=dict(tic=0.14, tac=0.14, go=0.12), hz=7000, bits=3, size=0.9))

def at(points, u): p = np.array(points, float); return np.interp(u, p[:, 0], p[:, 1])
def lay(y, x, i): x = x[:len(y) - i]; y[i:i + len(x)] += x

@functools.lru_cache(None)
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
    """one word, exactly o['long'] seconds: a hard front, the vowel right behind it and falling, and shut. How loud it is over time is not in here, but in the machine (FALL in voice.js)"""
    name, b0, v0, v1, k0, end = SAID[w]; x, S, A = spoken(name); long, size, front, kl, gap = int(o['long'] * SR), o.get('size', 1), int(o['front'][w] * SR), int(o['last'][w] * SR), int(o['gap'][w] * SR); secs = (long - front - gap - kl) / SR
    n = int(secs * 1000 / FP) + 2; t = np.arange(n) * FP / 1000; u = np.clip(t / secs, 0, 1); pos = (v0 + (v1 - v0) * (.12 + .8 * u)) * 1000 / FP; i = np.clip(pos.astype(int), 0, len(S) - 2); f = (pos - i)[:, None]; L = np.log(S[i] + 1e-12) * (1 - f) + np.log(S[i + 1] + 1e-12) * f; breath = A[i] * (1 - f) + A[i + 1] * f
    F = [at(p, .15 + .75 * u) * size * m for p, m in zip(THROAT[w], o['lean'][w])]; tilt = np.interp(HZ, [0, 200, 600, 2500, 4500, 8000], [-.5, -.3, 0, 1, 1, .6]) * o['tilt'] / 4.343; out = np.empty_like(L)
    for k in range(n):      # his own throat, its hills a little higher, and as much of the other one as `mix` says
        c = np.fft.irfft(np.interp(HZ / size, HZ, L[k])); q = np.arange(len(c)); q = np.minimum(q, len(c) - q); own = np.fft.rfft(np.where(q < 1, 0, np.where(q < 3, c, np.where(q < 70, c * o['sharp'], 0)))).real
        th = throat([F[0][k], F[1][k], F[2][k], 3500 * size, 4300 * size], np.array([70, 90, 130, 220, 300]) * o['wide'], o['slope']); out[k] = o['mix'][w] * (th - th.mean()) + (1 - o['mix'][w]) * own + tilt
    hi, lo, tau = o['pitch'][w]; P = lo + (hi - lo) * np.exp(-t / tau); y = pw.synthesize(np.ascontiguousarray(P), np.exp(np.clip(out, -14, 14)), np.clip(breath * o['air'], 1e-6, .999), SR, FP)[:int(secs * SR)]; y = y / (abs(ss.hilbert(y)) + .25 * abs(y).max()) ** o['press']; y /= np.sqrt(np.mean(y * y)); y[-48:] *= np.linspace(1, 0, 48)
    def piece(a, m, last): c = x[int(a * SR):int(a * SR) + m].copy(); c /= np.sqrt(ss.sosfiltfilt(ss.butter(1, 60 / (SR / 2), output='sos'), c * c).clip(1e-9) if len(c) > 30 else np.mean(c * c)); c[-last:] *= np.linspace(1, 0, last); return c
    z = np.zeros(long); z[front:front + len(y)] = y; over = int(.006 * SR); lay(z, piece(b0, front + over, over) * o['hit']['go' if w == 'go' else 't'], 0); T = np.arange(int(.03 * SR)) / SR      # and under the front a fist on the table: a sine that falls from 500 to 90 Hz
    if o['fist']: lay(z, o['fist'] * np.sin(2 * np.pi * (90 * T + 410 * .008 * (1 - np.exp(-T / .008)))) * np.linspace(1, 0, len(T)), 0)
    if w != 'go': lay(z, piece(k0, kl, 16) * o['hit']['k'], long - kl)
    return z

def machine(y, o):
    """as whole numbers, 0 in the middle"""
    y = ss.sosfilt(ss.butter(2, o['low'] / (SR / 2), 'high', output='sos'), y); y = np.tanh(y * o['drive']); f = Fraction(o['hz'], SR).limit_denominator(1000); y = ss.resample_poly(y, f.numerator, f.denominator, window=('kaiser', 6)); q = 2 ** (o['bits'] - 1) - 1; return np.round(np.clip(y / np.sort(abs(y))[-9], -1, 1) * .98 * q).astype(int)

def fall(n, secs): return np.exp(-np.floor(np.arange(n) / 32000 * 60) / 60 / secs)      # a new level sixty times a second, as the machine sets it
def played(v, o, w): n = int(len(v) * 32000 / o['hz']); x = v[np.minimum((np.arange(n) * o['hz'] / 32000).astype(int), len(v) - 1)] / (2 ** (o['bits'] - 1) - 1); return ss.sosfilt(ss.butter(2, 7500 / 16000, output='sos'), x * fall(n, o['fall'][w]))

if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('--take', default='A2', choices=sorted(TAKES)); a.add_argument('--wav'); a.add_argument('--js', default=os.path.join(HERE, '../../src/audio/voice.js')); a = a.parse_args(); o = TAKES[a.take]; q = 2 ** (o['bits'] - 1) - 1; words = {w: machine(say(w, o), o) for w in SAID}
    if a.wav:
        for w, v in words.items(): wf.write(f'{a.wav}-{w}.wav', 32000, np.int16(np.clip(played(v, o, w), -1, 1) * 30000))
    else:
        s = open(a.js).read(); letter = lambda c: chr(65 + c) if c < 26 else chr(71 + c)
        for w, v in words.items(): s, n = re.subn(rf"(\n      {w}: ')\w+'", lambda m: m[1] + ''.join(letter(int(round(c * 15 / q)) + 15) for c in v) + "'", s); assert n == 1, w
        s = re.sub(r'(const HZ = )\d+(, FALL = )\{[^}]*\}', lambda m: f"{m[1]}{o['hz']}{m[2]}{{ " + ', '.join(f'{w}: {x}' for w, x in o['fall'].items()) + ' }', s); s = re.sub(r"\w+ bits, \d+ values a second", f"{ {3: 'three', 4: 'four', 5: 'five'}[o['bits']] } bits, {o['hz']} values a second", s); open(a.js, 'w').write(s); print(f"{a.take}: " + ', '.join(f"{w} {len(v) / o['hz']:.3f} s" for w, v in words.items()) + f', {len(s)} bytes')

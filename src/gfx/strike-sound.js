/* BLEEDTHROUGH: the sounds of the pen, from the thumb to their face. They join the others in src/audio/sfx.js: everything there is rendered in workers from the source
   text of one function, so this one is written into it before the audio starts. No sound here is needed for anything: without this file the calls are silent.

     slam_x   the pen slams an X onto the last square: a fist on a desk, and something wet between them. step: how many of them it has been without lifting
     snag     the brush catches on an X. step: which one
     slash    the brush itself, short and wet
     taut     a wet string that somebody has plucked
     arm      the last blow: the sleeve, going up
     undo     a stroke nobody finished runs back
     dive     Computers: there is a hole in the page. The pen goes down it in eight bits and comes up out of another one, 75 ms later

   What the whole thing sings is in src/audio/sfx.js: line_loaded, strike, hold_on, cross_out, and two that last as long as somebody does it, brush and simmer */
(function (BT) {
  'use strict';
  const Parts = (BT.AudioParts = BT.AudioParts || {});
  function heart(D) {
    const sr = D.sr, { sin, cos, pow, exp, abs, min, max, floor, PI } = Math, TAU = PI * 2, { buf, clamp, lerp, add, modes, burst, thump, eqs, sweep, fade, soft } = D, fx = D.fx;
    /* hairs on paper: noise with a grain, as loud and as bright as the hand is quick. v(x) 0..1, x 0..1 */
    const hairs = (out, o) => { const { R, dur, at = 0, a = 1, lo = 500, hi = 3800, q = 0.7, grain = 60, v = (x) => pow(sin(PI * x), 0.7) } = o, b = buf(dur), n = b.length; let g = 1, tg = 1, z = 0; for (let i = 0; i < n; i++) { const s = v(i / n); if (i % grain === 0) tg = 0.25 + 1.5 * pow(R(), 1.5); g += (tg - g) * 0.09; z += ((R() * 2 - 1) - z) * 0.55; b[i] = z * g * s; } sweep(b, 'bp', (t) => lo + (hi - lo) * v(clamp(t / dur, 0, 1)), q); fade(b, 0.003, 0.012); return add(out, b, a, at); };
    /* a string that is wound tighter while it sounds, wet: every overtone bends with it */
    const wind = (out, o) => { const { at = 0, dur, f0, f1, a = 1, trem = 0, R } = o, b = buf(dur), n = b.length; let p = 0; for (let i = 0; i < n; i++) { const t = i / sr, x = i / n, f = f0 * pow(f1 / f0, 1 - pow(1 - x, 3)) * (1 + 0.006 * sin(t * 41)); p += f / sr; const e = min(1, t / 0.004) * exp(-t * (3.2 / dur)) * (trem ? 0.62 + 0.38 * sin(TAU * trem * t) : 1); b[i] = e * (0.7 * sin(TAU * p) + 0.75 * sin(TAU * p * 2.003) * exp(-t * 2.5) + 0.6 * sin(TAU * p * 3.01) * exp(-t * 3.5) + 0.45 * sin(TAU * p * 5.02) * exp(-t * 5) + 0.3 * sin(TAU * p * 7.05) * exp(-t * 8)); } void R; soft(b, 3.4); fade(b, 0.001, 0.03); return add(out, b, a, at); };
    const drip = (out, f, at, a, t60 = 0.06) => { let p = 0; const s = floor(at * sr), n = min(out.length - s, floor(t60 * 1.6 * sr)); for (let i = 0; i < n; i++) { const t = i / sr; p += f * (1 + 1.1 * t / t60) / sr; out[s + i] += a * sin(TAU * p) * exp(-6.9 * t / t60) * min(1, t / 0.002); } };
    const above = (pc, base) => base + ((((pc - base) % 12) + 12) % 12), chordal = (K, base, i) => { const m0 = above(K.root, base), off = K.pcs.map((pc) => (((pc - m0) % 12) + 12) % 12).sort((x, y) => x - y); return m0 + off[i % off.length] + 12 * floor(i / off.length); };

    fx('taut', { rr: 5, db: -15, pri: 1, jit: 30, rev: 0.1, gap: 120, poly: 3 }, (k, R) => { const b = buf(0.55), z = R.r(0.97, 1.04); wind(b, { dur: 0.5, f0: 175 * z, f1: 191 * z, a: 0.8, trem: 15 + k, R }); hairs(b, { R, dur: 0.3, at: 0.03, a: 0.16, lo: 900, hi: 2100, q: 2, grain: 420 }); return b; });
    fx('snag', { rr: 6, db: -6, pri: 3, jit: 35, gap: 12, poly: 8, rev: 0.08, aside: [-5, 0.08], tone: (s, K) => [{ inst: 'tick', n: chordal(K, 57, s * 2), vel: 0.9, db: 3 }] }, (k, R) => { const b = buf(0.17); burst(b, { a: 0.9, t60: 0.012, att: 0.0006, eq: [['bp', 2100, 0.8]], R }); thump(b, { a: 0.8, f1: 260, f0: 120, tau: 0.01, t60: 0.05 }); hairs(b, { R, dur: 0.07, at: 0.004, a: 0.6, lo: 900, hi: 3300, v: (x) => pow(1 - x, 1.4) }); return b; });
    fx('slash', { rr: 5, db: -4, pri: 3, jit: 45, rev: 0.16, gap: 40, aside: [-7, 0.16] }, (k, R) => { const chs = [buf(0.42), buf(0.42)]; chs.forEach((b, c) => { hairs(b, { R, dur: R.r(0.2, 0.25), at: c * 0.004, a: 1, lo: 420, hi: R.r(3600, 4600), v: (x) => pow(sin(PI * pow(x, 0.55)), 0.8), grain: 44 }); hairs(b, { R, dur: 0.34, a: 0.3, lo: 160, hi: 700, q: 1.1, v: (x) => pow(sin(PI * pow(x, 0.4)), 1.2) }); }); return chs; });
    fx('slam_x', { rr: 4, db: -3, pri: 4, jit: 20, gap: 40, poly: 3, rev: 0.12, aside: [-4, 0.12], tone: (s, K) => [{ inst: 'tick', n: chordal(K, 52, s * 2), vel: 1, db: 4 }, { inst: 'tick', n: chordal(K, 64, s * 2 + 1), vel: 0.9, db: 0, t: 0.03 }] }, (k, R) => { const b = buf(0.32); thump(b, { a: 1, f1: 150, f0: 58, tau: 0.022, t60: 0.16 }); burst(b, { a: 1, t60: 0.018, att: 0.0004, eq: [['bp', 1500, 0.7]], R }); burst(b, { a: 0.7, t60: 0.02, at: 0.034, att: 0.0005, eq: [['bp', 2300, 0.8]], R }); hairs(b, { R, dur: 0.09, at: 0.002, a: 0.8, lo: 300, hi: 2400, v: (x) => pow(1 - x, 1.8) }); for (let i = 0; i < 3; i++) drip(b, R.r(500, 1100), 0.05 + i * R.r(0.02, 0.05), 0.2, 0.04); return b; });
    fx('arm', { rr: 2, db: -13, pri: 2, jit: 30, rev: 0.2, gap: 300, poly: 1 }, (k, R) => { const b = buf(0.5); hairs(b, { R, dur: 0.44, a: 1, lo: 140, hi: 900, q: 0.9, v: (x) => pow(sin(PI * pow(x, 1.3)), 1.3), grain: 90 }); return b; });
    fx('undo', { rr: 2, db: -13, pri: 1, jit: 40, gap: 150, poly: 1 }, (k, R) => { const b = buf(0.3); hairs(b, { R, dur: 0.2, a: 0.8, lo: 500, hi: 1900, v: (x) => pow(x, 1.5) * (1 - pow(x, 9)) }); drip(b, 700, 0.19, 0.6, 0.05); return b; });
    /* a blip as a screen would make it: few steps, few samples */
    const blip = (out, at, d, f0, f1, a, hold) => { const s = floor(at * sr), n = floor(d * sr); let p = 0, v = 0; for (let i = 0; i < n && s + i < out.length; i++) { const x = i / n; p += f0 * pow(f1 / f0, x) / sr; if (i % hold === 0) v = (p % 1 < 0.5 ? 1 : -1) * (1 - 0.25 * floor(x * 3)); out[s + i] += a * v * min(1, i / 24, (n - i) / 50); } };
    fx('dive', { rr: 4, db: -9, pri: 1, jit: 40, gap: 60, poly: 2, rev: 0.05, aside: [-4, 0.15] }, (k, R) => { const b = buf(0.17), z = R.r(0.94, 1.07); hairs(b, { R, dur: 0.03, a: 0.5, lo: 900, hi: 2600, v: (x) => 1 - x }); blip(b, 0.004, 0.058, 1050 * z, 190 * z, 0.5, 7); burst(b, { a: 0.5, t60: 0.02, at: 0.056, att: 0.001, eq: [['bp', 420, 0.9]], R }); blip(b, 0.076, 0.052, 240 * z, 1420 * z, 0.45, 5); drip(b, 900 * z, 0.124, 0.4, 0.035); return b; });
    void cos; void abs; void max; void lerp; void modes;
  }
  const old = Parts.effects; if (!old) return;
  Parts.effects = new Function(`return function effects(D){(${old.toString()})(D);(${heart.toString()})(D);}`)();
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

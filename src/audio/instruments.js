/* TIC TAC GO — the band.
 *
 * Every instrument is computed, never sampled. This file holds two self-contained functions:
 *   toolkit(D)      small DSP library: modal banks, waveguide strings, voices, filters, rooms
 *   instruments(D)  the instruments themselves, registered with D.def(id, meta, render)
 *
 * They are sent to Web Workers as source text (Function.toString), so they must not close over
 * anything outside themselves: everything comes in through D.
 *
 * meta: { lo, hi, step        range in MIDI notes and spacing of the rendered zones
 *         vel:[..]            velocity layers, 0..1 (timbre only: every layer is loudness matched)
 *         rr                  round robin variations
 *         att, rel            playback attack and release in seconds
 *         hz                  the rate it is computed at (44100). Lower is faster: use it where nothing lives up there
 *         cut                 how it may be shortened when a song only plays short notes: true for sounds that die
 *                             away, or the seconds a looped one lasts. Without it the whole zone is always rendered
 *         kit:{name:{...}}    drum kits: named voices in place of pitches }
 * render(note, vel, rr, R) returns { ch:[L] or [L,R], loop:[a,b]? } in samples.
 *
 * What leaves a worker is packed for a phone (D.pack): 16 bit, one channel where two say the same thing, and the
 * lowest sample rate that loses nothing anyone can hear. Nothing here needs to think about that.
 */
(function (BT) {
  'use strict';
  const Parts = (BT.AudioParts = BT.AudioParts || {});

  /* ------------------------------------------------------------------ toolkit */
  Parts.toolkit = function toolkit(D) {
    const sr = D.sr, TAU = Math.PI * 2;
    const { sin, cos, pow, exp, abs, min, max, floor, round, sqrt, tanh, atan2, PI } = Math;
    D.defs = D.defs || {};
    D.def = (id, meta, render) => { D.defs[id] = Object.assign({ id, vel: [1], rr: 1, att: 0.002, rel: 0.08, step: 3 }, meta, { render }); };
    D.mtof = (m) => 440 * pow(2, (m - 69) / 12);
    D.db = (d) => pow(10, d / 20);
    D.cents = (c) => pow(2, c / 1200);
    D.len = (s) => max(1, round(s * sr));
    D.cap = Infinity; // seconds this zone will be needed for, set by renderZone
    D.buf = (s) => new Float32Array(D.len(min(s, D.cap)));
    D.nz = sqrt(sr / 44100); // white noise spread over fewer hertz has to be quieter to sound the same
    D.clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
    D.lerp = (a, b, t) => a + (b - a) * t;

    /* xorshift noise: r() 0..1, r.w() -1..1, r.r(a,b) range, r.g() roughly gaussian */
    D.random = (seed) => {
      let a = (seed >>> 0) || 0x9e3779b9;
      const u = () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return (a >>> 0) / 4294967296; };
      for (let i = 0; i < 6; i++) u();
      u.w = () => u() * 2 - 1;
      u.r = (lo, hi) => lo + (hi - lo) * u();
      u.g = () => (u() + u() + u() + u() - 2) * 1.0;
      u.pick = (arr) => arr[floor(u() * arr.length)];
      return u;
    };
    D.hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

    /* ---- buffers */
    D.add = (dst, src, g = 1, at = 0) => { const s = round(at * sr), n = min(src.length, dst.length - s); for (let i = max(0, -s); i < n; i++) dst[i + s] += src[i] * g; return dst; };
    D.gain = (b, g) => { for (let i = 0; i < b.length; i++) b[i] *= g; return b; };
    D.fade = (b, a, z) => {
      const A = min(b.length, round(a * sr)), Z = min(b.length, round(z * sr)), n = b.length;
      for (let i = 0; i < A; i++) b[i] *= 0.5 - 0.5 * cos(PI * i / A);
      for (let i = 0; i < Z; i++) b[n - 1 - i] *= 0.5 - 0.5 * cos(PI * i / Z);
      return b;
    };
    /* multiply by a breakpoint envelope [[t,v],...], straight lines */
    D.shape = (b, pts) => {
      let k = 0;
      for (let i = 0; i < b.length; i++) {
        const t = i / sr;
        while (k < pts.length - 2 && t >= pts[k + 1][0]) k++;
        const p = pts[k], q = pts[k + 1] || p, d = q[0] - p[0];
        const x = d > 0 ? D.clamp((t - p[0]) / d, 0, 1) : 1;
        b[i] *= p[1] + (q[1] - p[1]) * x;
      }
      return b;
    };
    D.decay = (b, t60, start = 0) => { const r = pow(10, -3 / (t60 * sr)); let g = 1; for (let i = round(start * sr); i < b.length; i++) { b[i] *= g; g *= r; } return b; };
    D.peak = (chs) => { let p = 0; for (const c of chs) for (let i = 0; i < c.length; i++) { const a = abs(c[i]); if (a > p) p = a; } return p; };

    /* ---- filters: biquads in place */
    D.coef = (type, f, q = 0.707, g = 0) => {
      f = D.clamp(f, 8, sr * 0.48);
      const w = TAU * f / sr, cs = cos(w), sn = sin(w), al = sn / (2 * q), A = pow(10, g / 40);
      let b0, b1, b2, a0, a1, a2;
      switch (type) {
        case 'lp': b1 = 1 - cs; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
        case 'hp': b1 = -(1 + cs); b0 = b2 = -b1 / 2; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
        case 'bp': b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
        case 'pk': b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A; break;
        case 'ls': { const s = 2 * sqrt(A) * al; b0 = A * (A + 1 - (A - 1) * cs + s); b1 = 2 * A * (A - 1 - (A + 1) * cs); b2 = A * (A + 1 - (A - 1) * cs - s); a0 = A + 1 + (A - 1) * cs + s; a1 = -2 * (A - 1 + (A + 1) * cs); a2 = A + 1 + (A - 1) * cs - s; break; }
        default: { const s = 2 * sqrt(A) * al; b0 = A * (A + 1 + (A - 1) * cs + s); b1 = -2 * A * (A - 1 + (A + 1) * cs); b2 = A * (A + 1 + (A - 1) * cs - s); a0 = A + 1 - (A - 1) * cs + s; a1 = 2 * (A - 1 - (A + 1) * cs); a2 = A + 1 - (A - 1) * cs - s; }
      }
      return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
    };
    D.eq = (b, type, f, q, g) => {
      const [b0, b1, b2, a1, a2] = D.coef(type, f, q, g);
      let z1 = 0, z2 = 0;
      for (let i = 0; i < b.length; i++) { const x = b[i], y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; b[i] = y; }
      return b;
    };
    /* chain: D.eqs(buf, [['hp',80],['pk',300,1,-4]]) */
    D.eqs = (b, list) => { for (const e of list) D.eq(b, e[0], e[1], e[2], e[3]); return b; };
    /* parallel resonators, a cheap wooden or metal body */
    D.body = (b, list, dry = 1) => {
      const out = new Float32Array(b.length);
      for (const [f, q, g] of list) {
        const [b0, , b2, a1, a2] = D.coef('bp', f, q);
        let z1 = 0, z2 = 0;
        for (let i = 0; i < b.length; i++) { const x = b[i], y = b0 * x + z1; z1 = -a1 * y + z2; z2 = b2 * x - a2 * y; out[i] += y * g; }
      }
      for (let i = 0; i < b.length; i++) b[i] = b[i] * dry + out[i];
      return b;
    };
    /* state variable filter with a moving cutoff. fc(t) in Hz, evaluated every 32 samples */
    D.sweep = (b, type, fc, q = 0.707) => {
      let s1 = 0, s2 = 0, g = 0, a1 = 0, a2 = 0, a3 = 0;
      const k = 1 / q, lp = type === 'lp', bp = type === 'bp';
      for (let i = 0; i < b.length; i++) {
        if ((i & 31) === 0) { g = Math.tan(PI * D.clamp(fc(i / sr), 10, sr * 0.45) / sr); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
        const v0 = b[i], v3 = v0 - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
        s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
        b[i] = lp ? v2 : bp ? v1 * k : v0 - k * v1 - v2;
      }
      return b;
    };
    D.dc = (b) => { let x1 = 0, y1 = 0; const r = 1 - 60 / sr; for (let i = 0; i < b.length; i++) { const x = b[i]; y1 = x - x1 + r * y1; x1 = x; b[i] = y1; } return b; };

    /* ---- nonlinearities. sat runs at 2x with a small halfband so high gain does not fizz */
    const TH = new Float64Array(8194); for (let i = 0; i < 8194; i++) TH[i] = tanh((i - 4096) / 512);
    const th = (x) => { if (x > 7.99) return 1; if (x < -7.99) return -1; const y = x * 512 + 4096, k = y | 0; return TH[k] + (TH[k + 1] - TH[k]) * (y - k); }; // tanh to six digits, five times faster
    D.soft = (b, drive, bias = 0) => { const o = tanh(bias), n = 1 / (tanh(drive + bias) - o); for (let i = 0; i < b.length; i++) b[i] = (th(b[i] * drive + bias) - o) * n; return b; };
    D.sat = (b, drive, bias = 0) => {
      const o = tanh(bias); let p = 0, h1 = 0, h2 = 0;
      for (let i = 0; i < b.length; i++) {
        const x = b[i], m = th((p + x) * 0.5 * drive + bias) - o, e = th(x * drive + bias) - o;
        const y = 0.25 * h1 + 0.5 * m + 0.25 * e; p = x; h1 = e; b[i] = 0.8 * y + 0.2 * h2; h2 = y;
      }
      return b;
    };

    /* ---- sources */
    /* decaying sine partials. each mode: [freq, amp, t60, phase=0, start=0] */
    D.modes = (out, list) => {
      const N = out.length;
      for (const m of list) {
        const f = m[0], a = m[1]; if (!a || !(f > 5) || f > sr * 0.45) continue;
        const w = TAU * f / sr, r = pow(10, -3 / (m[2] * sr)), ph = m[3] || 0, s = round((m[4] || 0) * sr);
        const c1 = 2 * r * cos(w), c2 = r * r, n = min(N, s + Math.ceil(m[2] * sr * 1.55));
        let y1 = a * sin(ph - w) / r, y2 = a * sin(ph - 2 * w) / c2;
        for (let i = s; i < n; i++) { const y = c1 * y1 - c2 * y2; out[i] += y; y2 = y1; y1 = y; }
      }
      return out;
    };
    /* filtered noise burst. {a, t60, at, att, hold, eq:[[type,f,q,g]], R, dur} */
    D.burst = (out, o) => {
      const R = o.R, n = min(D.len(o.dur || (o.att || 0) + (o.hold || 0) + o.t60 * 1.3 + 0.004), out.length - round((o.at || 0) * sr));
      if (n <= 0) return out;
      const nz = D.nz, b = new Float32Array(n), A = max(1, (o.att || 0.0004) * sr), H = A + (o.hold || 0) * sr, r = pow(10, -3 / (o.t60 * sr));
      let g = 1;
      for (let i = 0; i < n; i++) { if (i > H) g *= r; b[i] = (R() * 2 - 1) * nz * (i < A ? i / A : g); }
      if (o.eq) D.eqs(b, o.eq);
      D.fade(b, 0, min(0.01, n / sr / 4));
      return D.add(out, b, o.a == null ? 1 : o.a, o.at || 0);
    };
    /* sine with a pitch drop: f1 -> f0 with time constant tau; the core of every drum */
    D.thump = (out, o) => {
      let p = o.ph || 0, g = o.a == null ? 1 : o.a; const s = round((o.at || 0) * sr), r = pow(10, -3 / (o.t60 * sr)), k = exp(-1 / (o.tau * sr)), A = (o.att || 0.0006) * sr;
      let d = o.f1 - o.f0;
      for (let i = s; i < out.length; i++) { const j = i - s; out[i] += sin(p) * g * (j < A ? j / A : 1); p += TAU * (o.f0 + d) / sr; d *= k; g *= r; if (g < 1e-5) break; }
      return out;
    };
    /* band limited saw or pulse through a per-sample frequency curve. fq(t) evaluated every 16 samples */
    D.saw = (out, fq, g = 1, ph = 0, pw = 0) => {
      let p = ph, inc = 0; const N = out.length;
      const blep = (x, d) => { if (x < d) { x /= d; return x + x - x * x - 1; } if (x > 1 - d) { x = (x - 1) / d; return x * x + x + x + 1; } return 0; };
      for (let i = 0; i < N; i++) {
        if ((i & 15) === 0) inc = fq(i / sr) / sr;
        p += inc; if (p >= 1) p -= 1;
        let s = 2 * p - 1 - blep(p, inc);
        if (pw) { let q = p + pw; if (q >= 1) q -= 1; s -= 2 * q - 1 - blep(q, inc); }
        out[i] += s * g;
      }
      return out;
    };
    D.sine = (out, fq, amp, ph = 0) => { let p = ph, inc = 0, a = 0; const fa = typeof amp === 'function'; for (let i = 0; i < out.length; i++) { if ((i & 15) === 0) { inc = TAU * fq(i / sr) / sr; a = fa ? amp(i / sr) : amp; } out[i] += sin(p) * a; p += inc; } return out; };

    /* ---- waveguide string (extended Karplus-Strong).
       f, dur, t60 at the fundamental, t60hi at fhi, pos pluck position, soft pluck lowpass Hz,
       grit noise in the pluck, disp [stages, coef] stiffness, pick click amount */
    D.string = (o) => {
      const f = o.f, w0 = TAU * f / sr, whi = TAU * min(o.fhi || 3000, sr * 0.4) / sr, out = D.buf(o.dur), N = out.length, R = o.R;
      const g0 = pow(10, -3 / (f * o.t60)), g1 = pow(10, -3 / (f * min(o.t60hi, o.t60)));
      const mag = (a, w) => (1 - a) / sqrt(1 - 2 * a * cos(w) + a * a);
      let lo = 0, hi = 0.9995;
      for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (mag(m, whi) / mag(m, w0) > g1 / g0) lo = m; else hi = m; }
      const a = lo, g = min(0.99999, g0 / mag(a, w0));
      let pd = atan2(a * sin(w0), 1 - a * cos(w0)) / w0;
      const ds = o.disp ? o.disp[0] : 0, dc = o.disp ? o.disp[1] : 0;
      const apd = (c, w) => { const re1 = c + cos(w), im1 = -sin(w), re2 = 1 + c * cos(w), im2 = -c * sin(w); return -(atan2(im1, re1) - atan2(im2, re2)) / w; };
      if (ds) pd += ds * apd(dc, w0);
      const P = sr / f, T = P - pd; let M = floor(T - 0.15), fr = T - M;
      if (M < 2) { M = 2; fr = 1; }
      /* solve the fractional allpass for the exact phase delay at f */
      let c = (1 - fr) / (1 + fr); for (let i = 0; i < 6; i++) { const e = apd(c, w0) - fr; c += e * 0.4; c = D.clamp(c, -0.6, 0.95); }
      /* pluck: a rectangle one pluck-position wide has exactly the harmonics of a plucked string */
      const L = max(4, round(P)), ex = new Float32Array(L + 64), pw = max(1, round(P * (o.pos || 0.2))), grit = o.grit || 0;
      for (let i = 0; i < L; i++) ex[i] = ((i < pw ? 1 - pw / L : -pw / L)) + (grit ? (R() * 2 - 1) * grit * D.nz : 0);
      D.eq(ex, 'lp', o.soft || 6000, 0.6); if (o.soft2) D.eq(ex, 'lp', o.soft2, 0.6);
      const line = new Float64Array(M + 1); let ip = 0, lpz = 0, apx = 0, apy = 0;
      const dx = new Float64Array(ds + 1), dy = new Float64Array(ds + 1); let dx0 = 0, dy0 = 0, dx1 = 0, dy1 = 0;
      for (let i = 0; i < N; i++) {
        let x = line[ip];
        const y = c * x + apx - c * apy; apx = x; apy = y; x = y;
        if (ds === 2) { const v = dc * x + dx0 - dc * dy0, w = dc * v + dx1 - dc * dy1; dx0 = x; dy0 = v; dx1 = v; dy1 = w; x = w; } else for (let s = 0; s < ds; s++) { const v = dc * x + dx[s] - dc * dy[s]; dx[s] = x; dy[s] = v; x = v; }
        lpz = x * (1 - a) + lpz * a;
        const v = lpz * g + (i < ex.length ? ex[i] : 0);
        line[ip] = v; if (++ip >= M) ip = 0;
        out[i] = v;
      }
      return out;
    };
    /* pickup or bridge comb: subtracts a delayed copy (delay in seconds) */
    D.comb = (b, d, g) => { const n = max(1, round(d * sr)); for (let i = b.length - 1; i >= n; i--) b[i] -= b[i - n] * g; return b; };
    /* read a buffer with a wandering playhead: cents(t) of pitch deviation */
    D.warp = (b, cents) => {
      const out = new Float32Array(b.length); let p = 0, inc = 1;
      for (let i = 0; i < b.length; i++) {
        if ((i & 15) === 0) inc = pow(2, cents(i / sr) / 1200);
        const k = p | 0; if (k + 2 >= b.length) break; const fr = p - k, y0 = b[k ? k - 1 : 0], y1 = b[k], y2 = b[k + 1], y3 = b[k + 2];
        out[i] = y1 + 0.5 * fr * (y2 - y0 + fr * (2 * y0 - 5 * y1 + 4 * y2 - y3 + fr * (3 * (y1 - y2) + y3 - y0))); p += inc;
      }
      return out;
    };

    /* ---- one wind or brass player, additive.
       f, spec(hz, h, dyn) -> amplitude, dyn(t) loudness curve, dyn0 the layer's loudness,
       scoop cents at the start, vr/vd/vo vibrato rate, depth in cents and onset, breath {a, eq}
       jit pitch jitter in cents. Returns {ch, loop} with an exact loop, or no loop when the zone is cut short. */
    const sines = {};
    D.wind = (o) => {
      const R = o.R, BL = 16 * max(1, round(4 * sr / 44100)), cyc = o.vc || 6, vr0 = o.vr || 5.2, nPre = round((o.pre || 0.75) * sr / BL) * BL, pre = nPre / sr;
      const kLoop = max(1, round(o.f * cyc / vr0)), nLoop = round(kLoop * sr / o.f / BL) * BL, f = kLoop * sr / nLoop, vr = cyc * sr / nLoop;
      const all = nPre + nLoop, nb = all / BL, whole = D.cap * sr >= all, N = whole ? all : max(BL, floor(D.cap * sr / BL) * BL), out = new Float32Array(N);
      const H = min(o.maxh || 56, floor(min(o.top || 11000, sr * 0.42) / f));
      const amp = (t, h) => {
        const d = o.dyn(min(t, pre)), lag = (o.lag || 0) * (h - 1) / H, dd = D.clamp(d - lag * exp(-t / 0.05), 0, 1);
        const e = 1 - exp(-t / ((o.at || 0.012) * (1 + (o.hlag || 0) * h / H)));
        return o.spec(f * h, h, dd * (o.dyn0 || 1)) * d * e / (1 + pow(f * h / (o.air || 6500), 5));
      };
      /* harmonics 86 dB under the strongest one are not worth computing */
      let K = H; { const full = (h) => o.spec(f * h, h, o.dyn0 || 1) / (1 + pow(f * h / (o.air || 6500), 5)); let m = 0; for (let h = 1; h <= H; h++) m = max(m, abs(full(h))); while (K > 1 && abs(full(K)) < m * 5e-5) K--; }
      /* pitch curve first, then stretch it so the loop holds a whole number of cycles */
      const inc = new Float64Array(nb + 1); let wob = 0, sum = 0;
      for (let k = 0; k <= nb; k++) {
        const t = k * BL / sr; wob = k * BL >= nPre ? 0 : wob * 0.97 + R.w() * (o.jit || 1.5) * 0.25 * min(1, (pre - t) * 8);
        const v = (o.vd || 0) * D.clamp((t - (o.vo || 0.25)) / 0.35, 0, 1) * sin(TAU * vr * (t - pre));
        inc[k] = f * pow(2, ((o.scoop || 0) * exp(-t / (o.st || 0.045)) + v + wob) / 1200) * TAU / sr;
      }
      inc[nb] = inc[nPre / BL]; for (let k = nPre / BL; k < nb; k++) sum += (inc[k] + inc[k + 1]) / 2 * BL;
      const fix = TAU * kLoop / sum; for (let k = 0; k <= nb; k++) inc[k] *= fix;
      /* all harmonics follow one phase, so their sum is a table that only changes as fast as the player does:
         every 1.5 ms while the note speaks, every 12 ms later, never once it loops */
      const M = K > 20 ? 2048 : 1024, SN = (sines[M] = sines[M] || Float64Array.from({ length: M }, (_, i) => sin(TAU * i / M)));
      const fill = (t) => { const w = new Float64Array(M + 1); for (let h = 1; h <= K; h++) { const g = amp(t, h); if (g) for (let i = 0, j = 0; i <= M / 2; i++) { w[i] += g * SN[j]; j = (j + h) & (M - 1); } } for (let i = 1; i < M / 2; i++) w[M - i] = -w[i]; return w; };
      let ph = R() * 0.1 / TAU, k = 0, u = new Float64Array(M + 1), done = false;
      while (k < N / BL) {
        const t = k * BL / sr, hop = done ? N : t < 0.03 ? 1 : t < 0.12 ? 2 : 8, e = min(N / BL, k + hop), t1 = e * BL / sr, v = done ? u : fill(t1), n = (e - k) * BL; let j = k * BL, x = 0; const dx = done ? 0 : 1 / n; if (t1 >= pre + 0.05) done = true;
        for (; k < e; k++) {
          const di = (inc[k + 1] - inc[k]) / BL / TAU; let w = inc[k] / TAU + di * 0.5;
          for (const z = (k + 1) * BL; j < z; j++) { const p = ph * M, i = p | 0, f = p - i, a = u[i] + (u[i + 1] - u[i]) * f, b = v[i] + (v[i + 1] - v[i]) * f; out[j] = a + (b - a) * x; x += dx; ph += w; w += di; if (ph >= 1) ph -= 1; }
        }
        u = v;
      }
      if (o.breath) {
        const xf = min(nLoop >> 1, round(0.15 * sr)), br = new Float32Array(N); for (let i = 0; i < N; i++) br[i] = (R() * 2 - 1) * D.nz;
        D.eqs(br, o.breath.eq); const p = o.breath.a, ba = o.breath.att || 0;
        for (let i = 0; i < N; i++) { const t = i / sr; br[i] *= p * o.dyn(min(t, pre)) * (1 - exp(-t / 0.01)) * (1 + ba * exp(-t / 0.03)); }
        if (whole) for (let i = 0; i < xf; i++) { const x = i / xf, j = N - xf + i, k = nPre - xf + i; if (k >= 0) br[j] = br[j] * cos(x * PI / 2) + br[k] * sin(x * PI / 2); }
        for (let i = 0; i < N; i++) out[i] += br[i];
      }
      return { ch: [out], loop: whole ? [nPre, N] : null };
    };

    /* ---- a section of players: n detuned saws, each with its own vibrato, drift and entry.
       voice(buf, i) shapes each player before panning. Stereo. */
    D.section = (o) => {
      const { f, n, dur, R } = o, L = D.buf(dur), Rr = D.buf(dur), wd = o.width == null ? 0.85 : o.width;
      const slot = Array.from({ length: n }, (_, i) => (n > 1 ? i / (n - 1) * 2 - 1 : 0)); for (let i = n - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [slot[i], slot[j]] = [slot[j], slot[i]]; }
      for (let v = 0; v < n; v++) {
        const b = D.buf(dur), det = (o.detune || 7) * (slot[v] * 1.25 + 0.2 * R.g()), vr = (o.vr || 5.4) * R.r(0.88, 1.12), vd = (o.vd || 12) * R.r(0.6, 1.3), vp = R() * TAU, on = R() * (o.stag || 0.02);
        const dr = R.r(0.2, 0.5), dp = R() * TAU, sc = (o.scoop || 0) * R.r(0.5, 1.4), st = o.st || 0.04, vo = o.vo || 0.2;
        D.saw(b, (t) => f * pow(2, (det + sc * exp(-max(0, t - on) / st) + vd * D.clamp((t - vo) / 0.4, 0, 1) * sin(TAU * vr * t + vp) + 2.5 * sin(TAU * dr * t + dp)) / 1200), 1, R(), o.pw || 0);
        if (on) { const k = round(on * sr); for (let i = 0; i < k; i++) b[i] = 0; const a = min(b.length - k, 400); for (let i = 0; i < a; i++) b[k + i] *= i / a; }
        if (o.voice) o.voice(b, v, on);
        const pan = n === 1 ? 0 : ((v * 0.618034 + 0.11) % 1 * 2 - 1) * wd, gl = cos((pan + 1) * PI / 4), gr = sin((pan + 1) * PI / 4);
        for (let i = 0; i < b.length; i++) { L[i] += b[i] * gl; Rr[i] += b[i] * gr; }
      }
      return [L, Rr];
    };
    /* crossfaded loop for ensembles: [a,b) seconds, xf seconds */
    D.loopXf = (chs, a, b, xf) => {
      if (chs[0].length < D.len(b) - 2) return { ch: chs, loop: null }; // cut short: no note is long enough to need it
      const A = D.len(a), B = min(chs[0].length, D.len(b)), X = min(D.len(xf), A);
      return { ch: chs.map((c) => { for (let i = 0; i < X; i++) { const x = (i + 0.5) / X; c[B - X + i] = c[B - X + i] * cos(x * PI / 2) + c[A - X + i] * sin(x * PI / 2); } return c.slice(0, B); }), loop: [A, B] };
    };
    /* perfectly periodic additive tone. parts: [ratio, amp, beat cycles per loop, pan -1..1, attack s] */
    D.organ = (o) => {
      const k = max(1, round(o.f * (o.loop || 1.6))), n = round(k * sr / o.f), pre = D.len(o.pre || 0.3), whole = D.cap * sr >= pre + n, N = whole ? pre + n : D.len(D.cap), L = new Float32Array(N), Rr = new Float32Array(N);
      for (const p of o.parts) {
        const cyc = round(k * p[0]) + (p[2] || 0), w = TAU * cyc / n; if (w > PI * 0.85 || !p[1]) continue;
        const ph = o.R() * TAU, pan = p[3] || 0, gl = cos((pan + 1) * PI / 4) * p[1], gr = sin((pan + 1) * PI / 4) * p[1], at = max(1, (p[4] || 0.03) * sr), c = 2 * cos(w);
        let y1 = sin(ph - w), y2 = sin(ph - 2 * w), e = 0; const ek = 1 - exp(-1 / (at * 0.4));
        for (let i = 0; i < N; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; e += (1 - e) * ek; const v = y * (i < pre ? e : 1); L[i] += v * gl; Rr[i] += v * gr; }
      }
      return { ch: [L, Rr], loop: whole ? [pre, N] : null };
    };

    /* ---- radix-2 FFT, in place */
    D.fft = (re, im) => {
      const n = re.length;
      for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      for (let len = 2; len <= n; len <<= 1) {
        const h = len >> 1, tw = new Float64Array(len); for (let i = 0; i < h; i++) { const a = -TAU * i / len; tw[2 * i] = cos(a); tw[2 * i + 1] = sin(a); }
        for (let i = 0; i < n; i += len) for (let k = 0; k < h; k++) {
          const wr = tw[2 * k], wi = tw[2 * k + 1], a = i + k, b = a + h, xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
          re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        }
      }
    };
    /* PADsynth: a huge, perfectly looping ensemble. parts: [ratio, amp], bw in cents */
    D.pad = (o) => {
      const N = o.size || 65536, mk = () => {
        const re = new Float64Array(N), im = new Float64Array(N), mg = new Float64Array(N / 2);
        for (const [r, a] of o.parts) {
          const fc = o.f * r; if (fc > sr * 0.4) continue; const bw = max(1.2, fc * (pow(2, (o.bw || 25) * pow(r, (o.bws || 1) - 1) / 1200) - 1)), s = bw * N / sr / 2, c = fc * N / sr;
          for (let i = max(1, floor(c - 4 * s)); i < min(N / 2, c + 4 * s); i++) { const x = (i - c) / s; mg[i] += a * exp(-x * x) / sqrt(s); }
        }
        for (let i = 1; i < N / 2; i++) { const p = o.R() * TAU; re[i] = mg[i] * cos(p); im[i] = mg[i] * sin(p); }
        D.fft(re, im); const b = new Float32Array(N); for (let i = 0; i < N; i++) b[i] = re[i]; return b;
      };
      return { ch: [mk(), mk()], loop: [0, N] };
    };

    /* ---- a small room baked into a sound: early taps and an 8 line feedback network. mono in, stereo out */
    D.room = (b, o) => {
      const tail = o.tail == null ? o.t60 * 0.9 : o.tail, N = b.length + D.len(tail), L = new Float32Array(N), Rr = new Float32Array(N), R = o.R || D.random(7);
      const size = o.size || 1, wet = o.wet == null ? 0.3 : o.wet, dry = o.dry == null ? 1 : o.dry;
      const pre = new Float32Array(N); pre.set(b); if (o.hp) D.eq(pre, 'hp', o.hp); if (o.lp) D.eq(pre, 'lp', o.lp);
      for (let k = 0; k < 9; k++) { const d = (0.0031 + 0.0052 * k * (0.7 + 0.6 * R())) * size, g = wet * 0.55 * pow(0.8, k) * (R() < 0.5 ? -1 : 1), pn = R(), s = round(d * sr); for (let i = s; i < N; i++) { const v = pre[i - s] * g; L[i] += v * (1 - pn); Rr[i] += v * pn; } }
      const T = [0.0197, 0.0233, 0.0277, 0.0313, 0.0359, 0.0401, 0.0437, 0.0487].map((x) => max(8, round(x * size * sr))), ln = T.map((t) => new Float32Array(t)), ix = new Int32Array(8), z = new Float64Array(8);
      const gg = T.map((t) => pow(10, -3 * t / (o.t60 * sr))), damp = o.damp == null ? 0.35 : o.damp;
      const [l0, l1, l2, l3, l4, l5, l6, l7] = ln, [g0, g1, g2, g3, g4, g5, g6, g7] = gg, a = 1 - damp; let [i0, i1, i2, i3, i4, i5, i6, i7] = ix, [z0, z1, z2, z3, z4, z5, z6, z7] = z;
      for (let i = 0; i < N; i++) {
        const q0 = l0[i0], q1 = l1[i1], q2 = l2[i2], q3 = l3[i3], q4 = l4[i4], q5 = l5[i5], q6 = l6[i6], q7 = l7[i7], s = (q0 + q1 + q2 + q3 + q4 + q5 + q6 + q7) * 0.25, x = pre[i] * 0.35;
        z0 += ((q0 - s) * g0 - z0) * a; l0[i0] = z0 - x; if (++i0 >= l0.length) i0 = 0; z1 += ((q1 - s) * g1 - z1) * a; l1[i1] = z1 + x; if (++i1 >= l1.length) i1 = 0;
        z2 += ((q2 - s) * g2 - z2) * a; l2[i2] = z2 - x; if (++i2 >= l2.length) i2 = 0; z3 += ((q3 - s) * g3 - z3) * a; l3[i3] = z3 + x; if (++i3 >= l3.length) i3 = 0;
        z4 += ((q4 - s) * g4 - z4) * a; l4[i4] = z4 - x; if (++i4 >= l4.length) i4 = 0; z5 += ((q5 - s) * g5 - z5) * a; l5[i5] = z5 + x; if (++i5 >= l5.length) i5 = 0;
        z6 += ((q6 - s) * g6 - z6) * a; l6[i6] = z6 - x; if (++i6 >= l6.length) i6 = 0; z7 += ((q7 - s) * g7 - z7) * a; l7[i7] = z7 + x; if (++i7 >= l7.length) i7 = 0;
        L[i] += (q0 - q2 + q4 - q6) * wet; Rr[i] += (q1 - q3 + q5 - q7) * wet;
      }
      for (let i = 0; i < b.length; i++) { L[i] += b[i] * dry; Rr[i] += b[i] * dry; }
      D.fade(L, 0, min(0.05, tail / 3)); D.fade(Rr, 0, min(0.05, tail / 3));
      return [L, Rr];
    };
    /* spread a mono list of partials over two channels */
    D.stereoModes = (dur, list, R, w = 0.6) => { const a = [], b = []; for (const m of list) { const p = R.w() * w, l = m.slice(), r = m.slice(); l[1] *= cos((p + 1) * PI / 4); r[1] *= sin((p + 1) * PI / 4); if (m[5]) { l[3] = (l[3] || 0) + m[5]; } a.push(l); b.push(r); } return [D.modes(D.buf(dur), a), D.modes(D.buf(dur), b)]; };

    /* ---- loudness matching: K-weighted, loudest window of the first `secs` */
    D.loud = (chs, win = 0.09, hp = 60, secs = 1.2) => {
      const n = min(chs[0].length, D.len(secs)), w = min(n, D.len(win)), sum = new Float64Array(n);
      const [b0, b1, b2, a1, a2] = D.coef('hp', hp, 0.5), [d0, d1, d2, c1, c2] = D.coef('hs', 1600, 0.7, 4), per = 1 / chs.length;
      for (const c of chs) { let z1 = 0, z2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const x = c[i], u = b0 * x + z1; z1 = b1 * x - a1 * u + z2; z2 = b2 * x - a2 * u; const v = d0 * u + y1; y1 = d1 * u - c1 * v + y2; y2 = d2 * u - c2 * v; sum[i] += v * v * per; } }
      let e = 0, best = 0; for (let i = 0; i < n; i++) { e += sum[i]; if (i >= w) e -= sum[i - w]; if (e > best) best = e; }
      return sqrt(best / w);
    };
    D.match = (chs, target = 0.125, win) => { const l = D.loud(chs, win); if (l > 0) { const g = target / l; for (const c of chs) D.gain(c, g); } return chs; };

    /* ---- render one zone; what the workers call. need: seconds the longest note using it lasts, release included */
    D.native = (id, note) => { const d = D.defs[id], h = d.kit ? d.kit[note] && d.kit[note].hz : d.hz; return (typeof h === 'function' ? h(note) : h) || 44100; };
    D.limit = (id, need) => { const c = D.defs[id].cut; return !c || !(need > 0) ? Infinity : c === true ? max(0.8, need) : need < c * 0.85 ? max(1, need) : Infinity; };
    D.renderZone = (id, note, vi, rr, need) => {
      const d = D.defs[id], R = D.random(D.hash(id + '|' + note + '|' + vi + '|' + rr)), v = d.kit ? null : d.vel[vi];
      let out, kv = null;
      if (d.kit) { kv = d.kit[note]; out = kv.r((kv.vel || [1])[vi], rr, R); }
      else { D.cap = D.limit(id, need); try { out = d.render(note, v, rr, R); } finally { D.cap = Infinity; } }
      const cut = !d.kit && D.limit(id, need) < Infinity; if (out instanceof Float32Array) out = { ch: [out] }; else if (Array.isArray(out)) out = { ch: out }; out.cut = cut;
      if (!out.loop && typeof d.cut === 'number') out.sus = true; // sustains, though its loop was left out
      const db = (kv ? kv.db || 0 : d.db || 0);
      if (!out.loop) for (const c of out.ch) D.fade(c, 0, min(0.03, c.length / sr / 5));
      if (kv) { const g = 0.17 / (D.loud(out.ch, 0.045, 28) || 1), p = D.peak(out.ch) * g; for (const c of out.ch) D.gain(c, g * min(1, 1.05 / p) * D.db(db)); }
      else D.match(out.ch, D.db(db) * 0.125);
      return out;
    };

    /* ---- packing. Phones pay for every sample twice: once in memory and once in the mixer. So:
       what sounds the same in both ears becomes one channel, tails nobody hears go, and the sample rate drops as
       far as it can without losing anything audible. Two things decide that: how much would be cut off at the top,
       and how loud the mirror images are that a browser's linear interpolation leaves above the new Nyquist. */
    const RATES = [16000, 22050, 32000];
    const hear = (f) => (f < 9000 ? 1 : f < 17000 ? pow(10, -(f - 9000) / 1000 * 0.3) : 1e-4); // how much a hertz up there still matters, as power
    const lerpLoss = (x) => { const a = PI * x, k = x < 1e-6 ? 1 : sin(a) / a; return k * k; }; // response of linear interpolation at x = f / rate
    let plan = null;
    D.lowest = (chs, limit = 1e-5) => {
      const N = 2048, H = N / 2, n = chs[0].length, L = chs[0], M = chs[1] || L, re = new Float64Array(N), im = new Float64Array(N);
      /* look where it matters: the loudest stretches, and the ones with the most treble, wherever they are */
      const E = [], hop = 1024; for (let p = 0; p < n; p += hop) { let e = 0, d = 0, a = p ? L[p - 1] : 0, b = p ? M[p - 1] : 0; for (let i = p, z = min(n, p + hop); i < z; i++) { const x = L[i], y = M[i]; e += x * x + y * y; d += (x - a) * (x - a) + (y - b) * (y - b); a = x; b = y; } E.push([p, e, d]); }
      const at = new Set([0]); E.sort((a, b) => b[1] - a[1]).slice(0, 2).forEach((x) => at.add(max(0, x[0] - 512))); E.sort((a, b) => b[2] - a[2]).slice(0, 4).forEach((x) => at.add(max(0, x[0] - 512)));
      if (!plan) plan = { win: Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * cos(TAU * i / N)), r: RATES.filter((r) => r < sr * 0.99).map((r) => { const w = new Float64Array(H); for (let k = 1; k < H; k++) { const f = k * sr / N; w[k] = f > 0.42 * r ? hear(f) : pow(lerpLoss((r - f) / r) / lerpLoss(f / r), 2) * hear(r - f); } return { r, w }; }) };
      let ref = 0; const bad = plan.r.map(() => 0);
      for (const p of at) {
        for (let i = 0; i < N; i++) { const w = plan.win[i], j = p + i - (p ? 0 : 400); re[i] = j >= 0 && j < n ? L[j] * w : 0; im[i] = j >= 0 && j < n ? M[j] * w : 0; } D.fft(re, im);
        let e = 0; const b = plan.r.map(() => 0); for (let k = 1; k < H; k++) { const P = re[k] * re[k] + im[k] * im[k] + re[N - k] * re[N - k] + im[N - k] * im[N - k]; e += P; for (let q = 0; q < b.length; q++) b[q] += P * plan.r[q].w[k]; }
        if (e > ref) ref = e; for (let q = 0; q < b.length; q++) if (b[q] > bad[q]) bad[q] = b[q];
      }
      for (let q = 0; q < bad.length; q++) if (bad[q] < ref * limit) return plan.r[q].r; return sr;
    };
    /* windowed sinc, with the little treble boost that makes up for the duller interpolation later. Loops stay seamless */
    const kernels = {};
    D.resample = (chs, to, loop) => {
      const HW = 2 * Math.ceil(3.5 * sr / to), PH = 512, W = 2 * HW;
      const K = (kernels[to] = kernels[to] || (() => {
        const t = new Float32Array((PH + 1) * W), n = HW * PH, c = new Float64Array(n + 1), S = 64, fc = 0.6 * to, bes = (x) => { let a = 1, k = 1, y = x * x / 4; for (let i = 1; i < 24; i++) { k *= y / (i * i); a += k; } return a; }, b0 = bes(6);
        const g = Array.from({ length: S }, (_, q) => { const f = (q + 0.5) / S * fc, x = f / to; return (x < 0.42 ? 1 : 0.5 + 0.5 * cos(PI * (x - 0.42) / 0.18)) * lerpLoss(f / 44100) / lerpLoss(min(x, 0.42)); });
        for (let i = 0; i <= n; i++) { const x = i / PH, w = bes(6 * sqrt(max(0, 1 - (x / HW) * (x / HW)))) / b0, d = TAU * fc / S / sr * x, cd = 2 * cos(d); let a = cos(d * 0.5), p = cos(d * 0.5), y = 0; for (let q = 0; q < S; q++) { y += g[q] * a; const z = cd * a - p; p = a; a = z; } c[i] = 2 * y * (fc / S / sr) * w; }
        let dc = 0; for (let i = -HW + 1; i < HW; i++) dc += c[abs(i) * PH]; for (let i = 0; i <= n; i++) c[i] /= dc;
        for (let p = 0; p <= PH; p++) for (let m = 0; m < W; m++) { const i = abs((m - HW + 1) * PH - p); t[p * W + m] = i <= n ? c[i] : 0; } return t;
      })());
      const n = chs[0].length; let r = to / sr, A = 0, out = null; if (loop) { const L = loop[1] - loop[0], M = max(1, round(L * r)); r = M / L; A = Math.ceil(loop[0] * r - 1e-9); out = [A, A + M]; }
      const N = loop ? out[1] : max(1, floor(n * r));
      return { loop: out, ch: chs.map((c) => {
        const x = new Float32Array(n + 2 * W), y = new Float32Array(N); x.set(c, W); // room on both sides, filled from the loop where there is one
        if (loop) { const [a, b] = loop, L = b - a; for (let i = 0; i < W; i++) { x[W + b + i] = c[a + i % L]; if (a < W) x[W - 1 - i] = a ? 0 : c[((n - 1 - i) % L + L) % L]; } }
        for (let j = 0; j < N; j++) { const p = j / r, i0 = p | 0, k = round((p - i0) * PH) * W, o = i0 + W - HW + 1; let v = 0; for (let m = 0; m < W; m += 4) v += x[o + m] * K[k + m] + x[o + m + 1] * K[k + m + 1] + x[o + m + 2] * K[k + m + 2] + x[o + m + 3] * K[k + m + 3]; y[j] = v; } return y;
      }) };
    };
    D.pack = (z, o = {}) => {
      let { ch, loop } = z; const n0 = ch[0].length;
      if (ch.length === 2) { const [a, b] = ch; let m = 0, d = 0, M = 0, S = 0, p1 = 0, q1 = 0; for (let i = 0; i < n0; i++) { const p = a[i] + b[i], q = a[i] - b[i]; m += p * p; d += q * q; M += (p - p1) * (p - p1); S += (q - q1) * (q - q1); p1 = p; q1 = q; } if (d < m * 0.0169 && S < M * 0.03) { /* the treble has a say of its own: air is where the width is */ const x = new Float32Array(n0); for (let i = 0; i < n0; i++) x[i] = (a[i] + b[i]) * 0.5; ch = [x]; } }
      if (!loop) { const q = D.peak(ch) * (o.floor || 0.0016); let e = 0; for (const c of ch) for (let i = n0 - 1; i > e; i--) if (abs(c[i]) > q) { e = i; break; } const len = min(n0, e + D.len(0.02)); if (len < n0 * 0.97) ch = ch.map((c) => D.fade(c.slice(0, len), 0, min(0.02, len / sr / 6))); }
      let rate = D.lowest(ch); if (rate < sr) { const r = D.resample(ch, rate, loop); ch = r.ch; loop = r.loop; } else rate = sr;
      const p = D.peak(ch) || 1, g = 32767 / p, n = ch[0].length;
      return { ch: ch.map((c) => { const q = new Int16Array(n); for (let i = 0; i < n; i++) { const v = c[i] * g; q[i] = v < 0 ? v - 0.5 : v + 0.5; } return q; }), k: p / 32767, sr: rate, n, loop, sus: !!(z.loop || z.sus), cut: !!z.cut };
    };

    /* everything a worker can be asked for */
    D.job = (j) => (j.kind === 'ir' ? { ch: D.space(j.id, j.max), sr, n: 0, raw: true } : D.pack(j.kind === 'sfx' ? D.renderSfx(j.id, j.rr) : D.renderZone(j.id, j.note, j.vi, j.rr, j.need)));

    /* ---- impulse responses for the convolution reverbs, stereo */
    D.space = (kind, most = 9) => {
      const S = {
        /* three stalls and a sink: hard tile, short, bright, a little flutter */
        tile: { dur: 1.3, pre: 0.003, build: 0.004, t: [0.75, 0.95, 1.05, 1.0, 0.75, 0.42], g: [0.5, 0.9, 1.1, 1.05, 0.9, 0.55], early: 14, spread: 0.028, flutter: 0.0113 },
        /* thirty desks and a corkboard: wooden, warm, close */
        class: { dur: 0.9, pre: 0.005, build: 0.008, t: [0.62, 0.66, 0.58, 0.48, 0.36, 0.22], g: [0.7, 1, 1, 0.8, 0.5, 0.22], early: 12, spread: 0.034 },
        /* where bosses live */
        hall: { dur: 2.5, pre: 0.024, build: 0.05, t: [3.0, 3.3, 3.0, 2.5, 1.7, 0.95], g: [0.75, 1, 0.95, 0.8, 0.55, 0.3], early: 18, spread: 0.085 },
        /* plate, for voices and brass that need air without a place */
        plate: { dur: 2.0, pre: 0.008, build: 0.003, t: [1.3, 1.6, 1.7, 1.6, 1.25, 0.8], g: [0.35, 0.7, 1, 1.05, 0.95, 0.7], early: 0, spread: 0.02 },
      }[kind], X = [180, 450, 1200, 3200, 7500], out = []; if (most < 1) S.dur = min(S.dur, 0.8); // for a device in trouble
      for (let c = 0; c < 2; c++) {
        const R = D.random(911 + c * 77 + D.hash(kind)), n = D.len(S.dur), b = new Float32Array(n);
        for (let k = 0; k < 6; k++) {
          const x = new Float32Array(n), r = pow(10, -3 / (S.t[k] * sr)); for (let i = 0; i < n; i++) x[i] = R() * 2 - 1;
          if (k > 0) { D.eq(x, 'hp', X[k - 1], 0.6); } if (k < 5) { D.eq(x, 'lp', X[k], 0.6); }
          let g = S.g[k] / sqrt((k < 5 ? X[k] : 16000) - (k ? X[k - 1] : 20)) * 30;
          for (let i = 0; i < n; i++) { b[i] += x[i] * g; g *= r; }
        }
        const B = S.build * sr; for (let i = 0; i < n; i++) b[i] *= 1 - exp(-i / B);
        const E = D.random(13 + c + D.hash(kind)); let rms = 0; const m = D.len(0.05); for (let i = 0; i < m; i++) rms += b[i] * b[i]; rms = sqrt(rms / m);
        for (let k = 0; k < S.early; k++) { const at = round((0.001 + S.spread * pow(E(), 1.1)) * sr), a = rms * 14 * (1 - k / S.early * 0.6) * (E() < 0.5 ? -1 : 1); for (let j = 0; j < 24 && at + j < n; j++) b[at + j] += a * sin(PI * (j + 1) / 7) * exp(-j / 4); }
        if (S.flutter) for (let k = 1; k < 26; k++) { const at = round(k * S.flutter * (1 + 0.01 * c) * sr); if (at + 8 < n) for (let j = 0; j < 8; j++) b[at + j] += rms * 5 * pow(0.84, k) * (j < 4 ? 1 : -1); }
        D.eq(b, 'hp', kind === 'hall' ? 110 : 150, 0.6);
        const P = D.len(S.pre), y = new Float32Array(n + P); y.set(b, P); D.fade(y, 0, S.dur * 0.25); out.push(y);
      }
      let e = 0; for (const y of out) for (let i = 0; i < y.length; i++) e += y[i] * y[i]; const g = 1 / sqrt(e / 2), m = min(out[0].length, D.len(most)); // a shortened room is as loud as the whole one, it only ends sooner
      return out.map((y) => { const x = m < y.length ? y.slice(0, m) : y; if (m < y.length) D.fade(x, 0, m / sr * 0.45); return D.gain(x, g); });
    };
  };

  /* The whole workshop: one copy of everything per sample rate, made when first needed. Goes to the workers as source text. */
  Parts.renderer = function renderer(toolkit, instruments, effects, voice) {
    const shops = {}, shop = (sr) => { if (!shops[sr]) { const D = (shops[sr] = { sr }); toolkit(D); instruments(D); if (effects) effects(D); if (voice) voice(D); } return shops[sr]; };
    return (j) => { const D = shop(44100); let hz = j.kind === 'ir' ? j.sr : j.kind === 'sfx' ? D.fxDefs[j.id].hz || 44100 : D.native(j.id, j.note); if (j.lite && j.kind === 'zone' && !D.defs[j.id].kit) hz = Math.min(hz, 22050); return shop(hz).job(j); }; // lite: no workers, so half the work
  };

  /* -------------------------------------------------------------- instruments */
  Parts.instruments = function instruments(D) {
    const sr = D.sr, TAU = Math.PI * 2, { sin, cos, pow, exp, abs, min, max, round, sqrt, PI } = Math;
    const { def, mtof, clamp, lerp } = D;
    const pk = (x, f, w) => { const o = Math.log2(x / f) / w; return exp(-o * o); }; // a bump one could call a formant
    const LV3 = [0.35, 0.68, 1], LV2 = [0.5, 1];

    /* ============ plucked ============ */
    const bassBody = [[62, 2.2, 0.5], [98, 4, 0.7], [118, 5, 0.6], [172, 5, 0.55], [225, 6, 0.4], [330, 5, 0.32], [510, 5, 0.22], [860, 4, 0.14]];
    def('upright', { lo: 26, hi: 62, cut: true, step: 3, vel: LV3, rel: 0.07, db: 1 }, (n, v, rr, R) => {
      const f = mtof(n), dur = clamp(3.4 - (n - 26) * 0.05, 1.3, 3.4), t = clamp(3.6 * pow(41 / f, 0.55), 0.9, 4);
      const mk = (df, k, pos) => D.string({ f: f * D.cents(df), dur, t60: t * k, t60hi: 0.16 + 0.1 * v, fhi: 1500, pos, soft: 700 + 1500 * v * v, soft2: 2600 + 1800 * v, grit: 0.05 + 0.1 * v, disp: [2, -0.25], R });
      const b = mk(0, 1, 0.19); D.add(b, mk(1.6, 0.45, 0.21), 0.55);
      /* the string leans on the fingerboard: a little growl that opens and closes */
      const g = b.slice(); D.soft(g, 1.6 + 2.4 * v, 0.35); D.sweep(g, 'bp', (x) => 420 + 700 * v * exp(-x / 0.12), 1.1);
      D.add(b, g, 0.16 + 0.34 * v);
      const w = D.warp(b, (x) => (10 + 26 * v) * exp(-x / 0.055));
      D.body(w, bassBody, 0.75);
      D.burst(w, { a: 0.16 + 0.2 * v, t60: 0.045, att: 0.001, eq: [['bp', 240, 0.9], ['lp', 900]], R });
      if (v > 0.5) D.burst(w, { a: 0.5 * v * v, t60: 0.014, at: 0.002, eq: [['bp', 2100, 0.8]], R });
      D.eqs(w, [['hp', 34, 0.7], ['pk', 330, 1.0, -3.5], ['hs', 3200, 0.7, -8]]);
      D.fade(w, 0.0008, 0.25); return w;
    });
    def('harp', { lo: 31, hi: 93, cut: true, step: 4, vel: LV2, rel: 0.5 }, (n, v, rr, R) => {
      const f = mtof(n), dur = clamp(3.6 - (n - 31) * 0.035, 1.2, 3.4);
      const b = D.string({ f, dur, t60: clamp(5 * pow(110 / f, 0.5), 0.9, 5), t60hi: 0.5, fhi: 3500, pos: 0.42, soft: 1500 + 4200 * v, grit: 0.02, R });
      D.body(b, [[190, 4, 0.35], [320, 5, 0.3], [560, 4, 0.2]], 0.9); D.burst(b, { a: 0.05 * v, t60: 0.02, eq: [['bp', 1500, 0.8]], R });
      D.fade(b, 0.001, 0.3); return b;
    });
    def('nylon', { lo: 40, hi: 84, cut: true, step: 3, vel: LV2, rel: 0.12 }, (n, v, rr, R) => {
      const f = mtof(n), dur = clamp(2.8 - (n - 40) * 0.03, 1.1, 2.8);
      const b = D.string({ f, dur, t60: clamp(3.4 * pow(110 / f, 0.5), 0.8, 4), t60hi: 0.28, fhi: 3000, pos: 0.17, soft: 1800 + 3500 * v, grit: 0.05, R });
      D.body(b, [[100, 5, 0.6], [205, 6, 0.55], [390, 6, 0.3], [560, 5, 0.2]], 0.8); D.burst(b, { a: 0.08 * v, t60: 0.018, eq: [['bp', 1900, 0.8]], R });
      D.fade(b, 0.0008, 0.3); return b;
    });
    def('banjo', { lo: 48, hi: 86, cut: true, step: 3, vel: LV2, rel: 0.06, db: -1 }, (n, v, rr, R) => {
      const f = mtof(n), b = D.string({ f, dur: 1.3, t60: clamp(1.3 * pow(220 / f, 0.4), 0.5, 1.6), t60hi: 0.34, fhi: 3500, pos: 0.09, soft: 4500 + 5000 * v, grit: 0.12, R });
      D.body(b, [[330, 3, 0.7], [620, 4, 0.7], [1150, 4, 0.5], [2400, 3, 0.3]], 0.6); D.eq(b, 'hp', 190); D.burst(b, { a: 0.3 * v, t60: 0.022, eq: [['bp', 2600, 1]], R }); return b;
    });
    def('harpsi', { lo: 36, hi: 88, cut: true, step: 3, vel: [1], rel: 0.09, db: -1 }, (n, v, rr, R) => {
      const f = mtof(n), dur = clamp(3 - (n - 36) * 0.035, 1.1, 3), S = (m, g, df) => D.gain(D.string({ f: f * m * D.cents(df), dur, t60: clamp(3.6 * pow(131 / f, 0.5), 0.8, 4.5), t60hi: 0.9, fhi: 4500, pos: 0.12, soft: 9500, grit: 0.05, R }), g);
      const b = S(1, 1, 0); D.add(b, S(1, 0.75, 2.5)); D.add(b, S(2, 0.5, -1.5));
      D.burst(b, { a: 0.4, t60: 0.016, eq: [['bp', 3200, 1.2]], R }); D.burst(b, { a: 0.3, t60: 0.05, at: 0.001, eq: [['bp', 420, 1.2]], R });
      D.body(b, [[180, 4, 0.3], [420, 4, 0.3]], 0.9); D.eqs(b, [['hp', 90], ['pk', 3300, 1, -2]]); D.fade(b, 0, 0.3); return b;
    });
    /* pizzicato: four players, none of them quite together */
    def('pizz', { lo: 33, hi: 88, cut: true, step: 3, vel: LV3, rr: 2, rel: 0.16 }, (n, v, rr, R) => {
      const f = mtof(n), dur = clamp(1.25 - (n - 33) * 0.012, 0.5, 1.25), L = D.buf(dur), Rr = D.buf(dur), t = clamp(1.15 * pow(98 / f, 0.42), 0.26, 1.3), P = 4;
      for (let k = 0; k < P; k++) {
        const b = D.string({ f: f * D.cents(R.g() * 7), dur, t60: t * R.r(0.85, 1.15), t60hi: 0.055 + 0.05 * v, fhi: 2600, pos: R.r(0.2, 0.33), soft: 1100 + 3800 * v * v, soft2: 5200, grit: 0.05, R });
        D.burst(b, { a: 0.10 + 0.22 * v, t60: 0.012, eq: [['bp', 1300 + 500 * R(), 0.9]], R });
        const pn = (k + 0.5) / P * 1.3 - 0.65, at = k ? R.r(0, 0.013) : 0; D.add(L, b, cos((pn + 1) * PI / 4), at); D.add(Rr, b, sin((pn + 1) * PI / 4), at);
      }
      const bd = n < 50 ? [[105, 4, 0.55], [180, 5, 0.5], [340, 5, 0.3], [700, 4, 0.2]] : [[285, 6, 0.6], [470, 7, 0.55], [820, 5, 0.32], [1250, 5, 0.22], [2500, 3, 0.16]];
      for (const c of [L, Rr]) { D.body(c, bd, 0.65); D.eqs(c, [['hp', n < 50 ? 55 : 130], ['hs', 5000, 0.7, -5]]); } return [L, Rr];
    });
    const pickup = (f, dur, v, R, o) => { const b = D.string(Object.assign({ f, dur, pos: 0.13, soft: 3500 + 5000 * v, grit: 0.08, disp: [2, -0.3], R }, o)); D.comb(b, 0.19 / f, 0.75); return b; };
    /* surf guitar: single coil, spring tank, everything slightly damp */
    def('surf', { lo: 38, hi: 81, cut: true, step: 3, vel: LV2, rel: 0.16, db: 0 }, (n, v, rr, R) => {
      const f = mtof(n), dur = clamp(2.7 - (n - 38) * 0.03, 1.4, 2.7), b = pickup(f, dur, v, R, { t60: clamp(3 * pow(110 / f, 0.45), 1, 4), t60hi: 0.55, fhi: 3500 });
      D.eqs(b, [['hp', 95], ['pk', 2700, 0.9, 5], ['pk', 480, 0.8, -3]]); D.gain(b, 1 / (D.peak([b]) || 1)); D.sat(b, 1.1 + 1.1 * v, 0.12);
      D.burst(b, { a: 0.12 * v, t60: 0.01, eq: [['bp', 3400, 1]], R });
      /* spring: a dispersive chirp that repeats and smears */
      const sp = [b.slice(), b.slice()];
      sp.forEach((s, c) => {
        D.eqs(s, [['hp', 260], ['lp', 3600]]);
        for (let k = 0; k < 26; k++) { let z = 0; for (let i = 0; i < s.length; i++) { const x = s[i], y = -0.62 * x + z; z = x + 0.62 * y; s[i] = y; } }
        const d1 = round((0.037 + 0.004 * c) * sr), d2 = round((0.0413 - 0.003 * c) * sr); for (let i = max(d1, d2); i < s.length; i++) s[i] += 0.42 * s[i - d1] + 0.36 * s[i - d2];
      });
      const L = b.slice(), Rr = b.slice(); D.add(L, sp[0], 0.42); D.add(Rr, sp[1], 0.42);
      for (const c of [L, Rr]) { D.eq(c, 'lp', 5600, 0.7); D.fade(c, 0.0005, 0.35); } return [L, Rr];
    });
    def('gtr', { lo: 38, hi: 84, cut: true, step: 3, vel: LV2, rel: 0.1 }, (n, v, rr, R) => {
      const f = mtof(n), dur = clamp(2.6 - (n - 38) * 0.03, 1.2, 2.6), b = pickup(f, dur, v, R, { pos: 0.2, soft: 2200 + 3200 * v, t60: clamp(3 * pow(110 / f, 0.45), 1, 4), t60hi: 0.36, fhi: 3000 });
      D.eqs(b, [['hp', 80], ['pk', 700, 0.8, 2], ['lp', 4200]]); D.gain(b, 1 / (D.peak([b]) || 1)); D.sat(b, 1 + v, 0.1); D.fade(b, 0.0006, 0.3); return b;
    });
    /* the amp every distorted guitar goes through: tight low end in, speaker cabinet out */
    const amp = (b, dr) => {
      D.gain(b, 1 / (D.peak([b]) || 1)); D.eqs(b, [['hp', 110, 0.6], ['pk', 850, 0.7, 5]]);
      D.sat(b, dr, 0.18); D.eqs(b, [['hp', 70], ['lp', 7000]]); D.sat(b, 2.2, -0.1);
      return D.eqs(b, [['hp', 72, 0.8], ['pk', 118, 1.1, 4], ['pk', 420, 0.9, -5], ['pk', 1500, 0.8, 1.5], ['pk', 2700, 1.2, 3.5], ['lp', 4700, 0.8], ['lp', 5600, 0.7]]);
    };
    const twice = (R, f) => { const a = f(R), b = f(R), L = a.slice(), Rr = b.slice(); D.gain(L, 0.94); D.gain(Rr, 0.94); D.add(L, b, 0.16); D.add(Rr, a, 0.16); return [L, Rr]; };
    def('dist', { lo: 28, hi: 72, cut: true, step: 3, vel: [1], rel: 0.06, db: 0 }, (n, v, rr, R) => twice(R, (Q) => {
      const f = mtof(n) * D.cents(Q.g() * 4), b = pickup(f, 3, 1, Q, { t60: 7, t60hi: 1.2, fhi: 3000 }); amp(b, 26); D.shape(b, [[0, 1], [2.2, 0.9], [3, 0]]); return b;
    }));
    def('power', { lo: 26, hi: 57, cut: true, step: 3, vel: [1], rel: 0.05, db: 1 }, (n, v, rr, R) => twice(R, (Q) => {
      const o = { t60: 7, t60hi: 1, fhi: 3000 }, dt = () => D.cents(Q.g() * 3), b = pickup(mtof(n) * dt(), 3.2, 1, Q, o);
      D.add(b, pickup(mtof(n + 7) * 0.9994 * dt(), 3.2, 1, Q, o), 0.85, 0.004 * (1 + Q())); D.add(b, pickup(mtof(n + 12) * dt(), 3.2, 1, Q, o), 0.7, 0.007 * (1 + Q()));
      amp(b, 22); D.shape(b, [[0, 1], [2.4, 0.85], [3.2, 0]]); return b;
    }));
    def('chug', { lo: 26, hi: 50, step: 3, vel: [1], rr: 3, rel: 0.03, db: 1 }, (n, v, rr, R) => twice(R, (Q) => {
      const o = { t60: 0.5, t60hi: 0.05, fhi: 1800, soft: 5200 }, b = pickup(mtof(n) * D.cents(Q.g() * 4), 0.42, 1, Q, o); D.add(b, pickup(mtof(n + 7) * D.cents(Q.g() * 4), 0.42, 1, Q, o), 0.75, 0.003);
      D.thump(b, { a: 0.35, f1: mtof(n) * 1.3, f0: mtof(n), tau: 0.02, t60: 0.16 }); amp(b, 15); D.shape(b, [[0, 1], [0.1, 0.8], [0.3, 0.12], [0.42, 0]]); return b;
    }));
    /* singing lead: one long note, vibrato that arrives late, a breath of feedback an octave up */
    def('lead', { lo: 45, hi: 88, cut: true, step: 3, vel: [1], rel: 0.12, db: 0 }, (n, v, rr, R) => {
      const f = mtof(n), dur = 3, raw = pickup(f, dur + 0.05, 1, R, { t60: 9, t60hi: 1.6, fhi: 3000, pos: 0.16 });
      const b = D.warp(raw, (t) => -45 * exp(-t / 0.03) + 24 * clamp((t - 0.35) / 0.5, 0, 1) * sin(TAU * 5.4 * t));
      amp(b, 30); D.sine(b, (t) => f * 2 * D.cents(24 * clamp((t - 0.35) / 0.5, 0, 1) * sin(TAU * 5.4 * t)), (t) => 0.18 * clamp((t - 0.7) / 1.2, 0, 1));
      D.eq(b, 'lp', 5200); D.shape(b, [[0, 1], [2.3, 0.9], [3, 0]]); return D.room(b, { t60: 0.5, wet: 0.14, size: 0.7, tail: 0.15, R });
    });

    /* ============ keys ============ */
    const piano = (n, v, R, o) => {
      const f = mtof(n), B = 0.00022 * pow(2, abs(n - 45) / 13) * (n < 45 ? 0.6 : 1), dur = clamp((o.dur || 4.4) - (n - 28) * 0.045, 0.9, 4.6), L = D.buf(dur), Rr = D.buf(dur), T = clamp(11 * pow(2, -(n - 33) / 15), 0.7, 12) * (o.t || 1);
      const roll = o.roll(f, v), la = [], ra = [], H = min(46, Math.floor(9500 / f)), S = n < 40 ? 2 : 3;
      for (let h = 1; h <= H; h++) {
        const fh = f * h * sqrt(1 + B * h * h), a0 = abs(sin(PI * h / 8.2) + 0.08) / pow(h, 0.55) * exp(-(fh - f) / roll) * (0.85 + 0.3 * R()); if (a0 < 2e-4) continue;
        const td = T / (1 + 0.35 * h * (0.4 + f / 900) + 0.02 * h * h);
        for (let s = 0; s < S; s++) {
          const df = D.cents((s - (S - 1) / 2) * o.det + R.g() * o.det * 0.25), p = clamp((s - (S - 1) / 2) * 0.35 + R.w() * 0.35, -0.8, 0.8), ph = R() * 0.6, gl = cos((p + 1) * PI / 4), gr = sin((p + 1) * PI / 4);
          /* two stage decay: strings first move together, then against each other */
          for (const [g, t] of [[0.75, td * 0.32], [0.25, td]]) { la.push([fh * df, a0 * g * gl / S, t, ph]); ra.push([fh * df, a0 * g * gr / S, t, ph]); }
        }
      }
      D.modes(L, la); D.modes(Rr, ra); return [L, Rr, f];
    };
    def('piano', { lo: 28, hi: 96, hz: 32000, cut: true, step: 4, vel: LV3, rel: 0.22 }, (n, v, rr, R) => {
      const [L, Rr, f] = piano(n, v, R, { det: 1.6, roll: (f, v) => 320 + 900 * v + f * (0.7 + 0.9 * v), t: 0.9 }), k = D.buf(0.2);
      /* felt, key bed, and the pedal lifting: you hear the room it is in */
      D.modes(k, [[88, 0.10, 0.12], [142, 0.09, 0.09], [231, 0.06, 0.07]]); D.burst(k, { a: 0.10, t60: 0.05, att: 0.002, eq: [['bp', 420, 0.7]], R }); D.burst(k, { a: 0.035, t60: 0.03, at: 0.006, eq: [['bp', 2300, 0.8]], R });
      const g = 0.35 + 0.5 * v; D.add(L, k, g); D.add(Rr, k, g * 0.85); for (const c of [L, Rr]) { D.eqs(c, [['hp', 36], ['pk', 300, 0.9, -2.5], ['hs', 3500, 0.7, -4]]); D.fade(c, 0.0025 - 0.0015 * v, 0.4); } return [L, Rr];
    });
    def('honky', { lo: 31, hi: 96, hz: 32000, cut: true, step: 4, vel: LV2, rel: 0.1 }, (n, v, rr, R) => {
      const [L, Rr] = piano(n, v, R, { det: 11, dur: 3.2, roll: (f, v) => 1300 + 1500 * v + f * 1.6, t: 0.6 }), k = D.buf(0.15);
      D.modes(k, [[3150, 0.05, 0.03], [4730, 0.035, 0.02], [190, 0.09, 0.07]]); D.burst(k, { a: 0.12, t60: 0.016, eq: [['bp', 2800, 0.8]], R });
      D.add(L, k, 0.4 + v * 0.5); D.add(Rr, k, 0.5 + v * 0.4); for (const c of [L, Rr]) { D.eqs(c, [['hp', 75], ['pk', 1100, 0.8, 2.5], ['pk', 280, 0.9, -3]]); D.fade(c, 0.0006, 0.3); } return [L, Rr];
    });
    def('epiano', { lo: 33, hi: 91, cut: true, step: 4, vel: LV3, rel: 0.12 }, (n, v, rr, R) => {
      const f = mtof(n), dur = clamp(3.6 - (n - 33) * 0.035, 1.2, 3.6), b = D.buf(dur), T = clamp(4.5 * pow(2, -(n - 45) / 22), 1.2, 6);
      D.modes(b, [[f, 1, T], [f * 2.001, 0.08 + 0.12 * v, T * 0.6], [f * 7.1, 0.10 * v * v, 0.28], [f * 11.3, 0.05 * v * v, 0.09]]);
      D.soft(b, 0.6 + 2.1 * v, 0.55); D.dc(b); D.burst(b, { a: 0.05, t60: 0.02, eq: [['bp', 600, 0.8]], R }); D.eqs(b, [['hp', 50], ['pk', 260, 0.8, -2], ['lp', 5200]]);
      const L = b.slice(), Rr = b.slice(); D.fade(L, 0.001, 0.4); D.fade(Rr, 0.001, 0.4); return [L, Rr];
    });
    const bar = (ratios, o) => (n, v, rr, R) => {
      const f = mtof(n), T = o.t(n), b = ratios.map((r, i) => [f * r[0] * D.cents(i ? R.g() * (o.loose || 4) : 0), r[1] * (i ? pow(v, 0.8 + i * 0.5) : 1), T * r[2], R() * 0.4, 0]);
      const chs = D.stereoModes(min(o.max || 3, T * 0.95 + 0.05), b, R, o.w == null ? 0.35 : o.w);
      if (o.hit) for (const c of chs) o.hit(c, v, R, f); for (const c of chs) { D.fade(c, 0.0004, 0.2); if (o.eq) D.eqs(c, o.eq); } return chs;
    };
    const cold = (n, a, b, t0) => clamp(t0 * pow(2, -(n - a) / b), 0.12, 6);
    def('musicbox', { lo: 55, hi: 103, cut: true, step: 4, vel: LV2, rel: 0.9 }, bar([[1, 1, 1], [2.0, 0.07, 0.5], [3.01, 0.03, 0.4], [6.27, 0.24, 0.14], [17.5, 0.08, 0.04]], { t: (n) => cold(n, 72, 24, 2.6), w: 0.5, loose: 9,
      hit: (c, v, R, f) => { D.burst(c, { a: 0.10, t60: 0.007, eq: [['bp', 4200, 1.3]], R }); D.modes(c, [[2850 + 300 * R(), 0.03, 0.025], [610, 0.03, 0.03]]); } }));
    /* a toy piano: clamped steel rods, plastic hammers, a wooden box, and every key out of tune by its own amount, always by the same */
    const toy = bar([[1, 1, 1], [2.003, 0.10, 0.5], [2.93, 0.15, 0.3], [6.27, 0.5, 0.16], [9.7, 0.1, 0.07], [17.55, 0.12, 0.04]], { t: (n) => cold(n, 72, 30, 0.95), w: 0.3, loose: 14, hit: (c, v, R) => { D.burst(c, { a: 0.4 * v, t60: 0.007, eq: [['bp', 3000, 0.8]], R }); D.modes(c, [[232, 0.16, 0.07], [391, 0.2, 0.05], [705, 0.14, 0.04], [1180, 0.08, 0.03]]); } });
    def('toy', { lo: 60, hi: 98, step: 1, vel: LV2, rel: 0.16 }, (n, v, rr, R) => toy(n + ((n * 73) % 17 - 8) * 0.024, v, rr, R));
    def('celesta', { lo: 55, hi: 103, cut: true, step: 4, vel: LV2, rel: 0.4 }, bar([[1, 1, 1], [2.02, 0.05, 0.4], [4.02, 0.28, 0.25], [9.6, 0.06, 0.06]], { t: (n) => cold(n, 72, 26, 1.9), hit: (c, v, R) => D.burst(c, { a: 0.09, t60: 0.02, eq: [['bp', 900, 0.8]], R }) }));
    def('glock', { lo: 67, hi: 105, cut: true, step: 4, vel: LV2, rel: 0.8, db: -2 }, bar([[1, 1, 1], [2.756, 0.5, 0.45], [5.404, 0.28, 0.2], [8.933, 0.12, 0.08]], { t: (n) => cold(n, 79, 24, 2.4), hit: (c, v, R) => D.burst(c, { a: 0.18 * v, t60: 0.006, eq: [['bp', 6500, 1]], R }) }));
    def('vibes', { lo: 48, hi: 91, cut: true, step: 4, vel: LV2, rel: 0.35 }, bar([[1, 1, 1], [4.0, 0.22, 0.3], [10.1, 0.07, 0.07]], { t: (n) => cold(n, 60, 26, 3.8), max: 3.6, w: 0.4, hit: (c, v, R) => D.burst(c, { a: 0.10 * v, t60: 0.012, eq: [['bp', 1400, 0.8]], R }) }));
    def('marimba', { lo: 36, hi: 89, cut: true, step: 3, vel: LV3, rel: 0.2 }, bar([[1, 1, 1], [3.96, 0.30, 0.3], [9.3, 0.10, 0.12], [15.9, 0.04, 0.06]], { t: (n) => cold(n, 48, 17, 1.15), w: 0.3, hit: (c, v, R, f) => { D.burst(c, { a: 0.26 + 0.2 * v, t60: 0.012, eq: [['bp', 700 + f, 0.8]], R }); D.modes(c, [[f * 0.51, 0.06, 0.08]]); } }));
    def('xylo', { lo: 60, hi: 103, step: 3, vel: LV2, rel: 0.12, db: -1 }, bar([[1, 1, 1], [3.0, 0.45, 0.45], [6.1, 0.22, 0.25], [9.9, 0.1, 0.12]], { t: (n) => cold(n, 72, 20, 0.42), hit: (c, v, R, f) => D.burst(c, { a: 0.5 * v, t60: 0.009, eq: [['bp', 2600, 0.8]], R }) }));
    def('kalimba', { lo: 48, hi: 91, cut: true, step: 4, vel: LV2, rel: 0.3 }, bar([[1, 1, 1], [2.0, 0.09, 0.4], [5.4, 0.22, 0.09], [12.6, 0.06, 0.03]], { t: (n) => cold(n, 60, 24, 1.5), hit: (c, v, R) => { D.burst(c, { a: 0.16, t60: 0.012, eq: [['bp', 480, 1.2]], R }); D.modes(c, [[173, 0.10, 0.09]]); } }));
    /* two operator bells: glass, cold, slightly wrong */
    def('fmbell', { lo: 48, hi: 98, cut: true, step: 4, vel: LV2, rel: 0.9 }, (n, v, rr, R) => {
      const f = mtof(n), dur = clamp(3.4 - (n - 48) * 0.03, 1.6, 3.4), out = [D.buf(dur), D.buf(dur)];
      out.forEach((b, c) => { const d = c ? 1.0012 : 0.9988; let p = 0, q = 0, s = 0; const wp = TAU * f * d / sr, wq = TAU * f * 3.514 / sr, ws = TAU * f * 1.0007 * 7.03 / sr; for (let i = 0; i < b.length; i++) { const t = i / sr; b[i] = exp(-t * 2.1) * sin(p + (1.6 + 1.8 * v) * exp(-t * 3.4) * sin(q) + 0.5 * v * exp(-t * 14) * sin(s)); p += wp; q += wq; s += ws; } D.fade(b, 0.0008, 0.5); }); return out;
    });
    def('tubular', { lo: 48, hi: 84, cut: true, step: 4, vel: [1], rel: 1.4 }, (n, v, rr, R) => {
      const f = mtof(n), r = [[0.5, 0.35, 5], [1, 0.6, 4.4], [1.19, 0.26, 3], [1.5, 0.28, 2.6], [2, 0.75, 2.4], [2.52, 0.28, 1.5], [2.99, 0.3, 1.2], [4.05, 0.24, 0.8], [5.3, 0.14, 0.5], [6.7, 0.1, 0.35], [8.2, 0.07, 0.2]], l = [];
      for (const m of r) { l.push([f * m[0], m[1], m[2], R()]); l.push([f * m[0] * (1 + 0.0009 * R()), m[1] * 0.5, m[2] * 0.9, R()]); }
      const c = D.stereoModes(4, l, R, 0.5); for (const b of c) { D.burst(b, { a: 0.3, t60: 0.02, eq: [['bp', 2200, 0.8]], R }); D.fade(b, 0.0005, 0.9); } return c;
    });
    def('timp', { lo: 36, hi: 60, cut: true, step: 3, vel: LV3, rel: 0.5, db: 1 }, (n, v, rr, R) => {
      const f = mtof(n), c = D.stereoModes(2.4, [[f, 1, 1.7], [f * 1.504, 0.62 * (0.5 + v / 2), 1.2], [f * 1.985, 0.34 * v, 0.9], [f * 2.44, 0.2 * v, 0.6], [f * 2.9, 0.13 * v, 0.45], [f * 0.81, 0.4, 0.13], [f * 3.6, 0.08 * v, 0.3]], R, 0.3), h = D.buf(0.4);
      D.burst(h, { a: 0.35 + 0.5 * v, t60: 0.05, att: 0.0015, eq: [['lp', 500 + 1500 * v], ['hp', 90]], R }); D.burst(h, { a: 0.15 * v, t60: 0.2, eq: [['bp', 240, 0.8]], R });
      return c.map((b) => { D.add(b, h, 0.7); D.fade(b, 0.0006, 0.5); return D.warp(b, (t) => 14 * v * exp(-t / 0.09)); });
    });

    /* ============ bowed and blown sections ============ */
    const strBody = [[235, 3, 0.35], [290, 6, 0.45], [470, 5, 0.5], [760, 4, 0.2], [1150, 4, 0.3], [2600, 1.6, 0.42]];
    const bow = (c, v, R, a) => { const b = new Float32Array(c.length); for (let i = 0; i < b.length; i++) b[i] = (R() * 2 - 1) * D.nz; D.eqs(b, [['hp', 1200], ['bp', 3200, 0.6]]); D.add(c, b, a); };
    def('strings', { lo: 33, hi: 96, hz: 32000, cut: 3.05, step: 4, vel: LV2, att: 0.07, rel: 0.32 }, (n, v, rr, R) => {
      const f = mtof(n), hi = n > 55, c = D.section({ f, n: hi ? 8 : 6, dur: 3.1, R, detune: hi ? 8 : 6, vr: hi ? 5.6 : 4.9, vd: hi ? 15 : 9, vo: 0.15, stag: 0.05, width: 0.95 });
      for (const b of c) { bow(b, v, R, 0.35); D.body(b, hi ? strBody : [[82, 3, 0.3], [175, 4, 0.4], [350, 4, 0.35], [700, 3, 0.25], [1800, 1.5, 0.3]], 0.55); D.sweep(b, 'lp', (t) => (1500 + 3000 * v + f * 1.6) * (0.35 + 0.65 * (1 - exp(-t / 0.09))), 0.6); D.eqs(b, [['hp', f * 0.7], ['lp', 7500], ['pk', 3000, 1, -2]]); D.fade(b, 0.045, 0); }
      return D.loopXf(c, 0.75, 3.05, 0.6);
    });
    def('trem', { lo: 36, hi: 93, hz: 32000, cut: 2.7, step: 4, vel: LV2, att: 0.03, rel: 0.2 }, (n, v, rr, R) => {
      const f = mtof(n), c = D.section({ f, n: 7, dur: 2.7, R, detune: 9, vd: 4, stag: 0.01, voice: (b) => { const r = R.r(12.5, 15.5), p = R() * TAU; let g = 1, dg = 0; for (let i = 0; i < b.length; i++) { if ((i & 31) === 0) dg = (0.18 + 0.82 * pow(abs(sin(p + PI * r * (i + 32) / sr)), 0.7) - g) / 32; b[i] *= g; g += dg; } } });
      for (const b of c) { bow(b, v, R, 0.5); D.body(b, strBody, 0.5); D.eqs(b, [['hp', f * 0.7], ['lp', 1700 + 3600 * v + f], ['lp', 7000]]); D.fade(b, 0.01, 0); } return D.loopXf(c, 0.6, 2.7, 0.5);
    });
    def('spicc', { lo: 33, hi: 93, hz: 32000, step: 3, vel: LV3, rr: 2, rel: 0.07 }, (n, v, rr, R) => {
      const f = mtof(n), dur = n < 50 ? 0.5 : 0.4, c = D.section({ f, n: n < 50 ? 5 : 7, dur, R, detune: 7, vd: 0, stag: 0.012, scoop: 30, st: 0.012, width: 0.9 });
      for (const b of c) {
        D.body(b, n < 50 ? [[98, 4, 0.5], [178, 5, 0.5], [350, 4, 0.35], [700, 3, 0.3], [1900, 1.5, 0.35]] : strBody, 0.5);
        D.sweep(b, 'lp', (t) => (900 + 4800 * v * v + f * 1.5) * (0.4 + 0.6 * exp(-max(0, t - 0.02) / 0.07)), 0.65); D.burst(b, { a: 0.5 + 0.7 * v, t60: 0.03, att: 0.004, eq: [['bp', 2600, 0.7], ['hp', 900]], R });
        D.shape(b, [[0, 0], [0.010, 1], [0.045, 0.85], [0.12, 0.38], [0.24, 0.1], [dur, 0]]); D.eqs(b, [['hp', f * 0.7], ['pk', 2900, 1, -2], ['lp', 8000]]);
      }
      return c;
    });
    /* choir: a glottis, five formants and ten people who had other plans tonight */
    const VOW = {
      ah: { lo: [[600, 0, 70], [1040, -6, 85], [2300, -11, 130], [2700, -12, 150], [3300, -24, 180]], hi: [[830, 0, 95], [1180, -5, 110], [2850, -19, 170], [3650, -24, 200], [4950, -40, 240]] },
      oh: { lo: [[400, 0, 55], [750, -9, 80], [2400, -20, 120], [2650, -20, 130], [2900, -30, 150]], hi: [[470, 0, 80], [830, -9, 100], [2750, -24, 150], [3500, -28, 180], [4950, -46, 220]] },
      oo: { lo: [[330, 0, 55], [610, -16, 80], [2350, -30, 120], [2700, -30, 130], [2950, -36, 150]], hi: [[350, 0, 70], [750, -16, 90], [2700, -32, 150], [3500, -40, 180], [4950, -56, 220]] },
    };
    const choir = (vw, o) => (n, v, rr, R) => {
      const f = mtof(n), x = clamp((n - 50) / 16, 0, 1), F = VOW[vw].lo.map((l, i) => { const h = VOW[vw].hi[i]; return [lerp(l[0], h[0], x), lerp(l[1], h[1], x), lerp(l[2], h[2], x)]; }), dur = o.dur || 3.4;
      const c = D.section({ f, n: 9, dur, R, detune: 11, vr: 5.5, vd: o.vd == null ? 24 : o.vd, vo: 0.12, stag: o.stag || 0.07, scoop: o.scoop || -35, st: 0.06, width: 1,
        voice: (b, k) => { const sz = R.r(0.94, 1.07); D.eq(b, 'lp', 1700 + 2600 * v, 0.6); const br = new Float32Array(b.length); for (let i = 0; i < br.length; i++) br[i] = (R() * 2 - 1) * D.nz; D.add(b, br, o.br || 0.09);
          D.body(b, F.map(([ff, g, bw]) => { const fc = max(ff * sz, ff < 1000 && ff < f * 1.02 ? f * 1.05 : 0); return [fc, fc / (bw * 1.5), D.db(g) * pow(fc / F[0][0], 0.75)]; }), 0.012); } });
      for (const b of c) D.eqs(b, [['hp', max(70, f * 0.75)], ['pk', 3000, 0.9, -2]]); return c;
    };
    def('choir', { lo: 40, hi: 84, hz: 32000, cut: 3.35, step: 4, vel: LV2, att: 0.05, rel: 0.4 }, (n, v, rr, R) => { const c = choir('ah', {})(n, v, rr, R); for (const b of c) D.fade(b, 0.09, 0); return D.loopXf(c, 0.9, 3.35, 0.7); });
    def('choiroo', { lo: 40, hi: 84, hz: 22050, cut: 3.35, step: 4, vel: [1], att: 0.08, rel: 0.5 }, (n, v, rr, R) => { const c = choir('oo', { br: 0.12 })(n, 0.6, rr, R); for (const b of c) D.fade(b, 0.12, 0); return D.loopXf(c, 0.9, 3.35, 0.7); });
    /* shouted syllables for chants: "hah!" */
    def('chant', { lo: 38, hi: 76, step: 4, vel: LV2, rr: 2, att: 0.001, rel: 0.12 }, (n, v, rr, R) => {
      const c = choir(rr ? 'oh' : 'ah', { dur: 0.62, vd: 6, stag: 0.022, scoop: -120, br: 0.18 })(n, v, rr, R);
      for (const b of c) { D.burst(b, { a: 0.10, t60: 0.05, att: 0.008, eq: [['bp', 1500, 0.5], ['hp', 500]], R }); D.shape(b, [[0, 0], [0.018, 1], [0.1, 0.9], [0.24, 0.55], [0.42, 0.14], [0.62, 0]]); } return c;
    });
    /* brass section: the harder they blow, the more edge arrives, a moment after the note */
    const brassy = (o) => (n, v, rr, R) => {
      const f = mtof(n), dur = o.dur, lowb = clamp((60 - n) / 24, 0, 1), c = D.section({ f, n: 5, dur, R, detune: 5, vr: 5.1, vd: o.vd || 5, vo: 0.4, stag: 0.014, scoop: -45, st: 0.028, width: 0.7,
        voice: (b, k, on) => { const pkf = (900 + 5200 * v * v + f * 1.2) * R.r(0.88, 1.12); D.sweep(b, 'lp', (t) => { t = max(0, t - on); return pkf * (0.12 + 0.88 * (1 - exp(-t / 0.028)) * (o.sus + (1 - o.sus) * exp(-t / 0.16))); }, 0.75); D.eq(b, 'lp', 7800); } });
      for (const b of c) { D.eqs(b, [['hp', f * 0.75], ['pk', lerp(1250, 620, lowb), 0.8, 4.5], ['pk', lerp(2400, 1500, lowb), 1, 2.5], ['pk', 330, 0.9, -2]]); D.burst(b, { a: 0.12 * v, t60: 0.03, att: 0.004, eq: [['bp', 900, 0.8]], R }); D.fade(b, 0.012, 0); } return c;
    };
    def('brass', { lo: 34, hi: 82, hz: 32000, cut: 2.75, step: 4, vel: LV3, att: 0.004, rel: 0.12 }, (n, v, rr, R) => D.loopXf(brassy({ dur: 2.8, sus: 0.72 })(n, v, rr, R), 0.8, 2.75, 0.5));
    def('stab', { lo: 34, hi: 82, hz: 32000, step: 4, vel: LV2, rel: 0.09 }, (n, v, rr, R) => { const c = brassy({ dur: 0.75, sus: 0.3, vd: 0 })(n, v, rr, R); for (const b of c) D.shape(b, [[0, 1], [0.12, 0.85], [0.34, 0.35], [0.75, 0]]); return c; });

    /* ============ solo winds and brass, additive ============ */
    const swell = (a, s) => (t) => { const x = 1 - exp(-t / a); return x * (s + (1 - s) * exp(-t / 0.25) + (1 - s) * 0.6 * clamp((t - 0.25) / 0.45, 0, 1)); };
    const wind = (id, meta, o) => def(id, Object.assign({ vel: LV3, att: 0.003, rel: 0.09, step: 3, hz: 32000, cut: 1.9 }, meta), (n, v, rr, R) => {
      const f = mtof(n), oo = typeof o === 'function' ? o(n, v, f) : o; return D.wind(Object.assign({ f, R, dyn: swell(0.02, 0.8), dyn0: v, vd: 14, vo: 0.28 }, oo));
    });
    /* the trumpet of a detective who sells homework answers */
    wind('mute', { lo: 53, hi: 86, rel: 0.1 }, (n, v) => ({ at: 0.02, hlag: 1.5, lag: 0.25, scoop: -70, st: 0.04, vd: 19, vo: 0.3, vr: 5.3, jit: 3, maxh: 30,
      spec: (x, h, d) => (0.62 * pk(x, 520, 0.8) + 0.95 * pk(x, 1350, 0.55) + 0.42 * d * pk(x, 2400, 0.42) + 0.12 * d * d * pk(x, 5000, 0.4)) * (h === 1 ? 0.8 : 1) * (1 + 0.15 * cos(h * 2.1)), breath: { a: 0.045, att: 3, eq: [['bp', 2300, 0.8]] } }));
    wind('trumpet', { lo: 52, hi: 86 }, () => ({ at: 0.014, hlag: 3, lag: 0.45, scoop: -40, st: 0.03, vd: 13, vo: 0.35, spec: (x, h, d) => 1 / (1 + pow(x / (700 + 2600 * d * d), 2.6)) * (1 + 1.1 * pk(x, 1300, 0.6)), breath: { a: 0.012, att: 6, eq: [['bp', 1500, 0.7]] } }));
    wind('horn', { hz: (n) => (n < 60 ? 22050 : 32000), lo: 36, hi: 77, rel: 0.16 }, () => ({ at: 0.03, hlag: 2.5, lag: 0.4, scoop: -30, st: 0.05, vd: 5, vo: 0.4, spec: (x, h, d) => 1 / (1 + pow(x / (330 + 1100 * d * d), 2.7)) * (1 + 0.7 * pk(x, 450, 0.6)), breath: { a: 0.012, att: 3, eq: [['bp', 700, 0.7]] } }));
    wind('tuba', { hz: 22050, lo: 24, hi: 58, rel: 0.08, db: 1 }, () => ({ at: 0.022, hlag: 2, lag: 0.35, scoop: -35, st: 0.04, vd: 3, spec: (x, h, d) => 1 / (1 + pow(x / (190 + 480 * d * d), 2.9)) * (1 + 0.8 * pk(x, 240, 0.7)), breath: { a: 0.02, att: 4, eq: [['bp', 420, 0.7]] } }));
    wind('trombone', { lo: 34, hi: 72 }, () => ({ at: 0.018, hlag: 3, lag: 0.45, scoop: -60, st: 0.045, vd: 8, spec: (x, h, d) => 1 / (1 + pow(x / (420 + 1700 * d * d), 2.5)) * (1 + 0.8 * pk(x, 620, 0.6)), breath: { a: 0.012, att: 5, eq: [['bp', 900, 0.7]] } }));
    wind('clarinet', { lo: 50, hi: 91 }, (n) => ({ at: 0.022, hlag: 1.6, scoop: -14, vd: 5, vo: 0.5, jit: 1.5, spec: (x, h, d) => (h & 1 ? 1 : 0.06 + 0.5 * clamp((x - 1300) / 2200, 0, 1) + (n > 70 ? 0.25 : 0)) / (1 + pow(x / (900 + 1700 * d), 2.1)) * (1 + 0.5 * pk(x, 1500, 0.4)), air: 3600, breath: { a: 0.02, att: 1.5, eq: [['bp', 1900, 0.6]] } }));
    wind('bassoon', { hz: 22050, lo: 34, hi: 74 }, () => ({ at: 0.016, hlag: 1.2, scoop: -20, vd: 7, vo: 0.35, jit: 2, spec: (x, h, d) => (0.16 + 1.0 * pk(x, 460, 0.5) + 0.34 * pk(x, 1180, 0.4) + 0.10 * d * pk(x, 2300, 0.5)) / (1 + pow(x / 2200, 3)), air: 2600, breath: { a: 0.012, att: 3, eq: [['bp', 900, 0.7]] } }));
    wind('oboe', { lo: 58, hi: 90 }, () => ({ at: 0.018, hlag: 1, scoop: -18, vd: 12, vo: 0.25, spec: (x, h, d) => (0.22 + 1.0 * pk(x, 1100, 0.55) + 0.55 * d * pk(x, 2900, 0.35)) / (1 + pow(x / 5200, 4)), breath: { a: 0.008, att: 2, eq: [['bp', 2400, 0.7]] } }));
    wind('flute', { lo: 59, hi: 98 }, () => ({ at: 0.035, hlag: 0.4, scoop: -16, vd: 14, vo: 0.2, jit: 2, spec: (x, h, d) => [0, 1, 0.42, 0.16, 0.07, 0.035, 0.02][h] * (h > 1 ? 0.4 + 0.9 * d : 1) || 0, breath: { a: 0.055, att: 2.5, eq: [['bp', 2600, 0.45], ['hp', 700]] } }));
    /* a mouth organ on the back stairs: reeds that are pulled up to their note, and a hand that opens. And the recorder everybody had to learn in second grade */
    wind('harmonica', { lo: 57, hi: 93, vel: LV2, rel: 0.06 }, () => ({ at: 0.01, hlag: 0.6, scoop: -48, st: 0.032, vd: 11, vo: 0.18, vr: 5.8, jit: 3, maxh: 24, air: 5600, spec: (x, h, d) => (0.3 + pk(x, 1050, 0.75) + (0.5 + 0.5 * d) * pk(x, 2150, 0.5) + 0.55 * d * pk(x, 3500, 0.4)) * (h === 2 ? 1.15 : 1) / pow(h, 0.15), breath: { a: 0.02, att: 3, eq: [['bp', 2600, 0.6]] } }));
    wind('recorder', { lo: 60, hi: 98, vel: LV2, rel: 0.05 }, () => ({ at: 0.012, hlag: 0.3, scoop: 14, st: 0.012, vd: 0, jit: 0.8, spec: (x, h, d) => [0, 1, 0.1, 0.2, 0.03, 0.05, 0.01][h] * (h > 1 ? 0.5 + 0.6 * d : 1) || 0, breath: { a: 0.04, att: 7, eq: [['bp', 3400, 0.6], ['hp', 1100]] } }));
    /* one cellist. `strings` is eight people, and a janitor has nobody */
    wind('cello', { lo: 36, hi: 77, vel: LV2, rel: 0.12 }, () => ({ at: 0.045, hlag: 0.5, scoop: -30, st: 0.06, vd: 21, vo: 0.24, vr: 5.2, jit: 4, maxh: 44, air: 5200, spec: (x, h, d) => (0.22 + 0.9 * pk(x, 230, 0.55) + 0.75 * pk(x, 470, 0.4) + 0.55 * pk(x, 960, 0.5) + 0.5 * d * pk(x, 1900, 0.5) + 0.3 * d * pk(x, 3000, 0.4)) / pow(h, 0.5) * (1 + 0.25 * cos(h * 1.7)), breath: { a: 0.03, att: 2.5, eq: [['bp', 2300, 0.5], ['hp', 700]] } }));
    wind('whistle', { lo: 67, hi: 100, vel: LV2 }, () => ({ at: 0.03, hlag: 0, scoop: -60, st: 0.05, vd: 20, vo: 0.2, vr: 5.6, jit: 6, spec: (x, h) => [0, 1, 0.02, 0.012][h] || 0, breath: { a: 0.05, att: 1, eq: [['bp', 2400, 1.1]] } }));
    wind('kazoo', { lo: 50, hi: 80, vel: LV2 }, () => ({ at: 0.012, hlag: 0, scoop: -90, st: 0.05, vd: 16, jit: 8, spec: (x, h, d) => 0.4 * pk(x, 500, 0.7) + pk(x, 1300, 0.5) + 0.9 * pk(x, 2700, 0.45) + 0.25 * pk(x, 4500, 0.4), breath: { a: 0.03, eq: [['bp', 3000, 0.8]] } }));
    wind('theremin', { lo: 48, hi: 96, vel: [1], att: 0.05, rel: 0.18 }, () => ({ at: 0.05, hlag: 0, scoop: -110, st: 0.04, vd: 30, vo: 0.05, vr: 5.7, jit: 3, spec: (x, h) => [0, 1, 0.26, 0.10, 0.03][h] || 0 }));
    wind('saw', { lo: 55, hi: 91, vel: [1], att: 0.09, rel: 0.6 }, () => ({ at: 0.09, scoop: 40, st: 0.12, vd: 42, vo: 0, vr: 5.0, jit: 2, spec: (x, h) => [0, 1, 0.04, 0.03][h] || 0, breath: { a: 0.03, eq: [['bp', 3000, 0.6]] } }));

    /* ============ organs, reeds, pads ============ */
    const rank = (parts, m, amps, R, sp) => { amps.forEach((a, h) => parts.push([m * (h + 1), a, R() < 0.5 ? 0 : 1, R.w() * sp, 0.018 + 0.03 * R() / (h + 1)])); };
    def('organ', { lo: 28, hi: 90, cut: 1.8, step: 4, vel: LV2, att: 0.005, rel: 0.14 }, (n, v, rr, R) => {
      const f = mtof(n), p = [], pr = [1, 0.55, 0.3, 0.16, 0.09, 0.05], fl = [1, 0.12, 0.05];
      if (n < 60) rank(p, 0.5, [0.55, 0.12, 0.05], R, 0.3); rank(p, 1, pr.map((x) => x * 0.9), R, 0.5); rank(p, 2, pr.map((x) => x * 0.55), R, 0.7); rank(p, 4, fl.map((x) => x * 0.3), R, 0.8);
      if (v > 0.6) { rank(p, 3, fl.map((x) => x * 0.25), R, 0.8); rank(p, 6, [0.16, 0.05], R, 0.9); rank(p, 8, [0.15, 0.05], R, 0.9); for (let h = 1; h < 14; h++) p.push([h, 0.30 / pow(h, 0.55), h & 1, R.w() * 0.5, 0.02]); }
      const o = D.organ({ f, parts: p, loop: 1.5, pre: 0.3, R }); for (const c of o.ch) { D.burst(c, { a: 0.10, t60: 0.05, att: 0.006, eq: [['bp', clamp(f * 4, 500, 4000), 1.2]], R }); } return o;
    });
    const reed = (f, R, list, bright, loop) => { const p = []; for (const [m, off, g, pan] of list) for (let h = 1; h < 26; h++) { const x = f * m * h; if (x > 9000) break; p.push([m * h, g / pow(h, 0.7) * (0.35 + pk(x, 900, 0.9) + 0.5 * pk(x, 2300, 0.5)) / (1 + pow(x / bright, 3)) * (0.8 + 0.4 * R()), off * h, pan, 0.02 + 0.03 / h]); } return D.organ({ f, parts: p, loop, pre: 0.3, R }); };
    def('accordion', { lo: 41, hi: 91, cut: 1.7, step: 4, vel: LV2, att: 0.012, rel: 0.09 }, (n, v, rr, R) => { const f = mtof(n), k = max(1, round(f * 0.0065 * 1.4)); const o = reed(f, R, [[1, 0, 1, 0], [1, k, 0.75, 0.55], [1, -k, 0.75, -0.55], ...(n > 52 ? [[0.5, 0, 0.35, 0]] : [])], 2600 + 2600 * v, 1.4); for (const c of o.ch) D.eq(c, 'pk', 350, 0.9, -3); return o; });
    def('harmonium', { lo: 36, hi: 86, cut: 2.1, step: 4, vel: [1], att: 0.06, rel: 0.22 }, (n, v, rr, R) => { const o = reed(mtof(n), R, [[1, 0, 1, -0.2], [1, 1, 0.8, 0.3], [2, 1, 0.3, 0.4], ...(n > 50 ? [[0.5, 0, 0.5, 0]] : [])], 1900, 1.8); return o; });
    def('pad', { lo: 36, hi: 88, step: 5, vel: [1], att: 0.35, rel: 0.9 }, (n, v, rr, R) => { const p = []; for (let h = 1; h < 20; h++) p.push([h, 1 / pow(h, 1.5) * (h & 1 ? 1 : 0.7)]); return D.pad({ f: mtof(n), parts: p, bw: 34, R }); });
    def('glass', { lo: 48, hi: 96, step: 5, vel: [1], att: 0.4, rel: 1.2 }, (n, v, rr, R) => D.pad({ f: mtof(n), parts: [[1, 1], [2, 0.3], [2.76, 0.16], [4, 0.22], [5.4, 0.12], [8, 0.08], [11.2, 0.03]], bw: 16, R }));
    def('void', { lo: 24, hi: 72, step: 5, vel: [1], att: 0.8, rel: 1.6 }, (n, v, rr, R) => D.pad({ f: mtof(n), parts: [[0.5, 0.6], [1, 1], [1.498, 0.5], [2.02, 0.35], [3.03, 0.3], [4.2, 0.16], [6.4, 0.1], [9.1, 0.05]], bw: 60, R }));

    /* ============ electric ============ */
    def('sub', { lo: 24, hi: 50, cut: true, step: 3, vel: [1], rel: 0.06, db: 2 }, (n, v, rr, R) => { const f = mtof(n), b = D.buf(1.9); D.thump(b, { a: 1, f1: f * 3.2, f0: f, tau: 0.012, t60: 2.6, att: 0.002 }); D.soft(b, 1.5, 0.12); D.dc(b); D.burst(b, { a: 0.06, t60: 0.01, eq: [['bp', 1800, 0.7]], R }); D.fade(b, 0, 0.4); return b; });
    const vco = (id, meta, o) => def(id, Object.assign({ vel: LV2, rel: 0.05 }, meta), (n, v, rr, R) => {
      const f = mtof(n), b = D.buf(o.dur || 1.3); for (const [m, g, c, pw] of o.osc) D.saw(b, () => f * m * D.cents(c), g, R(), pw || 0); if (o.sub) D.sine(b, () => f * (o.subm || 1), o.sub);
      D.gain(b, 0.4); if (o.pre) D.soft(b, o.pre); D.sweep(b, 'lp', (t) => (o.f0 + f * 1.5) + (o.f1 * (0.35 + 0.65 * v)) * exp(-t / o.fd), o.q || 1.4); D.sweep(b, 'lp', (t) => (o.f0 + f * 2) * 1.5 + (o.f1 * v * 1.4) * exp(-t / o.fd), 0.6); if (o.post) D.soft(b, o.post, 0.1); D.dc(b); D.shape(b, [[0, 0], [0.002, 1], [b.length / sr * 0.7, 0.75], [b.length / sr, 0]]); return b;
    });
    vco('synbass', { lo: 26, hi: 60, db: 1 }, { osc: [[1, 0.8, -5], [1, 0.8, 5]], sub: 0.8, f0: 160, f1: 1900, fd: 0.11, q: 2, post: 1.6 });
    vco('acid', { lo: 28, hi: 72 }, { osc: [[1, 1, 0]], f0: 220, f1: 3400, fd: 0.09, q: 6, post: 1.8, dur: 0.8 });
    vco('growl', { lo: 24, hi: 55, db: 1 }, { osc: [[1, 0.8, -14], [1, 0.8, 13], [2, 0.4, 3]], sub: 0.7, f0: 420, f1: 2400, fd: 0.3, q: 1.2, pre: 2, post: 2.2, dur: 2 });
    vco('pluck', { lo: 45, hi: 96 }, { osc: [[1, 0.7, -6], [1, 0.7, 6, 0.5]], f0: 220, f1: 5200, fd: 0.06, q: 1.6, dur: 0.7 });
    const chip = (id, amps) => def(id, { lo: 36, hi: 100, step: 5, vel: [1], att: 0.002, rel: 0.03, db: id === 'tri' ? 1 : -1 }, (n, v, rr, R) => { const f = mtof(n), p = []; for (let h = 1; h * f < 15000 && h < 90; h++) { const a = amps(h); if (abs(a) > 0.002) p.push([h, a, 0, 0, 0.001]); } const k = max(1, round(f * 0.5)), N = round(k * sr / f), b = new Float32Array(N); for (const [h, a] of p) { const w = TAU * k * h / N, c = 2 * cos(w); let y1 = -sin(w), y2 = -sin(2 * w); if (id !== 'square' && id !== 'tri') { y1 = cos(w); y2 = cos(2 * w); } for (let i = 0; i < N; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; b[i] += y * a; } } return { ch: [b], loop: [0, N] }; });
    chip('square', (h) => (h & 1 ? 1 / h : 0)); chip('pulse', (h) => sin(PI * h * 0.25) / h); chip('tri', (h) => (h & 1 ? (h % 4 === 1 ? 1 : -1) / (h * h) : 0)); chip('nes', (h) => sin(PI * h * 0.125) / h);
    def('sawlead', { lo: 40, hi: 96, cut: 1.95, step: 4, vel: LV2, att: 0.004, rel: 0.08 }, (n, v, rr, R) => { const f = mtof(n), c = D.section({ f, n: 5, dur: 2, R, detune: 9, vd: 5, vo: 0.3, stag: 0, width: 0.8 }); for (const b of c) { D.eqs(b, [['hp', f * 0.8], ['lp', 1800 + 5200 * v + f, 0.9], ['lp', 9000]]); D.fade(b, 0.002, 0); } return D.loopXf(c, 0.5, 1.95, 0.4); });

    /* ============ drums ============ */
    const kick = (o) => (v, rr, R) => {
      const b = D.buf(o.dur || 0.6); D.thump(b, { a: 1, f1: o.f1, f0: o.f0 * (1 + 0.01 * R.w()), tau: o.tau || 0.022, t60: o.t || 0.36, att: 0.0008 }); if (o.ring) D.modes(b, [[o.f0 * 1.62, 0.2, o.t * 0.6, 1.5], [o.f0 * 2.4, 0.08, o.t * 0.4]]);
      D.burst(b, { a: (o.click || 0.3) * (0.4 + 0.6 * v), t60: o.ct || 0.012, eq: [['bp', o.cf || 3200, 0.8]], R }); D.burst(b, { a: (o.slap || 0.3) * v, t60: 0.028, eq: [['bp', o.sf || 900, 0.8]], R }); D.burst(b, { a: o.air || 0.12, t60: 0.09, eq: [['lp', 220], ['hp', 50]], R });
      if (o.sat) { D.soft(b, o.sat, 0.06); D.dc(b); } if (o.eq) D.eqs(b, o.eq); return o.room ? D.room(b, Object.assign({ R }, o.room)) : b;
    };
    const snare = (o) => (v, rr, R) => {
      const b = D.buf(o.dur || 0.5), f = o.f * (1 + 0.012 * R.w()); D.thump(b, { a: 0.7 * (o.tone || 1), f1: f * 1.25, f0: f, tau: 0.012, t60: o.tt || 0.13 }); D.modes(b, [[f * 1.59, 0.42 * (o.tone || 1), (o.tt || 0.13) * 0.8, 1], [f * 2.3, 0.2, 0.08], [f * 2.9, 0.12, 0.06]]);
      D.burst(b, { a: 0.95 * (0.35 + 0.65 * v), t60: 0.014, eq: [['bp', 2200, 0.7]], R }); D.burst(b, { a: (o.wire || 0.9) * (0.5 + 0.5 * v), t60: o.wt || 0.2, att: 0.002, eq: [['hp', 1100], ['pk', 3600, 0.8, 4], ['lp', o.top || 9000]], R }); D.burst(b, { a: (o.wire || 0.9) * 0.22, t60: (o.wt || 0.2) * 2, at: 0.01, att: 0.01, eq: [['bp', 5200, 0.6]], R });
      if (o.sat) D.soft(b, o.sat); return o.room ? D.room(b, Object.assign({ R }, o.room)) : b;
    };
    const metal = [205.3, 304.4, 369.6, 522.7, 540, 800, 1183, 1469];
    const hat = (o) => (v, rr, R) => {
      const dur = o.t * 1.5 + 0.03, b = D.buf(dur), m = []; for (let k = 0; k < 34; k++) m.push([R.r(0.985, 1.015) * (o.lo || 3600) * pow(3.4, k / 34) + 40 * R(), 0.10 * R.r(0.5, 1), o.t * R.r(0.5, 1.1), R() * 6]);
      D.modes(b, m); D.burst(b, { a: 0.75, t60: o.t, att: o.att || 0.0006, eq: [['hp', o.hp || 6000, 0.8], ['pk', 9000, 0.8, 3], ['lp', 14000]], R }); D.burst(b, { a: 0.55 * v, t60: 0.007, eq: [['bp', 5200, 0.9]], R }); D.eqs(b, [['hp', (o.hp || 6000) * 0.55], ['hs', 9000, 0.7, -5 + 3 * v]]); return b;
    };
    const cym = (o) => (v, rr, R) => {
      const dur = o.dur, chs = [0, 1].map(() => { const b = D.buf(dur), m = []; for (let k = 0; k < 52; k++) { const f = o.lo * pow(o.hi / o.lo, R()); m.push([f, o.ton * R.r(0.3, 1) * pow(o.lo / f, 0.25), o.t * R.r(0.5, 1.2) * pow(1500 / (1500 + f), 0.5), R() * 6]); } D.modes(b, m);
        D.burst(b, { a: o.wash, t60: o.t * 0.8, att: o.watt || 0.004, eq: [['hp', 3200, 0.6], ['pk', 6500, 0.7, 2]], R }); D.burst(b, { a: o.wash * 0.9, t60: o.t * 0.25, att: 0.001, eq: [['hp', 7500, 0.6]], R }); return b; });
      const p = D.buf(dur); if (o.ping) D.modes(p, o.ping.map(([f, a, t]) => [f * (1 + 0.004 * R.w()), a, t, R() * 3])); D.burst(p, { a: o.stick || 0.3, t60: 0.012, eq: [['bp', o.sf || 3800, 0.7]], R });
      for (const c of chs) { D.add(c, p, 0.8); D.eqs(c, [['hp', o.hp || 300], ['hs', 10000, 0.7, -3]]); D.fade(c, 0, dur * 0.35); } return chs;
    };
    const tom = (f, o = {}) => (v, rr, R) => { const b = D.buf(o.dur || 0.8), t = o.t || 0.45; D.thump(b, { a: 1, f1: f * 1.6, f0: f * (1 + 0.01 * R.w()), tau: 0.03, t60: t }); D.modes(b, [[f * 1.59, 0.36, t * 0.6, 1], [f * 2.14, 0.2, t * 0.4], [f * 2.65, 0.1, t * 0.3]]); D.burst(b, { a: 0.5 * v, t60: 0.014, eq: [['bp', o.cf || 2400, 0.7]], R }); D.burst(b, { a: 0.3, t60: 0.07, eq: [['bp', f * 4, 0.7]], R }); D.soft(b, 1.2); return D.room(b, Object.assign({ t60: 0.5, wet: 0.22, R }, o.room)); };
    const clapper = (f, o = {}) => (v, rr, R) => { const out = [D.buf(o.dur || 0.45), D.buf(o.dur || 0.45)], K = o.hands || 4; for (let k = 0; k < K; k++) { const b = D.buf(0.3), ff = f * R.r(0.85, 1.2), at = k * (o.gap || 0.0095) * R.r(0.8, 1.2); D.burst(b, { a: 1, t60: k === K - 1 ? (o.t || 0.12) : 0.016, eq: [['bp', ff, 1.3], ['hp', 500]], R }); const p = R(); D.add(out[0], b, 1 - p * 0.6, at); D.add(out[1], b, 0.4 + p * 0.6, at); } return out; };
    /* finger snap: friction, the pop of the thumb pad, and a small wet cavity */
    const snap = (K) => (v, rr, R) => {
      const L = D.buf(0.3), Rr = D.buf(0.3);
      for (let k = 0; k < K; k++) {
        const b = D.buf(0.22), f = R.r(1750, 2300); D.burst(b, { a: 0.05, t60: 0.03, att: 0.007, eq: [['bp', 5200, 0.8]], R });
        D.modes(b, [[f, 0.85, 0.035, 0, 0.009], [f * 1.52, 0.5, 0.022, 1, 0.009], [f * 2.3, 0.22, 0.014, 2, 0.009], [f * 0.45, 0.25, 0.04, 0, 0.0095]]); D.burst(b, { a: 0.8, at: 0.009, t60: 0.010, eq: [['bp', 3100, 0.9]], R }); D.burst(b, { a: 0.10, at: 0.012, t60: 0.05, eq: [['bp', 1300, 0.8]], R });
        const p = K === 1 ? 0.5 : (k + 0.5) / K, at = k ? R.r(0.001, 0.015) : 0; D.add(L, b, cos(p * PI / 2), at); D.add(Rr, b, sin(p * PI / 2), at);
      }
      return [L, Rr];
    };
    const wood = (list, o = {}) => (v, rr, R) => { const b = D.buf(o.dur || 0.25), d = 1 + 0.025 * R.w(); D.modes(b, list.map(([f, a, t]) => [f * d * (1 + 0.01 * R.w()), a * R.r(0.75, 1.15), t, R()])); D.burst(b, { a: (o.click || 0.3) * (0.5 + v / 2), t60: o.ct || 0.005, eq: [['bp', o.cf || 3000, 0.8]], R }); if (o.th) D.burst(b, { a: o.th, t60: 0.035, eq: [['lp', 420], ['hp', 70]], R }); return b; };
    const shake = (t, a, f, o = {}) => (v, rr, R) => { const b = D.buf(t + a + 0.05), n = o.grains || 46; for (let k = 0; k < n; k++) { const x = pow(R(), 1.3) * t, g = (x < a ? x / a : exp(-(x - a) / (t * 0.35))) * R.r(0.3, 1); if (o.jingle) D.modes(b, [[R.r(6200, 9800), 0.12 * g, 0.05 + 0.05 * R(), 0, x], [R.r(9000, 13500), 0.08 * g, 0.04, 0, x]]); else D.burst(b, { a: 0.5 * g, t60: 0.006, at: x, eq: [['bp', f * R.r(0.8, 1.25), 1.6]], R }); } return b; };
    const swish = (d, pkAt, f0, f1) => (v, rr, R) => { const b = D.buf(d); for (let i = 0; i < b.length; i++) b[i] = R() * 2 - 1; let g = 1, tg = 1; for (let i = 0; i < b.length; i++) { if (i % 90 === 0) tg = R.r(0.45, 1.25); g += (tg - g) * 0.03; b[i] *= g; } D.sweep(b, 'bp', (t) => f0 + (f1 - f0) * sin(PI * t / d), 0.55); D.eq(b, 'hp', 1400); D.shape(b, [[0, 0], [pkAt * 0.5, 0.45], [pkAt, 1], [pkAt + (d - pkAt) * 0.4, 0.4], [d, 0]]); return b; };
    const revCym = (d) => (v, rr, R) => { const c = [0, 1].map(() => { const b = D.buf(d); for (let i = 0; i < b.length; i++) b[i] = R() * 2 - 1; D.sweep(b, 'hp', (t) => 5200 - 4000 * (t / d), 0.6); D.eq(b, 'lp', 11000); for (let i = 0; i < b.length; i++) { const x = i / b.length; b[i] *= pow(x, 3.2); } D.fade(b, 0, 0.004); return b; }); return c; };
    const boom = (f, t) => (v, rr, R) => { const b = D.buf(t); D.thump(b, { a: 1, f1: f * 2.6, f0: f, tau: 0.09, t60: t * 0.9, att: 0.003 }); D.burst(b, { a: 0.7, t60: 0.5, att: 0.003, eq: [['lp', 300], ['hp', 40]], R }); D.burst(b, { a: 0.4, t60: 0.05, eq: [['bp', 1100, 0.6]], R }); D.soft(b, 1.8, 0.05); return D.room(b, { t60: 2.2, wet: 0.4, size: 2.4, tail: 0.6, lp: 2400, R }); };
    const riser = (d) => (v, rr, R) => [0, 1].map(() => { const b = D.buf(d); for (let i = 0; i < b.length; i++) b[i] = R() * 2 - 1; D.sweep(b, 'bp', (t) => 300 * pow(22, t / d), 1.6); D.sine(b, (t) => 130 * pow(4, t / d) * (1 + 0.004 * R.w()), (t) => 0.10 * t / d); for (let i = 0; i < b.length; i++) b[i] *= pow(i / b.length, 1.8); D.fade(b, 0, 0.004); return b; });
    const gongs = (f, t, o = {}) => (v, rr, R) => { const c = [0, 1].map(() => { const b = D.buf(t), m = []; for (let k = 0; k < 70; k++) { const r = pow(k / 70, 1.35), ff = f * (1 + r * 26) * R.r(0.98, 1.02); m.push([ff, 0.5 * R.r(0.3, 1) / (1 + r * 3), t * 1.1 / (1 + r * 3.4), R() * 6]); } D.modes(b, m); const s = b.slice(); for (let i = 0; i < b.length; i++) { const x = i / sr; b[i] = 0; } D.eq(s, 'lp', 700); D.add(b, s, 1); const h = D.buf(t); for (let i = 0; i < h.length; i++) h[i] = (R() * 2 - 1) * D.nz; D.eqs(h, [['bp', 2600, 0.45], ['hp', 700]]); for (let i = 0; i < h.length; i++) { const x = i / sr; h[i] *= 0.55 * (1 - exp(-x / (o.bloom || 0.22))) * exp(-x / (t * 0.28)); } const h2 = D.buf(t); D.modes(h2, m.map((q) => [q[0] * 1.7, q[1] * 0.7, q[2] * 0.7, q[3]])); D.eq(h2, 'hp', 900); for (let i = 0; i < h2.length; i++) h2[i] *= 1 - exp(-i / sr / (o.bloom || 0.22)); D.add(b, h, 0.35); D.add(b, h2, 0.6); D.thump(b, { a: 0.7, f1: f * 1.4, f0: f, tau: 0.05, t60: t * 0.5 }); D.fade(b, 0.002, t * 0.4); return b; }); return c; };
    const K = (id, kit, meta) => def(id, Object.assign({ kit, rel: 0.05 }, meta), null);
    const V2 = [0.55, 1];

    K('jazz', {
      k: { r: kick({ f1: 105, f0: 57, tau: 0.03, t: 0.42, ring: 1, click: 0.05, cf: 1500, slap: 0.22, sf: 420, eq: [['lp', 2600]] }), rr: 2, db: -2 },
      s: { r: (v, rr, R) => { const b = snare({ f: 205, tone: 0.7, tt: 0.16, wire: 0.55, wt: 0.16, top: 7500 })(v, rr, R); D.burst(b, { a: 0.35, t60: 0.07, att: 0.004, eq: [['bp', 3000, 0.5]], R }); return D.room(b, { t60: 0.35, wet: 0.12, size: 0.6, R }); }, rr: 3, vel: V2, db: -3 },
      g: { r: swish(0.10, 0.012, 2600, 3800), rr: 3, db: -10 },
      b: { r: swish(0.34, 0.12, 2300, 5200), rr: 3, db: -10 },
      x: { r: wood([[420, 0.5, 0.05], [1750, 0.9, 0.032], [2650, 0.4, 0.02]], { cf: 2600, click: 0.5 }), rr: 2, db: -5 },
      h: { r: hat({ t: 0.05, lo: 4200, hp: 6800 }), rr: 3, vel: V2, db: -10, choke: 'hat' },
      p: { r: hat({ t: 0.075, lo: 3100, hp: 4600, att: 0.003 }), rr: 2, db: -9, choke: 'hat' },
      o: { r: hat({ t: 0.4, lo: 3300, hp: 5200 }), rr: 2, db: -10, choke: 'hat' },
      r: { r: cym({ dur: 2.0, t: 1.5, lo: 380, hi: 9500, ton: 0.05, wash: 0.10, watt: 0.012, ping: [[2790, 0.32, 0.55], [3970, 0.24, 0.42], [5320, 0.18, 0.3], [1490, 0.10, 0.6]], stick: 0.75, sf: 4300, hp: 700 }), rr: 3, vel: V2, db: -9 },
      e: { r: cym({ dur: 1.8, t: 1.5, lo: 500, hi: 6500, ton: 0.05, wash: 0.05, ping: [[1130, 0.5, 0.9], [1710, 0.45, 0.8], [2610, 0.3, 0.6], [3400, 0.2, 0.4]], stick: 0.4, hp: 600 }), db: -9 },
      c: { r: cym({ dur: 2.6, t: 1.9, lo: 420, hi: 9000, ton: 0.10, wash: 0.42, stick: 0.3, hp: 400 }), rr: 2, db: -6 },
      t1: { r: tom(155, { t: 0.4 }), rr: 2, db: -3 }, t2: { r: tom(112, { t: 0.5 }), rr: 2, db: -3 }, t3: { r: tom(78, { t: 0.65 }), rr: 2, db: -2 },
      n: { r: snap(3), rr: 4, db: -4 }, n1: { r: snap(1), rr: 3, db: -5 },
    });
    const RM = { t60: 0.62, wet: 0.34, size: 1.15, damp: 0.25, hp: 90 };
    K('rock', {
      k: { r: kick({ f1: 190, f0: 54, tau: 0.018, t: 0.34, click: 0.6, cf: 3600, slap: 0.5, sf: 1100, sat: 1.5, eq: [['pk', 330, 0.9, -6], ['pk', 62, 1, 2]], room: { t60: 0.4, wet: 0.10, size: 0.9, lp: 1500 } }), rr: 2, db: 1 },
      s: { r: snare({ f: 192, tt: 0.15, wire: 0.95, wt: 0.22, sat: 1.4, room: RM }), rr: 3, vel: V2, db: 0 },
      g: { r: snare({ f: 210, tone: 0.4, wire: 0.4, wt: 0.09, top: 7000 }), rr: 2, db: -10 },
      x: { r: wood([[390, 0.6, 0.06], [1620, 1, 0.04], [2500, 0.5, 0.025]], { cf: 2600, click: 0.6 }), rr: 2, db: -5 },
      h: { r: hat({ t: 0.045, lo: 3700, hp: 6200 }), rr: 3, vel: V2, db: -9, choke: 'hat' }, p: { r: hat({ t: 0.07, lo: 3000, hp: 4800, att: 0.002 }), db: -9, choke: 'hat' },
      o: { r: hat({ t: 0.5, lo: 3000, hp: 5000 }), rr: 2, db: -8, choke: 'hat' },
      r: { r: cym({ dur: 1.9, t: 1.3, lo: 420, hi: 10000, ton: 0.06, wash: 0.15, ping: [[2980, 0.4, 0.5], [4310, 0.3, 0.4], [5900, 0.2, 0.25]], stick: 0.8, sf: 4600, hp: 600 }), rr: 2, db: -8 },
      e: { r: cym({ dur: 1.7, t: 1.3, lo: 500, hi: 7000, ton: 0.06, wash: 0.05, ping: [[980, 0.6, 0.8], [1540, 0.5, 0.7], [2380, 0.35, 0.5], [3650, 0.2, 0.3]], stick: 0.5, hp: 500 }), db: -7 },
      c: { r: cym({ dur: 2.8, t: 2.1, lo: 380, hi: 11000, ton: 0.10, wash: 0.75, stick: 0.5, hp: 350 }), rr: 2, db: -3 },
      z: { r: cym({ dur: 1.5, t: 0.9, lo: 500, hi: 9000, ton: 0.14, wash: 0.8, stick: 0.5, hp: 400 }), db: -4 },
      t1: { r: tom(168, { room: RM }), rr: 2, db: -1 }, t2: { r: tom(118, { t: 0.5, room: RM }), rr: 2, db: -1 }, t3: { r: tom(80, { t: 0.65, room: RM }), rr: 2, db: 0 },
      m: { r: shake(0.13, 0.012, 9000, { jingle: 1, grains: 16 }), rr: 2, db: -9 }, l: { r: clapper(1250, {}), rr: 2, db: -4 },
      w: { r: wood([[560, 0.9, 0.10], [845, 0.8, 0.09], [1690, 0.2, 0.04]], { cf: 2000, dur: 0.35 }), rr: 2, db: -5 },
    });
    K('trap', {
      k: { r: kick({ dur: 0.7, f1: 230, f0: 47, tau: 0.026, t: 0.55, click: 0.4, cf: 3000, slap: 0.3, sat: 2.0 }), db: 2 },
      s: { r: snare({ f: 215, tt: 0.10, wire: 0.9, wt: 0.17, sat: 1.7 }), rr: 2, vel: V2, db: 0 },
      l: { r: (v, rr, R) => { const c = clapper(1350, { t: 0.16 })(v, rr, R); return c; }, rr: 2, db: -1 },
      h: { r: hat({ t: 0.03, lo: 4600, hp: 7800 }), rr: 3, vel: V2, db: -9, choke: 'hat' }, o: { r: hat({ t: 0.32, lo: 4200, hp: 7000 }), db: -9, choke: 'hat' },
      r: { r: wood([[1690, 1, 0.03], [2520, 0.7, 0.022], [3900, 0.3, 0.01]], { cf: 4000 }), rr: 2, db: -5 },
      c: { r: cym({ dur: 2.4, t: 1.7, lo: 600, hi: 12000, ton: 0.06, wash: 0.8, hp: 600 }), db: -4 },
      t1: { r: (v, rr, R) => { const b = D.buf(0.6); D.thump(b, { f1: 330, f0: 150, tau: 0.05, t60: 0.4 }); return b; }, db: -2 }, t2: { r: (v, rr, R) => { const b = D.buf(0.7); D.thump(b, { f1: 230, f0: 100, tau: 0.06, t60: 0.5 }); return b; }, db: -1 },
      q: { r: (v, rr, R) => { const b = D.buf(0.28); D.thump(b, { f1: 1250, f0: 420, tau: 0.02, t60: 0.16 }); return b; }, db: -6 },
    });
    const taiko = (f, o) => (v, rr, R) => {
      const L = D.buf(o.dur), Rr = D.buf(o.dur), P = o.players;
      for (let k = 0; k < P; k++) { const b = D.buf(o.dur * 0.8), g = f * R.r(0.965, 1.035); D.thump(b, { a: 1, f1: g * 1.9, f0: g, tau: 0.035, t60: o.t }); D.modes(b, [[g * 1.63, 0.42, o.t * 0.55, 1], [g * 2.21, 0.28, o.t * 0.4], [g * 2.94, 0.16, o.t * 0.28], [g * 4.1, 0.08, 0.12]]); D.burst(b, { a: 0.75 * (0.3 + 0.7 * v), t60: 0.022, eq: [['bp', 1500, 0.6]], R }); D.burst(b, { a: 0.55, t60: 0.10, eq: [['bp', f * 4.5, 0.6]], R }); D.soft(b, 1.4, 0.05); const p = P === 1 ? 0.5 : k / (P - 1), at = k ? R.r(0.002, 0.016) : 0; D.add(L, b, 1 - 0.55 * p, at); D.add(Rr, b, 0.45 + 0.55 * p, at); }
      const l = D.room(L, { t60: 1.1, wet: 0.2, size: 1.8, lp: 3000, tail: 0.4, R }), r = D.room(Rr, { t60: 1.1, wet: 0.2, size: 1.75, lp: 3000, tail: 0.4, R }); const A = l[0], B = r[1]; D.add(A, r[0], 0.0); return [A, B];
    };
    K('orch', {
      D: { r: taiko(52, { dur: 1.3, t: 0.85, players: 4 }), rr: 2, vel: V2, db: 3 }, d: { r: taiko(82, { dur: 0.9, t: 0.5, players: 3 }), rr: 3, vel: V2, db: 0 }, i: { r: taiko(135, { dur: 0.6, t: 0.3, players: 3 }), rr: 3, vel: V2, db: -3 },
      f: { r: wood([[510, 0.9, 0.07], [1120, 0.8, 0.05], [2350, 0.5, 0.03]], { cf: 2600, click: 0.8, dur: 0.3 }), rr: 3, db: -5 },
      b: { r: (v, rr, R) => { const c = D.stereoModes(2.6, [[38, 1, 2.2], [61, 0.5, 1.5], [83, 0.3, 1.1], [112, 0.2, 0.8], [150, 0.12, 0.5]], R, 0.3); for (const b of c) { D.burst(b, { a: 0.8, t60: 0.12, att: 0.003, eq: [['lp', 380]], R }); D.fade(b, 0, 0.7); } return c; }, db: 2 },
      s: { r: (v, rr, R) => { const L = D.buf(0.6), Rr = D.buf(0.6); for (let k = 0; k < 3; k++) { const b = snare({ f: 220 * R.r(0.97, 1.03), tt: 0.12, wire: 1, wt: 0.17 })(v, rr, R), at = k ? R.r(0.002, 0.012) : 0; D.add(L, b, 1 - k * 0.25, at); D.add(Rr, b, 0.5 + k * 0.25, at); } return [D.room(L, { t60: 0.9, wet: 0.2, R })[0], D.room(Rr, { t60: 0.9, wet: 0.2, R })[1]]; }, rr: 3, vel: V2, db: -3 },
      a: { r: (v, rr, R) => { const c = D.stereoModes(1.7, [[1180, 0.6, 1.1], [2430, 0.8, 0.9], [3270, 0.6, 0.7], [4410, 0.5, 0.5], [6150, 0.35, 0.3], [790, 0.3, 0.5]].map((m) => [m[0] * (1 + 0.01 * R.w()), m[1], m[2], R()]), R, 0.4); for (const b of c) { D.burst(b, { a: 0.8, t60: 0.012, eq: [['hp', 2500]], R }); D.fade(b, 0, 0.5); } return c; }, rr: 2, db: -6 },
      G: { r: gongs(62, 5.0), db: 1 }, y: { r: revCym(2.2), db: -3 }, v: { r: riser(3.6), db: -5 }, B: { r: boom(36, 2.4), db: 4 },
      c: { r: cym({ dur: 3.2, t: 2.5, lo: 340, hi: 10000, ton: 0.12, wash: 0.75, watt: 0.008, stick: 0.2, hp: 300 }), rr: 2, db: -2 },
      w: { r: (v, rr, R) => { const b = D.buf(0.3); D.burst(b, { a: 1, t60: 0.018, eq: [['bp', 1900, 0.6]], R }); D.burst(b, { a: 0.7, t60: 0.02, at: 0.004, eq: [['bp', 3600, 0.7]], R }); return D.room(b, { t60: 0.9, wet: 0.35, R }); }, db: -3 },
      e: { r: (v, rr, R) => { const c = D.stereoModes(2.2, [[4030, 0.5, 2], [5480, 0.4, 1.7], [6890, 0.4, 1.5], [9200, 0.25, 1.1], [2760, 0.08, 1]], R, 0.4); return c; }, db: -11 },
      m: { r: shake(0.15, 0.012, 9000, { jingle: 1, grains: 20 }), rr: 2, db: -9 }, j: { r: shake(0.26, 0.02, 9000, { jingle: 1, grains: 34 }), rr: 2, db: -10 }, h: { r: shake(0.09, 0.02, 7200), rr: 3, db: -12 },
      k: { r: kick({ f1: 170, f0: 48, tau: 0.024, t: 0.45, click: 0.5, slap: 0.4, sat: 1.6, room: { t60: 0.8, wet: 0.16, lp: 1800 } }), db: 2 },
      l: { r: clapper(1150, { hands: 7, gap: 0.006, t: 0.14 }), rr: 2, db: -4 }, r: { r: (v, rr, R) => { const b = D.buf(0.9); for (let k = 0; k < 9; k++) D.burst(b, { a: 0.4 + 0.08 * k, t60: 0.02, at: 0.02 + 0.09 * (1 - pow(0.86, k)) * 6 * 0.7, eq: [['bp', 1100 + 60 * k, 2.5]], R }); return b; }, db: -8 },
      t1: { r: tom(150, { t: 0.45, room: { t60: 1, wet: 0.25, size: 1.6 } }), db: -1 }, t2: { r: tom(105, { t: 0.55, room: { t60: 1, wet: 0.25, size: 1.6 } }), db: 0 }, t3: { r: tom(72, { t: 0.75, dur: 1, room: { t60: 1, wet: 0.25, size: 1.6 } }), db: 1 },
    });
    /* things found within arm's reach of a desk */
    const desk = [[172, 0.55, 0.07], [243, 0.5, 0.06], [391, 0.35, 0.045], [634, 0.22, 0.03]];
    const pencil = (hi, th) => (v, rr, R) => { const b = wood([...desk.map((m) => [m[0] * 1.3, m[1] * 0.45, m[2]]), [2080 * hi, 0.75, 0.024], [3420 * hi, 0.55, 0.018], [5280 * hi, 0.3, 0.012], [1130 * hi, 0.3, 0.02]], { cf: 4200, click: 0.45, th })(v, rr, R); return D.room(b, { t60: 0.22, wet: 0.10, size: 0.45, R }); };
    K('school', {
      p: { r: pencil(1, 0.1), rr: 4, vel: V2, db: -6 }, q: { r: pencil(1.22, 0.02), rr: 3, vel: V2, db: -8 },
      k: { r: (v, rr, R) => { const b = wood([[92, 0.9, 0.12], [148, 0.7, 0.09], [236, 0.5, 0.07], [402, 0.25, 0.05]], { cf: 700, click: 0.45, ct: 0.012, th: 0.6, dur: 0.35 })(v, rr, R); return D.room(b, { t60: 0.3, wet: 0.12, size: 0.6, R }); }, rr: 3, vel: V2, db: -1 },
      t: { r: wood([...desk, [980, 0.3, 0.025]], { cf: 1500, click: 0.5, th: 0.35 }), rr: 3, db: -3 },
      r: { r: (v, rr, R) => { const b = D.buf(0.9), f0 = R.r(82, 98); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / sr, f = f0 * (1 + 1.5 * t); p += f / sr; const x = p % 1, a = exp(-t / 0.26); b[i] = a * (sin(TAU * p) * 0.8 + 0.9 * exp(-x * (5 + 9 * (1 - a))) - 0.25 + 0.3 * a * (R() * 2 - 1) * exp(-x * 30)); } D.body(b, desk, 0.5); D.eqs(b, [['hp', 90], ['pk', 1300, 0.8, 5], ['lp', 5200]]); D.burst(b, { a: 0.9, t60: 0.012, eq: [['bp', 2600, 0.8]], R }); return D.room(b, { t60: 0.25, wet: 0.1, size: 0.5, tail: 0.1, R }); }, rr: 3, db: -3 },
      L: { r: (v, rr, R) => { const b = D.buf(1.1), m = []; for (let k = 0; k < 46; k++) { const f = 105 * pow(32, k / 46) * R.r(0.96, 1.04); m.push([f, 0.34 * R.r(0.4, 1) / (1 + f / 900), 0.55 * pow(300 / (300 + f), 0.4) + 0.05, R() * 6]); } D.modes(b, m); D.thump(b, { a: 0.9, f1: 140, f0: 68, tau: 0.02, t60: 0.2 }); D.burst(b, { a: 1, t60: 0.045, eq: [['bp', 1400, 0.5]], R }); for (const t of [0.052, 0.088, 0.12]) { D.burst(b, { a: 0.4 * R.r(0.5, 1), t60: 0.012, at: t, eq: [['bp', 3100, 1]], R }); D.modes(b, [[1830 * R.r(0.9, 1.1), 0.14, 0.08, 0, t]]); } D.soft(b, 1.3); return D.room(b, { t60: 1.2, wet: 0.26, size: 1.7, damp: 0.3, R }); }, rr: 2, db: 0 },
      c: { r: (v, rr, R) => { const b = D.buf(0.32); D.modes(b, [[1350, 0.6, 0.02], [2900, 0.6, 0.012], [260, 0.4, 0.05]]); D.burst(b, { a: 0.7, t60: 0.006, eq: [['hp', 2500]], R }); const s = D.buf(0.24); for (let i = 0; i < s.length; i++) s[i] = (R() * 2 - 1) * (0.45 + 0.55 * (sin(TAU * 118 * i / sr + 2 * sin(i / 900)) > 0 ? 1 : 0)); D.eqs(s, [['bp', 4300, 0.9], ['hp', 1800]]); D.shape(s, [[0, 0], [0.03, 1], [0.15, 0.6], [0.24, 0]]); D.add(b, s, 0.55, 0.012); return b; }, rr: 3, db: -9 },
      y: { r: (v, rr, R) => { const b = D.buf(0.2); D.modes(b, [[1240, 0.5, 0.03], [2210, 0.6, 0.022], [3870, 0.5, 0.014], [310, 0.5, 0.04]]); D.burst(b, { a: 0.8, t60: 0.006, eq: [['bp', 3000, 0.7]], R }); D.burst(b, { a: 0.35, t60: 0.007, at: R.r(0.034, 0.048), eq: [['bp', 2100, 0.8]], R }); D.modes(b, [[1700, 0.2, 0.02, 0, 0.04]]); return b; }, rr: 4, vel: V2, db: -7 },
      z: { r: (v, rr, R) => { const c = D.stereoModes(1.3, [[2093, 0.8, 1.1], [5760, 0.3, 0.6], [4186, 0.12, 0.7], [11300, 0.1, 0.2]], R, 0.3); for (const b of c) D.burst(b, { a: 0.3, t60: 0.006, eq: [['hp', 4000]], R }); return c; }, db: -10 },
      s: { r: (v, rr, R) => { const b = D.buf(0.35); D.burst(b, { a: 0.8, t60: 0.018, eq: [['bp', 1500, 0.7]], R }); D.thump(b, { a: 0.8, f1: 240, f0: 120, tau: 0.02, t60: 0.09, at: 0.055 }); D.burst(b, { a: 1, t60: 0.02, at: 0.055, eq: [['bp', 2300, 0.7]], R }); D.modes(b, [[980, 0.3, 0.09, 0, 0.055], [1730, 0.3, 0.07, 0, 0.056], [3200, 0.18, 0.05, 0, 0.056]]); D.burst(b, { a: 0.3, t60: 0.02, at: 0.15, eq: [['bp', 1900, 0.9]], R }); return b; }, rr: 2, db: -4 },
      b: { r: (v, rr, R) => { const b = D.buf(0.5), d = R.r(0.97, 1.03); D.thump(b, { a: 1, f1: 165 * d, f0: 78 * d, tau: 0.022, t60: 0.16 }); D.modes(b, [[640 * d, 0.35, 0.16], [905 * d, 0.22, 0.12], [1290 * d, 0.1, 0.08]]); D.burst(b, { a: 0.45, t60: 0.014, eq: [['bp', 1100, 0.7]], R }); return D.room(b, { t60: 1.3, wet: 0.24, size: 2, R }); }, rr: 3, db: 0 },
      w: { r: (v, rr, R) => { const b = D.buf(0.55); const f = 2350; let p = 0, q = 0; for (let i = 0; i < b.length; i++) { const t = i / sr, tr = sin(TAU * 38 * t), fr = f * (1 + 0.03 * tr) * (1 - 0.08 * exp(-t / 0.01)); p += TAU * fr / sr; q += TAU * fr * 1.33 / sr; b[i] = (sin(p) + 0.3 * sin(q) + 0.14 * sin(2 * p)) * (0.62 + 0.38 * tr); } D.burst(b, { a: 0.5, t60: 1, hold: 0.4, dur: 0.5, eq: [['bp', 2700, 1]], R }); D.shape(b, [[0, 0], [0.012, 1], [0.42, 0.9], [0.55, 0]]); return D.room(b, { t60: 1.4, wet: 0.18, size: 2, R }); }, rr: 2, db: -9 },
      B: { r: (v, rr, R) => { const b = D.buf(2.2); for (let k = 0; k < 20; k++) { const at = k * 0.066 * R.r(0.985, 1.015); D.modes(b, [[1244, 0.4, 0.9, 0, at], [2380, 0.45, 0.5, 0, at], [3310, 0.35, 0.35, 0, at], [4790, 0.2, 0.2, 0, at], [622, 0.12, 0.6, 0, at]]); D.burst(b, { a: 0.3, t60: 0.006, at, eq: [['bp', 3800, 0.8]], R }); } D.fade(b, 0, 0.8); return D.room(b, { t60: 1.3, wet: 0.25, size: 1.8, R }); }, db: -6 },
      n: { r: snap(2), rr: 3, db: -4 }, f: { r: swish(0.16, 0.03, 2200, 4200), rr: 3, db: -12 }, m: { r: shake(0.1, 0.016, 6400), rr: 3, db: -12 },
      e: { r: (v, rr, R) => { const b = D.buf(0.34); for (let k = 0; k < 4; k++) D.modes(b, [[R.r(900, 1500), 0.3 * pow(0.6, k), 0.03, 0, 0.06 * k * (1 - 0.1 * k)], [R.r(3200, 4600), 0.2 * pow(0.6, k), 0.02, 0, 0.06 * k * (1 - 0.1 * k)]]); return b; }, rr: 3, db: -8 },
    });
    /* small percussion for colour */
    K('perc', {
      s: { r: shake(0.10, 0.02, 6800), rr: 4, vel: V2, db: -12 }, m: { r: shake(0.13, 0.01, 9000, { jingle: 1, grains: 16 }), rr: 3, vel: V2, db: -10 }, j: { r: shake(0.3, 0.02, 9000, { jingle: 1, grains: 36 }), rr: 2, db: -10 },
      w: { r: wood([[880, 1, 0.045], [1750, 0.35, 0.03], [2640, 0.2, 0.02]], { cf: 2600 }), rr: 2, db: -5 }, v: { r: wood([[660, 1, 0.055], [1320, 0.35, 0.03], [2110, 0.2, 0.02]], { cf: 2200 }), rr: 2, db: -5 }, x: { r: wood([[2500, 1, 0.06], [5100, 0.2, 0.02]], { cf: 5000, click: 0.15 }), rr: 2, db: -9 },
      b: { r: wood([[562, 0.9, 0.12], [848, 0.8, 0.10], [1690, 0.25, 0.05], [2530, 0.15, 0.04]], { cf: 2000, dur: 0.4 }), rr: 2, db: -5 },
      q1: { r: (v, rr, R) => { const b = D.buf(0.5); D.thump(b, { f1: 365, f0: 305 * (1 + 0.01 * R.w()), tau: 0.012, t60: 0.16 }); D.modes(b, [[610, 0.2, 0.08], [930, 0.12, 0.05]]); D.burst(b, { a: 0.5 * v, t60: 0.012, eq: [['bp', 1800, 0.7]], R }); return b; }, rr: 3, vel: V2, db: -4 },
      q2: { r: (v, rr, R) => { const b = D.buf(0.6); D.thump(b, { f1: 235, f0: 192 * (1 + 0.01 * R.w()), tau: 0.014, t60: 0.26 }); D.modes(b, [[402, 0.2, 0.12], [640, 0.1, 0.08]]); D.burst(b, { a: 0.4 * v, t60: 0.014, eq: [['bp', 1300, 0.7]], R }); return b; }, rr: 3, vel: V2, db: -3 },
      q3: { r: (v, rr, R) => { const b = D.buf(0.3); D.modes(b, [[330, 0.4, 0.05], [870, 0.35, 0.04], [1530, 0.4, 0.03]]); D.burst(b, { a: 0.9, t60: 0.028, eq: [['bp', 1700, 0.7]], R }); return b; }, rr: 2, db: -4 },
      g: { r: (v, rr, R) => { const b = D.buf(0.36); for (let k = 0; k < 15; k++) D.burst(b, { a: 0.35 + 0.03 * k, t60: 0.006, at: k * 0.017, eq: [['bp', 3300, 1.4]], R }); return b; }, rr: 2, db: -11 },
      e: { r: (v, rr, R) => D.stereoModes(1.8, [[4030, 0.5, 1.7], [5480, 0.4, 1.4], [6890, 0.4, 1.2], [9200, 0.25, 0.9]], R, 0.4), db: -12 }, y: { r: revCym(1.8), db: -5 }, v2: { r: riser(3.2), db: -6 }, B: { r: boom(40, 2), db: 2 },
      l: { r: clapper(1250, {}), rr: 3, db: -4 }, G: { r: gongs(88, 3.4, { bloom: 0.12 }), db: -2 },
    });
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

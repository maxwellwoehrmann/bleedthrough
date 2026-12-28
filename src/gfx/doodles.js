/* TIC TAC GO: BT.Doodles, what a bored kid with a leaking pen does to a portrait.

   Every big hit leaves one drawing on the opponent's face, in the player's blue: glasses, a moustache, a tooth, horns, pox, an X.
   They stay for the whole notebook, on the student and then on the boss.

     Doodles.list                the drawings, [{k, seed}], oldest first. Plain data: point it at run.doodles and it is saved with the run
     Doodles.add(seed?, wait?)   the next one (at most six), drawn on from now on in 0.18 s, after `wait` seconds. Returns it, or null when the face is full.
                                 Two in one hit: call it twice, the second waits for the first
     Doodles.draw(g, t, face)    every character calls this at the end of the head's own transform, so the ink moves with the head
     Doodles.clear()             a new face

   face, in the units of that transform:
     eyes   [[x, y, r], [x, y, r]]  r is the radius of the eye itself; the lens is drawn 1.4 times as wide. One entry for a profile
     mouth  [x, y, w]               middle of the upper lip, half the width of the mouth. The moustache sits just above it
     chin   [x, y]                  tip of the chin
     brow   [x, y, w]               middle of the forehead (that is where the X goes), half the forehead's width
     top    [x, y, w, h]            optional: where a hat would sit, half its width, and how much room there is above it. Default: one brow width above the brow
     k      optional: how fat the pen is. 1 suits eyes that are 78 units apart, and that is how the default is found
     only   optional: ['glasses', ...] when a hat or a wall comes between two of them: call draw twice, once for each side.
                                    The second call gets one eye, so that nobody takes it for the face
     echo   optional: true when this is the same face once more, in a mirror or a magnifying glass, or only its hat. For whoever listens in on draw(), and so is away: the mouth is behind something. 'twin': the other one of two, who is somebody of her own
     own    optional: {glasses: [group, ...], ...}. A drawing that suits this one character better than the standard. Keep it in a constant

   A drawing is a list of groups {on, s, drip}. `on` says what the numbers are measured from: 'l' 'r' the eyes, 'eyes' between them,
   'nose' from lens to lens, 'mouth' 'chin' 'brow' 'top', or 'face' for the head's own units. `s` are strokes in the brush language "x,y,width ...",
   width 1 is an ordinary line. One single point is a dot. A leading "=" closes the shape over bare paper, "#" fills it with ink.
   `drip`: [[stroke, 0..1 along it, length], ...]. They run down whatever way the head is held. `spin: 'x'` or 'turn' keeps the group moving. */
(function (BT) {
  'use strict';
  const { TAU, clamp, noise1, sample, pts } = BT.Ink, { hash } = BT.Figure;
  const BLUE = '#1729b4', WET = '#4f68f2', BARE = '#f7f1e3', DRAW = 0.18, ORDER = ['glasses', 'moustache', 'tooth', 'horns', 'pox', 'cross'];

  const mirror = (s) => s.replace(/(^[=#]?|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');
  const both = (...s) => s.flatMap((q) => [q, mirror(q)]);
  /* a ring the way a hand closes one: it starts over and misses */
  const ring = (r, a0, w = 1, sq = 1, miss = 0.1) => { const o = []; for (let i = 0; i <= 9; i++) { const a = a0 + i / 9 * (TAU + 0.5), q = r * (1 + miss * (i / 9 - 0.5)); o.push(`${(Math.cos(a) * q).toFixed(3)},${(Math.sin(a) * q * sq).toFixed(3)},${(w * (0.85 + 0.3 * Math.sin(i * 1.3))).toFixed(2)}`); } return o.join(' '); };

  /* the standard set. More than one of a kind: the seed picks */
  const SET = {
    glasses: [
      [{ on: 'l', s: [ring(1.45, -2, 1.05), '-1.4,-.35,1 -2,-.6,1.1 -2.5,-.85,.6'], drip: [[0, 0.42, 26]] }, { on: 'r', s: [ring(1.5, -1.2, 1.1), '1.42,-.4,1 2,-.62,1.1 2.4,-.8,.6'], drip: [[0, 0.3, 15]] }, { on: 'nose', s: ['-.05,.02,1 .5,-.42,1.2 1.05,.02,1'] }],
      [{ on: 'l', s: ['-1.5,-1.2,1.1! 0,-1.34,1.3 1.42,-1.2,1.1! 1.36,1.12,1! 0,1.24,1.1 -1.44,1.1,1! -1.56,-1.34,.8', '-1.5,-.8,1 -2.2,-.95,1.2 -2.6,-1.1,.6'], drip: [[0, 0.66, 24]] }, { on: 'r', s: ['1.5,-1.2,1.1! 0,-1.3,1.3 -1.42,-1.16,1.1! -1.36,1.16,1! 0,1.2,1.1 1.44,1.08,1! 1.54,-1.36,.8', '1.5,-.8,1 2.2,-.95,1.2 2.5,-1.08,.6'], drip: [[0, 0.5, 16]] },
        { on: 'nose', s: ['=-.2,-.5,.8! 1.2,-.55,.8! 1.2,.45,.8! -.2,.5,.8! -.22,-.5,.8!', '.12,-.44,.7 .3,.42,.7', '.5,-.5,.7 .66,.42,.7', '.86,-.5,.7 .98,.4,.7'] }],
      [{ on: 'l', s: ['0,-.85,1! -.62,-1.62,1.1 -1.62,-1.16,1.3 -1.36,.06,1.1 0,1.66,.9! 1.36,.1,1.2 1.6,-1.1,1.2 .66,-1.6,1 -.04,-.74,.8!', '-1.5,-.5,1 -2.2,-.8,1.1 -2.6,-1,.6'], drip: [[0, 0.5, 30]] }, { on: 'r', s: ['0,-.85,1! -.62,-1.62,1.1 -1.62,-1.16,1.3 -1.36,.06,1.1 0,1.66,.9! 1.36,.1,1.2 1.6,-1.1,1.2 .66,-1.6,1 -.04,-.74,.8!', '1.5,-.5,1 2.2,-.8,1.1 2.5,-.96,.6'], drip: [[0, 0.5, 20]] }, { on: 'nose', s: ['-.05,0,1 .5,-.3,1.2 1.05,0,1'] }],
    ],
    moustache: [
      [{ on: 'mouth', s: ['.02,-.24,1.4 .3,-.44,2.8 .68,-.22,2.9 1.06,-.1,2 1.4,-.3,1.4 1.42,-.68,1.1 1.12,-.76,1 1.06,-.5,.9 1.24,-.46,.6', '-.02,-.24,1.4 -.32,-.42,2.9 -.7,-.2,2.8 -1.08,-.08,2 -1.42,-.3,1.4 -1.4,-.7,1.1 -1.1,-.74,1 -1.06,-.48,.9 -1.24,-.46,.6'], drip: [[0, 0.33, 22], [1, 0.3, 12]] }],
      [{ on: 'mouth', s: ['.04,-.26,1.6 .42,-.38,2.1 .86,-.2,1.5 1.3,-.5,1.2 1.6,-1.15,1 1.42,-1.5,.9 1.2,-1.3,.7', '-.04,-.26,1.6 -.44,-.36,2.1 -.88,-.18,1.5 -1.32,-.5,1.2 -1.62,-1.12,1 -1.44,-1.48,.9 -1.22,-1.3,.7'], drip: [[1, 0.25, 20]] }, { on: 'chin', s: ['-.5,-.5,1.1 -.3,.5,1.2 .02,1.5,.5', '.46,-.52,1.1 .3,.4,1.2 .04,1.4,.5', '0,-.6,1.2 .04,.4,1.4 .02,1.6,.6'] }],
      [{ on: 'mouth', s: ['#-.2,-.56,1! .2,-.58,1! .03,-.3,1! -.2,-.56,1!', '0,-.4,.9 .02,-.08,1', '.5,-.34,.8 1.1,-.6,1 1.8,-.72,.4', '.54,-.2,.8 1.2,-.24,1 1.9,-.18,.4', '.5,-.06,.8 1.1,.1,1 1.7,.34,.4', '-.5,-.34,.8 -1.1,-.58,1 -1.8,-.74,.4', '-.54,-.2,.8 -1.2,-.22,1 -1.9,-.2,.4', '-.5,-.06,.8 -1.1,.12,1 -1.7,.3,.4'], drip: [[0, 0.5, 14]] }],
    ],
    tooth: [
      [{ on: 'mouth', s: ['=-.56,.02,.9! -.58,.62,.9! -.02,.66,.9! -.02,.02,.9! -.58,.02,.7!', '#.06,.02,1! .08,.62,1! .5,.58,1! .48,0,1! .06,.02,1!'], drip: [[1, 0.42, 20]] }],
      [{ on: 'mouth', s: ['=-.62,.02,.9! -.44,.72,.8! -.2,.04,.9! -.64,.02,.6!', '=.62,.02,.9! .42,.76,.8! .2,.04,.9! .64,.02,.6!'], drip: [[0, 0.36, 12], [1, 0.36, 22]] }],
      [{ on: 'mouth', s: ['=-.42,.06,1! -.44,.7,1.1 -.02,1.06,1.2 .42,.68,1.1 .4,.06,1! -.44,.05,.8!', '0,.14,.6 .02,.62,.9'], drip: [[0, 0.44, 24]] }],
    ],
    horns: [
      [{ on: 'top', s: both('=.3,.1,1! .6,-.1,1 .8,-.46,1 .7,-1.1,.8! 1.24,-.66,1 1.26,-.08,1 .98,.34,1! .28,.12,.8!', '.66,-.12,1 1.14,.06,.9', '.84,-.46,.9 1.2,-.34,.8'), drip: [[0, 0.85, 26], [1, 0.95, 14]] }],
      [{ on: 'top', s: ['=-.92,.2,1! -.8,-.42,1.1 0,-.74,1.2 .8,-.42,1.1 .92,.2,1! 0,.36,1 -.94,.2,1!', '-.36,.3,.7 -.42,-.2,.8 0,-.74,.7', '.36,.3,.7 .42,-.2,.8 0,-.74,.7', '0,-.74,1 0,-1,1.1'], drip: [[0, 0.8, 22]] }, { on: 'top', at: [0, -1.02], spin: 'x', s: ['#0,0,.9 .42,-.2,.9 .86,-.06,.9 .5,.12,.9 0,0,.9', '#0,0,.9 -.42,.16,.9 -.86,.04,.9 -.5,-.14,.9 0,0,.9', '0,0,2'] }],
      [{ on: 'top', s: ['=.2,.14,1! .16,-.6,1.1 .34,-1.2,1 .66,-1.12,1 .74,-.5,1.1 .62,.16,1!', '.4,-.02,.8 .4,-.5,1.3 .46,-.9,.6', '=-.2,.14,1! -.2,-.5,1.1 -.34,-1.12,1! -.96,-.98,1 -1.06,-.72,1 -.68,-.64,1! -.62,-.3,1 -.62,.16,1!', '-.42,-.02,.8 -.42,-.4,1.3 -.46,-.7,.6'], drip: [[0, 0.98, 20]] }],
    ],
    pox: [
      [{ on: 'eyes', s: ['-1.36,.92,1.9', '-.98,1.3,1.5', '-1.6,1.4,1.3', '-.66,.98,1.2', '1.3,.98,1.8', '.92,1.3,1.4', '1.62,1.36,1.6', '.62,1.02,1.2', '1.24,1.66,1.2', '-1.24,1.76,1.5', '-.3,-1.1,1.2', '1.2,-1.02,1.3'], drip: [[0, 0, 14], [6, 0, 20]] }],
      [{ on: 'eyes', s: ['.7,.7,.7 1.14,1.14,1.1 1.62,1.86,.6', '.62,1.06,.8 1,.72,.9', '.86,1.38,.8 1.28,.98,.9', '1.14,1.72,.8 1.54,1.36,.8', '-1.4,1,1.5', '-1.04,1.36,1.2', '-1.6,1.5,1.2'], drip: [[0, 0.98, 18]] }],
      [{ on: 'eyes', s: ['-1.1,1.2,.8 -.98,1.02,.9 -1.24,.96,.9 -1.4,1.24,1 -1.14,1.5,1 -.76,1.32,1 -.8,.9,.8 -1.14,.66,.6', '1.1,1.2,.8 .98,1.02,.9 1.24,.96,.9 1.4,1.24,1 1.14,1.5,1 .76,1.32,1 .8,.9,.8 1.14,.66,.6'], drip: [[0, 0.55, 14]] }],
    ],
    cross: [
      [{ on: 'brow', s: ['-.32,-.34,1.6 0,0,2.1 .34,.32,1.4', '.36,-.32,1.5 .02,.02,2 -.34,.36,1.6'], drip: [[0, 0.97, 20], [1, 0.97, 32]] }],
      [{ on: 'brow', s: ['-.3,-.36,1.8 .02,0,2.1 .3,.36,1.5', '.32,-.36,1.4 0,.02,2 -.36,.3,1.8'], drip: [[1, 0.96, 26], [0, 0.96, 14]] }],
    ],
  };

  // ------------------------------------------------------------------ strokes
  /* a stroke once, as points: x y width ..., in the numbers it was written in. Every character repeats the same few strings for ever */
  const SEEN = new Map();
  function points(str) {
    let e = SEEN.get(str); if (e) return e;
    const how = str[0] === '=' ? 1 : str[0] === '#' ? 2 : 0, p = pts(how ? str.slice(1) : str), R = Math.max(...p.map((q) => Math.max(Math.abs(q.x), Math.abs(q.y))), 0.4), q = p.length > 1 ? sample(p, false, 0.13 * Math.min(R, 1.5) + (R > 8 ? 4 : 0)) : [[p[0].x, p[0].y, p[0].w]];
    let L = 0; for (let i = 1; i < q.length; i++) L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
    e = { n: q.length, q: Float32Array.from(q.flat()), how, len: Math.max(L, R * 0.3) }; SEEN.set(str, e); return e;
  }
  const SHIVER = []; for (let b = 0; b < 3; b++) { SHIVER.push(new Float32Array(256)); for (let i = 0; i < 256; i++) SHIVER[b][i] = noise1(i * 0.42, 811 + b * 37); }

  /* where a group's numbers live: origin, x axis, y axis */
  function frame(on, f, k) {
    const e = f.eyes, a = e[0], b = e[1] || a;
    const far = e[1] ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 1e3, ra = Math.min(a[2], far * 0.33), rb = Math.min(b[2], far * 0.33);      // two lenses never overlap, however close the eyes are
    if (on === 'l') return [a[0], a[1], ra, 0, 0, ra];
    if (on === 'r') return e[1] ? [b[0], b[1], rb, 0, 0, rb] : null;
    if (on === 'eyes') { const dx = e[1] ? (b[0] - a[0]) / 2 : 39 * k, dy = e[1] ? (b[1] - a[1]) / 2 : 0; return [e[1] ? (a[0] + b[0]) / 2 : a[0], (a[1] + b[1]) / 2, dx, dy, -dy, dx]; }
    if (on === 'nose') { if (!e[1]) return null; const dx = b[0] - a[0], dy = b[1] - a[1], d = far || 1, u = 1.42 * ra / d, v = 1.42 * rb / d, w = Math.max(0.06, 1 - u - v); return [a[0] + dx * u, a[1] + dy * u, dx * w, dy * w, -dy / d * 30 * k, dx / d * 30 * k]; }
    if (on === 'mouth') return [f.mouth[0], f.mouth[1], f.mouth[2], 0, 0, f.mouth[2]];
    if (on === 'chin') return [f.chin[0], f.chin[1], 22 * k, 0, 0, 22 * k];
    if (on === 'brow') return [f.brow[0], f.brow[1], f.brow[2], 0, 0, f.brow[2]];
    if (on === 'top') { const q = f.top || [f.brow[0], f.brow[1] - f.brow[2], f.brow[2]]; return [q[0], q[1], q[2], 0, 0, q[3] || q[2]]; }
    return [0, 0, 1, 0, 0, 1];
  }

  /* everything one frame draws is worked out first and then filled in three goes: bare paper round it, ink, the wet shine. A line that
     crosses another one runs into it, as ink does */
  let S = [], n = 0;
  const slot = (m) => { let s = S[n]; if (!s) s = S[n] = { p: new Float32Array(256), m: 0, how: 0 }; if (s.p.length < m * 5) s.p = new Float32Array(m * 5 + 64); n++; s.m = m; return s; };
  function outline(g, s, pad, cut) {
    const p = s.p, m = s.m; if (!m) return;
    if (m === 1) { g.moveTo(p[0] + p[2] + pad, p[1]); g.arc(p[0], p[1], Math.max(0.1, p[2] + pad), 0, TAU); return; }
    let i = 0, r = p[2] + pad; g.moveTo(p[0] + p[3] * r, p[1] + p[4] * r);
    for (; i < m; i++) { const j = i * 5; r = p[j + 2] + pad; g.lineTo(p[j] + p[j + 3] * r, p[j + 1] + p[j + 4] * r); }
    for (i = m - 1; i >= 0; i--) { const j = i * 5; r = p[j + 2] + pad; g.lineTo(p[j] - p[j + 3] * r, p[j + 1] - p[j + 4] * r); }
    g.closePath(); if (cut) return;
    for (const j of [0, (m - 1) * 5]) { r = Math.max(0.1, p[j + 2] + pad); g.moveTo(p[j] + r, p[j + 1]); g.arc(p[j], p[j + 1], r, 0, TAU); }
  }

  const BORN = new WeakMap();                                          // when an added one touched the skin. Not in the list: that is saved


  function put(g, t, face, k, down, d, b) {
    const own = face.own && face.own[d.k], set = SET[d.k]; if ((!own && !set) || (face.only && !face.only.includes(d.k))) return;
    const groups = own ? (Array.isArray(own[0]) ? own[(d.seed >>> 0) % own.length] : own) : set[(d.seed >>> 0) % set.length];
    let age = 9; if (BORN.has(d)) { const q = BORN.get(d); if (q.t === null) q.t = t + q.wait; age = t - q.t; if (age < 0 && age > -2) return; if (age < 0) age = 9; if (age > 8) BORN.delete(d); }
    let total = 0; for (const o of groups) for (const s of o.s) total += points(s).len; let ink = age >= DRAW ? 1e9 : total * age / DRAW;      // how far the pen has come
    groups.forEach((o, gi) => {
      const F = frame(o.on, face, k); if (!F) return; let [x0, y0, ax, ay, bx, by] = F;
      if (o.at) { x0 += ax * o.at[0] + bx * o.at[1]; y0 += ay * o.at[0] + by * o.at[1]; }
      if (o.spin === 'x') { const c = Math.cos(t * 9 + d.seed); ax *= c; ay *= c; } else if (o.spin) { const c = Math.cos(t * 0.9), z = Math.sin(t * 0.9), p = ax, q = ay; ax = p * c + bx * z; ay = q * c + by * z; bx = bx * c - p * z; by = by * c - q * z; }
      const Z = SHIVER[b], base = n;
      o.s.forEach((str, si) => {
        const e = points(str), s = slot(e.n), p = s.p, q = e.q, off = (d.seed * 13 + gi * 71 + si * 29) & 255, cut = ink < e.len ? Math.max(0, Math.ceil(e.n * ink / e.len)) : e.n; ink -= e.len; s.how = cut < e.n ? 0 : e.how; s.m = cut; s.dot = e.n === 1; s.tip = cut < e.n;
        for (let i = 0; i < cut; i++) { const j = i * 5, x = q[i * 3], y = q[i * 3 + 1], c = Z[(i + off) & 255] * 0.8 * k, v = Z[(i + off + 97) & 255] * 0.8 * k; p[j] = x0 + ax * x + bx * y + c; p[j + 1] = y0 + ay * x + by * y + v; p[j + 2] = Math.max(0.6, q[i * 3 + 2] * 4 * k * (1 + 0.14 * Z[(i * 2 + off) & 255])); }
        for (let i = 0; i < cut; i++) { const a = Math.max(0, i - 1) * 5, c = Math.min(cut - 1, i + 1) * 5, dx = p[c] - p[a], dy = p[c + 1] - p[a + 1], l = Math.hypot(dx, dy) || 1; p[i * 5 + 3] = dy / l; p[i * 5 + 4] = -dx / l; }
        if (s.tip && cut) p[(cut - 1) * 5 + 2] *= 1.5;                 // the pen presses
      });
      if (o.drip && age > DRAW * 0.6) o.drip.forEach(([si, u, len], di) => {                     // it was a wet pen
        const s = S[base + si]; if (!s || !s.m || s.tip) return; const j = Math.min(s.m - 1, Math.round(u * (s.m - 1))) * 5, a = age - DRAW * 0.6 - di * 0.12; if (a <= 0) return;
        const w = Math.min(s.p[j + 2] * 0.72, 5.2 * k), L = len * k * (1 - Math.exp(-a * 1.7)) * (1 + 0.05 * Math.sin(t * 0.8 + di)), x = s.p[j], y = s.p[j + 1], r = slot(5), p = r.p; r.how = 0; r.tip = false; r.dot = false; r.drip = true;
        for (let i = 0; i < 5; i++) { const v = i / 4, q = i * 5; p[q] = x + down[0] * L * v; p[q + 1] = y + down[1] * L * v; p[q + 2] = w * [1, 0.6, 0.5, 0.62, 0.86][i]; p[q + 3] = down[1]; p[q + 4] = -down[0]; }
        const c = (t * 0.23 + hash(d.seed + si * 7 + di) * 0.5 + 0.5) % 1; if (a > 2.5 && c < 0.13) { const f = c / 0.13, h = slot(1).p, R = S[n - 1]; R.how = 0; R.dot = true; R.tip = false; R.drip = true; h[0] = x + down[0] * (L + 90 * k * f * f); h[1] = y + down[1] * (L + 90 * k * f * f); h[2] = w * 0.72 * (1 - f * 0.5); }      // now and then one lets go
      });
    });
    if (age < 0.34 && age > 0.02) for (let i = 0; i < 7; i++) {        // and it spat
      const a = hash(d.seed + i * 17) * Math.PI, s = S[Math.max(0, n - 1 - i % 3)], q = age / 0.34, v = (34 + 34 * Math.abs(hash(i * 5 + d.seed))) * k; if (!s || !s.m) break; const x = s.p[0], y = s.p[1], h = slot(1).p, R = S[n - 1]; R.how = 0; R.dot = true; R.tip = false; R.drip = true;
      h[0] = x + Math.cos(a) * v * q * 1.6 + down[0] * 50 * k * q * q; h[1] = y + Math.sin(a) * v * q * 1.6 + down[1] * 50 * k * q * q; h[2] = 4.4 * k * (1 - q) + 0.4;
    }
  }

  function draw(g, t, face) {
    const list = Doodles.list; if (!list || !list.length || !face || !face.eyes) return;
    const a = face.eyes[0], c = face.eyes[1], k = face.k || (c ? Math.hypot(c[0] - a[0], c[1] - a[1]) / 78 : a[2] / 28), b = BT.Ink.boil % 3, m = g.getTransform();
    /* down, as the head sees it: ink does not care how the head is held. Length 1 in the head's own units */
    let dx = -m.c, dy = m.a; const l = Math.hypot(dx, dy) || 1, q = m.a * m.d - m.b * m.c < 0 ? -1 : 1; dx *= q / l; dy *= q / l;
    n = 0; for (const s of S) s.drip = false;
    for (const d of list) put(g, t, face, k, [dx, dy], d, b);
    if (!n) return;
    const pass = (color, fn) => { g.beginPath(); for (let i = 0; i < n; i++) fn(S[i]); g.fillStyle = color; g.fill(); };
    pass(BARE, (s) => outline(g, s, 2.3 * k));
    for (const [how, color] of [[1, BARE], [2, BLUE]]) { g.beginPath(); let any = false; for (let i = 0; i < n; i++) { const s = S[i]; if (s.how !== how) continue; any = true; for (let j = 0; j < s.m; j++) j ? g.lineTo(s.p[j * 5], s.p[j * 5 + 1]) : g.moveTo(s.p[0], s.p[1]); g.closePath(); } if (any) { g.fillStyle = color; g.fill(); } }
    pass(BLUE, (s) => outline(g, s, 0));
    /* the shine runs along the lit side of the line and gives out where the line does */
    g.beginPath(); for (let i = 0; i < n; i++) {
      const s = S[i], p = s.p; if (s.m === 1) { if (p[2] > 3 * k) { g.moveTo(p[0], p[1]); g.arc(p[0] - p[2] * 0.3, p[1] - p[2] * 0.34, p[2] * 0.26, 0, TAU); } continue; } if (s.m < 6 || s.how === 2) continue;
      const from = Math.floor(s.m * 0.12), to = Math.ceil(s.m * 0.8), up = (j) => p[j * 5 + 2] * 0.34, z = (j) => Math.sin(Math.PI * clamp((j - from) / (to - from))) * p[j * 5 + 2] * 0.17;
      for (let j = from; j < to; j++) { const x = p[j * 5] - 0.36 * up(j), y = p[j * 5 + 1] - 0.93 * up(j) - z(j); j > from ? g.lineTo(x, y) : g.moveTo(x, y); }
      for (let j = to - 1; j >= from; j--) g.lineTo(p[j * 5] - 0.36 * up(j), p[j * 5 + 1] - 0.93 * up(j) + z(j)); g.closePath();
    }
    g.fillStyle = WET; g.fill();

  }

  const Doodles = {
    list: [], ORDER, SET, both, mirror, ring, draw, MOST: ORDER.length,
    add(seed, wait = 0) {
      const L = Doodles.list, k = ORDER.find((q) => !L.some((d) => d.k === q)); if (!k) return null;
      const d = { k, seed: (seed === undefined ? Math.random() * 1e6 : seed) >>> 0 }, before = L.length ? BORN.get(L[L.length - 1]) : null; L.push(d);
      BORN.set(d, { t: null, wait: before && before.t === null ? before.wait + DRAW * 0.8 : wait }); return d;
    },
    clear() { Doodles.list = []; },
  };
  BT.Doodles = Doodles;
})(window.BT = window.BT || {});

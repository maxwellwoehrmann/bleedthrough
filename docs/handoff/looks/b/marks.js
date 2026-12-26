/* THE MARKS, inked like the hands and noses of the people who sit there. Fat strokes with a swelling black contour, one hard shadow, one gleam.
   Plain functions on a canvas context. One square is 100 units, 0,0 is its middle. Needs BT.Ink and BT.Figure and nothing else. */
(function () {
  'use strict';
  const { sample, normals, clamp, lerp, smooth, rnd } = BT.Ink, TAU = Math.PI * 2;
  const C = { ink: '#120e18', blue: '#1729b4', red: '#d3231b', yellow: '#ffc914', press: '#fa7414', gleam: '#fffaf0', paper: '#f7f1e3' };
  let INK = C.ink;      // what everything is outlined with. A mark that does not matter now is outlined in something softer
  const CALM = { ink: '#5b5368', blue: '#b9c2ee', red: '#f3bdb1', grid: '#a39bad' };
  const LIGHT = [Math.cos(0.98), Math.sin(0.98)];      // where the dark side is: down and to the right, a little more down
  const SIZE = 0.83;      // how much of its square a mark takes, all of its ink counted

  // ------------------------------------------------------------------ one limb
  /* q: [[x, y, width], ..] the way the pen goes. k: how far it has got. o.tail: from here on (0..1) the width is a flick; while the pen is still on its way there is no flick yet, only a round tip as wide as o.wide */
  const DONE = new WeakMap();      // a stroke that is finished is worked out once
  function limb(q, k = 1, o = {}) {
    if (k < 1) return stroke(q, k, o); let m = DONE.get(q); if (!m) DONE.set(q, m = {}); const key = [o.fat || 1, o.tail || 0, o.toe || 1].join(); return m[key] || (m[key] = stroke(q, 1, o));
  }
  function stroke(q, k, o) {
    const all = sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2] })), false, 1.6), L = [0]; for (let i = 1; i < all.length; i++) L.push(L[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]));
    const len = L[L.length - 1], to = len * clamp(k), fly = o.tail === undefined ? 1 : smooth(0.8, 1, k), s = [];
    for (let i = 0; i < all.length; i++) {
      let [x, y, w] = all[i]; const u = L[i] / len; if (u > o.tail) w = lerp(Math.max(w, o.wide || 20), w, fly);
      if (L[i] <= to) { s.push([x, y, w, u]); continue; }
      const p = s[s.length - 1] || [all[0][0], all[0][1], all[0][2], 0], f = i ? (to - L[i - 1]) / (L[i] - L[i - 1]) : 0; if (f > 0.05) s.push([lerp(p[0], x, f), lerp(p[1], y, f), lerp(p[2], w, f), to / len]); break;
    }
    if (s.length < 2) { const p = all[0], n = all[1]; s.length = 0; s.push([p[0], p[1], p[2], 0], [p[0] + (n[0] - p[0]) * 0.2, p[1] + (n[1] - p[1]) * 0.2, p[2], 0.001]); }
    const small = clamp(k * len / 16, 0.35, 1), fat = (o.fat || 1) * small; s.forEach((p) => { p[2] *= fat; });       // the pen touches down before it presses
    const N = normals(s, false); return outline(s, N, o.heel || 1, o.toe || 1);
  }
  /* once round a run of points [x, y, width, u] with their normals. heel, toe: how long its round ends are, 0 for none.
     Every point of the outline: { x, y, i which point of the middle line it belongs to, nx, ny the way out, tx, ty the way on, f how fat the limb is there: 0 a point .. 1, inner: it lies on the inner side of a bend } */
  function outline(s, N, heel, toe) {
    const n = s.length, l = { s, N, n }, put = (i, a, b, nx, ny) => ({ x: s[i][0] + a, y: s[i][1] + b, i, nx, ny, tx: -N[i][1], ty: N[i][0], f: clamp(s[i][2] / 9) });
    const bend = (i) => { const a = N[Math.max(0, i - 3)], b = N[Math.min(n - 1, i + 3)]; return N[i][0] * (a[1] - b[1]) + N[i][1] * (b[0] - a[0]); };      // above 0: it turns towards the side its normal points to
    const side = (d) => N.map((m, i) => Object.assign(put(i, m[0] * d * s[i][2] / 2, m[1] * d * s[i][2] / 2, m[0] * d, m[1] * d), { inner: bend(i) * d > 0.02 })).filter((p) => !p.inner || !buried(l, p.i, p.x, p.y, 0));
    const cap = (i, d, long) => { const out = [], m = N[i], h = s[i][2] / 2 * d; if (long) for (let j = 1; j < 24; j++) { const a = Math.PI * j / 24, c = Math.cos(a) * d, e = Math.sin(a) * d; out.push(put(i, (m[0] * c - m[1] * e * long) * Math.abs(h), (m[1] * c + m[0] * e * long) * Math.abs(h), m[0] * c - m[1] * e, m[1] * c + m[0] * e)); } return out; };
    l.poly = [...side(1), ...cap(n - 1, 1, toe), ...side(-1).reverse(), ...cap(0, -1, heel)]; return l;
  }
  /* on the inner side of a tight bend a stroke folds over itself. What lies inside the rest of it is left out: of the stroke, and of the line around it (d: how far out that is) */
  function buried(l, i, x, y, d) { for (let j = Math.max(0, i - 30), to = Math.min(l.n, i + 30); j < to; j++) { const q = l.s[j], a = x - q[0], b = y - q[1], h = (q[2] / 2 + d) * 0.93; if (a * a + b * b < h * h) return true; } return false; }
  /* the outline of a limb, moved, and pushed outward by e(nx, ny). Where a limb runs out into a point its contour runs out into a longer one. root: over so much of its length the contour grows from nothing */
  function path(g, l, dx = 0, dy = 0, e = null, root = 0) {
    g.beginPath(); for (const p of l.poly) {
      let x = p.x, y = p.y; if (e) { let d = e(p.nx, p.ny); if (root) { const r = smooth(l.s[0][3], l.s[0][3] + root, l.s[p.i][3]); d = d * r - (1 - r) * 0.8; x += p.tx * (1 - r) * 1.6; y += p.ty * (1 - r) * 1.6; } x += p.nx * d * p.f + p.tx * (1 - p.f) * 6; y += p.ny * d * p.f + p.ty * (1 - p.f) * 6; if (p.inner && d > 0 && p.f === 1 && buried(l, p.i, x, y, d)) continue; } g.lineTo(x + dx * p.f, y + dy * p.f);
    } g.closePath();
  }
  const swell = (thin, thick) => (x, y) => { const d = clamp((x * LIGHT[0] + y * LIGHT[1]) * 0.5 + 0.5); return thin + (thick - thin) * d * Math.sqrt(d); };
  /* a point on a limb: u along what there is of it, v across it (-.5 .. .5, + is the side N points to) */
  const on = (l, u, v) => { const f = clamp(u) * (l.n - 1), i = Math.min(l.n - 2, Math.floor(f)), t = f - i, a = l.s[i], b = l.s[i + 1], m = l.N[i], r = l.N[i + 1], w = lerp(a[2], b[2], t) * v; return [lerp(a[0], b[0], t) + lerp(m[0], r[0], t) * w, lerp(a[1], b[1], t) + lerp(m[1], r[1], t) * w]; };
  const across = (l, u) => { const a = on(l, u, -0.5), b = on(l, u, 0.5), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  /* one hard shadow down one side: it begins as a point, swells to `deep` of the width, and ends as a point */
  function dark(g, l, side, u0, u1, deep, peak = 0.6, sharp = 0.8) {
    const K = 30; g.beginPath(); for (let i = 0; i <= K; i++) { const t = i / K, f = t < peak ? Math.pow(Math.sin(t / peak * Math.PI / 2), sharp) : Math.pow(Math.cos((t - peak) / (1 - peak) * Math.PI / 2), sharp); g.lineTo(...on(l, lerp(u0, u1, t), side * lerp(0.56, 0.5 - deep, f))); }
    for (let i = K; i >= 0; i--) g.lineTo(...on(l, lerp(u0, u1, i / K), side * 0.9)); g.closePath(); g.fillStyle = INK; g.fill();
  }
  /* one gleam, lying along the limb from u0 to u1, v across, w wide: a drop, pointed where it begins and full where it ends */
  function gleam(g, l, u0, u1, v, w, col = C.gleam) {
    const A = [], B = [], K = 40; for (let i = 0; i <= K; i++) { const t = 1 - Math.pow(1 - i / K, 1.6), u = lerp(u0, u1, t), p = on(l, u, v), m = across(l, u), h = w / 2 * (t < 0.72 ? Math.pow(Math.sin(t / 0.72 * Math.PI / 2), 0.9) : Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.72) / 0.28, 2)))); A.push([p[0] + m[0] * h, p[1] + m[1] * h]); B.push([p[0] - m[0] * h, p[1] - m[1] * h]); }
    g.beginPath(); for (const p of A) g.lineTo(...p); for (const p of B.reverse()) g.lineTo(...p); g.closePath(); g.fillStyle = col; g.fill();
  }
  const dot = (g, x, y, rx, ry, col, rot = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); g.fill(); };
  /* small marks are inked with a heavier pen, or the line is gone on a page of seven by seven */
  const pen = (g) => { const m = g.getTransform(), px = Math.hypot(m.a, m.b) / (window.devicePixelRatio || 1); return lerp(1.34, 1, smooth(0.5, 1.15, px)); };
  /* contour, colour, and whatever lies on it */
  function ink(g, l, fill, e, inside, root) { path(g, l, 0, 0, e, root); g.fillStyle = INK; g.fill(); path(g, l); g.fillStyle = fill; g.fill(); if (inside) { g.save(); path(g, l, 0, 0, () => 0.7); g.clip(); inside(); g.restore(); } }
  const fall = (g, list, dx, dy, r) => { g.fillStyle = INK; for (const l of list) if (l) { path(g, l, dx, dy, () => r); g.fill(); } };

  // ------------------------------------------------------------------ X
  /* five hands of the same X: the first stroke \ lies below and is squeezed, the second / sits on it, and the pen leaves with a kick */
  const XS = [
    { a: [[-33, -32, 29], [-19, -21, 29], [-1, 0, 19], [17, 20, 30], [32, 33, 30]], b: [[34, -33, 33], [18, -20, 30], [1, 0, 27], [-14, 19, 27], [-26, 31, 23], [-37, 32, 15], [-45, 26, 7], [-49, 17, 0.6]] },
    { a: [[-27, -37, 28], [-16, -23, 28], [1, -3, 19], [20, 14, 30], [36, 29, 31]], b: [[32, -36, 32], [18, -23, 30], [2, -3, 27], [-12, 17, 27], [-24, 31, 23], [-35, 36, 15], [-44, 35, 7], [-51, 30, 0.6]] },
    { a: [[-37, -24, 30], [-20, -13, 30], [0, 4, 20], [15, 20, 31], [27, 35, 31]], b: [[35, -28, 35], [19, -15, 32], [0, 3, 28], [-16, 20, 27], [-29, 27, 23], [-39, 25, 15], [-46, 17, 7], [-48, 6, 0.6]] },
    { a: [[-24, -37, 28], [-15, -23, 28], [0, 0, 19], [11, 21, 30], [22, 37, 30]], b: [[38, -27, 33], [21, -18, 30], [2, -1, 27], [-14, 16, 27], [-26, 30, 23], [-35, 38, 15], [-43, 41, 7], [-52, 39, 0.6]] },
    { a: [[-36, -31, 29], [-20, -20, 29], [-1, 0, 19], [18, 15, 31], [35, 23, 32]], b: [[28, -38, 33], [15, -23, 30], [0, -1, 27], [-11, 18, 27], [-22, 34, 23], [-32, 38, 15], [-40, 33, 7], [-45, 24, 0.6]] },
  ];
  /* calm: it is still there, but it is not its moment: flat on the paper, soft line, no gleam */
  const calm = (fn) => { INK = CALM.ink; try { fn(); } finally { INK = C.ink; } };
  function X(g, o = {}) {
    if (o.calm) return calm(() => X(g, Object.assign({}, o, { calm: 0, fill: CALM.blue, dull: true, lift: 0 })));
    const h = XS[(o.v || 0) % XS.length], k = o.k === undefined ? 1 : clamp(o.k), wet = clamp(o.wet || 0, 0, 3), f = pen(g), fat = (1 + wet * 0.03) * (o.fat || 1), k1 = clamp(k / 0.4), k2 = clamp((k - 0.44) / 0.42), up = o.lift === undefined ? smooth(0.86, 1, k) : o.lift;
    if (k <= 0) return; const pop = 1 + 0.08 * Math.sin(Math.PI * clamp((k - 0.86) / 0.14)); g.save(); g.scale(SIZE * pop, SIZE * pop); const col = o.fill || C.blue, e = swell(2 * f, 5.8 * f), a = limb(k2 < 0.52 ? h.a.map((q, i) => (i === 2 ? [q[0], q[1], lerp(26, q[2], smooth(0.22, 0.5, k2))] : q)) : h.a, k1, { fat, toe: 1.04 }), b = k2 > 0 ? limb(h.b, k2, { fat, tail: 0.72, wide: 25 }) : null;
    if (up > 0) fall(g, [a, b], 4.4 * up, 6 * up, 1.6 * f);
    ink(g, a, col, e, () => { if (k1 === 1) dark(g, a, -1, 0.5, 1.02, 0.2, 0.7); if (b) { path(g, b, 5.4, 7, () => 1.6); g.fillStyle = INK; g.fill(); } });
    if (b) ink(g, b, col, e, () => { if (k2 > 0.5) dark(g, b, 1, 0.2, 0.95, 0.36, 0.55); });
    if (!o.dull) { if (k1 > 0.9) gleam(g, a, 0.2, 0.02, 0.2, 5.4); if (b && k2 > 0.6) { gleam(g, b, 0.25, 0.01, -0.24, 7.4); if (wet > 0) { const p = on(b, 0.3, -0.2); dot(g, p[0], p[1], 2, 2, C.gleam); } } }
    g.restore();
  }

  // ------------------------------------------------------------------ O
  /* one fat limb that bites its own tail. rx, ry, tilt: how round, w: how fat it is on its way round, end: where the tail goes */
  const OS = [
    { rx: 30, ry: 29.5, tilt: -0.1, w: [23, 22, 25, 27, 23], end: [9, -44] },
    { rx: 28.5, ry: 31, tilt: 0.12, w: [23, 23, 26, 25, 22], end: [2, -46] },
    { rx: 31.5, ry: 28, tilt: -0.2, w: [22, 24, 28, 26, 22], end: [9, -43] },
    { rx: 29, ry: 30, tilt: 0.3, w: [23, 22, 24, 28, 24], end: [5, -46] },
    { rx: 30.5, ry: 29, tilt: 0, w: [24, 24, 27, 25, 22], end: [-2, -45] },
  ];
  function ring(h) {      // from a little right of the top, down the left side and up again
    const q = [], P = 30, a0 = -1.16; for (let i = 0; i <= P; i++) { const t = i / P, a = a0 - t * TAU * 0.965, c = Math.cos(a) * h.rx, s = Math.sin(a) * h.ry, f = t * 4, j = Math.min(3, Math.floor(f)); q.push([c * Math.cos(h.tilt) - s * Math.sin(h.tilt), c * Math.sin(h.tilt) + s * Math.cos(h.tilt) + 1, lerp(h.w[j], h.w[j + 1], f - j)]); }
    q[P][2] = 20; q.push([h.end[0], h.end[1] + 5, 9], [h.end[0] - 14, h.end[1] - 2, 1]); return q;
  }
  const RINGS = OS.map(ring);
  function O(g, o = {}) {
    if (o.calm) return calm(() => O(g, Object.assign({}, o, { calm: 0, fill: CALM.red, dull: true, lift: 0 })));
    const q = RINGS[(o.v || 0) % OS.length], k = o.k === undefined ? 1 : clamp(o.k); if (k <= 0) return; const pop = 1 + 0.08 * Math.sin(Math.PI * clamp((k - 0.86) / 0.14)); g.save(); g.scale(SIZE * pop, SIZE * pop);
    const f = pen(g), k1 = clamp(k / 0.86), up = o.lift === undefined ? smooth(0.86, 1, k) : o.lift, e = swell(2 * f, 5.8 * f), l = limb(q, k1, { tail: 0.86, wide: 22, fat: o.fat }), fill = o.fill || C.red, z = 1 / k1;
    const shades = () => { if (k1 > 0.45) dark(g, l, -1, 0.36 * z, Math.min(1, 0.78 * z), 0.32, 0.55); if (k1 > 0.3) dark(g, l, 1, 0.02, 0.33 * z, 0.2, 0.4); };
    if (up > 0) fall(g, [l], 4.4 * up, 6 * up, 1.6 * f); ink(g, l, fill, e, shades);
    if (k1 > 0.82) { const i0 = Math.floor(l.n * 0.7 * z); ink(g, outline(l.s.slice(i0), l.N.slice(i0), 0, 1), fill, e, shades, 0.1); }      // its end lies on its beginning
    if (!o.dull && k1 > 0.4) gleam(g, l, 0.27 * z, 0.12 * z, -0.24, 6.8); g.restore();
  }

  // ------------------------------------------------------------------ the O they can finish with next
  /* the rough under the inking: a red pencil goes round and round where the O is going to be, and the circles do not agree yet. No black on it, nothing is ink yet. t in seconds: it keeps on searching */
  const ROUGH = [[42.5, 38, 0.35, -1, 0, 0, 4.4], [38, 42.5, 0.1, 1.5, 1, 2.3, 4.8], [38.5, 36.5, -0.5, -0.5, 2, 4.1, 3.8], [16, 14.5, 0.4, 1, 0, 1.2, 3.8], [14, 17, -0.2, 0.5, 2, 3.6, 3.4]];
  function redPencil(g, o = {}) {
    const t = o.t || 0, f = pen(g), beat = 1 + 0.03 * Math.sin(t * 6); g.save(); g.fillStyle = '#f8cbbf'; g.beginPath(); cut(g, [[-47, -46], [46, -47], [47, 46], [-46, 47]], () => 0); g.fill(); if (o.wet) soak(g, o.wet, { seed: o.seed });
    g.scale(SIZE * beat, SIZE * beat); g.fillStyle = '#f0a092'; g.beginPath(); g.ellipse(0, 1, 39, 38.5, 0, 0, TAU); g.ellipse(1, 1, 16, 15.5, 0, 0, TAU, true); g.fill('evenodd');
    ROUGH.forEach(([rx, ry, tilt, x, y, from, w], j) => { const p = [], n = j < 3 ? 34 : 18, c = Math.cos(tilt), s = Math.sin(tilt), a0 = from + t * (j < 3 ? 1.1 : -0.8), turns = 1.12; for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + u * turns * TAU, X = Math.cos(a) * rx, Y = Math.sin(a) * ry, q = 1 + 0.04 * (u - 0.5); p.push([x + (X * c - Y * s) * q, y + (X * s + Y * c) * q, Math.max(0.7, w * Math.pow(Math.sin(Math.PI * clamp(0.05 + u * 0.93)), 0.45)) * f]); } BT.Figure.line(g, p, C.red, 1 + w * f); }); g.restore();
  }

  // ------------------------------------------------------------------ their O right over your X
  /* it sat down on it. What is left of the X looks out from underneath with bent legs, like something that did not get out of the way in time */
  const FLAT = [
    { a: [[-52, -37, 19], [-40, -36, 25], [-26, -25, 26], [0, 0, 22], [26, 25, 27], [40, 39, 26], [53, 42, 19]], b: [[52, -40, 20], [40, -40, 26], [25, -26, 27], [0, 0, 24], [-24, 25, 25], [-36, 38, 21], [-47, 40, 9], [-54, 33, 0.6]] },
    { a: [[-46, -49, 19], [-40, -37, 25], [-25, -25, 26], [0, 0, 22], [26, 25, 27], [41, 35, 26], [53, 34, 19]], b: [[47, -50, 20], [41, -38, 26], [26, -25, 27], [0, 0, 24], [-25, 24, 25], [-38, 36, 21], [-48, 36, 9], [-54, 27, 0.6]] },
    { a: [[-53, -33, 19], [-41, -35, 25], [-26, -25, 26], [0, 0, 22], [25, 26, 27], [37, 40, 26], [44, 52, 19]], b: [[53, -34, 20], [41, -37, 26], [26, -26, 27], [0, 0, 24], [-24, 26, 25], [-36, 39, 21], [-46, 43, 9], [-54, 38, 0.6]] },
  ];
  function over(g, o = {}) {
    const k = o.k === undefined ? 1 : clamp(o.k), v = o.v || 0, sat = smooth(0.5, 0.95, k); if (sat < 0.4) X(g, { v, wet: o.wet }); else { const h = FLAT[v % FLAT.length], f = pen(g), e = swell(2 * f, 4.6 * f), z = lerp(0.86, 1, smooth(0.4, 1, sat)); g.save(); g.scale(SIZE * z * 1.02, SIZE * z * 0.98); const a = limb(h.a, 1), b = limb(h.b, 1); ink(g, a, C.blue, e, () => { path(g, b, 4, 5, () => 1.4); g.fillStyle = INK; g.fill(); }); ink(g, b, C.blue, e, null); g.restore(); }
    g.save(); g.translate(0, 1); g.rotate(-0.14); g.scale(0.94, 0.94); O(g, { v, k }); g.restore();
  }

  // ------------------------------------------------------------------ soaked paper
  /* flat ink IN the paper, no contour: it is not a thing. One layer: a blot whose arms show between the arms of an X, and dry paper round it. Two: it has run to the lines, only the corners are dry. Three: full, corners and all, and it shines */
  const WET = ['#c6cef2', '#99a5ea', '#6474dc'], FAINT = ['#dde1f3', '#c3cbee', '#a5b0e6'];      // FAINT: while something else matters more
  const BLOTS = {};
  function blot(g, seed, r) {      // arms of ink, fat and round like everything here, no two alike, the four big ones where an X leaves room
    const key = seed + '/' + r; if (!BLOTS[key]) {
      const R = rnd(seed * 31 + 7), P = [], turn = R.range(-0.16, 0.16), put = (a, d) => P.push({ x: Math.cos(a) * d * r, y: Math.sin(a) * d * r, w: 0 });
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + turn + R.range(-0.14, 0.14), d = R.range(1, 1.2), w = R.range(0.2, 0.27), b = a + TAU / 8 + R.range(-0.12, 0.12), l = R.range(0.82, 1.02), z = R.range(0.1, 0.17); put(a - w, d * 0.93); put(a, d * 1.03); put(a + w, d * 0.93); put(a + w + 0.13, 0.7); if (R() < 0.68) { put(b - z, l * 0.95); put(b + z, l * 0.95); put(b + z + 0.12, 0.7); } else put(b, 0.72); }
      const q = sample(P, true, 2.5), p = new Path2D(); q.forEach((e, i) => (i ? p.lineTo(e[0], e[1]) : p.moveTo(e[0], e[1]))); p.closePath(); BLOTS[key] = p;
    } g.fill(BLOTS[key]);
  }
  function soak(g, n, o = {}) {
    const s = o.seed || 0, col = o.calm ? FAINT : WET; if (n <= 0) return; g.save(); g.beginPath(); g.rect(-50, -50, 100, 100); g.clip();
    if (n === 1) { g.fillStyle = col[0]; blot(g, s + 1, 41); }
    if (n === 2) { g.fillStyle = col[0]; blot(g, s + 2, 55); g.fillStyle = col[1]; blot(g, s + 3, 43); }
    if (n >= 3) { g.fillStyle = col[2]; g.fillRect(-50, -50, 100, 100); g.save(); g.translate(-42, -42); g.fillStyle = C.gleam; g.beginPath(); g.moveTo(0, 21); g.quadraticCurveTo(-3, -3, 21, 0); g.quadraticCurveTo(5, 4, 5, 6); g.quadraticCurveTo(4, 5, 0, 21); g.closePath(); g.fill(); g.restore(); }
    g.restore();
  }

  // ------------------------------------------------------------------ ready to go
  /* the line itself: a strip of GO yellow round n squares, cut out with the same knife. What has soaked into its squares still shows inside the rim. Lines that cross are one piece.
     list: [{x, y, dx, dy, n}] x, y the first square, dx, dy to the next (all counted in squares, 0,0 is the square you stand in). o.wet(x, y) -> 0..3, o.seed(x, y) */
  const nrm = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; };
  function cut(g, P, e, dx = 0, dy = 0) {      // a polygon with corners like a knife leaves them, pushed outward by e(nx, ny)
    const n = P.length; for (let i = 0; i < n; i++) { const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n], n1 = nrm(a, b), n2 = nrm(b, c), e1 = e(...n1), e2 = e(...n2), D = n1[0] * n2[1] - n1[1] * n2[0]; let x, y; if (Math.abs(D) < 0.05) { x = n1[0] * e1; y = n1[1] * e1; } else { x = (e1 * n2[1] - e2 * n1[1]) / D; y = (e2 * n1[0] - e1 * n2[0]) / D; const l = Math.hypot(x, y), m = Math.max(9, 2.2 * Math.max(Math.abs(e1), Math.abs(e2))); if (l > m) { x *= m / l; y *= m / l; } } i ? g.lineTo(b[0] + x + dx, b[1] + y + dy) : g.moveTo(b[0] + x + dx, b[1] + y + dy); } g.closePath();
  }
  function ready(g, list, o = {}) {
    const t = o.t || 0, f = pen(g), z = 1.6 * Math.sin(t * 7), polys = list.map((q) => { const d = Math.hypot(q.dx, q.dy), c = q.dx / d, s = q.dy / d, L = d * (q.n - 1) * 100, sl = d > 1.2, h0 = sl ? 42 : 48, h1 = sl ? 50 : 51, E = sl ? 56 : 52, P = [], add = (u, v) => P.push([q.x * 100 + c * u - s * v, q.y * 100 + s * u + c * v]); add(-E - 5 - z, -h0); add(L + E - 6, -h1); add(L + E + 8 + z, h1); add(-E + 5, h0); return P; });
    const all = (e, dx, dy) => { g.beginPath(); for (const P of polys) cut(g, P, e, dx, dy); };
    g.fillStyle = INK; all(() => 2.4 * f, 4.5, 6.5); g.fill(); all(swell(2.6 * f, 4.8 * f)); g.fill(); g.fillStyle = C.yellow; all(() => 0); g.fill();
    if (o.wet) for (const q of list) { const d = Math.hypot(q.dx, q.dy), turn = Math.atan2(q.dy, q.dx); for (let i = 0; i < q.n; i++) {
      const x = q.x + q.dx * i, y = q.y + q.dy * i, n = o.wet(x, y), sd = o.seed ? o.seed(x, y) : 0; if (!n) continue; g.save(); all(() => -7.5); g.clip(); g.translate(x * 100, y * 100); g.beginPath(); g.save(); g.rotate(turn); g.rect(d * -50 - 0.6, -60, d * 100 + 1.2, 120); g.restore(); g.clip();
      if (n === 1) { g.fillStyle = WET[0]; blot(g, sd + 1, 43); } else if (n === 2) { g.fillStyle = WET[0]; blot(g, sd + 2, 58); g.fillStyle = WET[1]; blot(g, sd + 3, 45); } else { g.fillStyle = WET[2]; blot(g, sd + 4, 47); } g.restore(); if (n >= 3) bead(g, x * 100, y * 100 - 35, f);
    } }
  }
  /* a square that is soaked right through presses: one bead of PRESS between the arms of the X, only while its line is lit */
  function bead(g, x, y, f = 1) { const r = 8.6; dot(g, x + 1.2, y + 1.8, r + 2.6 * f, r + 2.6 * f, INK); dot(g, x, y, r, r, C.press); dot(g, x - r * 0.34, y - r * 0.36, r * 0.24, r * 0.36, C.gleam, 0.6); }
  /* an X in such a line: it is up on its toes. t in seconds, i: which one in the line, so that they hop one after the other */
  function lit(g, o = {}) {
    const t = o.t || 0, u = ((t * 1.25 - (o.i || 0) * 0.13) % 1 + 1) % 1, hop = u < 0.3 ? Math.sin(u / 0.3 * Math.PI) : 0; g.save(); if (!hop) { g.scale(1.03, 1.03); still(g, 'X', { v: o.v, wet: o.wet }); g.restore(); return; } g.translate(0, -6 * hop); g.scale(1.03 - 0.03 * hop, 1.03 + 0.05 * hop); X(g, { v: o.v, wet: o.wet, lift: 1 + 0.8 * hop }); g.restore();
  }

  // ------------------------------------------------------------------ painted once
  /* a mark that stands still is a picture: painted when it is first asked for, exactly as fine and as crooked as the page it stands on, and one drawImage from then on. still(g, 'X' | 'O' | 'over', {v, wet, calm}) looks the same as X(g, ..), O(g, ..), over(g, ..) */
  const shelf = new Map(), HOW = { X, O, over };
  function still(g, what, o = {}) {
    const m = g.getTransform(), key = [what, o.v || 0, o.wet || 0, o.calm ? 1 : 0, m.a.toFixed(3), m.b.toFixed(3)].join(); let p = shelf.get(key);
    if (!p) { if (shelf.size > 200) { shelf.forEach((q) => { q.width = 0; }); shelf.clear(); } const h = Math.ceil(68 * Math.hypot(m.a, m.b)); p = document.createElement('canvas'); p.width = p.height = h * 2; const q = p.getContext('2d'); q.setTransform(m.a, m.b, m.c, m.d, h, h); HOW[what](q, o); shelf.set(key, p); }
    g.save(); g.setTransform(1, 0, 0, 1, Math.round(m.e) - p.width / 2, Math.round(m.f) - p.height / 2); g.drawImage(p, 0, 0); g.restore();
  }

  window.MARKS = { C, CALM, WET, SIZE, X, O, redPencil, over, soak, bead, blot, cut, ready, lit, still, limb, path, swell, ink, dark, gleam, dot, pen, fall, on };
})();

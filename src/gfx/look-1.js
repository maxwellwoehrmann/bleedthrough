/* TIC TAC GO: the marks, cut with the same knife as the people who write them. Plain functions on a canvas context. One square is 100 units, 0,0 its middle. Needs BT.Ink and BT.Figure, nothing else.
     X(g, {v 0..4 which hand, k 0..1 as far as it is written, wet 0..1 just written: a broader gleam})      O(g, {v, k, wet})   from k 0.56 on it has a mouth, at 1 it snaps
     crayon(g, {v, k})   an X that a five-year-old has written for you
     redPencil(g, {v, t})   they can finish here next: the O they would write, in red pencil, its mouth open      over(g, {v, k})   their O right over your X      soak(g, n 1..3, {seed})   under the grid lines      lit(g, {v, t, bare: a spear lies under it, so no yellow edge of its own})
     ready(g, [[x, y], ...], {t, k, unit, fat}) or ready.all(g, lines, o)   the yellow blade under a line that is ready: the middles of its squares, unit the side of a square, k 0..1 it shoots out, fat 0.32 of a square on small pages .. 0.4 on 7x7. After the grid, before the marks
     col, ink, gleam: other colours (gleam null: none)      thin, thick: the contour on the lit and on the dark side      glint, flash: the light that runs down a blade, for GO! as well
   For a phone: paint every hand once into a picture, as Marks does now. In motion only the one that is being written has to be drawn live
   How it is done: a stroke is a middle line and a width on each side of it (pull). It is filled with ink, and the colour is laid on top a little up and to the left (cut): so the contour swells on the dark side, is a hair on the lit one,
   and a point is nothing but ink. One black shape inside for the shadow, one hard gleam. No gradient, no blur, no noise */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, noise1, rnd, sample, normals } = BT.Ink.knife, line = BT.Figure.line;
  const C = { ink: '#120e18', blue: '#1729b4', red: '#d3231b', yellow: '#ffc914', paper: '#f7f1e3', cream: '#fffaf0', wet: ['#cbd2f1', '#a8b4ea', '#7c8bde'], blush: '#f8c9ba', faded: '#aab5e8', fadedInk: '#6471bf' };
  const SHADE = 1.12, SX = Math.cos(SHADE), SY = Math.sin(SHADE);      // the light comes from the upper left, a little from above: then both strokes of an X have a dark side
  const FIT = 0.9;      // so much of its square a mark takes

  // ---------------------------------------------------------------- the knife
  /* one pull of the pen. mid: [x, y] points it goes through. w(s) -> [half width on its left, on its right] at s 0..1. head: how far down its left and its right bank the slanted cut comes */
  function pull(mid, w, head = [0, 0]) {
    const A = sample(mid.map((a) => ({ x: a[0], y: a[1], w: 0, c: !!a[2] })), false, 2), N = normals(A, false), n = A.length, S = [0], W = [];
    for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1])); const len = S[n - 1]; for (let i = 0; i < n; i++) { S[i] /= len || 1; W.push(w(S[i])); }
    const from = head.map((h) => { let i = 0; while (i < n - 2 && S[i] * len < h) i++; return i; }); return { A, W, N, S, n, from, len };
  }
  const RUN = 0.42;      // a stroke that is still being written ends in a point as well: over this much of its length
  const wide = (b, i, k) => { if (k >= 1) return 1; const u = Math.max(0, (k * (1 + RUN) - b.S[i]) / RUN) * 27 / Math.max(b.W[i][0] + b.W[i][1], 0.01); return u / Math.pow(1 + u * u * u * u, 0.25); };
  /* the point at i, v across: -1 the right bank .. 1 the left one */
  const at = (b, i, v, k = 1) => { const f = wide(b, i, k) * (v > 0 ? b.W[i][0] : b.W[i][1]) * v; return [b.A[i][0] + b.N[i][0] * f, b.A[i][1] + b.N[i][1] * f]; };
  const last = (b, k) => { let e = b.n - 1; if (k < 1) while (e > 1 && b.S[e] > k * (1 + RUN)) e--; return e; };
  const poly = (q, open) => { const p = new Path2D(); q.forEach((a, i) => (i ? p.lineTo(a[0], a[1]) : p.moveTo(a[0], a[1]))); if (!open) p.closePath(); return p; };
  /* its outline as far as k */
  function outline(b, k = 1) { if (k >= 1 && b.whole) return b.whole; const p = trace(b, k); if (k >= 1) b.whole = p; return p; }
  function trace(b, k) { const e = last(b, k), [l, r] = b.from, q = []; if (e <= Math.max(l, r)) return new Path2D(); for (let i = l; i <= e; i++) q.push(at(b, i, 1, k)); for (let i = e; i >= r; i--) q.push(at(b, i, -1, k)); return poly(q); }
  /* what lies between two lines along the stroke, from s0 to s1: f(s) -> [v, v]. Its dark side, its gleam */
  function band(b, f, k = 1, s0 = 0, s1 = 1) { const e = last(b, k), L = [], R = []; for (let i = 0; i <= e; i++) if (b.S[i] >= s0 && b.S[i] <= s1) { const v = f(b.S[i]); L.push(at(b, i, v[0], k)); R.push(at(b, i, v[1], k)); } return L.length < 2 ? new Path2D() : poly(L.concat(R.reverse())); }
  /* ink all over, then the colour, shifted towards the light. o.body: where the ink lies, if that is less than the whole path; an open path has no contour where it is open */
  function cut(g, path, col, o = {}) {
    const thin = o.thin || 1.9, thick = o.thick || 4.8, d = thick - thin; g.fillStyle = o.ink || C.ink; g.fill(o.body || path); g.save(); g.clip(path);
    g.save(); g.translate(-SX * d, -SY * d); g.fillStyle = col; g.fill(path); g.restore(); if (o.inside) o.inside(g);
    g.lineWidth = thin * 2; g.lineJoin = 'miter'; g.miterLimit = 3; g.strokeStyle = o.ink || C.ink; g.stroke(path); g.restore();
  }
  const lens = (s, a, b) => Math.sin(clamp((s - a) / (b - a)) * Math.PI), shift = (g, x, y, path, ink) => { g.save(); g.translate(x, y); g.fillStyle = ink || C.ink; g.fill(path); g.restore(); };
  /* a gleam is a small blade of its own: cut off square where it begins, a needle where it ends. v how far from the middle, w how broad */
  const gleam = (g, b, a, z, v, w, k, col) => { g.fillStyle = col || C.cream; g.fill(band(b, (s) => { const u = (s - a) / (z - a), h = w * Math.pow(1 - u, 0.8); return [v, v - Math.sign(v) * h]; }, k, a, z)); };

  // ---------------------------------------------------------------- the X
  /* a blade: it lands broad, swells a little and runs out into a needle. The back is straighter than the belly. w how broad, side: 1 the belly is on its left, -1 on its right */
  const blade = (w, side, p = 1.25) => (s) => { const h = Math.pow(1 - s, p) * Math.pow(1 + 6 * s, 0.55) / 1.172; return side > 0 ? [w * 0.56 * h, w * 0.44 * h] : [w * 0.44 * h, w * 0.56 * h]; };
  /* five hands. a: the first cut, from the upper left. b: the second, over it */
  const HANDS = [
    { a: pull([[-41, -45], [-15, -12], [12, 15], [48, 43]], blade(27, -1), [0, 13]), b: pull([[43, -48], [18, -13], [-9, 15], [-48, 44]], blade(26, 1), [14, 0]) },
    { a: pull([[-47, -37], [-14, -11], [15, 12], [46, 46]], blade(24, -1), [0, 13]), b: pull([[34, -51], [18, -13], [-6, 17], [-45, 47]], blade(28, 1), [15, 0]) },
    { a: pull([[-35, -49], [-13, -13], [10, 17], [43, 47]], blade(29, -1), [0, 14]), b: pull([[49, -38], [18, -14], [-12, 9], [-49, 36]], blade(21, 1), [12, 0]) },
    { a: pull([[-46, -38], [-14, -13], [14, 9], [49, 36]], blade(26, -1), [0, 12]), b: pull([[38, -50], [10, -16], [-13, 13], [-38, 48]], blade(27, 1), [14, 0]) },
    { a: pull([[-41, -47], [-4, -14], [19, 12], [42, 48]], blade(23, -1), [0, 13]), b: pull([[46, -44], [21, -10], [-7, 15], [-49, 40]], blade(28, 1), [13, 0]) },
  ];
  /* the dark side and the gleam. side: which bank is the lit one, 1 or -1 */
  const dress = (b, side, k, o, small) => (g) => {
    g.fillStyle = o.ink || C.ink; g.fill(band(b, (s) => [-side * 1.4, -side * lerp(1.02, 0.3, smooth(0.02, 0.36, s) * (1 - smooth(0.5, 0.88, s)))], k));
    if (o.gleam === null) return; const w = o.wet || 0; gleam(g, b, 0.1, (small ? 0.3 : 0.4) + 0.05 * w, side * (0.66 + 0.1 * w), 0.3 + 0.28 * w, k, o.gleam);
  };
  const strokes = (o) => { const h = HANDS[(o.v || 0) % 5], k = o.k === undefined ? 1 : o.k, k1 = clamp(k / 0.46), k2 = clamp((k - 0.54) / 0.46); return { h, k1, k2, A: outline(h.a, k1), B: k2 > 0 ? outline(h.b, k2) : null }; };
  function X(g, o = {}) {
    if (o.k !== undefined && o.k <= 0) return; const { h, k1, k2, A, B } = strokes(o), col = o.col || C.blue, w = { thin: o.thin, thick: o.thick, ink: o.ink }; g.save(); g.scale(FIT, FIT);
    cut(g, A, col, { ...w, inside: (q) => { dress(h.a, 1, k1, o, true)(q); if (B) shift(q, 2, 3.6, B, o.ink); } }); if (B) cut(g, B, col, { ...w, inside: dress(h.b, -1, k2, o) }); g.restore();
  }

  // ---------------------------------------------------------------- the X somebody small has written for you
  /* Wax crayon, pressed hard, crooked, and no line goes where it was meant to. It is blue, so it is yours. Wax keeps the paper under it dry: there is a pale edge round it, and so it can be read on soaked paper and on the yellow as well.
     k 0..1 as far as he is: a stroke, a hop, the other stroke, and the crayon goes. crayon.at(v, k) -> {x, y, up 0..1} where its point is in the meantime. crayon.stub(g, s) the crayon itself, its point at 0,0 */
  /* from where to where, how far the arm swings out on the way, and what the hand does meanwhile: it trembles */
  const kid = (x0, y0, x1, y1, bow, sd) => { const P = [], l = Math.hypot(x1 - x0, y1 - y0), n = Math.round(l / 3), a = -(y1 - y0) / l, b = (x1 - x0) / l; for (let i = 0; i <= n; i++) { const u = i / n, h = bow * Math.sin(u * Math.PI) + 5.4 * noise1(u * 5.2 + sd, sd) + 2.6 * noise1(u * 13 + sd, sd + 5); P.push([lerp(x0, x1, u) + a * h, lerp(y0, y1, u) + b * h]); } return { P, N: normals(P, false) }; };
  const KID = [[kid(-41, -45, 40, 47, 5, 3), kid(43, -37, -46, 38, -6, 8)], [kid(-46, -34, 47, 36, -6, 14), kid(32, -49, -36, 47, 5, 21)], [kid(-38, -46, 44, 41, -5, 27), kid(47, -41, -41, 45, 6, 33)], [kid(-47, -40, 38, 46, 6, 39), kid(41, -48, -47, 33, -4, 44)], [kid(-35, -48, 46, 43, 4, 52), kid(46, -34, -43, 47, 7, 57)]];
  const WAX = { w: 21, body: '#2c50e0', edge: '#1b36c2', bare: '#fffaf0' }, HOP = [0.42, 0.56, 0.93], shaky = (u) => clamp(u + 0.035 * Math.sin(u * 21));      // the first stroke is done, the second begins, it is done
  const told = (k) => [shaky(clamp(k / HOP[0])), k >= 1 ? 1 : shaky(clamp((k - HOP[1]) / (HOP[2] - HOP[1])))], upto = (P, u) => Math.max(2, Math.round(u * P.length));
  const thread = (g, { P, N }, off, wide, col, rough, from, to, sd) => { g.strokeStyle = col; g.lineWidth = wide; g.beginPath(); for (let i = from; i < to; i++) { const z = off + rough * noise1(i * 0.45 + off * 3, sd); g.lineTo(P[i][0] + N[i][0] * z, P[i][1] + N[i][1] * z); } g.stroke(); };
  function wax(g, q, u, sd) {
    const { P, N } = q, e = upto(P, u), w = WAX.w, n = 6, Q = rnd(sd); for (let j = 0; j < n; j++) { const v = (j + 0.5) / n * 2 - 1, from = Math.floor(Q() * 2.6), to = P.length - Math.floor(Q() * 2.6), wide = w / n * Q.range(1.2, 1.7); thread(g, q, v * w * 0.45, wide, j === n - 1 || j === 2 ? WAX.edge : WAX.body, 1.5, from, Math.min(e, to), sd); }
    /* the grain of the paper: where it lies low there is no wax */
    g.fillStyle = WAX.bare; g.beginPath(); for (let i = 1; i < P.length - 1; i++) for (let j = 0; j < 5; j++) { const rim = j > 2, r = Q() < 0.16 ? Q.range(1.9, 2.9) : Q.range(0.7, 1.6), v = rim ? (Q() < 0.5 ? -1 : 1) * Q.range(0.36, 0.56) * w : Q.range(-0.4, 0.4) * w, l = r * Q.range(1, 2.4), hit = Q() < (rim ? 0.42 : 0.34 + 0.34 * noise1(i * 0.22, sd + j)), t = Q.range(-0.5, 0.5); if (!hit || i >= e - 1) continue; const x = P[i][0] + N[i][0] * v, y = P[i][1] + N[i][1] * v, c = N[i][1], d = -N[i][0]; g.moveTo(x - c * l, y - d * l); g.lineTo(x + N[i][0] * r + c * l * t, y + N[i][1] * r + d * l * t); g.lineTo(x + c * l, y + d * l); g.lineTo(x - N[i][0] * r * 0.8, y - N[i][1] * r * 0.8); g.closePath(); } g.fill();
  }
  function crayon(g, o = {}) { const v = (o.v || 0) % 5, u = told(o.k === undefined ? 1 : clamp(o.k)); g.save(); g.scale(0.97, 0.97); g.lineCap = g.lineJoin = 'round'; KID[v].forEach((q, i) => { if (u[i] > 0) thread(g, q, 0, WAX.w + 4, WAX.bare, 1.6, 0, upto(q.P, u[i]), 9 + i); }); KID[v].forEach((q, i) => { if (u[i] > 0) wax(g, q, u[i], 11 + v + 20 * i); }); g.restore(); }
  crayon.at = (v, k) => { const q = KID[v % 5], [a, b] = told(k), end = (s, u) => s.P[Math.min(s.P.length - 1, Math.round(u * (s.P.length - 1)))]; if (k < HOP[0]) { const p = end(q[0], a); return { x: p[0], y: p[1], up: 0 }; } if (k >= HOP[1]) { const p = end(q[1], b); return { x: p[0], y: p[1], up: clamp((k - HOP[2]) / (1 - HOP[2])) }; } const u = smooth(0, 1, (k - HOP[0]) / (HOP[1] - HOP[0])), p = end(q[0], 1), r = end(q[1], 0); return { x: lerp(p[0], r[0], u), y: lerp(p[1], r[1], u), up: Math.sin(u * Math.PI) * 0.5 }; };
  const STUB = [[[0, 0], [6.5, -13], [6.5, -54], [-6.5, -54], [-6.5, -13]], [[6.5, -20], [6.5, -46], [-6.5, -46], [-6.5, -20]], [[6.5, -13], [6.5, -54], [2.6, -54], [2.6, -9]]].map((q) => poly(q));
  crayon.stub = (g, s = 1) => { g.save(); g.rotate(0.62); g.scale(s, s); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke(STUB[0]); g.fillStyle = WAX.body; g.fill(STUB[0]); g.fillStyle = C.cream; g.fill(STUB[1]); g.fillStyle = C.ink; g.fillRect(-6.5, -47, 13, 2.2); g.fillRect(-6.5, -21, 13, 2.2); g.fill(STUB[2]); g.restore(); };

  // ---------------------------------------------------------------- the O
  /* one pull all the way round, against the clock, a hair where it begins. By the time it is back it is so fat that it can bite its own tail */
  function ring(rx, ry, tilt, from, fat, seed, over = 0.42) {
    const q = [], n = 96, turn = TAU + over; for (let i = 0; i <= n; i++) { const u = i / n, a = from - turn * u, c = Math.cos(a) * rx, s = Math.sin(a) * ry, z = 1 + 0.035 * noise1(u * 3.4, seed) - 0.05 * (1 - smooth(0, 0.16, u)); q.push([(c * Math.cos(tilt) - s * Math.sin(tilt)) * z, (c * Math.sin(tilt) + s * Math.cos(tilt)) * z]); }
    const b = pull(q, (s) => { const w = fat * Math.pow(smooth(-0.1, 0.72, s), 0.9) * (1 - 0.1 * smooth(0.84, 1, s)); return [w * 0.42, w * 0.58]; }); b.end = head(b, b.n - 1, 0); return b;
  }
  /* The end of the pull at point i is a head: two teeth, and between them black. gape 0 shut .. 1 wide open. all: as far as it goes, open where it comes out of the rest. ink: the part of it that has to be laid down new. mouth: a window for the shadow it throws */
  function head(b, i, gape) {
    const N = b.N[i], T = [-N[1], N[0]], c = b.A[i], w = b.W[i], P = (x, y) => [c[0] + T[0] * x + N[0] * y, c[1] + T[1] * x + N[1] * y], back = (d) => { let j = i; while (j > 0 && (b.S[i] - b.S[j]) * b.len < d) j--; return j; };
    const hinge = (x, y, v, turn) => { const s = Math.sin(turn), q = Math.cos(turn), X = x + 4, Y = y - v; return P(X * q - Y * s - 4, X * s + Y * q + v); }, inn = (x, y) => hinge(x, w[0] * y, w[0] * 0.55, gape * 0.54), out = (x, y) => hinge(x, -w[1] * y, -w[1] * 0.6, -gape * 0.6);
    const teeth = [inn(7 + gape * 4, 1 + gape * 0.12), inn(13 + gape * 4, 0.34 + gape * 0.16), inn(1, 0.1), P(-3 - gape * 2, -w[1] * 0.1), out(1.5, 0.3), out(15 + gape * 5, 0.55), out(6 + gape * 6, 1.02 + gape * 0.16)];
    const part = (from) => { const q = []; for (let j = from; j <= i; j++) q.push(at(b, j, 1)); q.push(...teeth); for (let j = i; j >= from; j--) q.push(at(b, j, -1)); return poly(q, true); }, m = back(24), M = [], R = 22, Q = (j, s, t = 0) => [b.A[j][0] + b.N[j][0] * s + T[0] * t, b.A[j][1] + b.N[j][1] * s + T[1] * t]; for (let j = m; j <= i; j++) M.push(Q(j, R)); M.push(Q(i, R, 26), Q(i, -R, 26)); for (let j = i; j >= m; j--) M.push(Q(j, -R));
    return { i, neck: back(16), all: part(back(66)), ink: part(back(42)), mouth: poly(M) };
  }
  const RINGS = [ring(32, 34, -0.25, -1.0, 23, 1), ring(34, 31, -0.35, -1.25, 22, 2), ring(30, 35, 0.15, -0.8, 23, 3), ring(33, 33, -0.1, -1.45, 21, 4), ring(35, 32, 0.25, -0.95, 24, 5)];
  /* k: up to BITE it is a stroke like any other and ends in a point. Then it opens its mouth, runs home and snaps */
  const BITE = 0.56;
  function O(g, o = {}) {
    const b = RINGS[(o.v || 0) % 5], k = o.k === undefined ? 1 : clamp(o.k), w = { thin: o.thin, thick: o.thick, ink: o.ink }, col = o.col || C.red; if (k <= 0) return; g.save(); g.scale(FIT, FIT);
    const run = clamp((k - BITE) / (1 - BITE)), i = run > 0 ? Math.round(lerp(0.66, 1, run) * (b.n - 1)) : 0, H = k >= 1 ? b.end : run > 0 ? head(b, i, smooth(0, 0.25, run) * (1 - smooth(0.82, 1, run))) : null, kk = run > 0 ? 1 : k / BITE * 0.62, s1 = H ? b.S[H.i] : 1;
    const dark = (q) => { q.fillStyle = o.ink || C.ink; q.fill(band(b, (s) => { const a = Math.sin(clamp((s - 0.3) / 0.5) * Math.PI); return [-1.4, -lerp(1.06, 0.3, Math.sqrt(Math.max(0, a)))]; }, kk, 0.3, Math.min(0.8, s1))); };
    let body = outline(b, kk); if (H && H.i < b.n - 1) { const q = []; for (let j = 0; j <= H.neck; j++) q.push(at(b, j, 1)); for (let j = H.neck; j >= 0; j--) q.push(at(b, j, -1)); body = poly(q); }
    cut(g, body, col, { ...w, inside: (q) => { if (H) { q.save(); q.clip(H.mouth); shift(q, 1, 3, H.all, o.ink); q.restore(); } dark(q); } }); if (H) { cut(g, H.all, col, { ...w, body: H.ink, inside: dark }); g.save(); g.clip(body); dark(g); g.restore(); }
    if (o.gleam !== null && s1 > 0.88 && H) gleam(g, b, Math.max(0.8, s1 - 0.2), s1 - 0.035, -0.66, 0.32 + 0.2 * (o.wet || 0), 1, o.gleam); g.restore();
  }

  // ---------------------------------------------------------------- what they could do, and what they dare to do
  /* Not an O yet: how the hand that inked all this draws first, in red pencil. It is the very O they would write there (give it the same v), and its mouth is still open. It chews.
     So pale always means: not really there. A pale X is gone, a pale O has not come yet */
  function redPencil(g, o = {}) { const t = o.t || 0, b = 1 + 0.05 * Math.pow(Math.max(0, Math.sin(t * 4.2)), 3); g.save(); g.scale(b, b); O(g, { v: o.v || 0, k: 0.905 + 0.035 * Math.sin(t * 6.5), col: C.blush, ink: C.red, thin: 2, thick: 3.8, gleam: null }); g.restore(); }
  /* their O right over one of your X's. The X goes pale and is knocked crooked, the O is pressed so hard that the ink jumps */
  function over(g, o = {}) {
    const k = o.k === undefined ? 1 : o.k, v = o.v || 0, u = smooth(0.3, 0.62, k); g.save(); g.rotate(-0.13 * u); X(g, u < 0.5 ? { v } : { v, col: C.faded, ink: C.fadedInk, gleam: null, thin: 1.6, thick: 3.4 }); g.restore();
    O(g, { v: v + 1, k: clamp(k / 0.85), thick: 6.2, thin: 2.8 }); if (k > 0.8) { const s = smooth(0.8, 0.95, k); [[-1.12, 9, 4.4], [-0.78, 15, 6.4], [-0.42, 8, 4]].forEach(([a, l, w]) => { const P = (r, h) => [Math.cos(a) * r, Math.sin(a) * r, h], r = 40 + 5.5 * s; line(g, [P(r, 0.3), P(r + l * 0.34, w), P(r + l * s, 0.3)], C.ink, 1); }); }
  }

  // ---------------------------------------------------------------- ink in the paper
  /* The paper drinks from below: one layer stands a third high, two layers two thirds, three layers fill the square. So an X that stands there hides nothing: what is blue between its legs, beside it and above it can be counted.
     Every surface is one cut that runs up into a crest and falls off behind it. h the height of the surface, seed which one */
  const surface = (h, seed) => { const R = rnd(seed * 31 + 7), flip = R() < 0.5 ? -1 : 1, c = R.range(8, 26), up = R.range(8, 11), y = 50 - h, X = (x) => x * flip; return [{ x: X(-50), y: y + R.range(1, 5), c: true }, { x: X(-18), y: y + R.range(4, 7) }, { x: X(c), y: y - up, c: true }, { x: X(c + 6), y: y + R.range(1, 3) }, { x: X(50), y: y + R.range(-3, 1), c: true }]; };
  const water = (h, seed) => poly(sample(surface(h, seed), false, 3).concat([[50 * (rnd(seed * 31 + 7)() < 0.5 ? -1 : 1), 50], [50 * (rnd(seed * 31 + 7)() < 0.5 ? 1 : -1), 50]]));
  const POOLS = [], pool = (seed) => { const i = Math.abs(seed | 0) % 6; return POOLS[i] || (POOLS[i] = [water(33, i + 1), water(68, i + 1), water(33, i + 9), water(70, i + 9)]); };
  function soak(g, n, o = {}) {
    const p = pool(o.seed || 0), put = (path, col) => { g.fillStyle = col; g.fill(path); }; if (n <= 0) return; if (n === 1) return put(p[0], C.wet[0]); if (n === 2) { put(p[1], C.wet[0]); put(p[2], C.wet[1]); return; }
    g.fillStyle = C.wet[1]; g.fillRect(-50, -50, 100, 100); put(p[3], C.wet[2]); line(g, [[-42, -22, 0.6], [-41, -41, 5, true], [-22, -42, 0.6]], C.cream, 1);
  }

  // ---------------------------------------------------------------- ready to go
  /* a yellow edge round the whole of it, and a flash that runs down the blades about once in a second and a half */
  const fat = (b, e) => { const n = b.n - 1, T = [-b.N[n][1], b.N[n][0]], T0 = [-b.N[0][1], b.N[0][0]], [l, r] = b.from, q = [], P = (i, v) => { const c = at(b, i, v), h = e * Math.min(1, (1 - b.S[i]) * 5 + 0.12) * v; return [c[0] + b.N[i][0] * h, c[1] + b.N[i][1] * h]; }, back = (c) => [c[0] - T0[0] * e, c[1] - T0[1] * e]; q.push(back(P(l, 1))); for (let i = l; i < n; i++) q.push(P(i, 1)); q.push([b.A[n][0] + T[0] * e * 1.6, b.A[n][1] + T[1] * e * 1.6]); for (let i = n - 1; i >= r; i--) q.push(P(i, -1)); q.push(back(P(r, -1))); return poly(q); };
  const halo = (g, v) => { const h = HANDS[v % 5]; g.save(); g.scale(FIT, FIT); for (const [e, col] of [[8.6, C.ink], [6, C.yellow]]) { g.fillStyle = col; g.fill(fat(h.a, e)); g.fill(fat(h.b, e)); } g.restore(); };
  const glint = (g, path, x0, y0, x1, y1, u, w, col = C.cream) => { if (u <= 0 || u >= 1) return; const x = lerp(x0, x1, u), y = lerp(y0, y1, u), l = Math.hypot(x1 - x0, y1 - y0), a = (x1 - x0) / l, b = (y1 - y0) / l; g.save(); g.clip(path); g.fillStyle = col; for (const [d, h] of [[0, w], [w * 0.95, w * 0.28]]) { g.beginPath(); const L = 60, s = 0.45, c = [x - a * d, y - b * d]; for (const [i, j] of [[0, -L], [h, -L], [h, L], [0, L]]) g.lineTo(c[0] + a * (i + j * s) - b * j, c[1] + b * (i + j * s) + a * j); g.fill(); } g.restore(); };
  const flash = (t) => ((t % 1.5) + 1.5) % 1.5 / 0.42;
  function lit(g, o = {}) {
    const t = o.t || 0, v = o.v || 0; if (!o.bare) halo(g, v); X(g, { v, wet: 1 }); const u = o.bare ? 0 : flash(t); if (u > 0 && u < 1) { const { h, A, B } = strokes({ v }); g.save(); g.scale(FIT, FIT); const e = (b, path) => glint(g, path, b.A[0][0], b.A[0][1], b.A[b.n - 1][0], b.A[b.n - 1][1], u, 9); e(h.b, B); g.restore(); }
  }
  /* One long blade under all of its squares. It leaves the square where the line begins with a slanted cut and ends in a point: the back stays straight, the belly comes up to it */
  function spear(p, q, z, fat = 0.32) {
    const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, diag = Math.abs(ux * uy) > 0.1 ? 1.18 : 1, a = 0.45 * z * diag, w = fat * z, L = l + a * 2, P = (s, v) => [p[0] - ux * a + ux * s - uy * v, p[1] - uy * a + uy * s + ux * v], up = ux - uy * 0.2 >= 0 ? 1 : -1, tip = z * 0.95;
    const pts = [[0, -w * 0.86], [L * 0.45, -w * 1.02], [L, -w * 0.5]].map(([s, v]) => ({ s, v: v * up })), low = [[L - tip * 0.42, w * 0.5], [L - tip, w * 0.98], [L * 0.4, w * 1.04], [z * 0.17, w * 0.9]].map(([s, v]) => ({ s, v: v * up })), pt = (e, c) => { const r = P(e.s, e.v); return { x: r[0], y: r[1], c }; };
    const gl = (e, v, h, c) => [...P(e, v * w * up), h, c]; return { gleam: [gl(z * 0.24, -0.7, 0.062, true), gl(Math.min(L * 0.5, z * 1.3), -0.8, 0.045), gl(Math.min(L * 0.72, z * 2.3), -0.84, 0.006)], path: poly(sample([pt(pts[0], true), pt(pts[1]), pt(pts[2], true), pt(low[0]), pt(low[1]), pt(low[2]), pt(low[3], true)], true, z * 0.05)), a: P(0, 0), b: P(L, 0) };
  }
  const ready = (g, pts, o = {}) => ready.all(g, [pts], o);
  /* lines: each a list of the middles of its squares. k 0..1: it shoots out of its first square */
  ready.all = (g, lines, o = {}) => {
    const z = o.unit || 100, k = o.k === undefined ? 1 : o.k, u = flash(o.t || 0); if (k <= 0) return;
    lines.forEach((l) => { const a = l[0], e = l[l.length - 1], s = spear(a, [lerp(a[0], e[0], Math.max(k, 0.02)), lerp(a[1], e[1], Math.max(k, 0.02))], z, o.fat); cut(g, s.path, C.yellow, { thin: z * 0.018, thick: z * 0.07 }); line(g, s.gleam.map((q) => [q[0], q[1], q[2] * z, q[3]]), C.cream, 1); if (k >= 1 && o.flash !== false) glint(g, s.path, s.a[0], s.a[1], s.b[0], s.b[1], u, z * 0.2); });
  };

  BT.Marx = { C, X, O, crayon, redPencil, over, soak, lit, ready, glint, flash, pull, outline, band, cut, gleam, line, HANDS, RINGS, FIT };
})(window.BT = window.BT || {});

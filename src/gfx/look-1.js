/* TIC TAC GO: the marks, the ink in the paper and the paper itself, by brush. Plain functions on a canvas context. One square is 100 units, 0,0 its middle. Needs BT.Ink and nothing else.
     X(g, {v 0..4 which hand, k 0..1 as far as it is written, wet 0..2 how wet the paper under it is, or 3: it lies on the yellow})      O(g, {v, k, wet})
     crayon(g, {v, k})   an X that a five-year-old has written for you
     redPencil(g, {v, t, wet})   they can finish here next: the O they would write, in red pencil      soak(g, n 1.., {seed})   what has soaked into the paper, multiplied onto it. soak.ahead() -> jobs      lit(g, {v})   an X on the yellow
     ready.all(g, [[[x, y], ...], ...], {k, unit, fat})   the yellow stroke under a line that is ready: the middles of its squares, unit the side of a square, k 0..1 it shoots out, fat: half its width, in squares. After the grid, before the marks
     ready.dab(g, x, y, unit, seed)   the same paint on one square      swipe(g, a, b, {w, col, seed, k})   any such stroke, from a to b
     body(g, strokes, [colour, dark, light], {..})   how every stroke of ink on the page is laid down, and breath(g, strokes, colour, seed) what the paper drinks of it: marks.js asks for both as well      col, ink, and light: null   other colours, and then nothing round it: a shape for somebody else's ground
     sheet.*   the paper: see down there
   How it is done: a stroke is a middle line with a width at every point (pull). Under it lies what the paper has drunk, then a hair of bare paper, because wet ink pushes the page's own dirt away; then the ink, darker where it has run to its edges, a few lighter hairs along it,
   and where the brush runs dry the paper shows between the bristles. All of it is shapes: no blur, no filter. Whoever keeps the picture lets the paper eat its edge (Ink.inkEdge) */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, { TAU, clamp, lerp, smooth, noise1, rnd, sample, normals, canvas } = Ink;
  const C = { ink: '#14100f', blue: '#1729b4', blueDeep: '#0b1470', blueLight: '#4a63f2', red: '#d3231b', redDeep: '#8d0f10', redLight: '#ff5f45', yellow: '#ffc914', amber: '#e79a00', lemon: '#ffe680', paper: '#f7f1e3', cream: '#fffaf0', blush: '#f4b9a8' };
  const BLUES = [C.blue, C.blueDeep, C.blueLight], REDS = [C.red, C.redDeep, C.redLight];

  // ---------------------------------------------------------------- the brush
  /* one pull: its middle line q (every 2 units), the normals N, and its two banks L and R, which tremble a little. rough: how much */
  function pull(str, seed, rough = 1) {
    const q = sample(Ink.pts(str), false, 2), N = normals(q, false), n = q.length, L = new Float32Array(n * 2), R = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const w = q[i][2] * 0.5, e = Math.min(1, w * 0.3) * rough, a = w + e * (noise1(i * 0.19, seed) * 1.5 + noise1(i * 0.8, seed + 9) * 0.45), b = w + e * (noise1(i * 0.19, seed + 40) * 1.5 + noise1(i * 0.8, seed + 49) * 0.45);
      L[i * 2] = q[i][0] + N[i][0] * a; L[i * 2 + 1] = q[i][1] + N[i][1] * a; R[i * 2] = q[i][0] - N[i][0] * b; R[i * 2 + 1] = q[i][1] - N[i][1] * b;
    }
    return { q, N, n, L, R, seed };
  }
  /* the first k of it, with a round wet tip */
  function trace(p, s, k = 1) {
    const e = Math.max(1, Math.round(k * (s.n - 1))); p.moveTo(s.L[0], s.L[1]); for (let i = 1; i <= e; i++) p.lineTo(s.L[i * 2], s.L[i * 2 + 1]);
    if (k < 1) { const a = s.q[e], N = s.N[e], w = a[2] * 0.55; p.quadraticCurveTo(a[0] + N[0] * w - N[1] * w * 1.8, a[1] + N[1] * w + N[0] * w * 1.8, s.R[e * 2], s.R[e * 2 + 1]); }
    for (let i = e; i >= 0; i--) p.lineTo(s.R[i * 2], s.R[i * 2 + 1]); const a = s.q[0], N = s.N[0], w = a[2] * 0.34, x = a[0] + N[1] * w, y = a[1] - N[0] * w; p.lineTo(x - N[0] * w * 0.9, y - N[1] * w * 0.9); p.lineTo(x + N[1] * w * 0.35 + N[0] * w * 0.1, y - N[0] * w * 0.35 + N[1] * w * 0.1); p.lineTo(x + N[0] * w * 1.1, y + N[1] * w * 1.1); p.closePath(); return p;
  }
  /* a hair that runs along a stroke: from a to b (0..1), at side -1..1 of it, with a share of its width, a needle at both ends */
  function hair(p, s, a, b, side, share, seed) {
    const i0 = Math.max(0, Math.floor(a * (s.n - 1))), i1 = Math.min(s.n - 1, Math.floor(b * (s.n - 1))), m = i1 - i0, step = m > 24 ? 2 : 1; if (m < 2) return p;
    const at = (i, d) => { const w = s.q[i][2] * 0.5, u = (i - i0) / m, k = side * w + d * share * w * Math.sin(Math.PI * clamp(u, 0.03, 0.97)) * (1 + 0.4 * noise1(i * 0.5, seed)); return [s.q[i][0] - s.N[i][0] * k, s.q[i][1] - s.N[i][1] * k]; };
    p.moveTo(...at(i0, 1)); for (let i = i0 + step; i < i1; i += step) p.lineTo(...at(i, 1)); p.lineTo(...at(i1, 1)); for (let i = i1; i > i0; i -= step) p.lineTo(...at(i, -1)); p.lineTo(...at(i0, -1)); p.closePath(); return p;
  }
  /* what runs on where the brush has left the paper: single bristles, a little fanned out */
  function tail(p, s, n, long) {
    const R = rnd(s.seed * 7 + 3), e = s.n - 1, j = Math.max(0, e - 9), a = s.q[j], T = [s.q[e][0] - a[0], s.q[e][1] - a[1]], l = Math.hypot(T[0], T[1]) || 1, x = T[0] / l, y = T[1] / l, w = a[2] * 0.5;
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1 + R.range(-0.15, 0.15), h = R.range(0.5, 1.25), L = l + long * R.range(-0.3, 1) * (1 - 0.35 * u * u), X = a[0] - y * w * u, Y = a[1] + x * w * u, fx = x - y * u * 0.1, fy = y + x * u * 0.1; p.moveTo(X + y * h, Y - x * h); p.lineTo(X + fx * L, Y + fy * L); p.lineTo(X - y * h, Y + x * h); p.closePath(); } return p;
  }
  /* everything about a stroke that does not change is worked out once. dry: how much of its end has run out of ink */
  function dress(s, dry = 0.42, slits = 7) {
    if (s.path) return s; const R = rnd(s.seed * 3 + 1), P = () => new Path2D(); s.path = trace(P(), s); if (dry) tail(s.path, s, 5, 9); s.light = P(); s.dark = P(); s.dry = P(); s.wet = P();
    hair(s.light, s, 0.08, 0.72, 0.4, 0.22, s.seed); for (let i = 0; i < 3; i++) hair(s.light, s, R.range(0.05, 0.4), R.range(0.6, 0.95), R.range(-0.5, 0.7), R.range(0.04, 0.09), s.seed + i);
    hair(s.dark, s, 0.02, 0.97, -0.74, 0.34, s.seed + 20); for (let i = 0; i < 4; i++) hair(s.dark, s, R.range(0.05, 0.5), R.range(0.6, 1), R.range(-0.6, 0.75), R.range(0.04, 0.1), s.seed + 21 + i);
    for (let i = 0; i < slits; i++) { const u = (i + 0.5) / slits * 2 - 1; hair(s.dry, s, lerp(1 - dry, 0.84, R()), R.range(0.9, 1), u * 0.86 + R.range(-0.08, 0.08), R.range(0.05, 0.13), s.seed + i + 5); } hair(s.wet, s, 0.1, 0.3, 0.62, 0.1, s.seed + 60); return s;
  }
  /* strokes on paper, in their order. k: so far the last of them has come (the others are finished). rim: how broad the bare paper round them is, hair by hair more where it has to hold against wet paper */
  function body(g, list, cols = BLUES, o = {}) {
    const [col, dark, light] = cols, ks = list.map((s, i) => (o.ks ? o.ks[i] : 1)), paths = list.map((s, i) => { dress(s, o.dry, o.slits); return ks[i] >= 1 ? s.path : trace(new Path2D(), s, ks[i]); }), rim = o.rim === undefined ? 2.2 : o.rim; g.save(); g.lineJoin = 'round';
    if (rim > 3) { g.save(); g.translate(1, 1.5); g.strokeStyle = 'rgba(24,17,14,.62)'; g.lineWidth = rim * 2 + 1.7; const all = new Path2D(); paths.forEach((p) => all.addPath(p)); g.stroke(all); g.restore(); }      // on white paper a white rim is none without its shadow
    if (rim) { g.strokeStyle = C.cream; g.lineWidth = rim * 2; for (const p of paths) { if (rim > 3) g.stroke(p); g.save(); g.translate(1.1, 1.5); g.stroke(p); g.restore(); } if (rim < 3) { g.save(); g.translate(-1.5, -1.6); g.fillStyle = 'rgba(40,26,20,.34)'; for (const p of paths) g.fill(p); g.restore(); } }
    list.forEach((s, i) => {
      const p = paths[i]; g.save(); g.clip(p); g.fillStyle = col; g.fill(p); g.fillStyle = dark; g.globalAlpha = 0.5; g.fill(s.dark); g.globalAlpha = 1; g.strokeStyle = dark; g.lineWidth = o.edge || 3.6; g.stroke(p); g.fillStyle = light; g.fill(s.light); if (o.dry !== 0) { g.fillStyle = rim ? C.cream : light; g.fill(s.dry); } if (o.gleam !== false && rim) { g.fillStyle = C.cream; g.fill(s.wet); } if (o.more) o.more(s, i); g.restore();
    }); g.restore();
  }
  /* A mark for somebody else's ground (a card, a badge, one flat colour): the strokes and nothing round them */
  const plain = (g, list, ks, col, ink) => { const paths = list.map((s, i) => { dress(s); return ks[i] >= 1 ? s.path : trace(new Path2D(), s, ks[i]); }); g.lineJoin = 'round'; paths.forEach((p) => { g.save(); g.clip(p); g.fillStyle = col; g.fill(p); if (ink && ink !== col) { g.strokeStyle = ink; g.lineWidth = 5; g.stroke(p); } g.restore(); }); };
  const drops = (p, x, y, dir, spread, dist, n, size, seed) => { const R = rnd(seed); for (let i = 0; i < n; i++) { const a = dir + (R() - 0.5) * spread, d = dist * (0.25 + 0.75 * R()), r = 0.7 + size * Math.pow(R(), 2), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; p.moveTo(X + r, Y); p.ellipse(X, Y, r * (1 + 0.5 * R()), r, a, 0, TAU); } return p; };
  const WET = [2.2, 2.2, 5, 4.2, 1.2];      // the bare paper round a mark: on dry and on damp paper, soaked through, on the yellow, and where somebody else is going to lay a rim round all of it

  // ---------------------------------------------------------------- the X
  /* five hands. Two pulls each, from the upper left and then from the upper right: it lands, swells, gets thin where it is fast, and runs dry */
  const HANDS = [
    ['-35,-37,12.5 -28,-30,18 -8,-8,14 13,13,16.5 31,32,13.5 41,43,7', '35,-38,11.5 28,-31,18.5 5,-4,14.5 -17,20,17 -33,37,13.5 -42,46,7'], ['-31,-41,12 -25,-33,17.5 -7,-8,13.5 11,15,16 27,35,13.5 35,46,6.5', '40,-33,11 32,-26,18.5 5,-4,14.5 -18,15,16.5 -36,30,13 -45,38,6.5'],
    ['-41,-32,12 -33,-25,17.5 -9,-6,14 15,13,16.5 34,29,13.5 44,38,7', '32,-41,11.5 25,-33,18.5 3,-4,14 -13,19,17 -28,38,13 -35,46,6.5'], ['-37,-38,12.5 -30,-29,18 -7,-7,13.5 16,11,16 33,29,13.5 41,41,7', '38,-36,11.5 31,-29,18 7,-1,14 -13,21,17 -32,35,13 -43,42,6.5'],
    ['-39,-39,12 -32,-32,18.5 -9,-9,14 12,15,17 32,35,13 42,45,6.5', '35,-43,11.5 28,-35,18.5 5,-4,14 -18,19,18 -36,35,13.5 -45,43,7'],
  ].map((h, v) => h.map((s, i) => pull(s, v * 5 + i + 1))), HALO = HANDS.map((h, v) => drank(h, v * 9 + 80));
  /* what the paper has drunk on the way: a pale breath of the same ink round the strokes, in two steps, so that it has no edge */
  function drank(list, seed) {
    return [[2.2, 0], [5, 7]].map(([d, o]) => { const p = new Path2D(); for (const s of list) { const n = s.n, far = (i, q) => s.q[i][2] * 0.5 + d + d * 0.5 * noise1(i * 0.21, seed + q) + d * 0.9 * Math.pow(Math.max(0, noise1(i * 0.62, seed + q + 4)), 2), P = []; for (let i = 0; i < n; i++) { const w = far(i, o), q = s.q[i], N = s.N[i]; P.push([q[0] + N[0] * w, q[1] + N[1] * w]); } for (let i = n - 1; i >= 0; i--) { const w = far(i, o + 50), q = s.q[i], N = s.N[i]; P.push([q[0] - N[0] * w, q[1] - N[1] * w]); } P.forEach((a, i) => (i ? p.lineTo(a[0], a[1]) : p.moveTo(a[0], a[1]))); p.closePath(); } return p; });
  }
  const AIR = new Map(), breath = (g, list, col, seed) => { const s = list[0], key = s.seed + '/' + s.n + '/' + s.L[0].toFixed(2); let L = AIR.get(key); if (!L) AIR.set(key, (L = drank(list, seed))); stained(g, L, col); };
  const stained = (g, L, col) => { g.save(); g.fillStyle = col; g.globalAlpha = 0.085; L.forEach((p) => g.fill(p)); g.restore(); };
  const SPILT = HANDS.map((h, v) => drops(drops(new Path2D(), h[1].q[h[1].n - 1][0] + 2, h[1].q[h[1].n - 1][1] - 1, 2.4, 1.3, 9, 4, 1.7, v + 3), h[0].q[h[0].n - 1][0], h[0].q[h[0].n - 1][1], 0.9, 1.1, 8, 2, 1.1, v + 30));
  function X(g, o = {}) {
    const k = o.k === undefined ? 1 : o.k, v = (o.v || 0) % 5, h = HANDS[v], k1 = clamp(k / 0.46), k2 = clamp((k - 0.54) / 0.46), list = k2 > 0 ? h : h.slice(0, 1), wet = o.wet || 0; if (k <= 0) return; if (o.col) return plain(g, list, [k1, k2], o.col, o.ink);
    if (k >= 1 && wet < 2) { stained(g, HALO[v], C.blue); g.fillStyle = C.blue; g.fill(SPILT[v]); } body(g, list, BLUES, { ks: [k1, k2], rim: WET[wet] });
  }

  // ---------------------------------------------------------------- the X somebody small has written for you
  /* Wax crayon, pressed hard, crooked, and no line goes where it was meant to. It is blue, so it is yours. Wax keeps the paper under it dry: there is a pale edge round it, and so it can be read on soaked paper and on the yellow as well.
     k 0..1 as far as he is: a stroke, a hop, the other stroke, and the crayon goes. crayon.at(v, k) -> {x, y, up 0..1} where its point is in the meantime. crayon.stub(g, s) the crayon itself, its point at 0,0. crayon.line(g, points, w) whatever else he draws */
  /* from where to where, how far the arm swings out on the way, and what the hand does meanwhile: it trembles */
  const kid = (x0, y0, x1, y1, bow, sd) => { const P = [], l = Math.hypot(x1 - x0, y1 - y0), n = Math.round(l / 3), a = -(y1 - y0) / l, b = (x1 - x0) / l; for (let i = 0; i <= n; i++) { const u = i / n, h = bow * Math.sin(u * Math.PI) + 5.4 * noise1(u * 5.2 + sd, sd) + 2.6 * noise1(u * 13 + sd, sd + 5); P.push([lerp(x0, x1, u) + a * h, lerp(y0, y1, u) + b * h]); } return { P, N: normals(P, false) }; };
  const KID = [[kid(-41, -45, 40, 47, 5, 3), kid(43, -37, -46, 38, -6, 8)], [kid(-46, -34, 47, 36, -6, 14), kid(32, -49, -36, 47, 5, 21)], [kid(-38, -46, 44, 41, -5, 27), kid(47, -41, -41, 45, 6, 33)], [kid(-47, -40, 38, 46, 6, 39), kid(41, -48, -47, 33, -4, 44)], [kid(-35, -48, 46, 43, 4, 52), kid(46, -34, -43, 47, 7, 57)]];
  const WAX = { w: 21, body: '#2c50e0', edge: '#1b36c2', bare: '#fffaf0' }, HOP = [0.42, 0.56, 0.93], shaky = (u) => clamp(u + 0.035 * Math.sin(u * 21));      // the first stroke is done, the second begins, it is done
  const told = (k) => [shaky(clamp(k / HOP[0])), k >= 1 ? 1 : shaky(clamp((k - HOP[1]) / (HOP[2] - HOP[1])))], upto = (P, u) => Math.max(2, Math.round(u * P.length));
  const thread = (g, { P, N }, off, wide, col, rough, from, to, sd) => { g.strokeStyle = col; g.lineWidth = wide; g.beginPath(); for (let i = from; i < to; i++) { const z = off + rough * noise1(i * 0.45 + off * 3, sd); g.lineTo(P[i][0] + N[i][0] * z, P[i][1] + N[i][1] * z); } g.stroke(); };
  function wax(g, q, u, sd, K = WAX) {
    const { P, N } = q, e = upto(P, u), w = K.w, n = 6, fine = w > 15 ? 1 : w / 15, Q = rnd(sd); for (let j = 0; j < n; j++) { const v = (j + 0.5) / n * 2 - 1, from = Math.floor(Q() * 2.6), to = P.length - Math.floor(Q() * 2.6), wide = w / n * Q.range(1.2, 1.7); thread(g, q, v * w * 0.45, wide, j === n - 1 || j === 2 ? K.edge : K.body, w > 15 ? 1.5 : 0.8, from, Math.min(e, to), sd); }
    /* the grain of the paper: where it lies low there is no wax */
    g.fillStyle = WAX.bare; g.beginPath(); for (let i = 1; i < P.length - 1; i++) for (let j = 0; j < 5; j++) { const rim = j > 2, r = (Q() < 0.16 ? Q.range(1.9, 2.9) : Q.range(0.7, 1.6)) * fine, v = rim ? (Q() < 0.5 ? -1 : 1) * Q.range(0.36, 0.56) * w : Q.range(-0.4, 0.4) * w, l = r * Q.range(1, 2.4), hit = Q() < (rim ? 0.42 : 0.34 + 0.34 * noise1(i * 0.22, sd + j)) * fine, t = Q.range(-0.5, 0.5); if (!hit || i >= e - 1) continue; const x = P[i][0] + N[i][0] * v, y = P[i][1] + N[i][1] * v, c = N[i][1], d = -N[i][0]; g.moveTo(x - c * l, y - d * l); g.lineTo(x + N[i][0] * r + c * l * t, y + N[i][1] * r + d * l * t); g.lineTo(x + c * l, y + d * l); g.lineTo(x - N[i][0] * r * 0.8, y - N[i][1] * r * 0.8); g.closePath(); } g.fill();
  }
  function crayon(g, o = {}) { const v = (o.v || 0) % 5, u = told(o.k === undefined ? 1 : clamp(o.k)); g.save(); g.scale(0.97, 0.97); g.lineCap = g.lineJoin = 'round'; KID[v].forEach((q, i) => { if (u[i] > 0) thread(g, q, 0, WAX.w + 4, WAX.bare, 1.6, 0, upto(q.P, u[i]), 9 + i); }); KID[v].forEach((q, i) => { if (u[i] > 0) wax(g, q, u[i], 11 + v + 20 * i); }); g.restore(); }
  crayon.at = (v, k) => { const q = KID[v % 5], [a, b] = told(k), end = (s, u) => s.P[Math.min(s.P.length - 1, Math.round(u * (s.P.length - 1)))]; if (k < HOP[0]) { const p = end(q[0], a); return { x: p[0], y: p[1], up: 0 }; } if (k >= HOP[1]) { const p = end(q[1], b); return { x: p[0], y: p[1], up: clamp((k - HOP[2]) / (1 - HOP[2])) }; } const u = smooth(0, 1, (k - HOP[0]) / (HOP[1] - HOP[0])), p = end(q[0], 1), r = end(q[1], 0); return { x: lerp(p[0], r[0], u), y: lerp(p[1], r[1], u), up: Math.sin(u * Math.PI) * 0.5 }; };
  /* any other line in wax, in red if nobody says anything else: P its points, about 3 apart, w how broad */
  crayon.line = (g, P, w, sd = 3, K = { body: '#dc3026', edge: '#b31c18' }) => { const q = { P, N: normals(P, false) }; g.save(); g.lineCap = g.lineJoin = 'round'; thread(g, q, 0, w + 3.4, WAX.bare, 0.8, 0, P.length, sd); wax(g, q, 1, sd, { w, body: K.body, edge: K.edge }); g.restore(); };
  const STUB = [[[0, 0], [6.5, -13], [6.5, -54], [-6.5, -54], [-6.5, -13]], [[6.5, -20], [6.5, -46], [-6.5, -46], [-6.5, -20]], [[6.5, -13], [6.5, -54], [2.6, -54], [2.6, -9]]].map((q) => { const p = new Path2D(); q.forEach((a, i) => (i ? p.lineTo(a[0], a[1]) : p.moveTo(a[0], a[1]))); p.closePath(); return p; });
  crayon.stub = (g, s = 1) => { g.save(); g.rotate(0.62); g.scale(s, s); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke(STUB[0]); g.fillStyle = WAX.body; g.fill(STUB[0]); g.fillStyle = C.cream; g.fill(STUB[1]); g.fillStyle = C.ink; g.fillRect(-6.5, -47, 13, 2.2); g.fillRect(-6.5, -21, 13, 2.2); g.fill(STUB[2]); g.restore(); };

  // ---------------------------------------------------------------- the O
  /* five hands. One pull all the way round, against the clock: full where it begins, dry by the time it is back, and then it goes on a little further than it has to */
  const ring = (rx, ry, tilt, from, over, fat, seed) => { const P = [], W = [7, 15, 14, 12, 12.4, 15, 14.4, 12, 11.5, 13, 12, 10.6, 9.6, 8, 3], n = W.length - 1, turn = TAU + over; for (let i = 0; i <= n; i++) { const a = from - turn * i / n, r = 1 + 0.05 * noise1(i * 0.7, seed) - (i > n - 2 ? 0.05 * (i - n + 2) : 0), c = Math.cos(a) * rx * r, s = Math.sin(a) * ry * r; P.push(`${(c * Math.cos(tilt) - s * Math.sin(tilt)).toFixed(1)},${(c * Math.sin(tilt) + s * Math.cos(tilt)).toFixed(1)},${(W[i] * fat).toFixed(1)}`); } return pull(P.join(' '), seed * 5 + 3); };
  const RINGS = [ring(34, 35, -0.2, -1.25, 0.5, 1, 1), ring(36, 33, -0.3, -1.5, 0.42, 0.97, 2), ring(32.5, 36, 0.2, -1.05, 0.55, 1.03, 3), ring(35, 34, 0, -1.7, 0.4, 0.95, 4), ring(36, 33.5, 0.3, -1.35, 0.6, 1.05, 5)], BREATH = RINGS.map((s, v) => drank([s], v * 9 + 120));
  const BLOOD = RINGS.map((s, v) => { const a = s.q[s.n - 1], b = s.q[s.n >> 1]; return drops(drops(new Path2D(), a[0], a[1], Math.atan2(-s.N[s.n - 1][0], s.N[s.n - 1][1]) + Math.PI, 1.3, 13, 3, 2, v + 11), b[0], b[1], 1.5 + v * 0.4, 1, 15, 3, 1.9, v + 17); });
  function O(g, o = {}) { const k = o.k === undefined ? 1 : clamp(o.k), v = (o.v || 0) % 5, s = RINGS[v], wet = o.wet || 0; if (k <= 0) return; if (o.col) return plain(g, [s], [k], o.col, o.ink); if (k >= 1 && wet < 2) { stained(g, BREATH[v], C.red); g.fillStyle = C.red; g.fill(BLOOD[v]); } body(g, [s], REDS, { ks: [k], rim: WET[wet], dry: 0.5, slits: 6 }); }

  // ---------------------------------------------------------------- what they could do next
  /* Not an O yet: the very O they would write there (give it the same v), scribbled round and round with a red pencil. It is pale inside and it trembles, so nobody takes it for ink. t moves it: a little to and fro is enough */
  function redPencil(g, o = {}) {
    const v = (o.v || 0) % 5, s = RINGS[v], t = (o.t || 0) * 5, n = s.n, R = rnd(v * 17 + 9), m = 7; dress(s); g.save(); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = C.cream; g.lineWidth = o.wet > 1 ? 9 : 4.4; g.stroke(s.path); g.fillStyle = C.blush; g.globalAlpha = o.wet > 1 ? 1 : 0.72; g.fill(trace(new Path2D(), s)); g.globalAlpha = 1; g.strokeStyle = C.red;
    for (let j = 0; j < m; j++) { const u = j / (m - 1) * 2 - 1, rim = j === 0 || j === m - 1, a = Math.floor(n * R.range(0, rim ? 0.02 : 0.3)), b = Math.floor(n * R.range(rim ? 0.97 : 0.6, 1)); g.lineWidth = rim ? 3 : R.range(1.3, 2.2); g.globalAlpha = rim ? 1 : 0.85; g.beginPath(); for (let i = a; i < b; i += 3) { const w = Math.max(s.q[i][2], 5) * 0.5 * u * 0.94 + noise1(i * 0.16 + t, j + v * 9) * (rim ? 1.1 : 2); g.lineTo(s.q[i][0] + s.N[i][0] * w, s.q[i][1] + s.N[i][1] * w); } g.stroke(); } g.restore();
  }

  // ---------------------------------------------------------------- ink in the paper
  /* It has to be read in one glance, by anybody. DAMP is a thin pale wash with the hard line every puddle leaves when it dries. SOAKED right through is a deep dark pool that has run into the fibres, heaviest at its rim, with the water that got ahead of it, and a sliver of light on it, because it is still wet.
     Both are sums over every point, three kinds of each and eight ways up, done once. Somebody else does them while the poster is on (a worker), so this uses nothing from outside: it is sent there as text. Whoever cannot wait does them here */
  const soak = (() => {
    const N = 288, SPAN = 172, KINDS = 3, have = [], WASH = 0, POOL = 1;
    function brew(N, SPAN) {
      const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, h1 = (n) => { n = Math.imul(n ^ n >>> 13, 0x5bd1e995); n ^= n >>> 15; return ((Math.imul(n, 0x27d4eb2d) >>> 0) / 4294967296) * 2 - 1; };
      const rnd = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.range = (a, b) => a + (b - a) * f(); return f; }, T = new Float32Array(65536), TONE = new Uint32Array(1024);
      { const L = new Float32Array(1024), R = rnd(4242); for (let i = 0; i < 1024; i++) L[i] = R() * 2 - 1; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = x >> 3, j = y >> 3, f = (x & 7) / 8, g = (y & 7) / 8, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), i2 = (i + 1) & 31, j2 = (j + 1) & 31; T[y * 256 + x] = lerp(lerp(L[j * 32 + i], L[j * 32 + i2], a), lerp(L[j2 * 32 + i], L[j2 * 32 + i2], a), b); }      // noise that can be looked up
        for (let i = 0; i < 1024; i++) { const v = i / 400; TONE[i] = (255 << 24 | 255 * Math.exp(-0.27 * v - 0.26 * v * v) << 16 | 255 * Math.exp(-1.95 * v) << 8 | 255 * Math.exp(-2.65 * v)) >>> 0; } }      // so much ink, what is left of white: ultramarine, as it lies in memory
      const n2 = (x, y) => { const i = x | 0, j = y | 0, f = x - i, g = y - j, a = (j & 255) << 8, b = ((j + 1) & 255) << 8, p = i & 255, q = (i + 1) & 255, s = T[a + p] + (T[a + q] - T[a + p]) * f; return s + (T[b + p] + (T[b + q] - T[b + p]) * f - s) * g; };
      /* once round a stain: n bumps, and the last one meets the first. way: which way a point lies, 0..1023 once round */
      const round = (k, n, s) => { const x = k / 1024 * n, i = Math.floor(x), f = x - i, a = h1(i * 7919 + s * 104729), b = h1((i + 1) % n * 7919 + s * 104729); return a + (b - a) * f * f * (3 - 2 * f); }, up = (v, e) => (v > 0 ? Math.pow(v, e) : 0), around = (f) => { const a = new Float32Array(1024); for (let k = 0; k < 1024; k++) a[k] = f(k); return a; };
      const way = (y, x) => (Math.atan2(y, x) / TAU * 1024 + 1024) & 1023, far = (ax, ay, sq) => { const r = ax * ax + ay * ay, t = ax * ay / (r || 1); return Math.sqrt(r) * (1 - sq * 4 * t * t); }, hump = (x) => { x = 1 + x * x; return 1 / (x * x); };
      /* f is how far inside the edge a point is, in hundredths of a square, and nothing but the edge takes any working out */
      return (v, wet) => {
        const u = SPAN / N, sd = v * 131 + (wet ? 111 : 0) + 7, R = rnd(sd), rad = (wet ? 43 : 42) + R.range(-1.5, 1.5), off = wet ? 2.4 : 3, ox = R.range(-off, off), oy = R.range(-off, off), o = 300 + v * 61 + (wet ? 69 : 0), S = new Uint32Array(N * N), ink = 0.115, out = rad + (wet ? 26 : 34), deep = (rad - 27) / 1.35, sq = wet ? 0.055 : 0.11;
        const run = wet ? around((k) => 4.5 * round(k, 9, sd + 5) + 6 * up(round(k, 132, sd + 8), 2) + 10 * up(round(k, 57, sd + 11), 4) + 3.6 * up(round(k, 290, sd + 21), 1.5)) : around((k) => 9 * Math.pow(Math.abs(round(k, 32, sd)), 3) + 8 * up(round(k, 57, sd + 8), 4) + 6 * round(k, 14, sd + 5));      // fingers, and hairs where it ran along a fibre
        for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
          const X = (x + 0.5) * u - SPAN / 2, Y = (y + 0.5) * u - SPAN / 2, px = X - ox, py = Y - oy, ax = px < 0 ? -px : px, ay = py < 0 ? -py : py; if (ax > out || ay > out) continue; const dd = ax < deep && ay < deep ? 0 : far(ax, ay, sq); if (dd > out) continue;
          const cloud = n2(X * 0.22 + o, Y * 0.22 + o), rough = wet ? 1 + 0.09 * n2(X * 5.8 + 700, Y * 5.8 + 700) + 0.07 * n2(X * 1.8 + 900, Y * 9 + 900) : 1 + 0.3 * n2(X * 5.8 + 700, Y * 5.8 + 700) + 0.2 * n2(X * 1.8 + 900, Y * 9 + 900), body = wet ? 0.8 + 0.26 * cloud : ink * (0.9 + 0.5 * cloud); let d = 0;
          if (!dd) d = body * rough; else {
            const slow = n2(X * 0.43 + o, Y * 0.43 + o), mid = n2(X * 1.44 + o, Y * 1.44 + 9), fine = n2(X * 4.3 + 90, Y * 4.3 + o);
            if (wet) { const h = run[way(py, px) + slow * 9 & 1023], e = h + slow * 7.5 + mid * 3.6, f = rad - dd + (e < 0 ? e * 0.55 : e) + fine * 1.7, w = rad + 6 - dd + h * 0.5 + slow * 8 + mid * 3.6 + fine; if (w > -1) d = smooth(-0.8, 1.2, w) * (0.07 + 0.17 * hump((w - 1.6) / 2.2)); if (f > -1) { const t = f < 18 ? 1 - (f > 0 ? f : 0) / 18 : 0; d += smooth(-0.9, 1.2, f) * (body + 0.72 * hump((f - 2.6) / 3.9) + 0.26 * t * t) * rough; } }      // the ink, and the water that got ahead of it
            else { const f = rad - dd + run[way(py, px) & 1023] + slow * 7 + mid * 4.2 + fine * 2, t = f < 16 ? 1 - (f > 0 ? f : 0) / 16 : 0; if (f > -1) d = smooth(-0.8, 1.2, f) * (body + 0.3 * hump((f - 1.7) / 2.4) + ink * 0.8 * t * t) * rough; }
          }
          if (d > 0.004) S[i] = TONE[d > 2.55 ? 1023 : d * 400 | 0];
        }
        return new Uint8ClampedArray(S.buffer);
      };
    }
    let pot = null, helper = null; const hang = (v, what, d) => { const i = v * 2 + what; if (have[i]) return; const c = canvas(N, N); c.getContext('2d').putImageData(new ImageData(d, N, N), 0, 0); have[i] = c; }, need = (v, what) => { if (!have[v * 2 + what]) hang(v, what, (pot = pot || brew(N, SPAN))(v, what === POOL)); return have[v * 2 + what]; };
    function away() {
      if (helper || pot || typeof Worker === 'undefined' || !window.URL || !URL.createObjectURL) return; helper = {};
      try { const list = []; for (const w of [POOL, WASH]) for (let v = 0; v < KINDS; v++) list.push([v, w]); const url = URL.createObjectURL(new Blob([`(${(list, pot) => { const next = () => { const q = list.shift(); if (!q) return postMessage(null); const d = pot(q[0], !!q[1]); postMessage([q[0], q[1], d], [d.buffer]); setTimeout(next, 0); }; next(); }})(${JSON.stringify(list)}, (${brew})(${N}, ${SPAN}));`], { type: 'text/javascript' })), w = new Worker(url), home = () => { w.terminate(); URL.revokeObjectURL(url); helper = {}; }; helper = { busy: true }; w.onmessage = ({ data }) => { if (data) hang(...data); else home(); }; w.onerror = (e) => { if (e.preventDefault) e.preventDefault(); home(); }; } catch (e) { helper = {}; }
    }
    if (typeof window !== 'undefined' && window.setTimeout && window.document && typeof ImageData !== 'undefined') window.setTimeout(away, 1200);      // the poster comes first
    Ink.onWiped(() => { Ink.drop(...have); have.length = 0; });
    const GLINT = [[-15, -25.5, -6, -34.5, 12, -32, -2, -29.4, -15, -25.5], [-13, -28, -2, -35.6, 13, -30, 1, -30.6, -13, -28], [-16, -24.5, -8, -34, 8, -33.6, -4, -29.6, -16, -24.5]];
    /* n 1: damp, more: soaked. seed: which one of them, and which way up. The light always comes from the same side, so the gleam is laid on last */
    const f = (g, n, o = {}) => {
      if (n <= 0) return; const h = Math.abs(Math.imul((o.seed | 0) + 11, 2654435761)) >>> 3, v = h % KINDS, wet = n > 1, img = need(v, wet ? POOL : WASH); g.save(); g.globalCompositeOperation = 'multiply'; const a = (h >> 3 & 3) * Math.PI / 2; if (a) g.rotate(a); if (h >> 5 & 1) g.scale(-1, 1); g.drawImage(img, -SPAN / 2, -SPAN / 2, SPAN, SPAN); g.restore(); if (!wet || o.dull) return;
      const q = GLINT[h % 3]; g.fillStyle = C.cream; g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(q[2], q[3], q[4], q[5]); g.quadraticCurveTo(q[6], q[7], q[8], q[9]); g.fill(); g.beginPath(); g.ellipse(q[4] + 6.5, q[5] + 2.2, 2.5, 1.25, 0.3, 0, TAU); g.fill();
    };
    f.ahead = () => { const L = []; for (const w of [POOL, WASH]) for (let v = 0; v < KINDS; v++) L.push(() => { if (!(helper && helper.busy)) need(v, w); }); return L; }; return f;
  })();

  // ---------------------------------------------------------------- ready to go
  /* A broad flat brush, loaded with yellow, pulled once from 0,0 along x. L: how long, w: half its width. It lands in a ragged edge and runs out into its bristles. In five hands, and every length is worked out once */
  const LAID = new Map();
  function laid(L, w, seed) {
    const key = [Math.round(L * 2), Math.round(w * 4), seed % 7].join(); let s = LAID.get(key); if (s) return s; if (LAID.size > 80) LAID.clear(); const R = rnd(seed % 7 * 31 + 5), sd = seed % 7 + 3, all = new Path2D(), ends = new Path2D(), dark = new Path2D(), light = new Path2D(), run = Math.min(L * 0.45, w * 2.1), E = L - run, d = w * 0.16, n = Math.max(8, Math.round(E / d)), P = [];
    const bank = (x, q) => w * (0.9 + 0.1 * Math.sin(x / L * Math.PI) + 0.07 * noise1(x / w * 1.3, sd + q) + 0.05 * noise1(x / w * 5, sd + q + 3)), T = 9; for (let i = 0; i <= T; i++) { const u = 1 - i / T * 2; P.push([w * (0.16 * Math.abs(u) + R.range(-0.13, 0.07) * (i % 3 ? 1 : 0.2)), u * w * 0.94]); } for (let i = 1; i <= n; i++) P.push([i * E / n, -bank(i * E / n, 1)]);
    const B = 13; for (let i = 0; i <= B; i++) { const u = i / B * 2 - 1; P.push([E + w * (i % 2 ? R.range(0.3, 0.9) : R.range(-0.25, 0.1)), u * w * 0.97]); } for (let i = n; i > 0; i--) P.push([i * E / n, bank(i * E / n, 2)]); P.forEach((a, i) => (i ? all.lineTo(a[0], a[1]) : all.moveTo(a[0], a[1]))); all.closePath();
    const streak = (p, x0, x1, y, h, sway = 0.03) => { const m = Math.max(3, Math.round((x1 - x0) / (w * 0.7))), at = (i, k) => { const x = lerp(x0, x1, i / m); return [x, y + w * sway * noise1(x / w, sd + Math.round(y * 9)) + k * h * Math.sin(Math.PI * clamp(i / m, 0.02, 0.98))]; }; p.moveTo(...at(0, 1)); for (let i = 1; i <= m; i++) p.lineTo(...at(i, 1)); for (let i = m; i >= 0; i--) p.lineTo(...at(i, -1)); p.closePath(); };
    for (let i = 0; i < B; i++) { const u = (i + 0.5) / B * 2 - 1 + R.range(-0.04, 0.04), y = u * w * 0.93, x1 = E + run * R.range(0.42, 1) * (1 - 0.3 * u * u), h = w / B * R.range(0.45, 1), x0 = E - w * 0.5; ends.moveTo(x0, y - h); ends.lineTo(lerp(x0, x1, 0.7), y - h * 0.8); ends.lineTo(x1, y); ends.lineTo(lerp(x0, x1, 0.7), y + h * 0.8); ends.lineTo(x0, y + h); ends.closePath(); }
    for (let i = 0; i < 3; i++) { const r = w * R.range(0.035, 0.085), x = E + run * R.range(0.5, 1.05), y = w * R.range(0.85, 1.25) * (i % 2 ? -1 : 1); ends.moveTo(x + r, y); ends.ellipse(x, y, r * 1.3, r, 0, 0, TAU); }
    for (let i = 0; i < 9; i++) { const u = R.range(-0.86, 0.9), x0 = L * R.range(0.01, 0.5); streak(i < 5 ? dark : light, x0, Math.min(E + w * 0.1, x0 + L * R.range(0.2, 0.6)), u * w, w * R.range(0.014, i < 5 ? 0.045 : 0.035)); } streak(dark, w * 0.3, E, w * 0.8, w * 0.07); streak(light, w * 0.25, E * 0.7, -w * 0.74, w * 0.06); s = { all, ends, dark, light, L, w }; LAID.set(key, s); return s;
  }
  const YELLOWS = [C.yellow, C.amber, C.lemon];
  function swipe(g, a, b, o) {
    const k = o.k === undefined ? 1 : o.k, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, w = o.w, s = laid(L, w, o.seed || 0), [col, dark, light] = o.col || YELLOWS; if (k <= 0) return; g.save(); g.translate(a[0], a[1]); g.rotate(Math.atan2(dy, dx));
    if (k < 1) { const x = L * k; g.beginPath(); g.moveTo(-w, -w * 2); for (let i = 0; i <= 10; i++) g.lineTo(x + w * (i % 2 ? 0.3 : -0.1), (i / 5 - 1) * w * 1.4); g.lineTo(-w, w * 2); g.closePath(); g.clip(); }
    if (o.ink !== null) { g.fillStyle = g.strokeStyle = o.ink || C.ink; g.lineJoin = 'round'; const line = () => { g.lineWidth = w * 0.13; g.stroke(s.all); g.lineWidth = w * 0.065; g.stroke(s.ends); }; line(); const q = -Math.atan2(dy, dx), c = Math.cos(q), d = Math.sin(q), x = w * 0.05, y = w * 0.11; g.save(); g.translate(x * c - y * d, x * d + y * c); g.fill(s.all); g.fill(s.ends); line(); g.restore(); } g.fillStyle = col; g.fill(s.all); g.fill(s.ends); if (dark) { g.fillStyle = dark; g.globalAlpha = 0.6; g.fill(s.dark); g.globalAlpha = 1; } if (light) { g.fillStyle = light; g.fill(s.light); } g.restore();
  }
  const ready = {
    all(g, lines, o = {}) { const z = o.unit || 100, k = o.k === undefined ? 1 : o.k; lines.forEach((l) => { const p = l[0], q = l[l.length - 1], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, x = dx / d, y = dy / d, a = (Math.abs(x * y) > 0.1 ? 0.56 : 0.47) * z, e = a + 0.1 * z; swipe(g, [p[0] - x * a, p[1] - y * a], [q[0] + x * e, q[1] + y * e], { w: (o.fat || 0.32) * z, k, seed: Math.round(p[0] * 3 + p[1] * 7 + dx) >>> 0, col: o.col, ink: o.ink }); }); },
    dab(g, x, y, z, seed, o = {}) { const h = z * 0.46; swipe(g, [x - h, y + h * 0.1], [x + h * 1.12, y - h * 0.1], { w: h * 0.92, seed, col: o.col, ink: o.ink }); },
  };
  const lit = (g, o = {}) => X(g, { v: o.v, wet: 3 });

  // ---------------------------------------------------------------- the sheet
  /* Somebody has torn it out of a ring binder, and it has been through things: no side is straight, and where it tore one sees what paper is made of: a pale rim with fibres standing out of it, and bites. The corner at the bottom right will not lie flat, and under it lies the rest of the pad, a little turned.
     q is what the board has measured: { left, right, top, foot: the sheet, x0, y0, z, rows, cols: the squares on it, u: a pixel on a phone, side: it lies across, seed }. All of it in stage pixels
       sheet.cut(q) -> c          where its edges are. c.rim: the outline, c.all: with the pad below it, c.wet: as far as ink can run (not onto the corner that has curled up), c.under: everything but that corner, for what may stick out over the edge but not lie on top of it
       sheet.paint(g, q, c)       the pad below and the sheet, without the lines        sheet.jot(g, q, { subject, page })   what somebody has written in the margin: and where a match has been too near: the things that are others on every page
       sheet.grid(q) -> [shape]   the lines: pulled by hand, one this way and the next one that way        sheet.folded(g, q, x, y)   the two creases of a page that has been unfolded
       sheet.gloom(g, q)          the dark that comes in from the edges while something is lit: brushed black, and the middle stays white
       sheet.desk(g, q, box)      the dark desk round it, scratched and cracked: box [x, y, w, h] */
  const SCRAWL = {
    myth: ['icarus: skill issue', 'zeus is everyones dad', 'medusa has bangs'], history: ['napoleon was AVERAGE height', 'who won 1812??', 'elba > this class'], biology: ['i am 60% snack', 'free the frog', 'has anyone seen kevin'], physics: ['gravity is a choice', 'F = ma(ybe)', 'apple 1 newton 0'], chemistry: ['do NOT lick', 'noble gas. rude gas.', 'boom = A+'],
    math: ['find x yourself', 'count his fingers', '0 friends / 0 = ?'], art: ['her eyes follow my lunch', 'its called STYLE', 'i paid 11 dollars for this'], music: ['forte means loud. FORTE.', 'rest = nap', 'who tuned this'], gym: ['i forgot my shoes (lie)', '1 lap = 1 death', 'the rope kid waved at me'], lunch: ['its grey again', 'the meatloaf blinked', 'spork supremacy'], geography: ['pangaea forever', 'atlas: leg day', 'where is chad'],
    astronomy: ['pluto was robbed', 'space has no homework', 'mercury is in the microwave'], literature: ['quoth the raven: lol', 'nevermore homework', 'the whale did nothing'], drama: ['exit, pursued by a bear', 'its a CAPE', 'the mop was better'], computers: ['have you tried crying', 'password: password', 'the printer knows'], principal: ['he can smell gum', 'the fish knows my name', 'office hours: always'],
    eddie: ['who keeps writing here', 'its warm down here', 'eddie was here. eddie is here.'], corruption: ['this page is fine', 'th1s p4ge is f1ne', 'do not turn around'], brick: ['brick is soft actually', 'lost my lunch. gave it.', 'day 4 of 3'], twins: ['ida or ada', 'ada or ida', 'seeing double'], gwen: ['chew quietly', 'gwen stuck the chair', 'pop'], grout: ['wet floor. wet everything', 'mop > sword', 'he knows who did it'],
    kyle: ['not my fault', 'kyle said no', 'detention: again'], nibbles: ['he bit the eraser', 'its a hamster. run', 'sunflower tax'], percy: ['my dad owns this desk', 'percy = 12 yachts', 'gold star (stolen)'], moe: ['moe is asleep', 'moe is still asleep', 'shhh'], timmy: ['i can count to 12', 'my dog can read', 'timmy was heer'],
  }, ANY = ['is it 3 yet', 'do not lend me a pen', 'i was never here'];
  const DOODLE = {
    s(p) { p('0,-26,2 -8,-18,2.4 -8,-8,2.4 0,-2,2.4 8,4,2.4 8,14,2.4 0,22,2', '0,-26,2 8,-18,2.4 8,-8,2.4', '-8,4,2.4 -8,14,2.4 0,22,2', '0,-14,2 0,-8,2 8,-2,2 8,4,2', '0,10,2 0,4,2 -8,-2,2 -8,4,2'); },      // the S everybody drew
    eye(p, b) { p('-13,0,1.4 -5,-8,2.6 6,-8,2.6 13,0,1.4 5,7,1.8 -6,7,1.6 -13,0,1'); b('-5,0 0,-5 5,0 0,5'); for (const x of [-8, 0, 8]) p(`${x},-9,1.6 ${x * 1.4},-15,.8`); },
    skull(p, b) { p('-6,12,1.8 -7,6,2 -12,0,2.4 -10,-11,2.6 0,-15,2.6 10,-11,2.6 12,0,2.4 7,6,2 6,12,1.8 -6,12,1.6', '-2,7,1.4 -2,12,1.4', '2,7,1.4 2,12,1.4'); b('-8,-3 -4,-6 -1,-2 -5,2', '2,-3 6,-6 9,-2 5,2'); }, bolt(p, b) { b('3,-16! -8,3! -1,3! -4,17! 9,-3! 2,-3! 8,-16!'); }, spiral(p) { p('0,0,1 4,-2,1.8 2,-7,2.2 -5,-5,2.4 -6,4,2.4 3,9,2.4 11,1,2.2 7,-11,1.8 -4,-14,.8'); },
    flame(p) { p('-7,12,1.4 -11,2,2.4 -4,-6,2.4 -3,-16,1.4 5,-8,2.4 10,3,2.4 5,12,1.4 -7,12,1.2', '-2,11,1 -4,4,1.8 1,-1,1.8 4,5,1.8 2,11,1'); }, tally(p) { for (let i = 0; i < 4; i++) p(`${-9 + i * 6},-9,1 ${-8 + i * 6},9,2.2`); p('-14,6,1 14,-7,2.4'); },
    face(p, b) { p('-12,0,2 -8,-10,2.2 5,-12,2.2 12,-1,2.2 7,10,2.2 -6,11,2.2 -12,0,1.6', '-6,5,1 0,2,2 7,5,1', '4,6,1 5,9,1.8 7,6,1'); b('-5,-4 -3,-6 -1,-3 -3,-1', '3,-4 5,-6 7,-3 5,-1'); }, star(p) { p('-8,12,1.4 0,-14,2.4 8,12,2', '8,12,1.6 -12,-4,2.4 12,-5,2', '12,-5,1.4 -8,12,2'); },
  };
  const sheet = (() => {
    const near = (q) => Math.max(4 * q.u, q.x0 - q.left), roomy = (q) => near(q) > 13 * q.u, trail = (L) => { const p = new Path2D(); L.forEach((a, i) => (i ? p.lineTo(a[0], a[1]) : p.moveTo(a[0], a[1]))); p.closePath(); return p; };
    /* how much paper there is beside the squares: above, right, below, left. The corner that curls up is never so large that a mark could reach it */
    const room = (q) => [q.y0 - q.top, q.right - q.x0 - q.cols * q.z, q.foot - q.y0 - q.rows * q.z, near(q)], K = (q) => { const [, r, b] = room(q); return Math.min((q.side ? 37 : 26) * q.u, Math.max(11 * q.u, r + b + 0.03 * q.z)); };
    /* It lies a little crooked, and so does everything that was printed on it. The squares do not: they are where the finger expects them */
    const LEAN = 0.0075;
    /* every point of the edge: where it would be if the side were straight, which way is in, how far the tear has gone in (e), and how broad the rim is where the paper has split (c) */
    function edge(q, curl, sd) {
      const { left: a, right: b, top: t, foot: l, u } = q, k = curl, out = [], [R0, R1, R2, R3] = room(q).map((v) => clamp(v / u / 11, 0.5, 1.5)), sides = [[a, t, b, t, R0, 0, 0, 0, 0], [b, t, b, l - k, R1, 0, 1, 0, 0]]; if (k) sides.push([b, l - k, b - k * 0.34, l - k * 0.43, 0, 0, 0, 0, 0], [b - k * 0.34, l - k * 0.43, b - k, l, 0, 0, 0, 0, 0]); sides.push([b - k, l, a, l, R2, 1, 0, 0, R2 > 0.7 ? 2.5 : 0], [a, l, a, t, R3, 0, 0, R3 > 1 ? 4.5 : 0, 0]);
      sides.forEach(([x0, y0, x1, y1, torn, soft0, soft1, lean0, lean1], i) => {
        const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, n = Math.max(1, Math.round(L / (1.9 * u))); for (let j = 0; j < n; j++) {
          const s = j / n * L, z = s / u, N = (f, m) => noise1(z * f + i * 37.7, sd + m * 13), P = { x: x0 + ux * s, y: y0 + uy * s, nx: -uy, ny: ux, ux, uy, s, L, e: 0, c: 0, m: 1 }; out.push(P); if (!torn) continue;
          /* long waves, short ones, and now and then somebody has pulled in the wrong direction: a bite with a steep side */
          const bite = N(0.021, 5) - 0.3; P.e = u * Math.max(-0.6, torn * (1.5 + 1.5 * N(0.016, 1) + 1.1 * N(0.07, 2) + 0.9 * N(0.24, 3) + 0.55 * N(0.8, 4) + (bite > 0 ? Math.min(5.5, 2.2 + bite * 9) * (0.8 + 0.4 * N(0.3, 11)) : 0)) + lerp(lean0, lean1, j / n)); P.c = u * torn * Math.max(0.5, 1.5 + 2.1 * N(0.045, 10) + 1 * N(0.33, 12) + (bite > 0 ? 1.4 : 0));
          if (!i && L - s < 62 * u) { const w = 0.38 + 0.62 * Math.max(0, (L - s) / u - 46) / 16; P.e *= w; P.c *= w; }      // the number of the page stands there
          P.m = Math.min(1, soft0 ? s / u / 12 : 1, soft1 ? (L - s) / u / 12 : 1); if (soft0 || soft1) { P.e *= P.m; P.c *= P.m; }      // towards the corner that curls up the edge is whole
        } }); return out;
    }
    /* the same edge, so much further in. f(P) -> how far */
    const inset = (E, f) => E.map((P) => { const d = f(P), s = clamp(P.s, Math.min(d, P.L / 2), Math.max(P.L - d, P.L / 2)) - P.s, k = P.m < 1 ? 0 : s; return [P.x + P.ux * k + P.nx * d, P.y + P.uy * k + P.ny * d]; });
    /* the rest of the pad: how far each of them lies from the sheet, how it is turned, its colours */
    const PAD = [[4.5, 8, 0.0105, '#b9b1a1', '#7d7567'], [-5, 5, -0.009, '#d3cbba', '#968d7d'], [3, 3.4, 0.0055, '#e8e1d1', '#aea593']];
    function cut(q) {
      const E = edge(q, K(q), q.seed % 89 + 3), k = K(q), P = inset(E, (e) => e.e), rim = trail(P), pad = trail(inset(edge(q, 0, q.seed % 89 + 40), (e) => e.e)), all = new Path2D(rim), f = (q.side ? 1 : 0.62), X = (q.left + q.right) / 2, Y = (q.top + q.foot) / 2;
      for (const [x, y, r] of PAD) all.addPath(pad, new DOMMatrix([Math.cos(r * f), Math.sin(r * f), -Math.sin(r * f), Math.cos(r * f), X + x * q.u * f - Math.cos(r * f) * X + Math.sin(r * f) * Y, Y + y * q.u * f - Math.sin(r * f) * X - Math.cos(r * f) * Y]));
      return { E, rim, pad, all, k, under: around(q, k * 1.02), wet: trail(P.filter(([x, y]) => x + y < q.right + q.foot - k * 1.02)) };
    }
    /* the tone of the paper, a little cloudy, and its tooth: two small pictures, laid on large. They are made of numbers, nothing is read back */
    let cloud = null, tooth = null; Ink.onWiped(() => { Ink.drop(cloud, tooth); cloud = tooth = null; });
    const made = (n, f) => { const c = canvas(n, n), d = new ImageData(n, n); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const a = f(x, y); d.data[i] = a < 0 ? 255 : 92; d.data[i + 1] = a < 0 ? 253 : 66; d.data[i + 2] = a < 0 ? 246 : 32; d.data[i + 3] = Math.abs(a) * 255; } c.getContext('2d').putImageData(d, 0, 0); return c; };
    function paint(g, q, c) {
      const { left: a, right: b, top: t, foot: l, u } = q, W = b - a, H = l - t, mx = (a + b) / 2, my = (t + l) / 2, R = rnd(q.seed + 5), keep = Ink.boil; Ink.boil = 0; Ink.seed(2000 + q.seed % 50 * 60);
      /* the rest of the pad */
      const far = q.side ? 1 : 0.62; for (const [x, y, r, back, rim] of PAD) { g.save(); g.translate(mx + x * u * far, my + y * u * far); g.rotate(r * far); g.translate(-mx, -my); g.fillStyle = C.ink; g.strokeStyle = C.ink; g.lineWidth = 2.6 * u; g.lineJoin = 'round'; g.stroke(c.pad); g.fillStyle = rim; g.fill(c.pad); g.translate(mx, my); g.scale(1 - 3.4 * u / W, 1 - 3.4 * u / H); g.translate(-mx, -my); g.fillStyle = back; g.fill(c.pad); g.restore(); }
      const k = c.k; g.fillStyle = C.ink; g.beginPath(); g.moveTo(b - k * 1.15, l + 1.5 * u); g.lineTo(b - k * 0.42, l - k * 0.36); g.lineTo(b + u, l - k * 1.1); g.lineTo(b + 1.5 * u, l + 2 * u); g.closePath(); g.fill();      // the dark under the corner
      /* a thin shadow, then the torn rim with its fibres, then what is left of the smooth side of the paper, and it has an edge of its own */
      g.save(); g.translate(0.9 * u, 1.9 * u); g.fillStyle = C.ink; g.fill(c.rim); g.restore(); g.strokeStyle = C.ink; g.lineWidth = 2.1 * u; g.lineJoin = 'round'; g.stroke(c.rim); const wisps = new Path2D(); c.E.forEach((P) => { if (P.c < 0.9 * u || P.m < 1 || R() < 0.66) return; const x = P.x + P.nx * (P.e + 0.6 * u), y = P.y + P.ny * (P.e + 0.6 * u), n = (0.7 + 2.5 * R() * R()) * u, w = R.range(-1, 1) * n * 0.8; wisps.moveTo(x, y); wisps.quadraticCurveTo(x - P.nx * n * 0.6, y - P.ny * n * 0.6, x - P.nx * n + P.ux * w, y - P.ny * n + P.uy * w); });
      g.strokeStyle = '#d9d1c0'; g.lineWidth = 0.7 * u; g.lineCap = 'round'; g.stroke(wisps); g.fillStyle = '#fffefa'; g.fill(c.rim); g.save(); g.clip(c.rim); const face = trail(inset(c.E, (P) => P.e + P.c)); g.save(); g.translate(-0.5 * u, -0.9 * u); g.strokeStyle = 'rgba(122,110,92,.42)'; g.lineWidth = 1.3 * u; g.stroke(face); g.restore();
      const tone = g.createRadialGradient(mx, lerp(t, l, 0.46), 0, mx, lerp(t, l, 0.46), Math.hypot(W, H) * 0.56); tone.addColorStop(0, '#fefbf2'); tone.addColorStop(0.72, '#fcf8ee'); tone.addColorStop(1, '#f6f0e3'); g.fillStyle = tone; g.fill(face); g.save(); g.clip(face);
      cloud = cloud || made(72, (x, y) => 0.05 * clamp(0.16 + Ink.fbm(x * 0.085, y * 0.085, 7, 3)) ); g.drawImage(cloud, a, t, W, H); tooth = tooth || (() => { const Q = rnd(41); return made(200, () => { const v = Q() - 0.5; return v * Math.abs(v) * 0.5; }); })(); g.save(); g.translate(a, t); g.scale(0.62 * u, 0.62 * u); g.fillStyle = g.createPattern(tooth, 'repeat'); g.fillRect(0, 0, W / 0.62 / u, H / 0.62 / u); g.restore();
      /* fibres, lines, creases: nobody can press like that and leave a sheet flat */
      for (const col of ['rgba(112,84,46,.2)', 'rgba(255,255,255,.75)']) { const p = new Path2D(); for (let i = 0; i < 260; i++) { const x = R.range(a, b), y = R.range(t, l), n = R() * 6.3, s = R.range(1.4, 6) * u, X = Math.cos(n) * s, Y = Math.sin(n) * s; p.moveTo(x, y); p.quadraticCurveTo(x + X * 0.5 - Y * 0.25, y + Y * 0.5 + X * 0.25, x + X, y + Y); } g.strokeStyle = col; g.lineWidth = 0.65 * u; g.stroke(p); }
      const ruled = new Path2D(), gap = 20.5 * u, slope = (x) => (x - mx) * LEAN; for (let y = t + 27 * u; y < l + 2 * u; y += gap) { const s = R() * 90; for (let x = a; x <= b + 24 * u; x += 24 * u) { const Y = y + slope(x) + 0.5 * u * noise1(x / u * 0.02 + s, 3); if (x === a) ruled.moveTo(x, Y); else ruled.lineTo(x, Y); } } g.strokeStyle = '#9fb0c9'; g.globalAlpha = 0.6; g.lineWidth = 0.9 * u; g.stroke(ruled);
      const line = new Path2D(), m0 = roomy(q) ? q.x0 - 3.2 * u : q.x0 + 1.6 * u; for (let i = 0; i <= 12; i++) { const y = lerp(t, l, i / 12); line[i ? 'lineTo' : 'moveTo'](m0 - (y - my) * LEAN + 0.35 * u * noise1(i * 0.8, 21), y); } g.strokeStyle = '#d2453a'; g.globalAlpha = 0.6; g.lineWidth = 1.15 * u; g.stroke(line); g.globalAlpha = 1;
      for (const [x, y, n, s] of [[0.2, 1, -1.25, 0.19], [0.41, 1, -1.8, 0.13], [0.68, 1, -1.15, 0.2], [1, 0.6, 2.75, 0.16], [0, 0.42, 0.32, 0.12], [0.58, 0, 1.4, 0.13], [1, 0.16, 2.5, 0.09]]) { const X = lerp(a, b, x), Y = lerp(t, l, y), d = s * W * R.range(0.8, 1.2), c1 = Math.cos(n), d1 = Math.sin(n), w = R.range(-0.13, 0.13) * d, line = (o) => `${X + o},${Y + o},${2 * u} ${X + c1 * d * 0.5 - d1 * w + o},${Y + d1 * d * 0.5 + c1 * w + o},${1.3 * u} ${X + c1 * d + o},${Y + d1 * d + o},.2`; Ink.brush(line(1.2 * u), { rough: 0.8 }).fill(g, '#fffdf6'); g.globalAlpha = 0.72; Ink.brush(line(0), { rough: 0.8 }).fill(g, '#b5ad9f'); g.globalAlpha = 1; }
      g.restore();
      /* three holes, and not all of them are whole */
      const hole = roomy(q) ? Math.min(6.8 * u, near(q) * 0.3) : 3.5 * u, hx = holes(q); hx.forEach(([x, y], i) => { g.fillStyle = C.cream; g.beginPath(); g.ellipse(x + 0.9 * u, y + 1.1 * u, hole + 0.9 * u, hole + 1.1 * u, 0, 0, TAU); g.fill(); g.fillStyle = C.ink; g.beginPath(); g.ellipse(x, y, hole, hole * 1.05, 0, 0, TAU); g.fill(); if (i === q.seed % 3) { g.beginPath(); g.moveTo(x - hole * 0.3, y - hole * 0.95); g.lineTo(x - hole * 1.6, y - hole * 0.55); g.lineTo(a - 6 * u, y - hole * 0.9); g.lineTo(a - 6 * u, y + hole * 0.9); g.lineTo(x - hole * 1.4, y + hole * 0.5); g.lineTo(x - hole * 0.2, y + hole); g.closePath(); g.fill(); } });
      g.restore();
      /* the corner that will not lie flat */
      const X = (v) => b - v * k / 40, Y = (v) => l - v * k / 40, n = (v) => v * k / 40, pt = (L) => L.map(([x, y, e]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}${e ? '!' : ''}`).join(' '); Ink.seed(2900);
      const f = Ink.form(pt([[41, -1, 1], [31, 12], [32, 24], [38, 36, 1], [24, 29], [11, 30], [-1, 39, 1], [8, 20], [21, 7]]), { w: [n(1.1), n(3.4)], shade: 0.8, rough: 0.5, step: 3 }); f.draw(g, '#fbf6ea', C.ink); f.within(g, () => { g.fillStyle = '#ddd5c4'; g.beginPath(); g.moveTo(X(44), Y(-3)); g.lineTo(X(24), Y(13)); g.lineTo(X(10), Y(24)); g.lineTo(X(-4), Y(44)); g.lineTo(X(-6), Y(-4)); g.closePath(); g.fill(); Ink.hatch(pt([[32, -4, 1], [20, 10], [8, 22], [-4, 36, 1], [-16, 0, 1]]), { a: -2.2, s: Math.max(2.4, n(4.5)), w: n(1.8), fray: n(7) }).fill(g, C.ink); });
      Ink.feather(pt([[42, 4], [33, 13], [34, 24], [39, 34]]), { n: 7, len: [n(3), n(9)], w: n(3.2), dir: Math.PI - 0.1, flat: 1 }).fill(g, C.ink); Ink.boil = keep;
    }
    /* A match has been too near, at most at a corner or two, and not on every page: upper left, lower left, upper right. No more than a hint of it, this is a school and not a treasure map */
    const MATCH = [[1], [], [2], [0], [], [1, 2], []];
    function scorch(g, q, page) {
      const { left: a, right: b, top: t, foot: l, u } = q, sd = q.seed + page * 17, spots = MATCH[(q.seed + page * 3) % MATCH.length].map((i) => [[a, t], [a, l], [b, t]][i]); if (!spots.length) return;
      const far = new Map(q.cut.E.map((P) => { let h = 0; for (const [x, y] of spots) { const d = Math.hypot(P.x - x, P.y - y) / u; if (d < 70) h = Math.max(h, 6.5 * Math.exp(-d * d / 620) * (1 + 0.45 * noise1(P.s / u * 0.13, sd) + 0.35 * noise1(P.s / u * 0.5, sd + 5))); } return [P, h * u * P.m]; })); g.save(); g.clip(q.cut.rim);
      for (const [f, col] of [[1.9, 'rgba(208,182,138,.4)'], [1.1, 'rgba(158,116,70,.6)'], [0.5, '#4b3626']]) { const p = new Path2D(q.cut.rim); p.addPath(trail(inset(q.cut.E, (P) => P.e + far.get(P) * f).reverse())); g.fillStyle = col; g.fill(p, 'evenodd'); } g.restore();
    }
    /* The left side of the sheet comes in towards the bottom, and what is in the margin goes along */
    const aslant = (q, y) => 4 * q.u * clamp((y - q.top) / (q.foot - q.top));
    /* in the margin, beside the squares and never at the end of one of the lines */
    const holes = (q) => { const wide = roomy(q), x = wide ? q.left + Math.min(near(q) * 0.5, near(q) - 15 * q.u) : q.x0 - 2.6 * q.u, last = q.rows - 1; return [0, last / 2, last].map((r) => { const y = q.y0 + (r + 0.5 + (r % 1 ? 0.2 : 0)) * q.z; return [x + (wide ? aslant(q, y) : 0), y]; }); };
    function jot(g, q, o = {}) {
      scorch(g, q, o.page || 1);
      const u = q.u, sd = q.seed + (o.page || 1) * 7, list = SCRAWL[o.subject] || ANY, [A, B, D] = holes(q), wide = roomy(q), x = A[0] + (wide ? 0 : 1.6 * u), names = Object.keys(DOODLE), keep = Ink.boil, big = wide ? clamp(near(q) / (30 * u), 0.62, 1.12) : 0.56, ink = '#463d38'; Ink.boil = 0; Ink.seed(2400 + sd % 40 * 20); g.save(); g.clip(q.cut.rim);
      const draw = (name, y, s, a) => { g.save(); g.translate(x + (wide ? aslant(q, y) - aslant(q, A[1]) : -0.6 * u), y); g.rotate(a); g.scale(s * u, s * u); DOODLE[name]((...L) => L.forEach((v) => Ink.brush(v, { rough: 0.25, step: 3 }).fill(g, ink)), (...L) => L.forEach((v) => Ink.blot(v, { rough: 0.3, step: 2 }).fill(g, ink))); g.restore(); };
      const first = q.seed % 2, [y0, y1] = first ? [A[1], B[1]] : [B[1], D[1]], [v0, v1] = first ? [B[1], D[1]] : [A[1], B[1]], text = list[(sd >> 1) % list.length]; g.fillStyle = ink; g.textBaseline = 'alphabetic'; g.textAlign = 'center'; let size = (wide ? 13.5 * big : 10) * u; g.font = size + 'px Hand'; const room = y1 - y0 - 18 * u * big, w = g.measureText(text).width; if (w > room) { size *= room / w; g.font = size + 'px Hand'; } g.save(); g.translate(x + size * 0.26 + (wide ? aslant(q, (y0 + y1) / 2) - aslant(q, A[1]) : 0), (y0 + y1) / 2); g.rotate(-Math.PI / 2 + 0.012 * (sd % 3 - 1)); g.fillText(text, 0, 0); g.restore();
      const n1 = names[sd % names.length], n2 = names[(sd * 5 + 3) % names.length]; draw(n1, lerp(v0, v1, 0.34), 0.64 * big, 0.12 * (sd % 5 - 2)); draw(n2 === n1 ? 'spiral' : n2, lerp(v0, v1, 0.68), 0.6 * big, -0.1 * (sd % 3 - 1));
      const low = number(q), high = Math.min((q.side ? 15 : 13) * u, low * 0.95); g.font = high + 'px Hand'; g.textAlign = 'right'; g.translate(q.right - (q.side ? 15 : 12) * u, q.top + low); g.rotate(0.05); g.fillText('p. ' + (o.page || 1), 0, 0); g.restore(); Ink.boil = keep;
    }
    function grid(q) {
      const { rows, cols, z, x0, y0, u } = q, n = Math.max(rows, cols), w = [6.6, 6.6, 6.6, 6.6, 5.7, 5, 4.4, 4][n] * u, keep = Ink.boil, R = rnd(q.seed + 77), [r0, r1, r2, r3] = room(q).map((v) => clamp(v * 0.45, 0.5 * u, 8 * u)), j = () => R.range(-1, 1) * Math.min(1.5 * u, z * 0.016), out = []; Ink.boil = 0;      // held still: it is pulled once, and however often the page is painted again it stays where it was
      const pull = (len, m, down, back) => { const [e0, e1] = down ? [r0, r2] : [r3, r1], P = [[back ? -e1 : -e0, 0.42], [len * 0.04, 0.8], [len * 0.3, 1], [len * 0.55, 0.84], [len * 0.78, 0.92], [len * 0.94, 0.72], [len + (back ? e0 : e1), 0.5]].map(([a, d]) => { const s = back ? len - a : a, b = m + j(); return down ? { x: x0 + b, y: y0 + s, w: d * w } : { x: x0 + s, y: y0 + b, w: d * w }; }); out.push(Ink.brush(P, { step: 4, rough: 0.8, dry: 0.11, bristle: Math.max(0.9, w * 0.26), seed: 500 + out.length * 7 + q.seed % 60 })); };
      for (let i = 1; i < cols; i++) pull(rows * z, i * z, true, (i + q.seed) % 2); for (let i = 1; i < rows; i++) pull(cols * z, i * z, false, (i + q.seed) % 2 === 0); Ink.boil = keep; return out;
    }
    /* how far below the edge the number of the page stands: above the squares, where no ink gets to. A blot reaches so far out of its square (0.1) */
    const number = (q) => clamp(q.y0 - q.top - 0.1 * q.z - 2 * q.u, 9.5 * q.u, (q.side ? 21 : 18) * q.u);
    /* everything but the corner that has curled up */
    const around = (q, k) => trail([[q.left - 60, q.top - 60], [q.right + 60, q.top - 60], [q.right + 60, q.foot - k - 60], [q.right - k - 60, q.foot + 60], [q.left - 60, q.foot + 60]]);
    /* Strokes of a big dry brush, from outside the sheet towards its middle: long and close together at the corners, short ones along the sides, and every one of them ends in single bristles. Between them it is a little greyer there than in the middle: that is all the shade there is.
       How far they get depends on the squares, so that what lies in the corner can still be read. The number of the page and the corner that has curled up stay out of it */
    function gloom(g, q) {
      const { left: a, right: b, top: t, foot: l, u } = q, W = b - a, H = l - t, mx = (a + b) / 2, my = (t + l) / 2, R = rnd(q.seed + 211), size = Math.min(W, H) / 100, p = new Path2D(), hairs = new Path2D(), [r0, r1, r2, r3] = room(q), far = (x, y) => Math.min(15 * size, 0.4 * q.z + ((y < my ? r0 : r2) + Math.min(22 * u, x < mx ? r3 : r1)) * 0.6), low = number(q), free = [b - 47 * u, t - 20 * u, b - 7 * u, t + low + 5 * u]; g.save(); g.clip(q.cut.all); g.clip(around(q, q.cut.k));
      const tone = g.createRadialGradient(mx, my, Math.min(W, H) * 0.42, mx, my, Math.hypot(W, H) * 0.53); tone.addColorStop(0, 'rgba(58,44,34,0)'); tone.addColorStop(0.55, 'rgba(48,36,29,.1)'); tone.addColorStop(1, 'rgba(30,22,18,.42)'); g.fillStyle = tone; g.fillRect(a - 20 * u, t - 20 * u, W + 40 * u, H + 40 * u);
      const pull = (x, y, an, len, w) => {
        const c = Math.cos(an), s = Math.sin(an), bow = R.range(-0.09, 0.09) * len, at = (d, h) => { const v = d / len, k = h + bow * v * v; return [x + c * d - s * k, y + s * d + c * k]; }, n = 7, up = [], dn = []; for (let i = 0; i <= 8; i++) { const [X, Y] = at(len * i / 8, 0); if (X > free[0] && X < free[2] && Y > free[1] && Y < free[3]) return; } for (let i = 0; i <= n; i++) { const v = i / n, r = w * 0.5 * Math.pow(1 - v, 0.62) + 0.25 * u; up.push(at(v * len, -r * (1 + R.range(-0.16, 0.16)))); dn.push(at(v * len, r * (1 + R.range(-0.16, 0.16)))); } up.concat(dn.reverse()).forEach((A, i) => p[i ? 'lineTo' : 'moveTo'](A[0], A[1])); p.closePath();
        for (let i = 0; i < 4; i++) { const h = R.range(-0.62, 0.62) * w, d0 = len * R.range(0.25, 0.6), d1 = len * R.range(0.95, 1.5), A = at(d0, h), B = at(d1, h * 0.8), r = R.range(0.35, 0.95) * u; hairs.moveTo(A[0] + s * r, A[1] - c * r); hairs.lineTo(B[0], B[1]); hairs.lineTo(A[0] - s * r, A[1] + c * r); hairs.closePath(); }
      };
      const sides = [[a, t, 1, 0, W, 0, 1], [b, t, 0, 1, H, -1, 0], [b, l, -1, 0, W, 0, -1], [a, l, 0, -1, H, 1, 0]]; sides.forEach(([x, y, ux, uy, L, nx, ny]) => {
        const n = Math.round(L / (3.1 * size)); for (let j = 0; j <= n; j++) { const d = clamp(j / n + R.range(-0.5, 0.5) / n) * L, c = Math.min(d, L - d) / L, k = Math.pow(1 - Math.min(1, c / 0.33), 1.5); if (R() > 0.34 + 0.9 * k) continue; const out = 9 * u, X = x + ux * d - nx * out, Y = y + uy * d - ny * out, mid = Math.atan2(my - Y, mx - X), flat = Math.atan2(ny, nx), turn = Math.atan2(Math.sin(mid - flat), Math.cos(mid - flat)), len = out + size * (1.2 + 3.4 * R() * R()) + far(X, Y) * k * R.range(0.45, 1.2); pull(X, Y, flat + turn * lerp(0.8, 0.95, k) + R.range(-0.12, 0.12) + (1 - k) * 0.5 * (d < L / 2 ? 1 : -1), len, size * (0.8 + 2.5 * k) * R.range(0.6, 1.3)); }
      }); g.fillStyle = C.ink; g.fill(p); g.fill(hairs); g.restore();
    }
    function folded(g, q, x, y) { g.save(); g.clip(q.cut.rim); const u = q.u; for (const [x0, y0, x1, y1] of [[x, q.top, x, q.foot], [q.left, y, q.right, y]]) for (const [o, col, w, a] of [[1.5 * u, '#fffdf6', 2, 0.9], [0, '#a8946f', 1.5, 0.6]]) { g.globalAlpha = a; const n = 14, P = Array.from({ length: n + 1 }, (_, i) => ({ x: lerp(x0, x1, i / n) + (x0 === x1 ? o + noise1(i * 0.9, 5) * 0.8 * u : 0), y: lerp(y0, y1, i / n) + (x0 === x1 ? 0 : o + noise1(i * 0.9, 8) * 0.8 * u), w: w * u * (0.55 + 0.45 * noise1(i * 1.3, 11)) })); Ink.brush(P, { rough: 0.7, step: 6, seed: 611 }).fill(g, col); } g.restore(); }
    /* wood that hundreds have sat at: a few long scratches, and where the sheet lies it has cracked. gap: what is missing, lip: the edge that catches the light */
    function desk(g, q, [bx, by, bw, bh]) {
      const u = q.u, R = rnd(611 + q.seed % 7), gap = new Path2D(), lip = new Path2D(), cx = (q.left + q.right) / 2, cy = (q.top + q.foot) / 2, hw = (q.right - q.left) / 2, hh = (q.foot - q.top) / 2; g.fillStyle = C.ink; g.fillRect(bx, by, bw, bh);
      g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip(); g.lineCap = 'round'; for (const [col, n, w] of [['#201916', 34, 1.5], ['#2b231f', 15, 1]]) { const p = new Path2D(); for (let i = 0; i < n; i++) { const x = bx + R() * bw, y = by + R() * bh, s = R.range(50, 190) * u; p.moveTo(x, y); p.bezierCurveTo(x + s * 0.3, y + R.range(-3, 3) * u, x + s * 0.7, y + R.range(-4, 4) * u, x + s, y + R.range(-5, 5) * u); } g.strokeStyle = col; g.lineWidth = w * u; g.stroke(p); }
      const run = (x, y, a, len, w, n) => {
        const p = [[x, y, w]]; for (let i = 1; i <= n; i++) { a += R.range(-0.55, 0.55); const l = len / n * R.range(0.7, 1.3); x += Math.cos(a) * l; y += Math.sin(a) * l; p.push([x, y, w * (1 - i / n)]); if (n > 4 && i > 1 && i < n - 1 && R() < 0.45) run(x, y, a + (R() < 0.5 ? -1 : 1) * R.range(0.6, 1), len * 0.32, w * 0.55, 3); }
        p.forEach((s, i) => { const b = p[Math.min(p.length - 1, i + 1)], c = p[Math.max(0, i - 1)], L = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1; s[3] = -(b[1] - c[1]) / L; s[4] = (b[0] - c[0]) / L; }); p.forEach((s, i) => gap[i ? 'lineTo' : 'moveTo'](s[0] + s[3] * s[2], s[1] + s[4] * s[2])); for (let i = p.length - 1; i >= 0; i--) { const s = p[i]; gap.lineTo(s[0] - s[3] * s[2], s[1] - s[4] * s[2]); } gap.closePath(); p.forEach((s, i) => { const d = s[4] > 0 ? 1 : -1, e = s[2] + 0.7 * u; lip[i ? 'lineTo' : 'moveTo'](s[0] + s[3] * e * d, s[1] + s[4] * e * d); });
      };
      for (const a of [-2.5, -1.2, -0.55, 0.12, 0.8, 1.35, 2.2, 3.05]) { const c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c) / hw, Math.abs(s) / hh); run(cx + c * k * 0.97, cy + s * k * 0.97, a, R.range(64, 120) * u, 2.1 * u, 7); }
      g.fillStyle = '#060404'; g.fill(gap); g.strokeStyle = '#655a50'; g.lineWidth = 1.05 * u; g.lineJoin = 'round'; g.stroke(lip); g.restore();
    }
    return { cut, paint, jot, grid, folded, gloom, desk };
  })();

  BT.Marx = { C, X, O, crayon, redPencil, soak, lit, ready, swipe, body, breath, pull, trace, hair, sheet };
})(window.BT = window.BT || {});

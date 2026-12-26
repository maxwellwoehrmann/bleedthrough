/* THE MARKS, cut with the same knife as the people who write them: flat fill, a contour that is thin towards the light and thick away from it, one hard black, one small gleam. And with the one idea of the cover: where two strokes
   lie over each other it is black. So every X has a black heart, and every O bites its own tail.
   One square is 100 units, its middle 0,0. Plain functions on a canvas context, and they leave it as it was. const { X, O, .. } = BT.M12, after eng/util.js and eng/ink.js.
     X(g, { v 0..4 which hand, k 0..1 as far as it is written, wet 0..3 how soaked its square is: it has drunk, and on a full one it has a rim of paper round it })      O(g, { v, k })
     over(g, { v, k })  their O right over your X          redPencil(g, { v, t })  the O they can finish with, not inked yet          alarm(g, { v, t })  its square blushes. Goes first of all, under the soaked ink
     soak(g, n 0..3, { seed })  the paper of a square          ready(g, n, { dir 0 row, 90 column, 45, 135, soak: [[layers, seed], ..], k })  the strip under n squares, 0,0 the middle of its first one. Under the X's, over the soaked ink
     lit(g, { v, t, twice })  an X in a line that is ready; twice: in two of them
   Order on the page: alarm, soak, grid, marks, then the evening over all of it (multiply C.dusk), then ready, lit, over.
   px: how large the square is on the glass, in css pixels: one pen wrote all of this, so a small mark gets nearly the same line as a large one. Left out it is read off g. t: seconds */
(function (BT) {
  'use strict';
  const { sample, area, normals, pts, clamp, lerp, TAU } = BT.Ink.knife, C = { ink: '#120e18', blue: '#1729b4', red: '#d3231b', yellow: '#ffc914', cream: '#fffaf0', paper: '#f7f1e3', gleam: '#9fb0ff', rose: '#ffb7a6', rim: '#e9edff', dusk: '#cdc4e4', redDeep: '#7f0d16' };
  const { cos, sin, PI, hypot, min, max, abs } = Math, cache = new Map(), keep = (k, f) => { let q = cache.get(k); if (!q) cache.set(k, q = f()); return q; };

  /* one pen for everything: a small mark gets nearly the same line as a large one. [thin, thick] in units of the square, for squares over 78 pixels, over 44, and smaller */
  const px = (g, o) => { if (o.px) return o.px; const m = g.getTransform(); return hypot(m.a, m.b) * 100 / (window.devicePixelRatio || 1); };
  const pen = (p) => (p > 78 ? 0 : p > 44 ? 1 : 2), W = [[1.1, 5.4], [1.7, 7.4], [2.2, 9]];

  // ---------------------------------------------------------------- the knife
  /* Ink.form rounds the corners of its contour off a little, which nobody sees on a coat. These are big and have few corners, so here every corner is cut out to its point.
     q: points (or "x,y x,y! ..."). -> { inn, out }, two Path2D: the color and the ink round it. w [thin, thick], shade: where the thick side is, side -1 for a hole (its contour grows inwards) */
  function cut(str, w = W[0], shade = 1.1, side = 1, step = 2) {
    const q = sample(pts(str), true, step); if (area(q) < 0) q.reverse(); const n = q.length, E = [], sx = cos(shade), sy = sin(shade), inn = new Path2D(), out = new Path2D();
    for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1e-3, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, d = clamp((nx * sx + ny * sy) * side * 0.5 + 0.5); E.push([nx, ny, lerp(w[0], w[1], Math.pow(d, 1.5))]); }
    for (let i = 0; i < n; i++) {
      const [ax, ay, aw] = E[(i - 1 + n) % n], [bx, by, bw] = E[i], c = ax * by - ay * bx, p = q[i]; let x, y;
      if (abs(c) < 0.05) { const m = (aw + bw) / 2, l = hypot(ax + bx, ay + by) || 1; x = (ax + bx) / l * m; y = (ay + by) / l * m; } else { x = (aw * by - bw * ay) / c; y = (bw * ax - aw * bx) / c; const l = hypot(x, y), most = max(aw, bw) * 2.7; if (l > most) { x *= most / l; y *= most / l; } }
      if (side < 0) { x = -x; y = -y; }
      i ? inn.lineTo(p[0], p[1]) : inn.moveTo(p[0], p[1]); i ? out.lineTo(p[0] + x, p[1] + y) : out.moveTo(p[0] + x, p[1] + y);
    }
    inn.closePath(); out.closePath(); return { inn, out };
  }
  const flat = (str, step = 2) => { const p = new Path2D(); sample(pts(str), true, step).forEach((a, i) => (i ? p.lineTo(a[0], a[1]) : p.moveTo(a[0], a[1]))); p.closePath(); return p; };
  /* an open line with a width at every point */
  function sliver(str, step = 2) { const q = sample(pts(str), false, step), N = normals(q, false), p = new Path2D(); q.forEach((a, i) => p.lineTo(a[0] + N[i][0] * a[2] / 2, a[1] + N[i][1] * a[2] / 2)); for (let i = q.length - 1; i >= 0; i--) p.lineTo(q[i][0] - N[i][0] * q[i][2] / 2, q[i][1] - N[i][1] * q[i][2] / 2); p.closePath(); return p; }
  const fill = (g, p, col, rule) => { g.fillStyle = col; rule ? g.fill(p, rule) : g.fill(p); }, inside = (g, f) => { g.save(); f(); g.restore(); };
  /* what only breathes is painted once and then put there as a picture, at a size it is never blown up from. r: how far it reaches */
  function sprite(g, key, r, draw) {
    const m = g.getTransform(), z = Math.pow(2, Math.ceil(Math.log2(hypot(m.a, m.b)) * 3) / 3), c = keep('s' + key + z.toFixed(3), () => { const n = Math.ceil(r * 2 * z), cv = document.createElement('canvas'), q = cv.getContext('2d'); cv.width = cv.height = n; q.setTransform(z, 0, 0, z, n / 2, n / 2); draw(q); return cv; }), w = c.width / z;
    g.drawImage(c, -w / 2, -w / 2, w, w);
  }

  // ---------------------------------------------------------------- X
  /* A stroke stands in its own space: how far along it, 0..100, and how far to its side. [from, to, outline, its black, its gleam, and where the brush has parted]. To the side: + is the lower left of the first stroke and the upper left of the second */
  const lay = (x0, y0, x1, y1, str) => { const dx = x1 - x0, dy = y1 - y0, l = hypot(dx, dy); return pts(str).map((p) => ({ x: x0 + dx * p.x / 100 - dy / l * p.y, y: y0 + dy * p.x / 100 + dx / l * p.y, w: p.w, c: p.c })); };
  const HANDS = [
    [[-38, -40, 40, 40, '-3,-8! 5,-15! 34,-12 70,-11.5 108,-17! 95,14! 64,11 32,12 0,14!', '55,-20! 61,-4! 70,1! 94,17! 40,22!', '3,-7.6,.4 13,-8.9,3 29,-7.6,.4'], [38, -42, -39, 42, '-3,-14! 2,12! 34,10.5 72,8 111,-3! 74,-13 34,-12.6', null, '6,6.6,.4 18,7.3,3 33,6,.4']],
    [[-40, -37, 40, 39, '-3,-14! 30,-13 68,-9 111,4! 72,12 30,13 -6,11!', '55,-20! 60,-3! 71,2! 92,15! 40,22!', '2,-9,.4 14,-9.4,3 29,-8.6,.4'], [34, -44, -38, 41, '-5,-6! 3,14! 40,10 72,11 103,18! 96,8.6! 109,4.4! 99,-1.6! 110,-10! 64,-12 30,-12 4,-16!', null, '8,8.4,.4 20,7.3,3 34,6,.4', ['99,8.8,3.4 88,8.2,2.6 67,6.4,.3', '102,-1.7,3.4 90,-1.8,2.8 60,-1.6,.3']]],
    [[-37, -43, 41, 39, '-3,-11! 28,-17.5 60,-14.5 112,-6! 98,16! 60,8 28,7 -1,14!', '54,-20! 58,-7! 71,-4! 92,16! 40,22!', '4,-8.6,.4 16,-12.2,3 32,-11.8,.4'], [41, -38, -42, 41, '-5,-8! 1,14! 36,14.5 72,13 113,7! 98,-13! 62,-9 30,-10', null, '6,8.8,.4 18,10.4,3 33,9.6,.4']],
    [[-42, -39, 38, 42, '-2,-14! 36,-14 74,-13 101,-12! 107,8! 70,15 34,14 -4,12!', '55,-20! 60,-5! 72,2! 96,14! 40,22!', '3,-9.4,.4 14,-10.2,3 30,-9.6,.4'], [36, -42, -43, 42, '-7,3! 4,13! 36,11 70,8 112,-2! 72,-11 34,-12 2,-15!', null, '9,8,.4 20,7.3,3 34,6,.4']],
    [[-35, -44, 38, 43, '-6,-7! 3,-15! 36,-11 72,-12 111,-9! 98,16! 64,13 30,11 1,13!', '55,-20! 59,-5! 70,1! 94,17! 40,22!', '6,-9.4,.4 16,-9,3 31,-7.4,.4'], [38, -41, -43, 38, '-2,-16! -3,12! 34,13 70,14 111,11! 98,4! 106,-0.6! 95,-4.6! 100,-14! 66,-10 30,-11.6', null, '3,7.6,.4 16,8.6,3 32,8.4,.4', ['101,4.2,3.4 90,4.4,2.8 62,4.6,.3', '98,-4.8,3.4 88,-4.6,2.4 72,-3.8,.3']]],
  ];
  const strokes = (v, s) => keep('x' + v + s, () => HANDS[v].map(([a, b, c, d, str, dark, shine, hairs = []]) => ({ ...cut(lay(a, b, c, d, str), W[s], 1.1, 1, 1), from: [a, b], to: [c, d], dark: dark && flat(lay(a, b, c, d, dark), 1), shine: sliver(lay(a, b, c, d, shine), 1), hairs: hairs.map((q) => sliver(lay(a, b, c, d, q), 1)) })));
  /* only the first k of a stroke: everything in front of a slanted cut across it is not there yet. ahead: so far in front of the color the black already is */
  function upto(g, s, k, ahead = 0) { const [x0, y0] = s.from, [x1, y1] = s.to, l = hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / l, dy = (y1 - y0) / l, e = -14 + (l + 34) * k + ahead, q = (a, b) => [x0 + dx * a - dy * b, y0 + dy * a + dx * b]; g.beginPath(); g.moveTo(...q(-60, -60)); g.lineTo(...q(e - 14, -60)); g.lineTo(...q(e + 14, 60)); g.lineTo(...q(-60, 60)); g.closePath(); g.clip(); }

  const XZ = 0.89, OZ = 0.95;      // there is paper round every mark
  function X(g, o = {}) {
    const v = abs(o.v || 0) % 5, k = o.k === undefined ? 1 : o.k, s = pen(px(g, o)), [A, B] = strokes(v, s), a = clamp(k / 0.44), b = clamp((k - 0.5) / 0.44), blue = o.fill || C.blue, ink = o.ink || C.ink, wet = clamp(o.wet || 0, 0, 3), fat = XZ * (1 + 0.022 * wet); if (k <= 0) return; g.save(); g.scale(fat, fat); if (o.solid) { fill(g, A.out, o.solid); fill(g, B.out, o.solid); g.restore(); return; }
    const part = (S, q, f, ahead) => { if (q > 0) inside(g, () => { if (q < 1) upto(g, S, q, ahead); f(); }); };
    if (wet > 2) { g.strokeStyle = C.rim; g.lineJoin = 'miter'; g.miterLimit = 4; g.lineWidth = W[s][0] * 3.4; part(A, a, () => g.stroke(A.out), 3); part(B, b, () => g.stroke(B.out), 3); }
    part(A, a, () => fill(g, A.out, ink), 3); part(B, b, () => fill(g, B.out, ink), 3); part(A, a, () => fill(g, A.inn, blue)); if (b > 0.5) part(A, clamp(b * 2 - 0.6), () => { g.clip(A.out); fill(g, A.dark, ink); });
    part(B, b, () => { fill(g, B.inn, blue); g.clip(A.inn); fill(g, B.inn, ink); g.strokeStyle = ink; g.lineWidth = 0.9; g.stroke(B.inn); });
    if (b >= 1 && s < 1) B.hairs.forEach((p) => fill(g, p, ink)); if (a >= 1 && o.gleam !== 0) fill(g, A.shine, C.gleam); if (b >= 1 && o.gleam !== 0) fill(g, B.shine, C.gleam); g.restore();
  }

  // ---------------------------------------------------------------- O
  /* One pull, against the clock, and it goes on over its own beginning: there it lies twice, and is black. a0 where it begins, more: so many degrees too far, r: half of its height and width, lean, h: how thick it is (half of it) on the way,
     off: how far out the end has drifted, cuts: how slanted the knife stood at the beginning and at the end. dark: the shadow, in degrees */
  const ROUNDS = [
    { a0: -50, more: 25, r: [32.8, 29], lean: -0.7, h: [12.2, 13, 13.8, 10.8, 11.6], off: 7, cuts: [9, 25], bump: [0.012, 1.2, 0.008, 0.4] },
    { a0: -72, more: 23, r: [32.6, 29.4], lean: 1.1, h: [12.4, 14, 12.8, 10.4, 11.4], off: 6.4, cuts: [-7, 23], bump: [0.014, 0.2, 0.006, 2] },
    { a0: -36, more: 27, r: [33.2, 28.8], lean: -0.15, h: [11.4, 12.4, 14.2, 11.4, 11.2], off: 7.2, cuts: [12, 24], bump: [0.012, 2.4, 0.008, 1.1] },
    { a0: -90, more: 24, r: [32.6, 29.2], lean: -1.2, h: [12.8, 14.2, 13, 10.8, 11.8], off: 6.4, cuts: [6, 27], bump: [0.014, 3.6, 0.008, 0.2] },
    { a0: -60, more: 28, r: [33.4, 28.8], lean: 0.4, h: [11.8, 13, 14, 11.2, 11.4], off: 7.4, cuts: [-9, 23], bump: [0.012, 5, 0.01, 3] },
  ];
  const thick = (q, u) => { const x = clamp(u) * (q.h.length - 1), i = min(q.h.length - 2, Math.floor(x)), f = x - i, v = f * f * (3 - 2 * f); return lerp(q.h[i], q.h[i + 1], v); };
  const reach = (q, a, side) => { const c = cos(a - q.lean), s = sin(a - q.lean), [b3, p3, b5, p5] = q.bump; return q.r[0] * q.r[1] / hypot(q.r[1] * c, q.r[0] * s) * (1 + b3 * cos(3 * a + p3 + side * 0.5) + b5 * cos(5 * a + p5 - side)); };
  const corners = (list) => list.map((p) => ({ x: p[0], y: p[1], w: 0, c: true }));
  /* the piece between u0 and u1 of the way (0..1), cut at both ends */
  function round(q, u0, u1) {
    const all = 360 + q.more, L = [], R = [], n = max(4, Math.ceil((u1 - u0) * 110));
    const at = (u, side, slant) => { const a = (q.a0 - all * u - slant * side) * PI / 180, over = clamp((u * all - 300) / (all - 300)), r = reach(q, a, side) + (side > 0 ? q.off * over * over : -1.5 * over) + side * thick(q, u); return [cos(a) * r, sin(a) * r]; };
    for (let i = 0; i <= n; i++) { const u = lerp(u0, u1, i / n), e0 = max(0, 1 - (u - u0) * all / 24), e1 = max(0, 1 - (u1 - u) * all / 40), sl = -q.cuts[0] * e0 + q.cuts[1] * e1; L.push(at(u, 1, sl)); R.push(at(u, -1, sl)); }
    return corners(L.concat(R.reverse()));
  }
  /* a sickle that lies on the way from u0 to u1. deep: how far in from the outer edge it reaches in the middle (0..1 of the thickness). thin > 0: it does not touch the edge */
  function sickle(q, u0, u1, deep, thin = 0) {
    const all = 360 + q.more, out = [], inn = [], n = 26, at = (u, w) => { const a = (q.a0 - all * u) * PI / 180, r = reach(q, a, 1) + w * thick(q, u); return [cos(a) * r, sin(a) * r]; };
    for (let i = 0; i <= n; i++) { const t = i / n, u = lerp(u0, u1, t), m = sin(PI * t) ** 0.8; if (thin) { out.push(at(u, 0.52 + thin * m)); inn.push(at(u, 0.52 - thin * m)); } else { out.push(at(u, 1.6)); inn.push(at(u, 1.02 - deep * m)); } } return corners(out.concat(inn.reverse()));
  }
  /* round and closed: an edge outside and one inside, and the end that has run on over the beginning */
  function closed(v, s) {
    return keep('O' + v + s, () => {
      const q = ROUNDS[v], w = W[s], all = 360 + q.more, edge = (side) => { const p = []; for (let i = 0; i < 150; i++) { const d = i / 150 * 360, a = (q.a0 - d) * PI / 180, u = d / all, m = clamp((d - 300) / 60), h = lerp(thick(q, u), thick(q, 0), m * m * (3 - 2 * m)), r = reach(q, a, side) + side * h; p.push([cos(a) * r, sin(a) * r]); } return corners(p); };
      const o = cut(edge(1), w, 1.1, 1, 50), h = cut(edge(-1), [w[0], w[1] * 0.9], 1.1, -1, 50), both = (a, b) => { const p = new Path2D(a); p.addPath(b); return p; };
      return { black: both(o.out, h.out), red: both(o.inn, h.inn), hole: both(flat('-99,-99! 99,-99! 99,99! -99,99!'), h.inn), open: both(flat('-99,-99! 99,-99! 99,99! -99,99!'), h.out), eye: h.inn, tail: cut(round(q, 0.7, 1), w, 1.1, 1, 50), head: flat(round(q, 0, 0.3), 50), dark: flat(sickle(q, 0.43, 0.75, 0.36), 50), shine: flat(sickle(q, 0.12, 0.26, 0, 0.1), 50) };
    });
  }
  function O(g, o = {}) {
    const v = abs(o.v || 0) % 5, k = o.k === undefined ? 1 : clamp(o.k), s = pen(px(g, o)), red = o.fill || C.red, ink = o.ink || C.ink; if (k <= 0.02) return; g.save(); g.scale(OZ, OZ); pull(g, o, v, k, s, red, ink); g.restore();
  }
  function pull(g, o, v, k, s, red, ink) {
    if (k < 1) { const u = Math.round(k * 40) / 40, q = ROUNDS[v], R = keep('o' + v + s + '.' + u, () => cut(round(q, 0, max(0.03, u)), W[s], 1.1, 1, 50)); fill(g, R.out, ink); fill(g, R.inn, red); if (u * (360 + q.more) > 330) inside(g, () => { g.clip(keep('oa' + v, () => flat(round(q, 0, 0.3), 50))); fill(g, keep('ob' + v + u, () => flat(round(q, 0.62, u), 50)), ink); }); return; }
    const R = closed(v, s); fill(g, R.black, ink, 'evenodd'); const q = ROUNDS[v], a1 = (q.a0 - 302) * PI / 180;
    inside(g, () => { g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 12; i++) g.lineTo(cos(a1 - i / 12 * 2.4) * 99, sin(a1 - i / 12 * 2.4) * 99); g.closePath(); g.clip(); g.clip(R.open, 'evenodd'); fill(g, R.tail.out, ink); }); fill(g, R.red, red, 'evenodd'); inside(g, () => { g.clip(R.hole, 'evenodd'); fill(g, R.tail.inn, red); });
    inside(g, () => { g.clip(R.black, 'evenodd'); fill(g, R.dark, ink); }); fill(g, R.shine, C.rose); inside(g, () => { g.clip(R.head); g.clip(R.hole, 'evenodd'); fill(g, R.tail.inn, ink); });
  }
  // ---------------------------------------------------------------- their O right over your X
  /* It lands on it flat, and what was yours sticks out on all sides and shows through: dark red, as good as black, where both lie. They have crossed you out with your own X */
  function over(g, o = {}) {
    const v = abs(o.v || 0) % 5, w = (v + 1) % 5, k = o.k === undefined ? 1 : clamp(o.k), s = pen(px(g, o)), [A, B] = strokes(v, s), z = 0.93;
    g.save(); g.scale(1.17, 1.17); X(g, { ...o, v, k: 1, wet: 0, gleam: 0 }); g.restore(); if (k <= 0.02) return;
    g.save(); g.scale(z, z); O(g, { ...o, v: w, k }); g.restore(); 
    inside(g, () => { g.scale(z * OZ, z * OZ); if (k < 1) g.clip(keep('oc' + w + Math.round(k * 40), () => cut(round(ROUNDS[w], 0, max(0.03, Math.round(k * 40) / 40)), W[s], 1.1, 1, 50)).inn); else g.clip(closed(w, s).red, 'evenodd'); g.scale(1 / z / OZ, 1 / z / OZ); g.scale(1.17 * XZ, 1.17 * XZ); fill(g, A.inn, C.redDeep); fill(g, B.inn, C.redDeep); });
    if (k >= 1) { g.save(); g.scale(z * OZ, z * OZ); const R = closed(w, s); fill(g, R.eye, C.ink); inside(g, () => { g.clip(R.black, 'evenodd'); fill(g, R.dark, C.ink); }); fill(g, R.shine, C.rose); inside(g, () => { g.clip(R.head); g.clip(R.hole, 'evenodd'); fill(g, R.tail.inn, C.ink); }); g.restore(); }
  }

  // ---------------------------------------------------------------- the red pencil
  /* Before anything is inked it stands there in red pencil. So this is their O as far as it is thought: gone round more than once, shaded in with a few strokes, and no black in it anywhere. t: seconds, it beats */
  function redPencil(g, o = {}) {
    const v = abs(o.v || 0) % 5, t = o.t || 0, s = pen(px(g, o)), R = closed(v, s), beat = 0.5 - 0.5 * cos(t * TAU * 0.8), w = [2.8, 4.4, 6][s], z = OZ * (1 + 0.035 * beat);
    const P = keep('p' + v + s, () => {
      const q = ROUNDS[v], loop = (side, from, n, dr) => { const p = []; for (let i = 0; i <= 60; i++) { const a = (q.a0 + from - n * i / 60) * PI / 180, r = reach(q, a, side) + side * (thick(q, ((i / 60 * n) % 360) / 390) + dr * (i / 60 - 0.4)); p.push({ x: cos(a) * r, y: sin(a) * r, w: w * (0.35 + 1.15 * sin(PI * clamp(i / 60 * 0.94 + 0.03)) ** 0.7) * (1 + 0.25 * cos(i * 0.21 + side)), c: false }); } return sliver(p, 3); };
      const hatch = [], n = [9, 7, 6][s], m = new Path2D(); for (let i = 0; i < n; i++) { const x = lerp(-60, 60, (i + 0.5) / n) + (i % 2 ? 1.6 : -1.6); m.addPath(sliver([{ x: x + 26, y: -52, w: 1 }, { x: x, y: 0, w: w * 1.25 }, { x: x - 26, y: 52, w: 1 }], 4)); }
      return { lines: [loop(1, 14, 420, 3.4), loop(-1, 60, 400, -2.6)], m };
    });
    g.save(); g.scale(z, z); sprite(g, 'red' + v + s, 56, (g) => { inside(g, () => { fill(g, R.red, '#fff0ea', 'evenodd'); g.clip(R.red, 'evenodd'); fill(g, P.m, C.red); }); P.lines.forEach((p) => fill(g, p, C.red)); }); g.restore();
  }
  /* and the paper under it blushes: this is the square to look at. It goes under the soaked ink, not over it */
  function alarm(g, o = {}) { const d = abs(o.v || 0) % 2, beat = 0.5 - 0.5 * cos((o.t || 0) * TAU * 0.8); fill(g, keep('al' + d, () => flat(d ? '-48,-47! 0,-48.6 48,-46! 46.4,0 48,48! 2,46.6 -47,48.4! -48.4,4' : '-47,-48.4! 4,-46.6 48.4,-48! 48,4 46.6,47! -4,48.6 -48.4,46! -46.8,-2')), beat > 0.5 ? '#ffc4b6' : '#ffd0c4'); }

  // ---------------------------------------------------------------- ready to go
  /* Yellow is GO!, and nothing else is. A strip of the cover is slid in under everything that would go: dir 0 a row, 90 a column, 45 and 135 the diagonals. 0,0 is the middle of its first square, n: how many. It goes under the X's */
  function ready(g, n, o = {}) {
    const d = o.dir || 0, dia = d % 90 ? Math.SQRT2 : 1, l = (n - 1) * 100 * dia, s = pen(px(g, o)), h = o.wide || [35, 41, 45][s] * (dia > 1 ? 0.92 : 1), e = dia > 1 ? 50 : 45, j = (abs(o.seed || 0) % 3 - 1) * 1.5, k = o.k === undefined ? 1 : o.k;
    const p = keep(['r', n, d, s, h, j].join(), () => cut([[-e - 9, -h + 4 + j, 1], [l * 0.3, -h - 2, 0], [l * 0.7, -h + 2 - j, 0], [l + e + 1, -h - 1, 1], [l + e + 12, 2, 1], [l + e - 2, h + 1 - j, 1], [l * 0.66, h + 2, 0], [l * 0.28, h - 2 + j, 0], [-e + 2, h + 2, 1], [-e - 3, 6, 1]].map(([x, y, c]) => ({ x, y, w: 0, c: !!c })), [W[s][0], W[s][1] * 1.15], 1.1 - d * PI / 180, 1, 4));
    g.save(); g.rotate(d * PI / 180); if (k < 1) { g.beginPath(); g.rect(-90, -90, (l + 180) * k, 180); g.clip(); } fill(g, p.out, C.ink); fill(g, p.inn, C.yellow);
    if (o.soak) { g.clip(p.inn); o.soak.forEach(([m, seed], i) => { if (!m) return; g.save(); g.translate(i * 100 * dia, 0); g.rotate(-d * PI / 180); soak(g, m, { seed, tones: GLOW, glow: true }); g.restore(); }); }
    g.restore();
  }
  /* an X in a line that is ready: the black in its heart has caught fire. t seconds */
  const FLARE = ['1,-19! 3.4,-7.6! 11,-13! 7.8,-4.2! 18,-3! 8.6,2.6! 14,11! 5,7.6! 3,19! -1.8,8.2! -10,13! -7.2,4! -18,3! -7.8,-2.2! -13,-11! -4.6,-7!', '-2,-18! 3.4,-8! 9,-14! 7.4,-5.4! 19,-5! 9,1! 15,8! 6.4,6.8! 7,17! 0,8.6! -7,17! -6,6! -17,7! -8.6,0! -15,-8! -5.4,-6.6!'];
  function lit(g, o = {}) {
    const t = o.t || 0, v = abs(o.v || 0) % 5, s = pen(px(g, o)), beat = 0.5 - 0.5 * cos(t * TAU * 1.1), z = [0.98, 0.93, 0.9][s] * (1 + 0.04 * beat), [A, B] = HANDS[v]; g.save(); g.scale(z, z); sprite(g, 'lit' + v + s, 62, (q) => X(q, { v, px: [120, 60, 34][s] }));
    const x = (A[0] + A[2] + B[0] + B[2]) / 4 * XZ, y = (A[1] + A[3] + B[1] + B[3]) / 4 * XZ, f = (0.82 + 0.3 * beat) * (o.twice ? 1.3 : 1); g.translate(x, y - 0.6); g.rotate(0.12 * sin(t * 2)); g.scale(f, f); fill(g, keep('fl' + v % 2, () => flat(FLARE[v % 2], 1)), C.yellow); g.restore();
  }

  // ---------------------------------------------------------------- soaked paper
  /* Ink that has gone into the page: flat, no contour, no gleam, and never as dark as what stands on it. One layer is a puddle, two are two puddles (and where both lie it is darker), three fill the square to its lines, and then it shines */
  const POOLS = [
    ['8,-49! 14,-30 24,-28 46,-36! 33,-12 33,0 49,16! 28,22 20,28 12,49! -2,32 -14,30 -40,43! -30,16 -32,6 -49,-8! -30,-16 -24,-24 -32,-46! -12,-32 -2,-34', '-46,-47! -16,-41 16,-42 47,-48! 42,-18 43,14 48,46! 18,41 -14,43 -47,47! -42,16 -41,-14'],
    ['-10,-49! -4,-31 12,-30 38,-44! 30,-20 32,-8 49,2! 32,14 30,24 38,46! 16,32 2,33 -14,49! -18,30 -28,24 -48,28! -33,8 -33,-6 -46,-32! -26,-26 -18,-32', '-48,-46! -14,-42 18,-41 46,-47! 41,-12 42,16 47,48! 14,43 -18,41 -46,46! -43,14 -42,-18'],
  ];
  const SOAK = ['#c3ccf6', '#93a2ee', '#6f82e2', '#5267d6'], GLOW = ['#ffb400', '#fb9b00', '#fb9b00', '#f48400'];
  function soak(g, n, o = {}) {
    n = clamp(Math.round(n), 0, 3); if (!n) return; const d = abs(o.seed || 0), P = keep('pool' + d % 2, () => POOLS[d % 2].map((q) => flat(q))), turn = (d % 4) * PI / 2, T = o.tones || SOAK;
    if (n === 3) {      // through and through: there is no paper left, there is a pool in the page. The edge of the paper throws its shadow into it
      fill(g, keep('well', () => flat('-50,-50! 50,-50! 50,50! -50,50!')), T[2]); inside(g, () => { g.rotate(turn); fill(g, P[0], T[3]); });
      if (o.glow) return; fill(g, keep('rim' + d % 2, () => flat(d % 2 ? '-50,-50! 50,-50! 50,-46! 18,-43.6 -16,-44.6 -43,-42.4! -44.6,-10 -43.4,22 -46.4,50! -50,50!' : '-50,-50! 50,-50! 50,-46.6! 22,-44 -20,-43.4 -42.6,-42.6! -43.4,-14 -45,14 -46.6,50! -50,50!')), C.ink);
      fill(g, keep('wet', () => sliver('-37,-14,.5 -36.4,-30,3.4 -29,-37,3.6 -10,-38,.5')), '#e9edff'); return;
    }
    g.save(); g.rotate(turn); if (n > 1) fill(g, P[1], T[0]); fill(g, P[0], T[n - 1]); g.restore();
  }

  BT.M12 = { X, O, over, redPencil, alarm, soak, ready, lit, C, cut, flat, sliver };
})(window.BT = window.BT || {});

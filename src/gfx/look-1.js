/* TIC TAC GO: the marks, the ink in the paper and the pad itself, by brush. Plain functions on a canvas context. One square is 100 units, 0,0 its middle. Needs BT.Ink, and BT.Figure for the blots.
     X(g, {v 0..4 which hand, k 0..1 as far as it is written, lit: it lies on the yellow, fat})      O(g, the same)      fat: how much broader the brush is than it should be, for small pictures (fatOf(size) says)
     crayon(g, {v, k})   an X that a five-year-old has written for you
     redPencil(g, {v, t})   they can finish here next: the O they would write, not filled in yet      soak(g, n 1.., {seed, over, k})   what has soaked into the paper      lit(g, {v, fat})   an X on the yellow
     ready.all(g, [[[x, y], ...], ...], {k, unit, col})   the yellow stroke under a line that is ready: the middles of its squares, unit the side of a square, k 0..1 it shoots out. After the grid, before the marks
     ready.dab(g, x, y, unit, seed)   the same paint on one square      swipe(g, a, b, {w, col, seed, k})   any such stroke, from a to b
     stroke('x,y,width ...', {seed, dry, rough, fat}) -> s, fill(g, s, col, k), rim(g, [s], k)   any pull of the same brush, in squares of 100: marks.js writes with it as well
     arrow(g, L, col, z, {head, w})   an arrow, L long, from 0,0 along x        corners(g, x, y, a, b, col, z, m)   four corners round x,y, a and b how far out, corner(g, col, z, m) one of them, its point at 0,0        chevron(g, h, col, z)   its point at 0,0        turnback(g, k, col, z)   once round, the wrong way. z: the side of a square. All of them have a rim of bare paper, and the cream ones one of ink
     sheet.*   the pad: see down there
   HOW IT LOOKS. The owner has chosen it from a picture (tools/scene-preview.html, page()), and its recipe is the one in here, number by number: slim strokes, one flat colour each, an edge that trembles a little and an end that runs dry. No grain, no gloss, no shadow, no rim as long as a mark just lies there. When in doubt, leave it out */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, { TAU, clamp, lerp, smooth, noise1, rnd, normals } = Ink;
  const C = { ink: '#14100f', blue: '#1729b4', red: '#d3231b', yellow: '#ffc914', paper: '#f7f1e3', under: '#e9dfca', cream: '#fffaf0', soak: '#5a6fe0', blush: '#f8cbb9', rule: 'rgba(20,16,15,.17)' };

  // ---------------------------------------------------------------- the brush
  /* The picture was drawn with squares of 85, and how broad a brush is and how much it trembles was made for that. So a stroke is made in squares of 85, and laid down a little larger.
     full: the finished stroke, its dry end as well. bank: the same one without it, left side there and right side back, to write it bit by bit */
  const U = 100 / 85;
  function stroke(str, o = {}) {
    const k = o.fat || 1, pt = Ink.pts(str).map((p) => ({ x: p.x / U, y: p.y / U, w: p.w / U, c: p.c })), seed = o.seed || 1, opt = { rough: o.rough === undefined ? 0.8 : o.rough, seed, k, bristle: o.bristle, step: o.step };
    const keep = Ink.boil; Ink.boil = 0; const bank = Ink.brush(pt, opt).v[0][0], full = o.dry ? Ink.brush(pt, Object.assign({ dry: o.dry }, opt)).p[0] : Ink.brush(pt, opt).p[0]; Ink.boil = keep; return { full, bank, n: bank.length / 4 };
  }
  /* the first k of it: both banks up to there, and a round wet tip */
  function part(s, k) {
    const e = Math.max(1, Math.round(k * (s.n - 1))), b = s.bank, p = new Path2D(), at = (i) => [b[i * 2], b[i * 2 + 1]], m = s.n * 2 - 1; p.moveTo(b[0], b[1]); for (let i = 1; i <= e; i++) p.lineTo(b[i * 2], b[i * 2 + 1]);
    const [x0, y0] = at(e), [x1, y1] = at(m - e), [x2, y2] = at(e - 1), [x3, y3] = at(m - e + 1), dx = (x0 + x1 - x2 - x3) / 2, dy = (y0 + y1 - y2 - y3) / 2, l = Math.hypot(dx, dy) || 1, w = Math.hypot(x1 - x0, y1 - y0) * 0.5; p.quadraticCurveTo((x0 + x1) / 2 + dx / l * w * 1.3, (y0 + y1) / 2 + dy / l * w * 1.3, x1, y1); for (let i = m - e; i <= m; i++) p.lineTo(b[i * 2], b[i * 2 + 1]); p.closePath(); return p;
  }
  const path = (s, k = 1) => (k >= 1 ? s.full : part(s, k)), fill = (g, s, col, k = 1) => { if (k <= 0) return; g.save(); g.scale(U, U); g.fillStyle = col; g.fill(path(s, k)); g.restore(); };
  /* bare paper round all of them: only for what lies on the yellow or on black */
  const RIM = 2.1, rim = (g, list, ks, w = RIM, col = C.cream) => { g.save(); g.scale(U, U); g.strokeStyle = col; g.lineJoin = g.lineCap = 'round'; g.lineWidth = w * 2; list.forEach((s, i) => { const k = ks ? ks[i] : 1; if (k > 0) g.stroke(path(s, k)); }); g.restore(); };
  /* A mark for somebody else's ground (a card, a badge, one flat colour): the strokes, and if it has to be an edge inside of them */
  const plain = (g, list, ks, col, ink) => { g.save(); g.scale(U, U); g.lineJoin = 'round'; list.forEach((s, i) => { if (ks[i] <= 0) return; const p = path(s, ks[i]); if (ink && ink !== col) { g.save(); g.clip(p); g.fillStyle = col; g.fill(p); g.strokeStyle = ink; g.lineWidth = 4; g.stroke(p); g.restore(); } else { g.fillStyle = col; g.fill(p); } }); g.restore(); };
  /* In a small picture a slim line gets lost: there the brush is broader, in three steps. On the page it is what it is */
  const FATS = [1, 1.16, 1.34, 1.55], fatOf = (size) => { const f = 55 / (size || 100); return FATS.reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a)); };

  // ---------------------------------------------------------------- X and O
  /* Five hands. The first one is the picture itself, the others are a little off it. Two pulls for an X, the second one runs dry, and one for an O, from the top and against the clock, and it does not quite meet */
  const made = new Map(), once = (key, f) => { let s = made.get(key); if (!s) { if (made.size > 300) made.clear(); made.set(key, (s = f())); } return s; };
  const xs = (v, fat = 1) => once('x' + v + '/' + fat, () => { const R = rnd(v * 37 + 11), j = (a) => (v ? R.range(-a, a) : 0), u = 31, P = (x, y, w, a) => `${(x + j(a)).toFixed(2)},${(y + j(a)).toFixed(2)},${w * U}`; return [stroke([P(-u, -u, 7, 2.4), P(0, 0, 9, 1.4), P(u, u, 6, 2.6)].join(' '), { seed: v * 9 + 31, fat }), stroke([P(u, -u, 6, 2.6), P(0, 0, 9, 1.4), P(-u, u, 7, 2.6)].join(' '), { seed: v * 9 + 35, fat, dry: 0.13 })]; });
  const os = (v, fat = 1) => once('o' + v + '/' + fat, () => { const R = rnd(v * 41 + 23), j = (a) => (v ? R.range(-a, a) : 0), u = 33, P = (x, y, w, a = 1.5) => `${(x * u + j(a)).toFixed(2)},${(y * u + j(a)).toFixed(2)},${w * U}`; return [stroke([P(0.2, -1, 5), P(-1, -0.2, 9), P(-0.1, 1, 9), P(1, 0.1, 8), P(0.1, -1.05, 5, 2)].join(' '), { seed: v * 9 + 81, fat, dry: 0.1 })]; });
  function X(g, o = {}) { const k = o.k === undefined ? 1 : o.k; if (k <= 0) return; const list = xs((o.v || 0) % 5, o.fat), ks = k >= 1 ? [1, 1] : [clamp(k / 0.46), clamp((k - 0.54) / 0.46)]; if (o.col) return plain(g, list, ks, o.col, o.ink); if (o.lit) rim(g, list, ks); list.forEach((s, i) => fill(g, s, C.blue, ks[i])); }
  function O(g, o = {}) { const k = o.k === undefined ? 1 : clamp(o.k); if (k <= 0) return; const list = os((o.v || 0) % 5, o.fat); if (o.col) return plain(g, list, [k], o.col, o.ink); if (o.lit) rim(g, list, [k]); fill(g, list[0], C.red, k); }
  const lit = (g, o = {}) => X(g, { v: o.v, fat: o.fat, lit: true });

  // ---------------------------------------------------------------- the X somebody small has written for you
  /* Wax crayon, pressed hard, crooked, and no line goes where it was meant to. It is blue, so it is yours.
     k 0..1 as far as he is: a stroke, a hop, the other stroke, and the crayon goes. crayon.at(v, k) -> {x, y, up 0..1} where its point is in the meantime. crayon.stub(g, s) the crayon itself, its point at 0,0. crayon.line(g, points, w) whatever else he draws */
  /* from where to where, how far the arm swings out on the way, and what the hand does meanwhile: it trembles */
  const kid = (x0, y0, x1, y1, bow, sd) => { const P = [], l = Math.hypot(x1 - x0, y1 - y0), n = Math.round(l / 3), a = -(y1 - y0) / l, b = (x1 - x0) / l; for (let i = 0; i <= n; i++) { const u = i / n, h = bow * Math.sin(u * Math.PI) + 5.4 * noise1(u * 5.2 + sd, sd) + 2.6 * noise1(u * 13 + sd, sd + 5); P.push([lerp(x0, x1, u) + a * h, lerp(y0, y1, u) + b * h]); } return { P, N: normals(P, false) }; };
  const KID = [[kid(-41, -45, 40, 47, 5, 3), kid(43, -37, -46, 38, -6, 8)], [kid(-46, -34, 47, 36, -6, 14), kid(32, -49, -36, 47, 5, 21)], [kid(-38, -46, 44, 41, -5, 27), kid(47, -41, -41, 45, 6, 33)], [kid(-47, -40, 38, 46, 6, 39), kid(41, -48, -47, 33, -4, 44)], [kid(-35, -48, 46, 43, 4, 52), kid(46, -34, -43, 47, 7, 57)]];
  const KS = 0.78, WAX = { w: 12.5, body: '#2c50e0', edge: C.blue }, HOP = [0.42, 0.56, 0.93], shaky = (u) => clamp(u + 0.035 * Math.sin(u * 21));      // the first stroke is done, the second begins, it is done
  const told = (k) => [shaky(clamp(k / HOP[0])), k >= 1 ? 1 : shaky(clamp((k - HOP[1]) / (HOP[2] - HOP[1])))], upto = (P, u) => Math.max(2, Math.round(u * P.length));
  const thread = (g, { P, N }, off, wide, col, rough, from, to, sd) => { g.strokeStyle = col; g.lineWidth = wide; g.beginPath(); for (let i = from; i < to; i++) { const z = off + rough * noise1(i * 0.45 + off * 3, sd); g.lineTo(P[i][0] + N[i][0] * z, P[i][1] + N[i][1] * z); } g.stroke(); };
  /* four threads of wax beside each other, and here and there the paper looks through between them */
  function wax(g, q, u, sd, K = WAX) { const { P } = q, e = upto(P, u), w = K.w, n = 4, Q = rnd(sd); for (let j = 0; j < n; j++) { const v = (j + 0.5) / n * 2 - 1, from = Math.floor(Q() * 2.6), to = P.length - Math.floor(Q() * 2.6); thread(g, q, v * w * 0.42, w / n * Q.range(0.95, 1.3), j === n - 1 ? K.edge : K.body, w * 0.075, from, Math.min(e, to), sd + j * 0.6); } }
  function crayon(g, o = {}) { const v = (o.v || 0) % 5, u = told(o.k === undefined ? 1 : clamp(o.k)); g.save(); g.scale(KS, KS); g.lineCap = g.lineJoin = 'round'; if (o.lit) { g.lineWidth = 0; KID[v].forEach((q, i) => { if (u[i] > 0) thread(g, q, 0, WAX.w + 6, C.cream, 0.5, 0, upto(q.P, u[i]), 9 + i); }); } KID[v].forEach((q, i) => { if (u[i] > 0) wax(g, q, u[i], 11 + v + 20 * i); }); g.restore(); }
  crayon.at = (v, k) => { const q = KID[v % 5], [a, b] = told(k), end = (s, u) => s.P[Math.min(s.P.length - 1, Math.round(u * (s.P.length - 1)))]; if (k < HOP[0]) { const p = end(q[0], a); return { x: p[0], y: p[1], up: 0 }; } if (k >= HOP[1]) { const p = end(q[1], b); return { x: p[0], y: p[1], up: clamp((k - HOP[2]) / (1 - HOP[2])) }; } const u = smooth(0, 1, (k - HOP[0]) / (HOP[1] - HOP[0])), p = end(q[0], 1), r = end(q[1], 0); return { x: lerp(p[0], r[0], u), y: lerp(p[1], r[1], u), up: Math.sin(u * Math.PI) * 0.5 }; };
  /* any other line in wax, in red if nobody says anything else: P its points, about 3 apart, w how broad */
  crayon.line = (g, P, w, sd = 3, K = { body: '#dc3026', edge: C.red }) => { const q = { P, N: normals(P, false) }; g.save(); g.lineCap = g.lineJoin = 'round'; wax(g, q, 1, sd, { w, body: K.body, edge: K.edge }); g.restore(); };
  { const at = crayon.at; crayon.at = (v, k) => { const p = at(v, k); p.x *= KS; p.y *= KS; return p; }; }
  const STUB = [[[0, 0], [6.5, -13], [6.5, -54], [-6.5, -54], [-6.5, -13]], [[6.5, -20], [6.5, -46], [-6.5, -46], [-6.5, -20]], [[6.5, -13], [6.5, -54], [2.6, -54], [2.6, -9]]].map((q) => { const p = new Path2D(); q.forEach((a, i) => (i ? p.lineTo(a[0], a[1]) : p.moveTo(a[0], a[1]))); p.closePath(); return p; });
  crayon.stub = (g, s = 1) => { g.save(); g.rotate(0.62); g.scale(s, s); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke(STUB[0]); g.fillStyle = WAX.body; g.fill(STUB[0]); g.fillStyle = C.cream; g.fill(STUB[1]); g.fillStyle = C.ink; g.fillRect(-6.5, -47, 13, 2.2); g.fillRect(-6.5, -21, 13, 2.2); g.fill(STUB[2]); g.restore(); };

  // ---------------------------------------------------------------- what they could do next
  /* Not an O yet: the very O they would write there (give it the same v), and nobody has filled it in. It trembles, t goes through its three inkings, so nobody takes it for ink */
  function redPencil(g, o = {}) {
    const v = (o.v || 0) % 5, n = Math.floor(o.t || 0) % 3, fat = o.fat || 1, s = once('r' + v + '/' + n + '/' + fat, () => { const R = rnd(v * 41 + 23), j = (a) => (v ? R.range(-a, a) : 0), u = 33 / U, P = (x, y, w, a = 1.5) => `${(x * u + j(a) / U).toFixed(2)},${(y * u + j(a) / U).toFixed(2)},${w}`, b = Ink.brush([P(0.2, -1, 4), P(-1, -0.2, 6.4), P(-0.1, 1, 6.4), P(1, 0.1, 5.8), P(0.1, -1.05, 4, 2)].join(' '), { rough: 1.1, seed: v * 9 + 81, k: fat }); return b.p[n % b.p.length]; });
    g.save(); g.scale(U, U); g.lineJoin = 'round'; g.strokeStyle = C.red; g.lineWidth = 4.2; g.stroke(s); g.fillStyle = C.blush; g.fill(s); g.restore();
  }

  // ---------------------------------------------------------------- ink in the paper
  /* A flat blot with nine points, pale or deep, and it does not care where the square ends. It has to be read in one glance: DAMP is a breath of blue, SOAKED right through is blue. Same colour, twice as much and more.
     over: it comes on top of a damp one that is there already, and together they are what a deep one is. k: how far it has spread */
  const DAMP = 0.34, DEEP = 0.78, soak = (g, n, o = {}) => {
    if (n <= 0) return; const seed = (o.seed | 0) || 0, s = once('s' + seed, () => { const keep = Ink.boil; Ink.boil = 0; const p = Ink.blot(BT.Figure.star(9, 42.5, 52.7, seed), { rough: 2, seed: seed + 401 }).p[0]; Ink.boil = keep; return p; });
    g.save(); g.scale(U, U); if (o.k !== undefined) g.scale(o.k, o.k); g.globalAlpha *= (n > 1 ? (o.over ? 1 - (1 - DEEP) / (1 - DAMP) : DEEP) : DAMP) * (o.dull ? 0.5 : 1); g.fillStyle = C.soak; g.fill(s); g.restore();
  };

  // ---------------------------------------------------------------- ready to go
  /* A broad flat brush, loaded with yellow, pulled once from 0,0 along x. L: how long, w: half its width. It runs dry in a handful of teeth, long ones and short ones. In seven hands, and every length is worked out once */
  const laid = (L, w, seed) => {
    const s = w / 23, l = Math.round(L / s), h = seed % 7; return once('y' + [l, h].join(), () => {
      const R = rnd(h * 31 + 5), y = R.range(-2.5, 2.5), run = Math.min(30, l * 0.3), e = l - run, keep = Ink.boil; Ink.boil = 0; const q = Ink.brush(`0,0,${R.range(31, 36).toFixed(1)} ${e * 0.12},${(y * 0.5).toFixed(1)},45 ${e * 0.45},${y.toFixed(1)},46 ${e},0,42`, { rough: 1.9, step: 5, seed: h + 901 }).v[0][0]; Ink.boil = keep;
      const n = q.length / 4, p = new Path2D(), T = 5, up = q[1] < q[q.length - 1] ? 1 : -1; p.moveTo(q[0], q[1]); for (let i = 1; i < n; i++) p.lineTo(q[i * 2], q[i * 2 + 1]); for (let i = 0; i < T; i++) { const a = (i + 0.5 + R.range(-0.16, 0.16)) / T * 2 - 1, c = (i + 1) / T * 2 - 1, far = run * (i % 2 ? R.range(0.3, 0.6) : R.range(0.75, 1.15)); p.lineTo(e + far, a * 20 * up); if (i < T - 1) p.lineTo(e + R.range(-7, 3), c * 20 * up); } for (let i = n; i < n * 2; i++) p.lineTo(q[i * 2], q[i * 2 + 1]); p.closePath(); return p;
    });
  };
  function swipe(g, a, b, o) {
    const k = o.k === undefined ? 1 : o.k, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, w = o.w, s = w / 23; if (k <= 0) return; g.save(); g.translate(a[0], a[1]); g.rotate(Math.atan2(dy, dx));
    if (k < 1) { const x = L * k; g.beginPath(); g.moveTo(-w, -w * 2); for (let i = 0; i <= 10; i++) g.lineTo(x + w * (i % 2 ? 0.3 : -0.1), (i / 5 - 1) * w * 1.4); g.lineTo(-w, w * 2); g.closePath(); g.clip(); }
    const p = laid(L, w, o.seed || 0); g.scale(s, s); g.fillStyle = o.col || C.yellow; g.fill(p); g.restore();
  }
  const ready = {
    all(g, lines, o = {}) { const z = o.unit || 100, k = o.k === undefined ? 1 : o.k; lines.forEach((l) => { const p = l[0], q = l[l.length - 1], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, x = dx / d, y = dy / d, a = (Math.abs(x * y) > 0.1 ? 0.54 : 0.44) * z, e = a + 0.06 * z; swipe(g, [p[0] - x * a, p[1] - y * a], [q[0] + x * e, q[1] + y * e], { w: (o.fat || 0.235) * z, k, seed: Math.round(p[0] * 3 + p[1] * 7 + dx) >>> 0, col: o.col }); }); },
    dab(g, x, y, z, seed, o = {}) { const h = z * 0.44; swipe(g, [x - h, y + h * 0.1], [x + h * 1.05, y - h * 0.1], { w: h * 0.72, seed, col: o.col }); },
  };

  // ---------------------------------------------------------------- what points at something
  /* the same brush, a few short pulls. Worked out once for every length; z: how large a square is */
  function pulls(g, key, make, col, z) { const p = once(key, () => { const q = new Path2D(); make().forEach((s, i) => q.addPath(stroke(s, { seed: i * 7 + 201, rough: 0.7, step: 5 }).full)); return q; }), k = z / 100 * U; g.save(); g.scale(k, k); g.lineJoin = 'bevel'; g.lineWidth = 4; g.strokeStyle = col === C.cream ? C.ink : C.cream; g.stroke(p); g.fillStyle = col; g.fill(p); g.restore(); }
  function arrow(g, L, col, z, o = {}) { const l = Math.round(L / z * 100), h = (o.head || 0.21) * 92, w = (o.w || 0.08) * 112, n = Math.min(l * 0.62, h * 1.1), N = (v) => v.toFixed(1); if (l < 9) return; pulls(g, ['a', l, N(h), N(w)].join(), () => [`0,0,${N(w * 0.66)} ${N(l * 0.45)},${N(w * 0.16)},${N(w * 1.04)} ${N(l - w * 0.7)},0,${N(w * 0.9)}`, `${N(l - n)},${N(-h)},${N(w * 0.66)} ${N(l - n * 0.46)},${N(-h * 0.5)},${N(w)} ${N(l)},${N(w * 0.1)},${N(w * 0.9)}`, `${N(l - n * 1.04)},${N(h * 0.96)},${N(w * 0.66)} ${N(l - n * 0.46)},${N(h * 0.5)},${N(w)} ${N(l)},${N(-w * 0.1)},${N(w * 0.9)}`], col, z); }
  const corner = (g, col, z, m = 1) => pulls(g, 'k' + m, () => [`0.6,-3.2,7 ${-13 * m},-3.6,7.2 ${-27 * m},-3,4.6`, `-3.2,0.6,7 -3.6,${-13 * m},7.2 -3,${-27 * m},4.6`], col, z), FOUR = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  function corners(g, x, y, a, b, col, z, m = 1) { for (const [i, j] of FOUR) { g.save(); g.translate(x + i * a, y + j * b); g.scale(i, j); corner(g, col, z, m); g.restore(); } }
  const chevron = (g, h, col, z) => { const q = h / z * 100, N = (v) => v.toFixed(1); pulls(g, 'v' + N(q), () => [`${N(-q * 0.8)},${N(-q)},5.4 ${N(-q * 0.4)},${N(-q * 0.5)},8 0,0.6,7.4`, `${N(-q * 0.8)},${N(q)},5.4 ${N(-q * 0.4)},${N(q * 0.5)},8 0,-0.6,7.4`], col, z); };
  const turnback = (g, k, col, z) => { const n = Math.round(clamp(k) * 12); if (n < 2) return; pulls(g, 't' + n, () => { const P = [], a0 = -0.45, a1 = a0 - TAU * 0.74 * n / 12, r = 36, N = (v) => v.toFixed(1); for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); P.push(`${N(Math.cos(a) * r)},${N(Math.sin(a) * r)},${i ? 9 : 6}`); } const x = Math.cos(a1) * r, y = Math.sin(a1) * r, t = a1 - Math.PI / 2, tip = [x + Math.cos(t) * 7, y + Math.sin(t) * 7], side = (d) => `${N(x - Math.cos(t) * 11 + Math.cos(a1) * 16 * d)},${N(y - Math.sin(t) * 11 + Math.sin(a1) * 16 * d)},6.4 ${N(tip[0])},${N(tip[1])},8`; return [P.join(' '), side(1), side(-1)]; }, col, z); };

  // ---------------------------------------------------------------- the pad
  /* A notebook pad: cut straight, a thin uneven line of ink round it, two more sheets looking out at the right and at the bottom, three holes, and rules so faint that nothing written on them has to fight for it.
     q is what the board has measured: { left, right, top, foot: the sheet, x0, y0, z, rows, cols: the squares on it, u: a pixel on a phone, side: it lies across, seed }. All of it in stage pixels, and what the picture had in its own units is a pixel on a phone here
       sheet.cut(q) -> c          where its edges are. c.rim: the sheet, c.all: with what looks out below it
       sheet.paint(g, q, c)       the pad, without the lines        sheet.grid(q) -> [line]   the lines, each with fill(g, colour): from the top and from the left, and they run dry at the other end
       sheet.sparks(g, q, k)      a few short strokes at its four corners while something is lit: they never touch a square
       sheet.desk(g, q, box)      the dark desk round it: box [x, y, w, h] */
  const sheet = (() => {
    const LOW = [[6, 7], [3, 4]], moved = (p, x, y, k = 1) => { const q = new Path2D(); q.addPath(p, new DOMMatrix([k, 0, 0, k, x, y])); return q; }, still = (f) => { const keep = Ink.boil; Ink.boil = 0; const r = f(); Ink.boil = keep; return r; };      // still: painted again, it lies there as it did before
    /* how much paper there is beside the squares: above, right, below, left */
    const room = (q) => [q.y0 - q.top, q.right - q.x0 - q.cols * q.z, q.foot - q.y0 - q.rows * q.z, q.x0 - q.left];
    const cut = (q) => still(() => {
      const u = q.u, x = (q.left + q.right) / 2, y = (q.top + q.foot) / 2, w = (q.right - q.left) / 2 / u, h = (q.foot - q.top) / 2 / u, N = (v) => v.toFixed(2), edge = `${N(-w)},${N(-h)}! 0,${N(-h + 1.4)} ${N(w)},${N(-h)}! ${N(w + 0.8)},0 ${N(w - 0.8)},${N(h)}! 0,${N(h - 1.4)} ${N(-w)},${N(h)}! ${N(-w - 1.2)},0`;
      const own = (i) => { const f = Ink.form(edge, { w: [0.8, 2], seed: 70000 + i }), [a, b] = LOW[i] || [0, 0]; return { inn: moved(f.inn.p[0], x + a * u, y + b * u, u), out: moved(f.out.p[0], x + a * u, y + b * u, u) }; }, L = [0, 1, 2].map(own), all = new Path2D(L[2].out); all.addPath(L[0].out); all.addPath(L[1].out); return { L, rim: L[2].inn, all };
    });
    function paint(g, q, c) {
      const { u, left, right, top, foot } = q, x = (left + right) / 2; c.L.forEach((f, i) => { g.fillStyle = C.ink; g.fill(f.out); g.fillStyle = i < 2 ? C.under : C.paper; g.fill(f.inn); }); g.save(); g.clip(c.rim);
      still(() => { const w = (right - left) / 2 / u + 6, l = (foot - top) / u; g.save(); g.translate(x, top); g.scale(u, u); for (let y = 24, i = 0; y < l; y += 22, i++) Ink.brush(`${-w},${y},.7 0,${y + 0.6},.9 ${w},${y},.7`, { rough: 0.3, step: 14, seed: 70010 + i }).fill(g, C.rule); g.restore(); });
      g.fillStyle = C.ink; g.beginPath(); holes(q).forEach(([a, b, r]) => { g.moveTo(a + r, b); g.arc(a, b, r, 0, TAU); }); g.fill(); g.restore();
    }
    /* In the middle of the margin. Where there is little of it they are smaller, and lie beside the squares, so that none of the lines runs into one */
    function holes(q) {
      const near = room(q)[3], wide = near > 27 * q.u, r = wide ? 7 * q.u : Math.min(7 * q.u, near * 0.3), x = q.left + (wide ? near * 0.43 : near * 0.5), all = q.rows * q.z, my = q.y0 + all / 2, last = q.rows - 1; return wide ? [-1, 0, 1].map((i) => [x, my + i * 0.382 * all, r]) : [0, Math.floor(q.rows / 2), last].map((i) => [x, q.y0 + (i + 0.5) * q.z, r]);
    }
    function grid(q) {
      const { rows, cols, z, x0, y0, u } = q, [r0, r1, r2, r3] = room(q).map((v) => v / u), s = z / u, w = s * cols, h = s * rows, thin = clamp(0.62 + 0.38 * s / 85, 0.8, 1), W = (v) => (v * thin).toFixed(2), N = (v) => v.toFixed(2), a = Math.min(6, r0 * 0.6), b = Math.min(8, r2 - 2), c = Math.min(6, r3 * 0.25), d = Math.min(8, r1 - 2), out = [], pull = (str, n) => { const p = moved(Ink.brush(str, { rough: 0.9, dry: Math.min(0.16, 0.66 / n), seed: 70100 + out.length * 3 + q.seed % 50 }).p[0], x0, y0, u); out.push({ fill(g, col) { g.fillStyle = col; g.fill(p); } }); };
      still(() => { for (let i = 1; i < cols; i++) pull(`${N(s * i)},${N(-a)},${W(2.4)} ${N(s * i + 1.4)},${N(h / 2)},${W(5.4)} ${N(s * i)},${N(h + b)},${W(3)}`, rows); for (let i = 1; i < rows; i++) pull(`${N(-c)},${N(s * i)},${W(2.4)} ${N(w / 2)},${N(s * i - 1.4)},${W(5.4)} ${N(w + d)},${N(s * i)},${W(3)}`, cols); }); return out;
    }
    /* Three short pulls round every corner of the sheet, away from the squares, as one draws them round something that has just gone off. They never get as far as a square, and where there is no room there are none */
    /* a corner where they would run into a hole goes without */
    function sparks(g, q, k) {
      if (k <= 0) return; const { u, x0, y0, z, rows, cols } = q, x1 = x0 + cols * z, y1 = y0 + rows * z, L = [[q.left, q.top, 1, 1, x0, y0], [q.right, q.top, -1, 1, x1, y0], [q.right, q.foot, -1, -1, x1, y1], [q.left, q.foot, 1, -1, x0, y1]]; g.save(); g.clip(q.cut.rim); g.strokeStyle = C.ink; g.lineCap = 'round'; g.lineWidth = 2.6 * u; g.beginPath();
      L.forEach(([x, y, dx, dy, a, b], n) => { const far = Math.min(Math.hypot(a - x, b - y) - 7 * u, 40 * u), S = []; [0.3, 0.79, 1.27].forEach((w, i) => { const c = Math.cos(w) * dx, s = Math.sin(w) * dy, to = Math.min(far, Math.max(Math.abs(a - x) / Math.abs(c), Math.abs(b - y) / Math.abs(s)) - 6 * u), from = to - (i === 1 ? 17 : 12 + (n + i) % 3) * u; if (from >= 9 * u) S.push([x + c * from, y + s * from, x + c * to, y + s * to]); }); if (S.some((l) => holes(q).some(([a, b, r]) => [0, 0.5, 1].some((t) => Math.hypot(lerp(l[0], l[2], t) - a, lerp(l[1], l[3], t) - b) < r + 5 * u)))) return; S.forEach((l) => { g.moveTo(l[0], l[1]); g.lineTo(lerp(l[0], l[2], k), lerp(l[1], l[3], k)); }); }); g.stroke(); g.restore();
    }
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
    return { cut, paint, grid, sparks, desk };
  })();

  BT.Marx = { C, U, X, O, crayon, redPencil, soak, lit, ready, swipe, stroke, fill, rim, fatOf, arrow, corner, corners, chevron, turnback, sheet };
})(window.BT = window.BT || {});

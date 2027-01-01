/* TIC TAC GO — BT.Marks: the special marks, small signs, covers for squares that are shut, and a frog. The plain X, the O and soaked paper are BT.Look, and so is the X under everything here that has no strokes of its own.

   Marks.draw(g, kind, size, state)     an X, its middle at 0,0. size: the side of its square, in the units g is in. kind: a name out of R.MARKS, or null for the plain one
        state (all of it may be left out): v which hand wrote it      k 0..1 as far as it has been written      up ink it has grown      as: what a copycat would be now      lit: it lies on the yellow: then a thin white rim lies round all of it      bare: nothing round it at all, for a shape in one colour
   Marks.flat(g, kind, size, col, state)  the same in one color, asleep: the light parts let the ground through        Marks.o(g, size, state)   an O: {v, kind: a name out of OKIND, flip}
   Marks.halo(g, r)   a white rim, r pixels wide, round whatever has been painted on that canvas
   Marks.sign(g, name, size, col)  Marks.cover(g, why, size)  Marks.frog(g, s)       What a mark does on the page, and when, is the board's (src/gfx/board.js)

   HOW TO DRAW A KIND. One entry in KIND, in a square of 100 units, 0,0 in the middle, in three layers: under(g, M), x(g, M) what the pen writes (left out: the plain X) and on(g, M) what lies on it and
   gets there a moment later. It is painted once and kept. One idea, big, and the X itself carries it: two slim strokes, blue, known at 34 pixels in one color (bun tools/soft/marks.mjs out.png all).
   Flat colours and a thin uneven line of ink round whatever is not a stroke, as on the whole page: no shine, no shadow, no grain.
   Yellow is GO, so nothing on a mark is yellow. Hollow means it counts next to nothing.
        M.x({hollow})   the plain X        M.pull(['x,y,width ...', ...], {col, hollow, id})   strokes of its own, by the same slim brush. Of the plain X they are 7 to 11 units broad
        M.lay(form, color, gap)  a form with a gap round it, M.gap(path, width) only the gap        M.F(shape, [thin, thick])  a drawn form        M.white M.dim M.leaf ..  the colours of a page
        M.fat  how much broader the brush is than on the page, for small pictures        M.n  its number, if n(state) says it has one: pips, ticks, rings */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, { TAU, INK, clamp, lerp, noise1, rnd, form, blot, brush, sample, normals, canvas } = Ink;
  const C = { ink: INK, blue: '#1729b4', blueDeep: '#0b1470', blueLight: '#4058ea', red: '#d3231b', redDeep: '#8d0f10', redLight: '#ff5a41', sheet: '#f7f1e3', cream: '#fffaf0', night: '#14100f', stain: '#a9b4e6', rose: '#ee9a80', grey: '#8f8598' };
  const N0 = '#14100f', BOX = 144, VX = 5, VO = 4, SHELF = Ink.shelf(5.5e6), lines = new Map(), KIND = {}, PIECE = { ears: { x: (g, M) => M.ears() } }, WAY = {};
  const hash = (n) => Math.abs(Math.imul((n | 0) + 11, 2654435761) >>> 5), hand = (seed) => hash(seed) % VX;

  // ---------------------------------------------------------------- strokes
  /* a pull of the brush: its middle line, and its two banks */
  function ribbon(str, seed, rough = 1) {
    const q = sample(Ink.pts(str), false, 2), N = normals(q, false), n = q.length, L = new Float32Array(n * 2), R = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const w = q[i][2] * 0.5, e = Math.min(1, w * 0.3) * rough * 0.85, a = w + e * (noise1(i * 0.19, seed) * 1.5 + noise1(i * 0.8, seed + 9) * 0.45), b = w + e * (noise1(i * 0.19, seed + 40) * 1.5 + noise1(i * 0.8, seed + 49) * 0.45);
      L[i * 2] = q[i][0] + N[i][0] * a; L[i * 2 + 1] = q[i][1] + N[i][1] * a; R[i * 2] = q[i][0] - N[i][0] * b; R[i * 2 + 1] = q[i][1] - N[i][1] * b;
    }
    return { q, N, n, L, R, seed };
  }
  /* the first k of it, with a round wet tip */
  function trace(g, s, k = 1) {
    const e = Math.max(1, Math.round(k * (s.n - 1))); g.moveTo(s.L[0], s.L[1]); for (let i = 1; i <= e; i++) g.lineTo(s.L[i * 2], s.L[i * 2 + 1]);
    if (k < 1) { const p = s.q[e], N = s.N[e], w = p[2] * 0.55; g.quadraticCurveTo(p[0] + N[0] * w - N[1] * w * 1.8, p[1] + N[1] * w + N[0] * w * 1.8, s.R[e * 2], s.R[e * 2 + 1]); }
    for (let i = e; i >= 0; i--) g.lineTo(s.R[i * 2], s.R[i * 2 + 1]); g.closePath();
  }
  /* the X is two pulls, from the upper left and from the upper right. The O is one, and it goes round a little further than it has to */
  function strokes(who, v, fat = 1, rough = 1) {
    const id = who + v + '.' + fat + '.' + rough, old = lines.get(id); if (old) return old; const R = rnd(v * 31 + (who === 'X' ? 40 : 60)), j = (a) => R.range(-a, a).toFixed(1), p = (x, y, w, a = 2.5) => `${x + +j(a)},${y + +j(a)},${(w * fat).toFixed(2)} `;
    const s = who === 'X'
      ? [ribbon(p(-41, -41, 15) + p(0, 0, 19) + p(41, 41, 16), v * 5 + 1, rough), ribbon(p(41, -41, 15) + p(0, 0, 19) + p(-41, 41, 16), v * 5 + 2, rough)]
      : [ribbon(p(12, -40, 12) + p(-15, -37, 17) + p(-38, -12, 17) + p(-34, 20, 17) + p(-8, 39, 17) + p(23, 32, 17) + p(39, 6, 17) + p(32, -22, 17) + p(7, -41, 15) + p(-10, -43, 8), v * 5 + 3, rough)];
    lines.set(id, s); return s;
  }
  const pathOf = (list) => { const p = new Path2D(); list.forEach((s) => trace(p, s)); return p; };
  /* flat, and by the very brush of the plain X (src/gfx/look-1.js): one colour, uneven banks, and the last pull runs dry */
  const body = (g, list, col) => list.forEach((s, i) => { s.brush = s.brush || BT.Marx.stroke(s.str, { seed: s.seed, dry: i < list.length - 1 ? 0 : s.wide > 14 ? 0.07 : 0.12 }); BT.Marx.fill(g, s.brush, col); });
  /* a thing, drawn with the pen: an uneven line of ink round it */
  const F = (s, w, o) => form(s, Object.assign({ w: w || [1.2, 2.6], step: 3, rough: 0.6 }, o));

  // ---------------------------------------------------------------- what a kind has to draw with
  /* hollow: a line of ink round it and bare paper inside */
  function inked(g, M, list, o = {}) {
    const col = o.col || C.blue; if (!o.hollow) return body(g, list, col); const p = pathOf(list); g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = 5 * M.fat; g.stroke(p); g.fillStyle = C.cream; g.fill(p);
  }
  /* strokes of a kind's own: 'x,y,width x,y,width ...' for every pull of the brush */
  function pulls(id, strs, fat) {
    const key = id + '/' + fat.toFixed(2); let s = lines.get(key); if (s) return s;
    s = strs.map((q, i) => { const str = q.replace(/,([\d.]+)(?= |$)/g, (_, w) => ',' + (w * fat).toFixed(2)); return Object.assign(ribbon(str, 300 + i * 7, 1), { str, wide: +str.split(',')[2].split(' ')[0] }); }); lines.set(key, s); return s;
  }
  function kit(g, o) {
    const M = { v: o.v, n: o.n || 0, as: o.as, lit: o.lit, bare: o.bare, fat: o.fat || 1, C, F, white: C.cream, leaf: '#3fa34d', wood: '#e8bd8c', dim: '#c9bfa8', bread: '#f0d6a8', crust: '#b57a3e' };
    /* those that nobody can have any more were made for a brush that was nearly twice as broad */
    const own = (strs, q) => { const id = o.kind + (q.id || ''), fat = M.fat * (KIND[o.kind] && KIND[o.kind].old ? 0.6 : 1), W = (WAY[o.kind] = WAY[o.kind] || []); if (!W.some((w) => w[0] === id)) W.push([id, strs, fat / M.fat]); return pulls(id, strs, fat); };
    M.x = (q) => (q && q.hollow ? inked(g, M, strokes('X', M.v, 0.6), q) : BT.Marx.X(g, { v: M.v, fat: M.fat })); M.pull = (strs, q = {}) => inked(g, M, own(strs, q), q); M.path = (strs) => pathOf(own(strs, { id: 'p' }));
    /* A little bare paper all round what lies on the strokes: small and far away it is the gap that tells one dark thing from the other, and on a black card it is all that shows where a black thing ends. In one colour it is a hole */
    M.gap = (p, w = 2.6) => { g.save(); const all = (c) => { g.fillStyle = g.strokeStyle = c; g.fill(p); if (w) { g.lineJoin = g.lineCap = 'round'; g.lineWidth = w * 2; g.stroke(p); } }; if (M.bare) { g.globalCompositeOperation = 'destination-out'; all('#000'); } else all(C.sheet); g.restore(); };
    M.lay = (f, fill, w = 2.6, ink = C.night) => { M.gap(f.out.p[0], w); f.draw(g, fill, ink); };
    /* another kind, small, in the middle of it */
    M.mini = (k, x, y, s) => at(g, x, y, 0, () => { g.scale(s, s); const q = { who: 'X', kind: k === 'x' ? null : k, v: 0, fat: 1.34, bare: o.bare, n: KIND[k] && KIND[k].n ? KIND[k].n({}) : undefined }; compose(g, kit(g, q), q); });
    M.ears = (k = 1, y = 0) => { for (const d of [-1, 1]) { g.save(); g.translate(0, y); g.scale(d * k, k); M.lay(F('5,-9! 17,-25! 19,-4! 12,4', [1.6 / k, 2.8 / k], { rough: 0.3 }), M.white, 1.6, C.blue); g.restore(); } };
    return M;
  }

  // ---------------------------------------------------------------- the kinds
  /* small tools: a short pull of the brush, a round spot, a place, rounds and spikes as a list of points */
  const line = (g, str, col, o) => brush(str, Object.assign({ step: 2, rough: 0.35 }, o)).fill(g, col), dot = (g, x, y, r, col, ry = r, a = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, ry, a, 0, TAU); g.fill(); }, at = (g, x, y, a, fn) => { g.save(); g.translate(x, y); if (a) g.rotate(a); fn(g); g.restore(); };
  const round = (r, n = 9, ry = r) => Array.from({ length: n }, (_, i) => `${(Math.cos(i / n * TAU) * r).toFixed(1)},${(Math.sin(i / n * TAU) * ry).toFixed(1)}`).join(' '), starry = (r1, r2, n = 5, a0 = 0.12) => Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + a0 + i * Math.PI / n, r = i % 2 ? r2 : r1; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}!`; }).join(' ');
  const quad = (g, col, ...p) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); }, N = C.night;
  /* only the contour of a form */
  const edge = (g, f, col) => { g.fillStyle = col; g.beginPath(); for (const q of [...f.out.v[0], ...f.inn.v[0]]) { for (let i = 0; i < q.length; i += 2) i ? g.lineTo(q[i], q[i + 1]) : g.moveTo(q[i], q[i + 1]); g.closePath(); } g.fill('evenodd'); };
  /* a glint: four thin points */
  const glint = (r, w = 0.2) => `0,${-r}! ${r * w},${-r * w} ${r},0! ${r * w},${r * w} 0,${r}! ${-r * w},${r * w} ${-r},0! ${-r * w},${-r * w}`;
  const drop = (r) => `0,${-r * 2.1}! ${r},${r * 0.1} 0,${r * 1.15} ${-r},${r * 0.1}`;
  Object.assign(KIND, {
    // ----- common
    bold: { x(g, M) { M.pull(['-35,-35,18 0,0,22 35,35,17', '35,-35,17 0,0,22 -35,35,19']); } },
    /* an alarm clock: the X is its hands and its feet, and two bells sit on the upper ends. One mark of the dial for every time you held */
    clock: { old: 1, n: (s) => Math.min(4, Math.floor((s.up || 0) / 10)),
      under(g, M) { M.lay(F(round(31, 14), [2.2, 4.8]), M.white); for (let i = 0; i < 4; i++) at(g, 0, 0, i * TAU / 4, () => { g.fillStyle = i < M.n ? N : M.dim; if (i < M.n) g.fillRect(-4.6, -27, 9.2, 13); else g.fillRect(-1.6, -26, 3.2, 8); }); },
      on(g, M) { M.gap(blot('-3,-30! 3,-30! 5,-46 -5,-46').p[0], 2); line(g, '0,-31,4 0,-42,4', N); dot(g, 0, -43, 5, N, 4.4); for (const d of [-1, 1]) at(g, d * 34, -35, d * 0.8, () => { M.lay(F('-15,3! -13.4,-6 -7.4,-12 0,-14 7.4,-12 13.4,-6 15,3!', [1.8, 3.4]), N, 2.6); line(g, '-9,-2,1 -6,-7.6,3.2 0,-10,1', M.white); }); } },
    /* it still runs, and it stands in what has run down */
    wet: { under(g, M) { const p = blot('-46,43 -33,37 -14,39 4,36 24,38 40,36 48,42 36,48 12,47 -10,51 -34,48', { rough: 1 }); M.gap(p.p[0], 1.8); p.fill(g, '#a9b4ee'); }, x(g, M) { M.pull(['-36,-37,8.6 0,-1,10.8 34,36,8', '36,-37,7.6 0,-1,10.8 -33,37,8.6']); },
      on(g, M) { for (const [x, a, b, r] of [[-25, -24, 3, 4.6], [22, -20, -2, 4], [15, 18, 32, 3.6]]) { line(g, `${x},${a},3.4 ${x},${(a + b) / 2},2.8 ${x},${b},3.4`, C.blue); at(g, x, b, 0, () => blot(drop(r), { rough: 0.3 }).fill(g, C.blue)); } } },
    /* five pips are an X, too */
    dice: { n: (s) => clamp(Math.round((s.up || 25) / 5), 1, 6), on(g, M) { at(g, 0, 0, 0.2, () => { g.scale(0.8, 0.8); M.gap(once().die.out.p[0], 3); die(g, M.n || 5, M.white); }); } },
    /* one thin line, back and forth, back and forth, without lifting the pen */
    ball: { old: 1, x(g, M) {
      const way = (d, seed) => { const R = rnd(seed), P = [], O = [-9, 6, -2, 11, 2], Q = [-5, -10, 7.6, 1, 9.6]; for (let i = 0; i < 5; i++) { const f = i % 2 ? -1 : 1, a = f > 0 ? O[i] : Q[i], b = f > 0 ? Q[i] : O[i], e = 39 + R.range(-3.4, 3.4), h = 39 + R.range(-3.4, 3.4); for (const [k, w] of [[-e, a * 0.7], [-e * 0.84, a * 1.06], [-e * 0.3, lerp(a, b, 0.35)], [h * 0.3, lerp(a, b, 0.65)], [h * 0.84, b * 1.06], [h, b * 0.7]]) P.push(`${((k * f + w * 0.71) * d).toFixed(1)},${(k * f - w * 0.71 + 1).toFixed(1)}`); } return Ink.sample(Ink.pts(P.join(' ')), false, 2.4); };
      const col = C.blue; g.lineCap = g.lineJoin = 'round'; [[1, 5], [-1, 8]].forEach(([d, seed]) => { const q = way(d, seed), p = new Path2D(); q.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (!M.old) for (const [x, c] of [[1.8, C.cream], [-1.4, 'rgba(20,16,30,.3)']]) { g.save(); g.translate(x, x * 1.2); g.strokeStyle = c; g.lineWidth = 3; g.stroke(p); g.restore(); } g.strokeStyle = col; g.lineWidth = 3 + M.deep * 0.8; g.stroke(p); if (M.old || M.deep) { g.strokeStyle = C.blue; g.lineWidth = 1.4; g.stroke(p); } dot(g, q[q.length - 1][0], q[q.length - 1][1], 5, col); });
    } },
    /* a pin stands in the crossing. One ring on it for every page it has come through */
    tack: { old: 1, n: (s) => Math.min(3, s.ages || 0),
      x(g, M) { M.x({ fat: 1 + 0.08 * M.n }); },
      on(g, M) { at(g, 0, 3, 0.2, () => { M.gap(brush('0,4,2 0,-16,5', { step: 2 }).p[0], 3); line(g, '0,5,1.4 0,-16,5', N); M.lay(F('-15,-18 -7,-23 -5.4,-28 -7,-34 -13,-38 -12,-45 0,-48 12,-45 13,-38 7,-34 5.4,-28 7,-23 15,-18 11,-13 0,-11 -11,-13', [1, 2.6]), N, 3); line(g, '-7,-42,1 -1,-44.4,3.4 5,-43,1', M.white); for (let i = 0; i < M.n; i++) line(g, `-11,${-18 - i * 6.6},2.6 0,${-15.4 - i * 6.6},3.4 11,${-18 - i * 6.6},2.6`, M.white, { rough: 0.2 }); }); } },
    /* you can see that it is worth something: it has been given an edge, and it twinkles */
    gold: { x(g, M) { const p = M.path(['-36,-36,9.4 0,0,11.4 36,36,9', '36,-36,9 0,0,11.4 -36,36,9.6']); g.save(); g.lineJoin = 'round'; if (!M.bare) { g.strokeStyle = N; g.lineWidth = 4; g.stroke(p); } g.fillStyle = C.blue; g.fill(p); g.restore(); },
      on(g, M) { for (const [x, y, r] of [[0, -33, 15], [36, 3, 10.6], [-31, 7, 8.4]]) at(g, x, y, 0.12, () => M.lay(F(glint(r, 0.26), [1, 1.9], { rough: 0.1 }), '#e58a3c', 1.4)); } },
    eraser: { old: 1, x(g, M) { M.pull(['-34,-35,11 -27,-27,19 -8,-7,14 8,9,13', '35,-37,8 27,-29,19 4,-2,14 -17,20,17 -33,35,12 -42,44,3'], { hollow: true }); g.save(); g.globalAlpha = 1; for (const [a, b, o, w] of [[10, 25, -7, 3.4], [13, 30, 0, 4], [10, 26, 7, 3]]) line(g, `${a + o * 0.7},${a - o * 0.7},1 ${(a + b) / 2 + o * 0.7},${(a + b) / 2 - o * 0.7},${w} ${b + o * 0.7},${b - o * 0.7},1`, '#aab4e2'); g.restore(); },
      on(g, M) { at(g, 31, 32, 0.79, () => { const f = F('-18,-12! 15,-12 18,-9 18,10 15,12 -18,12! -20,0', [2, 4]); M.lay(f, C.rose, 2.6); f.within(g, () => { g.fillStyle = N; g.fillRect(-3, -20, 26, 40); g.fillStyle = M.white; g.fillRect(4, -20, 5, 40); }); }); for (const [x, y, a] of [[4, 34, 0.4], [-6, 45, -0.5], [9, 47, 1.1]]) at(g, x, y, a, () => line(g, '-4,1,1.4 0,-1.4,3.6 4,1,1.4', N)); } },
    /* its upper half is a smell already */
    stink: { old: 1, x(g, M) { M.pull(['-30,-52,2 -40,-43,7 -28,-34,9.6 -38,-24,11.6 -20,-14,13 -3,-1,14 14,16,17 30,32,12 39,40,2', '39,-51,2 30,-42,7 41,-33,9.6 28,-24,11.6 20,-14,12.6 3,1,14 -15,19,17 -32,34,12 -42,42,2']); line(g, '6,-14,2 -5,-23,8 7,-34,8.6 -5,-45,6.6 4,-54,1.4', C.blue); } },
    /* somebody has stuck his gum on it, and it holds on to everything */
    sticky: { on(g, M) { M.lay(F('-19,-18! -9,-12 0,-10 9,-12 20,-18! 13,-8 11,1 14,9 21,18! 13,17 11.4,20 11.6,29 8.4,32.6 5.4,29 4.8,20 2.4,20 2.4,37 -1.4,44 -5.2,37 -4.8,20 -8,19 -8.6,24 -11.6,26 -14,22 -14.4,17 -20,19! -13,8 -10,0 -12,-8', [1.2, 2.4], { rough: 0.4 }), '#f08fb0', 1.8); } },
    // ----- uncommon
    /* four stumps of a log */
    short: { old: 1, x(g, M) { M.pull(['-22,-17,24 22,27,24', '22,-17,24 -22,27,24']); }, on(g, M) { for (const [x, y, a] of [[-23, -18, -0.78], [23, -18, 0.78], [23, 28, 2.35], [-23, 28, -2.35]]) at(g, x, y, a, () => F(round(12.2 * 1, 12, 4.4), [2, 3.2]).draw(g, M.white, N)); } },
    /* one arm has taken off, and all there is of the way it came are dashes */
    plane: { old: 1, x(g, M) { M.pull(['-25,26,15.6 -15,16,15.6', '-43,44,14 -34,35,15'], { id: 'd' }); M.pull(['-33,-34,10 -27,-27,17.5 -8,-7,12.5 13,14,15 31,33,10.5 38,40,1.5']); },
      on(g, M) { M.gap(blot('48,-48! -4,-31! 13,-14! 8,3! 18,-6! 32,4!', { rough: 0.2 }).p[0], 3); F('48,-48! -4,-31! 14,-14!', [2, 3.6], { rough: 0.3 }).draw(g, M.white, N); F('48,-48! 14,-14! 8,4!', [1.6, 3], { rough: 0.3 }).draw(g, N, N); F('48,-48! 14,-14! 32,5!', [2, 3.6], { rough: 0.3 }).draw(g, M.white, N); } },
    /* it does not meet itself: there is a gap in the middle, and a small bridge over it */
    bridge: { x(g, M) { M.pull(['-41,-38,7.4 -31,-18,10 -25,0,9.4 -31,18,10 -42,40,7', '41,-38,6.6 31,-18,10 25,0,9.4 31,18,10 42,40,7.4']); },
      on(g, M) { const deck = '-36,7,2.6 -20,-2,5.4 0,-6,5.8 20,-2,5.4 36,7,2.6', rail = '-31,-9,1.6 -16,-19,3 0,-22,3 16,-19,3 31,-9,1.6'; M.gap(brush(deck, { step: 2 }).p[0], 2.4); M.gap(brush(rail, { step: 2 }).p[0], 1.8); line(g, deck, N); line(g, rail, N); for (const [x, a, b] of [[-24, -14, -2], [-12, -20, -5], [0, -22, -6], [12, -20, -5], [24, -14, -2]]) line(g, `${x},${a},2.6 ${x},${b},2.6`, N); } },
    twin: { x(g, M) { const P = ['2,-32,6 23,-4,8.4 43,24,5.6', '43,-33,5.6 23,-4,8.4 4,25,6.4']; P.forEach((q) => M.gap(brush(q, { step: 2, rough: 0 }).p[0], 2.2)); M.pull(P, { col: '#8a9af0', id: 'r' }); const L = ['-44,-28,7 -18,4,10 9,37,6.6', '9,-29,6.6 -18,4,10 -44,38,7.4']; M.gap(brush(L[0], { step: 2, rough: 0 }).p[0], 2); M.gap(brush(L[1].replace('-44,38,7.4', '-32,23,7'), { step: 2, rough: 0 }).p[0], 2); M.pull(L, { id: 'l' }); } },
    /* punched clean through: you look down on the next page. What was punched out lies beside it */
    hole: { old: 1, on(g, M) {
      M.gap(blot(round(19, 14), { rough: 0.2 }).p[0], 0); g.save(); g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.clip(); g.fillStyle = '#e9dfca'; g.fillRect(-24, -24, 48, 48); g.fillStyle = '#cdbf9f'; for (const y of [-2, 9]) g.fillRect(-24, y, 48, 2); g.fillStyle = N; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.arc(6, 7, 17.6, TAU, 0, true); g.fill(); g.restore();
      g.strokeStyle = N; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 20.4, 0, TAU); g.stroke();
      for (const [x, y, r, a] of [[38, 3, 9, 0.7], [3, 41, 9, -0.9]]) at(g, x, y, a, () => { const f = F(round(r, 11), [1.4, 3]); M.lay(f, M.white, 2); f.within(g, () => { g.fillStyle = C.blue; g.fillRect(-14, -4.4, 28, 8.8); }); });
    } },
    /* it grows both ways: a sprout at the top, a sprout at the bottom */
    ivy: { on(g, M) { g.scale(0.88, 0.88);
      const vine = '1,40,4 -2,31,5 -7,24,5 -13,17,5 -15,6,5 -8,-4,5 7,-7,5 13,-17,5 6,-26,5 1,-33,5 -1,-40,4'; M.gap(brush(vine, { step: 2 }).p[0], 2); line(g, vine, N); line(g, vine.replace(/,([\d.]+)(?= |$)/g, (_, q) => ',' + (q * 0.5).toFixed(1)), M.leaf);
      for (const [x, y, a, k] of [[0, -33, -2.5, 0.84], [1, -34, -0.62, 0.94], [0, 33, 2.55, 0.84], [0, 34, 0.66, 0.94]]) at(g, x, y, a, () => { g.scale(k, k); M.lay(F('0,0! 7,-10 19,-9.6 30,0! 19,9 7,9', [1.4, 2.8], { rough: 0.3 }), M.leaf, 2); line(g, '5,0,1.6 23,0,1', N); });
    } },
    /* the fuse is one of its arms */
    bomb: { x(g, M) { M.pull(['-36,-36,8.4 0,0,10.6 36,36,7', '4,-4,10 -18,18,9.6 -36,36,8.2']); },
      on(g, M) { const fuse = '8,-10,4.4 13,-22,4.6 23,-25,4.6 31,-33,4'; M.gap(brush(fuse, { step: 2 }).p[0], 2.2); line(g, fuse, N); M.lay(F(round(18, 14), [1, 1.6]), N, 2.4); at(g, 9, -12, 0.64, () => blot('-7,-5! 7,-5! 7,6! -7,6!', { rough: 0.2 }).fill(g, N)); at(g, 36, -37, 0.2, () => M.lay(F(starry(14.4, 6, 7), [1.1, 2.1], { rough: 0.2 }), '#f2793a', 1.4)); } },
    /* a little plank with the X for a spring. The bar stands open */
    trap: { under(g, M) { at(g, 0, 2, -0.05, () => { M.lay(F('-46,-24! 46,-25! 47,24! -46,25!', [1.3, 2.8]), M.wood, 0); const p = new Path2D(); p.moveTo(2, -16); p.lineTo(-38, -17); p.lineTo(-39, 16); p.lineTo(2, 16); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = N; g.lineWidth = 3.4; g.stroke(p); M.lay(F('18,8! 41,8! 41,-12!', [1.2, 2.2], { rough: 0.2 }), '#f5a13c', 0); dot(g, 35.6, 2.4, 2.6, N); }); },
      x(g, M) { const p = M.path(['-37,-37,8.4 0,0,10.6 37,37,8', '37,-37,8 0,0,10.6 -37,37,8.4']); g.save(); g.beginPath(); g.rect(-60, -24, 120, 50); g.clip(); M.gap(p, 2); g.restore(); M.pull(['-37,-37,8.4 0,0,10.6 37,37,7', '37,-37,7 0,0,10.6 -37,37,8.2']); } },
    /* holes right through, holes at the rim, and one end is gone: teeth */
    cheese: { old: 1, x(g, M) {
      M.pull(['-36,-37,26 37,37,26', '37,-37,26 -37,38,26']); const H = [[-26, -27, 7.6], [1, 1, 9.4], [23, 21, 6.4], [-21, 22, 7.4], [20, -19, 5]], rim = [[-11, -31, 6.6], [15, 36, 7], [-26, 5, 6], [38, 27, 5], [-42, 31, 6]], bite = [[47, -27, 8.6], [36, -35, 8.6], [28, -47, 8.6], [49, -47, 15]];
      const cut = (L, k) => { for (const [x, y, r] of L) { g.beginPath(); g.ellipse(x, y, r + k, r * 0.94 + k, 0, 0, TAU); g.fill(); } }; g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = C.blueDeep; cut(rim, 2.4); cut(bite, 2.4); g.globalCompositeOperation = 'destination-out'; cut(H, 0); cut(rim, 0); cut(bite, 0); g.restore();
      g.fillStyle = N; for (const [x, y, r] of H) { g.beginPath(); g.ellipse(x, y, r + 0.4, r * 0.94 + 0.4, 0, 0, TAU); g.ellipse(x + r * 0.34, y + r * 0.4, r * 0.88, r * 0.82, 0, TAU, 0, true); g.fill(); }
    } },
    /* boo */
    ghost: { x(g, M) { M.lay(F('-46,-36 -40,-45 -30,-41 -16,-25 0,-19 16,-25 30,-41 40,-45 46,-36 38,-22 25,-5 23,6 31,20 46,38! 37,35 33,46! 25,36 17,45! 10,29 0,21 -10,29 -17,45! -25,36 -33,46! -37,35 -46,38! -31,20 -23,6 -25,-5 -38,-22', [2.6, 4.2], { rough: 0.5 }), M.white, 0, C.blue); },
      on(g) { for (const d of [-1, 1]) dot(g, d * 7.6, -4, 4.2, N, 7, d * 0.06); dot(g, 0, 10, 3.6, N, 4.6); } },
    push: { old: 1, x(g, M) { M.pull(['-19,-19,16 19,19,16', '19,-19,16 -19,19,16'], { hollow: true }); },
      on(g, M) { const out = C.blue; g.lineJoin = g.lineCap = 'round'; for (let a = 0; a < 4; a++) at(g, 0, 0, a * TAU / 4 - Math.PI * 3 / 4, () => { curve(g, [[29, 0], [32, -9], [36.4, 9], [40.8, -9], [45, 0]], 4, out); F('46,-20! 54,-20! 54,20! 46,20!', [3, 4.4], { rough: 0.2 }).draw(g, M.white, out); }); } },
    /* the arms curl into the two halves of it, the crossing is its point */
    heart: { old: 1, under(g, M) { blot('0,-25! -9,-37 -24,-41 -36,-31 -34,-13 -16,5 0,20! 16,5 34,-13 36,-31 24,-41 9,-37', { rough: 0.3 }).fill(g, C.red); },
      x(g, M) { M.pull(['0,-23,9 -9,-37,13 -24,-42,15.6 -37,-31,16.6 -34,-13,15 -16,5,13 2,19,13 22,34,14 36,44,9 42,48,1.5', '0,-23,9 9,-37,13 24,-42,15.6 37,-31,16.6 34,-13,15 16,5,13 -2,19,13 -22,34,14 -36,44,9 -43,49,1.5']); } },
    /* no X yet */
    present: { old: 1, x(g, M) { const f = F('-34,-14! 34,-15! 32,42! -32,43!', [2.4, 5.4]); g.save(); g.translate(2, 2.6); g.fillStyle = C.cream; g.fill(f.out.p[0]); g.restore(); f.draw(g, C.blue, N); f.within(g, () => { g.fillStyle = M.white; g.fillRect(-8, -20, 16, 70); g.fillStyle = N; g.fillRect(-40, -16, 80, 10); g.fillRect(-11, -20, 2.4, 70); g.fillRect(8.6, -20, 2.4, 70); }); },
      on(g, M) { const l = F('-41,-25! 41,-26! 41,-8! -41,-7!', [2.4, 5]); l.draw(g, C.blue, N); l.within(g, () => { g.fillStyle = M.white; g.fillRect(-9, -30, 18, 30); g.fillStyle = N; g.fillRect(-11.4, -30, 2.4, 30); g.fillRect(9, -30, 2.4, 30); }); for (const d of [-1, 1]) { F(`0,-25! ${d * 7},-41 ${d * 23},-47 ${d * 32},-36 ${d * 19},-25`, [2.2, 4]).draw(g, M.white, N); line(g, `${d * 9},-31,1 ${d * 17},-36,3.4 ${d * 22},-37,1`, N); } dot(g, 0, -27, 6.4, N); } },
    // ----- rare
    /* two wires, and they burn at the top */
    sparkler: { old: 1, x(g, M) { M.pull(['-28,-29,7 -14,-14,7.4 4,4,5 38,43,4', '30,-31,7 15,-15,7.4 -3,4,5 -38,43,4']); },
      on(g, M) { for (const [x, y, a] of [[-29, -30, 0.1], [31, -32, 0.42]]) at(g, x, y, a, () => { M.gap(blot(round(9.6, 10)).p[0], 0); for (let i = 0; i < 10; i++) at(g, 0, 0, i / 10 * TAU, () => { const l = [28, 17][i % 2]; blot(`-2.7,-6.4! 0,${-l}! 2.7,-6.4!`, { rough: 0.1, step: 3 }).fill(g, C.blueDeep); }); }); } },
    /* a third pull, a level one: it wants three lines */
    star: { x(g, M) { M.pull(['-22,-39,7 0,0,9.6 22,39,6.6', '-45,1,6.6 0,0,9.6 45,-1,6.6', '22,-39,6.6 0,0,9.6 -22,39,7']); } },
    /* a blot, folded once */
    butterfly: { old: 1, x(g, M) { for (const d of [1, -1]) { g.save(); g.scale(d, 1); const lo = F('5,3! 18,5 33,12 42,25 38,40 26,44 14,33 6,18', [2, 4]), hi = F('5,3! 6,-14 15,-33 31,-46 46,-42 48,-25 37,-6 20,4', [2, 4]); for (const f of [lo, hi]) { g.save(); g.translate(d * 1.8, 2.4); g.fillStyle = C.cream; g.fill(f.out.p[0]); g.restore(); } for (const [f, L] of [[lo, [[27, 27, 6.4, 7.4]]], [hi, [[33, -27, 7.4, 8.4], [17, -10, 3.6, 5]]]]) { M.gap(f.out.p[0], 1.6); f.draw(g, C.blue, N); for (const [x, y, a, b] of L) dot(g, x, y, a, M.white, b, 0.6); } g.restore(); } },
      on(g, M) { const b = '0,-17,5 0,-6,9 0,12,7.4 0,30,2'; M.gap(brush(b, { step: 2 }).p[0], 2); line(g, b, N); for (const d of [-1, 1]) line(g, `0,-16,2.4 ${d * 4},-30,2.8 ${d * 10},-41,3 ${d * 5},-46,3.4`, N); } },
    sandwich: { old: 1, x(g, M) { M.pull(['-37,-23,9 -28,-17,16 0,0,12 26,17,15 38,24,8', '37,-24,7 28,-17,16 0,1,12 -26,18,15 -38,24,8']); },
      on(g, M) { for (const d of [-1, 1]) { g.save(); g.translate(0, d * 37); g.scale(1, d); if (d < 0) { const leaf = '-46,-8,5 -38,-16,7 -28,-8,7 -18,-17,7 -7,-8,7 4,-17,7 15,-8,7 26,-17,7 37,-8,6 46,-13,2'; M.gap(brush(leaf, { step: 2 }).p[0], 2.4); line(g, leaf, N); line(g, leaf.replace(/,([\d.]+)(?= |$)/g, (_, w) => ',' + (w * 0.44).toFixed(1)), M.leaf); } M.lay(F('-44,-8! 44,-8! 47,2 42,10 24,11 -24,11 -42,10 -47,2', [2.4, 4.4]), M.bread, d < 0 ? 0 : 2.4); line(g, '-42,6,1.4 -34,8,3.6 0,8.6,3.6 34,8,3.6 42,6,1.4', M.crust); g.restore(); } } },
    /* its right side is a mouth */
    hungry: { old: 1, x(g, M) { blot('2,0! 42,-44! 32,-22 27,0 32,22 42,44!', { rough: 0.3 }).fill(g, N); M.pull(['-37,-34,8 -30,-26,14 -10,-7,12.6 13,15,20 33,36,19 44,47,6', '45,-47,6 33,-36,20 13,-13,20 -10,9,12.6 -30,29,13 -38,35,9 -46,43,1.5']); },
      on(g, M) { for (const d of [-1, 1]) { g.save(); g.scale(1, d); for (const [t, l] of [[0.4, 11], [0.63, 15], [0.88, 17]]) at(g, 43 * t + 6, 46 * t - 5.4, Math.PI + 0.66, () => F(`-6.6,0! 6.6,0! 0.8,${l}!`, [1.2, 2.2], { rough: 0.1 }).draw(g, M.white, N)); g.restore(); } at(g, 0, -27, 0, () => { M.lay(F(round(13.4, 12), [1.8, 3.6]), M.white, 1.6); dot(g, 5, 1.8, 6.2, N); }); } },
    /* the same one, afterwards. Behind that smile lies an O */
    full: { old: 1, on(g, M) { const f = F(round(28, 14), [2.6, 5]); M.lay(f, C.blue, 3); f.within(g, () => { g.strokeStyle = C.blueLight; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 1, 20, 19.4, 0, 0, TAU); g.stroke(); }); for (const d of [-1, 1]) line(g, `${d * 9 - 6},-3,2 ${d * 9},-9,5.4 ${d * 9 + 6},-3,2`, M.white); line(g, '-13,6,2 -7,13,6 0,15,6.6 7,13,6 13,6,2', M.white); } },
    /* Not yet anybody: dashes, two ears, whiskers, a tail. In your hand it holds what it would be now (as) */
    copycat: { x(g, M) { const p = M.path(['-36,-36,9 0,0,10.6 36,36,9', '36,-36,9 0,0,10.6 -36,36,9']); g.save(); g.lineJoin = 'round'; g.lineCap = 'butt'; g.strokeStyle = C.blue; g.lineWidth = 6.4 * M.fat; g.setLineDash([8.4, 5.2]); g.stroke(p); g.restore(); M.gap(p, 0); if (M.as === undefined) line(g, '20,20,4 34,15,5 43,3,5 39,-9,5 46,-17,3', C.blue); },
      on(g, M) { if (M.as !== undefined) { M.ears(1.7, -6); M.lay(F(round(30, 14), [1.6, 2.8]), M.white, 1.6, C.blue); return M.mini(M.as, 0, 1, 0.5); } M.ears(1, -2); M.lay(F(round(18.6, 12, 16), [1.6, 2.8]), M.white, 1.6, C.blue); for (const d of [-1, 1]) { line(g, `${d * 6.4},-6,1 ${d * 6.4},-2,4.4 ${d * 6.4},2,1`, N); for (const y of [3, 8]) line(g, `${d * 11},${y},2 ${d * 30},${y + (y - 5) * 1.2},1`, N); } line(g, '-2.6,6,2 0,8,2.6 2.6,6,2', N); } },
    glass: { x(g, M) {
      const w = 7, f = F(`-50,${-w}! 0,${-w} 50,${-w}! 50,${w}! 0,${w} -50,${w}!`, [1.4, 2.6], { rough: 0.4 }), way = [0.785, Math.PI - 0.785]; for (const a of way) at(g, 0, 0, a, () => f.black(g, C.blue)); g.save(); g.globalCompositeOperation = 'destination-out'; for (const a of way) at(g, 0, 0, a, () => f.inn.fill(g, N)); g.restore();
      if (!M.bare) for (const a of way) at(g, 0, 0, a, () => { g.save(); g.globalCompositeOperation = 'destination-over'; f.inn.fill(g, '#dfe7fc'); g.restore(); }); for (const [x, y] of [[-27, -27], [-21, -21], [25, 25]]) line(g, `${x - 3},${y + 3},1.6 ${x + 3},${y - 3},2.4`, C.blue);
    }, on(g) { curve(g, [[33, -21], [28, -29], [24, -18], [15, -21], [13, -11], [6, -12]], 2.3, N); curve(g, [[15, -21], [17, -28]], 2.3, N); } },
    lastword: { old: 1, x(g, M) { M.pull(['-33,-34,10 -27,-27,17.5 -8,-7,12.5 13,14,15 31,33,10.5 38,40,1.5', '4,-2,13 -17,20,16 -33,35,10.5 -42,44,1.5']); },
      on(g, M) { M.lay(F('3,-2! 8,-14 1,-24 2,-39 14,-50 31,-52 47,-46 52,-32 47,-18 33,-10 21,-10', [2.4, 5]), M.white, 3); line(g, '27.6,-45,10.4 26.4,-26,5', N); dot(g, 26, -17.4, 4.4, N); } },
  });

  // ---------------------------------------------------------------- what other people put on the page: things of a fixed size, painted once. SIGN: signs, COVER: what lies on a square nobody can write on, both in a square of 100. They are drawn in src/gfx/signs.js
  const SIGN = {}, COVER = {
    /* boarded up: whatever it is that has no picture of its own */
    any(g) { for (const [s, x] of [['-46,-34! -34,-46! 46,34! 34,46!', 0], ['34,-46! 46,-34! -34,46! -46,34!', 0]]) { const f = form(s, { w: [3, 7], shade: 1, step: 3 }); f.draw(g, '#e58a3c', N0); } for (const [x, y] of [[-32, -32], [32, -32], [32, 32], [-32, 32]]) dot(g, x, y, 3.6, N0); },
  };

  // ---------------------------------------------------------------- a live frog. It is alive, so it is drawn in every frame. 0,0 is where it sits, one unit is one of its own (it is about 80 wide)
  let frogs = null; const SKIN = '#0d6a72';
  function frogKit() {
    const flip = (q, k) => q.split(' ').map((v) => { const [x, y] = v.split(','); return x * k + ',' + y; }).join(' '), two = (q, o) => [1, -1].map((k) => form(flip(q, k), o)), J = '16,8 26,2 34,9 35,20 31,28 18,30', T = '17,28! 24,25 30,27 38,26 35,30 40,32 34,34 36,37 28,35 19,35!', A = '11,14! 19,13! 19,27 23,33 18,32 16,36 13,32 8,34 11,27', B = '0,-15 12,-17 24,-11 28,-1 22,10 20,25 9,32 -9,32 -20,25 -22,10 -28,-1 -24,-11 -12,-17', E = Array.from({ length: 9 }, (_, i) => `${(14 + Math.cos(i / 9 * TAU) * 11.4).toFixed(1)},${(-20 + Math.sin(i / 9 * TAU) * 11).toFixed(1)}`).join(' '), rim = { w: [5, 6.4], rough: 0.4 };
    Ink.seed(3950); return { rim: [...two(J, rim), ...two(T, rim), form(B, rim), ...two(A, rim), ...two(E, rim)], back: [...two(J, { w: [1.4, 3] }), ...two(T, { w: [1.2, 2.2] })], body: form(B, { w: [1.6, 3.2] }), arms: two(A, { w: [1.2, 2.4] }), lids: two(E, { w: [1.6, 2.8] }), dark: blot('22,-14! 34,-14! 34,36! 8,36! 17,24 17,10 25,1', {}), belly: blot('0,5 10,6 14,14 12,26 6,34 -6,34 -13,26 -15,14 -10,6', {}), smirk: brush('-25,-3,1 -20,1,2.6 -6,4,3 8,3,3 20,-2,2.8 25,-7,1', {}) };
  }
  /* s: {k: size of a unit, sx, sy, rot, ex, ey: where it looks, -1..1, lid: 0..1 how sleepy} */
  function frog(g, s) {
    const K = (frogs = frogs || frogKit()), lid = s.lid || 0; g.save(); g.rotate(s.rot || 0); g.scale(s.k * (s.sx || 1), s.k * (s.sy || 1)); g.translate(0, -36); K.rim.forEach((f) => f.black(g, C.cream)); K.back.forEach((f) => f.draw(g, SKIN, INK)); K.body.draw(g, SKIN, INK); K.body.within(g, () => { K.dark.fill(g, INK); K.belly.fill(g, C.cream); }); K.arms.forEach((f) => f.draw(g, SKIN, INK));
    [1, -1].forEach((d, i) => { const x = d * 14; K.lids[i].draw(g, SKIN, INK); g.save(); g.beginPath(); g.arc(x, -20.2, 8.2, 0, TAU); g.clip(); g.fillStyle = C.cream; g.fillRect(x - 9, -29, 18, 18); dot(g, x + (s.ex || 0) * 3.4, -19.8 + (s.ey || 0) * 3.2, 4.5, INK); if (lid) { g.fillStyle = SKIN; g.fillRect(x - 9, -30, 18, 1.6 + 17 * lid); g.fillStyle = INK; g.fillRect(x - 9, -29.6 + 17 * lid, 18, 2.6); } g.restore(); }); K.smirk.fill(g, INK); g.restore();
  }

  /* the O's of people who bring them up differently: OKIND[kind](g, M), a square of 100 units. M.o(scale, x, y): the O itself, M.red M.dark: its colors, M.flip: it stands in the right half of the page. They are drawn in src/gfx/signs.js */
  const OKIND = {};
  function plainO(g, o) { if (!o.pale && BT.Look) BT.Look.O(g, 100, { v: o.v }); else if (o.pale) { g.fillStyle = C.redDeep; g.save(); g.translate(-1.6, -2); g.fill(pathOf(strokes('O', o.v))); g.restore(); g.fillStyle = C.cream; g.fill(pathOf(strokes('O', o.v))); } else body(g, strokes('O', o.v), [C.red, C.redDeep, C.redLight], o.v); }
  function otherO(g, o) { const M = { v: o.v, flip: !!o.flip, pale: !!o.pale, red: o.pale ? C.cream : C.red, dark: C.redDeep, C, F, o(k = 1, x = 0, y = 0) { g.save(); g.translate(x, y); g.scale(k, k); plainO(g, o); g.restore(); } }; g.save(); try { OKIND[o.kind](g, M); } catch (e) { console.error('BT.Marks O ' + o.kind, e); } g.restore(); }

  // ---------------------------------------------------------------- pictures
  /* o: { who, kind, v, deep, old, n, as, part, flat }, px: how many device pixels a square is wide. A picture is a little larger than its square, because ink does not know where the square ends */
  const nameOf = (o, px) => (o.sign || o.cover || '') + (o.col || '') + (o.flat || '') + o.who + (o.kind || '') + (o.n === undefined ? '' : o.n) + (o.as || '') + (o.part || '') + '.' + o.v + '.' + (o.pale ? 'p' : '') + (o.flip ? 'f' : '') + (o.lit ? 'w' : '') + (o.bare ? 'b' : '') + (o.fat || 1) + '@' + px;
  /* in one color: what is dark on it takes that color, what is light lets the ground through */
  function fade(cv, col) { const g = cv.getContext('2d'), im = Ink.peek(g, 0, 0, cv.width, cv.height); if (!im) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, cv.width, cv.height); g.restore(); return; } const d = im.data, c = Ink.code(col); for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; d[i + 3] *= clamp((0.8 - (d[i] * 3 + d[i + 1] * 6 + d[i + 2]) / 2550) / 0.58); d[i] = c & 255; d[i + 1] = c >> 8 & 255; d[i + 2] = c >> 16 & 255; } g.putImageData(im, 0, 0); }
  /* A white rim round whatever is there, and behind it: on wet paper and on the yellow nothing dark may touch the ground. It is the shape itself, laid down all round, in cream */
  function halo(g, r) {
    const cv = g.canvas, a = canvas(cv.width, cv.height), q = a.getContext('2d'); for (let i = 0; i < 16; i++) q.drawImage(cv, Math.cos(i / 16 * TAU) * r, Math.sin(i / 16 * TAU) * r); q.globalCompositeOperation = 'source-in'; q.fillStyle = C.cream; q.fillRect(0, 0, a.width, a.height);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.drawImage(a, 0, 0); g.restore(); Ink.drop(a);
  }
  function compose(g, M, o) { const K = KIND[o.kind] || PIECE[o.kind] || {}; if (o.part !== 'on') { if (K.under) K.under(g, M); if (K.x) K.x(g, M); else M.x(); } if (o.part !== 'body' && K.on) K.on(g, M); }
  function paint(o, px) {
    const n = Math.ceil(BOX * px / 200) * 2, cv = canvas(n, n), g = cv.getContext('2d'), keep = Ink.boil; Ink.boil = 0; Ink.seed(3000 + o.v * 40 + (o.kind ? 7 : 0)); g.translate(n / 2, n / 2); g.scale(px / 100, px / 100);
    if (o.sign) { if (SIGN[o.sign]) SIGN[o.sign](g, o.col); } else if (o.cover) (COVER[o.cover] || COVER.any)(g); else if (o.who === 'O') (OKIND[o.kind] ? otherO : plainO)(g, o);
    else { const M = kit(g, o); try { compose(g, M, o); } catch (e) { console.error('BT.Marks ' + o.kind, e); } if (o.lit) halo(g, px * 0.026); }
    Ink.boil = keep; const q = Ink.inkCut(cv, clamp(px / 180, 0.4, 1.2)); if (o.flat) fade(q.cv, o.flat); q.n = n; return q;
  }
  /* A sign that drops into its square asks for another size in every frame, and every one of them has to be read back from the glass. One that has been painted a little finer will do, and a coarser one as long as it moves: whoever asks for the same size three times stands still */
  const had = new Map(), asked = { id: '', n: 0 };
  function picture(o, px) {
    const id = nameOf(o, px), p = SHELF.get(id); if (p) return p; if (o.px || !(o.sign || o.cover)) return SHELF.put(id, paint(o, px)); const all = nameOf(o, ''), L = (had.get(all) || []).filter((q) => SHELF.has(all + q)); let best = 0; for (const q of L) if (q > px && q < px * 1.55 && (!best || q < best)) best = q;
    if (!best) { asked.n = asked.id === id ? asked.n + 1 : 1; asked.id = id; if (asked.n < 3) for (const q of L) if (q < px && q > px * 0.6 && q > best) best = q; } if (best) return SHELF.get(all + best); L.push(px); had.set(all, L); return SHELF.put(id, paint(o, px));
  }
  /* device pixels for one unit of g, in steps, so that something that grows does not have itself painted anew in every frame */
  const scaleOf = (g) => { const m = g.getTransform(); return Math.hypot(m.a, m.b); }, step = (px) => (px < 1 ? 1 : Math.round(Math.pow(1.13, Math.ceil(Math.log(px * 0.97) / Math.log(1.13)))));
  const lay = (g, q, full) => { const s = scaleOf(g); let k = full / q.n; if (Math.abs(k * s - 1) < 0.02) { k = 1 / s; full = q.n * k; } g.drawImage(q.cv, q.x * k - full / 2, q.y * k - full / 2, q.cv.width * k, q.cv.height * k); };
  function show(g, o, size, k) {
    if (k <= 0) return; const px = o.px || step(size * scaleOf(g)); if (k === undefined || k >= 1) { lay(g, picture(o, px), size * BOX / 100); return; } const mine = o.who === 'X' && o.kind; if (mine && late(mine)) o.part = 'body';
    /* as far as it has been written: the same picture, seen through strokes that are a little wider than its own */
    const pic = picture(o, px), own = mine && WAY[mine], list = own ? own.flatMap(([id, strs, f]) => pulls(id, strs, f * (o.fat || 1) * 1.5)) : strokes(o.who, o.v), s = size / 100; g.save(); g.scale(s, s); g.beginPath(); list.forEach((q, i) => { const e = clamp(k * list.length - i); if (e > 0) trace(g, q, e); }); g.clip(); lay(g, pic, BOX); g.restore();
  }
  /* a die, from one to six */
  const once = (() => { let bits = null; return () => (bits = bits || { die: F('-20,-16 -16,-20 16,-20 20,-16 20,16 16,20 -16,20 -20,16', [1.8, 3.2]) }); })();
  const PIPS = { 1: [[0, 0]], 2: [[-11, -11], [11, 11]], 3: [[-12, -12], [0, 0], [12, 12]], 4: [[-11, -11], [11, -11], [-11, 11], [11, 11]], 5: [[-12, -12], [12, -12], [0, 0], [-12, 12], [12, 12]], 6: [[-11, -13], [11, -13], [-11, 0], [11, 0], [-11, 13], [11, 13]] };
  function die(g, n, white) { once().die.draw(g, white, N); for (const [x, y] of PIPS[n]) dot(g, x * 0.88, y * 0.88, n === 1 ? 6 : 4.4, N); }
  const curve = (g, P, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  /* does something lie on its strokes? It arrives after them */
  const late = (k) => !!(KIND[k] && KIND[k].on) && k !== 'glass';
  /* a kind of its own has one picture for every hand. n: its number, if it shows one (pips, ticks, rings) */
  function whole(kind, s = {}, size) { const K = kind && kind !== 'x' ? KIND[kind] : null; return { who: 'X', kind: K ? kind : null, v: K ? 0 : (s.v || 0) % VX, n: K && K.n ? K.n(s) : undefined, as: K && s.as ? s.as : undefined, px: s.px, lit: !!s.lit, bare: s.bare, fat: BT.Marx.fatOf(size) }; }
  KIND.glue = KIND.sticky;
  const Marks = (BT.Marks = { KIND, OKIND, C, BOX, hand, strokes, trace, scaleOf, step,
    draw(g, kind, size, s = {}) { show(g, whole(kind, s, size), size, s.k); }, flat(g, kind, size, col, s = {}) { show(g, Object.assign(whole(kind, s, size), { flat: col, bare: true }), size, 1); },
    o(g, size, s = {}) { show(g, { who: 'O', kind: OKIND[s.kind] ? s.kind : null, v: (s.v || 0) % VO, pale: s.pale, flip: s.flip, px: s.px }, size, s.k); },
    /* a sign in one color, and what lies on a square that is shut (why: the name of what it is) */
    sign(g, name, size, col) { show(g, { who: '!', sign: name, col, v: 0 }, size, 1); }, cover(g, why, size) { show(g, { who: '#', cover: COVER[why] ? why : 'any', v: 0 }, size, 1); }, SIGN, COVER,
    frog, halo,
    sweep: () => SHELF.sweep(), get held() { return SHELF.held; },
  });
  Marks.VX = VX; Marks.VO = VO;
})(window.BT = window.BT || {});

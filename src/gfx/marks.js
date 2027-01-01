/* TIC TAC GO — BT.Marks: the special marks, small signs, covers for squares that are shut, and a frog. The plain X, the O and soaked paper are BT.Look, and so is the X under everything here that has no strokes of its own.

   Marks.draw(g, kind, size, state)     an X, its middle at 0,0. size: the side of its square, in the units g is in. kind: a name out of R.MARKS, or null for the plain one
        state (all of it may be left out): v which hand wrote it      k 0..1 as far as it has been written      up ink it has grown      as: what a copycat would be now      soak: how wet the paper below is. On wet paper (2) a broad white rim lies round all of it, so that it is seen      bare: nothing round it at all, for a shape in one colour
   Marks.flat(g, kind, size, col, state)  the same in one color, asleep: the light parts let the ground through        Marks.o(g, size, state)   an O: {v, kind: a name out of OKIND, flip}
   Marks.halo(g, r)   a white rim, r pixels wide, round whatever has been painted on that canvas
   Marks.sign(g, name, size, col)  Marks.cover(g, why, size)  Marks.frog(g, s)       What a mark does on the page, and when, is the board's (src/gfx/board.js)

   HOW TO DRAW A KIND. One entry in KIND, in a square of 100 units, 0,0 in the middle, in three layers: under(g, M), x(g, M) what the pen writes (left out: the plain X) and on(g, M) what lies on it and
   gets there a moment later. It is painted once and kept, so it may be rich. One idea, big, and the X itself carries it: two strokes, blue, known at 34 pixels in one color (bun tools/soft/marks.mjs out.png all).
   Yellow is GO, so nothing on a mark is yellow. Hollow means it counts next to nothing.
        M.x({fat, col: [body, edge, light], hollow})   the plain X        M.pull(['x,y,width ...', ...], {col, hollow, wet, more(stroke, i)})   strokes of its own: they are brushed, soaked and fat all by themselves
        M.lay(form, color, gap)  a form with a gap round it, M.gap(path, width) only the gap        M.F(shape, [thin, thick])  a drawn form        M.white M.dim M.leaf ..  colors that know whether the page above has soaked them
        M.deep M.old  how hard it is pressed, whether it came through        M.n  its number, if n(state) says it has one: pips, ticks, rings */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, { TAU, INK, clamp, lerp, noise1, rnd, form, blot, brush, sample, normals, canvas, inkEdge } = Ink;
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
      ? [ribbon(p(-33, -34, 10) + p(-27, -27, 17.5) + p(-8, -7, 12.5) + p(13, 14, 15) + p(31, 33, 10.5, 3.5) + p(38, 40, 1.5, 3), v * 5 + 1, rough), ribbon(p(34, -36, 6, 3.5) + p(27, -29, 18) + p(4, -2, 13) + p(-17, 20, 16) + p(-33, 35, 10.5) + p(-42, 44, 1.5, 3), v * 5 + 2, rough)]
      : [ribbon(p(9, -34, 6, 2) + p(-14, -33, 14, 2) + p(-34, -11, 11.5) + p(-31, 18, 15) + p(-8, 34, 11.5) + p(20, 29, 14) + p(35, 6, 11) + p(29, -20, 13) + p(7, -36, 9) + p(-15, -39, 1.5, 3), v * 5 + 3, rough)];
    lines.set(id, s); return s;
  }
  const pathOf = (list) => { const p = new Path2D(); list.forEach((s) => trace(p, s)); return p; };
  /* a sliver running along a stroke: from a to b, at side -1..1, with a share of its width */
  function sliver(g, s, a, b, side, share, seed) {
    const i0 = Math.floor(a * (s.n - 1)), i1 = Math.floor(b * (s.n - 1)), m = i1 - i0; if (m < 2) return;
    const at = (i, d) => { const w = s.q[i][2] * 0.5, u = (i - i0) / m, k = side * w + d * share * w * Math.sin(Math.PI * clamp(u, 0.03, 0.97)) * (1 + 0.4 * noise1(i * 0.5, seed)); return [s.q[i][0] - s.N[i][0] * k, s.q[i][1] - s.N[i][1] * k]; };
    g.beginPath(); for (let i = i0; i <= i1; i++) g.lineTo(...at(i, 1)); for (let i = i1; i >= i0; i--) g.lineTo(...at(i, -1)); g.fill();
  }
  /* the brush of the plain X (src/gfx/look-1.js): a hair of bare paper round it, dark where the ink has run to, lighter hairs along it, dry where it ends. Whoever has not loaded that one (a tool) gets the bare strokes */
  function body(g, list, cols, seed, o = {}) {
    if (!BT.Marx) { list.forEach((s, i) => { const one = pathOf([s]); g.save(); g.fillStyle = cols[0]; g.fill(one); g.clip(one); if (o.more) o.more(s, i); g.restore(); }); return; }
    if (o.breath) BT.Marx.breath(g, list, cols[0], seed + 200); BT.Marx.body(g, list, cols, { rim: o.rim === undefined ? 2.2 : o.rim, dry: o.wet ? 0 : 0.4, slits: 6, gleam: !o.wet, more: o.more });
  }
  const F = (s, w, o) => form(s, Object.assign({ w: w || [1.4, 3.4], step: 3, rough: 0.6 }, o));

  // ---------------------------------------------------------------- how hard it is pressed
  /* on top it gets fatter and darker, page by page. What came through is soaked in: no groove, no dry hairs, its edge has run into the fibres, and round it lies the stain it came with */
  const FAT = [1, 1.1, 1.18, 1.26], CORE = [0, 0.4, 0.7, 1];
  const BLUES = [C.blue, C.blueDeep, C.blueLight], fatOf = (M) => (M.old ? 1.24 : FAT[M.deep]);
  /* any strokes in the ink of an X. more(stroke, i): what comes on top of each of them, inside its edges */
  function inked(g, M, list, o = {}) {
    const col = o.col || BLUES;
    if (o.hollow) { const p = pathOf(list); g.lineJoin = 'round'; g.save(); g.translate(1.6, 2); g.strokeStyle = C.cream; g.lineWidth = 5; if (!M.bare) g.stroke(p); g.restore(); g.strokeStyle = M.old || M.deep ? C.night : col[0]; g.lineWidth = 6 + M.deep; g.stroke(p); g.fillStyle = M.old ? C.stain : C.cream; g.fill(p); return; }
    if (!M.old) return body(g, list, M.deep ? [col[0], C.night, col[2]] : col, M.v, { core: CORE[M.deep], wet: o.wet || M.deep > 0, rim: M.bare ? 0 : M.soak ? 1.2 : 2.2, breath: !M.bare && !M.soak && !M.as, more: o.more });
    const p = pathOf(list); g.lineJoin = 'round'; g.strokeStyle = C.night; g.lineWidth = 2.4; g.fillStyle = col[1]; g.fill(p); g.stroke(p);
    list.forEach((q, i) => { g.save(); g.clip(pathOf([q])); g.fillStyle = C.night; sliver(g, q, 0.02, 0.96, -0.1, 0.62, M.v + i + 90); g.fillStyle = col[0]; sliver(g, q, 0.12, 0.44, 0.52, 0.18, M.v + i); if (o.more) o.more(q, i); g.restore(); });
  }
  const plainX = (g, M, o = {}) => (BT.Look && !o.hollow && !o.fat && !o.col ? BT.Look.X(g, 100, { v: M.v, wet: M.soak ? 4 : 0, bare: M.bare }) : inked(g, M, strokes('X', M.v, (o.fat || 1) * fatOf(M) * (o.hollow ? 1.1 : 1), M.old && !o.hollow ? 2.6 : 1), o));
  /* strokes of a kind's own: 'x,y,width x,y,width ...' for every pull of the brush */
  function pulls(id, strs, fat, rough) {
    const key = id + '/' + fat.toFixed(2) + '.' + rough; let s = lines.get(key); if (s) return s;
    s = strs.map((q, i) => ribbon(q.replace(/,([\d.]+)(?= |$)/g, (_, w) => ',' + (w * fat).toFixed(2)), 300 + i * 7, rough)); lines.set(key, s); return s;
  }
  /* what a kind is given to draw with */
  function kit(g, o) {
    const old = !!o.old, deep = old ? 0 : Math.min(3, o.deep || 0), M = { v: o.v, n: o.n || 0, as: o.as, deep, old, soak: o.soak, bare: o.bare, C, F, white: old ? '#ccd5f6' : C.cream, dim: old ? '#8d9adb' : '#a9b4e6', leaf: old ? '#1a5a5c' : '#2f8a45', wood: old ? '#a9a4c0' : '#dcb98c', bread: old ? '#c3bcd6' : '#f0d6a8', crust: old ? '#7f78a8' : '#b57a3e' };
    const own = (strs, q) => { const id = o.kind + (q.id || ''), W = (WAY[o.kind] = WAY[o.kind] || []); if (!W.some((w) => w[0] === id)) W.push([id, strs, q.fat || 1]); return pulls(id, strs, (q.fat || 1) * (old ? 1.14 : FAT[deep]), old && !q.hollow ? 2.2 : 1); };
    M.x = (q) => plainX(g, M, q); M.pull = (strs, q = {}) => inked(g, M, own(strs, q), q); M.path = (strs) => pathOf(strs ? own(strs, {}) : strokes('X', M.v, fatOf(M)));
    /* A gap all round what lies on the strokes, as in a stencil: small and far away it is the gap that tells one dark thing from the other, on paper, in yellow and asleep */
    M.gap = (p, w = 3) => { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.strokeStyle = '#000'; g.fill(p); if (w) { g.lineJoin = g.lineCap = 'round'; g.lineWidth = w * 2; g.stroke(p); } g.restore(); };
    M.lay = (f, fill, w = 3, ink = C.night) => { M.gap(f.out.p[0], w); f.draw(g, fill, ink); };
    /* another kind, small, in the middle of it */
    M.mini = (k, x, y, s) => at(g, x, y, 0, () => { g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 0, 33, 0, TAU); g.fill(); g.restore(); g.scale(s, s); const q = { who: 'X', kind: k === 'x' ? null : k, v: 0, n: KIND[k] && KIND[k].n ? KIND[k].n({}) : undefined }; compose(g, kit(g, q), q); });
    M.ears = () => { for (const d of [-1, 1]) { g.save(); g.scale(d, 1); M.lay(F('17,-33! 40,-57! 47,-24! 32,-22', [2, 4], { rough: 0.3 }), old || deep ? C.night : C.blue, 2); quad(g, M.white, 28, -34, 38, -46, 41, -30); g.restore(); } };
    return M;
  }
  /* what the paper drank: it lies round the strokes and has the rim that every puddle leaves. A picture of its own, because it belongs under whatever is lit */
  function stain(g, v) {
    const p = pathOf(strokes('X', v, 2.15, 5.5)), R = rnd(v * 17 + 5); g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#8d9adb'; g.lineWidth = 3.4; g.stroke(p); for (let i = 0; i < 6; i++) { const a = R.pick([0.8, 2.35, 3.95, 5.5]) + R.range(-0.35, 0.35), r = R.range(52, 60), z = R.range(1, 2.8); g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, z * 1.5, z, a, 0, TAU); g.fill(); } g.fillStyle = C.stain; g.fill(p);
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
    bold: { x(g, M) { M.pull(['-37,-37,30 0,0,27 37,37,30', '37,-37,31 0,0,28 -37,37,30'], { wet: true, more: (s, i) => { g.fillStyle = M.old ? C.blueDeep : C.sheet; sliver(g, s, 0.1, 1, -0.3, 0.05, 4 + i); sliver(g, s, 0.4, 1, 0.1, 0.09, 7 + i); sliver(g, s, 0.56, 1, 0.58, 0.07, 11 + i); sliver(g, s, 0.66, 1, -0.66, 0.06, 15 + i); } }); } },
    /* an alarm clock: the X is its hands and its feet, and two bells sit on the upper ends. One mark of the dial for every time you held */
    clock: { n: (s) => Math.min(4, Math.floor((s.up || 0) / 10)),
      under(g, M) { M.lay(F(round(31, 14), [2.2, 4.8]), M.white); for (let i = 0; i < 4; i++) at(g, 0, 0, i * TAU / 4, () => { g.fillStyle = i < M.n ? N : M.dim; if (i < M.n) g.fillRect(-4.6, -27, 9.2, 13); else g.fillRect(-1.6, -26, 3.2, 8); }); },
      on(g, M) { M.gap(blot('-3,-30! 3,-30! 5,-46 -5,-46').p[0], 2); line(g, '0,-31,4 0,-42,4', N); dot(g, 0, -43, 5, N, 4.4); for (const d of [-1, 1]) at(g, d * 34, -35, d * 0.8, () => { M.lay(F('-15,3! -13.4,-6 -7.4,-12 0,-14 7.4,-12 13.4,-6 15,3!', [1.8, 3.4]), N, 2.6); line(g, '-9,-2,1 -6,-7.6,3.2 0,-10,1', M.white); }); } },
    wet: { x(g, M) {
      const col = M.old ? C.blueDeep : '#2440dc', p = F('-50,44 -40,37 -29,38 -16,41 0,42 16,41 29,38 41,37 50,44 41,50 16,52 -16,52 -41,50', [1.6, 3]); g.save(); g.translate(1.8, 2.3); g.fillStyle = C.cream; g.fill(p.out.p[0]); g.restore(); p.draw(g, col, M.old || M.deep ? N : C.blueDeep);
      M.pull(['-37,-37,9 -29,-29,24 -5,-5,14 14,14,19 28,29,22 36,42,17', '37,-38,9 29,-29,24 4,-3,14 -14,16,19 -28,30,22 -36,42,17'], { wet: true, col: ['#2440dc', C.blueDeep, '#4d68ff'], more: (s) => { g.fillStyle = M.white; sliver(g, s, 0.07, 0.36, 0.42, 0.36, 3); sliver(g, s, 0.62, 0.74, 0.44, 0.24, 5); } });
      p.within(g, () => { g.fillStyle = col; g.beginPath(); g.ellipse(0, 47, 48, 7, 0, 0, TAU); g.fill(); line(g, '-20,46.6,1 -4,46,3.4 14,47,1', M.white); line(g, '26,45,1 32,44.6,2.6 38,46,1', M.white); });
    }, on(g, M) { for (const [x, y, r] of [[-39, 0, 5.4], [38, 7, 5]]) at(g, x, y, 0, () => { M.lay(F(drop(r), [1.4, 2.6]), M.old ? C.blueDeep : '#2440dc', 1.6, M.old || M.deep ? N : C.blueDeep); dot(g, -r * 0.3, r * 0.1, r * 0.24, M.white, r * 0.4); }); } },
    /* five pips are an X, too */
    dice: { n: (s) => clamp(Math.round((s.up || 25) / 5), 1, 6), on(g, M) { at(g, 0, 0, 0.22, () => { M.gap(once().die[0].p[0]); die(g, M.n || 5, M.white); }); } },
    /* one thin line, back and forth, back and forth, without lifting the pen */
    ball: { x(g, M) {
      const way = (d, seed) => { const R = rnd(seed), P = [], O = [-9, 6, -2, 11, 2], Q = [-5, -10, 7.6, 1, 9.6]; for (let i = 0; i < 5; i++) { const f = i % 2 ? -1 : 1, a = f > 0 ? O[i] : Q[i], b = f > 0 ? Q[i] : O[i], e = 39 + R.range(-3.4, 3.4), h = 39 + R.range(-3.4, 3.4); for (const [k, w] of [[-e, a * 0.7], [-e * 0.84, a * 1.06], [-e * 0.3, lerp(a, b, 0.35)], [h * 0.3, lerp(a, b, 0.65)], [h * 0.84, b * 1.06], [h, b * 0.7]]) P.push(`${((k * f + w * 0.71) * d).toFixed(1)},${(k * f - w * 0.71 + 1).toFixed(1)}`); } return Ink.sample(Ink.pts(P.join(' ')), false, 2.4); };
      const col = M.old || M.deep ? N : C.blue; g.lineCap = g.lineJoin = 'round'; [[1, 5], [-1, 8]].forEach(([d, seed]) => { const q = way(d, seed), p = new Path2D(); q.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (!M.old) for (const [x, c] of [[1.8, C.cream], [-1.4, 'rgba(20,16,30,.3)']]) { g.save(); g.translate(x, x * 1.2); g.strokeStyle = c; g.lineWidth = 3; g.stroke(p); g.restore(); } g.strokeStyle = col; g.lineWidth = (M.old ? 4.4 : 3) + M.deep * 0.8; g.stroke(p); if (M.old || M.deep) { g.strokeStyle = C.blue; g.lineWidth = 1.4; g.stroke(p); } dot(g, q[q.length - 1][0], q[q.length - 1][1], 5, col); });
    } },
    /* a pin stands in the crossing. One ring on it for every page it has come through */
    tack: { n: (s) => Math.min(3, s.ages || 0),
      x(g, M) { M.x({ fat: 1 + 0.08 * M.n }); },
      on(g, M) { at(g, 0, 3, 0.2, () => { M.gap(brush('0,4,2 0,-16,5', { step: 2 }).p[0], 3); line(g, '0,5,1.4 0,-16,5', N); M.lay(F('-15,-18 -7,-23 -5.4,-28 -7,-34 -13,-38 -12,-45 0,-48 12,-45 13,-38 7,-34 5.4,-28 7,-23 15,-18 11,-13 0,-11 -11,-13', [1, 2.6]), N, 3); line(g, '-7,-42,1 -1,-44.4,3.4 5,-43,1', M.white); for (let i = 0; i < M.n; i++) line(g, `-11,${-18 - i * 6.6},2.6 0,${-15.4 - i * 6.6},3.4 11,${-18 - i * 6.6},2.6`, M.white, { rough: 0.2 }); }); } },
    /* cut like a bar of gold: every arm has a light side and a dark one */
    gold: { x(g, M) {
      const h = 11.6, r = 50, e = r - h * 1.05, dark = M.old || M.deep ? N : C.blueDeep, A = [0, 1, 2, 3].map((k) => { const a = -Math.PI * 3 / 4 + k * Math.PI / 2, c = Math.cos(a), d = Math.sin(a), q = (l, w) => [l * c - w * d, l * d + w * c]; return { L: [q(h, -h), q(r, -h)], R: [q(h, h), q(r, h)], tip: q(e, 0) }; });
      const f = F(A.flatMap((q) => [q.L[0], q.L[1], q.R[1]]).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}!`).join(' '), [2.4, 4.8], { rough: 0.3 }); g.save(); g.translate(2, 2.6); g.fillStyle = C.cream; g.fill(f.out.p[0]); g.restore(); f.draw(g, C.blue, N);
      f.within(g, () => A.forEach((q, k) => { const up = k === 0 || k === 3; quad(g, up ? dark : M.white, ...q.L[0], ...q.L[1], ...q.tip, 0, 0); quad(g, up ? M.white : dark, ...q.R[0], ...q.R[1], ...q.tip, 0, 0); quad(g, k < 2 ? C.blueLight : C.blue, ...q.L[1], ...q.R[1], ...q.tip); }));
    }, on(g, M) { at(g, 37, -36, 0.1, () => M.lay(F(glint(17), [1.4, 2.6], { rough: 0.1 }), M.white, 1.6)); } },
    eraser: { x(g, M) { M.pull(['-34,-35,11 -27,-27,19 -8,-7,14 8,9,13', '35,-37,8 27,-29,19 4,-2,14 -17,20,17 -33,35,12 -42,44,3'], { hollow: true }); g.save(); g.globalAlpha = 1; for (const [a, b, o, w] of [[10, 25, -7, 3.4], [13, 30, 0, 4], [10, 26, 7, 3]]) line(g, `${a + o * 0.7},${a - o * 0.7},1 ${(a + b) / 2 + o * 0.7},${(a + b) / 2 - o * 0.7},${w} ${b + o * 0.7},${b - o * 0.7},1`, M.old ? '#6f7fd0' : '#aab4e2'); g.restore(); },
      on(g, M) { at(g, 31, 32, 0.79, () => { const f = F('-18,-12! 15,-12 18,-9 18,10 15,12 -18,12! -20,0', [2, 4]); M.lay(f, M.old ? '#b98cb0' : C.rose, 2.6); f.within(g, () => { g.fillStyle = N; g.fillRect(-3, -20, 26, 40); g.fillStyle = M.white; g.fillRect(4, -20, 5, 40); }); }); for (const [x, y, a] of [[4, 34, 0.4], [-6, 45, -0.5], [9, 47, 1.1]]) at(g, x, y, a, () => line(g, '-4,1,1.4 0,-1.4,3.6 4,1,1.4', N)); } },
    /* its upper half is a smell already */
    stink: { x(g, M) { M.pull(['-30,-52,2 -40,-43,7 -28,-34,9.6 -38,-24,11.6 -20,-14,13 -3,-1,14 14,16,17 30,32,12 39,40,2', '39,-51,2 30,-42,7 41,-33,9.6 28,-24,11.6 20,-14,12.6 3,1,14 -15,19,17 -32,34,12 -42,42,2']); line(g, '6,-14,2 -5,-23,8 7,-34,8.6 -5,-45,6.6 4,-54,1.4', M.old || M.deep ? N : C.blue); } },
    /* somebody has stuck his gum on it, and it holds on to everything */
    sticky: { on(g, M) {
      const f = F('-33,-35! -18,-17 0,-11 18,-17 34,-36! 19,-16 14,1 18,16 33,35! 19,21 14,22 14.4,30 11,33.6 7.4,30 6.6,23 3,23 3,39 -1.4,48 -6,39 -5.6,23 -10,22 -11,26 -14.6,28.4 -17,25 -18,20 -20,21 -34,35! -19,16 -14,0 -18,-16', [2, 3.8], { rough: 0.4 }); M.lay(f, M.old ? '#8a6bb4' : '#ee7da4', 2.4, M.old ? N : '#7c1a49');
      f.within(g, () => { for (const [x, y, a, l, w] of [[-9, -6, -0.4, 9, 5], [-25, -26, 0.8, 5, 2.6], [25, -26, -0.8, 5, 2.6], [-3.4, 36, 1.5, 5, 2.4]]) at(g, x, y, a, () => line(g, `${-l},0,1 0,-1,${w} ${l},0,1`, M.white)); });
    } },
    // ----- uncommon
    /* four stumps of a log */
    short: { x(g, M) { M.pull(['-22,-17,24 22,27,24', '22,-17,24 -22,27,24'], { wet: true }); }, on(g, M) { for (const [x, y, a] of [[-23, -18, -0.78], [23, -18, 0.78], [23, 28, 2.35], [-23, 28, -2.35]]) at(g, x, y, a, () => F(round(12.2 * (M.old ? 1.14 : 1), 12, 4.4), [2, 3.2]).draw(g, M.white, N)); } },
    /* one arm has taken off, and all there is of the way it came are dashes */
    plane: { x(g, M) { M.pull(['-25,26,15.6 -15,16,15.6', '-43,44,14 -34,35,15'], { wet: true, id: 'd' }); M.pull(['-33,-34,10 -27,-27,17.5 -8,-7,12.5 13,14,15 31,33,10.5 38,40,1.5']); },
      on(g, M) { M.gap(blot('48,-48! -4,-31! 13,-14! 8,3! 18,-6! 32,4!', { rough: 0.2 }).p[0], 3); F('48,-48! -4,-31! 14,-14!', [2, 3.6], { rough: 0.3 }).draw(g, M.white, N); F('48,-48! 14,-14! 8,4!', [1.6, 3], { rough: 0.3 }).draw(g, N, N); F('48,-48! 14,-14! 32,5!', [2, 3.6], { rough: 0.3 }).draw(g, M.white, N); } },
    /* it does not meet itself: there is a gap in the middle, and a small bridge over it */
    bridge: { drip: [[-33, 24, 34, 6.4], [33, 24, 30, 6], [-39, 34, 20, 5]], x(g, M) { M.pull(['-46,-41,7 -41,-34,16 -30,-15,14 -24,1,12 -30,17,15 -41,36,13 -48,45,2', '47,-42,5 41,-34,16 30,-15,14 24,1,12 30,17,15 41,36,13 48,44,2']); },
      on(g, M) { const deck = '-31,9,3 -22,-1,8 -11,-8,8.6 0,-10,8.6 11,-8,8.6 22,-1,8 31,9,3', rail = '-24,-15,2 -12,-24,4 0,-27,4 12,-24,4 24,-15,2'; M.gap(brush(deck, { step: 2 }).p[0], 3); M.gap(brush(rail, { step: 2 }).p[0], 2.4); line(g, deck, N); line(g, rail, N); for (const [x, a, b] of [[-19, -18, -5], [-7, -25, -10], [7, -25, -10], [19, -18, -5]]) line(g, `${x},${a},3.6 ${x},${b},3.6`, N); } },
    twin: { x(g, M) { const s = ['3,-30,7 8,-24,12 21,-5,8.6 33,12,11 43,26,7 47,32,1.5', '45,-33,4 40,-26,12 24,-5,8.6 11,12,11 1,26,7 -4,33,1.5'], L = ['-47,-39,8 -42,-31,13.6 -24,-3,9.6 -10,20,13 4,40,8 8,46,1.5', '9,-41,5 4,-32,14 -17,0,9.6 -31,22,13 -43,41,8 -48,48,1.5']; M.path(L); M.pull(s, { col: M.old ? [C.blue, C.blueDeep, C.blueLight] : ['#8093ee', C.blueDeep, M.white], wet: true, id: 'r' }); M.gap(M.path(L), 3.4); M.pull(L); } },
    /* punched clean through: you look down on the next page. What was punched out lies beside it */
    hole: { on(g, M) {
      M.gap(blot(round(19, 14), { rough: 0.2 }).p[0], 0); g.save(); g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.clip(); g.fillStyle = '#e3dce8'; g.fillRect(-24, -24, 48, 48); g.fillStyle = '#b3abc4'; for (const y of [-2, 9]) g.fillRect(-24, y, 48, 2); g.fillStyle = N; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.arc(6, 7, 17.6, TAU, 0, true); g.fill(); g.restore();
      g.strokeStyle = N; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 20.4, 0, TAU); g.stroke();
      for (const [x, y, r, a] of [[38, 3, 9, 0.7], [3, 41, 9, -0.9]]) at(g, x, y, a, () => { const f = F(round(r, 11), [1.4, 3]); M.lay(f, M.white, 2); f.within(g, () => { g.fillStyle = M.old ? N : C.blue; g.fillRect(-14, -4.4, 28, 8.8); }); });
    } },
    /* it grows both ways: a sprout at the top, a sprout at the bottom */
    ivy: { on(g, M) {
      const vine = '1,40,4 -2,31,5.4 -6,24,5.6 -15,17,5.4 -18,5,5.4 -9,-6,5.6 9,-8,5.6 16,-18,5.4 7,-26,5.4 1,-33,5 -1,-40,4', thin = (w) => vine.replace(/,([\d.]+)(?= |$)/g, (_, q) => ',' + (q * w).toFixed(1)); M.gap(brush(vine, { step: 2 }).p[0], 2.6); line(g, thin(1.25), N); line(g, thin(0.62), M.leaf);
      for (const [x, y, a, k] of [[0, -33, -2.5, 0.84], [1, -34, -0.62, 0.94], [0, 33, 2.55, 0.84], [0, 34, 0.66, 0.94]]) at(g, x, y, a, () => { g.scale(k, k); M.lay(F('0,0! 7,-10 19,-9.6 30,0! 19,9 7,9', [2.2, 4.4], { rough: 0.3 }), M.leaf, 2.6); line(g, '4,0,1 14,0,2.8 25,0,1', M.white); });
    } },
    /* the fuse is one of its arms */
    bomb: { x(g, M) { M.pull(['-33,-34,10 -27,-27,17.5 -8,-7,12.5 13,14,15 31,33,10.5 38,40,1.5', '4,-2,13 -17,20,16 -33,35,10.5 -42,44,1.5']); },
      on(g, M) { const fuse = '4,-6,8 15,-20,8 27,-22,8 35,-34,7'; M.gap(brush(fuse, { step: 2 }).p[0], 3); line(g, fuse, M.old || M.deep ? N : C.blue); for (const [x, y, a] of [[21, -22, -0.2], [28, -23.6, -0.9], [32.6, -29, -1]]) at(g, x, y, a + 1.2, () => line(g, '-4,0,1.6 4,0,1.6', M.white)); at(g, -6, 8, 0, () => { M.lay(F(round(23, 14), [1, 2]), N, 3.2); line(g, '-15,-4,1.6 -11,-12.6,7 -3,-16.4,1.6', M.white); dot(g, -15.8, 3, 2.4, M.white, 3.4); }); at(g, 10, -12, 0.78, () => M.lay(F('-8,-5! 8,-5! 8,6! -8,6!', [1, 2]), N, 2)); at(g, 38, -38, 0.2, () => M.lay(F(starry(15, 5.6, 7), [1.4, 2.6], { rough: 0.2 }), M.white, 1.6)); } },
    /* a little plank with the X for a spring. The bar stands open */
    trap: { under(g, M) { at(g, 0, 1, -0.05, () => { const f = F('-46,-23! 45,-24! 46,23! -45,24!', [2.4, 5.4], { rough: 0.7 }); M.lay(f, M.wood, 0); f.within(g, () => { for (const y of [-11, 13]) line(g, `-52,${y},1.4 -20,${y + 2},2.4 20,${y - 1},2 52,${y + 1},1.4`, M.old ? C.blue : '#a77a4c'); }); }); },
      on(g, M) { at(g, 0, 1, -0.05, () => { const p = new Path2D(); p.moveTo(-1, -15); p.lineTo(-39, -16); p.lineTo(-40, 17); p.lineTo(-1, 17); g.lineJoin = g.lineCap = 'round'; g.save(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 8; g.stroke(p); g.restore(); g.strokeStyle = N; g.lineWidth = 5; g.stroke(p); for (let y = -14; y <= 16; y += 6) line(g, `-7,${y + 2},3 7,${y - 2},3.4`, N); }); } },
    /* holes right through, holes at the rim, and one end is gone: teeth */
    cheese: { x(g, M) {
      M.pull(['-36,-37,26 37,37,26', '37,-37,26 -37,38,26'], { wet: true }); const H = [[-26, -27, 7.6], [1, 1, 9.4], [23, 21, 6.4], [-21, 22, 7.4], [20, -19, 5]], rim = [[-11, -31, 6.6], [15, 36, 7], [-26, 5, 6], [38, 27, 5], [-42, 31, 6]], bite = [[47, -27, 8.6], [36, -35, 8.6], [28, -47, 8.6], [49, -47, 15]];
      const cut = (L, k) => { for (const [x, y, r] of L) { g.beginPath(); g.ellipse(x, y, r + k, r * 0.94 + k, 0, 0, TAU); g.fill(); } }; g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = M.old || M.deep ? N : C.blueDeep; cut(rim, 2.4); cut(bite, 2.4); g.globalCompositeOperation = 'destination-out'; cut(H, 0); cut(rim, 0); cut(bite, 0); g.restore();
      g.fillStyle = N; for (const [x, y, r] of H) { g.beginPath(); g.ellipse(x, y, r + 0.4, r * 0.94 + 0.4, 0, 0, TAU); g.ellipse(x + r * 0.34, y + r * 0.4, r * 0.88, r * 0.82, 0, TAU, 0, true); g.fill(); }
    } },
    /* boo */
    ghost: { x(g, M) { const f = F('-47,-36 -41,-46 -30,-42 -16,-25 0,-19 16,-25 30,-42 41,-46 47,-36 39,-22 25,-5 23,6 31,20 46,38! 37,35 33,46! 25,36 17,45! 10,29 0,21 -10,29 -17,45! -25,36 -33,46! -37,35 -46,38! -31,20 -23,6 -25,-5 -39,-22', [4, 6.4], { rough: 0.5 }); g.save(); g.translate(1.8, 2.4); g.fillStyle = C.cream; g.fill(f.out.p[0]); g.restore(); f.draw(g, M.white, M.old || M.deep ? N : C.blue); },
      on(g) { for (const d of [-1, 1]) dot(g, d * 8, -3, 4.6, N, 7.4, d * 0.06); dot(g, 0, 11, 4, N, 5); } },
    push: { x(g, M) { M.pull(['-19,-19,16 19,19,16', '19,-19,16 -19,19,16'], { hollow: true }); },
      on(g, M) { const out = M.old || M.deep ? N : C.blue; g.lineJoin = g.lineCap = 'round'; for (let a = 0; a < 4; a++) at(g, 0, 0, a * TAU / 4 - Math.PI * 3 / 4, () => { curve(g, [[29, 0], [32, -9], [36.4, 9], [40.8, -9], [45, 0]], 4, out); F('46,-20! 54,-20! 54,20! 46,20!', [3, 4.4], { rough: 0.2 }).draw(g, M.white, out); }); } },
    /* the arms curl into the two halves of it, the crossing is its point */
    heart: { under(g, M) { blot('0,-25! -9,-37 -24,-41 -36,-31 -34,-13 -16,5 0,20! 16,5 34,-13 36,-31 24,-41 9,-37', { rough: 0.3 }).fill(g, M.old ? '#7d1420' : C.red); },
      x(g, M) { M.pull(['0,-23,9 -9,-37,13 -24,-42,15.6 -37,-31,16.6 -34,-13,15 -16,5,13 2,19,13 22,34,14 36,44,9 42,48,1.5', '0,-23,9 9,-37,13 24,-42,15.6 37,-31,16.6 34,-13,15 16,5,13 -2,19,13 -22,34,14 -36,44,9 -43,49,1.5']); } },
    /* no X yet */
    present: { x(g, M) { const f = F('-34,-14! 34,-15! 32,42! -32,43!', [2.4, 5.4]); g.save(); g.translate(2, 2.6); g.fillStyle = C.cream; g.fill(f.out.p[0]); g.restore(); f.draw(g, C.blue, N); f.within(g, () => { g.fillStyle = M.white; g.fillRect(-8, -20, 16, 70); g.fillStyle = N; g.fillRect(-40, -16, 80, 10); g.fillRect(-11, -20, 2.4, 70); g.fillRect(8.6, -20, 2.4, 70); }); },
      on(g, M) { const l = F('-41,-25! 41,-26! 41,-8! -41,-7!', [2.4, 5]); l.draw(g, C.blue, N); l.within(g, () => { g.fillStyle = M.white; g.fillRect(-9, -30, 18, 30); g.fillStyle = N; g.fillRect(-11.4, -30, 2.4, 30); g.fillRect(9, -30, 2.4, 30); }); for (const d of [-1, 1]) { F(`0,-25! ${d * 7},-41 ${d * 23},-47 ${d * 32},-36 ${d * 19},-25`, [2.2, 4]).draw(g, M.white, N); line(g, `${d * 9},-31,1 ${d * 17},-36,3.4 ${d * 22},-37,1`, N); } dot(g, 0, -27, 6.4, N); } },
    // ----- rare
    /* two wires, and they burn at the top */
    sparkler: { x(g, M) { M.pull(['-28,-29,7 -14,-14,7.4 4,4,5 38,43,4', '30,-31,7 15,-15,7.4 -3,4,5 -38,43,4'], { wet: true }); },
      on(g, M) { for (const [x, y, a] of [[-29, -30, 0.1], [31, -32, 0.42]]) at(g, x, y, a, () => { M.gap(blot(round(9.6, 10)).p[0], 0); for (let i = 0; i < 10; i++) at(g, 0, 0, i / 10 * TAU, () => { const l = [28, 17][i % 2]; blot(`-2.7,-6.4! 0,${-l}! 2.7,-6.4!`, { rough: 0.1, step: 3 }).fill(g, M.old || M.deep ? N : C.blueDeep); }); }); } },
    /* a third pull, a level one: it wants three lines */
    star: { x(g, M) { M.pull(['-27,-46,0.6 -13,-22,11 0,0,20 13,22,11 27,46,0.6', '27,-46,0.6 13,-22,11 0,0,20 -13,22,11 -27,46,0.6', '-52,0,0.6 -25,0,11 0,0,20 25,0,11 52,0,0.6'], { wet: true }); } },
    /* a blot, folded once */
    butterfly: { x(g, M) { for (const d of [1, -1]) { g.save(); g.scale(d, 1); const lo = F('5,3! 18,5 33,12 42,25 38,40 26,44 14,33 6,18', [2, 4]), hi = F('5,3! 6,-14 15,-33 31,-46 46,-42 48,-25 37,-6 20,4', [2, 4]); for (const f of [lo, hi]) { g.save(); g.translate(d * 1.8, 2.4); g.fillStyle = C.cream; g.fill(f.out.p[0]); g.restore(); } for (const [f, L] of [[lo, [[27, 27, 6.4, 7.4]]], [hi, [[33, -27, 7.4, 8.4], [17, -10, 3.6, 5]]]]) { M.gap(f.out.p[0], 1.6); f.draw(g, M.old ? C.blueDeep : C.blue, N); for (const [x, y, a, b] of L) dot(g, x, y, a, M.white, b, 0.6); } g.restore(); } },
      on(g, M) { const b = '0,-17,5 0,-6,9 0,12,7.4 0,30,2'; M.gap(brush(b, { step: 2 }).p[0], 2); line(g, b, N); for (const d of [-1, 1]) line(g, `0,-16,2.4 ${d * 4},-30,2.8 ${d * 10},-41,3 ${d * 5},-46,3.4`, N); } },
    sandwich: { x(g, M) { M.pull(['-37,-23,9 -28,-17,16 0,0,12 26,17,15 38,24,8', '37,-24,7 28,-17,16 0,1,12 -26,18,15 -38,24,8'], { wet: true }); },
      on(g, M) { for (const d of [-1, 1]) { g.save(); g.translate(0, d * 37); g.scale(1, d); if (d < 0) { const leaf = '-46,-8,5 -38,-16,7 -28,-8,7 -18,-17,7 -7,-8,7 4,-17,7 15,-8,7 26,-17,7 37,-8,6 46,-13,2'; M.gap(brush(leaf, { step: 2 }).p[0], 2.4); line(g, leaf, N); line(g, leaf.replace(/,([\d.]+)(?= |$)/g, (_, w) => ',' + (w * 0.44).toFixed(1)), M.leaf); } M.lay(F('-44,-8! 44,-8! 47,2 42,10 24,11 -24,11 -42,10 -47,2', [2.4, 4.4]), M.bread, d < 0 ? 0 : 2.4); line(g, '-42,6,1.4 -34,8,3.6 0,8.6,3.6 34,8,3.6 42,6,1.4', M.crust); g.restore(); } } },
    /* its right side is a mouth */
    hungry: { x(g, M) { blot('2,0! 42,-44! 32,-22 27,0 32,22 42,44!', { rough: 0.3 }).fill(g, N); M.pull(['-37,-34,8 -30,-26,14 -10,-7,12.6 13,15,20 33,36,19 44,47,6', '45,-47,6 33,-36,20 13,-13,20 -10,9,12.6 -30,29,13 -38,35,9 -46,43,1.5'], { wet: true }); },
      on(g, M) { for (const d of [-1, 1]) { g.save(); g.scale(1, d); for (const [t, l] of [[0.4, 11], [0.63, 15], [0.88, 17]]) at(g, 43 * t + 6, 46 * t - 5.4, Math.PI + 0.66, () => F(`-6.6,0! 6.6,0! 0.8,${l}!`, [1.2, 2.2], { rough: 0.1 }).draw(g, M.white, N)); g.restore(); } at(g, 0, -27, 0, () => { M.lay(F(round(13.4, 12), [1.8, 3.6]), M.white, 1.6); dot(g, 5, 1.8, 6.2, N); }); } },
    /* the same one, afterwards. Behind that smile lies an O */
    full: { on(g, M) { const f = F(round(28, 14), [2.6, 5]); M.lay(f, M.old || M.deep ? C.blueDeep : C.blue, 3); f.within(g, () => { g.strokeStyle = M.old ? C.blue : C.blueLight; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 1, 20, 19.4, 0, 0, TAU); g.stroke(); }); for (const d of [-1, 1]) line(g, `${d * 9 - 6},-3,2 ${d * 9},-9,5.4 ${d * 9 + 6},-3,2`, M.white); line(g, '-13,6,2 -7,13,6 0,15,6.6 7,13,6 13,6,2', M.white); } },
    /* Not yet anybody: dashes, two ears, whiskers, a tail. In your hand it holds what it would be now (as) */
    copycat: { x(g, M) { const p = M.path(), out = M.old || M.deep ? N : C.blue; line(g, '30,34,6 45,44,7 53,32,7 46,20,6 51,9,2', out); g.save(); g.lineJoin = 'round'; g.lineCap = 'butt'; g.strokeStyle = out; g.lineWidth = 10; g.setLineDash([10, 6]); g.stroke(p); g.restore(); M.gap(p, 0); g.fillStyle = M.white; g.fill(p); },
      on(g, M) { M.ears(); if (M.as !== undefined) return M.mini(M.as, 0, 5, 0.6); for (const d of [-1, 1]) { line(g, `${d * 7},-5,1 ${d * 7},0,5 ${d * 7},5,1`, N); for (const y of [4, 11]) line(g, `${d * 15},${y},3 ${d * 40},${y + (y - 7) * 1.4},1`, N); } line(g, '-3,9,2.4 0,11,3 3,9,2.4', N); } },
    glass: { x(g, M) {
      const out = M.old || M.deep ? N : C.blueDeep, w = 9.6, f = F(`-52,${-w} 0,${-w} 52,${-w}! 54,0 52,${w}! 0,${w} -52,${w}! -54,0`, [2, 3.2], { rough: 0.3 }), way = [0.79, Math.PI - 0.79];
      for (const a of way) at(g, 1.4, 2, a, () => f.black(g, C.cream)); for (const a of way) at(g, 0, 0, a, () => M.gap(f.out.p[0], 0));
      for (const a of way) at(g, 0, 0, a, () => { g.save(); g.globalAlpha = 0.72; g.fillStyle = M.old ? '#8fa0e6' : '#e6ecff'; g.fill(f.out.p[0]); g.restore(); f.within(g, () => { g.fillStyle = M.white; g.fillRect(-46, -w + 2.4, 58, 4.6); g.fillRect(19, -w + 2.4, 10, 4.6); g.fillStyle = C.blueLight; g.fillRect(-50, w - 3.4, 100, 2.6); }); edge(g, f, out); F(`-51.6,${-w} -48.6,0 -51.6,${w} -54.6,0`, [1.4, 2.2]).draw(g, M.white, out); });
    }, on(g, M) { M.gap(blot('-26,40! -13,33! -18,27! -31,33!', { rough: 0.2 }).p[0], 0); line(g, '-5,21,1.4 -12,13,3.6 -14,20,3.6 -22,12,4 -24,20,3.4 -35,15,1.4', N); line(g, '-14,20,3 -17,29,1', N); } },
    lastword: { x(g, M) { M.pull(['-33,-34,10 -27,-27,17.5 -8,-7,12.5 13,14,15 31,33,10.5 38,40,1.5', '4,-2,13 -17,20,16 -33,35,10.5 -42,44,1.5']); },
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
  const nameOf = (o, px) => (o.sign || o.cover || '') + (o.col || '') + (o.flat || '') + o.who + (o.kind || '') + (o.n === undefined ? '' : o.n) + (o.as || '') + (o.part || '') + '.' + o.v + '.' + (o.old ? 'o' : '') + (o.pale ? 'p' : '') + (o.flip ? 'f' : '') + (o.soak ? 'w' : '') + (o.bare ? 'b' : '') + (o.deep || 0) + '@' + px;
  /* in one color: what is dark on it takes that color, what is light lets the ground through */
  function fade(cv, col) { const g = cv.getContext('2d'), im = Ink.peek(g, 0, 0, cv.width, cv.height); if (!im) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, cv.width, cv.height); g.restore(); return; } const d = im.data, c = Ink.code(col); for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; d[i + 3] *= clamp((0.8 - (d[i] * 3 + d[i + 1] * 6 + d[i + 2]) / 2550) / 0.58); d[i] = c & 255; d[i + 1] = c >> 8 & 255; d[i + 2] = c >> 16 & 255; } g.putImageData(im, 0, 0); }
  /* A white rim round whatever is there, and behind it: on wet paper and on the yellow nothing dark may touch the ground. It is the shape itself, laid down all round, in cream */
  function halo(g, r) {
    const cv = g.canvas, a = canvas(cv.width, cv.height), q = a.getContext('2d'); for (let i = 0; i < 16; i++) q.drawImage(cv, Math.cos(i / 16 * TAU) * r, Math.sin(i / 16 * TAU) * r); q.globalCompositeOperation = 'source-in'; q.fillStyle = C.cream; q.fillRect(0, 0, a.width, a.height);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.drawImage(a, 0, 0); q.fillStyle = C.ink; q.fillRect(0, 0, a.width, a.height); g.globalAlpha = 0.6; g.drawImage(a, r * 0.3, r * 0.42); g.restore(); Ink.drop(a);      // and a thin shadow: on white paper a white rim is none without it
  }
  function compose(g, M, o) { const K = KIND[o.kind] || PIECE[o.kind] || {}; if (o.part !== 'on') { if (K.under) K.under(g, M); if (K.x) K.x(g, M); else M.x(); } if (o.part !== 'body' && K.on) K.on(g, M); }
  function paint(o, px) {
    const n = Math.ceil(BOX * px / 100), cv = canvas(n, n), g = cv.getContext('2d'), keep = Ink.boil; Ink.boil = 0; Ink.seed(3000 + o.v * 40 + (o.kind ? 7 : 0)); g.scale(px / 100, px / 100); g.translate(BOX / 2, BOX / 2);
    if (o.sign) { if (SIGN[o.sign]) SIGN[o.sign](g, o.col); } else if (o.cover) (COVER[o.cover] || COVER.any)(g); else if (o.who === 'S') stain(g, o.v); else if (o.who === 'O') (OKIND[o.kind] ? otherO : plainO)(g, o);
    else { const M = kit(g, o); try { compose(g, M, o); } catch (e) { console.error('BT.Marks ' + o.kind, e); } if (o.soak) halo(g, px * 0.046); }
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
  const lay = (g, q, full) => { const k = full / q.n; g.drawImage(q.cv, q.x * k - full / 2, q.y * k - full / 2, q.cv.width * k, q.cv.height * k); };
  function show(g, o, size, k) {
    if (k <= 0) return; const px = o.px || step(size * scaleOf(g)); if (k === undefined || k >= 1) { lay(g, picture(o, px), size * BOX / 100); return; } const mine = o.who === 'X' && o.kind; if (mine && late(mine)) o.part = 'body';
    /* as far as it has been written: the same picture, seen through strokes that are a little wider than its own */
    const pic = picture(o, px), own = mine && WAY[mine], fat = o.old ? 1.3 : FAT[Math.min(3, o.deep || 0)], list = own ? own.flatMap(([id, strs, f]) => pulls(id, strs, f * fat * 1.3, 1)) : strokes(o.who, o.v, o.who === 'O' ? 1 : fat * 1.12), s = size / 100; g.save(); g.scale(s, s); g.beginPath(); list.forEach((q, i) => { const e = clamp(k * list.length - i); if (e > 0) trace(g, q, e); }); g.clip(); lay(g, pic, BOX); g.restore();
  }
  /* a die, from one to six */
  const once = (() => { let bits = null; return () => (bits = bits || { die: [blot('-23,-23! 23,-23! 30,-15! 30,30! -15,30! -23,23!', { rough: 0.2 }), F('-22,-18 -18,-22 18,-22 22,-18 22,18 18,22 -18,22 -22,18', [1.6, 3])] }); })();
  const PIPS = { 1: [[0, 0]], 2: [[-11, -11], [11, 11]], 3: [[-12, -12], [0, 0], [12, 12]], 4: [[-11, -11], [11, -11], [-11, 11], [11, 11]], 5: [[-12, -12], [12, -12], [0, 0], [-12, 12], [12, 12]], 6: [[-11, -13], [11, -13], [-11, 0], [11, 0], [-11, 13], [11, 13]] };
  function die(g, n, white) { const [a, b] = once().die; a.fill(g, N); b.draw(g, white, N); for (const [x, y] of PIPS[n]) dot(g, x, y, n === 1 ? 7 : 5, N); }
  const curve = (g, P, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  /* does something lie on its strokes? It arrives after them */
  const late = (k) => !!(KIND[k] && KIND[k].on) && k !== 'glass';
  /* a kind of its own has one picture for every hand. n: its number, if it shows one (pips, ticks, rings) */
  function whole(kind, s = {}) { const K = kind && kind !== 'x' ? KIND[kind] : null; return { who: 'X', kind: K ? kind : null, v: K ? 0 : (s.v || 0) % VX, n: K && K.n ? K.n(s) : undefined, as: K && s.as ? s.as : undefined, deep: s.deep, old: s.old, px: s.px, soak: s.soak > 1, bare: s.bare }; }
  KIND.glue = KIND.sticky;
  const Marks = (BT.Marks = { KIND, OKIND, C, BOX, FAT, hand, strokes, trace, scaleOf, step,
    draw(g, kind, size, s = {}) { show(g, whole(kind, s), size, s.k); }, flat(g, kind, size, col, s = {}) { show(g, Object.assign(whole(kind, s), { flat: col, bare: true }), size, 1); },
    o(g, size, s = {}) { show(g, { who: 'O', kind: OKIND[s.kind] ? s.kind : null, v: (s.v || 0) % VO, pale: s.pale, flip: s.flip, px: s.px }, size, s.k); },
    /* a sign in one color, and what lies on a square that is shut (why: the name of what it is) */
    sign(g, name, size, col) { show(g, { who: '!', sign: name, col, v: 0 }, size, 1); }, cover(g, why, size) { show(g, { who: '#', cover: COVER[why] ? why : 'any', v: 0 }, size, 1); }, SIGN, COVER,
    stain(g, size, s = {}) { show(g, { who: 'S', v: (s.v || 0) % VX, px: s.px }, size, 1); },
    frog, halo,
    sweep: () => SHELF.sweep(), get held() { return SHELF.held; },
  });
  Marks.VX = VX; Marks.VO = VO;
})(window.BT = window.BT || {});

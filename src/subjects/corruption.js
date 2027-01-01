/* TIC TAC GO, subject "corruption": THE CORRUPTION, what is at the bottom of the school.

   Everything that ran out of somebody you have beaten went down the hole in the page (Cine.bossDown). It has all landed here. So this is that very stuff: ink-black, a wet edge of colour round it,
   long round drips, pale strokes where it shines, and round eyes with a ring. There is only more of it, and it has kept what it got. The basement has no colour left: whatever has colour here was stolen.

   The parts, in order:
     STUFF    a mass of it, a limb of it, a drip, an eye
     HAND     the one on the edge of the page, and the fist with the red pencil
     ROOM     no colour in it, but what comes down the pipes
     LOOT     one thing of everybody who can be the last of a period. It wears what it has got TODAY: s.loot, a list of ids as run.beaten has them (or BT.Scenes.corruption.loot)
     MOUTH    lips, teeth, a throat, and the principal's tie, which is its tongue. The tie begins in the throat, under and behind the teeth, and never touches the upper ones: there is black between them
     POSES    numbers only
     BOSS     the heap, its face, and the tentacle that holds a frame ready for you. The tentacle is no hand: it has suckers
     SPIT     telegraph and attack
   Three rounds: you are a picture in its hand; it has swallowed you; it has swallowed the room (LATER ROUNDS).
   Hero space as everywhere: 0,0 is the middle of the desk's far edge. */
(function (BT) {
  'use strict';
  const I = BT.Ink, Stage = BT.Stage, F = BT.Figure, { TAU, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, sample, blot, merge } = I.knife, { at, dot, line, tube, lay, corner, track } = F;
  const C = { ink: '#0b0813', deep: '#5a2fd0', hot: '#ff3d86', accent: '#16c3b0', pale: '#f7f0e2' };       // the five of its row
  const HOARD = { teal: '#16c3b0', pink: '#ff3d86', orange: '#ff8420', lime: '#a4e01f', violet: '#6b3df0', blue: '#2a53e6' }, T = HOARD;      // and what it has taken: one flat colour from each of them
  const RED = '#e5301f', BRASS = '#d08c28', WALL = '#c9bcd8', LIT = '#f3ecdf', { sin, cos, PI, max, min, abs } = Math;      // brass and not gold: yellow is GO! and nothing else
  const TODAY = ['geography', 'chemistry', 'myth', 'math', 'principal'], still = (s) => s.calm || Stage.calm;
  let L = null;

  // ================================================================ the stuff itself
  /* control points [x, y, how much it sways (1), corner] -> a closed contour that is never quite still. slow: how fast */
  const live = (q, t, amp = 3, seed = 0, step = 6) => sample(q.map((p, i) => { const a = (p[2] === undefined ? 1 : p[2]) * amp; return { x: p[0] + a * sin(t * 0.9 + i * 1.7 + seed), y: p[1] + a * sin(t * 1.13 + i * 2.3 + seed * 1.7), c: !!p[3] }; }), true, step);
  const trace = (g, s) => { g.beginPath(); for (const p of s) g.lineTo(p[0], p[1]); g.closePath(); };
  /* the wet edge. seams: [from, to, width, colour], places round the contour 0..1 (from may be negative). They lie on the contour like oil, fat in the middle and out to a point */
  function edge(g, s, seams) {
    const n = s.length; for (const [a, b, w, col] of seams) { const m = max(5, Math.round((b - a) * n / 3)), q = []; for (let i = 0; i <= m; i++) { const u = i / m, p = s[((Math.round(lerp(a, b, u) * n) % n) + n) % n]; q.push([p[0], p[1], max(0.6, w * Math.pow(sin(PI * clamp(u, 0.01, 0.99)), 0.45))]); } line(g, q, col); }
  }
  /* a mass of it: ink outside, the wet edge, and black. o: out how thick the ink is, fill */
  function goo(g, s, seams, o = {}) {
    trace(g, s); g.lineJoin = 'round'; g.lineWidth = (o.out === undefined ? 9 : o.out) * 2; g.strokeStyle = C.ink; g.stroke(); if (seams) edge(g, s, seams); trace(g, s); g.fillStyle = o.fill || C.ink; g.fill();
  }
  /* a limb of it: the same three layers round a tube. root: over this length its edge begins, so that it comes out of the mass behind it without a seam */
  function limb(g, q, col, o = {}) { const k = o.rim || 5, e = k + (o.out || 6), c = (w, ink) => ({ w: [w, w], ink, blunt: 1.1, step: 5, root: o.root || 34 }); tube(g, q, C.ink, c(e, C.ink)); tube(g, q, C.ink, c(k, col)); }
  /* one drip: hangs from y, w wide where it lets go, a drop at the end */
  function drip(g, x, y, len, w, col, o = {}) {
    if (len < 2) return; const p = (k) => { const r = w * 0.5 + k, n = w * 0.3 + k, e = y + len, top = w * (o.top || 0.95); g.beginPath(); g.moveTo(x - top - k, y); g.bezierCurveTo(x - n, y + w * 0.2, x - n, y + len * 0.4, x - n, e - r * 1.5); g.bezierCurveTo(x - n, e - r, x - r, e - r * 0.7, x - r, e); g.arc(x, e, r, PI, 0, true); g.bezierCurveTo(x + r, e - r * 0.7, x + n, e - r, x + n, e - r * 1.5); g.bezierCurveTo(x + n, y + len * 0.4, x + n, y + w * 0.2, x + top + k, y); g.closePath(); };
    if (o.ink) { p(o.ink); g.fillStyle = o.edge || C.ink; g.fill(); } if (o.rim) { p(o.rim); g.fillStyle = o.rimmed; g.fill(); } p(0); g.fillStyle = col; g.fill();
    if (o.shine !== 0) line(g, [[x - w * 0.16, y + len * 0.45, 0.8], [x - w * 0.24, y + len * 0.8, max(3, w * 0.2)], [x - w * 0.18, y + len + w * 0.12, 0.8]], o.shine || C.pale);
  }
  const shine = (g, x, y, h, w = 6, lean = 0, col = C.pale) => line(g, [[x, y, 1], [x - 4 + lean * 0.5, y + h * 0.5, w], [x + lean, y + h, 1]], col);
  /* an eye as the lump has them: ink, a ring of colour, white, and it looks. o: ring, lid 0..1, pupil */
  function eye(g, x, y, r, look, o = {}) {
    const open = 1 - (o.lid || 0); dot(g, x, y, r + 9, max(5, (r + 9) * open), C.ink); dot(g, x, y, r + 5, max(2, (r + 5) * open), o.ring || C.accent); dot(g, x, y, r, max(1, r * open), C.pale); if (open < 0.3) return;
    const p = r * (o.pupil || 0.42); g.save(); g.beginPath(); g.ellipse(x, y, r, r * open, 0, 0, TAU); g.clip(); dot(g, x + look.x * (r - p) * 0.9, y + look.y * (r - p) * 0.9, p, p * 1.06, C.ink); dot(g, x + look.x * (r - p) * 0.9 - p * 0.36, y + look.y * (r - p) * 0.9 - p * 0.42, p * 0.26, p * 0.26, C.pale); g.restore();
  }

  // ================================================================ a hand of it, on the edge of the page
  const beside = (dx, dy, out, down = 0) => { const v = Stage.view, q = corner(dx, dy); if (v.side) { q.x = (v.rest - v.cx) / v.s + out; q.y += down - (v.hero[2] < 280 * v.z ? 9 : 0); } return q; };
  /* all the parts as one mass: first the ink round all of them, then the wet edge of all, then the black. So there is a line only where the whole hand ends.
     fingers: [knuckle x, y, on the edge x, y, last joint x, y, tip x, y, width, width of the tip, colour]. arm: points of a tube, or several. up(i): 0..1 how far finger i is raised */
  function clump(g, x, y, k, lift, arms, fingers, up, o = {}) {
    const u = smooth(0, 1, lift || 0); if (u > 0.985) return; const V = Stage.view;
    at(g, x - u * (V.side ? max(190, x - V.l + 110) : 190), y - u * 250 - sin(u * PI) * 26, -0.5 * u, k, () => {
      const parts = arms.map((q) => [q.p, q.c]).concat(fingers.map((f, i) => { const b = sin(clamp(max(up(i), u * 2 - (3 - i) * 0.16)) * PI / 2), z = (i - 1.5) * b; return [[[f[0], f[1], f[8]], [f[2], f[3] - 8 * b, f[8] * 1.02], [f[4] + z * 3, f[5] - 24 * b, f[8] * 0.8], [f[6] + z * 8, f[7] - 38 * b, f[9]]], f[10]]; }));
      const c = { w: [0, 0], blunt: 1.12, step: 6, round: 1 }, all = (d, col) => parts.forEach(([q, own]) => tube(g, q.map((p) => [p[0], p[1], p[2] + d]), col || own, c)); all(26, C.ink); all(12); if (o.between) o.between(g, parts); all(0, C.ink);
      if (o.over) o.over(g, parts);
    });
  }
  const rolling = (t, s, every = 0.4) => (i) => { const u = ((t * every) % 1) * 5.6 - (3 - i) * 0.42; return s.mood === 'idle' && u > 0 && u < 1 ? sin(u * PI) : 0; };

  /* a fist round the red pencil: palm, pencil, and four fingers across it. The thumb is behind all that. k: how large */
  function penHand(g, t, x, y, a, k, up) {      // up: straight out of the page's edge, where there is no black to come from
    const palm = [[[70, 92, 60], [44, 52, 56], [28, 6, 70]], T.violet], fingers = [-25, -7, 11, 27].map((Y, i) => [[[34, Y + 2, 21], [6, Y, 22], [-17 + abs(i - 1) * 2, Y + 1, 18]], [T.teal, T.pink, T.orange, T.lime][i]]), c = { w: [0, 0], blunt: 1.1, step: 6, round: 1 }, all = (list, d, col) => list.forEach(([q, own]) => tube(g, q.map((p) => [p[0], p[1], p[2] + d]), col || own, c));
    limb(g, up ? [[x + 78 * k, 190, 82], [x + 74 * k, 70, 72], [x + 66 * k, lerp(20, y + 80 * k, 0.5), 60], [x + 48 * k, y + 60 * k, 50 * k]] : [[262, 90, 96], [250, 30, 74], [lerp(250, x + 60 * k, 0.6), lerp(20, y + 80 * k, 0.5), 60], [x + 48 * k, y + 60 * k, 50 * k]], T.violet, { rim: 5, out: 6 });
    at(g, x, y, a, k, () => {
      all([palm], 24, C.ink); all([palm], 10); all([palm], 0, C.ink);
      const p = (d) => { g.beginPath(); for (const q of [[-9 - d, 74 + d], [-9 - d, -66], [0, -96 - d * 2], [9 + d, -66], [9 + d, 74 + d]]) g.lineTo(q[0], q[1]); g.closePath(); }; p(6); g.fillStyle = C.ink; g.fill(); p(0); g.fillStyle = C.pale; g.fill(); g.fillStyle = RED; g.fillRect(-9, -64, 18, 138); g.beginPath(); for (const q of [[-3.4, -85], [0, -96], [3.4, -85]]) g.lineTo(q[0], q[1]); g.fill(); g.fillStyle = C.ink; g.fillRect(2, -62, 4, 136); line(g, [[-5, -60, 1], [-5, -46, 4], [-5, -34, 1]], C.pale);
      all(fingers, 20, C.ink); all(fingers, 8); all(fingers, 0, C.ink); all([[[[36, -14, 40], [40, 8, 44], [42, 30, 40]]]], 0, C.ink);      // the back of the hand: that is where they come from
       [[-16, T.pink], [2, T.orange], [19, T.lime]].forEach(([Y, col]) => line(g, [[-14, Y, 5], [10, Y - 0.6, 5], [36, Y + 2, 1]], col)); for (let i = 0; i < 3; i++) line(g, [[-15 + i, -29 + i * 18, 1], [-8 + i, -32 + i * 18, 5], [2, -31 + i * 18, 1]], C.pale);
    });
  }

  // ================================================================ the room: no colour left in it
  /* One bulb, and it hangs right above it: whatever is black down here is seen because there is light behind it. Outside of that is the cellar (BT.Basement), and what the school has put away in it.
     low: the second round. The bulb gives up, what stood around has been eaten as well, and it comes down the walls, from both sides */
  const DIM = { far: '#1c1628', dusk: '#443a5b', brick: '#8d80a6' }, STORE = { ink: C.ink, body: '#1c1628', rim: '#6d6184', pale: '#8d80a6', word: C.ink, glow: '#443a5b' };
  function stored(g, v) {
    const D = BT.Basement, P = (...q) => D.put(g, ...q); if (!D) return; P('portrait', -258, -262, 0.8, STORE, 1); P('tree', -286, -30, 0.84, STORE, 1); P('horse', -394, -28, 0.9, STORE, 1); P('chairs', 284, -30, 0.92, STORE, -1); P('lost', 372, -28, 0.86, STORE, -1);
  }
  function paintRoom(g, v, low) {
    I.seed(991000); const D = BT.Basement; g.fillStyle = C.ink; g.fillRect(-900, -900, 1800, 2400); if (!D) { g.fillStyle = WALL; g.fillRect(-900, -900, 1800, 868); pipe(g, -900, 900, v.t + 2); return; }
    const bricks = D.masonry(rnd(53), -560, 560, v.t - 40, -33); g.save(); g.beginPath(); g.rect(-900, -900, 1800, 868); g.clip();
    D.lit(g, low ? [[null, C.ink, '#150f20'], [D.pool(0, -200, 300, 214, 80, 90), DIM.far, C.ink], [D.pool(0, -206, 236, 174, 60, 84), DIM.dusk, DIM.far], [D.pool(0, -214, 176, 130, 46, 72), DIM.brick, DIM.dusk]]
      : [[null, C.ink, DIM.far], [D.pool(0, -180, 400, 262, 90, 90), DIM.far, C.ink], [D.pool(0, -196, 304, 220, 64, 90), DIM.dusk, DIM.far], [D.beam([-60, 56], [-286, 286], -430, -20, 52, 46), WALL, DIM.brick], [D.beam([-34, 30], [-206, 206], -430, -20, 40, 40), LIT, WALL]], bricks);
    if (!low) stored(g, v); g.restore(); line(g, [[-900, -33, 10], [0, -31, 8], [900, -33, 10]], C.ink); pipe(g, -900, 900, v.t + 2);
    if (!low) for (const [x, says] of [[-252, 'MATH'], [250, 'ART'], [-356, 'GYM']]) D.put(g, 'tag', x, v.t + 10, 0.84, Object.assign({}, STORE, { says }));
    else { const e = min(v.r, 385); for (const d of [-1, 1]) [[0.985, 330, 54, 0], [0.69, 132, 40, 1], [0.52, 62, 30, 3]].forEach(([u, l, w, i]) => { const x = d * e * u, c = [T.violet, d < 0 ? T.teal : T.orange, T.violet, d < 0 ? T.lime : T.pink, T.violet][i]; drip(g, x, v.t + 2, l * (d < 0 ? 1 : 0.86) + 18, w, C.ink, { ink: 11, rim: 5, rimmed: c, shine: 0, top: 1.1 }); line(g, [[x - w * 0.24, v.t + l * 0.5, 1], [x - w * 0.28, v.t + l * 0.84, 4], [x - w * 0.2, v.t + l + 16, 1]], C.pale); }); g.fillStyle = C.ink; g.fillRect(-900, v.t - 300, 1800, 312); }
  }
  function buildRoom() { L.room = Stage.layer((g) => paintRoom(g, Stage.view, 0), 0.5); L.dim = Stage.crisp((g) => paintRoom(g, Stage.view, 1)); }
  /* the pipes under the ceiling. They come from every classroom there is */
  function pipe(g, x0, x1, y) {
    g.fillStyle = C.ink; g.fillRect(x0, y - 500, x1 - x0, 512); for (const x of [-344, -152, 150, 330]) { g.fillRect(x - 13, y - 2, 26, 30); }
    line(g, [[x0, y + 3, 5], [x1, y + 3, 5]], DIM.brick);
  }
  /* what still comes down: [x, width, colour]. Whoever was beaten today is in it */
  function falls(g, t, list, all) {
    const y0 = Stage.view.t + 12; for (const [x, w, col, seed] of list) { if (!all && (x - w * 0.6 - 9 < Stage.view.l || x + w * 0.6 + 9 > Stage.view.r)) continue;      // all of it or nothing: a strip of its rim at the edge of the window looked like a crack
     
      const n = 16, e = (d, k) => { const q = []; for (let i = 0; i <= n; i++) { const y = lerp(y0, -20, i / n); q.push([x + d * (w * 0.5 + k) * (1 + 0.14 * sin(y * 0.05 - t * 5 + seed + d) + 0.1 * sin(y * 0.021 - t * 3.1 + seed * 2)), y]); } return q; };
      for (const [k, c] of [[7, C.ink], [0, col]]) { const a = e(-1, k), b = e(1, k).reverse(); g.beginPath(); for (const p of a.concat(b)) g.lineTo(p[0], p[1]); g.closePath(); g.fillStyle = c; g.fill(); }
      for (let i = 0; i < 3; i++) { const u = ((t * 0.62 + i / 3 + seed * 0.37) % 1), y = lerp(y0 + 2, 10, u); shine(g, x - w * 0.12 + (i - 1) * w * 0.12, y, 46 * min(1, u * 7), w * 0.16); }
    }
  }
  function world(g, t, s) {
    const v = Stage.view, e = s.enraged || 0, k = smooth(0.03, 0.42, e); if (L.dim.dirty && (e > 0 || s.hp < 0.76)) L.dim.paint();      // painted in a quiet moment, before anybody needs it
    if (e > 0.98 && s.mood !== 'roar') { g.fillStyle = C.ink; g.fillRect(-900, v.t - 80, 1800, v.b - v.t + 160); return; }      // it has swallowed the room
    if (k < 1) lay(g, L.room); if (k > 0) { g.save(); if (k < 1) { g.beginPath(); g.rect(-900, v.t - 80, 1800, lerp(0, 120 - v.t, k)); g.clip(); } lay(g, L.dim); g.restore(); }
    if (BT.Basement && !still(s)) { const q = k < 0.5 ? [[-352, -214, 0]] : [[-v.r * 0.84, -238, 0], [v.r * 0.87, -262, 2], [-v.r * 0.62, -128, 1], [v.r * 0.64, -96, 3]]; for (const [x, y, n] of q) BT.Basement.watch(g, t, x, y, k < 0.5 ? DIM.brick : C.pale, C.ink, n, 0.9); }
    falls(g, t, runs(s).map(([x, w, c, n]) => [x, w * (1 + 0.45 * k), c, n]));
  }
  const runs = (s) => { const own = hoard(s).filter((id) => LOOT[id]).map((id) => T[LOOT[id].col]); return [[-322, 34, own[0] || T.lime, 1], [322, 30, own[1] || T.pink, 2]]; };

  // ================================================================ LOOT
  const inked = (g, fill, w, path) => { path(); g.lineJoin = 'round'; g.lineWidth = w * 2; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = fill; g.fill(); };
  /* the world, off somebody's shoulders */
  function globe(g) {
    dot(g, 0, 0, 68, 68, C.ink); dot(g, 0, 0, 60, 60, T.teal); g.save(); g.beginPath(); g.arc(0, 0, 60, 0, TAU); g.clip();
    const land = merge(blot('-44,-46! -18,-54 2,-40 -6,-22 -24,-14 -22,6 -36,16! -52,-6', { step: 3 }), blot('6,-10! 26,-22 44,-14 40,8 24,12 22,34 8,44! 0,22 -8,8', { step: 3 }), blot('-30,34! -14,28 -6,44 -22,54', { step: 3 }));
    land.fill(g, T.lime); g.fillStyle = C.ink; g.beginPath(); g.arc(0, 0, 62, -0.7, 2.2); g.quadraticCurveTo(34, 34, 47, -40); g.closePath(); g.fill(); g.restore(); line(g, [[-46, -8, 1], [-38, -32, 8], [-18, -47, 1]], C.pale); line(g, [[50, -22, 1], [55, 4, 4.5], [44, 34, 5], [14, 53, 1]], T.teal);      // a rim of light on the dark side: in front of black it was half a world
  }
  /* round flask, and it is still boiling. a: how it leans */
  function flask(g, t, a) {
    const p = (k) => () => { g.beginPath(); g.moveTo(-15 - k, -112 - k); g.lineTo(15 + k, -112 - k); g.lineTo(15 + k, -48); g.arc(0, 0, 52 + k, -1.25, PI + 1.25); g.lineTo(-15 - k, -48); g.closePath(); };
    inked(g, C.pale, 8, p(0)); p(-8)(); g.fillStyle = C.ink; g.fill(); g.save(); p(-8)(); g.clip(); at(g, 0, 0, -a, 1, () => { g.fillStyle = T.lime; g.beginPath(); g.moveTo(-70, 80); for (let i = 0; i <= 10; i++) g.lineTo(-70 + i * 14, -12 + 4 * sin(t * 3 + i * 1.3)); g.lineTo(70, 80); g.fill(); for (let i = 0; i < 4; i++) { const u = (t * 0.45 + i * 0.27) % 1; dot(g, -24 + i * 15, 40 - u * 52, 3 + i % 3 * 2, 3 + i % 3 * 2, i % 2 ? C.pale : C.ink); } }); g.restore();
    inked(g, C.pale, 6, () => { g.beginPath(); g.rect(-22, -124, 44, 15); }); line(g, [[-37, 8, 1], [-34, -18, 8], [-18, -36, 1]], C.pale);
  }
  /* a god's leaves, and they have begun to run. It suits it, it thinks */
  function laurel(g) {
    const leaf = (x, y, a, k) => at(g, x, y, a, k, () => { for (const [d, c] of [[5, C.ink], [0, BRASS]]) { g.beginPath(); g.moveTo(-6 - d * 0.6, 0); g.quadraticCurveTo(12, -13 - d * 1.3, 38 + d * 1.7, 0); g.quadraticCurveTo(12, 13 + d * 1.3, -6 - d * 0.6, 0); g.fillStyle = c; g.fill(); } line(g, [[2, 0, 1], [14, 0, 3.4], [27, 0, 1]], C.ink); });
    for (const [x, y, h] of [[-52, 26, 30], [30, 26, 22], [88, 6, 34]]) drip(g, x, y, h, 9, BRASS, { shine: 0 });
    for (const d of [-1, 1]) for (let i = 5; i >= 0; i--) { const u = i / 5, a = u * 1.15, x = d * (14 + 100 * sin(a)), y = 26 - 62 * (1 - cos(a)) - 6 * u; leaf(x, y - 5, d < 0 ? PI + 0.62 + a * 0.45 : -0.62 - a * 0.45, 1); leaf(x, y + 5, d < 0 ? PI - 0.5 + a * 0.75 : 0.5 - a * 0.75, 0.92); }
    dot(g, 0, 26, 12, 12, C.ink); dot(g, 0, 26, 7, 7, RED);
  }
  function apple(g) {
    inked(g, RED, 7, () => { g.beginPath(); g.moveTo(0, -26); g.bezierCurveTo(14, -40, 42, -34, 41, -6); g.bezierCurveTo(41, 24, 20, 42, 0, 35); g.bezierCurveTo(-20, 42, -41, 24, -41, -6); g.bezierCurveTo(-42, -34, -14, -40, 0, -26); }); g.fillStyle = C.ink; g.beginPath(); g.moveTo(26, -36); g.bezierCurveTo(50, -20, 48, 26, 14, 40); g.bezierCurveTo(30, 18, 34, -8, 26, -36); g.fill();
    line(g, [[0, -24, 5], [3, -38, 6], [12, -50, 5]], C.ink); at(g, 12, -44, -0.4, 1, () => { for (const [d, c] of [[4, C.ink], [0, T.lime]]) { g.beginPath(); g.moveTo(-d, d * 0.5); g.quadraticCurveTo(14, -16 - d, 32 + d, 0); g.quadraticCurveTo(14, 10 + d, -d, d * 0.5); g.fillStyle = c; g.fill(); } }); line(g, [[-29, 4, 1], [-28, -14, 7], [-17, -25, 1]], C.pale);
  }
  /* they throw them on the stage when somebody was good. A mask would be one more face */
  function rose(g) {
    line(g, [[4, 6, 17], [10, 34, 17], [2, 62, 15]], C.ink); line(g, [[4, 6, 8], [10, 34, 8], [2, 60, 6]], T.lime); at(g, 9, 34, 0.35, 1, () => { for (const [d, c] of [[5, C.ink], [0, T.lime]]) { g.beginPath(); g.moveTo(-d, 0); g.quadraticCurveTo(16, -18 - d, 38 + d * 1.4, -4); g.quadraticCurveTo(18, 14 + d, -d, 0); g.fillStyle = c; g.fill(); } line(g, [[6, -1, 1], [18, -4, 3.4], [28, -4, 1]], C.ink); });
    inked(g, T.pink, 7, () => { g.beginPath(); g.moveTo(-36, -30); g.quadraticCurveTo(-30, -52, -8, -48); g.quadraticCurveTo(8, -62, 24, -46); g.quadraticCurveTo(44, -40, 36, -16); g.quadraticCurveTo(34, 12, 2, 14); g.quadraticCurveTo(-36, 12, -36, -30); });
    g.fillStyle = C.ink; g.beginPath(); g.moveTo(36, -34); g.quadraticCurveTo(44, 6, 2, 14); g.quadraticCurveTo(26, -2, 24, -28); g.closePath(); g.fill(); for (const q of [[[-30, -28, 1], [-10, -8, 6], [16, -12, 5], [27, -34, 1]], [[-14, -40, 1], [-16, -26, 5], [2, -20, 6], [14, -32, 5], [4, -43, 4], [-4, -34, 1]]]) line(g, q, C.ink); line(g, [[-28, -12, 1], [-22, 0, 5], [-10, 6, 1]], C.pale);
  }
  /* what lies in a drawer already (BT.Things), only that no yellow gets down here */
  const thing = (id) => (g) => { const K = BT.Cut && BT.Cut.C; if (!K || !BT.Things[id]) return; const was = [K.yellow, K.ink]; K.yellow = BRASS; K.ink = C.ink; try { BT.Things[id](g, K, 0); } finally { [K.yellow, K.ink] = was; } };
  /* at: the places it likes, the best one first. col: the colour that runs out of it. k: how large, a: how it leans, box: for its picture. live: it moves by itself */
  const DRAWER = [-58, -58, 58, 58], LOOT = {
    geography: { at: ['left', 'right'], col: 'teal', draw: globe, box: [-70, -70, 70, 70], k: 1, a: -0.35 },
    chemistry: { at: ['right', 'left'], col: 'lime', live: flask, k: 1, a: 0.36 },
    myth: { at: ['crown'], spare: 'thunder', col: 'orange', draw: laurel, box: [-156, -84, 156, 76], k: 1.06, a: -0.1 },
    thunder: { at: ['right', 'left', 'cheek'], col: 'orange', draw: thing('stolenThunder'), box: DRAWER, k: 1.5, a: 0.24 },      // when somebody else's hat is up there already
    physics: { at: ['cheek', 'left', 'right'], col: 'pink', draw: apple, box: [-52, -62, 62, 52], k: 1.36, a: -0.3 },
    math: { at: ['wrist'], col: 'orange' },
    history: { at: ['crown', 'left'], col: 'blue', draw: thing('bicorneHat'), box: DRAWER, k: 1.75, a: 0.02 },
    biology: { at: ['right', 'left', 'cheek'], col: 'lime', draw: thing('beanstalk'), box: DRAWER, k: 1.5, a: 0.2 },
    art: { at: ['right', 'left', 'cheek'], col: 'pink', draw: thing('mastersBrush'), box: DRAWER, k: 1.6, a: 0.5 },
    music: { at: ['left', 'right', 'cheek'], col: 'orange', draw: thing('metronome'), box: DRAWER, k: 1.45, a: -0.2 },
    gym: { at: ['left', 'cheek', 'right'], col: 'orange', draw: thing('dodgeball'), box: DRAWER, k: 1.45, a: -0.2 },
    lunch: { at: ['cheek', 'right', 'left'], col: 'teal', draw: thing('mysteryMeat'), box: DRAWER, k: 1.45, a: 0.1 },
    astronomy: { at: ['right', 'left', 'cheek'], col: 'pink', draw: thing('pocketVoid'), box: DRAWER, k: 1.45, a: 0.16 },
    literature: { at: ['right', 'left', 'cheek'], col: 'blue', draw: thing('ravenQuill'), box: DRAWER, k: 1.6, a: 0.1 },
    drama: { at: ['left', 'right', 'cheek'], col: 'pink', draw: rose, box: [-50, -68, 58, 78], k: 1.25, a: -0.34 },
    computers: { at: ['cheek', 'left', 'right'], col: 'blue', draw: thing('ctrlV'), box: DRAWER, k: 1.4, a: -0.06 },
  };
  const hoard = (s) => { const l = s.loot || BT.Scenes.corruption.loot; return l && l.length ? l : TODAY; };
  /* who gets which place: whoever likes only one goes first. Four at most: the tie is the fifth */
  const PLACES = ['crown', 'left', 'right', 'cheek'], WHERE = { left: [-200, -246, 1], right: [186, -252, 1], crown: [-6, -293, 0.79], cheek: [-212, -146, 0.64], hook: [2, -283, 0.72], tip: [4, -348, 0.62] }, NONE = { n: 0, k: -1 }, BEFORE = { n: 1, k: -1 }, NONE_AT = [0, 0], FILM_S = { mood: 'idle', moodT: 9, hurt: 0, enraged: 0, talk: 0, lift: 0, beat: 0, load: 0, look: { x: 0, y: 90 } }, ROOM = { left: [-208, -178, 0.74], right: [214, -196, 0.76] };
  function deal(s) {
    const ids = hoard(s), key = ids.join(); if (L.dealt && L.dealt.key === key) return L.dealt; const out = { key, n: ids.length }, free = new Set(PLACES.concat('wrist')), list = ids.filter((id) => LOOT[id]).slice(0, 4), left = [];
    for (const id of list) { const w = LOOT[id].at[0]; if ((w === 'wrist' || w === 'crown') && free.has(w)) { out[w] = id; free.delete(w); } else left.push(id); }
    for (let id of left) { if (LOOT[id].spare) id = LOOT[id].spare; const w = LOOT[id].at.find((q) => free.has(q)) || ['left', 'right', 'cheek', 'crown'].find((q) => free.has(q)); if (w) { out[w] = id; free.delete(w); } }
    for (const w of PLACES) if (out[w] && LOOT[out[w]].draw) picture(out[w]).bake(); return (L.dealt = out);
  }
  const picture = (id) => { const q = LOOT[id]; return L.pics[id] || (L.pics[id] = F.sprite(q.draw, q.box, { still: true, zoom: q.k })); };
  /* one of them, in its place. hop: it jumps, shed: it comes loose and falls: outwards, and inwards where there is no room (tight 1) */
  function put(g, t, id, where, p, i, tilt = 0, tight = 0) {
    const q = LOOT[id], [x, y, k] = WHERE[where], w = still({}) ? 0 : p.hop * abs(sin(t * 17 + i * 2)), f = p.shed * (1 + i * 0.22), d = x < 0 ? -1 : 1, a = q.a + (id === 'chemistry' && x > 0 ? tilt : 0) + 0.04 * sin(t * 0.8 + i) + d * f * lerp(1.5, -1.5, tight) + 0.12 * w * d; at(g, x + sin(t * 1.2) * d * -1 + d * lerp(34, -20, tight) * f, y + 2 * sin(t * 1.2) - 12 * w + 330 * f * f, a, q.k * k, () => (q.live ? q.live(g, t, a) : picture(id).draw(g)));
  }
  /* a lip of goo that has crept over something: open below, where it is one with the rest */
  function creep(g, pts, t, col, seed, deep = 40) {
    const q = pts.map((p, i) => [p[0] + 2 * sin(t * 1.1 + i * 2 + seed), p[1] + 2 * sin(t * 0.9 + i * 1.6 + seed)]), s = sample(q.map((p) => ({ x: p[0], y: p[1], w: 0 })), false, 4), end = q.length - 1;
    line(g, q.map((p, i) => [p[0], p[1] - 2, i && i < end ? 22 : 12]), C.ink); line(g, q.map((p, i) => [p[0], p[1], i && i < end ? 10 : 1.5]), col); g.beginPath(); s.forEach((p) => g.lineTo(p[0], p[1])); g.lineTo(s[s.length - 1][0], s[s.length - 1][1] + deep); g.lineTo(s[0][0], s[0][1] + deep); g.closePath(); g.fillStyle = C.ink; g.fill();
  }
  /* it runs down over something in tongues. pts: the seam from top to bottom; everything on its right is under it */
  function over(g, t, pts, col, w = 11) {
    const s = sample(pts.map(([x, y], i) => ({ x: x + 1.6 * sin(t * 0.8 + i * 1.7), y: y + 2.4 * sin(t * 1.1 + i * 2.1), w: 0 })), false, 4), e = s[s.length - 1]; g.beginPath(); for (const p of s) g.lineTo(p[0], p[1]); g.lineJoin = g.lineCap = 'round'; for (const [k, c] of [[w * 2, C.ink], [w, col]]) { g.lineWidth = k; g.strokeStyle = c; g.stroke(); } g.lineTo(e[0] + 700, e[1]); g.lineTo(s[0][0] + 700, s[0][1]); g.closePath(); g.fillStyle = C.ink; g.fill();
  }
  /* what is going to hang next to the others */
  function framed(g) {
    const box = (w, h) => () => { g.beginPath(); g.rect(-w, -h, w * 2, h * 2); }; inked(g, BRASS, 8, box(50, 60)); for (const [X, Y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line(g, [[X * 52, Y * 62, 4.5], [X * 34, Y * 44, 4]], C.ink);
    box(36, 46)(); g.fillStyle = C.ink; g.fill(); box(31, 41)(); g.fillStyle = C.pale; g.fill(); line(g, [[-43, 34, 1], [-43, 0, 5], [-42, -40, 1]], C.pale);
    g.save(); box(31, 41)(); g.clip(); g.fillStyle = '#1729b4'; g.beginPath(); { const R = [[0, -39], [9, -23], [21, -25], [25, -12], [18, -11], [29, -6], [20, -1], [28, 6], [19, 8], [22, 17], [11, 16], [8, 22], [24, 28], [30, 44]]; for (const p of R) g.lineTo(p[0], p[1]); for (const p of R.slice(1).reverse()) g.lineTo(-p[0], p[1]); } g.closePath(); g.fill(); for (const d of [-1, 1]) dot(g, d * 7.5, -1, 4.6, 5.2, C.pale); line(g, [[-24, -11, 3], [0, -8.5, 3.4], [24, -11, 3]], C.pale); g.restore();
    inked(g, C.pale, 5, () => { g.beginPath(); g.rect(-28, 43, 56, 27); }); BT.Type.text(g, 'YOU', 0, 58, 25, C.ink, { align: 'center' });
  }
  /* a count's calculator. It has counted who is in there */
  function watch(g, n) {
    inked(g, BRASS, 7, () => { g.beginPath(); g.rect(-15, -74, 30, 146); }); inked(g, C.pale, 7, () => { g.beginPath(); g.rect(-32, -40, 64, 74); }); g.fillStyle = C.ink; g.fillRect(-24, -32, 48, 24); BT.Type.text(g, String(n), 0, -19, 27, T.lime, { align: 'center' }); for (let i = 0; i < 6; i++) { g.fillStyle = i === 5 ? RED : C.ink; g.fillRect(-23 + (i % 3) * 17, -2 + (i / 3 | 0) * 16, 12, 11); }
  }

  // ================================================================ MOUTH
  const THROAT = ['#2a1238', '#3d1740', '#571b45'], RAW = ['#4a0e15', '#96191a', '#c9261c'];       // how far down: the rings of the throat, and the tie on its way out of the dark
  /* [where along the lip 0..1, width, length, leaning]. The ones in the middle are short: under them hangs nothing but dark */
  const UPPER = [[0.08, 18, 26, -0.12], [0.165, 24, 40, 0.05], [0.26, 26, 30, -0.05], [0.355, 26, 40, 0.04], [0.45, 23, 25, -0.03], [0.54, 24, 21, 0.03], [0.635, 27, 34, -0.04], [0.73, 26, 42, 0.04], [0.82, 23, 30, 0.05], [0.9, 20, 34, -0.05], [0.96, 13, 18, -0.1]], LOWER = [[0.2, 20, 22, 0.24], [0.305, 24, 28, 0.12], [0.395, 20, 18, 0.04], [0.655, 21, 20, -0.08], [0.745, 24, 27, -0.2], [0.845, 18, 20, -0.4]];
  const cubic = (a, b, c, d, u) => { const v = 1 - u; return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d; };
  /* two arcs of a lip as points from left to right, and how high it is at x */
  const lip = (P) => { const q = []; for (let i = 0; i <= 12; i++) q.push([cubic(P[0], P[2], P[4], P[6], i / 12), cubic(P[1], P[3], P[5], P[7], i / 12)]); for (let i = 1; i <= 12; i++) q.push([cubic(P[6], P[8], P[10], P[12], i / 12), cubic(P[7], P[9], P[11], P[13], i / 12)]); return q; };
  const height = (q, x) => { let i = 1; while (i < q.length - 1 && q[i][0] < x) i++; const a = q[i - 1], b = q[i]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0] || 1))); };
  /* m: corners lx, ly, rx, ry, the middle of the upper lip up and of the lower one low. It gives back where the tie begins (null: none to be seen), because that is painted when all of the face is there: nothing on a face lies in front of its own tongue */
  function mouth(g, m, tie, jaw) {
    const { lx, ly, rx, ry, up } = m, low = max(up + 1.5, m.low + jaw), H = low - up, UP = [lx, ly, lx + 56, ly + 20, -36, up - 4, 0, up, 46, up + 4, rx - 40, ry + 24, rx, ry], U = lip(UP), D = lip([lx, ly, lx + 14, ly + H * 0.64, -76, low + min(4, H * 0.1), 0, low, 74, low - min(6, H * 0.1), rx, ry + H * 0.72, rx, ry].map((v, i) => lerp(UP[i] + (i % 2 && i > 1 && i < 13 ? H : 0), v, clamp((H - 8) / 50))));      // shut, the lower lip lies along the upper one
    const hole = () => { g.beginPath(); for (const p of U) g.lineTo(p[0], p[1]); for (let i = D.length - 2; i > 0; i--) g.lineTo(D[i][0], D[i][1]); g.closePath(); };
    hole(); g.lineJoin = 'round'; g.lineWidth = 24; g.strokeStyle = T.violet; g.stroke(); g.lineWidth = lerp(2.4, 7, clamp(H / 30)); g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill();
    const show = clamp((H - 14) / 60), tx = lerp(lx, rx, 0.51), ty = up + H * 0.6; if (show > 0.02) {
      g.save(); hole(); g.clip(); const wide = (rx - lx) / 306, r = (w, h, col, dy = 0) => dot(g, tx, ty + dy, w * wide, h * H, col);
      r(104, 0.35, THROAT[0], 9); r(88, 0.29, C.ink, 7); r(68, 0.235, THROAT[1], 5); r(54, 0.185, C.ink, 4); r(38, 0.14, THROAT[2], 2); r(27, 0.1, C.ink, 1);      // looking down it: ring behind ring
      g.fillStyle = T.pink; g.beginPath(); const half = (rx - lx) / 2, mid = (lx + rx) / 2; for (let i = 0; i <= 16; i++) { const x = lerp(lx, rx, i / 16), e = Math.sqrt(max(0, 1 - Math.pow((x - mid) / half, 2))); g.lineTo(x, height(D, x) - H * 0.3 * e + H * 0.07 * Math.exp(-Math.pow((x - tx) / 34, 2))); } g.lineTo(rx + 20, low + 60); g.lineTo(lx - 20, low + 60); g.closePath(); g.fill();       // the floor of it
      const tooth = (x, y, w, h, a) => at(g, x, y, a, 1, () => { g.fillStyle = C.pale; g.beginPath(); g.moveTo(-w / 2, -14); g.lineTo(w / 2, -14); g.lineTo(w * 0.46, h * 0.5); g.lineTo(w * 0.1, h); g.lineTo(-w * 0.14, h); g.lineTo(-w * 0.48, h * 0.45); g.fill(); }), big = lerp(0.35, 1, show) * min(1.12, 0.7 + H / 320);
      for (const [u, w, h, a] of LOWER) { const x = lerp(lx, rx, u); tooth(x, height(D, x) + 4, w * wide, h * big, PI + a); } for (const [u, w, h, a] of UPPER) { const x = lerp(lx, rx, u); tooth(x, height(U, x) - 3, w * wide, h * big, a); } g.restore();
    }
    return tie.out > 0.04 && show > 0.3 ? [tx, ty, low, H] : null;
  }
  /* The principal's tie. It comes out of the throat, thin and dark, lies on the floor of the mouth and over the lower teeth, bends over the lip and hangs. Whatever the jaw does, it begins under the upper teeth and goes down from there.
     tie: out 0..1 how far it looks out, len how far it hangs over the lip, sway, way: its last three points when it goes somewhere else, up 0..1: it licks upwards. Then it still begins low in the throat, but it rises in front of the upper teeth and the lip and lies on the face from outside */
  function tongue(g, tx, ty, low, H, tie) {
    const { len, sway } = tie, up = tie.up || 0, fall = low - ty, s = sample([[tx, ty + lerp(2, 9, up), lerp(5.5, 7.5, up)], [tx - 1 + 3 * up, ty + lerp(fall * 0.4, -5, up), lerp(9.5, 11.5, up)], [tx + 6 * up, ty + lerp(fall * 0.8, -H * 0.2, up), lerp(15.5, 17.5, up)], ...(tie.way || [[tx + 1 + sway * 0.12, low + len * 0.14, 21], [tx + 3 + sway * 0.5, low + len * 0.52, 26.5], [tx + 5 + sway, low + len, 32]])].map(([x, y, w]) => ({ x, y, w })), false, 4), far = [0]; for (let i = 1; i < s.length; i++) far.push(far[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
    const all = far[far.length - 1] * clamp(tie.out), on = (d) => { let i = 1; while (i < s.length - 1 && far[i] < d) i++; const a = s[i - 1], b = s[i], k = clamp((d - far[i - 1]) / (far[i] - far[i - 1] || 1)), l = far[i] - far[i - 1] || 1; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k), -(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, long = tie.point || 0, tip = min(all, on(all)[2] * lerp(0.92, 1.32, long)), E = on(all - tip), n = 26, spot = (d) => { const o = d - all + tip; return o > 0 ? [E[0] + E[4] * o, E[1] - E[3] * o, E[2], E[3], E[4]] : on(d); };      // tip: how long the point at its end is. That piece is straight, however much the rest bends: with its point round the corner it looked cut off
    const edge = (e) => { const A = [], B = []; for (let i = 0; i <= n; i++) { const d = max(0, all - tip) * i / n, q = spot(d), w = q[2] + e; A.push([q[0] + q[3] * w, q[1] + q[4] * w]); B.push([q[0] - q[3] * w, q[1] - q[4] * w]); } const q = spot(all), d = e * 1.35; A.push([q[0] + q[4] * d, q[1] - q[3] * d]); return A.concat(B.reverse()); }, path = (e) => { g.beginPath(); for (const p of edge(e)) g.lineTo(p[0], p[1]); g.closePath(); };
    if (up > 0.02) { g.save(); g.translate(4 * up, 8 * up); path(7.5); g.fillStyle = C.ink; g.fill(); g.restore(); }      // what it throws on the eyes and teeth under it
    path(6.5); g.fillStyle = C.ink; g.fill(); g.save(); path(0); g.fillStyle = RED; g.fill(); g.clip(); dot(g, tx, ty, 60, fall * 0.98, RAW[2]); dot(g, tx, ty, 40, fall * 0.7, RAW[1]); dot(g, tx, ty, 30, fall * 0.38, RAW[0]);      // out of the dark in three clean steps
    for (let d = tip * lerp(0.72, 1.16, long); d < all; ) { const w = spot(all - d)[2], h = w * 0.4, a = spot(max(0, all - d - w * 0.42)), b = spot(max(0, min(all, all - d + w * 0.42))), P = (q, k, u) => g.lineTo(q[0] + q[3] * q[2] * 1.3 * k + q[4] * u, q[1] + q[4] * q[2] * 1.3 * k - q[3] * u); g.fillStyle = C.ink; g.beginPath(); P(a, 1, -h * 0.5); P(b, -1, -h * 0.5); P(b, -1, h * 0.5); P(a, 1, h * 0.5); g.closePath(); g.fill(); d += w * 0.98; }
    g.restore(); path(0.4); g.lineJoin = 'round'; g.lineWidth = 2; g.strokeStyle = C.ink; g.stroke(); if (all > far[far.length - 1] * 0.75) { const a = spot(far[far.length - 1] * 0.5), b = spot(all - tip * 0.9); line(g, [[a[0] + a[3] * a[2] * 0.7, a[1], 1], [lerp(a[0], b[0], 0.5) + a[3] * b[2] * 0.72, lerp(a[1], b[1], 0.5), 5.5], [b[0] + b[3] * b[2] * 0.74, b[1], 1]], C.pale); }      // it is wet
  }

  // ================================================================ POSES
  /* x y turn the whole of it, swell how full it is, sag it goes down to a puddle, amp how it trembles   face [x, y, turn, size]: the face swims on the mass
     open drop slant pupil wince [left, right] the eyes and their heavy lids, cross they look at each other, lead [x, y, weight] they look somewhere else   m the mouth, tie its tongue
     frame [x, y, turn, size], front 1: before its face   pen 0..1 the second hand is there, penAt [x, y, turn]   hand the one on the page: [x, y], how far each finger is up   hop shed what it wears   full 0..1 its cheeks   run the colours run off it */
  const POSE = {
    idle: {
      x: 0, y: 0, turn: 0, swell: 1, sag: 0, amp: 4, life: 1, face: [0, 0, 0, 1], open: [1, 1], drop: [0, 0], slant: [0.3, -0.3], pupil: [0.36, 0.42], wince: [0, 0], cross: 0, lead: [0, 0, 0],
      m: { lx: -156, ly: -142, rx: 144, ry: -179, up: -149, low: -58 }, tie: { out: 1, len: 46, sway: 0 }, frame: [188, -112, 0.09, 1], front: 0, pen: 0, penAt: [196, -96, -0.1], hand: [0, 0], up: [0, 0, 0, 0], hop: 0, shed: 0, full: 0, run: 0,
    },
    /* it shows you where you are going to hang, and it cannot stop laughing */
    smug: (mt, t) => { const b = sin(t * 9); return {
      y: -5 * abs(b), life: 0, face: [0, 2, -0.05, 1.03], drop: [20, 17], slant: [0.12, -0.12], pupil: [0.4, 0.46], lead: [0.7, 0.35, 0.5], m: { lx: -168, ly: -168, rx: 160, ry: -204, up: -142, low: -54 + 7 * b }, tie: { out: 1, len: 40, sway: 15 * sin(t * 9 + 0.8) },
      frame: [184, -140 + 6 * b, 0.05 + 0.13 * sin(t * 4.5), 1.12], up: [0, 0.15, 0.3, 0.5].map((d) => 0.4 * max(0, sin(t * 9 - d * 4))), hop: 0.25,
    }; },
    /* the red pencil comes up out of it. The frame has to go down for that long: it can only think of one thing at a time */
    think: (mt, t) => ({
      x: -5, life: 0, face: [-14, 2, 0.05, 1], drop: [-6, 9], slant: [0.1, 0.06], pupil: [0.36, 0.42], lead: [0.6, -0.6, 0.9], m: { lx: -108, ly: -116, rx: 84, ry: -136, up: -112, low: -109 + 1.6 * sin(t * 3) }, tie: { out: 0, len: 20, sway: 0 },
      frame: [236, 70, 0.4, 0.95], pen: 1, penAt: [178, -112 + 5 * max(0, sin(t * 7)), -0.24 + 0.07 * sin(t * 7)], up: [0, 0, 0, 0.5 * max(0, sin(t * 5))],
    }),
    rattled: (mt, t) => ({
      y: 5, amp: 8, life: 0, face: [0, 4, 0.02, 0.98], open: [1.14, 1.2], drop: [-14, -14], slant: [-0.14, 0.14], pupil: [0.2, 0.22], m: { lx: -118, ly: -96, rx: 116, ry: -112, up: -136, low: -62 + sin(t * 27) * 1.6 }, tie: { out: 0.52, len: 40, sway: 0 },
      frame: [180, -86, -0.05 + 0.03 * sin(t * 29), 0.96], up: [0.35, 0.2, 0.3, 0.45].map((k, i) => k + 0.12 * sin(t * 23 + i * 2)), hop: 0.35,
    }),
    /* it hides behind you. You would not hit yourself */
    dread: (mt, t) => ({
      y: 12, amp: 7, life: 0, sag: 0.05, face: [0, 6, 0, 0.98], open: [1.2, 1.26], drop: [-14, -14], slant: [-0.2, 0.2], pupil: [0.15, 0.16], m: { lx: -54, ly: -96, rx: 54, ry: -100, up: -112, low: -96 }, tie: { out: 0, len: 20, sway: 0 },
      frame: [2 + sin(t * 33), -112, 0.02 * sin(t * 21), 1.2], front: 1, hand: [0, 3], up: [0, 0, 0, 0], hop: 0.2,
    }),
    hurt: (mt, t, s) => { const b = clamp(s.hurt * 1.2), w = still(s) || mt < 0.24 ? 0 : sin(t * 34), k = 1 - 0.6 * smooth(0.45, 1.1, mt); return {
      x: 5 * k + w * 2, y: 0, turn: -0.02 * k, amp: 9, life: 0, face: [-20 * k, 4 + 6 * b, -0.17 * k, 1], open: [1, 1.24], drop: [0, -12], slant: [0, 0.25], pupil: [0.2, 0.17], wince: [1, 0], lead: [0.2, -0.3, 0.8], m: { lx: -126, ly: -118, rx: 138, ry: -164, up: -166, low: -57 - 2 * (1 - k) + w * 2 }, tie: { out: 1, len: 34, sway: -34 * k + w * 5 },
      frame: [222, -94 + 8 * (1 - k), 0.5 * k, 1], up: [1, 0.75, 0.9, 0.6].map((v) => v * k), hop: k, run: 0.35 * k,
    }; },
    /* it has looked at its own nose for the first time, and it has none */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.55], [0.3, 0.42]]), w = Math.exp(-max(0, mt - 0.08) * 7) * sin(mt * 46) * (Stage.calm ? 0 : 1); return {
      x: 20 * j, y: 10 * j, turn: 0.03 * j, amp: 6, life: 0, face: [20 * j, 6 * j, 0.14 * j + 0.03 * w, 1], open: [1.15, 1.1], drop: [-12, -10], slant: [-0.1, 0.2], pupil: [0.3, 0.34], cross: smooth(0.05, 0.16, mt), m: { lx: -86, ly: -98, rx: 98, ry: -112, up: -134, low: -58 }, tie: { out: 1, len: 40, sway: 12 + 5 * w }, frame: [218, -98, 0.34 + 0.05 * w, 1], up: [0.7, 0.4, 0.5, 0.8], hop: 0.5 * abs(w), run: 0.2,
    }; },
    /* its mouth is shut, and it is full. The frame is put away for that long, and comes up again with the blow */
    windup: (mt, t, s) => { const j = still(s) ? 0 : smooth(0, 0.7, mt), w = sin(t * 38) * j; return {
      x: -4 + w * 1.4, y: 15, swell: 1.035 + 0.012 * sin(t * 6), amp: 6, life: 0, face: [0, 4, 0, 1.02], drop: [17, 15], slant: [0.42, -0.42], pupil: [0.24, 0.26], m: { lx: -96, ly: -98, rx: 98, ry: -112, up: -118 + w, low: -115 - w }, tie: { out: 0, len: 20, sway: 0 }, frame: [236, 90, 0.44, 1], hand: [0, 5], full: 1, hop: 0.12 * j,
    }; },
    attack: (mt) => ({
      y: track(mt, [[0, 15], [0.22, 27], [0.3, 4, 1], [1, 0]]), swell: track(mt, [[0, 1.035], [0.22, 1.055], [0.3, 0.95, 1], [1, 1]]), amp: 7, life: 0, face: [0, track(mt, [[0, 4], [0.22, -12], [0.3, 6, 1], [1, 0]]), 0, track(mt, [[0, 1.02], [0.22, 0.98], [0.3, 1.08, 1], [1, 1]])], drop: track(mt, [[0, [17, 15]], [0.22, [22, 20]], [0.3, [-8, -8], 1], [1, [0, 0]]]), slant: [0.42, -0.42], pupil: [0.24, 0.26],
      m: { lx: track(mt, [[0, -96], [0.22, -84], [0.3, -138, 1], [1, -156]]), ly: track(mt, [[0, -98], [0.22, -92], [0.3, -128, 1], [1, -142]]), rx: track(mt, [[0, 98], [0.22, 84], [0.3, 138, 1], [1, 150]]), ry: track(mt, [[0, -112], [0.22, -104], [0.3, -146, 1], [1, -180]]), up: track(mt, [[0, -118], [0.22, -112], [0.3, -168, 1], [1, -149]]), low: track(mt, [[0, -115], [0.22, -109], [0.3, -58, 1], [0.72, -57], [1, -57]]) },
      tie: { out: track(mt, [[0.24, 0], [0.32, 1, 1]]), len: track(mt, [[0.3, 32], [1, 46]]), sway: mt > 0.3 ? 16 * sin(mt * 24) * (1 - smooth(0.4, 1, mt)) : 0 }, frame: track(mt, [[0, [236, 90, 0.44, 1]], [0.24, [236, 90, 0.44, 1]], [0.44, [214, -122, 0.4, 1.04], 1], [1, [188, -112, 0.09, 1]]]), hand: [0, 5], full: track(mt, [[0, 1], [0.22, 1.35], [0.3, 0, 1]]), hop: track(mt, [[0.26, 0.1], [0.3, 1, 1], [0.8, 0]]),
    }),
    roar: (mt, t) => ({
      y: 8 + 2 * sin(t * 27), swell: 1, amp: 9, life: 0, face: [0, 2, 0.02 * sin(t * 5), 1.08], open: [1.1, 1.14], drop: [-10, -10], slant: [0.4, -0.4], pupil: [0.2, 0.2], m: { lx: -152, ly: -150, rx: 148, ry: -184, up: -168, low: -56 + 4 * sin(t * 23) }, tie: { out: 1, len: 27, sway: 22 * sin(t * 15) },
      frame: [214, -168, 0.3 + 0.08 * sin(t * 19), 1.05], up: [0.5, 0.5, 0.5, 0.5].map((v, i) => v + 0.3 * sin(t * 15 + i)), hop: 0.5, run: 0.2,
    }),
    /* it has eaten too much today. Everything in it wants out, and what holds it together runs off */
    dying: (mt, t) => ({
      x: track(mt, [[0, -14], [0.4, 0], [2, 0]]), sag: track(mt, [[0, 0], [0.55, 0.1], [1.3, 0.34], [2.8, 0.94]]), amp: 6, life: 0, face: [track(mt, [[0, -14], [0.5, 0], [2, -16]]), track(mt, [[0, 0], [1.4, 20]]), track(mt, [[0, -0.12], [0.5, 0.04], [2, 0.2]]), 1], open: [lerp(1.2, 0, smooth(0.9, 1.9, mt)), lerp(1.2, 0.1, smooth(0.7, 2.2, mt))], drop: [track(mt, [[0, -12], [1.4, 16]]), track(mt, [[0, -12], [1.4, 4]])], slant: [-0.3, 0.3], pupil: [0.2, 0.22], lead: [0, -0.8, smooth(0.2, 0.6, mt)],
      m: { lx: -112, ly: -94, rx: 116, ry: -106, up: -138, low: track(mt, [[0, -54], [1.4, -56]]) }, tie: { out: 1, len: track(mt, [[0, 42], [1.4, 52]]), sway: 10 * sin(t * 2.4) }, frame: [track(mt, [[0, 214], [1.4, 250]]), track(mt, [[0, -90], [0.5, -110], [1.5, 40]]), track(mt, [[0, 0.3], [1.5, 1.3]]), 1], up: [0.8, 0.6, 0.7, 0.9], hop: 0.2, shed: smooth(0.8, 2.6, mt), run: smooth(0, 1.2, mt),
    }),
  };
  const SPEED = { hurt: 0.05, crossed: 0.05, dread: 0.12, attack: 0.08, rattled: 0.16, windup: 0.42, dying: 0.1, smug: 0.4, think: 0.4, roar: 0.2 };

  // ================================================================ ITS WINDOW
  /* On a small computer the page lies over the right third of it, and on a phone held upright the ceiling is low. So it makes itself as small as it has to be to be seen whole, with everything it holds. x, y: how large it is in both directions (they differ by a tenth at the most, nobody sees that),
     y2: the same with your hat on its head, dx up: where its middle goes, n 0..1: how much it draws in what sticks out at the sides, right: no picture frame goes further than that, tilt: the neck of the flask goes where there is room for it. The frame that falls behind the page or under the strip was cut in two, and a tongue as well */
  function fit() {
    const v = Stage.view; if (L.fits && L.fits.v === v) return L.fits; const x0 = (v.side && v.flip ? max(v.l, (v.pr - v.cx) / v.s) : v.l) + 5, x1 = (v.side && !v.flip ? min(v.r, (v.pl - v.cx) / v.s) : v.r) - 5, up = v.side ? min(0, v.b - 6) : 0, n = clamp((578 - x1 + x0) / 64), l = lerp(290, 257, n), r = lerp(288, 257, n), h = up - v.t - 4;
    const x = min(1, (x1 - x0) / (l + r), 1.1 * h / 386), y = min(1, h / 386, x * 1.1), dx = clamp(0, x0 + l * x, x1 - r * x); return (L.fits = { v, tilt: v.side ? -0.32 * n : 0.44, x, y, y2: min(y, h / 404), dx, up, n, right: (x1 - dx) / x - 93 });
  }
  // ================================================================ BOSS
  const HEAP = [[-460, 60, 0], [-440, -18], [-350, -30], [-286, -56], [-246, -112], [-228, -168], [-214, -196, 1.5], [-176, -222, 1.4], [-160, -262, 1.2], [-112, -300], [-36, -320], [44, -318], [112, -296], [142, -262, 1.2], [172, -232, 1.6], [208, -212, 1.6], [226, -164], [240, -104], [286, -54], [350, -32], [450, -18], [460, 60, 0]];
  const CRUST = [[0.0, 0.1, 9, 'violet'], [0.09, 0.27, 12, 'teal'], [0.26, 0.4, 11, 'violet'], [0.39, 0.53, 12, 'orange'], [0.52, 0.66, 12, 'lime'], [0.65, 0.8, 11, 'pink'], [0.79, 0.95, 9, 'violet']].map((q) => [q[0], q[1], q[2], T[q[3]]]);
  const EYES = [[-76, -222, 38, 58, T.orange], [68, -232, 30, 48, T.teal]];
  const RUNS = [[0, -20, 70, 12], [0, 14, 104, 11], [1, -12, 58, 10], [1, 14, 90, 11]];
  function eyes(g, t, p, see, big, blink) {
    EYES.forEach(([x, y, r, w, col], i) => {
      const d = i ? -1 : 1; if (p.open[i] < 0) return; if (p.wince[i] > 0.5) { line(g, [[x - d * 32, y - 20, 3], [x + d * 22, y, 12, 1], [x - d * 30, y + 22, 3]], col); return; }
      const o = clamp(p.open[i], 0, 1.3), R = r * lerp(1, min(1.16, max(1, o)), 0.9), q = { x: lerp(lerp(see.x, p.lead[0], p.lead[2]), d * 0.95, p.cross), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.35, p.cross) }; if (o < 0.12) { line(g, [[x - r, y + 2, 2], [x, y + r * 0.42, 8], [x + r, y + 2, 2]], col); return; }
      eye(g, x, y, R, q, { ring: col, lid: max(blink, 1 - min(1, o)), pupil: p.pupil[i] + 0.1 * big }); if (max(blink, 1 - o) > 0.7) return;
      at(g, x, y - 26 + 10 * big + p.drop[i], p.slant[i], 1, () => { g.fillStyle = C.ink; g.beginPath(); g.moveTo(-w, 4); g.quadraticCurveTo(0, -4, w, 6); g.lineTo(w, -44); g.lineTo(-w, -44); g.closePath(); g.fill(); line(g, [[-w * 0.9, 4, 1], [-w * 0.2, 1, 6], [w * 0.86, 6, 1.5]], col); });      // heavy lids, and they lean inwards: it is not cute, it is greedy
    });
  }
  /* The tentacle with the frame. It comes out of the heap low down on the right, goes round behind the frame and has its tip over the corner. Suckers all along its inner side: that is no arm */
  function holder(g, t, p, right, big, pic) {
    const [x, y, a, k] = p.frame, fx = min(x, right + 93 * (1 - k)) + 3 * sin(t * 0.9) * p.life, fy = y + (4 * sin(t * 1.1) - 8 * big) * p.life, fa = a + 0.03 * sin(t * 1.3), c = cos(fa) * k, s = sin(fa) * k, P = (u, v, w) => [fx + u * c - v * s, fy + u * s + v * c, w], near = clamp((150 - fx) / 150), r1 = [146, -8, 52], e = P(50, 68, 36);
    const arm = near > 0.1 ? [[min(246, right + 50), 70, 66], [min(240, right + 48), 0, 56], [min(214, right + 26), -64, 45], [min(172, right + 4), -108, 37], P(104, -30, 30), P(76, -36, 23), P(54, -24, 15.5), P(45, -8, 11)] : [[110, 60, 66], r1, [lerp(r1[0], e[0], 0.55) + 2, lerp(r1[1], e[1], 0.5) + 4, 43], e, P(69, 28, 28), P(71, -2, 22), P(59, -21, 16.5), P(43, -17, 11.5)];
    const cups = (h, S, N) => { const f = F.ruler(S, N), n = 7, from = f.all * 0.3; for (let i = 0; i < n; i++) { const q = f.at(from + (f.all * 0.9 - from) * i / (n - 1)), r = q[2] * 0.17, o = near > 0.1 ? 0.22 : -0.22; dot(h, q[0] + q[3] * q[2] * o, q[1] + q[4] * q[2] * o, r + 1.6, r + 1.6, T.pink); dot(h, q[0] + q[3] * q[2] * o, q[1] + q[4] * q[2] * o, r * 0.5, r * 0.5, C.ink); } };
    const all = () => { limb(g, arm, T.pink, { rim: 5, out: 6 }); tube(g, arm, C.ink, { w: [0, 0], blunt: 1.1, step: 5, inside: cups }); }; all(); at(g, fx, fy, fa, k, () => pic.draw(g)); g.save(); g.beginPath(); for (const [u, v] of [[14, -62], [120, -62], [120, 2], [14, 2]]) { const q = P(u, v, 0); g.lineTo(q[0], q[1]); } g.clip(); all(); g.restore();
  }
  /* the colour runs out of the rings */
  function tears(g, t, p, shut = 0) { if (p.run > 0.03) for (const [i, dx, l, w] of RUNS) { const [x, y, r0, , c] = EYES[i], o = clamp(p.open[i], 0, 1.3), R = r0 * lerp(1, min(1.16, max(1, o)), 0.9) + 2.5, lid = min(1, o) * (1 - shut); if (!p.wince[i] && lid > 0.25) drip(g, x + dx, y + R * lid * Math.sqrt(1 - dx * dx / R / R) - 2, 8 + l * p.run * (1 + 0.1 * sin(t * 2 + x + dx)), w, c, { shine: 0, top: 0.8 }); } }
  const PULL = { left: [20, 8, -12], right: [-14, -12, -26] }, NO_PULL = [0, 0, 0];      // where there is little room: how far they draw in, and under your hat also how much higher they stand
  /* R: which round (LATER ROUNDS). b: only while it comes up out of the drain (FILM). sx, sy how far it has grown, where(place) how far from its place a thing is (null: not there yet), wet, see, mouth, frame */
  function heap(g, t, s, p, b, R = NONE) {
    const W = fit(), rest = b ? b.rest || 0 : 1, n = W.n * rest, on = R.on !== undefined ? R.on : R.n === 1 ? wear(R.k) : 0; if (on > 0.02) hair(g, t, on, 1 - 0.13 * n);
    const own = deal(s), big = p.life * F.beat(t, 7.4, 3), blow = s.hurt * s.hurt, S = live(HEAP, t, p.amp + 4 * (s.load || 0) + 3 * (s.enraged || 0), 3), gulp = p.life * F.beat(t, 5.3, 1.6, 0.2, 0.5, 2), chat = (s.talk || 0) * 16 * abs(sin(t * 11)), falling = p.shed > 0.03, lie = (w, fn) => { const q = b ? b.where(w) : NONE_AT, m = on > 0.02 && !own.cheek && ROOM[w], P = PULL[w] || NO_PULL, pull = n * P[0]; if (!q) return; if (m) { const o = min(1, on), z = lerp(1, m[2], o), [x, y] = WHERE[w]; at(g, lerp(x, m[0], o) - x * z + n * lerp(P[0], P[1], o), lerp(y, m[1], o) - y * z + n * o * P[2], 0, z, fn); } else if (b || pull) at(g, q[0] + pull, q[1], 0, 1, fn); else fn(); }; if (b) for (const q of S) { q[0] *= b.sx; q[1] = 60 + (q[1] - 60) * b.sy; }
    if (!falling) { if (own.left) lie('left', () => put(g, t, own.left, 'left', p, 0)); if (own.right) lie('right', () => put(g, t, own.right, 'right', p, 1, W.tilt * rest)); }
    let end = S.length - 1; while (end > 9 && S[end][1] > 60 - 74 * (b ? b.sy : 1)) end--; end /= S.length; goo(g, S, CRUST.filter((q) => q[0] < end - 0.03).map(([a, z, w, c], i) => { const d = 0.012 * sin(t * 0.4 + i); return [a + d, min(end, z + d), w, c]; }));      // down there it is one with the lake
    if (own.left && !falling) lie('left', () => {       // what stands on the left goes under from above: it runs over it
      const c = T[LOOT[own.left].col]; if (own.left === 'geography' || own.left === 'gym') { g.save(); g.beginPath(); g.arc(-200, -246, 60, 0, TAU); g.clip(); over(g, t, [[-232, -320], [-226, -286], [-214, -270], [-206, -274], [-204, -238], [-194, -228], [-184, -240], [-182, -262], [-172, -262], [-172, -212], [-160, -202], [-150, -214], [-148, -170]], c, 10); g.restore(); }
      line(g, [[-184, -206, 1], [-150, -188, 15], [-140, -158, 9], [-132, -140, 1]].map(([x, y, w], i) => [x + 2.5 * sin(t * 1.2 + i + x), y + 2.5 * sin(t + i * 2), w * (1 + 0.16 * sin(t * 2 - i))]), c);      // whatever is stuck in it loses its colour, and all of that goes one way
    });
    if (own.right && !falling) lie('right', () => line(g, [[176, -226, 1], [150, -234, 13], [140, -212, 12], [146, -188, 1]].map(([x, y, w], i) => [x + 2.5 * sin(t * 1.2 + i + x), y + 2.5 * sin(t + i * 2), w * (1 + 0.16 * sin(t * 2 - i))]), T[LOOT[own.right].col]));
    const [fx, fy, fa, fk] = p.face, see = b ? b.see : L.look(s, t, fx, fy - 200), nod = -4 * (s.beat || 0);
    at(g, fx - 8 * n, fy + nod - 170, fa, fk * (1 + 0.05 * big), () => {
      const crown = () => own.crown && !falling && lie('crown', () => put(g, t, own.crown, on < 0.02 ? 'crown' : own.crown === 'myth' ? 'hook' : 'tip', p, 2)), theirs = own.crown && LOOT[own.crown].at[0] === 'crown'; g.translate(0, 170); if (!theirs && on < 0.02 && own.crown && !falling) { crown(); lie('crown', () => creep(g, [[-66, -270], [-38, -282], [-8, -268], [22, -284], [56, -268]], t, T[LOOT[own.crown].col], 7, 26)); }
      const tie = { ...p.tie, len: p.tie.len * (1 - 0.7 * gulp), sway: p.tie.sway + p.life * 6 * sin(t * 1.5) }, root = !b || b.mouth ? mouth(g, p.m, tie, p.life * (8 * big + 3 * sin(t * 0.9)) + chat) : null;
      if (p.run > 0.03) { for (const [x, y, l] of [[p.m.lx + 2, p.m.ly + 4, 60], [p.m.rx, p.m.ry + 6, 74]]) drip(g, x, y, l * p.run * (1 + 0.1 * sin(t * 2 + x)), 12, T.violet, { ink: 4, shine: 0, top: 0.3 }); }
      if (p.full > 0.04) cheeks(g, t, p); const shut = R.k >= 0 || s.mood === 'dying' || s.mood === 'hurt' || s.mood === 'crossed' || s.mood === 'dread' || s.mood === 'attack' || big > 0.1 || (b && !b.done) ? 0 : max(F.blink(t, 4.6, 1), blow > 0.6 ? 1 : 0); eyes(g, t, p, see, big, shut); if (theirs && on < 0.02) crown(); if (on > 0.02) { hat(g, t, on, p.shed); crown(); }
      tears(g, t, p, shut);
      if (BT.Doodles && !b) BT.Doodles.draw(g, t, { eyes: EYES.map((e) => [e[0], e[1], e[2] * 0.94]), mouth: [(p.m.lx + p.m.rx) / 2, p.m.up, (p.m.rx - p.m.lx) * 0.3], chin: [0, p.m.low + 16], brow: [-4, -272, 74], top: [-6, -306, 84, 40], k: 1.5 });
      if (root) tongue(g, ...root, tie);      // over lips, teeth, eyes and wreath. What it holds comes later, and lies in front
    });
    if (own.cheek && !falling) lie('cheek', () => { put(g, t, own.cheek, 'cheek', p, 3); creep(g, [[-262, -110], [-238, -124], [-212, -112], [-184, -128], [-164, -104]], t, T[LOOT[own.cheek].col], 4); });
    if (falling) PLACES.forEach((w, i) => { if (own[w]) lie(w, () => put(g, t, own[w], w === 'crown' && on > 0.02 && own.crown === 'myth' ? 'hook' : w, p, i, W.tilt * rest, n)); });
    if (p.pen > 0.02) penHand(g, t, p.penAt[0] - 30 * n, p.penAt[1] + 230 * (1 - clamp(p.pen * (1 - (s.lift || 0)))), p.penAt[2], 1.12); if (!b || b.frame) holder(g, t, p, lerp(300, W.right, rest), big, R.n > 0 && (R.k < 0 || R.k > 0.62) ? L.empty : L.frame);
  }
  /* it holds its breath, and everybody it has swallowed is in there */
  function cheeks(g, t, p) {
    const k = p.full; for (const [d, col, two] of [[-1, T.lime, T.orange], [1, T.pink, T.teal]]) { const x = d < 0 ? p.m.lx - 14 : p.m.rx + 14, y = (d < 0 ? p.m.ly : p.m.ry) + 8, r = 40 * k * (1 + 0.05 * sin(t * 13 + d)); line(g, [[x + d * r * 0.1, y - r, 1], [x + d * r * 0.95, y - r * 0.55, 8 * k], [x + d * r * 1.1, y + r * 0.35, 11 * k], [x + d * r * 0.4, y + r, 1]], col); line(g, [[x + d * r * 0.42, y - r * 0.4, 1], [x + d * r * 0.62, y - r * 0.05, 7], [x + d * r * 0.46, y + r * 0.35, 1]], C.pale); drip(g, x - d * 6, y - 2, (16 + 16 * ((t * 0.9 + d * 0.3 + 1) % 1)) * k, 10, two, { shine: 0, top: 0.4 }); }
  }
  /* what flies off it when it is hit */
  function splash(g, t, s) { const h = s.hurt; if (h < 0.06 || still(s)) return; const Q = rnd(31), u = 1 - h, cols = Object.values(T); for (let i = 0; i < 9; i++) { const a = -PI * Q.range(0.08, 0.92), r = 120 + 230 * outCubic(clamp(u * 1.3)) * Q.range(0.7, 1.1), z = Q.range(6, 12) * smooth(0.05, 0.3, h); F.drop(g, cos(a) * r, -150 + sin(a) * r * 0.8 + 130 * u * u, z, a, i % 3 ? cols[i % 6] : C.ink, C.ink); } }
  /* across, it ends where its window ends */
  function boss(g, t, s) {
    const R = round(s, t, 1), p = posed(s, t, R), v = Stage.view, h = still(s) ? 0 : s.hurt || 0, k = R.k, W = fit(), wy = R.n === 1 ? lerp(W.y, W.y2, min(1, wear(k))) : W.y; L.seen = R.n; g.save();
    if (s.mood === 'dying' && R.n > 1) {} else if (v.side) { g.beginPath(); g.rect(v.l - 20, v.t - 60, v.r - v.l + 24, v.b - v.t + 200); g.clip(); } else if (R.n > 1 && k > 0.3) { g.beginPath(); g.rect(v.l - 20, v.t - 60, v.r - v.l + 40, 96 - v.t); g.clip(); }      // so large, it would come out again beside the page
    if (R.n > 1 && (k < 0 || k >= DIVE)) { const b = k < 0 ? 0 : 16 * Math.exp(-abs(k - 0.8) * 16); g.translate(b * sin(t * 71), 10 * h * h * sin(t * 47) + b * cos(t * 83)); gullet(g, t, s, p, k < 0 ? null : jaws(k)); }
    else {
      const z = R.n > 1 ? track(k, [[0, 1], [0.18, 0.95], [0.32, 1.14], [0.44, 2.1], [DIVE, 8]]) : 1; at(g, W.dx, W.up, 0, W.x, () => at(g, 0, -106, 0, z, () => { g.translate(0, 106); at(g, p.x + 8 * h * h * sin(t * 47), 40 + p.y + 6 * h, p.turn, p.swell * (1 + 0.05 * h) * (1 + 0.2 * p.sag), () => { g.translate(0, -40); heap(g, t, s, p, null, R.n > 1 ? BEFORE : R); }, p.swell * (1 - 0.07 * h) * (1 - 0.8 * p.sag)); }), wy);
      if (R.n === 1 && k > 0.84) spray(g, 0, -290, (k - 0.84) / 0.6, 14, 230, [T.blue, C.ink, T.blue, T.pink], 21);
    }
    splash(g, t, s); g.restore();
  }
  /* four stout fingers, and as large as the rest of it (W). For the left hand the page lies where the arm comes from, and before the page is there the arm must not end in the middle of the room. The watch belongs to a count */
  function bossHand(g, t, s) {
    const p = s.pose || posed(s, t, round(s, t)), own = deal(s), v = Stage.view, W = fit(), q = beside(112, -8, 56, -14), roll = rolling(t, s, 0.3);
    clump(g, q.x + p.hand[0] - 10 * W.n, q.y + p.hand[1], (v.side ? 0.6 : 0.68) * W.x, s.lift, [{ p: [...(v.flip ? [[-1100, 90, 200]] : []), [-470, 60, 190], [-300, 0, 150], [-180, -36, 120], [-70, -36, 112], [6, -26, 96]], c: T.violet }],
      [[-106, -10, -124, 12, -126, 34, -122, 50, 46, 44, T.lime], [-54, -24, -64, 12, -64, 40, -60, 62, 50, 47, T.orange], [0, -24, 0, 12, 0, 42, 4, 66, 50, 47, T.pink], [44, -12, 56, 10, 58, 34, 56, 52, 44, 42, T.teal]], (i) => max(roll(i), clamp(p.up[i])), {
        over(h, P) {
          P.slice(1).forEach(([f]) => line(h, [[f[2][0] - 11, f[2][1] - 8, 1], [f[2][0] - 13, f[2][1] + 6, 8], [f[3][0] - 9, f[3][1] + 8, 1]], C.pale)); [[-94, T.orange], [-32, T.pink], [28, T.teal]].forEach(([a, c]) => line(h, [[a, 26, 8], [a - 3, 0, 8], [a - 12, -30, 1]], c));
          if (own.wrist) at(h, -176, -34, -0.06, 1, () => watch(h, own.n)); else line(h, [[-190, -76, 1], [-130, -84, 9], [-66, -78, 1]], C.pale);
        } });
  }

  // ================================================================ LATER ROUNDS
  /* How far it has got: 0 you are a picture in its hand, 1 it has swallowed you, 2 it has swallowed the room. s.enraged says so, .5 and 1. The first roar of a new round is the crossing, whether s.enraged gets there at once (it does in the
     film in which a boss gets up again, src/gfx/go.js: down) or glides (game.js), and it goes on for as long as that roar does. L.deep is the round everybody has seen so far. Faces of later rounds are painted ahead in between:
     those are eight at most, so a round nobody has roared for counts as seen after a dozen pictures. Whoever wants no movement sees no crossing, only what comes of it */
  function round(s, t, count) {
    const e = s.enraged || 0, roar = s.mood === 'roar', n = e > 0.74 ? 2 : e > 0.1 ? 1 : 0, to = e > 0.52 ? 2 : e > 0.02 ? 1 : 0; let q = L.cross;
    if (roar && s.moodT < 0.2 && to > L.deep && !still(s)) { q = L.cross = { n: to, mt: s.moodT, from: s.moodT < 0.12 && !(q && q.n < to && q.mt > 0.12) ? 0 : s.moodT }; L.deep = to; L.alike = 0; }
    if (q && roar && q.n === to && L.deep === to && s.moodT >= q.mt - 0.02 && s.moodT < q.mt + 0.4 && !still(s)) { q.mt = max(q.mt, s.moodT); return { n: to, k: s.moodT - q.from }; }
    if (count) { L.alike = n === L.last ? L.alike + 1 : 1; L.last = n; if (n < L.deep ? L.alike > 2 : L.alike > 12) { L.deep = n; if (!roar || n < 2) L.cross = null; } }
    return { n, k: -1 };
  }
  const posed = (s, t, r) => L.pose(r.k < 0 ? s : { ...s, mood: r.n < 2 ? 'gulp' : 'lunge', moodT: r.k }, t);
  // ---------------------------------------------------------------- 1: your hat and your hair
  const HAIR = [-1, 1].map((d) => [[96, -300], [196, -312], [184, -276], [252, -282], [206, -240], [276, -228], [222, -200], [286, -168], [226, -158], [262, -108], [204, -120], [150, -190]].map(([x, y]) => [x * d - 4, y, 0.6, 1])), LOCKS = [[210, -296, 160, -250], [262, -226, 196, -214], [272, -166, 200, -170], [250, -116, 196, -142]];
  const hair = (g, t, k, wide) => HAIR.forEach((q, i) => { const d = i ? 1 : -1; at(g, d * 150 * (1 - k), -200 * (1 - k), 0, k * wide, () => { const s = live(q, t, 2, d * 3); goo(g, s, null, { fill: T.blue, out: 10 }); g.save(); trace(g, s); g.clip(); for (const [x, y, x1, y1] of LOCKS) line(g, [[x * d - 4, y, 1], [(x + x1) / 2 * d - 4, (y + y1) / 2 + 6, 9], [x1 * d - 4, y1 + 8, 12]], C.ink); g.restore(); }, k); });
  /* folded out of a page, as yours is, and it signs with your letter */
  function hat(g, t, k, off) {
    at(g, 40 * off, -262 * (1 - k) + 70 * off, 0.4 * off, 1, () => {
      const cone = live([[-112, -262, 0.4, 1], [-72, -312], [-26, -350], [2, -364, 1, 1], [32, -346], [70, -310], [104, -262, 0.4, 1]], t, 2, 4), brim = live([[-196, -258, 0.6, 1], [-140, -298, 0.6, 1], [-60, -280], [0, -276], [60, -280], [136, -300, 0.6, 1], [190, -260, 0.6, 1], [110, -254], [0, -247], [-110, -252]], t, 2, 8);
      const rules = (s, ys, more) => { g.save(); trace(g, s); g.clip(); for (const y of ys) line(g, [[-220, y, 3], [0, y + 9, 3], [220, y, 3]], '#8fa4ef'); if (more) more(); g.restore(); };
      goo(g, cone, null, { fill: T.blue }); rules(cone, [-346, -330, -314, -298], () => { g.beginPath(); g.moveTo(2, -366); g.lineTo(108, -256); g.lineTo(50, -256); g.closePath(); g.fillStyle = '#1729b4'; g.fill(); }); goo(g, brim, null, { fill: T.blue }); rules(brim, [-290, -276, -263]);
      for (const [x, h, w] of [[-150, 26, 13], [-118, 14, 10], [118, 30, 13], [146, 16, 10]]) drip(g, x, -264, h * (1 + 0.12 * sin(t * 1.3 + x)), w, T.blue, { ink: 5, shine: 0, top: 0.5 }); for (const q of [[[-26, -336, 8], [-2, -315, 10], [22, -294, 7]], [[21, -337, 9], [-3, -315, 9], [-26, -292, 7]]]) line(g, q, C.pale);
    }, k);
  }
  /* nobody is in there any more, only what ran off you */
  function vacant(g) {
    const box = (w, h) => { g.beginPath(); g.rect(-w, -h, w * 2, h * 2); }, bit = (q) => { g.beginPath(); for (const p of q) g.lineTo(p[0], p[1]); g.closePath(); g.fillStyle = C.pale; g.fill(); }; inked(g, BRASS, 8, () => box(50, 60)); for (const [X, Y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line(g, [[X * 52, Y * 62, 4.5], [X * 34, Y * 44, 4]], C.ink); box(36, 46); g.fillStyle = C.ink; g.fill(); line(g, [[-43, 34, 1], [-43, 0, 5], [-42, -40, 1]], C.pale);
    g.save(); box(33, 43); g.clip(); bit([[-33, -43], [-6, -43], [-18, -31], [-22, -22], [-33, -10]]); bit([[33, 43], [10, 43], [20, 32], [24, 22], [33, 18]]); drip(g, 8, -44, 30, 10, T.blue, { shine: 0 }); drip(g, 20, -44, 16, 8, T.blue, { shine: 0 }); g.restore(); inked(g, C.pale, 5, () => { g.beginPath(); g.rect(-28, 43, 56, 27); }); BT.Type.text(g, 'YOU', 0, 58, 25, C.ink, { align: 'center' });
  }
  // ---------------------------------------------------------------- 2: in its mouth
  /* The room is gone. Its teeth stand above and below, its eyes sit down in the throat, and the tie comes out from between them. The pose is the one of the heap: what its mouth did there the jaws do here.
     bite 0..1 the teeth meet, away 0..1 they are still outside, near how large the throat is. What it has eaten is stuck between its teeth */
  const LOWS = [[0.05, 0.13, 0.31], [0.165, 0.12, 0.24], [0.275, 0.1, 0.17], [0.72, 0.1, 0.17], [0.83, 0.12, 0.25], [0.95, 0.13, 0.3]], UPS = [[0.04, 0.13, 0.42], [0.165, 0.125, 0.33], [0.29, 0.12, 0.25], [0.41, 0.105, 0.17], [0.52, 0.1, 0.15], [0.63, 0.11, 0.18], [0.745, 0.12, 0.27], [0.865, 0.125, 0.35], [0.98, 0.13, 0.42]], RINGS = [[0.98, 0.98, 0], [0.86, 0.86, -1], [0.76, 0.76, 1], [0.65, 0.65, -1], [0.56, 0.56, 2], [0.475, 0.48, -1], [0.4, 0.4, 3], [0.335, 0.33, -1]], DEEP = ['#1c0c29', THROAT[0], THROAT[1], THROAT[2]], LIT_UP = [T.violet, T.pink, T.orange, T.lime];
  /* the dark in the corners of its mouth: 1000 wide, 0 is where the picture ends */
  const COMB = [[20, 34, 70], [3, 20, 44]].map(([y, n0, n1], i) => [blot(`-560,-2000! 560,-2000! 560,${y + 26}! 300,${y + 8}! 0,${y}! -300,${y + 8}! -560,${y + 26}!`, { rough: 1, seed: 71 + i }), I.knife.feather(`-540,${y + 24} -300,${y + 7} 0,${y - 1} 300,${y + 7} 540,${y + 24}`, { n: 44, len: [n0 * 0.25, n0], w: 20, dir: PI / 2, flat: 1, seed: 81 + i }), I.knife.feather(`-540,${y + 24} -300,${y + 7} 0,${y - 1} 300,${y + 7} 540,${y + 24}`, { n: 11, len: [n0, n1], w: 17, dir: PI / 2, flat: 1, seed: 91 + i })]);
  const SWALLOWED = { ink: '#0b0813', body: '#2f1339', rim: '#6d2a63', pale: '#7d4a7c', word: '#0b0813' }, eaten = (id) => L.pics['in' + id] || (L.pics['in' + id] = F.sprite((g) => BT.Basement.put(g, id, 0, 120, 1, SWALLOWED, 1), [-96, -140, 96, 128], { still: true }));
  const inside = () => { const v = Stage.view, l = v.l - 30, r = v.r + 30, top = v.t, bot = min(v.b, 30), h = bot - top; return { l, r, top, bot, h, w: r - l, cx: v.side ? (v.l + v.r) / 2 : 0, cy: top + h * 0.47 }; };
  function gullet(g, t, s, p, o) {
    const { l, r, top, bot, h, w, cx, cy, open } = (o && o.box) || inside(), n = open ? 0 : fit().n, size = (o && o.big) || 1, hung = clamp((740 - w / size) / 100), all = open || s.mood === 'dying', past = all ? 1500 : 0, floor = open ? bot : Stage.view.side ? bot - 4 : 0, own = deal(s), big = p.life * F.beat(t, 7.4, 3), blow = still(s) ? 0 : (s.hurt || 0) * (s.hurt || 0), gap = (p.m.low - p.m.up) / 92, chat = (s.talk || 0) * abs(sin(t * 11)), bite = o ? o.bite : clamp((1 - gap) * 0.36 + 0.16 * chat, -0.12, 0.6) - 0.05 * big - 0.12 * blow, away = o ? o.away : 0, near = (o ? o.near : 1) * (1 + 0.03 * sin(t * 0.9) * p.life), wild = p.amp - 4, X = cx + p.face[0] + p.x, Y = cy + p.face[1] * 0.7 + p.y * 0.3 + h * 0.13 * max(0, bite);
    // all: beaten, it stands in front of a star and not behind a window (src/gfx/go.js, `out`). There one sees its gums all the way round, and not where the picture stops
    g.save(); if (!all) { g.beginPath(); g.rect(l, top - 80, w, bot - top + 80 + (Stage.view.side ? 90 : 6)); g.clip(); } g.fillStyle = C.ink; if (all && !open) g.fillRect(l - 90, top - 90, w + 180, h + 200); else g.fillRect(l, top - 90, w, h + 200);
    RINGS.forEach(([a, b, c], i) => { const m = near * (1 + 0.012 * wild * sin(t * 13 - i * 1.1) * (still(s) ? 0 : 1)), q = []; for (let k = 0; k < 12; k++) { const z = k / 12 * TAU; q.push([lerp(cx, X, i / 7) + cos(z) * w * 0.52 * a * m, lerp(cy, Y, i / 7) + sin(z) * h * 0.6 * b * m]); } const f = p.full > 0.2 && c >= 0 && ((i >> 1) + 1) / 4 > 1.15 - p.full; trace(g, live(q, t, 5, i)); g.fillStyle = c < 0 ? C.ink : f ? LIT_UP[c] : DEEP[c]; g.fill(); });
    /* the room is down here as well, what there was of it. He still says that he is number three */
    if (!open && BT.Basement && !(p.full > 0.2)) { const down = (id, x, y, a, k) => at(g, cx + x * w + 3 * sin(t * 0.7 + x * 9), cy + y * h + 4 * sin(t * 0.9 + y * 7), a + 0.05 * sin(t * 0.6 + x * 5), k * h / 360, () => eaten(id).draw(g)); down('tree', -0.235, 0.1, -0.62, 0.5); down('chairs', 0.205, -0.02, 0.9, 0.46); }
    // ---- it looks up at you from down there
    const far = 0.8 * size * (p.tie.out < 0.04 && p.pupil[0] < 0.17 ? 0.84 : 1) * lerp(1, near, 0.5) * p.face[3], see = o ? { x: 0, y: 0.5 } : L.look(s, t, X, Y); at(g, X, Y - 26, p.face[2] + p.turn, far, () => { g.translate(4, 226); const shut = o || /^(dying|hurt|crossed|dread|attack)$/.test(s.mood) || big > 0.1 ? 0 : max(F.blink(t, 4.6, 1), blow > 0.6 ? 1 : 0); eyes(g, t, p, see, big, shut); tears(g, t, p, shut); if (BT.Doodles && !o) BT.Doodles.draw(g, t, { eyes: EYES.map((e) => [e[0], e[1], e[2] * 0.94]), mouth: [-4, -138, 58], chin: [-4, -96], brow: [-4, -276, 60], top: [-4, -300, 70, 30], k: 1.25 }); });
    // ---- the jaws
    const curve = (y, d, amp, k) => { const q = []; for (let i = 0; i <= 30; i++) { const u = i / 30; q.push([lerp(l, r, u), y + d * amp * Math.pow(abs(u - 0.5) * 2, 2) + (5 + 0.5 * wild) * sin(u * 21 + k + t * (0.7 + 0.3 * wild))]); } return q; }, on = (q, x) => { let i = 1; while (i < q.length - 1 && q[i][0] < x) i++; return q[i][1]; }, sag = p.sag * h * 0.16;
    const up = curve(top + h * (0.1 + 0.3 * bite - 0.6 * away) - sag * 0.4, 1, h * 0.1, 1), dn = curve(bot - h * (0.085 + 0.29 * bite - 0.62 * away) + sag, -1, h * 0.12, 4);
    const tooth = (x, y, W, H, d, lean) => at(g, x, y, (d < 0 ? PI : 0) + lean, 1, () => { g.beginPath(); for (const q of [[-W / 2, -30], [W / 2, -30], [W * 0.47, H * 0.5], [W * 0.12, H], [-W * 0.14, H * 0.99], [-W * 0.49, H * 0.46]]) g.lineTo(q[0], q[1]); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.pale; g.fill(); g.beginPath(); for (const q of [[W * 0.5, -30], [W * 0.47, H * 0.5], [W * 0.12, H], [W * 0.2, H * 0.42]]) g.lineTo(q[0], q[1]); g.closePath(); g.fillStyle = WALL; g.fill(); g.beginPath(); for (const q of [[W * 0.52, -30], [W * 0.49, H * 0.5], [W * 0.14, H], [W * 0.3, H * 0.66], [W * 0.27, H * 0.5], [W * 0.36, H * 0.44], [W * 0.31, H * 0.3], [W * 0.4, H * 0.24], [W * 0.36, H * 0.1]]) g.lineTo(q[0], q[1]); g.closePath(); g.fillStyle = DIM.brick; g.fill(); }), loose = p.shed * 0.5;
    const row = (list, q, d, z) => list.forEach(([u, a, b], i) => { const x = lerp(l, r, u); tooth(x, on(q, x) + d * (loose * 18 * ((i * 5) % 3)), a * w, b * h, d, (0.5 - u) * z + loose * 0.5 * sin(i * 4.1) + 0.012 * wild * sin(t * 31 + i * 2) * (still(s) ? 0 : 1)); }), gum = (q, d) => { g.beginPath(); for (const e of q) g.lineTo(e[0], e[1]); const b = d < 0 ? top - 1500 : bot + 1500, z = q[q.length - 1][1]; for (const e of all ? [[r + 70, cy], [r + past, cy], [r + past, b], [l - past, b], [l - past, cy], [l - 70, cy]] : [[r, z], [r, b], [l, b]]) g.lineTo(e[0], e[1]); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = T.pink; g.fill(); if (!open) { g.save(); g.clip(); g.translate((l + r) / 2, d < 0 ? top : bot); g.scale(w / 1000, -d * h / 360); COMB[0].forEach((z) => z.fill(g, '#a3174f')); if (all) { g.fillRect(-3000, -3000, 2442, 3042); g.fillRect(558, -3000, 2442, 3042); } else COMB[1].forEach((z) => z.fill(g, C.ink)); g.restore(); } line(g, q.filter((_, i) => i > 3 && i < 13).map((e, i, a) => [e[0], e[1] + d * 11, i && i < a.length - 1 ? 5 : 1]), C.pale); };
    const shade = (q, d) => { g.beginPath(); for (const e of q) g.lineTo(e[0], e[1]); for (let i = q.length - 1; i > 0; i--) { const a = q[i], b = q[i - 1]; g.lineTo(a[0], a[1] + d * h * 0.032); g.lineTo(lerp(a[0], b[0], 0.3), lerp(a[1], b[1], 0.3) + d * h * (0.05 + 0.03 * ((i * 7) % 4 === 1 ? 1.5 : (i * 5) % 3 / 3))); g.lineTo(lerp(a[0], b[0], 0.42), lerp(a[1], b[1], 0.42) + d * h * 0.036); } g.closePath(); g.fillStyle = C.ink; g.fill(); };      // what the gum leaves of the light on its teeth
    row(LOWS, dn, -1, -0.3); row(UPS, up, 1, -0.25); shade(up, 1); gum(up, -1);
    // ---- stuck between its teeth. What hangs from above goes down behind the lower edge, and then the tie comes over it
    const f = p.shed, j = (i) => (still(s) ? 0 : p.hop * abs(sin(t * 17 + i * 2)) * 9), stuck = (id, u, q, dy, k, a, i, in_ = 0) => { const x = lerp(l, r, u) + in_, e = LOOT[id], lean = a + 0.04 * sin(t * 0.9 + i) + f * (i % 2 ? 1 : -1); at(g, x, on(q, x) + dy * h - j(i) + 300 * f * f, lean, e.k * k * size, () => (e.live ? e.live(g, t, lean) : picture(id).draw(g))); };
    if (own.crown) stuck(own.crown, 0.173, up, 0.2 + 0.03 * hung, 0.6, -0.36 - 0.62 * hung, 1, 26 * hung * size);      // where there is little room the wreath hangs down from one of its ends
    if (own.right) stuck(own.right, 0.81, up, 0.19, 0.72, own.right === 'chemistry' ? 2.7 : 0.3, 2); gum(dn, 1);
    const lies = h / size * 0.085 + 6 * bite, room = (floor - (16 + 0.55 * min(34, abs(p.tie.sway))) * size - Y - h * 0.17) / 2.05 / size - lies, small = open || room > 14 ? 1 : max(0.6, (room + lies) / (14 + lies));      // small: over a low page the shortest tongue is still too long, so all of it is smaller. Its point stays on the glass
    if (p.tie.out > 0.04) at(g, X, Y + h * 0.17, 0, 2.05 * size * small, () => tongue(g, 0, 0, lies, h / size * 0.11, { out: p.tie.out, len: open && !Stage.view.side ? p.tie.len * 0.96 : clamp(room, 14, p.tie.len * 0.96), sway: p.tie.sway * 0.6 + p.life * 5 * sin(t * 1.5), way: p.tie.way }));
    if (own.left) stuck(own.left, 0.665, dn, -0.12, 0.6, -0.3, 3); if (own.cheek) stuck(own.cheek, 0.3, dn, -0.17, 0.56, 0.2, 4); const x = lerp(l, r, 0.83) - 14 * n; at(g, x - 4, min(on(dn, x) - h * 0.2 + 6, floor - 86 * size) - j(5) + 260 * f * f, 0.16 + (p.frame[2] - 0.09) * 0.4 + 0.03 * sin(t * 1.3), 0.98 * size, () => L.empty.draw(g));
    if (p.pen > 0.02) penHand(g, t, p.penAt[0] - 30 * n, p.penAt[1] + 230 * (1 - clamp(p.pen * (1 - (s.lift || 0)))), p.penAt[2], 1.12, 1);
    g.restore();
  }
  // ---------------------------------------------------------------- and how it gets there
  const wear = (k) => (k < 0 ? 1 : track(k, [[0.84, 0], [0.98, 1.2, 1], [1.1, 0.94], [1.2, 1]]));
  const CROSS = {
    /* the picture of you goes to its mouth, and what comes back is a frame. Then it goes down, and comes up again on top */
    gulp(mt, t) {
      const w = mt > 0.4 && mt < 0.62 ? sin(mt * 95) : 0, r = POSE.roar(mt, t), k = smooth(0.84, 1, mt), M = [[0, [-156, -142, 144, -179, -149, -58]], [0.2, [-152, -150, 148, -182, -188, -34], 1], [0.38, [-152, -150, 148, -182, -188, -34]], [0.44, [-92, -104, 92, -112, -116, -108], 1], [0.84, [-84, -100, 84, -106, -108, -103]], [0.95, [r.m.lx, r.m.ly, r.m.rx, r.m.ry, r.m.up - 8, r.m.low + 6], 1], [1.3, [r.m.lx, r.m.ly, r.m.rx, r.m.ry, r.m.up, r.m.low]]], m = track(mt, M);
      return { y: track(mt, [[0, 0], [0.3, -6], [0.5, 8], [0.74, 20], [0.86, -16, 1], [1.2, r.y]]), swell: track(mt, [[0, 1], [0.6, 1], [0.76, 1.08], [0.86, 0.95, 1], [1.1, 1.04]]), amp: 8, life: 0, face: [0, track(mt, [[0, 0], [0.3, -6], [0.44, 6, 1], [0.76, 16], [0.88, -10, 1], [1.2, 2]]), 0.03 * w, track(mt, [[0, 1], [0.3, 1.08], [0.5, 1], [0.76, 0.98], [0.92, 1.12, 1], [1.3, 1.08]])],
        open: [1.12, 1.16], drop: track(mt, [[0, [0, 0]], [0.2, [-14, -14], 1], [0.4, [-12, -12]], [0.46, [18, 16], 1], [0.66, [16, 14]], [0.76, [-16, -16]], [0.86, [-14, -14]], [1.2, [-10, -10]]]), slant: [0.4, -0.4], pupil: [0.22, 0.24], lead: track(mt, [[0, [0.3, 0.4, 0.9]], [0.6, [0, 0.8, 1]], [0.72, [0, -0.95, 1]], [0.92, [0, -0.95, 1]], [1.15, [0, 0, 0]]]), m: { lx: m[0], ly: m[1], rx: m[2], ry: m[3], up: m[4], low: m[5] }, tie: { out: k, len: 32, sway: r.tie.sway * k }, full: track(mt, [[0.4, 0], [0.46, 1.3, 1], [0.66, 1.15], [0.8, 0.2], [0.86, 0]]),
        frame: track(mt, [[0, [188, -112, 0.09, 1]], [0.17, [168, -206, -0.2, 1.1]], [0.34, [6, -106, 0, 1.14], 1], [0.42, [6, -104, 0, 1.1]], [0.6, [6 + 5 * w, -108, 0.05 * w, 1.12]], [0.76, [196, -150, 0.34, 1.05]], [1.1, r.frame]]), up: [0.6, 0.6, 0.6, 0.6].map((v, i) => v * (0.5 + 0.5 * sin(t * 15 + i))), hop: track(mt, [[0, 0.1], [0.8, 0.2], [0.86, 1, 1], [1.2, 0.8]]), run: 0.2 * k };
    },
    /* it draws a breath, and comes. You go in between its teeth, they shut behind you, and then two eyes open in the dark */
    lunge(mt, t) {
      const r = POSE.roar(mt, t), k = smooth(0.18, 0.4, mt), m = r.m, eye1 = mt < 0.6 ? 1.15 : track(mt, [[0.6, -1], [1.02, -1], [1.03, 0, 1], [1.14, 1.2, 1], [1.5, 1.05]]), eye2 = mt < 0.6 ? 1.2 : track(mt, [[0.6, -1], [1.14, -1], [1.15, 0, 1], [1.27, 1.24, 1], [1.5, 1.05]]);
      return { y: mt < 0.6 ? track(mt, [[0, 0], [0.18, 16], [0.4, 0]]) : 0, swell: mt < 0.6 ? track(mt, [[0, 1], [0.18, 0.95], [0.3, 1.04]]) : 1, amp: 8, life: 0, face: mt < 0.6 ? [0, 4, 0, 1.06] : [0, 0, 0, 1], open: [eye1, eye2], drop: mt < 0.6 ? [-12, -12] : track(mt, [[1.1, [-14, -14]], [1.5, [-2, -2]]]), slant: [0.4, -0.4], pupil: mt < 0.6 ? [0.2, 0.22] : [0.26, 0.3], lead: [0, 0.3, 0.6],
        m: { lx: lerp(-110, m.lx - 16, k), ly: lerp(-104, m.ly, k), rx: lerp(110, m.rx + 16, k), ry: lerp(-112, m.ry, k), up: lerp(-128, -196, k), low: lerp(-88, -16, k) }, tie: { out: mt < 0.6 ? 0 : track(mt, [[1.16, 0], [1.28, 1.02, 1]]), len: 46, sway: mt < 0.6 ? 0 : 20 * sin(mt * 22) * (1 - smooth(1.25, 1.6, mt)) }, frame: track(mt, [[0, [200, -100, 0.2, 1]], [0.17, [236, 90, 0.5, 1]]]), up: [0.4, 0.4, 0.4, 0.4].map((v, i) => v + 0.3 * sin(t * 15 + i)), hop: 0.4, run: 0.2 };
    },
  };
  const DIVE = 0.6, jaws = (k) => ({ away: track(k, [[DIVE, 1], [0.76, 0]]), bite: track(k, [[DIVE, 0], [0.72, 0.2], [0.8, 0.98, 1], [0.94, 0.94], [1.12, -0.12], [1.35, 0]]), near: track(k, [[DIVE, 1.9], [0.85, 1.15], [1.2, 1]]) });

  // ================================================================ SPIT
  /* page space. Its mouth is on another part of the glass: worked out, not guessed */
  const HIT = 0.42, GO = 0.27, LATE = 0.055, maw = () => { const m = L && L.seen > 1 ? inside() : null, W = L ? fit() : null, q = m ? Stage.sceneToScreen(m.cx, m.cy + m.h * 0.17) : W ? Stage.sceneToScreen(W.dx - 4 * W.x, W.up - 84 * W.y) : Stage.sceneToScreen(4, -84); return Stage.screenToPage(q.x, q.y); }, hue = (i) => [T.lime, T.pink, T.orange, T.teal, T.violet][i % 5];
  /* a spot of it, as a star with round ends. k: how large, run: how long its drips are by now */
  function splat(g, x, y, r, seed, col, run) {
    const Q = rnd(seed * 13 + 5), n = 9, q = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + Q.range(-0.12, 0.12), o = r * Q.range(0.86, 1.22), b = r * 0.62; q.push({ x: cos(a - 0.17) * o, y: sin(a - 0.17) * o * 0.94 }, { x: cos(a + 0.17) * o, y: sin(a + 0.17) * o * 0.94 }, { x: cos(a + PI / n) * b, y: sin(a + PI / n) * b }); }
    const s = sample(q, true, 5); at(g, x, y, 0, 1, () => { if (run > 0.02) for (const [u, l, w] of [[-0.46, 0.8, 0.2], [0.08, 1.3, 0.26], [0.5, 0.6, 0.18]]) drip(g, u * r, r * 0.4, l * r * run, w * r, C.ink, { rim: r * 0.05, rimmed: col, ink: r * 0.1, shine: 0, top: 0.4 }); trace(g, s); g.lineJoin = 'round'; for (const [w, c] of [[r * 0.24, C.ink], [r * 0.13, col]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); } g.fillStyle = C.ink; g.fill(); line(g, [[-r * 0.42, 0, 1], [-r * 0.36, -r * 0.3, r * 0.13], [-r * 0.06, -r * 0.46, 1]], C.pale); });
  }
  /* High Tide: a whole row or a whole column. Three squares or more, all of them in one line: from where it comes in to where it runs out. Down a column, and along a row from the side its mouth is on */
  function tide(a) {
    const L = a.cells, n = L.length, v = n > 2 && L.every((c) => abs(c.x - L[0].x) < c.size * 0.2), row = n > 2 && L.every((c) => abs(c.y - L[0].y) < c.size * 0.2); if (!v && !row) return null; const z = L[0].size, back = !v && maw().x > L[0].x + z * n, q = L.slice().sort((A, B) => (v ? A.y - B.y : (A.x - B.x) * (back ? -1 : 1)));
    return { q, z, n, v, x: q[0].x, y: q[0].y, a: v ? PI / 2 : back ? PI : 0, long: Math.hypot(q[n - 1].x - q[0].x, q[n - 1].y - q[0].y) + z };
  }
  /* it lies along x here, 0 is the edge it comes over. from, to: how far its tail and its crest have got; rise: how high the crest stands. A short piece of it is smooth, or it gets a frill */
  function flood(g, t, T0, from, to, rise) {
    const { z, long } = T0, e = z * 0.45, q = [], n = 9; if (to - from < z * 0.1) return; const f = min(1, (to - from) / (z * 1.6)), w = (x, k) => z * 0.045 * f * sin(x / z * 4.3 + t * 7 + k); for (let i = 0; i <= n; i++) { const x = lerp(from, to, i / n); q.push({ x, y: -e * (0.9 + 0.1 * f * sin(i * 2.1)) + w(x, 0) }); }
    if (T0.v) q.push(...[[0.02, -0.98], [0.3, -0.74], [0.24, -0.46], [0.06, -0.3], [0.42, -0.08], [0.6, 0.1], [0.42, 0.28], [0.08, 0.42], [0.2, 0.62], [0.14, 0.86], [-0.04, 0.96]].map(([x, y]) => ({ x: to + z * x * (0.4 + 0.75 * rise), y: y * e })));      // it falls in tongues, and along a row it stands up like a wave
    else q.push({ x: to + z * 0.1, y: -e * (1 + 0.5 * rise) }, { x: to + z * (0.2 + 0.42 * rise), y: -e * (0.75 + 0.35 * rise) }, { x: to + z * (0.16 + 0.2 * rise), y: -e * 0.25 }, { x: to + z * 0.2, y: e * 0.35 }, { x: to + z * 0.05, y: e * 0.95 }); for (let i = n; i >= 0; i--) { const x = lerp(from, to, i / n); q.push({ x, y: e * (0.9 + 0.1 * f * sin(i * 1.7 + 2)) + w(x, 2) }); }
    const S = sample(q, true, 4), m = S.length, k = z / 88; g.lineJoin = 'round'; trace(g, S); g.lineWidth = 20 * k; g.strokeStyle = C.ink; g.stroke(); for (const [a, b, i] of [[0, 0.2, 0], [0.2, 0.4, 1], [0.4, 0.58, 2], [0.58, 0.8, 3], [0.8, 1, 4]]) { g.beginPath(); for (let j = Math.floor(a * m); j <= Math.ceil(b * m) && j < m; j++) g.lineTo(S[j][0], S[j][1]); g.lineWidth = 10 * k; g.strokeStyle = hue(i); g.stroke(); } trace(g, S); g.fillStyle = C.ink; g.fill();
    for (let i = 0; i < 3; i++) { const x = lerp(from, to, 0.2 + i * 0.27) + z * 0.1 * sin(t * 5 + i), y = z * [-0.16, 0.14, -0.05][i], l = min(z * 0.5, (to - from) * 0.16); line(g, [[x - l, y, 1], [x, y - z * 0.05, 6 * k], [x + l, y, 1]], hue(i + 1)); } if (rise > 0.1 && !T0.v) line(g, [[to - z * 0.1, -e * 0.86, 1], [to + z * 0.12, -e * (0.95 + 0.3 * rise), 8 * k], [to + z * (0.16 + 0.24 * rise), -e * 0.8, 1]], C.pale);
  }
  const attack = {
    dur: 1.12, hit: HIT / 1.12,
    draw(g, p, a) {
      const u = p * this.dur, n = a.cells.length, W = n > 2 ? tide(a) : null; if (!n || u < GO - 0.02) return; if (W) return at(g, W.x, W.y, W.a, 1, () => { g.translate(-W.z / 2, 0); const to = track(u, [[GO, -W.z * 0.3], [HIT, W.z * 0.7], [0.76, W.long - W.z * 0.34], [0.86, W.long - W.z * 0.12]]), from = track(u, [[0.62, -W.z * 0.3], [1.1, W.long]]); g.beginPath(); g.rect(-W.z * 0.5, -W.z, W.long + W.z * 0.8, W.z * 2); g.clip(); flood(g, u, W, from, to, track(u, [[GO, 0.3], [HIT, 1, 1], [0.56, 0.9], [0.72, 0.3], [0.84, 0]])); const v = u - 0.8; if (v > 0 && v < 0.24) { const Q = rnd(9); for (let j = 0; j < 9; j++) { const b = Q.range(-1.4, 1.4) + PI, o = W.z * (0.3 + 0.9 * outCubic(v / 0.24) * Q.range(0.6, 1.1)); F.drop(g, W.long + cos(b) * o, sin(b) * o, W.z * 0.09 * (1 - v / 0.24) + 0.5, b, j % 2 ? hue(j) : C.ink, C.ink); } } }); const M = maw(), late = n < 2 ? 0 : min(LATE, 0.22 / (n - 1)), cells = a.cells.slice().sort((q, w) => Math.hypot(q.x - M.x, q.y - M.y) - Math.hypot(w.x - M.x, w.y - M.y));
      cells.forEach((c, i) => {
        const h = HIT + i * late, off = GO + i * late, v = u - h, col = hue(i); if (u < off) return; if (v < 0) {        // on its way, long and wet
          const at0 = (k) => [lerp(M.x, c.x, k), lerp(M.y, c.y, k) - sin(PI * k) * 0.16 * Math.hypot(c.x - M.x, c.y - M.y)], k = (u - off) / (h - off), A = at0(max(0, k - 0.34)), B = at0(max(0, k - 0.14)), D = at0(k), z = c.size * 0.3 * lerp(0.7, 1.15, k), q = [[A[0], A[1], 2], [B[0], B[1], z * 0.9], [D[0], D[1], z * 1.7]]; for (const [d, f] of [[c.size * 0.22, C.ink], [c.size * 0.11, col], [0, C.ink]]) tube(g, q.map((e) => [e[0], e[1], e[2] + d]), f, { w: [0, 0], round: 1 }); return;
        }
        const end = clamp((u - 0.84) / 0.26), r = c.size * 0.5 * (v < 0.05 ? 1.22 : 1) * (1 - inCubic(end)); if (r < 1) return; if (v < 0.24) { const Q = rnd(i * 7 + 3); for (let j = 0; j < 7; j++) { const b = Q.range(0, TAU), o = c.size * (0.5 + 0.75 * outCubic(v / 0.24) * Q.range(0.7, 1.2)); F.drop(g, c.x + cos(b) * o, c.y + sin(b) * o, c.size * 0.09 * (1 - v / 0.24) + 0.5, b, j % 2 ? col : C.ink, C.ink); } }
        splat(g, c.x, c.y + c.size * 0.34 * inCubic(end), r, i + 1, col, smooth(0.05, 0.4, v));
      });
    },
  };
  /* where it is going to land: it has begun to come through the paper round the square. What stands there stays readable */
  function telegraph(g, t, a) {
    const soon = a.turnsLeft <= 1, W = tide(a); if (W) at(g, W.x, W.y, W.a, 1, () => { g.translate(-W.z / 2, 0); const z = W.z, k = z / 88, b = (soon ? 0.34 : 0.2) + 0.04 * sin(t * (soon ? 4 : 1.7)); for (const d of [-1, 1]) for (let i = 0; i < W.n; i++) { const x = z * (i + 0.5), l = z * (0.42 + 0.04 * sin(t * 2 + i)); for (const [e, c] of [[7, C.ink], [0, hue(i + (d > 0 ? 2 : 0))]]) line(g, [[x - l, d * z * 0.45, 1 + e * k], [x, d * z * (0.44 + 0.02 * sin(t * 3 + i * 2 + d)), (7 + e) * k], [x + l, d * z * 0.45, 1 + e * k]], c); } flood(g, t * 0.4, W, -z * 0.34, z * (b - 0.36), soon ? 0.5 : 0.2); }); else a.cells.forEach((c, i) => at(g, c.x, c.y, 0, c.size / 88, () => {
      const col = hue(i), b = soon ? 1 : 0.6, w = (k, j) => 2.4 * sin(t * (soon ? 3 : 1.4) + k * 1.9 + j), out = [[-45, -44], [0, -47], [45, -44], [48, 0], [45, 44], [0, 47], [-45, 44], [-48, 0]].map(([x, y], k) => ({ x: x + w(k, 0), y: y + w(k, 2) })), inn = [[-35, -34], [0, -37 + 3 * b], [35, -34], [39, 0], [35, 36], [0, 39], [-35, 36], [-39, 0]].map(([x, y], k) => ({ x: x + w(k, 1) * 0.7, y: y + w(k, 3) * 0.7 })), O = sample(out, true, 6), N = sample(inn, true, 6);
      const ring = (A, B, f) => { g.beginPath(); A.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); B.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = f; g.fill('evenodd'); };
      for (const [x, l, z] of [[-31, 26, 8], [-17, 11, 6], [30, 20, 7], [16, 8, 5]]) drip(g, x, -38, l * b * (1 + 0.24 * sin(t * (soon ? 4 : 1.6) + x)), z, C.ink, { rim: 2.4, rimmed: col, shine: 0, top: 0.9 }); g.lineJoin = 'round'; trace(g, N); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); ring(O, N, C.ink); if (soon) line(g, [[-40, 12, 1], [-42, -8, 3.6], [-40, -26, 1]], C.pale);
    }));
  }

  // ================================================================ FILM
  /* The entrance: film(g, u) paints the whole glass, u in seconds, and remembers nothing, so any second can be asked for on its own. It is drawn in hero space, the camera ends where the fight has it, and the last picture is the fight.
       drip    water          black   that was no water          well   the drain answers, and its lid flies off
       pops    what it has kept comes up with it, one after the other, and each lights the room in the colour that was taken from it            you    the arm with your picture
       eye eye2   one is awake sooner than the other          mouth open tie crack    and then all of it          move hand end   it settles where it is going to sit */
  const TM = { drip: 0.85, hang: 1.15, black: 2.1, well: 2.5, pops: [3.05, 3.45, 3.85, 4.25], you: 4.7, eye: 5.15, eye2: 5.6, mouth: 6, open: 6.25, tie: 6.36, crack: 7.2, move: 7.34, hand: 7.68, end: 8.26 }, FLY = 0.42, DRAIN = [0, 95], STILLS = [[0, 1.95], [1.5, 4.12], [3, TM.end]];
  const BRICKS = [[-330, -250, 74], [-262, -218, 60], [-356, -186, 66], [-300, -154, 80], [-250, -92, 56], [-352, -92, 60], [214, -282, 70], [282, -250, 74], [226, -218, 52], [308, -186, 70], [232, -124, 66], [320, -92, 60], [-110, -314, 60], [96, -316, 54]];
  function brick(g, x, y, w) { line(g, [[x, y, 1.4], [x + w * 0.4, y - 1, 5], [x + w, y + 1, 1.2]], C.ink); line(g, [[x + w * 0.62, y - 1, 4], [x + w * 0.61, y - 28, 1.4]], C.ink); }
  const FAR = (() => { const q = [], R = rnd(77); for (const d of [-1, 1]) for (let i = 0; i < 30; i++) q.push([d * (410 + (i % 10) * 92 + R() * 40) - 30, -330 + Math.floor(i / 10) * 96 + (i % 3) * 32, 52 + R() * 28]); return q; })();
  /* k, and what lies in the middle of the glass. Near the drain first (and the pipe has to be in the picture, or the drops come out of nowhere), then far enough away for all of it, the neck of the flask, the arm round the frame and the longest tongue, then the fight's own place */
  function camera(u) {
    const v = Stage.view, W = v.W, H = v.H, mid = (k, x, y) => [k, W / 2 - x * k, H / 2 - y * k], near = v.side ? H / 565 : W / 430, wide = v.side ? H / 500 : W / 640, first = mid(near, 0, v.side ? v.t + 270 : 10), keys = [[0, first], [TM.well, first], [TM.pops[2], mid(lerp(near, wide, 0.8), 0, v.side ? min(-140, v.t + 242) : 40)], [TM.you + 0.3, mid(wide, 0, v.side ? -166 : 60)], [TM.mouth, mid(wide, 0, v.side ? -166 : 60)], [TM.open + 0.1, mid(wide * 1.04, 0, v.side ? -164 : 48), 1], [TM.move, mid(wide * 1.02, 0, v.side ? -165 : 54)], [TM.hand + 0.08, [v.s, v.cx, v.desk]]];
    return track(u, keys);
  }
  /* walls, floor and the drain. lit: [colour, 0..1 how much of it is left] */
  const COLD = { wall: WALL, lit: LIT, floor: '#a294bb', bright: LIT, rim: '#8d80a6' };
  /* The same bulb as in the fight, and what it reaches of the floor. Outside of that one sees the school's old things, and hardly those. All of it lies in Path2Ds and in two pictures: this is painted in every frame of a film */
  let glow = null; const light_ = () => { if (glow) return glow; I.seed(992000); const D = BT.Basement; return (glow = { wall: [D.pool(0, -150, 430, 330, 90, 44), D.beam([-84, 80], [-300, 300], -470, -20, 70, 34), D.beam([-30, 26], [-196, 196], -470, -20, 50, 38)], floor: [D.pool(0, 120, 470, 330, 110, 60), D.pool(0, 104, 320, 196, 74, 60), D.pool(0, 92, 204, 104, 44, 54)], tint: ['#1c1628', '#6d6184'] }); };
  const store = () => L.pics.store || (L.pics.store = F.sprite((g) => { const D = BT.Basement; D.put(g, 'tree', -404, -33, 1.05, STORE, 1); D.put(g, 'horse', -540, -33, 1, STORE, 1); D.put(g, 'portrait', -330, -292, 0.9, STORE, 1); D.put(g, 'chairs', 372, -33, 1.1, STORE, -1); D.put(g, 'lost', 486, -33, 1, STORE, -1); }, [-640, -340, 590, -20], { still: true }));
  /* bare: its lid is off. P: the colours, and there are others when everything is over: then the lamp reaches every corner */
  function cellar(g, u, box, lit, bare, P = COLD) {
    const [x0, x1, y0, y1] = box, v = Stage.view, poly = (q, c) => { g.fillStyle = c; g.beginPath(); for (const p of q) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); }, beam = (k, c, c2) => { poly([[-34 * k, -420], [30 * k, -420], [300 * k, -33], [-300 * k, -33]], c); poly([[-300 * k, -34], [300 * k, -34], [300 * k + 0.72 * (y1 + 33), y1], [-300 * k - 0.72 * (y1 + 33), y1]], c2); };
    const dark = P === COLD && BT.Basement ? light_() : null, part = (a, b, fn) => { g.save(); g.beginPath(); g.rect(x0, a, x1 - x0, b - a); g.clip(); fn(); g.restore(); };
    if (dark) {
      g.fillStyle = C.ink; g.fillRect(x0, y0, x1 - x0, y1 - y0 + 2); const k = lit && lit[1] > 0 ? lit[1] : 0;
      part(y0, -33, () => { dark.wall[0].fill(g, dark.tint[0]); dark.wall[1].fill(g, k ? lit[0] : DIM.dusk); if (k < 0.72) dark.wall[2].fill(g, P.lit); if (k) at(g, 0, -33, 0, lerp(0.25, 1.1, k), () => { g.translate(0, 33); dark.wall[2].fill(g, lit[0]); }); store().draw(g); });
      part(-33, y1 + 2, () => { dark.floor[0].fill(g, dark.tint[0]); dark.floor[1].fill(g, k ? lit[0] : DIM.dusk); if (k < 0.72) dark.floor[2].fill(g, P.bright); if (k) at(g, 0, 92, 0, lerp(0.25, 1.1, k), () => { g.translate(0, -92); dark.floor[2].fill(g, lit[0]); }); });
    } else {
    g.fillStyle = P.wall; g.fillRect(x0, y0, x1 - x0, -33 - y0); g.fillStyle = P.floor; g.fillRect(x0, -33, x1 - x0, y1 + 34); beam(1, P.lit, P.bright); if (lit && lit[1] > 0) beam(lerp(0.25, 1, lit[1]), lit[0], lit[0]); for (const list of [BRICKS, FAR]) for (const [x, y, w] of list) if (x + w > x0 && x < x1) brick(g, x, y, w); }
    if (dark) for (const [x, y, w] of BRICKS) brick(g, x, y, w); let d = 13; for (let y = -33 + d; y < y1; y += d) { line(g, [[x0, y, 1.6 + d * 0.05], [x1, y, 1.6 + d * 0.05]], C.ink); d *= 1.62; } for (let i = -22; i <= 22; i++) { const a = i * 66, b = a * (y1 + 330) / 297; if (max(a, b) > x0 && min(a, b) < x1) line(g, [[a, -33, 1.6], [b, y1, 2 + y1 * 0.012]], C.ink); }
    line(g, [[x0, -33, 9], [x1, -33, 9]], C.ink); pipe(g, x0, x1, v.t + 2); const [x, y] = DRAIN; dot(g, x, y, 80, 30, C.ink); dot(g, x, y, 72, 25, P.rim); dot(g, x, y, 58, 18.5, C.ink); if (!bare) for (let i = -2; i <= 2; i++) line(g, [[x + i * 20, y - 16 + abs(i) * 3, 5], [x + i * 21, y + 16 - abs(i) * 3, 5]], P.rim);
  }
  /* the lid, seen from above */
  const lid = (g, c) => { dot(g, 0, 0, 68, 64, C.ink); dot(g, 0, 0, 59, 55, c); for (const i of [-1, 0, 1]) line(g, [[i * 26, -36 + abs(i) * 8, 10], [i * 26, 36 - abs(i) * 8, 10]], C.ink); };
  /* what flies out of a splash: p 0..1 */
  function spray(g, x, y, p, n, far, cols, seed) { if (p <= 0 || p >= 1) return; const Q = rnd(seed); for (let i = 0; i < n; i++) { const a = -PI * Q.range(0.1, 0.9), r = far * Q.range(0.5, 1.05), z = Q.range(6, 13) * (1 - p * p * 0.8), X = x + cos(a) * r * outCubic(p), Y = y + sin(a) * r * outCubic(p) + far * 1.05 * p * p; F.drop(g, X, Y, z, a, cols[i % cols.length], C.ink); } }
  /* the lake: from the drain over all of the floor. r how far. Its rim is gone when there is nothing left for it to run over */
  function lake(g, t, r, u) {
    const [x, y] = DRAIN, q = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, k = r * (1 + 0.07 * sin(i * 2.3) + 0.05 * sin(i * 3.9 + 1)); q.push([x + cos(a) * k, max(-29, y + sin(a) * k * 0.36), min(1, r / 200)]); } const s = live(q, t, 4, 3, max(9, r / 36)), z = 1 - smooth(900, 2200, r), n = min(12, 3 + r * 0.04) * z;
    goo(g, s, z > 0.02 ? [[0, 0.17, n, T.teal], [0.16, 0.32, n, T.violet], [0.31, 0.5, n, T.orange], [0.49, 0.66, n, T.pink], [0.65, 0.84, n, T.lime], [0.83, 1, n, T.violet]] : null, { out: 8 });
    const rings = smooth(90, 200, r) * (1 - smooth(TM.move, TM.hand, u)); if (rings > 0.02) for (let i = 0; i < 4; i++) { const k = ((t * 0.3 + i / 4) % 1), R = lerp(90, min(r * 0.9, 620), k), c = [T.teal, T.pink, T.lime, T.violet][i], m = []; for (let j = 0; j <= 12; j++) { const a = 0.35 + i * 0.5 + j / 12 * 1.5; m.push([x + cos(a) * R, y + sin(a) * R * 0.36, max(0.6, 8 * rings * sin(PI * k) * Math.pow(sin(PI * clamp(j / 12, 0.02, 0.98)), 0.6))]); } line(g, m, c); }
  }
  /* the way of the lick, seconds after TM.tie: [when, three points with their half width: near the mouth, on the way, the tip; how far it is up]. Out over the lip, up along the edge of your picture, over one eye, the wreath, the other eye, and down */
  const LICK = [[0, 0, -40, 14, 0, -34, 17, 1, -28, 19, 0], [0.11, 4, -28, 21, 12, -8, 27, 34, 12, 31, 0], [0.26, 34, -148, 24, 100, -186, 33, 126, -258, 41, 1], [0.41, 36, -164, 25, 88, -236, 35, 8, -318, 43, 1], [0.54, 16, -168, 25, 20, -262, 37, -92, -312, 45, 1], [0.66, -14, -164, 26, -58, -236, 39, -136, -206, 47, 1], [0.77, -32, -112, 28, -104, -138, 42, -176, -66, 54, 0.6]];
  /* through all its keys without a halt */
  const sweep = (u, K) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] <= u) i++; const a = K[i], b = K[i + 1], o = K[max(0, i - 1)], c = K[min(K.length - 1, i + 2)], h = b[0] - a[0], k = clamp((u - a[0]) / h), k2 = k * k, k3 = k2 * k, d = (p, q, j) => (q[j] - p[j]) / (q[0] - p[0] || 1) * h; return a.slice(1).map((v, j) => { j++; return v * (2 * k3 - 3 * k2 + 1) + d(o, b, j) * (k3 - 2 * k2 + k) + b[j] * (3 * k2 - 2 * k3) + d(a, c, j) * (k3 - k2); }); };
  const widen = (u) => track(u, [[TM.well + 0.2, 0.16], [TM.pops[0], 0.4], [TM.pops[2], 0.66], [TM.you, 0.95], [TM.eye, 1]]);
  function film(g, u0) {
    const calm = Stage.calm, u = calm ? STILLS.reduce((a, [at0, w]) => (u0 >= at0 ? w : a), STILLS[0][1]) : clamp(u0, 0, TM.end), t = u + 2, v = Stage.view, [k, cx, cy] = camera(u), own = deal({}), hit = (at0, a, f = 9) => (calm || u < at0 ? 0 : a * Math.exp(-(u - at0) * f));
    const jolt = hit(TM.black, 3, 14) + hit(TM.well, 5) + hit(TM.open, 9, 5) + hit(TM.crack, 13, 10) + hit(TM.hand, 7, 11), box = [-cx / k - 16, (v.W - cx) / k + 16, -cy / k - 16, (v.H - cy) / k + 16];
    Stage.screen(g); g.fillStyle = C.ink; g.fillRect(0, 0, v.W, v.H); g.save(); g.translate(cx + sin(u * 71) * jolt, cy + cos(u * 83) * jolt); g.scale(k, k);
    // ---- what comes up, and when. A thing that belongs on its wrist jumps and goes under again: the hand brings it
    const kept = ['left', 'right', 'cheek', 'wrist', 'crown'].filter((w) => own[w]).slice(0, 4), pops = kept.map((w, i) => [w, own[w], TM.pops[i], T[LOOT[own[w]].col]]), last = pops.filter((q) => u >= q[2]).pop(), lit = last && u < TM.you ? [last[3], 1 - smooth(0.2, FLY + 0.06, u - last[2])] : null;
    cellar(g, u, box, lit, u >= TM.well + 0.12);
    // ---- water, and then the other thing
    const [dx, dy] = DRAIN, top = v.t + 12; if (u < TM.drip) { const p = clamp((u - 0.35) / (TM.drip - 0.35)); if (u > 0.1) { const y = lerp(top + 16 * smooth(0.1, 0.35, u), dy, p * p); F.drop(g, dx + 8, y, 15, PI / 2, C.pale, C.ink); } } else spray(g, dx + 8, dy - 4, (u - TM.drip) / 0.4, 6, 46, [C.pale], 3);
    if (u > TM.hang && u < TM.black) { const p = clamp((u - TM.black + 0.3) / 0.3), l = 96 * smooth(TM.hang, TM.black - 0.3, u), y = lerp(top + l, dy, p * p); if (p <= 0) drip(g, dx - 4, top - 4, l, 26, C.ink, { rim: 4, rimmed: T.violet, ink: 9, top: 1.2 }); else { drip(g, dx - 4, top - 4, 60 * (1 - p), 22, C.ink, { rim: 4, rimmed: T.violet, ink: 9, top: 1.2 }); F.drop(g, dx - 4, y, 30, PI / 2, T.violet, C.ink); F.drop(g, dx - 4, y - 1, 20, PI / 2, C.ink, C.ink); line(g, [[dx - 11, y + 4, 1], [dx - 13, y - 6, 5], [dx - 8, y - 18, 1]], C.pale); } }
    if (u >= TM.black) spray(g, dx, dy - 6, (u - TM.black) / 0.46, 9, 92, [C.ink, T.violet, C.ink, T.pink], 8);
    const r = u < TM.black ? 0 : track(u, [[TM.black, 16], [TM.black + 0.1, 40, 1], [TM.well - 0.1, 30], [TM.well + 0.15, 96, 1], [TM.pops[0], 170], [TM.pops[2], 300], [TM.you, 520], [TM.eye2, 1100], [TM.open, 2300], [TM.move, 3600]]); if (r > 0) lake(g, t, max(r, u > TM.well + 0.2 ? 600 * widen(u) : 0), u);
    if (u > TM.well - 0.4 && u < TM.pops[0]) for (let i = 0; i < 5; i++) { const p = ((u - TM.well + 0.4) * 2.1 + i * 0.37) % 1, z = (7 + (i * 5) % 9) * (p < 0.85 ? sin(p * 1.8) : 0); if (z > 1) { const x = dx - 34 + i * 17, y = dy - 4 + (i % 2) * 7 - 8 * p; dot(g, x, y, z + 5, z + 5, C.ink); dot(g, x, y, z, z, [T.violet, T.pink, T.teal][i % 3]); dot(g, x, y, z * 0.62, z * 0.62, C.ink); line(g, [[x - z * 0.3, y, 1], [x - z * 0.25, y - z * 0.4, z * 0.3], [x + z * 0.1, y - z * 0.5, 1]], C.pale); } }
    // ---- the lid of the drain, on its way out
    if (u >= TM.well + 0.12 && u < TM.well + 1.1) { const p = (u - TM.well - 0.12) / 0.98, X = dx + 330 * p, Y = dy - 520 * p + 760 * p * p, f = max(0.12, abs(cos(p * 13))); at(g, X, Y, p * 2.4, 1.05, () => lid(g, COLD.rim), 1.05 * f); }
    // ---- it does not stop
    const sy = track(u, [[TM.well + 0.2, 0], [TM.pops[0], 0.24], [TM.pops[0] + 0.18, 0.19], [TM.pops[1], 0.43], [TM.pops[1] + 0.18, 0.37], [TM.pops[2], 0.62], [TM.pops[2] + 0.18, 0.56], [TM.pops[3], 0.84], [TM.pops[3] + 0.18, 0.77], [TM.you, 1.07], [TM.you + 0.25, 0.975], [TM.eye, 1]]), sx = widen(u);
    if (sy > 0.01) {
      const wet = smooth(TM.you, TM.eye, u), rest = smooth(TM.move, TM.hand, u), up = (at0) => clamp((u - at0) / FLY), home = (w) => { const [X, Y] = WHERE[w] || [40, -60]; return [(sx - 1) * X, (sy - 1) * (Y - 60)]; };
      const where = (w) => { const q = pops.find((e) => e[0] === w); if (!q || u < q[2] + FLY) return null; const h = home(w), l = u - q[2] - FLY; return [h[0], h[1] + (calm ? 0 : 11 * Math.exp(-l * 9) * sin(l * 26))]; };
      const fly = (behind) => pops.forEach(([w, id, at0, col], i) => { const f = up(at0); if (f <= 0 || f >= 1 || (w === 'wrist' ? f < 0.22 || f > 0.72 : f < 0.24) !== behind) return; const peak = 60 - 378 * sy, h = home(w), P = WHERE[w] || [60, 60 - 250 * sy, 1], X1 = w === 'wrist' ? 96 : P[0] + h[0], Y1 = w === 'wrist' ? peak + 90 : P[1] + h[1], X = lerp((P[0] < 0 ? -20 : 20), X1, f), Y = lerp(peak + 86, Y1, f * f) - sin(PI * f) * lerp(170, 74, sy), d = X1 < 0 ? -1 : 1, q = LOOT[id], z = q.k * (P[2] || 1) * lerp(0.7, 1, f) * (1 + 0.34 * sin(PI * f)), a = q.a - d * 5.6 * (1 - f) * (1 - f);
        at(g, X, Y, a, w === 'wrist' ? 1 + 0.4 * sin(PI * f) : z, () => (w === 'wrist' ? watch(g, own.n) : q.live ? q.live(g, t, a) : picture(id).draw(g))); });
      const O = (at0, list) => (u < at0 ? -1 : track(u, list.map(([d, o, e]) => [at0 + d, o, e]))), open = [O(TM.eye, [[0, 0], [0.12, 0], [0.24, 1.2, 1], [0.7, 1.1], [1.5, 1]]), O(TM.eye2, [[0, 0], [0.1, 0], [0.2, 0.42], [0.28, 0.3], [0.38, 1.2, 1], [1.2, 1]])], lids = smooth(TM.open + 0.35, TM.hand, u);
      const wide = track(u, [[TM.mouth, 0], [TM.open - 0.04, 0.5], [TM.open + 0.12, 1, 1]]), roar = track(u, [[TM.open - 0.04, 0], [TM.open + 0.12, 1, 1], [TM.move, 1], [TM.hand, 0]]), I0 = POSE.idle, m = I0.m, shut = track(u, [[TM.mouth, 0], [TM.open - 0.04, 1]]), gape = smooth(0.5, 1, wide), lx = lerp(-12, m.lx, shut), rx = lerp(4, m.rx, shut), big = 26 * roar;
      const mm = { lx, ly: lerp(-104, m.ly, gape) - big * 0.2, rx, ry: lerp(-108, m.ry, gape) - big * 0.3, up: lerp(-104, m.up, gape) - big * 0.75, low: lerp(-104, m.low, gape) + big * 0.7 }, tx = lerp(lx, rx, 0.51), low = mm.low, deep = clamp(box[3] - 60, 20, 180), side = v.side, tip = side ? [-44, -58, 30, -128, -38, 44, -218, 4, 58, 0] : [-44, -46, 32, -128, 30, 58, -104, deep - 6, 80, 0], T0 = TM.tie, sw = u > T0 && u < TM.move + 0.2 ? (u < TM.crack + 0.09 ? sweep(min(u, TM.crack) - T0, [...LICK, [TM.crack - T0, ...tip]]) : track(u, [[TM.crack + 0.09, tip], [TM.crack + 0.22, [6, -34, 26, 34, 6, 38, 74, side ? 34 : 70, 46, 0]], [TM.move + 0.2, [tx + 1, low + 46 * 0.14, 21, tx + 3, low + 46 * 0.52, 26.5, tx + 5, low + 46, 32, 0]]])) : null;
      /* an eye that is about to be licked squints, and both of them look after the tip */
      const near = (x, y, r) => { if (!sw) return 0; let d = 1e3; for (let i = 0; i <= 12; i++) { const q = i / 6, [a, k] = q < 1 ? [0, q] : [3, q - 1]; d = min(d, Math.hypot(lerp(sw[a], sw[a + 3], k) - x, lerp(sw[a + 1], sw[a + 4], k) - y) - lerp(sw[a + 2], sw[a + 5], k)); } return smooth(r + 22, r * 0.3, d) * sw[9]; }, shy = EYES.map(([x, y, r]) => near(x, y, r)), after = sw ? smooth(T0 + 0.1, T0 + 0.2, u) * (1 - smooth(TM.crack + 0.1, TM.crack + 0.3, u)) : 0;
      const p = { ...I0, amp: lerp(11, I0.amp, smooth(TM.you, TM.eye2, u)), life: rest, open: open.map((o, i) => (o < 0 ? o : lerp(o, 0.4, shy[i]))), wince: [0, 0], drop: shy.map((k) => -16 * (1 - lids) + 22 * k), slant: [0.3 * lids, -0.3 * lids], pupil: [lerp(0.24, 0.36, lids), lerp(0.24, 0.42, lids)], m: mm, tie: { ...I0.tie, out: smooth(TM.tie, TM.tie + 0.07, u), up: sw ? clamp(sw[9]) : 0, way: sw ? [0, 3, 6].map((i) => sw.slice(i, i + 3)) : null, point: sw ? smooth(T0, T0 + 0.14, u) * (1 - smooth(TM.crack + 0.2, TM.move + 0.2, u)) : 0 },
        frame: track(u, [[TM.you, [250, 250, 1.5, 0.9]], [TM.you + 0.22, [196, -176, -0.16, 1.12], 1], [TM.you + 0.45, I0.frame]]), run: 0.35 * roar, up: [0, 0, 0, 0] };
      const see = track(u, [[TM.eye + 0.2, [0.1, 0.3]], [TM.eye + 0.3, [0.95, 0.1]], [TM.eye2 - 0.1, [0.95, 0.2]], [TM.eye2 + 0.02, [-0.9, 0.2]], [TM.eye2 + 0.3, [-0.9, 0.1]], [TM.mouth, [0.05, 0.4]], [TM.end, [0.24, 0.5]]]), s = { mood: 'idle', moodT: 9, hurt: 0, enraged: 0, talk: 0, lift: 1 - smooth(TM.hand - 0.2, TM.hand, u), beat: 0, load: 0, look: { x: 0, y: 90 }, pose: p }; if (after > 0) { see[0] = lerp(see[0], clamp((sw[6] + 4) / 100, -1, 1), after); see[1] = lerp(see[1], clamp((sw[7] + 227) / 80, -1, 1), after); }
      const pour = v.side ? smooth(TM.you, TM.eye2, u) : smooth(TM.move, TM.hand + 0.2, u); if (pour > 0) { g.save(); g.beginPath(); g.rect(-400, top, 800, max(0, lerp(top - 30, 24, pour * pour) - top)); g.clip(); falls(g, t, runs({}), 1); g.restore(); g.save(); g.beginPath(); g.rect(-400, top + 2, 800, 900); g.clip(); if (pour < 1) for (const [x, w, c] of runs({})) {      // upright there is no room for them at the sides before it settles
        const y = lerp(top - 30, 24, pour * pour); dot(g, x, y, w * 0.62 + 7, w * 0.7 + 7, C.ink); dot(g, x, y, w * 0.62, w * 0.7, c); g.fillStyle = c; g.fillRect(x - w * 0.42, y - 34, w * 0.84, 34); } g.restore(); }
      const Z = fit(); fly(true); at(g, Z.dx * rest, Z.up * rest, 0, lerp(1, Z.x, rest), () => heap(g, t, s, p, { sx, sy, rest, where, wet, see: { x: see[0], y: see[1] }, mouth: u >= TM.mouth, frame: u >= TM.you, done: u >= TM.hand }), lerp(1, Z.y, rest)); fly(false);
      pops.forEach(([w, , at0, col], i) => { spray(g, 0, 40 - 340 * sy, (u - at0) / 0.5, 9, 150, [col, C.ink, col], 40 + i); }); spray(g, 0, -150, (u - TM.open) / 0.6, 16, 330, Object.values(T), 77);
      if (u > TM.crack && u < TM.crack + 0.12) { const x = tip[6], y = tip[7] + (side ? 2 : 20), a = (u < TM.crack + 0.06 ? 1 : 0.72) * (side ? 0.52 : 0.72); for (const [q, c] of [[1.16, C.ink], [1, C.pale]]) { g.beginPath(); for (let i = 0; i < 18; i++) { const w = i / 18 * TAU, R = (i % 2 ? 62 : 128 + 36 * sin(i * 2.7)) * q * a; g.lineTo(x + cos(w) * R * 1.3, y + sin(w) * R * 0.8); } g.closePath(); g.fillStyle = c; g.fill(); } }
      if (u > TM.hand - 0.2) bossHand(g, t, s);
    }
    g.restore(); Stage.screen(g);
  }

  // ================================================================ DEFEAT
  /* The other film: how it goes down the drain. Made like the first one, and it begins where the third round ends.
       hit    your X lands in its throat          gag out free    it cannot keep the room down any longer: the jaws go up, and there it stands in the cellar with your X on its face
       loose  one thing after the other comes off it          flat    a puddle          you    what it had of you goes back into the picture          pull gone    round and round, the eyes last
       arm grab put wave sink    one arm comes up again, puts your picture where it belongs, and waves          lid warm crown    the drain is shut, the room has its colours back, and the laurel is yours */
  const DM = { hit: 0.14, gag: 0.5, out: 0.7, free: 1.12, loose: { crown: 1.62, left: 1.74, right: 1.86, cheek: 1.96, wrist: 2.06, frame: 2.12, tie: 2.24 }, flat: 2.62, you: 2.78, pull: 3.05, gone: 4.45, arm: 4.62, grab: 4.9, put: 5.24, wave: 5.36, sink: 5.86, lid: 6.18, warm: 6.2, crown: 6.36, end: 7.6 }, FALL = 0.46, STILLS2 = [[0, 1.36], [1.5, 3.9], [3, 7.6]];
  const FLOOR = { left: [-206, -28, 0.76], right: [-202, 136, 0.76], crown: [206, 112, 0.56], cheek: [104, -48, 0.5], wrist: [-78, 186, 0.86], tie: [142, 182, 0.96], frame: [192, 2, 0.86] }, WARM = { wall: '#f2b58c', lit: '#fbe3c0', floor: '#19a593', bright: '#5fd0bd', rim: WALL };
  /* the principal's tie, only a tie again */
  function cloth(g) {
    const q = [[-92, -6, 24], [-58, 9, 29], [-14, -6, 34], [34, 7, 40], [72, -2, 45]], c = { w: [0, 0], blunt: 0.2, step: 5 }, spot = (x) => { let i = 1; while (i < q.length - 1 && q[i][0] < x) i++; const a = q[i - 1], b = q[i], k = (x - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], k * k * (3 - 2 * k)), lerp(a[2], b[2], k) / 2]; }, tip = (d) => { g.beginPath(); for (const p of [[66, -25 - d], [76, -25 - d], [104 + d * 1.2, 0], [76, 22 + d], [66, 22 + d]]) g.lineTo(p[0], p[1]); g.closePath(); g.fillStyle = d ? C.ink : RED; g.fill(); };
    tube(g, q.map((p) => [p[0], p[1], p[2] + 14]), C.ink, c); tip(8); tube(g, q, RED, c); tip(0); for (const x of [-72, -42, -10, 24, 58]) { const [y, w] = spot(x); line(g, [[x - 6, y - w - 1, 8], [x + 6, y + w + 1, 8]], C.ink); } at(g, -100, -10, 0.3, 1, () => inked(g, RED, 6, () => { g.beginPath(); g.moveTo(-17, -17); g.lineTo(13, -12); g.lineTo(15, 14); g.lineTo(-15, 18); g.closePath(); })); line(g, [[-52, 0, 1], [-34, -6, 5], [-16, -13, 1]], C.pale);
  }
  const yourX = (g, x, y, k, w = k) => at(g, x, y, 0.06, k, () => { for (const [d, c] of [[17, C.ink], [0, T.blue]]) for (const q of [[[-128, -104, 22], [0, 4, 34], [126, 108, 14]], [[118, -112, 26], [-6, 0, 32], [-130, 100, 12]]]) line(g, q.map((p) => [p[0], p[1], p[2] + d]), c); for (const q of [[[-104, -90, 1], [-60, -50, 7], [-26, -18, 1]], [[96, -98, 1], [58, -62, 7], [28, -34, 1]]]) line(g, q, C.pale); }, w);
  /* an eye that has nothing round it any more. sq how round it still is, lid 0..1, lk where it looks */
  const orb = (g, x, y, r, col, sq, lid, lk) => at(g, x, y, 0, 1, () => { dot(g, 0, 0, r + 13, (r + 13) * sq, C.ink); dot(g, 0, 0, r + 5, (r + 5) * sq, col); dot(g, 0, 0, r, r * sq, C.pale); dot(g, lk[0] * r, lk[1] * r * sq, r * 0.32, r * 0.32 * max(0.6, sq), C.ink); dot(g, lk[0] * r - r * 0.1, lk[1] * r * sq - r * 0.12, r * 0.09, r * 0.09, C.pale); if (lid > 0.02) { const y0 = -r * sq * (1 - lid); g.save(); g.beginPath(); g.rect(-r - 16, -r - 20, r * 2 + 32, r + 20 + y0); g.clip(); dot(g, 0, 0, r + 6, (r + 6) * sq, C.ink); g.restore(); line(g, [[-r - 6, y0 + 3, 1], [0, y0 - 2, 6], [r + 6, y0 + 4, 1]], col); } });
  /* one of the things, wherever it is. lean: how far it still has to turn */
  function piece(g, t, w, own, x, y, k, lean, you) {
    const id = own[w]; at(g, x, y, (w === 'frame' ? 0.2 : w === 'tie' ? -0.1 : w === 'wrist' ? 0.85 : id === 'chemistry' ? -1.05 : LOOT[id].a) + lean, k, () => { if (w === 'frame') (you ? L.frame : L.empty).draw(g); else if (w === 'tie') cloth(g); else if (w === 'wrist') watch(g, own.n); else { const q = LOOT[id], z = q.k; g.scale(z, z); if (q.live) q.live(g, t, -1.05 + lean); else picture(id).draw(g); } });
  }
  function camera2(u) {
    const v = Stage.view, W = v.W, H = v.H, mid = (k, x, y) => [k, W / 2 - x * k, H / 2 - y * k], wide = v.side ? H / 500 : W / 640, near = v.side ? H / 490 : W / 470;
    return track(u, [[0, mid(wide * 1.04, 0, v.side ? -164 : 50)], [DM.free, mid(wide, 0, v.side ? -166 : 60)], [1.6, mid(wide, 0, v.side ? -176 : 60)], [2.12, mid(wide, 0, v.side ? -32 : 60)], [2.5, mid(near, 0, v.side ? 18 : 60)], [DM.sink, mid(near, 0, v.side ? 18 : 60)], [DM.end, mid(near * 1.02, 0, v.side ? 15 : 24)]]);      // it goes down with what falls, and is there before the last of it lands
  }
  function drained(g, u0) {
    const calm = Stage.calm, u = calm ? STILLS2.reduce((a, [at0, w]) => (u0 >= at0 ? w : a), STILLS2[0][1]) : clamp(u0, 0, DM.end), t = u + 2, v = Stage.view, own = { ...deal({}), tie: 'tie', frame: 'frame' }, hit = (at0, a, f = 9) => (calm || u < at0 ? 0 : a * Math.exp(-(u - at0) * f)), I0 = POSE.idle, tight = v.side ? 1 : 0.76, [dx, dy] = DRAIN;
    Stage.screen(g); g.fillStyle = C.ink; g.fillRect(0, 0, v.W, v.H); g.save();
    // ---- still in its mouth, and the mouth is all there is
    if (u < DM.out) {
      const m = inside(), j = hit(DM.hit, 16, 8) + (u > DM.gag ? 5 : 0), e = smooth(-0.04, 0.12, u), G = [-v.cx / v.s, (v.W - v.cx) / v.s, -v.desk / v.s, (v.H - v.desk) / v.s], tall = v.side ? G[3] - G[2] : min(G[3] - G[2], (G[1] - G[0]) * 0.86), cm = (G[2] + G[3]) / 2, l = lerp(m.l, G[0] - 30, e), r = lerp(m.r, G[1] + 30, e), top = lerp(m.top, cm - tall / 2, e), bot = lerp(m.bot, cm + tall / 2, e), h = bot - top, box = { l, r, top, bot, h, w: r - l, cx: (l + r) / 2, cy: top + h * 0.47, open: 1 };
      g.translate(v.cx + sin(u * 71) * j, v.desk + cos(u * 83) * j); g.scale(v.s, v.s); const b = clamp((u - DM.hit) / 0.1), z = h / m.h, w = Math.exp(-max(0, u - DM.hit) * 8) * sin(u * 46), gulp = smooth(DM.gag - 0.16, DM.gag, u);
      const p = { ...I0, amp: 9, life: 0, face: [0, 0, 0.05 * w, 1], open: u < DM.hit ? [0.4, 0.5] : [1.2, 1.2], drop: u < DM.hit ? [14, 4] : [-14, -14], slant: [-0.1, 0.2], pupil: [0.24, 0.26], cross: b, lead: [0, 0, 0], tie: { out: 1, len: 50, sway: 20 * w }, hop: hit(DM.hit, 1, 5), run: 0.5 * b, sag: 0.3 * (1 - b) };
      gullet(g, t, { ...FILM_S, mood: 'crossed' }, p, { bite: track(u, [[0, 0], [DM.hit, 0], [DM.hit + 0.06, -0.24, 1], [DM.gag - 0.04, 0.02], [DM.gag, 0.16], [DM.out - 0.06, -0.5]]), away: track(u, [[DM.gag + 0.05, 0], [DM.out, 1.1]]), near: lerp(1, 1.7, smooth(DM.gag, DM.out, u)) * (1 - 0.1 * gulp), box, big: z });
      if (u > DM.hit - 0.1) { const k = track(u, [[DM.hit - 0.1, 5], [DM.hit, 0.76, 1], [DM.hit + 0.08, 0.92], [DM.hit + 0.2, 0.84]]) * z; yourX(g, box.cx, box.cy - 14 * z, k); } spray(g, box.cx, box.cy, (u - DM.hit) / 0.5, 16, 330 * z, Object.values(T), 12); g.restore(); Stage.screen(g); return;
    }
    // ---- the cellar
    const [k, cx, cy] = camera2(u), jolt = hit(DM.out, 7, 5) + hit(DM.flat, 6, 10) + hit(DM.lid, 6, 14) + hit(DM.crown + 0.4, 3, 14), box = [-cx / k - 16, (v.W - cx) / k + 16, -cy / k - 16, (v.H - cy) / k + 16]; g.translate(cx + sin(u * 71) * jolt, cy + cos(u * 83) * jolt); g.scale(k, k);
    const dry = track(u, [[DM.warm, 0], [DM.warm + 0.5, 1]]); if (dry < 1) cellar(g, u, box, null, 9); if (dry > 0) { const R = 60 + 1700 * dry * dry; g.save(); if (dry < 1) { dot(g, dx, dy, R + 26, R * 0.8 + 22, C.ink); g.beginPath(); g.ellipse(dx, dy, R, R * 0.8, 0, 0, TAU); g.clip(); } cellar(g, u, box, null, 9, WARM); g.restore(); }
    const sag = track(u, [[1.42, 0], [1.6, 0.06], [2.1, 0.5], [DM.flat, 0.97]]), sx = 1 + 0.08 * sag - 0.56 * smooth(0.35, 0.9, sag), sy = 1 - 0.9 * sag, map = (x, y) => [x * sx, 60 + (y - 60) * sy], shut = u >= DM.lid, r = track(u, [[DM.out, 1300], [1.4, 760], [2.1, 430], [DM.flat, 300], [DM.pull, 282], [DM.gone - 0.12, 60], [DM.gone, 0]]);
    if (r > 4) lake(g, t, r, 0); const turnBy = u < DM.pull - 0.2 ? 0 : 1.6 * (u - DM.pull + 0.2) + 3.4 * Math.pow(u - DM.pull + 0.2, 2), whirl = smooth(DM.pull - 0.2, DM.pull + 0.35, u);
    if (whirl > 0.02 && r > 30) { const R = r * 0.93; Object.values(T).forEach((c, i) => { const q = []; for (let j = 0; j <= 44; j++) { const e = j / 44, a = turnBy + i * TAU / 6 + e * 7.6 * whirl, d = R * Math.pow(1 - e, 0.9) + 7; q.push([dx + cos(a) * d, dy + sin(a) * d * 0.36, max(0.6, 15 * whirl * min(1, r / 130) * Math.pow(sin(PI * clamp(e * 1.04 + 0.02)), 0.5) * (1 - e * 0.55))]); } line(g, q, c); }); }
    if (u > DM.pull && !shut) { const z = smooth(DM.pull, DM.pull + 0.5, u); dot(g, dx, dy, 58 * z, 18.5 * z, C.ink); }
    if (u > 3.7 && dry < 0.35) { const z = smooth(3.7, 4.1, u) * (1 - dry / 0.35); for (const [x, y, w, c] of [[-150, 98, 17, T.orange], [66, 34, 11, T.teal], [96, 122, 13, T.pink], [-108, 44, 11, T.violet], [10, 158, 10, T.lime]]) { dot(g, x, y, (w + 5) * z, (w * 0.42 + 4) * z, C.ink); dot(g, x, y, w * z, w * 0.42 * z, c); } }
    // ---- what it has let go of. The frame stands where the arm puts it, and the laurel ends on top of it
    const myth = own.crown === 'myth', spots = [], end = [2, -30, 1], held = clamp((u - DM.grab) / (DM.put - DM.grab)), you = u >= DM.you + 0.32, FR = FLOOR.frame, fx = FR[0] * tight; for (const w of ['left', 'frame', 'crown', 'cheek', 'right', 'tie', 'wrist']) {
      if (!own[w] || u < DM.loose[w]) continue; const X1 = FLOOR[w][0] + (v.side || own[w] !== 'chemistry' ? 0 : 36), [, Y1, K] = FLOOR[w], f = clamp((u - DM.loose[w]) / FALL), S = w === 'frame' ? [230, 20] : w === 'tie' ? [0, -40] : w === 'wrist' ? [-150, 0] : WHERE[w], [X0, Y0] = map(S[0], S[1]), l = u - DM.loose[w] - FALL, hop = f < 1 || calm ? 0 : 16 * Math.exp(-l * 7) * abs(sin(l * 13)); if (w === 'crown' && myth && u > DM.crown) continue;
      let x = lerp(X0, X1 * tight, f), y = lerp(Y0, Y1, f * f) - sin(PI * f) * (w === 'crown' ? 6 : 90) - hop, K1 = lerp(1, K, f), lean = (X1 < 0 ? -1 : 1) * -2.6 * (1 - f) * (1 - f); if (w === 'frame' && held > 0) { const h = smooth(0, 1, held); x = lerp(fx, end[0], h); y = lerp(Y1, end[1], h) - 60 * sin(PI * h); K1 = lerp(K, end[2], h); lean = -0.24 * h; } spots.push([w, x, y, K1, lean, f]);
    }
    const lay_ = (list) => { for (const [w, x, y, K, lean, f] of list) { if (f > 0.8) { const s = (f - 0.8) * 5, W = own[w] === 'myth' ? 118 : w === 'tie' ? 96 : 60; dot(g, x + 6, (w === 'frame' && held >= 1 ? end[1] - 5 : FLOOR[w][1]) + (own[w] === 'myth' ? 46 : w === 'tie' ? 26 : w === 'frame' ? 78 : w === 'wrist' ? 38 : 56) * (w === 'frame' && held >= 1 ? 1 : FLOOR[w][2]), W * K * s * (w === 'frame' && held > 0 && held < 1 ? 0 : 1), 11 * K * s, C.ink); } piece(g, t, w, own, x, y, K, lean, you); } }, back = spots.filter((q) => q[5] >= 1 && FLOOR[q[0]][1] < 95), front = spots.filter((q) => !back.includes(q)); lay_(back);
    // ---- it stands there, and it cannot hold it all
    if (sag < 0.96) {
      const zoom = track(u, [[DM.out, 8], [0.86, 2.3], [DM.free, 0.94], [DM.free + 0.12, 1.03], [DM.free + 0.26, 1]]), wob = hit(DM.free, 1, 5) * sin(u * 40), loose = DM.loose, off = clamp(sag * 2.2), p = { ...I0, amp: 7 + 5 * sag, life: 0, face: [8 * wob, 0, 0.05 * wob, 1.02], open: u < 1.5 ? [1.18, 1.16] : [-1, -1], drop: [-12, -12], slant: [-0.12, 0.2], pupil: [0.28, 0.3], cross: 1, m: { lx: -96, ly: -96 + 10 * sag, rx: 108, ry: -112 + 20 * sag, up: -138 + 26 * sag, low: lerp(-50, -92, off) + 3 * sin(t * 24) }, tie: { out: u < loose.tie ? 1 : 0, len: 42, sway: 14 * wob }, frame: track(u, [[0, [212, -96, 0.3, 1]], [1.5, [214, -80, 0.36, 1]], [loose.frame, [218, 70, 1.1, 1]]]), run: smooth(1.1, 1.9, u), hop: 0.4 * abs(wob), up: [0, 0, 0, 0] };
      const hatK = track(u, [[1.5, 1], [2.2, 0]]), where = (w) => (u < loose[w] ? NONE_AT : null);
      at(g, 0, -106, 0, zoom, () => { g.translate(0, 106); at(g, 0, 60, 0.02 * wob, sx, () => { g.translate(0, -60); heap(g, t, { ...FILM_S, mood: 'crossed' }, p, { sx: 1, sy: 1, where, see: { x: 0, y: 0 }, mouth: sag < 0.8, frame: u < loose.frame, done: false }, { n: 1, k: -1, on: hatK }); const xk = track(u, [[1.5, 0.76], [2.3, 0.4], [2.45, 0]]); if (xk > 0.02) yourX(g, 12, -186, xk); }, sy); });
    }
    // ---- its eyes, on their own from the moment it gives way
    if (u >= 1.5 && u < DM.gone) {
      const go = smooth(1.5, DM.flat, u); [[-76, -222, 38, T.orange, -92, 62, DM.gone, [0.3, 0.5]], [68, -232, 30, T.teal, 78, 58, DM.gone - 0.26, [-0.35, 0.5]]].forEach(([x0, y0, r0, c, x1, y1, down, lk], i) => {
        const [mx, my] = map(x0, y0), q = smooth(DM.pull - 0.1, down - 0.16, u), a0 = Math.atan2((y1 - dy) / 0.36, x1 - dx), d0 = Math.hypot(x1 - dx, (y1 - dy) / 0.36), a = a0 + turnBy * 0.72, d = d0 * (1 - q), X = u < DM.pull - 0.1 ? lerp(mx, x1, go) : dx + cos(a) * d, Y = u < DM.pull - 0.1 ? lerp(my, y1, go * go) : dy + sin(a) * d * 0.36 - 14 * q, sink = smooth(down - 0.2, down, u), R = lerp(r0, r0 * 0.8, q), spin = q > 0.02 ? [cos(turnBy * 1.7 + i) * 0.5, sin(turnBy * 1.7 + i) * 0.5] : lk;
        if (u >= down) return; g.save(); if (sink > 0) { g.beginPath(); g.rect(box[0], box[2], box[1] - box[0], dy - box[2]); g.ellipse(dx, dy, 58, 18.5, 0, 0, TAU); g.clip(); } orb(g, X, Y + 78 * sink * sink - 26 * sin(PI * sink), R, c, lerp(1, 0.84, go) + 0.16 * q, u < 1.62 ? 0 : 0.26 * (1 - q) * go + (u > 2.7 && u < 2.8 ? 0.6 : 0), spin); g.restore();
      });
    }
    // ---- and what it had of you goes home
    if (u > DM.you && u < DM.you + 0.32) { const f = (u - DM.you) / 0.32, X = lerp(-10, fx, f), Y = lerp(20, FR[1], f) - 150 * sin(PI * f), q = 0.05, X2 = lerp(-10, fx, f + q), Y2 = lerp(20, FR[1], f + q) - 150 * sin(PI * (f + q)); F.drop(g, X, Y, 34, Math.atan2(Y2 - Y, X2 - X), T.blue, C.ink); } spray(g, fx, FR[1] - 10, (u - DM.you - 0.32) / 0.42, 9, 110, [T.blue, C.pale, T.blue], 51); spray(g, dx, dy - 4, (u - DM.gone) / 0.44, 8, 96, [T.pink, C.ink, T.lime, C.ink], 14);
    // ---- one last arm
    if (u > DM.arm && u < DM.sink + 0.2) {
      const w = u > DM.wave && !calm ? sin((u - DM.wave) * 21) * smooth(DM.wave, DM.wave + 0.08, u) : 0, Q = track(u, [[DM.arm, [6, 150]], [DM.arm + 0.16, [30, -46]], [DM.grab, [fx - 58, -66]], [DM.put, [62, -112]], [DM.wave, [146, -78]], [DM.sink - 0.08, [142, -80]], [DM.sink + 0.2, [4, 170]]]), n = [Q[0] + 24 * w, Q[1] + 8 * abs(w)], s = u < DM.wave - 0.04 ? 1 : -1, out = smooth(DM.put, DM.wave, u) * (1 - smooth(DM.sink - 0.08, DM.sink + 0.2, u)), M = [lerp(dx, n[0], lerp(0.3, 0.72, out)) - 16 * (1 - out), lerp(dy, n[1], lerp(0.62, 0.4, out))], arm = [[dx, dy + 30, 46], [dx + 2, dy - 12, 40], [M[0] + 8, M[1] + 10, 34], [lerp(M[0], n[0], 0.62), lerp(M[1], n[1], 0.7), 26], [n[0], n[1], 19], [n[0] + s * 26, n[1] - 6 - 6 * w, 13], [n[0] + s * 35, n[1] + 13, 8.5]];
      g.save(); g.beginPath(); g.rect(box[0], box[2], box[1] - box[0], dy - box[2]); g.ellipse(dx, dy, 56, 17.5, 0, 0, TAU); g.clip(); const cups = (h, S, N) => { const f = F.ruler(S, N); for (let i = 0; i < 6; i++) { const q = f.at(f.all * (0.22 + 0.12 * i)), e = q[2] * 0.17; dot(h, q[0] + q[3] * q[2] * 0.22, q[1] + q[4] * q[2] * 0.22, e + 1.6, e + 1.6, T.pink); dot(h, q[0] + q[3] * q[2] * 0.22, q[1] + q[4] * q[2] * 0.22, e * 0.5, e * 0.5, C.ink); } };
      limb(g, arm, T.pink, { rim: 5, out: 6 }); tube(g, arm, C.ink, { w: [0, 0], blunt: 1.1, step: 5, inside: cups }); g.restore(); if (abs(w) > 0.02) for (const [a, b, c, d] of [[36, -44, 52, -58], [48, -18, 68, -22], [-62, -44, -78, -58]]) line(g, [[n[0] + a, n[1] + b, 2], [n[0] + (a + c) / 2, n[1] + (b + d) / 2, 7], [n[0] + c, n[1] + d, 2]], C.ink);
    }
    spray(g, dx, dy - 4, (u - DM.sink - 0.18) / 0.36, 7, 84, [T.violet, C.ink, T.teal], 33); lay_(front);
    // ---- shut, and whose laurel is it now
    if (u > DM.lid - 0.16) { const y = u < DM.lid ? lerp(-420, dy, Math.pow((u - DM.lid + 0.16) / 0.16, 2)) : dy - (calm ? 0 : 12 * Math.exp(-(u - DM.lid) * 9) * abs(sin((u - DM.lid) * 20))); at(g, dx, y, 0, 1, () => lid(g, dry > 0.1 ? WARM.rim : '#8d80a6'), 0.36); }
    const from = myth ? DM.crown : DM.sink + 0.12, to = DM.crown + 0.4; if (u > from) {
      const f = clamp((u - from) / (to - from)), [X0, Y0] = myth ? [FLOOR.crown[0] * tight, FLOOR.crown[1]] : [dx, dy], X = lerp(X0, end[0] - 2, f), Y = lerp(Y0, end[1] - 66, f) - (myth ? 120 : 190) * sin(PI * f), l = u - to, q = l < 0 || calm ? 0 : Math.exp(-l * 9) * sin(l * 30); at(g, X, Y + 5 * q, -0.04 + (myth ? 2 : 4) * PI * (1 - f) * (f < 1 ? 1 : 0) * -1, 0.66 * (1 + 0.1 * q), () => picture('myth').draw(g), 0.66 * (1 - 0.16 * q));
      if (l > 0 && l < 0.5) for (let i = 0; i < 12; i++) { const a = -PI / 2 + (i - 5.5) * 0.36, e = outCubic(l / 0.5), R0 = 128 + 40 * e, R1 = R0 + 46 * (1 - e) + 4; line(g, [[end[0] + cos(a) * R0, end[1] - 20 + sin(a) * R0, 2], [end[0] + cos(a) * lerp(R0, R1, 0.6), end[1] - 20 + sin(a) * lerp(R0, R1, 0.6), 9 * (1 - e) + 1], [end[0] + cos(a) * R1, end[1] - 20 + sin(a) * R1, 1]], i % 2 ? BRASS : C.ink); }
    }
    g.restore(); Stage.screen(g);
  }

  // ================================================================
  function build() {
    L = { look: F.gaze(300), pose: F.poser({ ...POSE, ...CROSS }, { ...SPEED, gulp: 0.07, lunge: 0.07 }), pics: {}, dealt: null, cross: null, seen: 0, deep: 0, last: 0, alike: 0 }; buildRoom(); I.seed(990000); L.frame = F.sprite(framed, [-66, -76, 66, 80], { still: true, zoom: 1.2 }); L.frame.bake(); L.empty = F.sprite(vacant, [-66, -76, 66, 80], { still: true, zoom: 1.2 }); L.empty.bake(); L.room.paint(); deal({}); picture('myth').bake();
  }
  function free() { if (!L) return; L.room.free(); L.dim.free(); L.frame.free(); L.empty.free(); for (const k in L.pics) L.pics[k].free(); L = null; }
  BT.Scenes = BT.Scenes || {};
  BT.Scenes.corruption = { moods: ['crossed'], sleeve: true, fills: true, palette: C, build, free, classroom: world, student: boss, studentHand: bossHand, world, boss, bossHand, telegraph, attack, loot: null,
    film: { get dur() { return Stage.calm ? 4.8 : TM.end; }, haste: 3, at: TM, draw: film, free() {},
      cues: [[TM.drip - 0.02, 'drip', { vol: 1 }], [TM.black, 'drip', { vol: 0.9, pitch: -14 }], [TM.black + 0.02, 'stain', { vol: 0.8 }], [TM.well - 0.35, 'bubble', { pitch: -9 }], [TM.well - 0.12, 'bubble', { pitch: -5 }], [TM.well + 0.1, 'land', { vol: 1, pitch: 4 }], [TM.well + 0.12, 'transform_rumble', { vol: 0.8 }],
        ...TM.pops.flatMap((q, i) => [[q, 'pop', { vol: 1, pitch: -6 + i * 3 }], [q + FLY, 'stain', { vol: 0.7, pitch: i * 2 }]]), [TM.you, 'whoosh', { vol: 0.9 }], [TM.eye + 0.12, 'bubble', { pitch: 2 }], [TM.eye2 + 0.28, 'bubble', { pitch: 7 }], [TM.open, 'phase_roar', { vol: 1 }], [TM.tie + 0.1, 'whoosh', { pitch: 3 }], [TM.crack, 'hit_l', { vol: 0.9 }], [TM.hand, 'land', { vol: 1, pitch: -5 }]],
      songs: [[TM.open, 'boss', { fade: 0.3, intensity: 0.45 }]] },
    defeat: { get dur() { return Stage.calm ? 4.8 : DM.end; }, haste: 3, at: DM, draw: drained, free() {}, songs: [],
      cues: [[DM.hit, 'hit_xl', { vol: 1 }], [DM.gag - 0.1, 'bubble', { pitch: -7 }], [DM.gag + 0.06, 'transform_burst', { vol: 0.8 }], [DM.free, 'land', { vol: 0.9, pitch: -5 }], [1.5, 'melt', { vol: 1 }], ...['crown', 'left', 'right', 'cheek', 'frame'].map((w, i) => [DM.loose[w] + FALL, 'pop', { vol: 0.8, pitch: -4 + i * 2 }]), [DM.flat, 'stain', { vol: 1, pitch: -5 }], [DM.you, 'whoosh', { pitch: 4 }], [DM.you + 0.32, 'pop', { vol: 1, pitch: 7 }], [DM.pull, 'toilet_flush', { vol: 0.9, pitch: -3 }],
        [DM.gone - 0.26, 'pop', { pitch: -3 }], [DM.gone, 'pop', { pitch: -8 }], [DM.arm, 'bubble', { pitch: -6 }], [DM.put, 'land', { vol: 0.7, pitch: 5 }], [DM.wave, 'slide', { vol: 0.7, pitch: 3 }], [DM.sink + 0.16, 'drip', { vol: 1, pitch: -5 }], [DM.lid, 'land', { vol: 1, pitch: 2 }], [DM.warm + 0.04, 'soak', { vol: 0.8 }], [DM.crown + 0.4, 'win_boss', { vol: 0.9 }], [DM.crown + 0.42, 'sparkle', { vol: 0.9 }]] } };
})(window.BT = window.BT || {});

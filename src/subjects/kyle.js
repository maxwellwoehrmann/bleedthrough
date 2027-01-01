/* TIC TAC GO: Detention. Kyle, the substitute. No, just Kyle.

     CHALK    his handwriting, stroke by stroke, so that it can be written while you watch
     BOARD    what counts today, in an empty school at night. Two pictures: the board, and the film
     KYLE     poses, then parts, then draw
   He is twenty-three, hung over, and he thinks he is your friend. There is a sheet of paper under his shoe, and he has been looking for it since eight o'clock.
   Everything he does he does with the chair: he tips, rolls and spins, and his arms come out from behind his head only when they must. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, hatch, bristles } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, mix, lay, corner, sill } = F, Stage = BT.Stage;

  const PALETTE = { ink: '#14101a', deep: '#5b4bd6', hot: '#ff6b3d', accent: '#d8e04a', pale: '#f5efe4' }, INK = '#14100f', BONE = '#f3ecdc';
  /* Two pots of paint, as in the rooms next door: the whole fight is ink on bone, and what he is really made of comes back with the last blow (s.flood), all of it at once. C is the pot the brush is in right now, and everything that is
     painted asks it at that moment; what is painted ahead and kept says with dyed() which of the two it is.
     In ink his jacket is black, and a black jacket in front of a black board needs a lit edge: nap is the cord of it, edge its rim */
  const POT = {
    bare: { ink: INK, skin: BONE, hair: BONE, brow: INK, cloth: INK, nap: BONE, edge: BONE, pale: BONE, sole: BONE, tongue: BONE, vein: INK, sock: BONE, cup: BONE, nail: BONE, chalk: BONE, faint: '#8d8072', wall: '#1f1917', dim: '#2b2421', far: '#3d3530', lit: '#594d42', glow: BONE, post: BONE, film: BONE },
    dusk: { lit: '#7d8230', film: PALETTE.accent },       // ink on bone, and only the light is yellow
    full: { ink: INK, skin: PALETTE.hot, hair: PALETTE.accent, brow: PALETTE.accent, cloth: PALETTE.deep, nap: INK, edge: INK, pale: PALETTE.pale, sole: PALETTE.hot, tongue: PALETTE.hot, vein: PALETTE.hot, sock: PALETTE.accent, cup: PALETTE.hot, nail: PALETTE.accent, chalk: PALETTE.accent, faint: PALETTE.pale, wall: '#2b2370', dim: '#2a2158', far: '#4336a8', lit: PALETTE.deep, glow: PALETTE.hot, post: PALETTE.hot, film: PALETTE.accent },
  };
  POT.dusk = Object.assign({}, POT.bare, POT.dusk); const C = Object.assign({}, POT.bare), TONES = ['bare', 'full']; let pot = 'bare';
  const dyed = (which, fn) => { const was = pot; if (was === which) return fn(); pot = which; Object.assign(C, POT[which]); try { return fn(); } finally { pot = was; Object.assign(C, POT[was]); } };
  const SKIN = () => ({ fill: C.skin, ink: C.ink, nail: C.pale, hi: C.pale }), RIM = 3.9;      // RIM: where the light comes from, from the left and from above
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const say = (g, str, x, y, size, turn, color, font = 'Thick') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });

  let K = null, L = null, R = null;                                   // Kyle, layers, what is in the room

  /* ================================================================ CHALK
     Capitals only, he never got round to the small ones, and of the sums what his rules need. Each letter: how wide it is, then its strokes, in a box one unit high.
     What is not in here is not written: a rule with a new sign in it needs the sign here first */
  const ABC = {
    A: [0.7, '.03,1 .36,0! .69,1', '.15,.64 .57,.6'], B: [0.62, '.09,0 .1,1', '.07,.02 .52,.1 .47,.41 .12,.48! .62,.56 .56,.94 .08,1'], C: [0.62, '.6,.15 .34,0 .05,.32 .08,.78 .36,1 .61,.86'], D: [0.68, '.1,0 .1,1', '.06,.02 .5,.1 .66,.5 .48,.92 .06,1'],
    E: [0.55, '.53,.02 .1,.04! .1,.97! .55,.98', '.1,.5 .44,.47'], F: [0.53, '.53,.02 .1,.04! .1,1', '.1,.52 .44,.48'], G: [0.7, '.62,.15 .36,0 .05,.32 .08,.8 .38,1 .65,.86! .65,.56! .38,.58'], H: [0.67, '.1,0 .08,1', '.59,0 .61,1', '.09,.52 .6,.48'], I: [0.2, '.1,0 .1,1'],
    J: [0.5, '.42,0 .42,.76 .26,1 .04,.84'], K: [0.62, '.1,0 .1,1', '.57,.02 .13,.55! .61,1'], L: [0.5, '.1,0 .09,.98! .51,.96'], M: [0.84, '.05,1 .13,0! .42,.68! .71,0! .8,1'], N: [0.7, '.08,1 .1,0! .6,1! .62,0'], O: [0.74, '.42,0 .06,.28 .07,.76 .38,1 .69,.72 .67,.24 .33,-.02'],
    P: [0.6, '.1,0 .1,1', '.06,.02 .55,.1 .54,.46 .1,.56'], Q: [0.76, '.42,0 .06,.28 .07,.76 .38,1 .69,.72 .67,.24 .33,-.02', '.46,.7 .74,1.08'], R: [0.62, '.1,0 .1,1', '.06,.02 .54,.1 .52,.44 .12,.52! .62,1'], S: [0.58, '.54,.14 .3,0 .05,.2 .2,.43 .46,.56 .53,.82 .28,1 .03,.86'],
    T: [0.64, '.01,.04 .64,0', '.33,.02 .32,1'], U: [0.67, '.08,0 .08,.72 .33,1 .6,.7 .62,0'], V: [0.64, '.03,0 .33,1! .63,0'], W: [0.94, '.03,0 .23,1! .47,.3! .7,1! .92,0'], X: [0.66, '.05,0 .61,1', '.61,0 .04,1'], Y: [0.62, '.03,0 .31,.48! .61,0', '.31,.48 .29,1'], Z: [0.6, '.05,.03 .56,.02! .04,.97! .6,.98'],
    '×': [0.68, '.05,.25 .64,.93', '.62,.23 .04,.95'], '+': [0.68, '.34,.15 .35,.91', '0,.54 .68,.51'], 2: [0.6, '.05,.25 .16,.04 .4,0 .55,.2 .46,.46 .24,.72 .03,.97! .61,.95'],
  };
  /* a line of writing in the middle of x, y (its foot). size: height of a letter. o: fat, wob how badly, most the width it has to fit in, end: from this letter on he runs out of board.
     what comes back can be filled as a whole, or written: run(u) draws the first share u of it and tells where the chalk is */
  const FLAT = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, NOWHERE = { beginPath() {}, lineTo() {}, moveTo() {}, quadraticCurveTo() {}, bezierCurveTo() {}, closePath() {}, fill() {}, getTransform: () => FLAT };      // to ask where the chalk is without drawing
  /* what moves but does not bend is painted once and stamped, one picture for every color it can have. cel(list, colors, draw(g, color), box, zoom) -> { color: picture }. They go on a list, and are let go with the scene */
  const cel = (list, colors, draw, box, zoom = 1.2, still = true) => { const o = {}; for (const c of colors) for (const which of TONES) list.push(o[c + which] = Object.assign(F.sprite((g) => dyed(which, () => draw(g, c)), box, { still, zoom }), { pot: which })); return (c) => o[c + pot]; };
  function scrawl(text, x, y, size, sd, o = {}) {
    const R = rnd(sd), fat = (o.fat || 0.21) * size, wob = o.wob === undefined ? 1 : o.wob, n = text.length, G = []; let X = 0;
    [...text].forEach((ch, i) => {
      if (ch === ' ') { X += size * 0.42; return; } const a = ABC[ch]; if (!a) return; const late = o.end !== undefined && i >= o.end ? (i - o.end + 1) / (n - o.end) : 0, k = size * (1 + 0.07 * wob * (R() - 0.5)) * (1 - late * 0.34), rot = (R() - 0.5) * 0.13 * wob + late * 0.12, dy = (R() - 0.5) * size * 0.1 * wob + late * late * size * 0.06;
      G.push({ x: X, k, w: a[0] * k * (1 - late * 0.1), rot, dy, s: a.slice(1) }); X += (a[0] + 0.25) * k * (1 - late * 0.24);
    });
    const W = X - size * 0.25, z = Math.min(1, (o.most || 1e9) / W), S = []; let total = 0;
    for (const q of G) for (const str of q.s) {
      const c = Math.cos(q.rot), d = Math.sin(q.rot), P = str.split(' ').map((v) => { const hard = v.endsWith('!'), [u, w] = v.replace('!', '').split(',').map(Number), px = u * q.k, py = (w - 1) * q.k; return { x: x - W * z / 2 + (q.x + c * px - d * py) * z, y: y + (q.dy + d * px + c * py) * z, c: hard }; });
      P.forEach((v, i) => { v.w = fat * z * (i === 0 ? 0.92 : i === P.length - 1 ? 0.8 : 1.06) * (0.9 + 0.2 * R()); });
      const pts = BT.Ink.sample(P, false, 3); let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const b = brush(P.map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)},${v.w.toFixed(1)}${v.c ? '!' : ''}`).join(' '), { seed: sd + S.length * 3 + 1 }); S.push({ b, pts, len: len + size * 0.35, at: total }); total += len + size * 0.35;
    }
    const whole = merge(...S.map((q) => q.b));
    return { x0: x - W * z / 2, x1: x + W * z / 2, y, size, high: size * z,
      fill(g, color) { whole.fill(g, color); },
      run(g, u, color) {
        const D = u * total; let tip = S[0].pts[0], down = false; if (!g) g = NOWHERE;
        for (const q of S) { if (D < q.at) break; const k = clamp((D - q.at) / (q.len - size * 0.35)); if (k >= 1) { q.b.fill(g, color); tip = q.pts[q.pts.length - 1]; const nx = S[S.indexOf(q) + 1], gap = clamp((D - q.at - q.len + size * 0.35) / (size * 0.35)); if (nx) tip = [lerp(tip[0], nx.pts[0][0], gap), lerp(tip[1], nx.pts[0][1], gap) - Math.sin(gap * Math.PI) * size * 0.12]; down = false; continue; } const m = Math.max(2, Math.ceil(k * q.pts.length)); line(g, q.pts.slice(0, m).filter((_, i) => i % 3 === 0 || i === m - 1), color); tip = q.pts[m - 1]; down = true; }
        return { x: tip[0], y: tip[1], down };
      } };
  }

  /* ================================================================ BOARD
     What counts today is on the board, in his chalk: whatever the rules call it (the sign with the icon 'board'). After every GO! he rolls over and writes another one.
     When it gets worse he pulls the screen down in front of the rest of it. Nothing else hangs there, nothing lies on the ledge */
  let B = null; const now = { text: 'WHATEVER', was: null, t0: -99 };
  /* the strip between the bar with his health in it and his hair. h: how high it is, k: how big a letter may be in it, w: how wide a line, from the thumb on one side to the thumb on the other, but never off the board */
  const FOOT0 = -313, CAP = 37, room = () => { const v = Stage.view; if (v.side) return beside(v); const h = FOOT0 - v.t - 3, k = Math.min(1, h / CAP); return { foot: FOOT0, h, k, w: 2 * Math.min(v.r - 17 / v.s, 284) / k }; };
  /* across what the rules say of him hangs right under his name, on a phone in two lines, and the page or a notch ends the board: so the strip begins below the one and ends before the other. On a phone his hair may stand in it */
  const beside = (v) => { const foot = v.short ? -306 : FOOT0, two = v.short && v.hero[2] < 380 * v.z, h = foot - v.t - (v.short ? (two ? 38 : 24) : 22) * v.z / v.s - 3, k = Math.min(1, h / CAP), far = Math.min(v.r, -v.l, Math.abs((v.flip ? v.pr : v.pl) - v.cx) / v.s) - 14; return { foot, h, k, w: 2 * Math.min(far, 284) / k }; };
  /* he runs out of board at the end of a long line. Never in a sum: what it is worth has to be as big as the rest */
  const said = (text) => { const w = Math.round(room().w), id = text + w; return B[id] || (B[id] = scrawl(text, 0, 0, CAP, 240400 + text.length * 60, { most: w, end: text.length > 12 && !/\d$/.test(text) ? text.length - 3 : undefined, fat: 0.25 })); };
  /* while the fight with him is on the words are drawn together with him and not with the room: the room is painted once when the lamp leaves it, and he may be in the middle of a word.
     wall: whoever painted the room last put them on it. So they are never there twice, and never gone while a page is turned (then there is no sign for a moment) or after the last one */
  let wall = true; const fight = () => { const run = BT.Game && BT.Game.run, D = run && run.duel, S = BT.Board && BT.Board.state; return D && D.foe && D.foe.subject === 'kyle' && !D.over && S ? S : null; };
  const live = () => { const S = fight(); return (S && (S.signs || []).find((v) => v.icon === 'board' && v.text)) || null; };
  function read(t) { const q = live(); if (q && q.text !== now.text) { now.was = now.text; now.text = q.text; now.t0 = t; } }
  /* the caption. While he is at it the old one goes from right to left under his sleeve, then the new one comes from left to right out of his chalk.
     seconds from the moment the rule changed */
  const WRITE = { reach: 0.15, wiped: 0.46, start: 0.55, done: 1.12, back: 1.36 };
  /* where the foot of the words is (a small line hangs in the middle of the strip, clear of his hair), and how big they are. edge: as far out as he has to wipe */
  const strip = (N) => { const { foot, h, k } = room(); return { y: foot - (h - N.high * k) / 2, k }; }, edge = () => Math.max(236, said(now.was || now.text).x1 * room().k + 14);
  const hung = (g, N, fn) => { const q = strip(N); at(g, 0, q.y, 0, q.k, fn); };
  /* where his hand is on the board: {x, y, k 0..1 how much of him is at it, wipe} or null */
  function hand(t) {
    const u = t - now.t0, W = WRITE; if (!now.was || u < 0 || u >= W.back) return null;
    const N = said(now.text), q = strip(N), mid = q.y - N.high * 0.45 * q.k, far = edge(), k = smooth(0, W.reach, u) * (1 - smooth(W.done, W.back, u));
    if (u < W.start) { const v = clamp((u - W.reach) / (W.wiped - W.reach)); return { x: u < W.wiped ? lerp(far - 16, -far + 20, v * v * (3 - 2 * v)) : lerp(-far + 20, N.x0 * q.k, (u - W.wiped) / (W.start - W.wiped)), y: mid + Math.sin(v * 21) * 7, k, wipe: u < W.wiped + 0.02 }; }
    const tip = N.run(null, clamp((u - W.start) / (W.done - W.start))); return { x: tip.x * q.k, y: q.y + tip.y * q.k, k, wipe: false };
  }
  function words(g, t) {
    const u = t - now.t0, W = WRITE, N = said(now.text); if (!now.was || u < 0 || u >= W.done) return hung(g, N, () => N.fill(g, C.chalk));
    if (u < W.wiped) {
      const x = u < W.reach ? 999 : hand(t).x - 6; g.save(); g.beginPath(); g.rect(-600, -440, 600 + x, 300); g.clip(); hung(g, said(now.was), () => said(now.was).fill(g, C.chalk)); g.restore();
      if (u > W.reach) for (let i = 0; i < 9; i++) { const v = clamp((u - W.reach) / (W.wiped - W.reach)), born = i / 9, a = (v - born) * 1.6; if (a <= 0 || a >= 1) continue; const px = lerp(edge() - 16, -edge() + 20, born * born * (3 - 2 * born)) + 14 * F.hash(i * 3), py = -300 + a * a * 90; g.fillStyle = C.chalk; for (let j = 0; j < 4; j++) g.fillRect(px + 16 * F.hash(i * 7 + j), py + 18 * F.hash(i * 5 + j * 3), 3.4 * (1 - a), 3.4 * (1 - a)); }
    } else if (u >= W.start) hung(g, N, () => N.run(g, (u - W.start) / (W.done - W.start), C.chalk));
  }
  /* and what it does to the rest of him: the chair rolls along, the eyes go with it, the foot has to come off your page */
  /* he writes with it between thumb and first finger. TURN: how the hand is turned, LONG: how much of the chalk is ahead of the two tips, WRIST: where that puts the end of his arm, seen from the point of the chalk */
  const TURN = -0.6, LONG = 34, WRIST = [78, 62];
  function scribble(p, t, s) {
    const h = /hurt|dread|dying|roar|crossed|attack/.test(s.mood) ? null : hand(t); if (!h) return; const k = h.k, roll = h.x * (s.calm ? 0.1 : 0.36), m = (key, v) => { p[key] = mix(p[key], v, k); };
    m('roll', roll); m('rock', -0.1); m('y', 6); m('x', 0); m('turn', clamp(h.x / 236, -1, 1) * 0.12); m('foot', 0); m('lead', [clamp((h.x - roll) / 130, -1, 1), -1, 1]); m('open', [1, 1]); m('sq', [0, 0]); m('brow', [[14, 0], [12, 0]]); m('mouth', { w: 25, l: 2, r: -5, top: 3, open: 3, skew: 0.8, tooth: 0, grit: 0, tongue: 0, lip: 7 }); m('blep', 1); m('hair', 0.1); m('shades', [2, -84, -0.06]);
    if (k > 0.3) { p.Rb = 0; p.chalk = h.wipe ? 0 : 1; p.wipe = h.wipe ? 1 : 0; } p.Rf = h.wipe ? H.fist : PINCH; p.busy = k; m('Rk', 1); m('Rw', h.wipe ? 0.5 : -0.1); m('handle', 0); const q = seat(t, p); m('R', h.wipe ? [h.x - roll + 6, h.y + 22] : [(h.x - X0 - SEAT[0] - q.roll) / q.z + X0 + WRIST[0], (h.y - 30 - SEAT[1]) / q.z + 30 - 5 * q.rock + WRIST[1]]);
  }
  /* THE BOARD. Long after the last bell, and somebody has forgotten him here. There is one light, out in the yard, and it comes in through the window behind us and lies on the board, with the sill, and with whoever sits on it.
     Three depths: the board with what he has left on it; the wall beside it, with the lady whose class this is and her rules; and in front of all of it, him.
       L.board L.film   in ink      + Dusk: the same, and the light has its colour      + Full: the room in all of its colours */
  const spot = (x, y) => [x + 0.16 * (y + 170), y + 0.1 * (x + 190)];      // what is square in the window is not square on a wall
  const pane = (x0, y0, x1, y1, o) => blot([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => `${spot(x, y).map((v) => v.toFixed(1)).join(',')}!`).join(' '), Object.assign({ rough: 1.6, step: 7 }, o));
  function light(g) {
    const P = []; for (let i = 0; i < 4; i++) for (const [y0, y1] of [[-470, -318], [-306, -196]]) P.push(pane(-392 + i * 96, y0, -392 + i * 96 + 84, y1)); merge(...P).fill(g, C.lit);
    for (let i = 0; i < 4; i++) { const x = -392 + i * 96 + 84, a = spot(x, -480), b = spot(x, -190); feather(`${a[0]},${a[1]} ${b[0]},${b[1]}`, { n: 34, len: [8, 16 + i * 15], w: 7, dir: Math.PI, flat: 1 }).fill(g, C.ink); }      // the further from the window, the thinner it gets
    { const a = spot(-400, -194), b = spot(-20, -194); brush(`${a[0]},${a[1]},3 ${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2},6 ${b[0]},${b[1]},1`, { rough: 1.2, dry: 0.25 }).fill(g, C.lit); }
  }
  /* somebody who sits on the window sill at this hour, and looks in. Only the tail is never quite still */
  function visitor(g, t) { const [x, y] = spot(-196, -196), w = Math.sin(t * 0.9) * 0.6 + Math.sin(t * 2.3) * 0.4; at(g, x, y, 0.1, 1.06, () => { R.cat.fill(g, C.ink); line(g, [[16, -6, 8], [34, -3, 7.4], [43 + w * 2, -17 - w * 3, 6.6], [37 + w * 6, -34 - w * 3, 4]], C.ink); }); }
  /* she is at home with a cold, and she can feel it. eyes 0: only what they have hung up of her */
  function lady(g) { at(g, -347, -214, -0.05, 1, () => {
    form('-31,-42! 31,-43! 32,42! -31,43!', { w: [2, 4], rough: 0.7 }).draw(g, C.wall, C.faint); form('-23,-34! 23,-35! 24,34! -23,35!', { w: [1, 2], rough: 0.5 }).draw(g, C.faint, C.ink);
    blot('-9,-30 0,-35 9,-30 8,-22! 17,-16 18,2 12,8! 12,-8 0,-12 -12,-8! -12,8! -18,2 -17,-16 -8,-22!', { rough: 0.6 }).fill(g, C.ink); blot('-23,35! -20,22 -6,17! 6,17! 20,22 24,34!', { rough: 0.6 }).fill(g, C.ink); brush('-5,13,1.6 0,11.4,2.6 6,13.4,1.4', { rough: 0.2 }).fill(g, C.ink); for (const x of [-6, 6]) { dot(g, x, 0, 6, 5.4, C.ink); dot(g, x, 0, 4, 3.6, C.pale); dot(g, x + 2.2, 0.6, 1.7, 1.9, C.ink); }
  }); }
  function paintBoard(g, v) {
    seed(240100); g.fillStyle = C.ink; g.fillRect(-520, -540, 1040, 1700); for (const d of [-1, 1]) { g.fillStyle = C.wall; g.fillRect(d > 0 ? 312 : -520, -540, 208, 514); }
    // it has been wiped before, with a sleeve
    for (const [q, n, w] of [['-296,-334,12 -120,-329,34 90,-335,36 296,-328,18', 9, 1.8], ['-60,-286,8 90,-298,26 297,-280,20', 8, 2.2], ['60,-232,8 190,-214,40 296,-226,22', 9, 2.4], ['-290,-96,10 -160,-64,30 -40,-90,12', 7, 2.2], ['110,-70,8 190,-84,26 296,-66,12', 7, 2.2]]) bristles(q, { n, w }).fill(g, C.dim);
    light(g);
    // her wall: a cupboard nobody has the key for, she herself, and on the other side her rules, all three of them
    hatch('314,-540! 420,-540! 420,-20! 314,-20!', { a: 1.2, s: 9, w: 1.8, fray: 40, dash: 70 }).fill(g, C.dim);
    lady(g); at(g, 349, -222, 0.06, 1, () => { form('-29,-44! 30,-42! 29,44! -28,42!', { w: [1.6, 4], rough: 0.8 }).draw(g, C.faint, C.ink); for (let i = 0; i < 3; i++) { say(g, String(i + 1), -17, -25 + i * 26, 22, 0, C.ink); brush(`-6,${-28 + i * 26},1 8,${-29 + i * 26},4 22,${-27 + i * 26},1`, { rough: 0.6 }).fill(g, C.ink); brush(`-26,${-19 + i * 26},2 -4,${-25 + i * 26},5 26,${-29 + i * 26},3`, { rough: 1, dry: 0.2 }).fill(g, C.ink); } });
    at(g, -346, -36, 0.09, 1, () => { brush('-5,-122,5 1,-112,8 2,-60,9 1,-10,8 -6,0,5', { rough: 0.6 }).fill(g, C.ink); brush('-8,-121,2 -3,-110,3.4 -2,-60,3.6 -3,-12,3 -9,-2,1.6', { rough: 0.5 }).fill(g, C.faint); for (const y of [-96, -26]) for (const d of [0, 1]) { dot(g, 12, y - 6 + d * 13, 6.4, 6.4, C.ink); dot(g, 11, y - 6.6 + d * 13, 4, 4, C.faint); } });      // his board. That one he can write his name on
    for (const [x, y, r] of [[344, -46, 13], [366, -40, 10], [352, -64, 11]]) { dot(g, x, y, r + 2, r + 2, C.ink); hatch(Array.from({ length: 8 }, (_, i) => `${(x + Math.cos(i * 0.785) * r * (i % 2 ? 1 : 0.86)).toFixed(1)},${(y + Math.sin(i * 0.785) * r).toFixed(1)}!`).join(' '), { a: 0.7, s: 3.6, w: 2, fray: 3 }).fill(g, C.faint); }
    for (const d of [-1, 1]) { form(d > 0 ? '298,-540! 313,-540! 314,-10! 299,-10!' : '-298,-540! -313,-540! -314,-10! -299,-10!', { w: [2, 5], rough: 1 }).draw(g, pot === 'full' ? C.post : C.ink, C.ink); if (pot !== 'full') brush(d > 0 ? '300,-540,2.4 300.6,-200,3.4 300,-12,2' : '-311,-540,3.4 -312,-220,5 -311.4,-12,3', { rough: 1, dry: 0.16 }).fill(g, d > 0 ? C.faint : C.post); }
    // what he has left of what he knows. He has got his own name wrong
    if (v.r > 270) { const z = v.r < 330 ? 0.7 : 1; at(g, v.r < 330 ? v.r - 43 : 252, -160, 0, z, () => { R.next.fill(g, C.faint); R.name.fill(g, C.faint); brush('-22,-36,3 -10,-47,4.4 4,-45,5 7,-32,5 -5,-21,4.4 -7,-10,2.4', { rough: 0.8, dry: 0.1 }).fill(g, C.faint); dot(g, -7, 1, 3, 3, C.faint); }); }      // (a laptop shows no more of the board than he covers)
    // the ledge: three pieces of chalk, and an eraser that is brand new
    form('-520,-27! 520,-27! 520,-8! -520,-8!', { w: [2.4, 5], rough: 0.9, shade: 1.57 }).draw(g, pot === 'full' ? C.cloth : C.ink, C.ink); if (pot !== 'full') brush('-520,-26,3 -200,-27,4.6 120,-26,3.4 520,-27,2', { rough: 1, dry: 0.12 }).fill(g, C.post); g.fillStyle = C.ink; g.fillRect(-520, -9, 1040, v.b + 60); plank(g);
    for (const [x, w, r] of [[222, 24, 0.04], [254, 14, -0.16], [281, 9, 0.1]]) at(g, x, -32, r, 1, () => form(`${-w / 2},-4! ${w / 2},-4! ${w / 2 + 1},4! ${-w / 2},4!`, { w: [1.4, 2.6], rough: 0.4 }).draw(g, C.chalk, C.ink));
    at(g, -262, -37, -0.03, 1, () => { form('-25,-3! 25,-4! 26,9! -25,9!', { w: [1.8, 4], rough: 0.7 }).draw(g, C.pale, C.ink); form('-23,-15! 23,-16! 25,-3! -25,-2!', { w: [2, 4], rough: 0.6 }).draw(g, pot === 'full' ? C.post : C.ink, C.ink); brush('-22,-15,1 0,-16,2.4 22,-16,1', { rough: 0.3 }).fill(g, C.pale); for (const x of [-13, 0, 13]) brush(`${x},-1,1.6 ${x + 1},8,1.6`, { rough: 0.3 }).fill(g, C.ink); });
  }
  /* MOVIE DAY. The last resort of every substitute there ever was. Somebody has switched off the light: what there is of it comes out of the projector now, it burns a hole with round corners into the dark, and in the middle of it stands
     his shadow. It has more hair than he has, and worse intentions.   e 0..1 the screen comes down in front of the board and bounces */
  const TOP = -304, FOOT = -36, SCREEN = 288, CUT = () => Math.min(262, Stage.view.r - 12);
  const clatter = (e) => (e >= 1 ? 1 : e < 0.62 ? Math.pow(e / 0.62, 2) : 1 - 0.13 * Math.sin((e - 0.62) / 0.38 * Math.PI));
  function paintFilm(g, v) {
    const w = CUT(), h0 = TOP + 13, h1 = FOOT - 8; seed(240500); g.fillStyle = C.ink; g.fillRect(-520, -540, 1040, 1700); g.fillStyle = C.dim; g.fillRect(-SCREEN, TOP, SCREEN * 2, FOOT - TOP);
    for (const d of [-1, 1]) feather(`${d * (SCREEN + 2)},${TOP} ${d * (SCREEN + 2)},${FOOT}`, { n: 34, len: [8, 26], w: 7, dir: d > 0 ? Math.PI : 0, flat: 1 }).fill(g, C.ink);
    blot(`${-w + 26},${h0} 0,${h0 - 2} ${w - 26},${h0} ${w - 5},${h0 + 7} ${w},${h0 + 28} ${w + 2},-170 ${w},${h1 - 26} ${w - 6},${h1 - 6} ${w - 28},${h1} 0,${h1 + 2} ${-w + 28},${h1} ${-w + 6},${h1 - 6} ${-w},${h1 - 26} ${-w - 2},-170 ${-w},${h0 + 28} ${-w + 5},${h0 + 7}`, { rough: 1.6, step: 6 }).fill(g, C.film);
    // the lamp is old: round the edge there is not much left of it
    for (const d of [-1, 1]) { feather(`${d * (w + 3)},${h0 - 4} ${d * (w + 3)},${h1 + 4}`, { n: 46, len: [14, 54], w: 9, dir: d > 0 ? Math.PI : 0, flat: 1 }).fill(g, C.dim); feather(`${d * (w + 3)},${h0 - 4} ${d * w * 0.5},${h0 - 4}`, { n: 22, len: [8, 30], w: 9, dir: Math.PI / 2 + d * 0.5, flat: 1 }).fill(g, C.dim); feather(`${d * (w + 3)},${h1 + 4} ${d * w * 0.4},${h1 + 4}`, { n: 26, len: [10, 40], w: 9, dir: -Math.PI / 2 - d * 0.5, flat: 1 }).fill(g, C.dim); }
    // it is still the bit with the numbers. It has been that for twenty minutes
    for (const [r, b] of [[206, 5]]) { g.lineWidth = b; g.strokeStyle = C.ink; g.save(); g.beginPath(); g.rect(-w + 20, h0 + 2, w * 2 - 40, h1 - h0 - 4); g.clip(); g.beginPath(); g.arc(2, -176, r, 0, TAU); g.stroke(); g.restore(); }
    brush(`${-w + 8},-176,1.6 ${-w * 0.5},-177,4 0,-176,3`, { rough: 0.7 }).fill(g, C.ink); brush(`${w - 8},-175,1.6 ${w * 0.5},-176,4 0,-176,3`, { rough: 0.7 }).fill(g, C.ink); dot(g, w - 34, h0 + 30, 7, 7, C.ink);
    // the case of the screen, the bar at its foot and the ring one pulls it with
    blot(`${-SCREEN - 10},${TOP - 7}! ${SCREEN + 10},${TOP - 7}! ${SCREEN + 10},${TOP + 5}! ${-SCREEN - 10},${TOP + 5}!`, { rough: 0.8 }).fill(g, C.ink); brush(`${-SCREEN - 8},${TOP + 3},2 0,${TOP + 4},3.4 ${SCREEN + 8},${TOP + 3},1.6`, { rough: 0.8 }).fill(g, C.faint); bar(g, FOOT); plank(g);
    // behind it, where it was dark before: what has come off the reel. Nobody has noticed
    for (const [q, k] of [['330,-330,15 352,-262,16 340,-206,16 326,-160,15 338,-112,16 372,-92,15 398,-60,14', 1], ['392,-330,12 376,-270,13 392,-214,13 414,-170,12', 0]]) { brush(q, { rough: 0.5 }).fill(g, k ? C.far : C.dim); const s = BT.Ink.sample(q.split(' ').map((a) => { const [x, y] = a.split(','); return { x: +x, y: +y, w: 1 }; }), false, 9), N = BT.Ink.normals(s, false); g.fillStyle = C.ink; s.forEach((a, i) => { for (const d of [-1, 1]) at(g, a[0] + N[i][0] * d * 5.4, a[1] + N[i][1] * d * 5.4, Math.atan2(N[i][1], N[i][0]), 1, () => g.fillRect(-1.3, -2, 2.6, 4)); }); }
  }
  /* the front of her desk. One sees it when one lifts the page: it is where they all stuck it */
  const plank = (g) => { for (const q of ['-520,16,2 -120,12,4 260,15,3 520,12,2', '-250,20,1 -251,120,3 -249,230,.6', '262,20,1 261,110,3 263,220,.6']) brush(q, { rough: 1, dry: 0.2 }).fill(g, C.far); hatch('-236,26! 248,26! 248,250! 120,190 0,214 -120,186 -236,240!', { a: 1.52, s: 15, w: 1.6, fray: 60, dash: 80 }).fill(g, C.dim); for (const [x, y, r] of [[-176, 44, 9], [-96, 58, 7], [34, 40, 8], [118, 62, 10], [196, 42, 7]]) { dot(g, x, y, r + 2, r, C.ink); dot(g, x, y, r, r * 0.78, C.far); dot(g, x - 3, y - 2, 2.4, 1.6, C.faint); } };
  const bar = (g, y) => { form2(g, -SCREEN - 6, y - 4, SCREEN + 6, y + 9, C.ink); form2(g, -SCREEN, y - 1, SCREEN, y + 5, C.pale); };
  const form2 = (g, x0, y0, x1, y1, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x0, y0); g.lineTo(0, y0 + 1.4); g.lineTo(x1, y0 - 0.6); g.lineTo(x1 - 1, y1); g.lineTo(10, y1 + 1.2); g.lineTo(x0 + 1, y1 - 0.4); g.fill(); };
  function buildRoom() {
    seed(240700); R = { wet: blot(F.star(19, 78, 108, 31), { rough: 2 }), zag: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => 46 * F.hash(i * 7 + 3)), next: scrawl('NEXT', 0, -62, 20, 240340, { fat: 0.2, wob: 0.9 }), name: scrawl('KLYE', 0, 64, 27, 240300, { fat: 0.2, wob: 1.5 }),
      cat: blot('-22,1! -22,-12 -17,-30 -14,-42 -17,-50 -18,-66! -9,-60 1,-60 11,-66! 11,-50 7,-42 14,-30 21,-12 22,1!', { rough: 0.7 }) };
    for (const [k, draw] of [['board', paintBoard], ['film', paintFilm]]) for (const [n, which] of [['', 'bare'], ['Dusk', 'dusk'], ['Full', 'full']]) L[k + n] = Stage.layer((g, v) => dyed(which, () => draw(g, v)), 0.6);
  }
  /* s.flood. Up to 0.3, and all of it by 0.15, because the game may stop there, one single thing in the room gets its colour back: the light. After that nothing, until the last blow: then all the rest of it, his own colours too, breaks
     out of his face and over everything. fn paints once with the pot it is given; only while it runs is anything painted twice */
  const soaked = (s) => clamp(((s.flood || 0) - 0.36) / 0.6);
  function twice(g, s, fn) {
    const k = soaked(s); if (k < 1) dyed('bare', fn); if (k <= 0) return; if (k >= 1) return dyed('full', fn);
    g.save(); g.translate(0, -180); R.wet.clip(g, (x, y, o) => { const z = 0.4 + 7 * k * (0.35 + 0.65 * k); o[0] = x * z; o[1] = y * z; }); g.translate(0, 180); dyed('full', fn); g.restore();
  }
  function one(g, k, s) {
    const f = smooth(0.02, 0.15, s.flood || 0); if (pot === 'full') return lay(g, L[k + 'Full']); if (f >= 1) return lay(g, L[k + 'Dusk']); lay(g, L[k]); if (f <= 0) return;
    const X = lerp(-430, 500, f); g.save(); g.beginPath(); g.moveTo(-600, -720); R.zag.forEach((z, i) => { const y = -480 + i * 51; g.lineTo(X + z, y); g.lineTo(X + z + 9, y + 51); }); g.lineTo(-600, 80); g.closePath(); g.clip(); lay(g, L[k + 'Dusk']); g.restore();
  }
  function movie(g, t, s) {
    const e = clamp(s.enraged); if (e < 1) { one(g, 'board', s); visitor(g, t); } if (e <= 0) return; const y1 = lerp(TOP, FOOT, clatter(e)), on = e > 0.7, p = act(t, s), z = p.size * (1.26 + 0.14 * p.gloom), w = CUT();
    if (e >= 1) one(g, 'film', s); else {
      if (on) { g.fillStyle = C.ink; g.fillRect(-520, -540, 520 - SCREEN, 545); g.fillRect(SCREEN, -540, 520 - SCREEN, 545); }
      g.save(); g.beginPath(); g.rect(-SCREEN, TOP - 9, SCREEN * 2, y1 - TOP + 9); g.clip(); one(g, 'film', s); g.restore(); bar(g, y1);
    }
    if (!on) return;
    g.save(); g.beginPath(); g.rect(-SCREEN, TOP + 5, SCREEN * 2, y1 - TOP - 8); g.clip();
    if (!s.calm) for (let i = 0; i < 2; i++) { const h = Math.floor(t * 4 + i * 0.5) * 7 + i * 31, x = (w - 30) * F.hash(h); line(g, [[x, TOP + 8, 0.8], [x + 3 * F.hash(h + 1), -170, 3.2], [x + 5 * F.hash(h + 2), FOOT - 6, 0.6]], C.ink); }       // it has been shown before
    g.translate(p.hx + SEAT[0] + p.roll * 0.4 - 12 + 3 * Math.sin(t * 0.9), p.hy + SEAT[1] - 6 + 2 * Math.sin(t * 1.3)); g.rotate(p.turn * 0.6); g.scale(z, z); K.shadow.fill(g, C.ink, (x, y, o) => { const r = Math.hypot(x, y + 10), d = clamp((r - 100) / 70), w = 1 + d * 0.07 * Math.sin(t * 2.4 + Math.atan2(y, x) * 5); o[0] = x * w; o[1] = y * w; }); g.restore();
    if (Stage.view.l < -330) { const b = t % 4.1 < 0.16 ? 0.15 : 1, a = clamp(s.look.x / 300, -1, 1); for (const x of [-353, -339]) { dot(g, x, -214, 6.4, 6.2 * b, C.pale); dot(g, x + 2.4 + a, -213, 2.5, 2.7 * b, C.ink); } }       // she is still there
  }
  function classroom(g, t, s) {
    read(t); wall = !fight(); const hp = s.hp === undefined ? 1 : s.hp;
    for (const [n, due] of [['film', s.enraged > 0 || hp < 0.7], ['filmDusk', hp < 0.34], ['filmFull', hp < 0.34]]) if (due && L[n].dirty) { L[n].paint(); break; }       // a picture nobody needs yet is painted in a quiet moment before that, and one at a time
    twice(g, s, () => { movie(g, t, s); if (wall) words(g, t); });
  }

  /* ================================================================ KYLE */
  /* two bones. from the shoulder to where the hand is; side 1 bends the elbow clockwise, -1 the other way, 0 is a straight arm. Too far away: the arm gets longer, he does not care */
  function elbow(sx, sy, hx, hy, side, a = 140, b = 117) {
    const dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 1, k = Math.max(1, d / (a + b - 1)), A = a * k, D = clamp((A * A - b * b * k * k + d * d) / (2 * d), -A, A), h = Math.sqrt(Math.max(0, A * A - D * D)) * side;
    return [sx + dx / d * D - dy / d * h, sy + dy / d * D + dx / d * h];
  }
  /* the dark side of a limb, one clean edge from end to end. A limb that lies along the light has none, so it can never jump from one side to the other.
     joint: the limb begins with a round joint, and there it begins as a point: an elbow is lit all the way round, or it looks snapped off */
  function lee(g, s, N, off, joint = 0) {
    let a = 0; for (const n of N) a += (n[0] + n[1]) * 0.7; a /= N.length; const n = s.length - 1, d = a > 0 ? 1 : -1, e = lerp(0.56, off, smooth(0, 0.3, Math.abs(a))), z = Math.max(1, Math.min(n * 0.6, joint / 6)), E = (i) => (joint ? lerp(0.6, e, smooth(0, 1, i / z)) : e), P = (i, k, l) => g.lineTo(s[i][0] + N[i][0] * s[i][2] * k * d - N[i][1] * l, s[i][1] + N[i][1] * s[i][2] * k * d + N[i][0] * l);
    g.fillStyle = C.ink; g.beginPath(); if (!joint) P(0, e, -30); for (let i = 0; i <= n; i++) P(i, E(i), 0); P(n, e, 30); P(n, 0.8, 30); for (let i = n; i >= 0; i--) P(i, 0.8, 0); if (!joint) P(0, 0.8, -30); g.closePath(); g.fill(); return d;
  }
  /* corduroy: two ribs down the lit side of a tube are enough to know the jacket by */
  function cord(g, s, N, off, joint) {
    const n = s.length, d = lee(g, s, N, off, joint), dark = pot !== 'full'; g.fillStyle = C.nap;
    for (const [u, w] of dark ? [[-0.33, 3.4], [-0.21, 2.9], [-0.09, 2.3], [0.03, 1.5]] : [[-0.3, 2.2], [-0.12, 2.2]]) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const j = i < n ? i : n * 2 - 1 - i, o = u * s[j][2] * d + (i < n ? 0.5 : -0.5) * w * (Math.sin(Math.PI * clamp(j / (n - 1) * 0.8 + 0.1)) + 0.1) * (dark ? 0.8 + 0.4 * F.hash(Math.round(u * 50) + (j >> 1)) : 1.8), x = s[j][0] + N[j][0] * o, y = s[j][1] + N[j][1] * o; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.fill(); }
  }

  /* a picture of a part of him, one for either pot: draw(g) takes the one the brush is in */
  const picture = (draw, box, zoom = 1.25, still = true) => { const q = cel(K.sprites, [0], draw, box, zoom, still); return { draw: (g) => q(0).draw(g) }; };
  function buildKyle() {
    const pic = picture; seed(241000); K = { pose: steady(POSE, SPEED), foot: tardy(2.9), lazy: follow(10), look: [gaze(15), gaze(4.4)], load: follow(7), late: [follow(8), follow(8), follow(9)], lag: [0, 0, 0], sprites: [] };
    // head space: 0,0 is between the eyes
    K.face = form('-60,-66 -76,-28 -80,8 -78,40 -70,70 -48,96 -14,108 22,106 52,92 72,64 80,34 80,0 74,-34 60,-66 0,-84', { w: [2, 6], shade: 0.6, rough: 0.6 });
    K.under = form('-60,74! -56,110 -22,130 26,128 60,106 68,74!', { w: [2, 5] }); K.underSh = blot('-80,86! -40,113 -4,118 20,112 34,94! 90,60! 90,150! -10,150! -30,130 -80,114!', { rough: 0.8 });
    K.sh = merge(blot('104,-96! 50,-72! 66,-36! 50,-6! 64,22! 48,46! 61,68! 36,92! 22,122! 120,130! 120,-90!'), feather('50,-72 64,-36 54,-6 62,22 52,46 58,68 40,92 24,118', { n: 26, len: [7, 22], w: 5, dir: 2.7, flat: 1 }));
    // eleven hairs of a beard, six of a moustache, and the zip of whatever he slept on
    K.stubble = all([[-68, 50], [-64, 65], [-56, 78], [-45, 89], [-31, 97], [-15, 101], [-53, 92], [-38, 101], [23, 101], [36, 94], [46, 84]].map(([x, y]) => `${x},${y},1 ${x - 1.4},${y + 5},3.3 ${x - 4},${y + 12},.6`), brush); K.gloom = blot('-120,-150! 120,-150! 112,22! 92,40 78,20! 60,44 40,24! 22,46 4,26! -14,46 -34,24! -52,44 -70,20! -90,38 -112,18!'); K.crease = all(['-73,17,.8 -60,23,4 -51,35,.8', '-75,31,.8 -62,38,4 -55,50,.8'], brush);
    K.hair = form('-74,40! -92,44 -106,34! -94,26 -90,14! -110,16 -126,2! -108,-4 -102,-20! -122,-22 -136,-42! -114,-42 -106,-56! -124,-68 -130,-92! -108,-82 -94,-90! -104,-110 -100,-132! -84,-114 -66,-116! -62,-134 -40,-146! -40,-128 -22,-126! -6,-144 22,-144! 14,-130 28,-122! 48,-138 74,-130! 64,-116 74,-106! 96,-112 116,-98! 102,-90 104,-76! 124,-72 134,-54! 114,-52 110,-38! 128,-26 130,-6! 112,-12 102,-2! 112,14 104,34! 92,22 78,28! 80,-6 72,-36 58,-54! 38,-62 18,-55 0,-64 -22,-55 -44,-61 -58,-50! -72,-30 -76,-4', { w: [2.4, 7], shade: 0.7, rough: 0.8, step: 5 });
    // bleached, a while ago: the roots are back, and the far side of every spike is in the dark
    K.hairSh = all(['170,-140! 113,-99! 94,-84! 128,-59! 92,-46! 124,-12! 88,-6! 102,30! 76,34! 84,62! 170,62!', '-64,-50! -46,-82! -28,-62! 1,-99! 30,-62! 47,-86! 66,-52! 40,-48! 0,-54! -30,-46!'], blot);
    K.roots = merge(blot('-64,-46! -84,-20! -76,6! -96,2! -84,24! -72,40! -58,20! -66,-20!', { rough: 0.8 }), feather('-66,36 -74,0 -66,-38 -46,-58 -20,-62 4,-62 30,-60 56,-52 74,-28 78,10', { n: 46, len: [12, 46], w: 8, dir: Math.PI, flat: 0 }));
    K.strands = all(['-88,24,1 -104,6,5 -112,-2,.6', '-86,0,1 -108,-24,6 -124,-38,.6', '-82,-30,1 -106,-58,6 -120,-82,.6', '-72,-58,1 -88,-88,6 -96,-122,.6', '-48,-72,1 -56,-104,6 -46,-138,.6', '-18,-78,1 -16,-108,6 8,-138,.6', '18,-76,1 28,-102,5 60,-126,.6', '48,-72,1 72,-92,5 104,-96,.6'], brush, { rough: 0.5 });
    K.locks = [form('-31,-66! -45,-52 -40,-38 -27,-28! -28,-43 -14,-55 -6,-64!', { w: [1.6, 4.4], rough: 0.5 }), form('10,-64! 3,-48 11,-37 24,-32! 20,-45 31,-54 37,-62!', { w: [1.6, 4.4], rough: 0.5 })];
    K.nose = form('-7,2 -9,18 -20,28 -28,40 -22,51 -8,50 2,54 14,51 27,51 32,39 23,27 12,18 9,2 0,-8', { w: [1.6, 5], shade: 0.7, rough: 0.5 }); K.noseSh = blot('6,-10! 12,16 10,34 20,44 18,60! 50,60! 40,0!', { rough: 0.6 });
    K.nostril = merge(blot('-18,46! -14,41 -6,43 -5,48 -12,49!', { rough: 0.3 }), blot('7,48! 10,42 18,41 22,46 15,49!', { rough: 0.3 })); K.tash = all(['-33,55,3.4 -40,64,.6', '-25,55,3.6 -30,65,.6', '-16,55,3.6 -19,64,.6', '15,55,3.6 18,63,.6', '25,53,3.6 31,60,.6', '34,49,3.4 42,55,.6'], brush);
    K.patch = all(['-7,0,4.4 -5,12,.6', '0,0,4.8 0,17,.6', '7,0,4.4 6,11,.6'], brush);
    // the shades. 0,0 is the bridge
    K.lens = form('-60,-16! 0,-20 60,-16! 58,6 42,21 15,19 7,4 0,-1 -7,4 -15,19 -42,21 -58,6', { w: [2, 5], rough: 0.4 }); K.glint = all(['-49,-11,.8 -38,0,6 -31,14,.8', '21,-11,.8 32,0,6 39,14,.8'], brush);
    // body
    K.chair = form('-88,-10! -96,-70 -92,-124 -80,-170 -72,-226 0,-240 72,-226 80,-170 92,-124 96,-70 88,-10!', { w: [2, 5], shade: 0.8, rough: 0.8 });
    // the back of it, for when he would rather not be here
    K.shell = form('-104,40! -122,-50 -124,-116 -108,-146 -60,-156 0,-153 60,-156 108,-146 124,-116 122,-50 104,40!', { w: [3, 9], shade: 0.8, rough: 0.9 }); K.shellSh = blot('140,-160! 92,-150 74,-100 86,-50 70,0 82,50! 160,50!', { rough: 1.2 }); K.shellLn = brush('-84,38,1 -99,-46,4 -102,-106,5 -91,-129,4 -50,-137,3 0,-134,4 50,-137,3 91,-129,4 102,-106,5 99,-46,4 84,38,1', { rough: 0.6 });
    // it is a boss's chair: brass nails, and something to put your arms on
    { const nails = [[104, 16], [109, -12], [112, -40], [115, -68], [116, -96], [112, -122]].flatMap(([x, y]) => [[x, y], [-x, y]]).concat([[-34, -146], [0, -144], [34, -146]]), knob = (r) => merge(...nails.map(([x, y], i) => blot(Array.from({ length: 6 }, (_, j) => `${(x + Math.cos(j * 1.047 + i) * r).toFixed(1)},${(y + Math.sin(j * 1.047 + i) * r).toFixed(1)}`).join(' '), { rough: 0.2, step: 2 }))); K.nails = knob(4.4); K.nailsIn = knob(2.6); }
    K.arms = [-1, 1].map((d) => ['106,-34! 142,-40! 134,20! 98,44!', '100,-58 128,-68 160,-64 174,-51 168,-38 140,-33 100,-34'].map((q) => form(q.split(' ').map((v) => { const h = v.endsWith('!'), [x, y] = v.replace('!', '').split(','); return `${x * d},${y}${h ? '!' : ''}`; }).join(' '), { w: [2.2, 6], shade: 0.8, rough: 0.5 }))); K.armHi = [-1, 1].map((d) => brush(`${d * 118},-57,1 ${d * 138},-60,4.4 ${d * 156},-55,1`, { rough: 0.3 }));
    K.shellNap = feather('-122,40 -124,-50 -125,-116 -108,-148 -60,-158 0,-155 60,-158', { n: 40, len: [10, 34], w: 5, dir: -0.5, flat: 1 }); K.shellHi = brush('-86,-112,1 -90,-70,7 -84,-26,1', { rough: 0.5 }); K.shellRim = brush('96,-146,4 114,-128,11 119,-92,11 114,-44,11 104,2,10 98,40,8', { rough: 0.6 });
    K.tee = blot('-66,-108! -30,-90 32,-90 72,-108! 86,60! -80,60!', { rough: 0.8 });
    K.coat = [form('-34,-116! -72,-108 -98,-78 -106,-20 -108,60! -26,60! -30,-10 -20,-66!', { w: [2.6, 7], rough: 0.8 }), form('38,-116! 78,-108 104,-78 114,-20 116,60! 42,60! 44,-10 26,-66!', { w: [2.6, 7], rough: 0.8 })];
    K.ribs = [all(['-46,-96,1 -58,-60,3 -62,-10,2.6 -60,48,.4', '-60,-94,1 -74,-58,3.4 -78,-10,3 -76,40,.4', '-76,-88,1 -88,-54,3.4 -93,-8,3 -92,52,.4'], brush, { rough: 0.6 }), all(['56,-96,.8 66,-60,2.2 70,-10,2 68,46,.4', '72,-92,.8 82,-58,1.8 87,-10,1.6 84,60,.6'], brush, { rough: 0.6 })];
    K.turn = all(['-37,-114,1 -60,-102,3 -70,-84,2.6! -51,-79,2! -56,-62,3! -38,-32,3.4 -23,-8,1', '-28,-98,.8 -19,-60,2 -21,-12,.8', '60,-104,1 75,-84,2.4! 57,-79,2! 61,-62,2.6! 46,-30,2.6 34,-8,1', '33,-98,.8 23,-60,1.6 32,-12,.8'], brush, { rough: 0.5 });
    K.hems = all(['-29,-92,1 -20,-60,2.6 -30,-10,3 -27,50,.4', '-36,-113,1.6 -72,-106,3.4 -97,-78,4 -105,-22,3.6 -107,50,.4', '40,-113,1 78,-105,2.4 101,-78,1.6'], brush, { rough: 0.6 });
    K.lapel = [form('-34,-117! -58,-104 -70,-84! -50,-78! -56,-62! -22,-6! -16,-60!', { w: [2, 5], rough: 0.6 }), form('38,-117! 62,-104 76,-84! 56,-78! 62,-62! 34,-6! 22,-60!', { w: [2, 5], rough: 0.6 })];
    K.coatSh = blot('104,-90! 94,-60 102,-30 92,0 96,60! 140,60! 140,-110!', { rough: 1 });
    /* he has been to the staff room. 0,0 is under the pot, the handle is on the right */
    K.pot = pic((g) => {
      brush('30,-80,17 72,-82,18 84,-50,17 70,-20,17 46,-18,15', { rough: 0.5, seed: 241810 }).fill(g, C.ink); brush('30,-79,8 70,-80,9 78,-50,8.4 67,-25,8 46,-23,7', { rough: 0.4, seed: 241811 }).fill(g, C.cup);
      form('-30,-76! -50,-54 -56,-26 -48,0! 0,5 48,0! 56,-26 50,-54 30,-76!', { w: [3, 8], rough: 0.5, seed: 241812 }).draw(g, C.pale, C.ink); blot('-44,-46! -20,-49 10,-45 44,-48! 49,-26 42,-6! 0,-1 -42,-6! -49,-26', { rough: 0.6, seed: 241813 }).fill(g, C.ink); brush('-37,-38,1 -41,-23,6 -35,-11,1', { rough: 0.4, seed: 241814 }).fill(g, C.pale);
      form('-34,-94! 34,-94! 31,-76! -31,-76!', { w: [2.4, 6], rough: 0.5, seed: 241815 }).draw(g, C.cup, C.ink); form('-34,-94! -50,-99! -33,-80!', { w: [2, 4], rough: 0.4, seed: 241816 }).draw(g, C.cup, C.ink);
    }, [-66, -108, 104, 16], 1.2, false);
    K.shadow = blot('-104,170! -124,110 -110,70! -142,84! -122,40! -158,38! -128,-4! -168,-26! -130,-50! -160,-84! -126,-92! -152,-130 -160,-184! -118,-160 -88,-120! -62,-168! -26,-130! 10,-176! 40,-130! 72,-164! 90,-120! 122,-158 166,-178! 154,-126 126,-90! 158,-80! 130,-40! 174,-10! 134,12! 158,56! 118,58! 126,104 108,170!', { rough: 1.6, step: 6 });
    K.trunk = pic((g) => { K.tee.fill(g, C.ink); K.coat.forEach((f, i) => { f.draw(g, C.cloth, C.ink); f.within(g, () => { if (pot === 'full') { if (i) K.coatSh.fill(g, C.ink); } else K.ribs[i].fill(g, C.nap); }); }); if (pot !== 'full') K.hems.fill(g, C.edge); K.lapel.forEach((f) => f.draw(g, C.cloth, C.ink)); if (pot !== 'full') K.turn.fill(g, C.edge); }, [-122, -132, 130, 74]);
    K.chin = pic((g) => { K.under.draw(g, C.skin, C.ink); K.under.within(g, () => K.underSh.fill(g, C.ink)); }, [-72, 60, 80, 144]);
    K.mug = pic((g) => { K.face.draw(g, C.skin, C.ink); K.face.within(g, () => { K.sh.fill(g, C.ink); K.stubble.fill(g, C.ink); }); K.crease.fill(g, C.ink); }, [-96, -100, 98, 124]);
    K.snout = pic((g) => { K.nose.draw(g, C.skin, C.ink); K.nose.within(g, () => K.noseSh.fill(g, C.ink)); K.nostril.fill(g, C.ink); line(g, [[-14, 30, 0.5], [-8, 24, 3.4], [0, 23, 0.6]], C.pale); }, [-42, -20, 46, 68]);
    K.lenses = cel(K.sprites, ['ink', 'pale'], (g, rim) => { K.lens.draw(g, C.ink, C[rim]); K.glint.fill(g, C.pale); }, [-74, -34, 74, 34], 1.5);
    buildShoe(); buildLeg();
  }
  /* the leg that goes with it. 0,0 is the knee, the ankle is at -138,23, his lap somewhere down on the right */
  function buildLeg() {
    seed(242600);
    K.leg = {
      skin: form('-142,4 -104,-4 -74,-9 -50,-13 -37,-17 -28,-25! -15,-33 2,-36 20,-32! 24,0! 14,40! -6,24 -24,20 -46,26 -72,34 -104,41 -136,43!', { w: [2.6, 7], shade: 1.2, rough: 0.6 }),
      under: blot('-144,48! -102,32 -72,25 -46,16 -24,9 -8,12 6,24 20,20! 30,70! -140,70!', { rough: 0.7 }),
      knee: brush('-34,-6,.8 -24,2.5,4.4 -11,1,.8'), hair: all(['-59,-8,3.6 -67,-20,.6', '-46,-11,3.6 -54,-23,.6', '-53,4,3.4 -62,-4,.6'], brush),
      sock: form('-143,2! -104,-6 -76,-11! -68,0 -65,16 -67,39! -88,43 -112,46 -137,47!', { w: [2.6, 7], shade: 1.2, rough: 0.6 }), rings: all([0, 1, 2, 3, 4, 5].map((i) => { const x = -11 - i * 13, y = 2 + i * 2.6; return `${-78 + x},${-15 + y},5.4 ${-69 + x},${3 + y},6.4 ${-67 + x},${21 + y},6.4 ${-70 + x},${45 + y},5.4`; }), brush, { rough: 0.4 }),
      shorts: form('-1,-43! 13,-43 34,-34 64,-15 100,9 136,40 162,70! 90,120! 44,90 14,60! 0,40 -7,16 -8,-8 -5,-28', { w: [3, 8.5], shade: 0.9, rough: 0.7 }), sh: blot('20,66! 40,40 66,46 96,72 120,104! 60,130!', { rough: 0.8 }),
      hem: brush('13,-43,3 6,-20,4.4 7,8,5 16,36,5 32,62,4', { rough: 0.4 }), seam: all(['4,-31,.8 1,-25,2.6 0,-18,.8', '-1,-11,.8 -1,-5,2.6 -1,2,.8', '0,10,.8 2,17,2.6 5,24,.8'], brush, { rough: 0.2 }),
      rim: brush('-3,-42,2 13,-42,4.4 34,-33,4 64,-14,3.4 100,10,2', { rough: 0.5 }), fold: all(['25,-24,.8 46,-8,6.5 84,18,.8', '18,-6,.8 36,14,6.5 64,34,.8'], brush, { rough: 0.5 }),
    };
  }
  /* size nine. local 0,0 is the middle of the sole, the heel is down */
  function buildShoe() {
    seed(242000);
    const sole = form('-40,86 -48,56 -40,20 -44,-14 -57,-48 -55,-84 -31,-111 6,-116 39,-103 57,-74 55,-40 42,-6 40,28 47,60 38,88 0,99', { w: [4, 11], shade: 0.8, rough: 0.7 }), inn = form('-29,75 -35,52 -28,20 -32,-16 -43,-50 -41,-78 -23,-97 6,-101 30,-90 43,-70 41,-40 30,-6 28,30 34,57 27,77 0,85', { w: [1.6, 3.4], rough: 0.6 });
    const tread = all([-90, -77, -64, -51, -38, 34, 47, 60, 73].map((y) => `-52,${y},6 -31,${y - 8},6.6! -10,${y + 6},6.6! 12,${y - 8},6.6! 32,${y + 6},6.6! 52,${y - 4},6`), brush, { rough: 0.5 }), sh = blot('70,-110! 34,-90 42,-50 22,-10 20,30 30,60 18,100! 70,110!', { rough: 1 }), rim = brush('-49,-84,1 -52,-56,5 -41,-18,4 -36,18,5 -43,52,4 -36,78,1', { rough: 0.5 });
    const plan = form('-50,-40! -4,-44 44,-46! 50,-6 47,33! 30,40! 2,41 -44,44! -48,2', { w: [2, 6], shade: 0.8, rough: 0.7 }), fold = form('30,40! 47,33! 34,25!', { w: [1.4, 3], rough: 0.3 }), gum = form('-14,-3 -11,-11 -2,-13 9,-11 15,-4 11,6 1,8 -9,6', { w: [1.6, 4], rough: 0.4 }), lines = all(['-37,-13,.6 -10,-15,3.4 38,-14,.6', '-37,0,.6 -4,-2,3.4 35,-1,.6', '-37,13,.6 -8,11,3.4 36,12,.6', '-36,27,.6 -14,26,3.4 10,26,.5'], brush, { rough: 0.4 });
    const paint = (g) => { sole.draw(g, C.sole, C.ink); rim.fill(g, C.pale); inn.draw(g, C.pale, C.ink); inn.within(g, () => { tread.fill(g, C.ink); sh.fill(g, C.ink); }); };
    const paper = (g, front) => { at(g, -1, -14, 0.09, 1.14, () => { plan.draw(g, C.pale, C.ink); if (front) { say(g, 'LESSON', 0, -14, 18, 0, C.ink); say(g, 'PLAN', -1, 9, 18, 0, C.ink); } else lines.fill(g, C.ink); fold.draw(g, C.nail, C.ink); }); at(g, 0, -62, 0.1, 1, () => { gum.draw(g, C.skin, C.ink); dot(g, -5, -5, 3, 1.8, C.pale, -0.4); }); };
    const pic = picture; K.shoe = pic((g) => { paint(g); paper(g, true); }, [-74, -130, 74, 114], 1.1, false); K.gum = gum;
    K.sole = pic(paint, [-74, -130, 74, 114], 1, false); K.plan = K.sheet = pic((g) => paper(g, true), [-66, -82, 68, 46], 1.2, false); K.palm = { x: [-48, -21, 7, 33], w: [25, 27, 27, 24], root: [-27, -32, -32, -26], tip: [24, 32, 31, 25] }; K.back = form('-60,-6 -74,-18 -78,-40 -70,-60 -42,-70 -12,-69 12,-62 30,-50 42,-33 45,-14 42,-2 -10,2', { w: [2.2, 6], shade: 1.1, rough: 0.6 }); K.backSh = blot('70,-78! 10,-78! 28,-57 38,-41 40,-22! 46,10! 70,10!', { rough: 0.5 });
    K.wrist = form('-27,23! 0,26 27,23! 26,0! 0,3 -26,0!', { w: [2.4, 6], rough: 0.5 }); K.welt = all(['-26,21,1 0,24,3.6 26,21,1', '-20,8,.8 0,10.6,2.2 20,8,.8'], brush, { rough: 0.4 }); K.stick = form('-6,-40! 6,-41! 6.6,25! -6,26!', { w: [2, 4.4], rough: 0.5 });
    K.mop = blot('-92,-70 -96,0 -88,40 -40,70 0,76 50,70 90,36 98,0 90,-66 40,-100 -30,-104', { rough: 0.6 }); K.mopLn = all(['8,-62,1 -20,-66,5 -34,-48,6 -20,-34,3 0,-40,.6', '-40,-60,1 -72,-30,8 -84,24,1', '-28,-32,1 -52,10,8 -56,60,1', '-4,-26,1 -14,20,8 -12,74,1', '20,-36,1 28,14,8 26,74,1', '30,-52,1 60,0,8 64,58,1', '34,-68,1 80,-40,7 92,18,1', '10,-78,1 30,-104,6 62,-122,1', '-14,-82,1 -28,-108,6 -30,-132,1', '-40,-76,1 -72,-94,6 -92,-118,1'], brush, { rough: 0.5 });
  }

  /* in ink the bags under them are combed out of the shadow: five strokes that hang from the lid */
  function bags(g, x, y, d) { const L = []; for (let i = 0; i < 6; i++) { const u = (i - 2.5) / 2.5, a = x + u * 21, k = 1 - u * u * 0.55; L.push([[a, y + 31 - 2 * u * u, 1], [a + d * 1.4, y + 31 + 7 * k, 3.6], [a + d * 3, y + 31 + 15 * k, 0.5]]); } F.lines(g, L, C.ink); }
  /* an eye that was up all night. d -1 the left one, 1 the right. e: open 0..1.4, ang (+ angry), sq the cheek pushes up, iris, wince, look, dizzy */
  function bulb(g, x, y, d, e, t) {
    const big = 1 + 0.14 * clamp((e.open - 0.9) / 0.4), rx = 30 * big, ry = 27.5 * big;
    // two storeys of bags
    const up = 5 * (e.sq || 0); g.fillStyle = pot === 'full' ? C.cloth : C.skin; g.beginPath(); g.moveTo(x - 28, y + 22 - up); g.quadraticCurveTo(x, y + 34 - up, x + 28, y + 22 - up); g.quadraticCurveTo(x + 18, y + 47 - up, x, y + 47 - up); g.quadraticCurveTo(x - 20, y + 47 - up, x - 28, y + 22 - up); g.fill(); line(g, [[x - 28, y + 25 - up, 0.8], [x - 13, y + 44 - up, 3.4], [x + 10, y + 46 - up, 3.6], [x + 27, y + 26 - up, 0.8]], C.ink); if (pot !== 'full') bags(g, x, y - up, d);
    if (e.glee > 0.5) { line(g, [[x - 29, y + 9, 2], [x - 16, y - 10, 8], [x, y - 16, 9.5], [x + 17, y - 10, 8], [x + 29, y + 9, 2]], C.ink); for (const q of [-1, 1]) line(g, [[x + q * 30, y + 4, 0.6], [x + q * 37, y - 4, 3], [x + q * 40, y - 13, 0.5]], C.ink); return; }
    if (e.wince > 0.5) { const k = e.wince; line(g, [[x + d * 30, y - 17 * k, 2], [x + d * 2, y - 1, 9], [x - d * 25, y + 6, 10, 1], [x, y + 10, 8], [x + d * 27, y + 19 * k, 1.6]], C.ink); line(g, [[x + d * 20, y - 24, 0.5], [x, y - 14, 3], [x - d * 20, y - 8, 0.6]], C.ink); return; }
    dot(g, x, y, rx + 3.6, ry + 3.6, C.ink); g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.clip(); g.fillStyle = C.pale; g.fillRect(x - 46, y - 46, 92, 92);
    for (const v of [[35, -1, 21, 7, 11, 3], [33, 13, 18, 15, 9, 21], [-34, 8, -21, 11, -13, 17]]) line(g, [0, 2, 4].map((i) => [x + d * v[i] * big, y + v[i + 1] * big, [4.4, 3.2, 0.8][i / 2] * (pot === 'full' ? 1 : 0.66)]), C.vein);       // they come out of the corners, however wide it is open
    const px = x + e.look.x * 16, py = y + 2 + e.look.y * 13, r = 7.6 * e.iris * (e.open > 1 ? 0.8 : 1);
    if (e.dizzy > 0.3) { const q = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 13 - t * 11 * d, k = i / 26 * 19; q.push([x + Math.cos(a) * k, y + 1 + Math.sin(a) * k * 0.92, 3.4]); } line(g, q, C.ink); } else { dot(g, px, py, r, r, C.ink); dot(g, px - r * 0.32, py - r * 0.34, r * 0.28, r * 0.28, C.pale); }
    if (e.open < 1.12) {
      const h = lerp(ry + 2, -ry - 3, e.open), a = e.ang * 9, lid = (dy) => { g.beginPath(); g.moveTo(x - 46, y - 46); g.lineTo(x + 46, y - 46); g.lineTo(x + 46, y + h - d * a * 1.3 + dy); g.quadraticCurveTo(x, y + h - 8 + dy, x - 46, y + h + d * a * 1.3 + dy); g.closePath(); };
      lid(5); g.fillStyle = C.ink; g.fill(); lid(0); g.fillStyle = e.gloom > 0.5 ? C.ink : C.skin; g.fill(); if (e.gloom > 0.5) { g.restore(); return; } line(g, [[x - 25, y + h - 9 + d * a * 0.6, 0.6], [x, y + h - 15, 3], [x + 25, y + h - 9 - d * a * 0.6, 0.6]], C.ink); if (e.open < 0.5) line(g, [[x - 20, y + h - 21, 0.5], [x, y + h - 26, 2.2], [x + 20, y + h - 21, 0.5]], C.ink);
    }
    if (e.sq > 0.05) { const b = y + ry * (1.02 - e.sq * 0.8); for (const [o, c] of [[-4.5, C.ink], [0, C.skin]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - 40, b + 10 + o); g.quadraticCurveTo(x, b - 10 + o, x + 40, b + 10 + o); g.lineTo(x + 40, y + 50); g.lineTo(x - 40, y + 50); g.fill(); } }
    g.restore();
  }
  /* his teeth, over BT.Figure.mouth: all of them but one, and none of them straight. Where they meet there is a line, as long as he keeps them together */
  function teeth(g, m) {
    const open = m.open, shut = (m.grit || 0) > 0.5, W = m.w, top = m.top || 0, cy = 2 * top - (m.l + m.r) / 2, tall = m.tooth === undefined ? 10 : m.tooth; if (open < 7 || (!shut && tall < 4)) return;
    const T = (k) => { const v = 1 - k; return [v * v * -W + 2 * v * k * (m.skew || 0) * W * 0.6 + k * k * W, v * v * m.l + 2 * v * k * cy + k * k * m.r]; }, foot = (k) => (shut ? lerp(T(k)[1], lerp(m.l * (1 - k) + m.r * k, top + open, Math.pow(4 * k * (1 - k), 0.55)) + 3, 0.56) : T(k)[1] + tall * 0.95);
    const cut = (...P) => { P.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); }; g.fillStyle = C.ink; g.beginPath();
    for (const [k, lean] of [[0.16, 2], [0.29, -1.6], [0.7, 1.4], [0.83, -2]]) { const [x, y] = T(k), e = foot(k) + 0.5; cut([x - 1.8, y - 1], [x + 1.8, y - 1], [x + lean + 0.9, e], [x + lean - 0.9, e]); }
    const a = T(0.43), b = T(0.56); cut([a[0], a[1] - 3], [b[0], b[1] - 3], [b[0] - 1.5, foot(0.56) + 1.5], [a[0] + 1.5, foot(0.43) + 1.5]);
    if (shut) { const Q = []; for (let i = 0; i < 18; i++) { const j = i < 9 ? i : 17 - i, k = 0.06 + j * 0.105; Q.push([T(k)[0], foot(k) + (i < 9 ? -1.5 : 1.5) * (j % 8 ? 1 : 0.3)]); } cut(...Q); }
    g.fill();
  }
  /* the tip of a tongue, which means that somebody is making an effort */
  function blep(g, t, m, k, y0) { if (k < 0.15) return; const x = m.w * 0.72, y = y0 + m.r * 0.6 + m.top + m.open * 0.5; tube(g, [[x - 9, y - 1, 15], [x + 1, y + 4 * k, 16], [x + 9 * k, y + 13 * k + Math.sin(t * 5) * 1.2, 13]], C.pale, { w: [1.6, 4.4], ink: C.ink, blunt: 1.2 }); line(g, [[x - 5, y + 1, 0.5], [x + 1, y + 6 * k, 2], [x + 5 * k, y + 11 * k, 0.5]], C.ink); }
  function sweat(g, t, k) { if (k < 0.12) return; for (let i = 0; i < 5; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.35 + i * 0.37) % 1, a = -0.9 - i * 0.16; F.drop(g, d * (96 + u * 66), -52 - 9 * i + Math.sin(a) * u * 60 + u * u * 100, (8 - i * 0.6) * k * (1 - u * 0.5), d > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, C.pale, C.ink); } }
  const furry = (g, q) => { line(g, q.map((p) => [p[0], p[1], p[2] + 5.4]), C.ink); line(g, q, C.brow); };
  /* a brow over an eye at x: up lifts it, ang + is angry */
  function brow(g, x, y, d, b) { const [up, ang] = b, k = ang * 12; furry(g, [[x + d * 34, y - 29 - up - k * 0.7, 1], [x + d * 5, y - 40 - up + k * 0.1, 13], [x - d * 21, y - 33 - up + k * 0.8, 2]]); }

  /* ---- everything that sits on the neck */
  function head(g, t, s, p) {
    const m = { ...p.mouth }, drop = Math.max(0, m.open - 17) * 0.86, jaw = (x, y, o) => { const k = smooth(38, 104, y); o[0] = x * (1 - drop * 0.0012 * k); o[1] = y + drop * k; };
    const [lx, ly, lr] = [K.lag[0] * 0.9, K.lag[1] * 0.8, K.lag[2]], up = clamp(p.hair, 0, 1.4), tick = Math.floor(t * 9), wh = (x, y, o) => { const r = Math.hypot(x * 0.9, y + 20), d = clamp((r - 74) / 60), a = Math.atan2(y + 20, x), k = up * d * (0.02 + 0.2 * Math.max(0, Math.sin(a * 13 + tick)) * (0.18 + 0.82 * Math.abs(Math.cos(a)))); o[0] = x * (1 + k) + Math.sin(t * 1.5 + y * 0.03) * 2.6 * d + (lx - lr * (y - 40)) * d; o[1] = y + (y + 20) * k + Math.cos(t * 1.2 + x * 0.03) * 2 * d + (ly + lr * x * 0.6) * d; };
    K.hair.black(g, C.ink, wh);
    K.chin.draw(g); if (!drop && p.gloom <= 0.02) K.mug.draw(g); else {
    K.face.draw(g, C.skin, C.ink, jaw); K.face.within(g, () => { K.sh.fill(g, C.ink, jaw); K.stubble.fill(g, C.ink, jaw); if (p.gloom > 0.02) at(g, 0, (p.gloom - 1) * 90, 0, 1, () => K.gloom.fill(g, C.ink)); }, jaw); if (p.gloom < 0.5) K.crease.fill(g, C.ink); }
    const see = [0, 1].map((i) => K.look[i](s, t, p.hx + SEAT[0] + (i ? 34 : -32), p.hy + SEAT[1])), heavy = p.wince[0] + p.wince[1] + p.glee + p.dizzy < 0.4 && !/dread|hurt|attack|rattled|crossed/.test(s.mood) && !p.still ? (i) => Math.max(F.blink(t - i * 0.09, 4.3), s.moodT < 0.2 ? Math.sin(clamp((s.moodT - 0.02 - i * 0.02) / 0.15) * Math.PI) : 0) : () => 0, eye = see.map((q, i) => ({ x: lerp(q.x, p.lead[0], p.lead[2]) + (i ? -1 : 1) * p.conv, y: lerp(q.y, p.lead[1], p.lead[2]) }));
    for (const [i, x, y, d] of [[0, -35, 0, -1], [1, 37, -4, 1]]) bulb(g, x, y, d, { open: p.open[i] * (1 - heavy(i)), ang: p.ang[i], sq: p.sq[i], iris: p.iris, wince: p.wince[i], look: eye[i], dizzy: p.dizzy, glee: p.glee, gloom: p.gloom }, t);
    brow(g, -36, 2, -1, p.brow[0]); brow(g, 38, -4, 1, p.brow[1]);
    K.snout.draw(g);
    g.save(); g.translate(1, 68); F.mouth(g, m.grit > 0.5 ? { ...m, grit: 1 } : m, { ink: C.ink, teeth: C.pale, tongue: C.tongue }); teeth(g, m); line(g, [[-m.w - 4, m.l - 10, 0.5], [-m.w - 9, m.l, 3.4], [-m.w - 4, m.l + 9, 0.5]], C.ink); line(g, [[m.w + 4, m.r - 11, 0.5], [m.w + 10, m.r, 4], [m.w + 4, m.r + 10, 0.5]], C.ink); g.restore();
    K.tash.fill(g, C.ink); at(g, 1, 90 + drop + Math.max(0, m.open - 14) * 0.1, 0, 1, () => K.patch.fill(g, C.ink));
    K.hair.draw(g, C.hair, C.ink, wh); K.hair.within(g, () => { K.hairSh.fill(g, C.ink, wh); if (pot !== 'full') K.roots.fill(g, C.ink, wh); }, wh); K.strands.fill(g, C.ink, wh);
    blep(g, t, m, p.blep, 68); K.locks.forEach((f, i) => at(g, 0, -62, Math.sin(t * 1.4 + i * 2) * 0.05 - lx * 0.012 + lr * 0.6, 1, () => { g.translate(0, 62); f.draw(g, C.hair, C.ink); }));
    at(g, p.shades[0] + lx * 0.15, p.shades[1] + ly * 0.3, p.shades[2] + lr * 0.12, 1.2, () => { K.lenses(p.shades[1] < -108 || pot !== 'full' ? 'pale' : 'ink').draw(g);
      const u = s.mood === 'smug' ? (s.moodT - 0.42) / 0.36 : 9; if (u > 0 && u < 1) { const k = Math.sin(u * Math.PI); g.fillStyle = C.pale; for (const [a, b] of [[30, 3.2], [3.2, 30]]) { g.beginPath(); g.moveTo(-50 - a * k, -8); g.lineTo(-50, -8 - b * k); g.lineTo(-50 + a * k, -8); g.lineTo(-50, -8 + b * k); g.fill(); } } });
    if (p.nap > 0.04) { const r = (13 + 9 * Math.sin(t * 2.6)) * p.nap, x = 17 + r * 0.7, y = 45 + r * 0.8; dot(g, x, y, r + 3, r + 3, C.ink); dot(g, x, y, r, r, C.pale); dot(g, x - r * 0.36, y - r * 0.4, r * 0.24, r * 0.16, pot === 'full' ? C.hair : C.ink, -0.6); }      // it hangs on his nostril, however small it is just now
    sweat(g, t, p.sweat);
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-35, 0, 27], [37, -4, 27]], mouth: [1, 68 + m.top, Math.max(30, m.w)], chin: [0, 107 + drop], brow: [1, -50, 54], top: [0, -104, 84, 46] });
  }

  /* A pose is plain numbers, so any two moods blend. 0,0 is the middle of the desk's far edge; everything but the shoe rides on the chair.
       chair  roll to the side, rock back (1) or forward (-1), spin in half turns, hide 1 he is behind it, tip 0..1 over it goes
       head   x y turn size         eyes  see bulb(). conv: how cross-eyed      glee 1 shut with joy      gloom his hair's shadow comes down
       brow   [up, ang] each        mouth see BT.Figure.mouth      blep tongue in the corner of the mouth
       L R    where the hands are, Lb Rb 1 behind his head, Lk Rk which way the elbow bends, Lw Rw bend of the wrist, Lf Rf fingers, Lv Rv 1 we see the back of it (a hand on his own head always shows it)      sho  [half their width, height]
       over 1 that arm is in front of the page      foot 1 on your page, press how hard, tap      shades [x, y, turn] in head space, 0,0 is the bridge of his nose
       hair   0 as he slept .. 1 on end      sweat */
  const H = F.hand, WIDE = { curl: [0, 0.03, 0, 0.06], spread: 1.1, thumb: -1.05, tuck: 0.1, lean: 0 }, PINCH = { curl: [0.5, 0.62, 0.86, 0.94], spread: 0.1, thumb: 0.5, tuck: 0.5, lean: 0 }, SCRATCH = { curl: [0.42, 0.36, 0.38, 0.4], spread: 0.6, thumb: -0.6, tuck: 0.6, lean: 0 }, SHAKA = { curl: [1, 1, 1, 0], spread: 0.6, thumb: -1.25, tuck: -0.1, lean: 0.1 }, HORNS = { curl: [0, 1, 1, 0.02], spread: 0.45, thumb: 0.36, tuck: 0.55, lean: 0 }, PRESS = { curl: [0.12, 0.08, 0.1, 0.2], spread: 0.5, thumb: -0.5, tuck: 0.3, lean: 0 }, WRAP = { curl: [0.62, 0.66, 0.7, 0.76], spread: 0.1, thumb: -0.3, tuck: 0.5, lean: 0 }, FIRM = { curl: [0.84, 0.86, 0.88, 0.9], spread: 0, thumb: 0.35, tuck: 0.6, lean: 0 };
  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face he pulls lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  const wave = (t, f, a, o = 0) => Math.sin(t * f + o) * a;

  /* his hand comes down flat on your page. Across the page lies beside them, and it comes down on the lower edge of their window: so much higher, and beside his mouth */
  const rise = () => (Stage.view.side ? 72 - Stage.view.b : 0), aside = () => (Stage.view.side ? 78 : 0);
  const POSE = {
    idle: {
      x: 0, y: 0, turn: 0.05, size: 1, roll: 0, rock: 0, spin: 0, hide: 0, tip: 0, sho: [72, -84],
      open: [0.5, 0.64], ang: [-0.15, -0.3], sq: [0, 0], iris: 1, wince: [0, 0], conv: 0, dizzy: 0, glee: 0, gloom: 0, lead: [0, 0, 0], brow: [[-2, 0.1], [13, -0.15]],
      mouth: { w: 46, l: -3, r: -13, top: 0, open: 17, skew: 0.3, tooth: 11, low: 0, grit: 0.7, tongue: 0, lip: 6.5 }, blep: 0,
      L: [-36, -256], Lb: 1, Lk: 1, Lw: 0, Lf: H.limp, R: [56, -256], Rb: 1, Rk: 1, Rw: 0, Rv: 0, Lv: 0, Rf: H.limp, over: 0,
      foot: 1, press: 0, tap: 1, shades: [2, -84, -0.06], hair: 0, sweat: 0, sink: 0, 
    },
    /* the shades come down by themselves. it took him a summer to learn that */
    smug: (mt, t) => {
      const k = track(mt, [[0.08, 0], [0.22, 1]]), u = Math.max(0, mt - 0.22), hop = k >= 1 ? Math.exp(-u * 9) * Math.abs(Math.sin(u * 17)) * 13 : 0;
      return { y: 2, x: 4, turn: -0.1 + wave(t, 3.1, 0.02), size: 1.04, rock: 0.4, shades: [1, lerp(-84, 0, k * k) - hop, lerp(-0.06, 0.02, k)], brow: [[8, -0.2], [20, -0.3]], open: [0.4, 0.4],
        mouth: { w: 52, l: -9, r: -25, top: 2, open: 17, skew: 0.4, tooth: 11, grit: 0.8 }, R: [176, -170 + wave(t, 5, 3)], Rb: 0, Rf: SHAKA, Rw: 0.36 + Math.sin(t * 17) * 0.24 * smooth(0.2, 0.34, mt), tap: 2 };
    },
    /* what was it going to be. he scratches his head, and it does not help */
    think: (mt, t) => ({
      x: -4, y: 2, turn: 0.13, rock: 0.3, open: [0.86, 0.9], ang: [-0.1, -0.2], lead: [0.5, -0.95, 0.92], brow: [[18, -0.2], [1, 0.35]], mouth: { w: 25, l: 2, r: -6, top: 3, open: 3, skew: 0.8, tooth: 0, grit: 0, lip: 7 }, blep: 0.7, 
      R: [108 + wave(t, 15, 5), -246 + wave(t, 15, 4, 1)], Rb: 0, Rv: 1, Rf: SCRATCH, Rw: -0.5 + wave(t, 15, 0.1), tap: 0.4,
    }),
    /* the chair goes back further than he had planned. two wheels. one wheel */
    rattled: (mt, t) => { const k = Math.exp(-Math.max(0, mt - 0.2) * 1.5), w = 5 + 12 * k, f = 9 + 6 * k; return {
      x: wave(t, 7, 3), y: -10, turn: -0.07 + wave(t, 7, 0.03), size: 0.99, rock: 1.1 + wave(t, 7, 0.16), roll: wave(t, 5.2, 4), open: [1.36, 1.3], ang: [0, 0], iris: 0.62, brow: [[24, -0.5], [27, -0.5]], lead: [0, 0.75, 0.5],
      mouth: { w: 25, l: 7, r: 5, top: -3, open: 33 + wave(t, 26, 2), skew: 0, tooth: 8, grit: 0, tongue: 0.7, lip: 7 }, L: [-154 + wave(t, f, w), -196 + wave(t, f, w, 1.6)], Lb: 0, Lf: WIDE, Lw: -0.2, R: [174 + wave(t, f, w, 0.4), -202 + wave(t, f, w, 2.6)], Rb: 0, Rf: WIDE, Rw: 0.2,
      foot: 0, shades: [9, -40, 0.42], hair: 0.7, sweat: 1}; },
    /* NOT SO LOUD. both hands to the head, and if it was a real one the chair goes all the way round */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.3, 0.8, mt) * 0.7, turnIt = b > 0.7 && !Stage.calm, a = smooth(0.36, 0.92, mt), sp = turnIt && mt < 0.92 ? 2 * a : 0, w = Stage.calm ? 0 : wave(t, 33, 1.6), dz = turnIt ? smooth(0.5, 0.56, mt) : 0;
      return { x: 12 + 24 * b * k + w, y: -4 + 6 * b * k, turn: 0.1 + 0.26 * b * k + (dz ? wave(t, 8, 0.1) : 0), size: 1.02 + 0.05 * b * k, roll: 22 * b * k, rock: 0.9 * k, spin: sp, open: [1.22 * dz, 1.32], ang: [0, 0], iris: 0.5, wince: [1.05 * (1 - dz), 0], dizzy: dz, brow: [[-9, 0.7], [20 + 8 * b, -0.7]], lead: [0.3, -0.2, 0.7],
        mouth: { w: 44 + 6 * b, l: 14, r: 3, top: -7, open: 30 + 14 * b * k + w, skew: -0.4, tooth: 12, low: 9, grit: 1 - dz, tongue: dz, lip: 7 }, L: mix([-112 + 24 * b * k, -166 - 24 * b * k], [-146 + wave(t, 8, 9), -132 + wave(t, 8, 7, 1)], dz), Lb: 0, Lf: mix(PRESS, H.limp, dz), Lw: lerp(-0.3, -0.7, dz), R: mix([126 + 34 * b * k, -150 + 18 * b * k], [166 + wave(t, 8, 9, 2), -136 + wave(t, 8, 7, 3)], dz), Rb: 0, Rf: mix(PRESS, H.limp, dz), Rw: lerp(0.4, 0.7, dz), Lv: 1 - dz, Rv: 1 - dz,
        foot: 0, shades: [2 + 10 * b * k, -84 - 90 * b * Math.sin(clamp(mt / 0.55) * Math.PI), -0.06 + (mt < 0.55 ? TAU * smooth(0, 0.55, mt) : 0)], hair: 0.6 + 0.6 * b * k, sweat: 0.7};
    },
    /* nobody in this chair */
    dread: (mt, t) => ({ x: 0, y: 1 + wave(t, 31, 0.8), turn: 0.04, size: 1, hide: 1, open: [1.34, 1.36], ang: [0, 0], iris: 0.5, brow: [[23, -0.8], [25, -0.8]], lead: [0, 0.8, 0.8], mouth: { w: 18, l: 6, r: 6, top: 2, open: 5, tooth: 0, grit: 0, skew: 0 }, L: [-90, -132], Lb: 0, Lf: WRAP, R: [110, -132], Rb: 0, Rf: WRAP, foot: 0, shades: [2, -84, -0.12], hair: 0.55, sweat: 1}),
    /* he is not smiling with his eyes any more. he never was */
    windup: (mt, t) => { const k = smooth(0, 0.8, mt), j = Stage.calm ? 0 : k; return { x: -6 - 4 * k, y: 7 + 9 * k, turn: 0.1 - 0.05 * k, size: 1.08 + 0.08 * k, rock: -0.7, sho: [88, -92 - 6 * k], gloom: 1, open: [0.8, 0.84], ang: [0.5, 0.5], sq: [0.3, 0.3], iris: 0.6, brow: [[-9, 0.9], [-9, 0.9]], mouth: { w: 52, l: -11, r: -17, top: 0, open: 22, grit: 1, skew: 0, tooth: 11 },
      L: [-116, 60], Lb: 0, Lk: -1, Lf: H.fist, R: [178 + 8 * k + wave(t, 46, 2 * j), -192 - 24 * k + wave(t, 41, 2 * j)], Rb: 0, Rf: PRESS, Rw: 0.3 + 0.35 * k, press: 1, tap: 0, hair: 0.35 }; },
    /* the hand lands, two frames later the face, and there it stays until you have had a good look */
    attack: (mt) => ({
      x: track(mt, [[0, -10], [0.22, 16], [0.35, -25, true], [0.45, -19], [0.66, -18], [0.96, 0]]), y: track(mt, [[0, 16], [0.22, -14], [0.35, 17, true], [0.45, 8], [0.66, 9], [0.96, 0]]), size: track(mt, [[0, 1.16], [0.22, 1.02], [0.35, 1.28, true], [0.45, 1.22], [0.66, 1.23], [0.96, 1.02]]), turn: track(mt, [[0, 0.05], [0.22, 0.2], [0.35, -0.16, true], [0.47, -0.1], [0.66, -0.11], [1, 0.05]]), rock: track(mt, [[0, -0.7], [0.22, 0.8], [0.34, -1.6, true], [0.66, -1.3], [1, 0]]), sho: [88, -92],
      
      gloom: track(mt, [[0.2, 1], [0.32, 0]]), open: [1.2, 1.2], ang: [0.3, 0.3], iris: 0.6, brow: [[2, 0.7], [2, 0.7]], mouth: { w: 46, l: 0, r: -4, top: -4, open: track(mt, [[0, 22], [0.22, 38], [0.35, 58, true], [0.68, 52], [1, 24]]), grit: 0, tooth: 12, low: 0, tongue: 0.8 },
      L: [-116, 60], Lb: 0, Lk: -1, Lf: H.fist, R: track(mt, [[0, [186, -206]], [0.22, [208, -258]], [0.32, [80 + aside(), 40 - rise()], true], [0.6, [86 + aside(), 44 - rise()]], [0.71, [196, -66]], [0.86, [158, -210]]]), Rb: 0, Rk: track(mt, [[0.24, 1], [0.3, -1, true], [0.61, -1], [0.73, 1]]), Rf: mt < 0.3 ? PRESS : WIDE, Rw: track(mt, [[0, 0.5], [0.22, 0.9], [0.32, 0.3 + aside() / 170, true], [0.6, 0.3 + aside() / 170], [0.72, 0.8], [0.86, 0]]), over: mt > 0.28 && mt < 0.7 ? 1 : 0, press: track(mt, [[0.3, 1], [0.36, -1.6, true], [0.46, 1]]), tap: 0, hair: 0.6, 
    }),
    /* class dismissed */
    roar: (mt, t) => { const b = Math.abs(Math.sin(t * 6.2)), r = (t % 4.4), sp = Stage.calm || r < 3.4 ? 0 : 2 * smooth(3.4, 4.3, r); return { x: 0, y: -8 + 22 * b, turn: 0.1 * Math.sin(t * 6.2), size: 1.06, roll: wave(t, 1.6, 26), rock: -0.4, spin: sp, sho: [84, -92], glee: 1, open: [0, 0], brow: [[14, -0.3], [16, -0.3]], mouth: { w: 48, l: -9, r: -12, top: -4, open: 56 - 12 * b, tooth: 13, low: 0, grit: 0, tongue: 1, skew: 0 }, blep: 0,
      L: [-128, -250 + 20 * b], Lb: 0, Lf: HORNS, Lw: -0.05, R: [152, -250 + 20 * b], Rb: 0, Rf: HORNS, Rw: 0.05, foot: 0, shades: [2, -84 - 9 * (1 - b), -0.06], hair: 0.45 }; },
    /* two wheels, one wheel, no wheels */
    dying: (mt, t) => { const k = smooth(0.2, 0.62, mt), w = mt < 0.3 ? 1 : 1 - k; return { x: 0, y: -14 * (1 - k), turn: -0.05 - 0.2 * k, size: 1, rock: track(mt, [[0, 0.6], [0.2, 1.6], [0.6, 2.6]]), tip: k * k, open: [1.38, 1.34], ang: [0, 0], iris: 0.45, brow: [[26, -0.7], [28, -0.7]], mouth: { w: 26, l: 8, r: 7, top: -4, open: 40, tooth: 8, grit: 0, skew: 0, tongue: 0.6 },
      L: [-150 + wave(t, 21, 14 * w), -206 + wave(t, 21, 14 * w, 1.6)], Lb: 0, Lf: WIDE, Lw: -0.2, R: [170 + wave(t, 21, 14 * w, 0.6), -212 + wave(t, 21, 14 * w, 2.4)], Rb: 0, Rf: WIDE, Rw: 0.2, foot: 0, shades: [4, -100 - 60 * k, 0.5 * k], hair: 0.9, sweat: 1}; },
    /* dude */
    crossed: (mt, t, s) => { const on = s.cross > 0 && s.cross < 1, k = on ? Math.sin(s.cross * Math.PI) : track(mt, [[0, 0], [0.08, 1], [0.15, 1], [0.32, 0]]), h = on ? 0 : smooth(0.1, 0.26, mt); return { x: 26 * k, y: 16 * k - 4, turn: 0.2 * k + 0.02, size: 1, rock: 0.2, open: [1.06, 1.06], ang: [0, 0], iris: 0.95, conv: 0.98 * h, lead: [0, 0.3, 1], brow: [[21, -0.55], [-7, 0.6]], mouth: { w: 21, l: 8, r: 3, top: 3, open: 2.5, tooth: 0, grit: 0, skew: -0.3, lip: 7 },
      L: [-150, -118 + 10 * (1 - h)], Lb: 0, Lf: WIDE, Lw: -0.95, R: [170, -118 + 10 * (1 - h)], Rb: 0, Rf: WIDE, Rw: 0.95, foot: 0, shades: [7, -80, 0.16], hair: 0.3}; },
  };
  const SPEED = { idle: 0.44, hurt: 0.05, dread: 0.12, attack: 0.08, rattled: 0.14, windup: 0.42, roar: 0.2, dying: 0.08, crossed: 0.07, smug: 0.3, think: 0.3 };
  /* hit again before the last one is over: he stays in the grimace, instead of coming to it once more from whatever he was doing before */
  const steady = (poses, speed) => { const pose = F.poser(poses, speed), first = speed.hurt; let m = null, u = 0, from = null, q = null; return (s, t) => {
    if (s.mood !== m) { speed.hurt = first; from = q; } else if (m === 'hurt' && s.moodT < u) speed.hurt = -1; m = s.mood; u = s.moodT; q = pose(s, t);
    const d = speed[m] || 0.34; if (d < 0.2 || !from || u >= d) return q; const k = Math.sin(clamp(outBack(u / d)) * Math.PI), far = (a, b) => k * Math.min(90, 0.34 * Math.abs(a[1] - b[1]));      // the slow ones go round his face, never through it
    return { ...q, L: [q.L[0] - far(q.L, from.L), q.L[1]], R: [q.R[0] + far(q.R, from.R), q.R[1]] }; }; };
  /* like Figure.gaze, only that each eye takes its own time. The right one gets there when it gets there */
  function gaze(rate) { let gx = 0, gy = 0, was = -9; return (s, t, x, y) => { const dx = s.look.x - x, dy = s.look.y - y, k = Math.max(240, Math.hypot(dx, dy)), dt = t - was, a = dt > 0 && dt < 0.4 ? 1 - Math.exp(-dt * rate) : dt === 0 ? 0 : 1;      // (asked twice a frame while his colours come back)
    gx += (dx / k - gx) * a; gy += (dy / k - gy) * a; was = t; return { x: gx + noise1(t * 1.7, 5 + rate) * 0.05, y: gy + noise1(t * 1.3, 6 + rate) * 0.04 }; }; }
  function follow(rate) { let v = null, lead = 0, last = 0; return (t, to) => { const dt = t - last, k = 1 - Math.exp(-dt * rate * 1.6); last = t; if (v === null || dt <= 0 || dt > 0.4) return (lead = v = to); lead += (to - lead) * k; v += (lead - v) * k; return v; }; }

  /* where things hang. He sits a little off the middle, because of the shoe */
  /* what goes away at once and comes back in its own time */
  function tardy(rate) { let v = null, last = 0; return (t, to) => { const dt = t - last; last = t; return (v = v === null || dt < 0 || dt > 0.4 || to <= v ? to : Math.min(to, v + dt * rate)); }; }
  const X0 = 10, NECK = -176, SIZE = 0.9, SEAT = [16, 2];        // SEAT: where the chair stands. A bit to the right, because the shoe needs the room

  /* ---- arms */
  function sleeve(g, q, off = 0.12, joint = 0) { tube(g, q, C.cloth, { w: pot === 'full' ? [3, 8.5] : [0.2, 4], shade: pot === 'full' ? 0.75 : RIM, ink: C.edge, round: 1, blunt: 0.8, inside: off ? (c, s, N) => cord(c, s, N, off, joint) : null }); }      // off 0: plain cloth, for what is behind his hair
  /* i 0 the arm on the left of the picture, 1 the one on the right */
  function bones(p) {
    return [0, 1].map((i) => { const d = i ? 1 : -1, sx = X0 + d * p.sho[0], sy = p.sho[1], h = i ? p.R : p.L, e = elbow(sx, sy, h[0], h[1], d * (i ? p.Rk : p.Lk)); if (i && p.handle > 0.5) { const k = smooth(0.5, 1, p.handle); e[0] = lerp(e[0], h[0] + 6, k); e[1] = lerp(e[1], h[1] + 90, k); }       // a pot is held from its own side: that elbow is under the desk
      return { i, d, sx, sy, x: h[0], y: h[1], ex: e[0], ey: e[1], a: Math.atan2(h[0] - e[0], e[1] - h[1]), back: (i ? p.Rb : p.Lb) > 0.5, w: i ? p.Rw : p.Lw, f: i ? p.Rf : p.Lf }; });
  }
  const upper = (g, b, far) => sleeve(g, [...(far ? [[b.sx - 30 * b.d, b.sy + 66, 78]] : []), [b.sx, b.sy + 6, 70], [lerp(b.sx, b.ex, 0.5) + b.d * 4, lerp(b.sy, b.ey, 0.5) + 6, 68], [b.ex, b.ey, 58]], b.i ? 0.2 : 0.14);
  function fore(g, b) { const c = Math.sin(b.a), d = -Math.cos(b.a), r = b.back ? 0 : 10; sleeve(g, [[b.ex, b.ey, 57], [lerp(b.ex, b.x, 0.5) - (b.back ? 0 : 0), lerp(b.ey, b.y, 0.5) - (b.back ? 8 : 0), 55], [b.x - c * r, b.y - d * r, b.back ? 46 : 48]], b.back ? 0 : 0.12, 74); }
  /* the arm he leans on. It goes out of the picture and comes back in as the hand on your page */
  function lean(g, p) { const q = corner(-46, -6); sleeve(g, [[X0 - p.sho[0], p.sho[1] + 8, 72], [lerp(X0 - p.sho[0], q.x, 0.55) - 14, lerp(p.sho[1], q.y, 0.4), 72], [q.x, q.y + 12, 70]], 0.14); }
  const HAND = 0.76, BACK = { back: true, under: true };
  /* From the back the thumb comes out behind the hand */
  function paw(g, b, p, o = (b.i ? p.Rv : p.Lv) > 0.5 ? BACK : {}) {
    at(g, b.x, b.y, b.a + b.w, HAND * b.d * (o.back ? -1 : 1), () => F.hand(g, b.f, SKIN(), { shade: Math.cos(b.a + b.w) > 0.2 && !(o.back && pot !== 'full'), slim: 1.02, ...o }), HAND);
  }
  function cuff(g, x, y, a, d) { at(g, x, y, a, d, () => { K.wrist.draw(g, C.cloth, C.ink); if (pot !== 'full') K.welt.fill(g, C.edge); }, 1); }
  const front = (g, b, p, bob, o) => { if (b.back) return; fore(g, b); if (b.i && p.handle > 0.5) return pour(g, b, p, bob);
    if (b.i && p.wipe) { const c = Math.sin(b.a), d = Math.cos(b.a); paw(g, b, p); for (const o of [34, 12]) cuff(g, b.x + c * o, b.y - d * o, b.a, 1); return; }       // the sleeve pulled over the fist
    if (b.i && p.chalk > 0.5) return at(g, b.x - WRIST[0] - Math.sin(TURN + 0.2) * LONG, b.y - WRIST[1] + Math.cos(TURN + 0.2) * LONG, TURN, HAND, () => nip(g, SKIN(), { wrist: [48, 82] }, () => at(g, 0, 0, 0.2, 1.1, () => K.stick.draw(g, C.pale, C.ink)))), cuff(g, b.x, b.y, b.a, b.d);
    cuff(g, b.x, b.y, b.a, b.d); paw(g, b, p, o); };

  /* something thin between the tips of his left thumb and first finger, at 0,0, and we see the BACK of that hand: the thumb is behind the thing, only its tip looks out, and the other three fingers are folded away from us.
     (With the thumb in front and the three folded behind, as hold.pinch has it, it was a right hand on a left arm.) Asked like hold.pinch */
  function nip(g, S, o, thing) {
    const D1 = F.hold.digit, k = o.slim || 1, w = o.wrist, q = { bare: 1, root: 13 }, K = 0.86, P = (l) => l.map(([x, y, z]) => [x * K, y * K, z * K * k]);
    if (o.part !== 'front') D1(g, P([[40, 40, 24], [18, 26, 22], [-3, 6, 19]]), S, { bare: 1, root: 0 });
    if (thing) thing(g); if (o.part === 'behind') return;
    tube(g, [[w[0], w[1], 34 * k], [lerp(w[0], 34, 0.5), lerp(w[1], 32, 0.5), 46 * k], [33, 27, 57 * k]], S.fill, { w: [1.3, 4.2], ink: S.ink });
    for (const f of [[[24, 58, 21], [8, 49, 21], [-2, 41, 18.5]], [[34, 45, 23], [14, 34, 23], [3, 25, 20.5]], [[44, 31, 24], [24, 17, 24], [13, 8, 21]]]) D1(g, P(f), S, q);
    D1(g, P([[52, 16, 24], [36, -10, 23], [20, -17, 21], [4, -6, 17]]), S, { root: 13 });
    for (const [a, b, c] of [[[44, 12], [51, 14], [55, 21]], [[35, 27], [41, 29], [44, 35]], [[24, 41], [30, 42], [33, 48]]]) line(g, [[a[0] * K, a[1] * K, 0.8], [b[0] * K, b[1] * K, 3.2], [c[0] * K, c[1] * K, 0.8]], S.ink);
  }

  /* ---- the shoe. When the page is needed (lift) it hops over the edge and stands behind it, still in the picture; when he needs both feet it goes up and then down behind the desk.
     front: it is on your side of the page */
  function step(t, s, p) {
    const q = corner(86, -66), u = 1 - clamp(p.foot), l = smooth(0, 1, s.lift), k = clamp(u / 0.42), v = clamp((u - 0.42) / 0.58), beat = t * 1.9, tap = p.tap * (1 - u) * (Math.floor(beat / 4) % 3 === 1 ? 0 : 1) * Math.max(0, Math.sin(beat * TAU / 2)) * 0.07;
    return { x: q.x + 8 * k + 26 * v + 8 * l + (p.back || 0), y: q.y - 54 * k + 290 * v * v - 16 * l - 44 * Math.sin(l * Math.PI) * (1 - u) + p.press * 5 * (1 - l), r: -0.15 - 0.1 * k - tap + p.press * 0.03, k: 1 - 0.1 * v - 0.05 * l, front: u < 0.42 && l < 0.5, gone: v > 0.97, v: smooth(0, 1, v) };
  }
  function shoe(g, f) { if (f.gone) return; at(g, f.x, f.y, 0, f.k, () => { g.translate(4, 92); g.rotate(f.r); g.translate(-4, -92); K.shoe.draw(g); }); }
  const sock = (g, q) => tube(g, q, C.sock, { ink: C.ink, w: [2.4, 6], blunt: 0.4, inside: (c, s, N) => F.stripes(c, s, N, { gap: 8.5, bow: 8, start: 0, color: C.ink }) });
  const shin = (g, q) => tube(g, q, C.skin, { ink: C.ink, w: [2.6, 8], round: 1, blunt: 0.7, inside: (c, s, N) => { lee(c, s, N, 0.2); } });
  /* from the shoe back to his lap: a sock, a shin, a bare knee just looking out, and the wide leg of his shorts lying over it. The knee is the top of it and everything falls away from there: that is how one knows that it is not an arm.
     It hangs together at the knee (0,0 of K.leg); how far away the shoe is, only the shin has to know */
  function leg(g, p, f) {
    if (p.hide > 0.5 || p.tip > 0.3 || f.gone) return; const v = f.v, far = clamp((f.x + 154) * 0.4, -30, 24), kx = -8 + far - 12 * v, ky = -24 + 0.1 * Math.max(0, far) + 120 * v + 1.1 * clamp(p.y, 0, 22), dx = f.x + 8 - (kx - 138), dy = f.y + 60 - (ky + 23), q = K.leg;
    const w = (x, y, o) => { const k = clamp((-34 - x) / 104); o[0] = x + dx * k; o[1] = y + dy * k; };
    at(g, kx, ky, 0, 1, () => {
      q.skin.draw(g, C.skin, C.ink, w); q.skin.within(g, () => { q.under.fill(g, C.ink, w); }, w); q.knee.fill(g, C.ink); q.hair.fill(g, C.ink, w);
      q.sock.draw(g, C.sock, C.ink, w); q.sock.within(g, () => q.rings.fill(g, C.ink, w), w);
      q.shorts.draw(g, C.cloth, C.ink); q.shorts.within(g, () => { q.sh.fill(g, C.ink); q.fold.fill(g, C.nap); q.hem.fill(g, C.nap); }); if (pot !== 'full') q.rim.fill(g, C.edge); q.seam.fill(g, C.pale);
    });
  }

  function body(g, t, p) {
    const b = 1 + 0.014 * Math.sin(t * 1.5) * (1 - clamp(p.still)); at(g, X0 - 2 + K.lag[0] * 0.12, 0, 0, p.sho[0] / 72 * (2 - b), () => K.trunk.draw(g), b);
  }
  /* four hundred milligrams, straight from the pot. The first time it comes up with his hand. When he lets go of it, it stands on the desk and waits for him: STAND, and the desk does not roll */
  const STAND = [142, 4], seat = (t, p) => { const live = (1 - p.busy) * (1 - clamp(p.still)), rock = p.rock + 0.32 * Math.sin(t * 1.05) * live; return { live, rock, roll: p.roll + (6 * Math.sin(t * 0.51) + 3 * Math.sin(t * 1.27 + 1)) * live, z: (1 - 0.05 * rock) * (1 - 0.22 * p.tip) }; };
  function brew(g, t, p, bob) {
    if (p.pot < 0.02) return; const down = 170 * (1 - p.pot), draw = (x, y, r) => at(g, x, y + down, r, 1.06, () => K.pot.draw(g)); if (p.handle <= 0.5) return draw(STAND[0], STAND[1], 0);
    const [x, y, r] = jugAt(t, p, bob); draw(x, y, r);
  }
  function jugAt(t, p, bob) { const [x, y, r] = p.jug, q = seat(t, p), k = smooth(0.5, 1, p.handle); return [lerp((STAND[0] - X0 - SEAT[0] - q.roll) / q.z + X0, x + X0, k), lerp((STAND[1] - 30 - SEAT[1]) / q.z + 30 - 5 * q.rock, y + bob, k), r * k, k]; }
  /* his fist round the handle of it: four fingers come from the right and go through it, the thumb is behind it. Half of the hand is behind the handle, half in front. While he is still reaching for it the hand waits where the arm is */
  function pour(g, b, p, bob) {
    const [x, y, r, k] = jugAt(p.t, p, bob), c = Math.cos(r) * 1.06, d = Math.sin(r) * 1.06, G = [lerp(b.x - 33, x + 82 * c + 50 * d, k), lerp(b.y - 30, y + 170 * (1 - p.pot) + 82 * d - 50 * c, k)], o = { r: 5, wrist: [(b.x - G[0]) / HAND, (b.y - G[1]) / HAND] }, half = (part) => at(g, G[0], G[1], 0, HAND, () => F.hold.shaft(g, SKIN(), { ...o, part }));
    half('behind'); cuff(g, b.x, b.y, b.a, b.d); brew(g, p.t, p, bob); half('front');
  }
  /* run fn on the chair: rolled, tipped, turned */
  function ride(g, t, p, fn) {
    const { live, rock, roll, z } = seat(t, p), f = Math.cos(p.spin * Math.PI);
    g.save(); g.translate(X0 + SEAT[0] + roll, 30 + SEAT[1]); g.rotate(-0.15 * p.tip + 0.014 * Math.sin(t * 0.7) * live); g.scale(z * (Math.abs(f) < 0.12 ? 0.12 * Math.sign(f || 1) : f), z); g.translate(-X0, -30 + 270 * p.tip + 5 * rock); fn(); g.restore();
  }
  /* the pose for this frame, with everything he does on his own. Asked twice a frame, answered once */
  let last = null;
  function act(t, s) {
    read(t); if (last && last.t === t && last.s === s && last.mt === s.moodT && last.lift === s.lift) return last.p;
    const p = mix(K.pose(s, t), {}, 1); p.palm = p.pot = p.handle = p.still = p.nap = p.back = p.buzz = p.chalk = p.wipe = p.busy = 0; p.jug = [97, 2, -0.03]; p.t = t; p.foot = K.foot(t, p.foot); const own = K.lazy(t, s.mood === 'idle' && !(s.talk > 0.02) && !hand(t) ? 1 : 0), easy = clamp(K.load(t, /idle|smug|think/.test(s.mood) ? clamp(s.load || 0) : 0));
    wired(p, t, s); if (own > 0.02 && easy < 0.5) antics(p, t, s, own * (1 - easy * 2)); talk(p, t, s); nervous(p, t, s, easy); scribble(p, t, s); { const j = p.buzz * (1 - clamp(p.still)); if (j > 0) { p.x += noise1(t * 21, 3) * 2 * j; p.y += noise1(t * 23, 4) * 1.6 * j; } } p.hx = X0 + p.x; p.hy = NECK + p.y - (s.beat || 0) * 2.4;
    { const to = [p.hx + p.roll, p.hy, p.turn]; K.lag = K.late.map((f, i) => (s.calm ? 0 : clamp(f(t, to[i]) - to[i], i < 2 ? -30 : -0.3, i < 2 ? 30 : 0.3))); }
    if (s.cross > 0 && s.cross < 1) { p.lead = [lerp(-0.95, 0.9, s.cross), lerp(-0.9, 0.95, s.cross), 1]; p.open = p.open.map((v, i) => (p.wince[i] > 0.5 ? v : Math.max(v, 1))); }      // he watches your pen all the way across
    last = { t, s, mt: s.moodT, lift: s.lift, p }; return p;
  }
  /* between two moods he is never idle, only lazy. One round takes 27 seconds: nearly over backwards, a word among friends, asleep.
     k fades it when something happens */
  const bump = (v, a, b, c, d) => smooth(a, b, v) * (1 - smooth(c, d, v));
  function antics(p, t, s, k) {
    const m = (key, v, w) => { p[key] = mix(p[key], v, clamp(w * k)); }, calm = s.calm, late = s.enraged > 0.6, u = (t + 1.2) % (late ? 17 : 27);
    if (late) {
      { const a = bump(u, 7, 7.08, 8.9, 9); if (a > 0) { p.still = a * k; m('lead', [0, 0.08, 1], a); m('open', [1.3, 1.3], a); m('mouth', { w: 58, l: -16, r: -18, top: 0, open: 22, grit: 1 }, a); m('brow', [[4, 0], [4, 0]], a); m('turn', 0, a); } }        // everything stops shaking, and that is worse
      { const a = bump(u, 11.2, 11.26, 11.6, 11.66), b = bump(u, 11.7, 11.76, 12.2, 12.3); if (a + b > 0) { m('lead', [a > b ? -1 : 1, 0, 1], a + b); m('turn', a > b ? -0.1 : 0.12, a + b); p.x += (a > b ? -8 : 8) * k * (a + b); } }        // who said that
      { const v = u - 14.2; if (v > 0 && v < 0.5) { const h = Math.exp(-v * 9) * Math.sin(Math.min(1, v * 12) * Math.PI * 0.5); p.y -= 15 * h * k; m('mouth', { w: 16, l: 2, r: 2, open: 12, grit: 0, tooth: 0 }, h); m('hair', 1, h); } } return;
    }
    { const v = u - 6.4; if (v > 0 && v < 3.4 && !calm) {           // the chair has a point of no return. he finds it about here
      const far = track(v, [[0, 0], [0.6, 1.5], [1.2, 1.7], [1.32, -1.5, true], [1.7, 0.2], [2, 0]]), a = bump(v, 0.5, 0.64, 1.3, 1.75), cool = bump(v, 1.75, 1.9, 2.9, 3.2); p.rock += far * k; p.y += (v > 1.2 && v < 1.6 ? 9 * Math.exp(-(v - 1.3) * 9) : 0) * k; p.tap *= 1 - bump(v, 0, 0.1, 3, 3.3);
      if (a > 0) { const w = 9; m('L', [-150 + wave(v, 15, w), -192 + wave(v, 15, w, 1.6)], a); m('R', [170 + wave(v, 15, w, 0.5), -198 + wave(v, 15, w, 2.4)], a); if (a * k > 0.45) { p.Lb = p.Rb = 0; p.Lf = p.Rf = WIDE; } m('foot', 0, a * 1.6); m('open', [1.34, 1.3], a); m('brow', [[22, -0.5], [24, -0.5]], a); m('iris', 0.6, a); m('mouth', { w: 20, l: 6, r: 5, top: 0, open: 17, tooth: 0, grit: 0, skew: 0 }, a); m('hair', 0.5, a); }
      if (cool > 0) { m('lead', [v < 2.35 ? -1 : 1, -0.2, 1], cool); m('open', [0.7, 0.8], cool); m('mouth', { w: 13, l: 0, r: 0, top: 6, open: 5, tooth: 0, grit: 0, skew: 0.2, lip: 7 }, cool); m('brow', [[14, -0.2], [16, -0.2]], cool); } } }       // nothing happened
    { const v = u - 16.4, a = bump(v, 0, 0.5, 3.1, 3.4); if (a > 0) { p.still = a * k; m('size', 1.16, a); m('y', 23, a); m('turn', 0, a); m('lead', [0, 0.05, 1], a); m('open', [0.84, 0.9], a); m('ang', [0, 0], a); m('iris', 0.75, a); m('mouth', { w: 56, l: -15, r: -18, top: 0, open: 21, skew: 0, grit: 1 }, a); const h = 13 * (bump(v, 1.2, 1.26, 1.36, 1.44) + bump(v, 1.52, 1.58, 1.68, 1.8)); p.brow = [[p.brow[0][0] + h * k, 0], [p.brow[1][0] + h * k, 0]]; m('tap', 0, a); } }       // we are all friends here
    { const v = u - 21.4; if (v > 0 && v < 4.6) { const a = track(v, [[0, 0], [0.9, 0.55], [1.15, 0.2], [2.1, 1], [3.3, 1], [3.36, 0, true]]), up = v > 3.3 ? Math.exp(-(v - 3.3) * 4) : 0; m('open', [0, 0], a); m('turn', 0.26, a * a); p.y += 13 * a * a * k; p.x += 9 * a * a * k; m('mouth', { w: 25, l: 5, r: 9, top: 2, open: 15 + 4 * Math.sin(v * 4), tooth: 6, grit: 0, skew: 0 }, a); p.nap = a * k * bump(v, 1.6, 2, 3.25, 3.3); m('tap', 0, a); if (up > 0.02 && !calm) { p.y -= 16 * up * k; m('open', [1.35, 1.35], up); m('iris', 0.55, up); m('brow', [[24, -0.5], [26, -0.5]], up); m('hair', 0.8, up); } } }
  }
  function talk(p, t, s) { if (s.talk < 0.02 || s.mood === 'dread') return; const k = Math.abs(Math.sin(t * 11.3)) * (0.7 + 0.3 * Math.sin(t * 4.7)); p.mouth = { ...p.mouth, open: p.mouth.open * (1 - 0.5 * s.talk) + s.talk * (6 + 22 * k), grit: p.mouth.grit * (1 - s.talk), tongue: Math.max(p.mouth.tongue, 0.8 * s.talk) }; p.brow = [[p.brow[0][0] + 5 * s.talk * k, p.brow[0][1]], [p.brow[1][0] + 4 * s.talk * k, p.brow[1][1]]]; }
  /* s.load. .3 he has seen it, .6 he is still smiling, 1 he would like to hold on to something */
  function nervous(p, t, s, q) {
    if (q < 0.02) return; const a = smooth(0.08, 0.34, q), b = smooth(0.34, 0.66, q), c = smooth(0.68, 1, q), m = (key, v, k) => { p[key] = mix(p[key], v, clamp(k)); }, peek = Math.max(bump(t % 1.7, 0.2, 0.28, 0.8, 0.92), c), shy = clamp(p.handle);
    m('lead', [-0.05, 0.98, 1], a * peek); m('brow', [[7, -0.55], [9, -0.6]], b); m('open', [Math.max(p.open[0], 0.95 + 0.3 * c), Math.max(p.open[1], 0.95 + 0.3 * c)], b); m('iris', p.iris * 0.72, b); m('mouth', { ...p.mouth, l: 1 + 2 * c, r: 0, skew: 0, open: 13 + wave(t, 29, 1.4 * b), grit: 1, w: p.mouth.w - 5 * c }, b); p.sweat = Math.max(p.sweat, b * (0.6 + 0.4 * c));
    p.rock += 1.15 * c; p.y += 6 * c; p.turn += -0.06 * c; p.back = 15 * c; p.tap *= 1 - b; p.shades = [p.shades[0], p.shades[1] + (p.shades[1] > -40 ? 21 * b : 0), p.shades[2] + (p.shades[1] > -40 ? 0.05 * b : 0)];
    if (shy > 0 && c > 0) { const w = shy * c; p.jug = mix(p.jug, [72, 0, -0.02], w); m('R', [195, -16 + wave(t, 37, 0.8)], w); }
  }
  /* half health: four hundred milligrams. Whatever hung behind his head comes out, and where the foot was there is a hand now */
  function wired(p, t, s) {
    const e = smooth(0.25, 0.8, s.enraged); if (e <= 0) return; const j = p.buzz = (s.calm ? 0 : 1) * e, m = (key, v, k) => { p[key] = mix(p[key], v, k); }, up = clamp(p.Rb), lb = clamp(p.Lb), alive = 1 - clamp(Math.max(...p.wince) + p.glee + p.dizzy);
    if (e * up > 0.9) K.poured = true; else if (e < 0.05) K.poured = false; p.pot = e * (K.poured ? 1 - smooth(0.02, 0.3, p.tip) : up); p.palm = p.foot * e; p.foot *= 1 - e; p.hair = Math.max(p.hair, 0.62 * e); p.iris *= 1 - 0.42 * e; p.rock = lerp(p.rock, -0.5, e * p.palm); m('sho', [94, -96], e * 0.8);
    p.y += 27 * p.palm; p.size *= 1 + 0.07 * e * p.palm;
    p.open = p.open.map((v, i) => (p.wince[i] > 0.5 || p.glee > 0.5 ? v : lerp(v, Math.max(v, 1.26 - 0.1 * i - (i ? 0.5 * Math.max(0, Math.sin(t * 31)) * (t % 3.7 < 0.4 ? 1 : 0) : 0)), e * (1 - p.gloom)))); p.ang = p.ang.map((v) => lerp(v, 0, e * alive * (1 - p.gloom)));
    if (up > 0) { m('R', [220, -14], e * up); p.x -= 7 * e * up; m('Rk', 1, e); m('Rw', -0.42, e * up); p.handle = up; if (e > 0.4) { p.Rb = 0; p.Rf = up > 0.5 ? FIRM : p.Rf; } m('brow', [[16, -0.35], [22, -0.4]], e * up); m('mouth', { w: 45, l: -2, r: -8, top: 0, open: 20 + 2 * Math.sin(t * 37) * j, skew: 0, tooth: 11, grit: 1, tongue: 0, lip: 6.5 }, e * up); }
    if (lb > 0) { m('L', [-128, 60], e * lb); if (e > 0.4) { p.Lb = 0; p.Lk = clamp((p.sho[1] - p.L[1]) / 50, -1, 1); } }
  }
  function him(g, t, s) {
    const p = act(t, s), calm = s.calm ? 0 : 1, blow = s.hurt * s.hurt, bob = Math.sin(t * 1.5) * 1.6, f = step(t, s, p), away = Math.cos(p.spin * Math.PI) < 0, arms = bones(p), near = arms.filter((b) => !b.back && !(b.i && p.over > 0.5) && !(b.i === 0 && p.palm > 0.5)), hid = p.hide > 0.5, low = (b) => b.i === 0 && p.foot > 0.5 && !f.gone;      // low: his foot is on your page, and that leg lies in front of this arm
    if (p.sink > 330) return; if (!wall) words(g, t);
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, p.sink - 6 * blow);
    if (p.tip < 0.98) ride(g, t, p, () => {
      if (away) return backside(g, t, p); at(g, X0, 0, 0, 1, () => { K.chair.black(g, C.ink); });
      arms.forEach((b) => { if (b.back) fore(g, b); }); body(g, t, p); if (!hid) arms.forEach((b) => (b.i === 0 && p.palm > 0.5 ? lean(g, p) : upper(g, b, b.i === 1 && p.over > 0.5)));          // while he throws, the arm begins deep in his coat: his head has gone and hides nothing
      g.save(); g.translate(p.hx, p.hy); g.rotate(p.turn); g.scale(SIZE * p.size, SIZE * p.size); head(g, t, s, p); g.restore();
      if (!hid) near.forEach((b) => { if (low(b)) front(g, b, p, bob); });
    });
    if (p.spin > 0.1 && p.spin < 1.9 && calm) whirl(g, t, p);
    if (s.enraged < 0.6) leg(g, p, f);
    if (p.tip < 0.98) ride(g, t, p, () => {
      if (away) return; if (!hid) { near.forEach((b) => { if (!low(b)) front(g, b, p, bob); }); }
      if (p.hide > 0.02) at(g, X0, 0, 0, clamp(p.hide, 0, 1.06), () => shell(g), 1); if (hid) arms.forEach((b) => cling(g, b, t));
    });
    if (p.handle <= 0.5) brew(g, t, p, bob);
    if (!f.front && p.tip < 0.01 && s.enraged < 0.6) shoe(g, f); if (p.tip > 0.02) tumble(g, t, s.moodT);
    g.restore();
  }
  /* what he looks like from here once he has gone over: two soles, and under one of them the only thing he ever looked for */
  function tumble(g, t, mt) {
    const up = track(mt, [[0.26, 0], [0.5, 1.1, true], [0.6, 0.94], [0.7, 1]]), k = Math.exp(-Math.max(0, mt - 0.62) * 5) * (mt > 0.62 ? 1 : 0), wig = smooth(0.95, 1.05, mt) * (1 - smooth(1.3, 1.4, mt)), bye = 330 * inCubic(clamp((mt - 3.1) / 0.8)), feel = track(mt, [[1.45, 0], [1.75, 1], [1.95, 1]]), got = mt > 1.98, lift = track(mt, [[1.98, 0], [2.3, 1, true]]);
    const foot = [0, 1].map((i) => ({ x: X0 + (i ? 70 : -72), y: lerp(170, -112 - (i ? 8 : 0), up) + bye * (i ? 0.92 : 1), r: (i ? 0.17 : -0.17) + (i ? 1 : -1) * (0.1 * k * Math.sin(mt * 38) + 0.07 * wig * Math.sin(t * 24 + i * 2)) }));
    foot.forEach((q, i) => {
      shin(g, [[q.x * 0.5 + X0 * 0.5, 160 + bye, 84], [q.x + (i ? -5 : 5), q.y + 104, 62]]); sock(g, [[q.x + (i ? -5 : 5), q.y + 124, 66], [q.x + (i ? -4 : 4), q.y + 100, 62], [q.x, q.y + 62, 58]]);
      at(g, q.x, q.y, q.r, i ? -0.86 : 0.86, () => K.sole.draw(g), 0.86); if (!i) at(g, q.x, q.y, q.r, 0.86, () => { if (!got) K.sheet.draw(g); else at(g, 0, -57, 0.1, 1, () => K.gum.draw(g, C.skin, C.ink)); });
    });
    // dust where he landed
    if (mt > 0.6 && mt < 1.25) for (let i = 0; i < 8; i++) { const d = i % 2 ? 1 : -1, u = (mt - 0.6) / 0.65, r = (15 + 9 * F.hash(i * 5)) * Math.sin(Math.sqrt(u) * Math.PI), x = X0 + d * (120 + (i >> 1) * 22 + 70 * outCubic(u)), y = -6 - 30 * u - (i % 3) * 12; if (r > 1) { dot(g, x, y, r + 3, r * 0.86 + 3, C.ink); dot(g, x - 1.5, y - 1.5, r, r * 0.86, C.pale); } }
    if (feel > 0.01) {                                              // where is it, where is it, oh
      const tx = lerp(foot[0].x + 52, foot[0].x + 34, feel), x = lerp(tx + wave(t, 19, 5 * (feel < 1 ? 1 : 0)), X0 - 2, lift), y = lerp(lerp(90, foot[0].y + 30, feel), -122, lift) + bye * 1.1;
      sleeve(g, [[X0 + 6, 130 + bye, 60], [lerp(x, X0, 0.4), y + 74, 56], [x, y + 10, 47]]); cuff(g, x, y, lerp(-0.3, 0, lift), 1);
      if (!got) return at(g, x, y, lerp(-0.5, 0, lift), HAND, () => F.hand(g, mix(WIDE, H.limp, feel), SKIN(), { slim: 1.02 }));
      const r = 0.04 + wave(t, 3, 0.03), G = [x + 4, y - 40]; at(g, G[0], G[1], 0, HAND, () => at(g, 0, 0, -Math.PI / 2, 1, () => F.hold.sheet(g, SKIN(), { wrist: [-53, -5] }, () => at(g, 0, 0, Math.PI / 2, 1 / HAND, () => at(g, x - 4 - G[0], y - 88 - G[1], r, 1.16, () => K.plan.draw(g))))));       // by its lower edge: the thumb lies on it, the fingers are behind it
    }
  }
  /* the air, going round with him */
  function whirl(g, t, p) { const k = Math.sin(p.spin / 2 * Math.PI); for (let i = 0; i < 8; i++) { const d = i % 2 ? 1 : -1, y = -268 + (i >> 1) * 62 + 8 * F.hash(i), x = X0 + d * (112 + 12 * F.hash(i * 3)), l = (52 + 38 * Math.sin(t * 31 + i * 2.1)) * k; if (l > 6) line(g, [[x, y, 0.6], [x + d * l * 0.4, y - 3, 7 * k], [x + d * l, y - 11, 0.5]], i % 3 ? C.pale : C.hair); } }
  /* the back of the chair */
  function shell(g) {
    const lit = pot === 'full' ? C.ink : C.edge; K.arms.forEach((q, i) => { q.forEach((f) => { if (lit !== C.ink) f.black(g, C.faint); f.draw(g, C.cloth, C.ink); }); K.armHi[i].fill(g, C.pale); });
    if (lit !== C.ink) K.shell.black(g, lit); K.shell.draw(g, C.cloth, C.ink); K.shell.within(g, () => { K.shellSh.fill(g, C.ink); K.shellRim.fill(g, pot === 'full' ? C.cloth : C.far); if (lit !== C.ink) K.shellNap.fill(g, C.nap); }); K.shellLn.fill(g, pot === 'full' ? C.ink : C.faint); K.shellHi.fill(g, C.pale); K.nails.fill(g, C.ink); K.nailsIn.fill(g, C.nail);
  }
  /* four fingers over the top of a chair */
  function cling(g, b, t) { for (let i = 3; i >= 0; i--) { const x = b.x + b.d * (i * 15 - 34), q = Math.sin(t * 27 + i) * 0.6; tube(g, [[x, b.y - 26, 17], [x + b.d, b.y - 12 + q, 17.5], [x + b.d * 2, b.y + 14 + q - (i === 3 ? 7 : i === 0 ? 3 : 0), 15]], C.skin, { w: [1.6, 5], ink: C.ink, round: 1 }); } }
  /* the chair from behind, going round */
  function backside(g, t, p) { at(g, p.hx, p.hy, -p.turn, SIZE * p.size, () => { K.hair.draw(g, C.hair, C.ink); K.mop.fill(g, C.hair); K.mopLn.fill(g, C.ink); }); at(g, X0, -18, 0, 1.06, () => shell(g)); }

  /* after half health: his hand on the edge of your page. The back of it is on his side, four fingers lie over the edge, the thumb is behind it, as with everybody, until the hand comes up. 0,0 is on the edge.
     tap(i) lifts one finger, off 0..1 the whole hand, press 0..1 he leans on it. Across it is the edge of their window that he holds */
  function clasp(g, tap, off, press) {
    const H = K.palm, o = { w: [2.2, 6], ink: C.ink }, Q = H.x.map((x, i) => { const e = clamp(Math.max(tap(i), off)), w = H.w[i]; return { e, w, x: x + (i - 1.5) * press * 3, r: H.root[i] - press * 4, y: H.tip[i] - w * 0.9 * e + press * 2 }; });
    tube(g, [[-330, 4, 82], [-190, -16, 74], [-88, -32, 58]], C.cloth, { ink: C.edge, w: pot === 'full' ? [3, 8.5] : [0.4, 4.4], shade: pot === 'full' ? 1.1 : -1.6, inside: (c, u, N) => cord(c, u, N, 0.2) });
    if (off < 0.4) { const z = 1 - off * 2.5; g.save(); g.beginPath(); g.rect(-300, 3, 600, 200); g.clip(); for (const q of Q) { const d = (7 + q.e * 7) * z; tube(g, [[q.x + d, -10, q.w], [q.x + d, q.y - q.w * 0.5 + 3 + q.e * 6 * z, q.w * 0.94]], C.ink, { w: [0, 0] }); } g.restore(); }
    if (off > 0.3) tube(g, [[-4, -38, 30], [44, -26, 28], [73, -6, 21]].map((v, i) => [v[0], v[1] - 7 * off * i, v[2]]), C.skin, { ...o, blunt: 1.1, shade: 0.9 });
    K.back.draw(g, C.skin, C.ink); K.back.within(g, () => K.backSh.fill(g, C.ink));
    for (const { x, w, r, y, e } of Q) { const k = -w * 0.1 - e * w * 0.4;
      tube(g, [[x, r, w * 0.96], [x, k, w * 1.06], [x, y - w * 0.46, w * 0.9]], C.skin, { ...o, blunt: 1.05, root: w * 0.95, inside: () => { g.fillStyle = C.ink; g.beginPath(); for (const [a, b] of [[0.5, r - w * 0.1], [0.36, k], [0.34, y - w * 0.5], [0.12, y - w * 0.08], [-0.1, y + w * 0.2], [0.9, y + w * 0.2], [0.9, r - w * 0.1]]) g.lineTo(x + w * a, b); g.fill(); } });
      line(g, [[x - w * 0.34, r + w * 0.12, 0.6], [x - w * 0.02, r - w * 0.1, 5], [x + w * 0.3, r + w * 0.1, 0.6]], C.ink); }
    at(g, -72, -36, Math.PI / 2 + 0.06, 1.08, () => { K.wrist.draw(g, C.cloth, C.ink); if (pot !== 'full') K.welt.fill(g, C.edge); });
  }
  function hisHand(g, t, s) {
    const p = act(t, s), f = step(t, s, p); if (f.front && p.tip < 0.01 && p.foot > 0.01) shoe(g, f);
    if (p.palm > 0.5) { const q = corner(82, 2), v = Math.max(s.lift, 1 - p.palm) * 2, tap = (i) => { const k = (t * 2.7) % 1 * 3.2 - (3 - i) * 0.5; return p.press < 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; }; if (v < 1) at(g, q.x - (Stage.view.side ? Math.max(175, q.x - Stage.view.l + 100) : 175) * v * v, q.y - 40 * v, -0.2 * v, 1.12, () => clasp(g, tap, v, clamp(Math.max(0, p.press) + s.hurt))); }
    if (p.over > 0.5) { const b = bones(p)[1]; g.save(); sill(g, () => { g.translate(p.roll + SEAT[0], SEAT[1]); front(g, b, p, 0, BACK); }); g.restore(); }
  }

  const student = (g, t, s) => twice(g, s, () => him(g, t, s)), studentHand = (g, t, s) => twice(g, s, () => hisHand(g, t, s));

  function build() { B = {}; wall = true; Object.assign(now, { text: 'WHATEVER', was: null, t0: -99 }); L = {}; buildRoom(); buildKyle(); L.board.paint(); K.sprites.forEach((s) => { if (s.pot === 'bare') s.bake(); }); }
  function free() { if (!L) return; for (const k in L) L[k].free(); K.sprites.forEach((s) => s.free()); B = K = L = R = null; }
  BT.Scenes = BT.Scenes || {};
  BT.Scenes.kyle = { moods: ['crossed'], solo: true, palette: PALETTE, build, free, classroom, student, studentHand };
})(window.BT = window.BT || {});

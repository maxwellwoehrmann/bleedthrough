/* BLEEDTHROUGH: Detention. Kyle, the substitute. No, just Kyle.

     CHALK    his handwriting, stroke by stroke, so that it can be written while you watch
     BOARD    the room: what counts today, his name (nearly), what counts next. MOVIE DAY when it gets worse
     KYLE     poses, then parts, then draw
     RULES    the same thing on the page: what counts glows, what does not is struck out
   He is twenty-three, hung over, and he thinks he is your friend. He has lost the lesson plan. You can see where it is.
   Everything he does he does with the chair: he tips, rolls and spins, and his arms come out from behind his head only when they must. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, spatter, bristles } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, track, mix, lay, corner } = F, Stage = BT.Stage;

  const C = { ink: '#14101a', deep: '#5b4bd6', hot: '#ff6b3d', accent: '#d8e04a', pale: '#f5efe4' };
  const SKIN = { fill: C.hot, ink: C.ink, nail: C.pale, hi: C.pale };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const say = (g, str, x, y, size, turn, color, font = 'Display') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });

  let B = null, K = null, L = null;                                   // board, Kyle, layers


  /* ================================================================ CHALK
     Capitals only, he never got round to the small ones. Each letter: how wide it is, then its strokes, in a box one unit high */
  const ABC = {
    A: [0.7, '.03,1 .36,0! .69,1', '.15,.64 .57,.6'], B: [0.62, '.09,0 .1,1', '.07,.02 .52,.1 .47,.41 .12,.48! .62,.56 .56,.94 .08,1'], C: [0.62, '.6,.15 .34,0 .05,.32 .08,.78 .36,1 .61,.86'], D: [0.68, '.1,0 .1,1', '.06,.02 .5,.1 .66,.5 .48,.92 .06,1'],
    E: [0.55, '.53,.02 .1,.04! .1,.97! .55,.98', '.1,.5 .44,.47'], F: [0.53, '.53,.02 .1,.04! .1,1', '.1,.52 .44,.48'], G: [0.7, '.62,.15 .36,0 .05,.32 .08,.8 .38,1 .65,.86! .65,.56! .38,.58'], H: [0.67, '.1,0 .08,1', '.59,0 .61,1', '.09,.52 .6,.48'], I: [0.2, '.1,0 .1,1'],
    J: [0.5, '.42,0 .42,.76 .26,1 .04,.84'], K: [0.62, '.1,0 .1,1', '.57,.02 .13,.55! .61,1'], L: [0.5, '.1,0 .09,.98! .51,.96'], M: [0.84, '.05,1 .13,0! .42,.68! .71,0! .8,1'], N: [0.7, '.08,1 .1,0! .6,1! .62,0'], O: [0.74, '.42,0 .06,.28 .07,.76 .38,1 .69,.72 .67,.24 .33,-.02'],
    P: [0.6, '.1,0 .1,1', '.06,.02 .55,.1 .54,.46 .1,.56'], Q: [0.76, '.42,0 .06,.28 .07,.76 .38,1 .69,.72 .67,.24 .33,-.02', '.46,.7 .74,1.08'], R: [0.62, '.1,0 .1,1', '.06,.02 .54,.1 .52,.44 .12,.52! .62,1'], S: [0.58, '.54,.14 .3,0 .05,.2 .2,.43 .46,.56 .53,.82 .28,1 .03,.86'],
    T: [0.64, '.01,.04 .64,0', '.33,.02 .32,1'], U: [0.67, '.08,0 .08,.72 .33,1 .6,.7 .62,0'], V: [0.64, '.03,0 .33,1! .63,0'], W: [0.94, '.03,0 .23,1! .47,.3! .7,1! .92,0'], X: [0.66, '.05,0 .61,1', '.61,0 .04,1'], Y: [0.62, '.03,0 .31,.48! .61,0', '.31,.48 .29,1'], Z: [0.6, '.05,.03 .56,.02! .04,.97! .6,.98'],
    2: [0.58, '.05,.24 .28,0 .55,.2 .4,.54 .04,.98! .59,.96'], 3: [0.56, '.05,.08 .5,.04! .26,.4! .54,.6 .4,.98 .04,.88'], 4: [0.62, '.44,1 .46,0! .04,.66! .61,.64'], '=': [0.7, '.06,.34 .64,.31', '.06,.68 .64,.66'], '×': [0.62, '.06,.3 .56,.94', '.57,.3 .04,.94'], '.': [0.24, '.1,.93 .13,.98'], '!': [0.2, '.1,0 .09,.68', '.09,.94 .1,.99'],
  };
  /* a line of writing in the middle of x, y (its foot). size: height of a letter. o: fat, wob how badly, most the width it has to fit in, end: from this letter on he runs out of board.
     what comes back can be filled as a whole, or written: run(u) draws the first share u of it and tells where the chalk is */
  const NOWHERE = { beginPath() {}, lineTo() {}, moveTo() {}, closePath() {}, fill() {} };      // to ask where the chalk is without drawing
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
      const b = brush(P.map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)},${v.w.toFixed(1)}${v.c ? '!' : ''}`).join(' '), { rough: 1, dry: 0.07, slit: 2, bristle: 2.4, seed: sd + S.length * 3 + 1 }); S.push({ b, pts, len: len + size * 0.35, at: total }); total += len + size * 0.35;
    }
    const whole = merge(...S.map((q) => q.b)), dry = S.map((q) => q.b.slits);
    return { x0: x - W * z / 2, x1: x + W * z / 2, y, size,
      fill(g, color, back) { whole.fill(g, color); g.fillStyle = back; for (const d of dry) d.fill(g, back); },
      run(g, u, color, back) {
        const D = u * total; let tip = S[0].pts[0], down = false; if (!g) g = NOWHERE;
        for (const q of S) { if (D < q.at) break; const k = clamp((D - q.at) / (q.len - size * 0.35)); if (k >= 1) { q.b.fill(g, color); q.b.slits.fill(g, back); tip = q.pts[q.pts.length - 1]; const nx = S[S.indexOf(q) + 1], gap = clamp((D - q.at - q.len + size * 0.35) / (size * 0.35)); if (nx) tip = [lerp(tip[0], nx.pts[0][0], gap), lerp(tip[1], nx.pts[0][1], gap) - Math.sin(gap * Math.PI) * size * 0.12]; down = false; continue; } const m = Math.max(2, Math.ceil(k * q.pts.length)); line(g, q.pts.slice(0, m).filter((_, i) => i % 3 === 0 || i === m - 1), color); tip = q.pts[m - 1]; down = true; }
        return { x: tip[0], y: tip[1], down };
      } };
  }

  /* ================================================================ BOARD
     What counts, his name, what counts next. The words are the rule, so they are the biggest thing in the room after him */
  const RULES = {
    any: { word: 'WHATEVER', size: 44, note: 'normal rules I guess' },
    slant: { word: 'ONLY DIAGONALS', size: 42, end: 11, note: 'be yourself' },
    four: { word: 'ONLY FOURS', size: 45, note: 'dream bigger' },
    double: { word: 'EVERYTHING ×2', size: 42, note: 'good vibes' },
    swap: { word: 'O = X', size: 50, note: 'we are all marks' },
  };
  const ORDER = Object.keys(RULES), known = (q) => (RULES[q] ? q : null);
  /* a thought to go with it, for phones with a wide board. The writers have the last word on it */
  const noteOf = (q) => { const W = BT.Rules && BT.Rules.WORDS, k = W && W.people && W.people.kyle, r = k && k.rules && k.rules[q]; return ((r && r.note) || RULES[q].note).split(' '); };
  /* what the page has been told last. twist() writes it down, the board and the arm read it */
  const now = { rule: 'any', next: 'slant', left: 3, was: null, t0: -99, told: -99, n: 0 };

  /* the same five rules as signs, in a box 60 wide. pen(points, share of the full weight) draws one chalk line */
  function sign(rule, pen, hot, t = 0) {
    if (rule === 'slant') { pen([[-24, 22], [22, -22]], 1.2); pen([[-22, -20], [24, 22]], 1.2); pen([[8, -24], [23, -23, 1], [23, -8]], 0.9); pen([[-9, -21], [-23, -21, 1], [-22, -7]], 0.9); }
    else if (rule === 'four') for (let i = 0; i < 4; i++) pen([[-24 + i * 16 + (i % 2), -22 + (i % 3) * 2], [-25 + i * 16 - (i % 2), 22 - (i % 2) * 3]], 1.2);
    else if (rule === 'double') { pen([[-28, -10], [-6, 16]], 1); pen([[-6, -11], [-28, 17]], 1); pen([[2, -10], [10, -22], [24, -16], [18, 0], [2, 17, 1], [28, 15]], 1.2); }
    else if (rule === 'swap') { pen([[-14, -16], [-30, -6], [-24, 14], [-8, 12], [-6, -8], [-18, -17]], 1.1); pen([[8, -17], [30, 16]], 1.2); pen([[30, -17], [7, 17]], 1.2); }
    else { pen([[-28, 6], [-18, -12], [-6, 2], [6, 10], [16, -8], [28, -4]], 1.2); }
  }
  const chalkPen = (g, color, w) => (q, k) => line(g, q.map((p, i) => [p[0], p[1], w * k * (i === 0 || i === q.length - 1 ? 0.8 : 1.08), p[2]]), color);

  function paintBoard(g, v) {
    seed(240100); g.fillStyle = C.ink; g.fillRect(-520, -540, 1040, 1700);
    // the wall, as much of it as a short phone shows
    for (const d of [-1, 1]) { g.fillStyle = C.deep; g.fillRect(d > 0 ? 312 : -520, -540, 208, 520); }
    feather('314,-430 318,-230 314,-20', { n: 26, len: [14, 44], w: 12, dir: 0.1, flat: 1 }).fill(g, C.ink); feather('-404,-430 -400,-230 -404,-20', { n: 26, len: [10, 30], w: 12, dir: 0, flat: 1 }).fill(g, C.ink); g.fillStyle = C.ink; g.fillRect(-520, -540, 118, 520);
    for (const d of [-1, 1]) form(d > 0 ? '298,-520! 313,-520! 314,-10! 299,-10!' : '-298,-520! -313,-520! -314,-10! -299,-10!', { w: [2, 5], rough: 1 }).draw(g, C.hot, C.ink);
    // the lady whose class this is. She is at home with a cold and she can feel it
    at(g, -344, -232, -0.05, 1, () => { form('-31,-42! 31,-43! 32,42! -31,43!', { w: [2.4, 6], rough: 0.7 }).draw(g, C.hot, C.ink); form('-23,-34! 23,-35! 24,34! -23,35!', { w: [1.4, 2.4], rough: 0.5 }).draw(g, C.pale, C.ink); blot('-9,-30 0,-35 9,-30 8,-22! 17,-16 18,2 12,8! 12,-8 0,-12 -12,-8! -12,8! -18,2 -17,-16 -8,-22!', { rough: 0.6 }).fill(g, C.ink); blot('-23,35! -20,22 -6,17! 6,17! 20,22 24,34!', { rough: 0.6 }).fill(g, C.ink); brush('-5,13,1.6 0,11.4,2.6 6,13.4,1.4', { rough: 0.2 }).fill(g, C.ink); for (const x of [-6, 6]) { dot(g, x, 0, 6, 5.4, C.ink); dot(g, x, 0, 4, 3.6, C.pale); dot(g, x + 2.2, 0.6, 1.7, 1.9, C.ink); } });
    // and her rules
    at(g, 344, -226, 0.06, 1, () => { form('-30,-44! 30,-42! 29,44! -29,42!', { w: [2.4, 6], rough: 0.8 }).draw(g, C.pale, C.ink); for (let i = 0; i < 3; i++) { say(g, String(i + 1), -17, -25 + i * 26, 22, 0, C.ink); brush(`-6,${-28 + i * 26},1 8,${-29 + i * 26},4 22,${-27 + i * 26},1`, { rough: 0.6 }).fill(g, C.ink); brush(`-6,${-20 + i * 26},1 4,${-20 + i * 26},4 16,${-19 + i * 26},1`, { rough: 0.6 }).fill(g, C.ink); brush(`-26,${-19 + i * 26},2 -4,${-25 + i * 26},6 26,${-29 + i * 26},3`, { rough: 1, dry: 0.2 }).fill(g, C.hot); } });
    // it has been wiped before, with a sleeve
    for (const [q, n, w] of [['-296,-334,12 -120,-329,34 90,-335,36 296,-328,18', 9, 1.5], ['-290,-309,8 -140,-312,18 40,-307,16 210,-310,8', 5, 1.4], ['-270,-352,6 0,-354,12 280,-351,6', 4, 1.3], ['120,-88,6 180,-100,24 292,-90,10', 7, 1.8], ['-294,-130,8 -262,-190,22 -240,-262,8', 7, 1.8]]) bristles(q, { n, w }).fill(g, C.deep);
    // the ledge
    form('-520,-27! 520,-27! 520,-8! -520,-8!', { w: [2.4, 5], rough: 0.9, shade: 1.57 }).draw(g, C.deep, C.ink);  g.fillStyle = C.ink; g.fillRect(-520, -9, 1040, v.b + 60); { const Q = rnd(24); for (let i = 0; i < 16; i++) { const d = i % 2 ? 1 : -1, y = 16 + Q() * Math.max(60, v.b - 20), x = d * Q.range(236, 420), l = Q.range(60, 170); brush(`${x - l},${y},.3 ${x - l * 0.3},${y + 2},${Q.range(1.2, 2.6)} ${x + l},${y - 1},.3`, { rough: 0.7, step: 9 }).fill(g, C.deep); } }
    for (const [x, w, c, r] of [[178, 26, C.pale, 0.04], [214, 15, C.accent, -0.2], [262, 20, C.hot, 0.1]]) at(g, x, -31, r, 1, () => form(`${-w / 2},-4! ${w / 2},-4! ${w / 2 + 1},4! ${-w / 2},4!`, { w: [1.4, 2.6], rough: 0.4 }).draw(g, c, C.ink));
    at(g, -262, -36, -0.03, 1, () => { form('-25,-3! 25,-4! 26,9! -25,9!', { w: [1.8, 4], rough: 0.7 }).draw(g, C.pale, C.ink); form('-23,-15! 23,-16! 25,-3! -25,-2!', { w: [2, 4], rough: 0.6 }).draw(g, C.hot, C.ink); for (const x of [-13, 0, 13]) brush(`${x},-1,1.6 ${x + 1},8,1.6`, { rough: 0.3 }).fill(g, C.ink); });       // there is an eraser. It is brand new
  }
  function buildBoard() {
    seed(240200); B = { words: {}, name: scrawl('KLYE', 0, 0, 26, 240300, { fat: 0.21, wob: 1.5 }), nextUp: scrawl('NEXT', 0, 0, 14, 240340, { fat: 0.21, wob: 0.7 }) };
    ORDER.forEach((q, i) => { const r = RULES[q]; B.words[q] = scrawl(r.word, 0, 0, r.size, 240400 + i * 60, { most: 424, end: r.end, fat: 0.245 }); });
    B.inN = scrawl('IN', 11, 11, 23, 240380, { fat: 0.21, wob: 0.5 }); Object.assign(now, { rule: 'any', next: 'slant', left: 3, was: null, old: null, sign: null, t0: -99, told: -99, n: 0 });
    L.board = Stage.layer(paintBoard);
  }
  /* the caption. While he is at it the old one goes from right to left under his sleeve, then the new one comes from left to right out of his chalk.
     seconds from the moment the rule changed */
  const WRITE = { reach: 0.15, wiped: 0.46, start: 0.55, done: 1.12, back: 1.36 };
  const EDGE = 236;
  /* the strip between the bar with his health in it and his hair: where the foot of the words is, and how big they may be */
  const strip = (N) => { const v = Stage.view, foot = v.r > 300 ? -302 : -306; return { y: foot, k: Math.min(1, (foot - v.t - 5) / N.size) }; };
  const hung = (g, N, fn) => { const q = strip(N); at(g, 0, q.y, 0, q.k, fn); };
  /* where his hand is on the board: {x, y, k 0..1 how much of him is at it, wipe} or null */
  function hand(t) {
    const u = t - now.t0, W = WRITE; if (!now.was || u < 0 || u >= W.back) return null;
    const N = B.words[now.rule], q = strip(N), mid = q.y - N.size * 0.45 * q.k, k = smooth(0, W.reach, u) * (1 - smooth(W.done, W.back, u));
    if (u < W.start) { const v = clamp((u - W.reach) / (W.wiped - W.reach)); return { x: u < W.wiped ? lerp(EDGE - 16, -EDGE + 20, v * v * (3 - 2 * v)) : lerp(-EDGE + 20, N.x0 * q.k, (u - W.wiped) / (W.start - W.wiped)), y: mid + Math.sin(v * 21) * 7, k, wipe: u < W.wiped + 0.02 }; }
    const tip = N.run(null, clamp((u - W.start) / (W.done - W.start))); return { x: tip.x * q.k, y: q.y + tip.y * q.k, k, wipe: false };
  }
  function words(g, t) {
    const u = t - now.t0, W = WRITE, N = B.words[now.rule]; if (!now.was || u < 0 || u >= W.done) return hung(g, N, () => N.fill(g, C.accent, C.ink));
    if (u < W.wiped) {
      const x = u < W.reach ? 999 : hand(t).x - 6; g.save(); g.beginPath(); g.rect(-600, -440, 600 + x, 300); g.clip(); hung(g, B.words[now.was], () => B.words[now.was].fill(g, C.accent, C.ink)); g.restore();
      if (u > W.reach) for (let i = 0; i < 9; i++) { const v = clamp((u - W.reach) / (W.wiped - W.reach)), born = i / 9, a = (v - born) * 1.6; if (a <= 0 || a >= 1) continue; const px = lerp(EDGE - 16, -EDGE + 20, born * born * (3 - 2 * born)) + 14 * F.hash(i * 3), py = -300 + a * a * 90; g.fillStyle = C.accent; for (let j = 0; j < 4; j++) g.fillRect(px + 16 * F.hash(i * 7 + j), py + 18 * F.hash(i * 5 + j * 3), 3.4 * (1 - a), 3.4 * (1 - a)); }
    } else if (u >= W.start) hung(g, N, () => N.run(g, (u - W.start) / (W.done - W.start), C.accent, C.ink));
  }
  /* and what it does to the rest of him: the chair rolls along, the eyes go with it, the foot has to come off your page */
  function scribble(p, t, s) {
    const h = /hurt|dread|dying|roar|crossed|attack/.test(s.mood) ? null : hand(t); if (!h) return; const k = h.k, roll = h.x * (s.calm ? 0.1 : 0.36), m = (key, v) => { p[key] = mix(p[key], v, k); };
    m('roll', roll); m('rock', -0.1); m('y', 6); m('x', 0); m('turn', clamp(h.x / 236, -1, 1) * 0.12); m('foot', 0); m('lead', [clamp((h.x - roll) / 130, -1, 1), -1, 1]); m('open', [1, 1]); m('sq', [0, 0]); m('brow', [[14, 0], [12, 0]]); m('mouth', { w: 25, l: 2, r: -5, top: 3, open: 3, skew: 0.8, tooth: 0, grit: 0, tongue: 0, lip: 7 }); m('blep', 1); m('straw', 0); m('hair', 0.1); m('shades', [2, -84, -0.06]);
    if (k > 0.3) { p.Rb = 0; p.chalk = h.wipe ? 0 : 1; p.wipe = h.wipe ? 1 : 0; } p.Rf = h.wipe ? H.fist : PINCH; p.busy = k; m('Rk', 1); m('Rw', h.wipe ? 0.5 : -0.1); m('R', h.wipe ? [h.x - roll + 6, h.y + 22] : [h.x - roll + 26, h.y + 74]);
  }
  /* MOVIE DAY. The last resort of every substitute there ever was. e 0..1 the screen comes down in front of the board and bounces,
     then the leader runs, and the number in it is how many turns are left before he thinks of something else */
  const TOP = -293, FOOT = -36, SCREEN = 288;
  const clatter = (e) => (e >= 1 ? 1 : e < 0.62 ? Math.pow(e / 0.62, 2) : 1 - 0.13 * Math.sin((e - 0.62) / 0.38 * Math.PI));
  function movie(g, t, s, wide) {
    const e = clamp(s.enraged); if (e <= 0) return; const y1 = lerp(TOP, FOOT, clatter(e)), on = e > 0.7, p = act(t, s), k = BT.Ink.boil, jx = s.calm ? 0 : 1.6 * F.hash(Math.floor(t * 11)), jy = s.calm ? 0 : 1.8 * F.hash(Math.floor(t * 13) + 5), cx = p.hx + p.roll * 0.4 + jx, cy = -170 + jy;
    if (on) { g.fillStyle = C.ink; g.fillRect(-520, -540, 520 - SCREEN, 545); g.fillRect(SCREEN, -540, 520 - SCREEN, 545); if (wide) at(g, -344, -232, -0.05, 1, () => { const b = t % 4.1 < 0.16 ? 0.15 : 1; for (const x of [-7, 7]) { dot(g, x, 0, 6.4, 6.4 * b, C.pale); dot(g, x + 2.6, 0.6, 2.4, 2.6 * b, C.ink); } }); }       // somebody has switched the light off. She is still there
    g.save(); g.beginPath(); g.rect(-SCREEN, TOP - 4, SCREEN * 2, y1 - TOP + 4); g.clip(); g.fillStyle = C.accent; g.fillRect(-SCREEN, TOP - 4, SCREEN * 2, 300);
    if (on) {
      const a = (t * (s.calm ? 0.2 : 0.55) % 1) * TAU - Math.PI / 2; g.fillStyle = C.hot; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 460, -Math.PI / 2, a); g.closePath(); g.fill();
      line(g, [[cx, cy, 2], [cx + Math.cos(a) * 200, cy + Math.sin(a) * 200, 5], [cx + Math.cos(a) * 420, cy + Math.sin(a) * 420, 7]], C.ink);
      line(g, [[-SCREEN, cy, 2.4], [cx, cy + 1, 4], [SCREEN, cy, 2.4]], C.ink); for (const [r, w] of [[139, 6], [157, 3]]) { g.lineWidth = w; g.strokeStyle = C.ink; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); }
      if (now.left > 0) at(g, wide ? -230 : -203, -226 + jy, -0.04, 1, () => { const n = String(Math.min(9, now.left)); BT.Type.text(g, n, 0, 0, 100, C.ink, { align: 'center', dry: false }); });
      if (!s.calm) for (let i = 0; i < 3; i++) { const x = SCREEN * F.hash(Math.floor(t * 5 + i * 0.4) * 7 + i * 31), h = Math.floor(t * 5 + i * 0.4) * 3 + i; line(g, [[x, TOP - 4, 0.8], [x + 3 * F.hash(h), -170, 2.2], [x + 5 * F.hash(h + 1), FOOT, 0.6]], C.ink); }
      // his shadow. it has more hair than he has, and worse intentions
      g.save(); g.translate(cx - 9 - jx + 3 * Math.sin(t * 0.9), p.hy - 8 + 2 * Math.sin(t * 1.3)); g.rotate(p.turn * 0.6); const z = p.size * (1 + 0.1 * p.gloom); g.scale(z, z); K.shadow.fill(g, C.ink, (x, y, o) => { const r = Math.hypot(x, y + 10), d = clamp((r - 100) / 70), w = 1 + d * 0.07 * Math.sin(t * 2.4 + Math.atan2(y, x) * 5); o[0] = x * w; o[1] = y * w; }); g.restore();
    }
    g.restore();
    // the bar at the bottom, and the ring one pulls it with
    form2(g, -SCREEN - 6, y1 - 4, SCREEN + 6, y1 + 9, C.ink); form2(g, -SCREEN, y1 - 1, SCREEN, y1 + 5, C.pale); form2(g, -SCREEN - 10, TOP - 13, SCREEN + 10, TOP + 5, C.ink); form2(g, -SCREEN - 6, TOP - 9, SCREEN + 6, TOP + 1, C.deep);
  }
  function note(g, t) {
    const u = t - now.t0; if (now.was && u >= 0 && u < WRITE.back) return; const w = noteOf(now.rule), n = Math.ceil(w.length / 2);
    at(g, -209, -232, -0.07, 1, () => { [w.slice(0, n).join(' '), w.slice(n).join(' ')].forEach((q, i) => say(g, q, i * 8, i * 24, 22, 0, C.pale, 'Hand')); });
  }
  const form2 = (g, x0, y0, x1, y1, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x0, y0); g.lineTo(0, y0 + 1.4); g.lineTo(x1, y0 - 0.6); g.lineTo(x1 - 1, y1); g.lineTo(10, y1 + 1.2); g.lineTo(x0 + 1, y1 - 0.4); g.fill(); };
  function classroom(g, t, s) {
    const wide = Stage.view.r > 300, dark = s.enraged > 0.7, pen = dark ? C.ink : C.pale; lay(g, L.board); movie(g, t, s, wide); words(g, t);
    at(g, wide ? 240 : 190, wide ? -58 : -60, 0, wide ? 1.3 : 0.94, () => { if (s.enraged < 0.4) B.name.fill(g, C.pale, C.ink); }); if (wide && s.enraged < 0.1) note(g, t);
    if (dark || s.enraged < 0.2) at(g, wide ? (dark ? 236 : 246) : dark ? 201 : 207, dark ? -226 : wide ? -146 : -122, 0, wide || dark ? 1.4 : 0.94, () => { at(g, 0, -27, 0, 1, () => B.nextUp.fill(g, pen, dark ? C.accent : C.ink)); const soon = now.left <= 1 && !s.calm ? 1 : 0; at(g, 0, 0, Math.sin(t * (1.3 + 7.7 * soon)) * (0.02 + 0.07 * soon), 0.68 + 0.06 * soon * Math.max(0, Math.sin(t * 9)), () => sign(now.next, chalkPen(g, soon && !dark ? C.accent : pen, dark ? 8.6 : 7.6), t)); });
  }

  /* ================================================================ KYLE */
  /* two bones. from the shoulder to where the hand is; side 1 bends the elbow clockwise, -1 the other way, 0 is a straight arm. Too far away: the arm gets longer, he does not care */
  function elbow(sx, sy, hx, hy, side, a = 140, b = 117) {
    const dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 1, k = Math.max(1, d / (a + b - 1)), A = a * k, D = clamp((A * A - b * b * k * k + d * d) / (2 * d), -A, A), h = Math.sqrt(Math.max(0, A * A - D * D)) * side;
    return [sx + dx / d * D - dy / d * h, sy + dy / d * D + dx / d * h];
  }
  /* corduroy: ribs down a tube, all in one path */
  function cord(g, s, N, off, sd) {
    const n = s.length; g.fillStyle = C.ink; g.beginPath();
    for (const u of [-0.36, -0.22, -0.08, 0.06, 0.2, 0.34]) { const P = [], Q = []; for (let i = 0; i < n; i++) { const k = i / (n - 1), w = 1.25 * Math.sin(Math.PI * clamp(k * 0.92 + 0.04)) * (0.8 + 0.5 * noise1(i * 0.5, sd + u * 40)), o = u * s[i][2]; P.push([s[i][0] + N[i][0] * (o + w), s[i][1] + N[i][1] * (o + w)]); Q.push([s[i][0] + N[i][0] * (o - w), s[i][1] + N[i][1] * (o - w)]); } P.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); for (let i = n - 1; i >= 0; i--) g.lineTo(Q[i][0], Q[i][1]); g.closePath(); }
    g.fill(); F.combed(g, s, N, off, C.ink, sd);
  }

  function buildKyle() {
    seed(241000); K = { pose: steady(POSE, SPEED), foot: tardy(2.9), lazy: follow(10), look: [gaze(15), gaze(4.4)], load: follow(7), late: [follow(8), follow(8), follow(9)], lag: [0, 0, 0], ducks: 0, sprites: [] };
    // head space: 0,0 is between the eyes
    K.face = form('-60,-66 -76,-28 -80,8 -78,40 -70,70 -48,96 -14,108 22,106 52,92 72,64 80,34 80,0 74,-34 60,-66 0,-84', { w: [2, 6], shade: 0.6, rough: 0.6 });
    K.under = form('-60,74! -56,110 -22,130 26,128 60,106 68,74!', { w: [2, 5] }); K.underSh = blot('-80,86! -40,113 -4,118 20,112 34,94! 90,60! 90,150! -10,150! -30,130 -80,114!', { rough: 0.8 });
    K.sh = blot('104,-96! 50,-70 64,-34 48,-8 62,20 48,44 60,68 38,90 24,122! 120,130! 120,-90!', { rough: 1 }); K.shF = feather('54,-60 62,-34 48,-8 60,20 48,44 58,68 36,92', { n: 17, len: [8, 24], w: 5.5, dir: Math.PI + 0.15 });
    K.stubble = merge(spatter(-42, 82, 0, 6.3, 26, 26, 1.5, 11), spatter(8, 98, 0, 6.3, 22, 18, 1.4, 12)); K.gloom = blot('-120,-150! 120,-150! 112,22! 92,40 78,20! 60,44 40,24! 22,46 4,26! -14,46 -34,24! -52,44 -70,20! -90,38 -112,18!', { rough: 1 }); K.crease = all(['-72,16,.4 -58,22,2 -50,34,.4', '-74,28,.4 -60,35,2 -54,46,.4', '-73,42,.3 -62,48,1.6 -58,56,.3'], brush, { rough: 0.3 });   // he slept on something with a zip
    K.hair = form('-74,40! -92,44 -106,34! -94,26 -90,14! -110,16 -126,2! -108,-4 -102,-20! -122,-22 -136,-42! -114,-42 -106,-56! -124,-68 -130,-92! -108,-82 -94,-90! -104,-110 -100,-132! -84,-114 -66,-116! -62,-134 -40,-146! -40,-128 -22,-126! -6,-144 22,-144! 14,-130 28,-122! 48,-138 74,-130! 64,-116 74,-106! 96,-112 116,-98! 102,-90 104,-76! 124,-72 134,-54! 114,-52 110,-38! 128,-26 130,-6! 112,-12 102,-2! 112,14 104,34! 92,22 78,28! 80,-6 72,-36 58,-54! 38,-62 18,-55 0,-64 -22,-55 -44,-61 -58,-50! -72,-30 -76,-4', { w: [2.4, 7], shade: 0.7, rough: 0.8, step: 5 });
    K.hairSh = all(['150,-120! 118,-90 96,-98! 84,-84 90,-66! 74,-60 84,-40! 80,-22 92,-8! 84,8 92,22! 76,30 80,46! 150,50!', '-60,-52! -44,-76 -20,-66! 0,-84 22,-66! 44,-80 62,-54! 40,-50 0,-56 -30,-48!'], blot, { rough: 0.9 }); K.hairFe = feather('92,-92 86,-64 80,-40 88,-10 84,22', { n: 13, len: [10, 28], w: 6, dir: Math.PI - 0.2 });
    K.strands = all(['-88,24,1 -104,6,5 -112,-2,.6', '-86,0,1 -108,-24,6 -124,-38,.6', '-82,-30,1 -106,-58,6 -120,-82,.6', '-72,-58,1 -88,-88,6 -96,-122,.6', '-48,-72,1 -56,-104,6 -46,-138,.6', '-18,-78,1 -16,-108,6 8,-138,.6', '18,-76,1 28,-102,5 60,-126,.6', '48,-72,1 72,-92,5 104,-96,.6'], brush, { rough: 0.5 });
    K.shine = merge(bristles('-116,-60,4 -98,-84,12 -86,-104,5', { n: 5, w: 1.8 }), bristles('-54,-116,4 -34,-124,12 -8,-116,5', { n: 5, w: 1.8 }), bristles('-118,-14,3 -104,-26,9 -92,-22,4', { n: 4, w: 1.6 }));
    K.locks = [form('-31,-66! -45,-52 -40,-38 -27,-28! -28,-43 -14,-55 -6,-64!', { w: [1.6, 4.4], rough: 0.5 }), form('10,-64! 3,-48 11,-37 24,-32! 20,-45 31,-54 37,-62!', { w: [1.6, 4.4], rough: 0.5 })];
    K.nose = form('-7,2 -9,18 -20,28 -28,40 -22,51 -8,50 2,54 14,51 27,51 32,39 23,27 12,18 9,2 0,-8', { w: [1.6, 5], shade: 0.7, rough: 0.5 }); K.noseSh = blot('6,-10! 12,16 10,34 20,44 18,60! 50,60! 40,0!', { rough: 0.6 });
    K.nostril = merge(blot('-18,46! -14,41 -6,43 -5,48 -12,49!', { rough: 0.3 }), blot('7,48! 10,42 18,41 22,46 15,49!', { rough: 0.3 })); K.tash = all(['-34,60,2.4 -40,68,.4', '-26,57,2.4 -30,66,.4', '-18,57,2.6 -20,65,.4', '18,57,2.6 21,65,.4', '26,56,2.4 31,64,.4', '34,57,2.4 41,64,.4'], brush, { rough: 0.2 });       // all six of them
    K.patch = all(['-6,0,3.6 -4,12,.6', '0,0,4 0,16,.6', '6,0,3.6 5,11,.6'], brush, { rough: 0.2 });
    // the shades. 0,0 is the bridge
    K.lens = form('-60,-16! 0,-20 60,-16! 58,6 42,20 20,18 8,2 0,-2 -8,2 -20,18 -42,20 -58,6', { w: [2, 5], rough: 0.4 }); K.glint = all(['-50,-9,.8 -40,1,5 -33,13,.8', '-39,-12,.6 -31,-4,2.6 -27,6,.5', '20,-9,.8 30,1,5 37,13,.8', '31,-12,.6 39,-4,2.6 43,6,.5'], brush, { rough: 0.3 });
    // body
    K.chair = form('-88,-10! -96,-70 -92,-124 -80,-170 -72,-226 0,-240 72,-226 80,-170 92,-124 96,-70 88,-10!', { w: [2, 5], shade: 0.8, rough: 0.8 });
    K.rest = form('-50,-22 -40,-31 -10,-26 30,-15 47,-4 46,11 33,17 0,8 -42,-6 -51,-13', { w: [2.4, 7], rough: 0.5 }); K.restSh = blot('-56,-14! -10,-3 26,8! 34,-2 50,-4! 60,30! -40,20!', { rough: 0.7 }); K.restHi = brush('-38,-25,1 -8,-20,4.4 24,-10,1', { rough: 0.4 }); K.post = form('8,6! 26,10! 24,80! 10,80!', { w: [2, 4], rough: 0.4 });
    // the back of it, for when he would rather not be here
    K.shell = form('-104,40! -122,-50 -124,-116 -108,-146 -60,-156 0,-153 60,-156 108,-146 124,-116 122,-50 104,40!', { w: [3, 9], shade: 0.8, rough: 0.9 }); K.shellSh = blot('140,-160! 92,-150 74,-100 86,-50 70,0 82,50! 160,50!', { rough: 1.2 }); K.shellFe = feather('90,-146 76,-100 86,-50 72,0 80,40', { n: 16, len: [10, 30], w: 8, dir: Math.PI }); K.shellLn = brush('-84,38,1 -99,-46,4 -102,-106,5 -91,-129,4 -50,-137,3 0,-134,4 50,-137,3 91,-129,4 102,-106,5 99,-46,4 84,38,1', { rough: 0.6 });
    // it is a boss's chair: brass nails, something to put your arms on, and she has had trouble with it before
    { const nails = [[104, 16], [109, -12], [112, -40], [115, -68], [116, -96], [112, -122]].flatMap(([x, y]) => [[x, y], [-x, y]]).concat([[-34, -146], [0, -144], [34, -146]]), knob = (r) => merge(...nails.map(([x, y], i) => blot(Array.from({ length: 6 }, (_, j) => `${(x + Math.cos(j * 1.047 + i) * r).toFixed(1)},${(y + Math.sin(j * 1.047 + i) * r).toFixed(1)}`).join(' '), { rough: 0.2, step: 2 }))); K.nails = knob(4.4); K.nailsIn = knob(2.6); }
    K.arms = [-1, 1].map((d) => ['106,-34! 142,-40! 134,20! 98,44!', '100,-58 128,-68 160,-64 174,-51 168,-38 140,-33 100,-34'].map((q) => form(q.split(' ').map((v) => { const h = v.endsWith('!'), [x, y] = v.replace('!', '').split(','); return `${x * d},${y}${h ? '!' : ''}`; }).join(' '), { w: [2.2, 6], shade: 0.8, rough: 0.5 }))); K.armHi = [-1, 1].map((d) => brush(`${d * 118},-57,1 ${d * 138},-60,4.4 ${d * 156},-55,1`, { rough: 0.3 }));
    K.shellHi = brush('-86,-112,1 -90,-70,7 -84,-26,1', { rough: 0.5 }); K.shellRim = brush('96,-146,4 114,-128,11 119,-92,11 114,-44,11 104,2,10 98,40,8', { rough: 0.6 }); K.note = form('-84,-33! 82,-35! 85,31! -82,34!', { w: [2, 5], rough: 0.6 }); K.tape = all(['-98,-30! -72,-46! -66,-36! -92,-20!', '70,-46! 97,-32! 92,-22! 64,-36!'], blot, { rough: 0.3 });
    K.pad = form('-15,-22 0,-27 13,-21 17,0 12,21 -1,27 -15,20 -18,-1', { w: [1.8, 5], rough: 0.5 }); K.padLn = all(['-8,-10,.5 -2,0,3 -8,11,.5', '2,-14,.5 8,0,2.6 2,14,.5'], brush, { rough: 0.3 }); K.stitch = merge(...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU + 0.2, c = Math.cos(a), d = Math.sin(a); return brush(`${(c * 14).toFixed(1)},${(d * 21).toFixed(1)},2 ${(c * 21).toFixed(1)},${(d * 30).toFixed(1)},2.4`, { rough: 0.2 }); }));
    K.tee = blot('-66,-108! -30,-90 32,-90 72,-108! 86,60! -80,60!', { rough: 0.8 });
    K.logo = all(['-30,-4,.6 -20,-18,3 -14,4,4 -8,-22,3 -2,6,4.4 4,-24,3 10,4,4 16,-18,3 26,-4,.6', '-26,6,.5 0,-2,3 24,6,.5', '-14,4,2 -18,20,.4', '-2,6,2.4 -1,26,.4', '10,4,2 15,20,.4'], brush, { rough: 0.4 });       // the band. nobody can read it, that is how you know they are good
    K.coat = [form('-34,-116! -72,-108 -98,-78 -106,-20 -108,60! -26,60! -30,-10 -20,-66!', { w: [2.6, 7], rough: 0.8 }), form('38,-116! 78,-108 104,-78 114,-20 116,60! 42,60! 44,-10 26,-66!', { w: [2.6, 7], rough: 0.8 })];
    K.lapel = [form('-34,-117! -58,-104 -70,-84! -50,-78! -56,-62! -22,-6! -16,-60!', { w: [2, 5], rough: 0.6 }), form('38,-117! 62,-104 76,-84! 56,-78! 62,-62! 34,-6! 22,-60!', { w: [2, 5], rough: 0.6 })];
    K.coatSh = blot('104,-90! 94,-60 102,-30 92,0 96,60! 140,60! 140,-110!', { rough: 1 }); K.coatFe = feather('100,-86 94,-60 102,-30 92,6', { n: 9, len: [8, 22], w: 6, dir: Math.PI });
    // the mug
    K.mug = F.sprite((g) => {
      brush('24,-46,10 50,-43,10 50,-14,10 24,-11,10', { rough: 0.4, seed: 241801 }).fill(g, C.ink); brush('24,-46,4 47,-41,4 47,-15,4 24,-12,4', { rough: 0.3, seed: 241802 }).fill(g, C.pale);
      const f = form('-30,-62! 0,-55 30,-62! 27,-1! 0,5 -27,-1!', { w: [2.6, 6.5], rough: 0.5, seed: 241803 }); f.draw(g, C.pale, C.ink); f.within(g, () => blot('19,-70! 15,-30 19,10! 40,10! 40,-70!', { rough: 0.8, seed: 241804 }).fill(g, C.ink));
      dot(g, 0, -62, 33.6, 11, C.ink); dot(g, 0, -62.6, 30, 8, C.pale); dot(g, 0, -61.4, 25.4, 5.4, C.ink); brush('-18,-61.4,.6 -8,-59.4,2 4,-59,.6', { rough: 0.2, seed: 241806 }).fill(g, C.hot);
      at(g, -3, -25, -0.05, 1, () => { form('-29,-15.5! 28,-16.5! 29,14.5! -28,15.5!', { w: [1.4, 2.6], rough: 0.5, seed: 241805 }).draw(g, C.accent, C.ink); say(g, 'NOT', -1, -7.5, 14.5, 0, C.ink); say(g, "KYLE'S", 0, 7.5, 14, 0, C.ink); });
    }, [-40, -78, 62, 14], { zoom: 1.1 });
    /* he has been to the staff room */
    K.pot = F.sprite((g) => {
      brush('30,-80,17 72,-82,18 84,-50,17 70,-20,17 46,-18,15', { rough: 0.5, seed: 241810 }).fill(g, C.ink); brush('30,-79,8 70,-80,9 78,-50,8.4 67,-25,8 46,-23,7', { rough: 0.4, seed: 241811 }).fill(g, C.hot);
      const f = form('-30,-76! -50,-54 -56,-26 -48,0! 0,5 48,0! 56,-26 50,-54 30,-76!', { w: [3, 8], rough: 0.5, seed: 241812 }); f.draw(g, C.pale, C.ink); f.within(g, () => { blot('-70,-50! -30,-54 0,-49 30,-54 70,-50! 70,20! -70,20!', { rough: 0.8, seed: 241813 }).fill(g, C.ink); brush('-44,-44,1 -49,-26,5 -43,-6,1', { rough: 0.4, seed: 241814 }).fill(g, C.pale); });
      form('-34,-94! 34,-94! 31,-76! -31,-76!', { w: [2.4, 6], rough: 0.5, seed: 241815 }).draw(g, C.hot, C.ink); form('-34,-94! -50,-99! -33,-80!', { w: [2, 4], rough: 0.4, seed: 241816 }).draw(g, C.hot, C.ink); dot(g, 0, -95, 26, 5.4, C.ink);
      at(g, 2, -26, 0.04, 1, () => { form('-43,-17! 42,-18! 43,16! -42,17!', { w: [1.4, 3], rough: 0.5, seed: 241817 }).draw(g, C.accent, C.ink); say(g, 'ALSO NOT', 0, -8, 15, 0, C.ink); say(g, "KYLE'S", 0, 8, 15, 0, C.ink); });
    }, [-66, -112, 104, 16], { zoom: 1.05 });
    K.shadow = blot('-92,150! -120,110 -110,70! -146,84! -124,40! -164,38! -130,-4! -170,-34! -132,-52! -158,-100! -118,-98! -134,-158! -84,-122! -62,-188! -26,-134! 10,-196! 40,-134! 84,-180! 94,-122! 132,-150! 122,-90! 160,-88! 132,-40! 178,-6! 136,12! 164,60! 118,58! 126,104 100,150!', { rough: 1.6, step: 6 });
    K.sprites.push(K.mug, K.pot); buildShoe();
  }
  /* size nine. local 0,0 is the middle of the sole, the heel is down */
  function buildShoe() {
    seed(242000);
    const sole = form('-40,86 -48,56 -40,20 -44,-14 -57,-48 -55,-84 -31,-111 6,-116 39,-103 57,-74 55,-40 42,-6 40,28 47,60 38,88 0,99', { w: [4, 11], shade: 0.8, rough: 0.7 }), inn = form('-29,75 -35,52 -28,20 -32,-16 -43,-50 -41,-78 -23,-97 6,-101 30,-90 43,-70 41,-40 30,-6 28,30 34,57 27,77 0,85', { w: [1.6, 3.4], rough: 0.6 });
    const tread = all([-90, -77, -64, -51, -38, 34, 47, 60, 73].map((y) => `-52,${y},6 -31,${y - 8},6.6! -10,${y + 6},6.6! 12,${y - 8},6.6! 32,${y + 6},6.6! 52,${y - 4},6`), brush, { rough: 0.5 }), sh = blot('70,-110! 34,-90 42,-50 22,-10 20,30 30,60 18,100! 70,110!', { rough: 1 }), rim = brush('-49,-84,1 -52,-56,5 -41,-18,4 -36,18,5 -43,52,4 -36,78,1', { rough: 0.5 });
    const plan = form('-50,-40! -4,-44 44,-46! 50,-6 47,33! 30,40! 2,41 -44,44! -48,2', { w: [2, 6], shade: 0.8, rough: 0.7 }), fold = form('30,40! 47,33! 34,25!', { w: [1.4, 3], rough: 0.3 }), gum = form('-14,-3 -11,-11 -2,-13 9,-11 15,-4 11,6 1,8 -9,6', { w: [1.6, 4], rough: 0.4 }), lines = all(['-36,16,.6 -4,14,2.2 34,14,.6', '-36,25,.6 -10,24,2.2 12,24,.5'], brush, { rough: 0.4 });
    const paint = (g) => { sole.draw(g, C.hot, C.ink); rim.fill(g, C.pale); inn.draw(g, C.pale, C.ink); inn.within(g, () => { tread.fill(g, C.ink); sh.fill(g, C.ink); }); };
    const paper = (g) => { at(g, -1, -14, 0.09, 1, () => { plan.draw(g, C.pale, C.ink); say(g, 'LESSON', -2, -21, 21.5, 0, C.ink); say(g, 'PLAN', -4, 1, 21.5, 0, C.ink); lines.fill(g, C.ink); fold.draw(g, C.accent, C.ink); }); at(g, 0, -57, 0.1, 1, () => { gum.draw(g, C.hot, C.ink); dot(g, -5, -5, 3, 1.8, C.pale, -0.4); }); };
    K.shoe = F.sprite((g) => { paint(g); paper(g); }, [-74, -130, 74, 114], { zoom: 1.1 }); K.gum = gum;
    K.sole = F.sprite(paint, [-74, -130, 74, 114]); K.name = form('-45,-37! 0,-41 46,-39! 45,1! 0,5 -44,3!', { w: [1.6, 4], rough: 0.8 }); K.plan = F.sprite(paper, [-60, -76, 62, 40], { zoom: 1.2 });
    K.sprites.push(K.shoe, K.sole, K.plan); K.wrist = form('-27,23! 0,26 27,23! 26,0! 0,3 -26,0!', { w: [2.4, 6], rough: 0.5 }); K.slate = form('-58,-27! 57,-29! 59,25! -57,27!', { w: [2, 5], rough: 0.7 }); K.slateIn = blot('-51,-20! 50,-22! 52,18! -50,20!', { rough: 0.7 }); K.bar = form('-8,-38! 8,-38! 8,36! -8,36!', { w: [3, 6], rough: 0.4 }); K.stick = form('-7,-52! 7,-53! 7.6,22! -7,23!', { w: [2, 4.4], rough: 0.5 });
    K.mop = blot('-92,-70 -96,0 -88,40 -40,70 0,76 50,70 90,36 98,0 90,-66 40,-100 -30,-104', { rough: 0.6 }); K.mopLn = all(['8,-62,1 -20,-66,5 -34,-48,6 -20,-34,3 0,-40,.6', '-40,-60,1 -72,-30,8 -84,24,1', '-28,-32,1 -52,10,8 -56,60,1', '-4,-26,1 -14,20,8 -12,74,1', '20,-36,1 28,14,8 26,74,1', '30,-52,1 60,0,8 64,58,1', '34,-68,1 80,-40,7 92,18,1', '10,-78,1 30,-104,6 62,-122,1', '-14,-82,1 -28,-108,6 -30,-132,1', '-40,-76,1 -72,-94,6 -92,-118,1'], brush, { rough: 0.5 });
    K.cuff = form('-11,-41! 11,-39! 15,0 10,41! -11,43! -6,0', { w: [2, 5.5], rough: 0.5 }); K.sock = form('-30,-30! 24,-32! 27,0 24,32! -30,30!', { w: [2, 5], rough: 0.5 }); K.sockLn = all(['-10,-34,4 -6,0,5 -10,34,4', '4,-34,4 8,0,5 4,34,4'], brush, { rough: 0.4 });
    // a knee, and what a knee does to trousers
    K.hole = form('-25,-4! -21,-14 -10,-13! -4,-19 8,-16! 18,-17 24,-5! 27,4 19,11! 10,18 -2,14! -14,17 -22,9!', { w: [1.8, 4], rough: 0.6 }); K.fringe = all(['-27,-6,2.4 -18,-5,.5', '-23,-14,2.4 -15,-9,.5', '-8,-19,2.4 -5,-11,.5', '4,-19,2.4 4,-11,.5', '18,-18,2.4 14,-10,.5', '27,-4,2.4 19,-3,.5', '24,10,2.4 16,6,.5', '6,19,2.4 5,11,.5', '-6,18,2.4 -5,10,.5', '-20,13,2.4 -14,7,.5'], brush, { rough: 0.3 });
  }

  /* an eye that was up all night. d -1 the left one, 1 the right. e: open 0..1.4, ang (+ angry), sq the cheek pushes up, iris, wince, look, dizzy */
  function bulb(g, x, y, d, e, t) {
    const big = 1 + 0.14 * clamp((e.open - 0.9) / 0.4), rx = 30 * big, ry = 27.5 * big;
    // two storeys of bags
    const up = 5 * (e.sq || 0); g.fillStyle = C.deep; g.beginPath(); g.moveTo(x - 28, y + 22 - up); g.quadraticCurveTo(x, y + 34 - up, x + 28, y + 22 - up); g.quadraticCurveTo(x + 18, y + 47 - up, x, y + 47 - up); g.quadraticCurveTo(x - 20, y + 47 - up, x - 28, y + 22 - up); g.fill(); line(g, [[x - 28, y + 25 - up, 0.8], [x - 13, y + 44 - up, 3.4], [x + 10, y + 46 - up, 3.6], [x + 27, y + 26 - up, 0.8]], C.ink);
    if (e.glee > 0.5) { line(g, [[x - 29, y + 9, 2], [x - 16, y - 10, 8], [x, y - 16, 9.5], [x + 17, y - 10, 8], [x + 29, y + 9, 2]], C.ink); for (const q of [-1, 1]) line(g, [[x + q * 30, y + 4, 0.6], [x + q * 37, y - 4, 3], [x + q * 40, y - 13, 0.5]], C.ink); return; }
    if (e.wince > 0.5) { const k = e.wince; line(g, [[x + d * 30, y - 17 * k, 2], [x + d * 2, y - 1, 9], [x - d * 25, y + 6, 10, 1], [x, y + 10, 8], [x + d * 27, y + 19 * k, 1.6]], C.ink); line(g, [[x + d * 20, y - 24, 0.5], [x, y - 14, 3], [x - d * 20, y - 8, 0.6]], C.ink); return; }
    dot(g, x, y, rx + 3.6, ry + 3.6, C.ink); g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.clip(); g.fillStyle = C.pale; g.fillRect(x - 46, y - 46, 92, 92);
    g.fillStyle = C.hot; for (const v of [[30, 0, 19, 6, 11, 3], [28, 13, 17, 15, 9, 21], [-29, 12, -20, 13, -14, 18], [-29, -3, -21, -1, -15, -6]]) line(g, [[x + d * v[0], y + v[1], 3], [x + d * v[2], y + v[3], 2], [x + d * v[4], y + v[5], 0.5]], C.hot);
    const px = x + e.look.x * 16, py = y + 2 + e.look.y * 13, r = 7.6 * e.iris * (e.open > 1 ? 0.8 : 1);
    if (e.dizzy > 0.3) { const q = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 13 - t * 11 * d, k = i / 26 * 19; q.push([x + Math.cos(a) * k, y + 1 + Math.sin(a) * k * 0.92, 3.4]); } line(g, q, C.ink); } else { dot(g, px, py, r, r, C.ink); dot(g, px - r * 0.32, py - r * 0.34, r * 0.28, r * 0.28, C.pale); }
    if (e.open < 1.12) {
      const h = lerp(ry + 2, -ry - 3, e.open), a = e.ang * 9, lid = (dy) => { g.beginPath(); g.moveTo(x - 46, y - 46); g.lineTo(x + 46, y - 46); g.lineTo(x + 46, y + h - d * a * 1.3 + dy); g.quadraticCurveTo(x, y + h - 8 + dy, x - 46, y + h + d * a * 1.3 + dy); g.closePath(); };
      lid(5); g.fillStyle = C.ink; g.fill(); lid(0); g.fillStyle = e.gloom > 0.5 ? C.ink : C.hot; g.fill(); if (e.gloom > 0.5) { g.restore(); return; } line(g, [[x - 25, y + h - 9 + d * a * 0.6, 0.6], [x, y + h - 15, 3], [x + 25, y + h - 9 - d * a * 0.6, 0.6]], C.ink); if (e.open < 0.5) line(g, [[x - 20, y + h - 21, 0.5], [x, y + h - 26, 2.2], [x + 20, y + h - 21, 0.5]], C.ink);
    }
    if (e.sq > 0.05) { const b = y + ry * (1.02 - e.sq * 0.8); for (const [o, c] of [[-4.5, C.ink], [0, C.hot]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - 40, b + 10 + o); g.quadraticCurveTo(x, b - 10 + o, x + 40, b + 10 + o); g.lineTo(x + 40, y + 50); g.lineTo(x - 40, y + 50); g.fill(); } }
    g.restore();
  }
  /* the tip of a tongue, which means that somebody is making an effort */
  function blep(g, t, m, k, y0) { if (k < 0.15) return; const x = m.w * 0.72, y = y0 + m.r * 0.6 + m.top + m.open * 0.5; tube(g, [[x - 9, y - 1, 15], [x + 1, y + 4 * k, 16], [x + 9 * k, y + 13 * k + Math.sin(t * 5) * 1.2, 13]], C.pale, { w: [1.6, 4.4], ink: C.ink, blunt: 1.2 }); line(g, [[x - 5, y + 1, 0.5], [x + 1, y + 6 * k, 2], [x + 5 * k, y + 11 * k, 0.5]], C.ink); }
  function sweat(g, t, k) { if (k < 0.12) return; for (let i = 0; i < 5; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.35 + i * 0.37) % 1, a = -0.9 - i * 0.16; F.drop(g, d * (96 + u * 66), -52 - 9 * i + Math.sin(a) * u * 60 + u * u * 100, (8 - i * 0.6) * k * (1 - u * 0.5), d > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, C.pale, C.ink); } }
  const furry = (g, q) => { line(g, q.map((p) => [p[0], p[1], p[2] + 5.4]), C.ink); line(g, q, C.accent); };
  /* a brow over an eye at x: up lifts it, ang + is angry */
  function brow(g, x, y, d, b) { const [up, ang] = b, k = ang * 12; furry(g, [[x + d * 32, y - 30 - up - k * 0.7, 4], [x + d * 5, y - 40 - up + k * 0.1, 12], [x - d * 26, y - 32 - up + k, 5]]); }

  /* ---- everything that sits on the neck */
  function head(g, t, s, p) {
    const m = { ...p.mouth }, drop = Math.max(0, m.open - 17) * 0.86, jaw = (x, y, o) => { const k = smooth(38, 104, y), c = p.suck * Math.exp(-Math.pow((y - 56) / 26, 2)); o[0] = x * (1 - drop * 0.0012 * k - 0.13 * c); o[1] = y + drop * k; };
    const [lx, ly, lr] = [K.lag[0] * 0.9, K.lag[1] * 0.8, K.lag[2]], up = clamp(p.hair, 0, 1.4), tick = Math.floor(t * 9), wh = (x, y, o) => { const r = Math.hypot(x * 0.9, y + 20), d = clamp((r - 74) / 60), a = Math.atan2(y + 20, x), k = up * d * (0.02 + 0.2 * Math.max(0, Math.sin(a * 13 + tick)) * (0.18 + 0.82 * Math.abs(Math.cos(a)))); o[0] = x * (1 + k) + Math.sin(t * 1.5 + y * 0.03) * 2.6 * d + (lx - lr * (y - 40)) * d; o[1] = y + (y + 20) * k + Math.cos(t * 1.2 + x * 0.03) * 2 * d + (ly + lr * x * 0.6) * d; };
    K.hair.black(g, C.ink, wh);
    K.under.draw(g, C.hot, C.ink); K.under.within(g, () => K.underSh.fill(g, C.ink));
    K.face.draw(g, C.hot, C.ink, jaw); K.face.within(g, () => { K.sh.fill(g, C.ink, jaw); K.shF.fill(g, C.ink, jaw); K.stubble.fill(g, C.ink, jaw); if (p.gloom > 0.02) at(g, 0, (p.gloom - 1) * 90, 0, 1, () => K.gloom.fill(g, C.ink)); }, jaw); if (p.gloom < 0.5) K.crease.fill(g, C.ink);
    const see = [0, 1].map((i) => K.look[i](s, t, p.hx + (i ? 34 : -32), p.hy)), heavy = p.wince[0] + p.wince[1] + p.glee + p.dizzy < 0.4 && !/dread|hurt|attack|rattled|crossed/.test(s.mood) && !p.still ? (i) => Math.max(F.blink(t - i * 0.09, 4.3), s.moodT < 0.2 ? Math.sin(clamp((s.moodT - 0.02 - i * 0.02) / 0.15) * Math.PI) : 0) : () => 0, eye = see.map((q, i) => ({ x: lerp(q.x, p.lead[0], p.lead[2]) + (i ? -1 : 1) * p.conv, y: lerp(q.y, p.lead[1], p.lead[2]) }));
    for (const [i, x, y, d] of [[0, -35, 0, -1], [1, 37, -4, 1]]) bulb(g, x, y, d, { open: p.open[i] * (1 - heavy(i)), ang: p.ang[i], sq: p.sq[i], iris: p.iris, wince: p.wince[i], look: eye[i], dizzy: p.dizzy, glee: p.glee, gloom: p.gloom }, t);
    brow(g, -36, 2, -1, p.brow[0]); brow(g, 38, -4, 1, p.brow[1]);
    K.nose.draw(g, C.hot, C.ink); K.nose.within(g, () => K.noseSh.fill(g, C.ink)); K.nostril.fill(g, C.ink); line(g, [[-14, 30, 0.5], [-8, 24, 3.4], [0, 23, 0.6]], C.pale);
    g.save(); g.translate(1, 68); F.mouth(g, m, { ink: C.ink, teeth: C.pale, tongue: C.hot }, { n: 7, gapAt: 3 }); line(g, [[-m.w - 4, m.l - 10, 0.5], [-m.w - 9, m.l, 3.4], [-m.w - 4, m.l + 9, 0.5]], C.ink); line(g, [[m.w + 4, m.r - 11, 0.5], [m.w + 10, m.r, 4], [m.w + 4, m.r + 10, 0.5]], C.ink); g.restore();
    K.tash.fill(g, C.ink); at(g, 1, 90 + drop + Math.max(0, m.open - 14) * 0.1, 0, 1, () => K.patch.fill(g, C.ink));
    K.hair.draw(g, C.accent, C.ink, wh); K.hair.within(g, () => { K.hairSh.fill(g, C.ink, wh); K.hairFe.fill(g, C.ink, wh); }, wh); K.strands.fill(g, C.ink, wh); K.shine.fill(g, C.pale, wh);
    blep(g, t, m, p.blep, 68); K.locks.forEach((f, i) => at(g, 0, -62, Math.sin(t * 1.4 + i * 2) * 0.05 - lx * 0.012 + lr * 0.6, 1, () => { g.translate(0, 62); f.draw(g, C.accent, C.ink); }));
    at(g, p.shades[0] + lx * 0.15, p.shades[1] + ly * 0.3, p.shades[2] + lr * 0.12, 1.2, () => { K.lens.draw(g, C.ink, p.shades[1] < -108 ? C.pale : C.ink); K.glint.fill(g, C.pale);
      const u = s.mood === 'smug' ? (s.moodT - 0.42) / 0.36 : 9; if (u > 0 && u < 1) { const k = Math.sin(u * Math.PI); g.fillStyle = C.pale; for (const [a, b] of [[30, 3.2], [3.2, 30]]) { g.beginPath(); g.moveTo(-50 - a * k, -8); g.lineTo(-50, -8 - b * k); g.lineTo(-50 + a * k, -8); g.lineTo(-50, -8 + b * k); g.fill(); } } });
    if (s.mood === 'think' && p.busy < 0.1) for (let i = 0; i < 4; i++) { const u = (t * 1.5 + i * 0.27) % 1, r = 3 * (1 - u); dot(g, 44 + 16 * F.hash(i * 7), -120 + 96 * u * u, r + 1.6, r + 1.6, C.ink); dot(g, 44 + 16 * F.hash(i * 7), -120 + 96 * u * u, r, r, C.pale); }
    if (p.nap > 0.04) { const r = (13 + 9 * Math.sin(t * 2.6)) * p.nap; dot(g, 32, 52 + r * 0.5, r + 3, r + 3, C.ink); dot(g, 32, 52 + r * 0.5, r, r, C.pale); dot(g, 32 - r * 0.36, 52 + r * 0.1, r * 0.24, r * 0.16, C.accent, -0.6); }
    sweat(g, t, p.sweat);
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-35, 0, 27], [37, -4, 27]], mouth: [1, 68 + m.top, Math.max(30, m.w)], chin: [0, 107 + drop], brow: [1, -50, 54], top: [0, -104, 84, 46] });
  }

  /* A pose is plain numbers, so any two moods blend. 0,0 is the middle of the desk's far edge; everything but the shoe rides on the chair.
       chair  roll to the side, rock back (1) or forward (-1), spin in half turns, hide 1 he is behind it, tip 0..1 over it goes
       head   x y turn size         eyes  see bulb(). conv: how cross-eyed      glee 1 shut with joy      gloom his hair's shadow comes down
       brow   [up, ang] each        mouth see BT.Figure.mouth      suck on the straw      blep tongue in the corner of the mouth
       L R    where the hands are, Lb Rb 1 behind his head, Lk Rk which way the elbow bends, Lw Rw bend of the wrist, Lf Rf fingers      sho  [half their width, height]
       chalk  1 in his right hand   over 1 that arm is in front of the page      foot 1 on your page, press how hard, tap
       mug    [x, y, turn]          straw 1 in his mouth, 0 left in the mug, cut 1 in two pieces      shades [x, y, turn] in head space, 0,0 is the bridge of his nose
       hair   0 as he slept .. 1 on end      sweat      knee 1: the friend on his knee is frightened as well */
  const H = F.hand, WIDE = { curl: [0, 0.03, 0, 0.06], spread: 1.1, thumb: -1.05, tuck: 0.1, lean: 0 }, PINCH = { curl: [0.5, 0.62, 0.86, 0.94], spread: 0.1, thumb: 0.5, tuck: 0.5, lean: 0 }, SHAKA = { curl: [1, 1, 1, 0], spread: 0.6, thumb: -1.25, tuck: -0.1, lean: 0.1 }, HORNS = { curl: [0, 1, 1, 0.02], spread: 0.45, thumb: 0.8, tuck: 0.6, lean: 0 }, PRESS = { curl: [0.12, 0.08, 0.1, 0.2], spread: 0.5, thumb: -0.5, tuck: 0.3, lean: 0 }, WRAP = { curl: [0.62, 0.66, 0.7, 0.76], spread: 0.1, thumb: -0.3, tuck: 0.5, lean: 0 }, FIRM = { curl: [0.84, 0.86, 0.88, 0.9], spread: 0, thumb: 0.35, tuck: 0.6, lean: 0 };
  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face he pulls lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  const wave = (t, f, a, o = 0) => Math.sin(t * f + o) * a;

  const POSE = {
    idle: {
      x: 0, y: 0, turn: 0.05, size: 1, roll: 0, rock: 0, spin: 0, hide: 0, tip: 0, sho: [72, -84],
      open: [0.5, 0.64], ang: [-0.15, -0.3], sq: [0, 0], iris: 1, wince: [0, 0], conv: 0, dizzy: 0, glee: 0, gloom: 0, lead: [0, 0, 0], brow: [[-2, 0.1], [13, -0.15]],
      mouth: { w: 46, l: -3, r: -13, top: 0, open: 17, skew: 0.3, tooth: 11, low: 0, grit: 0.7, tongue: 0, lip: 6.5 }, suck: 0, blep: 0,
      L: [-36, -256], Lb: 1, Lk: 1, Lw: 0, Lf: H.limp, R: [56, -256], Rb: 1, Rk: 1, Rw: 0, Rf: H.limp, chalk: 0, over: 0,
      foot: 1, press: 0, tap: 1, mug: [47, -4, 0.05], straw: 1, cut: 0, shades: [2, -84, -0.06], hair: 0, sweat: 0, sink: 0, knee: 0,
    },
    /* the shades come down by themselves. it took him a summer to learn that */
    smug: (mt, t) => {
      const k = track(mt, [[0.08, 0], [0.22, 1]]), u = Math.max(0, mt - 0.22), hop = k >= 1 ? Math.exp(-u * 9) * Math.abs(Math.sin(u * 17)) * 13 : 0;
      return { y: 2, x: 4, turn: -0.1 + wave(t, 3.1, 0.02), size: 1.04, rock: 0.4, shades: [1, lerp(-84, 0, k * k) - hop, lerp(-0.06, 0.02, k)], brow: [[8, -0.2], [20, -0.3]], open: [0.4, 0.4],
        mouth: { w: 52, l: -9, r: -25, top: 2, open: 17, skew: 0.4, tooth: 11, grit: 0.8 }, R: [176, -170 + wave(t, 5, 3)], Rb: 0, Rf: SHAKA, Rw: 0.36 + Math.sin(t * 17) * 0.24 * smooth(0.2, 0.34, mt), tap: 2 };
    },
    /* what was it going to be. he scratches his head with the chalk, there is chalk in his hair now */
    think: (mt, t) => ({
      x: -4, y: 2, turn: 0.13, rock: 0.3, open: [0.86, 0.9], ang: [-0.1, -0.2], lead: [0.5, -0.95, 0.92], brow: [[18, -0.2], [1, 0.35]], mouth: { w: 25, l: 2, r: -6, top: 3, open: 3, skew: 0.8, tooth: 0, grit: 0, lip: 7 }, blep: 0.7, straw: 0,
      R: [108 + wave(t, 15, 5), -246 + wave(t, 15, 4, 1)], Rb: 0, Rf: PINCH, Rw: -0.12 + wave(t, 15, 0.1), chalk: 1, tap: 0.4,
    }),
    /* the chair goes back further than he had planned. two wheels. one wheel */
    rattled: (mt, t) => { const k = Math.exp(-Math.max(0, mt - 0.2) * 1.5), w = 5 + 12 * k, f = 9 + 6 * k; return {
      x: wave(t, 7, 3), y: -10, turn: -0.07 + wave(t, 7, 0.03), size: 0.99, rock: 1.1 + wave(t, 7, 0.16), roll: wave(t, 5.2, 4), open: [1.36, 1.3], ang: [0, 0], iris: 0.62, brow: [[24, -0.5], [27, -0.5]], lead: [0, 0.75, 0.5],
      mouth: { w: 25, l: 7, r: 5, top: -3, open: 33 + wave(t, 26, 2), skew: 0, tooth: 8, grit: 0, tongue: 0.7, lip: 7 }, L: [-154 + wave(t, f, w), -196 + wave(t, f, w, 1.6)], Lb: 0, Lf: WIDE, Lw: -0.2, R: [174 + wave(t, f, w, 0.4), -202 + wave(t, f, w, 2.6)], Rb: 0, Rf: WIDE, Rw: 0.2,
      foot: 0, straw: 0, mug: [66 + 8 * k, -14 - 60 * Math.max(0, Math.sin(Math.min(mt / 0.42, 1) * Math.PI)), 0.12 + 0.6 * k], shades: [9, -40, 0.42], hair: 0.7, sweat: 1, knee: 1 }; },
    /* NOT SO LOUD. both hands to the head, and if it was a real one the chair goes all the way round */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.3, 0.8, mt) * 0.7, turnIt = b > 0.7 && !Stage.calm, a = smooth(0.36, 0.92, mt), sp = turnIt && mt < 0.92 ? 2 * a : 0, w = Stage.calm ? 0 : wave(t, 33, 1.6), dz = turnIt ? smooth(0.5, 0.56, mt) : 0;
      return { x: 12 + 24 * b * k + w, y: -4 + 6 * b * k, turn: 0.1 + 0.26 * b * k + (dz ? wave(t, 8, 0.1) : 0), size: 1.02 + 0.05 * b * k, roll: 22 * b * k, rock: 0.9 * k, spin: sp, open: [1.22 * dz, 1.32], ang: [0, 0], iris: 0.5, wince: [1.05 * (1 - dz), 0], dizzy: dz, brow: [[-9, 0.7], [20 + 8 * b, -0.7]], lead: [0.3, -0.2, 0.7],
        mouth: { w: 44 + 6 * b, l: 14, r: 3, top: -7, open: 30 + 14 * b * k + w, skew: -0.4, tooth: 12, low: 9, grit: 1 - dz, tongue: dz, lip: 7 }, L: mix([-112 + 24 * b * k, -166 - 24 * b * k], [-146 + wave(t, 8, 9), -132 + wave(t, 8, 7, 1)], dz), Lb: 0, Lf: mix(PRESS, H.limp, dz), Lw: lerp(-0.3, -0.7, dz), R: mix([126 + 34 * b * k, -150 + 18 * b * k], [166 + wave(t, 8, 9, 2), -136 + wave(t, 8, 7, 3)], dz), Rb: 0, Rf: mix(PRESS, H.limp, dz), Rw: lerp(0.4, 0.7, dz),
        foot: 0, straw: 0, mug: [64, -4 - 70 * b * Math.sin(Math.min(mt / 0.5, 1) * Math.PI), 0.1 + mt * 2 * b * (mt < 0.5 ? 1 : 0)], shades: [2 + 10 * b * k, -84 - 90 * b * Math.sin(clamp(mt / 0.55) * Math.PI), -0.06 + (mt < 0.55 ? TAU * smooth(0, 0.55, mt) : 0)], hair: 0.6 + 0.6 * b * k, sweat: 0.7, knee: 1 };
    },
    /* nobody in this chair */
    dread: (mt, t) => ({ x: 0, y: 1 + wave(t, 31, 0.8), turn: 0.04, size: 1, hide: 1, open: [1.34, 1.36], ang: [0, 0], iris: 0.5, brow: [[23, -0.8], [25, -0.8]], lead: [0, 0.8, 0.8], mouth: { w: 18, l: 6, r: 6, top: 2, open: 5, tooth: 0, grit: 0, skew: 0 }, L: [-90, -132], Lb: 0, Lf: WRAP, R: [110, -132], Rb: 0, Rf: WRAP, foot: 0, straw: 0, mug: [58, 40, 0], shades: [2, -84, -0.12], hair: 0.55, sweat: 1, knee: 1 }),
    /* he is not smiling with his eyes any more. he never was */
    windup: (mt, t) => { const k = smooth(0, 0.8, mt), j = Stage.calm ? 0 : k; return { x: -6 - 4 * k, y: 7 + 9 * k, turn: 0.1 - 0.05 * k, size: 1.08 + 0.08 * k, rock: -0.7, sho: [88, -92 - 6 * k], gloom: 1, open: [0.8, 0.84], ang: [0.5, 0.5], sq: [0.3, 0.3], iris: 0.6, brow: [[-9, 0.9], [-9, 0.9]], mouth: { w: 52, l: -11, r: -17, top: 0, open: 22, grit: 1, skew: 0, tooth: 11 },
      L: [-116, 60], Lb: 0, Lk: -1, Lf: H.fist, R: [178 + 8 * k + wave(t, 46, 2 * j), -192 - 24 * k + wave(t, 41, 2 * j)], Rb: 0, Rf: PINCH, Rw: 0.3 + 0.35 * k, chalk: 1, press: 1, tap: 0, hair: 0.35 }; },
    /* the hand lands, two frames later the face, and there it stays until you have had a good look */
    attack: (mt) => ({
      x: track(mt, [[0, -10], [0.22, 16], [0.35, -25, true], [0.45, -19], [0.66, -18], [0.96, 0]]), y: track(mt, [[0, 16], [0.22, -14], [0.35, 17, true], [0.45, 8], [0.66, 9], [0.96, 0]]), size: track(mt, [[0, 1.16], [0.22, 1.02], [0.35, 1.28, true], [0.45, 1.22], [0.66, 1.23], [0.96, 1.02]]), turn: track(mt, [[0, 0.05], [0.22, 0.2], [0.35, -0.16, true], [0.47, -0.1], [0.66, -0.11], [1, 0.05]]), rock: track(mt, [[0, -0.7], [0.22, 0.8], [0.34, -1.6, true], [0.66, -1.3], [1, 0]]), sho: [88, -92],
      mug: track(mt, [[0.3, [47, -4, 0.05]], [0.37, [60, -30, 0.3], true], [0.47, [54, -4, -0.06]], [0.55, [53, -4, 0.05]], [1, [47, -4, 0.05]]]),
      gloom: track(mt, [[0.2, 1], [0.32, 0]]), open: [1.2, 1.2], ang: [0.3, 0.3], iris: 0.6, brow: [[2, 0.7], [2, 0.7]], mouth: { w: 46, l: 0, r: -4, top: -4, open: track(mt, [[0, 22], [0.22, 38], [0.35, 58, true], [0.68, 52], [1, 24]]), grit: 0, tooth: 12, low: 7, tongue: 0.8 },
      L: [-116, 60], Lb: 0, Lk: -1, Lf: H.fist, R: track(mt, [[0, [186, -206]], [0.22, [208, -258]], [0.32, [92, 22], true], [0.6, [98, 26]], [0.71, [196, -66]], [0.86, [158, -210]]]), Rb: 0, Rk: track(mt, [[0.24, 1], [0.3, -1, true], [0.61, -1], [0.73, 1]]), Rf: mt < 0.3 ? PINCH : WIDE, Rw: track(mt, [[0, 0.5], [0.22, 0.9], [0.32, 0.3, true], [0.6, 0.3], [0.72, 0.8], [0.86, 0]]), chalk: mt < 0.31 ? 1 : 0, over: mt > 0.28 && mt < 0.7 ? 1 : 0, press: track(mt, [[0.3, 1], [0.36, -1.6, true], [0.46, 1]]), tap: 0, hair: 0.6, straw: 0,
    }),
    /* class dismissed */
    roar: (mt, t) => { const b = Math.abs(Math.sin(t * 6.2)), r = (t % 4.4), sp = Stage.calm || r < 3.4 ? 0 : 2 * smooth(3.4, 4.3, r); return { x: 0, y: -8 + 22 * b, turn: 0.1 * Math.sin(t * 6.2), size: 1.06, roll: wave(t, 1.6, 26), rock: -0.4, spin: sp, sho: [84, -92], glee: 1, open: [0, 0], brow: [[14, -0.3], [16, -0.3]], mouth: { w: 48, l: -9, r: -12, top: -4, open: 56 - 12 * b, tooth: 13, low: 0, grit: 0, tongue: 1, skew: 0 }, blep: 0,
      L: [-128, -250 + 20 * b], Lb: 0, Lf: HORNS, Lw: -0.05, R: [152, -250 + 20 * b], Rb: 0, Rf: HORNS, Rw: 0.05, foot: 0, straw: 0, mug: [92, 8, 0], shades: [2, -84 - 9 * (1 - b), -0.06], hair: 0.45 }; },
    /* two wheels, one wheel, no wheels */
    dying: (mt, t) => { const k = smooth(0.2, 0.62, mt), w = mt < 0.3 ? 1 : 1 - k; return { x: 0, y: -14 * (1 - k), turn: -0.05 - 0.2 * k, size: 1, rock: track(mt, [[0, 0.6], [0.2, 1.6], [0.6, 2.6]]), tip: k * k, open: [1.38, 1.34], ang: [0, 0], iris: 0.45, brow: [[26, -0.7], [28, -0.7]], mouth: { w: 26, l: 8, r: 7, top: -4, open: 40, tooth: 8, grit: 0, skew: 0, tongue: 0.6 },
      L: [-150 + wave(t, 21, 14 * w), -206 + wave(t, 21, 14 * w, 1.6)], Lb: 0, Lf: WIDE, Lw: -0.2, R: [170 + wave(t, 21, 14 * w, 0.6), -212 + wave(t, 21, 14 * w, 2.4)], Rb: 0, Rf: WIDE, Rw: 0.2, foot: 0, straw: 0, mug: [70, -4, 0.1], shades: [4, -100 - 60 * k, 0.5 * k], hair: 0.9, sweat: 1, knee: 1 }; },
    /* dude */
    crossed: (mt, t, s) => { const on = s.cross > 0 && s.cross < 1, k = on ? Math.sin(s.cross * Math.PI) : track(mt, [[0, 0], [0.08, 1], [0.15, 1], [0.32, 0]]), h = on ? 0 : smooth(0.1, 0.26, mt); return { x: 26 * k, y: 16 * k - 4, turn: 0.2 * k + 0.02, size: 1, rock: 0.2, open: [1.06, 1.06], ang: [0, 0], iris: 0.95, conv: 0.98 * h, lead: [0, 0.3, 1], brow: [[21, -0.55], [-7, 0.6]], mouth: { w: 21, l: 8, r: 3, top: 3, open: 2.5, tooth: 0, grit: 0, skew: -0.3, lip: 7 },
      L: [-150, -118 + 10 * (1 - h)], Lb: 0, Lf: WIDE, Lw: -0.95, R: [170, -118 + 10 * (1 - h)], Rb: 0, Rf: WIDE, Rw: 0.95, foot: 0, straw: 1, cut: 1, shades: [7, -80, 0.16], hair: 0.3, knee: 1 }; },
  };
  const SPEED = { idle: 0.44, hurt: 0.05, dread: 0.12, attack: 0.08, rattled: 0.14, windup: 0.42, roar: 0.2, dying: 0.08, crossed: 0.07, smug: 0.3, think: 0.3 };
  /* hit again before the last one is over: he stays in the grimace, instead of coming to it once more from whatever he was doing before */
  const steady = (poses, speed) => { const pose = F.poser(poses, speed), first = speed.hurt; let m = null, u = 0, from = null, q = null; return (s, t) => {
    if (s.mood !== m) { speed.hurt = first; from = q; } else if (m === 'hurt' && s.moodT < u) speed.hurt = -1; m = s.mood; u = s.moodT; q = pose(s, t);
    const d = speed[m] || 0.34; if (d < 0.2 || !from || u >= d) return q; const k = Math.sin(clamp(outBack(u / d)) * Math.PI), far = (a, b) => k * Math.min(90, 0.34 * Math.abs(a[1] - b[1]));      // the slow ones go round his face, never through it
    return { ...q, L: [q.L[0] - far(q.L, from.L), q.L[1]], R: [q.R[0] + far(q.R, from.R), q.R[1]] }; }; };
  /* like Figure.gaze, only that each eye takes its own time. The right one gets there when it gets there */
  function gaze(rate) { let gx = 0, gy = 0, was = -9; return (s, t, x, y) => { const dx = s.look.x - x, dy = s.look.y - y, k = Math.max(240, Math.hypot(dx, dy)), dt = t - was, a = dt > 0 && dt < 0.4 ? 1 - Math.exp(-dt * rate) : 1; gx += (dx / k - gx) * a; gy += (dy / k - gy) * a; was = t; return { x: gx + noise1(t * 1.7, 5 + rate) * 0.05, y: gy + noise1(t * 1.3, 6 + rate) * 0.04 }; }; }
  function follow(rate) { let v = null, lead = 0, last = 0; return (t, to) => { const dt = t - last, k = 1 - Math.exp(-dt * rate * 1.6); last = t; if (v === null || dt <= 0 || dt > 0.4) return (lead = v = to); lead += (to - lead) * k; v += (lead - v) * k; return v; }; }

  /* where things hang. He sits a little off the middle, because of the shoe */
  /* what goes away at once and comes back in its own time */
  function tardy(rate) { let v = null, last = 0; return (t, to) => { const dt = t - last; last = t; return (v = v === null || dt < 0 || dt > 0.4 || to <= v ? to : Math.min(to, v + dt * rate)); }; }
  const X0 = 10, NECK = -176, SIZE = 0.9;

  /* ---- arms */
  function sleeve(g, q, sd, off = 0.12) { tube(g, q, C.deep, { w: [3, 8.5], ink: C.ink, round: 1, blunt: 0.8, inside: (c, s, N) => cord(c, s, N, off, sd) }); }
  function pad(g, x, y, r) { at(g, x, y, r, 1, () => { K.pad.draw(g, C.hot, C.ink); K.padLn.fill(g, C.ink); K.stitch.fill(g, C.pale); }); }      // leather on the elbow, sewn on by somebody's mother
  /* i 0 the arm on the left of the picture, 1 the one on the right */
  function bones(p) {
    return [0, 1].map((i) => { const d = i ? 1 : -1, sx = X0 + d * p.sho[0], sy = p.sho[1], h = i ? p.R : p.L, e = elbow(sx, sy, h[0], h[1], d * (i ? p.Rk : p.Lk)); return { i, d, sx, sy, x: h[0], y: h[1], ex: e[0], ey: e[1], a: Math.atan2(h[0] - e[0], e[1] - h[1]), back: (i ? p.Rb : p.Lb) > 0.5, w: i ? p.Rw : p.Lw, f: i ? p.Rf : p.Lf }; });
  }
  const upper = (g, b) => sleeve(g, [[b.sx, b.sy + 6, 70], [lerp(b.sx, b.ex, 0.5) + b.d * 4, lerp(b.sy, b.ey, 0.5) + 6, 68], [b.ex, b.ey, 58]], 9 + b.i, b.i ? 0 : 0.14);
  function fore(g, b) { const c = Math.sin(b.a), d = -Math.cos(b.a), r = b.back ? 0 : 10; sleeve(g, [[b.ex, b.ey, 57], [lerp(b.ex, b.x, 0.5) - (b.back ? 0 : 0), lerp(b.ey, b.y, 0.5) - (b.back ? 8 : 0), 55], [b.x - c * r, b.y - d * r, b.back ? 46 : 48]], 5 + b.i); }
  /* the arm he leans on. It goes out of the picture and comes back in as the hand on your page */
  function lean(g, p) { const q = corner(-46, -6); sleeve(g, [[X0 - p.sho[0], p.sho[1] + 8, 72], [lerp(X0 - p.sho[0], q.x, 0.55) - 14, lerp(p.sho[1], q.y, 0.4), 72], [q.x, q.y + 12, 70]], 9, 0.14); }
  const HAND = 0.76;
  function paw(g, b, p, o = {}) {
    at(g, b.x, b.y, b.a + b.w, HAND * b.d, () => F.hand(g, b.f, SKIN, { shade: Math.cos(b.a + b.w) > 0.2, slim: 1.02, ...o, prop: !b.i ? null : p.chalk > 0.5 ? () => at(g, -8, -66, -0.5, 1, () => { K.stick.draw(g, C.pale, C.ink); }) : p.handle > 0.5 ? () => at(g, -2, -46, 0.06, 1, () => K.bar.draw(g, C.hot, C.ink)) : null }), HAND);
  }
  function cuff(g, x, y, a, d) { at(g, x, y, a, d, () => { K.wrist.draw(g, C.deep, C.ink); for (const v of [7, 16]) { dot(g, 17, v, 3.8, 3.4, C.ink); dot(g, 16.6, v - 0.4, 2, 1.8, C.accent); } }, 1); }
  /* chalk on the sleeve he writes with. A bit more of it after every rule */
  function dusty(g, b) { const n = Math.min(6, 1 + now.n); at(g, b.x, b.y, b.a, 1, () => { for (let i = 0; i < n; i++) { const x = 15 * F.hash(i * 7 + 2), y = 38 + i * 9 + 5 * F.hash(i * 3), l = 11 + 5 * F.hash(i * 5); line(g, [[x - l, y + 3, 0.6], [x, y, 3.6 + 1.4 * F.hash(i)], [x + l, y - 2, 0.6]], C.pale); } }); }
  const front = (g, b, p) => { if (b.back) return; fore(g, b); if (b.i) dusty(g, b);
    if (b.i && p.wipe) { const c = Math.sin(b.a), d = Math.cos(b.a); pad(g, b.ex - b.d * 2, b.ey, b.d * 0.32); paw(g, b, p); for (const o of [34, 12]) cuff(g, b.x + c * o, b.y - d * o, b.a, 1); return; }       // the sleeve pulled over the fist
    cuff(g, b.x, b.y, b.a, b.d); pad(g, b.ex - b.d * 2, b.ey, b.d * 0.32); paw(g, b, p); };

  /* ---- the shoe. It leaves the way a foot leaves a desk: up over the edge, then down behind it. front: it is still on your side of the page */
  function step(t, s, p) {
    const q = corner(86, -66), u = Math.max(s.lift, 1 - clamp(p.foot)), k = clamp(u / 0.42), v = clamp((u - 0.42) / 0.58), beat = t * 1.9, tap = p.tap * (1 - u) * (Math.floor(beat / 4) % 3 === 1 ? 0 : 1) * Math.max(0, Math.sin(beat * TAU / 2)) * 0.07;
    return { x: q.x + 8 * k + 26 * v + (p.back || 0), y: q.y - 54 * k + 290 * v * v + p.press * 5, r: -0.15 - 0.1 * k - tap + p.press * 0.03, k: 1 - 0.1 * v, front: u < 0.42, gone: v > 0.97, v: smooth(0, 1, v) };
  }
  function shoe(g, f) { if (f.gone) return; at(g, f.x, f.y, 0, f.k, () => { g.translate(4, 92); g.rotate(f.r); g.translate(-4, -92); K.shoe.draw(g); }); }
  /* somebody has drawn a face on his knee. He says it is a friend */
  function chum(g, t, p) { const o = clamp(p.knee); for (const x of [-7, 7]) dot(g, x, -4, 2.4 + o, (3.2 + o * 1.4) * (t % 5.3 < 0.13 ? 0.2 : 1), C.ink); if (o > 0.5) dot(g, 0, 6, 3, 3.6, C.ink); else line(g, [[-9, 3, 1], [-1, 8, 2.6], [9, 2, 1]], C.ink); }
  function leg(g, t, p, f) {
    if (p.hide > 0.5 || p.tip > 0.3) return; const ax = f.x + 26, ay = f.y + 40, v = f.v, kx = lerp(X0 - 44, X0 - 58, v), ky = lerp(-40, 2, v);
    if (v < 0.9) at(g, ax + 2, ay, 0.08, 1, () => { K.sock.draw(g, C.accent, C.ink); K.sockLn.fill(g, C.ink); });
    tube(g, [[X0 + 34, 16 + 40 * v, 108], [kx + 4, ky + 20, 94 - 12 * v], [ax + 30 + 10 * v, ay + 20 * v, 76]], C.deep, { ink: C.ink, w: [3, 9], round: 1, shade: 1.2, blunt: 0.2, inside: (c, u, N) => { if (v < 0.5) F.combed(c, u, N, 0.1, C.ink, 8); } });
    at(g, kx, ky, -0.06, 1, () => { K.hole.draw(g, C.hot, C.ink); K.fringe.fill(g, C.pale); chum(g, t, p); }); if (v < 0.9) at(g, ax + 28, ay - 1, 0.06, 1, () => K.cuff.draw(g, C.pale, C.ink));
  }

  function body(g, t, p) {
    const b = 1 + 0.014 * Math.sin(t * 1.5) * (1 - clamp(p.still)); at(g, X0 - 2 + K.lag[0] * 0.12, 0, 0, p.sho[0] / 72 * (2 - b), () => { K.tee.fill(g, C.ink); at(g, -2, -36, 0, 1, () => K.logo.fill(g, C.accent)); K.coat.forEach((f, i) => { f.draw(g, C.deep, C.ink); if (i) f.within(g, () => { K.coatSh.fill(g, C.ink); K.coatFe.fill(g, C.ink); }); }); K.lapel.forEach((f) => f.draw(g, C.deep, C.ink)); }, b);
  }
  /* a point of the head, on the chair */
  const onHead = (p, x, y) => { const c = Math.cos(p.turn), d = Math.sin(p.turn), k = SIZE * p.size; return [p.hx + k * (c * x - d * y), p.hy + k * (d * x + c * y)]; };
  function drink(g, t, s, p, bob) {
    const [x, y, r] = p.mug, big = p.pot > 0.5, tall = big ? 94 : 60; at(g, x + X0, y + bob, r, 1, () => (big ? K.pot : K.mug).draw(g));
    const c = Math.cos(r), d = Math.sin(r), A = [x + X0 - c * 6 + d * tall, y + bob - d * 6 - c * tall], out = [A[0] + c * 14 + d * 46, A[1] + d * 14 - c * 46], lips = onHead(p, p.mouth.w * 0.62, 68 + p.mouth.r * 0.5 + 9), k = clamp(p.straw), e = [lerp(out[0], lips[0], k), lerp(out[1], lips[1], k)];
    if (p.tip < 0.02 && s.mood !== 'hurt') for (const i of [0, 1]) { const u = (t * 0.34 + i * 0.5) % 1, h = Math.sin(u * Math.PI), x0 = A[0] + 14 + i * 9, y0 = A[1] - 4 - u * 26; if (h > 0.2) line(g, [[x0, y0, 0.5], [x0 + 6 * Math.sin(t * 2 + i), y0 - 12, 4.4 * h], [x0 - 5 * Math.sin(t * 2 + i), y0 - 25, 3 * h], [x0 + 4, y0 - 36, 0.4]], C.pale); }
    if ((s.mood === 'rattled' || s.mood === 'hurt') && s.moodT < 0.95) for (let i = 0; i < 10; i++) {          // every drop leaves when it likes, and none of them comes back
      const u = s.moodT - 0.03 - 0.016 * i, vx = i % 4 ? 40 + 260 * Math.abs(F.hash(i * 7 + 1)) : -30 - 60 * Math.abs(F.hash(i * 7 + 1)), vy = -190 - 330 * Math.abs(F.hash(i * 5 + 2)); if (u < 0.03) continue; const r = (5.6 + 6 * Math.abs(F.hash(i * 3 + 1))) * clamp(1.25 - u * 1.4); if (r > 0.8) F.drop(g, 84 + vx * u, -84 + vy * u + 820 * u * u, r, Math.atan2(vy + 1640 * u, vx), C.hot, C.ink); }       // away from his face, or it looks like something else
    if (p.cut > 0.5) { const m = [lerp(A[0], e[0], 0.5), lerp(A[1], e[1], 0.5)]; straw(g, A[0], A[1], m[0] + 7, m[1] + 6); straw(g, m[0] - 8, m[1] - 8, e[0], e[1]); } else straw(g, A[0], A[1], e[0], e[1]);
  }

  /* run fn on the chair: rolled, tipped, turned */
  function ride(g, t, p, fn) {
    const live = (1 - p.busy) * (1 - clamp(p.still)), rock = p.rock + 0.32 * Math.sin(t * 1.05) * live, roll = p.roll + (6 * Math.sin(t * 0.51) + 3 * Math.sin(t * 1.27 + 1)) * live, z = (1 - 0.05 * rock) * (1 - 0.22 * p.tip), f = Math.cos(p.spin * Math.PI);
    g.save(); g.translate(X0 + roll, 30); g.rotate(-0.15 * p.tip + 0.014 * Math.sin(t * 0.7) * live); g.scale(z * (Math.abs(f) < 0.12 ? 0.12 * Math.sign(f || 1) : f), z); g.translate(-X0, -30 + 270 * p.tip + 5 * rock); fn(); g.restore();
  }
  /* the pose for this frame, with everything he does on his own. Asked twice a frame, answered once */
  let last = null;
  function act(t, s) {
    if (last && last.t === t && last.s === s && last.mt === s.moodT && last.lift === s.lift) return last.p;
    const p = mix(K.pose(s, t), {}, 1); p.busy = p.palm = p.pot = p.handle = p.still = p.nap = p.back = p.buzz = p.wipe = 0; p.foot = K.foot(t, p.foot); const own = K.lazy(t, s.mood === 'idle' && !(s.talk > 0.02) && !hand(t) ? 1 : 0), easy = clamp(K.load(t, /idle|smug|think/.test(s.mood) ? clamp(s.load || 0) : 0));
    wired(p, t, s); if (own > 0.02 && easy < 0.5) antics(p, t, s, own * (1 - easy * 2)); talk(p, t, s); nervous(p, t, s, easy); scribble(p, t, s); { const j = p.buzz * (1 - clamp(p.still)); if (j > 0) { p.x += noise1(t * 21, 3) * 2 * j; p.y += noise1(t * 23, 4) * 1.6 * j; } } p.hx = X0 + p.x; p.hy = NECK + p.y - (s.beat || 0) * 2.4;
    { const to = [p.hx + p.roll, p.hy, p.turn]; K.lag = K.late.map((f, i) => (s.calm ? 0 : clamp(f(t, to[i]) - to[i], i < 2 ? -30 : -0.3, i < 2 ? 30 : 0.3))); }
    if (s.cross > 0 && s.cross < 1) { p.lead = [lerp(-0.95, 0.9, s.cross), lerp(-0.9, 0.95, s.cross), 1]; p.open = p.open.map((v, i) => (p.wince[i] > 0.5 ? v : Math.max(v, 1))); }      // he watches your pen all the way across
    last = { t, s, mt: s.moodT, lift: s.lift, p }; return p;
  }
  /* between two moods he is never idle, only lazy. One round takes 27 seconds: a sip, nearly over backwards, a sip, a word among friends, asleep.
     k fades it when something happens */
  const bump = (v, a, b, c, d) => smooth(a, b, v) * (1 - smooth(c, d, v));
  function antics(p, t, s, k) {
    const m = (key, v, w) => { p[key] = mix(p[key], v, clamp(w * k)); }, calm = s.calm, late = s.enraged > 0.6, u = (t + 1.2) % (late ? 17 : 27);
    const sip = (v, long) => { const a = bump(v, 0, 0.16, long, long + 0.14), g = bump(v, long + 0.12, long + 0.24, long + 0.3, long + 0.5), z = bump(v, long + 0.4, long + 0.55, long + 1, long + 1.3); if (a > 0) { m('suck', 1, a); m('mouth', { w: 24, l: 3, r: -3, top: 4, open: 4, skew: 0.7, tooth: 0, grit: 0 }, a); m('brow', [[10, -0.1], [18, -0.2]], a); m('lead', [0.5, 0.9, 0.8], a); } p.y += (5 * g - 3 * a) * k; if (z > 0) { m('sq', [0.5, 0.5], z); m('mouth', { w: 34, l: -4, r: -8, open: 13, tooth: 9, grit: 0, tongue: 0.7 }, z); } };
    if (late) {
      if (u > 1.5 && u < 5) sip(u - 1.5, 1.5);                    // the whole pot, in one go
      { const a = bump(u, 7, 7.08, 8.9, 9); if (a > 0) { p.still = a * k; m('lead', [0, 0.08, 1], a); m('open', [1.3, 1.3], a); m('mouth', { w: 58, l: -16, r: -18, top: 0, open: 22, grit: 1 }, a); m('brow', [[4, 0], [4, 0]], a); m('turn', 0, a); } }        // everything stops shaking, and that is worse
      { const a = bump(u, 11.2, 11.26, 11.6, 11.66), b = bump(u, 11.7, 11.76, 12.2, 12.3); if (a + b > 0) { m('lead', [a > b ? -1 : 1, 0, 1], a + b); m('turn', a > b ? -0.1 : 0.12, a + b); p.x += (a > b ? -8 : 8) * k * (a + b); } }        // who said that
      { const v = u - 14.2; if (v > 0 && v < 0.5) { const h = Math.exp(-v * 9) * Math.sin(Math.min(1, v * 12) * Math.PI * 0.5); p.y -= 15 * h * k; m('mouth', { w: 16, l: 2, r: 2, open: 12, grit: 0, tooth: 0 }, h); m('hair', 1, h); } } return;
    }
    if (u > 2 && u < 5) sip(u - 2, 1); if (u > 12 && u < 15.4) sip(u - 12, 1.5);
    { const v = u - 6.4; if (v > 0 && v < 3.4 && !calm) {           // the chair has a point of no return. he finds it about here
      const far = track(v, [[0, 0], [0.6, 1.5], [1.2, 1.7], [1.32, -1.5, true], [1.7, 0.2], [2, 0]]), a = bump(v, 0.5, 0.64, 1.3, 1.75), cool = bump(v, 1.75, 1.9, 2.9, 3.2); p.rock += far * k; p.y += (v > 1.2 && v < 1.6 ? 9 * Math.exp(-(v - 1.3) * 9) : 0) * k; p.tap *= 1 - bump(v, 0, 0.1, 3, 3.3);
      if (a > 0) { const w = 9; m('L', [-150 + wave(v, 15, w), -192 + wave(v, 15, w, 1.6)], a); m('R', [170 + wave(v, 15, w, 0.5), -198 + wave(v, 15, w, 2.4)], a); if (a * k > 0.45) { p.Lb = p.Rb = 0; p.Lf = p.Rf = WIDE; } m('foot', 0, a * 1.6); m('open', [1.34, 1.3], a); m('brow', [[22, -0.5], [24, -0.5]], a); m('iris', 0.6, a); m('mouth', { w: 20, l: 6, r: 5, top: 0, open: 17, tooth: 0, grit: 0, skew: 0 }, a); m('hair', 0.5, a); m('knee', 1, a); m('straw', 0, a); }
      if (cool > 0) { m('lead', [v < 2.35 ? -1 : 1, -0.2, 1], cool); m('open', [0.7, 0.8], cool); m('mouth', { w: 13, l: 0, r: 0, top: 6, open: 5, tooth: 0, grit: 0, skew: 0.2, lip: 7 }, cool); m('straw', 0, cool); m('brow', [[14, -0.2], [16, -0.2]], cool); } } }       // nothing happened
    { const v = u - 16.4, a = bump(v, 0, 0.5, 3.1, 3.4); if (a > 0) { p.still = a * k; m('size', 1.16, a); m('y', 23, a); m('turn', 0, a); m('lead', [0, 0.05, 1], a); m('open', [0.84, 0.9], a); m('ang', [0, 0], a); m('iris', 0.75, a); m('mouth', { w: 56, l: -15, r: -18, top: 0, open: 21, skew: 0, grit: 1 }, a); const h = 13 * (bump(v, 1.2, 1.26, 1.36, 1.44) + bump(v, 1.52, 1.58, 1.68, 1.8)); p.brow = [[p.brow[0][0] + h * k, 0], [p.brow[1][0] + h * k, 0]]; m('tap', 0, a); } }       // we are all friends here
    { const v = u - 21.4; if (v > 0 && v < 4.6) { const a = track(v, [[0, 0], [0.9, 0.55], [1.15, 0.2], [2.1, 1], [3.3, 1], [3.36, 0, true]]), up = v > 3.3 ? Math.exp(-(v - 3.3) * 4) : 0; m('open', [0, 0], a); m('turn', 0.26, a * a); p.y += 13 * a * a * k; p.x += 9 * a * a * k; m('mouth', { w: 25, l: 5, r: 9, top: 2, open: 15 + 4 * Math.sin(v * 4), tooth: 6, grit: 0, skew: 0 }, a); m('straw', 0, a * 2); p.nap = a * k * bump(v, 1.6, 2, 3.25, 3.3); m('tap', 0, a); if (up > 0.02 && !calm) { p.y -= 16 * up * k; m('open', [1.35, 1.35], up); m('iris', 0.55, up); m('brow', [[24, -0.5], [26, -0.5]], up); m('hair', 0.8, up); } } }
  }
  function talk(p, t, s) { if (s.talk < 0.02 || s.mood === 'dread') return; const k = Math.abs(Math.sin(t * 11.3)) * (0.7 + 0.3 * Math.sin(t * 4.7)); p.straw *= 1 - smooth(0.05, 0.4, s.talk); p.mouth = { ...p.mouth, open: p.mouth.open * (1 - 0.5 * s.talk) + s.talk * (6 + 22 * k), grit: p.mouth.grit * (1 - s.talk), tongue: Math.max(p.mouth.tongue, 0.8 * s.talk) }; p.brow = [[p.brow[0][0] + 5 * s.talk * k, p.brow[0][1]], [p.brow[1][0] + 4 * s.talk * k, p.brow[1][1]]]; }
  /* s.load. .3 he has seen it, .6 he is still smiling, 1 he would like to hold on to something */
  function nervous(p, t, s, q) {
    if (q < 0.02) return; const a = smooth(0.08, 0.34, q), b = smooth(0.34, 0.66, q), c = smooth(0.68, 1, q), m = (key, v, k) => { p[key] = mix(p[key], v, clamp(k)); }, peek = Math.max(bump(t % 1.7, 0.2, 0.28, 0.8, 0.92), c), shy = clamp(Math.max(p.Rb, p.handle));
    m('lead', [-0.05, 0.98, 1], a * peek); m('brow', [[7, -0.55], [9, -0.6]], b); m('open', [Math.max(p.open[0], 0.95 + 0.3 * c), Math.max(p.open[1], 0.95 + 0.3 * c)], b); m('iris', p.iris * 0.72, b); m('mouth', { ...p.mouth, l: 1 + 2 * c, r: 0, skew: 0, open: 13 + wave(t, 29, 1.4 * b), grit: 1, w: p.mouth.w - 5 * c }, b); p.sweat = Math.max(p.sweat, b * (0.6 + 0.4 * c));
    p.rock += 1.15 * c; p.y += 6 * c; p.turn += -0.06 * c; p.back = 15 * c; p.tap *= 1 - b; p.shades = [p.shades[0], p.shades[1] + (p.shades[1] > -40 ? 21 * b : 0), p.shades[2] + (p.shades[1] > -40 ? 0.05 * b : 0)];
    if (shy > 0 && c > 0) { const w = shy * c; if (p.pot > 0.5) { m('mug', [88, -34, -0.02], w); m('R', [172, -56 + wave(t, 37, 0.8)], w); } else { m('mug', [44, -26, -0.04], w); m('R', [106, -36 + wave(t, 37, 0.8)], w); m('Rw', -0.5, w); if (w > 0.45) { p.Rb = 0; p.Rf = FIRM; } } }
  }
  /* half health: four hundred milligrams. Whatever hung behind his head comes out, and where the foot was there is a hand now */
  function wired(p, t, s) {
    const e = smooth(0.25, 0.8, s.enraged); if (e <= 0) return; const j = p.buzz = (s.calm ? 0 : 1) * e, m = (key, v, k) => { p[key] = mix(p[key], v, k); }, up = clamp(p.Rb), lb = clamp(p.Lb), alive = 1 - clamp(Math.max(...p.wince) + p.glee + p.dizzy);
    p.pot = e; p.palm = p.foot * e; p.foot *= 1 - e; p.hair = Math.max(p.hair, 0.62 * e); p.iris *= 1 - 0.42 * e; p.rock = lerp(p.rock, -0.5, e * p.palm); m('sho', [94, -96], e * 0.8);
    p.y += 27 * p.palm; p.size *= 1 + 0.07 * e * p.palm;
    p.open = p.open.map((v, i) => (p.wince[i] > 0.5 || p.glee > 0.5 ? v : lerp(v, Math.max(v, 1.26 - 0.1 * i - (i ? 0.5 * Math.max(0, Math.sin(t * 31)) * (t % 3.7 < 0.4 ? 1 : 0) : 0)), e * (1 - p.gloom)))); p.ang = p.ang.map((v) => lerp(v, 0, e * alive * (1 - p.gloom)));
    if (up > 0) { m('R', [197, -66], e * up); m('mug', [113, -44, -0.05], e * up); p.x -= 7 * e * up; m('Rk', 1, e); m('Rw', -0.42, e * up); p.handle = up; if (e > 0.4) { p.Rb = 0; p.Rf = up > 0.5 ? FIRM : p.Rf; } m('brow', [[16, -0.35], [22, -0.4]], e * up); m('mouth', { w: 45, l: -2, r: -8, top: 0, open: 20 + 2 * Math.sin(t * 37) * j, skew: 0, tooth: 11, grit: 1, tongue: 0, lip: 6.5 }, e * up); } else m('mug', [p.mug[0] + 26, p.mug[1], p.mug[2]], e);
    if (lb > 0) { m('L', [-128, 60], e * lb); if (e > 0.4) { p.Lb = 0; p.Lk = clamp((p.sho[1] - p.L[1]) / 50, -1, 1); } }
  }
  function student(g, t, s) {
    const p = act(t, s), calm = s.calm ? 0 : 1, blow = s.hurt * s.hurt, bob = Math.sin(t * 1.5) * 1.6, f = step(t, s, p), away = Math.cos(p.spin * Math.PI) < 0, arms = bones(p), near = arms.filter((b) => !b.back && !(b.i && p.over > 0.5) && !(b.i === 0 && p.palm > 0.5)), hid = p.hide > 0.5;
    if (p.sink > 330) return; if (hid !== K.hid) { K.hid = hid; if (hid) K.ducks++; }
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, p.sink - 6 * blow);
    if (p.tip < 0.98) ride(g, t, p, () => {
      if (away) return backside(g, t, p); at(g, X0, 0, 0, 1, () => { K.chair.draw(g, C.ink, C.ink); });
      arms.forEach((b) => { if (b.back) fore(g, b); }); body(g, t, p); if (!hid) { at(g, X0 + 128, -36, 0, 1, () => { K.post.draw(g, C.deep, C.ink); K.rest.draw(g, C.deep, C.ink); K.rest.within(g, () => K.restSh.fill(g, C.ink)); K.restHi.fill(g, C.pale); }); arms.forEach((b) => { if (b.i === 0 && p.palm > 0.5) return lean(g, p); upper(g, b); if (b.back) pad(g, b.ex - b.d * 2, b.ey, b.d * 0.32); }); }
      g.save(); g.translate(p.hx, p.hy); g.rotate(p.turn); g.scale(SIZE * p.size, SIZE * p.size); head(g, t, s, p); g.restore();
    });
    if (p.spin > 0.1 && p.spin < 1.9 && calm) whirl(g, t, p);
    if (s.enraged < 0.6) leg(g, t, p, f);
    if (p.tip < 0.98) ride(g, t, p, () => {
      if (away) return; if (!hid) { drink(g, t, s, p, bob); near.forEach((b) => front(g, b, p)); }
      if (p.hide > 0.02) at(g, X0, 0, 0, clamp(p.hide, 0, 1.06), () => shell(g), 1); if (hid) arms.forEach((b) => cling(g, b, t));
    });
    if (!f.front && p.tip < 0.01 && s.enraged < 0.6) shoe(g, f); if (p.tip > 0.02) tumble(g, t, s.moodT, p.pot > 0.5);
    g.restore();
  }
  /* what he looks like from here once he has gone over: two soles, one of them with his name on it, and the only thing he ever looked for */
  function tumble(g, t, mt, pot) {
    const up = track(mt, [[0.26, 0], [0.5, 1.1, true], [0.6, 0.94], [0.7, 1]]), k = Math.exp(-Math.max(0, mt - 0.62) * 5) * (mt > 0.62 ? 1 : 0), wig = smooth(0.95, 1.05, mt) * (1 - smooth(1.3, 1.4, mt)), bye = 330 * inCubic(clamp((mt - 3.1) / 0.8)), feel = track(mt, [[1.45, 0], [1.75, 1], [1.95, 1]]), got = mt > 1.98, lift = track(mt, [[1.98, 0], [2.3, 1, true]]);
    const foot = [0, 1].map((i) => ({ x: X0 + (i ? 70 : -72), y: lerp(170, -112 - (i ? 8 : 0), up) + bye * (i ? 0.92 : 1), r: (i ? 0.17 : -0.17) + (i ? 1 : -1) * (0.1 * k * Math.sin(mt * 38) + 0.07 * wig * Math.sin(t * 24 + i * 2)) }));
    foot.forEach((q, i) => {
      tube(g, [[q.x * 0.5 + X0 * 0.5, 130 + bye, 104], [q.x + (i ? -6 : 6), q.y + 84, 92]], C.deep, { ink: C.ink, w: [3, 9], round: 1, blunt: 0.3, inside: (c, u, N) => F.combed(c, u, N, 0.05, C.ink, 8 + i) }); at(g, q.x + (i ? -4 : 4), q.y + 78, q.r * 0.6 + Math.PI / 2, 1.16, () => K.cuff.draw(g, C.pale, C.ink));
      at(g, q.x, q.y, q.r, i ? -0.86 : 0.86, () => K.sole.draw(g), 0.86); at(g, q.x, q.y, q.r, 0.86, () => { if (i) { K.name.draw(g, C.pale, C.ink); say(g, 'KYLE', 0, -18, 31, 0.03, C.ink); } else if (!got) K.plan.draw(g); else at(g, 0, -57, 0.1, 1, () => K.gum.draw(g, C.hot, C.ink)); });
    });
    // the mug has been up there all this time. it comes down where it wants to
    const fall = clamp((mt - 0.2) / 0.62), M = { x: lerp(90, foot[1].x + 14, fall), y: lerp(-10, foot[1].y - 97, fall) - 300 * Math.sin(fall * Math.PI) * (1 - fall * 0.3) }, tilt = fall < 1 ? fall * 12.56 : 0.05 + 0.16 * Math.exp(-(mt - 0.82) * 3) * Math.sin((mt - 0.82) * 14) + foot[1].r * 0.4; at(g, M.x, M.y, tilt, 1, () => { g.translate(0, fall < 1 ? 30 : 0); if (pot) { g.scale(0.84, 0.84); K.pot.draw(g); } else K.mug.draw(g); });
    // dust where he landed
    if (mt > 0.6 && mt < 1.25) for (let i = 0; i < 8; i++) { const d = i % 2 ? 1 : -1, u = (mt - 0.6) / 0.65, r = (15 + 9 * F.hash(i * 5)) * Math.sin(Math.sqrt(u) * Math.PI), x = X0 + d * (120 + (i >> 1) * 22 + 70 * outCubic(u)), y = -6 - 30 * u - (i % 3) * 12; if (r > 1) { dot(g, x, y, r + 3, r * 0.86 + 3, C.ink); dot(g, x - 1.5, y - 1.5, r, r * 0.86, C.pale); } }
    if (feel > 0.01) {                                              // where is it, where is it, oh
      const tx = lerp(foot[0].x + 52, foot[0].x + 34, feel), x = lerp(tx + wave(t, 19, 5 * (feel < 1 ? 1 : 0)), X0 - 2, lift), y = lerp(lerp(90, foot[0].y + 30, feel), -136, lift) + bye * 1.1;
      sleeve(g, [[X0 + 6, 130 + bye, 60], [lerp(x, X0, 0.4), y + 74, 56], [x, y + 10, 47]], 3); if (got) at(g, x - 4, y - 88, 0.04 + wave(t, 3, 0.03), 1.16, () => K.plan.draw(g)); cuff(g, x, y, lerp(-0.3, 0, lift), 1); at(g, x, y, lerp(-0.5, 0, lift), HAND, () => F.hand(g, got ? PINCH : mix(WIDE, PINCH, feel), SKIN, { slim: 1.02 }));
    }
  }
  /* the air, going round with him */
  function whirl(g, t, p) { const k = Math.sin(p.spin / 2 * Math.PI); for (let i = 0; i < 8; i++) { const d = i % 2 ? 1 : -1, y = -268 + (i >> 1) * 62 + 8 * F.hash(i), x = X0 + d * (112 + 12 * F.hash(i * 3)), l = (52 + 38 * Math.sin(t * 31 + i * 2.1)) * k; if (l > 6) line(g, [[x, y, 0.6], [x + d * l * 0.4, y - 3, 7 * k], [x + d * l, y - 11, 0.5]], i % 3 ? C.pale : C.accent); } }
  /* the back of the chair. d -1 when it is going round and everything on it is the wrong way about, except what is written there */
  function shell(g, d = 1) {
    K.arms.forEach((q, i) => { q.forEach((f) => f.draw(g, C.deep, C.ink)); K.armHi[i].fill(g, C.pale); });
    K.shell.draw(g, C.deep, C.ink); K.shell.within(g, () => { K.shellSh.fill(g, C.ink); K.shellFe.fill(g, C.ink); K.shellRim.fill(g, C.deep); }); K.shellLn.fill(g, C.ink); K.shellHi.fill(g, C.pale); K.nails.fill(g, C.ink); K.nailsIn.fill(g, C.accent);
    at(g, -2, -68, -0.045 * d, d, () => { K.note.draw(g, C.accent, C.ink); const w = K.ducks % 7 === 6 ? ['NOBODY', 'IN HERE'] : ["NOT KYLE'S", 'CHAIR']; say(g, w[0], -1, -14, 23.5, 0, C.ink); say(g, w[1], -1, 14, 28, 0, C.ink); K.tape.fill(g, C.pale); }, 1);      // when he has had to hide often enough he turns the note over
  }
  /* four fingers over the top of a chair */
  function cling(g, b, t) { for (let i = 3; i >= 0; i--) { const x = b.x + b.d * (i * 15 - 34), q = Math.sin(t * 27 + i) * 0.6; tube(g, [[x, b.y - 26, 17], [x + b.d, b.y - 12 + q, 17.5], [x + b.d * 2, b.y + 14 + q - (i === 3 ? 7 : i === 0 ? 3 : 0), 15]], C.hot, { w: [1.6, 5], ink: C.ink, round: 1 }); dot(g, x + b.d * 2, b.y + 10 + q - (i === 3 ? 7 : i === 0 ? 3 : 0), 5, 6, C.ink); dot(g, x + b.d * 2, b.y + 10 + q - (i === 3 ? 7 : i === 0 ? 3 : 0), 3.2, 4.2, C.pale); } }
  /* the chair from behind, going round */
  function backside(g, t, p) { at(g, p.hx, p.hy, -p.turn, SIZE * p.size, () => { K.hair.draw(g, C.accent, C.ink); K.mop.fill(g, C.accent); K.mopLn.fill(g, C.ink); }); at(g, X0, -18, 0, 1.06, () => shell(g, -1)); }
  function straw(g, x0, y0, x1, y1) { const q = [[x0, y0, 5.4], [lerp(x0, x1, 0.4) + 3, lerp(y0, y1, 0.5), 5.4], [x1, y1, 5]]; line(g, q.map((p) => [p[0], p[1], p[2] + 5]), C.ink); line(g, q, C.pale); for (let i = 0; i < 6; i++) { const k = (i + 0.5) / 6, x = lerp(lerp(x0, q[1][0], k), lerp(q[1][0], x1, k), k), y = lerp(lerp(y0, q[1][1], k), lerp(q[1][1], y1, k), k); dot(g, x, y, 3.2, 2, C.hot, -0.6); } }

  function studentHand(g, t, s) {
    const p = act(t, s), f = step(t, s, p); if (f.front && p.tip < 0.01 && p.foot > 0.01) shoe(g, f);
    if (p.palm > 0.5) { const q = corner(98, -13), tap = (i) => { const k = (t * 2.7) % 1 * 3.2 - (3 - i) * 0.5; return p.press < 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; }; F.grip(g, q.x, q.y, SKIN, { s: 0.72, slim: 0.86, claws: 1.1, drum: tap, lift: Math.max(s.lift, 1 - p.palm), press: Math.max(0, p.press) + s.hurt, arm: () => tube(g, [[-420, 10, 126], [-250, -6, 112], [-142, -16, 92]], C.deep, { ink: C.ink, w: [3, 9], shade: 1.2, inside: (c, u, N) => cord(c, u, N, 0.1, 12) }) }); }
    if (p.over > 0.5) { const b = bones(p)[1]; g.save(); g.translate(p.roll, 0); front(g, b, p); g.restore(); }
  }

  /* ================================================================ RULES  (page space)
     What counts is lit in his chalk, what does not is struck out in it. All of it lies under the marks.
       a.plan.rule, .next   what counts now and what counts after that (see the top of BOARD)
       a.turnsLeft          turns until he changes his mind. 1: when this one is over
       a.x0 a.y0 a.size a.rows a.cols   the squares      a.cells   if there are any with a mark in them, those that count */
  function grid(a) { const c = a.cells && a.cells[0], z = a.size; return { z, rows: a.rows, cols: a.cols, x: a.x0 !== undefined ? a.x0 : c ? c.x - z * (c.c + 0.5) : -z * a.cols / 2, y: a.y0 !== undefined ? a.y0 : c ? c.y - z * (c.r + 0.5) : -z * a.rows / 2 }; }
  /* who stands where. The page knows best, the plan is the second best */
  function marks(a) { const S = BT.Board && BT.Board.state; return S && S.on && S.on.size !== undefined && S.rows === a.rows && S.cols === a.cols ? [...S.on.values()] : (a.cells || []).filter((c) => c.mark).map((c) => ({ r: c.r, c: c.c, who: c.mark })); }
  const lit = (g, q, w) => { line(g, q.map((p) => [p[0], p[1], p[2] * w + 5.4, p[3]]), C.ink); line(g, q.map((p) => [p[0], p[1], p[2] * w, p[3]]), C.accent); };
  const PAGE = {
    any() {},
    /* the corners between the squares are open, the sides are shut */
    slant(g, t, a, G) {
      const { z, x, y, rows, cols } = G, k = z / 88;
      const key = [x, y, z, rows, cols].join(); if (!K.shut || K.shut.key !== key) {
        seed(243000); const list = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const X = x + z * (c + 0.5), Y = y + z * (r + 0.5), j = F.hash(r * 13 + c * 7) * 3 * k; if (c < cols - 1) list.push([X + z * 0.5, Y + j]); if (r < rows - 1) list.push([X + j, Y + z * 0.5]); }
        const all2 = (w) => merge(...list.map(([X, Y], i) => brush(`${X - 9 * k},${Y + 9 * k},${w * 0.8} ${X},${Y},${w} ${X + 9 * k},${Y - 9 * k},${w * 1.1}`, { rough: 0.5, seed: 243000 + i }))); K.shut = { key, ink: all2(9.4 * k), pale: all2(4.8 * k) };
      }
      K.shut.ink.fill(g, C.ink); K.shut.pale.fill(g, C.pale);
      for (let r = 1; r < rows; r++) for (let c = 1; c < cols; c++) { const X = x + z * c, Y = y + z * r, w = Math.max(0, Math.sin(t * 3 - (r + c) * 0.8)), L = z * (0.17 + 0.07 * w); for (const [e, col] of [[3.4 * k, C.ink], [0, C.accent]]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, q = i % 2 ? L + e * 2 : z * 0.05 + e; g.lineTo(X + Math.cos(an) * q, Y + Math.sin(an) * q); } g.closePath(); g.fill(); } }
    },
    /* round four at a time, by hand, wherever four could still be. Three get a line through them */
    four(g, t, a, G) {
      const { z, x, y, rows, cols } = G, k = z / 88, O = new Set(marks(a).filter((m) => m.who === 'O').map((m) => m.r * 9 + m.c)), list = []; for (const [dr, dc] of [[0, 1], [1, 1], [1, 0], [1, -1]]) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const R3 = r + dr * 3, C3 = c + dc * 3; if (R3 >= rows || C3 >= cols || C3 < 0) continue; let ok = true; for (let i = 0; i < 4; i++) if (O.has((r + dr * i) * 9 + c + dc * i)) ok = false; if (ok) list.push([r, c, R3, C3]); }
      if (!list.length) return; const beat = t / 1.5, n = Math.floor(beat), v = beat - n, q = list[(n * 5) % list.length], draw = smooth(0.02, 0.3, v), off = smooth(0.86, 1, v), ax = x + z * (q[1] + 0.5), ay = y + z * (q[0] + 0.5), bx = x + z * (q[3] + 0.5), by = y + z * (q[2] + 0.5), an = Math.atan2(by - ay, bx - ax), L = Math.hypot(bx - ax, by - ay), h = z * 0.41, P = [], N = 54, T = 2 * L + TAU * h;
      for (let i = 0; i <= N; i++) { const u = lerp(off, draw * 1.05, i / N); let d = ((u % 1) + 1) % 1 * T, px, py; if (d < L) { px = d; py = -h; } else if (d < L + Math.PI * h) { const w = (d - L) / h - Math.PI / 2; px = L + Math.cos(w) * h; py = Math.sin(w) * h; } else if (d < 2 * L + Math.PI * h) { px = 2 * L + Math.PI * h - d; py = h; } else { const w = (d - 2 * L - Math.PI * h) / h + Math.PI / 2; px = Math.cos(w) * h; py = Math.sin(w) * h; } const wob = 1 + 0.03 * noise1(i * 0.6, n); px = (px - L / 2) * wob + L / 2; py *= wob; P.push([ax + Math.cos(an) * px - Math.sin(an) * py, ay + Math.sin(an) * px + Math.cos(an) * py, i === 0 || i === N ? 0.5 : 1]); }
      if (draw > 0.02 && off < 0.98) lit(g, P, 6.4 * k);
    },
    /* seen by somebody who has had a long night */
    double(g, t, a, G) {
      const { z, x, y, rows, cols } = G, k = z / 88, dx = (8 + 4 * Math.sin(t * 1.3)) * k, dy = (6 + 4 * Math.cos(t * 1.05)) * k;
      for (let c = 1; c < cols; c++) lit(g, [[x + z * c + dx, y - 4 + dy, 0.6], [x + z * c + dx + 1.4, y + z * rows * 0.5 + dy, 1.1], [x + z * c + dx, y + z * rows + dy, 0.7]], 4.2 * k); for (let r = 1; r < rows; r++) lit(g, [[x - 4 + dx, y + z * r + dy, 0.6], [x + z * cols * 0.5 + dx, y + z * r + dy - 1.4, 1.1], [x + z * cols + dx, y + z * r + dy, 0.7]], 4.2 * k);
      for (const m of marks(a)) if (m.who === 'X') { const X = x + z * (m.c + 0.5) + dx * 1.5, Y = y + z * (m.r + 0.5) + dy * 1.5, u = z * 0.32; lit(g, [[X - u, Y - u, 0.8], [X, Y, 1.1], [X + u, Y + u, 0.8]], z * 0.1); lit(g, [[X + u, Y - u, 0.8], [X, Y, 1.1], [X - u, Y + u, 0.8]], z * 0.1); }
    },
    /* every O has an X in it. He says it was always there */
    swap(g, t, a, G) {
      const { z, x, y } = G, list = (a.cells || []).some((c) => c.mark === 'O') ? a.cells.filter((c) => c.mark === 'O') : marks(a).filter((m) => m.who === 'O');
      list.forEach((m, i) => { const X = x + z * (m.c + 0.5), Y = y + z * (m.r + 0.5), u = z * (0.17 + 0.025 * Math.sin(t * 4 + i * 1.7)), w = z * 0.075; at(g, X, Y, 0.08 * Math.sin(t * 2.3 + i), 1, () => { lit(g, [[-u, -u, 0.8], [0, 0, 1.1], [u, u, 0.8]], w); lit(g, [[u, -u, 0.8], [0, 0, 1.1], [-u, u, 0.8]], w); }); });
    },
  };
  /* a slate that hangs on the edge of the page: what it will be, and in how many turns */
  function slate(g, t, rule, left, flip) {
    const soon = left <= 1, y = -Stage.view.pageH / 2, sway = soon && !Stage.calm ? 0.05 * Math.sin(t * 9) : 0.02 * Math.sin(t * 1.7);
    at(g, 149, y - 37, sway + 0.03, 0.94, () => { g.translate(0, 26); g.scale(1, Math.max(0.06, Math.abs(flip)));
      K.slate.draw(g, C.hot, C.ink); K.slateIn.fill(g, C.ink); at(g, -29, 0, 0, 0.6, () => sign(rule, chalkPen(g, soon ? C.accent : C.pale, 9), t)); B.inN.fill(g, C.pale, C.ink); BT.Type.text(g, String(Math.max(1, Math.min(9, left))), 38, -1, soon ? 36 + 3 * Math.sin(t * 9) : 34, C.accent, { align: 'center', dry: false });
      for (const x of [-44, 44]) { dot(g, x, -25, 5, 5, C.ink); dot(g, x, -25, 2.4, 2.4, C.pale); }
    });
  }
  function twist(g, t, a) {
    if (!K) return; const P = a.plan || {}, rule = known(P.rule) || (a.plan || now.told > 0 ? now.rule : now.rule === 'any' ? 'slant' : now.rule), G = grid(a), W = WRITE, first = now.told < 0; now.next = known(P.next) || now.next; if (a.turnsLeft !== undefined) now.left = a.turnsLeft; now.told = t;
    if (rule !== now.rule) { now.was = first ? null : now.rule; now.t0 = first ? -99 : t; now.rule = rule; if (!first) { now.old = now.sign || now.next; now.n++; } }
    const u = t - now.t0, S = Stage.view, z = S.s / S.p, H2 = S.pageH / 2, busy = now.was && u >= 0 && u < W.done;
    if (!busy) PAGE[now.rule](g, t, a, G);
    else { const h = hand(t), x = h ? h.x * z : 0, half = (r, from, to) => { g.save(); g.beginPath(); g.rect(from, -H2 - 20, to - from, H2 * 2 + 40); g.clip(); PAGE[r](g, t, a, G); g.restore(); };
      if (u < W.wiped) { half(now.was, -240, u < W.reach ? 240 : x); if (u > W.reach) for (let i = 0; i < 7; i++) { const y = lerp(-H2 + 30, H2 - 30, i / 6) + 12 * F.hash(i + Math.floor(t * 20)), r = 9 + 6 * F.hash(i * 3 + Math.floor(t * 15)); dot(g, x + 8 * F.hash(i * 5), y, r + 2.6, r + 2, C.ink); dot(g, x + 8 * F.hash(i * 5) - 1, y - 1, r, r - 0.6, C.pale); } }
      else if (u > W.start) half(now.rule, -240, lerp(-200, 210, (u - W.start) / (W.done - W.start))); }
    const f = now.was ? clamp((u - W.start) / 0.3) : 1; if (now.next) slate(g, t, f < 0.5 && now.old ? now.old : now.next, now.left, now.was && u >= 0 && f < 1 ? Math.cos(f * Math.PI) : 1); if (f >= 1) now.sign = now.next;
  }

  function build() { L = {}; buildBoard(); buildKyle(); for (const k in L) L[k].paint(); K.sprites.forEach((s) => s.bake()); }
  function free() { if (!L) return; for (const k in L) L[k].free(); K.sprites.forEach((s) => s.free()); B = K = L = null; }
  BT.Scenes = BT.Scenes || {};
  BT.Scenes.kyle = { solo: true, palette: C, build, free, classroom, student, studentHand, twist, telegraph: twist, say(o, t) { if (t !== undefined && o.rule !== now.rule) Object.assign(now, { was: now.rule, t0: t }); else if (t === undefined) Object.assign(now, { was: null, t0: -99 }); Object.assign(now, o); } };
})(window.BT = window.BT || {});

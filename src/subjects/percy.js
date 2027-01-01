/* TIC TAC GO: Detention. Percy, teacher's pet.

   He was made with a ruler and a pair of compasses: round eyes, a three-cornered nose, a square smile, freckles in rank and file. One thing
   about him is not under control, and that is the arm. It has been up since September: somebody has built a web between it and his ear. The parts, in order:
     ROOM     a blackboard with one sentence on it, the apples nobody ever took, and a question on the screen
     ONE TWO  his poses before and after half health
     PERCY    parts, then draw
     ARM      the one that is up
     APPLE    the other one, and what it is holding
   At half health the board turns over, and what is on the back of it is what he really thinks */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, inCubic, noise1, seed, merge, form, blot, brush, hatch } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, mix, lay, corner, sill, hash } = F, Stage = BT.Stage;

  const PALETTE = { ink: '#101018', deep: '#c21f3a', hot: '#3fae5a', accent: '#ffd84d', pale: '#f6f0e6' }, INK = '#14100f', BONE = '#f3ecdc';
  /* Two pots of paint, like everybody in here: the whole fight is ink on bone, and what he is really made of comes back with the last blow (s.flood), all of it at once. C is the pot the brush is in right now, and everything
     that is painted asks it at that moment; what is painted ahead and kept says with dyed() which of the two it is. Two colors in a list: before half health and after, because after it everything on him changes to its opposite */
  const POT = {
    bare: { ink: INK, pale: BONE, coat: [INK, INK], trim: [INK, INK], fruit: [INK, INK], leaf: [INK, INK], edge: BONE, nap: BONE, fold: BONE, hair: INK, strand: BONE, gleam: BONE, lock: INK, iris: BONE, tongue: BONE, lick: INK, stud: BONE, spark: BONE, web: '#8d8375', board: '#1e1917', back: INK, smear: '#2b2421', smearB: '#241d1b', chalk: '#8d8375', dusty: '#4a403a', shout: BONE, ledge: '#8d8375', core: '#8d8375', old: '#2b2421', rot: '#4a403a', leafy: '#4a403a', fan: '#2b2421', screen: '#2b2421', light: BONE, sign: '#a89c8a', digits: INK, fly: '#8d8375' },
    dusk: { old: PALETTE.deep, fan: PALETTE.deep },                      // ink on bone, and only the apples are red
    full: { ink: INK, pale: PALETTE.pale, coat: [PALETTE.deep, PALETTE.hot], trim: [PALETTE.hot, PALETTE.deep], fruit: [PALETTE.deep, PALETTE.hot], leaf: [PALETTE.hot, PALETTE.accent], edge: INK, nap: INK, fold: INK, hair: PALETTE.accent, strand: INK, gleam: PALETTE.pale, lock: PALETTE.accent, iris: PALETTE.hot, tongue: PALETTE.deep, lick: PALETTE.pale, stud: PALETTE.accent, spark: PALETTE.accent, web: INK, board: PALETTE.hot, back: PALETTE.deep, smear: '#35964d', smearB: '#a31730', chalk: PALETTE.pale, dusty: PALETTE.pale, shout: PALETTE.accent, ledge: PALETTE.accent, core: PALETTE.pale, old: PALETTE.deep, rot: PALETTE.accent, leafy: PALETTE.hot, fan: PALETTE.hot, screen: '#8d8375', light: PALETTE.accent, sign: PALETTE.pale, digits: PALETTE.deep, fly: INK },
  };
  POT.dusk = Object.assign({}, POT.bare, POT.dusk); const C = Object.assign({}, POT.bare), TONES = ['bare', 'full']; let pot = 'bare';
  const dyed = (which, fn) => { const was = pot; if (was === which) return fn(); pot = which; Object.assign(C, POT[which]); try { return fn(); } finally { pot = was; Object.assign(C, POT[was]); } };
  const SKIN = () => ({ fill: C.pale, ink: C.ink });
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  /* a shape whose edge is ink where the light is not, or light where the lamp is, if it is black on black. draw(g, fill, ink, edge): edge is what the light leaves on it */
  let twins = 260700; const lit = (str, o) => { const q = Object.assign({ seed: twins++ }, o), w = o.w, a = form(str, q), b = form(str, Object.assign({}, q, { w: [Math.min(1, w[0]), w[1] * 0.62], shade: (o.shade === undefined ? 0.9 : o.shade) + Math.PI })); return { draw: (g, fill, ink, edge, warp) => { if (pot === 'full') a.draw(g, fill, ink, warp); else { a.black(g, C.ink, warp); b.draw(g, fill, edge || C.edge, warp); } }, within: (g, fn, warp) => a.within(g, fn, warp), fill: (g, c, warp) => a.fill(g, c, warp) }; };
  /* cloth is dark, and the light gets caught in it on one side: short strokes across the arm, from the edge that looks at the lamp */
  function nap(c, u, N) {
    c.fillStyle = C.nap; c.beginPath(); const n = u.length; for (let i = 2; i < n - 2; i++) for (let m = 0; m < 2; m++) { const [x, y, w] = u[i], b = -N[i][0] * 0.8 - N[i][1] * 0.6, d = b > 0 ? 1 : -1, h = Math.abs(hash(i * 9 + m * 4)), l = w * (0.08 + 0.36 * h) * clamp(Math.abs(b) * 1.6 - 0.3); if (l < 3) continue; const o = m * 0.5 + 0.2 * h, sx = lerp(x, u[i + 1][0], o), sy = lerp(y, u[i + 1][1], o), ax = sx + N[i][0] * d * w * 0.52, ay = sy + N[i][1] * d * w * 0.52, tx = -N[i][1], ty = N[i][0], z = 1.5 + 1.3 * h; c.moveTo(ax - tx * z, ay - ty * z); c.lineTo(ax - N[i][0] * d * l + tx * l * 0.4, ay - N[i][1] * d * l + ty * l * 0.4); c.lineTo(ax + tx * z, ay + ty * z); } c.fill();
  }
  /* a piece of his sleeve, i: which of the two coats. In ink: black, with the light along one side, or nobody would know where he stops and the night begins. bare: no strokes on this one. o.melt: light on the upper side only, because this is a shoulder and not the end of something */
  function cloth(g, q, i, o, bare) { if (pot === 'full') return tube(g, q, C.coat[i], o); tube(g, q, C.ink, Object.assign({}, o, { w: [o.w[1], o.w[1]], inside: null })); tube(g, q, C.coat[i], Object.assign({}, o, { w: [1, 4], shade: 3.7, ink: C.edge, inside: bare ? null : nap }, o.melt ? { w: [-3, 4] } : null)); }
  const mirror = (s) => s.replace(/(^|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');

  /* how hard this blow was, 0.35 .. 1: s.hurt is over in half a second, the face he pulls lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  /* like Figure.poser, but nothing starts and stops together: the eyes are there first, the head follows, the body is dragged along and the hands
     come last. Before a slow move there is a small one the other way. WHEN: [seconds later than the eyes, how long, as a share of the mood's speed].
     Hit again before the last blow is over he stays in it, instead of coming to it once more */
  const WHEN = { lead: [0, 0.28], iris: [0, 0.4], cross: [0, 0.6], open: [0, 0.4], sq: [0, 0.5], wince: [0, 0.6], brow: [0.012, 0.6], mouth: [0.03, 0.75], body: [0.06, 1.1], s: [0.05, 1.05], j1: [0.045, 1.15], j2: [0.03, 1.25], w: [0.03, 1.35], hr: [0.05, 1.25], fg: [0.05, 0.9], ap: [0.02, 1.15], hd: [0.02, 1.15], el: [0.05, 1.1], tr: [0.1, 0.5], page: [0, 1] };
  function actor(poses, speed) {
    let now = null, from = null, mood = null, was = 0, d = 0; const lean = (u) => (u <= 0 ? 0 : u < 0.2 ? -0.085 * Math.sin(u / 0.2 * Math.PI) : outBack((u - 0.2) / 0.8));
    return (s, t) => {
      const m = poses[s.mood] ? s.mood : 'idle', again = m === 'hurt' && mood === m && s.moodT < was, p = poses[m], to = m === 'idle' ? poses.idle : mix(poses.idle, p(s.moodT, t, s), 1);
      // crossed out already: then he goes gently
      if (again) from = null; else if (m !== mood || s.moodT < was) { from = now; d = m === 'dying' && mood === 'crossed' ? 0.6 : speed[m] || 0.34; } mood = m; was = s.moodT; const slow = d >= 0.2; if (!from || s.moodT > d * 1.4 + 0.08) return (now = to);
      now = {}; for (const k in to) { const [late, share] = WHEN[k] || [0.03, 1], u = (s.moodT - late * (slow ? 1 : 0.35)) / (d * share); now[k] = u >= 1 ? to[k] : mix(from[k], to[k], slow ? lean(u) : clamp(u)); } return now;
    };
  }
  /* a value that arrives a little late and a little too far, for whatever hangs off him. k stiffness, d damping */
  function spring(k, d) { let x = null, v = 0, last = 0; return (t, to) => { const dt = t - last; last = t; if (x === null || dt <= 0 || dt > 0.25) { v = 0; return (x = to); } for (let n = Math.ceil(dt / 0.012), h = dt / n; n > 0; n--) { v += ((to - x) * k - v * d) * h; x += v * h; } return x; }; }

  let K = null, L = null, R = null;                                    // kid, layers, room

  /* ================================================================ ROOM
     Detention, after dark. Somebody has made him write it out, and he has, in his best hand, down to the last corner of the board. On the ledge under it all the apples he has brought since September, the oldest on the left. The screen is down and the projector is on,
     and what it asks is the worst thing one can ask him. That is the light in the room, and his arm stands in it.
     worse: old blackboards turn over. On the back it only says one thing; the apples have come round to his way of thinking; and the light falls so that there is his hand once more on the screen, a good deal larger than he is
       L.room L.worse   in ink      + Red: the same, and the apples have their color      + Full: in all of its colors */
  const APPLE = '0,-40! -14,-50 -36,-48 -52,-28 -55,2 -43,32 -21,49 0,45 21,49 43,32 55,2 52,-28 36,-48 14,-50', SHADE = '64,-60! 41,-42 48,-8 33,26 3,41 -34,40! -30,70! 80,70!';
  const slab = (g, a, y, w, h, s) => { g.beginPath(); g.moveTo(a, y); g.lineTo(a + s, y - h); g.lineTo(a + s + w, y - h - 2); g.lineTo(a + w, y - 2); g.fill(); };      // one pane of the window, on anything that has been polished
  const BOT = -146;                                                    // where the board ends and the ledge begins
  const chalk = (g, str, x, y, size, color, font = 'Hand', align = 'left') => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, x, y); };
  const ROW = [[-352, 1], [-300, 0.95], [-252, 0.75], [-204, 0.5], [-154, 0.3]];      // x, age
  /* one a day, the oldest on the left. age 0 this morning .. 1 September */
  function oldApple(g, x, y, r, age, sd) {
    at(g, x, y, hash(sd) * 0.1, r / 50, () => {
      if (age >= 1) {                                                  // it has given up being an apple
        brush('0,-34,9 -5,-56,8 -18,-66,5', { rough: 0.3 }).fill(g, C.chalk); form('-34,-42! 0,-32 34,-44! 13,-16 12,14 36,46! 0,38 -36,46! -13,14 -13,-16', { w: [3.4, 9], rough: 0.6 }).draw(g, C.core, C.ink); blot('6,-36! 34,-44! 13,-16 12,14 36,46! 8,42 14,10 6,-10!').fill(g, C.ink); for (const [y0, y1] of [[-42, -26], [46, 31]]) blot(`-34,${y0}! 0,${y0 + (y1 - y0) * 0.6} 34,${y0 - 2}! 24,${y1} 0,${y1 + (y1 - y0) * 0.45} -24,${y1}!`, { rough: 0.6 }).fill(g, C.old); dot(g, -3, 2, 4, 7, C.ink, 0.2); return;
      }
      const s = age * 11, q = `0,${-38 + s}! -14,${-48 + s} -36,${-46 + s * 1.5} -52,${-26 + s} -54,4 -44,32 -22,48 0,44 22,48 44,32 54,4 52,-26 36,${-46 + s} 14,${-48 + s}`, body = lit(q, { w: [3, 8], rough: 0.4 + age * 1.6, seed: 260050 + sd });
      brush(`0,${-32 + s},8 ${3 - age * 18},${-50 + s},7 ${11 - age * 40},${-62 + s * 2.4},8`, { rough: 0.4 }).fill(g, C.chalk); if (age < 0.4) form('5,-54! 20,-73 46,-73! 35,-54 18,-49', { w: [2, 5], rough: 0.4 }).draw(g, C.leafy, C.ink);
      body.draw(g, C.old, C.ink, C.chalk); body.within(g, () => { blot(SHADE, { rough: 1 }).fill(g, C.ink); if (age > 0.6) blot('-60,8! -36,-4 -22,14 -4,10 8,28! 0,60! -60,60!', { rough: 1.6 }).fill(g, C.rot); if (age > 0.6) for (const [a, b, z] of [[-34, 20, 6], [-16, 30, 5], [-24, -20, 7]]) dot(g, a, b, z, z * 0.8, C.ink); if (age > 0.3) all(['-42,-18,1.4 -30,-8,6 -30,6,1.4', '-20,-34,1.4 -10,-20,6 -14,-4,1.4'], brush, { rough: 0.6 }).fill(g, C.ink); });
      if (age < 0.6) { g.fillStyle = C.chalk; slab(g, -44, -2, 9, 26, 6); slab(g, -30, -4, 4, 26, 6); }
    });
  }
  function fanApple(g, x, y, r, sd) {
    at(g, x, y, hash(sd) * 0.12, r / 50, () => {
      brush('0,-34,8 4,-52,7 13,-66,9', { rough: 0.4 }).fill(g, C.chalk); form('5,-54! 20,-73 46,-73! 35,-54 18,-49', { w: [2, 5], rough: 0.4 }).draw(g, C.leafy, C.ink);
      const b = lit(APPLE, { w: [3, 8], rough: 0.6, seed: 260090 + sd }); b.draw(g, C.fan, C.ink, C.chalk); b.within(g, () => blot(SHADE, { rough: 1 }).fill(g, C.ink));
      for (const d of [-1, 1]) { dot(g, d * 19 - 2, -13, 16, 16, C.ink); dot(g, d * 19 - 2, -13, 12, 12, C.pale); }
      g.fillStyle = C.ink; g.beginPath(); g.moveTo(-40, 5); g.quadraticCurveTo(-2, 12, 36, 5); g.quadraticCurveTo(40, 26, 32, 33); g.quadraticCurveTo(-2, 42, -36, 33); g.quadraticCurveTo(-44, 26, -40, 5); g.fill(); g.fillStyle = C.pale; for (let i = 0; i < 5; i++) for (const q of [0, 1]) g.fillRect(-34 + i * 13.2, 11.6 + q * 11.6, 10.6, 9.4);
    });
  }
  /* where the projector shines. It stands a little crooked, and it has been pushed */
  const BEAM = ['82,-214! 240,-226! 410,-236! 402,-52! 250,-56! 88,-60!', '222,-330! 330,-346! 430,-356! 430,-52! 300,-60! 222,-70! 216,-200!'];
  const count = (v) => [Math.max(v.l + 54, -331), -101, 0.76];      // where the notice hangs that somebody else has put up
  function paintRoom(g, v, worse) {
    seed(260000 + worse * 300); const full = pot === 'full', close = v.l > -330, L0 = Math.max(-346, v.l + 13); g.fillStyle = C.ink; g.fillRect(-520, -560, 1040, 640);      // close: one sees less of the board, and what one sees of it has to be whole words
    blot(`-440,-470! 440,-470! 436,${BOT}! 0,${BOT + 1} -438,${BOT}!`, { rough: 1.4, step: 9 }).fill(g, worse ? C.back : C.board);
    for (const q of ['-430,-310,8 -300,-330,40 -130,-300,10', '-420,-220,10 -290,-206,36 -140,-226,8', '-100,-350,10 60,-370,40 240,-340,10']) brush(q, { rough: 2, dry: 0.45, bristle: 3.2, step: 9 }).fill(g, worse ? C.smearB : C.smear);      // the sponge has been over it. It did not help
    if (!worse) for (const [x, c] of [[L0 + 120, C.chalk], [L0, C.chalk], [L0 - 120, C.dusty]]) for (let i = -3; i < 5; i++) chalk(g, ['I will put', 'my hand', 'down.'][(i + 6) % 3], x + hash(i * 3 + x) * 2.4, -326 + i * 24.5, 21.5, c);
    else {
      // the same neat hand to begin with
      for (const [x, y, z, c, n] of [[-372, -326, 19, C.chalk, 3], [-262, -328, 19, C.dusty, 2], [-470, -250, 30, C.dusty, 1],  [L0 - (close ? 130 : 26), -218, 24, C.dusty, 1], [-120, -330, 30, C.dusty, 2], [30, -346, 22, C.dusty, 3]]) chalk(g, 'me '.repeat(n).trim(), x, y, z, c); for (const [x, y, z, a, c] of [[L0 - 8, v.side ? -292 : -268, v.side ? 58 : close ? 74 : 84, -0.08, C.shout]].concat(close ? [[L0 + 12, -222, 30, 0.06, C.dusty]] : [[-214, -288, 34, 0.07, C.chalk], [-196, -236, 30, -0.1, C.dusty]])) at(g, x, y, a, 1, () => chalk(g, 'ME', 0, 0, z, c, 'Display'));
    }
    // the ledge, and what stands on it
    blot(`-460,${BOT - 3}! 460,${BOT - 3}! 460,${BOT + 14}! -460,${BOT + 14}!`, { rough: 0.7 }).fill(g, C.ink); blot(`-460,${BOT + 1}! 460,${BOT + 1}! 460,${BOT + 7}! -460,${BOT + 7}!`, { rough: 0.5 }).fill(g, C.ledge);
    ROW.concat([[-404, 1], [-456, 1]]).forEach(([x, age], i) => (worse ? fanApple(g, x, BOT - 28, 27, i + 3) : oldApple(g, x, BOT - 26, 26, age, i + 3)));
    hatch(`-460,${BOT + 15}! 460,${BOT + 15}! 460,${BOT + 60}! -460,${BOT + 44}!`, { a: 0.04, s: 9, w: 2.2, fray: 120, dash: 90 }).fill(g, C.smear);
    // the screen, and on it the light
    const d = worse ? 9 : 0; blot(`66,-560! 440,-560! 440,-34! ${72 - d},${-40 + d}!`, { rough: 0.8 }).fill(g, C.ink); blot(`74,-560! 440,-560! 440,-44! ${80 - d},${-50 + d}!`, { rough: 0.8 }).fill(g, C.screen); brush(`${64 - d},${-44 + d},9 250,-40,9 440,-38,9`, { rough: 0.5 }).fill(g, C.ink); brush(`${66 - d},${-45 + d},2 250,-42,3 440,-40,3`, { rough: 0.5 }).fill(g, C.ledge); brush('74,-560,3 75,-300,4 79,-52,2', { rough: 0.6 }).fill(g, C.dusty);
    hatch('74,-470! 440,-470! 440,-230! 76,-206!', { a: 0.9, s: 9, w: 2.4, fray: 40, dash: 80 }).fill(g, C.ink);
    seed(260400 + worse); blot(BEAM[worse], { rough: 1.2, step: 7 }).fill(g, C.light); if (!worse) { if (v.r > 330) { chalk(g, 'ANY', 308, -168, 36, C.ink, 'Display', 'center'); chalk(g, 'QUESTIONS?', 309, -130, 21, C.ink, 'Display', 'center'); } for (const q of ['92,-204! 236,-216! 120,-180! 94,-150!', '398,-70! 398,-130! 360,-60!']) hatch(q, { a: -0.7, s: 6, w: 2, fray: 12 }).fill(g, C.ink); }
    if (!worse) { const [x, y, z] = count(v); at(g, x, y, 0.03, z, () => { blot('-57,-40! 72,-42! 72,51! -56,52!', { rough: 0.8 }).fill(g, C.ink); form('-61,-44! 67,-46! 67,44! -60,46!', { w: [2.4, 5], rough: 0.8 }).draw(g, C.sign, C.ink); chalk(g, 'days since', 2, -28, 20, C.ink, 'Hand', 'center'); chalk(g, 'anybody asked', 2, 31, 18, C.ink, 'Hand', 'center'); chalk(g, '94', 2, 2, 42, C.digits, 'Display', 'center'); dot(g, 0, -44, 6, 6, C.ink); dot(g, -0.8, -44.8, 3.8, 3.8, C.ledge); }); }
    g.fillStyle = C.ink; g.fillRect(-520, 2, 1040, v.b + 30);
  }
  function buildRoom() {
    R = { beam: blot(BEAM[1], { rough: 1.2, step: 7, seed: 260402 }), wet: blot(F.star(19, 78, 108, 31), { rough: 2, seed: 260600 }) };
    for (const [k, worse] of [['room', 0], ['worse', 1]]) for (const [n, which] of [['', 'bare'], ['Red', 'dusk'], ['Full', 'full']]) L[k + n] = Stage.layer((g, v) => dyed(which, () => paintRoom(g, v, worse)), 0.5);
  }
  /* s.flood. Up to 0.3, and all of it by 0.15, because the game may stop there and nothing is to stay half red (the last quarter of his health) one single thing gets its color back: the apples on the ledge, one after the other. After that nothing, until the last blow: then all the
     rest, his own colors too, breaks out of his face and over everything. fn paints once with the pot it is given; only while it runs is anything painted twice */
  const soaked = (s) => clamp(((s.flood || 0) - 0.36) / 0.6);
  function twice(g, s, fn) { const k = soaked(s); if (k < 1) dyed('bare', fn); if (k <= 0) return; if (k >= 1) return dyed('full', fn); const z = 0.4 + 7 * k * (0.35 + 0.65 * k); g.save(); g.translate(HEAD[0], HEAD[1]); R.wet.clip(g, (a, b, o) => { o[0] = a * z; o[1] = b * z; }); g.translate(-HEAD[0], -HEAD[1]); dyed('full', fn); g.restore(); }
  function one(g, k, s) { const f = smooth(0.02, 0.15, s.flood || 0); if (pot === 'full') return lay(g, L[k + 'Full']); if (f >= 1) return lay(g, L[k + 'Red']); lay(g, L[k]); if (f <= 0) return; g.save(); g.beginPath(); g.rect(-520, -560, 1040 * f * 0.5, 640); g.clip(); lay(g, L[k + 'Red']); g.restore(); }
  function classroom(g, t, s) {
    const e = s.enraged, hp = s.hp === undefined ? 1 : s.hp, u = smooth(0.1, 0.9, e), k = u > 0.5 ? 'worse' : 'room';
    for (const [n, due] of [['worse', e > 0 || hp < 0.7], [k + 'Red', hp < 0.34], [k + 'Full', hp < 0.34]]) if (due && L[n].dirty) { L[n].paint(); break; }       // a picture nobody needs yet is painted in a quiet moment before that, and one at a time
    twice(g, s, () => {
      one(g, k, s);
      // the board turns over, and only the board. Somebody must have run into the projector with it: for a moment there is no light
      if (u > 0.01 && u < 0.99) { const q = Math.abs(Math.cos(u * Math.PI)), mid = -300, h = 154 * q; g.fillStyle = C.ink; g.fillRect(-520, -560, 584, mid - h + 560); g.fillRect(-520, mid + h, 584, BOT - 4 - mid - h); g.fillStyle = C.ledge; g.fillRect(-520, mid - h - 5, 584, 5); g.fillRect(-520, mid + h, 584, 5); }
      if (u > 0.4 && u < 0.6) { g.fillStyle = C.screen; g.beginPath(); g.moveTo(80, -420); g.lineTo(440, -420); g.lineTo(440, -46); g.lineTo(80, -54); g.fill(); } else if (u >= 0.6) giant(g, t, s);
      if (u >= 0.99) fans(g, t, s); else if (u <= 0.01) flies(g, t);
    });
  }
  /* his public. It looks where he looks, all of it, and it blinks as one */
  function fans(g, t, s) {
    const lids = F.blink(t, 5.7, 2) > 0.3, w = s.mood === 'dread' ? Math.sin(t * 9) : 0; g.fillStyle = C.ink; g.beginPath(); for (const [x] of ROW) for (const d of [-1, 1]) { const cx = x + (d * 19 - 2) * 0.54, cy = BOT - 28 - 13 * 0.54, dx = clamp((s.look.x - x) / 160, -1, 1) * (w ? 0 : 1) + w, dy = clamp((s.look.y - cy) / 200, -1, 1); if (lids) { g.moveTo(cx + 7.2, cy); g.arc(cx, cy, 7.2, 0, TAU); } else { g.moveTo(cx + dx * 3.4 + 2.8, cy + dy * 3.2); g.arc(cx + dx * 3.4, cy + dy * 3.2, 2.8, 0, TAU); } } g.fill();
  }
  /* his hand once more, on the screen behind him. It does what his hand does, a little later, and it is never quite the same hand: the nearer one stands to the lamp, the longer the fingers get */
  const REACH = [[[276, -128, 33], [266, -190, 29], [246, -262, 9]], [[300, -136, 34], [298, -210, 31], [288, -302, 9]], [[326, -134, 33], [333, -206, 30], [337, -300, 9]], [[350, -122, 31], [366, -180, 27], [384, -254, 8]], [[282, -84, 38], [254, -116, 31], [228, -166, 10]]];
  function giant(g, t, s) {
    const M = moment(t, s), lag = R.lag || (R.lag = [spring(70, 9), spring(70, 9)]), x = lag[0](t, (M.w[0] - 176) * 0.5), y = lag[1](t, (M.w[1] + 214) * 0.4) + Math.sin(t * 0.8) * 3, z = s.calm ? 0 : 1, o = { w: [0, 0], blunt: 0.6 }; g.save(); R.beam.clip(g); g.translate(x, y);
    tube(g, [[382, 70, 130], [344, -20, 88], [316, -68, 74]], C.ink, o); tube(g, [[318, -60, 82], [313, -94, 104], [312, -136, 100]], C.ink, { w: [0, 0], blunt: 0.3 }); REACH.forEach((q, i) => { const d = Math.sin(t * 1.1 + i * 0.7) * 5 * z; tube(g, q.map(([a, b, w], k) => [a + d * k * k * 0.5, b, w]), C.ink, o); }); g.restore();
  }
  /* somebody appreciates the old ones */
  function flies(g, t) {
    for (let i = 0; i < 2; i++) { const a = t * (2.1 + i * 0.4) + i * 2.1, x = -322 - i * 20 + Math.sin(a) * (20 + i * 5) + Math.sin(a * 2.7) * 7, y = -208 - i * 7 + Math.cos(a * 1.3) * 12, f = Math.sin(t * 70 + i) > 0 ? 1 : 0.4; dot(g, x, y, 3.2, 2.6, C.fly, a); for (const d of [-1, 1]) dot(g, x + d * 3.4, y - 3.4 * f, 3, 1.6, C.fly, d * 0.7 * f); }
  }

  /* ================================================================ ONE and TWO
     Head space: 0,0 is between his eyes; the head hangs at HEAD. Everything else is in scene space. A pose is plain numbers:
       head   x y turn size       eyes  open [l, r] 0 shut .. 1 .. 1.3, sq [l, r] 1 laughs them shut, iris size, wince [l, r], lead [x, y, weight], cross 1 both look at his own nose
       brow   [up, slant (+ angry)] each        mouth see smile(): on 1 as practised .. 0 what is underneath        bite 1 the apple is in it        tongue 1 has its hand up as well
       hair   one hair: 0 where it belongs .. 1 in his face      mess freckles out of line      wild 0 combed .. 1 not       gloom the shade goes across his forehead, by ruler. Never further down than the brows
       body   x y turn       bow turn of the bow tie, which is only a clip       sweat, sink
       s j1 w      THE arm: shoulder, elbow, wrist. hr fg hb: turn of the hand (0 is up), fingers, 1 the back of it. shake how much it trembles. over: it is above the page
       ap     the apple: x y turn size. page 1 that hand lies on the corner of your page instead, if it may. grip 1 holds it, 2 let go of it, 3 has hold of his own sleeve. hd the hand without apple, el the elbow
       crush  0..1 */
  const HEAD = [-24, -197], H = F.hand;
  const EAGER = { curl: [-0.04, 0.9, 1, 1], spread: 0.1, thumb: 0.5, tuck: 0.5, lean: 0.02 }, STOP = { curl: [0, 0, 0.02, 0.05], spread: 0.72, thumb: -0.9, tuck: 0.1, lean: 0 }, PET = { curl: [0.14, 0.12, 0.16, 0.24], spread: 0.3, thumb: -0.4, tuck: 0.3, lean: 0 };
  const SLAP = { up: 0.24, down: 0.33, ding: [0.62, 0.76], off: 0.84, back: 1.16 };      // seconds into the attack mood. It says ooh, ooh, ooh, and then he taps twice, where the teacher has her bell
  const add = (v, dx, dy) => [v[0] + dx, v[1] + dy, ...v.slice(2)];
  const ding = (mt) => { let k = 0; for (const at of SLAP.ding) { const u = mt - at; k += u < -0.09 || u > 0 ? 0 : u < -0.03 ? smooth(-0.09, -0.04, u) : -u / 0.03; } return k; };
  const pat = (mt, a) => { const k = (mt - a) / 0.26; return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
  /* that comes down on your page. Across the page lies beside them, and it comes down on the lower edge of their window: so much higher, and beside his mouth */
  const rise = () => (Stage.view.side ? 73 - Stage.view.b : 0), aside = () => (Stage.view.side ? 42 : 0);
  const UP = { s: [120, -98], j1: [186, -134], w: [174, -222] };
  const ONE = {
    /* composed. All of him is a school photograph except the arm */
    idle: {
      x: 0, y: 0, turn: -0.05, size: 1, open: [1, 1], sq: [0, 0], iris: 1, wince: [0, 0], lead: [0, 0, 0], cross: 0, brow: [[0, 0], [2, 0]],
      mouth: { on: 1, w: 58, h: 35, up: 9, jaw: 0, skew: 0, sad: 0 }, bite: 0, tongue: 0, hair: 0, mess: 0, wild: 0, gloom: 0, body: [0, 0, 0], bow: 0, sweat: 0, sink: 0,
      ...UP, hr: 0.05, fg: EAGER, hb: 0, shake: 1, over: 0, ap: [-180, -120, -0.1, 1.04], rub: 0, page: 1, grip: 1, hd: [-120, -40, 0], el: [-216, 70], crush: 0,
    },
    /* polishes it on his lapel, holds it out, admires it. Yours is probably fine too */
    smug: (mt, t) => { const k = (t % 2.5) / 2.5, out = smooth(0.52, 0.6, k) * (1 - smooth(0.9, 0.98, k)), r = Math.sin(t * 17) * (1 - out); return {
      x: -4 - out * 8, y: -8 + r * 1.4, turn: 0.13 - out * 0.17, open: [0.36 + out * 0.4, 0.3 + out * 0.4], lead: [lerp(0.1, -0.9, out), lerp(0.95, 0.3, out), 0.9], brow: [[10 + 6 * out, -0.2], [13, -0.3]], mouth: { on: 1, w: 62, h: 31, up: 17, jaw: 0 },
      ap: [lerp(-84, -178, out), lerp(-56, -118, out) + r * 11, 0.5 - out * 0.62, 1], rub: 1 - out, page: 0, el: [lerp(-226, -204, out), lerp(6, 66, out)], shake: 0.7, body: [0, -4, 0.02],
    }; },
    /* asks the only thing in the room that never gives a wrong answer. The smile is off, nobody is looking */
    think: (mt, t) => ({
      x: -10, y: 2, turn: -0.12, open: [0.8, 0.92], lead: [-0.96, 0.1 + 0.05 * Math.sin(t * 2), 0.95], brow: [[12, -0.25], [-3, 0.35]], mouth: { on: 0, w: 44, h: 30, up: 6, jaw: 0, skew: 0.8, sad: -0.3 + 0.5 * Math.sin(t * 5) },
      ap: [-184, -168 + Math.sin(t * 1.7) * 4, -0.08 + Math.sin(t * 1.7) * 0.05, 1.04], page: 0, el: [-214, 62], shake: 0.8, hair: 0.15,
    }),
    /* that was his square. The smile stays where it is, everything round it leaves */
    rattled: (mt, t) => { const hop = Math.abs(Math.cos(mt * 7.4)) * Math.exp(-mt * 0.9); return {
      x: 12 + Math.sin(t * 38) * 1.3, y: -12, turn: 0.07, open: [1.3, 1.32], iris: 0.46, brow: [[20, -0.6], [23, -0.6]], mouth: { on: 1, w: 46, h: 31, up: -5, jaw: 17 + Math.sin(t * 31) * 2.4 }, hair: 1, mess: 0.55, body: [-2, -12, 0.01], bow: 0.12,
      s: [122, -114], j1: [186, -138], w: [178, -214], hr: 0.1, fg: STOP, shake: 2.4, sweat: 1, ap: [-186, -168 - 84 * hop, mt * 5, 0.94], page: 0, grip: 2, hd: [-182, -30 - 16 * hop, -0.1], el: [-206, 84],
    }; },
    /* he swings from his own arm like a coat. The apple is safe. The apple is always safe */
    hurt: (mt, t, s) => { const b = force(s), k = 1 - smooth(0.3, 1.1, mt) * 0.45, sw = Math.sin(clamp(mt - 0.12, 0, 9) * 8.6) * Math.exp(-mt * 1.5) * (0.6 + b), w = mt > 0.3 && !Stage.calm ? Math.sin(t * 33) : 0; return {
      x: (16 + 18 * b) * k - 34 * sw + w * 1.6, y: 2 - 12 * b + 6 * Math.abs(sw), turn: 0.2 + 0.24 * b * k - 0.26 * sw, size: 1 + 0.03 * b, wince: [1.05, 0], open: [0, 1.26], iris: 0.42, brow: [[-6, 0.5], [24, -0.8]], lead: [-0.5 + 0.3 * w, 0.2, 1], mouth: { on: 1, w: 50, h: 33, up: 3, jaw: 15 + 13 * b + w, skew: -1.7 * k },
      hair: 1.2, mess: 1, body: [(14 + 12 * b) * k - 26 * sw, -10, 0.09 * k - 0.06 * sw], bow: -1.05 * b * k - 0.4 + 0.5 * sw, s: [122 + (14 + 12 * b) * k - 26 * sw, -108], j1: [190 + 6 * b * k - 10 * sw, -136], w: [182, -212], hr: 0.12 - 0.2 * sw, fg: STOP, shake: 0.6, sweat: 0.7,
      ap: [-180 - 6 * sw, -206 - 22 * b * k + 8 * sw, -0.24 - 0.2 * b, 1], page: 0, el: [-222, -10],
    }; },
    /* for once he would rather not be asked, and it will not come down */
    dread: (mt, t) => { const pull = Math.sin(t * 9); return {
      x: -6 + pull * 2, y: 6 + pull * 3, turn: 0.09 + pull * 0.012, open: [1.3, 1.3], iris: 0.38, lead: t % 1.7 < 0.7 ? [0.9, -0.6, 0.9] : [0, 0.7, 0.7], brow: [[22, -0.8], [24, -0.8]], mouth: { on: 1, w: 42, h: 30, up: -3, jaw: 46 }, bite: 1, hair: 0.8, mess: 0.4, body: [2, 6 + pull * 3, 0.03],
      s: [126, -84 + pull * 4], j1: [190 + pull * 3, -126 + pull * 4], w: [180 + pull * 2, -214 + pull * 3], hr: 0.12 + pull * 0.05, shake: 2.6, sweat: 1, page: 0, grip: 3, hd: [146 + pull * 2, -138 + pull * 8, 0.98], el: [6, 26],
    }; },
    /* the lights go out from the top down, and the smile does not know about it */
    windup: (mt, t) => { const k = smooth(0, 0.8, mt), j = k * (Stage.calm ? 0.2 : 1); return {
      x: -18 + Math.sin(t * 43) * 1.2 * j, y: 22, turn: -0.05, size: 1.08, open: [0.9, 0.92], iris: 0.5, brow: [[-9, 0.8], [-9, 0.8]], gloom: k, mouth: { on: 1, w: lerp(58, 73, k), h: lerp(35, 42, k), up: 20 }, s: [124, -98], j1: [lerp(186, 192, k), -134], w: [lerp(174, 188, k), lerp(-222, -212, k)], hr: 0.05 + 0.1 * k, fg: STOP, shake: 1 + 2.6 * k, body: [-4, 4, -0.02],
      ap: [-180 + Math.sin(t * 47) * 1.6 * j, -112 + Math.sin(t * 41) * 1.6 * j, -0.16, 1], page: 0, el: [-212, 64], crush: k,
    }; },
    /* it does come down. Once, and then it is up again as if nothing had happened */
    attack: (mt) => { const d = ding(mt); return {
      x: track(mt, [[0, -18], [SLAP.up, 12], [SLAP.down, -32, 1], [SLAP.off, -28], [SLAP.back, 0]]), y: track(mt, [[0, 22], [SLAP.up, -12], [SLAP.down, 30, 1], [SLAP.off, 26], [SLAP.back, 0]]) - 9 * d, size: track(mt, [[0, 1.06], [SLAP.up, 0.97], [SLAP.down, 1.13, 1], [SLAP.back, 1]]), turn: track(mt, [[0, 0.02], [SLAP.up, 0.14], [SLAP.down, -0.18, 1], [SLAP.off, -0.16], [SLAP.back, -0.05]]),
      open: [1.2, 1.2], iris: 0.5, brow: [[4 + 14 * d, 0.7], [4 + 14 * d, 0.7]], gloom: track(mt, [[0.1, 1], [SLAP.up, 0]]), mouth: { on: 1, w: 60, h: 36, up: 10, jaw: track(mt, [[0, 0], [SLAP.up, 30], [SLAP.down, 54, 1], [SLAP.off, 40], [SLAP.back, 0]]) }, hair: 1, body: [track(mt, [[SLAP.up, 0], [SLAP.down, -20, 1], [SLAP.off, -16], [SLAP.back, 0]]), track(mt, [[SLAP.up, -14], [SLAP.down, 16, 1], [SLAP.back, 0]]), 0],
      s: track(mt, [[0, [124, -98]], [SLAP.up, [126, -118]], [SLAP.down, [146, -76], 1], [SLAP.off, [144, -78]], [SLAP.back, UP.s]]), j1: track(mt, [[0, [192, -134]], [SLAP.up, [202, -156]], [SLAP.down, [196, -112], 1], [SLAP.off, [194, -114]], [SLAP.back, UP.j1]]), w: add(track(mt, [[0, [188, -212]], [SLAP.up, [218 - F.within(218, 76), -226]], [SLAP.down, [70 + aside(), -44 - rise()], 1], [SLAP.off, [72 + aside(), -48 - rise()]], [SLAP.back, UP.w]]), 5 * d, -17 * d),
      hr: track(mt, [[0, 0.15], [SLAP.up, 0.36], [SLAP.down, -2.62, 1], [SLAP.off, -2.6], [SLAP.back, 0.05]]) - 0.1 * d, fg: STOP, hb: mt > 0.27 && mt < 0.98 ? 1 : 0, over: mt > 0.27 && mt < 0.98 ? 1 : 0, shake: 1, ap: [-178, -96, -0.2, 1], page: 0, el: [-206, 72],
    }; },
    /* ME. Even the tongue has its hand up */
    roar: (mt, t) => { const v = Math.sin(t * 13); return {
      x: 8 + Math.sin(t * 47) * 2.4, y: -10 + Math.sin(t * 41) * 2, turn: 0.07 + Math.sin(t * 5) * 0.04, size: 1.05, open: [1.28, 1.28], iris: 0.42, brow: [[12, 0.4], [12, 0.4]], mouth: { on: 1, w: 57, h: 30, up: 4, jaw: 68 + Math.sin(t * 29) * 4 }, tongue: 1, hair: 1, mess: 0.5, body: [0, -14, 0], bow: Math.sin(t * 31) * 0.1,
      s: [122, -116], j1: [188, -138], w: [180 + 8 * v, -214], hr: 0.04 + 0.16 * v, fg: STOP, shake: 2, sweat: 0.6, ap: [-184, -176 - v * 7, -0.24, 0.98], page: 0, el: [-222, 10],
    }; },
    /* a cross. On him. The arm goes the way of a road sign that has been hit by a car */
    crossed: (mt, t) => { const j = 1 - smooth(0.05, 0.2, mt), h = smooth(0.12, 0.4, mt), flop = h + 0.1 * Math.sin(clamp((mt - 0.4) * 4) * Math.PI); return {
      x: 22 * j - 4, y: 16 * j + 2, turn: 0.17 * j - 0.02, open: [1.12, 1.12], iris: 0.72, cross: 1 - j, brow: [[6 + 8 * h, -0.1], [6 + 8 * h, -0.1]], mouth: { on: 0, w: 40, h: 30, up: 0, sad: 0.9, skew: 0 }, hair: 1, mess: 0.8, body: [10 * j, 4 * j, 0], bow: 0.42 * h,
      s: [122, -96], j1: [172, -160], w: [lerp(174, 196, flop), lerp(-222, -88, flop)], hr: 0.05 + 2.95 * flop, fg: mix(EAGER, H.limp, clamp(h)), shake: j, ap: [-176, -100, -0.12, 1], page: 0,
    }; },
    /* the only time anybody pats him on the head it is himself */
    dying: (mt, t) => {
      const go = smooth(0.2, 0.86, mt), arc = Math.sin(go * Math.PI), p = pat(mt, 0.98) + pat(mt, 1.36), real = smooth(1.02, 1.2, mt), jolt = 1 - smooth(0.1, 0.24, mt), to = { s: [128, -66], j1: [212, -232], w: [70, -292] }, L2 = (k) => [lerp(UP[k][0], to[k][0], go), lerp(UP[k][1], to[k][1], go)], w = L2('w'); w[1] += p * 14 - arc * 12;
      return { x: -8 * jolt - 2 * go, y: lerp(-10 * jolt, 66, go) + p * 14, turn: -0.12 * jolt - 0.08 * real + 0.05 * pat(mt, 1.36), size: 0.97, open: [1.25 - 0.95 * go - 0.3 * real, 1.25 - 0.95 * go - 0.3 * real], sq: [real, real], iris: 0.8, lead: [0.35, -0.95, 1 - jolt], brow: [[18, -0.7], [20, -0.7]], cross: 0,
        mouth: { on: 1 - smooth(0.05, 0.15, mt), w: 50, h: 35, up: 8, jaw: 0, skew: 0.5 * real, sad: 0.8 - 2.4 * real }, hair: 1, mess: 1, body: [0, 26 * go, 0.02], bow: 0.3, s: L2('s'), j1: [lerp(UP.j1[0], to.j1[0], go) + 14 * arc, lerp(UP.j1[1], to.j1[1], go)], w, hr: 0.05 - 2.0 * go - 0.1 * p, fg: mix(EAGER, PET, smooth(0.14, 0.4, mt)), hb: go > 0.5 ? 1 : 0, shake: 0,
        ap: [-180, -84, -0.16, 1], page: 0, el: [-206, 74], sweat: 0, sink: 330 * inCubic(clamp((mt - 2) / 1.7)) };
    },
  };
  /* after half health: the same poses, only that nobody has combed them. One eye is on your square, the other is on his already */
  const GRIN = { on: 1, w: 68, h: 58, up: 17, jaw: 0, skew: 0, sad: 0 }, WILD = {
    idle: { x: 2, y: 4, turn: -0.06, open: [1.12, 1.12], iris: 0.72, brow: [[5, 0.25], [7, 0.25]], mouth: GRIN, bow: 0.34, fg: STOP, shake: 2.2 },
    smug: { open: [0.5, 0.3], mouth: { ...GRIN, w: 70, h: 44, up: 26, skew: -0.4 }, bow: 0.34 }, think: { mouth: { ...GRIN, w: 62, h: 46, up: 9 }, brow: [[-3, 0.4], [14, -0.2]] },
    rattled: { mouth: { w: 50, h: 40, up: -8 }, open: [1.34, 1.34], iris: 0.4 }, hurt: { mouth: { w: 58, h: 50 } }, windup: { mouth: { w: 78, h: 62, up: 24 } }, attack: { mouth: { w: 66, h: 46 } }, roar: { mouth: { w: 64, h: 44, up: 6 } },
  };
  const TWO = {}; for (const k in ONE) { const f = ONE[k], q = Object.assign({ hair: 1, mess: 1, wild: 1 }, WILD[k]), wild = (o) => Object.assign({}, o, q, q.mouth ? { mouth: Object.assign({}, o.mouth, q.mouth) } : null); TWO[k] = typeof f === 'function' ? (mt, t, s) => wild(f(mt, t, s)) : wild(f); }
  /* everything you have lit is meant for him, and he has done the sum: behind his own arm, as if it were a lamp post */
  const HIDE = { x: 104, y: 6, turn: 0.07, open: [1.3, 1.3], iris: 0.42, brow: [[22, -0.75], [22, -0.75]], body: [30, 4, 0.04], sweat: 1, hair: 0.7, mouth: { on: 1, w: 44, h: 26, up: 2, jaw: 0 }, ap: [-60, -62, 0.1, 1], el: [-120, 80], shake: 2 };
  const SPEED = { hurt: 0.05, dread: 0.12, attack: 0.08, rattled: 0.14, windup: 0.42, roar: 0.16, smug: 0.36, think: 0.4, crossed: 0.05, dying: 0.07 };

  /* A hand on the page rests most of the time. key: the numbers it depends on (null: it is not at rest). As long as they stay what they were it is one stamp, on the very pixels it was painted on, and while they move it is drawn. box: [left, top, right, bottom] of it.
     One small canvas, there from the first rehearsal on. Whoever has bent the brush (the map by night, a head cut off its body) gets the drawing itself */
  function resting(list) {
    let cv = null, was = null, on = null, x = 0, y = 0, e = 0, f = 0; const own = Object.prototype.hasOwnProperty, near = (p, q) => !!p && p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) < 0.004);
    const h = { bake() {}, free() { if (cv) BT.Ink.drop(cv); cv = was = on = null; }, draw(g, key, box, paint) {
      if (!key || own.call(g, 'drawImage') || own.call(g, 'save')) { was = null; paint(g); return; } const v = Stage.view, m = g.getTransform(), k = [m.a * 99, m.b * 99, m.c * 99, m.d * 99, v.W, v.H, v.dpr, v.cx, Stage.epoch || 0].concat(key);
      if (!near(on, k)) {
        const X = [box[0], box[2]].flatMap((p) => [box[1], box[3]].map((q) => m.a * p + m.c * q + m.e)), Y = [box[0], box[2]].flatMap((p) => [box[1], box[3]].map((q) => m.b * p + m.d * q + m.f)), l = Math.floor(Math.max(-30, Math.min(...X))), t = Math.floor(Math.max(-30, Math.min(...Y))), w = Math.ceil(Math.min(v.W * v.dpr + 30, Math.max(...X))) - l, d = Math.ceil(Math.min(v.H * v.dpr + 30, Math.max(...Y))) - t;
        if (w > 0 && d > 0 && (!cv || cv.width < w || cv.height < d) && !(cv && near(was, k))) { if (cv) BT.Ink.drop(cv); cv = BT.Ink.canvas(w + 2, d + 2); on = null; }
        if (!near(was, k) || g.canvas.width < 16 || !cv || cv.width < w || cv.height < d) { was = k; paint(g); return; }
        const q = cv.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, cv.width, cv.height); q.setTransform(m.a, m.b, m.c, m.d, m.e - l, m.f - t); q.save(); paint(q); q.restore(); on = k; x = l; y = t; e = m.e; f = m.f;
      }
      was = k; g.save(); g.setTransform(1, 0, 0, 1, x + Math.round(m.e - e), y + Math.round(m.f - f)); g.drawImage(cv, 0, 0); g.restore();
    } };
    list.push(h); return h;
  }
  /* ================================================================ PERCY */
  function buildPercy() {
    seed(261000); K = { sprites: [], one: actor(ONE, SPEED), two: actor(TWO, SPEED), look: F.gaze(240), rest: spring(60, 15), ease: spring(60, 15), still: spring(90, 19), tuft: spring(420, 9), lagX: spring(150, 11), lagT: spring(130, 9), bow: spring(260, 10), now: null };
    // ---- the head: a circle, a triangle and a rectangle, on an egg
    K.face = form('-88,-56! -96,-12 -97,24 -88,64 -68,99 -38,119 0,123 38,119 68,99 88,64 97,24 96,-12 88,-56! 60,-112 0,-126 -60,-112', { w: [1.8, 5.6], shade: 0.55, rough: 0.4 });
    K.dark = blot('48,-130! 21,42! 25,140! 130,140! 130,-130!');        // the light ends at a ruler, from the parting to the corner of his nose
    K.ear = form('0,-24 -13,-29 -24,-17 -24,5 -13,24 2,27', { w: [1.8, 5], shade: 2.4, rough: 0.3 }); K.earLn = brush('-5,-15,.8 -16,-13,3.6 -16,4,3.2 -7,13,1', { rough: 0.2 });
    K.paw = { x: [-45, -20, 5, 29], w: [22.5, 24.5, 24.5, 21.5], root: [-28, -33, -33, -27], tip: [27, 36, 37, 29] }; K.back = form('-58,-10 -72,-18 -76,-38 -70,-58 -44,-67 -12,-67 10,-61 27,-49 38,-32 41,-14 38,-2 -12,2', { w: [2, 5.6], shade: 1.1, rough: 0.3 }); K.backSh = blot('66,-76! 8,-76! 25,-56 34,-40 36,-22! 42,10! 66,10!', { rough: 0.3 });
    K.nose = form('2,10! 21,43! 0,46 -19,42!', { w: [1.8, 5], shade: 0.75, rough: 0.3 }); K.noseSh = blot('3,6! 6,26 5,48! 30,50!', { rough: 0.3 });
    // hair. It does what it is told. The parting was made with a ruler and has kept the marks
    K.scalp = blot('-51,-80! -47,-145! -28,-147! -30,-82!'); K.skin = blot('-47.4,-74! -43.4,-143! -32,-145! -33.4,-74!'); K.ticks = all([0, 1, 2, 3, 4].map((i) => `${-46 + i * 0.6},${-90 - i * 11.4},3.2 ${(i % 2 ? -34.6 : -39.6) + i * 0.3},${-90.6 - i * 11.4},3.2`), brush);
    K.left = lit('-47,-83! -62,-76 -79,-60 -91,-34! -97,-20 -103,0! -112,-42 -109,-84 -93,-118 -68,-137 -44,-143!', { w: [2, 5.5], shade: 0.9, rough: 0.5 });
    K.leftLn = all([0, 1, 2, 3].map((i) => { const u = i / 3; return `${-49 + u * 2},${-92 - u * 40},2.4 ${lerp(-66, -73, u)},${lerp(-81, -118, u)},4 ${lerp(-83, -97, u)},${lerp(-59, -83, u)},3.8 ${lerp(-94, -107, u)},${lerp(-28, -36, u)},1.2`; }), brush);
    K.right = lit('-34,-86! -31,-146! -4,-156 42,-153 80,-134 103,-102 113,-60 111,-20 105,2! 98,-22 91,-40! 85,-59 40,-78 2,-85', { w: [2.2, 6.5], shade: 0.6, rough: 0.5 });
    K.rightLn = all([0, 1, 2, 3, 4].map((i) => { const u = i / 4; return `${-32 + u * 2},${-95 - u * 43},2.4 ${lerp(18, 22, u)},${lerp(-93, -144, u)},4.2 ${lerp(62, 74, u)},${lerp(-79, -128, u)},4.4 ${lerp(90, 105, u)},${lerp(-48, -82, u)},3 ${lerp(100, 110, u)},${lerp(-18, -26, u)},1.2`; }), brush);
    K.rightSh = blot('70,-190! 58,-60! 62,-40! 98,20! 160,20! 160,-190!'); K.gleam = all(['-6,-146! 12,-148! 2,-116! -14,-114!', '20,-148! 26,-148! 17,-118! 11,-117!'], blot, { rough: 0.2 });
    // the same hair, after
    K.wild = lit('-34,-86! -31,-146! -27,-132 -19,-150 -17,-182! -4,-158 0,-134! 12,-150 24,-166 48,-184! 40,-156 42,-134! 58,-144 78,-152 104,-154! 88,-136 76,-114! 96,-120 118,-120 140,-108! 118,-100 98,-86! 118,-80 132,-68 142,-46! 122,-56 108,-52! 118,-36 118,-18 108,10! 104,-10 91,-40! 85,-59 40,-78 2,-85', { w: [2.4, 6.5], shade: 0.6, rough: 0.6 });
    K.wildLn = all(['-28,-94,1.4 -23,-120,4.4 -18,-160,.6', '-12,-92,1.4 -6,-118,4.4 -3,-146,.6', '6,-92,1.4 18,-126,4.6 40,-166,.6', '30,-86,1.4 48,-118,4.4 84,-142,.6', '54,-78,1.4 80,-98,4.2 122,-110,.6', '76,-66,1.4 102,-70,4 132,-58,.6'], brush, { rough: 0.4 });
    K.wildRim = all(['74,-138,.6 86,-146,3.4 101,-150,.6', '92,-112,.6 114,-114,3.6 134,-107,.6', '108,-79,.6 126,-70,3.6 138,-52,.6', '110,-48,.6 115,-28,3 110,2,.6'], brush, { rough: 0.4 });
    // ---- the uniform
    K.torso = lit('-22,-88! -78,-79 -120,-62 -148,-36 -164,4 -170,110! 130,110! 120,-10 104,-70 60,-88!', { w: [2.4, 7.5], shade: 1, rough: 0.8 });
    K.cloth = merge(...[[-150, -18, -126, 10, 6], [-156, 10, -130, 40, 7], [-162, 44, -138, 70, 6], [-136, -46, -112, -22, 6], [-118, -62, -98, -40, 5], [-100, -72, -84, -56, 4]].map(([x0, y0, x1, y1, w]) => brush(`${x0},${y0},${w * 0.4} ${lerp(x0, x1, 0.4)},${lerp(y0, y1, 0.3)},${w} ${x1},${y1},.5`, { rough: 1, dry: 0.3 })));
    K.shirt = blot('-62,-92! 24,-92! -14,64! -22,64!', { rough: 0.3 }); K.lapel = [lit('-60,-90! -92,-76! -84,-34! -66,-36! -20,60! -16,34! -42,-40', { w: [1.6, 4.6], rough: 0.4 }), lit('20,-90! 60,-80! 52,-40! 34,-40! -14,70! -18,36! 6,-36', { w: [1.6, 4.6], rough: 0.4 })]; K.piping = brush('-92,-76,2 -84,-34,3.6! -66,-36,3! -20,58,3.6', { rough: 0.3 }); K.pipingR = brush('25,-23,3.4 10,8,3.6 -14,62,3.4');
    K.collar = [form('-6,4! -46,-20! -62,2! -34,30! -4,10!', { w: [1.8, 5], rough: 0.3 }), form('6,4! 38,-20! 46,-6! 30,14! 4,10!', { w: [1.8, 5], rough: 0.3 })];
    const wing = '7,-8! 30,-24 53,-23! 49,0 53,23! 30,24 7,8!'; K.wing = [mirror(wing), wing].map((s) => lit(s, { w: [2, 5.4], rough: 0.4 })); K.knot = lit('-10,-11! 10,-11! 11,11! -11,11!', { w: [2, 4.6], rough: 0.3 }); K.wingLn = all(['14,-4,3.6 26,-9,2 34,-10,.5', '14,4,3.6 26,8,2 32,9,.5', '-14,-4,3.6 -26,-9,2 -34,-10,.5', '-14,4,3.6 -26,8,2 -32,9,.5'], brush, { rough: 0.2 });
    // ---- the apple, 50 units round
    K.apple = lit(APPLE, { w: [2.4, 7.5], rough: 0.5 }); K.appleSh = blot(SHADE, { rough: 0.7 }); K.leaf = lit('5,-54! 20,-73 46,-73! 35,-54 18,-49', { w: [1.6, 4.4], rough: 0.4 }); K.leafLn = brush('10,-55,1 26,-62,2.6 40,-69,.6', { rough: 0.2 }); K.stem = brush('-1,-36,7 3,-53,6 12,-66,8', { rough: 0.4 }); K.dimple = brush('-14,-41,1 0,-34,4.4 15,-42,1', { rough: 0.3 });
    // what does not bend is painted once, and then it is a picture. The hand on the page is one while it rests
    /* one picture for either pot, and in color one for either coat: print(draw(g, i), box, zoom, 1) */
    const print = (draw, box, zoom = 1.04, two) => { const o = {}, make = (key, which, i) => K.sprites.push(o[key] = Object.assign(F.sprite((g) => dyed(which, () => draw(g, i)), box, { still: true, zoom }), { pot: which })); make('bare', 'bare', 0); make('full0', 'full', 0); if (two) make('full1', 'full', 1); return { draw: (g, i = 0) => (pot === 'bare' ? o.bare : o['full' + i]).draw(g) }; };
    K.trunk = print((g, i) => { K.torso.draw(g, C.coat[i], C.ink); if (pot === 'bare') { K.torso.within(g, () => K.cloth.fill(g, C.nap)); g.globalCompositeOperation = 'destination-out'; hatch('-190,64! 150,64! 150,130! -190,130!', { a: 0, s: 5, w: 7, fray: 8, seed: 260690 }).fill(g, C.ink); g.fillRect(-190, 84, 340, 50); g.fillRect(-190, 20, 92, 114); g.globalCompositeOperation = 'source-over'; } }, [-184, -102, 142, 122], 1, 1);
    K.front = print((g, i) => { K.shirt.fill(g, C.pale); K.lapel[1].draw(g, C.coat[i], C.ink); K.lapel[0].draw(g, C.coat[i], C.ink); K.piping.fill(g, C.pale); K.pipingR.fill(g, C.pale); dot(g, -18, 10, 3.4, 3.6, C.ink); }, [-104, -104, 142, 122], 1, 1);
    K.bib = print((g) => { K.collar[0].draw(g, C.pale, C.ink); K.collar[1].draw(g, C.pale, C.ink); }, [-74, -32, 58, 42], 1); K.lug = print((g) => { K.ear.draw(g, C.pale, C.ink); K.earLn.fill(g, C.ink); }, [-36, -40, 12, 38]);
    K.combed = print((g) => { K.scalp.fill(g, C.ink); K.skin.fill(g, C.pale); K.ticks.fill(g, C.ink); K.left.draw(g, C.hair, C.ink); K.leftLn.fill(g, C.strand); K.right.draw(g, C.hair, C.ink); K.right.within(g, () => { K.rightLn.fill(g, C.strand); K.rightSh.fill(g, C.ink); }); K.gleam.fill(g, C.gleam); }, [-124, -168, 126, 14]);
    K.snout = print((g) => { K.nose.draw(g, C.pale, C.ink); K.nose.within(g, () => K.noseSh.fill(g, C.ink)); }, [-30, 0, 32, 58]);
    K.tie = print((g, i) => { for (const f of K.wing) f.draw(g, C.trim[i], C.ink); g.fillStyle = C.pale; g.beginPath(); for (const d of [-1, 1]) for (const [x, y] of [[24, -13], [24, 13], [38, -1], [46, -15], [46, 14]]) { g.moveTo(d * x + 3.2, y); g.arc(d * x, y, 3.2, 0, TAU); } g.fill(); K.wingLn.fill(g, C.fold); K.knot.draw(g, C.trim[i], C.ink); }, [-64, -36, 64, 36], 1.04, 1); K.calm = resting(K.sprites);
  }

  /* ---- an eye, by compasses. e: open 0..1.3, sq 1 laughed shut from below, wince. night: it is on the dark side of his face */
  const shutEye = (e) => e.wince > 0.5 || e.sq > 0.6 || e.open < 0.08;
  function orb(g, x, y, f, e, night) {
    if (shutEye(e)) return; const r = 24.5 * (1 + Math.max(0, e.open - 1) * 0.35), h = lerp(r * 0.7, -r - 2, e.open), lid = e.open < 0.98; g.save(); g.translate(x, y); g.scale(f, 1);
    dot(g, f * 0.8, 1.1, r + 4.3, r + 4.3, C.ink); if (!lid || !night) dot(g, 0, 0, r, r, C.pale); g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); if (lid && night) { g.beginPath(); g.moveTo(-r - 4, h + 4); g.quadraticCurveTo(0, h - 4, r + 4, h + 4); g.lineTo(r + 4, r + 4); g.lineTo(-r - 4, r + 4); g.fillStyle = C.pale; g.fill(); }
    const m = r - 9, q = 9.4 * e.iris, ix = e.look.x * m * f, iy = e.look.y * m; dot(g, ix, iy, q + 2, q + 2, C.ink); if (q > 3.2) { dot(g, ix, iy, q, q, C.iris); dot(g, ix, iy, q * 0.5, q * 0.5, C.ink); dot(g, ix - 3 * f, iy - 3.4, 2, 2, C.pale); }
    if (lid) { g.beginPath(); g.moveTo(-r - 4, -r - 4); g.lineTo(r + 4, -r - 4); g.lineTo(r + 4, h + 4); g.quadraticCurveTo(0, h - 4, -r - 4, h + 4); g.fillStyle = night ? C.ink : C.pale; g.fill(); line(g, [[-r - 2, h + 4, 3], [0, h - 0.6, 5.4], [r + 2, h + 4, 3]], night ? C.pale : C.ink); }
    g.restore(); g.restore();
  }
  /* everything round it that is a line: brow [up, slant], a shut lid, and the bags. He has not slept since the arm went up */
  function strokes(g, x, y, f, e, b, dy, pen, bags) {
    g.save(); g.translate(x, y); g.scale(f, 1);
    if (e.wince > 0.5) { line(g, [[-27, -16, 1.4], [-6, -4, 7.5], [21, 2, 8.8, 1], [-4, 8, 6.4], [-25, 18, 1.4]], pen); line(g, [[27, -10, 0.6], [32, 2, 3.4], [27, 13, 0.6]], pen); }
    else if (shutEye(e)) { const u = e.sq > 0.6 ? -1 : 1; line(g, [[-26, 4 - u * 5, 1.6], [-12, 4 + u * 7, 7], [6, 4 + u * 8, 7.8], [26, 4 - u * 6, 1.8]], pen); }
    if (bags) { line(g, [[-24, 30, 0.8], [0, 40, 5.6], [24, 29, 0.8]], bags); line(g, [[-16, 43, 0.8], [2, 50, 4], [19, 42, 0.8]], bags); }
    const [up, a] = b; line(g, [[-28, dy - 31 - up - a * 5, 1.4], [-14, dy - 43 - up - a * 2, 6], [4, dy - 45 - up + a * 5, 6.4], [26, dy - 33 - up + a * 15, 2]], pen); g.restore();
  }
  /* three by three. mess 0..1 knocks them out of line, and they fall in again one after the other */
  function freckles(g, x, y, f, mess, color) { g.fillStyle = color; g.beginPath(); for (let i = 0; i < 9; i++) { const k = clamp(mess * 1.7 - i * 0.08), a = hash(i * 31 + 7) * TAU, d = 11 * k * (0.6 + 0.6 * Math.abs(hash(i * 13 + 5))), X = x + f * (((i % 3) - 1) * 9 + Math.cos(a) * d), Y = y + (Math.floor(i / 3) - 1) * 8.6 + Math.sin(a) * d; g.moveTo(X + 2.5, Y); g.arc(X, Y, 2.5, 0, TAU); } g.fill(); }

  /* ---- the smile. He has practised it. m: on 1 as practised .. 0 what is underneath, w half width, h height, up how far the corners lift, jaw how far the
     lower half has dropped, skew, sad (what is underneath: 1 corners down, -1 up). rows of n teeth; tongue 0..1 stands up */
  function smile(g, m, rows, n, t, tongue) {
    const { w, up } = m, on = clamp(m.on), h = m.h * on, sk = m.skew * 10;
    if (on < 0.12) { const s = m.sad * 9, q = w * 0.52; line(g, [[-q, s + sk * 0.6, 1.6], [-q * 0.45, m.sad * -1.5, 5.8], [q * 0.45, m.sad * -1.5, 5.8], [q, s - sk * 0.6, 1.6]], C.ink); line(g, [[-q * 0.4, 14, 0.5], [0, 16.5, 3], [q * 0.4, 14, 0.5]], C.ink); return; }
    const T = (u) => -up * u * u + sk * u, B = (u) => h + m.jaw - up * 0.4 * u * u + sk * u * (1 + m.jaw * 0.02), path = () => {
      g.beginPath(); g.moveTo(-w, T(-1)); g.quadraticCurveTo(0, T(0) * 2 - (T(-1) + T(1)) / 2, w, T(1)); g.bezierCurveTo(w + 4, lerp(T(1), B(1), 0.4), w + 3, B(1) - 4, w - 6, B(0.9)); g.quadraticCurveTo(0, B(0) * 2 - (B(-0.9) + B(0.9)) / 2, -w + 6, B(-0.9)); g.bezierCurveTo(-w - 3, B(-1) - 4, -w - 4, lerp(T(-1), B(-1), 0.4), -w, T(-1)); g.closePath(); };
    path(); g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill();
    g.save(); path(); g.clip(); const half = rows / 2, bw = w * 2 / n;
    if (m.jaw > 12) { const y = h * 0.5 + m.jaw, r = Math.min(1, m.jaw / 40); if (tongue > 0.5) { const q = Math.sin(t * 37) * 3, top = y - m.jaw * 0.74, P = [[-2, y + 30, 58], [-3, y, 47], [q * 0.3 - 2, lerp(y, top, 0.55), 40], [q, top + 6, 37]]; tube(g, P, C.tongue, { w: [0, 0], blunt: 0.95 }); line(g, [[-2, y + 8, 1], [-2, y - 12, 4.6], [q * 0.6, top + 14, 0.8]], C.ink); line(g, [[q - 11, top + 10, 0.8], [q - 8, top - 4, 4], [q + 2, top - 9, 0.8]], C.lick); } else dot(g, sk * 0.3, y + 6, w * 0.6, 20 * r + 4, C.tongue); }
    g.fillStyle = C.ink; if (m.jaw > 12) for (const [a, b] of [[-0.9, 0], [half - 0.1, 1]]) { const y = b ? lerp(T(0), B(0) - m.jaw, half / rows) + m.jaw - 3 : T(0) - 20; g.fillRect(-w - 9, b ? y - up : y, w * 2 + 18, b ? h : h * 0.5 + 22 - up * 0.3); }
    g.fillStyle = C.pale; g.beginPath(); for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, x = -w + bw * i, a = T(u), b = B(u) - m.jaw, d = r >= half ? m.jaw : 0, y = lerp(a, b, r / rows) + d, q = lerp(a, b, (r + 1) / rows) + d; g.rect(x + 1.1, y + (r ? 1.1 : 0.4), bw - 2.2, q - y - (r === rows - 1 ? 0.8 : 1.9)); } g.fill(); g.restore();
    for (const d of [-1, 1]) line(g, [[d * (w + 9), T(d) - 9, 0.8], [d * (w + 14), T(d) + 4, 5], [d * (w + 10), T(d) + 18, 0.8]], d > 0 ? C.pale : C.ink);
  }

  /* ---- what he does when nobody has done anything, in 17 seconds. up: ooh, me, me. off: the smile comes off for a moment, and click, click, click, it is back.
     sag: the arm gets tired, and he notices */
  function antics(t) {
    const k = ((t + 1.4) % 17 + 17) % 17, A = { up: 0, off: 0, click: 0, sag: 0, jerk: 0 };
    if (k > 3.6 && k < 5.9) { const u = k - 3.6; A.up = u < 0.2 ? -0.24 * Math.sin(u / 0.2 * Math.PI) : u < 1.9 ? outBack((u - 0.2) / 0.22) * (0.72 + 0.28 * Math.pow(Math.abs(Math.sin((u - 0.2) * 7.4)), 0.7)) : 1 - smooth(1.9, 2.3, u); }
    if (k > 8.8 && k < 11.9) { const u = k - 8.8; A.off = u < 2.05 ? smooth(0, 0.12, u) : 1 - smooth(2.6, 2.66, u); A.click = u < 2.05 ? 0 : u < 2.32 ? 1 : u < 2.6 ? 2 : 3; A.ping = u > 2.62 ? clamp((u - 2.62) / 0.4) : 0; }
    if (k > 13.2 && k < 16.2) { const u = k - 13.2; A.sag = u < 2.1 ? Math.pow(u / 2.1, 1.6) : 1 - outBack((u - 2.1) / 0.16); A.jerk = u > 2.1 ? Math.exp(-(u - 2.1) * 5) : 0; }
    return A;
  }
  /* everything one frame needs to know, worked out once: student() makes it, studentHand() uses it again */
  function moment(t, s) {
    const was = K.now; if (was && was.t === t && was.mood === s.mood && was.mt === s.moodT && was.e === s.enraged && was.load0 === s.load && was.up0 === s.lift && was.hurt0 === s.hurt) return was;      // asked more than once in a frame: by the room, by him, by his hand, and while the color comes all of it twice. The springs in there count every time
    return (K.now = reckon(t, s));
  }
  function reckon(t, s) {
    const e = s.enraged, k = smooth(0.12, 0.88, e), a = k < 1 ? K.one(s, t) : null, b = k > 0 ? K.two(s, t) : null, jig = s.calm ? 0.25 : 1, blow = s.hurt * s.hurt, idle = s.mood === 'idle';
    let p = { ...(!b ? a : !a ? b : mix(a, b, k)) }; const load = clamp(s.load || 0) * (idle || s.mood === 'smug' || s.mood === 'think' ? 1 : 0);
    const rest = clamp(K.rest(t, idle && s.moodT > 1.1 && load < 0.3 && !(s.talk > 0.05) && !(s.lift > 0.5) ? 1 : 0)), A = rest > 0.03 ? antics(t) : { up: 0, off: 0, click: 0, sag: 0, jerk: 0 }; for (const q of ['up', 'off', 'sag', 'jerk']) A[q] *= rest;
    const m = (p.mouth = { ...p.mouth });
    // what never stops: he shifts his weight, and every few seconds it is all too much and he bounces, or his eyebrows ask again
    const ease = clamp(K.ease(t, idle || s.mood === 'smug' || s.mood === 'think' ? 1 : 0)) * (1 - A.off) * (s.calm ? 0.4 : 1), sw = Math.sin(t * 0.83) * 0.6 + Math.sin(t * 0.47 + 1) * 0.5, c1 = (t + 0.6) % 3.7, hop = c1 < 0.62 ? Math.abs(Math.sin(c1 / 0.62 * TAU)) * (1 - c1 * 0.8) : 0, c2 = (t + 3.1) % 6.1, ask = c2 < 0.66 ? Math.pow(Math.abs(Math.sin(c2 / 0.66 * TAU)), 0.7) : 0;
    if (ease > 0.01) { p.x += ease * sw * 8; p.turn += ease * (sw * 0.045 - hop * 0.03); p.y -= ease * hop * 5; p.body = add(p.body, ease * sw * 2.2, -ease * hop * 5); p.s = add(p.s, ease * sw * 1.6, -ease * hop * 8); p.j1 = add(p.j1, ease * (sw * 3 + hop * 3), -ease * hop * 9); p.w = add(p.w, ease * sw * 5, -ease * hop * 9); p.brow = p.brow.map((b) => add(b, 9 * ask * ease, -0.12 * ask * ease)); }
    // the gags of the idle fade when something happens, they are not switched off
    const still = clamp(K.still(t, idle ? 1 : 0)); if (still > 0.01) {
      { const u = A.up, g = A.sag, o = A.off * (1 - k);
        p.x += -34 * u; p.y += -13 * u + 7 * o + 4 * g; p.turn += -0.27 * u + 0.05 * o + 0.06 * g; p.body = add(p.body, -14 * u, -16 * u + 5 * o); p.s = add(p.s, -4 * u, -20 * u + 7 * o + 6 * g); p.j1 = add(p.j1, 12 * u + 14 * g, -22 * u + 9 * o + 22 * g); p.w = add(p.w, 6 * u + 6 * g, -6 * u + 9 * o + 46 * g); p.hr += 0.18 * u * Math.sin(t * 14.8) - 0.55 * g; p.fg = mix(p.fg, STOP, clamp(u)); p.shake += 1.4 * Math.max(0, u) + 1.6 * g;
        m.jaw += 32 * Math.max(0, u) * Math.abs(Math.sin(t * 7.4)); m.w -= 8 * Math.max(0, u); p.brow = [add(p.brow[0], 9 * u + 3 * o, -0.3 * u), add(p.brow[1], 9 * u - 2 * o, -0.3 * u)]; p.iris *= 1 - 0.3 * Math.max(0, u); p.sweat = Math.max(p.sweat, g);
        if (o > 0.02) { m.on = 1 - o; m.sad = [0.75, 0.1, -1, -1][A.click]; m.skew = [0, -1.5, 0, 0][A.click]; const lid = A.click ? 1 : 0.5; p.open = p.open.map((v) => lerp(v, lid, o)); p.lead = [0.72, -0.72, o * (A.click ? 0 : 0.9)]; }
        if (g > 0.86) p.lead = [0.95, -0.8, 0.95]; p.hair = Math.max(p.hair, A.jerk);
      }
      if (k > 0) {                                                       // his head snaps from one tilt to the next like a bird's
        const ks = k * still, q = (t + 0.4) / 1.9, i = Math.floor(q), v = outBack(clamp((q - i) * 1.9 / 0.13)) * (s.calm ? 0.4 : 1), a = hash(i * 7 + 2), b = hash(i * 7 - 5); p.turn += ks * lerp(b, a, v) * 0.17; p.x += ks * lerp(b, a, v) * 15; p.brow = [add(p.brow[0], 7 * ks * a, 0), add(p.brow[1], -7 * ks * a, 0)];
      }
    }
    // loaded: a glance, then the smile goes stiff, then he is behind something
    if (load > 0.02) { const gl = smooth(0.12, 0.4, load) * (0.5 + 0.5 * Math.sign(Math.sin(t * 2.3) + 0.2)), st = smooth(0.42, 0.68, load), c = Stage.pageToScene(0, 0), q = [clamp((c.x - HEAD[0]) / 200, -1, 1), clamp((c.y - HEAD[1]) / 240, -1, 1)]; p.lead = [q[0], q[1], Math.max(p.lead[2], gl)]; m.h = lerp(m.h, m.h * 0.72, st); m.up = lerp(m.up, 1, st); m.skew += st * 0.22 * Math.sin(t * 23) * jig; p.iris *= 1 - 0.36 * st; p.sweat = Math.max(p.sweat, st * 0.8); p.shake += st; p.x += 8 * st; const hide = smooth(0.7, 0.98, load); if (hide > 0) p = mix(p, HIDE, hide); }
    if (s.cross > 0 && s.cross < 1) p.lead = [lerp(-0.95, 0.9, s.cross), lerp(-0.9, 0.95, s.cross), 1];      // he watches the pen all the way
    const n = (o) => (noise1(t * 21, 40 + o) * 0.7 + Math.sin(t * 61 + o * 1.7) * 0.5) * p.shake * jig;             // it trembles from being up, more the further it is from him
    return { p, e, k, A, j1: [p.j1[0] + n(0) * 0.8, p.j1[1] + n(1) * 0.5], w: [p.w[0] + n(4) * 1.6 - (p.over || p.hb > 0.5 ? 0 : F.within(p.w[0], F.hand.out(p.fg, p.hr, 1.08) * smooth(0, 0.5, Math.cos(p.hr)))), p.w[1] + F.below(p.w[1], 104) * smooth(-150, -200, p.w[1]) + n(5) * 1.2], blow, jig, load, idle, breath: Math.sin(t * 1.5), coat: e > 0.34 ? 1 : 0, trim: e > 0.46 ? 1 : 0, fruit: e > 0.58 ? 1 : 0, drop: 0, t, mood: s.mood, mt: s.moodT, load0: s.load, up0: s.lift, hurt0: s.hurt };
  }

  const student = (g, t, s) => twice(g, s, () => him(g, t, s)), studentHand = (g, t, s) => twice(g, s, () => hisHand(g, t, s));
  function him(g, t, s) {
    const M = moment(t, s), { p, breath, coat, trim, blow, jig } = M, bx = p.body[0], by = p.body[1] - breath * 1.6;
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * jig, p.sink - 6 * blow);
    // ---- the uniform
    g.save(); g.translate(bx, by); g.rotate(p.body[2]); K.trunk.draw(g, coat); g.save(); g.rotate(-p.body[2]); g.translate(-bx, -by); shoulder(g, M); g.restore(); if (p.grip < 2.5) { const on = clamp(p.page) * (1 - s.lift) >= 0.5; g.save(); g.rotate(-p.body[2]); g.translate(-bx, -by); upper(g, M, on ? pageElbow() : p.el, on); g.restore(); dot(g, -84, -26, 33, 38, C.coat[coat]); } K.front.draw(g, coat); g.restore();
    const hx = HEAD[0] + p.x, hy = HEAD[1] + p.y - breath * 1.2 - s.beat * 3, lag = clamp((K.lagX(t, hx) - hx) / 40, -1, 1), nod = clamp(K.lagT(t, p.turn) - p.turn, -0.5, 0.5);
    g.fillStyle = C.ink; g.fillRect(hx - 32, hy + 84, 64, 70); at(g, bx - 22, by - 60, p.body[2], 1, () => K.bib.draw(g));
    // ---- head, and under it the bow tie, which is dead level until you unclip it
    g.save(); g.translate(hx, hy); g.rotate(p.turn); g.scale(p.size, p.size); head(g, t, s, M, hx, hy, lag, nod); g.restore();
    const bow = K.bow(t, p.bow); at(g, bx - 22 + 14 * bow, Math.max(by - 58, hy + (134 + M.drop) * p.size), 0, 1.02, () => {
      g.rotate(bow); K.tie.draw(g, trim); });
    if (M.k < 0.5) web(g, t, M, hx, hy); raised(g, M, false); fruit(g, t, s, M, false);
    g.restore();
  }

  function head(g, t, s, M, hx, hy, lag, nod) {
    const { p, blow } = M, m = { ...p.mouth }, two = p.wild > 0.5, talk = s.talk * (Math.sin(t * 19) > -0.1 ? 1 : 0.15); if (talk > 0.05) m.on = Math.max(m.on, 0.6 * s.talk); m.jaw += talk * 17; const rows = M.k > 0.5 ? 4 : 2, n = M.k > 0.5 ? 13 : 12;
    const drop = (M.drop = m.jaw * 0.86 + (m.on > 0.4 ? Math.max(0, m.h * m.on - 42) * 0.6 : 0)), jaw = (x, y, o) => { const k = smooth(44, 106, y); o[0] = x + m.skew * 5 * k; o[1] = y + drop * k; };
    const sway = (x, y, o) => { const d = clamp((-y - 70) / 90); o[0] = x + lag * 26 * d - nod * 60 * d; o[1] = y + Math.abs(lag) * 5 * d; };
    for (const d of two ? [-1] : [-1, 1]) at(g, d * 94, 4, d * 0.02, -d, () => K.lug.draw(g), 1);
    K.face.draw(g, C.pale, C.ink, jaw); const gl = p.gloom; K.face.within(g, () => { K.dark.fill(g, C.ink, jaw); if (gl > 0.02) { g.fillStyle = C.ink; const e = lerp(100, -240, clamp(gl * 1.5)); g.beginPath(); g.moveTo(e + 118, -150); g.lineTo(130, -150); g.lineTo(130, -57); g.lineTo(e, -57); g.closePath(); g.fill(); } }, jaw);
    // ---- hair
    const sw = two ? sway : null; if (!two && gl <= 0.5) K.combed.draw(g); else { K.scalp.fill(g, C.ink, sw); K.skin.fill(g, C.pale, sw); K.ticks.fill(g, C.ink, sw); if (gl > 0.5) { g.fillStyle = C.ink; g.fillRect(-54, -80, 28, 22); } K.left.draw(g, C.hair, C.ink, 0, sw); K.leftLn.fill(g, C.strand, sw); }
    if (two) { K.wild.draw(g, C.hair, C.ink, 0, sway); K.wild.within(g, () => K.rightSh.fill(g, C.ink), sway); K.wildLn.fill(g, C.strand, sway); K.wildRim.fill(g, pot === 'full' ? C.hair : C.strand, sway); } else if (gl > 0.5) { K.right.draw(g, C.hair, C.ink); K.right.within(g, () => { K.rightLn.fill(g, C.strand); K.rightSh.fill(g, C.ink); }); K.gleam.fill(g, C.gleam); }
    // one hair. It moved
    const tuft = K.tuft(t, p.hair); if (tuft > 0.05) {
      const u = clamp(tuft, 0, 1.5), q = -lag * 20 + nod * 46 + Math.sin(t * 2.3) * 1.6 + (tuft - p.hair) * 16, x = -33, y = -93, P = [[x - 3, y - 8, 9], [x + 10 * u, y - 15 * u + 2, 10], [x + 25 * u + q * 0.3, y + 6 * u, 10.4], [x + 21 * u + q * 0.8, y + 29 * u, 8.6], [x + 7 * u + q, y + 39 * u, 6.4], [x + 3 * u + q, y + 30 * u, 3.4]]; line(g, P, C.ink); line(g, P.map((e, i) => [e[0] - 0.4, e[1] - 0.4, [4, 4.8, 5, 3.8, 2, 0.4][i]]), C.lock);
    }
    // ---- eyes. After half health one of them watches your square and the other one is already on his
    const E = [], see = K.look(s, t, hx, hy), o = Stage.pageToScene(0, 0), far = [clamp((2 * o.x - s.look.x - hx) / 240, -1, 1), clamp((2 * o.y - s.look.y - hy) / 260, -1, 1)], stare = p.lead[2], hush = blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' ? 1 : 0;
    for (const [i, x, f] of [[0, -38, 1], [1, 39, -1]]) {              // he blinks once on every turn of the head, one eye a little after the other
      let lx = lerp(see.x, p.lead[0], stare), ly = lerp(see.y, p.lead[1], stare); if (i) { const w = M.k * (1 - stare); lx = lerp(lx, far[0], w); ly = lerp(ly, far[1], w); } lx = lerp(lx, f * 0.95, p.cross); ly = lerp(ly, 0.55, p.cross);
      const shut = p.cross > 0.5 || M.load > 0.5 || (s.mood !== 'idle' && s.mood !== 'smug' && s.mood !== 'think') ? 0 : Math.max(F.blink(t - i * 0.09, 4.9), s.moodT > 0.03 && s.moodT < 0.2 && t > 1 ? Math.sin((s.moodT - 0.03) / 0.17 * Math.PI) : 0), d = Math.hypot(lx, ly); if (d > 1) { lx /= d; ly /= d; }
      const e = { open: p.open[i] * (1 - Math.max(shut, hush)), sq: p.sq[i], iris: p.iris, wince: p.wince[i], look: { x: lx, y: ly } }, y = i ? -1 : 0, dy = 0; E.push([x, y, f, e, dy]);
      strokes(g, x, y, f, e, p.brow[i], dy, C.ink, C.ink); if (!i) orb(g, x, y, f, e, false);
    }
    freckles(g, -78.5, 34, 1, p.mess, C.ink); freckles(g, 79.5, 33, -1, p.mess, C.ink);
    // what is ink in the light is paper in the dark
    { const [x, y, f, e, dy] = E[1]; g.save(); K.dark.clip(g, jaw); strokes(g, x, y, f, e, p.brow[1], dy, C.pale, C.pale); freckles(g, 79.5, 33, -1, p.mess, C.pale); g.restore(); orb(g, x, y, f, e, true); } K.snout.draw(g);
    // ---- the smile
    at(g, 0, M.k > 0.5 ? 63 : 67, 0, 1, () => {
      smile(g, m, rows, n, t, p.tongue);
      if (p.bite > 0.5) { at(g, 0, 36, 0, 0.8, () => apple(g, M, 0)); g.fillStyle = C.ink; g.fillRect(-m.w + 2, -4, m.w * 2 - 4, 17); g.fillStyle = C.pale; for (let i = 0; i < 9; i++) g.fillRect(-m.w + 4 + i * (m.w * 2 - 8) / 9 + 1, -2, (m.w * 2 - 8) / 9 - 2, 12.6 + (i % 4 === 1 ? 2.6 : 0)); }
      if (M.A.ping > 0 && M.A.ping < 1) star4(g, -30, 8, 30 * Math.sin(M.A.ping * Math.PI), C.spark);
      if (s.mood === 'smug' && M.k < 0.5) { const u = (t % 2.5) / 0.5 - 2.5; if (u > 0 && u < 1) star4(g, 34, 2, 30 * Math.sin(u * Math.PI), C.spark); }
    });
    if (p.sweat > 0.12) for (let i = 0; i < 4; i++) { const u = (t * 1.1 + i * 0.27) % 1, d = i % 2 ? 1 : -1; if (d > 0 && M.k < 0.5) continue; F.drop(g, d * (92 + u * 30), -44 - i * 9 + u * u * 120, 8.4 * p.sweat * (1 - u * 0.5), d > 0 ? 1.1 : 2.04, C.pale, C.ink); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-38, 0, 25], [39, -1, 25]], mouth: [0, 65, 60], chin: [0, 124 + drop], brow: [2, -62, 60], top: [-4, -88, 88, 74], own: DUNCE });
  }
  const star4 = (g, x, y, r, c = C.pale) => { if (r < 1) return; g.lineJoin = 'miter'; g.fillStyle = c; g.strokeStyle = C.ink; g.lineWidth = 4; for (const pass of [0, 1]) for (const [a, b] of [[r, r * 0.15], [r * 0.15, r]]) { g.beginPath(); g.moveTo(x - a, y); g.lineTo(x, y - b); g.lineTo(x + a, y); g.lineTo(x, y + b); g.closePath(); pass ? g.fill() : g.stroke(); } };
  /* what anybody would put on the head of the teacher's pet */
  const DUNCE = { horns: [{ on: 'top', s: ['=-.72,.12,1.1! -.3,-.5,1.1 .06,-1.02,1! .34,-.44,1.1 .7,.14,1.1! 0,.3,1.2 -.74,.14,1!', '-.2,-.22,1 -.2,.1,1! -.02,.08,1 .1,-.06,1 -.02,-.2,1 -.24,-.22,.9', '.06,-1.02,1.8'], drip: [[0, 0.5, 26], [1, 0.4, 16]] }] };

  /* ================================================================ THE ARM
     A sleeve from the shoulder over the elbow to the wrist, a shirt cuff and a hand. over: only what is above the page, from the elbow on */
  /* an open hand seen this big: the lines between the fingers run out in the palm instead of ending in a step */
  function roots(g, f) { [[-20, -57, 17], [-7, -61, 17.5], [8, -59, 16.5], [20.5, -51, 14]].forEach(([x, y, w], i) => { if (f.curl[i] >= 0.5) return; const a = (f.lean || 0) + (f.spread || 0) * (i - 1.4) * 0.21, u = i ? i > 2 ? -2.6 : 0 : 2.6; at(g, x - Math.sin(a) * 7.5, y + Math.cos(a) * 7.5, a, 1, () => dot(g, u, 0, w * 0.5 + 1.6 - Math.abs(u), 5.5, C.pale)); }); }
  /* the dark side of a piece of sleeve. Where the next piece is sewn on (a: at the beginning, b: at the end) it runs out to a point */
  const lee = (a, b) => (q, u, N) => {
    const n = u.length, to = (i, v) => q.lineTo(u[i][0] + N[i][0] * v * u[i][2], u[i][1] + N[i][1] * v * u[i][2]); q.beginPath();
    for (let i = 0; i < n; i++) { const k = i / (n - 1); to(i, Math.max(0.1, a ? lerp(0.56, 0.1, smooth(0, 0.6, k)) : 0, b ? lerp(0.1, 0.56, smooth(0.6, 1, k)) : 0)); } for (let i = n - 1; i >= 0; i--) to(i, 0.8);
    q.closePath(); q.fillStyle = C.ink; q.fill();
  };
  /* a hand ends where its cuff begins, or the heel of it comes out again below */
  const till = (g, fn) => { g.save(); g.beginPath(); g.rect(-100, -200, 200, 209); g.clip(); fn(); g.restore(); };
  /* his jacket is one piece as far as the shoulder, and the arm comes out of that. Drawn together with his side it was one long hose, and had two elbows */
  const sleeve = (M) => { const { p, j1: E } = M, x = p.s[0] - 24, y = p.s[1] + 38, a = Math.atan2(E[1] - y, E[0] - x), c = Math.cos(a), d = Math.sin(a); return (u, v) => [x + c * u + d * v, y + d * u - c * v]; };      // u: along it, v: up from its middle
  function shoulder(g, M) {
    const { p, coat } = M, to = sleeve(M), [bx, by] = p.body, N = [bx + 34, by - 86], T = to(4, 51), P = to(6, p.over ? -44 : -14), T2 = to(18, 50), x = Math.max(bx + 88, P[0] - 34), side = () => g.quadraticCurveTo(lerp(P[0], x, 0.8), P[1] + 12, x, by + 44);
    g.beginPath(); g.moveTo(N[0], N[1]); g.quadraticCurveTo(lerp(N[0], T[0], 0.7), Math.min(N[1], T[1]) + 4, T[0], T[1]); g.lineTo(P[0], P[1]); side(); g.lineTo(x + 5, by + 116); g.lineTo(bx + 20, by + 116); g.closePath(); g.fillStyle = C.coat[coat]; g.fill();
    g.beginPath(); g.moveTo(P[0], P[1]); side(); g.lineTo(x + 5, by + 116); g.lineTo(Math.max(bx + 146, x + 30), by + 116); g.lineTo(...to(9, p.over ? -48 : -59)); g.closePath(); g.fillStyle = C.ink; g.fill();      // his flank, in the dark under the arm
    line(g, [[N[0], N[1], 3], [lerp(N[0], T[0], 0.55), lerp(N[1], T[1], 0.55) - 1, pot === 'full' ? 6 : 4], [...T2, pot === 'full' ? 7 : 3]], C.edge);
    const f = to(-14, -34); if (pot === 'full') for (const [u, v, w] of [[-30, 40, 8], [-40, 16, 6]]) line(g, [[f[0] + 4, f[1] - (40 - v) * 0.5, w], [f[0] + u * 0.6, f[1] + v * 0.4, w * 0.7], [f[0] + u, f[1] + v, 0.8]], C.fold);      // since September everything in there is pulled up to it
  }
  function raised(g, M, over) {
    const { p, j1: E, w: W, coat } = M, S = p.s, a = Math.atan2(W[0] - E[0], E[1] - W[1]), big = over ? 1.3 : 1.08, k = over ? 1.16 : 1, end = [W[0] - Math.sin(a) * 10, W[1] + Math.cos(a) * 10], on = (A, D, u) => [lerp(A[0], D[0], u), lerp(A[1], D[1], u)];
    const low = [[...on(E, end, 0.22), 80 * k], [...on(E, end, 0.6), 70 * k], [...end, 60 * k]], o = { w: [2.8, 8.5], ink: C.ink, blunt: 0.1 };
    const dark = (q, u, N) => F.combed(q, u, N, 0.1, C.ink, 5), sag = !over && !p.over && W[1] > E[1] + 8, A = [S[0] - 24, S[1] + 38], upper = [[...A, 100], [...on(A, E, 0.55), 93]];      // it begins at the shoulder
    if (over) cloth(g, [[...on(A, E, 0.9), 90], ...low], coat, { ...o, round: 1, inside: (q, u, N) => F.combed(q, u, N, 0.16, C.ink, 9) });
    else if (sag) {                                                     // it hangs from the elbow: two pieces, or it would be folded over itself
      cloth(g, [...upper, [E[0], E[1], 86]], coat, { ...o, blunt: 0.9, inside: dark }); cloth(g, [[E[0], E[1], 84], ...low.slice(1)], coat, { ...o, round: 1, inside: lee(1, 0) });
    }
    else if (!p.over) cloth(g, [...upper, [...on(A, E, 0.92), 87], ...low], coat, { ...o, inside: (q, u, N) => {
      if (pot === 'bare') { nap(q, u, N); const b = Math.atan2(S[1] - E[1], S[0] - E[0]), c = a - Math.PI / 2, d = Math.atan2(Math.sin(c - b), Math.cos(c - b)), m = b + d / 2; if (p.grip < 2.5) line(q, [[E[0] + Math.cos(m) * 24 - Math.sin(m) * 17, E[1] + Math.sin(m) * 24 + Math.cos(m) * 17, 0.8], [E[0] + Math.cos(m) * 17, E[1] + Math.sin(m) * 17, 4.4], [E[0] + Math.cos(m) * 24 + Math.sin(m) * 17, E[1] + Math.sin(m) * 24 - Math.cos(m) * 17, 0.8]], C.fold); return; }
      if (p.grip > 2.5) { F.combed(q, u, N, 0.32, C.ink, 5); return; }        // the other arm is in front of it: no folds then, they would cut what is left of it to pieces
      F.combed(q, u, N, 0.1, C.ink, 5); const f = 1 - smooth(0.6, 0.9, -a); if (f > 0) dot(q, E[0] - 40, E[1] - 13, 12 * f, 17 * f, C.coat[coat]);          // lying over his head it has no fold there
      const b = Math.atan2(S[1] - E[1], S[0] - E[0]), c = a - Math.PI / 2, d = Math.atan2(Math.sin(c - b), Math.cos(c - b)), m = b + d / 2, r = 24, l = 17; line(q, [[E[0] + Math.cos(m) * r - Math.sin(m) * l, E[1] + Math.sin(m) * r + Math.cos(m) * l, 0.8], [E[0] + Math.cos(m) * (r - 7), E[1] + Math.sin(m) * (r - 7), 6], [E[0] + Math.cos(m) * r + Math.sin(m) * l, E[1] + Math.sin(m) * r - Math.cos(m) * l, 0.8]], C.ink);      // the inside of the elbow
      const fold = smooth(1.2, 1.5, -a) * smooth(40, 60, Math.hypot(W[0] - E[0], W[1] - E[1])); if (fold > 0) dot(q, E[0] + Math.cos(m) * 60 - Math.sin(m) * 19, E[1] + Math.sin(m) * 60 + Math.cos(m) * 19, 29 * fold, 19 * fold, C.ink, m);          // bent that far the cloth folds over itself, and a corner of it would look out of the shadow
    } });
    else cloth(g, [...upper, [E[0], E[1], 86]], coat, { ...o, blunt: 0.8, inside: (q, u, N) => F.combed(q, u, N, 0.4, C.ink, 5) });
    if (!over) { const to = sleeve(M); line(g, [[...to(0, 38), 9], [...to(0, p.over ? -32 : -5), 9]], C.coat[coat]); if (!p.over) line(g, [[...to(0, -15), 5], [...to(0, -54), 5]], C.ink); }      // where it is sewn on nothing shows
    if (p.over && !over) return;
    at(g, W[0], W[1], p.hr, big, () => { if (p.hb > 0.5) g.scale(-1, 1); till(g, () => F.hand(g, p.fg, SKIN(), { back: p.hb > 0.5, under: p.hb > 0.5, shade: false })); roots(g, p.fg); });
    cufflink(g, W[0] - Math.sin(a) * 2, W[1] + Math.cos(a) * 2, a, over ? 1.3 : 1.12);
  }
  /* since September. It is tied to the arm on one side and to him on the other */
  function web(g, t, M, hx, hy) {
    const { p, j1, w } = M, S = p.s, cs = Math.cos(p.turn) * p.size, sn = Math.sin(p.turn) * p.size, H2 = (x, y) => [hx + x * cs - y * sn, hy + x * sn + y * cs], A = [lerp(j1[0], w[0], 0.72) - 28, lerp(j1[1], w[1], 0.72)], B = [lerp(S[0], j1[0], 0.42) - 14, lerp(S[1], j1[1], 0.42) - 34], D = H2(98, 10), E = H2(110, -66), span = Math.hypot(A[0] - E[0], A[1] - E[1]), z = (1 - smooth(200, 250, span)) * smooth(0, 12, A[0] - E[0]) * (1 - smooth(0.3, 0.9, p.gloom)) * (1 - 0.4 * smooth(90, 190, span)); if (z < 0.25 || p.over) return;      // it gives, and gets thinner. It is not there one moment and gone the next
    const O = [(A[0] + B[0] + D[0] + E[0]) / 4 + Math.sin(t * 1.3) * 1.2, (A[1] + B[1] + D[1] + E[1]) / 4 + 3], q = [E, A, B, D], at2 = (P, k) => [lerp(O[0], P[0], k), lerp(O[1], P[1], k)]; for (const P of q) line(g, [[P[0], P[1], 5 * z], [lerp(O[0], P[0], 0.5), lerp(O[1], P[1], 0.5) + 1.4, 3.4 * z], [O[0], O[1], 3.4 * z]], C.web);
    g.strokeStyle = C.web; g.lineCap = 'round'; g.beginPath(); for (const k of [0.36, 0.7]) for (let i = 0; i < 4; i++) { const a = at2(q[i], k), b = at2(q[(i + 1) % 4], k), m = [lerp((a[0] + b[0]) / 2, O[0], 0.24), lerp((a[1] + b[1]) / 2, O[1], 0.24)]; g.moveTo(a[0], a[1]); g.quadraticCurveTo(m[0], m[1], b[0], b[1]); } g.lineWidth = 3.2 * z; g.stroke();
  }
  const band = (g, w, h, color) => { for (const [e, c] of [[4, C.ink], [0, color]]) { g.beginPath(); g.moveTo(-w - e, -h * 0.5 - e); g.quadraticCurveTo(0, -h * 0.5 - 5 - e, w + e, -h * 0.5 - e); g.lineTo(w + 1 + e, h * 0.5 + e); g.quadraticCurveTo(0, h * 0.5 - 4 + e, -w - 1 - e, h * 0.5 + e); g.closePath(); g.fillStyle = c; g.fill(); } };

  /* ================================================================ APPLE
     His other hand. While he writes it lies on the corner of your page like everybody's, and the apple he has brought for the teacher stands on the desk next to it. As soon as you need the page the hand takes the apple and holds it up.
     The apple is 50 units round, its middle is 0,0. It turns, but the light on it does not */
  function apple(g, M, rot) {
    at(g, 0, 0, rot, 1, () => { K.stem.fill(g, C.edge); K.leaf.draw(g, C.leaf[M.trim], C.ink); K.leafLn.fill(g, C.fold); K.apple.draw(g, C.fruit[M.fruit], C.ink); K.apple.within(g, () => { g.rotate(-rot); K.appleSh.fill(g, C.ink); g.fillStyle = C.pale; slab(g, -40, 2, 10, 34, 8); slab(g, -25, -1, 4.4, 34, 8); }); K.dimple.fill(g, C.edge); });
  }

  const SKN = { w: [1.8, 5], ink: C.ink, blunt: 1.1 }, SKR = { ...SKN, round: 1 };
  function cufflink(g, x, y, a, k) { at(g, x, y, a, k, () => { band(g, 26, 15, C.pale); dot(g, 13, 1, 4.6, 4.6, C.ink); dot(g, 12.6, 0.6, 2.8, 2.8, C.stud); }); }
  /* shoulder, elbow, wrist. Most of the time the elbow is under the desk and nobody sees it */
  function armTo(g, M, w) {
    const { p, coat } = M, e = p.el, o = { w: [2.4, 7.5], ink: C.ink, round: 1, blunt: 0.9 }; if (p.grip > 2.5) upper(g, M);
    cloth(g, [[e[0], e[1], 86], [lerp(e[0], w[0], 0.5) - 5, lerp(e[1], w[1], 0.5) + 3, 76], [w[0], w[1], 53]], coat, { ...o, blunt: 0.04, inside: (c, s, N) => F.combed(c, s, N, lerp(0.52, 0.08, smooth(-10, 56, e[1])), C.ink, 12) });          // with the elbow above the desk it is one arm, not two pieces with the night in between
  }
  const upper = (g, M, e = M.p.el, bare) => { const { p, coat } = M, a = Math.min(1, Math.hypot(e[0] - p.body[0] + 112, e[1] - p.body[1] + 26) / 60); cloth(g, [[p.body[0] - 112, p.body[1] - 24, 90], [lerp(p.body[0] - 112, e[0], a), lerp(p.body[1] - 24, e[1], a), 86]], coat, { w: [2.4, 7.5], ink: C.ink, round: 1, blunt: 0.9, inside: (c, s, N) => F.combed(c, s, N, 0.14, C.ink, 14), melt: p.grip > 2.5 }, bare); };
  /* an apple in a hand: four fingers round it on one side, the thumb on the other */
  function hold(g, t, M, x, y, rot, size, roll = 0) {
    const up = rot; rot += roll; const { p, coat } = M, c = Math.cos(rot), d = Math.sin(rot), wx = x + (4 * c - 92 * d) * size, wy = y + (4 * d + 92 * c) * size, k = p.crush, sq = Stage.calm ? 0 : Math.sin(t * 53) * 0.02 * k;
    armTo(g, M, [wx - d * 6, wy + c * 6]);
    at(g, x, y, rot, size, () => { tube(g, [[4, 98, 42], [3, 66, 56], [-2, 34, 74]], C.pale, { w: [2.2, 6], ink: C.ink, blunt: 0.8 }); });
    at(g, x, y, 0, size * (1 - 0.17 * k + sq), () => apple(g, M, up), size * (1 + 0.05 * k - sq));
    at(g, x, y, rot, size, () => {
      for (let i = 3; i >= 0; i--) { const a = 3.56 - i * 0.37, r = 62 - 13 * k, u = Math.cos(a), v = Math.sin(a), b = a + 0.12, n = r - 33 - k * 4; tube(g, [[u * r, v * r + 6, 23], [u * (r - 13), v * (r - 13) + 4, 23], [Math.cos(b) * (n + 3), Math.sin(b) * (n + 3) + 3, 18]], C.pale, SKR); }
      tube(g, [[16, 90, 34], [42 - 6 * k, 58, 30], [55 - 14 * k, 27, 25], [47 - 13 * k, 0, 19]], C.pale, SKN); cufflink(g, 4, 90, 0, 0.98);
      if (k > 0.35) { for (const [a, l] of [[-2.2, 26], [-1.1, 30], [0.2, 22]]) line(g, [[Math.cos(a) * 46, Math.sin(a) * 42, 6 * k], [Math.cos(a + 0.2) * (46 - l * 0.6), Math.sin(a + 0.2) * (42 - l * 0.6), 4 * k], [Math.cos(a - 0.1) * (46 - l), Math.sin(a - 0.1) * (42 - l), 0.6]], C.ink); for (let i = 0; i < 5; i++) { const u = (t * 1.6 + i * 0.2) % 1, a = -2.7 + i * 0.55; F.drop(g, Math.cos(a) * (50 + u * 46), Math.sin(a) * (46 + u * 40) + u * u * 90, 6.4 * k * (1 - u * 0.6), a + u * 1.6, C.spark, C.ink); } }
    });
  }
  /* polishing it: now the apple is between his hand and his lapel, so it is the back of the hand that we see. Four fingers lie over it and go round the far side, the thumb is on top of it */
  function rub(g, M, x, y, rot, size) {
    const q = 0.1, c = Math.cos(q), d = Math.sin(q), wx = x + (-102 * c - 46 * d) * size, wy = y + (-102 * d + 46 * c) * size; armTo(g, M, [wx - 4, wy + 1]);
    at(g, x, y, 0, size, () => apple(g, M, rot));
    at(g, x - (8 * c + 12 * d) * size, y + (12 * c - 8 * d) * size, q, size, () => {
      tube(g, [[-58, 8, 30], [-49, -28, 25], [-37, -47, 21], [-21, -60, 17]], C.pale, SKN);
      for (const [a, b, e, w] of [[24, 40, 32, 19], [18, 23, 46, 22], [16, 3, 50, 23], [10, -17, 43, 22]]) tube(g, [[a - 52, b * 0.8 + 6, w], [a - 8, b - 2, w * 1.08], [e, b + 3, w * 0.84]], C.pale, SKN);
      tube(g, [[-96, 34, 42], [-72, 24, 58], [-42, 12, 76]], C.pale, { w: [1.8, 5], ink: C.ink, blunt: 0.7 });
      for (const v of [-5, 13, 30]) line(g, [[-19, v + 1, 0.8], [-9, v - 1, 4.4], [1, v, 0.8]], C.ink);
      cufflink(g, -92, 33, 1.3, 0.98);
    });
  }
  /* where the hand rests: the corner of the page. Across it is the lower edge of the window, beside your heart: the little finger may go behind that, or the apple beside the hand would lie on his chin */
  const rest = (dx, dy) => (Stage.view.side ? corner(dx - 27, dy + 2) : corner(dx, dy));
  const pageElbow = () => { const q = rest(84, -23); return [q.x - 146, 34]; };
  /* 0 on the corner of your page .. 1 up here */
  const away = (M, s) => 1 - clamp(M.p.page) * (1 - smooth(0, 1, s.lift));
  function fruit(g, t, s, M) {
    const { p } = M, u = away(M, s), q = rest(81, 2), side = Stage.view.side, DX = q.x + (side ? 87 : 108), DY = side ? Stage.view.b - 28 : q.y - 21, dz = side ? 0.56 : 0.62; if (u < 0.5) { dot(g, DX + 7, DY - 1, 35, 33, C.ink); at(g, DX, DY, 0, dz, () => apple(g, M, 0.12)); return; }          // on the desk, behind your page. Across there is no page below it: it stands on the edge itself, or it would hang in the air
    const k = Math.pow(1 - clamp((u - 0.5) / 0.5), 2), X = lerp(p.ap[0], DX, k), Y = lerp(p.ap[1], DY, k), Z = lerp(p.ap[3], dz, k);
    if (p.bite < 0.5 && p.grip < 1.5) { const r = M.idle && !(M.load > 0.4) ? Math.sin(t * 9) * (t % 3.3 < 1.9 ? 1 : 0.06) : 0; if (p.rub > 0.5) rub(g, M, X, Y - M.breath, p.ap[2], Z); else hold(g, t, M, X + r * 1.4, Y - M.breath + r * 3, p.ap[2] + r * 0.04, Z); return; }
    // nothing in it for the moment
    const [hx, hy, ha] = p.hd, c = Math.cos(ha), d = Math.sin(ha); armTo(g, M, [hx - d * 12, hy + c * 12]);
    if (p.grip < 2.5) { at(g, hx, hy, ha, 1.04, () => { g.scale(-1, 1); till(g, () => F.hand(g, H.open, SKIN(), { shade: false })); roots(g, H.open); }); cufflink(g, hx, hy, ha, 1.08); at(g, X, Y, 0, Z, () => apple(g, M, p.ap[2])); }
    else { at(g, hx + d * 52, hy - c * 52, ha - 1.1, -1.16, () => F.hold.back(g, SKIN(), { r: 20, thumb: 'none', wrist: [50, 24] }), 1.16); cufflink(g, hx, hy, ha, 1.08); }        // he pulls at his own sleeve: the back of the hand, and the fingers go across the sleeve and round it
  }
  /* the hand on the edge of your page: the back of it on his side, four straight fingers next to each other over the edge, the thumb is behind it, as with everybody, until the hand comes up. 0,0 is on the edge.
     tap(i) lifts one finger, off 0..1 the whole hand, press 0..1 it holds on. Across it is the edge of their window that it holds */
  function clasp(g, M, tap, off, press) {
    const H = K.paw, Q = H.x.map((x, i) => { const e = clamp(Math.max(tap(i), off)), w = H.w[i]; return { e, w, x: x + (i - 1.5) * press * 2.4, r: H.root[i] - press * 3, y: H.tip[i] - w * 0.9 * e }; }), o = { w: [2, 5.6], ink: C.ink };
    cloth(g, [[-330, 6, 66], [-190, -16, 62], [-92, -31, 52]], M.coat, { w: [2.4, 7], ink: C.ink, shade: 1, blunt: 0.1, inside: (c, S, N) => F.combed(c, S, N, 0.18, C.ink, 9) });
    if (off < 0.4) { const z = 1 - off * 2.5; g.save(); g.beginPath(); g.rect(-300, 3, 600, 200); g.clip(); for (const q of Q) { const d = (6.5 + q.e * 7) * z; tube(g, [[q.x + d, -10, q.w], [q.x + d, q.y - q.w * 0.5 + 3 + q.e * 6 * z, q.w * 0.92]], C.ink, { w: [0, 0] }); } g.restore(); }
    if (off > 0.3) tube(g, [[-4, -37, 27], [42, -25, 25], [70, -5, 18.5]].map((v, i) => [v[0], v[1] - 7 * off * i, v[2]]), C.pale, { ...o, blunt: 1.15, shade: 0.9 });
    K.back.draw(g, C.pale, C.ink); K.back.within(g, () => K.backSh.fill(g, C.ink));
    for (const { x, w, r, y, e } of Q) { const k = -w * 0.1 - e * w * 0.4;
      tube(g, [[x, r, w * 0.95], [x, k, w * 1.04], [x, y - w * 0.46, w * 0.86]], C.pale, { ...o, blunt: 1.08, root: w * 0.95, inside: () => { g.fillStyle = C.ink; g.beginPath(); for (const [a, b] of [[0.5, r - w * 0.1], [0.36, k], [0.33, y - w * 0.5], [0.1, y - w * 0.06], [-0.1, y + w * 0.2], [0.9, y + w * 0.2], [0.9, r - w * 0.1]]) g.lineTo(x + w * a, b); g.fill(); } });
      line(g, [[x - w * 0.34, r + w * 0.12, 0.6], [x - w * 0.02, r - w * 0.1, 4.6], [x + w * 0.3, r + w * 0.1, 0.6]], C.ink); }
    at(g, -74, -36, Math.PI / 2 + 0.06, 1, () => { band(g, 29, 14, C.pale); dot(g, -9, 0, 4.4, 4.4, C.ink); dot(g, -9.4, -0.4, 2.7, 2.7, C.stud); });
  }
  function hisHand(g, t, s) {
    const M = K.now || moment(t, s), { p } = M, u = away(M, s); g.save(); g.translate(0, p.sink);
    if (u < 0.5) { const q = rest(81, 2), v = u * 2, tap = (i) => { const k = (t * 1.6) % 1 * 3.4 - (3 - i) * 0.5; return M.idle && !s.calm && (t % 4.1) < 1.3 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; }; at(g, q.x - (Stage.view.side ? Math.max(170, q.x - Stage.view.l + 100) : 170) * v * v, q.y - 24 * v, -0.12 * v, 1.12, () => K.calm.draw(g, v > 0 ? null : [s.hurt, M.coat + (Stage.view.side ? 2 : 0) + (pot === 'full' ? 4 : 0), tap(0), tap(1), tap(2), tap(3)], [-410, -104, 120, 76], (g) => clasp(g, M, tap, v, s.hurt))); }
    if (p.over) { sill(g, () => slapped(g, t, s, M)); raised(g, M, true); if (s.mood === 'attack') for (const at of SLAP.ding) { const k = (s.moodT - at) / 0.15; if (k >= 0 && k < 1) sill(g, () => star4(g, M.w[0] + Math.sin(p.hr) * 132, Math.min(M.w[1] - Math.cos(p.hr) * 132, Stage.view.side ? Stage.view.b - 6 : 999), 46 * Math.sin((0.35 + 0.65 * k) * Math.PI), C.spark)); } }
    g.restore();
  }
  /* what the desk does when that comes down on it: two frames of everything, then it falls together */
  function slapped(g, t, s, M) {
    const u = s.mood === 'attack' ? s.moodT - SLAP.down + 0.015 : -1; if (u < 0 || u > 0.36) return; const a = M.p.hr, x = M.w[0] + Math.sin(a) * 74, y = M.w[1] - Math.cos(a) * 74, k = u < 0.05 ? 1.2 : u < 0.16 ? 1 : 1 - Math.pow((u - 0.16) / 0.2, 1.5), T = Math.floor(t * 15), z = Stage.view.side ? 0.74 : 1; if (k < 0.04) return;          // across it comes down right below his face, and stays off that
    for (const [r, c, n, d] of [[176, C.ink, 13, 0], [140, pot === 'full' ? C.spark : C.pale, 13, 0], [96, pot === 'full' ? C.pale : C.ink, 9, 4]]) { if (d && u > 0.16) continue; g.beginPath(); for (let i = 0; i < n * 2; i++) { const b = i / (n * 2) * TAU + 0.2, q = (i % 2 ? r * 0.62 : r * (1 + 0.28 * hash(i * 7 + T + d))) * k * z; g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q * 0.72); } g.closePath(); g.fillStyle = c; g.fill(); }
  }

  /* ================================================================ */
  function build() { L = {}; buildRoom(); buildPercy(); L.room.paint(); K.sprites.forEach((s) => { if (s.pot !== 'full') s.bake(); }); }          // the back of the board is painted in a quiet moment before anybody needs it
  function free() { if (!L) return; for (const k in L) L[k].free(); K.sprites.forEach((s) => s.free()); K = L = R = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.percy = { moods: ['crossed'], solo: true, palette: PALETTE, build, free, classroom, student, studentHand };
})(window.BT = window.BT || {});

/* TIC TAC GO: the Principal's Office. Mr. Payne, who does not fit in his own room, and what he is when he stands up.

   The parts, in order:
     HEAD     one face for both of him. The office looks down on it, the street looks up at it: same shapes, two lenses
     OFFICE   one long window, and a ceiling with his head in it
     PAYNE    hunched over his desk. Next to him sits his deputy, who is a fish
     STREET   the world: a red sky, a clock, buildings that lean in
     TOWER    the suit, seen from the pavement. enraged 0 the suit, .5 his mouth is a filing cabinet, 1 the clock
     STAMP    telegraph and attack
   The echo: side parting, one hair out of place, eyes that are sorry for you, the patient smile, the tie, the stamp.
   He never draws a weapon. He has a stamp, and there is one word on it. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, inCubic, outCubic, rnd, noise1, sample, seed, merge, form, blot, brush, feather, hatch, bristles } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner } = F, Stage = BT.Stage;

  const C = { ink: '#0c0c0c', deep: '#5d6f68', hot: '#d3231b', accent: '#e7c58a', pale: '#f0eee2' };
  const RED = '#d3231b';                                              // the pen. the only color he allows in the building
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const say = (g, str, x, y, size, color, turn = 0, font = 'Thick', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const quad = (g, color, ...p) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };

  /* two sets of paint for one man */
  const DAY = { ink: INK, skin: PAPER, deep: null, pale: PAPER, iris: INK, tongue: PAPER, tooth: PAPER, shine: PAPER, throat: INK };
  const DUSK = { ink: C.ink, skin: C.pale, deep: C.deep, pale: C.pale, iris: C.ink, tongue: C.hot, tooth: C.pale, shine: C.deep, throat: C.ink };

  /* s.flood 0 is ink on paper, 1 is as red as he will ever be. He stays ink for as long as he can. Only the fish cannot wait: up to the very end it is the one thing in the room that has a colour (FISH). With the last blow everything gets its own,
     at once, and it breaks out from his face, with a dark rim, in a third of a second. What is black stays black: he would not have it any other way */
  const WASH = [0.9, 0.9, 0.9, 0.9, 0.9, 0.04], REACH = [[10, 760], [10, 760], [10, 760], [10, 760], [10, 760], [170, 320]], TIE = 0, ROOM = 1, BRASS = 2, HAIR = 3, SKIN = 4, FISH = 5;
  const wet = { k: WASH.map(() => 0), t: -1, at: null, on: -1 };
  function seep(g, t, s) {
    const f = s.flood || 0; if (t !== wet.t) {
      const dt = t - wet.t, jump = dt < 0 || dt > 0.3; wet.t = t; wet.on = -1;
      for (let i = 0; i < WASH.length; i++) { const k = wet.k[i]; if (f < WASH[i]) wet.k[i] = 0; else if (jump) wet.k[i] = 1; else if (i === FISH || !L.loud.dirty) wet.k[i] = Math.min(1, k + dt / 0.34); if (wet.k[i] > 0 && wet.k[i] < 1) wet.on = i; }        // nobody begins before the room is painted
    }
    if (wet.on >= 0) wet.at = g.getTransform();
  }
  function front(g, i, pad) {
    const [a, b] = REACH[i], k = wet.k[i], q0 = lerp(a, b, k * (1.3 - 0.3 * k)) + pad, n = 30; g.beginPath();
    for (let j = 0; j < n * 2; j++) { const q = j / (n * 2) * TAU, z = j % 2 ? 0.9 + 0.05 * F.hash(j * 7 + i) : 1 + 0.13 * F.hash(j * 13 + i * 5); g.lineTo(Math.cos(q) * q0 * z, -196 + Math.sin(q) * q0 * z * 0.9); } g.closePath();
  }
  /* paint(colour) in the old one, in the new one, or half way from one to the other */
  function wash(g, i, old, now, paint) {
    const k = wet.k[i]; if (k <= 0 || k >= 1 || !wet.at) return paint(k >= 1 ? now : old);
    const m = g.getTransform(); paint(old); for (const [pad, c] of [[7, null], [0, now]]) { g.save(); g.setTransform(wet.at); front(g, i, pad); if (c) g.clip(); else { g.lineWidth = 8; g.strokeStyle = INK; } g.setTransform(m); if (c) paint(c); g.restore(); }
  }
  const tint = (i, old, now) => (wet.k[i] >= 0.5 ? now : old);         // for things too small to watch
  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  /* nothing in him sets off or arrives together: first the eyes, then the face, then the head, then the hand, and what hangs on him comes last. [when it sets off, how long it takes, how far it winds back, 1 if it goes there evenly] in parts of the
     time the mood takes. A new mood starts from whatever was on screen, sideways and up at different speeds, so that a hand moves in an arc */
  const PART = { open: [0, 0.4, 0], lead: [0, 0.4, 0], iris: [0, 0.4, 0], sq: [0, 0.45, 0], slant: [0, 0.5, 0], wince: [0, 0.2, 0], cross: [0, 0.6, 0], brow: [0.06, 0.6, 0.1], mouth: [0.12, 0.7, 0.05], gloom: [0.1, 0.9, 0], hand: [0.2, 1.1, 0.07], elbow: [0.14, 1, 0.05], wrist: [0.26, 1.1, 0.1], fingers: [0.36, 1.05, 0], flip: [0.1, 0.68, 0, 1], held: [0.1, 0.68, 0, 1], pen: [0.1, 0.68, 0, 1], from: [0.14, 0.9, 0], tilt: [0.3, 1.4, 0], knot: [0.4, 1.3, 0], tank: [0.4, 1.1, 0], wig: [0.3, 1.1, 0], over: [0, 0.01, 0], stamp: [0, 0.01, 0] }, HEADWAY = [0.16, 1, 0.07];
  const settle = (u, back) => (u <= 0 ? 0 : u >= 1 ? 1 : back && u < 0.24 ? -back * Math.sin(Math.PI * u / 0.24) : outBack(back ? (u - 0.24) / 0.76 : u));
  function strict(poses, speed) {
    let now = null, from = null, mood = null, was = 0; const goal = (m, s, t) => { const p = poses[m]; return p === undefined || m === 'idle' ? poses.idle : F.mix(poses.idle, typeof p === 'function' ? p(s.moodT, t, s) : p, 1); };
    return function pose(s, t) {
      const m = poses[s.mood] ? s.mood : 'idle', mt = s.moodT; if (m !== mood || mt < was) { from = now; mood = m; } was = mt;
      const d = speed[m] || 0.36, to = goal(m, s, t); if (!from || mt >= d * 1.7) return (now = to);
      const out = {}, quick = d < 0.2; for (const k in to) {
        const [wait, len, back, even] = PART[k] || HEADWAY, u = quick ? clamp(mt / d) : (mt / d - wait) / len, a = from[k] === undefined ? to[k] : from[k]; if (!quick && u >= 1) { out[k] = to[k]; continue; }
        const e = quick ? u : even ? smooth(0, 1, u) : settle(u, back); out[k] = !quick && (k === 'hand' || k === 'elbow') ? [lerp(a[0], to[k][0], settle(u * 1.16, back)), lerp(a[1], to[k][1], e)] : F.mix(a, to[k], e);
      }
      return (now = out);
    };
  }
  /* a follower on a spring: it knows where it should be, and is not there yet */
  function late(pull, quiet) { let x = null, v = 0, last = 0; return (t, to) => { let dt = t - last; last = t; if (x === null || dt < 0 || dt > 0.3) { x = to; v = 0; } else for (; dt > 1e-6; dt -= 0.008) { const h = Math.min(dt, 0.008); v += ((to - x) * pull * pull - 2 * quiet * pull * v) * h; x += v * h; } return x; }; }
  /* hit again before the last one is over: they stay in the grimace, instead of coming to it once more from whatever they were doing before */
  const steady = (poses, speed) => { const pose = strict(poses, speed), first = speed.hurt; let m = null, u = 0; return (s, t) => { if (s.mood !== m) speed.hurt = first; else if (m === 'hurt' && s.moodT < u) speed.hurt = -1; m = s.mood; u = s.moodT; return pose(s, t); }; };

  let H = null, R = null, P = null, T = null, L = null;      // head, room, Payne, tower, layers

  /* ================================================================ HEAD
     0,0 is between the eyes, chin at 150, hair to -126. lens(y): the office sees him from above, the street from below. */
  const EYE = [[-41, 0, 1], [40, 1, -1]];
  const ALIVE = { ...DUSK, ink: INK, iris: INK, throat: INK }, WARM = { fill: C.pale, ink: INK, hi: C.pale };        // both of him in color, but still sitting in a room where black is INK
  const HAIRED = { ...DAY, shine: C.deep }, FILED = { ...DUSK, iris: C.hot };
  function buildHead() {
    seed(160100); H = {};
    H.face = form('-66,-84! -78,-44 -77,0 -80,40 -83,82 -75,117 -49,142 -18,150! -4,143 8,143! 24,150! 54,142 79,117 87,82 83,40 80,0 80,-44 69,-84! 40,-104 -40,-104', { w: [1.6, 4.6], shade: 0.5, step: 6 });
    H.ear = form('0,-26! -14,-30 -25,-14 -24,10 -14,32 0,36!', { w: [1.4, 4], shade: 0.6 }); H.earIn = brush('-6,-18,1 -17,-12,4.6 -16,8,4.2 -8,19,1');
    H.hair = blot('-82,30! -92,-10 -95,-56 -92,-96 -80,-115! -24,-119! -14,-125! 30,-126 82,-120! 94,-96 97,-58 94,-10 84,30! 78,6 79,-34! 74,-58 52,-71 14,-74 -22,-90! -32,-74 -54,-65 -73,-56! -78,-30 -77,6!', { rough: 0.8, step: 6 });
    H.shine = merge(all(['-2,-103,.8 36,-109,6 76,-84,.8', '-34,-107,.8 -64,-100,4.4 -84,-70,.8'], brush), bristles('-8,-112,4 40,-118,13 86,-88,5', { n: 7, w: 2.2 }), bristles('0,-92,4 40,-97,9 78,-70,4', { n: 5, w: 1.7 }), bristles('-26,-113,4 -66,-110,11 -90,-72,5', { n: 6, w: 2 }), bristles('-40,-92,3 -66,-84,8 -84,-46,3', { n: 4, w: 1.5 }));      // it is not hair, it is a helmet. One gleam on each half, and somebody has combed it
    H.part = brush('-17,-122,2 -21,-106,4 -22,-89,1.6');
    H.stray = brush('2,-80,2 22,-77,4.4 32,-65,4.6 27,-53,3.8 16,-55,1');
    // nobody in this building has ever mentioned it
    H.bald = form('-79,-20! -86,-70 -70,-112 -36,-134 4,-139 44,-132 74,-108 86,-68 80,-20!', { w: [1.6, 4.6], shade: 0.5, step: 6 }); H.baldSh = blot('60,-150! 58,-112 74,-84 67,-40 66,-10! 120,-10! 120,-150!', { rough: 0.8 }); H.fuzz = all(['-80,-30,3 -92,-36,3.2 -98,-29,.8', '-4,-138,3 -8,-155,3.2 3,-163,.8', '6,-138,3 13,-151,3.2 23,-152,.8'], brush);
    // the ink half. light is what is left
    seed(160122); H.dark = blot('110,-110! 44,-110! 52,-62! 68,-38! 72,10! 52,28! 68,46! 50,64! 66,94! 40,126! 32,160! 120,160!', { step: 6 });
    H.comb = merge(feather('46,-106 53,-62 67,-38 72,10 53,27 67,46 51,63 65,93 41,126 34,148', { n: 46, len: [5, 19], w: 5.4, dir: Math.PI + 0.22, flat: 1 }), feather('-66,-58 -32,-77 -14,-88 14,-77 52,-73', { n: 20, len: [3, 11], w: 4.4, dir: Math.PI / 2 + 0.1, flat: 1 }), hatch('-79,44! -66,56! -62,84! -70,104! -80,92!', { a: -0.72, s: 6, w: 2.1, fray: 7 }));        // where the light gives up, it does so stroke by stroke
    H.nose = blot('5,-16! 10,4 17,28 27,50 23,62 8,66! 13,56 8,34 5,10!', { rough: 0.5 });
    H.wing = brush('-14,44,.8 -23,52,3.8 -21,63,4 -12,66,1'); H.nostril = brush('-16,64,1 -9,58,6.4 -2,64,1.4');
    H.cheek = brush('-82,38,.8 -69,57,6 -69,84,.8');      // one hollow
    H.chin = merge(brush('-20,121,.8 2,117,4 24,122,.8'), brush('2,129,.8 4,138,4 2,147,2'));
    H.gloom = blot('-120,-140! 120,-140! 118,16! 92,34 80,18! 66,34 48,16! 30,30 12,20! -8,32 -26,16! -46,34 -60,18! -78,32 -92,16! -118,20!', { rough: 1 });
    // the planes only the street can see, in the cool gray
    H.cool = all(['40,-110! 46,-62! 58,-36 60,10! 38,28! 54,48! 36,66! 48,92 28,122 20,150! 120,150! 120,-110!', '-73,46! -58,60 -50,82 -53,104! -61,92 -67,72!', '-26,66! 0,70 28,66! 20,78 -16,78!', '-70,130! -30,126 0,133 44,124! 34,160! -40,160!', '-34,108! 0,113 34,107! 20,118 -20,118!'], blot);
  }
  /* an eye that has heard this excuse before: a heavy lid does the talking. outer corner on the left, flip -1 for the other.
     e: x y s flip, open 0..1.3 (below a quarter it is down to a line), sq lower lid, ang + angry - sorry, iris size, look, wince, lid lifts the crease */
  function lid(g, e, K, glow) {
    const ink = K.ink, Wd = 33, f = e.flip;
    g.save(); g.translate(e.x, e.y); g.scale(e.s * f, e.s);
    if (e.wince > 0.5) {
      line(g, [[-Wd * 1.05, -7, 1], [-Wd * 0.2, 1, 7], [Wd * 0.86, 4, 9, 1], [Wd * 0.1, 9, 6], [-Wd * 0.9, 17, 1]], ink); line(g, [[-Wd * 0.6, 25, 0.8], [0, 24, 3.4], [Wd * 0.6, 16, 0.8]], ink);
      g.restore(); return;
    }
    const op = clamp(e.open, 0, 1.35), sq = clamp(e.sq || 0), a = e.ang || 0, top = lerp(11, -15, op), bot = 11 + 5 * Math.min(1, op) - sq * 9, crease = Math.min(-17, top - 9) - Math.max(0, op - 0.8) * 8;
    const O = [-Wd, 7 - a * 3], N = [Wd * 0.94, 7 + a * 3], u = [-Wd * 0.6, top - a * 5], v = [Wd * 0.42, top + a * 9];
    const upper = (dy) => { g.bezierCurveTo(u[0], u[1] + dy, v[0], v[1] + dy, N[0], N[1]); };
    const fold = [[O[0] - 3, O[1] - 10, 0.8], [-Wd * 0.6, crease - 1 - a * 4, 3.2], [Wd * 0.2, crease - 2 + a * 5, 3.4], [Wd * 0.8, crease + 8 + a * 8, 0.8]];
    if (K.deep || glow) { g.beginPath(); g.moveTo(O[0], O[1]); sample(fold.map(([x, y]) => ({ x, y, w: 0 })), false, 4).forEach((q) => g.lineTo(q[0], q[1])); g.lineTo(N[0], N[1]); g.closePath(); g.fillStyle = K.deep || ink; g.fill(); }
    if (op > 0.25) {
      g.beginPath(); g.moveTo(O[0], O[1]); upper(0); g.bezierCurveTo(Wd * 0.5, bot + 2, -Wd * 0.55, bot + 3, O[0], O[1]); g.closePath(); g.fillStyle = glow || K.pale; g.fill();
      g.save(); g.clip();
      const r = 11.5 * e.iris, x = e.look.x * 15 * f, y = clamp(e.look.y, -0.8, 1) * 7 + (top + bot) * 0.5 - 1;
      if (K.iris !== ink && r > 3) { dot(g, x, y, r + 2, r + 2, ink); dot(g, x, y, r, r, K.iris); dot(g, x, y, r * 0.52, r * 0.52, ink); } else dot(g, x, y, r, r, ink);
      if (r > 4 && op > 0.42) dot(g, x - r * 0.34 * f, y - r * 0.32, r * 0.28, r * 0.3, K.pale);        // under a lid like that nothing gleams
      g.beginPath(); g.moveTo(O[0], O[1] - 30); g.lineTo(O[0], O[1]); upper(4.5); g.lineTo(N[0], N[1] - 40); g.closePath(); g.fillStyle = ink; g.fill();
      g.restore();
    }
    const q = (k) => { const z = 1 - k, A = z * z * z, B = 3 * z * z * k, D = 3 * z * k * k, E = k * k * k; return [A * O[0] + B * u[0] + D * v[0] + E * N[0], A * O[1] + B * u[1] + D * v[1] + E * N[1]]; }, q1 = q(0.22), q2 = q(0.5), q3 = q(0.8);
    line(g, [[O[0] - 9, O[1] + 5, 0.6], [O[0], O[1] - 1, 4.4], [q1[0], q1[1], 7], [q2[0], q2[1], 7.4], [q3[0], q3[1], 6], [N[0] + 3, N[1] + 3, 1.4]], ink);
    line(g, fold, ink);
    if (op > 0.25) line(g, [[-Wd * 0.86, Math.max(bot - 3, O[1]), 0.8], [0, bot + 1.5, 3], [Wd * 0.86, Math.max(bot - 4, N[1]), 0.8]], ink);
    line(g, [[-Wd * 0.76, bot + 9, 0.8], [-Wd * 0.1, bot + 15.5, 4], [Wd * 0.66, bot + 7, 0.8]], ink); line(g, [[-Wd * 0.46, bot + 20, 0.8], [0, bot + 24, 3.4], [Wd * 0.42, bot + 18, 0.8]], ink);       // the bag has a bag
    g.restore();
  }
  /* a straight, sorry eyebrow. up lifts it, ang + is angry and - is disappointed. end: how far out it goes, less than 1 where there is no hair for it to run into */
  function slab(g, x, y, b, f, s, color) {
    const q = (px, wd, dy = 0) => { const k = (px + 36) / 70; return [x + px * s * f, y - b.up * s + (k - 0.45) * b.ang * 30 * s + dy, wd * s]; };
    const e = b.end || 1; line(g, [q(-42 * e, 1.4, 7 * e), q(-28 * e, 8, 0), q(-8 * e, 12.5, -3), q(14, 13, -1), [...q(27, 9.5, 2), 1]], color);
  }
  /* the smile. shut, it is one long patient line; open, it is a corridor of small identical teeth */
  function smile(g, m, K, o = {}) {
    const wd = m.w, ink = K.ink;
    if (m.open < 3) {
      const k = 1 - m.open / 3, mid = m.top + (m.skew || 0) * 3;
      line(g, [[-wd - 4, m.l - 5, 0.8], [-wd, m.l, 5], [-wd * 0.5, lerp(m.l, mid, 0.75), 4.4], [wd * 0.05, mid, 5.4], [wd * 0.52, lerp(m.r, mid, 0.75), 4.4], [wd, m.r, 5.4], [wd + 4, m.r - 5, 0.8]], ink);
    } else {
      F.mouth(g, m, { ink, teeth: K.tooth, tongue: K.tongue, throat: K.throat }); corridor(g, m, ink);
    }
    // two folds from the nose to its corners. they have been there longer than the building
    const far = Math.min(wd + 14, 64), low = lerp(5, -7, smooth(48, 56, wd)); line(g, [[-26, -39, 0.8], [lerp(-26, -far, 0.66), lerp(-39, m.l, 0.5), 4], [-far, m.l + low, 0.8]], ink); line(g, [[28, -37, 0.8], [lerp(28, far, 0.66), lerp(-37, m.r, 0.5), 4], [far, m.r + low, 0.8]], ink);
  }
  /* the walls between his teeth: eight above, all the same, and when he clenches them the same eight below. The lips are the ones of F.mouth */
  function corridor(g, m, ink) {
    const W = m.w, sk = (m.skew || 0) * W * 0.6, top = m.top || 0, cy = 2 * top - (m.l + m.r) / 2, low = (top + m.open - (m.l + m.r) * 0.125) / 0.75, grit = clamp(m.grit || 0), h = lerp(m.tooth === undefined ? 10 : m.tooth, m.open + 9, grit) + 1; if (h < 5) return;
    g.save(); g.beginPath(); g.moveTo(-W, m.l); g.quadraticCurveTo(sk, cy, W, m.r); g.bezierCurveTo(W * 0.95, lerp(m.r, low, 0.98), -W * 0.95, lerp(m.l, low, 0.98), -W, m.l); g.closePath(); g.clip();
    const lip = (k) => { const v = 1 - k; return [v * v * -W + 2 * v * k * sk + k * k * W, v * v * m.l + 2 * v * k * cy + k * k * m.r]; };
    g.fillStyle = ink; for (let i = 1; i < 8; i++) { const [x, y] = lip(i / 8); g.fillRect(x - 1.4, y - 4, 2.8, h + 4); }
    if (grit > 0.6) line(g, [[-W, m.l + 2, 3], [0, top + m.open * 0.5, 3], [W, m.r + 2, 3]], ink);
    g.restore();
  }
  /* the parts of his head that only move with his jaw */
  function bare(g, K, wide, bend, gloom) {
    for (const s of [-1, 1]) at(g, s * 80 * wide(6), 6, 0, -s, () => { H.ear.draw(g, K.skin, K.ink); H.earIn.fill(g, K.ink); }, 1);
    H.face.draw(g, K.skin, K.ink, bend);
    H.face.within(g, () => { if (K.deep) H.cool.fill(g, K.deep, bend); H.dark.fill(g, K.ink, bend); H.comb.fill(g, K.ink, bend); H.cheek.fill(g, K.ink, bend); H.chin.fill(g, K.ink, bend); if (gloom > 0.02) at(g, 0, (gloom - 1) * 90, 0, 1, () => H.gloom.fill(g, K.ink)); }, bend);
  }
  const nosed = (g, K, bend) => { H.nose.fill(g, K.ink, bend); H.wing.fill(g, K.ink, bend); H.nostril.fill(g, K.ink, bend); }, parted = (g, K, bend) => { H.hair.fill(g, K.ink, bend); H.shine.fill(g, K.shine, bend); H.part.fill(g, K.skin, bend); };
  /* p.wig [x, y, turn] where his hair is, compared with where it should be
     o: lens (how much wider each unit lower down), see {x,y}, shut 0..1, glow color, lit 0..1, sproing 0..1 (the stray hair), talk */
  function head(g, t, p, K, o) {
    const m = { ...p.mouth }; m.open += o.talk || 0;
    const drop = Math.max(0, m.open - 8) * 0.86, k = o.lens, bend = (x, y, q) => { const j = smooth(48, 128, y); q[0] = x * (1 + k * y) * (1 - drop * 0.0012 * j); q[1] = y + drop * j; }, wide = (y) => 1 + k * y;
    const dry = drop < 0.05 ? T.prints.find((q) => q.K === K && q.lens === k) : null;       // his mouth is shut: then the head round it is a picture
    if (dry && p.gloom <= 0.02) dry.face.draw(g); else bare(g, K, wide, bend, p.gloom);
    const w = p.wig, off = w && Math.abs(w[0]) + Math.abs(w[1]) > 3; if (off) { g.save(); g.beginPath(); g.rect(-130, -230, 260, 204); g.clip(); H.bald.draw(g, K.skin, K.ink, bend); H.bald.within(g, () => H.baldSh.fill(g, K.ink, bend), bend); g.restore(); g.fillStyle = K.skin; g.fillRect(-76, -30, 142, 8); g.fillStyle = K.ink; g.fillRect(67, -30, 12, 8); }        // down to the temples, there it is his face again
    EYE.forEach(([x, y, f], i) => lid(g, { x: x * wide(y), y, flip: f, s: p.eye || 1, open: p.open[i] * (1 - o.shut), sq: p.sq[i], ang: p.slant[i], iris: p.iris, look: p.cross > 0.01 ? { x: lerp(o.see.x, f * 1.02, p.cross), y: lerp(o.see.y, 0.8, p.cross) } : o.see, wince: p.wince[i] }, K, o.glow));
    const dark = p.gloom > 0.5;
    EYE.forEach(([x, y, f], i) => slab(g, x * wide(-34), y - 29, { up: p.brow[i][0], ang: p.brow[i][1], end: off && i ? 0.5 : 1 }, f, 1, dark ? K.skin : K.ink));
    if (dry) dry.nose.draw(g); else nosed(g, K, bend);
    if (!o.mouthless) at(g, 1, 97, 0, 1, () => smile(g, m, K, o.teeth));
    if (off) H.fuzz.fill(g, K.ink, bend);
    g.save(); if (w && (off || w[2])) { g.translate(w[0], w[1] - 60); g.rotate(w[2]); g.translate(0, 60); if (off) { g.beginPath(); for (const q of [[-300, -400], [300, -400], [300, -60], [100, -36], [60, -26], [60, 100], [-300, 100]]) g.lineTo(q[0], q[1]); g.clip(); } if (off && w[1] < -12) { g.fillStyle = K.ink; g.beginPath(); g.moveTo(-86, -98); g.lineTo(-82, -10); g.bezierCurveTo(-66, -38, -32, -47, 0, -47); g.bezierCurveTo(32, -47, 66, -38, 82, -10); g.lineTo(88, -98); g.closePath(); g.fill(); } }
    if (dry) dry.hair.draw(g); else parted(g, K, bend); g.restore();
    const z = smooth(0.35, 0.85, o.sproing || 0); if (!off) { g.save(); g.translate(lerp(2, 16, z), lerp(-80, -116, z)); g.rotate(-z * 2.7 + Math.sin(t * 22) * 0.16 * z + Math.sin(t * 1.1) * 0.04); g.scale(1 + 0.3 * z, 1 + 0.3 * z); g.translate(-2, 80); H.stray.fill(g, K.ink); g.restore(); }
    sweat(g, t, p, K);
    if (BT.Doodles && !o.mouthless) BT.Doodles.draw(g, t, { eyes: [[EYE[0][0], 2, 28], [EYE[1][0], 3, 28]], mouth: [1, 95 + m.top, Math.max(28, m.w * 0.86)], chin: [2, 148 + drop], brow: [0, -58, 58], top: o.top || [0, -112, 72, 58] });
  }

  /* ================================================================ OFFICE
     One room, and it is the same one for both of him: seen from the small chair of whoever has been sent there, at night. Left a window to the corridor with its blinds down, and the light of the whole room comes through them: it lies in bars across
     everything that stands on the right. There it is all filing cabinets, up to a ceiling nobody has ever seen. Behind him the clock, like a moon. Every principal this school has ever had hangs there, and it has only ever been one.
     Everything that stands about is painted twice by the same hand (furniture): the way it looks in the dark, where one finds it later, and the way it looks where a bar of light lies on it.
     DEAD is ink on paper, WARM what comes when it is all over, COLD his first round, SHUT the second (the blinds are down, and the only light is in the drawers), RUIN the third */
  const TONES = {
    DEAD: { ink: INK, front: '#231d19', gap: INK, edge: '#4f463d', label: '#6a6055', word: INK, glass: PAPER, wall: null, moon: PAPER, seas: '#cabfa9', on: { front: '#a89c87', gap: INK, edge: '#6a6055', label: PAPER, word: INK } },
    WARM: { ink: INK, front: '#26302c', gap: INK, edge: C.deep, label: C.deep, word: INK, glass: C.accent, wall: C.hot, moon: C.accent, seas: '#c99f5f', on: { front: C.accent, gap: INK, edge: INK, label: C.pale, word: INK } },
    COLD: { ink: C.ink, front: '#18201e', gap: C.ink, edge: '#35423e', label: '#3d4b46', word: C.ink, glass: '#aebdb4', wall: null, moon: '#c6d0c7', seas: '#9fb0a6', on: { front: C.deep, gap: C.ink, edge: '#9fb0a6', label: C.pale, word: C.ink } },
    SHUT: { ink: C.ink, front: '#131918', gap: C.ink, edge: '#2a3431', label: '#2f3a36', word: C.ink, glass: null, wall: null },
    RUIN: { ink: C.ink, front: '#150b0a', gap: C.ink, edge: '#5a150f', label: '#7a1a13', word: C.ink, glass: null, wall: null },
  };
  const SHELF = ['GUM', 'EXCUSES', 'FROGS', 'LATE', 'LATER', 'YOU', 'FUN', 'YOU TOO'];
  /* how much of the room there is to the left and the right on this glass. What stands at the walls comes in when there is less: the window and the first cabinet are always there */
  const walls = (v) => clamp(v.r, 220, 390), inn = (v) => 385 - walls(v);
  /* a row of drawers with nothing above it. c: [foot left, foot right, head left, head right, the height it goes up to, which words it begins with]. It gets smaller towards the top, and everything in this room leans to the same point behind his head */
  const FOOT = 30, drawersOf = (c) => { const q = [], top = c[4]; for (let y = FOOT, h = c[6] || 92; y > top; y -= h, h = Math.max(20, h * 0.845)) q.push([y - h, y]); return q; };
  const across = (c) => (u, y) => { const k = (FOOT - y) / (FOOT - c[4]); return lerp(lerp(c[0], c[2], k), lerp(c[1], c[3], k), u); };
  function stack(g, c, T) {
    const X = across(c), cell = (u0, u1, y0, y1, col) => quad(g, col, X(u0, y0), y0, X(u1, y0), y0, X(u1, y1), y1, X(u0, y1), y1), d = c[0] + c[1] > 0 ? 1 : -1; cell(-0.03, 1.03, c[4], FOOT + 4, T.gap);
    drawersOf(c).forEach(([a, b], i) => {
      const h = b - a, m = h * 0.07, Y = (k) => a + h * k; cell(0.03, 0.97, a + m, b - m * 0.4, T.front); cell(0.03, 0.97, a + m, a + m + h * 0.035, T.edge); if (d > 0) cell(0.03, 0.055, a + m, b - m * 0.4, T.edge); else cell(0.945, 0.97, a + m, b - m * 0.4, T.edge);
      cell(0.27, 0.73, Y(0.2), Y(0.52), T.gap); cell(0.295, 0.705, Y(0.235), Y(0.485), T.label); if (h > 22) say(g, SHELF[(c[5] + i) % SHELF.length], (X(0.5, Y(0.36)) + X(0.5, Y(0.37))) / 2, Y(0.368), h * (SHELF[(c[5] + i) % SHELF.length].length > 5 ? 0.17 : 0.24), T.word);
      cell(0.34, 0.66, Y(0.64), Y(0.8), T.gap); cell(0.36, 0.64, Y(0.64), Y(0.69), T.edge); dot(g, X(0.86, Y(0.3)), Y(0.3), h * 0.035, h * 0.035, T.gap);
    });
  }
  /* every principal this school has ever had */
  function portrait(g, x, y, w, h, year, turn, T, look) {
    at(g, x, y, turn, 1, () => {
      quad(g, T.gap, -w - 5, -h - 5, w + 5, -h - 5, w + 5, h + 5, -w - 5, h + 5); quad(g, T.edge, -w, -h, w, -h, w, h, -w, h); quad(g, T.gap, -w + 4, -h + 4, w - 4, -h + 4, w - 4, h - 4, -w + 4, h - 4); quad(g, T.front, -w + 7, -h + 7, w - 7, -h + 7, w - 7, h - 21, -w + 7, h - 21);
      g.save(); g.beginPath(); g.rect(-w + 7, -h + 7, w * 2 - 14, h * 2 - 28); g.clip(); const P2 = T.label, I = T.gap;
      quad(g, I, -60, h, -46, 15, -18, 6, 18, 6, 46, 15, 60, h); quad(g, P2, -8, 6, 8, 6, 2, h, -2, h);
      at(g, 0, -12, 0, 0.27, () => { H.hair.fill(g, I); H.face.draw(g, P2, I); H.face.within(g, () => H.dark.fill(g, I)); H.hair.fill(g, I); H.nose.fill(g, I); }); g.fillStyle = I;
      for (const s of [-1, 1]) { line(g, [[s * 11 - 8, -20, 1], [s * 11 + 8, -20, 3.4]], I); if (look) { dot(g, s * 11, -11, 5, 4, I); dot(g, s * 11, -11, 2.4, 2.4, look); } else { line(g, [[s * 11 - 7, -12, 1], [s * 11, -14, 3.4], [s * 11 + 7, -11, 1]], I); dot(g, s * 11, -10, 2.4, 2.4, I); } }
      line(g, [[-15, 8, 1], [-11, 11, 2.6], [0, 13, 2.4], [11, 11, 2.6], [15, 8, 1]], I); g.restore(); say(g, year, 0, h - 12, 15, T.label);
    });
  }
  /* what hangs and stands there, in one tone or the other. The further away from him, the later one sees it */
  const ROWS = (v) => { const d = inn(v); return [[232 - d * 0.3, 318 - d * 0.3, 214 - d * 0.3, 272 - d * 0.3, -520, 0], [326 - d * 0.3, 424 - d * 0.3, 278 - d * 0.3, 342 - d * 0.3, -520, 5], [432 - d * 0.3, 540 - d * 0.3, 348 - d * 0.3, 420 - d * 0.3, -520, 2]]; };
  function furniture(g, v, T, look) {
    ROWS(v).forEach((c) => stack(g, c, T)); const d = inn(v), near = d > 110 ? 1 : 0; 
    portrait(g, near ? 186 : 176, near ? -326 : -300, 29, 39, '1931', 0.03, T, look);
    if (d < 60) { portrait(g, -214 + d * 0.3, -288, 29, 39, '1894', -0.04, T, look); }
  }
  /* The window. Its lines run to the point behind his head, and the light between the slats is the brightest thing in the room after his face. One slat has been bent by somebody who wanted to look out */
  const SLATS = 15, pane = (v) => { const d = inn(v), x1 = -262 + Math.min(100, d * 0.72), top = (x) => -372 + (x - x1) * 0.42, bot = (x) => -84 - (x - x1) * 0.3; return { x1, x0: -470, Y: (x, k) => lerp(top(x), bot(x), k) }; };
  function blindfold(g, v, T, shut) {
    const W = pane(v), { x0, x1, Y } = W, mid = lerp(x0, x1, 0.44); quad(g, T.ink, x0, Y(x0, -0.08), x1 + 14, Y(x1, -0.06), x1 + 14, Y(x1, 1.07), x0, Y(x0, 1.09));
    for (let i = 0; i < SLATS; i++) {
      const k = (i + 0.5) / SLATS, h = shut ? 0.1 : i === 6 ? 0.66 : 0.46 + 0.06 * Math.sin(i * 2.1), a = k - h / SLATS / 2, b = k + h / SLATS / 2, bend = i === 6 ? 7 : 0, xs = [x0, lerp(x0, x1, 0.3), lerp(x0, x1, 0.62), x1]; if (shut && i % 3) continue;
      blot(xs.map((x, j) => `${x},${(Y(x, a) - (j === 2 ? bend : 0)).toFixed(1)}${j % 3 ? '' : '!'}`).concat(xs.slice().reverse().map((x, j) => `${x},${(Y(x, b) + (j === 1 ? bend : 0)).toFixed(1)}${j % 3 ? '' : '!'}`)).join(' '), { rough: 0.9, step: 9 }).fill(g, shut || T.glass);
    }
    brush(`${mid},${Y(mid, -0.04)},9 ${mid + 1},${Y(mid, 1.04)},10`, { rough: 0.6 }).fill(g, T.ink); for (const k of [0.2, 0.82]) { const x = lerp(x0, x1, k); brush(`${x},${Y(x, 0)},2.6 ${x},${Y(x, 1)},2.6`, { rough: 0.5 }).fill(g, T.ink); }
    // its frame, and the cord that nobody but him may pull
    for (const [k, w] of [[-0.05, 5], [1.05, 7]]) brush(`${x0},${Y(x0, k)},${w + 2} ${x1 + 10},${Y(x1, k)},${w}`, { rough: 0.8 }).fill(g, T.edge); brush(`${x1 + 9},${Y(x1, -0.05)},5 ${x1 + 9},${Y(x1, 1.05)},5`, { rough: 0.6 }).fill(g, T.edge);
    const x = lerp(x0, x1, 0.9); line(g, [[x, Y(x, 0), 3], [x + 2, Y(x, 0.7), 3]], T.ink); dot(g, x + 2, Y(x, 0.72), 5, 8, T.ink); 
  }
  /* where the light falls: bars that come down from the left, and the shadow of the middle of the window between them */
  function thrown(v) {
    const d = inn(v) * 0.3, q = []; for (let i = 0; i < 6; i++) for (const [a, b] of [[146, 286], [302, 470]]) { const y = -392 + i * 64, Y = (x) => y + (x - 146) * 0.21, h = 27 + 5 * Math.sin(i * 1.7); q.push(blot(`${a - d},${Y(a).toFixed(1)}! ${b - d},${Y(b).toFixed(1)}! ${b - d + 4},${(Y(b) + h + 2).toFixed(1)}! ${a - d + 4},${(Y(a) + h).toFixed(1)}!`, { rough: 1.3, step: 7 })); } return merge(...q);
  }
  /* The desk. It is far too long, and one only knows it when the page is out of the way: he sits at one end and you at the other, and everybody who has waited here has left something on it */
  /* box: a clip on whole pixels. One with a soft edge costs as much as everything that is drawn in it */
  const EDGE0 = -15, box = (g, x0, y0, x1, y1) => { const m = g.getTransform(), n = Math.round; g.beginPath(); if (m.b || m.c) g.rect(x0, y0, x1 - x0, y1 - y0); else { const l = n(m.a * x0 + m.e), t = n(m.d * y0 + m.f); g.setTransform(1, 0, 0, 1, 0, 0); g.rect(l, t, n(m.a * x1 + m.e) - l, n(m.d * y1 + m.f) - t); g.setTransform(m); } g.clip(); }, behind = (g) => box(g, -1200, -1600, 1200, EDGE0), wing = (y) => 372 + (y - EDGE0) * 0.55;
  const DESKS = { DEAD: ['#1b1613', '#3a332d', PAPER, '#4f463d'], WARM: ['#3a1410', '#5c1f18', C.accent, C.accent], COLD: ['#131917', '#26302c', '#9fb0a6', C.deep], SHUT: ['#0f1413', '#1c2422', '#3d4b46', '#2f3a36'], RUIN: ['#120908', '#2a0c0a', C.hot, '#4a120e'] };
  function desk(g, v, name) {
    seed(161400); const [top, line1, rim, mark] = DESKS[name], T = TONES[name], b = Math.max(v.b, 130) + 40, far = 2200; g.fillStyle = T.ink; g.fillRect(-far, EDGE0 - 3, far * 2, b - EDGE0 + 10);
    const P = (u, y) => u * wing(y); quad(g, top, P(-1, EDGE0), EDGE0, P(1, EDGE0), EDGE0, P(1, b), b, P(-1, b), b);
    for (const u of [-0.8, -0.58, -0.33, -0.1, 0.14, 0.4, 0.61, 0.86]) brush(`${P(u, EDGE0)},${EDGE0},1.4 ${P(u, lerp(EDGE0, b, 0.4))},${lerp(EDGE0, b, 0.4)},3.4 ${P(u, b)},${b},6`, { rough: 1.4, step: 9 }).fill(g, T.ink);
    for (const [u, y0, l] of [[-0.66, 30, 90], [0.3, 22, 120], [0.74, 60, 150], [-0.2, 120, 160], [0.52, 260, 190], [-0.44, 330, 210], [0.06, 420, 220], [-0.9, 200, 160]]) if (y0 < b) brush(`${P(u, y0)},${y0},.6 ${P(u, y0 + l * 0.5)},${y0 + l * 0.5},3 ${P(u, y0 + l)},${y0 + l},.6`, { rough: 1.2, step: 9 }).fill(g, line1);
    // the light lies across it in bars as well
    if (T.glass) { const q = []; for (let i = 0; i < 9; i++) { const y = 14 + i * 34 + i * i * 9, h = 11 + i * 4.4; if (y > b) break; q.push(blot(`${P(-1, y)},${y}! ${P(1, y + 46 + i * 10)},${y + 46 + i * 10}! ${P(1, y + 46 + i * 10 + h)},${y + 46 + i * 10 + h}! ${P(-1, y + h)},${y + h}!`, { rough: 1.6, step: 12 })); } const on = merge(...q); g.save(); on.clip(g); g.fillStyle = name === 'DEAD' ? '#2e2722' : name === 'WARM' ? '#571a14' : '#222c29'; g.fillRect(-far, 0, far * 2, b); g.restore(); }
    // scratched into it by whoever sat here before
    const cutIn = (str, x, y, size, turn = 0) => say(g, str, x, y, size, mark, turn, 'Hand'); cutIn('I did nothing', -250, 132, 34, -0.07); cutIn('me too', -214, 166, 28, -0.04); cutIn('help', 236, 108, 30, 0.1); cutIn('he is asleep', 190, 430, 46, 0.05); cutIn('NO', -300, 430, 60, -0.2); cutIn('do not touch the bell', 222, 268, 29, -0.05);
    for (let i = 0; i < 13; i++) { const x = -60 + (i % 5) * 13 + Math.floor(i / 5) * 84, k = i % 5; line(g, k < 4 ? [[x, 286, 1], [x + 2, 302, 4], [x - 1, 322, 1]] : [[x - 66, 318, 1], [x - 30, 304, 4.4], [x + 2, 292, 1]], mark); }
    for (const [a, c, e, f] of [[-96, 560, -90, 700], [-46, 556, -44, 704], [-146, 606, 2, 600], [-148, 656, 6, 650]]) line(g, [[a, c, 2], [(a + e) / 2 + 2, (c + f) / 2, 6], [e, f, 2]], mark); for (const [x, y] of [[-122, 580], [-70, 628], [-20, 678]]) { g.lineWidth = 6; g.strokeStyle = mark; g.beginPath(); g.ellipse(x, y, 15, 16, 0.2, 0.3, TAU); g.stroke(); } for (const [x, y] of [[-70, 578], [-122, 630]]) { line(g, [[x - 14, y - 14, 2], [x + 14, y + 14, 6]], mark); line(g, [[x + 14, y - 14, 2], [x - 14, y + 14, 6]], mark); }
    // the bell. he does not come any sooner for it
    at(g, 318, 226, 0, 1.15, () => { dot(g, 0, 8, 36, 9, T.ink); blot('-28,6! -26,-10 -14,-24 0,-27 14,-24 26,-10 28,6!', { rough: 0.5 }).fill(g, rim); blot('6,6! 10,-10 6,-25 16,-22 27,-9 28,6!', { rough: 0.5 }).fill(g, T.ink); dot(g, 0, -30, 5, 5, rim); });
    brush(`${P(-1, EDGE0)},${EDGE0},3 0,${EDGE0 - 1},5 ${P(1, EDGE0)},${EDGE0},3`, { rough: 1, step: 9 }).fill(g, rim);
  }
  /* and what stands at his end of it. He gave it to himself */
  function plaque(g, c) { quad(g, c[0], -50, -46, 46, -47, 53, 3, -57, 3); quad(g, c[1], -46, -42, 42, -43, 48, -1, -52, -1); quad(g, c[2], -46, -42, 42, -43, 43, -39, -47, -38); say(g, "WORLD'S BEST", -2, -31, 13, c[0], -0.01); say(g, 'BOSS', -2, -13, 24, c[0], -0.01); }
  const HALO = { DEAD: ['#1f1a16', '#2e2722'], COLD: ['#121816', '#1b2422'] };
  const ring = (r, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(' ');
  const MOON = -236;                                                  // where the clock hangs behind Mr. Payne. For the man he becomes it has come closer
  /* name: one of the tones */
  function paintRoom(g, v, name) {
    const T = TONES[name]; seed(161000); g.fillStyle = T.ink; g.fillRect(-2200, -900, 4400, 2900);
    if (T.wall) { blot('-176,-500! 268,-500! 250,-20! -168,-20!', { rough: 1.6 }).fill(g, T.wall); feather('-176,-470 -172,-240 -168,-24', { n: 30, len: [16, 70], w: 15, dir: 0.16, flat: 1 }).fill(g, T.ink); feather('262,-470 256,-240 250,-24', { n: 30, len: [16, 64], w: 15, dir: Math.PI + 0.16, flat: 1 }).fill(g, T.ink); }
    if (HALO[name]) at(g, 0, name === 'DEAD' ? MOON : -250, 0, name === 'DEAD' ? 0.86 : 1, () => { const q = ring(178); feather(q, { n: 64, len: [40, 150], w: 22, flat: 1, flip: 1 }).fill(g, HALO[name][0]); feather(q, { n: 72, len: [14, 62], w: 17, flat: 1, flip: 1 }).fill(g, HALO[name][1]); });
    seed(161100); furniture(g, v, T); const beam = thrown(v); g.save(); beam.clip(g); g.fillStyle = name === 'DEAD' ? '#3a332d' : name === 'WARM' ? '#8a1510' : '#212b28'; g.fillRect(-500, -520, 1000, 540); furniture(g, v, T.on); g.restore();
    seed(161150); at(g, -206 + inn(v) * 0.3, -212, 0.07, 1, () => { quad(g, T.gap, -26, -32, 27, -33, 29, 36, -25, 37); quad(g, T.on.label, -23, -29, 24, -30, 26, 33, -22, 34); for (let i = 0; i < 3; i++) quad(g, T.front, -15, 11 + i * 7, 14 - i * 7, 11 + i * 7, 14 - i * 7, 14 + i * 7, -15, 14 + i * 7); say(g, 'F', 2, -8, 36, name === 'COLD' ? '#8a1812' : name === 'WARM' ? C.hot : INK, -0.12); dot(g, 1, -27, 4, 4, T.gap); });
    seed(161200); blindfold(g, v, T);
    // nobody has ever seen the ceiling
    seed(161300); feather(`-500,${v.t - 16} 0,${v.t - 22} 500,${v.t - 16}`, { n: 90, len: [16, 74], w: 15, dir: Math.PI / 2 + 0.1, flat: 1 }).fill(g, T.ink);
    if (name === 'DEAD' || name === 'WARM') at(g, 0, MOON, 0, 0.86, () => paintClock(g, name === 'DEAD' ? 3 : 4));
    desk(g, v, name);
  }
  /* classmates, seen through the blinds. Each has his or her own trouble */
  const KIDS = [
    '-44,160! -40,70 -20,52 -16,40! -40,46 -58,30 -56,8! -66,-8 -58,-30 -42,-34! -40,-52 -16,-62 0,-54! 18,-64 42,-50 42,-34! 60,-28 66,-6 56,8! 58,32 40,46 16,40! 20,52 40,70 44,160!',
    '-40,160! -36,72 -14,56 -13,44! -32,34 -36,4 -28,-22 -12,-32! -10,-58 14,-66 24,-48 12,-52! 2,-46 10,-32! 28,-22 36,4 32,34 13,44! 14,56 36,72 40,160!',
    '-46,160! -44,120! -58,118 -62,92! -56,84 -62,66! -54,58 -56,36! -38,20 -36,-8 -20,-30 0,-34 20,-30 36,-8 38,20! 56,36 54,58! 62,66 56,84! 62,92 58,118! 44,120! 46,160!',
    '-42,160! -38,72 -14,56 -13,44! -34,30 -36,-2! -62,-8 -58,-28 -16,-48 26,-46 52,-26 48,-8! 36,-2 34,30 13,44! 14,56 38,72 42,160!',
    '-42,160! -38,72 -14,58 -13,46! -34,36 -36,8! -46,-30! -30,-20 -26,-52! -10,-30 2,-60! 12,-30 30,-50! 30,-20 48,-28! 36,8 34,36 13,46! 14,58 38,72 42,160!',
  ];
  function buildRoom() {
    seed(160700); R = { sprites: [], last: -9, hide: 0 }; R.kids = KIDS.map((k) => { const b = blot(k, { rough: 1.6 }), s = F.sprite((g) => b.fill(g, INK), [-70, -72, 72, 164], { still: true }); R.sprites.push(s); return s; });
    for (const [k, n] of [['room', 'DEAD'], ['loud', 'WARM'], ['sky', 'COLD']]) L[k] = Stage.layer((g, v) => paintRoom(g, v, n), 0.5);
  }
  /* they look, they listen, and they are down again. When it gets loud in there they duck at once, and they come back slowly */
  function corridor(g, t, s) {
    const scared = s.mood === 'windup' || s.mood === 'attack' || s.mood === 'roar' || s.morph ? 1 : 0, dt = t - R.last; R.last = t; R.hide = dt >= 0 && dt < 0.4 ? R.hide + (scared - R.hide) * (1 - Math.exp(-dt * (scared ? 16 : 2.5))) : scared;
    const v = Stage.view, W = pane(v), l = Math.max(W.x0, -v.r), wide = W.x1 - l; if (R.hide > 0.95) return; g.save(); box(g, l - 20, -400, W.x1 + 4, W.Y(lerp(l, W.x1, 0.5), 1.02));
    for (const [u, off, T0, z] of wide > 84 ? [[0.24, 0, 8.3, 0.66], [0.78, 4.6, 9.9, 0.54]] : [[0.46, 0, 8.3, 0.56]]) {
      const n = Math.floor((t + off) / T0), k = (t + off) % T0, up = (1 - smooth(0.05, 0.95, R.hide)) * track(k, [[0.3, 0], [0.7, 1, true], [2, 0.86], [2.3, 1], [T0 - 1.3, 1], [T0 - 1, 0]]), x = lerp(l, W.x1, u);
      if (up > 0.01) at(g, x + Math.sin(t * 0.8 + u * 9) * 3, -176 + (1 - up) * 150, Math.sin(t * 0.6 + n) * 0.05, z, () => R.kids[(n * 2 + (u > 0.5 ? 1 : 0)) % 5].draw(g), z);
    }
    g.restore();
  }
  function classroom(g, t, s) {
    seep(g, t, s); if (L.loud.dirty && ((s.flood || 0) > 0.6 || (s.flood !== undefined && !s.morph && s.mood === 'idle' && s.moodT > 1.2 && s.hp < 1))) L.loud.paint();
    const b = wet.k[ROOM]; if (b < 1) lay(g, L.room); if (b > 0) { g.save(); if (b < 1 && wet.at) { front(g, ROOM, 0); g.clip(); } lay(g, L.loud); g.restore(); }
    corridor(g, t, s); at(g, 0, MOON, 0, 0.86, () => clockHands(g, t, s, 3));
  }
  /* ================================================================ PAYNE
     head   x y turn size, hung at 0,-196        eyes  open [l, r], sq lower lids, slant (- is sorry for you), iris, wince
     brow   [up, slant] each                     mouth see BT.Figure.mouth. below 3 it is the smile
     hand   wrist x, y, turn; flip -1 shows its back; fingers, elbow. held 1 the stamp is in it, see 1 its rubber faces you. over 1 in front of the page
     gloom  his own shadow comes down over his eyes        spro the hair stands up        knot [x, y, turn] of the tie
     grip   left hand digs in   drum 0..1 it taps          sag he folds up                fish how worried the fish is, hug it is his shield   lead [x, y, weight] */
  const FIST = { curl: [0.96, 1, 1, 0.98], spread: 0, thumb: 0.2, tuck: 1.1, lean: 0 }, SCOLD = { curl: [0, 0.98, 1, 1], spread: 0, thumb: 0.3, tuck: 1.05, lean: 0 }, SHOCK = { curl: [0.12, 0.05, 0.1, 0.18], spread: 1.15, thumb: -1, tuck: 0.3, lean: 0 };
  const MR = {
    idle: {
      x: 0, y: 0, turn: 0.055, size: 1, eye: 1, open: [0.5, 0.46], sq: [0.15, 0.2], slant: [-0.25, -0.25], iris: 1, wince: [0, 0], brow: [[5, -0.45], [8, -0.5]], gloom: 0, spro: 0,
      mouth: { w: 43, l: -7, r: -9, top: 3, open: 0, skew: 0, tooth: 9, low: 0, grit: 0, tongue: 0, lip: 6 },
      hand: [170, -108], wrist: 0.05, flip: 1, fingers: FIST, elbow: [258, -14], held: 1, see: 1, over: 0, knot: [0, 0, 0], grip: 0, drum: 1, sag: 0, fish: 0, lead: [0, 0, 0], wig: [0, 0, 0], hug: 0, cross: 0, bead: 0,
    },
    /* he has only the one, and they understand each other */
    smug: (mt, t) => ({
      x: 2, y: -4, turn: 0.1, open: [0.3, 0.26], sq: [0.7, 0.75], slant: [-0.1, -0.1], brow: [[12, -0.3], [15, -0.3]], mouth: { w: 50, l: -13, r: -15, top: 5, open: 0 },
      hand: [158 + Math.sin(t * 2.2) * 2, -104], wrist: -0.13 + Math.sin(t * 2.2) * 0.03, elbow: [246, -10],
    }),
    /* "go on." one finger along the cheek. he has all day. it is his day */
    think: (mt, t) => ({
      x: -10, turn: 0.2, open: [0.62, 0.42], sq: [0, 0.15], slant: [-0.3, 0.1], lead: [-0.75, -0.7, 0.85], brow: [[14, -0.5], [2, 0.12]], mouth: { w: 30, l: 1, r: -3, top: 1, open: 0, skew: 0.7 },
      hand: [124, -98], wrist: -0.3 + Math.sin(t * 1.7) * 0.02, fingers: { curl: [Math.max(0, Math.sin(t * 2.4)) * 0.22, 0.86, 0.92, 0.96], spread: 0, thumb: -0.7, tuck: 0.3, lean: -0.05 }, elbow: [244, -10], held: 0, drum: 2.2,
    }),
    /* that was his square */
    rattled: (mt, t) => ({
      y: -10, turn: -0.03, open: [1.25, 1.3], sq: [0, 0], slant: [-0.4, -0.4], iris: 0.36, brow: [[20, -0.5], [24, -0.55]], spro: 1, mouth: { w: 40, l: 2, r: 2, top: 1, open: 13, grit: 1, tooth: 9 },
      hand: [184, -118], wrist: 0.06 + Math.sin(t * 30) * 0.015, fingers: { curl: [0, 0, 0, 0], spread: 1.1, thumb: -1, tuck: 0, lean: 0 }, elbow: [262, -14], held: 0, grip: 1, drum: 0, fish: 1,
    }),
    /* the smile stayed where it was. the hair did not */
    hurt: (mt, t, s) => {
      const b = force(s), up = 1 - smooth(0.5, 1.25, mt), w = mt > 0.3 && !Stage.calm ? Math.sin(t * 38) : 0;
      return {
        x: -10 + w * 1.6, y: 20 + 16 * b, turn: -0.05 - 0.08 * b * up, size: 1.02, eye: 1.05, wince: [0, 0], open: [1.32, 0.34 + 0.2 * Math.max(0, w)], sq: [0, 0.75], slant: [-0.3, 0.5], iris: 0.42 - 0.14 * b, lead: [0.05, -0.95, 1], brow: [[22, -0.6], [-7, 0.5]], mouth: { w: 52 + 8 * b, l: -20 - 5 * b, r: -21 - 5 * b, top: 6, open: 11 + 6 * b, grit: 1, tooth: 9 }, spro: 0,
        wig: [30 * b * up, (-34 - 62 * b) * up - 6 + w * 2, (0.2 + 0.32 * b) * up + 0.05 * w], hand: [192, -146], wrist: 0.2, fingers: SHOCK, elbow: [262, -30], held: 0, knot: [6, 2, 0.24], grip: 1, drum: 0, fish: 1,
      };
    },
    /* women and children and fish first. mostly fish */
    dread: (mt, t) => ({
      x: -6, y: 6, turn: 0.04 + Math.sin(t * 33) * 0.005, open: [1.28, 1.32], sq: [0, 0], slant: [-0.5, -0.5], iris: 0.36, brow: [[20, -0.75], [24, -0.8]], spro: 1, mouth: { w: 25, l: 8, r: 9, top: 0, open: 0 },
      hug: 1, hand: [155, -88], wrist: -1.1, fingers: { curl: [0.3, 0.26, 0.3, 0.36], spread: 0.3, thumb: -0.8, tuck: 0.2, lean: 0 }, elbow: [286, -30], held: 0, grip: 1, drum: 0, fish: 1,
    }),
    /* he was about to say something, with a finger. his hair has gone to see what it was */
    crossed: (mt, t) => {
      const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.6], [0.3, 0.5]]), w = Math.exp(-Math.max(0, mt - 0.08) * 7) * Math.sin(mt * 46) * (Stage.calm ? 0 : 1);
      return {
        x: 28 * j, y: 22 * j - 2, turn: 0.15 * j - 0.02, open: [1.22, 1.16], sq: [0, 0.1], slant: [0.05, 0.3], iris: 0.62, cross: smooth(0.05, 0.16, mt), brow: [[25, -0.55], [-3, 0.6]], mouth: { w: 16, l: 7, r: 9, top: -3, open: 0, skew: 0.5 }, spro: 1, wig: [27 * j, -15 * j, 0.22 * j + 0.06 * w],
        hand: [186, -112 - 10 * w], wrist: -0.06 + 0.05 * w, fingers: SCOLD, elbow: [262, -14], held: 0, grip: 0.7, drum: 0, fish: 1, knot: [9 * j, 3, 0.2 * j + 0.1 * w],
      };
    },
    /* he is not angry. he has a form for angry. this is the form */
    windup: (mt, t) => {
      const j = Stage.calm ? 0 : smooth(0, 0.8, mt);
      return {
        y: 22, turn: 0, size: 1.1, open: [0.7, 0.72], sq: [0.3, 0.3], slant: [0.5, 0.5], iris: 0.5, brow: [[-8, 0.75], [-8, 0.75]], gloom: 1, mouth: { w: 58, l: -20, r: -21, top: 5, open: 17, grit: 1, tooth: 9 },
        hand: [172 + Math.sin(t * 43) * 1.2 * j, -142], wrist: 0.08, elbow: [262, -40], grip: 1, drum: 0, fish: 1,
      };
    },
    attack: (mt) => ({
      x: track(mt, [[0, 0], [0.24, 8], [0.33, 12, 1], [1, 0]]), y: track(mt, [[0, 20], [0.24, -12], [0.33, 40, 1], [1, 6]]), size: track(mt, [[0, 1.1], [0.24, 1.02], [0.33, 1.24, 1], [1, 1.04]]), turn: track(mt, [[0, 0], [0.24, 0.08], [0.33, -0.05, 1], [1, 0.04]]),
      open: [1.15, 1.2], slant: [0.7, 0.7], iris: 0.5, brow: [[0, 0.8], [0, 0.8]], gloom: track(mt, [[0.2, 1], [0.34, 0]]), mouth: { w: 52, l: -14, r: -14, top: 2, open: track(mt, [[0, 17], [0.24, 24], [0.33, 40, 1], [1, 16]]), tooth: 11, low: 9, tongue: 0.8 },
      hand: track(mt, [[0, [172, -148]], [0.24, [206, -190]], [0.33, [98, -52 - ledge(50)], 1], [0.74, [99, -50 - ledge(50)]], [1.05, [170, -108]]]), wrist: track(mt, [[0, 0.08], [0.24, 0.5], [0.33, 3.06, 1], [0.76, 3.06], [1.05, 0.05]]), flip: track(mt, [[0.24, 1], [0.33, -1, 1], [0.76, -1], [1.05, 1]]), elbow: track(mt, [[0, [262, -40]], [0.24, [258, -110]], [0.33, [250, -146 - ledge(50) * 0.6], 1], [0.76, [250, -144 - ledge(50) * 0.6]], [1.05, [258, -14]]]),
      see: track(mt, [[0.2, 1], [0.32, 0, 1], [0.8, 0], [1, 1]]), over: mt > 0.28 && mt < 0.8 ? 1 : 0, grip: 1, drum: 0, fish: 1, spro: 0.4,
    }),
    /* ha. ha. ha. each one is written down */
    roar: (mt, t) => {
      const h = Math.pow(Math.abs(Math.sin(t * 6)), 0.6);
      return { y: -4 - h * 10, turn: -0.06, size: 1.05, open: [0.12, 0.12], sq: [0.9, 0.9], slant: [-0.2, -0.2], brow: [[14, -0.35], [14, -0.35]], mouth: { w: 54, l: -18, r: -18, top: 1, open: 16 + h * 26, tooth: 11, low: 9, tongue: 0.8 }, hand: [170, -128 - h * 8], wrist: 0.06, elbow: [256, -20], grip: 1, drum: 0, fish: 1, spro: 0.3 };
    },
    /* he folds himself away, smiling. his hair stays until somebody signs for it, and then it hurries after him. The stamp is the last thing he puts down: he turns it round first, to be sure */
    dying: (mt, t) => {
      const k = smooth(0.16, 0.86, mt), low = 66 * k, gone = mt < 1.02 ? 1 : 1 - inCubic((mt - 1.02) / 0.16), turn = lerp(0.05, 0.3, k) + 0.24 * smooth(1.3, 2.9, mt);
      return { x: -26 * k, y: low - 10 * (1 - k), turn, open: [lerp(1.2, 0.5, smooth(0.1, 0.6, mt)), lerp(1.25, 0.46, smooth(0.1, 0.6, mt))], sq: [0, 0], slant: [-0.6, -0.6], iris: 0.7, lead: [0.8, -0.7, k * gone], brow: [[17, -0.8], [19, -0.8]], mouth: { w: 42, l: -8, r: -10, top: 2, open: 0 }, spro: 0, hand: [166, track(mt, [[0.1, -108], [0.5, -190]])], wrist: 0.02, elbow: [236, -40], drum: 0, sag: k, fish: 1, knot: [0, 6 * k, 0.1 * k],
        wig: gone > 0.01 ? [(26 * k + 6) * gone, -(low + 60 * k + 12) / 0.92 * gone * (k > 0.01 ? 1 : 0), -turn * gone + Math.sin(t * 3) * 0.05 * gone + 0.3 * (1 - gone)] : [0, 0, 0.3 - 0.08 * Math.min(1, (mt - 1.18) * 3)] };
    },
  };
  /* upright the stamp comes down on your page. Across, the lower edge of his window is the desk it lands on, or it would stand on your candy. d: how deep it goes upright */
  function ledge(d) { const v = Stage.view; return v.side ? Math.max(0, d - v.b) : 0; }
  const MR_SPEED = { hurt: 0.05, crossed: 0.05, dread: 0.1, attack: 0.08, rattled: 0.15, windup: 0.45, dying: 0.08, smug: 0.42, think: 0.42 };

  function buildPayne() {
    seed(160300); P = { pose: poise(steady(MR, MR_SPEED), 0), look: F.gaze(250) };
    // shoulders up to his ears: there is no room for them anywhere else
    P.body = blot('-84,-186! -140,-218 -192,-194 -222,-118 -262,-10! -262,24! 262,24! 262,-10! 222,-118 192,-194 140,-218 84,-186!', { step: 6 });      // and straight across behind his neck: nothing shines through there
    P.rim = merge(brush('-236,-84,1 -214,-150,4 -176,-204,4.4 -128,-216,1', { rough: 1 }), bristles('-226,-92,6 -200,-158,13 -160,-204,6', { n: 5, w: 1.8 }));      // what the window sees of him
    P.pin = all(['-166,-186,.8 -176,-90,3.2 -180,20,3.2', '-124,-196,.8 -126,-100,3.2 -126,20,3.2'], brush);      // the other side of him is in the dark
    P.lapel = [brush('-62,-104,1 -80,-64,3 -40,-6,3 -30,20,2', { rough: 0.5 }), brush('66,-104,1 84,-62,3 44,-6,3 34,20,2', { rough: 0.5 })];
    P.shirt = blot('-52,-110! 54,-110! 24,16! -22,16!');
    P.wing = [form('-56,-118! -64,-84! -34,-54! -6,-72! -24,-110!', { w: [1.4, 3] }), form('58,-118! 68,-84! 40,-54! 8,-72! 26,-110!', { w: [1.4, 3] })];
    P.knotShape = form('-15,-12! 15,-12! 10,14! -10,14!', { w: [1.6, 3.6], rough: 0.4 });
    P.hand = form('-26,4 -30,-26 -27,-52! -12,-63 9,-63 26,-50! 28,-28 24,4 12,14 -12,14', { w: [1.4, 4.8], shade: 0.9, rough: 0.5, seed: 9101 }); P.handSh = blot('44,-66! 12,-48! 14,-30! 4,-8! 8,20! 44,20!');
    P.cuff = form('-38,-22! 38,-22! 42,18! -42,18!', { w: [1.6, 4.4], rough: 0.5 });
    P.wood = form('-13,44 -10,8 -11,-24 -46,-40! -56,-64! 57,-65! 47,-40! 11,-24 10,8 13,44', { w: [2.2, 5], shade: 0.8, rough: 0.5 }); P.woodSh = blot('60,-70! 20,-60 22,-42 3,-24 4,50! 40,50! 60,-40!', { rough: 0.6 }); P.rubber = form('-62,-74! 61,-76! 63,1! -63,0!', { w: [2.4, 5.6], shade: 0.8, rough: 0.6 });
    P.tank = { castle: blot('8,4! 8,-20! 12,-20! 12,-16! 15,-16! 15,-20! 19,-20! 19,-14! 23,-14! 23,-31! 28,-38! 33,-31! 33,-14! 37,-14! 37,-22! 41,-22! 41,-18! 44,-18! 44,4!', { rough: 0.4 }), fish: form('-15,0! -8,-9 6,-10 15,-1! 6,8 -8,8', { w: [1, 2], rough: 0.3 }), tail: form('-12,0! -26,-11! -22,0! -26,10!', { w: [1, 2], rough: 0.3 }), fin: brush('-2,-9,1 -6,-15,3 -11,-13,.5', { rough: 0.2 }), tie: blot('2.6,7! 7.4,7! 6.4,9.4! 8.6,13.4! 5.4,16.4! 2,13.4! 3.8,9.4!', { rough: 0.15 }) };
  }
  /* the fish: his deputy. it wears the same tie. 0,0 is the middle of the tank's floor. c: {ink, glass, water, fish, tie}. fear 0..1, slosh, sigh */
  function tank(g, t, A, c, o) {
    const w = 46, h = 60, fear = clamp(o.fear || 0), slosh = o.slosh || 0, top = -h + 11;
    g.fillStyle = c.ink; g.fillRect(-w - 4, -h - 3, w * 2 + 8, h + 7); g.fillStyle = c.glass; g.fillRect(-w, -h, w * 2, h);
    g.save(); g.beginPath(); g.rect(-w, -h, w * 2, h); g.clip();
    g.beginPath(); for (let x = -w; x <= w; x += 6) g.lineTo(x, top + Math.sin(x * 0.12 + t * (2.4 + slosh * 9)) * (1.4 + slosh * 9)); g.lineTo(w, 4); g.lineTo(-w, 4); g.closePath(); g.fillStyle = c.water; g.fill(); if (c.water === c.glass) line(g, [0, 1, 2, 3, 4, 5, 6].map((i) => { const x = -w - 3 + i * (w * 2 + 6) / 6; return [x, top + Math.sin(x * 0.12 + t * (2.4 + slosh * 9)) * (1.4 + slosh * 9), 2.4]; }), c.ink, 2.4);
    A.castle.fill(g, c.deep || c.ink); for (let i = 0; i < 3; i++) { const u = (t * 0.33 + i * 0.37) % 1; g.lineWidth = 1.6; g.strokeStyle = c.ink; g.beginPath(); g.arc(-30 + i * 3 + Math.sin(t * 2 + i * 2) * 2, lerp(-8, top + 6, u), 1.6 + 1.5 * u, 0, TAU); g.stroke(); }        // his castle looks like this school
    for (let i = 0; i < 12; i++) dot(g, -w + 5 + i * 8, 1, 6, 4 + (i * 7 % 3), c.ink);
    const swim = Math.sin(t * 0.55), dir = Math.cos(t * 0.55) > 0 ? 1 : -1, x = lerp(swim * 12, -6, fear), y = lerp(-32 + Math.sin(t * 1.3) * 3, -28, fear) + Math.sin(t * 31) * fear * 0.8, sz = 1.5;
    at(g, x, y, Math.sin(t * 1.9) * 0.06, dir > 0 ? sz : -sz, () => {
      g.save(); g.translate(-12, 0); g.scale(0.75 + 0.3 * Math.sin(t * (6 + fear * 16)), 1); g.translate(12, 0); A.tail.draw(g, c.fish, c.ink); g.restore();
      A.fin.fill(g, c.ink); A.fish.draw(g, c.fish, c.ink); A.tie.fill(g, c.tie); dot(g, 7, -2.5, 4.6, 4.8 + fear * 1.4, c.ink); dot(g, 7, -2.5, 3.4, 3.6 + fear * 1.4, c.eye || c.glass); dot(g, 8, -2.4, 1.4, 1.4, c.ink);
      if (o.sigh > 0.05) { const q = lerp(-9, -1.6, o.sigh); g.save(); g.beginPath(); g.ellipse(7, -2.5, 4.7, 5, 0, 0, TAU); g.clip(); quad(g, c.fish, 1, -10, 13, -10, 13, q, 1, q); g.restore(); line(g, [[1.6, q, 1.8], [12.4, q, 1.8]], c.ink, 1.8); }        // the deputy sighs when he sighs
    }, sz);
    if (o.sigh > 0.4) { const r = 7 * smooth(0.4, 1, o.sigh); dot(g, x + dir * (25 + r), y - 3, r + 1.6, r + 1.6, c.ink); dot(g, x + dir * (25 + r), y - 3, r, r, c.glass); }
    g.restore();
  }
  const FISH_LOUD = { ink: INK, glass: PAPER, water: C.deep, fish: C.hot, tie: INK, deep: '#2c3733' };
  const FISH_FIRST = { ink: INK, glass: PAPER, water: PAPER, fish: C.hot, tie: INK, deep: '#8d8271' };      // the one colour there is before he has lost
  const FISH_INK = { ink: INK, glass: PAPER, water: PAPER, fish: PAPER, tie: INK, deep: '#8d8271' };
  /* the same tank on the other desk, one for each round. It is the last light in the room, and he has put it where he can see it */
  const FISHES = [{ ink: C.ink, glass: '#aebdb4', water: C.deep, deep: '#26302c', fish: C.hot, tie: C.ink, eye: C.pale }, { ink: C.ink, glass: '#4d5d57', water: '#26302c', deep: '#131917', fish: C.hot, tie: C.ink, eye: C.pale }, { ink: C.ink, glass: '#7a1712', water: '#3a100d', deep: '#150706', fish: C.accent, tie: C.ink, eye: C.pale }];

  /* His stamp, one for both of him. The middle of the handle is 0,0, that is where the fist goes. see 1: the rubber faces you, 0: you look at its edge, it is on its way down */
  const MINE = '#1729b4';
  function stamp(g, K, word, see = 1) {
    const print = K.wood === C.accent && K.ink === C.ink && K.pale === C.pale; if (print) T.stamp[0].draw(g); else woodOf(g, K);
    at(g, 0, -60, 0, 1, () => { if (print && see >= 0.5) T.stamp[word === 'YES' ? 2 : 1].draw(g); else rubberOf(g, K, word, see); }, lerp(0.16, 1, see));
  }
  const woodOf = (g, K) => { P.wood.draw(g, K.wood, K.ink); P.wood.within(g, () => P.woodSh.fill(g, K.ink)); };
  function rubberOf(g, K, word, see) {
    P.rubber.draw(g, word === 'YES' ? MINE : RED, K.ink); if (see < 0.5) return;
    g.lineWidth = 3.4; g.strokeStyle = K.pale; g.strokeRect(-53, -67, 106, 59); say(g, word, 0, -36.5, word === 'YES' ? 45 : 58, K.pale);
  }
  /* in his fist. When he is beaten he turns it round, and it has said YES all along: in your ink. Whoever gets up once more (R.TUNING.phases) keeps the side he had. home: in his office, when it is all over.
     The handle stands across his palm: four fingers go round it, the thumb meets them from the other side, its end looks out below. It is round, so it turns in there and never gets any thinner. Held up, you see the knuckles.
     On its way down (flip -1) you see the inside of the same hand, and his arm comes from above */
  const GRASP = [21, 47];
  function grasp(g, skin, over, thing) { const [a, b] = GRASP, d = over ? -1 : 1; at(g, -a * d, 1 - b, 0, 1, () => F.hold.shaft(g, skin, { r: 11, slim: 0.98, wrist: [a * d, b] }, () => at(g, 0, -7, 0, 1, thing))); }
  function sign(g, K, s, p, home) {
    const D = BT.Game && BT.Game.run && BT.Game.run.duel, up = D && !D.over && D.foe && D.foe.hp > 0, k = s.mood === 'dying' && !up ? Math.cos(Math.PI * smooth(0.5, 0.78, s.moodT)) : home ? -1 : 1;
    const a = Math.max(0.06, Math.abs(k)); if (a > 0.99) return stamp(g, K, k < 0 ? 'YES' : 'NO', p.see);
    g.save(); g.beginPath(); g.rect(-90, -25, 180, 80); g.clip(); woodOf(g, K); g.restore(); at(g, 0, 0, 0, a, () => { g.beginPath(); g.rect(-90, -170, 180, 146); g.clip(); stamp(g, K, k < 0 ? 'YES' : 'NO', p.see); }, 1);
  }
  /* what he lets go of falls to the end, whatever he feels in the meantime. there is only one. You see it from the side, a piece of wood: a word half behind a hand is no word. If he throws up his hands it goes over his shoulder and out of the picture */
  function loose(o, g, t, s, p, z, K) {
    if (p.held > 0.5) { o.loose = { x: p.hand[0] + Math.sin(p.wrist) * 57 * z, y: p.hand[1] - Math.cos(p.wrist) * 57 * z, a: p.wrist, see: p.see, t }; return; }
    const q = o.loose; if (!q) return; if (q.v === undefined) q.v = s.mood === 'think' ? 40 : Stage.view.side ? 900 : 560; const u = Math.max(t - q.t, s.moodT - 0.12), y = q.y - 90 * u + 800 * u * u; if (u < 0 || y > 240) { o.loose = null; return; } if (q.v > 99 && u < 0.1) return;
    at(g, q.x + q.v * u, y, q.a + (q.v > 99 ? 7 : 2.6) * u, z, () => stamp(g, K, 'NO', 0));
  }
  /* His hands are his own: BT.Figure.hand's pose words, but longer, and with fingers that grow out of the palm instead of standing on it. o: back (then the thumb comes out from behind it), shade */
  const ROOT = [[-20, -56], [-7, -61], [7.5, -59], [19.5, -51]], BONE1 = [40, 45, 42, 32], BONE2 = [33, 37, 34, 26], THICK = [14.8, 15.2, 14.4, 12.4], LONG = 1.42;
  function bony(g, p, skin, o) {
    const ink = skin.ink, fill = skin.fill, back = o.back, c = { w: [1.4, 4.4], ink }; if (back) thumb(); P.hand.draw(g, fill, ink); if (o.shade !== false) P.hand.within(g, () => P.handSh.fill(g, ink));
    if (!back) { line(g, [[-23, -36, 0.6], [-9, -32, 3], [0, -17, 2.8], [-4, 2, 0.6]], ink); }
    const D = ROOT.map((k, i) => {
      const u = clamp(p.curl[i], -0.1, 1.1), a = (p.lean || 0) + (p.spread || 0) * (i - 1.4) * 0.21, t1 = u * 1.38, t2 = t1 + u * 1.72, dx = Math.sin(a), dy = -Math.cos(a), l1 = BONE1[i] * Math.cos(t1), l2 = BONE2[i] * Math.cos(t2) * (i > 1 ? 1 - 0.3 * smooth(0.8, 1, u) * smooth(0.4, 0.8, p.thumb || 0) : 1), mx = k[0] + dx * l1, my = k[1] + dy * l1;
      return { k, u, w: THICK[i] * (1 + 0.12 * u), a, dx, dy, mx, my, x: mx + dx * l2, y: my + dy * l2, rx: k[0] * 0.72, ry: k[1] + 17 };
    });
    for (const i of back ? [0, 1, 2, 3] : [3, 2, 1, 0]) {        // from behind, the little finger is the nearest to us
      const f = D[i], w = f.w, m = (a, b, k) => lerp(a, b, k); if (f.u >= 0.5) { tube(g, [[m(f.rx, f.k[0], 0.5), m(f.ry, f.k[1], 0.5), w], [f.mx, f.my, w * 1.1]], fill, c); tube(g, [[f.mx, f.my, w * 1.12], [f.x, f.y, w * 0.92]], fill, { ...c, round: 1 }); continue; }
      tube(g, [[f.rx, f.ry, w * 0.86], [f.k[0], f.k[1], w * 1.12], [m(f.k[0], f.mx, 0.55), m(f.k[1], f.my, 0.55), w * 0.88], [f.mx, f.my, w * 1.06], [m(f.mx, f.x, 0.5), m(f.my, f.y, 0.5), w * 0.84], [f.x, f.y, w * 0.72]], fill, { ...c, blunt: 1.2, root: 30 });
    }
    // skin runs from the palm up into every straight finger. only where two of them part does a line come down between them, and stop
    for (let i = 0; i < 3; i++) { const a = D[i], b = D[i + 1]; if (!back && (a.u > 0.5 || b.u > 0.5)) continue; const x = (a.k[0] + b.k[0]) / 2, y = (a.k[1] + b.k[1]) / 2; line(g, [[x + (a.dx + b.dx) * 4.5, y - 8, 3.6], [x, y + 1, 3.4], back ? [x * 0.78, y + 27, 0.8] : [x * 0.96, y + 5, 0.8]], ink); }        // the back of a hand has its three lines. A palm has none, only the ball of the thumb
    if (!back) thumb();
    function thumb() {
      const a = p.thumb === undefined ? -0.9 : p.thumb, b = p.tuck || 0, jx = -19 + Math.sin(a) * 27, jy = -17 - Math.cos(a) * 27, u = (i) => clamp(p.curl[i], -0.1, 1.1), long = 22 * lerp(LONG, 0.84, smooth(0.6, 1, u(1)) * Math.max(smooth(0.6, 1, u(0)), smooth(0, 0.2, a))), tx = jx + Math.sin(a + b) * long, ty = jy - Math.cos(a + b) * long;
      tube(g, [[-12, -6, 19], [lerp(-12, jx, 0.55), lerp(-6, jy, 0.55), 16], [jx, jy, 17.4], [lerp(jx, tx, 0.5), lerp(jy, ty, 0.5), 12.6], [tx, ty, 11.4]], fill, { ...c, blunt: 1.25, root: 24 });
    }
  }
  const away = (p) => 260 * Math.max(0, 1 - p.flip * p.flip) ** 2;
  /* from the shoulder to the elbow. It is drawn before his head: in front of it, his shoulder would lie across his ear, and in the end across the clock */
  function shoulder(g, p, ink, from, w, edge) { const out = away(p); tube(g, [[from[0], from[1], w * 0.94], [p.elbow[0] + out * 0.8, p.elbow[1], w * 0.86]], ink, { w: [0, 0], round: 1, ink, inside: edge && ((c, a, N) => pins(c, a, N, edge, [0.43])) }); }        // edge: the light on the outside of it, or in a dark room that elbow would be the round end of nothing
  /* his other hand: a sleeve from the elbow, a cuff, long fingers. From the shoulder to the elbow it is dark. o.sleeve paints the forearm, o.prop is what he has in his fist, o.hand paints a hand that does something else.
     From above to below, from its back to its palm: it does all that outside of the picture, on the right, and comes back finished. Nobody has a hand as thin as paper */
  function reach(g, t, p, K, skin, o) {
    const c = Math.cos(p.wrist), d = Math.sin(p.wrist), out = away(p), x = p.hand[0] + out + GRASP[0] * o.s * clamp(p.held), y = p.hand[1] + 6 * c * clamp(p.held), f = p.flip < 0 ? Math.min(p.flip, -0.6) : Math.max(p.flip, 0.6);
    const ex = p.elbow[0] + out * 0.8, ey = p.elbow[1], w = o.thick; if (!o.drawn) shoulder(g, p, K.ink, o.from, w); o.sleeve([[ex, ey, w * 0.84], [lerp(ex, x - d * 34, 0.5), lerp(ey, y + c * 34, 0.5), w * 0.74], [x - d * 34, y + c * 34, w * 0.62]]);
    if (o.prop) at(g, x, y, p.wrist, o.s, () => grasp(g, skin, p.flip < 0, o.prop)); else if (o.hand) o.hand(x, y); else at(g, x, y, p.wrist, f * o.s, () => bony(g, p.fingers, skin, { back: p.flip < 0, shade: c > 0.2 }), o.s);
    at(g, x - d * 20, y + c * 20, p.wrist, o.s * 0.86, () => P.cuffAt(g, K));        // over the wrist: a hand comes out of a sleeve
  }

  /* s.load: something of yours is lying there, loaded, and it is not addressed to him. .3 he glances at it, .6 the smile stays on by itself and there is a drop, 1 he leans away and holds on to the only friend he has: his pen, his stamp.
     Then his hair and his tie, which are always a little behind him */
  function poise(pose, big) {
    const nerve = late(7, 1), hang = late(15, 0.3), tilt = late(13, 0.32); let n = 0, h = 0, r = 0, at0 = null; const f = (s, t) => {
      let p = pose(s, t); if (t !== at0) { at0 = t; n = nerve(t, s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0); h = clamp((hang(t, p.x) - p.x) / 40, -1, 1); r = clamp(tilt(t, p.turn) - p.turn, -0.3, 0.3); } f.nerve = n; if (n > 0.02) p = worry(p, n, t, big);
      return Math.abs(h) + Math.abs(r) < 0.002 ? p : { ...p, knot: [p.knot[0] + h * 9, p.knot[1], p.knot[2] + h * 0.34], wig: p.wig && [p.wig[0], p.wig[1], p.wig[2] + r * 0.45 + h * 0.07] };
    }; f.nerve = 0; return f;
  }
  const pulse = (u, a, b, c, d) => smooth(a, b, u) * (1 - smooth(c, d, u));
  function worry(p, n, t, big) {
    const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.66, 1, n), u = (t * 0.47) % 1, peek = Math.max(a * pulse(u, 0.3, 0.35, 0.52 + 0.22 * b, 0.6 + 0.22 * b), c * 0.94), m = p.mouth, j = Stage.calm ? 0 : c * Math.sin(t * 35) * 1.3, hug = c * smooth(0.6, 1, p.held), k = Math.max(b * 0.75, c), o = p.open;
    return { ...p, x: lerp(p.x, big ? -20 : -17, c), y: p.y - 9 * c + 5 * peek * (1 - c), turn: lerp(p.turn, -0.13, c), size: p.size * (1 - 0.03 * c), lead: F.mix(p.lead, [big ? 0.2 : 0.1, 1, 1], peek), open: [lerp(Math.max(o[0], o[0] + 0.24 * peek), 1.16, k), lerp(Math.max(o[1], o[1] + 0.26 * peek), 1.12, k)], sq: [p.sq[0] * (1 - k), p.sq[1] * (1 - k)], iris: p.iris * (1 - 0.42 * k), brow: [[lerp(p.brow[0][0], 18, b), lerp(p.brow[0][1], -0.6, b)], [lerp(p.brow[1][0], 21, b), lerp(p.brow[1][1], -0.65, b)]],
      mouth: { ...m, w: lerp(m.w, big ? 52 : 44, b), l: lerp(m.l, -5 + 5 * c, b), r: lerp(m.r, -6 + 5 * c, b), top: lerp(m.top, 2, b), skew: (m.skew || 0) * (1 - b), open: lerp(m.open, 10 + 3 * c, b), grit: lerp(m.grit || 0, 1, b), tooth: lerp(m.tooth, 9, b) }, bead: b, spro: Math.max(p.spro, c), drum: p.drum * (1 - b), grip: Math.max(p.grip, 0.5 * b + 0.5 * c), fish: Math.max(p.fish || 0, 0.4 * a + 0.6 * b),
      hand: F.mix(p.hand, big ? [150 + j, -100] : [144 + j, -108], hug), elbow: F.mix(p.elbow, big ? [262, 20] : [240, -14], hug), wrist: lerp(p.wrist, -0.16, hug), ...(big ? { spin: Math.max(p.spin, 0) } : {}) };
  }
  /* it comes out at the temple, waits to see if anybody noticed, and goes */
  function sweat(g, t, p, K) { if ((p.bead || 0) < 0.1) return; const u = (t * 0.4) % 1, y = u < 0.45 ? 0 : 62 * inCubic((u - 0.45) / 0.55), z = 8.5 * p.bead * smooth(0, 0.18, u) * (1 - smooth(0.93, 1, u)); if (z > 1) F.drop(g, -66 - 5 * u, -34 + y, z, Math.PI / 2, K.deep && K.skin === C.pale ? C.pale : K.skin, K.ink); }

  const swing = (t) => Math.sin(t * 0.7) * 0.6 + Math.sin(t * 0.43 + 1) * 0.4;
  const leanAt = (t, s, who) => (s.mood === 'idle' && !s.morph && !s.calm ? F.beat(t, 8.4, 3.4, 0.36, 0.16, 1.2) * (1 - smooth(0.05, 0.3, who.pose.nerve)) : 0);
  /* he sighs. his eyes do not close for it: there is a slit, and he is in it. not in the first second after something has happened, though */
  const SLIT = 0.5, sighAt = (t, s, who) => (s.mood === 'idle' && !s.morph ? F.beat(t, 8.4, 2.3, 0.4, 0.4, -3.4) * smooth(0.7, 1.2, s.moodT) * (1 - smooth(0.05, 0.3, who.pose.nerve)) : 0);

  /* and once it is over (Cine.lastCut) he stands in his office again, in color, and looks at his own stamp */
  const home = (s) => s.mood === 'rattled' && s.flood >= 1, stance = (s, t) => { const p = P.pose(s, t); return home(s) ? { ...p, hand: MR.idle.hand, elbow: MR.idle.elbow, fingers: FIST, wrist: 0.05, held: 1, grip: 0, lead: [1, -0.35, 1], iris: 0.6 } : p; };
  function student(g, t, s) {
    const p = stance(s, t), calm = s.calm ? 0 : 1, lean = leanAt(t, s, P), sigh = sighAt(t, s, P), lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, breath = Math.sin(t * 1.25);
    g.save(); behind(g); g.translate(noise1(t * 40, 6) * 9 * blow * calm, p.sag * 60 - blow * 5);
    const out = root(s, DESK); tube(g, out, INK, { w: [0, 0], round: 1 }); if (!s.lift) quad(g, INK, ...out[0].slice(0, 2), ...out[1].slice(0, 2), out[1][0] + 130, -20, -146, 20); if (Stage.view.side && !s.lift) quad(g, INK, out[1][0] - 20, out[1][1] - 30, out[1][0] + 130, out[1][1] - 30, out[1][0] + 130, 60, out[1][0] - 90, 60); P.body.fill(g, INK); g.fillStyle = INK; g.fillRect(-228, 0, 456, 90); wash(g, HAIR, PAPER, C.deep, (c) => P.pin.fill(g, c)); if (!s.lift) wash(g, BRASS, PAPER, C.accent, (c) => P.rim.fill(g, c));        // no light under that arm
    P.shirt.fill(g, PAPER); P.lapel.forEach((l) => l.fill(g, PAPER));
    wash(g, TIE, PAPER, C.hot, (c) => tie(g, t, p, -74, 22, 0, c));
    P.wing.forEach((w) => w.draw(g, PAPER, INK));
    shoulder(g, p, INK, [146, -186], 92);
    // ---- head
    const hx = p.x + swing(t) * 1.6 * (1 - lean), hy = -205 + p.y - breath * 1.6 * (1 - lean) + sigh * 9 + lean * 14 - s.beat * 2, size = 0.92 * p.size * (1 + lean * 0.13) * (1 - blow * 0.04);
    const see = P.look(s, t, hx, hy), glow = lit > 0.3 ? (s.glow || PAPER) : null, m = { ...p.mouth }; m.w += 13 * lean; m.l -= 9 * lean; m.r -= 9 * lean;
    const q = { ...p, mouth: m, open: [lerp(p.open[0] + lean * 0.4, 1.2, lit), lerp(p.open[1] + lean * 0.42, 1.2, lit)], sq: [p.sq[0] * (1 - lit), p.sq[1] * (1 - lit)], iris: p.iris * (1 - lit * 0.75 - lean * 0.3), gloom: Math.max(p.gloom, lit), wince: [p.wince[0] * (1 - lit), p.wince[1] * (1 - lit)] };
    const hair = tint(HAIR, PAPER, C.deep), ink = hair === PAPER ? DAY : HAIRED;
    at(g, hx, hy, p.turn * (1 - lit) + swing(t) * 0.012 * (1 - lean) - lean * 0.055, size, () => wash(g, SKIN, ink, ALIVE, (K) => head(g, t, q, K, {
      lens: -0.0011, glow, shut: lit > 0 || lean > 0.1 ? 0 : s.mood === 'dread' || s.mood === 'hurt' || s.mood === 'crossed' ? 0 : Math.max(F.blink(t, 5.2), sigh * SLIT, blow > 0.5 && s.mood !== 'dying' ? 1 : 0), sproing: Math.max(p.spro, lit), talk: s.talk * 13 * Math.abs(Math.sin(t * 11)) + lit * 6,
      see: { x: lerp(lerp(see.x, p.lead[0], p.lead[2]), 0, lean) * (1 - lit), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.3, lean) * (1 - lit) },
    })));
    if (sigh > 0.3) for (const d of [-1, 1]) line(g, [[hx + d * 12, hy + 78, 0.6], [hx + d * (22 + sigh * 10), hy + 90, 3 * sigh], [hx + d * (30 + sigh * 22), hy + 88 + sigh * 6, 0.5]], INK);
    const near = closer(p.hug), arm = p.over < 0.5 ? () => at(g, near, 0, 0, 1, () => otherArm(g, t, s, p)) : null; if (arm && p.hug < 0.5) arm(); g.restore();
    // ---- the only one in the building he likes. It sits in front of his elbow, or in front of his face
    const u = smooth(0, 1, p.hug), A = [lerp(163 + near * 0.9, 8 + Math.sin(t * 34) * 1.2 * p.hug, u), lerp(-3, -66, u), 0.05 * u, lerp(1.42, 1.85, u)]; if (arm && p.hug >= 0.5) otherArm(g, t, s, p, A, 'behind');
    const aq = (K) => tank(g, t, P.tank, K, { fear: Math.max(p.fish, lit), slosh: Math.max(blow, p.mouth.open > 20 ? 0.3 : 0), sigh }); at(g, ...A, () => (wet.k[TIE] > 0 ? wash(g, TIE, FISH_FIRST, FISH_LOUD, aq) : wash(g, FISH, FISH_INK, FISH_FIRST, aq)));
    if (arm && p.hug >= 0.5) otherArm(g, t, s, p, A, 'front');
  }
  /* A, part: he holds the tank by its edge. The palm is on the side of it and the thumb behind it, both drawn before it ('behind'). The four fingers come round onto the glass ('front') */
  function otherArm(g, t, s, p, A, part) {
    const K = { ink: INK, pale: PAPER, wood: tint(BRASS, PAPER, C.accent) }, q = { ...p, hand: [p.hand[0], p.hand[1] + (s.mood === 'idle' ? Math.sin(t * 1.3) * 3 : 0)] }; P.cuffAt = inkCuff; if (part !== 'front') loose(P, g, t, s, q, 0.92, K);
    const wrap = (x, y) => { const X = A[0] + 50 * A[3] + 34 * A[3] * A[2], Y = A[1] - 26 * A[3]; at(g, X, Y, A[2], -0.92, () => F.hold.wrap(g, tint(SKIN, PALE, WARM), { slim: 0.92, long: 1.2, part, wrist: [(X - x) / 0.92, (y - Y) / 0.92] }), 0.92); }; if (part === 'front') return wrap(0, 0);
    reach(g, t, q, DAY, tint(SKIN, PALE, WARM), { drawn: true, from: [146, -186], thick: 92, s: 0.92, sleeve: (a) => tube(g, a, INK, { w: [0, 0], blunt: 0.2 }), prop: p.held > 0.5 ? () => sign(g, K, s, p, s.yes || home(s)) : null, hand: part ? wrap : null });
  }
  const PALE = { fill: PAPER, ink: INK, hi: PAPER };
  /* pinstripes run down a sleeve */
  function pins(g, a, N, color, u) {
    g.strokeStyle = color; g.lineWidth = 3.2;
    for (const k of u) { g.beginPath(); for (let i = 0; i < a.length; i++) g.lineTo(a[i][0] + N[i][0] * a[i][2] * k, a[i][1] + N[i][1] * a[i][2] * k); g.stroke(); }
  }
  /* down to the floor. on its way it takes in the page */
  function tie(g, t, p, y0, y1, k, paper) {
    const [kx, ky, kr] = p.knot, w = Math.sin(t * 1.1) * 3 + kr * 26, q = [[kx, y0 + ky + 10, 17], [kx + w * 0.6, lerp(y0, y1, 0.4), 25], [w, lerp(y0, y1, 0.8), 32], [w * 1.2, y1, 33]];
    tube(g, q, paper, { w: [1.6, 3.4], blunt: 0.7, per: [5, 7, 4], inside: (c, a, N) => { c.fillStyle = INK; for (let i = 2; i < a.length + 3; i += 5) { const A = a[Math.min(i, a.length - 1)], B = N[Math.min(i, a.length - 1)], z = A[2] * 0.6; c.beginPath(); c.moveTo(A[0] + B[0] * z, A[1] + B[1] * z - 7); c.lineTo(A[0] - B[0] * z, A[1] - B[1] * z + 5); c.lineTo(A[0] - B[0] * z, A[1] - B[1] * z + 15); c.lineTo(A[0] + B[0] * z, A[1] + B[1] * z + 3); c.fill(); } } });
    at(g, kx, y0 + ky, kr, 1, () => P.knotShape.draw(g, paper, INK));
  }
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
  /* The hand that has hold of the corner of your work: the back of it on his side of the edge, four long fingers over it, the thumb behind the paper (BT.Figure.grip). root: from his shoulder to that elbow, he wears that himself.
     o: k size, dx how far in from the corner, skin, shoulder [x, y, width] where that arm begins, sleeve(points), cuff(g) */
  /* across one sees that elbow, and his hand lies higher up. higher: the elbow goes along. lies: when he sinks, the arm stays on the desk and stretches, or a sleeve would lie there with an open end. Its elbow is round then, for the body goes down without it */
  const higher = () => (Stage.view.side ? corner(0, 0).y + 13 : 0), lies = (s) => (Stage.view.side && s.mood === 'dying' ? 90 * smooth(0, 0.5, s.moodT) : 0);
  /* and on a narrow window it moves away from behind your heart */
  const spot = (dx, dy) => { const v = Stage.view, q = corner(dx, dy); if (v.side && !v.flip) q.x = Math.max(q.x, Math.min(-72, (v.rest - v.cx - 9 * v.z) / v.s + 70)); return q; };
  const root = (s, o) => { const q = spot(o.dx, 0), up = smooth(0, 1, s.lift), l = lies(s); return [Stage.view.side && o.under || [...o.shoulder], [along(q.x, l) - 176 - up * 190 - l, -66 + higher() * 0.5 - up * 250 + l * 0.3, o.shoulder[2] * 0.92]]; };
  const along = (x, l) => Math.min(x, Math.max(x - 0.7 * l, -170));      // and it makes room: his smile is the last thing one sees
  function hold(g, t, s, p, o) {
    const k = o.k, q = spot(o.dx, -17 * k + p.sag * 14 - (Stage.view.side ? 6 : 0)), X = (v) => -36 + (v + 36) * 0.86, to = (x, y, w) => [(x - q.x) / k, (y - q.y) / k, w / k], l = lies(s); q.x = along(q.x, l);
    const tap = (i) => { const u = ((t * Math.max(1, p.drum)) % 2.6) * 3.4 - (3 - i) * 0.42; return p.drum > 0.5 && u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; };
    const lift = s.lift || 0;
    o.paw.draw(g, lift > 0 || (wet.k[SKIN] > 0 && wet.k[SKIN] < 1) ? null : [q.x, q.y, p.grip + s.hurt, o.skin.fill === PAPER ? 1 : 0, wet.k[BRASS] >= 0.5 ? 1 : 0, o.tone || 0, tap(0), tap(1), tap(2), tap(3), l], [q.x - 250 - l * 1.2, q.y - 110, q.x + 76, q.y + 84], (g) => F.grip(g, q.x, q.y, o.skin, { s: k, slim: 0.72, claws: 1.05, drum: tap, lift: s.lift, press: p.grip + s.hurt,
      arm: () => o.sleeve(g, [to(q.x - 176 - l, -66 + higher() * 0.5 + l * 0.3, o.shoulder[2] * 0.9), to(q.x - 134, -36 + higher() * 0.8, o.shoulder[2] * 0.78), [X(-150), -16, 82]], l > 0), over: () => at(g, X(-146), -17, -Math.PI / 2 + 0.05, 1.08, () => o.cuff(g)) }));
  }
  const DESK = { k: 0.63, dx: 102, shoulder: [-146, -170, 114] }, TALL = { k: 0.65, dx: 105, shoulder: [-150, -172, 104], under: [-122, -160, 104] };      // under: across, one sees more of that shoulder. It begins further in, under the jacket
  function studentHand(g, t, s) {
    const p = stance(s, t); wash(g, SKIN, PALE, WARM, (skin) => hold(g, t, s, p, { ...DESK, skin, paw: T.paws[0], sleeve: blackSleeve, cuff: inkCuff }));
    if (p.over >= 0.5) otherArm(g, t, s, p);
  }
  const inkCuff = (c) => { P.cuff.draw(c, PAPER, INK); dot(c, 24, 0, 5, 5, INK); if (wet.k[BRASS] >= 0.5) dot(c, 24, 0, 3.4, 3.4, C.hot); };
  /* black on black: only its two edges say there is an arm */
  const blackSleeve = (g, q, round) => tube(g, q, INK, { w: [0, 0], blunt: 0.2, round, inside: (c, a, N) => { for (const k of [-0.48, 0.48]) line(c, a.filter((_, i) => i % 4 === 0 || i === a.length - 1).map((r, i, L2) => [r[0] + N[Math.min(i * 4, a.length - 1)][0] * r[2] * k, r[1] + N[Math.min(i * 4, a.length - 1)][1] * r[2] * k, 0.8 + 3.2 * smooth(0, 0.2, i / (L2.length - 1))]), PAPER); } });

  /* ================================================================ NIGHT
     The same room, and what becomes of it. First round: as he has always had it (paintRoom, COLD). Second: the blinds come down, every wall is filing cabinets, and from the drawers look those you have beaten today, in black, because that is how
     he keeps them. Third: it all comes loose and hangs in the dark, and the only light is red and comes from below */
  const VP = 470, UP = (u, y) => u * (y + VP) / VP;                   // where a line that is at x = u on the floor has got to at height y
  function block(g, u0, u1, y0, y1, color) { quad(g, color, UP(u0, y0), y0, UP(u1, y0), y0, UP(u1, y1), y1, UP(u0, y1), y1); }
  /* they have come closer: one cabinet on either side, as wide as there is room, and behind them more of it. [..., how high its lowest drawer is] */
  const ROWS2 = (v) => { const R = v.r + 8, w = clamp(v.r * 0.38, 92, 142), h = w * 0.83, one = (d, a, b, k, top, n, h1) => (d > 0 ? [a, b, a * k, b * k, top, n, h1] : [-b, -a, -b * k, -a * k, top, n, h1]); return [-1, 1].flatMap((d) => [one(d, 20, R - w * 1.72, 0.7, -560, d > 0 ? 1 : 5, h * 0.72), one(d, R - w * 1.74, R - w * 0.92, 0.78, -560, d > 0 ? 3 : 6, h * 0.84), one(d, R - w, R, 0.86, -560, d > 0 ? 0 : 4, h)]); };
  function paintShut(g, v) {
    const T = TONES.SHUT; seed(163060); g.fillStyle = T.ink; g.fillRect(-2200, -900, 4400, 2900); ROWS2(v).forEach((c) => stack(g, c, T));
    for (const d of [-1, 1]) { portrait(g, d * 148, v.t + 30, 27, 36, d < 0 ? '1894' : '1931', d * 0.05, T, C.hot); }
    // black comes down from above, and creeps in from both sides
    feather(`-560,${v.t - 10} 0,${v.t - 16} 560,${v.t - 10}`, { n: 90, len: [20, 90], w: 17, dir: Math.PI / 2, flat: 1 }).fill(g, T.ink); for (const d of [-1, 1]) feather(`${d * (v.r + 8)},-420 ${d * (v.r + 2)},-200 ${d * (v.r + 8)},20`, { n: 40, len: [20, 84], w: 17, dir: d > 0 ? Math.PI : 0, flat: 1 }).fill(g, T.ink);
    desk(g, v, 'SHUT');
  }
  /* The red light from below, in beams, and nothing that it could stand on */
  const GLOW = ['#2e0c09', '#5a150f', '#96190f'];
  function paintRuin(g, v) {
    const T = TONES.RUIN; seed(163120); g.fillStyle = T.ink; g.fillRect(-2200, -900, 4400, 2900); const R = Math.max(v.r, 240) + 30;
    // it comes up from behind the desk like the light of a furnace, stroke by stroke, and it is highest at both sides, where there is nobody in front of it
    for (const [k, h0, n, w] of [[0, 300, 70, 34], [1, 200, 70, 26], [2, 112, 74, 19]]) { const top = (x) => -20 - h0 * (0.42 + 0.58 * Math.min(1, Math.abs(x) / R)), q = []; for (let i = 0; i <= 14; i++) { const x = lerp(-R, R, i / 14); q.push([x, top(x)]); } blot(`${-R},40! ` + q.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ') + ` ${R},40!`, { rough: 4, step: 12 }).fill(g, GLOW[k]); for (const d of [-1, 1]) feather(q.filter(([x]) => x * d >= 0).map(([x, y]) => `${x},${y + 6}`).join(' '), { n: n / 2, len: [h0 * 0.12, h0 * 0.62], w, dir: -Math.PI / 2 - d * 0.16, flat: 1 }).fill(g, GLOW[k]); }
    // and bars of the dark come down into it
    feather(`${-R},${v.t - 20} 0,${v.t - 20} ${R},${v.t - 20}`, { n: 50, len: [60, 210], w: 24, dir: Math.PI / 2, flat: 1 }).fill(g, T.ink);
    desk(g, v, 'RUIN');
    // it has cracked from one end to the other, and it is hot in there
    for (const [w, c] of [[26, C.ink], [15, C.hot], [5, C.accent]]) brush(`-322,${EDGE0},${w * 0.5} -282,20,${w * 0.7}! -310,70,${w}! -236,130,${w}! -270,230,${w * 1.3}! -150,340,${w * 1.5}! -190,520,${w * 1.7}! -60,700,${w * 2}! -110,1100,${w * 2.4}`, { rough: 1.4 }).fill(g, c);
  }
  /* what is left of the furniture. Each piece hangs there by itself */
  function wreck(g, w, h, rows, word) {                                // a piece of a cabinet, torn off above and below
    const T = TONES.RUIN, e = `${-w},${-h * 0.8}! ${-w * 0.6},${-h}! ${-w * 0.3},${-h * 0.84}! 0,${-h * 1.02}! ${w * 0.5},${-h * 0.86}! ${w},${-h}! ${w},${h * 0.7}! ${w * 0.6},${h * 0.94}! ${w * 0.24},${h * 0.72}! ${-w * 0.2},${h}! ${-w * 0.66},${h * 0.76}! ${-w},${h * 0.9}!`, f = form(e, { w: [1, 4.4], rough: 1.2, step: 6, shade: 1.5 }); f.draw(g, T.front, C.ink);
    f.within(g, () => { const n = rows, q = h * 2 / n; for (let i = 0; i < n; i++) { const y = -h + i * q; quad(g, C.ink, -w, y, w, y, w, y + 6, -w, y + 6); quad(g, T.edge, -w + 4, y + q - 6, w - 4, y + q - 6, w - 4, y + q - 1, -w + 4, y + q - 1); quad(g, C.ink, -w * 0.5, y + q * 0.24, w * 0.5, y + q * 0.24, w * 0.5, y + q * 0.56, -w * 0.5, y + q * 0.56); quad(g, T.label, -w * 0.44, y + q * 0.28, w * 0.44, y + q * 0.28, w * 0.44, y + q * 0.52, -w * 0.44, y + q * 0.52); say(g, SHELF[(word + i) % 8], 0, y + q * 0.405, q * 0.19, C.ink); quad(g, T.edge, -w * 0.3, y + q * 0.68, w * 0.3, y + q * 0.68, w * 0.3, y + q * 0.76, -w * 0.3, y + q * 0.76); } quad(g, C.ink, w * 0.5, -h * 1.1, w * 1.1, -h * 1.1, w * 1.1, h * 1.1, w * 0.72, h * 1.1); });
    brush(`${-w},${h * 0.9},1.4 ${-w * 0.66},${h * 0.76},5! ${-w * 0.2},${h},6! ${w * 0.24},${h * 0.72},5! ${w * 0.6},${h * 0.94},5! ${w},${h * 0.7},1`, { rough: 0.8 }).fill(g, C.hot); brush(`${-w},${h * 0.86},3 ${-w},0,2.4 ${-w + 1},${-h * 0.6},.6`, { rough: 0.6 }).fill(g, C.hot);
  }
  function buildNight(bake) {
    L.mid = Stage.layer(paintShut, 0.5); L.late = Stage.layer(paintRuin, 0.5); seed(163300);
    T.sheet = [
      bake((g) => { form('-26,-34! 26,-34! 26,34! -26,34!', { w: [2, 4], rough: 0.5 }).draw(g, C.pale, C.ink); quad(g, C.ink, -18, -26, 6, -26, 6, -20, -18, -20); for (let i = 0; i < 4; i++) quad(g, C.ink, -18, -12 + i * 8, 18 - (i * 13) % 11, -12 + i * 8, 18 - (i * 13) % 11, -9.4 + i * 8, -18, -9.4 + i * 8); say(g, 'F', 10, 20, 24, C.hot, -0.2); }, [-32, -40, 34, 42]),
      bake((g) => { form('-34,-22! -12,-22! -6,-28! 12,-28! 16,-22! 34,-22! 34,24! -34,24!', { w: [2, 4], rough: 0.5 }).draw(g, C.accent, C.ink); quad(g, C.ink, -26, -8, 8, -8, 8, -4, -26, -4); quad(g, C.hot, 12, 4, 26, 4, 26, 16, 12, 16); }, [-40, -34, 42, 32]),
      bake((g) => { form('-38,-6! 40,0! -26,22! -20,6!', { w: [2, 4], rough: 0.5 }).draw(g, C.pale, C.ink); quad(g, C.ink, -20, 6, 40, 0, -26, 22); }, [-44, -14, 48, 30]),
    ];
    T.wreck = [bake((g) => wreck(g, 62, 104, 3, 5), [-72, -116, 72, 114]), bake((g) => wreck(g, 46, 62, 2, 1), [-56, -74, 56, 72]), bake((g) => { portrait(g, 0, 0, 31, 42, '1977', 0, TONES.RUIN, C.hot); line(g, [[-37, 48, 2], [0, 49, 4], [37, 48, 2]], C.hot); }, [-44, -56, 44, 56]),
      bake((g) => { for (let i = 0; i < 6; i++) { const y = -46 + i * 17, k = 0.05 + i * 0.025; at(g, i * 3, y, k, 1, () => { quad(g, C.ink, -78, -7, 78 - i * 9, -7, 78 - i * 9, 8, -78, 8); quad(g, '#26302c', -75, -4, 75 - i * 9, -4, 75 - i * 9, 2, -75, 2); quad(g, '#8a1812', -75, 2, 75 - i * 9, 2, 75 - i * 9, 5, -75, 5); }); } line(g, [[-50, -54, 3], [-46, 60, 2.4]], C.deep); line(g, [[40, -50, 3], [46, 20, 2]], C.deep); }, [-88, -66, 90, 74])];
    T.slab = ['-2000,-900! -240,-900! -252,-330! -226,-214! -264,-120! -238,40! -2000,40!', '-240,-900! -70,-900! -84,-300! -52,-210! -80,-90! -58,40! -238,40! -264,-120! -226,-214! -252,-330!', '-70,-900! 96,-900! 78,-290! 108,-190! 84,-80! 110,40! -58,40! -80,-90! -52,-210! -84,-300!', '96,-900! 250,-900! 236,-340! 270,-236! 240,-130! 268,40! 110,40! 84,-80! 108,-190! 78,-290!', '250,-900! 2000,-900! 2000,40! 268,40! 240,-130! 270,-236! 236,-340!'].map((q) => blot(q, { rough: 2, step: 9 }));
    T.who = {}; T.guest = { id: null, t: -9 };
  }
  /* who is in there, and who is about to be quoted (D.omen: he does to you what they did) */
  const STAFF = {                                                     // only for pictures taken outside the game: the hallway knows everybody
    history: ['-36,60! -32,28 -14,18 -13,4! -46,6 -30,-22 0,-36 30,-22 46,6! 13,4 14,18 32,28 36,60!', [-6, 10, 6, 10, 3.6]], myth: ['-46,60! -40,22 -48,2! -38,-14 -46,-28! -28,-34 -22,-46! 0,-52 22,-46! 28,-34 46,-28! 38,-14 48,2! 40,22 46,60!', [-13, -8, 14, -9, 7.5]],
    biology: ['-30,60! -26,30 -18,20 -20,0! -30,-10 -46,-12! -34,-18 -46,-38! -28,-24 -25,-46! -18,-22 -8,-14! 8,-14! 18,-22 25,-46! 28,-24 46,-38! 34,-18 46,-12! 30,-10 20,0! 18,20 26,30 30,60!', [-8, 6, 9, 6, 5]], literature: ['-32,60! -36,22 -26,-10 -12,-32 8,-37 22,-25! 54,-13! 24,-7! 27,12 35,32 40,60!', [8, -18, 8, -18, 5]],
  };
  function record() {
    const run = BT.Game && BT.Game.run, D = run && run.duel, list = run && run.beaten ? [...new Set(run.beaten)].filter((id) => id !== 'principal') : [];
    return { list: list.length ? list.slice(-4) : ['history', 'myth', 'biology', 'literature'], now: D && D.omen && D.omen.id !== 'principal' ? D.omen.id : null };
  }
  function person(id) { if (!T.who[id]) { const q = BT.Cine && BT.Cine.ROOMS && BT.Cine.ROOMS[id], [who, eyes] = q ? [q.who, q.eyes] : STAFF[id] || STAFF.myth, keep = BT.Ink.boil; seed(166500); T.who[id] = { shape: blot(who, { rough: 0.7 }), eyes }; BT.Ink.boil = keep; } return T.who[id]; }
  /* Which drawers are theirs, [column of ROWS2, counted from below, size]: the one that is easiest to see is the first. It depends on the glass */
  const theirs = (v) => (v.r > 340 ? [[5, 2, 1], [2, 2, 1], [5, 0, 1], [1, 3, 1]] : v.side ? [[5, 6, 1], [2, 5, 1]] : [[2, 3, 1], [5, 4, 1], [5, 1, 1], [2, 5, 1]]);
  /* k 0 shut .. 1 pulled out towards you. hot: this one is being quoted */
  function drawer(g, t, c, i, z, k, id, n, hot, see) {
    const X = across(c), [y0, y1] = drawersOf(c)[i], h = y1 - y0, x0 = X(0.03, y0), x1 = X(0.97, y0), x2 = X(0.97, y1), x3 = X(0.03, y1), cx = (x0 + x1) / 2, w = (x1 - x0), d = cx > 0 ? -1 : 1, fx = cx + d * 8 * k, fy = y0 + h * 0.62 + h * 0.42 * k, fw = w * 0.5 * (1 + 0.16 * k), fh = h * 0.42, light = hot ? C.accent : '#a8824f', T1 = TONES.SHUT; if (k < 0.03) return;
    quad(g, C.ink, x0 - 3, y0, x1 + 3, y0, x2 + 3, y1, x3 - 3, y1); const up = y0 - h * 1.5 * k;
    // the light is on in there, and it goes up the wall
    quad(g, hot ? '#5a4526' : '#33281a', x0 - 10 * k, up - 16, x1 + 10 * k, up - 16, x1, y1, x0, y1); quad(g, light, x0 + 3, y0 - h * 0.86 * k, x1 - 3, y0 - h * 0.86 * k, x1 - 1, y1, x0 + 1, y1);
    const q = person(id), s = z * w / 116 * (hot ? 1.08 : 1), bob = Math.sin(t * 1.3 + n * 2) * 2.4;
    at(g, cx + Math.sin(t * 0.7 + n) * 4, fy - fh - 30 * s + (1 - k) * h * 1.5 + bob, Math.sin(t * 0.9 + n * 3) * 0.06, s, () => {
      q.shape.fill(g, C.ink); const [ax, ay, bx, by, er] = q.eyes, shut = F.blink(t, 3.1, n * 0.9) > 0.4;
      for (const [ex, ey] of [[ax, ay], [bx, by]]) { const r = er * 1.35; if (!er) { quad(g, C.pale, ex - 7, ey - 7, ex + 7, ey - 7, ex + 7, ey + 7, ex - 7, ey + 7); dot(g, ex + see.x * 3, ey + see.y * 3, 2.6, 2.6, C.ink); continue; } if (shut) { line(g, [[ex - r, ey, 1], [ex + r, ey, 2.4]], C.pale); continue; } dot(g, ex, ey, r, r, hot ? C.accent : C.pale); dot(g, ex + see.x * r * 0.45, ey + see.y * r * 0.45, r * 0.42, r * 0.42, hot ? C.hot : C.ink); }
    });
    quad(g, C.ink, fx - fw - 4, fy - fh - 4, fx + fw + 4, fy - fh - 4, fx + fw + 5, fy + fh + 6, fx - fw - 5, fy + fh + 6); quad(g, hot ? C.accent : C.deep, fx - fw, fy - fh, fx + fw, fy - fh, fx + fw, fy + fh, fx - fw, fy + fh); quad(g, C.ink, fx + fw * (d > 0 ? 0.5 : -0.5), fy - fh, fx + fw * (d > 0 ? 1.01 : -1.01), fy - fh, fx + fw * (d > 0 ? 1.01 : -1.01), fy + fh, fx + fw * (d > 0 ? 0.3 : -0.3), fy + fh); quad(g, light, fx - fw, fy - fh, fx + fw, fy - fh, fx + fw, fy - fh + 2.6, fx - fw, fy - fh + 2.6);
    quad(g, C.ink, fx - fw * 0.44, fy - fh * 0.62, fx + fw * 0.44, fy - fh * 0.62, fx + fw * 0.44, fy + fh * 0.16, fx - fw * 0.44, fy + fh * 0.16); quad(g, C.pale, fx - fw * 0.38, fy - fh * 0.5, fx + fw * 0.38, fy - fh * 0.5, fx + fw * 0.38, fy + fh * 0.04, fx - fw * 0.38, fy + fh * 0.04); say(g, 'F', fx, fy - fh * 0.2, fh * 0.62, C.hot); line(g, [[fx - fw * 0.3, fy + fh * 0.4, 2], [fx - fw * 0.2, fy + fh * 0.68, 3.6], [fx + fw * 0.2, fy + fh * 0.68, 3.6], [fx + fw * 0.3, fy + fh * 0.4, 2]], C.ink);
  }
  /* They come one after the other, each with a bang. The one he is about to quote is always in the drawer that is easiest to see */
  function cabinet(g, t, s, e) {
    const v = Stage.view, rec = record(), rows = ROWS2(v), G = T.guest, want = rec.now && (s.mood === 'windup' || s.mood === 'attack' || rec.list.includes(rec.now)) ? rec.now : null; if (want !== G.id) { G.id = want; G.t = t; }
    const list = (want ? [want] : []).concat(rec.list.filter((id) => id !== want)).slice(0, 4), turning = clamp((t - G.t) / 0.3), see = { x: s.look ? clamp(s.look.x / 200, -1, 1) : 0, y: 0.7 };
    g.save(); behind(g); theirs(v).slice(0, list.length).map((q, i) => [q, i]).reverse().forEach(([[c, j, z], i]) => { const open = outBack(clamp((e - 0.22 - i * 0.055) / 0.075)), k = i === 0 && turning < 1 && t > G.t ? open * (turning < 0.3 ? 1 - turning / 0.3 : outBack((turning - 0.3) / 0.7)) : open; drawer(g, t, rows[c], j, z, Math.max(0, k) * (i === 0 && want ? 1.1 : 1), list[i], i, i === 0 && !!want, see); }); g.restore();
  }
  /* paper, in the wind. the storm is his filing */
  const LEAVES = [[0, 0.1, -322, 60, 1.1], [1, 0.42, -250, 40, 0.8], [2, 0.7, -300, 80, 1.3], [0, 0.88, -180, 50, 0.7], [2, 0.25, -140, 70, 0.9], [0, 0.55, -340, 30, 1], [0, 0.33, -90, 60, 1.2], [0, 0.63, -210, 90, 0.75], [1, 0.05, -120, 60, 1.05]];
  function papers(g, t, n, wind, n0 = 0) {
    const R0 = Stage.view.r + 60; for (let i = n0; i < n0 + n; i++) { const [k, off, y, amp, sz] = LEAVES[i], u = (((t * wind * (0.75 + 0.5 * F.hash(i * 7 + 3) ** 2) + off) % 1) + 1) % 1, a = t * (k === 2 ? 0.7 : 1.7) + i; at(g, lerp(-R0, R0, u), y + Math.sin(u * 7 + i) * amp - u * 20, k === 2 ? Math.sin(a) * 0.25 - 0.1 : Math.sin(a) * 0.9 + i, sz * (k === 2 ? 1 : 0.35 + 0.65 * Math.abs(Math.cos(a * 1.3))), () => T.sheet[k].draw(g), sz); }
  }
  /* what has come loose: [piece, side, x from the edge of the glass, y, size, turn] */
  const LOOSE = [[0, -1, 62, -150, 1, -0.3], [2, -1, 150, -296, 1, 0.34], [3, 1, 84, -262, 1, -0.5], [0, 1, 40, -96, 0.9, 0.4], [1, -1, 30, -316, 0.9, 0.5], [1, 1, 146, -330, 0.72, -0.8]];
  function adrift(g, t, k) { const r = Math.max(Stage.view.r, 232); LOOSE.forEach(([n, d, x, y, z, a], i) => { const q = Math.sin(t * 0.5 + i * 1.7), up = (1 - k) * (90 + 40 * i); at(g, d * (r - x), y + 9 * q - up, a + 0.07 * Math.sin(t * 0.37 + i * 2.3) + (1 - k) * 0.8 * d, z, () => T.wreck[n].draw(g)); }); }
  /* His suit. In the first round the light from the blinds lies across it in bars, and one only sees the pinstripes where it does. In the second the light comes from behind him, out of the drawers and the clock, and in the third from below.
     CLOTH: the cloth in the light, its stripes, the cloth in the dark, its stripes, the edge that catches the light */
  const EDGE = '-44,-228! -108,-216 -150,-202 -178,-172 -204,-120! -345,90! 345,90! 204,-120! 178,-172 150,-202 108,-216 44,-228!';
  const CLOTH = [['#53635d', '#c6d0c7', '#26302c', '#4a5a54', '#9fb0a6'], ['#26302c', '#5d6f68', '#151b19', '#2f3a36', C.hot], ['#1a0c0a', '#8a1812', C.ink, '#3a100d', C.hot]], cloth = () => CLOTH[T.st || 0];
  function paintSuit(g, mode) {
    seed(165000 + mode * 60); const I = C.ink, [lit, pin, dim, pin2, rim] = CLOTH[mode], suit = form(EDGE, { w: [3, 7], shade: 0.2, rough: 0.8 }); suit.draw(g, dim, I);
    suit.within(g, () => {
      const stripes = (c) => { for (let u = -322; u < -60; u += 42) block(g, u, u + 4.5, -230, 90, c); for (let u = 214; u < 340; u += 42) block(g, u, u + 4, -190, 90, c); }; if (mode) stripes(pin2);
      if (!mode) { const q = []; for (let i = 0; i < 3; i++) { const y = -236 + i * 86, h = 54; q.push(blot(`-360,${y - 74}! -96,${y + 22}! -104,${y + 22 + h * 0.86}! -360,${y - 74 + h}!`, { rough: 1.2, step: 7 })); q.push(feather(`-98,${y + 20} -106,${y + 20 + h * 0.86}`, { n: 11, len: [8, 50], w: 8, dir: 0.35, flat: 1 })); } const bars = merge(...q); g.save(); bars.clip(g); g.fillStyle = lit; g.fillRect(-400, -260, 800, 400); stripes(pin); g.restore(); }
      if (mode === 2) { feather('-400,-14 0,-10 400,-14', { n: 60, len: [30, 104], w: 15, dir: -Math.PI / 2, flat: 1 }).fill(g, lit); feather('-400,-10 0,-6 400,-10', { n: 60, len: [12, 46], w: 12, dir: -Math.PI / 2, flat: 1 }).fill(g, '#4a0f0b'); }
      if (mode) feather('-206,-116 -178,-172 -148,-204 -100,-219', { n: 30, len: [8, 26], w: 6, dir: 1.1, flat: 1 }).fill(g, mode === 1 ? '#8a1812' : '#8a1812'); if (mode) feather('206,-116 178,-172 148,-204 100,-219', { n: 30, len: [8, 30], w: 6, dir: Math.PI - 1.1, flat: 1 }).fill(g, '#8a1812');
    });
    if (mode) for (const d of [-1, 1]) brush(`${d * 92},-220,1 ${d * 150},-203,5 ${d * 180},-170,5.4 ${d * 206},-118,4 ${d * 250},-22,1`, { rough: 0.9 }).fill(g, rim); else merge(brush('-100,-217,1 -150,-201,4.4 -180,-169,5 -206,-118,3 -240,-40,1', { rough: 0.9 }), bristles('-116,-204,4 -158,-184,10 -186,-140,6', { n: 5, w: 1.7 })).fill(g, rim);
    // the collar, for the moment when there is nobody in it
    blot('-46,-234! 46,-234! 40,-196 36,-150! -36,-150! -40,-196', { rough: 0.6 }).fill(g, I); dot(g, 0, -222, 45, 15, I); for (const d of ['-46,-222! -54,-190 -44,-168! -8,-146! -22,-190 -38,-212!', '46,-222! 54,-190 44,-168! 8,-146! 22,-190 38,-212!']) form(d, { w: [2, 4] }).draw(g, C.pale, I);
    blot('-40,-150! 40,-150! 108,90! -108,90!', { rough: 0.6 }).fill(g, I); blot('-36,-150! 36,-150! 100,90! -100,90!', { rough: 0.6 }).fill(g, C.pale); quad(g, I, 20, -150, 36, -150, 100, 90, 62, 90); feather('21,-150 42,-30 62,90', { n: 26, len: [5, 17], w: 5, dir: Math.PI - 0.2, flat: 1 }).fill(g, I);
    const lap = form('-34,-158! -86,-172! -112,-138! -90,-122! -128,-112! -122,-40 -96,90! -92,90! -72,-10 -46,-100', { w: [2, 5], shade: 0.4 }), rap = form('34,-158! 86,-172! 112,-138! 90,-122! 128,-112! 122,-40 96,90! 92,90! 72,-10 46,-100', { w: [2, 5], shade: 0.4 });
    lap.draw(g, [C.deep, '#26302c', '#1a0c0a'][mode], I); rap.draw(g, I, I); rap.within(g, () => { brush('44,-150,1 60,-80,7 92,30,8 104,90,8', { rough: 0.6 }).fill(g, [C.deep, '#26302c', '#4a0f0b'][mode]); });
    lap.within(g, () => { blot('-60,-170! -84,-140 -78,-110! -96,-104 -88,-40 -70,60! -40,60! -40,-170!', { rough: 1 }).fill(g, I); feather('-84,-140 -80,-108 -92,-60 -80,20', { n: 22, len: [6, 22], w: 5, dir: Math.PI, flat: 1 }).fill(g, I); }); brush('-122,-106,.8 -117,-44,4 -97,70,3', {}).fill(g, mode === 2 ? C.hot : C.pale); brush('124,-106,.8 118,-44,4 98,70,3', {}).fill(g, mode === 2 ? '#8a1812' : C.deep);
  }
  /* It hangs there like a moon, and when one looks closely it has seas. In the second round the shadow of the school lies across it, and what is left of it is red */
  function seas(g, mode, col, I) {
    for (const q of ['-150,-62! -118,-96 -92,-74 -104,-40 -136,-22 -160,-34', '-140,40 -112,22 -92,48 -104,86 -128,84', '84,-132 120,-116 138,-84 112,-70 88,-96', '106,26 142,10 158,44 130,80 104,62', '-60,-150 -20,-162 10,-146 -16,-130 -48,-132']) blot(q, { rough: 2.4, step: 7 }).fill(g, col);
    for (const [x, y, r] of [[-128, -116, 8], [126, -40, 7], [-150, 10, 6], [92, 112, 9], [-76, 122, 7]]) dot(g, x, y, r, r, col);
    feather('40,166 96,138 138,92 160,30 162,-30', { n: 46, len: [16, 54], w: 11, dir: Math.PI + 0.55, flat: 1 }).fill(g, I); hatch('40,164! 110,70! 160,-20! 170,60! 110,150!', { a: -2.2, s: 9, w: 2.6, fray: 10 }).fill(g, I);
  }
  /* second round: the shadow of the school has crossed it, and what is left is a thin red one. Where it is dark one sees the drawers through it */
  function eclipse(g) {
    const I = C.ink, out = Array.from({ length: 19 }, (_, i) => { const a = Math.PI * (0.62 + i / 18 * 0.82); return [Math.cos(a), Math.sin(a)]; }), R9 = (r) => out.map(([x, y]) => `${(x * r).toFixed(1)},${(y * r).toFixed(1)}`), inner = ['-66,-150', '-80,-96 -88,-40 -92,10 -88,60 -76,110', '-60,154'];
    blot(R9(184).join(' ') + ' -58,-176! -40,-80 -40,40 -70,172!', { rough: 1.4 }).fill(g, I); const red = blot(R9(165).join(' ') + ' -58,-156! -84,-96 -94,-40 -97,10 -92,60 -78,112 -62,154!', { rough: 1.4 }); red.fill(g, C.hot);
    g.save(); red.clip(g); seas(g, 1, '#8a1812', I); g.restore(); feather('-60,-158 -84,-96 -94,-40 -97,10 -92,60 -78,112 -62,156', { n: 54, len: [10, 52], w: 9, dir: Math.PI, flat: 1 }).fill(g, I); brush(R9(174).map((q, i) => `${q},${(1 + 5 * Math.sin(Math.PI * i / 18)).toFixed(1)}`).join(' '), { rough: 0.8 }).fill(g, '#8a1812');
    for (let i = 7; i < 12; i++) { const a = i / 12 * TAU; line(g, [[Math.sin(a) * 149, -Math.cos(a) * 149, 6.5], [Math.sin(a) * 165, -Math.cos(a) * 165, 7]], I); if (i > 7 && i < 11) say(g, String(i), Math.sin(a) * 131, -Math.cos(a) * 131 + 2, 38, I); }
  }
  function paintClock(g, mode) {                                      // school issue, 1931. r 168. mode: one for each round, 3 and 4 for the small one in his office
    if (mode === 1) return eclipse(g); const moon = mode === 2 ? null : [TONES.COLD, null, null, TONES.DEAD, TONES.WARM][mode], face = moon ? moon.moon : mode === 1 ? C.hot : C.pale, I = mode > 2 ? INK : C.ink;
    dot(g, 5, 7, 184, 184, I); dot(g, 0, 0, 182, 182, I); dot(g, 0, 0, 176, 176, mode === 2 ? C.accent : mode === 3 ? '#4f463d' : mode === 1 ? '#3d1512' : C.deep); dot(g, 0, 0, 170, 170, I); dot(g, 0, 0, 164, 164, face);
    if (mode !== 2) { g.save(); g.beginPath(); g.arc(0, 0, 164, 0, TAU); g.clip(); seas(g, mode, moon ? moon.seas : '#8a1812', I); g.restore(); }
    for (let i = 1; i < 13; i++) { if (mode === 2 && i > 3 && i < 9) continue; const a = i / 12 * TAU; line(g, [[Math.sin(a) * 149, -Math.cos(a) * 149, 6.5], [Math.sin(a) * 165, -Math.cos(a) * 165, 7]], I); const on = mode === 1 && i > 0 && i < 9 ? '#4a120e' : I; if (on !== I) line(g, [[Math.sin(a) * 149, -Math.cos(a) * 149, 6.5], [Math.sin(a) * 165, -Math.cos(a) * 165, 7]], on); say(g, String(i), Math.sin(a) * 131, -Math.cos(a) * 131 + 2, 38, on); }
  }

  /* ================================================================ TOWER */
  function buildTower() {
    seed(166000); T = { sprites: [], pose: poise(steady(SUIT, SUIT_SPEED), 1), look: F.gaze(300) };
    const bake = (draw, box) => { const s = F.sprite(draw, box, { still: true }); T.sprites.push(s); return s; }; buildNight(bake); T.paws = [resting(T.sprites), resting(T.sprites)];
    const K = { ink: C.ink, pale: C.pale, wood: C.accent }; T.stamp = [bake((g) => woodOf(g, K), [-64, -72, 66, 56]), bake((g) => rubberOf(g, K, 'NO', 1), [-70, -86, 74, 10]), bake((g) => rubberOf(g, K, 'YES', 1), [-70, -86, 74, 10])];
    T.prints = [[DAY, -0.0011], [DUSK, 0.0024], [FILED, 0.0024]].map(([K, lens]) => {
      const wide = (y) => 1 + lens * y, bend = (x, y, q) => { q[0] = x * (1 + lens * y); q[1] = y; };
      return { K, lens, face: bake((g) => bare(g, K, wide, bend, 0), [-126, -112, 126, 160]), nose: bake((g) => nosed(g, K, bend), [-34, -26, 40, 76]), hair: bake((g) => parted(g, K, bend), [-140, -210, 140, 40]) };
    });
    T.plaque = [['#0c0c0c', '#8f7f5c', C.accent], ['#0c0c0c', '#5a4a30', '#a8824f'], ['#0c0c0c', '#8a1812', C.hot]].map((c) => bake((g) => plaque(g, c), [-62, -52, 58, 8]));
    T.suit = [0, 1, 2].map((m) => bake((g) => paintSuit(g, m), [-356, -240, 356, 98])); T.clock = [0, 1, 2].map((m) => bake((g) => paintClock(g, m), [-186, -186, 194, 194]));
    T.hairClock = blot('-146,-66! -176,-110 -168,-160 -118,-204 -44,-216! -34,-222! 40,-222 122,-204 170,-160 178,-108 148,-62! 140,-94 118,-122! 72,-143 10,-151 -44,-160! -62,-136 -104,-118 -132,-96!', { rough: 1, step: 6 });
    T.hairShine = all(['-22,-182,1 62,-186,15 142,-136,1', '-62,-190,1 -122,-176,10 -158,-128,1'], brush); T.hairPart = brush('-37,-218,3 -42,-190,6 -44,-158,2.4');
  }
  /* the same words as MR, and: from the shoulder, or where he has put it      spin the hands of the clock run wild, ring its bells
     blinds 0..1 he is a building, he has them      cuckoo 0..1 it has been in there all along */
  const SUIT = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, eye: 1.02, open: [0.48, 0.46], sq: [0.12, 0.16], slant: [-0.22, -0.22], iris: 0.72, wince: [0, 0], brow: [[4, -0.42], [7, -0.46]], gloom: 0, spro: 0,
      mouth: { w: 52, l: -11, r: -13, top: 3, open: 0, skew: 0, tooth: 10, low: 0, grit: 0, tongue: 0, lip: 6 },
      hand: [172, -96], wrist: 0.05, flip: 1, fingers: FIST, tie: 0, elbow: [270, 24], from: [150, -184], held: 1, see: 1, over: 0, gone: 0, knot: [0, 0, 0], grip: 0, drum: 1, sag: 0, lead: [0, 0, 0], spin: 0, ring: 0, blinds: 0, cuckoo: 0, cross: 0, bead: 0,
    },
    /* straightens a tie that was already straight */
    smug: (mt, t) => ({
      y: -6, turn: -0.07, open: [0.3, 0.26], sq: [0.7, 0.75], slant: [-0.1, -0.1], brow: [[13, -0.3], [17, -0.3]], mouth: { w: 60, l: -20, r: -22, top: 6, open: 0 },
      hand: [74, -54], wrist: -1.4 + Math.sin(t * 5) * 0.05, fingers: { curl: [0.5, 0.55, 0.6, 0.66], spread: 0.1, thumb: -0.3, tuck: 0.5, lean: 0 }, tie: 1, elbow: [282, -50], held: 0, knot: [Math.sin(t * 5) * 4, 0, Math.sin(t * 5) * 0.09],
    }),
    think: (mt, t) => ({
      x: -12, turn: 0.14, open: [0.62, 0.42], sq: [0, 0.15], slant: [-0.3, 0.1], lead: [-0.75, -0.6, 0.85], brow: [[15, -0.5], [1, 0.14]], mouth: { w: 32, l: 1, r: -4, top: 1, open: 0, skew: 0.7 },
      hand: [140, -112], wrist: -0.27 + Math.sin(t * 1.7) * 0.02, fingers: { curl: [Math.max(0, Math.sin(t * 2.4)) * 0.22, 0.86, 0.92, 0.96], spread: 0, thumb: -0.7, tuck: 0.3, lean: -0.05 }, elbow: [276, 24], held: 0, drum: 2.2,
    }),
    rattled: (mt, t) => ({
      y: -14, turn: -0.03, open: [1.25, 1.3], sq: [0, 0], slant: [-0.4, -0.4], iris: 0.34, brow: [[20, -0.5], [24, -0.55]], spro: 1, mouth: { w: 46, l: 2, r: 2, top: 1, open: 14, grit: 1, tooth: 9 },
      hand: [182, -132], wrist: 0.08 + Math.sin(t * 30) * 0.015, fingers: { curl: [0, 0, 0, 0], spread: 1.1, thumb: -1, tuck: 0, lean: 0 }, elbow: [276, 16], held: 0, grip: 1, drum: 0, spin: -1.6 * (1 - smooth(0, 0.5, mt)),
    }),
    /* the jaw goes down like an elevator with the cable cut */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.5, 1.2, mt) * 0.75, w = mt > 0.3 && !Stage.calm ? Math.sin(t * 36) : 0;
      return {
        x: -4 + w * 2, y: -6 - 10 * b, turn: -0.04 + w * 0.008, wince: [0, 0], open: [1.35, 1.3], sq: [0, 0], slant: [-0.6, -0.6], iris: 0.3, lead: [0, 0.75, 1], brow: [[30, -0.7], [34, -0.75]], mouth: { w: 34 + 5 * b, l: 9, r: 7, top: -6, open: (52 + 66 * b) * k + w * 2, grit: 0, tooth: 9, low: 7, tongue: 0.9, skew: 0 }, spro: 1,
        hand: [190, -150], wrist: 0.2, fingers: SHOCK, elbow: [280, 6], held: 0, knot: [6, 6 + 30 * b * k, 0.2], grip: 1, drum: 0, spin: 2, ring: b, cuckoo: b,
      };
    },
    /* the principal is not in. four fingers, though */
    dread: (mt, t) => ({
      y: -4, turn: 0.01, open: [1.28, 1.32], sq: [0, 0], slant: [-0.5, -0.5], iris: 0.32, brow: [[18, -0.6], [20, -0.6]], mouth: { w: 34, l: 6, r: 6, top: 1, open: 0 }, spro: 1, blinds: track(mt, [[0, 0], [0.1, 1, true]]),
      hand: [300, 300], wrist: 0, elbow: [380, 320], from: [460, 340], held: 0, grip: 1, drum: 0, spin: 0.2,
    }),
    /* one does not. a hand on the heart, or where it would be. not one floor of him moves */
    crossed: (mt, t) => {
      const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.55], [0.3, 0.44]]), w = Math.exp(-Math.max(0, mt - 0.08) * 7) * Math.sin(mt * 46) * (Stage.calm ? 0 : 1);
      return {
        x: 30 * j, y: 26 * j - 12, turn: 0.15 * j - 0.03, open: [1.3, 1.24], sq: [0, 0], slant: [-0.1, 0.25], iris: 0.5, cross: smooth(0.05, 0.16, mt), brow: [[28, -0.6], [2, 0.5]], mouth: { w: 24, l: 9, r: 11, top: -4, open: 9 * smooth(0.1, 0.22, mt), skew: 0.5, tooth: 6 }, spro: 1,
        hand: [132, -62 - 8 * w], wrist: -1.12 + 0.06 * w, flip: -1, fingers: { curl: [0.05, 0.02, 0.06, 0.14], spread: 0.62, thumb: -0.7, tuck: 0.2, lean: 0 }, elbow: [280, 0], held: 0, knot: [8 * j, 3, 0.16 * j + 0.1 * w], grip: 0.8, drum: 0,
      };
    },
    /* it is up there, and it is shaking */
    windup: (mt, t) => {
      const j = Stage.calm ? 0 : smooth(0, 0.7, mt);
      return {
        x: -8, y: 8, turn: 0.03, size: 1.05, open: [0.72, 0.74], sq: [0.3, 0.3], slant: [0.42, 0.42], iris: 0.46, brow: [[-7, 0.72], [-7, 0.72]], gloom: 1, mouth: { w: 56, l: -19, r: -20, top: 5, open: 17, grit: 1, tooth: 8 },
        hand: [172 + Math.sin(t * 41) * 1.4 * j, -150], wrist: 0.07, elbow: [280, -10], grip: 1, drum: 0, spin: 1,
      };
    },
    attack: (mt) => (Object.assign({
      x: track(mt, [[0, -8], [0.24, 6], [0.33, 14, 1], [1, 0]]), y: track(mt, [[0, 10], [0.24, -22], [0.33, 56, 1], [1, 6]]), size: track(mt, [[0, 1.05], [0.24, 0.98], [0.33, 1.22, 1], [1, 1.02]]), turn: track(mt, [[0, 0.03], [0.24, 0.07], [0.33, -0.05, 1], [1, 0]]),
      open: [1.15, 1.2], slant: [0.7, 0.7], iris: 0.46, brow: [[0, 0.8], [0, 0.8]], gloom: track(mt, [[0.2, 1], [0.34, 0]]), mouth: { w: 58, l: -16, r: -16, top: 0, open: track(mt, [[0, 17], [0.24, 28], [0.33, 48, 1], [1, 16]]), tooth: 12, low: 10, tongue: 0.8 },
      hand: track(mt, [[0, [172, -150]], [0.23, [198, -196]], [0.33, [142, -72 - ledge(39)], 1], [0.76, [144, -70 - ledge(39)]], [1.05, [172, -96]]]), wrist: track(mt, [[0, 0.07], [0.23, 0.46], [0.33, 3.08, 1], [0.76, 3.08], [1.05, 0.05]]), flip: track(mt, [[0.23, 1], [0.33, -1, 1], [0.76, -1], [1.05, 1]]), elbow: track(mt, [[0, [280, -10]], [0.23, [276, -90]], [0.33, [250, -214], 1], [0.76, [250, -212]], [1.05, [270, 24]]]),
      see: track(mt, [[0.2, 1], [0.32, 0, 1], [0.8, 0], [1, 1]]), over: mt > 0.27 && mt < 0.86 ? 1 : 0, grip: 1, drum: 0, spin: 1, ring: mt > 0.3 && mt < 0.7 ? 1 : 0,
    }, T.busy > 0 ? { over: 0, gone: mt > 0.24 && mt < 1 ? 1 : 0, flip: 1, see: 1, wrist: 0.2, hand: track(mt, [[0, [172, -150]], [0.05, [176, -130]], [0.22, [206, -700]], [0.98, [206, -700]], [1.17, [172, -96]]]), elbow: track(mt, [[0, [280, -10]], [0.05, [280, 6]], [0.22, [290, -560]], [0.98, [290, -560]], [1.17, [270, 24]]]) } : null)),
    /* he bends down to say it to your face */
    roar: (mt, t) => ({
      y: 60 + Math.sin(t * 27) * 2, turn: Math.sin(t * 4.5) * 0.03, size: 1.2, open: [0.95, 1], sq: [0.1, 0.1], slant: [0.6, 0.6], iris: 0.5, brow: [[2, 0.75], [2, 0.75]], mouth: { w: 60, l: -8, r: -8, top: -8, open: 48 + Math.sin(t * 23) * 5, tooth: 13, low: 11, tongue: 1 },
      hand: [182, -92], wrist: 0.1 + Math.sin(t * 10) * 0.15, fingers: SCOLD, elbow: [270, 40], held: 0, grip: 1, drum: 0, spro: 0.4, spin: 1, ring: 0.7,
    }),
    /* the building comes down. one hand stays up, and turns the thing round */
    dying: (mt, t, s) => {
      const k = inCubic((mt - (s.enraged > 0.7 ? 2.3 : 0.62)) / 1.7);
      return {
        x: track(mt, [[0, 0], [0.3, -14], [1.6, -26]]), y: track(mt, [[0, -14], [0.3, 0], [1.6, 26]]), turn: track(mt, [[0, 0], [0.4, -0.12], [1.9, -0.32]]), open: [lerp(1.25, 0, smooth(0.55, 1.25, mt)), lerp(1.3, 0, smooth(0.55, 1.15, mt))], sq: [0, 0], slant: [-0.6, -0.6], iris: 0.7, lead: [0.8, -0.1, smooth(0.1, 0.4, mt) * 0.9], brow: [[16, -0.85], [18, -0.85]],
        mouth: { w: 40, l: track(mt, [[0, 6], [1.5, -4]]), r: track(mt, [[0, 5], [1.5, -6]]), top: 2, open: 0 }, spro: 0.8, hand: [166 + Math.sin(t * 2) * 2, track(mt, [[0, 30], [0.3, -92, true], [3, -80]])], wrist: 0.02, elbow: [186, 80], from: [216, 260], grip: 1, drum: 0, sag: k * 420, ring: 1 - smooth(0.7, 1.1, mt), knot: [0, 0, 0.12],
      };
    },
  };
  const SUIT_SPEED = { hurt: 0.05, crossed: 0.05, dread: 0.08, attack: 0.08, rattled: 0.15, windup: 0.5, dying: 0.09, smug: 0.42, think: 0.42, roar: 0.22 };
  const BIG = { fill: C.pale, ink: C.ink, hi: C.pale };

  /* down here it is as wide as a street */
  const road = (y) => 12 + 66 * Math.pow(clamp((y + 116) / 196), 1.2);
  function bigTie(g, t, p) {
    const y0 = -118 + p.knot[1], w = (y) => Math.sin(t * 0.9 + y * 0.012) * 3 * clamp((y + 118) / 120) + p.knot[0] * (1 - clamp((y + 118) / 150)), side = (d, e) => { for (let i = 0; i <= 9; i++) { const k = d > 0 ? i / 9 : 1 - i / 9, y = lerp(y0, 84, k); g.lineTo(d * (road(y) + e) + w(y), y); } };
    g.fillStyle = C.ink; g.beginPath(); side(1, 5); side(-1, 4); g.fill(); g.fillStyle = T.st ? C.hot : C.deep; g.beginPath(); side(1, 0); side(-1, 0); g.fill();        // it is grey, like everything about him. It is only red when he is
    g.save(); g.beginPath(); side(1, 0); side(-1, 0); g.clip();
    for (const [y, h] of [[-88, 8], [-60, 13], [-22, 20]]) quad(g, C.ink, -80, y + road(y) * 0.36, 80, y - road(y) * 0.36 - 6, 80, y - road(y) * 0.36 - 6 + h, -80, y + road(y) * 0.36 + h);
    g.fillStyle = C.ink; g.beginPath(); for (let i = 0; i <= 9; i++) { const y = lerp(y0, 84, i / 9); g.lineTo(road(y) * 0.8 + w(y), y); } g.lineTo(120, 84); g.lineTo(60, y0); g.fill(); g.restore();
    knot(g, p);
  }
  const knot = (g, p) => at(g, p.knot[0], -118 + p.knot[1], p.knot[2], 1, () => { quad(g, C.ink, -27, -22, 27, -22, 19, 16, -18, 16); quad(g, T.st ? C.hot : C.deep, -22, -18, 22, -18, 14, 12, -14, 12); quad(g, C.ink, 8, -19, 24, -19, 16, 13, 4, 13); });
  /* the dark side of a sleeve. the whole arm decides which one it is: asked point by point it would change its mind at the elbow */
  function dusk(g, s, N, off) { const d = N.reduce((a, v) => a + v[0] * 0.6 + v[1] * 0.8, 0) > 0 ? 1 : -1; g.beginPath(); for (const [k, i0, i1, e] of [[off, 0, s.length, 1], [0.75, s.length - 1, -1, -1]]) for (let i = i0; i !== i1; i += e) g.lineTo(s[i][0] + N[i][0] * k * s[i][2] * d, s[i][1] + N[i][1] * k * s[i][2] * d); g.closePath(); g.fillStyle = C.ink; g.fill(); }
  /* Across, the window ends below the elbow that rests on his armchair: one would see where the cloth is cut off. There the sleeve goes on until it is out of sight; an elbow that is up in the air stays an elbow */
  const below = (q) => { const [a, b] = q, v = Stage.view, k = v.side && a[1] > b[1] ? smooth(-32, -8, a[1]) * Math.max(0, v.b + 60 - a[1]) / Math.max(24, a[1] - b[1]) : 0; return k ? [[a[0] + (a[0] - b[0]) * k, a[1] + (a[1] - b[1]) * k, a[2]], b, q[2]] : q; };
  const greySleeve = (g, q, round) => { const k = cloth(); tube(g, q, k[0], { w: [2.4, 6], blunt: 0.2, round, ink: C.ink, inside: (c, a, N) => { dusk(c, a, N, 0.16); pins(c, a, N, k[1], [-0.32, -0.1]); if (T.st) pins(c, a, N, k[4], [-0.47]); } }); };
  const bigCuff = (c) => { P.cuff.draw(c, C.pale, C.ink); P.cuff.within(c, () => quad(c, C.ink, 18, -30, 50, -30, 50, 30, 24, 30)); dot(c, 6, 0, 6.5, 6.5, C.ink); dot(c, 6, 0, 4, 4, C.hot); };

  /* Across, your page begins where his stamp would still go on: there he holds it a hand's breadth closer */
  const closer = (k) => (Stage.view.side ? -20 * (1 - clamp(k)) : 0);
  function rightArm(g, t, s, p, drawn) { g.save(); g.translate(closer(p.tie), 0); stampArm(g, t, s, p, drawn); g.restore(); }
  function stampArm(g, t, s, p, drawn) {
    const K = { ink: C.ink, pale: C.pale, wood: C.accent }, q = p.tie > 0.01 ? tied(t, s, p) : null; P.cuffAt = bigCuff; loose(T, g, t, s, p, 1.02, K);
    reach(g, t, { ...p, hand: atTie(q, p), wrist: p.wrist + (p.held && !p.over ? swing(t * 1.4) * 0.03 : 0) }, DUSK, BIG, { drawn, from: p.from, thick: 96, s: 1.02, sleeve: (q) => greySleeve(g, below(q), true), prop: p.held > 0.5 ? () => sign(g, K, s, p) : null, hand: p.tie > 0.5 ? (x, y) => straighten(g, p, q, x, y) : null });
  }
  /* straightening it: his fingers go round the tie below the knot, and the thumb is up on the knot and moves it. When the tie is a pendulum there is no knot to be seen, and he has it a little further down */
  const TIED = 0.9;
  function tied(t, s, p) {
    if (s.enraged > 0.74) { const a = tock(t, s, 0); return { a: a * 0.6, x: p.knot[0] - Math.sin(a) * 55, y: -92 + p.knot[1] + Math.cos(a) * 55, r: 23, draw: (g) => pendulum(g, t, s, p, 0) }; }
    return { a: p.knot[2], x: p.knot[0] * 0.7 + Math.sin(t * 0.9 - 0.8), y: -68 + p.knot[1], r: 24, draw: (g) => bigTie(g, t, p) };
  }
  function straighten(g, p, q, x, y) {
    const c = Math.cos(q.a), d = Math.sin(q.a), u = (x - q.x) / TIED, v = (y - q.y) / TIED;
    at(g, q.x, q.y, q.a, TIED, () => F.hold.shaft(g, BIG, { r: q.r, slim: 0.92, thumb: 'up', wrist: [u * c + v * d, v * c - u * d] }, () => { g.save(); g.beginPath(); g.rect(-q.r - 8, -25, q.r * 2 + 16, 53); g.clip(); g.scale(1 / TIED, 1 / TIED); g.rotate(-q.a); g.translate(-q.x, -q.y); q.draw(g); g.restore(); }));
  }
  const atTie = (q, p) => (q ? F.mix(p.hand, [q.x + 72, q.y + 14], clamp(p.tie)) : p.hand);

  /* ---- phase two: what is filed in him */
  /* his mouth is a drawer too. the handle is a handle: a second smile under the first one looks like a second mouth */
  function jawDrawer(g, t, p, talk) {
    const w = 72, d = 9 + Math.sin(t * 1.1) * 2 + (p.mouth.open + talk) * 0.95, y = 104 + d, I = C.ink, skew = (p.mouth.skew || 0) * 8;
    quad(g, I, -w - 6, 72, w + 14, 72, w + 14 + skew, y + 58, -w - 9 + skew, y + 58); quad(g, C.hot, -w + 4, 82, w - 4, 82, w - 2, y + 8, -w + 2, y + 8); quad(g, I, w - 26, 81, w, 81, w, y + 9, w - 26 - d * 0.22, y + 9);        // it has a side, and the side is in the dark
    for (let i = 0; i < 9; i++) { const x = -w + 9 + i * 16; quad(g, C.pale, x - 6.6, 77, x + 6.6, 77, x + 5.6, 91 + (i % 2), x - 5.6, 91 + (i % 2)); }
    for (let i = 0; i < 6; i++) { const x = -52 + i * 21 + skew, h = 11 + (i * 5) % 9 + Math.sin(t * 2 + i) * 1.4; quad(g, I, x - 13, y + 6, x - 12, y - h - 3, x + 8, y - h - 3, x + 11, y + 6); quad(g, i % 2 ? C.pale : C.accent, x - 10, y + 6, x - 9.4, y - h, x + 5.6, y - h, x + 8, y + 6); }
    quad(g, I, -w - 4 + skew, y - 4, w + 5 + skew, y - 4, w + 10 + skew, y + 56, -w - 8 + skew, y + 56); quad(g, C.accent, -w + skew, y, w + skew, y, w + 4 + skew, y + 49, -w - 4 + skew, y + 49); quad(g, I, 48 + skew, y - 1, w + 3 + skew, y - 1, w + 7 + skew, y + 50, 40 + skew, y + 50);
    quad(g, I, -29 + skew, y + 4, 27 + skew, y + 4, 27 + skew, y + 26, -29 + skew, y + 26); quad(g, C.pale, -26 + skew, y + 7, 24 + skew, y + 7, 24 + skew, y + 23, -26 + skew, y + 23); quad(g, I, -19 + skew, y + 12, 6 + skew, y + 12, 6 + skew, y + 15, -19 + skew, y + 15); quad(g, I, -19 + skew, y + 17.5, 15 + skew, y + 17.5, 15 + skew, y + 19.5, -19 + skew, y + 19.5);
    quad(g, I, -36 + skew, y + 30, 34 + skew, y + 30, 32 + skew, y + 43, -34 + skew, y + 43); quad(g, C.deep, -31 + skew, y + 33, 29 + skew, y + 33, 28 + skew, y + 37, -30 + skew, y + 37);
  }

  /* ---- phase three: the clock. it was his face the whole time */
  const minute = (s) => lerp(-0.42, -0.06, clamp(1 - s.hp * 3)) ;      // four minutes to three, and then less
  function clockHead(g, t, s, p, see, o) {
    const I = C.ink, tick = Math.floor(t), snap = o.still ? 1 : outBack((t - tick) / 0.14), rg = p.ring * (s.calm ? 0.2 : 1), dead = s.mood === 'dying' ? s.moodT : -1;
    for (const d of [-1, 1]) at(g, d * 206 + Math.sin(t * 70 + d) * 4 * rg, -24 + Math.cos(t * 63) * 4 * rg, 0, 1, () => {        // the ears are fire bells. they ring
      dot(g, 2, 3, 42, 43, I); dot(g, 0, 0, 38, 38, C.accent); quad(g, I, 10, -36, 30, -24, 38, 0, 30, 24, 10, 37, 20, 0); dot(g, 0, 0, 24, 24, I); dot(g, 0, 0, 20, 20, C.accent); dot(g, 0, 0, 9, 9, I); dot(g, -2, -2, 4, 4, C.pale); line(g, [[-20, -24, 1], [-29, -10, 5], [-30, 6, 1]], C.pale);
      if (rg > 0.3) for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.6 + (d < 0 ? Math.PI : 0), q = 50 + 8 * ((t * 14 + i) % 2 | 0); line(g, [[Math.cos(a) * q, Math.sin(a) * q, 1], [Math.cos(a) * (q + 20), Math.sin(a) * (q + 20), 6]], C.pale); }
    });
    T.clock[2].draw(g);
    // teeth 8 to 4
    const op = Math.max(0, p.mouth.open - 6) * (p.mouth.grit > 0.5 ? 0.3 : 1) + o.talk, W0 = 130, U = (k) => 34 + (34 - op * 0.42) * (1 - k * k) - Math.max(0, -p.mouth.l - 8) * 0.5 * k * k, Hh = (k) => (62 + op * 0.72) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(k), 4)), 0.55);
    const gum = (e) => { g.beginPath(); for (let i = 0; i <= 16; i++) { const k = -1 + i / 8; g.lineTo(k * (W0 + e), U(k) - e); } for (let i = 16; i >= 0; i--) { const k = -1 + i / 8; g.lineTo(k * (W0 + e), U(k) + Hh(k) + e); } g.closePath(); g.fill(); };
    g.fillStyle = I; gum(7); line(g, [[-W0 - 12, U(1) - 14, 1], [-W0 - 9, U(1) + 2, 6], [-W0 + 2, U(1) + 14, 1]], I); line(g, [[W0 + 12, U(1) - 14, 1], [W0 + 9, U(1) + 2, 6], [W0 - 2, U(1) + 14, 1]], I);
    g.save(); g.beginPath(); for (let i = 0; i <= 16; i++) { const k = -1 + i / 8; g.lineTo(k * W0, U(k)); } for (let i = 16; i >= 0; i--) { const k = -1 + i / 8; g.lineTo(k * W0, U(k) + Hh(k)); } g.closePath(); g.clip();
    const bird = p.cuckoo > 0.02; if (op > 6 && !bird) dot(g, 0, 112 + op * 0.7, 84, 12 + op * 0.4, C.hot);        // a tongue, and the dark behind it. no lower teeth: red with a white row in it is a second mouth
    const th = op > 6 ? 0.62 - op * 0.004 : 1; for (let i = 0; i < 5; i++) { const a = -1 + i * 0.4 + 0.02, b = a + 0.36, m = (a + b) / 2, H1 = Hh(m) * th, mx = m * W0 * (Math.abs(m) > 0.7 ? 0.965 : 1); quad(g, C.pale, a * W0, U(a) - 2, b * W0, U(b) - 2, b * W0 - 1, U(b) + H1, a * W0 + 1, U(a) + H1); const sz = (op > 6 ? 30 : 36) * (Math.abs(m) > 0.7 ? 0.9 : 1), ty = U(m) + H1 * 0.5; if (i === 1) line(g, [[mx - sz * 0.27, ty - sz * 0.3, 5], [mx + sz * 0.27, ty - sz * 0.33, 6, 1], [mx + sz * 0.02, ty + sz * 0.05, 5.5], [mx - sz * 0.08, ty + sz * 0.38, 6]], I); else say(g, String(8 - i), mx, ty, sz, I); }
    g.restore();
    // two winding holes
    const wildEye = s.calm ? 0 : p.spin;
    [-1, 1].forEach((d, i) => {
      const x = d * 62, y = -36, r = 38, op1 = p.wince[i] > 0.5 ? 0 : clamp(p.open[i] * 1.25 + o.wide, 0, 1.2) * (1 - o.shut);
      dot(g, x, y, r + 3, r + 3, I); if (op1 < 0.12) { dot(g, x, y, r - 3, r - 3, C.deep); if (p.wince[i] > 0.5) { line(g, [[x - d * 28, y - 16, 2], [x + d * 22, y, 8, 1], [x - d * 28, y + 16, 2]], I); } else line(g, [[x - 32, y + 2, 2], [x, y + 13, 7], [x + 32, y + 2, 2]], I); return; }
      const q = 15 * lerp(0.7, 1.15, p.iris), ex = x + lerp(see.x * 17, d * -23, p.cross), ey = y + 3 + lerp(see.y * 15, 9, p.cross); dot(g, ex, ey, q + 5, q + 5, C.accent); dot(g, ex, ey, q + 1, q + 1, C.hot); at(g, ex, ey, wildEye * t * 3, q / 15, () => quad(g, I, -7, 0, 0, -7, 7, 0, 0, 7)); dot(g, ex - q * 0.4, ey - q * 0.5, 3, 3, C.pale);
      g.save(); g.beginPath(); g.arc(x, y, r - 1, 0, TAU); g.clip(); const top = y - r + (1 - Math.min(1, op1)) * r * 1.15, a = p.slant[i] * d * -14; quad(g, I, x - 50, y - 60, x + 50, y - 60, x + 50, top - a + 4, x - 50, top + a + 4); quad(g, C.deep, x - 50, y - 60, x + 50, y - 60, x + 50, top - a, x - 50, top + a); quad(g, I, x - 50, y + r - p.sq[i] * 16, x + 50, y + r - p.sq[i] * 16, x + 50, y + 60, x - 50, y + 60); g.restore();
      slab(g, x, y - 30, { up: p.brow[i][0], ang: p.brow[i][1] }, -d, 1.25, I);
    });
    // a pair of hands
    const wild = p.spin * (s.calm ? 0 : 1), base = minute(s), late = dead >= 0 ? track(dead, [[0, base], [0.12, 0, true], [1.1, 0], [1.9, 2.6]]) : wild > 0 ? base + (wild > 0.9 ? (t * 7) % TAU : 0.5) : base + wild + o.lean * 0.05, hour = dead >= 0 ? track(dead, [[1.1, Math.PI / 2], [1.8, 3.6]]) : Math.PI / 2 - 0.05 + (wild > 0.9 ? (t * 0.58) % TAU : 0);
    at(g, 0, 8, hour, 1, () => { quad(g, C.pale, -9, 14, 9, 14, 13, -50, 0, -80, -13, -50); quad(g, I, -6, 16, 6, 16, 10, -50, 0, -76, -10, -50); }); at(g, 0, 8, late, 1, () => { quad(g, C.pale, -8, 18, 8, 18, 9, -92, 0, -122, -9, -92); quad(g, I, -5, 20, 5, 20, 6, -92, 0, -117, -6, -92); });
    if (dead < 1) at(g, 0, 8, (tick + snap - 1) / 60 * TAU + 3.6, 1, () => { quad(g, C.hot, -2.4, 34, 2.4, 34, 1.2, -128, -1.2, -128); dot(g, 0, 30, 7, 7, C.hot); }); dot(g, 0, 8, 12, 12, I); dot(g, 0, 8, 7, 7, C.hot);
    if (p.bead > 0.1) at(g, -36, -46, 0, 1.25, () => sweat(g, t, p, DUSK), 1.25);
    // the hair stayed. Off his forehead, curl and all: the 12 and the 1 are there
    const lift = p.spro * 10 + rg * Math.abs(Math.sin(t * 30)) * 4; g.save(); g.translate(0, -lift); T.hairClock.fill(g, I); T.hairShine.fill(g, C.deep); T.hairPart.fill(g, C.pale); at(g, -40, -206, -1.5 - p.spro * 1.6 + Math.sin(t * 1.1) * 0.05, 1, () => line(g, [[0, -6, 2], [26, 10, 5], [30, 34, 4], [18, 46, 1]], I)); g.restore();
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-62, -36, 36], [62, -36, 36]], mouth: [0, 40, 74], chin: [0, 142 + op * 0.7], brow: [0, -88, 70], top: [0, -118, 96, 46], k: 1.55 });
  }
  /* tick, tock. it is still a tie */
  function tock(t, s, lean) { const n = Math.floor(t), u = outBack(clamp((t - n) / 0.22)); return lerp(n % 2 ? -1 : 1, n % 2 ? 1 : -1, u) * 0.27 * (1 - lean) * (s.mood === 'dying' ? Math.max(0, 1 - s.moodT * 0.8) : 1); }
  function pendulum(g, t, s, p, lean) {
    const a = tock(t, s, lean);
    at(g, p.knot[0], -92 + p.knot[1], a, 1, () => { quad(g, C.ink, -16, -8, 16, -8, 34, 96, 0, 128, -34, 96); quad(g, C.hot, -11, -8, 11, -8, 28, 94, 0, 120, -28, 94); quad(g, C.ink, 7, -9, 13, -9, 31, 95, 0, 124, 14, 88); for (let i = 0; i < 4; i++) { const y = 14 + i * 24, w = 12 + i * 5; quad(g, C.ink, -w, y + w * 0.3, w, y - w * 0.3, w, y - w * 0.3 + 8 + i, -w, y + w * 0.3 + 8 + i); } });
    quad(g, C.ink, -28, -112, 28, -112, 20, -76, -20, -76); quad(g, C.hot, -22, -108, 22, -108, 15, -80, -15, -80); quad(g, C.ink, 8, -109, 24, -109, 17, -79, 4, -79);
  }

  function boss(g, t, s) {
    const e = s.enraged, late = e > 0.74, files = e > 0.22, down = clamp((e - 0.5) / 0.24), st = (T.st = late ? 2 : files ? 1 : 0);
    const p = T.pose(s, t), calm = s.calm ? 0 : 1, lean = leanAt(t, s, T), sigh = sighAt(t, s, T), blow = s.hurt * s.hurt, breath = Math.sin(t * 1.1), talk = s.talk * 14 * Math.abs(Math.sin(t * 11));
    g.save(); behind(g); g.translate(noise1(t * 40, 6) * 12 * blow * calm, p.sag - blow * 7);
    if (p.sag > 1) { g.translate(0, 80); g.rotate(-0.0004 * p.sag); g.translate(0, -80); }
    if (!late) at(g, 0, -250 + breath * 1.2, 0, 1, () => { if (st && Stage.view.r < 250) { g.translate(14, 0); g.scale(0.88, 0.88); } T.clock[st].draw(g); clockHands(g, t, s, st); });        // on a small window it makes room for those in the drawers
    const hx = p.x + swing(t) * 2 * (1 - lean), hy = -262 + p.y - breath * 1.5 * (1 - lean) + sigh * 9 + lean * 44 - s.beat * 3, size = 0.93 * p.size * (1 + lean * 0.24) * (1 - blow * 0.04), see = T.look(s, t, hx, late ? hy + 30 : hy);
    const eyes = { x: lerp(lerp(see.x, p.lead[0], p.lead[2]), 0, lean), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.5, lean) }, shut = lean > 0.1 || s.mood === 'dread' || s.mood === 'hurt' || s.mood === 'crossed' ? 0 : Math.max(F.blink(t, 5.6), sigh * SLIT, blow > 0.5 && s.mood !== 'dying' ? 1 : 0);
    const man = () => {
      const m = { ...p.mouth }; m.w += 16 * lean; m.l -= 12 * lean; m.r -= 12 * lean; m.open += lean * 4 * (files ? 5 : 0);
      at(g, hx, hy + inCubic(down) * 260, p.turn + swing(t) * 0.01 * (1 - lean), size, () => {
        head(g, t, { ...p, mouth: files ? { ...m, open: 0 } : m, open: [p.open[0] + lean * 0.5, p.open[1] + lean * 0.52], iris: p.iris * (1 - lean * 0.3) }, files ? FILED : DUSK, { lens: 0.0024, shut, sproing: p.spro, talk: files ? 0 : talk, see: eyes, mouthless: files, top: [0, -60, 66, 40] });
        if (files) { jawDrawer(g, t, { ...p, mouth: m }, talk); if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[EYE[0][0], 2, 28], [EYE[1][0], 3, 28]], mouth: [0, 84, 46], chin: [0, 170 + m.open * 0.9], brow: [0, -58, 58], top: [0, -60, 66, 40] }); }
      });
    };
    if (!files) {                                                     // light from the upper left: his head lies across the clock face like a building across a street
      g.save(); g.beginPath(); g.arc(0, -250 + breath * 1.2, 165, 0, TAU); g.clip(); const bend = (x, y, o) => { o[0] = x * (1 + 0.0024 * y); o[1] = y; };
      at(g, hx + 27, hy + 13, p.turn, size, () => { H.hair.fill(g, C.ink, bend); H.face.black(g, C.ink, bend); at(g, 80, 6, 0, -1, () => H.ear.black(g, C.ink), 1); }); g.restore();
    }
    if (down > 0 && !late) man();                                     // into his own collar, like a tortoise
    greySleeve(g, root(s, TALL), lies(s) > 0); at(g, 0, 84, 0, 1 + lean * 0.05, () => { g.translate(0, -84 + breath * 1.6 + sigh * 4); T.suit[st].draw(g); if (!late) bigTie(g, t, p); else pendulum(g, t, s, p, lean); }, 1 + breath * 0.004 + lean * 0.05);
    T.busy = Math.max(0, (T.busy || 0) - 1); const arm = p.over < 0.5 && s.mood !== 'dying' && (!T.busy || (s.mood === 'attack' && !p.gone)); if (arm || (p.over >= 0.5 && s.mood !== 'dying')) shoulder(g, p, C.ink, p.from, 96, cloth()[3]);        // he has two, and one of them is stamping your page (see attack)
    if (!late) { if (down <= 0) man(); } else {
      const pop = outBack((e - 0.74) / 0.22), CLOCK = -222 + clamp(Stage.view.t + 340, 0, 28);      // on a short phone he sits a little lower, or the bar at the top cuts his 12 in half
      at(g, hx, CLOCK + (p.y * 0.72) + sigh * 6 - breath * 1.4 + lean * 26 - s.beat * 5, p.turn * 0.8 + swing(t) * 0.02 * (1 - lean), 0.8 * lerp(0.86, 1, pop) * (1 + (p.size - 1) * 0.8 + lean * 0.12) * (1 - blow * 0.05), () => clockHead(g, t, s, p, eyes, { shut, wide: lean * 0.7, lean, still: lean > 0.15, talk }));
      if (p.cuckoo > 0.02) cuckoo(g, t, hx, CLOCK + p.y * 0.72 + 86, p.cuckoo * outBack(clamp(s.moodT / 0.09)) * (1 - 0.35 * smooth(0.6, 1.2, s.moodT)));
    }
    if (p.blinds > 0.02) blinds(g, t, hx, late ? -238 : hy + 2, p.blinds, late ? 1.2 : 1);
    g.restore(); onDesk(g, t, s, st, p); g.save(); behind(g); g.translate(noise1(t * 40, 6) * 12 * blow * calm, p.sag - blow * 7); if (arm) rightArm(g, t, s, p, true); g.restore();
    if (s.mood === 'dying' && p.over < 0.5) { g.save(); behind(g); rightArm(g, t, s, p); g.restore(); }        // this does not go down with the ship
  }
  /* on his desk: what it says about him, and the fish. He still has both when he has nothing else */
  function onDesk(g, t, s, st, p) {
    const v = Stage.view, x = v.side ? 104 : 116, jump = s.hurt * s.hurt * (s.calm ? 0 : 1), fear = Math.max(p.fish || 0, [0, 0.6, 1][st], s.hurt); if (!v.side) at(g, -106, -12 - jump * 9, jump * 0.12, 1, () => T.plaque[st].draw(g));
    at(g, x, -11 - jump * 12, jump * -0.08 + (st === 2 ? Math.sin(t * 27) * 0.006 * (s.calm ? 0 : 1) : 0), 0.82, () => tank(g, t, P.tank, FISHES[st], { fear, slosh: Math.max(jump, st === 2 ? 0.35 : 0), sigh: 0 }));
  }
  function clockHands(g, t, s, st) { const I = st === 1 ? '#8a1812' : C.ink, a = lerp(-2.4, -0.42, clamp((1 - s.hp) * 1.5)); at(g, 0, 0, Math.PI / 2 - 0.2, 1, () => quad(g, I, -7, 0, 7, 0, 10, -78, 0, -112, -10, -78)); at(g, 0, 0, a, 1, () => quad(g, I, -5, 0, 5, 0, 6, -120, 0, -146, -6, -120)); const n = Math.floor(t); at(g, 0, 0, (n + outBack((t - n) / 0.14)) / 60 * TAU, 1, () => quad(g, st ? C.pale : C.hot, -2, 0, 2, 0, 1.4, -150, -1.4, -150)); }
  /* he is a building: slats, a cord, and a gap exactly as wide as two eyes */
  function blinds(g, t, x, y, k, z) {
    const W2 = 150 * z, top = -132 * z, bot = lerp(top, 152 * z, k), gap = 25 * z * smooth(0.8, 1, k), cx = 0, part = (u, d) => gap * Math.exp(-Math.pow((u - cx) / (72 * z), 4)) * Math.exp(-Math.abs(d) / (34 * z)) * Math.sign(d), step = 17 * z, X = [-1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1].map((q) => q * W2);
    at(g, x + Math.sin(t * 31) * 0.8, y, 0, 1, () => {
      const row = []; for (let v = top; v < bot; v += step) row.push(v + (v >= 0 ? 3 * z : 0)); const up = row.filter((v) => v < 0), dn = row.filter((v) => v >= 0), last = up[up.length - 1], first = dn[0];
      const edge = (v, d) => X.map((u) => [u, v + part(u, v || d) + (v < 0 ? step * 0.5 : -step * 0.5)]);
      g.fillStyle = C.ink; if (up.length) { g.beginPath(); g.moveTo(-W2 - 7, top - 20 * z); g.lineTo(W2 + 7, top - 20 * z); edge(last, -1).reverse().forEach((q) => g.lineTo(q[0] + (Math.abs(q[0]) > W2 - 1 ? Math.sign(q[0]) * 7 : 0), q[1] + 3)); g.closePath(); g.fill(); }
      if (dn.length) { g.beginPath(); edge(first, 1).forEach((q) => g.lineTo(q[0] + (Math.abs(q[0]) > W2 - 1 ? Math.sign(q[0]) * 7 : 0), q[1] - 3)); g.lineTo(W2 + 7, bot + 4); g.lineTo(-W2 - 7, bot + 4); g.closePath(); g.fill(); }
      for (const v of row) for (const [a, b, col] of [[-6.4, 6.4, C.pale], [2.4, 6.4, C.deep]]) { g.beginPath(); X.forEach((u) => g.lineTo(u, v + part(u, v || 1) + a * z)); X.slice().reverse().forEach((u) => g.lineTo(u, v + part(u, v || 1) + b * z)); g.closePath(); g.fillStyle = col; g.fill(); }
      quad(g, C.accent, -W2 - 4, top - 16 * z, W2 + 4, top - 16 * z, W2 + 4, top - 6 * z, -W2 - 4, top - 6 * z); for (const [w, col] of [[8, C.ink], [3.4, C.hot]]) line(g, [[-W2 * 0.86, top, w], [-W2 * 0.88 + Math.sin(t * 5) * 3, 60 * z, w]], col); dot(g, -W2 * 0.88 + Math.sin(t * 5) * 3, 66 * z, 5, 8, C.ink); dot(g, -W2 * 0.88 + Math.sin(t * 5) * 3, 66 * z, 3, 6, C.hot);
      if (gap > 6) { const z2 = z * smooth(6, 25 * z, gap); for (const [q, w] of [[[[88, 0], [80, 13], [73, 38]], 17], [[[106, 1], [101, 15], [94, 45]], 18], [[[123, 2], [121, 16], [114, 43]], 17], [[[139, 4], [139, 15], [134, 34]], 15]]) {        // out of the dark, over the slat and down: the hand is where he is, behind it
        tube(g, q.map((v, i) => [v[0] * z, v[1] * z2, w * (i === 1 ? 1.12 : 1) * lerp(1, z, 0.5)]), C.pale, { w: [2, 5], ink: C.ink, blunt: 1.1, round: 1 }); } }
    });
  }
  /* it goes off every hour. it has never gone off like this. A bird: the beak at one end, the tail at the other, and it hangs on a spring */
  function cuckoo(g, t, x, y, k) {
    const X = x + 44 * k, Y = y + 26 + 54 * k + Math.sin(t * 29) * 3 * k, z = 0.6 + 0.5 * k, A = [x - 20, y - 22], B = [X - 14 * z, Y - 14 * z], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, q = [], n = 5 * 12; for (let i = 0; i <= n; i++) { const u = i / n, a = u * 5 * TAU, w = 15 * z * Math.min(1, u * 8), h = 7 * z; q.push([A[0] + dx * u - dy / l * Math.sin(a) * w + dx / l * Math.cos(a) * h, A[1] + dy * u + dx / l * Math.sin(a) * w + dy / l * Math.cos(a) * h]); }
    g.lineJoin = g.lineCap = 'round'; for (const [w, c] of [[10 * z, C.ink], [4.6 * z, C.accent]]) { g.beginPath(); q.forEach((v) => g.lineTo(v[0], v[1])); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
    at(g, X, Y, 0.06 + Math.sin(t * 29 + 1) * 0.08, z, () => {
      T.bird = T.bird || (seed(168800), { body: form('-46,-2 -30,-14 -10,-24 -2,-42 18,-55 42,-50 52,-32 48,-12 40,8 20,26 -8,30 -32,20 -47,8', { w: [2.6, 6.4], rough: 0.5 }), tail: ['-36,-8! -62,-34 -92,-46! -94,-32 -70,-14 -38,4!', '-38,0! -70,-12 -104,-10! -102,4 -72,8 -38,10!', '-36,4! -62,16 -88,32! -78,42 -52,30 -28,18!'].map((f) => form(f, { w: [2.4, 5.4], rough: 0.4 })), beak: form('40,-52! 74,-47 106,-34! 82,-30 62,-26! 78,-20 90,-9! 66,-6 40,-10!', { w: [2.4, 5.4], rough: 0.4 }), wing: brush('-34,-7,1 -14,-14,4 6,-10,5.4 13,3,5.6 4,15,5 -14,17,3.6 -30,12,1', { rough: 0.3 }) });
      T.bird.tail.forEach((f) => f.draw(g, C.hot, C.ink)); T.bird.beak.draw(g, C.accent, C.ink); T.bird.body.draw(g, C.hot, C.ink); T.bird.wing.fill(g, C.ink); dot(g, 27, -34, 14.6, 15.6, C.ink); dot(g, 27, -34, 11.4, 12.4, C.pale); dot(g, 31, -31, 4.4, 4.4, C.ink);
    });
  }
  function bossHand(g, t, s) {
    const p = T.pose(s, t); hold(g, t, s, { ...p, sag: 0 }, { ...TALL, skin: BIG, paw: T.paws[1], tone: T.st || 0, sleeve: greySleeve, cuff: bigCuff });
    if (p.over >= 0.5) rightArm(g, t, s, p, s.mood !== 'dying');
  }
  /* the blinds come down */
  function shutter(g, k, layer) { const v = Stage.view, n = 11, h = (v.b - v.t + 40) / n; g.save(); g.beginPath(); for (let i = 0; i < n; i++) g.rect(-900, v.t - 20 + i * h, 1800, h * clamp(k * 1.6 - i * 0.06)); g.clip(); lay(g, layer); g.restore(); }
  /* and then the walls: what stood there falls out of the picture, slab by slab, and behind it there is nothing */
  function collapse(g, k, layer) { const v = Stage.view; T.slab.forEach((q, i) => { const u = clamp((k - [0.1, 0.3, 0.5, 0.22, 0][i]) / 0.5), d = 640 * u * u; if (u >= 1) return; g.save(); g.translate((i - 2) * 26 * u, d); q.clip(g); layer.draw(g, (i - 2) * 26 * u * v.s, d * v.s); g.restore(); }); }
  function world(g, t, s) {
    const e = s.enraged, calm = s.calm ? 0.25 : 1; if (L.mid.dirty && (e > 0 || s.hp < 0.8)) { L.mid.paint(); T.suit[1].bake(); T.clock[1].bake(); T.sheet.forEach((q) => q.bake()); } if (L.late.dirty && (e > 0.5 || s.hp < 0.45)) { L.late.paint(); T.suit[2].bake(); T.clock[2].bake(); T.wreck.forEach((q) => q.bake()); }        // pictures for later are painted in a quiet moment before
    if (e < 0.3) { lay(g, L.sky); corridor(g, t, s); if (e > 0) shutter(g, e / 0.3, L.mid); }
    else if (e <= 0.5) lay(g, L.mid);
    else { lay(g, L.late); adrift(g, t, smooth(0.55, 0.95, e)); if (e < 0.9) collapse(g, (e - 0.5) / 0.4, L.mid); }
    if (e > 0.22 && e < 0.62) cabinet(g, t, s, e);
    if (e > 0.3) papers(g, t, e > 0.6 ? 9 : 3, (e > 0.6 ? 0.3 : 0.07) * calm);
  }

  /* ================================================================ STAMP
     page space. He has two hands and one of them is on your page already, so the other one does all the stamping. SUIT.attack takes it up and out of the picture, here it comes down again. Without a page
     (portraits) it lands on the edge of the desk instead */
  const STRIKE = { shadow: 0.05, hit: 0.36, step: 0.07, hold: 0.22, away: 0.24 };
  const attack = {
    dur: 1.12, hit: 0.42,
    draw(g, p, a) {
      const u = p * this.dur, n = a.cells.length; if (!n) return; if (T) T.busy = 3;
      const step = n < 2 ? 0 : Math.min(STRIKE.step, 0.24 / (n - 1)), at0 = (i) => STRIKE.hit + i * step, top = a.from.y, cells = a.cells.slice().sort((q, w) => q.y - w.y || q.x - w.x), end0 = at0(n - 1);
      cells.forEach((c, i) => {                                      // where it is going to land, and the print
        const h = at0(i), v = u - h, z = c.size / 88; if (v < 0) { if (u > STRIKE.shadow) { const q = clamp((u - STRIKE.shadow) / (h - STRIKE.shadow)), r = c.size * lerp(0.2, 0.56, q * q); dot(g, c.x, c.y + r * 0.1, r, r * 0.8, C.ink); } return; }
        const end = clamp((u - 0.86) / 0.22), k = v < 0.05 ? 1.25 : 1; if (end >= 1) return;
        if (v < 0.34) { const q = 1 - v / 0.34; blast(g, c, 1.05 + 0.25 * outCubic(v / 0.2), q, i + 3); }
        at(g, c.x, c.y, -0.16 + i * 0.13, z * k * (1 - end * end), () => print(g));
      });
      // and the arm. one. it does them all, top to bottom, and leans on the last. it was in the picture until it went up: see SUIT.attack
      const inn = clamp((u - STRIKE.hit + 0.085) / 0.085), out = clamp((u - end0 - STRIKE.hold) / STRIKE.away); if (inn <= 0 || out >= 1) return;
      let i = 0; while (i < n - 1 && u >= at0(i + 1)) i++; const c = cells[i], nx = cells[i + 1], k = nx ? smooth(0.45, 1, (u - at0(i)) / step) : 0, z = c.size / 88, last = i === n - 1, v = u - at0(i), down = inn >= 1 && k < 0.02 && v < (last ? 0.08 : step), lift = out > 0 ? (out < 0.3 ? -5 * Math.sin(Math.PI * out / 0.3) : 0) : 0, fly = inn < 1 ? inCubic(inn) : 1 - inCubic(clamp((out - 0.2) / 0.8));
      const cx = nx ? lerp(c.x, nx.x, k) : c.x, cy = (nx ? lerp(c.y, nx.y, k) : c.y) - Math.sin(Math.PI * k) * 46 * z, sx = a.from.x + 146, sy = top + 70, x = lerp(sx + 10, cx, fly), y = lerp(sy - 330, cy, fly) - (inn >= 1 && out <= 0 ? 0 : 6) - lift, ky = y - 78 * z * (down ? 0.84 : 1), mx = Math.max(sx, x) + 64, my = lerp(sy, ky - 62 * z, 0.5);
      if (inn < 1) for (const d of [-1, 0, 1]) line(g, [[x + d * 34 * z, ky - 200 * z, 1], [x + d * 40 * z, ky - 60 * z, (7 - 2 * Math.abs(d)) * z], [x + d * 44 * z, ky + 40 * z, 1]], C.ink);
      const k9 = cloth(); tube(g, [[sx, sy, 80 * z], [mx, my, 72 * z]], k9[0], { w: [2.4, 6], ink: C.ink, round: 1, inside: (q, S, N) => dusk(q, S, N, 0.12) }); tube(g, [[mx, my, 70 * z], [lerp(mx, x + 22 * z, 0.55), lerp(my, ky - 72 * z, 0.5), 60 * z], [x + 25 * z + (sx - x) * 0.04, ky - 72 * z, 47 * z]], k9[0], { w: [2.4, 6], ink: C.ink, round: 1, blunt: 0.2, inside: (q, S, N) => { dusk(q, S, N, 0.12); pins(q, S, N, k9[1], [-0.32, -0.1]); } });
      at(g, x, ky, down ? -0.05 : 0, z * 0.98, () => { at(g, GRASP[0], -54, Math.PI, 1, () => grasp(g, BIG, true, () => at(g, 0, 0, 0, 1, () => stamp(g, { ink: C.ink, pale: C.pale, wood: C.accent }, 'NO', 0), down ? 0.86 : 1))); at(g, GRASP[0] + 2, -66, 0.12, 0.9, () => bigCuff(g)); });
    },
  };
  const print = (g) => { quad(g, C.hot, -47, -33, 46, -35, 47, 32, -46, 33); quad(g, C.pale, -41, -27, 40, -29, 41, 26, -40, 27); say(g, 'NO', 0, 1, 50, C.hot); };
  function blast(g, c, k, q, sd) { const Q = rnd(sd * 5 + BT.Ink.boil), n = 13; for (const [col, m] of [[C.ink, 1.12], [C.accent, 0.92], [C.pale, 0.66]]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, r = c.size * 0.72 * m * k * (i % 2 ? 0.62 : Q.range(0.85, 1.35)) * Math.pow(q, 0.35); g.lineTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); } g.fill(); } }

  /* where it is going to land: the edge of the stamp, a little crooked already. What stands there stays readable */
  function telegraph(g, t, a) {
    const soon = a.turnsLeft <= 1; a.cells.forEach((c, i) => at(g, c.x, c.y, -0.16 + i * 0.13, c.size / 88 * (soon ? 1 + 0.03 * Math.sin(t * 5 + i) : 0.96), () => {
      g.setLineDash([15, 9]); for (const [w, col] of [[soon ? 9 : 6, C.ink], [soon ? 5 : 3, C.hot]]) { g.lineWidth = w; g.strokeStyle = col; g.strokeRect(-43, -35, 86, 70); } g.setLineDash([]);
    }));
  }
  /* during the change: he stands up. the ceiling was never a serious obstacle */
  function morphBeat(g, t, p) {
    const k = (p - 0.24) / 0.2; if (k < 0 || k > 1) return; const Q = rnd(77);
    for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.36, l = 420 * outCubic(k * 2.4), w = 15 * (1 - k); if (w > 0.6) line(g, [[Math.cos(a) * 60, -330, w], [Math.cos(a) * 60 + Math.cos(a) * l * 0.5 + 18 * (i % 2 ? 1 : -1), -330 + Math.abs(Math.sin(a)) * l * 0.18, w * 0.7, 1], [Math.cos(a) * l, -330 + l * 0.32 * Q.range(0.4, 1), 0.6]], C.pale); }
    for (let i = 0; i < 11; i++) { const x = Q.range(-230, 230), y = -350 + 620 * k * k * Q.range(0.7, 1.3), z = Q.range(16, 44); at(g, x + (x > 0 ? 40 : -40) * k, y, Q.range(-2, 2) + k * 4 * (i % 2 ? 1 : -1), 1, () => { quad(g, C.ink, -z - 4, -z * 0.7 - 4, z * 0.8 + 4, -z - 4, z + 5, z * 0.6 + 5, -z * 0.5 - 4, z + 4); quad(g, i % 3 ? C.pale : C.accent, -z, -z * 0.7, z * 0.8, -z, z, z * 0.6, -z * 0.5, z); dot(g, -z * 0.2, 0, 3, 3, C.ink); dot(g, z * 0.3, z * 0.1, 3, 3, C.ink); }); }
  }

  function build() {
    L = {}; buildHead(); buildRoom(); buildPayne(); buildTower();
    L.room.paint(); L.sky.paint(); [T.suit[0], T.clock[0], ...T.stamp, ...T.prints.slice(0, 2).flatMap((q) => [q.face, q.nose, q.hair])].forEach((s) => s.bake());        // the later phases are baked by world(), when they are getting close
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...R.sprites, ...T.sprites].forEach((s) => s.free()); H = R = P = T = L = null; }
  BT.Scenes = BT.Scenes || {};
  /* when he is hit, everything is either black or paper for a moment (src/gfx/epic.js). First his face and the moon are paper, then whatever the light in the drawers falls on, and at last only his face and the storm */
  const border = () => [[0.56, 0.65], [0.43, 0.52], [0.42, 0.56]][(T && T.st) || 0];
  BT.Scenes.principal = { moods: ['crossed'], sleeve: true, palette: C, border, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat };
})(window.BT = window.BT || {});

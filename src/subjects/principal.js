/* BLEEDTHROUGH: the Principal's Office. Mr. Payne, who does not fit in his own room, and what he is when he stands up.

   The parts, in order:
     HEAD     one face for both of him. The office looks down on it, the street looks up at it: same shapes, two lenses
     OFFICE   the room: a frosted window with your classmates behind it, portraits, a fish
     PAYNE    folded under the ceiling
     STREET   the world: a red sky and buildings that lean in
     TOWER    the suit as a skyscraper, seen from the pavement. enraged 0 the suit, .5 the filing cabinets, 1 the clock
     STAMP    telegraph, attack and what he does to the page
   The echo: side parting, one hair out of place, eyes that are sorry for you, the patient smile, the tie, the fish.
   He never draws a weapon. He has a stamp. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, inCubic, outCubic, rnd, noise1, seed, merge, form, blot, brush, feather, bristles } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner } = F, Stage = BT.Stage;

  const C = { ink: '#0c0c0c', deep: '#5d6f68', hot: '#d3231b', accent: '#e7c58a', pale: '#f0eee2' };
  const RED = '#d3231b';                                              // the pen. the only color he allows in the building
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const say = (g, str, x, y, size, color, turn = 0, font = 'Display', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const quad = (g, color, ...p) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };

  /* two sets of paint for one man */
  const DAY = { ink: INK, skin: PAPER, deep: null, pale: PAPER, iris: INK, tongue: PAPER, tooth: PAPER, nail: PAPER, shine: PAPER, throat: INK };
  const DUSK = { ink: C.ink, skin: C.pale, deep: C.deep, pale: C.pale, iris: C.ink, tongue: C.hot, tooth: C.pale, nail: C.accent, shine: C.deep, throat: C.ink };

  /* s.flood 0 is ink on paper, 1 is as red as his street. Six things turn, the loudest first and the skin last: the window, what hangs from his neck and swims, the walls, the small brass, his hair and stripes, him.
     Each runs out from where you hit him, with a dark rim, and is through in a fifth of a second. What is black stays black: he would not have it any other way */
  const WASH = [0.03, 0.2, 0.37, 0.54, 0.71, 0.88], REACH = [[70, 400], [30, 330], [130, 620], [60, 330], [50, 300], [10, 420]], PANE = 0, TIE = 1, ROOM = 2, BRASS = 3, HAIR = 4, SKIN = 5;
  const wet = { k: [0, 0, 0, 0, 0, 0], t: -1, at: null, on: -1 };
  function seep(g, t, s) {
    const f = s.flood || 0; if (t !== wet.t) {
      const dt = t - wet.t, jump = dt < 0 || dt > 0.3; wet.t = t; wet.on = -1;
      for (let i = 0, open = true; i < 6; i++) { const k = wet.k[i], dry = (i === ROOM || i === PANE) && L.loud.dirty; if (f < WASH[i]) wet.k[i] = 0; else if (jump) wet.k[i] = 1; else if (open && !dry) wet.k[i] = Math.min(1, k + dt / 0.21); if (wet.k[i] > 0 && wet.k[i] < 1) wet.on = i; if (wet.k[i] < 0.6 && f >= WASH[i]) open = false; }        // one after the other, even if one blow was enough for three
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

  let H = null, R = null, P = null, T = null, L = null;                 // head, room, Payne, tower, layers

  /* ================================================================ HEAD
     0,0 is between the eyes, chin at 150, hair to -126. lens(y): the office sees him from above, the street from below. */
  const EYE = [[-41, 0, 1], [40, 1, -1]];
  const ALIVE = { ...DUSK, ink: INK, iris: INK, throat: INK }, WARM = { fill: C.pale, ink: INK, nail: C.accent, hi: C.pale };        // both of him in color, but still sitting in a room where black is INK
  const HAIRED = { ...DAY, shine: C.deep };
  function buildHead() {
    seed(160100); H = {};
    H.face = form('-66,-84! -78,-44 -77,0 -80,40 -83,82 -75,117 -49,142 -18,150! -4,143 8,143! 24,150! 54,142 79,117 87,82 83,40 80,0 80,-44 69,-84! 40,-104 -40,-104', { w: [1.6, 4.6], shade: 0.5, step: 6 });
    H.ear = form('0,-26! -14,-30 -25,-14 -24,10 -14,32 0,36!', { w: [1.4, 4], shade: 0.6 }); H.earIn = brush('-4,-16,1 -16,-14,4.5 -16,6,3.5 -6,12,3 -9,22,1', { rough: 0.3 });
    H.hair = blot('-82,30! -92,-10 -95,-56 -92,-96 -80,-115! -24,-119! -14,-125! 30,-126 82,-120! 94,-96 97,-58 94,-10 84,30! 78,6 79,-34! 74,-58 52,-71 14,-74 -22,-90! -32,-74 -54,-65 -73,-56! -78,-30 -77,6!', { rough: 0.8, step: 6 });
    H.shine = merge(...['-12,-116,6 40,-114,15 80,-86,8|7', '0,-102,5 38,-98,13 66,-78,7|6', '86,-66,4 90,-34,9 85,2,5|4', '-28,-110,5 -64,-104,11 -82,-72,6|6', '-84,-56,4 -88,-26,8 -83,6,4|4'].map((s) => { const [p, n] = s.split('|'); return bristles(p, { n: +n, w: 1.7 }); }));
    H.part = brush('-18,-120,1 -21,-106,3.4 -22,-91,1.6', { rough: 0.3 });
    H.stray = brush('8,-78,1 30,-66,3 38,-46,2.4 30,-32,1.6 22,-36,.4', { rough: 0.2 });
    H.lines = all(['-46,-61,.4 -8,-65,2.4 40,-60,.4', '-38,-52,.3 -4,-55,2 34,-51,.4'], brush, { rough: 0.3 });
    // nobody in this building has ever mentioned it
    H.bald = form('-79,-20! -86,-70 -70,-112 -36,-134 4,-139 44,-132 74,-108 86,-68 80,-20!', { w: [1.6, 4.6], shade: 0.5, step: 6 }); H.baldSh = blot('60,-150! 58,-112 74,-84 66,-40 100,-10! 120,-150!', { rough: 0.8 }); H.tape = all(['-52,-104,15 -20,-114,15', '6,-117,15 38,-112,15'], brush, { rough: 0.5 }); H.fuzz = all(['-78,-34,.4 -90,-40,2 -96,-34,.4', '-80,-24,.4 -94,-26,2 -99,-18,.4', '80,-34,.4 92,-40,2 98,-32,.4', '-6,-139,.4 -10,-156,2 2,-164,.4', '2,-139,.4 8,-154,1.8 18,-156,.4'], brush, { rough: 0.2 });
    // the ink half. light is what is left
    H.dark = blot('110,-110! 18,-110! 46,-66! 68,-38 66,-22! 88,-4 80,10! 55,21 65,37 45,55! 61,66 55,86 66,100! 56,120 38,132 32,156! 120,160!', { rough: 1, step: 6 });
    H.comb = merge(feather('74,14 60,34 50,52', { n: 10, len: [10, 28], w: 5, dir: Math.PI + 0.22 }), feather('58,62 58,84 63,102 48,128', { n: 12, len: [8, 24], w: 5, dir: Math.PI + 0.1 }), feather('46,-68 66,-40 68,-24', { n: 9, len: [8, 22], w: 4, dir: Math.PI - 0.15 }));
    H.nose = blot('5,-16! 10,4 17,28 27,50 23,62 8,66! 13,56 8,34 5,10!', { rough: 0.5 }); H.bridge = brush('-8,-14,.5 -9,4,2.4 -13,26,1.4 -14,34,.4', { rough: 0.3 });
    H.wing = brush('-14,44,.6 -23,52,3 -21,63,3.4 -12,66,1.2', { rough: 0.3 }); H.nostril = all(['-15,63,1 -9,58,6 -2,63,1.4', '5,64,1.4 13,58,6 20,64,1'], brush, { rough: 0.3 });
    H.fold = all(['-26,58,.4 -42,76,3 -56,98,2.6 -62,116,.4', '29,60,.4 46,76,3.2 58,96,1'], brush, { rough: 0.4 });
    H.cheek = all(['-79,42,.6 -66,62,4.4 -64,92,.5', '-79,56,.5 -70,72,3.4 -69,100,.4', '-80,72,.5 -75,84,2.6 -74,106,.3'], brush, { rough: 0.4 });
    H.chin = merge(brush('-22,121,.4 2,117,3.6 26,122,.4', { rough: 0.3 }), brush('2,129,.6 4,138,3.4 2,146,1', { rough: 0.3 }));
    H.gloom = blot('-120,-140! 120,-140! 118,16! 92,34 80,18! 66,34 48,16! 30,30 12,20! -8,32 -26,16! -46,34 -60,18! -78,32 -92,16! -118,20!', { rough: 1 });
    // the planes only the street can see, in the cool gray
    H.cool = all(['-72,46! -58,60 -50,82 -53,104! -61,92 -67,72!', '-52,-20! -30,-26 -14,-16! -20,-2 -60,2 -66,-8!', '20,-16! 34,-26 58,-20! 70,-6 62,2 22,0!', '-26,66! 0,70 28,66! 20,78 -16,78!', '-64,134! -30,126 0,133 32,125 66,134! 30,160 -30,160!', '-34,108! 0,113 34,107! 20,118 -20,118!'], blot, { rough: 0.7 });
  }
  /* an eye that has heard this excuse before: a heavy lid does the talking. outer corner on the left, flip -1 for the other.
     e: x y s flip, open 0..1.3, sq lower lid, ang + angry - sorry, iris size, look, wince, lid lifts the crease */
  function lid(g, e, K, glow) {
    const ink = K.ink, Wd = 33, f = e.flip;
    g.save(); g.translate(e.x, e.y); g.scale(e.s * f, e.s);
    if (e.wince > 0.5) {
      line(g, [[-Wd * 1.05, -7, 1], [-Wd * 0.2, 1, 7], [Wd * 0.86, 4, 9, 1], [Wd * 0.1, 9, 6], [-Wd * 0.9, 17, 1]], ink); line(g, [[-Wd * 0.8, -16, 0.5], [0, -13, 3], [Wd * 0.7, -5, 0.6]], ink); line(g, [[-Wd * 0.6, 22, 0.4], [0, 21, 2.6], [Wd * 0.6, 14, 0.4]], ink);
      g.restore(); return;
    }
    const op = clamp(e.open, 0, 1.35), sq = clamp(e.sq || 0), a = e.ang || 0, top = lerp(11, -15, op), bot = 11 + 5 * Math.min(1, op) - sq * 9, crease = Math.min(-17, top - 9) - Math.max(0, op - 0.8) * 8;
    const O = [-Wd, 7 - a * 3], N = [Wd * 0.94, 7 + a * 3], u = [-Wd * 0.6, top - a * 5], v = [Wd * 0.42, top + a * 9];
    const upper = (dy) => { g.bezierCurveTo(u[0], u[1] + dy, v[0], v[1] + dy, N[0], N[1]); };
    if (K.deep || glow) { g.beginPath(); g.moveTo(O[0] - 2, O[1]); g.bezierCurveTo(-Wd * 0.72, crease - 4 - a * 4, Wd * 0.44, crease - 4 + a * 8, N[0] + 1, N[1]); g.closePath(); g.fillStyle = K.deep || ink; g.fill(); }
    if (op > 0.05) {
      g.beginPath(); g.moveTo(O[0], O[1]); upper(0); g.bezierCurveTo(Wd * 0.5, bot + 2, -Wd * 0.55, bot + 3, O[0], O[1]); g.closePath(); g.fillStyle = glow || K.pale; g.fill();
      g.save(); g.clip();
      const r = 11.5 * e.iris, x = e.look.x * 15 * f, y = clamp(e.look.y, -0.8, 1) * 7 + (top + bot) * 0.5 - 1;
      if (K.iris !== ink && r > 3) { dot(g, x, y, r + 2, r + 2, ink); dot(g, x, y, r, r, K.iris); dot(g, x, y, r * 0.52, r * 0.52, ink); } else dot(g, x, y, r, r, ink);
      if (r > 4) dot(g, x - r * 0.34 * f, y - r * 0.32, r * 0.28, r * 0.3, K.pale);
      g.beginPath(); g.moveTo(O[0], O[1] - 30); g.lineTo(O[0], O[1]); upper(4.5); g.lineTo(N[0], N[1] - 40); g.closePath(); g.fillStyle = ink; g.fill();
      g.restore();
    }
    const q = (k) => { const z = 1 - k, A = z * z * z, B = 3 * z * z * k, D = 3 * z * k * k, E = k * k * k; return [A * O[0] + B * u[0] + D * v[0] + E * N[0], A * O[1] + B * u[1] + D * v[1] + E * N[1]]; }, q1 = q(0.22), q2 = q(0.5), q3 = q(0.8);
    line(g, [[O[0] - 9, O[1] + 5, 0.6], [O[0], O[1] - 1, 4.4], [q1[0], q1[1], 7], [q2[0], q2[1], 7.4], [q3[0], q3[1], 6], [N[0] + 3, N[1] + 3, 1.4]], ink);
    line(g, [[O[0] - 5, O[1] - 10, 0.5], [-Wd * 0.6, crease - 1 - a * 4, 2.6], [Wd * 0.2, crease - 2 + a * 5, 2.8], [Wd * 0.8, crease + 8 + a * 8, 0.6]], ink);
    if (op > 0.05) line(g, [[-Wd * 0.7, bot - 2, 0.5], [0, bot + 1.5, 2.4], [Wd * 0.74, bot - 3, 0.6]], ink);
    line(g, [[-Wd * 0.72, bot + 9, 0.4], [-Wd * 0.1, bot + 15, 3], [Wd * 0.62, bot + 7, 0.5]], ink);       // the bag has a bag
    line(g, [[-Wd * 0.4, bot + 18, 0.3], [0, bot + 21, 1.8], [Wd * 0.36, bot + 17, 0.3]], ink);
    g.restore();
  }
  /* a straight, sorry eyebrow. up lifts it, ang + is angry and - is disappointed */
  function slab(g, x, y, b, f, s, color) {
    const q = (px, wd, dy = 0) => { const k = (px + 36) / 70; return [x + px * s * f, y - b.up * s + (k - 0.45) * b.ang * 30 * s + dy, wd * s]; };
    line(g, [q(-42, 1.4, 7), q(-28, 8, 0), q(-8, 12.5, -3), q(14, 13, -1), [...q(27, 9.5, 2), 1]], color);
  }
  /* the smile. shut, it is one long patient line; open, it is a corridor of small identical teeth */
  function smile(g, m, K, o = {}) {
    const wd = m.w, ink = K.ink;
    if (m.open < 3) {
      const k = 1 - m.open / 3, mid = m.top + (m.skew || 0) * 3;
      line(g, [[-wd - 7, m.l - 8, 0.8], [-wd, m.l, 5], [-wd * 0.5, lerp(m.l, mid, 0.75), 4.4], [wd * 0.05, mid, 5.4], [wd * 0.52, lerp(m.r, mid, 0.75), 4.4], [wd, m.r, 5.4], [wd + 8, m.r - 9, 0.8]], ink);
      line(g, [[-wd * 0.34, mid + 10 * k, 0.4], [2, mid + 12.5, 2.8], [wd * 0.36, mid + 9 * k, 0.4]], ink);
    } else {
      F.mouth(g, m, { ink, teeth: K.tooth, tongue: K.tongue, throat: K.throat }, { n: o.n || 10, ...o });
    }
    line(g, [[-wd - 7, m.l - 12, 0.5], [-wd - 12, m.l + 1, 3.6], [-wd - 7, m.l + 14, 0.5]], ink); if (wd < 48) line(g, [[wd + 8, m.r - 12, 0.5], [wd + 13, m.r + 1, 3.8 * (1 - smooth(40, 48, wd))], [wd + 8, m.r + 14, 0.5]], ink);
  }
  /* p.wig [x, y, turn] where his hair is, compared with where it should be
     o: lens (how much wider each unit lower down), see {x,y}, shut 0..1, glow color, lit 0..1, sproing 0..1 (the stray hair), talk */
  function head(g, t, p, K, o) {
    const m = { ...p.mouth }; m.open += o.talk || 0;
    const drop = Math.max(0, m.open - 8) * 0.86, k = o.lens, bend = (x, y, q) => { const j = smooth(48, 128, y); q[0] = x * (1 + k * y) * (1 - drop * 0.0012 * j); q[1] = y + drop * j; }, wide = (y) => 1 + k * y;
    for (const s of [-1, 1]) at(g, s * 80 * wide(6), 6, 0, -s, () => { H.ear.draw(g, K.skin, K.ink); H.earIn.fill(g, K.ink); }, 1);
    H.face.draw(g, K.skin, K.ink, bend);
    H.face.within(g, () => { if (K.deep) H.cool.fill(g, K.deep, bend); H.dark.fill(g, K.ink, bend); H.comb.fill(g, K.ink, bend); H.cheek.fill(g, K.ink, bend); H.fold.fill(g, K.ink, bend); H.chin.fill(g, K.ink, bend); if (p.gloom > 0.02) at(g, 0, (p.gloom - 1) * 90, 0, 1, () => H.gloom.fill(g, K.ink)); }, bend);
    if (p.wig && Math.abs(p.wig[0]) + Math.abs(p.wig[1]) > 3) { H.bald.draw(g, K.skin, K.ink, bend); H.bald.within(g, () => H.baldSh.fill(g, K.ink, bend), bend); H.tape.fill(g, K.ink, bend); g.save(); g.beginPath(); g.rect(-74, -46, 148, 40); g.clip(); H.face.within(g, () => { g.fillStyle = K.skin; g.fillRect(-78, -50, 130, 60); H.dark.fill(g, K.ink, bend); H.comb.fill(g, K.ink, bend); }, bend); g.restore(); }
    H.lines.fill(g, K.ink, bend);
    EYE.forEach(([x, y, f], i) => lid(g, { x: x * wide(y), y, flip: f, s: p.eye || 1, open: p.open[i] * (1 - o.shut), sq: p.sq[i], ang: p.slant[i], iris: p.iris, look: p.cross > 0.01 ? { x: lerp(o.see.x, f * 1.02, p.cross), y: lerp(o.see.y, 0.8, p.cross) } : o.see, wince: p.wince[i] }, K, o.glow));
    const dark = p.gloom > 0.5;
    EYE.forEach(([x, y, f], i) => slab(g, x * wide(-34), y - 29, { up: p.brow[i][0], ang: p.brow[i][1] }, f, 1, dark ? K.skin : K.ink));
    H.nose.fill(g, K.ink, bend); H.bridge.fill(g, K.ink); H.wing.fill(g, K.ink, bend); H.nostril.fill(g, K.ink, bend);
    if (!o.mouthless) at(g, 1, 97, 0, 1, () => smile(g, m, K, o.teeth));
    const w = p.wig, off = w && Math.abs(w[0]) + Math.abs(w[1]) > 3; if (off) H.fuzz.fill(g, K.ink, bend);
    g.save(); if (w && (off || w[2])) { g.translate(w[0], w[1] - 60); g.rotate(w[2]); g.translate(0, 60); if (off) { g.save(); g.translate(0, -34); g.scale(1, 0.62); quad(g, K.ink, -86, -40, -80, 32, 80, 32, 88, -40); g.restore(); } }
    H.hair.fill(g, K.ink, bend); H.shine.fill(g, K.shine, bend); H.part.fill(g, K.skin, bend); g.restore();
    const z = o.sproing || 0; if (!off) { g.save(); g.translate(8, -78); g.rotate(-z * 2.1 + Math.sin(t * 22) * 0.2 * z + Math.sin(t * 1.1) * 0.04); g.translate(-8, 78); H.stray.fill(g, K.ink); g.restore(); }
    sweat(g, t, p, K);
    if (BT.Doodles && !o.mouthless) BT.Doodles.draw(g, t, { eyes: [[EYE[0][0], 2, 28], [EYE[1][0], 3, 28]], mouth: [1, 95 + m.top, Math.max(28, m.w * 0.86)], chin: [2, 148 + drop], brow: [0, -58, 58], top: o.top || [0, -112, 72, 58] });
  }

  /* ================================================================ OFFICE
     Black on paper. The room is a perfectly ordinary size. He is not. */
  const TILE = -326;                                                  // the ceiling, and what is holding it up
  function portrait(g, x, y, w, h, year, turn, paper = PAPER) {                      // every principal this school has ever had
    at(g, x, y, turn, 1, () => {
      form(`${-w},${-h}! ${w},${-h}! ${w},${h}! ${-w},${h}!`, { w: [3, 7], rough: 0.9 }).draw(g, INK); form(`${-w + 7},${-h + 7}! ${w - 7},${-h + 7}! ${w - 7},${h - 24}! ${-w + 7},${h - 24}!`, { w: [1, 2] }).draw(g, paper, paper);
      g.save(); g.beginPath(); g.rect(-w + 7, -h + 7, w * 2 - 14, h * 2 - 31); g.clip();
      blot(`-60,${h}! -52,14 -20,4! 20,4! 52,14 60,${h}!`).fill(g, INK); blot('-7,6! 7,6! 3,14! 9,60! -9,60! -3,14!').fill(g, PAPER);
      at(g, 0, -14, 0, 0.27, () => { H.hair.fill(g, INK); H.face.draw(g, PAPER, INK); H.face.within(g, () => { H.dark.fill(g, INK); }); H.hair.fill(g, INK); H.nose.fill(g, INK); }); g.fillStyle = INK;
      for (const s of [-1, 1]) { line(g, [[s * 11 - 7, -14, 1], [s * 11, -16, 3.4], [s * 11 + 7, -13, 1]]); dot(g, s * 11, -12, 2.4, 2.4, INK); line(g, [[s * 11 - 8, -22, 1], [s * 11 + 8, -22, 3]]); }
      line(g, [[-15, 7, 1], [-11, 10, 2.6], [0, 12, 2.4], [11, 10, 2.6], [15, 7, 1]]);
      g.restore(); say(g, year, 0, h - 14, 18, PAPER);
    });
  }
  /* classmates, as seen through frosted glass. each has his or her own trouble */
  const KIDS = [
    { w: '-44,160! -40,70 -20,52 -16,40! -40,46 -58,30 -56,8! -66,-8 -58,-30 -42,-34! -40,-52 -16,-62 0,-54! 18,-64 42,-50 42,-34! 60,-28 66,-6 56,8! 58,32 40,46 16,40! 20,52 40,70 44,160!', x: (g) => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = 0.35 + i * 0.26; at(g, s * Math.sin(a) * 50, -8 - Math.cos(a) * 46, s * a - s * 0.5, 0.42, () => dot(g, 0, 0, 7, 17, PAPER)); } } },       // laurels
    { w: '-40,160! -36,72 -14,56 -13,44! -32,34 -36,4 -28,-22 -12,-32! -10,-58 14,-66 24,-48 12,-52! 2,-46 10,-32! 28,-22 36,4 32,34 13,44! 14,56 36,72 40,160!' },                                                              // cowlick
    { w: '-46,160! -44,120! -58,118 -62,92! -56,84 -62,66! -54,58 -56,36! -38,20 -36,-8 -20,-30 0,-34 20,-30 36,-8 38,20! 56,36 54,58! 62,66 56,84! 62,92 58,118! 44,120! 46,160!' },                                              // plaits
    { w: '-42,160! -38,72 -14,56 -13,44! -34,30 -36,-2! -62,-8 -58,-28 -16,-48 26,-46 52,-26 48,-8! 36,-2 34,30 13,44! 14,56 38,72 42,160!' },                                                                                    // beret
    { w: '-42,160! -38,72 -14,58 -13,46! -34,36 -36,8! -46,-30! -30,-20 -26,-52! -10,-30 2,-60! 12,-30 30,-50! 30,-20 48,-28! 36,8 34,36 13,46! 14,58 38,72 42,160!', x: (g) => g.fillRect(-36, -6, 72, 9) },                      // sweatband
  ];
  /* loud: with the lights of the street on */
  function paintRoom(g, v, loud) {
    const glass = loud ? C.hot : PAPER, brass = loud ? C.accent : PAPER, dust = loud ? C.deep : PAPER;
    seed(161000); g.fillStyle = INK; g.fillRect(-500, -520, 1000, 1500);
    // the partition: one long pane of frosted glass
    blot('-250,-330! 250,-330! 252,-20! -252,-20!', { rough: 1.4 }).fill(g, glass);
    for (const [x, d] of [[-250, 0.1], [250, Math.PI - 0.1]]) feather(`${x},-326 ${x + 2},-170 ${x},-24`, { n: 40, len: [6, 34], w: 9, dir: d, flat: 1 }).fill(g, INK);
    brush('-300,-60,4 0,-64,5 300,-60,4', { rough: 1 }).fill(g, INK);
    // left wall: a family resemblance
    portrait(g, -322, -232, 40, 56, '1894', -0.05, brass); portrait(g, -318, -92, 42, 58, '1931', 0.04, brass); portrait(g, -416, -170, 42, 58, '1977', 0, brass);
    // right wall: your file. all four drawers of it
    form('256,-300! 392,-306! 394,10! 256,10!', { w: [2, 4], rough: 0.8 }).draw(g, INK, brass);
    ['YOU', 'YOU', 'YOU', 'YOU TOO'].forEach((n, i) => { const y = -290 + i * 74, o = i === 1 ? 10 : 0; at(g, 316 - o * 0.6, y + 32, o ? 0.02 : 0, 1 + o * 0.006, () => { form('-55,-32! 55,-32! 55,32! -55,32!', { w: [1.4, 4], rough: 0.6 }).draw(g, INK, brass); form('-44,-22! 44,-22! 44,2! -44,2!', { w: [1, 2] }).draw(g, PAPER, PAPER); say(g, n, 0, -9, n.length > 3 ? 18 : 22, INK); brush('-20,12,2 0,20,5 20,12,2', { rough: 0.3 }).fill(g, brass); }); });
    // the ceiling was fine this morning
    g.fillStyle = brass; g.fillRect(-500, -520, 1000, 520 + TILE + 2);
    for (let i = -7; i < 8; i++) brush(`${i * 74 + 20},${TILE + 2},4 ${i * 92 + 26},-440,3`, { rough: 0.8 }).fill(g, INK);
    brush(`-500,-364,3 0,-362,4 500,-366,3`, { rough: 0.8 }).fill(g, INK); brush(`-500,${TILE + 1},6 0,${TILE},8 500,${TILE + 2},6`, { rough: 1 }).fill(g, INK);
    for (const [x, d, sd] of [[-214, -1, 1], [206, 1, 2], [10, 1, 3]]) { const Q = rnd(sd * 31); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.52 + Q.range(-0.15, 0.15), l = Q.range(34, 90); brush(`${x},${TILE},5 ${x + Math.cos(a) * l * 0.5 + Q.range(-8, 8)},${TILE + Math.sin(a) * l * 0.4},3! ${x + Math.cos(a) * l},${TILE + Math.sin(a) * l * 0.8},.5`, { rough: 0.8 }).fill(g, INK); } blot(`${x - 26},${TILE - 18}! ${x - 4},${TILE - 30}! ${x + 12},${TILE - 12}! ${x + 30},${TILE - 20}! ${x + 24},${TILE + 3}! ${x - 30},${TILE + 3}!`).fill(g, INK); }
    // the desk
    seed(161400); g.fillStyle = INK; g.fillRect(-500, -4, 1000, v.b + 30); brush('-480,-3,3 -200,-5,5 60,-3,4 480,-4,3', { rough: 1 }).fill(g, brass);
    const Q = rnd(16); for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, y = 20 + Q() * Math.max(60, v.b - 20), x = s * Q.range(240, 420), l = Q.range(60, 160); brush(`${x - l},${y},.2 ${x},${y + 1},${Q.range(0.8, 1.8)} ${x + l},${y},.2`, { rough: 0.5, step: 9 }).fill(g, dust); }
  }
  function buildRoom() {
    seed(160700); R = { sprites: [], last: -9, hide: 0 };
    R.kids = KIDS.map((k) => { const b = blot(k.w, { rough: 2.2 }), h = blot('-8,20! -13,2 -14,-14! -11,-20 -8,-14 -6,-2! -7,-24 -3,-28 0,-22 0,-3! 2,-26 6,-28 8,-22 7,-2! 11,-18 15,-18 15,-10 12,6 8,20!', { rough: 1 }); const s = F.sprite((g) => { b.fill(g, INK); g.fillStyle = PAPER; if (k.x) k.x(g); at(g, 40, 62, 0.2, 1.15, () => h.fill(g, INK)); }, [-68, -72, 72, 164]); R.sprites.push(s); return s; });
    L.room = Stage.layer((g, v) => paintRoom(g, v, 0), 0.45); L.loud = Stage.layer((g, v) => paintRoom(g, v, 1), 0.45);
  }
  /* the wall clock has two winding holes and a pair of hands, like any clock. nobody has ever caught it blinking */
  function wallClock(g, t, x, y, r) {
    dot(g, x + 2, y + 3, r + 5, r + 5, INK); wash(g, BRASS, PAPER, C.accent, (c) => dot(g, x, y, r, r, c)); g.fillStyle = INK;
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, q = i % 3 ? 0.84 : 0.76; line(g, [[x + Math.sin(a) * r * q, y - Math.cos(a) * r * q, i % 3 ? 2 : 4], [x + Math.sin(a) * r * 0.94, y - Math.cos(a) * r * 0.94, i % 3 ? 2 : 4]]); }
    const k = t % 9.7, shut = k > 6 && k < 6.22, tick = Math.floor(t), s = (tick + outBack((t - tick) / 0.16)) / 60 * TAU;
    for (const d of [-1, 1]) shut ? line(g, [[x + d * r * 0.36 - 5, y + r * 0.2, 1.5], [x + d * r * 0.36 + 5, y + r * 0.2, 1.5]]) : dot(g, x + d * r * 0.36, y + r * 0.2, 3.6, 4.6, INK);
    line(g, [[x, y, 4], [x + r * 0.46, y + r * 0.02, 3]]); line(g, [[x, y, 3.4], [x - r * 0.24, y - r * 0.7, 2]]); line(g, [[x - Math.sin(s) * r * 0.2, y + Math.cos(s) * r * 0.2, 1.2], [x + Math.sin(s) * r * 0.78, y - Math.cos(s) * r * 0.78, 1.2]]); dot(g, x, y, 3.4, 3.4, INK);
  }
  function classroom(g, t, s) {
    seep(g, t, s); if (L.loud.dirty && ((s.flood || 0) > 0.02 || (s.flood !== undefined && !s.morph && s.mood === 'idle' && s.moodT > 1.2 && s.hp < 1))) L.loud.paint();
    const a = wet.k[PANE], b = wet.k[ROOM]; if (b < 1) lay(g, L.room);
    if (a > 0 && b < 1) { g.save(); g.beginPath(); g.rect(-256, TILE + 5, 512, 316); g.clip(); if (a < 1 && wet.at) { front(g, PANE, 0); g.clip(); } lay(g, L.loud); g.restore(); }
    if (b > 0) { g.save(); if (b < 1 && wet.at) { front(g, ROOM, 0); g.clip(); } lay(g, L.loud); g.restore(); }
    const scared = s.mood === 'windup' || s.mood === 'attack' || s.mood === 'roar' || s.morph ? 1 : 0, dt = t - R.last; R.last = t; R.hide = dt >= 0 && dt < 0.4 ? R.hide + (scared - R.hide) * (1 - Math.exp(-dt * (scared ? 16 : 2.5))) : scared;        // they duck fast and come back slowly
    g.save(); g.beginPath(); g.rect(-252, -320, 504, 290); g.clip();
    for (const [side, off, T0] of [[-1, 0, 8.3], [1, 4.6, 9.9]]) {      // up, listen, down again
      const n = Math.floor((t + off) / T0), k = ((t + off) % T0), up = (1 - smooth(0.05, 0.95, R.hide)) * track(k, [[0.4, 0], [0.8, 1, true], [2, 0.86], [2.3, 1], [T0 - 1.6, 1], [T0 - 1.3, 0]]);
      if (up > 0.01) at(g, side * 126 + Math.sin(t * 0.8 + side) * 3, -122 + (1 - up) * 150, Math.sin(t * 0.6 + n) * 0.05 - side * 0.05, 0.62, () => R.kids[(n * 2 + (side > 0 ? 1 : 0)) % 5].draw(g), 0.62);
    }
    g.restore(); brushRail(g);
    wallClock(g, t, -124, -236, 31);
  }
  const brushRail = (g) => { g.fillStyle = INK; g.fillRect(-252, -36, 504, 36); };

  /* ================================================================ PAYNE
     head   x y turn size, hung at 0,-196        eyes  open [l, r], sq lower lids, slant (- is sorry for you), iris, wince
     brow   [up, slant] each                     mouth see BT.Figure.mouth. below 3 it is the smile
     hand   wrist x, y, turn; flip -1 shows its back; fingers, elbow. pen 1 in the fingers, 0 gone. over 1 in front of the page
     gloom  his own shadow comes down over his eyes        spro the hair stands up        knot [x, y, turn] of the tie
     grip   left hand digs in   drum 0..1 it taps          sag he folds up                fish how worried the fish is   lead [x, y, weight] */
  const HOLD = { curl: [0.34, 0.42, 0.62, 0.74], spread: 0.1, thumb: -0.12, tuck: 0.32, lean: -0.12 }, FLAT = { curl: [0, 0, 0, 0.04], spread: 0.35, thumb: -0.7, tuck: 0.1, lean: 0 };
  const MR = {
    idle: {
      x: 0, y: 0, turn: 0.055, size: 1, eye: 1, open: [0.5, 0.46], sq: [0.15, 0.2], slant: [-0.25, -0.25], iris: 1, wince: [0, 0], brow: [[5, -0.45], [8, -0.5]], gloom: 0, spro: 0,
      mouth: { w: 43, l: -7, r: -9, top: 3, open: 0, skew: 0, tooth: 9, low: 0, grit: 0, tongue: 0, lip: 6 },
      hand: [200, -214], wrist: 3.24, flip: -1, fingers: HOLD, elbow: [236, -290], pen: 1, over: 0, knot: [0, 0, 0], grip: 0, drum: 1, sag: 0, fish: 0, lead: [0, 0, 0], wig: [0, 0, 0], hug: 0, cross: 0, bead: 0,
    },
    /* straightens a tie that was already straight */
    smug: (mt, t) => ({
      y: -4, turn: -0.09, open: [0.3, 0.26], sq: [0.7, 0.75], slant: [-0.1, -0.1], brow: [[12, -0.3], [15, -0.3]], mouth: { w: 50, l: -13, r: -15, top: 5, open: 0 },
      hand: [112 + Math.sin(t * 5) * 2, -34], wrist: -1.42 + Math.sin(t * 5) * 0.05, flip: 1, fingers: { curl: [0.3, 0.46, 0.7, 0.84], spread: 0.1, thumb: 0.1, tuck: 0.2, lean: 0 }, elbow: [240, -76], pen: 0, knot: [Math.sin(t * 5) * 3, 0, Math.sin(t * 5) * 0.09],
    }),
    /* "go on." one finger along the cheek. he has all day. it is his day */
    think: (mt, t) => ({
      x: -10, turn: 0.2, open: [0.62, 0.42], sq: [0, 0.15], slant: [-0.3, 0.1], lead: [-0.75, -0.7, 0.85], brow: [[14, -0.5], [2, 0.12]], mouth: { w: 30, l: 1, r: -3, top: 1, open: 0, skew: 0.7 },
      hand: [118, -72], wrist: -0.34 + Math.sin(t * 1.7) * 0.02, flip: 1, fingers: { curl: [Math.max(0, Math.sin(t * 2.4)) * 0.22, 0.86, 0.92, 0.96], spread: 0, thumb: -0.7, tuck: 0.3, lean: -0.05 }, elbow: [250, -8], pen: 0, drum: 2.2,
    }),
    /* somebody touched the nameplate */
    rattled: (mt, t) => ({
      y: -10, turn: -0.03, open: [1.25, 1.3], sq: [0, 0], slant: [-0.4, -0.4], iris: 0.36, brow: [[20, -0.5], [24, -0.55]], spro: 1, mouth: { w: 40, l: 2, r: 2, top: 1, open: 13, grit: 1, tooth: 9 },
      hand: [200, -104], wrist: 0.06 + Math.sin(t * 30) * 0.015, flip: 1, fingers: { curl: [0, 0, 0, 0], spread: 1.1, thumb: -1, tuck: 0, lean: 0 }, elbow: [262, -6], pen: 0, grip: 1, drum: 0, fish: 1,
    }),
    /* the smile stayed where it was. the hair did not */
    hurt: (mt, t, s) => {
      const b = force(s), up = 1 - smooth(0.5, 1.25, mt), w = mt > 0.3 && !Stage.calm ? Math.sin(t * 38) : 0;
      return {
        x: -10 + w * 1.6, y: 20 + 16 * b, turn: -0.05 - 0.08 * b * up, size: 1.02, eye: 1.05, wince: [0, 0], open: [1.32, 0.34 + 0.2 * Math.max(0, w)], sq: [0, 0.75], slant: [-0.3, 0.5], iris: 0.42 - 0.14 * b, lead: [0.05, -0.95, 1], brow: [[22, -0.6], [-7, 0.5]], mouth: { w: 52 + 8 * b, l: -20 - 5 * b, r: -21 - 5 * b, top: 6, open: 11 + 6 * b, grit: 1, tooth: 9 }, spro: 0,
        wig: [30 * b * up, (-34 - 62 * b) * up - 6 + w * 2, (0.2 + 0.32 * b) * up + 0.05 * w], hand: [204, -150], wrist: 0.2, flip: 1, fingers: { curl: [0.4, 0.2, 0.3, 0.5], spread: 1, thumb: -0.9, tuck: 0.5, lean: 0 }, elbow: [262, -30], pen: 0, knot: [6, 2, 0.24], grip: 1, drum: 0, fish: 1,
      };
    },
    /* women and children and fish first. mostly fish */
    dread: (mt, t) => ({
      x: -34, y: 14, turn: 0.13 + Math.sin(t * 33) * 0.005, open: [1.28, 1.32], sq: [0, 0], slant: [-0.5, -0.5], iris: 0.36, brow: [[20, -0.75], [24, -0.8]], spro: 1, mouth: { w: 25, l: 8, r: 9, top: 0, open: 0 },
      hug: 1, hand: [214, -36], wrist: -1.2, flip: 1, fingers: { curl: [0.24, 0.2, 0.24, 0.3], spread: 0.6, thumb: -0.6, tuck: 0.4, lean: 0 }, elbow: [268, 14], pen: 0, grip: 1, drum: 0, fish: 1,
    }),
    /* somebody has drawn on the vice principal. he was about to say something, with a finger. his hair has gone to see what it was */
    crossed: (mt, t) => {
      const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.6], [0.3, 0.5]]), w = Math.exp(-Math.max(0, mt - 0.08) * 7) * Math.sin(mt * 46) * (Stage.calm ? 0 : 1);
      return {
        x: 28 * j, y: 22 * j - 2, turn: 0.15 * j - 0.02, open: [1.22, 1.16], sq: [0, 0.1], slant: [0.05, 0.3], iris: 0.62, cross: smooth(0.05, 0.16, mt), brow: [[25, -0.55], [-3, 0.6]], mouth: { w: 16, l: 7, r: 9, top: -3, open: 0, skew: 0.5 }, spro: 1, wig: [27 * j, -15 * j, 0.22 * j + 0.06 * w],
        hand: [186, -98 - 10 * w], wrist: -0.06 + 0.05 * w, flip: 1, fingers: SCOLD, elbow: [262, -6], pen: 0, grip: 0.7, drum: 0, fish: 1, knot: [9 * j, 3, 0.2 * j + 0.1 * w],
      };
    },
    /* he is not angry. he has a form for angry. this is the form */
    windup: (mt, t) => {
      const k = smooth(0, 0.8, mt), j = Stage.calm ? 0 : k, click = (t * 1.6) % 1 < 0.12 ? 1 : 0;
      return {
        y: 22, turn: 0, size: 1.1, open: [0.7, 0.72], sq: [0.3, 0.3], slant: [0.5, 0.5], iris: 0.5, brow: [[-8, 0.75], [-8, 0.75]], gloom: 1, mouth: { w: 58, l: -20, r: -21, top: 5, open: 17, grit: 1, tooth: 9 },
        hand: [198 + Math.sin(t * 43) * 1.1 * j, -118], wrist: 0.12, flip: 1, fingers: { curl: [0.95, 1, 1, 1], spread: 0, thumb: 0.05 + click * 0.34, tuck: -0.1, lean: 0 }, elbow: [256, -16], grip: 1, drum: 0, fish: 1,
      };
    },
    attack: (mt) => ({
      x: track(mt, [[0, 0], [0.24, 8], [0.33, 12, 1], [1, 0]]), y: track(mt, [[0, 20], [0.24, -12], [0.33, 40, 1], [1, 6]]), size: track(mt, [[0, 1.1], [0.24, 1.02], [0.33, 1.24, 1], [1, 1.04]]), turn: track(mt, [[0, 0], [0.24, 0.08], [0.33, -0.05, 1], [1, 0.04]]),
      open: [1.15, 1.2], slant: [0.7, 0.7], iris: 0.5, brow: [[0, 0.8], [0, 0.8]], gloom: track(mt, [[0.2, 1], [0.34, 0]]), mouth: { w: 52, l: -14, r: -14, top: 2, open: track(mt, [[0, 17], [0.24, 24], [0.33, 40, 1], [1, 16]]), tooth: 11, low: 9, tongue: 0.8 },
      hand: track(mt, [[0, [198, -118]], [0.24, [214, -196]], [0.33, [128, -54], 1], [0.74, [130, -52]], [1.05, [200, -204]]]), wrist: track(mt, [[0, 0.12], [0.24, 1.2], [0.33, 3.0, 1], [0.74, 3.02], [1.05, 3.2]]), flip: track(mt, [[0.02, 1], [0.24, -1]]), fingers: { curl: [0.9, 1, 1, 1], spread: 0, thumb: 0.7, tuck: 0.4, lean: 0 }, elbow: track(mt, [[0, [256, -16]], [0.24, [250, -270]], [0.33, [222, -196], 1], [1.05, [236, -290]]]),
      over: mt > 0.28 && mt < 0.8 ? 1 : 0, grip: 1, drum: 0, fish: 1, spro: 0.4,
    }),
    /* ha. ha. ha. each one is written down */
    roar: (mt, t) => {
      const h = Math.pow(Math.abs(Math.sin(t * 6)), 0.6);
      return { y: -4 - h * 10, turn: -0.06, size: 1.05, open: [0.12, 0.12], sq: [0.9, 0.9], slant: [-0.2, -0.2], brow: [[14, -0.35], [14, -0.35]], mouth: { w: 54, l: -18, r: -18, top: 1, open: 16 + h * 26, tooth: 11, low: 9, tongue: 0.8 }, hand: [214, -214], wrist: 0.3, flip: 1, fingers: FLAT, elbow: [272, -92], pen: 0, grip: 1, drum: 0, fish: 1, spro: 0.3 };
    },
    /* he folds himself away, smiling. his hair stays until somebody signs for it, and then it hurries after him */
    dying: (mt, t) => {
      const k = smooth(0.16, 0.86, mt), low = 66 * k, gone = mt < 1.02 ? 1 : 1 - inCubic((mt - 1.02) / 0.16), turn = lerp(0.05, 0.3, k) + 0.24 * smooth(1.3, 2.9, mt);
      return { x: -26 * k, y: low - 10 * (1 - k), turn, open: [lerp(1.2, 0.5, smooth(0.1, 0.6, mt)), lerp(1.25, 0.46, smooth(0.1, 0.6, mt))], sq: [0, 0], slant: [-0.6, -0.6], iris: 0.7, lead: [0.1, -0.9, k * gone], brow: [[17, -0.8], [19, -0.8]], mouth: { w: 42, l: -8, r: -10, top: 2, open: 0 }, spro: 0, hand: [track(mt, [[0.2, 200], [0.9, 184]]), track(mt, [[0.2, -150], [0.9, -118]])], wrist: 3.12, fingers: FLAT, pen: 0, drum: 0, sag: k, fish: 1, knot: [0, 6 * k, 0.1 * k],
        wig: gone > 0.01 ? [(26 * k + 6) * gone, -(low + 60 * k + 12) / 0.92 * gone * (k > 0.01 ? 1 : 0), -turn * gone + Math.sin(t * 3) * 0.05 * gone + 0.3 * (1 - gone)] : [0, 0, 0.3 - 0.08 * Math.min(1, (mt - 1.18) * 3)] };
    },
  };
  const MR_SPEED = { hurt: 0.05, crossed: 0.05, dread: 0.1, attack: 0.08, rattled: 0.15, windup: 0.45, dying: 0.08, smug: 0.42, think: 0.42 };

  function buildPayne() {
    seed(160300); P = { pose: poise(steady(MR, MR_SPEED), 0), look: F.gaze(250) };
    // a table with a man in it: the back is flat because the ceiling is
    P.body = blot('-240,-324! 240,-324! 266,-300 272,-250! 170,-246! 162,-270 142,-284 112,-282 95,-264 86,-220 80,-120 98,20! -98,20! -80,-120 -86,-220 -95,-264 -112,-282 -142,-284 -162,-270 -170,-246! -272,-250! -266,-300', { rough: 1.2, step: 6 });
    P.pin = all(['-236,-306,.6 -80,-314,1.6 0,-312,.6', '30,-312,.6 120,-314,1.6 238,-304,.6', '-252,-292,.5 -200,-300,1.5 -120,-300,.5', '122,-300,.5 200,-300,1.5 254,-290,.5', '-66,-60,.4 -72,-24,1.6 -80,8,.8', '-52,-40,.4 -58,-14,1.6 -62,10,.8', '64,-60,.4 72,-24,1.6 80,8,.8'], brush, { rough: 0.5 });
    P.folds = all(['-170,-262,.6 -186,-282,5 -206,-292,.6', '172,-262,.6 190,-282,5 210,-292,.6', '-88,-150,.4 -72,-166,4 -60,-190,.5', '86,-180,.4 74,-196,4 66,-216,.5'], brush, { rough: 0.6 });
    P.lapel = [brush('-62,-104,1 -80,-64,3 -40,-6,3 -30,20,2', { rough: 0.5 }), brush('66,-104,1 84,-62,3 44,-6,3 34,20,2', { rough: 0.5 })];
    P.shirt = blot('-52,-110! 54,-110! 24,16! -22,16!');
    P.wing = [form('-56,-118! -64,-84! -34,-54! -6,-72! -24,-110!', { w: [1.4, 3] }), form('58,-118! 68,-84! 40,-54! 8,-72! 26,-110!', { w: [1.4, 3] })];
    P.knotShape = form('-15,-12! 15,-12! 10,14! -10,14!', { w: [1.6, 3.6], rough: 0.4 });
    P.palm = form('-34,-122! 14,-122! 24,-98 44,-78 40,-54 24,-60 6,-62 -14,-62 -32,-58 -50,-54 -54,-72 -42,-94', { w: [1.4, 4], shade: 0.8 });
    P.hand = form('-26,4 -30,-26 -27,-52! -12,-63 9,-63 26,-50! 28,-28 24,4 12,14 -12,14', { w: [1.4, 4.8], shade: 0.9, rough: 0.5, seed: 9101 }); P.handSh = blot('32,-60! 15,-44 19,-28 8,-12 11,16! 44,20! 44,-60!', { seed: 9102, rough: 0.8 });
    P.cuff = form('-38,-22! 38,-22! 42,18! -42,18!', { w: [1.6, 4.4], rough: 0.5 });
    P.tank = buildTank();
  }
  /* the fish: his deputy. it has a tie and a castle that looks like the school */
  function buildTank() {
    return {
      castle: blot('-34,-4! -34,-24! -30,-24! -30,-20! -26,-20! -26,-24! -22,-24! -22,-34! -14,-42! -6,-34! -6,-24! -2,-24! -2,-20! 2,-20! 2,-24! 6,-24! 6,-4!', { rough: 0.4 }),
      fish: form('-15,0! -8,-9 6,-10 15,-1! 6,8 -8,8', { w: [1.2, 2.4], rough: 0.3 }), tail: form('-12,0! -26,-11! -22,0! -26,10!', { w: [1.2, 2.4], rough: 0.3 }), fin: brush('-2,-9,1 -6,-15,3 -11,-13,.5', { rough: 0.2 }), tie: blot('3,7! 7,7! 6,10! 8,17! 5,20! 2,17! 4,10!', { rough: 0.2 }),
    };
  }
  /* 0,0 is the middle of its floor. c: {ink, glass, water, fish, tie}. fear 0..1, see {x} -1..1 */
  function tank(g, t, A, c, o) {
    const w = 46, h = 60, fear = clamp(o.fear || 0), slosh = o.slosh || 0, top = -h + 13;
    g.fillStyle = c.ink; g.fillRect(-w - 5, -h - 4, w * 2 + 10, h + 9); g.fillStyle = c.glass; g.fillRect(-w, -h, w * 2, h);
    g.save(); g.beginPath(); g.rect(-w, -h, w * 2, h); g.clip();
    g.beginPath(); for (let x = -w; x <= w; x += 6) g.lineTo(x, top + Math.sin(x * 0.12 + t * (2.4 + slosh * 9)) * (1.4 + slosh * 9)); g.lineTo(w, 4); g.lineTo(-w, 4); g.closePath(); g.fillStyle = c.water; g.fill(); if (c.water === c.glass) { g.lineWidth = 2.4; g.strokeStyle = c.ink; g.stroke(); }
    A.castle.fill(g, c.ink); dot(g, -14, -10, 4, 7, c.water); g.fillStyle = c.ink; for (let i = 0; i < 12; i++) dot(g, -w + 5 + i * 8, 0, 6, 4 + (i * 7 % 3), c.ink);
    const swim = Math.sin(t * 0.55), dir = o.see === undefined ? (Math.cos(t * 0.55) > 0 ? 1 : -1) : o.see, x = lerp(16 + swim * 15, -14, fear), y = lerp(-31 + Math.sin(t * 1.3) * 4, -14, fear) + Math.sin(t * 31) * fear * 0.8, sz = 1.05;
    at(g, x, y, Math.sin(t * 1.9) * 0.06, dir > 0 ? sz : -sz, () => {
      g.save(); g.translate(-12, 0); g.scale(0.75 + 0.3 * Math.sin(t * (6 + fear * 16)), 1); g.translate(12, 0); A.tail.draw(g, c.fish, c.ink); g.restore();
      A.fin.fill(g, c.ink); A.fish.draw(g, c.fish, c.ink); A.tie.fill(g, c.tie); dot(g, 7, -2.5, 4.6, 4.8 + fear * 1.4, c.ink); dot(g, 7, -2.5, 3.2, 3.4 + fear * 1.4, c.glass); dot(g, 8, -2.4, 1.3, 1.3, c.ink);
      if (o.sigh > 0.05) { const q = lerp(-9, -1.6, o.sigh); quad(g, c.fish, 1, -10, 12.6, -10, 12.6, q, 1, q); line(g, [[1, q, 2], [12.6, q, 2]], c.ink); }        // the deputy sighs when he sighs
    }, sz);
    if (o.sigh > 0.4) { const r = 7 * smooth(0.4, 1, o.sigh); dot(g, x + dir * (19 + r), y - 3, r + 1.6, r + 1.6, c.ink); dot(g, x + dir * (19 + r), y - 3, r, r, c.glass); }
    for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i * 0.37) % 1; dot(g, x + dir * 17 + Math.sin(u * 9) * 2, lerp(y - 2, top + 3, u), 2.6, 2.6, c.ink); dot(g, x + dir * 17 + Math.sin(u * 9) * 2, lerp(y - 2, top + 3, u), 1.4, 1.4, c.glass); }
    g.restore();
    quad(g, c.ink, -w + 5, -h + 3, -w + 12, -h + 3, -w + 8, -h + 11, -w + 5, -h + 11);
  }
  const FISH_LOUD = { ink: INK, glass: PAPER, water: C.deep, fish: C.hot, tie: INK };
  const FISH_INK = { ink: INK, glass: PAPER, water: PAPER, fish: PAPER, tie: INK };

  /* the red pen, point at 0,60 */
  function redPen(g, K) {
    const b = (color, e) => { g.fillStyle = color; g.beginPath(); g.moveTo(-6 - e, -52 - e); g.lineTo(6 + e, -52 - e); g.lineTo(7 + e, 38); g.lineTo(1.5 + e * 0.8, 62 + e); g.lineTo(-1.5 - e * 0.8, 62 + e); g.lineTo(-7 - e, 38); g.closePath(); g.fill(); };
    b(K.ink, 3); b(RED, 0); quad(g, K.pale, -4, -44, -1.5, -44, -1.5, 28, -4, 28); g.fillStyle = K.ink; g.fillRect(-9, -40, 18, 4); g.fillRect(-4, -64, 8, 11); quad(g, K.ink, 8, -40, 12, -40, 11, -6, 8, -6); quad(g, K.pale, -7, 40, 7, 40, 2, 55, -2, 55);
  }
  /* His hands are his own: BT.Figure.hand's pose words, but longer, with a joint in every finger that you notice, and fingers that grow out of the palm instead of standing on it. o: back, shade, prop */
  const ROOT = [[-20, -56], [-7, -61], [7.5, -59], [19.5, -51]], BONE1 = [40, 45, 42, 32], BONE2 = [33, 37, 34, 26], THICK = [14.8, 15.2, 14.4, 12.4], LONG = 1.42;
  function bony(g, p, skin, o) {
    const ink = skin.ink, fill = skin.fill, nail = skin.nail, back = o.back, c = { w: [1.4, 4.4], ink }, plain = nail === fill; P.hand.draw(g, fill, ink); if (o.shade !== false) P.hand.within(g, () => P.handSh.fill(g, ink));
    if (!back) { line(g, [[-23, -36, 0.6], [-9, -32, 3], [0, -17, 2.8], [-4, 2, 0.6]], ink); line(g, [[-17, -46, 0.5], [2, -41, 2.2], [16, -45, 0.5]], ink); }
    if (o.prop) o.prop();
    const D = ROOT.map((k, i) => {
      const u = clamp(p.curl[i], -0.1, 1.1), a = (p.lean || 0) + (p.spread || 0) * (i - 1.4) * 0.21, t1 = u * 1.38, t2 = t1 + u * 1.72, dx = Math.sin(a), dy = -Math.cos(a), l1 = BONE1[i] * Math.cos(t1), l2 = BONE2[i] * Math.cos(t2), mx = k[0] + dx * l1, my = k[1] + dy * l1;
      return { k, u, w: THICK[i] * (1 + 0.12 * u), a, dx, dy, mx, my, x: mx + dx * l2, y: my + dy * l2, rx: k[0] * 0.72, ry: k[1] + 17 };
    });
    const tip = (f) => { const k = back ? 1 - smooth(0.4, 0.7, f.u) : smooth(0.55, 0.8, f.u); if (k < 0.05) return; const q = f.u > 0.5 ? -1 : 1; at(g, f.x + f.dx * q * f.w * 0.12, f.y + f.dy * q * f.w * 0.12, f.a + (q < 0 ? Math.PI : 0), k, () => { dot(g, 0, 0, f.w * 0.34, f.w * 0.55, ink); dot(g, 0, 0.5, f.w * 0.34 - 1.7, f.w * 0.55 - 1.8, nail); }); };
    for (let i = 3; i >= 0; i--) {
      const f = D[i], w = f.w, m = (a, b, k) => lerp(a, b, k); if (f.u >= 0.5) { tube(g, [[m(f.rx, f.k[0], 0.5), m(f.ry, f.k[1], 0.5), w], [f.mx, f.my, w * 1.1]], fill, c); tube(g, [[f.mx, f.my, w * 1.12], [f.x, f.y, w * 0.92]], fill, { ...c, round: 1 }); tip(f); continue; }
      tube(g, [[f.rx, f.ry, w * 0.86], [f.k[0], f.k[1], w * 1.12], [m(f.k[0], f.mx, 0.55), m(f.k[1], f.my, 0.55), w * 0.88], [f.mx, f.my, w * 1.06], [m(f.mx, f.x, 0.5), m(f.my, f.y, 0.5), w * 0.84], [f.x, f.y, w * 0.72]], fill, { ...c, blunt: 1.2 });
      line(g, [[f.mx - w * 0.36, f.my + 2, 0.4], [f.mx, f.my - 1.4, 2.3], [f.mx + w * 0.34, f.my + 2, 0.4]], ink); line(g, [[f.mx - w * 0.26, f.my + 6, 0.3], [f.mx, f.my + 3.6, 1.4], [f.mx + w * 0.24, f.my + 6, 0.3]], ink); tip(f);
    }
    // skin runs from the palm up into every straight finger. only where two of them part does the brush come down between them, and stop
    g.fillStyle = fill; for (const f of D) if (f.u < 0.5 || back) { const w = f.w * 0.36, nx = -f.dy * w, ny = f.dx * w; g.beginPath(); g.moveTo(f.rx - 6, f.ry + 5); g.lineTo(f.k[0] - nx, f.k[1] - ny); g.lineTo(f.k[0] + f.dx * 7 - nx * 0.6, f.k[1] + f.dy * 7 - ny * 0.6); g.lineTo(f.k[0] + f.dx * 7 + nx * 0.6, f.k[1] + f.dy * 7 + ny * 0.6); g.lineTo(f.k[0] + nx, f.k[1] + ny); g.lineTo(f.rx + (o.shade === false || f.k[0] < 10 ? 6 : 0), f.ry + 5); g.fill(); }
    for (let i = 0; i < 3; i++) { const a = D[i], b = D[i + 1]; if (!back && (a.u > 0.5 || b.u > 0.5)) continue; const x = (a.k[0] + b.k[0]) / 2, y = (a.k[1] + b.k[1]) / 2; line(g, [[x + (a.dx + b.dx) * 4.5, y - 8, 3.4], [x, y + 1, 3], [x * 0.9, y + 11, 0.5]], ink); }
    if (back) for (const f of D) line(g, [[f.k[0] * 0.92, f.k[1] + 9, 0.6], [f.k[0] * 0.66, f.k[1] * 0.62, 2.6], [f.k[0] * 0.42, f.k[1] * 0.34, 0.5]], ink);
    const a = p.thumb === undefined ? -0.9 : p.thumb, b = p.tuck || 0, jx = -19 + Math.sin(a) * 27, jy = -17 - Math.cos(a) * 27, tx = jx + Math.sin(a + b) * 22 * LONG, ty = jy - Math.cos(a + b) * 22 * LONG;
    tube(g, [[-12, -6, 19], [lerp(-12, jx, 0.55), lerp(-6, jy, 0.55), 16], [jx, jy, 17.4], [lerp(jx, tx, 0.5), lerp(jy, ty, 0.5), 12.6], [tx, ty, 11.4]], fill, { ...c, blunt: 1.25 }); dot(g, -11, -5, 9.6, 9, fill);
    line(g, [[jx - 5, jy + 1, 0.4], [jx, jy - 1, 2.1], [jx + 5, jy + 1.5, 0.4]], ink); if (back || a > -0.1) at(g, tx + Math.sin(a + b) * 1.5, ty - Math.cos(a + b) * 1.5, a + b, 1, () => { dot(g, 0, 0, 4.4, 6.8, ink); dot(g, 0, 0.4, plain ? 2.8 : 2.9, 5.1, nail); });
  }
  /* his other hand: a sleeve through o.from and the elbow, a cuff, long fingers. o.sleeve paints the arm, o.prop is what he holds.
     From above to below, from its back to its palm, from full to empty: it does all that outside of the picture, on the right, and comes back finished. Nobody has a hand as thin as paper */
  function reach(g, t, p, K, skin, o) {
    const c = Math.cos(p.wrist), d = Math.sin(p.wrist), out = 260 * Math.max(0, 1 - p.flip * p.flip) ** 2, x = p.hand[0] + out, y = p.hand[1], f = p.flip < 0 ? Math.min(p.flip, -0.6) : Math.max(p.flip, 0.6);
    o.sleeve([[o.from[0], o.from[1], o.thick], [p.elbow[0] + out * 0.8, p.elbow[1], o.thick * 0.88], [x - d * 34, y + c * 34, o.thick * 0.62]]);
    at(g, x - d * 20, y + c * 20, p.wrist, o.s * 0.86, () => P.cuffAt(g, K));
    at(g, x, y, p.wrist, f * o.s, () => bony(g, p.fingers, skin, { back: p.flip < 0, shade: c > 0.2, prop: o.prop }), o.s);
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
    const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.66, 1, n), u = (t * 0.47) % 1, peek = Math.max(a * pulse(u, 0.3, 0.35, 0.52 + 0.22 * b, 0.6 + 0.22 * b), c * 0.94), m = p.mouth, j = Stage.calm ? 0 : c * Math.sin(t * 35) * 1.3, hug = c * smooth(0.6, 1, big ? p.held : p.pen), k = Math.max(b * 0.75, c), o = p.open;
    return { ...p, x: lerp(p.x, big ? -20 : -17, c), y: p.y - 9 * c + 5 * peek * (1 - c), turn: lerp(p.turn, -0.13, c), size: p.size * (1 - 0.03 * c), lead: F.mix(p.lead, [big ? 0.2 : 0.1, 1, 1], peek), open: [lerp(Math.max(o[0], o[0] + 0.24 * peek), 1.16, k), lerp(Math.max(o[1], o[1] + 0.26 * peek), 1.12, k)], sq: [p.sq[0] * (1 - k), p.sq[1] * (1 - k)], iris: p.iris * (1 - 0.42 * k), brow: [[lerp(p.brow[0][0], 18, b), lerp(p.brow[0][1], -0.6, b)], [lerp(p.brow[1][0], 21, b), lerp(p.brow[1][1], -0.65, b)]],
      mouth: { ...m, w: lerp(m.w, big ? 52 : 44, b), l: lerp(m.l, -5 + 5 * c, b), r: lerp(m.r, -6 + 5 * c, b), top: lerp(m.top, 2, b), skew: (m.skew || 0) * (1 - b), open: lerp(m.open, 10 + 3 * c, b), grit: lerp(m.grit || 0, 1, b), tooth: lerp(m.tooth, 9, b) }, bead: b, spro: Math.max(p.spro, c), drum: p.drum * (1 - b), grip: Math.max(p.grip, 0.5 * b + 0.5 * c), fish: Math.max(p.fish, 0.4 * a + 0.6 * b),
      hand: F.mix(p.hand, big ? [146 + j, -338] : [140 + j, -196], hug), elbow: F.mix(p.elbow, big ? [262, -430] : [226, -262], hug), wrist: lerp(p.wrist, big ? 3.34 : 3.62, hug), fingers: F.mix(p.fingers, big ? GRAB : { ...HOLD, curl: [0.62, 0.7, 0.8, 0.86] }, hug), ...(big ? { tilt: lerp(p.tilt, 0.2, hug), see: lerp(p.see, 0.2, hug), spin: Math.max(p.spin, 0) } : {}) };
  }
  /* it comes out at the temple, waits to see if anybody noticed, and goes */
  function sweat(g, t, p, K) { if ((p.bead || 0) < 0.1) return; const u = (t * 0.4) % 1, y = u < 0.45 ? 0 : 62 * inCubic((u - 0.45) / 0.55), z = 8.5 * p.bead * smooth(0, 0.18, u) * (1 - smooth(0.93, 1, u)); if (z > 1) F.drop(g, -66 - 5 * u, -34 + y, z, Math.PI / 2, K.deep && K.skin === C.pale ? C.pale : K.skin, K.ink); }

  const swing = (t) => Math.sin(t * 0.7) * 0.6 + Math.sin(t * 0.43 + 1) * 0.4;
  const leanAt = (t, s, who) => (s.mood === 'idle' && !s.morph && !s.calm ? F.beat(t, 8.4, 3.4, 0.36, 0.16, 1.2) * (1 - smooth(0.05, 0.3, who.pose.nerve)) : 0);
  /* he sighs. his eyes do not close for it: there is a slit, and he is in it. not in the first second after something has happened, though */
  const SLIT = 0.74, sighAt = (t, s, who) => (s.mood === 'idle' && !s.morph ? F.beat(t, 8.4, 2.3, 0.4, 0.4, -3.4) * smooth(0.7, 1.2, s.moodT) * (1 - smooth(0.05, 0.3, who.pose.nerve)) : 0);

  function student(g, t, s) {
    const p = P.pose(s, t), calm = s.calm ? 0 : 1, lean = leanAt(t, s, P), sigh = sighAt(t, s, P), lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, breath = Math.sin(t * 1.25);
    g.save(); g.translate(noise1(t * 40, 6) * 9 * blow * calm, p.sag * 60 - blow * 5);
    P.body.fill(g, INK); g.fillStyle = INK; if (p.sag > 0.01) g.fillRect(-240, -330, 480, 30);
    wash(g, HAIR, PAPER, C.deep, (c) => { P.pin.fill(g, c); P.folds.fill(g, c); });
    P.shirt.fill(g, PAPER); P.lapel.forEach((l) => l.fill(g, PAPER));
    wash(g, TIE, PAPER, C.hot, (c) => tie(g, t, p, -74, 22, 0, c));
    P.wing.forEach((w) => w.draw(g, PAPER, INK)); lamp(g, t, blow);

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

    // ---- the desk, and the only one in the building he likes
    at(g, 178, -2, 0, 1, () => { plateVP(g); if (p.hug > 0.5) { g.translate(-54 + Math.sin(t * 34) * 1.2, -84); g.rotate(0.08); g.scale(1.5, 1.5); } else g.translate(0, -30); wash(g, TIE, FISH_INK, FISH_LOUD, (K) => tank(g, t, P.tank, K, { fear: Math.max(p.fish, lit), slosh: Math.max(blow, p.mouth.open > 20 ? 0.3 : 0), sigh })); });
    if (p.over < 0.5) otherArm(g, t, s, p);
    g.restore();
  }
  /* it used to hang in the middle of the room */
  function lamp(g, t, blow) {
    at(g, 126, -290, Math.sin(t * 1.5) * 0.09 + Math.sin(t * 21) * 0.2 * blow, 1, () => {
      line(g, [[0, -34, 2], [0, -4, 2]], PAPER); line(g, [[0, -4, 2], [0, 34, 2]], INK); dot(g, 0, 66, 11, 13, INK); dot(g, 0, 66, 8, 10, tint(BRASS, PAPER, C.accent));
      quad(g, INK, -7, 30, 7, 30, 12, 40, 34, 66, -34, 66, -12, 40); line(g, [[-10, 46, 0.6], [-20, 60, 3], [-26, 63, 0.6]], PAPER);
    });
  }
  function plateVP(g) { quad(g, INK, -58, -31, 58, -31, 62, 6, -62, 6); wash(g, BRASS, PAPER, C.accent, (c) => quad(g, c, -54, -28, 54, -28, 58, 3, -58, 3)); say(g, 'VICE', 0, -17, 12, INK); say(g, 'PRINCIPAL', 0, -5.5, 15, INK); }
  function otherArm(g, t, s, p) {
    const tap = s.mood === 'idle' ? Math.max(0, Math.sin(t * 2.1)) * 4 : 0; P.cuffAt = inkCuff;
    reach(g, t, { ...p, hand: [p.hand[0], p.hand[1] + tap] }, DAY, tint(SKIN, PALE, WARM), { from: [222, -330], thick: 92, s: 0.92, sleeve: (q) => blackSleeve(g, q), prop: p.pen > 0.5 ? () => at(g, -16, -112, 3.05, 1.05, () => redPen(g, DAY)) : null });
  }
  const PALE = { fill: PAPER, ink: INK, nail: PAPER, hi: PAPER };
  /* pinstripes run down a sleeve */
  function pins(g, a, N, color, u = [-0.3, 0, 0.3]) {
    g.strokeStyle = color; g.lineWidth = 1.5;
    for (const k of u) { g.beginPath(); for (let i = 0; i < a.length; i++) g.lineTo(a[i][0] + N[i][0] * a[i][2] * k, a[i][1] + N[i][1] * a[i][2] * k); g.stroke(); }
  }
  /* down to the floor. on its way it takes in the page */
  function tie(g, t, p, y0, y1, k, paper) {
    const [kx, ky, kr] = p.knot, w = Math.sin(t * 1.1) * 3 + kr * 26, q = [[kx, y0 + ky + 10, 17], [kx + w * 0.6, lerp(y0, y1, 0.4), 25], [w, lerp(y0, y1, 0.8), 32], [w * 1.2, y1, 33]];
    tube(g, q, paper, { w: [1.6, 3.4], blunt: 0.7, inside: (c, a, N) => { c.fillStyle = INK; for (let i = 2; i < a.length + 3; i += 5) { const A = a[Math.min(i, a.length - 1)], B = N[Math.min(i, a.length - 1)], z = A[2] * 0.6; c.beginPath(); c.moveTo(A[0] + B[0] * z, A[1] + B[1] * z - 7); c.lineTo(A[0] - B[0] * z, A[1] - B[1] * z + 5); c.lineTo(A[0] - B[0] * z, A[1] - B[1] * z + 15); c.lineTo(A[0] + B[0] * z, A[1] + B[1] * z + 3); c.fill(); } } });
    at(g, kx, y0 + ky, kr, 1, () => P.knotShape.draw(g, paper, INK));
  }
  /* a spider with a cuff: five fingertips on the corner of your work */
  const LEGS = [[-44, -68, -64, -34, -54, 21, 12.5], [-18, -76, -26, -42, -20, 33, 14], [8, -76, 14, -42, 14, 35, 14.5], [32, -69, 48, -38, 46, 27, 13.5]];
  function spider(g, t, o) {                                          // o: K skin edges, tap(i), press, sleeve(points)
    const K = o.K;
    o.sleeve([[-46, -320, 104], [-40, -230, 92], [-14, -150, 60]]);
    tube(g, [[24, -98, 24], [66, -72, 18], [80, -34, 15.5], [78, 4 + o.press * 2, 12]], K.skin, { w: [1.4, 4.4], ink: K.ink, blunt: 1.1 }); at(g, 79, 0 + o.press * 2, 0, 1, () => { dot(g, 0, 0, 4.4, 7, K.ink); dot(g, 0, 0.6, 2.8, 5.2, K.nail); });
    P.palm.draw(g, K.skin, K.ink); for (const l of LEGS) line(g, [[l[0] * 0.5 - 6, -106, 0.5], [l[0] * 0.8 - 2, -92, 2.6], [l[0] * 0.96, -78, 0.8]], K.ink);
    LEGS.forEach((l, i) => {
      const u = o.tap(i) * 13, z = l[6], y = l[5] - u + o.press * 3, ky = l[3] - u * 0.7 - o.press * 6;
      tube(g, [[l[0], l[1], z * 1.45], [(l[0] + l[2]) / 2, (l[1] + ky) / 2 - 2, z * 1.3], [l[2], ky, z * 1.42], [lerp(l[2], l[4], 0.6) + (i - 1.5) * 2, lerp(ky, y, 0.5), z * 1.12], [l[4], y - 5, z]], K.skin, { w: [1.4, 4.6], ink: K.ink, blunt: 1.15, round: 1, inside: (c) => { c.fillStyle = K.ink; c.beginPath(); c.moveTo(l[0] + z * 0.8, l[1] - 12); c.quadraticCurveTo(l[2] + z * 0.1, l[1] + 14, l[2] + z * 0.42, ky); c.quadraticCurveTo(l[2] + z * 0.2, 0, l[4] + z * 0.2, y + 4); c.lineTo(l[4] + z * 2, y); c.lineTo(l[2] + z * 2, ky); c.lineTo(l[0] + z * 2, l[1] - 12); c.fill(); } });
      line(g, [[l[2] - z * 0.5, ky + 2, 0.6], [l[2] - 1, ky - 4, 3], [l[2] + z * 0.4, ky + 1, 0.6]], K.ink); line(g, [[l[2] - z * 0.36, ky + 9, 0.4], [l[2] - 1, ky + 5, 1.8], [l[2] + z * 0.3, ky + 8, 0.4]], K.ink);
      at(g, l[4] - 1.4, y - 6, (i - 1.5) * -0.05, 1, () => { dot(g, 0, 0, z * 0.33, 7.4, K.ink); dot(g, 0, 0.6, z * 0.33 - 1.5, 5.6, K.nail); });
    });
    at(g, -12, -134, 0.12, 0.88, () => P.cuffAt(g, K));
  }
  function studentHand(g, t, s) {
    const p = P.pose(s, t), q = corner(70, 0), up = smooth(0, 1, s.lift);
    const tap = (i) => { const k = ((t * Math.max(1, p.drum)) % 2.6) * 3.4 - (3 - i) * 0.42; return p.drum > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : clamp(up * 3 - i * 0.3); };
    if (up < 0.985) {
      g.save(); g.translate(q.x - up * 120, q.y - up * 270 + p.sag * 14); g.rotate(-up * 0.25);
      if (up < 0.3) for (const [i, l] of LEGS.entries()) dot(g, l[4] + 9 + tap(i) * 4, l[5] - 2 - tap(i) * 4, 10, 6, INK, 0.3);
      P.cuffAt = inkCuff; wash(g, SKIN, DAY, ALIVE, (K) => spider(g, t, { K, tap, press: p.grip + s.hurt, sleeve: (a) => blackSleeve(g, a) }));
      g.restore();
    }
    if (p.over >= 0.5) otherArm(g, t, s, p);
  }
  const inkCuff = (c) => { P.cuff.draw(c, PAPER, INK); dot(c, 24, 0, 5, 5, INK); if (wet.k[BRASS] >= 0.5) dot(c, 24, 0, 3.4, 3.4, C.hot); };
  /* black on black: only the stripes and the two edges say there is an arm */
  const blackSleeve = (g, q) => tube(g, q, INK, { w: [0, 0], blunt: 0.2, inside: (c, a, N) => { for (const [k, w] of [[-0.49, 3], [-0.24, 1.5], [0.02, 1.5], [0.27, 1.5], [0.49, 3]]) line(c, a.filter((_, i) => i % 4 === 0 || i === a.length - 1).map((r, i, L2) => [r[0] + N[Math.min(i * 4, a.length - 1)][0] * r[2] * k, r[1] + N[Math.min(i * 4, a.length - 1)][1] * r[2] * k, w * smooth(0.05, 0.6, i / (L2.length - 1))]), k * k > 0.2 ? PAPER : tint(HAIR, PAPER, C.deep)); } });

  /* ================================================================ STREET
     Looking up. Everything with an edge leans in toward the same point, which is behind his head. */
  const VP = 470, UP = (u, y) => u * (y + VP) / VP;                   // where a line that is at x = u on the pavement has got to at height y
  function block(g, u0, u1, y0, y1, color) { quad(g, color, UP(u0, y0), y0, UP(u1, y0), y0, UP(u1, y1), y1, UP(u0, y1), y1); }
  /* a building, or a filing cabinet. in this town there is no difference. b0 b1 its foot at y 90, t0 t1 its roof */
  function cabinetTower(g, b0, b1, t0, t1, top, front, lines, lit, sd) {
    const Q = rnd(sd), X = (u, y) => { const k = (90 - y) / (90 - top); return lerp(lerp(b0, t0, k), lerp(b1, t1, k), u); }, cell = (u0, u1, y0, y1, col) => quad(g, col, X(u0, y0), y0, X(u1, y0), y0, X(u1, y1), y1, X(u0, y1), y1);
    blot(`${X(-0.04, top)},${top - 7}! ${X(1.04, top)},${top - 7}! ${X(1.04, top)},${top + 5}! ${X(1, top)},${top + 5}! ${X(1, 110)},110! ${X(0, 110)},110! ${X(0, top)},${top + 5}! ${X(-0.04, top)},${top + 5}!`, { rough: 0.8 }).fill(g, C.ink); cell(0.06, 0.94, top + 6, 110, front);
    let y = top + 11, h = 24; const dark = b0 + b1 > 0 ? [0.62, 0.94] : [0.7, 0.94];
    while (y < 100) { cell(0.06, 0.94, y + h, y + h + 5, C.ink); if (Q() < 0.8) { cell(0.2, 0.56, y + h * 0.18, y + h * 0.52, Q() < 0.4 ? lit : lines); cell(0.3, 0.46, y + h * 0.68, y + h * 0.84, lines); } y += h + 5; h *= 1.16; }
    if (front !== C.ink) cell(dark[0], dark[1], top + 6, 110, C.ink);
  }
  function paintSky(g, mode) {
    seed(163000 + mode * 60); g.fillStyle = [C.hot, C.ink, C.hot][mode]; g.fillRect(-500, -520, 1000, 1400);
    if (mode === 2) for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + 0.1; blot(`${Math.cos(a) * 60},${-222 + Math.sin(a) * 60}! ${Math.cos(a - 0.11) * 900},${-222 + Math.sin(a - 0.11) * 900}! ${Math.cos(a + 0.09) * 900},${-222 + Math.sin(a + 0.09) * 900}!`, { rough: 2.4, step: 12 }).fill(g, C.ink); }
    if (mode === 0) for (const q of ['-430,-338,8 -300,-346,30 -180,-336,16 -120,-344,3', '-430,-300,3 -330,-306,13 -190,-300,3', '-400,-282,1 -340,-280,6 -290,-284,1', '420,-268,2 330,-276,12 236,-266,1.5', '190,-330,1 260,-334,7 330,-328,1']) brush(q, { rough: 1.4, dry: 0.4 }).fill(g, C.ink);
    const [front, lines, lit] = [[C.ink, C.deep, C.accent], [C.deep, C.ink, C.hot], [C.ink, C.hot, C.accent]][mode];
    for (const q of [[-590, -470, -392, -320, -330, 13], [600, 470, 398, 322, -318, 14], [-450, -330, -322, -246, -206, 15], [462, 336, 330, 262, -238, 16]]) cabinetTower(g, Math.min(q[0], q[1]), Math.max(q[0], q[1]), Math.min(q[2], q[3]), Math.max(q[2], q[3]), q[4], front, lines, lit, q[5]);
  }
  /* the building itself. mode 0 a suit, 1 what is filed in it, 2 lights out */
  const EDGE = '-44,-226! -152,-210! -164,-212! -164,-196! -156,-194! -345,90! 345,90! 156,-194! 164,-196! 164,-212! 152,-210! 44,-226!';
  function windows(g, us, y0, y1, w, dark, lit, sd, odds) {
    const Q = rnd(sd); let y = y0, h = 9;
    while (y < y1) { for (const u of us) block(g, u, u + w, y, y + h, Q() < odds ? lit : dark); y += h * 1.62; h *= 1.115; }
  }
  function paintSuit(g, mode) {
    seed(165000 + mode * 60);
    const I = C.ink, base = [C.deep, C.deep, I][mode], suit = form(EDGE, { w: [3, 7], shade: 0.2, rough: 0.8 });
    suit.draw(g, base, I);
    suit.within(g, () => {
      for (let u = -330; u < -170; u += 32) block(g, u, u + 2.4, -230, 90, I);
      windows(g, [-352, -320, -288, -256, -224], -186, 90, 20, I, C.accent, 5, 0.2);
      blot('74,-240! 92,-150 118,-60 160,90! 400,90! 400,-240!', { rough: 1.2 }).fill(g, I);
      feather('78,-226 94,-150 118,-62 156,70', { n: 40, len: [10, 34], w: 9, dir: Math.PI + 0.35, flat: 1 }).fill(g, I);
      windows(g, [206, 238, 270, 302], -186, 90, 20, mode === 2 ? I : C.deep, C.accent, 9, 0.42);
      block(g, -400, 400, -192, -187, I); brush('-160,-200,1 -100,-206,3 -52,-212,1', { rough: 0.4 }).fill(g, C.pale);
    });
    // the collar, for the moment when there is nobody in it
    blot('-46,-234! 46,-234! 40,-196 36,-150! -36,-150! -40,-196', { rough: 0.6 }).fill(g, I); dot(g, 0, -222, 45, 15, I); for (const d of ['-46,-222! -54,-190 -44,-168! -8,-146! -22,-190 -38,-212!', '46,-222! 54,-190 44,-168! 8,-146! 22,-190 38,-212!']) form(d, { w: [2, 4] }).draw(g, C.pale, I);
    // the shirt is the pavement, the tie is the road
    blot('-40,-150! 40,-150! 108,90! -108,90!', { rough: 0.6 }).fill(g, I); blot('-36,-150! 36,-150! 100,90! -100,90!', { rough: 0.6 }).fill(g, C.pale); quad(g, I, 20, -150, 36, -150, 100, 90, 62, 90);
    const lap = form('-34,-158! -86,-172! -112,-138! -90,-122! -128,-112! -122,-40 -96,90! -92,90! -72,-10 -46,-100', { w: [2, 5], shade: 0.4 }), rap = form('34,-158! 86,-172! 112,-138! 90,-122! 128,-112! 122,-40 96,90! 92,90! 72,-10 46,-100', { w: [2, 5], shade: 0.4 });
    lap.draw(g, base, I); rap.draw(g, I, I); rap.within(g, () => { brush('44,-150,1 60,-80,7 92,30,8 104,90,8', { rough: 0.6 }).fill(g, base === I ? C.deep : base); });
    lap.within(g, () => { blot('-60,-170! -84,-140 -78,-110! -96,-104 -88,-40 -70,60! -40,60! -40,-170!', { rough: 1 }).fill(g, I); }); brush('-108,-138,.6 -88,-124,2.4 -78,-122,.8', { rough: 0.3 }).fill(g, C.pale); brush('-124,-108,1 -118,-44,3 -98,60,2', { rough: 0.4 }).fill(g, C.pale); brush('126,-108,1 119,-44,2.4 99,60,1.6', { rough: 0.4 }).fill(g, mode === 2 ? C.deep : C.deep);
  }
  function paintClock(g, mode) {                                      // school issue, 1931. r 168
    const face = [C.accent, C.hot, C.pale][mode], I = C.ink;
    dot(g, 5, 7, 184, 184, I); dot(g, 0, 0, 182, 182, I); dot(g, 0, 0, 176, 176, mode === 2 ? C.accent : C.deep); dot(g, 0, 0, 170, 170, I); dot(g, 0, 0, 164, 164, face);
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, q = i % 5 ? 156 : 150; if (mode === 2 && i > 19 && i < 41) continue; line(g, [[Math.sin(a) * q, -Math.cos(a) * q, i % 5 ? 2 : 6], [Math.sin(a) * 163, -Math.cos(a) * 163, i % 5 ? 2 : 7]], I); }
    for (let i = 1; i < 13; i++) { if (mode === 2 && i > 3 && i < 9) continue; const a = i / 12 * TAU; say(g, String(i), Math.sin(a) * 131, -Math.cos(a) * 131 + 2, 38, I); }
  }

  /* ================================================================ TOWER */
  function buildTower() {
    seed(166000); T = { sprites: [], pose: poise(steady(SUIT, SUIT_SPEED), 1), look: F.gaze(300) };
    const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); T.sprites.push(s); return s; };
    T.suit = [0, 1, 2].map((m) => bake((g) => paintSuit(g, m), [-356, -236, 356, 84], { still: true }));
    T.clock = [0, 1, 2].map((m) => bake((g) => paintClock(g, m), [-186, -186, 194, 194], { still: true }));
    T.block = form('-80,-34! 86,-34! 90,32! -84,32!', { w: [2.4, 6], shade: 0.8 }); T.blockSh = blot('58,-40! 62,-10 66,40! 100,40! 100,-40!'); T.grain = all(['-76,-24,.5 -20,-27,2 40,-22,.6', '-78,22,.5 -50,25,1.8 -20,24,.5'], brush, { rough: 0.4 });
    T.sheet = [
      bake((g) => { form('-26,-34! 26,-34! 26,34! -26,34!', { w: [2, 4], rough: 0.5 }).draw(g, C.pale, C.ink); quad(g, C.ink, -18, -26, 6, -26, 6, -20, -18, -20); for (let i = 0; i < 4; i++) quad(g, C.ink, -18, -12 + i * 8, 18 - (i * 13) % 11, -12 + i * 8, 18 - (i * 13) % 11, -9.4 + i * 8, -18, -9.4 + i * 8); at(g, 8, 20, -0.3, 1, () => { g.lineWidth = 2.4; g.strokeStyle = C.hot; g.strokeRect(-12, -7, 24, 14); quad(g, C.hot, -8, -2, 8, -2, 8, 2, -8, 2); }); }, [-32, -40, 34, 42], { still: true }),
      bake((g) => { form('-34,-22! -12,-22! -6,-28! 12,-28! 16,-22! 34,-22! 34,24! -34,24!', { w: [2, 4], rough: 0.5 }).draw(g, C.accent, C.ink); quad(g, C.ink, -26, -8, 8, -8, 8, -4, -26, -4); quad(g, C.hot, 12, 4, 26, 4, 26, 16, 12, 16); }, [-40, -34, 42, 32], { still: true }),
      bake((g) => { form('-38,-6! 40,0! -26,22! -20,6!', { w: [2, 4], rough: 0.5 }).draw(g, C.pale, C.ink); quad(g, C.ink, -20, 6, 40, 0, -26, 22); }, [-44, -14, 48, 30], { still: true }),
    ];
    T.street = merge(blot('-560,62! -420,58 -380,64 -300,60 -200,66 0,60 200,66 300,60 420,64 560,58! 560,900! -560,900!', { rough: 1.4, step: 9 }), // the school, for scale. it fits under his shoe
      ...['300,64! 300,40! 318,40! 318,30! 334,18! 350,30! 350,40! 372,40! 372,64!', '333,20! 333,2! 335,2! 335,20!', '335,2! 349,6! 335,11!', '-352,64! -354,38 -368,34 -364,16 -348,10 -334,18 -334,34 -346,38 -346,64!', '-318,64! -319,20! -330,16! -330,12! -316,14! -315,64!'].map((q) => blot(q, { rough: 0.6 })));
    T.queue = [-300, -286, -272, 286, 274].map((x, i) => blot(`${x - 4},64! ${x - 4},52 ${x - 2},49! ${x - 4},45 ${x},41 ${x + 4},45 ${x + 2},49! ${x + 4},52 ${x + 4},64!`, { rough: 0.3 }));
    T.who = {}; T.guest = { id: null, old: null, t: -9 }; T.hairClock = blot('-146,-66! -176,-110 -168,-160 -118,-204 -44,-216! -34,-222! 40,-222 122,-204 170,-160 178,-108 148,-62! 140,-94 116,-120! 68,-138 6,-134 -44,-158! -62,-136 -104,-118 -132,-96!', { rough: 1, step: 6 });
    T.hairShine = merge(...['-30,-206,8 60,-202,20 146,-150,10|8', '-10,-180,6 60,-176,16 120,-138,8|7', '-52,-200,7 -118,-184,14 -154,-132,8|6'].map((q) => { const [a, n] = q.split('|'); return bristles(a, { n: +n, w: 2 }); })); T.hairPart = brush('-38,-216,1 -42,-190,4 -44,-160,2', { rough: 0.3 });
  }
  /* a stamp, hanging from its knob at 0,0. see 0..1 how much of the business end is showing; below 0 we look down on it. o.up turns the letter on the rubber, so that it stands upright however he holds the thing */
  function stamp(g, see, letter, o = {}) {
    const I = C.ink, ry = 54 * Math.abs(see), y = 82, bell = (e) => { g.beginPath(); g.moveTo(-9 - e, 8); g.bezierCurveTo(-10 - e, 44, -44 - e, 44, -50 - e, y - 10 - e); g.lineTo(-52 - e, y + e * 0.4); g.lineTo(52 + e, y + e * 0.4); g.lineTo(50 + e, y - 10 - e); g.bezierCurveTo(44 + e, 44, 10 + e, 44, 9 + e, 8); g.closePath(); g.fill(); };
    const foot = () => { dot(g, 0, y, 58, ry + 5, I); dot(g, 0, y, 52, ry, C.hot); if (see > 0.12) { g.save(); g.translate(0, y); g.scale(1, ry / 54); dot(g, 0, 0, 43, 43, C.pale); dot(g, 0, 0, 38, 38, C.hot); say(g, letter || 'F', 1, 4, 66, C.pale, o.up || 0); g.restore(); } };        // a real one would be the wrong way round. this one wants to be read
    if (see <= 0) foot(); dot(g, 1.5, 1, 22, 21, I); dot(g, 0, 0, 17.5, 17.5, C.accent);
    g.fillStyle = I; bell(4.5); g.fillStyle = C.accent; bell(0); quad(g, I, 10, 12, 14, 40, 50, 72, 51, y, 22, y, 16, 60, 6, 40, 4, 12); line(g, [[-8, 20, 1], [-14, 46, 3], [-38, 66, 1]], C.pale); dot(g, 6, 5, 9, 10, I); dot(g, -6, -6, 4, 5, C.pale, 0.6);
    if (see > 0) foot();
  }
  const GRAB = { curl: [0.36, 0.44, 0.52, 0.6], spread: 0.35, thumb: -0.2, tuck: 0.5, lean: -0.05 }, SCOLD = { curl: [0, 0.98, 1, 1], spread: 0, thumb: 0.85, tuck: 0.6, lean: 0 };
  /* the same words as MR, and: held 1 the stamp is in his hand, else it is at stamp [x, y, turn, see]. tank [x, y, turn] the roof tank
     haa 0..1 he breathes on it, like anyone with a stamp
     blinds 0..1 he is a building, he has them      cuckoo 0..1 it has been in there all along */
  const UP_AWAY = [250, -640, 0], ROOF = [-139, -236, 0];
  const SUIT = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, eye: 1.02, open: [0.48, 0.46], sq: [0.12, 0.16], slant: [-0.22, -0.22], iris: 0.72, wince: [0, 0], brow: [[4, -0.42], [7, -0.46]], gloom: 0, spro: 0,
      mouth: { w: 52, l: -11, r: -13, top: 3, open: 0, skew: 0, tooth: 10, low: 0, grit: 0, tongue: 0, lip: 6 },
      hand: [190, -368], wrist: 3.14, flip: -1, fingers: GRAB, elbow: [300, -440], held: 1, stamp: UP_AWAY, tilt: 0, see: 0.54, over: 0, knot: [0, 0, 0], grip: 0, drum: 1, sag: 0, fish: 0, lead: [0, 0, 0], haa: 0, tank: ROOF, spin: 0, ring: 0, from: [360, -520], blinds: 0, cuckoo: 0, cross: 0, bead: 0,
    },
    smug: (mt, t) => ({
      y: -6, turn: -0.07, open: [0.3, 0.26], sq: [0.7, 0.75], slant: [-0.1, -0.1], brow: [[13, -0.3], [17, -0.3]], mouth: { w: 60, l: -20, r: -22, top: 6, open: 0 },
      hand: [130 + Math.sin(t * 5) * 2.5, -88], wrist: -1.42 + Math.sin(t * 5) * 0.05, flip: 1, fingers: { curl: [0.3, 0.46, 0.7, 0.84], spread: 0.1, thumb: 0.1, tuck: 0.2, lean: 0 }, elbow: [320, -78], from: [440, -30], held: 0, knot: [Math.sin(t * 5) * 4, 0, Math.sin(t * 5) * 0.09],
    }),
    think: (mt, t) => ({
      x: -12, turn: 0.14, open: [0.62, 0.42], sq: [0, 0.15], slant: [-0.3, 0.1], lead: [-0.75, -0.6, 0.85], brow: [[15, -0.5], [1, 0.14]], mouth: { w: 32, l: 1, r: -4, top: 1, open: 0, skew: 0.7 },
      hand: [140, -112], wrist: -0.27 + Math.sin(t * 1.7) * 0.02, flip: 1, fingers: { curl: [Math.max(0, Math.sin(t * 2.4)) * 0.22, 0.86, 0.92, 0.96], spread: 0, thumb: -0.7, tuck: 0.3, lean: -0.05 }, elbow: [290, 40], from: [350, 190], held: 0, drum: 2.2,
    }),
    rattled: (mt, t) => ({
      y: -14, turn: -0.03, open: [1.25, 1.3], sq: [0, 0], slant: [-0.4, -0.4], iris: 0.34, brow: [[20, -0.5], [24, -0.55]], spro: 1, mouth: { w: 46, l: 2, r: 2, top: 1, open: 14, grit: 1, tooth: 9 },
      hand: [186, -132], wrist: 0.08 + Math.sin(t * 30) * 0.015, flip: 1, fingers: { curl: [0, 0, 0, 0], spread: 1.1, thumb: -1, tuck: 0, lean: 0 }, elbow: [280, 30], from: [350, 200], held: 0, stamp: [214 + mt * 40, -330 - 80 * mt + 900 * mt * mt, mt * 5], grip: 1, drum: 0, fish: 1, tank: [ROOF[0], ROOF[1] - Math.abs(Math.sin(t * 9)) * 6 * (1 - smooth(0.4, 1.2, mt)), Math.sin(t * 18) * 0.08 * (1 - smooth(0.4, 1.4, mt))], spin: -1.6 * (1 - smooth(0, 0.5, mt)),
    }),
    /* the jaw goes down like an elevator with the cable cut. there are people in there */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.5, 1.2, mt) * 0.75, w = mt > 0.3 && !Stage.calm ? Math.sin(t * 36) : 0;
      return {
        x: -4 + w * 2, y: -6 - 10 * b, turn: -0.04 + w * 0.008, wince: [0, 0], open: [1.35, 1.3], sq: [0, 0], slant: [-0.6, -0.6], iris: 0.3, lead: [0, 0.75, 1], brow: [[30, -0.7], [34, -0.75]], mouth: { w: 34 + 5 * b, l: 9, r: 7, top: -6, open: (52 + 66 * b) * k + w * 2, grit: 0, tooth: 9, low: 7, tongue: 0, skew: 0 }, spro: 1,
        hand: [196, -150], wrist: 0.2, flip: 1, fingers: { curl: [0.3, 0.1, 0.2, 0.4], spread: 1.1, thumb: -1, tuck: 0.5, lean: 0 }, elbow: [300, 20], from: [400, 190], held: 0, knot: [6, 6 + 30 * b * k, 0.2], grip: 1, drum: 0, fish: 1, tank: [ROOF[0], ROOF[1] - 26 * b * Math.max(0, 1 - mt * 3), -0.24 * b * (1 - smooth(0.2, 0.8, mt))], spin: 2, ring: b, cuckoo: b,
      };
    },
    /* the principal is not in. two fingers, though */
    dread: (mt, t) => ({
      y: -4, turn: 0.01, open: [1.28, 1.32], sq: [0, 0], slant: [-0.5, -0.5], iris: 0.32, brow: [[18, -0.6], [20, -0.6]], mouth: { w: 34, l: 6, r: 6, top: 1, open: 0 }, spro: 1, blinds: track(mt, [[0, 0], [0.1, 1, true]]),
      hand: [300, 300], wrist: 0, flip: 1, fingers: F.hand.fist, elbow: [380, 320], from: [460, 340], held: 0, grip: 1, drum: 0, fish: 1, spin: 0.2,
    }),
    /* one does not. a hand on the heart, or where it would be. not one floor of him moves */
    crossed: (mt, t) => {
      const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.55], [0.3, 0.44]]), w = Math.exp(-Math.max(0, mt - 0.08) * 7) * Math.sin(mt * 46) * (Stage.calm ? 0 : 1);
      return {
        x: 30 * j, y: 26 * j - 12, turn: 0.15 * j - 0.03, open: [1.3, 1.24], sq: [0, 0], slant: [-0.1, 0.25], iris: 0.5, cross: smooth(0.05, 0.16, mt), brow: [[28, -0.6], [2, 0.5]], mouth: { w: 24, l: 9, r: 11, top: -4, open: 9 * smooth(0.1, 0.22, mt), skew: 0.5, tooth: 6 }, spro: 1,
        hand: [132, -62 - 8 * w], wrist: -1.12 + 0.06 * w, flip: 1, fingers: { curl: [0.05, 0.02, 0.06, 0.14], spread: 0.62, thumb: -0.7, tuck: 0.2, lean: 0 }, elbow: [310, -30], from: [430, 40], held: 0, stamp: [214 + mt * 30, -330 - 60 * mt + 900 * mt * mt, mt * 5], knot: [8 * j, 3, 0.16 * j + 0.1 * w], grip: 0.8, drum: 0, fish: 1, tank: [ROOF[0] + 14 * j, ROOF[1] + 6 * j, 0.13 * j + 0.06 * w], spin: 0,
      };
    },
    /* he breathes on the rubber, the way you do. he does not blink while he does it */
    windup: (mt, t) => {
      const k = smooth(0, 0.7, mt), q = (t * 0.62) % 1, haa = smooth(0.32, 0.42, q) * (1 - smooth(0.82, 0.94, q)), j = Stage.calm ? 0 : k;
      return {
        x: -8, y: 10 - haa * 5 + (1 - haa) * -5, turn: 0.06, size: 1.05, open: [0.72, 0.74], sq: [0.3, 0.3], slant: [0.42, 0.42], iris: 0.46, brow: [[-7, 0.72], [-7, 0.72]], gloom: 1, haa,
        mouth: { w: lerp(56, 27, haa), l: lerp(-19, 3, haa), r: lerp(-20, 2, haa), top: lerp(5, -6, haa), open: lerp(17, 34, haa), grit: 1 - haa, tooth: 8, tongue: haa * 0.8 },
        hand: [248 + Math.sin(t * 41) * 1.4 * j, -72 - haa * 6], wrist: -0.98, flip: 1, elbow: [336, 26], from: [430, 190], tilt: 1.72, see: 0.44, held: 1, grip: 1, drum: 0, fish: 0.5, spin: 1,
      };
    },
    attack: (mt) => (Object.assign({
      x: track(mt, [[0, -8], [0.24, 6], [0.33, 14, 1], [1, 0]]), y: track(mt, [[0, 10], [0.24, -22], [0.33, 56, 1], [1, 6]]), size: track(mt, [[0, 1.05], [0.24, 0.98], [0.33, 1.22, 1], [1, 1.02]]), turn: track(mt, [[0, 0.06], [0.24, 0.07], [0.33, -0.05, 1], [1, 0]]),
      open: [1.15, 1.2], slant: [0.7, 0.7], iris: 0.46, brow: [[0, 0.8], [0, 0.8]], gloom: track(mt, [[0.2, 1], [0.34, 0]]), mouth: { w: 58, l: -16, r: -16, top: 0, open: track(mt, [[0, 17], [0.24, 28], [0.33, 48, 1], [1, 16]]), tooth: 12, low: 10, tongue: 0.8 },
      hand: track(mt, [[0, [248, -72]], [0.23, [206, -372]], [0.33, [146, -176], 1], [0.74, [146, -172]], [1.05, [190, -368]]]), wrist: track(mt, [[0, -0.98], [0.2, 2.9], [0.33, 3.14, 1]]), flip: track(mt, [[0.02, 1], [0.2, -1]]), elbow: track(mt, [[0, [336, 26]], [0.23, [330, -430]], [0.33, [262, -330], 1], [1.05, [300, -440]]]), from: track(mt, [[0, [430, 190]], [0.2, [360, -520]]]), tilt: track(mt, [[0, 1.72], [0.23, -0.3], [0.33, 0, 1]]), see: track(mt, [[0.2, 0.44], [0.33, 0.12, 1], [0.8, 0.12], [1, 0.54]]),
      over: mt > 0.27 && mt < 0.86 ? 1 : 0, grip: 1, drum: 0, fish: 1, tank: [ROOF[0], ROOF[1] - 34 * Math.sin(Math.PI * clamp((mt - 0.33) / 0.3)), 0.2 * Math.sin(Math.PI * clamp((mt - 0.33) / 0.3))], spin: 1, ring: mt > 0.3 && mt < 0.7 ? 1 : 0,
    }, T.busy > 0 ? { over: 0, hand: track(mt, [[0, [248, -72]], [0.05, [252, -52]], [0.22, [214, -700]], [0.98, [206, -700]], [1.17, [190, -368]]]), elbow: track(mt, [[0, [336, 26]], [0.05, [336, 36]], [0.22, [330, -760]], [0.98, [310, -760]], [1.17, [300, -440]]]), from: track(mt, [[0.05, [430, 190]], [0.2, [390, -700]], [0.98, [370, -700]], [1.17, [360, -520]]]) } : null)),
    /* he bends down to say it to your face */
    roar: (mt, t) => ({
      y: 60 + Math.sin(t * 27) * 2, turn: Math.sin(t * 4.5) * 0.03, size: 1.2, open: [0.95, 1], sq: [0.1, 0.1], slant: [0.6, 0.6], iris: 0.5, brow: [[2, 0.75], [2, 0.75]], mouth: { w: 60, l: -8, r: -8, top: -8, open: 48 + Math.sin(t * 23) * 5, tooth: 13, low: 11, tongue: 1 },
      hand: [178, -92], wrist: 0.1 + Math.sin(t * 10) * 0.15, flip: 1, fingers: SCOLD, elbow: [270, 50], from: [330, 200], held: 0, grip: 1, drum: 0, fish: 1, spro: 0.4, spin: 1, ring: 0.7,
    }),
    /* the building comes down. he saves one thing */
    dying: (mt, t, s) => {
      const k = inCubic((mt - (s.enraged > 0.7 ? 2.3 : 0.62)) / 1.7), c = smooth(0.06, 0.42, mt), hop = Math.sin(Math.PI * clamp((mt - 0.06) / 0.36));
      return {
        x: track(mt, [[0, 0], [0.3, -14], [1.6, -26]]), y: track(mt, [[0, -14], [0.3, 0], [1.6, 26]]), turn: track(mt, [[0, 0], [0.4, -0.12], [1.9, -0.32]]), open: [lerp(1.25, 0, smooth(0.55, 1.25, mt)), lerp(1.3, 0, smooth(0.55, 1.15, mt))], sq: [0, 0], slant: [-0.6, -0.6], iris: 0.7, lead: [0.8, -0.1, smooth(0.1, 0.4, mt) * 0.9], brow: [[16, -0.85], [18, -0.85]],
        mouth: { w: 40, l: track(mt, [[0, 6], [1.5, -4]]), r: track(mt, [[0, 5], [1.5, -6]]), top: 2, open: 0 }, spro: 0.8, hand: [160 + Math.sin(t * 2) * 3, track(mt, [[0, 40], [0.3, -60, true], [3, -52]])], wrist: 0.04, flip: 1, fingers: { curl: [0.2, 0.3, 0.3, 0.16], spread: 1.25, thumb: -1.05, tuck: 0.4, lean: 0 }, elbow: [190, 90], from: [220, 260], held: 0, grip: 1, drum: 0, sag: k * 420, fish: 1 - smooth(1, 1.6, mt),
        tank: [lerp(ROOF[0], 166, c) + Math.sin(t * 2) * 3 * c, lerp(ROOF[1], -184, c) - hop * 70, hop * 0.4], ring: 1 - smooth(0.7, 1.1, mt), knot: [0, 0, 0.12],
      };
    },
  };
  const SUIT_SPEED = { hurt: 0.05, crossed: 0.05, dread: 0.08, attack: 0.08, rattled: 0.15, windup: 0.5, dying: 0.09, smug: 0.42, think: 0.42, roar: 0.22 };
  const BIG = { fill: C.pale, ink: C.ink, nail: C.accent, hi: C.pale };

  /* the road. cars use it. they stop when he leans over */
  const road = (y) => 12 + 66 * Math.pow(clamp((y + 116) / 196), 1.2);
  function traffic(g, t, w) {
    for (const [i, off, lane, v, kind] of [[0, 0, 1, 0.075, 0], [1, 0.45, -1, 0.06, 1], [2, 0.7, 1, 0.075, 2], [3, 0.12, -1, 0.06, 2]]) {
      const u0 = (t * v + off) % 1, u = lane > 0 ? 1 - u0 : u0, y = -104 + 184 * Math.pow(u, 1.7), s = lerp(0.12, 1.05, Math.pow(u, 1.45)), x = lane * road(y) * 0.5 + w(y);
      at(g, x, y, 0, s, () => {
        const h = kind === 0 ? 34 : 18, c = [C.accent, C.pale, C.ink][kind]; g.fillStyle = C.ink; g.fillRect(-18, -h - 3, 36, h + 7); g.fillStyle = c; g.fillRect(-15, -h, 30, h); g.fillStyle = kind === 2 ? C.deep : C.ink; g.fillRect(-11, -h + 4, 22, h * 0.36);
        for (const d of [-1, 1]) dot(g, d * 9, -4, 3.4, 3, lane > 0 ? C.hot : kind === 1 ? C.ink : C.accent); if (kind === 0) { g.fillStyle = C.ink; g.fillRect(-15, -h * 0.42, 30, 3); }
      });
    }
  }
  function tieRoad(g, t, p) {
    const y0 = -118 + p.knot[1], w = (y) => Math.sin(t * 0.9 + y * 0.012) * 3 * clamp((y + 118) / 120) + p.knot[0] * (1 - clamp((y + 118) / 150)), side = (d, e) => { for (let i = 0; i <= 9; i++) { const k = d > 0 ? i / 9 : 1 - i / 9, y = lerp(y0, 84, k); g.lineTo(d * (road(y) + e) + w(y), y); } };
    g.fillStyle = C.ink; g.beginPath(); side(1, 5); side(-1, 4); g.fill(); g.fillStyle = C.hot; g.beginPath(); side(1, 0); side(-1, 0); g.fill();
    g.save(); g.beginPath(); side(1, 0); side(-1, 0); g.clip();
    g.fillStyle = C.ink; g.beginPath(); for (let i = 0; i <= 9; i++) { const y = lerp(y0, 84, i / 9); g.lineTo(road(y) * 0.86 + w(y), y); } g.lineTo(120, 84); g.lineTo(60, y0); g.fill();
    for (let i = 0; i < 8; i++) { const a = -104 + 196 * Math.pow(i / 8, 1.6), b = -104 + 196 * Math.pow((i + 0.5) / 8, 1.6), z = road(a) * 0.045, q = road(b) * 0.045; quad(g, C.pale, w(a) - z, a, w(a) + z, a, w(b) + q, b, w(b) - q, b); }
    traffic(g, t, w); g.restore();
    at(g, p.knot[0], y0, p.knot[2], 1, () => { quad(g, C.ink, -27, -22, 27, -22, 19, 16, -18, 16); quad(g, C.hot, -22, -18, 22, -18, 14, 12, -14, 12); quad(g, C.ink, 8, -18, 22, -18, 14, 12, 4, 12); });
  }
  const greySleeve = (g, q) => tube(g, q, C.deep, { w: [2.4, 6], blunt: 0.2, ink: C.ink, inside: (c, a, N) => { F.combed(c, a, N, 0.16, C.ink, 5); pins(c, a, N, C.pale, [-0.36, -0.2, -0.04]); } });
  const bigCuff = (c) => { P.cuff.draw(c, C.pale, C.ink); P.cuff.within(c, () => quad(c, C.ink, 18, -30, 50, -30, 50, 30, 24, 30)); dot(c, 6, 0, 6.5, 6.5, C.ink); dot(c, 6, 0, 4, 4, C.hot); };

  function rightArm(g, t, s, p) {
    let q = p.held <= 0.5 && p.stamp[1] > -560 ? p.stamp : null; if (p.held > 0.5) T.fall = null; const o = T.fall, dt = o ? t - o.t : 0;        // what he has let go of falls to the end, whatever he feels in the meantime, or until he has it again. there is only one
    if (q) T.fall = { q, t, v: o && dt > 0 && dt < 0.1 ? (q[1] - o.q[1]) / dt : 0 }; else if (o) { if (dt < 0 || dt > 0.3 || o.q[1] > 120) T.fall = null; else if (dt > 0) { const got = p.held > 0.03; o.v = got ? o.v * 0.6 : o.v + 1800 * dt; o.q = [o.q[0] + (got ? 2500 : 30) * dt, o.q[1] + o.v * dt, o.q[2] + 5 * dt]; o.t = t; } if (T.fall) q = o.q; }        // the hand takes it along on its way out
    if (q && q[1] < 120) at(g, q[0], q[1], q[2], 1, () => stamp(g, 0.42, 'F'));
    P.cuffAt = bigCuff; const f = p.flip, swg = swing(t * 1.4) * 0.16 * (p.over ? 0 : 1) + s.hurt * Math.sin(t * 24) * 0.2;
    const hang = () => { g.translate(-2, -104); g.scale(Math.sign(f), 1); g.rotate(-p.wrist + p.tilt + swg); stamp(g, p.see, 'F', { up: -p.tilt }); };
    reach(g, t, p, DUSK, BIG, { from: p.from, thick: 96, s: 1.02, sleeve: (q) => greySleeve(g, q), prop: p.held > 0.5 ? () => { g.save(); hang(); g.restore(); } : null });
  }
  /* ---- phase two: what is filed in him. one drawer for every member of staff you put in the nurse's office today */
  const DRAWER = [[104, -178, 104, 40, 1, 66], [112, -112, 132, 46, 1, 34], [-206, -186, 104, 40, -1, 44], [96, -40, 140, 46, 1, 34]];        // x y w h, which way it slides, how far up the light reaches
  const STAFF = {                                                     // only for pictures taken outside the game: the hallway knows everybody
    history: { who: '-36,60! -32,28 -14,18 -13,4! -46,6 -30,-22 0,-36 30,-22 46,6! 13,4 14,18 32,28 36,60!', eyes: [-6, 10, 6, 10, 3.6] }, myth: { who: '-46,60! -40,22 -48,2! -38,-14 -46,-28! -28,-34 -22,-46! 0,-52 22,-46! 28,-34 46,-28! 38,-14 48,2! 40,22 46,60!', eyes: [-13, -8, 14, -9, 7.5] },
    biology: { who: '-30,60! -26,30 -18,20 -20,0! -30,-10 -46,-12! -34,-18 -46,-38! -28,-24 -25,-46! -18,-22 -8,-14! 8,-14! 18,-22 25,-46! 28,-24 46,-38! 34,-18 46,-12! 30,-10 20,0! 18,20 26,30 30,60!', eyes: [-8, 6, 9, 6, 5] }, literature: { who: '-32,60! -36,22 -26,-10 -12,-32 8,-37 22,-25! 54,-13! 24,-7! 27,12 35,32 40,60!', eyes: [8, -18, 8, -18, 5] },
  };
  /* who is in there, and who is about to be quoted */
  function record() {
    const run = BT.Game && BT.Game.run, D = run && run.duel, sp = D && D.plan && D.plan.special, list = run && run.beaten && run.beaten.filter((id) => id !== 'principal');
    return { list: list && list.length ? list.slice(-4) : ['history', 'myth', 'biology', 'literature'], now: sp ? sp.id : null };
  }
  function person(id) {
    if (!T.who[id]) { const q = (BT.Cine && BT.Cine.ROOMS && BT.Cine.ROOMS[id]) || STAFF[id] || STAFF.myth; T.who[id] = { shape: blot(q.who, { rough: 0.7, seed: 166500 }), eyes: q.eyes }; }
    return T.who[id];
  }
  /* k 0 shut .. 1 pulled out into your face; hot: this one is being consulted */
  function drawer(g, t, [x, y, w, h, d, tall], k, id, i, hot, see) {
    const cx = x + w / 2, z = 1 + 0.2 * k, fx = cx + d * 13 * k, fy = y + h / 2 + 20 * k, fw = w / 2 * z, fh = h / 2 * z;
    quad(g, C.ink, x - 4, y - 4, x + w + 4, y - 4, x + w + 4, y + h + 4, x - 4, y + h + 4);
    if (k > 0.05) {
      quad(g, C.ink, x - 4, y - 2, x + w + 4, y - 2, fx + fw + 5, fy + fh, fx - fw - 5, fy + fh);
      const up = (hot ? 74 : 56) * k + Math.sin(t * 1.3 + i * 2) * 4, q = person(id), top = y - tall * k;
      quad(g, C.ink, x + 4, y + 4, x + 12, top - 5, x + w - 12, top - 5, x + w - 4, y + 4); quad(g, hot ? C.accent : C.hot, x + 5, y + h, x + 15, top, x + w - 15, top, x + w - 5, y + h);        // the light is on in there
      at(g, cx + d * 4 + Math.sin(t * 0.7 + i) * 6, fy - fh + 34 - up, Math.sin(t * 0.9 + i * 3) * 0.06, 0.8, () => {
        q.shape.fill(g, C.ink); const [ax, ay, bx, by, er] = q.eyes, shut = F.blink(t, 3.1, i * 0.9) > 0.4;
        for (const [ex, ey] of [[ax, ay], [bx, by]]) { if (!er) { quad(g, C.pale, ex - 6, ey - 6, ex + 6, ey - 6, ex + 6, ey + 6, ex - 6, ey + 6); continue; } if (shut) { line(g, [[ex - er, ey, 1], [ex + er, ey, 2]], C.pale); continue; } dot(g, ex, ey, er * 1.25, er * 1.25, C.pale); dot(g, ex + see.x * er * 0.5, ey + see.y * er * 0.5, er * 0.5, er * 0.5, C.ink); }
      });
    }
    if (hot && k > 0.5) at(g, cx, y - tall * k - 8, -0.04 + Math.sin(t * 5) * 0.02, Math.min(1, k), () => { quad(g, C.ink, -50, -12, 50, -12, 54, 13, -54, 13); quad(g, C.hot, -46, -9, 46, -9, 50, 10, -50, 10); say(g, 'EXHIBIT A', 0, 1.5, 17, C.pale); });
    quad(g, C.ink, fx - fw - 4, fy - fh - 4, fx + fw + 6, fy - fh - 4, fx + fw + 6, fy + fh + 7, fx - fw - 4, fy + fh + 7); quad(g, C.accent, fx - fw, fy - fh, fx + fw, fy - fh, fx + fw, fy + fh, fx - fw, fy + fh);
    quad(g, C.ink, fx + fw * 0.72, fy - fh, fx + fw, fy - fh, fx + fw, fy + fh, fx + fw * 0.6, fy + fh);
    quad(g, C.ink, fx - 27, fy - fh + 5, fx + 27, fy - fh + 5, fx + 27, fy - fh + 23, fx - 27, fy - fh + 23); quad(g, C.pale, fx - 24, fy - fh + 7.5, fx + 24, fy - fh + 7.5, fx + 24, fy - fh + 20.5, fx - 24, fy - fh + 20.5); quad(g, C.hot, fx - 18, fy - fh + 12, fx + 12 - i * 4, fy - fh + 12, fx + 12 - i * 4, fy - fh + 16, fx - 18, fy - fh + 16);
    line(g, [[fx - 19, fy + 3, 3], [fx - 14, fy + 11, 5], [fx + 14, fy + 11, 5], [fx + 19, fy + 3, 3]], C.ink);
  }
  /* the one he is about to quote gets the drawer you can see best: next to his face, or under the bell once the clock is there */
  function cabinet(g, t, s, late, e, eyes) {
    const rec = record(), best = late ? 3 : 0, want = rec.now && (s.mood === 'windup' || s.mood === 'attack') ? rec.now : null, V = T.guest;
    if (want !== V.id) { V.old = V.id; V.id = want; V.t = t; }
    const rest = rec.list.filter((id) => id !== V.id), dt = t - V.t, turning = dt >= 0 && dt < 0.3; let n = 0;
    DRAWER.forEach((d, i) => {
      const open = outBack(clamp((e - 0.24 - i * 0.05) / 0.06)); let id, hot = false, k = open;
      if (i === best && V.id) { id = V.id; hot = true; if (turning) k = open * (dt < 0.1 ? 1 - dt / 0.1 : outBack((dt - 0.1) / 0.2)); } else { id = rest[n++ % Math.max(1, rest.length)] || V.id; if (i === best && turning) k = open * outBack(dt / 0.3); }
      drawer(g, t, d, k * (hot ? 1.12 : 1), id, i, hot, eyes);
    });
  }
  /* his mouth is a drawer too. the handle is the smile */
  function jawDrawer(g, t, p, talk) {
    const w = 72, d = 9 + Math.sin(t * 1.1) * 2 + (p.mouth.open + talk) * 0.95, y = 104 + d, I = C.ink, skew = (p.mouth.skew || 0) * 8;
    quad(g, I, -w - 6, 72, w + 7, 72, w + 11 + skew, y + 58, -w - 9 + skew, y + 58); quad(g, C.hot, -w + 4, 82, w - 4, 82, w - 2, y + 8, -w + 2, y + 8); quad(g, I, w - 26, 82, w - 3, 82, w - 1, y + 8, w - 26 - d * 0.22, y + 8);        // it has a side, and the side is in the dark
    for (let i = 0; i < 9; i++) { const x = -w + 9 + i * 16; quad(g, C.pale, x - 6.6, 77, x + 6.6, 77, x + 5.6, 91 + (i % 2), x - 5.6, 91 + (i % 2)); }
    for (let i = 0; i < 6; i++) { const x = -52 + i * 21 + skew, h = 11 + (i * 5) % 9 + Math.sin(t * 2 + i) * 1.4; quad(g, I, x - 13, y + 6, x - 12, y - h - 3, x + 8, y - h - 3, x + 11, y + 6); quad(g, i % 2 ? C.pale : C.accent, x - 10, y + 6, x - 9.4, y - h, x + 5.6, y - h, x + 8, y + 6); }
    quad(g, I, -w - 4 + skew, y - 4, w + 5 + skew, y - 4, w + 10 + skew, y + 56, -w - 8 + skew, y + 56); quad(g, C.accent, -w + skew, y, w + skew, y, w + 4 + skew, y + 49, -w - 4 + skew, y + 49); quad(g, I, 48 + skew, y, w + skew, y, w + 4 + skew, y + 49, 40 + skew, y + 49);
    quad(g, I, -29 + skew, y + 4, 27 + skew, y + 4, 27 + skew, y + 26, -29 + skew, y + 26); quad(g, C.pale, -26 + skew, y + 7, 24 + skew, y + 7, 24 + skew, y + 23, -26 + skew, y + 23); say(g, 'YOU', -1 + skew, y + 16, 17, C.hot);
    const m = p.mouth, q = m.l < 0 ? 1 : 0.2; line(g, [[-40 + skew, y + 33 - 3 * q, 2], [-34 + skew, y + 33, 6], [-14 + skew, y + 33 + 7 * q, 5], [12 + skew, y + 33 + 7 * q, 5], [32 + skew, y + 33, 6], [38 + skew, y + 33 - 3 * q, 2]], I);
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
    if (op > 6) dot(g, 0, 104 + op * 0.62, 62, 10 + op * 0.34, C.hot);
    const th = op > 6 ? 0.62 - op * 0.004 : 1; for (let i = 0; i < 5; i++) { const a = -1 + i * 0.4 + 0.02, b = a + 0.36, m = (a + b) / 2, H1 = Hh(m) * th, mx = m * W0 * (Math.abs(m) > 0.7 ? 0.965 : 1); quad(g, C.pale, a * W0, U(a) - 2, b * W0, U(b) - 2, b * W0 - 1, U(b) + H1, a * W0 + 1, U(a) + H1); const sz = (op > 6 ? 30 : 36) * (Math.abs(m) > 0.7 ? 0.9 : 1), ty = U(m) + H1 * 0.5; if (i === 1) line(g, [[mx - sz * 0.27, ty - sz * 0.3, 5], [mx + sz * 0.27, ty - sz * 0.33, 6, 1], [mx + sz * 0.02, ty + sz * 0.05, 5.5], [mx - sz * 0.08, ty + sz * 0.38, 6]], I); else say(g, String(8 - i), mx, ty, sz, I); }
    if (op > 9) for (let i = 0; i < 4; i++) { const a = -0.46 + i * 0.235, b = a + 0.205, y = (k) => U(k) + Hh(k) - 4, h = Math.min(20, op * 0.8); quad(g, C.pale, a * W0, y(a), b * W0, y(b), b * W0 - 1, y(b) - h, a * W0 + 1, y(a) - h); }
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
    // the hair stayed
    const lift = p.spro * 10 + rg * Math.abs(Math.sin(t * 30)) * 4; g.save(); g.translate(0, -lift); T.hairClock.fill(g, I); T.hairShine.fill(g, C.deep); T.hairPart.fill(g, C.pale); at(g, 34, -146, -p.spro * 1.6 + Math.sin(t * 1.1) * 0.05, 1, () => line(g, [[0, -6, 2], [26, 10, 5], [30, 34, 4], [18, 46, 1]], I)); g.restore();
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-62, -36, 36], [62, -36, 36]], mouth: [0, 40, 74], chin: [0, 142 + op * 0.7], brow: [0, -88, 70], top: [0, -118, 96, 46], k: 1.55 });
  }
  /* tick, tock. it is still a tie */
  function pendulum(g, t, s, p, lean) {
    const n = Math.floor(t), u = outBack(clamp((t - n) / 0.22)), a = lerp(n % 2 ? -1 : 1, n % 2 ? 1 : -1, u) * 0.27 * (1 - lean) * (s.mood === 'dying' ? Math.max(0, 1 - s.moodT * 0.8) : 1);
    at(g, p.knot[0], -92 + p.knot[1], a, 1, () => { quad(g, C.ink, -16, -8, 16, -8, 34, 96, 0, 128, -34, 96); quad(g, C.hot, -11, -8, 11, -8, 28, 94, 0, 120, -28, 94); quad(g, C.ink, 7, -8, 11, -8, 28, 94, 0, 120, 14, 88); for (let i = 0; i < 4; i++) quad(g, C.pale, -2 - i, 10 + i * 23, 2 + i, 10 + i * 23, 2.6 + i, 22 + i * 23, -2.6 - i, 22 + i * 23); });
    quad(g, C.ink, -28, -112, 28, -112, 20, -76, -20, -76); quad(g, C.hot, -22, -108, 22, -108, 15, -80, -15, -80); quad(g, C.ink, 8, -108, 22, -108, 15, -80, 4, -80);
  }

  function boss(g, t, s) {
    const p = T.pose(s, t), calm = s.calm ? 0 : 1, lean = leanAt(t, s, T), sigh = sighAt(t, s, T), blow = s.hurt * s.hurt, breath = Math.sin(t * 1.1), e = s.enraged, files = e > 0.22, late = e > 0.74, down = clamp((e - 0.5) / 0.24), st = late ? 2 : files ? 1 : 0;
    const talk = s.talk * 14 * Math.abs(Math.sin(t * 11));
    g.save(); g.translate(noise1(t * 40, 6) * 12 * blow * calm, p.sag - blow * 7);
    if (p.sag > 1) { g.translate(0, 80); g.rotate(-0.0004 * p.sag); g.translate(0, -80); }
    if (!late) at(g, 0, -250 + breath * 1.2, 0, 1, () => { T.clock[st].draw(g); clockHands(g, t, s, st); });
    const hx = p.x + swing(t) * 2 * (1 - lean), hy = -262 + p.y - breath * 1.5 * (1 - lean) + sigh * 9 + lean * 44 - s.beat * 3, size = 0.93 * p.size * (1 + lean * 0.24) * (1 - blow * 0.04), see = T.look(s, t, hx, late ? hy + 30 : hy);
    const eyes = { x: lerp(lerp(see.x, p.lead[0], p.lead[2]), 0, lean), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.5, lean) }, shut = lean > 0.1 || s.mood === 'dread' || s.mood === 'hurt' || s.mood === 'crossed' ? 0 : Math.max(F.blink(t, 5.6), sigh * SLIT, blow > 0.5 && s.mood !== 'dying' ? 1 : 0);
    const man = () => {
      const m = { ...p.mouth }; m.w += 16 * lean; m.l -= 12 * lean; m.r -= 12 * lean; m.open += lean * 4 * (files ? 5 : 0);
      at(g, hx, hy + inCubic(down) * 260, p.turn + swing(t) * 0.01 * (1 - lean), size, () => {
        head(g, t, { ...p, mouth: files ? { ...m, open: 0 } : m, open: [p.open[0] + lean * 0.5, p.open[1] + lean * 0.52], iris: p.iris * (1 - lean * 0.3) }, files ? FILED : DUSK, { lens: 0.0024, shut, sproing: p.spro, talk: files ? 0 : talk, see: eyes, mouthless: files, top: [0, -60, 66, 40] });
        if (!files && m.open > 40) tenants(g, t, m);
        if (files) { jawDrawer(g, t, { ...p, mouth: m }, talk); if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[EYE[0][0], 2, 28], [EYE[1][0], 3, 28]], mouth: [0, 84, 46], chin: [0, 170 + m.open * 0.9], brow: [0, -58, 58], top: [0, -60, 66, 40] }); }
      });
    };
    if (!late && down <= 0) {                                         // light from the upper left: his head lies across the clock face like a building across a street
      g.save(); g.beginPath(); g.arc(0, -250 + breath * 1.2, 165, 0, TAU); g.clip(); const bend = (x, y, o) => { o[0] = x * (1 + 0.0024 * y); o[1] = y; };
      at(g, hx + 27, hy + 13, p.turn, size, () => { H.hair.fill(g, C.ink, bend); H.face.black(g, C.ink, bend); at(g, 80, 6, 0, -1, () => H.ear.black(g, C.ink), 1); }); g.restore();
    }
    if (down > 0 && !late) man();                                     // into his own collar, like a tortoise
    at(g, 0, 84, 0, 1 + lean * 0.05, () => { g.translate(0, -84 + breath * 1.6 + sigh * 4); T.suit[st].draw(g); if (!late) tieRoad(g, t, p); else pendulum(g, t, s, p, lean); }, 1 + breath * 0.004 + lean * 0.05);
    T.street.fill(g, C.ink); T.queue.forEach((q, i) => { g.save(); g.translate(0, -Math.max(0, Math.sin(t * 5 + i * 1.7)) * 3 * (1 - lean)); q.fill(g, C.ink); g.restore(); }); for (const [x, y] of [[308, 48], [324, 48], [340, 48], [356, 48]]) quad(g, C.accent, x, y, x + 6, y, x + 6, y + 8, x, y + 8);
    if (files) cabinet(g, t, s, late, e, eyes);
    if (!late && (p.sag < 1 || s.mood !== 'dying')) roofTank(g, t, s, p, lean, blow, breath);
    if (!files) plaque(g, t);
    if (!late) { if (down <= 0) man(); } else {
      const pop = outBack((e - 0.74) / 0.22);
      at(g, hx, -222 + (p.y * 0.72) + sigh * 6 - breath * 1.4 + lean * 26 - s.beat * 5, p.turn * 0.8 + swing(t) * 0.02 * (1 - lean), 0.8 * lerp(0.86, 1, pop) * (1 + (p.size - 1) * 0.8 + lean * 0.12) * (1 - blow * 0.05), () => clockHead(g, t, s, p, eyes, { shut, wide: lean * 0.7, lean, still: lean > 0.15, talk }));
      if (p.cuckoo > 0.02) cuckoo(g, t, hx, -222 + p.y * 0.72 + 86, p.cuckoo * outBack(clamp(s.moodT / 0.09)) * (1 - 0.35 * smooth(0.6, 1.2, s.moodT)));
      if (p.sag < 1 || s.mood !== 'dying') roofTank(g, t, s, p, lean, blow, breath);
    }
    if (p.haa > 0.05) for (let i = 0; i < 3; i++) { const u = (t * 1.5 + i * 0.33) % 1, x = hx + 20 + u * 34, y = hy + (late ? 128 : 104) + (i - 1) * 15, q = p.haa * Math.sin(u * Math.PI), W2 = [[x - 14, y, 1], [x + 2, y - 7, 7 * q], [x + 18, y + 3, 6 * q], [x + 34, y - 4, 1]]; if (q > 0.1) { line(g, W2.map((a) => [a[0], a[1], a[2] + 5]), C.ink); line(g, W2, C.pale); } }
    if (p.blinds > 0.02) blinds(g, t, hx, late ? -238 : hy + 2, p.blinds, late ? 1.2 : 1);
    T.busy = Math.max(0, (T.busy || 0) - 1); if (p.over < 0.5 && s.mood !== 'dying' && (!T.busy || s.mood === 'attack')) rightArm(g, t, s, p);
    g.restore();
    if (s.mood === 'dying' && p.over < 0.5) { rightArm(g, t, s, p); if (p.sag >= 1) roofTank(g, t, s, p, 0, 0, 0); }        // this does not go down with the ship
  }
  const FILED = { ...DUSK, iris: C.hot };
  function clockHands(g, t, s, st) { const I = C.ink, a = lerp(-2.4, -0.42, clamp((1 - s.hp) * 1.5)); at(g, 0, 0, Math.PI / 2 - 0.2, 1, () => quad(g, I, -7, 0, 7, 0, 10, -78, 0, -112, -10, -78)); at(g, 0, 0, a, 1, () => quad(g, I, -5, 0, 5, 0, 6, -120, 0, -146, -6, -120)); const n = Math.floor(t); at(g, 0, 0, (n + outBack((t - n) / 0.14)) / 60 * TAU, 1, () => quad(g, st ? C.pale : C.hot, -2, 0, 2, 0, 1.4, -150, -1.4, -150)); }
  /* the third floor. they have been asking to be moved for years */
  function tenants(g, t, m) {
    const k = clamp((m.open - 40) / 60), y0 = 97 + m.top + m.open * 0.42; for (let r = 0; r < 2; r++) for (let i = -1; i < 2; i++) {
      const x = 1 + i * 17, y = y0 + r * 22 * k, w = 6 * k, h = 8 * k; if (h < 2) continue; quad(g, C.accent, x - w, y - h, x + w, y - h, x + w, y + h, x - w, y + h);
      if ((i + r * 2) % 2 === 0 || r) { const a = Math.sin(t * 13 + i * 2 + r) * 0.6; dot(g, x, y - 1 * k, 2.6 * k, 3 * k, C.ink); quad(g, C.ink, x - 3.6 * k, y + h, x - 3 * k, y + 2 * k, x + 3 * k, y + 2 * k, x + 3.6 * k, y + h); if (!r) line(g, [[x + 2 * k, y + 4 * k, 1.8], [x + (5 + a) * k, y - 4 * k, 1.8]], C.ink); }
    }
  }
  /* he is a building: slats, a cord, and a gap exactly as wide as two eyes */
  function blinds(g, t, x, y, k, z) {
    const W2 = 150 * z, top = -132 * z, bot = lerp(top, 152 * z, k), gap = 25 * z * smooth(0.8, 1, k), cx = 0, part = (u, d) => gap * Math.exp(-Math.pow((u - cx) / (72 * z), 4)) * Math.exp(-Math.abs(d) / (34 * z)) * Math.sign(d), step = 17 * z, X = [-1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1].map((q) => q * W2);
    at(g, x + Math.sin(t * 31) * 0.8, y, 0, 1, () => {
      const row = []; for (let v = top; v < bot; v += step) row.push(v + (v >= 0 ? 3 * z : 0)); const up = row.filter((v) => v < 0), dn = row.filter((v) => v >= 0), last = up[up.length - 1], first = dn[0];
      const edge = (v, d) => X.map((u) => [u, v + part(u, v || d) + (v < 0 ? step * 0.5 : -step * 0.5)]);
      g.fillStyle = C.ink; if (up.length) { g.beginPath(); g.moveTo(-W2 - 7, top - 20 * z); g.lineTo(W2 + 7, top - 20 * z); edge(last, -1).reverse().forEach((q) => g.lineTo(q[0] + (Math.abs(q[0]) > W2 - 1 ? Math.sign(q[0]) * 7 : 0), q[1] + 3)); g.closePath(); g.fill(); }
      if (dn.length) { g.beginPath(); edge(first, 1).forEach((q) => g.lineTo(q[0] + (Math.abs(q[0]) > W2 - 1 ? Math.sign(q[0]) * 7 : 0), q[1] - 3)); g.lineTo(W2 + 7, bot + 4); g.lineTo(-W2 - 7, bot + 4); g.closePath(); g.fill(); }
      for (const v of row) for (const [a, b, col] of [[-6.4, 6.4, C.pale], [2.4, 6.4, C.deep]]) { g.beginPath(); X.forEach((u) => g.lineTo(u, v + part(u, v || 1) + a * z)); X.slice().reverse().forEach((u) => g.lineTo(u, v + part(u, v || 1) + b * z)); g.closePath(); g.fillStyle = col; g.fill(); }
      quad(g, C.accent, -W2 - 4, top - 16 * z, W2 + 4, top - 16 * z, W2 + 4, top - 6 * z, -W2 - 4, top - 6 * z); for (const u of [-0.72, 0.72]) line(g, [[u * W2, top, 2.4], [u * W2, bot - 4, 2.4]], C.ink); line(g, [[-W2 * 0.86, top, 2.6], [-W2 * 0.88 + Math.sin(t * 5) * 3, 60 * z, 2.6]], C.hot); dot(g, -W2 * 0.88 + Math.sin(t * 5) * 3, 66 * z, 5, 8, C.ink); dot(g, -W2 * 0.88 + Math.sin(t * 5) * 3, 66 * z, 3, 6, C.hot);
      if (gap > 6) { const z2 = z * smooth(6, 25 * z, gap); for (const [q, w] of [[[[92, 0], [84, 13], [76, 40]], 22], [[[116, 2], [113, 16], [105, 46]], 23], [[[138, 4], [138, 16], [132, 40]], 20]]) {        // out of the dark, over the slat and down: the hand is where he is, behind it
        tube(g, q.map((v, i) => [v[0] * z, v[1] * z2, w * (i === 1 ? 1.12 : 1) * lerp(1, z, 0.5)]), C.pale, { w: [2, 5], ink: C.ink, blunt: 1.1, round: 1 }); const [k, e] = [q[1], q[2]], a = Math.atan2(q[2][0] - q[1][0], 30); line(g, [[(k[0] - 8) * z, (k[1] + 3) * z2, 0.6], [k[0] * z, (k[1] - 1) * z2, 3], [(k[0] + 7) * z, (k[1] + 3) * z2, 0.6]], C.ink);
        at(g, (e[0] - 1) * z, (e[1] - 1) * z2, -a, 1, () => { dot(g, 0, 0, 5.4, 7.6, C.ink); dot(g, 0, 0.6, 3.6, 5.6, C.accent); }); } }
    });
  }
  /* it goes off every hour. it has never gone off like this */
  function cuckoo(g, t, x, y, k) {
    const X = x + 58 * k, Y = y + 20 + 46 * k + Math.sin(t * 29) * 3 * k, n = 9, q = []; for (let i = 0; i <= n; i++) { const u = i / n; q.push([lerp(x, X - 20, u) + (i % 2 ? -5 : 5) * k, lerp(y, Y, u) + (i % 2 ? 15 : -15) * k * (0.6 + 0.4 * u), 6, 1]); }
    line(g, q.map((v) => [v[0], v[1], 11, 1]), C.ink); line(g, q.map((v) => [v[0], v[1], 4.4, 1]), C.accent);
    at(g, X, Y, 0.1 + Math.sin(t * 29 + 1) * 0.08, 0.6 + 0.62 * k, () => {
      T.bird = T.bird || (seed(168800), { body: form('-46,8 -34,-20 -8,-40 20,-38 40,-20 42,4 26,24 -6,32 -34,26 -62,38! -58,18!', { w: [2.6, 6], rough: 0.7 }), wing: form('-30,2 -8,-8 12,2 -4,18 -28,18!', { w: [2, 4.4] }), tuft: blot('0,-36! -10,-60! 6,-46! 12,-64! 18,-36!', { rough: 0.5 }) });
      T.bird.tuft.fill(g, C.ink); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(30, -10 + d * 3); g.lineTo(76, -6 + d * 21); g.lineTo(34, 6 + d * 8); g.closePath(); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.accent; g.fill(); }
      T.bird.body.draw(g, C.hot, C.ink); T.bird.wing.draw(g, C.pale, C.ink); dot(g, 18, -18, 14, 15, C.ink); dot(g, 18, -18, 11, 12, C.pale); dot(g, 21, -14, 3.6, 3.6, C.ink); line(g, [[4, -38, 5], [28, -36, 5]], C.ink);
    });
  }
  /* water tower, technically */
  function roofTank(g, t, s, p, lean, blow, breath) {
    const up = s.enraged > 0.74, home = 1 - smooth(4, 60, Math.hypot(p.tank[0] - ROOF[0], p.tank[1] - ROOF[1])), a = p.tank[2], x = p.tank[0] - (up ? 58 * home : 0), y = p.tank[1] - (up ? 24 * home : 0) + (up && p.ring ? Math.sin(t * 60) * 2 * p.ring * home : 0);        // when the clock turns up it moves to the bell. it does not like the bell
    if (home > 0.4 && !up) for (const d of [-1, 1]) { line(g, [[x + d * 28, y, 6], [x + d * 34, -208 + breath * 1.6, 6]], C.ink); line(g, [[x - d * 28, y + 3, 2.6], [x + d * 32, -212 + breath * 1.6, 2.6]], C.ink); }
    at(g, x, y + breath * 1.6 * home, a, 0.78, () => { tank(g, t, P.tank, { ink: C.ink, glass: C.pale, water: C.deep, fish: C.hot, tie: C.ink }, { fear: Math.max(p.fish, lean), slosh: Math.max(blow, 1 - home), sigh: sighAt(t, s, T) }); evidence(g, t); });
  }
  /* he gave it to himself. he kept the receipt */
  function plaque(g, t) {
    at(g, 150, -90, 0.05, 1, () => {
      at(g, 6, 41, Math.sin(t * 1.3) * 0.07, 1, () => { quad(g, C.ink, -36, -10, 37, -10, 37, -4, -36, -4); quad(g, C.pale, -32, -10, 33, -10, 33, -3, -32, -3); quad(g, C.ink, -36, -4, 37, -4, 35, 27, 24, 22, 12, 28, 0, 22, -12, 28, -24, 22, -35, 27); quad(g, C.pale, -32, -4, 33, -4, 31, 20, 24, 17, 12, 23, 0, 17, -12, 23, -24, 17, -31, 20); say(g, 'paid: me', 0, 7, 18, C.ink, 0, 'Hand'); });
      quad(g, C.ink, -56, -39, 55, -39, 58, 39, -53, 39); quad(g, C.accent, -51, -34, 50, -34, 50, 31, -51, 31); quad(g, C.pale, -51, -34, 50, -34, 50, -31, -48, -31, -48, 31, -51, 31);
      say(g, "WORLD'S", 0, -19, 18, C.ink); say(g, 'BEST', 1, -1, 21, C.hot); say(g, 'BOSS', 1, 18.5, 21, C.ink); for (const [x, y] of [[-44, 24], [43, 24], [-44, 1], [43, 1]]) dot(g, x, y, 2.6, 2.6, C.ink);
    });
  }
  /* what he took from you. the fish is looking after it. you may have it back in june */
  let taken = null;
  function evidence(g, t) {
    if (!taken || !BT.Icons || !(BT.Game && BT.Game.run)) return;
    at(g, 4, -88, Math.sin(t * 1.7) * 0.06, 1, () => BT.Icons.draw(g, taken, 0, 0, 56, { palette: 'color', t }));
    line(g, [[-16, -76, 1.6], [-26, -68, 1.6]], C.ink); at(g, -58, -66, -0.16 + Math.sin(t * 2.1) * 0.1, 1, () => { quad(g, C.ink, -5, -3, 48, -4, 48, 22, -5, 22); quad(g, C.hot, -1, 0, 44, -1, 44, 18, -1, 18); say(g, 'JUNE', 22, 9.5, 16, C.pale); });
  }
  function bossHand(g, t, s) {
    const p = T.pose(s, t), q = corner(74, 0), up = smooth(0, 1, s.lift);
    const tap = (i) => { const k = ((t * Math.max(1, p.drum)) % 2.6) * 3.4 - (3 - i) * 0.42; return p.drum > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    if (up < 0.985) {
      g.save(); g.translate(q.x - up * 120, q.y - up * 280); g.rotate(-up * 0.3);
      const thud = !s.calm ? F.beat(t, 6.6, 0.5, 0.5, 0.16, 2) * (p.drum && s.mood === 'idle' ? 10 : 0) : 0; g.translate(0, -thud);      // every so often he stamps something. it is always no
      if (up < 0.3) quad(g, C.ink, -84, 20 + thud, 90, 20 + thud, 93, 35 + thud, -80, 35 + thud);
      quad(g, C.ink, -84, 16, 90, 16, 91, 29, -86, 29); quad(g, C.hot, -78, 18, 84, 18, 85, 25, -80, 25); g.save(); g.translate(0, -6); g.scale(1, 0.84); T.block.draw(g, C.accent, C.ink); T.block.within(g, () => { T.blockSh.fill(g, C.ink); T.grain.fill(g, C.ink); }); g.restore(); quad(g, C.ink, -34, -20, 40, -20, 41, 17, -34, 17); quad(g, C.pale, -31, -17, 37, -17, 38, 14, -31, 14); say(g, 'NO', 3, -0.5, 32, C.hot);
      P.cuffAt = bigCuff; g.translate(0, -51); spider(g, t, { K: DUSK, tap, press: p.grip + s.hurt, sleeve: (a) => greySleeve(g, [[-250, -300, 124], [-150, -216, 106], [-22, -146, 64]]) });
      g.restore();
    }
    if (p.over >= 0.5) rightArm(g, t, s, p);
  }

  /* paper, in the wind. the storm is his filing */
  const LEAVES = [[0, 0.1, -322, 60, 1.1, 0], [1, 0.42, -250, 40, 0.8, 1], [2, 0.7, -300, 80, 1.3, 2], [0, 0.88, -180, 50, 0.7, 3], [2, 0.25, -140, 70, 0.9, 4], [1, 0.55, -340, 30, 1, 5], [0, 0.33, -90, 60, 1.2, 6], [0, 0.63, -210, 90, 0.75, 7], [1, 0.05, -120, 60, 1.05, 8], [2, 0.95, -260, 60, 0.85, 9], [0, 0.5, -60, 40, 1.1, 10], [0, 0.18, -290, 80, 0.9, 11]];
  function papers(g, t, n, wind) {
    for (let i = 0; i < n; i++) { const [k, off, y, amp, sz, j] = LEAVES[i], u = (t * wind * (0.75 + 0.5 * F.hash(j * 7 + 3) ** 2) + off) % 1, x = lerp(-440, 440, u), a = t * (k === 2 ? 0.7 : 1.7) + j; at(g, x, y + Math.sin(u * 7 + j) * amp - u * 20, k === 2 ? Math.sin(a) * 0.25 - 0.1 : Math.sin(a) * 0.9 + j, sz * (k === 2 ? 1 : 0.35 + 0.65 * Math.abs(Math.cos(a * 1.3))), () => T.sheet[k].draw(g), sz); }
  }
  /* the lights go out floor by floor */
  function shutter(g, k, layer) { const v = Stage.view, n = 9, h = (v.b - v.t + 40) / n; g.save(); g.beginPath(); for (let i = 0; i < n; i++) g.rect(-600, v.t - 20 + i * h, 1200, h * clamp(k * 1.6 - i * 0.07)); g.clip(); lay(g, layer); g.restore(); }
  function world(g, t, s) {
    const e = s.enraged; if (L.mid.dirty && (e > 0 || s.hp < 0.8)) { L.mid.paint(); T.suit[1].bake(); T.clock[1].bake(); } if (L.late.dirty && (e > 0.5 || s.hp < 0.45)) { L.late.paint(); T.suit[2].bake(); T.clock[2].bake(); }        // pictures for later are painted in a quiet moment before
    if (e < 0.5) { if (e < 0.3) lay(g, L.sky); if (e >= 0.3) lay(g, L.mid); else if (e > 0) shutter(g, e / 0.3, L.mid); } else if (e >= 0.8) lay(g, L.late); else { lay(g, L.mid); if (e > 0.5) shutter(g, (e - 0.5) / 0.3, L.late); }
    papers(g, t, e > 0.3 ? 12 : 4, e > 0.7 ? 0.34 : e > 0.3 ? 0.2 : 0.07);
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
        at(g, c.x, c.y, -0.16 + i * 0.13, z * k * (1 - end * end), () => print(g, 'F'));
        for (let j = 0; j < 7; j++) { const an = j * 0.9 + i, d = (30 + 150 * v) * z, f = 7 * z * (1 - clamp(v / 0.5)); if (f > 0.6) { const x = c.x + Math.cos(an) * d, y = c.y + Math.sin(an) * d + 190 * v * v; quad(g, j % 2 ? C.ink : C.hot, x - f, y, x, y - f * 0.8, x + f, y, x, y + f * 0.8); } }
      });
      // and the arm. one. it does them all, top to bottom, and leans on the last. it was in the picture until it went up: see SUIT.attack
      const inn = clamp((u - STRIKE.hit + 0.085) / 0.085), out = clamp((u - end0 - STRIKE.hold) / STRIKE.away); if (inn <= 0 || out >= 1) return;
      let i = 0; while (i < n - 1 && u >= at0(i + 1)) i++; const c = cells[i], nx = cells[i + 1], k = nx ? smooth(0.45, 1, (u - at0(i)) / step) : 0, z = c.size / 88, last = i === n - 1, v = u - at0(i), down = inn >= 1 && k < 0.02 && v < (last ? 0.08 : step), lift = out > 0 ? (out < 0.3 ? -5 * Math.sin(Math.PI * out / 0.3) : 0) : 0, fly = inn < 1 ? inCubic(inn) : 1 - inCubic(clamp((out - 0.2) / 0.8));
      const cx = nx ? lerp(c.x, nx.x, k) : c.x, cy = (nx ? lerp(c.y, nx.y, k) : c.y) - Math.sin(Math.PI * k) * 46 * z, sx = a.from.x + 196, sy = top - 320, x = lerp(sx - 40, cx, fly), y = lerp(sy - 60, cy, fly) - (inn >= 1 && out <= 0 ? 0 : 6) - lift, ky = y - 78 * z * (down ? 0.84 : 1), mx = lerp(sx, x, 0.5), my = lerp(sy, ky, 0.52);
      if (inn < 1) for (const d of [-1, 0, 1]) line(g, [[x + d * 34 * z, ky - 200 * z, 1], [x + d * 40 * z, ky - 60 * z, (7 - 2 * Math.abs(d)) * z], [x + d * 44 * z, ky + 40 * z, 1]], C.ink);
      tube(g, [[sx, sy, 78 * z], [mx + 40, my, 68 * z], [x + (sx - x) * 0.04, ky - 62 * z, 47 * z]], C.deep, { w: [2.4, 6], ink: C.ink, blunt: 0.2, inside: (q, S, N) => { F.combed(q, S, N, 0.12, C.ink, 4); pins(q, S, N, C.pale, [-0.36, -0.18]); } });
      at(g, x, ky, down ? -0.05 : 0, z * 0.98, () => { at(g, 0, 0, 0, 1, () => stamp(g, -0.3), down ? 0.86 : 1); P.cuffAt = bigCuff; at(g, 0, -58, 0, 0.94, () => bigCuff(g)); fistOn(g); });
    },
  };
  /* knuckles over a knob, from the front */
  function fistOn(g) {
    quad(g, C.ink, -30, -44, 30, -44, 36, 10, -36, 10); for (let i = 0; i < 4; i++) { const x = -24 + i * 16.5; tube(g, [[x, -38, 19], [x * 1.12, -14, 18.5], [x * 1.05, 8, 15]], C.pale, { w: [1.8, 4.6], ink: C.ink, round: 1 }); line(g, [[x * 1.1 - 5, -14, 0.6], [x * 1.1, -18, 2.6], [x * 1.1 + 5, -14, 0.6]], C.ink); at(g, x * 1.05, 9, 0, 1, () => { dot(g, 0, 0, 4.6, 5.6, C.ink); dot(g, 0, 0.6, 3, 4, C.accent); }); }
  }
  const print = (g, letter) => { dot(g, 0, 0, 43, 41, C.hot); dot(g, 1, 0, 37, 35, C.pale); dot(g, 0, 0, 33, 31.4, C.hot); say(g, letter, 0, 3, 50, C.pale, 0.02); quad(g, C.pale, -40, 12, -18, 20, -16, 22, -42, 16); quad(g, C.pale, 16, -34, 40, -20, 38, -17, 15, -31); };
  function blast(g, c, k, q, sd) { const Q = rnd(sd * 5 + BT.Ink.boil), n = 13; for (const [col, m] of [[C.ink, 1.12], [C.accent, 0.92], [C.pale, 0.66]]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, r = c.size * 0.72 * m * k * (i % 2 ? 0.62 : Q.range(0.85, 1.35)) * Math.pow(q, 0.35); g.lineTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); } g.fill(); } }

  /* the little flags that show you where to sign. you will be signing */
  function telegraph(g, t, a) {
    const soon = a.turnsLeft <= 1;
    a.cells.forEach((c, i) => {
      const s = c.size * 0.5, z = c.size / 88, pulse = soon ? 0.5 + 0.5 * Math.sin(t * 9 + i) : 0.3, r = s * (0.9 + 0.05 * pulse), spin = t * (soon ? 1.1 : 0.35) * (i % 2 ? -1 : 1);
      g.lineWidth = soon ? 8 * z : 5 * z; g.strokeStyle = C.ink; g.beginPath(); g.arc(c.x, c.y, r, 0, TAU); g.stroke(); g.lineWidth = soon ? 5 * z : 2.6 * z; g.strokeStyle = C.hot; g.setLineDash([r * TAU / 10 * 0.62, r * TAU / 10 * 0.38]); g.lineDashOffset = spin * 20; g.beginPath(); g.arc(c.x, c.y, r, 0, TAU); g.stroke(); g.setLineDash([]);
      const slide = Math.max(0, Math.sin(t * (soon ? 7 : 2.4) + i * 1.3)) * 6 * z, fx = c.x + s * 0.62 + slide, fy = c.y - s * 0.62 - slide;
      at(g, fx, fy, -Math.PI / 4, z, () => { const f = (e, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(-8 - e * 1.4, 0); g.lineTo(6, -13 - e); g.lineTo(46 + e, -13 - e); g.lineTo(46 + e, 13 + e); g.lineTo(6, 13 + e); g.closePath(); g.fill(); }; f(3.4, C.ink); f(0, soon ? C.hot : C.accent); say(g, 'HERE', 26, 1.5, 15, soon ? C.pale : C.ink); });
    });
  }

  /* what he does to your page: the receipt for what he took, and, near the end, the corners */
  function twist(g, t, a) {
    taken = a.plan && a.plan.trinket; if (!a.cells.length || a.turnsLeft > 0) return;
    a.cells.forEach((c) => {
      const s = c.size * 0.62, dx = c.c ? 1 : -1, dy = c.r ? 1 : -1, pull = Math.max(0, Math.sin(t * 3)) * 5, X = c.x + dx * s * 0.96, Y = c.y + dy * s * 0.96;
      g.lineCap = 'butt'; for (const [col, w] of [[C.ink, 7], [C.hot, 4]]) { g.strokeStyle = col; g.lineWidth = w; g.setLineDash([11, 7]); g.lineDashOffset = -t * 26; g.beginPath(); g.moveTo(c.x - dx * s * 1.4, c.y + dy * s); g.lineTo(c.x + dx * s, c.y - dy * s * 1.4); g.stroke(); } g.setLineDash([]);
      at(g, X - dx * 50 + dx * pull * 0.3, Y + dy * (pull * 0.4 - 24), (dy < 0 ? 0 : Math.PI) + dx * dy * (-0.34 + Math.sin(t * 3) * 0.02), c.size / 92, () => clip(g, dy < 0 ? 1 : -1));        // his hands are busy. the clip is his too
    });
  }
  /* a bulldog clip with an opinion, biting downwards at 0,0. up -1 when the whole thing stands on its head, so that the word does not */
  function clip(g, up) {
    dot(g, 5, 9, 46, 10, C.ink); for (const [e, col] of [[4, C.ink], [0, C.pale]]) { for (const d of [-1, 1]) { g.lineWidth = 6 + e * 2; g.strokeStyle = col; g.lineJoin = 'round'; g.beginPath(); g.moveTo(d * 9, -44); g.bezierCurveTo(d * 11, -66, d * 27, -70, d * 26, -84); g.bezierCurveTo(d * 24, -100, d * 3, -98, d * 4, -82); g.lineTo(d * 7, -44); g.stroke(); } }
    quad(g, C.ink, -31, -52, 31, -52, 47, 8, -47, 8); quad(g, C.hot, -26, -47, 26, -47, 40, 0, -40, 0); quad(g, C.ink, 10, -47, 26, -47, 40, 0, 22, 0); quad(g, C.ink, -48, 0, 48, 0, 48, 9, -48, 9); line(g, [[-24, -42, 1], [-29, -26, 4], [-34, -8, 1]], C.pale);
    at(g, -6, -22, up < 0 ? Math.PI : 0, 1, () => say(g, 'SHUT', 0, 1, 19, C.pale));
  }
  /* during the change: he stands up. the ceiling was never a serious obstacle */
  function morphBeat(g, t, p) {
    const k = (p - 0.24) / 0.2; if (k < 0 || k > 1) return; const Q = rnd(77);
    for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.36, l = 420 * outCubic(k * 2.4), w = 15 * (1 - k); if (w > 0.6) line(g, [[Math.cos(a) * 60, -330, w], [Math.cos(a) * 60 + Math.cos(a) * l * 0.5 + 18 * (i % 2 ? 1 : -1), -330 + Math.abs(Math.sin(a)) * l * 0.18, w * 0.7, 1], [Math.cos(a) * l, -330 + l * 0.32 * Q.range(0.4, 1), 0.6]], C.pale); }
    for (let i = 0; i < 11; i++) { const x = Q.range(-230, 230), y = -350 + 620 * k * k * Q.range(0.7, 1.3), z = Q.range(16, 44); at(g, x + (x > 0 ? 40 : -40) * k, y, Q.range(-2, 2) + k * 4 * (i % 2 ? 1 : -1), 1, () => { quad(g, C.ink, -z - 4, -z * 0.7 - 4, z * 0.8 + 4, -z - 4, z + 5, z * 0.6 + 5, -z * 0.5 - 4, z + 4); quad(g, i % 3 ? C.pale : C.accent, -z, -z * 0.7, z * 0.8, -z, z, z * 0.6, -z * 0.5, z); dot(g, -z * 0.2, 0, 3, 3, C.ink); dot(g, z * 0.3, z * 0.1, 3, 3, C.ink); }); }
  }

  function build() {
    L = {}; buildHead(); buildRoom(); buildPayne(); buildTower(); L.sky = Stage.layer((g) => paintSky(g, 0), 0.4); L.mid = Stage.layer((g) => paintSky(g, 1), 0.4); L.late = Stage.layer((g) => paintSky(g, 2), 0.4);
    L.room.paint(); L.sky.paint(); [...R.sprites, ...T.sheet, T.suit[0], T.clock[0]].forEach((s) => s.bake());        // the later phases are baked by world(), when they are getting close
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...R.sprites, ...T.sprites].forEach((s) => s.free()); H = R = P = T = L = null; }
  BT.Scenes = BT.Scenes || {};
  BT.Scenes.principal = { palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, twist, morphBeat };
})(window.BT = window.BT || {});

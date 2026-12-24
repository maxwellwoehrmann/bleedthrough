/* BLEEDTHROUGH: Music. Viola, second chair, and The Maestro, who has all of them. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, bristles, sample, normals } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, combed, track, lay, corner } = F, Stage = BT.Stage;

  const C = { ink: '#120b1c', deep: '#4d1f6b', hot: '#e8322e', accent: '#e3a21a', pale: '#f7efdc' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));

  let R = null, V = null, W = null, G = null, L = null;                // room, Viola, world, Maestro, layers
  let color = false;

  /* the beat everything here lives on: n counts beats, p runs 0..1 to the next, hit is 1 on the beat and dies away */
  function tempo(t) {
    const b = BT.Audio && BT.Audio.beat ? BT.Audio.beat() : null, live = b && b.bpm, n = live ? b.bar * 4 + b.beat : Math.floor(t * 1.7), p = live ? b.phase : (t * 1.7) % 1;
    return { n, p, hit: Math.pow(1 - p, 2.4) };
  }

  /* ================================================================ WHITE GLOVES
     fingers that bend in the plane of the picture, joint by joint, like something that lives under a sink.
     Wrist at 0,0, fingers up, thumb on the left. p: f [[angle, bend per joint, length], x4] index first, t thumb the same way.
     o: c {fill, shade, ink, stud, edge, plump}, turn how the hand is turned in the picture (the light is not), prop(g) lies between thumb and fingers */
  const DARK = [0.62, 0.785];                                          // the way shadows fall: down and to the right
  const dark = (a, flip = 1) => [(DARK[0] * Math.cos(a) + DARK[1] * Math.sin(a)) * flip, DARK[1] * Math.cos(a) - DARK[0] * Math.sin(a)];
  /* anything that grows out of something: [x, y, width] from the root to the tip. There is no contour at the root, it swells on the dark side and runs
     round the tip. The shade keeps to the dark side however the thing bends, and thins out to nothing where the light runs along it.
     c {fill, shade, ink, edge: how far from the middle the shade begins}, o: w contour, grow how soon the contour is there, blunt, comb how ragged, seed */
  function limb(g, q, c, o = {}) {
    const s = sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2] })), false, o.step || 5), N = normals(s, false), n = s.length, [sx, sy] = dark(o.turn || 0, o.flip), [w0, w1] = o.w || [1.8, 5.4], grow = o.grow === undefined ? 0.2 : o.grow, B = [], sd = o.seed || 1;
    const e = s[n - 1], m = N[n - 1], r = e[2] * 0.5, K = r > 12 ? 9 : 7, a0 = Math.atan2(m[1], m[0]), blunt = r * ((o.blunt || 1.12) - 1);
    for (let i = 0; i < n; i++) B.push([s[i][0], s[i][1], N[i][0], N[i][1], s[i][2] * 0.5, i]);
    for (let k = 1; k < K; k++) { const z = a0 + Math.PI * k / K, f = Math.sin(Math.PI * k / K) * blunt; B.push([e[0] - m[1] * f, e[1] + m[0] * f, Math.cos(z), Math.sin(z), r, -1]); }
    for (let i = n - 1; i >= 0; i--) B.push([s[i][0], s[i][1], -N[i][0], -N[i][1], s[i][2] * 0.5, i]);
    const tx = -N[0][1] * 3, ty = N[0][0] * 3, path = (f, inn) => { g.beginPath(); for (const b of B) { const d = b[4] + f(b), z = inn && b[5] === 0 ? 1 : 0; g.lineTo(b[0] + b[2] * d + tx * z, b[1] + b[3] * d + ty * z); } g.closePath(); };
    path((b) => { const k = clamp((b[2] * sx + b[3] * sy) * 0.5 + 0.5), u = b[5] < 0 ? 1 : b[5] / (n - 1), z = grow ? smooth(0, grow, u) : 1; return (w0 + (w1 - w0) * k * Math.sqrt(k)) * z - 1.4 * (1 - z); }, grow > 0); g.fillStyle = c.ink; g.fill();
    path(() => 0); g.fillStyle = c.fill; g.fill(); if (o.flat) return s;
    const lz = c.edge || 0.42, off = (b) => { const k = b[2] * sx + b[3] * sy, v = k < 0.03 ? 1 : lz < 0 ? lerp(1, lz, smooth(0.03, 0.5, k)) : lz / Math.sqrt(k * k + lz * lz); return grow && b[5] >= 0 ? lerp(1.02, v, smooth(0, grow * 1.6, b[5] / (n - 1))) : v; };
    let run = null; const done = () => { if (run && run.length > 2) {
      g.beginPath(); for (const b of run) g.lineTo(b[0] + b[2] * b[4] * 1.02, b[1] + b[3] * b[4] * 1.02);
      for (let i = run.length - 1; i >= 0; i--) { const b = run[i], d = off(b) * b[4], j = b[5], z = o.comb === 0 || j < 0 ? 0 : F.hash(j * 13 + sd * 7); g.lineTo(b[0] + b[2] * d, b[1] + b[3] * d); if (z > 0.55 && i > 1 && i < run.length - 2 && j > n * grow) { const a = run[i - 1], l = d - b[4] * (0.7 * z - 0.05) * (o.comb || 1); g.lineTo(lerp(a[0], b[0], 0.75) + b[2] * l, lerp(a[1], b[1], 0.75) + b[3] * l); g.lineTo(lerp(a[0], b[0], 0.45) + a[2] * off(a) * a[4], lerp(a[1], b[1], 0.45) + a[3] * off(a) * a[4]); } }
      g.closePath(); g.fillStyle = c.shade; g.fill(); } run = null; };
    for (const b of B) { if (b[2] * sx + b[3] * sy > 0.03) (run = run || []).push(b); else done(); } done(); return s;
  }
  /* a fold across a limb at x, y: u its direction, w its width there, side where the bend is tight */
  const crease = (g, x, y, u, w, side, ink) => { const c = Math.cos(u), n = Math.sin(u), P = (a, b, z) => [x + a * c - b * n, y + a * n + b * c, z]; line(g, [P(-w * 0.46 * side, 1.5, 2.8), P(-w * 0.14 * side, -1.8, 2.6), P(w * 0.24 * side, -0.4, 0.5)], ink); };
  const ROOT = [[-29, -82], [-10, -90], [12, -89], [31, -78]], BONE = [[40, 31, 25], [46, 35, 27], [43, 32, 25], [34, 26, 21]], FAT = [[27, 25, 23, 19], [28, 26, 24, 19.5], [27, 25, 23, 19], [25, 22, 20, 17]];
  function glove(g, p, o) {
    const c = o.c, turn = o.turn || 0, pl = c.plump || 0, short = 1 - pl * 0.012, lit = Math.atan2(...dark(turn, o.flip).reverse());
    const finger = (x, y, q, L, T, sd, oo) => {
      const [a, b, k] = q, P = [[x - Math.sin(a) * 14, y + Math.cos(a) * 14, T[0] * 0.9], [x, y, T[0] + pl * 0.4]], U = []; let u = a;
      L.forEach((l, i) => { l *= k * short; x += Math.sin(u) * l; y -= Math.cos(u) * l; U.push(u); u += b * (1 + 0.15 * i); U[i] = (U[i] + (i < 2 ? u : U[i])) / 2; P.push([x, y, T[i + 1] + pl * (0.5 + 0.5 * i)]); });
      limb(g, P, c, { turn, flip: o.flip, seed: sd, ...oo }); for (let i = 2; i < P.length - 1; i++) if (i === 2 || Math.abs(b) > 0.25) crease(g, P[i][0], P[i][1], U[i - 2], P[i][2], b < 0 ? 1 : -1, c.ink);
    };
    G.palm.draw(g, c.fill, c.ink); G.palm.within(g, () => { g.save(); g.rotate(clamp(lit - 0.9, -0.5, 0.5) * 0.4); G.palmSh.fill(g, c.shade); G.palmFe.fill(g, c.shade); g.restore(); });
    if (o.behind) o.behind(g);
    for (let i = 3; i >= 0; i--) finger(ROOT[i][0], ROOT[i][1], p.f[i], BONE[i], FAT[i], i + 2);
    G.darts.fill(g, c.ink); if (o.prop) o.prop(g);
    finger(-27, -24, p.t, [42, 31], [29, 26, 21], 9, { grow: 0.36 });
    G.cuff.draw(g, c.fill, c.ink); G.cuff.within(g, () => G.cuffSh.fill(g, c.shade)); G.cuffLn.fill(g, c.ink); dot(g, 9.6, 27, 6.4, 6.2, c.ink); dot(g, 9, 26.4, 3.7, 3.6, c.stud || C.accent);
  }
  const GLOVE = { c: { fill: C.pale, shade: C.deep, ink: C.ink } };
  const HOLD = { f: [[-0.5, -0.62, 0.92], [0.02, -0.4, 0.96], [0.3, -0.3, 1], [0.66, -0.16, 1]], t: [-0.5, 0.35, 1] };
  function buildGloves() {
    seed(134000);
    G.palm = form('-25,32! -31,2 -38,-22 -44,-58 -41,-84! -24,-96 14,-99 41,-86! 46,-54 38,-14 27,6 25,32!', { w: [2.2, 5.8], shade: 0.8, rough: 0.5 });
    G.palmSh = blot('64,-112! 34,-92 40,-58 27,-22 20,34! 64,34!', { rough: 0.7 }); G.palmFe = feather('36,-80 41,-58 30,-24 23,8', { n: 5, len: [9, 22], w: 7, dir: Math.PI + 0.3 });
    G.darts = all(['-19,-84,.8 -17,-60,4.6 -13,-32,.7', '1,-90,.8 1,-64,5.2 1,-30,.7', '22,-84,.8 19,-60,4.6 15,-34,.7'], brush, { rough: 0.35 });
    G.cuff = form('-37,10! -20,15 0,17 20,15 38,9! 42,24 40,42! 20,49 0,51 -20,49 -40,43! -42,26', { w: [2.2, 5.8], shade: 0.8, rough: 0.4 }); G.cuffSh = blot('26,4! 23,22 29,34 24,60! 60,60! 60,0!', { rough: 0.5 }); G.cuffLn = brush('-38,34,.5 -14,41,2.2 10,41,1.6 21,39,.4', { rough: 0.3 });
  }

  /* the glove on the page: a pianist who has decided the page is a piano. x, y is on the page's edge */
  const SPAN = [[[-128, -66, 31], [-140, -22, 29], [-129, 16, 25], [-119, 42, 20]], [[-104, -82, 34], [-96, -38, 31], [-77, 10, 27], [-66, 50, 21.5]], [[-76, -90, 35], [-42, -56, 32], [-17, 0, 27], [-8, 55, 21.5]], [[-48, -86, 34], [6, -66, 31], [39, -10, 26], [50, 46, 20.5]]];
  const ELBOW = [-402, -246], WRIST = [-222, -146];
  /* where the elbow of that arm is in the picture, so that whoever owns it can reach it from their shoulder */
  function elbow(dx, dy, s, lift) { const { x, y } = corner(dx, dy), up = smooth(0, 1, lift || 0), c = Math.cos(-0.5 * up), n = Math.sin(-0.5 * up); return [x - up * 220 + (ELBOW[0] * c - ELBOW[1] * n) * s, y - up * 230 + (ELBOW[0] * n + ELBOW[1] * c) * s]; }
  function pianist(g, dx, dy, o) {
    const { x, y } = corner(dx, dy), lift = o.lift || 0, c = o.c, pl = c.plump || 0, z = o.s || 0.96, edge = (a) => (2 - dy - 0.02 * (dx + a * z)) / z; if (lift > 0.985) return; const up = smooth(0, 1, lift), turn = -0.5 * up;
    at(g, x - up * 220, y - up * 230, turn, z, () => {
      const D = SPAN.map((q, i) => Math.max(o.drum(i), clamp(lift * 2.4 - (3 - i) * 0.16))), Q = SPAN.map((q, i) => q.map(([a, b, w], j) => [a - D[i] * [0, 2, 1, -3][j], b - D[i] * [0, 9, 21, 31][j] + (o.press || 0) * (j > 1 ? 4 : 0), w + pl * 0.45 * j]));
      if (lift < 0.3) { g.save(); g.beginPath(); g.moveTo(-220, edge(-220)); g.lineTo(150, edge(150)); g.lineTo(150, 110); g.lineTo(-220, 110); g.clip(); const k = 1 - lift * 3; Q.forEach((q, i) => { const d = 9 + 15 * D[i]; tube(g, q.map(([a, b, w], j) => [a + d, b + 3 + d * 0.25 + D[i] * (j > 1 ? 13 : 0), w * k * (j === 3 ? 0.92 : 1)]), c.ink, { w: [0, 0] }); }); g.restore(); }      // four shadows, further off the higher the finger
      { const q = [[ELBOW[0], ELBOW[1], 104], [-310, -200, 100], [WRIST[0], WRIST[1], 80]], rim = [[-392, -292, 1.5], [-318, -248, 7], [-256, -200, 1.5]]; if (o.sleeve) sleeve(g, q, o.sleeve, rim, { turn }); else { tube(g, q, c.ink, { w: [2, 3], ink: c.ink, round: 1 }); line(g, rim, C.deep); line(g, [[-372, -214, 1], [-316, -178, 5], [-262, -146, 1]], C.deep); } }
      for (let i = 0; i < 4; i++) { limb(g, Q[i], c, { turn, seed: i + 3, grow: 0, w: [2.2, 6] }); for (const j of [1, 2]) { const a = Q[i][j - 1], b = Q[i][j + 1]; crease(g, Q[i][j][0], Q[i][j][1], Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, Q[i][j][2], -1, c.ink); } }
      G.span.draw(g, c.fill, c.ink); G.span.within(g, () => G.spanSh.fill(g, c.shade)); G.spanLn.fill(g, c.ink);
      at(g, WRIST[0] + 4, WRIST[1] + 3, 2.2, 1.1, () => { G.cuff.draw(g, c.fill, c.ink); G.cuff.within(g, () => G.cuffSh.fill(g, c.shade)); dot(g, 3.6, 28, 6.8, 6.6, c.ink); dot(g, 3, 27.4, 4, 3.9, c.stud || C.accent); });
    });
  }

  /* ================================================================ TIMING
     nothing on a body starts and stops together. late() is something that hangs: it follows a few frames behind and swings past the place.
     f how often it swings in a second, z how soon it is still again (1 never swings). A jump in time puts it where it belongs */
  function late(f, z) {
    let x = 0, v = 0, was = null, goal = 0; const w = f * TAU;
    return (t, to) => {
      const dt = was === null ? 9 : t - was; if (dt === 0 && to === goal) return x; was = t; goal = to; if (dt <= 0 || dt > 0.2) { x = to; v = 0; return x; }
      const n = Math.ceil(dt / 0.01), h = dt / n; for (let i = 0; i < n; i++) { v += (w * w * (to - x) - 2 * z * w * v) * h; x += v * h; } return x;
    };
  }
  /* 0..1 with a step back before it and a step too far after it */
  function go(u, back, over) { if (u <= 0) return 0; if (u >= 1) return 1; const a = back > 0 ? 0.26 : 0; if (u < a) return -back * Math.sin(u / a * Math.PI); const v = (u - a) / (1 - a) - 1, c = 1.8 * over; return 1 + (c + 1) * v * v * v + c * v * v; }
  /* F.poser with a sense of time. poses as there; o.pace {mood: seconds}; o.parts {part: [sets off, takes, how far back first, how far too far]}, in shares of the
     pace; o.jolt: moods that are done TO them, nobody leans back before those; o.bow {part: b}: parts that are a place in the picture and get there on an arc */
  function actor(poses, o) {
    let now = null, from = null, mood = null, was = 0;
    const goal = (m, s, t) => (m === 'idle' ? poses.idle : F.mix(poses.idle, typeof poses[m] === 'function' ? poses[m](s.moodT, t, s) : poses[m], 1));
    return function pose(s, t) {
      const m = poses[s.mood] ? s.mood : 'idle'; if (m !== mood || s.moodT < was) { from = now; mood = m; } was = s.moodT;
      const d = o.pace[m] || 0.5, to = goal(m, s, t), hit = o.jolt.includes(m); if (!from || s.moodT >= d * 1.4) return (now = to); const out = {};
      for (const k in to) {
        const q = o.parts[k] || [0.12, 0.88, 0.08, 0.7], u = hit ? (s.moodT / d - q[0] * 0.3) / 0.9 : (s.moodT / d - q[0]) / q[1], e = go(u, hit ? 0 : q[2], hit ? 0.5 : q[3]); let v = u >= 1 ? to[k] : F.mix(from[k], to[k], e);
        if (o.bow[k] && u > 0 && u < 1) { const A = from[k], B = to[k]; let nx = B[1] - A[1], ny = A[0] - B[0]; if (nx < 0) { nx = -nx; ny = -ny; } const h = Math.sin(clamp(e) * Math.PI) * o.bow[k]; v = v.slice(); v[0] += nx * h; v[1] += ny * h; }
        out[k] = v;
      }
      return (now = out);
    };
  }
  /* eyes shut for a moment when they have a long way to go: 1 while they are shut */
  function flick(far) { let x = 0, y = 0, at = -9, was = null; return (t, look) => { if (was === null || t < was || t - was > 0.5) at = -9; else if (Math.hypot(look.x - x, look.y - y) > far && t - at > 0.7) at = t; was = t; x = look.x; y = look.y; const k = (t - at) / 0.17; return k >= 0 && k < 1 ? Math.sin(k * Math.PI) : 0; }; }
  /* a big slow moment of an idle: which one (0, 1, ...), and how many seconds of it have gone; null in between. It never starts in a mood that has only just begun */
  function moment(t, s, every, kinds, long, off = 0) { if (s.mood !== 'idle' || s.calm || s.morph || (s.load || 0) > 0.45) return null; const c = Math.floor((t + off) / every), v = t + off - c * every, kind = ((c % kinds) + kinds) % kinds; return v < long[kind] && s.moodT > v + 0.9 ? { kind, v } : null; }

  /* ================================================================ COLOUR COMES IN
     s.flood 0..1. With every blow the black and white room takes on more of the subject's colours: whole shapes, one after another, the loudest first. Each is
     wiped on in 0.2 s by wet ink that runs up from the page. BW is what everything is drawn with to begin with, STEP what each step changes, and when */
  const BW = { room: 0, moon: PAPER, wire: INK, curtain: INK, fold: PAPER, hair: INK, shine: PAPER, wood: 0, cup: PAPER, stick: PAPER, tie: PAPER, stud: PAPER, coat: INK, trim: PAPER, skin: PAPER, shade: INK, white: PAPER, blush: null, tongue: PAPER };
  const STEP = [[0.05, { curtain: C.hot, fold: INK }], [0.22, { hair: C.accent, shine: C.pale }], [0.4, { room: 1 }], [0.57, { wood: 1, cup: C.hot, stick: C.accent, tie: C.hot, stud: C.accent }], [0.74, { coat: C.deep }], [0.91, { skin: C.pale, shade: C.deep, white: C.pale, trim: C.pale, blush: C.hot, tongue: C.hot }]];
  const PAL = STEP.reduce((a, q) => a.concat(Object.assign({}, a[a.length - 1], q[1])), [BW]);
  /* n steps are dry, k is how far the next one has got. At a cut everything is as wet or dry as the number says */
  function flow() {
    let n = 0, k = 0, last = null, had = -1; return (t, s) => {
      const f = s.flood || 0; let want = 0; while (want < STEP.length && f >= STEP[want][0]) want++; const dt = last === null ? -1 : t - last; if (dt === 0 && f === had) return { n, k }; last = t; had = f;
      if (dt <= 0 || dt > 0.3 || want < n || s.calm) { n = want; k = 0; } else if (want > n) { if (STEP[n][1].room && L.color.dirty) { L.color.paint(); if (L.color.dirty) return { n, k: 0 }; } k += dt / 0.2; if (k >= 1) { n++; k = 0; } } else k = 0;
      if (n === 1 && L.color.dirty) L.color.paint();                     // the room is the next but one, and takes a while to paint
      return { n, k };
    };
  }
  /* the edge of the wet ink, as a path in scene space: fat and thin fingers, on their way up */
  function wetEdge(g, k, sd) {
    const Z = rnd(70 + sd), y = lerp(50, -400, Math.pow(k, 0.85)), q = [{ x: -440, y: 160, c: true }]; for (let x = -440; x < 440;) { const w = Z.range(24, 62), h = Math.pow(Z(), 1.7) * 130 + 8; q.push({ x, y: y + 18 }, { x: x + w * 0.3, y: y - h * 0.7 }, { x: x + w * 0.5, y: y - h }, { x: x + w * 0.7, y: y - h * 0.72 }); x += w * Z.range(1, 1.2); } q.push({ x: 440, y: 160, c: true });
    g.beginPath(); for (const a of sample(q, true, 11)) g.lineTo(a[0], a[1]); g.closePath();
  }
  /* draw(P) with the colours that are dry, and again with the next one as far as the ink has come */
  function bleed(g, t, s, draw) { const { n, k } = R.flow(t, s); draw(PAL[n]); if (k <= 0) return; g.save(); wetEdge(g, k, n); g.clip(); draw(PAL[n + 1]); g.restore(); }

  /* ================================================================ ROOM
     black ink on paper. outside, five telephone wires and some birds, who are sight-reading. P: the colours, see BW */
  const say = (g, str, x, y, size, rot, col, font = 'Hand') => at(g, x, y, rot, 1, () => { g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const wire = (i, x) => -236 + i * 24 + 30 * Math.cos(x / 210) - 30 - x * 0.07;
  const paintRoom = (P) => (g, v) => {
    seed(131000); g.fillStyle = INK; g.fillRect(-500, -520, 1000, 1500); const col = P.room;
    if (col) for (const x of [270, 306, 342, 378, 414]) brush(`${x},-460,13 ${x + 3},-200,15 ${x - 2},10,12`, { rough: 1, step: 9 }).fill(g, C.deep);
    // one arched window as wide as the wall: that much hair needs light behind it
    const win = blot('-460,24! -460,-330 -430,-440 -330,-520 -120,-560 70,-520 200,-440 258,-320 268,-160 270,24!', { rough: 1.6, step: 8 }); win.fill(g, col ? C.deep : PAPER);
    if (col) { g.save(); win.clip(g); blot('-392,-262! -376,-236 -340,-232 -318,-256 -318,-292! -330,-268 -356,-258 -392,-262!', { rough: 0.6 }).fill(g, C.accent); for (const [x, y, r] of [[-222, -84, 3.6], [-148, -238, 3], [-128, -96, 3.4], [-196, -262, 4], [-268, -110, 4], [-250, -330, 3]]) blot(F.star(4, r * 0.7, r * 2.4, x | 0), { rough: 0.2, step: 3 }).fill(g, C.accent); g.restore(); }
    // the post the wires come from, and what the wind has made of the loose end
    brush('-352,-420,10 -350,-200,13 -354,24,16', { rough: 1.1, step: 8 }).fill(g, INK); brush('-384,-262,7 -352,-268,9 -318,-262,6', { rough: 0.8 }).fill(g, INK); for (const x of [-378, -326]) blot(`${x - 5},-266! ${x - 6},-280 ${x},-286 ${x + 6},-280 ${x + 5},-266!`, { rough: 0.3 }).fill(g, INK);
    brush('-300,-92,5 -311,-86,6.4 -317,-95,5.6 -309,-104,4 -297,-101,3.6 -292,-112,4 -300,-166,4.4 -306,-214,5.4 -298,-238,6 -288,-226,7.6 -294,-200,9.4 -314,-180,10.4 -327,-158,9 -321,-138,7.4 -303,-132,6.6 -288,-141,6.4 -288,-156,5.8 -300,-163,5 -309,-155,4 -307,-146,2', { rough: 0.5 }).fill(g, INK);
    // the frame, with the paint coming off
    brush('-470,-316,10 -200,-300,8 60,-306,9 280,-318,11', { rough: 1.3, step: 8 }).fill(g, INK);
    // how the orchestra is getting on
    at(g, 306, -204, -0.05, 0.94, () => {
      form('-55,-94! 55,-94! 56,94! -56,94!', { w: [3, 8], rough: 0.8 }).draw(g, col ? C.pale : PAPER, INK); dot(g, 0, -88, 5.4, 5.4, INK); dot(g, -1, -89, 3, 3, col ? C.hot : PAPER);
      say(g, 'FIRST', 0, -70, 20, 0, col ? C.hot : INK, 'Display'); say(g, 'CHAIR', 0, -50, 20, 0, col ? C.hot : INK, 'Display');
      ['Dana', 'Ben', 'Priya', 'other Ben'].forEach((n, i) => { say(g, n, 0, -23 + i * 24, 21, 0.02, INK); brush(`${-15 - n.length * 4},${-21 + i * 24},2 0,${-25 + i * 24},5 ${15 + n.length * 4},${-22 + i * 24},2`, { rough: 0.6 }).fill(g, col ? C.hot : INK); }); say(g, 'Viola', 0, 75, 26, -0.05, INK); brush('-34,88,1 0,86,3.6 36,89,1', { rough: 0.4 }).fill(g, INK);
    });
    // the desk. everybody who sat here before her has left something
    seed(131800); g.fillStyle = INK; g.fillRect(-500, 2, 1000, v.b + 20); const cut = col ? C.accent : PAPER; brush('-480,4,4 -260,2,6 -60,3,4 180,2,5.6 480,4,4', { rough: 0.8, step: 8 }).fill(g, cut);
    for (const [x, y, r, o] of [[-312, 66, -0.14, 0], [313, 86, 0.1, 1]]) at(g, x, y, r, 1, () => { if (o) say(g, 'other', -2, -28, 23, 0, cut); say(g, 'BEN', 0, 0, 27, 0, cut, 'Display'); brush('-34,5,3 0,1,7 34,3,3', { rough: 0.5 }).fill(g, INK); brush('-36,2,1.4 0,-1.4,3.6 36,0,1.4', { rough: 0.5 }).fill(g, cut); });
    for (const x of [-336, 336]) for (let j = 0; j < 3; j++) { const y = 210 + j * 210; for (let i = 0; i < 4; i++) brush(`${x - 52},${y + i * 13},1.2 ${x},${y + i * 13 + 2},2.8 ${x + 54},${y + i * 13 - 1},1.2`, { rough: 0.4, step: 9 }).fill(g, cut); for (const [a, b] of [[-26, 26], [2, 13], [30, 32]]) { dot(g, x + a, y + b, 8, 6, cut, -0.35); brush(`${x + a + 6},${y + b - 2},3 ${x + a + 6},${y + b - 34},2.4`, { rough: 0.3 }).fill(g, cut); } }
  };
  /* birds: [x, wire, facing]. the rest of the choir is behind the curtain, which she drew herself: the light was interrupting */
  const FLOCK = [[-206, 3, 1], [-152, 1, 1], [-250, 1, 1], [-262, 4, -1]];
  function classroom(g, t, s) {
    color = false; const b = tempo(t), calm = s.calm ? 0.25 : 1, scare = R.scare(t, 'rattled dread hurt attack dying roar'.includes(s.mood) ? 1 : 0), hum = (x) => Math.sin(x * 0.05 + t * 7) * (1 + 2.6 * b.hit * calm);
    bleed(g, t, s, (P) => {
      lay(g, P.room ? L.color : L.room);
      for (let i = 0; i < 5; i++) line(g, [0, 1, 2, 3, 4, 5, 6].map((k) => { const x = lerp(-352, 90, k / 6); return [x, wire(i, x) + hum(x + i * 30), 2.6 + 0.8 * Math.sin(k * 1.3 + i)]; }), P.room ? C.accent : INK);
      FLOCK.forEach(([x, w, d], i) => { if (i === 1 && V.out) return; const turn = ((b.n + i * 3) % 8 + 8) % 8, hop = turn < 2 ? Math.sin(b.p * Math.PI) * 11 * calm : 0, fly = clamp(scare * 1.7 - i * 0.16), y = wire(w, x) + hum(x + w * 30) - hop - fly * fly * (170 + i * 30), X = x + fly * fly * (x > -200 ? 90 : -120); if (y > Stage.view.t - 40) at(g, X, y, fly * d * -0.4 + (turn < 2 ? Math.sin(b.p * Math.PI) * 0.14 * d : 0), 1, () => { g.scale(d, 1); bird(g, t, { fly: fly > 0.04 ? 1 : 0, sing: turn < 2 ? Math.sin(b.p * Math.PI) : 0, look: 0, rim: P.room ? C.accent : null }); }); });
      R.curtain.fill(g, P.curtain); if (P.curtain !== INK) { R.drape.fill(g, INK); R.gold.fill(g, C.accent); } R.folds.fill(g, P.fold);
    });
  }
  /* seen from this far down, a bird on a wire is a crotchet. o: fly 0|1, sing 0..1 how wide the beak is, look -1..1, rim a colour to stand out from the dark with */
  function bird(g, t, o) {
    const flap = o.fly ? Math.sin(t * 38) : 0, all3 = (e, c) => {
      line(g, [[-6, -8, 7 + e], [-19, -17, 6 + e], [-28, -35, 1.8 + e]], c); dot(g, 0, -9, 13.4 + e / 2, 10 + e / 2, c, -0.34); dot(g, 11 + (o.look || 0) * 2, -19, 7 + e / 2, 6.6 + e / 2, c);
      const q = (o.sing || 0) * 4, x = 15 + (o.look || 0) * 2; g.fillStyle = c; g.beginPath(); g.moveTo(x - e / 2, -24 - e / 2); g.lineTo(x + 10 + e, -19.5 - q); g.lineTo(x + 1, -18.4); g.lineTo(x + 9 + e, -16.4 + q * 0.7); g.lineTo(x - e / 2, -13.6 + e / 2); g.fill();
      if (o.fly) line(g, [[4, -12, 8 + e], [-5, -22 - flap * 15, 9 + e], [-17, -19 - flap * 32, 1.4 + e]], c); else { line(g, [[-2, -1, 1.8 + e], [-2, 3, 1.6 + e]], c); line(g, [[4, -1, 1.8 + e], [4, 3, 1.6 + e]], c); }
    };
    if (o.rim) all3(4.4, o.rim); all3(0, INK); dot(g, 12.6 + (o.look || 0) * 3, -20.6, 1.9, 1.9, o.rim || PAPER);
  }

  /* force()(mood seconds, s): how hard the blow was, 0 a scratch .. 1. s.hurt falls by itself, so its top is remembered until the next one */
  function force() { let top = 0, last = 9; return (mt, s) => { if (mt < last) top = 0; last = mt; top = Math.max(top, s.hurt); return clamp((top - 0.35) / 0.6); }; }
  const kidHit = force(), manHit = force();
  /* the last mood plays once and is then held at `rest` seconds, still there to be melted. Whoever sees the boss out may start that mood
     from the beginning again, and nobody should lose the same thing twice */
  function once(rest) {
    let seen = null, raw = 0, eff = 0;
    return (s, t) => {
      if (s.mood !== 'dying') { seen = null; return s; }
      if (seen === null || t < seen) eff = s.moodT; else if (t > seen) eff += Math.max(0, s.moodT - raw);
      seen = t; raw = s.moodT; return Object.assign({}, s, { moodT: Math.min(eff, rest) });
    };
  }
  const leaving = once(1.45);

  /* ================================================================ VIOLA
     Head space: 0,0 is between her eyes. The head hangs at scene -36,-207, on a neck that is longer than it needs to be.
       head   x y turn size, neck how far it stretches        lid / low  top and bottom lids 0..1, ang (+ angry), iris, wince
       brow   [up, ang] each: thin, plucked, unimpressed      mouth see keys()       lead [x, y, weight] where the eyes go instead
       hand   wrist x y turn, fing see glove(), elbow         stick length of the breadstick, aim, snap 0..1 it breaks and the end flies off, limp 0..1 it is ashamed
       hair   how far the comet lifts      cans  the headphones jump      askew they have been knocked off      gloom shadow over the brow
       string a string has gone      conduct 0..1      over the arm comes out over the page      sink, tear, sweat, drum      cross 0..1 looks at her own nose
       vise   0..1 the headphones close in      gnaw  0..1 the breadstick, for her nerves      hug 0..1 she has hold of the viola, and it comes up like a shield */
  const HAND = {
    hold: { f: [[-0.5, -0.62, 0.92], [0.02, -0.4, 0.96], [0.3, -0.3, 1], [0.66, -0.16, 1]], t: [-0.5, 0.35, 1] },
    burst: { f: [[-0.62, 0.12, 1], [-0.2, 0.06, 1], [0.24, 0, 1], [0.72, 0.04, 1.05]], t: [-1.15, 0.2, 1] },
    clamp: { f: [[-0.4, -0.3, 0.96], [-0.16, -0.34, 1], [0.08, -0.34, 1], [0.34, -0.3, 1]], t: [-0.75, -0.3, 1] },
    limp: { f: [[-0.3, -0.5, 0.9], [0.05, -0.5, 0.9], [0.3, -0.46, 0.9], [0.6, -0.36, 0.95]], t: [-0.7, 0.3, 0.95] },
    pardon: { f: [[-0.12, 0.04, 1.05], [0.1, -0.16, 0.98], [0.36, -0.2, 0.96], [0.78, -0.05, 1.02]], t: [-0.95, 0.35, 1] },
    grip: { f: [[-0.62, -0.95, 0.86], [-0.4, -1.05, 0.88], [-0.18, -1.05, 0.88], [0.06, -1, 0.9]], t: [-1.2, 0.5, 0.95] },
    rub: (k) => ({ f: [[-0.66, -0.7 + 0.12 * k, 0.86], [0.1, -1.1, 0.72], [0.26, -1.15, 0.72], [0.62, -0.3, 1]], t: [-0.42 + 0.1 * k, 0.1, 1.06] }),
  };
  const SMIRK = { w: 19, l: 5, r: -7, top: -1, open: 1.6, key: 0, low: 0, grit: 0, skew: 0.4 };
  const KID = {
    idle: {
      x: 0, y: 0, turn: -0.06, size: 1, neck: 0, lid: [0.46, 0.38], low: [0, 0.08], ang: 0.08, iris: 0.5, wince: 0, brow: [[4, -0.1], [15, -0.34]],
      mouth: SMIRK, tongue: 0, hand: [202, -96, -0.12], fing: HAND.hold, elbow: [250, 26], stick: 0.82, aim: -0.42, snap: 0, limp: 0, hair: 0, cans: 0, askew: 0, gloom: 0, string: 0, conduct: 1, over: 0,
      sink: 0, tear: 0, sweat: 0, drum: 1, shoulders: 0, lead: [0, 0, 0], rub: 0, vise: 0, gnaw: 0, hug: 0, cross: 0, sway: 1,
    },
    /* the world's smallest violin. she owns a normal one, but this is for you. halfway through she looks whether you are crying yet */
    smug: (mt, t) => { const k = Math.sin(t * 11), sw = Math.sin(t * 2.7), peek = smooth(0.95, 1.08, mt) * (1 - smooth(1.55, 1.7, mt)); return { x: 3 + 5 * sw, y: -5 + 3 * Math.abs(sw), turn: 0.13 + 0.05 * sw, neck: 9, lid: [1, lerp(1, 0.24, peek)], low: [0.1, 0.26], iris: 0.46, lead: [0.1, 0.9, 0.7], brow: [[15 + 3 * sw, -0.3], [18 + 9 * peek, -0.4 - 0.2 * peek]], mouth: { w: 25 + 2 * peek, l: 1 - 3 * sw, r: -15, top: 4, open: 1.8, key: 0, low: 0, grit: 0, skew: 0.7 }, hand: [204 + 2 * k, -58 + 3 * sw, -0.36 + 0.03 * k], fing: HAND.rub(k), elbow: [252, 44], stick: 0, conduct: 0, drum: 0, rub: 1, shoulders: -3 * Math.abs(sw) }; },
    /* one and two and. the stick keeps time against her own headphones */
    think: (mt, t) => { const u = (mt * 2.1) % 1, tok = Math.pow(1 - Math.min(1, Math.abs(u - 0.1) * 6), 2) * (u < 0.27 ? 1 : 0), n = Math.floor(mt * 2.1) % 4, up = Math.sin(clamp((u - 0.1) / 0.8) * Math.PI); return { x: -3, y: -2 * up, turn: 0.1 - 0.025 * tok, neck: 4, lid: [0.12, 0.2], ang: -0.12, iris: 0.44, lead: [0.62 - 0.24 * (n & 1), -0.62, 1], brow: [[19, -0.34], [3 - 2 * tok, 0.28]], mouth: { w: [10, 15, 11, 17][n], l: 1, r: [1, -2, 0, -3][n], top: -1, open: 3 + [12, 7, 14, 5][n] * up, key: 0, low: 0, grit: 0, skew: 0.2 }, hand: [188 + 5 * up, -92 - 3 * up, -0.4 + 0.05 * up], elbow: [250, 20], stick: 0.66, aim: -0.76 + 0.17 * up, cans: 0.16 * tok, conduct: 0, drum: 2 }; },
    /* a wrong note. in HER hall */
    rattled: (mt, t) => { const j = Math.exp(-mt * 5), q = Math.sin(t * 34); return { x: q * (1.6 + 4 * j) - 5 * j, y: 4 - 10 * j, turn: 0.02 - 0.1 * j, neck: 13 + 10 * j, lid: [0, 0], low: [0, 0], ang: -0.3, iris: 0.2 - 0.04 * j, brow: [[24 + 7 * j, -0.6], [27 + 7 * j, -0.7]], mouth: { w: 25 + q * 1.2, l: 10, r: 8, top: 0, open: 19 + 8 * j + Math.sin(t * 30) * 2.4, key: 8, low: 7, grit: 0.8, skew: 0.12 * q }, hand: [206 + Math.sin(t * 36) * 2.6, -98 - 14 * j, 0.1 + 0.12 * j], fing: HAND.burst, stick: 0.8, aim: -0.1, snap: clamp(mt * 1.4), hair: 0.5 + 0.4 * j, cans: 0.5 + 0.5 * j, string: 1, conduct: 0, drum: 0, sweat: 1, shoulders: -10 * j - 4 }; },
    /* perfect pitch, noise cancelling, and nothing to be done about it */
    hurt: (mt, t, s) => { const f = kidHit(mt, s), hold = 0.34 + 0.24 * f, u = Math.max(0, mt - hold), w = u ? Math.cos(u * 21) * Math.exp(-u * 6) : 1 + 0.12 * Math.exp(-mt * 9) * Math.cos(mt * 62), z = 1 - smooth(hold, hold + 0.1, mt), ring = Stage.calm ? 0 : Math.sin(t * 58) * z, gid = smooth(0.1, 0.25, u) * (1 - smooth(0.7, 1, u)); return {
      x: -6 - 6 * f + ring * 1.6 + 5 * gid * Math.sin(t * 7), y: 6 - 7 * z, turn: -0.08 - 0.05 * f + 0.1 * gid * Math.sin(t * 7 + 1), neck: 18 * f * z, vise: (0.62 + 0.42 * f) * w * (w < 0 ? 0.4 : 1), lid: [lerp(0.5, -0.05, z), lerp(0.16, -0.05, z)], low: [0, 0], ang: -0.3, iris: 0.2 + 0.04 * ring,
      lead: [gid * Math.cos(t * 11) * 0.8, lerp(gid * Math.sin(t * 11) * 0.8, -0.1, z), 0.9], brow: [[30, -0.8], [32, -0.8]], mouth: z > 0.5 ? { w: 19 + ring, l: 8, r: 8, top: -9, open: 27 + 15 * f + 2 * ring, key: 9, low: 7, grit: 0, skew: 0 } : { w: 21, l: 6, r: -2, top: 3, open: 9 + 3 * gid, key: 7, low: 0, grit: 1 - gid * 0.6, skew: 0.5 },
      tongue: z, hand: [206 + ring * 2, -112, 0.2], fing: HAND.burst, elbow: [246, 0], stick: 0, hair: 0.45 + 0.5 * f * z, cans: 0, string: 1, conduct: 0, drum: 0, shoulders: -8 * z }; },
    /* she is an artist. artists do not bite their nails */
    dread: (mt, t) => ({ x: -10, y: 2 + 5 * smooth(0, 1, mt), turn: -0.03 + Math.sin(t * 40) * 0.012, neck: 4 - 14 * smooth(0, 1, mt), size: 1.03, lid: [-0.05, -0.05], low: [0, 0], ang: -0.35, iris: 0.24 - 0.05 * smooth(0, 1, mt), brow: [[24, -0.7], [26, -0.75]], mouth: { w: 21, l: 13, r: 13, top: -4, open: 27, key: 0, low: 0, grit: 0, skew: 0 }, gnaw: 1, hand: [166 + Math.sin(t * 40) * 2, -76, -1.0], fing: HAND.clamp, elbow: [244, 6], stick: 0, hair: 0.3, conduct: 0, drum: 0, sweat: 1, shoulders: -10 }),
    /* the smile has more keys in it than a person's smile should */
    windup: (mt, t) => { const k = smooth(0, 1.1, mt), j = smooth(0.2, 1, mt) * (Stage.calm ? 0 : 1); return { x: -4, y: 12 + 4 * k, turn: 0.03 - 0.04 * k, size: 1.04 + 0.07 * k, neck: -6, lid: [0.44, 0.44], low: [0.2, 0.2], ang: 0.5, iris: lerp(0.4, 0.27, k), gloom: smooth(0, 0.6, mt), brow: [[-3, 0.6], [-3, 0.6]], mouth: { w: 41 + 8 * k, l: -14 - 4 * k, r: -17 - 5 * k, top: 4, open: 26 + 4 * k, key: 14, low: 0, grit: 1, skew: 0 }, hand: [204 + 6 * k + Math.sin(t * 45) * 2.2 * j, -118 - 20 * k + Math.sin(t * 41) * 2.2 * j, 0.06 + 0.1 * k], elbow: [252, 16], stick: 0.9, aim: -0.2 + 0.14 * k + Math.sin(t * 39) * 0.03 * j, hair: 0.8 * k, conduct: 0, drum: 0, shoulders: -11 * k }; },
    attack: (mt, t) => { const buzz = mt > 0.35 && !Stage.calm ? Math.sin(mt * 70) * Math.exp(-(mt - 0.35) * 9) : 0; return { x: track(mt, [[0, 0], [0.26, 10], [0.33, -16, true], [0.8, -12], [1.05, 0]]), y: track(mt, [[0, 12], [0.26, -16], [0.33, 28, true], [0.8, 24], [1.05, 2]]), size: track(mt, [[0, 1.08], [0.26, 1], [0.33, 1.16, true], [0.8, 1.14], [1.05, 1]]), turn: track(mt, [[0, 0.02], [0.26, 0.18], [0.33, -0.13, true], [0.8, -0.1], [1.05, 0]]), neck: track(mt, [[0, 0], [0.26, 26], [0.33, -10, true], [1, 0]]), lid: [0.04, 0.04], ang: 0.5, iris: 0.26, lead: [-0.1, 1, 0.8], brow: [[4, 0.5], [4, 0.5]], mouth: { w: 42, l: -8, r: -12, top: -2, open: track(mt, [[0, 26], [0.33, 48, true], [0.8, 40], [1, 20]]), key: 13, low: 7, grit: 0, skew: 0 }, tongue: 1,
      hand: track(mt, [[0, [210, -138, 0.16]], [0.14, [214, -170, 0.34]], [0.26, [206, -188, 0.42]], [0.33, [150, -56, -1.5], true], [0.8, [152, -52, -1.46]], [0.9, [196, -70, -0.9]], [1.1, [202, -96, -0.12]]]), elbow: track(mt, [[0.14, [256, 0]], [0.26, [258, -20]], [0.33, [250, -104], true], [0.8, [250, -98]], [1.1, [250, 26]]]), stick: 0.86, aim: track(mt, [[0, -0.06], [0.26, 0.62], [0.33, -2.56, true], [0.8, -2.5], [0.9, -1.5], [1.1, -0.42]]) + buzz * 0.09, hair: 0.8, conduct: 0, drum: 0, over: mt > 0.29 && mt < 0.88 ? 1 : 0, shoulders: -8 }; },
    /* it comes in bars of three and a breath */
    roar: (mt, t) => { const q = (mt * 1.35) % 1, ha = q < 0.72 ? Math.abs(Math.sin(q / 0.72 * Math.PI * 3)) : 0, inn = q >= 0.72 ? Math.sin((q - 0.72) / 0.28 * Math.PI) : 0; return { x: 4 + 3 * inn, y: -6 - 7 * inn + 6 * ha, turn: 0.2 + 0.07 * inn - 0.06 * ha, size: 1.03, neck: 10 + 12 * inn, lid: [1, 1], low: [0.2, 0.2], brow: [[20 + 5 * inn, -0.5], [22 + 5 * inn, -0.5]], mouth: { w: 40 - 5 * inn, l: -7, r: -13, top: -4, open: 30 + 26 * ha + 8 * inn, key: 13, low: 0, grit: 0, skew: 0 }, tongue: 1.1, hand: [204 + 4 * ha, -112 - 12 * ha, 0.1 + 0.12 * ha], fing: HAND.burst, stick: 0, hair: 0.35 + 0.3 * ha, conduct: 0, drum: 0, shoulders: -9 * ha - 4 * inn }; },
    /* the last movement: head goes first, then the neck has to follow all that way down */
    dying: (mt, t) => { const k = track(mt, [[0.24, 0], [0.52, 1.12], [0.62, 0.96], [0.74, 1.03], [0.84, 1]]), z = smooth(1.45, 3, mt); return { x: -44 * k, y: 30 * k, turn: 0.1 * smooth(0, 0.2, mt) * (1 - clamp(k)) - 1.0 * k + Math.sin(t * 3) * 0.03, neck: 26 * Math.sin(clamp(mt * 4) * Math.PI * 0.5) * (1 - clamp(k)) + 10 * k, lid: [0.1 + 0.6 * clamp(k), 0.1 + 0.4 * clamp(k)], ang: -0.4, iris: 0.3, lead: [0.5, -0.6, 0.9], brow: [[14, -0.7], [16, -0.7]], mouth: { w: 17, l: 8, r: 7, top: -1, open: 10 + Math.sin(t * 5) * 2, key: 0, low: 0, grit: 0, skew: 0 }, hand: [204, -118 + 150 * z, 0.1 + Math.sin(t * 6) * 0.16], fing: HAND.limp, stick: 0.8, aim: 0.5 + 0.8 * k, snap: clamp((mt - 0.52) * 1.6), hair: -0.55 * k, cans: 0.3 * clamp(k) + 0.7 * Math.sin(clamp((mt - 0.5) * 3.4) * Math.PI), string: 1, conduct: 0, drum: 0, sink: 236 * z * z, tear: 1, shoulders: 8 * k }; },
    /* somebody has written on her. she is waiting for an explanation */
    crossed: (mt, t) => { const j = track(mt, [[0, -0.7], [0.07, 1.25, true], [0.15, 0.6], [0.28, 0.72]]), done = smooth(0.1, 0.16, mt), nod = smooth(1.15, 1.3, mt) * (1 - smooth(1.45, 1.6, mt)); return { x: 18 * j, y: 13 * j, turn: 0.13 * j, size: 1 - 0.04 * Math.max(0, j - 0.72), neck: -4 * j, lid: [lerp(-0.05, 0.2, done), lerp(-0.05, 0.27, done)], low: [0.06, 0.12], ang: 0.14, iris: 0.4, lead: [0, 0, 1], cross: done, brow: [[lerp(28, 17, done), -0.3], [lerp(28, -1, done), 0.5]], mouth: mt < 0.13 ? { w: 24, l: 2, r: -4, top: -4, open: 18, key: 8, low: 6, grit: 0, skew: 0.8 } : { w: 10, l: 3.4, r: 2.4, top: 0, open: 1.5, key: 0, low: 0, grit: 0, skew: 0.5 * nod }, hand: [208 + 7 * j, -112 + 8 * j, 0.26 + 0.1 * j], fing: HAND.pardon, elbow: [250, 8], stick: 0.8, aim: 0.08, limp: smooth(0.06, 0.5, mt), hair: 0.5 * (1 - done), askew: outBack(clamp((mt - 0.03) / 0.12)), conduct: 0, drum: 0, shoulders: -7, sway: 0 }; },
  };
  const KID_ACT = {
    pace: { idle: 0.58, smug: 0.5, think: 0.46, rattled: 0.17, hurt: 0.06, dread: 0.16, windup: 0.5, attack: 0.09, roar: 0.36, dying: 0.18, crossed: 0.05 }, jolt: ['rattled', 'hurt', 'dread', 'attack', 'dying', 'crossed'], bow: { hand: 0.2, elbow: 0.1 },
    parts: { lid: [0, 0.26, 0, 0], low: [0, 0.3, 0, 0], lead: [0, 0.22, 0, 0], cross: [0, 0.2, 0, 0], iris: [0, 0.3, 0, 0.4], ang: [0.02, 0.3, 0, 0], brow: [0.02, 0.42, 0.12, 0.9], x: [0.1, 0.72, 0.16, 0.9], y: [0.08, 0.72, 0.22, 1.1], turn: [0.1, 0.8, 0.2, 1.2], neck: [0.12, 0.8, 0.14, 1], size: [0.1, 0.8, 0.2, 1], mouth: [0.14, 0.5, 0, 0.7], tongue: [0.1, 0.4, 0, 0], hand: [0.14, 0.84, 0.1, 1.1], elbow: [0.08, 0.86, 0.1, 0.8], fing: [0.2, 0.7, 0, 0.6], aim: [0.24, 0.76, 0.12, 1.7], stick: [0.2, 0.3, 0, 0], shoulders: [0.24, 0.9, 0.1, 1], hair: [0.16, 0.9, 0, 0.8], over: [0, 0.01, 0, 0], drum: [0, 0.2, 0, 0], sweat: [0.1, 0.3, 0, 0], conduct: [0.3, 0.7, 0, 0], snap: [0, 0.01, 0, 0], sway: [0.1, 0.6, 0, 0], sink: [0, 0.01, 0, 0], gnaw: [0, 0.1, 0, 0], rub: [0, 0.1, 0, 0] },
  };
  /* what is loaded on the page and has not gone off yet, on top of whatever she is doing. L: 0.3 she has seen it, 0.6 the smile stays where it is because
     she has forgotten it there, 1 she holds on to the only friend she has */
  function kidNerves(p, L, t) {
    const see = smooth(0.1, 0.3, L), stiff = smooth(0.38, 0.62, L), cling = smooth(0.74, 0.98, L), look = (e, l) => { const u = t % e; return smooth(0, 0.09, u) * (1 - smooth(l, l + 0.12, u)); }, peek = Math.max(cling, see * look(2.6, 0.8), stiff * look(1.3, 0.62)), j = (stiff * 0.7 + cling * 1.6) * (Stage.calm ? 0 : 1), q = Math.sin(t * 41), mx = (a, b, k) => F.mix(a, b, k), O = {};
    O.lead = mx(p.lead, [-0.05, 1, 1], peek); O.lid = [lerp(p.lid[0], lerp(0.2, -0.05, cling), Math.max(peek * 0.8, stiff)), lerp(p.lid[1], lerp(0.14, -0.05, cling), Math.max(peek * 0.8, stiff))]; O.iris = lerp(p.iris, 0.27, stiff * 0.7 + cling * 0.3); O.ang = lerp(p.ang, -0.3, stiff);
    O.brow = mx(p.brow, [[17 + 8 * cling, -0.5], [21 + 7 * cling, -0.6]], Math.max(peek * 0.5, stiff)); O.mouth = mx(mx(p.mouth, { w: 27, l: 2, r: -3, top: 1, open: 9, key: 8, low: 0, grit: 1, skew: 0.1 * q * j }, stiff), { w: 31 + q * 1.4, l: 7, r: 5, top: 0, open: 13, key: 9, low: 4, grit: 1, skew: 0.1 * q }, cling);
    O.sweat = Math.max(p.sweat, stiff * 0.25 + cling * 0.75); O.neck = p.neck + 6 * see * peek - 10 * cling; O.x = p.x + 26 * cling + q * j; O.y = p.y - 5 * stiff - 4 * cling; O.turn = p.turn + 0.03 * peek * see + 0.17 * cling; O.shoulders = lerp(p.shoulders, -13, cling); O.conduct = p.conduct * (1 - 0.55 * stiff) * (1 - cling); O.sway = p.sway * (1 - 0.7 * stiff);
    O.hug = cling; O.hand = mx(p.hand, [176 + q * 1.2, -34, -1.02], cling); O.elbow = mx(p.elbow, [246, 34], cling); O.fing = mx(p.fing, HAND.grip, cling); O.stick = p.stick * (1 - smooth(0.1, 0.4, cling)); O.rub = p.rub * (1 - stiff); O.drum = lerp(p.drum, 2, stiff) * (1 - cling); O.hair = Math.max(p.hair, 0.25 * cling);
    return Object.assign({}, p, O);
  }
  const KEYS = { ink: INK, teeth: PAPER, tongue: PAPER };
  /* overcooked, slightly bitten. c as for limb(), bend: how ashamed it is */
  function breadstick(g, len, c, bend = 0, turn = 0) {
    if (len < 0.08) return; const L = 218 * len, q = [[0, 62, 13], [0.6, 24, 16.4], [0, -L * 0.26, 15]]; let x = 0, y = -L * 0.26, a = 0; for (let i = 0; i < 3; i++) { a -= bend * 0.86; x += Math.sin(a) * L * 0.247; y -= Math.cos(a) * L * 0.247; q.push([x, y, [15.4, 13.6, 12.4][i]]); }
    const s = limb(g, q, c, { grow: 0, turn, w: [1.8, 4.8], seed: 5, blunt: 0.75, step: 6 }), n = s.length;
    for (const k of [0.2, 0.36, 0.52, 0.68, 0.84]) { const i = Math.floor(k * n), A = s[Math.max(0, i - 1)], B = s[Math.min(n - 1, i + 1)], u = Math.atan2(B[1] - A[1], B[0] - A[0]), C2 = Math.cos(u), S2 = Math.sin(u), P = (d, h, w) => [s[i][0] + d * C2 - h * S2, s[i][1] + d * S2 + h * C2, w]; line(g, [P(-4, -5, 0.8), P(0, -0.5, 3), P(5, 4.4, 0.7)], c.ink); }
    const e = s[n - 1]; dot(g, e[0] + 5.4 * Math.cos(a), e[1] - 3 + 5.4 * Math.sin(a), 4.4, 4, c.ink); dot(g, e[0] - 3, e[1] - 6, 3.4, 3, c.ink); dot(g, e[0] + 2 + 5 * Math.sin(a), e[1] - 9 * Math.cos(a), 2.4, 2.2, c.fill);
  }

  function buildRoom() {
    seed(131900); R = { sprites: [], flow: flow(), scare: slope(9, 1.5),
      curtain: blot('46,-520! 60,-430 44,-340 66,-250 52,-170 78,-90 62,-30 84,30! 248,30! 242,-90 250,-260 243,-400 248,-520!', { rough: 1.8, step: 7 }), folds: merge(brush('96,-520,1.4 108,-380,5 92,-240,3.4 116,-90,6.4 106,24,1', { rough: 0.9, step: 8 }), brush('226,-520,1 214,-360,4 232,-190,7 218,-40,2', { rough: 0.9, step: 8 })),
      drape: merge(blot('70,-520! 80,-400 66,-290 90,-190 76,-100 92,30! 104,30! 90,-100 106,-190 82,-290 98,-400 88,-520!', { rough: 1, step: 8 }), blot('128,-520! 146,-380 132,-240 158,-90 146,30! 178,30! 192,-90 168,-240 180,-380 166,-520!', { rough: 1.2, step: 8 }), blot('212,-520! 224,-360 210,-200 230,-60 220,30! 251,30! 246,-90 254,-260 247,-400 252,-520!', { rough: 1.2, step: 8 })),
      gold: brush('44,-520,5 58,-430,8 42,-340,6 64,-250,9 50,-170,6 76,-90,8 60,-30,6 82,30,8', { rough: 0.8, step: 7 }) };
    L.room = Stage.layer(paintRoom(BW), 0.6); L.color = Stage.layer(paintRoom(PAL[STEP.length]), 0.6);
  }
  /* 0..1, quickly there and slowly back */
  function slope(up, down) { let x = 0, was = null; return (t, to) => { const dt = was === null ? 9 : t - was; was = t; if (dt < 0 || dt > 0.3) x = to; else x += (to - x) * (1 - Math.exp(-dt * (to > x ? up : down))); return x; }; }
  function buildViola() {
    seed(132000); V = { act: actor(KID, KID_ACT), look: F.gaze(260), air: thrown(), flick: flick(120), out: false,
      s: { nerve: late(1.5, 1), lean: late(1.9, 1), hx: late(1.5, 0.85), hy: late(1.5, 0.85), swing: late(1.9, 0.3), fall: late(2.3, 0.32), cans: late(4.2, 0.28), tie: late(3, 0.26), fid: late(2.8, 0.5), wire: late(1.05, 0.13) } };
    V.hair = form('60,-24! 84,-60 88,-106 60,-140 12,-150! -40,-178 -120,-186 -214,-158 -306,-92! -222,-120 -170,-114! -220,-84 -282,-26! -196,-64 -138,-68! -176,-38 -214,18! -142,-26 -96,-38! -114,-8 -124,34! -84,-4 -62,-22! -64,-52 -52,-78! -30,-92 -4,-86! 16,-98 34,-84! 48,-70 54,-48!', { w: [2, 6], rough: 0.9, step: 6 });
    V.hairSh = all(['-60,-60! -112,-84 -172,-92 -262,-62! -190,-98 -128,-108 -70,-92!', '-58,-44! -96,-56 -140,-50 -196,-8! -150,-62 -104,-74 -66,-66!', '-40,-104! -112,-134 -196,-134 -280,-104! -206,-152 -120,-156 -36,-130!', '60,-24! 50,-52 62,-86 46,-138! 92,-136 100,-60!', '-60,-22! -72,-14 -84,0 -104,18! -100,-14 -80,-34!'], blot, { rough: 0.8, step: 7 });
    V.shine = merge(...[['-270,-106,3 -190,-146,12 -96,-146,9 -30,-130,3', 6], ['-244,-44,3 -186,-80,10 -126,-88,7 -80,-92,3', 5], ['-186,0,3 -148,-34,9 -108,-50,5', 5], ['20,-138,3 56,-122,9 74,-84,4', 5], ['-106,14,2 -92,-10,7 -76,-26,3', 4]].map(([q, n]) => bristles(q, { n, w: 2.3 })));
    V.wisps = ['-60,-160,1.6 -110,-206,2.6 -190,-206,1.6 -230,-190,.5', '-150,-172,1.6 -250,-190,2.6 -330,-150,.5', '-120,40,1.6 -150,60,2.6 -190,52,.5'].map((q) => brush(q, { rough: 0.3 }));
    V.curl = brush('44,-116,1 62,-134,3.8 60,-156,3.4 44,-158,2.2 42,-146,.6', { rough: 0.3 });
    V.face = form('-56,-84 -64,-30 -65,14 -60,46 -38,76 -4,92 28,80 56,50 63,14 64,-28 56,-84 0,-108', { w: [1.6, 4.4], shade: 0.6 });
    V.dark = blot('18,-130! 26,-92 14,-66 40,-44! 62,-34 56,-8 46,22 55,34 43,46 49,60 33,76 28,120! 110,120! 110,-130!', { rough: 0.8 }); V.darkFe = feather('52,10 47,24 56,34 44,46 50,60 34,78', { n: 9, len: [7, 18], w: 6.4, dir: Math.PI + 0.2 });
    V.gloom = blot('-110,-150! 110,-150! 108,-2! 64,-22 40,-14 16,-34 0,-18 -18,-34 -44,-14 -66,-22 -108,0!', { rough: 0.9 });
    V.nose = merge(brush('-2,4,.6 -6,14,2.8 -8,25,1', { rough: 0.25 }), brush('-14,31,1.2 -8,39,3.8 1,37,2.6 10,39,3.8 15,30,1.2', { rough: 0.25 })); V.nostril = merge(blot('-8,34 -3,30.4 0.4,34 -4,37', { rough: 0.2 }), blot('5,34 9,30.4 12,33 8,37', { rough: 0.2 }));
    V.fringe = form('-72,10! -78,-40 -66,-92 -22,-120 34,-118 74,-90 83,-10! 66,-38 52,-60! 50,-50 40,-42 24,-40! 30,-52 26,-64! 10,-48 -10,-40 -30,-40! -20,-52 -20,-62! -42,-42 -58,-16!', { w: [1.6, 4.6], rough: 0.8 }); V.fringeSh = blot('-77,16! -80,-24 -64,-54! -60,-88! -50,-60 -34,-70! -24,-104! -14,-72 2,-72! 12,-100! 20,-72 36,-78! 46,-108! 56,-82 86,-92! 88,-8! 66,-35 52,-56! 50,-46 40,-38 20,-37! 29,-51 25,-59! 10,-44 -10,-36 -34,-37! -21,-50 -21,-57! -42,-38 -58,-11!', { rough: 0.5 });
    V.fringeHi = all(['-54,-46,.6 -40,-76,5 -10,-92,1', '-12,-44,.6 6,-66,4.2 20,-84,.8', '34,-46,.6 42,-66,3.6 38,-88,.8'], brush, { rough: 0.35 });
    V.lock = form('-58,-6! -70,20 -62,52 -74,76! -52,64 -46,34 -54,4!', { w: [1.4, 3.6], rough: 0.5 });
    V.lines = all(['-18,76,.4 -2,80,2.8 14,77,.4', '-52,25,.5 -47,33,2.4 -38,36,.4', '-50,35,.5 -43,41,2 -35,42,.4'], brush, { rough: 0.25 }); V.blush = all(['-52,30,.6 -46,36,3.6 -42,45,.6', '-43,28,.6 -38,35,3.8 -34,45,.6', '-34,28,.6 -30,34,3.4 -27,42,.6'], brush, { rough: 0.3 });
    // headphones: a shell, the pad behind it, the plate in front, the fork that holds it
    V.can = form('-17,-34 0,-39.5 16,-34 21.5,0 16,34 0,39.5 -17,35 -20.5,0', { w: [2.2, 5.4], shade: 0.8, rough: 0.35 }); V.pad = form('8,-31 15,-28 20,-14 21,2 19.5,16 14,28 8,32', { w: [2, 4], rough: 0.4 }); V.canIn = form('-9,-21 2,-24.5 11,-19 13,0 10,20 1,24.5 -9,21 -11.5,0', { w: [1.6, 3.4], shade: 3.6, rough: 0.3 }); V.canHi = brush('-13,-27,.8 -16.4,-4,3.2 -13.4,22,.8', { rough: 0.25 });
    // her grandfather's tailcoat
    V.coat = blot('-200,60! -178,-2 -138,-38 -84,-54 -40,-66! 40,-66! 84,-56 142,-36 184,2 206,60!', { rough: 0.9 }); V.coatLit = all(['-150,-22! -118,-42 -84,-51 -58,-55! -80,-42 -104,-30 -120,-10!', '-122,2! -108,-14 -92,-22 -84,-24! -92,4 -90,60! -114,60! -112,26!', '70,-48! 96,-44 124,-34 142,-22! 118,-26 92,-32!', '92,-14! 104,-8 108,20 106,60! 92,60! 96,20!'], blot, { rough: 0.8 });
    V.coatLn = all(['-38,-62,1 -66,-34,4.2 -56,-20,3.6! -74,-14,4.2 -40,60,2', '42,-62,1 72,-34,4.2 62,-20,3.6! 80,-14,4.2 48,60,2', '-150,-30,.8 -170,8,4 -182,58,1', '150,-28,.8 172,8,4 184,58,1'], brush, { rough: 0.45 });
    V.lapel = all(['-40,-64! -70,-36! -58,-20! -76,-13! -42,60! -16,60! -26,-20!', '42,-64! 74,-36! 62,-20! 80,-13! 48,60! 22,60! 34,-20!'], blot, { rough: 0.5 });
    V.shirt = form('-34,-66! 38,-66! 34,-20 26,60! -20,60! -30,-20!', { w: [1.6, 3.4] }); V.shirtSh = blot('40,-66! 12,-50 16,-10 4,60! 60,60! 60,-66!', { rough: 0.6 }); V.tie = form('-5,-9! -34,-27 -43,0 -34,23 -5,8! 6,8! 36,25 45,2 36,-25 6,-10!', { w: [2, 5.4], shade: 0.9 }); V.tieLn = all(['-8,-2,.6 -22,-6,3.6 -35,-13,.6', '-9,3,.6 -20,6,2.6 -30,11,.6', '9,-1,.6 24,2,3.6 35,9,.6'], brush, { rough: 0.25 });
    // the instrument. nobody has seen her put it down
    V.fiddle = [[PAPER, PAPER], [C.accent, C.pale]].map(([wood, hi]) => F.sprite((g) => {
      const S = '-3,0 1,-28 20,-46 45,-46 60,-33! 70,-26 80,-33! 95,-43 113,-38 126,-22 129,0 126,22 113,38 95,43 80,33! 70,26 60,33! 45,46 20,46 1,28', b = form(S, { w: [2.4, 6.6], shade: 1.2, rough: 0.4, seed: 132410 });
      at(g, 3, 9, 0, 1, () => b.black(g, INK)); form('122,-7.5! 168,-6! 168,6.5! 122,8!', { w: [2, 4], seed: 132400 }).draw(g, wood, INK); b.draw(g, wood, INK);
      b.within(g, () => { blot('-20,22! 6,31 30,30 52,18 70,15 90,22 110,22 140,8! 150,70! -20,70!', { rough: 0.8, seed: 132420 }).fill(g, INK); feather('14,33 34,30 52,20 70,17 90,24 108,24', { n: 7, len: [7, 17], w: 6, dir: -1.8, seed: 132421 }).fill(g, INK); brush('10,-30,.8 26,-41,4 44,-40,.8', { rough: 0.3, seed: 132425 }).fill(g, hi); });
      for (const [q, c] of [['58,-21,2 63,-24,4.4 66,-18,3 69,-12,4.4 74,-7,4.6 77,-12,2', INK], ['60,23,2 65,26,4.2 67,19,3 70,12,4.2 75,8,4.4 78,13,2', wood]]) { brush(q, { rough: 0.2, seed: 132430 }).fill(g, c); line(g, [[64.6, c === INK ? -17 : 17, 1.4], [71, c === INK ? -13.6 : 13.4, 1.4]], c); }
      form('6,-6! 46,-10! 54,0 46,10! 6,6!', { w: [1, 2], seed: 132440 }).draw(g, INK, wood); form('94,-8! 164,-5.6! 164,5.8! 94,8!', { w: [1, 2.2], seed: 132441 }).draw(g, INK, wood);
      for (const y of [-3.4, 0, 3.4]) line(g, [[48, y * 1.4, 1.2], [84, y * 1.9, 1.5], [96, y * 1.5, 1.5], [166, y, 1.1]], hi === PAPER ? (y ? PAPER : INK) : hi); line(g, [[50, -5, 1.4], [84, -7, 1.6]], INK); line(g, [[50, 1, 1.2], [84, 1, 1.4]], INK); brush('83,-14,4 85.4,0,5 83,14,4', { rough: 0.2, seed: 132442 }).fill(g, INK); brush('82.6,-11,1 84.6,0,1.8 82.6,11,1', { rough: 0.2, seed: 132443 }).fill(g, hi);
      for (const [x, y] of [[170, -12], [179, 14], [186, -13]]) { line(g, [[x, y * 0.4, 4], [x, y, 3.4]], INK); dot(g, x, y * 1.16, 5.4, 4.2, INK); dot(g, x - 0.6, y * 1.16 - 0.6, 2.6, 1.8, wood); }
      form('162,-7.5! 178,-9 192,-14 206,-8 210,4 203,14 191,14 185,6 188,-1 195,-1! 186,7 174,8 162,8!', { w: [2, 5], shade: 1, seed: 132450 }).draw(g, wood, INK); brush('207,3,1 202,-7,3 192,-8,3.2 188,0,2.6 193,6,2.2 198,3,1', { rough: 0.2, seed: 132451 }).fill(g, INK);
      form('-13,-31 4,-49 26,-44 26,-24 6,-12 -12,-15', { w: [2.2, 4.6], seed: 132460 }).draw(g, INK, wood); brush('-6,-30,.6 5,-41,3 18,-39,.6', { rough: 0.2, seed: 132461 }).fill(g, hi);
    }, [-22, -60, 222, 66])); R.sprites.push(...V.fiddle);
  }
  /* an eye with somewhere better to be: a ball under a heavy lid. side: 1 for the viewer's left */
  function peep(g, x, y, r, e, side, P) {
    if (e.wince > 0.5) { line(g, [[x - side * 24, y - 12, 1.4], [x, y, 6.5], [x + side * 18, y + 5, 7, 1], [x, y + 8, 5], [x - side * 21, y + 16, 1.2]], INK); line(g, [[x + side * 22, y - 6, 0.6], [x + side * 26, y + 4, 2.6], [x + side * 22, y + 14, 0.6]], INK); return; }
    const lid = clamp(e.lid), c = e.glow || P.white; dot(g, x + 1.5, y + 1.7, r + 3.5, r * 0.94 + 3.4, INK); g.save(); g.beginPath(); g.ellipse(x, y, r, r * 0.94, 0, 0, TAU); g.clip(); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2);
    if (lid > 0.9) { g.fillStyle = P.skin; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); line(g, [[x - r * 1.16, y - 1, 1], [x - r * 0.8, y + 6, 5], [x, y + r * 0.56, 7.4], [x + r * 0.8, y + 6, 5], [x + r * 1.05, y + 1, 1]], INK); for (let i = -1; i < 2; i++) line(g, [[x + i * 11 - side * 3, y + 12 - Math.abs(i) * 3, 4], [x + i * 14 - side * 7, y + 24 - Math.abs(i) * 3, 0.6]], INK); return; }
    const ir = r * e.iris, px = x + e.look.x * r * 0.46, py = y + e.look.y * r * 0.46; dot(g, px, py, ir, ir, INK); dot(g, px - ir * 0.34, py - ir * 0.36, ir * 0.3, ir * 0.3, c);
    const h = y - r + r * 2 * lid, d = e.ang * r * side; g.fillStyle = P.skin; g.beginPath(); g.moveTo(x - r * 1.2, y - r * 1.2); g.lineTo(x + r * 1.2, y - r * 1.2); g.lineTo(x + r * 1.2, h + d); g.quadraticCurveTo(x, h - r * 0.1 + lid * r * 0.3, x - r * 1.2, h - d); g.fill();
    if (e.low > 0.02) { const q = y + r - r * 2 * e.low; g.fillStyle = P.skin; g.beginPath(); g.moveTo(x - r * 1.2, y + r * 1.2); g.lineTo(x + r * 1.2, y + r * 1.2); g.lineTo(x + r * 1.2, q + 4); g.quadraticCurveTo(x, q - 4, x - r * 1.2, q + 4); g.fill(); line(g, [[x - r, q + 4, 0.8], [x, q - 1, 2.8], [x + r, q + 4, 0.8]], INK); }
    g.restore();
    const H = clamp(h, y - r * 0.92, y + r * 0.8), z = Math.sqrt(Math.max(0.1, 1 - Math.pow((H - y) / r, 2))) * r; line(g, [[x - side * (z + 9), H - d * 0.9 - 3, 1], [x - side * z * 0.8, H - d * 0.7, 5.4], [x, H + (lid - 0.4) * r * 0.24, 7], [x + side * z * 0.8, H + d * 0.7, 5], [x + side * (z + 2), H + d + 1, 1]], INK);
    for (let i = 0; i < 3; i++) { const u = 0.55 + i * 0.24, X = x - side * z * u, Y = H - d * u; line(g, [[X, Y, 4], [X - side * (7 + i * 3), Y - 4 + i * 3 + lid * 5, 0.6]], INK); }      // lashes
    if (lid > 0.2 && lid < 0.96) line(g, [[x - z * 0.7, H - r * 0.36, 0.5], [x, H - r * 0.5, 2.2], [x + z * 0.7, H - r * 0.36, 0.5]], INK);
  }
  const cotton = (P) => ({ c: { fill: P.skin, shade: P.shade, ink: INK, stud: P.stud, sheen: P.trim, edge: P.shade === INK ? 0.8 : 0.46, plump: 3 } }), crust = (P) => ({ fill: P.stick, shade: INK, ink: INK, edge: 0.55 });
  /* a sleeve: black, with a rim of light. In colour the rim is as wide as the light is */
  function sleeve(g, q, P, rim, o) { if (P.coat === INK) tube(g, q, INK, { w: [2, 3], blunt: 0.3, round: 1 }); else limb(g, q, { fill: P.coat, shade: INK, ink: INK, edge: -0.5 }, { grow: 0, w: [2, 4], blunt: 1, step: 8, comb: 0.6, ...o }); if (rim) line(g, rim, P.trim); }
  /* where the arm is in this bar, and the tip of the stick */
  function kidReach(p, b, still) {
    const k = p.conduct * still, q = beating(b), dx = q[0] * 0.42 * k, dy = q[1] * 0.5 * k, x = p.hand[0] + dx, y = p.hand[1] + dy, a = p.hand[2] + dx * 0.004 - dy * 0.005, z = 0.8, c = Math.cos(a), n = Math.sin(a), aim = p.aim + dx * 0.008 - dy * 0.008, len = p.stick * (1 - 0.5 * clamp(p.snap * 6));
    const gx = x + z * (-58 * c + 108 * n), gy = y + z * (-58 * n - 108 * c); return { x, y, a, z, aim, len, w: [x - n * 28, y + c * 28], tip: [gx + Math.sin(aim) * 218 * len * z, gy - Math.cos(aim) * 218 * len * z] };
  }
  function kidUpper(g, p, P) { const [ex, ey] = p.elbow; sleeve(g, [[112, -24 + p.shoulders, 78], [lerp(118, ex, 0.55), lerp(-24, ey, 0.6), 76], [ex, ey, 70]], P); }
  function kidArm(g, t, p, h, P) {
    const { x, y, a, z, aim, len, w } = h, [ex, ey] = p.elbow, stick = () => { if (len > 0.08) at(g, -58, -108, aim - a, 1, () => breadstick(g, len, crust(P), p.limp, aim)); };
    sleeve(g, [[ex, ey, 70], [lerp(ex, w[0], 0.5) + 6, lerp(ey, w[1], 0.5), 66], [w[0], w[1], 56]], P, [[ex - 25, ey - 4, 1], [lerp(ex, w[0], 0.5) - 20, lerp(ey, w[1], 0.5), 5], [w[0] - 21, w[1] + 8, 1]]);
    at(g, x, y, a, z, () => glove(g, p.fing, { ...cotton(P), turn: a, prop: stick }));
    if (p.snap > 0.01 && p.snap < 1) { const u = p.snap; at(g, x - 96 - 190 * u, y - 210 - 130 * u + 360 * u * u, -0.4 - u * 11, 0.8, () => { limb(g, [[0, 48, 12], [0, 0, 14], [0, -44, 12]], crust(P), { grow: 0, w: [2, 4.8] }); dot(g, 0, 50, 5, 3, INK); }); for (let i = 0; i < 7; i++) { const X = x - 80 + F.hash(i * 3) * 110 * u, Y = y - 190 + F.hash(i * 7) * 60 * u + 220 * u * u, r = 4.6 * (1 - u); dot(g, X, Y, r + 1.8, r + 1.6, INK); dot(g, X, Y, r, r * 0.9, P.stick); } }
    if (p.rub > 0.5) for (let i = 0; i < 3; i++) { const u = (t * 0.55 + i / 3) % 1; note(g, x - 62 - u * 44 + Math.sin(u * 8 + i) * 8, y - 118 - u * 74, 14 * Math.sin(u * Math.PI) + 0.5, Math.sin(u * 7) * 0.3, INK, P.white, i % 2); }
  }
  /* one of the birds has noticed that the stick is made of bread. v: seconds since it set off. What it does to her: */
  function visited(p, v) {
    const on = smooth(0.1, 0.5, v) * (1 - smooth(3.7, 4.3, v)), see = smooth(0.95, 1.03, v) * (1 - smooth(3.45, 3.6, v)), land = v > 0.78 ? Math.exp(-(v - 0.78) * 5) * Math.sin((v - 0.78) * 24) * 0.12 + 0.05 * (v < 3.1 ? 1 : 0) : 0, peck = [1.95, 2.25, 2.5].reduce((m, q) => m + Math.exp(-Math.pow((v - q) * 22, 2)) * 0.05, 0), throwIt = v < 2.92 ? 0 : track(v, [[2.92, 0], [3.06, -0.42], [3.13, 0.85, true], [3.3, 0.5], [3.6, 0]]);
    return Object.assign({}, p, { conduct: p.conduct * (1 - on), hand: F.mix(p.hand, [206, -64 + 14 * throwIt, -0.08 + throwIt * 0.5], on), aim: lerp(p.aim, -0.4 - land - peck, on) + throwIt * 0.9, lead: F.mix(p.lead, [0.95, -0.34, 1], see), lid: F.mix(p.lid, [0.3, v > 2.6 ? 0.52 : 0.18], see), iris: lerp(p.iris, 0.4, see), brow: F.mix(p.brow, [[v > 2.55 ? -2 : 12, v > 2.55 ? 0.4 : -0.3], [25, -0.5]], see), turn: p.turn + 0.1 * smooth(1.05, 1.3, v) * (1 - smooth(3.5, 3.9, v)), mouth: F.mix(p.mouth, { w: 12, l: 3, r: 1, top: 0, open: 1.5, key: 0, low: 0, grit: 0, skew: 0.6 }, smooth(1.25, 1.4, v) * (1 - smooth(3.1, 3.2, v))), stick: p.stick - (v > 1.95 && v < 4 ? 0.02 : 0) - (v > 2.5 && v < 4 ? 0.03 : 0) });
  }
  function visitor(g, t, v, tip, P) {
    const rim = P.white; if (v < 0.78) { const e = 1 - Math.pow(1 - v / 0.78, 1.6); at(g, lerp(215, tip[0], e), lerp(-450, tip[1] - 2, e) - Math.sin(e * Math.PI) * 26, -0.3 * (1 - e), 1.12, () => { g.scale(-1, 1); bird(g, t, { fly: 1, rim }); }); return; }
    if (v < 3.12) { const peck = [1.95, 2.25, 2.5].reduce((m, q) => m + Math.exp(-Math.pow((v - q) * 16, 2)), 0), look = v < 1.4 ? 0 : v < 1.85 ? 1 : v > 2.7 ? 1 : 0; at(g, tip[0] - 1, tip[1] - 3 + (v < 0.95 ? Math.sin((v - 0.78) / 0.17 * Math.PI) * 5 : 0), -0.62 * peck, 1.12, () => { g.scale(-1, 1); bird(g, t, { look, sing: v > 2.68 && v < 2.9 ? 1 : 0, rim }); }); }
    else { const u = v - 3.12; if (u < 0.9) at(g, tip[0] * 0.4 + 60 + 300 * u, -300 - 150 * u - 260 * u * u, u * 5, 1.12, () => bird(g, t, { fly: 1, sing: 1, rim })); if (u < 1.5) at(g, 128 + 26 * Math.sin(u * 5), -318 + 86 * u, 0.6 + Math.sin(u * 5) * 0.7, 1, () => { line(g, [[-11, 0, 0.8], [0, -4, 8.6], [13, 0, 1]], rim); line(g, [[-9, 0, 0.5], [0, -3, 5.4], [11, 0, 0.5]], INK); }); }      // it leaves a feather
    if (v > 1.95 && v < 3) for (let i = 0; i < 6; i++) { const u = (v - 1.95 - (i % 3) * 0.27) / 0.5; if (u > 0 && u < 1) { const r = 3.6 * (1 - u); dot(g, tip[0] - 12 + F.hash(i * 7) * 26 * u, tip[1] + 150 * u * u - 22 * u, r + 1.6, r + 1.4, INK); dot(g, tip[0] - 12 + F.hash(i * 7) * 26 * u, tip[1] + 150 * u * u - 22 * u, r, r * 0.9, P.stick); } }
  }
  /* a stick somebody lets go of does not vanish: it leaves by the top of the picture, turning. now: {x, y, aim, len, z} while it is in the hand, letgo: the hand has
     opened. gives back the stick in the air, until it is gone */
  function thrown() {
    let held = null, fly = null, was = -9;
    return (t, now, letgo) => { if (t < was || t - was > 0.3) held = fly = null; was = t; if (now) held = { ...now, t }; else if (letgo && held && !Stage.calm) { fly = held; held = null; } else if (!letgo) held = null; if (fly && t - fly.t > 0.7) fly = null; return fly; };
  }
  function airborne(g, t, f, c) { const u = t - f.t, m = -218 * 0.34 * f.len * f.z, a = f.aim + u * 12; at(g, f.x - Math.sin(f.aim) * m - 60 * u, f.y + Math.cos(f.aim) * m - 720 * u + 300 * u * u, a, f.z, () => { g.translate(0, 218 * 0.34 * f.len); breadstick(g, f.len, c, 0, a); }); }
  const gripped = (h, len, z) => { const c = Math.cos(h.a), n = Math.sin(h.a), q = h.size || h.z; return { x: h.x + q * (-58 * c + 108 * n), y: h.y + q * (-58 * n - 108 * c), aim: h.aim, len, z }; };
  /* everything about her that has to be the same for the head and for the hand on the page */
  function kidNow(s, t) {
    let p = V.act(s, t); const calmed = 'idle smug think'.includes(s.mood) ? s.load || 0 : 0, M = moment(t, s, 8.8, 2, [3.6, 4.7], 1.6), L = V.s.nerve(t, calmed); if (L > 0.01) p = kidNerves(p, L, t);
    const lean = V.s.lean(t, M && M.kind === 0 ? smooth(0, 1.2, M.v) * (1 - smooth(3.1, 3.6, M.v)) : 0), v = M && M.kind === 1 ? M.v : null; V.out = v !== null && v < 4.2; if (v !== null) p = visited(p, v); return { p, lean: s.morph || s.mood !== 'idle' ? 0 : lean, v, L };
  }
  function glance(s, t, p) { const k = t + s.mood + s.look.x + ',' + s.look.y; if (V.seenAt !== k) { V.seenAt = k; V.seen = V.look(s, t, -36 + p.x, -207 + p.y); } return V.seen; }
  function student(g, t, s) { bleed(g, t, s, (P) => viola(g, t, s, P)); }
  function viola(g, t, s, P) {
    const { p, lean, v } = kidNow(s, t), b = tempo(t), calm = s.calm ? 0 : 1, still = (1 - lean) * p.sway, lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, breath = Math.sin(t * 1.4) * p.sway, hit = b.hit * p.conduct * still * calm;
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, p.sink - 8 * blow);
    // she holds the pose, then the neck simply keeps coming. eyes first, then the head goes after them
    const see = glance(s, t, p), look = { x: lerp(lerp(see.x, p.lead[0], p.lead[2]), 0, lean), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.3, lean) }, gx = V.s.hx(t, look.x) * p.sway, gy = V.s.hy(t, look.y) * p.sway;
    const size = 1.37 * p.size * (1 - blow * 0.05) * (1 + lean * 0.04), hx = -36 + p.x + (Math.sin(t * 0.53) * 3.4 + Math.sin(t * 1.21 + 1) * 1.8) * still + gx * 5 - lean * 6, hy = -207 + p.y - p.neck - breath * 1.7 * still + hit * 5 + gy * 3 - lean * 8, turn = p.turn + Math.sin(b.n * 1.57 + b.p) * 0.02 * p.conduct * still + gx * 0.03 - blow * 0.06 + lean * 0.3;
    const J = (x, y) => [hx + (x * Math.cos(turn) - y * Math.sin(turn)) * size, hy + (x * Math.sin(turn) + y * Math.cos(turn)) * size];
    const drag = clamp((V.s.swing(t, turn) - turn) * 1.15 + (hy - V.s.fall(t, hy)) * 0.011, -0.55, 0.7), jump = clamp((V.s.cans(t, hy) - hy) / size, -16, 9), up = Math.max(p.hair, lit * 0.9), whip = Math.sin(b.n * Math.PI + b.p * 3.2) * 0.06 * p.conduct * still;
    const mane = (x, y, o) => { const d = clamp((-x - 40) / 250), w = clamp((Math.hypot(x, y + 60) - 70) / 100), a = (up * 0.62 + whip + drag * (0.5 + 0.8 * d) + Math.sin(t * 1.9 - d * 4) * 0.045 * still) * d, X = x + 30, Y = y + 80, c = Math.cos(a), n = Math.sin(a), f = 4 * Math.max(0.25, up) * w * (0.3 + 0.7 * p.sway); o[0] = X * c - Y * n - 30 + Math.sin(t * 8 - d * 8 + y * 0.03) * f; o[1] = X * n + Y * c - 80 + Math.cos(t * 7 - d * 7) * f; };
    const flat = P.hair === INK, tress = (q, w) => (flat ? q.black(g, INK, w) : q.draw(g, P.hair, INK, w));
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size); V.wisps.forEach((q) => q.fill(g, INK, mane)); tress(V.hair, mane); if (!flat) V.hair.within(g, () => V.hairSh.fill(g, INK, mane), mane); g.restore();
    // ---- coat. one arm goes to the page, the other one does the work
    g.save(); g.translate(0, breath * -1.4 + p.shoulders); { const [ex, ey] = elbow(98, 2, 0.68, s.lift), m = [lerp(-106, ex, 0.5) - 6, lerp(-22, ey, 0.5) + 14]; sleeve(g, [[-100, -20, 72], [m[0], m[1], 76], [ex, ey, 70]], P, [[-150, -58, 1], [m[0] - 14, m[1] - 41, 4.4], [ex, ey - 34, 1]]); }
    V.coat.fill(g, INK); if (P.coat !== INK) V.coatLit.fill(g, P.coat); V.shirt.draw(g, P.skin, INK); if (P.shade !== INK) V.shirt.within(g, () => V.shirtSh.fill(g, P.shade)); V.lapel.fill(g, INK); V.coatLn.fill(g, P.trim); g.restore();
    // ---- all that neck
    const base = J(0, 62), nk = [[2, -30, 70], [lerp(2, base[0], 0.36) + turn * -16, lerp(-34, base[1], 0.45), 54], [base[0], base[1], 56]]; limb(g, nk, { fill: P.skin, shade: P.shade, ink: INK, edge: 0.14 }, { grow: 0, w: [2, 4.6], seed: 5, turn: 0.35 }); line(g, [[nk[1][0] - 12, nk[1][1] - 20, 0.6], [nk[1][0] - 9, nk[1][1] + 8, 3], [nk[0][0] - 14, nk[0][1] - 8, 0.6]], INK); for (let i = 0; i < 5; i++) dot(g, nk[1][0] - 17 + F.hash(i * 3) * 3.4, nk[1][1] + 2 + F.hash(i * 7) * 4, 1.7, 1.7, INK);      // every viola player has that mark
    const tw = clamp((V.s.tie(t, hx) - hx) * 0.02, -0.5, 0.5); at(g, -2, -42 + p.shoulders, 0.13 + hit * 0.06 + turn * 0.3 + tw + p.cross * 0.5, 1.06, () => { V.tie.draw(g, P.tie, INK); V.tieLn.fill(g, INK); dot(g, 0.9, -0.6, 10, 11, INK); dot(g, 0, -1.6, 6.4, 7.4, P.tie); });
    kidUpper(g, p, P);
    // ---- the viola stays where it is and the chin comes down on it. when things are bad it is the other way round
    const c0 = J(16, 86), fy = Math.max(c0[1], -146) * 0.35 - 122 * 0.65, fr = clamp((V.s.fid(t, hx) - hx) * 0.008, -0.2, 0.2); at(g, 36 + (hx + 26) * 0.4 - p.hug * 22, fy + 25 + p.shoulders * 0.5 - blow * 6 - p.hug * 18, 0.29 + turn * 0.12 + hit * 0.012 + fr - p.hug * 0.2, 1.02, () => { V.fiddle[P.wood].draw(g); if (p.string > 0.3) { const w = Math.sin(t * 26) * 5; for (const [e, c] of [[3.4, INK], [0, P.white]]) line(g, [[86, -8, 2 + e], [104, -40 + w, 2.4 + e], [90, -58, 2.4 + e], [80, -40 - w, 2.2 + e], [96, -34, 2 + e], [108, -66 + w, 0.8 + e]], c); } });
    // ---- head
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size);
    const vise = p.vise, thin = 1 - 0.44 * vise; if (vise) g.scale(thin, 1 + 0.17 * vise);
    const drop = Math.max(0, p.mouth.open + s.talk * 9 - 13) * 0.75, jaw = (x, y, o) => { const k = smooth(30, 96, y); o[0] = x * (1 - drop * 0.0016 * k); o[1] = y + drop * k; };
    V.face.draw(g, P.skin, INK, jaw); V.face.within(g, () => { V.dark.fill(g, P.shade, jaw); V.darkFe.fill(g, P.shade, jaw); }, jaw); if (P.blush) V.blush.fill(g, P.blush, jaw);
    const gloom = Math.max(p.gloom, lit); if (gloom > 0.02) V.face.within(g, () => at(g, 0, (gloom - 1) * 110, 0, 1, () => V.gloom.fill(g, INK)), jaw);
    V.lines.fill(g, INK, jaw);
    const steady = lit > 0 || lean > 0.1 || 'hurt dying attack windup'.includes(s.mood) || p.gnaw > 0.1, turned = 'idle think smug'.includes(s.mood) && s.moodT < 0.17 ? Math.sin(s.moodT / 0.17 * Math.PI) : 0, slow = p.cross > 0.5 ? smooth(0.85, 1, s.moodT) * (1 - smooth(1.05, 1.2, s.moodT)) : 0, shut = steady ? 0 : Math.max(p.cross > 0.1 ? slow : F.blink(t, 4.7, 1.3), V.flick(t, s.look), turned, blow > 0.5 ? 1 : 0), glow = lit > 0.3 ? (s.glow || PAPER) : null;
    for (const [i, x, side] of [[0, -28, 1], [1, 28, -1]]) peep(g, x, 3, 24, { lid: Math.max(p.lid[i] * (1 - lean * 0.85) * (1 - lit * 0.6), shut), low: p.low[i] * (1 - lean), ang: p.ang, iris: p.iris * (1 - lean * 0.35) * (1 - lit * 0.6), look: lit ? { x: 0, y: 0 } : { x: lerp(look.x, side * 0.98, p.cross), y: lerp(look.y, 0.44, p.cross) }, wince: p.wince * (1 - lit), glow }, side, P);
    V.nose.fill(g, INK); V.nostril.fill(g, INK);
    const m = { ...p.mouth }; m.open += s.talk * 15 * Math.abs(Math.sin(t * 12)) + lit * 6; if (lean) { m.w = lerp(m.w, 48, lean * lean); m.l = lerp(m.l, -18, lean); m.r = lerp(m.r, -24, lean); m.open = lerp(m.open, 17, lean); m.grit = lean; m.skew *= 1 - lean; }
    g.save(); g.translate(0, 58 + drop * 0.1); keys(g, m, { c: { ink: INK, teeth: P.white, tongue: P.tongue }, tongue: p.tongue, play: lean > 0.8 ? (b.n * 3) % 9 : -1, n: 9, t }); if (m.w < 34) { line(g, [[m.w + 4, m.r - 8, 0.6], [m.w + 8, m.r, 3.6], [m.w + 4, m.r + 8, 0.6]], P.shade === INK ? P.skin : INK); line(g, [[-m.w - 3, m.l - 8, 0.6], [-m.w - 7, m.l, 3.2], [-m.w - 3, m.l + 8, 0.6]], INK); line(g, [[-8, m.top + m.open + 10, 0.5], [0, m.top + m.open + 12, 2.8], [9, m.top + m.open + 9, 0.5]], INK); } g.restore();
    if (p.tear > 0.1) for (const i of [0, 1]) { const u = (t * 0.6 + i * 0.5) % 1; F.drop(g, -40 - u * 4, 22 + u * 60, 5.8 * p.tear * Math.min(1, u * 4), Math.PI / 2, P.white, INK); }
    if (p.gnaw > 0.1) {                                                 // like corn
      const c = Math.abs(Math.sin(t * 24)), y = 73; at(g, 84, y, -Math.PI / 2 + 0.05, 0.92 * p.gnaw, () => breadstick(g, 0.72, crust(P), 0, -Math.PI / 2)); for (const x of [-8, 8]) { g.fillStyle = INK; g.fillRect(x - 9, 50 + 7 * c, 18, 19); g.fillStyle = P.white; g.fillRect(x - 6.4, 50 + 7 * c, 12.8, 16.4); }
      for (let i = 0; i < 8; i++) { const u = (t * 2.2 + i * 0.13) % 1, d = i % 2 ? 1 : -1, r = 5 * (1 - u), X = d * (16 + 46 * u * (1 + 0.4 * F.hash(i * 3))), Y = 74 - 30 * u + 80 * u * u + F.hash(i * 7) * 8; dot(g, X, Y, r + 2, r + 2, INK); dot(g, X, Y, r, r * 0.86, P.stick); }
    }
    if (flat) { V.lock.black(g, INK, jaw); V.fringe.black(g, INK, mane); } else { V.lock.draw(g, P.hair, INK, jaw); V.fringe.draw(g, P.hair, INK, mane); V.fringeSh.fill(g, INK, mane); } V.fringeHi.fill(g, P.shine, mane); V.curl.fill(g, INK, mane); V.shine.fill(g, P.shine, mane);
    // brows, over the fringe, so that nobody can miss what they think
    for (const [i, x, side] of [[0, -28, 1], [1, 29, -1]]) { const [u, a] = p.brow[i], y = -30 - u * 0.8 - s.talk * 3, q = (d, h, w) => [x - side * d, y + h + a * (d < 0 ? 1 : -1) * Math.abs(d) * 0.55, w], B = [q(27, 5, 0.8), q(17, -3, 4.4), q(2, -7, 7.8), q(-13, -3, 7), q(-21, 2, 2)]; line(g, B.map((z) => [z[0], z[1], z[2] + 6.4]), P.skin); line(g, B, INK); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-28, 3, 24], [28, 3, 24]], mouth: [0, 58 + m.top, Math.max(21, m.w * 0.95)], chin: [-3, 92 + drop], brow: [0, -58, 46], top: [-4, -122, 60, 50], k: 0.74 });
    if (vise) g.scale(1 / thin, 1 / (1 + 0.17 * vise));
    // ---- headphones. the plug is not in anything
    const cy = jump - p.cans * 34 - Math.abs(Math.sin(t * 30)) * 4 * Math.min(1, p.cans * 2) * calm, ask = p.askew; g.save(); g.translate(0, -30); g.rotate(ask * 0.24); g.translate(ask * 9, 30 - ask * 10);
    const strap = [[-74, -14, 9], [-77, -70, 17], [-34, -130, 20], [14, -141, 21], [59, -113, 19], [81, -58, 16], [77, -14, 9]], band = (dw, dx, dy, c) => line(g, strap.map(([x, y, w]) => [x + dx, y + cy + dy, w + dw]), c); band(5.6, 0, 0, P.trim); band(-1.4, 1, 0.9, INK);
    for (const [x, d] of [[-76, -1], [78, 1]]) at(g, x * (1 - 0.05 * vise), 4 + cy + (d > 0 ? -26 : 7) * ask, d * 0.05 - (d > 0 ? 0.3 : 0.12) * ask, 1 + 0.62 * Math.abs(vise), () => {
      if (vise > 0.3) for (const r of [30, 47]) { const w = r + Math.sin(t * 40 + r) * 2; line(g, [[d * w * 0.8, -28, 1], [d * (w + 8), 0, 7.4], [d * w * 0.8, 28, 1]], INK); line(g, [[d * w * 0.8, -23, 0.5], [d * (w + 7.4), 0, 2.6], [d * w * 0.8, 23, 0.5]], P.white); }
      g.scale(d, 1); g.save(); g.scale(-1, 1); V.pad.draw(g, INK, P.trim); g.restore(); V.can.draw(g, INK, P.trim); V.canIn.draw(g, P.cup, INK); V.canHi.fill(g, P.trim);
    }); g.restore();
    if (p.sweat > 0.1) for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.5 + i * 0.37) % 1, z = i < 1 ? Math.min(1, p.sweat * 2.4) : p.sweat; if (z > 0.2) F.drop(g, d * (86 + u * 60), -50 - 10 * i + u * u * 80 - u * 40, 7 * z * (1 - u * 0.5), d > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, P.white, INK); }
    g.restore();
    { // the cord, with nothing at the end of it
      const a = J(-80 + p.askew * 6, 36 + jump), sw = clamp((V.s.wire(t, a[0]) - a[0]) * 0.016, -0.9, 0.9) + Math.sin(t * 1.3) * 0.05 * p.sway + whip * 0.4, L2 = 70, e = [a[0] + 34 + Math.sin(-sw) * L2, Math.min(-74, a[1] + Math.cos(sw) * L2)], q = [[a[0], a[1] - 4, 1], [a[0] - 20, a[1] + 16, 1], [a[0] - 16 - sw * 22, a[1] + 44, 1], [e[0] + 9, e[1] - 33, 1], [e[0], e[1], 1]];
      for (const [z, c] of [[8.4, P.white], [3.8, INK]]) line(g, q.map((z2) => [z2[0], z2[1], z]), c);
      at(g, e[0], e[1], 0.24 + sw * 0.8, 1.3, () => { for (const [k, c] of [[2.4, INK], [0, P.white]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-2.4 - k, 8); g.lineTo(-2.4 - k, 24 + k * 0.4); g.quadraticCurveTo(-3.6 - k, 27, 0, 31 + k * 1.3); g.quadraticCurveTo(3.6 + k, 27, 2.4 + k, 24 + k * 0.4); g.lineTo(2.4 + k, 8); g.fill(); } g.fillStyle = INK; g.fillRect(-2.6, 14, 5.2, 1.6); g.fillRect(-2.6, 19.4, 5.2, 1.6); form2(g, -5.4, -7, 10.8, 16, P.cup === PAPER ? INK : P.cup, P.cup === PAPER ? P.white : INK); line(g, [[-2.6, -4, 0.6], [-2.8, 2, 1.8], [-2.6, 7, 0.6]], P.white); });
    }
    if (p.over < 0.5) { const h = kidReach(p, b, still * (s.calm ? 0.4 : 1)), letgo = s.mood === 'hurt' || s.mood === 'roar', air = V.air(t, h.len > 0.4 && !letgo ? gripped(h, h.len, h.z) : null, letgo); if (air && letgo) h.len = 0; kidArm(g, t, p, h, P); if (air) airborne(g, t, air, crust(P)); if (v !== null) visitor(g, t, v, h.tip, P); }
    g.restore();
  }
  function form2(g, x, y, w, h, fill, ink) { g.fillStyle = ink; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = fill; g.fillRect(x, y, w, h); }
  function studentHand(g, t, s) {
    const { p, lean, L: nerves } = kidNow(s, t), b = tempo(t);
    const tap = (i) => { const k = (b.p * 4 * Math.max(1, p.drum)) % 4 - i, bar = b.n >> 2; return Math.min(1, p.drum) * (1 - lean) * (s.calm ? 0.4 : 1) * (p.drum > 1.5 || ((b.n * 7 + bar * 3) % 5 + 5) % 5 < 3 ? 1 : 0) * (k > -0.5 && k < 0.7 ? Math.sin((k + 0.5) / 1.2 * Math.PI) : 0); };
    g.save(); if (p.sink) g.translate(-p.sink * 0.5, p.sink * 0.2); bleed(g, t, s, (P) => pianist(g, 98, 2, { ...cotton(P), sleeve: P, drum: tap, lift: s.lift, press: Math.max(s.hurt, nerves > 0.8 ? 0.6 : 0), s: 0.68 }));
    if (p.over >= 0.5) { bleed(g, t, s, (P) => kidArm(g, t, p, kidReach(p, b, 0), P)); for (let i = 0; i < 7; i++) { const u = clamp((s.moodT - 0.33) * 2 - i * 0.02), r = 5 * (1 - u); if (u > 0 && u < 1) dot(g, 18 + F.hash(i * 3) * 90 * u, 40 - 60 * u + 150 * u * u + F.hash(i * 5) * 20, r, r * 0.9, INK); } }
    g.restore();
  }

  /* ================================================================ THE HALL
     looking up from the front row. the boxes are full and nobody in them has blinked since the overture */
  function pipe(g, x, tip, end, w, fill, lit) {                       // an organ pipe: a barrel, a mouth, and a foot like a fang. tip is the sharp end
    const d = tip > end ? 1 : -1, neck = tip - d * w * 1.7, f = form(`${x - w / 2},${end}! ${x + w / 2},${end}! ${x + w / 2},${neck}! ${x + w * 0.05},${tip}! ${x - w * 0.05},${tip}! ${x - w / 2},${neck}!`, { w: [2.6, 6], shade: 0.2, rough: 0.6, step: 7 });
    f.draw(g, fill, C.ink); f.within(g, () => { blot(`${x + w * 0.12},${end}! ${x + w * 0.2},${(end + neck) / 2} ${x + w * 0.1},${tip}! ${x + w},${tip}! ${x + w},${end}!`, { rough: 0.8, step: 8 }).fill(g, C.ink); brush(`${x - w * 0.3},${end},${w * 0.1} ${x - w * 0.28},${(end + neck) / 2},${w * 0.16} ${x - w * 0.3},${neck},1`, { rough: 0.5, step: 8 }).fill(g, lit); });
    const m = neck - d * w * 0.5; blot(`${x - w * 0.34},${m}! ${x},${m - d * w * 0.5} ${x + w * 0.34},${m}! ${x},${m + d * w * 0.12}`, { rough: 0.4 }).fill(g, C.ink);
  }
  function paintHall(g) {
    seed(133000); g.fillStyle = C.deep; g.fillRect(-500, -520, 1000, 1400);
    // three tiers of balcony, seen from underneath
    const tier = (r, w) => { const q = [], n = 40; for (let i = 0; i <= n; i++) { const a = lerp(-2.0, 2.0, i / n); q.push(`${Math.sin(a) * r},${100 - Math.cos(a) * r * 0.98},${w * (0.7 + 0.3 * Math.abs(Math.sin(a)))}`); } brush(q.join(' '), { rough: 1.6, step: 9 }).fill(g, C.ink); };
    tier(520, 74); tier(432, 26); tier(372, 7);
    for (let i = -9; i <= 9; i++) { const a = i * 0.125, x = Math.sin(a) * 522, y = 100 - Math.cos(a) * 512; at(g, x, y, a, 1, () => { form('-20,20! -20,-10 0,-26 20,-10 20,20!', { w: [1.6, 3] }).draw(g, i % 3 ? C.accent : C.hot, C.ink); blot(i % 2 ? '-14,22! -12,6 -7,-2 -3,-9 4,-9 8,-1 12,6 14,22!' : '-15,22! -13,8 -9,2 -10,-7 -4,-11 1,-6 0,2 4,2 4,-5 9,-8 13,-3 12,6 16,22!', { rough: 0.5 }).fill(g, C.ink); for (const d of [-3.4, 3.4]) { dot(g, d - 1, i % 2 ? 0 : 6, 2.8, 3, C.pale); dot(g, d - 1, i % 2 ? 0.8 : 6.8, 1.1, 1.2, C.ink); } }); }
    for (let i = -13; i <= 13; i++) { const a = i * 0.1 + 0.05; dot(g, Math.sin(a) * 432, 100 - Math.cos(a) * 424, 4, 4, C.accent); }
    // the organ, keeping its mouth shut for now
    for (const d of [-1, 1]) { [[268, -170, 30], [304, -214, 34], [344, -250, 38], [388, -214, 34], [426, -176, 30]].forEach(([x, y, w]) => pipe(g, x * d, 60, y, w, C.deep, C.accent)); blot(`${246 * d},-60! ${450 * d},-66! ${450 * d},-40! ${246 * d},-36!`, { rough: 1.2 }).fill(g, C.ink); brush(`${248 * d},-58,2 ${340 * d},-62,3 ${448 * d},-64,2`, { rough: 0.6 }).fill(g, C.accent); }
    g.fillStyle = C.ink; g.fillRect(-500, 2, 1000, 900); brush('-480,4,3 -200,2,5 200,3,5 480,4,3', { rough: 1 }).fill(g, C.accent);
  }
  /* phase two: it turns out the hall was a mouth */
  function paintThroat(g) {
    seed(133400); g.fillStyle = C.hot; g.fillRect(-500, -520, 1000, 1400);
    g.save(); g.translate(0, -190); for (const [r0, r1, n, c, sd] of [[330, 420, 23, C.ink, 5], [286, 330, 19, C.hot, 6], [220, 268, 17, C.ink, 7], [176, 214, 15, C.hot, 8]]) blot(F.star(n, r0, r1, sd, 1.25, 0.82), { rough: 2.4 }).fill(g, c); g.restore();
    g.fillStyle = C.ink; g.fillRect(-500, 2, 1000, 900);
  }
  const TEETH = Array.from({ length: 19 }, (_, i) => (i - 9) * 46);
  function paintUpper(g) {
    seed(133500); TEETH.forEach((x, i) => { const u = Math.abs(x) / 414; pipe(g, x + 6, -376 + 196 * Math.pow(u, 1.2) + (i % 2 ? 0 : -20), -660, 42 - (i % 3) * 3, i % 4 === 1 ? C.accent : C.pale, i % 4 === 1 ? C.pale : C.accent); });
    blot('-520,-680! 520,-680! 520,-286! 470,-268 430,-300! 380,-300 330,-342! 290,-344 240,-378! 190,-378 140,-420! 90,-412 40,-446! -10,-434 -60,-444! -110,-408 -160,-416! -210,-370 -260,-372! -310,-322 -350,-328! -400,-280 -450,-300! -490,-262 -520,-284!', { rough: 2, step: 8 }).fill(g, C.deep);
  }
  function paintLower(g) {
    seed(133700); TEETH.forEach((x, i) => { const u = Math.abs(x) / 414; pipe(g, x - 8, 2 - 146 * Math.pow(u, 1.4) + (i % 2 ? 0 : 16), 260, 44 - (i % 3) * 3, i % 4 === 2 ? C.accent : C.pale, i % 4 === 2 ? C.pale : C.accent); });
    blot('-520,-46! -470,-66 -430,-40! -380,-52 -340,-24! -290,-34 -250,0! 250,0! 290,-32 340,-22! 390,-52 430,-38! 480,-66 520,-44! 520,260! -520,260!', { rough: 2, step: 8 }).fill(g, C.deep); g.fillStyle = C.ink; g.fillRect(-500, 24, 1000, 900);
  }
  function buildHall() {
    seed(133900); W = { sprites: [], since: since() };
    W.shell = F.sprite((g) => { const f = form('-34,22! -36,0 -22,-24 0,-32 22,-24 36,0 34,22!', { w: [2.4, 6], seed: 133910 }); f.draw(g, C.accent, C.ink); f.within(g, () => { for (const x of [-24, -12, 0, 12, 24]) brush(`0,30,2 ${x * 0.8},0,2.6 ${x * 1.3},-34,3`, { rough: 0.3, seed: 133920 + x }).fill(g, C.ink); blot('16,-40! 50,-40! 50,30! 22,30! 26,0', { seed: 133930 }).fill(g, C.ink); }); }, [-44, -40, 44, 26]); W.sprites.push(W.shell);
    W.sign = [0, 1].map((on) => { const q = F.sprite((g) => { form('-74,-24! 74,-24! 74,24! -74,24!', { w: [3, 7], seed: 133940 }).draw(g, on ? C.accent : C.ink, C.ink); brush('-66,-17,2 0,-18,2.4 66,-17,2 66,17,2.4 0,18,2 -66,17,2.4 -66,-17,2', { rough: 0.4, seed: 133941 }).fill(g, on ? C.ink : C.accent); g.fillStyle = on ? C.ink : C.accent; g.textAlign = 'center'; g.font = '23px Display'; g.fillText('APPLAUSE', 0, 8); }, [-84, -34, 84, 34], { still: true }); W.sprites.push(q); return q; });
    L.hall = Stage.layer(paintHall, 0.6); L.throat = Stage.layer(paintThroat, 0.6); L.upper = Stage.layer(paintUpper, 0); L.lower = Stage.layer(paintLower, 0);
  }
  const later = ['throat', 'upper', 'lower'];
  /* seconds since he lost his temper, 0 before. It always takes the same time, however the number that tells us so gets there, and a scene that is opened
     in the middle of round two has always been in it. shut: the hall closes its mouth, held: nobody can see what is being changed, open: and there it is */
  const RAGE = { shut: 0.13, held: 0.28, open: 0.72, swap: 0.2 };
  function since() { let at = null, last = null; return (t, e) => { if (e <= 0.01) at = null; else if (at === null) at = last !== null && t > last && t - last < 0.3 ? last : t - 99; else if (t < at) at = t - 99; last = t; return at === null ? 0 : t - at; }; }
  /* the jaws meet over the whole picture, and when they part you are inside. which: 0 lower, 1 upper */
  function fangs(g, which, T, s, b) {
    if (T <= 0 || L.upper.dirty || L.lower.dirty) return; const bite = (s.calm ? 0.3 : 1) * (T > RAGE.open ? b.hit * 7 : T > RAGE.shut && T < RAGE.held ? Math.sin((T - RAGE.shut) * 60) * 7 * Math.exp(-(T - RAGE.shut) * 12) : 0), shut = Math.pow(clamp(T / RAGE.shut), 2), open = outBack(clamp((T - RAGE.held) / (RAGE.open - RAGE.held)));
    const low = (T < RAGE.held ? lerp(-260, 212, shut) : lerp(212, 0, open)) + bite; if (which && low > 0) { g.fillStyle = C.deep; g.fillRect(-500, Stage.view.t - 60, 1000, low + 63); }
    g.save(); if (which) L.upper.draw(g, 0, low * Stage.view.s); else L.lower.draw(g, 0, ((T < RAGE.held ? lerp(260, -202, shut) : lerp(-202, 0, open)) - bite) * Stage.view.s); g.restore();
  }
  function world(g, t, s) {
    color = true; const T = W.since(t, s.enraged), b = tempo(t);
    if (T > 0 || s.hp < 0.7) { const q = later.find((n) => L[n].dirty); if (q) { L[q].paint(); if (T > 0) later.forEach((n) => { if (L[n].dirty) L[n].paint(); }); } }        // one picture a frame, well before they are needed
    if (T < RAGE.swap) lay(g, L.hall); else lay(g, L.throat);
    if (T < RAGE.swap) for (let i = 0; i < 4; i++) {                  // the score, leaving
      const a = t * (0.16 + 0.035 * i) + i * 1.62, x = Math.cos(a) * (262 + 26 * i), y = -232 + Math.sin(a * 2 + i) * 62, f = 0.35 + 0.75 * (s.calm ? 0.5 : i % 2 ? b.hit : 1 - b.hit);
      at(g, x, y, Math.sin(a * 2) * 0.35, 1.12 + 0.1 * (i % 3), () => { for (const d of [-1, 1]) { const px = (u, v) => [d * u * 34, -u * f * 24 + v * 30 - Math.abs(u) * 4]; for (const [z, c] of [[3.4, C.ink], [0, C.pale]]) { g.beginPath(); for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const q = px(u, v); g.lineTo(q[0] + (u ? d * z : 0), q[1] + (v ? z * 1.3 : -z * 0.7)); } g.closePath(); g.fillStyle = c; g.fill(); } for (const v of [0.24, 0.5, 0.76]) { const A = px(0.12, v), B = px(0.52, v), D = px(0.9, v); line(g, [[A[0], A[1], 0.8], [B[0], B[1], 2.4], [D[0], D[1], 0.8]], C.ink); } for (const [u, v] of [[0.34, 0.56], [0.7, 0.34]]) { const q = px(u, v); dot(g, q[0], q[1], 3.8, 3, C.ink, -0.4); g.fillRect(q[0] + 2, q[1] - 13, 1.8, 13); } } });
    }
    if (T < RAGE.swap) {
      line(g, [[262, -400, 3], [260, -328, 3]], C.ink); line(g, [[342, -400, 3], [344, -328, 3]], C.ink); const lit = s.mood === 'smug' || s.mood === 'roar' || s.mood === 'dying' ? b.hit > 0.2 || b.n % 2 === 0 : b.n % 16 === 3; at(g, 302, -312, Math.sin(t * 0.9) * 0.03, 0.78, () => W.sign[lit ? 1 : 0].draw(g));
    }
  }

  /* ================================================================ THE MAESTRO, from the front row
     head space: 0,0 is the middle of his mouth, at scene 2,-204. there are no eyes. there have been complaints.
       mouth  w l r top open skew, key length of the upper teeth, low, grit 0..1        rise  turns the comet of hair upward, wild blows it about
       glove  wrist x y turn, size; hand see glove(); sleeve the elbow                 baton length, aim its angle, limp 0..1, in 1 it is stuck in his hair instead
       conduct 0..1 how much of the four-beat pattern the arm is beating               wing  how far the tails are spread
       over   the glove comes out over the page      ears 0..1 how unhappy the earplugs are, pop they are out      sink he leaves, bow first
       peep   0..1 the fringe is up. there were eyes after all, and lids over them; cross 0..1 they meet at his nose      iris their size
       hook   0..1 the management has a stick with a bend in it      yank it pulls      stand 0..1 he hides behind his notes, page 0|1 which ones
       and for his hair in round two: sing 0..1 on its own beats, gape at the top of its voice, grin all teeth, fear it ducks,
       flung thrown outward (below 0: a deep breath in), limp there is nobody left to hold it up */
  const PINCH = { f: [[-0.34, -0.12, 0.92], [-0.2, -0.16, 0.92], [-0.12, -0.24, 0.96], [-0.02, -0.34, 1.05]], t: [-0.05, -0.06, 1.12] }, BURST = { f: [[-0.62, 0.12, 1], [-0.2, 0.06, 1], [0.24, 0, 1], [0.72, 0.04, 1.05]], t: [-1.15, 0.2, 1] };
  const SHH = { f: [[-0.02, 0.01, 1.02], [0.34, 1.5, 0.66], [0.4, 1.5, 0.66], [0.46, 1.5, 0.7]], t: [0.5, 0.9, 0.9] }, CLAMP = { f: [[-0.5, -0.4, 0.96], [-0.3, -0.42, 1], [-0.06, -0.42, 1], [0.24, -0.34, 1]], t: [-0.75, -0.3, 1] }, CLENCH = { f: [[-0.3, -1.25, 0.66], [-0.06, -1.3, 0.66], [0.14, -1.3, 0.66], [0.36, -1.25, 0.7]], t: [0.15, 0.75, 0.85] };
  const SLAP = { f: [[-0.44, 0.02, 1.04], [-0.12, 0, 1.06], [0.18, 0, 1.04], [0.54, 0, 1.08]], t: [-1.2, 0.1, 1] }, HOOKED = { f: [[-0.5, -0.9, 0.92], [-0.26, -1, 0.94], [-0.02, -1, 0.94], [0.24, -0.95, 0.96]], t: [-1.3, 0.5, 0.95] }, HEART = { f: [[-0.2, -0.1, 1], [-0.02, -0.12, 1.02], [0.16, -0.12, 1], [0.4, -0.1, 1]], t: [-0.9, 0.3, 1] };
  /* the big one, in seconds. three taps, one long breath in, and down. the sound effect is cut to the same table */
  const TUTTI = { dur: 1.62, taps: [0, 0.13, 0.26], swell: 0.42, slam: 1.24 };
  const MAN = {
    idle: {
      x: 0, y: 0, turn: 0.03, size: 1, mouth: { w: 46, l: -8, r: -17, top: 2, open: 28, key: 17, low: 0, grit: 0, skew: 0.1 }, tongue: 0.6, rise: 0, wild: 0.15, wing: 0, ears: 0, pop: 0,
      glove: [212, -90, -0.02], size2: 1.16, hand: HOLD, sleeve: [286, 34], baton: 1, aim: -0.12, limp: 0, in: 0, conduct: 1, over: 0, sink: 0, own: 1, drum: 1, sweat: 0, peep: 0, lids: 0.2, iris: 0.62, cross: 0, hook: 0, yank: 0, stand: 0, page: 0,
      sing: 1, gape: 0, grin: 0, fear: 0, flung: 0, droop: 0,
    },
    /* perfetto. fingers to the lips, a kiss, and off it goes */
    smug: (mt, t) => { const u = (mt * 0.7) % 1, kiss = smooth(0.34, 0.44, u) * (1 - smooth(0.47, 0.5, u)), k = outBack(clamp((u - 0.48) / 0.13)) * (1 - smooth(0.88, 1, u)), out = Math.min(1, k); return { x: 6 * kiss - 4 * k, y: -8 + 6 * kiss - 5 * k, turn: -0.12 + 0.09 * kiss - 0.03 * k, mouth: { w: 40 - 13 * (1 - out) - 6 * kiss, l: lerp(-4, -11, out), r: lerp(-7, -15, out), top: 4 - 2 * kiss, open: lerp(9 - 5 * kiss, 27, out), key: 13, low: 0, grit: out, skew: 0.2 }, tongue: 0, rise: 0.1 + 0.12 * k, wing: 0.1 + 0.14 * k, glove: [lerp(162 - 14 * kiss, 190, k), lerp(-14 - 10 * kiss, -98, k), lerp(-0.64, -0.02, k)], hand: F.mix(PINCH, BURST, out), sleeve: [270, 10], baton: 0.8, aim: -0.7, in: 1, conduct: 0, own: 0.4, drum: 0, sing: 0, grin: 1 }; },
    /* it was a breadstick all along */
    think: (mt, t) => { const c = Math.sin(t * 9), slow = Math.sin(t * 2.6); return { x: 2 * slow, y: 2 + 1.5 * c, turn: 0.1 + 0.02 * slow, mouth: { w: 27 + c * 2, l: 2, r: -1 + c * 3, top: 4 + c * 2, open: 8 + c * 5, key: 6, low: 0, grit: 0.3, skew: 0.3 + c * 0.3 }, tongue: 0, rise: -0.06, glove: [170 + slow * 3, -78 + c, -0.42 + slow * 0.03], sleeve: [270, 40], baton: 0.46, aim: -1.02 + 0.03 * c, conduct: 0, own: 0.5, wing: -0.05, sing: 0.22 }; },
    rattled: (mt, t) => { const j = Math.exp(-mt * 5), q = Math.sin(t * 36); return { x: q * (1.6 + 3 * j) - 8 * j, y: -14 - 14 * j, turn: 0.1 + 0.08 * j, mouth: { w: 46 + 2 * q, l: 16, r: 12, top: 4, open: 26 + 14 * j + Math.sin(t * 31) * 3, key: 12, low: 10, grit: 1, skew: -0.2 + 0.1 * q }, tongue: 0, rise: 0.45 + 0.4 * j, wild: 1, wing: 0.22 + 0.3 * j, ears: 1, glove: [214 + q * 2, -126 - 12 * j, -0.34], hand: CLAMP, sleeve: [288, -6], baton: 0, conduct: 0, own: 0, drum: 0, sweat: 1, sing: 0, gape: 0.3 + 0.4 * j, fear: 0.35 }; },
    /* the high note. it was not in the score, and it is not coming from him so much as through him */
    hurt: (mt, t, s) => { const f = manHit(mt, s), hold = 0.38 + 0.26 * f, z = 1 - smooth(hold, hold + 0.1, mt), v = Stage.calm ? 0 : Math.sin(t * 52) * 3, late1 = Math.max(0, mt - hold), wob = Math.cos(late1 * 19) * Math.exp(-late1 * 6); return {
      x: -8 + v * 0.5 * z, y: lerp(4 + 9 * wob, -20, z), turn: -0.07 - 0.05 * f * z + 0.05 * wob * (1 - z), size: 1.06, mouth: z > 0.4 ? { w: 33 + 4 * f - v * 0.4, l: 4, r: 2, top: -10, open: 82 + 66 * f * Math.min(1, 0.7 + mt * 3) + v, key: 17, low: 12, grit: 0, skew: 0 } : { w: 27 + 3 * wob, l: 13, r: 6, top: 3, open: 15 + 4 * wob, key: 9, low: 0, grit: 1, skew: 0.5 }, tongue: z > 0.4 ? 1.2 : 0, rise: lerp(-0.3 + 0.3 * wob, 0.8 + 0.4 * f, z), wild: 1, wing: 0.3 + 0.5 * f * z + 0.1 * wob, ears: 1,
      glove: [214 + v * 0.6 * z, lerp(-110, -156, z), 0.34 - 0.2 * (1 - z)], hand: BURST, sleeve: [300, -20], baton: 0, conduct: 0, own: 0, drum: 0, sing: 0, gape: z * (0.7 + 0.3 * f), flung: z * (0.5 + 0.5 * f), fear: 0.4 * (1 - z) }; },
    /* he can hear it. now he would like to see it */
    dread: (mt, t) => { const k = smooth(0, 0.9, mt), q = Math.sin(t * 33); return { x: -12 - 4 * k, y: 14 + 8 * k, turn: -0.03 - 0.03 * k, size: 1.12, mouth: { w: 25, l: 13, r: 11, top: 2, open: 13 + q * 2, key: 8, low: 0, grit: 1, skew: 0 }, tongue: 0, rise: 0.06 - 0.1 * k, wild: 0.3, wing: 0.1 - 0.2 * k, ears: 0.5, peep: 1, lids: 0.04, iris: 0.36 - 0.08 * k, glove: [218 + Math.sin(t * 35) * 1.4, -128, -0.1], size2: 1, hand: HOLD, sleeve: [290, 20], baton: 1.02, aim: -1.03, conduct: 0, own: 0, drum: 0, sweat: 1, sing: 0, fear: 1 }; },
    /* everyone in the hall breathes in */
    windup: (mt, t) => { const k = smooth(0, 1.1, mt), j = Stage.calm ? 0 : smooth(0.1, 0.9, mt); return { x: Math.sin(t * 45) * 1.8 * j, y: 4 + 8 * k, turn: 0.04 - 0.03 * k, size: 1.02 + 0.08 * k, mouth: { w: 48 + 6 * k, l: -11 - 4 * k, r: -15 - 5 * k, top: 4, open: 30 + 5 * k, key: 18, low: 0, grit: 1, skew: 0 }, tongue: 0, rise: 0.3 + 0.4 * k, wild: 0.4 + 0.4 * k, wing: 0.16 + 0.4 * k, glove: [204 - 6 * k + Math.sin(t * 43) * 2.6 * j, -150 - 34 * k + Math.sin(t * 39) * 2.6 * j, 0.04 + 0.08 * k], hand: CLENCH, sleeve: [290, -20], baton: 1.1, aim: -0.38 + Math.sin(t * 41) * 0.025 * j, conduct: 0, own: 0, drum: 0, sing: 0, gape: 0.25 + 0.5 * k, flung: -0.7 * k }; },
    attack: (mt, t) => {
      const tap = TUTTI.taps.reduce((m, q) => Math.max(m, mt >= q - 0.02 && mt < q + 0.1 ? 1 - Math.abs((mt - q - 0.02) / 0.08) : 0), 0), up = smooth(TUTTI.swell, 1.12, mt), down = clamp((mt - 1.17) / 0.06), late1 = smooth(1.42, 1.62, mt), quake = mt > 1.24 && !Stage.calm ? Math.sin(mt * 90) * Math.exp(-(mt - 1.24) * 12) : 0;
      return {
        x: quake * 5, y: track(mt, [[0, 6], [0.4, 2], [1.14, -30], [1.24, 34, true], [1.42, 30], [1.6, 0]]) - 3 * tap, size: track(mt, [[0.4, 1.04], [1.14, 0.98], [1.24, 1.18, true], [1.42, 1.15], [1.6, 1]]), turn: track(mt, [[0.4, 0.04], [1.14, 0.16], [1.24, -0.09, true], [1.42, -0.07], [1.6, 0.02]]) + 0.03 * tap,
        mouth: { w: lerp(46, 58, up), l: -10, r: -14, top: lerp(2, -8, up), open: track(mt, [[0, 16], [0.4, 18], [1.14, 58], [1.24, 84, true], [1.42, 78], [1.6, 34]]) - 4 * tap, key: 18, low: lerp(0, 10, up), grit: 0.8 * (1 - smooth(0.42, 0.56, mt)), skew: 0 }, tongue: up, rise: lerp(0.5, 0.95, up) - down * 0.5 - late1 * 0.4, wild: lerp(0.3, 1, up), wing: lerp(0.2, 0.8, up) - down * 0.95 + late1 * 0.2,
        glove: mt < 0.4 ? [182, -34 + 18 * tap, -0.66 - 0.2 * tap] : track(mt, [[0.4, [182, -34, -0.66]], [0.55, [176, -26, -0.72]], [1.0, [216, -214, 0.5]], [1.14, [222, -232, 0.62]], [1.24, [150, -28, -2.42], true], [1.42, [152, -32, -2.4]], [1.62, [212, -90, -0.02]]]), size2: track(mt, [[0.4, 1.16], [1.14, 1.32], [1.24, 1.64, true], [1.42, 1.6], [1.62, 1.16]]), hand: mt < 0.5 ? HOLD : F.mix(HOLD, SLAP, smooth(0.5, 1.1, mt) * (1 - late1)), sleeve: track(mt, [[0.4, [270, 20]], [1.14, [310, -90]], [1.24, [330, -200], true], [1.42, [330, -196]], [1.62, [284, 30]]]),
        baton: mt < 0.6 ? 1 : 0, aim: mt < 0.4 ? -1.35 - 0.24 * tap : track(mt, [[0.4, -1.35], [0.5, -1.52], [0.6, -0.5]]), in: 0, conduct: 0, own: 0, drum: 0, over: mt > 1.18 && mt < 1.56 ? 1 : 0, sing: 0, gape: mt < 0.42 ? 0.1 * tap : Math.max(0.2 * smooth(0.42, 0.56, mt), up * 0.75 + down * 0.35 - late1 * 0.8), grin: 0.7 * (1 - smooth(0.42, 0.56, mt)), flung: -0.9 * up * (1 - down) + 1.25 * down * (1 - late1),
      };
    },
    /* the whole hall is meant to hear this, and the one next door */
    roar: (mt, t) => { const q = Math.sin(t * 22), v = Stage.calm ? 0 : 1, k = outBack(clamp(mt / 0.3)); return { x: Math.sin(t * 47) * 2.6 * v, y: -4 - 6 * k + Math.sin(t * 41) * 2 * v, turn: Math.sin(t * 3) * 0.06, size: 1.02 + 0.1 * k, mouth: { w: 58, l: -8, r: -10, top: -26, open: 70 + 18 * k + q * 5, key: 21, low: 12, grit: 0, skew: 0 }, tongue: 1.1, rise: 0.9, wild: 1, wing: 0.72 + 0.05 * q, glove: [204 + Math.sin(t * 33) * 2 * v, -166, 0.08 + 0.03 * q], hand: BURST, sleeve: [290, -20], baton: 0, conduct: 0, own: 0, drum: 0, sing: 0, gape: 0.92 + 0.08 * q, flung: 0.5 + 0.12 * q }; },
    /* a bow. it goes on a little long, and somebody in the wings has a hook for that. the hair holds the last note until there is nobody left to hold it for */
    dying: (mt, t) => {
      const k = track(mt, [[0.12, 0], [0.34, 1], [0.52, 1], [0.66, 0]]), h = clamp((mt - 0.5) / 0.16), tug = (u) => (u > 0 ? Math.exp(-u * 7) * Math.sin(Math.min(1, u * 14) * Math.PI * 0.5) : 0), pull = tug(mt - 0.86) * 34 + tug(mt - 1.2) * 58 + (mt > 1.38 ? tug((t * 1.25) % 1) * 22 : 0), z = smooth(1.5, 2.5, mt), shock = smooth(0.66, 0.72, mt);
      return { x: 4 + pull, y: 40 * k - 6 * shock, turn: 0.06 + 0.42 * k + pull * 0.005, size: 1 + 0.08 * k, mouth: shock > 0.5 ? { w: 24 + pull * 0.3, l: 9, r: 8 - pull * 0.2, top: 2, open: 17 + pull * 0.7, key: 8, low: 6, grit: pull > 6 ? 1 : 0, skew: pull * 0.012 } : { w: 44, l: -8, r: -12, top: 3, open: 15, key: 12, low: 0, grit: 1, skew: 0.1 }, tongue: 0, rise: -0.5 * k + pull * 0.012, wild: 0.3 + 0.6 * shock, wing: 0.4 - 0.7 * k + pull * 0.01, ears: shock, hook: h, yank: z * z * 620 + pull,
        glove: [lerp(212, 236, k) + pull * 0.4, lerp(-104, -30, k) - 60 * shock + 4 * Math.sin(t * 9) * shock, lerp(0.1, 0.16, k)], hand: shock > 0.5 ? BURST : HOLD, sleeve: [286, 20], baton: 0, conduct: 0, own: 0, drum: 0, sink: 90 * smooth(1.9, 3, mt), sing: 0, gape: 0.55 * (1 - 0.6 * smooth(0.5, 1.4, mt)), droop: smooth(0.4, 1.3, mt) };
    },
    /* a line. through the first chair of everything. it has blown his hair up, and it turns out the rumours about his eyes are true */
    crossed: (mt, t) => { const j = track(mt, [[0, -0.7], [0.07, 1.3, true], [0.15, 0.6], [0.3, 0.74]]), done = smooth(0.09, 0.15, mt); return { x: 22 * j, y: 15 * j, turn: 0.15 * j, size: 1.1, mouth: mt < 0.12 ? { w: 34, l: 6, r: 0, top: -6, open: 40, key: 12, low: 8, grit: 0, skew: 0.8 } : { w: 13, l: 5, r: 4, top: 0, open: 1.6, key: 0, low: 0, grit: 0, skew: 0.2 }, tongue: 0, rise: 0.35 * (1 - done) - 0.06, wild: 0.6 * (1 - done), wing: 0.3 - 0.3 * done, ears: 0, pop: outBack(clamp((mt - 0.04) / 0.16)), peep: outBack(clamp((mt - 0.02) / 0.1)), lids: 0.16, iris: 0.6, cross: done, glove: [186 + 4 * j, -44 + 4 * j, -0.52], size2: 1.12, hand: HEART, sleeve: [276, 26], baton: 0, conduct: 0, own: 0, drum: 0, sing: 0 }; },
  };
  const MAN_ACT = {
    pace: { idle: 0.62, smug: 0.5, think: 0.5, rattled: 0.18, hurt: 0.06, dread: 0.15, windup: 0.52, attack: 0.08, roar: 0.2, dying: 0.15, crossed: 0.05 }, jolt: ['rattled', 'hurt', 'dread', 'attack', 'dying', 'crossed'], bow: { glove: 0.18, sleeve: 0.1 },
    parts: { mouth: [0.04, 0.46, 0, 0.8], tongue: [0, 0.4, 0, 0], x: [0.1, 0.74, 0.16, 0.9], y: [0.08, 0.72, 0.2, 1.1], turn: [0.1, 0.8, 0.2, 1.2], size: [0.1, 0.8, 0.2, 1], glove: [0.12, 0.86, 0.12, 1.1], size2: [0.12, 0.86, 0.1, 1], sleeve: [0.06, 0.88, 0.1, 0.8], hand: [0.18, 0.7, 0, 0.6], aim: [0.22, 0.78, 0.12, 1.6], baton: [0.16, 0.3, 0, 0], rise: [0.18, 0.9, 0.1, 1.2], wild: [0.1, 0.8, 0, 0], wing: [0.24, 0.96, 0.14, 1.4], peep: [0, 0.3, 0, 0.8], over: [0, 0.01, 0, 0], in: [0, 0.01, 0, 0], drum: [0, 0.2, 0, 0], conduct: [0.3, 0.7, 0, 0], sweat: [0.1, 0.3, 0, 0], page: [0.3, 0.4, 0, 0], sing: [0.1, 0.5, 0, 0], hook: [0, 0.01, 0, 0], yank: [0, 0.01, 0, 0], sink: [0, 0.01, 0, 0] },
  };
  /* L: how much is loaded on the page. 0.3 one eye comes out from under the hair, 0.6 the grin has stopped meaning anything, 1 he is behind his notes, and they
     have changed */
  function manNerves(p, L, t) {
    const see = smooth(0.1, 0.3, L), stiff = smooth(0.38, 0.62, L), cling = smooth(0.74, 0.98, L), look = (e, l) => { const u = t % e; return smooth(0, 0.1, u) * (1 - smooth(l, l + 0.14, u)); }, peek = Math.max(cling, see * look(2.8, 0.9) * 0.55, stiff * look(1.4, 0.7) * 0.6), q = Math.sin(t * 43) * (Stage.calm ? 0 : 1), j = stiff * 0.6 + cling * 1.6, mx = F.mix, O = {};
    O.mouth = mx(mx(p.mouth, { w: 47 + q * stiff, l: -3, r: -8, top: 3, open: 21, key: 14, low: 0, grit: 1, skew: 0.08 * q }, stiff), { w: 40 + q, l: 11, r: 8, top: 1, open: 19, key: 11, low: 0, grit: 1, skew: 0.1 * q }, cling); O.tongue = p.tongue * (1 - stiff);
    O.x = p.x + 30 * cling + q * j; O.y = p.y - 5 * stiff + 18 * cling; O.turn = p.turn - 0.02 * peek + 0.19 * cling; O.peep = Math.max(p.peep, peek); O.lids = lerp(lerp(0.34, 0.2, stiff), 0.02, cling); O.iris = lerp(0.6, 0.34, cling); O.sweat = Math.max(p.sweat, stiff * 0.3 + cling * 0.7); O.rise = p.rise - 0.1 * stiff - 0.2 * cling; O.wild = lerp(p.wild, 0.3, stiff); O.wing = p.wing - 0.12 * stiff - 0.2 * cling; O.ears = Math.max(p.ears, 0.4 * stiff);
    O.conduct = p.conduct * (1 - 0.6 * stiff) * (1 - cling); O.own = p.own * (1 - 0.6 * stiff); O.stand = cling; O.page = smooth(0.8, 0.9, L); O.glove = mx(p.glove, [192 + q * 1.4, -52 + q, -0.98], cling); O.sleeve = mx(p.sleeve, [296, 30], cling); O.size2 = lerp(p.size2, 1.06, cling); O.hand = mx(p.hand, HOOKED, cling); O.baton = p.baton * (1 - smooth(0.05, 0.4, cling)); O.in = cling > 0.5 ? 0 : p.in; O.drum = lerp(p.drum, 1.6, stiff) * (1 - cling);
    O.sing = p.sing * (1 - stiff); O.grin = Math.max(p.grin * (1 - cling), stiff * (1 - cling)); O.fear = Math.max(p.fear, cling);
    return Object.assign({}, p, O);
  }
  /* where the beats land: down, in, out, up. `in` stops well short of his mouth: the grin is the picture, and nothing may cross it */
  const PATTERN = [[6, 46], [-9, 22], [30, 4], [8, -50]];
  /* and how much is meant by it: eight bars, no two alike */
  const FORCE = [0.8, 1, 0.62, 1.2, 0.86, 1.06, 0.5, 1.32];

  function buildMaestro() {
    seed(135000); G = { act: actor(MAN, MAN_ACT), look: F.gaze(300), air: thrown(), sprites: [], s: { nerve: late(1.5, 1), lean: late(1.8, 1), hx: late(1.3, 0.9), swing: late(1.7, 0.28), sway: late(2, 0.3), fall: late(2.2, 0.32), rise: late(3.2, 0.4), wing: late(1.8, 0.34) } }; buildGloves(); seed(135100);
    const mir = (q) => q.replace(/(^|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');
    G.span = form('-232,-150 -196,-184 -146,-172 -96,-148 -52,-122 -26,-94 -30,-72! -46,-62 -62,-72! -78,-62 -92,-72! -106,-52 -120,-60! -136,-40 -152,-52! -176,-78 -226,-104', { w: [3, 7], shade: 1, rough: 0.6 });
    G.spanSh = blot('-26,-84! -46,-76 -62,-72! -78,-72 -92,-72! -104,-64 -120,-60! -136,-56 -152,-52! -176,-86 -236,-118! -236,-60! 0,-30!', { rough: 0.8 }); G.spanLn = all(['-52,-96,.8 -92,-124,5.4 -140,-146,1', '-80,-86,.8 -116,-112,5.8 -160,-138,1', '-108,-74,.8 -138,-98,5.4 -178,-126,1'], brush, { rough: 0.4 });
    // tails like wings
    G.coat = form('-124,-150 -66,-172 -30,-152! 34,-152! 70,-172 128,-148 156,-84 190,0 206,60! -206,60! -190,0 -152,-84', { w: [2, 4], rough: 0.8 });
    G.coatHi = all(['-124,-136,.8 -146,-86,7 -172,-6,1', '-100,-150,.8 -112,-140,5 -120,-122,.8', '134,-134,.8 152,-90,5.4 172,-30,1'], brush, { rough: 0.6 });
    const wing = '-92,-160! -170,-206 -262,-236 -356,-232 -450,-190! -430,-120 -460,-40 -440,60! -110,60! -120,-60', folds = ['-92,-160! -180,-150 -270,-110 -330,60! -286,60! -240,-80 -170,-120!', '-92,-160! -190,-186 -300,-190 -400,-140! -380,-120 -290,-160 -190,-160!', '-92,-160! -150,-100 -190,-30 -206,60! -170,60! -160,-20 -130,-90!', '-450,-190! -410,-150 -400,-60 -420,60! -460,60!'];
    G.wing = [form(wing, { w: [4, 11], rough: 1.1, step: 7 }), form(mir(wing), { w: [4, 11], rough: 1.1, step: 7 })]; G.wingSh = [all(folds, blot, { rough: 1.1, step: 8 }), all(folds.map(mir), blot, { rough: 1.1, step: 8 })];
    G.shirt = form('-28,-152! 32,-152! 52,-90 74,60! -74,60! -50,-90', { w: [2, 5], rough: 0.6 }); G.shirtSh = blot('34,-160! 26,-120 40,-60 30,0 36,60! 90,60! 60,-160!', { rough: 0.8 }); G.shirtFe = feather('34,-130 32,-104 43,-60 34,-10 37,34', { n: 11, len: [12, 30], w: 8, dir: Math.PI + 0.2 });
    G.lapel = all(['-30,-154! -78,-120! -66,-96! -78,-88! -40,60! -96,60! -120,-60 -92,-150!', '34,-154! 82,-118! 70,-94! 82,-86! 44,60! 100,60! 124,-60 96,-148!'], blot, { rough: 0.6 }); G.lapelLn = all(['-90,-140,.6 -104,-70,3 -86,50,.8', '94,-138,.6 108,-68,3.4 90,50,.8', '-76,-119,.8 -88,-122,3 -98,-116,.8', '80,-117,.8 92,-120,3 102,-114,.8'], brush, { rough: 0.35 });
    G.tie = form('-6,-10! -40,-34 -55,-2 -42,28 -6,10! 7,10! 45,31 57,3 44,-33 7,-12!', { w: [2.4, 6.4], shade: 0.9, rough: 0.5 }); G.tieSh = all(['-10,-3,.6 -28,-9,4.4 -44,-17,.7', '-11,4,.6 -26,8,3 -39,15,.6', '11,-1,.6 30,2,4.4 46,10,.7', '10,-6,.6 26,-13,3 38,-22,.6'], brush, { rough: 0.3 });
    // what can be seen of him from here
    G.face = form('-58,-74 -66,-30 -64,8 -46,38 -22,56 0,60 24,56 48,36 66,6 67,-32 58,-76 0,-100', { w: [2.4, 6.4], rough: 0.5 });
    G.faceSh = blot('-90,-120! 90,-120! 90,70! 40,70! 44,44 56,14 46,-10 58,-28! 38,-30 30,-56! 0,-42 -30,-56! -40,-28 -60,-34! -90,-20!', { rough: 0.8 }); G.faceFe = feather('52,40 60,14 50,-10', { n: 6, len: [9, 24], w: 7, dir: Math.PI });
    G.nose = form('-9,-62! -13,-43 -28,-32 -23,-17 0,-12 23,-17 28,-32 13,-43 9,-62!', { w: [1.6, 5] }); G.nostrils = merge(blot('-18,-25 -11,-31.5 -5,-27 -9,-20', { rough: 0.3 }), blot('18,-25 11,-31.5 5,-27 9,-20', { rough: 0.3 }));
    G.cheeks = all(['-61,-5,.8 -55,-18,4 -46,-25,.8', '59,-11,.8 53,-22,4 44,-27,.8', '-15,50,.8 0,46,4 15,50,.8'], brush, { rough: 0.3 });
    G.ear = form('62,-30! 74,-46 88,-40 88,-20 76,-2 64,-4!', { w: [1.8, 5] });
    G.hair = form('70,-30! 92,-60 100,-104 82,-142 40,-164 -10,-168! -70,-196 -150,-200 -250,-170 -350,-110! -262,-136 -206,-128! -262,-100 -330,-46! -238,-82 -176,-84! -220,-52 -262,4! -186,-44 -134,-54! -156,-24 -170,18! -118,-24 -86,-34! -94,-10 -98,12! -74,-18 -62,-46! -47,-20! -34,-50! -20,-36! 2,-61! 23,-37! 37,-55! 53,-26!', { w: [3, 9], rough: 1, step: 5 });
    G.hairSh = all(['-80,-60! -130,-90 -200,-104 -300,-70! -220,-112 -160,-124 -100,-100!', '-70,-44! -110,-64 -160,-58 -230,-10! -170,-74 -120,-88 -80,-70!', '-60,-110! -140,-150 -230,-150 -320,-116! -240,-172 -150,-176 -60,-140!', '72,-28! 62,-52 76,-84 64,-120! 104,-140 124,-60!', '-65,-42! -47,-16! -34,-46! -20,-32! 2,-57! 23,-33! 37,-51! 53,-22! 74,-26! 78,-52 66,-76! 47,-82! 38,-110! 27,-84 8,-85! -4,-114! -15,-84 -33,-80! -45,-106! -51,-76 -70,-62!'], blot, { rough: 0.8, step: 5 });
    G.hairLn = all(['-90,-103,.6 -170,-129,4.4 -286,-112,.8', '-100,-128,.6 -190,-158,3.4 -270,-150,.8', '-92,-66,.6 -140,-66,3.8 -196,-26,.8', '14,-158,.6 30,-134,4 24,-108,.8', '64,-140,.6 72,-116,3.8 62,-90,.8'], brush, { rough: 0.4 });
    G.hairHi = all(['-40,-150,.8 -130,-185,7 -230,-163,1', '-92,-117,.8 -150,-140,4.6 -230,-126,.8', '14,-151,.8 50,-140,6 72,-112,1', '-90,-52,.8 -128,-46,4 -160,-10,.8'], brush, { rough: 0.4 });
    // a slipper. there is only the one
    G.slipper = F.sprite((g) => {
      const f = form('0,2! -4,-34 -30,-58 -78,-66 -122,-50 -142,-20 -138,2!', { w: [3, 7.4], shade: 1, seed: 135400 }); f.draw(g, C.hot, C.ink); f.within(g, () => { for (const [q, c] of [['-112,-80,9 -100,-30,10 -104,10,9', C.ink], ['-66,-80,9 -58,-30,10 -62,10,9', C.ink], ['-22,-80,8 -18,-30,9 -22,10,8', C.ink], ['-150,-28,8 -80,-34,9 0,-26,8', C.ink], ['-92,-80,2.6 -82,-30,3 -86,10,2.6', C.accent], ['-150,-14,2.4 -80,-18,3 0,-12,2.4', C.accent], ['-46,-80,2.4 -40,-30,2.8 -44,10,2.4', C.accent]]) brush(q, { rough: 0.5, seed: 135410 + q.length }).fill(g, c); brush('-138,-1,5 -70,1,6 0,-1,5', { rough: 0.3, seed: 135450 }).fill(g, C.ink); });
      form('4,-6! 8,-30 -4,-54 -26,-70! -34,-62 -44,-70! -36,-46 -30,-40! -38,-30 -30,-22! -34,-12 -22,-6!', { w: [2, 5], seed: 135460 }).draw(g, C.pale, C.ink); const P = []; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; P.push(`${-112 + Math.cos(a) * 19},${-60 + Math.sin(a) * 18}!`, `${-112 + Math.cos(a + 0.28) * 14},${-60 + Math.sin(a + 0.28) * 13}`); } form(P.join(' '), { w: [2, 4.6], seed: 135470 }).draw(g, C.accent, C.ink);
    }, [-152, -90, 20, 14]); G.sprites.push(G.slipper);
    // the stand, and what is on it. the second page is for emergencies
    G.rack = F.sprite((g) => { form('-78,-52! 78,-54! 90,60! -88,60!', { w: [3, 5], seed: 135500 }).draw(g, C.ink, C.ink); brush('-74,-48,2 0,-49,4 75,-50,2 86,56,3', { rough: 0.4, seed: 135501 }).fill(g, C.deep); }, [-98, -64, 100, 66], { still: true });
    const sheet = (lines, under) => F.sprite((g) => {
      if (under) form('-44,-82! 58,-80! 60,10! -40,12!', { w: [2, 4], rough: 0.6, seed: 135505 }).draw(g, C.pale, C.ink); form('-54,-76! 54,-80! 58,16! -50,20!', { w: [2.4, 6], rough: 0.7, seed: 135510 }).draw(g, C.pale, C.ink); brush('-51,-65,1 2,-68,3 53,-68,1', { rough: 0.3, seed: 135511 }).fill(g, C.hot); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = '21px Hand'; at(g, 2, -28, -0.04, 1, () => lines.forEach((q, i) => g.fillText(q, 0, -14 + i * 22)));
    }, [-66, -92, 72, 30], { still: true });
    G.notes = sheet(['wave arms', 'look angry', 'repeat'], true); G.panic = sheet(['oh no', 'oh no', 'repeat'], false); G.sprites.push(G.rack, G.notes, G.panic);
    // round two. what is left on his head, and one of the heads it has grown
    G.beast = form('88,56! 106,30 108,2 100,-20! 130,-20 162,-34! 128,-46 94,-46! 112,-66 134,-96! 96,-82 62,-66! 66,-88 58,-118! 34,-92 12,-70! 2,-94 -20,-120! -26,-92 -38,-68! -68,-88 -104,-104! -86,-76 -78,-54! -124,-70 -176,-72! -134,-48 -100,-32! -148,-30 -214,-4! -156,0 -106,4! -136,20 -178,58! -128,46 -98,36! -98,54 -86,72! -72,62 -60,50! -48,82! -32,50! -14,79! 4,48! 20,77! 38,48! 54,73! 68,50!', { w: [3, 9], rough: 1, step: 6 });
    G.beastFr = blot('-90,78! -106,50 -92,38! -64,42 -30,46 8,42 48,46 82,34! 104,30 94,62! 82,66 68,52! 54,76! 38,50! 20,80! 4,50! -14,82! -32,52! -48,86! -60,52! -76,68!', { rough: 0.8, step: 6 });
    G.beastSh = all(['104,-22! 84,-4 90,18 80,44! 130,56! 140,-24!', '-100,-32! -82,-38 -64,-34! -84,-26 -118,-14! -170,-10 -150,-26!', '-78,-54! -66,-54 -52,-44! -78,-46 -108,-54! -140,-66 -110,-68!', '-38,-68! -36,-60 -30,-50! -50,-64 -78,-86! -62,-86!', '12,-70! 10,-60 8,-50! -2,-68 -16,-98! 0,-88!', '62,-66! 54,-58 46,-46! 48,-66 54,-96! 64,-84!', '94,-46! 82,-46 68,-38! 86,-52 114,-70! 106,-58!', '-106,4! -88,0 -72,4! -88,14 -126,30! -122,16!'], blot, { rough: 0.8, step: 6 });
    G.beastLn = all(['-74,-30,.6 -100,-46,3.2 -138,-58,.6', '-84,-14,.6 -122,-18,3.4 -168,-10,.6', '-52,-54,.6 -66,-72,2.8 -86,-88,.6', '-14,-62,.6 -14,-80,3 -18,-104,.6', '30,-60,.6 40,-78,3 52,-100,.6', '74,-46,.6 92,-58,2.8 116,-76,.6', '-78,10,.8 -92,2,4.6 -88,-12,4.4 -74,-14,3.4 -70,-4,2.4 -78,-1,.8', '80,2,.8 92,-6,4.4 90,-20,4 78,-22,3.2 73,-13,2.2 80,-9,.8'], brush, { rough: 0.4 });
    G.beastHi = all(['-60,-78,.8 -78,-90,4.6 -96,-99,.8', '-112,-54,.8 -138,-63,4.8 -166,-69,.8', '30,-78,.8 42,-90,4.6 54,-110,.8', '-24,-78,.8 -26,-94,4 -22,-112,.8'], brush, { rough: 0.4 });
    G.head = form('34,-38! 49,-15 47,15 30,38 2,48 -26,41 -46,19 -51,-8! -76,-3 -108,14! -92,-14 -72,-25! -102,-30 -138,-20! -110,-48 -76,-52! -96,-68 -128,-74! -80,-86 -38,-72! -22,-62 -8,-76 4,-98! 10,-74 24,-56', { w: [2.6, 7], rough: 0.9, step: 6 });
    G.headSh = all(['64,-52! 38,-26 38,8 22,29 0,38 -20,33! -30,66! 76,66!', '-49,-12! -72,-20 -100,-25! -72,-33 -46,-29!', '-42,-46! -68,-57 -98,-68! -62,-71 -30,-58!', '10,-62! 4,-76 4,-92! -8,-74 -14,-60!'], blot, { rough: 0.8, step: 6 });
    G.headFr = blot('-46,-12! -44,-40 -18,-54 14,-54 36,-42 46,-14! 34,-28 26,-14! 14,-34 4,-18! -8,-34 -20,-16! -30,-32 -40,-8!', { rough: 0.7, step: 6 });
  }
  /* his teeth are a piano. nobody has ever mentioned it to him. play: the key that is down */
  const BRASS = { ink: C.ink, lip: null, teeth: C.pale, tongue: C.hot };
  function keys(g, m, o = {}) {
    const c = o.c || BRASS, { w: H, l, r, top } = m, open = Math.max(0, m.open), sk = (m.skew || 0) * H * 0.6, cy = 2 * top - (l + r) / 2, low = (top + open - (l + r) * 0.125) / 0.75, k0 = o.lip || 1;
    const U = (k) => { const v = 1 - k; return [v * v * -H + 2 * v * k * sk + k * k * H, v * v * l + 2 * v * k * cy + k * k * r]; };
    /* the outline, d wider at the corners, u higher in the middle of the upper lip, n lower in the middle of the lower one */
    const path = (d = 0, u = 0, n = 0) => { const h = H + d, L = low + n / 0.75; g.beginPath(); g.moveTo(-h, l - d * 0.4); g.quadraticCurveTo(sk, cy - u * 2, h, r - d * 0.4); g.bezierCurveTo(h * 0.96, lerp(r, L, 0.98), -h * 0.96, lerp(l, L, 0.98), -h, l - d * 0.4); g.closePath(); };
    const shut = () => line(g, [0, 0.16, 0.42, 0.74, 1].map((k, i) => { const p = U(k); return [p[0], p[1] + open * 0.5, [1, 3.4, 6.2, 4.6, 0.9][i] * k0 * (c.lip ? 0.7 : 1)]; }), c.ink); if (open < 3.2 && !c.lip) { shut(); return; }
    g.lineJoin = 'round'; g.fillStyle = c.ink; if (c.lip) { path(7.4 * k0, 8.4 * k0, 12 * k0); g.fill(); path(3 * k0, 4.2 * k0, 6.8 * k0); g.fillStyle = c.lip; g.fill(); } else { path(3.4 * k0, 2.8 * k0, 5.2 * k0); g.fill(); }
    if (open < 3.2) { shut(); return; }
    path(); g.fillStyle = o.throat || c.ink; g.fill(); g.save(); path(); g.clip();
    if (o.tongue > 0.05) { dot(g, sk * 0.4, top + open + 3, H * 0.52, open * 0.3 * o.tongue + 5, c.ink); dot(g, sk * 0.4, top + open + 6, H * 0.5, open * 0.3 * o.tongue + 3, c.tongue); if (open > 48) { const w = Math.sin(o.t * 34) * 3; line(g, [[sk * 0.3, top - 4, 9], [sk * 0.3 + w * 0.4, top + open * 0.3, 8], [sk * 0.3 + w, top + open * 0.42, 13]], c.tongue); } }
    const n = o.n || 11, grit = clamp(m.grit || 0), h = lerp(m.key, open * 0.52 + 3, grit), half = H / n, bk = 2.8 * H / 46 * 11 / n;
    g.fillStyle = c.teeth; for (let i = 0; i < n; i++) { const a = U(i / n), b = U((i + 1) / n), d = h * (1 - Math.abs((i + 0.5) / n - 0.5) * 0.4) + (o.play === i ? 6 : 0); g.beginPath(); g.moveTo(a[0] + 0.8, a[1] - 4); g.lineTo(b[0] - 0.8, b[1] - 4); g.lineTo(b[0] - 0.8, b[1] + d); g.lineTo(a[0] + 0.8, a[1] + d); g.fill(); }
    g.fillStyle = c.ink; for (let i = 1; i < n; i++) if ('1101110110'[i - 1] === '1') { const a = U(i / n); g.fillRect(a[0] - bk, a[1] - 4, bk * 2, h * 0.6 + 4); }
    if (grit > 0.05 || m.low > 1) { g.fillStyle = c.teeth; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, a = U(k), y = lerp(lerp(l, r, k), top + open, Math.pow(4 * k * (1 - k), 0.55)) + 4, d = lerp(m.low, open * 0.5, grit); g.fillRect(a[0] - half + 0.8, y - d, half * 2 - 1.6, d + 5); } }
    g.restore();
  }
  /* four beats to the bar. the arm arrives exactly on the beat and spends the rest of it pretending that was easy */
  function beating(b) {
    const bar = (((b.n >> 2) % 8) + 8) % 8, i = b.n & 3, A = PATTERN[i], B = PATTERN[(i + 1) & 3], e = Math.pow(b.p, 2.4), up = Math.sin(Math.min(1, b.p * 1.25) * Math.PI) * 24, k = i === 3 ? lerp(FORCE[bar], FORCE[(bar + 1) % 8], e) : FORCE[bar]; return [lerp(A[0], B[0], e) * k, (lerp(A[1], B[1], e) - up) * k];
  }
  function reach(t, p, s, lean, b, low = 0) {
    const k = p.conduct * (1 - lean) * (s.calm ? 0.4 : 1), q = beating(b), dx = q[0] * k, dy = q[1] * k, hush = lean > 0 ? smooth(0, 0.7, lean) : 0;
    const out = { x: p.glove[0] + dx, y: p.glove[1] + dy * 0.8, a: p.glove[2] + (dx * 0.003 - dy * 0.0042) + b.hit * -0.06 * k, size: p.size2, hand: p.hand, ex: p.sleeve[0], ey: p.sleeve[1], aim: p.aim + dx * 0.005 - dy * 0.0055, baton: p.baton };
    if (hush) { const bow = Math.sin(hush * Math.PI) * 34; out.x = lerp(out.x, 144, hush) + bow; out.y = lerp(out.y, -58 + low, hush) + bow * 0.6; out.a = lerp(out.a, -0.72, hush); out.hand = F.mix(p.hand, SHH, hush); out.ex = lerp(out.ex, 290, hush); out.ey = lerp(out.ey, 40, hush); out.baton = p.baton * (1 - smooth(0, 0.3, hush)); }
    return out;
  }
  /* he has a moment to himself, and a set of teeth. v: seconds. six notes, and the last one is wrong */
  const TUNE = [[1, 3], [1.32, 5], [1.64, 7], [1.96, 6], [2.13, 4], [2.72, 9]];
  function plays(p, v) {
    const on = smooth(0.05, 0.62, v) * (1 - smooth(3.55, 4.1, v)), oops = smooth(2.78, 2.88, v) * (1 - smooth(3.12, 3.2, v)), proud = smooth(3.12, 3.24, v) * (1 - smooth(3.7, 4.1, v)); let i = 0; while (i < 5 && v >= TUNE[i][0] + 0.1) i++; const [at0, k] = TUNE[i], was = i ? TUNE[i - 1] : [0.6, 3], go1 = smooth(was[0] + 0.08, at0 - 0.05, v), key = lerp(was[1], k, go1), hit = TUNE.reduce((m, q) => m + Math.exp(-Math.pow((v - q[0]) * 17, 2)), 0), x = -50 + 100 * (key + 0.5) / 11, near = TUNE.find((q) => Math.abs(v - q[0]) < 0.09);
    const mouth = F.mix({ w: 50, l: -15, r: -19, top: 5, open: 25, key: 18, low: 0, grit: 0, skew: 0 }, { w: 27, l: 5, r: 3, top: 3, open: 13, key: 9, low: 0, grit: 1, skew: 0.3 }, oops); if (proud) Object.assign(mouth, F.mix(mouth, { w: 60, l: -20, r: -25, top: 4, open: 28, grit: 1 }, proud));
    return Object.assign({}, p, { conduct: p.conduct * (1 - on), mouth: F.mix(p.mouth, mouth, on), tongue: p.tongue * (1 - on), hand: F.mix(p.hand, SHH, on), glove: F.mix(p.glove, [164 + x + 44 * oops, -20 - 17 * hit + 22 * oops, -0.6], on), sleeve: F.mix(p.sleeve, [290, 40], on), baton: v < 0.3 || v > 3.9 ? p.baton : 0, in: v > 0.3 && v < 3.9 ? 1 : 0, turn: p.turn + 0.1 * oops - 0.05 * hit * on - 0.06 * proud, y: p.y + 4 * hit * on - 5 * oops, rise: p.rise + 0.2 * oops, play: near ? near[1] : -1 });
  }
  /* round two: somebody has to feed it. v: seconds */
  function feeds(p, v) {
    const on = smooth(0.05, 0.6, v) * (1 - smooth(3.3, 3.9, v)), snap = v > 1.3 ? Math.exp(-(v - 1.3) * 4.5) : 0, ate = v > 1.3 && v < 3.6, look = smooth(1.5, 1.7, v) * (1 - smooth(2.7, 3, v));
    return Object.assign({}, p, { conduct: p.conduct * (1 - on), glove: F.mix(p.glove, [226 + 34 * snap - 16 * look, -152 + 40 * snap + 44 * look, -0.24 + 0.3 * snap], on), hand: F.mix(p.hand, F.mix(HOLD, BURST, clamp(snap * 1.6)), on), sleeve: F.mix(p.sleeve, [300, -10], on), baton: ate ? 0.3 : lerp(p.baton, 0.66, on), aim: lerp(p.aim, -1.4 + 0.5 * snap + 0.7 * look, on), turn: p.turn - 0.07 * on + 0.1 * snap, y: p.y + 5 * on + 8 * snap,
      mouth: F.mix(p.mouth, v < 1.3 ? { w: 30, l: -5, r: -8, top: 3, open: 7, key: 8, low: 0, grit: 0.6, skew: 0.2 } : { w: 36, l: 9 * snap, r: 7 * snap, top: 3, open: 14 + 14 * snap, key: 10, low: 0, grit: 1, skew: 0.2 }, on), sing: p.sing * (1 - on), maw: smooth(0.6, 0.95, v) * (v < 1.3 ? 1 : 0), chew: smooth(1.36, 1.5, v) * (1 - smooth(2.9, 3.1, v)) });
  }
  /* everything about him that has to be the same for the head and for the hand on the page */
  function manNow(s, t) {
    s = leaving(s, t); let p = G.act(s, t); const T = W.since(t, s.enraged), two = T > RAGE.swap, M = moment(t, s, 9.4, 2, [4, 4.2], 2.4), L = G.s.nerve(t, 'idle smug think'.includes(s.mood) ? s.load || 0 : 0); if (L > 0.01) p = manNerves(p, L, t);
    const lean = G.s.lean(t, M && M.kind === 0 ? smooth(0, 0.9, M.v) * (1 - smooth(3.4, 3.9, M.v)) : 0), v = M && M.kind === 1 ? M.v : null; if (v !== null) p = two ? feeds(p, v) : plays(p, v); return { s, p, T, two, v, lean: s.mood === 'idle' ? lean : 0 };
  }
  const CRUST = { fill: C.accent, shade: C.ink, ink: C.ink, edge: 0.55 };
  function arm(g, t, p, h) {
    const w = [h.x + Math.sin(h.a) * -34 * h.size, h.y + Math.cos(h.a) * 34 * h.size];
    tube(g, [[h.ex, h.ey, 98], [lerp(h.ex, w[0], 0.6), lerp(h.ey, w[1], 0.6), 88], [w[0], w[1], 72 * h.size]], C.ink, { w: [2, 3], ink: C.ink, blunt: 0.2, round: 1 }); line(g, [[h.ex - 30, h.ey - 6, 1.4], [lerp(h.ex, w[0], 0.5) - 25, lerp(h.ey, w[1], 0.5) - 8, 7.4], [w[0] - 18, w[1] + 4, 1.4]], C.deep);
    const stick = () => { if (h.baton > 0.08 && p.in < 0.5) at(g, -58, -108, h.aim - h.a, 1 / h.size * 1.1, () => breadstick(g, h.baton, CRUST, p.limp, h.aim)); };
    at(g, h.x, h.y, h.a, h.size, () => glove(g, h.hand, { ...GLOVE, turn: h.a, prop: stick }));
  }
  /* shoulder to elbow, both sides */
  function shoulders(g, s, h) {
    const [ex, ey] = elbow(118, -6, 0.96, s.lift), m = [lerp(-112, ex, 0.45), lerp(-104, ey, 0.45) + 16]; tube(g, [[-108, -104, 96], [m[0], m[1], 104], [ex, ey, 100]], C.ink, { w: [2, 3], ink: C.ink }); line(g, [[-140, -148, 1.5], [m[0] - 6, m[1] - 47, 7.4], [lerp(-112, ex, 0.86), lerp(-104, ey, 0.86) - 46, 1.5]], C.deep);
    const n = [lerp(118, h.ex, 0.5) + 6, lerp(-108, h.ey, 0.5) - 6]; tube(g, [[112, -104, 96], [n[0], n[1], 104], [h.ex, h.ey, 98]], C.ink, { w: [2, 3], ink: C.ink, round: 1 }); line(g, [[126, -148, 1.5], [n[0] + 22, n[1] - 42, 7], [lerp(118, h.ex, 0.86) + 34, lerp(-108, h.ey, 0.86) - 32, 1.5]], C.deep);
  }
  /* the last thing anybody expects under there. e {lid, iris, look} */
  function lovely(g, x, y, r, e, side) {
    dot(g, x + 1.2, y + 1.4, r + 3.6, r + 3.4, C.ink); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.fillStyle = C.pale; g.fillRect(x - r, y - r, r * 2, r * 2); const ir = r * e.iris, px = x + e.look.x * r * 0.44, py = y + e.look.y * r * 0.44; dot(g, px, py, ir + 2.2, ir + 2.2, C.ink); dot(g, px, py, ir, ir, C.deep); dot(g, px, py, ir * 0.56, ir * 0.56, C.ink); dot(g, px - ir * 0.34, py - ir * 0.36, ir * 0.36, ir * 0.36, C.pale); dot(g, px + ir * 0.42, py + ir * 0.4, ir * 0.17, ir * 0.17, C.pale);
    const h = y - r + r * 2 * clamp(e.lid); g.fillStyle = C.hot; g.beginPath(); g.moveTo(x - r * 1.2, y - r * 1.2); g.lineTo(x + r * 1.2, y - r * 1.2); g.lineTo(x + r * 1.2, h); g.quadraticCurveTo(x, h - 4 + e.lid * 9, x - r * 1.2, h); g.fill(); g.restore();
    const H = clamp(h, y - r * 0.9, y + r * 0.8), z = Math.sqrt(Math.max(0.1, 1 - Math.pow((H - y) / r, 2))) * r; line(g, [[x - side * (z + 7), H - 1, 1], [x - side * z * 0.7, H - 1, 6], [x, H + (e.lid - 0.3) * 8, 7], [x + side * z * 0.8, H + 1, 4], [x + side * (z + 1), H + 2, 1]], C.ink);
    for (let i = 0; i < 5; i++) { const u = 1 - i * 0.42, X = x - side * z * u, Y = H - 2 + (1 - u * u) * (e.lid - 0.3) * 8, a = -Math.PI / 2 - side * (0.25 + u * 0.75), l = 15 + 5 * Math.max(0, u); line(g, [[X, Y, 4.6], [X + Math.cos(a) * l * 0.6, Y + Math.sin(a) * l * 0.6 + 1, 3.2], [X + Math.cos(a - side * 0.35) * l, Y + Math.sin(a - side * 0.35) * l, 0.6]], C.ink); }
    line(g, [[x - side * r * 0.7, y + r * 1.02 + 2, 0.6], [x, y + r * 1.2 + 2, 2.6], [x + side * r * 0.6, y + r * 1.04 + 2, 0.6]], C.ink);
  }
  function boss(g, t, state) {
    const { s, p, T, two, v, lean } = manNow(state, t), b = tempo(t), jig = s.calm ? 0 : 1, still = 1 - lean, blow = s.hurt * s.hurt, hit = b.hit * p.own * still * (s.calm ? 0.4 : 1), alive = p.cross > 0.5 ? 0 : 1, breath = Math.sin(t * 1.3) * still * alive;
    const h = reach(t, p, s, lean, b, two ? 40 : 0); g.save(); if (blow) g.translate(noise1(t * 40, 6) * 12 * blow * jig, -8 * blow);
    g.save(); if (p.yank) { g.translate(p.yank, 0); g.rotate(Math.min(0.3, p.yank * 0.0012)); }
    // ---- where the head is going to be. eyes he has not got, but he does turn towards things
    const look = G.look(s, t, 2, -260), gx = G.s.hx(t, look.x) * alive, hx = 2 + p.x + (Math.sin(t * 0.57) * 4 + Math.sin(t * 1.19 + 1) * 1.8) * still * alive + gx * 5, hy = -204 + p.y + hit * 7 - breath * 2 + lean * 6 + (two ? 44 : 0), turn = p.turn + Math.sin(b.n * 1.57 + b.p * 1.2) * 0.03 * p.own * still + gx * 0.03 - blow * 0.06, size = p.size * (1 - blow * 0.05) * (1 + lean * 0.06) * (two ? 0.93 : 1);
    const dTurn = G.s.swing(t, turn) - turn, dx = clamp(G.s.sway(t, hx) - hx, -40, 40), dy = clamp(G.s.fall(t, hy) - hy, -40, 40);
    // ---- tails
    g.save(); g.translate(0, p.sink - breath * 2); const spread = G.s.wing(t, p.wing);
    G.wing.forEach((q, i) => {
      const d = i ? 1 : -1, fl = spread + hit * 0.16 + Math.sin(t * 1.1 + i) * 0.03 * still * alive, w = (x, y, o) => { const r = Math.max(0, Math.abs(x) - 92) / 340; o[0] = x + Math.sin(t * 2 + y * 0.02 + i) * 6 * r * still + d * r * r * fl * 30; o[1] = y - r * fl * 210 * (y < 20 ? 1 : 0.3) + Math.sin(t * 2.4 + x * 0.018) * 9 * r * still; };
      q.draw(g, two ? C.deep : C.hot, C.ink, w); q.within(g, () => G.wingSh[i].fill(g, C.ink, w), w);
    });
    at(g, 0, 60, Math.sin(b.n * 1.57 + b.p) * 0.012 * p.own * still, 1, () => { g.translate(0, -60); shoulders(g, s, h); G.coat.black(g, C.ink); G.coatHi.fill(g, C.deep); G.shirt.draw(g, C.pale, C.ink); G.shirt.within(g, () => { G.shirtSh.fill(g, C.deep); G.shirtFe.fill(g, C.deep); }); G.lapel.fill(g, two ? C.hot : C.deep); G.lapelLn.fill(g, C.ink); for (const y of [-96, -62, -28]) { dot(g, 0.8, y + 0.8, 6.4, 6.2, C.ink); dot(g, 0, y, 3.4, 3.2, C.accent); dot(g, -1, y - 1.1, 1.1, 0.9, C.pale); } });
    g.restore();
    at(g, 2 + p.x * 0.25, lerp(-136, hy + 72 * size, two ? 1 : 0.4), hit * 0.05 + turn * 0.3 + clamp(dx * 0.014, -0.35, 0.35) + p.cross * 0.45, 1 + hit * 0.05, () => { G.tie.draw(g, C.hot, C.ink); G.tieSh.fill(g, C.ink); dot(g, 1.4, 0.2, 11, 12, C.ink); dot(g, 0.4, -1, 7.2, 8.2, C.hot); });
    if (two) fangs(g, 0, T, s, b);
    // ---- head
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size);
    const rise = Math.min(1.2, G.s.rise(t, p.rise) + clamp(T * 8)), wild = Math.max(p.wild, clamp(T * 8) * 0.5) * still * (0.2 + 0.8 * alive), whip = Math.sin(b.n * Math.PI + b.p * 3.4) * p.own * still, drag = clamp(dTurn * 1.2 - dy * 0.011, -0.5, 0.7);
    const mane = (x, y, o) => { const d = clamp((-x - 40) / 270), w = clamp((Math.hypot(x, y + 90) - 70) / 100), a = rise * 1.15 * d + (whip * 0.1 + drag * (0.5 + 0.8 * d)) * d + Math.sin(t * 2.2 - d * 4) * 0.05 * d * still * alive, X = x + 30, Y = y + 100, c = Math.cos(a), n = Math.sin(a); o[0] = X * c - Y * n - 30 + Math.sin(t * 9 - d * 9 + y * 0.03) * 5 * wild * w; o[1] = X * n + Y * c - 100 + Math.cos(t * 8 - d * 8 + x * 0.02) * 6 * wild * w - Math.max(0, rise) * 16 * w; if (p.peep > 0.02) { const k = p.peep * smooth(-132, -52, y) * smooth(-116, -70, x); o[1] -= k * 62; o[0] += k * 10; } };
    if (two) for (let i = 0; i < CHOIR.length; i++) { const k = outBack(clamp((T - 0.56 - i * 0.09) / 0.3)); if (k > 0.02) singer(g, t, i, k, p, b, still * jig, dx / size, dy / size); }
    G.ear.draw(g, C.pale, C.ink);
    { // the earplugs were expensive
      const k = p.pop, ex = lerp(82, 112, k) + Math.sin(t * 5) * 5 * k * jig, ey = lerp(-26, 50, k) - Math.sin(clamp(k) * Math.PI) * 46; line(g, [[98 * (1 - k) + ex * k + p.ears * 8, lerp(-24, ey + 4, k), 2.4], [lerp(104, 124, k) + hit * 4 - dx * 0.2, lerp(20, 74, k), 3.4], [84, 66, 2]], C.accent); at(g, ex, ey, p.ears * Math.sin(t * 30) * 0.2 * jig + k * 1.3, 1 + p.ears * 0.3, () => { tube(g, [[0, 0, 16], [17 + p.ears * 8, 2, 14]], C.hot, { w: [2, 4.6], ink: C.ink, round: 1 }); line(g, [[4, -4, 0.8], [10 + p.ears * 5, -4.6, 2.6], [16 + p.ears * 8, -2, 0.8]], C.pale); });
    }
    const drop = Math.max(0, p.mouth.open + s.talk * 10 - 34) * 0.8, jaw = (x, y, o) => { const k = smooth(-6, 54, y); o[0] = x * (1 - drop * 0.001 * k); o[1] = y + drop * k; }, dusk = two ? C.ink : C.deep;
    const lifted = p.peep > 0.02 ? (x, y, o) => { jaw(x, y, o); o[1] -= 64 * clamp(p.peep) * (1 - smooth(-30, 4, y)); } : jaw;      // the shadow of the fringe goes up with the fringe
    G.face.draw(g, C.pale, C.ink, jaw); G.face.within(g, () => { G.faceSh.fill(g, dusk, lifted); G.faceFe.fill(g, dusk, jaw); }, jaw); G.nose.draw(g, C.pale, C.ink); G.nostrils.fill(g, C.ink); G.cheeks.fill(g, C.ink, jaw);
    const m = { ...p.mouth }, sing = p.own * still * (p.conduct > 0.5 ? 1 : 0), odd = b.n & 1, loud = FORCE[(((b.n >> 2) % 8) + 8) % 8]; m.open += (odd ? 13 * loud : -4) * sing * (1 - b.p) + s.talk * 24 * Math.abs(Math.sin(t * 11)); m.w += (odd ? -5 : 4) * sing * (1 - b.p);
    if (lean) { m.w = lerp(m.w, 66, lean * lean); m.l = lerp(m.l, -26, lean); m.r = lerp(m.r, -30, lean); m.open = lerp(m.open, 22, lean); m.grit = lerp(m.grit, 1, lean); m.top = lerp(m.top, 6, lean); m.skew *= still; }
    keys(g, m, { tongue: p.tongue * still, play: p.play !== undefined ? p.play : jig && p.own > 0.3 && still > 0.5 && p.conduct > 0.5 ? (b.n * 5 + (b.p > 0.5 ? 3 : 0)) % 11 : -1, throat: two ? C.hot : C.ink, t });
    if (p.peep > 0.12) { const lx = clamp((s.look.x - hx) / 260, -1, 1), shut = p.cross > 0.5 ? smooth(0.9, 1.04, s.moodT) * (1 - smooth(1.1, 1.25, s.moodT)) : F.blink(t, 2.9, 0.4); for (const [x, side] of [[-25, 1], [25, -1]]) lovely(g, x, -58, 18, { lid: Math.max(p.lids, shut), iris: p.iris, look: { x: lerp(lx, side, p.cross), y: lerp(0.95, 0.5, p.cross) } }, side); }
    if (two) beast(g, t, outBack(clamp((T - 0.34) / 0.34)), p, b, still * jig, dx / size, dy / size); else { G.hair.draw(g, C.accent, C.ink, mane); G.hair.within(g, () => { G.hairSh.fill(g, C.ink, mane); G.hairLn.fill(g, C.ink, mane); }, mane); G.hairHi.fill(g, C.pale, mane); }
    if (p.in > 0.5 && !two) at(g, 60, -120, -0.9, 0.8, () => breadstick(g, 0.8, CRUST, 0, -0.9));
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-24, -56, 19], [24, -56, 19]], mouth: [0, Math.max(-4, m.top - 2), Math.min(44, m.w)], chin: [0, 56 + drop], brow: [-4, -98, 48], top: two ? [-14, -206, 74, 40] : [6, -160, 74, 50], k: 0.86 });
    if (p.sweat > 0.1) for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.6 + i * 0.37) % 1, z = i < 1 ? Math.min(1, p.sweat * 2.2) : p.sweat; if (z > 0.2) F.drop(g, d * (74 + u * 70), -20 - 8 * i + u * u * 90 - u * 40, 8 * z * (1 - u * 0.5), d > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, C.pale, C.ink); }
    g.restore();
    if (p.hook > 0.01) {                                                // over, round the neck, and thank you
      const x = (1 - p.hook) * 420, yy = two ? 40 : 0, q = [[420 + x, -92, 15], [180 + x, -112, 15], [40 + x, -126, 15], [-34 + x, -122, 15], [-72 + x, -140, 15], [-78 + x, -172, 15], [-52 + x, -192, 14], [-34 + x, -180, 12]].map((a) => [a[0], a[1] + yy, a[2]]);
      line(g, q.map((a) => [a[0] + 1, a[1] + 1.4, a[2] + 9]), C.ink); line(g, q, C.pale); for (let i = 0; i < 9; i++) line(g, [[66 + i * 36 + x, -134 + yy + i * 3.4, 2], [59 + i * 36 + x, -125 + yy + i * 3.4, 6.4], [53 + i * 36 + x, -116 + yy + i * 3.4, 2]], C.hot);
    }
    g.restore();
    if (two) fangs(g, 1, T, s, b);
    // ---- the furniture. when it gets loud he is behind it, and somebody has turned the page
    const up = p.stand, turnp = 1 - 2 * p.page; at(g, 44 - 56 * up, -14 + p.sink * 0.3 - 44 * up, hit * 0.012 + blow * noise1(t * 30, 9) * 0.05 + up * (0.07 + Math.sin(t * 42) * 0.012 * jig), 1, () => { G.rack.draw(g); at(g, 2, 0, 0, Math.max(0.06, Math.abs(turnp)), () => (turnp > 0 ? G.notes : G.panic).draw(g), 1); });
    const foot = (s.calm ? 0.3 : 1) * still * alive * (p.conduct > 0.5 || s.mood === 'think' ? Math.pow(Math.abs(Math.sin(b.p * Math.PI)), 0.6) : s.mood === 'windup' ? 0.5 + 0.5 * Math.sin(t * 40) : 0.1), kick = s.mood === 'hurt' && s.moodT < 0.9 && manHit(s.moodT, s) > 0.5; if (!kick) at(g, 246, 8 + p.sink * 0.2, foot * 0.24, 0.9, () => G.slipper.draw(g)); else { const u = s.moodT / 0.9; at(g, lerp(150, -260, u), -60 - 560 * u + 520 * u * u, -u * 9, 0.8, () => { g.translate(70, 30); G.slipper.draw(g); }); }      // his OTHER slipper
    const letgo = 'attack hurt rattled roar dying crossed'.includes(s.mood), air = G.air(t, h.baton > 0.6 && p.in < 0.5 && (!letgo || s.mood === 'attack') ? gripped(h, h.baton, 1.1) : null, letgo); if (air && letgo) h.baton = 0;
    if (p.yank) h.x += p.yank; if (p.over < 0.5) arm(g, t, p, h); if (air) airborne(g, t, air, CRUST);
    if (s.mood === 'think') crumbs(g, t, 20 + p.x, -186 + p.y, (t * 1.5) % 1, 5); else if (p.conduct > 0.5 && b.p < 0.62 && still > 0.5 && !(b.n & 1)) { const k = 240 * h.baton, c = Math.cos(h.a), n = Math.sin(h.a), G0 = [h.x + h.size * (-58 * c + 108 * n), h.y + h.size * (-58 * n - 108 * c)]; crumbs(g, t, G0[0] + Math.sin(h.aim) * k, G0[1] - Math.cos(h.aim) * k, b.p / 0.62, b.n); }
    if (v !== null && two && v > 1.3 && v < 2.1) for (let i = 0; i < 3; i++) crumbs(g, t, hx - 60 + i * 50, hy - 118, (v - 1.3) / 0.8, i * 5 + 2);
    if (s.mood === 'smug') sparkle(g, t, p);
    g.restore();
    if (T > 0 && !two) { fangs(g, 0, T, s, b); fangs(g, 1, T, s, b); }
    for (let i = -6; i <= 6; i++) { const x = i * 68; if (Math.abs(x) < 170) continue; at(g, x, 4, 0, 1 + (((b.n + i) % 2 + 2) % 2 ? b.hit * 0.08 : 0), () => W.shell.draw(g)); }
  }
  /* four crumbs, thrown. u 0..1 */
  function crumbs(g, t, x, y, u, sd) { for (let i = 0; i < 4; i++) { const a = F.hash(i * 7 + sd * 3), r = (4.4 + 2 * F.hash(i * 5 + sd)) * (1 - u * u); if (r < 0.6) continue; const X = x + a * 62 * u, Y = y - (30 + 24 * F.hash(i * 11 + sd)) * u + 128 * u * u; at(g, X, Y, a * 5 + u * 6, 1, () => { g.fillStyle = C.ink; g.fillRect(-r * 0.8 - 1.8, -r * 0.6 - 1.8, r * 1.6 + 3.6, r * 1.2 + 3.6); g.fillStyle = C.accent; g.fillRect(-r * 0.8, -r * 0.6, r * 1.6, r * 1.2); }); } }
  function sparkle(g, t, p) { const k = (p.glove[0] - 162) / 28; if (k < 0.3) return; for (let i = 0; i < 5; i++) { const a = -2.3 + i * 0.42, r = 44 + 50 * k, x = 60 + Math.cos(a) * r, y = -200 + Math.sin(a) * r * 0.9, z = 13 * Math.sin(clamp((k - 0.3) / 0.7) * 2.4); for (const [e, c] of [[4, C.ink], [0, C.accent]]) { g.beginPath(); for (let j = 0; j < 8; j++) { const q = j / 8 * TAU + 0.2, w = (j % 2 ? 0.32 : 1) * z + e; g.lineTo(x + Math.cos(q) * w, y + Math.sin(q) * w); } g.closePath(); g.fillStyle = c; g.fill(); } } }
  /* round two: his hair has been taking lessons. It has a mouth of its own now, bigger than his, and a few of the ends sing along. They have two hands
     between them and those are his. a where a lock grows, m the bend, e where the head is, w how much further it reaches if the picture is wide, z size,
     song the beats of the bar it has, behind there is always one, v [half width, height] of what it sings, dir which way the hair blows */
  const CHOIR = [
    { a: [-92, -116], m: [-160, -112], e: [-190, -30], w: [-104, -8], z: 0.84, song: '0101', behind: 0, v: [22, 36], dir: 1 },
    { a: [70, -112], m: [140, -128], e: [198, -58], w: [110, 0], z: 0.94, song: '0111', behind: 0, v: [26, 26], dir: -1 },
    { a: [56, -164], m: [92, -206], e: [138, -170], w: [70, 14], z: 0.6, song: '0010', behind: 0.5, v: [15, 26], dir: -1 },
  ];
  const GOLD = { fill: C.accent, shade: C.ink, ink: C.ink, edge: 0.5 };
  function singer(g, t, i, k, p, b, live, lx, ly) {
    const c = CHOIR[i], wide = clamp((Stage.view.r - 240) / 130), at4 = b.n + b.p - c.behind, n = Math.floor(at4), u = at4 - n, on = (c.song[((n % 4) + 4) % 4] === '1' ? 1 : 0) * Math.pow(1 - u, 0.8) * p.sing * live, d = c.dir;
    const sway = live * (1 - p.fear) * (1 - p.cross), shake = p.fear * live * Math.sin(t * 38 + i * 2) * 1.8 + p.gape * live * Math.sin(t * 46 + i) * 2.2, out = on * 9 + p.flung * 30;
    let x = c.e[0] + c.w[0] * wide + Math.sin(t * 1.1 + i * 1.9) * 6 * sway + lx * 1.4, y = c.e[1] + c.w[1] * wide + Math.cos(t * 0.93 + i * 2.4) * 5 * sway + ly * 1.4; const l = Math.hypot(x, y + 120) || 1; x += x / l * out + shake; y += (y + 120) / l * out + p.droop * (96 - i * 6);
    x = lerp(x, c.a[0] * 1.5, p.fear * 0.5); y = lerp(y, c.a[1] * 1.04, p.fear * 0.5); x = lerp(c.a[0], x, k); y = lerp(c.a[1], y, k);
    const mx = lerp((c.a[0] + x) / 2, c.m[0] + c.w[0] * wide * 0.5, 0.7), my = lerp((c.a[1] + y) / 2, c.m[1], 0.7) + p.droop * 30, z = c.z * (0.4 + 0.6 * k) * (1 + p.flung * 0.14 + on * 0.05), rot = d * (-0.16 - 0.1 * on) + Math.sin(t * 1.3 + i) * 0.05 * sway + p.droop * d * -0.7 + p.cross * 0.2;
    limb(g, [[c.a[0], c.a[1], 50 * c.z], [mx, my, 34 * c.z], [lerp(mx, x, 0.72), lerp(my, y, 0.72), 30 * c.z], [x, y, 40 * z]], GOLD, { grow: 0, w: [2.6, 6.5], seed: i + 40, step: 7, blunt: 1 });
    line(g, [[lerp(c.a[0], mx, 0.3), lerp(c.a[1], my, 0.3) - 4, 0.8], [mx - 2, my - 4, 3.4], [lerp(mx, x, 0.6), lerp(my, y, 0.6) - 3, 0.8]], C.ink);
    const wide1 = c.v[0] + p.grin * 9 + p.gape * 3 - p.cross * 8, open = Math.max(p.grin * 13, p.gape * (34 + 10 * Math.sin(i * 2.2)), on * c.v[1], 2.6 * (1 - p.grin)), m = { w: wide1 * (on > 0.3 ? 1 - on * 0.12 : 1), l: -p.grin * 9 + p.fear * 7 + p.cross * 5, r: -p.grin * 9 + p.fear * 7 + p.cross * 5, top: -2 - open * 0.16, open: open + p.fear * 9, key: 9, low: p.gape * 6, grit: Math.max(p.grin, p.fear), skew: 0 };
    at(g, x, y, rot, z, () => {
      g.scale(d, 1); const drop = Math.max(0, m.open - 16) * 0.8, jaw = (X, Y, o) => { const q = smooth(-4, 46, Y); o[0] = X * (1 - drop * 0.0016 * q); o[1] = Y + drop * q; };
      G.head.draw(g, C.accent, C.ink, jaw); G.head.within(g, () => G.headSh.fill(g, C.ink, jaw), jaw); G.headFr.fill(g, C.ink); keys(g, m, { n: 7, tongue: m.open > 18 ? 1 : 0, t, lip: 0.72 });
    }, z);
  }
  /* the big one. It opens upward, like a lid: his face is underneath and has to stay where it is. lx, ly: how far it is behind his head */
  function beast(g, t, k, p, b, live, lx, ly) {
    const i4 = ((b.n % 4) + 4) % 4, on = i4 === 2 ? 0.25 : Math.pow(1 - b.p, 0.7), sing = p.sing * live * on, chew = p.chew || 0, nom = Math.abs(Math.sin(t * 9.5)) * chew, open = Math.max(5 * (1 - p.grin), p.grin * 26, p.gape * 74, (p.maw || 0) * 64, nom * 13, sing * (i4 === 0 ? 62 : 40)) + p.fear * 12, lift = Math.max(0, open - 12) * 0.86, shake = live * (p.gape * Math.sin(t * 44) * 2.4 + p.fear * Math.sin(t * 36) * 2), air = 1 - p.cross, sq = clamp(ly * 0.006, -0.12, 0.12);
    const lid = (x, y, o) => { const q = 1 - smooth(-46, 20, y), r = clamp((Math.hypot(x, y) - 84) / 90); o[0] = x * (1 + 0.0012 * lift * q) + (Math.sin(t * 2.1 + y * 0.03) * 5 * live * air + lx * 0.7) * r + Math.sin(t * 9 + x * 0.04 + y * 0.03) * 3 * r * (p.gape + 0.2) * live * air + shake; o[1] = y - lift * q + (Math.cos(t * 1.8 + x * 0.022) * 6 * live * air + ly * 0.7) * r + p.droop * 26 * r * (y < 0 ? 1 : 0.2); };
    at(g, -14 + lx * 0.25, -128 + p.fear * 10 - p.peep * 44 + ly * 0.2, Math.sin(b.n * 1.57 + b.p) * 0.03 * p.own * live + p.droop * 0.2 + lx * 0.004 - p.peep * 0.09, (0.5 + 0.5 * k) * (1 + p.flung * 0.06 - p.fear * 0.1) * (1 - sq), () => {
      G.beast.draw(g, C.accent, C.ink, lid); G.beast.within(g, () => G.beastSh.fill(g, C.ink, lid), lid); G.beastFr.fill(g, C.ink, lid); G.beastLn.fill(g, C.ink, lid); G.beastHi.fill(g, C.pale, lid);
      g.save(); g.translate(shake, 0); keys(g, { w: 62 + p.grin * 10 - p.fear * 22 - p.cross * 40 - chew * 14, l: -8 - p.grin * 14 + p.fear * 16 + p.cross * 14 + chew * 6, r: -12 - p.grin * 14 + p.fear * 14 + p.cross * 17 + chew * 8, top: 14 - open * 0.86, open, key: 17, low: p.gape * 9 + sing * 5, grit: Math.max(p.grin, p.fear, chew), skew: chew * Math.sin(t * 4.7) * 0.8 }, { n: 13, tongue: open > 24 ? 1 : 0, t, lip: 1.15 }); g.restore();
    }, (0.5 + 0.5 * k) * (1 + p.flung * 0.06 - p.fear * 0.1) * (1 + sq));
  }
  function bossHand(g, t, state) {
    const { s, p, lean } = manNow(state, t), b = tempo(t), bar = b.n >> 2;
    const tap = (i) => { const d = Math.max(1, p.drum), k = (b.p * 4 * d) % 4 - [0, 1, 2, 3][bar % 3 === 1 ? 3 - i : i], rest = ((b.n * 5 + bar * 2) % 7 + 7) % 7 < 2 && p.drum < 1.5 ? 0 : 1; return Math.min(1, p.drum) * (1 - lean) * rest * (s.calm ? 0.4 : 1) * (k > -0.5 && k < 0.7 ? Math.sin((k + 0.5) / 1.2 * Math.PI) : 0); };
    g.save(); if (p.sink) g.translate(0, p.sink * 0.3); pianist(g, 118, -6, { ...GLOVE, drum: tap, lift: s.lift, press: Math.max(s.hurt, p.stand) }); if (p.over >= 0.5) arm(g, t, p, reach(t, p, s, 0, b)); g.restore();
  }

  /* ================================================================ TUTTI  (page space) */
  const toPage = (x, y) => { const q = Stage.sceneToScreen(x, y); return Stage.screenToPage(q.x, q.y); };
  /* one note, standing on x, y (the middle of its head). s: height of the head */
  function note(g, x, y, s, rot, fill, ink, flag = 0, open = 0) {
    at(g, x, y, rot, s / 20, () => {
      const w = Math.min(6, 60 / s + 2.4);
      for (const [e, c] of [[w, ink], [0, fill]]) { g.fillStyle = c; g.fillRect(9 - e * 0.6, -52 - e * 0.6, 4 + e * 1.2, 50 + e); if (flag) { g.beginPath(); g.moveTo(11 - e * 0.6, -52 - e); g.quadraticCurveTo(15, -36, 26 + e, -28 - e * 0.4); g.quadraticCurveTo(32 + e, -18, 24 + e * 0.4, -6 + e); g.quadraticCurveTo(26 - e * 0.4, -22, 11, -30 + e); g.fill(); } g.save(); g.rotate(-0.36); g.beginPath(); g.ellipse(0, 0, 13.5 + e, 9.6 + e, 0, 0, TAU); g.fill(); g.restore(); }
      if (open) { g.save(); g.rotate(-0.75); g.fillStyle = ink; g.beginPath(); g.ellipse(0, 0, 8.6, 4.4, 0, 0, TAU); g.fill(); g.restore(); }
      else dot(g, -5, -3, 3.4, 1.8, ink === C.ink && fill === C.hot ? C.pale : fill, -0.6);
    });
  }
  const under = (a) => ({ y: a.y0 === undefined ? Stage.view.pageH / 2 - 15 : Math.min(a.y0 + a.size * a.rows + 11, Stage.view.pageH / 2 - 13), top: a.y0 === undefined ? -Stage.view.pageH / 2 + 18 : a.y0 - 12, right: a.x0 === undefined ? 180 : a.x0 + a.size * a.cols });
  /* a long hairpin along the bottom of the page: it says how many are coming. and if squares were named, they are already ringing */
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1, level = clamp((a.plan && a.plan.level) || 1, 1, 3), b = tempo(t), y = under(a).y, x0 = -142, x1 = 136, wob = (x) => Math.sin(x * 0.09 + t * 9) * (near ? 1.6 : 0.7) * clamp((x - x0) / 200), gap = (x) => 11 * Math.pow(clamp((x - x0) / (x1 - x0)), 0.9), sweep = lerp(x0, x1, b.p);
    for (const d of [-1, 1]) for (const [w, c] of [[near ? 7 : 5.5, C.ink], [near ? 3 : 2, C.hot]]) line(g, [0, 0.25, 0.5, 0.75, 1].map((k) => { const x = lerp(x0, x1, k); return [x, y + d * gap(x) + wob(x), w * (0.5 + 0.5 * k)]; }), c);
    for (const d of [-1, 1]) { const u = clamp((sweep - x0) / (x1 - x0)); line(g, [[sweep - 34, y + d * gap(sweep - 34), 0.6], [sweep - 8, y + d * gap(sweep - 8), 6 * u + 1.5], [sweep, y + d * gap(sweep), 1]], C.accent); }
    for (let i = 0; i < level; i++) { const hop = ((b.n + i) % 2 ? b.hit : b.hit * 0.4) * (near ? 9 : 4), x = x1 - 14 - (level - 1 - i) * 27; for (const [r, w, c] of [[8.4, 9, C.ink], [8.4, 4.4, C.hot]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.ellipse(x, y - hop, r * 1.12, r, -0.3, 0, TAU); g.stroke(); } }
    a.cells.forEach((c, i) => {
      const z = c.size, q = z / 88, col = near ? C.hot : C.accent;
      for (const d of [-1, 1]) for (let k = 0; k < 3; k++) { const u = ((t * (near ? 2.4 : 1.2) + k / 3 + i * 0.2) % 1), r = z * (0.36 + 0.2 * u), w = (near ? 7 : 5) * q * Math.sin(clamp(u * 1.1) * Math.PI); if (w < 0.6) continue; for (const [e, cc] of [[4.6 * q, C.ink], [0, k === 1 ? C.pale : col]]) { g.lineCap = 'round'; g.lineWidth = w + e; g.strokeStyle = cc; g.beginPath(); g.arc(c.x, c.y, r, (d > 0 ? 0 : Math.PI) - 0.72, (d > 0 ? 0 : Math.PI) + 0.72); g.stroke(); } }
      const fy = c.y - z * 0.3 - b.hit * 4 * q; for (const [e, cc] of [[5 * q, C.ink], [0, col]]) { g.lineWidth = 4.4 * q + e; g.strokeStyle = cc; g.beginPath(); g.arc(c.x, fy, 15 * q, Math.PI, 0); g.stroke(); dot(g, c.x, fy - 3 * q, 3.2 * q + e * 0.5, 3.2 * q + e * 0.5, cc); }      // a fermata: hold it. hold it
    });
  }
  function rays(g, x, y, r0, r1, n, sd, col) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i + 0.4 * F.hash(i * 5 + sd)) / (n * 2) * TAU, r = i % 2 ? r0 : r1 * (1 + 0.28 * F.hash(i * 11 + sd)); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fillStyle = col; g.fill(); }
  const attack = {
    dur: TUTTI.dur, hit: TUTTI.slam / TUTTI.dur,
    draw(g, p, a) {
      const t = p * TUTTI.dur, calm = Stage.calm, H = Stage.view.pageH / 2, level = clamp((a.plan && a.plan.level) || 2, 1, 3), cells = a.cells, u = t - TUTTI.slam;
      // ---- tap. tap. tap.
      const tip = toPage(20, -40);
      TUTTI.taps.forEach((q, i) => { const v = (t - q) / 0.26; if (v < 0 || v > 1) return; for (const k of [0, 1]) { const r = (30 + 120 * Math.sqrt(v)) * (1 + k * 0.4); g.lineCap = 'round'; for (const [e, c] of [[5, C.ink], [0, C.accent]]) { g.lineWidth = 8 * (1 - v) + e * (1 - v); g.strokeStyle = c; g.beginPath(); g.arc(tip.x, -H - 6, r, 0.35, Math.PI - 0.35); g.stroke(); } } if (v < 0.4) { rays(g, tip.x, -H - 8, 11, 34, 9, i * 7, C.ink); rays(g, tip.x, -H - 8, 8, 25, 9, i * 7, C.pale); } });
      // ---- the long breath: a staff that starts as a thread and ends as wide as the page
      if (t > TUTTI.swell && t < TUTTI.slam + 0.12) {
        const k = smooth(TUTTI.swell, 1.12, t), off = u > 0 ? u / 0.12 : 0, amp = (calm ? 6 : 10 + 22 * k) * (1 - off), head = lerp(-215, 235, Math.min(1, k * 1.25)), mid = (x) => lerp(118, -96, clamp((x + 200) / 400)) * (1 - off) + Math.sin(x * 0.021 - t * 15) * amp, open = (x) => lerp(1.5, 11 + 13 * k + level * 2, Math.pow(clamp((x + 215) / 430), 1.1)) * (1 - off * 0.9);
        const pts = (j, w) => { const q = []; for (let x = -212; x <= head; x += 26) q.push([x, mid(x) + (j - 2) * open(x), w * (0.5 + 0.9 * clamp((x + 212) / 430))]); return q; };
        for (let j = 0; j < 5; j++) { const q = pts(j, 3 + 2 * k); if (q.length < 2) continue; line(g, q.map((z) => [z[0], z[1], z[2] + 4]), C.pale); line(g, q, j === 2 ? C.hot : C.ink); }
        for (let i = 0; i < 9; i++) { const v = ((t - TUTTI.swell) * 1.25 - i * 0.1); if (v < 0 || v > 1 || off) continue; const x = lerp(-205, 225, v); if (x > head) continue; const z = lerp(9, 27 + level * 3, v); note(g, x, mid(x) + ((i * 7) % 5 - 2) * open(x) * 0.8, z, Math.sin(t * 20 + i) * 0.22, i % 3 === 1 ? C.accent : i % 3 ? C.ink : C.hot, i % 3 === 2 ? C.pale : C.ink, i % 2); }
      }
      // ---- what is about to land shows its shadow
      if (t > 0.7 && u < 0) cells.forEach((c) => { const k = clamp((t - 0.7) / 0.5); g.fillStyle = C.ink; for (let i = 0; i < 9; i++) { const w = i / 9 * TAU + t * 2, r = c.size * lerp(0.95, 0.5, k); at(g, c.x + Math.cos(w) * r, c.y + Math.sin(w) * r, w, 1, () => g.fillRect(-5 - 6 * k, -2.4, 10 + 12 * k, 4.8)); } });
      // ---- and down
      const fall = (t - 1.1) / (TUTTI.slam - 1.1);
      cells.forEach((c, i) => {
        const z = c.size, late = u - Math.min(i, 6) * 0.018, sd = a.seed * 7 + i * 31;
        if (fall > 0 && late < 0) { const e = clamp(fall) * clamp(fall), y = lerp(-H - 260, c.y, e); line(g, [[c.x, y - 190, 1], [c.x, y - 90, z * 0.4], [c.x, y - 20, z * 0.2]], C.ink); note(g, c.x - z * 0.08, y, z * lerp(1.1, 0.6, e), 0.2 * (1 - e), C.hot, C.ink, 1); return; }
        if (late < 0) return; const die = clamp((late - 0.17) / 0.19), k = late < 0.05 ? lerp(0.5, 1.3, late / 0.05) : lerp(1.3, 1, clamp((late - 0.05) / 0.1)), f = k * (1 - die * die);
        if (f > 0.04) { rays(g, c.x, c.y, z * 0.52 * f, z * 1.16 * f, 13, sd, C.ink); rays(g, c.x, c.y, z * 0.46 * f, z * 1.02 * f, 13, sd, C.accent); rays(g, c.x, c.y, z * 0.36 * f, z * 0.66 * f, 11, sd + 3, C.pale); g.save(); g.translate(c.x, c.y); g.scale(1 + 0.4 * Math.max(0, 1 - late * 12), 1 - 0.4 * Math.max(0, 1 - late * 12)); note(g, -z * 0.08, z * 0.06, z * 0.5 * (1 - die), Math.sin(late * 60) * 0.1 * (1 - die), C.hot, C.ink, 1); g.restore(); }
        for (let j = 0; j < 8; j++) { const w = F.hash(sd + j * 3) * Math.PI, v = z * (3.4 + 2 * F.hash(sd + j * 7)), x = c.x + Math.cos(w) * v * late, y = c.y + Math.sin(w) * v * late + 520 * late * late, r = z * 0.13 * (1 - late / 0.36); if (r > 1) note(g, x, y, r, w + late * 8, j % 3 ? C.ink : C.hot, j % 3 ? C.pale : C.ink, j % 2); }
      });
      // ---- the sound of it goes through the page whether or not anything was standing there
      if (u >= 0) { const q = { x: 40, y: -H + 6 }, k = u / 0.36; if (k < 1) { if (u < 0.09 && !calm) { rays(g, q.x, q.y, 90, 210 + 50 * level, 15, 5, C.ink); rays(g, q.x, q.y, 74, 176 + 46 * level, 15, 5, C.pale); } for (let i = 0; i < level + 1; i++) { const v = k * 1.5 - i * 0.24; if (v <= 0 || v >= 1) continue; const r = 60 + 420 * v; for (const [e, c] of [[7, C.ink], [0, i % 2 ? C.accent : C.hot]]) { g.lineWidth = (13 + e) * (1 - v); g.strokeStyle = c; g.beginPath(); for (let j = 0; j <= 22; j++) { const w = lerp(0.12, Math.PI - 0.12, j / 22), rr = r + Math.sin(j * 2.2 + t * 50) * 6 * (1 - v); g.lineTo(q.x + Math.cos(w) * rr, q.y + Math.sin(w) * rr * 0.92); } g.stroke(); } } } }
    },
  };
  /* four in a bar, counted along the top of the page. on the fourth, everything is worth double and he takes an extra turn */
  function twist(g, t, a) {
    const p = a.plan || {}, now = p.beat || 1, down = !!p.downbeat, b = tempo(t), m = under(a), ink = color ? C.ink : INK, hot = color ? C.hot : '#d3231b', x0 = m.right - 112, y = m.top;
    for (const d of [-4.6, 4.6]) line(g, [[x0 - 14, y + d, 0.8], [x0 + 50, y + d + 0.6, 1.4], [x0 + 108, y + d, 0.8]], ink);
    for (let i = 0; i < 4; i++) {
      const on = i + 1 === now, last = i === 3, x = x0 + i * 26 + (last ? 4 : 0), hop = on ? b.hit * 6 : 0, s = last ? 12 : 8.6;
      if (last) { const r = 10 + (down ? 5 * b.hit : 0); g.lineWidth = 2.6; g.strokeStyle = hot; g.beginPath(); for (let k = 0; k <= 20; k++) { const w = k / 20 * 6.8 - 1; g.lineTo(x + Math.cos(w) * r * 1.25, y + 1 + Math.sin(w) * r); } g.stroke(); }
      if (on) note(g, x, y - hop, s * 1.18, 0, last ? hot : ink, color ? C.accent : PAPER, 0); else note(g, x, y, s, 0, i + 1 < now ? ink : color ? C.pale : PAPER, ink);
    }
    if (down) {                                                         // the bar lines on either side are the loud part
      const L = (a.x0 === undefined ? -170 : a.x0) - 7, Rr = m.right + 7, y0 = m.top + 14, y1 = m.y - 6; for (const x of [L, Rr]) { const q = []; for (let k = 0; k <= 12; k++) q.push([x + Math.sin(k * 2.4 + t * 26) * (2 + 5 * b.hit) * Math.sin(k / 12 * Math.PI), lerp(y0, y1, k / 12), 2 + 4 * b.hit * Math.sin(k / 12 * Math.PI)]); line(g, q, hot); }
      if (BT.Type) at(g, x0 - 36, y, -0.06 + Math.sin(b.n) * 0.04, 1 + b.hit * 0.14, () => { BT.Type.text(g, '×2', 2, 2, 24, ink, { align: 'center' }); BT.Type.text(g, '×2', 0, 0, 24, hot, { align: 'center' }); });
    }
  }
  /* during the change: the first of him to arrive is a pair of white gloves. They come out of what used to be her shoulders, take her by the
     headphones, and press */
  function morphBeat(g, t, p) {
    const k = (p - 0.262) / 0.08; if (k < 0 || k > 1.8) return; const e = k < 1 ? k * k * k : 1, arc = Math.sin(clamp(k) * Math.PI), push = k > 1 ? outBack(clamp((k - 1) / 0.22)) : 0, out = clamp((k - 1.42) / 0.38), jig = k > 1 && !Stage.calm ? Math.sin(t * 60) * 1.6 * (1 - out) : 0;
    for (const d of [-1, 1]) {
      const x = d * (lerp(270, 150, e) + arc * 74 - push * 34 + out * out * 330) + jig, y = lerp(150, -92, e) - arc * 40 + out * out * 200, a = d * lerp(1.5, -0.42, e), w = [x - Math.sin(a) * 40, y + Math.cos(a) * 40];
      tube(g, [[d * 66, 30, 96], [d * lerp(190, 236, e) + d * out * 60, lerp(120, 26, e) + out * 60, 92], [w[0], w[1], 76]], C.ink, { w: [2, 4], ink: C.ink, blunt: 0.3 }); line(g, [[d * 120, 6, 1.5], [d * lerp(170, 214, e), lerp(90, -12, e), 7], [w[0] + d * 14, w[1] + 6, 1.5]], C.deep);
      at(g, x, y, a, d * 1.24, () => glove(g, F.mix(BURST, CLAMP, e), { ...GLOVE, turn: a, flip: d }), 1.24);
    }
  }

  function build() { L = {}; buildRoom(); buildViola(); buildHall(); buildMaestro(); for (const k in L) if (!later.includes(k) && k !== 'color') L[k].paint(); [...R.sprites, ...W.sprites, ...G.sprites].forEach((q) => { if (q !== V.fiddle[1] && q !== G.panic) q.bake(); }); }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...R.sprites, ...W.sprites, ...G.sprites].forEach((q) => q.free()); R = V = W = G = L = null; }
  BT.Scenes = BT.Scenes || {};
  BT.Scenes.music = { palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, twist, morphBeat };
  BT._m = { glove, pianist, keys, breadstick, get V() { return V; }, get G() { return G; }, get W() { return W; }, get R() { return R; }, get L() { return L; }, x: (e) => eval(e) };
})(window.BT = window.BT || {});

/* TIC TAC GO: Music. Viola, second chair, and The Maestro, who has all of them. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, hatch, bristles, sample, normals } = BT.Ink.knife;
  const F = BT.Figure, { KEEP, at, dot, line, tube, track, lay, corner, sill } = F, Stage = BT.Stage;

  const C = { ink: '#120b1c', deep: '#4d1f6b', hot: '#e8322e', accent: '#e3a21a', pale: '#f7efdc' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  /* over a small page the picture comes closer: this much of each side is gone then, 0 .. -34. Whatever has to be seen whole moves in by as much, and so does the arm that acts */
  const tight = () => { const v = Stage.view; return Math.max(-34, Math.min(0, (v.side ? (v.flip ? v.r - v.safe.right / v.s * 0.5 : (v.pl - v.cx) / v.s) : v.r) - 237)); };          // across it is the page that ends the window, or half a notch
  const narrow = (p, hand, elbow, f = 1) => { const n = tight() * f; if (!n) return p; const k = n * smooth(90, 170, p[hand][0]), q = (a) => [a[0] + k, ...a.slice(1)]; return { ...p, [hand]: q(p[hand]), [elbow]: q(p[elbow]) }; };

  let R = null, V = null, W = null, G = null, L = null;                // room, Viola, world, Maestro, layers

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
     c {fill, shade, ink, edge: how far from the middle the shade begins}, o: w contour, grow how soon the contour is there, blunt */
  function limb(g, q, c, o = {}) {
    const s = sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2] })), false, o.step || 5), N = normals(s, false), n = s.length, [sx, sy] = dark(o.turn || 0, o.flip), [w0, w1] = o.w || [1.8, 5.4], grow = o.grow === undefined ? 0.2 : o.grow, B = [];
    const e = s[n - 1], m = N[n - 1], r = e[2] * 0.5, K = r > 12 ? 9 : 7, a0 = Math.atan2(m[1], m[0]), blunt = r * ((o.blunt || 1.12) - 1);
    for (let i = 0; i < n; i++) B.push([s[i][0], s[i][1], N[i][0], N[i][1], s[i][2] * 0.5, i]);
    for (let k = 1; k < K; k++) { const z = a0 + Math.PI * k / K, f = Math.sin(Math.PI * k / K) * blunt; B.push([e[0] - m[1] * f, e[1] + m[0] * f, Math.cos(z), Math.sin(z), r, -1]); }
    for (let i = n - 1; i >= 0; i--) B.push([s[i][0], s[i][1], -N[i][0], -N[i][1], s[i][2] * 0.5, i]);
    const tx = -N[0][1] * 3, ty = N[0][0] * 3, path = (f, inn) => { g.beginPath(); for (const b of B) { const d = b[4] + f(b), z = inn && b[5] === 0 ? 1 : 0; g.lineTo(b[0] + b[2] * d + tx * z, b[1] + b[3] * d + ty * z); } g.closePath(); };
    path((b) => { const k = clamp((b[2] * sx + b[3] * sy) * 0.5 + 0.5), u = b[5] < 0 ? 1 : b[5] / (n - 1), z = grow ? smooth(0, grow, u) : 1; return (w0 + (w1 - w0) * k * Math.sqrt(k)) * z - 1.4 * (1 - z); }, true); g.fillStyle = c.ink; g.fill();
    path(() => 0); g.fillStyle = c.fill; g.fill(); if (o.flat) return s;
    const lz = c.edge || 0.42, off = (b) => { const k = b[2] * sx + b[3] * sy, v = k < 0.03 ? 1 : lz < 0 ? lerp(1, lz, smooth(0.03, 0.5, k)) : lz / Math.sqrt(k * k + lz * lz); return grow && b[5] >= 0 ? lerp(1.02, v, smooth(grow * 0.6, grow * 1.6, b[5] / (n - 1))) : v; };
    let run = null; const done = () => { if (run && run.length > 2) {
      g.beginPath(); for (const b of run) g.lineTo(b[0] + b[2] * (b[4] + 0.7), b[1] + b[3] * (b[4] + 0.7));        // a little into the contour: no seam
      for (let i = run.length - 1; i >= 0; i--) { const b = run[i], d = off(b) * b[4]; g.lineTo(b[0] + b[2] * d, b[1] + b[3] * d); }
      g.closePath(); g.fillStyle = c.shade; g.fill(); } run = null; };
    for (const b of B) { if (b[2] * sx + b[3] * sy > 0.03 && off(b) < 0.97) (run = run || []).push(b); else done(); } done(); return s;       // thinner than that it is a hair, and hairs are cut
  }
  const ROOT = [[-29, -82], [-10, -90], [12, -89], [31, -78]], BONE = [[40, 31, 25], [46, 35, 27], [43, 32, 25], [34, 26, 21]], FAT = [[27, 25, 23, 19], [28, 26, 24, 19.5], [27, 25, 23, 19], [25, 22, 20, 17]];
  /* which side of it we see: the palm (its thumb is on the left and lies in front, two creases, a slit with a button at the wrist) or, with o.back, the back (three seams, the thumb
     behind). A left hand shows the one, the same left hand mirrored shows the other: whoever draws it mirrored says so with o.flip. The fourth number of a finger folds it, 0..1: towards us
     and down over the palm, or away from us when we see the back. What is held goes between the index finger and the thumb, and the folded ones lie over it */
  function glove(g, p, o) {
    const c = o.c, turn = o.turn || 0, pl = c.plump || 0, short = 1 - pl * 0.012, lit = Math.atan2(...dark(turn, o.flip).reverse()), base = { turn, flip: o.flip }, whole = { ...base, grow: 0 }, over = [];
    const finger = (x, y, q, L, T, oo) => {
      const [a, b, k, fold] = q, P = [[x - Math.sin(a) * 14, y + Math.cos(a) * 14, T[0] * 0.9], [x, y, T[0] + pl * 0.4]]; let u = a, h = 0, cut = 0;
      L.forEach((l, i) => { h += (fold || 0) * KNUCKLE[i]; const d = Math.cos(h); if (d < 0 && !cut) cut = i + 1; l *= k * short * d; x += Math.sin(u) * l; y -= Math.cos(u) * l; u += b * bends(b, i); P.push([x, y, T[i + 1] + pl * (0.5 + 0.5 * i)]); });
      if (cut) { if (!o.back) over.push(P.slice(cut)); P.length = cut + 1; } limb(g, P, c, { ...base, ...oo });
    };
    const thumb = () => finger(o.back ? -18 : -27, -24, p.t, [42, 31], [29, 26, 21], { grow: 0.36 });
    if (o.back) { thumb(); if (o.prop) o.prop(g); }
    G.palm.draw(g, c.fill, c.ink); G.palm.within(g, () => { g.save(); g.rotate(clamp(lit - 0.9, -0.5, 0.5) * 0.4); G.palmSh.fill(g, c.shade); g.restore(); });
    for (let j = 3; j >= 0; j--) { const i = o.back ? 3 - j : j; finger(ROOT[i][0], ROOT[i][1], p.f[i], BONE[i], FAT[i]); if (i === 3 && o.back) dot(g, 20.5, -71.5, 8.6, 8.6, c.fill); }        // the back of a hand is one piece: the little finger's contour ends before it gets there. Seen from there it is also the nearest to us, so it lies on top
    (o.back ? G.darts : G.lines).fill(g, c.ink);
    if (!o.back) { if (o.prop) o.prop(g); for (const q of over) { dot(g, q[0][0], q[0][1], q[0][2] / 2 + 3, q[0][2] / 2 + 3, c.ink); limb(g, q, c, whole); dot(g, q[0][0], q[0][1], q[0][2] / 2, q[0][2] / 2, c.fill); } thumb(); }
    if (c === GLOVE.c) G.band[o.back ? 1 : 0].draw(g); else wristband(g, c, o.back);
  }
  /* a finger bends once, calmly, halfway down. Only one that has hold of the stick goes all the way round it */
  const bends = (b, i) => lerp(i ? 0.2 : 1.35, 1 + 0.15 * i, smooth(0.75, 1.05, Math.abs(b)));
  const KNUCKLE = [1.2, 1.55, 0.8];                                    // how far each joint of a folded finger gives way
  /* how far to the right of its wrist a palm reaches with its little finger, held at the angle a: that far it has to stay away from the end of the window */
  const reaches = (p, a, z = 1) => { const [u0, b, k, fold] = p.f[3]; let x = 31, y = -78, u = u0, h = 0, most = 0; BONE[3].forEach((l, i) => { h += (fold || 0) * KNUCKLE[i]; const d = Math.max(0, Math.cos(h)) * l * k; x += Math.sin(u) * d; y -= Math.cos(u) * d; u += b * bends(b, i); most = Math.max(most, x * Math.cos(a) - y * Math.sin(a)); }); return (most + 13) * z; };
  function wristband(g, c, back) { G.cuff.draw(g, c.fill, c.ink); g.save(); if (back) g.scale(-1, 1); G.cuff.within(g, () => G.cuffSh.fill(g, c.shade)); g.restore(); if (!back) { G.slit.fill(g, c.ink); dot(g, 1.6, 31, 6.8, 6.6, c.ink); dot(g, 1, 30.4, 4, 3.9, c.stud || C.accent); } }       // it is buttoned on the inside
  const GLOVE = { c: { fill: C.pale, shade: C.deep, ink: C.ink } };
  /* the stick goes through here: over the tip of the index finger and under the thumb. Its handle ends in the palm, two fingers close over it, the little one was raised properly */
  const GRIP = [-56, -94], HOLD = { f: [[0, -1.15, 0.8, 0], [0.34, 0, 1, 1], [0.42, 0, 1, 0.96], [0.56, -0.3, 0.9, 0]], t: [-0.95, 1.1, 1] };
  function buildGloves() {
    seed(134000);
    G.palm = form('-25,32! -31,2 -38,-22 -44,-58 -41,-84! -24,-96 14,-99 41,-86! 46,-54 38,-14 27,6 25,32!', { w: [2.2, 5.8], shade: 0.8, rough: 0.5 });
    G.palmSh = blot('64,-112! 40,-92! 36,-40 18,34! 64,34!');
    G.darts = all(['-19,-86,.8 -16.5,-58,5 -13,-30,.8', '1,-92,.8 1,-62,5.6 1,-28,.8', '22,-86,.8 18.5,-58,5 15,-32,.8'], brush);       // the three seams on the back: that is what makes it a glove
    G.lines = all(['-40,-66,.8 -14,-54,3.6 -2,-28,5 -6,9,.8', '38,-60,.8 20,-54,4.4 0,-62,4 -14,-74,.8'], brush);       // and what the palm has instead: the ball of the thumb, and where the fingers fold
    G.cuff = form('-37,10! -20,15 0,17 20,15 38,9! 42,24 40,42! 20,49 0,51 -20,49 -40,43! -42,26', { w: [2.2, 5.8], shade: 0.8 }); G.cuffSh = blot('27,4! 24,60! 60,60! 60,0!');
    G.slit = brush('1,14,1.6 1,21,4.4 1,28,3', { rough: 0.3 }); G.band = [false, true].map((back) => F.sprite((g) => wristband(g, GLOVE.c, back), [-52, 0, 54, 62], { still: true, zoom: 1.1 })); G.sprites.push(...G.band);
  }

  /* the glove on the page: a pianist who has decided the page is a piano. x, y is on the page's edge */
  const SPAN = [[[-116, -44, 30], [-126, -22, 29], [-128, 2, 26.5], [-123, 24, 21.5]], [[-86, -58, 33], [-95, -30, 31.5], [-96, 4, 28.5], [-91, 41, 22.5]], [[-54, -62, 34], [-58, -32, 32.5], [-57, 4, 29], [-53, 47, 23]], [[-24, -53, 33], [-19, -27, 31.5], [-13, 4, 28], [-9, 35, 22]]];
  const ELBOW = [-372, -222], WRIST = [-178, -112];
  const slip = (s) => (Stage.view.side && s.mood === 'dying' ? smooth(0.14, 0.5, s.moodT) : 0);        // the last picture of a wide glass shows them without the hand on the desk, and further to the side than an arm goes: so hand and arm slip down behind the desk. 0..1
  /* where that hand is: upright on the corner of the page. Across it lies on the lower edge of their window, the little finger right beside your heart (with a left thumb: between your pockets and the candy), and it lies there flat, low: everything above the joint that bends over the edge is seen from further above. most: further right it would be in front of a mouth */
  function seat(dx, dy, z, most) {
    const v = Stage.view, q = corner(dx, dy); if (!v.side) return { x: q.x, y: q.y, out: 220 }; const x = Math.min(most, v.flip ? (v.rest - v.cx + 46 * v.z) / v.s + 68 * z : (v.rest - v.cx - 9 * v.z) / v.s + 145 * z); return { x, y: v.b + v.reach / v.s - 51 * z, out: Math.max(220, x - v.l + 30), low: true };
  }
  const MITT = () => (Stage.view.side ? 0.86 : 0.96), kidSeat = () => seat(98, 2, 0.68, -70), manSeat = () => seat(118, -6, MITT(), -56);
  const bow = (b) => b * (b < 0 ? 0.6 : 0.8), bent = (x, y, o) => { o[0] = x; o[1] = bow(y); };
  /* the hand goes down behind the edge: first the fingers come up from it, and from then on the edge is in front of them */
  function slips(g, s, deep, q, tap, fn) { const k = slip(s); if (k <= 0) { const up = Stage.view.side && s.mood === 'dying' ? smooth(0, 0.14, s.moodT) : 0; return fn(q, up ? (i) => Math.max(tap(i), up) : tap); } sill(g, () => fn({ ...q, y: q.y + deep * k }, () => 1)); }
  /* where the elbow of that arm is in the picture, so that whoever owns it can reach it from their shoulder */
  function elbow(q, s, lift) { const { x, y } = q, up = smooth(0, 1, lift || 0), c = Math.cos(-0.5 * up), n = Math.sin(-0.5 * up), b = q.low ? bow(ELBOW[1]) : ELBOW[1]; return [x - up * q.out + (ELBOW[0] * c - b * n) * s, y - up * 230 + (ELBOW[0] * n + b * c) * s]; }
  function pianist(g, q0, dx, dy, o) {
    const { x, y, low } = q0, lift = o.lift || 0, c = o.c, pl = c.plump || 0, z = o.s || 0.96, B = low ? bow : (b) => b, warp = low ? bent : undefined, edge = (a) => (low ? (Stage.view.b - y) / z : (2 - dy - 0.02 * (dx + a * z)) / z); if (lift > 0.985) return; const up = smooth(0, 1, lift), turn = -0.5 * up, here = { x: x - up * q0.out, y: y - up * 230, rot: turn, s: z };
    at(g, here.x, here.y, turn, z, () => {
      const D = SPAN.map((q, i) => Math.max(o.drum(i), clamp(lift * 2.4 - (3 - i) * 0.16))), Q = SPAN.map((q, i) => q.map(([a, b, w], j) => [a - D[i] * [0, 2, 1, -3][j], B(b) - D[i] * [0, 9, 21, 31][j] + (o.press || 0) * (j > 1 ? 4 : 0), w + pl * 0.45 * j]));
      if (lift < 0.3) { g.save(); g.beginPath(); g.moveTo(-220, edge(-220)); g.lineTo(150, edge(150)); g.lineTo(150, 110); g.lineTo(-220, 110); g.clip(); const k = 1 - lift * 3; Q.forEach((q, i) => { const d = 9 + 15 * D[i]; tube(g, q.map(([a, b, w], j) => [a + d, b + 3 + d * 0.25 + D[i] * (j > 1 ? 13 : 0), w * k * (j === 3 ? 0.92 : 1)]), c.ink, { w: [0, 0] }); }); g.restore(); }      // four shadows, further off the higher the finger
      sill(g, () => { const q = [[ELBOW[0], B(ELBOW[1]), 104], [-282, B(-172), 98], [WRIST[0], B(WRIST[1]), low ? 72 : 80]], rim = low ? [[-362, -182, 1.5], [-292, -146, 8], [-222, -112, 1.5]] : [[-362, -268, 1.5], [-292, -224, 7], [-222, -176, 1.5]]; if (o.sleeve) sleeve(g, q, o.sleeve, rim); else if (low) tube(g, [[-520, -150, 104]].concat(q), C.deep, { w: [4, 6], ink: c.ink, round: 1, inside: (h) => tube(h, [[-540, -110, 90]].concat(q.map(([a, b, w]) => [a, b + w * 0.42, w * 0.9])), c.ink, { w: [0, 0] }) }); else { tube(g, q, c.ink, { w: [2, 3], ink: c.ink, round: 1 }); line(g, rim, C.deep); } }, here);      // low: black in a black hall is no arm, so the light lies on it
      G.span.draw(g, c.fill, c.ink, warp); G.span.within(g, () => G.spanSh.fill(g, c.shade, warp), warp); G.spanLn.fill(g, c.ink, warp);
      for (const [a, b, w] of [[-109, -38, 6], [-76, -40, 7], [-39, -40, 14]]) line(g, [[a, B(b), 0.6], [a, B(-24), w]], c.ink);        // where two fingers part it is dark
      for (let i = 0; i < 4; i++) limb(g, Q[i], c, { turn, grow: 0.34, w: [2.4, 6] });
      at(g, WRIST[0] + 4, B(WRIST[1]) + 3, low ? 2 : 2.2, low ? 1 : 1.1, () => { G.cuff.draw(g, c.fill, c.ink); G.cuff.within(g, () => G.cuffSh.fill(g, c.shade)); });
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
     s.flood 0..1. The whole fight is ink on bone. In the last quarter of her health (up to 0.3) one single thing gets its colour back, and quietly: the evening behind the window, from the roofs up. After that nothing, until the
     last blow: then all the rest of it at once, out of her face and over everything.
     BW and FULL are what she is drawn with (P), HUE what the room is painted with.
     Her hair is black and stays black: the gold comet is the Maestro's, and when he has gone home nothing of him may be left on her head */
  const BW = { cup: PAPER, stick: PAPER, tie: PAPER, stud: PAPER, cloth: '#2e2723', trim: PAPER, shine: PAPER, skin: PAPER, shade: INK, white: PAPER, tongue: PAPER, wire: INK, rim: null, room: 'room' };
  const FULL = { cup: C.hot, stick: C.accent, tie: C.hot, stud: C.accent, cloth: C.deep, trim: C.pale, shine: C.pale, skin: C.pale, shade: C.deep, white: C.pale, tongue: C.hot, wire: INK, rim: C.accent, room: 'color' };
  /* DIM is what stands in the dark of the room, FAR what stands outside in the evening: thinned ink, and still black to whoever prints this in one colour */
  const DIM = '#2b2421', DULL = '#3d3530', FAR = '#6a6055', STORM = '#4a4139', HUE = { room: { sky: PAPER, haze: FAR, storm: STORM, lamp: PAPER, dim: DIM, dull: DULL, wood: DIM, rim: PAPER, paper: '#a99e89', write: INK, strike: INK, cloth: DIM, fold: PAPER, tooth: PAPER, brass: DULL, bass: '#564b42' } };
  HUE.dusk = Object.assign({}, HUE.room, { sky: '#c9292b', haze: '#6d1820' });
  HUE.color = { sky: C.accent, haze: C.hot, storm: C.deep, lamp: C.pale, dim: '#2a1140', dull: C.deep, wood: '#6d1524', rim: C.pale, paper: '#d3c49f', write: INK, strike: C.hot, cloth: C.hot, fold: INK, tooth: C.pale, brass: '#8a5c10', bass: '#a8231f' };
  const soaked = (s) => clamp(((s.flood || 0) - 0.36) / 0.6), dusky = (s) => smooth(0.02, 0.27, s.flood || 0), FACE = [-34, -196];
  /* draw(P) in ink, and again in colour as far as it has burst out of her. Only while it runs is anything drawn twice. Somebody with a tiny canvas only wants to know what will be needed: with the last blow that is both */
  function bleed(g, s, draw) {
    const k = soaked(s); if (k < 1) draw(BW); if (k <= 0) return; if (k >= 1) return draw(FULL);
    g.save(); g.translate(FACE[0], FACE[1]); R.wet.clip(g, (x, y, o) => { const z = 0.3 + 7.4 * k * (0.35 + 0.65 * k); o[0] = x * z; o[1] = y * z; }); g.translate(-FACE[0], -FACE[1]); draw(FULL); g.restore();
  }

  /* ================================================================ THE MUSIC ROOM
     Late, and everybody else has gone home. Three depths. Outside, the evening behind a town, five telephone wires and some birds, who are sight-reading. Inside, on that side, nothing but the frame of the window. On her other side the room
     goes on into the dark, and there they all stand and hang: a double bass with a hat on, who takes the lesson when nobody else can (SUB), a tuba that somebody lives in, a piano that shows its teeth, a metronome that has never been switched off, and the
     list of who sat in the first chair before her. One lamp hangs over them. H: the colours, see HUE */
  const say = (g, str, x, y, size, rot, col, font = 'Hand') => at(g, x, y, rot, 1, () => { g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const poly = (str, o) => blot(str, Object.assign({ rough: 1, step: 7 }, o));
  const wire = (i, x) => -216 + i * 24 + 30 * Math.cos(x / 210) - 30 - x * 0.07;
  /* where things stand on her other side, for every width of window: a phone held upright sees 385 to the side or 284, across it is 224. What does not fit is not there */
  const PLACE = (v) => {
    // the list hangs between the rule and the candy counter and above her little finger, or nobody gets to read who was first chair before her
    const low = Math.max(0, v.t + 340); if (v.r > 330) return { bass: [343, -62 + low * 0.7, 0.8], list: v.s < 0.47 ? [224, -267, 0.5] : [214 - low * 0.4, -278 + low * 0.8, 0.62 - low * 0.0025], tuba: [300, -262 + low * 0.6, 0.8], piano: 286, tick: [306, -101, 0.74] };
    return v.r > 268 ? { bass: [v.r - 24, 10, 0.95], tuba: [178, -296, 0.92] } : { tuba: [160, v.t + 58, 0.84] };      // (across the page begins at 216)
  };
  const WINDOW = '-470,-96! -470,-520! -40,-520! 20,-430 46,-330 30,-230 -10,-150 -30,-96!';
  function paintRoom(g, v, H) {
    seed(131000); g.fillStyle = INK; g.fillRect(-500, -520, 1000, 1500); const ink = (list, color, o) => { for (const q of list) brush(q, Object.assign({ rough: 1.4, step: 7 }, o)).fill(g, color); };
    // ---- outside. That much hair needs light behind it, and the light is in the lower half of the sky: above it the night comes down, in rags
    g.save(); poly('-500,20! -500,-520! -40,-520! 20,-430 46,-330 30,-230 -10,-150 -30,20!', { rough: 2 }).clip(g); g.fillStyle = H.sky; g.fillRect(-500, -520, 560, 540);
    ink(['-470,-282,2 -330,-272,15 -190,-284,9 -60,-276,1', '-460,-246,1 -390,-250,9 -290,-243,3', '-240,-236,1 -130,-246,12 -20,-238,3'], H.haze, { rough: 2.4, dry: 0.34, step: 6 });
    poly('-500,-540! 80,-540! 80,-330 20,-318 -40,-336 -96,-316 -150,-330 -210,-308 -262,-326 -322,-302 -380,-322 -430,-304 -500,-318!', { rough: 2.6 }).fill(g, H.storm); feather('70,-330 20,-320 -40,-336 -96,-318 -150,-330 -210,-310 -262,-326 -322,-304 -380,-322 -430,-306 -490,-318', { n: 58, len: [12, 52], w: 10, dir: 2, flat: 1 }).fill(g, H.storm);
    hatch('-500,-540! 80,-540! 80,-352! -80,-356! -210,-340! -360,-344! -500,-338!', { a: -0.26, s: 7, w: 5.4, fray: 46, bow: 3 }).fill(g, INK);
    // the town. Somebody is still awake in it, and somebody is not
    poly('-500,20! -500,-142! -476,-142! -470,-164! -446,-180! -424,-162! -422,-138! -392,-138! -390,-176! -376,-176! -376,-150! -352,-168! -326,-148! -326,-128! -300,-128! -298,-152! -268,-172! -238,-152! -236,-124! -214,-126! -214,-196! -206,-232! -198,-196! -196,-126! -168,-130! -144,-150! -118,-130! -60,-122! 40,-128! 40,20!', { rough: 1 }).fill(g, H.haze);
    for (const [x, y] of [[-450, -156], [-356, -146], [-274, -146], [-262, -146], [-144, -132]]) { g.fillStyle = H.sky; g.fillRect(x, y, 6, 9); }
    ink(['-500,-118,18 -300,-106,20 -100,-112,16 60,-108,20'], INK, { rough: 3 }); g.fillStyle = INK; g.fillRect(-500, -106, 560, 130);
    // the post the wires come from
    ink(['-352,-420,8 -350,-200,11 -354,24,14', '-384,-262,6 -352,-268,8 -318,-262,5'], INK, { rough: 1.1 }); for (const x of [-378, -326]) poly(`${x - 5},-266! ${x - 6},-280 ${x},-286 ${x + 6},-280 ${x + 5},-266!`, { rough: 0.4, step: 4 }).fill(g, INK);
    g.restore();
    // the window is tall and old. Its frame, and where the light ends
    ink(['-470,-312,9 -200,-298,8 60,-304,9', '-262,-520,10 -264,-300,9 -260,-90,10'], INK, { rough: 1.2 }); ink(['-470,-307.4,1 -380,-303,2 -270,-298,1'], H.sky, { rough: 0.6 });
    ink(['-40,-540,16 20,-430,14 46,-330,14 30,-230,14 -10,-150,14 -32,20,16'], INK, { rough: 1.6 }); feather('0,-540 44,-430 50,-330 32,-230 -8,-150 -34,-90', { n: 46, len: [14, 54], w: 11, dir: Math.PI - 0.16, flat: 1 }).fill(g, INK);
    // ---- inside, where it is dark
    const Q = PLACE(v); paintDark(g, v, H, Q, ink);
    // the desk
    seed(131800); g.fillStyle = INK; g.fillRect(-500, 2, 1000, v.b + 20); brush('-480,4,4 -260,2,6 -60,3,4 180,2,5.6 480,4,4', { rough: 1.1, step: 8 }).fill(g, H.rim);
  }
  function paintDark(g, v, H, Q, ink) {
    seed(131200); const right = Math.min(420, v.r + 30);
    // what the lamp leaves on the wall: a cone that is combed out at its edges, and the boards of the wall in it
    const X = v.r > 330 ? 312 : v.r - 40, L0 = X - 116, R0 = X + 130; poly(`${X - 24},-540! ${X + 24},-540! ${R0},20! ${L0},20!`, { rough: 2 }).fill(g, H.dim); feather(`${X - 24},-540 ${X - 58},-330 ${X - 88},-150 ${L0},10`, { n: 40, len: [10, 52], w: 9, dir: 2.3, flat: 1 }).fill(g, H.dim);
    for (let x = L0 - 40, i = 0; x < right + 20; x += 46, i++) ink([`${x},-520,2 ${x + 3},-260,${3 + (i % 3)} ${x - 2},0,2.4`], INK, { rough: 1 });
    hatch(`${X - 130},20! ${X - 60},-200! ${X - 20},-220! ${X - 40},20!`, { a: 1.25, s: 8, w: 4, fray: 40, dash: 70 }).fill(g, INK);
    if (Q.tuba) tuba(g, H, ...Q.tuba); if (Q.bass) bassist(g, H, ...Q.bass); if (Q.list) list(g, H, ...Q.list); if (Q.piano) piano(g, H, Q.piano, right);
  }
  /* who takes the lesson when nobody else can. 0,0 is on the floor behind the desk, the crown of the hat is 336 higher */
  function bassist(g, H, x, y, k) { at(g, x, y, 0.02, k, () => {
    const body = '-8,-207! -24,-204 -44,-190 -56,-164 -55,-134 -44,-112! -36,-94 -40,-72! -56,-54 -66,-20 -64,30! 64,30! 66,-20 56,-54 40,-72! 36,-94 44,-112! 55,-134 56,-164 44,-190 24,-204 8,-207!', b = form(body, { w: [5, 9], rough: 0.9, step: 6 });
    b.draw(g, H.bass, INK); b.within(g, () => { poly('30,-230! 42,-180 36,-140 20,-104 22,-74 38,-34 34,40! 80,40! 80,-230!').fill(g, INK); feather('34,-204 42,-170 36,-134 21,-102 23,-74 36,-40 36,10', { n: 26, len: [8, 34], w: 7, dir: Math.PI - 0.2, flat: 1 }).fill(g, INK); hatch('-20,-220! 30,-210! 30,-150! 0,-120! -24,-150!', { a: 1.4, s: 6, w: 2, fray: 16 }).fill(g, INK); });
    ink2(g, ['-20,-203,.8 -42,-190,3 -53,-163,4.4 -52,-134,1.2', '-38,-74,.8 -54,-54,3.4 -63,-20,1'], H.rim);
    for (const d of [-1, 1]) brush(`${d * 27},-118,2.4 ${d * 21},-124,3.4 ${d * 18},-112,4.6 ${d * 23},-96,5.4 ${d * 27},-80,4.6 ${d * 23},-70,3.4 ${d * 17},-76,2.4`, { rough: 0.4 }).fill(g, INK);
    poly('-6,-300! 6,-300! 7.6,-200! 9,-120! -9,-120! -7.6,-200!', { rough: 0.5 }).fill(g, INK); for (const x of [-3.6, 0, 3.6]) ink2(g, [`${x},-296,.8 ${x * 1.2},-180,${x < 0 ? 2 : 1.3} ${x * 1.6},-20,.8`], x < 0 ? H.rim : H.dull);
    // the head: a scroll with pegs for ears. Somebody has lent it a hat, and a pair of glasses
    for (const [px, py] of [[-25, -300], [25, -304], [-23, -284], [24, -287]]) { line(g, [[0, py, 5], [px, py, 5]], INK); dot(g, px, py, 7.4, 6, INK); dot(g, px - 0.6, py - 0.8, 4.6, 3.4, H.dull); }
    form('-10,-284! -15,-304 -16,-322 0,-332 16,-322 15,-304 10,-284!', { w: [3, 5], rough: 0.5 }).draw(g, H.dull, INK); poly('4,-336! 3,-310 6,-282! 30,-280! 30,-340!', { rough: 0.6 }).fill(g, INK); ink2(g, ['-9,-286,.6 -14,-304,2 -14,-318,.6'], H.rim);
    for (const d of [-8.4, 8.4]) { dot(g, d, -306, 9, 8.6, INK); dot(g, d, -306, 6.8, 6.4, H.lamp); dot(g, d + 1.6, -305, 5.6, 5.4, INK); }
    form('-30,-318! -17,-322! -17,-341 0,-347 17,-341 17,-322! 30,-318! 16,-312 -16,-312', { w: [3, 5], rough: 0.5 }).draw(g, INK, INK); ink2(g, ['-29,-317,.8 -14,-313.4,2.6 6,-312.6,.8', '-15,-326,.8 -15,-338,2.4 -6,-344,.8'], H.rim); brush('-16,-324,3 0,-321.6,3 16,-324,3', { rough: 0.3 }).fill(g, H.dull);
    // and a sign round its neck
    line(g, [[-7, -232, 1.2], [-18, -190, 1.8], [-22, -166, 1.2]], H.paper, KEEP); line(g, [[8, -232, 1.2], [20, -192, 1.8], [25, -168, 1.2]], H.paper, KEEP); at(g, 3, -150, -0.05, 1, () => { form('-31,-17! 30,-18! 31,16! -30,18!', { w: [3, 6], rough: 0.9 }).draw(g, H.paper, INK); say(g, 'SUB', 0, 1.6, 27, 0, H.write, 'Thick'); });
  }); }
  const ink2 = (g, list, color) => { for (const q of list) brush(q, { rough: 0.6, step: 5 }).fill(g, color); };
  /* it hangs on the wall by its own tubes, and the bell looks at you. Who lives in it: see lodger */
  function tuba(g, H, x, y, k) { at(g, x, y, 0, k, () => {
    for (const [a, b, r, w] of [[26, 30, 34, 13], [20, 40, 20, 10]]) for (const [e, c] of [[6, INK], [0, H.brass], [-w * 0.62, INK]]) { g.lineWidth = w + e; g.strokeStyle = c; g.beginPath(); g.ellipse(a, b, r, r * 1.16, 0.2, 0, TAU); g.stroke(); }
    for (const a of [10, 22, 34]) { brush(`${a},60,6 ${a + 2},92,7`, { rough: 0.5 }).fill(g, INK); brush(`${a},62,2 ${a + 1.6},88,2.6`, { rough: 0.5 }).fill(g, H.brass); }
    form('-46,0 -32,-33 0,-46 32,-33 46,0 32,33 0,46 -32,33', { w: [3, 7], rough: 0.9 }).draw(g, H.brass, INK); dot(g, 1, 1, 37, 37, INK); hatch('-48,0! -32,-34! 0,-48! 32,-34! 48,0! 20,20! 0,48!', { a: 0.7, s: 5, w: 1.6, fray: 8 }).fill(g, INK);
    brush('-35,27,1 -44,6,4.4 -40,-18,5.4 -26,-36,4 -6,-43,1', { rough: 0.7 }).fill(g, H.rim); brush('-24,24,.6 -32,4,2 -27,-16,.6', { rough: 0.5 }).fill(g, H.brass); brush('22,38,.6 36,24,2.4 43,4,.6', { rough: 0.5 }).fill(g, H.dull);
  }); }
  /* who sat there before her, and how that went */
  function list(g, H, x, y, k) { at(g, x, y, 0.045, k, () => {
    poly('-50,-86! 62,-88! 64,104! -48,100!').fill(g, INK); form('-55,-94! -20,-93 10,-95 55,-94! 56,40 54,94! 20,92 -12,95 -56,93!', { w: [2, 5], rough: 1.5 }).draw(g, H.paper, INK); poly('40,98! 57,70! 60,98!').fill(g, INK); poly('40,96! 54,72! 41,75!').fill(g, H.dull); dot(g, 0, -87, 5.4, 5.4, INK); dot(g, -1, -88, 2.6, 2.6, H.paper);
    say(g, 'FIRST', 0, -67, 24, 0, H.strike, 'Thick'); say(g, 'CHAIR', 0, -44, 24, 0, H.strike, 'Thick'); ['Dana', 'Ben', 'Priya', 'other Ben'].forEach((n, i) => { say(g, n, 0, -18 + i * 22, 21, 0.02, H.write); brush(`${-15 - n.length * 4},${-15 + i * 22},1.4 0,${-19 + i * 22},4.6 ${15 + n.length * 4},${-16 + i * 22},1.4`, { rough: 0.8 }).fill(g, H.strike); });
    say(g, 'Viola', -3, 74, 27, -0.05, H.write); brush('-33,87,1 0,85,3.4 30,88,1', { rough: 0.5 }).fill(g, H.write);
  }); }
  /* it has been waiting for somebody to sit down. x0: the corner of its mouth */
  function piano(g, H, x0, x1) {
    poly(`${x0 + 2},30! ${x0 - 2},-98! ${x0 + 18},-108! ${x1 + 30},-116! ${x1 + 30},30!`, { rough: 1 }).fill(g, INK); brush(`${x0 + 2},-99,1 ${x0 + 50},-107,3.4 ${x1 + 20},-114,2`, { rough: 0.8 }).fill(g, H.rim); hatch(`${x0 + 8},-96! ${x1 + 20},-106! ${x1 + 20},-74! ${x0 + 10},-70!`, { a: 0.1, s: 6, w: 2, fray: 20, dash: 50 }).fill(g, H.dull);
    const n = Math.ceil((x1 + 20 - x0) / 11), up = (x) => -70 + 7 * Math.sin((x - x0) / (x1 - x0) * 2.4), lo = (x) => -42 + 13 * Math.sin((x - x0) / (x1 - x0) * 2.2); g.fillStyle = H.tooth; for (let i = 0; i < n; i++) { const a = x0 + 9 + i * 11, b = a + 9.6; g.beginPath(); g.moveTo(a, up(a)); g.lineTo(b, up(b)); g.lineTo(b, lo(b) - (i ? 0 : 5)); g.lineTo(a, lo(a) - (i ? 0 : 9)); g.fill(); }
    g.fillStyle = INK; for (let i = 1; i < n; i++) if ('110111011011101'[i % 14] === '1') { const a = x0 + 8.2 + i * 11; g.fillRect(a - 3, up(a) - 2, 6, 17); }
    brush(`${x0 + 4},-52,1 ${x0 + 8},-38,3 ${x0 + 40},-24,4 ${x1 + 20},-22,3`, { rough: 0.8 }).fill(g, H.rim); hatch(`${x0 + 8},-18! ${x1 + 20},-16! ${x1 + 20},4! ${x0 + 8},4!`, { a: 0.05, s: 6, w: 1.6, fray: 30, dash: 40 }).fill(g, H.dull);
  }
  /* birds: [x, wire, facing] */
  const FLOCK = [[-219, 4, 1], [-285, 2, 1], [-322, 3, 1], [-352, 1, -1]];
  function classroom(g, t, s) {
    const b = tempo(t), calm = s.calm ? 0.25 : 1, scare = R.scare(t, 'rattled dread hurt attack dying roar'.includes(s.mood) ? 1 : 0), hum = (x) => Math.sin(x * 0.05 + t * 7) * (1 + 2.6 * b.hit * calm), Q = PLACE(Stage.view);
    if (s.flood > 0.01 && L.dusk.dirty) L.dusk.paint(); else if (s.flood > 0.03 && L.color.dirty) L.color.paint();      // one at a time, and long before anybody needs the second one
    bleed(g, s, (P) => {
      const k = P === BW ? dusky(s) : 0; if (k < 1 || L.dusk.dirty) lay(g, L[P.room]);
      if (k > 0 && !(L.dusk.dirty && g.canvas.width > 16)) { g.save(); if (k < 1) { const Y = lerp(-90, -350, k); g.beginPath(); g.moveTo(-520, 40); R.zag.forEach((z, i) => { const x = -520 + i * 54; g.lineTo(x, Y + z); g.lineTo(x + 54, Y + z - 10); }); g.lineTo(560, 40); g.closePath(); g.clip(); } lay(g, L.dusk); g.restore(); }
      for (let i = 0; i < 5; i++) line(g, [0, 1, 2, 3, 4, 5, 6].map((k) => { const x = lerp(-460, 90, k / 6); return [x, wire(i, x) + hum(x + i * 30), 2.6 + 0.8 * Math.sin(k * 1.3 + i)]; }), P.wire);
      FLOCK.forEach(([x0, w, d], i) => { if ((i === 1 && V.out) || (!i && tight() < -14)) return; const x = x0 - tight() * 0.7; const turn = ((b.n + i * 3) % 8 + 8) % 8, hop = turn < 2 ? Math.sin(b.p * Math.PI) * 11 * calm : 0, fly = clamp(scare * 1.7 - i * 0.16), y = wire(w, x) + hum(x + w * 30) - hop - fly * fly * (170 + i * 30), X = x + fly * fly * (x > -200 ? 90 : -120); if (y > Stage.view.t - 40) at(g, X, y, fly * d * -0.4 + (turn < 2 ? Math.sin(b.p * Math.PI) * 0.14 * d : 0), 1.3, () => { g.scale(d, 1); bird(g, t, { fly: fly > 0.04 ? 1 : 0, sing: turn < 2 ? Math.sin(b.p * Math.PI) : 0, look: 0, rim: P.rim }); }); });
      lodger(g, t, Q.tuba, P); if (Q.tick) tick(g, t, s, b, Q.tick, P);
    });
  }
  /* two eyes in the tuba. They come when it is quiet, look at the page like everybody else, and a loud noise is enough */
  function lodger(g, t, q, P) {
    const c = (t + 2) % 9.6, shy = clamp(R.scare.now * 2), open = (1 - shy) * smooth(0.6, 0.8, c) * (1 - smooth(8.8, 8.95, c)) * (c % 3.7 < 0.13 ? 0.08 : 1); if (open < 0.05) return; const lx = clamp(Math.sin(t * 0.43) * 3, -1, 1) * 2.4;
    for (const d of [-10, 10]) { dot(g, q[0] + d + 1, q[1] + 3, 7.2, 7.2 * open, P.trim); dot(g, q[0] + d + 1 + lx, q[1] + 4.6, 3, 3.6 * open, INK); }
  }
  /* sixty beats a minute since September: whatever everybody here lives on, this one says it out loud */
  function tick(g, t, s, b, [x, y, k], P) {
    const a = (b.n & 1 ? 1 : -1) * Math.cos(b.p * Math.PI) * 0.46 * (s.calm ? 0.6 : 1); at(g, x, y, 0, k, () => {
      R.metro[P === BW ? 0 : 1].draw(g); at(g, 0, -12, a, 1, () => { line(g, [[0, 0, 4.4], [0, -62, 3.4]], INK); line(g, [[0, 0, 2], [0, -62, 1.6]], P.trim, 2); g.fillStyle = INK; g.fillRect(-6.4, -47, 12.8, 11); g.fillStyle = P.stick; g.fillRect(-4.4, -45, 8.8, 7); });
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
       hand   wrist x y turn, fing see glove(), elbow         stick length of the baton, aim, snap 0..1 it breaks and the end flies off, limp 0..1 it is ashamed, tuck 0 in her hand .. 1 behind her headphones
       hair   how far the comet lifts      cans  the headphones jump      askew they have been knocked off      gloom shadow over the brow
       conduct 0..1      over the arm comes out over the page      sink, tear, sweat, drum      cross 0..1 looks at her own nose
       vise   0..1 the headphones close in      gnaw  0..1 the baton, for her nerves */
  const HAND = {
    hold: HOLD,
    stub: { f: [HOLD.f[0], [-0.06, 0.02, 1, 0], [0.28, 0.02, 1, 0], [0.76, 0.04, 1.05, 0]], t: HOLD.t },      // three of them are horrified, and two still hold what is left of the stick
    burst: { f: [[-0.62, 0.12, 1, 0], [-0.2, 0.06, 1, 0], [0.24, 0, 1, 0], [0.72, 0.04, 1.05, 0]], t: [-1.15, 0.2, 1] },
    clamp: { f: [[-0.4, -0.3, 0.96, 0], [-0.16, -0.34, 1, 0], [0.08, -0.34, 1, 0], [0.34, -0.3, 1, 0]], t: [-0.75, -0.3, 1] },
    limp: { f: [HOLD.f[0], [0.05, -0.5, 0.9, 0.3], [0.3, -0.46, 0.9, 0.3], [0.6, -0.36, 0.95, 0.2]], t: HOLD.t },
    pardon: { f: [HOLD.f[0], [0.1, -0.16, 0.98, 0], [0.36, -0.2, 0.96, 0], [0.78, -0.05, 1.02, 0]], t: HOLD.t },
    rub: (k) => ({ f: [[-0.95, -0.72 + 0.05 * k, 0.86, 0], HOLD.f[1], HOLD.f[2], HOLD.f[3]], t: [-0.9 + 0.07 * k, -0.05, 1] }),      // thumb on finger, round and round: the smallest viola in the world
  };
  HAND.stab = { f: [[-0.24, 0.04, 0.92, 0], [0.02, 0, 1, 0.8], [0.14, 0, 1, 0.86], [0.3, 0, 1, 0.9]], t: [-0.62, 0.5, 1] };       // seen from the back, the index finger along the stick
  HAND.grit = { f: [HOLD.f[0], [0.3, 0, 1, 1.05], [0.36, 0, 1, 1.02], [0.42, 0, 1, 1]], t: HOLD.t };       // and now the little one is not raised any more
  const SMIRK = { w: 19, l: 5, r: -7, top: -1, open: 1.6, key: 0, low: 0, grit: 0, skew: 0.4 };
  const KID = {
    idle: {
      x: 0, y: 0, turn: -0.06, size: 1, neck: 0, lid: [0.46, 0.38], low: [0, 0.17], ang: 0.08, iris: 0.5, wince: 0, brow: [[4, -0.1], [15, -0.34]],
      mouth: SMIRK, tongue: 0, hand: [194, -96, -0.12], fing: HAND.hold, side: 1, elbow: [250, 26], stick: 0.82, aim: -0.42, snap: 0, limp: 0, hair: 0, cans: 0, askew: 0, gloom: 0, conduct: 1, over: 0,
      sink: 0, tear: 0, sweat: 0, drum: 1, shoulders: 0, lead: [0, 0, 0], rub: 0, tuck: 0, vise: 0, gnaw: 0, cross: 0, sway: 1,
    },
    /* the world's smallest violin. she owns a normal one, but this is for you. halfway through she looks whether you are crying yet */
    smug: (mt, t) => { const k = Math.sin(t * 11), sw = Math.sin(t * 2.7), peek = smooth(0.95, 1.08, mt) * (1 - smooth(1.55, 1.7, mt)); return { x: 3 + 5 * sw, y: -5 + 3 * Math.abs(sw), turn: 0.13 + 0.05 * sw, neck: 9, lid: [1, lerp(1, 0.24, peek)], low: [0.1, 0.26], iris: 0.46, lead: [0.1, 0.9, 0.7], brow: [[15 + 3 * sw, -0.3], [18 + 9 * peek, -0.4 - 0.2 * peek]], mouth: { w: 25 + 2 * peek, l: 1 - 3 * sw, r: -15, top: 4, open: 1.8, key: 0, low: 0, grit: 0, skew: 0.7 }, hand: [204 + 2 * k, -58 + 3 * sw, -0.36 + 0.03 * k], fing: HAND.rub(k), elbow: [252, 44], tuck: 1, conduct: 0, drum: 0, rub: 1, shoulders: -3 * Math.abs(sw) }; },
    /* one and two and. the stick keeps time against her own headphones */
    think: (mt, t) => { const u = (mt * 2.1) % 1, tok = Math.pow(1 - Math.min(1, Math.abs(u - 0.1) * 6), 2) * (u < 0.27 ? 1 : 0), n = Math.floor(mt * 2.1) % 4, up = Math.sin(clamp((u - 0.1) / 0.8) * Math.PI); return { x: -3, y: -2 * up, turn: 0.1 - 0.025 * tok, neck: 4, lid: [0.12, 0.2], ang: -0.12, iris: 0.44, lead: [0.62 - 0.24 * (n & 1), -0.62, 1], brow: [[19, -0.34], [3 - 2 * tok, 0.28]], mouth: { w: [10, 15, 11, 17][n], l: 1, r: [1, -2, 0, -3][n], top: -1, open: 3 + [12, 7, 14, 5][n] * up, key: 0, low: 0, grit: 0, skew: 0.2 }, hand: [188 + 5 * up, -92 - 3 * up, -0.4 + 0.05 * up], elbow: [250, 20], stick: 0.66, aim: -0.76 + 0.17 * up, cans: 0.16 * tok, conduct: 0, drum: 2 }; },
    /* a wrong note. in HER hall */
    rattled: (mt, t) => { const j = Math.exp(-mt * 5), q = Math.sin(t * 34); return { x: q * (1.6 + 4 * j) - 5 * j, y: 4 - 10 * j, turn: 0.02 - 0.1 * j, neck: 13 + 10 * j, lid: [0, 0], low: [0, 0], ang: -0.3, iris: 0.2 - 0.04 * j, brow: [[24 + 7 * j, -0.6], [27 + 7 * j, -0.7]], mouth: { w: 25 + q * 1.2, l: 10, r: 8, top: 0, open: 19 + 8 * j + Math.sin(t * 30) * 2.4, key: 8, low: 7, grit: 0.8, skew: 0.12 * q }, hand: [206 + Math.sin(t * 36) * 2.6, -98 - 14 * j, 0.1 + 0.12 * j], fing: HAND.stub, stick: 0.8, aim: -0.3, snap: clamp(mt * 1.4), hair: 0.5 + 0.4 * j, cans: 0.5 + 0.5 * j, conduct: 0, drum: 0, sweat: 1, shoulders: -10 * j - 4 }; },
    /* perfect pitch, noise cancelling, and nothing to be done about it */
    hurt: (mt, t, s) => { const f = kidHit(mt, s), hold = 0.34 + 0.24 * f, u = Math.max(0, mt - hold), w = u ? Math.cos(u * 21) * Math.exp(-u * 6) : 1 + 0.12 * Math.exp(-mt * 9) * Math.cos(mt * 62), z = 1 - smooth(hold, hold + 0.1, mt), ring = Stage.calm ? 0 : Math.sin(t * 58) * z, gid = smooth(0.1, 0.25, u) * (1 - smooth(0.7, 1, u)); return {
      x: -6 - 6 * f + ring * 1.6 + 5 * gid * Math.sin(t * 7), y: 6 - 7 * z, turn: -0.08 - 0.05 * f + 0.1 * gid * Math.sin(t * 7 + 1), neck: 18 * f * z, vise: (0.62 + 0.42 * f) * w * (w < 0 ? 0.4 : 1), lid: [lerp(0.5, -0.05, z), lerp(0.16, -0.05, z)], low: [0, 0], ang: -0.3, iris: 0.2 + 0.04 * ring,
      lead: [gid * Math.cos(t * 11) * 0.8, lerp(gid * Math.sin(t * 11) * 0.8, -0.1, z), 0.9], brow: [[30, -0.8], [32, -0.8]], mouth: z > 0.5 ? { w: 19 + ring, l: 8, r: 8, top: -9, open: 27 + 15 * f + 2 * ring, key: 10, low: 0, grit: 0, skew: 0 } : { w: 21, l: 6, r: -2, top: 3, open: 9 + 3 * gid, key: 7, low: 0, grit: 1 - gid * 0.6, skew: 0.5 },
      tongue: z, hand: [206 + ring * 2, -112, 0.2], fing: HAND.burst, elbow: [246, 0], stick: 0, hair: 0.45 + 0.5 * f * z, cans: 0, conduct: 0, drum: 0, shoulders: -8 * z }; },
    /* she is an artist. artists do not bite their nails */
    dread: (mt, t) => ({ x: -10, y: 2 + 5 * smooth(0, 1, mt), turn: -0.03 + Math.sin(t * 40) * 0.012, neck: 4 - 14 * smooth(0, 1, mt), size: 1.03, lid: [-0.05, -0.05], low: [0, 0], ang: -0.35, iris: 0.24 - 0.05 * smooth(0, 1, mt), brow: [[24, -0.7], [26, -0.75]], mouth: { w: 21, l: 13, r: 13, top: -4, open: 27, key: 0, low: 0, grit: 0, skew: 0 }, gnaw: 1, hand: [166 + Math.sin(t * 40) * 2, -56, -0.8], fing: HAND.grit, elbow: [244, 6], stick: 0.86, aim: -1.55, hair: 0.3, conduct: 0, drum: 0, sweat: 1, shoulders: -10 }),
    /* the smile has more keys in it than a person's smile should */
    windup: (mt, t) => { const k = smooth(0, 1.1, mt), j = smooth(0.2, 1, mt) * (Stage.calm ? 0 : 1); return { x: -4, y: 12 + 4 * k, turn: 0.03 - 0.04 * k, size: 1.04 + 0.07 * k, neck: -6, lid: [0.44, 0.44], low: [0.2, 0.2], ang: 0.5, iris: lerp(0.4, 0.27, k), gloom: smooth(0, 0.6, mt), brow: [[-3, 0.6], [-3, 0.6]], mouth: { w: 41 + 8 * k, l: -14 - 4 * k, r: -17 - 5 * k, top: 4, open: 26 + 4 * k, key: 14, low: 0, grit: 1, skew: 0 }, hand: [204 + 6 * k + Math.sin(t * 45) * 2.2 * j, -118 - 20 * k + F.below(-118 - 20 * k, 243) + Math.sin(t * 41) * 2.2 * j, 0.06 + 0.1 * k], elbow: [252, 16], stick: 0.9, aim: -0.2 + 0.14 * k + Math.sin(t * 39) * 0.03 * j, hair: 0.8 * k, conduct: 0, drum: 0, shoulders: -11 * k }; },
    attack: (mt, t) => { const buzz = mt > 0.35 && !Stage.calm ? Math.sin(mt * 70) * Math.exp(-(mt - 0.35) * 9) : 0; return { x: track(mt, [[0, 0], [0.26, 10], [0.33, -16, true], [0.8, -12], [1.05, 0]]), y: track(mt, [[0, 12], [0.26, -16], [0.33, 28, true], [0.8, 24], [1.05, 2]]), size: track(mt, [[0, 1.08], [0.26, 1], [0.33, 1.16, true], [0.8, 1.14], [1.05, 1]]), turn: track(mt, [[0, 0.02], [0.26, 0.18], [0.33, -0.13, true], [0.8, -0.1], [1.05, 0]]), neck: track(mt, [[0, 0], [0.26, 26], [0.33, -10, true], [1, 0]]), lid: [0.04, 0.04], ang: 0.5, iris: 0.26, lead: [-0.1, 1, 0.8], brow: [[4, 0.5], [4, 0.5]], mouth: { w: 42, l: -8, r: -12, top: -2, open: track(mt, [[0, 26], [0.33, 48, true], [0.8, 40], [1, 20]]), key: 13, low: 7, grit: 0, skew: 0 }, tongue: 1,
      hand: track(mt, [[0, [210, -138 + F.below(-138, 243), 0.16]], [0.14, [214, -170 + F.below(-138, 243), 0.34]], [0.26, [206, -188, 0.42]], [0.33, [117, -89, -2.86], true], [0.8, [119, -85, -2.82]], [0.9, [190, -70, -1.2]], [1.1, [202, -96, -0.12]]]), side: track(mt, [[0.26, 1], [0.33, -1, true], [0.8, -1], [0.9, 1]]), fing: F.mix(HOLD, HAND.stab, track(mt, [[0.26, 0], [0.33, 1, true], [0.8, 1], [0.9, 0]])), elbow: track(mt, [[0.14, [256, 0]], [0.26, [258, -20]], [0.33, [240, -212], true], [0.8, [240, -206]], [1.1, [250, 26]]]), stick: 0.86, aim: track(mt, [[0, -0.06], [0.26, 0.62], [0.33, -2.56, true], [0.8, -2.5], [0.9, -1.5], [1.1, -0.42]]) + buzz * 0.09, hair: 0.8, conduct: 0, drum: 0, over: mt > 0.29 && mt < 0.88 ? 1 : 0, shoulders: -8 }; },
    /* it comes in bars of three and a breath */
    roar: (mt, t) => { const q = (mt * 1.35) % 1, ha = q < 0.72 ? Math.abs(Math.sin(q / 0.72 * Math.PI * 3)) : 0, inn = q >= 0.72 ? Math.sin((q - 0.72) / 0.28 * Math.PI) : 0; return { x: 4 + 3 * inn, y: -6 - 7 * inn + 6 * ha, turn: 0.2 + 0.07 * inn - 0.06 * ha, size: 1.03, neck: 10 + 12 * inn, lid: [1, 1], low: [0.2, 0.2], brow: [[20 + 5 * inn, -0.5], [22 + 5 * inn, -0.5]], mouth: { w: 40 - 5 * inn, l: -7, r: -13, top: -4, open: 30 + 26 * ha + 8 * inn, key: 13, low: 0, grit: 0, skew: 0 }, tongue: 1.1, hand: [204 + 4 * ha, -112 - 12 * ha, 0.1 + 0.12 * ha], fing: HAND.burst, stick: 0, hair: 0.35 + 0.3 * ha, conduct: 0, drum: 0, shoulders: -9 * ha - 4 * inn }; },
    /* the last movement: head goes first, then the neck has to follow all that way down */
    dying: (mt, t) => { const k = track(mt, [[0.24, 0], [0.52, 1.12], [0.62, 0.96], [0.74, 1.03], [0.84, 1]]), z = smooth(1.45, 3, mt); return { x: -44 * k, y: 30 * k, turn: 0.1 * smooth(0, 0.2, mt) * (1 - clamp(k)) - 1.0 * k + Math.sin(t * 3) * 0.03, neck: 26 * Math.sin(clamp(mt * 4) * Math.PI * 0.5) * (1 - clamp(k)) + 10 * k, lid: [0.1 + 0.6 * clamp(k), 0.1 + 0.4 * clamp(k)], ang: -0.4, iris: 0.3, lead: [0.5, -0.6, 0.9], brow: [[14, -0.7], [16, -0.7]], mouth: { w: 17, l: 8, r: 7, top: -1, open: 10 + Math.sin(t * 5) * 2, key: 0, low: 0, grit: 0, skew: 0 }, hand: [204, -118 + 150 * z, 0.1 + Math.sin(t * 6) * 0.16], fing: HAND.limp, stick: 0.8, aim: -0.5 - 0.9 * k, snap: clamp((mt - 0.52) * 1.6), hair: -0.55 * k, cans: 0.3 * clamp(k) + 0.7 * Math.sin(clamp((mt - 0.5) * 3.4) * Math.PI), conduct: 0, drum: 0, sink: 236 * z * z, tear: 1, shoulders: 8 * k }; },
    /* somebody has written on her. she is waiting for an explanation */
    crossed: (mt, t) => { const j = track(mt, [[0, -0.7], [0.07, 1.25, true], [0.15, 0.6], [0.28, 0.72]]), done = smooth(0.1, 0.16, mt), nod = smooth(1.15, 1.3, mt) * (1 - smooth(1.45, 1.6, mt)); return { x: 18 * j, y: 13 * j, turn: 0.13 * j, size: 1 - 0.04 * Math.max(0, j - 0.72), neck: -4 * j, lid: [lerp(-0.05, 0.2, done), lerp(-0.05, 0.27, done)], low: [0.06, 0.12], ang: 0.14, iris: 0.4, lead: [0, 0, 1], cross: done, brow: [[lerp(28, 17, done), -0.3], [lerp(28, -1, done), 0.5]], mouth: mt < 0.13 ? { w: 24, l: 2, r: -4, top: -4, open: 18, key: 8, low: 6, grit: 0, skew: 0.8 } : { w: 10, l: 3.4, r: 2.4, top: 0, open: 1.5, key: 0, low: 0, grit: 0, skew: 0.5 * nod }, hand: [208 + 7 * j, -112 + 8 * j, 0.26 + 0.1 * j], fing: HAND.pardon, elbow: [250, 8], stick: 0.8, aim: 0.08, limp: smooth(0.06, 0.5, mt), hair: 0.5 * (1 - done), askew: outBack(clamp((mt - 0.03) / 0.12)), conduct: 0, drum: 0, shoulders: -7, sway: 0 }; },
  };
  const KID_ACT = {
    pace: { idle: 0.58, smug: 0.5, think: 0.46, rattled: 0.17, hurt: 0.06, dread: 0.16, windup: 0.5, attack: 0.09, roar: 0.36, dying: 0.18, crossed: 0.05 }, jolt: ['rattled', 'hurt', 'dread', 'attack', 'dying', 'crossed'], bow: { hand: 0.2, elbow: 0.1 },
    parts: { lid: [0, 0.26, 0, 0], low: [0, 0.3, 0, 0], lead: [0, 0.22, 0, 0], cross: [0, 0.2, 0, 0], iris: [0, 0.3, 0, 0.4], ang: [0.02, 0.3, 0, 0], brow: [0.02, 0.42, 0.12, 0.9], x: [0.1, 0.72, 0.16, 0.9], y: [0.08, 0.72, 0.22, 1.1], turn: [0.1, 0.8, 0.2, 1.2], neck: [0.12, 0.8, 0.14, 1], size: [0.1, 0.8, 0.2, 1], mouth: [0.14, 0.5, 0, 0.7], tongue: [0.1, 0.4, 0, 0], hand: [0.14, 0.84, 0.1, 1.1], elbow: [0.08, 0.86, 0.1, 0.8], fing: [0.2, 0.7, 0, 0.6], side: [0.2, 0.7, 0, 0], aim: [0.24, 0.76, 0.12, 1.7], stick: [0.2, 0.3, 0, 0], tuck: [0.04, 0.6, 0, 0], shoulders: [0.24, 0.9, 0.1, 1], hair: [0.16, 0.9, 0, 0.8], over: [0, 0.01, 0, 0], drum: [0, 0.2, 0, 0], sweat: [0.1, 0.3, 0, 0], conduct: [0.3, 0.7, 0, 0], snap: [0, 0.01, 0, 0], sway: [0.1, 0.6, 0, 0], sink: [0, 0.01, 0, 0], gnaw: [0.6, 0.61, 0, 0], rub: [0, 0.1, 0, 0] },
  };
  /* what is loaded on the page and has not gone off yet, on top of whatever she is doing. L: 0.3 she has seen it, 0.6 the smile stays where it is because
     she has forgotten it there, 1 she holds on to the only friend she has */
  function kidNerves(p, L, t) {
    const see = smooth(0.1, 0.3, L), stiff = smooth(0.38, 0.62, L), cling = smooth(0.74, 0.98, L), look = (e, l) => { const u = t % e; return smooth(0, 0.09, u) * (1 - smooth(l, l + 0.12, u)); }, peek = Math.max(cling, see * look(2.6, 0.8), stiff * look(1.3, 0.62)), j = (stiff * 0.7 + cling * 1.6) * (Stage.calm ? 0 : 1), q = Math.sin(t * 41), mx = (a, b, k) => F.mix(a, b, k), O = {};
    O.lead = mx(p.lead, [-0.05, 1, 1], peek); O.lid = [lerp(p.lid[0], lerp(0.2, -0.05, cling), Math.max(peek * 0.8, stiff)), lerp(p.lid[1], lerp(0.14, -0.05, cling), Math.max(peek * 0.8, stiff))]; O.iris = lerp(p.iris, 0.27, stiff * 0.7 + cling * 0.3); O.ang = lerp(p.ang, -0.3, stiff);
    O.brow = mx(p.brow, [[17 + 8 * cling, -0.5], [21 + 7 * cling, -0.6]], Math.max(peek * 0.5, stiff)); O.mouth = mx(mx(p.mouth, { w: 27, l: 2, r: -3, top: 1, open: 9, key: 8, low: 0, grit: 1, skew: 0.1 * q * j }, stiff), { w: 31 + q * 1.4, l: 7, r: 5, top: 0, open: 13, key: 9, low: 4, grit: 1, skew: 0.1 * q }, cling);
    O.sweat = Math.max(p.sweat, stiff * 0.25 + cling * 0.75); O.neck = p.neck + 6 * see * peek - 10 * cling; O.x = p.x + 26 * cling + q * j; O.y = p.y - 5 * stiff - 4 * cling; O.turn = p.turn + 0.03 * peek * see + 0.17 * cling; O.shoulders = lerp(p.shoulders, -13, cling); O.conduct = p.conduct * (1 - 0.55 * stiff) * (1 - cling); O.sway = p.sway * (1 - 0.7 * stiff);
    O.hand = mx(p.hand, [150 + q * 1.2, -138, -0.46], cling); O.elbow = mx(p.elbow, [244, 4], cling); O.fing = mx(p.fing, HAND.clamp, cling); O.side = lerp(p.side, -1, cling); O.tuck = Math.max(p.tuck, smooth(0.1, 0.6, cling)); O.rub = p.rub * (1 - stiff); O.drum = lerp(p.drum, 2, stiff) * (1 - cling); O.hair = Math.max(p.hair, 0.25 * cling);
    return Object.assign({}, p, O);
  }
  const KEYS = { ink: INK, teeth: PAPER, tongue: PAPER };
  /* a long thin stick with a grip like a drop. c as for limb(), c.grip the color of the drop, bend: how ashamed it is */
  function baton(g, len, c, bend = 0, turn = 0) {
    if (len < 0.08) return; const L = 218 * len, q = [[0, 8, 11.5], [0, -L * 0.26, 11]]; let x = 0, y = -L * 0.26, a = 0; for (let i = 0; i < 3; i++) { a -= bend * 0.86; x += Math.sin(a) * L * 0.247; y -= Math.cos(a) * L * 0.247; q.push([x, y, [10, 8.6, 6.4][i]]); }
    limb(g, q, c, { grow: 0, turn, w: [2, 4.4], blunt: 0.9, step: 6 }); limb(g, [[0, 4, 11], [0, 24, 19], [0, 44, 23], [0, 58, 17]], { ...c, fill: c.grip || c.fill }, { grow: 0, turn, w: [2, 4.8], step: 6 });
  }
  /* pulls of a nearly dry brush, as one shape: 'x,y,w x,y,w ..|how many hairs'. A hair needs a sixth of its points, and there are many of them in every frame */
  const thin = (every) => (q) => { const n = q.length >> 2, o = []; for (let h = 0; h < 2; h++) for (let i = 0; i < n; i++) if (i % every === 0 || i === n - 1) { const k = (h * n + i) * 2; o.push(q[k], q[k + 1]); } return new Float32Array(o); };
  const lean = (q, every = 3) => new BT.Ink.Shape(() => q.v.map((one) => one.map(thin(every))));      // the same for a comb that is alive: a straight tooth needs no points along its sides
  const pulls = (list, w) => lean(merge(...list.map((s) => { const [p, n] = s.split('|'); return bristles(p, { n: +n, w }); })), 6);
  function buildRoom() {
    seed(131900); R = { sprites: [], scare: slope(9, 1.5), zag: Array.from({ length: 21 }, (_, i) => 20 * F.hash(i * 7 + 3)), wet: blot(F.star(19, 78, 108, 31), { rough: 2 }) };
    // what does not move of the metronome. Its foot is at 0,0
    R.metro = [HUE.room, HUE.color].map((H) => { const q = F.sprite((g) => { form('-27,0! -15,-74! 0,-80 15,-74! 27,0!', { w: [3, 6], rough: 0.8, seed: 131910 }).draw(g, H.wood, INK); poly('5,-82! 9,-40! 12,4! 34,4! 20,-82!', { seed: 131911 }).fill(g, INK); poly('-9,-14! -6,-70! 6,-70! 9,-14!', { rough: 0.5, seed: 131912 }).fill(g, INK); brush('-24,-2,1 -18,-40,2.6 -13,-72,1', { rough: 0.5, seed: 131913 }).fill(g, H.rim); for (let i = 0; i < 5; i++) { g.fillStyle = H.dull; g.fillRect(-3.6, -64 + i * 9, 7.2, 1.8); } poly('-31,-9! 31,-9! 33,2! -33,2!', { rough: 0.6, seed: 131914 }).fill(g, INK); brush('-30,-9,1 0,-9.4,2.4 30,-9,1', { rough: 0.4, seed: 131915 }).fill(g, H.rim); }, [-40, -90, 42, 8], { still: true, zoom: 1.2 }); R.sprites.push(q); return q; });
    for (const k in HUE) L[k] = Stage.layer((g, v) => paintRoom(g, v, HUE[k]), 0.7);
  }
  /* 0..1, quickly there and slowly back */
  function slope(up, down) { let x = 0, was = null; const f = (t, to) => { const dt = was === null ? 9 : t - was; was = t; if (dt < 0 || dt > 0.3) x = to; else x += (to - x) * (1 - Math.exp(-dt * (to > x ? up : down))); return (f.now = x); }; f.now = 0; return f; }
  function buildViola() {
    seed(132000); V = { act: actor(KID, KID_ACT), look: F.gaze(260), air: thrown(), flick: flick(120), out: false,
      s: { nerve: late(1.5, 1), lean: late(1.9, 1), hx: late(1.5, 0.85), hy: late(1.5, 0.85), swing: late(1.9, 0.3), fall: late(2.3, 0.32), cans: late(4.2, 0.28), tie: late(3, 0.26), fid: late(2.8, 0.5), wire: late(1.05, 0.13) } };
    V.hair = form('60,-24! 84,-60 88,-106 60,-140 12,-150! -40,-178 -120,-186 -214,-158 -306,-92! -222,-120 -150,-118! -206,-88 -282,-26! -190,-64 -106,-70! -160,-36 -214,18! -138,-26 -94,-40! -106,-10 -126,38! -92,18 -62,-22! -64,-52 -52,-78! -30,-92 -4,-86! 16,-98 34,-84! 48,-70 54,-48!', { w: [2, 6], step: 6 });
    V.shine = brush('-210,-60,.6 -146,-93,10 -84,-99,1');       // one pull of light on the comet: otherwise nobody can tell that it is hair
    V.dry = pulls(['-268,-104,2 -200,-136,12 -112,-142,10 -50,-128,3|5', '-226,-42,2 -176,-72,9 -118,-82,7 -80,-88,3|4', '-178,4,2 -142,-28,8 -106,-44,4|4', '24,-140,3 58,-122,9 74,-82,4|4'], 2.2);      // and a brush that has run dry, along the way it is combed
    V.face = form('-56,-84 -64,-30 -65,14 -60,46 -38,76 -4,92 28,80 56,50 63,14 64,-28 56,-84 0,-108', { w: [1.6, 4.4], shade: 0.6 });
    V.dark = blot('40,-130! 60,-40! 55,8! 41,27! 52,40! 27,80! 14,120! 110,120! 110,-130!');       // one cut down the side of her face, and it turns on the cheekbone. She is all angles
    V.darkFe = lean(feather('46,-96 60,-40 55,8 42,26 51,40 28,79 16,112', { n: 22, len: [6, 21], w: 6.4, dir: Math.PI - 0.22, flat: 1 })); V.pen = merge(hatch('-64,38! -44,46! -30,80! -44,84! -62,58!', { a: 0.5, s: 5, w: 2, fray: 5 }), hatch('-60,-26! -50,-32! -56,16! -64,18!', { a: 0.5, s: 5.4, w: 1.8, fray: 3 }));
    V.gloom = blot('-110,-150! 110,-150! 108,-2! 64,-22 40,-14 16,-34 0,-18 -18,-34 -44,-14 -66,-22 -108,0!', { rough: 0.9 });
    V.nose = merge(brush('-15,29,.8 -12,37.6,4.4 -3,38.6,1'), brush('16,28,.8 13,37,4.4 4,38.4,1')); V.nostril = merge(blot('-8.4,33.6 -4.6,30.6 -1.6,34 -5,36.4', { step: 1.5 }), blot('9.6,33 5.8,30.2 2.8,33.6 6.2,36', { step: 1.5 }));
    // the fringe: three locks, and she cuts them herself
    V.fringe = form('-72,10! -78,-40 -66,-92 -22,-120 34,-118 74,-90 83,-10! 64,-34 54,-60! 46,-46 20,-38! 27,-50 25,-61! 4,-45 -31,-38! -22,-50 -23,-60! -46,-42 -62,-10!', { w: [1.6, 4.6] });
    V.fringeHi = brush('-56,-56,.6 -44,-82,6 -8,-98,1');
    V.lock = form('-60,-12! -72,20 -64,52 -47,75! -45,42 -53,0!', { w: [1.4, 3.6] });       // and one straight lock down the other side
    // headphones: a shell, the pad behind it, the plate in front
    V.can = form('-17,-34 0,-39.5 16,-34 21.5,0 16,34 0,39.5 -17,35 -20.5,0', { w: [2.2, 5.4], shade: 0.8 }); V.pad = form('8,-31 15,-28 20,-14 21,2 19.5,16 14,28 8,32', { w: [2, 4] }); V.canIn = form('-9,-21 2,-24.5 11,-19 13,0 10,20 1,24.5 -9,21 -11.5,0', { w: [1.6, 3.4], shade: 3.6 });
    // her grandfather's tailcoat
    V.coat = blot('-200,60! -178,-2 -138,-38 -84,-54 -40,-66! 40,-66! 84,-56 142,-44 206,-44! 240,60!'); V.coatLit = merge(blot('-132,-22! -98,-48 -56,-60! -76,-35! -64,-20! -84,-12! -52,60! -118,60!'), feather('-130,-22 -124,20 -116,58', { n: 9, len: [10, 34], w: 9, dir: Math.PI - 0.3, flat: 1 }), blot('74,-46! 92,-50! 104,-30 100,10 92,60! 72,60! 82,-10 86,-16! 72,-22!'), feather('96,-44 104,-20 98,20 92,58', { n: 10, len: [8, 30], w: 8, dir: 0.3, flat: 1 }));       // the side the light is on, and that is all of it
    V.coatLn = all(['-38,-62,1 -66,-34,4.2 -56,-20,3.6! -74,-14,4.2 -40,60,2', '40,-60,1 63,-36,4.2 54,-21,3.6! 68,-15,4.2 46,60,2'], brush);
    V.sink = merge(blot('-160,76! -160,50! 160,50! 160,76!'), lean(feather('-156,60 0,58 156,60', { n: 46, len: [12, 40], w: 9, dir: -Math.PI / 2, flat: 1 })));      // below the desk she goes off into the dark, for whoever holds the page aside to look
    V.lapel = all(['-40,-64! -70,-36! -58,-20! -76,-13! -42,60! -16,60! -26,-20!', '42,-64! 66,-38! 56,-21! 70,-15! 46,60! 22,60! 34,-20!'], blot);
    V.shirt = form('-30,-58! 32,-58! 32,-20 26,60! -20,60! -28,-20!', { w: [1.6, 3.4] }); V.shirtSh = blot('30,-66! 14,60! 60,60! 60,-66!'); V.tie = form('-5,-9! -34,-27 -43,0 -34,23 -5,8! 6,8! 36,25 45,2 36,-25 6,-10!', { w: [2, 5.4], shade: 0.9 }); V.tieLn = all(['-8,-2,.8 -22,-3,4 -36,-9,.8', '9,0,.8 24,2,4 37,9,.8'], brush);
  }
  /* an eye with somewhere better to be: a ball under a heavy lid, and a bag under that, because she has been listening since six this morning. side: 1 for the viewer's left */
  function peep(g, x, y, r, e, side, P) {
    if (e.wince > 0.5) { line(g, [[x - side * 24, y - 12, 1.4], [x, y, 6.5], [x + side * 18, y + 5, 7, 1], [x, y + 8, 5], [x - side * 21, y + 16, 1.2]], INK); line(g, [[x + side * 22, y - 6, 0.6], [x + side * 26, y + 4, 2.6], [x + side * 22, y + 14, 0.6]], INK); return; }
    const lid = clamp(e.lid), c = e.glow || P.white; dot(g, x + 1.5, y + 1.7, r + 3.5, r * 0.94 + 3.4, INK); g.save(); g.beginPath(); g.ellipse(x, y, r, r * 0.94, 0, 0, TAU); g.clip(); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2);
    const on = (a, k) => [x - side * Math.cos(a) * (r + k), y + Math.sin(a) * (r * 0.94 + k)], bag = () => line(g, [[...on(0.62, 8), 0.8], [...on(1.24, 11), 4], [...on(1.86, 9), 0.8]], INK);      // angles from her temple: 0 is there, + goes down
    if (lid > 0.9) { g.fillStyle = P.skin; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); line(g, [[x - r * 1.12, y - 1, 1], [x, y + r * 0.56, 7.8], [x + r * 1.05, y + 1, 1]], INK); for (let i = -1; i < 2; i++) line(g, [[x + i * 11 - side * 3, y + 12 - Math.abs(i) * 3, 5], [x + i * 14 - side * 7, y + 25 - Math.abs(i) * 3, 0.8]], INK); bag(); return; }
    const ir = r * e.iris, px = x + e.look.x * r * 0.46, py = y + e.look.y * r * 0.46; dot(g, px, py, ir, ir, INK); dot(g, px - ir * 0.34, py - ir * 0.36, ir * 0.3, ir * 0.3, c);
    const h = y - r + r * 2 * lid, d = e.ang * r * side; g.fillStyle = P.skin; g.beginPath(); g.moveTo(x - r * 1.2, y - r * 1.2); g.lineTo(x + r * 1.2, y - r * 1.2); g.lineTo(x + r * 1.2, h + d); g.quadraticCurveTo(x, h - r * 0.1 + lid * r * 0.3, x - r * 1.2, h - d); g.fill();
    if (e.low > 0.09) { const q = y + r - r * 2 * e.low; g.fillStyle = P.skin; g.beginPath(); g.moveTo(x - r * 1.2, y + r * 1.2); g.lineTo(x + r * 1.2, y + r * 1.2); g.lineTo(x + r * 1.2, q + 4); g.quadraticCurveTo(x, q - 4, x - r * 1.2, q + 4); g.fill(); line(g, [-1.2, -0.6, 0, 0.6, 1.2].map((k) => [x + r * k, q + 2.8 * k * k, 3.4]), INK); }
    g.restore(); bag();
    if (lid < 0.12) {                                                 // wide open: the lid has rolled up, and the lashes stand on the rim of it
      line(g, [[...on(-0.34, 2), 1], [...on(-1.57, 2.6), 6.8], [...on(-2.8, 2), 1]], INK); for (let i = 0; i < 3; i++) { const a = -0.45 - i * 0.32; line(g, [[...on(a, 1), 5], [...on(a + 0.1, 15 - i * 2.4), 0.8]], INK); } return;
    }
    const H = clamp(h, y - r * 0.92, y + r * 0.8), z = Math.sqrt(Math.max(0.1, 1 - Math.pow((H - y) / r, 2))) * r; line(g, [[x - side * (z + 9), H - d * 0.9 - 3, 1], [x - side * z * 0.6, H - d * 0.5, 6.8], [x + side * z * 0.5, H + d * 0.5 + 0.6, 6.8], [x + side * (z + 2), H + d + 1, 1.4]], INK);
    if (lid > 0.2) line(g, [[x - z * 0.74, H - r * 0.32, 0.8], [x, H - r * 0.52, 2.4], [x + z * 0.74, H - r * 0.32, 0.8]], INK, KEEP);      // bored takes a crease over the lid
  }
  /* p.side 1 we see the palm, -1 the back of the same hand. In between it turns over, and is seen from its edge */
  const turned = (side) => { const flip = side < 0 ? -1 : 1; return { flip, back: flip < 0, x: flip * Math.max(0.45, Math.abs(side)) }; };
  const cotton = (P) => ({ c: { fill: P.skin, shade: P.shade, ink: INK, stud: P.stud, sheen: P.trim, edge: P.shade === INK ? 0.8 : 0.46, plump: 3 } }), crust = (P) => ({ fill: P.stick, shade: INK, ink: INK, edge: 0.55 });
  /* a sleeve: black, with one line of light on it */
  function sleeve(g, q, P, rim) { tube(g, q, INK, { w: [2, 3], blunt: 0.3, round: 1 }); if (rim) line(g, rim, P.trim); }
  /* where the arm is in this bar, and the tip of the stick */
  function kidReach(p, b, still) {
    const k = p.conduct * still, q = beating(b), dx = q[0] * 0.42 * k, dy = q[1] * 0.5 * k, a = p.hand[2] + dx * 0.004 - dy * 0.005, z = 0.8, c = Math.cos(a), n = Math.sin(a), out = p.hand[0] + dx, x = out - (p.side > 0 && k > 0 ? F.within(out, reaches(p.fing, a, z) * smooth(0, 0.5, c)) : 0), y = p.hand[1] + dy, aim = p.aim + dx * 0.008 - dy * 0.008, len = p.stick * (1 - 0.5 * clamp(p.snap * 6));
    const u = turned(p.side).x * GRIP[0], gx = x + z * (u * c - GRIP[1] * n), gy = y + z * (u * n + GRIP[1] * c); return { x, y, a, z, aim, len, side: p.side, bite: null, w: [x - n * 28, y + c * 28], tip: [gx + Math.sin(aim) * 218 * len * z, gy - Math.cos(aim) * 218 * len * z] };
  }
  /* while she gnaws at it the stick is where her teeth are, and the hand goes wherever its handle is. at: the handle, a, z how it lies */
  function bitten(h, at, a, z) { const c = Math.cos(h.a), n = Math.sin(h.a); h.x = at[0] - h.z * (GRIP[0] * c - GRIP[1] * n); h.y = at[1] - h.z * (GRIP[0] * n + GRIP[1] * c); h.w = [h.x - n * 28, h.y + c * 28]; h.bite = { a, z }; }
  function kidUpper(g, p, P) {
    const [ex, ey] = p.elbow, up = smooth(-70, -150, ey); sleeve(g, [[112, -24 + p.shoulders, 78], [lerp(118, ex, 0.55), lerp(-24, ey, 0.6), 76], [ex, ey, 70]], P);
    if (up > 0.1) { line(g, [[152, -14, 0.8], [lerp(118, ex, 0.55) + 31, lerp(-24, ey, 0.6) + 12, 4.4 * up], [ex + 29, ey + 4, 2.4 * up], [ex + 14, ey - 29, 0.8]], P.trim); line(g, [[ex - 12, ey + 2, 0.8], [ex + 4, ey + 8, 3 * up], [ex + 20, ey + 4, 0.8]], P.trim); }      // an elbow in the air is an elbow: light down the outside of it, and the crease
  }
  function kidArm(g, t, p, h, P) {
    const { x, y, a, z, aim, len, w } = h, [ex, ey] = p.elbow, k = turned(p.side), stick = () => { if (h.bite) { at(g, ...GRIP, h.bite.a - a, h.bite.z / z, () => baton(g, 0.87, crust(P), 0, h.bite.a)); return; } if (len > 0.08 && p.tuck < 0.02) at(g, ...GRIP, (aim - a) * k.flip, 1 / k.x, () => baton(g, len, crust(P), p.limp, aim), 1); };
    sleeve(g, [[ex, ey, 70], [lerp(ex, w[0], 0.5) + 6, lerp(ey, w[1], 0.5), 66], [w[0], w[1], 56]], P, [[ex - 25, ey - 4, 1], [lerp(ex, w[0], 0.5) - 20, lerp(ey, w[1], 0.5), 5], [w[0] - 21, w[1] + 8, 1]]);
    at(g, x, y, a, z * k.x, () => glove(g, p.fing, { ...cotton(P), turn: a, flip: k.flip, back: k.back, prop: stick }), z);
    if (p.snap > 0.01 && p.snap < 1) { const u = p.snap; at(g, x - 96 - 190 * u, y - 210 - 130 * u + 360 * u * u, -0.4 - u * 11, 0.8, () => { limb(g, [[0, 48, 12], [0, 0, 14], [0, -44, 12]], crust(P), { grow: 0, w: [2, 4.8] }); dot(g, 0, 50, 5, 3, INK); }); }
    if (p.rub > 0.5) for (let i = 0; i < 1; i++) { const u = (t * 0.55) % 1; note(g, x - 40 - u * 26 + Math.sin(u * 8) * 8, y - 122 - u * 66, 24 * Math.sin(u * Math.PI) + 0.5, Math.sin(u * 7) * 0.3, INK, P.white, i % 2); }
  }
  /* one of the birds takes the stick for a wire. v: seconds since it set off. What it does to her: */
  function visited(p, v) {
    const on = smooth(0.1, 0.5, v) * (1 - smooth(3.7, 4.3, v)), see = smooth(0.95, 1.03, v) * (1 - smooth(3.45, 3.6, v)), land = v > 0.78 ? Math.exp(-(v - 0.78) * 5) * Math.sin((v - 0.78) * 24) * 0.12 + 0.05 * (v < 3.1 ? 1 : 0) : 0, peck = [1.95, 2.25, 2.5].reduce((m, q) => m + Math.exp(-Math.pow((v - q) * 22, 2)) * 0.05, 0), throwIt = v < 2.92 ? 0 : track(v, [[2.92, 0], [3.06, -0.42], [3.13, 0.85, true], [3.3, 0.5], [3.6, 0]]);
    return Object.assign({}, p, { conduct: p.conduct * (1 - on), hand: F.mix(p.hand, [206, -64 + 14 * throwIt, -0.08 + throwIt * 0.5], on), aim: lerp(p.aim, -0.4 - land - peck, on) + throwIt * 0.9, lead: F.mix(p.lead, [0.95, -0.34, 1], see), lid: F.mix(p.lid, [0.3, v > 2.6 ? 0.52 : 0.18], see), iris: lerp(p.iris, 0.4, see), brow: F.mix(p.brow, [[v > 2.55 ? -2 : 12, v > 2.55 ? 0.4 : -0.3], [25, -0.5]], see), turn: p.turn + 0.1 * smooth(1.05, 1.3, v) * (1 - smooth(3.5, 3.9, v)), mouth: F.mix(p.mouth, { w: 12, l: 3, r: 1, top: 0, open: 1.5, key: 0, low: 0, grit: 0, skew: 0.6 }, smooth(1.25, 1.4, v) * (1 - smooth(3.1, 3.2, v))), stick: p.stick - (v > 1.95 && v < 4 ? 0.02 : 0) - (v > 2.5 && v < 4 ? 0.03 : 0) });
  }
  function visitor(g, t, v, tip, P) {
    const rim = P.white; if (v < 0.78) { const e = 1 - Math.pow(1 - v / 0.78, 1.6); at(g, lerp(215, tip[0], e), lerp(-450, tip[1] - 2, e) - Math.sin(e * Math.PI) * 26, -0.3 * (1 - e), 1.12, () => { g.scale(-1, 1); bird(g, t, { fly: 1, rim }); }); return; }
    if (v < 3.12) { const peck = [1.95, 2.25, 2.5].reduce((m, q) => m + Math.exp(-Math.pow((v - q) * 16, 2)), 0), look = v < 1.4 ? 0 : v < 1.85 ? 1 : v > 2.7 ? 1 : 0; at(g, tip[0] - 1, tip[1] - 3 + (v < 0.95 ? Math.sin((v - 0.78) / 0.17 * Math.PI) * 5 : 0), -0.62 * peck, 1.12, () => { g.scale(-1, 1); bird(g, t, { look, sing: v > 2.68 && v < 2.9 ? 1 : 0, rim }); }); }
    else { const u = v - 3.12; if (u < 0.9) at(g, tip[0] * 0.4 + 60 + 300 * u, -300 - 150 * u - 260 * u * u, u * 5, 1.12, () => bird(g, t, { fly: 1, sing: 1, rim })); if (u < 1.5) at(g, 128 + 26 * Math.sin(u * 5), -318 + 86 * u, 0.6 + Math.sin(u * 5) * 0.7, 1, () => { line(g, [[-11, 0, 0.8], [0, -4, 8.6], [13, 0, 1]], rim); line(g, [[-9, 0, 0.5], [0, -3, 5.4], [11, 0, 0.5]], INK); }); }      // it leaves a feather
  }
  /* a stick somebody lets go of does not vanish: it leaves by the top of the picture, turning. now: {x, y, aim, len, z} while it is in the hand, letgo: the hand has
     opened. gives back the stick in the air, until it is gone */
  function thrown() {
    let held = null, fly = null, was = -9;
    return (t, now, letgo) => { if (t < was || t - was > 0.3) held = fly = null; was = t; if (now) held = { ...now, t }; else if (letgo && held && !Stage.calm) { fly = held; held = null; } else if (!letgo) held = null; if (fly && t - fly.t > 0.7) fly = null; return fly; };
  }
  function airborne(g, t, f, c) { const u = t - f.t, m = -218 * 0.34 * f.len * f.z, a = f.aim + u * 12; at(g, f.x - Math.sin(f.aim) * m - 60 * u, f.y + Math.cos(f.aim) * m - 720 * u + 300 * u * u, a, f.z, () => { g.translate(0, 218 * 0.34 * f.len); baton(g, f.len, c, 0, a); }); }
  const gripped = (h, len, z) => { const c = Math.cos(h.a), n = Math.sin(h.a), q = h.size || h.z, u = turned(h.side).x * GRIP[0]; return { x: h.x + q * (u * c - GRIP[1] * n), y: h.y + q * (u * n + GRIP[1] * c), aim: h.bite ? h.bite.a : h.aim, len, z }; };
  /* where the stick is when she needs the fingers: on its way behind the headphones, or there already, the way other people keep a pencil. The other person who does that is her, later */
  function stowed(p, h, J, turn, size) { const k = p.tuck, a = gripped(h, h.len, h.z), b = J(66, 26); return { x: lerp(a.x, b[0], k), y: lerp(a.y, b[1], k) - 40 * Math.sin(k * Math.PI), aim: lerp(a.aim, turn + 0.42, k), len: h.len, z: lerp(a.z, size * 0.72, k) }; }
  /* everything about her that has to be the same for the head and for the hand on the page */
  function kidNow(s, t) {
    let p = V.act(s, t); const calmed = 'idle smug think'.includes(s.mood) ? s.load || 0 : 0, M = moment(t, s, 8.8, 2, [3.6, 4.7], 1.6), L = V.s.nerve(t, calmed); if (L > 0.01) p = kidNerves(p, L, t);
    const lean = V.s.lean(t, M && M.kind === 0 ? smooth(0, 1.2, M.v) * (1 - smooth(3.1, 3.6, M.v)) : 0), v = M && M.kind === 1 ? M.v : null; V.out = v !== null && v < 4.2; if (v !== null) p = visited(p, v); p = narrow(p, 'hand', 'elbow'); { const c = Math.cos(p.hand[2]); if (c > 0) p = F.shown(p, 'hand', 'elbow', Math.max(48 + 60 * Math.sin(p.hand[2]), p.side > 0 ? reaches(p.fing, p.hand[2], 0.8) : 0) * smooth(0, 0.5, c)); } if (Stage.view.side && s.mood === 'attack') p = { ...p, hand: [p.hand[0], p.hand[1] - Math.max(0, 22 - Stage.view.b) * smooth(0.26, 0.33, s.moodT) * (1 - smooth(0.8, 1, s.moodT)), p.hand[2]] };      // across she stabs at the edge of the window, not at the candy below it
    return { p, lean: s.morph || s.mood !== 'idle' ? 0 : lean, v, L };
  }
  function glance(s, t, p) { const k = t + s.mood + s.look.x + ',' + s.look.y; if (V.seenAt !== k) { V.seenAt = k; V.seen = V.look(s, t, -36 + p.x, -207 + p.y); } return V.seen; }
  function student(g, t, s) { bleed(g, s, (P) => viola(g, t, s, P)); }
  function viola(g, t, s, P) {
    const { p, lean, v } = kidNow(s, t), b = tempo(t), calm = s.calm ? 0 : 1, still = (1 - lean) * p.sway, lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, breath = Math.sin(t * 1.4) * p.sway, hit = b.hit * p.conduct * still * calm;
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, p.sink - 8 * blow);
    // she holds the pose, then the neck simply keeps coming. eyes first, then the head goes after them
    const see = glance(s, t, p), look = { x: lerp(lerp(see.x, p.lead[0], p.lead[2]), 0, lean), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.3, lean) }, gx = V.s.hx(t, look.x) * p.sway, gy = V.s.hy(t, look.y) * p.sway;
    const size = 1.37 * p.size * (1 - blow * 0.05) * (1 + lean * 0.04), hx = -36 + p.x + (Math.sin(t * 0.53) * 3.4 + Math.sin(t * 1.21 + 1) * 1.8) * still + gx * 5 - lean * 6, hy = -207 + p.y - p.neck - breath * 1.7 * still + hit * 5 + gy * 3 - lean * 8, turn = p.turn + Math.sin(b.n * 1.57 + b.p) * 0.02 * p.conduct * still + gx * 0.03 - blow * 0.06 + lean * 0.3;
    const J = (x, y) => [hx + (x * Math.cos(turn) - y * Math.sin(turn)) * size, hy + (x * Math.sin(turn) + y * Math.cos(turn)) * size];
    const drag = clamp((V.s.swing(t, turn) - turn) * 1.15 + (hy - V.s.fall(t, hy)) * 0.011, -0.55, 0.7), jump = clamp((V.s.cans(t, hy) - hy) / size, -16, 9), up = Math.max(p.hair, lit * 0.9), whip = Math.sin(b.n * Math.PI + b.p * 3.2) * 0.06 * p.conduct * still;
    const mane = (x, y, o) => { const d = clamp((-x - 40) / 250), w = clamp((Math.hypot(x, y + 60) - 70) / 100), a = (up * 0.62 + whip + drag * (0.5 + 0.8 * d) + Math.sin(t * 1.9 - d * 4) * 0.045 * still) * d, X = x + 30, Y = y + 80, c = Math.cos(a), n = Math.sin(a), f = 4 * Math.max(0.25, up) * w * (0.3 + 0.7 * p.sway); o[0] = X * c - Y * n - 30 + Math.sin(t * 8 - d * 8 + y * 0.03) * f; o[1] = X * n + Y * c - 80 + Math.cos(t * 7 - d * 7) * f; };
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size); V.hair.black(g, INK, mane); g.restore();
    // ---- coat. one arm goes to the page, the other one does the work
    g.save(); g.translate(0, breath * -1.4 + p.shoulders); { const k = slip(s), q = elbow(kidSeat(), 0.68, s.lift), ex = lerp(q[0], -196, k), ey = lerp(q[1], 80, k), m = [lerp(-106, ex, 0.5) - 6, lerp(-22, ey, 0.5) + 14]; sleeve(g, [[-100, -20, 72], [m[0], m[1], 76], [ex, ey, 70]], P, [[-150, -58, 1], [m[0] - 14, m[1] - 41, 4.4], [ex, ey - 34, 1]]); }
    V.coat.fill(g, INK); V.coatLit.fill(g, P.cloth); V.shirt.draw(g, P.skin, INK); if (P.shade !== INK) V.shirt.within(g, () => V.shirtSh.fill(g, P.shade)); V.lapel.fill(g, INK); V.coatLn.fill(g, P.trim); V.sink.fill(g, INK); g.restore();
    // ---- all that neck
    const base = J(0, 62), nk = [[2, -30, 70], [lerp(2, base[0], 0.36) + turn * -16, lerp(-34, base[1], 0.45), 54], [base[0], base[1], 56]]; limb(g, nk, { fill: P.skin, shade: P.shade, ink: INK, edge: 0.14 }, { grow: 0, w: [2, 4.6], turn: 0.35 });
    const tw = clamp((V.s.tie(t, hx) - hx) * 0.02, -0.5, 0.5); at(g, -2, -42 + p.shoulders, 0.13 + hit * 0.06 + turn * 0.3 + tw + p.cross * 0.5, 1.06, () => { V.tie.draw(g, P.tie, INK); V.tieLn.fill(g, INK); dot(g, 0.9, -0.6, 10, 11, INK); dot(g, 0, -1.6, 6.4, 7.4, P.tie); });
    kidUpper(g, p, P);
    // ---- head
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size);
    const vise = p.vise, thin = 1 - 0.44 * vise; if (vise) g.scale(thin, 1 + 0.17 * vise);
    const drop = Math.max(0, p.mouth.open + s.talk * 9 - 13) * 0.75, jaw = (x, y, o) => { const k = smooth(30, 96, y); o[0] = x * (1 - drop * 0.0016 * k); o[1] = y + drop * k; };
    V.face.draw(g, P.skin, INK, jaw); V.face.within(g, () => { V.dark.fill(g, P.shade, jaw); V.darkFe.fill(g, P.shade, jaw); V.pen.fill(g, P.shade, jaw); }, jaw);
    const gloom = Math.max(p.gloom, lit); if (gloom > 0.02) V.face.within(g, () => at(g, 0, (gloom - 1) * 110, 0, 1, () => V.gloom.fill(g, INK)), jaw);
    const steady = lit > 0 || lean > 0.1 || 'hurt dying attack windup'.includes(s.mood) || p.gnaw > 0.1, turned = 'idle think smug'.includes(s.mood) && s.moodT < 0.17 ? Math.sin(s.moodT / 0.17 * Math.PI) : 0, slow = p.cross > 0.5 ? smooth(0.85, 1, s.moodT) * (1 - smooth(1.05, 1.2, s.moodT)) : 0, shut = steady ? 0 : Math.max(p.cross > 0.1 ? slow : F.blink(t, 4.7, 1.3), V.flick(t, s.look), turned, blow > 0.5 ? 1 : 0), glow = lit > 0.3 ? (s.glow || PAPER) : null;
    for (const [i, x, side] of [[0, -28, 1], [1, 28, -1]]) peep(g, x, 3, 24, { lid: Math.max(p.lid[i] * (1 - lean * 0.85) * (1 - lit * 0.6), shut), low: p.low[i] * (1 - lean), ang: p.ang, iris: p.iris * (1 - lean * 0.35) * (1 - lit * 0.6), look: lit ? { x: 0, y: 0 } : { x: lerp(look.x, side * 0.98, p.cross), y: lerp(look.y, 0.44, p.cross) }, wince: p.wince * (1 - lit), glow }, side, P);
    V.nose.fill(g, INK); V.nostril.fill(g, INK);
    const m = { ...p.mouth }; m.open += s.talk * 15 * Math.abs(Math.sin(t * 12)) + lit * 6; if (lean) { m.w = lerp(m.w, 48, lean * lean); m.l = lerp(m.l, -18, lean); m.r = lerp(m.r, -24, lean); m.open = lerp(m.open, 17, lean); m.grit = lean; m.skew *= 1 - lean; }
    g.save(); g.translate(0, 58 + drop * 0.1); keys(g, m, { c: { ink: INK, teeth: P.white, tongue: P.tongue }, tongue: p.tongue, play: lean > 0.8 ? (b.n * 3) % 9 : -1, n: m.w < 30 ? (vise > 0.3 ? 4 : 7) : 9, t }); if (m.w < 34) { line(g, [[-m.w - 3, m.l - 9, 0.8], [-m.w - 7.4, m.l, 3.8], [-m.w - 3, m.l + 9, 0.8]], INK); line(g, [[-10, m.top + m.open + 10, 0.8], [0, m.top + m.open + 13, 3.6], [11, m.top + m.open + 9, 0.8]], INK); } g.restore();       // the corner that does not join in, and the lower lip
    if (p.tear > 0.1) for (const i of [0, 1]) { const u = (t * 0.6 + i * 0.5) % 1; F.drop(g, -40 - u * 4, 22 + u * 60, 5.8 * p.tear * Math.min(1, u * 4, (1 - u) * 7), Math.PI / 2, P.white, INK); }
    V.lock.black(g, INK, jaw); V.fringe.black(g, INK, mane); V.fringeHi.fill(g, P.shine, mane); V.shine.fill(g, P.shine, mane); V.dry.fill(g, P.shine, mane);
    // brows, over the fringe, so that nobody can miss what they think
    for (const [i, x, side] of [[0, -28, 1], [1, 29, -1]]) { const [u, a] = p.brow[i], y = -30 - u * 0.8 - s.talk * 3, q = (d, h, w) => [x - side * d, y + h + a * (d < 0 ? 1 : -1) * Math.abs(d) * 0.55, w], B = [q(27, 5.6, 0.8), q(-1, -7.6, 8.6), q(-22, 1, 2.4)]; line(g, B.map((z) => [z[0], z[1], z[2] > 4 ? z[2] + 6.6 : z[2] + 2]), P.skin); line(g, B, INK); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-28, 3, 24], [28, 3, 24]], mouth: [0, 58 + m.top, Math.max(21, m.w * 0.95)], chin: [-3, 92 + drop], brow: [0, -58, 46], top: [-4, -122, 60, 50], k: 0.74 });
    if (vise) g.scale(1 / thin, 1 / (1 + 0.17 * vise));
    const reach = kidReach(p, b, still * (s.calm ? 0.4 : 1)); if (p.gnaw > 0.5) bitten(reach, J(84, 73), turn - Math.PI / 2 + 0.05, 0.76 * size);
    const kept = p.tuck >= 0.02 && reach.len > 0.08 ? stowed(p, reach, J, turn, size) : null, letgo = s.mood === 'hurt' || s.mood === 'roar', air = p.over < 0.5 ? V.air(t, reach.len > 0.4 && (!letgo || reach.bite) ? kept || gripped(reach, reach.len, reach.z) : null, letgo) : null; if (air && letgo) reach.len = 0;      // as long as it is between her teeth it has not left yet: two of them would be there
    if (kept && p.tuck > 0.5 && reach.len) { const X = kept.x - hx, Y = kept.y - hy, c = Math.cos(turn), n = Math.sin(turn); at(g, (X * c + Y * n) / size, (Y * c - X * n) / size, kept.aim - turn, kept.z / size, () => baton(g, kept.len, crust(P), 0, kept.aim)); }
    // ---- headphones. the plug is not in anything
    const cy = jump - p.cans * 34 - Math.abs(Math.sin(t * 30)) * 4 * Math.min(1, p.cans * 2) * calm, ask = p.askew; g.save(); g.translate(0, -30); g.rotate(ask * 0.24); g.translate(ask * 9, 30 - ask * 10);
    const strap = [[-74, -14, 9], [-77, -70, 17], [-34, -130, 20], [14, -141, 21], [59, -113, 19], [81, -58, 16], [77, -14, 9]], band = (dw, dx, dy, c) => line(g, strap.map(([x, y, w]) => [x + dx, y + cy + dy, w + dw]), c); band(5.6, 0, 0, P.trim); band(-1.4, 1, 0.9, INK);
    for (const [x, d] of [[-76, -1], [78, 1]]) at(g, x * (1 - 0.05 * vise), 4 + cy + (d > 0 ? -26 : 7) * ask, d * 0.05 - (d > 0 ? 0.3 : 0.12) * ask, 1 + 0.62 * Math.abs(vise), () => {
      if (vise > 0.3) for (const r of [30, 47]) { const w = r + Math.sin(t * 40 + r) * 2; line(g, [[d * w * 0.8, -30, 2], [d * (w + 8), 0, 9.4], [d * w * 0.8, 30, 2]], INK); line(g, [[d * w * 0.8, -26, 0.8], [d * (w + 8), 0, 4.6], [d * w * 0.8, 26, 0.8]], P.white); }
      g.scale(d, 1); g.save(); g.scale(-1, 1); V.pad.draw(g, INK, P.trim); g.restore(); V.can.draw(g, INK, P.trim); V.canIn.draw(g, P.cup, INK);
    }); g.restore();
    if (p.sweat > 0.1) for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.5 + i * 0.37) % 1, z = i < 1 ? Math.min(1, p.sweat * 2.4) : p.sweat; if (z > 0.2) F.drop(g, d * (86 + u * 60), -50 - 10 * i + u * u * 80 - u * 40, 7 * z * (1 - u * 0.5), d > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, P.white, INK); }
    g.restore();
    { // the cord, with nothing at the end of it
      const a = J(-80 + p.askew * 6, 36 + jump), sw = clamp((V.s.wire(t, a[0]) - a[0]) * 0.016, -0.9, 0.9) + Math.sin(t * 1.3) * 0.05 * p.sway + whip * 0.4, L2 = 70, e = [a[0] + 34 + Math.sin(-sw) * L2, Math.min(-74, a[1] + Math.cos(sw) * L2)], q = [[a[0], a[1] - 4, 1], [a[0] - 20, a[1] + 16, 1], [a[0] - 16 - sw * 22, a[1] + 44, 1], [e[0] + 9, e[1] - 33, 1], [e[0], e[1], 1]];
      for (const [z, c] of [[8.4, P.white], [3.8, INK]]) line(g, q.map((z2) => [z2[0], z2[1], z]), c);
      at(g, e[0], e[1], 0.24 + sw * 0.8, 1.55, () => { for (const [k, c] of [[2.4, INK], [0, P.white]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-2.4 - k, 8); g.lineTo(-2.4 - k, 24 + k * 0.4); g.quadraticCurveTo(-3.6 - k, 27, 0, 31 + k * 1.3); g.quadraticCurveTo(3.6 + k, 27, 2.4 + k, 24 + k * 0.4); g.lineTo(2.4 + k, 8); g.fill(); } g.fillStyle = INK; g.fillRect(-2.6, 14, 5.2, 1.6); g.fillRect(-2.6, 19.4, 5.2, 1.6); form2(g, -5.4, -7, 10.8, 16, P.cup === PAPER ? INK : P.cup, P.cup === PAPER ? P.white : INK); line(g, [[-2.6, -4, 0.6], [-2.8, 2, 1.8], [-2.6, 7, 0.6]], P.white); });
    }
    if (p.over < 0.5) { const h = reach; kidArm(g, t, p, h, P);
      if (h.bite) at(g, hx, hy, turn, size, () => { const c = Math.abs(Math.sin(t * 24)); for (const x of [-8, 8]) { g.fillStyle = INK; g.fillRect(x - 9, 50 + 7 * c, 18, 19); g.fillStyle = P.white; g.fillRect(x - 6.4, 50 + 7 * c, 12.8, 16.4); } });      // like corn: the teeth come down on it
      if (kept && p.tuck <= 0.5 && h.len) at(g, kept.x, kept.y, kept.aim, kept.z, () => baton(g, kept.len, crust(P), 0, kept.aim)); if (air) airborne(g, t, air, crust(P)); if (v !== null) visitor(g, t, v, h.tip, P); }
    g.restore();
  }
  function form2(g, x, y, w, h, fill, ink) { g.fillStyle = ink; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = fill; g.fillRect(x, y, w, h); }
  function studentHand(g, t, s) {
    const { p, lean, L: nerves } = kidNow(s, t), b = tempo(t);
    const tap = (i) => { const k = (b.p * 4 * Math.max(1, p.drum)) % 4 - i, bar = b.n >> 2; return Math.min(1, p.drum) * (1 - lean) * (s.calm ? 0.4 : 1) * (p.drum > 1.5 || ((b.n * 7 + bar * 3) % 5 + 5) % 5 < 3 ? 1 : 0) * (k > -0.5 && k < 0.7 ? Math.sin((k + 0.5) / 1.2 * Math.PI) : 0); };
    g.save(); if (p.sink) g.translate(-p.sink * 0.5, p.sink * 0.2); bleed(g, s, (P) => slips(g, s, 200, kidSeat(), tap, (q, drum) => pianist(g, q, 98, 2, { ...cotton(P), sleeve: P, drum, lift: s.lift, press: Math.max(s.hurt, nerves > 0.8 ? 0.6 : 0), s: 0.68 })));
    if (p.over >= 0.5) { bleed(g, s, (P) => kidArm(g, t, p, kidReach(p, b, 0), P)); }
    g.restore();
  }

  /* ================================================================ THE HALL
     An opera house, from the front row. The light comes from underneath, out of a row of shells along the edge, and it does not get far: it finds the undersides of three rows of boxes, and the lowest third of an organ that goes on up into the dark.
     The boxes are full, and nobody in them has blinked since the overture. NIGHT, GLOOM: what purple looks like where the light does not reach; WINE and OLD are its red and its gold */
  const NIGHT = '#1f0f33', GLOOM = '#331349', WINE = '#6d1524', OLD = '#8a5c10';
  function pipe(g, x, tip, end, w, fill, lit) {                       // an organ pipe: a barrel, a mouth, and a foot like a fang. tip is the sharp end
    const d = tip > end ? 1 : -1, neck = tip - d * w * 1.7, f = form(`${x - w / 2},${end}! ${x + w / 2},${end}! ${x + w / 2},${neck}! ${x + w * 0.05},${tip}! ${x - w * 0.05},${tip}! ${x - w / 2},${neck}!`, { w: [2.6, 6], shade: 0.2, rough: 0.6, step: 7 });
    f.draw(g, fill, C.ink); f.within(g, () => { blot(`${x + w * 0.12},${end}! ${x + w * 0.2},${(end + neck) / 2} ${x + w * 0.1},${tip}! ${x + w},${tip}! ${x + w},${end}!`, { rough: 0.8, step: 8 }).fill(g, C.ink); brush(`${x - w * 0.3},${end},${w * 0.1} ${x - w * 0.28},${(end + neck) / 2},${w * 0.16} ${x - w * 0.3},${neck},1`, { rough: 0.5, step: 8 }).fill(g, lit); });
    const m = neck - d * w * 0.5; blot(`${x - w * 0.34},${m}! ${x},${m - d * w * 0.5} ${x + w * 0.34},${m}! ${x},${m + d * w * 0.12}`, { rough: 0.4 }).fill(g, C.ink);
  }
  /* the boxes go round the hall. d: which side, u 0..1.2: how near, e: how high. Everything above our heads goes up towards us */
  let hallway = 300; const round = (d, u, e) => [d * (128 + hallway * u), -50 - e * (0.62 + 0.72 * u)];      // hallway: a narrow window sees a narrower house
  const band = (d, e, u0 = -0.06, u1 = 1.25) => [0, 0.25, 0.5, 0.75, 1].map((k) => { const u = lerp(u0, u1, k); return round(d, u, e + 5 * Math.sin(k * 7)); });
  const pts2 = (list, w) => list.map((q, i) => `${q[0].toFixed(1)},${q[1].toFixed(1)}${w ? ',' + (typeof w === 'number' ? w : w(i)) : ''}`).join(' ');
  /* who comes to this. Black, and only what is made of glass or bone has any light on it. kind: 0 opera glasses, 1 a top hat, 2 hair that the people behind have complained about, 3 somebody who came dressed for a different opera, 4 a season ticket since 1911, 5 asleep */
  function listener(g, x, y, k, kind, glass) { at(g, x, y, kind === 5 ? 0.5 : 0, k, () => {
    poly('-25,24! -23,2 -9,-7 9,-7 23,2 25,24!', { rough: 0.6, step: 4 }).fill(g, C.ink); dot(g, 0, -19, 11.5, 13.5, C.ink);
    if (kind === 1) poly('-17,-27! 17,-27! 17,-31! 11,-31! 12,-56! -12,-56! -11,-31! -17,-31!', { rough: 0.5, step: 4 }).fill(g, C.ink);
    if (kind === 2) poly('-15,-16! -21,-36 -15,-60 0,-70 14,-62 21,-38 15,-16!', { rough: 1.6, step: 5 }).fill(g, C.ink);
    if (kind === 3) { poly('-13,-22! -12,-34 0,-40 12,-34 13,-22!', { rough: 0.4 }).fill(g, C.ink); for (const d of [-1, 1]) poly(`${d * 9},-30! ${d * 22},-32 ${d * 28},-46 ${d * 25},-60! ${d * 34},-44 ${d * 30},-24 ${d * 11},-21!`, { rough: 0.4 }).fill(g, C.ink); }
    if (kind === 4) { dot(g, 0, -20, 10, 11, glass); poly('-6,-12! 6,-12! 5,-3! -5,-3!', { rough: 0.3 }).fill(g, glass); for (const d of [-4.4, 4.4]) dot(g, d, -20, 3.2, 3.8, C.ink); line(g, [[-5, -7.6, 1.6], [5, -7.6, 1.6]], C.ink); for (const d of [-2, 1.4]) line(g, [[d, -10, 1], [d, -4, 1]], C.ink); }
    if (kind === 0) { for (const d of [-5.6, 5.6]) { dot(g, d, -20, 6.6, 6.6, C.ink); dot(g, d, -20, 4, 4, glass); } line(g, [[7, -14, 5], [17, 2, 7]], C.ink); }
  }); }
  const WHO = [[[2, 0, 3, 1], [0, 4, 5, 0], [0, 1, 0, 2]], [[0, 1, 0, 2], [3, 0, 4, 1], [0, 3, 4, 1]]];
  function boxes(g, d, H) {
    const TIER = [[40, 52], [112, 60], [192, 78]]; for (const e of [1, 0, 2]) {
      const [lo, tall] = TIER[e], top = lo + tall, fl = band(d, lo - 8), up = band(d, top).reverse(); poly(pts2(fl) + '! ' + pts2(up) + '!', { rough: 1, step: 8 }).fill(g, H.back);
      [[0, 0.24], [0.27, 0.53], [0.56, 0.86], [0.89, 1.22]].forEach(([a, b], i) => {
        const P = (u, h) => round(d, u, h), m = (a + b) / 2, k = 0.62 + 0.72 * m, A = P(a, lo), B = P(b, lo), Ta = P(a, top), Tb = P(b, top), mid = P(m * 0.97, lo), w = (b - a) * 300;
        // a curtain on either side of everybody, and the dark that stands behind them
        for (const [q, T, z] of [[A, Ta, 1], [B, Tb, -1]]) { const i0 = d * z, far = w * 0.34; poly(`${q[0]},${q[1]}! ${T[0]},${T[1]}! ${T[0] + i0 * far * 1.3},${T[1] - 2}! ${q[0] + i0 * far * 0.7},${lerp(q[1], T[1], 0.55)} ${q[0] + i0 * far * 0.34},${q[1]}!`, { rough: 1, step: 6 }).fill(g, H.cloth); brush(`${T[0] + i0 * far * 0.95},${T[1]},1 ${q[0] + i0 * far * 0.5},${lerp(q[1], T[1], 0.5)},${2.6 * k} ${q[0] + i0 * far * 0.22},${q[1]},1`, { rough: 0.7 }).fill(g, H.fold); brush(`${T[0] + i0 * far * 0.5},${T[1]},1 ${q[0] + i0 * far * 0.22},${lerp(q[1], T[1], 0.5)},${2.4 * k} ${q[0] + i0 * far * 0.1},${q[1]},1`, { rough: 0.7 }).fill(g, C.ink); }
        listener(g, mid[0] + d * 2, mid[1] - 12 * k, k * 0.98, WHO[d > 0 ? 1 : 0][e][hallway < 300 && e > 1 && d > 0 ? i ^ 3 : i], H.glass); if (i % 2 && e !== 1) listener(g, mid[0] - d * 21 * k, mid[1] - 7 * k, k * 0.8, (i + e) % 3 ? 5 : 2, H.glass);
        brush(`${B[0]},${B[1]},${5 * k} ${Tb[0]},${Tb[1]},${6 * k}`, { rough: 0.8 }).fill(g, C.ink);
      });
      // the front of the row. Its lower edge has the light, the rest is combed away
      const f0 = band(d, lo - 24), f1 = band(d, lo + 3).reverse(); poly(pts2(f0) + '! ' + pts2(f1) + '!', { rough: 1, step: 7 }).fill(g, H.front); hatch(pts2(f0) + '! ' + pts2(f1) + '!', { a: 1.57 - d * 0.1, s: 7, w: 2.4, fray: 2 }).fill(g, C.ink);
      brush(pts2(band(d, lo + 3), (i) => 3 + i * 0.5), { rough: 0.8 }).fill(g, H.edge); brush(pts2(band(d, lo + 7), 3), { rough: 0.8 }).fill(g, C.ink); brush(pts2(band(d, lo - 24), (i) => 3 + i * 0.9), { rough: 1 }).fill(g, H.edge); brush(pts2(band(d, lo - 31), (i) => 8 + i * 2), { rough: 1.2 }).fill(g, C.ink);
    }
  }
  /* red velvet at the two ends of the picture, whichever picture it is */
  function velvet(g, x, d, w, H) {
    poly(`${x + d * 140},-560! ${x - d * w * 1.5},-560! ${x - d * w * 1.2},-430 ${x - d * w * 0.9},-300 ${x - d * w * 0.4},-170 ${x - d * w * 0.06},-110! ${x - d * w * 0.5},-40 ${x - d * w * 0.8},30! ${x + d * 140},30!`, { rough: 1.6 }).fill(g, C.ink);
    poly(`${x + d * 140},-560! ${x - d * w * 1.3},-560! ${x - d * w},-430 ${x - d * w * 0.7},-300 ${x - d * w * 0.24},-174 ${x + d * 6},-116! ${x - d * w * 0.34},-40 ${x - d * w * 0.6},30! ${x + d * 140},30!`, { rough: 1.6 }).fill(g, H.cloth);
    for (const [k, e] of [[1.16, 4], [0.84, 7], [0.5, 9], [0.14, 10], [-0.3, 9]]) { const at0 = (q) => x - d * w * q; brush(`${at0(k)},-560,2 ${at0(k * 0.76)},-400,${e} ${at0(k * 0.5)},-260,${e * 0.8} ${at0(k * 0.1)},-128,1.6`, { rough: 1, dry: 0.1 }).fill(g, C.ink); brush(`${at0(k - 0.1)},-540,1 ${at0(k * 0.76 - 0.1)},-400,${e * 0.34} ${at0(k * 0.5 - 0.08)},-250,1`, { rough: 0.7, dry: 0.2 }).fill(g, H.fold); brush(`${at0(k * 0.06)},-104,1 ${at0(k * 0.3)},-40,${e * 0.8} ${at0(k * 0.5)},24,${e}`, { rough: 1 }).fill(g, C.ink); }
    brush(`${x - d * w * 0.3},-126,3 ${x - d * 2},-112,9 ${x + d * 60},-116,11`, { rough: 0.8 }).fill(g, C.ink); brush(`${x - d * w * 0.24},-124,1.4 ${x - d * 2},-112,4.6 ${x + d * 60},-116,6`, { rough: 0.6 }).fill(g, H.edge);
  }
  /* the row of shells with the lamps in them, along the edge in front of him, from x 136 outward. What gets out at the top of them is all the light there is on his coat */
  function shells(g, H) {
    for (let i = 0; i < 6; i++) { const x = 160 + i * 51, r = 25; feather(`${x - 25},-18 ${x},-27 ${x + 25},-18`, { n: 8, len: [14, 62], w: 8, dir: -Math.PI / 2 + 0.1, flat: 1 }).fill(g, H.glow); feather(`${x - 20},-18 ${x},-27 ${x + 20},-18`, { n: 6, len: [8, 26], w: 6, dir: -Math.PI / 2 + 0.1, flat: 1 }).fill(g, H.edge); }
    for (let i = 0; i < 6; i++) { const x = 160 + i * 51, r = 25, q = [`${x - r - 3},9!`]; for (let j = 0; j <= 6; j++) { const a = Math.PI * (1 + j / 6); q.push(`${(x + Math.cos(a) * r).toFixed(1)},${(4 + Math.sin(a) * r * 1.12).toFixed(1)}!`); } q.push(`${x + r + 3},9!`); form(q.join(' '), { w: [3, 5], rough: 0.5, step: 4 }).draw(g, H.shell, C.ink); for (let j = 1; j < 7; j++) { const a = Math.PI * (1 + (j - 0.5) / 6); brush(`${x + Math.cos(a) * 6},${6 + Math.sin(a) * 6},1 ${x + Math.cos(a) * r * 0.9},${4 + Math.sin(a) * r},2.8`, { rough: 0.4 }).fill(g, C.ink); } }
  }
  const HALL = { back: '#421a5f', cloth: WINE, fold: C.hot, glass: C.pale, front: C.deep, edge: C.accent, glow: '#4a2f14', shell: C.accent }, FIRE = { glow: WINE, edge: C.hot, shell: C.accent };
  function paintHall(g, v) {
    seed(133000); g.fillStyle = C.ink; g.fillRect(-500, -560, 1000, 1480);
    // the light behind him: wide at the top, where it gives up. Two rags of it, the inner one brighter
    for (const [c, w, n, L] of [[NIGHT, 1, 70, [30, 120]], [GLOOM, 0.74, 60, [24, 100]], [C.deep, 0.5, 50, [18, 80]]]) { poly(`${-300 * w},30! ${-330 * w},-120 ${-300 * w},-${240 * (0.5 + w * 0.5)} ${-180 * w},-${330 * (0.4 + w * 0.6)} 0,-${370 * (0.34 + w * 0.66)} ${180 * w},-${330 * (0.4 + w * 0.6)} ${300 * w},-${240 * (0.5 + w * 0.5)} ${330 * w},-120 ${300 * w},30!`, { rough: 2 }).fill(g, c); feather(`${-320 * w},10 ${-330 * w},-120 ${-300 * w},-${236 * (0.5 + w * 0.5)} ${-180 * w},-${326 * (0.4 + w * 0.6)} 0,-${366 * (0.34 + w * 0.66)} ${180 * w},-${326 * (0.4 + w * 0.6)} ${300 * w},-${236 * (0.5 + w * 0.5)} ${330 * w},-120 ${320 * w},10`, { n, len: L, w: 15, dir: -Math.PI / 2, flat: 1 }).fill(g, c); }
    // the organ stands at the far end, and its tops are somebody else's problem
    for (let i = -5; i <= 5; i++) { const x = i * 37 + 4, w = 30, y = -150 - Math.abs(i) * 15; brush(`${x - w / 2},${y},2 ${x - w / 2},-360,4.4 ${x - w / 2},-560,6`, { rough: 1 }).fill(g, C.ink); brush(`${x + w / 2 - 4},${y},4 ${x + w / 2 - 6},-360,12 ${x + w / 2 - 6},-560,18`, { rough: 1.2 }).fill(g, C.ink); brush(`${x - 6},${y},1 ${x - 7},-300,2.6 ${x - 7},-460,.8`, { rough: 0.8, dry: 0.2 }).fill(g, i % 3 ? C.deep : OLD); poly(`${x - 11},${y + 4}! ${x},${y - 18} ${x + 9},${y + 4}! ${x},${y + 8}`, { rough: 0.6 }).fill(g, C.ink); }
    feather('-230,-560 0,-560 230,-560', { n: 40, len: [90, 220], w: 18, dir: Math.PI / 2, flat: 1 }).fill(g, C.ink);
    hallway = v.r > 330 ? 300 : v.r > 268 ? 225 : 185; for (const d of [-1, 1]) boxes(g, d, HALL);
    const w = v.r > 330 ? 34 : v.r > 268 ? 26 : 18; velvet(g, v.l, -1, w, HALL); velvet(g, v.r, 1, w, HALL);
    g.fillStyle = C.ink; g.fillRect(-500, 2, 1000, 920); brush('-480,4,3 -200,2,5 200,3,5 480,4,3', { rough: 1 }).fill(g, C.accent);
  }
  /* phase two: it turns out the hall was a mouth, and we are in it. The same organ, near by now, and it is burning underneath */
  const STACK = [-404, -356, -308, -260, -212, -164, 128, 176, 224, 272, 320, 368, 416].map((x, i) => [x, -246 - 64 * (1 - Math.min(1, Math.abs(x) / 430)) - 30 * F.hash(i * 5 + 1), 42]);
  function paintThroat(g, v) {
    seed(133400); g.fillStyle = C.ink; g.fillRect(-500, -560, 1000, 1480);
    for (const [c, y, n, L, w] of [['#3f0f1f', -214, 60, [50, 240], 30], [WINE, -190, 60, [30, 130], 26], [C.hot, -130, 56, [30, 130], 22], [C.accent, -40, 50, [20, 100], 17]]) { poly(`-520,40! -520,${y + 24} -260,${y} 0,${y - 40} 260,${y} 520,${y + 24} 520,40!`, { rough: 3 }).fill(g, c); feather(`-500,${y + 26} -260,${y + 2} 0,${y - 36} 260,${y + 2} 500,${y + 26}`, { n, len: L, w, dir: -Math.PI / 2, flat: 1 }).fill(g, c); }
    STACK.forEach(([x, y, w], i) => {
      const d = x < 0 ? 1 : -1, f = form(`${x - w / 2},40! ${x - w / 2},${y}! ${x + w / 2},${y}! ${x + w / 2},40!`, { w: [4, 7], rough: 0.9, step: 9 }); f.draw(g, i % 4 === 1 ? OLD : GLOOM, C.ink);
      f.within(g, () => { poly(`${x - d * w * 0.1},${y - 10}! ${x - d * w * 0.02},${y * 0.5} ${x - d * w * 0.14},50! ${x - d * w},50! ${x - d * w},${y - 10}!`, { rough: 1 }).fill(g, C.ink); feather(`${x - d * w * 0.1},${y} ${x - d * w * 0.02},${y * 0.5} ${x - d * w * 0.14},30`, { n: 22, len: [4, 14], w: 7, dir: d > 0 ? 0 : Math.PI, flat: 1 }).fill(g, C.ink); brush(`${x + d * w * 0.4},${y + 20},1 ${x + d * w * 0.38},${y * 0.5},4.6 ${x + d * w * 0.4},10,7`, { rough: 0.9 }).fill(g, C.hot); brush(`${x + d * w * 0.24},${y + 8},2 ${x + d * w * 0.22},${y * 0.7},2.6 ${x + d * w * 0.22},${y * 0.3},.8`, { rough: 0.6, dry: 0.2 }).fill(g, C.pale); });
      const m = y + 74 + (i % 3) * 12; poly(`${x - w * 0.34},${m}! ${x},${m - w * 0.62} ${x + w * 0.34},${m}! ${x},${m + w * 0.14}`, { rough: 0.5 }).fill(g, C.ink); brush(`${x - w * 0.28},${m + 5},1 ${x},${m + 10},3.6 ${x + w * 0.28},${m + 5},1`, { rough: 0.4 }).fill(g, C.accent); dot(g, x, y, w * 0.56, w * 0.17, C.ink); dot(g, x, y, w * 0.42, w * 0.09, C.hot);
    });
    g.fillStyle = C.ink; g.fillRect(-500, 2, 1000, 920); brush('-480,4,3 -200,2,5 200,3,5 480,4,3', { rough: 1 }).fill(g, C.hot);
  }
  const TEETH = Array.from({ length: 19 }, (_, i) => (i - 9) * 46);
  /* what they stand in: lit where the teeth are, and nothing at all behind that */
  const gums = (g, str, edge, d) => { const q = blot(str, { rough: 2, step: 8 }); q.fill(g, C.deep); const [x0, rest] = [edge.split(' ')[0], edge.split(' ').slice(1).join(' ')]; poly(`${d < 0 ? '-540,-700! 540,-700!' : '-540,300! 540,300!'} ${edge.split(' ').reverse().join(' ')}`, { rough: 2 }).fill(g, NIGHT); feather(`${x0} ${rest}`, { n: 70, len: [10, 34], w: 14, dir: d < 0 ? Math.PI / 2 : -Math.PI / 2, flat: 1 }).fill(g, NIGHT); };
  function paintUpper(g) {
    seed(133500); TEETH.forEach((x, i) => { const u = Math.abs(x) / 414; pipe(g, x + 6, -376 + 196 * Math.pow(u, 1.2) + (i % 2 ? 0 : -20), -660, 42 - (i % 3) * 3, i % 4 === 1 ? C.accent : C.pale, i % 4 === 1 ? C.pale : C.accent); });
    gums(g, '-520,-680! 520,-680! 520,-286! 470,-268 430,-300! 380,-300 330,-342! 290,-344 240,-378! 190,-378 140,-420! 90,-412 40,-446! -10,-434 -60,-444! -110,-408 -160,-416! -210,-370 -260,-372! -310,-322 -350,-328! -400,-280 -450,-300! -490,-262 -520,-284!', '-520,-292 -450,-306 -350,-336 -260,-380 -160,-424 -60,-452 40,-454 140,-428 240,-386 330,-350 430,-308 520,-294', -1);
  }
  function paintLower(g) {
    seed(133700); TEETH.forEach((x, i) => { const u = Math.abs(x) / 414; pipe(g, x - 8, 2 - 146 * Math.pow(u, 1.4) + (i % 2 ? 0 : 16), 260, 44 - (i % 3) * 3, i % 4 === 2 ? C.accent : C.pale, i % 4 === 2 ? C.pale : C.accent); });
    gums(g, '-520,-46! -470,-66 -430,-40! -380,-52 -340,-24! -290,-34 -250,0! 250,0! 290,-32 340,-22! 390,-52 430,-38! 480,-66 520,-44! 520,260! -520,260!', '-520,-38 -430,-32 -340,-16 -250,8 0,12 250,8 340,-14 430,-30 520,-36', 1); g.fillStyle = C.ink; g.fillRect(-500, 24, 1000, 900);
  }
  function buildHall() {
    seed(133900); W = { since: since(), sprites: [] }; const print = (draw, box, zoom = 1) => { const q = F.sprite(draw, box, { still: true, zoom }); W.sprites.push(q); return q; };
    // what comes out of a pipe that has had enough, standing on 0,0, and what used to be on the music stands
    W.jet = ['-17,4! -25,-30 -15,-58 -28,-96! -9,-80 -12,-122 0,-168! 7,-124 17,-136! 15,-88 29,-100! 20,-50 22,-26 17,4!', '-17,4! -22,-24 -27,-62! -11,-54 -19,-100 -7,-142! 2,-104 12,-164! 16,-106 26,-74! 18,-46 24,-20 17,4!'].map((q) => print((g) => { form(q, { w: [3, 6], rough: 1.2, step: 5 }).draw(g, C.hot, C.ink); feather('-13,4 0,0 13,4', { n: 7, len: [44, 118], w: 11, dir: -Math.PI / 2, flat: 1 }).fill(g, C.accent); feather('-6,4 0,1 6,4', { n: 4, len: [24, 62], w: 8, dir: -Math.PI / 2, flat: 1 }).fill(g, C.pale); }, [-38, -176, 38, 12]));
    W.sheet = [0, 1].map((i) => print((g) => { const f = form(i ? '-27,-31! -8,-37 10,-33 29,-38! 25,-6 30,32! 12,38 -8,33 -30,37! -25,4!' : '-30,-34! 2,-28 31,-37! 27,0 32,31! 0,38 -27,32! -33,0!', { w: [3, 6], rough: 0.8 }); f.draw(g, C.pale, C.ink); f.within(g, () => { for (const y of [-20, 2, 23]) { for (let k = -1; k < 2; k++) brush(`-25,${y + k * 4.6},1 0,${y + k * 4.6 + (i ? -2 : 3)},1.5 25,${y + k * 4.6},1`, { rough: 0.3 }).fill(g, C.ink); for (const x of [-15, 1, 15]) { const Y = y + 4 * Math.sin(x * 3 + y); dot(g, x, Y, 3.4, 2.8, C.ink); line(g, [[x + 3, Y, 1.6], [x + 3, Y - 12, 1.6]], C.ink); } } (i ? poly('40,40! 30,6! 6,40!') : poly('-40,-40! -34,-2! -8,-40!')).fill(g, C.deep); }); }, [-38, -42, 38, 42]));
    L.hall = Stage.layer(paintHall, 0.7); L.throat = Stage.layer(paintThroat, 0.7); L.upper = Stage.crisp(paintUpper, 0); L.lower = Stage.crisp(paintLower, 0);
  }
  const later = ['throat', 'upper', 'lower'];
  /* seconds since he lost his temper, 0 before. It always takes the same time, however the number that tells us so gets there, and a scene that is opened
     in the middle of round two has always been in it. shut: the hall closes its mouth, held: nobody can see what is being changed, open: and there it is */
  const RAGE = { shut: 0.13, held: 0.28, open: 0.72, swap: 0.2 };
  function since() { let at = null, last = null; return (t, e) => { if (e <= 0.01) at = null; else if (at === null) at = last !== null && t > last && t - last < 0.3 ? last : t - 99; else if (t < at) at = t - 99; last = t; return at === null ? 0 : t - at; }; }
  /* the jaws meet over the whole picture, and when they part they are gone and the hall is red. which: 0 lower, 1 upper */
  function fangs(g, which, T, s, b) {
    if (T <= 0 || T > RAGE.open + 0.3 || L.upper.dirty || L.lower.dirty) return; const bite = (s.calm ? 0.3 : 1) * (T > RAGE.shut && T < RAGE.held ? Math.sin((T - RAGE.shut) * 60) * 7 * Math.exp(-(T - RAGE.shut) * 12) : 0), shut = Math.pow(clamp(T / RAGE.shut), 2), open = outBack(clamp((T - RAGE.held) / (RAGE.open - RAGE.held)));
    const low = (T < RAGE.held ? lerp(-260, 212, shut) : lerp(212, -330, open)) + bite; if (which && low > 0) { g.fillStyle = NIGHT; g.fillRect(-500, Stage.view.t - 60, 1000, low + 63); }
    g.save(); if (which) L.upper.draw(g, 0, low * Stage.view.s); else L.lower.draw(g, 0, ((T < RAGE.held ? lerp(260, -202, shut) : lerp(-202, 330, open)) - bite) * Stage.view.s); g.restore();
  }
  function world(g, t, s) {
    const T = W.since(t, s.enraged), b = tempo(t);
    if (T > 0 || s.hp < 0.7) { const q = later.find((n) => L[n].dirty); if (q) { L[q].paint(); if (T > 0) later.forEach((n) => { if (L[n].dirty) L[n].paint(); }); } }        // one picture a frame, well before they are needed
    if (T < RAGE.swap) return lay(g, L.hall); lay(g, L.throat);
    // every pipe has its beat, and a short one before it. They never all go at once: that is what the last bar is for
    const loud = 'attack roar hurt'.includes(s.mood) ? 1 : 0, calm = s.calm ? 0.25 : 1;
    STACK.forEach(([x, y], i) => { if (Math.abs(x) > Stage.view.r + 24) return; const turn = ((b.n + i * 5) % 4 + 4) % 4, p = turn ? 0 : Math.pow(1 - b.p, 1.6) * smooth(0, 0.07, b.p), k = Math.max(0.04 + 0.04 * Math.sin(t * 9 * calm + i * 2), p * (0.62 + 0.3 * F.hash(i * 3 + b.n)) * lerp(0.6, 1, calm), loud * (0.7 + 0.16 * Math.sin(t * 17 * calm + i))); at(g, x, y + 1, k > 0.2 ? 0.05 * Math.sin(t * 7 * calm + i * 2) : 0, 0.66 + k * 0.5, () => W.jet[(i + (calm < 1 ? 0 : Math.floor(t * 8))) & 1].draw(g), 0.22 + k * 1.1); });
    papers(g, t, s, 0);
  }
  /* round two is played from memory. Every sheet goes up out of a pipe, over, and down. which: 0 behind him, 1 between him and his lamps */
  function papers(g, t, s, which) {
    for (let i = which; i < 8; i += 2) {
      const T = t * (s.calm ? 0.1 : 0.27) + i * 0.377, n = Math.floor(T), u = T - n, d = (i >> 1) & 1 ? 1 : -1, h = Math.abs(F.hash(n * 13 + i)), x = d * ((which ? 196 : 165) + 170 * h * (Stage.view.r > 330 ? 1 : 0.4) + 50 * u * (h - 0.3)) + Math.sin(u * 9 + i) * 16, y = which ? lerp(-330, 40, u * u * 0.4 + u * 0.6) + 14 * Math.sin(u * 14 + i) : -262 - 150 * Math.sin(Math.min(1, u * 1.15) * Math.PI) + 70 * u;
      if (Math.abs(x) > Stage.view.r + 50 || y < Stage.view.t - 120) continue; const c = Math.cos(u * 12 + i * 2), z = (which ? 0.86 : 0.6) + 0.14 * h; at(g, x, y, Math.sin(u * 7 + i) * 0.7 + d * 0.2, z * (0.34 + 0.66 * Math.abs(c)), () => W.sheet[c > 0 ? 0 : 1].draw(g), z);
    }
  }

  /* ================================================================ THE MAESTRO, from the front row
     head space: 0,0 is the middle of his mouth, at scene 2,-204. there are no eyes. there have been complaints.
       mouth  w l r top open skew, key length of the upper teeth, low, grit 0..1        rise  turns the comet of hair upward, wild blows it about
       glove  wrist x y turn, size; hand see glove(); sleeve the elbow                 baton length, aim its angle, limp 0..1, in 1 it is stuck in his hair instead
       conduct 0..1 how much of the four-beat pattern the arm is beating               wing  how far the tails are spread
       over   the glove comes out over the page      sink he leaves, bow first
       peep   0..1 the fringe is up. there were eyes after all, and lids over them; cross 0..1 they meet at his nose      iris their size
       hook   0..1 the management has a stick with a bend in it      yank it pulls      stand 0..1 how hard he holds on to the page
       and for his hair in round two: sing 0..1 it goes along with its own beats, high it stands on end, puff it gives itself airs, fear it ducks, busy there is something in it,
       flung thrown outward (below 0: a deep breath in), limp there is nobody left to hold it up */
  /* side as for her: 1 the palm, -1 the back. What he puts to his own face or chest is seen from the back, what he shows to the hall is the palm */
  const PINCH = { f: [[0.12, 0.16, 0.94, 0], [0, 0.08, 0.98, 0], [-0.14, 0, 1, 0], [-0.34, -0.06, 1.04, 0]], t: [0.2, 0.1, 1] }, BURST = { f: [[-0.62, 0.12, 1, 0], [-0.2, 0.06, 1, 0], [0.24, 0, 1, 0], [0.72, 0.04, 1.05, 0]], t: [-1.15, 0.2, 1] };
  const spread = (y) => y + F.below(y, 241);                          // five fingers in the air, every one of them under the bar
  const wide = (y) => y + F.below(y, 262);                            // and when they grow before the whole orchestra comes in
  /* where the page begins close beside him the open hand comes nearer and stands up straighter, or it is a hand of three fingers. k: how open it is */
  const beside = (x, y, a, k = 1) => { const q = k * clamp(F.within(x, 107 + 110 * a) / 50); return [x - q * Math.min(28, F.within(x, 60)), y, lerp(a, Math.min(a, -0.32), q)]; };
  const SHH = { f: [[-0.02, 0.01, 1.02, 0], [0.08, 0, 1, 0.9], [0.2, 0, 1, 0.94], [0.36, 0, 1, 0.98]], t: [0.1, 0.3, 0.9] }, CLAMP = { f: [[-0.5, -0.4, 0.96, 0], [-0.3, -0.42, 1, 0], [-0.06, -0.42, 1, 0], [0.24, -0.34, 1, 0]], t: [-0.75, -0.3, 1] }, PRESS = { f: [[0.02, 0.3, 1, 0], [0.2, 0.34, 1.02, 0], [0.4, 0.34, 1, 0], [0.62, 0.3, 1, 0]], t: [-0.66, 0.2, 0.95] }, CLENCH = { f: [[-0.1, -1.05, 0.8, 0.1], [0.24, 0, 1, 1.06], [0.3, 0, 1, 1.06], [0.36, 0, 1, 1.02]], t: [-0.9, 1.3, 1] };
  const GASP = { f: [HOLD.f[0], ...BURST.f.slice(1)], t: HOLD.t };       // three fingers jump, two keep hold of what is left
  const EASE = { f: [[-0.5, -0.62, 0.92, 0], [0.02, -0.4, 0.96, 0], [0.3, -0.3, 1, 0], [0.66, -0.16, 1, 0]], t: [-0.5, 0.35, 1] };         // the same hand with nothing in it
  const SLAP = { f: [[-0.44, 0.02, 1.04, 0], [-0.12, 0, 1.06, 0], [0.18, 0, 1.04, 0], [0.54, 0, 1.08, 0]], t: [-0.86, 0.2, 1] }, HEART = { f: [[-0.2, -0.1, 1, 0], [-0.02, -0.12, 1.02, 0], [0.16, -0.12, 1, 0], [0.4, -0.1, 1, 0]], t: [-0.9, 0.3, 1] };
  /* the big one, in seconds. three taps, one long breath in, and down. the sound effect is cut to the same table */
  const TUTTI = { dur: 1.62, taps: [0, 0.13, 0.26], swell: 0.42, slam: 1.24 };
  const MAN = {
    idle: {
      x: 0, y: 0, turn: 0.03, size: 1, mouth: { w: 46, l: -8, r: -17, top: 2, open: 28, key: 17, low: 0, grit: 0, skew: 0.1 }, tongue: 1.1, rise: 0, wild: 0.15, wing: 0,
      glove: [212, -90, 0.03], size2: 1.16, hand: HOLD, side: 1, sleeve: [286, 34], baton: 1, aim: -0.25, limp: 0, in: 0, conduct: 1, over: 0, sink: 0, own: 1, drum: 1, sweat: 0, peep: 0, lids: 0.2, iris: 0.62, cross: 0, hook: 0, yank: 0, stand: 0, 
      sing: 1, high: 0, puff: 0, fear: 0, flung: 0, droop: 0,
    },
    /* perfetto. fingers to the lips, a kiss, and off it goes */
    smug: (mt, t) => { const u = (mt * 0.7) % 1, kiss = smooth(0.34, 0.44, u) * (1 - smooth(0.47, 0.5, u)), k = outBack(clamp((u - 0.48) / 0.13)) * (1 - smooth(0.88, 1, u)), out = Math.min(1, k); return { x: 6 * kiss - 4 * k, y: -8 + 6 * kiss - 5 * k, turn: -0.12 + 0.09 * kiss - 0.03 * k, mouth: { w: 40 - 13 * (1 - out) - 6 * kiss, l: lerp(-4, -11, out), r: lerp(-7, -15, out), top: 4 - 2 * kiss, open: lerp(9 - 5 * kiss, 27, out), key: 13, low: 0, grit: out, skew: 0.2 }, tongue: 0, rise: 0.1 + 0.12 * k, wing: 0.1 + 0.14 * k, glove: beside(lerp(176 - 14 * kiss, 190, k), lerp(20 - 12 * kiss, -98, k), lerp(-0.64, -0.02, k), out), hand: F.mix(PINCH, BURST, out), side: lerp(-1, 1, out), sleeve: [270, 10], baton: 0.8, aim: -0.7, in: 1, conduct: 0, own: 0.4, drum: 0, sing: 0, puff: 1 }; },
    /* some people chew their pencil */
    think: (mt, t) => { const c = Math.sin(t * 9), slow = Math.sin(t * 2.6); return { x: 2 * slow, y: 2 + 1.5 * c, turn: 0.1 + 0.02 * slow, mouth: { w: 27 + c * 2, l: 2, r: -1 + c * 3, top: 4 + c * 2, open: 8 + c * 5, key: 6, low: 0, grit: 0.3, skew: 0.3 + c * 0.3 }, tongue: 0, rise: -0.06, glove: [170 + slow * 3, -78 + c, -0.42 + slow * 0.03], sleeve: [270, 40], baton: 0.46, aim: -1.02 + 0.03 * c, conduct: 0, own: 0.5, wing: -0.05, sing: 0.22 }; },
    rattled: (mt, t) => { const j = Math.exp(-mt * 5), q = Math.sin(t * 36); return { x: q * (1.6 + 3 * j) - 8 * j, y: -14 - 14 * j, turn: 0.1 + 0.08 * j, mouth: { w: 46 + 2 * q, l: 16, r: 12, top: 4, open: 26 + 14 * j + Math.sin(t * 31) * 3, key: 12, low: 10, grit: 1, skew: -0.2 + 0.1 * q }, tongue: 0, rise: 0.45 + 0.4 * j, wild: 1, wing: 0.22 + 0.3 * j, glove: [214 + q * 2, -126 - 12 * j, -0.34], hand: CLAMP, sleeve: [288, -6], in: 1, conduct: 0, own: 0, drum: 0, sweat: 1, sing: 0, high: 0.3 + 0.4 * j, fear: 0.35 }; },
    /* the high note. it was not in the score, and it is not coming from him so much as through him */
    hurt: (mt, t, s) => { const f = manHit(mt, s), hold = 0.38 + 0.26 * f, z = 1 - smooth(hold, hold + 0.1, mt), v = Stage.calm ? 0 : Math.sin(t * 52) * 3, late1 = Math.max(0, mt - hold), wob = Math.cos(late1 * 19) * Math.exp(-late1 * 6); return {
      x: -8 + v * 0.5 * z, y: lerp(4 + 9 * wob, -20, z), turn: -0.07 - 0.05 * f * z + 0.05 * wob * (1 - z), size: 1.06, mouth: z > 0.4 ? { w: 33 + 4 * f - v * 0.4, l: 4, r: 2, top: -10, open: 82 + 66 * f * Math.min(1, 0.7 + mt * 3) + v, key: 17, low: 12, grit: 0, skew: 0 } : { w: 27 + 3 * wob, l: 13, r: 6, top: 3, open: 15 + 4 * wob, key: 9, low: 0, grit: 1, skew: 0.5 }, tongue: z > 0.4 ? 1.2 : 0, rise: lerp(-0.3 + 0.3 * wob, 0.8 + 0.4 * f, z), wild: 1, wing: 0.3 + 0.5 * f * z + 0.1 * wob, 
      glove: beside(214 + v * 0.6 * z, spread(lerp(-110, -156, z)), 0.34 - 0.2 * (1 - z)), hand: BURST, sleeve: [300, -20], baton: 0, conduct: 0, own: 0, drum: 0, sing: 0, high: z * (0.7 + 0.3 * f), flung: z * (0.5 + 0.5 * f), fear: 0.4 * (1 - z) }; },
    /* he can hear it. now he would like to see it */
    dread: (mt, t) => { const k = smooth(0, 0.9, mt), q = Math.sin(t * 33); return { x: -12 - 4 * k, y: 14 + 8 * k, turn: -0.03 - 0.03 * k, size: 1.12, mouth: { w: 25, l: 13, r: 11, top: 2, open: 13 + q * 2, key: 8, low: 0, grit: 1, skew: 0 }, tongue: 0, rise: 0.06 - 0.1 * k, wild: 0.3, wing: 0.1 - 0.2 * k, peep: 1, lids: 0.04, iris: 0.36 - 0.08 * k, glove: [218 + Math.sin(t * 35) * 1.4, -128, -0.1], size2: 1, hand: HOLD, sleeve: [290, 20], baton: 1.02, aim: -1.03, conduct: 0, own: 0, drum: 0, sweat: 1, sing: 0, fear: 1 }; },
    /* everyone in the hall breathes in */
    windup: (mt, t) => { const k = smooth(0, 1.1, mt), j = Stage.calm ? 0 : smooth(0.1, 0.9, mt); return { x: Math.sin(t * 45) * 1.8 * j, y: 4 + 8 * k, turn: 0.04 - 0.03 * k, size: 1.02 + 0.08 * k, mouth: { w: 48 + 6 * k, l: -11 - 4 * k, r: -15 - 5 * k, top: 4, open: 30 + 5 * k, key: 18, low: 0, grit: 1, skew: 0 }, tongue: 0, rise: 0.3 + 0.4 * k, wild: 0.4 + 0.4 * k, wing: 0.16 + 0.4 * k, glove: [204 - 6 * k + Math.sin(t * 43) * 2.6 * j, -138 - 16 * k + Math.sin(t * 39) * 2.6 * j, 0.04 + 0.08 * k], hand: CLENCH, sleeve: [290, -20], baton: 1.1, aim: -0.38 + Math.sin(t * 41) * 0.025 * j, conduct: 0, own: 0, drum: 0, sing: 0, high: 0.25 + 0.5 * k, flung: -0.7 * k }; },
    attack: (mt, t) => {
      const tap = TUTTI.taps.reduce((m, q) => Math.max(m, mt >= q - 0.02 && mt < q + 0.1 ? 1 - Math.abs((mt - q - 0.02) / 0.08) : 0), 0), up = smooth(TUTTI.swell, 1.12, mt), down = clamp((mt - 1.17) / 0.06), late1 = smooth(1.42, 1.62, mt), quake = mt > 1.24 && !Stage.calm ? Math.sin(mt * 90) * Math.exp(-(mt - 1.24) * 12) : 0;
      return {
        x: quake * 5, y: track(mt, [[0, 6], [0.4, 2], [1.14, -30], [1.24, 34, true], [1.42, 30], [1.6, 0]]) - 3 * tap, size: track(mt, [[0.4, 1.04], [1.14, 0.98], [1.24, 1.18, true], [1.42, 1.15], [1.6, 1]]), turn: track(mt, [[0.4, 0.04], [1.14, 0.16], [1.24, -0.09, true], [1.42, -0.07], [1.6, 0.02]]) + 0.03 * tap,
        mouth: { w: lerp(46, 58, up), l: -10, r: -14, top: lerp(2, -8, up), open: track(mt, [[0, 16], [0.4, 18], [1.14, 58], [1.24, 84, true], [1.42, 78], [1.6, 34]]) - 4 * tap, key: 18, low: lerp(0, 10, up), grit: 0.8 * (1 - smooth(0.42, 0.56, mt)), skew: 0 }, tongue: up, rise: lerp(0.5, 0.95, up) - down * 0.5 - late1 * 0.4, wild: lerp(0.3, 1, up), wing: lerp(0.2, 0.8, up) - down * 0.95 + late1 * 0.2,
        glove: mt < 0.4 ? [182, -34 + 18 * tap, -0.66 - 0.2 * tap] : track(mt, [[0.4, [182, -34, -0.66]], [0.55, [176, -26, -0.72]], [1.0, beside(212, wide(-214), 0.3, 1.02)], [1.14, beside(216, wide(-232), 0.34, 1.02)], [1.24, [150, -28, -2.42], true], [1.42, [152, -32, -2.4]], [1.62, [212, -90, 0.03]]]), size2: track(mt, [[0.4, 1.16], [1.14, 1.32], [1.24, 1.64, true], [1.42, 1.6], [1.62, 1.16]]), hand: mt < 0.5 ? HOLD : F.mix(HOLD, SLAP, smooth(0.5, 1.1, mt) * (1 - late1)), side: track(mt, [[1.14, 1], [1.22, -1, true], [1.42, -1], [1.54, 1]]), sleeve: track(mt, [[0.4, [270, 20]], [1.14, [310, -90]], [1.24, [330, -200], true], [1.42, [330, -196]], [1.62, [284, 30]]]),
        baton: mt < 0.6 ? 1 : 0, aim: mt < 0.4 ? -1.35 - 0.24 * tap : track(mt, [[0.4, -1.35], [0.5, -1.52], [0.6, -0.5]]), in: 0, conduct: 0, own: 0, drum: 0, over: mt > 1.18 && mt < 1.56 ? 1 : 0, sing: 0, high: mt < 0.42 ? 0.1 * tap : Math.max(0.2 * smooth(0.42, 0.56, mt), up * 0.75 + down * 0.35 - late1 * 0.8), puff: 0.7 * (1 - smooth(0.42, 0.56, mt)), flung: -0.9 * up * (1 - down) + 1.25 * down * (1 - late1),
      };
    },
    /* the whole hall is meant to hear this, and the one next door */
    roar: (mt, t) => { const q = Math.sin(t * 22), v = Stage.calm ? 0 : 1, k = outBack(clamp(mt / 0.3)); return { x: Math.sin(t * 47) * 2.6 * v, y: -4 - 6 * k + Math.sin(t * 41) * 2 * v, turn: Math.sin(t * 3) * 0.06, size: 1.02 + 0.1 * k, mouth: { w: 58, l: -8, r: -10, top: -26, open: 70 + 18 * k + q * 5, key: 21, low: 12, grit: 0, skew: 0 }, tongue: 1.1, rise: 0.9, wild: 1, wing: 0.72 + 0.05 * q, glove: beside(204 + Math.sin(t * 33) * 2 * v, spread(-166), -0.08 + 0.03 * q), hand: BURST, sleeve: [290, -20], baton: 0, conduct: 0, own: 0, drum: 0, sing: 0, high: 0.92 + 0.08 * q, flung: 0.5 + 0.12 * q }; },
    /* a bow. it goes on a little long, and somebody in the wings has a hook for that. the hair holds the last note until there is nobody left to hold it for */
    dying: (mt, t) => {
      const k = track(mt, [[0.12, 0], [0.34, 1], [0.52, 1], [0.66, 0]]), h = clamp((mt - 0.5) / 0.16), tug = (u) => (u > 0 ? Math.exp(-u * 7) * Math.sin(Math.min(1, u * 14) * Math.PI * 0.5) : 0), pull = tug(mt - 0.86) * 34 + tug(mt - 1.2) * 58 + (mt > 1.38 ? tug((t * 1.25) % 1) * 22 : 0), z = smooth(1.5, 2.5, mt), shock = smooth(0.66, 0.72, mt);
      return { x: 4 + pull, y: 40 * k - 6 * shock, turn: 0.06 + 0.42 * k + pull * 0.005, size: 1 + 0.08 * k, mouth: shock > 0.5 ? { w: 24 + pull * 0.3, l: 9, r: 8 - pull * 0.2, top: 2, open: 17 + pull * 0.7, key: 8, low: 6, grit: pull > 6 ? 1 : 0, skew: pull * 0.012 } : { w: 44, l: -8, r: -12, top: 3, open: 15, key: 12, low: 0, grit: 1, skew: 0.1 }, tongue: 0, rise: -0.5 * k + pull * 0.012, wild: 0.3 + 0.6 * shock, wing: 0.4 - 0.7 * k + pull * 0.01, hook: h, yank: z * z * 620 + pull,
        glove: [lerp(212, 236, k) + pull * 0.4, spread(lerp(-104, -30, k) - 60 * shock) + 4 * Math.sin(t * 9) * shock, lerp(0.1, 0.16, k)], hand: shock > 0.5 ? BURST : EASE, sleeve: [286, 20], baton: 0, conduct: 0, own: 0, drum: 0, sink: 90 * smooth(1.9, 3, mt), sing: 0, high: 0.55 * (1 - 0.6 * smooth(0.5, 1.4, mt)), droop: smooth(0.4, 1.3, mt) };
    },
    /* a line. through the first chair of everything. it has blown his hair up, and it turns out the rumours about his eyes are true */
    crossed: (mt, t) => { const j = track(mt, [[0, -0.7], [0.07, 1.3, true], [0.15, 0.6], [0.3, 0.74]]), done = smooth(0.09, 0.15, mt); return { x: 22 * j, y: 15 * j, turn: 0.15 * j, size: 1.1, mouth: mt < 0.12 ? { w: 34, l: 6, r: 0, top: -6, open: 40, key: 12, low: 8, grit: 0, skew: 0.8 } : { w: 13, l: 5, r: 4, top: 0, open: 1.6, key: 0, low: 0, grit: 0, skew: 0.2 }, tongue: 0, rise: 0.35 * (1 - done) - 0.06, wild: 0.6 * (1 - done), wing: 0.3 - 0.3 * done, peep: outBack(clamp((mt - 0.02) / 0.1)), lids: 0.16, iris: 0.6, cross: done, glove: [186 + 4 * j, -44 + 4 * j, -0.52], size2: 1.12, hand: HEART, side: -1, sleeve: [276, 26], baton: 0, conduct: 0, own: 0, drum: 0, sing: 0 }; },
  };
  const MAN_ACT = {
    pace: { idle: 0.62, smug: 0.5, think: 0.5, rattled: 0.18, hurt: 0.06, dread: 0.15, windup: 0.52, attack: 0.08, roar: 0.2, dying: 0.15, crossed: 0.05 }, jolt: ['rattled', 'hurt', 'dread', 'attack', 'dying', 'crossed'], bow: { glove: 0.18, sleeve: 0.1 },
    parts: { mouth: [0.04, 0.46, 0, 0.8], tongue: [0, 0.4, 0, 0], x: [0.1, 0.74, 0.16, 0.9], y: [0.08, 0.72, 0.2, 1.1], turn: [0.1, 0.8, 0.2, 1.2], size: [0.1, 0.8, 0.2, 1], glove: [0.12, 0.86, 0.12, 1.1], size2: [0.12, 0.86, 0.1, 1], sleeve: [0.06, 0.88, 0.1, 0.8], hand: [0.18, 0.7, 0, 0.6], side: [0.2, 0.7, 0, 0], aim: [0.22, 0.78, 0.12, 1.6], baton: [0.16, 0.3, 0, 0], rise: [0.18, 0.9, 0.1, 1.2], wild: [0.1, 0.8, 0, 0], wing: [0.24, 0.96, 0.14, 1.4], peep: [0, 0.3, 0, 0.8], over: [0, 0.01, 0, 0], in: [0, 0.01, 0, 0], drum: [0, 0.2, 0, 0], conduct: [0.3, 0.7, 0, 0], sweat: [0.1, 0.3, 0, 0], sing: [0.1, 0.5, 0, 0], hook: [0, 0.01, 0, 0], yank: [0, 0.01, 0, 0], sink: [0, 0.01, 0, 0] },
  };
  /* L: how much is loaded on the page. 0.3 one eye comes out from under the hair, 0.6 the grin has stopped meaning anything, 1 he is behind his notes, and they
     have changed */
  function manNerves(p, L, t) {
    const see = smooth(0.1, 0.3, L), stiff = smooth(0.38, 0.62, L), cling = smooth(0.74, 0.98, L), look = (e, l) => { const u = t % e; return smooth(0, 0.1, u) * (1 - smooth(l, l + 0.14, u)); }, peek = Math.max(cling, see * look(2.8, 0.9) * 0.55, stiff * look(1.4, 0.7) * 0.6), q = Math.sin(t * 43) * (Stage.calm ? 0 : 1), j = stiff * 0.6 + cling * 1.6, mx = F.mix, O = {};
    O.mouth = mx(mx(p.mouth, { w: 47 + q * stiff, l: -3, r: -8, top: 3, open: 21, key: 14, low: 0, grit: 1, skew: 0.08 * q }, stiff), { w: 40 + q, l: 11, r: 8, top: 1, open: 19, key: 11, low: 0, grit: 1, skew: 0.1 * q }, cling); O.tongue = p.tongue * (1 - stiff);
    O.x = p.x + 30 * cling + q * j; O.y = p.y - 5 * stiff + 18 * cling; O.turn = p.turn - 0.02 * peek + 0.19 * cling; O.peep = Math.max(p.peep, peek); O.lids = lerp(lerp(0.34, 0.2, stiff), 0.02, cling); O.iris = lerp(0.6, 0.34, cling); O.sweat = Math.max(p.sweat, stiff * 0.3 + cling * 0.7); O.rise = p.rise - 0.1 * stiff - 0.2 * cling; O.wild = lerp(p.wild, 0.3, stiff); O.wing = p.wing - 0.12 * stiff - 0.2 * cling;
    O.conduct = p.conduct * (1 - 0.6 * stiff) * (1 - cling); O.own = p.own * (1 - 0.6 * stiff); O.stand = cling; O.glove = mx(p.glove, [180 + q * 1.4, -70 + q, -0.5], cling); O.sleeve = mx(p.sleeve, [290, 30], cling); O.size2 = lerp(p.size2, 1, cling); O.hand = mx(p.hand, PRESS, cling); O.side = lerp(p.side, -1, cling); O.baton = p.baton * (1 - smooth(0.05, 0.4, cling)); O.in = cling > 0.5 ? 0 : p.in; O.drum = lerp(p.drum, 1.6, stiff) * (1 - cling);
    O.sing = p.sing * (1 - stiff); O.puff = Math.max(p.puff * (1 - cling), stiff * (1 - cling)); O.fear = Math.max(p.fear, cling);
    return Object.assign({}, p, O);
  }
  /* where the beats land: down, in, out, up. `in` stops well short of his mouth: the grin is the picture, and nothing may cross it */
  const PATTERN = [[6, 46], [-9, 22], [30, 4], [8, -50]];
  /* and how much is meant by it: eight bars, no two alike */
  const FORCE = [0.8, 1, 0.62, 1.2, 0.86, 1.06, 0.5, 1.32];

  function buildMaestro() {
    seed(135000); G = { sprites: [], act: actor(MAN, MAN_ACT), look: F.gaze(300), air: thrown(), s: { nerve: late(1.5, 1), lean: late(1.8, 1), hx: late(1.3, 0.9), swing: late(1.7, 0.28), sway: late(2, 0.3), fall: late(2.2, 0.32), rise: late(3.2, 0.4), wing: late(1.8, 0.34), cue: late(3.4, 0.5) } }; buildGloves(); seed(135100);
    const mir = (q) => q.replace(/(^|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');
    G.span = form('-210,-122 -186,-160 -140,-146 -92,-112 -50,-94 -16,-78 -6,-54 -12,-34! -70,-34 -132,-24! -148,-48 -172,-78 -204,-98', { w: [3, 7], shade: 1 });
    G.spanSh = blot('-128,-16! -140,-52 -160,-76 -186,-94 -216,-110! -216,-60! -128,-10!'); G.spanLn = all(['-34,-68,.8 -74,-91,5.6 -116,-116,.8', '-62,-66,.8 -96,-87,5.8 -134,-110,.8', '-92,-56,.8 -118,-75,5.4 -148,-100,.8'], brush);
    // tails like wings
    G.coat = form('-124,-150 -66,-172 -30,-152! 34,-152! 70,-172 128,-148 156,-84 190,0 206,60! -206,60! -190,0 -152,-84', { w: [2, 4] });
    const wing = '-92,-160! -170,-206 -262,-236 -356,-232 -452,-190 -536,-104! -474,-112 -428,-92! -456,-30 -524,60! -110,60! -120,-60';      // no window is wide enough for their ends, but behind GO! he is seen whole: there they are the two points of a tailcoat
    G.wing = [form(wing, { w: [4, 11], step: 7 }), form(mir(wing), { w: [4, 11], step: 7 })];
    // their lining is red. The light comes from below and gets as far up as it can
    const lining = '-130,60! -128,-40 -150,-104! -230,-136 -330,-140 -420,-108! -428,-60 -462,0! -490,60!', rag = '-142,-100 -230,-132 -330,-136 -424,-104', pleats = ['-150,50,9 -152,-40,6 -166,-130,1', '-206,54,10 -214,-50,7 -236,-160,1', '-268,54,10 -286,-50,7 -320,-170,1', '-334,54,10 -362,-40,7 -408,-140,1'], glints = ['-176,50,1 -182,-30,3.6 -198,-110,.8', '-300,50,1 -322,-36,3.6 -352,-116,.8'];
    G.lining = [1, 0].map((left) => { const m = left ? (q) => q : mir; return { red: merge(blot(m(lining), { step: 16 }), lean(feather(m(rag), { n: 26, len: [10, 52], w: 13, dir: -Math.PI / 2, flat: 1, flip: !left }))), fold: all(pleats.map(m), brush, { step: 18 }), lit: all(glints.map(m), brush, { step: 18 }) }; });
    G.shirt = form('-28,-152! 32,-152! 52,-90 74,60! -74,60! -50,-90', { w: [2, 5] }); G.shirtSh = blot('26,-160! 38,-60 34,60! 90,60! 60,-160!');
    G.lapel = all(['-30,-154! -78,-120! -66,-96! -78,-88! -40,60! -96,60! -120,-60 -92,-150!', '34,-154! 82,-118! 70,-94! 82,-86! 44,60! 100,60! 124,-60 96,-148!'], blot); G.lapelLn = all(['-74,-119,1 -92,-122,5 -112,-108,1', '78,-117,1 96,-120,5 116,-106,1'], brush);
    G.tie = form('-6,-10! -40,-34 -55,-2 -42,28 -6,10! 7,10! 45,31 57,3 44,-33 7,-12!', { w: [2.4, 6.4], shade: 0.9 }); G.tieSh = all(['-10,-1,.8 -28,-4,5 -46,-12,.8', '11,1,.8 30,4,5 47,12,.8'], brush);
    // what can be seen of him from here
    G.face = form('-58,-74 -66,-30 -64,8 -46,38 -22,56 0,60 24,56 48,36 66,6 67,-32 58,-76 0,-100', { w: [2.4, 6.4] });
    G.faceSh = blot('-90,-120! 90,-120! 90,70! 24,70! 46,42 56,12! 48,-24! 30,-56! 0,-42 -30,-56! -40,-28 -60,-34! -90,-20!');
    G.faceFe = merge(lean(feather('46,68 47,42 55,14 47,-20', { n: 12, len: [5, 17], w: 6, dir: Math.PI + 0.25, flat: 1 })), hatch('-62,-22! -52,-26! -48,4! -52,30! -64,10!', { a: 0.5, s: 5.4, w: 2, fray: 5 }));
    G.nose = form('-9,-62! -13,-43 -28,-32 -23,-17 0,-12 23,-17 28,-32 13,-43 9,-62!', { w: [1.6, 5] }); G.nostrils = merge(blot('-18,-25 -11,-31.5 -5,-27 -9,-20', { step: 2 }), blot('18,-25 11,-31.5 5,-27 9,-20', { step: 2 }));
    G.cheeks = all(['-61,-4,.8 -55,-18,4.6 -45,-26,.8', '-15,50,.8 0,45.6,4.6 15,50,.8'], brush);
    G.ear = form('62,-30! 74,-46 88,-40 88,-20 76,-2 64,-4!', { w: [1.8, 5] });
    // what does not bend is painted once, and then it is a picture: his front, his bow tie, and his face as long as his mouth is shut, by day of round one and of round two
    const print = (draw, box, zoom = 1) => { const q = F.sprite(draw, box, { still: true, zoom }); G.sprites.push(q); return q; };
    G.front = [C.deep, C.hot].map((c) => print((g) => { G.coat.black(g, C.ink); G.shirt.draw(g, C.pale, C.ink); G.shirt.within(g, () => G.shirtSh.fill(g, C.deep)); G.lapel.fill(g, c); G.lapelLn.fill(g, C.ink); for (const y of [-96, -62, -28]) { dot(g, 0.8, y + 0.8, 6.4, 6.2, C.ink); dot(g, 0, y, 3.6, 3.4, C.accent); } }, [-216, -182, 216, 70]));
    G.bow = print((g) => { G.tie.draw(g, C.hot, C.ink); G.tieSh.fill(g, C.ink); dot(g, 1.4, 0.2, 11, 12, C.ink); dot(g, 0.4, -1, 7.2, 8.2, C.hot); }, [-66, -46, 68, 44], 1.05);
    G.shut = [C.deep, C.ink].map((c) => print((g) => { G.face.draw(g, C.pale, C.ink); G.face.within(g, () => { G.faceSh.fill(g, c); G.faceFe.fill(g, c); }); G.nose.draw(g, C.pale, C.ink); G.nostrils.fill(g, C.ink); G.cheeks.fill(g, C.ink); }, [-78, -112, 82, 72], 1.05));
    seed(135500); G.shells = [HALL, FIRE].map((H) => print((g) => shells(g, H), [128, -94, 452, 12])); seed(135600);
    G.hairDry = pulls(['-60,-130,3 -130,-172,10 -220,-172,8 -300,-136,3|4', '-76,-92,3 -130,-112,9 -210,-116,7 -286,-72,3|4', '-84,-52,3 -130,-70,8 -190,-44,5 -232,-6,2|4', '0,-158,2 44,-152,8 78,-120,7 86,-70,3|4'], 2); G.hair = form('70,-30! 92,-60 100,-104 82,-142 40,-164 -10,-168! -70,-196 -150,-200 -250,-170 -350,-110! -262,-136 -206,-128! -262,-100 -330,-46! -238,-82 -176,-84! -220,-52 -262,4! -186,-44 -134,-54! -156,-24 -170,18! -118,-24 -86,-34! -94,-10 -98,12! -74,-18 -62,-46! -47,-20! -34,-50! -20,-36! 2,-61! 23,-37! 37,-55! 53,-26!', { w: [3, 9], step: 5 });
    G.hairSh = all(['-80,-60! -130,-90 -200,-104 -300,-70! -220,-112 -160,-124 -100,-100!', '-70,-44! -110,-64 -160,-58 -230,-10! -170,-74 -120,-88 -80,-70!', '-60,-110! -140,-150 -230,-150 -320,-116! -240,-172 -150,-176 -60,-140!', '72,-14! 62,-52 76,-84 64,-120! 104,-140 130,-60 112,-6!', '-65,-42! -47,-16! -34,-46! -20,-32! 2,-57! 23,-33! 37,-51! 53,-22! 74,-26! 78,-52 66,-76! 47,-82! 38,-110! 27,-84 8,-85! -4,-114! -15,-84 -33,-80! -45,-106! -51,-76 -70,-62!'], blot, { step: 5 });
    G.hairHi = all(['-84,-56,.8 -126,-52,7.6 -164,-6,.8', '22,-150,.8 54,-138,7.6 72,-108,.8'], brush);       // one gleam on the comet and its answer over the ear
    // round two. his hair
    G.beast = form('88,56! 106,30 108,2 100,-20! 130,-20 162,-34! 128,-46 94,-46! 112,-66 134,-96! 96,-82 62,-66! 66,-88 58,-118! 34,-92 12,-70! 2,-94 -20,-120! -26,-92 -38,-68! -68,-88 -104,-104! -86,-76 -78,-54! -124,-70 -176,-72! -134,-48 -100,-32! -148,-30 -214,-4! -156,0 -106,4! -136,20 -178,58! -128,46 -98,36! -98,54 -86,72! -72,62 -60,50! -48,82! -32,50! -14,79! 4,48! 20,77! 38,48! 54,73! 68,50!', { w: [3, 9], step: 6 });
    G.beastFr = blot('-90,78! -106,50 -92,38! -64,42 -30,46 8,42 48,46 82,34! 104,30 94,62! 82,66 68,52! 54,76! 38,50! 20,80! 4,50! -14,82! -32,52! -48,86! -60,52! -76,68!', { step: 6 });
    // every parting is a wedge, its point towards where it all grows from
    G.beastSh = all(['104,-22! 84,-4 90,18 80,44! 130,56! 140,-24!', '-176,-12! -102,-36! -52,-31! -100,-20!', '-140,-70! -80,-58! -44,-42! -84,-46!', '-84,-92! -36,-72! -26,-46! -48,-60!', '-16,-102! 14,-74! 8,-46! -4,-64!', '56,-100! 66,-68! 42,-44! 48,-66!', '118,-74! 98,-46! 62,-36! 86,-52!', '-130,34! -108,0! -62,4! -96,14!'], blot, { step: 6 });
    G.beastLn = all(['-62,-34,.8 -78,-6,4.6 -66,30,.8', '-24,-52,.8 -40,-14,5.6 -30,36,.8', '10,-46,.8 2,-8,5.4 14,36,.8', '44,-40,.8 50,-10,5 42,32,.8', '78,-24,.8 82,2,4 72,28,.8'], brush);        // and the strands between them
    G.beastHi = brush('-104,-52,.8 -138,-64,6 -166,-69,.8');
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
    if (grit > 0.05 || m.low > 1) {                                   // the lower row is one bar, and never touches the keys
      const P = [], d = lerp(m.low, open * 0.5, grit); for (let i = 0; i <= 14; i++) { const k = i / 14, a = U(k), y = lerp(lerp(l, r, k), top + open, Math.pow(4 * k * (1 - k), 0.55)) + 4; P.push([a[0], Math.max(y - d, a[1] + h * (1 - Math.abs(k - 0.5) * 0.4) + 3)]); }
      g.fillStyle = c.teeth; g.beginPath(); P.forEach((q) => g.lineTo(q[0], q[1])); g.lineTo(H + 9, top + open + 9); g.lineTo(-H - 9, top + open + 9); g.fill();
    }
    g.restore();
  }
  /* four beats to the bar. the arm arrives exactly on the beat and spends the rest of it pretending that was easy */
  function beating(b) {
    const bar = (((b.n >> 2) % 8) + 8) % 8, i = b.n & 3, A = PATTERN[i], B = PATTERN[(i + 1) & 3], e = Math.pow(b.p, 2.4), up = Math.sin(Math.min(1, b.p * 1.25) * Math.PI) * 24, k = i === 3 ? lerp(FORCE[bar], FORCE[(bar + 1) % 8], e) : FORCE[bar]; return [lerp(A[0], B[0], e) * k, (lerp(A[1], B[1], e) - up) * k];
  }
  function reach(t, p, s, lean, b, low = 0) {
    const k = p.conduct * (1 - lean) * (s.calm ? 0.4 : 1), q = beating(b), dx = q[0] * k, dy = q[1] * k, hush = lean > 0 ? smooth(0, 0.7, lean) : 0;
    const out = { x: p.glove[0] + dx, y: p.glove[1] + dy * 0.8, a: p.glove[2] + (dx * 0.003 - dy * 0.0042) + b.hit * -0.06 * k, size: p.size2, side: p.side, hand: p.hand, ex: p.sleeve[0], ey: p.sleeve[1], aim: p.aim + dx * 0.005 - dy * 0.0055, baton: p.baton };
    if (out.baton > 0.5) { const len = 242 * out.baton, room = gripped(out, out.baton, 1.1).y - Stage.view.t - 6; if (Math.cos(out.aim) * len > room) out.aim = -Math.acos(clamp(room / len, 0.2, 1)); }      // the tip of the stick is what he conducts with: when it would go up under the bar, it leans over instead
    if (hush) { const bow = Math.sin(hush * Math.PI) * 34; out.x = lerp(out.x, 135, hush) + bow; out.y = lerp(out.y, -48 + low, hush) + bow * 0.6; out.a = lerp(out.a, -1, hush); out.hand = F.mix(p.hand, SHH, hush); out.side = lerp(p.side, -1, hush); out.ex = lerp(out.ex, 290, hush); out.ey = lerp(out.ey, 40, hush); out.baton = p.baton * (1 - smooth(0, 0.3, hush)); }
    if (out.side > 0 && p.over < 0.5) { const k = F.within(out.x, reaches(out.hand, out.a, out.size) * smooth(0, 0.5, Math.cos(out.a))); out.x -= k; out.ex -= k; }      // his little finger stays in the window, also on the beat that goes out furthest
    return out;
  }
  /* he has a moment to himself, and a set of teeth. v: seconds. six notes, and the last one is wrong */
  const TUNE = [[1, 3], [1.32, 5], [1.64, 7], [1.96, 6], [2.13, 4], [2.72, 9]];
  function plays(p, v) {
    const on = smooth(0.05, 0.62, v) * (1 - smooth(3.55, 4.1, v)), oops = smooth(2.78, 2.88, v) * (1 - smooth(3.12, 3.2, v)), proud = smooth(3.12, 3.24, v) * (1 - smooth(3.7, 4.1, v)); let i = 0; while (i < 5 && v >= TUNE[i][0] + 0.1) i++; const [at0, k] = TUNE[i], was = i ? TUNE[i - 1] : [0.6, 3], go1 = smooth(was[0] + 0.08, at0 - 0.05, v), key = lerp(was[1], k, go1), hit = TUNE.reduce((m, q) => m + Math.exp(-Math.pow((v - q[0]) * 17, 2)), 0), x = -50 + 100 * (key + 0.5) / 11, near = TUNE.find((q) => Math.abs(v - q[0]) < 0.09);
    const mouth = F.mix({ w: 50, l: -15, r: -19, top: 5, open: 25, key: 18, low: 0, grit: 0, skew: 0 }, { w: 27, l: 5, r: 3, top: 3, open: 13, key: 9, low: 0, grit: 1, skew: 0.3 }, oops); if (proud) Object.assign(mouth, F.mix(mouth, { w: 60, l: -20, r: -25, top: 4, open: 28, grit: 1 }, proud));
    return Object.assign({}, p, { conduct: p.conduct * (1 - on), mouth: F.mix(p.mouth, mouth, on), tongue: p.tongue * (1 - on), hand: F.mix(p.hand, SHH, on), side: lerp(p.side, -1, on), glove: F.mix(p.glove, [157 + x + 44 * oops, -14 - 17 * hit + 22 * oops, -0.9], on), sleeve: F.mix(p.sleeve, [290, 40], on), baton: v < 0.3 || v > 3.9 ? p.baton : 0, in: v > 0.3 && v < 3.9 ? 1 : 0, turn: p.turn + 0.1 * oops - 0.05 * hit * on - 0.06 * proud, y: p.y + 4 * hit * on - 5 * oops, rise: p.rise + 0.2 * oops, play: near ? near[1] : -1 });
  }
  /* round two: he puts the stick into his hair for a moment, as always, and this time he does not get all of it back. v: seconds */
  function feeds(p, v) {
    const on = smooth(0.05, 0.6, v) * (1 - smooth(3.3, 3.9, v)), snap = v > 1.3 ? Math.exp(-(v - 1.3) * 4.5) : 0, ate = v > 1.3 && v < 3.6, look = smooth(1.5, 1.7, v) * (1 - smooth(2.7, 3, v));
    return Object.assign({}, p, { conduct: p.conduct * (1 - on), glove: F.mix(p.glove, [226 + 34 * snap - 16 * look, -152 + 40 * snap + 44 * look, -0.24 + 0.3 * snap], on), hand: F.mix(p.hand, F.mix(HOLD, GASP, clamp(snap * 1.6)), on), sleeve: F.mix(p.sleeve, [300, -10], on), baton: ate ? 0.3 : lerp(p.baton, 0.66, on), aim: lerp(p.aim, -1.4 + 0.5 * snap + 0.7 * look, on), turn: p.turn - 0.07 * on + 0.1 * snap, y: p.y + 5 * on + 8 * snap,
      mouth: F.mix(p.mouth, v < 1.3 ? { w: 30, l: -5, r: -8, top: 3, open: 7, key: 8, low: 0, grit: 0.6, skew: 0.2 } : { w: 36, l: 9 * snap, r: 7 * snap, top: 3, open: 14 + 14 * snap, key: 10, low: 0, grit: 1, skew: 0.2 }, on), sing: p.sing * (1 - on), high: Math.max(p.high, smooth(0.6, 0.95, v) * (v < 1.3 ? 0.8 : 0)), busy: smooth(1.36, 1.5, v) * (1 - smooth(2.9, 3.1, v)) });
  }
  /* everything about him that has to be the same for the head and for the hand on the page */
  function manNow(s, t) {
    s = leaving(s, t); let p = G.act(s, t); const T = W.since(t, s.enraged), two = T > RAGE.swap, M = moment(t, s, 9.4, 2, [4, 4.2], 2.4), L = G.s.nerve(t, 'idle smug think'.includes(s.mood) ? s.load || 0 : 0); if (L > 0.01) p = manNerves(p, L, t);
    const lean = G.s.lean(t, M && M.kind === 0 ? smooth(0, 0.9, M.v) * (1 - smooth(3.4, 3.9, M.v)) : 0), v = M && M.kind === 1 ? M.v : null; if (v !== null) p = two ? feeds(p, v) : plays(p, v); p = narrow(p, 'glove', 'sleeve', 1.3); return { s, p, T, two, v, lean: s.mood === 'idle' ? lean : 0 };
  }
  const CRUST = { fill: C.pale, shade: C.ink, ink: C.ink, edge: 0.55, grip: C.hot };
  function arm(g, t, p, h) {
    const w = [h.x + Math.sin(h.a) * -34 * h.size, h.y + Math.cos(h.a) * 34 * h.size];
    tube(g, [[h.ex, h.ey, 98], [lerp(h.ex, w[0], 0.6), lerp(h.ey, w[1], 0.6), 88], [w[0], w[1], 72 * h.size]], C.ink, { w: [2, 3], ink: C.ink, blunt: 0.2, round: 1 }); line(g, [[h.ex - 30, h.ey - 6, 1], [lerp(h.ex, w[0], 0.5) - 23, lerp(h.ey, w[1], 0.5) - 6, 13], [w[0] - 18, w[1] + 4, 1]], C.deep); line(g, [[h.ex + 16, h.ey - 42, 1], [h.ex + 41, h.ey - 8, 8], [h.ex + 28, h.ey + 33, 1]], C.deep);      // light round the elbow: a sleeve that ends in the dark ends in an arm
    const k = turned(h.side), stick = () => { if (h.baton > 0.08 && p.in < 0.5) at(g, ...GRIP, (h.aim - h.a) * k.flip, 1.1 / h.size / k.x, () => baton(g, h.baton, CRUST, p.limp, h.aim), 1.1 / h.size); };
    at(g, h.x, h.y, h.a, h.size * k.x, () => glove(g, h.hand, { ...GLOVE, turn: h.a, flip: k.flip, back: k.back, prop: stick }), h.size);
  }
  /* shoulder to elbow, both sides */
  function shoulders(g, s, h) {
    const k = slip(s), q = elbow(manSeat(), MITT(), s.lift), ex = lerp(q[0], -250, k), ey = lerp(q[1], 90, k), m = [lerp(-112, ex, 0.45), lerp(-104, ey, 0.45) + 16]; tube(g, [[-108, -104, 96], [m[0], m[1], 104], [ex, ey, 100]], C.ink, { w: [2, 3], ink: C.ink }); line(g, [[-136, -138, 1], [m[0] - 6, m[1] - 38, 22], [lerp(-112, ex, 0.86), lerp(-104, ey, 0.86) - 40, 1]], C.deep);
    const n = [lerp(118, h.ex, 0.5) + 6, lerp(-108, h.ey, 0.5) - 6]; tube(g, [[112, -104, 96], [n[0], n[1], 104], [h.ex, h.ey, 98]], C.ink, { w: [2, 3], ink: C.ink, round: 1 }); line(g, [[126, -138, 1], [n[0] + 20, n[1] - 34, 22], [lerp(118, h.ex, 0.86) + 30, lerp(-108, h.ey, 0.86) - 28, 1]], C.deep);
  }
  /* the last thing anybody expects under there. e {lid, iris, look} */
  function lovely(g, x, y, r, e, side) {
    dot(g, x + 1.2, y + 1.4, r + 3.6, r + 3.4, C.ink); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.fillStyle = C.pale; g.fillRect(x - r, y - r, r * 2, r * 2); const ir = r * e.iris, px = x + e.look.x * r * 0.44, py = y + e.look.y * r * 0.44; dot(g, px, py, ir + 2.2, ir + 2.2, C.ink); dot(g, px, py, ir, ir, C.deep); dot(g, px, py, ir * 0.56, ir * 0.56, C.ink); dot(g, px - ir * 0.34, py - ir * 0.36, ir * 0.36, ir * 0.36, C.pale); dot(g, px + ir * 0.42, py + ir * 0.4, ir * 0.17, ir * 0.17, C.pale);
    const h = y - r + r * 2 * clamp(e.lid); g.fillStyle = e.lid > 0.25 ? C.hot : C.ink; g.beginPath(); g.moveTo(x - r * 1.2, y - r * 1.2); g.lineTo(x + r * 1.2, y - r * 1.2); g.lineTo(x + r * 1.2, h); g.quadraticCurveTo(x, h - 4 + e.lid * 9, x - r * 1.2, h); g.fill(); g.restore();
    const H = clamp(h, y - r * 0.9, y + r * 0.8), z = Math.sqrt(Math.max(0.1, 1 - Math.pow((H - y) / r, 2))) * r; line(g, [[x - side * (z + 7), H - 1, 1], [x - side * z * 0.7, H - 1, 6], [x, H + (e.lid - 0.3) * 8, 7], [x + side * z * 0.8, H + 1, 4], [x + side * (z + 1), H + 2, 1]], C.ink);
    for (let i = 0; i < 3; i++) { const u = 1 - i * 0.62, X = x - side * z * u, Y = H - 2 + (1 - u * u) * (e.lid - 0.3) * 8, a = -Math.PI / 2 - side * (0.25 + u * 0.75), l = 17 + 5 * Math.max(0, u); line(g, [[X, Y, 6.4], [X + Math.cos(a) * l * 0.6, Y + Math.sin(a) * l * 0.6 + 1, 4.4], [X + Math.cos(a - side * 0.35) * l, Y + Math.sin(a - side * 0.35) * l, 0.8]], C.ink); }
    line(g, [[x - side * r * 0.8, y + r * 1.04 + 2, 0.8], [x, y + r * 1.26 + 2, 3.6], [x + side * r * 0.7, y + r * 1.06 + 2, 0.8]], C.ink);
  }
  /* over, round the neck, and thank you. Whoever pulls it stands in the wings: the stick comes in over the right edge of the picture and stays there, in front of his arm and everything else. Only the crook goes where his neck goes */
  function crook(g, p, low) {
    const a = Math.min(0.3, p.yank * 0.0012), c = Math.cos(a), d = Math.sin(a), on = ([x, y, w]) => { const X = x + (1 - p.hook) * 420, Y = y + low; return [p.yank + X * c - Y * d, X * d + Y * c, w]; };
    const bend = [[40, -126, 15], [-34, -129, 15], [-71, -151, 15], [-73, -183, 15], [-45, -201, 14], [-29, -187, 12]].map(on), A = bend[0], E = [Math.max(Stage.view.side ? 900 : Stage.view.r, 237, A[0]) + 90, low - 70], L = Math.hypot(E[0] - A[0], E[1] - A[1]), u = (E[0] - A[0]) / L, v = (E[1] - A[1]) / L, q = [[E[0], E[1], 15], [lerp(E[0], A[0], 0.5), lerp(E[1], A[1], 0.5), 15], ...bend];
    line(g, q.map((k) => [k[0] + 1, k[1] + 1.4, k[2] + 9]), C.ink); line(g, q, C.pale); for (let l = 24; l < L; l += 36) { const x = A[0] + u * l, y = A[1] + v * l; line(g, [[x + u * 7 + v * 9, y + v * 7 - u * 9, 2], [x, y, 6.4], [x - u * 7 - v * 9, y - v * 7 + u * 9, 2]], C.hot); }
  }
  /* pinned to his shirt front, so that he does not forget what he is there for. It hangs on its pin and stays there: a hand or a chin may well pass in front of it, but it does not come and go with his moods. In round two his hair does the reading */
  const CUE = { x: -8, y: -76 };
  function cue(g, t, s, h, T, swing) {
    const free = T <= 0; if (s.mood !== G.cued) { G.cued = s.mood; if (s.moodT > 0.2) G.s.cue(t, -1); }        // a still picture has no time to settle: asked twice in one instant, it jumps
    const k = clamp(G.s.cue(t, free ? 1 : 0), 0, 1.12); if (k < 0.3) return;
    at(g, CUE.x, CUE.y, -0.05 + swing + (1 - Math.min(1, k)) * 0.9, k, () => { for (const [e, x, y, c] of [[4.6, 4, 6, C.ink], [4.2, 0, 0, C.ink], [0, 0, 0, C.pale]]) { g.fillStyle = c; g.beginPath(); for (const [X, Y] of [[-57, -1], [58, -4], [60, 50], [-55, 53]]) g.lineTo(X + Math.sign(X) * e + x, Y + (Y > 20 ? e : -e) + y); g.closePath(); g.fill(); } at(g, 1, 29.5, -0.02, 0.88, () => say(g, 'LOUDER', 0, 0, 27.5, 0, C.ink, 'Thick'), 1.04); dot(g, 1, 6, 7, 7, C.ink); dot(g, 0, 5, 4.8, 4.8, C.hot); dot(g, -1.4, 3.4, 1.4, 1.2, C.pale); });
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
      const d = i ? 1 : -1, fl = spread + hit * 0.16 + Math.sin(t * 1.1 + i) * 0.03 * still * alive, w = (x, y, o) => { const r = Math.max(0, Math.abs(x) - 92) / 340; o[0] = x + Math.sin(t * 2 + y * 0.02 + i) * 6 * r * still + d * r * r * fl * 30; o[1] = y - r * fl * 210 * lerp(1, 0.3, clamp((y + 90) / 150)) + Math.sin(t * 2.4 + x * 0.018) * 9 * r * still; };
      q.black(g, C.ink, w); const l = G.lining[i]; l.red.fill(g, WINE, w); l.fold.fill(g, C.ink, w); l.lit.fill(g, C.hot, w);
    });
    at(g, 0, 60, Math.sin(b.n * 1.57 + b.p) * 0.012 * p.own * still, 1, () => { g.translate(0, -60); shoulders(g, s, h); G.front[two ? 1 : 0].draw(g); cue(g, t, s, h, T, hit * 0.03 - clamp(dTurn, -0.3, 0.3) * 0.5); });
    g.restore();
    at(g, 2 + p.x * 0.25, lerp(-136, hy + 72 * size, two ? 1 : 0.4), hit * 0.05 + turn * 0.3 + clamp(dx * 0.014, -0.35, 0.35) + p.cross * 0.45, 1 + hit * 0.05, () => G.bow.draw(g));
    if (two && !p.cross) papers(g, t, s, 1);
    { const q = G.shells[two ? 1 : 0], k = 1 + 0.16 * b.hit * (s.calm ? 0 : 1); g.save(); g.scale(1, k); q.draw(g); g.scale(-1, 1); q.draw(g); g.restore(); }
    if (two) fangs(g, 0, T, s, b);
    // ---- head
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size);
    const rise = Math.min(1.2, G.s.rise(t, p.rise) + clamp(T * 8)), wild = Math.max(p.wild, clamp(T * 8) * 0.5) * still * (0.2 + 0.8 * alive), whip = Math.sin(b.n * Math.PI + b.p * 3.4) * p.own * still, drag = clamp(dTurn * 1.2 - dy * 0.011, -0.5, 0.7);
    const mane = (x, y, o) => { const d = clamp((-x - 40) / 270), w = clamp((Math.hypot(x, y + 90) - 70) / 100), a = rise * 1.15 * d + (whip * 0.1 + drag * (0.5 + 0.8 * d)) * d + Math.sin(t * 2.2 - d * 4) * 0.05 * d * still * alive, X = x + 30, Y = y + 100, c = Math.cos(a), n = Math.sin(a); o[0] = X * c - Y * n - 30 + Math.sin(t * 9 - d * 9 + y * 0.03) * 5 * wild * w; o[1] = X * n + Y * c - 100 + Math.cos(t * 8 - d * 8 + x * 0.02) * 6 * wild * w - Math.max(0, rise) * 16 * w; if (p.peep > 0.02) { const k = p.peep * smooth(-132, -52, y) * smooth(-116, -70, x); o[1] -= k * 62; o[0] += k * 10; } };
    G.ear.draw(g, C.pale, C.ink);
    const drop = Math.max(0, p.mouth.open + s.talk * 10 - 34) * 0.8, jaw = (x, y, o) => { const k = smooth(-6, 54, y); o[0] = x * (1 - drop * 0.001 * k); o[1] = y + drop * k; }, dusk = two ? C.ink : C.deep;
    const lifted = p.peep > 0.02 ? (x, y, o) => { jaw(x, y, o); o[1] -= 64 * clamp(p.peep) * (1 - smooth(-30, 4, y)); } : jaw;      // the shadow of the fringe goes up with the fringe
    if (drop < 0.05 && p.peep <= 0.02) G.shut[two ? 1 : 0].draw(g); else { G.face.draw(g, C.pale, C.ink, jaw); G.face.within(g, () => { G.faceSh.fill(g, dusk, lifted); G.faceFe.fill(g, dusk, jaw); }, jaw); G.nose.draw(g, C.pale, C.ink); if (p.peep > 0.02) dot(g, 0, -62, 9, 4.6, C.pale); G.nostrils.fill(g, C.ink); G.cheeks.fill(g, C.ink, jaw); }        // with the fringe up the nose has no lid
    const m = { ...p.mouth }, sing = p.own * still * (p.conduct > 0.5 ? 1 : 0), odd = b.n & 1, loud = FORCE[(((b.n >> 2) % 8) + 8) % 8]; m.open += (odd ? 13 * loud : -4) * sing * (1 - b.p) + s.talk * 24 * Math.abs(Math.sin(t * 11)); m.w += (odd ? -5 : 4) * sing * (1 - b.p);
    if (lean) { m.w = lerp(m.w, 66, lean * lean); m.l = lerp(m.l, -26, lean); m.r = lerp(m.r, -30, lean); m.open = lerp(m.open, 22, lean); m.grit = lerp(m.grit, 1, lean); m.top = lerp(m.top, 6, lean); m.skew *= still; }
    keys(g, m, { tongue: p.tongue * still, play: p.play !== undefined ? p.play : jig && p.own > 0.3 && still > 0.5 && p.conduct > 0.5 ? (b.n * 5 + (b.p > 0.5 ? 3 : 0)) % 11 : -1, throat: two ? C.hot : C.ink, t });
    if (p.peep > 0.12) { const lx = clamp((s.look.x - hx) / 260, -1, 1), shut = p.cross > 0.5 ? smooth(0.9, 1.04, s.moodT) * (1 - smooth(1.1, 1.25, s.moodT)) : F.blink(t, 2.9, 0.4); for (const [x, side] of [[-25, 1], [25, -1]]) lovely(g, x, -58, 18, { lid: Math.max(p.lids, shut), iris: p.iris, look: { x: lerp(lx, side, p.cross), y: lerp(0.95, 0.5, p.cross) } }, side); }
    if (two) beast(g, t, outBack(clamp((T - 0.34) / 0.34)), p, b, still * jig, dx / size, dy / size); else { G.hair.draw(g, C.accent, C.ink, mane); G.hair.within(g, () => { G.hairSh.fill(g, C.ink, mane); G.hairDry.fill(g, C.ink, mane); }, mane); G.hairHi.fill(g, C.pale, mane); }
    if (p.in > 0.5) at(g, 60, -120, -0.9, 0.8, () => baton(g, 0.8, CRUST, 0, -0.9));
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-24, -56, 19], [24, -56, 19]], mouth: [0, Math.max(-4, m.top - 2), Math.min(44, m.w)], chin: [0, 56 + drop], brow: [-4, -98, 48], top: two ? [-14, -206, 74, 40] : [6, -160, 74, 50], k: 0.86 });
    if (p.sweat > 0.1) for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.6 + i * 0.37) % 1, z = i < 1 ? Math.min(1, p.sweat * 2.2) : p.sweat; if (z > 0.2) F.drop(g, d * (74 + u * 70), -20 - 8 * i + u * u * 90 - u * 40, 8 * z * (1 - u * 0.5), d > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, C.pale, C.ink); }
    g.restore();
    g.restore();
    if (two) fangs(g, 1, T, s, b);
    const letgo = 'attack hurt roar dying crossed'.includes(s.mood), air = G.air(t, h.baton > 0.6 && p.in < 0.5 && (!letgo || s.mood === 'attack') ? gripped(h, h.baton, 1.1) : null, letgo); if (air && letgo) h.baton = 0;
    if (p.yank) h.x += p.yank; if (p.over < 0.5) arm(g, t, p, h); if (air) airborne(g, t, air, CRUST); if (p.hook > 0.01) crook(g, p, two ? 40 : 0);
    g.restore();
    if (T > 0 && !two) { fangs(g, 0, T, s, b); fangs(g, 1, T, s, b); }
  }
  /* round two: his hair has been listening the whole time, and now it joins in. It goes up on its own beats, and only up: his face is underneath and has to stay where it is. lx, ly: how far it is behind his head */
  function beast(g, t, k, p, b, live, lx, ly) {
    const i4 = ((b.n % 4) + 4) % 4, on = i4 === 2 ? 0.25 : Math.pow(1 - b.p, 0.7), sing = p.sing * live * on, busy = p.busy || 0, lift = Math.max(p.puff * 14, p.high * 62, busy * 9 * Math.abs(Math.sin(t * 9.5)), sing * (i4 === 0 ? 44 : 26)), shake = live * (p.high * Math.sin(t * 44) * 2.4 + p.fear * Math.sin(t * 36) * 2 + busy * Math.sin(t * 19) * 2.4), air = 1 - p.cross, sq = clamp(ly * 0.006, -0.12, 0.12);
    const comb = (x, y, o) => { const q = 1 - smooth(-46, 20, y), r = clamp((Math.hypot(x, y) - 84) / 90); o[0] = x * (1 + 0.0012 * lift * q) + (Math.sin(t * 2.1 + y * 0.03) * 5 * live * air + lx * 0.7) * r + Math.sin(t * 9 + x * 0.04 + y * 0.03) * 3 * r * (p.high + 0.2) * live * air + shake; o[1] = y - lift * q + (Math.cos(t * 1.8 + x * 0.022) * 6 * live * air + ly * 0.7) * r + p.droop * 26 * r * (1 - 0.8 * smooth(-4, 56, y)); };
    at(g, -14 + lx * 0.25, -128 + p.fear * 10 - p.peep * 44 + ly * 0.2, Math.sin(b.n * 1.57 + b.p) * 0.03 * p.own * live + p.droop * 0.2 + lx * 0.004 - p.peep * 0.09, (0.5 + 0.5 * k) * (1 + p.flung * 0.06 - p.fear * 0.1) * (1 - sq), () => {
      G.beast.draw(g, C.accent, C.ink, comb); G.beast.within(g, () => G.beastSh.fill(g, C.ink, comb), comb); G.beastFr.fill(g, C.ink, comb); G.beastLn.fill(g, C.ink, comb); G.beastHi.fill(g, C.pale, comb);
    }, (0.5 + 0.5 * k) * (1 + p.flung * 0.06 - p.fear * 0.1) * (1 + sq));
  }
  function bossHand(g, t, state) {
    const { s, p, lean } = manNow(state, t), b = tempo(t), bar = b.n >> 2;
    const tap = (i) => { const d = Math.max(1, p.drum), k = (b.p * 4 * d) % 4 - [0, 1, 2, 3][bar % 3 === 1 ? 3 - i : i], rest = ((b.n * 5 + bar * 2) % 7 + 7) % 7 < 2 && p.drum < 1.5 ? 0 : 1; return Math.min(1, p.drum) * (1 - lean) * rest * (s.calm ? 0.4 : 1) * (k > -0.5 && k < 0.7 ? Math.sin((k + 0.5) / 1.2 * Math.PI) : 0); };
    g.save(); if (p.sink) g.translate(0, p.sink * 0.3); slips(g, s, 260, manSeat(), tap, (q, drum) => pianist(g, q, 118, -6, { ...GLOVE, s: MITT(), drum, lift: s.lift, press: Math.max(s.hurt, p.stand) })); if (p.over >= 0.5) arm(g, t, p, reach(t, p, s, 0, b)); g.restore();
  }

  /* ================================================================ TUTTI  (page space) */
  /* one note, standing on x, y (the middle of its head). s: height of the head */
  function note(g, x, y, s, rot, fill, ink, flag = 0, open = 0) {
    at(g, x, y, rot, s / 20, () => {
      const w = Math.min(6, 60 / s + 2.4);
      for (const [e, c] of [[w, ink], [0, fill]]) { g.fillStyle = c; g.fillRect(9 - e * 0.6, -52 - e * 0.6, 4 + e * 1.2, 50 + e); if (flag) { g.beginPath(); g.moveTo(11 - e * 0.6, -52 - e); g.quadraticCurveTo(15, -36, 26 + e, -28 - e * 0.4); g.quadraticCurveTo(32 + e, -18, 24 + e * 0.4, -6 + e); g.quadraticCurveTo(26 - e * 0.4, -22, 11, -30 + e); g.fill(); } g.save(); g.rotate(-0.36); g.beginPath(); g.ellipse(0, 0, 13.5 + e, 9.6 + e, 0, 0, TAU); g.fill(); g.restore(); }
      if (open) { g.save(); g.rotate(-0.75); g.fillStyle = ink; g.beginPath(); g.ellipse(0, 0, 8.6, 4.4, 0, 0, TAU); g.fill(); g.restore(); }
      else dot(g, -5, -3, 3.4, 1.8, ink === C.ink && fill === C.hot ? C.pale : fill, -0.6);
    });
  }
  /* a note on every square he is looking at. On the beat they hop */
  function telegraph(g, t, a) { const near = a.turnsLeft <= 1, b = tempo(t); a.cells.forEach((c, i) => { const z = c.size, hop = Stage.calm ? 0 : ((b.n + i) % 2 ? b.hit : b.hit * 0.35) * z * (near ? 0.09 : 0.05); note(g, c.x - z * 0.09, c.y + z * 0.2 - hop, z * 0.4, -0.04 + 0.05 * Math.sin(b.n * 1.57), C.hot, C.ink, 1); }); }
  function rays(g, x, y, r0, r1, n, sd, col) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i + 0.4 * F.hash(i * 5 + sd)) / (n * 2) * TAU, r = i % 2 ? r0 : r1 * (1 + 0.28 * F.hash(i * 11 + sd)); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fillStyle = col; g.fill(); }
  /* three taps, one long breath, and all together: the notes jump, hang in the air as long as he holds it, and come down as what they are, an O each */
  const attack = {
    dur: TUTTI.dur, hit: TUTTI.slam / TUTTI.dur,
    draw(g, p, a) {
      const t = p * TUTTI.dur, calm = Stage.calm, H = Stage.view.pageH / 2, u = t - TUTTI.slam, tap = TUTTI.taps.reduce((m, q) => Math.max(m, t >= q && t < q + 0.13 ? Math.sin((t - q) / 0.13 * Math.PI) : 0), 0), up = smooth(TUTTI.swell, 1.06, t), fall = clamp((t - 1.12) / (TUTTI.slam - 1.12));
      if (u >= 0 && u < 0.36) { const v = u / 0.36, r = 60 + 420 * v; for (const [e, c] of [[8, C.ink], [0, C.hot]]) { g.lineWidth = (14 + e) * (1 - v); g.strokeStyle = c; g.beginPath(); g.ellipse(40, -H, r, r * 0.92, 0, 0.12, Math.PI - 0.12); g.stroke(); } }
      a.cells.forEach((c, i) => {
        const z = c.size, late = u - Math.min(i, 6) * 0.018, sd = a.seed * 7 + i * 31;
        if (late < 0) {
          const k = fall * fall, air = z * (tap * 0.1 + up * 0.55) * (1 - k), j = calm ? 0 : up * (1 - k) * z * 0.02; if (up > 0.02) dot(g, c.x, c.y + z * 0.3, z * lerp(0.1, 0.26, up), z * lerp(0.04, 0.08, up), C.ink);
          note(g, c.x - z * 0.09 + Math.sin(t * 61 + i) * j, c.y + z * 0.2 - air + Math.cos(t * 53 + i) * j, z * (0.4 + 0.12 * up), -0.16 * up * (1 - k), C.hot, C.ink, 1); return;
        }
        const die = clamp((late - 0.17) / 0.19), k = late < 0.05 ? lerp(0.5, 1.25, late / 0.05) : lerp(1.25, 1, clamp((late - 0.05) / 0.1)), f = k * (1 - die * die); if (f < 0.04) return;
        rays(g, c.x, c.y, z * 0.44 * f, z * 0.78 * f, 13, sd, C.ink); rays(g, c.x, c.y, z * 0.36 * f, z * 0.64 * f, 13, sd, C.pale); for (const [w, col] of [[0.2, C.ink], [0.12, C.hot]]) { g.lineWidth = z * w * f; g.strokeStyle = col; g.beginPath(); g.ellipse(c.x, c.y, z * 0.26 * f, z * 0.26 * f, 0, 0, TAU); g.stroke(); }
      });
    },
  };
  /* during the change: the first of him to arrive is a pair of white gloves. They come out of what used to be her shoulders, take her by the
     headphones, and press */
  function morphBeat(g, t, p) {
    const k = (p - 0.262) / 0.08; if (k < 0 || k > 1.8) return; const e = k < 1 ? k * k * k : 1, arc = Math.sin(clamp(k) * Math.PI), push = k > 1 ? outBack(clamp((k - 1) / 0.22)) : 0, out = clamp((k - 1.42) / 0.38), jig = k > 1 && !Stage.calm ? Math.sin(t * 60) * 1.6 * (1 - out) : 0;
    for (const d of [-1, 1]) {
      const x = d * (lerp(270, 150, e) + arc * 74 - push * 34 + out * out * 330) + jig, y = lerp(150, -92, e) - arc * 40 + out * out * 200, a = d * lerp(1.5, -0.42, e), f = turned(1 - 2 * smooth(0.45, 0.9, e)), w = [x - Math.sin(a) * 40, y + Math.cos(a) * 40];
      tube(g, [[d * 66, 30, 96], [d * lerp(190, 236, e) + d * out * 60, lerp(120, 26, e) + out * 60, 92], [w[0], w[1], 76]], C.ink, { w: [2, 4], ink: C.ink, blunt: 0.3 }); line(g, [[d * 120, 6, 1.5], [d * lerp(170, 214, e), lerp(90, -12, e), 7], [w[0] + d * 14, w[1] + 6, 1.5]], C.deep);
      at(g, x, y, a, d * 1.24 * f.x, () => glove(g, F.mix(BURST, PRESS, e), { ...GLOVE, turn: a, flip: d * f.flip, back: f.back }), 1.24);        // open hands, and then we only see the backs of them
    }
  }

  function build() { L = {}; buildRoom(); buildViola(); buildHall(); buildMaestro(); for (const k in L) if (!later.includes(k) && k !== 'color' && k !== 'dusk') L[k].paint(); G.sprites.forEach((q) => q.bake()); R.metro[0].bake(); }
  function free() { if (!L) return; for (const k in L) L[k].free(); G.sprites.forEach((q) => q.free()); R.sprites.forEach((q) => q.free()); W.sprites.forEach((q) => q.free()); R = V = W = G = L = null; }
  BT.Scenes = BT.Scenes || {};
  BT.Scenes.music = { moods: ['crossed'], palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat };
})(window.BT = window.BT || {});

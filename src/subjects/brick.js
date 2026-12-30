/* TIC TAC GO: Detention. Brick, repeating fifth grade for the third time.

     ROOM    a board, wiped. Two layers: he sits, he stands
     THINGS  the candy, his milk, and a desk that has not come off since the first fifth grade
     HANDS   two of them. One says MINE
     BRICK   poses, then parts, then draw
   He is a wall. A wall does not wave its arms: he is slow, he stops dead, and everything around him (desk, milk, candy)
   does the jumping. He never raises his voice, so when he roars he puts a finger to his lips.
   At half health he gets up, and the desk comes along. When he has lost it finally breaks, he can breathe, and you get it all back. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outCubic, noise1, seed, merge, form, blot, brush } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner, mix } = F, Stage = BT.Stage;

  const C = { ink: '#170d0a', deep: '#7a3b1e', hot: '#e2451f', accent: '#f4b942', pale: '#f3e4c8' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const say = (g, str, x, y, size, turn, color, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const poly = (g, q, color) => { g.fillStyle = color; g.beginPath(); for (const p of q) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };
  const limb = (g, q, o) => { tube(g, q, C.accent, o); const a = q[0], b = q[1], n = Math.atan2(b[1] - a[1], b[0] - a[0]); dot(g, a[0], a[1], 4.5, a[2] * 0.46, C.accent, n); };      // no seam where it grows out of the rest of him
  /* what moves but does not bend is painted once and stamped, one picture for every color it can have. cel(list, colors, draw(g, color), box, zoom) -> { color: picture }. They go on a list, and are let go with the scene */
  const cel = (list, colors, draw, box, zoom = 1.2) => { const o = { live: draw }; for (const c of colors) list.push(o[c] = F.sprite((g) => draw(g, c), box, { still: true, zoom })); return o; };
  function ribbons(g, q, w, from, color, sides, shade = 0.9) {
    const s = BT.Ink.sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2] })), false, 7), N = BT.Ink.normals(s, false), n = s.length - 1, c = Math.cos(shade), e = Math.sin(shade); g.fillStyle = color;
    for (const d of sides) { g.beginPath(); for (let i = 0; i <= n; i++) { const k = d * (s[i][2] * 0.5 - 1.4); g.lineTo(s[i][0] + N[i][0] * k, s[i][1] + N[i][1] * k); } for (let i = n; i >= 0; i--) { const z = clamp((d * (N[i][0] * c + N[i][1] * e)) * 0.5 + 0.5), k = d * (s[i][2] * 0.5 + lerp(w[0], w[1], z * Math.sqrt(z)) * smooth(0, from, i / n)); g.lineTo(s[i][0] + N[i][0] * k, s[i][1] + N[i][1] * k); } g.closePath(); g.fill(); }
  }
  const bump = (u) => (u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0);

  let R = null, D = null, H = null, B = null, L = null;               // room, desk and things, hands, Brick, layers

  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  /* hit again before the last one is over: he stays in the grimace, instead of coming to it once more from whatever he was doing before */
  const steady = (poses, speed) => { const pose = F.poser(poses, speed), first = speed.hurt; let m = null, u = 0; return (s, t) => { if (s.mood !== m) speed.hurt = first; else if (m === 'hurt' && s.moodT < u) speed.hurt = -1; m = s.mood; u = s.moodT; return pose(s, t); }; };
  /* a thing on a spring: k stiff, d damped, hard: this once it has to be on time. Asked twice in one frame it stands still, after a jump in time it is where it belongs */
  function spring(k, d) {
    let x = null, v = 0, last = 0, was = ''; return (t, to, key, kick = 0, hard = 1) => {
      let dt = t - last; last = t; if (x === null || dt > 0.4 || dt < 0 || (dt === 0 && key !== was)) { x = to; v = 0; was = key; return x; } was = key; v += kick; const K = k * hard, Dd = d * Math.sqrt(hard);
      for (; dt > 1e-6; dt -= 1 / 120) { const h = Math.min(dt, 1 / 120); v += ((to - x) * K - v * Dd) * h; x += v * h; } return x;
    };
  }

  /* ================================================================ ROOM
     One big dark thing behind him: a board on which there is nothing left to read. When he stands up the light goes red. */
  function paintRoom(g, v, up) {
    const bg = up ? C.hot : C.ink; seed(200000 + (up ? 500 : 0)); g.fillStyle = bg; g.fillRect(-520, -560, 1040, 1800);
    if (v.r > 262) { for (const d of [-1, 1]) { poly(g, [[d * 292, -560], [d * 560, -560], [d * 560, 20], [d * 296, 20]], up ? C.hot : C.deep); poly(g, [[d * 284, -560], [d * 303, -560], [d * 307, 20], [d * 288, 20]], C.ink); poly(g, [[d * 288, -560], [d * 296, -560], [d * 300, 20], [d * 292, 20]], C.accent); } }      // its frame, for a wider phone
    g.fillStyle = C.ink; g.fillRect(-520, -58, 1040, 1400);
  }
  function buildRoom() { seed(200800); R = { tear: blot(F.star(15, 70, 112, 44), { rough: 1 }) }; L.sit = Stage.crisp((g, v) => paintRoom(g, v, false)); L.stand = Stage.crisp((g, v) => paintRoom(g, v, true)); }
  function classroom(g, t, s) {
    const u = moment(s, t).up; if (L.stand.dirty && (s.enraged > 0 || s.hp < 0.7)) L.stand.paint();       // a picture nobody needs until he gets up is painted in a quiet moment before that
    if (u <= 0.02) lay(g, L.sit); else if (u >= 0.98) lay(g, L.stand);
    else { lay(g, L.sit); g.save(); g.translate(0, -190); R.tear.clip(g, (x, y, o) => { const k = u * u * 6.4; o[0] = x * k; o[1] = y * k; }); g.translate(0, 190); lay(g, L.stand); g.restore(); }
  }
  /* ================================================================ THINGS */
  function buildThings() {
    seed(201000); D = { sprites: [], tilt: spring(150, 9), lift: spring(210, 11) }; const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); D.sprites.push(s); return s; };
    // the same sweet the game pays in, wrapped
    D.candy = bake((g) => {
      g.rotate(-0.12); for (const d of [-1, 1]) { g.save(); g.scale(d, 1); form('15,0! 38,-18! 36,-3! 41,3! 38,18!', { w: [2.4, 4] }).draw(g, C.pale, C.ink); g.restore(); }
      const b = form('-20,0 -11,-17 0,-20 12,-17 20,0 12,17 0,20 -11,17', { w: [2, 4.4], rough: 0.4 }); b.draw(g, C.pale, C.ink);
      b.within(g, () => { const f = blot('0,0! 6,-11 14,-19 22,-18! 12,-6', { rough: 0.3 }); for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); f.fill(g, C.hot); g.restore(); } });
    }, [-50, -36, 52, 38], { zoom: 1.2 });
    D.milk = bake((g) => {

      brush('-5,-60,12 -8,-100,12').fill(g, C.ink); brush('-5,-60,6.4 -7.8,-97,6.4').fill(g, C.pale); brush('-6.6,-80,6.4 -7.2,-88,6.4').fill(g, C.hot);
      form('-26,-43! -18,-61! 20,-61! 28,-43! 27,2! -25,2!', { w: [2.4, 6], rough: 0.5 }).draw(g, C.pale, C.ink); blot('14,-62! 22,-62! 31,-43! 30,3! 17,3! 19,-43!', { rough: 0.5 }).fill(g, C.ink);
      form('-19,-73! 20,-73! 21,-61! -18,-61!', { w: [2, 4], rough: 0.4 }).draw(g, C.pale, C.ink); brush('-26,-43,2 0,-42,3 28,-43,2.4', { rough: 0.3 }).fill(g, C.ink); for (const q of ['-26,-40! -12,-41 -8,-30 -16,-20 -27,-22!', '-9,-14 0,-22 11,-17 10,-6 -2,-4', '6,-42! 17,-42! 18,-31 9,-33']) blot(q, { rough: 0.5 }).fill(g, C.ink);      // from a cow
    }, [-34, -102, 46, 10], { zoom: 1.2 });
  }
  /* The desk: a slab with a boy in it. Local space: 0,0 is the middle of the table top. spin turns it round him like a hoop */
  const SLAB = { a: 212, b: 62, h: 44, pitch: 0.32 }, DESK = -88;
  function slab(spin) { const c = Math.cos(spin), d = Math.sin(spin); return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => { const X = i * SLAB.a * c - j * SLAB.b * d, Z = i * SLAB.a * d + j * SLAB.b * c, k = 1 + Z * 0.0009; return [X * k, Z * SLAB.pitch, Z]; }); }
  const deskTop = (g, p) => poly(g, slab(p.spin).map(([x, y]) => [x + (x > 0 ? 6 : -4), y + (y > 0 ? 6 : -4)]), C.ink);        // what you would see of the top is in his shadow. The front of it is the desk
  function plank(g, t, p) {
    const q = slab(p.spin), h = SLAB.h;
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4], z = (a[2] + b[2]) / 2; if (z < 2) continue; const e = 4, l = a[0] < b[0] ? a : b, r = l === a ? b : a, w = r[0] - l[0], at1 = (u, v) => [l[0] + w * u, lerp(l[1], r[1], u) + h * v];
      poly(g, [[l[0] - e, l[1] - 4], [r[0] + e + 1, r[1] - 4], [r[0] + e + 2, r[1] + h + 6], [l[0] - e, l[1] + h + 5]], C.ink); poly(g, [at1(0, 0), at1(1, 0), at1(1, 1), at1(0, 1)], C.deep);
      line(g, [[...at1(0.36, 0.42), 0.8], [...at1(0.56, 0.4), 4.4], [...at1(0.77, 0.46), 0.8]], C.ink);
      poly(g, [at1(0.86, -0.04), at1(0.82, 0.3), at1(0.86, 0.46), at1(0.81, 0.76), at1(0.85, 1.04), at1(1.01, 1.04), at1(1.01, -0.04)], C.ink);
    }
  }

  /* ================================================================ HANDS
     Bags of sand with somebody's handwriting on them. Every one is drawn round its own 0,0; the arm finds it. */
  const PEN = { w: [2.6, 7.6], shade: 1, ink: C.ink, blunt: 1.05 };
  function buildHands() {
    seed(202000); H = {};
    H.tray = form('-34,-4 -10,-13 26,-12 56,-3 70,18 62,46 34,60 0,54 -26,40 -40,18', { w: [2.6, 8], shade: 1.1, rough: 0.6 });
    seed(202003); H.fist = form('-68,-30 -52,-52 -18,-59 18,-59 52,-52 69,-32 78,4 70,40 42,57 0,61 -42,57 -70,38 -77,4', { w: [3.4, 9.5], shade: 1, rough: 0.8 });
    H.fistFe = blot('90,-60! 66,-50! 60,30! 32,66! 100,80!');
    H.grab = form('-58,-14 -63,-46 -48,-82 -16,-97 20,-97 50,-82 62,-46 57,-14', { w: [3.2, 9], shade: 0.9, rough: 0.7 });
    H.open = form('-44,8 -53,-30 -47,-72! -20,-86 18,-86 47,-70! 53,-34 45,8 20,20 -20,20', { w: [2.8, 8], shade: 0.9, rough: 0.7 });
    H.openFe = blot('60,-90! 40,-72! 32,-10! 10,24! 70,40!');
  }
  const nail = (g, x, y, a, w) => at(g, x, y, a, 1, () => { dot(g, 0, 0, w * 0.32, w * 0.4, C.ink); dot(g, 0, 0.4, w * 0.32 - 2.2, w * 0.4 - 2.4, C.pale); });
  /* palm up at his shoulder, like somebody who weighs something. 0,0 is where the candy lies. The little finger is the furthest away, the thumb is on your side */
  function tray(g, between) {
    const o = { ...PEN, w: [2.4, 7], shade: 1.1 }; for (const q of [[[6, 4, 24], [-34, -4, 26], [-58, -24, 20]], [[4, 10, 28], [-42, 6, 30], [-70, -14, 23]], [[2, 18, 31], [-46, 19, 32], [-78, 0, 24]]]) tube(g, q, C.accent, o);
    H.tray.black(g, C.ink); if (between) between(); H.tray.inn.fill(g, C.accent);
    limb(g, [[6, 30, 32], [-42, 34, 33], [-74, 18, 26]], { ...o, root: 40 });
  }
  /* the sweet by one end of its paper, between the tips of thumb and first finger. It is his left hand and we see the back of it: the thumb is behind, only its tip looks out next to the finger, and the other three
     are folded away from us. 0,0 is where the two tips meet, the arm comes from W. open 0..1: he lets go of it, the two stand apart and wait until it is back */
  function pluck(g, open, W, thing) {
    const D1 = F.hold.digit, S = SKIN, o = open, q = { bare: 1, root: 15 }, seam = (a, b, c) => line(g, [[a[0], a[1], 0.8], [b[0], b[1], 3.6], [c[0], c[1], 0.8]], C.ink);
    D1(g, [[40, 40, 26], [17 - 1 * o, 26 - 3 * o, 24], [-3 - 12 * o, 5 + 5 * o, 20]], S, { root: 0 });
    thing();
    tube(g, [[W[0], W[1], 40], [lerp(W[0], 38, 0.5), lerp(W[1], 34, 0.5), 58], [36, 30, 72]], C.accent, { w: [1.6, 5.4], ink: C.ink }); dot(g, W[0], W[1], 16, 11, C.accent);
    D1(g, [[24, 58, 22], [8, 49, 22], [-2, 41, 20]], S, q); D1(g, [[34, 45, 24], [14, 34, 24], [3, 25, 22]], S, q); D1(g, [[44, 31, 25], [24, 17, 25], [13, 8, 22.5]], S, q);
    D1(g, [[52, 16, 25], [36 + 2 * o, -10 - 6 * o, 24], [20 + 3 * o, -17 - 16 * o, 22], [4 - 3 * o, -6 - 28 * o, 18]], S, { root: 15 });
    seam([44, 12], [51, 14], [55, 21]); seam([35, 27], [41, 29], [44, 35]); seam([24, 41], [30, 42], [33, 48]);
  }
  function trayThumb(g) { limb(g, [[48, 22, 34], [20, 8, 33], [-8, 12, 26]], { ...PEN, w: [2.4, 7], shade: 1.2, blunt: 1.1, root: 34 }); nail(g, -11, 10, -1.45, 25); }
  /* a fist with its knuckles in your face. word: one letter each. kept: the sweet is in it. index 0..1 that finger stands up, thumb 0..1 it sticks out (turn the lot by a quarter and it is a thumbs up).
     A finger that stands up, and a thumb that sticks out, show us their inside: the letter and the nail are on the far side, on ours are the creases. The other three stay folded with their backs, and their letters, to us */
  function fist(g, word, o = {}) {
    const up = clamp(o.index || 0), out = clamp(o.thumb || 0); if (out > 0.02) tube(g, [[-44, 18, 42], [lerp(-62, -96, out), lerp(36, 8, out), 40], [lerp(-30, -132, out), lerp(48, 0, out), 33]], C.accent, PEN);
    H.fist.draw(g, C.accent, C.ink); H.fist.within(g, () => H.fistFe.fill(g, C.ink)); if (o.kept) at(g, 34, -6, -0.12, 1.3, () => D.candy.draw(g));        // the fingers lie over it, the paper comes out where a fist is open: beside the little finger
    if (out <= 0.02) { limb(g, [[-58, 14, 34], [-58, 44, 37], [-12, 50, 32]], { ...PEN, shade: 1.3 }); nail(g, -7, 49, 1.5, 31); }
    if (up > 0.02) dot(g, -44, 28, 24, 19, C.accent);       // without the first finger on it one would see how the thumb is made
    [[-47, 33], [-15.5, 35], [16, 34.5], [46, 30]].forEach(([x, w], i) => {
      const y = i === 3 ? 4 : i ? 0 : 2; if (!i && up > 0.02) { limb(g, [[x, 6, w], [x - 1, lerp(-30, -66, up), w * 1.02], [x + 1, lerp(-20, -108, up), w * 0.88]], { ...PEN, root: 34 }); if (up < 0.5) at(g, x, lerp(-13, -44, up), 0, 1, () => say(g, word[i], 0, 0, 26, 0, C.ink, 'Thick'), 1 - up * 2); if (up > 0.6) for (const [cy, r] of [[-28, 9], [-70, 8]]) line(g, [[x - r, cy + 1, 0.8], [x, cy + 3, 3], [x + r, cy, 0.8]], C.ink); return; }
      tube(g, [[x, -36 + y, w], [x, -8 + y, w * 1.06], [x, 20 + y, w * 0.98]], C.accent, { ...PEN, round: 1 }); say(g, word[i], x, -11 + y, 27, 0, C.ink, 'Thick');
    });
    if (out > 0.6) line(g, [[-104, -11, 0.8], [-101, 0, 3], [-103, 10, 0.8]], C.ink);
  }
  /* a raised hand, its inside to you. 0,0 is the wrist, the thumb is on the left. h: curl [4], spread, thumb angle */
  const ROOT = [[-35, -74, 28, 27, 23], [-12, -82, 30, 31, 25], [13, -80, 29, 29, 24], [36, -67, 24, 22, 19]];
  const WIDE = { curl: [0, 0, 0, 0.06], spread: 1.05, thumb: -1.05 }, SHUT = { curl: [1, 1, 1, 1], spread: 0, thumb: 0.6 };
  function paw(g, h, between, to) {
    const tip = ROOT.map(([x, y, w, a, b], i) => { const u = clamp(h.curl[i]), r = h.spread * (i - 1.45) * 0.2, c = Math.cos(u * 1.4), d = Math.cos(u * 3), dx = Math.sin(r), dy = -Math.cos(r), mx = x + dx * a * c, my = y + dy * a * c; return { x, y, w, u, dx, dy, mx, my, ex: mx + dx * b * d, ey: my + dy * b * d }; });
    H.open.black(g, C.ink); if (between) between(); H.open.inn.fill(g, C.accent); H.open.within(g, () => H.openFe.fill(g, C.ink));
    if (to) { const l = Math.hypot(to[0], to[1]) || 1, b = clamp((Math.abs(Math.atan2(to[0], to[1])) - 0.2) / 0.2); if (b > 0) tube(g, [[2, 0, 34 * b], [2 + to[0] / l * 42, 6 + to[1] / l * 42, 52 * b]], C.accent, { w: [0, 0] }); }          // a wrist that is bent far: the arm comes in at the side where the hand has its shade, and is grown on to it all the same
    line(g, [[-30, -46, 0.8], [-10, -40, 4], [0, -20, 4], [-6, 6, 0.8]], C.ink);
    for (const q of [tip[3], tip[2], tip[1], tip[0]]) { limb(g, [[q.x - q.dx * 10, q.y - q.dy * 10, q.w], [q.mx, q.my, q.w * 1.04], [q.ex, q.ey, q.w * 0.9]], { ...PEN, root: 30 }); if (q.u > 0.6) nail(g, q.ex, q.ey, Math.PI, q.w * 0.9); }
    const a = h.thumb, jx = -34 + Math.sin(a) * 34, jy = -22 - Math.cos(a) * 34; tube(g, [[-22, -8, 34], [jx, jy, 31], [jx + Math.sin(a + 0.2) * 27, jy - Math.cos(a + 0.2) * 27, 24]], C.accent, { ...PEN, root: 34 }); dot(g, -20, -6, 15, 14, C.accent);
  }
  /* four fingers over an edge, which is y 0. back 0..1: and the rest of the hand behind it */
  function hook(g, t, word, back, between) {
    if (back > 0.05) { H.grab.black(g, C.ink); if (between) between(); H.grab.inn.fill(g, C.accent); for (const [x, y] of [[-31, -40], [0, -45], [30, -40]]) line(g, [[x - 3, y - 26, 0.8], [x - 1, y - 10, 4.4], [x, y + 4, 0.8]], C.ink); }
    [[-46, 32], [-15.5, 34], [15.5, 33], [45, 29]].forEach(([x, w], i) => { const q = Math.sin(t * 23 + i * 1.3) * 0.6, l = i === 3 ? 15 : i ? 21 : 18; tube(g, [[x, -26, w], [x, -4 + q, w * 1.06], [x + 1, l - 4 + q, w * 0.94]], C.accent, { ...PEN, round: 1 }); if (word) say(g, word[i], x, -19 + q, 19, 0, C.ink, 'Thick'); nail(g, x + 1, l + 1 + q, 0, w); });
  }
  /* ================================================================ BRICK
     Sitting, his head hangs at scene HEAD; standing, at TALL. Head space: 0,0 is between his eyes.
       x y lean size   the wall      shrug [left, right] lifts a shoulder      slump 0..1 the wall comes down
       head [x, y] turn big    top bot [l, r] lids, ang their slant, pupil, wide      lead [x, y, weight]      cross 1 cross-eyed      wince [l, r]
       brow [[up, slant (+ angry)] x 2]      gloom 0..1 his own shadow comes down over his eyes
       mouth w l r top open skew    lip how far it sticks out    tooth, tongue, wrap 1 some paper sticks out, milk how long the drips are, slip the milk slides, cheek a candy in it (-1..1)
       k [scales, fist, open, hook]: what the right hand is; the largest wins      hand, wrist, hs size, elbow, bow; rel [head, desk]: what it goes up with when he stands
       back 1 the arm goes behind his head      over 1 it comes down over the page      index, thumb      toss 0..1      give 1 it is full of candy
       loose [x, y, turn, 1] a candy in the air
       page 1 the left hand is on your page, press 0..1 it digs in
       tilt rise of the desk, duck 1 he is behind it, crack seconds since it broke      sweat, tear, calm 1 it is over, and he is glad */
  const HEAD = [0, -193, 0.93], TALL = [0, -238, 1.03], SCALES = [1, 0, 0, 0], FIST = [0, 1, 0, 0], OPEN = [0, 0, 1, 0], HOOK = [0, 0, 0, 1];
  const SELF = {
    idle: {
      x: 0, y: 0, lean: 0, size: 1, shrug: [0, 0], slump: 0, head: [0, 0], turn: 0, big: 1, top: [0.36, 0.42], bot: [0, 0], ang: [0, 0], pupil: 0.42, wide: 0, lead: [0, 0, 0], cross: 0, wince: [0, 0], brow: [[0, 0], [0, 0]], gloom: 0,
      mouth: { w: 42, l: 2, r: -1, top: 0, open: 0, skew: 0 }, lip: 1, tooth: 0, tongue: 0, wrap: 0, milk: 1, slip: 0, cheek: 0,
      k: SCALES, hand: [184, -226], wrist: -0.06, hs: 0.92, elbow: [226, -110], bow: 8, rel: [1, 0], back: 0, over: 0, fingers: SHUT, index: 0, thumb: 0, give: 0, toss: 1, loose: [182, -230, 0, 0],
      page: 1, press: 0, tilt: 0, rise: 0, duck: 0, crack: 0, sweat: 0, tear: 0, calm: 0, acts: 1,
    },
    /* flicks it up, catches it with the paper on, shuts his eyes, and points at who it belongs to. Every other bite one eye looks whether you are still watching */
    smug: (mt, t, s) => {
      const E = clamp(s.enraged || 0), u = clamp((mt - 0.16) / 0.3), had = smooth(0.44, 0.56, mt), chew = had * Math.sin(t * 5.2), k = (mt + 0.4) % 3.1, spy = had * smooth(2, 2.12, k) * (1 - smooth(2.86, 2.98, k));
      return {
        x: -6, lean: -0.018, shrug: [0, 16], head: [-8, -7 + chew * 1.6], turn: lerp(-0.075, -0.13, had) + chew * 0.008, top: [lerp(0.3, 0.26, spy), lerp(0.3, 0, had)].map((v, i) => (i ? v : v * Math.max(1 - had, spy))), bot: [lerp(lerp(0.1, 0.96, had), 0.3, spy), lerp(0.1, 0.96, had)], brow: [[lerp(8, 15, had) + 5 * spy, -0.2], [lerp(14, 19, had), -0.28]], lead: [0, 0.3, 0.3],
        mouth: { w: lerp(45, 56, had), l: lerp(-9, -21, had), r: lerp(-17, -27, had), top: lerp(3, 9, had), open: mt < 0.46 && mt > 0.14 ? 20 : 8 + 4 * chew, skew: 0.12 }, lip: 0.85, tooth: had, wrap: had, cheek: had * (1.7 + 0.2 * chew),
        k: mt < 0.36 ? SCALES : FIST, hand: track(mt, [[0, [184, -226]], [0.1, [186, -208]], [0.17, [182, -250], true], [0.3, [188, -240]], [0.5, [210 + 10 * E, -150 - 18 * E]]]), hs: lerp(0.92, 0.8, smooth(0.3, 0.5, mt)), elbow: track(mt, [[0.17, [226, -110]], [0.5, [252, -44]]]), wrist: mt < 0.36 ? -0.06 : 0.1 - 0.04 * chew, bow: 14, thumb: smooth(0.4, 0.52, mt),
        loose: [lerp(172, 0, u), lerp(-262, -124, u) - Math.sin(u * Math.PI) * 88, u * 9, mt > 0.16 && u < 1 ? 1 : 0], toss: 0,
      };
    },
    /* it hurts. he scratches the flat bit */
    think: (mt, t) => { const q = Math.sin(t * 9) * (Math.sin(t * 1.7) > -0.2 ? 1 : 0); return {
      x: 4, head: [6, 2], turn: 0.06, top: [0.12, 0.26], ang: [0, 0.06], lead: [0.45, -0.95, 0.92], brow: [[13, -0.12], [-3, 0.1]], mouth: { w: 26, l: 3, r: 0, top: 1, open: 0, skew: 0.7 }, lip: 0.8, tongue: 0.9,
      k: FIST, hand: [150 + q * 4, -232 + Math.abs(q) * 3], wrist: -0.5 + q * 0.05, hs: 0.74, elbow: [236, -120], bow: 14, index: 1, shrug: [0, 14], toss: 0,
    }; },
    /* nobody has taken anything from him before */
    rattled: (mt, t) => { const j = Math.sin(t * 37) * 1.3; return {
      x: j, y: track(mt, [[0, 6], [0.05, 9], [0.12, -9], [0.24, -4]]), shrug: track(mt, [[0, [-8, -8]], [0.05, [-10, -10]], [0.13, [58, 44], true], [0.28, [48, 30]]]), head: track(mt, [[0, [0, 10]], [0.05, [0, 14]], [0.13, [0, -6], true], [0.28, [0, 6]]]), turn: -0.03, top: [-0.08, -0.08], wide: 1, pupil: 0.2, brow: [[21, -0.2], [24, -0.24]], mouth: { w: 19, l: 1, r: 1, top: -3, open: 13 + Math.sin(t * 29) * 1.5, skew: 0 }, lip: 0.85, milk: 1.5,
      k: OPEN, hand: [194 + j, -222], wrist: 0.12, hs: 0.84, elbow: [246, -110], fingers: WIDE, loose: [180 + 26 * mt, -262 - 330 * mt + 640 * mt * mt, mt * 11, mt < 1.1 ? 1 : 0], toss: 0,
      rise: track(mt, [[0, 34], [0.22, 0]]), sweat: 0.8, acts: 0,
    }; },
    /* he goes round, all of him, and it takes a while */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.5, 1.25, mt) * 0.55, w = mt > 0.3 && !Stage.calm ? Math.sin(t * 33) : 0;
      return {
        x: (-14 - 16 * b) * k + w * 1.5, y: -4, lean: (-0.05 - 0.07 * b) * k, shrug: [-14, 34], head: [(-14 - 20 * b) * k + w * 2, 12 * b], turn: (-0.14 - 0.2 * b) * k + w * 0.012, top: [0.2, -0.06], wince: [1, 0], pupil: 0.24, wide: 0.8 * b, brow: [[-8, 0.26], [20 + 8 * b, -0.3]], lead: [0.4 + 0.5 * Math.cos(t * 8), 0.5 * Math.sin(t * 8), 1],
        mouth: { w: 40, l: 14, r: -4, top: -4, open: 16 + 14 * b + w, skew: -0.4 }, lip: 0.7, tooth: 1, milk: 1.7, slip: -20 * b * k, cheek: 0,
        k: OPEN, hand: [186, -226 + 18 * b], wrist: 0.62 + w * 0.05, hs: 0.82, elbow: [246, -112], bow: 10, fingers: { curl: [0.1, 0.2, 0.28, 0.36], spread: 0.9, thumb: -0.95 }, toss: 0, press: 0.4, sweat: 0.6 * b, loose: [184 + 120 * mt, -262 - 420 * mt + 900 * mt * mt, mt * 13, mt < 0.95 ? 1 : 0], acts: 0,
      };
    },
    /* the smallest wall in the school, and he is behind it. Nose over the edge, a hand on either side: he was here */
    dread: (mt, t) => { const j = Math.sin(t * 36) * 1.2; return {
      x: j * 0.6, y: track(mt, [[0, -8], [0.07, -20], [0.17, 92], [0.27, 82]]), size: 0.98, shrug: [34, 34], head: [j * 0.5, 11], top: [-0.08, -0.08], wide: 1, pupil: 0.2, brow: [[23, -0.22], [26, -0.26]], mouth: { w: 24, l: 6, r: 6, top: 0, open: 4, skew: 0 }, milk: 1.3,
      k: mt < 0.09 ? OPEN : HOOK, fingers: WIDE, hand: mt < 0.09 ? [190, -190] : [122, -68], wrist: 0, hs: 0.86, elbow: [230, -120], rel: [0, 1], toss: 0, page: mt < 0.09 ? 1 : 0, duck: mt < 0.09 ? 0 : 1, rise: track(mt, [[0.06, 26], [0.2, 12]]), tilt: Math.sin(t * 34) * 0.007, loose: [190 + 40 * mt, -236 - 200 * mt + 900 * mt * mt, mt * 9, mt < 0.72 ? 1 : 0], sweat: 1, acts: 0,
    }; },
    windup: (mt, t) => { const j = Stage.calm ? 0 : smooth(0, 0.8, mt); return {
      x: -14, lean: -0.05, shrug: [0, 38], head: [-16, 14], turn: -0.05, big: 1.07, top: [0.36, 0.36], ang: [0.14, 0.14], pupil: 0.3, brow: [[-8, 0.16], [-8, 0.16]], gloom: 0.9, mouth: { w: 46, l: 5, r: 5, top: 0, open: 0, skew: 0 }, lip: 0.75, milk: 1.2,
      k: FIST, hand: track(mt, [[0, [184, -190]], [0.12, [190, -164]], [0.36, [158, -278]], [0.5, [160, -266]], [9, [160, -266]]]).map((v, i) => v + Math.sin(t * (45 - i * 6)) * 1.8 * j), wrist: 0.08, hs: 0.94, elbow: track(mt, [[0.1, [240, -92]], [0.36, [258, -164]]]), toss: 0, press: 1, tilt: -0.03, acts: 0,
    }; },
    /* it is the noise he does not like. see his eyes */
    /* across, the lower edge of his window is the table he hits: the fist comes down on it, or half of it would be cut off */
    attack: (mt, t) => { const v = Stage.view, far = v.side ? 1 : 0, u = far * Math.max(0, 27 - v.b); return {
      x: track(mt, [[0, -14], [0.2, 10], [0.3, -10, true], [1.1, 0]]), lean: track(mt, [[0, -0.05], [0.2, -0.09], [0.3, 0.085, true], [0.72, 0.06], [1.1, 0]]), shrug: track(mt, [[0, [0, 38]], [0.2, [-6, 58]], [0.3, [40, -22], true], [0.72, [30, -16]], [1.1, [0, 0]]]),
      head: track(mt, [[0, [-16, 14]], [0.2, [2, -8]], [0.3, [-14, 26], true], [0.72, [-10, 16]], [1.1, [0, 0]]]), turn: track(mt, [[0, -0.05], [0.2, 0.05], [0.3, -0.09, true], [1.1, 0]]), big: track(mt, [[0, 1.07], [0.2, 1], [0.3, 1.13, true], [0.72, 1.07], [1.1, 1]]),
      top: track(mt, [[0.22, [0.34, 0.34]], [0.3, [1, 1], true], [0.56, [1, 1]], [0.7, [0.3, 0.44]]]), bot: track(mt, [[0.22, [0, 0]], [0.3, [0.4, 0.4], true], [0.56, [0.4, 0.4]], [0.7, [0, 0]]]), brow: track(mt, [[0.2, [[-8, 0.16], [-8, 0.16]]], [0.3, [[-6, -0.1], [-6, -0.1]], true], [0.56, [[-4, -0.1], [-4, -0.1]]], [0.8, [[6, -0.08], [8, -0.1]]]]), gloom: track(mt, [[0.2, 0.9], [0.3, 0, true]]),
      mouth: { w: track(mt, [[0.2, 46], [0.3, 22, true], [1, 38]]), l: 3, r: 2, top: 0, open: track(mt, [[0.2, 0], [0.3, 7, true], [0.8, 2]]), skew: 0 }, lip: 0.8, milk: 1.4,
      k: mt < 0.94 ? FIST : SCALES, hand: track(mt, [[0, [160, -266]], [0.2, [188, -300]], [0.3, [84, -16 - u], true], [0.72, [86, -14 - u]], [1.12, [184, -226]]]), hs: track(mt, [[0, 0.94], [0.2, 0.9], [0.3, 1.36 - 0.2 * far, true], [0.72, 1.3 - 0.18 * far], [1.12, 0.92]]), wrist: track(mt, [[0.2, 0.16], [0.3, -0.05, true], [1.1, -0.06]]), elbow: track(mt, [[0, [266, -150]], [0.2, [278, -214]], [0.3, [210, -128], true], [0.72, [212, -124]], [1.12, [226, -110]]]), rel: track(mt, [[0.2, [1, 0]], [0.3, [0, 0], true], [0.72, [0, 0]], [1.1, [1, 0]]]), over: mt > 0.255 && mt < 0.86 ? 1 : 0, toss: 0,
      press: track(mt, [[0.27, 1], [0.8, 0]]), rise: track(mt, [[0.29, 0], [0.31, 40, true], [0.42, 0]]), acts: 0,
    }; },
    /* Shh */
    roar: (mt, t) => { const k = smooth(0.08, 0.36, mt), j = Stage.calm ? 0 : 1; return {
      y: 4, size: 1.07, shrug: [34, 34], head: [Math.sin(t * 51) * 1.6 * j, track(mt, [[0, -8], [0.1, -15], [0.32, 26], [0.44, 22]])], big: 1 + 0.17 * k, top: [0.3, 0.34], ang: [0.08, 0.08], pupil: 0.3, lead: [0, 0.2, 1], brow: [[-3, 0.08], [6, 0]], gloom: 0.62, mouth: { w: 15, l: 0, r: 0, top: -4, open: 6 + Math.sin(t * 24) * 1.6, skew: 0 }, lip: 0.9, milk: 1.4,
      k: FIST, hand: [38, -20 + (1 - k) * 60], wrist: 0.02, hs: 0.82, elbow: [214, -10], bow: 20, index: 1, toss: 0, press: 1, rise: 8 + 4 * Math.sin(t * 31) * j, tilt: 0.012 * Math.sin(t * 27) * j, acts: 0,
    }; },
    /* the desk gives in before he does. then he sits on the floor and can breathe */
    dying: (mt, t) => {
      const fall = track(mt, [[0.56, 0], [0.74, 66], [0.82, 56], [0.9, 64]]), out = smooth(0.95, 1.9, mt), glad = smooth(1.5, 2.2, mt), br = Math.sin(t * 1.5);
      return {
        x: 0, y: fall - 6 * (1 - smooth(0, 0.3, mt)), slump: out * (0.86 + 0.08 * br), shrug: [lerp(30, 0, smooth(0.1, 0.5, mt)), lerp(30, 0, smooth(0.1, 0.5, mt))], head: [0, -8 * (1 - smooth(0, 0.3, mt)) + out * 8 - glad * 2 * br], turn: lerp(-0.08, 0, smooth(0, 0.3, mt)) + glad * 0.07,
        top: track(mt, [[0.1, [-0.08, -0.08]], [0.92, [-0.05, -0.05]], [1.2, [1, 1]], [1.62, [1, 1]], [1.85, [0.34, 0.38]]]), bot: [0.3 * glad, 0.34 * glad], wide: 1 - smooth(0.9, 1.1, mt), pupil: lerp(0.22, 0.46, out), lead: [0, 0.3 + 0.2 * glad, 0.8], brow: [[lerp(18, 10, out), -0.2], [lerp(20, 13, out), -0.24]],
        mouth: { w: track(mt, [[0.9, 24], [1.1, 17], [1.6, 20], [2.1, 50]]), l: lerp(4, -17, glad), r: lerp(4, -22, glad), top: lerp(0, 5, glad), open: track(mt, [[0.5, 3], [0.62, 16], [0.9, 8], [1.15, 14], [1.55, 9], [2.1, 17]]), skew: 0 }, lip: 0.85, tooth: glad, milk: 1.2,
        k: mt < 0.9 ? OPEN : SCALES, hand: track(mt, [[0, [190, -160]], [0.56, [190, -160]], [0.74, [206, -210]], [0.88, [190, 60]], [1.1, [176, 60]], [1.45, [158, -96], true]]), hs: 0.94, elbow: track(mt, [[0.56, [252, -70]], [0.74, [256, -140]], [0.9, [240, 40]], [1.45, [232, -8]]]), wrist: mt < 0.9 ? 0.1 : 0, fingers: WIDE, toss: 0, rel: [0, 0],
        give: smooth(1.35, 1.75, mt), crack: Math.max(0, mt - 0.55), sweat: 0, tear: glad, calm: smooth(0.62, 1.1, mt), acts: 0,
      };
    },
    /* somebody has crossed him out. he is trying to see what it says */
    crossed: (mt, t) => { const q = track(mt, [[0, [0, 0, 0]], [0.06, [30, 20, 0.17], true], [0.16, [10, 8, 0.05]], [0.24, [13, 10, 0.07]]]), lipQ = mt > 0.9 ? Math.sin(t * 27) * 0.8 : 0; return {
      x: q[0] * 0.5, lean: q[2] * 0.7, shrug: [40, -6], head: [q[0], q[1]], turn: q[2], top: [0.04, 0.06], pupil: 0.34, wide: 0.5, cross: 1, brow: [[14, -0.24], [2, 0.14]], mouth: { w: 30, l: 9, r: 9, top: 0, open: 0, skew: 0 }, lip: 1.5 + lipQ * 0.05, milk: 1.3,
      k: FIST, hand: [168, -134], wrist: -1.05, hs: 0.72, elbow: [240, -40], index: 1, toss: 0, rise: track(mt, [[0, 18], [0.16, 0]]), acts: 0,
    }; },
  };
  /* on his feet: what changes on top of that */
  const LOUD = {
    idle: { k: FIST, hand: [166, -82], wrist: -0.03, hs: 0.8, elbow: [240, -160], bow: 26, rel: [0, 1], toss: 0, top: [0.24, 0.27], ang: [0.1, 0.1], brow: [[-4, 0.13], [-4, 0.13]], gloom: 1.1, milk: 2, pupil: 0.3, mouth: { w: 44, l: 4, r: 3, top: 0, open: 0, skew: 0 } },
    smug: { gloom: 1.02, milk: 2 }, think: { gloom: 0.96, milk: 1.8 }, rattled: { gloom: 0.98, milk: 2.2 }, hurt: { gloom: 0.72, milk: 2.4 }, dread: { gloom: 0.9 }, windup: { gloom: 1.12, milk: 2.1 }, attack: { gloom: 1, milk: 2.1 }, roar: { gloom: 1.06, milk: 2.3 }, crossed: { gloom: 0.9, milk: 2 }, dying: { gloom: 0, milk: 1.2 },
  };
  const SPEED = { idle: 0.52, hurt: 0.05, dread: 0.1, attack: 0.08, rattled: 0.13, windup: 0.42, roar: 0.26, smug: 0.3, think: 0.4, dying: 0.07, crossed: 0.03 };
  /* three things on one line: with somebody sweating on the page he looks, then he stops playing, then he holds on to the furniture */
  function nervous(p, l, t) {
    const a = smooth(0.1, 0.34, l), b = smooth(0.42, 0.66, l), c = smooth(0.72, 1, l), j = Math.sin(t * 31) * c;
    if (a > 0) p = mix(p, { lead: [-0.06, 0.9, 0.95], toss: 0, acts: 0 }, a);
    if (b > 0) p = mix(p, { top: [0.2, 0.24], pupil: 0.34, brow: [[9, -0.1], [12, -0.13]], mouth: { w: 37, l: 3, r: 3, top: 0, open: 0, skew: 0 }, lip: 0.8, k: FIST, hand: [186, -222], wrist: 0.02, hs: 0.68, elbow: [236, -112], bow: 10, rel: [1, 0], back: 0, index: 0, cheek: 0, tongue: 0, sweat: 0.7, turn: 0, head: [2, 0] }, b);
    if (c > 0) p = mix(p, { x: 14, lean: 0.04, size: 0.98, shrug: [14, 30], head: [24 + j, -6], turn: 0.1, wide: 0.8, top: [0.02, 0.04], pupil: 0.27, brow: [[18, -0.2], [21, -0.24]], k: HOOK, hand: [172, -68], wrist: 0, hs: 0.86, elbow: [256, -150], rel: [0, 1], sweat: 1, press: 0.6, tilt: -0.028 + j * 0.003, rise: 9 }, c);
    return p;
  }
  /* what he does when nobody does anything. 18.6 seconds: he weighs it, he looks at it, he leans over you until the lamp is behind him,
     he weighs it again, he licks his lip (it is not coming off), he breathes in, and the desk has something to say about that */
  function acts(t) {
    const k = (((t + 1.4) % 18.6) + 18.6) % 18.6, o = { h: 0, dip: 0, peer: 0, loom: 0, lick: 0, heave: 0, thud: 0, spin: 0 }, g = 980;
    for (const [a, h] of [[0.3, 26], [1.5, 32], [2.8, 24], [10.9, 30], [12.1, 26], [13.2, 74]]) {
      const v = Math.sqrt(2 * g * h), T1 = 2 * v / g, u = k - a; if (u < -0.24 || u > T1 + 0.6) continue;
      if (u < 0) o.dip = 10 * Math.sin((u + 0.24) / 0.24 * Math.PI * 0.5); else if (u < T1) { o.h = v * u - g * u * u / 2; o.dip = u < 0.1 ? lerp(10, -9, u / 0.1) : lerp(-9, 0, clamp((u - 0.1) / 0.16)); o.spin = h > 60 ? u / T1 * TAU : Math.sin(u / T1 * Math.PI) * 0.6; } else o.dip = 13 * Math.exp(-(u - T1) * 8) * Math.cos((u - T1) * 15) + 0;
    }
    o.peer = smooth(4.2, 4.7, k) * (1 - smooth(6, 6.4, k)); o.loom = smooth(6.6, 8, k) * (1 - smooth(9.7, 10.2, k)); o.lick = clamp((k - 14.7) / 1.15); if (o.lick >= 1) o.lick = 0;
    o.heave = smooth(16, 17.6, k) * (1 - smooth(17.78, 17.86, k)); o.thud = k > 17.84 ? Math.exp(-(k - 17.84) * 7) : 0;
    return o;
  }
  function follow(rate) { let v = null, last = 0; return (t, to) => { const dt = t - last; last = t; if (v === null || dt < 0 || dt > 0.4) return (v = to); return (v += (to - v) * (1 - Math.exp(-dt * rate))); }; }

  // ---- the wall
  const WALL = '-204,-232 -197,-252 -166,-260! 166,-260! 197,-252 204,-232! 208,-150 203,-106! 176,-91 80,-85 0,-83 -80,-85 -176,-91 -203,-106! -208,-150', WAIST = -84, COURSE = 37, TOP = -262;
  /* straight courses, one width of mortar: he is the only thing in this building that was built properly */
  function masonry(x0, x1, y0, rows, h, w, m) {
    const box = (l, t, r, b) => blot(`${l},${t}! ${r},${t}! ${r},${b}! ${l},${b}!`, { step: 400 }), out = [];
    for (let r = 0; r <= rows; r++) { const y = y0 + r * h; out.push(box(x0, y - m, x1, y + m)); if (r < rows) for (let c = x0 + (r % 2 ? w / 2 : 0); c < x1; c += w) out.push(box(c - m, y, c + m, y + h)); }
    return merge(...out);
  }
  /* one brick of the pattern, r courses down from the top of his shoulders, c along */
  const brickAt = (r, c) => { const x = -328 + 82 * c + (((r % 2) + 2) % 2 ? 0 : 41) + 3, y = TOP + r * COURSE + 3; return `${x},${y}! ${x + 76},${y + 1}! ${x + 75},${y + 31}! ${x + 1},${y + 31}!`; };
  function buildBrick() {
    seed(203000); B = { pose: steady(SELF, SPEED), look: F.gaze(300), sx: spring(230, 19), sl: spring(190, 15), sh: [spring(260, 20), spring(260, 20)], ax: spring(430, 34), ay: spring(270, 23), ex: spring(300, 25), ey: spring(230, 21), jowl: spring(150, 9), now: null, sweet: { none: false, had: true, t: null, m: null, mt: 0 }, rest: follow(9), spin: { x: 0, v: 0, t: 0, m: null, mt: 0 } };
    const two = { idle: mix(SELF.idle, LOUD.idle, 1) }; for (const m in SELF) if (m !== 'idle') { const f = SELF[m]; two[m] = (mt, t, s) => Object.assign({}, f(mt, t, s), LOUD[m]); } B.tall = steady(two, { ...SPEED });
    B.wall = form(WALL, { w: [4, 10], shade: 0.9, rough: 1.1, step: 7 });
    B.mortar = masonry(-369, 370, TOP - COURSE * 6, 13, COURSE, 82, 2.5);
    // the shadow comes down the wall the way a wall comes down: brick by brick
    B.shade = blot('260,-300! 206,-300! 165,-300! 165,-188! 124,-188! 124,-151! 82,-151! 82,-114! 41,-114! 41,90! 260,90!', { rough: 1.4 });
    B.wide = Math.min(369, Math.max(296, Stage.view.r + 62)); B.bolt = cel(D.sprites, [0, 1], weave, [-B.wide, -487, B.wide, 0], 1); B.gone = blot(brickAt(0, 6), { rough: 1 }); seed(203203); B.dull = all([brickAt(1, 1), brickAt(3, 2), brickAt(0, 5), brickAt(2, 6), brickAt(-1, 3), brickAt(4, 5)], blot, { rough: 1 });
    // head space: 0,0 is between his eyes
    B.head = form('-98,-84! 98,-84! 105,-34 109,14 115,58 113,93 97,117 60,127 0,131 -60,127 -97,117 -113,93 -115,58 -109,14 -105,-34', { w: [2.8, 8.6], shade: 0.8, rough: 0.8 });
    // one cut from the corner of his hair to his nose, one along the cheek: the forehead lies in the light, the jaw sticks out into it
    B.dark = blot('62,-94! 11,4! 21,35! 76,50! 84,86! 58,140! 150,140! 150,-94!');
    B.cheek = brush('105,14,.8 109,52,7 107,86,7.5 92,111,6 62,125,.8');
    B.sides = merge(...[-1, 1].map((d) => blot('130,-60! 99,0! 99,44! 90,90! 70,140! 150,140! 150,-60!'.split(' ').map((q) => { const [x, y] = q.split(','); return `${d * x},${y}`; }).join(' '))));
    B.gloom = blot('-160,-190! 160,-190! 160,8! 62,20! 30,6! -30,6! -62,20! -160,8!');
    B.hair = form('-97,-30! -102,-70 -104,-128! 104,-128! 102,-70 97,-30! 86,-65! -84,-65!', { w: [2.8, 8.4], step: 5 }); B.hairSh = blot('89,-150! 46,-62! 46,0! 140,0! 140,-150!');
    B.hairLn = all([-82, -61, -40, -19, 2, 23, 44, 65, 86].map((x) => `${x - 4},-134! ${x + 4},-134! ${x + 1.4},-103!`), blot);       // mown, not cut
    B.ear = form('0,-8 12,-20 28,-15 32,8 20,26 2,28', { w: [2.4, 6.5], rough: 0.5 }); B.earLn = brush('10,-6,.8 22,-3,4.6 16,14,1', { rough: 0.3 });
    B.brow = blot('-28,-9! -9,-10.5! 8,-10! 28,-9! 29,9! 6,10.4 -28,9.6!', { rough: 0.5 });
    B.nose = form('-17,30 -19,20 -11,11 0,8 11,11 19,20 17,30 8,35 -8,35', { w: [1.8, 6.4], shade: 0.8, rough: 0.4 });
    B.freckles = [[-72, 37], [-57, 47], [-73, 55], [-54, 34], [-87, 45]];
  }

  /* everything about this moment in one bag: the pose, what he does by himself, and what the springs make of it. Worked out once a frame, for the face and for the hand */
  function moment(s, t) {
    const key = [t, s.mood, s.moodT, s.enraged, s.hurt, s.load].join(); if (B.now && B.now.key === key) return B.now;
    const E = clamp(s.enraged || 0), calm = s.calm ? 0 : 1; let p = B.pose(s, t); const wide = E > 0 ? B.tall(s, t) : null; if (wide) p = mix(p, wide, smooth(0, 1, E));
    const nerve = clamp(s.load || 0); if (nerve > 0.1 && (s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think')) p = nervous(p, nerve, t);
    const up = smooth(0, 1, E) * (1 - p.calm), idle = B.rest(t, s.mood === 'idle' ? p.acts : 0) * (1 - clamp(s.talk || 0) * 0.5), a = idle > 0.02 ? acts(t) : acts(0), q = { key, p, up, idle, E };
    const w = (v) => v * idle, loom = w(a.loom) * calm, heave = w(a.heave) * calm, br = Math.sin(t * 1.15), late = Math.sin(t * 1.15 - 0.7), blow = s.hurt * s.hurt, buzz = noise1(t * 40, 6) * 11 * blow * calm;
    // weight goes from one side to the other, seldom, and then it stays there
    const side = lerp(-1, 1, smooth(-0.25, 0.25, Math.sin(t * 0.41) + 0.5 * Math.sin(t * 0.17 + 1)));
    q.a = a; q.mt = s.moodT; q.loom = loom; q.br = br; q.blow = blow; q.toss = p.toss * (s.calm ? 0.4 : 1) * idle;
    const now = s.mood === 'attack' || s.mood === 'hurt' ? 14 : s.mood === 'crossed' || s.mood === 'dying' || s.mood === 'dread' ? 4 : 1;
    q.x = B.sx(t, p.x, key, 0, now) + buzz + side * 2.4 * idle; q.y = p.y - 7 * blow; q.lean = B.sl(t, p.lean, key, 0, now) + side * 0.007 * idle; q.size = p.size * (1 + br * 0.006 + heave * 0.03 + loom * 0.03); q.shrug = p.shrug.map((v, i) => B.sh[i](t, v, key, 0, now) + heave * 22 + br * 1.4); q.slump = p.slump; q.puff = br * 0.5 + heave * 2.4;
    const H0 = HEAD.map((v, i) => lerp(v, TALL[i], up)), Z = H0[2] / HEAD[2]; q.hz = H0[2] * p.big * (1 + loom * 0.13 - blow * 0.04); q.hx = H0[0] + p.x * 0.9 + buzz + p.head[0] * Z + side * 1.6 * idle; q.hy = H0[1] + q.y + p.head[1] * Z + late * -1.8 - heave * 9 + loom * 17 + w(a.thud) * 7 - (s.beat || 0) * 2.4; q.turn = p.turn + side * 0.012 * idle + w(a.peer) * 0.05 + loom * -0.035 + 0.01 * Math.sin(t * 0.7) * idle; q.gloom = Math.max(p.gloom, loom * 0.92);
    // the desk: one spring for how high, one for how crooked, one for everything that hangs from it
    q.rise = D.lift(t, p.rise + br * 1.6 + heave * 16 - w(a.thud) * 5 + up * 34, key); q.tilt = D.tilt(t, p.tilt + side * 0.011 * idle - 0.004 + heave * 0.012 + blow * 0.05, key); q.hop = Math.max(0, p.rise - 10) / 30;
    // the hoop: every blow pushes it on
    const S = B.spin; { let dt = t - S.t; const fresh = s.mood === 'hurt' && (S.m !== 'hurt' || s.moodT < S.mt); S.t = t; S.m = s.mood; S.mt = s.moodT;
      if (dt <= 0 || dt > 0.4) { S.v = 0; S.x = s.mood === 'hurt' && s.moodT < 1.2 ? -TAU * outCubic((s.moodT + 0.02) / 1.2) : 0; if (dt === 0 && s.mood === 'hurt') S.v = -9 * (1 - clamp(s.moodT)); }
      else { if (fresh) S.v = Math.max(-26, S.v - 6 - 9 * s.hurt); S.x += S.v * dt; S.v *= Math.exp(-dt * 2.1); if (Math.abs(S.v) < 4.5) { const home = Math.round((S.x + S.v * 0.12) / TAU) * TAU; S.v += (home - S.x) * 60 * dt; S.v *= Math.exp(-dt * 7); } if (Math.abs(S.x) > 60) S.x %= TAU; } }
    q.spin = s.calm ? 0 : S.x; q.flare = s.calm ? 0 : clamp(Math.abs(S.v) / 10 - 0.1);
    // The candy is his: what he does not eat or drop he keeps in his fist, and the paper sticks out of it. When it is gone, his hand goes down behind the page and comes up with the next one
    const Y = B.sweet, lost = s.mood === 'smug' || s.mood === 'rattled' || s.mood === 'hurt' || s.mood === 'dread'; if (lost) { if (s.mood !== Y.m || s.moodT < Y.mt) Y.had = !Y.none; Y.none = true; } Y.m = s.mood; Y.mt = s.moodT;
    if (!Y.none || s.mood !== 'idle' || nerve > 0.4) Y.t = null; else { if (Y.t === null) Y.t = t; const u = t - Y.t; if (E > 0.5 || s.calm || u < 0 || u > 0.34) Y.none = false; else p = q.p = mix(p, { k: SCALES, hand: [206, 84], elbow: [246, 40] }, 1); }
    q.kept = !Y.none; q.candy = !Y.none || s.mood === 'smug' || (lost && Y.had); q.loose = p.loose[3] > 0.5 && (s.mood === 'smug' || Y.had);
    // the right hand, wherever it is
    const place = ([x, y]) => [lerp(x, x * 1.08, up * p.rel[0]) + q.x * 0.6, lerp(y, TALL[1] + (y - HEAD[1]) * 1.1, up * p.rel[0]) - q.rise * p.rel[1] + q.y * 0.5 * (1 - p.rel[1]) + late * -1.6 * p.rel[0]], kinds = p.k; let kind = 0; for (let i = 1; i < 4; i++) if (kinds[i] > kinds[kind]) kind = i;
    q.kind = kind; { const h = place(p.hand), e = place(p.elbow); if (kind === 1 || kind === 2) { const [up, out] = kind === 1 ? [72, 54] : [150, 60], k = F.within(h[0], out * p.hs * 1.1); h[0] -= k; e[0] -= k; h[1] += F.below(h[1], up * p.hs * 1.1); }          // a fist or five fingers in the air are to be read and counted, however tall he is
     q.hand = [B.ax(t, h[0], key, 0, now), B.ay(t, h[1], key, 0, now)]; q.elbow = [B.ex(t, e[0], key, 0, now), B.ey(t, e[1], key, 0, now)]; } q.sag = clamp((B.jowl(t, q.hx, key) - q.hx) * 0.5, -13, 13); if (kind === 0) q.hand[1] += a.dip * q.toss;
    const see = B.look(s, t, q.hx, q.hy), peer = w(a.peer); q.eye = { x: lerp(lerp(lerp(see.x, p.lead[0], p.lead[2]), 0, loom), 0.95, peer), y: lerp(lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.34, loom), -0.32, peer) }; q.peer = peer; q.lick = idle > 0.6 ? a.lick : 0;
    return (B.now = q);
  }
  /* the wall gives, a little: shoulders go up, or everything comes down */
  const give = (q) => { const u = q.up, sl = q.slump, [a, b] = q.shrug, pf = q.puff * 0.006; return (x, y, o) => {
    const h = clamp((WAIST - y) / 178), e = Math.min(1.02, Math.abs(x) / 204), k = e * e * Math.sqrt(e); o[0] = x * (1 + pf * h * (1 - h * 0.4) - sl * 0.07 * h * h + u * 0.03 * h * (1 - k));
    o[1] = y + h * h * (k * (u * 96 + sl * 74) - (1 - k) * u * 30 + (1 - k) * sl * 10 - (x < 0 ? a : b) * smooth(46, 150, Math.abs(x))); }; };
  /* the bricks do not bend. A cloth like that is printed flat, and it runs on over his arms */
  const plan = (g, q, fn) => at(g, q.x, WAIST + q.y - q.up * 34, q.lean, q.size * (1 + 0.16 * q.up), () => { g.translate(0, -WAIST); fn(); });
  function weave(g, tall) { g.fillStyle = tall ? C.ink : C.hot; g.fillRect(-B.wide, -487, 2 * B.wide, 487); if (tall) B.dull.fill(g, C.deep); B.mortar.fill(g, tall ? C.hot : C.ink); }
  function cloth(g, tall) { if (Stage.view.r + 60 > B.wide) weave(g, tall); else B.bolt[tall ? 1 : 0].draw(g); }          // woven once, as wide as the glass. It lies on the wall and on both sleeves
  function wall(g, q) {
    const w = give(q), one = (tall) => { B.wall.black(g, C.ink, w); g.save(); (tall ? B.wall.mid : B.wall.inn).clip(g, w); cloth(g, tall); if (!tall) { B.gone.fill(g, C.ink); B.shade.fill(g, C.ink); } g.restore(); };
    plan(g, q, () => {
      if (q.up <= 0.02) one(false); else if (q.up >= 0.98) one(true);
      else { one(false); g.save(); g.beginPath(); g.moveTo(-420, -420); const Y = lerp(-330, -60, q.up); for (let i = -10; i <= 10; i++) { const y = Math.round((Y + 14 * F.hash(i * 5)) / COURSE) * COURSE + (TOP % COURSE); g.lineTo(i * 41, y); g.lineTo(i * 41 + 41, y); } g.lineTo(420, -420); g.closePath(); g.clip(); one(true); g.restore(); }      // course by course the light goes out of him
    });
  }
  const onWall = (q, X, Y) => { const o = [0, 0], S = q.size * (1 + 0.16 * q.up); give(q)(X, Y, o); const x = o[0] * S, y = (o[1] - WAIST) * S, c = Math.cos(q.lean), n = Math.sin(q.lean); return [q.x + x * c - y * n, WAIST + q.y - q.up * 34 + x * n + y * c]; };
  const shoulder = (q, d) => onWall(q, d * 148, -226);
  /* a sleeve that was the right length two years ago. The light reaches all of it, from the shoulder to the elbow: an arm that only begins at the elbow belongs to nobody */
  function sleeve(g, q, d, e) {
    const s0 = shoulder(q, d), tall = q.up > 0.5, dx = e[0] - s0[0], dy = e[1] - s0[1], n = Math.hypot(dx, dy) || 1, bow = d > 0 ? q.p.bow : -8, m = [lerp(s0[0], e[0], 0.5) - dy / n * -bow, lerp(s0[1], e[1], 0.5) + dx / n * -bow], z = 1 + 0.12 * q.up;
    const way = [[s0[0], s0[1], 80 * z], [m[0], m[1], 82 * z], [e[0], e[1], 76 * z]];
    tube(g, way, tall ? C.ink : C.hot, { w: [1, 1], ink: 'rgba(0,0,0,0)', blunt: 0.6, inside: (c, S, N) => { plan(c, q, () => cloth(c, tall)); if (!tall && d > 0) below(c, S, N, q.p.duck > 0.5 ? -0.8 : 0.4); } }); if (!tall || d < 0) ribbons(g, way, tall ? [3, 5] : [4, 9.5], 0.4, tall ? C.hot : C.ink, d < 0 ? [1] : [-1, 1]);
  }
  const below = (c, S, N, off) => {
    const n = S.length, m = N[n >> 1], side = m[0] * 0.55 + m[1] * 0.83 > 0 ? 1 : -1; c.beginPath(); for (let i = 0; i < n; i++) { const k = side * S[i][2] * lerp(0.6, off, smooth(0, 0.42, i / n)); c.lineTo(S[i][0] + N[i][0] * k, S[i][1] + N[i][1] * k); } for (let i = n - 1; i >= 0; i--) { const k = side * S[i][2] * 0.8; c.lineTo(S[i][0] + N[i][0] * k, S[i][1] + N[i][1] * k); } c.closePath(); c.fillStyle = C.ink; c.fill(); };
  const crescent = (c, S, N) => { const n = S.length - 1, m = N[n >> 1], side = m[0] * 0.55 + m[1] * 0.83 > 0 ? 1 : -1, to = (i, v) => c.lineTo(S[i][0] + N[i][0] * side * S[i][2] * v, S[i][1] + N[i][1] * side * S[i][2] * v); c.beginPath(); for (let i = 0; i <= n; i++) to(i, 0.52 - 0.36 * Math.pow(Math.sin(Math.PI * clamp(i / n * 1.04 + 0.02)), 0.8)); for (let i = n; i >= 0; i--) to(i, 0.8); c.closePath(); c.fillStyle = C.ink; c.fill(); };
  function forearm(g, e, x, y, z, sd, ink, wrist = 0) { const q = [[e[0], e[1], 62 * z], [lerp(e[0], x, 0.48) + (sd > 5 ? 0 : 5), lerp(e[1], y, 0.48), 68 * z], [x, y, lerp(54, 48, wrist) * z]]; if (ink) tube(g, q, C.ink, { w: [3, 8.5], ink: C.ink, round: 1, blunt: 0.5 }); else tube(g, q, C.accent, { w: [1, 1], ink: C.ink, round: 1, blunt: 0.5, inside: (c, S, N) => (wrist ? crescent(c, S, N) : below(c, S, N, sd > 5 ? 0.3 : 0.12)) }); }
  /* the right arm from the shoulder to whatever it is doing */
  function rightArm(g, t, q) {
    const p = q.p, [x, y] = q.hand, z = p.hs * (1 + 0.1 * q.up), c = Math.cos(p.wrist), d = Math.sin(p.wrist), off = (a, b) => [x + (a * c - b * d) * z, y + (a * d + b * c) * z];
    if (q.kind === 0 && !p.crack) {                               // the sweet, by its paper. While it is in the air the two that held it stand apart
      const K = 1.25, own = p.loose[3] < 0.5 && q.candy, h = own ? q.a.h * q.toss : 0, open = own ? smooth(0, 9, h) : q.candy ? 1 : 0.25, w0 = off(4 + 40 * K, 8 + 74 * K), e = q.elbow, l = Math.hypot(e[0] - w0[0], e[1] - w0[1]) || 1, zz = z * K, bx = (e[0] - w0[0]) / l * 10 / zz, by = (e[1] - w0[1]) / l * 10 / zz;
      sleeve(g, q, 1, e); for (const ink of [true, false]) forearm(g, e, w0[0], w0[1], 1 + 0.08 * q.up, 5, ink, 1);
      at(g, x, y, p.wrist, z, () => at(g, 4, 8, 0, K, () => pluck(g, open, [40 + bx * c + by * d, 74 + by * c - bx * d], () => { if (own) at(g, -15, -25 - h / K, 1.05 + q.a.spin * q.toss, 1.04, () => D.candy.draw(g)); }))); return;
    }
    const wr = q.kind === 0 ? off(40, 34) : q.kind === 1 ? off(6, p.thumb > 0.5 ? 34 : 34) : q.kind === 2 ? off(0, 8) : off(8, -66); if (q.kind === 1 && p.thumb > 0.02) { const f = off(30, 26); wr[0] = lerp(wr[0], f[0], p.thumb); wr[1] = lerp(wr[1], f[1], p.thumb); }
    sleeve(g, q, 1, q.elbow); const Z = 1 + 0.08 * q.up, tray0 = q.kind === 0 ? 1 : 0, flesh = () => forearm(g, q.elbow, wr[0], wr[1], Z, 5, false, tray0), between = () => { g.restore(); flesh(); g.save(); g.translate(x, y); g.rotate(p.wrist); g.scale(z, z); };      // skin of the arm, between the ink and the skin of the hand
    forearm(g, q.elbow, wr[0], wr[1], Z, 5, true, tray0); if (q.kind === 1) flesh();
    at(g, x, y, p.wrist, z, () => {
      if (q.kind === 0) { tray(g, between); if (p.give > 0.5) GIFT.forEach(([a, b], i) => { const v = clamp((q.mt - 1.2 - i * 0.05) / 0.2); if (v > 0) at(g, a, b - 14 * bump(v), F.hash(i * 5 + 1) * 0.9, 0.86, () => D.candy.draw(g)); }); else if (p.loose[3] < 0.5 && !p.crack && q.candy) at(g, -16, -22 - q.a.h * q.toss, -0.1 + q.a.spin * q.toss, 1.3, () => D.candy.draw(g)); trayThumb(g); }
      else if (q.kind === 1) { fist(g, 'MINE', { index: p.index, thumb: p.thumb, kept: q.up < 0.5 && q.kept }); } else if (q.kind === 2) paw(g, p.fingers, between, [(q.elbow[0] - x) * c + (q.elbow[1] - y) * d, (q.elbow[1] - y) * c - (q.elbow[0] - x) * d]); else hook(g, t, 'MINE', 1 - p.duck, between);
    });
  }
  /* everything he ever had from you */
  const GIFT = [[-52, -8], [-20, -4], [12, -8], [-38, -34], [-4, -34], [-22, -60]];

  // ---- the face
  function eye(g, d, e) {
    const { x, y, r } = e; if (e.wince > 0.5) { line(g, [[x - d * 24, y - 13, 2], [x + d * -2, y - 2, 8.4], [x - d * -19, y + 4, 9, 1], [x - d * 2, y + 8, 7.4], [x - d * 22, y + 17, 1.6]].map((q) => [d < 0 ? 2 * x - q[0] : q[0], q[1], q[2], q[3]]), d > 0 ? C.accent : C.ink); return; }
    const rx = r * (1 + 0.1 * e.wide), ry = rx * 0.9, top = clamp(e.top, -0.1, 1), h = y - ry + 2 * ry * top, a = e.ang * r, lid = e.dark ? C.deep : C.accent;       // in the dark the lid is brown, so the eye stays a round one however tired he is
   
    dot(g, x + 0.6, y + 0.8, rx + 4, ry + 4, C.ink); if (top > 0.97) { dot(g, x, y, rx, ry, lid); line(g, [[x - rx + 1, y + ry * 0.34, 2], [x, y + ry * 0.62, 5.4], [x + rx - 1, y + ry * 0.34, 2]], e.dark ? C.accent : C.ink); return; }
    g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.clip(); g.fillStyle = lid; g.fillRect(x - rx - 1, y - ry - 1, rx * 2 + 2, ry * 2 + 2);       // white only where it is open, or a thin ring of it shines through round a dark lid
    { const w = rx + 2, u = top > 0.01 ? h : y - ry - 2, k = top > 0.01 ? a * d : 0, b = y + ry * (1.02 - e.bot * 1.3); g.fillStyle = C.pale; g.beginPath(); g.moveTo(x - w, u + k); g.lineTo(x + w, u - k); if (e.bot > 0.02) { g.lineTo(x + w, b + 9); g.quadraticCurveTo(x, b - 10, x - w, b + 9); } else { g.lineTo(x + w, y + ry + 2); g.lineTo(x - w, y + ry + 2); } g.closePath(); g.fill(); }
    const q = r * e.pupil, px = x + e.look.x * r * 0.56, py = y + e.look.y * r * 0.5 + 2; dot(g, px, py, q, q, C.ink); if (q > 4.6) dot(g, px - q * 0.36, py - q * 0.36, q * 0.27, q * 0.27, C.pale);
    if (top > 0.01) { poly(g, [[x - rx - 2, y - ry - 9], [x + rx + 2, y - ry - 9], [x + rx + 2, h - a * d], [x - rx - 2, h + a * d]], lid); line(g, [[x - rx - 1, h + a * d, 5], [x, h, 6.4], [x + rx + 1, h - a * d, 5]], C.ink); }
    if (e.bot > 0.02) { const b = y + ry * (1.02 - e.bot * 1.3); g.fillStyle = lid; g.beginPath(); g.moveTo(x - rx - 3, b + 9); g.quadraticCurveTo(x, b - 10, x + rx + 3, b + 9); g.lineTo(x + rx + 3, y + ry + 5); g.lineTo(x - rx - 3, y + ry + 5); g.fill(); line(g, [[x - rx, b + 8, 2], [x, b - 1, 4], [x + rx, b + 8, 2]], C.ink); }
    g.restore();
  }
  /* the mouth, the lip that sticks out under it, and the milk that has been on it since the first fifth grade */
  function maw(g, t, q, m) {
    const p = q.p, W = m.w, lip = p.lip, dk = q.gloom > 0.5, T1 = (k) => { const v = 1 - k, cy = 2 * m.top - (m.l + m.r) / 2; return [v * v * -W + 2 * v * k * m.skew * W * 0.6 + k * k * W, v * v * m.l + 2 * v * k * cy + k * k * m.r]; }, y1 = m.top + m.open;
    const chin = (e) => { const c = Math.max(m.l, m.r) * 0.3 - (e ? 0 : 5); g.beginPath(); g.moveTo(-W * 0.78 - e, c - 2); g.bezierCurveTo(-W * 0.8 - e, 23 * lip + e, W * 0.8 + e, 23 * lip + e, W * 0.78 + e, c - 2); g.closePath(); };
    g.save(); g.translate(0, y1 * 0.86); chin(4.6); g.fillStyle = C.ink; g.fill(); chin(0); g.fillStyle = C.accent; g.fill(); g.restore();
    if (m.open > 1.5) { const gap = (e) => { g.beginPath(); const a = T1(0), b = T1(1); g.moveTo(a[0] - e, a[1]); for (let i = 1; i <= 8; i++) g.lineTo(...T1(i / 8)); g.bezierCurveTo(W * 0.92 + e, y1 + m.open * 0.36 + e, -W * 0.92 - e, y1 + m.open * 0.36 + e, a[0] - e, a[1]); g.closePath(); }; gap(3); g.fillStyle = C.ink; g.fill(); g.save(); gap(0); g.clip(); if (m.open > 10) dot(g, 2, y1 + m.open * 0.32, W * 0.5, m.open * 0.4, C.hot);
      if (p.tooth > 0.3) { const y0 = m.top - 3, h = 15 * p.tooth; poly(g, [[-17, y0], [2, y0], [1, y0 + h], [-16, y0 + h - 1.4]], C.pale); line(g, [[2, y0, 2], [1, y0 + h, 2]], C.ink); } g.restore(); }
    if (p.wrap > 0.3) { const [X, Y] = T1(0.93); at(g, X + 3, Y + 5, -0.35 + 0.14 * Math.sin(t * 5.2 + 0.7), 1.3, () => { for (const [e, c] of [[3.2, C.ink], [0, C.pale]]) poly(g, [[-6, -2 - e * 0.4], [16 + e, -14 - e], [15 + e * 0.6, -1], [20 + e * 1.2, 5], [14 + e, 13 + e], [-6, 4 + e * 0.4]], c); poly(g, [[-2, -1], [14, -8], [13, -1], [14, 4]], C.hot); }); }      // he eats them with the paper on. nobody has told him
    // tongue: thinking, or trying to get that milk off
    if (p.tongue > 0.3) tube(g, [[W * 0.5, T1(0.8)[1] + 1, 17], [W * 0.7, T1(0.8)[1] + 9, 17], [W * 0.78 + Math.sin(t * 5) * 1.5, T1(0.8)[1] + 17, 13]], C.hot, { w: [2, 5], ink: C.ink });
    const wipe = q.lick, slide = p.slip * 0.6;
    g.save(); g.translate(slide, Math.abs(slide) * 0.2); g.rotate(p.slip * 0.006);
    const film = (e) => { const n = 18, up = [], lo = []; for (let i = 0; i <= n; i++) { const k = i / n, a = T1(k), h = 27 * Math.pow(Math.sin(Math.PI * clamp(k, 0.02, 0.98)), 0.5) * (0.8 + 0.2 * Math.abs(Math.sin(k * Math.PI * 4))) * (W < 30 ? lerp(1.1, 1, W / 30) : 1); up.push([a[0] * 1.2 + (a[0] < 0 ? -6 : 6) * clamp(1 - W / 34), a[1] - h - 4 - e]); lo.push([a[0] * 1.2 + (a[0] < 0 ? -6 : 6) * clamp(1 - W / 34), a[1] - 8 + e * 0.6]); } g.moveTo(up[0][0] - e, up[0][1] + 2); for (const a of up) g.lineTo(a[0], a[1]); g.lineTo(up[n][0] + e, up[n][1] + 2); for (const a of lo.reverse()) g.lineTo(a[0], a[1]); g.closePath(); };
    const runs = [[0.08, 25, 9.5, 7.3, 0], [0.2, 12, 7.5, 9.1, 3], [0.9, 17, 8.5, 8.3, 5]].map(([k, l, w, P, o]) => { const u = ((t + o) % P) / P, a = T1(k); return { x: a[0] * 1.16 + (a[0] < 0 ? -5 : 5) * clamp(1 - W / 34), y: a[1], w, l: l * p.milk * (0.78 + 0.34 * smooth(0, 0.8, u) - 0.3 * smooth(0.84, 0.9, u)) + Math.sin(t * 2 + o) * 0.8, off: (u - 0.86) * P }; });
    const drips = (e) => { for (const r of runs) { const h = r.w / 2 + e, L1 = r.l; g.moveTo(r.x - h, r.y - 12); g.lineTo(r.x - h * 0.84, r.y + L1 * 0.5); g.lineTo(r.x - h * 1.06, r.y + L1); g.arc(r.x, r.y + L1, h * 1.06, Math.PI, 0, true); g.lineTo(r.x + h * 0.84, r.y + L1 * 0.5); g.lineTo(r.x + h, r.y - 12); g.closePath(); } };
    for (const [e, c] of [[4.2, C.ink], [0, C.pale]]) { g.fillStyle = c; g.beginPath(); film(e); g.fill(); g.beginPath(); drips(e * 0.8); g.fill(); }
    line(g, [0.12, 0.3, 0.5, 0.7, 0.9].map((k, i) => { const a = T1(k); return [a[0], a[1] + 4, [1.6, 4.6, 4, 4.8, 1.6][i]]; }), C.ink);
    for (const r of runs) if (r.off > 0 && r.off < 0.42) F.drop(g, r.x, r.y + r.l + 8 + 620 * r.off * r.off, 4, Math.PI / 2, C.pale, C.ink);
    if (wipe > 0) { const k = lerp(0.06, 0.96, smooth(0.16, 0.86, wipe)), a = T1(k), o = bump(clamp(wipe * 1.02)) > 0 ? Math.min(1, wipe * 8, (1 - wipe) * 8) : 0; tube(g, [[a[0] * 0.8, a[1] + 8, 22], [a[0] * 0.96, a[1] - 6 * o, 23], [a[0] * 1.06, a[1] - 17 * o, 17]], C.hot, { w: [2.2, 5.6], ink: C.ink, blunt: 1.1 }); line(g, [[a[0] * 0.86, a[1] + 3, 0.6], [a[0] * 0.98, a[1] - 7 * o, 2.6], [a[0] * 1.03, a[1] - 13 * o, 0.6]], C.ink); }
    g.restore();
  }
  function face(g, t, s, q) {
    const p = q.p, m = { ...p.mouth }, mt = s.moodT, whisper = clamp(s.talk || 0); m.open += whisper * (3 + 9 * Math.abs(Math.sin(t * 10))); if (q.loom > 0.01) { m.l = lerp(m.l, -4, q.loom); m.r = lerp(m.r, -9, q.loom); m.w = lerp(m.w, 47, q.loom); }
    const drop = Math.max(0, m.open - 5) * 0.62 + (p.lip - 1) * 6, ch = p.cheek, jelly = s.mood === 'hurt' ? Math.sin(mt * 34) * Math.exp(-mt * 4.5) * 9 * q.blow : 0, jaw = (x, y, o) => { const k = smooth(40, 112, y), c = ch ? Math.exp(-((y - 66) * (y - 66)) / 700) * clamp((Math.sign(-ch) * x - 40) / 60) * Math.abs(ch) * 17 : 0; o[0] = x + Math.sign(x) * c + (jelly * (1 + 0.4 * Math.sin(y * 0.06)) + q.sag) * k; o[1] = y + drop * k; };
    for (const d of [-1, 1]) at(g, d * 98, 4 + (d < 0 ? 0 : 1), d * -0.02 * p.brow[0][0] * 0.3, d, () => { B.ear.draw(g, C.accent, C.ink); B.earLn.fill(g, C.ink); }, 1);
    B.head.draw(g, C.accent, C.ink, jaw); B.head.within(g, () => {
      const away = q.up * 150; if (away < 149) { g.save(); g.translate(away, 0); B.dark.fill(g, C.ink, jaw); B.cheek.fill(g, C.accent, jaw); g.restore(); }
      if (q.up > 0.3) B.sides.fill(g, C.ink, jaw);
      if (q.gloom > 0.02) { g.save(); g.translate(0, (q.gloom - 1) * 96); B.gloom.fill(g, C.ink); g.restore(); }
    }, jaw);
    if (ch) { const d = -Math.sign(ch), c = d < 0 ? C.ink : C.accent; line(g, [[d * 101, 46, 0.8], [d * 87, 67, 4.4], [d * 102, 92, 0.8]], c); }
    for (const [x, y] of B.freckles) dot(g, x, y, 3.3, 3.3, C.ink); line(g, [[-14, 116 + drop, 0.6], [2, 119 + drop, 3.4], [18, 115 + drop, 0.6]], C.ink);
    // hair. it does not move. nothing up here moves
    B.hair.draw(g, C.deep, C.ink); B.hair.within(g, () => { B.hairLn.fill(g, C.ink); if (q.up < 0.99) { g.save(); g.translate(q.up * 120, 0); B.hairSh.fill(g, C.ink); g.restore(); } });
    // eyes
    const night = q.gloom > 0.62, shut = q.loom > 0.1 || s.mood === 'smug' || s.mood === 'dread' || s.mood === 'crossed' || s.mood === 'hurt' || s.mood === 'roar' || s.mood === 'rattled' || s.mood === 'windup' || (s.mood === 'dying' && s.moodT < 2.4) ? 0 : Math.max(slow(t), q.blow > 0.45 && s.mood !== 'dying' ? 0.86 : 0), x0 = p.cross * 0.9;
    for (const [i, d] of [[0, -1], [1, 1]]) eye(g, d, { x: d * 35, y: 2, r: 21, top: Math.max(lerp(p.top[i], 0.3, q.loom), shut), bot: Math.max(p.bot[i], shut * 0.2), ang: p.ang[i], look: { x: lerp(q.eye.x, -d * 0.95, x0), y: lerp(q.eye.y, 0.12, x0) }, pupil: lerp(p.pupil, 0.3, q.loom), wide: p.wide, wince: p.wince[i], dark: d > 0 ? q.up < 0.5 || night : night });
    for (const [i, d] of [[0, -1], [1, 1]]) { const b = p.brow[i], lit = d > 0 ? q.up < 0.5 || night : night; at(g, d * 36, -23 - b[0] - (shut > 0.5 ? -2 : 0) + q.loom * 3 - q.peer * (d > 0 ? 6 : 0), d * b[1], d, () => { B.brow.fill(g, lit ? C.deep : C.ink); }, 1); }
    B.nose.draw(g, C.accent, C.ink); B.nose.within(g, () => { if (q.up < 0.5) poly(g, [[8, 0], [4, 44], [40, 44], [40, 0]], C.ink); }); dot(g, -7, 30, 3.6, 2.5, C.ink, 0.5); dot(g, 7, 30, 3.6, 2.5, q.up < 0.5 ? C.accent : C.ink, -0.5);
    g.save(); g.translate(0, 78); maw(g, t, q, m); g.restore();
    if (p.tear > 0.1) { const u = (t * 0.42) % 1; F.drop(g, -52 - u * 6, 26 + u * 74, 6.4 * Math.min(1, u * 5, (1 - u) * 8) * p.tear, Math.PI / 2, C.pale, C.ink); }
    if (p.sweat > 0.15 && s.mood !== 'hurt') for (let i = 0; i < 3; i++) { const u = (t * 1.1 + i * 0.36) % 1, d = i % 2 ? 1 : -1; F.drop(g, d * (112 + u * 26), -44 - i * 9 + u * u * 116, 10 * p.sweat * (1 - u * 0.4), d > 0 ? 1.2 : 1.94, C.pale, C.ink); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-35, 2, 21], [35, 2, 21]], mouth: [p.slip * 0.6, 72 + m.top, Math.max(26, m.w)], chin: [0, 124 + drop], brow: [0, -50, 50], top: [0, lerp(-126, -84, q.up), 92, 34], k: 0.95, own: WALLS });
  }
  /* what you draw on a wall: somebody looking over it. And milk like that only needs its ends turned up */
  const mir = (s) => s.replace(/(^[=#]?|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');
  const WALLS = {
    horns: [{ on: 'top', s: ['=-.3,.06,1.1! -.3,-.62,1.2 0,-1.04,1.3 .3,-.62,1.2 .3,.06,1.1!', '-.12,-.42,1.7', '.12,-.42,1.7', '=-.085,-.24,1 -.11,.5,1.2 0,.74,1.3 .11,.5,1.2 .085,-.24,1', ...['=-.74,-.1,1 -.74,.24,1.1 -.67,.36,1.1 -.6,.24,1.1 -.6,-.1,1', '=-.6,-.12,1 -.6,.28,1.1 -.53,.4,1.1 -.46,.28,1.1 -.46,-.1,1'].flatMap((q) => [q, mir(q)]), '-.46,.02,1 -.3,.03,1', '.3,.03,1 .46,.02,1'], drip: [[3, 0.5, 22], [4, 0.5, 12]] }],
    moustache: [{ on: 'mouth', s: ['1.02,-.16,1.7 1.42,.02,2 1.84,-.2,1.7 1.92,-.62,1.3 1.62,-.82,1.1 1.46,-.6,1 1.62,-.46,.7', '.16,-.5,.8 .5,-.42,1.7 .92,-.16,1', '.14,-.2,.8 .42,-.16,1.3 .7,-.06,.8'].flatMap((q) => [q, mir(q)]), drip: [[0, 0.4, 24], [1, 0.4, 13]] }],
  };
  /* he blinks like somebody who has all day */
  function slow(t) { const k = (t + 0.6) % 5.3; return k < 0.12 ? k / 0.12 : k < 0.24 ? 1 : k < 0.42 ? 1 - (k - 0.24) / 0.18 : 0; }

  // ---- desk, front to back
  function front(g, t, q) {
    const p = q.p, d = { spin: q.spin, flare: q.flare, up: q.up }; if (p.crack > 0) { wreck(g, t, p.crack, q); return; }
    at(g, q.x * 0.5, DESK - q.rise, q.tilt, 1, () => { g.fillStyle = C.ink; g.fillRect(-206, 30, 412, 190); plank(g, t, d); });
    if (Math.cos(q.spin) > 0.4) at(g, q.x * 0.5, -q.rise, q.tilt, 1, () => at(g, 144, -70 - q.hop * 18, 0.02 + q.hop * 0.2, 1.16, () => D.milk.draw(g)));
  }
  /* three years, and then the noise */
  function wreck(g, t, u, q) {
    const y = DESK - 4; for (const d of [-1, 1]) { const f = Math.max(0, u - 0.05); at(g, d * (6 + 70 * f), y + 24 + 520 * f * f, d * (0.1 + f * 1.3), 1, () => { const x0 = d * 4, x1 = d * SLAB.a, h = SLAB.h; poly(g, [[x0 - d * 4, -4], [x1 + d * 5, -4], [x1 + d * 5, h + 6], [x0 + d * 10, h + 6], [x0 - d * 6, h * 0.7], [x0 + d * 8, h * 0.36]], C.ink); poly(g, [[x0, 0], [x1, 0], [x1, h], [x0 + d * 13, h], [x0, h * 0.68], [x0 + d * 11, h * 0.34]], C.deep); }); }
    if (u < 0.6) for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 8), v = 240 + 130 * F.hash(i * 3), x = Math.cos(a) * v * u, yy = y + 20 + Math.sin(a) * v * u + 520 * u * u; at(g, x, yy, a + u * 14, 1, () => { poly(g, [[-13, -4], [15, -2], [11, 5], [-12, 4]], C.ink); poly(g, [[-10, -1.6], [11, -0.4], [8, 2.6], [-9, 2]], C.accent); }); }
  }
  function student(g, t, s) {
    const q = moment(s, t), p = q.p, d = { spin: q.spin, flare: q.flare, up: q.up }, back = p.back > 0.5;
    if (!(p.crack > 0.02)) at(g, q.x * 0.5, DESK - q.rise, q.tilt, 1, () => deskTop(g, d));
    poly(g, [[-186, -96 - q.up * 34 + q.y], [186, -96 - q.up * 34 + q.y], [196, 90], [-196, 90]], C.ink);
    const duck = p.duck > 0.5; if (duck) { g.save(); g.beginPath(); g.rect(-520, -900, 1040, 842); g.clip(); wall(g, q); for (const d of [-1, 1]) sleeve(g, q, d, [d * 176, -48 - q.rise]); g.restore(); } else { wall(g, q); const e = leftElbow(q), k = smooth(0, 1, s.lift); sleeve(g, q, -1, [e[0] - 170 * k, e[1] - 190 * k]); } if (back && !p.over) rightArm(g, t, q);
    if (!duck) front(g, t, q);
    if (duck) { g.save(); g.beginPath(); g.rect(-520, -900, 1040, 900 + DESK - q.rise + 40); g.clip(); }      // behind the desk is behind the desk: no chin under the fringe
    at(g, q.hx, q.hy, q.turn, q.hz, () => face(g, t, s, q)); if (duck) g.restore();
    if (duck) { front(g, t, q); at(g, q.hx, q.hy, q.turn, q.hz, () => { B.nose.draw(g, C.accent, C.ink); dot(g, -7, 30, 3.6, 2.5, C.ink, 0.5); dot(g, 7, 30, 3.6, 2.5, C.ink, -0.5); }); at(g, -122 + q.x * 0.6, -68 - q.rise, 0, -0.86, () => hook(g, t, '', 0), 0.86); at(g, 122 + q.x * 0.6, -68 - q.rise, 0, 0.86, () => hook(g, t, 'MINE', 0)); }
    else if (!back && !(p.over > 0.5)) rightArm(g, t, q);
    if (q.loose) at(g, p.loose[0], p.loose[1] - q.up * 40, p.loose[2], 0.94, () => D.candy.draw(g));
    if (s.mood === 'hurt' && s.moodT < 0.7) for (let i = 0; i < 5; i++) { const u = s.moodT, a = -0.45 - i * 0.55, v = 190 + 90 * F.hash(i * 7 + 1); F.drop(g, q.hx + Math.cos(a) * v * u * -1, q.hy + 66 + Math.sin(a) * v * u + 520 * u * u, 10 * (1 - u), Math.atan2(Math.sin(a) * v + 1040 * u, -Math.cos(a) * v), C.pale, C.ink); }
    if (p.crack > 0.14 && p.crack < 0.75) for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const u = clamp((p.crack - 0.16 - i * 0.02) / 0.5), r0 = (24 - i * 2) * Math.sin(Math.min(1, u * 1.1) * Math.PI) * (1 - u * 0.3), x = d * (176 + i * 15 + u * (60 + i * 16)), y = -8 - i * 7 - u * (16 + i * 9); if (r0 > 2) { dot(g, x, y, r0 + 4, r0 * 0.86 + 4, C.ink); dot(g, x - 2, y - 2, r0, r0 * 0.86, C.pale); } }
  }
  /* The hand that has hold of your page (BT.Figure.grip), and that arm: the sleeve ends above his elbow, the rest of it comes in from the side. Across, the elbow is outside of their window: there is no desk to hide it */
  const SKIN = { fill: C.accent, ink: C.ink, nail: C.pale, hi: C.pale, nails: true }, GRIP = 0.67, leftElbow = (q) => [Stage.view.side ? Math.min(corner(104, 0).x - 160, Stage.view.l - 40) : corner(104, 0).x - 160, -96 - q.up * 22 + q.y * 0.5];
  function studentHand(g, t, s) {
    const q = moment(s, t), p = q.p; if (p.over > 0.5) rightArm(g, t, q); if (p.page < 0.5) return;
    const v = Stage.view, c = corner(v.side ? 98 : 104, -17 * GRIP - (v.side ? 6 : 0)); if (v.side && !v.flip) c.x = Math.max(c.x, Math.min(-78, (v.rest - v.cx - 9 * v.z) / v.s + 70));      // on a narrow window it moves away from behind your heart
    const e = leftElbow(q), to = (x, y, w) => [(x - c.x) / GRIP, (y - c.y) / GRIP, w / GRIP], k = t % 4.6, tap = (i) => q.idle * bump((k - 1.2 - (3 - i) * 0.16) / 0.5);
    F.grip(g, c.x, c.y, SKIN, { s: GRIP, slim: 1.06, claws: 0.86, drum: tap, lift: s.lift, press: p.press + s.hurt, arm: () => tube(g, [to(e[0], e[1], 70), to(c.x - 146, lerp(e[1], c.y - 12, 0.6), 76), [-150, -18, 92]], C.accent, { w: [3, 9], ink: C.ink, round: 1, inside: (g1, S, N) => below(g1, S, N, 0.24) }) });
  }
  function build() { L = {}; buildRoom(); buildThings(); buildHands(); buildBrick(); for (const k in L) if (k !== 'stand') L[k].paint(); D.sprites.forEach((s) => { if (s !== B.bolt[1]) s.bake(); }); }
  function free() { if (!L) return; for (const k in L) L[k].free(); D.sprites.forEach((s) => s.free()); R = D = H = B = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.brick = { moods: ['crossed'], sleeve: true,
    solo: true, palette: C, build, free,
    classroom, student, studentHand,
  };
})(window.BT = window.BT || {});

/* BLEEDTHROUGH: Kindergarten. Timmy, five and three quarters, king.

   He does not know the rules and he means no harm. He eats the crayons. Everything lands on him as a present: a blow is a game, a line across
   his face makes him a tiger, and losing makes him sleepy. The parts, in order:
     WAX      thick crayon that leaves the grain of the paper open, and colouring in that does not stop at the line
     ROOM     his picture, on butcher paper: a sun that is too cool for this, a house, a snail that is much bigger than the house, and a hors
     TIMMY    in our brush, only rounder: head, crown, towel, one shoe too few, two hands with paste on them
   He has two hands and each hangs on an arm. One keeps the page down. The foot on the desk is the one the shoe is missing from.
   From half health on the crown has come down over one eye and he puts his hand up, because he has to go. He is NOT tired */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, rnd, noise1, sample, pts, seed, merge, form, blot, brush, feather } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, track, mix, lay, corner, hash } = F, Stage = BT.Stage;

  const C = { ink: '#1b1512', deep: '#2f7de1', hot: '#ff5a36', accent: '#ffd400', pale: '#fff7e3' };
  const SKIN = '#ffbd8a';                                              // pale, with a little of the hot and the yellow stirred in
  const spring = (k, d) => { let x = null, v = 0, last = 0; return (t, to) => { const dt = t - last; last = t; if (x === null || dt <= 0 || dt > 0.25) { v = 0; return (x = to); } for (let n = Math.ceil(dt / 0.012), h = dt / n; n > 0; n--) { v += ((to - x) * k - v * d) * h; x += v * h; } return x; }; };

  let R = null, K = null, L = null;                                    // room, kid, layers

  /* ================================================================ WAX */
  /* a stroke through "x,y x,y": a bundle of threads that lie a little apart, and dry specks where the paper stands up */
  function wax(g, str, w, color, sd, o = {}) {
    const q = typeof str === 'string' ? sample(pts(str), !!o.closed, 7) : str, n = q.length, Q = rnd(sd), m = Math.max(3, Math.round(w / (o.thread || 2.7))); if (n < 2) return;
    const N = q.map((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
    g.strokeStyle = color; g.lineCap = g.lineJoin = 'round';
    for (let k = 0; k < m; k++) {
      const u = ((k + 0.5) / m * 2 - 1) * 0.5 * w; g.lineWidth = w / m * Q.range(0.85, 1.45); g.beginPath();
      for (let i = Q() * Math.abs(u) / w * 5 | 0, e = n - (Q() * Math.abs(u) / w * 5 | 0); i < e; i++) { const z = u + noise1(i * 0.5 + k * 9, sd) * 1.5; g.lineTo(q[i][0] + N[i][0] * z, q[i][1] + N[i][1] * z); } g.stroke();
    }
    g.strokeStyle = o.grain || C.pale; g.lineCap = 'butt'; g.beginPath();
    for (let i = 1; i < n - 1; i++) for (let k = 0; k < (o.dry || 1) * w / 9; k++) if (Q() < 0.42) { const u = Q.range(-0.5, 0.5) * w, l = Q.range(1.5, 5), x = q[i][0] + N[i][0] * u, y = q[i][1] + N[i][1] * u; g.moveTo(x, y); g.lineTo(x + N[i][1] * l, y - N[i][0] * l); }
    g.lineWidth = 1.15; g.stroke();
  }
  /* colouring in: one long zigzag, laid at an angle. It goes over the line here and there. That is where it is alive */
  function fill(g, str, color, sd, o = {}) {
    const P = sample(pts(str), true, 9), a = o.a === undefined ? -0.7 : o.a, w = o.w || 11, gap = w * (o.gap || 0.78), c = Math.cos(a), s = Math.sin(a), Q = rnd(sd), r = P.map((p) => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c]), path = []; let lo = 1e9, hi = -1e9, up = 0; for (const p of r) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
    for (let y = lo + gap * 0.4; y < hi; y += gap) {
      let x0 = 1e9, x1 = -1e9; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; if ((p[1] > y) !== (q[1] > y)) { const x = p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); } } if (x1 < x0) continue;
      const over = o.over === undefined ? 3 : o.over; x0 += Q.range(-over, 4); x1 += Q.range(-4, over); const [p, q] = up++ % 2 ? [x1, x0] : [x0, x1], n = Math.max(2, Math.ceil(Math.abs(q - p) / 9)); for (let i = 0; i <= n; i++) { const x = lerp(p, q, i / n), yy = y + Math.sin(i / n * Math.PI) * Q.range(0.5, 2.5) + (i / n - 0.5) * gap * 0.5; path.push([x * c - yy * s, x * s + yy * c]); }
    }
    wax(g, path, w, color, sd + 1, { dry: o.dry || 1.1, grain: o.grain, thread: o.thread });
  }
  const ring = (x, y, rx, ry, a = 0) => { let q = ''; for (let i = 0; i < 12; i++) { const b = i / 12 * TAU + a; q += `${(x + Math.cos(b) * rx).toFixed(1)},${(y + Math.sin(b) * ry).toFixed(1)} `; } return q.trim(); };
  /* letters as he makes them, each from strokes in a box 10 by 14. A letter after a ~ is the wrong way round */
  const ABC = { K: ['0,0 0,7 0,14', '9,0 4,4 0,8! 5,10 9,14'], I: ['4,0 4,7 4,14'], N: ['0,14 0,7 0,0! 4,7 9,14! 9,7 9,0'], G: ['9,2 5,0 1,3 0,8 3,13 8,13 9,8! 5,8'], M: ['0,14 1,6 1,0! 5,8! 10,0! 10,7 11,14'], Y: ['0,0 5,6!', '10,0 5,7 3,14'], S: ['9,2 5,0 1,2 3,6 7,8 8,12 4,14 0,12'], A: ['0,14 3,6 5,0! 8,7 10,14', '2,9 5,9 8,9'], L: ['0,0 0,7 0,14! 5,14 8,13'], H: ['0,0 0,7 0,14', '9,0 9,7 9,14', '0,7 5,7 9,7'], O: ['5,0 0,4 0,10 5,14 10,10 10,4 6,0 4,1'], R: ['0,14 0,7 0,0! 7,1 7,6 0,7! 5,10 9,14'], E: ['8,0 4,0 0,0! 0,7 0,14! 4,14 8,14', '0,7 4,7 7,7'], 5: ['8,0 4,0 1,0! 1,6! 6,5 9,9 6,14 0,13'], D: ['0,0 0,7 0,14! 7,12 9,6 5,1 0,0!'] };
  function scrawl(g, str, x, y, z, w, color, sd, grain) { let back = false, px = x, i = 0; for (const c of str) { if (c === '~') { back = true; continue; } if (c === ' ') { px += z * 8; continue; } const dy = hash(sd + i * 5) * z * 1.6, turn = hash(sd + i * 9) * 0.13; i++; at(g, px + (c === 'I' ? 2.5 : 5) * z, y + dy, turn, 1, () => { for (const s of ABC[c]) wax(g, s.replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, a, b) => (back ? 5 - a : a - 5) * z + ',' + (b - 7) * z), w, color, sd + i, { grain: grain || color }); }); back = false; px += z * (c === 'I' ? 6.5 : 14); } }

  /* ================================================================ ROOM */
  const wide = (v) => smooth(250, 340, v.r);
  function paintRoom(g, v) {
    seed(270000); const W = wide(v); g.fillStyle = C.ink; g.fillRect(-520, -560, 1040, 1700);
    blot(`-460,-560! 460,-560! 452,20! -460,20!`, { rough: 1.4, step: 9 }).fill(g, C.pale);
    // sky is a stripe. Everybody who is five knows that
    fill(g, '-460,-420! 460,-420! 460,-350! 150,-356 -60,-346 -460,-354!', C.deep, 31, { a: 0.02, w: 17, gap: 0.86 });
    // earth, and grass, mostly behind him
    fill(g, '-470,-20! -300,-34 -120,-24 120,-30 300,-36 470,-22! 470,24! -470,24!', C.ink, 33, { a: 0.03, w: 22, gap: 0.6, dry: 0.35, thread: 3.6 });
    let q = ''; for (let x = W > 0.5 ? -176 : -450; x < (W > 0.5 ? 212 : 450); x += 11) q += `${x},${x % 2 ? -14 : -11}! ${x + 5},${-42 - 9 * Math.abs(hash(x))}! `; wax(g, sample(pts(q), false, 7), 7, C.accent, 41);
    house(g, lerp(176, 250, W), lerp(-236, -206, W), lerp(0.86, 1.1, W));
    if (W > 0.5) { hors(g, 328, -80, 0.86); scrawl(g, 'HOR~S', 262, -13, 1.7, 6.5, C.accent, 71); }
    if (W > 0.5) scrawl(g, '~S~NAIL', -330, -13, 1.7, 6.5, C.accent, 91);
  }
  function house(g, x, y, k) {
    at(g, x, y, 0.05, k, () => {
      fill(g, '-50,-52! 50,-54! 52,4! -52,4!', C.accent, 51, { a: 1.2, w: 12 }); fill(g, '-72,-52! 0,-116! 70,-54!', C.hot, 52, { a: 0.1, w: 12 });
      wax(g, '-51,-52! -52,4! 52,5! 50,-53!', 7, C.ink, 53); wax(g, '-74,-50! -30,-88 0,-119! 34,-86 73,-52! 0,-51 -72,-49', 7.5, C.ink, 54); fill(g, '24,-126! 44,-126! 44,-82! 24,-98!', C.ink, 55, { a: 1.5, w: 9, dry: 0.5 });
      fill(g, '-12,-30! 12,-31! 13,5! -12,5!', C.ink, 56, { a: 1.5, w: 9, dry: 0.5 }); dot(g, 7, -12, 3, 3, C.accent); for (const d of [-1, 1]) { wax(g, `${d * 32 - 9},-40! ${d * 32 + 9},-41! ${d * 32 + 9},-22! ${d * 32 - 9},-22! ${d * 32 - 9},-40!`, 5, C.deep, 57 + d); wax(g, `${d * 32},-40 ${d * 32},-22`, 3.5, C.deep, 60 + d); }
    });
  }
  function hors(g, x, y, k) {                                          // it has the right number of legs, if you count
    at(g, x, y, 0, k, () => {
      const B = '-62,-58 -10,-64 40,-60 60,-40 50,-22 -10,-20 -58,-24'; fill(g, B, C.hot, 61, { w: 12 }); for (const u of [-52, -34, -12, 14, 36]) wax(g, `${u},-26 ${u - 2},0 ${u + 2},22`, 8, C.ink, 62 + u); wax(g, B, 7, C.ink, 63, { closed: 1 });
      fill(g, '-96,-120! -60,-116! -44,-60! -70,-50! -78,-88!', C.hot, 64, { w: 11 }); wax(g, '-44,-62! -58,-116! -98,-122! -100,-100! -78,-88! -68,-50!', 7, C.ink, 65); wax(g, '-52,-118 -40,-104 -46,-96 -32,-84 -38,-76 -24,-66', 9, C.accent, 66); dot(g, -76, -106, 4, 4.6, C.ink); wax(g, '-96,-101 -88,-99 -82,-101', 3.4, C.ink, 67); wax(g, '58,-44 82,-50 92,-20 84,0', 9, C.accent, 68);
    });
  }
  /* the sun, without the glasses, which are on a string of their own */
  function paintSun(g) { const b = BT.Ink.boil; fill(g, ring(0, 0, 55, 53), C.accent, 101 + b * 7, { a: -0.5 + b * 0.12, w: 13 }); wax(g, ring(0, 0, 57, 55, b * 0.3), 8, C.hot, 104 + b, { closed: 1 }); }
  function paintRays(g) { const b = BT.Ink.boil; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, l = i % 2 ? 108 : 92; wax(g, `${Math.cos(a) * 70},${Math.sin(a) * 70} ${Math.cos(a + 0.03) * 84},${Math.sin(a + 0.03) * 84} ${Math.cos(a) * l},${Math.sin(a) * l}`, 10, i % 2 ? C.accent : C.hot, 120 + i + b * 20); } }
  function paintGlasses(g) { const b = BT.Ink.boil; for (const d of [-1, 1]) fill(g, `${d * 24 - 20},-14! ${d * 24 + 20},-14! ${d * 24 + 15},12 ${d * 24},17 ${d * 24 - 15},12`, C.ink, 140 + d + b * 5, { a: 0.3, w: 9, gap: 0.55, dry: 0.3, over: 1 }); wax(g, '-54,-16 -20,-13 0,-15 20,-13 54,-16', 6, C.ink, 146 + b); wax(g, '-34,-6 -26,-9', 3.6, C.pale, 150); wax(g, '14,-6 22,-9', 3.6, C.pale, 151); }
  function paintShell(g) {
    const b = BT.Ink.boil; fill(g, ring(0, 0, 88, 82), C.hot, 160 + b * 5, { a: 0.5 + b * 0.05, w: 16, thread: 3.2 }); wax(g, ring(0, 0, 91, 85, b * 0.2), 9, C.ink, 166 + b, { closed: 1 });
    let q = ''; for (let i = 0; i < 30; i++) { const a = i * 0.52 + 0.8, r = 78 - i * 2.5; q += `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * 0.94).toFixed(1)} `; } wax(g, q.trim(), 10, C.ink, 170 + b);
  }
  const SLUG = '120,84! 60,70 0,74 -44,70 -58,40 -60,2 -82,-14 -106,0 -112,44 -92,84 -30,98 60,98';
  function paintSlug(g) { const b = BT.Ink.boil; fill(g, SLUG, C.accent, 180 + b * 5, { a: 0.9, w: 13 }); wax(g, SLUG, 8.5, C.ink, 186 + b, { closed: 1 }); wax(g, '-102,24 -94,34 -82,34 -74,26', 5, C.ink, 190 + b); }
  function paintSmoke(g) { const b = BT.Ink.boil; let q = ''; for (let i = 0; i < 46; i++) { const a = i * 0.92 + b * 0.35, u = i / 46, r = 8 + 25 * Math.sqrt(u); q += `${(-u * u * 70 + u * 20 + Math.cos(a) * r).toFixed(1)},${(-u * 92 + Math.sin(a) * r * 0.8).toFixed(1)} `; } wax(g, q.trim(), 8.5, C.ink, 200 + b, { dry: 0.6 }); }
  function buildRoom() {
    R = { sun: F.sprite(paintSun, [-72, -70, 72, 70]), rays: F.sprite(paintRays, [-118, -118, 118, 118]), shades: F.sprite(paintGlasses, [-64, -28, 64, 28]), shell: F.sprite(paintShell, [-104, -98, 104, 98]), slug: F.sprite(paintSlug, [-166, -48, 124, 106]), smoke: F.sprite(paintSmoke, [-100, -136, 62, 46]), look: F.gaze(300), eye: spring(90, 12) };
    L.room = Stage.layer(paintRoom, 0);      // wax has edge enough
  }
  function classroom(g, t, s) {
    const v = Stage.view, W = wide(v), e = clamp(s.enraged || 0), calm = s.calm ? 0 : 1; lay(g, L.room);
    // the smoke goes round by itself
    at(g, lerp(176, 250, W) + 34 * lerp(0.86, 1.1, W), lerp(-236, -206, W) - 128 * lerp(0.86, 1.1, W), Math.sin(t * 0.7) * 0.05 * calm, lerp(0.7, 1.5, W), () => R.smoke.draw(g));
    // the sun. It has seen a lot of these. At half health it takes a look over its glasses
    const sx = lerp(-186, -232, W), sy = Math.max(v.t + 62, -322), low = R.eye(t, (e > 0.4 ? 1 : 0) + (s.mood === 'hurt' || s.mood === 'crossed' || s.mood === 'dread' ? 0.8 : 0)), bed = (at0) => (s.mood === 'dying' ? clamp((s.moodT - at0) * 5) : 0);        // when he sleeps, everybody in his picture goes to sleep, one after the other
    at(g, sx, sy, (Stage.calm ? 0 : Math.floor(t * 3) * 0.045), 1, () => R.rays.draw(g)); at(g, sx, sy, 0, 1, () => {
      R.sun.draw(g); const lk = R.look(s, t, sx, sy), k = clamp(low) * (1 - bed(1.8)); if (bed(1.8) > 0.8) for (const d of [-1, 1]) line(g, [[d * 22 - 11, -13, 1.6], [d * 22, -7, 4], [d * 22 + 11, -13, 1.6]], C.ink); if (k > 0.1) for (const d of [-1, 1]) { dot(g, d * 22, -10, 12.5, 13.5 * k, C.ink); dot(g, d * 22, -10, 9.6, 10.6 * k, C.pale); dot(g, d * 22 + lk.x * 4, -8 + lk.y * 4, 4.6, 5 * k, C.ink); }
      wax(g, `-20,${26 - k * 2} 0,${36 - k * 10} 20,${25 - k * 2}`, 5, C.ink, 152 + BT.Ink.boil); at(g, 0, -4 + 20 * low, 0.04 * Math.sin(t * 0.9), 1, () => R.shades.draw(g));
    });
    // the snail is on its way across. It gets there when he has had enough
    const q = 1 - clamp(s.hp === undefined ? 1 : s.hp), x = lerp(-112, -246, W) - lerp(16, 26, W) * q, y = lerp(-136, -144, W), st = Math.sin(t * 1.6) * 2.4 * calm, k = lerp(1, 1.12, W);
    at(g, x, y, 0, k, () => {
      at(g, st, 0, 0, 1, () => { R.shell.draw(g); R.slug.draw(g); }); const lk = R.look(s, t, x - 120, y - 80), ink = BT.Ink.boil, shut = Math.max(F.blink(t, 6.3, 3), bed(2.3)); for (const [d, bx, ex, ey] of [[0, -72, -62, -100], [1, -94, -110, -92]]) { const px = ex + st * (d ? 1 : -1) + lk.x * 5, py = ey + lk.y * 4; wax(g, `${bx},-6 ${(bx + px) / 2 + 3},${(py - 6) / 2} ${px},${py + 10}`, 7, C.ink, 210 + d + ink); dot(g, px, py, 17, 17.5, C.ink); if (shut > 0.4) { dot(g, px, py, 13, 13.5, C.accent); line(g, [[px - 11, py, 2], [px, py + 4, 4], [px + 11, py, 2]], C.ink); } else { dot(g, px, py, 13, 13.5, C.pale); dot(g, px + lk.x * 6, py + lk.y * 6, 6, 6.4, C.ink); } }
    });
    shadow(g, again(t, s));
  }

  /* ================================================================ TIMMY
     Head space: 0,0 is between his eyes; HEAD is where it hangs. The rest is in scene space. A pose is plain numbers:
       head x y turn squash, yaw pitch where the face points     eyes open iris, happy 1 laughs them shut, wince, cross, sleep 1, lead [x, y, weight], brow [[up, slant] x2]
       mouth w l r top open tongue lick (tongue out at the side)          wax 0 the crayon is in his mouth .. 1 in his hand, wag its angle, eat how much of it is gone
       crown [x, y, turn] on top of where it belongs, slip 0..1 over his eye     lh rh [x, y, turn, flip] wrists, lb rb how far the elbow stands off, lf rf fingers
       page 1 the left hand is on the page        front 1 the right arm is before the face        foot [x, y, turn] toes 0 curled .. 1 spread        fly 0..1 the towel        over 1 his head is on the page */
  const HEAD = [-4, -152], HS = 0.91;
  const OPEN = { curl: [0, 0, 0, 0], spread: 1, thumb: 1 }, REST = { curl: [0.12, 0.05, 0.08, 0.16], spread: 0.35, thumb: 0.55 }, FIST = { curl: [1, 1, 1, 1], spread: 0, thumb: -0.6 }, POINT = { curl: [0, 1, 1, 1], spread: 0, thumb: -0.4 }, CLAW = { curl: [0.45, 0.42, 0.42, 0.45], spread: 1, thumb: 0.9 };
  const GRIN = { w: 40, l: -5, r: -8, top: 8, open: 21, tongue: 0.5, lick: 0 };
  const CHOMP = [0, 0.17, 0.34], TEEHEE = [0.62, 0.735, 0.85, 0.965], chomp = (mt) => { let k = 0; for (const a of CHOMP) { const u = mt - a; if (u >= -0.05 && u < 0.12) k = Math.max(k, u < 0.02 ? smooth(-0.05, 0.015, u) : 1 - smooth(0.05, 0.12, u)); } return k; }, eaten = (mt) => CHOMP.reduce((n, a) => n + (mt > a + 0.01 ? 1 / 3 : 0), 0), giggle = (mt) => { let k = 0; for (const a of TEEHEE) { const u = (mt - a) / 0.11; if (u > 0 && u < 1) k = Math.sin(u * Math.PI); } return k; };
  const POSES = {
    idle: { x: 0, y: 0, turn: -0.05, sq: 0, yaw: 0, pitch: 0, open: 1, iris: 1, happy: 0, wince: 0, cross: 0, sleep: 0, lead: [0, 0, 0], brow: [[0, 0], [3, 0]], mouth: GRIN, wax: 0, wag: 0, eat: 0, crown: [0, 0, 0], slip: 0, lh: [-170, -40, -0.5, -1], page: 1, rh: [138, -42, 0.3, 1], lb: 26, rb: -26, lf: REST, rf: REST, front: 0, foot: [194, -10, 0.1], toes: 0.4, fly: 0, over: 0, sweat: 0 },
    smug: (mt, t) => { const b = Math.abs(Math.sin(t * 6.5)) * Math.exp(-mt * 0.5); return { y: -7 * b - 4, turn: 0.1 + 0.03 * Math.sin(t * 6.5), pitch: -0.5, happy: 1, brow: [[9, 0], [9, 0]], mouth: { ...GRIN, w: 48, l: -13, r: -15, top: 10, open: 30 }, wag: -0.5, rh: [176, -206 - 8 * b, 0.1, 1], rb: -28, rf: POINT, toes: 1, foot: [192, -8, 0.02] }; },
    think: (mt, t) => ({ x: -10, turn: -0.17, yaw: 0.3, pitch: -0.4, lead: [0.55, -0.95, 1], open: 1.02, brow: [[14, -0.4], [1, 0.3]], mouth: { ...GRIN, w: 22, l: 3, r: -2, top: 8, open: 9, tongue: 0, lick: 1 }, wax: 1, rh: [150, -140 + 2 * Math.sin(t * 3), -0.52 + 0.05 * Math.sin(t * 5), 1], rb: -28, rf: FIST, front: 1, toes: 0.2 + 0.5 * Math.max(0, Math.sin(t * 2.6)) }),
    rattled: (mt, t) => { const j = Math.exp(-mt * 5); return { y: -10 - 12 * j, turn: 0.06, sq: -0.05 * j, open: 1.2, iris: 0.62, lead: [0.1, 0.9, 1], brow: [[20, -0.5], [20, -0.5]], mouth: { ...GRIN, w: 19, l: 8, r: 8, top: 1, open: 32, tongue: 0.7 }, wag: 0.75 + 0.06 * Math.sin(t * 20) * j, crown: [0, -26 * j, -0.1], rh: [186, -150 - 14 * j, 0.25, 1], rb: -24, rf: OPEN, toes: 1, foot: [192, -4, 0.2] }; },
    dread: (mt, t) => ({ y: 104, turn: 0.04 + 0.012 * Math.sin(t * 27), open: 1.24, iris: 0.8, lead: [0, 0.75, 1], brow: [[19, -0.7], [19, -0.7]], mouth: { ...GRIN, w: 26, l: 10, r: 10, top: 4, open: 14, tongue: 0 }, crown: [0, 4, 0.02], rh: [134, -172 + 1.5 * Math.sin(t * 27), -0.66, 1], rb: -40, rf: CLAW, front: 1, foot: [190, 26, 0.18], toes: 0, sweat: 1 }),
    hurt: (mt, t) => { const j = Math.exp(-mt * 9), g = smooth(0.14, 0.26, mt), h = Math.abs(Math.sin(mt * 15)) * (1 - smooth(0.5, 1, mt)); return { x: 20 * j, y: -8 * g * h - 4, turn: 0.2 * j + 0.08 * g, sq: 0.1 * j, open: 1.25, iris: 0.6, happy: g > 0.5 ? 1 : 0, lead: [0, 0, 1], brow: [[18, -0.2], [18, -0.2]], mouth: { ...GRIN, w: lerp(24, 50, g), l: lerp(6, -16, g), r: lerp(6, -16, g), top: lerp(0, 8, g), open: lerp(34, 46, g), tongue: 1 }, wag: 0.5, crown: [0, -30 * smooth(0, 0.08, mt) * (1 - smooth(0.12, 0.34, mt)), 0.16 * j], rh: [184, -178 - 12 * h, 0.2 + 0.16 * Math.sin(mt * 15), 1], rb: -28, rf: OPEN, toes: 1, foot: [192, -10, 0.12 + 0.12 * Math.sin(mt * 19)], fly: 0.5 * j }; },
    windup: (mt, t) => { const k = smooth(0, 0.5, mt); return { y: -8 - 6 * k, turn: -0.1 * k, yaw: 0.35, pitch: -0.25, open: 1.15, iris: 1.16, lead: [0.9, -0.55, 1], brow: [[8, 0.5], [12, 0.5]], mouth: { ...GRIN, w: 36, l: -2, r: -2, top: 0, open: 50 + 3 * Math.sin(t * 9), tongue: 1 }, wax: 1, rh: [174, -186 - 10 * k + 1.6 * Math.sin(t * 34) * k, -0.1, 1], rb: -32, rf: FIST, toes: 0.9, fly: 0.3 * k }; },
    attack: (mt, t) => { const c = chomp(mt), e = eaten(mt), h = giggle(mt), g = smooth(0.5, 0.6, mt); return { x: lerp(16 + 8 * c, 0, g), y: lerp(8 * c - 2, -9 * h, g), turn: lerp(0.06 + 0.07 * c, -0.05 + 0.05 * h, g), sq: 0.07 * c + 0.05 * h, yaw: 0.35 * (1 - g), open: 1.1, iris: 1.1, happy: g > 0.5 || c > 0.6 ? 1 : 0, lead: [0.8, 0.4, 1 - g], brow: [[10, 0], [10, 0]], mouth: { ...GRIN, w: lerp(34, 34 + 8 * h, g), l: lerp(0, -14, g), r: lerp(0, -14, g), top: lerp(0, 8, g), open: lerp(lerp(44, 7, c), 12 + 22 * h, g), tongue: 0.6 * g }, wax: 1, eat: e, rh: g > 0 ? [lerp(98, 158, g), lerp(-70, -84, g), lerp(-0.2, 0.2, g), 1] : [140 - 14 * e * 3 - 6 * c, -70 + 5 * c, -0.2, 1], rb: -28, rf: FIST, front: 1, toes: 1 - c, foot: [192, -4 - 6 * h, 0.1 + 0.1 * h] }; },
    roar: (mt, t) => { const j = smooth(0, 0.2, mt), w = Math.sin(t * 31) * 1.6; return { x: w, y: -14 * j, turn: -0.03 + 0.012 * w, sq: -0.05, pitch: -0.4, wince: 1, brow: [[2, 0.9], [2, 0.9]], mouth: { ...GRIN, w: 50, l: -2, r: -2, top: -4, open: 64 + w * 2, tongue: 1 }, wax: 1, rh: [186, -214 + w, 0.12, 1], rb: -34, rf: FIST, lh: [-190, -206 - w, -0.12, -1], lb: -34, lf: FIST, page: 0, toes: 1, foot: [194, -12, 0.2], fly: 1, crown: [0, -8, 0] }; },
    crossed: (mt, t) => { const j = Math.exp(-mt * 10), k = smooth(0.42, 0.62, mt), w = Math.sin(t * 24) * 0.8 * k; return { x: 24 * j + w, y: 13 * j - 8 * k, turn: 0.14 * j, sq: 0.06 * j, open: 1.2, iris: lerp(0.72, 0.9, k), cross: 1, brow: [[lerp(17, 9, k), lerp(-0.2, 0.7, k)], [lerp(17, 9, k), lerp(-0.2, 0.7, k)]], mouth: k < 0.5 ? { ...GRIN, w: 15, l: 8, r: 8, top: 6, open: 12, tongue: 0 } : { ...GRIN, w: 50, l: -15, r: -15, top: 6, open: 44, tongue: 1 }, wag: 0.6 * (1 - k), rh: [lerp(138, 182, k), lerp(-42, -176, k) + w * 3, lerp(0.3, 0.05, k), 1], rb: -30, rf: k > 0.3 ? CLAW : REST, lh: k > 0 ? [lerp(-150, -184, k), lerp(-30, -176, k) - w * 3, lerp(-0.5, -0.05, k), -1] : [-150, -30, -0.5, -1], lb: lerp(26, -32, k), lf: k > 0.3 ? CLAW : REST, page: k > 0.02 ? 0 : 1, toes: k, crown: [0, -14 * j, 0.1 * j] }; },
    dying: (mt, t) => { const y1 = smooth(0.05, 0.3, mt) * (1 - smooth(0.62, 0.86, mt)), f = smooth(0.8, 1.35, mt), d = track(mt, [[0.8, 0], [1.28, 1.05], [1.4, 0.98], [1.6, 1]]), br = Math.sin(t * 1.9) * f; return { x: 96 * d, y: -10 * y1 + 58 * d + br * 1.5, turn: lerp(-0.05, -1.2, d), sq: 0.05 * d + 0.01 * br, open: lerp(0.55, 0.2, f), sleep: mt > 0.16 ? 1 : 0, sweat: 0, pitch: -0.4 * y1, brow: [[8 + 8 * y1, -0.4], [8 + 8 * y1, -0.4]], mouth: { ...GRIN, w: lerp(28, 13, f), l: lerp(4, 0, f), r: lerp(4, 0, f), top: lerp(-2, 5, f), open: lerp(14 + 44 * y1, 9 + 3 * br, f), tongue: 0.7 }, wax: 1, rh: [lerp(138, 138, f), lerp(-42, 34, f), lerp(0.3, -1.0, f), 1], rb: lerp(-26, -40, f), rf: REST, crown: [0, 0, 0.1 * f], foot: [lerp(192, 184, f), lerp(-4, 14, f), lerp(0.1, 0.28, f)], toes: 0.2, over: mt > 0.7 ? 1 : 0 }; },
  };
  const SPEED = { hurt: 0.05, rattled: 0.12, dread: 0.26, windup: 0.42, attack: 0.05, roar: 0.2, crossed: 0.05, dying: 0.4, smug: 0.36, think: 0.42 };
  /* nothing starts and stops together: eyes, then head, then body and hands. [seconds late, share of the mood's speed] */
  const WHEN = { lead: [0, 0.4], iris: [0, 0.4], open: [0, 0.4], happy: [0, 0.32], sleep: [0, 0.1], wince: [0, 0.32], cross: [0, 0.4], brow: [0.02, 0.6], mouth: [0.03, 0.7], rh: [0.04, 1.15], rb: [0.02, 1.1], rf: [0.05, 0.9], lh: [0.03, 1.1], foot: [0.09, 1.2], toes: [0.05, 0.6], fly: [0.06, 1.3], wax: [0.02, 0.8], page: [0, 0.8], over: [0, 0.01], front: [0, 0.01], crown: [0.05, 1.1] };
  function actor() {
    let now = null, from = null, mood = null, was = 0, d = 0; const lean = (u) => (u <= 0 ? 0 : u < 0.2 ? -0.08 * Math.sin(u / 0.2 * Math.PI) : outBack((u - 0.2) / 0.8));
    return (s, t, extra) => {
      const m = POSES[s.mood] ? s.mood : 'idle', base = mix(POSES.idle, extra, 1), to = m === 'idle' ? base : mix(base, POSES[m](s.moodT, t, s), 1);
      if (m !== mood || s.moodT < was) { from = now; d = SPEED[m] || 0.36; } mood = m; was = s.moodT; const slow = d >= 0.2; if (!from || s.moodT > d * 1.4 + 0.12) return (now = to);
      now = {}; for (const k in to) { const [late, share] = WHEN[k] || [0.03, 1], u = (s.moodT - late * (slow ? 1 : 0.3)) / (d * share), hard = /^(sleep|over|front)$/.test(k); now[k] = u >= 1 ? to[k] : hard ? (u > 0 || to[k] > from[k] ? to[k] : from[k]) : mix(from[k], to[k], k === 'wax' && slow ? smooth(0, 1, u) : slow ? lean(u) : clamp(u)); } return now;
    };
  }

  const FACE = '-104,-44! 0,-62 104,-44! 114,14 119,54 97,91 48,107 0,110 -48,107 -97,91 -119,54 -114,14';
  function buildKid() {
    seed(271000); K = { pose: actor(), look: F.gaze(280), tilt: spring(130, 9), hop: spring(210, 12), cape: spring(60, 8), lick: spring(150, 8), jig: spring(240, 13), color: 0, was: '', now: null };
    K.face = form(FACE, { w: [3.2, 8], shade: 1.0, rough: 0.5 });
    K.back = blot('-122,24! -134,-40 -126,-112 -84,-160 -10,-176 70,-164 122,-116 134,-42 124,26! 100,30! -100,30!', { rough: 1 });
    K.ear = form('-6,-22 -24,-24 -31,-2 -22,20 -4,22', { w: [3, 6.5], rough: 0.5 });
    K.fringe = blot('-114,8! -128,-50 -112,-110 -60,-140 10,-146 74,-134 118,-96 128,-42 115,10! 104,-22! 94,-46! 84,-20! 66,-42! 58,-16! 36,-46! 26,-20! 8,-50! -6,-78! -28,-76! -34,-26! -52,-46! -62,-14! -80,-40! -92,-12! -102,-34!', { rough: 0.7 });      // he cut it himself. One bit went wrong
    K.shine = merge(brush('-96,-74,1 -84,-102,8 -58,-122,1', { rough: 0.6 }), brush('-78,-66,1 -70,-84,5 -56,-96,1', { rough: 0.6 }));
    K.tuft = blot('-16,20! -14,-12 -30,-26! -6,-22 0,-40! 12,-20 30,-28! 20,-4 18,20!', { rough: 0.6 });
    K.neckdark = merge(blot('126,16! 113,48 94,78 58,97 10,107! 20,130! 130,130!', { rough: 0.8 }));
    K.crown = form('-92,8! -108,-66! -62,-36! -44,-92! 0,-42! 42,-94! 62,-38! 108,-70! 92,6! 46,16 0,19 -46,16', { w: [3.4, 8], rough: 0.8 });
    K.crownart = F.sprite((g) => { K.crown.draw(g, C.accent, C.ink); K.crown.within(g, () => { blot('92,-46! 116,-78! 100,24! 66,26! 82,4', { rough: 0.8 }).fill(g, C.ink); blot('24,-50! 42,-94! 52,-60! 40,-64', { rough: 0.6 }).fill(g, C.ink); }); for (const [x, y] of [[-46, -56], [42, -58]]) { wax(g, ring(x, y, 7, 7), 7, C.hot, 230 + x, { closed: 1, grain: C.accent }); } scrawl(g, 'KI~NG', -52, -7, 1.9, 7.6, C.deep, 240 + BT.Ink.boil);  }, [-124, -110, 124, 32]);
    K.shirt = form('-92,30! -112,-40 -76,-74! 0,-60 76,-74! 112,-40 92,30!', { w: [3, 7], rough: 0.6 });
    K.sole = form('-40,34! -47,-14 -50,-62 -36,-88! -16,-80! 10,-96 38,-84 46,-54 40,-10 38,34!', { w: [3.4, 8], shade: 0.9, rough: 0.7 });
    K.sock = [blot('-60,-44! 0,-52 60,-40! 60,-22! 0,-34 -60,-26!', { rough: 0.7 }), blot('-60,-6! 0,-14 60,-2! 60,18! 0,6 -60,14!', { rough: 0.7 })]; K.sockdark = blot('60,-100! 36,-84 34,-40 24,0 22,40! 70,40!', { rough: 1 });
    const SHADE = '-122,24! -134,-40 -126,-112 -92,-150! -108,-192! -62,-154! -44,-206! 0,-158! 42,-208! 62,-154! 108,-186! 96,-142 122,-116 134,-42 130,40 96,98 40,116 -60,112 -112,80!'; K.shade = F.sprite((g) => { fill(g, SHADE, C.ink, 280, { a: -1.05, w: 25, gap: 0.66, dry: 0.4, over: 6, thread: 3.6 }); }, [-150, -224, 150, 134], { still: 1 });      // on the wall he is a real king, and he has gone over it with the black one
    K.sprites = [K.crownart, K.shade, ...Object.values(R).filter((q) => q && q.bake)];
  }

  /* one chubby hand. The wrist is 0,0, the fingers point up, the thumb is on the left. prop is drawn inside the fist */
  const KN = [[-19, -47], [-6.5, -52], [7, -51], [19, -44]], LEN = [23, 26, 24, 18];
  function mitt(g, x, y, rot, p, o = {}) {
    const fx = o.flip === undefined ? 1 : Math.abs(o.flip) < 0.4 ? 0.4 * (o.flip < 0 ? -1 : 1) : o.flip; g.save(); g.translate(x, y); g.rotate(rot); g.scale((o.s || 1) * fx, o.s || 1);
    const c = { w: [2.2, 4.6], ink: C.ink, blunt: 1.05 }, paw = (e) => { g.beginPath(); g.ellipse(0, -29, 28 + e, 27 + e, 0, 0, TAU); g.ellipse(0, -8, 20 + e, 14 + e, 0, 0, TAU); };
    const finger = (i) => { const u = clamp(p.curl[i], -0.1, 1), a = (i - 1.5) * 0.23 * p.spread + (i - 1.5) * 0.05, l = LEN[i] * (1 - 0.72 * u), w = 17.5 + 2.6 * u, bx = KN[i][0], by = KN[i][1] + 9 * u, ex = bx + Math.sin(a) * l, ey = by - Math.cos(a) * l + 20 * smooth(0.6, 1, u); return [[bx - Math.sin(a) * 9, by + 9, w], [(bx + ex) / 2, (by + ey) / 2 - 3 * u, w * 1.04], [ex, ey, w * 0.92]]; };
    const T = p.thumb, thumb = () => { const a = -0.35 - T * 0.75; tube(g, [[-14, -16, 21], [-22 + Math.sin(a) * 10, -26 - Math.cos(a) * 10, 19], [-21 + Math.sin(a) * 27, -26 - Math.cos(a) * 25 + (T < 0 ? 6 : 0), 15.5]], SKIN, c); dot(g, -11, -14, 9.5, 9, SKIN); };
    g.fillStyle = C.ink; paw(3.4); g.fill('nonzero'); g.fillStyle = SKIN; paw(0); g.fill('nonzero');
    const folded = p.curl[1] > 0.5; if (!folded) { for (let i = 3; i >= 0; i--) { tube(g, finger(i), SKIN, c); dot(g, KN[i][0] * 0.95, KN[i][1] + 10, 9, 10, SKIN); } }
    if (o.back && !folded) for (let i = 0; i < 4; i++) line(g, [[KN[i][0] - 4, KN[i][1] + 8, 0.6], [KN[i][0], KN[i][1] + 10, 2.4], [KN[i][0] + 4, KN[i][1] + 8, 0.6]], C.ink); else if (!folded) { line(g, [[-15, -14, 0.6], [-6, -20, 2.4], [-3, -32, 0.6]], C.ink); }
    if (o.prop) o.prop(g); if (folded) { for (let i = 3; i >= 0; i--) { const q = finger(i), u = p.curl[i]; if (u < 0.6) { tube(g, q, SKIN, c); dot(g, KN[i][0], KN[i][1] + 10, 8.5, 9, SKIN); } else { const [x1, y1, w1] = q[2], cy = (y1 + q[0][1]) / 2 - 3, ry = 14.5; dot(g, x1 + 0.9, cy + 1, w1 * 0.55 + 3, ry + 3.4, C.ink); dot(g, x1, cy, w1 * 0.55, ry, SKIN); } } }
    thumb();
    // the paste. It is everywhere, but mostly here
    if (o.paste && !folded && !o.back) { const u = finger(1)[2], b = finger(3)[2], web = (e) => { dot(g, u[0], u[1], 7 + e, 9 + e, e ? C.ink : C.pale, 0.2); dot(g, b[0], b[1], 7 + e, 8 + e, e ? C.ink : C.pale, 0.4); line(g, [[u[0], u[1], 13 + e * 2], [(u[0] + b[0]) / 2, (u[1] + b[1]) / 2 + 12, 4.4 + e * 2], [b[0], b[1], 12 + e * 2]], e ? C.ink : C.pale); }; web(2.6); web(0); }
    if (o.paste) { const y0 = folded ? -12 : -26; g.save(); g.translate(8, y0); const blob = (e) => { g.beginPath(); g.ellipse(0, 0, 13 + e, 8 + e, 0.3, 0, TAU); g.ellipse(-7, 6, 6 + e, 6 + e, 0, 0, TAU); }; g.fillStyle = C.ink; blob(2.6); g.fill('nonzero'); g.fillStyle = C.pale; blob(0); g.fill('nonzero'); g.lineCap = 'round'; for (const [w, q] of [[9, C.ink], [4.6, C.accent]]) { g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.arc(1, 2, 5.6, Math.PI * 1.05, TAU * 0.98); g.stroke(); } g.restore(); }      // and a noodle that was part of a necklace
    g.restore();
  }
  /* shoulder, elbow, wrist as one soft curve of points. off: how far the elbow stands away from the straight line */
  function limb(sx, sy, wx, wy, off, rot) {
    const dx = wx - sx, dy = wy - sy, l = Math.hypot(dx, dy) || 1, ex = (sx + wx) / 2 - dy / l * off, ey = (sy + wy) / 2 + dx / l * off, q = sample([{ x: sx, y: sy, w: 50 }, { x: ex, y: ey, w: 45 }, { x: wx - Math.sin(rot) * 8, y: wy + Math.cos(rot) * 8, w: 35 }], false, 9); return q.map((p) => [p[0], p[1], p[2]]);
  }
  const arm = (g, P) => tube(g, P, SKIN, { w: [2.6, 6], ink: C.ink, shade: 1.0, step: 9 });
  function sleeve(g, P) { const n = Math.max(3, Math.round(P.length * 0.36)), q = P.slice(0, n).map(([x, y, w], i) => [x, y, w + 9 + i * 2]); tube(g, q, C.hot, { w: [2.8, 6.5], ink: C.ink, shade: 1.0, blunt: 0.16, round: 1 }); }

  /* the crayon: x y is the end that is in his mouth, a where it points, left how much there still is of it */
  function crayon(g, x, y, a, left, color) {
    const l = 14 + 62 * left; at(g, x, y, a, 1, () => {
      g.fillStyle = C.ink; g.beginPath(); g.moveTo(-10, -11.5); g.lineTo(l, -12); g.lineTo(l + 15, -5.5); g.lineTo(l + 15, 5.5); g.lineTo(l, 13); g.lineTo(-10, 13); g.fill(); g.fillStyle = color; g.beginPath(); g.moveTo(-8, -8); g.lineTo(l - 1, -8); g.lineTo(l + 11.5, -3); g.lineTo(l + 11.5, 3); g.lineTo(l - 1, 8); g.lineTo(-8, 8); g.fill();
      if (left > 0.3) { g.fillStyle = C.pale; g.fillRect(l - 40, -8, 30, 16); g.fillStyle = C.ink; g.fillRect(l - 43, -9, 3.4, 18); g.fillRect(l - 11, -9, 3.4, 18); line(g, [[l - 35, 1, 2], [l - 30, -3, 2.6], [l - 25, 2, 2.6], [l - 20, -3, 2.6], [l - 15, 1, 2]], C.ink); }
      line(g, [[-6, -4.5, 1], [l * 0.3, -5, 2.2], [l * 0.4, -5, 0.6]], C.pale);
    });
  }

  /* they are round or they are shut. Nothing in between: a drawn child has no half-open eyes */
  function eyes(g, p, lk, blink) {
    for (const d of [-1, 1]) {
      const x = d * 49, y = 8;
      if (p.wince > 0.35) { line(g, [[x - d * 24, y - 16, 2], [x - d * -2, y - 6, 8], [x - d * -18 - d * 38, y + 2, 9, 1]].map((q) => q), C.ink); line(g, [[x + d * 24, y - 15, 2], [x + d * 2, y - 5, 8.5], [x - d * 18, y + 1, 9.5, 1], [x + d * 2, y + 8, 7.5], [x + d * 24, y + 17, 2]], C.ink); continue; }
      if (p.happy > 0.35) { line(g, [[x - 27, y + 11, 2.5], [x - 15, y - 8, 9], [x, y - 14, 10.5], [x + 15, y - 8, 9], [x + 27, y + 11, 2.5]], C.ink); continue; }
      const o = p.sleep > 0.5 ? 0 : clamp(p.open * (1 - blink) * (1 - 1.7 * Math.max(p.happy, p.wince)), 0, 1.3);
      if (o < 0.55) { line(g, [[x - 27, y + 2, 2.5], [x - 12, y + 13, 8], [x + 8, y + 13, 8], [x + 27, y + 1, 2.5]], C.ink); for (const q of [-1, 0, 1]) line(g, [[x + q * 13, y + 13 - Math.abs(q) * 3, 3.4], [x + q * 17, y + 23 - Math.abs(q) * 4, 1]], C.ink); continue; }
      const rx = 26.5, ry = 30 * o; dot(g, x, y - 1.6, rx + 4, ry + 5.2, C.ink); dot(g, x, y, rx, ry, C.pale);
      const ir = 17.5 * p.iris, X = x + lerp(lk.x * 9, -d * 15, p.cross), Y = y + lerp(lk.y * 10 * Math.min(1, o), 7, p.cross); g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.clip(); dot(g, X, Y, ir, ir * 1.08, C.ink); if (ir > 11) { g.strokeStyle = C.deep; g.lineCap = 'round'; g.lineWidth = 3.6; g.beginPath(); g.arc(X, Y, ir - 5, 0.35, 1.9); g.stroke(); } dot(g, X - ir * 0.32, Y - ir * 0.36, ir * 0.3, ir * 0.34, C.pale); dot(g, X + ir * 0.4, Y + ir * 0.1, ir * 0.12, ir * 0.12, C.pale); g.restore();
      for (const q of [0, 1]) line(g, [[x + d * (rx - 3 - q * 7), y - ry * (0.62 + q * 0.2), 4], [x + d * (rx + 7 - q * 5), y - ry * (0.86 + q * 0.26) - 2, 1]], C.ink);
    }
    for (const d of [-1, 1]) { const [up, an] = p.brow[d < 0 ? 0 : 1], y = -35 - up, z = an * 11; line(g, [[d * 24, y + 5 + z, 5], [d * 42, y - 2 + z * 0.2, 10], [d * 66, y + 6 - z * 0.7, 4]], C.ink); }
  }
  /* his mouth. Baby teeth, and in front one that is no longer there. He will show you where it was */
  function mouth(g, m, smear, color) {
    const W = m.w, op = Math.max(0, m.open), low = m.top + op, T = (k) => { const v = 1 - k; return [lerp(-W, W, k), v * v * m.l + 2 * v * k * (2 * m.top - (m.l + m.r) / 2) + k * k * m.r]; };
    if (smear) { const q = [[-W - 4, m.l + 5, 13, 9], [-W * 0.45, low + 5, 14, 8], [W * 0.2, low + 7, 17, 8], [W * 0.86, m.r + op * 0.5 + 8, 13, 10]]; for (const [x, y, a, b] of q) dot(g, x, Math.min(y, 33), a, b, color, 0.2); }
    const path = () => { g.beginPath(); g.moveTo(-W, m.l); g.quadraticCurveTo(0, 2 * m.top - (m.l + m.r) / 2, W, m.r); g.bezierCurveTo(W * 0.98, low * 1.3 - m.r * 0.3, -W * 0.98, low * 1.3 - m.l * 0.3, -W, m.l); g.closePath(); };
    path(); g.lineJoin = 'round'; g.lineWidth = 7.5; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill();
    if (op > 4) {
      g.save(); path(); g.clip(); if (m.tongue > 0.02) { dot(g, -W * 0.08, low + 8 - op * 0.3 * m.tongue, W * 0.6, op * 0.42 + 3, C.hot); line(g, [[-W * 0.1, low - op * 0.42 * m.tongue, 0.6], [-W * 0.08, low - op * 0.1, 2.6], [-W * 0.08, low + 5, 1]], C.ink); }
      const h = Math.min(14, 5 + op * 0.34), n = W / 40; g.fillStyle = C.pale; for (const [a, b, q] of [[0.1, 0.27, 0.86], [0.29, 0.47, 1], [0.68, 0.86, 0.9]]) { const [x0, y0] = T(a), [x1, y1] = T(b), hh = h * q; g.beginPath(); g.moveTo(x0, y0 - 6); g.lineTo(x1, y1 - 6); g.lineTo(x1 - 0.5, y1 + hh * 0.7); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + hh * 1.35, x0 + 0.5, y0 + hh * 0.7); g.fill(); }
      if (op > 26) { g.beginPath(); for (const x of [-9, 3]) { g.moveTo(x * n, low + 6); g.lineTo(x * n + 1, low - 5); g.quadraticCurveTo(x * n + 5 * n, low - 8, x * n + 9.6 * n, low - 5); g.lineTo(x * n + 10.6 * n, low + 6); } g.fill(); } g.restore();
    }
    if (m.lick > 0.05) { const x = -W * 0.7, y = m.l + op * 0.5; tube(g, [[x + 6, y, 13], [x - 3, y + 5, 15 * m.lick + 1], [x - 7, y + 14 * m.lick, 13 * m.lick + 1]], C.hot, { ink: C.ink, w: [2.4, 4] }); }
  }

  /* everything about this instant, worked out once and used by both halves of him */
  function moment(t, s) {
    const e = clamp(s.enraged || 0), calm = s.calm || Stage.calm, load = clamp(s.load || 0), restful = /^(idle|smug|think)$/.test(s.mood), idle = s.mood === 'idle', jig = calm ? 0 : 1;
    /* what he does when nothing happens: the crayon wanders from one corner of his mouth to the other, he finds his own toe, he looks at the paste on his hand */
    const x = {}, toe = F.beat(t, 13.7, 2.9, 0.3, 0.3, 4.1), glue = F.beat(t, 17.9, 3.4, 0.35, 0.3, 11.2), chew = Math.sin(t * 5.2) * (F.beat(t, 7.3, 2.2, 0.2, 0.2) || 0);
    x.wag = 0.1 * Math.sin(t * 1.7) + 0.16 * chew; x.toes = 0.3 + 0.4 * Math.max(0, Math.sin(t * 2.2)) * (0.4 + 0.6 * toe) + 0.4 * toe * Math.abs(Math.sin(t * 7)); x.turn = -0.05 + 0.035 * Math.sin(t * 0.83) + 0.12 * toe; x.x = 5 * Math.sin(t * 0.83 + 0.6); x.y = 2.2 * Math.sin(t * 1.9);
    if (toe > 0) { x.lead = [0.95, 0.75, toe]; x.yaw = 0.5 * toe; x.brow = [[9 * toe, 0], [3 + 9 * toe, 0]]; x.rh = mix(POSES.idle.rh, [122, -34, -0.1, 1], toe); x.foot = mix(POSES.idle.foot, [180, -16, 0], toe); }        // and gets his hand out of the way, so that everybody can see it
    if (glue > 0 && e < 0.5) { x.rh = mix(POSES.idle.rh, [172, -138, 0.06 + 0.07 * Math.sin(t * 2.4), 1], glue); x.rb = -26; x.rf = mix(REST, { ...OPEN, spread: 0.8 + 0.4 * Math.sin(t * 4.8) }, glue); x.lead = [0.95, -0.05, glue]; x.yaw = 0.35 * glue; x.cross = 0; x.mouth = mix(GRIN, { w: 26, l: 2, r: 0, top: 6, open: 15, tongue: 0, lick: glue }, glue); }
    if (e > 0) {                                                       // he has to go. He knows how to ask
      const w = Math.sin(t * 9.4), k = smooth(0.25, 0.8, e); x.slip = smooth(0.1, 0.6, e); x.rh = mix(x.rh || POSES.idle.rh, [174 + 5 * w * jig, -196, 0.05 + 0.13 * w * jig, 1], k); x.rb = -28; x.rf = mix(REST, OPEN, k); x.x = (x.x || 0) + 6 * w * jig * k; x.turn = -0.05 + 0.035 * w * jig * k; x.foot = [190 + 3 * w * jig * k, -4 - 5 * Math.abs(w) * jig * k, 0.1 - 0.16 * k + 0.05 * w * jig]; x.toes = 0.4 * (1 - k); x.sweat = k; x.open = lerp(1, 1.12, k); x.brow = mix([[0, 0], [3, 0]], [[12, -0.75], [12, -0.75]], k); x.mouth = mix(GRIN, { w: 34, l: 6, r: 3, top: 11, open: 9, tongue: 0, lick: 0 }, k); x.wag = 0.25 * w * jig * k;
    }
    const p = K.pose(s, t, x), q = Object.assign({}, p);
    if (restful && load > 0) {                                         // it is wiggling. Can he poke it?
      const a = smooth(0.12, 0.3, load), b = smooth(0.4, 0.65, load), c = smooth(0.72, 1, load), w = Math.sin(t * 27) * jig; q.lead = mix(p.lead, [0.25, 1, 1], a); if (a > 0.5) q.happy = 0; q.open = lerp(p.open, 1.22, b); q.iris = lerp(p.iris, lerp(1.12, 0.9, c), b); q.brow = mix(p.brow, [[15, -0.3], [15, -0.3]], b); q.mouth = mix(p.mouth, { w: 30, l: 2, r: 2, top: 3, open: 26, tongue: 0.4, lick: 0 }, b); q.wag = lerp(p.wag, 0.55, b); q.sweat = Math.max(p.sweat, b);
      q.x = p.x + w * (0.7 * b + 0.8 * c); q.y = p.y - 6 * c; q.turn = lerp(p.turn, 0.13, c); q.pitch = lerp(p.pitch, 0.3, b * (1 - c)); q.rh = mix(p.rh, [146, -26, 2.5, 1], b * (1 - c)); q.rf = mix(p.rf, POINT, b); q.rb = lerp(p.rb, -34, b);
      if (c > 0) { q.rh = mix(q.rh, [126, -238 + p.y, -0.62, 1], c); q.rf = mix(q.rf, REST, c); q.rb = lerp(q.rb, -46, c); q.front = 1; } q.toes = lerp(p.toes, 0, b);
    }
    // a crayon does not jump from a fist into a mouth, or back: the hand brings it, and the hand fetches it
    const via = p.wax > 0 && p.wax < 1 && s.mood !== 'dying' && (SPEED[s.mood] || 0.36) >= 0.2 ? smooth(0, 0.8, 4 * p.wax * (1 - p.wax)) : 0; if (via > 0) { q.rh = mix(q.rh, [130 + q.x, -68 + q.y, -0.2, 1], via); q.rf = mix(q.rf, FIST, via); q.rb = lerp(q.rb, -28, via); if (via > 0.2) q.front = 1; }
    // the blow itself, on top of whatever he was doing
    const h = clamp(s.hurt || 0), j = h * h; q.x += Math.sin(t * 71) * 7 * j * jig; q.y += Math.sin(t * 53) * 5 * j * jig; q.turn += 0.06 * j; q.sq = (q.sq || 0) + 0.05 * j;
    if (s.talk) { const o = clamp(s.talk); q.mouth = { ...q.mouth, open: Math.max(q.mouth.open, 8 + 26 * o), w: q.mouth.w - 6 * o }; }
    q.lift = Math.max(s.lift || 0, 1 - q.page);
    const hx = HEAD[0] + q.x, hy = HEAD[1] + q.y, lk = K.look(s, t, hx, hy), w = clamp(q.lead[2]); lk.x = lerp(lk.x, q.lead[0], w); lk.y = lerp(lk.y, q.lead[1], w);
    if (K.was === 'attack' && s.mood !== 'attack') K.color ^= 1; K.was = s.mood;
    return (K.now = { p: q, t, s, hx, hy, lk: { x: clamp(lk.x, -1, 1), y: clamp(lk.y, -1, 1) }, tilt: K.tilt(t, q.turn), hop: K.hop(t, q.y), cape: K.cape(t, q.x * 0.5 + q.fly * 60), jig: K.jig(t, q.y), key: keyOf(t, s) });
  }
  const keyOf = (t, s) => [t, s.mood, s.moodT, s.enraged, s.load, s.hurt, s.talk, s.lift, s.hp].join();
  const again = (t, s) => (K.now && K.now.key === keyOf(t, s) ? K.now : moment(t, s));

  function headOf(g, M) {
    const { p, t, s, lk } = M, sag = clamp((M.p.y - M.jig) * 0.35, -7, 7), Y = clamp(p.yaw + lk.x * 0.22, -1, 1) * 11, P = clamp(p.pitch + lk.y * 0.2, -1, 1) * 9, color = K.color ? C.accent : C.deep;
    at(g, M.hx, M.hy + 100 * HS, p.turn, HS * (1 + (p.sq || 0)), () => {
      g.translate(0, -100); K.back.fill(g, C.ink); at(g, 20 - Y * 0.5, -160, clamp((p.turn - M.tilt) * 4 + 0.05 * Math.sin(t * 2.1), -0.8, 0.8), 1, () => K.tuft.fill(g, C.ink));
      for (const d of [-1, 1]) at(g, d * 112 - Y * 0.7, 22 - P * 0.4, 0, 1, () => { g.scale(-d * -1, 1); K.ear.draw(g, SKIN, C.ink); line(g, [[-8, -10, 0.8], [-19, -8, 3], [-18, 6, 1]], C.ink); });
      const cheeks = (x, y, out) => (y > 30 ? [x * (1 + sag * 0.004 * smooth(30, 70, y)), y + sag * smooth(30, 80, y)] : [x, y]);
      K.face.draw(g, SKIN, C.ink); K.face.within(g, () => {
        K.neckdark.fill(g, C.ink);
        for (const d of [-1, 1]) { dot(g, d * 84 + Y * 0.8, 54 + P + sag, 23, 16, C.hot, d * -0.1); line(g, [[d * 84 + Y * 0.8 - 11, 47 + P + sag, 1], [d * 84 + Y * 0.8 - 2, 44 + P + sag, 4.4], [d * 84 + Y * 0.8 + 7, 45 + P + sag, 1]], C.pale); }
      });
      const my = 58 + sag * 0.5 - Math.max(0, p.mouth.open - 32) * 0.3; at(g, Y, P, 0, 1, () => {
        at(g, 0, my, 0, 1, () => mouth(g, p.mouth, true, color)); eyes(g, p, lk, /^(idle|smug|think|dying)$/.test(s.mood) ? F.blink(t, 4.3, 1) : 0);
        line(g, [[-9, 38, 1.4], [-2, 43, 5.4], [8, 39, 4], [9, 33, 1]], C.ink); dot(g, 0, 33, 9.5, 7, C.hot); dot(g, -3, 30.5, 3, 2, C.pale);
        if (p.wax < 0.5 && (s.mood !== 'dying' || s.moodT < 0.08)) { const m = p.mouth, cx = m.w * 0.55, cy = my + lerp(m.top, m.r, 0.45) + Math.min(9, m.open * 0.4); crayon(g, cx, cy, 0.42 + p.wag, 1, color); line(g, [[cx - 4, cy - 12, 2], [cx + 4, cy - 14.5, 5], [cx + 13, cy - 10, 2]], C.ink); }
      });
      K.fringe.fill(g, C.ink); K.shine.fill(g, C.deep);
      const sl = p.slip, c = p.crown, hop = clamp((M.p.y - M.hop) * 0.5, -26, 26); at(g, 0 + c[0] + 20 * sl - Y * 0.3, -116 + c[1] - Math.abs(hop) + 98 * sl, c[2] + clamp((M.tilt - p.turn) * 0.8, -0.3, 0.3) + 0.05 + 0.3 * sl, 1.0 + 0.34 * sl, () => K.crownart.draw(g), 1 + 0.12 * sl);
      if (p.sweat > 0.02) { const u = (t * 0.7) % 1; F.drop(g, -98 - 4 * u, -4 + 40 * u * u, 8.5 * Math.min(1, u * 5) * p.sweat, Math.PI / 2, C.deep, C.ink); }
      if (s.mood === 'dying' && s.moodT > 1.5) { const u = 0.5 + 0.5 * Math.sin(t * 1.9 - 0.5), r = (7 + 27 * u) * smooth(1.5, 2, s.moodT), X = 7 + r * 0.35, Y = 38 + r; dot(g, X, Y, r + 2.6, r + 2.6, C.ink); dot(g, X, Y, r, r, C.deep);        // always blue: a yellow one is an eye
        if (r > 5) { g.save(); g.translate(X, Y); g.rotate(-p.turn); g.lineCap = 'round'; g.strokeStyle = C.pale; g.lineWidth = r * 0.17; for (const [a, b] of [[3.5, 4.5], [4.85, 5.05]]) { g.beginPath(); g.arc(0, 0, r * 0.66, a, b); g.stroke(); } g.lineWidth = r * 0.1; g.beginPath(); g.arc(0, 0, r * 0.7, 0.5, 1.3); g.stroke(); g.restore(); } }
    });
  }
  function footOf(g, M) {
    const [x, y, r] = M.p.foot, z = M.p.toes, t = M.t;
    at(g, x + 18, y - 17, r + 0.1, 0.96, () => {                       // as far over as the glass allows, or his arm is in front of the best part of it
      const a = -0.35 - 0.3 * z + 0.05 * Math.sin(t * 9) * z; tube(g, [[-20, -72, 30], [-22 + Math.sin(a) * 18, -90, 31], [-22 + Math.sin(a) * 34, -88 - 24 * (0.55 + 0.45 * z), 28]], SKIN, { ink: C.ink, w: [3, 6.5] }); const ex = -22 + Math.sin(a) * 36, ey = -90 - 25 * (0.55 + 0.45 * z); dot(g, ex - 1, ey - 3, 8.6, 7, C.ink, a); dot(g, ex - 1, ey - 3, 6, 4.6, C.pale, a);
      K.sole.draw(g, C.accent, C.ink); K.sole.within(g, () => { for (const q of K.sock) q.fill(g, C.hot); K.sockdark.fill(g, C.ink); }); line(g, [[-40, -84, 2], [-26, -76, 4.6], [-9, -82, 2]], C.ink); for (let i = 0; i < 3; i++) line(g, [[-4 + i * 13, -88 + i * 2, 0.8], [-3 + i * 13, -78 + i * 2 - 4 * z, 3], [-2 + i * 12, -70 + i * 2, 0.6]], C.ink);
    });
  }
  function cape(g, M) {                                                // a towel. It says so on the label
    const k = M.cape, f = clamp(M.p.fly), T = Math.sin(M.t * 2.3) * 3, x = M.p.x * 0.4, y = Math.min(26, M.p.y * 0.35);
    for (const d of [-1, 1]) {
      const wing = [[d * 62 + x, -84 + y, 40], [d * (104 + f * 34) + x + k * 0.1, -62 - f * 44 + y, 72], [d * (138 + f * 42) - k * 0.12 + T, -20 - f * 62 + y, 84], [d * (150 + f * 62) + T * 1.6, 36 - f * 84, 92]];
      tube(g, wing, C.deep, { ink: C.ink, w: [3.4, 8], shade: 1, blunt: 0.25, inside: (c, u, N) => { F.stripes(c, u, N, { gap: 17, bow: -9, color: C.pale }); if (d > 0) F.combed(c, u, N, 0.12, C.ink, 5); } });
    }
  }
  /* asleep. The towel is a blanket after all */
  function blanket(g, M) { const k = smooth(0.85, 1.25, M.s.moodT), b = Math.sin(M.t * 1.9) * 3 * k; if (k < 0.02) return; tube(g, [[-150, 60, 90], [-90, lerp(60, -34, k) - b, 120], [20, lerp(60, -62, k) - b * 1.6, 130], [130, lerp(60, -26, k) - b, 110], [196, 60, 80]], C.deep, { ink: C.ink, w: [3.4, 8], shade: 1, inside: (c, u, N) => { F.stripes(c, u, N, { gap: 21, bow: 12, color: C.pale }); F.combed(c, u, N, 0.24, C.ink, 7); } }); }
  const shoulder = (M, d) => [d * 88 + M.p.x * 0.35, -46 + Math.min(16, M.p.y * 0.4) + Math.max(0, M.p.y - 40) * 1.5];
  function arms(M) {
    if (M.arms) return M.arms; const { p, s, t } = M, q = corner(104, 2), li = clamp(M.lift === undefined ? p.lift : M.lift), [lx, ly] = shoulder(M, -1), [rx, ry] = shoulder(M, 1);
    // the left one: on the page, or wherever the pose wants it. When only the game lifts it, it goes home beside him
    const home = p.page > 0.5 && (s.lift || 0) > 0 ? [-168, 40, -0.4, 1] : p.lh, on = [q.x, q.y - 26 + 3 * Math.max(0, p.y * 0.1), Math.PI + 0.12, 1], u = smooth(0, 1, li), L0 = li > 0.98 ? home : [lerp(on[0], home[0], u), lerp(on[1], home[1], u) - 34 * Math.sin(u * Math.PI), lerp(on[2], home[2], u), lerp(on[3], home[3], u)];
    if (Math.abs(u - (K.wasU || 0)) > 1e-4) { K.rises = u > (K.wasU || 0); K.wasU = u; }
    return (M.arms = { L: L0, u, rises: K.rises, Lp: limb(lx, ly, L0[0], L0[1], lerp(-30, p.lb, u), L0[2]), Rp: limb(rx, ry, p.rh[0], p.rh[1], -p.rb, p.rh[2]) });
  }
  /* the page does not want to let go of him. on the way back it has nothing to say */
  function strings(g, A) {
    if (!A.rises || A.u < 0.03 || A.u > 0.6) return; const q = corner(104, 2), k = 1 - A.u * 1.4, sg = Math.cos(A.L[2]) < 0 ? 1 : -1; for (const e of [1.8, 0]) for (const d of [-20, 0, 21]) { const x = q.x + d, y = q.y + 30, hx = A.L[0] + d * 0.7, hy = A.L[1] + 34 * sg; line(g, [[x, y + 4, 13 * k + e * 2], [lerp(x, hx, 0.35), lerp(y, hy, 0.35), 6 * k + 1.6 + e * 2], [lerp(x, hx, 0.65), lerp(y, hy, 0.65), 5 * k + 1.6 + e * 2], [hx, hy, 11 * k + e * 2]], e ? C.ink : C.pale); }
  }
  function leftHand(g, M, bare) { const A = arms(M), [x, y, r, f] = A.L, t = M.t, dr = M.s.mood === 'idle' ? F.beat(t, 9.1, 1.6, 0.1, 0.1, 5) : 0, c = [0, 1, 2, 3].map((i) => M.p.lf.curl[i] + dr * 0.5 * Math.max(0, Math.sin(t * 13 - i * 0.9))); if (!bare) arm(g, A.Lp); strings(g, A); mitt(g, x, y, r, { ...M.p.lf, curl: A.u < 0.5 ? c : M.p.lf.curl }, { flip: f, back: A.u < 0.5, paste: 1, s: 1.06 }); }
  function rightHand(g, M, from) {
    const A = arms(M), { p } = M, [x, y, r, f] = p.rh, color = K.color ? C.accent : C.deep, P = A.Rp; arm(g, from ? P.slice(from) : P); if (from) line(g, [-1, 0, 1].map((i) => [P[from + i][0], P[from + i][1], P[from + i][2] * 0.93]), SKIN);
    const prop = p.wax > 0.5 && p.rf.curl[1] > 0.5 ? (c) => { at(c, 0, -38, Math.PI, 1, () => crayon(c, -34 , 0, 0, 1 - 0.95 * p.eat, color)); } : null; mitt(g, x, y, r, p.rf, { flip: f, paste: 1, prop, s: 1.06 });
  }
  function student(g, t, s) {
    const M = again(t, s), { p } = M; g.save();
    cape(g, M); if (M.p.y < 90) at(g, p.x * 0.35, Math.min(40, p.y * 0.4), 0, 1, () => { K.shirt.draw(g, C.hot, C.ink); K.shirt.within(g, () => { dot(g, 0, -62, 70, 26, C.ink); }); scrawl(g, '~5', -9, -8, 2.4, 9, C.accent, 260); });
    if (s.mood === 'dying') blanket(g, M); footOf(g, M); const A = arms(M); leftHand(g, M); sleeve(g, A.Lp); if (!p.front) rightHand(g, M); else arm(g, A.Rp); sleeve(g, A.Rp);
    if (!p.over) headOf(g, M); if (p.front) rightHand(g, M, Math.floor(A.Rp.length * 0.5)); crumbs(g, M); dropped(g, M); g.restore();
  }
  /* he was still holding it with his mouth */
  function dropped(g, M) { const u = M.s.moodT - 0.08; if (M.s.mood !== 'dying' || u < 0 || u > 0.7) return; crayon(g, M.hx + 24 + 60 * u, M.hy + 56 + 40 * u + 620 * u * u, 0.6 + 6 * u, 1, K.color ? C.accent : C.deep); }
  /* his shadow, in black crayon, on the wall behind him */
  function shadow(g, M) { const { s } = M; const gone = s.mood === 'dying' ? smooth(0.8, 1.2, s.moodT) : 0; if (gone < 1) at(g, M.hx + 52, M.hy + 100 * HS + 10 + 360 * gone, M.p.turn * 1.15 + 0.05, HS * 1.03, () => { g.translate(0, -100); K.shade.draw(g); }); }
  /* bits of crayon, one mouthful at a time */
  function crumbs(g, M) {
    const { s } = M; if (s.mood !== 'attack') return; CHOMP.forEach((a, k) => { const u = (s.moodT - a) / 0.42; if (u <= 0 || u >= 1) return; for (let i = 0; i < 7; i++) { const an = -Math.PI / 2 + hash(i * 7 + k * 31) * 1.5, v = 120 + 80 * Math.abs(hash(i * 3 + k)), x = M.hx + 44 + Math.cos(an) * v * u, y = M.hy + 62 + Math.sin(an) * v * u + 190 * u * u, r = 7.5 * (1 - u * u); dot(g, x, y, r + 2.4, r * 0.8 + 2.4, C.ink, i + u * 9); dot(g, x, y, r, r * 0.8, K.color ? C.accent : C.deep, i + u * 9); } });
  }
  /* what lies on the page is drawn a second time, exactly over itself, but only below the edge of the desk */
  function studentHand(g, t, s) {
    const M = again(t, s), { p } = M; g.save(); const v = Stage.view, k0 = v.s * v.dpr, top = (Math.round((v.desk - 7 * v.s) * v.dpr) - v.desk * v.dpr) / k0; g.beginPath(); g.rect(-600, top, 1200, 900); g.clip();
    const A = arms(M); if (A.u < 0.98 && p.page > 0.02) { leftHand(g, M, p.y > 40); if (p.y <= 40) sleeve(g, A.Lp); }
    if (!p.over && p.rh[1] > -90 && Math.abs(p.rh[2]) > 1.5) { rightHand(g, M); sleeve(g, A.Rp); }
    g.restore(); if (p.over) { rightHand(g, M); headOf(g, M); }
  }

  /* ================================================================ */
  function build() { L = {}; buildRoom(); buildKid(); L.room.paint(); K.sprites.forEach((s) => s.bake()); }
  function free() { if (!L) return; for (const k in L) L[k].free(); K.sprites.forEach((s) => s.free()); R = K = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.timmy = { solo: true, palette: C, build, free, classroom, student, studentHand };
})(window.BT = window.BT || {});

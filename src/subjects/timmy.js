/* TIC TAC GO: Kindergarten. Timmy, five and three quarters, king.

   He does not know the rules and he means no harm. He eats the crayons. Everything lands on him as a present: a blow is a game, a line across
   his face makes him a tiger, and losing makes him sleepy. The parts, in order:
     WAX      thick crayon that leaves the grain of the paper open, and colouring in that does not stop at the line
     ROOM     his picture, on butcher paper: a sun that is too cool for this. Round it the wall, and the rest of what he has made this week
     TIMMY    in our brush, only rounder: head, crown, shirt, two hands
   He has two hands and each hangs on an arm. One keeps the page down.
   From half health on the crown has come down over one eye and he puts his hand up, because he has to go. He is NOT tired */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, rnd, noise1, sample, pts, seed, merge, form, blot, brush } = BT.Ink, { hatch } = BT.Ink.knife;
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
  /* The wall is warm and a little darker than paper, or nothing on it would be paper. His big picture hangs in the middle, and he stands in front of it; the others hang round it, and they are older: the sun has been at the colors, so that they stay behind him */
  const WALL = '#f8d6a2', WARM = '#e9b67a', SHADY = '#fbe5c0', TAPE = '#f0c98d', old = (c, k = 0.42) => '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(c.substr(i, 2), 16), parseInt(C.pale.substr(i, 2), 16), k)).toString(16).padStart(2, '0')).join('');
  function sheet(g, x, y, w, h, a, k, draw) {                          // one picture, two bits of tape
    at(g, x, y, a, k, () => {
      const q = (d, e) => `${-w / 2 + d},${-h / 2 + e}! ${d},${-h / 2 + e - 2} ${w / 2 + d},${-h / 2 + e}! ${w / 2 + d + 1},${e} ${w / 2 + d - (d ? 0 : 7)},${h / 2 + e - (d ? 0 : 5)}! ${d},${h / 2 + e + 1} ${-w / 2 + d},${h / 2 + e}!`;
      hatch(q(9, 10), { a: -0.7, s: 5, w: 4.6, fray: 5, dash: 0 }).fill(g, WARM); blot(q(0, 0), { rough: 0.7 }).fill(g, C.pale); draw();
      for (const d of [-1, 1]) at(g, d * (w / 2 - 6), -h / 2 + 3, d * 0.75, 1, () => blot('-19,-6! 19,-7! 18,6! -18,7!', { rough: 1.2 }).fill(g, TAPE));
    });
  }
  function house(g) {
    fill(g, '-50,-30! 50,-32! 52,26! -52,26!', old(C.accent), 51, { a: 1.2, w: 12 }); fill(g, '-72,-30! 0,-82! 70,-32!', old(C.hot), 52, { a: 0.1, w: 12 }); const k = old(C.ink, 0.3);
    wax(g, '-51,-30! -52,26! 52,27! 50,-31!', 6, k, 53); wax(g, '-74,-28! -30,-60 0,-85! 34,-58 73,-30! 0,-29 -72,-27', 6.5, k, 54); fill(g, '-11,-6! 12,-7! 13,26! -11,26!', k, 56, { a: 1.5, w: 9, dry: 0.5 });
    for (const d of [-1, 1]) { wax(g, `${d * 32 - 9},-18! ${d * 32 + 9},-19! ${d * 32 + 9},0! ${d * 32 - 9},0! ${d * 32 - 9},-18!`, 4.5, old(C.deep), 57 + d); } wax(g, '-82,33 -30,30 30,34 82,31', 8, old('#49a84e'), 59);
  }
  function hors(g) {                                                   // it has the right number of legs, if you count
    const k = old(C.ink, 0.3), B = '-50,-8 -6,-13 36,-10 54,4 46,20 -8,22 -46,19'; fill(g, B, old(C.hot), 61, { w: 11 }); for (const u of [-42, -27, -8, 14, 34]) wax(g, `${u},18 ${u - 2},36 ${u + 2},52`, 7, k, 62 + u); wax(g, B, 6, k, 63, { closed: 1 });
    fill(g, '-80,-62! -50,-58! -36,-10! -58,-2! -66,-34!', old(C.hot), 64, { w: 10 }); wax(g, '-36,-12! -48,-58! -82,-64! -84,-45! -66,-34! -56,-2!', 6, k, 65); wax(g, '-44,-60 -34,-48 -39,-41 -28,-31 -32,-24 -20,-16', 8, old(C.accent), 66); dot(g, -65, -50, 3.6, 4.2, k); wax(g, '52,0 74,-5 82,18 75,34', 8, old(C.accent), 68);
  }
  function snail(g) {
    const k = old(C.ink, 0.3), S0 = '72,46! 34,38 -6,41 -34,38 -44,18 -50,-10 -64,-16 -78,-6 -80,24 -66,46 -20,54 34,54'; fill(g, ring(6, -4, 50, 46), old(C.deep), 160, { a: 0.5, w: 13, thread: 3.2 }); fill(g, S0, old(C.accent), 180, { a: 0.9, w: 11 }); wax(g, S0, 6.5, k, 186, { closed: 1 }); wax(g, ring(6, -4, 52, 48), 6.5, k, 166, { closed: 1 });
    let q = ''; for (let i = 0; i < 24; i++) { const a = i * 0.52 + 0.8, r = 42 - i * 1.7; q += `${(6 + Math.cos(a) * r).toFixed(1)},${(-4 + Math.sin(a) * r * 0.94).toFixed(1)} `; } wax(g, q.trim(), 6, k, 170); for (const [x, y] of [[-54, -46], [-82, -40]]) { wax(g, `${x * 0.5 - 37},-10 ${x},${y}`, 5, k, 190 + x); dot(g, x, y, 8, 8.4, k); dot(g, x, y, 5.4, 5.8, C.pale); dot(g, x + 1.6, y + 1, 2.4, 2.8, k); } wax(g, '-74,20 -68,27 -58,26', 4, k, 192);
  }
  function paintRoom(g, v) {
    seed(270000); const W = wide(v); g.fillStyle = C.ink; g.fillRect(-520, -560, 1040, 1700); blot(`-460,-560! 460,-560! 452,20! -460,20!`, { rough: 1.4, step: 9 }).fill(g, WALL);
    // the shadow comes from above and from the sides, with a dry brush: it is warm in here, and it is afternoon
    for (const q of ['-470,-16,60 -200,-4,34 60,-10,30 300,-4,40 470,-18,64', '440,-470,70 428,-300,46 440,-120,60 446,10,70', '-446,-470,70 -436,-300,40 -444,-60,64']) brush(q, { rough: 2.4, dry: 0.5, bristle: 3.4, step: 9 }).fill(g, WARM);
    // his big one: it goes right round him, and where he sits there is a little shade on it
    const X = W > 0.5 ? 226 : 268; hatch(`-400,-560! ${X + 15},-560! ${X + 17},-40! ${X + 14},12! -400,12!`, { a: -0.7, s: 5.4, w: 5, fray: 5 }).fill(g, WARM);
    blot(`-470,-560! ${X},-560! ${X + 3},-300 ${X - 1},-120 ${X + 1},20! -470,20!`, { rough: 0.9, step: 8 }).fill(g, C.pale); for (const q of [`-470,-12,44 -330,2,26 -150,-16,40 60,-6,34 ${X - 24},-10,26`, `60,-30,10 150,-40,40 ${X - 20},-28,12`]) brush(q, { rough: 2.2, dry: 0.5, bristle: 3.2, step: 9 }).fill(g, SHADY);
    // sky is a stripe. Everybody who is five knows that
    fill(g, `-460,-420! ${X - 8},-420! ${X - 10},-352! 150,-356 -60,-346 -460,-354!`, C.deep, 31, { a: 0.02, w: 17, gap: 0.86 });
    g.fillStyle = C.ink; g.beginPath(); g.rect(-520, 21, 1040, 1100); g.fill();
    if (W > 0.5) { sheet(g, 318, Math.max(-240, v.t + 68), 178, 138, 0.045, 0.72, () => house(g)); sheet(g, 312, -104, 190, 152, -0.05, 0.72, () => { at(g, 4, -4, 0, 1, () => hors(g)); scrawl(g, 'HOR~S', -36, 62, 1.1, 4, old(C.deep), 71); }); }
    at(g, W > 0.5 ? -304 : v.l + 50, W > 0.5 ? clamp(v.t + 204, -112, -94) : -150, -0.03, W > 0.5 ? 0.76 : 0.5, () => { snail(g); if (W > 0.5) scrawl(g, '~S~NAIL', -66, 82, 1.35, 5, old(C.deep), 91); });
  }
  /* the sun, without the glasses, which are on a string of their own */
  function paintSun(g) { const b = BT.Ink.boil; fill(g, ring(0, 0, 55, 53), C.accent, 101 + b * 7, { a: -0.5 + b * 0.12, w: 13 }); wax(g, ring(0, 0, 57, 55, b * 0.3), 8, C.hot, 104 + b, { closed: 1 }); }
  function paintRays(g) { const b = BT.Ink.boil; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, l = i % 2 ? 108 : 92; wax(g, `${Math.cos(a) * 70},${Math.sin(a) * 70} ${Math.cos(a + 0.03) * 84},${Math.sin(a + 0.03) * 84} ${Math.cos(a) * l},${Math.sin(a) * l}`, 10, i % 2 ? C.accent : C.hot, 120 + i + b * 20); } }
  function paintGlasses(g) { const b = BT.Ink.boil; for (const d of [-1, 1]) fill(g, `${d * 24 - 20},-14! ${d * 24 + 20},-14! ${d * 24 + 15},12 ${d * 24},17 ${d * 24 - 15},12`, C.ink, 140 + d + b * 5, { a: 0.3, w: 9, gap: 0.55, dry: 0.3, over: 1 }); wax(g, '-54,-16 -20,-13 0,-15 20,-13 54,-16', 6, C.ink, 146 + b); wax(g, '-34,-6 -26,-9', 3.6, C.pale, 150); wax(g, '14,-6 22,-9', 3.6, C.pale, 151); }
  function buildRoom() {
    R = { sun: F.sprite(paintSun, [-72, -70, 72, 70]), rays: F.sprite(paintRays, [-118, -118, 118, 118]), shades: F.sprite(paintGlasses, [-64, -28, 64, 28]), look: F.gaze(300), eye: spring(90, 12) };
    L.room = Stage.layer(paintRoom, 0);      // wax has edge enough
  }
  function classroom(g, t, s) {
    const v = Stage.view, W = wide(v), e = clamp(s.enraged || 0); lay(g, L.room);
    // the sun. It has seen a lot of these. At half health it takes a look over its glasses
    const sx = lerp(-188, -232, W), sy = Math.max(v.t + 62, -322), low = R.eye(t, (e > 0.4 ? 1 : 0) + (s.mood === 'hurt' || s.mood === 'crossed' || s.mood === 'dread' ? 0.8 : 0)), bed = (at0) => (s.mood === 'dying' ? clamp((s.moodT - at0) * 5) : 0);        // when he sleeps, everybody in his picture goes to sleep, one after the other
    at(g, sx, sy, (Stage.calm ? 0 : Math.floor(t * 3) * 0.045), 0.92, () => R.rays.draw(g)); at(g, sx, sy, 0, 0.92, () => {
      R.sun.draw(g); const lk = R.look(s, t, sx, sy), k = clamp(low) * (1 - bed(1.8)); if (bed(1.8) > 0.8) for (const d of [-1, 1]) line(g, [[d * 22 - 11, -13, 1.6], [d * 22, -7, 4], [d * 22 + 11, -13, 1.6]], C.ink); if (k > 0.1) for (const d of [-1, 1]) { dot(g, d * 22, -10, 12.5, 13.5 * k, C.ink); dot(g, d * 22, -10, 9.6, 10.6 * k, C.pale); dot(g, d * 22 + lk.x * 4, -8 + lk.y * 4, 4.6, 5 * k, C.ink); }
      wax(g, `-20,${26 - k * 2} 0,${36 - k * 10} 20,${25 - k * 2}`, 5, C.ink, 152 + BT.Ink.boil); at(g, 0, -4 + 20 * low, 0.04 * Math.sin(t * 0.9), 1, () => R.shades.draw(g));
    });
    shadow(g, again(t, s));
  }

  /* ================================================================ TIMMY
     Head space: 0,0 is between his eyes; HEAD is where it hangs. The rest is in scene space. A pose is plain numbers:
       head x y turn squash, yaw pitch where the face points     eyes open iris, happy 1 laughs them shut, wince, cross, sleep 1, lead [x, y, weight], brow [[up, slant] x2]
       mouth w l r top open tongue lick (tongue out at the side)          wax 0 the crayon is in his mouth .. 1 in his hand, wag its angle, eat how much of it is gone
       crown [x, y, turn] on top of where it belongs, slip 0..1 over his eye     lh rh [x, y, turn, flip] wrists, lb rb how far the elbow stands off, lf rf fingers
       page 1 the left hand is on the page        front 1 the right arm is before the face        over 1 his head is on the page */
  const HEAD = [-4, -152], HS = 0.91;
  const OPEN = { curl: [0, 0, 0, 0], spread: 1, thumb: 1 }, REST = { curl: [0.12, 0.05, 0.08, 0.16], spread: 0.35, thumb: 0.55 }, FIST = { curl: [1, 1, 1, 1], spread: 0, thumb: -0.6 }, POINT = { curl: [0, 1, 1, 1], spread: 0, thumb: -0.4 }, CLAW = { curl: [0.45, 0.42, 0.42, 0.45], spread: 1, thumb: 0.9 };
  const GRIN = { w: 40, l: -5, r: -8, top: 8, open: 21, tongue: 0.5, lick: 0 };
  const CHOMP = [0, 0.17, 0.34], TEEHEE = [0.62, 0.735, 0.85, 0.965], chomp = (mt) => { let k = 0; for (const a of CHOMP) { const u = mt - a; if (u >= -0.05 && u < 0.12) k = Math.max(k, u < 0.02 ? smooth(-0.05, 0.015, u) : 1 - smooth(0.05, 0.12, u)); } return k; }, eaten = (mt) => CHOMP.reduce((n, a) => n + (mt > a + 0.01 ? 1 / 3 : 0), 0), giggle = (mt) => { let k = 0; for (const a of TEEHEE) { const u = (mt - a) / 0.11; if (u > 0 && u < 1) k = Math.sin(u * Math.PI); } return k; };
  const POSES = {
    idle: { x: 0, y: 0, turn: -0.05, sq: 0, yaw: 0, pitch: 0, open: 1, iris: 1, happy: 0, wince: 0, cross: 0, sleep: 0, lead: [0, 0, 0], brow: [[0, 0], [3, 0]], mouth: GRIN, wax: 0, wag: 0, eat: 0, crown: [0, 0, 0], slip: 0, lh: [-170, -40, -0.5, -1], page: 1, rh: [138, -42, 0.3, 1], lb: 26, rb: -26, lf: REST, rf: REST, front: 0, over: 0, sweat: 0 },
    smug: (mt, t) => { const b = Math.abs(Math.sin(t * 6.5)) * Math.exp(-mt * 0.5); return { y: -7 * b - 4, turn: 0.1 + 0.03 * Math.sin(t * 6.5), pitch: -0.5, happy: 1, brow: [[9, 0], [9, 0]], mouth: { ...GRIN, w: 48, l: -13, r: -15, top: 10, open: 30 }, wag: -0.5, rh: [176, -206 - 8 * b, 0.1, 1], rb: -28, rf: POINT}; },
    think: (mt, t) => ({ x: -10, turn: -0.17, yaw: 0.3, pitch: -0.4, lead: [0.55, -0.95, 1], open: 1.02, brow: [[14, -0.4], [1, 0.3]], mouth: { ...GRIN, w: 22, l: 3, r: -2, top: 8, open: 9, tongue: 0, lick: 1 }, wax: 1, rh: [150, -140 + 2 * Math.sin(t * 3), -0.52 + 0.05 * Math.sin(t * 5), 1], rb: -28, rf: FIST, front: 1}),
    /* what you cannot see is not there: he pulls his crown down. Hurt he laughs with an arm in the air, and from across the room this must not look like that */
    rattled: (mt, t) => { const j = Math.exp(-mt * 5), k = smooth(0.12, 0.34, mt), w = Math.sin(t * 29) * 1.1 * k; return { x: w, y: lerp(-14, 13, k) - 10 * j * (1 - k), turn: 0.05 - 0.02 * k, sq: 0.05 * k - 0.05 * j, open: 1.22, iris: 0.66, lead: [0.1, 0.9, 1], brow: [[16, -0.5], [16, -0.5]], mouth: { ...GRIN, w: 17, l: 9, r: 9, top: 2, open: lerp(30, 13, k), tongue: 0 }, wag: 0.75 + 0.06 * Math.sin(t * 20) * j, crown: [-6 * k, -26 * j * (1 - k), -0.12 * k], slip: 0.4 * k, rh: [lerp(150, 98, k) + w, lerp(-120, -166, k), lerp(0.2, -0.5, k), lerp(1, -1, k)], rb: -30, rf: CLAW, front: 1}; },
    dread: (mt, t) => ({ y: 104, turn: 0.04 + 0.012 * Math.sin(t * 27), open: 1.24, iris: 0.8, lead: [0, 0.75, 1], brow: [[19, -0.7], [19, -0.7]], mouth: { ...GRIN, w: 26, l: 10, r: 10, top: 4, open: 14, tongue: 0 }, crown: [0, 4, 0.02], rh: [134, -172 + 1.5 * Math.sin(t * 27), -0.66, -1], rb: -40, rf: CLAW, front: 1, sweat: 1 }),
    hurt: (mt, t) => { const j = Math.exp(-mt * 9), g = smooth(0.14, 0.26, mt), h = Math.abs(Math.sin(mt * 15)) * (1 - smooth(0.5, 1, mt)); return { x: 20 * j, y: -8 * g * h - 4, turn: 0.2 * j + 0.08 * g, sq: 0.1 * j, open: 1.25, iris: 0.6, happy: g > 0.5 ? 1 : 0, lead: [0, 0, 1], brow: [[18, -0.2], [18, -0.2]], mouth: { ...GRIN, w: lerp(24, 50, g), l: lerp(6, -16, g), r: lerp(6, -16, g), top: lerp(0, 8, g), open: lerp(34, 46, g), tongue: 1 }, wag: 0.5, crown: [0, -30 * smooth(0, 0.08, mt) * (1 - smooth(0.12, 0.34, mt)), 0.16 * j], rh: [184, -178 - 12 * h, 0.2 + 0.16 * Math.sin(mt * 15), 1], rb: -28, rf: OPEN}; },
    windup: (mt, t) => { const k = smooth(0, 0.5, mt); return { y: -8 - 6 * k, turn: -0.1 * k, yaw: 0.35, pitch: -0.25, open: 1.15, iris: 1.16, lead: [0.9, -0.55, 1], brow: [[8, 0.5], [12, 0.5]], mouth: { ...GRIN, w: 36, l: -2, r: -2, top: 0, open: 50 + 3 * Math.sin(t * 9), tongue: 1 }, wax: 1, rh: [174, -186 - 10 * k + 1.6 * Math.sin(t * 34) * k, -0.1, 1], rb: -32, rf: FIST}; },
    attack: (mt, t) => { const c = chomp(mt), e = eaten(mt), h = giggle(mt), g = smooth(0.5, 0.6, mt); return { x: lerp(16 + 8 * c, 0, g), y: lerp(8 * c - 2, -9 * h, g), turn: lerp(0.06 + 0.07 * c, -0.05 + 0.05 * h, g), sq: 0.07 * c + 0.05 * h, yaw: 0.35 * (1 - g), open: 1.1, iris: 1.1, happy: g > 0.5 || c > 0.6 ? 1 : 0, lead: [0.8, 0.4, 1 - g], brow: [[10, 0], [10, 0]], mouth: { ...GRIN, w: lerp(34, 34 + 8 * h, g), l: lerp(0, -14, g), r: lerp(0, -14, g), top: lerp(0, 8, g), open: lerp(lerp(44, 7, c), 12 + 22 * h, g), tongue: 0.6 * g }, wax: 1, eat: e, rh: g > 0 ? [lerp(98, 158, g), lerp(-70, -84, g), lerp(-0.2, 0.2, g), 1] : [140 - 14 * e * 3 - 6 * c, -70 + 5 * c, -0.2, 1], rb: -28, rf: FIST, front: 1}; },
    roar: (mt, t) => { const j = smooth(0, 0.2, mt), w = Math.sin(t * 31) * 1.6; return { x: w, y: -14 * j, turn: -0.03 + 0.012 * w, sq: -0.05, pitch: -0.4, wince: 1, brow: [[2, 0.9], [2, 0.9]], mouth: { ...GRIN, w: 50, l: -2, r: -2, top: -4, open: 64 + w * 2, tongue: 1 }, wax: 1, rh: [186, -214 + w, 0.12, 1], rb: -34, rf: FIST, lh: [-190, -206 - w, -0.12, -1], lb: -34, lf: FIST, page: 0, crown: [0, -8, 0] }; },
    crossed: (mt, t) => { const j = Math.exp(-mt * 10), k = smooth(0.42, 0.62, mt), w = Math.sin(t * 24) * 0.8 * k; return { x: 24 * j + w, y: 13 * j - 8 * k, turn: 0.14 * j, sq: 0.06 * j, open: 1.2, iris: lerp(0.72, 0.9, k), cross: 1, brow: [[lerp(17, 9, k), lerp(-0.2, 0.7, k)], [lerp(17, 9, k), lerp(-0.2, 0.7, k)]], mouth: k < 0.5 ? { ...GRIN, w: 15, l: 8, r: 8, top: 6, open: 12, tongue: 0 } : { ...GRIN, w: 50, l: -15, r: -15, top: 6, open: 44, tongue: 1 }, wag: 0.6 * (1 - k), rh: [lerp(138, 182, k), lerp(-42, -176, k) + w * 3, lerp(0.3, 0.05, k), 1], rb: -30, rf: k > 0.3 ? CLAW : REST, lh: k > 0 ? [lerp(-150, -184, k), lerp(-30, -176, k) - w * 3, lerp(-0.5, -0.05, k), -1] : [-150, -30, -0.5, -1], lb: lerp(26, -32, k), lf: k > 0.3 ? CLAW : REST, page: k > 0.02 ? 0 : 1, crown: [0, -14 * j, 0.1 * j] }; },
    dying: (mt, t) => { const y1 = smooth(0.05, 0.3, mt) * (1 - smooth(0.62, 0.86, mt)), f = smooth(0.8, 1.35, mt), h = smooth(0.74, 1.2, mt), d = track(mt, [[0.8, 0], [1.28, 1.05], [1.4, 0.98], [1.6, 1]]), br = Math.sin(t * 1.9) * f; return { x: 96 * d, y: -10 * y1 + (Stage.view.side ? 6 : 58) * d + br * 1.5, turn: lerp(-0.05, -1.2, d), sq: 0.05 * d + 0.01 * br, open: lerp(0.55, 0.2, f), sleep: mt > 0.16 ? 1 : 0, sweat: 0, pitch: -0.4 * y1, brow: [[8 + 8 * y1, -0.4], [8 + 8 * y1, -0.4]], mouth: { ...GRIN, w: lerp(28, 13, f), l: lerp(4, 0, f), r: lerp(4, 0, f), top: lerp(-2, 5, f), open: lerp(14 + 44 * y1, 9 + 3 * br, f), tongue: 0.7 }, wax: 1, rh: Stage.view.side ? [lerp(138, 34, h), lerp(-42, Stage.view.b - (Stage.view.hero[2] < 340 * Stage.view.z ? 66 : 52), h), lerp(0.3, Math.PI - 0.1, h), lerp(1, -1, h)] : [lerp(138, 66, h), lerp(-42, 40, h), lerp(0.3, 2.12, h), lerp(1, -1, h)], rb: lerp(-26, -40, h), rf: REST, crown: [0, 0, 0.1 * f], over: mt > 0.7 ? 1 : 0 }; },
  };
  const SPEED = { hurt: 0.05, rattled: 0.12, dread: 0.26, windup: 0.42, attack: 0.05, roar: 0.2, crossed: 0.05, dying: 0.4, smug: 0.36, think: 0.42 };
  /* nothing starts and stops together: eyes, then head, then body and hands. [seconds late, share of the mood's speed] */
  const WHEN = { lead: [0, 0.4], iris: [0, 0.4], open: [0, 0.4], happy: [0, 0.32], sleep: [0, 0.1], wince: [0, 0.32], cross: [0, 0.4], brow: [0.02, 0.6], mouth: [0.03, 0.7], rh: [0.04, 1.15], rb: [0.02, 1.1], rf: [0.05, 0.9], lh: [0.03, 1.1], wax: [0.02, 0.8], page: [0, 0.8], over: [0, 0.01], front: [0, 0.01], crown: [0.05, 1.1] };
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
    seed(271000); K = { pose: actor(), look: F.gaze(280), tilt: spring(130, 9), hop: spring(210, 12), lick: spring(150, 8), jig: spring(240, 13), color: 0, was: '', now: null };
    K.face = form(FACE, { w: [3.2, 8], shade: 1.0, rough: 0.5 });
    K.back = blot('-122,24! -134,-40 -126,-112 -84,-160 -10,-176 70,-164 122,-116 134,-42 124,26! 100,30! -100,30!', { rough: 1 });
    K.ear = form('-6,-22 -24,-24 -31,-2 -22,20 -4,22', { w: [3, 6.5], rough: 0.5 });
    K.fringe = blot('-114,8! -128,-50 -112,-110 -60,-140 10,-146 74,-134 118,-96 128,-42 115,10! 104,-22! 94,-46! 84,-20! 66,-42! 58,-16! 36,-46! 26,-20! 8,-50! -6,-78! -28,-76! -34,-26! -52,-46! -62,-14! -80,-40! -92,-12! -102,-34!', { rough: 0.7 });      // he cut it himself. One bit went wrong
    K.shine = merge(brush('-96,-74,1 -84,-102,8 -58,-122,1', { rough: 0.6 }), brush('-78,-66,1 -70,-84,5 -56,-96,1', { rough: 0.6 }));
    K.tuft = blot('-16,20! -14,-12 -30,-26! -6,-22 0,-40! 12,-20 30,-28! 20,-4 18,20!', { rough: 0.6 });
    K.neckdark = merge(blot('126,16! 113,48 94,78 58,97 10,107! 20,130! 130,130!', { rough: 0.8 }));
    K.crown = form('-92,8! -108,-66! -62,-36! -44,-92! 0,-42! 42,-94! 62,-38! 108,-70! 92,6! 46,16 0,19 -46,16', { w: [3.4, 8], rough: 0.8 });
    K.crownart = F.sprite((g) => { K.crown.draw(g, C.accent, C.ink); K.crown.within(g, () => { blot('92,-46! 116,-78! 100,24! 66,26! 82,4', { rough: 0.8 }).fill(g, C.ink); blot('24,-50! 42,-94! 52,-60! 40,-64', { rough: 0.6 }).fill(g, C.ink); }); scrawl(g, 'KI~NG', -52, -7, 1.9, 7.6, C.deep, 240 + BT.Ink.boil);  }, [-124, -110, 124, 32]);
    K.shirt = form('-92,30! -112,-40 -76,-74! 0,-60 76,-74! 112,-40 92,30!', { w: [3, 7], rough: 0.6 });
    const SHADE = '-122,24! -134,-40 -126,-112 -92,-150! -108,-192! -62,-154! -44,-206! 0,-158! 42,-208! 62,-154! 108,-186! 96,-142 122,-116 134,-42 130,40 96,98 40,116 -60,112 -112,80!'; K.shade = F.sprite((g) => { fill(g, SHADE, C.ink, 280, { a: -1.05, w: 25, gap: 0.66, dry: 0.4, over: 6, thread: 3.6 }); }, [-154, -224, 154, 134], { still: 1 });      // on the wall he is a real king, and he has gone over it with the black one
    K.sprites = [K.crownart, K.shade, ...Object.values(R).filter((q) => q && q.bake)];
  }

  /* one chubby hand. The wrist is 0,0, the fingers point up, the thumb is on the left. prop is drawn inside the fist */
  const KN = [[-19, -47], [-6.5, -52], [7, -51], [19, -44]], LEN = [23, 26, 24, 18];
  function mitt(g, x, y, rot, p, o = {}) {
    const fx = o.flip === undefined ? 1 : Math.abs(o.flip) < 0.4 ? 0.4 * (o.flip < 0 ? -1 : 1) : o.flip; g.save(); g.translate(x, y); g.rotate(rot); g.scale((o.s || 1) * fx, (o.s || 1) * (o.flat || 1));
    const c = { w: [2.2, 4.6], ink: C.ink, blunt: 1.05 }, paw = (e) => { g.beginPath(); g.ellipse(0, -29, 28 + e, 27 + e, 0, 0, TAU); g.ellipse(0, -8, 20 + e, 14 + e, 0, 0, TAU); };
    const finger = (i) => { const u = clamp(p.curl[i], -0.1, 1), a = (i - 1.5) * 0.23 * p.spread + (i - 1.5) * 0.05, l = LEN[i] * (1 - 0.72 * u), w = 17.5 + 2.6 * u, bx = KN[i][0], by = KN[i][1] + 9 * u, ex = bx + Math.sin(a) * l, ey = by - Math.cos(a) * l + 20 * smooth(0.6, 1, u); return [[bx - Math.sin(a) * 9, by + 9, w], [(bx + ex) / 2, (by + ey) / 2 - 3 * u, w * 1.04], [ex, ey, w * 0.92]]; };
    const T = p.thumb, folded = p.curl[1] > 0.5, shut = smooth(0.5, 0.9, p.curl[1]), far = p.curl[0] > 0.5 ? 0 : 7;
    /* open it stands off, in a fist it lies across the fingers that are folded over the palm */
    const thumb = () => { const a = -0.35 - T * 0.75; tube(g, [[-14, -16, 21], [-22 + Math.sin(a) * 10, -26 - Math.cos(a) * 10, 19], [-21 + Math.sin(a) * 27, -26 - Math.cos(a) * 25 + (T < 0 ? 6 : 0), 15.5]].map((q, k) => mix(q, [[-17, -9, 21], [-17, -23, 18.5], [6 + far, -21, 15]][k], shut)), SKIN, c); dot(g, -11, -14 + 5 * shut, 9.5, 9 - 3 * shut, SKIN); };
    const tight = !!o.prop && folded; if (o.back && !tight && !o.lies) thumb();                                               // from the back it comes out behind the hand
    if (tight) { clutch(g, o.prop); g.restore(); return; }
    g.fillStyle = C.ink; paw(3.4); g.fill('nonzero'); g.fillStyle = SKIN; paw(0); g.fill('nonzero');
    if (!folded) { for (let i = 3; i >= 0; i--) { tube(g, finger(i), SKIN, c); dot(g, KN[i][0] * 0.95, KN[i][1] + 10, 9, 10, SKIN); } }
    if (o.back && !folded) for (let i = 0; i < 4; i++) line(g, [[KN[i][0] - 4, KN[i][1] + 8, 0.6], [KN[i][0], KN[i][1] + 10, 2.4], [KN[i][0] + 4, KN[i][1] + 8, 0.6]], C.ink); else if (!folded) { line(g, [[-15, -14, 0.6], [-6, -20, 2.4], [-3, -32, 0.6]], C.ink); }
    if (o.prop) o.prop(g); if (folded) { for (let i = 3; i >= 0; i--) { const q = finger(i), u = p.curl[i]; if (u < 0.6) { tube(g, q, SKIN, c); dot(g, KN[i][0], KN[i][1] + 10, 8.5, 9, SKIN); } else { const [x1, y1, w1] = q[2], cy = (y1 + q[0][1]) / 2 - 3, ry = 14.5; dot(g, x1 + 0.9, cy + 1, w1 * 0.55 + 3, ry + 3.4, C.ink); dot(g, x1, cy, w1 * 0.55, ry, SKIN); } } }
    if (!o.back) thumb();
    g.restore();
  }
  /* a crayon in a small fist, the palm towards us (photographs of one-year-olds with a toothbrush). It lies in the bend of the fingers, y -36: they come over the top, there is as much finger above it as below it, and the tips rest on the palm. The thumb is behind it all and not seen from here */
  function clutch(g, prop) {
    const c = { w: [2.2, 4.6], ink: C.ink, blunt: 1.05 }, palm = (e) => { g.beginPath(); g.ellipse(0, -21, 26.5 + e, 27 + e, 0, 0, TAU); };
    g.fillStyle = C.ink; palm(3.4); g.fill('nonzero'); g.fillStyle = SKIN; palm(0); g.fill('nonzero'); prop(g);
    for (const [x, y, l, w, a] of [[23, -34, 17, 17, 0.2], [9, -37, 21, 19, 0.07], [-7, -38, 21.5, 19, -0.05], [-22.5, -36, 19, 18.5, -0.16]]) tube(g, [[x + Math.sin(a) * l, y - Math.cos(a) * l + w * 0.5, w * 0.96], [x, y, w * 1.06], [x - Math.sin(a) * l * 0.7, y + Math.cos(a) * l - w * 0.5, w * 0.98]], SKIN, { ...c, round: 1 });
  }
  /* shoulder, elbow, wrist as one soft curve of points, always as many: the sleeve ends at one of them. off: how far the elbow stands away from the straight line */
  function limb(sx, sy, wx, wy, off, rot) {
    const dx = wx - sx, dy = wy - sy, l = Math.hypot(dx, dy) || 1, ex = (sx + wx) / 2 - dy / l * off, ey = (sy + wy) / 2 + dx / l * off, q = sample([{ x: sx, y: sy, w: 50 }, { x: ex, y: ey, w: 45 }, { x: wx - Math.sin(rot) * 8, y: wy + Math.cos(rot) * 8, w: 35 }], false, 9, 9); return q.map((p) => [p[0], p[1], p[2]]);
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

  /* A phone that lies across shows them only down to a point above the edge of the desk. low: how much of them is out of sight there. Upright and on a computer 0 */
  const low = () => (Stage.view.side ? Math.max(0, 6 - Stage.view.b) : 0);
  /* everything about this instant, worked out once and used by both halves of him */
  function moment(t, s) {
    const e = clamp(s.enraged || 0), calm = s.calm || Stage.calm, load = clamp(s.load || 0), restful = /^(idle|smug|think)$/.test(s.mood), idle = s.mood === 'idle', jig = calm ? 0 : 1;
    /* what he does when nothing happens: the crayon wanders from one corner of his mouth to the other, and he looks at his own hand: it can do that */
    const x = {}, look = F.beat(t, 17.9, 3.4, 0.35, 0.3, 11.2), chew = Math.sin(t * 5.2) * (F.beat(t, 7.3, 2.2, 0.2, 0.2) || 0);
    x.wag = 0.1 * Math.sin(t * 1.7) + 0.16 * chew; x.turn = -0.05 + 0.035 * Math.sin(t * 0.83); x.x = 5 * Math.sin(t * 0.83 + 0.6); x.y = 2.2 * Math.sin(t * 1.9);
    if (look > 0 && e < 0.5) { x.rh = mix(POSES.idle.rh, [172, -138, 0.06 + 0.07 * Math.sin(t * 2.4), 1], look); x.rb = -26; x.rf = mix(REST, { ...OPEN, spread: 0.8 + 0.4 * Math.sin(t * 4.8) }, look); x.lead = [0.95, -0.05, look]; x.yaw = 0.35 * look; x.cross = 0; x.mouth = mix(GRIN, { w: 26, l: 2, r: 0, top: 6, open: 15, tongue: 0, lick: look }, look); }
    if (e > 0) {                                                       // he has to go. He knows how to ask
      const w = Math.sin(t * 9.4), k = smooth(0.25, 0.8, e); x.slip = smooth(0.1, 0.6, e); x.rh = mix(x.rh || POSES.idle.rh, [174 + 5 * w * jig, -196, 0.05 + 0.13 * w * jig, 1], k); x.rb = -28; x.rf = mix(REST, OPEN, k); x.x = (x.x || 0) + 6 * w * jig * k; x.turn = -0.05 + 0.035 * w * jig * k; x.sweat = k; x.open = lerp(1, 1.12, k); x.brow = mix([[0, 0], [3, 0]], [[12, -0.75], [12, -0.75]], k); x.mouth = mix(GRIN, { w: 34, l: 6, r: 3, top: 11, open: 9, tongue: 0, lick: 0 }, k); x.wag = 0.25 * w * jig * k;
    }
    const p = K.pose(s, t, x), q = Object.assign({}, p);
    if (restful && load > 0) {                                         // it is wiggling. Can he poke it?
      const a = smooth(0.12, 0.3, load), b = smooth(0.4, 0.65, load), c = smooth(0.72, 1, load), w = Math.sin(t * 27) * jig; q.lead = mix(p.lead, [0.25, 1, 1], a); if (a > 0.5) q.happy = 0; q.open = lerp(p.open, 1.22, b); q.iris = lerp(p.iris, lerp(1.12, 0.9, c), b); q.brow = mix(p.brow, [[15, -0.3], [15, -0.3]], b); q.mouth = mix(p.mouth, { w: 30, l: 2, r: 2, top: 3, open: 26, tongue: 0.4, lick: 0 }, b); q.wag = lerp(p.wag, 0.55, b); q.sweat = Math.max(p.sweat, b);
      q.x = p.x + w * (0.7 * b + 0.8 * c); q.y = p.y - 6 * c; q.turn = lerp(p.turn, 0.13, c); q.pitch = lerp(p.pitch, 0.3, b * (1 - c)); q.rh = mix(p.rh, [146, Stage.view.side ? Stage.view.b - 48 : -26, 2.5, 1], b * (1 - c)); q.rf = mix(p.rf, POINT, b); q.rb = lerp(p.rb, -34, b);
      if (c > 0) { q.rh = mix(q.rh, [126, -238 + p.y, -0.62, -1], c); q.rf = mix(q.rf, REST, c); q.rb = lerp(q.rb, -46, c); q.front = 1; }
    }
    // a crayon does not jump from a fist into a mouth, or back: the hand brings it, and the hand fetches it
    const via = p.wax > 0 && p.wax < 1 && s.mood !== 'dying' && (SPEED[s.mood] || 0.36) >= 0.2 ? smooth(0, 0.8, 4 * p.wax * (1 - p.wax)) : 0; if (via > 0) { q.rh = mix(q.rh, [130 + q.x, -68 + q.y, -0.2, 1], via); q.rf = mix(q.rf, FIST, via); q.rb = lerp(q.rb, -28, via); if (via > 0.2) q.front = 1; }
    // the blow itself, on top of whatever he was doing
    const h = clamp(s.hurt || 0), j = h * h; q.x += Math.sin(t * 71) * 7 * j * jig; q.y += Math.sin(t * 53) * 5 * j * jig; q.turn += 0.06 * j; q.sq = (q.sq || 0) + 0.05 * j;
    if (s.talk) { const o = clamp(s.talk); q.mouth = { ...q.mouth, open: Math.max(q.mouth.open, 8 + 26 * o), w: q.mouth.w - 6 * o }; }
    q.lift = Math.max(s.lift || 0, 1 - q.page); const up = low() * clamp((q.y - 20) / 38); if (up > 0) { q.y -= up; if (q.over) q.rh = [q.rh[0], q.rh[1] - up, q.rh[2], q.rh[3]]; }      // when he hides or sleeps, one still sees his eyes
    const hx = HEAD[0] + q.x, hy = HEAD[1] + q.y, lk = K.look(s, t, hx, hy), w = clamp(q.lead[2]); lk.x = lerp(lk.x, q.lead[0], w); lk.y = lerp(lk.y, q.lead[1], w);
    if (K.was === 'attack' && s.mood !== 'attack') K.color ^= 1; K.was = s.mood;
    return (K.now = { p: q, t, s, hx, hy, lk: { x: clamp(lk.x, -1, 1), y: clamp(lk.y, -1, 1) }, tilt: K.tilt(t, q.turn), hop: K.hop(t, q.y), jig: K.jig(t, q.y), key: keyOf(t, s) });
  }
  const keyOf = (t, s) => [t, s.mood, s.moodT, s.enraged, s.load, s.hurt, s.talk, s.lift, s.hp].join();
  const again = (t, s) => (K.now && K.now.key === keyOf(t, s) ? K.now : moment(t, s));

  function headOf(g, M) {
    const { p, t, s, lk } = M, sag = clamp((M.p.y - M.jig) * 0.35, -7, 7), Y = clamp(p.yaw + lk.x * 0.22, -1, 1) * 11, P = clamp(p.pitch + lk.y * 0.2, -1, 1) * 9, color = K.color ? C.accent : C.deep;
    at(g, M.hx, M.hy + 100 * HS, p.turn, HS * (1 + (p.sq || 0)), () => {
      g.translate(0, -100); K.back.fill(g, C.ink); at(g, 20 - Y * 0.5, -160, clamp((p.turn - M.tilt) * 4 + 0.05 * Math.sin(t * 2.1), -0.8, 0.8), 1, () => K.tuft.fill(g, C.ink));
      for (const d of [-1, 1]) at(g, d * 112 - Y * 0.7, 22 - P * 0.4, 0, 1, () => { g.scale(-d * -1, 1); K.ear.draw(g, SKIN, C.ink); line(g, [[-8, -10, 0.8], [-19, -8, 3], [-18, 6, 1]], C.ink); });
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
      if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[Y - 49, 8 + P, 27], [Y + 49, 8 + P, 27]], mouth: [Y, my + P, Math.max(24, p.mouth.w)], chin: [0, 112 + sag], brow: [Y, -36 + P, 56], top: [0, -104, 84, 50], k: 1.25, only: [] });      // nobody draws on somebody who is five. But a blow has to know where his face is
      if (p.sweat > 0.02) { const u = (t * 0.7) % 1; F.drop(g, -98 - 4 * u, -4 + 40 * u * u, 8.5 * Math.min(1, u * 5, (1 - u) * 7) * p.sweat, Math.PI / 2, C.deep, C.ink); }
      if (s.mood === 'dying' && s.moodT > 1.5) { const u = 0.5 + 0.5 * Math.sin(t * 1.9 - 0.5), r = (7 + 27 * u) * smooth(1.5, 2, s.moodT), X = 7 + r * 0.35, Y = 38 + r; dot(g, X, Y, r + 2.6, r + 2.6, C.ink); dot(g, X, Y, r, r, C.deep);        // always blue: a yellow one is an eye
        if (r > 5) { g.save(); g.translate(X, Y); g.rotate(-p.turn); g.lineCap = 'round'; g.strokeStyle = C.pale; g.lineWidth = r * 0.17; for (const [a, b] of [[3.5, 4.5], [4.85, 5.05]]) { g.beginPath(); g.arc(0, 0, r * 0.66, a, b); g.stroke(); } g.lineWidth = r * 0.1; g.beginPath(); g.arc(0, 0, r * 0.7, 0.5, 1.3); g.stroke(); g.restore(); } }
    });
  }
  const shoulder = (M, d) => [d * 88 + M.p.x * 0.35, -46 + Math.min(16, M.p.y * 0.4) + Math.max(0, M.p.y - 40) * 1.5];
  function arms(M) {
    if (M.arms) return M.arms; const { p, s, t } = M, q = corner(104, 2), li = clamp(M.lift === undefined ? p.lift : M.lift), [lx, ly] = shoulder(M, -1), [rx, ry] = shoulder(M, 1);
    // the left one: on the page, or wherever the pose wants it. When only the game lifts it, it goes home beside him
    // across his hand lies on the edge of the window beside your heart, four fingers over it. That is as far up as his shoulder and not far from it: so the wrist stands higher, and the arm comes over it from above
    const side = Stage.view.side, home = p.page > 0.5 && (s.lift || 0) > 0 ? [-168, side ? Stage.view.b + 92 : 40, -0.4, 1] : p.lh, v = Stage.view, on = side ? [(v.rest - v.cx) / v.s + 34, v.b - 52 - (v.hero[2] < 280 * v.z ? 9 : 0) + 2 * clamp(p.y * 0.1, 0, 3), Math.PI + 0.1, 1] : [q.x - 12, q.y - 20 + 3 * Math.max(0, p.y * 0.1), Math.PI + 0.2, 1], u = smooth(0, 1, li), L0 = li > 0.98 ? home : [lerp(on[0], home[0], u), lerp(on[1], home[1], u) - (side ? 62 : 34) * Math.sin(u * Math.PI), lerp(on[2], home[2], u), lerp(on[3], home[3], u)];
    return (M.arms = { L: L0, u, Lp: limb(lx, ly, L0[0], L0[1], lerp(-9, p.lb, u), L0[2]), Rp: limb(rx, ry, p.rh[0], p.rh[1], -p.rb, p.rh[2]) });
  }
  function leftHand(g, M, bare) { const A = arms(M), [x, y, r, f] = A.L, t = M.t, dr = M.s.mood === 'idle' ? F.beat(t, 9.1, 1.6, 0.1, 0.1, 5) : 0, c = [0, 1, 2, 3].map((i) => M.p.lf.curl[i] + dr * 0.5 * Math.max(0, Math.sin(t * 13 - i * 0.9))); if (!bare) arm(g, A.Lp); mitt(g, x, y, r, { ...M.p.lf, curl: A.u < 0.5 ? c : M.p.lf.curl }, { flip: f, back: A.u < 0.5, s: 1.06, lies: Stage.view.side && A.u < 0.5, flat: Stage.view.side ? lerp(0.8, 1, A.u) : 1 }); }
  function rightHand(g, M, from) {
    const A = arms(M), { p } = M, [x, y, r, f] = p.rh, color = K.color ? C.accent : C.deep, P = A.Rp; if (from !== true) arm(g, from ? P.slice(from) : P); if (from && from !== true) line(g, [-1, 0, 1].map((i) => [P[from + i][0], P[from + i][1], P[from + i][2] * 0.93]), SKIN);
    const prop = p.wax > 0.5 && p.rf.curl[1] > 0.5 ? (c) => { at(c, 0, -36, Math.PI, 1, () => crayon(c, -40, 0, 0, 1 - 0.95 * p.eat, color)); } : null; mitt(g, x, y, r, p.rf, { flip: f, back: f < 0, prop, s: 1.06 });
  }
  function student(g, t, s) {
    const M = again(t, s), { p } = M; g.save();
    if (M.p.y < 90) at(g, p.x * 0.35, Math.min(40, p.y * 0.4), 0, 1, () => { K.shirt.draw(g, C.hot, C.ink); K.shirt.within(g, () => { dot(g, 0, -62, 70, 26, C.ink); }); });
    const A = arms(M); leftHand(g, M); sleeve(g, A.Lp); if (!p.front) { rightHand(g, M); sleeve(g, A.Rp); }
    // when he puts it to his face the whole arm is in front of his face, not only the hand: shoulder, sleeve, and then what comes back over the sleeve
    if (!p.over) headOf(g, M); if (p.front) { rightHand(g, M); sleeve(g, A.Rp); rightHand(g, M, Math.floor(A.Rp.length * 0.64)); } crumbs(g, M); dropped(g, M); g.restore();
  }
  /* he was still holding it with his mouth */
  function dropped(g, M) { const u = M.s.moodT - 0.08; if (M.s.mood !== 'dying' || u < 0 || u > 0.7) return; crayon(g, M.hx + 24 + 60 * u, M.hy + 56 + 40 * u + 620 * u * u, 0.6 + 6 * u, 1, K.color ? C.accent : C.deep); }
  /* his shadow, in black crayon, on the wall behind him */
  function shadow(g, M) { const { s } = M; const gone = s.mood === 'dying' ? smooth(0.8, 1.2, s.moodT) : 0; if (gone < 1) at(g, M.hx + 52, M.hy + 100 * HS + 10 + 360 * gone, M.p.turn * 1.15 + 0.05, HS * 1.03, () => { g.translate(0, -100); K.shade.draw(g); }); }
  /* bits of crayon, one mouthful at a time */
  function crumbs(g, M) {
    const { s } = M; if (s.mood !== 'attack') return; CHOMP.forEach((a, k) => { const u = (s.moodT - a) / 0.42; if (u <= 0 || u >= 1) return; for (let i = 0; i < 7; i++) { const an = -Math.PI / 2 + hash(i * 7 + k * 31) * 1.5, v = 120 + 80 * Math.abs(hash(i * 3 + k)), x = M.hx + 44 + Math.cos(an) * v * u, y = M.hy + 62 + Math.sin(an) * v * u + 190 * u * u, r = 7.5 * (1 - u * u); dot(g, x, y, r + 2.4, r * 0.8 + 2.4, C.ink, i + u * 9); dot(g, x, y, r, r * 0.8, K.color ? C.accent : C.deep, i + u * 9); } });
  }
  /* what lies on the page is drawn a second time, exactly over itself, but only below the edge of the desk. The cut lies between two pixels, or one would see it: across also in the last blow, where he is larger. There a dark desk lies over the edge, and it lies higher (s.tips): the fingers begin above it, or they would lie there without a hand. The same when the hand comes down on the desk before he is there himself */
  function studentHand(g, t, s) {
    const M = again(t, s), { p } = M; g.save(); const v = Stage.view, k0 = v.s * v.dpr, m = v.side && g.getTransform(), top = m ? (Math.round(m.f + (s.tips ? v.b - 90 : v.b) * m.d) - m.f) / m.d : (Math.round((v.desk - (s.tips ? 90 : 7) * v.s) * v.dpr) - v.desk * v.dpr) / k0; g.beginPath(); g.rect(-600, top, 1200, 900); g.clip();
    const A = arms(M), side = v.side;          // across only fingers go over the edge: no arm, no sleeve, no head. A hand that lets go is off it before it turns over, and goes home behind it
    if (A.u < (side ? 0.3 : 0.98) && p.page > 0.02) { leftHand(g, M, side || p.y > 40); if (!side && p.y <= 40) sleeve(g, A.Lp); }
    if ((side || !p.over) && p.rh[1] > -90 && Math.abs(p.rh[2]) > 1.5) { rightHand(g, M, side); if (!side) sleeve(g, A.Rp); }
    g.restore(); if (p.over) { const nap = () => { if (!side) rightHand(g, M, Math.floor(A.Rp.length * 0.55 * smooth(0, 30, p.rh[1]))); headOf(g, M); }; side ? F.sill(g, nap) : nap(); }      // he sleeps on it: the arm goes under his cheek, and the hand looks out
  }

  /* ================================================================ */
  function build() { L = {}; buildRoom(); buildKid(); L.room.paint(); K.sprites.forEach((s) => s.bake()); }
  function free() { if (!L) return; for (const k in L) L[k].free(); K.sprites.forEach((s) => s.free()); R = K = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.timmy = { moods: ['crossed'], solo: true, palette: C, build, free, classroom, student: F.back(student), studentHand: F.back(studentHand) };
})(window.BT = window.BT || {});

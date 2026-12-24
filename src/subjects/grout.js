/* BLEEDTHROUGH: Detention. Mr. Grout, the janitor. He has cleaned up after everybody for thirty-one years and says nothing about it, slowly.

     YARN     one string of a mop. The mop is made of it, what he wears on his head is the other half of that mop, and his eyebrows are what was left over
     HANGING  weights on strings: everything on him arrives late
     ROOM     tiles, and what he thinks of the rest of the staff
     MAN      poses, then parts, then draw. He is too tall for the room, so all of him comes in from the top
     SIGN     the only one of the two who talks
     MOP      the only one who understands him
     LANE     the trick, in page space: a wet row, a bucket, one long swipe
   Two hands, always: his right one never lets go of the mop, his left one leans on the sign unless it has something better to do.
   There is no black and white room, no metamorphosis and no boss. From half health on (s.enraged) he stops keeping it in: it runs out of him at the top, and he drowns.
   He has spent thirty-one years under sinks: skin like the end of a finger after a bath, and the pale teal of his own gloves. No hair. That is a mop. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, inCubic, outCubic, rnd, noise1, seed, merge, form, blot, brush, feather, sample, normals, area } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, track, mix, lay, corner, hash } = F, Stage = BT.Stage;

  const C = { ink: '#0c1216', deep: '#35606e', hot: '#c9a227', accent: '#8fd0c7', pale: '#e9efe6' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const word = (g, str, x, y, size, turn, color, font = 'Display') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const poly = (g, q, c) => { g.beginPath(); for (const p of q) g.lineTo(p[0], p[1]); g.closePath(); g.fillStyle = c; g.fill(); };

  let R = null, G = null, L = null;                                    // the room, the man, the layers
  /* everything about him that has a colour, dry and drowned. K is the one he has on */
  const DRY = { fill: C.pale, cold: C.accent, ink: C.ink }, SOAKED = { fill: C.accent, cold: C.pale, ink: C.ink };
  const OFFICE = { skin: { fill: C.accent, ink: C.ink, lid: C.deep, wet: C.deep, white: C.pale, fold: C.ink, prune: C.deep, tongue: C.deep, teeth: C.pale, odd: C.deep }, yarn: DRY, rubber: { fill: C.accent, ink: C.ink, hi: C.pale }, clamp: C.deep },
    DROWNED = { skin: { fill: C.pale, ink: C.ink, lid: C.deep, wet: C.accent, white: C.pale, fold: C.ink, prune: C.accent, tongue: C.deep, teeth: C.pale, odd: C.deep }, yarn: SOAKED, rubber: { fill: C.accent, ink: C.ink, hi: C.pale }, clamp: C.deep };
  let K = OFFICE;

  /* ================================================================ YARN
     q: points it runs through, w: how fat. Limp cotton: a cold side, creases that run along it and never across, an end that has come undone.
     c: {fill, cold, ink}. o.twist: a whole mop, wrung. That one does have a twist in it */
  const SX = new Float32Array(64), SY = new Float32Array(64), NX = new Float32Array(64), NY = new Float32Array(64), SW = new Float32Array(64);
  const FRAY = [[1.02, 0.1], [1.04, 1.3], [0.6, 0.3], [0.34, 1.75], [0.06, 0.4], [-0.3, 1.35], [-0.56, 0.2], [-1.06, 1.05], [-1.02, 0]];
  function cord(g, q, w, c, sd = 0, o = {}) {
    const m = q.length - 1, per = o.per || 4, n = m * per;
    for (let i = 0; i <= n; i++) {
      const k = Math.min(m - 1, i / per | 0), t = i / per - k, a = q[Math.max(0, k - 1)], b = q[k], d = q[k + 1], e = q[Math.min(m, k + 2)], t2 = t * t, t3 = t2 * t;
      SX[i] = 0.5 * (2 * b[0] + (d[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * d[0] - e[0]) * t2 + (3 * b[0] - a[0] - 3 * d[0] + e[0]) * t3);
      SY[i] = 0.5 * (2 * b[1] + (d[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * d[1] - e[1]) * t2 + (3 * b[1] - a[1] - 3 * d[1] + e[1]) * t3);
    }
    let long = 0; for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 1), b = Math.min(n, i + 1), dx = SX[b] - SX[a], dy = SY[b] - SY[a], l = Math.hypot(dx, dy) || 1, u = i / n; long += i ? Math.hypot(SX[i] - SX[i - 1], SY[i] - SY[i - 1]) : 0; NX[i] = dy / l; NY[i] = -dx / l; SW[i] = w * 0.5 * (0.7 + 0.3 * smooth(0, 0.3, u) + 0.07 * Math.sin(i * 1.3 + sd * 1.7) + 0.08 * smooth(0.8, 1, u)); }
    const P = (i, u, pad) => g.lineTo(SX[i] + NX[i] * (SW[i] * u + pad), SY[i] + NY[i] * (SW[i] * u + pad)), X = SX[n], Y = SY[n], nx = NX[n], ny = NY[n], z = hash(sd * 7 + 3) * 0.4;
    const body = (r, l, e) => { g.beginPath(); g.lineTo(SX[0] + NY[0] * (SW[0] * 0.4 + e), SY[0] - NX[0] * (SW[0] * 0.4 + e)); for (let i = 0; i <= n; i++) P(i, 1, r); const k = SW[n]; for (let j = 0; j < 9; j++) { const a = FRAY[j][0] * k + e * (j < 4 ? 1 : -1) * (j % 2 ? 0.7 : 0.2), b = (FRAY[j][1] + (j % 2 ? z * (j % 4 - 2) : 0)) * k + e; g.lineTo(X + nx * a - ny * b, Y + ny * a + nx * b); } for (let i = n; i >= 0; i--) P(i, -1, -l); g.closePath(); };
    body(2.7, 1.5, 2.2); g.fillStyle = c.ink; g.fill(); body(0, 0, 0); g.fillStyle = c.fill; g.fill();
    g.beginPath(); for (let i = 1; i <= n; i++) P(i, 0.98, 0); for (let i = n; i >= 1; i--) P(i, 0.34 + 0.12 * Math.sin(i * 1.1 + sd), 0); g.closePath(); g.fillStyle = c.cold; g.fill();
    g.beginPath();
    if (o.twist) { const hop = Math.max(1, Math.round(o.twist * w / Math.max(3, long / n))); for (let i = 1 + (sd % 2); i + 1 < n; i += hop) { const j = i + 1, x = SX[i] - NX[i] * SW[i], y = SY[i] - NY[i] * SW[i], x1 = SX[j] + NX[j] * SW[j] * 0.94, y1 = SY[j] + NY[j] * SW[j] * 0.94, tx = -NY[i], ty = NX[i], mx = (x + x1) / 2 + tx * 2, my = (y + y1) / 2 + ty * 2; g.moveTo(x, y); g.quadraticCurveTo(mx - tx * 1.2, my - ty * 1.2, x1, y1); g.quadraticCurveTo(mx + tx * 1.4, my + ty * 1.4, x + tx * 1.8, y + ty * 1.8); } }
    else { const f = 0.3 + 0.28 * ((sd * 0.37) % 1), e = Math.min(1, f + 0.5), h = 2.2, i0 = Math.round(n * f), i1 = Math.round(n * e), v = -0.14 + 0.16 * Math.sin(sd * 2.3); g.moveTo(SX[i0] + NX[i0] * SW[i0] * v, SY[i0] + NY[i0] * SW[i0] * v); for (let i = i0 + 1; i < i1; i++) P(i, v, 0); const r = e === 1 ? h * 0.7 : 0; P(i1, v, r); for (let i = i1; i > i0; i--) P(i, v, -h * Math.sin(Math.PI * (0.1 + 0.8 * (i - i0) / (i1 - i0)))); g.closePath(); }
    g.fillStyle = c.ink; g.fill();
  }

  /* ================================================================ HANGING
     Follows its goal like a weight on a string: late, and then too far. After a jump in time it is simply there */
  const hanger = (k, d) => {
    let x = 0, v = 0, on = false;
    return (goal, dt) => { if (!on || dt < 0 || dt > 0.3) { x = goal; v = 0; on = true; } else if (dt > 0) for (let n = Math.ceil(dt * 120), h = dt / n; n--;) { v += ((goal - x) * k - v * d) * h; x += v * h; } return x; };
  };
  /* BT.Figure.poser, for somebody who does not move in one piece: the eyes go first, then brows and mouth, then the head, then what the arms are carrying.
     speed: {mood: [seconds, how far he leans back first, how far he overshoots]} */
  const TURN = { lid: 0, lead: 0, pupil: 0, slant: 0, wince: 0, sag: 0, brow: 1, mouth: 1, yaw: 1, nod: 1, sweat: 1, x: 2, y: 2, turn: 2, size: 2, hair: 2, keys: 2 }, LATE = [[0, 0.5], [0.05, 0.75], [0.1, 0.95], [0.18, 1.02]];
  function lagging(poses, speed) {
    let now = null, from = null, mood = null, was = 0;
    const goal = (m, s, t) => { const p = poses[m], q = p === undefined || m === 'idle' ? poses.idle : mix(poses.idle, typeof p === 'function' ? p(s.moodT, t, s) : p, 1); return s.enraged > 0.5 ? worse(q, s, t) : q; };
    return (s, t) => {
      const m = poses[s.mood] ? s.mood : 'idle'; if (m !== mood || s.moodT < was) { from = now; mood = m; } was = s.moodT;
      const [d, back, far] = speed[m] || speed.idle, to = goal(m, s, t), u = s.moodT / d; if (!from || u >= 1.2) return now = to;
      const o = {}; for (const k in to) { const n = TURN[k] === undefined ? 3 : TURN[k], v = clamp((u - LATE[n][0]) / LATE[n][1]), q = 0.24, e = d < 0.12 ? v : n > 0 && back && v < q ? -back * Math.sin(v / q * Math.PI) : (() => { const w = (back && n > 0 ? (v - q) / (1 - q) : v) - 1; return 1 + (far + 1) * w * w * w + far * w * w; })(); o[k] = mix(from[k], to[k], v >= 1 ? 1 : e); }
      return now = o;
    };
  }

  /* ================================================================ ROOM */
  const TILE = 47, LEAN = -0.045;
  function paintRoom(g, v) {
    seed(230000); const Q = rnd(31), z = TILE; g.fillStyle = C.ink; g.fillRect(-520, -520, 1040, 1600);
    g.save(); g.translate(0, -180); g.rotate(LEAN);
    for (let j = -8; j < 5; j++) for (let i = -11; i < 11; i++) {
      const x = i * z, y = j * z, u = x * 0.62 + y * 0.9 + 20, jit = () => Q.range(-0.9, 0.9), left = x + z / 2 + 150 - 0.2 * (y + 190), edge = Q.range(-9, 9), tone = u > 146 ? 0 : 1, lit = false, q = [[x + 2.4 + jit(), y + 2.4 + jit()], [x + z - 2.4 + jit(), y + 2.4 + jit()], [x + z - 2.4 + jit(), y + z - 2.4 + jit()], [x + 2.4 + jit(), y + z - 2.4 + jit()]];
      if (!tone) continue; poly(g, q, tone > 1 ? (lit ? C.pale : C.accent) : C.deep);
      if (!lit && Q() < (tone > 1 ? 0.24 : 0.12)) brush(`${x + 8},${y + 24},.8 ${x + 9},${y + 12},4 ${x + 24},${y + 9},.8`, { rough: 0.3 }).fill(g, tone > 1 ? C.pale : C.accent);
    }
    g.restore();
    portrait(g, 146, -280); tally(g); shelf(g, C.accent);
    g.fillStyle = C.ink; g.fillRect(-520, 0, 1040, v.b + 20);
  }
  /* thirty-one. he counts them on the wall, where he can see them from the sink */
  function tally(g) {
    seed(230300); const Q = rnd(5); for (let y = 0; y < 31; y++) { const n = y / 5 | 0, k = y % 5, x = -354 + (n % 2) * 40, Y = -176 + (n / 2 | 0) * 37, j = () => Q.range(-1.2, 1.2); if (k < 4) brush(`${x + k * 7 + j()},${Y + j()},3.4 ${x + k * 7 - 1 + j()},${Y + 12},4 ${x + k * 7 + j()},${Y + 25 + j()},2.4`, { rough: 0.5 }).fill(g, C.pale); else brush(`${x - 6},${Y + 21 + j()},2.6 ${x + 11},${Y + 12},4.2 ${x + 28},${Y + 2 + j()},2.8`, { rough: 0.5 }).fill(g, C.pale); }
  }
  /* found under desks, by year. It is a complete collection */
  function shelf(g, glass) {
    seed(230350); const Q = rnd(9);
    for (const [x, y, str] of [[286, -70, '93'], [340, -68, '94'], [394, -69, '95']]) {
      blot(`${x - 25},${y - 62}! ${x + 25},${y - 62}! ${x + 28},${y}! ${x - 28},${y}!`, { rough: 0.5 }).fill(g, C.ink); form(`${x - 21},${y - 60} ${x - 24},${y - 46} ${x - 24},${y - 6} ${x - 18},${y - 1} ${x + 18},${y - 1} ${x + 24},${y - 6} ${x + 24},${y - 46} ${x + 21},${y - 60}!`, { w: [2, 3.6], rough: 0.5 }).draw(g, glass, C.ink);
      for (let i = 0; i < 13; i++) { const a = x - 15 + (i % 4) * 10 + (i / 4 | 0) % 2 * 4, b = y - 8 - (i / 4 | 0) * 9 + Q.range(-1.5, 1.5); dot(g, a, b, 7, 6.2, C.ink); dot(g, a, b, 4.8, 4.2, [C.hot, C.pale, C.deep, C.hot, C.pale][Q() * 5 | 0]); }
      blot(`${x - 22},${y - 72}! ${x + 22},${y - 73}! ${x + 23},${y - 59}! ${x - 23},${y - 58}!`, { rough: 0.5 }).fill(g, C.ink); poly(g, [[x - 19, y - 69], [x + 19, y - 70], [x + 20, y - 62], [x - 20, y - 61]], C.hot); poly(g, [[x - 17, y - 35], [x + 17, y - 36], [x + 17, y - 16], [x - 17, y - 15]], C.ink); poly(g, [[x - 15, y - 33], [x + 15, y - 34], [x + 15, y - 18], [x - 15, y - 17]], C.pale); word(g, str, x, y - 25, 18, -0.03, C.ink); line(g, [[x - 19, y - 52, 0.8], [x - 20, y - 40, 3], [x - 19, y - 24, 0.8]], C.pale);
    }
    blot('252,-68! 470,-64! 470,-50! 252,-53!', { rough: 0.8 }).fill(g, C.deep); word(g, 'GUM', 316, -39, 22, 0.02, glass);
  }
  /* the management has never met either of them */
  function portrait(g, x, y) {
    seed(230400); at(g, x, y, 0.05, 0.88, () => {
      line(g, [[-30, -58, 2.2], [0, -84, 2.2], [32, -58, 2.2]], C.ink); blot('-41,-52! 50,-54! 52,64! -40,66!', { rough: 0.8 }).fill(g, C.ink); form('-46,-58! 45,-60! 46,58! -45,60!', { w: [2, 4.6], rough: 0.6 }).draw(g, C.hot, C.ink); form('-37,-50! 36,-51! 37,20! -36,21!', { w: [1.6, 2.6], rough: 0.5 }).draw(g, C.deep, C.ink);
      line(g, [[0, -48, 9], [0, -14, 9]], C.ink); line(g, [[0, -48, 5], [0, -14, 5]], C.hot); for (const u of [-1, 1, -0.6, 0.6, -0.2, 0.2]) cord(g, [[u * 7, -18], [u * 18, -8], [u * 26, 6], [u * 28, 20]], 8.5, DRY, u > 0 ? 2 : 1); poly(g, [[-13, -25], [13, -25], [11, -13], [-11, -13]], C.ink); poly(g, [[-10, -23], [10, -23], [8, -15], [-8, -15]], C.accent); g.fillStyle = C.ink; g.fillRect(-37, 17, 74, 5);
      word(g, 'EMPLOYEE', 0, 33, 16.5, 0, C.ink); word(g, 'OF THE MONTH', 0, 49, 12, 0, C.ink);
    });
  }
  /* somebody has turned off the light, and everything he ever poured away has come back */
  function paintNight(g, v) {
    seed(230600); const Q = rnd(32), z = TILE; g.fillStyle = C.ink; g.fillRect(-520, -520, 1040, 1600);
    g.save(); g.translate(0, -180); g.rotate(LEAN);
    for (let j = -8; j < 5; j++) for (let i = -11; i < 11; i++) { const x = i * z, y = j * z, u = x * 0.62 + y * 0.9 + 20, jit = () => Q.range(-0.9, 0.9), r = Q(); if (u > 60 || r < 0.14) continue; const q = [[x + 2.4 + jit(), y + 2.4 + jit()], [x + z - 2.4 + jit(), y + 2.4 + jit()], [x + z - 2.4 + jit(), y + z - 2.4 + jit()], [x + 2.4 + jit(), y + z - 2.4 + jit()]]; poly(g, q, C.deep); if (r > 0.6) poly(g, [q[1], q[2], q[3], [x + z * 0.62, y + z * 0.5]], C.ink); if (r > 0.9) brush(`${x + 10},${y + 34},.8 ${x + 20},${y + 26},3.4 ${x + 36},${y + 30},.8`, { rough: 0.3 }).fill(g, C.accent); }
    g.restore(); at(g, 146, -262, 0.42, 1, () => portrait(g, 0, 0)); shelf(g, C.deep); g.fillStyle = C.ink; g.fillRect(-520, 0, 1040, v.b + 20);
  }
  function classroom(g, t, s) {
    const e = s.enraged; if (L.night.dirty && (e > 0 || s.hp < 0.7)) L.night.paint();       // painted in a quiet moment before anybody needs it
    if (e <= 0.12) { lay(g, L.room); return; } lay(g, L.night); torrent(g, t, s, s.mood === 'dying' ? e * (1 - smooth(0.3, 1.3, s.moodT)) : e);
  }
  /* the pipes behind the wall gave up first. Each fall is a handful of ropes of water, thick where a gulp is on its way down */
  const FALLS = [[-318, 6, 9], [306, 6, 13]];
  function torrent(g, t, s, e) {
    const k = smooth(0.15, 0.5, e), v = Stage.view; if (k <= 0) return; const end = lerp(-400, 14, k * k);
    for (const [x, n, sd] of FALLS) {
      if (x - 40 > v.r || x + 40 < v.l) continue; const Q = []; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 11 + hash(sd + i) * 4, w = 7 + 4 * hash(sd * 3 + i), p = []; for (let j = 0; j <= 16; j++) { const y = lerp(-400, end - 30 * Math.abs(hash(i + sd * 7)) * (1 - k), j / 16); p.push([x + o * (0.7 + j * 0.035) + Math.sin(y * 0.017 + t * 5 + i * 2) * 2, y, Math.max(1.4, w * (0.62 + 0.62 * Math.sin(y * 0.028 - t * 15 + i * 2.3 + sd)))]); } Q.push(p); }
      const rope = (p, e) => { p.forEach((q, j) => { const x = q[0] - q[2] / 2 - e; j ? g.lineTo(x, q[1]) : g.moveTo(x, q[1]); }); for (let j = p.length; j--;) g.lineTo(p[j][0] + p[j][2] / 2 + e, p[j][1]); g.closePath(); };
      g.beginPath(); Q.forEach((p) => rope(p, 3)); g.fillStyle = C.ink; g.fill(); for (const c of [0, 1]) { g.beginPath(); Q.forEach((p, i) => { if ((i % 3 === 1) === !!c) rope(p, 0); }); g.fillStyle = c ? C.pale : C.accent; g.fill(); }
      if (k >= 1) for (let i = 0; i < 6; i++) { const u = (t * 1.6 + i / 6) % 1, d = i % 2 ? 1 : -1, X = x + d * (10 + 34 * u * (1 + 0.4 * hash(i + sd))), Y = -24 - 46 * Math.sin(u * Math.PI) * (0.7 + 0.3 * hash(i * 3 + sd)), r = 6 * (1 - u); if (r > 1) { dot(g, X, Y, r + 2.4, r + 2.4, C.ink); dot(g, X, Y, r, r, C.pale); } }
    }
  }

  /* ================================================================ MAN
     Head space: 0,0 is between his eyes. The head hangs at scene 0,-190 and everything that is loose on it hangs straight down, however he holds it.
       head   x y turn size, yaw -1..1 the features slide that way, nod
       eyes   lid 0 open .. 1 shut [l, r], slant (+ angry), pupil, sag 0..1 how far the lower lid has let go, wince 1 screws them shut, lead [x, y, weight]
       brow   [up, slant (+ angry)] each          mouth  w l r top open, teeth 0..1, tongue        hair  0 the mop sits on his head .. 1 it is in the air above it
       mop    [x, y] of the clamp, stay 1 it lies on the corner of the page instead, aim which way the stick goes from there, grab how far up his hand is
              fan, long, stiff 0..1 on end, wring 0..1 twisted into a rope between his fists
       hand   the other wrist, wrist its angle, fingers, on 1 it leans on the sign, both 1 it holds the stick too, reach along it
       sign   [x, y, turn]       sink  he leaves */
  const LIMP = { curl: [0.12, 0.08, 0.1, 0.16], spread: 0.16, thumb: -0.5, tuck: 0.2, lean: 0 }, WIDE = { curl: [0, 0, 0.02, 0.05], spread: 1.1, thumb: -1.05, tuck: 0.1, lean: 0 }, PINCH = { curl: [0.5, 0.2, 0.1, 0.04], spread: 0.5, thumb: 0.05, tuck: 0.35, lean: 0.05 };
  /* a tremble. none in calm mode */
  const shiver = (t, speed, by) => (Stage.calm ? 0 : Math.sin(t * speed) * by);
  /* the slow waltz of a man and a mop */
  const waltz = (t) => Math.sin(t * 2.3);
  const MAN = {
    idle: {
      x: -34, y: 0, turn: 0.24, size: 1, yaw: -0.3, nod: 0,
      lid: [0.62, 0.55], slant: -0.16, pupil: 0.2, sag: 1, wince: [0, 0], brow: [[0, 0], [0, 0]], lead: [0, 0, 0], cross: 0, sweat: 0,
      mouth: { w: 14, l: 4, r: 6, top: 0, open: 0, teeth: 0, box: 2.4 }, hair: 0, keys: 0, sink: 0,
      mop: [-148, -46], stay: 1, aim: -1.75, grab: 76, fan: 1.25, long: 1, stiff: 0, wring: 0, veil: 0, wig: [70, 180], press: 0, over: 0, alone: 0,
      hand: [176, -198], wrist: 3.1, fingers: LIMP, on: 1, both: 0, reach: 150, left: [-262, -226], right: [264, -240], sign: [0, 0, 0],
    },
    /* cheek to cheek. She has the same hair */
    smug: (mt, t) => { const w = waltz(t); return {
      x: 30 + 9 * w, y: -8 + 4 * Math.abs(w), turn: -0.22 + 0.07 * w, yaw: -0.4, lid: [1, 1], slant: -0.2, sag: 0.6, brow: [[13, -0.2], [15, -0.25]], mouth: { w: 19, l: -4, r: -9, top: 3, open: 0 },
      mop: [-128 + 9 * w, -286 + 4 * Math.abs(w)], stay: 0, aim: -4.6 + 0.07 * w, grab: 186, fan: 1.7, long: 1.42, veil: 1, wig: [72, 176], left: [-272, -150],
    }; },
    /* a hundred keys. it is never the first ninety-nine */
    think: (mt, t) => { const n = shiver(t, 9, 1.2); return {
      x: -30, y: -6, turn: 0.12, yaw: 0.3, lid: [0.94, 0.06], slant: -0.05, pupil: 0.2, sag: 0.8, lead: [0.92, -0.05, 0.95], brow: [[-5, 0.35], [22, -0.2]], mouth: { w: 11, l: 3, r: 1, top: 1, open: 0 },
      on: 0, keys: 1, hand: [116 + n, -132], wrist: -0.5, fingers: PINCH, right: [262, -70],
    }; },
    /* somebody took his square. It goes through both of them */
    rattled: (mt, t) => ({
      x: -4 + shiver(t, 36, 1.6), y: 22, turn: 0.02, size: 0.96, yaw: 0, lid: [-0.12, -0.12], slant: 0, pupil: 0.1, sag: 0.15, brow: [[30, -0.5], [34, -0.55]], mouth: { w: 10, l: 3, r: 3, top: -2, open: 19 + shiver(t, 31, 2), teeth: 0, box: 2 }, hair: 1, sweat: 0.6,
      mop: [-176, -142], stay: 0, aim: -1.62, grab: 66, stiff: 1, fan: 2.5, long: 0.86, on: 0, hand: [176, -210 + shiver(t, 38, 2)], wrist: 0.12, fingers: WIDE, right: [252, -120], left: [-270, -290], sign: [6, 0, 0.1 + 0.07 * Math.sin(t * 13) * Math.exp(-mt * 2)],
    }),
    /* thirty-one years of handles in the face */
    hurt: (mt, t, s) => { const b = force(s), k = 1 - smooth(0.5, 1.3, mt) * 0.4, w = Math.sin(t * 17) * Math.exp(-mt * 1.6), dog = Stage.calm ? 0 : Math.sin(mt * 47) * smooth(0.42, 0.5, mt) * (1 - smooth(0.78, 0.95, mt)); return {
      x: 34 + 24 * b * k + 13 * dog, y: -20 - 8 * b, turn: 0.46 + 0.22 * b * k + 0.1 * w + 0.17 * dog - 0.2 * smooth(0.42, 0.6, mt), size: 1, yaw: 0.55 + 0.5 * dog, lid: [1, -0.1], wince: [1, 0], pupil: 0.12, sag: 0.4, brow: [[-10, 0.7], [26, -0.7]], lead: [0.3 + 0.5 * Math.cos(t * 9), 0.2 + 0.5 * Math.sin(t * 9), 1], mouth: { w: 20, l: 10, r: 4, top: 4, open: 15 + 6 * b, teeth: 1, box: 2.2 }, hair: 0.25 * b,
      aim: -1.5, grab: 84, on: 0, hand: [184, -196 + 30 * smooth(0.1, 0.6, mt)], wrist: 0.5 + 0.3 * w, fingers: { curl: [0.1, 0.2, 0.26, 0.3], spread: 0.8, thumb: -0.8, tuck: 0.3, lean: 0.1 }, right: [262, -110], sign: [8, 0, 0.34 * b],
    }; },
    /* there is nobody here. There are two mops here */
    dread: (mt, t) => { const j = shiver(t, 41, 0.9); return {
      x: 2 + j, y: -18, turn: 0, size: 0.94, yaw: 0, lid: [-0.05, 0.9], pupil: 0.13, sag: 0.2, brow: [[24, -0.4], [6, -0.3]], lead: [0.5 * Math.sin(t * 2.6) - 0.1, 0.5, 0.9], mouth: { w: 9, l: 2, r: 2, top: 0, open: 0 }, sweat: 1,
      mop: [8 + j, -346], stay: 0, aim: -4.7, grab: 338, fan: 2.75, long: 1.7, veil: 1, wig: [104, 288], both: 1, reach: 300, on: 0, left: [-250, -76], right: [250, -110],
    }; },
    /* it has to be wrung. He does not look at it while he does it */
    windup: (mt, t) => { const k = smooth(0.1, 1.1, mt), j = shiver(t, 43, 1.6 * k); return {
      x: -12, y: -26 + 4 * k, turn: -0.04, size: 1.02, yaw: -0.1, nod: 0.6, lid: [0.4, 0.4], slant: 0.36, pupil: 0.14, sag: 1, brow: [[-9, 1], [-9, 1]], mouth: { w: 26, l: 7, r: 7, top: 1, open: 13 * k, teeth: 1, box: 5 },
      mop: [-108 + 8 * k + j, -34], stay: 0, aim: -3.02 - 0.1 * k, grab: 32, wring: 1, on: 0, both: 0, hand: [84 - 9 * k - j, -30 - 2 * k], wrist: 0, left: [-256, -140], right: [262, -150], sign: [10, 0, 0.02],
    }; },
    /* it is one long swipe. SWING knows where it is */
    attack: (mt) => ({ lid: [0.3, 0.3], slant: 0.3, pupil: 0.16, brow: [[-8, 0.8], [-8, 0.8]], on: 0, both: 1, ...swing(mt) }),
    /* a bloodhound has one thing to say as well, and it is this */
    roar: (mt, t) => { const v = shiver(t, 27, 1.6), c = mt % 3.6, air = smooth(2.6, 2.85, c) * (1 - smooth(3.1, 3.5, c)); return {
      x: 6 + v, y: -46 + 30 * air, turn: -0.1 + 0.05 * Math.sin(t * 1.9), size: 1, yaw: 0, nod: -1.6, wince: [1, 1], lid: [1, 1], sag: 0.6, brow: [[26, -0.6], [28, -0.6]], mouth: { w: 31, l: 12, r: 12, top: -8, open: lerp(104 + 6 * Math.sin(t * 1.9 + 1) + v, 30, air), teeth: 0.8, box: 2 }, hair: 0.45,
      mop: [-178, -262], stay: 0, aim: -4.62, grab: 150, fan: 2.2, stiff: 0.35, long: 1.1, on: 0, hand: [182, -196], wrist: 0.4, fingers: WIDE, right: [262, -96], left: [-272, -150], sign: [4 + v, 0, shiver(t, 29, 0.03)],
    }; },
    /* his shift is over. He looks at her, he lets go, and he leaves the way he came in: at the top. She stands there a moment longer. Then she falls over */
    dying: (mt, t) => { const z = smooth(0.12, 0.8, mt), off = smooth(1.2, 1.45, mt), k = clamp((mt - 1.4) / 1.15), sigh = Math.sin(Math.PI * clamp((mt - 0.65) / 0.7)), fall = clamp((mt - 2.5) / 0.5), hop = mt > 3 ? 0.12 * Math.abs(Math.sin((mt - 3) * 9)) * Math.exp(-(mt - 3) * 6) : 0; return {
      x: lerp(-4, -52, z), y: -28 + 46 * z + 9 * sigh - 16 * off, turn: 0.04 + 0.3 * z, yaw: lerp(0, -0.55, z), lid: [0.1 + 0.5 * z + 0.2 * sigh, 0.06 + 0.5 * z + 0.2 * sigh], slant: -0.36, pupil: 0.22, sag: 1.25, brow: [[18 - 12 * z, -0.9], [20 - 12 * z, -0.9]], lead: [-0.95, 0.62, z], mouth: { w: 14, l: 8, r: 9, top: -2, open: 9 * sigh, box: 2 }, sink: -480 * k * k * (1.6 - 0.6 * k),
      stay: 1, aim: -1.62 + 0.05 * Math.sin(mt * 6) * off * (1 - fall) - 1.72 * fall * fall + hop, grab: 80 + 26 * z, alone: off, on: mt < 1.2 ? 1 : 0, hand: [176 - 20 * off, -198 - 10 * off], wrist: 3.1 + 0.34 * Math.sin(mt * 13) * smooth(1.4, 1.55, mt) * (1 - smooth(2, 2.2, mt)), fingers: LIMP,
    }; },
    /* somebody will have to clean that off. It will be him */
    crossed: (mt, t, s) => { const c = s.cross > 0 && s.cross < 1 ? s.cross : 1, j = c < 1 ? Math.sin(c * Math.PI) : Math.sin(clamp(mt / 0.15) * Math.PI), up = c < 1 ? 0 : outBack(clamp((mt - 0.24) / 0.2)); return {
      x: -14 + 26 * j, y: -6 + 16 * j, lead: [c * 2 - 1, c * 2 - 1, c < 1 ? 1 : 0], turn: 0.04 + 0.16 * j, size: 1, yaw: 0, lid: [0.26, 0.26], slant: 0.05, pupil: 0.18, sag: 1, cross: c < 1 ? 0 : 1, brow: [[4, 0.5], [24, -0.5]], mouth: { w: 12, l: 6, r: 7, top: -2, open: 0 }, on: 1, stay: 1, sign: [-6 * up, -62 * up, -0.09 * up], hand: [176 - 6 * up, -198 - 62 * up], right: [264, -240 - 30 * up],
    }; },
  };
  const SPEED = { idle: [0.6, 0, 1.2], smug: [0.5, 0.1, 1.3], think: [0.38, 0.06, 1.4], rattled: [0.2, 0.18, 2.6], hurt: [0.06, 0, 1], dread: [0.24, 0.1, 1.6], windup: [0.5, 0.1, 1.2], attack: [0.09, 0, 1], roar: [0.34, 0.2, 2], dying: [0.12, 0, 1], crossed: [0.05, 0, 1] };
  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face he pulls lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));

  function buildMan() {
    seed(231000); G = { pose: lagging(MAN, SPEED), look: F.gaze(300), sprites: [], t: -9, mood: '', mt: 0, lag: {}, falls: 0 };
    for (const [k, a, b] of [['hx', 90, 9], ['hy', 90, 9], ['jx', 170, 10], ['jy', 170, 10], ['kx', 60, 5], ['ky', 60, 5], ['mx', 110, 10], ['my', 110, 10], ['up', 50, 12]]) G.lag[k] = hanger(a, b);
    const fine = { rough: 0.6 }, bake = (draw, box, o) => { const s = F.sprite(draw, box, o); G.sprites.push(s); return s; };
    // ---- the face: a long way down, and thirty-one years of it under water. Skin like the end of a finger after a bath
    G.face = form('-44,-122 -62,-98 -71,-62 -70,-30 -76,0 -73,30 -68,56 -71,82 -81,108 -85,130 -77,150 -58,157 -40,149 -27,138! -14,147 0,150 14,147 27,138! 41,150 60,159 80,152 88,131 83,108 73,82 69,56 74,30 77,0 71,-30 72,-62 63,-98 45,-122 0,-132', { w: [2.4, 6.6], shade: 0.75, step: 5 });
    G.dark = blot('38,-150! 50,-104 60,-66! 50,-40 47,-18 62,4! 54,30 47,50 54,72 64,92! 56,110 48,128 54,148 70,172! 150,190! 150,-150!', { rough: 1, step: 6 });
    G.darkFe = feather('60,-66 50,-40 47,-18 60,4 54,30 47,50 54,72 62,94 54,112 48,130 54,150', { n: 26, len: [8, 24], w: 6, dir: Math.PI + 0.35 });
    G.wrinkles = all(['-30,-103,.6 -10,-109,3.2 12,-104,.8', '-46,-84,.6 -22,-93,4.4 4,-86,3 26,-94,3.8 46,-86,.6', '-42,-69,.6 -19,-77,5 2,-70,3.4 24,-78,4.2 42,-70,.6', '-14,-50,.6 -16,-38,3.4 -13,-26,.8', '14,-50,.6 16,-38,3.4 13,-26,.8'], brush, fine);
    G.folds = all(['-16,74,.8 -30,92,4.4 -37,114,4.6 -34,136,.8', '16,74,.8 29,92,4.4 36,114,4.6 33,136,.8', '-72,40,1 -61,54,5 -60,74,1'], brush, fine);
    G.prune = all(['-62,66,.6 -58,82,3.6 -64,102,4 -69,124,.8', '-49,62,.6 -47,80,3.4 -53,100,4.2 -57,126,3 -54,144,.6', '-76,108,.6 -77,122,3.2 -72,138,.6', '-41,128,.6 -45,139,3 -43,148,.6', '-13,130,.6 -10,138,2.8 -13,146,.6', '1,132,.6 0,140,3 3,147,.6', '13,130,.6 12,138,2.6 15,145,.6', '40,66,.6 38,80,3.2 43,96,.8', '-64,-52,.6 -61,-38,3 -64,-24,.6', '-24,-112,.6 -2,-119,2.6 20,-113,.6'], brush, { rough: 0.7 });
    // the nose hangs from between his eyes like something that is about to fall off a tap. 0,0 is where it hangs from
    G.nose = form('-6,-6 -7,16 -5.5,42 -7,62 -11,80 -12,94 -8,104 0,109 8,104 12,94 11,80 7,62 5.5,42 7,16 6,-6 0,-11', { w: [1.8, 4.6], shade: 0.5, rough: 0.5 });
    G.noseSh = blot('4,-20! 4,16 2.5,42 3,62 6,80 6.4,94 3,103 -3,112! 60,130! 60,-20!', { rough: 0.6 });
    G.noseHi = brush('-3,50,.8 -4.6,70,3.2 -6.4,88,4 -5,97,.8', { rough: 0.5 });
    G.nostril = all(['-5,12,.6 0,15,2.4 6,12,.6', '-5,22,.6 0,25,2.2 6,22,.6', '-14,82,.6 -17,92,3 -13,101,.8', '14,82,.6 17,92,3 13,101,.8'], brush, { rough: 0.4 });
    G.ear = form('-66,-20! -80,-36 -96,-30 -100,-6 -95,20 -96,44 -88,62 -76,58 -70,38 -66,16!', { w: [2, 5], rough: 0.6 }); G.earLn = all(['-90,-16,.8 -82,-24,3 -76,-10,3.4 -84,6,2.6 -84,24,.8', '-88,40,.6 -85,50,2.8 -80,50,.8'], brush, fine);
    G.long = form('64,-22! 80,-37 97,-31 101,-8 97,14 95,30 97,44 95,58 86,66 77,58 74,44 73,28 68,12!', { w: [2, 5], rough: 0.6, step: 5 }); G.longLn = all(['90,-17,.8 82,-25,3 76,-11,3.4 84,5,2.6 85,20,.8'], brush, fine);
    // ---- the back: thirty-one years under a ceiling that was built for children. The neck comes out of the middle of it
    G.back = form('-480,-470! 480,-470! 480,-130 430,-190 352,-232 290,-258 250,-268! 216,-252 188,-276 150,-302 112,-316 70,-312 30,-300 -4,-296 -44,-300 -84,-312 -122,-316 -160,-302 -194,-276 -220,-252! -252,-268 -292,-258 -352,-232 -430,-190 -480,-130!', { w: [2, 7], rough: 1.4, step: 8 });
    G.backSh = blot('500,-500! 500,-100! 250,-240! 214,-240! 150,-280 100,-296 30,-280 -44,-280 -90,-292 -130,-296 -166,-270! -180,-300 -152,-330 -98,-344! -60,-372 -10,-388 30,-430! 20,-500!', { rough: 1.6, step: 8 }); G.backFe = feather('-184,-290 -152,-330 -98,-346 -60,-372 -10,-390 26,-430', { n: 15, len: [14, 40], w: 11, dir: -2.3 });
    G.backLn = all(['-236,-262,1 -222,-316,6 -238,-372,2', '-300,-260,.8 -322,-300,5 -326,-346,.8', '-196,-330,.6 -176,-352,4 -150,-362,.6'], brush, { rough: 0.8 }); G.backRim = all(['214,-262,1 236,-308,6 230,-372,1.4', '250,-270,.8 288,-300,4 300,-346,.8', '150,-318,.6 186,-338,4 206,-372,.8'], brush, { rough: 0.8 });
    G.shadow = blot('-96,-128 -40,-150 30,-150 92,-128 122,-84 128,-10 126,60 118,110 104,150 66,176 40,160 0,152 -60,168 -100,140 -110,40', { rough: 1.6, step: 8 });
    // ---- what he wears on it: the other half of hers. A flat steel clamp, and a screw that nobody has turned since the nineties
    G.bar = form('-55,-11! 55,-12! 58,5! 47,15! -46,15! -58,5!', { w: [2.4, 5.6], rough: 0.5 }); G.barSh = blot('-70,3.4! 40,2.4! 52,-18! 70,-18! 70,24! -70,24!', {}); G.barHi = blot('-52,-8! 47,-9.4! 38,0.4! -54,1.4!', { rough: 0.4 });
    G.screw = form('-6,2! -6.5,-19! -17,-20 -19,-27 -13,-34 0,-37 13,-34 19,-27 17,-20 6.5,-19! 6,2!', { w: [2, 4.8], rough: 0.4 });
    // ---- hands
    G.fistBack = form('-16,-44 -36,-42 -54,-26 -58,2 -50,30 -34,42 -18,42! -24,32 -20,24! -27,14 -20,6! -27,-4 -20,-12! -27,-22 -20,-30!', { w: [2, 5], rough: 0.5 }); G.fistSh = blot('-22,46! -30,30 -44,24 -60,30! -60,60! -10,60!', { rough: 0.6 });
    G.drape = form('-13,-68 -27,-44 -36,-20 -38,-2 -32,8! -26,0 -18,8! -10,-1 -1,8! 7,-1 16,8! 23,0 31,8! 38,-2 36,-20 28,-44 15,-68', { w: [1.8, 5], rough: 0.5 }); G.drapeLn = all(['-22,-24,.6 -18,-12,3 -22,-2,.8', '-6,-28,.6 -3,-14,3 -7,-4,.8', '11,-28,.6 13,-14,3 9,-4,.8', '26,-22,.6 27,-12,2.6 24,-3,.8'], brush, { rough: 0.3 });
    // ---- the clamp, and the end of the stick
    G.clamp = form('-26,-14! 26,-14! 30,10! 20,18! -20,18! -30,10!', { w: [2, 5], rough: 0.5 }); G.clampSh = blot('8,-20! 34,-20! 34,24! 2,24! 12,4!', {});
    // ---- the sign
    G.sign = form('-27,-132! -19,-137 19,-138 27,-133! 47,2! 34,7! 28,-7! -27,-6! -33,7! -46,3!', { w: [2.4, 6], shade: 0.5, rough: 0.5 }); G.signIn = brush('-22,-127,1 -24,-96,2 -38,-8,1.4', { rough: 0.3 });
    G.warn = blot('0,-111 5,-107 33,-59 31,-54! -31,-53! -33,-58 -5,-107', { rough: 0.4 });
    G.fin = form('-34,8! -20,-14 2,-44 34,-62! 32,-34 38,-10 48,8!', { w: [2.4, 5.4], rough: 0.6 }); G.finSh = blot('34,-62! 18,-36 16,-12 24,10! 60,10! 60,-62!', { rough: 0.6 });
    // ---- a key, three ways to be the wrong one
    G.key = [[8, 0], [7, 1], [9, 2]].map(([r, k]) => bake((q) => {
      const col = k === 1 ? C.pale : C.hot;
      for (const [e, c] of [[2.6, C.ink], [0, col]]) { q.fillStyle = c; q.beginPath(); q.arc(0, 4, r + e, 0, TAU); q.fill(); q.fillRect(-3.2 - e, 8, 6.4 + e * 2, 44 + e); for (const [y, l, h] of [[[32, 8, 6], [42, 10, 7]], [[30, 9, 5], [38, 6, 5], [45, 9, 6]], [[36, 11, 14]]][k]) q.fillRect(2 - e, y - e, l + e * 2, h + e * 2); }
      q.fillStyle = C.ink; q.beginPath(); q.arc(0, 2, 3.4, 0, TAU); q.fill(); q.fillStyle = k === 1 ? C.accent : C.pale; q.fillRect(-1.9, 13, 1.8, 30);
    }, [-14, -10, 20, 62], { still: true }));
  }

  /* a hand in a rubber glove that was bought for somebody bigger: the ends of the fingers are empty. Same numbers as BT.Figure.hand: wrist at 0,0,
     fingers up, thumb on the left. down: which way is down, in here, for the empty ends */
  const PALM = sample([[-17, 6], [-26, -22], [-25, -50], [-10, -62], [9, -61], [24, -48], [26, -24], [18, 6]].map(([x, y]) => ({ x, y, w: 0, c: false })), true, 6), PALMN = (area(PALM) < 0 && PALM.reverse(), normals(PALM, true));
  const ROOT = [[-17, -54], [-5.5, -59], [7, -57], [18, -49]], LEN1 = [30, 34, 32, 24], LEN2 = [27, 31, 28, 21], FAT = [15.5, 16, 15.5, 13.5];
  function glove(g, p, o = {}) {
    const c = K.rubber, w = [1.8, 4.6], sh = o.shade === undefined ? 0.75 : o.shade, down = o.down || [0, 1], opt = { w, ink: c.ink, shade: sh }, sx = Math.cos(sh), sy = Math.sin(sh);
    for (let i = 3; i >= 0; i--) {
      const u = clamp(p.curl[i], -0.1, 1.1), a = (p.lean || 0) + (p.spread || 0) * (i - 1.45) * 0.24, t1 = u * 1.38, t2 = t1 + u * 1.7, dx = Math.sin(a), dy = -Math.cos(a), k = ROOT[i], f = FAT[i], bx = k[0] - dx * 10, by = k[1] - dy * 10, mx = k[0] + dx * LEN1[i] * Math.cos(t1), my = k[1] + dy * LEN1[i] * Math.cos(t1), x = mx + dx * LEN2[i] * Math.cos(t2), y = my + dy * LEN2[i] * Math.cos(t2), e = 9 * (1 - smooth(0.4, 0.8, u));
      tube(g, u > 0.55 ? [[bx, by, f], [mx, my, f * 1.06]] : [[bx, by, f * 1.04], [mx, my, f], [x, y, f * 0.92], [x + down[0] * e + dx * 2, y + down[1] * e + dy * 2, f * 0.66]], c.fill, { ...opt, blunt: 1.1 });
      if (u > 0.55) tube(g, [[mx, my, f * 1.08], [x, y, f * 0.94]], c.fill, { ...opt, round: 1 }); else { line(g, [[mx - f * 0.34, my + 1, 0.5], [mx, my + 3, 2.2], [mx + f * 0.34, my + 1, 0.5]], c.ink); line(g, [[x - f * 0.36, y - 1, 0.4], [x, y + 1.6, 1.8], [x + f * 0.36, y - 1, 0.4]], c.ink); }
    }
    g.beginPath(); PALM.forEach((q, i) => { const e = 1.6 + 3.4 * clamp((PALMN[i][0] * sx + PALMN[i][1] * sy) * 0.5 + 0.5); g.lineTo(q[0] + PALMN[i][0] * e, q[1] + PALMN[i][1] * e); }); g.closePath(); g.fillStyle = c.ink; g.fill(); g.beginPath(); PALM.forEach((q) => g.lineTo(q[0], q[1])); g.closePath(); g.fillStyle = c.fill; g.fill();
    if (o.back) for (const [x, y] of ROOT) line(g, [[x - 5, y + 9, 0.6], [x, y + 5, 2.6], [x + 5, y + 9, 0.6]], c.ink); else { line(g, [[-20, -30, 0.6], [-6, -28, 2.6], [2, -12, 0.8]], c.ink); line(g, [[-18, -46, 0.5], [2, -41, 2.2], [16, -45, 0.5]], c.ink); }
    const a = p.thumb === undefined ? -0.9 : p.thumb, b = p.tuck || 0, jx = -17 + Math.sin(a) * 25, jy = -14 - Math.cos(a) * 25, tx = jx + Math.sin(a + b) * 24, ty = jy - Math.cos(a + b) * 24;
    tube(g, [[-10, -6, 19], [jx, jy, 17], [tx, ty, 14.5], [tx + down[0] * 7 + Math.sin(a + b) * 3, ty + down[1] * 7 - Math.cos(a + b) * 3, 9]], c.fill, { ...opt, blunt: 1.1 }); dot(g, -9, -6, 8, 8, c.fill); line(g, [[jx - 5, jy + 1, 0.4], [jx, jy + 3, 2], [jx + 5, jy + 1, 0.4]], c.ink);
    line(g, [[-20, -18, 0.6], [-22, -32, 3], [-18, -44, 0.6]], c.hi);
  }
  /* round a stick. local y runs along it, the back of the hand is on the left, four fingers come round the front */
  function fist(g) {
    const c = K.rubber, opt = { w: [1.8, 4.6], ink: c.ink };
    tube(g, [[-26, -30, 20], [-14, -45, 18], [6, -50, 16], [20, -44, 12]], c.fill, { ...opt, blunt: 1.1 });
    for (let i = 3; i >= 0; i--) { const y = -30 + i * 18.5, f = [18.5, 19.5, 18.5, 16][i]; tube(g, [[-30, y + 3, f], [-8, y - 2, f * 1.08], [15, y + 1, f], [25 - i, y + 9, f * 0.7]], c.fill, opt); line(g, [[-7, y - f * 0.42, 0.5], [-9.5, y, 2.6], [-6, y + f * 0.4, 0.6]], c.ink); }
    G.fistBack.draw(g, c.fill, c.ink); G.fistBack.within(g, () => G.fistSh.fill(g, c.ink)); line(g, [[-52, -14, 0.6], [-50, 4, 3.4], [-44, 18, 0.6]], c.hi);
  }
  /* over the top of something: 0,0 is the middle of its edge. tap(i) 0..1 raises a finger */
  function drape(g, tap) {
    const c = K.rubber, opt = { w: [1.8, 4.6], ink: c.ink };
    tube(g, [[-22, -44, 17], [-41, -31, 15.5], [-49, -10, 13.5], [-47, 7, 8]], c.fill, { ...opt, blunt: 1.1 }); line(g, [[-46, -24, 0.5], [-42, -20, 2.2], [-36, -20, 0.5]], c.ink);
    for (let i = 3; i >= 0; i--) { const x = -28 + i * 17.6, l = [27, 33, 31, 23][i], u = tap(i), f = [15.5, 16.5, 16, 14][i]; tube(g, [[x, -12, f], [x - 0.5, 4 - u * 9, f * 1.06], [x + (i - 1.5) * 1.2, l - 4 - u * 13, f * 0.94], [x + (i - 1.5) * 2.4 - 1, l + 6 - u * 15, f * 0.6]], c.fill, { ...opt, blunt: 1.1 }); line(g, [[x - 5, l - 9 - u * 13, 0.4], [x, l - 6.6 - u * 13, 1.9], [x + 5, l - 9 - u * 13, 0.4]], c.ink); }
    G.drape.draw(g, c.fill, c.ink); G.drapeLn.fill(g, c.ink); line(g, [[-24, -30, 0.6], [-19, -46, 3], [-11, -58, 0.6]], c.hi);
  }
  /* sleeve, then the cuff of the glove with its rolled edge, always the same glove: the rest of a long reach is sleeve. S shoulder, E elbow, W wrist */
  function arm(g, S, E, W, dark = 0.04) {
    const dx = W[0] - E[0], dy = W[1] - E[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, cuff = Math.max(0.36, 1 - 84 / l), mx = lerp(E[0], W[0], cuff), my = lerp(E[1], W[1], cuff);
    tube(g, [[S[0], S[1], 82], [lerp(S[0], E[0], 0.6), lerp(S[1], E[1], 0.6), 70], [E[0], E[1], 64], [mx, my, 52]], C.deep, { w: [3, 7], ink: C.ink, blunt: 0.3, inside: (c, s, N) => F.combed(c, s, N, dark, C.ink, 5) });
    tube(g, [[mx - ux * 6, my - uy * 6, 45], [lerp(mx, W[0], 0.6), lerp(my, W[1], 0.6), 40], [W[0], W[1], 34]], K.rubber.fill, { w: [2.4, 5.6], ink: C.ink, blunt: 0.3, inside: (c, s, N) => { line(c, [[lerp(mx, W[0], 0.5) - uy * 16, lerp(my, W[1], 0.5) + ux * 16, 0.6], [lerp(mx, W[0], 0.56), lerp(my, W[1], 0.56), 2.6], [lerp(mx, W[0], 0.48) + uy * 12, lerp(my, W[1], 0.48) - ux * 12, 0.6]], C.ink); } });
    tube(g, [[mx - ux * 11, my - uy * 11, 55], [mx + ux * 3, my + uy * 3, 54]], K.rubber.fill, { w: [2.4, 5.4], ink: C.ink, blunt: 0.16 });
  }

  /* ================================================================ one frame of him: worked out once, used by both draw calls */
  const BONES = 0.95;
  /* what happens when nothing happens, over eighteen seconds: he notices you (the lids go all the way up, and he comes down to have a look), the mop drums its strings on your page,
     and he falls asleep standing. u -1..1 along the strings */
  const idling = () => smooth(0, 1, G.idle);                           // whatever he is in the middle of, he does not drop it from one frame to the next
  const notice = (t, s) => (G.idle > 0 && !s.calm ? idling() * smooth(5, 6.3, t % 18.4) * (1 - smooth(8.2, 8.8, t % 18.4)) : 0);
  const drum = (t, s, u) => { if (!(G.idle > 0) || s.calm) return 0; const k = (t % 18.4 - 9.7) * 2.7 - (u + 1) * 0.62, n = Math.floor(k / 1.9), q = k - n * 1.9; return n >= 0 && n < 2 && q > 0 && q < 0.62 ? idling() * Math.sin(q / 0.62 * Math.PI) : 0; };
  const asleep = (t, s) => (G.idle > 0 && s.enraged < 0.5 ? idling() * track(t % 18.4, [[12.2, 0], [13.9, 1], [14.7, 1], [14.78, -0.4, true], [15.5, 0]]) : 0);
  /* s.load: how much you have ready on the page and have not struck yet. A glance at it, then the lids go up and something runs down that long face, then he holds on to the only one he trusts */
  function nerves(p, s, t) {
    const n = s.load || 0; if (n <= 0 || (s.mood !== 'idle' && s.mood !== 'smug' && s.mood !== 'think')) return p;
    const a = smooth(0.12, 0.34, n), b = smooth(0.38, 0.66, n), c = smooth(0.66, 1, n), look = a * smooth(0.2, 0.32, (t % 1.7) / 1.7) * (1 - smooth(0.82, 0.92, (t % 1.7) / 1.7)), o = { ...p };
    o.lead = mix(p.lead, [0.45, 0.95, 1], look * (1 - c * 0.4)); o.lid = p.lid.map((v, i) => Math.min(v, lerp(v, [0.3, 0.24][i], a * 0.3 + b * 0.7))); o.sweat = Math.max(p.sweat, b * 0.7 + c * 0.3); o.pupil = lerp(p.pupil, 0.13, b); o.slant = lerp(p.slant, -0.3, b); o.mouth = mix(p.mouth, { w: 18, l: 2, r: 2, top: 1 }, b); o.brow = mix(p.brow, [[14, -0.45], [16, -0.5]], b * 0.5 + c * 0.5);
    if (c > 0) {                                                       // he picks her up and holds on
      const j = shiver(t, 31, c); o.x = lerp(p.x, -12, c) + j; o.y = lerp(p.y, -34, c); o.turn = lerp(p.turn, 0.34, c); o.size = lerp(p.size, 0.94, c); o.yaw = lerp(p.yaw, -0.4, c); o.hair = lerp(p.hair, 0.08, c); o.veil = lerp(p.veil, 0, c);
      o.stay = lerp(p.stay, 0, c); o.mop = mix(p.mop, [-104 + j, -138], c); o.aim = lerp(p.aim, -1.96, c); o.grab = lerp(p.grab, 72, c); o.fan = lerp(p.fan, 0.8, c); o.long = lerp(p.long, 1.16, c); o.left = mix(p.left, [-258, -236], c);
      o.on = c > 0.24 ? 0 : p.on; o.hand = mix(p.hand, [-34 + j, -58], c); o.hand[1] += 46 * Math.sin(Math.PI * c); o.wrist = lerp(p.on > 0.5 ? 3.1 : p.wrist, 4.36, c); o.fingers = mix(p.fingers, { curl: [0.3, 0.34, 0.38, 0.42], spread: 0.3, thumb: -0.4, tuck: 0.4, lean: 0 }, c); o.right = mix(p.right, [246, -8], c); o.sign = [p.sign[0], p.sign[1], shiver(t, 31, 0.012 * c)];
    }
    return o;
  }
  /* when his trick goes off he does it, whatever the game has just told his face */
  const BUSY = { hurt: 1, dying: 1, crossed: 1, roar: 1, dread: 1 };
  function working(s, t) { const u = t - W.t0; return W.live && t - W.seen < 0.3 && u >= 0 && u < SWEEP.dur && !BUSY[s.mood] ? { ...s, mood: 'attack', moodT: u, lift: 0 } : s; }
  /* from half health on. The eyes are open now, and he smiles. Nobody had ever seen his teeth */
  function worse(p, s, t) {
    const o = { ...p }, m = s.mood, calmly = m === 'idle' || m === 'think' || m === 'smug' ? 1 : 0;
    if (calmly) { o.lid = m === 'smug' ? [0.05, 1] : [-0.1, -0.1]; o.pupil = 0.12; o.sag = 0.5; o.slant = 0; o.brow = [[17 + 2 * Math.sin(t * 1.1), -0.2], [19, -0.2]]; o.mouth = { w: 50, l: -14, r: -16, top: 5, open: 27 + 2 * Math.sin(t * 1.9), teeth: 1, box: 5, grit: 1 }; if (m === 'idle') { o.x = -14; o.y = 4; o.turn = 0.12 + 0.05 * Math.sin(t * 0.8); o.size = 1.05; o.yaw = 0; } }
    else if (m === 'windup' || m === 'attack') { if (m === 'windup') { o.mop = [p.mop[0], p.mop[1] - 30]; o.hand = [p.hand[0], p.hand[1] - 30]; o.y = p.y - 8; } o.lid = [0.12, 0.12]; o.mouth = { ...p.mouth, w: 32, l: 4, r: 4, open: 19, teeth: 1, box: 5, grit: 1 }; }
    return o;
  }
  function frame(t, s0) {
    const s = working(s0, t); let p = G.pose(s, t); K = s.enraged > 0.5 ? DROWNED : OFFICE; const jump = t === G.t && (s.mood !== G.mood || Math.abs(s.moodT - G.mt) > 0.05), dt = jump ? 9 : t - G.t, D = G.lag, calm = s.calm ? 0.35 : 1; G.t = t; G.mood = s.mood; G.mt = s.moodT;
    { const on = s.mood === 'idle' ? 1 : 0; G.idle = dt < 0 || dt > 0.3 || G.idle === undefined ? on : on ? Math.min(1, G.idle + dt / 0.5) : Math.max(0, G.idle - dt / 0.16); }
    const awake = 1 - smooth(0.3, 0.62, s.load || 0), see = notice(t, s) * awake, nap = asleep(t, s) * awake, still = 1 - see; p = nerves(p, s, t);
    const breath = Math.sin(t * 1.25), sway = Math.sin(t * 0.55), blow = s.hurt * s.hurt, hx = lerp(p.x + sway * 6 * calm, -8, see) + noise1(t * 40, 6) * 9 * blow * calm, hy = -190 + p.y - breath * 2.6 * calm * still + see * 30 + 20 * nap - 7 * blow - (s.beat || 0) * 2, a = lerp(p.turn + Math.sin(t * 0.55 - 0.5) * 0.03 * calm, 0.05, see) + 0.06 * Math.max(0, nap), k = p.size * BONES * (1 + see * 0.13), ca = Math.cos(a) * k, sa = Math.sin(a) * k;
    const near = W.lane && !W.live && t >= W.seen && t - W.seen < 0.3 && W.left <= 1 && s.mood !== 'dying' ? 0.72 : 0, ready = D.up(near, dt), q = corner(78, -44), lift = Math.max(smooth(0, 1, s.lift), clamp(ready)) * p.stay, mx = lerp(p.mop[0], q.x, p.stay) - 26 * lift, my = lerp(p.mop[1], q.y, p.stay) - 108 * lift, aim = p.aim - 0.04 * lift + 0.022 * Math.sin(t * 0.47) * p.stay * calm, ux = Math.cos(aim), uy = Math.sin(aim);
    const two = [mx + ux * p.reach, my + uy * p.reach], afloat = smooth(0.4, 0.95, s.enraged) * (s.mood === 'dying' ? 1 - smooth(0.2, 1.7, s.moodT) : 1), rides = p.on > 0.5 ? afloat : 0, hand = [lerp(p.hand[0] + rides * (7 * Math.sin(t * 0.9) + 14), two[0], p.both), lerp(p.hand[1] + rides * (-22 + 5 * Math.sin(t * 1.7 + 4)), two[1], p.both) + (p.veil > 0.5 ? 0 : 84 * Math.sin(Math.PI * clamp(p.both)))];
    if (p.hair > 0.97) { if (!G.flying) { G.flying = true; G.falls++; } } else if (p.hair < 0.1) G.flying = false;
    const lx = D.hx(hx, dt) - hx, ly = D.hy(hy, dt) - hy, up = (x, y) => [hx + x * ca - y * sa, hy + x * sa + y * ca], top = up(1, -127), ask = [0, 0.15, -0.12, 0.2, -0.17][G.falls % 5] * (1 - p.hair), cap = { x: top[0] + clamp(lx * 0.2, -15, 15) + ask * 46, y: top[1] - 30 * p.hair + clamp(ly * 0.24, -16, 2), a: a * 0.9 + clamp(lx * 0.005, -0.25, 0.25) + ask };      // the clamp sits loose: his head moves, and it comes along. ask: and after a fright it never lands quite the way it was
    return G.now = { p, t, s, s0, afloat, calm, jump: dt < 0 || dt > 0.3, breath, see, nap, blow, hx, hy, a, k, up, cap, into: (x, y) => { const X = x - hx, Y = y - hy, d = k * k; return [(X * ca + Y * sa) / d, (Y * ca - X * sa) / d]; },
      lx, ly, kx: D.kx(hx, dt) - hx, ky: D.ky(hy, dt) - hy, jx: (D.jx(hx, dt) - hx) * still, jy: (D.jy(hy, dt) - hy) * still, mx: D.mx(mx, dt) - mx, my: D.my(my, dt) - my, mop: { x: mx, y: my, a: aim, ux, uy, lift }, rest: q, one: [mx + ux * p.grab, my + uy * p.grab], hand };
  }

  /* ================================================================ FACE */
  /* an eye with thirty-one years on it. The lid is a blind that is nearly down, the lower lid has let go, and you see the wet inside.
     e: x y r, top 0 open .. 1 shut, slant (+ angry), sag 0..1, look, pupil share of r. c: {lid, wet, white, ink, fold} */
  function lamp(g, d, e, c) {
    const { x, y, r } = e, sag = 11 * e.sag, top = clamp(e.top, -0.12, 1), h = y - r + 2 * r * top, a = e.slant * r * d;
    if (e.wince > 0.5) {                                               // screwed shut
      line(g, [[x - d * r * 0.9, y - 17, 1.6], [x + d * r * 0.1, y - 5, 7.4], [x + d * r * 0.8, y + 1, 8.6, 1], [x, y + 6, 7], [x - d * r * 0.8, y + 18, 1.4]].map((q) => [x * 2 - q[0], q[1], q[2], q[3]]), c.ink); for (const [u, v] of [[-10, -4], [2, 0], [14, -3]]) line(g, [[x - d * r * 1.02, y + u, 0.6], [x - d * (r * 1.24), y + u + v * 0.5, 3], [x - d * r * 1.5, y + u * 1.7, 0.6]], c.ink);
    } else {
      const socket = (k) => { g.beginPath(); g.moveTo(x - r * 1.1 - k, y); g.bezierCurveTo(x - r * 1.14 - k, y - r * 1.34 - k, x + r * 1.14 + k, y - r * 1.34 - k, x + r * 1.1 + k, y); g.bezierCurveTo(x + r * 1.1 + k, y + r * 1.1 + sag * 1.2 + k, x - r * 1.1 - k, y + r * 1.1 + sag * 1.2 + k, x - r * 1.1 - k, y); g.closePath(); };
      socket(3.4); g.fillStyle = c.ink; g.fill(); socket(0); g.fillStyle = c.wet; g.fill(); g.save(); socket(0); g.clip();
      dot(g, x, y, r + 2.4, r + 2.4, c.ink); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.fillStyle = c.white; g.fillRect(x - r, y - r, r * 2, r * 2);
      const p = Math.max(1.6, r * e.pupil), px = x + e.look.x * r * 0.56, py = y + e.look.y * r * 0.52 + 1; dot(g, px, py, p, p, c.ink); if (p > 4) dot(g, px - p * 0.34, py - p * 0.36, p * 0.3, p * 0.3, c.white); g.restore();
      if (top > 0.01) { g.beginPath(); g.moveTo(x - r * 1.3, y - r * 1.5); g.lineTo(x + r * 1.3, y - r * 1.5); g.lineTo(x + r * 1.3, h + a); g.quadraticCurveTo(x, h + r * 0.26, x - r * 1.3, h - a); g.closePath(); g.fillStyle = c.lid; g.fill(); line(g, [[x - r * 1.3, h - a - 1, 4], [x, h + r * 0.13, 5.4], [x + r * 1.3, h + a - 1, 4]], c.ink); }
      g.restore(); if (top > 0.3) line(g, [[x - r * 0.86, y - r * 0.46, 0.6], [x, y - r * 0.8, 3], [x + r * 0.86, y - r * 0.46, 0.6]], c.ink);
    }
    const b = y + r + sag; line(g, [[x - r * 0.98, b - 5, 0.6], [x - r * 0.1, b + 9, 4.6], [x + r * 1.02, b - 6, 0.8]], c.fold); line(g, [[x - r * 0.8, b + 7, 0.6], [x, b + 18, 3.6], [x + r * 0.86, b + 5, 0.6]], c.fold); line(g, [[x - r * 0.52, b + 19, 0.5], [x + 1, b + 26, 2.4], [x + r * 0.6, b + 16, 0.5]], c.fold);
  }
  /* m: w half width, l r corners (- is up), top the middle of the upper lip, open, teeth 0..1, box: 2 is a round hole, more is a letter box. His teeth are tiles. He did the bathroom at the same time */
  function gob(g, m, c) {
    const W = m.w, N = 16, box = m.box || 2.4, yt = (u) => lerp(u < 0 ? m.l : m.r, m.top, 1 - u * u), yb = (u) => yt(u) + Math.max(0, m.open) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), box)), 0.62);
    const path = (e) => { g.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1; g.lineTo(u * (W + e), yt(u) - e * (0.35 + 0.65 * (1 - u * u))); } for (let i = N; i >= 0; i--) { const u = i / N * 2 - 1; g.lineTo(u * (W + e), yb(u) + e * (0.35 + 0.65 * (1 - u * u))); } g.closePath(); };
    path(m.open > 2 ? 4.6 : 2.8); g.fillStyle = c.ink; g.fill();
    { const z = Math.min(1, W / 26); for (const [d, y] of [[-1, m.l], [1, m.r]]) line(g, [[d * (W + 1), y - 7 * z, 0.6], [d * (W + 5 * z + 1), y + 2 * z, 3.6 * z + 0.4], [d * (W + 2), y + 12 * z, 0.6]], c.ink); }
    if (m.open < 4) { for (const [u, y] of [[-0.2, -10], [-0.55, 3.4], [0.36, 3.6]]) line(g, [[u * W - 0.6, yt(u) + y, 0.5], [u * W, yt(u) + y + 3.4, 2.2], [u * W + 0.8, yt(u) + y + 7, 0.5]], c.ink); return; }
    g.save(); path(0); g.clip(); if (m.open > 34) { dot(g, 2, yb(0) + 4, W * 0.72, m.open * 0.34, c.tongue); line(g, [[2, yb(0) - m.open * 0.24, 0.8], [3, yb(0) - 2, 3.6]], c.ink); if (box < 3) { line(g, [[1, yt(0) + 10, 5], [2, yt(0) + 28, 6]], c.tongue); dot(g, 2, yt(0) + 32, 6, 7, c.tongue); } }
    if (m.teeth > 0.05) {
      const n = Math.max(3, Math.round(W * 2 / 14.5)), grit = m.open < 30 || m.grit ? 1 : 0; g.fillStyle = c.teeth;
      const tile = (u0, u1, a, b) => { const e = 1.3; g.beginPath(); g.moveTo(u0 * W + e, a(u0) + e); g.lineTo(u1 * W - e, a(u1) + e); g.lineTo(u1 * W - e, b(u1) - e); g.lineTo(u0 * W + e, b(u0) - e); g.closePath(); g.fill(); }, mid = (u) => (yt(u) + yb(u)) / 2;
      for (let i = 0; i < n; i++) { const u0 = -1 + 2 * i / n, u1 = u0 + 2 / n; g.fillStyle = i === n - 2 ? c.odd : c.teeth; tile(u0, u1, (u) => yt(u) - 2, (u) => (grit ? mid(u) : yt(u) + 15 * m.teeth)); g.fillStyle = c.teeth; if (grit) tile(u0, u1, (u) => (grit ? mid(u) : yb(u) - 12 * m.teeth), (u) => yb(u) + 2); }
    }
    g.restore();
  }

  /* The mop he wears: side, how far out it falls, how long. All of it comes out from under the clamp, goes over the edge and then straight down, whatever his head is doing. Side 0 hangs down in front.
     p.hair 1: it has left him. When the water is in, the ends lie on it and go wherever it goes */
  const HAIR = [[-1, 1, 146], [1, 1, 168], [-1, 0.55, 186], [1, 0.55, 212], [-1, 0.1, 160], [1, 0.1, 186]], FRINGE = [[-1, 0.96, 108], [1, 0.8, 118], [-1, 0.56, 136], [1, 0.28, 152], [0, -21, 40], [0, 15, 58]], STRAY = FRINGE.slice(4);
  function strands(g, Z, list, front) {
    const { p, t, up, lx, ly, calm, cap, k, afloat: wet } = Z, wild = p.hair, ca = Math.cos(cap.a) * k, sa = Math.sin(cap.a) * k, on = (x, y) => [cap.x + x * ca - y * sa, cap.y + x * sa + y * ca];
    list.forEach(([d, o, len], i) => {
      const w = Math.sin(t * 0.9 + i * 1.3) * 1.8 * calm, sd = i * 3 + (front ? 1 : 0);
      if (!d) { const q = on(o, 8), b = (o < 0 ? -1 : 1) * 1.5 * wild, f = (u) => [q[0] + Math.sin(b) * len * u + (lx * 0.5 + w) * u * u, q[1] + Math.cos(b) * len * u + ly * 0.4 * u]; cord(g, [q, f(0.25), f(0.5), f(0.75), f(1)], 13, K.yarn, sd); return; }
      const r0 = on(d * (15 + o * 28), 7), r1 = front ? up(d * (36 + o * 26), -130 + o * 9) : up(d * (44 + o * 32), -134 + o * 8), r2 = front ? up(d * (66 + o * 24), -100 + o * 20) : up(d * (76 + o * 38), -100 + o * 30), bow = 4 * Math.sin(i * 2.7 + 1); if (front) r2[0] += d * 58 * k * Math.max(0, -d * Math.sin(Z.a));
      const b = cap.a + d * (1.1 + o * 0.8 - (front ? 0.3 : 0)) + 0.07 * hash(i * 7), ax = Math.sin(b), ay = -Math.cos(b), z = len * (front ? 0.5 : 0.62), kink = (i % 2 ? 1 : -1) * 3 + shiver(t + i, 34, 1.4), up_ = (u, q, n) => [lerp(q[0], r0[0] + ax * z * u - ay * n + lx * u * 0.8, wild), lerp(q[1], r0[1] + ay * z * u + ax * n + ly * u * 0.8, wild)];
      const f = (u) => {
        let X = r2[0] + bow * Math.sin(u * 4.4) + lx * u * u * 1.1 + w * u, Y = r2[1] + len * (1 + 0.42 * wet) * u + ly * u * 0.8; if (wild > 0.01) return up_(0.4 + u * 0.6, [X, Y], u === 0.7 ? kink : u === 0.4 ? -kink : 0);
        if (wet > 0.01) { const over = Y - tide(X, t, wet) + 5; if (over > 0) { X += d * over * 1.1 * wet; Y = lerp(Y, tide(X, t, wet) - 4 + 3 * hash(i), wet); } } return [X, Y];
      };
      cord(g, [r0, wild < 0.01 ? r1 : up_(0.2, r1, 0), wild < 0.01 ? r2 : up_(0.4, r2, 0), f(0.4), f(0.7), ...(wet > 0.01 ? [f(0.86)] : []), f(1)], 13.5, K.yarn, sd);
    });
  }
  /* From half health on it is not cotton that comes out of the clamp. It runs, out of both ends and in a bow over his ears, and that is where the flood comes from.
     One fat stream a side, thick where a gulp is on its way down, and a thin one that got away. d, how far out it lands, how hard it starts, how fat */
  const JETS = [[-1, 150, 0.8, 3.4], [1, 152, 0.8, 3.4], [-1, 112, 0.5, 12.5], [1, 116, 0.5, 12.5]];
  function gush(g, Z) {
    const { t, cap, k, lx, ly, calm, afloat: wet } = Z, wild = Z.p.hair, ca = Math.cos(cap.a) * k, sa = Math.sin(cap.a) * k, Q = []; if (wet < 0.05) return;
    JETS.forEach(([d, far, up_, fat], i) => {
      const x0 = cap.x + d * 40 * ca, y0 = cap.y + d * 40 * sa + 3, p = [], reach = d * (far + 8 * Math.sin(t * 2.3 + i) * calm) * (0.6 + 0.4 * wet) * (1 + 0.3 * wild), vy = 150 * up_ * (1 + 1.4 * wild), fall = tide(x0 + reach, t, wet) - y0 + vy;
      for (let j = 0; j <= 17; j++) { const u = j / 17; p.push([x0 + reach * u + lx * u * u * 1.2, y0 - vy * u + fall * u * u + ly * 0.5 * u * (1 - u), Math.max(1.3, fat * wet * (0.55 + 0.5 * u + (0.08 + 0.2 * u) * Math.sin(j * 1.15 - t * (Z.s.calm ? 3 : 14) + i * 2.1)))]); }
      p.forEach((q, j) => { const a = p[Math.max(0, j - 1)], b = p[Math.min(17, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; q.push((b[1] - a[1]) / l, (a[0] - b[0]) / l); }); Q.push(p);
    });
    /* off: where in the stream, -1 .. 1, w(j): how wide there */
    const run = (p, off, w, j0 = 0, j1 = 17) => { for (let j = j0; j <= j1; j++) { const q = p[j], z = off * q[2] + w(q, j); g[j === j0 ? 'moveTo' : 'lineTo'](q[0] + q[3] * z, q[1] + q[4] * z); } for (let j = j1; j >= j0; j--) { const q = p[j], z = off * q[2] - w(q, j); g.lineTo(q[0] + q[3] * z, q[1] + q[4] * z); } g.closePath(); }, all_ = (fn, c) => { g.beginPath(); Q.forEach(fn); g.fillStyle = c; g.fill(); };
    all_((p) => run(p, 0, (q) => q[2] + 3.4), C.ink); all_((p) => run(p, 0, (q) => q[2]), C.accent); all_((p, i) => { if (i > 1) run(p, 0.62 * JETS[i][0], (q) => q[2] * 0.3); }, C.deep);
    all_((p, i) => { if (i < 2) return; for (const [o, off, w] of [[0, -0.52, 0.24], [0.5, -0.1, 0.15], [0.27, -0.74, 0.13]]) { const u = Stage.calm ? 0.3 : (t * 1.5 + o + i * 0.21) % 1.3 - 0.3, a = Math.max(0, Math.floor(u * 17)), b = Math.min(17, a + 6); if (b - a > 1) run(p, off * JETS[i][0], (q, j) => q[2] * w * Math.sin(Math.PI * (j - a) / (b - a)), a, b); } }, C.pale);
    JETS.forEach(([d], i) => {
      const [x, y] = Q[i][17]; if (i > 1) suds(g, [[x - 15, y + 1, 8], [x + 13, y, 9], [x, y - 5, 11 + Math.sin(t * 9 + i)], [x + 25 * d, y + 3, 5.4]]);
      if (!Stage.calm) for (let j = 0; j < 3; j++) { const u = (t * 1.7 + j / 3 + i * 0.19) % 1, r = 5 * (1 - u) * wet, X = x + (j - 1) * 30 * u + d * 5 * u, Y = y - 6 - 40 * Math.sin(u * Math.PI) * (0.6 + 0.4 * hash(i * 3 + j)); if (r > 1) { dot(g, X, Y, r + 2.2, r + 2.2, C.ink); dot(g, X, Y, r, r, C.pale); } }
    });
  }
  function clampOn(g, Z) { const q = Z.cap; at(g, q.x, q.y, q.a, Z.k, () => { G.screw.draw(g, C.pale, C.ink); G.screw.within(g, () => poly(g, [[6, -40], [24, -40], [24, 6], [1, 6], [1.6, -20]], C.accent)); line(g, [[-1.4, -38, 4.4], [1.6, -26, 3.4]], C.ink); for (const y of [-11.6, -16]) line(g, [[-7.4, y + 2.4, 1.4], [7.4, y, 2.8]], C.ink); G.bar.draw(g, K.clamp, C.ink); G.bar.within(g, () => { G.barSh.fill(g, C.deep); G.barHi.fill(g, C.pale); line(g, [[-60, 3.6, 2.4], [0, 3, 3.4], [44, 2.4, 2.4]], C.ink); }); for (const x of [-42, 32]) dot(g, x, -4, 3.2, 3.2, C.ink); }); }
  /* x, y, turn: it hangs from between his eyes, nearly straight down, and it comes last */
  const hung = (Z) => [lerp(Z.p.yaw, 0, Z.see) * 13, Z.p.nod * 10 - 12, -0.55 * Z.a - clamp(Z.jx * 0.007, -0.45, 0.45)];
  function nose(g, c) { G.nose.draw(g, c.fill, c.ink); G.nose.within(g, () => G.noseSh.fill(g, c.ink)); G.noseHi.fill(g, c.fill === C.pale ? C.accent : C.pale); G.nostril.fill(g, c.ink); }
  /* a blink takes him most of half a second */
  const heavy = (t, long = 0.44) => { const k = (t % 4.7 + 4.7) % 4.7 / long; return k < 1 ? Math.pow(Math.sin(k * Math.PI), 0.55) : 0; };
  const TIRED = [[9, 5], [26, -6], [48, -3], [66, 15], [74, 36]], ANGRY = [[7, 15], [25, 5], [46, -7], [64, -17], [80, -29]], SORRY = [[10, -13], [27, -14], [48, -4], [66, 16], [75, 38]];
  /* it grows, it lets go: [size, how far it has fallen] */
  const drip = (t, s) => { if (!(G.idle > 0) || s.calm) return null; const u = t % 7.3; if (u < 2.6 || u > 5.6) return null; const r = 6.6 * idling() * smooth(2.6, 5, u), f = Math.max(0, u - 5.1); return [r, 1.5 * smooth(4.6, 5.1, u) + 900 * f * f]; };
  function head(g, Z) {
    const { p, t, s, hx, hy, a, k, jx, jy, see } = Z, c = K.skin, m = { ...p.mouth }, gx = Math.sin(a), gy = Math.cos(a), djx = (jx * gy + jy * gx) * 0.9 + gx * 8, djy = (jy * gy - jx * gx) * 0.7, Y = lerp(p.yaw, 0, see), drop = Math.max(0, m.open - 16) * 0.86;
    const flab = (x, y, o) => { const v = smooth(34, 140, y) * (0.35 + 0.65 * smooth(16, 70, Math.abs(x))), w = drop * smooth(84, 142, y) * (1 - 0.45 * smooth(34, 96, Math.abs(x))); o[0] = x * (1 - w * 0.0016) + djx * v; o[1] = y + djy * v + w; };
    g.save(); g.translate(hx, hy); g.rotate(a); g.scale(k, k);
    G.ear.draw(g, c.fill, c.ink); G.earLn.fill(g, c.ink);
    G.face.draw(g, c.fill, c.ink, flab); G.face.within(g, () => { G.dark.fill(g, c.ink, flab); G.darkFe.fill(g, c.ink, flab); }, flab);
    const ny = p.nod * 7; at(g, Y * 7, ny - 4 * see, 0, 1, () => { G.prune.fill(g, c.prune, flab); G.wrinkles.fill(g, c.fold); G.folds.fill(g, c.fold, flab); });
    // eyes
    const look0 = G.look(s, t, hx, hy), look = { x: lerp(lerp(look0.x, p.lead[0], p.lead[2]), 0.06, see), y: lerp(lerp(look0.y, p.lead[1], p.lead[2]), 0.3, see) }, shut = s.mood === 'dying' ? 1 : K === DROWNED ? 0 : idling() * (1 - smooth(0, 0.1, see)), nap = Math.max(0, Z.nap);
    { const u = t % 7.3, q = !s.calm ? idling() * smooth(4.7, 4.85, u) * (1 - smooth(5.7, 5.9, u)) * (1 - see) : 0; look.y = lerp(look.y, 1, q); look.x = lerp(look.x, 0, q); }      // he watches it go
    if (s.talk > 0.05) { const q = Math.max(0, Math.sin(t * 9.5)) * (0.55 + 0.45 * Math.sin(t * 3.1)); m.open += s.talk * 6.5 * q * (m.open > 12 ? 1.6 : 1); m.w -= 4 * s.talk * q; if (s.mood === 'idle' && Math.sin(t * 0.9) > 0.35) { look.x = lerp(look.x, 0.95, s.talk); look.y = lerp(look.y, 0.5, s.talk); } }      // he hardly opens his mouth for it, and looks at the sign to see whether it agrees. It does
    for (const [i, d] of [[0, -1], [1, 1]]) lamp(g, d, { x: d * 35 + Y * 9, y: ny, r: 25 * (1 + 0.1 * see), top: lerp(Math.max(p.lid[i] + (1 - p.lid[i]) * nap, shut * heavy(t - i * 0.07, lerp(0.44, 0.2, smooth(0.3, 0.7, s.load || 0)))), -0.1, see), slant: p.slant * (1 - see), sag: p.sag, look: { x: lerp(look.x, -d * 1.16, p.cross), y: lerp(look.y, 0.12, p.cross) }, pupil: lerp(lerp(p.pupil, 0.27, p.cross), 0.13, see), wince: p.wince[i] }, c);
    for (const [i, d] of [[0, -1], [1, 1]]) {                          // his eyebrows are what was left of the mop
      const b = p.brow[i], x = Y * 8 + d * 3 * Math.max(0, -b[1]), y = -38 - b[0] + ny - 20 * see + 5 * nap, q = lerp(b[1], -0.1, see), to = q > 0 ? ANGRY : SORRY, u = Math.min(1.2, Math.abs(q)); for (const [e, w] of [[10, 9.5], [5, 10.5], [0, 11.5]]) cord(g, TIRED.map((k, n) => [x + d * (lerp(k[0], to[n][0], u) - (n > 2 ? e * 0.5 : 0)) + (n > 3 ? jx * 0.1 : 0), y + lerp(k[1], to[n][1], u) - e * [0.4, 1, 0.7, 0.2, -0.3][n] + (n > 3 ? jy * 0.1 : 0)]), w, K.yarn, i * 2 + 5 + e);
    }
    // mouth, nose
    at(g, Y * 9 + djx * 0.4, 118 + ny * 1.6 + djy * 0.4, 0, 1, () => { gob(g, m, c); });
    const [nx, nh, nr] = hung(Z); at(g, nx, nh, nr, 1, () => nose(g, c));
    const wet = drip(t, s); if (wet) at(g, nx - Math.sin(nr) * 105, nh + Math.cos(nr) * 105, -a, 1, () => { const [r, y] = wet; F.drop(g, 0, y + r * 1.2, r, Math.PI / 2, C.accent, c.ink); if (r > 3) dot(g, -r * 0.3, y + r * 1.1, r * 0.22, r * 0.36, C.pale); });
    if (p.sweat > 0.1) for (let i = 0; i < 2; i++) { const u = (t * 0.42 + i * 0.5) % 1, x = -68 + 4 * Math.sin(u * 6) - 14 * smooth(0.5, 1, u), y = -78 + u * 200; F.drop(g, x + (i ? 128 : 0), y, 6.4 * p.sweat * Math.min(1, u * 6, (1 - u) * 8), Math.PI / 2, C.accent, c.ink); }
    g.restore();
  }
  /* the ear that has held his keys since the first day, when his hands were full */
  function pull(g, Z) {
    const { p, t, up, into, kx, ky, hand } = Z, e = up(84, 58), q = [lerp(e[0] + 18 + kx * 0.8, hand[0] + 2, p.keys), lerp(e[1] + 18 + ky * 0.6, hand[1] - 34, p.keys)], z = into(q[0], q[1]);
    at(g, Z.hx, Z.hy, Z.a, Z.k, () => { const w = (x, y, o) => { const v = smooth(20, 62, y), cx = lerp(85, z[0], v), n = lerp(1, 0.62, smooth(0.02, 0.5, v)) * lerp(1, 1.2, smooth(0.86, 1, v)); o[0] = cx + (x - 85) * n; o[1] = y < 20 ? y : lerp(20, z[1] + (y - 62) * 0.9, (y - 20) / 42); }; G.long.draw(g, K.skin.fill, C.ink, w); G.longLn.fill(g, C.ink); });
    keyring(g, Z, q[0], q[1] - 4, kx * 0.02);
  }
  function keyring(g, Z, x, y, a) {
    const t = Z.t; g.lineWidth = 9; g.strokeStyle = C.ink; g.beginPath(); g.arc(x, y + 24, 24, 0, TAU); g.stroke(); g.lineWidth = 4; g.strokeStyle = C.hot; g.stroke();
    for (const i of [0, 10, 1, 9, 2, 8, 3, 7, 4, 6, 5]) { const u = (i - 5) / 5, b = Math.PI / 2 - u * 1.25; at(g, x + Math.cos(b) * 24, y + 24 + Math.sin(b) * 24, -u * 0.95 + a + Math.sin(t * 1.2 + i) * 0.03, 0.92, () => G.key[(i * 2 + (i > 4 ? 1 : 0)) % 3].draw(g)); }
  }

  /* ================================================================ MAN, all of him */
  const withHim = (g, Z, fn) => { const y = Z.p.sink; if (y) { g.save(); g.translate(0, y); } fn(); if (y) g.restore(); };
  function student(g, t, s) {
    const Z = frame(t, s), { p, hx, hy, a, k, up, hand } = Z;
    g.save(); if (p.sink) g.translate(0, p.sink);
    at(g, hx + 15, hy + 27, a * 0.7, k * 1.02, () => G.shadow.fill(g, C.ink));
    { const e = up(0, -70); tube(g, [[-2, -340, 78], [lerp(-2, e[0], 0.5), lerp(-340, e[1], 0.5), 62], [e[0], e[1], 58]], K.skin.fill, { w: [2.4, 6], ink: C.ink, inside: (c, S, N) => F.combed(c, S, N, -0.12, C.ink, 9) }); }
    G.back.draw(g, C.deep, C.ink); G.back.within(g, () => { G.backSh.fill(g, C.ink); G.backFe.fill(g, C.ink); G.backLn.fill(g, C.ink); G.backRim.fill(g, C.deep); });
    puddle(g, Z); const wet = K === DROWNED; if (wet) gush(g, Z); else strands(g, Z, HAIR, false); head(g, Z); strands(g, Z, wet ? STRAY : FRINGE, true); clampOn(g, Z);
    if (BT.Doodles) at(g, hx, hy, a, k, () => { const Y = p.yaw, m = p.mouth; BT.Doodles.draw(g, t, { eyes: [[-35 + Y * 9, p.nod * 7, 27], [35 + Y * 9, p.nod * 7, 27]], mouth: [Y * 9, 116 + m.top + p.nod * 11, Math.max(28, m.w)], chin: [0, 146 + Math.max(0, m.open - 16) * 0.86], brow: [0, -72, 50], top: [2, -118, 70, 60], k: 1 }); });
    pull(g, Z);
    if (K === DROWNED && !s.calm) for (let i = 0; i < 4; i++) { const u = (t * 0.7 + i * 0.27) % 1, q = up([-104, -78, 92, 112][i], [44, 78, 92, 70][i]); F.drop(g, q[0], q[1] + 44 + u * u * 120, 5.4 * Math.min(1, u * 5), Math.PI / 2, C.accent, C.ink); }      // he is not going to be dry again
    if (s.mood === 'hurt' && s.moodT < 1.1 && struck > 0.45) { const u = s.moodT, q = up(p.yaw * 9 - 14, 126), x = q[0] - 250 * u, y = q[1] - 330 * u + 560 * u * u; at(g, x, y, -u * 11, 1.1, () => { poly(g, [[-11, -10], [11, -11], [12, 11], [-10, 12]], C.ink); poly(g, [[-7.6, -7], [7.6, -7.6], [8.4, 7.6], [-7, 8.4]], C.pale); line(g, [[-4, -3, 0.6], [-3, -5, 2], [2, -5, 0.6]], C.accent); }); for (let i = 0; i < 4; i++) { const v = u * (0.7 + 0.22 * i), X = q[0] - (150 + 50 * i) * v, Y = q[1] - (190 + 70 * (i % 2)) * v + 520 * v * v, r = 6 * (1 - u); if (r > 1) F.drop(g, X, Y, r, Math.atan2(520 * v - 110, -150), C.accent, C.ink); } }
    g.restore();
    const e = smooth(0.2, 0.95, s.enraged) * (s.mood === 'dying' ? 1 - smooth(0.2, 1.7, s.moodT) : 1); if (e > 0) fin(g, t, e, 1);      // and somebody has pulled the plug
    signpost(g, Z); if (p.over < 0.5) { withHim(g, Z, () => other(g, Z)); mopping(g, Z); }
    if (e > 0) { fin(g, t, e, 0); flood(g, t, e); }
  }
  /* what has run out of him since this morning. Every drop makes a ring. It is still there when he is not */
  function puddle(g, Z) {
    const { t, calm } = Z, out = 1 - smooth(0.05, 0.4, Z.s.enraged); if (out <= 0) return; if (Z.p.sink) { g.save(); g.translate(0, -Z.p.sink); } const x = 66, rx = 74 * out, wob = Math.sin(t * 1.1) * 1.2 * calm;
    for (const [e, c] of [[3, C.ink], [0, C.accent]]) { g.beginPath(); g.moveTo(x - rx - e, 6); g.bezierCurveTo(x - rx - e, -9 - e + wob, x - rx * 0.4, -10 - e, x - 6, -13 - e - wob); g.bezierCurveTo(x + rx * 0.5, -17 - e, x + rx + e, -10 - e - wob, x + rx + e, 6); g.closePath(); g.fillStyle = c; g.fill(); }
    line(g, [[x - rx * 0.7, -2, 0.8], [x - rx * 0.3, -7, 3], [x + 4, -9, 0.8]], C.pale);
    if (!Z.s.calm && !Z.p.sink) for (const [o, X] of [[0, 50], [0.55, 84]]) { const u = (t * 0.45 + o) % 1, y = -96 + u * u * 340; if (y < -8) F.drop(g, X, y, 5 * Math.min(1, u * 6), Math.PI / 2, C.accent, C.ink); else { const q = clamp((u - 0.51) / 0.4); if (q < 1) { g.lineWidth = 2.6 * (1 - q) + 0.4; g.strokeStyle = C.ink; g.beginPath(); g.ellipse(X, -6, 4 + 22 * q, 2 + 6 * q, 0, 0, TAU); g.stroke(); } } }
    if (Z.p.sink) g.restore();
  }
  /* how high it stands at x */
  const tide = (x, t, e) => lerp(30, -30, e) + Math.sin(x * 0.026 + t * 1.7) * 4.6 + Math.sin(x * 0.061 - t * 2.3) * 2.2;
  function flood(g, t, e) {
    const x0 = -430, x1 = 430, n = 44, top = (d) => { for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); g.lineTo(x, tide(x, t, e) + d); } }, fill = (d, c, runs) => { g.beginPath(); top(d); g.lineTo(x1, 44); if (runs) for (let i = 35; i >= 0; i--) { const x = lerp(x0, x1, (i + 0.5) / 36), l = 62 + 74 * Math.abs(hash(i * 5 + 2)) + 5 * Math.sin(t * 0.9 + i * 2); g.lineTo(x + 11, 46); g.quadraticCurveTo(x + 6, l * 0.7, x + 5, l); g.quadraticCurveTo(x, l + 8, x - 5, l); g.quadraticCurveTo(x - 6, l * 0.7, x - 11, 46); } g.lineTo(x0, 44); g.closePath(); g.fillStyle = c; g.fill(); };
    fill(-5, C.ink); fill(-1, C.pale); fill(5, C.accent); fill(17, C.deep, 1);      // and it runs down the front of the desk
    for (let i = 0; i < 9; i++) { const x = ((hash(i * 7) * 400 + t * (9 + 5 * hash(i))) % 460 + 460) % 460 - 230 + (i % 2 ? 0 : 0), y = tide(x, t, e); suds(g, [[x, y - 1, 6 + 3 * hash(i * 3)], [x + 9, y + 1, 4.6], [x - 8, y + 1, 4]]); }
  }
  /* it came up with the rest. It has right of way. back: it is on its way home behind him */
  function fin(g, t, e, back) {
    const u = (t % 13) / 13, go = back ? u > 0.5 && u < 0.97 : u > 0.08 && u < 0.34; if (!go || e < 0.9) return; const k = back ? (u - 0.5) / 0.47 : (u - 0.08) / 0.26, d = back ? 1 : -1, x = lerp(-300, 300, back ? k : 1 - k), y = tide(x, t, 1) + 6 + 34 * (1 - smooth(0, 0.12, k)) + 34 * smooth(0.88, 1, k), z = back ? 1 : 0.56;
    at(g, x, y, Math.sin(t * 3) * 0.05, z * d, () => { G.fin.draw(g, C.deep, C.ink); G.fin.within(g, () => G.finSh.fill(g, C.ink)); line(g, [[-12, -8, 0.8], [4, -30, 4], [22, -48, 1]], C.accent); line(g, [[-40, -6, 0.8], [-64, 0, 5], [-104, 2, 0.8]], C.pale); }, z);
  }
  /* his left arm, and what it leans on */
  function other(g, Z) {
    const { p, t, s, hand } = Z, free = p.both < 0.5; arm(g, [214, -352], p.right, free ? [hand[0] + (p.wring > 0.5 ? 30 : 1), hand[1] + 2] : [hand[0] + 40, hand[1] - 4]);
    if (free && p.on > 0.5) at(g, hand[0], hand[1] + 66, 0, 1, () => drape(g, (i) => { const u = (t % 5.2) * 2.6 - i * 0.42; return Z.see < 0.1 && u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; }));
    else if (free && p.wring < 0.5) at(g, hand[0], hand[1], p.wrist, 1, () => { g.scale(-1, 1); if (p.keys > 0.6) { const n = t * 3.1, u = n % 1; at(g, 1, -58, Math.PI + 0.1 + 0.5 * Math.exp(-u * 9) * Math.cos(u * 24), 1.5, () => G.key[Math.floor(n) % 3].draw(g)); } glove(g, p.fingers, { back: true, down: [Math.sin(p.wrist), Math.cos(p.wrist)] }); });
  }

  /* ================================================================ SIGN
     It has an opinion. For every mood: the word, and what the little man in the triangle is doing. o: hips x y, body, head, arms and legs [upper, lower] as angles (0 is up) */
  const SLIP = [3, -76, -0.66, 0.3, [-2, -1.2], [0.8, 1.7], [1.2, 0.9], [2.1, 1.5]], FLAT = [-5, -61, -1.52, 0, [-2.2, -2.7], [-0.9, -0.3], [1.5, 1.5], [1.72, 1.6]], PROUD = [0, -73, 0, 0.05, [-2.5, 2.2], [2.5, -2.2], [2.95, 3.14], [3.35, 3.14]];
  const SAYS = {
    idle: ['WET', (t) => { const u = t % 7.4, k = Math.sin(t * 9) * 0.16; return track(u, [[0, SLIP], [2.7, SLIP], [2.95, FLAT, true], [4.3, FLAT], [4.9, PROUD], [6.7, PROUD], [7.1, SLIP, true]]).map((q, i) => (u < 2.7 || u > 7 ? (i > 3 ? [q[0] + k * (i % 2 ? 1 : -1), q[1] + k] : q) : q)); }],
    smug: ['HA', (t) => { const k = Math.abs(Math.sin(t * 9)); return [0, -74 - 2 * k, 0.1, 0.5 * k, [-2.4, 2.4], [2.4, -2.4], [2.8, 3.3], [3.5, 3]]; }],
    think: ['HM', (t) => [0, -74, 0.05, 0.15, [-2.6, -0.5 + 0.2 * Math.sin(t * 9)], [2.7, 3.1], [2.95, 3.14], [3.35, 3.14]]],
    rattled: ['HEY', (t) => { const k = Math.sin(t * 24) * 0.2; return [0, -76, 0, 0, [-0.8 + k, -0.3], [0.8 - k, 0.3], [2.6, 3.2], [3.7, 3.1]]; }],
    hurt: ['OW', () => [-6, -62, -1.5, 0, [-0.9, -0.4], [-2.2, -2.6], [1.55, 1.5], [1.2, 2]]],
    dread: ['2 MOPS', null],
    windup: ['FEET', (t) => { const k = Math.abs(Math.sin(t * 8)); return [0, -74 - 5 * k, 0, 0, [-1.7, -1], [1.7, 1], [2.4 - 0.7 * k, 3.6], [3.9 + 0.7 * k, 2.7]]; }],
    attack: ['FEET', (t) => [0, -80, 0, 0, [-1.4, -0.7], [1.4, 0.7], [1.8, 3.6], [4.5, 2.7]]],
    roar: ['31 YEARS', (t) => [4, -73, -0.75, -0.6, [-2.6, -2.9], [-2.2, -2.6], [2.9, 3.3], [3.3, 3.1]]],
    dying: ['HOME', (t) => { const k = Math.sin(t * 5); return [-14 + (t * 7) % 34, -74, 0.1, 0, [2.8 + 0.4 * k, 2.4 + 0.4 * k], [3.5 - 0.4 * k, 3 - 0.4 * k], [3.14 + 0.5 * k, 3.4 + 0.3 * k], [3.14 - 0.5 * k, 3.4 - 0.3 * k]]; }],
    crossed: ['RUDE', () => [0, -74, 0, -0.2, [-2.2, 1.4], [2.2, -1.4], [2.95, 3.14], [3.35, 3.14]]],
    deep: ['DEEP', (t) => { const k = Math.sin(t * 5) * 0.4; return [0, -56, 0, 0, [-0.5 + k, -0.2 + k], [0.5 - k, 0.2 - k], [3, 3.1], [3.3, 3.1]]; }],
    load: ['UM', (t) => [Math.sin(t * 22), -74, 0, 0, [-2.4, 0.6], [2.4, -0.6], [2.95, 3.3], [3.35, 3]]],
  };
  function little(g, o, c) {
    const go = (x, y, a, l) => [x + Math.sin(a) * l, y - Math.cos(a) * l], [x, y, body, nod, aL, aR, lL, lR] = o, n = go(x, y, body, 13), h = go(n[0], n[1], body + nod, 7.4);
    for (const [q, r, l] of [[n, aL, 7.6], [n, aR, 7.6], [[x, y], lL, 8.6], [[x, y], lR, 8.6]]) { const e = go(q[0], q[1], r[0], l), f = go(e[0], e[1], r[1], l); line(g, [[q[0], q[1], 5], [e[0], e[1], 4.6], [f[0], f[1], 4.2]], c); }
    line(g, [[x, y + 1, 7], [n[0], n[1], 7.4]], c); dot(g, h[0], h[1], 4.7, 4.7, c);
  }
  function signpost(g, Z) {
    const { p, s, t, calm } = Z, q = p.sign, key = (s.load || 0) > 0.5 && (s.mood === 'idle' || s.mood === 'think' || s.mood === 'smug') ? 'load' : s.mood === 'idle' && s.enraged > 0.5 ? 'deep' : SAYS[s.mood] ? s.mood : 'idle', S = G.sg, afloat = Z.afloat, wx = 7 * afloat * Math.sin(t * 0.9), wy = -22 * afloat + 5 * afloat * Math.sin(t * 1.7 + 4), wr = afloat * (0.09 + 0.07 * Math.sin(t * 1.3));
    if (S.key !== key || Z.jump) { const u = (t - S.t) / 0.26; if (Z.jump || !S.key) { S.old = key; S.t = t - 9; } else if (!(u >= 0 && u < 0.5)) { S.old = S.key; S.t = u >= 0.5 && u < 1 ? t - 0.26 * (1 - u) : t; } S.key = key; } let u = clamp((t - S.t) / 0.26); if (t < S.t) u = 1; const show = u < 0.5 ? S.old : key, turn = u < 1 ? Math.cos(u * Math.PI) : -1, hop = Math.sin(u * Math.PI) * 16, chat = s.talk * Math.max(0, Math.sin(t * 9.5 - 0.9));
    at(g, 176 + q[0] + wx, 4 + q[1] - hop - 3 * chat + wy, 0.02 + q[2] + wr + 0.07 * chat, 1, () => {
      const wide = Math.max(0.1, Math.abs(turn)); at(g, 9, -1, 0.05, wide, () => G.sign.black(g, C.ink), 1); g.scale(wide, 1); G.sign.draw(g, C.hot, C.ink); G.signIn.fill(g, C.pale); G.warn.fill(g, C.ink);
      const [say, man] = SAYS[show] || SAYS.idle, two = say.split(' ');
      G.warn.clip(g); if (man) little(g, man(t), C.hot); else for (const d of [-1, 1]) { line(g, [[d * 9, -92, 3.6], [d * 9, -70, 3.6]], C.hot); poly(g, [[d * 9 - 5, -72], [d * 9 + 5, -72], [d * 9 + 9, -58], [d * 9 - 9, -58]], C.hot); }
    });
    at(g, 176 + q[0] + wx, 4 + q[1] - hop - 3 * chat + wy, 0.02 + q[2] + wr + 0.07 * chat, Math.max(0.1, Math.abs(turn)), () => { const say = (SAYS[show] || SAYS.idle)[0], two = say.split(' '); if (two.length > 1) { word(g, two[0], 0, -40, 21, -0.02, C.ink); word(g, two[1], 0, -21, 20, -0.02, C.ink); } else word(g, say, 0, -33, say.length > 3 ? 25 : 28, -0.02, C.ink); }, 1);
  }

  /* ================================================================ MOP
     m: {x, y the clamp, a which way the stick goes from it}. The strings leave on the other side and gravity does the rest */
  const STRINGS = [], VEIL = [-1, 1, -0.92, 0.92, -0.84, 0.84, -0.76, 0.76, -0.68, 0.68, -0.6, 0.6, 0.52, 0.44, 0.36, 0.28, -0.1, 0.2, 0.11, 0.02]; for (const first of [0, 1]) for (let i = first; i < 20; i += 2) STRINGS.push(i / 9.5 - 1);
  function stick(g, m, from, to) { const a = [m.x + m.ux * from, m.y + m.uy * from], b = [m.x + m.ux * to, m.y + m.uy * to], nx = -m.uy, ny = m.ux, e = nx < 0 || (nx === 0 && ny < 0) ? -1 : 1; line(g, [[a[0] + nx * e, a[1] + ny * e, 18], [b[0] + nx * e, b[1] + ny * e, 18]], C.ink); line(g, [[...a, 11.5], [...b, 11.5]], C.hot); line(g, [[a[0] - nx * e * 3, a[1] - ny * e * 3, 2.2], [b[0] - nx * e * 3, b[1] - ny * e * 3, 2.2]], C.pale); }
  /* all of it, twisted between two fists: every string goes round once more than it wants to */
  function wrung(g, A, M, B, w, tight, t) {
    const n = 7, at_ = (u) => { const v = 1 - u; return [v * v * A[0] + 2 * u * v * (2 * M[0] - (A[0] + B[0]) / 2) + u * u * B[0], v * v * A[1] + 2 * u * v * (2 * M[1] - (A[1] + B[1]) / 2) + u * u * B[1]]; }, fat = (u) => w * 0.5 * (1 - 0.2 * Math.sin(u * Math.PI) + 0.07 * Math.sin(u * 44)), edge = (s, e) => { for (let i = 0; i <= 14; i++) { const u = s > 0 ? i / 14 : 1 - i / 14, q = at_(u); g.lineTo(q[0], q[1] - s * (fat(u) + e)); } };
    for (const [e, c] of [[3.4, C.ink], [0, K.yarn.fill]]) { g.beginPath(); edge(1, e); edge(-1, e); g.closePath(); g.fillStyle = c; g.fill(); }
    g.save(); g.beginPath(); edge(1, 0); edge(-1, 0); g.closePath(); g.clip(); const lean = 26 + 12 * tight, z = (B[0] - A[0]) / n; for (const q of [0, 1]) { g.beginPath(); for (let i = -2; i <= n + 1; i++) { const x = A[0] + (i + 0.5 * tight) * z, y = at_(clamp((i + 0.5) / n))[1], h = w * 0.62; if (q) { g.moveTo(x - 2.6, y + h); g.quadraticCurveTo(x + lean * 0.42 - 1, y + 2, x + lean - 2.4, y - h); g.lineTo(x + lean + 2.4, y - h); g.quadraticCurveTo(x + lean * 0.42 + 1, y + 2, x + 2.6, y + h); } else { g.moveTo(x + z * 0.52, y + h); g.lineTo(x + z * 0.96, y + h); g.lineTo(x + z * 0.96 + lean, y - h); g.lineTo(x + z * 0.7 + lean, y - h); } g.closePath(); } g.fillStyle = q ? C.ink : K.yarn.cold; g.fill(); } g.restore();
  }
  function strings(g, Z) {
    const { p, t, mop: m, calm, hand } = Z, flat = Math.max(p.stay * (1 - m.lift), p.press), drag = p.press > 0.5 ? 1.7 : 0.7, nx = -Math.sin(m.a), ny = Math.cos(m.a), W = p.wring, stiff = p.stiff;
    const tight = clamp((p.mouth.open || 0) / 12), sag = 9 - 7 * tight, P = (k) => [lerp(m.x + 8, hand[0] - 6, k), lerp(m.y, hand[1], k) + Math.sin(k * Math.PI) * sag], tail = (i, k) => [hand[0] + 14 + k * (26 + 8 * hash(i * 5)) + 4 * Math.sin(i), hand[1] + (i - 4) * 3.4 * (1 - k * 0.4) + k * k * (30 + 7 * hash(i * 3)) + Z.my * 0.3 * k];
    STRINGS.forEach((u, i) => {
      const under = i < 10 ? 1 : 0, r = Math.abs(u), h = hash(i * 9 + 4), h2 = hash(i * 5 + 1), b = m.a + Math.PI - u * p.fan, len = (80 + 24 * r + 13 * h + 9 * under) * p.long, dx = Math.cos(b) * len, dy = Math.sin(b) * len, far = 1 + 0.75 * clamp((1 - Math.sin(b)) / 2), hx = nx * u * 17, hy = ny * u * 17, sw = Math.sin(t * 1.15 + i * 1.9) * 2 * calm, lx = clamp(Z.mx * 0.9, -86, 86) + sw, ly = clamp(Z.my * 0.7, -70, 70), jag = (i % 2 ? 1 : -1) * 2.4 + Math.sin(t * 33 + i) * 1.4;
      const ex = dx * 0.62 * far + lx * far * far, ey = dy * 0.62 * far + len * 0.52 * far * far + ly * far * far, own = Math.hypot(dx * 0.62 * far, dy * 0.62 * far + len * 0.52 * far * far) + 12, taut = Math.min(1, own / (Math.hypot(ex, ey) || 1));      // they may fly, they may not stretch
      const hang = (k) => { const q = k * far, X = m.x - hx + (dx * 0.62 * q + lx * q * q) * taut, Y = m.y - hy + (dy * 0.62 * q + len * 0.52 * q * q + ly * q * q) * taut; if (!stiff) return [X, Y]; const z = k > 0.3 && k < 0.6 ? jag : k > 0.6 && k < 0.9 ? -jag : 0; return [lerp(X, m.x - hx + dx * 0.98 * k - dy / len * z, stiff), lerp(Y, m.y - hy + dy * 0.98 * k + dx / len * z, stiff)]; };
      /* on the page it slumps: down from the clamp, out over the paper, and the ends lie where they fell */
      const tap = flat > 0.9 && !p.press ? drum(t, Z.s, u) * 11 : 0, X = u * (58 + 6 * under + 5 * h) + 4 + 4 * h2, Y = 60 + 15 * under - 25 * r * r + 11 * h - tap, slump = [[m.x - hx, m.y - hy], [m.x + X * 0.5, m.y + 15 + 5 * r], [m.x + X * 0.9 + 5 * h2, m.y + 31 - 5 * r], [m.x + X * 1.03 - 3 * h2 + lx * drag * 0.55, m.y + 0.5 * (32 + Y) - 3 * r + (p.press ? ly * drag * 0.3 : 0)], [m.x + X * (1 + 0.1 * r) + 11 * h2 + lx * drag, m.y + Y + ly * (p.press ? drag * 0.6 : 0.4)]];
      const to = VEIL[i] * p.wig[0], V = p.veil, low = p.wig[1] * (1 + 0.05 * h - 0.12 * Math.abs(VEIL[i])), hung = [[m.x + to * 0.1, m.y - 4], [m.x + to * 0.62, m.y + 6 + 26 * VEIL[i] * VEIL[i]], [m.x + to * 0.98, m.y + low * 0.26], [m.x + to + sw * 0.6 + Z.mx * 0.3, m.y + low * 0.56], [m.x + to * 1.02 + sw + Z.mx, m.y + low]];
      if (W > 0.5 && i > 8) return;                                     // nine of them are enough for a tail
      cord(g, [0, 0.22, 0.48, 0.75, 1].map((k, n) => { const a = hang(k), c = slump[n], d = hung[n]; let x = lerp(a[0], c[0], flat), y = lerp(a[1], c[1], flat); if (V > 0) { x = lerp(x, d[0], V); y = lerp(y, d[1], V); } if (W > 0) { const z = W > 0.5 ? tail(i, k) : P(k); x = lerp(x, z[0], W); y = lerp(y, z[1], W); } return [x, y]; }), V > 0.5 ? lerp(10.5, 13.6, (p.wig[0] - 70) / 34) : 10.4, K.yarn, i);
    });
    if (W > 0.5) wrung(g, P(0), P(0.5), P(1), 38 - 9 * tight, tight, t);
    at(g, m.x, m.y, m.a + Math.PI / 2, 1, () => { G.clamp.draw(g, K.clamp, C.ink); G.clamp.within(g, () => G.clampSh.fill(g, C.ink)); dot(g, -12, 1, 3.4, 3.4, C.ink); dot(g, -12.6, 0.4, 1.6, 1.6, C.pale); });
  }
  /* a fist on something that runs in direction a. side -1: the right hand, its back wants to look left and up. 1: the other one */
  function grasp(g, x, y, a, side) { const bx = Math.sin(a), by = -Math.cos(a), good = bx * side - by * 0.8; at(g, x, y, a + Math.PI / 2, good >= 0 ? 1 : -1, () => fist(g), 1); }
  const backOf = (a, side, d) => { const bx = Math.sin(a), by = -Math.cos(a), k = bx * side - by * 0.8 >= 0 ? 1 : -1; return [bx * k * d, by * k * d]; };
  function mopping(g, Z) {
    const { p, mop: m, one, hand } = Z, b = backOf(m.a, -1, 44), let_ = p.alone > 0.4, W = let_ ? [one[0] - 30 * p.alone, one[1] - 24 * p.alone] : [one[0] + b[0], one[1] + b[1] - 3];
    withHim(g, Z, () => arm(g, [-206, -340], p.left, W)); stick(g, m, 14, 520); if (p.wring > 0.5) strings(g, Z);
    if (let_) withHim(g, Z, () => at(g, W[0], W[1], 2.7 + 0.25 * Math.sin(Z.t * 3), 1, () => glove(g, LIMP, { back: true, down: [0, -1], shade: 0.75 + Math.PI }))); else grasp(g, one[0], one[1], m.a, -1);
    if (p.wring > 0.5) grasp(g, hand[0], hand[1], 0.05, 1); else strings(g, Z); if (p.both >= 0.5) grasp(g, hand[0], hand[1], m.a, 1);
    if (p.veil > 0.6) at(g, Z.hx, Z.hy, Z.a, Z.k, () => { const [x, y, r] = hung(Z); at(g, x, y, r, 1, () => nose(g, K.skin)); });      // it was always going to be the nose
  }
  /* it has been thirty-one years, and there is always more in it */
  function squeeze(g, Z) {
    const { p, t, mop: m, hand } = Z, k = clamp(p.mouth.open / 12); if (p.wring < 0.9) return; const x0 = m.x + 30, x1 = hand[0] - 40;
    for (let i = 0; i < 7; i++) { const u = (t * (1.1 + 0.25 * hash(i)) + i * 0.29) % 1, x = lerp(x0, x1, 0.5 + 0.46 * hash(i * 7)), y = m.y + 16 + u * u * 74, r = (4 + 2.6 * k) * Math.min(1, u * 5); if (y < 26) F.drop(g, x, y, r, Math.PI / 2, C.accent, C.ink); else { const q = (y - 26) / 32; dot(g, x, 26, 5 + 13 * q + 2.4, (2 + 3.6 * q) * (1 - q * 0.4) + 2.2, C.ink); dot(g, x, 26, 5 + 13 * q, (2 + 3.6 * q) * (1 - q * 0.4), C.accent); } }
  }
  function studentHand(g, t, s) {
    const Z = G.now && G.now.t === t && G.now.s0 === s ? G.now : frame(t, s), p = Z.p;
    if (p.over > 0.5) { if (W.live) { g.save(); Stage.page(g); push(g, t, t - W.t0); g.restore(); } other(g, Z); mopping(g, Z); return; }
    if (p.wring > 0.5) squeeze(g, Z);
    if (p.stay > 0.5) { const m = Z.mop, on = 1 - smooth(4, 34, Math.hypot(m.x - Z.rest.x, m.y - Z.rest.y) + Math.abs(Z.my) * 0.7); if (on > 0.05) dot(g, Z.rest.x + 9, Z.rest.y + 50, 70 * on, 25 * on, C.ink); stick(g, m, 14, 40); strings(g, Z); if (m.lift > 0.5 && !s.calm) for (let i = 0; i < 3; i++) { const u = (t * 0.9 + i * 0.37) % 1, y = m.y + 92 + u * u * 70; if (y < 34) F.drop(g, m.x + [4, -16, 17][i], y, 4.4 * Math.min(1, u * 6), Math.PI / 2, C.accent, C.ink); } }
  }

  /* ================================================================ LANE  (page space)
     The row he will mop next is wet already: a rim of water with suds on it along both sides, a glint in every square, nothing on top of anybody's mark. The bucket at its end counts the turns.
     When it goes off it is one swipe. SWEEP holds the seconds, and both his arms and the page read it: up, slap, wait for it, go, off the edge */
  const SWEEP = { dur: 1.3, lift: 0.17, slap: 0.24, go: 0.35, end: 0.87, off: 1.0 };
  const W = { key: '', t0: -9, lane: null, live: false, seen: -9, left: 9, born: -9 };           // what the page told him last
  const gone = (u) => { const k = clamp((u - SWEEP.go) / (SWEEP.end - SWEEP.go)); return k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k); };      // how much of the lane is behind the mop
  function lane(a) {
    const c = a.cells || [], z = a.size || (c[0] && c[0].size) || 84, isRow = a.row !== undefined && a.row !== null ? true : a.col !== undefined && a.col !== null ? false : c.length < 2 || c[0].r === c[1].r;
    const x0 = a.x0 !== undefined ? a.x0 : c.length ? Math.min(...c.map((q) => q.x)) - z / 2 : -152, y0 = a.y0 !== undefined ? a.y0 : c.length ? Math.min(...c.map((q) => q.y)) - z / 2 : -168, n = isRow ? a.cols || c.length || 4 : a.rows || c.length || 4;
    const k = isRow ? (a.row !== undefined && a.row !== null ? y0 + z * (a.row + 0.5) : c.length ? c[0].y : y0 + z / 2) : a.col !== undefined && a.col !== null ? x0 + z * (a.col + 0.5) : c[0].x;
    let A = isRow ? [x0, k] : [k, y0], B = isRow ? [x0 + z * n, k] : [k, y0 + z * n]; const back = a.dir < 0; if (back) [A, B] = [B, A];
    return { A, B, z, n, row: isRow, back, len: z * n, ang: Math.atan2(B[1] - A[1], B[0] - A[0]), corner: isRow ? k - z < y0 : k - z < x0, ux: Math.sign(Math.round(B[0] - A[0])), uy: Math.sign(Math.round(B[1] - A[1])) };
  }
  /* foam: every bubble of a rail in three fills. q: [x, y, r] */
  function suds(g, q) {
    if (!q.length) return; const go = (f, c) => { g.beginPath(); for (const b of q) f(b); g.fillStyle = c; g.fill(); }, ring = (d, ox, k) => (b) => { const r = Math.max(0.1, b[2] * k + d); g.moveTo(b[0] + b[2] * ox + r, b[1] + b[2] * ox); g.arc(b[0] + b[2] * ox, b[1] + b[2] * ox, r, 0, TAU); };
    go(ring(2.4, 0, 1), C.ink); go(ring(0, 0, 1), C.accent); go(ring(-0.4, -0.16, 0.8), C.pale);
  }
  /* the small sign. he puts it up two turns before. nobody has ever read it */
  const warning = (g, x, y, k, a) => at(g, x, y, a, k, () => { for (const [e, c] of [[2.8, C.ink], [0, C.hot]]) poly(g, [[-7 - e, -31 - e], [7 + e, -31 - e], [13 + e, 1 + e * 0.6], [8.4, 1 + e * 0.6], [7, -3 + e * 0.4], [-7, -3 + e * 0.4], [-8.4, 1 + e * 0.6], [-13 - e, 1 + e * 0.6]], c); poly(g, [[0, -25], [7.6, -11], [-7.6, -11]], C.ink); g.fillStyle = C.hot; g.fillRect(-0.9, -20, 1.9, 4.6); g.fillRect(-0.9, -14, 1.9, 1.8); });
  const bucket = (g, x, y, k, t, n, hop) => at(g, x, y - Math.abs(Math.sin(t * 7)) * 7 * hop, Math.sin(t * 14) * 0.07 * hop, k, () => {
    const side = (e) => { g.beginPath(); g.moveTo(-20 - e, -15 - e); g.lineTo(20 + e, -15 - e); g.lineTo(15 + e, 20 + e); g.quadraticCurveTo(0, 25 + e, -15 - e, 20 + e); g.closePath(); };
    g.lineWidth = 6.4; g.strokeStyle = C.ink; g.lineCap = 'round'; g.beginPath(); g.moveTo(-19, -13); g.quadraticCurveTo(-13, -41, 6, -38); g.quadraticCurveTo(21, -35, 19, -13); g.stroke(); g.lineWidth = 2.6; g.strokeStyle = C.accent; g.stroke();
    side(3.2); g.fillStyle = C.ink; g.fill(); side(0); g.fillStyle = C.hot; g.fill(); g.save(); side(0); g.clip(); poly(g, [[9, -20], [30, -20], [30, 30], [4, 30]], C.ink); poly(g, [[-22, -8], [22, -8], [22, -4], [-22, -4]], C.ink); g.restore();
    dot(g, 0, -15, 23, 7.4, C.ink); dot(g, 0, -15, 19.6, 4.6, C.deep); suds(g, [[-11, -18, 6.4], [-2, -21 - Math.sin(t * 2), 8], [8, -18, 6.6], [14, -16, 4]]);
    if (n > 0) { g.lineJoin = 'round'; g.font = '27px Display'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = C.ink; g.strokeText(n, -1, 8); g.fillStyle = C.pale; g.fillText(n, -1, 8); }
  });
  /* what lay in the row, on its way out. It gets fatter the further it is pushed. x along the lane, y across */
  function sludge(g, x, z, k, t) {
    const n = 11, fat = z * (0.14 + 0.36 * k), q = [], R0 = rnd(Math.floor(t * 18) + 3), h = z * (0.34 + 0.14 * Math.min(1, k * 4)); for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, b = Math.sqrt(Math.max(0, 1 - u * u * 0.86)); q.push([x + z * 0.12 + fat * b * (0.9 + 0.32 * (i % 2)) + R0() * 3, u * h]); }
    const body = (e, dx, c) => { g.beginPath(); g.moveTo(x - z * 0.12, -h * 0.94 - e); q.forEach((p, i) => { const o = q[i - 1]; if (!o) g.lineTo(p[0] + e - dx, p[1] - e); else g.quadraticCurveTo(o[0] + (e + fat * 0.3) * (i % 2 ? 1 : 0.7) - dx, (o[1] + p[1]) / 2, p[0] + e * 0.9 - dx, p[1] + (i === n ? e : 0)); }); g.lineTo(x - z * 0.12, h * 0.94 + e); g.closePath(); g.fillStyle = c; g.fill(); };
    body(4.4, 0, C.ink); body(0, 0, '#1729b4'); body(0, fat * 0.62, C.ink); line(g, [[x + z * 0.1 + fat * 0.3, -h * 0.72, 1], [x + z * 0.12 + fat * 0.92, -h * 0.12, 3 + 5 * k], [x + z * 0.1 + fat * 0.5, h * 0.62, 1]], '#d3231b'); line(g, [[x + z * 0.12 + fat * 0.7, -h * 0.66, 0.6], [x + z * 0.12 + fat * 0.94, -h * 0.42, 3.6], [x + z * 0.12 + fat, -h * 0.18, 0.6]], C.pale);
    for (let i = 0; i < 7; i++) { const u = R0() * 2 - 1, d = R0(), r = (2 + 5 * R0()) * (0.5 + k); dot(g, x + z * 0.16 + fat * 1.1 + d * z * (0.16 + 0.3 * k), u * h * 1.06, r + 2, r + 2, C.ink); dot(g, x + z * 0.16 + fat * 1.1 + d * z * (0.16 + 0.3 * k), u * h * 1.06, r, r, i % 3 ? '#1729b4' : '#d3231b'); }
  }
  /* everything that lies on the paper. u: seconds since it went off, or less than 0 */
  function wetness(g, t, l, left, u) {
    const { z, len, n } = l, k = z / 88, age = t - W.born, ran = u < 0 ? outCubic(clamp((age - 0.12) / 0.55)) : 1, soon = left <= 1, done = u < 0 ? 0 : gone(u), from = done * len, calm = Stage.calm;
    g.save(); g.translate(l.A[0], l.A[1]); g.rotate(l.ang); if (!l.row !== l.back) g.scale(1, -1);
    if (u < SWEEP.end) {
      const h = z * 0.44, fat = (soon ? 12 : 7.5) * k, swell = (soon ? 2.6 : 1.5) * k, foam = [], x0 = from + (done > 0 ? z * 0.24 : -4 * k), x1 = lerp(-4 * k, len + 4 * k, ran), bend = (x, d) => Math.sin(x * 0.055 / k + d * 2 + t * 1.1) * swell + Math.sin(x * 0.021 / k - t * 0.7 + d) * swell;
      if (x0 < x1 - 14 * k) {
        /* one puddle: ink on the outside only, water a hand wide, and the paper with everything on it in the middle */
        const N = Math.max(3, Math.round((x1 - x0) / (17 * k))), rim = (e, w) => { const P = []; for (const d of [-1, 1]) for (let i = 0; i <= N; i++) { const u = d < 0 ? i / N : 1 - i / N, x = lerp(x0, x1, u), c = Math.pow(Math.abs(u * 2 - 1), 9) * 11 * k; P.push([x + (u - 0.5) * 2 * e, d * (h + e - c) + bend(x, d) * w + (e < 0 ? Math.sin(x * 0.11 / k + d + 1) * -e * 0.32 * d : 0)]); } g.moveTo((P[0][0] + P[P.length - 1][0]) / 2, (P[0][1] + P[P.length - 1][1]) / 2); P.forEach((q, i) => { const o = P[(i + 1) % P.length]; g.quadraticCurveTo(q[0], q[1], (q[0] + o[0]) / 2, (q[1] + o[1]) / 2); }); g.closePath(); };
        g.beginPath(); rim(3.4 * k + 0.6, 1); rim(0, 1); g.fillStyle = C.ink; g.fill('evenodd'); g.beginPath(); rim(0.6, 1); rim(-fat, 1); g.fillStyle = C.accent; g.fill('evenodd');
        for (const d of [-1, 1]) { const c = soon ? n * 2.2 : n; for (let i = 0; i < c; i++) { const x = (i + 0.5 + 0.34 * hash(i * 7 + d)) / c * len, b = hash(i * 13 + d * 5), pop = (t * 0.23 + hash(i * 3 + d) * 0.5 + 0.5) % 1, r = (soon ? 7.6 : 5.6) * k * (1 + 0.45 * b) * (pop > 0.95 ? 0 : Math.min(1, pop * 9)); if (x < x0 + 8 || x > x1 - 4 * k || r < 0.6) continue; const y = d * (h - 2 * k) + bend(x, d); foam.push([x, y, r], [x + r * 1.15, y + d * r * 0.3, r * 0.72], [x - r * 0.98, y - d * r * 0.2, r * 0.6]); if (b > 0.3) foam.push([x + r * 0.2, y - d * r * 1.05, r * 0.56]); } }
      }
      suds(g, foam);
      for (let i = 0; i < n; i++) {                                    // it shines, one square after the other
        const x = (i + 0.5) * z; if (x < x0 + z * 0.2 || x > x1 - z * 0.4) continue; const w = ((t * (soon ? 0.75 : 0.42) - i * 0.17) % 1 + 1) % 1, s = soon ? 1 : 0.8, gl = calm ? 0.5 : w; const q = smooth(0, 0.16, gl) * (1 - smooth(0.42, 0.6, gl)); if (q < 0.02) continue;
        const X = x - z * 0.3 + gl * z * 0.36, Y = -z * 0.26; for (const [o, b] of [[0, 9 * s], [12 * k, 3.6 * s]]) line(g, [[X + o + 9 * k * q, Y - 12 * k * q, 0.8], [X + o, Y, b * k], [X + o - 9 * k * q, Y + 12 * k * q, 0.8]], C.accent);
        const st = smooth(0.3, 0.42, gl) * (1 - smooth(0.5, 0.62, gl)); if (st > 0.02) for (const [e, c] of [[3, C.ink], [0, C.pale]]) { const r = 12 * k * st * s + e, m = 2.6 * k * st + e * 0.7, sx = x + z * 0.3, sy = -z * 0.29; g.beginPath(); for (let j = 0; j < 8; j++) { const a = j / 8 * TAU, d = j % 2 ? m : r; g.lineTo(sx + Math.cos(a) * d, sy + Math.sin(a) * d); } g.closePath(); g.fillStyle = c; g.fill(); }
      }
    }
    if (done > 0) {                                                    // clean, wet, and dry again before you can be angry
      const dry = clamp((u - SWEEP.end) / 0.34), a = len * dry * dry; for (const [y, w, o] of [[-0.3, 9, 0.1], [-0.15, 3.4, 0.34], [0.06, 11, 0], [0.2, 3.4, 0.4], [0.33, 7, 0.22]]) { const x1 = Math.max(0, from - z * (0.2 + o)), x0 = Math.min(x1, a + o * 40); if (x1 - x0 > 8) line(g, [[x0, y * z + 2, 0.6], [lerp(x0, x1, 0.3), y * z - 3 * k, w * k * (1 - dry * 0.7)], [lerp(x0, x1, 0.75), y * z + 3 * k, w * k * (1 - dry * 0.7)], [x1, y * z, 1]], C.accent); }
    }
    g.restore();
    // at the other end the sign, until the mop gets there
    { const up = u < 0 ? outBack(clamp((age - 0.5) / 0.22)) : 1, hit = u < 0 ? 0 : clamp((u - SWEEP.end + 0.06) / 0.4), H = Stage.view.pageH / 2, d = l.back ? -1 : 1, x = l.row ? l.B[0] + d * -2 * k : l.B[0] + z * 0.4, y = l.row ? l.B[1] + z * 0.47 : Math.min(H - 3, l.B[1] + 13 * k); if (hit < 1 && up > 0.02) warning(g, x + hit * 120 * (l.row ? d : 0.8), y - Math.sin(hit * 2.4) * 70 + hit * 60, 0.94 * k * up * (1 - hit * 0.3), 0.05 + hit * 7 + (soon && u < 0 ? 0.05 * Math.sin(t * 6) : 0)); }
    // the bucket. he gives it a kick on the way back
    const kick = u < 0 ? 0 : smooth(SWEEP.off - 0.04, SWEEP.off + 0.2, u), come = u < 0 ? clamp(age / 0.2) : 1; if (kick < 1) { const H = Stage.view.pageH / 2, top = Math.min(l.A[1], l.B[1]), x = l.row ? l.A[0] + (l.back ? 6 * k : -13 * k) : l.corner ? l.A[0] - z * 0.5 - 13 * k : l.A[0], y = l.row ? l.A[1] + 2 : l.corner ? top + z * 0.64 : -H - 9 * k; bucket(g, x - (kick * 150 + (1 - come) * 46 * k) * (l.row && l.back ? -1 : 1), y - Math.sin(kick * Math.PI) * 60 + kick * 40 - Math.sin(come * Math.PI) * 22 * k, 0.94 * k * (1 - kick * 0.4) * (0.3 + 0.7 * come), t, u < 0 ? Math.max(1, left) : 0, u < 0 && soon ? 1 : 0); }
  }
  function twist(g, t, a) {
    if (!a || ((a.row === undefined || a.row === null) && (a.col === undefined || a.col === null) && !(a.cells && a.cells.length))) return;
    const fire = a.stage === 'fire' || (a.fired !== undefined && a.fired !== null && a.fired !== false), key = [a.row, a.col, a.dir, fire].join();
    if (key !== W.key || t < W.seen || t - W.seen > 0.6) { const spot = [a.row, a.col].join(); if (spot !== W.spot || t < W.seen || t - W.seen > 0.6) { W.spot = spot; W.born = t; } W.key = key; W.t0 = t; W.lane = lane(a); } W.live = fire; W.seen = t; W.left = a.turnsLeft === undefined ? 1 : a.turnsLeft;
    const u = fire ? t - W.t0 : -1; if (u > SWEEP.dur) return; wetness(g, t, W.lane, W.left, u);
    if (fire && t - (G ? G.t : -9) > 0.3) push(g, t, u);              // nobody is up there to hold it: a preview, or a page without him
  }
  /* what the mop has in front of it, over the marks */
  function push(g, t, u) {
    const l = W.lane; if (u < SWEEP.slap || u > SWEEP.off + 0.3) return; const k = gone(u), z = l.z; g.save(); g.translate(l.A[0], l.A[1]); g.rotate(l.ang); if (!l.row !== l.back) g.scale(1, -1);
    if (u < SWEEP.go) { const q = (u - SWEEP.slap) / (SWEEP.go - SWEEP.slap); for (let i = 0; i < 9; i++) { const b = i / 9 * TAU + 0.3, d = z * (0.34 + 0.5 * outCubic(q)), r = 7 * (1 - q) * z / 88; if (r > 0.5) { dot(g, z * 0.1 + Math.cos(b) * d, Math.sin(b) * d, r + 2.4, r + 2.4, C.ink); dot(g, z * 0.1 + Math.cos(b) * d, Math.sin(b) * d, r, r, C.accent); } } }
    if (u >= SWEEP.go && u < SWEEP.end) sludge(g, k * l.len + z * 0.2, z, k, t);
    else if (u >= SWEEP.end) { const q = (u - SWEEP.end) / (SWEEP.off + 0.3 - SWEEP.end), Q = rnd(7); for (let i = 0; i < 20; i++) { const v = Q.range(0.5, 2.6), b = Q.range(-0.7, 0.7), r = Q.range(3, 11) * (1 - q) * z / 88; if (r < 0.6) continue; const x = l.len + Math.cos(b) * v * q * z * 1.5, y = Math.sin(b) * v * q * z * 1.7 + Q.range(-0.4, 0.4) * z; dot(g, x, y, r + 2.4, r + 2.4, C.ink); dot(g, x, y, r, r, ['#1729b4', '#1729b4', '#d3231b', C.accent][i % 4]); } }
    g.restore();
  }
  /* where the mop and both his hands are, u seconds into it. The stick swings from one side of his face to the other, and the hands stay under his chin */
  function swing(u) {
    const l = W.lane || lane({ row: 0, size: 84, rows: 4, cols: 4, x0: -152, y0: -160 }), k = gone(u), v = u > SWEEP.end ? clamp((u - SWEEP.end) / (SWEEP.off - SWEEP.end)) : 0, on = [lerp(l.A[0], l.B[0], k) + l.ux * z0(l) * (0.12 + v * 0.9), lerp(l.A[1], l.B[1], k) + l.uy * z0(l) * (0.12 + v * 0.7)], q = Stage.pageToScene(on[0], on[1]), rest = corner(78, -44);
    const high = track(u, [[0, 0], [SWEEP.lift, 96], [SWEEP.slap, -6, true], [SWEEP.go, 0], [SWEEP.end, 0], [SWEEP.off, 74, true], [SWEEP.dur, 0]]), way = smooth(0, SWEEP.lift, u) * (1 - smooth(SWEEP.off, SWEEP.dur, u)), x = lerp(rest.x, q.x, way), y = lerp(rest.y, q.y - 40, way) - high;
    const px = q.x * 0.42 - 34, py = Math.min(-250, y - 230), aim = lerp(-1.75, Math.atan2(py - y, px - x), way), low = -30 + 0.2 * Math.max(0, y), d = Math.max(46, (y - low) / Math.max(0.4, -Math.sin(aim))), run = clamp((u - SWEEP.go) / (SWEEP.end - SWEEP.go)), hit = u > SWEEP.slap ? Math.exp(-(u - SWEEP.slap) * 12) : 0, side = clamp(q.x / 200, -1, 1), grim = smooth(SWEEP.lift, SWEEP.slap, u) * (1 - smooth(SWEEP.end, SWEEP.off, u)), hx = lerp(-34, -12 - side * 26, way), gx = x + Math.cos(aim) * (d + 24);      // gx: where his hands are. An elbow comes along when they go to the other side, no arm gets longer
    return { mop: [x, y], stay: 0, aim, grab: lerp(76, d + 47, way), reach: d, press: u > SWEEP.slap - 0.02 && u < SWEEP.end + 0.02 ? 1 : 0, over: 1, x: hx, y: -40 * way + 14 * hit - high * 0.08, turn: lerp(0.24, side * 0.22, way), yaw: side * 0.6 * way, lead: [clamp((q.x - hx) / 240, -1, 1), 0.8, way], mouth: { w: 25 + 5 * grim, l: 6 + 4 * grim, r: 6 + 4 * grim, top: -2, open: 13 * way + 8 * grim, teeth: 1, box: 5 }, brow: [[-8 - 3 * grim, 0.8 + 0.25 * grim], [-8 - 3 * grim, 0.8 + 0.25 * grim]], left: [lerp(-262, clamp(gx - 206, -236, -92), way), lerp(-226, lerp(-92, -44, clamp((gx + 30) / 144)), way)], right: [lerp(264, clamp(gx + 206, 92, 244), way), lerp(-240, lerp(-92, -44, clamp((38 - gx) / 152)), way)], sign: [0, -52 * Math.sin(Math.PI * clamp((run - 0.35) / 0.6)), 0.12 * Math.sin(run * 9) * way], hand: [176, -198] };
  }
  const z0 = (l) => l.z;

  /* ================================================================ */
  function build() { L = {}; L.room = Stage.layer(paintRoom); L.night = Stage.layer(paintNight); buildMan(); G.sg = { key: null, t: -9 }; L.room.paint(); G.sprites.forEach((s) => s.bake()); }
  function free() { if (!L) return; for (const k in L) L[k].free(); G.sprites.forEach((s) => s.free()); R = G = L = null; W.lane = null; W.live = false; W.key = ''; W.seen = -9; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.grout = { solo: true, palette: C, build, free, classroom, student, studentHand, twist, sweep: { dur: SWEEP.dur, hit: SWEEP.go / SWEEP.dur, when: (i, n) => { const k = (i + 0.35) / n, e = k < 0.5 ? Math.sqrt(k / 2) : 1 - Math.sqrt((1 - k) / 2); return lerp(SWEEP.go, SWEEP.end, e); } } };
})(window.BT = window.BT || {});

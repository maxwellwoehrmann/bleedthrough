/* TIC TAC GO: the map of the basement. The school map ends at the ground floor. Under it nobody has drawn anything: somebody tears the paper off, and below is what is really there.
     Cine.down({run, open, look}) -> Promise(nodeId | null)      the same bargain as Cine.map (src/cine/map.js), which hands over to it as soon as run.deep is set. So nobody else has to know that there are two
     Cine.down.ahead(run)  Cine.down.forget()                     the same
   Three stops, one below the other, and only one way: the boiler room, a shop, the last door.
   THE SHOP IS A LIE, and it has to be a good one. As long as nobody has been in there it is Eddie's door from the school map, painted, lit, described and opened by the same lines (Cine.map.kit): the rules call that node a boss,
   and nothing in here may show it: no numbers, no card about who it is, no goo near it, nothing that drips. What was behind it hangs there from then on.
   The sheet with everything on it that keeps still is painted once, in helpings. Live are the room that is lit, the lake (one strip for each color, they slide), your line and you.
   Units are those of the school map: 390 wide upright, 640 high across, 372 on a phone that lies on its side */
(function (BT) {
  'use strict';
  const Cine = BT.Cine, Stage = BT.Stage, I = BT.Ink, K = Cine.map.kit, Kid = Cine.map.kid, { form, rnd, clamp, lerp, outBack, outCubic, inCubic, noise1, canvas, drop, TAU } = I, R = BT.Rules, words = () => R.WORDS || {}, { say } = K;
  const SHOP = ['eddie'];      // whose room is a shop on the map until you have been inside. Nobody else is disguised: the last door says that it is shut, and nothing about who is there
  const NIGHT = '#0e0b14', BONE = '#f9ebd0', SHADE = '#f0dcb4', SUN = '#ffc914', BLUE = '#1729b4', RED = '#d3231b', IRON = '#1d1733', V = ['#2d2166', '#5238b0', '#9a82f5'], IDS = ['myth', 'art', 'gym', 'chemistry', 'astronomy', 'biology', 'history', 'computers'];
  const SAY = () => Object.assign({ head: 'Under the school', end: 'the end', nobody: ['Nobody drew', 'this part.'], one: 'The Boiler Room', on: 'Go down', wage: 'The way down', more: 'He says it is only water.', still: 'Somebody is still down here.', pipe: 'The Pipe', noshop: 'There is no stall three.', three: 'The Drain', drain: 'It is not locked.', go: 'Go in' }, words().down || {});
  const poly = (g, q, c) => { g.fillStyle = c; g.beginPath(); q.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); }, oval = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
  const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, seen = (run, id) => run.at === id || (run.trail || []).includes(id);

  // ============================================================ where everything is
  /* one, two, three: the rooms, as the school map knows a room (x y w h top bottom r k), with a node of their own: what the note says about them. real: the node of the rules */
  function plan(run, v = Stage.view) {
    const real = run.map.rows.map((r) => r[0]), T = SAY(), foe = (words().people || {})[real[0].foe] || {}, her = (R.SUBJECTS && R.SUBJECTS[real[0].foe]) || {}, base = (i) => ({ id: real[i].id, row: i, lane: 1, pay: null, to: real[i].to || [] });
    const q = [Object.assign(base(0), { kind: 'class', foe: real[0].foe, name: T.one, go: T.on, pay: 'ladder', wage: T.wage, sub: foe.name || her.student || real[0].foe, more: foe.who ? foe.who + ' ' + (real[0].foe === 'grout' ? T.more : T.still) : T.still }), seen(run, real[1].id) || !SHOP.includes(real[1].foe) ? Object.assign(base(1), { kind: 'pipe', name: T.pipe, text: T.noshop }) : Object.assign(base(1), { kind: 'eddie' }), Object.assign(base(2), { kind: 'drain', name: T.three, text: T.drain, go: T.go })];
    const L = Cine.map.plan(Object.assign({}, run, { map: Object.assign({}, run.map, { rows: q.map((n) => [n]) }) }), v), a = q.map((n) => L.byId[n.id]), X = L.side ? L.X : (x) => x, put = (i, x, y, w, h) => { const o = { q: q[i], real: real[i], r: i, i, d: L.dir || 1, k: a[i].k, x: X(x), y, w, h, top: y - h / 2, bottom: y + h / 2, z: 1, v: 0 }; L.byId[q[i].id] = o; return o; };
    L.long = false; L.dir = L.dir || 1; L.out0 = (L.dir < 0 ? L.edge : L.out) || 0; const small = L.small = !L.side || L.short; let A;
    if (!L.side) { const t = L.tall, H = (L.lake = L.foot - lerp(16, 28, t)) - (L.top = L.st + lerp(54, 66, t)), h1 = clamp(H * 0.235, 96, 122), h2 = clamp(H * 0.165, 70, 84), h3 = clamp(H * 0.36, 146, 182); A = [put(0, 118, L.top + 22 + h1 / 2, 176, h1), put(1, 292, L.top + H * 0.485, 118, h2), put(2, 132, L.lake - h3 / 2 + 6, 110, h3)]; L.span = 235; L.say = [303, A[0].y - 11, 23]; }
    else { const e = (v.flip ? L.W - L.sx - L.sw : L.sx) - 12, o = L.out, w = e - o, c = v.flip ? L.W - L.sx - L.sw / 2 : L.sx + L.sw / 2;
      if (L.short) { const H = (L.lake = L.foot - 12) - (L.top = L.st + 43); A = [put(0, o + w * 0.19, L.top + 58, clamp(w * 0.28, 112, 150), 82), put(1, o + w * 0.53, L.top + H * 0.5, clamp(w * 0.225, 90, 114), 72), put(2, o + w * 0.86, L.lake - 58, clamp(w * 0.19, 74, 90), 124)]; L.span = 300; L.say = [X(c), L.top + 34, 30]; }
      else { const H = (L.lake = L.foot - 24) - (L.top = L.st + 80); A = [put(0, o + w * 0.32, L.top + 92, 200, 122), put(1, o + w * 0.77, L.top + H * 0.47, 138, 98), put(2, o + w * 0.4, L.lake - 82, 124, 172)]; L.span = 430; L.say = [X(c - 22), L.top + (L.sy - L.top) * 0.36, 64 * clamp((L.sw - 40) / 398, 0.7, 1)]; } }
    L.rooms = L.all = A; L.glow = A[2].x; L.wide = L.side ? (L.short ? 18 : 22) : 20; L.kid = L.side ? (L.short ? 0.84 : 1.15) : 1; const d = L.dir; L.hatch = A[0].x + d * A[0].w * 0.27; L.start = [L.hatch + d * (L.side && !L.short ? 78 : 60), L.top - 3];
    /* the ladders, from the middle of one thing to the middle of the next: the rooms lie on their ends */
    L.rungs = [[[L.hatch, L.top - 4], [L.hatch, A[0].y]], [[A[0].x + d * A[0].w * 0.26, A[0].y + A[0].h * 0.18], [A[1].x - d * A[1].w * 0.2, A[1].y]], [[A[1].x - (L.short ? -d : d) * A[1].w * 0.2, A[1].y + A[1].h * 0.1], [A[2].x + (L.short ? -d : d) * A[2].w * 0.12, A[2].y - A[2].h * 0.12]]];
    /* the torn edge of the school map */
    const Q = rnd(77); L.tear = []; for (let x = -10; x <= L.W + 14; x += 13 / (L.side ? 1 : 1.2)) L.tear.push([x, L.top + (Q() - 0.5) * 10 + 5 * Math.sin(x * 0.013)]); return L;
  }
  const spot = (a) => (a.i === 2 ? [a.x, a.bottom - 14] : a.i ? [a.x + a.w * 0.27, a.bottom - 4] : [a.x - a.d * a.w * 0.13, a.bottom - 4]);
  /* your way: down the ladder, and in */
  const leg = (L, i) => { const a = L.rooms[i], [p, q] = L.rungs[i], s = spot(a), on = (u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)]; return i ? [spot(L.rooms[i - 1]), on(0.16), on(0.5), on(0.84), [(on(1)[0] + s[0]) / 2, (on(1)[1] + s[1]) / 2 + 4], s] : [L.start, [lerp(L.start[0], L.hatch, 0.7), L.top - 7], [L.hatch, L.top + 2], [L.hatch, a.top + 4], [L.hatch - 3, a.y + 8], s]; };

  // ============================================================ what keeps still
  /* the light: three cuts of it, highest over the last door, and stones in the ground, each a cut darker than what it lies in */
  function ground(g, L) {
    const H = L.foot + 14, far = H - L.top, k = L.small ? 1 : 1.3; poly(g, [[0, 0], [L.W, 0], [L.W, H], [0, H]], NIGHT);
    [[1.02, 1.5], [0.72, 1.05], [0.44, 0.72]].forEach(([h, w], c) => { g.fillStyle = V[c]; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= L.W; x += 4) { const u = Math.min(1, Math.abs(x - L.glow) / (L.span * w)); g.lineTo(x, H - far * h * (1 - 0.78 * u * u) - 13 * k * Math.pow(Math.abs(Math.sin(x * (0.03 - c * 0.004) / k + c * 1.9)), 0.7)); } g.lineTo(L.W, H); g.closePath(); g.fill(); });
    const Q = rnd(4711), n = L.side ? (L.short ? 16 : 30) : 13; for (let i = 0; i < n; i++) { const x = Q.range(40, L.W - 40), y = Q.range(L.top + 40, H - 60), w = Q.range(16, 32) * k, h = Q.range(8, 13) * k, u = Math.abs(x - L.glow) / L.span, d = (H - y) / far, c = d < 0.36 * (1 - 0.7 * u * u) ? 1 : d < 0.62 * (1 - 0.5 * u * u) ? 0 : -1; if (c >= 0) poly(g, [[x, y + h * 0.3], [x + w * 0.3, y], [x + w, y + h * 0.2], [x + w * 0.86, y + h], [x + w * 0.2, y + h * 0.9]], V[c]); }
  }
  /* it runs down on both sides, fattest at the wall. On a phone two of them: more would only be stripes */
  function walls(g, L, side) {
    const f = L.small ? 0.66 : 1.2, list = (side > 0 ? [[4, 1.1, 30, 0], [34, 1.1, 24, 1], [60, 0.62, 15, 2], [82, 0.34, 11, 3]] : [[4, 1.1, 30, 4], [33, 1.1, 22, 5], [58, 0.5, 15, 6], [80, 0.28, 11, 7]]).filter((_, i) => (L.small ? i === 0 || i === 2 : side > 0 || i < 2));
    /* on an upright phone the shop is close to the right wall, and nothing may hang near it */
    list.forEach(([x, far, w, id], i) => { if (L.small && i) { x = 30; if (!L.side && side < 0) far = 0.26; } const X = side > 0 ? x * f : L.W - x * f, y1 = far > 1 ? L.lake + 20 : L.top + (L.lake - L.top) * far, q = []; for (let j = 0; j <= 8; j++) { const u = j / 8; q.push([X + side * (5 * Math.sin(u * 7 + i * 2 + side) + (far > 1 ? 18 * Math.pow(u, 6) : 0)) * f, L.top - 30 + (y1 - L.top + 30) * u, w * f * (0.8 + 0.22 * Math.sin(u * 9 + i * 1.7) + (far > 1 ? 1.1 * Math.pow(u, 5) : u > 0.95 ? 0.5 : 0))]); } BT.Goo.run(g, q, IDS[id], { side: side > 0 ? 1 : -1, edge: L.small ? 3 : 4 }); });
  }
  /* a ladder as the map draws its stairs: a strip of paper with rungs */
  function ladder(g, [a, b], w, c = BONE) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(l / (w * 0.5))); g.save(); g.translate(a[0], a[1]); g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); g.fillStyle = NIGHT; g.fillRect(-3, -w / 2 - 3.4, l + 6, w + 6.8); g.fillStyle = c; g.fillRect(0, -w / 2, l, w); g.fillStyle = NIGHT; for (let i = 0; i < n; i++) g.fillRect((i + 0.5) * l / n - 1.3, -w / 2 + 2.6, 2.6, w - 5.2); g.restore(); }
  /* the floor of the school, seen from the side. below: the part that is torn off, with what it says there. Else what is left of it, and the hatch. whole: before that, with a line of dashes where one is meant to tear */
  function paper(g, L, below, whole) {
    const e = L.tear, H = L.h + 60, T = SAY(), end = (d) => (below ? [[L.W + 10, H], [-10, H]] : [[L.W + 10, -10], [-10, -10]]).concat(e.map(([x, y]) => [x, y + d + (below ? 0 : (x * 7) % 3)])), half = [[0, L.side ? 0.24 : 0.36], [L.side ? 0.76 : 0.8, 1]];
    if (whole) poly(g, [[-10, -10], [L.W + 10, -10], [L.W + 10, H], [-10, H]], BONE); else { poly(g, end(below ? -7 : 8), NIGHT); poly(g, end(below ? -4 : 5), '#fffdf6'); poly(g, end(0), BONE); } g.save(); g.beginPath(); if (whole) g.rect(-10, -10, L.W + 20, H + 10); else end(0).forEach(([x, y]) => g.lineTo(x, y)); g.clip(); half.forEach(([a, b]) => { g.fillStyle = SHADE; g.fillRect(a * L.W, -10, (b - a) * L.W, H + 20); }); g.restore(); const z = L.side && !L.short ? 32 : 21;
    if (below || whole) { g.save(); g.translate(L.W / 2, lerp(L.top, L.h, 0.42)); g.rotate(-0.04); BT.Type.small(g, T.end, 0, 0, z * 2.1, NIGHT, 'center', 'Hand'); g.restore(); if (!whole) return; g.fillStyle = NIGHT; for (let x = 6; x < L.W; x += 15) g.fillRect(x, L.top - 1.2, 8, 2.4); }
    const w = L.st + (L.top - L.st) * 0.44, flip = L.dir < 0; const X = flip ? L.W - (L.out || 0) - 14 : L.out0 + 14, over = L.short; BT.Type.small(g, T.head, over ? L.start[0] + L.dir * 34 : X, w, z, NIGHT, flip ? 'right' : 'left', 'Hand'); g.save(); g.translate(L.hatch, L.top - 3); g.scale(L.dir, 1); const k = L.side && !L.short ? 1.15 : 0.86; g.scale(k, k); poly(g, [[-26, 3], [26, 3], [26, 12], [-26, 12]], NIGHT); poly(g, [[25, 5], [37, -38], [44, -36], [32, 8]], NIGHT); poly(g, [[27.6, 4], [39, -34], [41, -33.4], [30, 5]], V[2]); g.restore();
  }
  function nobody(g, L) { const [x, y, z] = L.say; g.save(); g.translate(x, y); g.rotate(-0.03); SAY().nobody.forEach((s, i) => BT.Type.small(g, s, i * z * 0.17, i * z * 1.06, z, BONE, 'center', 'Hand')); g.restore(); }

  // ============================================================ the rooms. Each round 0,0, in units of the sheet
  const entry = (a, d, e) => { const w = a.w / 2, h = a.h / 2; return [[d * (-w * 0.1 - e), h], [d * (w * 0.03 - e), -h], [d * w, -h], [d * w, h]]; };      // where they stand: an opening, and whatever of them does not fit in is behind the wall
  /* The boiler room. The frame, the wall and the boiler are one picture, whoever is in there stands in front of it, and the puddle in front of them */
  function boiler(g, L, a, lit) {
    const w = a.w / 2, h = a.h / 2, k = h / 60, d = L.dir; poly(g, [[-w - 6, -h - 5], [w + 5, -h - 7], [w + 7, h + 5], [-w - 5, h + 7]], NIGHT); poly(g, [[-w - 3.4, -h - 2.4], [w + 2.4, -h - 4.4], [w + 4.4, h + 2.4], [-w - 2.4, h + 4.4]], BONE); g.save(); g.beginPath(); g.rect(-w, -h, w * 2, h * 2); g.clip(); poly(g, [[-w, -h], [w, -h], [w, h], [-w, h]], lit ? V[1] : V[0]); poly(g, entry(a, d, 4), NIGHT); poly(g, entry(a, d, 0), lit ? V[2] : V[1]);
    g.translate(-d * w * 0.57, h - 60 * k + 5 * k); g.scale(k * (w / h < 1.6 ? 0.9 : 1.02), k); poly(g, [[-9, -70], [9, -70], [9, -30], [-9, -30]], NIGHT); poly(g, [[-36, 60], [-37, -20], [-28, -34], [0, -39], [28, -34], [37, -20], [36, 60]], NIGHT); poly(g, [[-31, 60], [-32, -17], [-25, -29], [0, -34], [25, -29], [32, -17], [31, 60]], IRON); poly(g, [[-36, -12], [0, -6], [36, -12], [36, -9], [0, -3], [-36, -9]], lit ? V[2] : V[1]);
    poly(g, [[-20, 30], [-20, 8], [-12, 2], [12, 2], [20, 8], [20, 30]], NIGHT); if (lit) poly(g, [[-15, 26], [-15, 10], [-9, 6], [9, 6], [15, 10], [15, 26]], SUN); if (lit) poly(g, [[-15, 26], [-9, 14], [-4, 21], [1, 11], [6, 20], [11, 13], [15, 26]], '#f26a1b'); for (const x of [-7, 0, 7]) g.fillStyle = NIGHT, g.fillRect(x - 1.6, 2, 3.2, 28); g.restore();
  }
  const puddle = (g, a) => { const w = a.w / 2, h = a.h / 2; g.save(); g.beginPath(); g.rect(-w, -h, w * 2, h * 2); g.clip(); BT.Goo.bands(g, ['gym'], -w, w, (i, x) => h - 11 - 1.6 * Math.sin(x * 0.07), { low: h + 4, step: 3, thick: [1.4, 5] }); g.restore(); };
  function one(g, L, a, look, t, o) {
    const w = a.w / 2, h = a.h / 2, lit = look === 'lit', q = a.q, z = a.h * 1.2, x = L.dir * w * 0.46, y = h - 4 + (lit ? Math.abs(Math.sin(t * 2.4)) * -1.6 : 0); o.put(g, 'one' + look, [-w - 10, -h - 11, w + 10, h + 11], (g) => boiler(g, L, a, lit)); if (o.under) { g.save(); g.beginPath(); g.rect(-w, -h, w * 2, h * 2); g.clip(); g.translate(-a.x, -a.y); o.under(g); g.restore(); }
    g.save(); g.beginPath(); entry(a, L.dir, 0).forEach(([x, y]) => g.lineTo(x, y)); g.clip(); if (!K.shot(g, q.foe, lit ? 'day' : look === 'dark' ? 'dusk' : 'crossed', x, y, z)) K.stranger(g, x, h, z / 1.2, { ink: NIGHT, deep: IRON, hot: V[1], accent: BONE, pale: V[2] }, 0.4, t, true); g.restore(); o.put(g, 'puddle', [-w - 1, h - 22, w + 1, h + 1], (g) => puddle(g, a));
  }
  /* What was behind the shop. A pipe, open, and nobody in it */
  function pipe(g, L, a) {
    const r = Math.min(a.w * 0.5, a.h * 0.62) / 66; g.save(); g.scale(r, r); oval(g, 0, 0, 73, 75, NIGHT); oval(g, 0, 0, 68, 70, BONE); oval(g, 0, 0, 64, 66, NIGHT); oval(g, 0, 0, 60, 62, V[1]); g.save(); g.beginPath(); g.ellipse(0, 0, 60, 62, 0, 0, TAU); g.clip(); poly(g, [[-70, 18], [0, 44], [70, 18], [70, 70], [-70, 70]], V[2]); g.restore(); oval(g, 0, 0, 49, 51, NIGHT);
    for (let i = 0; i < 9; i++) { const b = -Math.PI / 2 + (i - 4) * 0.42; oval(g, Math.cos(b) * 54.5, Math.sin(b) * 56.5, 3, 3, NIGHT); } oval(g, 0, -4, 38, 38, V[0]); oval(g, 0, -1.4, 33.6, 34.4, NIGHT);
    const q = [0, 1].map((i) => [[2 + i * 17, 34, 14], [4 + i * 18, 52, 17], [3 + i * 19, 74, 16], [2 + i * 20, 92 + [16, 0][i], [18, 15][i]]]); q.forEach((p) => BT.Goo.band(g, BT.Goo.way(p), NIGHT, 1, 10)); q.forEach((p, i) => BT.Goo.run(g, p, ['art', 'gym'][i], { edge: 1 })); g.restore();
  }
  /* The last door. It does not hold much longer: what presses out all round it has every color, but only when it is its turn */
  function door(g, L, a, lit) {
    const k = a.w / 126, H = a.h / k, low = (L.lake - a.y) / k; g.save(); g.scale(k, k);
    const rim = (d, wob, c, s) => { g.fillStyle = c; g.beginPath(); const X = 48 + d, T = -H / 2 + 8 - d, B = low + 14, N = 90, leg = B - T, all = leg * 2 + X * 2; for (let i = 0; i <= N; i++) { const u = i / N, l = u * all; let x, y, nx = 0, ny = 0; if (l < leg) { x = -X; y = B - l; nx = -1; } else if (l < leg + X * 2) { x = -X + l - leg; y = T; ny = -1; } else { x = X; y = T + l - leg - X * 2; nx = 1; } const o = wob * Math.sin(u * 40 + s) + wob * 0.6 * Math.sin(u * 23 - s * 2); g.lineTo(x + nx * o, y + ny * o); } g.closePath(); g.fill(); };
    if (!lit) { rim(17, 3, NIGHT, 0); rim(12.6, 3, V[0], 0); rim(5.6, 2, NIGHT, 2); } else if (L.small) { rim(25, 3.4, NIGHT, 0); rim(20, 3.4, '#ff3fa0', 0); rim(16, 3, '#5a2fd0', 0.2); rim(6.6, 2, NIGHT, 2); rim(3.4, 1.8, '#f26a1b', 2.6); } else { rim(29, 3.4, NIGHT, 0); rim(25, 3.4, '#ff3fa0', 0); rim(22, 3.2, '#5a2fd0', 0.2); rim(16, 2.8, NIGHT, 1); rim(13.6, 2.6, '#35f28a', 1.4); rim(11, 2.4, '#0a3cff', 1.5); rim(6.6, 2, NIGHT, 2); rim(4.6, 1.8, '#ffd91f', 2.6); rim(1.8, 1.6, '#f26a1b', 2.7); }
    g.rotate(0.028); const T = -H / 2 + 8, B = low + 6; poly(g, [[-51, B], [-51, T + 6], [-44, T - 2], [44, T - 2], [51, T + 6], [51, B]], NIGHT); poly(g, [[-46, B - 4], [-46, T + 8], [-41, T + 3], [41, T + 3], [46, T + 8], [46, B - 4]], IRON); if (lit) poly(g, [[-46, B - 4], [-46, B - 34], [46, B - 46], [46, B - 4]], V[0]);
    for (const y of [T + 26, B - 34]) { poly(g, [[-58, y - 8], [47, y - 7], [47, y + 7], [-58, y + 8]], NIGHT); poly(g, [[-55, y + 1.4], [44, y + 1.6], [44, y + 4.4], [-55, y + 5]], lit ? V[2] : V[1]); for (const x of [-34, -12, 12, 34]) oval(g, x, y - 2.4, 2.6, 2.6, lit ? V[2] : V[1]); } g.restore();
  }
  /* the lock of the whole basement. It rattles, now and then */
  function wheel(g, L, a, t, lit) { const k = a.w / 126, H = a.h / k; g.save(); g.scale(k, k); g.rotate(0.028); g.translate(0, (-H / 2 + 14 + (L.lake - a.y) / k) / 2 - 2); g.rotate(0.3 + (lit && !Stage.calm && Math.sin(t * 1.3) > 0.72 ? 0.07 * Math.sin(t * 46) : 0)); g.lineCap = 'round'; for (const [c, w] of [[NIGHT, 13], [lit ? RED : '#6d1736', 6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.stroke(); g.beginPath(); for (let i = 0; i < 5; i++) { g.moveTo(0, 0); g.lineTo(Math.cos(i / 5 * TAU) * 21, Math.sin(i / 5 * TAU) * 21); } g.stroke(); } oval(g, 0, 0, 7, 7, NIGHT); oval(g, 0, 0, 3, 3, lit ? BONE : V[2]); g.restore(); }
  /* cut like those behind a boss, and they breathe */
  function rays(g, L, a, beat) { const k = a.w / 126, Q = rnd(5), n = 16, d = 0.12; for (const c of [0, 1]) { g.fillStyle = c ? '#e0288a' : SUN; g.beginPath(); for (let i = 0; i < n; i++) { const b = -Math.PI * 1.02 + i / (n - 1) * Math.PI * 1.04, r = ((i % 2 ? 122 : 156) + Q.range(-8, 8) + 9 * beat * (i % 3 - 1)) * k; if (i % 2 !== c) continue; g.moveTo(Math.cos(b - d) * 54 * k, (24 + Math.sin(b - d) * 54) * k); g.lineTo(Math.cos(b) * r, 20 * k + Math.sin(b) * r); g.lineTo(Math.cos(b + d) * 54 * k, (24 + Math.sin(b + d) * 54) * k); g.closePath(); } g.fill(); } }

  // ============================================================ what is prepared
  let ready = null; const keyOf = (run) => K.keyOf(run) + '|deep';
  const leave = (q) => { K.leave(q); }, free = (q) => { if (!q) return; q.dead = true; drop(q.cv, ...q.lake, ...[...q.pics.values()].map((p) => p.c)); q.cv = null; q.lake = []; q.pics.clear(); K.Shelf.free(q.L); };
  /* pictures of what does not move in itself: key, the box [x0, y0, x1, y1] round 0,0, and who paints it. While the camera is close it is painted as ever, a picture would be too coarse */
  const keep = (q) => (g, key, [x0, y0, x1, y1], paint) => {
    if (q.close || g.canvas !== Stage.canvas) { paint(g); return; } let p = q.pics.get(key); if (!p) p = bake(q, key, [x0, y0, x1, y1], paint); g.drawImage(p.c, x0, y0, p.w, p.h);
  }, bake = (q, key, [x0, y0, x1, y1], paint) => { const z = q.D * 1.08, c = canvas((x1 - x0) * z, (y1 - y0) * z), g = c.getContext('2d'), p = { c, w: c.width / z, h: c.height / z }; g.setTransform(z, 0, 0, z, -x0 * z, -y0 * z); paint(g); q.pics.set(key, p); return p; };
  const lookOf = (run, a, now) => (seen(run, a.q.id) ? 'done' : now === a ? 'lit' : 'dark'), next = (L, run) => { const a = run.at === null || run.at === undefined ? null : L.byId[run.at], id = a ? a.q.to[0] : L.rooms[0].q.id; return L.byId[id] || null; };
  function prepare(run) {
    const key = keyOf(run); if (ready && ready.key === key) return ready; if (ready) { if (!ready.open) leave(ready); free(ready); } const L = plan(run), D = Stage.view.dpr * L.U, q = { key, L, D, cv: null, lake: [], pics: new Map(), done: false, dead: false }, now = next(L, run), [a, b, c] = L.rooms; q.put = keep(q);
    const cv = canvas(L.W * D, (L.foot + 12) * D), g = cv.getContext('2d'), on = (fn) => () => { if (q.dead) return; g.setTransform(D, 0, 0, D, 0, 0); g.save(); fn(g); g.restore(); };
    q.cv = cv; q.sheet = [on((g) => ground(g, L)), on((g) => { walls(g, L, 1); walls(g, L, -1); }), on((g) => { L.rungs.forEach((r) => ladder(g, r, L.wide)); }), on((g) => paper(g, L)), on((g) => nobody(g, L)), ...tides(q), () => { q.done = !q.dead; }];
    const pic = (key, box, fn) => () => { if (!q.dead && !q.pics.has(key)) bake(q, key, box, fn); }, w = a.w / 2, h = a.h / 2, look = lookOf(run, a, now), lit = now === c, before = new Set(K.sitting.values()), sitters = K.sit(a.q.foe); q.kin = [...K.sitting.values()].filter((up) => !before.has(up));
    q.sheet.unshift(pic('one' + look, [-w - 10, -h - 11, w + 10, h + 11], (g) => boiler(g, L, a, look === 'lit')), pic('puddle', [-w - 1, h - 22, w + 1, h + 1], (g) => puddle(g, a)), pic('three' + lit, doorBox(L, c), (g) => door(g, L, c, lit)));
    if (b.q.kind === 'pipe') q.sheet.unshift(pic('pipe', pipeBox(b), (g) => pipe(g, L, b))); else q.sheet.unshift(() => (q.dead ? null : K.missing((g) => { g.save(); g.setTransform(D, 0, 0, D, 0, 0); try { for (const big of [false, true]) if (now === b) K.room(g, L, b, 'lit', 0, { live: true, big, z: big ? 1.13 : 1 }); else K.shut(g, L, b, 'dark' + (big ? '+' : ''), 'dark', { z: big ? 1.13 : 1, big }); } finally { g.restore(); } })));
    q.faces = [...Kid.jobs(), () => K.missing((g) => K.pen(g, L, 0, 0, 0)), ...sitters]; return (ready = q);
  }
  const doorBox = (L, a) => { const k = a.w / 126; return [-a.w / 2 - 30 * k, -a.h / 2 - 30 * k, a.w / 2 + 30 * k, L.lake - a.y + 16 * k]; }, pipeBox = (a) => { const r = Math.min(a.w * 0.5, a.h * 0.62) / 66; return [-76 * r, -78 * r, 76 * r, 122 * r]; };
  function work(q, open) { const l = (open ? [q.sheet, q.faces] : [q.faces, q.sheet]).find((l) => l.length); if (!l) return false; const more = l.shift()(); if (Array.isArray(more)) l.unshift(...more.filter((f) => typeof f === 'function')); return true; }
  const step = (q, ms) => { const end = performance.now() + ms; while (performance.now() < end && work(q, true)); };
  /* the lake: one strip for each color, painted once, a little wider than the sheet. They slide to and fro against each other, and that is all it takes to creep (painting it anew costs more than all the rest here) */
  const lap = (L) => [L.lake - 9, L.foot + 12], DRIFT = 26, tides = (q) => Array.from({ length: q.L.small ? 2 : 3 }, (_, i) => () => {
    if (q.dead || q.lake[i]) return; const L = q.L, [y0, y1] = lap(L), s = L.small ? 0.72 : 1, D = q.D, c = canvas((L.W + DRIFT * 2) * D, (y1 - y0) * D), g = c.getContext('2d'); g.setTransform(D, 0, 0, D, DRIFT * D, -y0 * D);
    BT.Goo.bands(g, [['art', 'astronomy', 'computers'][i]], -DRIFT, L.W + DRIFT, (_, x) => L.lake + i * 15 * s - (3 + i) * Math.sin(x * (0.022 - i * 0.003) / s + i * 2.3), { low: L.foot + 14, thick: [1.8, 6 * s], step: 6 }); q.lake[i] = c;
  });
  function lake(g, q, t) { const L = q.L, [y0] = lap(L), D = q.D; q.lake.forEach((c, i) => { const x = Stage.calm ? 0 : Math.round(DRIFT * 0.9 * Math.sin(t * (0.2 - i * 0.03) + i * 2) * D) / D; g.drawImage(c, x - DRIFT, y0, c.width / D, c.height / D); }); }

  // ============================================================ the show
  Cine.down = function ({ run, open, look: only } = {}) {
    let q = prepare(run), L = q.L, mode = 'wait', m = 0, haste = 1, sel = null, was = null, mine = null, note = null, gone = null, bar = null, me = null, told = '', to = null, path = null, busy = false, poke = 0, wave = 0, heard = {}, at, now, old, shop;
    const seat = () => { at = run.at === null || run.at === undefined ? null : L.byId[run.at] || null; now = next(L, run); old = L.rooms.filter((a) => (run.trail || []).includes(a.q.id)).map((a) => K.track(leg(L, a.i))); shop = Object.assign({}, L.rooms[1], { q: Object.assign({}, L.rooms[1].q, { kind: 'eddie', name: undefined, text: undefined }) }); const s = at ? spot(at) : L.start; me = { x: s[0], y: s[1], left: L.dir > 0 }; }; seat();
    const T = words().map || {}, go = (k) => { mode = k; m = 0; heard = {}; }, once = (k, ids, o) => { if (heard[k]) return; heard[k] = 1; say(ids, o); }, can = (a) => !only && !!a && a === now, HOLD = at ? 0.46 : 0.04, TORN = 0.62, FALL = 0.5, lampAt = () => (mode === 'back' ? m - HOLD - 0.46 : mode === 'open' ? m - TORN - FALL : mode === 'wait' ? -1 : 9);
    /* who can be asked about: whoever is in the boiler room, and whoever you are fighting right now. Of the shop nobody says anything */
    const who = (a) => (a && a.q.id && (a.i === 0 || (only && a === at)) ? a.real : null), rest = () => now || at;
    const lay = (a) => {
      if (gone) gone.free(); gone = note; if (gone) gone.u = 0; told = only && a === at ? T.here || 'you are here' : seen(run, a.q.id) ? T.done || 'been there' : a === now ? '' : T.next || 'Then you can go here.'; if (only && a === now) told = T.next || '';
      const back = only && L.side; note = K.card(L, L.slip, (g) => K.slip(g, L, run, a, can(a), back ? '' : told), L.sw); note.u = 0; if (back) { if (bar) bar.free(); bar = foot(); }
      if (back || can(a)) { const n = note, b = K.goes(L, back ? null : a.q), y1 = K.card(L, b.high, (g) => { g.translate(0, b.high / 2); K.yellow(g, L, back ? null : a.q); }, L.sw), free = n.free, plain = n.draw; n.free = () => { free(); y1.free(); }; n.draw = (g, x, y, hop = 0) => { plain(g, x, y); y1.draw(g, x + 3 * hop, y + b.by - b.high / 2 - 15 * hop); }; }
    };
    const foot = () => K.card(L, L.strip / L.bk, (g) => (only ? K.home(g, L, told) : K.strip(g, L, run)), L.bw, L.bk);
    const under = (x) => { let l = []; try { l = R.spots(run); } catch (e) { /* none */ } const p = run.pockets || [], { x0, gap } = K.tight(L, run, l.length), s = l[Math.floor((x - x0) / gap)]; return Math.abs(x - K.POCKET - K.more(L)) < 20 && p.length ? { pocket: p[0] } : s && s.ids ? { trinket: s.ids[0] } : null; };
    /* whose place this is: the strip, the note, the button on it */
    const whose = (x, y) => {
      const b = L.h - L.strip, g = K.goes(L, only || !sel ? null : sel.q); if (!L.side) return y > b ? { bar: 1, x } : y > b - L.slip ? { note: 1, go: x > g.x - 16 && Math.abs(y - b + 29) < 30 } : {};
      if (x > L.sx - 5 && x < L.sx + L.sw + 5 && y > L.sy) return { note: 1, go: x > L.sx + g.x - 14 && x < L.sx + g.x + g.w + 14 && y > L.sy + g.by - g.high * 0.5 }; return y > b ? (x > L.bx - 12 && x < L.bx + L.bw * L.bk + 4 ? { bar: 1, x: (x - L.bx) / L.bk } : { note: 1 }) : {};
    };
    const S = { get chosen() { return sel ? sel.q.id : null; }, get eye() { return mode === 'idle' && sel && (sel.i || (!K.sitting.has(sel.q.foe) && K.album.has(sel.q.foe))) ? sel.q.id : null; }, get busy() { return mode !== 'idle' || busy; },
      spot(id) { const a = L.byId[id], p = (x, y) => ({ x: x * L.U, y: y * L.U }), y = L.h - L.strip + (L.strip - L.sb) / 2, x0 = L.side ? L.bx : 0, k = L.bk || 1; if (a) return p(a.x, a.y); if (id === 'menu') return p(x0 + 22 * k, y); if (id === 'case') return p(x0 + 200 * k, y); if (id === 'back' && !L.side) return p(L.W / 2, y); if (!/^(go|back)$/.test(id)) return null; const b = K.goes(L, only || !sel ? null : sel.q); return L.side ? p(L.sx + b.x + b.w / 2, L.sy + b.by) : p(b.x + b.w / 2, L.h - L.strip - 29); },
      begin() { K.takeOut(); q.open = true; lay(rest()); note.u = 9; if (!bar) bar = foot(); },
      end() { leave(q); free(q); if (ready === q) ready = null; K.putAway(); note.free(); if (gone) gone.free(); bar.free(); drop(...K.card.old.splice(0)); if (S.hand) Stage.canvas.style.cursor = ''; },
      pick(a) { a = a || rest(); if (sel === a) { poke = 1; return; } sel = a; wave = 0; lay(a); say(['pencil_squeak', 'tap'], { vol: 0.7, pan: (a.x / L.W - 0.5) * 1.2 }); a.v += 2.4; },
      room(x, y) { x /= L.U; y /= L.U; if (y > L.foot - 2 || (L.side && whose(x, y).note)) return null; let b = null, d = 24; L.rooms.forEach((a) => { const e = Math.hypot(Math.max(0, Math.abs(x - a.x) - a.w / 2), Math.max(0, a.top - y, y - a.bottom)); if (e < d) { d = e; b = a; } }); return b; },
      /* whoever taps before the lamp is on means it all the same (S.wish) */
      down(x, y) { S.first = null; S.stale = false; S.early = !busy && /^(wait|open|back)$/.test(mode); if (mode !== 'idle' || busy) return; was = sel; const a = S.room(x, y); S.first = a; if (a && a !== sel) { S.pick(a); mine = null; } },
      move(x, y, h) { if (mode !== 'idle' || busy || !S.first || h.far < 14) return; const a = S.room(x, y); if (a && a !== sel) { S.pick(a); mine = null; } },
      cancel() { S.first = null; },
      up(x, y, h) {
        if (busy || S.stale) return; if (mode !== 'idle') { haste = 3.2; if (S.early && h.far < 26) S.wish = [x, y]; S.early = false; return; } const p = whose(x / L.U, y / L.U); if (h.far > 26 && !(S.first && S.room(x, y) === S.first)) return;
        if (only && (p.bar || (L.side && p.go))) return S.back(); if (p.bar) { const cure = Math.abs(p.x - K.POCKET - K.more(L)) < 24 && run.hearts < run.heartsMax && (run.pockets || []).find((id) => ((R.CONTRABAND || {})[id] || {}).when === 'any'); return p.x < 48 ? S.sheet('menu') : S.sheet('case', cure ? { pocket: cure } : under(p.x)); }
        if (p.note) { if (!sel) return S.pick(null); if (can(sel) && p.go) return S.walk(sel); if (who(sel)) return S.sheet('who', who(sel)); poke = can(sel) ? 1 : 0; sel.v += 1.6; say(['hover']); return; }
        /* The first room is being read before anybody has touched it. So a tap on it is the first one, not the second. And whoever was tapping to hurry the paper does not mean the room (m) */
        const a = S.room(x, y); if (!a) { if (sel !== rest()) S.pick(null); return; } if (a !== was || mine !== a) { if (a === was) { poke = 1; a.v += 1.6; say(['hover']); } mine = a; return; } if (can(a) && m > 0.5) S.walk(a); else { a.v += 1.6; say(['hover']); }
      },
      hover(x, y) { if (!L.side && !S.hand) return; const p = whose(x / L.U, y / L.U), on = L.side && mode === 'idle' && !busy && (p.bar || p.go || (p.note ? who(sel) : S.room(x, y))) ? 'pointer' : ''; S.hand = true; if (Stage.canvas.style.cursor !== on) Stage.canvas.style.cursor = on; },
      /* the phone was turned: another sheet, and everybody goes on where they were. Whoever had set out arrives */
      turn() {
        const id = (a) => (a ? a.q.id : null), s = id(sel), w = id(to), k = mode, o = id(mine); if (k === 'shut') return S.done(null); if (keyOf(run) === q.key) return; leave(q); [note, gone, bar].forEach((c) => { if (c) c.free(); }); drop(...K.card.old.splice(0)); note = gone = bar = null; q = prepare(run); q.open = true; L = q.L; S.first = S.wish = was = null; S.stale = true; S.early = false; seat(); sel = L.byId[s] || null; mine = L.byId[o] || null; to = L.byId[w] || null; lay(sel || rest()); note.u = 9; if (gone) gone.free(); gone = null; if (!bar) bar = foot(); if (S.hand) Stage.canvas.style.cursor = '';
        if (to) { path = K.track(leg(L, to.i)); if (k === 'walk') say(['door_' + door1(to), 'door_open']); mode = 'in'; m = Math.max(k === 'in' ? m : 0, 0.4); return; } if (k === 'wait' && !S.turned) { m = 0; return; } S.turned = true; mode = 'wait'; m = 0; step(q, 50);
      },
      back() { if (!only || mode !== 'idle' || busy) return; go('shut'); say(['paper_slide', 'tap']); },
      async sheet(k, id) { if (!open || busy || (only && k !== 'who')) return; busy = true; say(['tap']); try { await open(k, id); } catch (e) { /* closed the hard way */ } busy = false; if (S.over) return; bar.free(); bar = foot(); lay(sel || rest()); },
      /* there is only one way, and it leads down: the arrows go through the rooms, Enter goes in */
      key(e) {
        if (mode !== 'idle') { if (/^(Enter| |Escape)$/.test(e.key)) haste = 3.2; return; } if (busy) return false; const enter = e.key === 'Enter' || e.key === ' ', i = sel ? sel.i : -1, d = { ArrowDown: 1, ArrowUp: -1, ArrowRight: L.dir, ArrowLeft: -L.dir }[e.key];
        if (only && (/^(Escape|m)$/i.test(e.key) || (enter && !who(sel)))) return S.back(); if (d) { S.pick(L.rooms[clamp(i + d, 0, 2)]); mine = sel; } else if (/^[1-3]$/.test(e.key)) { S.pick(L.rooms[+e.key - 1]); mine = sel; } else if (enter) { if (only) S.sheet('who', who(sel)); else if (can(sel)) S.walk(sel); else S.pick(now); } else if (e.key === 'Escape') { if (sel !== rest()) S.pick(null); else S.sheet('menu'); } else return false;
      },
      walk(a) { if (mode !== 'idle' || busy) return; if (S.hand) Stage.canvas.style.cursor = ''; to = a; path = K.track(leg(L, a.i)); go('walk'); haste = 1; S.secs = clamp(path[path.length - 1][3] / 300, 0.46, 0.66); say(['pencil_line', 'draw_x'], { secs: S.secs }); say(['walk', 'footstep'], { step: 4, secs: S.secs, vol: 0.6 }); },

      draw(g, t, dt, u) {
        const d = dt * haste, calm = Stage.calm; m += d; wave += dt; poke = Math.max(0, poke - dt * 3.4); note.u += dt; if (gone && (gone.u += dt) > 0.3) { gone.free(); gone = null; }
        step(q, mode === 'wait' ? 16 : mode === 'idle' ? 6 : 3); Stage.screen(g); g.fillStyle = NIGHT; if (mode === 'idle' && (m > 0.3 || calm)) { const y = L.foot + 11, e = L.h - L.strip + 1 - y; if (e > 0) g.fillRect(0, y * L.U, Stage.view.W, e * L.U); } else g.fillRect(0, 0, Stage.view.W, Stage.view.H);
        /* As long as it is not printed one sees where the school map ends */
        const cover = () => { g.save(); g.scale(L.U, L.U); paper(g, L, false, true); Kid.draw(g, me.x, me.y, { pose: 'stand', left: me.left, z: L.kid }); g.restore(); };
        if (mode === 'wait') { if (q.done && (S.turned || only || calm || u > 0.25)) { go(only || S.turned ? 'idle' : at ? 'back' : 'open'); if (only) say(['page_turn']); if (calm || S.turned) m = 9; else if (!at) { m = Math.min(0.3, S.lying || 0); if (!S.lying) say(['paper_land', 'page_turn'], { pitch: -2 }); } } else { if (!at && !only && !S.turned) { S.lying = (S.lying || 0) + dt; cover(); once('land', ['paper_land', 'page_turn'], { pitch: -2 }); } return; } }
        if (mode === 'open' && m > TORN) once('rip', ['paper_flick', 'page_turn'], { pitch: -5 }); if (mode === 'open' && m > TORN + 0.06) once('fall', ['whoosh', 'paper_slide'], { vol: 0.6 });
        let cam = null; if (mode === 'back') { const e = 1 - outCubic(clamp((m - HOLD) / 0.5)); cam = { e, a: at, z: lerp(1, 2.6, e) }; if (at.i !== 1) once('cut', ['draw_x']); if (m > HOLD + 0.86) go('idle'); } if (mode === 'open' && m > TORN + FALL + 0.4) go('idle');
        if (mode === 'idle' && !sel) { sel = rest(); wave = 0; sel.v += 2.4; mine = null; say(['pencil_squeak', 'tap'], { vol: 0.7 }); } if (mode === 'idle' && S.wish && !busy) { const w = S.wish; S.wish = null; S.down(...w); S.up(...w, { far: 0 }); } if (mode === 'shut' && (calm || m > 0.2)) return S.done(null); if (mode === 'walk' && m > S.secs + 0.06) { go('in'); say(['door_' + door1(to), 'door_open']); }
        if (mode === 'in') { const e = calm ? 0 : inCubic(clamp(m / 0.46)); cam = { e: Math.min(1, e * 1.6), a: to, z: lerp(1, to.i === 2 ? 5 : 8, e) }; }
        if (cam && cam.z === 1) cam = null; q.close = K.Shelf.close = !!cam && cam.z > 1.2; K.Shelf.left = mode === 'walk' || mode === 'in' ? 0 : 1; const slide = !only || S.turned || calm ? 0 : mode === 'shut' ? inCubic(clamp(m / 0.2)) * L.h : (1 - outCubic(clamp(m / 0.26))) * L.h, beat = calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 4.2), on = !!now && K.lamp(lampAt());
        g.save(); g.scale(L.U, L.U); if (cam) { const { a, z, e } = cam, cy = (L.side ? L.h : L.h - L.strip) * 0.5; cam.sx = lerp(a.x, L.W / 2, e); cam.sy = lerp(a.y, cy, e); g.translate(cam.sx, cam.sy); g.scale(z, z); g.translate(-a.x, -a.y); } if (slide) g.translate(0, slide); g.drawImage(q.cv, 0, 0, L.W, q.cv.height / q.D);
        L.rooms.forEach((a) => { const s = Math.min(dt, 0.033), goal = a === sel ? (a.i === 2 ? 1.05 : 1.1) : 1; a.v += ((goal - a.z) * 340 - a.v * 20) * s; a.z += a.v * s; });
        if (on) { ladder(g, L.rungs[now.i], L.wide, SUN); if (now.i < 2) lamps(g, now, beat, sel === now); }
        if (can(sel) && mode === 'idle') { const s = steps(sel), len = s[s.length - 1][3], f = calm ? 0 : (t * 26) % 13; g.fillStyle = BLUE; g.beginPath(); for (let x = f; x < len - 12; x += 13) K.lined(g, s, x + 7, x, 0.8); g.fill(); }
        const trod = (g) => old.forEach((s) => way(g, s)); trod(g);
        const in0 = (a, fn) => { g.save(); g.translate(a.x, a.y); g.scale(a.z, a.z); fn(); g.restore(); }, [a, b, c] = L.rooms, hot = now === c && on;
        in0(c, () => { if (hot) rays(g, L, c, calm ? 0 : Math.sin(t * 2.6)); q.put(g, 'three' + hot, doorBox(L, c), (g) => door(g, L, c, hot)); wheel(g, L, c, t, hot); }); lake(g, q, t);
        in0(a, () => one(g, L, a, now === a || (only && at === a) ? (on || only ? 'lit' : 'dark') : 'done', t, { put: q.put, under: old.length && trod })); if (b.q.kind === 'pipe') in0(b, () => q.put(g, 'pipe', pipeBox(b), (g) => pipe(g, L, b))); else if (now === b && on) K.room(g, L, b, 'lit', t, { live: true, z: b.z, big: sel === b }); else K.shut(g, L, b, 'dark' + (sel === b ? '+' : ''), 'dark', { z: b.z, big: sel === b });
        /* Behind it there never was a shop: the picture of it comes off the wall */
        if (mode === 'back' && at === b && !calm) { const p = clamp((m - 0.12) / 0.6); if (p > 0.02) once('off', ['paper_lift', 'page_turn']); if (p < 1) { g.save(); g.translate(b.x, b.y + p * p * L.h * 0.9); g.rotate(p * 0.7 * L.dir); g.translate(-b.x, -b.y); K.room(g, L, shop, 'lit', 0, {}); g.restore(); } }
        L.rooms.forEach((a) => { if (!(run.trail || []).includes(a.q.id) || (only && a === at)) return; const p = a === at && mode === 'back' ? clamp((m - (a === b ? 0.5 : 0.05)) / 0.24) : 1; if (a === b && a === at && mode === 'back' && p > 0) once('cut', ['draw_x']); K.crossed(g, a.i ? Object.assign({}, a, { h: a.h * 1.3, w: a.w * 0.9 }) : a, p); });
        if (to) way(g, path, path[path.length - 1][3] * (mode === 'in' ? 1 : smooth(m / S.secs))); walker(g, t); if (mode === 'open' && m < TORN && !calm) { paper(g, L, false, true); Kid.draw(g, me.x, me.y, { pose: 'stand', left: me.left, z: L.kid }); } else if (mode === 'open' && m < TORN + FALL && !calm) { const p = clamp((m - TORN) / FALL), e = p * p; g.save(); g.translate(e * L.W * 0.06 * L.dir, e * L.h * 1.2); g.rotate(e * 0.2 * L.dir); paper(g, L, true); g.restore(); } g.restore();
        // ---- the note and the strip, as on the school map
        g.save(); g.scale(L.U, L.U); const rise = mode === 'open' ? outCubic(clamp((m - TORN - FALL) / 0.35)) : mode === 'back' ? outCubic(clamp((m - HOLD) / 0.4)) : mode === 'walk' ? 1 - inCubic(clamp(m / 0.3)) : mode === 'in' ? 0 : slide ? 1 - slide / L.h : 1, y0 = L.side ? L.sy + (1 - rise) * (L.h - L.sy + 20) : L.h - L.strip - L.slip + 2 + (1 - rise) * (L.slip + L.strip + 20), mid = L.sx + L.sw / 2, low = L.h - L.strip + (1 - rise) * 200, floor = () => { g.fillStyle = NIGHT; g.fillRect(0, low, L.W, L.strip); }; if (L.side) floor();
        if (gone && !calm) { const p = gone.u / 0.3; g.save(); g.translate(mid, y0 + L.slip / 2 + p * p * 190); g.rotate(p * 0.16); gone.draw(g, -L.sw / 2, -L.slip / 2); g.restore(); } const inn = calm ? 1 : outBack(clamp(note.u / 0.2)); if (rise > 0) { g.save(); g.translate(mid, y0 + L.slip / 2 + (1 - inn) * 120); g.rotate((1 - inn) * -0.05 + 0.004); note.draw(g, -L.sw / 2, -L.slip / 2, Math.sin(Math.min(1, poke) * Math.PI)); g.restore(); } if (!L.side) floor();
        if (L.side) { g.translate(L.bx, L.h - L.strip + (1 - rise) * (L.strip + 10)); g.scale(L.bk, L.bk); g.translate(0, L.strip - L.h); } bar.draw(g, 0, L.side ? L.h - L.strip : L.h - L.strip + (1 - rise) * (L.strip + 10)); g.restore();
        if (mode === 'in') { const C = to.i === 2 ? { ink: NIGHT, deep: V[0], hot: '#e0288a', accent: '#ff3fa0', pale: NIGHT } : to.i ? { ink: NIGHT, deep: '#0d6a72', hot: '#df3d1c', accent: SUN, pale: BONE } : Cine.kit.palette(to.q.foe), p = clamp((m - 0.24) / 0.24), v = Stage.view; if (p > 0 && calm) { g.fillStyle = C.pale; g.fillRect(0, v.H * (1 - p), v.W, v.H * p + 1); } else if (p > 0) K.burst(g, v, C, p, cam ? cam.sx * L.U : v.W / 2, cam ? cam.sy * L.U : v.H / 2); if (m > 0.5) S.done(to.q.id); }
      },
    };
    const door1 = (a) => ['class', 'eddie', 'boss'][a.i], steps = (a) => a.steps || (a.steps = K.track(leg(L, a.i)));
    /* your line. The ground is dark here, so it is drawn on a strip of light */
    const way = (g, s, to1 = 1e9) => { K.line(g, s, to1, 0, BONE, 2.1); K.line(g, s, to1); };
    /* the marks round a room that wants you to come, the same as on the school map */
    function lamps(g, a, beat, big) { const k = big ? 1.5 : 1, z = a.z; K.shell(a); g.fillStyle = a.i === 1 ? K.glow(a) : SUN; g.beginPath(); a.rays.forEach((r) => { const e = a.i ? 0 : 5, x = a.x + r[0] * z + r[2] * e, y = a.y + r[1] * z + r[3] * e; K.ray(g, x, y, 2.8 * k, x + r[2] * (3 + 5 * beat * r[4]) * k, y + r[3] * (2.6 + 4.6 * beat * r[4]) * k, 0.6); }); g.fill(); }
    function walker(g, t) {
      const z = L.kid; if (mode === 'walk' || mode === 'in') { const l = path[path.length - 1][3], p = mode === 'in' ? 1 : smooth(m / S.secs), a = K.place(path, l * p), b = K.place(path, Math.max(0, l * p - 13)); me.left = Math.cos(a[2]) < -0.2 ? true : Math.cos(a[2]) > 0.2 ? false : me.left; if (mode === 'in') return; Kid.draw(g, b[0], b[1] + 2, { pose: Math.floor(m * 16) % 2 ? 'a' : 'b', left: me.left, z }); const inn = clamp(m / 0.08), out = clamp((m - S.secs) / 0.06); K.pen(g, L, a[0] + (1 - inn) * 90 + out * 90, a[1] + (1 - inn) * 80 + out * 90, 2.42 + Math.sin(m * 38) * 0.045 + (a[0] / L.W - 0.5) * -0.3, 0); return; }
      if (mode === 'back' && m < HOLD) return; Kid.draw(g, me.x, me.y, { pose: mode === 'idle' && can(sel) ? 'up' : 'stand', left: me.left, z, sq: 1 + Math.sin(t * 2.6) * 0.012 });
    }
    return Cine.play(S);
  };
  Object.assign(Cine.down, { plan, ahead(run) { const q = prepare(run), go = () => { if (ready !== q || q.open) return null; const end = performance.now() + 1; do { if (!work(q)) return null; } while (performance.now() < end); return [go]; }; return [go]; }, forget() { leave(ready); free(ready); ready = null; } });
})(window.BT = window.BT || {});

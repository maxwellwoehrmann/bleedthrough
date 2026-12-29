/* TIC TAC GO: the map of the basement. The school map ends at the ground floor. Under it nobody has drawn anything: somebody tears the paper off, and below is what is really there.
     Cine.down({run, open, look, dawn}) -> Promise(nodeId | null)      the same bargain as Cine.map (src/cine/map.js), which hands over to it as soon as run.deep is set. So nobody else has to know that there are two
                                            dawn: the door has just been opened (src/cine/door.js), and the light goes down in front of you
     Cine.down.ahead(run)  Cine.down.forget()                     the same
   Three stops and only one way: the door on the ground floor and who stands in front of it, a shop, the last door.
   IT IS DARK until he has let you pass (R.guarded, and whoever looks at the map while they fight him sees the same): then there is one stop and nothing else on this sheet. Not a room, not a ladder, no water. A sheet in the dark does not
   even know of them (plan), so no finger, no key and no note can find one.
   THE SHOP IS A LIE, and it has to be a good one. As long as nobody has been in there it is Eddie's door from the school map, painted, lit, described and opened by the same lines (Cine.map.kit): the rules call that node a boss,
   and nothing in here may show it: no numbers, no card about who it is, no goo near it, nothing that drips. What was behind it hangs there from then on.
   The sheet with everything on it that keeps still is painted once, in helpings. Live are the room that is lit, the lake (one strip for each color, they slide), your line and you.
   Units are those of the school map: 390 wide upright, 640 high across, 372 on a phone that lies on its side */
(function (BT) {
  'use strict';
  const Cine = BT.Cine, Stage = BT.Stage, I = BT.Ink, K = Cine.map.kit, Kid = Cine.map.kid, { rnd, clamp, lerp, outBack, outCubic, inCubic, canvas, drop, TAU } = I, R = BT.Rules, words = () => R.WORDS || {}, { say } = K;
  const SHOP = ['eddie'];      // whose room is a shop on the map until you have been inside. Nobody else is disguised: the last door says that it is shut, and nothing about who is there
  const NIGHT = '#0e0b14', BONE = '#f9ebd0', SHADE = '#f0dcb4', SUN = '#ffc914', BLUE = '#1729b4', RED = '#d3231b', IRON = '#1d1733', INK = '#0c1216', STEEL = '#35606e', PALE = '#8fd0c7', WHITE = '#fffdf6', V = ['#2d2166', '#5238b0', '#9a82f5'], IDS = ['myth', 'art', 'gym', 'chemistry', 'astronomy', 'biology', 'history', 'computers'];
  const SAY = () => Object.assign({ nobody: [], says: '' }, words().down);
  const poly = (g, q, c) => { g.fillStyle = c; g.beginPath(); q.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); }, oval = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
  const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, seen = (run, id) => run.at === id || (run.trail || []).includes(id);
  /* does nobody know yet what is down there? peek: they only look, and as long as the door is shut there is nothing to see, on whatever sheet of paper they are just now */
  const hidden = (run, peek) => R.guarded(run) || (!!peek && !run.opened);

  // ============================================================ where everything is
  /* one, two, three: the rooms, as the school map knows a room (x y w h top bottom r k), with a node of their own: what the note says about them. real: the node of the rules */
  function plan(run, v = Stage.view, dark = hidden(run)) {
    const real = run.map.rows.map((r) => r[0]), T = SAY(), foe = (words().people || {})[real[0].foe] || {}, her = (R.SUBJECTS && R.SUBJECTS[real[0].foe]) || {}, base = (i) => ({ id: real[i].id, row: i, lane: 1, pay: null, to: real[i].to || [] });
    const q = [Object.assign(base(0), { kind: 'class', foe: real[0].foe, name: T.one, go: T.on, pay: 'door', wage: T.wage, sub: foe.name || her.student || real[0].foe, more: foe.who ? foe.who + ' ' + (real[0].foe === 'grout' ? T.more : T.still) : T.still }), seen(run, real[1].id) || !SHOP.includes(real[1].foe) ? Object.assign(base(1), { kind: 'pipe', name: T.pipe, text: T.noshop }) : Object.assign(base(1), { kind: 'eddie' }), Object.assign(base(2), { kind: 'drain', name: T.three, text: T.drain, go: T.go })];
    const L = Cine.map.plan(Object.assign({}, run, { map: Object.assign({}, run.map, { rows: q.map((n) => [n]) }) }), v), a = q.map((n) => L.byId[n.id]), X = L.side ? L.X : (x) => x, put = (i, x, y, w, h) => { const o = { q: q[i], real: real[i], r: i, i, d: L.dir || 1, k: a[i].k, x: X(x), y, w, h, top: y - h / 2, bottom: y + h / 2, z: 1, v: 0 }; L.byId[q[i].id] = o; return o; };
    L.dark = dark; L.long = false; const d = L.dir = L.dir || 1; L.out0 = (d < 0 ? L.edge : L.out) || 0; const small = L.small = !L.side || L.short, t = L.tall; let A;
    /* The door stands on the ground floor, and he hangs next to it in a frame, the same as everybody upstairs. In the dark that is all there is, as large as that and on the left for either hand: the note lies lower.
       When there is light below, the floor goes up and makes room. x, y: the corner of the black part of the building, on the side of the door. h: how high it is, k: how large the door is drawn (it is 134 by 191), f, fh: the frame, rim: what is left round them, gap: from the floor to the torn edge */
    const gate = (x, y, h, k, f, fh, rim, gap) => {
      const s = dark ? 1 : d, M = dark ? (x) => x : X, dw = 134 * k, w = rim * 2 + dw + f + (small ? 10 : 24); L.floor = y + h; L.top = L.floor + gap; L.k = k; L.sill = M(x + rim + dw / 2); L.block = [Math.min(M(x), M(x + w)), y, w, h]; L.way = s;
      const o = put(0, 0, L.floor - rim - fh / 2 - (small ? 1 : 4), f, fh); o.x = M(x + rim + dw - 5 * k + f / 2); o.d = s; L.start = [M(x + w) + s * (small ? 25 : 42), L.floor + 1]; return o;
    }, beside = (x) => L.block[0] + L.block[2] + x;
    if (!L.side) {
      if (dark) { A = [gate(8, L.st + lerp(44, 52, t), lerp(140, 162, t), 0.62, 108, lerp(108, 124, t), 8, 13)]; L.lake = L.foot; L.talk = [beside(10), L.block[1] + 42, 390 - beside(16), 20]; L.head = [14, L.st + lerp(25, 29, t), 23]; L.say = [L.W / 2, lerp(L.top, L.foot, 0.6), 30]; }
      else { const h = lerp(86, 106, t); A = [gate(8, L.st + 39, h, (h - 6) / 191, h - 17, h - 17, 7, 11)]; L.lake = L.foot - lerp(16, 28, t); const H = L.lake - L.top, h2 = clamp(H * 0.21, 70, 84), h3 = clamp(H * 0.42, 142, 182); A.push(put(1, 292, L.top + H * 0.34, 118, h2), put(2, 128, L.lake - h3 / 2 + 6, 110, h3)); L.head = [14, L.st + 21, 21]; L.say = [300, lerp(A[1].bottom, L.lake, 0.44), 23]; }
      L.span = 235;
    } else {
      const e = (v.flip ? L.W - L.sx - L.sw : L.sx) - 12, o = L.out, w = e - o, c = v.flip ? L.W - L.sx - L.sw / 2 : L.sx + L.sw / 2;
      if (L.short) {
        if (dark) { A = [gate(L.out0 + 10, L.st + 12, 144, 0.7, 118, 118, 9, 11)]; L.lake = L.foot; L.talk = [beside(13), L.st + 44, 300, 21]; L.head = [beside(238), L.st + 24, 21]; L.hall = [L.W - (v.flip ? o : L.edge) - 26, 76, beside(330)]; L.say = [X(o + w * 0.64), lerp(L.top, L.foot, 0.5), 30]; }
        else { A = [gate(o + 12, L.st + 7, 88, 0.43, 72, 72, 7, 10)]; L.lake = L.foot - 12; const H = L.lake - L.top; A.push(put(1, o + w * 0.54, L.top + H * 0.44, clamp(w * 0.225, 90, 114), 72), put(2, o + w * 0.86, L.lake - 58, clamp(w * 0.19, 74, 90), 124)); L.head = [X(o + 12 + L.block[2] + 16), L.st + 26, 21]; if (d > 0) L.hall = [L.W - L.edge - 26, 60, beside(190)]; L.say = [X(c), L.top + (L.sy - L.top) * 0.38, 23]; }
        L.span = 300;
      } else {
        if (dark) { A = [gate(L.out0 + 28, L.st + 64, 230, 1.1, 188, 188, 14, 16)]; L.lake = L.foot; L.talk = [beside(24), L.block[1] + 62, 420, 29]; L.head = [L.out0 + 26, L.st + 35, 32]; L.hall = [L.W - (v.flip ? o : L.edge) - 40, 118, beside(336)]; L.say = [X(o + w * 0.56), lerp(L.top, L.foot, 0.5), 58]; }
        else { A = [gate(o + 28, L.st + 12, 138, 0.67, 114, 114, 10, 15)]; L.lake = L.foot - 24; const H = L.lake - L.top; A.push(put(1, o + w * 0.77, L.top + H * 0.36, 138, 98), put(2, o + w * 0.4, L.lake - 82, 124, 172)); L.head = [X(o + 28 + L.block[2] + 26), L.st + 38, 32]; if (d > 0) L.hall = [L.W - L.edge - 40, 96, beside(300)]; L.say = [X(c - 22), L.top + (L.sy - L.top) * 0.32, 60 * clamp((L.sw - 40) / 398, 0.7, 1)]; }
        L.span = 430;
      }
    }
    L.rooms = L.all = A; if (dark) q.slice(1).forEach((n) => { delete L.byId[n.id]; }); L.glow = A[dark ? 0 : 2].x; L.wide = L.side ? (L.short ? 18 : 22) : 20; L.kid = L.side ? (L.short ? 0.84 : 1.15) : 1; L.step = small ? 21 : 34;
    /* the ladders, from the middle of one thing to the middle of the next: the rooms lie on their ends. The first one comes out of the door */
    L.rungs = dark ? [] : [null, [[L.sill, L.floor - 3], [A[1].x - d * A[1].w * 0.2, A[1].y]], [[A[1].x - (L.short ? -d : d) * A[1].w * 0.2, A[1].y + A[1].h * 0.1], [A[2].x + (L.short ? -d : d) * A[2].w * 0.12, A[2].y - A[2].h * 0.12]]];
    /* the torn edge of the school map */
    const Q = rnd(77); L.tear = []; for (let x = -10; x <= L.W + 14; x += 13 / (L.side ? 1 : 1.2)) L.tear.push([x, L.top + (Q() - 0.5) * 10 + 5 * Math.sin(x * 0.013)]); return L;
  }
  const spot = (a) => (a.i === 2 ? [a.x, a.bottom - 14] : [a.x + a.w * 0.27, a.bottom - 4]), stand = (L, a) => (a.i ? spot(a) : L.dark ? [a.x + L.way * a.w * 0.34, L.floor - L.step + 4] : [L.sill + L.way * 7 * L.k, L.floor + 1]);
  /* your way: to him, and later past him, through the door, down the ladder and in */
  const leg = (L, i) => {
    const a = L.rooms[i], s = stand(L, a), y = L.floor - L.step; if (!i) return [L.start, [lerp(L.start[0], a.x + L.way * a.w / 2, 0.6), y + 3], ...(L.dark ? [] : [[a.x + L.way * a.w * 0.3, y], [a.x - L.way * a.w * 0.4, y]]), s];
    const [p, q] = L.rungs[i], on = (u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)], b = stand(L, L.rooms[i - 1]); return [b, on(i === 1 ? 0.06 : 0.16), on(0.5), on(0.84), [(on(1)[0] + s[0]) / 2, (on(1)[1] + s[1]) / 2 + 4], s];
  };

  // ============================================================ what keeps still
  /* the light: three cuts of it, highest over the last door, and stones in the ground, each a cut darker than what it lies in */
  function ground(g, L) {
    const H = L.foot + 14, far = H - L.top, k = L.small ? 1 : 1.3; poly(g, [[0, 0], [L.W, 0], [L.W, H], [0, H]], NIGHT);
    [[1.02, 1.5], [0.72, 1.05], [0.44, 0.72]].forEach(([h, w], c) => { g.fillStyle = V[c]; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= L.W; x += 4) { const u = Math.min(1, Math.abs(x - L.glow) / (L.span * w)); g.lineTo(x, H - far * h * (1 - 0.78 * u * u) - 13 * k * Math.pow(Math.abs(Math.sin(x * (0.03 - c * 0.004) / k + c * 1.9)), 0.7)); } g.lineTo(L.W, H); g.closePath(); g.fill(); });
    const Q = rnd(4711), n = L.side ? (L.short ? 16 : 30) : 13; for (let i = 0; i < n; i++) { const x = Q.range(40, L.W - 40), y = Q.range(L.top + 40, H - 60), w = Q.range(16, 32) * k, h = Q.range(8, 13) * k, u = Math.abs(x - L.glow) / L.span, d = (H - y) / far, c = d < 0.36 * (1 - 0.7 * u * u) ? 1 : d < 0.62 * (1 - 0.5 * u * u) ? 0 : -1; if (c >= 0) poly(g, [[x, y + h * 0.3], [x + w * 0.3, y], [x + w, y + h * 0.2], [x + w * 0.86, y + h], [x + w * 0.2, y + h * 0.9]], V[c]); }
  }
  /* The same without a light. What is left of the paper up there goes on for a bit, in shreds, each a shade less than the one before, and then there is nothing */
  function pit(g, L) {
    const H = L.foot + 14, Q = rnd(31), far = H - L.top, k = L.side && !L.short ? 1.4 : 1; poly(g, [[0, 0], [L.W, 0], [L.W, H], [0, H]], '#07060a');
    [['#0b0910', 0.5, 15], ['#120e1d', 0.3, 12], ['#1c1633', 0.14, 9]].forEach(([c, y, z], i) => { const q = [[L.W + 20, 0], [-20, 0]]; for (let x = -14; x < L.W + 24; x += Q.range(9, 21) * k) { const u = (x - L.sill) / L.span; q.push([x, L.top + far * y * (0.72 + 0.42 / (1 + u * u * 1.6) + 0.05 * Math.sin(x * 0.021 / k + i * 2)) + Q.range(-z, z) * 0.5 * k]); } poly(g, q, c); });
  }
  /* it runs down on both sides, fattest at the wall. On a phone two of them: more would only be stripes */
  function walls(g, L, side) {
    const f = L.small ? 0.66 : 1.2, list = (side > 0 ? [[4, 1.1, 30, 0], [34, 1.1, 24, 1], [60, 0.62, 15, 2], [82, 0.34, 11, 3]] : [[4, 1.1, 30, 4], [33, 1.1, 22, 5], [58, 0.5, 15, 6], [80, 0.28, 11, 7]]).filter((_, i) => (L.small ? i === 0 || i === 2 : side > 0 || i < 2));
    /* on an upright phone the shop is close to the right wall, and nothing may hang near it */
    list.forEach(([x, far, w, id], i) => { if (L.small && i) { x = 30; if (!L.side && side < 0) far = 0.26; } const X = side > 0 ? x * f : L.W - x * f, y1 = far > 1 ? L.lake + 20 : L.top + (L.lake - L.top) * far, q = []; for (let j = 0; j <= 8; j++) { const u = j / 8; q.push([X + side * (5 * Math.sin(u * 7 + i * 2 + side) + (far > 1 ? 18 * Math.pow(u, 6) : 0)) * f, L.top - 30 + (y1 - L.top + 30) * u, w * f * (0.8 + 0.22 * Math.sin(u * 9 + i * 1.7) + (far > 1 ? 1.1 * Math.pow(u, 5) : u > 0.95 ? 0.5 : 0))]); } BT.Goo.run(g, q, IDS[id], { side: side > 0 ? 1 : -1, edge: L.small ? 3 : 4 }); });
  }
  /* a ladder as the map draws its stairs: a strip of paper with rungs */
  function ladder(g, [a, b], w, c = BONE) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(l / (w * 0.5))); g.save(); g.translate(a[0], a[1]); g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); g.fillStyle = NIGHT; g.fillRect(-3, -w / 2 - 3.4, l + 6, w + 6.8); g.fillStyle = c; g.fillRect(0, -w / 2, l, w); g.fillStyle = NIGHT; for (let i = 0; i < n; i++) g.fillRect((i + 0.5) * l / n - 1.3, -w / 2 + 2.6, 2.6, w - 5.2); g.restore(); }
  /* the ground floor of the school, seen from the side, and the edge where it is torn. below: the part that is torn off, with what it says there. whole: before that, with a line of dashes where one is meant to tear */
  function paper(g, L, below, whole) {
    const e = L.tear, H = L.h + 60, T = SAY(), end = (d) => (below ? [[L.W + 10, H], [-10, H]] : [[L.W + 10, -10], [-10, -10]]).concat(e.map(([x, y]) => [x, y + d + (below ? 0 : (x * 7) % 3)])), half = [[0, L.side ? 0.24 : 0.36], [L.side ? 0.76 : 0.8, 1]], big = L.side && !L.short;
    if (whole) poly(g, [[-10, -10], [L.W + 10, -10], [L.W + 10, H], [-10, H]], BONE); else { poly(g, end(below ? -7 : 8), NIGHT); poly(g, end(below ? -4 : 5), WHITE); poly(g, end(0), BONE); } g.save(); g.beginPath(); if (whole) g.rect(-10, -10, L.W + 20, H + 10); else end(0).forEach(([x, y]) => g.lineTo(x, y)); g.clip(); half.forEach(([a, b]) => { g.fillStyle = SHADE; g.fillRect(a * L.W, -10, (b - a) * L.W, H + 20); }); g.restore();
    if (below || whole) { g.save(); g.translate(L.W / 2, lerp(L.top, L.h, 0.42)); g.rotate(-0.04); BT.Type.small(g, T.end, 0, 0, big ? 67 : 44, NIGHT, 'center', 'Hand'); g.restore(); if (!whole) return; g.fillStyle = NIGHT; for (let x = 6; x < L.W; x += 15) g.fillRect(x, L.top - 1.2, 8, 2.4); }
    const f = L.floor, k = big ? 1.4 : 1, [x, y, z] = L.head; poly(g, [[-10, f - 1.4 * k], [L.W * 0.3, f - 2.2 * k], [L.W * 0.7, f - 1.2 * k], [L.W + 10, f - 2 * k], [L.W + 10, f + 2.6 * k], [L.W * 0.55, f + 1.8 * k], [L.W * 0.2, f + 2.8 * k], [-10, f + 2 * k]], NIGHT); BT.Type.small(g, L.dark ? T.ground : T.head, x, y, z, NIGHT, !L.dark && L.dir < 0 ? 'right' : 'left', 'Hand'); if (L.hall) lockers(g, L); house(g, L);
  }
  /* the rest of the ground floor. Nobody is there now, and what somebody has written over it is about the school */
  function lockers(g, L) {
    const [x1, h, far] = L.hall, y = L.floor, w = h * 0.4, n = clamp(Math.floor((x1 - far) / w), 3, L.short ? 5 : 7), x0 = x1 - w * n, Q = rnd(113), k = h / 118; poly(g, [[x0 - 3 * k, y], [x0 - 4 * k, y - h - 3 * k], [x1 + 3 * k, y - h - 4 * k], [x1 + 4 * k, y]], NIGHT);
    for (let i = 0; i < n; i++) { const x = x0 + w * i, a = Q.range(-0.8, 0.8) * k, at = i === 2, c = at ? WHITE : SHADE; poly(g, [[x + 2 * k, y - h + 1.6 * k + a], [x + w - 2 * k, y - h + 1.6 * k - a], [x + w - 2 * k, y - 6 * k], [x + 2 * k, y - 6 * k]], c); g.fillStyle = NIGHT; for (let j = 0; j < 3; j++) g.fillRect(x + w * 0.27, y - h + (13 + j * 6) * k, w * 0.46, 2.2 * k); poly(g, [[x + w * 0.7, y - h * 0.5], [x + w * 0.8, y - h * 0.5], [x + w * 0.8, y - h * 0.38], [x + w * 0.7, y - h * 0.38]], NIGHT); if (at) BT.Type.small(g, '113', x + w / 2, y - h + 41 * k, 15 * k, NIGHT, 'center', 'Pencil'); if (i === 5) poly(g, [[x + 2 * k, y - h + 1.6 * k], [x + 13 * k, y - h + 6 * k], [x + 13 * k, y - 3 * k], [x + 2 * k, y - 6 * k]], NIGHT); }
    if (!L.dark) return; const z = L.short ? 17 : 25, x = x0 + w * 2.5, [a, b] = SAY().hums; g.save(); g.translate(x - w * 2.2, y - h - (L.short ? 27 : 42)); g.rotate(-0.03); BT.Type.small(g, a, 0, -z * 0.5, z, NIGHT, 'left', 'Hand'); BT.Type.small(g, b, z * 0.4, z * 0.46, z, NIGHT, 'left', 'Hand'); g.restore();
  }
  function nobody(g, L) { const [x, y, z] = L.say; g.save(); g.translate(x, y); g.rotate(-0.03); SAY().nobody.forEach((s, i) => BT.Type.small(g, s, i * z * 0.17, i * z * 1.06, z, L.dark ? '#3a2c7a' : BONE, 'center', 'Hand')); g.restore(); }
  /* The last bit of the building: black like all of it upstairs, with the basement door in it and a strip of light that leads to him. It ends on the floor */
  function house(g, L) {
    const [x, y, w, h] = L.block, f = L.floor, Q = rnd(12), k = L.small ? 1 : 1.3, a = L.rooms[0], s = L.way, e = s > 0 ? x + w : x, z = L.small ? 7 : 10; g.fillStyle = NIGHT; g.beginPath(); [[x - 2, f + 1], [x, y + 2], [x + w * 0.4, y - 1], [x + w, y + 1], [x + w + 1.5, f + 1]].forEach(([x, y]) => g.lineTo(x, y)); g.closePath();
    for (let u = x + 5; u < x + w - 4; u += Q.range(9, 15) * k) { g.moveTo(u - 4 * k, y + 5); g.lineTo(u + Q.range(-1, 1), y - Q.range(4, 9) * k); g.lineTo(u + 4 * k, y + 5); } g.fill(); poly(g, [[a.x, f - L.step - z], [e + s * 3, f - L.step - z + 1], [e + s * 3, f - L.step + z], [a.x, f - L.step + z - 1]], BONE); g.save(); g.translate(L.sill, f); g.scale(L.k, L.k); steel(g, L, s); g.restore();
  }
  /* The basement door, the same as in the film (src/cine/door.js): hung on the left, the lock on the right. 134 by 191, 0,0 is the middle of its foot. Open: what one sees through it are the first steps */
  function steel(g, L, d) {
    g.save(); g.scale(d, 1); g.translate(0, -100); poly(g, [[-67, 100], [-67, -90], [66, -91], [67, 100]], STEEL); poly(g, [[-67, 100], [-67, -90], [-63, -90], [-63, 100]], PALE); poly(g, [[-60, 101], [-60, -84], [60, -85], [61, 101]], INK);
    if (L.dark) {
      poly(g, [[-52, 91], [-52, -79], [54, -80], [55, 91]], STEEL); poly(g, [[-57, 91], [-57, -79], [-52, -79], [-52, 91]], PALE); poly(g, [[-52, 4], [-52, -79], [-6, -79]], PALE); poly(g, [[55, 91], [55, 34], [20, 91]], INK);
      for (const y of [-62, 72]) { poly(g, [[-57, y - 11], [57, y - 12], [57, y + 11], [-57, y + 12]], INK); poly(g, [[-54, y - 7.6], [54, y - 8.4], [54, y + 6], [-54, y + 7]], STEEL); poly(g, [[-54, y - 7.6], [30, y - 8.2], [28, y - 4], [-54, y - 3.4]], PALE); for (const x of [-40, -13, 14, 41]) { oval(g, x, y + 0.8, 4.6, 4.6, INK); oval(g, x - 0.4, y, 2.8, 2.8, PALE); } }
      for (const y of [14, 38]) { poly(g, [[46, y - 3], [64, y - 3.4], [64, y + 9], [46, y + 9.4]], INK); poly(g, [[50, y], [62, y - 0.4], [62, y + 6], [50, y + 6.4]], WHITE); }
      poly(g, [[6, 1], [50, 0], [51, 59], [7, 60]], INK); poly(g, [[10, 5], [46, 4], [47, 55], [11, 56]], SUN); oval(g, 28.4, 22, 7.6, 7.8, INK); poly(g, [[25, 24], [31.8, 24], [35.4, 44], [21.4, 44]], INK);
      poly(g, [[-46, -42], [46, -45], [47, -14], [-45, -11]], INK); poly(g, [[-43, -39], [43, -42], [44, -17], [-42, -14]], WHITE); g.save(); g.translate(0.4, -27.6); g.scale(d, 1); g.rotate(-0.03 * d); BT.Type.small(g, SAY().sign, 0, 0, 18, INK, 'center', 'Thick'); g.restore();
      /* something is behind it, and it is brighter than it is here */
      poly(g, [[-57, 91.6], [57, 91.6], [58, 96], [-58, 96]], V[2]); poly(g, [[-57, 95], [57, 94.6], [58, 101], [-58, 101]], '#ff3fa0');
    } else {
      const Q = rnd(9), star = (y, r, n, c) => { const q = []; for (let i = 0; i < n * 2; i++) { const b = i / n * Math.PI, z = r * (i % 2 ? 0.7 : 1) * Q.range(0.9, 1.08); q.push([4 + Math.cos(b) * z, y + Math.sin(b) * z]); } poly(g, q, c); }; g.save(); g.beginPath(); [[-57, 100], [-57, -81], [56, -82], [57, 100]].forEach(([x, y]) => g.lineTo(x, y)); g.clip(); poly(g, [[-60, -90], [60, -90], [60, 104], [-60, 104]], NIGHT); star(18, 104, 9, V[0]); star(22, 66, 8, V[1]); star(26, 34, 7, V[2]);
      /* down they go, and come towards us */
      poly(g, [[-20, 36], [27, 36], [60, 104], [-56, 104]], NIGHT); [[40, 20, 3, V[2]], [48, 25, 3.6, '#e0288a'], [59, 31, 4.6, V[2]], [73, 39, 5.4, SUN], [89, 48, 6.4, V[2]]].forEach(([y, x, t, c]) => poly(g, [[3 - x, y], [4 + x, y], [5 + x + 1, y + t], [2 - x - 1, y + t]], c)); g.restore(); poly(g, [[56, -82], [60, -86], [60, 100], [57, 100]], V[2]);
      /* the leaf, and what is written on it, from the side */
      poly(g, [[-60, -84], [-28, -88], [-27, 104], [-60, 101]], INK); poly(g, [[-57, -80], [-32, -84], [-31, 99], [-57, 96]], STEEL); poly(g, [[-57, -80], [-51, -81], [-51, 96.6], [-57, 96]], PALE); poly(g, [[-49, -42], [-36, -45], [-36, -17], [-49, -16]], INK); poly(g, [[-47, -39], [-38, -41], [-38, -20], [-47, -19]], WHITE); poly(g, [[-44, 0], [-31, -2], [-31, 54], [-44, 51]], INK); poly(g, [[-41, 4], [-33, 3], [-33, 49], [-41, 47]], SUN);
    } g.restore();
  }
  /* What gets out under a door that is shut: out of the gap, over the floor, and down where the paper ends. It is in no hurry */
  function creep(g, L) {
    const k = L.k, d = L.way, y = L.floor, D = L.top - y, e = L.small ? 1.5 : 2.4, at = (x) => L.sill + d * x * k; [[-34, 30, 8, 'gym'], [-8, 74, 10, 'myth'], [16, 14, 6, 'computers'], [36, 44, 8, 'astronomy']].forEach(([x, far, w, id], i) => { const q = []; for (let j = 0; j <= 6; j++) { const u = j / 6; q.push([at(x + 5 * Math.sin(u * 5 + i * 2)), y - 3 * k + (D + 12 + far * k) * u, w * k * (0.8 + 0.2 * Math.sin(u * 7 + i) + (j === 6 ? 0.5 : 0))]); } BT.Goo.run(g, q, id, { side: i % 2 ? 1 : -1, edge: e }); });
    /* the puddle. It has been there for a while, longer than the mop can keep up with */
    const pool = (r, h, c, dx = 0, dy = 0) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 28; i++) { const b = i / 28 * TAU, z = 1 + 0.07 * Math.sin(i * 2.6 + r); g.lineTo(at(dx + Math.cos(b) * r * z), y + (dy + Math.sin(b) * h * z) * k); } g.closePath(); g.fill(); }; pool(64, 10.4, NIGHT, 0, 1); pool(61, 7.6, '#ff3fa0', 0, 1); pool(58, 6, '#5a2fd0', 0, 1.8); pool(30, 3, '#f26a1b', -18, 2); pool(13, 2.4, '#35f28a', 34, 1.4); pool(9, 1.2, WHITE, -30, 0.8);
  }

  // ============================================================ the rooms. Each round 0,0, in units of the sheet
  /* He is painted by the school map, like everybody else who sits in a room (K.room, K.shut): the same frame, the same light behind him, the same scrap at the corner */
  const sits = (L, a) => [1.045, L.side ? Math.min(a.h * 1.2, a.w * 1.3) : a.h * 1.2], mouth = (L, a) => { const [low, z] = sits(L, a), p = K.album.get(a.q.foe), [x, y] = (p && p.mouth) || [0.46, 0.82], fx = L.side ? -11 * clamp((a.w - 56) / 44) : -11; return [a.x + fx + (x - 0.5) * z, a.bottom + z * (low - 1) + (y - 1) * z]; };
  /* What he says. A paper of its own, its tail at his mouth. Its lines are as long as each other, more or less, because it was cut out for them */
  function speech(L) {
    const a = L.rooms[0], d = L.way, [x0, y0, most, z] = L.talk, N = K.NIL(), str = R.WORDS.curly(SAY().says), wide = (s) => N.measureText(s).width; N.setTransform(1, 0, 0, 1, 0, 0); N.font = `${z}px Pencil`; const all = wide(str), m = z * 0.62; let lines = [], w = 0;
    for (let n = Math.ceil(all / (most - m * 2)); n < 6; n++) { const lim = all / n * 1.16; let line = ''; lines = []; str.split(' ').forEach((s) => { const more = line ? line + ' ' + s : s; if (line && wide(more) > lim) { lines.push(line); line = s; } else line = more; }); lines.push(line); w = Math.max(...lines.map(wide)); if (w <= most - m * 2) break; }
    const W = w + m * 2, lead = z * 1.16, H = lines.length * lead + m * 1.3, x = d > 0 ? x0 : x0 - W, y = clamp(y0 - H / 2, L.st + 4, L.floor - H - 6), near = d > 0 ? x : x + W;
    return { box: [x - 8, y - 8, x + W + 12, y + H + 14], lines, tip: () => { const [x, y] = mouth(L, a); return [x + d * a.w * 0.07, y]; }, draw(g, u) {
      if (u <= 0) return; const e = Stage.calm ? 1 : outBack(clamp(u / 0.2)), tip = this.tip(), s = L.small ? 2.6 : 3.6, base = y + H * 0.62, by = [lerp(near, tip[0], 0.46), lerp(base, tip[1], 0.94)]; g.save(); g.translate(tip[0], tip[1]); g.scale(e, e); g.translate(-tip[0], -tip[1]); const sheet = (o, c) => poly(g, [[x - o, y - o], [x + W * 0.5, y - o - 1], [x + W + o, y - o + 1], [x + W + o + 1, y + H + o], [x + W * 0.4, y + H + o - 1], [x - o + 1, y + H + o]], c);
      /* its tail comes to an end at the corner of his mouth */
      const tail = (o, c) => { const l = [], r = []; for (let i = 0; i <= 14; i++) { const v = i / 14, p = 1 - v, X = (i) => p * p * (near + d * 4) * (i ? 0 : 1) + p * p * base * (i ? 1 : 0) + 2 * p * v * by[i] + v * v * tip[i], px = X(0), py = X(1), tx = 2 * p * (by[0] - near) + 2 * v * (tip[0] - by[0]), ty = 2 * p * (by[1] - base) + 2 * v * (tip[1] - by[1]), t = Math.hypot(tx, ty) || 1, w = z * 0.52 * Math.pow(p, 0.8) + o; l.push([px - ty / t * w, py + tx / t * w]); r.push([px + ty / t * w, py - tx / t * w]); } const n = [tip[0] - by[0], tip[1] - by[1]], q = Math.hypot(...n); poly(g, l.concat([[tip[0] + n[0] / q * o * 2.4, tip[1] + n[1] / q * o * 2.4]], r.reverse()), c); };
      poly(g, [[x - s + 5, y - s + 6], [x + W + s + 5, y - s + 6], [x + W + s + 5, y + H + s + 5], [x - s + 6, y + H + s + 5]], INK); sheet(s, INK); tail(s * 0.8, INK); sheet(0, WHITE); tail(0, WHITE);
      lines.forEach((q, i) => BT.Type.small(g, q, x + m, y + m * 0.72 + (i + 0.5) * lead, z, NIGHT, 'left', 'Pencil')); g.restore(); } };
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
  let ready = null; const keyOf = (run, dark = hidden(run)) => K.keyOf(run) + '|deep' + (dark ? '|dark' : '');
  const leave = (q) => { K.leave(q); }, free = (q) => { if (!q) return; q.dead = true; drop(q.cv, ...q.lake, ...[...q.pics.values()].map((p) => p.c)); q.cv = null; q.lake = []; q.pics.clear(); K.Shelf.free(q.L); };
  /* pictures of what does not move in itself: key, the box [x0, y0, x1, y1] round 0,0, and who paints it. While the camera is close it is painted as ever, a picture would be too coarse */
  const keep = (q) => (g, key, [x0, y0, x1, y1], paint) => {
    if (q.close || g.canvas !== Stage.canvas) { paint(g); return; } let p = q.pics.get(key); if (!p) p = bake(q, key, [x0, y0, x1, y1], paint); g.drawImage(p.c, x0, y0, p.w, p.h);
  }, bake = (q, key, [x0, y0, x1, y1], paint) => { const z = q.D * 1.08, c = canvas((x1 - x0) * z, (y1 - y0) * z), g = c.getContext('2d'), p = { c, w: c.width / z, h: c.height / z }; g.setTransform(z, 0, 0, z, -x0 * z, -y0 * z); paint(g); q.pics.set(key, p); return p; };
  const next = (L, run) => { const a = run.at === null || run.at === undefined ? null : L.byId[run.at], id = a ? a.q.to[0] : L.rooms[0].q.id; return L.byId[id] || null; };
  function prepare(run, dark = hidden(run)) {
    const key = keyOf(run, dark); if (ready && ready.key === key) return ready; if (ready) { if (!ready.open) leave(ready); free(ready); } const L = plan(run, Stage.view, dark), D = Stage.view.dpr * L.U, q = { key, L, D, cv: null, lake: [], pics: new Map(), done: false, dead: false }, now = next(L, run), [a, b, c] = L.rooms; q.put = keep(q);
    const cv = canvas(L.W * D, (L.foot + 12) * D), g = cv.getContext('2d'), on = (fn) => () => { if (q.dead) return; g.setTransform(D, 0, 0, D, 0, 0); g.save(); fn(g); g.restore(); };
    const pic = (key, box, fn) => () => { if (!q.dead && !q.pics.has(key)) bake(q, key, box, fn); }, lit = now === c && !dark, before = new Set(K.sitting.values()), size = sits(L, a)[1], sitters = K.sit(a.q.foe, size * D, ...(L.small ? [2.06, (11 + a.w * 0.14) / size, L.side ? 0.02 : 0.05] : [1.74, (11 + a.w * 0.05) / size])), him = (g) => { g.save(); g.setTransform(D, 0, 0, D, 0, 0); try { if (dark) for (const b of [false, true]) K.room(g, L, a, 'lit', 0, { live: true, big: b, z: b ? 1.13 : 1 }); else K.shut(g, L, a, 'done', 'done', {}); } finally { g.restore(); } }; q.kin = [...K.sitting.values()].filter((up) => !before.has(up)); q.cv = cv;
    q.sheet = [...sitters, () => (q.dead ? null : K.missing(him)), ...(dark ? [on((g) => pit(g, L)), on((g) => { paper(g, L); creep(g, L); }), on((g) => nobody(g, L))]
      : [pic('three' + lit, doorBox(L, c), (g) => door(g, L, c, lit)), on((g) => ground(g, L)), on((g) => { walls(g, L, 1); walls(g, L, -1); }), on((g) => ladder(g, L.rungs[2], L.wide)), on((g) => { paper(g, L); ladder(g, L.rungs[1], L.wide); }), on((g) => nobody(g, L)), ...tides(q)]), () => { q.done = !q.dead; }];
    if (dark) { /* there is no shop */ } else if (b.q.kind === 'pipe') q.sheet.unshift(pic('pipe', pipeBox(b), (g) => pipe(g, L, b))); else q.sheet.unshift(() => (q.dead ? null : K.missing((g) => { g.save(); g.setTransform(D, 0, 0, D, 0, 0); try { for (const big of [false, true]) if (now === b) K.room(g, L, b, 'lit', 0, { live: true, big, z: big ? 1.13 : 1 }); else K.shut(g, L, b, 'dark' + (big ? '+' : ''), 'dark', { z: big ? 1.13 : 1, big }); } finally { g.restore(); } })));
    q.faces = [...Kid.jobs(R.hatted(run)), () => K.missing((g) => K.pen(g, L, 0, 0, 0))]; return (ready = q);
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

  /* The light goes down in front of you, from one thing to the next: how far it reaches there, and when it does. The last one is everywhere. n: which of the notes it sounds */
  const DAWN = { back: 0.55, shop: 0.92, slip: 1.62, end: 2.1 };
  const lights = (L) => { const [, b, c] = L.rooms, k = L.side ? (L.short ? 1.02 : 1.3) : 1, on = (i, u) => { const [p, q] = L.rungs[i]; return [lerp(p[0], q[0], u), lerp(p[1], q[1], u)]; }, l = [[on(1, 0), 60 * k, 0.4], [on(1, 0.3), 68 * k, 0.52], [on(1, 0.64), 74 * k, 0.64], [[b.x, b.y], b.w * 0.92, 0.78], [on(2, 0.4), 70 * k, 1.04], [on(2, 0.78), 78 * k, 1.16], [[c.x, c.y], c.h * 0.9, 1.3], [[c.x, L.lake], Math.hypot(L.W, L.h), 1.56]];
    return l.map(([[x, y], r, at], i) => { const Q = rnd(600 + i), n = i === l.length - 1 ? 26 : 15, big = n > 20; return { at, r, n: i + 1, path(g, m, more) { const u = clamp((m - at) / (big ? 0.42 : 0.17)); if (u <= 0) return; const z = r * (big ? u * u : outBack(u)) + more; let f = Q.first; if (!f) f = Q.first = Array.from({ length: n * 2 }, (_, j) => (j % 2 ? 0.76 : 1) * Q.range(0.93, 1.07)); f.forEach((k, j) => { const b = j / n * Math.PI + i; g[j ? 'lineTo' : 'moveTo'](x + Math.cos(b) * z * k, y + Math.sin(b) * z * k); }); g.closePath(); } }; }); };

  // ============================================================ the show
  Cine.down = function ({ run, open, look: only, dawn } = {}) {
    let q = prepare(run, hidden(run, only)), L = q.L, voice = null, sun = null, mode = 'wait', m = 0, haste = 1, sel = null, was = null, mine = null, note = null, gone = null, bar = null, me = null, told = '', to = null, path = null, busy = false, poke = 0, wave = 0, heard = {}, at, now, old, shop, glass = K.keyOf(run, 0);
    /* Whoever looks here in the middle of the fight has not got past him either: in the dark you always stand where you came in */
    const seat = () => { at = run.at === null || run.at === undefined ? null : L.byId[run.at] || null; now = L.dark ? (only ? null : L.rooms[0]) : next(L, run); old = L.dark ? [] : L.rooms.filter((a) => (run.trail || []).includes(a.q.id)).map((a) => K.track(leg(L, a.i))); shop = L.dark ? null : Object.assign({}, L.rooms[1], { q: Object.assign({}, L.rooms[1].q, { kind: 'eddie', name: undefined, text: undefined }) }); voice = L.dark ? speech(L) : null; sun = L.dark ? null : lights(L); const s = at && !L.dark ? stand(L, at) : L.start; me = { x: s[0], y: s[1], left: at && !at.i && !L.dark ? L.way < 0 : L.way > 0 }; }; seat();
    const T = words().map || {}, go = (k) => { mode = k; m = 0; heard = {}; }, once = (k, ids, o) => { if (heard[k]) return; heard[k] = 1; say(ids, o); }, can = (a) => !only && !!a && a === now, HOLD = at ? 0.46 : 0.04, TORN = 0.62, FALL = 0.5, lampAt = () => (mode === 'back' ? m - HOLD - 0.46 : mode === 'open' ? m - TORN - FALL : mode === 'dawn' ? m - DAWN.shop : mode === 'wait' ? -1 : 9);
    /* who can be asked about: whoever stands at the door, and whoever you are fighting right now. Of the shop nobody says anything */
    const who = (a) => (a && a.q.id && (a.i === 0 || (only && a === at)) ? a.real : null), rest = () => now || at || L.rooms[0];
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
      room(x, y) { x /= L.U; y /= L.U; if (y > L.foot - 2 || (L.side && whose(x, y).note)) return null; let b = null, d = 24; L.rooms.forEach((a) => { const [X, Y, W, H] = a.i ? [a.x - a.w / 2, a.top, a.w, a.h] : L.block, e = Math.hypot(Math.max(0, X - x, x - X - W), Math.max(0, Y - y, y - Y - H));      // the door is his as well
        if (e < d) { d = e; b = a; } }); return b; },
      /* whoever taps before the lamp is on means it all the same (S.wish). Not while the light is still on its way down: nobody can mean what is not to be seen yet */
      down(x, y) { S.first = null; S.stale = false; S.early = !busy && !(dawn && mode === 'wait') && /^(wait|open|back)$/.test(mode); if (mode !== 'idle' || busy) return; was = sel; const a = S.room(x, y); S.first = a; if (a && a !== sel) { S.pick(a); mine = null; } },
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
      /* the phone was turned: another sheet, and everybody goes on where they were. Whoever had set out arrives. empty: every picture on it is gone and nothing else, so it goes on at the same moment, as on the school map */
      turn(v, before, empty) {
        const id = (a) => (a ? a.q.id : null), s = id(sel), w = id(to), k = mode, o = id(mine); if (k === 'shut') return S.done(null); const dark = hidden(run, only); if (keyOf(run, dark) === q.key) return; const same = empty && glass === K.keyOf(run, 0), last = L, you = me, nu = note.u, wish = S.wish; glass = K.keyOf(run, 0); leave(q); [note, gone, bar].forEach((c) => { if (c) c.free(); }); drop(...K.card.old.splice(0)); note = gone = bar = null; q = prepare(run, dark); q.open = true; L = q.L; S.first = S.wish = was = null; S.stale = true; S.early = false; seat(); sel = L.byId[s] || null; mine = L.byId[o] || null; to = L.byId[w] || null; lay(sel || rest()); note.u = 9; if (gone) gone.free(); gone = null; if (!bar) bar = foot(); if (S.hand) Stage.canvas.style.cursor = '';
        if (same) { me = you; note.u = nu; S.wish = wish; L.rooms.forEach((a, i) => { a.z = last.rooms[i].z; a.v = last.rooms[i].v; }); step(q, 100); return; }
        if (to) { path = K.track(leg(L, to.i)); if (k === 'walk') say(['door_' + door1(to), 'door_open']); mode = 'in'; m = Math.max(k === 'in' ? m : 0, 0.4); return; } if (k === 'wait' && !S.turned) { m = 0; return; } S.turned = true; mode = 'wait'; m = 0; step(q, 50);
      },
      back() { if (!only || mode !== 'idle' || busy) return; go('shut'); say(['paper_slide', 'tap']); },
      async sheet(k, id) { if (!open || busy || (only && k !== 'who')) return; busy = true; say(['tap']); try { await open(k, id); } catch (e) { /* closed the hard way */ } busy = false; if (S.over) return; bar.free(); bar = foot(); lay(sel || rest()); },
      /* there is only one way, and it leads down: the arrows go through the rooms, Enter goes in */
      key(e) {
        if (mode !== 'idle') { if (/^(Enter| |Escape)$/.test(e.key)) haste = 3.2; return; } if (busy) return false; const enter = e.key === 'Enter' || e.key === ' ', i = sel ? sel.i : -1, d = { ArrowDown: 1, ArrowUp: -1, ArrowRight: L.dir, ArrowLeft: -L.dir }[e.key];
        if (only && (/^(Escape|m)$/i.test(e.key) || (enter && !who(sel)))) return S.back(); if (d) { S.pick(L.rooms[clamp(i + d, 0, L.rooms.length - 1)]); mine = sel; } else if (/^[1-3]$/.test(e.key)) { S.pick(L.rooms[+e.key - 1]); mine = sel; } else if (enter) { if (only) S.sheet('who', who(sel)); else if (can(sel)) S.walk(sel); else S.pick(now); } else if (e.key === 'Escape') { if (sel !== rest()) S.pick(null); else S.sheet('menu'); } else return false;
      },
      walk(a) { if (mode !== 'idle' || busy) return; if (S.hand) Stage.canvas.style.cursor = ''; to = a; path = K.track(leg(L, a.i)); go('walk'); haste = 1; S.secs = clamp(path[path.length - 1][3] / 300, 0.46, 0.66); say(['pencil_line', 'draw_x'], { secs: S.secs }); say(['walk', 'footstep'], { step: 4, secs: S.secs, vol: 0.6 }); },

      draw(g, t, dt, u) {
        const d = dt * haste, calm = Stage.calm; m += d; wave += dt; poke = Math.max(0, poke - dt * 3.4); note.u += dt; if (gone && (gone.u += dt) > 0.3) { gone.free(); gone = null; }
        step(q, mode === 'wait' || !q.done ? 16 : mode === 'idle' ? 6 : 3); Stage.screen(g); g.fillStyle = NIGHT; if (mode === 'idle' && q.done && (m > 0.3 || calm)) { const y = L.foot + 11, e = L.h - L.strip + 1 - y; if (e > 0) g.fillRect(0, y * L.U, Stage.view.W, e * L.U); } else g.fillRect(0, 0, Stage.view.W, Stage.view.H);
        /* As long as it is not printed one sees where the school map ends */
        const [a, b, c] = L.rooms, in0 = (a, fn) => { g.save(); g.translate(a.x, a.y); g.scale(a.z, a.z); fn(); g.restore(); }, him = (fresh) => { if (L.dark) K.room(g, L, a, 'lit', t, { live: true, z: a.z, big: sel === a }); else if (fresh) K.room(g, L, a, 'done', t, { fresh: m < 0.3 }); else K.shut(g, L, a, 'done', 'done', { z: a.z }); };
        const whole = () => { paper(g, L, false, true); him(); Kid.draw(g, me.x, me.y, { pose: 'stand', left: me.left, z: L.kid, hat: R.hatted(run) }); }, near = { x: L.sill + L.way * 14 * L.k, y: L.floor - 74 * L.k }, NEAR = Math.max(L.W / 78, L.h / 140) / L.k;
        const cover = () => { g.save(); g.scale(L.U, L.U); whole(); g.restore(); };
        if (mode === 'wait') { if (q.done && (S.turned || only || calm || u > 0.25)) { go(only || S.turned ? 'idle' : at ? (dawn && at === a ? 'dawn' : 'back') : 'open'); if (only) say(['page_turn']); if (calm || S.turned) m = 9; else if (mode === 'open') { m = Math.min(0.3, S.lying || 0); if (!S.lying) say(['paper_land', 'page_turn'], { pitch: -2 }); } } else { if (!at && !only && !S.turned) { S.lying = (S.lying || 0) + dt; cover(); once('land', ['paper_land', 'page_turn'], { pitch: -2 }); }
          /* we stand on the first step of those stairs, and that is where the film has left us */
          else if (dawn && at === a && !S.turned) { g.save(); g.scale(L.U, L.U); g.translate(L.W / 2, L.h / 2); g.scale(NEAR, NEAR); g.translate(-near.x, -near.y); house(g, L); g.restore(); } return; } }
        if (mode === 'open' && m > TORN) once('rip', ['paper_flick', 'page_turn'], { pitch: -5 }); if (mode === 'open' && m > TORN + 0.06) once('fall', ['whoosh', 'paper_slide'], { vol: 0.6 });
        let cam = null; if (mode === 'back') { const e = 1 - outCubic(clamp((m - HOLD) / 0.5)); cam = { e, a: at, z: lerp(1, 2.6, e) }; if (at.i !== 1) once('cut', ['draw_x']); if (m > HOLD + 0.86) go('idle'); } if (mode === 'open' && m > TORN + FALL + 0.4) go('idle');
        if (mode === 'dawn') { const e = 1 - outCubic(clamp(m / DAWN.back)); cam = { e, a: near, z: Math.pow(NEAR, e) }; if (m > 0.3) once('cut', ['draw_x']); sun.forEach((s) => { if (m > s.at) once('sun' + s.n, s.n === sun.length ? ['whoosh'] : ['lit'], { step: Math.min(4, Math.ceil(s.n / 2)), vol: 0.8 }); }); if (m > DAWN.end) go('idle'); }
        if (mode === 'idle' && !sel) { sel = rest(); wave = 0; sel.v += 2.4; mine = null; say(['pencil_squeak', 'tap'], { vol: 0.7 }); } if (mode === 'idle' && S.wish && !busy) { const w = S.wish; S.wish = null; S.down(...w); S.up(...w, { far: 0 }); } if (mode === 'shut' && (calm || m > 0.2)) return S.done(null); if (mode === 'walk' && m > S.secs + 0.06) { go('in'); say(['door_' + door1(to), 'door_open']); }
        if (mode === 'in') { const e = calm ? 0 : inCubic(clamp(m / 0.46)); cam = { e: Math.min(1, e * 1.6), a: to, z: lerp(1, to.i === 1 ? 8 : 5, e) }; }
        if (cam && cam.z === 1) cam = null; q.close = K.Shelf.close = !!cam && cam.z > 1.2; K.Shelf.left = mode === 'walk' || mode === 'in' ? 0 : 1; const slide = !only || S.turned || calm ? 0 : mode === 'shut' ? inCubic(clamp(m / 0.2)) * L.h : (1 - outCubic(clamp(m / 0.26))) * L.h, beat = calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 4.2), on = !!now && K.lamp(lampAt());
        g.save(); g.scale(L.U, L.U); if (cam) { const { a, z, e } = cam, cy = (L.side ? L.h : L.h - L.strip) * 0.5; cam.sx = lerp(a.x, L.W / 2, e); cam.sy = lerp(a.y, cy, e); g.translate(cam.sx, cam.sy); g.scale(z, z); g.translate(-a.x, -a.y); } if (slide) g.translate(0, slide);
        /* in the dark there is the floor of the school (it comes last, on top) and nothing else. What the light has reached is cut out of the finished sheet, with an edge round it as long as it grows */
        const dim = mode === 'dawn'; if (dim) { g.fillStyle = SUN; g.beginPath(); sun.forEach((s) => { if (m < s.at + 0.26 && s.n < sun.length) s.path(g, m, L.small ? 4 : 5); }); g.fill(); g.fillStyle = NIGHT; g.fillRect(-20, L.foot + 11, L.W + 40, L.h); g.save(); g.beginPath(); sun.forEach((s) => s.path(g, m, 0)); g.clip(); } g.drawImage(q.cv, 0, 0, L.W, q.cv.height / q.D);
        L.rooms.forEach((a) => { const s = Math.min(dt, 0.033), goal = a === sel ? (L.dark ? 1.04 : a.i === 2 ? 1.05 : 1.1) : 1; a.v += ((goal - a.z) * 340 - a.v * 20) * s; a.z += a.v * s; });
        if (on) { if (L.rungs[now.i]) ladder(g, L.rungs[now.i], L.wide, SUN); if (now.i < 2) lamps(g, now, beat, sel === now); }
        if (can(sel) && mode === 'idle') { const s = steps(sel), len = s[s.length - 1][3], f = calm ? 0 : (t * 26) % 13; g.fillStyle = BLUE; g.beginPath(); for (let x = f; x < len - 12; x += 13) K.lined(g, s, x + 7, x, 0.8); g.fill(); }
        const trod = (g) => old.forEach((s) => way(g, s)); trod(g);
        const hot = now === c && on;
        if (L.dark) { /* and that is all there is */ } else { in0(c, () => { if (hot) rays(g, L, c, calm ? 0 : Math.sin(t * 2.6)); q.put(g, 'three' + hot, doorBox(L, c), (g) => door(g, L, c, hot)); wheel(g, L, c, t, hot); }); lake(g, q, t);
        if (b.q.kind === 'pipe') in0(b, () => q.put(g, 'pipe', pipeBox(b), (g) => pipe(g, L, b))); else if (now === b && on) K.room(g, L, b, 'lit', t, { live: true, z: b.z, big: sel === b }); else K.shut(g, L, b, 'dark' + (sel === b ? '+' : ''), 'dark', { z: b.z, big: sel === b }); }
        /* Behind it there never was a shop: the picture of it comes off the wall */
        if (mode === 'back' && at === b && !calm) { const p = clamp((m - 0.12) / 0.6); if (p > 0.02) once('off', ['paper_lift', 'page_turn']); if (p < 1) { g.save(); g.translate(b.x, b.y + p * p * L.h * 0.9); g.rotate(p * 0.7 * L.dir); g.translate(-b.x, -b.y); K.room(g, L, shop, 'lit', 0, {}); g.restore(); } }
        if (dim) { g.restore(); paper(g, L); if (m > sun[0].at) { g.save(); g.beginPath(); g.rect(-20, 0, L.W + 40, L.top + 4); g.clip(); ladder(g, L.rungs[1], L.wide, on ? SUN : BONE); g.restore(); } trod(g); } him(dim); L.rooms.forEach((a) => { if (!(run.trail || []).includes(a.q.id) || (only && a === at)) return; const p = a === at && mode === 'back' ? clamp((m - (a === b ? 0.5 : 0.05)) / 0.24) : dim ? clamp((m - 0.3) / 0.24) : 1; if (a === b && a === at && mode === 'back' && p > 0) once('cut', ['draw_x']); K.crossed(g, a.i ? Object.assign({}, a, { h: a.h * 1.3, w: a.w * 0.9 }) : a, p); });
        if (to) way(g, path, path[path.length - 1][3] * (mode === 'in' ? 1 : smooth(m / S.secs))); if (!cam || cam.z < 3.6 || mode === 'in') walker(g, t); if (voice) voice.draw(g, mode === 'open' ? m - TORN - FALL - 0.12 : 9); if (mode === 'open' && m < TORN && !calm) whole(); else if (mode === 'open' && m < TORN + FALL && !calm) { const p = clamp((m - TORN) / FALL), e = p * p; g.save(); g.translate(e * L.W * 0.06 * L.dir, e * L.h * 1.2); g.rotate(e * 0.2 * L.dir); paper(g, L, true); g.restore(); } g.restore();
        // ---- the note and the strip, as on the school map
        g.save(); g.scale(L.U, L.U); const rise = mode === 'open' ? outCubic(clamp((m - TORN - FALL) / 0.35)) : mode === 'back' ? outCubic(clamp((m - HOLD) / 0.4)) : mode === 'dawn' ? outCubic(clamp((m - DAWN.slip) / 0.4)) : mode === 'walk' ? 1 - inCubic(clamp(m / 0.3)) : mode === 'in' ? 0 : slide ? 1 - slide / L.h : 1, far = (d) => (slide && /idle|shut/.test(mode) ? slide : (1 - rise) * d), y0 = L.side ? L.sy + far(L.h - L.sy + 20) : L.h - L.strip - L.slip + 2 + far(L.slip + L.strip + 20), mid = L.sx + L.sw / 2, low = L.h - L.strip + far(200), floor = () => { g.fillStyle = NIGHT; g.fillRect(0, low, L.W, L.strip); }; if (L.side) floor();
        if (gone && !calm) { const p = gone.u / 0.3; g.save(); g.translate(mid, y0 + L.slip / 2 + p * p * 190); g.rotate(p * 0.16); gone.draw(g, -L.sw / 2, -L.slip / 2); g.restore(); } const inn = calm ? 1 : outBack(clamp(note.u / 0.2)); if (rise > 0) { g.save(); g.translate(mid, y0 + L.slip / 2 + (1 - inn) * 120); g.rotate((1 - inn) * -0.05 + 0.004); note.draw(g, -L.sw / 2, -L.slip / 2, Math.sin(Math.min(1, poke) * Math.PI)); g.restore(); } if (!L.side) floor();
        if (L.side) { g.translate(L.bx, L.h - L.strip + far(L.strip + 10)); g.scale(L.bk, L.bk); g.translate(0, L.strip - L.h); } bar.draw(g, 0, L.side ? L.h - L.strip : L.h - L.strip + far(L.strip + 10)); g.restore();
        if (mode === 'in') { const C = to.i === 2 ? { ink: NIGHT, deep: V[0], hot: '#e0288a', accent: '#ff3fa0', pale: NIGHT } : to.i ? { ink: NIGHT, deep: '#0d6a72', hot: '#df3d1c', accent: SUN, pale: BONE } : Cine.kit.palette(to.q.foe), p = clamp((m - 0.24) / 0.24), v = Stage.view; if (p > 0 && calm) { g.fillStyle = C.pale; g.fillRect(0, v.H * (1 - p), v.W, v.H * p + 1); } else if (p > 0) K.burst(g, v, C, p, cam ? cam.sx * L.U : v.W / 2, cam ? cam.sy * L.U : v.H / 2); if (m > 0.5) S.done(to.q.id); }
      },
    };
    const door1 = (a) => ['class', 'eddie', 'boss'][a.i], steps = (a) => a.steps || (a.steps = K.track(leg(L, a.i)));
    /* your line. The ground is dark here, so it is drawn on a strip of light */
    const way = (g, s, to1 = 1e9) => { K.line(g, s, to1, 0, BONE, 2.1); K.line(g, s, to1); };
    /* the marks round a room that wants you to come, the same as on the school map */
    function lamps(g, a, beat, big) { const k = big ? 1.5 : 1, z = a.z; K.shell(a); g.fillStyle = K.glow(a); g.beginPath(); a.rays.forEach((r) => { if (!a.i && r[2] * L.way < -0.6) return; const x = a.x + r[0] * z, y = a.y + r[1] * z; K.ray(g, x, y, 2.8 * k, x + r[2] * (3 + 5 * beat * r[4]) * k, y + r[3] * (2.6 + 4.6 * beat * r[4]) * k, 0.6); }); g.fill(); }
    function walker(g, t) {
      const z = L.kid; if (mode === 'walk' || mode === 'in') { const l = path[path.length - 1][3], p = mode === 'in' ? 1 : smooth(m / S.secs), a = K.place(path, l * p), b = K.place(path, Math.max(0, l * p - 13)); me.left = Math.cos(a[2]) < -0.2 ? true : Math.cos(a[2]) > 0.2 ? false : me.left; if (mode === 'in') return; Kid.draw(g, b[0], b[1] + 2, { pose: Math.floor(m * 16) % 2 ? 'a' : 'b', left: me.left, z, hat: R.hatted(run) }); const inn = clamp(m / 0.08), out = clamp((m - S.secs) / 0.06); K.pen(g, L, a[0] + (1 - inn) * 90 + out * 90, a[1] + (1 - inn) * 80 + out * 90, 2.42 + Math.sin(m * 38) * 0.045 + (a[0] / L.W - 0.5) * -0.3, 0); return; }
      if (mode === 'back' && m < HOLD) return; Kid.draw(g, me.x, me.y, { pose: mode === 'idle' && can(sel) ? 'up' : 'stand', left: me.left, z, sq: 1 + Math.sin(t * 2.6) * 0.012, hat: R.hatted(run) });
    }
    return Cine.play(S);
  };
  Object.assign(Cine.down, { plan, ahead(run) { const q = prepare(run), go = () => { if (ready !== q || q.open) return null; const end = performance.now() + 1; do { if (!work(q)) return null; } while (performance.now() < end); return [go]; }; return [go]; }, forget() { leave(ready); free(ready); ready = null; } });
})(window.BT = window.BT || {});

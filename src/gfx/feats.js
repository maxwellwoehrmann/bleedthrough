/* TIC TAC GO — BT.Feats: what a boss leaves behind does its trick, right across the page. Sixteen of them, and no two alike (the folded page of the inkblot is the one they measure themselves by: board.js, folds).

     cavalry in file or abreast (hat) · a storm (thunder) · a brush as long as an arm, and a frame (brush) · one ball for every row (dodgeball) · a mask that changes its mind, and small ones for everybody (mask) · two keys and a paste (CTRL+V)
     a stalk up the page (beanstalk) · an arm that swings (metronome) · apples (Newton) · a flask that tips over (flask) · a cut that lies down as an eight (infinity: src/gfx/go.js asks for `loop`) · a tray with a lid (meat)
     the page is a globe and turns once (Pangaea) · the page goes round the plughole (void) · a raven with a pen (quill) · a padlock and its chains (key)
     and four who are not from a boss, for what is lit: the sun through a glass (magnifier) · bulbs along every line (string lights) · a stick that cracks (glow stick) · a ball from the ceiling (disco ball)
     and one for a red pencil that has been stopped: folded paper that snaps at it, twice (Cootie Catcher)

   The rules say it with { t: 'feat', id, ... } before they say what comes of it (src/rules/trophies.js). The board (PLAY.feat) asks here, draws it on top of everything, and everything the feat brings lands when it says so.
     Feats.begin(e, B, nth) -> a feat, or null     B: what the board lets one see (the head of signs.js). nth: how often in this fight. The first time it takes its time, after that it hurries
        hold   the others may go on         lasts   it is out of sight         due(i)   seconds until it gets to square i         how   the way an X lands: 'drop' from above, 'sprout' out of the paper, 'print' it is there
        out    { dur, fn(P, u) }: how an O leaves        beats   [[seconds, { sfx, o, shake, y, r, serve }]]        film   { kind, ... }: the page itself moves, the board does that        draw(g, s, B)        still   that moment, for whoever wants no movement
     Feats.loop(g, u, box)   the eight, 0..1 of a lap, in a box { x, y, w }           Feats.mask(g, x, y, size)   what an O wears while it counts as yours           Feats.sweep()   let go of every picture

   Things are drawn with the knives of the shelf (BT.Cut), in a square of 100, and kept as a picture. Whatever bends is drawn fresh. Blue is yours, red is theirs, and nothing is yellow but brass: that is GO!. No Math.random, no clock */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, K = BT.Cut; if (!K) return; const { TAU, clamp, lerp, outBack, outCubic, inCubic, noise1, canvas, drop, sample } = Ink, { sin, cos, PI, max, min, abs, hypot, atan2, round, floor } = Math;
  const { body, flat, line, gleam, dot, oval, box, cord } = K, C = K.C, N = C.ink, tools = () => BT.Signs.tools, ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, span = (s, a, b) => clamp((s - a) / (b - a));

  // ================================================================ pictures
  const shelf = new Map(); let held = 0; const sweep = () => { shelf.forEach((c) => drop(c)); shelf.clear(); held = 0; };
  /* a picture of a square of 100, side stage pixels wide. fine: so much thinner is its contour, because it is so much larger. room: so much wider is the paper, for one that is longer than the square */
  function pic(name, side, draw, fine = 1, room = 1) {
    const px = min(1100, Math.ceil(side * BT.Stage.view.dpr)), key = name + '@' + px; let c = shelf.get(key); if (c) return c; if (held > 3e7) sweep(); c = canvas(px, px); held += px * px * 4; const q = c.getContext('2d'), k = px / 108 / room; q.setTransform(k / fine, 0, 0, k / fine, px / 2, px / 2); K.at(q, 0, 0, 0, fine, () => draw(q)); shelf.set(key, c); return c;
  }
  const lay = (g, name, x, y, side, draw, o = {}) => { const sx = (o.sx === undefined ? 1 : o.sx) * (o.k === undefined ? 1 : o.k), sy = (o.sy === undefined ? 1 : o.sy) * (o.k === undefined ? 1 : o.k); if (abs(sx) < 0.01 || abs(sy) < 0.01) return; side *= 1.08 * (o.room || 1); const c = pic(name, side, draw, o.fine, o.room); g.save(); g.translate(x, y); if (o.a) g.rotate(o.a); g.scale(sx, sy); g.drawImage(c, -side / 2, -side / 2, side, side); g.restore(); };
  const thing = (g, id, x, y, side, o) => lay(g, id, x, y, side, (q) => BT.Things[id](q), o);
  const X = (g, x, y, size, a = 0, k = 1) => { if (k <= 0.02) return; g.save(); g.translate(x, y); if (a) g.rotate(a); if (k !== 1) g.scale(k, k); BT.Look.X(g, size, { v: 0 }); g.restore(); };
  const poly = (g, P, col) => { g.fillStyle = col; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  /* a band along points [x, y, width], from share a to share b of them, with a contour */
  function band(g, P, a, b, col, rim) {
    const n = P.length - 1, i0 = a * n, i1 = b * n; if (i1 - i0 < 0.05) return; const at = (f) => { const i = min(n - 1, floor(f)), u = f - i, p = P[i], q = P[i + 1]; return [lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u), atan2(q[1] - p[1], q[0] - p[0])]; }, L = [at(i0)]; for (let i = floor(i0) + 1; i < i1; i++) L.push(at(i)); L.push(at(i1));
    const side = (m, o) => L.map(([x, y, w, t], i) => { const h = w / 2 + m, e = i === L.length - 1 ? m : i ? 0 : -m; return [x + o * 0.45 + cos(t) * e - sin(t) * h, y + o * 0.8 + sin(t) * e + cos(t) * h]; }).concat(L.map(([x, y, w, t], i) => { const h = w / 2 + m, e = i === L.length - 1 ? m : i ? 0 : -m; return [x + o * 0.45 + cos(t) * e + sin(t) * h, y + o * 0.8 + sin(t) * e - cos(t) * h]; }).reverse()); if (rim) poly(g, side(rim, rim * 0.6), N); poly(g, side(0, 0), col);
  }
  const way = (pts, step = 6) => sample(pts.map(([x, y, w]) => ({ x, y, w })), false, step).map((p) => [p[0], p[1], p[2]]);
  const dark = (g, B, k, col = '#948b80') => { if (k <= 0.01) return; g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = k; g.fillStyle = col; g.fillRect(B.left, B.top, B.right - B.left, B.bottom - B.top + 26); g.restore(); };
  const ring = (g, x, y, r, w, col) => { if (w <= 0.2 || r <= 0) return; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
  const wide = (B) => B.right - B.left, high = (B) => B.bottom - B.top, cx = (B) => (B.left + B.right) / 2, cy = (B) => (B.top + B.bottom) / 2, spots = (e, B) => (e.cells || []).map((c) => { const i = B.id(c), p = B.mid(i); return { i, x: p.x, y: p.y, r: c.r, c: c.c }; });
  /* every square has its moment: a list of [square, seconds] */
  const when = (L) => { const M = new Map(L); return (i) => (M.has(i) ? M.get(i) : 0); };

  const FEAT = {};
  // ================================================================ history: they ride in, an X on every horse. Down a row in file, down a column in one long line
  const HORSE = (g) => {
    flat(g, '-27,-7! -44,-16 -58,-6! -47,-5 -52,6! -39,3 -30,7!', N);
    body(g, '-29,0 -24,-11 -8,-14 8,-12 17,-20! 23,-33 32,-39! 35,-47! 40,-39! 52,-26! 50,-18! 41,-19 34,-14 30,0 23,10 6,10 -10,9 -24,11', C.cream, '-40,30! -30,8 -10,4 10,5 26,-4 34,-14 60,-6! 60,30!', () => { dot(g, 39, -31.5, 2.2, 2.6); flat(g, '-9,-20! 9,-20! 12,1! -10,2!', C.red); });
    flat(g, '15,-14! 17,-30 34,-44! 27,-46 13,-40 5,-24 5,-11!', N); line(g, [[50, -22, 2.6], [36, -25, 2.6], [12, -17, 1.4]], N);
  };
  const LEGS = [[[22, 5], [40, 9], [54, 19], [31, 21], [17, 27]], [[17, 7], [33, 18], [45, 31], [25, 23], [9, 27]], [[-22, 4], [-37, 15], [-52, 17], [-13, 20], [2, 27]], [[-17, 6], [-31, 20], [-44, 31], [-6, 19], [9, 31]]];
  function rider(g, x, y, z, t, mounted) {
    const k = z / 100, hop = abs(sin(t * 15)) * 7; g.save(); g.translate(x, y); g.scale(k, k); g.translate(0, -hop); g.rotate(sin(t * 15 + 0.8) * 0.07); g.lineJoin = g.lineCap = 'round';
    for (const back of [true, false]) { LEGS.forEach(([hip, k1, f1, k2, f2], i) => { if ((i % 2 === 0) !== back) return; const u = 0.5 + 0.5 * cos(t * 15 + (i > 1 ? 0.5 : 0) + (i % 2) * 0.7), K1 = [lerp(k2[0], k1[0], u), lerp(k2[1], k1[1], u)], F1 = [lerp(f2[0], f1[0], u), lerp(f2[1], f1[1], u)]; for (const [w, c] of [[10.5, N], [5, back ? C.steel : C.cream]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...hip); g.lineTo(...K1); g.lineTo(...F1); g.stroke(); } dot(g, F1[0], F1[1], 5, 4); }); if (back) lay(g, 'horse', 0, 0, 100, HORSE, { fine: 1.2, room: 1.2 }); }
    if (mounted) { X(g, 0, -34, 62, sin(t * 15) * 0.1); thing(g, 'bicorneHat', 1, -64, 50, { a: sin(t * 15) * 0.12 }); } g.restore();
  }
  FEAT.bicorneHat = (e, B) => {
    const L = spots(e, B), z = B.z, col = e.col !== undefined, size = min(z * 1.5, wide(B) * 0.36), from = B.left - size * 0.7, V = (wide(B) + size) / 0.62, order = L.slice().sort((a, b) => (col ? a.y - b.y : b.x - a.x));
    order.forEach((p, n) => { p.t = 0.07 + (p.x - from) / V + (col ? abs(n - (order.length - 1) / 2) * 0.035 : n * z * 1.3 / V); }); const lead = order.reduce((m, p) => max(m, p.t), 0);
    return { hold: lead + 0.16, lasts: 0.07 + 0.72 + (col ? 0.1 : order.length * z * 1.3 / V), still: max(0.12, lead - 0.03), due: when(order.map((p) => [p.i, p.t + 0.08])), beats: [[0, { sfx: 'atk_history' }], [0.12, { y: 40 }], [0.22, { y: 50 }], [0.32, { y: 60 }], [lead + 0.06, { sfx: 'block', shake: 0.24, y: 120 }]],
      draw(g, s) { const T = tools(); order.slice().sort((a, b) => a.y - b.y || b.x - a.x).forEach((p) => { const x = p.x + V * (s - p.t), y = p.y - z * 0.02, lane = s + p.i * 0.05; if (x < from - size || x > B.right + size) return; T.rush(g, x - size * 0.5, y, 0, size * 0.7, size * 0.9, 1); T.dust(g, x - size * 0.42, y + size * 0.26, size, (lane % 0.2) + 0.03, 0.26); rider(g, x, y, size, lane, s < p.t); if (s >= p.t && s < p.t + 0.1) { const u = (s - p.t) / 0.1; X(g, p.x, p.y - size * 0.34 * (1 - u * u) - z * 0.1 * sin(u * PI), z * lerp(0.9, 1, u)); } }); } };
  };

  // ================================================================ myth: it gets dark, and it comes down where your own hand was
  const CLOUD = (g) => body(g, '-47,15! -54,4 -47,-9 -34,-10 -30,-26 -13,-36 4,-30 11,-22 25,-31 41,-22 43,-9 54,0 49,14 38,25 25,20 12,29 -2,22 -16,30 -29,21 -40,24 -47,15!', C.steel, '-60,44! -54,14 -40,6 -26,14 -9,5 7,15 23,6 37,14 60,2! 60,44!', () => { line(g, [[-28, -16, 1], [-22, -27, 4.4], [-10, -30, 1]], C.cream); line(g, [[18, -20, 1], [26, -25, 3.6], [35, -20, 1]], C.cream); });
  /* k: how far it has got, 0..1. thin: it closes */
  function bolt(g, x0, y0, x1, y1, w, k = 1, thin = 1, flip = 1) {
    const L = hypot(x1 - x0, y1 - y0) * k, a = atan2(y1 - y0, x1 - x0), n = max(2, round(L / (w * 2.4))), P = [], Q = []; if (L < 4 || thin <= 0.02) return; for (let i = 0; i <= n; i++) { const u = i / n, o = (i === 0 || i === n ? 0 : (i % 2 ? 1 : -1) * 0.62) * flip, h = i === n ? 0 : (0.5 - 0.26 * u) * thin; P.push([L * (u + (i % 2 ? 0.16 / n : 0)), (o - h) * w]); Q.unshift([L * (u - (i % 2 ? 0 : 0.16 / n)), (o + h) * w]); }
    g.save(); g.translate(x0, y0); g.rotate(a); g.lineJoin = 'miter'; g.miterLimit = 3; const path = () => { g.beginPath(); P.concat(Q).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }; path(); g.strokeStyle = N; g.lineWidth = w * 0.3; g.stroke(); g.fillStyle = C.blue; g.fill(); g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y + w * 0.16 * thin) : g.moveTo(x, y))); Q.forEach(([x, y]) => g.lineTo(x, y - w * 0.3 * thin)); g.closePath(); g.fillStyle = C.cream; g.fill(); g.restore();
  }
  FEAT.stolenThunder = (e, B) => {
    const L = spots(e, B), z = B.z, o = B.mid(B.id(e.at)), W = wide(B), top = B.top + W * 0.06, x0 = clamp(o.x + W * 0.05, B.left + W * 0.3, B.right - W * 0.3), HIT = 0.24; L.forEach((p) => { p.d = max(abs(p.x - o.x), abs(p.y - o.y)) / z; p.t = HIT + 0.05 + 0.045 * p.d; }); const far = L.reduce((m, p) => max(m, p.t), HIT);
    return { hold: far + 0.14, lasts: far + 0.42, still: HIT + 0.03, how: 'print', due: when(L.map((p) => [p.i, p.t + 0.02])), beats: [[0, { sfx: 'atk_myth' }], [HIT, { shake: 0.6, y: 190 }], [far, { sfx: 'block', y: 60 }]],
      draw(g, s) {
        const T = tools(), out = span(s, far + 0.12, far + 0.36), k = s < 0.14 ? outCubic(s / 0.14) : 1 - inCubic(out), flash = s > HIT && s < HIT + 0.05; dark(g, B, 0.9 * k * (flash ? 0 : 1)); if (flash) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = C.light; g.fillRect(B.left, B.top, W, high(B) + 26); g.restore(); }
        if (s > HIT - 0.05) { const thin = 1 - span(s, HIT + 0.12, HIT + 0.24); T.pow(g, o.x, o.y, z * 1.5, s - HIT, C.blue, 0.24); bolt(g, x0, top, o.x, o.y, W * 0.15, span(s, HIT - 0.05, HIT), thin); }
        L.forEach((p) => { const u = span(s, HIT + 0.02, p.t), thin = 1 - span(s, p.t + 0.04, p.t + 0.16); if (s > HIT + 0.02) bolt(g, o.x, o.y, p.x, p.y, z * 0.34, u, thin, p.x < o.x ? -1 : 1); T.pow(g, p.x, p.y, z * 0.95, s - p.t, C.blue, 0.18); T.bits(g, p.x, p.y, z, s - p.t, C.blue, 0.3, 6, p.i); });
        const y = B.top - W * 0.02 - W * 0.42 * (1 - k); lay(g, 'cloud', x0 + W * 0.3, y - W * 0.05, W * 0.5, CLOUD, { fine: 1.5, room: 1.1 }); lay(g, 'cloud', x0 - W * 0.32, y - W * 0.03, W * 0.46, CLOUD, { fine: 1.5, room: 1.1, sx: -1 }); lay(g, 'cloud', x0 + (flash ? 3 : 0), y + W * 0.02, W * 0.78, CLOUD, { fine: 2, room: 1.1, sy: flash ? 1.1 : 1 });
      } };
  };

  // ================================================================ art: two pulls with a brush as long as your arm. Then it is a painting, and it gets a frame
  function swipe(g, a, b, w, k0, k1, col) {
    if (k1 - k0 < 0.02) return; const n = 14, L = hypot(b.x - a.x, b.y - a.y), an = atan2(b.y - a.y, b.x - a.x), P = [], Q = []; for (let i = 0; i <= n; i++) { const u = lerp(k0, k1, i / n), h = w * (0.44 + 0.1 * noise1(u * 9, 3)) * min(1, 0.55 + u * 4), e = i === n ? w * 0.1 * noise1(k1 * 5, 2) : 0; P.push([u * L + e, -h]); Q.unshift([u * L - e, h * (1 + 0.1 * noise1(u * 7, 8))]); }
    g.save(); g.translate(a.x, a.y); g.rotate(an); poly(g, P.concat(Q), col); g.fillStyle = C.cream; [[-0.22, 0.5], [0.1, 0.62], [0.3, 0.42]].forEach(([o, from]) => { const x0 = L * max(k0, from), x1 = L * k1; if (x1 - x0 < w * 0.2) return; g.beginPath(); g.moveTo(x0, o * w); g.lineTo(x1 + 1, o * w - w * 0.035); g.lineTo(x1 + 1, o * w + w * 0.035); g.fill(); }); g.restore();
  }
  /* the brush from the shelf, but it has been in the blue */
  const loaded = (g) => { const was = C.pink; C.pink = C.blue; try { BT.Things.mastersBrush(g); } finally { C.pink = was; } };
  function framed(g, x, y, z, k) { if (k <= 0.02) return; const h = z * 0.5 * k; g.save(); g.translate(x, y); g.lineJoin = 'miter'; g.strokeStyle = N; g.lineWidth = z * 0.24; g.strokeRect(-h + z * 0.02, -h + z * 0.035, h * 2, h * 2); g.lineWidth = z * 0.15; g.strokeStyle = '#e0a526'; g.strokeRect(-h, -h, h * 2, h * 2); g.lineWidth = z * 0.03; g.strokeStyle = C.cream; g.strokeRect(-h - z * 0.035, -h - z * 0.035, h * 2 + z * 0.07, h * 2 + z * 0.07); for (const a of [-1, 1]) for (const b of [-1, 1]) { g.fillStyle = N; g.fillRect(a * h - z * 0.115, b * h - z * 0.115, z * 0.23, z * 0.25); g.fillStyle = '#e0a526'; g.fillRect(a * h - z * 0.085, b * h - z * 0.085, z * 0.17, z * 0.17); } g.restore(); }
  FEAT.mastersBrush = (e, B) => {
    const p = spots(e, B)[0], z = B.z, r = max(z * 0.78, wide(B) * 0.17), side = min(wide(B) * 0.92, z * 4.6), q = (a, b) => ({ x: p.x + a * r, y: p.y + b * r }), A = [q(-1, -1), q(1, 1)], D = [q(1, -1), q(-1, 1)], tip = (s) => { const go = (a, b, u) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) }); return s < 0.1 ? go(q(3, -1.6), A[0], outCubic(s / 0.1)) : s < 0.21 ? go(A[0], A[1], ease((s - 0.1) / 0.11)) : s < 0.28 ? go(A[1], D[0], ease((s - 0.21) / 0.07)) : s < 0.39 ? go(D[0], D[1], ease((s - 0.28) / 0.11)) : go(D[1], q(3.5, 4.5), inCubic(span(s, 0.4, 0.58))); };
    return { hold: 0.5, lasts: 0.96, still: 0.34, how: 'print', due: when([[p.i, 0.4]]), beats: [[0.1, { sfx: 'atk_art' }], [0.21, { y: 40 }], [0.39, { y: 60, r: 0.05 }], [0.54, { sfx: 'block', shake: 0.2, y: 110 }]],
      draw(g, s) {
        const T = tools(), w = r * 0.72 * (1 - inCubic(span(s, 0.42, 0.54))); if (w > 1) { swipe(g, A[0], A[1], w, 0, ease(span(s, 0.1, 0.21)), C.blue); swipe(g, D[0], D[1], w, 0, ease(span(s, 0.28, 0.39)), C.blue); } T.bits(g, A[1].x, A[1].y, r, s - 0.2, C.blue, 0.3, 6, 0.8, 1.6); T.bits(g, D[1].x, D[1].y, r, s - 0.38, C.blue, 0.3, 6, 2.4, 1.6);
        const k = s < 0.46 ? 0 : s < 0.54 ? lerp(1.9, 1, span(s, 0.46, 0.54)) : s < 0.84 ? 1 + 0.05 * sin(span(s, 0.54, 0.66) * PI) : 1 - inCubic(span(s, 0.84, 0.95)); framed(g, p.x, p.y, z * 0.98, k);
        const t = tip(s), lift = (s < 0.21 && s > 0.1) || (s > 0.28 && s < 0.39) ? 0 : 1; if (s < 0.58) lay(g, 'loaded', t.x + side * (0.345 + 0.02 * lift), t.y + side * (0.4 - 0.03 * lift), side, loaded, { fine: 1.9, a: (t.x - p.x) / r * 0.1 });
      } };
  };

  // ================================================================ gym: one for every row, and it is thrown at them
  FEAT.dodgeball = (e, B) => {
    const L = spots(e, B), z = B.z, size = z * 1.24, x0 = B.left - size, V = wide(B) / 0.2, rows = [...new Set(L.map((p) => p.r))].sort((a, b) => a - b), all = !!e.all; const throws = rows.map((r, n) => { const M = L.filter((p) => p.r === r).sort((a, b) => a.x - b.x), t0 = 0.05 + ((n * 3) % max(1, rows.length + (rows.length % 3 ? 0 : 1))) * 0.055; M.forEach((p) => { p.t = t0 + (p.x - z * 0.3 - x0) / V; }); return { t0, M, y: M[0].y, end: M[M.length - 1] }; });
    const end = throws.reduce((m, q) => max(m, q.end.t), 0); return { hold: end + 0.1, lasts: end + 0.5, still: end, due: when(L.map((p) => [p.i, p.t])), out: { dur: 0.42, fn: (P, u) => { P.x += z * 3.4 * u; P.y += z * (3.4 * u * u - 2.3 * u); P.rot += 9 * u; const s = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3; P.sx *= s; P.sy *= s; } }, beats: [[0, { sfx: 'atk_gym' }]].concat(throws.map((q) => [q.M[0].t, { sfx: 'block', shake: 0.2, y: 50, r: 0.03 }])),
      draw(g, s) { const T = tools(); throws.forEach((q) => { const stop = all ? B.right + size * 1.4 : q.end.x - z * 0.3, x = min(stop, x0 + V * (s - q.t0)), v = s - q.end.t; if (s < q.t0) return; if (all || v < 0) { T.rush(g, x - size * 0.42, q.y, 0, size * 0.9, z * 2.4, 1); if (x < B.right + size) thing(g, 'dodgeball', x, q.y, size, { a: (s - q.t0) * 16, sx: 1.12, sy: 0.9 }); } else { const u = v / 0.45, flatly = 1 - span(v, 0, 0.06); if (u < 1) thing(g, 'dodgeball', q.end.x - z * 0.3 - z * 2.2 * u, q.y + z * (8 * u * u - 3 * u), size, { a: 3 - v * 10, sx: 1 - 0.4 * flatly, sy: 1 + 0.24 * flatly }); } q.M.forEach((p) => { T.pow(g, p.x, p.y, z * 1.15, s - p.t, C.red, 0.2, 0.3 + p.i); T.bits(g, p.x, p.y, z * 1.2, s - p.t, C.red, 0.26, 6, 0, 2.4); }); }); } };
  };

  // ================================================================ drama: she is weeping, she turns round, she is delighted. And everybody gets one
  const FACE = '-37,-35! -19,-41 0,-37.6 19,-41 37,-35! 41,-13 36,12 21,32 0,42 -21,32 -36,12 -41,-13', SHADE = '26,-60! 60,-60! 60,60! -10,60! -6,42 12,30 27,12 33,-14';
  const HAPPY = (g) => body(g, FACE, C.cream, SHADE, () => { for (const d of [-1, 1]) { const m = (s) => (d < 0 ? s : K.flip(s)); flat(g, m('-31,-6! -19,-23 -6,-8! -18,-14.4'), N); line(g, [[d * 31, -20, 1], [d * 20, -31, 4], [d * 7, -25, 1]]); dot(g, d * 25, 3.6, 6.4, 4.6, C.pink); } flat(g, '-27,8! 0,15 27,8! 19,27 0,35 -19,27', N); flat(g, '-20,14! 0,19.6 20,14! 17,19 0,25 -17,19', C.cream); });
  const TRAGIC = (g) => body(g, FACE, C.pink, SHADE, () => { for (const d of [-1, 1]) { const m = (s) => (d < 0 ? s : K.flip(s)); flat(g, m('-32,-5! -21,-19 -6,-22! -8,-8 -20,-2'), N); line(g, [[d * 33, -17, 1], [d * 21, -30, 4], [d * 6, -34, 1]]); } flat(g, '-22,31! -12,12 0,8 12,12 22,31! 11,21.6 0,19 -11,21.6', N); body(g, '-20,1! -14,12 -15,21 -22,24 -28,20 -27,11', C.light, null, null, [2, 4]); });
  const mask = (g, x, y, size, k = 1) => lay(g, 'happy', x, y, size, HAPPY, { k });
  FEAT.twoFaces = (e, B) => {
    const L = spots(e, B), z = B.z, S = min(wide(B) * 0.94, high(B) * 0.94), x0 = cx(B), y0 = cy(B); L.forEach((p, n) => { p.t = 0.6 + 0.12 * n / max(6, L.length); });
    return { hold: 0.74, lasts: 0.9, still: 0.46, due: when(L.map((p) => [p.i, p.t])), masks: 0.6, beats: [[0, { sfx: 'atk_drama' }], [0.12, { sfx: 'block', shake: 0.3, y: 160 }], [0.34, { sfx: 'paper_turn', y: -50 }], [0.6, { sfx: 'pop', y: 60 }]],
      draw(g, s) {
        const T = tools(); if (s < 0.5) { const drop1 = span(s, 0, 0.12), turn = ease(span(s, 0.22, 0.42)), a = turn * PI, c = cos(a), k = lerp(1.7, 1, drop1 * drop1) * (1 + 0.05 * sin(turn * PI)) * (1 + 0.04 * sin(span(s, 0.12, 0.2) * PI) * -1), y = y0 - S * 0.9 * (1 - drop1) - S * 0.04 * sin(turn * PI); g.fillStyle = N; g.save(); g.globalAlpha = 0.28 * drop1; g.beginPath(); g.ellipse(x0 + S * 0.04, y0 + S * 0.05, S * 0.42 * abs(c) + S * 0.02, S * 0.42, 0, 0, TAU); g.fill(); g.restore(); lay(g, c > 0 ? 'tragic' : 'happy', x0, y, S, c > 0 ? TRAGIC : HAPPY, { fine: 2.6, sx: max(0.03, abs(c)) * k, sy: k }); return; }
        const u = span(s, 0.5, 0.6); T.pow(g, x0, y0, S * 0.4, s - 0.5, C.pink, 0.14); L.forEach((p) => { const v = clamp((s - 0.5) / (p.t - 0.5)); if (v < 1) mask(g, lerp(x0, p.x, outCubic(v)), lerp(y0, p.y, outCubic(v)) - sin(v * PI) * z * 0.4, lerp(S * 0.5, z * 0.86, outCubic(v))); else T.pow(g, p.x, p.y, z * 0.9, -1, C.pink); }); if (!L.length && u < 1) mask(g, x0, y0, S * (1 - u));
      } };
  };

  // ================================================================ computers: two keys, and there it is again
  const KEY = (word, col, ink, size) => (g) => { body(g, '-43,-38! 43,-38! 47,38! -47,38!', C.steel, '-60,29! 37,29! 34,-60! 60,-60! 60,60! -60,60!'); body(g, '-37,-34! 34,-34! 37,22! -40,22!', col, null, null, [1.6, 2.4]); K.word(g, word, -2, -5, size, ink); };
  FEAT.ctrlV = (e, B) => {
    const L = spots(e, B), z = B.z, W = wide(B), S = W * 0.34, y0 = B.bottom - S * 0.44, PASTE = 0.5, x = L.map((p) => p.x), y = L.map((p) => p.y), a = { x0: min(...x) - z * 0.5, y0: min(...y) - z * 0.5, x1: max(...x) + z * 0.5, y1: max(...y) + z * 0.5 };
    return { hold: PASTE + 0.1, lasts: 0.86, still: 0.4, due: when(L.map((p) => [p.i, PASTE])), beats: [[0.12, { sfx: 'stamp', y: 60, r: -0.03 }], [0.24, { sfx: 'stamp', o: { pitch: 3 }, y: 60, r: 0.02 }], [0.26, { sfx: 'atk_computers' }], [PASTE, { sfx: 'block', shake: 0.34, y: 150 }]],
      draw(g, s) {
        const T = tools(), out = inCubic(span(s, 0.58, 0.8)), u = ease(span(s, 0.4, PASTE)), show = span(s, 0.24, 0.3), d = z * 0.5 * (1 - u);
        if (show > 0 && s < PASTE + 0.12) { const k = s < PASTE ? 1 : 1 - span(s, PASTE, PASTE + 0.12); g.save(); g.translate(-d, -d * 1.1); if (s < PASTE) { g.save(); g.globalAlpha = 0.22; g.fillStyle = C.blue; g.fillRect(a.x0, a.y0, a.x1 - a.x0, a.y1 - a.y0); g.restore(); L.forEach((p) => { g.save(); g.globalAlpha = 0.85; X(g, p.x, p.y, z * lerp(1.12, 1, u), 0, outBack(show)); g.restore(); }); } g.lineWidth = max(3, z * 0.075) * k; g.setLineDash([z * 0.2, z * 0.14]); g.lineDashOffset = -s * z * 3; g.strokeStyle = C.cream; g.lineCap = 'butt'; if (k > 0.02) { g.lineWidth += 3; g.setLineDash([]); g.strokeRect(a.x0, a.y0, a.x1 - a.x0, a.y1 - a.y0); g.lineWidth -= 3; g.setLineDash([z * 0.2, z * 0.14]); g.strokeStyle = N; g.strokeRect(a.x0, a.y0, a.x1 - a.x0, a.y1 - a.y0); } g.restore(); }
        L.forEach((p) => T.pow(g, p.x, p.y, z * 0.9, s - PASTE, C.blue, 0.14, 0.3 + p.i));
        const key = (name, px, t0, draw, side) => { const come = outBack(span(s, t0 - 0.12, t0 - 0.02)), press = s < t0 ? 0 : s < 0.44 ? 1 : 1 - span(s, 0.44, 0.52); if (s < t0 - 0.12 || out >= 1) return; g.fillStyle = N; g.save(); g.globalAlpha = 0.9; g.fillRect(px - side * 0.46, y0 + side * 0.4 + out * S * 1.4, side * 0.92, side * 0.06); g.restore(); lay(g, name, px, y0 + S * 1.2 * (1 - come) + press * side * 0.07 + out * S * 1.4, side, draw, { fine: 1.5, sy: 1 - 0.12 * press }); };
        key('ctrl', cx(B) - S * 0.54, 0.12, KEY('CTRL', C.cream, N, 27), S); key('v', cx(B) + S * 0.54, 0.24, KEY('V', C.blue, C.cream, 56), S);
      } };
  };

  // ================================================================ biology: it comes up from under the desk, and wherever it goes past something opens
  const LEAF = (g) => body(g, '-40,8! -24,-20 8,-27 42,-9! 26,14 -6,24', C.green, '-60,40! -40,8! -8,6 42,-9! 60,40!', () => line(g, [[-40, 8, 1], [-6, -4, 3], [30, -9, 1]]));
  FEAT.beanstalk = (e, B) => {
    const L = spots(e, B), z = B.z, M = L.slice().sort((a, b) => b.y - a.y || a.x - b.x), first = M[0], pts = [[lerp(cx(B), first.x, 0.35), B.bottom + 40, z * 0.5]]; if (first.y < B.bottom - z * 1.4) pts.push([first.x + (first.x > cx(B) ? -1 : 1) * z * 0.55, (first.y + B.bottom) / 2 + z * 0.2, z * 0.4]);
    M.forEach((p, n) => { const k = 1 - 0.6 * (n + 1) / (M.length + 1); if (n && p.r === M[n - 1].r) pts.push([(p.x + M[n - 1].x) / 2, p.y + z * 0.3 * (n % 2 ? 1 : -1), z * 0.36 * k + 3]); pts.push([p.x, p.y, z * 0.36 * k + 3]); }); const top = M[M.length - 1]; pts.push([top.x + z * 0.32, top.y - z * 0.62, z * 0.14], [top.x + z * 0.02, top.y - z * 0.86, 2]);
    const P = way(pts), n = P.length - 1, GROW = 0.44, shareOf = (p) => { let b = 0, m = 1e9; P.forEach((q, i) => { const d = hypot(q[0] - p.x, q[1] - p.y); if (d < m - 0.5) { m = d; b = i; } }); return b / n; }; M.forEach((p) => { p.f = shareOf(p); p.t = 0.05 + GROW * p.f; }); const leaves = []; for (let i = round(n * 0.12); i < n * 0.96; i += max(5, round(z * 0.8 / 6))) leaves.push({ i, d: leaves.length % 2 ? 1 : -1 });
    return { hold: 0.05 + GROW + 0.12, lasts: 0.95, still: 0.05 + GROW, how: 'sprout', due: when(M.map((p) => [p.i, p.t + 0.02])), beats: [[0, { sfx: 'atk_biology', y: -40 }], [0.05, { shake: 0.16 }]].concat(M.slice(0, 5).map((p) => [p.t, { sfx: 'pop', o: { vol: 0.6 }, y: -34 }])),
      draw(g, s) {
        const T = tools(), k = s < 0.05 + GROW ? outCubic(span(s, 0, 0.05 + GROW)) * 0.4 + 0.6 * span(s, 0.02, 0.05 + GROW) : 1, gone = inCubic(span(s, 0.64, 0.92)), tip = (1 - gone) * k; if (tip <= 0.01) return;
        const leaf = (q) => { const f = q.i / n, u = clamp((tip - f) / 0.1); if (u <= 0) return; const p = P[q.i], b = P[min(n, q.i + 1)], a = atan2(b[1] - p[1], b[0] - p[0]) + q.d * (1.05 - 0.2 * u) + sin(s * 9 + q.i) * 0.06, size = z * (1.2 - 0.5 * f) * outBack(u), o = p[2] * 0.34 + size * 0.4; lay(g, 'leaf', p[0] + cos(a) * o, p[1] + sin(a) * o, z * 1.2, LEAF, { a, k: size / (z * 1.2), sy: q.d }); };
        leaves.forEach((q, i) => { if (i % 2) leaf(q); }); band(g, P, 0, tip, C.green, max(2, z * 0.045)); g.save(); g.globalAlpha = 1; for (let i = 6; i < n * tip - 2; i += 9) { const p = P[i], b = P[i + 2 > n ? n : i + 2], a = atan2(b[1] - p[1], b[0] - p[0]); g.save(); g.translate(p[0], p[1]); g.rotate(a + 0.9); g.fillStyle = N; g.fillRect(-p[2] * 0.42, -1.1, p[2] * 0.6, 2.2); g.restore(); } g.restore(); leaves.forEach((q, i) => { if (!(i % 2)) leaf(q); }); M.forEach((p) => T.bits(g, p.x, p.y, z, s - p.t, C.green, 0.28, 7, p.i));
      } };
  };

  // ================================================================ music: one swing for every beat. What was left is right the next time
  const BOB = (g) => body(g, '-30,-24! 30,-24! 20,26! -20,26!', C.red, '16,-60! 60,-60! 60,60! -8,60! -8,17! 12,17!', () => line(g, [[-22, -15, 4, true], [-17, 12, 3, true]], C.cream));
  FEAT.metronome = (e, B) => {
    const d = e.beat % 2 ? 1 : -1, x0 = cx(B), y0 = B.bottom + high(B) * 0.08, R = high(B) * 0.98, A = min(0.52, atan2(wide(B) * 0.42, R)), END = 0.36, an = (s) => (s < 0.1 ? -A * d : lerp(-A * d, A * d, 0.5 - 0.5 * cos(PI * span(s, 0.1, END)))), W = wide(B);
    return { hold: END + 0.05, lasts: 0.7, still: 0, beats: [[0.1, { r: -0.2 * d }], [END, { sfx: e.beat % 2 ? 'clock_tic' : 'clock_tac' }], [END, { sfx: 'block', o: { vol: 0.8 }, shake: 0.3, r: 0.5 * d, y: 60 }]],
      draw(g, s) {
        const up = s < 0.1 ? outBack(s / 0.1) : 1 - inCubic(span(s, 0.48, 0.66)), a = an(s) + (s > END ? sin((s - END) * 60) * 0.03 * Math.exp(-(s - END) * 14) : 0), y = y0 + R * 1.1 * (1 - up), hit = s - END;
        if (hit > 0 && hit < 0.3) { const u = hit / 0.3, q = { x: x0 + sin(A * d) * R * 0.72, y: y0 - cos(A * d) * R * 0.72 }; for (let i = 0; i < 2; i++) { const v = clamp(u * 1.3 - i * 0.2); if (v > 0 && v < 1) { ring(g, q.x, q.y, W * (0.12 + 0.6 * outCubic(v)), W * 0.05 * (1 - v) + 3 * (1 - v), N); ring(g, q.x, q.y, W * (0.12 + 0.6 * outCubic(v)), W * 0.05 * (1 - v), C.blue); } } }
        const arm = (q, ghost) => { g.save(); g.translate(x0, y); g.rotate(q); if (ghost) { g.globalAlpha = ghost; g.fillStyle = N; g.fillRect(-W * 0.012, -R, W * 0.024, R); g.fillRect(-W * 0.07, -R * 0.78, W * 0.14, W * 0.12); g.restore(); return; } g.fillStyle = N; g.fillRect(-W * 0.019, -R * 1.01, W * 0.044, R * 1.02); g.fillStyle = C.steel; g.fillRect(-W * 0.011, -R, W * 0.022, R); lay(g, 'bob', 0, -R * 0.72, W * 0.3, BOB, { fine: 1.4 }); g.restore(); };
        if (s > 0.12 && s < END + 0.04) for (let i = 3; i > 0; i--) arm(an(s - 0.022 * i), 0.2 - 0.045 * i); arm(a); g.fillStyle = N; g.beginPath(); g.arc(x0, y, W * 0.05, 0, TAU); g.fill(); if (hit > 0 && hit < 0.26) B.tag(g, e.beat % 2 ? 'TICK' : 'TOCK', x0 + sin(A * d) * R * 0.42 - d * W * 0.2, B.top + high(B) * 0.36, W * 0.13, C.cream, N, hit < 0.05 ? lerp(1.5, 1, hit / 0.05) : 1 - inCubic(span(hit, 0.18, 0.26)));
      } };
  };

  // ================================================================ physics: somebody has shaken the tree
  const APPLE = (g) => { line(g, [[1, -24, 7], [4, -36, 6], [12, -45, 5]], N); body(g, '14,-34 26,-46 44,-44! 36,-30 20,-27', C.green, '14,-20! 20,-30 34,-38 50,-46! 60,-10!', null, [2, 4]); body(g, '0,-25! 14,-33 32,-28 39,-8 33,16 19,34 6,36 0,32! -7,36 -20,34 -34,16 -40,-8 -32,-28 -14,-33', C.red, '60,-60! 32,-30 26,-4 17,16 0,24 -18,22 -34,10! -40,60! 60,60!', () => gleam(g, [[-28, 4, 1], [-28, -12, 8], [-17, -23, 1]])); };
  FEAT.newtonsApple = (e, B) => {
    const L = spots(e, B), z = B.z, size = z * 1.46, FALL = 0.17, y0 = B.top - size; L.forEach((p, n) => { p.t0 = 0.04 + 0.075 * n; p.t = p.t0 + FALL; }); const end = L.reduce((m, p) => max(m, p.t), 0), apple = (g, x, y, o) => lay(g, 'apple', x, y, size, APPLE, o);
    return { hold: end + 0.12, lasts: end + 0.44, how: 'print', still: L.length ? L[0].t : 0, due: when(L.map((p) => [p.i, p.t + 0.02])), beats: [[0, { sfx: 'atk_physics' }]].concat(L.map((p) => [p.t, { sfx: 'block', o: { vol: 0.7 }, shake: 0.22, y: 110, r: (p.x - cx(B)) * 0.0012 }])),
      draw(g, s) {
        const T = tools(); for (let i = 0; i < 11; i++) { const u = (s - 0.03 * (i % 4)) / (end + 0.4); if (u <= 0 || u >= 1) continue; const x = lerp(B.left, B.right, ((i * 7) % 11 + 0.5) / 11) + sin(u * 9 + i) * z * 0.34, y = lerp(B.top - z, B.bottom, u * (0.8 + 0.05 * (i % 5))); lay(g, 'leaf', x, y, z * 0.46, LEAF, { a: sin(u * 11 + i) * 1.1 + i, sy: cos(u * 14 + i), k: 1 - inCubic(u) }); }
        L.forEach((p) => { const v = s - p.t; if (s < p.t0 || v > 0.34) return; if (v < 0) { const u = (s - p.t0) / FALL, y = lerp(y0, p.y - z * 0.12, u * u); T.rush(g, p.x, y - size * 0.3, PI / 2, size * 0.8, z * 2.6 * u, 1); apple(g, p.x, y, { sx: 0.94, sy: 1.08 }); return; } T.pow(g, p.x, p.y, z * 1.25, v, C.red, 0.22, 0.2 + p.i); T.bits(g, p.x, p.y, z * 1.2, v, C.red, 0.3, 8, p.i); const u = v / 0.34, q = span(v, 0, 0.07), d = p.x < cx(B) ? -1 : 1; apple(g, p.x + d * z * 1.3 * u, p.y - z * 0.12 - z * (3.4 * u - 4.2 * u * u) * (u > 0.12 ? 1 : 0.5), { a: d * 5 * u, sx: lerp(1.4, 1, q), sy: lerp(0.55, 1, q), k: 1 - inCubic(span(u, 0.55, 1)) }); });
      } };
  };

  // ================================================================ chemistry: it tips over, and what it runs over is not what it was
  /* what is in it stays level, however it is held. full: how high */
  const INSIDE = [[-5.6, -44], [5.6, -44], [5.6, -12], [33, 30], [28, 40.4], [-28, 40.4], [-33, 30], [-5.6, -12]];
  function level(g, tilt, full, col) { const nx = sin(tilt), ny = cos(tilt), at = (p) => p[0] * nx + p[1] * ny - full, P = []; INSIDE.forEach((p, i) => { const q = INSIDE[(i + 1) % INSIDE.length], a = at(p), b = at(q); if (a >= 0) P.push(p); if ((a < 0) !== (b < 0)) { const u = a / (a - b); P.push([lerp(p[0], q[0], u), lerp(p[1], q[1], u)]); } }); if (P.length > 2) poly(g, P, col); }
  const GLASS = (g) => { body(g, '-9,-44! 9,-44! 9,-14! 37,30 31,44! -31,44! -37,30 -9,-14!', C.cream, '60,-60! 4,-46! 4,-12! 26,24 20,37! -30,37! -40,60! 60,60!'); body(g, '-14,-49! 14,-49! 14,-41! -14,-41!', C.light, '3,-60! 60,-60! 60,60! 3,60!', null, [2, 3]); };
  FEAT.flask = (e, B) => {
    const all = spots(e, B), d = all.reduce((m, p) => m + p.x, 0) > cx(B) * all.length ? -1 : 1, L = all.sort((a, b) => d * (b.x - a.x) || a.y - b.y), z = B.z, W = wide(B), S = W * 0.6, n = max(1, L.length), step = min(0.07, 0.3 / n), T0 = 0.2; L.forEach((p, i) => { p.t = T0 + 0.06 + step * i; }); const end = L.reduce((m, p) => max(m, p.t), T0) + 0.08, low = BT.Stage.view.side ? clamp(L.reduce((m, p) => min(m, p.y), 1e9) - B.top - z * 0.6, 0, S * 0.48) : 0;      // across, the bar with the name lies right above the page and would hide half the flask: it hangs as much lower as there is room above the first square
    return { hold: end + 0.2, lasts: end + 0.5, still: end, how: 'print', due: when(L.map((p) => [p.i, p.t + 0.17])), beats: [[0.04, { sfx: 'atk_chemistry' }], [T0, { sfx: 'bubble' }]].concat(L.slice(0, 6).map((p) => [p.t + 0.16, { sfx: 'pop', o: { vol: 0.6 }, y: 40 }])),
      draw(g, s) {
        const T = tools(), pour = ease(span(s, 0.05, T0)), out = inCubic(span(s, end + 0.06, end + 0.32)), tilt = d * lerp(0.2, -2.02, pour * (1 - out)), at = (() => { const f = clamp((s - T0 - 0.06) / step, 0, n - 1), i = min(n - 1, floor(f)), a = L[i] || { x: cx(B), y: cy(B) }, b = L[min(n - 1, i + 1)] || a; return { x: lerp(a.x, b.x, f - i), y: lerp(a.y, b.y, f - i) }; })(), hx = clamp(at.x + d * W * 0.26, B.left + W * 0.26, B.right - W * 0.26), hy = B.top + W * 0.01 + low - (S * 1.1 + low) * (1 - outCubic(span(s, 0, 0.1))) - (S * 1.2 + low) * out, lip = { x: hx + sin(tilt) * S * 0.45, y: hy - cos(tilt) * S * 0.45 };
        /* a puddle, its bubbles, and then it goes off */
        L.forEach((p) => { const v = s - p.t; if (v < 0) return; const k = v < 0.09 ? outBack(v / 0.09) : 1 - inCubic(span(v, 0.17, 0.26)); if (k > 0.02) { for (const [o, r, c] of [[z * 0.045, z * 0.045, N], [0, 0, C.violet]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + p.i, d = z * (0.31 + 0.06 * noise1(i * 1.7, p.i)) * k, R = z * (0.17 + 0.05 * noise1(i * 2.9, p.i + 2)) * k + r; g.moveTo(p.x + cos(a) * d + o * 0.5 + R, p.y + sin(a) * d + o); g.arc(p.x + cos(a) * d + o * 0.5, p.y + sin(a) * d + o, R, 0, TAU); } g.moveTo(p.x + z * 0.36 * k + r, p.y + o); g.arc(p.x + o * 0.5, p.y + o, z * 0.36 * k + r, 0, TAU); g.fill(); } for (const [a, b, r] of [[-0.18, -0.12, 0.12], [0.18, 0.04, 0.09], [-0.04, 0.2, 0.07], [0.1, -0.24, 0.06]]) { const f = r * z * k * (1 + 0.4 * sin(s * 30 + a * 9 + p.i)); ring(g, p.x + a * z, p.y + b * z, f, max(1.4, z * 0.032), N); dot(g, p.x + a * z - f * 0.3, p.y + b * z - f * 0.3, f * 0.3, f * 0.3, C.cream); } } T.pow(g, p.x, p.y, z * 1.02, v - 0.17, C.blue, 0.18, p.i); T.bits(g, p.x, p.y, z * 1.1, v - 0.17, C.violet, 0.3, 7, p.i); });
        if (s > T0 - 0.02 && s < end) { const k = span(s, T0 - 0.02, T0 + 0.06), end1 = 1 - span(s, end - 0.05, end), mx = lerp(lip.x, at.x, 0.78), my = lerp(lip.y, at.y, 0.2), P = way([[lip.x, lip.y, z * 0.16], [mx, my + z * 0.1, z * 0.2], [at.x + z * 0.03, lerp(lip.y, at.y, 0.6), z * 0.24], [at.x, at.y, z * 0.32]], 8); band(g, P, 1 - end1, k, C.violet, max(2, z * 0.04)); }
        if (out < 1) { lay(g, 'glass', hx, hy, S, GLASS, { fine: 1.7, a: tilt, sx: d }); g.save(); g.translate(hx, hy); g.rotate(tilt); g.scale(d * S / 100, S / 100); const full = lerp(2, 5, pour) + 24 * span(s, T0, end); level(g, d * tilt, full, C.violet); level(g, d * tilt, full + 9, N); for (const [x, y, r] of [[-15, 8, 3.4], [-20, 21, 2.6], [-10, 24, 2]]) dot(g, x + sin(s * 30 + y) * 1.5, y, r, r, C.cream); line(g, [[25, 28, 1], [16, 8, 5], [7, -9, 1]], C.light); g.restore(); }
      } };
  };

  // ================================================================ math: src/gfx/go.js asks for it, because that is where the blow is. u: how far round, 1 is a whole lap
  const EIGHT = (u) => { const a = u * TAU, d = 1 + sin(a) * sin(a); return [cos(a) / d, sin(a) * cos(a) / d]; };
  function loop(g, u, b, thin = 1) {
    if (u <= 0 || thin <= 0.02) return; const n = 120, from = max(0, u - 0.94), P = []; for (let i = 0; i <= n; i++) { const v = lerp(from, u, i / n), [x, y] = EIGHT(v + 0.12); P.push([b.x + x * b.w / 2, b.y + y * b.w * 0.52, b.w * 0.105 * thin * Math.pow(sin(PI * clamp(0.04 + 0.9 * i / n)), 0.5)]); } band(g, P, 0, 1, C.blue, b.w * 0.013); band(g, P.map(([x, y, w]) => [x - b.w * 0.006, y - b.w * 0.01, w * 0.24]), 0.12, 0.97, C.cream, 0);
    const [hx, hy] = EIGHT(u + 0.12); dot(g, b.x + hx * b.w / 2, b.y + hy * b.w * 0.52, b.w * 0.03 * thin, b.w * 0.03 * thin, C.cream);
  }

  // ================================================================ lunch: do not ask. It is served
  const TRAY = (g) => { body(g, '-49,-9! 49,-9! 40,12! -40,12!', C.teal, '-60,3! 30,3! 40,-20! 60,-20! 60,40! -60,40!'); flat(g, oval(0, -8.4, 42, 5.4), N); flat(g, oval(-1, -9.4, 39, 4), C.cream); };
  const DOME = (g) => { body(g, oval(0, -33, 6.4, 5.6), '#e0a526'); body(g, '-42,31! -41,4 -26,-20 0,-28 26,-20 41,4 42,31!', C.steel, '20,-60! 60,-60! 60,60! 20,60! 28,20 24,-4 12,-22', () => line(g, [[-60, 22, 3, true], [60, 22, 3, true]])); gleam(g, [[-32, 12, 1], [-27, -6, 6], [-13, -18, 1]]); };
  FEAT.mysteryMeat = (e, B) => {
    const ids = e.served || [], W = wide(B), S = min(W * 0.78, high(B) * 0.86), x0 = cx(B), y0 = B.top + high(B) * 0.52, OPEN = 0.62, FLY = 1.12;
    return { hold: FLY + 0.16, lasts: FLY + 0.34, still: OPEN + 0.3, beats: [[0, { sfx: 'paper_slide' }], [0.2, { sfx: 'block', y: 60 }], [0.3, { sfx: 'atk_lunch', r: 0.06 }], [0.42, { r: -0.08, y: -40 }], [OPEN, { sfx: 'whoosh', shake: 0.24, y: -120 }], [FLY + 0.16, { sfx: 'pop', serve: true }]],
      draw(g, s) {
        const T = tools(), come = outBack(span(s, 0, 0.2)), out = inCubic(span(s, FLY, FLY + 0.24)), x = x0 + (W * 1.2) * (1 - come) - W * 1.3 * out, shut = s > 0.24 && s < OPEN, j = shut ? sin(s * 70) * 0.045 * (sin(s * 21) > -0.2 ? 1 : 0.2) : 0, up = outCubic(span(s, OPEN, OPEN + 0.12)), away = inCubic(span(s, OPEN + 0.1, OPEN + 0.34));
        dark(g, B, 0.75 * span(s, 0, 0.16) * (1 - out)); if (s > OPEN && s < FLY + 0.02) { const k = outBack(span(s, OPEN, OPEN + 0.16)); g.save(); g.translate(x, y0 - S * 0.2); g.rotate(s * 0.5); g.fillStyle = C.cream; g.beginPath(); for (let i = 0; i < 24; i++) { const r = S * (i % 2 ? 0.3 : 0.56) * k, a = i / 24 * TAU; g.lineTo(cos(a) * r, sin(a) * r); } g.closePath(); g.fill(); g.restore(); }
        lay(g, 'tray', x, y0 + S * 0.16, S, TRAY, { fine: 1.8 });
        ids.forEach((id, i) => { if (s < OPEN) return; const o = (i - (ids.length - 1) / 2) * S * 0.46, u = ease(span(s, FLY, FLY + 0.18)), spot = BT.Hud && BT.Hud.spot && BT.Hud.spot(id), k = outBack(span(s, OPEN + 0.02, OPEN + 0.16)), side = S * (ids.length > 1 ? 0.42 : 0.52), px = lerp(x0 + o, spot ? spot.x : x0 + o, u), py = lerp(y0 - S * 0.15 - S * 0.03 * sin(s * 7), spot ? spot.y : B.bottom + side, u) - sin(u * PI) * S * 0.2; if (u < 1 && BT.Icons) { const q = side * k * lerp(1, spot ? spot.w / side : 0.3, u); g.save(); g.translate(px, py); BT.Icons.draw(g, id, 0, 0, q); g.restore(); } if (u <= 0 && s > OPEN + 0.12) { const name = (BT.Rules.TRINKETS[id] || {}).name || ''; B.tag(g, name, x0 + (ids.length > 1 ? (i ? 1 : -1) * S * 0.08 : 0), y0 + S * (0.37 + 0.125 * i), S * 0.072, C.cream, N, outBack(span(s, OPEN + 0.12, OPEN + 0.22))); } });
        if (away < 1) lay(g, 'dome', x + j * S * 0.3 + S * 0.7 * away, y0 - S * 0.14 - S * 0.4 * up - S * 1.2 * away, S * 0.94, DOME, { fine: 1.8, a: j + 0.5 * up + away }); if (shut && s > 0.34 && s < 0.56) { const u = sin(span(s, 0.34, 0.56) * PI), P = way([[x + S * 0.2, y0 + S * 0.1, S * 0.12], [x + S * (0.2 + 0.22 * u), y0 + S * 0.09, S * 0.1], [x + S * (0.2 + 0.32 * u), y0 + S * (0.09 - 0.15 * u), S * 0.07], [x + S * (0.2 + 0.24 * u), y0 + S * (0.08 - 0.22 * u), S * 0.03]]); band(g, P, 0, 1, C.pink, S * 0.012); }
        for (let i = 0; i < 3; i++) { const u = span(s, OPEN + 0.04 * i, OPEN + 0.44 + 0.04 * i); if (u > 0 && u < 1) { const sx = x0 + (i - 1) * S * 0.26, P = way([[sx, y0 - S * 0.3 * u, 1], [sx + S * 0.05, y0 - S * (0.1 + 0.4 * u), S * 0.035 * (1 - u)], [sx - S * 0.04, y0 - S * (0.2 + 0.5 * u), S * 0.04 * (1 - u)], [sx + S * 0.02, y0 - S * (0.3 + 0.6 * u), 1]]); band(g, P, 0, 1, C.cream, 2.2); } } T.pow(g, x, y0 - S * 0.1, S * 0.5, s - OPEN, C.teal, 0.14);
      } };
  };

  // ================================================================ geography and astronomy: the page itself. The board turns it (globe, swirl), here is what stands round it
  FEAT.pangaea = (e, B) => ({ hold: 0.74, lasts: 0.76, still: -1, film: { kind: 'globe', dur: 0.74, side: e.way !== 'v' }, beats: [[0, { sfx: 'atk_geography' }], [0.2, { sfx: 'paper_turn' }], [0.74, { sfx: 'block', shake: 0.2, y: 110 }]], draw() { } });
  /* the brass it hangs in. R: how large the globe is, k: how much of a globe it is by now */
  const stand = (g, x, y, R, k) => { if (k <= 0.02) return; g.save(); g.translate(x, y); g.lineCap = 'round'; for (const [w, c, o] of [[0.15, N, 0.02], [0.085, '#e0a526', 0]]) { g.strokeStyle = c; g.lineWidth = R * w; g.beginPath(); g.arc(R * o, R * o * 1.6, R * 1.13, -PI * 0.5 + 0.35, -PI * 0.5 + 0.35 + PI * 0.98 * k); g.stroke(); } g.restore(); };
  FEAT.pocketVoid = (e, B) => {
    const p = B.mid(B.id(e.at)), z = B.z, dig = e.how === 'dig', LEN = dig ? 0.66 : 0.5, eat = e.cells || []; const L = spots(e, B);
    return { hold: LEN, lasts: LEN + 0.02, still: 0.1, film: { kind: 'swirl', dur: LEN, x: p.x, y: p.y, a: dig ? 2.4 : 1.7 }, due: when([[B.id(e.at), LEN * 0.62]].concat(L.map((q) => [q.i, 0.02]))), out: { dur: LEN * 0.6, fn: (P, u) => { const dx = p.x - P.x, dy = p.y - P.y, k = u * u, a = 3.4 * k, r = 1 - k; P.x = p.x - (dx * cos(a) - dy * sin(a)) * r; P.y = p.y - (dx * sin(a) + dy * cos(a)) * r; P.rot += 7 * k; P.sx *= max(0.05, 1 - 0.85 * k); P.sy *= max(0.05, 1 - 0.85 * k); } }, beats: [[0, { sfx: 'atk_astronomy' }], [LEN * 0.62, { sfx: 'block', shake: dig ? 0.4 : 0.2, y: 120 }]],
      draw(g, s) {
        const u = s / LEN, R = z * (dig ? 1.7 : 1.05) * sin(PI * clamp(u * 1.02)) + (dig ? 0 : z * 0.36 * (1 - u)); if (R > 1) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - s * 13; g.fillStyle = N; g.beginPath(); g.moveTo(p.x + cos(a) * R * 0.8, p.y + sin(a) * R * 0.8); g.quadraticCurveTo(p.x + cos(a + 0.4) * R * 1.5, p.y + sin(a + 0.4) * R * 1.5, p.x + cos(a + 1.05) * R * 1.75, p.y + sin(a + 1.05) * R * 1.75); g.quadraticCurveTo(p.x + cos(a + 0.8) * R * 1.2, p.y + sin(a + 0.8) * R * 1.2, p.x + cos(a + 0.9) * R * 0.8, p.y + sin(a + 0.9) * R * 0.8); g.fill(); } dot(g, p.x, p.y, R, R); for (let i = 0; i < 9; i++) { const a = i * 2.4 + s * 5, r = R * (0.2 + 0.68 * ((i * 0.37 + 1 - u) % 1)); dot(g, p.x + cos(a) * r, p.y + sin(a) * r, max(1, z * 0.024 * (1 + (i % 3) * 0.5)), max(1, z * 0.024 * (1 + (i % 3) * 0.5)), i % 4 ? C.cream : C.light); } }
        const T = u < 0.85 ? 14 : 0; for (let i = 0; i < T; i++) { const v = (u * 1.7 + i * 0.29) % 1, a = i * 1.7 + v * 2.2, r = lerp(wide(B) * 0.62, z * 0.5, v * v), l = z * 0.34 * v; g.save(); g.translate(p.x + cos(a) * r, p.y + sin(a) * r); g.rotate(a + PI + 0.5); g.fillStyle = i % 3 ? N : C.blue; g.beginPath(); g.moveTo(-l, 0); g.lineTo(0, -z * 0.035); g.lineTo(l * 0.6, 0); g.lineTo(0, z * 0.035); g.fill(); g.restore(); } void eat;
      } };
  };

  // ================================================================ literature: it does not sit down. It signs, and is gone
  function raven(g, x, y, S, flap, a, d) {
    const k = S / 100; g.save(); g.translate(x, y); g.rotate(a); g.scale(d * k, k); const wing = (far) => { const f = flap * (far ? 0.9 : 1), Y = (v) => v * f; poly(g, [[far ? 12 : 6, -4], [far ? 2 : -8, Y(-30)], [far ? -6 : -22, Y(-58)], [far ? -16 : -36, Y(-66)], [far ? -13 : -31, Y(-52)], [far ? -24 : -46, Y(-52)], [far ? -20 : -40, Y(-39)], [far ? -32 : -53, Y(-35)], [far ? -24 : -41, Y(-24)], [far ? -34 : -52, Y(-17)], [far ? -20 : -30, 4]], far ? C.carbon : N); if (!far) for (const [p, q, r] of [[-6, -14, -24], [-14, -26, -40], [-20, -36, -52]]) { g.strokeStyle = C.steel; g.lineWidth = 2.2; g.beginPath(); g.moveTo(p + 6, -4 + Y(-6)); g.lineTo(q, Y(r)); g.stroke(); } };
    wing(true); poly(g, [[-26, 0], [-58, 4], [-46, 9], [-60, 15], [-42, 15], [-22, 10]], N); g.fillStyle = N; g.beginPath(); g.moveTo(-30, 2); g.bezierCurveTo(-14, -12, 14, -14, 26, -14); g.bezierCurveTo(32, -24, 48, -22, 50, -12); g.bezierCurveTo(46, 0, 30, 14, 4, 16); g.bezierCurveTo(-12, 17, -26, 12, -30, 2); g.fill(); poly(g, [[46, -18], [68, -9], [48, -6]], C.steel); poly(g, [[48, -10], [66, -8.4], [47, -4]], N); dot(g, 41, -14.6, 3, 3, C.cream); dot(g, 41.8, -14.4, 1.5); wing(false); g.restore();
  }
  const QUILL = (g) => { body(g, '-24,3 -10,-9 14,-16 47,-15! 38,-3 41,0! 22,9 18,8! 0,12 -16,9', C.blue, '-24,4! 0,3 30,-4 60,-12! 60,30! -30,30!', null, [2.6, 4.4]); line(g, [[-46, 9, 3], [-24, 4, 4.4], [10, 0, 3], [36, -9, 1]], C.cream); flat(g, '-50,11! -36,3! -33,10!', N); };
  FEAT.ravenQuill = (e, B) => {
    const p = B.mid(B.id(e.at)), z = B.z, S = min(wide(B) * 0.62, z * 3.6), d = p.x > cx(B) ? -1 : 1, LEN = 0.6, W = wide(B), over = max(p.y - z * 0.62 - S * 0.2, BT.Stage.view.side ? B.top + S * 0.24 : -1e9);      // across there is only the bar above the page: over the first row it would fly behind that
    return { hold: 0, lasts: LEN, still: 0.26, beats: [[0, { sfx: 'atk_literature', o: { vol: 0.7 } }], [0.26, { y: 60 }]],
      draw(g, s) { const T = tools(), u = s / LEN, x = p.x + d * (u - 0.43) * W * 2.1 - d * S * 0.36, y = over - Math.pow(abs(u - 0.43) * 2, 1.5) * high(B) * 0.7, a = d * lerp(0.5, -0.6, u), flap = 0.35 + 0.65 * cos(s * 24); for (let i = 0; i < 7; i++) { const v = span(s, 0.14 + 0.03 * i, 0.5 + 0.03 * i); if (v <= 0 || v >= 1) continue; const fx = p.x + d * (i - 3) * z * 0.46 + sin(v * 8 + i) * z * 0.2, fy = p.y - z * 1.1 + z * 1.7 * v + (i % 3) * z * 0.2; g.save(); g.translate(fx, fy); g.rotate(sin(v * 7 + i) + i); g.scale(1 - v * v, 1 - v * v); g.fillStyle = i % 3 ? N : C.carbon; g.beginPath(); g.moveTo(-z * 0.2, 0); g.quadraticCurveTo(0, -z * 0.14, z * 0.24, 0); g.quadraticCurveTo(0, z * 0.08, -z * 0.2, 0); g.fill(); g.restore(); } T.bits(g, p.x, p.y, z * 1.25, s - 0.24, C.blue, 0.3, 9); for (const o of [0, 9]) for (const [w, c] of [[4.4, N], [1.8, C.steel]]) { const c1 = cos(a), s1 = sin(a), at = (px, py) => [x + (d * px * c1 - py * s1) * S / 100, y + (d * px * s1 + py * c1) * S / 100]; g.strokeStyle = c; g.lineWidth = w * S / 100; g.lineCap = 'round'; g.beginPath(); g.moveTo(...at(4 + o, 10)); g.lineTo(...at(o, 21)); g.lineTo(...at(6 + o, 25)); g.stroke(); } lay(g, 'quill', x + d * S * 0.06 - sin(a) * S * 0.25, y + cos(a) * S * 0.25, S * 0.86, QUILL, { a: a + d * 0.1, sx: -d, fine: 1.4 }); raven(g, x, y, S, flap, a, d); } };
  };

  // ================================================================ principal: it was locked. All of it
  const LOCK = (g) => body(g, '-34,-17! 34,-17! 37,14 30,37! -30,37! -37,14', '#e0a526', '14,-60! 60,-60! 60,60! -40,60! -34,31! 16,30 26,14 24,-17!', () => { dot(g, -2, 4, 8, 8); flat(g, '-6,7! 2,7! 6,26! -10,26!', N); for (const x of [-27, 23]) dot(g, x, -10, 2.4); });
  function chain(g, a, b, z, k, fall) {
    const L = hypot(b.x - a.x, b.y - a.y), n = max(6, round(L / (z * 0.42))), an = atan2(b.y - a.y, b.x - a.x); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, e = i % 2; if (abs(u - 0.5) > k * 0.52 + 0.01) continue; const d = u < 0.5 ? -1 : 1, v = clamp(fall * 1.25 - abs(u - 0.5) * 0.5), x = lerp(a.x, b.x, u) + d * cos(an) * z * 2.4 * v, y = lerp(a.y, b.y, u) + d * sin(an) * z * 2.4 * v + z * 6 * v * v; if (v >= 1) continue; g.save(); g.translate(x, y); g.rotate(an + d * v * 5); g.scale(1 - v * 0.4, 1 - v * 0.4); g.lineWidth = z * 0.13; g.strokeStyle = N; const rx = z * 0.23, ry = e ? z * 0.035 : z * 0.13; g.beginPath(); g.ellipse(z * 0.014, z * 0.028, rx, ry, 0, 0, TAU); g.stroke(); g.lineWidth = z * 0.075; g.strokeStyle = C.steel; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke(); g.restore(); }
  }
  const BIT = (g) => { const S = '-6,-3! 34,-4! 34,-14! 41,-14! 41,-4! 46,-4! 46,4! -6,4!'; body(g, S, '#e0a526', '-60,1! 60,0.4! 60,40! -60,40!', null, [2, 4]); body(g, '-4,0 -8,14 -22,21 -38,17 -46,4 -46,-4 -38,-17 -22,-21 -8,-14', C.cream, '-60,60! -50,12 -34,14 -18,12 -4,4! 60,60!', () => { dot(g, -34, -6, 6, 5); dot(g, -34, 7, 5.4, 5); flat(g, '-23,-3! -17,0! -23,3!', N); }); };
  FEAT.skeletonKey = (e, B) => {
    const ids = e.ids || [], me = e.id || 'skeletonKey', x0 = cx(B), y0 = cy(B), W = wide(B), H = high(B), z = W * 0.16, S = min(W * 0.4, H * 0.5), IN = 0.34, TURN = 0.48, FLY = 0.66;
    return { hold: 0.9, lasts: 1.14, still: 0.3, beats: [[0.02, { sfx: 'atk_principal', o: { vol: 0.6 } }], [0.12, { sfx: 'block', y: 60 }], [IN, { sfx: 'tap', y: 30, r: 0.03 }], [TURN, { sfx: 'atk_gym', o: { vol: 0.4 }, shake: 0.4, r: 0.08, y: 150 }], [FLY + 0.2, { sfx: 'pop' }]],
      draw(g, s) {
        const T = tools(), on = outCubic(span(s, 0, 0.12)), open = s - TURN, fall = span(s, TURN + 0.02, TURN + 0.42), lx = x0, ly = y0 + S * 0.05; dark(g, B, 0.6 * on * (1 - span(s, TURN, TURN + 0.1)));
        chain(g, { x: B.left - 6, y: B.top - 6 }, { x: B.right + 6, y: B.bottom + 10 }, z, on, fall); chain(g, { x: B.right + 6, y: B.top - 6 }, { x: B.left - 6, y: B.bottom + 10 }, z, on, fall);
        const drop1 = open > 0.08 ? Math.pow(span(open, 0.08, 0.4), 2) : 0, k = outBack(span(s, 0.04, 0.16)), lift = open > 0 ? outBack(span(open, 0, 0.08)) : 0; if (drop1 < 1 && k > 0.02) { g.save(); g.translate(lx, ly + H * 0.8 * drop1); g.rotate(drop1 * 0.9); g.scale(k, k); const r = S * 0.2; g.save(); g.translate(r * lift * 0.2, -S * 0.17 - S * 0.12 * lift); g.rotate(lift * 0.32); for (const [w, c, o] of [[0.15, N, 0.012], [0.085, C.steel, 0]]) { g.strokeStyle = c; g.lineWidth = S * w; g.beginPath(); g.moveTo(-r + S * o, S * 0.12); g.lineTo(-r + S * o, S * o); g.arc(S * o, S * o, r, PI, TAU); g.lineTo(r + S * o, lift > 0.1 ? S * 0.02 : S * 0.12); g.stroke(); } g.restore(); lay(g, 'lock', 0, 0, S, LOCK, { fine: 1.6 }); g.restore(); }
        T.pow(g, lx, ly, S * 0.9, open, C.blue, 0.2); T.bits(g, lx, ly, S * 0.9, open, '#e0a526', 0.36, 10);
        /* in, round, and one for everybody who has something to open */
        if (s > 0.14 && s < TURN + 0.12) { const u = ease(span(s, 0.14, IN)), t = ease(span(s, IN + 0.02, TURN)), side = S * 1.3; g.save(); g.translate(lx + side * 0.36 + W * 0.9 * (1 - u), ly + S * 0.07); lay(g, 'bit', 0, 0, side, BIT, { fine: 1.6, sx: -1, sy: s < IN ? 1 : max(0.12, abs(cos(t * PI))), k: 1 - inCubic(span(s, TURN + 0.02, TURN + 0.12)) }); g.restore(); }
        ids.forEach((id, i) => { const u = ease(span(s, FLY - 0.16 + 0.03 * i, FLY + 0.2 + 0.03 * i)), q = BT.Hud && BT.Hud.spot && BT.Hud.spot(id); if (s < TURN || u >= 1) return; const tx = q ? q.x : x0, ty = q ? q.y : B.bottom, a = i / max(1, ids.length) * TAU + 0.5; thing(g, me, lerp(lx + cos(a) * S * 0.3, tx, u), lerp(ly + sin(a) * S * 0.3, ty, u) - sin(u * PI) * H * 0.2, S * 0.46, { a: s * 9, k: outBack(span(s, TURN, TURN + 0.1)) * lerp(1, 0.5, u) }); });
      } };
  };
  FEAT.brokenKey = FEAT.skeletonKey;      // it still opens small things

  // ================================================================ what is lit (src/rules/knacks-lit.js). No boss has left these behind, so they are quicker
  const LAMPS = [C.red, '#ffb52e', C.teal, C.pink], GLOW = '#d8ffe9';
  /* the room goes dark, and only these squares do not. L: [{x, y}] */
  const spotlit = (g, B, L, r, k, col = '#5f5750') => { if (k <= 0.01) return; g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = k; g.fillStyle = col; g.beginPath(); g.rect(B.left, B.top, wide(B), high(B) + 26); L.forEach((p) => { g.moveTo(p.x + r, p.y); g.arc(p.x, p.y, r, 0, TAU); }); g.fill('evenodd'); g.restore(); };
  /* the sun comes in from above, goes through the glass and is a point on the other side. What sits there begins to smoke */
  FEAT.magnifier = (e, B) => {
    const L = spots(e, B).sort((a, b) => a.x - b.x || a.y - b.y), z = B.z, S = clamp(z * 2, 76, 210), n = max(1, L.length), step = min(0.12, 0.3 / n), T0 = 0.16, BURN = 0.16; L.forEach((p, i) => { p.t = T0 + BURN + step * i; }); const end = T0 + BURN + step * (n - 1), O1 = L[0] || { x: cx(B), y: cy(B) }, r = S * 0.24, up = z * 0.44 + S * 0.32;
    return { hold: end + 0.06, lasts: end + 0.46, still: end, due: when(L.map((p) => [p.i, p.t])), out: { dur: 0.22, fn(P, u) { const k = 1 - inCubic(u); P.sx *= k; P.sy *= k; P.rot += sin(u * 30) * 0.12; } }, beats: [[0, { sfx: 'whoosh', o: { vol: 0.5 } }], [T0 + 0.02, { sfx: 'sizzle' }]],
      draw(g, s) {
        const T = tools(), f = clamp((s - T0 - BURN * 0.6) / step, 0, n - 1), i = floor(f), a = L[i] || O1, b = L[min(n - 1, i + 1)] || a, k = ease(f - i), on = outBack(span(s, 0, T0)), off = inCubic(span(s, end + 0.14, end + 0.4)), px = lerp(a.x, b.x, k), py = lerp(a.y, b.y, k), far = (1 - on + off) * (B.right - px + S), x = px + far, y = py - up - far * 0.35, hot = span(s, T0 - 0.04, T0 + 0.05) * (1 - span(s, end + 0.04, end + 0.14)), beam = (P, col, al) => { g.globalAlpha = al * hot; poly(g, P, col); };
        if (hot > 0) { const X0 = x - S * 0.5, Y0 = min(B.top, y - S) - 20; g.save(); beam([[X0 - r, Y0], [X0 + r * 1.2, Y0], [x + r, y], [x - r, y]], '#ffe0a8', 0.6); beam([[x - r * 0.95, y + r * 0.3], [x + r * 0.95, y + r * 0.3], [px + z * 0.07, py], [px - z * 0.07, py]], '#ff9a2e', 0.85); g.restore(); const q = z * (0.15 + 0.035 * sin(s * 70)) * hot; dot(g, px, py, q * 1.7, q * 1.7, '#ff8a1f'); dot(g, px, py, q, q, C.cream); }
        L.forEach((p) => { const v = s - p.t; if (v < -0.08) return; T.bits(g, p.x, p.y, z * 1.05, v, '#ff8a1f', 0.28, 8, p.i); for (let j = 0; j < 4; j++) { const u = span(v, -0.08 + 0.05 * j, 0.22 + 0.05 * j), d = z * (0.17 - 0.02 * j) * sin(PI * min(1, u * 1.1)); if (u > 0 && u < 1 && d > 0.5) { const sx = p.x + (j % 2 ? 1 : -1) * z * (0.06 + 0.16 * u), sy = p.y - z * (0.05 + 0.7 * u); dot(g, sx + 1, sy + 2, d * 1.2, d * 1.2, N); dot(g, sx, sy, d, d, C.steel); } } });
        thing(g, 'magnifier', x + S * 0.092, y - S * 0.082, S, { a: -PI / 2 + 0.3 * off });
      } };
  };
  /* HOLD, and somebody has hung them along everything that is lit. One after the other they come on, with a few short rays round each: a glow would be a grey veil over the marks */
  FEAT.stringLights = (e, B) => {
    const z = B.z, all = (e.lines || []).slice(0, 8).map((l, j) => { const P = l.map((c) => B.mid(B.id(c))), a = P[0], b = P[P.length - 1], d = hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, m = P.length + 1, q = z * 0.46; return { j, m, at: (u) => { const w = lerp(-q, d + q, u), hang = abs(sin(PI * u * P.length)) * z * 0.16; return { x: a.x + ux * w, y: a.y + uy * w + hang }; } }; }), T1 = 0.12, n = all.reduce((m, l) => max(m, l.m), 1);
    return { hold: 0.34, lasts: 0.86, still: 0.4, beats: [[0, { sfx: 'whoosh', o: { vol: 0.4 } }], [T1, { sfx: 'sparkle' }]].concat([0, 1, 2].map((i) => [T1 + 0.07 * i, { sfx: 'tap', o: { vol: 0.5, pitch: 3 * i } }])),
      draw(g, s) {
        const come = outCubic(span(s, 0, T1 + 0.04)), off = inCubic(span(s, 0.6, 0.84)); if (off >= 1) return; g.save(); g.lineCap = g.lineJoin = 'round';
        for (const l of all) {
          const fall = off * high(B) * 0.5, wire = () => { g.beginPath(); for (let i = 0; i <= 24; i++) { const p = l.at(i / 24 * come); g.lineTo(p.x, p.y + fall * (0.7 + 0.3 * i / 24)); } g.stroke(); }; g.strokeStyle = N; g.lineWidth = max(4.4, z * 0.11); wire(); g.strokeStyle = C.teal; g.lineWidth = max(1.8, z * 0.044); wire();
          for (let i = 0; i < l.m; i++) { const u = i / (l.m - 1); if (u > come) continue; const p = l.at(u), y = p.y + fall * (0.7 + 0.3 * u), t = s - T1 - 0.2 * i / n - 0.03 * l.j, k = z * 0.17, lit = t > 0 && ((s * 7 + i + l.j) % 4 > 0.6), c = LAMPS[(i + l.j) % 4], up = t > 0 ? 1 + 0.4 * (1 - span(t, 0, 0.12)) : 1; if (lit) { const r0 = k * 1.75 * up, r1 = k * 2.75 * up, h = 0.13; g.fillStyle = c; g.beginPath(); for (let j = 0; j < 9; j++) { const q = j / 9 * TAU + i; g.moveTo(p.x + cos(q - h) * r0, y + k + sin(q - h) * r0); g.lineTo(p.x + cos(q) * r1, y + k + sin(q) * r1); g.lineTo(p.x + cos(q + h) * r0, y + k + sin(q + h) * r0); } g.fill(); } dot(g, p.x + k * 0.14, y + k * 1.2, k * 1.12 * up, k * 1.42 * up, N); dot(g, p.x, y + k * 1.06, k * 0.76 * up, k * 1.04 * up, lit ? c : '#9a9183'); if (lit) dot(g, p.x - k * 0.22, y + k * 0.72, k * 0.24, k * 0.34, C.cream); }
        } g.restore();
      } };
  };
  /* bent until it cracks, and then every X of yours is one, too */
  FEAT.glowStick = (e, B) => {
    const L = spots(e, B), z = B.z, S = min(wide(B) * 0.74, high(B) * 0.74), x = cx(B), y = cy(B), CRACK = 0.24;
    const half = (g, d, a, on) => { g.save(); g.scale(d, 1); g.rotate(a); const w = S * 0.13, len = S * 0.44; for (const [c, m] of [[N, S * 0.028], [on ? '#35e09a' : C.teal, 0], [on ? GLOW : '#8fd8c4', -S * 0.036]]) { const h = w / 2 + m; g.fillStyle = c; g.beginPath(); g.moveTo(-1, -h); g.lineTo(len - h, -h); g.arc(len - h, 0, h, -PI / 2, PI / 2); g.lineTo(-1, h); g.closePath(); g.fill(); } g.restore(); };
    return { hold: CRACK + 0.24, lasts: 0.86, still: CRACK + 0.1, beats: [[0, { sfx: 'whoosh', o: { vol: 0.4 } }], [CRACK, { sfx: 'shatter', o: { vol: 0.7 }, shake: 0.3, y: 90 }], [CRACK + 0.04, { sfx: 'sparkle' }]],
      draw(g, s) {
        const T = tools(), on = s >= CRACK, v = s - CRACK, k = outBack(span(s, 0, 0.1)) * (1 - inCubic(span(v, 0.14, 0.34))), night = span(s, 0.02, 0.14) * (1 - span(v, 0.36, 0.6)), bent = on ? 0.05 + 0.1 * max(0, cos(v * 40)) * (1 - span(v, 0, 0.2)) : 0.5 * inCubic(span(s, 0.08, CRACK));
        spotlit(g, B, on ? L : [], z * 0.46, 0.9 * night); if (on) { g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = night; L.forEach((p) => dot(g, p.x, p.y, z * 0.46, z * 0.46, '#a8ffd2')); g.restore(); L.forEach((p) => { const r = z * (0.46 + 0.05 * sin(v * 30 + p.i)); ring(g, p.x, p.y, r, max(1.6, z * 0.045) * night, '#35e09a'); }); }
        if (k > 0.02) { g.save(); g.translate(x, y - S * 0.04 * (1 - k)); g.rotate(-0.5); g.scale(k, k); half(g, 1, bent, on); half(g, -1, bent, on); g.restore(); } if (on) { T.pow(g, x, y, S * 0.34, v, '#35e09a', 0.16); T.bits(g, x, y, S * 0.5, v, '#35e09a', 0.34, 11); }
      } };
  };
  /* it comes down from the ceiling, turns, and there is a light on everybody */
  FEAT.discoBall = (e, B) => {
    const L = spots(e, B), z = B.z, S = clamp(min(wide(B) * 0.42, high(B) * 0.5), 80, 300), x = cx(B), y0 = B.top + S * 0.34, COL = [C.pink, '#b79bff', '#8fd0ff', '#ffd27a'], DOWN = 0.2;
    return { hold: 0.56, lasts: 0.94, still: 0.4, beats: [[0, { sfx: 'whoosh', o: { vol: 0.6 } }], [DOWN, { sfx: 'sparkle', y: 70 }], [DOWN + 0.16, { sfx: 'sparkle', o: { pitch: 4 } }]],
      draw(g, s) {
        const on = span(s, 0.04, DOWN), off = span(s, 0.62, 0.9), k = on * (1 - off), y = y0 - S * 1.6 * (1 - outBack(span(s, 0, DOWN))) - S * 1.8 * inCubic(off), lit = span(s, DOWN, DOWN + 0.1) * (1 - off);
        spotlit(g, B, lit > 0.5 ? L : [], z * 0.47, 0.92 * k);
        if (lit > 0) { g.save(); L.forEach((p, i) => { const c = COL[(i + floor(s * 8)) % 4], a = atan2(p.y - y, p.x - x), w = z * 0.4; g.globalAlpha = 0.26 * lit; g.fillStyle = c; g.beginPath(); g.moveTo(x + cos(a) * S * 0.3 - sin(a) * 4, y + sin(a) * S * 0.3 + cos(a) * 4); g.lineTo(x + cos(a) * S * 0.3 + sin(a) * 4, y + sin(a) * S * 0.3 - cos(a) * 4); g.lineTo(p.x + sin(a) * w, p.y - cos(a) * w); g.lineTo(p.x - sin(a) * w, p.y + cos(a) * w); g.fill(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.6 * lit; dot(g, p.x, p.y, z * 0.47, z * 0.47, c); g.globalCompositeOperation = 'source-over'; }); g.globalAlpha = 0.8 * lit; for (let i = 0; i < 14; i++) { const u = (i * 0.381 + s * 0.55 + i * i * 0.07) % 1, r = z * (0.05 + 0.03 * (i % 3)); dot(g, lerp(B.left, B.right, u), lerp(B.top, B.bottom, (i * 0.618) % 1) + sin(u * PI) * z * 0.3, r * 1.3, r, COL[i % 4]); } g.restore(); }
        g.strokeStyle = N; g.lineWidth = max(3, S * 0.03); g.beginPath(); g.moveTo(x, B.top - S); g.lineTo(x, y - S * 0.4); g.stroke(); thing(g, 'discoBall', x, y, S, { a: 0.1 * sin(s * 9) });
      } };
  };

  // ================================================================ a red pencil has been stopped: out of the bag, wide open over that square, snap, snap, and they do not know any more which way is up
  FEAT.cootieCatcher = (e, B) => {
    const p = spots(e, B)[0], z = B.z, S = clamp(z * 1.6, 96, 190), h = S * 0.5, x = clamp(p.x, B.left + h, max(B.left + h, B.right - h)), y = clamp(p.y - z * 0.06, B.top + h, max(B.top + h, B.bottom - h)), T0 = 0.13, S1 = 0.21, S2 = 0.36, OFF = 0.5, bag = BT.Hud && BT.Hud.spot && BT.Hud.spot('cootieCatcher'), from = bag ? { x: bag.x, y: bag.y, k: clamp(bag.w / S, 0.2, 1) } : { x, y: B.bottom + S, k: 0.4 }, HUE = [C.red, C.yellow, C.blue];
    return { hold: S2 + 0.08, lasts: OFF + 0.2, still: S2, due: when([[p.i, S2]]), beats: [[S1, { sfx: 'paper_snap', o: { vol: 0.8 }, y: 40 }], [S2, { sfx: 'paper_snap', o: { pitch: 3 }, shake: 0.12, y: 90 }]],
      draw(g, s) {
        const T = tools(), come = outCubic(span(s, 0, T0)), go = inCubic(span(s, OFF, OFF + 0.18)), q = [S1, S2].find((t) => s < t + 0.075) || 9, shut = s >= q - 0.012, wide = !shut && s > T0 * 0.6 && s < S2, jolt = shut ? 1 - span(s, q, q + 0.075) : 0, side = q === S1 ? -1 : 1, k = lerp(from.k, 1, come) * (1 - go) * (1 + 0.16 * jolt + (wide ? 0.08 : 0));
        if (s >= S2) { T.pow(g, x, y, S * 0.74, s - S2, C.red, 0.2); HUE.forEach((c, i) => T.bits(g, x, y, S * (0.8 + 0.12 * i), s - S2, c, 0.32, 5, 0.4 + i * 0.42)); }
        if (k <= 0.02) return; const n = shut ? 0 : wide ? 2 : 1, tilt = s < T0 ? 0.9 * (1 - come) : side * (shut ? 0.16 : 0.05) + 0.7 * go; lay(g, 'catcher' + n, lerp(from.x, x, come), lerp(from.y, y, come) - sin(come * PI) * S * 0.3 - S * 0.5 * go, S, (c) => BT.Things.cootieCatcher.snaps(c, n), { a: tilt, k, room: 1.06 });
      } };
  };

  // ================================================================
  const NEEDS = new Set(['mastersBrush', 'ctrlV', 'beanstalk', 'magnifier', 'cootieCatcher']);      // no square, no show
  /* The phone is turned while something runs across the page: it goes on where the page lies now, as large as the page is now. It has worked out its way on the page it began on, so that is the page it is still told of */
  function moved(put, B0) {
    return (g, s, B) => {
      if (B.x0 === B0.x0 && B.y0 === B0.y0 && B.z === B0.z) return put(g, s, B); const k = B.z / B0.z, { x0, y0, z, top, bottom, left, right } = B0; g.translate(B.x0, B.y0); g.scale(k, k); g.translate(-x0, -y0);
      put(g, s, Object.assign({}, B, { x0, y0, z, top, bottom, left, right, mid: (i) => { const p = B.mid(i); return Object.assign({}, p, { x: x0 + (p.x - B.x0) / k, y: y0 + (p.y - B.y0) / k }); } }));
    };
  }
  function begin(e, B, nth = 1) { const f = begin1(e, B, nth); if (f) f.draw = moved(f.draw, B); return f; }
  function begin1(e, B, nth) {
    const make = FEAT[e.id]; if (!make || (NEEDS.has(e.id) && !(e.cells || []).length)) return null; const f = Object.assign({ hold: 0, lasts: 0.5, still: 0.2, how: 'drop', due: () => 0, out: null, beats: [], film: null, masks: null, draw() { } }, make(e, B)), k = nth > 1 && e.id !== 'metronome' ? 1.35 : 1; if (k === 1) return Object.assign(f, { id: e.id, k });
    const due = f.due; return Object.assign(f, { id: e.id, k, hold: f.hold / k, lasts: f.lasts / k, due: (i) => due(i) / k, out: f.out && { dur: f.out.dur / k, fn: f.out.fn }, beats: f.beats.map(([s, o]) => [s / k, o]), masks: f.masks && f.masks / k, film: f.film && Object.assign(f.film, { dur: f.film.dur / k }) });
  }
  Ink.onWiped(sweep);
  BT.Feats = { begin, loop, mask, stand, sweep, ids: Object.keys(FEAT).concat('infinitySign') };
})(window.BT = window.BT || {});

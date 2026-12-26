/* TIC TAC GO — BT.Strike: ONE CUT. GO! is counted on the page, the light goes out, there is one breath, and then there is one stroke of ink across their face.

     strike(g, u, q)      the whole picture, u seconds after GO!           Strike.plan(q)       when what happens: .leave .hits[] .free .end .next (a chain may go on from there)
     final(g, u, q)       their health is gone: two strokes, and out       Strike.planFinal(q)  .hits [2] .wide .out .end
     Strike.faceOf(a)     a face out of what they tell the doodles, for q.face
     Strike.mood(u, q)    { mood, moodT, hurt, still }  what their face does then: hand it to the scene. still: their clock (it stands while the picture stands)
     Strike.bar(g, u, q, { x, y, w, h })   their health: it gives way a moment after the blow        Strike.beats(q)  [[u, name, weight], ..] for sounds and the motor in the phone

   Everything is a function of the clock and of q, so a tap that makes it faster only makes the clock faster, and nothing has to be cleaned up.
     q = { lines: [{ cells: [{ x, y, z, ink, row, col }], dir: 'h' 'v' 'd' 'a', ink, press }], ink, press, all, tier: 0..5, face: { x, y, w, h } (x, y its middle), struck: { x, y } its middle once it has been hit (they are knocked aside; in a chain: where it is now; may be left out), board: { x, y, w } (its middle),
           hp: [before, after] of 1, tricks: [{ name, ink: + | press: + | times: }] what the knickknacks do, one after the other, base: PRESS before that, link: 0.., more: another link follows, before: { q, at } the link before this one and the second of it at which this one began,
           paint: { room(g), who(g) (on top of whatever transform there is), hand(g), page(g, left), mark(g, x, y, z, v) } }        final: { face, paint, taps: [u, u] when the player gave the strokes himself }
   HOW IT IS BUILT.  count (page and strip) · dark (only their face, the line, the number) · the line draws back · it is gone, a hair of light across the face · CONTACT, one frame: the light falls out of the cut, the picture has slipped
   along it, and it all stands still · then what follows: the head flies, the ink flies on, the number, the bar, nothing. No fades anywhere: whatever goes, closes like a cut. */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, Knife = Ink.knife, { clamp, lerp, outBack, outCubic, inCubic, rnd } = Ink, PI = Math.PI, ease = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const C = { ink: '#14100f', night: '#120c14', cream: '#fffaf0', paper: '#f7f1e3', yellow: '#ffc914', blue: '#1729b4', deep: '#0b1470' };
  const view = (q) => q.view || BT.Stage.view, calm = () => !!(BT.Stage && BT.Stage.calm), ground = () => (calm() ? '#4d4562' : C.yellow);      // less motion: nothing flashes, slips or shakes
  const ANGLE = { h: -0.09, v: PI / 2 + 0.07, d: 0.72, a: PI - 0.72 }, FAT = [40, 44, 50, 62, 88, 132, 156, 180], OPEN = [122, 140, 168, 215, 300, 420];
  const plans = new WeakMap(), finals = new WeakMap();

  // ================================================================ when
  function plan(q) {
    let P = plans.get(q); if (P) return P; const V = view(q), link = q.link || 0, tier = clamp(Math.round(q.tier || 0), 0, 5), long = Math.max(...q.lines.map((l) => l.cells.length)), n = q.lines.reduce((a, l) => a + l.cells.length, 0), fast = link ? 0.62 : 1, step = clamp(0.4 / n, 0.02, 0.07) * fast, ticks = [];
    let at = link ? 0.02 : 0.04, sum = 0; q.lines.forEach((l, i) => { l.cells.forEach((c, j) => { sum += c.ink; ticks.push({ u: at, i, j, c, sum }); at += step; }); if (i < q.lines.length - 1) at += step * 0.5; });
    /* whatever the knickknacks do to it, one after the other: everybody gets his moment, and the more there are the shorter it is */
    const slam = at + 0.03 * fast, T = q.tricks || [], beat = clamp(0.62 / Math.max(1, T.length), 0.07, 0.16) * fast; let ink = q.lines.reduce((a, l) => a + l.ink, 0), press = q.base === undefined ? q.press - T.reduce((a, t) => a + (t.press || 0), 0) : q.base; const tricks = T.map((t, i) => { ink += t.ink || 0; press = (press + (t.press || 0)) * (t.times || 1); return Object.assign({ at: slam + 0.1 + i * beat, inkNow: ink, pressNow: press }, t); });
    const join = slam + (0.1 + 0.012 * tier) * (link ? 0.6 : 1) + T.length * beat, dark = join + 0.04, leave = dark + [0.12, 0.13, 0.22, 0.34, 0.45, 0.54][tier] * (link ? 0.32 : 1), first = leave + 0.05, freeze = [0.06, 0.07, 0.085, 0.1, 0.12, 0.14][tier];
    /* the biggest ones are seen from close by, and nothing else is on the glass */
    const full = !calm() && (q.full === undefined ? tier >= 5 || long >= 5 || (link > 1 && tier > 2) : q.full), f = q.face, z = full ? Math.min(V.W * 0.78 / f.w, V.H * 0.5 / f.h) : 1 + 0.03 * tier + 0.03 * link, at0 = (full && q.struck) || f, cam = full ? { full, z, fx: at0.x, fy: at0.y, x: V.W / 2, y: clamp(V.H * 0.8 - (V.desk - at0.y) * z, V.H * 0.41, V.H * 0.54) } : { full, z, fx: f.x, fy: f.y, x: f.x, y: f.y };      // it looks at where the face is once it has been hit
    const gap = q.lines.length > 4 ? 0.05 : q.lines.length > 2 ? 0.085 : 0.12, cuts = q.lines.map((l, i) => { const seed = 1 + ((link * 3 + i) % 5), more = { u: first + i * gap, i, seed }, c = Object.assign(place(q, l, V, link, tier, null), more); c.near = full ? Object.assign(place(q, l, V, link, tier, cam), more) : c; return c; }), last = cuts[cuts.length - 1].u, free = last + freeze, end = free + [0.42, 0.48, 0.6, 0.74, 0.86, 0.94][tier];
    P = { V, link, tier, step, ticks, tricks, slam, base: q.base === undefined ? q.press - T.reduce((a, t) => a + (t.press || 0), 0) : q.base, join, dark, leave, cuts, cam, hits: cuts.map((c) => c.u), first, last, freeze, free, end, next: free + 0.24, gives: free + 0.13 }; plans.set(q, P); return P;
  }
  /* where on the screen a line of the page cuts: the way it lay on the page, through the face, as far from its middle as it was from the middle of the page. cam: seen from close by */
  const STEEP = { h: -0.13, v: PI / 2 + 0.06, d: 1.02, a: PI - 1.02 };
  function place(q, l, V, link, tier, cam) {
    const f = q.face, a = (cam ? STEEP : ANGLE)[l.dir], x = Math.cos(a), y = Math.sin(a), m = l.cells.reduce((s, c) => [s[0] + c.x / l.cells.length, s[1] + c.y / l.cells.length], [0, 0]), b = q.board, u = [(m[0] - b.x) / (b.w / 2), (m[1] - b.y) / (b.w / 2)], k = cam ? cam.z : 1, off = (u[0] * f.w * 0.42 * -y + (cam && l.dir === 'h' ? u[1] * 0.24 + 0.28 : u[1] * 0.34 + 0.15) * f.h * x) * k, X = cam ? cam.x : f.x, Y = cam ? cam.y : f.y, cx = X - y * off, cy = Y + x * off;
    let w = FAT[clamp(l.cells.length, 0, 7)] * (1 + 0.05 * tier + 0.07 * link) * clamp(f.h / 178, 0.78, 1.1) * Math.min(1.25, V.W / 390); if (cam) w = Math.min(w, V.W * (0.23 + 0.018 * l.cells.length)); w *= clamp(1.24 - 0.1 * q.lines.length, 0.5, 1);
    /* it comes from beyond the edge of the glass and ends in a point that can be seen */
    const reach = (sx, sy, x0, y0, x1, y1) => Math.min(sx > 0 ? (x1 - cx) / sx : sx < 0 ? (x0 - cx) / sx : 1e9, sy > 0 ? (y1 - cy) / sy : sy < 0 ? (y0 - cy) / sy : 1e9), back = reach(-x, -y, -30, -34, V.W + 30, V.H) + 12 + w * 0.3, ahead = cam ? reach(x, y, 10, 0, V.W - 10, V.H - 60) : reach(x, y, 34, 0, V.W - 34, V.desk + (l.dir === 'v' ? 60 : 20) + tier * 6);
    return { a, x, y, cx, cy, w, back, ahead, len: back + ahead, dir: l.dir, n: l.cells.length };
  }

  /* Everybody tells BT.Doodles where his eyes, his mouth, his brow and his chin are. That is a face: { eyes: [{ x, y, r }], mouth, brow, chin } on the glass -> { x, y, w, h }, from ear to ear and from the hair to the chin */
  function faceOf(a) {
    const E = a.eyes, x0 = Math.min(...E.map((e) => e.x - e.r)), x1 = Math.max(...E.map((e) => e.x + e.r)), h = Math.max(60, Math.hypot(a.chin.x - a.brow.x, a.chin.y - a.brow.y)) * 1.2, w = Math.max((x1 - x0) * 1.32, h * 0.72); return { x: E.length > 1 ? (x0 + x1) / 2 : (x0 + x1 + a.mouth.x) / 3, y: lerp(a.brow.y, a.chin.y, 0.42), w: Math.min(w, h * 1.15), h };
  }

  // ================================================================ the ink
  /* one pull of a full brush, cut out with a knife. Along x, from -back to ahead: set down hard, all of its weight over the face, and at the end it tears into tongues. [how far 0..1, how far across -1..1, 1: a corner] */
  const TOP = [[0, -0.34, 1], [0.03, -0.8, 1], [0.15, -0.8], [0.36, -1.02], [0.56, -0.96], [0.74, -0.84], [0.88, -0.92], [1, -1.12, 1]], END = [[0.79, -0.44, 1], [0.6, -0.32, 1], [0.8, -0.24, 1], [0.955, -0.26, 1], [0.78, 0.06, 1], [0.56, 0.14, 1], [0.8, 0.24, 1], [0.985, 0.42, 1], [0.8, 0.52, 1], [0.66, 0.54, 1], [0.88, 1.04, 1]], LOW = [[0.68, 0.86], [0.5, 0.94, 1], [0.476, 0.7, 1], [0.43, 1, 1], [0.26, 0.96], [0.1, 0.84], [0.016, 0.62, 1], [0.036, 0.12, 1]];
  const kept = new Map();
  function blade(back, ahead, w, turn, seed, line = 1) {
    const key = [Math.round(back / 3), Math.round(ahead / 3), Math.round(w), Math.round(turn * 20), seed, line].join(); let b = kept.get(key); if (b) return b; if (kept.size > 60) kept.clear();
    const R = rnd(seed * 17 + 3), L = back + ahead, h = w / 2, up = seed % 2 ? 1 : -1, bow = (t) => -Math.sin(t * PI) * h * 0.26 * up, P = (t, v, c) => { const T = clamp(t + (t > 0.02 && t < 0.98 ? R.range(-0.012, 0.012) : 0)), X = -back + T * L; return `${X.toFixed(1)},${(bow(T) + v * h * up).toFixed(1)}${c ? '!' : ''}`; }, S = (list) => list.map((p) => P(p[0], p[1] + (p[2] ? 0 : R.range(-0.05, 0.05)), p[2])).join(' ');
    const heavy = clamp(w * 0.08, 3, 13) * line; b = { L, w, bow, h, up };
    b.body = Knife.form(S(TOP.concat(END, LOW)), { w: [heavy * 0.34, heavy], shade: 0.95 - turn, step: 3 });
    b.dark = Knife.blot(S([[0.02, 0.42, 1], [0.13, 0.26], [0.3, 0.44], [0.43, 0.34, 1], [0.42, 0.46, 1], [0.56, 0.34], [0.72, 0.36, 1], [0.99, 0.4, 1], [0.9, 1.6, 1], [0.4, 1.8], [0, 1.4, 1]]), { step: 3 });
    b.sliver = Knife.form(S([[0.2, -1.42, 1], [0.42, -1.5], [0.62, -1.36, 1], [0.44, -1.36]]), { w: [heavy * 0.24, heavy * 0.6], shade: 0.95 - turn, step: 3 });
    b.gleam = Knife.blot(S([[0.07, -0.56, 1], [0.2, -0.7], [0.36, -0.8], [0.5, -0.74, 1], [0.36, -0.62], [0.2, -0.54]]), { step: 3 }); b.spark = Knife.blot(S([[0.54, -0.74, 1], [0.6, -0.7, 1], [0.655, -0.58, 1], [0.57, -0.6, 1]]), { step: 3 });
    kept.set(key, b); return b;
  }
  /* sy: how far it is open, 0 a hair .. 1. sx: how long */
  function draw(g, b, x, y, a, sx = 1, sy = 1, rim = 0, o = 0) {
    if (sy <= 0.01 || sx <= 0.01) return; g.save(); g.translate(x, y); g.rotate(a); g.scale(sx, sy);
    if (rim) { g.lineJoin = 'miter'; g.miterLimit = 3; g.lineWidth = rim * 2; g.strokeStyle = C.cream; g.stroke(b.body.out.p[0]); }
    if (b.sliver && !rim && o) b.sliver.draw(g, C.blue, C.ink); b.body.draw(g, C.blue, C.ink); b.body.within(g, () => { b.dark.fill(g, C.deep); b.gleam.fill(g, C.cream); b.spark.fill(g, C.cream); }); g.restore();
  }
  /* the point of a full brush, before it has done anything: one point, not many. 0,0 is the tip */
  let nib = null;
  function tip(g, x, y, a, k = 1) {
    nib = nib || {}; const key = Math.round(a * 20), n = nib[key] || (nib[key] = { body: Knife.form('0,0! -34,-19 -78,-38 -132,-41 -220,-34! -220,40! -140,40 -92,30 -50,11', { w: [2.4, 7.4], shade: 0.95 - a, step: 3 }), dark: Knife.blot('-8,1! -60,2 -110,16 -150,8! -146,18! -240,12! -240,80! -40,60!', { step: 3 }), gleam: Knife.blot('-52,-19! -84,-29 -122,-31! -88,-21!', { step: 3 }) }); g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k);
    g.lineJoin = 'miter'; g.miterLimit = 4; g.lineWidth = 6; g.strokeStyle = C.cream; g.stroke(n.body.out.p[0]); n.body.draw(g, C.blue, C.ink); n.body.within(g, () => { n.dark.fill(g, C.deep); n.gleam.fill(g, C.cream); }); g.restore();
  }
  const hair = (g, x0, y0, x1, y1, w, col) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2, mx = lerp(x0, x1, 0.45), my = lerp(y0, y1, 0.45); g.fillStyle = col; g.beginPath(); g.moveTo(x0, y0); g.lineTo(mx + nx, my + ny); g.lineTo(x1, y1); g.lineTo(mx - nx, my - ny); g.closePath(); g.fill(); };
  /* a drop on its way: the point is where it comes from */
  function drop(g, x, y, a, l, w, line = 2.6) {
    if (l < 2 || w < 1) return; const p = (k, dx, dy) => { const L = l + k * 3, W = w + k * 2; g.beginPath(); g.moveTo(-L * 0.74 + dx, dy); g.quadraticCurveTo(-L * 0.1 + dx, W * 0.3 + dy, L * 0.1 + dx, W * 0.5 + dy); g.quadraticCurveTo(L * 0.28 + dx, W * 0.4 + dy, L * 0.4 + dx, W * 0.04 + dy); g.quadraticCurveTo(L * 0.26 + dx, -W * 0.46 + dy, L * 0.06 + dx, -W * 0.5 + dy); g.quadraticCurveTo(-L * 0.14 + dx, -W * 0.3 + dy, -L * 0.74 + dx, dy); g.closePath(); };
    g.save(); g.translate(x, y); g.rotate(a); const s = Math.sin(0.95 - a), c = Math.cos(0.95 - a); p(line * 0.8, c * line * 0.35, s * line * 0.35); g.fillStyle = C.ink; g.fill(); p(0, 0, 0); g.fillStyle = C.blue; g.fill();
    if (w > 7) { const d = s > 0 ? 1 : -1; g.fillStyle = C.deep; g.beginPath(); g.moveTo(-l * 0.3, w * 0.12 * d); g.lineTo(l * 0.1, w * 0.18 * d); g.lineTo(l * 0.36, 0); g.quadraticCurveTo(l * 0.27, w * 0.38 * d, l * 0.09, w * 0.46 * d); g.closePath(); g.fill(); g.fillStyle = C.cream; g.beginPath(); g.moveTo(-l * 0.22, -w * 0.12 * d); g.lineTo(l * 0.05, -w * 0.36 * d); g.lineTo(l * 0.12, -w * 0.2 * d); g.closePath(); g.fill(); } g.restore();
  }

  // ================================================================ words and numbers: the letters of the cover, cut out
  function word(g, s, x, y, size, col = C.cream, o = {}) {
    s = String(s); g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); const kx = o.kx === undefined ? 1 : o.kx, ky = o.ky === undefined ? 1 : o.ky; if (kx <= 0.01 || ky <= 0.01) { g.restore(); return; } g.scale(kx, ky); g.font = `${Math.round(size)}px Display`; g.textAlign = o.align || 'center'; g.textBaseline = 'alphabetic'; const b = size * 0.355, e = size * (o.fat === undefined ? 0.1 : o.fat);
    if (e) { g.lineJoin = 'miter'; g.miterLimit = 3; g.fillStyle = g.strokeStyle = o.edge || C.ink; g.lineWidth = e * 1.3; g.strokeText(s, 0, b); for (let i = 1; i <= 3; i++) g.strokeText(s, e * 0.24 * i, b + e * 0.32 * i); } g.fillStyle = col; g.fillText(s, 0, b); g.restore();
  }
  const wide = (g, s, size) => { g.font = `${Math.round(size)}px Display`; return g.measureText(String(s)).width; }, fmt = (n) => (BT.util ? BT.util.whole(n) : String(n));
  /* a plate that is not quite square, like everything here */
  function plate(g, x, y, w, h, col, k = 1, lean = 1) { g.save(); g.translate(x, y); g.scale(k, k); const W = w / 2, H = h / 2, p = (d, e) => { g.beginPath(); g.moveTo(-W - d, -H + 4 * lean - d); g.lineTo(W + d + 3 * lean, -H - 2 * lean - d); g.lineTo(W + d, H - 3 * lean + d + e); g.lineTo(-W - d - 4 * lean, H + d + e); g.closePath(); g.fill(); }; g.fillStyle = C.cream; p(5.4, 3); g.fillStyle = C.ink; p(3, 3.4); g.fillStyle = col; p(0, 0); g.restore(); }

  // ================================================================ the light that falls out of the cut
  /* a band along the stroke, open 0..1, its edges torn into long teeth the way it went. big: it is the whole glass */
  function light(g, V, c, open, half, col, seed, low) {
    if (open <= 0.004) return; g.save(); g.beginPath(); g.rect(-40, -40, V.W + 80, low + 40); g.clip(); g.translate(c.cx, c.cy); g.rotate(c.a); const R = rnd(seed * 11 + 5), H = half * open, l = V.W + V.H; g.fillStyle = col; g.beginPath(); g.moveTo(-l, -H);
    g.lineTo(l, -H); g.lineTo(l, H); g.lineTo(-l, H); g.closePath(); g.fill(); g.beginPath(); for (const side of [-1, 1]) for (let i = 0; i < 6; i++) { const x = V.W * R.range(-0.7, 0.62), d = V.W * R.range(0.28, 0.6), k = H * R.range(0.06, 0.3), e = side * (H - 1.5); g.moveTo(x - d, e + side * k); g.lineTo(x, e - side * 2); g.lineTo(x + d * 0.3, e - side * 2); g.lineTo(x + d * 0.12, e + side * k * 0.12); g.closePath(); } g.fill(); g.restore();
  }
  /* black shards lying in the light, all of them pointing the way it went */
  function shards(g, V, c, n, k, seed, low) {
    if (!n || k <= 0) return; g.save(); g.beginPath(); g.rect(-40, -40, V.W + 80, low + 40); g.clip(); g.translate(c.cx, c.cy); g.rotate(c.a); const R = rnd(seed * 13 + 1); g.fillStyle = C.ink;
    for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, y = side * lerp(0.4, 1.05, (i >> 1) / Math.max(1, (n >> 1) - 1)) * V.W * 0.5 + R.range(-10, 10), w = R.range(6, 17) * k, x = -V.W * R.range(0.5, 1), l = V.W * R.range(0.6, 1.1), m = R.range(0.14, 0.3), e = R.range(-4, 4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * m, y - w * 0.6); g.lineTo(x + l, y + e); g.lineTo(x + l * m * 1.4, y + w * 0.4); g.closePath(); g.fill(); } g.restore();
  }

  // ================================================================ whoever is hit
  /* how they stand at u: pushed the way the stroke went, and back again, a little too far, and still. x, y: pushed. t: turned. s: flat */
  function thrown(q, u) {
    const P = plan(q), c = P.cuts[P.cuts.length - 1], k = 0.62 + 0.13 * P.tier + 0.1 * P.link; if (u < P.first) return q.before ? thrown(q.before.q, q.before.at + u) : { x: 0, y: 0, t: 0, s: 0, a: c.a }; let p = 12 * k, t = 0, s = 0.15 + 0.012 * P.tier;
    if (u >= P.free) { const v = u - P.free, e = Math.exp(-v * 7.5); p = (v < 0.05 ? lerp(12, 42, outCubic(v / 0.05)) : 42 * Math.exp(-(v - 0.05) * 7.5) * Math.cos((v - 0.05) * 14)) * k; t = Math.sin(Math.min(v, 0.05) / 0.05 * PI / 2) * e * Math.cos(v * 17) * 0.085 * k; s = s * Math.exp(-v * 20) - 0.055 * k * e * Math.sin(v * 17); }
    return { x: c.x * p, y: c.y * p * 0.7, t: t * (c.dir === 'v' ? 0.25 : Math.sign(c.x) || 1), s, a: c.a };
  }
  /* into their place: everything that is drawn after this sits on them */
  function pose(g, q, u, cam) {
    const P = plan(q), V = P.V, f = q.face, m = thrown(q, u), base = V.desk + 30; if (cam && !calm()) { g.translate(cam.x, cam.y); g.scale(cam.z, cam.z); g.translate(-cam.fx, -cam.fy); } if (!cam || !cam.full) g.translate(m.x, m.y); if (m.t) { g.translate(f.x, base); g.rotate(m.t); g.translate(-f.x, -base); }
    if (Math.abs(m.s) > 0.001) { if (Math.abs(Math.sin(m.a)) > 0.95) { g.translate(f.x, base); g.scale(1 + m.s * 0.7, 1 - m.s * 1.2); g.translate(-f.x, -base); } else { g.translate(f.x, f.y); g.rotate(m.a); g.scale(1 - m.s, 1 + m.s * 0.5); g.rotate(-m.a); g.translate(-f.x, -f.y); } }
  }
  /* The picture, cut in two along the stroke: one half has gone further than the other. slip: how far, up: how much of that is the upper half's, gap: how wide it gapes */
  function parted(g, c, slip, gap, low, fn, up = 1) {
    const far = 1900; for (const side of [-1, 1]) { const nx = -c.y * side, ny = c.x * side, k = c.dir === 'v' ? side * -0.3 : side < 0 ? up : up - 1.5; g.save(); g.translate(nx * gap + c.x * slip * k, ny * gap + c.y * slip * k); g.beginPath(); g.moveTo(c.cx - c.x * far, c.cy - c.y * far); g.lineTo(c.cx + c.x * far, c.cy + c.y * far); g.lineTo(c.cx + c.x * far + nx * far, c.cy + c.y * far + ny * far); g.lineTo(c.cx - c.x * far + nx * far, c.cy - c.y * far + ny * far); g.closePath(); g.clip(); if (c.dir === 'v') { g.translate(c.cx, low); g.rotate(side * 0.05); g.translate(-c.cx, -low); } fn(g); g.restore(); }
  }
  /* from close by there is no page, only the edge of the desk, black */
  function slab(g, V, y) { y = Math.min(V.H - 50, y); g.fillStyle = C.ink; g.beginPath(); g.moveTo(-60, y + 14); g.lineTo(V.W + 60, y - 14); g.lineTo(V.W + 60, V.H + 60); g.lineTo(-60, V.H + 60); g.closePath(); g.fill(); }
  /* CONTACT. One picture, and it stands still: the light, them, cut in two, and the stroke */
  function poster(g, q, u) {
    const P = plan(q), V = P.V, on = P.cuts.filter((c) => u >= c.u).map((c) => c.near), c = on[on.length - 1], cam = P.cam, low = cam.full ? V.H + 40 : V.desk + 2, half = cam.full ? 1400 : OPEN[P.tier] + 45 * P.link;
    light(g, V, c, 1, half, ground(), c.seed, low); shards(g, V, c, P.tier + P.link < 2 ? 0 : 2 + 2 * P.tier + 2 * P.link, 1, c.seed, low);
    const me = (g) => { pose(g, q, u, cam); q.paint.who(g); if (q.before) wet(g, q.before.q, q.before.at + u, 9, cam.full ? 0.34 : 1); }; if (calm()) { g.save(); me(g); g.restore(); } else parted(g, c, (10 + 5 * P.tier + 3 * P.link) * (cam.full ? 1.3 : 1), Math.min(c.w * 0.2, 5 + 2 * P.tier), cam.full ? V.H : V.desk, me, cam.full ? 0.5 : 1);
    if (cam.full) slab(g, V, cam.y + (V.desk - cam.fy) * cam.z - 30);
  }
  /* the strokes of a contact, over everything, and what flies ahead of them */
  function strokes(g, q, u) { const P = plan(q); for (const k of P.cuts) if (u >= k.u) { const c = k.near; draw(g, blade(c.back, c.ahead, c.w, c.a, c.seed), c.cx, c.cy, c.a, 1, 1, 0, c === k ? 1 : 0); flying(g, q, k, c, 0); } }
  /* the marks on them, wet: in the same place as the blow, only as big as a face. They come with the head, and close like a cut, one after the other. gone: when. thin: from close by the old ones step back */
  function wet(g, q, u, gone, thin = 1) {
    if (q.before) wet(g, q.before.q, q.before.at + u, q.before.at + gone - 0.05, thin); const P = plan(q), f = q.face; for (const c of P.cuts) {
      if (u < c.u) continue; const v = u - P.free, on = v <= 0 ? 0 : outCubic(v / 0.09), shut = clamp((u - gone - c.i * 0.05) / 0.12), sx = lerp(1, clamp(Math.max(f.w, f.h) * 1.5 / c.len, 0.3, 0.8), on), sy = lerp(P.cam.full ? 0.9 : 1, clamp(f.h * (0.165 + 0.012 * (c.n - 3)) / c.w, 0.26, 0.62), on) * (1 - inCubic(shut)) * thin; draw(g, blade(c.back, c.ahead, c.w, c.a, c.seed), c.cx + c.x * on * c.ahead * 0.04, c.cy + c.y * on * c.ahead * 0.04, c.a, sx, sy);
    }
  }
  /* Ink that flies on. It hangs in the air while the picture stands, and then it is off, the way the stroke went, and falls */
  function flying(g, q, k, c, v) {
    const P = plan(q), R = rnd(k.seed * 101 + k.n), n = Math.max(2, Math.round((3 + P.tier + P.link) / Math.sqrt(P.cuts.length))), z = (0.72 + 0.12 * P.tier + 0.1 * (k.n - 3)) * (c === k ? 1 : 1.25), x0 = c.cx + c.x * c.ahead * 0.9, y0 = c.cy + c.y * c.ahead * 0.9; for (let i = 0; i < n; i++) {
      const s = ((i + R.range(0.15, 0.85)) / n - 0.5) * 1.15, a = c.a + s, d = R.range(-30, 58) * z, sp = R.range(620, 1300) * (1 - Math.abs(s) * 0.7), life = R.range(0.2, 0.42), size = R.range(8, 21) * z, e = clamp(v / life); if (e >= 1) continue; const go = sp * (1 - Math.exp(-v * 5)) / 5, vx = Math.cos(a) * sp * Math.exp(-v * 5), vy = Math.sin(a) * sp * Math.exp(-v * 5) + 1700 * v, w = size * (1 - e * e * e); drop(g, x0 + Math.cos(a) * (d + go) - c.y * s * c.w * 0.9, y0 + Math.sin(a) * (d + go) + c.x * s * c.w * 0.9 + 850 * v * v, v ? Math.atan2(vy, vx) : a, w * lerp(3.6, 2, e), w * 0.72, 1.8 + z);
    } }
  function spray(g, q, u) { if (q.before) spray(g, q.before.q, q.before.at + u); const P = plan(q); if (u >= P.free) for (const c of P.cuts) flying(g, q, c, c, u - P.free); }

  // ================================================================ on the page
  function lines(g, q, u) {
    const P = plan(q), seen = new Set(), dark = u >= P.dark; if (u >= P.leave + 0.1) return; const left = u >= P.leave;
    for (const l of q.lines) for (const c of l.cells) { if (seen.has(c)) continue; seen.add(c); const h = c.z * 0.485; if (left) continue; g.fillStyle = C.ink; g.fillRect(c.x - h - 1.5, c.y - h - 1.5, h * 2 + 5, h * 2 + 6); g.fillStyle = C.yellow; g.fillRect(c.x - h, c.y - h, h * 2, h * 2); }
    /* what it leaves is a cut: through the whole row, column or diagonal, and through everything of theirs that stood on it */
    if (left) { const k = 1 - (u - P.leave) / 0.1, B = q.board, r = B.w / 2 * 1.05; for (const l of q.lines) { const a = l.cells[0], b = l.cells[l.cells.length - 1], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, x = (b.x - a.x) / d, y = (b.y - a.y) / d, far = (s) => Math.min(Math.abs(x) > 0.01 ? (r + s * Math.sign(x) * (B.x - a.x)) / Math.abs(x) : 1e9, Math.abs(y) > 0.01 ? (r + s * Math.sign(y) * (B.y - a.y)) / Math.abs(y) : 1e9), f = far(1), h = far(-1); hair(g, a.x - x * h, a.y - y * h, a.x + x * f, a.y + y * f, a.z * 0.2 * k, C.ink); } return; }
    /* X by X. Those that came back by themselves are written as they are counted */
    if (u < P.join + 0.05) { const done = new Map(); P.ticks.forEach((t) => { if (u >= t.u || !P.link) done.set(t.c, Math.max(done.get(t.c) || -1, u >= t.u ? t.u : -1)); });
      for (const [c, t] of done) { const k = t < 0 ? 0 : clamp((u - t) / 0.11), s = t < 0 ? 0.92 : lerp(P.link ? 1.9 : 1.32, 1, outCubic(k)), j = clamp((u - P.join) / 0.05), l = q.lines.find((l) => l.cells.includes(c)), a = Math.atan2(l.cells[1].y - l.cells[0].y, l.cells[1].x - l.cells[0].x); g.save(); g.translate(c.x, c.y); if (j > 0) { g.rotate(a); g.scale(1 + j * 0.5, 1 - j * 0.86); g.rotate(-a); } g.scale(s, s); q.paint.mark(g, 0, 0, c.z * 0.9, c.v || 0); g.restore(); if (t >= 0 && u < P.join) word(g, c.ink, c.x + c.z * 0.27, c.y - c.z * 0.3 - 5 * outCubic(k), Math.max(17, c.z * 0.27), C.cream, { fat: 0.17, kx: outBack(clamp((u - t) / 0.08)), ky: outBack(clamp((u - t) / 0.08)) }); } }
    /* and then they are one line. It draws back, and holds its breath */
    if (u >= P.join) for (const l of q.lines) { const a = l.cells[0], b = l.cells[l.cells.length - 1], x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y) || 1, an = Math.atan2(y, x), w = a.z * (0.5 + 0.03 * l.cells.length), o = outBack(clamp((u - P.join) / 0.07)), k = ease(P.leave - Math.min(0.16, (P.leave - P.join) * 0.6), P.leave, u), tr = dark ? (0.6 + 0.25 * P.tier) * (0.4 + k) : 0, B = blade(d / 2 + a.z * 0.52, d / 2 + a.z * 0.56, w, an, 1 + l.cells.length % 5, 1.15), px = -x / d * k * a.z * 0.13 + Math.sin(u * 190) * tr, py = -y / d * k * a.z * 0.13 + Math.cos(u * 230) * tr; draw(g, B, (a.x + b.x) / 2 + px, (a.y + b.y) / 2 + py, an, 1 - 0.05 * k, o * (1 + 0.1 * k)); }
  }
  /* INK, then PRESS falls on it, then whatever the knickknacks do, and then it is one number */
  function sum(g, q, u) {
    const P = plan(q), V = P.V, y = V.stripY + (V.H - V.stripY) * 0.54, x = V.W / 2; if (u >= P.leave) return; const t = [...P.ticks].reverse().find((t) => u >= t.u), T = [...P.tricks].reverse().find((t) => u >= t.at), ink = T ? T.inkNow : t ? t.sum : 0, press = T ? T.pressNow : P.base;
    if (u < P.join) {
      const z = 54, most = P.tricks.length ? P.tricks[P.tricks.length - 1] : { inkNow: q.ink, pressNow: q.press }, wa = Math.max(82, wide(g, fmt(Math.max(q.ink, most.inkNow)), z) + 36), wb = Math.max(66, wide(g, fmt(Math.max(q.press, most.pressNow)), z) + 36), gap = 48, w = wa + wb + gap, on = u >= P.slam, hit = (at, k, e) => (u >= at ? k * Math.exp(-(u - at) * e) : 0), pi = 1 + (t ? hit(t.u, 0.16, 26) : 0) + (T && T.ink ? hit(T.at, 0.3, 22) : 0), pp = 1 + (on ? 0.6 * Math.pow(1 - clamp((u - P.slam) / 0.07), 2) : 0) + (T && !T.ink ? hit(T.at, T.times ? 0.5 : 0.3, 20) : 0);
      g.save(); g.translate(x, y); const k = Math.min(1, (V.W - 34) / w); g.scale(k, k); const ax = -w / 2 + wa / 2 - (on ? 6 * Math.exp(-(u - P.slam) * 30) : 0), bx = w / 2 - wb / 2; plate(g, ax, 0, wa, 72, C.blue, pi); word(g, fmt(ink), ax, 1, z * pi, C.cream, { fat: 0 }); word(g, 'INK', ax, -54, 17, C.cream, { fat: 0 });
      if (on) { word(g, '×', -w / 2 + wa + gap / 2, 2, 44, C.cream, { fat: 0 }); word(g, 'PRESS', bx, -54, 17, C.cream, { fat: 0 }); plate(g, bx, 0, wb, 72, C.cream, pp, -1); word(g, fmt(press), bx, 1, z * pp, C.ink, { fat: 0 }); } if (T) { const e = outBack(clamp((u - T.at) / 0.07)), tag = (T.name ? T.name + ' ' : '') + (T.ink ? '+' + fmt(T.ink) : T.times ? '×' + T.times : '+' + fmt(T.press)), l = wide(g, tag, 20) + 26; g.save(); g.translate(0, -88); g.scale(1, e); plate(g, 0, 0, l, 32, C.ink, 1, 0.6); word(g, tag, 0, 0, 20, C.yellow, { fat: 0 }); g.restore(); } g.restore(); return;
    }
    const k = clamp((u - P.join) / 0.08), z = Math.min(100 + 6 * P.tier, (V.W - 50) / Math.max(1, wide(g, fmt(q.all), 100)) * 100), tr = u >= P.dark ? 0.5 + 0.3 * P.tier : 0; word(g, fmt(q.all), x + Math.sin(u * 170) * tr, y - 4 + Math.cos(u * 210) * tr, z, C.yellow, { fat: 0, kx: lerp(1.7, 1, outCubic(k)), ky: lerp(0.3, 1, outBack(k)) });
  }
  /* what it was worth. It lands with the head, not with the stroke */
  function number(g, q, u) {
    const P = plan(q), V = P.V, v = u - P.free - 0.02; if (v < 0 || u > P.end) return; const s = fmt(q.all), z = Math.min([64, 72, 86, 102, 122, 142][P.tier] + 12 * P.link, (V.W - 44) / Math.max(1, wide(g, s, 100)) * 100), k = clamp(v / 0.07), shut = clamp((u - (q.more ? P.next + 0.12 : P.end - 0.1)) / 0.09), c = P.cuts[P.cuts.length - 1], y = V.desk + z * 0.26, big = Math.min(1.7, V.W * 1.08 / wide(g, s, z)); word(g, s, V.W / 2 + c.x * 16 * Math.exp(-v * 9), y + c.y * 10 * Math.exp(-v * 9), z, C.cream, { rot: -0.05, fat: 0.085, kx: lerp(big, 1, outCubic(k)), ky: lerp(big, 1, outCubic(k)) * (1 - inCubic(shut)) });
  }

  // ================================================================ the whole picture
  const dim = (g, V, col) => { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(-40, V.desk - 1, V.W + 80, V.H); g.restore(); };
  function strike(g, u, q) {
    const P = plan(q), V = P.V, still = u >= P.first && u < P.free, flight = u >= P.leave && u < P.first, dark = u >= P.dark || !!q.before, over = u >= P.free; g.save(); g.fillStyle = C.night; g.fillRect(-40, -40, V.W + 80, V.H + 80);
    /* it is on its way: for three frames there is nothing on the glass but a hair of light. (Whoever sits there is asked all the same: he has until it lands to get his face ready) */
    if (flight) { g.save(); pose(g, q, u); q.paint.who(g); g.restore(); g.fillStyle = C.night; g.fillRect(-40, -40, V.W + 80, V.H + 80); desk(g, q, u, 1, P, true); if (!calm()) { const c = P.cuts[0].near, k = (u - P.leave) / (P.first - P.leave), l = c.len * outCubic(k * 1.4 + 0.25); hair(g, c.cx - c.x * c.back, c.cy - c.y * c.back, c.cx - c.x * (c.back - l), c.cy - c.y * (c.back - l), 3 + 4 * k + P.tier, C.cream); } g.restore(); return; }
    if (still) { poster(g, q, u); if (!P.cam.full) desk(g, q, u, 1, P); strokes(g, q, u); g.restore(); return; }
    if (over && !calm()) { const o = shake(P, u); g.translate(o[0], o[1]); }
    /* what falls out of the cut closes again as soon as the head flies. In a chain it stays open, and the next blow opens it further */
    const c = over ? P.cuts[P.cuts.length - 1] : q.before ? plan(q.before.q).cuts.slice(-1)[0] : null, half = OPEN[P.tier] + 45 * P.link, open = !c ? 0 : !over ? 0.62 : q.more ? lerp(1, 0.62, outCubic((u - P.free) / 0.12)) : 1 - ease(P.free + 0.02, P.free + 0.15, u);
    if (!dark || (over && !q.more)) { g.save(); q.paint.room(g); g.restore(); } if (open > 0) light(g, V, c, open, half, ground(), c.seed, V.desk + 2);
    g.save(); pose(g, q, u); q.paint.who(g); wet(g, q, u, q.more ? 9 : P.end - 0.24); g.restore(); const wake = clamp((u - (P.end - 0.16)) / 0.16); desk(g, q, u, dark ? (q.more ? 1 : 1 - wake) : 0.42, P); spray(g, q, u); if (q.before) number(g, q.before.q, q.before.at + u); number(g, q, u); g.restore();
  }
  /* the page, and the strip under it. lamp: how dark it is there */
  function desk(g, q, u, lamp, P, bare) { const V = P.V; g.fillStyle = C.night; g.fillRect(-60, V.desk, V.W + 120, V.H); q.paint.page(g, u >= P.leave); if (!bare) q.paint.hand(g); if (lamp > 0) dim(g, V, shade(lamp)); lines(g, q, u); sum(g, q, u); }
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16)), NIGHT = rgb('#453d58'), shade = (k) => `rgb(${NIGHT.map((v) => Math.round(255 + (v - 255) * k)).join()})`;
  /* it dies quickly, and goes the way of the stroke */
  function shake(P, u) { const v = u - P.free, k = (3 + 2.6 * P.tier + 2 * P.link); if (v < 0) return [0, 0]; const e = k * Math.exp(-v * 13), c = P.cuts[P.cuts.length - 1], o = Math.cos(v * 95); return [c.x * e * o + Math.sin(v * 71) * e * 0.25, c.y * e * o + Math.cos(v * 83) * e * 0.25]; }

  // ================================================================ what their face does, their health, and what is heard
  function mood(u, q) {
    const P = plan(q), T = P.first - P.leave; if (u >= P.leave) { const e = u < P.first ? (u - P.leave) * 3 : 3 * T + Math.max(0, u - P.free); return { mood: 'hurt', moodT: e, hurt: Math.max(0, 1 - Math.max(0, u - P.free) * 1.9), still: P.leave + e }; }
    if (q.before) return Object.assign({}, mood(q.before.at + u, q.before.q), { still: u }); const from = P.tier > 1 ? P.slam : P.dark - 0.05; return u >= from ? { mood: 'dread', moodT: u - from, hurt: 0, still: u } : { mood: 'rattled', moodT: u, hurt: 0, still: u };
  }
  /* by how much their clock is behind (or ahead of) ours once a blow is over */
  const lost = (q) => { const P = plan(q); return P.free - (P.leave + 3 * (P.first - P.leave)); };
  function bar(g, u, q, r) {
    const P = plan(q), [a, b] = q.hp, v = u - P.gives, X = (k) => r.x + r.w * k, lean = r.h * 0.42; g.fillStyle = C.cream; g.fillRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4); g.fillStyle = C.ink; g.fillRect(r.x, r.y, r.w, r.h); const part = (k0, k1, col, l0, l1) => { if (k1 <= k0) return; g.fillStyle = col; g.beginPath(); g.moveTo(X(k0) + (l0 ? lean : 0), r.y); g.lineTo(X(k1) + (l1 ? lean : 0), r.y); g.lineTo(X(k1) - (l1 ? lean : 0), r.y + r.h); g.lineTo(X(k0) - (l0 ? lean : 0), r.y + r.h); g.closePath(); g.fill(); };
    if (u < P.free) return part(0, a, '#d3231b', 0, 0); part(0, b, '#d3231b', 0, b > 0.02); if (v < 0) return part(b, a, C.cream, b > 0.02, 0); const k = v / 0.32; if (k < 1) { g.save(); g.translate(X((a + b) / 2), r.y + r.h / 2 + 90 * k * k); g.rotate(0.5 * k * k); g.translate(-X((a + b) / 2), -r.y - r.h / 2); g.fillStyle = C.ink; part(b, a, C.cream, b > 0.02, 0); g.restore(); }
  }
  const beats = (q) => { const P = plan(q); return [...P.ticks.map((t, i) => [t.u, 'tick', i]), [P.slam, 'press', P.tier], ...P.tricks.map((t, i) => [t.at, 'trick', i]), [P.join, 'sum', P.tier], [P.dark, 'hush', P.tier], [P.leave, 'leave', P.tier], ...P.hits.map((u) => [u, 'hit', P.tier]), [P.free, 'free', P.tier], [P.gives, 'bar', P.tier]]; };

  // ================================================================ the final blow: two of them
  function planFinal(q) {
    const key = (q.taps || []).join(), was = finals.get(q); if (was && was.key === key) return was; const V = view(q), T = q.taps || [], f = q.face, one = T[0] === undefined ? 0.62 : Math.max(0.1, T[0]), two = T[1] === undefined ? one + 0.46 : Math.max(one + 0.13, T[1]), wide = two + 0.5, out = wide + 0.34, z = Math.min(V.W * 0.98 / f.w, V.H * 0.6 / f.h);
    const cx = V.W * 0.52, cy = V.H * 0.46, a = 0.98, w = Math.min(V.W * 0.27, 124), cut = (u, a, i) => { const x = Math.cos(a), y = Math.sin(a), l = Math.max(V.W, 300) * 1.02; return { u, a, x, y, cx, cy, w, back: l, ahead: l * 0.98, len: l * 1.98, i, seed: 2 + i, dir: x > 0 ? 'd' : 'a', n: 5 }; };
    const P = { key, V, hits: [one, two], cuts: [cut(one, a, 0), cut(two, PI - a, 1)], wide, out, end: out + 0.95, z, cx, cy, hold: 0.11, tier: 5, link: 0 }; finals.set(q, P); return P;
  }
  /* a tap during the final. true: it was a stroke */
  function tapFinal(u, q) { const P = planFinal(q); q.taps = q.taps || []; if (u < P.hits[0]) { q.taps[0] = Math.max(0.1, u); return true; } if (u < P.hits[1]) { q.taps[0] = P.hits[0]; q.taps[1] = Math.max(P.hits[0] + 0.13, u); return true; } return false; }
  function moodFinal(u, q) {
    const P = planFinal(q), [a, b] = P.hits, look = (x, y) => ({ x, y }); if (u < a) return { mood: 'dread', moodT: 0.3 + u, hurt: 0, still: u, look: look(-320, -460), cross: 0 };
    if (u < b) return { mood: 'hurt', moodT: 0.14 + Math.max(0, u - a - P.hold), hurt: 1 - (u - a) * 0.8, still: Math.max(a, u - P.hold), look: look(320, -460) }; if (u < P.wide) return { mood: 'hurt', moodT: 0.17, hurt: 1, still: b, look: look(0, 190) };
    if (u < P.out) return { mood: 'crossed', moodT: 0.35 + (u - P.wide), hurt: 0, still: b + 0.1 + (u - P.wide), look: look(0, 0) }; return { mood: 'dying', moodT: u - P.out, hurt: 0, still: b + 0.1 + (u - P.wide), look: look(0, 190) };
  }
  const wideAgain = (u, q) => u >= planFinal(q).wide;
  function final(g, u, q) {
    const P = planFinal(q), V = P.V, f = q.face, [a, b] = P.hits, big = P.cuts.map((c) => blade(c.back, c.ahead, c.w, c.a, c.seed)); g.save(); g.fillStyle = C.night; g.fillRect(-40, -40, V.W + 80, V.H + 80);
    if (u >= P.wide) {      // from where we sat before: they stand there, crossed out. Nothing moves. And then they are gone
      const v = u - P.out - 0.36, fall = Math.max(0, v - 0.27), drop = f.h * 0.52 * outBack(clamp(v / 0.13)) * (v > 0 ? 1 : 0) + 3400 * fall * fall; g.save(); q.paint.room(g); g.restore(); if (drop < V.H * 0.6) { g.save(); g.translate(0, drop); if (fall) { g.translate(f.x, f.y); g.rotate(-1.6 * fall); g.translate(-f.x, -f.y); } q.paint.who(g); g.restore(); } g.fillStyle = C.night; g.fillRect(-60, V.desk, V.W + 120, V.H); q.paint.page(g, true); if (u < P.out + 0.04) q.paint.hand(g); dim(g, V, shade(0.8)); g.save(); g.translate(f.x, f.y); g.scale(1 / P.z, 1 / P.z); g.translate(-P.cx, -P.cy); P.cuts.forEach((c, i) => draw(g, big[i], c.cx, c.cy, c.a, 1, 0.76)); g.restore(); g.restore(); return;
    }
    const c = u >= b ? P.cuts[1] : u >= a ? P.cuts[0] : null, v = c ? u - c.u : 0, on = c ? clamp(1 - Math.max(0, v - P.hold) / 0.07) : 0, z = P.z * (c ? 1.05 : 1 + 0.05 * clamp(u / a)), tr = c || calm() ? 0 : 1.2 * clamp(u / a), sit = (g) => { g.translate(P.cx + Math.sin(u * 170) * tr, P.cy + Math.cos(u * 210) * tr); g.scale(z, z); g.translate(-f.x, -f.y); q.paint.who(g); };
    if (c) { g.fillStyle = ground(); g.fillRect(-40, -40, V.W + 80, V.H + 80); shards(g, V, c, 10, on, 3 + c.i, V.H + 40); }
    if (c && on > 0 && !calm()) parted(g, c, 34 * on * on, 12 * on * on, V.H, sit); else { g.save(); sit(g); g.restore(); } slab(g, V, P.cy + (V.desk - f.y) * P.z - 6);
    P.cuts.forEach((k, i) => { if (u >= k.u) draw(g, big[i], k.cx, k.cy, k.a); else if (i === 0 || u >= P.hits[0] + P.hold) { /* it waits in the corner, loaded, and they look at it */ const s = i ? P.hits[0] + P.hold : 0.08, p = clamp((u - s) / 0.12), l = lerp(k.back + 30, k.back * 0.62, outBack(p)), t = calm() ? 0 : 1.6; tip(g, k.cx - k.x * l + Math.sin(u * 180) * t, k.cy - k.y * l + Math.cos(u * 220) * t, k.a, V.W / 390); } }); g.restore();
  }
  const beatsFinal = (q) => { const P = planFinal(q); return [[0, 'hush', 5], [P.hits[0], 'hit', 5], [P.hits[1], 'hit', 5], [P.wide, 'wide', 5], [P.out, 'out', 5]]; };

  Object.assign((BT.Strike = {}), { lost, faceOf, strike, plan, final, planFinal, tapFinal, moodFinal, wideAgain, beatsFinal, mood, bar, beats, blade, draw, drop, word, light, shards, hair, C, thrown, wet, spray });
})(window.BT = window.BT || {});

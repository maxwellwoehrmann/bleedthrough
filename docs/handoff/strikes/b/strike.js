/* THE BLOW. BT.Strike: what GO! does to them, and the last blow of all. The comic page: one road for the ink, one picture that stands still, one word.

     Strike.strike(g, u, q)      the whole screen at second u of one GO!      Strike.plan(q) -> its times, for sounds, hearts and bars
     Strike.final(g, u, q)       the big blue X at second u                    Strike.last(q) -> its times
   Every picture is a function of u and q, nothing is remembered between two of them (but the canvases it paints on).

   THE IDEA   The line is pulled off the page backwards, like a whip, runs up the side of the screen as one stroke of ink and cracks across the face in its own direction.
              h  from the side      v  from above      d  down across      a  an uppercut
              First blow of a GO! says TIC, second TAC, third GO!. So does the last blow: TIC (one stroke) TAC (two strokes) GO! (they are out).

   q  { lines: [{ cells: [{x, y, plus}], dir: 'h'|'v'|'d'|'a', len, ink, press, back }]   the squares of the line in any order (d falls to the right, a climbs to the right), plus: what this X counts (10, 20 ..)
        z       the side of a square          link   0, and one more for every link of a chain       tier  0..5 how much of their health it takes
        total   ink x press                   nth    how many blows this GO! has had before          face  {x, y, w, h} on the screen, x, y its top left corner
        view    {W, H, top, desk, strip, dpr} (strip: where the buttons begin)        calm   no shaking, no turning black        back (h)   from the right        rough   for a tired phone: 3 instead of 1.25
        before  [{ q, ago }]   the links before this one, ago: how many seconds earlier their clock began        chain   true: another link comes after this one        more   PRESS on top of the lines' own
        at      when this clock began, on the clock they live on (so that nobody jumps between two links)
        room(g)  who(g, act)  page(g, u)  hand(g, act)  over(g, u)      the host paints: the room, them (act = {mood, moodT, hurt, t, x, y}: where they look), the page, their hand on it, bars and buttons
        final() also wants:     zoom(g, act, k, x, y)   them k times as large, the middle of the face at x, y        under(g)   the last picture of the fight        taps  [..]   filled by tap(q, u) }

   cues(q), lastCues(q)   what it sounds like        free(q, ..)   when the fight is over: gives the canvases back        demo.js is a host that does all of this */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, sample, normals, noise1, canvas } = BT.Ink, F = 1 / 60;
  const C = { ink: '#120e18', blue: '#1729b4', deep: '#0b1470', cream: '#fffaf0', paper: '#f7f1e3', yellow: '#ffc914', gold: '#e09a00' };
  const S01 = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, out3 = (v) => 1 - Math.pow(1 - clamp(v), 3), back = (v, c = 2.2) => { v = clamp(v) - 1; return 1 + (c + 1) * v * v * v + c * v * v; };
  const dice = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return (a = 0, b = 1) => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + (b - a) * (((t ^ t >>> 14) >>> 0) / 4294967296); }; };
  const unit = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const WAY = { h: unit(1, -0.06), v: unit(-0.03, 1), d: unit(0.76, 0.65), a: unit(0.68, -0.73), e: unit(-0.7, 0.72) };

  // ------------------------------------------------------------------ the knife
  /* flat color, and a contour that runs out in needles and is heavy where no light comes from. Several shapes are one puddle: first everybody's contour, then everybody's color */
  function cutAll(g, L, fill, w = 3) { g.fillStyle = g.strokeStyle = C.ink; g.lineJoin = 'miter'; for (const p of L) { g.miterLimit = 9; g.lineWidth = w * 1.5; g.stroke(p); g.save(); g.translate(w * 0.7, w * 1.15); g.miterLimit = 3; g.lineWidth = w * 0.8; g.stroke(p); g.fill(p); g.restore(); } g.fillStyle = fill; for (const p of L) g.fill(p); }
  const cut = (g, p, fill, w) => cutAll(g, [p], fill, w);
  const poly = (L, close = true) => { const p = new Path2D(); L.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); if (close) p.closePath(); return p; };

  // ------------------------------------------------------------------ the road and the stroke on it
  /* [[x, y, width], ..] -> a road that can be asked for any place on it, also before its beginning and after its end */
  function road(P) {
    const q = sample(P.map((p) => ({ x: p[0], y: p[1], w: p[2], c: !!p[3] })), false, 6), N = normals(q, false), n = q.length, D = new Float64Array(n); for (let i = 1; i < n; i++) D[i] = D[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); const S = D[n - 1];
    return { S, near(x, y) { let b = 0, m = 1e9; for (let i = 0; i < n; i++) { const d = (q[i][0] - x) ** 2 + (q[i][1] - y) ** 2; if (d <= m) { m = d; b = i; } } return D[b]; },
      at(s) { if (s <= 0) return [q[0][0] + N[0][1] * s, q[0][1] - N[0][0] * s, N[0][0], N[0][1], q[0][2]].map((v, i) => (i === 0 ? q[0][0] - N[0][1] * s : i === 1 ? q[0][1] + N[0][0] * s : v)); if (s >= S) { const e = q[n - 1], m = N[n - 1], d = s - S; return [e[0] - m[1] * d, e[1] + m[0] * d, m[0], m[1], e[2]]; } let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (D[m] <= s) a = m; else b = m; } const k = (s - D[a]) / (D[b] - D[a] || 1); return [lerp(q[a][0], q[b][0], k), lerp(q[a][1], q[b][1], k), lerp(N[a][0], N[b][0], k), lerp(N[a][1], N[b][1], k), lerp(q[a][2], q[b][2], k)]; } };
  }
  /* The stroke as it was cut: along 0 (tail, needles) .. 1 (head, tongues), across -1 .. 1. A third number: a sharp corner */
  const HANDS = [
    { rim: [[0, 0.02, 1], [0.1, -0.2], [0.17, -0.34, 1], [0.05, -0.52, 1], [0.2, -0.7], [0.27, -0.76, 1], [0.17, -0.98, 1], [0.36, -1], [0.56, -1.06], [0.78, -0.98], [1.0, -0.98, 1], [0.93, -0.62, 1], [1.1, -0.44, 1], [0.955, -0.1, 1], [1.17, 0.12, 1], [0.95, 0.34, 1], [1.05, 0.66, 1], [0.9, 0.7, 1], [0.93, 0.98, 1], [0.74, 0.96], [0.6, 1.0, 1], [0.5, 1.32, 1], [0.47, 0.94, 1], [0.33, 0.8], [0.22, 0.6, 1], [0.06, 0.66, 1], [0.15, 0.24, 1]], dark: [[0.2, 0.36, 1], [0.44, 0.46], [0.68, 0.42], [0.9, 0.08, 1], [0.84, 0.52], [0.66, 0.84], [0.42, 0.74]], shine: [[[0.36, -0.7, 1], [0.56, -0.84], [0.8, -0.74, 1], [0.58, -0.6]], [[0.835, -0.74, 1], [0.88, -0.72], [0.925, -0.6, 1], [0.88, -0.6]]], slit: [[[0.08, -0.02, 1], [0.24, -0.16], [0.46, -0.14, 1], [0.25, -0.02]], [[0.16, 0.36, 1], [0.24, 0.28], [0.36, 0.22, 1], [0.25, 0.36]]] },
    { rim: [[0, -0.3, 1], [0.12, -0.44], [0.2, -0.56, 1], [0.1, -0.8, 1], [0.3, -0.96], [0.5, -1.04], [0.62, -1.02, 1], [0.6, -1.36, 1], [0.72, -1.0], [0.86, -0.9], [1.06, -0.86, 1], [0.94, -0.5, 1], [1.16, -0.2, 1], [0.96, 0.06, 1], [1.08, 0.36, 1], [0.93, 0.44, 1], [1.0, 0.86, 1], [0.84, 0.9], [0.62, 1.04], [0.42, 0.92], [0.33, 0.82, 1], [0.16, 0.98, 1], [0.25, 0.56, 1], [0.03, 0.42, 1], [0.15, 0.06, 1]], dark: [[0.24, 0.4, 1], [0.46, 0.5], [0.7, 0.4], [0.9, 0.2, 1], [0.82, 0.62], [0.62, 0.88], [0.4, 0.74]], shine: [[[0.3, -0.68, 1], [0.5, -0.84], [0.72, -0.76, 1], [0.52, -0.62]], [[0.76, -0.76, 1], [0.82, -0.75], [0.875, -0.62, 1], [0.82, -0.62]]], slit: [[[0.06, -0.24, 1], [0.24, -0.26], [0.42, -0.16, 1], [0.22, -0.14]], [[0.12, 0.2, 1], [0.22, 0.12], [0.36, 0.1, 1], [0.23, 0.24]]] },
  ];
  /* from t to h on road R. o: {k: width, v: which hand, flip: the light from the other side, wet: only the ink itself} */
  function stroke(g, R, t, h, o = {}) {
    const L = h - t; if (L < 4) return; const A = HANDS[(o.v || 0) % HANDS.length], W = R.at(lerp(t, h, 0.7))[4] * (o.k === undefined ? 1 : o.k), s = o.flip ? -1 : 1; if (W < 2) return; const tl = Math.min(0.35 * L, 1.7 * W), hl = Math.min(0.28 * L, 1.35 * W), far = (a) => (a < 0.35 ? a / 0.35 * tl : a > 0.72 ? L - (1 - a) / 0.28 * hl : lerp(tl, L - hl, (a - 0.35) / 0.37));      // needles and tongues are as long as the stroke is wide
    const lay = (list) => { const q = sample(list.map((p) => ({ x: far(p[0]), y: p[1] * W / 2, c: !!p[2] })), true, 5), a = q.map(([x, y]) => { const r = R.at(t + x), c = -y * s * r[4] / (W / (o.k === undefined ? 1 : o.k)) * 1; return [r[0] + r[2] * c, r[1] + r[3] * c]; }); return poly(a); };
    const rim = lay(A.rim), w = o.w || clamp(W * 0.05, 2, 6.5); if (o.lift) { g.save(); g.translate(o.lift * 0.7, o.lift); g.fillStyle = C.ink; g.fill(rim); g.restore(); }
    cutAll(g, o.with ? [...o.with, rim] : [rim], C.blue, w); g.fillStyle = C.deep; g.fill(lay(A.dark)); g.fillStyle = C.ink; if (W > 26) A.slit.forEach((q) => g.fill(lay(q))); g.fillStyle = C.cream; if (W > 20) A.shine.forEach((q) => g.fill(lay(q)));
  }
  /* the road of one line: off the page the way it came, up the side, and across the face */
  function way(l, q, W, T) {
    const c = l.back ? l.cells.slice().reverse() : l.cells, a = c[0], b = c[c.length - 1], z = q.z, e = unit(b.x - a.x, b.y - a.y), V = q.view, f = mid(q.face), x = f.x, y = f.y, w0 = z * 0.56, p0 = [b.x + e[0] * z * 0.44, b.y + e[1] * z * 0.44, w0], p1 = [a.x - e[0] * z * 0.44, a.y - e[1] * z * 0.44, w0], w1 = lerp(w0, W, 0.45), R = V.W, m = l.dir === 'v' && p1[0] > R / 2 ? -1 : l.back ? -1 : 1, X = (v) => (m > 0 ? v : R - v);
    const o = scale(q), LEG = { h: [[X(9), lerp(p1[1], y, 0.45), w1], [X(16), y + 74 * o, W * 0.7], [x - m * 112 * o, y + 12 * o, W * 0.92], [x, y, W], [x + m * (R - x + 60), y - 18 * o, W * 1.12]],
      v: [[X(lerp(m > 0 ? p1[0] : R - p1[0], 16, 0.7)), p1[1] - 34 * o, w1], [X(12), y + 50 * o, w1], [X(34), y - 96 * o, W * 0.6], [lerp(X(34), x, 0.62), y - 168 * o, W * 0.7], [x + 4, y - 128 * o, W * 0.86], [x, y, W], [x - 6, V.desk + 58 * o, W * 1.1]],
      d: [[14, p1[1] - 64 * o, w1], [8, y + 60 * o, w1], [20, y - 62 * o, W * 0.6], [x - 118 * o, y - 104 * o, W * 0.8], [x, y, W], [x + 200, y + 171, W * 1.12]],
      a: [[16, p1[1] - 26 * o, w1], [8, lerp(p1[1], y, 0.4), w1], [14, y + 172 * o, W * 0.66], [x - 118 * o, y + 118 * o, W * 0.88], [x, y, W], [x + 176, y - 189, W * 1.14]] }[l.dir];
    const hold = [a.x + e[0] * z * 0.2, a.y + e[1] * z * 0.2, w0], r = road([p0, hold, p1, ...LEG]), entry = LEG[LEG.length - 3]; r.page = r.near(p1[0], p1[1]); r.in = r.near(l.dir === 'h' ? X(16) : entry[0], l.dir === 'h' ? y + 74 : entry[1]) - (l.dir === 'h' ? 30 : 10); 
    const h = dent(l, q, T); r.hit = r.near(h[0], h[1]); r.x = h[0]; r.y = h[1]; r.back = r.hit - Math.max(300 * o, W * 3.1); const on = WAY[l.dir], g = l.dir === 'h' ? f0(q).w * 0.5 : l.dir === 'v' ? f0(q).h * 0.52 : (f0(q).w + f0(q).h) * 0.26; r.touch = r.near(x - on[0] * m * g, y - on[1] * g) - W * 0.25; r.mid = r.near(x, y); return r;
  }
  /* how far a blow pushes, and the place on the bent face where the ink stops: bend() below in one point */
  const scale = (q) => clamp((q.view.desk - q.view.top) / 280, 0.56, 1.12), SHOVE = (T, q) => (42 + 7 * T) * scale(q);
  function dent(l, q, T) { const f = mid(q.face), w = q.face.w, h = q.face.h, H = q.view.desk, m = SHOVE(T, q), n = l.back ? -1 : 1, [ex, ey] = WAY[l.dir], on = (s) => [f.x + ex * s, f.y + ey * s], s0 = (H - f.y) / ey; return l.dir === 'h' ? [f.x + n * (m - w * 0.36), f.y + 6] : l.dir === 'v' ? [f.x, H - (H - (f.y - h * 0.5)) * (1 - m / 200)] : l.dir === 'd' ? on(s0 - (s0 + w * 0.5) * (1 - m / 210)) : on(s0 + (-h * 0.42 - s0) * (1 + m / 150) - 16); }
  const f0 = (q) => q.face, mid = (f) => ({ x: f.x + f.w / 2, y: f.y + f.h / 2 });

  // ------------------------------------------------------------------ comic shapes
  /* a star that has been hit: its points are long where the blow goes. blast() draws it with a contour that is heavy at the points */
  function star(x, y, r, dir, far, n, seed, less = 0) { const R = dice(seed), L = [], a0 = Math.atan2(dir[1], dir[0]); for (let i = 0; i < n * 2; i++) { const a = a0 + (i + (i % 2 ? 0 : R(-0.32, 0.32))) / (n * 2) * TAU, c = Math.max(0, Math.cos(a - a0)), k = (i % 2 ? r * R(0.5, 0.62) * (1 + far * 0.25 * c) : r * R(0.84, 1.18) * (1 + far * c * c)) - less * (i % 2 ? 1 : 4.6); L.push([x + Math.cos(a) * k, y + Math.sin(a) * k]); } return poly(L); }
  function blast(g, x, y, r, dir, far, n, seed, fill, w = 5) { g.fillStyle = C.ink; g.save(); g.translate(w * 0.5, w * 0.8); g.fill(star(x, y, r, dir, far, n, seed)); g.restore(); g.fill(star(x, y, r, dir, far, n, seed)); g.fillStyle = fill; g.fill(star(x, y, r, dir, far, n, seed, w)); }
  /* wind: black wedges along the blow, thick where it goes, needles where it came from */
  function wind(g, x, y, dir, n, seed, col, r = 520, free = 0) { const R = dice(seed), [ex, ey] = dir; g.fillStyle = col; g.beginPath(); for (let i = 0; i < n; i++) { let c = ((i + R(0.15, 0.85)) / n - 0.5) * r; c += Math.sign(c) * free; const s0 = -R(90, 420), s1 = R(150, 460), w = R(5, 17) * (0.6 + 1.1 * Math.abs(c) / r), P = (s, o) => [x + ex * s - ey * (c + o), y + ey * s + ex * (c + o)]; g.moveTo(...P(s0, 0)); g.lineTo(...P(s1, -w)); g.lineTo(...P(s1 + 90, 0)); g.lineTo(...P(s1, w)); g.closePath(); } g.fill(); }
  const COMET = (() => { const p = new Path2D(); p.moveTo(-2.7, 0); p.quadraticCurveTo(-0.8, -0.16, -0.25, -0.62); p.bezierCurveTo(0.2, -1.05, 1.05, -0.75, 1.05, 0); p.bezierCurveTo(1.05, 0.75, 0.2, 1.05, -0.25, 0.62); p.quadraticCurveTo(-0.8, 0.16, -2.7, 0); p.closePath(); return p; })(), SHARD = poly([[-2.2, 0.1], [0.1, -0.5], [1.7, -0.05], [0.3, 0.42]]), WINK = (() => { const p = new Path2D(); p.moveTo(-0.3, -0.42); p.quadraticCurveTo(0.2, -0.74, 0.62, -0.3); p.quadraticCurveTo(0.2, -0.46, -0.3, -0.42); p.closePath(); return p; })();
  /* flying ink. t seconds since the picture moves again. Every piece is a cut shape, flies the way of the blow and gets smaller until it is gone */
  function splash(g, x, y, dir, t, n, size, seed, life = 0.42) {
    const R = dice(seed), a0 = Math.atan2(dir[1], dir[0]);
    for (let i = 0; i < n; i++) { const a = a0 + R(-0.62, 0.62) * (i % 3 ? 1 : 0.4), v = R(420, 1150) * (i % 3 ? 1 : 1.15), s = size * R(0.42, 1) * (i < 3 ? 1.35 : 1), T = life * R(0.7, 1.15), u = (t + 0.035) / T; if (u >= 1) { R(); R(); continue; }  const k = 5.2, d = v * (1 - Math.exp(-k * (t + 0.035))) / k + R(-10, 60), fall = 520 * t * t, o = R(-1, 1) * size * 5, px = x + Math.cos(a) * d - dir[1] * o, py = y + Math.sin(a) * d + dir[0] * o + fall, vx = Math.cos(a) * v * Math.exp(-k * t), vy = Math.sin(a) * v * Math.exp(-k * t) + 1040 * t, q = s * (1 - Math.pow(u, 3)); g.save(); g.translate(px, py); g.rotate(Math.atan2(vy, vx)); const l = 1 + Math.min(0.9, Math.hypot(vx, vy) / 1100); g.scale(q * l, q); const p = i % 4 === 3 ? SHARD : COMET; g.fillStyle = g.strokeStyle = C.ink; g.lineJoin = 'miter'; g.lineWidth = 2 * 2.4 / q; g.stroke(p); g.fillStyle = C.blue; g.fill(p); if (q > 7 && p === COMET) { g.fillStyle = C.cream; g.fill(WINK); } g.restore(); }
  }
  /* the splat where the ink meets the face: long spikes back and to the sides, none into the face. x, y where, dir of the blow */
  function splat(x, y, dir, r, seed) { const R = dice(seed), a0 = Math.atan2(-dir[1], -dir[0]), P = (a, k, c) => ({ x: x + Math.cos(a0 + a) * r * k, y: y + Math.sin(a0 + a) * r * k, w: 0, c: !!c }), half = (s) => [P(s * 0.62, 0.5), P(s * (1.12 + R(-0.06, 0.06)), R(0.9, 1.06), 1), P(s * 1.5, 0.6), P(s * (1.86 + R(-0.07, 0.07)), R(1.24, 1.46), 1), P(s * 2.42, 0.42)]; return poly(sample([...half(-1).reverse(), ...half(1)], true, 4)); }

  // ------------------------------------------------------------------ letters
  /* the letters of the cover, cut out and heavy. o: {fill, out: contour, deep: [dx, dy] how thick the block is, rot, sx, sy, lean} x, y their middle */
  function say(g, str, x, y, size, o = {}) { const p = letters(String(str), Math.round(size), o); g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.transform(o.sx || 1, 0, o.lean || 0, o.sy || 1, 0, 0); g.drawImage(p.cv, -p.x, -p.y, p.w, p.h); g.restore(); }
  const shelf = new Map();      // painted once, moved often
  function letters(str, size, o) {
    const w = o.out === undefined ? size * 0.15 : o.out, d = o.deep || [size * 0.05, size * 0.09], fill = o.fill || C.cream, D = BT.Stage && BT.Stage.view ? BT.Stage.view.dpr : Math.min(2, window.devicePixelRatio || 1), key = [str, size, fill, w.toFixed(1), d[1].toFixed(1), D].join('|'); let p = shelf.get(key); if (p) return p; if (shelf.size > 40) { shelf.forEach((q) => { q.cv.width = 0; }); shelf.clear(); }
    const W = wide(str, size) + w * 2 + d[0] + 8, H = size * 0.86 + w * 2 + d[1] + 8, X = (W - d[0]) / 2, Y = (H - d[1]) / 2, cv = canvas(W * D, H * D), g = cv.getContext('2d'), b = Y + size * 0.36, n = Math.max(1, Math.ceil(Math.hypot(d[0], d[1]) / 1.2)); g.scale(D, D); g.font = size + 'px Display'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'miter'; g.miterLimit = 2.4; g.lineWidth = w; g.fillStyle = g.strokeStyle = C.ink; for (let i = 0; i <= n; i++) g.strokeText(str, X + d[0] * i / n, b + d[1] * i / n); g.fillText(str, X + d[0], b + d[1]); g.fillStyle = fill; g.fillText(str, X, b); p = { cv, x: X, y: Y, w: cv.width / D, h: cv.height / D }; shelf.set(key, p); return p;
  }
  let ruler = null; const wide = (str, size) => { ruler = ruler || canvas(1, 1).getContext('2d'); ruler.font = Math.round(size) + 'px Display'; return ruler.measureText(str).width; };
  /* TIC, TAC, GO!: letters that were hit as well. k 1: the picture of the blow, 0: at rest. off 0..1: they go on in the direction of the blow */
  function word(g, str, x, y, size, dir, k, off, o = {}) {
    const grow = str === 'GO!' ? [1, 1.06, 1] : [0.86, 0.96, 1.14]; size *= Math.min(1, (o.max || 1e9) / [...str].reduce((a, c, i) => a + wide(c, size * grow[i]) + size * 0.03, 0)); const n = str.length, gap = size * 0.03, W = [...str].map((c, i) => wide(c, size * grow[i]) + gap), all = W.reduce((a, b) => a + b, 0), flat = dir === WAY.v, up = dir === WAY.a; let q = -all / 2;
    [...str].forEach((c, i) => { const m = q + W[i] / 2, u = (m / all) * 2; q += W[i]; const s = grow[i], way = off * off * (flat ? 110 : 260); let px = m, py = -u * size * 0.05, r = -0.06 + 0.05 * (i - 1), lean = -0.16 * k * (flat ? 0 : 1), sx = 1, sy = 1; if (flat) { sy = 1 - 0.34 * k * (1 - 0.4 * Math.abs(u)); sx = 1 + 0.16 * k; py += size * 0.16 * k * (1 - Math.abs(u)); r = u * 0.16 * k - 0.03; px *= 1 + 0.08 * k; } else if (up) { py -= u * size * (0.16 + 0.1 * k); sy = 1 + 0.16 * k; r = -0.12 + 0.03 * i; } else sx = 1 + 0.1 * k; say(g, c, x + px + dir[0] * way * (0.7 + 0.3 * i), y + py + dir[1] * way * (0.7 + 0.3 * i) + off * off * 60, size * s, { fill: o.fill || C.cream, rot: r + off * (i - 1) * 0.5, sx: sx * (1 - 0.85 * off * off), sy: sy * (1 - 0.85 * off * off), lean, out: size * 0.17, deep: [size * 0.055, size * 0.1] }); });
  }

  // ------------------------------------------------------------------ the face
  let P = null, Q = null; const pad = (c, w, h) => { w = Math.ceil(w); h = Math.ceil(h); if (!c || c.width !== w || c.height !== h) c = canvas(w, h); return c; };
  /* Lays the picture P (as large as the screen down to the desk) on g, bent by a blow: k 1 as far as it goes, below 0 it swings back. Whoever sits there is fast to the desk */
  function bend(g, V, f, dir, k, m, side = 1, rough = 0) {
    const W = V.W, H = V.desk, d = V.dpr, x = f.x, y = f.y, fine = rough || 1 / d, wide = Math.max(2, fine);
    if (Math.abs(k) < 0.012) { g.drawImage(P, 0, 0, P.width, P.height, 0, 0, W, H); return; }
    if (dir === 'h') { const up = 1 + 0.06 * k; for (let j = 0, st; j < H; j += st) { st = Math.abs(j - y) < f.h * 0.75 ? fine : wide; const e = Math.exp(-(((j - y) / (f.h * 0.42)) ** 2)), a = S01((H - j) / 90), b = 1 - 0.34 * k * e * a, s = side * m * k * (0.2 + 0.8 * e) * a; g.drawImage(P, 0, j * d, W * d, st * d, x - x * b + s, H - (H - j) * up, W * b, st * up + 0.6); } return; }
    if (dir === 'v') { const wd = 1 + 0.2 * k; for (let i = 0, st; i < W; i += st) { st = Math.abs(i - x) < f.w * 0.7 ? fine : wide; const e = Math.exp(-(((i - x) / (f.w * 0.36)) ** 2)), b = 1 - k * (m / 200) * (0.45 + 0.55 * e); g.drawImage(P, i * d, 0, st * d, H * d, x + (i - x) * wd, H - H * b, st * wd + 0.6, H * b); } return; }
    const [ex, ey] = WAY[dir], D = Math.ceil(Math.hypot(W, H) * 1.02), c = D / 2, ang = Math.atan2(ey, ex), dq = rough ? 1 : d; Q = pad(Q, D * dq, D * dq); const z = Q.getContext('2d'); z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, Q.width, Q.height); z.setTransform(dq, 0, 0, dq, c * dq, c * dq); z.rotate(-ang); z.drawImage(P, 0, 0, P.width, P.height, -x, -y, W, H);
    g.save(); g.translate(x, y); g.rotate(ang); const fat = 1 + 0.1 * k; for (let n = -c, st; n < c; n += st) { st = Math.abs(n) < f.w * 0.75 ? fine : wide; const e = Math.exp(-((n / (f.w * 0.42)) ** 2)), s0 = clamp((H - y - ex * n) / ey, -c, c), row = (a, b, A, B) => { if (b - a > 0.5) g.drawImage(Q, (a + c) * dq, (n + c) * dq, (b - a) * dq, st * dq, A, n * fat, B - A, st * fat + 0.6); };
      if (dir !== 'a') { const b = 1 - k * (m / 210) * (0.32 + 0.68 * e), s1 = V.reach ? Math.min(s0, V.reach) : s0; row(-c, s1, s1 - (s1 + c) * b, s1); if (s1 < s0) row(s1, s0, s1, s0); } else { const chin = Math.max(s0, -f.h * 0.42), g1 = 1 + k * (m / 150) * (0.55 + 0.45 * e), at = s0 + (chin - s0) * g1, g2 = 1 - 0.3 * k * e; row(s0, chin, s0, at); row(chin, c, at, at + (c - chin) * g2); } } g.restore();
  }

  /* one picture long there is no color but the ink: the page as it came from the printer */
  let Z = null; function print(z) { Z = pad(Z, P.width, P.height); const y = Z.getContext('2d'); y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'copy'; y.drawImage(P, 0, 0); z.save(); z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'saturation'; z.fillStyle = '#808080'; z.fillRect(0, 0, P.width, P.height); z.globalCompositeOperation = 'hard-light'; z.drawImage(P, 0, 0); z.drawImage(P, 0, 0); z.globalCompositeOperation = 'destination-in'; z.drawImage(Z, 0, 0); z.restore(); }

  /* The picture that stands still: painted once for a blow (b.pic: black, then in color), put away when it moves again */
  function stand(g, V, b, first, paint) { const key = [V.W, V.desk, V.dpr].join(), i = first ? 0 : 1, S = b.pic && b.pic.key === key ? b.pic : (b.pic = { key }); if (!S[i]) { const c = canvas(V.W * V.dpr, V.desk * V.dpr), y = c.getContext('2d'); y.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); paint(y); S[i] = c; } g.drawImage(S[i], 0, 0, V.W, V.desk); }
  const away = (b) => { if (b.pic) { BT.Ink.drop(b.pic[0], b.pic[1]); b.pic = null; } };

  // ------------------------------------------------------------------ the times
  const WORDS = ['TIC', 'TAC', 'GO!'];
  function plan(q) {
    if (q.plan && q.plan.of === q.lines) return q.plan; const link = q.link || 0, T = q.tier, all = q.lines.reduce((a, l) => a + l.cells.length, 0), fast = Math.pow(0.64, link), step = Math.min(0.062, 0.36 / all) * fast, L = { of: q.lines, count: [], blows: [] }, lines = q.lines.map((l) => ({ ...l, cells: l.cells.slice().sort((a, b) => (l.dir === 'v' ? a.y - b.y : a.x - b.x)) })); let t = link ? 0.02 : 0.05;
    let ink = 0; lines.forEach((l, i) => l.cells.forEach((c, j) => { ink += c.plus || 10; L.count.push({ t, x: c.x, y: c.y, plus: c.plus || 10, sum: ink, line: i, v: c.v || 0 }); t += step; })); L.ink = ink; L.press = q.lines.reduce((a, l) => a + l.press, 0) + (q.more || 0);
    L.slam = t + 0.03 * fast; L.sum = L.slam + (0.085 + 0.014 * T) * fast; L.fuse = L.sum + 0.03; L.go = L.fuse + (0.065 + 0.058 * T) * (link ? 0.32 : 1); L.fly = 0.07 + 0.008 * T; let at = L.go + L.fly;
    lines.forEach((l, i) => { const nth = (q.nth || 0) + i, last = i === lines.length - 1, W = clamp((l.len <= 3 ? 62 : l.len === 4 ? 88 : l.len === 5 ? 132 : 160) + 5 * T + 8 * link, 56, l.dir === 'h' || l.dir === 'd' ? 148 : 172) * scale(q), hold = clamp(0.058 + 0.0145 * T + 0.008 * link, 0.06, 0.14); L.blows.push({ plan: L, t: at, hold, line: l, dir: l.dir, side: l.back ? -1 : 1, W, T: Math.max(T, l.len >= 5 ? 5 : 0), nth, last, word: T >= 4 && q.lines.length === 1 && !link ? 'GO!' : WORDS[Math.min(2, nth)], road: way(l, q, W, T), seed: 11 + nth * 17 + l.len * 5, total: last ? q.total : 0, go: at - L.fly }); at += hold + (last ? 0 : 0.125); });
    const e = L.blows[L.blows.length - 1]; L.hit = L.blows[0].t; const r = e.t + e.hold, more = !!q.chain; L.word = more ? 0.09 : 0.1 + 0.02 * T; L.num = L.word + 0.03; L.up = L.num + (more ? 0.12 : 0.14 + 0.045 * T); L.bar = r + L.up + 0.075; L.next = r + 0.15; L.end = L.bar + 0.09 + 0.035 * T; return (q.plan = L);
  }
  /* all blows this face has had so far, the newest last, each with its own clock: s since contact, r since the picture moves again */
  function blows(u, q) { const B = []; const add = (q, u) => plan(q).blows.forEach((b) => { if (u >= b.t - 1e-4) B.push({ b, s: u - b.t, r: Math.max(0, u - b.t - b.hold), still: u < b.t + b.hold - 1e-4 }); }); (q.before || []).forEach((e) => add(e.q, u + e.ago)); add(q, u); return B; }
  const swing = (r, T) => Math.exp(-r / (0.075 + 0.012 * T)) * Math.cos(r * TAU / (0.25 + 0.02 * T));

  // ------------------------------------------------------------------ one GO!
  function strike(g, u, q) {
    const V = q.view, L = plan(q), f0 = q.face, f = { ...mid(f0), w: f0.w, h: f0.h }, B = blows(u, q), N = B[B.length - 1] || null, T = N ? N.b.T : 0, e = N ? (N.b.dir === 'h' ? [N.b.side, WAY.h[1]] : WAY[N.b.dir]) : null, held = N && N.still, big = N && T >= 4, first = N && N.s < 2 * F - 1e-4 && !q.calm;
    /* they stand still together with the picture */
    let lost = 0; B.forEach((b) => (lost += Math.min(b.s, b.b.hold))); const act = { t: (q.at || 0) + u - lost, mood: 'idle', moodT: 9, hurt: 0, x: f.x, y: 500, k: 0 }; const c = L.count.length && u >= L.count[0].t ? L.count.filter((c) => c.t <= u).pop() : null; if (c) { act.x = c.x; act.y = c.y; }
    if (N && (N.r < 0.34 + 0.05 * T || !(u >= L.fuse && u < L.hit))) { act.mood = 'hurt'; act.moodT = 0.06 + N.r; act.hurt = N.still ? 1 : Math.max(0, 1 - N.r * 1.9); } else if (u >= L.slam) { act.mood = 'rattled'; act.moodT = u - L.slam + 0.1; }
    if (u >= L.go && u < L.hit) { const w = L.blows[0].road.at(lerp(0, L.blows[0].road.S * 0.6, (u - L.go) / L.fly)); act.x = w[0]; act.y = w[1]; }
    /* the whole page takes the blow, in its direction, and comes back */
    let jx = 0, jy = 0; if (N && !q.calm) { const A = (5 + 3.6 * T) * (N.still ? 1 : Math.exp(-N.r / 0.075) * Math.cos(N.r * 46)); jx = e[0] * A; jy = e[1] * A; if (Math.abs(A) < 0.25) jx = jy = 0; }
    act.dx = jx; act.dy = jy; g.save(); g.fillStyle = C.ink; g.fillRect(0, 0, V.W, V.H); g.translate(jx, jy);
    const panel = () => { g.beginPath(); g.rect(-40, V.top - (big && held ? V.top + 40 : 0), V.W + 80, V.desk - V.top + (big && held ? V.top + 40 : 0)); }, burst = N ? (held ? 1 : 1 - N.r / (0.09 + 0.01 * T)) : 0;
    const quiet = q.tier >= 4 && !N && u >= L.fuse; const back0 = () => {
      if (quiet) { g.fillStyle = C.ink; g.fillRect(-60, -60, V.W + 120, V.desk + 120); wind(g, f.x, f.y + 20, WAY.v, 26, 5, '#3a3342', 760, 60); return; }
      if (held) { g.fillStyle = first ? C.ink : C.yellow; g.fillRect(-60, -60, V.W + 120, V.H + 120); wind(g, f.x, f.y, e, big ? 24 : 12, N.b.seed, first ? C.cream : C.ink, big ? 1100 : 430, 26); } else q.room(g, act); if (burst <= 0) return;
      const all = big && held, r = all ? 560 : lerp(100, 150 + 20 * T, burst), x = all ? N.b.road.x + e[0] * 40 : f.x + e[0] * 26, y = all ? N.b.road.y + e[1] * 40 : f.y + e[1] * 26; blast(g, x, y, r, e, 0.8, all ? 26 : 13 + T, N.b.seed + 3, C.cream, all ? 8 : 5); if (T >= 3 && held && !first) { g.fillStyle = C.yellow; g.fill(star(x, y, r * (all ? 0.5 : 0.7), e, 0.8, 12 + T, N.b.seed + 9)); }
    };
    const them = () => {
      const wet = B.map((q) => ({ b: q.b, r: q.r, f: N && q.b.plan === N.b.plan ? N.r : q.r })).filter((q) => q.f < 0.36 + 0.03 * (N ? T : 0)), k = N ? (held ? 1 : swing(N.r, T)) : 0; if (!wet.length && Math.abs(k) < 0.012) { q.who(g, act); return; }
      const paint = (o, rough) => {
        P = pad(P, V.W * V.dpr, V.desk * V.dpr); const z = P.getContext('2d'); z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'source-over'; z.clearRect(0, 0, P.width, P.height); q.who(z, { ...act, dx: 0, dy: 0 }); z.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); z.globalCompositeOperation = 'source-atop'; if (first) print(z);
        if (!held) wet.forEach(({ b, r, f: r1 }) => { if (!r) return; const T1 = 0.2 + 0.03 * T, k = 1 - S01((r1 - T1) / 0.16), R = b.road, l = (b.dir === 'h' ? f.w : b.dir === 'v' ? f.h : (f.w + f.h) * 0.5) * 0.66 + b.W * 0.14, c = R.mid + b.W * 0.1; stroke(z, R, lerp(c + l, c - l, k), c + l, { k: Math.min(0.66, 64 / b.W) * Math.pow(k, 0.6), v: b.nth, flip: b.dir === 'v' }); }); z.globalCompositeOperation = 'source-over'; bend(o, V, f, N.b.dir, k, SHOVE(T, q), N.b.side, rough); };
      if (held) stand(g, V, N.b, first, (o) => paint(o, 0)); else { away(N.b); paint(g, q.rough || 1.25); }
    };
    const page = () => { if (held && T >= 2 && !big) { g.fillStyle = first ? C.ink : C.yellow; g.save(); g.beginPath(); g.rect(-60, V.desk - 1, V.W + 120, V.strip - V.desk + 1); g.fill(); g.clip(); wind(g, f.x, V.desk + 190, e, 9, N.b.seed + 4, first ? C.cream : C.ink, 420, 40); g.restore(); } else q.page(g, u); count(g, u, q, L); if (q.hand) q.hand(g, act); if (q.over) q.over(g, u); };
    if (big && held) { page(); back0(); g.save(); g.beginPath(); g.rect(-60, -60, V.W + 120, V.desk + 60); g.clip(); them(); g.restore(); } else { g.save(); panel(); g.clip(); back0(); g.beginPath(); g.rect(-40, -60, V.W + 80, V.desk + 60); g.clip(); them(); g.restore(); page(); }
    lines(g, u, q, L);
    /* the blow itself, over everything */
    B.forEach(({ b, r, still }) => { const R = b.road, d = b.dir === 'h' ? [b.side, WAY.h[1]] : WAY[b.dir], W = b.W, o = { v: b.nth, flip: b.dir === 'v' }, run = clamp(r / (0.05 + 0.005 * b.T)), ex = f.x + d[0] * f.w * 0.55, ey = f.y + d[1] * f.h * 0.5;
      if (r > 0.015 && r < 0.7) splash(g, ex, ey, d, r - 0.015, 6 + b.T * 2, 9 + 1.6 * b.T, b.seed + 2, 0.34 + 0.05 * b.T);
      if (still || r < 1e-4) stroke(g, R, R.back, R.hit + 16, { ...o, with: [splat(R.x, R.y, d, 22 + W * 0.74, b.seed + 1)] }); else if (run < 1) stroke(g, R, lerp(R.back, R.S + 30, run * run), lerp(R.hit, R.S + 60, Math.pow(run, 0.6)), o); });
    if (N) say2(g, u, q, N, f, V, e);
    g.restore();
  }
  /* the word, and then what it did. That flies up and breaks a piece off their health */
  function say2(g, u, q, N, f, V, e) {
    const b = N.b, T = b.T, end = b.word === 'GO!', x = V.W / 2, y = V.desk + (end && T >= 4 ? 78 : b.dir === 'v' ? 40 : 26), size = (end ? 150 + 8 * T : 112 + 7 * T + 8 * b.nth) * lerp(1, scale(q), 0.5), d = b.dir === 'h' ? [b.side, WAY.h[1]] : WAY[b.dir], L = b.plan;
    const off = clamp((N.r - L.word) / 0.1); if (off < 1) word(g, b.word, x, y, size, d, N.still ? 1 : swing(N.r, T), off, { fill: end ? C.yellow : C.cream, max: V.W - 44 }); if (!b.total || N.r < L.num) return;
    const k = out3((N.r - L.num) / 0.07), fly = clamp((N.r - L.up) / 0.085); if (fly >= 1) return; const z = Math.min(92 + 12 * T, 300 / wide(b.total, 1)) * lerp(1, scale(q), 0.5), v = fly * fly, m = lerp(1.75, 1, k) * lerp(1, 0.28, v); say(g, b.total, lerp(x, V.W * 0.6, v), lerp(y - 4, 30, v), z, { fill: C.yellow, rot: -0.05 - 0.2 * v, sx: m * (1 - 0.3 * Math.sin(v * Math.PI)), sy: m * (1 + 0.5 * Math.sin(v * Math.PI)), out: z * 0.17, deep: [z * 0.05, z * 0.09] });
  }

  // ------------------------------------------------------------------ on the page: X by X, PRESS, one number, one stroke
  const TILE = (z, s, seed) => { const R = dice(seed), h = z * 0.46 * s; return poly([[-h + R(-3, 3), -h + R(-3, 2)], [h + R(-2, 3), -h + R(-3, 3)], [h + R(-3, 3), h + R(-2, 3)], [-h + R(-3, 2), h + R(-3, 3)]]); };
  function tag(g, str, x, y, size, fill, ink, o = {}) { const w = wide(str, size) / 2 + size * 0.3, h = size * 0.52, k = o.k || 1; g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(k, k); cut(g, poly([[-w - 3, -h + 2], [w - 2, -h - 3], [w + 5, h - 2], [-w + 2, h + 3]]), fill, 3); g.font = Math.round(size) + 'px Display'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = ink; g.fillText(str, 0, size * 0.36); g.restore(); }
  function count(g, u, q, L) {
    if (!L.count.length || u < L.count[0].t || u >= L.fuse + 0.05) return; const z = q.z, up = Math.min(z * 0.62, 58);
    if (u < L.fuse + 0.03) { const seen = new Map(); L.count.forEach((c, i) => { if (u >= c.t) seen.set(c.x + ',' + c.y, [c, i]); }); seen.forEach(([c, i]) => { const k = clamp((u - c.t) / 0.11), s = lerp(1.32, 1, back(k)); g.save(); g.translate(c.x, c.y); g.rotate((i % 2 ? 1 : -1) * 0.05 * (1 - k)); cut(g, TILE(z, s, i + 3), C.yellow, 2.4); X(g, z * 0.86 * s, { v: c.v }); g.restore(); }); }
    const last = L.count.filter((c) => c.t <= u).pop(), i = L.count.indexOf(last), prev = L.count[i - 1] || last, step = (L.count[1] ? L.count[1].t - L.count[0].t : 0.07), h = clamp((u - last.t) / (step * 0.6)), x = lerp(prev.x, last.x, h), y = lerp(prev.y, last.y, h) - up - Math.sin(h * Math.PI) * 12;
    const px = clamp(x, 50, q.view.W - 100), size = 34 + Math.min(12, i * 2); if (u < L.sum) { const j = clamp((u - L.sum + 0.05) / 0.05); tag(g, last.sum, px + j * 14, y, size, C.blue, C.cream, { k: 1 + 0.22 * (1 - h) }); if (u >= L.slam) { const k = clamp((u - L.slam) / 0.05); tag(g, '×' + L.press, px + wide(last.sum, size) / 2 + size * 1.02 - j * 18, y - 2, size * 1.18, C.yellow, C.ink, { k: lerp(2.6, 1, k * k), rot: 0.09 }); } }
    L.at = null;
  }
  /* the X's have become one stroke. It lies there, shakes, and is pulled off */
  function lines(g, u, q, L) {
    if (u < L.fuse || u >= L.blows[L.blows.length - 1].t) return; const z = q.z;
    L.blows.forEach((b, i) => { if (u >= b.t) return; const R = b.road; if (u < b.go) { const k = clamp((u - L.fuse) / 0.055), w = clamp((u - L.fuse) / (b.go - L.fuse)), s = q.calm ? 0 : 1.2 + 2.2 * w, n = Math.floor(u * 60); g.save(); g.translate(noise1(n * 1.7, i + 1) * s, noise1(n * 1.7, i + 9) * s); stroke(g, R, lerp(R.page, 0, out3(k)), R.page + 10 * w, { v: b.nth, lift: 3 + 9 * w, flip: b.dir !== 'v', k: 1 + (0.1 + 0.13 * q.tier) * S01(w) }); g.restore(); } else { const v = clamp((u - b.go + F * 0.5) / L.fly); stroke(g, R, lerp(0, R.back, Math.pow(v, 2.1)), lerp(R.page, R.touch, Math.pow(v, 1.15)), { v: b.nth, flip: b.dir === 'v' }); } });
    if (u >= L.sum && u < L.go + 0.02) { const m = L.count.reduce((a, c) => [a[0] + c.x / L.count.length, a[1] + c.y / L.count.length], [0, 0]), k = clamp((u - L.sum) / 0.07), w = clamp((u - L.fuse) / (L.go - L.fuse)), s = 60 + 7 * q.tier; say(g, q.total, clamp(m[0], 70, q.view.W - 70), m[1], s, { fill: C.yellow, sx: lerp(1.8, 1, out3(k)) + 0.08 * w, sy: lerp(1.8, 1, out3(k)) + 0.08 * w, rot: -0.04 }); }
  }

  // ------------------------------------------------------------------ what it sounds like: [second, name in sfx.js, what it gets]
  function cues(q) {
    const L = plan(q), k = q.link || 0, S = k ? [] : [[0, 'go_press']]; L.count.forEach((c) => { const l = L.count.filter((e) => e.line === c.line); S.push([c.t, 'go_tic', { step: l.indexOf(c), line: c.line, of: l.length, k }]); });
    S.push([L.slam + 0.04, 'go_word', { n: L.press }], [L.sum, 'go_sum', { tier: q.tier, k }], [L.go, 'go_fly', { tier: Math.min(4, q.tier) }]); L.blows.forEach((b) => { S.push([b.t, 'go_slap', { last: b.last && b.T >= 3, more: !!q.chain, k: b.nth }]); if (b.T >= 4) S.push([b.t, 'hit_xl']); }); S.push([L.bar, 'bar_break', { vol: 0.5 + 0.1 * q.tier }]); return S;
  }
  const lastCues = (q) => { const L = last(q); return [[0, 'hush'], [L.t1, 'draw_x1'], [L.c1, 'go_slap', { k: 0 }], [L.t2, 'draw_x2'], [L.c2, 'go_slap', { k: 1, last: true }], [L.cut, 'paper_rip'], [L.go, 'go_pad', { tier: 5 }]]; };

  // ------------------------------------------------------------------ X and O, so that this page has some
  const BAR = [[[-41, -44, 1], [-24, -45], [-13, -30], [6, -6], [22, 12], [43, 33], [46, 43, 1], [31, 46], [12, 25], [-10, 3], [-30, -20]], [[42, -46, 1], [47, -34], [30, -14], [9, 8], [-10, 28], [-27, 47], [-45, 45, 1], [-41, 30], [-20, 9], [2, -14], [21, -36]]], BD = [[[-24, -26, 1], [-8, -10], [10, 10], [34, 38, 1], [12, 22], [-10, -1]], [[34, -26, 1], [16, -6], [-6, 14], [-30, 40, 1], [-16, 34], [4, 13], [20, -4]]], BG = [[[-35, -39, 1], [-26, -37], [-12, -20, 1], [-24, -30]], [[36, -40, 1], [24, -30], [10, -14, 1], [21, -32]]], curve = (l) => poly(sample(l.map((p) => ({ x: p[0], y: p[1], w: 0, c: !!p[2] })), true, 4)); let bars = null;
  function X(g, size, o = {}) { bars = bars || [0, 1].map((i) => [curve(BAR[i]), curve(BD[i]), curve(BG[i])]); g.save(); const s = size / 100; g.scale(s, s); g.rotate([0, 0.05, -0.06, 0.03, -0.03][(o.v || 0) % 5]); [1, 0].forEach((i) => { cut(g, bars[i][0], C.blue, 4.2); g.fillStyle = C.deep; g.fill(bars[i][1]); g.fillStyle = C.cream; g.fill(bars[i][2]); }); g.restore(); }
  function O(g, size, o = {}) { g.save(); const s = size / 100, v = (o.v || 0) % 3; g.scale(s, s); g.rotate(v * 1.3); const ring = new Path2D(); ring.ellipse(0, 0, 45, 42, 0, 0, TAU); ring.ellipse(3, 2, 21, 18, 0.3, 0, TAU, true); g.lineJoin = 'miter'; g.fillStyle = g.strokeStyle = C.ink; g.lineWidth = 6.4; g.stroke(ring); g.save(); g.rotate(-v * 1.3); g.translate(2.4, 4); g.rotate(v * 1.3); g.lineWidth = 4.6; g.stroke(ring); g.fill(ring); g.restore(); g.fillStyle = '#d3231b'; g.fill(ring); g.rotate(-v * 1.3); g.beginPath(); g.moveTo(40, 4); g.quadraticCurveTo(30, 38, -6, 38); g.quadraticCurveTo(24, 26, 32, 0); g.closePath(); g.fillStyle = '#8d0f10'; g.fill(); g.beginPath(); g.moveTo(-34, -6); g.quadraticCurveTo(-30, -30, -8, -36); g.quadraticCurveTo(-24, -22, -34, -6); g.closePath(); g.fillStyle = C.cream; g.fill(); g.restore(); }

  // ------------------------------------------------------------------ the last blow
  /* TIC, TAC, silence, GO!. taps: [second, second, second] when the player gave the strokes himself, and broke the silence; without them all of it comes by itself */
  function last(q) { const a = q.taps || [], fly = 0.055, t1 = clamp(a[0] === undefined ? 9 : a[0], 0.2, 0.6), t2 = clamp(a[1] === undefined ? 9 : a[1], t1 + 0.24, t1 + 0.44), c1 = t1 + fly, c2 = t2 + fly, cut = clamp(a[2] === undefined ? 9 : a[2], c2 + 0.28, c2 + 0.63); return { t1, c1, h1: 0.12, t2, c2, h2: 0.15, cut, go: cut + 0.05, end: cut + 1.15 }; }
  /* a finger during the last blow */
  function tap(q, u) { const L = last(q); q.taps = q.taps || []; if (u < L.t1) q.taps = [u]; else if (u > L.t1 + 0.05 && u < L.t2) q.taps = [L.t1, u]; else if (u > L.c2 + 0.1 && u < L.cut) q.taps = [L.t1, L.t2, u]; }
  /* all lines run to one point: only this counts now. Needles towards it, none nearer than r */
  function focus(g, x, y, V, n, seed, col, r, fat = 1) { const R = dice(seed); g.fillStyle = col; g.beginPath(); for (let i = 0; i < n; i++) { const a = (i + R(-0.4, 0.4)) / n * TAU, w = R(0.008, 0.034) * fat, far = 900, k = R(0.92, 1.5), c = Math.cos(a), s = Math.sin(a) * 1.35; g.moveTo(x + c * r * k, y + s * r * k); g.lineTo(x + Math.cos(a - w) * far, y + Math.sin(a - w) * 1.35 * far); g.lineTo(x + Math.cos(a + w) * far, y + Math.sin(a + w) * 1.35 * far); g.closePath(); } g.fill(); }
  function final(g, u, q) {
    const V = q.view, L = last(q), f0 = mid(q.face), W = V.W, H = V.H, cx = W / 2, cy = H * 0.44, Z = Math.min(2.5, W * 0.93 / q.face.w, H * 0.5 / q.face.h); if (u >= L.cut) return out(g, u - L.cut, q, L);
    const N = u >= L.c2 ? { t: L.c2, h: L.h2, dir: 'e', w: 'TAC', n: 1 } : u >= L.c1 ? { t: L.c1, h: L.h1, dir: 'd', w: 'TIC', n: 0 } : null, s = N ? u - N.t : 0, r = N ? Math.max(0, s - N.h) : 0, held = N && s < N.h - 1e-4, first = held && s < 2 * F - 1e-4 && !q.calm, hush = u >= L.c2 + L.h2 + 0.14, k = out3(u / 0.17), z = lerp(1, Z, back(u / 0.2, 1.2)), e = N ? WAY[N.dir] : null;
    let lost = 0; if (u > L.c1) lost += Math.min(u - L.c1, L.h1); if (u > L.c2) lost += Math.min(u - L.c2, L.h2); if (hush) lost += u - (L.c2 + L.h2 + 0.14);
    const A = N && !q.calm ? 17 * (held ? 1 : Math.exp(-r / 0.07) * Math.cos(r * 46)) : 0, side = N ? -1 : 1, act = { t: (q.at || 0) + u - lost, mood: N ? 'hurt' : 'rattled', moodT: N ? 0.06 + r : 0.2 + u, hurt: held ? 1 : N ? Math.max(0, 1 - r * 1.9) : 0, x: N ? W : 0, y: 0 };
    g.save(); if (k < 1 && q.under) q.under(g); g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); if (Math.abs(A) > 0.25) g.translate(e[0] * A, e[1] * A);
    /* the panel grows until there is nothing but it */
    const t = lerp(V.top, -40, k), b = lerp(V.desk, H + 40, k), p = poly([[-40, t - 14 * (1 - k)], [W + 40, t + 14 * (1 - k)], [W + 40, b - 12 * (1 - k)], [-40, b + 12 * (1 - k)]]); g.lineWidth = 12; g.strokeStyle = C.ink; g.stroke(p); g.save(); g.clip(p);
    g.fillStyle = first ? C.ink : C.cream; g.fillRect(-60, -60, W + 120, H + 120); if (!hush) focus(g, cx, cy, V, 46, 3 + (held ? 0 : Math.floor(u * 15) % 3), first ? C.cream : C.ink, 236); if (held) { blast(g, cx + e[0] * 40, cy + e[1] * 40, 340, e, 0.7, 17, 7 + N.n * 5, first ? C.cream : C.yellow, 8); }
    const x = lerp(f0.x, cx, k), y = lerp(f0.y, cy, k), bent = N ? (held ? 1 : swing(r, 4)) : 0;
    const V1 = { W, H, desk: H, dpr: V.dpr, reach: 250 }, f1 = { x: cx, y: cy, w: q.face.w * Z, h: q.face.h * Z }, paint = (o, rough) => { P = pad(P, W * V.dpr, H * V.dpr); const c = P.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, P.width, P.height); q.zoom(c, act, z, x, y); if (first) print(c); bend(o, V1, f1, N ? N.dir : 'd', bent, 58, 1, rough); };
    q.pics = q.pics || [{}, {}]; if (held) stand(g, V1, q.pics[N.n], first, (o) => paint(o, 1)); else { if (N) away(q.pics[N.n]); if (Math.abs(bent) < 0.012 && !A) q.zoom(g, act, z, x, y); else paint(g, q.rough || 1.5); }
    const edge = y + (V.desk - f0.y) * z; cut(g, poly([[-60, edge + 5], [W + 60, edge - 5], [W + 60, H + 90], [-60, H + 90]]), C.paper, 6);
    cross(g, u, L, V, cx, cy); g.restore();
    if (N && !hush) { const off = clamp((r - 0.08) / 0.1); if (off < 1) word(g, N.w, cx, H - 128, 158, e, held ? 1 : swing(r, 4), off, {}); }
    /* silence. One drop */
    if (hush) { const v = u - (L.c2 + L.h2 + 0.14), y0 = cy + 122, l = 16 + 60 * v; g.save(); g.translate(cx - 118, y0 + 88 + 420 * Math.max(0, v - 0.06) ** 2 * 3); g.rotate(Math.PI / 2); const m = 9 * clamp(v / 0.06); if (m > 1) { g.scale(m * (1 + l / 90), m); g.lineWidth = 4.8 / m; g.strokeStyle = C.ink; g.lineJoin = 'miter'; g.stroke(COMET); g.fillStyle = C.blue; g.fill(COMET); g.fillStyle = C.cream; g.fill(WINK); } g.restore(); }
    g.restore();
  }
  const arms = (V, cx, cy) => { const h = Math.min(V.W * 0.66, 300), v = h * 1.09; return [road([[cx - h, cy - v, 70], [cx - h * 0.4, cy - v * 0.44, 88], [cx + h * 0.36, cy + v * 0.34, 98], [cx + h, cy + v, 94]]), road([[cx + h, cy - v * 1.02, 72], [cx + h * 0.36, cy - v * 0.38, 92], [cx - h * 0.42, cy + v * 0.42, 100], [cx - h, cy + v * 0.97, 92]])]; };
  /* the two strokes: waiting in the corner, on their way, there */
  function cross(g, u, L, V, cx, cy) {
    const [A, B] = arms(V, cx, cy), one = (R, t, c, h, v, flip) => { if (u < t) { const from = v ? L.c1 + L.h1 : 0.16, w = clamp((u - from) / 0.12), n = Math.floor(u * 60), j = V.calm ? 0 : 2.4; if (w > 0) { g.save(); g.translate(noise1(n * 1.7, 3) * j, noise1(n * 1.7, 8) * j); stroke(g, R, -260, lerp(-20, 96, back(w)) + 10 * Math.sin(u * 9), { v, flip }); g.restore(); } } else { const k = clamp((u - t + F * 0.5) / (c - t)), r = Math.max(0, u - c - h), big = u < c + h ? 1.12 : 1 + 0.12 * swing(r, 3); stroke(g, R, lerp(-200, 26, k), lerp(120, R.S - 30, Math.pow(k, 0.9)), { v, flip, k: big, w: 6.5 }); if (u >= c + h && r < 0.5) { const e = R.at(R.S - 60); splash(g, e[0], e[1], v ? WAY.e : WAY.d, r, 13, 17, 31 + v, 0.5); } } };
    one(A, L.t1, L.c1, L.h1, 0, false); if (u >= L.c1 + L.h1) one(B, L.t2, L.c2, L.h2, 1, true);
  }
  /* The X was a cut: the picture falls into its four pieces. Behind it stands the word, and whoever sat there takes his leave the way only he does */
  function out(g, t, q, L) {
    const V = q.view, W = V.W, H = V.H, cx = W / 2, cy = H * 0.44, f = mid(q.face); if (!q.shot || q.shot.of !== L.cut) { const c = (q.shot = canvas(W * V.dpr, H * V.dpr)); c.of = L.cut; const y = c.getContext('2d'); y.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); final(y, L.cut - 1e-3, q); }
    g.save(); g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); const A = q.calm ? 0 : 14 * Math.exp(-t / 0.08) * Math.cos(t * 50); g.translate(0, A); g.fillStyle = C.yellow; g.fillRect(-40, -40, W + 80, H + 80); focus(g, cx, H * 0.5, V, 30, 21, C.ink, 200, 1.9); const pop = back((t - 0.02) / 0.14, 2.6), Y = H * 0.585, z = Math.min(182, W * 0.456, H * 0.25); if (t > 0.02) blast(g, cx, H * 0.47, W * 0.78 * pop, [0, -1], 0.12, 17, 5, C.cream, 7);
    if (t > 0.05) { const s = lerp(1.38, 1.22, clamp(t / 0.3)) * Math.min(1, H / 780); g.save(); g.beginPath(); g.rect(-40, -200, W + 80, Y + 200); g.clip(); q.zoom(g, { t: (q.at || 0) + L.cut + t, mood: 'dying', moodT: t - 0.05, hurt: 0, x: cx, y: 900 }, s, cx, Y - z * 0.36 - (V.desk - f.y) * s); g.restore(); }
    if (t > 0.03) { const k = back((t - 0.03) / 0.13, 2.4), j = t > 0.16 ? Math.exp(-(t - 0.16) / 0.1) * Math.sin((t - 0.16) * 40) * 0.05 : 0; [['G', -0.335], ['O', 0.03], ['!', 0.36]].forEach(([c, x], i) => say(g, c, cx + x * z * 2.05 * k, Y + [6, -4, -12][i], z * [1, 1.05, 1.08][i], { fill: C.yellow, rot: [-0.1, -0.03, 0.07][i] + j * (i - 1), sx: k * (1 + j), sy: k * (1 - j), out: z * 0.17, deep: [z * 0.05, z * 0.1] })); }
    const m = 1.09, l = [0, cy - cx * m], r = [W, cy - cx * m], bl = [0, cy + cx * m], br = [W, cy + cx * m], o = [cx, cy], PIECES = [[[[0, 0], [W, 0], r, o, l], 0, -1, -0.1], [[r, br, o], 1, 0.06, 0.3], [[l, o, bl], -1, -0.05, -0.34], [[bl, o, br, [W, H], [0, H]], 0.02, 1, 0.08]];
    if (t < 0.5) PIECES.forEach(([p, dx, dy, a]) => { const d = 24 * out3(t / 0.045) + 2600 * Math.max(0, t - 0.085) ** 2 + 240 * Math.max(0, t - 0.085), k = 1 + 0.5 * Math.max(0, t - 0.06), mx = p.reduce((s, q) => s + q[0], 0) / p.length, my = p.reduce((s, q) => s + q[1], 0) / p.length; g.save(); g.translate(mx + dx * d, my + dy * d + 300 * Math.max(0, t - 0.085) ** 2); g.rotate(a * (0.12 * out3(t / 0.045) + 5 * Math.max(0, t - 0.085))); g.scale(k, k); g.translate(-mx, -my); const e = poly(p); g.lineJoin = 'miter'; g.miterLimit = 3; g.fillStyle = g.strokeStyle = C.ink; g.save(); g.translate(5, 9); g.lineWidth = 16; g.stroke(e); g.fill(e); g.restore(); g.lineWidth = 17; g.stroke(e); g.strokeStyle = C.cream; g.lineWidth = 9; g.stroke(e); g.clip(e); g.drawImage(q.shot, 0, 0, q.shot.width, q.shot.height, 0, 0, W, H); g.restore(); });
    g.restore();
  }

  /* when the fight is over: gives all the canvases back */
  const free = (...L) => { L.forEach((q) => { if (q.plan) q.plan.blows.forEach(away); if (q.pics) q.pics.forEach((p) => away({ pic: p.pic })); if (q.shot) q.shot.width = 0; q.shot = q.pics = null; }); for (const c of [P, Q, Z]) if (c) c.width = c.height = 0; P = Q = Z = null; shelf.forEach((q) => { q.cv.width = 0; }); shelf.clear(); };

  BT.Strike = { C, strike, plan, final, last, tap, cues, lastCues, free, focus, X, O, say, cut, star, wind, stroke, road, splash, splat, blast, word, bend, poly, dice, wide, WAY, WORDS };
})(window.BT = window.BT || {});

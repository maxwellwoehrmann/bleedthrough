/* TIC TAC GO. BT.Strike: what GO! does to them, and the last blow. THE X'S DO IT THEMSELVES.

   Every X of the line tears itself off the paper and jumps in their face, where it stood on the page: hit, hit, .. That is INK, and it is counted on the way.
   The last one stays behind, takes its breath, and PRESS lands on it. Then it runs down the whole line, drags all of that ink after it, round the corner, and through
   the X's on the face, the way the line lay on the page: a row from the side, a column from above, a diagonal as a diagonal. That is INK x PRESS, and it is three in a row.

   strike(g, u, q)             paints all of it, on top of everything, u seconds after GO!: the X's of the lines are its own from then on. A picture is a function of u and q and of nothing else. Screen pixels
        q = { lines: [{ cells: [{ x, y, z }, ..] in their order on the page, dir: 'h' 'v' 'd' (down to the right) 'a' (up to the right), len, ink, press }, ..], link: 0 1 2 .., tier: 0..5, more: true if another link follows, turn: how many GO!s there have been (rows come from the left and from the right in turns), face: { x, y, w, h }, W, H, deskY }
        a cell may say { ink } of its own, else a line's ink is shared out, and { v: 0..4 } which hand wrote it.   steps: [{ ink: 20 } | { press: 2 } | { times: 2 }, .. each with x, y: where the knickknack lies]: they land one after the other on the one who is left, and he grows
   strike.back(g, u, q)        between the room and whoever sits in it: what the blow does to the air
   strike.person(g, u, q, paint)   whoever sits there. paint(g) draws them as always. They are dented, pushed and shaken here
   strike.them(u, q)           { mood, moodT, hurt, look: [x, y] } what they feel
   strike.story(u, q)          seconds that have passed for them and for the room: it stands still while a blow lands
   strike.camera(u, q)         { x, y, k, dx, dy }: come closer to x, y by k, and move by dx, dy
   strike.left(u, q, cell)     1: this X has left its square, which is soaked from now on       strike.swept(u, q, cell) the stroke has come by here: an O is gone
   strike.taken(u, q)          0..1 how far the bar has given way
   strike.time(q)              { hits: [..], blow, back, next, end } when what happens. back: X's may come back on the page, next: they may go off
   strike.beats(q)             [{ t, sfx, vol, pitch, buzz }, ..] what is heard and felt

   final(g, u, q)              the last blow, with the same helpers: final.back, .person, .them, .story, .camera, .beats, .time. q = { face (with eyes: how high they are; without it a guess), W, H, deskY, one, two (when the strokes fall) }. final.tap(u, q) lets a finger bring the next one forward
                               final.hop, .hand, .gone: the page jumps, their hand lets go of it, they are gone

   Everything is flat and cut: blue, a black contour that swells on the shadow side, one hard darker shape, hard gleams. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, noise1, sample, normals, rnd } = BT.Ink;
  const C = { ink: '#120e18', blue: '#1729b4', deep: '#0b1470', lit: '#4a63f2', cream: '#fffaf0', yellow: '#ffc914' };
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, outQ = (t, p = 3) => 1 - Math.pow(1 - clamp(t), p), inQ = (t, p = 3) => Math.pow(clamp(t), p);
  const SH = [Math.cos(0.95), Math.sin(0.95)];      // where the shadow falls

  // ================================================================ THE KNIFE: shapes that are made anew for every picture
  const trace = (g, P) => { g.beginPath(); for (const p of P) g.lineTo(p[0], p[1]); g.closePath(); };
  const area = (P) => { let s = 0; for (let i = 0, n = P.length; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  /* how heavy the contour is where the edge looks to nx, ny */
  const weight = (nx, ny, thin, thick) => lerp(thin, thick, Math.pow(clamp((nx * SH[0] + ny * SH[1]) * 0.5 + 0.5), 1.5));
  function rim(P, thin, thick) {
    const n = P.length, o = area(P) < 0 ? -1 : 1, R = new Array(n); for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[(i + 1) % n]; let x = b[0] - a[0], y = b[1] - a[1]; const l = Math.hypot(x, y) || 1, nx = y / l * o, ny = -x / l * o, w = weight(nx, ny, thin, thick); R[i] = [P[i][0] + nx * w, P[i][1] + ny * w]; } return R;
  }
  /* a closed shape out of dense points */
  function cut(g, P, fill, thin = 1.4, thick = 4.4, ink = C.ink) { if (thick > 0) { trace(g, rim(P, thin, thick)); g.fillStyle = ink; g.fill(); } trace(g, P); g.fillStyle = fill; g.fill(); }
  /* a sliver: pointed at both ends, widest at m */
  function sliver(g, x0, y0, x1, y1, w, col, m = 0.35, bow = 0) { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, cx = x0 + dx * m + nx * bow, cy = y0 + dy * m + ny * bow; g.fillStyle = col; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx + nx * w, cy + ny * w, x1, y1); g.quadraticCurveTo(cx - nx * w, cy - ny * w, x0, y0); g.fill(); }
  /* a splinter along points [x, y]: pointed at both ends, contour and all */
  function splinter(g, P, w, thin, thick, col = C.blue) { const S = P.map((p) => [p[0], p[1], 0]), N = normals(S, false), n = P.length - 1, side = (f, W) => { const A = [], B = []; for (let i = 0; i <= n; i++) { const v = i / n, h = Math.pow(Math.sin(Math.PI * Math.pow(v, 0.7)), 0.85), a = h * (w / 2 + (W ? weight(N[i][0], N[i][1], thin, thick) : 0)), b = h * (w / 2 + (W ? weight(-N[i][0], -N[i][1], thin, thick) : 0)); A.push([S[i][0] + N[i][0] * a, S[i][1] + N[i][1] * a]); B.push([S[i][0] - N[i][0] * b, S[i][1] - N[i][1] * b]); } return A.concat(B.reverse()); }; trace(g, side(1, true)); g.fillStyle = C.ink; g.fill(); trace(g, side(1, false)); g.fillStyle = col; g.fill(); }
  /* a drop that has been cut out of something: round in front, a point behind. a: where it is flying */
  function shard(g, x, y, r, a, long, o = {}) {
    const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [x + c * u * r - s * v * r, y + s * u * r + c * v * r], P = [], n = 7; for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + Math.PI * i / n; P.push(q(Math.cos(t) * 0.95, Math.sin(t) * 0.72)); } P.push(q(-long * 0.42, 0.42 + (o.bend || 0) * 0.3), q(-long, (o.bend || 0)), q(-long * 0.42, -0.42 + (o.bend || 0) * 0.3));
    cut(g, P, o.col || C.blue, o.thin === undefined ? Math.min(1.3, r * 0.2) : o.thin, o.thick === undefined ? Math.min(3.6, 0.8 + r * 0.32) : o.thick); if (r > 6 && !o.flat) { const p = q(0.35, -0.34), e = q(-0.5, -0.3); sliver(g, p[0], p[1], e[0], e[1], r * 0.13, C.cream, 0.3); }
  }
  /* a star with n points, longer to where it is flying (a): a splash, or what a blow does to the air. The valleys are round, the points are not */
  function star(x, y, r, n, seed, o = {}) {
    const R = rnd(seed), P = [], a = o.a || 0, far = o.far || 0, deep = o.deep || 0.48, tips = []; for (let i = 0; i < n; i++) { const t = (i + 0.5 + (R() - 0.5) * 0.55) / n * TAU, along = Math.max(0, Math.cos(t)); tips.push([t, r * (0.62 + 0.72 * Math.pow(R(), 1.6) + far * Math.pow(along, 2.4) * (0.45 + 0.8 * R()))]); }
    for (let i = 0; i < n; i++) { const p = tips[i], b = tips[(i + 1) % n], t1 = b[0] + (i === n - 1 ? TAU : 0), m = (p[0] + t1) / 2, v = r * deep * (0.85 + 0.3 * R()), A = [Math.cos(a + p[0]) * p[1], Math.sin(a + p[0]) * p[1]], B = [Math.cos(a + t1) * b[1], Math.sin(a + t1) * b[1]], V = [Math.cos(a + m) * v, Math.sin(a + m) * v]; for (let k = 0; k < 7; k++) { const u = k / 7, w = 1 - u, z = 1.5; const cx = V[0] * z - (A[0] + B[0]) * (z - 1) / 2, cy = V[1] * z - (A[1] + B[1]) * (z - 1) / 2; P.push([x + w * w * A[0] + 2 * w * u * cx + u * u * B[0], y + w * w * A[1] + 2 * w * u * cy + u * u * B[1]]); } } return P;
  }
  const shrink = (P, x, y, k, dx = 0, dy = 0) => P.map((p) => [x + (p[0] - x) * k + dx, y + (p[1] - y) * k + dy]);
  /* ink that lands: the star in blue, a hard darker shape in it, two gleams */
  function splash(g, x, y, r, a, seed, o = {}) { const P = star(x, y, r, o.n || 11, seed, { a, far: o.far === undefined ? 1 : o.far, deep: 0.52 }), w = Math.min(1, r / 40); cut(g, P, C.blue, 1.2 * w + 0.4, 5 * w + 0.6); if (r > 14) { g.save(); trace(g, P); g.clip(); trace(g, shrink(P, x, y, 0.74, r * 0.2, r * 0.26)); g.fillStyle = C.deep; g.fill(); trace(g, shrink(P, x, y, 0.62, -r * 0.05, -r * 0.03)); g.fillStyle = C.blue; g.fill(); g.restore(); } }

  // ================================================================ THE X. It is a mark, and it is somebody: two arms, two legs, no face
  /* z: the side of its square. face: where its head would be (up). arms, legs: how far they are from there, in radians. al, ll: how long. ab, lb: how bent. sq: pressed together along `face`. v: which hand wrote it. k: 0..1 as far as it is written */
  const HAND = [[0, 0, 0, 0, 0], [0.05, -0.04, 0.03, -0.05, 1], [-0.06, 0.03, -0.03, 0.05, -1], [0.03, 0.06, 0.05, -0.02, 0.5], [-0.03, -0.05, -0.06, 0.02, -0.6]];
  const REST = { face: -Math.PI / 2, arms: 0.76, legs: 2.42, al: 1, ll: 1, ab: 0, lb: 0, sq: 1, fat: 1, rot: 0 };
  function X(g, x, y, z, o = {}) {
    const q = { ...REST, ...o }, h = HAND[(q.v || 0) % 5], k = q.k === undefined ? 1 : q.k, c = Math.cos(q.face + Math.PI / 2 + q.rot), s = Math.sin(q.face + Math.PI / 2 + q.rot), u = z / 100, wide = 1 + (1 - q.sq) * 0.75;
    const at = (px, py) => { px *= wide; py *= q.sq; return [x + (px * c - py * s) * u, y + (px * s + py * c) * u]; };
    /* a limb seen from the middle: its end, and the place half way that bends out */
    const end = (t, l, b, off) => { const a = -Math.PI / 2 + t + off, L = 54 * l; return [[Math.cos(a) * L, Math.sin(a) * L], [Math.cos(a) * L * 0.5 - Math.sin(a) * b * 30, Math.sin(a) * L * 0.5 + Math.cos(a) * b * 30]]; };
    const la = end(-q.arms, q.al, -q.ab, h[0]), ra = end(q.arms, q.al * 1.02, q.ab, h[1]), ll = end(-q.legs, q.ll * 1.03, -q.lb, h[2]), rl = end(q.legs, q.ll, q.lb, h[3]), bow = h[4] * 2;
    const W = [19.5, 17, 14.5, 17.5, 2.2].map((w) => w * q.fat), pull = (A, B, turn) => [[...A[0], W[0]], [...A[1], W[1]], [bow * turn, 0, W[2]], [B[1][0] * 0.96, B[1][1] * 0.96, W[3]], [lerp(B[1][0], B[0][0], 0.62), lerp(B[1][1], B[0][1], 0.62), W[3] * 0.8], [B[0][0] * 1.08, B[0][1] * 1.08, W[4]]].map((p) => { const r = at(p[0], p[1]); return { x: r[0], y: r[1], w: p[2] * u }; });
    const two = [pull(la, rl, 1), pull(ra, ll, -1)], t = [clamp(k * 2), clamp(k * 2 - 1)], thin = Math.max(0.8, 2 * u), thick = Math.max(1.6, 6 * u), done = [];
    two.forEach((p, i) => { if (t[i] <= 0) return; let S = sample(p, false, Math.max(1.4, 4 * u)); if (t[i] < 1) S = S.slice(0, Math.max(3, Math.ceil(S.length * t[i]))); const N = normals(S, false), n = S.length, L = [], R = []; for (let j = 0; j < n; j++) { const e = S[j][2] / 2, d = j === 0 ? 0.32 : 0, tx = -N[0][1], ty = N[0][0]; L.push([S[j][0] + N[j][0] * e - tx * e * d, S[j][1] + N[j][1] * e - ty * e * d]); R.push([S[j][0] - N[j][0] * e + tx * e * d, S[j][1] - N[j][1] * e + ty * e * d]); } const e = S[n - 1], tip = t[i] < 1 ? e[2] * 0.3 : 5 * u; done.push({ S, N, L, R, P: L.concat([[e[0] - N[n - 1][1] * tip, e[1] + N[n - 1][0] * tip]], R.slice().reverse()) }); });
    done.forEach((d) => { trace(g, rim(d.P, thin, thick)); g.fillStyle = q.ink || C.ink; g.fill(); });
    done.forEach((d, i) => {
      if (i) { trace(g, rim(d.P, thin * 0.8, thick * 0.62)); g.fillStyle = q.ink || C.ink; g.fill(); } trace(g, d.P); g.fillStyle = q.col || C.blue; g.fill(); if (q.flat) return;
      /* the hard darker shape: down the side that looks away from the light, and it runs out in a point */
      const { S, N } = d, n = S.length, m = n >> 1, side = N[m][0] * SH[0] + N[m][1] * SH[1] > 0 ? 1 : -1, B = [], A = []; for (let j = Math.round(n * 0.1); j < n; j++) { const e = S[j][2] / 2, v = j / (n - 1), f = 1 - 0.82 * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.8)), 0.7) * (v > 0.44 && v < 0.5 ? 0.45 : 1) - (z > 150 && v > 0.52 && v < 0.93 ? 0.2 * Math.pow((v * 9.5) % 1, 1.7) : 0); A.push([S[j][0] + N[j][0] * e * side, S[j][1] + N[j][1] * e * side]); B.push([S[j][0] + N[j][0] * e * f * side, S[j][1] + N[j][1] * e * f * side]); } if (A.length > 2) { trace(g, A.concat(B.reverse())); g.fillStyle = C.deep; g.fill(); }
      const G = (a, b, f, w) => { const i0 = Math.round((n - 1) * a), i1 = Math.round((n - 1) * b), p = S[i0], r = S[i1]; if (!p || !r || i1 >= n) return; const e = -side * f; sliver(g, p[0] + N[i0][0] * p[2] / 2 * e, p[1] + N[i0][1] * p[2] / 2 * e, r[0] + N[i1][0] * r[2] / 2 * e, r[1] + N[i1][1] * r[2] / 2 * e, w * u, C.cream, 0.3); };
      if (z > 26) { G(0.06, 0.33, 0.42, 2.1); if (z > 60) G(0.38, 0.43, 0.46, 1.5); }
    });
  }

  // ================================================================ THE STROKE: what the last one drags after it
  /* a way: dense points, how far along each of them is */
  function way(K) { const Q = sample(K.map((p) => ({ x: p[0], y: p[1], w: 0, c: !!p[2] })), false, 5), S = [0]; for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); return { Q, S, len: S[S.length - 1] }; }
  function on(w, s) { const { Q, S } = w; let a = 0, b = S.length - 1; if (s <= 0) { const p = Q[0], r = Q[1], l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1, x = (r[0] - p[0]) / l, y = (r[1] - p[1]) / l; return [p[0] + x * s, p[1] + y * s, x, y]; } if (s >= S[b]) { const p = Q[b], r = Q[b - 1], l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1, x = (p[0] - r[0]) / l, y = (p[1] - r[1]) / l; return [p[0] + x * (s - S[b]), p[1] + y * (s - S[b]), x, y]; } while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const u = (s - S[a]) / (S[b] - S[a] || 1), i0 = Math.max(0, a - 1), i1 = Math.min(Q.length - 1, b + 1), dx = Q[i1][0] - Q[i0][0], dy = Q[i1][1] - Q[i0][1], l = Math.hypot(dx, dy) || 1; return [lerp(Q[a][0], Q[b][0], u), lerp(Q[a][1], Q[b][1], u), dx / l, dy / l]; }
  const near = (w, x, y, from = 0) => { let best = 1e9, s = 0; w.Q.forEach((p, i) => { if (w.S[i] < from) return; const d = Math.hypot(p[0] - x, p[1] - y); if (d < best) { best = d; s = w.S[i]; } }); return s; };
  /* from s0 to s1 on the way w. W(s): how wide. The tail runs out into a point and into splinters, the head is cut off flat (somebody is there), or flung: o.flung */
  function stroke(g, w, s0, s1, W, seed, o = {}) {
    const len = s1 - s0; if (len < 6) return; const n = Math.max(8, Math.min(120, Math.round(len / 7))), wide = Math.max(W(s1), W(lerp(s0, s1, 0.5))), tl = Math.min(len * 0.72, wide * 3.6), L = [], R = [], M = [], k = clamp(wide / 60, 0.45, 1.5), thin = 1.5 * k + 0.3, thick = 6.4 * k;
    /* the splinters first: hairs of the brush that go their own way */
    const Z = rnd(seed + 5), hairs = o.hairs === undefined ? 4 : o.hairs; if (len > wide * 1.4) for (let i = 0; i < hairs; i++) { const side = i % 2 ? 1 : -1, off = side * (0.56 + 0.12 * Z() + (i > 1 ? 0.13 : 0)), a = s0 + len * (i > 1 ? 0.3 + 0.3 * Z() : 0.03 + 0.12 * Z()), b = Math.min(s1, a + Math.min(len * (0.24 + 0.24 * Z()), wide * 4)), P = [], m = 12; for (let j = 0; j <= m; j++) { const s = lerp(a, b, j / m), p = on(w, s), d = off * W(s) * lerp(0.55, 1, smooth(0, tl, s - s0)); P.push([p[0] - p[3] * d, p[1] + p[2] * d]); } splinter(g, P, wide * (0.07 + 0.05 * Z()), thin * 0.9, thick * 0.6); }
    for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n), p = on(w, s), e = W(s) / 2 * Math.pow(smooth(-tl * 0.12, tl, s - s0), 0.85) * (i ? 1 : 0.02), f = 1.25 / wide, a = e * (1 + 0.13 * noise1(s * f * 0.7, seed) + 0.05 * noise1(s * f * 2.1, seed + 2)), b = e * (1 + 0.13 * noise1(s * f * 0.6, seed + 9) + 0.05 * noise1(s * f * 1.9, seed + 11)); M.push([p[0], p[1], p[2], p[3], a, b, s]); L.push([p[0] + p[3] * a, p[1] - p[2] * a]); R.push([p[0] - p[3] * b, p[1] + p[2] * b]); }
    /* a flung end: the ink goes on in points */
    const T = []; if (o.flung) { const e = M[n], N = o.teeth || 5, F = rnd(seed + 3); for (let i = 0; i <= N * 2; i++) { const v = lerp(e[4], -e[5], i / (N * 2)), l = i % 2 ? (0.5 + 1.5 * F()) * W(s1) * o.flung : (0.05 + 0.22 * F()) * W(s1) * o.flung; T.push([e[0] + e[2] * l + e[3] * v, e[1] + e[3] * l - e[2] * v]); } }
    cut(g, L.concat(T, R.slice().reverse()), C.blue, thin, thick);
    /* the hard darker shape, on whichever side looks away from the light just there, with teeth */
    for (const side of [1, -1]) { const A = [], B = []; for (let i = 0; i <= n; i++) { const m = M[i], nx = side > 0 ? m[3] : -m[3], ny = side > 0 ? -m[2] : m[2], e = side > 0 ? m[4] : m[5], dark = clamp((nx * SH[0] + ny * SH[1]) * 2.2), sw = ((m[6] * 0.9 / (wide * 1.15) + (side > 0 ? 0 : 0.4)) % 1 + 1) % 1, f = 1 - dark * (0.36 + 0.5 * Math.pow(sw, 2.2) * (o.teethless ? 0 : 1)); A.push([m[0] + nx * e, m[1] + ny * e]); B.push([m[0] + nx * e * f, m[1] + ny * e * f]); } trace(g, A.concat(B.reverse())); g.fillStyle = C.deep; g.fill(); }
    /* gleams on the other one */
    for (const [a, b, f, h] of [[0.34, 0.62, 0.62, 0.052], [0.66, 0.74, 0.66, 0.045], [0.8, 0.96, 0.58, 0.05]]) { const i0 = Math.round(n * a), i1 = Math.round(n * b), m = M[Math.round((i0 + i1) / 2)], side = m[3] * SH[0] - m[2] * SH[1] > 0 ? -1 : 1, J = [], K = []; for (let i = i0; i <= i1; i++) { const p = M[i], v = (i - i0) / Math.max(1, i1 - i0), e = side > 0 ? p[4] : p[5], h2 = Math.sin(Math.PI * Math.pow(v, 0.7)) * wide * h * 0.62, d = W(p[6]) / 2 * Math.pow(smooth(-tl * 0.12, tl, p[6] - s0), 0.85) * f; J.push([p[0] + p[3] * (d + h2) * side, p[1] - p[2] * (d + h2) * side]); K.push([p[0] + p[3] * (d - h2) * side, p[1] - p[2] * (d - h2) * side]); } if (J.length > 2) { trace(g, J.concat(K.reverse())); g.fillStyle = C.cream; g.fill(); } }
  }

  // ================================================================ WHAT BOTH OF THEM NEED
  /* letters from the cover: cut out as well, heavier below and to the right */
  function say(g, str, x, y, z, o = {}) {
    str = String(str); g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.k !== undefined) g.scale(o.k, o.ky || o.k); g.font = `${Math.round(z)}px Display`; g.textAlign = o.align || 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'miter'; g.miterLimit = 2.2; const d = z * 0.36, w = Math.max(3, z * 0.1);
    g.strokeStyle = g.fillStyle = C.ink; g.lineWidth = w * 1.5; g.strokeText(str, 0, d); g.lineWidth = w * 1.7; g.strokeText(str, w * 0.42, d + w * 0.62); g.fillStyle = o.col || C.yellow; g.fillText(str, 0, d); g.restore();
  }
  /* a spring that has been hit: at once at its furthest, then back and a little beyond */
  const ring = (t, stiff = 20, damp = 9) => (t < 0 ? 0 : Math.exp(-damp * t) * Math.cos(stiff * t));
  /* seconds that have gone by if the clock stands still for n seconds at every stop [at, n] */
  const told = (u, stops) => { let t = u; for (const [at, n] of stops) if (u > at) t -= Math.min(n, u - at); return t; };
  const stopped = (u, stops) => stops.find(([at, n]) => u >= at && u < at + n);
  /* whoever has been hit. D: { x, y where, a from where, push px, squash 0..1 how much they give way there, wide px how much of them, far px how deep they are, floor: where their desk begins }. First they are painted on a sheet, then the sheet is
     drawn in thin strips along the blow: where it lands they are pressed together against the far side, above and below they come after */
  let sheets = null; const canvas = BT.Ink.canvas;
  function dented(g, paint, D) {
    const cv = g.canvas, W = cv.width, m = g.getTransform(), d = Math.hypot(m.a, m.b) || 1, low = Math.min(cv.height, Math.ceil((m.b * D.x + m.d * D.floor + m.f + 60) / 128) * 128); if (!sheets || sheets[0].width !== W || sheets[0].height < low || sheets[0].height > low + 512) { const q = Math.ceil(Math.hypot(W, low)); if (sheets) BT.Ink.drop(...sheets); sheets = [canvas(W, low), canvas(q, q), canvas(q, q)]; } const H = sheets[0].height;      /* only as far down as their desk */
    const [A, B, E] = sheets, n = A.getContext('2d'); n.setTransform(1, 0, 0, 1, 0, 0); n.clearRect(0, 0, W, H); n.setTransform(m); paint(n);
    const b = B.getContext('2d'), e = E.getContext('2d'), N = B.width, h = N / 2, px = D.x * m.a + D.y * m.c + m.e, py = D.x * m.b + D.y * m.d + m.f;
    b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, N, N); b.imageSmoothingQuality = 'high'; b.translate(h, h); b.rotate(-D.a); b.translate(-px, -py); b.drawImage(A, 0, 0); e.setTransform(1, 0, 0, 1, 0, 0); e.clearRect(0, 0, N, N);
    const wide = D.wide * d, far = D.far * d, push = D.push * d, edge = Math.min(h, Math.ceil(wide * 2.2)), y0 = Math.floor(h - edge), y1 = Math.ceil(h + edge), lay = (y, t) => { const v = (y + t / 2 - h) / wide, k = Math.exp(-v * v), sx = 1 - D.squash * k; e.drawImage(B, 0, y, N, t, h + far - (h + far) * sx + push * (0.3 + 0.7 * k), y, N * sx, t); };
    if (y0 > 0) lay(0, y0); for (let y = y0; y < y1; y++) lay(y, 1); if (y1 < N) lay(y1, N - y1);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.translate(px, py); g.rotate(D.a); g.translate(-h, -h); g.imageSmoothingQuality = 'high'; g.drawImage(E, 0, 0); g.restore();
  }

  // ================================================================ GO!
  const ANG = { h: 0, v: Math.PI / 2, d: Math.PI / 4, a: Math.PI * 0.75 }, plans = new WeakMap(), key = (c) => Math.round(c.x) + ',' + Math.round(c.y);
  function plan(q) {
    let p = plans.get(q); if (p) return p; p = {}; plans.set(q, p); const F = q.face, link = q.link || 0, tier = clamp(q.tier || 0, 0, 5), W = q.W, H = q.H, fast = 1 / (1 + 0.24 * Math.min(4, link)), all = q.lines.flatMap((l) => l.cells), xs = all.map((c) => c.x), ys = all.map((c) => c.y), z = all[0].z;
    /* the page on the face: the same places, only smaller */
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = Math.min(F.w * 0.94 / Math.max(x1 - x0, z), F.h * 0.8 / Math.max(y1 - y0, z)), spot = (c) => ({ x: F.x + (c.x - (x0 + x1) / 2) * k, y: F.y + (c.y - (y0 + y1) / 2) * k }), zs = Math.min(z * k * 1.12, F.w * (q.lines.length > 1 ? 0.4 : 0.46));
    const times = q.lines.reduce((a, l) => a + (l.press || 1), 0), many = Math.max(...q.lines.map((l) => l.cells.length)), ready = link ? 0.03 : 0.1, fly = 0.09 * fast, jabs = [], seen = new Map(), lines = []; let t = ready, n = 0;
    q.lines.forEach((l, i) => { const flip = l.dir === 'h' && (link + (q.turn || 0)) % 2 === 1, a = ANG[l.dir] + (flip ? Math.PI : 0), M = l.dir === 'a' || flip ? l.cells.slice().reverse() : l.cells.slice(), even = (l.ink || l.cells.length * 10) / l.cells.length, ink = (c) => (c.ink === undefined ? even : c.ink); lines.push({ l, a, M, ink, i, run: M[M.length - 1] }); });
    const most = Math.max(...lines.map((l) => l.M.length)); for (let j = 0; j < most - 1; j++) lines.forEach((l) => { const c = l.M[j]; if (j >= l.M.length - 1) return; const h = key(c); if (seen.has(h)) { seen.get(h).ink += l.ink(c); return; } if (lines.some((o) => o !== l && key(o.run) === h)) return; const b = { c, a: l.a, line: l, ink: l.ink(c), t0: t, t1: t + fly, to: spot(c), n: n++, v: born(c) }; seen.set(h, b); jabs.push(b); t += 0.088 * fast * Math.max(0.5, 1 - 0.06 * n); });
    const last = jabs.length ? jabs[jabs.length - 1].t1 : ready, breath = link ? [0.04, 0.05, 0.12, 0.125, 0.13, 0.14][Math.round(tier)] : [0.05, 0.08, 0.2, 0.3, 0.42, 0.58][Math.round(tier)], more = q.steps || [], pace = 0.19 / (1 + 0.1 * more.length) * fast, slam = last + breath * 0.42, steps = more.map((e, i) => ({ ...e, t: slam + pace * (i + 1) })), go = last + breath + pace * more.length + (more.length && breath < 0.12 ? 0.08 : 0); let at = go;
    lines.forEach((l, i) => {
      const c = l.run, e = l.M[0], S0 = l.M.map(spot), mid = { x: (S0[0].x + S0[S0.length - 1].x) / 2, y: (S0[0].y + S0[S0.length - 1].y) / 2 }, A = [Math.cos(l.a), Math.sin(l.a)], len = l.M.length, P = (d, off = 0) => [mid.x + A[0] * d - A[1] * off, mid.y + A[1] * d + A[0] * off], half = Math.abs(A[0]) * F.w * 0.5 + Math.abs(A[1]) * F.h * 0.5; let K;
      const dx = e.x - c.x, dy = e.y - c.y, dl = Math.hypot(dx, dy) || 1, out = [e.x + dx / dl * z * 0.5, e.y + dy / dl * z * 0.5];
      const slim = F.w * 0.1 + 5 * tier; if (l.l.dir === 'h') { const left = A[0] > 0, m = left ? W * 0.07 - slim : W * 0.93 + slim, s = left ? 1 : -1; K = [[c.x, c.y], [e.x, e.y], [lerp(out[0], m, 0.75), out[1] - z * 0.18], [m, lerp(out[1], mid.y, 0.4)], [m + s * W * 0.012, lerp(out[1], mid.y, 0.74)], [m + s * W * 0.09, mid.y + 6]]; }
      else if (l.l.dir === 'v') { const s = c.x > W * 0.5 + 4 ? 1 : c.x < W * 0.5 - 4 ? -1 : 1, m = W * 0.5 + s * W * 0.43; K = [[c.x, c.y], [e.x, e.y], [lerp(out[0], m, 0.55), out[1] - z * 0.3], [m, lerp(out[1], mid.y, 0.5)], [m, mid.y - half * 1.2], [lerp(m, mid.x, 0.45), Math.min(-70, mid.y - half * 3)], [mid.x, Math.min(-30, mid.y - half * 2.4)]]; }
      else { const s = A[0] > 0 ? -1 : 1, m = W * 0.5 + s * W * 0.53, far = half + Math.min(mid.x, W - mid.x) * 1.15; K = [[c.x, c.y], [e.x, e.y], [lerp(out[0], m, 0.8), out[1] - z * 0.3], [m + s * W * 0.03, lerp(out[1], mid.y, 0.5)], [m + s * W * 0.12, mid.y - half * 0.6], P(-far)]; }
      K.push(P(-half * 0.62), P(0), P(half), P(half * 2 + W)); const w = way(K), sB = near(w, e.x, e.y), sM = near(w, mid.x, mid.y, sB + 40), xz = Math.min(W * 0.315, F.w * (0.84 + 0.04 * tier) * (1 + 0.06 * Math.min(3, link))), sC = sM - half * 0.54 - xz * (0.34 + (Math.abs(Math.sin(l.a * 2)) > 0.5 ? 0.12 : 0)), big = F.w * (0.32 + 0.1 * (len - 3) + 0.077 * tier) * (1 + 0.1 * Math.min(3, link)), run = (0.05 + 0.02 * len) * fast, whip = 0.09 * fast, hit = at + run + whip;
      Object.assign(l, { w, sB, sM, sC, half, mid, wide: Math.min(big, W * 0.29), xz, stop_at: l.l.dir === 'v' ? near(w, mid.x, (q.deskY || H * 0.4) + z * 0.18, sM) : 0, t0: at, t1: at + run, hit, len, seed: 11 + i * 37 + link * 5 + Math.round(c.x), zc: c.z, before: i }); at = hit + 0.15 / (1 + 0.22 * Math.max(0, lines.length - 2)) - run - whip;
    });
    const stops = [], S = []; let lag = 0; lines.forEach((l, i) => { const end = i === lines.length - 1, n = end ? 0.06 + 0.017 * tier : 0.055 / (1 + 0.15 * Math.max(0, lines.length - 2)); stops.push([l.hit + lag, n]); S.push(l.hit + lag); lag += n; });
    const L = lines[lines.length - 1], wipe = 0.085, wet = q.more ? 0.06 : 0.17 + 0.032 * tier, gone = q.more ? 0.1 : 0.13, quiet = q.more ? 0.02 : 0.07 + 0.05 * tier, total = (lines.reduce((a, l) => a + (l.l.ink || l.len * 10), 0) + more.reduce((a, e) => a + (e.ink || 0), 0)) * more.reduce((a, e) => (a + (e.press || 0)) * (e.times || 1), times);
    return Object.assign(p, { floor: q.deskY || H * 0.4, slam, steps, long: breath > 0.12 || steps.length > 0, q, F, W, H, z, zs, link, tier, fast, jabs, lines, last, go, breath, times, ready, stops, hits: S, L, hit: L.hit, wipe, dry: L.hit + wipe + wet, gone, over: L.hit + wipe + wet + gone, end: L.hit + wipe + wet + gone + quiet + lag, back: S[S.length - 1] + stops[stops.length - 1][1] + 0.05, next: S[S.length - 1] + stops[stops.length - 1][1] + 0.05 + 0.15 * fast, lag, total: q.total === undefined ? total : q.total, many, num: { x: W / 2, y: (q.deskY || H * 0.4) + 2, k: W / 390 * clamp((q.deskY || 334) / 334, 0.66, 1) } });
  }
  /* which hand wrote the X that stands there. The board has to use the same one */
  const born = (v) => (v.v === undefined ? Math.abs(Math.round(v.x) * 7 + Math.round(v.y) * 3) % 5 : v.v);

  /* the one who is left. Where he is, how he holds himself, and how long the stroke is behind him */
  function runner(p, l, T) {
    const { w } = l, R = { on: true, s: 0, tail: 0 }, k1 = clamp((T - l.t0) / (l.t1 - l.t0)), k2 = clamp((T - l.t1) / (l.hit - l.t1)), z = l.zc, full = l.xz;
    if (T < l.t0) { R.on = false; return R; } const reach = 170 * p.W / 390 + 26 * l.len + 24 * p.tier, tail1 = Math.max(l.sC - reach, l.sB + z * 0.9);
    if (T < l.t1) { R.s = l.sB * Math.pow(k1, 1.5); R.z = z * lerp(1, 1.12, k1); R.W = lerp(z * 0.16, z * 0.34, k1); R.tail = 0; }
    else if (T < l.hit) { R.s = lerp(l.sB, l.sC, Math.pow(k2, 1.12)); R.z = lerp(z * 1.12, full, smooth(0, 0.9, k2)); R.W = lerp(z * 0.34, l.wide, smooth(0.1, 1, k2)); R.tail = lerp(0, tail1, smooth(0.05, 1, k2)); }
    else { const k = clamp((T - l.hit) / p.wipe), gone = clamp((T - (p.over - p.gone)) / p.gone), far = l.stop_at || l.sM + l.half + p.W * 0.95; R.s = lerp(l.sC, far, Math.pow(k, 0.92)); R.z = full * lerp(1, 1.2, k); R.W = l.wide * lerp(1.08, 0.9, smooth(p.wipe, p.dry - l.hit, T - l.hit)) * lerp(1, 0.55, gone); R.tail = lerp(lerp(tail1, Math.max(tail1, l.sM - l.half * 1.55), smooth(0, 1, k)), far + (l.stop_at ? 0 : 30), Math.pow(gone, 1.8)); if (gone >= 1) R.on = false; } return R;
  }
  /* a strong wind out of one direction: thin wedges */
  function rays(g, x, y, a, R, n, seed, col, w0, o = {}) { const Z = rnd(seed), c = Math.cos(a), s = Math.sin(a); g.fillStyle = col; for (let i = 0; i < n; i++) { const t = (i + 0.5 + (Z() - 0.5) * 0.7) / n * TAU, w = w0 * (0.35 + 1.5 * Math.pow(Z(), 1.5)) / R, r = (o.free || 90) * (0.8 + 0.75 * Z()) * (1 + 0.55 * Math.abs(Math.cos(t))) * (1 + (o.drift || 0)), q = (v, l) => { const e = Math.cos(v) * l, f = Math.sin(v) * l; return [x + c * e - s * f, y + s * e + c * f]; }, A = q(t - w, R), B = q(t, r), D = q(t + w, R); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(D[0], D[1]); g.fill(); } }
  /* everything that flies on after a blow: it stands in the air as long as the clock does */
  function spray(g, x, y, a, t, n, r, v, seed, o = {}) {
    const Z = rnd(seed), life = o.life || 0.42, cone = o.cone || 1.5; for (let i = 0; i < n; i++) { const back = Z() < (o.back || 0), b = a + ((i + 0.5 + (Z() - 0.5) * 0.7) / n - 0.5) * cone + (back ? Math.PI * 0.62 * (i % 2 ? 1 : -1) : 0), v0 = v * (0.4 + 0.9 * Z()) * (back ? 0.5 : 1), size = r * (0.28 + 0.95 * Math.pow(Z(), 1.7)), l = life * (0.55 + 0.5 * Z()), u = t / l, d0 = (o.from || 0) * (0.85 + 0.75 * Z()); if (u >= 1 || t < 0) continue;
      const e = d0 + v0 * (1 - Math.exp(-5.5 * t)) / 5.5, X0 = x + Math.cos(b) * e, Y0 = y + Math.sin(b) * e + 620 * t * t * 0.5, vx = Math.cos(b) * v0 * Math.exp(-5.5 * t), vy = Math.sin(b) * v0 * Math.exp(-5.5 * t) + 620 * t; shard(g, X0, Y0, size * (1 - Math.pow(u, 2.4)), Math.atan2(vy, vx), 1.9 + Math.min(1.5, Math.hypot(vx, vy) / 480)); }
  }

  /* where somebody has torn himself off the page */
  function torn(g, x, y, z, t, seed) { if (t < 0 || t > 0.13) return; const r = z * 0.6 * lerp(0.75, 1.1, outQ(t / 0.05)) * (1 - 0.85 * smooth(0.05, 0.13, t)); cut(g, star(x, y + z * 0.06, r, 10, seed, { deep: 0.56, a: -Math.PI / 2, far: 0.35 }), C.cream, 1.2, 4); }
  function strike(g, u, q) {
    const p = plan(q); if (u < 0 || u > p.end) return; const T = told(u, p.stops), { z, zs } = p, sh = shove(p, T);
    /* 1. those who jump */
    for (const b of p.jabs) torn(g, b.c.x, b.c.y, z, T - b.t0, b.n + 3); for (const l of p.lines) torn(g, l.run.x, l.run.y, z, T - l.t0, l.seed);
    for (const b of p.jabs) {
      const { c, to } = b; if (T < b.t0) { const k = smooth(b.t0 - 0.075, b.t0, T), wob = Math.sin(T * 95 + b.n * 2) * 1.3 * smooth(0, 0.05, T); X(g, c.x + wob, c.y + z * 0.1 * k, z * 0.92, { v: b.v, sq: 1 - 0.34 * k, legs: 2.42 - 0.35 * k, lb: 0.5 * k, arms: 0.76 + 0.5 * k }); continue; }
      const P = (k) => { const bow = (to.x - c.x) * 0.1 + (b.n % 2 ? 1 : -1) * 34, w = 1 - k; const mx = lerp(c.x, to.x, 0.35) + bow, my = Math.min(c.y, to.y + 130) - 10; return [w * w * c.x + 2 * w * k * mx + k * k * to.x, w * w * c.y + 2 * w * k * my + k * k * to.y]; };
      if (T < b.t1) { const k = (T - b.t0) / (b.t1 - b.t0), a = P(k), e = P(Math.min(1, k + 0.05)), o = P(Math.max(0, k - 0.02)), dir = Math.atan2(e[1] - o[1], e[0] - o[0]), Q = []; for (let i = 0; i <= 10; i++) Q.push(P(Math.max(0, k - 0.75) + (k - Math.max(0, k - 0.75)) * i / 10)); if (k > 0.1) splinter(g, Q, z * 0.2, 1, 3.4); X(g, a[0], a[1], lerp(z, zs * 1.25, k) + Math.sin(Math.PI * k) * z * 0.22, { v: b.v, face: dir, arms: 0.42, legs: 2.86, ll: 1.35, sq: 1.16 }); continue; }
      if (T >= p.lines[0].hit - 1e-6) continue;
      const t = T - b.t1, k = 1 + 0.55 * Math.pow(1 - clamp(t / 0.055), 2), m = sh(to.x, to.y), turn = (b.n % 2 ? 1 : -1) * 0.12;
      if (t < 0.11) splash(g, m[0], m[1], zs * lerp(0.62, 0.9, outQ(t / 0.05)) * (1 - smooth(0.05, 0.11, t) * 0.6), b.a, b.n * 7 + 3, { n: 9, far: 0.8 });
      spray(g, m[0], m[1], b.a, t, 5, zs * 0.12, 420, b.n + 40, { from: zs * 0.4, cone: 1.8, life: 0.26 });
      X(g, m[0], m[1], zs * k, { v: b.v, rot: turn + sh.rot, sq: 1 });
    }
    /* 2. the one who is left: he takes his breath, PRESS lands on him */
    for (const l of p.lines) {
      const c = l.run; if (T < l.t0) {
        const wait = smooth(p.last - 0.02, p.go, T), blows = p.long ? [p.times > 1 ? p.slam : 99, ...p.steps.map((e) => e.t)].filter((t) => T >= t) : [], slam = blows.length ? blows[blows.length - 1] : 99, hot = T >= slam ? Math.max(0, 1 - (T - slam) / 0.1) : 0, grown = blows.length ? 1 + 0.07 * p.tier + 0.07 * (blows.length - (p.times > 1 ? 1 : 0)) : 1, deep = smooth(l.t0 - Math.min(0.12, 0.05 + p.breath * 0.3), l.t0, T), wob = Math.sin(T * 105) * (1 + 2.4 * wait) * smooth(0, 0.05, T), a = Math.atan2(l.M[0].y - c.y, l.M[0].x - c.x);
        if (T < slam + 0.13 && T >= slam) cut(g, star(c.x, c.y, z * (0.62 + 0.05 * p.tier) * lerp(0.8, 1.1, outQ((T - slam) / 0.06)) * (1 - 0.7 * smooth(0.07, 0.13, T - slam)), 12, l.seed, { deep: 0.62 }), C.yellow, 1.4, 4.5);
        X(g, c.x + wob - Math.cos(a) * z * 0.12 * deep, c.y - Math.sin(a) * z * 0.12 * deep + z * 0.05 * deep, c.z * 0.92 * grown * (1 + 0.28 * hot), { v: born(c), sq: 1 - 0.3 * deep - 0.18 * hot, legs: 2.42 - 0.2 * deep, lb: 0.45 * deep, arms: 0.76 + 0.45 * deep, rot: (Math.cos(a) < -0.3 ? -1 : Math.cos(a) > 0.3 ? 1 : 0) * -0.16 * deep }); continue;
      }
      const R = runner(p, l, T); if (!R.on) continue; const s1 = R.s, W = (s) => (s < l.sB ? Math.min(R.W, z * 0.34) : lerp(Math.min(R.W, z * 0.34), R.W, smooth(l.sB, l.sB + (l.sC - l.sB) * 0.85, s)));
      stroke(g, l.w, R.tail, s1, W, l.seed, { hairs: 3 + Math.round(p.tier * 0.7) });
      const at = on(l.w, s1), dir = Math.atan2(at[3], at[2]), after = T - l.hit; if (after >= 0) pow(g, p, l, after, R);
      if (after < p.wipe * 0.98) { const on1 = after >= 0 && after < 0.012; X(g, at[0], at[1], R.z * (on1 ? 1.06 : 1), { v: born(c), face: dir, arms: on1 ? 1.02 : lerp(0.55, 0.42, clamp(R.s / l.sC)), al: on1 ? 1.06 : 1, ab: on1 ? -0.22 : 0, legs: 2.9, ll: 1.22, sq: on1 ? 0.98 : 1.12 }); }
      if (after >= 0) { const e = on(l.w, l.sC); spray(g, e[0], e[1], l.a, after, 6 + 2 * p.tier, l.wide * 0.1 + 4, 700 + 130 * p.tier, l.seed + 9, { from: l.xz * 1.02, cone: 2.3, life: 0.42 + 0.05 * p.tier, back: 0.12 }); }
    }
    for (const e of p.steps) if (e.x !== undefined && T > e.t - 0.06 && T < e.t + 0.05) { const c = p.lines[0].run, a = clamp((T - e.t + 0.06) / 0.05), b = clamp((T - e.t) / 0.05), P = []; for (let i = 0; i <= 8; i++) { const v = lerp(b, a, i / 8); P.push([lerp(e.x, c.x, v), lerp(e.y, c.y, v)]); } if (a - b > 0.02) splinter(g, P, z * 0.16, 1.2, 4, C.yellow); }
    /* 3. the number: ink by ink, then PRESS, then what it comes to */
    count(g, T, p, u);
  }
  /* what the blow throws up: a white star, and the splash in front of it */
  function pow(g, p, l, t, R) {
    const c = Math.cos(l.a), d = Math.sin(l.a), e = on(l.w, l.sC), k = lerp(1, 1.22, smooth(0, 0.07, t)) * (1 - smooth(0.05, 0.12, t)), z = l.xz, r = z * (0.62 + 0.02 * p.tier) * k; if (r < 8) return; const x = e[0] + c * z * 0.16, y = e[1] + d * z * 0.16;
    cut(g, star(x, y, r, 14, l.seed + 1, { a: l.a, far: 0.7, deep: 0.6 }), C.cream, 1.6, 5.5); splash(g, x + c * z * 0.12, y + d * z * 0.12, r * 0.6, l.a, l.seed + 2, { n: 11, far: 1 });
  }
  function count(g, T, p, u) {
    const { num, slam, long } = p, small = 30 * num.k; let ink = 0, times = p.times, since = 9; for (const b of p.jabs) if (T >= b.t1) { ink += b.ink; since = T - b.t1; } const rest = p.lines.reduce((a, l) => a + (l.l.ink || l.len * 10), 0) - p.jabs.reduce((a, b) => a + b.ink, 0), join = long ? Math.min(p.last + p.breath * 0.16, slam - 0.01) : p.go; if (T >= join) { ink += rest; since = T - join; } let hop = T - slam; for (const e of p.steps) if (T >= e.t) { if (e.ink) { ink += e.ink; since = T - e.t; } if (e.press) { times += e.press; hop = T - e.t; } if (e.times) { times *= e.times; hop = T - e.t; } } ink = Math.round(ink); times = Math.round(times * 10) / 10;
    const first = p.lines[0].hit; if (T < first) { if (!ink) return; const k = 1 + 0.6 * Math.pow(1 - clamp(since / 0.07), 2), z = small * (1 + 0.1 * Math.min(6, p.jabs.length)), two = times > 1 && long && T >= slam; if (!two) return say(g, ink, num.x, num.y, z, { col: C.cream, k }); const kk = 1 + 1.3 * Math.pow(1 - clamp(hop / 0.09), 2); say(g, ink, num.x - z * 0.35, num.y, z, { col: C.cream, align: 'right', k: p.steps.length ? k : 1 }); say(g, '×' + times, num.x + z * 0.05, num.y, z * 1.25, { col: C.yellow, align: 'left', k: kk }); return; }
    const i = p.lines.filter((l) => T >= l.hit).length, end = i === p.lines.length, l = p.lines[i - 1], t = T - l.hit, v = Math.round(p.total * i / p.lines.length), z = (58 + 9 * p.tier + 5 * p.link) * num.k * (end ? 1 : 0.72), out = p.q.more ? smooth(p.over - 0.1, p.over, T) : smooth(p.over - 0.02, p.over + 0.1, T); if (out >= 1) return; const real = u - p.hits[i - 1], k = (1 + 0.5 * Math.pow(1 - clamp(real / 0.06), 2)) * (1 + 0.04 * Math.exp(-t * 9) * Math.sin(t * 60)) * (1 - out);
    say(g, v, num.x, num.y + 4, z, { rot: -0.055, k });
  }

  /* how far a point of the face has been moved by what has hit it so far */
  function shove(p, T) {
    let x = 0, y = 0, r = 0; for (const b of p.jabs) { const e = ring(T - b.t1, 26, 13) * p.F.w * 0.09; x += Math.cos(b.a) * e; y += Math.sin(b.a) * e; r += Math.cos(b.a) * ring(T - b.t1, 24, 12) * 0.07; } const px = p.F.x, py = p.F.y + p.F.h * 0.75, f = (a, b) => { const c = Math.cos(r), s = Math.sin(r), dx = a - px, dy = b - py; return [px + dx * c - dy * s + x, py + dx * s + dy * c + y]; }; f.rot = r; f.x = x; f.y = y; return f;
  }
  strike.person = (g, u, q, paint) => {
    const p = plan(q); if (u < p.jabs.reduce((a, b) => Math.min(a, b.t1), 9) - 0.001 || u > p.end) return paint(g); const T = told(u, p.stops), sh = shove(p, T), F = p.F, still = stopped(u, p.stops), i = p.lines.filter((l) => T >= l.hit - 1e-6).length;
    g.save(); g.translate(F.x, F.y + F.h * 0.75); g.rotate(sh.rot); g.translate(-F.x + sh.x, -F.y - F.h * 0.75 + sh.y);
    if (!i) { const b = p.jabs.filter((b) => T >= b.t1).pop(), t = b ? T - b.t1 : 9; if (t < 0.12) dented(g, paint, { x: b.to.x, y: b.to.y, a: b.a, push: F.w * 0.05 * ring(t, 26, 16), squash: 0.13 * ring(t, 30, 14), wide: F.h * 0.24, far: F.w * 0.55, floor: p.floor }); else paint(g); g.restore(); return; }
    const l = p.lines[i - 1], t = T - l.hit, pow = (0.24 + 0.03 * p.tier + 0.02 * Math.min(3, p.link)) * (Math.abs(Math.sin(l.a * 2)) > 0.5 ? 0.6 : 1), through = smooth(0, p.wipe, t), sq = t < 0.004 ? pow : lerp(pow, 0, through) - 0.1 * (through >= 1 ? Math.exp(-(t - p.wipe) * 9) * Math.sin((t - p.wipe) * 26) : 0), far = Math.abs(Math.cos(l.a)) * F.w * 0.62 + Math.abs(Math.sin(l.a)) * F.h * 0.6, amp = F.w * (0.13 + 0.026 * p.tier), push = t < 0.004 ? amp : t < p.wipe ? lerp(amp, amp * 1.7, through) : amp * 1.7 * ring(t - p.wipe, 17, 8), sha = still ? (Math.floor((u - still[0]) * 30) % 2 ? 1 : -1) * (2 + 0.7 * p.tier) : 0;
    if (Math.abs(sq) > 0.004 || Math.abs(push) > 0.5) { g.translate(Math.cos(l.a) * sha, Math.sin(l.a) * sha); dented(g, paint, { x: l.mid.x, y: l.mid.y, a: l.a, push, squash: sq, wide: Math.max(l.wide * 0.95, F.h * 0.3), far, floor: p.floor }); } else paint(g); g.restore();
  };
  /* what the blow does to the air behind them */
  strike.back = (g, u, q) => {
    const p = plan(q); if (u < 0 || u > p.end) return; const T = told(u, p.stops), F = p.F, W = p.W; p.lines.forEach((l, i) => {
      const t = T - l.hit, real = u - p.hits[i]; if (t < 0 || t > 0.1) return; const loud = p.tier >= 2 || p.link > 0, end = i === p.lines.length - 1, c = { x: l.mid.x, y: l.mid.y }, y0 = (q.deskY || 400);
      if (loud && end) { const flash = real < 0.034 && p.tier >= 4; g.fillStyle = flash ? C.ink : C.cream; g.fillRect(-60, -60, W + 120, y0 + 120); rays(g, c.x, c.y, l.a, W * 1.15, 34, l.seed, flash ? C.cream : C.ink, 17 + 2 * p.tier, { free: F.w * 0.95, drift: t * 2.4 }); }
      if (!loud) return; const r = F.w * (1.15 + 0.08 * p.tier) * lerp(1, 1.12, smooth(0, 0.08, t)); cut(g, star(c.x + Math.cos(l.a) * F.w * 0.16, c.y + Math.sin(l.a) * F.w * 0.16, r, 17, l.seed + 1, { a: l.a, far: 0.7, deep: 0.66 }), end ? C.yellow : C.cream, 2, 7);
    });
  };
  strike.them = (u, q) => {
    const p = plan(q), T = told(u, p.stops); if (u < 0 || u > p.end) return null; const i = p.lines.filter((l) => T >= l.hit - 1e-6).length, c = p.L.run; if (i) { const l = p.lines[i - 1], t = T - l.hit; return { mood: 'hurt', moodT: 0.055 + t, hurt: Math.max(0, 1 - t * 1.9), look: null }; }
    const jab = p.jabs.filter((b) => T >= b.t1).pop(), since = jab ? T - jab.t1 : 9, hurt = 0.42 * Math.max(0, 1 - since / 0.2), seen = runner(p, p.lines[0], T), at = seen.on ? on(p.lines[0].w, seen.s) : [c.x, c.y]; return { mood: 'rattled', moodT: T + (p.link ? 0.2 : 0), hurt, look: [at[0], at[1]] };
  };
  strike.story = (u, q) => told(u, plan(q).stops);
  strike.camera = (u, q) => {
    const p = plan(q); if (u < 0 || u > p.end) return { x: 0, y: 0, k: 1, dx: 0, dy: 0 }; const T = told(u, p.stops), l = p.lines[Math.max(0, p.lines.filter((l) => T >= l.hit - 1e-6).length - 1)], t = T - l.hit, still = stopped(u, p.stops), lean = (0.012 + 0.012 * p.tier) * smooth(p.last, p.go, T) * (T < l.hit ? 1 : 1 - smooth(0.05, 0.3, t)), kick = t < 0 ? 0 : (0.035 + 0.017 * p.tier) * Math.exp(-t * 8), A = t < 0 ? 0 : (5 + 3 * p.tier) * ring(t, 24, 9), n = t <= 0 || still ? 0 : (3 + 2.2 * p.tier) * Math.exp(-t * 10);
    return { x: p.F.x, y: p.F.y + p.F.h * 0.3, k: 1 + lean + kick, dx: Math.cos(l.a) * A + noise1(u * 38, 1) * n, dy: Math.sin(l.a) * A + noise1(u * 38, 2) * n };
  };
  strike.left = (u, q, c) => { const p = plan(q), T = told(u, p.stops), b = p.jabs.find((b) => key(b.c) === key(c)); if (b) return T >= b.t0 ? 1 : 0; const l = p.lines.find((l) => key(l.run) === key(c)); return l && T >= l.t0 ? 1 : 0; };
  /* how far the stroke on the page has come: what lies in its way is gone */
  strike.swept = (u, q, c) => { const p = plan(q), T = told(u, p.stops); return p.lines.some((l) => { if (T < l.t0) return false; const a = Math.cos(l.a), b = Math.sin(l.a), dx = c.x - l.run.x, dy = c.y - l.run.y; if (Math.abs(-dx * b + dy * a) > c.z * 0.4) return false; const far = -(dx * a + dy * b), k = Math.pow(clamp((T - l.t0) / (l.t1 - l.t0)), 1.5) * l.sB; return far < 0 ? T >= l.t0 : k >= far - c.z * 0.4; }); };
  strike.taken = (u, q) => { const p = plan(q), at = p.hits[p.hits.length - 1] + p.stops[p.stops.length - 1][1] + 0.07; return smooth(at, at + 0.2, u); };
  strike.time = (q) => { const p = plan(q); return { hits: p.hits.slice(), blow: p.hits[p.hits.length - 1], back: p.back, next: p.next, end: p.end, total: p.total }; };
  strike.beats = (q) => {
    const p = plan(q), up = p.link * 2, B = []; p.jabs.forEach((b, i) => { B.push({ t: b.t0, sfx: 'paper_flick', vol: 0.5 }); B.push({ t: b.t1, sfx: 'hit_l', vol: 0.34 + 0.05 * i, pitch: up + i * 2, buzz: 8 }); B.push({ t: b.t1, sfx: 'go_tic', step: i, vol: 0.7 }); });
    if (p.times > 1 && p.long) B.push({ t: p.slam, sfx: 'stamp', vol: 0.8, pitch: up }); p.steps.forEach((e, i) => B.push({ t: e.t, sfx: 'stamp', vol: 0.8, pitch: up + 2 + 2 * i, step: i })); p.lines.forEach((l, i) => { const lag = p.hits[i] - l.hit; B.push({ t: l.t0 + lag, sfx: 'whoosh', vol: 0.9 }); B.push({ t: p.hits[i], sfx: p.tier > 2 && i === p.lines.length - 1 ? 'hit_xl' : 'hit_l', vol: 1, pitch: up, buzz: 20 + 12 * p.tier }); B.push({ t: p.hits[i], sfx: 'go_slap', vol: 0.8, pitch: up }); }); return B.sort((a, b) => a.t - b.t);
  };
  BT.strike = strike;

  // ================================================================ THE LAST BLOW
  /* Everything stops. Closer. The first of them stands in the upper corner; they see him. He goes through their face to the other corner. Then the second, from the other side: a huge X, and it is quiet.
     Then they go down behind their desk, stiff, X and all; only the X does not come along. It hangs there, drops, and stands where they sat. */
  const fplans = new WeakMap();
  function fplan(q) {
    const id = q.one + '|' + q.two, was = fplans.get(q); if (was && was.id === id) return was; const F = q.face, { W, H, deskY } = q, one = q.one === undefined ? 0.74 : q.one, two = q.two === undefined ? one + 0.52 : q.two, stops = [[one, 0.1], [two, 0.18]], K = clamp(W * 0.76 / F.w, 1.6, 2.6), hw = W * 0.445 / K, hh = Math.min(H * 0.3 / K, hw * 1.5), len = Math.hypot(hw, hh), z = len / 0.55, arms = Math.atan2(hw, hh);
    const wiped = two + 0.18 + 0.08, drop = wiped + 0.4, peek = drop + 0.16, slip = peek + 0.31, thud = slip + 0.12, land = thud + 0.14, end = land + 0.34, eyes = F.eyes === undefined ? F.y - F.h * 0.17 : F.eyes, c = { x: F.x, y: eyes + F.h * 0.05 };
    const p = { id, q, F, W, H, deskY, one, two, stops, K, hw, hh, z, arms, c, wiped, drop, peek, slip, thud, land, end, half: deskY - eyes - F.h * 0.22, down: deskY - F.y + F.h * 1.35, stand: deskY - hh * 0.985, corner: [[c.x - hw * 0.7, c.y - hh * 0.84], [c.x + hw * 0.7, c.y - hh * 0.84]], small: W * 0.31 / K }; fplans.set(q, p); return p;
  }
  /* how much of a stroke is there: it reaches the face in one instant, stops with everybody else, and goes through */
  const reach = (u, at, n) => (u < at - 0.055 ? 0 : u < at ? 0.4 * Math.pow((u - at + 0.055) / 0.055, 1.3) : u < at + n ? 0.42 : 0.42 + 0.58 * outQ((u - at - n) / 0.075, 1.6));
  function final(g, u, q) {
    const p = fplan(q); if (u < 0) return; const { c, z, arms } = p, A = [reach(u, p.one, 0.1), reach(u, p.two, 0.18)], fall = clamp((u - p.thud - 0.05) / (p.land - p.thud - 0.05)), y = lerp(c.y, p.stand, fall * fall), hit = u - p.land, sq = hit > 0 ? 1 - 0.2 * Math.exp(-hit * 11) * Math.cos(hit * 30) : 1 + 0.05 * fall, wob = u > p.thud && u < p.thud + 0.05 ? Math.sin(u * 190) * 1.6 : 0;
    /* the great one */
    if (A[0] > 0 && sq === 1) [[A[0], 1, 1, 21], [A[1], -1, 1, 34]].forEach(([k, s, , seed]) => { if (k <= 0.2) return; const Z = rnd(seed), a = [c.x - s * p.hw, y - p.hh], b = [c.x + s * p.hw, y + p.hh], l = Math.hypot(p.hw, p.hh) * 2, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; for (let i = 0; i < 4; i++) { const v0 = (i < 2 ? 0.06 : 0.6) + 0.1 * Z(), v1 = Math.min(k, v0 + 0.2 + 0.1 * Z()), off = (i % 2 ? 1 : -1) * z * (0.112 + 0.02 * Z()), P = []; if (v1 - v0 < 0.06) continue; for (let j = 0; j <= 10; j++) { const v = lerp(v0, v1, j / 10); P.push([lerp(a[0], b[0], v) + nx * off + wob, lerp(a[1], b[1], v) + ny * off]); } splinter(g, P, z * 0.018, 0.5, 1.5); } });
    const big = { arms, legs: Math.PI - arms, v: 0, fat: 0.93 }; if (A[0] > 0) X(g, c.x + wob, y + (1 - sq) * p.hh, z, { ...big, k: A[1] > 0 ? 0.5 + A[1] / 2 : A[0] / 2, sq });
      /* who makes it */
    [0, 1].forEach((i) => {
      const at = i ? p.two : p.one, n = i ? 0.18 : 0.1, from = i ? p.one + 0.2 : 0.2, s = i ? 1 : -1, [x0, y0] = p.corner[i], dir = Math.atan2(p.hh, -s * p.hw), S = p.small; if (u < from || u > at + n + 0.07) return;
      if (u < at - 0.055) { /* he comes in over the edge, sees them, and makes himself small */ const k = clamp((u - from) / 0.11), hop = outQ(k, 2), low = smooth(at - 0.24, at - 0.07, u), sit = 1 - 0.3 * Math.exp(-(u - from - 0.11) * 16) * (k >= 1 ? 1 : 0) - 0.28 * low, tr = low * Math.sin(u * 120) * 1.1; X(g, lerp(x0 + s * p.hw * 0.9, x0, hop) + s * low * S * 0.1 + tr, y0 - Math.sin(Math.PI * k) * S * 0.45 - low * S * 0.04, S, { v: i + 1, sq: sit, lb: 0.4 * low, legs: 2.42 - 0.2 * low, arms: 0.76 + 0.5 * low, rot: -s * (0.12 + 0.24 * low) }); return; }
      const k = A[i], a = [c.x + s * p.hw, c.y - p.hh], b = [c.x - s * p.hw * 1.5, c.y + p.hh * 1.5], x = lerp(a[0], c.x - s * p.hw, k), y1 = lerp(a[1], c.y + p.hh, k), on1 = u >= at && u < at + n, out = u > at + n ? (u - at - n) / 0.075 : 0, X1 = lerp(x, b[0], out * out), Y1 = lerp(y1, b[1], out * out);
      if (u >= at) blast(g, p, x, y1, dir, u - at - n, i); X(g, X1, Y1, S * (on1 ? 1.7 : 1.45), { v: i + 1, face: dir, arms: on1 ? 1.02 : 0.45, ab: on1 ? -0.22 : 0, legs: 2.9, ll: 1.2, sq: on1 ? 0.98 : 1.14 });
    });
    [[p.one, 0.1, p.hh, -p.hw * -1, 3], [p.two, 0.18, p.hh, -p.hw, 8]].forEach(([at, n, dy, dx, seed], i) => { if (u >= at) { const t = Math.max(0, u - at - n), a = Math.atan2(dy, i ? -p.hw : p.hw); spray(g, c.x, c.y, a, t, 7 + 2 * i, 15 / p.K * 1.7, 1000 / p.K * 1.6, seed, { from: p.small * (1.45 + 0.35 * i), cone: 2.4 + 0.8 * i, life: 0.5, back: 0 }); } });
    /* down there somebody has arrived */
    const t = u - p.thud; if (t >= 0 && t < 0.4) for (let i = 0; i < 9; i++) { const v = (i + 0.5) / 9 * 2 - 1, a = -Math.PI / 2 + v * 1.15, d = p.F.w * (0.3 + 0.75 * outQ(t / 0.2, 2)) * (0.8 + 0.3 * ((i * 7) % 3) / 2), l = p.F.w * 0.24 * (1 - smooth(0.1, 0.4, t)), x = c.x + v * p.F.w * 0.7; sliver(g, x + Math.cos(a) * d * 0.6, p.deskY + Math.sin(a) * d, x + Math.cos(a) * (d * 0.6 + l), p.deskY + Math.sin(a) * (d + l), 3.2, C.ink, 0.4); }
    const w = u - p.land; if (w >= 0 && w < 0.16) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = c.x + s * (p.hw * 0.9 + 6 + i * 9 + w * 160), h = 9 - i * 2; sliver(g, x, p.deskY - 3 - i * 5, x + s * h * 2.2 * (1 - w / 0.16), p.deskY - 5 - i * 9, 2.6, C.ink, 0.4); }
  }
  function blast(g, p, x, y, a, t, i) { const k = lerp(1, 1.2, smooth(0, 0.06, t)) * (1 - smooth(0.03, 0.1, t)), r = p.small * (1.1 + 0.4 * i) * k; if (r < 3) return; const c = Math.cos(a), s = Math.sin(a); cut(g, star(x + c * r * 0.1, y + s * r * 0.1, r, 15, 5 + i * 8, { a, far: 0.65, deep: 0.6 }), C.cream, 1.2, 3); splash(g, x + c * r * 0.24, y + s * r * 0.24, r * (0.62 - 0.14 * i), a, 6 + i, { n: 11, far: 1.1 }); }
  /* the ground: the yellow of the cover, behind them and nowhere else */
  final.back = (g, u, q) => {
    const p = fplan(q); if (u < 0) return; const { c, W } = p, R = W * 1.6, k = outQ(u / 0.13, 2), S = (r, col, w) => cut(g, star(c.x, c.y, r, 19, 77, { deep: 0.74 }), col, w, w * 2.4); if (u < 0.13) S(R * 0.75 * k + 4, C.yellow, 4); else { g.fillStyle = C.yellow; g.fillRect(c.x - W * 1.2, c.y - W * 1.4, W * 2.4, W * 2.6); rays(g, c.x, c.y, 0, R, 22, 5, '#ffb703', 62, { free: p.F.w * 0.55 }); }
    [[p.one, 0.1, 0], [p.two, 0.18, 1]].forEach(([at, n, i]) => { if (u >= at && u < at + n + 0.045) { const flash = i && u < at + 0.034; g.fillStyle = flash ? C.ink : C.cream; g.fillRect(c.x - W * 1.2, c.y - W * 1.4, W * 2.4, W * 2.6); rays(g, c.x, c.y, i ? Math.PI * 0.7 : Math.PI * 0.3, R * 0.8, 38, 9 + i, flash ? C.cream : C.ink, 26, { free: p.F.w * 0.85, drift: (u - at) * 0.8 }); } });
  };
  /* where they are: they go down like a board */
  const sink = (p, u) => { if (u <= p.drop) return { y: 0, r: 0 }; const a = clamp((u - p.drop) / (p.peek - p.drop)), b = clamp((u - p.slip) / (p.thud - p.slip)), t = u - p.peek; return { y: (a < 0.25 ? -8 * Math.sin(a / 0.25 * Math.PI / 2) : lerp(-8, p.half, Math.pow((a - 0.25) / 0.75, 1.7))) - (t > 0 ? 7 * Math.exp(-t * 14) * Math.sin(t * 34) : 0) - (b > 0 ? 9 * Math.sin(Math.min(1, b / 0.3) * Math.PI / 2) : 0) + (p.down - p.half + 9) * Math.pow(clamp((b - 0.3) / 0.7), 1.8), r: 0 }; };
  final.person = (g, u, q, paint) => {
    const p = fplan(q), F = p.F, D = sink(p, u); if (u >= p.thud) return; g.save(); g.translate(F.x, p.deskY + 40); g.rotate(D.r); g.translate(-F.x, -p.deskY - 40 + D.y);
    const i = u >= p.two ? 1 : u >= p.one ? 0 : -1, at = i ? p.two : p.one, n = i ? 0.18 : 0.1; if (i < 0 || u > at + n + 0.3) { paint(g); g.restore(); return; } const a = Math.atan2(p.hh, i ? -p.hw : p.hw), t = Math.max(0, u - at - n), sha = u < at + n ? (Math.floor((u - at) * 30) % 2 ? 1 : -1) * 1.5 : 0, th = smooth(0, 0.07, t), sq = u < at + n ? 0.24 : lerp(0.24, 0, th) - 0.08 * (th >= 1 ? Math.exp(-(t - 0.07) * 10) * Math.sin((t - 0.07) * 28) : 0), amp = F.w * 0.1, push = t < 0.07 ? lerp(amp, amp * 1.5, th) : amp * 1.5 * ring(t - 0.07, 19, 11);
    g.translate(Math.cos(a) * sha, Math.sin(a) * sha); dented(g, paint, { x: p.c.x, y: p.c.y, a, push, squash: sq, wide: F.h * 0.34, far: F.w * 0.7, floor: p.deskY }); g.restore();
  };
  final.them = (u, q) => {
    const p = fplan(q); if (u < 0) return null; const L = { x: p.c.x - p.hw * 4, y: p.c.y - p.hh * 3 }, R = { x: p.c.x + p.hw * 4, y: p.c.y - p.hh * 3 }, T = told(u, p.stops), t1 = p.one, t2 = p.two - 0.1;
    if (T < t1) return { mood: 'rattled', moodT: 0.3 + u, hurt: 0, look: u < 0.16 ? null : [L.x, L.y] }; if (T < t1 + 0.16) return { mood: 'hurt', moodT: 0.055 + T - t1, hurt: 1 - (T - t1) * 2, look: null }; if (T < t2) return { mood: 'rattled', moodT: T - t1 - 0.16, hurt: 0, look: [R.x, R.y] }; if (u >= p.drop) return { mood: 'rattled', moodT: 0.3 + u - p.drop, hurt: 0, look: [p.c.x, p.c.y - p.hh] }; if (T < t2 + 0.2) return { mood: 'hurt', moodT: 0.055 + T - t2, hurt: Math.max(0, 1 - (T - t2) * 2.4), look: null }; return { mood: 'rattled', moodT: T - t2 - 0.2, hurt: 0, look: [p.c.x, p.c.y + p.hh] };
  };
  /* while it is quiet nothing at all moves */
  final.story = (u, q) => { const p = fplan(q), T = told(u, p.stops), still = p.wiped - 0.28 + 0.22; return T < still ? T : still + Math.max(0, T - (p.drop - 0.28)); };
  final.camera = (u, q) => {
    const p = fplan(q), F = p.F, e0 = clamp(u / 0.22), inn = 1 + 1.7 * Math.pow(e0 - 1, 3) + 0.7 * Math.pow(e0 - 1, 2), e = u < p.slip ? lerp(inn, 0.8, smooth(p.drop, p.peek + 0.05, u)) : 0.8 * (1 - smooth(p.slip + 0.04, p.land + 0.02, u)), i = u >= p.two ? 1 : u >= p.one ? 0 : -1, at = i ? p.two : p.one, n = i ? 0.18 : 0.1, t = i < 0 ? -1 : u - at - n, a = Math.atan2(p.hh, i ? -p.hw : p.hw), A = i < 0 ? 0 : (15 + 9 * i) * (t < 0 ? 1 : ring(t, 26, 10)), kick = i < 0 ? 0 : (0.05 + 0.05 * i) * (t < 0 ? 1 : Math.exp(-t * 9)), nz = i < 0 || t < 0 ? 0 : (9 + 6 * i) * Math.exp(-t * 12), slow = u > 0.22 && u < p.one ? (u - 0.22) * 0.09 : u >= p.one && u < p.drop ? 0.05 : 0, T = u - p.thud, th = T > 0 ? 6 * Math.exp(-T * 11) * Math.cos(T * 42) : 0;
    return { x: lerp(F.x, p.W / 2, e), y: lerp(F.y, p.H * 0.4, e), fx: F.x, fy: F.y, k: lerp(1, p.K, e) * (1 + kick + slow * e), dx: Math.cos(a) * A + noise1(u * 38, 1) * nz, dy: Math.sin(a) * A + noise1(u * 38, 2) * nz + th };
  };
  /* the page jumps when they arrive down there. Their hand: it lets go, and goes down with them, behind the edge */
  final.hop = (u, q) => { const t = u - fplan(q).thud; return t < 0 || t > 0.3 ? 0 : -Math.abs(Math.sin(t * 17)) * 9 * Math.exp(-t * 9); };
  final.hand = (u, q) => { const p = fplan(q), t = u - p.slip - 0.02; if (t < 0) return { dy: 0, behind: false }; return t < 0.07 ? { dy: -46 * outQ(t / 0.07, 2), behind: false } : { dy: -46 + 700 * Math.pow(t - 0.07, 1.6), behind: true }; };
  final.gone = (u, q) => u >= fplan(q).thud + 0.1;
  final.time = (q) => { const p = fplan(q); return { one: p.one, two: p.two, quiet: p.wiped, down: p.thud, end: p.end }; };
  final.beats = (q) => { const p = fplan(q); return [{ t: 0.01, sfx: 'hush', vol: 1 }, { t: 0.31, sfx: 'draw_x1', vol: 0.5 }, { t: p.one - 0.06, sfx: 'whoosh', vol: 1 }, { t: p.one, sfx: 'hit_xl', vol: 0.8, buzz: 50 }, { t: p.one + 0.31, sfx: 'draw_x2', vol: 0.5 }, { t: p.two - 0.06, sfx: 'whoosh', vol: 1 }, { t: p.two, sfx: 'hit_xl', vol: 1, pitch: 3, buzz: 90 }, { t: p.two, sfx: 'go_slap', vol: 1 }, { t: p.drop, sfx: 'slide', vol: 1 }, { t: p.slip, sfx: 'squeak', vol: 0.6 }, { t: p.thud, sfx: 'heap', vol: 1, buzz: 30 }, { t: p.land, sfx: 'stamp', vol: 1, buzz: 20 }]; };
  /* a finger: the next stroke falls at once. False: there is none left to give */
  final.tap = (u, q) => { const p = fplan(q); if (u < p.one - 0.06) { q.one = Math.max(0.4, u + 0.06); q.two = q.one + 0.52; return true; } if (u < p.two - 0.06) { if (u > p.one + 0.02) q.two = Math.max(p.one + 0.38, u + 0.06); return true; } return u < p.two + 0.2; };
  BT.final = final;

  BT.StrikeKit = { splinter, say, dented, ring, told, stopped, rays, spray, plan, C, SH, smooth, outQ, inQ, trace, cut, sliver, shard, star, splash, X, way, on, near, stroke, shrink, rim };
})(window.BT = window.BT || {});

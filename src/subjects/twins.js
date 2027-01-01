/* TIC TAC GO: Detention. Ida and Ada, who finish each other's.

     RIG      one head with two drawings, from the front and from the side, and everything in between
     SWEATER  there is one of it. That is the joke, and nobody explains it
     ROOM     one bare bulb between the two of them. It sways, and whoever it sways towards is seen a little better. Everything on the wall is there twice. Then the mirror
     POSES    IDA starts. ADA has a list of her own and is never surprised by the same thing at the same time. ONE is what they are at half health
     DRAW     Ida is drawn. Ada is the same drawing the other way round
   Exactly one hand each: together they have a pair of hands, a pair of braids and a pair of necks.
   At half health somebody pushes the mirror up against them. Two eyes fall into one, everything happens on both sides in the same
   instant, and what does not want to stay together has been sewn. A hard blow pulls the stitches long. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, noise1, rnd, seed, merge, form, blot, brush, feather, hatch, pts } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner } = F, Stage = BT.Stage;

  const PALETTE = { ink: '#0e1018', deep: '#1c6e8c', hot: '#ff5d8f', accent: '#ffd23f', pale: '#f8eee0' }, INK = '#14100f', BONE = '#f3ecdc';
  /* Two pots of paint, as in the rooms next door: the whole fight is ink on bone, and what they are really made of comes back with the last blow (s.flood), all of it at once. C is the pot the brush is in right now, and everything that is
     painted asks it at that moment; what is painted ahead and kept says with dyed() which of the two it is. day and glass: what the two of them wear in front of the mirror and in it.
     In ink their hair is black, and black hair in front of a black wall needs a lit edge (edge) */
  const POT = {
    bare: { ink: INK, pale: BONE, tongue: BONE, edge: BONE, wall: '#1f1917', print: '#2b2421', lit: '#b3a48c', litPrint: '#a5967f', page: '#5d5247', litPage: '#dccfb6', note: INK, doll: '#40372f', litDoll: '#e6dcc6', ray: '#3d3530', crack: '#8d8072', far: '#3d3530', mark: '#6f6457', peer: '#8d8072', bulb: BONE,
      day: { skin: BONE, eye: BONE, stripe: BONE, wool: BONE, nail: INK, shade: INK, gloss: BONE }, glass: { skin: BONE, eye: BONE, stripe: '#6f6457', wool: BONE, nail: INK, shade: INK, gloss: BONE } },
    dusk: { lit: '#b8486c', litPrint: '#9c3a5a', litPage: '#e3a3b0', litDoll: '#e8b4bd', ray: '#6e2b41' },       // ink on bone, and only the light is pink
    full: { ink: PALETTE.ink, pale: PALETTE.pale, tongue: PALETTE.hot, edge: PALETTE.ink, wall: PALETTE.deep, print: '#196280', lit: PALETTE.accent, litPrint: '#f2b92c', page: PALETTE.pale, litPage: PALETTE.pale, note: PALETTE.ink, doll: '#2c86a6', litDoll: '#ffe694', ray: PALETTE.hot, crack: PALETTE.pale, far: PALETTE.deep, mark: PALETTE.deep, peer: PALETTE.accent, bulb: PALETTE.pale,
      day: { skin: PALETTE.hot, eye: PALETTE.pale, stripe: PALETTE.pale, wool: PALETTE.accent, nail: PALETTE.ink, shade: PALETTE.ink, gloss: PALETTE.deep }, glass: { skin: PALETTE.pale, eye: PALETTE.accent, stripe: PALETTE.accent, wool: PALETTE.hot, nail: PALETTE.hot, shade: PALETTE.deep, gloss: PALETTE.hot } },
  };
  POT.dusk = Object.assign({}, POT.bare, POT.dusk); const C = {}, DAY = {}, GLASS = {}, TONES = ['bare', 'full']; let pot = '';
  const dip = (which) => { pot = which; const q = POT[which]; Object.assign(C, q); Object.assign(DAY, q.day); Object.assign(GLASS, q.glass); }; dip('bare');
  const dyed = (which, fn) => { const was = pot; if (was === which) return fn(); dip(which); try { return fn(); } finally { dip(was); } };
  let H = null, L = null;

  /* ================================================================ RIG
     A head has two drawings, from the front and from the side, point for point the same. In between it is somewhere in between.
     Everything on the face is drawn once, from the front, and wrapped round it: x is an angle. +x is where the sister sits */
  function even(str, per) {                                            // Ink.sample, but always the same number of points
    const p = pts(str), n = p.length, out = new Float32Array(n * per * 2); let w = 0;
    for (let i = 0; i < n; i++) {
      const a = p[i], b = p[(i + 1) % n], pr = p[(i - 1 + n) % n], nx = p[(i + 2) % n], d = Math.hypot(b.x - a.x, b.y - a.y) || 1e-3; let h1x, h1y, h2x, h2y; const sa = !a.c, sb = !b.c;
      if (sa) { const l = Math.hypot(b.x - pr.x, b.y - pr.y) || 1; h1x = a.x + (b.x - pr.x) / l * d * 0.36; h1y = a.y + (b.y - pr.y) / l * d * 0.36; }
      if (sb) { const l = Math.hypot(nx.x - a.x, nx.y - a.y) || 1; h2x = b.x - (nx.x - a.x) / l * d * 0.36; h2y = b.y - (nx.y - a.y) / l * d * 0.36; }
      if (!sa) { h1x = lerp(a.x, sb ? h2x : b.x, 0.5); h1y = lerp(a.y, sb ? h2y : b.y, 0.5); } if (!sb) { h2x = lerp(b.x, sa ? h1x : a.x, 0.5); h2y = lerp(b.y, sa ? h1y : a.y, 0.5); }
      for (let k = 0; k < per; k++) { const t = k / per, u = 1 - t, A = u * u * u, B = 3 * u * u * t, D = 3 * u * t * t, E = t * t * t; out[w++] = A * a.x + B * h1x + D * h2x + E * b.x; out[w++] = A * a.y + B * h1y + D * h2y + E * b.y; }
    }
    return out;
  }
  /* a closed contour that swells on the shadow side, between two drawings. Starts at the top and runs clockwise */
  function bendy(front, side, o = {}) {
    const per = o.per || 7, A = even(front, per), B = even(side, per), n = A.length / 2, M = new Float32Array(n * 2), w = o.w || [3, 6], sh = o.shade === undefined ? 2.6 : o.shade, sx = Math.cos(sh), sy = Math.sin(sh);
    for (let i = 0; i < n; i++) { const j = (n - i) % n; M[i * 2] = -B[j * 2]; M[i * 2 + 1] = B[j * 2 + 1]; }
    const X = new Float32Array(n), Y = new Float32Array(n), U = new Float32Array(n), V = new Float32Array(n), E = new Float32Array(n), q = [0, 0];
    const path = (g, e) => { g.beginPath(); for (let i = 0; i < n; i++) g.lineTo(X[i] + U[i] * (e < 0 ? E[i] : e), Y[i] + V[i] * (e < 0 ? E[i] : e)); g.closePath(); };
    return {
      n, X, Y,
      /* k -1 looks away from her .. 0 at you .. 1 at her */
      set(k, warp) {
        const S = k < 0 ? M : B, z = Math.min(1, Math.abs(k));
        for (let i = 0; i < n; i++) { q[0] = A[i * 2] + (S[i * 2] - A[i * 2]) * z; q[1] = A[i * 2 + 1] + (S[i * 2 + 1] - A[i * 2 + 1]) * z; if (warp) warp(q[0], q[1], q); X[i] = q[0]; Y[i] = q[1]; }
        for (let i = 0; i < n; i++) { const a = (i - 1 + n) % n, b = (i + 1) % n, dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy) || 1; U[i] = dy / l; V[i] = -dx / l; const d = clamp((U[i] * sx + V[i] * sy) * 0.5 + 0.5); E[i] = w[0] + (w[1] - w[0]) * Math.pow(d, 1.4); }
      },
      draw(g, fill, ink) { path(g, -1); g.fillStyle = ink; g.fill(); path(g, 0); g.fillStyle = fill; g.fill(); }, black(g, ink) { path(g, -1); g.fillStyle = ink; g.fill(); },
      /* light from behind: a rim round all of it, and where the lamp is (up, and towards the other one) it is wider */
      halo(g, color, a, b) { g.beginPath(); for (let i = 0; i < n; i++) { const e = E[i] + a + (b - a) * clamp(0.2 + U[i] * 0.5 - V[i] * 0.62); g.lineTo(X[i] + U[i] * e, Y[i] + V[i] * e); } g.closePath(); g.fillStyle = color; g.fill(); },
      within(g, fn) { g.save(); path(g, 0.9); g.clip(); fn(); g.restore(); },
    };
  }

  const FACE = '0,-92 43,-84 72,-56 82,-26 86,0 86,24 80,46 65,64 43,77 21,84 0,86 -22,84 -45,76 -68,60 -84,34 -84,-8 -71,-56 -43,-84', FACE_SIDE = '2,-94 45,-87 73,-62 78,-34 68,-11 67,14 68,36 73,47 69,59 62,76 41,87 12,83 -14,71 -42,52 -70,24 -82,-14 -69,-60 -37,-87';
  const HAIR = '4,-122 54,-113 88,-80 98,-30 97,16 90,50! 78,40! 60,36 0,50 -60,40 -82,36! -96,18! -99,-28 -88,-78 -52,-114', HAIR_SIDE = '0,-122 48,-116 79,-90 86,-60 77,-34! 62,-26! 46,20 40,40 4,56 -34,62 -66,54! -90,34 -106,-10 -96,-72 -54,-113';
  const TURN = 1.08;                                                   // radians from the front to the side

  function buildHeads() {
    seed(210100); H = { sprites: [], face: bendy(FACE, FACE_SIDE), hair: bendy(HAIR, HAIR_SIDE, { w: [0, 0] }) };
    const r0 = new Float32Array(48), A = even(FACE, 12); for (let i = 0; i < 48; i++) { const y = -94 + i * 4; let m = 6; for (let j = 0; j < A.length; j += 2) if (Math.abs(A[j + 1] - y) < 4) m = Math.max(m, Math.abs(A[j])); r0[i] = m; } H.r0 = r0;
    H.dark = blot('0,-140! 2,-96 -7,-60 -3,-26 -9,8 -14,34 -34,50 -46,64 -40,110! -190,110! -190,-140!');
    // cut by their mother, in one go, for both of them
    H.fringe = [[-92, -46, 1], [-74, -39, 1], [-62, -57], [-44, -46, 1], [-29, -64], [-6, -51, 1], [10, -72], [23, -84], [38, -60, 1], [53, -72], [67, -56, 1], [92, -50, 1]];      // 1: the point of a tooth
    H.back = [[-78, -74], [-83, -48], [-80, -20], [-73, 12, 1], [-86, 2, 1], [-96, 22], [-108, 40], [-130, 52]]; H.lock = [[70, -74], [75, -44], [73, -10], [73, 16], [69, 36, 1], [90, 22], [130, 26]];
    // the way it is combed: all of it to the side where the braid is. One gleam from the parting to the temple, one behind it for when she turns away. [angle, y, width]
    H.comb = [[[32, -103, 0.8], [4, -95, 5.4], [-26, -86, 6.4], [-54, -70, 0.8]], [[-44, -106, 0.8], [-84, -74, 5.6], [-104, -36, 5], [-108, 0, 0.8]]];
    H.fine = [[[24, -109, 0.8], [-20, -103, 4.2], [-58, -82, 4.6], [-76, -52, 0.8]], [[52, -98, 0.8], [70, -76, 4.4], [84, -48, 3.8], [88, -18, 0.8]]];       // in ink a few more of them catch the light
  }
  const PARTING = [[40, -118, 1.2], [30, -107, 3.8], [41, -99, 5]];      // degrees and height on the crown, how wide
  /* the wrap. Returns {to(x, y) -> [x, y, how wide it still is], ...} for this frame */
  function wrap(yaw, pitch, drop) {
    const h = H.face, psi = yaw * TURN, n = h.n, m = Math.round(n * 10 / 18), rows = wrap.rows || (wrap.rows = [new Float32Array(56), new Float32Array(56)]);
    const jaw = (y) => y + drop * smooth(34, 92, y);
    h.set(yaw, (x, y, o) => { o[0] = x * (1 - drop * 0.0012 * smooth(34, 92, y)); o[1] = jaw(y); });
    for (const [side, a, b] of [[1, 0, m], [0, m, n]]) { const r = rows[side]; let j = side ? 0 : 55; if (side) for (let i = a; i < b; i++) { while (j < 56 && -96 + j * 4 <= h.Y[i + 1]) { const y = -96 + j * 4, k = clamp((y - h.Y[i]) / ((h.Y[i + 1] - h.Y[i]) || 1)); r[j++] = lerp(h.X[i], h.X[i + 1], k); } } else for (let i = a; i < b; i++) { const i1 = (i + 1) % n; while (j >= 0 && -96 + j * 4 >= h.Y[i1]) { const y = -96 + j * 4, k = clamp((y - h.Y[i]) / ((h.Y[i1] - h.Y[i]) || -1)); r[j--] = lerp(h.X[i], h.X[i1], k); } } while (side && j < 56) r[j++] = 4; while (!side && j >= 0) r[j--] = -4; }
    const cell = (r, y) => { const u = clamp((y + 96) / 4, 0, 54.99), i = u | 0; return r[i] + (r[i + 1] - r[i]) * (u - i); }, half = (y) => { const u = clamp((y + 94) / 4, 0, 46.99), i = u | 0; return H.r0[i] + (H.r0[i + 1] - H.r0[i]) * (u - i); };
    const lift = pitch * 13, angle = (x, y) => { const q = x / half(y); return Math.abs(q) <= 1 ? Math.asin(q) : q > 0 ? Math.PI / 2 + (q - 1) * 1.2 : -Math.PI / 2 + (q + 1) * 1.2; };
    /* a: angle on the head, degrees. y as drawn from the front */
    const on = (a, y, o = [0, 0, 0]) => { const Y = jaw(y) + lift, l = cell(rows[0], Y), r = cell(rows[1], Y), th = a + psi, c = Math.cos(th); o[0] = (l + r) / 2 + (r - l) / 2 * (th > Math.PI / 2 ? 1 : th < -Math.PI / 2 ? -1 : Math.sin(th)); o[1] = Y; o[2] = Math.max(0, c); return o; };
    return { psi, on, rad: (d, y, o) => on(d * Math.PI / 180, y, o), to: (x, y, o) => { const a = angle(x, y), q = on(a, y, o || [0, 0, 0]); q[2] = q[2] / Math.max(0.2, Math.cos(a)); return q; }, warp: (x, y, o) => { const q = on(angle(x, y), y); o[0] = q[0]; o[1] = q[1]; } };
  }

  // ---- the parts of a face
  /* X, Y, k: where on the head it sits and how much of its width is left. f -1 the eye on the braid side, 1 the other, 0 the one in the middle */
  function peep(g, X, Y, k, f, e, c) {
    if (k < 0.16) return; const w = e.wide || 0, rx = 27 * Math.min(1.06, k) * (1 + w * 0.12), ry = 28 * (1 + w * 0.16), top = clamp(e.top, -0.1, 1), z = f || 1, pen = c.line || C.ink;
    if (e.wince < -0.5) { line(g, [[X - rx * 0.94, Y + 9, 1.4], [X - rx * 0.6, Y - 7, 7.4], [X, Y - 15, 9.4], [X + rx * 0.6, Y - 7, 7.4], [X + rx * 0.94, Y + 9, 1.4]], pen); line(g, [[X - rx * 0.6, Y + 17, 0.6], [X, Y + 20, 3], [X + rx * 0.6, Y + 17, 0.6]], pen); return; }
    if (e.wince > 0.5) { const a = e.wince; line(g, [[X + z * rx * 0.9, Y - 17 * a, 1.6], [X, Y - 5, 8], [X - z * rx * 0.72, Y + 2, 9, 1], [X, Y + 8, 7.6], [X + z * rx * 0.86, Y + 18 * a, 1.4]], pen); return; }
    dot(g, X, Y, rx + 3.6, ry + 3.4, C.ink); g.save(); g.beginPath(); g.ellipse(X, Y, rx, ry, 0, 0, TAU); g.clip();
    g.fillStyle = c.eye; g.fillRect(X - rx - 1, Y - ry - 1, rx * 2 + 2, ry * 2 + 2);
    const r = 27 * e.pupil, px = X + e.look.x * rx * 0.62, py = Y + e.look.y * ry * 0.58 + 1; dot(g, px, py, r * Math.min(1, k + 0.12), r, C.ink); if (r > 4) dot(g, px + r * 0.3, py - r * 0.36, r * 0.27, r * 0.27, C.pale);
    const shut = smooth(0.78, 1, top), h = lerp(Y - ry + ry * 2 * top, Y + 1, shut), d = (e.ang || 0) * 10 * z, bow = lerp(-4 + top * top * 7, 10, shut); if (shut > 0.4) { g.fillStyle = c.skin; g.fillRect(X - rx - 1, Y - ry - 1, rx * 2 + 2, ry * 2 + 2); }
    if (top > 0.01) { const lid = (u) => { g.beginPath(); g.moveTo(X - rx - 3, Y - ry - 4); g.lineTo(X + rx + 3, Y - ry - 4); g.lineTo(X + rx + 3, h - d + u); g.quadraticCurveTo(X, h + bow * 2 * (shut > 0 ? 0.9 : 0.5) + u, X - rx - 3, h + d + u); g.fill(); }; g.fillStyle = C.ink; lid(5.5 + shut * 1.8); if (top > 0.08) { g.fillStyle = c.skin; lid(0); } }
    if (shut > 0.9) for (const u of [-0.5, 0.02, 0.52]) line(g, [[X + u * rx, h + bow * (1 - u * u) + 4, 4.6], [X + u * rx * 1.12, h + bow * (1 - u * u) + 14, 0.8]], C.ink);
    if (e.bot > 0.02 && shut < 0.5) { const b = Y + ry - ry * 2 * e.bot; for (const [u, col] of [[0, C.ink], [5, c.skin]]) { g.fillStyle = col; g.beginPath(); g.moveTo(X - rx - 3, b + 6 + u); g.quadraticCurveTo(X, b - 7 + u, X + rx + 3, b + 6 + u); g.lineTo(X + rx + 3, Y + ry * 2); g.lineTo(X - rx - 3, Y + ry * 2); g.fill(); } }
    g.restore(); g.beginPath(); g.ellipse(X, Y, rx + 1.2, ry + 1.2, 0, 0, TAU); g.lineWidth = 2.6; g.strokeStyle = C.ink; g.stroke();
    if (k > 0.5 && f && shut < 0.5) for (const [a, l] of [[0, 11], [0.42, 9]]) { const b = Math.asin(clamp((h - Y) / ry, -0.95, 0.95)) + a, sx = X + f * Math.cos(b) * (rx + 2), sy = Y + Math.sin(b) * (ry + 2); line(g, [[sx, sy, 5], [sx + f * l * 0.6, sy - 2 + a * 6, 3], [sx + f * l, sy - 6 + a * 12, 0.6]], C.ink); }
  }
  /* what lies under an eye. They have not slept since the other one started talking. b: [x from the middle of the eye, y, width] */
  const BAG = [[-20, 35, 0.8], [-7, 39.6, 4.6], [8, 39.8, 4.8], [23, 33.5, 0.8]];
  function bagOf(g, X, Y, k, f, ink) { if (k > 0.6) line(g, BAG.map(([x, y, w]) => [X + f * x * Math.min(1, k + 0.1), Y + y, w]), ink); }
  /* b [up, slant]: + is angry */
  function browOf(g, W, x, b, ink) { const f = x < 0 ? -1 : 1, P = [[-27, 2, 3.4], [-10, -3, 9.4], [10, -2, 9], [25, 4, 3]].map(([u, v, w]) => { const q = W.to(x + u, -36 - b[0] + v - b[1] * u * f * 0.42); return [q[0], q[1], w * clamp(q[2] + 0.2, 0.45, 1)]; }); line(g, P, ink); }
  const NOSE = [[[2, -6], [6, 8], [12, 19], [11, 28], [-1, 32], [-10, 26]], [[66, -13], [78, 1], [102, 4], [103, 16], [79, 30], [58, 24]]];
  function noseOf(g, k, pitch, c) {
    const z = Math.abs(k), f = k < 0 ? -1 : 1, e = Math.sin(Math.min(1, z) * Math.PI / 2) * 0.62 + z * 0.38, w = [0.8, 3.2, 4.4, 5, 4.2, 0.8];
    const P = NOSE[0].map((a, i) => { const b = NOSE[1][i], u = i === 0 || i === 5 ? e : lerp(e, z, 0.3); return { x: lerp(a[0] * f, b[0] * f, u), y: lerp(a[1], b[1], z) + pitch * 13 * (i > 1 && i < 4 ? 1.35 : 1), w: w[i] }; }), S = BT.Ink.sample(P, false, 3), N = BT.Ink.normals(S, false);
    g.beginPath(); S.forEach((q) => g.lineTo(q[0], q[1])); g.closePath(); g.fillStyle = c.skin; g.fill();
    g.beginPath(); S.forEach((q, i) => g.lineTo(q[0] + N[i][0] * q[2] * 0.5, q[1] + N[i][1] * q[2] * 0.5)); for (let i = S.length - 1; i >= 0; i--) g.lineTo(S[i][0] - N[i][0] * S[i][2] * 0.5, S[i][1] - N[i][1] * S[i][2] * 0.5); g.closePath(); g.fillStyle = C.ink; g.fill();
  }
  function earOf(g, W, back, c) {
    const a = -94, q = W.rad(a, 12), v = Math.cos(a * Math.PI / 180 + W.psi); if (back === v > 0.2 || v < -0.5) return; const w = back ? 0.62 : lerp(0.62, 1, clamp((v - 0.2) * 1.8));
    at(g, q[0] - (back ? 6 : 0), q[1], -0.08, w, () => { dot(g, 0, 0, 15.5, 21, C.ink); dot(g, 0.6, -0.6, 12, 17.4, c.skin); line(g, [[7, -9, 0.6], [-4, -11, 3.4], [-6, 0, 3], [2, 7, 0.8]], C.ink); }, 1);
  }
  /* m: w half width, l the corner on the braid side, r the other (- is up), top, open, skew, grit 0..1 clenched, tongue, cx where its middle is. One tooth is missing. She has it */
  function lipsOf(g, W, m) {
    const w = m.w, cx = m.cx || 0, belly = lerp(0.6, 0.92, clamp((m.open - 14) / 26)), sk = (m.skew || 0) * w * 0.5, cy = 2 * m.top - (m.l + m.r) / 2, low = m.top + m.open, U = [], D = [], n = 12;
    for (let i = 0; i <= n; i++) { const k = i / n, v = 1 - k, x = cx + v * v * -w + 2 * v * k * sk + k * k * w, y = v * v * m.l + 2 * v * k * cy + k * k * m.r, b = Math.pow(Math.sin(k * Math.PI), belly); U.push(W.to(x, 57 + y).slice()); D.push(W.to(x, 57 + lerp(y, low, b)).slice()); }
    if (m.open > 2.5) {
      g.beginPath(); U.forEach((q) => g.lineTo(q[0], q[1])); for (let i = n; i >= 0; i--) g.lineTo(D[i][0], D[i][1]); g.closePath(); g.fillStyle = C.ink; g.fill(); g.save(); g.clip();
      if (m.tongue > 0.05) { const q = D[n >> 1]; dot(g, q[0], q[1] + 5 - m.open * 0.1, Math.abs(U[n][0] - U[0][0]) * 0.3, m.open * 0.3 * m.tongue + 3, C.tongue); line(g, [[q[0], q[1] - m.open * 0.2, 0.6], [q[0], q[1] + 2, 2.2]], C.ink); }
      const N = cx > 18 ? 7 : 5, tw = Math.max(1, Math.abs(U[n][0] - U[0][0]) / N * 0.5 - 1); g.fillStyle = C.pale;
      for (let i = 0; i < N; i++) { const k = (i + 0.5) / N, j = Math.min(n - 1, k * n | 0), f = k * n - j; for (const [P, d] of m.grit > 0.35 ? [[U, 1], [D, -1]] : [[U, 1]]) { if (d > 0 && i === Math.round(N * 0.6)) continue; const x = lerp(P[j][0], P[j + 1][0], f), y = lerp(P[j][1], P[j + 1][1], f), th = d * (m.grit > 0.35 ? Math.max(1, (lerp(D[j][1], D[j + 1][1], f) - lerp(U[j][1], U[j + 1][1], f)) * 0.5 - 1.2) : Math.min(m.open * 0.6, 9.4)); g.fillRect(x - tw, Math.min(y - d * 4, y + th), tw * 2, Math.abs(th) + 4); } }
      g.restore();
    }
    const lip = (P, a, b) => line(g, P.filter((_, i) => i % 2 === 0).map((q, i, A) => [q[0], q[1], lerp(a, b, Math.sin(i / (A.length - 1) * Math.PI))]), C.ink); lip(U, 2.2, 5.6); if (m.open > 2.5) lip(D, 2.2, 4);
    for (const [q, f, z] of [[U[0], -1, m.l], [U[n], 1, m.r]]) if (q[2] > 0.2 && z < -3) line(g, [[q[0] + f * 1, q[1] - 8, 0.6], [q[0] + f * 6, q[1] - 1, 3.4], [q[0] + f * 4, q[1] + 8, 0.6]], C.ink);
  }

  const FRECKLES = [[47, 50], [60, 45], [57, 58]];                   // three on a cheek, the same three on all four
  /* p: yaw pitch, eyes, brows, mouth. c: the colors she has today. f 0..1: how far into the mirror. In there the eye on the far side is not hers alone */
  function head(g, t, p, c, f) {
    const drop = Math.max(0, p.mouth.open - 9) * 0.72, W = wrap(p.yaw, p.pitch, drop), h = H.face; H.hair.set(p.yaw); const eyeO = W.to(-37, 0).slice(), eyeI = W.to(37, 0).slice();
    if (C.edge !== C.ink) { h.halo(g, C.edge, 1.3, 2); H.hair.halo(g, C.edge, 1, 3.6); } H.hair.black(g, C.ink); earOf(g, W, true, c); h.draw(g, c.skin, C.ink);
    const dx = -Math.max(0, p.yaw) * 70 + Math.min(0, p.yaw) * -50 - p.near * 9 - f * 34 - p.gloom * 40, dusk = (fn) => { fn(C.ink); if (c.shade === C.ink) h.within(g, () => { g.translate(dx, 0); H.dark.clip(g); g.translate(-dx, 0); fn(c.skin); }); };
    h.within(g, () => {
      g.save(); g.translate(dx, 0); H.dark.fill(g, c.shade); g.restore();
      for (const [d, r] of [[1, 2.9], [-1, 2.9 * Math.max(f, smooth(0.31, 0.37, p.yaw))]]) for (const [x, y] of FRECKLES) { const q = W.to(x * d, y); if (q[2] > 0.42) dot(g, q[0], q[1], r * Math.min(1, q[2] + 0.1), r, C.ink); }
      for (const [P, d] of [[H.back, -1], [H.lock, 1]]) { g.beginPath(); BT.Ink.sample(P.map(([a, y, c1]) => { const q = W.rad(a, y); return { x: q[0], y: q[1], w: 0, c: !!c1 }; }), false, 6).forEach((q) => g.lineTo(q[0], q[1])); g.lineTo(d * 150, 60); g.lineTo(d * 150, -140); g.closePath(); g.fillStyle = C.ink; g.fill(); }
      lipsOf(g, W, p.mouth);
    });
    const one = (i, q, ink) => peep(g, q[0], q[1], q[2], i ? 1 : -1, { top: p.top[i], bot: p.bot[i], ang: p.ang[i], pupil: p.pupil, look: p.cross > 0.02 ? { x: lerp(p.look.x, i ? -1.14 : 1.14, p.cross), y: lerp(p.look.y, 0.3, p.cross) } : p.look, wide: p.wide, wince: p.wince[i] }, { ...c, line: ink });
    const bag = (i, q, ink) => { if (Math.abs(p.wince[i]) < 0.5) bagOf(g, q[0], q[1], q[2], i ? 1 : -1, ink); };
    const eye = (i, q) => { if (Math.abs(p.wince[i]) > 0.5 && !i) dusk((ink) => one(i, q, ink)); else one(i, q, C.ink); if (i) bag(i, q, C.ink); else dusk((ink) => bag(i, q, ink)); };
    if (f < 0.5 && p.yaw >= 0) eye(1, eyeI); eye(0, eyeO); if (f < 0.5 && p.yaw < 0) eye(1, eyeI);
    noseOf(g, p.yaw, p.pitch, c);
    const high = (i) => (p.brow[i][0] > 7 ? 7 + (p.brow[i][0] - 7) * 0.4 : p.brow[i][0]), top = -47 - Math.max(0, high(0), high(1)), cut = ([x, y, tip]) => W.to(x, Math.min(lerp(-50, y, clamp(W.to(x, y)[2] * 2)), Math.abs(x) > 70 ? 0 : tip ? top : top - 9)), hair = () => { g.beginPath(); H.fringe.forEach((a) => { const q = cut(a); g.lineTo(q[0], q[1]); }); g.lineTo(74, -90); g.lineTo(0, -112); g.lineTo(-74, -90); g.closePath(); };      // its teeth get shorter where her forehead turns away, and before her brows they step back
    hair(); g.fillStyle = C.ink; g.fill();
    if (p.gloom > 0.02) h.within(g, () => { const z = (p.gloom - 1) * 90 + p.pitch * 6; g.beginPath(); for (let i = 0; i <= 12; i++) { const q = W.to(-86 + i * 14.4, (i % 2 ? 4 : -12) - (i === 6 ? 6 : 0) + z); g.lineTo(q[0], q[1]); } g.lineTo(130, -140); g.lineTo(-130, -140); g.closePath(); g.fillStyle = C.ink; g.fill(); });
    if (p.gloom > 0.6) { if (f < 0.5) eye(1, eyeI); eye(0, eyeO); }
    for (const [i, x] of [[0, -37], [1, 37]]) {
      const q = W.to(x, -34), b = (ink) => browOf(g, W, x, [high(i), p.brow[i][1]], ink); if (q[2] < 0.16) continue; if (p.gloom > 0.5) b(c.skin); else if (i) b(C.ink); else dusk(b);
    }
    // combed until it hurts, and the crooked parting it hurts along: it runs down into her forehead
    const crown = (a, y) => { const th = a * Math.PI / 180 + p.yaw * TURN, r = 98 * Math.sqrt(Math.max(0, 1 - Math.pow((y + 28) / 95, 2))); return [r * Math.sin(th), y, Math.cos(th)]; };
    for (const q of pot === 'full' ? H.comb : H.comb.concat(H.fine)) { const P = q.map(([a, y, w]) => { const k = crown(a, y); return [k[0], k[1], w * clamp(k[2] * 1.6), k[2]]; }); const z = smooth(0.1, 0.4, Math.min(...P.map((k) => k[3]))); if (z > 0.05) line(g, P.map((k) => [k[0], k[1], k[2] * z]), c.gloss, Math.max(1.01, 6 * z)); }          // round the side of her head it gets thin, and then it is gone
    { const P = PARTING.map(([a, y, w]) => { const k = crown(a, y); return [k[0], k[1], w, 1, k[2]]; }), [x, y] = P[2], q = cut([23, -84]).slice(), l = Math.hypot(q[0] - x, q[1] - y) || 1, dx = (q[0] - x) / l, dy = (q[1] - y) / l, mx = x + dx * l * 0.4, my = y + dy * l * 0.4;
      if (P[1][4] > 0.15 && f < 0.5) { line(g, [...P, [mx, my, 5]], c.skin); g.beginPath(); g.moveTo(mx + dy * 2.5, my - dx * 2.5); for (const e of [[26, -77], [19, -77]]) { const a = cut(e); g.lineTo(a[0], a[1]); } g.lineTo(mx - dy * 2.5, my + dx * 2.5); g.closePath(); g.fillStyle = c.skin; g.fill(); } }
    earOf(g, W, false, c);
    if (p.sweat > 0.5) for (let i = 0; i < 2; i++) { const u = (t * 1.1 + i * 0.45) % 1, d = i % 2 ? 1 : -1; F.drop(g, d * (76 + u * 40), -60 - i * 8 + u * u * 110, 9.5 * p.sweat * (1 - u * 0.4), d > 0 ? 1 : 2.14, C.pale, C.ink); }
    if (BT.Doodles) {
      const m = W.to(p.mouth.cx || 0, 57 + p.mouth.top), b = W.to(f > 0.5 ? 37 : 4, -50), far = eyeI[2] < 0.42 && f < 0.5, two = [[eyeO[0], eyeO[1], 27 * Math.min(1, eyeO[2])], [eyeI[0], eyeI[1], 27 * Math.min(1, eyeI[2])]];
      BT.Doodles.draw(g, t, { eyes: far ? [two[0]] : p.more ? two.concat(p.more) : two, mouth: [m[0], m[1], Math.max(24, p.mouth.w)], chin: [f > 0.5 ? 37 : W.to(0, 84)[0], 88 + drop], brow: [b[0], b[1], 44], top: [f > 0.5 ? 37 : p.yaw * 8, -98, f > 0.5 ? 92 : 62, 36], k: 0.95, echo: p.echo });
    }
  }

  /* one braid each, on the outside: together they have a pair. It is as stiff as a scorpion's tail and has the same opinions.
     lift -1 hanging .. 0 hooked .. 1 straight up. 0,0 is where it leaves the head, behind the ear */
  const HOOK = { rest: [1.72, 1.86, 2.1, 2.6, 3.3, 4.05], up: [2.9, 3.5, 3.95, 4.3, 4.55, 4.7], limp: [1.75, 1.68, 1.62, 1.58, 1.54, 1.5] };
  function braidOf(g, t, lift, wag, c, sd) {
    const n = 6, P = [], to = lift > 0 ? HOOK.up : HOOK.limp, z = Math.min(1.15, Math.abs(lift)); let x = 0, y = 0;
    for (let i = 0; i < n; i++) { const a = lerp(HOOK.rest[i], to[i], z) + Math.sin(t * 1.5 - i * 0.55 + sd) * 0.05 * wag * (0.3 + i * 0.4), r = 16.5 - i * 1.3, st = 14.6 - i * 0.7; P.push([x, y, a, r]); x += Math.cos(a) * st; y += Math.sin(a) * st; }
    const a = P[n - 1][2], rim = C.edge !== C.ink; for (const e of rim ? [3.4, 0] : [0]) for (const [d, l] of [[-0.42, 22], [0.05, 30], [0.46, 20]]) { const b = a + d + Math.sin(t * 2.1 + d * 4 + sd) * 0.06 * wag; line(g, [[x - Math.cos(a) * 6, y - Math.sin(a) * 6, 13 + e], [x + Math.cos(b) * l * 0.5, y + Math.sin(b) * l * 0.5, 9 + e], [x + Math.cos(b + d * 0.6) * (l + e), y + Math.sin(b + d * 0.6) * (l + e), 0.6 + e * 0.5]], e ? C.edge : C.ink); }
    for (const d of [-1, 1]) { g.beginPath(); for (const [px, py, pa, r] of P) at(g, px, py, pa, r / 16, () => { { g.moveTo(-9, 0); g.bezierCurveTo(-8, d * 13, 2, d * 19, 12, d * 13); g.bezierCurveTo(17, d * 8, 12, d * 1, 6, -d * 4); g.bezierCurveTo(0, -d * 6, -8, -d * 4, -9, 0); g.closePath(); } }); if (rim) { g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = C.edge; g.stroke(); } g.fillStyle = C.ink; g.fill(); }
    gather(g, c.gloss, () => P.forEach(([px, py, pa, r], i) => at(g, px, py, pa, r / 16, () => { const d = i % 2 ? 1 : -1; line(g, [[9, d * 13, 0.8], [11, d * 6, 4.4], [6, -d * 1, 4.4], [-3, -d * 4, 0.8]], c.gloss); })));      // one strand over, one strand under
    bowOf(g, t, x, y, a, 0.86, c, sd);
  }
  /* tied with their own wool */
  function bowOf(g, t, x, y, a, k, c, sd) {
    at(g, x, y, a + Math.PI / 2, k, () => {
      const f = Math.sin(t * 1.9 + sd) * 0.07; gather(g, C.ink, () => { for (const d of [-1, 1]) line(g, [[d * 2, 2, 5], [d * 9, 13 + f * 20, 7], [d * (13 + f * 30), 26, 6]], C.ink); }); gather(g, c.wool, () => { for (const d of [-1, 1]) line(g, [[d * 2, 2, 1.6], [d * 9, 13 + f * 20, 3.4], [d * (13 + f * 30), 24.6, 2.6]], c.wool); });
      for (const [e, col] of [[2.6, C.ink], [0, c.wool]]) for (const d of [-1, 1]) at(g, 0, 0, d * (0.12 + f), 1, () => { g.beginPath(); g.moveTo(0, -3 - e); g.bezierCurveTo(d * 8, -14 - e, d * (23 + e), -15 - e, d * (23 + e), -2); g.bezierCurveTo(d * (23 + e), 10 + e, d * 8, 8 + e, 0, 4 + e); g.closePath(); g.fillStyle = col; g.fill(); });
      for (const d of [-1, 1]) line(g, [[d * 5, -1, 0.6], [d * 12, -3, 2.6], [d * 17, -4, 0.6]], C.ink); dot(g, 0, 0, 6, 6.6, C.ink); dot(g, 0, 0, 3.8, 4.4, c.wool);
    });
  }

  /* A hand on the page rests most of the time. key: the numbers it depends on (null: it is not at rest). As long as they stay what they were it is one stamp, on the very pixels it was painted on, and while they move it is drawn. box: [left, top, right, bottom] of it.
     One small canvas, there from the first rehearsal on. Whoever has bent the brush (the map by night, a head cut off its body) gets the drawing itself */
  function hold(list) {
    let cv = null, was = null, on = null, x = 0, y = 0, e = 0, f = 0; const own = Object.prototype.hasOwnProperty, near = (p, q) => !!p && p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) < 0.004);
    const h = { bake() {}, free() { if (cv) BT.Ink.drop(cv); cv = was = on = null; }, draw(g, key, box, paint) {
      if (!key || own.call(g, 'drawImage') || own.call(g, 'save')) { was = null; paint(g); return; } const v = Stage.view, m = g.getTransform(), k = [m.a * 99, m.b * 99, m.c * 99, m.d * 99, v.W, v.H, v.dpr, v.cx, Stage.epoch || 0].concat(key);
      if (!near(on, k)) {
        const X = [box[0], box[2]].flatMap((p) => [box[1], box[3]].map((q) => m.a * p + m.c * q + m.e)), Y = [box[0], box[2]].flatMap((p) => [box[1], box[3]].map((q) => m.b * p + m.d * q + m.f)), l = Math.floor(Math.max(-30, Math.min(...X))), t = Math.floor(Math.max(-30, Math.min(...Y))), w = Math.ceil(Math.min(v.W * v.dpr + 30, Math.max(...X))) - l, d = Math.ceil(Math.min(v.H * v.dpr + 30, Math.max(...Y))) - t;
        if (w > 0 && d > 0 && (!cv || cv.width < w || cv.height < d) && !(cv && near(was, k))) { if (cv) BT.Ink.drop(cv); cv = BT.Ink.canvas(w + 2, d + 2); on = null; }
        if (!near(was, k) || g.canvas.width < 16 || !cv || cv.width < w || cv.height < d) { was = k; paint(g); return; }
        const q = cv.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, cv.width, cv.height); q.setTransform(m.a, m.b, m.c, m.d, m.e - l, m.f - t); q.save(); paint(q); q.restore(); on = k; x = l; y = t; e = m.e; f = m.f;
      }
      was = k; g.save(); g.setTransform(1, 0, 0, 1, x + Math.round(m.e - e), y + Math.round(m.f - f)); g.drawImage(cv, 0, 0); g.restore();
    } };
    list.push(h); return h;
  }
  /* many strokes of one color are one fill: whatever fn draws with line() and dot() is gathered and painted once. Nothing in it may be mirrored against the rest, or it would cut holes */
  function gather(g, color, fn) {
    const P = Object.getPrototypeOf(g); if (g.fill !== P.fill) { fn(); return; } let any = false; const first = (x, y) => { g.lineTo = P.lineTo; g.moveTo(x, y); }; g.beginPath(); g.beginPath = () => { any = true; g.lineTo = first; }; g.fill = () => {}; g.lineTo = first;
    try { fn(); } finally { delete g.lineTo; delete g.fill; delete g.beginPath; } if (any) { g.fillStyle = color; g.fill(); }
  }

  /* ================================================================ THE SWEATER
     There is one of it. It has two necks and two sleeves, which is the usual number of sleeves */
  const HOME = { x: -102, y: -224, k: 0.97 }, NECK = { x: -102, y: -97 };
  const TOP = [[-470, 80], [-404, -10], [-322, -48], [-238, -68], [-170, -84], [-102, -92], [-40, -82], [0, -74]];
  /* a stripe that was knitted: both its edges go up and down by one big stitch. w(x): how wide it is there */
  function knit(on, x0, x1, w) {
    return new BT.Ink.Shape(() => { const U = [], D = [], n = Math.round((x1 - x0) / 23.5) * 2; for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), y = on(x) + (i % 2 ? 3.4 : -3.4); U.push(x, y - w(x) / 2); D.push([x, y + w(x) / 2]); } for (let i = D.length - 1; i >= 0; i--) U.push(D[i][0], D[i][1]); return [[new Float32Array(U)]]; });
  }
  /* a picture of a part of them, one for either pot: draw(g) takes the one the brush is in. They go on a list, and are let go with the scene */
  const picture = (list, draw, box, o) => { const q = {}; for (const which of TONES) list.push(q[which] = Object.assign(F.sprite((g) => dyed(which, () => draw(g)), box, o), { pot: which })); return { draw: (g) => q[pot].draw(g) }; };
  function buildSweater() {
    seed(210600); const full = TOP.concat(TOP.slice(0, -1).reverse().map(([x, y]) => [-x, y])), edge = BT.Ink.sample(pts(full.map(([x, y]) => `${x},${y}`).join(' ')), false, 5), T = (x) => { let i = 1; while (i < edge.length - 1 && edge[i][0] < x) i++; const a = edge[i - 1], b = edge[i]; return lerp(a[1], b[1], clamp((x - a[0]) / ((b[0] - a[0]) || 1))); };
    H.body = form(`${full.map(([x, y]) => `${x},${y}`).join(' ')} 470,130! -470,130!`, { w: [3, 8], shade: 1.4, rough: 0.8, step: 7 });
    // in ink the light comes from between them: towards the shoulders the black stripes grow, and of the others only a thread is left
    const bands = (w) => merge(...[20, 56, 92].map((d, i) => knit((x) => T(x) + d + i * 2.4 * Math.cos(x * 0.0306), -470, 470, w))); H.bands = { full: bands(() => 18.5), bare: bands((x) => 17 + 16 * smooth(90, 300, Math.abs(x))) };
    H.cool = blot('-480,-20! -396,-50 -300,-70 -262,-76! -276,-40 -254,0 -276,50 -262,140! -480,140!', { rough: 1.4, step: 7 });
    H.under = blot('-160,-104! -158,-72 -132,-60 -102,-56 -72,-60 -46,-72 -44,-104!', { rough: 0.8 });
    // it does not bend, it only goes up and down: one picture by day, one in the mirror. The collars in front of the necks are another one
    const print = (draw, box) => picture(H.sprites, (g) => { const was = g0; g0 = g; try { draw(g); } finally { g0 = was; } }, box, { still: true }); H.paws = [hold(H.sprites), hold(H.sprites)];
    H.wool = [DAY, GLASS].map((c) => ({ body: print((g) => { H.body.draw(g, c.stripe, C.ink); H.body.within(g, () => { if (pot === 'full') both(() => H.cool.fill(g, c === DAY ? PALETTE.deep : PALETTE.hot)); H.bands[pot].fill(g, C.ink); both(() => H.under.fill(g, C.ink)); }); both(() => rollOf(g, NECK.x, NECK.y, 42, false, c)); }, [-482, -128, 482, 142]), roll: print((g) => rollOf(g, NECK.x, NECK.y, 42, true, c), [-164, -124, -40, -58]) }));
  }
  /* the roll at the top of the collar. x, y its middle, r half its width */
  function rollOf(g, x, y, r, front, c) {
    const z = r / 42, q = front ? [[x - r, y - 7 * z, 18], [x - r * 0.64, y + 5 * z, 22], [x, y + 10 * z, 24], [x + r * 0.64, y + 5 * z, 22], [x + r, y - 7 * z, 18]] : [[x - r, y - 7 * z, 18], [x - r * 0.57, y - 15 * z, 20], [x, y - 18 * z, 20], [x + r * 0.57, y - 15 * z, 20], [x + r, y - 7 * z, 18]];
    tube(g, q, front ? c.wool : C.ink, { w: [2.6, 6.4], shade: 1.6, ink: C.ink, round: 1 }); if (!front) return;
    // ribs: a wider collar has more of them. They come round its two ends and grow, the ones in the middle stay where they are
    gather(g, C.ink, () => { for (let i = -9.5; i < 10; i++) { const X = i * 13.67, k = smooth(0, 7, r + 4 - Math.abs(X)), u = X / (r - 1), Y = y + (10 - u * u * 16) * z; if (k > 0.05) line(g, [[x + X - u * 3, Y - 10 * k, 1.2 * k], [x + X + u * 2.2, Y, 4.2 * k], [x + X + u * 0.5, Y + 9 * k, 1.2 * k]], C.ink, Math.max(1.01, 4.2 * k)); } });
  }
  /* nobody knows how long it is */
  function neckOf(g, x, y, bend, c) {
    const L = Math.max(4, NECK.y + 6 - y), q = [[x, y, 48], [lerp(x, NECK.x, 0.5) + bend, y + L * 0.5, 47 - Math.min(8, L * 0.03)], [NECK.x, NECK.y + 6, 53]];
    tube(g, q, c.stripe, { w: [2.6, 6], shade: 2.6, ink: C.ink, inside: (k, s, N) => { F.stripes(k, s, N, { gap: 11, start: 0, bow: 7, color: C.ink }); k.fillStyle = C.ink; k.beginPath(); s.forEach((p) => k.lineTo(p[0] - 60, p[1])); for (let i = s.length - 1; i >= 0; i--) k.lineTo(s[i][0] - s[i][2] * 0.27, s[i][1]); k.fill(); dot(k, x, y + 4, 40, 28, C.ink); } });
  }
  /* pulled up over the nose. y is where it ends now */
  function cowlOf(g, x, y, r, c) {
    if (y < NECK.y - 20) tube(g, [[NECK.x, NECK.y + 8, 74], [lerp(NECK.x, x, 0.6), lerp(NECK.y, y, 0.5), lerp(80, r * 2, 0.7)], [x, y, r * 2 - 4]], C.ink, { w: [3, 7], shade: 2.6, ink: C.ink, blunt: -0.26 });
    rollOf(g, x, y, r, true, c);
  }

  /* ================================================================ THE ROOM
     Somebody hung two sheets of paper on this wall, and neither of them is a sentence. Everything else on it is there twice as well: the cherries, and the girls somebody cut out of one piece of paper, two in every jumper.
     It is painted twice, in the dark and in the light. The light is the shape one sees the second picture through, and it swings with the bulb */
  const say = (g, str, x, y, size, color, align = 'center', font = 'Hand') => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, x, y); };
  /* side -1 1: where its lines begin. They end where the other one's begin */
  function sheet(g, x, y, w, h, a, text, size, side, paper, back) {
    at(g, x, y, a, 1, () => {
      if (back) g.scale(-1, 1); form(`${-w / 2},${-h / 2}! ${w / 2 - 2},${-h / 2 - 2}! ${w / 2},${h / 2 - 12}! ${w / 2 - 12},${h / 2}! ${-w / 2 + 1},${h / 2 + 1}!`, { w: [2, 5], rough: 0.8 }).draw(g, paper, C.ink);
      text.forEach((q, i) => say(g, q, side * (w / 2 - 10), -h / 2 + 18 + i * size * 1.02, size, C.note, side < 0 ? 'left' : 'right')); dot(g, 1.2, -h / 2 + 2, 4.6, 4.6, C.ink);
    });
  }
  const LEFT = [['I will not', 'finish my', 'I will not', 'finish my'], ['I will not', 'finish', 'my']], RIGHT = [["sister's", 'sentences.', "sister's", 'sentences.'], ["sister's", 'senten-', 'ces.']];
  /* back: as the mirror has it, and there it hangs crooked. Nothing that matters is higher than 42 below the upper edge: the line with their rule lies there */
  function notes(g, v, paper, back) {
    const r = Math.min(v.r, 400), slim = r < 330 ? 1 : 0; if (r < 275) return;       // on a tall phone there is only a corner left for them, and across there is none
    [-1, 1].forEach((d) => { const q = (back ? -d : d) < 0 ? LEFT[slim] : RIGHT[slim], a = (back ? -0.13 : 0.06) * d; if (slim) sheet(g, d * (r - 47), v.t + 82, 84, 66, a, q, 17, back ? -d : d, paper, back); else sheet(g, d * Math.min(302, r - 62), Math.max(-248, v.t + 92) + (back ? 10 * d : 0), 106, 94, a, q, 19.5, back ? -d : d, paper, back); });
  }
  /* they were cut out of one piece of paper, and nobody took the trouble to cut between the two */
  function dolls(g, color) {
    const n = 10, step = 84, sag = (x) => -116 - 40 * Math.pow(Math.abs(x) / 320, 1.5);
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * step, y = sag(x), up = (d) => sag(x + d * step / 2) - y + 27; at(g, x, y, 0, 1, () => {
      for (const d of [-1, 1]) {
        dot(g, d * 11.5, 1, 9.6, 10, color); line(g, [[d * 18, 4, 4], [d * 23, 9, 5], [d * 24.5, 15, 4]], color); line(g, [[d * 11.5, 8, 7], [d * 11.5, 20, 7]], color);
        line(g, [[d * 12, 21, 9], [d * 27, lerp(21, up(d), 0.55), 7], [d * (step / 2 + 0.6), up(d), 7]], color); for (const e of [6, 17]) line(g, [[d * e, 54, 6], [d * e, 70, 5.6], [d * (e + 4), 71.6, 4.6]], color);
      }
      g.fillStyle = color; g.beginPath(); for (const [x1, y1] of [[-17, 17], [17, 17], [19, 32], [29, 56], [10, 59], [-10, 59], [-29, 56], [-19, 32]]) g.lineTo(x1, y1); g.closePath(); g.fill();
    }); }
  }
  function cherries(g, color) {
    for (let r = 0; r < 8; r++) for (let i = -6; i <= 6; i++) { const x = (i + (r % 2 ? 0.5 : 0)) * 78, y = -388 + r * 52; if (Math.abs(x) > 430) continue; const a = 0.16 * F.hash(i * 13 + r * 5); at(g, x, y, a, 1, () => { dot(g, -9, 11, 7.6, 7.4, color); dot(g, 9, 13, 7.6, 7.4, color); line(g, [[-8, 5, 2], [-4, -6, 2.4], [3, -14, 3]], color, 1); line(g, [[9, 6, 2], [7, -5, 2.4], [3, -14, 3]], color, 1); }); }
  }
  function paintWall(g, v, lit) {
    seed(210800); g.fillStyle = lit ? C.lit : C.wall; g.fillRect(-520, -560, 1040, 1700); cherries(g, lit ? C.litPrint : C.print); dolls(g, lit ? C.litDoll : C.doll); notes(g, v, lit ? C.litPage : C.page);
    if (!lit) { for (const d of [-1, 1]) feather(`${d * (v.r + 6)},-420 ${d * (v.r + 6)},10`, { n: 34, len: [16, 54], w: 11, dir: d > 0 ? Math.PI : 0, flat: 1 }).fill(g, C.ink); }
  }
  /* it stands in front of them. They have been counting */
  function drawDesk(g) { g.fillStyle = C.ink; g.fillRect(-540, 3, 1080, 1700); H.sill.fill(g, C.far); for (const q of H.days) q.fill(g, C.mark); }
  function buildDays() { const Q = rnd(5), a = [], b = []; for (const m of [1, -1]) for (let r = 0; r < 6; r++) { const y = 36 + r * 46, x = -330 + Q.range(-5, 7); for (let i = 0; i < 4; i++) a.push(brush(`${m * (x + i * 11)},${y + Q.range(-3, 3)},3.6 ${m * (x + i * 11 + Q.range(-3, 3))},${y + 27 + Q.range(-4, 4)},2.2`, { rough: 0.5 })); if (r < 5) b.push(brush(`${m * (x - 9)},${y + 21},2.4 ${m * (x + 43)},${y + 4},3.6`, { rough: 0.5 })); } H.days = [merge(...a), merge(...b)]; H.sill = merge(brush('-520,15,2 -140,12,4.4 240,15,3 520,12,2', { rough: 1, dry: 0.2 }), brush('-520,27,.8 -60,25,2.2 520,28,.8', { rough: 1, dry: 0.3 })); }
  /* somebody pushes the mirror up against them, and it does not survive that either. MID is where the crack begins */
  const MID = [0, -206];
  function paintGlass(g, v) {
    seed(210960); const Q = rnd(44), n = 13, A = Array.from({ length: n }, (_, i) => (i + Q.range(-0.24, 0.24)) / n * TAU + 0.2), P = A.map((a) => { const q = [[MID[0], MID[1]]]; let b = a; for (let r = 130; r < 640; r += 92) { b = a + Q.range(-0.05, 0.05); q.push([MID[0] + Math.cos(b) * r, MID[1] + Math.sin(b) * r]); } return q; });
    // in every piece of it there is one of them, and she has been awake longer than you
    for (const [x, y, z, lid, d] of [[v.r - 56, -142, 1, 0.42, -1], [56 - v.r, -116, 0.86, 0.56, 1]]) if (v.r > 330) at(g, x, y, 0.1 * d, z, () => { dot(g, 0, 0, 31, 30, C.ink); dot(g, 0, 0, 27, 26, C.peer); g.save(); g.beginPath(); g.ellipse(0, 0, 27, 26, 0, 0, TAU); g.clip(); dot(g, d * 9, 5, 8, 8, C.ink); g.fillStyle = C.ink; g.fillRect(-30, -30, 60, 4 + 52 * lid); g.fillStyle = C.ray; g.fillRect(-30, -30, 60, 52 * lid); g.restore(); line(g, [[-22, 33, 0.8], [-4, 38, 4], [18, 33, 0.8]], C.peer, 1); line(g, [[-30, -36, 2], [0, -45, 7], [28, -38, 2]], C.peer); });
    const crack = (q, w) => { line(g, q.map(([x, y], i) => [x, y, w + 4.4, 1]), C.ink); line(g, q.map(([x, y], i) => [x, y, Math.max(1.4, w - i * 0.3), 1]), C.crack, 1); };
    P.forEach((q, i) => { const z = P[(i + 1) % n], j = 2 + (i % 2); crack([q[j], [lerp(q[j][0], z[j][0], 0.45) * 0.95, lerp(q[j][1] - MID[1], z[j][1] - MID[1], 0.5) * 0.95 + MID[1]], z[j + (i % 3 === 0 ? 1 : 0)]], 2.6); }); P.forEach((q) => crack(q, 4.6)); notes(g, v, C.page, true);
    for (const d of [-1, 1]) feather(`${d * (v.r + 6)},-420 ${d * (v.r + 6)},10`, { n: 34, len: [24, 84], w: 13, dir: d > 0 ? Math.PI : 0, flat: 1 }).fill(g, C.ink);
  }
  function buildRoom() {
    seed(210950); buildDays(); seed(210700); H.rays = merge(...Array.from({ length: 13 }, (_, i) => { const a = i / 13 * TAU, w = TAU / 26, q = (b, r) => `${(Math.cos(b) * r).toFixed(1)},${(Math.sin(b) * r).toFixed(1)}!`; return blot(`0,0! ${q(a - w * 0.5, 760)} ${q(a + w * 0.5, 760)}`, { step: 90 }); }));
    H.wet = blot(F.star(19, 78, 108, 31), { rough: 2 }); H.zag = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => 46 * F.hash(i * 7 + 3));
    { const Q = rnd(9), n = 30, P = []; for (let i = 0; i < n * 2; i++) { const a = (i + (i % 2 ? Q.range(-0.3, 0.3) : 0)) / (n * 2) * TAU, r = i % 2 ? Q.range(196, 232) : Q.range(262, 352); P.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * 0.94).toFixed(1)}!`); } H.glow = blot(P.join(' '), { rough: 1.6, step: 9 });
      H.rip = merge(...Array.from({ length: 44 }, (_, i) => { const a = (i + Q.range(-0.35, 0.35)) / 44 * TAU, r = Q.range(138, 196), r1 = r + Q.range(54, 110), c = Math.cos(a), q = Math.sin(a) * 0.94; return brush(`${(c * r).toFixed(1)},${(q * r).toFixed(1)},.5 ${(c * (r + r1) / 2).toFixed(1)},${(q * (r + r1) / 2).toFixed(1)},3.4 ${(c * r1).toFixed(1)},${(q * r1).toFixed(1)},5.6`, { rough: 0.8 }); })); }       // light, and the dark that grows into it from all sides
    for (const [k, draw] of [['dark', (g, v) => paintWall(g, v, false)], ['lit', (g, v) => paintWall(g, v, true)], ['glass', paintGlass]]) for (const [n, which] of [['', 'bare'], ['Dusk', 'dusk'], ['Full', 'full']]) if (k === 'lit' || n !== 'Dusk') L[k + n] = Stage.layer((g, v) => dyed(which, () => draw(g, v)), 0.6);
  }
  /* s.flood. Up to 0.3, and all of it by 0.15, because the game may stop there, one single thing in the room gets its colour back: the light. After that nothing, until the last blow: then all the rest of it, their own colours too, breaks
     out of the two of them and over everything. fn paints once with the pot it is given; only while it runs is anything painted twice */
  const soaked = (s) => clamp(((s.flood || 0) - 0.36) / 0.6);
  function twice(g, s, fn) {
    const k = soaked(s); if (k < 1) dyed('bare', fn); if (k <= 0) return; if (k >= 1) return dyed('full', fn);
    g.save(); g.translate(0, -180); H.wet.clip(g, (x, y, o) => { const z = 0.4 + 7 * k * (0.35 + 0.65 * k); o[0] = x * z; o[1] = y * z; }); g.translate(0, 180); dyed('full', fn); g.restore();
  }
  /* paint(which) in ink, and the colour of the light runs over it from the left */
  function one(g, s, paint) {
    const f = smooth(0.02, 0.15, s.flood || 0); if (pot === 'full') return paint('Full'); if (f >= 1) return dyed('dusk', () => paint('Dusk')); paint(''); if (f <= 0) return;
    const X = lerp(-430, 500, f); g.save(); g.beginPath(); g.moveTo(-600, -720); H.zag.forEach((z, i) => { const y = -480 + i * 51; g.lineTo(X + z, y); g.lineTo(X + z + 9, y + 51); }); g.lineTo(-600, 80); g.closePath(); g.clip(); dyed('dusk', () => paint('Dusk')); g.restore();
  }

  /* ================================================================ POSES
     Everything is said from Ida's side: x 0 is the middle, minus is outside, plus is where the sister sits. Ada is Ida the other way round.
       x y turn size (from HOME)      yaw -1 away .. 0 at you .. 1 at her      pitch - chin up, + chin down      hide 0..1 into the collar
       top bot ang wince   [eye on the braid side, the other one]: lids, slant + angry, wince 1 screwed shut, -1 a laughing arc
       pupil wide cross (1 squints at her own nose)      lead [x, y, weight] where the eyes go instead      brow [[up, slant], [up, slant]]
       mouth see lipsOf      tail wag of the braid      gloom the fringe's shadow comes down      sweat
       up 0 her hand is on the page .. 1 it is up here: hand [x, y], wrist, fingers, elbow, flip -1 thumb inside, back 1 we see the back of it
       wool 1 she has one handle of the skipping rope      rope [x, y] how far its middle hangs or flies      over 1 the arm passes over the page      front who is in front */
  const { open: OPEN, fist: FIST, point: POINT, limp: LIMP } = F.hand;
  const PEAK = { curl: [0.02, 0, 0.02, 0.06], spread: 0.16, thumb: -0.32, tuck: 0.1, lean: 0.03 }, TWO = { curl: [0.06, 0.02, 0.92, 1], spread: 0.5, thumb: 0.6, tuck: 0.6, lean: 0 }, NAILS = { curl: [0.5, 0.56, 0.62, 0.7], spread: 0.15, thumb: 0.3, tuck: 0.4, lean: 0 };
  const REST = {
    x: 0, y: 0, turn: 0, size: 1, yaw: 0.06, pitch: 0, hide: 0, bend: 0, top: [0.36, 0.36], bot: [0, 0], ang: [0, 0], wince: [0, 0], pupil: 0.26, wide: 0, cross: 0, lead: [0, 0, 0], brow: [[0, 0], [0, 0]],
    mouth: { w: 21, l: 3, r: -4, top: 1, open: 0, skew: 0.4, grit: 0, tongue: 0, cx: 0 }, tail: 0, wag: 1, gloom: 0, sweat: 0,
    up: 0, hand: [-150, -80], wrist: 0, fingers: LIMP, elbow: [-226, 40], flip: 1, back: 1, wool: 0, rope: [0, 0], over: 0, front: 0, drum: 1, grip: 0,
  };
  const M = (o) => Object.assign({ l: 0, r: 0, top: 0, open: 0, skew: 0, grit: 0, tongue: 0 }, o), full = (o) => F.mix(REST, o, 1);
  const SHOCK = full({ x: -4, y: -30, turn: -0.07, yaw: 0, pitch: -0.3, top: [-0.1, -0.1], wide: 1, pupil: 0.1, brow: [[19, -0.6], [21, -0.6]], mouth: M({ w: 13, l: 5, r: 5, top: -2, open: 18 }), tail: 1, wag: 3, sweat: 1, up: 1, hand: [-170, -88], wrist: -0.14, fingers: OPEN, elbow: [-226, 44], flip: -1, back: 0, drum: 0, grip: 1 });
  const TOLD = full({ y: 5, yaw: 0.66, turn: 0.04, top: [0.5, 0.5], lead: [0.95, 0.02, 1], brow: [[2, 0], [6, -0.1]], mouth: M({ w: 17, l: 2, r: 1, top: 2, skew: 0.3 }), drum: 0 });
  const PEER = full({ yaw: 0.6, turn: 0.02, top: [0.36, 0.36], lead: [0.95, -0.1, 1], brow: [[9, -0.1], [-2, 0.1]], drum: 0 });
  const shiver = (x) => (Stage.calm ? 0 : Math.sin(x));
  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  /* two heads on two necks: one is hit, she hits the other, the other hits her back. Below 0 Ida is out, above it Ada is. Contact is at 0 */
  const CONK = 0.055, conk = (mt) => (mt < CONK ? -0.5 * (1 - mt / CONK) : Math.sin((mt - CONK) / 0.24 * Math.PI) * Math.exp(-(mt - CONK) * 1.9));
  const ouch = (out, b, mt, t) => ({ x: -(34 + 52 * b) * out, y: -8 + 20 * out * b, turn: -(0.2 + 0.5 * b) * out, yaw: 0.1 - 0.2 * out, tail: 0.9, wag: 4, drum: 0, grip: 1, sweat: 0.6 * b, brow: [[-4, 0.6], [12, -0.5]] });

  const tic = (u) => (u > 0 && u < 0.24 ? Math.abs(Math.sin(u / 0.12 * Math.PI)) : 0);       // an eyelid that has had enough, twice
  const IDA = {
    idle: REST,
    /* one pair of hands, thumbs down, fingers up, like a villain in a chair. It takes both of them */
    smug: (mt, t) => { const wink = track(mt, [[0.3, 0], [0.38, 1], [0.62, 1], [0.72, 0]]), tap = Math.abs(Math.sin(t * 4.6)); return { x: 8, y: 3, turn: 0.12, yaw: 0.24, pitch: 0.1, top: [lerp(0.46, 1, wink), 0.46], bot: [0.12 + 0.3 * wink, 0.18], lead: [0, 0.2, 0.7], brow: [[8 - 14 * wink, -0.05], [9, -0.05]], mouth: M({ w: 31, l: -12, r: -10, top: 3, open: 8, grit: 1 }), tail: 0.25, up: 1, hand: [-54 - tap * 5, -38], wrist: 0.46 - tap * 0.02, fingers: PEAK, elbow: [-172, 40], drum: 0 }; },
    /* nose to nose. The heads stay where they are, but the eyes have noticed you */
    think: (mt, t) => ({ x: track(mt, [[0.02, 3], [0.08, -4], [0.24, 9], [0.36, 4]]), y: 7, turn: track(mt, [[0.02, 0], [0.09, -0.05], [0.24, 0.16], [0.38, 0.12]]), yaw: track(mt, [[0.03, 0.06], [0.08, -0.04], [0.21, 1.04], [0.32, 1]]), top: [0.3, 0.3], lead: track(mt, [[0.46, [0.95, 0.05, 1]], [0.54, [-0.12, 0.12, 1]], [1.5, [-0.12, 0.12, 1]], [1.58, [0.95, 0.05, 1]]]), brow: [[-1, 0.4], [-1, 0.4]], mouth: M({ w: 19, l: -2, r: 1, top: 1, open: (mt % 1.2) > 0.12 && (mt % 1.2) < 0.4 ? 3 + 5 * Math.abs(Math.sin(t * 17)) : 0 }), tail: 0.12, drum: 0 }),
    /* she has already been through it when her sister gets there */
    rattled: (mt, t) => track(mt, [[0, SHOCK], [0.56, full({ ...SHOCK, x: -4 + shiver(t * 38) * 1.4, hand: [-170 + shiver(t * 33) * 2, -88] })], [0.76, TOLD], [1.3, TOLD]]),
    hurt: (mt, t, s) => { const b = force(s), k = conk(mt), out = Math.max(0, -k), z = smooth(0.7, 1.3, mt); return { ...ouch(out, b, mt, t), x: 10 * (1 - z) - (34 + 52 * b) * out, wince: [mt < 0.5 || out > 0.3 ? 1 : 0, mt < 0.42 ? 1 : 0], top: [0.1, 0.1], pupil: 0.12, cross: z * 0.6, lead: [0.5 * Math.cos(t * 9), 0.5 * Math.sin(t * 9), 0.8], mouth: M({ w: 20 + 8 * b, l: 7, r: 3, top: -3, open: 12 + 12 * b * Math.exp(-mt * 2) }), up: 0 }; },
    /* it was her */
    dread: (mt, t) => ({ x: 2 + shiver(t * 37) * 1.1, y: 46, hide: 0.62, yaw: 0.3, pitch: -0.2, top: [-0.1, -0.1], wide: 1, pupil: 0.1, lead: [0.05, 0.5, 0.7], brow: [[17, -0.8], [19, -0.8]], tail: 0.9, wag: 4, sweat: 1, up: 1, hand: [34, -62], wrist: 0.98 + shiver(t * 31) * 0.02, fingers: POINT, elbow: [-112, 34], flip: 1, back: 1, front: 1, drum: 0 }),
    /* chin down, lights out, and a skipping rope tight between two fists */
    windup: (mt, t) => { const k = smooth(0.05, 0.75, mt), j = Stage.calm ? 0 : k, see = 1 - smooth(0.16, 0.3, mt); return { y: 14 * k, x: shiver(t * 43) * 0.9 * j, yaw: 0.05 + 0.6 * see, pitch: 0.75 * k, turn: 0.05, size: 1 + 0.03 * k, top: [0.26, 0.26], ang: [0.9, 0.9], pupil: 0.15, lead: [0.9, 0, see], brow: [[-3, 0.9], [-3, 0.9]], gloom: k, mouth: M({ w: 35, l: -9, r: -9, top: 4, open: 15, grit: 1 }), tail: 0.95, wag: 0.5, up: 1, hand: [-112 - 74 * k + shiver(t * 47) * 1.5 * j, -66 + shiver(t * 41) * 1.2 * j], wrist: -0.32, fingers: FIST, elbow: [-216 - 34 * k, 48], flip: -1, back: 0, wool: 1, rope: [0, 14 * (1 - k)], drum: 0, grip: 1 }; },
    /* everybody has turned a skipping rope with somebody. The elbows stay up: only the hands come over the page, and a sleeve that sank would be cut off at its edge */
    attack: (mt) => ({
      y: track(mt, [[0, 12], [0.2, -22], [0.32, 26, true], [0.54, 24], [0.9, 2]]), size: track(mt, [[0, 1.03], [0.2, 0.96], [0.32, 1.13, true], [0.54, 1.115], [0.9, 1]]), pitch: track(mt, [[0, 0.6], [0.2, -0.7], [0.32, 0.3, true], [0.54, 0.27], [0.9, 0]]), turn: track(mt, [[0, 0.05], [0.2, -0.08], [0.32, 0.1, true], [0.54, 0.1], [0.9, 0]]), x: track(mt, [[0, 0], [0.2, -8], [0.32, 13, true], [0.54, 12], [0.9, 0]]), front: 1, yaw: 0.08, top: [0.02, 0.02], ang: [0.7, 0.7], pupil: 0.14, brow: [[0, 0.9], [0, 0.9]], gloom: track(mt, [[0.16, 1], [0.24, 0]]),
      mouth: M({ w: 27, l: track(mt, [[0.46, 2], [0.58, -9]]), r: track(mt, [[0.46, 2], [0.58, -11]]), top: -4, open: track(mt, [[0, 16], [0.2, 20], [0.32, 40, true], [0.46, 38], [0.58, 14], [0.86, 12]]), grit: track(mt, [[0.46, 0], [0.55, 1]]), tongue: 1 }), tail: 1, wag: 2, up: 1, hand: track(mt, [[0, [-186, -66]], [0.2, [-204, -226]], [0.32, [-164, 0], true], [0.66, [-164, 4]], [0.95, [-184, -50]]]), wrist: track(mt, [[0, -0.32], [0.2, -0.5], [0.32, 2.5, true], [0.66, 2.45], [0.95, 2.6]]), fingers: FIST, elbow: track(mt, [[0.08, [-250, 48]], [0.2, [-282, -96]], [0.32, [-256, -78], true], [0.9, [-262, -84]]]), flip: -1, back: 0, wool: 1, rope: track(mt, [[0, [0, 6]], [0.2, [0, -120]], [0.32, [0, 190], true], [0.6, [0, 170]], [0.8, [0, 40]]]), over: mt > 0.24 ? 1 : 0, drum: 0, grip: 1,
    }),
    /* HA. and then her sister: HA. They clap hands, which is one each */
    roar: (mt, t) => { const q = Math.max(0, Math.sin(t * 9.4)), clap = Math.abs(Math.sin(t * 4.7)); return { y: -8 - 9 * q, x: -2, turn: -0.1 - 0.05 * q, pitch: -0.75, yaw: 0.12, wince: [-1, -1], brow: [[12, -0.2], [13, -0.2]], mouth: M({ w: 29, l: -9, r: -9, top: -3, open: 12 + 26 * q, tongue: 1 }), tail: 0.6, wag: 3, up: 1, hand: [-16 - 44 * clap, -46], wrist: 0.06 - 0.3 * clap, fingers: { ...OPEN, spread: 0.35, thumb: -0.6 }, elbow: [-130 - 40 * clap, 40], back: 1, drum: 0 }; },
    /* she faints first, and on somebody */
    dying: (mt, t) => { const flop = { x: 78, y: 34, turn: 0.66, yaw: 0.3, pitch: -0.3, front: -1, brow: [[12, -0.6], [12, -0.6]], tail: -0.7, drum: 0 }, gone = { x: 0, y: 262, hide: 1, turn: 0.05, yaw: 0.1, top: [1, 1], tail: -0.4 };
      return track(mt, [[0, full({ x: -14, y: -16, turn: -0.2, yaw: 0, wince: [1, 1], wide: 1, pupil: 0.12, tail: 1, mouth: M({ w: 16, l: 6, r: 6, open: 18 }), drum: 0 })], [0.2, full({ x: -12, y: -14, turn: -0.16, yaw: 0, top: [0, 0], wide: 1, pupil: 0.12, tail: 0.6, lead: [0, -1, 1], brow: [[18, -0.7], [18, -0.7]], mouth: M({ w: 12, l: 5, r: 5, open: 10 }), drum: 0 })], [0.46, full({ ...flop, top: [0.4, 0.4], pupil: 0.16, lead: [0, -0.95, 1], mouth: M({ w: 19, l: 5, r: 5, open: 12, tongue: 1 }) }), true], [0.98, full({ ...flop, top: [0.4, 0.4], pupil: 0.16, lead: [0, -0.95, 1], mouth: M({ w: 19, l: 5, r: 5, open: 11, tongue: 1 }) })], [1.12, full({ ...flop, top: [1, 1], mouth: M({ w: 17, l: 4, r: 4, open: 3 }) })], [1.7, full({ ...flop, y: 38, top: [1, 1], mouth: M({ w: 17, l: 4, r: 4, open: 3 }) })], [2.35, full({ ...gone })]]); },
    /* it is on her face. It is also on her sister's face */
    crossed: (mt, t) => ({ x: track(mt, [[0, -8], [0.1, 20, true], [0.3, 8]]), y: track(mt, [[0, -8], [0.1, 18, true], [0.3, 7]]), turn: track(mt, [[0, -0.1], [0.1, 0.26, true], [0.32, 0.12]]), yaw: 0.04, top: [0.02, 0.02], pupil: 0.19, cross: 1, lead: [0, 0.35, 1], brow: [[15, -0.7], [17, -0.5]], bot: [0, 0.26 * tic(mt - 0.42)], mouth: M({ cx: 15, w: 13, l: 3, r: 3, top: -5, open: 19, tongue: 1 }), tail: track(mt, [[0, 0], [0.14, 0.95, true]]), wag: 0.2, up: 1, hand: [-160, -74], wrist: -0.3, fingers: { ...OPEN, spread: 1.15 }, elbow: [-222, 46], flip: -1, back: 0, drum: 0, grip: 1 }),
  };
  const ADA = {
    /* the other corner of the mouth, the other eyebrow. She has heard this one before */
    idle: full({ top: [0.5, 0.42], brow: [[-3, 0.12], [6, -0.12]], turn: 0.025, mouth: { w: 18, l: -3, r: 4, top: 2, open: 0, skew: -0.5, grit: 0, tongue: 0, cx: 0 } }),
    smug: (mt, t) => { const wink = track(mt, [[0.84, 0], [0.92, 1], [1.16, 1], [1.26, 0]]); return { ...IDA.smug(0, t), top: [lerp(0.46, 1, wink), 0.46], bot: [0.12 + 0.3 * wink, 0.18], brow: [[3 - 14 * wink, 0.1], [13, -0.15]], turn: track(mt, [[0, 0.02], [0.2, 0.13]]), mouth: M({ w: 28, l: -8, r: -13, top: 5, skew: 0.2 }) }; },
    think: (mt, t) => ({ ...IDA.think(mt, t), brow: [[-1, 0.4], [5, 0.1]], mouth: M({ w: 19, l: -2, r: 1, top: 1, open: (mt % 1.2) > 0.44 && (mt % 1.2) < 0.78 ? 3 + 5 * Math.abs(Math.sin(t * 15 + 1)) : 0 }) }),
    rattled: (mt, t) => { const eek = full({ ...SHOCK, x: -4 + shiver(t * 36) * 1.4, mouth: M({ w: 24, l: 6, r: 6, top: -1, open: 14, grit: 1 }), hand: [-168 + shiver(t * 31) * 2, -84] }); return track(mt, [[0, PEER], [0.36, PEER], [0.46, full({ ...eek, y: -40 }), true], [0.6, eek]]); },
    hurt: (mt, t, s) => { const b = force(s), k = conk(mt), out = Math.max(0, k), z = smooth(0.9, 1.5, mt); return { ...ouch(out, b, mt, t), x: (mt < CONK ? 0 : 8 * (1 - z)) - (34 + 52 * b) * out, wince: [mt > CONK && (mt < 0.7 || out > 0.3) ? 1 : 0, mt > CONK && mt < 0.62 ? 1 : 0], top: [0.1, 0.1], pupil: 0.12, wide: mt < CONK ? 1 : 0, cross: z * 0.6, lead: [0.5 * Math.cos(t * 9 + 2), 0.5 * Math.sin(t * 9 + 2), 0.8], mouth: M(mt < CONK ? { w: 10, l: 3, r: 3, open: 8 } : { w: 22 + 6 * b, l: 6, r: 6, top: -1, open: 13 * Math.exp(-mt) + 3, grit: 1 }), up: 0 }; },
    dread: (mt, t) => ({ ...IDA.dread(mt, t), x: 2 + shiver(t * 34 + 2) * 1.1, y: 52, hand: [28, -84], wrist: 0.92 + shiver(t * 29) * 0.02, lead: [0.9, 0.2, 0.9], brow: [[19, -0.8], [6, -0.1]], front: 0 }),
    windup: (mt, t) => ({ ...IDA.windup(mt, t), x: shiver(t * 39 + 1) * 0.9 * smooth(0.05, 0.75, mt) * (Stage.calm ? 0 : 1), turn: 0.1, top: [0.2, 0.36], brow: [[-4, 0.9], [2, 0.7]], mouth: M({ w: 25, l: 2, r: -9, top: 6, open: 11, grit: 1 }) }),
    /* she does not shout with her. She shouts after her */
    attack: (mt, t) => { const p = IDA.attack(mt, t), k = smooth(0.2, 0.34, mt) * (1 - smooth(0.6, 0.9, mt)); return { ...p, front: 0, x: -5 * k, y: p.y - 13 * k, turn: p.turn - 0.07 * k, mouth: M({ w: 29, l: track(mt, [[0.28, -4], [0.38, 4]]), r: track(mt, [[0.28, -8], [0.38, 2]]), top: -3, open: track(mt, [[0, 13], [0.3, 12], [0.4, 42, true], [0.7, 38], [0.9, 12]]), grit: track(mt, [[0.28, 1], [0.35, 0]]), tongue: 1 }) }; },
    roar: (mt, t) => { const q = Math.max(0, Math.sin(t * 9.4 + Math.PI)); return { ...IDA.roar(mt, t), y: -8 - 9 * q, turn: -0.1 - 0.05 * q, mouth: M({ w: 29, l: -9, r: -9, top: -3, open: 12 + 26 * q, tongue: 1 }) }; },
    /* somebody has to close her eyes. And then nobody is left for hers */
    dying: (mt, t) => { const prop = { x: -8, y: 6, turn: -0.08, yaw: 0.5, front: 1, drum: 0 }, hand = { up: 1, fingers: TWO, elbow: [-92, 30], back: 1 }, gone = { x: 0, y: 262, hide: 1, turn: 0.05, yaw: 0.1, top: [1, 1], tail: -0.4 };
      return track(mt, [[0, full({ x: -2, yaw: 0.5, top: [0.05, 0.05], lead: [0.9, 0, 1], drum: 0 })], [0.42, full({ ...prop, top: [0.3, 0.3], lead: [0.9, 0.2, 1] })], [0.66, full({ ...prop, ...hand, hand: [-60, -60], wrist: 0.7, top: [0.42, 0.42], lead: [0.9, 0.35, 1] })], [0.86, full({ ...prop, ...hand, hand: [2, -128], wrist: 0.86, top: [0.42, 0.42], lead: [0.9, 0.35, 1] })], [1.12, full({ ...prop, ...hand, hand: [2, -98], wrist: 0.98, top: [0.46, 0.46], lead: [0.9, 0.5, 1] })], [1.3, full({ ...prop, yaw: 0.05, top: [0.5, 0.5], lead: [0, 0.1, 1], mouth: M({ w: 15, l: 4, r: 4, top: 1 }) })], [1.5, full({ ...prop, yaw: 0.05, top: [0.52, 0.52], lead: [0, 0.1, 1], mouth: M({ w: 15, l: 4, r: 4, top: 1 }) })], [1.7, full({ ...prop, x: 10, turn: 0.34, top: [1, 1], tail: -0.7 }), true], [2.35, full({ ...gone })]]); },
    crossed: (mt, t) => ({ ...IDA.crossed(mt, t), brow: [[17, -0.5], [13, -0.8]], bot: [0, 0.26 * tic(mt - 0.6)], mouth: M({ cx: 17, w: 23, l: 7, r: 3, top: -1, open: 9, grit: 1 }), up: 0 }),
  };
  /* how long Ada takes to do what Ida does, in seconds. What is not in here has a clock of its own. (In the mirror nobody is late. That is what is wrong with it) */
  const BEHIND = { idle: 0.1, smug: 0.15, think: 0.12, dread: 0.17, windup: 0.13, attack: 0.055, crossed: 0.09 };
  const SPEED = { hurt: 0.04, dread: 0.12, attack: 0.07, rattled: 0.13, windup: 0.4, roar: 0.18, dying: 0.05, think: 0.07, smug: 0.3, crossed: 0.05 };
  /* hit again before the last one is over: they stay in the grimace, instead of coming to it once more from whatever they were doing before */
  const steady = (poses) => { const speed = { ...SPEED }, pose = F.poser(poses, speed), first = speed.hurt; let m = null, u = 0; return (s, t) => { if (s.mood !== m) speed.hurt = first; else if (m === 'hurt' && s.moodT < u) speed.hurt = -1; m = s.mood; u = s.moodT; return pose(s, t); }; };
  /* In the mirror there is one of everything, and it happens on both sides at once. The mouth has its middle where the glass is (cx 37 is the eye they share) */
  const WIDE = (o) => M({ cx: 37, w: 54, l: -5, r: -5, top: 4, ...o });
  const POLE = full({ yaw: 0, top: [0.3, 0.3], pupil: 0.2, lead: [0.35, 0.2, 0.7], brow: [[2, 0.3], [2, 0.3]], mouth: WIDE({}), tail: 0.55, wag: 1.4, elbow: [-226, 40] });
  const ONE = {
    idle: POLE,
    smug: (mt, t) => { const tap = Math.abs(Math.sin(t * 4.6)); return { top: [0.44, 0.44], bot: [0.14, 0.14], mouth: WIDE({ w: 66, l: -25, r: -25, top: 3, open: 17, grit: 1 }), brow: [[9, 0.1], [9, 0.1]], up: 1, hand: [-54 - tap * 5, -30], wrist: 0.46 - tap * 0.02, fingers: PEAK, elbow: [-172, 40], drum: 0 }; },
    think: (mt, t) => ({ top: [0.2, 0.2], cross: 0.9, pupil: 0.16, lead: [0.9, -0.1, 1], brow: [[-3, 0.6], [12, -0.3]], mouth: WIDE({ w: 21, l: 3, r: 3, top: 0, open: 2 + 3 * Math.abs(Math.sin(t * 13)) }), drum: 2 }),
    /* one face, two cheeks, two hands */
    rattled: (mt, t) => ({ y: -10 + shiver(t * 38), pitch: -0.2, top: [-0.1, -0.1], wide: 1, pupil: 0.09, lead: [0.1, 0.3, 0.6], brow: [[18, -0.5], [20, -0.5]], mouth: WIDE({ w: 26, l: 9, r: 9, top: -5, open: 34 + 3 * shiver(t * 31) }), tail: 1, wag: 4, sweat: 1, up: 1, hand: [-138 + shiver(t * 36) * 1.6, -58], wrist: 0.2, fingers: { ...OPEN, spread: 0.4 }, elbow: [-196, 48], back: 1, drum: 0 }),
    /* it comes apart, and it claps shut again */
    hurt: (mt, t, s) => { const b = force(s), z = Math.exp(-mt * 1.6); return { y: -4, turn: -0.12 * b * z, wince: [1, 0], top: [0.1, 0.05], wide: 0.7, pupil: 0.1, cross: 0.4, brow: [[-4, 0.7], [14, -0.4]], mouth: WIDE({ w: 48, l: 12, r: 12, top: -4, open: 20 + 10 * b * z, grit: 1 }), tail: 1, wag: 5, sweat: 0.7, drum: 0, grip: 1 }; },
    /* two hands are enough for two eyes */
    dread: (mt, t) => ({ y: 10 + shiver(t * 37) * 1.2, top: [0.1, 0.1], wide: 1, pupil: 0.1, lead: [0, 0.4, 0.8], brow: [[4, -0.6], [21, -0.4]], mouth: WIDE({ w: 34, l: 10, r: 10, top: 0, open: 11, grit: 1 }), tail: 0.9, wag: 4, sweat: 1, up: 1, hand: [-136 + shiver(t * 33) * 1.2, -122], wrist: 0.35, fingers: { curl: [0.12, 0.08, 0.1, 0.16], spread: 0.12, thumb: -0.3, tuck: 0.2, lean: 0 }, elbow: [-206, 30], back: 1, drum: 0 }),
    windup: (mt, t) => ({ ...IDA.windup(Math.max(0.35, mt), t), y: 6 * smooth(0, 0.7, mt), yaw: 0, lead: [0.2, 0.2, 0.4], turn: 0, top: [0.2, 0.2], mouth: WIDE({ w: 68, l: -25, r: -25, top: 2, open: 22, grit: 1 }) }),
    attack: (mt) => ({ ...IDA.attack(mt), yaw: 0, turn: 0, size: track(mt, [[0, 1.02], [0.2, 0.97], [0.32, 1.1, true], [0.54, 1.09], [0.9, 1]]), mouth: WIDE({ w: 60, l: -6, r: -6, top: -8, open: track(mt, [[0, 20], [0.2, 26], [0.32, 58, true], [0.54, 55], [0.86, 14]]), tongue: 1 }) }),
    roar: (mt, t) => { const q = Math.max(0, Math.sin(t * 12)), clap = Math.abs(Math.sin(t * 6)); return { y: -6 - 8 * q, pitch: -0.5, top: [-0.08, -0.08], wide: 0.8, pupil: 0.09, lead: [0.1, 0.1, 0.8], brow: [[4, 0.9], [4, 0.9]], mouth: WIDE({ w: 70, l: -18, r: -18, top: -10, open: 40 + 22 * q, tongue: 1 }), tail: 1, wag: 4, up: 1, hand: [-20 - 60 * clap, -30], wrist: 0.06 - 0.3 * clap, fingers: { ...OPEN, spread: 0.5, thumb: -0.6 }, elbow: [-136 - 50 * clap, 44], back: 1, drum: 0, grip: 1 }; },
    dying: (mt, t) => IDA.dying(mt, t),
    crossed: (mt, t) => ({ ...IDA.crossed(mt, t), x: 0, yaw: 0, turn: 0.06 * Math.exp(-mt * 9), mouth: WIDE({ w: 12, l: 3, r: 3, top: 0, open: 9 }), up: 1, hand: [-176, -70] }),
  };

  /* ================================================================ DRAW */
  let g0 = null, sway = 0; const both = (fn, first = 1) => { for (const d of [first, -first]) { if (d > 0) fn(1); else { g0.save(); g0.scale(-1, 1); fn(-1); g0.restore(); } } };
  /* the light behind them. It hangs still for nobody, and whoever it swings towards has more of it on her face */
  function lamp(t, s) {
    const Q = H.lamp, dt = t - Q.t; if (dt < 0 || dt > 0.4) { Q.a = Q.v = 0; } else if (dt > 0) { if (s.hurt > Q.was + 0.05) Q.v += 4.6 * s.hurt; if (s.mood === 'idle' && s.enraged < 0.3 && clock(t) > SNEEZE + 1.8 && clock(Q.t) <= SNEEZE + 1.8 && clock(t) < SNEEZE + 2.2) Q.v -= 1.5; for (let i = 0, n = Math.ceil(dt / 0.012), h = dt / n; i < n; i++) { Q.v += (-15 * Q.a - 0.9 * Q.v) * h; Q.a += Q.v * h; } } Q.t = t; Q.was = s.hurt;
    return s.calm ? 0 : Q.a + 0.075 * Math.sin(t * 1.15);
  }
  /* how far the glass has opened: the new world comes out of the middle, and its edge is broken */
  const broken = (g, w) => { g.beginPath(); for (const d of [1, -1]) for (let i = 0; i <= 22; i++) { const y = d > 0 ? -560 + i * 80 : 1200 - i * 80; g.lineTo(d * Math.max(0, w + (i % 2 ? 16 : -16) + 9 * F.hash(i + 3)), y); } g.closePath(); };
  function opened(g, w, fn) { g.save(); broken(g, w); g.clip(); fn(); broken(g, w); g.lineWidth = 9; g.lineJoin = 'miter'; g.strokeStyle = C.crack; g.stroke(); g.restore(); }
  /* a bulb, and its wire spells what there is twice of. It hangs as low as their chins: further up there is no room between them */
  function bulb(g, a, k) {
    const y = -163, x = sway; line(g, [[x * 0.1, -600, 4.4], [x * 0.55, -380, 4.4], [x, y - 30, 4.4]], C.ink);
    at(g, x, y, -a * 0.8, 1, () => {
      if (k > 0.3) gather(g, C.bulb, () => { for (let i = 0; i < 12; i++) { const b = (i + 0.5) / 12 * TAU, r = 27, l = i % 2 ? 9 : 15; if (b > 4.2 && b < 5.3) continue; line(g, [[Math.cos(b) * r, Math.sin(b) * r + 2, 3.6], [Math.cos(b) * (r + l), Math.sin(b) * (r + l) + 2, 0.8]], C.bulb); } });
      g.fillStyle = C.ink; g.beginPath(); g.moveTo(-9, -34); g.lineTo(9, -34); g.lineTo(11, -14); g.lineTo(-11, -14); g.closePath(); g.fill(); dot(g, 0, 2, 20.5, 20.5, C.ink); dot(g, 0, 2, 17, 17, k > 0.3 ? C.bulb : C.ink); line(g, [[-8, -3, 2.6, 1], [-4.5, 8, 3.2, 1], [0, 0, 2.6, 1], [4.5, 8, 3.2, 1], [8, -3, 2.6, 1]], k > 0.3 ? C.ink : C.crack, 3.4);
    });
  }
  /* what is not needed yet is painted in a quiet moment before that, one at a time */
  function ahead(s) { const hp = s.hp === undefined ? 1 : s.hp, e = s.enraged > 0; for (const [n, due] of [['glass', e || hp < 0.7], ['litDusk', !e && hp < 0.3], ['darkFull', !e && hp < 0.26], ['litFull', !e && hp < 0.26], ['glassFull', e && hp < 0.34]]) if (due && L[n].dirty) { L[n].paint(); return; } }
  function classroom(g, t, s) {
    const e = s.enraged, a = lamp(t, s), w = clamp((e - 0.34) / 0.4), k = 1 - smooth(0.06, 0.36, e); sway = Math.sin(a) * 122; ahead(s);
    twice(g, s, () => {
      if (w < 1) {
        lay(g, L[pot === 'full' ? 'darkFull' : 'dark']); g.save(); H.glow.clip(g, (x, y, o) => { const z = 0.3 + 0.7 * k; o[0] = x * z + sway * 1.3; o[1] = y * z - 218; }); one(g, s, (n) => lay(g, L['lit' + n])); g.translate(sway * 1.3, -218); if (k > 0.9) H.rip.fill(g, C.wall); g.restore(); bulb(g, a, k);
      }
      if (w > 0) {
        const glass = () => { one(g, s, () => { g.fillStyle = C.ray; g.fillRect(-520, -560, 1040, 1700); }); g.save(); g.translate(MID[0], MID[1]); g.rotate(s.calm ? 0.12 : t * 0.07); H.rays.fill(g, C.ink); g.restore(); lay(g, L[pot === 'full' ? 'glassFull' : 'glass']); };
        if (w >= 1) glass(); else opened(g, w * w * 520, glass);
      }
    });
  }


  /* a sleeve and its cuff. The elbows are behind the desk, so what you see is a forearm */
  function sleeveOf(g, S, E, x, y, c) {
    const a = Math.atan2(y - E[1], x - E[0]), dx = Math.cos(a), dy = Math.sin(a);
    tube(g, [[S[0], S[1], 74], [E[0], E[1], 68], [x - dx * 12, y - dy * 12, 46]], c.stripe, { w: [2.8, 7.4], shade: 1.9, ink: C.ink, blunt: 0.3, inside: (k, u, N) => F.stripes(k, u, N, { gap: 14, start: 0, bow: 8, color: C.ink, end: true }) });
    return () => { tube(g, [[x - dx * 26, y - dy * 26, 52], [x - dx * 1, y - dy * 1, 45]], c.wool, { w: [2.6, 6.4], shade: 1.9, ink: C.ink, round: 1, blunt: 0.35 }); for (let i = -1; i < 2; i++) line(g, [[x - dx * 29 - dy * i * 14.6, y - dy * 29 + dx * i * 14.6, 1.2], [x - dx * 13 - dy * i * 15.4, y - dy * 13 + dx * i * 15.4, 4.4], [x + dx * 2 - dy * i * 13, y + dy * 2 + dx * i * 13, 1.2]], C.ink); };
  }
  const KH = 0.88;
  /* where each of them takes hold of the page, in her own space. It lies a little crooked, so that is not the same height */
  const edge = (d) => { if (Stage.view.side) return sideEdge(d); if (d > 0) return corner(88, -7); const q = Stage.pageToScene(200, -Stage.view.pageH / 2); return { x: -Math.min(q.x, 300) + 88, y: q.y - 20 }; };
  /* Across they have the lower edge of the window. Ida lies right beside your heart. Ada's place is what is left between that and your candy, so that neither the number nor your pockets are under her fingers (for a left thumb: between the candy and the heart).
     Where the window is too narrow for that she has the other end of it, and both lie a little higher. SPAN: how far the little finger reaches from the middle of a hand, INNER: how far it goes on the other side */
  const SPAN = 58, INNER = 34;
  function sideEdge(d) {
    const v = Stage.view, z = v.z, ida = (v.rest - v.cx) / v.s + SPAN, end = v.flip ? v.W - v.safe.right - (v.short ? 62 : 93) * z : v.short ? v.hero[0] + v.hero[2] - 134 * z : v.W - v.safe.right - 618 * z, ada = (end - v.cx) / v.s - SPAN;
    const tight = ada - ida < 2 * INNER + 8; return { x: d > 0 ? ida : tight ? SPAN + 24 - v.r : -ada, y: corner(0, -7).y - (tight || v.hero[2] < 280 * z ? 9 : 0) };
  }
  /* where a raised hand is. On its way up it leaves the page hanging down and turns over. Across nothing but fingers goes over the lower edge of the window: there the fists come down on it, and the rope goes on behind it */
  function reach(p, q) { const k = smooth(0.1, 1, p.up), arc = Math.sin(k * Math.PI) * -16, v = Stage.view, y = lerp(q.y - 24, p.hand[1], k); return { x: lerp(q.x - 14, p.hand[0], k) + arc, y: v.side ? Math.min(y, v.b - 44) : y, a: lerp(2.7, p.wrist, smooth(0.05, 0.8, p.up)), ex: lerp(q.x - 110, p.elbow[0], k), ey: lerp(20, p.elbow[1], k), k }; }
  function armUp(g, t, p, c, q) {
    const h = reach(p, q), S = p.over ? [-316, 96] : [h.ex - 26, Math.max(96, h.ey + 60)], cuff = sleeveOf(g, S, [h.ex, h.ey], h.x, h.y, c), skin = { fill: c.skin, ink: C.ink, nail: c.nail, hi: c.nail, nails: true }, f = Math.abs(p.flip) < 0.2 ? 0.2 * Math.sign(p.flip || 1) : p.flip, back = p.back > 0.5;
    at(g, h.x, h.y, h.a, 1, () => { if (p.wool > 0.5) { g.scale(KH, KH); grasp(g, p, h.a, skin, c); return; } g.scale(KH * f, KH); F.hand(g, p.fingers, skin, { back, under: back, away: back, slim: 0.86, long: 1.02, shade: false }); }); cuff();
  }
  /* a skipping rope has handles. The handle lies across the fist and points at her sister, or where the rope pulls it: four fingers over it, the thumb behind it, the palm towards us. WRIST: where the sleeve ends, TIP: where the rope comes out, both from the middle of the fist */
  const WRIST = [-36, 62], TIP = 45, pull = (p) => Math.atan(p.rope[1] / 125);
  function handle(g, c) {
    line(g, [[0, -46, 25], [0, 24, 25], [0, 40, 28]], C.ink); line(g, [[0, -46, 17.5], [0, 24, 17.5], [0, 40, 20.5]], c.stripe); line(g, [[-9, 32, 4], [9, 32, 4]], C.ink); line(g, [[-8.6, -42, 5], [8.6, -42, 5]], C.ink);
  }
  function grasp(g, p, a, skin, c) { at(g, 0, 0, pull(p) + Math.PI / 2 - a, -1, () => { g.translate(-WRIST[0], -WRIST[1]); F.hold.shaft(g, { ...skin, nails: false }, { r: 10, slim: 0.86, wrist: WRIST }, () => handle(g, c)); }, 1); }
  /* wool, two threads twisted. q: points */
  function yarn(g, q, w, c, edge = 4.4) { yarns(g, [q], w, c, edge); }
  function yarns(g, list, w, c, edge) {                               // several at once, as long as none lies over another
    if (!list.length) return; const S = list.map((q) => BT.Ink.sample(q.map(([x, y]) => ({ x, y, w: 0 })), false, 5)), path = () => { g.beginPath(); S.forEach((s) => s.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])))); }; g.lineCap = g.lineJoin = 'round';
    path(); g.lineWidth = w + edge; g.strokeStyle = C.ink; g.stroke(); g.lineWidth = w; g.strokeStyle = c; g.stroke(); g.beginPath(); for (const s of S) { const R = F.ruler(s, BT.Ink.normals(s, false)), z = w * 0.5, mid = R.all / 2; for (let d = 0; d < mid - 3; d += 9) for (const e of d ? [-d, d] : [0]) { const [x, y, , a, b] = R.at(mid + e); g.moveTo(x + a * z - b * z * 0.9, y + b * z + a * z * 0.9); g.lineTo(x - a * z + b * z * 0.9, y - b * z - a * z * 0.9); } } g.lineWidth = Math.max(1.3, w * 0.24); g.strokeStyle = C.ink; g.stroke();
  }
  /* from her handle to her sister's */
  function rope(g, t, I, A, c) {
    const a = reach(I, edge(1)), b = reach(A, edge(-1)), end = (h, p, d) => { const z = pull(p) + Math.PI / 2, X = WRIST[0], Y = -TIP - WRIST[1]; return [d * (h.x + (Math.cos(z) * X - Math.sin(z) * Y) * KH), h.y + (Math.sin(z) * X + Math.cos(z) * Y) * KH]; }, P = end(a, I, 1), Q = end(b, A, -1), R = I.rope, tight = Math.abs(R[1]) < 20, n = 10, pts1 = [];
    for (let i = 0; i <= n; i++) { const u = i / n, k = Math.sin(u * Math.PI), z = tight && !Stage.calm ? Math.sin(t * 90 + u * 14) * 2.4 * k * (I.gloom || 0) : 0; pts1.push([lerp(P[0], Q[0], u) + R[0] * k, lerp(P[1], Q[1], u) + R[1] * Math.pow(k, 0.72) + z]); }
    yarn(g, pts1, 6.4, c.wool);
  }

  // ---- who is in which mood, and how far it has gone
  const two = { t: -1, m: '' };
  function acts(s, t) {
    const e = s.enraged, m = s.mood, mt = s.moodT, k = smooth(0.3, 0.56, e), rest = H.rest(t, quiet(t, m === 'idle' && s.talk < 0.05)); let I = H.ida(s, t), A = H.ada(BEHIND[m] ? { ...s, moodT: Math.max(0, mt - BEHIND[m]) } : s, t);
    if (k > 0) { const O = H.one(s, t), z = m === 'dying' ? 1 - smooth(0, 0.16, mt) : 1; I = k >= 1 ? O : F.mix(I, O, k); A = k * z >= 1 ? O : F.mix(A, O, k * z); }
    const apart = m === 'dying' ? smooth(0, 0.24, mt) : m === 'hurt' ? struck * track(mt, [[0, 0], [0.05, 0.8, true], [0.16, 0.62], [0.34, 0], [0.42, 0.16], [0.54, 0]]) : m === 'idle' && !s.calm ? split(t) * rest : 0;
    return { I, A, k, e, rest, f: k * (1 - apart) };
  }
  /* what they do when nothing happens. 24 seconds of it, and hardly ever together: a look at each other, a neck that goes up to see from above, a sneeze that
     one of them starts and the other one has, a look that is not returned, and once they smile at you at the same time and forget to blink.
     Every other time they play rock, paper, scissors instead. It is a tie. It has always been a tie */
  /* a gag is played from its beginning or not at all: x seconds into it, have they been left alone for that long? */
  let since = -99, seenAt = 0, was = false; const begun = (t, x) => (t - since >= x ? 1 : 0);
  function quiet(t, on) { const dt = t - seenAt; if (dt < 0 || dt > 0.4) since = -99; else if (on && !was) since = t; seenAt = t; was = on; return on ? 1 : 0; }
  const win = (u, a, b, i, o, t) => (t === undefined ? 1 : begun(t, u - a)) * smooth(a, a + i, u) * (1 - smooth(b - o, b, u)), clock = (t) => ((t + 1) % 24 + 24) % 24, SNEEZE = 11.2;
  function idle(t, d, r, calm) {
    const u = clock(t), ida = d > 0, glance = ida ? win(u, 2.2, 4.4, 0.16, 0.2, t) : win(u, 2.62, 4.7, 0.16, 0.2, t) + win(u, 15.4, 17, 0.2, 0.2, t), up = ida && !calm ? win(u, 6, 9.6, 1.1, 0.24, t) : 0, watch = ida ? 0 : win(u, 6.7, 8.6, 0.25, 0.25, t), lap = Math.floor((t + 1) / 24), stare = calm || lap & 1 ? 0 : win(u, 18.2, 21.8, 0.9, 0.12, t);
    return { game: lap & 1 ? win(u, 18.2, 21.7, 0.1, 0.1, t) * r : 0, round: u - 18.2, sign: (lap >> 1) % 3, glance: glance * r, up: up * r, watch: watch * r, stare: stare * r, drop: ida && !calm ? win(u, 9.6, 10.1, 0.02, 0.4, t) * r : 0, sneeze: u - SNEEZE, r: r * begun(t, u - SNEEZE) };
  }
  /* x seconds into it. It takes Ida a second and a half to get there, and then she does not have to any more */
  function sneezes(p, x, d, r) {
    if (x < 0 || x > 3.2 || r < 0.02) return;
    if (d > 0) { const k = track(x, [[0, 0], [0.35, 0.35], [0.6, 0.25], [1.1, 0.85], [1.25, 0.7], [1.6, 1], [1.72, 1], [1.95, 0, true]]) * r, ok = win(x, 1.85, 3.1, 0.2, 0.4) * r; p.pitch -= 0.95 * k; p.y -= 13 * k; p.turn -= 0.07 * k; p.top = p.top.map((v) => lerp(v, 0.7, k)); p.ang = [lerp(p.ang[0], -0.7, k), lerp(p.ang[1], -0.7, k)]; p.lead = [lerp(p.lead[0], 0, k), lerp(p.lead[1], -0.8, k), Math.max(p.lead[2], k)]; p.brow = F.mix(p.brow, [[15, -0.9], [16, -0.9]], k); p.mouth = F.mix(p.mouth, M({ w: 14, l: 3, r: 3, top: -3, open: 15 + 3 * Math.sin(x * 21) }), k); if (ok > 0.01) { p.top = p.top.map((v) => lerp(v, 0.56, ok)); p.mouth = F.mix(p.mouth, M({ w: 23, l: -4, r: -6, top: 2 }), ok); } return; }
    const see = win(x, 0.9, 1.64, 0.18, 0.06) * r, back = win(x, 1.64, 1.78, 0.05, 0.05) * r, out = track(x, [[1.76, 0], [1.83, 1, true], [2.15, 0.92], [2.75, 0]]) * r;
    if (see > 0.01) { p.yaw = lerp(p.yaw, 0.5, see); p.lead = [0.9, -0.2, Math.max(p.lead[2], see)]; p.brow = F.mix(p.brow, [[9, 0], [-1, 0.2]], see); }
    if (back > 0.01) { p.pitch -= 0.8 * back; p.y -= 12 * back; p.wide = Math.max(p.wide, back); p.top = p.top.map((v) => lerp(v, 0, back)); p.pupil = lerp(p.pupil, 0.12, back); }
    if (out > 0.01) { p.pitch += 0.95 * out; p.y += 32 * out; p.x += 6 * out; p.size *= 1 + 0.1 * out; p.yaw = lerp(p.yaw, 0, out); p.bob += 40 * out; if (out > 0.5) p.wince = [1, 1]; else p.top = p.top.map((v) => lerp(v, 0.7, out * 2)); p.brow = F.mix(p.brow, [[-6, 0.8], [-6, 0.8]], out); p.mouth = F.mix(p.mouth, M({ w: 27, l: 1, r: 1, top: -4, open: 27, tongue: 1 }), out); }
  }
  /* x seconds into the game: three shakes, and then they both have the same */
  const SIGNS = [TWO, FIST, PEAK];
  function plays(p, x, d, k, sign) {
    const z = x - (d > 0 ? 0 : 0.07), up = win(z, 0.05, 3.35, 0.4, 0.4) * k, n = (z - 0.6) / 0.38, shake = n > 0 && n < 3 ? Math.abs(Math.sin(n * Math.PI)) : 0, out = clamp((n - 3) / 0.2), seen = smooth(d > 0 ? 1.95 : 2.2, d > 0 ? 2.05 : 2.3, x), tired = smooth(2.45, 2.7, d > 0 ? x : x - 0.16) * k;
    p.up = Math.max(p.up, up); p.hand = [-126 + 10 * out, -62 - 30 * shake]; p.wrist = 1.12 - 0.34 * shake; p.fingers = F.mix(FIST, SIGNS[sign], out); p.elbow = [-196, 40]; p.flip = 1; p.back = 1; p.drum *= 1 - up;
    p.yaw = lerp(p.yaw, 0.5 - 0.34 * seen, k); p.lead = [lerp(p.lead[0], lerp(0.95, 0.6, seen), k), lerp(p.lead[1], 0.05 + 0.9 * seen, k), Math.max(p.lead[2], k)]; p.top = p.top.map((v) => lerp(lerp(v, 0.22, k * (1 - seen)), 0.62, tired)); p.y += 4 * shake * k + 5 * tired; p.brow = F.mix(p.brow, d > 0 ? [[9, -0.1], [3, 0.1]] : [[2, 0.2], [11, -0.1]], k * (1 - tired)); p.mouth = F.mix(p.mouth, M({ w: 16, l: 5, r: 4, top: 1 }), tired);
  }
  /* the same in the one face. It is not built for that */
  const once = (t) => ((t + 4) % 25 + 25) % 25, ACHOO = 18.4, split = (t) => { const x = once(t) - ACHOO; return x < 0 || x > 1.7 || !begun(t, x) ? 0 : track(x, [[1.1, 0], [1.15, 0.86, true], [1.34, 0.7], [1.52, 0], [1.6, 0.14], [1.7, 0]]); };
  function achoo(p, t, r) {
    const x = once(t) - ACHOO; if (x < 0 || x > 2.6 || r < 0.02) return; const k = track(x, [[0, 0], [0.4, 0.4], [0.55, 0.3], [0.95, 1], [1.08, 1], [1.12, 0, true]]) * r, out = track(x, [[1.08, 0], [1.14, 1, true], [1.5, 0.9], [2, 0]]) * r;
    if (k > 0.01) { p.pitch -= 0.8 * k; p.y -= 8 * k; p.top = p.top.map((v) => lerp(v, 0.66, k)); p.ang = p.ang.map((v) => lerp(v, -0.7, k)); p.brow = F.mix(p.brow, [[14, -0.8], [16, -0.5]], k); p.mouth = F.mix(p.mouth, WIDE({ w: 26, l: 3, r: 3, top: -3, open: 17 + 3 * Math.sin(x * 21) }), k); }
    if (out > 0.01) { p.pitch += 0.9 * out; p.y += 20 * out; if (out > 0.5) p.wince = [1, 1]; p.brow = F.mix(p.brow, [[-6, 0.8], [-2, 0.4]], out); p.mouth = F.mix(p.mouth, WIDE({ w: 50, l: 0, r: 0, top: -6, open: 36, tongue: 1 }), out); }
  }
  const talkTo = { on: false, t: 0 };
  /* she starts, the other one finishes */
  function turnOf(t, s) { if (s.talk < 0.05) { talkTo.on = false; return 0; } if (!talkTo.on || t < talkTo.t) { talkTo.on = true; talkTo.t = t; } return Math.floor((t - talkTo.t) / 0.8) % 2 ? -1 : 1; }
  const speaks = (t, s, d) => (turnOf(t, s) === d ? s.talk * Math.abs(Math.sin(t * 12.5)) : 0);
  /* the braid is on a spring: it hears about every movement a little later. And whoever turns her head fast shuts her eyes on the way */
  function late() {
    const Q = { t: 0, a: 0, v: 0, x: 0, y: 0, yaw: 0, shut: -9, bob: 0, w: 0 };
    return (t, p) => {
      const dt = t - Q.t; if (dt <= 0 || dt > 0.12) { if (dt !== 0) Object.assign(Q, { t, a: 0, v: 0, bob: 0, w: 0, shut: -9, x: p.x, y: p.y, yaw: p.yaw }); return Q; }
      const vy = (p.y - Q.y) / dt, vx = (p.x - Q.x) / dt, vw = (p.yaw - Q.yaw) / dt, n = Math.ceil(dt / 0.01), h = dt / n; for (let i = 0; i < n; i++) { Q.v += (-150 * Q.a - 11 * Q.v + clamp(vy * 0.12 - vx * 0.05 + vw * 2.6, -34, 34)) * h; Q.a += Q.v * h; }
      if (Math.abs(vw) > 3.4 && t - Q.shut > 0.5) Q.shut = t; Q.x = p.x; Q.y = p.y; Q.yaw = p.yaw; Q.t = t; return Q;
    };
  }
  /* a pose, plus everything that goes on on top of it */
  function living(p0, t, s, d, A) {
    const p = { ...p0, mouth: { ...p0.mouth } }, f = A.k, rest = A.rest, w = idle(t, d, rest * (1 - f), s.calm), phase = f > 0.5 || d > 0 ? 0 : Math.PI, breath = Math.sin(t * 1.35 + phase), blow = s.hurt * s.hurt * (s.mood === 'hurt' ? 0 : 1);
    p.bob = 0; p.near = clamp(-sway / 13 * d, -1.4, 1.4); p.x += Math.sin(t * 0.53 + phase) * 1.7 * (1 - f); p.y += breath * 1.8 - s.beat * (d > 0 || f > 0.5 ? 3 : 0) - blow * 9; p.turn += Math.sin(t * 0.7 + phase) * 0.012; p.x -= blow * 9; p.tail += blow * 0.8;
    // ---- the long idle
    if (w.glance > 0.01) { p.yaw = lerp(p.yaw, 0.7, smooth(0.25, 1, w.glance)); p.lead = [0.95, 0, Math.max(p.lead[2], clamp(w.glance * 2))]; }
    if (w.up > 0.001) { const high = Math.max(28, 78 - F.below(HOME.y + p.y - 78, 120)); p.y -= high * w.up; p.bob -= high * w.up; p.pitch += 0.7 * w.up; p.lead = [0.2, 0.9, w.up]; p.bend -= 9 * Math.sin(w.up * Math.PI); p.tail -= 0.5 * w.up; } if (w.drop) { p.y += 9 * w.drop; p.top = [0.36, 0.36]; }
    if (w.watch > 0.01) { p.yaw = lerp(p.yaw, 0.55, w.watch); p.pitch -= 0.6 * w.watch; p.lead = [0.7, -0.9, w.watch]; p.top = p.top.map((v) => lerp(v, 0.16, w.watch)); }
    if (w.stare > 0.001) { const k = w.stare; p.y += 12 * k; p.x += 3 * k; p.size *= 1 + 0.09 * k; p.yaw = lerp(p.yaw, 0, k); p.turn = lerp(p.turn, 0.1, k); p.top = p.top.map((v) => lerp(v, 0.04, k)); p.pupil = lerp(p.pupil, 0.15, k); p.lead = [0, 0.05, k]; p.mouth = F.mix(p.mouth, M({ w: 36, l: -14, r: -14, top: 3, open: 9, grit: 1 }), k); }
    if (w.r > 0.01) sneezes(p, w.sneeze, d, w.r); if (w.game > 0.01) plays(p, w.round, d, w.game, w.sign);
    // ---- and when they are one: two eyes catch the third one looking around
    p.odd = f > 0.5 && !s.calm ? win(once(t), 6.2, 10, 0.5, 0.25, t) * rest : 0; if (f > 0.5) achoo(p, t, rest * begun(t, once(t) - ACHOO)); if (p.odd > 0.01) { p.cross = Math.max(p.cross, p.odd * 0.97); p.top = p.top.map((v) => lerp(v, 0.24, p.odd)); p.brow = F.mix(p.brow, [[-2, 0.55], [9, -0.2]], p.odd); p.mouth = F.mix(p.mouth, M({ cx: 37, w: 30, l: 1, r: 1, top: 3, open: 0 }), p.odd); }
    // ---- one of them is talking. The other one watches her do it
    if (s.talk > 0.05 && f < 0.5 && s.mood !== 'think' && p.wide < 0.5 && !p.wince[0]) { const u = turnOf(t, s) === d ? 0 : clamp(s.talk * 1.4); p.yaw = lerp(p.yaw, 0.46, u); p.lead = [lerp(p.lead[0], 0.95, u), lerp(p.lead[1], 0.06, u), Math.max(p.lead[2], u)]; }
    // ---- something is loaded on the page and nobody has struck yet
    const L1 = (s.load || 0) * (s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think' ? 1 : 0); if (L1 > 0.02) loadOf(p, t, s, d, L1, f);
    // ---- eyes
    const seen = (d > 0 ? H.lookI : H.lookA)({ look: { x: s.look.x * d, y: s.look.y } }, t, HOME.x + p.x, HOME.y + p.y), lk = { x: lerp(seen.x, p.lead[0], p.lead[2]), y: lerp(seen.y, p.lead[1], p.lead[2]) }; p.look = lk; p.seen = seen;
    const Q = (d > 0 ? H.lateI : H.lateA)(t, p), turned = (t - Q.shut) / 0.15; p.tail += Q.a;
    const shut = w.stare > 0.1 || p.wide > 0.5 || p.wince[0] || s.mood === 'hurt' || s.mood === 'dying' || s.mood === 'crossed' || s.mood === 'attack' || p.gloom > 0.5 ? 0 : Math.max(F.blink(t, 5.4, d > 0 || f > 0.5 ? 0 : 2.7), blow > 0.4 ? 1 : 0, turned >= 0 && turned < 1 ? Math.sin(turned * Math.PI) : 0); if (shut > 0.01) p.top = p.top.map((v) => Math.max(v, shut));
    const sp = speaks(t, s, f > 0.5 ? 1 : d); p.mouth.open += (sp + (f > 0.5 ? speaks(t, s, -1) : 0)) * 15; if (sp > 0.1) p.mouth.w += 3;
    if (p.over && s.mood !== 'attack') p.over = p.over > 0.5 ? 1 : 0;
    return p;
  }
  /* 0.3 she has seen it. 0.6 it is not so funny any more. 1 they bite their nails. Not their own */
  function loadOf(p, t, s, d, k, f) {
    const see = clamp(k / 0.3) * (d > 0 ? 1 : clamp((k - 0.25) / 0.2)), stiff = smooth(d > 0 ? 0.35 : 0.42, d > 0 ? 0.7 : 0.8, k), run = smooth(d > 0 || f > 0.5 ? 0.62 : 0.72, 1, k), j = Math.sin(t * 34 + d) * run * (s.calm ? 0 : 1);
    p.lead = [lerp(p.lead[0], 0.42, see), lerp(p.lead[1], 0.75, see), Math.max(p.lead[2] * (1 - see), see * 0.9)]; p.top = p.top.map((v) => lerp(v, 0.08, Math.max(stiff * 0.7, run))); p.pupil = lerp(p.pupil, 0.13, stiff);
    p.mouth = F.mix(p.mouth, M(f > 0.5 ? { cx: 37, w: 44, l: 6, r: 6, top: 1, open: 9, grit: 1 } : { w: 24, l: 2, r: 2, top: 2, open: 7, grit: 1 }), stiff); p.brow = F.mix(p.brow, [[12, -0.5], [14, -0.5]], stiff); p.sweat = Math.max(p.sweat, stiff * 0.9); p.yaw = lerp(p.yaw, 0.1, stiff);
    p.y -= 7 * run; p.x += -5 * run + j; p.size *= 1 - 0.04 * run; p.tail = lerp(p.tail, 0.8, run); p.drum *= 1 - stiff;
    if (run > 0) { p.up = Math.max(p.up, run); p.hand = F.mix(p.hand, f > 0.5 ? [-70, -56] : [d > 0 ? 40 : 46, d > 0 ? -84 : -98], run); p.wrist = lerp(p.wrist, (f > 0.5 ? 0.62 : 0.6) + j * 0.02, run); p.fingers = F.mix(p.fingers, NAILS, run); p.elbow = F.mix(p.elbow, [-104, 36], run); p.flip = 1; p.back = 1; p.mouth = F.mix(p.mouth, M(f > 0.5 ? { cx: 37, w: 40, l: 8, r: 8, top: 0, open: 10 + 3 * Math.abs(Math.sin(t * 15)), grit: 1 } : { w: 20, l: 6, r: 6, top: 0, open: 9 + 3 * Math.abs(Math.sin(t * 15 + d)), grit: 1 }), run); }
  }
  let now = null;                                                      // both of them this frame; student and studentHand look at the same two
  function meet(t, s) { if (now && now.t === t && now.s === s && now.m === s.mood && now.mt === s.moodT && now.e === s.enraged && now.l === s.load && now.h === s.hurt) return now; const A = acts(s, t); now = { t, s, m: s.mood, mt: s.moodT, e: s.enraged, l: s.load, h: s.hurt, A, I: living(A.I, t, s, 1, A), J: living(A.A, t, s, -1, A) }; return now; }

  /* head space of one of them: where it hangs, how big */
  function seat(p, f) { const k = HOME.k * p.size * lerp(1, 1.4, f), W = f > 0.01 ? wrap(p.yaw, p.pitch, 0).to(37, 0)[0] : 0; return { x: lerp(HOME.x + p.x, -W * k, f), y: lerp(HOME.y, -210, f) + p.y, k, a: p.turn }; }
  /* at half health the glass hangs crooked, and now and then it slips to the other side */
  const TILT = 0.105, tilted = (g, t, f, calm, fn) => { const k = calm ? 1 : track(t % 9.4, [[0, 1], [4.6, 1], [4.86, -1, true], [9.1, -1], [9.4, 1, true]]); g.save(); g.translate(0, -120); g.rotate(TILT * k * f); g.translate(0, 120); fn(); g.restore(); };
  const student = (g, t, s) => twice(g, s, () => them(g, t, s)), studentHand = (g, t, s) => twice(g, s, () => paws(g, t, s));
  function them(g, t, s) {
    g0 = g; const N = meet(t, s), { I, J, A } = N, { f, e } = A, c = e > 0.5 ? GLASS : DAY, cb = e > 0.62 ? GLASS : DAY, P = (d) => (d > 0 ? I : J), first = I.front > J.front ? -1 : 1, blow = s.hurt * s.hurt;
    // ---- the sweater
    const breath = Math.sin(t * 1.35) * 1.2; g.save(); g.translate(noise1(t * 40, 6) * 7 * blow * (s.calm ? 0 : 1), breath + clamp((I.y - I.bob + J.y - J.bob) * 0.07 * lerp(1, -0.6, smooth(0.02, 0.3, I.hide)), -5, 5));
    const wool = H.wool[cb === DAY ? 0 : 1]; wool.body.draw(g);
    const S = {}; both((d) => { const p = P(d), z = (S[d] = seat(p, f)); if (p.hide < 0.97) neckOf(g, lerp(z.x + Math.sin(-z.a) * 40, NECK.x, clamp((z.y + 66 * z.k - NECK.y + 36) / 30)), Math.min(NECK.y - 6, z.y + 66 * z.k), p.bend, cb); if (p.hide < 0.05) wool.roll.draw(g); });
    // ---- the heads
    const one = (d, p) => {
      const z = S[d], in0 = smooth(0.72, 1, p.hide), rim = lerp(NECK.y - 6, Math.min(NECK.y - 6, z.y + 26), clamp(p.hide * 1.5) * (1 - in0)); g.save(); g.translate(z.x, z.y); g.rotate(z.a); g.scale(z.k, z.k); if (in0 < 0.5 && z.y < NECK.y - 10) at(g, -74 - Math.max(0, p.yaw) * 4 + Math.min(0, p.yaw) * -16, 30, 0, 1, () => braidOf(g, t, p.tail, p.wag, c, d)); g.restore();
      if (in0 >= 0.5) at(g, NECK.x, NECK.y + 34 - 34 * outBack((in0 - 0.5) * 2), 0, 0.92, () => { g.save(); g.beginPath(); g.rect(-80, -200, 160, 206); g.clip(); g.rotate(0.13 + 0.05 * Math.sin(t * 1.9 + d)); braidOf(g, t, 1.25, 1.6, c, d); g.restore(); });
      g.save(); if (p.hide > 0.02) { g.beginPath(); g.rect(-600, -900, 1200, 900 + rim + 14 + 120 * (1 - clamp(p.hide * 5))); g.clip(); } g.translate(z.x, z.y); g.rotate(z.a); g.scale(z.k, z.k); if (in0 < 0.98) head(g, t, p, c, f); g.restore();
      if (p.hide > 0.02) cowlOf(g, lerp(NECK.x, z.x, 0.8 * (1 - p.hide) * clamp(p.hide * 5)), rim, lerp(42, 82, clamp(p.hide * 1.5)) - 36 * in0, cb);
    };
    if (f > 0.4) { g.fillStyle = C.ink; g.beginPath(); g.ellipse(0, -90, 96 * f, 33, 0, 0, TAU); g.fill(); }
    const end = s.mood === 'dying';
    if (f > 0.02) tilted(g, t, f, s.calm, () => { both((d) => { g.save(); g.beginPath(); g.rect(-700, -900, 701.6, 1200); g.clip(); one(d, { ...(end ? P(d) : I), echo: d < 0 }); g.restore(); }); sewn(g, t, s, I, S[1], c, f, N.mt); if (f > 0.5) midEye(g, t, s, I, S[1], c, N); });
    else { I.more = [[(-J.x + 102 + 37) / 0.97 + 105, 0, 27], [(-J.x + 102 - 37) / 0.97 + 105, 0, 27]]; J.echo = 'twin'; both((d) => one(d, P(d)), first); if (end && e > 0.5 && N.mt < 0.6) sewn(g, t, s, I, S[1], c, f, N.mt); }
    g.restore();
    if (s.mood === 'hurt') Object.assign(cry, { t, mt: N.mt, b: struck }); const gone = t - cry.t;
    if (f < 0.3 && cry.mt + gone > CONK && gone >= 0 && gone < 0.16 && !/dying|attack|windup/.test(s.mood)) owch(g, t, cry.mt + gone, cry.b, 1 - smooth(0, 0.16, gone)); else if (s.mood === 'idle' && A.rest > 0.3) bless(g, t, A);
    // ---- hands that are up here, and the desk in front of it all
    if (I.wool > 0.5 && J.wool > 0.5 && !I.over && I.up > 0.5) rope(g, t, I, J, cb);
    both((d) => { const p = P(d); if (p.up > 0.12) armUp(g, t, p, { ...cb, skin: c.skin, nail: c.nail }, edge(d)); }, first);
    drawDesk(g);
  }
  /* they have knitted everything else as well. When something drives them apart the stitches hold on, until it is over */
  function sewn(g, t, s, p, z, c, f, mt) {
    const W = wrap(p.yaw, p.pitch, Math.max(0, p.mouth.open - 9) * 0.72).to(37, 0)[0], half = Math.max(0, -(z.x + W * z.k)), end = s.mood === 'dying', low = 57 + p.mouth.top + p.mouth.open, chin = 84 + Math.max(0, p.mouth.open - 9) * 0.72, lip = 57 + p.mouth.top - 8, Y = (y) => z.y + y * z.k;
    if (f > 0.3) { for (const [a, b, w] of [[-122, p.gloom > 0.5 ? -4 : -62, 6], [-64, -24, 6], [20, 58 + p.mouth.top, 6], [low - 2, chin + 3, 6], [p.mouth.open > 4 ? 54 + p.mouth.top : low, low, 5.4]]) if (b - a > 3) line(g, [[-0.5, Y(a), w * 0.7], [0.7, Y((a + b) / 2), w], [0, Y(b), w * 0.7]], C.ink); }
    const seam = []; [-102, -88, -74, -52, Math.min(49, lip), Math.max(70, low + 9), Math.max(79, low + 19)].forEach((y, i) => {
      if ((i > 4 && y > chin - 2) || (i === 4 && y < 43)) return; if (p.gloom > 0.5 && i === 3) return; const cut = end ? 0.04 + 0.045 * ((i * 3) % 7) : 9, a = (i % 2 ? 1 : -1) * 2.4, w = half + 8.5, yy = Y(y), slack = half > 5 ? Math.sin(t * 60 + i * 2) * 2.5 : 0; if (f < 0.12 && !end) return;
      if (mt > cut && end) { const u = (mt - cut) / 0.24; if (u < 1) for (const d of [-1, 1]) yarn(g, [[d * w, yy + a * d], [d * (w - half * (1 - u) * 0.7), yy + Math.sin(u * 16) * 7 + 18 * u * u], [d * (w - half * (1 - u)), yy + Math.sin(u * 16 + 2) * 9 + 34 * u * u]], 4.4 * (1 - u * 0.5), c.wool, 3.4); return; }
      seam.push([[-w, yy - a], [0, yy + slack], [w, yy + a]]);
    }); yarns(g, seam, 4.4, c.wool, 3.4);
  }
  /* the one they share. It looks at you, whatever the other two are doing */
  function midEye(g, t, s, p, z, c, N) {
    const cross = p.cross, lk = p.seen, W = wrap(p.yaw, p.pitch, 0).to(37, 0), y = z.y + W[1] * z.k, shut = Math.max(p.top[1], p.gloom > 0.5 || s.mood === 'hurt' || s.mood === 'crossed' ? 0 : F.blink(t, 5.4, 1.1)); at(g, 0, y, 0, z.k, () => { const gl = p.gloom > 0.6; peep(g, 0, 0, 1, 0, { top: p.wide > 0.5 ? p.top[1] : shut, bot: p.bot[1], ang: 0, pupil: p.pupil * 1.12, look: p.odd > 0.05 ? { x: track(once(t), [[6.4, 0], [6.9, 0], [7, -0.9, true], [7.7, -0.9], [7.8, 0.9, true], [8.6, 0.9], [8.72, 0, true], [10, 0]]), y: track(once(t), [[6.4, 0.2], [8.6, -0.5], [8.74, 0.9, true], [9.7, 0.9], [10, 0.3]]) } : { x: lerp(clamp((s.look.x) / 240, -1, 1), 0, Math.max(cross, 0.2)), y: lerp(lk.y, 0.5, cross) }, wide: p.wide, wince: 0 }, c); if (!gl) bagOf(g, 0, 0, 1, 1, C.ink); });
  }
  /* she says OW. and her sister says CH */
  const cry = { t: -9, mt: 0, b: 0 };
  function owch(g, t, mt, b, k) { const size = 34 + 8 * b; shout(g, 'OW', -33, -112 + shiver(t * 27) * 1.2, -0.1, size, k * pops(mt - CONK, 1)); shout(g, 'CH', 30, -109 + shiver(t * 23 + 1) * 1.2, 0.07, size, k * pops(mt - CONK - 0.24, 1)); }
  /* a word in brush letters, white on a black edge */
  function shout(g, str, x, y, a, size, k) { if (k < 0.05) return; at(g, x, y, a, k, () => { g.font = `${size}px Thick`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = C.ink; g.strokeText(str, 0, 0); g.fillStyle = C.pale; g.fillText(str, 0, 0); }); }
  const pops = (u, len) => (u < 0 ? 0 : u < 0.07 ? lerp(0.3, 1.25, u / 0.07) : lerp(1.25, 1, clamp((u - 0.07) / 0.1))) * (1 - smooth(len, len + 0.14, u));
  function spray(g, x, y, u, n) { if (u <= 0 || u > 0.5) return; for (let i = 0; i < n; i++) { const a = 0.2 + i / (n - 1) * 2.7, v = 170 + 70 * F.hash(i * 7), X = x + Math.cos(a) * v * u, Y = y + Math.sin(a) * v * u * 0.8 + 190 * u * u; F.drop(g, X, Y, (7.6 - (i % 3) * 1.5) * (1 - u * 1.6), a, C.pale, C.ink); } }
  function bless(g, t, A) {
    const x = clock(t) - SNEEZE, z = once(t) - ACHOO, w = shiver(t * 27) * 1.2; if (A.k < 0.5) { if (x > 1 && x < 3 && begun(t, x)) { shout(g, 'AH', -39, -111 + w, -0.1, 34, pops(x - 1.1, 1.6) * A.rest); shout(g, 'CHOO', 36, -108 - w, 0.06, 38, pops(x - 1.79, 0.95) * A.rest); spray(g, 102, -128, x - 1.79, 9); } }
    else if (z > 1 && z < 2.4 && begun(t, z)) { shout(g, 'AHCHOO', 0, -76 + w, -0.03, 44, pops(z - 1.12, 0.8) * A.rest); spray(g, 0, -120, z - 1.12, 12); }
  }
  function paws(g, t, s) {
    g0 = g; const N = meet(t, s), { I, J, A } = N, c0 = A.e > 0.5 ? GLASS : DAY, c = { ...(A.e > 0.62 ? GLASS : DAY), skin: c0.skin, nail: c0.nail }, skin = { fill: c.skin, ink: C.ink, nail: c.nail, hi: c.nail, nails: true }, first = I.front > J.front ? -1 : 1;
    if (I.wool > 0.5 && J.wool > 0.5 && I.over) F.sill(g, () => rope(g, t, I, J, c));
    both((d) => {
      const p = d > 0 ? I : J, q = edge(d); if (p.over && p.up > 0.12) { if (Stage.view.side) { F.sill(g, () => armUp(g, t, p, c, q)); return; } g.save(); g.beginPath(); g.rect(-700, -600, 1164, 596); g.rect(-236, -400, 700, 1200); g.clip(); armUp(g, t, p, c, q); g.restore(); return; } if (p.up > 0.12) return;
      /* four fingers, and then hers, the other way round */
      const w = ((t % 5) * 5.2) - (d > 0 ? 0 : 4), tap = (i) => { const k = (w - (d > 0 ? i : 3 - i)) * 0.9; return p.drum > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; }, U = (x, y) => [(x - q.x) / 0.52, (y - q.y) / 0.52], side = Stage.view.side, far = side ? (s.wide ? 1100 : 400) : 250, S = side ? U(q.x - far, 10) : U(Math.min(-448, q.x - 250), 58), E = side ? U(q.x - 200, -30) : U(Math.min(-330, q.x - 140), 18);
      const lift = Math.max(s.lift, s.mood === 'dying' ? smooth(2.35, 2.75, N.mt + (d > 0 ? 0 : -0.12)) : 0), press = p.grip + s.hurt, Y = q.y - (p.up / 0.12) * 12;
      H.paws[d > 0 ? 0 : 1].draw(g, lift > 0 ? null : [q.x, Y, press, A.e > 0.62 ? 1 : 0, A.e > 0.5 ? 1 : 0, pot === 'full' ? 1 : 0, tap(0), tap(1), tap(2), tap(3), s.wide ? 1 : 0], [Math.min(-448, q.x - far) - 60, Y - 70, q.x + 80, Math.max(Y + 70, 120)], (g) => F.grip(g, q.x, Y, skin, { s: 0.52, slim: 0.74, claws: 1.5, drum: tap, lift, press, arm: () => {
        tube(g, [[S[0], S[1], 176], [E[0], E[1], 150], [-172, -22, 94]], c.stripe, { w: [4.6, 13], shade: 1.7, ink: C.ink, inside: (k, u, V) => F.stripes(k, u, V, { gap: 26, start: 0, bow: 14, color: C.ink }) });
        tube(g, [[-198, -26, 104], [-146, -18, 88]], c.wool, { w: [4.4, 12], shade: 1.7, ink: C.ink, round: 1, blunt: 0.35 }); for (let i = -1; i < 2; i++) line(g, [[-208, -26 + i * 29, 2.4], [-172, -22 + i * 30, 8.4], [-140, -18 + i * 25, 2.4]], C.ink);
      } }));
    });
  }

  function build() {
    L = {}; buildHeads(); buildSweater(); buildRoom(); H.ida = steady(IDA); H.ada = steady(ADA); H.one = steady(ONE); H.lookI = F.gaze(250); H.lookA = F.gaze(250); H.rest = follow(9); H.lateI = late(); H.lateA = late(); H.lamp = { a: 0, v: 0, t: 0, was: 0 }; now = null;
    L.dark.paint(); L.lit.paint(); H.sprites.forEach((q) => { if (q.pot !== 'full') q.bake(); });                    // pay for the pictures now, not on the first frame. The rest of them: ahead()
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); H.sprites.forEach((q) => q.free()); H = L = now = null; }
  function follow(rate) { let v = null, last = 0; return (t, to) => { const dt = t - last; last = t; if (v === null || dt < 0 || dt > 0.4) return (v = to); v += (to - v) * (1 - Math.exp(-dt * rate)); return v; }; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.twins = { moods: ['crossed'], solo: true, palette: PALETTE, build, free, classroom, student, studentHand };
})(window.BT = window.BT || {});

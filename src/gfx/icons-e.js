/* TIC TAC GO: icon art, part five. Things out of a desk, a kitchen and a gym bag, for the knickknacks of the
   new heart: the ones that pay for waiting, the ones that pay for not waiting, and a hamster.
   Registered for BT.Icons (see src/gfx/icons.js): 64 unit box, centred, up to 40 for tips.

   How these are cut: one thing each, seen from where you would pick it up. It has to be known at 34 px in the
   strip, where it sleeps in three violets, so the outline does the work, and what matters inside is light on
   dark or dark on light, never teal on black. Nobody has a face who has none at home. One small thing is off. */
(function (BT) {
  'use strict';
  const { TAU, form, blot, brush, hatch } = BT.Ink;

  // ---- a small cutting kit, made fresh for each bake

  /* on-curve points of an ellipse, for the functions below */
  const ell = (cx, cy, rx, ry = rx, rot = 0, n = 8) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry, c = Math.cos(rot), s = Math.sin(rot); return (cx + x * c - y * s).toFixed(2) + ',' + (cy + x * s + y * c).toFixed(2); }).join(' ');
  function kit(g, P) {
    const L = P.light, H = P.hot, Y = P.accent, T = P.deep, K = P.ink, M = P.mono;
    const k = {
      g, L, H, Y, T, K, M,
      /* a gouache plane with a thin living ink line that parts it from its neighbours */
      cut(s, fill, w = [0.9, 2.2]) { const f = form(s, { w, rough: 0.4, step: 2 }); f.draw(g, fill, K); return f; },
      /* a plane rimmed in light: glass, and black things that must show on black */
      rim(s, fill, w = [1.6, 2.6], col = L) { const f = form(s, { w, rough: 0.4, step: 2 }); f.draw(g, fill, col); return f; },
      /* flat paper, no line */
      flat(col, ...s) { for (const q of s) blot(q, { rough: 0.35, step: 2 }).fill(g, col); },
      /* brush lines, "x,y,width ..." */
      line(col, ...s) { for (const q of s) brush(q, { step: 2, rough: 0.3 }).fill(g, col); },
      in(f, fn) { f.within(g, fn); },
      /* where colour would carry the plane, the pen does it in black and white. from: how deep the shade starts */
      tone(f, from = 0, deep = 40) {
        if (!M) return; const p = (n, d) => `${(0.62 * n - 0.78 * d).toFixed(1)},${(0.78 * n + 0.62 * d).toFixed(1)}!`, h = hatch([p(from, -60), p(from, 60), p(from + deep, 60), p(from + deep, -60)].join(' '), { a: Math.atan2(-0.78, -0.62), s: 4.8, w: 2.8, lead: true, fray: 10, bow: 0.8 }); f.within(g, () => h.fill(g, K));
      },
      at(x, y, a, fn, s = 1, sy = s) { g.save(); g.translate(x, y); g.rotate(a); if (s !== 1 || sy !== 1) g.scale(s, sy); fn(); g.restore(); },
    };
    return k;
  }
  /* n + 1 points, evenly spaced on a smooth line through the given ones */
  function along(p, n) {
    const q = [], at = (i) => p[Math.max(0, Math.min(p.length - 1, i))]; for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < 12; j++) { const t = j / 12, [a, b, c, d] = [-1, 0, 1, 2].map((o) => at(i + o)); q.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); }
    q.push(p[p.length - 1]); const s = [0]; for (let i = 1; i < q.length; i++) s.push(s[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    return Array.from({ length: n + 1 }, (_, i) => { const want = s[s.length - 1] * i / n; let j = 1; while (j < s.length - 1 && s[j] < want) j++; const t = (want - s[j - 1]) / (s[j] - s[j - 1] || 1); return [0, 1].map((e) => q[j - 1][e] + (q[j][e] - q[j - 1][e]) * t); });
  }
  const art = {};
  /* scale and nudge, measured from the finished pictures, so each one fills the box and sits in its middle */
  const FIT = {
    marbleJar: [0.98, 0, -1], puzzlePiece: [1, -1.6, 0.4], sneakers: [0.92, 2.6, 0.2], hotPotato: [0.84, 1, -2.8], pomPoms: [1, 0, -2], toffee: [0.92, 3, -3.4], grabBag: [1.03, 1.6, 0], numberTwos: [1, -2, -1.6],
  };
  const add = (id, draw) => { art[id] = (g, P) => { const f = FIT[id]; if (f) { g.translate(f[1], f[2]); g.scale(f[0], f[0]); } draw(kit(g, P)); }; };

  // ============================================================ waiting pays

  // one of them is a cat's eye, and it has seen what is coming
  add('marbleJar', (k) => {
    const { L, H, Y, T, K, M } = k;
    const j = k.rim('-15,-19! -17,-13 -27,-6 -29.6,8 -28,23 -20,30 0,31 20,30 28,23 29.6,8 27,-6 17,-13 15,-19!', T, [2.4, 4.2]);
    k.in(j, () => {
      for (const [x, y, r, c] of [[-19, 21.6, 9.4, H], [19.6, 21, 9.4, Y], [0.6, 22.4, 9.6, L], [10.4, 6.4, 9, H]]) { const f = k.cut(ell(x, y, r), c, [1, 2.2]); k.in(f, () => k.line(c === L ? (M ? K : H) : M ? K : L, `${x - r * 0.6},${y + r * 0.1},.8 ${x - r * 0.4},${y - r * 0.5},2.4 ${x + r * 0.2},${y - r * 0.62},.8`)); }
      k.cut(ell(-9, 6, 9.4), L, [1, 2.2]); k.flat(K, '-5.4,-1.4! -5.6,5.4 -12.4,13! -12.6,6.4');
    });
    k.line(L, '-24,-3,.8 -26,6,3 -24.4,15,.8');
    k.rim(ell(0, -21, 16.4, 5.2), K, [2.2, 3.8]);
    k.in(form('-40,-60! 40,-60! 40,-21! 16.4,-21! 11,-17.2 0,-15.8 -11,-17.2 -16.4,-21! -40,-21!', { w: [0, 0] }), () => { k.cut(ell(1.6, -24.6, 9), M ? L : Y, [1, 2.2]); k.line(M ? K : L, '-4,-24.6,.8 -2,-29.4,2.4 3,-30.6,.8'); });
  });

  // nobody has ever boiled an egg by it
  add('eggTimer', (k) => {
    const { L, H, T, K, M } = k;
    const t = k.cut('0,-13 -13,-18 -27,-12 -32.4,4 -28.4,21 -14,30.6 0,32 14,30.6 28.4,21 32.4,4 27,-12 13,-18', H, [1.2, 3]); k.tone(t, 2);
    k.in(t, () => {
      k.flat(K, '24,-10 28.6,3 25,18 12,27 -4,29 8,23 18,14 22.6,2'); k.line(M ? K : L, '-26,-1,.8 -25,-8.6,3.2 -18.6,-13,.8');
      k.cut('-36,2! -18,7 0,8.4 18,7 36,2! 36,14.4! 18,19.6 0,21 -18,19.6 -36,14.4!', L, [1.6, 1.8]);
      for (let i = -6; i <= 6; i++) { const a = i * 0.21, x = 31.6 * Math.sin(a), y = 8.4 - 5.4 * (x / 32) ** 2, l = i % 3 ? 4 : 7.6; k.line(K, `${x},${y + 1},2 ${x},${y + 1 + l},1.7`); }
    });
    k.cut('-4.4,-2! 4.4,-2! 0,6.6!', L, [0.8, 1.6]);
    k.cut('-1.6,-15! -8,-11 -16,-10! -11,-16 -20,-20! -9,-21 -4.6,-20! -4,-25 -7,-34! 1,-36! 3,-27 4,-20.6! 11,-21.6 21,-18! 12,-15.6 15,-8.6! 7,-11.4 3.6,-14! .6,-7!', M ? L : T, [0.9, 2.2]);
  });

  // second prize. There were two
  add('volcano', (k) => {
    const { L, H, Y, K, M } = k;
    k.cut('-36,25 -30,20.4 -14,18 14,18 31,20.4 37,25 32,30.6 14,33.6 -13,33.6 -31,30.6', Y, [1, 3]); k.line(K, '-22,29,.6 -6,30.8,1.5 10,30.6,.6', '20,29.6,.6 28,27.4,1.4 32,25,.5');
    const c = k.cut('-23,23! -17,12 -11.6,0 -10,-13! 11,-14! 13.4,-1 18.6,12 26,23! 15,27 -10,27.6', L, [1, 2.4]);
    k.in(c, () => { k.flat(K, '9,-14! 11,-2 15.6,10 22,24! 17,26 11.4,13 7.4,0'); });
    // tape. It holds until about two o'clock
    k.at(4.4, 15.6, 0.1, () => { for (const a of [-0.8, 0.8]) k.at(0, 0, a, () => k.cut('-6.6,-2! 6.6,-2! 6.6,2! -6.6,2!', Y, [0.8, 1.3])); });
    const f = k.cut('-11,-8 -17.4,-12.4 -15.6,-21.4 -9,-22.6 -6.6,-30 2,-32.4 8,-27.6 15,-26.4 18,-19 15,-12 13.8,-4 10,-3 8,-9.6 5,-10.6 4.6,-1 .8,4 -2.8,0 -3,-8 -5.8,-6 -7,7 -9.4,17 -9,24 -18,29 -29,27 -30.6,21 -24,16 -16.4,5', H, [1, 2.6]); k.tone(f, -14, 30);
    k.in(f, () => { k.line(M ? K : L, '-12.4,-14,.8 -11,-18.4,2.8 -6.6,-19.6,.8', '-1.6,-25.4,.8 1,-28.6,2.8 5,-27.4,.8', '-12,6,.6 -17,15,2.4 -23,20.4,.6'); });
  });

  // somebody tried it in the wrong place first
  add('puzzlePiece', (k) => {
    const { g, L, H, Y, K, M } = k; g.rotate(-0.13);
    const f = k.rim('-26,-14! -13,-14.6! -12.6,-16 -16.6,-22 -14.6,-29 -8,-31.6 -1.4,-29 .6,-22 -3.4,-16 -3,-14.6! 14,-14! 14,3! 15.4,3.4 21.4,-.6 28.6,1.4 31.2,8 28.6,14.6 21.4,16.6 15.4,12.6 14,13! 14,26! -1,26! -.6,24.6 3.6,19 1.6,12.6 -5,10 -11.6,12.6 -13.6,19 -9.4,24.6 -9,26! -26,26! -26,4! -24.4,3.4 -18.6,7 -12.6,5 -10,-1 -12.6,-7 -18.6,-9 -24.4,-5.4 -26,-6!', M ? K : H, [2.2, 3.6]);
    // sky. It is always the sky. In the evening, because it lies on a teal patch where one picks it
    k.in(f, () => { k.cut(ell(6.6, -8, 8.4), M ? L : Y, [1, 1.6]); k.line(K, '-40,17.4,2 -27,16.4,2 -20,12.4,2.2 -14,13,2.2 -8.4,5.4,2.4 -2,4.4,2.4 2.6,-2.6,2.4 10,-4,2.4 15,0,2.4 22,-6,2 44,-10,2'); });
    g.save(); f.out.clip(g); k.flat(L, '-40,18.4! -27,17.4 -20,13.4 -14,14 -8,6.4 -2,5.4 3,-1.6 10,-3 15,1 22,-5 44,-9! 44,44! -40,44!'); g.restore();
    k.line(K, '-14,-18.6,.8 -8,-20.6,1.8 -2,-19,.8');
  });

  // ============================================================ not waiting pays

  // one bead went missing in third grade. Everybody still hears the difference
  add('jumpRope', (k) => {
    const { L, H, Y, K } = k, n = 17, P = along([[-11, 8], [-22, 2], [-29.4, -9], [-25, -23], [-9, -30.6], [9, -29], [24, -24], [30, -11], [23, 1.6], [11, 8]], n);
    k.line(L, P.map(([x, y]) => `${x},${y},2`).join(' '));
    for (let i = 0; i < n; i++) { if (i === 11) continue; const [ax, ay] = P[i], [bx, by] = P[i + 1], d = Math.hypot(bx - ax, by - ay), u = (bx - ax) / d, v = (by - ay) / d, q = 0.35, w = 3.6; k.cut(`${ax + u * q - v * w},${ay + v * q + u * w}! ${bx - u * q - v * w},${by - v * q + u * w}! ${bx - u * q + v * w},${by - v * q - u * w}! ${ax + u * q + v * w},${ay + v * q - u * w}!`, i % 2 ? L : H, [0.5, 1.2]); }
    for (const s of [-1, 1]) k.at(0, 18.6, s * 0.86, () => { const h = k.cut('-3.4,-18! 3.4,-18! 4.8,-6 4.8,13 6,18 0,21.6 -6,18 -4.8,13 -4.8,-6', Y, [1, 2.4]); k.in(h, () => { k.flat(K, '2.6,-16 2.8,12 4,17 7,17! 7,-16!'); k.line(K, '-7,14.4,1.7 7,14.4,1.7'); }); });
  });

  // you can see him coming from the gym
  add('sneakers', (k) => {
    const { L, H, Y, K, M } = k;
    k.cut('-22,0! -28,7 -37,-1! -34.6,10 -44,12! -36,18 -44,25! -33,25 -30,33! -22,27!', M ? L : Y, [1.1, 2.2]);
    const u = k.cut('-27,14! -29.6,3 -28,-8 -28.4,-17 -24,-21 -19,-17.6 -13,-13.4 -6.6,-15! -4,-23 1,-26.6 6,-24.6 9,-17! 15,-10.4 21,-7.4 30,-6 35.6,2 35,14!', H, [1.2, 2.8]); k.tone(u, -18);
    k.in(u, () => { k.flat(K, '-24,-14.6 -13,-8.6 -4,-12! -1,-20.6 3,-23! -4,-34! -30,-26!'); k.cut('19,-12! 16.6,-2 19.4,20! 48,20! 48,-12!', L, [1.6, 2.2]); });
    const s = k.cut('-29,9.6! -14,11.4 8,12.4 33,10.4! 37.6,16 35.6,24 28,28! -23,28! -30,24 -32,16', L, [1.2, 2.8]);
    k.in(s, () => k.flat(K, '-24,29! -6,26.4 18,25.4 31,21.6 37,13! 46,14! 46,36! -24,36!'));
    k.flat(K, '-29,16 -27,13.6! -8,15! -6,18.8 -8,23! -26,23! -29,20.6'); for (const x of [-22.4, -12.6]) k.flat(M ? L : H, ell(x, 18.6, 3.4, 3));
    // the strap has not stuck since September
    k.line(K, '14,-13,9.8 6,-2,12.4 1,7,11.4', '19,-29,7 11,-28.6,10 3,-21,12 -5,-9,12.4 -11,-1,11.4'); k.line(L, '14,-13,6.6 6,-2,8.8 1,6.4,7.8', '18,-29,4 11,-28.6,6.8 3,-21,8.6 -5,-9,8.8 -11,-1.6,7.8');
  });

  // one of them belongs to the other school
  add('pomPoms', (k) => {
    const { L, H, Y, K, M } = k;
    const ball = (cx, cy, R, a, b, seed, front) => {
      const w = (i) => { const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return v - Math.floor(v); }, S = [];
      // rows of strips, the long ones first; the higher a row sits, the shorter it is
      for (const [n, r, W, t0, up] of [[14, 1, 8, 0, 0], [9, 0.68, 8.6, 0.5, 2.5], [5, 0.38, 9, 0.2, 4.6]]) for (let i = 0; i < n; i++) {
        const t = (i + t0 + (w(i + n) - 0.5) * 0.36) / n * TAU, q = R * r * (0.88 + 0.24 * w(i * 3 + n)), x = Math.cos(t), y = Math.sin(t), hang = 4.6 * r * Math.abs(x), v = t + (w(i * 5 + n) - 0.5) * 0.26;
        S.push([(o, e) => `${cx + x * q * 0.1},${cy - up + y * q * 0.1},${W * 0.8 + o} ${cx + x * q * 0.62},${cy - up + y * q * 0.62 + hang * 0.2},${W + o} ${cx + Math.cos(v) * (q + e)},${cy - up + Math.sin(v) * (q + e) + hang},${W * 0.56 + o}`, (i * 3 + n) % 8 < 1 ? b : a, r === 1 && x > 0.3 && y < 0.8]);
      }
      if (front) for (const [s, , near] of S) if (near) k.line(K, s(5.4, 2.4)); for (const [s, c] of S) { k.line(K, s(1.9, 0.9)); k.line(c, s(0, 0)); } k.flat(a, ell(cx, cy - 4.6, 3.6));
    };
    for (const s of [-1, 1]) k.at(s * 6, 18, s * -0.5, () => { const h = k.cut('-3,-6! 3,-6! 3.4,16! -3.4,16!', M ? L : Y, [0.9, 2]); k.in(h, () => k.line(K, '-6,11,1.5 6,11,1.5')); });
    ball(16, -8.6, 20.4, L, H, 3); ball(-14, -5, 21.6, H, L, 8, true);
  });

  // ============================================================ and the rest of the bag

  // ow. ow. ow
  add('hotPotato', (k) => {
    const { L, H, Y, K, M } = k, R = M ? L : H;
    k.at(-1, 9, -0.36, () => {
      k.tone(k.cut('-27,3! -10,5 8,7 22,1 28,-6 35,-4 36,5 30,15 18,22 0,24 -26,24!', R, [1.2, 3]), 4);
      const p = k.cut('-19,-4 -18,-16 -9,-23.6 3,-22.4 12,-25.6 24,-22 29,-12 26,-2 16,3.6 7,8.6 -6,9.6 -15,5', Y, [1.3, 3.2]);
      k.in(p, () => { k.flat(K, '26,-12 23,-4.6 14,-.6 6,4 -2,5.4 4,7 14,2 23.4,-2.6'); for (const [x, y, a, l] of [[-9, -15, 0.9, 2.6], [0, -5, -0.4, 2.4], [6, -17, 0.2, 2.8], [18, -14.6, -0.9, 2.2], [13, -6, 0.5, 1.9]]) k.at(x, y, a, () => k.line(K, `${-l},0,1 0,.8,2.6 ${l},0,1`)); });
      k.cut('-28,9! -28,0 -24,-11 -17.6,-17.6 -11.4,-14 -12.6,-6 -15,1 -9,9 -12,17 -22,18', R, [1.1, 2.6]);
      k.cut('-39,1.6! -26,1! -25,25! -38,26!', L, [1, 2.4]); k.line(K, '-34.6,8,1.7 -27,7.6,1.7', '-34,18.6,1.7 -26.4,18.4,1.7');
    });
    for (const [x, y, s] of [[-9, -21, 0.84], [5, -25.6, 0.8], [18, -26, 0.8]]) k.line(L, `${x},${y},2 ${x - 4 * s},${y - 5 * s},4.6 ${x + 3.6 * s},${y - 11 * s},4.6 ${x - 0.6},${y - 17 * s},1.4`);
  });

  // pick a color. pick a number. it is always three
  add('cootieCatcher', (k) => {
    const { L, H, Y, T, K, M } = k, O = '0,13!', A = ['17,-14!', '-15.5,-13.2!', '-17,-32!', '15.5,-33!'], V = ['1.4,17.4!', '-31,-1!', '-1.4,-18.7!', '31,-2.6!'], C = ['31,30.6!', '-29.6,32!'];
    const face = (c, w, ...p) => k.cut(p.join(' '), c, w), thin = [0.9, 1.8], fat = [1, 2.6];
    for (const p of [[A[2], V[1]], [A[2], V[2]], [A[3], V[2]], [A[3], V[3]]]) face(L, thin, O, ...p);
    k.flat(K, '0,13! -1.4,-18.7! 5,-22! 4.6,-6!', '0,13! 15.5,-33! 21,-23.4!');
    face(M ? K : T, fat, A[1], V[1], C[1]); face(Y, fat, A[1], C[1], V[0]); face(M ? K : T, fat, A[0], C[0], V[3]); face(H, fat, A[0], V[0], C[0]);
    k.flat(K, ell(-15.8, 4.4, 2.8), ell(-11.4, 15.4, 2.8)); k.flat(M ? K : L, ell(15.6, .4, 2.7), ell(17, 10.4, 2.7), ell(19, 20.4, 2.7));
  });

  // one bite, and then back into the pocket
  add('toffee', (k) => {
    const { L, H, Y, K, M } = k;
    k.line(K, '24.6,2,13 25,13,8 25.2,22,6.6'); k.cut('25.2,19 30.4,28 25.2,34 20,28', Y, [1, 2.2]);
    k.at(-1, -2, -0.32, () => {
      const f = k.cut('-19,-7! -27,-19! -31,-11! -39,-15! -37,-5! -43,1! -37,6! -38,16! -31,12! -27,20! -19,7!', L, [1, 2.6]); k.in(f, () => k.line(M ? K : H, '-18,-2.4,2.4 -28,-7,4.2 -42,-8,5', '-18,3,2.4 -27,9,4.2 -37,17,5'));
      const b = k.cut('-8,-18! 17,-18 24,-15! 21,-8 25,-3! 32,-3 33.4,4! 33,13 26,18 -8,18!', Y, [1.3, 3.2]); k.in(b, () => { k.line(M ? K : L, '6,-12,1 12,-13.6,3.4 17,-13,1'); });
      const w = k.cut('-21,-9 -14,-19 1,-21! 5.6,-13.4! 1,-7! 7.6,0! 2,6.6! 7.6,13.4! 3,21! -14,20 -22,10', L, [1.3, 3]);
      k.in(w, () => { k.line(M ? K : H, '-13,-23,5 -17,0,6 -13,24,5', '-3,-23,5 -5.4,-8,5.6 -3.4,2,5.8 -5.4,12,5.6 -3,25,5'); });
    });
    k.flat(Y, '18.6,3! 31,-3! 28.6,9 26.8,17 26.8,24! 23.6,24! 23.4,15 21.6,9');
  });

  // the cheeks are full. he is not finished
  add('hamster', (k) => {
    const { L, H, Y, K, M } = k;
    for (const s of [-1, 1]) { k.cut(ell(s * 16, -24, 7.8, 7.6), Y, [1, 2.4]); k.flat(M ? K : H, ell(s * 16, -23, 4, 4.2)); }
    const b = k.cut('0,-28.6 -13,-26.6 -21,-16 -25,0 -24,18 -17,29 0,31 17,29 24,18 25,0 21,-16 13,-26.6', Y, [1.2, 3]);
    k.in(b, () => { k.flat(K, '22,10 18,21 8,27 -6,28 -18,24! -14,40! 40,40! 40,8!'); });
    for (const s of [-1, 1]) k.cut(`${s * 3},31 ${s * 5},26 ${s * 12},25.6 ${s * 17.4},29.6 ${s * 15},33.4 ${s * 6},33.6`, L, [0.9, 2]);
    for (const s of [-1, 1]) k.cut(ell(s * 17.6, 0, 13.8, 12, s * 0.2), L, [1.1, 2.6]);
    k.flat(L, ell(0, -2, 10, 7.4)); k.line(K, '0,-1,1.8 0,3,2', '-6,2.6,1 -3,5,2 0,3,2 3,5,2 6,2.6,1');
    k.line(K, '-25,3,.6 -21.6,6.4,1.7 -17,6,.6', '25,2,.6 22,5.4,1.7 17.4,5.4,.6');
    for (const s of [-1, 1]) { k.flat(K, ell(s * 9.8, -13.4, 4.2, 4.8)); k.flat(L, ell(s * 9.8 - 1.4, -15.2, 1.5)); }
    k.cut('-3.8,-6.4! 3.8,-6.4! 0,-1.6!', H, [0.6, 1.2]); k.cut('-2.8,4.4! 2.8,4.4! 2.4,9! -2.4,9!', L, [0.8, 1.4]); k.line(K, '0,4.6,.9 0,8.6,.9');
    const c = k.cut(ell(0, 19.4, 9.4, 9), L, [1, 2.4]); k.in(c, () => { for (let i = 0; i < 4; i++) { const t = i / 4 * TAU + 0.5, q = (r, o) => `${(Math.cos(t + o) * r).toFixed(1)},${(19.4 + Math.sin(t + o) * r).toFixed(1)}`; k.flat(M ? K : H, `0,19.4! ${q(6, 0.5)} ${q(12, 0.6)}! ${q(12, 1.4)}! ${q(6, 1.3)}`); } });
    for (const x of [-9.4, 9.4]) k.cut(ell(x, 21, 4.8, 4.2), Y, [0.9, 2]);
  });

  // feel it, but no looking
  add('grabBag', (k) => {
    const { g, L, Y, K, M } = k; g.rotate(-0.05); g.translate(0, 1);
    k.cut('-21,-4! -19.4,-15! -14.6,-19.6! -9.6,-15! -4.8,-19.6! 0,-15! 4.8,-19.6! 9.6,-15! 14.4,-19.6! 19.2,-15! 21,-4!', M ? L : Y, [1, 2]); k.flat(K, '-18,-3! -17,-12! -9.6,-10.4! 0,-10.4! 9.6,-10.4! 17,-12! 18,-3!');
    k.at(4, -20, 0.26, () => { const s = (o) => [`-10,-13,${5 + o} 0,0,${7.4 + o} 10,14,${5 + o}`, `10,-13,${5 + o} 0,0,${7 + o} -10,14,${5 + o}`]; k.line(K, ...s(3.8)); k.line(L, ...s(0)); });
    const b = k.cut('-23,-2! -18.4,-7.4! -13.8,-2! -9.2,-7.4! -4.6,-2! 0,-7.4! 4.6,-2! 9.2,-7.4! 13.8,-2! 18.4,-7.4! 23,-2! 25,31! -25,32!', Y, [1.2, 3]);
    k.in(b, () => { k.flat(K, '19.4,-12! 19.6,8 15,36! 44,36! 44,-14!'); k.line(K, '-25,24,1.6 -19.6,19,1.6 -20.4,13,.5'); });
    k.line(K, '-13,7.4,5 -7.6,.6,7 1,1,7.6 3.6,7.6,7.6 -2,13,6.8 -4.6,18,5.8'); k.flat(K, ell(-5, 25.4, 3.8, 3.4));
  });

  // five the right way up
  add('numberTwos', (k) => {
    const { g, L, H, Y, T, K, M } = k; g.rotate(0.2);
    const pencil = (x, y, a, up, w = 4.1) => k.at(x, y, a, () => {
      if (up) g.scale(1, -1);
      const p = k.cut(`-${w},-20! ${w},-20! ${w},22! -${w},22!`, Y, [0.8, 1.7]); k.in(p, () => k.flat(K, `${w * 0.45},-22! 8,-22! 8,23! ${w * 0.45},23!`));
      k.flat(K, '-2.2,-25.6! -.9,-32.4! .9,-32.4! 2.2,-25.6!'); k.cut(`-${w},-19! -1.6,-28.6! 1.6,-28.6! ${w},-19!`, L, [0.8, 1.7]);
      k.cut(`-${w},21! ${w},21! ${w},25! -${w},25!`, L, [0.7, 1.4]); k.cut(`-${w},25! ${w},25! ${w * 0.9},31 0,32.4 -${w * 0.9},31`, H, [0.8, 1.7]);
    });
    for (const [x, y, a, up] of [[-21, 2.4, -0.17, false], [-12.6, -0.6, -0.1, false], [21, 1.6, 0.17, false], [12.6, 0.6, 0.1, false], [-4.2, 1, -0.03, false], [4.2, -0.6, 0.03, true]]) pencil(x, y, a, up);
    k.cut('-26,-3.4! -13,-.6 0,0 13,-1 26,-4.2! 26,1.8! 13,5 0,6 -13,5.6 -26,3!', M ? K : T, [0.8, 1.8]);
  });

  BT.IconArt = Object.assign(BT.IconArt || {}, art);
})(window.BT = window.BT || {});

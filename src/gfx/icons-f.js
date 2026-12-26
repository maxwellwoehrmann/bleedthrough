/* TIC TAC GO: icon art, part six: what came out of thirteen pockets. Notes, pencils, and things that belong to somebody else.
   Registered for BT.Icons (see src/gfx/icons.js): 64 unit box, centred, up to 40 for tips.

   How these are cut: one thing each, as big as its box, two or three flat colors with solid black between them. Most of the
   time they sleep in the strip, small and violet, where only light and dark are left. So a light plane always lies on a dark
   one, the shape says what it is, and the joke is small and nobody needs it to know the thing. */
(function (BT) {
  'use strict';
  const { TAU, form, blot, brush, pts, sample } = BT.Ink;

  // ---- a small cutting kit, made fresh for each bake

  /* on-curve points of an ellipse, for the functions below */
  const ell = (cx, cy, rx, ry = rx, rot = 0, n = 8) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry, c = Math.cos(rot), s = Math.sin(rot); return (cx + x * c - y * s).toFixed(2) + ',' + (cy + x * s + y * c).toFixed(2); }).join(' ');
  /* the same points somewhere else: mirrored, turned, bigger */
  const put = (s, x, y, a = 0, sx = 1, sy = Math.abs(sx)) => s.trim().split(/\s+/).map((q) => { const [u, v, w] = q.replace('!', '').split(',').map(Number), c = Math.cos(a), t = Math.sin(a); return `${(x + u * sx * c - v * sy * t).toFixed(2)},${(y + u * sx * t + v * sy * c).toFixed(2)}${w === undefined ? '' : ',' + w}${q.endsWith('!') ? '!' : ''}`; }).join(' ');
  /* a stiff band of one width along a path with corners */
  function band(p, w) {
    const q = pts(p), d = q.slice(1).map((b, i) => { const x = b.x - q[i].x, y = b.y - q[i].y, l = Math.hypot(x, y); return [x / l, y / l]; });
    const side = (s) => q.map((a, i) => { const u = d[Math.max(0, i - 1)], v = d[Math.min(d.length - 1, i)], nx = u[1] + v[1], ny = -u[0] - v[0], l = Math.hypot(nx, ny), k = w / 2 * s / ((nx * v[1] - ny * v[0]) / l) / l; return `${(a.x + nx * k).toFixed(2)},${(a.y + ny * k).toFixed(2)}!`; });
    return side(1).concat(side(-1).reverse()).join(' ');
  }
  function kit(g, P) {
    const L = P.light, H = P.hot, Y = P.accent, T = P.deep, K = P.ink, M = P.mono;
    const k = {
      g, L, H, Y, T, K, M, G: P.tone,       // G: engraved grey, for one big plane where there is no color
      /* a gouache plane with a living ink line that parts it from its neighbours */
      cut(s, fill, w = [1, 2.4]) { const f = form(s, { w, rough: 0.4, step: 2 }); f.draw(g, fill, K); return f; },
      /* black things that must show on black */
      rim(s, fill, w = [1.6, 2.6], col = L) { const f = form(s, { w, rough: 0.4, step: 2 }); f.draw(g, fill, col); return f; },
      flat(col, ...s) { for (const q of s) blot(q, { rough: 0.35, step: 2 }).fill(g, col); },
      line(col, ...s) { for (const q of s) brush(q, { step: 2, rough: 0.3 }).fill(g, col); },
      in(f, fn) { f.within(g, fn); },
      at(x, y, a, fn, s = 1, sy = s) { g.save(); g.translate(x, y); g.rotate(a); if (s !== 1 || sy !== 1) g.scale(s, sy); fn(); g.restore(); },
      /* somebody took a bite: the hole goes right through, and its edge is drawn again */
      bite(...s) { g.save(); g.globalCompositeOperation = 'destination-out'; for (const q of s) blot(q, { rough: 0.35, step: 2 }).fill(g, '#000'); g.restore(); },
      cross(col, x, y, r, w) { k.line(col, `${x - r},${y - r},${w * 0.7} ${x},${y},${w} ${x + r * 0.95},${y + r * 1.05},${w * 0.6}`, `${x + r},${y - r * 0.95},${w * 0.6} ${x + r * 0.05},${y},${w * 1.05} ${x - r * 0.95},${y + r},${w * 0.7}`); },
      ring(col, x, y, r, w, ry = r) { const p = ell(x, y, r, ry).split(' '); k.line(col, p.concat(p[0], p[1]).map((q, i) => q + ',' + (w * (i > 8 ? 0.5 : i % 4 === 1 ? 1.12 : 0.92)).toFixed(2)).join(' ')); },
      /* the outline of something that is missing */
      dashes(col, s, w, on, off) {
        const q = sample(pts(s), true, 0.5), n = q.length, len = [0]; for (let i = 1; i <= n; i++) len.push(len[i - 1] + Math.hypot(q[i % n][0] - q[i - 1][0], q[i % n][1] - q[i - 1][1]));
        const all = len[n], m = Math.round(all / (on + off)), at = (l) => { let i = 0; while (i < n - 1 && len[i + 1] < l) i++; return q[i]; };
        for (let i = 0; i < m; i++) { const a = i / m * all, t = [0, 0.33, 0.66, 1].map((u) => at((a + u * on) % all)); k.line(col, t.map((v) => `${v[0].toFixed(2)},${v[1].toFixed(2)},${w}`).join(' ')); }
      },
    };
    return k;
  }
  const art = {};
  /* scale and nudge, measured from the finished pictures, so each one fills the box and sits in its middle */
  const FIT = {
    earPencil: [0.94, -0.8, -1.2], walkieTalkie: [0.98, -0.3, -1.5], stickerAlbum: [0.97, -1, -3.4], dressCode: [0.97, -0.5, -2.4], crayons: [1.02, -0.7, -0.6], classPhoto: [0.93, -0.5, -0.5],
    halfSandwich: [1.04, 7.8, 0.3], trickPencil: [0.99, -4.3, 6.4], loveLetter: [0.93, -0.5, -0.3], loanerPen: [1.02, -1.5, 1.5],
  };
  const add = (id, draw) => { art[id] = (g, P) => { const f = FIT[id]; if (f) { g.translate(f[1], f[2]); g.scale(f[0], f[0]); } draw(kit(g, P), g, P); }; };

  // you will look for it all afternoon
  add('earPencil', (k, g) => {
    const { L, H, Y, T, K, M } = k, E = (q) => put(q, 4.6, 2, 0.05, 1.02, 1);
    k.at(-0.6, -13.4, -0.3, () => {
      const b = k.cut('-26,-8.2! 27,-8.2! 27,8.2! -26,8.2!', M ? L : Y, [1.2, 2.8]); k.in(b, () => k.flat(K, '-30,5! 32,5! 32,11! -30,11!'));
      k.cut('-26,-8.2! -35.6,-2.2! -35.6,2.2! -26,8.2!', L, [1.2, 2.4]); k.flat(M ? K : T, '-34.6,-3.2! -42.4,.2! -34.6,3.2!');
      k.cut('27,-8.8! 33,-8.8! 33,8.8! 27,8.8!', L); k.cut('33,-8.2! 39.4,-8 43.4,0 39.4,8 33,8.2!', H);
    });
    const e = k.cut(E('-7,-9! -9,-21 -1,-31 11,-32 21,-23 22,-8 17,6 11,16 7,27 -2,32 -10,27 -10,17 -13,9! -15,2 -10,-4!'), L, [2.4, 3.8]);
    k.in(e, () => k.flat(M ? L : H, E('-4,-9 1,-19 8,-22 13.4,-15.6 12.4,-5 7,6 2,14 -4,16 -8,9! -3.6,2!')));
    k.line(K, E('-5,-10,1 -1,-20.6,3 8,-23.6,3.6 14.4,-16.4,3.8 13.4,-5,3.2 8,7,2.4 4,13.6,.8')); k.flat(K, E('-4,-3.6 2,-11 7.4,-9 7.4,-1 3.6,5.4 -2.6,9! -.6,2.6!'));
    k.cut(put('0,-5! 1.5,-1.7! 5,-1.4! 2.3,1! 3.2,4.6! 0,2.6! -3.2,4.6! -2.3,1! -5,-1.4! -1.5,-1.7!', 2.4, 25, 0.2, 1.1), M ? K : T, [0.6, 1.2]);
  });

  // you have to say over. Over
  add('walkieTalkie', (k, g) => {
    const { L, H, Y, T, K, M } = k;
    const one = (s, col, knob) => {          // s: which way it leans. Everything is mirrored but the light
      const X = (q) => put(q, -17 * s, 12.6, 0.2 * s, s, 1), rod = (w) => put(`-17,-1,${w} -10,-13,${w} 9,-29,${w}`, 0, 0, 0, s, 1);
      k.line(K, rod(12.6)); k.line(L, rod(7.6)); k.cut(ell(10.6 * s, -30.4, 5.8), knob, [1, 2]);
      const b = k.cut(X('-14.6,-12 -10.6,-17! 10.6,-17! 14.6,-12 14.6,17 10.6,22! -10.6,22! -14.6,17'), col, [1.4, 3.4]);
      k.in(b, () => k.flat(K, put('11.6,-30! 30,-30! 30,40! -40,40! -40,19! 5,19 11.2,13', -17 * s, 12.6, 0.2 * s, 1)));
      k.line(K, X('-8,-10.4,3.2 7.4,-10.4,3.2'), X('-8,-4.4,3.2 7.4,-4.4,3.2'), X('-8,1.6,3.2 7.4,1.6,3.2')); k.cut(ell(...X('-1,11.8').split(',').map(Number), 5.4), M ? K : L, [0.9, 2]);
    };
    one(-1, M ? L : Y, M ? K : H); one(1, M ? L : H, M ? K : Y);
  });

  // page two is all doubles, and the one with the long neck is still out there
  const REX = '13,-10.4! 12.6,-14.4 6,-16 -.4,-14.6 -2.6,-9.6 -4,-4 -8,-.6 -13.4,-2.6! -13,5 -8.6,9.6 -9,16! -2.4,16! -1.6,11.6 2,11.6 2,16! 8.6,16! 7.4,9 7.2,4! 12,6.4! 11,.6! 6.4,-1.4 6.4,-4.4! 12.6,-4! 13,-7.4! 6.6,-8!',
    LONG = '-13.4,-12! -8,-17 -3,-14.6 -1.4,-7 1.4,-1.6 7,-.8 11,2.6 16,-2! 14.6,7 11,11 11,16.4! 5,16.4! 4.4,11.4 0,11.4 -.4,16.4! -6.6,16.4! -7.6,6 -8.4,-2 -8.4,-9.6 -12.6,-8.6!';
  add('stickerAlbum', (k, g) => {
    const { L, H, Y, T, K, M } = k, at = [-17.4, 1, -0.1, 0.98];
    k.cut('0,-16! -10,-22 -23,-25 -37,-22! -37,27! -23,23.6 -10,26 0,32! 10,26 23,23.6 37,27! 37,-22! 23,-25 10,-22', M ? L : Y, [1.4, 3]);
    k.cut('-1,-11.6! -11,-17.4 -22,-19.8 -32.6,-18! -32.6,21! -22,18 -11,20 -1,25.6!', M ? K : T, [0.8, 1.6]);
    const r = k.cut('1,-11.6! 11,-17.4 22,-19.8 32.6,-18! 32.6,21! 22,18 11,20 1,25.6!', M ? L : T, [0.8, 1.6]); k.in(r, () => k.flat(K, '0,-20! 4,-20! 2,0 4.6,30! 0,30!'));
    form(put(REX, ...at), { w: [2.8, 3], rough: 0.2, step: 2 }).draw(g, M ? L : H, L); if (M) form(put(REX, ...at), { w: [0.8, 1.2], rough: 0.2, step: 2 }).draw(g, L, K); k.flat(K, ell(...put('5,-11', ...at).split(',').map(Number), 1.7));
    k.flat(K, put(LONG, 18, 1.4, 0.02, 0.96)); if (!M) k.dashes(L, put(LONG, 18, 1.4, 0.02, 1.06), 2.2, 4, 3.2);
  });

  // three pages long. This one is within the rules
  add('dressCode', (k, g) => {
    const { L, H, Y, T, K, M } = k, tee = '-9,-28! -18,-25 -37,-11! -29,6! -20,-1! -21,32! 21,32! 20,-1! 29,6! 37,-11! 18,-25 9,-28! 0,-22';
    const s = M ? k.rim(tee, K, [1.6, 2.2]) : k.cut(tee, H, [1.4, 3.2]); k.in(s, () => { if (!M) k.flat(K, '17.4,4! 23,4! 24,36! 8,36! 15,24'); });
    k.line(M ? L : K, '-34.4,-6.2,1.6 -26.4,6.6,2', '34.4,-6.2,1.6 26.4,6.6,2');
    // it is all printed on: lapels, shirt, buttons, and the tie that has to be there
    k.flat(K, '-10,-28! -17,-12! -12,-9! -16,-5! 0,30! 16,-5! 12,-9! 17,-12! 10,-28!'); k.cut('-9,-28! 0,-22 9,-28! 11.4,-12 8,7 0,22! -8,7 -11.4,-12', L, [1.2, 2]);
    k.flat(K, ell(0, -1.4, 2.3), ell(0, 6, 2.3), ell(0, 13, 2)); k.flat(L, '-17.2,-23.4! 0,-17.4! 17.2,-23.4! 17.6,-14 17.2,-4.6! 0,-10! -17.2,-4.6! -17.6,-14');
    k.flat(K, '-15.6,-21! -3.4,-15.8! -3.4,-11.8! -15.6,-6.8! -16.2,-14', '15.6,-21! 3.4,-15.8! 3.4,-11.8! 15.6,-6.8! 16.2,-14', '-2.2,-16.6! 2.2,-16.6! 2.4,-11! -2.4,-11!');
  });

  // everybody has their favorite
  add('crayons', (k, g) => {
    const { L, H, Y, T, K, M } = k;
    const wax = (x, y, col, worn) => { const c = k.cut(put(worn ? '-5.6,40! -5.6,3! -1,-1.4 5.6,.6! 5.6,40!' : '-5.6,40! -5.6,11! -2.2,0! 2.2,0! 5.6,11! 5.6,40!', x, y), M ? L : col, [1, 2.2]); k.in(c, () => k.flat(K, put(worn ? '2.6,0! 9,0! 9,44! 2.6,44!' : '1.4,-2! 9,8! 9,44! 2.6,44! 2.6,11!', x, y))); if (!worn) k.line(K, put('-5.4,14.6,2 5.4,14.6,2', x, y)); };
    [[-23, -30, H], [-11.5, -34, L], [0, -32, T], [11.5, -34.4, Y], [23, -30.4, H]].forEach((q) => wax(...q));
    [[-17.2, -17, Y], [-5.7, -8, H, true], [5.8, -18, L], [17.3, -17, T]].forEach((q) => wax(...q));
    const b = k.cut('-31,1! 31,0! 29.4,33! -30,34!', M ? L : Y, [1.4, 3.2]); k.in(b, () => k.flat(K, '25,-6! 40,-6! 40,40! -40,40! -40,30.4! 19,30 24.6,25'));
    k.line(M ? K : H, '-16,7,4.6 -3,16,6.8 10,25.4,3.8'); k.line(M ? K : T, '10.6,7.4,3.8 -2,16,6.8 -15.4,25.4,4.6');
  });

  // everybody blinked
  add('classPhoto', (k, g) => {
    const { L, H, Y, T, K, M, G } = k; g.rotate(-0.05);
    k.cut('-37,-30! 37,-30! 37,30! -37,30!', M ? L : Y, [1.4, 3.4]);
    const p = k.cut('-32.4,-25.4! 32.4,-25.4! 32.4,25.4! -32.4,25.4!', M ? G : T, [1.4, 1.4]), hair = {        // only on top, so that everybody is a round O with both eyes shut
      side: ['-1.04,-.3! -1.04,-.76 -.5,-1.16 .1,-1.22 .8,-.98 1.08,-.44 1.04,-.06! .5,-.56 -.3,-.62!', M ? K : H],
      curls: ['-1,-.18! -1.36,-.42 -1.14,-.8 -.96,-1.18 -.46,-1.24 -.02,-1.5 .5,-1.26 1,-1.18 1.16,-.8 1.36,-.42 1,-.18! .7,-.52 .34,-.48 .02,-.66 -.36,-.48 -.7,-.54', M ? K : H],
      bowl: ['-1.06,-.1! -1.12,-.7 -.7,-1.14 0,-1.26 .7,-1.14 1.12,-.7 1.06,-.1! .84,-.46! 0,-.52 -.84,-.46!', K],
      palm: ['-1,-.24! -1.02,-.76 -.3,-1.08! -.74,-1.72! -.1,-1.5! .24,-1.86! .3,-1.44! .88,-1.58! .34,-1.06! 1.02,-.76 1,-.24! .5,-.56 0,-.64 -.5,-.56', K],
      spikes: ['-.98,-.16! -1.24,-.6! -.86,-.8! -1.06,-1.36! -.42,-1.16! -.12,-1.64! .28,-1.16! .9,-1.42! .84,-.84! 1.24,-.66! .98,-.16! .6,-.6! .26,-.42! -.1,-.66! -.5,-.44!', M ? L : Y],
    };
    k.in(p, () => {
      const kid = (x, y, r, h, mouth) => {
        const u = r / 10; k.cut(ell(x, y, r, r * 0.98), L, [1.2, 2.4]); k.cut(put(hair[h][0], x, y, 0, r), hair[h][1], [0.8, 1.8]);
        k.line(K, ...[-3.9, 4.3].map((e) => `${x + (e - 3) * u},${y + 0.2 * u},${1.8 * u} ${x + e * u},${y + 2.2 * u},${3.3 * u} ${x + (e + 3) * u},${y + 0.2 * u},${1.8 * u}`), mouth.map((q) => `${x + q[0] * u},${y + q[1] * u},${q[2] * u}`).join(' '));
      }, grin = [[-2.6, 5.4, 1], [0.2, 6.9, 2.4], [3, 5.4, 1]], flat = [[-2, 6.6, 2], [2.6, 6.2, 2]], o = [[-0.8, 6.4, 3.4], [0.8, 6.4, 3.4]];
      kid(-11.4, -7.6, 10.4, 'side', flat); kid(12.6, -6.4, 10.4, 'palm', grin); kid(-21.4, 14.4, 11.2, 'bowl', grin); kid(0.8, 15.6, 11.2, 'spikes', o); kid(22.8, 14.8, 11.2, 'curls', flat);
    });
  });

  // nobody has ever said no
  add('halfSandwich', (k, g) => {
    const { L, H, Y, T, K, M } = k; g.rotate(-0.05);
    const low = k.cut('-37,19! 40,19! 40,32! -34,32!', L, [1.4, 3.2]); k.in(low, () => k.flat(K, '-40,28.4! 40,28.4! 40,40! -40,40!'));
    for (const x of [-25, -9, 7, 23]) k.cut(ell(x, 19, 9, 6), M ? K : T, [1, 2]);
    k.cut('-39,10! 40,10! 40,14! 19,14.6! 9,24! 0,14.6! -14,14.6! -23,23! -32,14.6!', Y, [1, 2.2]);
    k.cut('-39,5! -9,-29 0,-34 9,-29 39,5!', M ? L : Y, [1.6, 2.4]); k.cut('-29,6.4! -5,-21.6 0,-25 5,-21.6 29,6.4!', L, [1.4, 1.4]);
    k.cut('-38,3.4! 40,3.4! 40,12.6! -36,12.6!', L, [1.8, 2.2]);
    // somebody did not say no
    k.bite('46,-14! 21,-13 19,-5 23.6,-0.6! 15,2 14,11 20,15.6! 13,19 14,29 21,40! 46,40!');
    k.line(K, '25.6,-14.6,1.4 20.4,-10,3 20.6,-3.6,3 23.8,-.8,1.6', '23.6,-.8,1.6 16,2.4,3.2 15,9.6,3.2 20,15.6,1.6', '19.8,15.6,1.6 13.8,19.4,3.2 14,27,3.2 17,33,1.4');
  });

  // it says: do not forget. Somebody is under it, reading
  add('stickyNote', (k, g) => {
    const { L, H, Y, T, K, M } = k; g.rotate(-0.07);
    k.cut('-10,6! 30,-10! 31,31! -8,31!', M ? K : T, [1.2, 2.4]);
    k.cut(ell(22.4, 22.6, 6.6, 6), L, [0.6, 1.2]); k.flat(K, ell(20.4, 21.2, 3));
    const p = k.cut('-31,-31! 30,-31! 30,6! 20,14 10,22 4,31! -31,31!', Y, [1.4, 3.4]);
    k.cut('30,6! 21,5 12,3 6,2! 7,12 5,23 4,31! 11,22 20,14', L, [1, 2.4]);
    k.cross(M ? K : T, -7, -7, 14, 10.6);
  });

  // it only knows the one letter
  add('trickPencil', (k, g) => {
    const { L, H, Y, T, K, M } = k, way = '24,-29! -4,-12! 17,7! 0,19.6!';
    k.cross(M ? K : H, -22, 20, 10, 8);
    k.cut('-5,13! -12.4,26.6! -8,29.6! 4.6,25.6!', L, [1.2, 2.4]); k.flat(M ? K : H, '-13.4,25.4! -17,33! -7.4,29.6!');
    const b = k.cut(band(way, 14), M ? L : Y, [1.4, 3]); k.in(b, () => { k.flat(K, '-60,-60! 60,-60! 60,60! -60,60!'); k.flat(M ? L : Y, band(put(way, -2.4, -2.9), 13.4)); k.flat(K, band(put(way, -0.6, -0.8), 1.4)); });
    k.cut(band('29.6,-32.4! 24,-29!', 15), L, [1, 2.2]); k.cut('25,-40.6! 31,-43 37,-40 39.6,-34 33.4,-26!', H, [1.2, 2.4]);
  });

  // no it is not. Their red on my letter, my blue around theirs
  add('oppositeDay', (k, g) => {
    const { L, H, Y, T, K, M } = k, head = '-29,-34! 29,-34! 29,-18! -29,-18!'; g.rotate(0.05);
    const p = k.cut('-29,-28! 29,-28! 29,33! -29,33!', L, [1.4, 3.4]); k.in(p, () => k.flat(M ? K : T, '-34,38! -29,33! -14,25 -5,11 4,-1 14,-13 29,-19! 40,-24! 40,44! -30,44!'));
    if (M) k.rim(head, K, [1, 1.4]); else k.cut(head, Y, [1.4, 2.4]);
    for (const x of [-14, 14]) { k.flat(K, ell(x, -24.6, 3.8)); k.line(K, `${x},-25,7 ${x},-38,7`); k.line(L, `${x},-24.6,3.4 ${x},-38,3.4`); }
    if (!M) k.cross(K, -12.6, -2.8, 10, 11.4); k.cross(M ? K : H, -12.6, -2.8, 10, 8); k.ring(L, 13.4, 15.6, 9.4, 6.4);
  });

  // nobody signed it
  add('loveLetter', (k, g) => {
    const { L, H, Y, T, K, M } = k; g.rotate(-0.08);
    const e = k.cut('-37,-25! 37,-25! 37,25! -37,25!', L, [1.6, 3.8]);
    k.in(e, () => { k.flat(K, '0,2! 40,28! 40,40! -40,40! -40,28.6! -34,24! 0,3!'); k.flat(L, '0,5.6! 33,28! -33,28!'); });
    k.line(K, '-37,-25,1.4 -18,-9,2.4 0,7,2.8 18,-9,2.4 37,-25,1.4');
    k.cross(M ? K : T, -25, 2.6, 5.4, 4.6); k.cross(M ? K : T, 25, 2.6, 5.4, 4.6);
    k.cut('0,20! -11,9 -14.6,-1 -10,-9 -3,-8 0,-3! 3,-8 10,-9 14.6,-1 11,9', M ? K : H, [1.4, 3]); k.line(L, '-9.4,-2.6,.8 -8.6,1.4,2.8 -5,6,.8');
  });

  // you will never see it again, whatever they hang on it
  add('loanerPen', (k, g) => {
    const { L, H, Y, T, K, M } = k, chain = [[13, -32], [20.4, -31.4], [26.6, -27], [29.4, -20], [28.8, -12.4]];
    chain.forEach((q) => k.flat(K, ell(q[0], q[1], 6))); chain.forEach((q) => k.flat(M ? L : Y, ell(q[0], q[1], 4.2)));
    k.flat(K, ell(19.4, 15.6, 20, 19.6, 0, 10)); k.cut('20,-1! 20.6,-7! 29.4,-6.4! 28.4,0!', M ? L : Y, [1.2, 2.2]);
    const b = k.rim(ell(19.4, 15.6, 15, 14.8, 0, 10), M ? K : T, [3, 3]); k.in(b, () => { if (!M) k.flat(K, '2,27 13,26.4 23.6,22 29,12.6 29.6,0! 50,0! 50,50! -10,50!'); }); k.flat(L, '7.6,20! 6.6,11 12,4 21,2.4! 16.4,7 13.6,12 12.6,19!');
    k.at(-13, 1, 0.58, () => {
      const q = k.cut('-7.4,-26! 7.4,-26! 7.4,19! -7.4,19!', L, [1.4, 3]); k.in(q, () => { if (!M) k.flat(K, '4.8,-30! 9,-30! 9,22! 4.8,22!'); k.flat(M ? K : H, '-3.2,-30! 1.4,-30! 1.4,22! -3.2,22!'); });
      k.cut('-7.4,19! 7.4,19! 2.8,33! -2.8,33!', M ? L : Y, [1.2, 2.4]); k.flat(M ? K : H, '-2.4,33! 2.4,33! .8,38 -.8,38'); k.cut('-7.4,-25! -7.4,-33 -4,-36! 4,-36! 7.4,-33 7.4,-25!', M ? K : H, [1.2, 2.4]);
    });
  });

  // the nurse has one idea. This is it. Half of it has melted
  add('icePack', (k, g) => {
    const { L, H, Y, T, K, M } = k; g.rotate(0.05);
    const b = k.rim('-26,-23! 26,-23! 25.6,-7 31,10 29,26 18,32 0,30 -18,32 -29,26 -31,10 -25.6,-7', K, [2, 2.6]); k.in(b, () => { if (!M) k.flat(T, '-40,15 -24,12.6 -8,15.4 10,12.8 40,15.6! 40,40! -40,40!'); });
    /* a cube, seen from one corner */
    const cube = (x, y, a, e) => k.at(x, y, a, () => { const w = e * 0.9, h = e * 0.46; k.cut(`0,${-e}! ${w},${-h}! ${w},${h}! 0,${e}! ${-w},${h}! ${-w},${-h}!`, L, [2, 3]); k.flat(M ? K : T, `1.2,1.4! ${w - 1},${-h + 1.6}! ${w - 1},${h - 1}! 1.2,${e - 1.4}!`); k.line(K, `${-w},${-h},1 0,0,2.2 0,${e},1.4`, `0,0,1.8 ${w},${-h},1`); });
    cube(9.4, -7.4, 0.24, 13); cube(15, 14.6, -0.12, 14.4); cube(-11.4, 10.4, 0.08, 18.4);
    k.flat(M ? K : H, put('0,8.4! -6.4,1.6 -8,-3.4 -5.4,-7.4 -1.6,-6.4 0,-3! 1.6,-6.4 5.4,-7.4 8,-3.4 6.4,1.6', -19.6, 13, 0.2, 1));
    k.cut('-30,-34! 30,-34! 30,-22.4! -30,-22.4!', L, [1.2, 2.8]); k.line(M ? K : H, '-29,-28.2,3.8 29,-28.2,3.8');
  });

  BT.IconArt = Object.assign(BT.IconArt || {}, art);
})(window.BT = window.BT || {});

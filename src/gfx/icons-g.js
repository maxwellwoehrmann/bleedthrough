/* TIC TAC GO: icon art, part seven. Thirteen more things one can own: from a desk, a pocket and the schoolyard.
   Registered for BT.Icons (see src/gfx/icons.js): 64 unit box, centred, up to 40 for tips.

   How these are cut: one thing, one silhouette, two or three flat colors, one black shadow at the lower right. It is known at 44 and again at
   34, asleep, where light is the brightest, then accent, then hot, and deep is nearly night: so nothing that matters is drawn in deep alone.
   What makes somebody smile is part of the thing and never floats next to it. */
(function (BT) {
  'use strict';
  const { TAU, form, blot, brush, hatch, sample, normals, pts } = BT.Ink;

  /* on-curve points of an ellipse */
  const ell = (cx, cy, rx, ry = rx, rot = 0, n = 8) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry, c = Math.cos(rot), s = Math.sin(rot); return (cx + x * c - y * s).toFixed(2) + ',' + (cy + x * s + y * c).toFixed(2); }).join(' ');

  function kit(g, P) {
    const L = P.light, H = P.hot, Y = P.accent, T = P.deep, K = P.ink, M = P.mono;
    const k = {
      g, L, H, Y, T, K, M, S: P.tone,
      /* a gouache plane with a thin living ink line that parts it from its neighbours */
      cut(s, fill, w = [0.9, 2.2]) { const f = form(s, { w, rough: 0.4, step: 2 }); f.draw(g, fill, K); return f; },
      /* black things that must show on black */
      rim(s, fill, w = [1.6, 2.6], col = L) { const f = form(s, { w, rough: 0.4, step: 2 }); f.draw(g, fill, col); return f; },
      flat(col, ...s) { for (const q of s) blot(q, { rough: 0.35, step: 2 }).fill(g, col); },
      line(col, ...s) { for (const q of s) brush(q, { step: 2, rough: 0.3 }).fill(g, col); },
      in(f, fn) { f.within(g, fn); },
      /* cut out with scissors: what lies behind it shows, and the ink backing goes round the edge */
      hole(...s) { g.save(); g.globalCompositeOperation = 'destination-out'; for (const q of s) blot(q, { rough: 0.3, step: 1.5 }).fill(g, '#000'); g.restore(); },
      /* where color would carry the plane, the pen does it in black and white. from: how deep the shade starts */
      tone(f, from = 0, deep = 40) {
        if (!M) return; const p = (n, d) => `${(0.62 * n - 0.78 * d).toFixed(1)},${(0.78 * n + 0.62 * d).toFixed(1)}!`, h = hatch([p(from, -60), p(from, 60), p(from + deep, 60), p(from + deep, -60)].join(' '), { a: Math.atan2(-0.78, -0.62), s: 4.8, w: 2.8, lead: true, fray: 10, bow: 0.8 });
        f.within(g, () => h.fill(g, K));
      },
      at(x, y, a, fn, s = 1, sy = s) { g.save(); g.translate(x, y); g.rotate(a); if (s !== 1 || sy !== 1) g.scale(s, sy); fn(); g.restore(); },
      /* the X somebody writes: two pulls */
      cross(col, x, y, r, w) { k.line(col, `${x - r},${y - r},${w * 0.8} ${x},${y},${w} ${x + r * 0.95},${y + r * 1.05},${w * 0.7}`, `${x + r},${y - r * 0.95},${w * 0.7} ${x + r * 0.05},${y},${w * 1.05} ${x - r * 0.95},${y + r},${w * 0.8}`); },
    };
    return k;
  }
  const art = {};
  /* scale and nudge, measured from the finished pictures, so each one fills the box and sits in its middle */
  const FIT = {
    grudgeList: [0.97, 0, 0], wobblyDesk: [0.94, -10.6, -4.4], lastStraw: [0.92, -1.6, 0.6], padBack: [0.94, 7, 0.6], sugarRush: [1, -3, -1], inkblot: [0.95, 0, 0], boomerang: [1, -6, -4],
    pinata: [0.98, -1, 2.6], timeCapsule: [0.93, 0, -4.4], flipBook: [0.95, -0.6, -8], fourSquare: [0.94, 0, -1.6], goStone: [0.95, 0, 0],
  };
  const add = (id, draw) => { art[id] = (g, P) => { const f = FIT[id]; if (f) { g.translate(f[1], f[2]); g.scale(f[0], f[0]); } draw(kit(g, P), g); }; };

  // the same name three times, underlined twice. The red pencil never leaves the spiral
  add('grudgeList', (k, g) => {
    const { L, H, Y, T, K, M } = k; g.rotate(-0.13);
    k.cut('-17,-19! 25,-20! 27,34! -14,35!', M ? K : T, [0.8, 2]);
    const p = k.cut('-22,-22! 21,-23! 22.6,30! -20,31.6!', L, [1.1, 2.6]); k.in(p, () => k.flat(K, '18.6,-30! 40,-30! 40,40! -40,40! -40,28.6! 18.4,27.4!'));
    for (const y of [-7.6, 6.6, 20.8]) {
      k.line(K, `-16,${y},2 -13,${y - 5.4},3 -10,${y - 0.4},3 -7,${y - 5},3 -4,${y - 0.6},3 -0.6,${y - 4.4},2.8 8,${y - 2.4},1.4`);
      k.line(M ? K : H, `-17,${y + 3.2},1.8 0,${y + 2.6},2.8 15,${y + 2.2},1.6`, `-15.6,${y + 6.8},1.6 0,${y + 6.2},2.6 12.6,${y + 6},1.2`);
    }
    const X = [-15.6, -5, 5.6, 16.2]; X.forEach((x) => k.flat(K, ell(x, -17, 2.3)));
    k.at(0, -26, -0.03, () => { const q = k.cut('-22,-4.4! 22,-4.4! 22,4.4! -22,4.4!', M ? L : H, [0.9, 2]); k.in(q, () => k.flat(K, '-30,2! 30,2! 30,8! -30,8!')); k.cut('22,-4.4! 34,0! 22,4.4!', L, [0.8, 1.7]); k.flat(M ? K : H, '30,-1.6! 34.6,0! 30,1.6!'); k.cut('-28,-4.2! -22,-4.4! -22,4.4! -28,4.2!', M ? L : Y, [0.8, 1.7]); });
    X.forEach((x) => { k.line(K, `${x},-16.8,4.6 ${x - 2.6},-25,5.4 ${x + 1.4},-33.4,4.6`); k.line(L, `${x},-17.4,2 ${x - 2.4},-25,2.8 ${x + 1.4},-32.8,1.8`); });
  });

  // one leg is too short, and one math test is not enough
  add('wobblyDesk', (k, g) => {
    const { L, H, Y, T, K, M } = k, R = M ? L : H;
    k.at(20, 25, 0.2, () => {
      g.translate(-20, -25);
      k.line(K, '-22,4,11.4 -25,41,10'); k.line(R, '-22,4,7.6 -25,40.4,6.2'); k.line(K, '19,4,11.4 20,24,10.6'); k.line(R, '19,4,7.6 20,23.4,6.8'); k.flat(M ? K : L, ell(-25, 41, 4.8, 3.2, -0.1));
      const b = k.cut('-29,-6! 27,-6! 26.4,10! -28.4,10!', R, [1, 2.8]); k.in(b, () => k.flat(K, '-22.6,-2! 21,-2! 20.4,5.4! -22,5.4!'));
      const t = k.cut('-35,-12! -28,-20! 38,-20! 33.6,-12!', Y, [1, 1.8]); k.tone(t, 4); k.cut('-35.4,-12.4! 33.6,-12.4! 33.6,-5! -35,-5!', Y, [0.9, 2.6]); k.line(K, '-20,-16,.4 -6,-16.8,1.5 6,-16,.4');
      k.at(25, -20.6, 0.02, () => { k.cut('-19,-4.2! 8,-4.2! 8,4.2! -19,4.2!', L, [1.1, 2.4]); k.cut('-24.6,-4! -19,-4.2! -19,4.2! -24.6,4!', R, [0.8, 1.8]); k.cut('8,-4.2! 19.6,0! 8,4.2!', L, [0.8, 1.9]); k.flat(K, '15.4,-1.6! 20,0! 15.4,1.6!'); });
    });
    k.at(20, 30.4, 0.05, () => { k.cut('-12,-5.4! 9,-6 13,-3 13.6,1.6 10,5 -14,5.6! -13,1.4! -11,.4!', L, [1.1, 2.6]); k.line(K, '-12,.4,1.8 2,0,1.9 9,-.6,.8'); k.line(M ? K : H, '-8,-3,1 -1,-3.2,2.2', '-9,3,1 3,2.6,2'); });
  });

  // everything was fine until this one
  add('lastStraw', (k, g) => {
    const { L, H, Y, T, K, M } = k, C = M ? L : Y;
    // what is left of his legs
    k.cut('-14,14! -24,17 -34,24! -40,24! -40,29! -30,29.4! -20,25 -8,24!', C, [1.2, 2.6]); k.cut('20,14! 30,16 38,23! 43,23! 43,28.4! 33,28.6! 26,25 12,24!', C, [1.2, 2.8]);
    k.line(K, '31,2,5.6 37,6,5 38,12,4'); k.line(C, '30,1,2.4 36.4,5.6,2.2 37.4,11,1.4'); k.cut(ell(37.6, 14, 2.6, 3.4), M ? L : H, [0.7, 1.4]);
    const b = k.cut('-39,-9 -40,-15 -34,-22 -27,-25! -25.4,-31! -21,-24! -17.6,-17 -18.4,-5 -15,-1 -11,-10 -5,-16 0,-10 4,5! 9,5! 12,-9 19,-15 26,-9 29.6,3 32,14 27,24 14,27! -12,27! -22,23 -26,8 -29,-4 -32,-7', C, [1.3, 3]);
    k.in(b, () => { k.flat(K, '28,-14! 44,-14! 44,40! -40,40! -34,22! -12,23.4! 12,23.4! 23,20 28,10'); k.line(K, '-40,-9,1.2 -36,-11.4,2.2 -32.6,-9.4,2 -30.6,-10.6,.8'); }); k.tone(b, 16);
    k.cut(ell(-27.4, -18.4, 5.6, 5.8), L, [0.8, 1.6]); k.flat(K, ell(-25.4, -20, 2.2)); k.flat(K, ell(-37.4, -15.6, 1.1, 0.9));
    // the straw, bend and all. Its stripes go round the bend with it
    const q = sample(pts('-2,14 7,0 16.6,-15 21,-20.4 27,-22.6 37,-24'), false, 0.7), N = normals(q, false), side = (i, w) => `${(q[i][0] + N[i][0] * w).toFixed(2)},${(q[i][1] + N[i][1] * w).toFixed(2)}`, tube = (a, z, w, skew = 0) => { const o = [], e = []; for (let i = a; i <= z; i += 2) { o.push(side(Math.min(q.length - 1, i + skew), w)); e.unshift(side(Math.max(0, i - skew), -w)); } return o.map((v, i) => v + (i === 0 || i === o.length - 1 ? '!' : '')).concat(e.map((v, i) => v + (i === 0 || i === e.length - 1 ? '!' : ''))).join(' '); };
    const st = k.cut(tube(0, q.length - 1, 4.3), L, [1.4, 2.6]); k.in(st, () => { for (let a = 1; a < q.length - 8; a += 14) k.flat(M ? K : H, tube(a, a + 6, 5, 3)); }); k.at(37, -24, -0.14, () => k.cut(ell(0, 0, 2, 4.2), K, [0.6, 1]));
  });

  // the last page is on its way out, and behind it there is only cardboard
  add('padBack', (k, g) => {
    const { L, H, Y, T, K, M } = k; g.rotate(0.08);
    const b = k.cut('-25,-28! 25,-29! 26,33! -25,34!', M ? L : Y, [1.4, 3.4]);
    k.in(b, () => { for (const [x, y, a] of [[20, 22, 1.2], [13, 2, 0.7], [8, 28, 0.2], [20, -6, 2]]) k.at(x, y, a, () => k.line(K, '-2,0,.6 0,0,1.4 2,.3,.6')); }); k.tone(b, 20);
    k.cut('-10,-24! 25,-24! 25,-15! 21,-11.6! 17,-15.6! 12,-10.6! 7,-14.6! 2,-9.4! -4,-13!', L, [0.7, 1.8]);
    k.at(-20, -19, 0.52, () => { const q = k.cut('-3,-4! 4,-1! 9,-5! 15,-1! 21,-5! 27,-1! 34,-4! 35,38! -3,39!', L, [1.4, 3.4]); k.in(q, () => k.flat(K, '31.6,-10! 50,-10! 50,60! -10,60! -10,36! 31.4,35!')); k.line(M ? K : H, '-2,6,1.2 15,5.4,2 32,6,1.2', '-2,29,1.2 15,28.4,2 32,29,1.2'); k.cross(K, 14.6, 17.4, 7.6, 6.6); });
    const t = k.cut('-27,-36! 26,-37! 26.4,-23! -26.6,-22!', M ? K : T, [1.1, 2.6]); k.in(t, () => k.flat(K, '-30,-25.4! 30,-26.4! 30,-16! -30,-16!')); k.line(L, '-18,-31,1.8 -9,-31.2,2', '8,-31.6,2 17,-31.8,1.8');
  });

  // three licks, then somebody bit. The tooth is still in there
  add('sugarRush', (k, g) => {
    const { L, H, Y, T, K, M } = k; g.rotate(0.16);
    k.line(K, '0,8,9.4 0,38,9.4'); k.line(L, '0,8,5.8 0,37,5.8'); k.line(K, '2,12,1 2.4,36.6,2.2');
    const d = k.cut(ell(0, -10, 24, 24, 0, 12), L, [1.3, 3]);
    k.in(d, () => { const q = []; for (let i = 0; i <= 46; i++) { const u = i / 46, a = u * TAU * 2.35 + 2.2, r = 1.5 + 24 * u; q.push(`${(Math.cos(a) * r).toFixed(1)},${(-10 + Math.sin(a) * r).toFixed(1)},${(3.2 + 2.8 * u).toFixed(1)}`); } k.line(M ? K : H, q.join(' ')); });
    k.hole('8,-44! 44,-44! 44,-8! 24.6,-7.4 21.6,-12.4! 16,-11.6 14.4,-17.6! 9.4,-18.6 10.4,-24.6! 5.4,-27 7.4,-33.6!');
    k.at(18.6, -21, 0.72, () => { const t = k.cut('-7,2.4 -5.8,6.6 -2.8,7.4 0,5.8 2.8,7.4 5.8,6.6 7,2.4 5.8,-2.4 5.2,-7.6 3,-9 1.6,-5.6 0,-2.8! -1.6,-5.6 -3,-9 -5.2,-7.6 -5.8,-2.4', L, [1.1, 2.4]); k.in(t, () => k.flat(K, '4.4,-12! 10,-12! 10,12! 3,12! 5,4')); });
  });

  // what do you see? A bat with a hat on. Everybody sees a bat with a hat on
  add('inkblot', (k, g) => {
    const { L, H, Y, T, K, M } = k; g.rotate(-0.05);
    const both = (s) => [1, -1].map((d) => s.split(' ').map((v) => { const c = v.endsWith('!'), [x, y] = v.replace('!', '').split(',').map(Number); return `${x * d},${y}${c ? '!' : ''}`; }).join(' '));
    const [r, l] = both('0,-26! 34,-31! 34,33! 0,29!'); k.cut(l, L, [1.2, 2.4]); const f = k.cut(r, L, [1.2, 2.8]); k.in(f, () => k.flat(K, '30.6,-40! 40,-40! 40,44! -2,44! -2,26! 30.6,29!'));
    k.flat(K, ...both('-.6,-8! 5,-8 10,-10! 10,-3 8,2 12,-1 17,-7 24,-10 29,-5 28,2 24,4! 25.4,10 21,13.4 17,10! 15.6,17 10,18 8.4,13! 6,21 2,25 -.6,25!'));
    k.flat(K, ...both(ell(25.6, 18, 2.6, 2.2)), ...both(ell(17, 22, 1.7)), ...both(ell(25, -19, 2, 1.7)));
    k.flat(M ? K : H, ...both('-.6,-24! 8,-23.6! 7,-12! 13,-12.6! 13,-8.6! -.6,-8!')); k.line(M ? L : K, '-7,-14,2.4 7,-14,2.4');
    k.flat(L, ...both(ell(4, -2.6, 2, 2.4)), ...both('1.4,4.6! 4.4,4! 2.8,8!')); k.line(K, '0,-28,.6 .2,0,1 0,30,1.2');
  });

  // three X's round a corner, and it comes back
  add('boomerang', (k, g) => {
    const { L, H, Y, T, K, M } = k; g.rotate(0.14);
    const b = k.cut('31,-23 36,-17 32,-9.6 6,-8.6 -4,-5.6 -7.4,4 -8,30 -14,36 -21,33 -24.4,6 -25,-12 -20,-22 -8,-25', M ? L : Y, [1.3, 3.2]);
    k.in(b, () => { k.flat(M ? K : H, '5,-40! 12.6,-40! 12.4,0! 4.6,0!', '-40,6! 0,6! 0,13.6! -40,13!'); k.flat(K, '40,-14! 7,-12.6 -7,-9.4 -11,4 -12,40! 0,40! 0,0! 40,0!'); }); k.tone(b, 14);
    k.cross(K, 22.6, -18, 4.2, 3.6); k.cross(K, -15, -15.4, 4.8, 3.9); k.cross(K, -17, 23, 4.2, 3.6);
  });

  // it has heard about birthdays
  add('pinata', (k, g) => {
    const { L, H, Y, T, K, M } = k, C = [Y, H, L, M ? L : T];
    k.line(K, '7,-6,6 9,-39,6'); k.line(L, '7,-6,2.8 9,-39,2.8');
    const s = form('-33,-6 -34,-12 -27,-18 -22,-21! -24,-36! -16,-26! -12,-36! -8.4,-22! -4,-14 1,-8.4 12,-7 24,-8! 29,-3! 35,2! 35,15! 30,13! 28.6,6! 29,31! 18.6,31! 17.4,16! 1,16! 0,31! -10.6,31! -11.6,10 -14.4,0 -21,0 -29,-1', { w: [1.4, 3], rough: 0.6, step: 2 }); s.black(g, K);
    s.within(g, () => { for (let i = 8; i >= 0; i--) { const y = -37 + i * 8, q = [`-40,${y}!`, `40,${y}!`]; for (let x = 40, j = 0; x >= -40; x -= 4, j++) q.push(`${x},${y + (j % 2 ? 7.6 : 11.4)}!`); k.cut(q.join(' '), C[(i + 1) % 4], [0.3, 1.1]); } });
    // it has been hit once already, and something is on its way out
    k.flat(K, '0,20! -1.6,12! 3,10! -.6,5! 5,3.4! 3,-3! 8.4,-.4! 11,-5! 13,.6! 18,-2! 16.6,4! 21,6! 16.6,10! 20,14! 18.6,20!');
    k.at(9.6, 18, 1.4, () => { k.cut('-4,0! -11.4,-5! -9.6,0! -11.4,5!', L, [0.7, 1.5]); k.cut('4,0! 11.4,-5.6! 9.6,0! 11.4,5.6!', L, [0.7, 1.5]); const c = k.cut(ell(0, 0, 6.8, 6.2), M ? L : Y, [0.9, 1.9]); k.in(c, () => k.line(M ? K : H, '-1.6,-7,3.4 .6,0,3.8 -1.6,7,3.4')); });
    k.cut(ell(-20.6, -11, 5.6, 5.8), L, [0.8, 1.6]); k.flat(K, ell(-19, -9.6, 2.5)); k.line(K, '-27,-16,1.4 -21,-20.4,3.2 -14.6,-19.6,1.4'); k.flat(K, ell(-31, -9.4, 1.2, 1));
  });

  // somebody's lunch box. To be opened when you have won
  add('timeCapsule', (k, g) => {
    const { L, H, Y, T, K, M } = k;
    k.at(1, 2, -0.15, () => {
      k.line(K, '-11,-18,7.4 -10,-27,7.4 10,-27.6,7.4 11,-18,7.4'); k.line(L, '-11,-18,3.8 -10,-26.8,4 10,-27.4,4 11,-18,3.8');
      const b = k.cut('-28,-14 -25,-20! 25,-21! 28,-15 27.6,30! -27,30!', k.S, [1.3, 3]); k.in(b, () => { k.flat(K, '22.6,-30! 40,-30! 40,40! 21.6,40!'); k.line(K, '-30,-6,2.2 0,-7,3 30,-7.4,2.2'); });
      k.at(12, -7, 0.08, () => { k.cut('-9,0! 12,0! 13.4,20! 6,18! -8,22!', L, [1, 2.4]); k.cross(M ? K : H, 2, 9.4, 5.4, 4.6); });
      k.line(K, '-17.4,1,7 -17.4,-8,6.6 -11.4,-12.4,6.6 -5.4,-8,6.6 -5.4,1,7'); k.line(L, '-17.4,1,3.2 -17.4,-8,3.4 -11.4,-12,3.4 -5.4,-8,3.4 -5.4,1,3.2'); k.cut('-21.6,-1! -1.4,-1.6! -2,13.6! -21,14!', M ? L : Y, [1, 2.4]); k.flat(K, ell(-11.4, 4.4, 2.5), '-12.6,4.6! -10.2,4.6! -9.4,10.6! -13.4,10.6!');
    });
    k.cut('-41,27! -39,17! -35.6,22! -33,11! -29.4,20! -26,13! -23,21! -18,16.4! -14,22! -9,19! -5,24! 1,18.6! 5,23.6! 10,17.6! 14,22.6! 19,18! 22.6,21.6! 27,12! 29.6,20! 34,10.6! 36,21.4! 40.6,16! 41,27! 38,35 20,38 -20,38 -38,35', T, [1.1, 2.6]);
  });

  // keep your thumb on the edge, and he runs
  add('flipBook', (k, g) => {
    const { L, H, Y, T, K, M } = k; g.rotate(-0.1);
    for (let i = 5; i >= 1; i--) k.at(-28, 22, i * 0.115, () => k.cut('0,-46! 46,-44! 49,1! 1,3!', i === 5 ? (M ? K : H) : i % 2 ? L : Y, [0.9, 2]));
    const p = k.cut('-29,-25! 18,-26! 20.6,23! -28,25!', L, [1.2, 2.8]); k.cut('-31,-26! -21,-26! -20,26! -30,26!', M ? K : H, [0.9, 2.2]); k.line(M ? L : K, '-25.8,-16,2.2 -25.6,-8,2.2', '-25.4,8,2.2 -25.2,16,2.2');
    k.flat(K, ell(4.4, -15, 5.8)); k.line(K, '3,-10,4.4 -2,4,5', '3,-7,3.2 11,-2,3.8 15.6,-8,2.8', '2,-7,3.2 -8,-5,3.8 -12.4,2,2.8', '-2,3,4.4 7.6,8,4.6 5.4,17,4 11,18.4,2.8', '-2,3,4.4 -6,12.4,4.4 -14.6,13,3.8 -16,17.4,2.8');
  });

  // the scissors slipped in the middle. It is better like this
  add('snowflake', (k, g) => {
    const { L, H, Y, T, K, M } = k, q = [], P0 = [[0, 37], [6.4, 29.6], [12.6, 31], [15, 21.6], [22.6, 24.4], [30, 13]], D = TAU / 360, tip = (a, r) => `${(Math.sin(a) * r).toFixed(1)},${(-Math.cos(a) * r).toFixed(1)}!`;
    for (let i = 0; i < 6; i++) { const a0 = i * TAU / 6; for (let j = P0.length - 2; j > 0; j--) q.push(tip(a0 - P0[j][0] * D, P0[j][1])); P0.forEach(([a, r]) => q.push(tip(a0 + a * D, r))); }
    g.rotate(0.1); const f = k.cut(q.join(' '), L, [1.1, 2.6]);
    for (let i = 0; i < 6; i++) k.at(0, 0, i * TAU / 6, () => k.hole('0,-29.4! 3.4,-23! 0,-16.6! -3.4,-23!'));
    k.in(f, () => k.line(K, '0,-40,1.2 0,-28,.8', '0,17,.8 0,40,1.2')); k.at(0, 0, 0, () => k.hole('-4,-9! 0,-4.6! 4,-9! 8.6,-5! 4.4,0! 8.6,5! 4,9! 0,4.6! -4,9! -8.6,5! -4.4,0! -8.6,-5!'));
  });

  // red rubber, mended with tape. Four people, one square each
  add('fourSquare', (k, g) => {
    const { L, H, Y, T, K, M } = k;
    k.rim('0,-1! 39,18! 0,37! -39,18!', K, [2.8, 3.2]); if (!M) k.flat(T, '-32,18! -17,10.6! -2,18! -17,25.4!', '32,18! 17,10.6! 2,18! 17,25.4!'); k.line(L, '-19.4,8.4,3.2 0,18,3.6 19.4,27.6,3.2', '19.4,8.4,3.2 0,18,3.6 -19.4,27.6,3.2');
    k.flat(K, ell(1, 13, 15, 5));
    const b = k.cut(ell(0, -11, 24.4, 22.6, 0, 12), k.S, [1.3, 3]); k.in(b, () => { k.flat(K, '-13,8.4 0,8.8 12,3 18.8,-7 20.4,-17! 22,-10 20.6,-2 13,7 0,11.4 -8,11'); }); k.line(L, '-17,-14,1 -15,-23,4.2 -6.6,-28.4,1');
    k.cross(M ? K : L, -1, -11, 7.4, 6.2);
  });

  // it has four neighbours
  add('goStone', (k, g) => {
    const { L, H, Y, T, K, M } = k; g.rotate(0.1);
    const t = k.cut('-31,-31! 30,-32! 31,30! -30,31!', M ? L : Y, [1.4, 3.4]); k.in(t, () => { k.flat(K, '27.6,-40! 40,-40! 40,40! -40,40! -40,27.6! 27.4,27!'); for (const v of [-19, 0, 19]) k.line(K, `-40,${v - 1},1.7 40,${v - 2},1.7`, `${v - 1},-40,1.7 ${v - 1},40,1.7`); }); k.tone(t, 26);
    for (const [x, y] of [[-1, -21], [19.4, -1.4], [-1, 18.6], [-21.4, -1.4]]) { const c = k.cut(ell(x, y, 8.6, 8.6), L, [0.9, 1.9]); k.in(c, () => k.flat(K, `${x + 6},${y - 9}! ${x + 14},${y - 9}! ${x + 14},${y + 14}! ${x - 9},${y + 14}! ${x - 6},${y + 7.4} ${x + 3},${y + 6.4} ${x + 7},${y}`)); }
    k.flat(K, ell(-1, -1.4, 10.6)); k.line(L, '-8.4,-3,1 -6.4,-7.4,3.6 -1.6,-9,1'); k.flat(L, ell(3.4, 3.4, 1.4));
  });

  BT.IconArt = Object.assign(BT.IconArt || {}, art);
})(window.BT = window.BT || {});

/* BLEEDTHROUGH: icon art, part one. Common and uncommon trinkets and the interface glyphs.
   How to add a picture is explained at the top of icons.js.
   The hand: one bold silhouette, flat cut planes lit from the upper left, one solid ink shadow on
   the lower right, two or three lines drawn back in, nothing quite straight, a joke if there is room. */
(function (BT) {
  'use strict';
  const { form, blot, brush, hatch, TAU } = BT.Ink;
  const FINE = { step: 1.5, rough: 0.4 };

  /* a cut plane with its own ink contour, so stacked planes stay apart. returns the form for .within */
  const cut = (g, P, s, fill, o) => { const f = form(s, Object.assign({ w: [0.9, 2.3], shade: 0.75 }, FINE, o)); f.draw(g, fill, P.ink); f.within = (g, fn) => inside(g, P, f, fn); return f; };
  /* paint clipped to a plane, then go round its edge once more so no hairline of color survives the clip */
  function inside(g, P, f, fn) { const m = f.mid.p[BT.Ink.boil % 3]; g.save(); g.clip(m); fn(g); g.restore(); g.strokeStyle = P.ink; g.lineWidth = 0.75; g.stroke(m); }
  /* a plane with no contour, a line, and a lit sliver */
  const lay = (g, s, c, o) => blot(s, Object.assign({}, FINE, o)).fill(g, c);
  const line = (g, s, c, o) => brush(s, Object.assign({ step: 1.5, rough: 0.28 }, o)).fill(g, c);
  /* point strings */
  const n2 = (v) => v.toFixed(2);
  const oval = (x, y, rx, ry = rx, a = 0, n = 8) => { let s = ''; for (let i = 0; i < n; i++) { const t = i / n * TAU, u = Math.cos(t) * rx, v = Math.sin(t) * ry; s += n2(x + u * Math.cos(a) - v * Math.sin(a)) + ',' + n2(y + u * Math.sin(a) + v * Math.cos(a)) + ' '; } return s; };
  const burst = (x, y, n, r1, r2, a = 0, wob = 0) => { let s = ''; for (let i = 0; i < n * 2; i++) { const t = a - TAU / 4 + i / n * Math.PI, r = (i % 2 ? r2 : r1) * (1 + wob * Math.sin(i * 2.4)); s += n2(x + Math.cos(t) * r) + ',' + n2(y + Math.sin(t) * r) + '! '; } return s; };
  const turn = (g, x, y, a, fn) => { g.save(); g.translate(x, y); g.rotate(a); fn(g); g.restore(); };

  /* a cut-paper star: the shaded half of each arm is inset, so it still has five fat points on a black desk */
  function star(g, P, x, y, r, fill, a = 0, o = {}) {
    const inner = r * (o.inner || 0.46), at = (t, k) => [x + Math.cos(t) * k, y + Math.sin(t) * k];
    const f = cut(g, P, burst(x, y, 5, r, inner, a), fill, Object.assign({ w: [1, 2.6] }, o));
    f.within(g, (g) => { for (let i = 0; i < 5; i++) {
      const t = a - TAU / 4 + i * TAU / 5, side = Math.cos(t + TAU / 4) * 0.6 + Math.sin(t + TAU / 4) * 0.8 > 0 ? 1 : -1;
      const p = [at(t, r * 0.86), at(t + side * TAU / 10 * 0.74, inner * 0.98), at(t + side * 0.08, r * (o.core || 0.3))]; lay(g, p.map((q) => q.map(n2).join(',') + '!').join(' '), P.ink);
    } });
    return f;
  }

  const A = {};

  /* ================================ common ================================ */

  A.sharpener = (g, P) => {
    // the wall-mounted kind that bites. pencil goes in, screaming comes out
    turn(g, 3, 3, 0.1, (g) => {
      cut(g, P, '-15,19! 16,19! 23,35! -21,35!', P.mono ? P.light : P.deep, { w: [1, 2.8] }).within(g, (g) => { lay(g, '-12,18! 14,18! 14,23 -12,23!', P.ink); lay(g, '14,18! 30,18! 30,38! 20,38!', P.ink); });
      // the crank
      line(g, '18,2,7 29,-3,7 29,-20,7', P.ink); line(g, '18,2,4.2 28.6,-3,4.4 29,-20,4.4', P.light);
      cut(g, P, '23.6,-33 28.6,-37 34,-33 34.6,-19 29,-15.6 23,-19', P.accent, { w: [1, 2.4] });
      const b = cut(g, P, '-15,-17 2,-23 18,-15 23,2 17,18 0,24 -16,18 -21,2', P.tone, { w: [1, 3] });
      b.within(g, (g) => lay(g, '20,-20 16,8 4,18 -16,18 -14,30! 30,30! 30,-20!', P.ink));
      line(g, '-4,-18.6,.8 5,-17.4,3 14,-9.6,1', P.mono ? P.ink : P.light);
      // the teeth
      cut(g, P, oval(-6, 2, 13, 14), P.ink, { w: [1.4, 2] });
      lay(g, '-20,-5! -14,-2.4! -13,-10! -8.4,-3! -6,-12! -2.6,-3! 1.4,-10! 2.4,-2! 7.4,-4! 4,-13 -8,-15.4 -17,-11', P.light); lay(g, '-19,8! -13,6.6! -12,14! -7.6,7! -5,15.6! -1.6,6.6! 2,13.6! 3.4,5.4! 7,6.6! 3,17 -8,19 -16,15', P.light);
    });
    turn(g, -1, 6, 0.3, (g) => {
      const p = cut(g, P, '-27,-7.4! -2,-7.4! 2,0! -2,7.4! -27,7.4!', P.accent, { w: [1, 2.6] }); p.within(g, (g) => { lay(g, '-40,2.6! 6,2.6! 6,10! -40,10!', P.ink); line(g, '-28,-2.8,1.2 -2,-2.8,1.8', P.ink); });
      cut(g, P, '-33,-8! -27,-8! -27,8! -33,8!', P.light, { w: [1, 2] }); line(g, '-30,-7,1 -30,7,1.6', P.ink);
      cut(g, P, '-33,-7.6! -40,-6.6 -42,0 -40,6.6 -33,7.6!', P.mono ? P.light : P.hot, { w: [1, 2.4] });
    });
    for (const s of ['8,-27,2.8 11,-35,1', '-2,-28,3 -3,-38,1', '-12,-25,2.8 -17,-33,1']) line(g, s, P.light);
  };

  A.gluestick = (g, P) => {
    g.rotate(0.3);
    // somebody has bitten this
    const s = cut(g, P, '-12,-12! -12,-31! -6,-37 -2,-36! -3,-30 2,-31! 2,-25 8,-26! 8,-20 13,-19! 13,-10!', P.light, { w: [1, 2.6] });
    s.within(g, (g) => { lay(g, '7,-26 9,-10 16,-6! 16,-26!', P.ink); line(g, '-8,-31,.6 -8.6,-16,1.4', P.ink); });
    cut(g, P, '-15,-14! 15,-14! 15,-6! -15,-6!', P.mono ? P.light : P.deep); line(g, '-13,-9.4,.8 0,-9,1.6 13,-9.4,1.4', P.ink);
    const b = cut(g, P, '-15,-6! 15,-6! 15.6,23! -15.6,23!', P.tone, { w: [1, 2.8] });
    b.within(g, (g) => { lay(g, '-20,3! 20,-1! 20,14! -20,18!', P.accent); lay(g, '8,-10! 20,-10! 20,28! 6,28! 9,8', P.ink); if (P.mono) { line(g, '-16,2,1.4 10,-.6,2', P.ink); line(g, '-16,17.4,1.4 9,15,2', P.ink); } line(g, '-10,11,3.4 -5,6,4 -1,12,3.4 5,6.6,3', P.ink); });
    const c = cut(g, P, '-18,23! 18,23! 17,35! -17,35!', P.mono ? P.light : P.deep);
    c.within(g, (g) => { for (const x of [-13, -7, -1, 5]) line(g, `${x},24,1.8 ${x},35,1.8`, P.ink); lay(g, '9,20! 20,20! 20,38! 8,38!', P.ink); });
    line(g, '-13,-27,1 -20,-25,4 -22,-14,4.6 -20.4,-7,6.4 -21,-3,3', P.light);
  };

  A.sash = (g, P) => {
    // worn at a jaunty angle by somebody with no head and total confidence
    const t = cut(g, P, '-9,-34! -25,-29 -33,-18 -31,2! -23,1! -22,34! 21,34! 23,1! 31,1! 32,-18 25,-29 9,-34! 5,-28 -5,-28!', P.mono ? P.ink : P.deep, { w: [1, 3] });
    if (P.mono) for (const q of ['-10,-34,1 -25,-29,2.4 -32,-17,2.8 -30,1,1.6', '-22,2,1 -21,33,2.4', '10,-34,1 25,-29,2.4 32,-17,2.8 30,1,1.6', '22,2,1 21,33,2.4', '-20,32,1.6 0,33,2.4 20,32,1.6']) line(g, q, P.light);
    t.within(g, (g) => { if (!P.mono) { lay(g, '16,-22! 15,0 13,29! -24,30! -24,38! 40,38! 40,20! 21.4,20! 20,-6!', P.ink); line(g, '-22.4,4,2.6 -21.6,-14,1', P.ink); } });
    t.within(g, (g) => {
      const f = cut(g, P, '-28,-36! -10,-42! 26,20! 26,40! 12,34!', P.mono ? P.light : P.hot, { w: [1.6, 2.6] });
      f.within(g, (g) => { line(g, '-23,-36,1.8 -4,-3,2.4 18,36,2.2', P.mono ? P.ink : P.light); line(g, '-13,-38,2 6,-6,3 27,29,3', P.ink); });
    });
    cut(g, P, '11,28! 23,22! 34,37! 27,36! 24,42! 18,38!', P.mono ? P.light : P.hot);
    star(g, P, -1, -2, 16, P.accent, 0.14, { inner: 0.54, core: 0.5 }); lay(g, oval(-1, -2, 3.2), P.ink);
  };

  A.straightedge = (g, P) => {
    // rows and columns, and no feelings about either
    g.rotate(-0.09);
    const c = P.mono ? P.light : P.hot;
    line(g, '-9,-28,3 -8.4,-4,5 -8.6,9,4.6 6,9.4,5 28,9,3', c); lay(g, '-17,-23! -9,-38! -1,-23!', c); lay(g, '23,1! 38,9! 23,17!', c);
    const b = cut(g, P, '-35,-36! -17,-36! -16.4,17! 36,17! 36,35! -35,35!', P.light, { w: [1, 3] });
    b.within(g, (g) => { lay(g, '-38,30.4! 20,31 40,30! 40,40! -38,40!', P.ink); });
    for (let i = 0; i < 6; i++) { const y = -29 + i * 9; line(g, `-17,${y},1.8 ${i % 2 ? -23 : -27},${y},1.4`, P.ink); }
    for (let i = 0; i < 6; i++) { const x = -10 + i * 8.4; line(g, `${x},18,1.8 ${x},${i % 2 ? 23 : 27},1.4`, P.ink); }
    cut(g, P, oval(-26, 25.4, 4.4), P.mono ? P.ink : P.accent, { w: [0.8, 1.2] });
  };

  A.cornerTabs = (g, P) => {
    g.rotate(-0.1);
    const page = P.mono ? P.ink : P.light;
    if (P.mono) lay(g, '-25,-25! 25,-25! 25,25! -25,25!', P.light);
    cut(g, P, P.mono ? '-22.5,-22.5! 22.5,-22.5! 22.5,22.5! -22.5,22.5!' : '-24,-24! 24,-24! 24,24! -24,24!', page).within(g, (g) => {
      if (!P.mono) line(g, '20,-20,1 21.6,10,2.4 14,21,3 -18,21.6,1', P.ink);
      line(g, '-9,-9,3 0,-1,5 10,9,2.6', P.mono ? P.light : P.ink); line(g, '9,-10,3 1,0,5 -9,9,2.6', P.mono ? P.light : P.ink);
    });
    const tab = (x, y, a, c) => turn(g, x, y, a, (g) => { cut(g, P, '-6,-6! 17,-6! -6,17!', c); line(g, '-2,9,.6 -2,-1.6,1.6 9,-2,.6', P.ink); });
    tab(-24, -24, 0, P.hot); tab(24, -24, TAU / 4, P.accent); tab(-24, 24, -TAU / 4, P.accent);
    turn(g, 27, 27, TAU / 2 + 0.28, (g) => { cut(g, P, '-7,-7! 17,-6! -6,17!', P.hot); line(g, '-2,9,.6 -2,-1.6,1.6 9,-2,.6', P.ink); });
  };

  A.bullseye = (g, P) => {
    cut(g, P, oval(-3, 3, 28, 27.5, 0, 10), P.light);
    lay(g, oval(-3, 3, 23.4, 23, 0, 10), P.mono ? P.ink : P.hot);
    lay(g, oval(-3.4, 2.6, 16.4), P.light);
    const c = cut(g, P, oval(-3.6, 2.6, 9.4), P.mono ? P.ink : P.hot, { w: [0, 0] });
    c.within(g, (g) => lay(g, '4,-8 4,8 -8,12 8,16! 12,-8!', P.ink));
    // a pencil with ambitions
    turn(g, -2, 2, -0.74, (g) => {
      cut(g, P, '0,0! 9,-3.8! 30,-3.8! 30,3.8! 9,3.8!', P.accent); lay(g, '9,.6! 30,.6! 30,3.8! 9,3.8!', P.ink);
      lay(g, '0,0! 10,-3.6! 8,0 10,3.6!', P.light); lay(g, '0,0! 4,-1.6! 4,1.6!', P.ink);
      cut(g, P, '28,-3! 34,-12! 44,-12! 38,-1! 38,1! 44,12! 34,12! 28,3!', P.light); line(g, '30,0,1 40,0,1.6', P.ink);
    });
    // the sticker is coming up
    cut(g, P, '-18,28! -8,22 0,21 9,28! 2,31 -8,32!', P.light); lay(g, '-15,28 -6,23.4 2,23 7,28 -4,26.6', P.mono ? P.ink : P.accent);
  };

  A.paperclip = (g, P) => {
    // it looks like you are trying to win a game
    g.rotate(0.3);
    const wire = [[8, -10], [8, 15], [0, 24], [-8, 15], [-8, -18], [3, -32], [16, -18], [16, 19], [0, 37], [-17, 20], [-17, -10]];
    const path = (w) => wire.map(([x, y]) => `${x},${y},${w}`).join(' ');
    line(g, path(8.4), P.ink); line(g, path(5.2), P.mono ? P.light : P.hot);
    line(g, '-18.4,-8,.4 -18.6,14,1.2 -14,28,.5', P.mono ? P.light : P.light); line(g, '-9,-17,.5 -5,-28,1.4 3,-33.4,.5', P.light);
    for (const [x, y, r] of [[-13, -11, 9], [6, -14, 8]]) { cut(g, P, oval(x, y, r, r * 1.1), P.light, { w: [1, 1.8] }); lay(g, oval(x + 2.6, y + 2, r * 0.44, r * 0.54), P.ink); }
    line(g, '-27,-19,2 -18,-26,5.4 -9,-23,2', P.light); line(g, '1,-27,1.4 8,-33,5.4 17,-29,2', P.light);
  };

  A.stickerStar = (g, P) => {
    g.rotate(-0.12);
    const s = star(g, P, 0, 3, 36, P.accent, 0, { inner: 0.5, core: 0.52 });
    s.within(g, (g) => line(g, '-2,-26,.4 -10,-9,2.6 -27,-7,.6', P.mono ? P.ink : P.light));
    // great job! you survived!
    lay(g, oval(-6.4, -2, 2.8, 4.4), P.ink); lay(g, oval(5.4, -2.6, 2.8, 4.4), P.ink);
    lay(g, '-12,5.4! -1,8.4 11,4! 8,13 -1,17 -9,13', P.ink); lay(g, '-9.4,7.6 -1,10 8.6,6.8! 7,10 -1,12 -7.4,10.4', P.light);
    // one point has given up
    cut(g, P, '-25,38! -20,20 -14,17! -7,25! -9,32 -16,33', P.light, { w: [1, 2.4] }); line(g, '-20,32,.6 -14,24,1.6', P.ink);
  };

  A.apple = (g, P) => {
    const a = cut(g, P, '-1,-14 -14,-20 -28,-10 -29,8 -19,27 -7,32 1,29 10,32 22,25 29,8 27,-10 14,-19', P.tone, { w: [1, 2.8] });
    a.within(g, (g) => { lay(g, '20,-22 21,-2 14,18 0,24 -14,26 -10,38! 36,38! 36,-22!', P.ink); line(g, '27,-2,.4 25,10,2.2 18,22,.4', P.tone); lay(g, '-22,-8 -14,-14 -12,-10 -19,-2 -20,9 -24,4', P.mono ? P.ink : P.light); lay(g, '-9,-14 0,-10 10,-14 0,-6.6', P.ink); });
    line(g, '0,-10,2 1,-20,3.6 6,-31,5.4', P.mono ? P.light : P.accent);
    const l = cut(g, P, '3,-20! 10,-33 27,-36! 24,-23 13,-18', P.mono ? P.light : P.deep); l.within(g, (g) => line(g, '3,-20,.8 13,-26,1.8 26,-35,.6', P.ink));
    // the worm has read the syllabus
    lay(g, oval(5, 9, 7.6, 6), P.ink);
    line(g, '4,10,8 0,2,8 -5,-4,8.6 -9,1,8', P.ink); line(g, '4,10,5.4 0,2,5.4 -5,-3.6,6 -9,1,5.6', P.accent);
    for (const x of [-9.6, -3.4]) { cut(g, P, oval(x, -1, 3.4), P.light, { w: [1, 1.2] }); lay(g, oval(x - 0.8, -0.4, 1.2), P.ink); }
  };

  A.looseChange = (g, P) => {
    const coin = (x, y, r, c) => { const f = cut(g, P, oval(x, y, r, r * 0.98, 0, 10), c, { w: [1, 2.6] }); f.within(g, (g) => lay(g, `${x + r},${y - r}! ${x + r * 0.78},${y + r * 0.1} ${x + r * 0.1},${y + r * 0.8} ${x - r},${y + r}! ${x + r * 1.2},${y + r * 1.2}!`, P.ink)); return f; };
    coin(14, -18, 16.4, P.tone); line(g, '7,-23,2.4 13.6,-29,4 13.8,-9,4.6', P.ink); line(g, '7.6,-9,1.6 19,-9.4,2.6', P.ink);
    coin(-18, -15, 14.5, P.light); line(g, '-24.6,-20,3 -18,-24,4 -14,-17,4 -25,-7,4 -12,-7,3.4', P.ink);
    // the big one has the principal on it, and the principal has a mohawk
    const f = cut(g, P, oval(-2, 11, 23, 22.6, 0, 12), P.accent, { w: [1, 3] });
    f.within(g, (g) => { lay(g, '26,-14 21,14 6,31 -18,31! 30,42! 30,-14!', P.ink); });
    lay(g, oval(-2.4, 10.6, 17.6, 17.2, 0, 10), P.ink);
    lay(g, '-8,26.6! -6,21 -11,20 -12,16 -15.4,14! -11,8 -11,3! -18,1! -10,-2! -12,-9! -4,-3! -1,-10! 2,-2! 9,-5! 8,3 11,10 6,17 7,26! 0,27.6 -8,26.6!', P.accent);
    line(g, '-9,6,2.4 -5,6.6,2.8', P.ink); line(g, '-14,15.6,1 -8,16,1.8', P.ink); line(g, '3,4,1.4 5,8,1.8 2,11,1', P.ink);
    // and a button
    cut(g, P, oval(24, 26, 9), P.mono ? P.light : P.deep, { w: [1, 2.4] }); for (const [x, y] of [[21.6, 23.6], [26.6, 24], [21.4, 28.4], [26.2, 28.8]]) lay(g, oval(x, y, 1.5, 1.5, 0, 6), P.mono ? P.ink : P.light);
  };

  A.gum = (g, P) => {
    // half a face and most of a bubble
    const f = cut(g, P, '-34,-31! -19,-31 -17,-20 -8,-11! -15,-6! -9,0! -9,8! -14,12 -11,19 -17,28 -34,31!', P.light);
    f.within(g, (g) => { lay(g, '-40,14 -26,16 -14,30 -40,40!', P.ink); lay(g, '-40,-36! -21,-36! -24,-26 -31,-19 -32,-4 -40,0!', P.ink); });
    line(g, '-29,-14,1 -23,-17,3 -17.6,-14,1.2', P.ink); lay(g, oval(-21, -10.6, 2, 2.6), P.ink);
    line(g, '-12,-8,1.2 -14.6,-10,1.6', P.ink);
    const b = cut(g, P, oval(11, 5, 23.5, 23, 0, 12), P.tone, { w: [1, 2.8] });
    b.within(g, (g) => { lay(g, '29,-16 26,8 12,21 -8,22 -4,36! 40,36! 40,-16!', P.ink); lay(g, '-4,-4 0,-12 9,-14 5,-8 1,-1 -3,4', P.mono ? P.ink : P.light); lay(g, oval(-1.4, 8, 2, 2.4), P.mono ? P.ink : P.light); line(g, '32,4,.4 29,14,2.2 20,23,.4', P.tone); });
    cut(g, P, '-16,-2 -9,-5! -5,0 -10,3! -5,6 -9,11! -16,8!', P.tone); line(g, '-16,3,1 -8,3.2,2', P.ink);
  };

  A.candyWrapper = (g, P) => {
    // licked clean and put back in the bowl
    g.rotate(-0.2);
    const s = P.mono ? P.ink : P.hot;
    const l = cut(g, P, '-14,-3! -31,-23! -31,-11! -40,-8! -34,0! -40,10! -30,10! -28,22! -14,5!', P.light, { w: [1, 2.8] });
    l.within(g, (g) => line(g, '-13,1,1 -26,0,6 -42,1,9', s));
    const r = cut(g, P, '14,-3! 30,-24! 31,-12! 40,-9! 34,0! 40,9! 31,10! 31,21! 14,5!', P.light, { w: [1, 2.8] });
    r.within(g, (g) => line(g, '13,1,1 26,0,6 42,1,9', s));
    const b = cut(g, P, '-21,1 -15,-17 -6,-21! -1,-14! 5,-23! 15,-17 21,0 15,18 4,22 -8,21 -17,15', P.light, { w: [1, 2.8] });
    b.within(g, (g) => { for (const q of ['-24,-12! -10,-6! -8,-13! -16,-24!', '26,-14! 10,-6! 8,-12! 14,-24!', '-26,10! -10,5! -9,12! -18,24!', '4,8! 12,5! 26,16! 10,28!']) lay(g, q, s); });
    cut(g, P, '-14,0 -9,-11! -3,-6! 2,-13! 7,-8! 12,-9 15,1 11,11 1,14 -9,11', P.ink, { w: [0, 0] });
    // still in there: one crumb, and regret
    lay(g, oval(-5, -.6, 1.7, 2.4), P.light); lay(g, oval(5.6, -1.4, 1.7, 2.4), P.light); line(g, '-5,8,1.2 0,4.8,2.6 6,7.4,1.2', P.light);
  };

  A.stopwatch = (g, P) => {
    // property of Coach, cord and all
    line(g, '-3,-31,3 -16,-38,3.6 -29,-30,3.6 -26,-19,3 -33,-10,3 -31,-2,1.4', P.mono ? P.light : P.hot);
    g.rotate(0.14); g.translate(1, 1);
    cut(g, P, '-5,-27! 5,-27! 5,-19! -5,-19!', P.light);
    cut(g, P, '-10,-37! 10,-37! 10,-29! -10,-29!', P.mono ? P.light : P.hot); line(g, '-3,-36,1 -3,-30,1.4', P.ink); line(g, '3.4,-36,1 3.4,-30,1.4', P.ink);
    turn(g, 19, -13, 0.8, (g) => cut(g, P, '-4.4,-9! 4.4,-9! 4,0! -4,0!', P.mono ? P.light : P.hot));
    const b = cut(g, P, oval(0, 7, 27, 26.6, 0, 12), P.mono ? P.tone : P.accent, { w: [1, 3] });
    b.within(g, (g) => lay(g, '26,-14 23,14 6,29 -18,30! 34,44! 34,-14!', P.ink));
    cut(g, P, oval(0, 7, 19.4, 19.2, 0, 12), P.light, { w: [1.4, 1.4] });
    lay(g, '0,7! 0,-10! 10,-7 16.6,3 15.6,12!', P.mono ? P.ink : P.hot);
    // it is not angry, it is disappointed
    line(g, '-14,-2,1.4 -4.6,1.6,3', P.ink); lay(g, oval(-8.4, 5, 2, 2.8), P.ink); line(g, '-10,18,1.2 -3,14.6,2.6 6,17.6,1.2', P.ink);
    if (!P.mono) { line(g, '14,-2,1.4 4.6,1.6,3', P.ink); lay(g, oval(8.8, 5, 2, 2.8), P.ink); } else { line(g, '13,-2,1.2 4.6,1.4,2.6', P.light); lay(g, oval(8.4, 5, 2, 2.8), P.light); }
  };

  A.warmup = (g, P) => {
    g.rotate(-0.08);
    const s = cut(g, P, '-20,-33! 12,-34! 21,-25! 22,20! -20,21!', P.light);
    s.within(g, (g) => lay(g, '15,-30! 26,-30! 26,30! 13,30!', P.ink));
    cut(g, P, '12,-34! 21,-25! 12,-25!', P.accent);
    line(g, '-14,-26,2.4 4,-26.6,3.4', P.ink); for (const y of [-19, -13, -7]) line(g, `-14,${y},1.2 -2,${y - 0.6},2 ${10 - (y & 3)},${y},.8`, P.ink);
    // ungraded, but on fire
    const f = cut(g, P, '-27,36! -31,20 -24,6 -20,14 -17,2 -10,-7! -8,4 -2,9 2,-1 9,-9! 11,3 16,10 22,2! 29,14 29,26 24,36!', P.mono ? P.light : P.hot);
    f.within(g, (g) => { if (P.mono) for (const q of ['-24,30,1 -23,18,2.4 -21,14,.4', '20,32,1 24,22,2.4 23,10,.4']) line(g, q, P.ink); });
    cut(g, P, '-19,36! -20,24 -13,14 -9,20 -3,16 3,8 8,18 14,16 18,26 16,36!', P.mono ? P.ink : P.accent, { w: P.mono ? [1, 1.8] : [0, 0] });
    lay(g, '-9,37! -10,29 -4,25 1,18 7,27 9,37!', P.light);
  };

  A.whoopee = (g, P) => {
    // a flat rubber lung with one job
    g.translate(-1, 2); g.scale(0.94, 0.94);
    const n = cut(g, P, '-6,-10! 5,-22 8,-33! 14,-30! 18,-35! 21,-28! 28,-29! 27,-22! 33,-18! 27,-15! 27,-8! 19,-7 10,6!', P.tone, { w: [1, 2.8] });
    n.within(g, (g) => { line(g, '7,-24,1.4 14,-16,3 22,-9,1.4', P.ink); line(g, '14,-29,.6 13,-22,1.6', P.ink); line(g, '21,-27,.6 18,-19,1.6', P.ink); line(g, '27,-20,.6 22,-14,1.6', P.ink); });
    for (const [x, y, r] of [[27, -36, 4.4], [36, -31, 5.6], [38, -19, 4]]) cut(g, P, oval(x, y, r, r * 0.9, 0, 6), P.light, { w: [0.8, 1.6] });
    const b = cut(g, P, '-14,-17 4,-15 16,-4 19,12 10,28 -7,34 -25,30 -36,17 -35,-1 -27,-13', P.tone, { w: [1, 3] });
    b.within(g, (g) => { lay(g, '22,-4 18,18 3,29 -16,31 -33,22 -32,42! 30,42!', P.ink); });
    // the seam
    line(g, '-29,15,.8 -31,4,2 -25,-8,2.2 -13,-13,2.2 2,-11,2 12,-1,1.4', P.ink);
    line(g, '-26,0,1 -22,-5.6,3.6 -16,-8.4,1.4', P.mono ? P.ink : P.light);
    line(g, '-18,5,1.4 -14.4,.4,4 -11,4,1.8', P.ink); line(g, '-3,2.6,1.4 1,-2,4 5,1.6,1.8', P.ink);
    lay(g, '-18,9.6! -6,12.6 8,7! 6,17 -4,23 -13,19', P.ink); lay(g, '-10,16.4 -4,14 2,15 1.4,26 -4,28.6 -9,25', P.light); line(g, '-4.4,15,1 -4.4,23,1.4', P.ink);
  };

  /* =============================== uncommon =============================== */

  A.fork = (g, P) => {
    // cafeteria issue. one tine has already seen things
    g.rotate(0.42);
    const f = cut(g, P, '-14.5,-35! -9.2,-35! -8,-9! -3.6,-9! -3,-35! 3,-35! 3.6,-9! 8,-9! 9.6,-22 15,-33! 20,-30! 14.8,-20 14.5,-10 10,0 4.4,4 4.8,16 7,30 0,38 -7,30 -4.8,16 -4.4,4 -10,0 -14.5,-10', P.light, { w: [1, 2.6] });
    f.within(g, (g) => { line(g, '3,3,.6 3.4,17,3.4 5.8,33,2.4', P.ink); line(g, '19,-30,.6 13.6,-18,2.4 13,-9,3 6,0,.6', P.ink); });
    line(g, '-12,-31,.4 -11.4,-13,1.3 -9,-4,.4', P.ink); line(g, '-3,25,.4 -3.4,30,1.6 -1,34,.4', P.ink);
  };

  A.eraser = (g, P) => {
    // the O it is halfway through
    line(g, '-1,22,4 -13,31,6 -27,27,6.4 -33,14,6.4 -28,1,6.4 -17,-4,5', P.light);
    line(g, '3,16,1 4,9,2.4 1,2,1', P.light); line(g, '0,28,1 7,23,2 9,17,1', P.light);
    turn(g, 6, -8, -0.62, (g) => {
      const b = cut(g, P, '-27,-8 -20,-15.6! 29,-15.6! 34,9! 27,15! -22,15! -30,7', P.tone, { w: [1, 3] });
      b.within(g, (g) => { lay(g, '-36,8! -14,7 28,7! 27,-18! 40,-18! 40,22! -36,22!', P.ink); lay(g, '-34,-12 -21,-18! -13,-18! -20,-2 -20,8.4! -36,9!', P.light); line(g, '-13,-14,1 -20,-2,2.4 -20,13,1', P.ink); });
      line(g, '-8,-8,3 -4,0,3.4 2,-9,3.4 7,0,3.4 13,-9,3.4 18,-1,2.4', P.ink);
      line(g, '29,-12,1 32,6,2', P.tone);
    });
    for (const [x, y, r] of [[2, 33, 2.8], [11, 35, 1.8], [-7, 38, 1.8], [18, 31, 2.4]]) lay(g, oval(x, y, r * 1.4, r, 0.5, 6), P.tone);
  };

  A.magnet = (g, P) => {
    g.rotate(0.5);
    const m = cut(g, P, '-28,22! -28,-6 -17,-28 0,-34 17,-28 28,-6 28,22! 13,22! 13,-4 7,-15 0,-17 -7,-15 -13,-4 -13,22!', P.tone, { w: [0.9, 2.6] });
    m.within(g, (g) => { line(g, '13,-29,2 25.6,-8,7 27,12,5', P.ink); line(g, '-15,10,1 -15.4,-6,2.6 -7,-17,1', P.ink); line(g, '-23,-2,.4 -18,-19,2.8 -6,-28,.5', P.mono ? P.ink : P.light); });
    for (const x of [-20.5, 20.5]) cut(g, P, `${x - 8.6},10! ${x + 8.6},10! ${x + 8.6},25! ${x - 8.6},25!`, P.light, { w: [0.9, 2.4] });
    lay(g, '24.6,11! 29,11! 29,25! 22.6,25!', P.ink);
    // your X, coming whether it likes it or not
    line(g, '-7,14,3.4 1,22,6 8,31,3', P.mono ? P.light : P.accent); line(g, '8,13,3.4 0,22,6 -8,30,3', P.mono ? P.light : P.accent);
    for (const s of ['-4,35,2 -4,40,.8', '3,36,2.2 3.4,42,.8']) line(g, s, P.light);
  };

  A.compass = (g, P) => {
    // the drawing kind, already outside the lines
    line(g, '-31,14,1 -24,30,4 -2,35,5 20,29,3.4 32,15,.8', P.mono ? P.light : P.hot);
    g.rotate(0.12);
    const l = cut(g, P, '-6,-20! 1,-17! -13,19! -18,30! -18.4,17!', P.light); l.within(g, (g) => line(g, '0,-16,2 -9,4,3 -17,26,2', P.ink));
    const r = cut(g, P, '-1,-17! 6,-20! 19,12! 11,15!', P.light); r.within(g, (g) => line(g, '6,-20,1.6 18.4,12,3.2', P.ink));
    turn(g, 15.6, 14, -0.36, (g) => { cut(g, P, '-6,-7! 6,-7! 6,2! -6,2!', P.mono ? P.light : P.deep); cut(g, P, '-4,2! 4,2! 4,12! 0,21! -4,12!', P.accent); lay(g, '-2.6,15! 2.6,15! 0,21!', P.ink); lay(g, '1,2! 4,2! 4,13! 1,13!', P.ink); });
    line(g, '-10,2,1.2 0,-2,2.6 10,1,1.2', P.light);
    cut(g, P, '-3,-38! 3,-38! 4,-27! -4,-27!', P.light); line(g, '-3,-34,1 3,-34,1', P.ink); line(g, '-3,-31,1 3,-31,1', P.ink);
    const h = cut(g, P, oval(0, -21, 9, 8.6), P.mono ? P.light : P.hot); h.within(g, (g) => lay(g, '6,-32 5,-20 -4,-14 -10,-12! 14,-10! 14,-32!', P.ink)); lay(g, oval(-1.4, -22, 2.2), P.ink);
  };

  A.candycane = (g, P) => {
    g.rotate(-0.1);
    const c = cut(g, P, '-15,-6! -17,-20 -7,-33 7,-32 16,-20 14,-2 10,35! -1.6,35! 3,-2 4,-15 -1,-20 -6,-15 -5,-5!', P.light);
    c.within(g, (g) => {
      for (const s of ['-22,-10,6 -10,-16,7 0,-10,6', '-16,-34,6 -6,-24,7 -2,-12,5', '12,-36,6 4,-24,7 0,-16,5', '26,-22,7 8,-14,7 -4,-10,6', '24,-4,7 -6,8,7', '22,14,7 -8,26,7', '20,30,6 -6,42,6']) line(g, s, P.mono ? P.ink : P.hot);
      line(g, '14,-20,.6 12.6,0,2.4 8.6,34,2', P.ink);
    });
    // somebody has sharpened it with their teeth
    cut(g, P, '-2,33! 10.6,33! 5,42!', P.light); line(g, '1,35,.8 4.4,40,1.2', P.ink);
  };

  A.ballpoint = (g, P) => {
    // the fat one with four colors, the only pen anybody ever stole twice
    g.rotate(0.66);
    const tops = [[-8, P.mono ? P.light : P.hot, -37], [-2.6, P.accent, -34], [3, P.mono ? P.light : P.deep, -39], [8, P.light, -35]];
    for (const [x, c, y] of tops) cut(g, P, `${x - 2.6},${y}! ${x + 2.6},${y}! ${x + 2.6},-24! ${x - 2.6},-24!`, c, { w: [0.8, 1.4] });
    const u = cut(g, P, '-11,-28! 11,-28! 12,0! -12,0!', P.mono ? P.tone : P.deep); u.within(g, (g) => { lay(g, '4,-30! 14,-30! 14,4! 5,4!', P.ink); for (const x of [-6, -1]) line(g, `${x},-26,1.2 ${x},-14,2`, P.ink); });
    const w = cut(g, P, '-12,0! 12,0! 11,19! 4,30! -4,30! -11,19!', P.light); w.within(g, (g) => { lay(g, '5,-1! 14,-1! 14,34! 0,34! 5,20', P.ink); line(g, '-12,18,1 0,20,2.2 12,18,1', P.ink); });
    lay(g, '-2.6,29! 2.6,29! 1,36! -1,36!', P.light);
    cut(g, P, '-17,-27! -11,-27! -11,-22! -13,-22! -13,-4 -15,0 -17,-4!', P.accent, { w: [0.8, 1.6] });
    g.rotate(-0.66);
    line(g, '-23,30,2.4 -14,35,5 0,31,3 6,36,3.6 20,33,1', P.mono ? P.light : P.hot);
  };

  A.inkwell = (g, P) => {
    // the desk has a hole for it. something in the hole is looking out
    const c = P.mono ? P.light : P.deep;
    const b = cut(g, P, '-14,-12! 14,-12! 14,-5! 28,6 32,30! 26,35 -26,35 -32,30! -28,6 -14,-5!', P.mono ? P.tone : c, { w: [1, 3] });
    b.within(g, (g) => { lay(g, '-27,13 -20,10 -8,15 6,10 18,14 26,10 28.4,28 23,31.6 -23,31.6 -28.4,28', P.ink); lay(g, '14,-10! 17,2 22,12! 26,11! 24,4 17,-6!', P.ink); lay(g, '-24,9 -19,2 -13,-1 -17,6 -20,11', P.light); });
    for (const [x, l] of [[-10, 0], [7, 1]]) { cut(g, P, oval(x, 21.4, 7, 6), P.accent, { w: [0, 0] }); lay(g, oval(x + 1.8, 21, 2.4, 4.4), P.ink); lay(g, l ? '-1,12! 15,19! 16,11!' : '-19,19! -2,12! -19,10!', P.ink); }
    cut(g, P, '-19,-21! 19,-21! 19,-12! -19,-12!', P.light); line(g, '-17,-15,.8 0,-14.6,1.8 17,-15,2.6', P.ink);
    // it is overfull
    cut(g, P, '-14,-21! -13,-29 -7,-27 -4,-38 0,-29 7,-34 8,-26 14,-28 14,-21!', c);
    line(g, '16,-20,4 18,-8,5 17,-1,6.8 17,3,2.4', P.ink); line(g, '16,-20,2.6 18,-8,3.4 17,-1,5 17,2,1.4', c);
  };

  A.carbon = (g, P) => {
    g.rotate(0.07);
    const X = (g, x, y, k, c, w) => { line(g, `${x - 9 * k},${y - 10 * k},${w * 0.6} ${x},${y},${w} ${x + 10 * k},${y + 10 * k},${w * 0.5}`, c); line(g, `${x + 9 * k},${y - 11 * k},${w * 0.6} ${x},${y},${w} ${x - 10 * k},${y + 10 * k},${w * 0.5}`, c); };
    // the copy, slightly worse
    cut(g, P, '-12,-15! 34,-12! 32,37! -15,34!', P.light, { w: [1, 3] }); X(g, 18, 20, 0.95, P.mono ? P.ink : P.deep, 6.4); line(g, '16,33,1 25,33.6,1.8', P.mono ? P.ink : P.deep);
    cut(g, P, '-34,-35! 23,-37! 24,-9! 1,22! -32,19!', P.mono ? P.light : P.deep, { w: [1.2, 3.4] });
    if (P.mono) lay(g, '-31,-32! 20,-34! 21,-8.8! .4,18.8! -29.4,16!', P.ink);
    X(g, -11, -11, 1.3, P.light, 9);
    // peeled back far enough to be incriminating
    const c = cut(g, P, '24,-9! 1,22! 2,8 0,-3! 10,-3 17,-5', P.mono ? P.light : P.accent, { w: [1.2, 2.6] }); c.within(g, (g) => lay(g, '26,-12! 0,26! 4,12 16,-3', P.ink));
  };

  A.laminator = (g, P) => {
    // still warm, faintly smug
    const s = cut(g, P, '-16,-37! 17,-36! 18,0! -18,0!', P.light, { w: [1, 2.6] }); s.within(g, (g) => lay(g, '12,-40! 24,-40! 24,6! 13,6!', P.ink));
    line(g, '-9,-29,3 -1,-20,5.4 7,-11,2.6', P.ink); line(g, '7,-30,3 -1,-20,5.4 -10,-11,2.6', P.ink);
    // sheet out of the front, shiny enough to regret
    const o = cut(g, P, '-21,14! 21,14! 28,33! 10,31 -6,37 -29,32!', P.light, { w: [1, 2.8] }); o.within(g, (g) => { lay(g, '16,10! 30,10! 32,40! 20,40!', P.ink); line(g, '-15,34,1.4 -5,21,4', P.mono ? P.ink : P.accent); line(g, '-5,35,1.2 2,24,2.6', P.mono ? P.ink : P.accent); });
    const b = cut(g, P, '-28,-9! 28,-9! 36,2 36,17 32,21! -32,21! -36,17 -36,2', P.tone, { w: [1, 3] });
    b.within(g, (g) => { lay(g, '30,-10! 40,-10! 40,26! -40,26! -40,17 10,16 26,8', P.ink); });
    lay(g, '-24,-7! 24,-7! 27,-2! -27,-2!', P.ink);
    for (const [x, c] of [[-26, P.accent], [-18, P.light]]) cut(g, P, oval(x, 7, 3.2), P.mono ? P.light : c, { w: [1, 1.4] });
    line(g, '-8,5,1.4 2,9.4,3.2 12,4.4,1.4', P.mono ? P.ink : P.ink);
    lay(g, burst(-27, 30, 4, 10, 2.6, 0.1), P.mono ? P.light : P.accent);
  };

  A.toothFairy = (g, P) => {
    for (const k of [-1, 1]) { g.save(); g.scale(k, 1); g.rotate(k > 0 ? 0.08 : -0.02);
      const w = cut(g, P, '12,-4! 22,-27 36,-32 36,-20 31,-15! 38,-12 34,-3 28,-1! 32,4 26,9 14,8!', P.mono ? P.light : P.deep); w.within(g, (g) => { line(g, '14,-2,1.4 26,-18,2.6 34,-28,.6', P.ink); line(g, '14,2,1.4 25,-5,2.2 34,-9,.6', P.ink); }); g.restore(); }
    const t = cut(g, P, '-1,-13 -10,-18 -19,-11 -18,3 -14,14 -12,30 -7,33 -4,24 0,16 4,24 8,33 13,29 14,14 18,2 19,-11 10,-18', P.light, { w: [1, 2.8] });
    t.within(g, (g) => { lay(g, '15,-20 13,0 8,14 4,18 9,40! 24,40! 24,-20!', P.ink); line(g, '-9,-14,.4 0,-9.6,2 9,-14,.4', P.ink); });
    // unimpressed. payment is payment
    lay(g, oval(-8, 1, 2.4, 3), P.ink); lay(g, oval(4, 1, 2.4, 3), P.ink); line(g, '-13,-4,1 -5,-2.6,2.6', P.ink); line(g, '1,-2.6,2.6 9,-4,1', P.ink); line(g, '-5,9,1 -1,8,2 4,9.6,1', P.ink);
    line(g, '-16,19,4 -24,27,2 -29,33,1.6', P.accent);
    turn(g, 0, 0, 0, (g) => { cut(g, P, burst(-20, 14, 5, 11, 4.8, 0.3), P.accent); });
    cut(g, P, '-9,-27! -5,-23! 0,-31! 5,-23! 9,-27! 8,-18! -8,-18!', P.accent);
  };

  A.vendingKey = (g, P) => {
    turn(g, 3, -5, -0.7, (g) => {
      const k = cut(g, P, '-6,-6! 30,-6! 37,0! 31,6! 29,6! 29,15! 22,15! 22,8! 18,8! 18,17! 10,17! 10,6! -6,6!', P.accent, { w: [0.9, 2.8] });
      k.within(g, (g) => line(g, '-6,5,3 10,5,3 33,5,2.4', P.ink)); line(g, '-2,-1.6,1.4 14,-1.6,2 30,-1.8,1', P.ink);
      const h = cut(g, P, '-6,-15! 0,-8! 0,8! -6,15! -20,17 -31,11 -31,-11 -20,-17', P.accent, { w: [1, 3] }); h.within(g, (g) => lay(g, '-30,13 -14,9 0,4! 4,22! -30,22!', P.ink)); lay(g, oval(-20, -2, 6), P.ink);
    });
    // B4: the good machine, the one by the gym
    line(g, '-14,7,3 -4,6,4 4,10,3.4', P.ink); line(g, '-14,7,1.6 -4,6,2.4 5,11,2', P.light);
    turn(g, 15, 21, 0.2, (g) => {
      const t = cut(g, P, '-16,-7! -9,-14! 20,-14! 20,14! -9,14! -16,7!', P.mono ? P.light : P.hot, { w: [1, 2.8] }); t.within(g, (g) => lay(g, '16,-16! 24,-16! 24,18! -16,18! -16,10.4! 14,10!', P.ink)); lay(g, oval(-10.6, 0, 2.2, 2.2), P.ink);
      const c = P.mono ? P.ink : P.light;
      line(g, '-4,-9,3 -4.2,7,3', c); line(g, '-4,-8.6,2.4 3,-6,3.2 -3.4,-1.6,2.4 4.4,2.6,3.4 -4.2,6.6,2.4', c);
      line(g, '9,-9,2.6 7,1.4,2.8 14.6,1.4,2.2', c); line(g, '12.4,-5,2.6 12.2,7.6,3', c);
    });
  };

  A.piggyBank = (g, P) => {
    // it knows about the hammer
    const c = P.tone;
    const k = cut(g, P, oval(5, -25, 11.6, 11.4, 0, 10), P.accent, { w: [1, 2.6] }); k.within(g, (g) => lay(g, '14,-38 13,-24 6,-16 -4,-14! 20,-10! 20,-38!', P.ink)); line(g, '4,-31,1.8 3.6,-20,2.6', P.ink);
    cut(g, P, '-17,20! -7,20! -6,35! -17,35!', c); cut(g, P, '11,20! 21,20! 22,35! 11,35!', c); lay(g, '16,20! 22,20! 22,35! 17,35!', P.ink); lay(g, '-10,20! -6,20! -6,35! -10,35!', P.ink);
    line(g, '27,2,3 34,-5,3.8 36.4,3,3.4 30,6,1.6', c);
    const b = cut(g, P, '-22,-7 -10,-14 4,-16 20,-11 29,3 26,18 14,27 -8,27 -21,22 -26,16 -36,15! -36,2! -28,0', c, { w: [1, 3] });
    b.within(g, (g) => { lay(g, '31,-12 24,10 8,19 -14,20 -26,15 -20,40! 40,40! 40,-12!', P.ink); lay(g, '-9,-6 0,-9 10,-6 1,-4', P.mono ? P.ink : P.light); line(g, '26.6,8,.4 20,19,2 8,24.4,.4', c); });
    line(g, '-5,-14.6,2.6 5,-15.4,4 16,-12.4,2.4', P.ink);
    const e = cut(g, P, '-24,-6! -25,-24! -11,-20! -9,-8 -15,-4!', c, { w: [1, 2.2] }); e.within(g, (g) => lay(g, '-22,-19! -13,-17! -14,-7! -18,-6!', P.ink));
    lay(g, oval(-34, 5.4, 1.3, 2.4), P.ink); lay(g, oval(-29.6, 6.4, 1.3, 2.4), P.ink); line(g, '-26,1,.8 -25.4,14,1.6', P.ink); line(g, '-26,17.6,1 -20,17,2.6 -16,13.6,1', P.ink);
    cut(g, P, oval(-17.4, 3, 5, 5.2), P.light, { w: [0.8, 1.2] }); lay(g, oval(-15.4, 1.6, 2.2, 2.8), P.ink); line(g, '-24.4,-3,1 -13,-2.4,3.4', P.ink);
  };

  A.studentId = (g, P) => {
    line(g, '-20,-40,5 -10,-29,5.6 -2,-19,5', P.mono ? P.light : P.hot); line(g, '20,-40,5 9,-30,5.6 1,-19,5', P.mono ? P.light : P.hot);
    g.rotate(-0.07);
    cut(g, P, '-6,-23! 6,-23! 6,-13! -6,-13!', P.accent);
    const c = cut(g, P, '-25,-16! 25,-16! 27,-13 27,31 25,34! -25,34! -27,31 -27,-13', P.light, { w: [1, 3] });
    c.within(g, (g) => { lay(g, '-30,-18! 30,-18! 30,-7! -30,-7!', P.mono ? P.ink : P.deep); line(g, '20,-6,1 24,14,3.6 22,34,5', P.ink); });
    lay(g, '-4,-13.4! 4,-13.4! 4,-10.6! -4,-10.6!', P.light);
    for (const [y, x] of [[4, 21], [10, 18], [16, 20]]) line(g, `6,${y},1.4 ${x},${y - 0.6},2.6`, P.ink);
    lay(g, '6,22! 20,22! 20,28! 6,28!', P.mono ? P.ink : P.hot);
    // the photo is of somebody else
    cut(g, P, '-22,-3! 1,-3! 1,29! -22,29!', P.accent, { w: [1, 1.6] }).within(g, (g) => {
      lay(g, '-20,30! -16,21 -10,19 -4,21 0,30!', P.mono ? P.ink : P.deep);
      lay(g, '-17,5! -10,2 -4,5! -3,14 -6,21 -10,23 -15,21 -18,14', P.light);
      lay(g, '-16,3 -21,6 -21,17 -17,17 -15,8', P.ink); lay(g, '-5,3 0,6 0,17 -3,17 -5,8', P.ink);
      lay(g, oval(-13.4, 10.6, 1.4, 1.8), P.ink); lay(g, oval(-7.4, 10.6, 1.4, 1.8), P.ink); lay(g, '-13,14.4 -7.6,14.4 -10.4,17.6', P.ink); line(g, '-10.4,17,1 -10.6,20.6,1.4', P.ink);
    });
  };

  A.seatingChart = (g, P) => {
    g.rotate(0.1);
    const b = cut(g, P, '-25,-27! 25,-27! 26,35! -26,35!', P.tone, { w: [1, 3] }); b.within(g, (g) => lay(g, '20,-30! 30,-30! 30,40! -30,40! -30,32! 20,31!', P.ink));
    if (P.mono) line(g, '-22,-22,1.2 -22,31,1.4', P.ink);
    cut(g, P, '-20,-21! 20,-21! 20,30! -20,30!', P.light, { w: [0.9, 1.6] });
    const D = (x, y, c, m) => { cut(g, P, `${x - 5.4},${y - 5}! ${x + 5.4},${y - 5}! ${x + 5.4},${y + 5}! ${x - 5.4},${y + 5}!`, c, { w: [1, 1.8] }); if (m) { line(g, `${x - 3},${y - 3},1.6 ${x + 3},${y + 3},2.4`, m); line(g, `${x + 3},${y - 3},2.4 ${x - 3},${y + 3},1.4`, m); } };
    const dk = P.mono ? P.ink : P.deep;
    D(-12, -8, dk, P.light); D(1, -9, P.light); D(13.4, -8, P.accent); D(-12, 6, P.light); D(1, 6, dk, P.light); D(13.4, 6, P.light); D(-12, 20, P.accent); D(13.4, 20, dk, P.light);
    // the empty chair has been noted
    line(g, '-5,15,1.2 2,14,2.4 7,19,2.4 2,26,2.4 -5,24,2 -5,17,1', P.mono ? P.ink : P.hot);
    cut(g, P, '-13,-31! -6,-32! -5,-37 5,-37 6,-32! 13,-31! 14,-21! -14,-21!', P.accent); lay(g, '4,-34 9,-28 12,-20! 16,-20! 14,-34!', P.ink); lay(g, oval(0, -32, 2), P.ink);
  };

  A.firecracker = (g, P) => {
    g.rotate(0.36);
    const h = P.tone;
    const b = cut(g, P, '-12,-6! -9,-10! 9,-10! 12,-6! 12,30! 9,34! -9,34! -12,30!', h, { w: [1, 3] });
    b.within(g, (g) => { lay(g, '-16,5! 16,1! 16,17! -16,21!', P.accent); if (P.mono) { line(g, '-13,5,1.6 13,2,2', P.ink); line(g, '-13,20.6,1.6 13,17,2', P.ink); } lay(g, '5,-14! 16,-14! 16,38! 3,38! 6,12', P.ink); });
    line(g, '-11,-5,1.2 0,-4.4,2.4 11,-5,1.2', P.ink); line(g, '-11,29,1.2 0,29.4,2.4 11,29,1.2', P.ink);
    line(g, '-9,9,2 -3,14.4,4 3,7,2.4', P.ink);
    // no time left on the fuse at all
    line(g, '0,-9,5 -5,-19,5.6 3,-26,5.6 12,-26,5', P.ink); line(g, '0,-9,3 -5,-19,3.4 3,-26,3.4 12,-26,3', P.light);
    cut(g, P, burst(15, -27, 9, 15, 6.4, 0.1, 0.16), P.accent, { w: [0.8, 1.6] }); lay(g, burst(15, -27, 6, 8, 3.6, 0.3), P.mono ? P.ink : P.light);
  };

  A.lunchMoney = (g, P) => {
    const skin = P.tone;
    // the notes, crumpled upwards
    const m = cut(g, P, '-20,-2! -27,-22! -19,-25! -20,-36! -7,-30! -1,-38! 5,-29! 17,-35! 18,-22! 26,-18! 18,0!', P.mono ? P.light : P.deep);
    m.within(g, (g) => { line(g, '-19,-25,1 -9,-10,3', P.ink); line(g, '-7,-30,1 0,-8,3.4', P.ink); line(g, '18,-22,1 6,-8,3.4', P.ink); });
    cut(g, P, oval(0, -18, 6.6, 7.4, 0.2), P.light, { w: [0.8, 1.4] }); line(g, '2.6,-22,1.4 -2.4,-20.6,2 2.4,-16.6,2 -2.8,-14.6,1.4', P.ink); line(g, '.4,-24,1.2 0,-12.4,1.2', P.ink);
    // the fist, and the sleeve it came in
    cut(g, P, '-13,22! 15,24! 17,40! -14,40!', P.light).within(g, (g) => { for (const y of [28, 35]) line(g, `-16,${y},3 20,${y + 1.6},3.4`, P.ink); });
    const f = cut(g, P, '-27,-1 -20,-7 24,-6 29,2 27,16 20,26 -14,26 -25,18', skin, { w: [1, 3] }); f.within(g, (g) => { lay(g, '-30,19 0,22 20,16 30,4! 34,34! -30,34!', P.ink); });
    for (const x of [-15, -3.4, 8.4]) line(g, `${x},-7,1.4 ${x + 1.6},3,2.8 ${x},13,1.2`, P.ink);
    for (const x of [-25, -13, -1, 11]) line(g, `${x + 3},-3.4,.6 ${x + 8},-3.8,1.6`, P.mono ? P.ink : P.light);
    const t = cut(g, P, '-26,12 -14,8 6,9 13,14 9,21 -8,20 -22,23', P.mono ? P.light : skin, { w: [1.2, 2.6] }); t.within(g, (g) => line(g, '-20,21,2 0,19,3 12,18,2', P.ink)); lay(g, '4,11 10,13 8,17.4 2,16', P.light); if (P.mono) line(g, '3,11,1 1,16,1.6 8,18,1', P.ink);
  };

  A.goldChart = (g, P) => {
    line(g, '-19,-25,1.6 -1,-38,2.6 18,-26,1.6', P.light);
    g.rotate(-0.05);
    const c = cut(g, P, '-33,-26! 30,-27! 31,26! -32,28!', P.light, { w: [1, 3] });
    c.within(g, (g) => { lay(g, '-36,-30! 34,-30! 34,-15! -36,-14!', P.mono ? P.ink : P.deep); line(g, '-33,0,1.6 31,0,1.6', P.ink); line(g, '-33,14,1.6 31,14,1.6', P.ink); });
    line(g, '-26,-20.6,2.4 -4,-21,4 14,-20.6,2', P.light);
    // one row is doing better than the others
    for (const [x, y] of [[-24, -7], [-24, 7], [-12, 7], [-24, 21]]) cut(g, P, burst(x, y, 5, 6.8, 3.1, 0.1), P.mono ? P.ink : P.accent, { w: [0.3, P.mono ? 0.3 : 1] });
    star(g, P, 14, 9, 25, P.accent, 0.16, { inner: 0.48, core: 0.42, w: [1.8, 3.2] });
  };

  A.chalkDust = (g, P) => {
    // clap the erasers. watch them panic
    const d = cut(g, P, '-30,-4 -37,-14 -29,-24 -20,-22 -17,-34 -4,-37 4,-29 14,-36 26,-30 25,-19 35,-16 36,-3 26,3 0,8 -22,6', P.light, { w: [1, 2.4] });
    line(g, '-27,-15,1 -20,-15,2.8 -17,-9,1', P.ink); line(g, '-3,-30,1 5,-23,3 3,-16,1', P.ink); line(g, '20,-28,1 17,-21,2.6 22,-17,1', P.ink);
    for (const [x, a, k] of [[-15, 0.4, 1], [17, -0.46, -1]]) turn(g, x, 12, a, (g) => { g.scale(k, 1);
      const w = cut(g, P, '-13,-22! -3,-22! -3,24! -13,24!', P.accent); w.within(g, (g) => lay(g, k > 0 ? '-6,-24! -2,-24! -2,26! -6,26!' : '-14,-24! -9,-24! -9,26! -14,26!', P.ink));
      const f = cut(g, P, '-3,-21! 10,-20! 11,-8 9,4 11,14 10,23! -3,23!', P.mono ? P.tone : P.deep, { w: [1, 2.6] }); f.within(g, (g) => { for (const y of [-10, 1, 12]) line(g, `-3,${y},1.4 11,${y + 0.6},2.8`, P.ink); if (k < 0) lay(g, '-4,-24! 1,-24! 1,26! -4,26!', P.ink); }); });
    for (const [x, y, r] of [[1, -4, 2.8], [1, 31, 2.4], [7, 36, 1.6], [-36, 10, 2.2], [37, 9, 1.8]]) lay(g, oval(x, y, r, r, 0, 6), P.light);
  };

  /* =========================== interface glyphs =========================== */

  A.candy = (g, P) => {
    g.rotate(-0.3);
    cut(g, P, '17,0! 36,-15 39,-3 35,3 38,15!', P.light); cut(g, P, '-17,0! -36,-15 -39,-3 -35,3 -38,15!', P.light);
    const b = cut(g, P, '-20,0 -11,-17 0,-20 12,-17 20,0 12,17 0,20 -11,17', P.light, { w: [1, 2.6] });
    b.within(g, (g) => { for (let i = 0; i < 6; i++) turn(g, 0, 0, i * TAU / 6, (g) => lay(g, '0,0! 6,-11 14,-19 22,-18! 12,-6', P.mono ? P.ink : P.hot)); line(g, '19,-4,1 14,13,3 0,20,1.4', P.ink); });
    for (const s of ['-22,-3,.6 -30,-7,2.4 -36,-10,.6', '-22,3,.6 -30,6,2.4 -35,10,.6', '22,-3,.6 30,-7,2.4 36,-10,.6', '22,3,.6 30,6,2.4 35,10,.6']) line(g, s, P.ink);
  };

  A.bell = (g, P) => {
    g.rotate(0.2);
    cut(g, P, oval(-4, 27, 7.4, 7), P.mono ? P.light : P.hot);
    line(g, '-7,-30,3 0,-37,4 7,-30,3', P.light);
    const b = cut(g, P, '-5,-31! 5,-31! 16,-22 20,-4 23,10 32,21! 31,27! -31,27! -32,21! -23,10 -20,-4 -16,-22', P.mono ? P.tone : P.accent, { w: [1, 3] });
    b.within(g, (g) => { lay(g, '6,-34! 11,-12 11,8 14,30! 40,30! 40,-34!', P.ink); line(g, '19,2,.6 22,11,2.4 29,21,1', P.accent); line(g, '-26,18.6,1.4 0,19.6,2.8 16,19,1.6', P.ink); line(g, '-12,-18,1 -15,-4,3 -17,8,1', P.mono ? P.ink : P.light); });
  };

  A.door = (g, P) => {
    cut(g, P, '-27,-37! 25,-37! 25,36! -27,36!', P.light, { w: [1, 2.6] }); lay(g, '-20,-31! 18,-31! 18,36! -20,36!', P.ink);
    // something left the light on
    lay(g, '-19,36! -19,-30! -13,-27! -13,36!', P.accent);
    const d = cut(g, P, '19,-31! -9,-25! -9,40! 19,36!', P.mono ? P.light : P.hot, { w: [1, 2.6] });
    d.within(g, (g) => { lay(g, '14,-32! 24,-34! 24,42! 14,42!', P.ink); });
    cut(g, P, '-3.4,-18! 11,-21! 11,-2! -3.4,-.6!', P.mono ? P.ink : P.accent, { w: [1, 1.6] }); line(g, '4,-20,1.6 4,-1,1.6', P.mono ? P.light : P.ink);
    line(g, '-3,20,1.4 11,18.6,2.4', P.ink); lay(g, oval(-4, 9, 2.8), P.ink);
  };

  A['fork-hole'] = (g, P) => {
    // a square nobody can ever use again
    g.rotate(-0.08);
    const p = cut(g, P, '-31,-30! -8,-32! 4,-29! 31,-31! 32,-6! 30,8! 32,30! 6,32! -6,29! -31,31! -29,6! -32,-8!', P.light, { w: [1, 2.8] });
    lay(g, '-17,-10! -21,-19! -9,-15! -4,-23! 2,-15! 13,-21! 12,-10! 23,-7! 16,2! 22,13! 11,13! 6,22! -1,15! -12,20! -12,10! -23,6! -16,0!', P.ink);
    for (const s of ['-20,-18! -10,-14! -9,-6!', '12,-20! 12,-10! 4,-9!', '21,12! 11,12.6! 8,4!', '-11,19! -11.6,10! -4,8!']) lay(g, s, P.mono ? P.light : P.hot);
    for (const s of ['-22,-20,1.4 -28,-26,.5', '22,13,1.6 28,18,.5', '-23,6,1.4 -29,8,.5', '23,-7,1.4 29,-9,.5']) line(g, s, P.ink);
  };

  A.star = (g, P) => {
    star(g, P, 0, 3, 36, P.accent, 0.08, { inner: 0.5, core: 0.3 });
  };

  A.lock = (g, P) => {
    line(g, '-14,2,8 -14.6,-16,8.4 0,-31,8.6 14.6,-16,8.4 14,2,8', P.ink, { rough: 0.4 }); line(g, '-14,2,5.4 -14.6,-16,5.8 0,-31,6 14.6,-16,5.8 14,2,5.4', P.light);
    const b = cut(g, P, '-25,-3! 25,-4! 26,32! -26,33!', P.mono ? P.tone : P.accent, { w: [1, 3] });
    b.within(g, (g) => { lay(g, '17,-8! 30,-8! 30,38! -30,38! -30,28 10,27', P.ink); });
    lay(g, '-4,14! -7,8 -3,2 4,3 6,9 3,14! 6,25! -7,25!', P.ink); line(g, '-20,2,1 -20.6,14,2.4 -20,22,1', P.mono ? P.ink : P.light);
  };

  A.gear = (g, P) => {
    let s = ''; for (let i = 0; i < 8; i++) for (const [d, r] of [[-0.27, 25], [-0.19, 36], [0.19, 36], [0.27, 25]]) { const t = i * TAU / 8 + d + 0.12; s += `${n2(Math.cos(t) * r)},${n2(Math.sin(t) * r)}! `; }
    const b = cut(g, P, s, P.light, { w: [1, 3] });
    // the shadow is a crescent inside the wheel, so every tooth stays lit
    lay(g, '20,-9 21,8 10,20 -7,21 -15,15 0,14 11,6 14,-7', P.ink);
    lay(g, oval(-1, -1, 11), P.ink); line(g, '-20,-6,.8 -15,-15,2.8 -5,-20,.8', P.ink);
  };

  const horn = (g, P) => {
    const b = cut(g, P, '-34,-12! -20,-12! 1,-30! 4,-27 4,27 1,30! -20,12! -34,12!', P.light, { w: [1, 3] });
    b.within(g, (g) => { lay(g, '-36,6! -18,5 -9,12 -1,22! -4,24! -19,9.4! -36,9.4!', P.ink); line(g, '-1.4,-22,1 -1,0,2.2 -1.4,20,1', P.ink); }); line(g, '-20,-11,1.4 -20.4,10,2.4', P.ink);
  };
  A.sound = (g, P) => {
    horn(g, P);
    line(g, '11,-11,3.4 17,0,6 11,12,3', P.accent); line(g, '21,-23,3.4 32,0,7 21,24,3', P.accent);
  };

  A.mute = (g, P) => {
    horn(g, P);
    line(g, '12,-13,4 22,0,7 34,13,3.4', P.mono ? P.light : P.hot); line(g, '34,-14,4 23,0,7 11,14,3', P.mono ? P.light : P.hot);
  };

  A.back = (g, P) => {
    line(g, '-20,-13,6 6,-15,10 27,-3,11 23,17,11 2,25,10 -18,22,4', P.light, { dry: 0.26, bristle: 2 });
    lay(g, '-36,-12! -12,-34! -14,-14! -10,9!', P.light, { rough: 0.8 });
  };

  A.arrow = (g, P) => {
    line(g, '-36,3,4 -20,0,10 -2,-1,11 14,0,10', P.light); lay(g, '8,-26! 36,0! 7,25! 13,1!', P.light, { rough: 0.8 });
    line(g, '-30,9,.6 -14,8,1.8 2,9,.6', P.ink);
  };

  A.close = (g, P) => {
    line(g, '-28,-29,6 -4,-3,12 20,20,10 34,34,6', P.light, { dry: 0.2, bristle: 2, rough: 0.7 }); line(g, '29,-30,6 2,-1,12 -20,21,10 -33,33,6', P.light, { dry: 0.24, bristle: 2, rough: 0.7 });
  };

  // ---- letter grades, painted by a hand that enjoys it. a different outline for each, so size and color both tell
  const LETTER = {
    A: ['-13,17,8.6 -1,-19,8', '-1,-19,8 13,17,9.6', '-9,6,5.6 9,5,6.4'],
    B: ['-10,-17,7.6 -9.6,17,8.6', '-10,-16,6 5,-16,7 7,-5,8.6 -6,-1,6', '-6,-1,6 10,1,8 9.6,14,9 -10,16.6,6.6'],
    C: ['13,-12,5.6 3,-18,8.4 -10,-10,10 -11,7,10.6 1,17,9.4 14,10,5.6'],
  };
  const letter = (g, ch, c) => LETTER[ch].forEach((s) => line(g, s, c, { rough: 0.5 }));

  A.grade_C = (g, P) => {
    g.rotate(-0.06);
    cut(g, P, '-27,-28! 26,-30! 29,27! -14,29! -25,20!', P.light, { w: [1, 3] }); cut(g, P, '-14,29! -25,20! -12,18!', P.light); letter(g, 'C', P.ink);
  };

  A.grade_B = (g, P) => {
    cut(g, P, oval(0, 0, 31, 30, 0, 10), P.mono ? P.light : P.deep, { w: [1, 3] }); if (P.mono) lay(g, oval(0, 0, 26, 25, 0, 10), P.ink);
    turn(g, 0, 0, -0.08, (g) => letter(g, 'B', P.light));
  };

  A.grade_A = (g, P) => {
    cut(g, P, '0,-35! 15,-27 31,-27! 30,2 20,22 0,36! -20,22 -30,2 -31,-27! -15,-27', P.mono ? P.light : P.hot, { w: [1, 3] }); if (P.mono) lay(g, '0,-29! 14,-22 26,-22! 25,2 16,18 0,29! -16,18 -25,2 -26,-22! -14,-22', P.ink);
    turn(g, 0, 0, 0.05, (g) => letter(g, 'A', P.light));
  };

  A.grade_Aplus = (g, P) => {
    cut(g, P, burst(0, 0, 12, 39, 29, 0.1, 0.04), P.accent, { w: [1, 3] });
    turn(g, -6, 1, -0.07, (g) => { g.scale(0.94, 0.94); letter(g, 'A', P.ink); }); line(g, '11,-10,4.4 26,-11,5', P.ink); line(g, '18.6,-18,4.4 18.4,-3,5', P.ink);
  };

  BT.IconArt = Object.assign(BT.IconArt || {}, A);
})(window.BT = window.BT || {});

/* TIC TAC GO: four more pictures of what happens in the hallway: secondgrader, capsule, trenchcoat, drawer.
   The stage, the camera and the tools come from vignettes-a.js, and its head comment says how a picture is asked for and where it leaves room. */
(function (BT) {
  'use strict';
  const I = BT.Ink.knife, F = BT.Figure, { TAU, clamp, lerp, smooth, outCubic, inCubic, form, blot, brush, merge } = I, { at, dot, line, blink, hash } = F;
  const { NIGHT, TEAL, HOT, SUN, BONE, all, bake, scene, tube, quad, pen, ring, cut, part, spring, quake, lids, peep, sweet, bang, blot2, thing, love, orb, drip, mite, shade, dark, glow, join, fall, GLOOM, GLOOM2 } = BT.VignetteKit;
  /* the way a thing goes that has been thrown: 0 at both ends, 1 in the middle */
  const hop = (k) => 4 * k * (1 - k);
  const YOU = { fill: BONE, ink: NIGHT, nail: BONE, hi: BONE };

  // ============================================================ TWO KIDS IN A TRENCH COAT. They are here to do one business
  const CAMEL = '#e8ab58', COATX = -34;
  /* the top half. 0,0 is between his eyes. o: look, lid, wide 0..1, brow, tash [x, y, turn], gulp 0..1, bt, pipe, hat how far it has left him */
  function boss(g, t, Q, o) {
    for (const s of [-1, 1]) { dot(g, s * 41, 6, 12, 14, NIGHT); dot(g, s * 40, 5, 8.6, 10.6, BONE); line(g, [[s * 44, -1, 1], [s * 37, 4, 3.4], [s * 43, 12, 1]], NIGHT); }
    cut(g, Q.face, BONE, (g) => { Q.faceSh.fill(g, NIGHT); });
    const r = 13 + o.wide * 3; for (const s of [-1, 1]) { peep(g, s, { x: s * 16, y: -2, r: r * (s < 0 ? 1.08 : 0.95), look: o.look, pupil: o.wide > 0.5 ? 0.26 : 0.46, lid: Math.max(o.lid, blink(o.bt, 3.9, 1) * (1 - o.wide)) }, { lid: BONE, rim: 3 }); const y = -21 - o.wide * 6 - (s < 0 ? 5 * (1 - o.wide) : 0); line(g, [[s * 6, y + 2 - o.brow * 4, 2], [s * 17, y - 3, 5.6], [s * 29, y + 3, 1.6]], NIGHT); }
    // a mouth that knows how grown-ups talk
    if (o.gulp > 0.3) dot(g, 1, 27, 6 + o.gulp * 3, 4 + o.gulp * 5, NIGHT); else line(g, [[-12, 27, 1], [0, 30, 3.6], [15, 24, 1.4]], NIGHT);
    ring(g, 0, 11, 6, 4.4, 2.6, NIGHT); if (o.bare || o.tash[1] < 6) for (const [x, y] of [[-28, 13], [-21, 18], [-31, 21]]) dot(g, x, y, 2.4, 2.4, HOT);
    if (o.pipe) at(g, 24, 15, -0.36 + Math.sin(t * 1.4) * 0.03, 1, () => { line(g, [[-2, 0, 7], [18, 4, 7.4], [28, 1, 9]], NIGHT); quad(g, [20, -13, 43, -13, 40, 8, 24, 9], NIGHT); line(g, [[0, 0, 3], [18, 4, 3.4], [28, 1, 4]], HOT); quad(g, [23.6, -9.6, 39, -9.6, 37, 5, 26, 5.6], HOT); quad(g, [22, -12, 41, -12, 41, -8.6, 22, -8.6], SUN); });
    if (!o.bare) mustache(g, Q, o.tash);
    at(g, -2, -31 - o.wide * 5 - o.hat, -0.1 + o.hat * 0.006, 1, () => hat(g, Q));
  }
  const hat = (g, Q) => { Q.crown.draw(g, NIGHT, NIGHT); Q.crown.within(g, (g) => { quad(g, [-50, -13, 50, -15, 50, 0, -50, 2], TEAL); Q.hatHi.fill(g, BONE); }); at(g, 13, -23, 0.13, 1, () => { quad(g, [-19, -16, 18, -17, 20, 15, -18, 16], NIGHT); quad(g, [-16, -13, 15, -14, 16.6, 12, -15, 13], BONE); pen(g, 'I AM', -0.6, -6.6, 8.6, 0, HOT, 'Thick'); pen(g, '43', 0, 4.6, 15, 0, NIGHT, 'Thick'); }); Q.brim.draw(g, NIGHT, NIGHT); line(g, [[-54, 0, 1], [-34, -5, 4], [-4, -8, 1]], BONE); };
  /* it is held on by one strip of tape and by confidence */
  const mustache = (g, Q, [x, y, a]) => at(g, x, y, a, 1, () => { Q.tash.draw(g, NIGHT, BONE); Q.tashHi.fill(g, BONE); at(g, 22, -3, 0.5, 1, () => { quad(g, [-10, -5.4, 11, -4.6, 10, 5, -9, 5.4], NIGHT); quad(g, [-8, -3.6, 9, -3, 8, 3, -7, 3.6], SUN); }); });
  /* the bottom half, or as much of it as there is to see. o: look, squeeze 0..1 it is coming, wide, grin */
  function legs(g, t, Q, o) {
    dot(g, 0, 4, 39, 33, BONE); blot2(g, [16, -34, 44, -34, 44, 40, 4, 40, 25, 28, 30, 6, 26, -14], NIGHT);
    quad(g, [-44, -40, 44, -40, 40, -17, 27, -24, 20, -14, 8, -23, -4, -15, -14, -24, -26, -14, -40, -22], NIGHT);
    for (const s of [-1, 1]) if (o.squeeze > 0.4) { line(g, [[s * 7, 2, 4.4, 1], [s * 24, -7, 2]], NIGHT); line(g, [[s * 7, 2, 4.4, 1], [s * 23, 9, 2]], NIGHT); } else peep(g, s, { x: s * 15, y: -3, r: 11.4 + o.wide * 2, look: o.look, pupil: o.wide ? 0.3 : 0.52, lid: blink(t, 3.1, 0.7) }, { lid: BONE, rim: 2.8 });
    const n = 1 + o.squeeze * 0.35 + Math.sin(t * 3) * 0.03; dot(g, 0.6, 12.6, 8.4 * n, 7 * n, NIGHT); dot(g, -0.4, 11.6, 6 * n, 4.8 * n, HOT); dot(g, -2.6, 9.8, 1.8, 1.4, BONE);
    if (o.grin) { g.fillStyle = NIGHT; g.beginPath(); g.moveTo(-18, 18); g.quadraticCurveTo(0, 26, 18, 18); g.quadraticCurveTo(12, 36, 0, 36); g.quadraticCurveTo(-12, 36, -18, 18); g.fill(); quad(g, [-12, 22, -1.4, 23.4, -1.4, 28, -10, 27], BONE); quad(g, [1.6, 23.4, 12, 22, 10, 27, 1.6, 28], BONE); } else if (o.squeeze > 0.1) dot(g, 0, 25, 5 + o.squeeze * 6, 2 + o.squeeze * 5, NIGHT); else line(g, [[-8, 25, 1], [0, 23, 3.2], [8, 25, 1]], NIGHT);
  }
  /* a grown-up's hand: a mitten, and a ruler to keep it at a distance. 0,0 is where the ruler comes out of the sleeve, x is outwards */
  const hand = (g, len) => { quad(g, [-14, -10, len + 6, -9, len + 6, 9, -14, 10], NIGHT); quad(g, [-12, -6.6, len + 4, -6, len + 4, 5.6, -12, 6.4], SUN); for (let i = 0; i * 7 < len; i++) quad(g, [i * 7 - 5, -6.4, i * 7 - 2.2, -6.4, i * 7 - 2.2, i % 2 ? -2 : 1, i * 7 - 5, i % 2 ? -2 : 1], NIGHT); at(g, len + 4, 0, 0, 1, () => { dot(g, 21, 1, 24, 18, NIGHT); at(g, 9, -15, -0.5, 1, () => { dot(g, 4, -2, 13, 9.4, NIGHT); dot(g, 4, -2, 9.6, 6, HOT); }); dot(g, 20, 0, 20.4, 14.4, HOT); quad(g, [-6, -14, 6, -15, 7, 15, -5, 15], NIGHT); quad(g, [-3, -11.6, 3.6, -12, 4, 12, -2, 12], BONE); }); };
  /* what the lamp thinks of it. sway: how hard the upper one has to balance */
  function truth(g, sway) {
    for (const s of [-1, 1]) { line(g, [[s * 9, 274, 17], [s * 13, 300, 14], [s * 22, 314, 13]], NIGHT); line(g, [[s * 14, 224, 9], [s * 29, 214, 10], [s * 38, 232, 5]], NIGHT); } blot2(g, [-19, 284, -25, 256, -24, 238, 0, 232, 24, 238, 25, 256, 19, 284], NIGHT); dot(g, 0, 222, 21, 20, NIGHT);
    at(g, 0, 240, sway, 1, () => { for (const s of [-1, 1]) { line(g, [[s * 20, 2, 12], [s * 31, -24, 10], [s * 10, -62, 14]], NIGHT); line(g, [[s * 11, -98, 12], [s * 32, -100 - s * sway * 190, 9], [s * 50, -108 - s * sway * 330, 8]], NIGHT); } blot2(g, [-15, -56, -18, -84, -14, -104, 0, -108, 14, -104, 18, -84, 15, -56], NIGHT); dot(g, 0, -122, 20, 19, NIGHT); line(g, [[-2, -137, 7], [-6, -149, 4], [-14, -152, 1]], NIGHT); line(g, [[4, -138, 6], [7, -149, 1]], NIGHT); });
  }
  scene('trenchcoat', {
    picks: ['deal', 'tell'], dur: [1.5, 1.6], eye: (q) => (q.pick === 0 ? lerp(128, 150, smooth(0.7, 1, q.u)) : q.pick === 1 ? lerp(128, 196, smooth(0.8, 1.1, q.u)) : 128),
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = NIGHT; g.fillRect(-260, -50, 520, 420);
        // lockers, and as much light as gets through the blinds
        for (let i = 0; i < 3; i++) { const x = -244 + i * 40; quad(g, [x, -60, x + 16, -60, x + 16, 296, x, 296], TEAL); }
        g.save(); g.beginPath(); for (const [x, y] of [[-122, -60], [260, -60], [260, 296], [-92, 296]]) g.lineTo(x, y); g.closePath(); g.clip(); g.fillStyle = HOT; g.fillRect(-260, -60, 520, 356); for (let i = 0; i < 4; i++) quad(g, [-250, 30 + i * 21, 250, 2 + i * 21, 250, 9 + i * 21, -250, 37 + i * 21], NIGHT); fall(g, -6, 168, 118, 122, [[1, 0.24], [1.4, 0.36], [1.84, 0.46]], [-140, -60, 262, 296]); g.restore();
        for (let i = 0; i < 3; i++) { const x = -244 + i * 40; dark(g, [x - 20, -70, x + 2, -70, x + 4, 80, x + 1, 180, x + 4, 300, x - 20, 300], { len: [2, 9], w: 7 }); } dark(g, [-136, -70, -122, -70, -112, 60, -106, 170, -91, 300, -120, 300], { len: [6, 26], w: 9 }); dark(g, [-130, -70, 260, -70, 260, -2, 150, 8, 60, 0, -130, 10], { len: [5, 22], w: 9 });
      }, all());
      Q.face = form('0,-42 -28,-36 -41,-12 -38,16 -24,36 0,43 24,36 38,16 41,-12 28,-36', { w: [2.6, 6.6] }); Q.faceSh = shade('31,-60! 70,-60! 70,60! 19,60!');
      Q.crown = form('-38,4! -40,-24 -32,-42 -16,-46 -2,-39 14,-46 30,-41 37,-22 38,3!', { w: [2.4, 6] }); Q.hatHi = brush('-30,-20,1 -27,-35,4.4 -16,-40,1'); Q.brim = form('-60,4 -46,-4 0,-9 46,-5 61,3 44,12 0,15 -44,12', { w: [2.2, 5] });
      Q.tash = form('0,-6 -14,-11 -32,-3 -45,-11! -44,6 -27,14 -8,9 0,4 8,9 27,14 44,6 45,-11! 32,-3 14,-11', { w: [2.4, 3] }); Q.tashHi = brush('-11,-4,1 -25,1,4 -37,-1,1');
      // ---- the coat: small shoulders on top of small shoulders
      Q.coat = form('-20,98! -46,108 -56,132 -58,160 -80,182 -88,214 -86,252 -98,290! -40,299 10,293 54,299 99,288! 88,250 90,212 80,180 58,158 55,130 46,107 20,98!', { w: [3, 9], shade: 0.7 }); Q.coatSh = shade('38,90! 130,90! 130,320! 66,320!');
      Q.folds = merge(brush('-80,232,1 -62,238,5 -42,231,1'), brush('-70,286,1 -61,262,5 -49,244,1'));
      Q.lapL = form('-14,92! -44,84! -56,112 -44,138! -24,150! -4,128!', { w: [2.4, 6] }); Q.lapR = form('16,92! 46,82! 58,110 44,136! 24,150! 2,128!', { w: [2.4, 6] });
      Q.gap = form('-45,206! -28,180 0,173 28,180 45,204! 30,230 0,240 -28,232', { w: [2.6, 6.4] });
      Q.shoe = form('-30,2! -29,-13 -14,-19 0,-14 14,-22! 27,-20! 31,2! 0,5', { w: [2, 5.4] });
      Q.box = bake((g) => { brush('-21,-26,5 -20,-39,6 21,-40,6 21,-26,5').fill(g, NIGHT); cut(g, form('-41,-26! 40,-28! 42,26! -40,29!', { w: [2.4, 7] }), TEAL, (g) => quad(g, [27, -40, 60, -40, 60, 40, 22, 40], NIGHT)); form('-32,-15! 32,-17! 33,15! -31,17!', { w: [1.6, 4] }).draw(g, BONE, NIGHT); pen(g, 'BUSNESS', 0.6, 0.6, 11.6, -0.03, NIGHT, 'Thick'); }, [-52, -48, 54, 40]);
      Q.heap = form('-150,300! -140,262 -104,240 -84,214 -46,196 0,202 40,194 78,216 96,244 134,258 152,300! 0,312', { w: [3, 9] }); Q.heapSh = join(shade('96,180! 180,180! 180,330! 56,330!'), brush('-120,286,1 -84,268,6 -40,276,1'), brush('-60,226,1 -36,219,5 -10,229,1'));
    },
    draw(g, t, q, Q) {
      const u = q.u, deal = q.pick === 0, tell = q.pick === 1; g.save(); Q.back.draw(g); if (tell && u > 0.24) { caught(g, t, u, q, Q); g.restore(); return; }
      /* one of them has a cold. First it tickles, then it comes, and then somebody has to look as if nothing has happened */
      const c = (q.clock + 1.2) % 6.6, tick = smooth(3, 4.2, c) * (c < 4.3 ? q.still : 0), boom = c >= 4.3 ? (1 - part(c, 4.3, 4.72)) * q.still : 0, off = c >= 4.3 && c < 6.1 ? q.still : 0, up = off * hop(part(c, 4.3, 4.78)), hx = off ? smooth(4.3, 4.5, c) * (1 - smooth(5.75, 6.05, c)) * off : 0;
      const br = Math.sin(t * 1.7), sway = Math.sin(t * 0.9) * 0.018 + (tick ? Math.sin(t * 30) * 0.004 * tick : 0) - boom * 0.05, fat = 1 + tick * 0.09 - boom * 0.1 + br * 0.006, X = COATX;
      const shake = deal ? part(u, 0.24, 0.62) : 0, came = deal ? spring(u, 0.62, 0.22, 2.2) : 0, open = deal ? spring(u, 0.86, 0.26, 2.4) : 0, jerk = shake > 0 && shake < 1 ? Math.sin(shake * TAU * 2.5) : 0;
      quake(g, t, boom * 0.7);
      g.save(); g.translate(150 + Math.sin(t * 0.9) * 2, 0); truth(g, sway * 2 + Math.sin(t * 1.9) * 0.05 + boom * 0.24); g.restore(); g.translate(X, 314); g.scale(0.94, 0.94); g.translate(-X, -314);
      // there is something else in there. It is in a very good mood
      { const w = Math.sin(t * 11) * 0.5; for (const [k, c] of [[3.4, NIGHT], [0, BONE]]) line(g, [[X - 82, 284, 8 + k * 2], [X - 101, 276, 8 + k * 2], [X - 114 + w * 8, 258 + Math.abs(w) * 3, 6 + k * 2], [X - 118 + w * 24, 243 - k * 1.4, 1 + k]], c); }
      // two feet, in somebody's father's shoes
      for (const s of [-1, 1]) { line(g, [[X + s * 22, 278, 19], [X + s * 24, 304, 18]], NIGHT); line(g, [[X + s * 22, 278, 11], [X + s * 24, 302, 11]], BONE); at(g, X + s * 38, 312, s * 0.05, 1.08, () => { cut(g, Q.shoe, NIGHT, null, BONE); line(g, [[-24, -6, 0.8], [-20, -12, 3.4], [-10, -14, 0.8]], BONE); }, 1.08); }
      g.translate(X, 300); g.rotate(sway); g.translate(0, -300);
      // the coat, and who is in it
      at(g, 0, 296, 0, fat, () => { g.translate(0, -296); cut(g, Q.coat, CAMEL, (g) => { Q.coatSh.fill(g, NIGHT); Q.folds.fill(g, NIGHT); }); }, 1 - tick * 0.012 + boom * 0.03);
      // the arm with the lunch in it
      const ly = 236 + br * 1.2 - up * 8, lx = 118 + Math.sin(t * 0.9 - 0.8) * 3 + boom * 8; tube(g, [[42, 128 - up * 8, 40], [74, 162, 40], [lx - 6, 192 + br, 39]], CAMEL, { w: [2.8, 7], ink: NIGHT, inside: (g, s, N) => { F.combed(g, s, N, 0.2, NIGHT, 5); } }); Q.box.draw(g, lx, ly + 10); 
      // the back of a left hand, and four fingers down over the handle. The thumb is on the other side of it
      tube(g, [[lx - 3, ly - 44, 23], [lx - 1, ly - 33, 26]], BONE, { w: [1.8, 4], ink: NIGHT, blunt: 0.3 }); for (let i = 3; i >= 0; i--) { const x = lx + [-9.6, -3, 3.4, 9.4][i]; tube(g, [[x - 0.6, ly - 37, 6.8], [x, ly - 28, 7.4], [x, ly - 20.6 - [1, 0, 0, 2][i], 6.6]], BONE, { w: [1.3, 3], ink: NIGHT, root: 9 }); }
      quad(g, [lx - 29, ly - 58, lx + 18, ly - 59, lx + 20, ly - 37, lx - 27, ly - 35], NIGHT); quad(g, [lx - 25, ly - 54, lx + 14, ly - 55, lx + 16, ly - 41, lx - 23, ly - 39], CAMEL);
      const gz = 1 + tick * 0.12 + boom * 0.5 + open * 0.34; at(g, 0, 205, 0, gz, () => { g.translate(0, -205); cut(g, Q.gap, NIGHT, (g) => at(g, tick ? Math.sin(t * 34) * tick * 1.6 : Math.sin(t * 0.7) * 2, 204 - tick * 5 + boom * 6, 0, 0.98, () => legs(g, t, Q, { look: q.see(X, 200, [Math.sin(t * 0.6) * 0.4, 0.1]), squeeze: Math.max(tick, boom > 0 ? 1 : 0), wide: deal && !open ? 1 : 0, grin: open > 0.4 }))); });
      for (const [x, y] of [[3, 160], [2, 256], [2, 280]]) if (!(open && y < 170)) { dot(g, x + 0.8, y + 0.8, 7.6, 7.6, NIGHT); dot(g, x, y, 5.4, 5.4, SUN); for (const s of [-1, 1]) dot(g, x + s * 2, y, 1.4, 1.4, NIGHT); }
      // the top half
      const hy = 62 + br * 1.4 - up * 26, wide = Math.max(boom > 0.1 ? 1 : 0, deal && u > 0.6 ? 1 : 0, tell ? 1 : 0), down = tick > 0.25 || (off > 0.5 && c > 4.7 && c < 5.3);
      quad(g, [-20, 92 - up * 14, 22, 92 - up * 14, 26, 128, 0, 154, -24, 128], BONE); quad(g, [8, 90 - up * 14, 24, 90 - up * 14, 28, 128, 4, 154, 14, 120], NIGHT);
      at(g, 0, 104 - up * 14, Math.sin(t * 1.3) * 0.02 + boom * 0.7, 1, () => { quad(g, [-9, -4, 10, -5, 7, 7, 15, 38, 1, 50, -13, 38, -6, 7], NIGHT); quad(g, [-6, -1, 7, -2, 4.6, 6, -4, 6], TEAL); quad(g, [-3.6, 9, 4.6, 9, 11, 36, 1, 45, -9, 36], TEAL); line(g, [[-6, 22, 4], [7, 16, 4]], SUN); line(g, [[-8, 33, 4], [9, 26, 4]], SUN); });
      at(g, 0, hy, sway * 1.4 + (deal ? jerk * 0.05 : 0), 1, () => { g.translate(0, jerk * 4); boss(g, t, Q, { look: down ? [-0.05, 0.95] : deal && u > 0.6 ? [-0.9, 0.6] : q.see(X, 60, [Math.sin(t * 0.5) * 0.35, 0.1]), lid: wide || down ? 0.12 : 0.36, wide, brow: down ? 1 : 0, gulp: wide, bt: q.pick < 0 ? t : 1, pipe: boom < 0.1 && !(deal && u > 0.6), hat: up * 30, tash: [lerp(1, 5, hx), lerp(20, -26, hx) - up * 16, lerp(0.1, -0.24, hx) + up * 2.4] }); });
      cut(g, Q.lapL, CAMEL); cut(g, Q.lapR, CAMEL, (g) => quad(g, [44, 60, 80, 60, 80, 170, 20, 170], NIGHT));
      // bubbles. He has been told not to inhale
      if (!deal) for (let i = 0; i < 3; i++) { const k = (t * 0.3 + i / 3) % 1, r = 3 + k * (5 + i * 1.6), x = 50 + k * 26 + Math.sin(k * 7 + i) * 6, y = 54 - k * 56; if (k < 0.94) { ring(g, x, y, r, r, 4.6, NIGHT); ring(g, x, y, r, r, 2, BONE); dot(g, x - r * 0.4, y - r * 0.4, 1.6, 1.4, BONE); } else for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; line(g, [[x + Math.cos(a) * r, y + Math.sin(a) * r, 3], [x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 6), 0.6]], BONE); } }
      // the arm for doing business with
      const gone = deal && u > 0.62, sx = -92 + (gone ? 10 : 0), sy = (gone ? 216 : 176) + br * 1.6 + jerk * 9 + boom * -10, wag = gone ? Math.sin(t * 2.1) * 4 : 0; if (!gone) at(g, sx - 4, sy + 1, Math.PI + 0.14 + Math.sin(t * 1.2) * 0.05 - jerk * 0.05, 1, () => { g.scale(1, -1); const both = (part) => at(g, 58, 0, 0, -1, () => clasp(g, u, part), 1); if (deal) both('behind'); hand(g, 34 + tick * 3); if (deal) both('front'); });
      tube(g, [[-42, 128 - up * 8, 40], [-66, 158 + (gone ? 8 : 6), 41], [sx + wag, sy, 40]], CAMEL, { w: [2.8, 7], ink: NIGHT, blunt: 0.16, root: 26 }); at(g, sx + wag, sy, gone ? -1.1 : 0, 1, () => { dot(g, -2, 0.6, 9, 17, NIGHT); });
      // bless you
      if (boom) { at(g, -4, 218, 0, 1, () => { for (let i = 0; i < 11; i++) { const a = 1.2 + i * 0.19 + hash(i) * 0.1, d = 34 + (1 - boom) * (90 + (i % 3) * 34), r = (5 + (i * 3) % 5) * boom; drip(g, Math.cos(a) * d * 1.5, Math.sin(a) * d * 0.62, r, a, BONE, NIGHT); } }); for (const [a, l] of [[2.7, 40], [3, 52], [3.4, 40], [0.4, 40], [0.05, 50], [-0.3, 40]]) line(g, [[Math.cos(a) * 92, 205 + Math.sin(a) * 60, 1], [Math.cos(a) * (92 + l * 0.6), 205 + Math.sin(a) * (60 + l * 0.6), 7 * boom], [Math.cos(a) * (92 + l), 205 + Math.sin(a) * (60 + l), 1]], SUN); }
      // it was a pleasure
      if (open) at(g, 0, 258, Math.sin(t * 1.6) * 0.05, 1, () => { const z = 66 * open; bang(g, 0, 0, z * 0.78, 6, SUN, NIGHT, 12); if (z > 4) thing(g, q.item, 0, 0, z, t); });
      g.restore(); if (gone) yours(g, t, u, came);
    },
  });
  /* you, shaking on it. And then you are the one who is holding it */
  /* you take his hand with your left one. 0,0 is the middle of the mitten, its sleeve is on the right. Your fingers go behind it and come up from below, the thumb closes over it from the top */
  function clasp(g, u, part) {
    const inn = smooth(0.02, 0.22, u), S = 0.82, a = 0.36, x = (inn - 1) * 150, y = (1 - inn) * 60, w = [6, 84], X = x + (w[0] * Math.cos(a) - w[1] * Math.sin(a)) * S, Y = y + (w[0] * Math.sin(a) + w[1] * Math.cos(a)) * S;
    if (part === 'behind') BT.Hero.sleeve(g, [[X - 46, Y + 120, 62], [X - 16, Y + 56, 54], [X, Y, 42]], { start: 0, gap: 14 });
    at(g, x, y, a, S, () => F.hold.cup(g, YOU, { r: 19, wrist: w, part }));
  }
  /* and then you are the one who has it: upright, like anything else you hold in front of you. The thumb comes from the left, the finger tips from the far side */
  function yours(g, t, u, came) {
    const x = lerp(-178, -150, came), y = lerp(184, 206, came), a = lerp(-0.2, 0.17, came) + Math.sin(t * 2.1) * 0.04, S = 0.68, w = [-42, 62], X = x + (w[0] * Math.cos(a) - w[1] * Math.sin(a)) * S, Y = y + (w[0] * Math.sin(a) + w[1] * Math.cos(a)) * S;
    if (u < 0.7) bang(g, -120, 180, 62, 9, SUN, NIGHT, 11);
    BT.Hero.sleeve(g, [[X - 60, Y + 134, 64], [X - 26, Y + 62, 56], [X, Y, 44]], { start: 0, gap: 14 });
    at(g, x, y, a, S, () => F.hold.show(g, YOU, { r: 26, wrist: w }, (g) => { g.save(); g.scale(1.12 / S, 1.12 / S); g.rotate(-Math.PI / 2); g.translate(91, 0); g.scale(-1, 1); hand(g, 56); g.restore(); }));
  }
  function caught(g, t, u, q, Q) {
    const X = COATX, run = part(u, 0.24, 1.6), fall = inCubic(part(u, 0.84, 1.04)), flat = u > 1.04, look = smooth(0.5, 0.62, u);
    { const x = lerp(X + 20, Math.min(172, q.half - 46), outCubic(part(u, 0.24, 0.8))), y = lerp(208, 202, part(u, 0.3, 1)), z = lerp(1.04, 0.86, part(u, 0.3, 1)), b = Math.abs(Math.sin(t * 13)) * 9, sx = x + 24;
      // running takes no time at all if you leave the talking part behind
      for (let i = 0; i < 4; i++) { const k = (t * 2.2 + i / 4) % 1; dot(g, x - 40 - k * 50, y + 70 * z - k * 16, (4 + k * 12) * (1 - k) + 3, (4 + k * 10) * (1 - k) + 3, NIGHT); dot(g, x - 40 - k * 50, y + 70 * z - k * 16, (4 + k * 12) * (1 - k), (4 + k * 10) * (1 - k), BONE); }
      at(g, x, y - b, 0.16, z, () => { for (let i = 0; i < 5; i++) { const a = t * 17 + i / 5 * TAU; line(g, [[0, 58, 13], [Math.cos(a) * 14, 66 + Math.sin(a) * 9, 13], [Math.cos(a) * 25, 74 + Math.sin(a) * 15, 13]], NIGHT); at(g, Math.cos(a) * 28, 76 + Math.sin(a) * 16, a * 0.2, 1, () => { dot(g, 0, 0, 12, 8, NIGHT); dot(g, -1, -1, 8, 4.6, BONE); }); }
        blot2(g, [-30, 30, -30, 60, -22, 70, 20, 70, 32, 62, 28, 30], NIGHT); blot2(g, [-26, 30, -26, 58, -20, 66, 10, 66, 16, 50, 14, 30], SUN); for (const s of [-1, 1]) { const w = Math.sin(t * 26 + s) * 6; line(g, [[s * 24, 38, 15], [s * 44, 26 + w, 14], [s * 52, 6 + w, 13]], NIGHT); line(g, [[s * 24, 38, 8], [s * 44, 26 + w, 8], [s * 52, 6 + w, 8]], BONE); }
        for (const s of [-1, 1]) dot(g, s * 34, -24, 13, 13, NIGHT); dot(g, 0, 0, 43, 38, NIGHT); g.save(); g.beginPath(); g.ellipse(0, 0, 39, 34, 0, 0, TAU); g.clip(); g.translate(0, -2); legs(g, t, Q, { look: [0.7, 0], squeeze: 0, wide: 1, grin: true }); g.restore(); }); }
    g.translate(X, 314); g.scale(0.94, 0.94); g.translate(-X, -314);
    // the shoes were never going to come along
    if (!flat) for (const s of [-1, 1]) at(g, X + s * 38, 312, s * 0.05, 1.08, () => { cut(g, Q.shoe, NIGHT, null, BONE); dot(g, -s * 4, -15, 11, 4, HOT); line(g, [[-24, -6, 0.8], [-20, -12, 3.4], [-10, -14, 0.8]], BONE); });
    if (!flat) at(g, X, -4 + fall * 130 + (u < 0.5 ? -hop(part(u, 0.24, 0.5)) * 6 : 0), 0, 1, () => { // nobody has told the top half
      const fl = Math.sin(t * 9) * 3, sq = 1 - part(u, 0.24, 0.4) * 0.3; at(g, 0, 130, 0, sq, () => { g.translate(0, -130); for (const s of [-1, 1]) tube(g, [[s * 42, 128, 40], [s * (76 + fall * 26), 140 - look * 26 - fall * 40, 40], [s * (118 + fall * 20), 126 - look * 60 + fl * s - fall * 40, 38]], CAMEL, { w: [2.8, 7], ink: NIGHT, blunt: 0.2 }); cut(g, Q.coat, CAMEL, (g) => { Q.coatSh.fill(g, NIGHT); Q.folds.fill(g, NIGHT); }); cut(g, Q.gap, NIGHT); }, 1 + fall * 0.1);
      at(g, 0, 62, 0, 1, () => boss(g, t, Q, { look: [0, lerp(-0.1, 1, look)], lid: 0, wide: 1, brow: 1, gulp: 1, bt: 1, pipe: false, hat: fall * 40, tash: [1, 20 - fall * 30, 0.1] })); cut(g, Q.lapL, CAMEL); cut(g, Q.lapR, CAMEL); });
    else { const k = u - 1.04, b = spring(k, 0, 0.26, 2.6), br = Math.sin(t * 1.6); at(g, X - 4, 302, 0, 2 - b, () => { g.translate(0, -302); for (const s of [-1, 1]) tube(g, [[s * 90, 262, 44], [s * 130, 280, 42], [s * 158, 290, 38]], CAMEL, { w: [2.8, 7], ink: NIGHT, blunt: 0.2 });
      at(g, 0, 168 + br * 1.4, 0.03 + br * 0.01, 1.2, () => boss(g, t, Q, { look: q.see(X, 200, [Math.sin(t * 0.7) * 0.4, 0]), lid: 0.42, wide: 0, brow: 1, gulp: 0, bt: t, pipe: false, hat: -4, bare: true })); cut(g, Q.heap, CAMEL, (g) => Q.heapSh.fill(g, NIGHT)); }, b);
      // a mustache is always the last to leave
      const f = part(u, 1.06, 1.6), my = lerp(20, 197, f), mx = X - 4 + Math.sin(f * 9) * 34 * (1 - f); at(g, mx, my, Math.sin(f * 9 + 1) * 0.4 * (1 - f) + 0.08, 1.2, () => mustache(g, Q, [0, 0, 0]));
      const N = 6; for (let i = 0; i < N; i++) { const h = part(u, 1.04 + i * 0.02, 1.34 + i * 0.03), x = X + (i - 2.5) * 46 * h + 10, y = lerp(230, 292 - (i % 2) * 14, h) - hop(h) * 90; if (h > 0) sweet(g, x, y, 9, i * 1.3 + h * 5); } if (k < 0.08) bang(g, X, 280, 120, 5, BONE, null, 13); }
  }

  // ============================================================ A SECOND GRADER IS CRYING. Her lunch is on the other stairs
  const WET = '#3fd3ee', HERX = 62;
  /* one fountain. s side, f 0..1 how hard. x, y lies on the line that her closed eye is, and the eye is painted over it: it comes out from between the lids, as wide as the outer half of them */
  function fountain(g, t, x, y, s, f, seed) {
    if (f < 0.03) return; const P = [], reach = 34 + f * 70, high = 20 + f * 56; for (let i = 0; i < 10; i++) { const k = i / 9; P.push([x + s * (reach * k * 1.25), y - high * hop(Math.min(1, k * 0.62)) * 0.9 + k * k * 150 * (0.62 + f * 0.38), (9 + k * 15 + Math.sin(t * 17 - i * 1.7 + seed) * 2.4) * (0.4 + f * 0.6)]); } P[0][2] = 13 * (0.5 + f * 0.5); P[1][2] = Math.max(P[1][2], 10.6 * (0.4 + f * 0.6));
    line(g, P.map(([a, b, w]) => [a + 0.6, b + 0.6, w + 7]), NIGHT); line(g, P, WET); line(g, P.slice(0, 8).map(([a, b, w], i) => [a - s * w * 0.2, b - w * 0.16, i % 7 ? w * 0.24 : 0.6]), BONE);
    { const [a, b, w] = P[9]; for (const [k, c] of [[3.4, NIGHT], [0, BONE]]) for (let i = 0; i < 5; i++) dot(g, a + (i - 2) * w * 0.42, b + 2 + Math.abs(i - 2) * 1.6 - Math.abs(Math.sin(t * 11 + i * 2)) * 5, w * (0.3 - Math.abs(i - 2) * 0.05) + k, w * (0.3 - Math.abs(i - 2) * 0.05) + k, c); }
    for (let i = 0; i < 4; i++) { const k = (t * 1.5 + i / 4 + seed * 0.13) % 1, a = reach * k * (1.4 + (i % 2) * 0.36); drip(g, x + s * a, y - high * hop(Math.min(1, k * 0.62)) * (1.24 + (i % 3) * 0.12) + k * k * 130, (4.4 + (i % 2) * 1.6) * f * smooth(0.06, 0.2, k), Math.PI / 2 - s * (0.9 - k), WET, NIGHT); }
  }
  /* 0,0 is the middle of her face. o: wet [how hard, 0..1] the fountains, cry 0..1, peek 0..1 one eye, look, wide both eyes, chew 0..1, smile */
  function girl(g, t, Q, o) {
    const wob = o.cry * Math.sin(t * 31) * 1.2; for (const s of [-1, 1]) at(g, s * 47, -26, s * (0.3 + Math.sin(t * 2.1 + s) * 0.05 + o.cry * Math.sin(t * 23 + s) * 0.05), 1, () => { g.scale(s, 1); Q.bun.draw(g, NIGHT, NIGHT); Q.bunHi.fill(g, BONE); dot(g, 1, 6, 10.6, 9.6, NIGHT); dot(g, 0.6, 5.4, 7.4, 6.4, HOT); });
    dot(g, 0, -8, 59, 55, NIGHT); cut(g, Q.gface, BONE, (g) => { Q.gfaceSh.fill(g, NIGHT); }); Q.fringe.fill(g, NIGHT); line(g, [[-30, -45, 1], [-14, -51, 5], [4, -52, 1]], BONE);
    for (const s of [-1, 1]) fountain(g, t, s * 29, -6, s, o.wet || 0, s * 3);
    for (const s of [-1, 1]) { const x = s * 22, y = -3, open = o.wide || (s < 0 && o.peek > 0.1); if (open) { peep(g, s, { x, y, r: o.wide ? 14.6 : 13.6, look: o.look, pupil: o.wide ? 0.66 : 0.44, lid: o.wide ? blink(t, 3.3, 1) : 1 - o.peek * 0.86, low: o.wide ? 0 : 0.2 }, { lid: BONE, rim: 3.4 }); if (o.wide) dot(g, x - 5, y - 6, 3.4, 3.4, BONE); } else { line(g, [[x - 15, y + 5, 2], [x, y - 6, 7], [x + 15, y + 5, 2]], NIGHT); if (s < 0) for (const d of [-1, 1]) line(g, [[x - 16, y + d * 3, 3.4], [x - 24, y + d * 7 - 1, 1]], NIGHT); }
      line(g, [[s * 9, -22 + (o.wide ? -4 : 3) - o.cry * 4, 5.6], [s * 21, -25 - (o.wide ? 4 : 0), 5], [s * 34, -19 + o.cry * 3, 1.4]], NIGHT); }
    dot(g, 0, 9, 5, 3.6, NIGHT); dot(g, -0.6, 8.4, 3, 2, HOT); for (const s of [-1, 1]) dot(g, s * 36, 13, 7.6, 4.6, HOT, s * -0.2);
    if (o.chew) { const b = 1 + Math.sin(t * 9) * 0.06; dot(g, 34, 21, 15.6 * b, 13.4, NIGHT); dot(g, 33, 20, 12.4 * b, 10.4, BONE); line(g, [[-10, 24 + Math.sin(t * 9) * 1.4, 1.6], [4, 27, 4], [17, 24, 1.6]], NIGHT); }
    else if (o.cry > 0.12) { const m = 0.56 + o.cry * 0.44; at(g, wob, 16, 0, 1, () => { g.fillStyle = NIGHT; g.beginPath(); g.moveTo(-27 * m, 2); g.quadraticCurveTo(0, -10 * m, 27 * m, 2); g.quadraticCurveTo(31 * m, 33 * m, 0, 34 * m); g.quadraticCurveTo(-31 * m, 33 * m, -27 * m, 2); g.fill(); g.save(); g.clip(); dot(g, wob * 1.6, 30 * m, 17 * m, 12 * m + Math.sin(t * 27) * 1.6, HOT); line(g, [[wob, 22 * m, 1], [wob, 34 * m, 3]], NIGHT); quad(g, [-19 * m, -10, -7 * m, -10, -7.6 * m, 5.4 * m, -17 * m, 5.6 * m], BONE); quad(g, [7 * m, -10, 19 * m, -10, 17 * m, 5.6 * m, 7.6 * m, 5.4 * m], BONE); g.restore(); }); }
    else if (o.smile) at(g, 0, 18, 0, 1, () => { g.fillStyle = NIGHT; g.beginPath(); g.moveTo(-24, -2); g.quadraticCurveTo(0, 8, 24, -2); g.quadraticCurveTo(18, 23, 0, 23); g.quadraticCurveTo(-18, 23, -24, -2); g.fill(); quad(g, [-16, 3, -5, 5.4, -5, 12, -13, 11], BONE); quad(g, [5, 5.4, 16, 3, 13, 11, 5, 12], BONE); dot(g, 0, 18.4, 7, 3, HOT); });
    else line(g, [[-9, 25, 1], [0, 22, 4], [9, 25, 1]], NIGHT);
  }
  /* it has seen the weather report. 0,0 at its feet. up: is the umbrella needed */
  function mouse(g, t, look, up, wet) {
    const b = Math.sin(t * 2.3) * 0.8; line(g, [[-8, -4, 4], [-24, -2, 3.4], [-30, -14, 2.4], [-24, -20, 1]], NIGHT); blot2(g, [-14, 1, -15, -22, 0, -30, 15, -22, 14, 1], NIGHT); blot2(g, [-6, 0, -7, -14, 0, -18, 7, -14, 6, 0], BONE);
    for (const s of [-1, 1]) { dot(g, s * 13, -46 + b, 11, 11, NIGHT); dot(g, s * 13, -46 + b, 6.4, 6.4, HOT); } dot(g, 0, -33 + b, 16.4, 14, NIGHT); for (const s of [-1, 1]) peep(g, s, { x: s * 6.6, y: -36 + b, r: 5.4, look, pupil: 0.46, lid: Math.max(0.34, blink(t, 4.3, s < 0 ? 0 : 0.02)), ang: 0.16 }, { rim: 0, lid: NIGHT, white: SUN }); dot(g, 0, -27 + b, 3.4, 2.6, HOT); for (const s of [-1, 1]) line(g, [[s * 6, -25 + b, 3], [s * 23, -28 + b, 1]], BONE);
    at(g, 13, -14, lerp(-0.9, -0.14 + wet * Math.sin(t * 29) * 0.03, up), 1, () => { at(g, 0, 0, 0, 0.8, () => mite(g, BONE, NIGHT, (g) => { line(g, [[0, 22, 8.4], [0, -65, 8.4]], NIGHT); line(g, [[0, 19, 3.8], [0, -65, 3.8]], BONE); })); const w = lerp(9, 42, up); g.translate(0, -48); g.fillStyle = NIGHT; g.beginPath(); g.moveTo(-w - 3, 4); g.quadraticCurveTo(-w, -34, 0, -37); g.quadraticCurveTo(w, -34, w + 3, 4); g.closePath(); g.fill(); for (let i = -2; i < 2; i++) { const a = i / 2 * w, c = (i + 1) / 2 * w; g.fillStyle = i % 2 ? HOT : BONE; g.beginPath(); g.moveTo(a + 1, 0); g.quadraticCurveTo(a * 0.9, -26, 0, -33); g.quadraticCurveTo(c * 0.9, -26, c - 1, 0); g.quadraticCurveTo((a + c) / 2, -7, a + 1, 0); g.fill(); } line(g, [[0, -34, 4], [0, -43, 3]], NIGHT); });
  }
  scene('secondgrader', {
    picks: ['give', 'walk'], dur: [1.5, 1.5], eye: (q) => (q.pick === 1 ? lerp(118, 178, smooth(0.5, 0.52, q.u)) : 118),
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = NIGHT; g.fillRect(-260, -50, 520, 420);
        // the stairs, and the other stairs. A light somewhere on the left
        for (let i = 1; i < 6; i++) { const y = 36 + i * 50, x = -74 + i * 2, X = -58 + i * 2, z = 128 - i * 10; quad(g, [-250, y + 4, x - 18 - i * 7, y + 4, x - 10 - i * 7, y + 36, -250, y + 36], TEAL); dark(g, [x - 30 - i * 7, y + 4, x + 20, y + 4, x + 20, y + 36, x - 22 - i * 7, y + 36], { len: [4, 15], w: 7 }); quad(g, [-250, y - 11, x, y - 11, x, y + 2, -250, y + 2], BONE);
          quad(g, [X, y + 4, z + 12, y + 4, z + 22, y + 36, X, y + 36], TEAL); dark(g, [z + 2, y + 4, 260, y + 4, 260, y + 36, z + 12, y + 36], { len: [4, 15], w: 7 }); if (i > 1) quad(g, [X, y - 11, z - 3, y - 11, z, y + 2, X, y + 2], BONE); quad(g, i > 1 ? [z + 3, y - 11, 250, y - 11, 250, y + 2, z + 6, y + 2] : [X, y - 11, 250, y - 11, 250, y + 2, X, y + 2], TEAL); }
        quad(g, [-58, 34, 250, 34, 250, 72, -56, 72], TEAL); dark(g, [138, 30, 260, 30, 260, 78, 148, 78, 136, 56], { len: [6, 24], w: 7 }); fall(g, -24, 170, 150, 138, [[1, 0.28], [1.34, 0.4]]);
        // the floor above: a rail, and the lamp that is meant to hang over the stairs
        for (let i = 0; i < 9; i++) quad(g, [-214 + i * 52, -24, -210 + i * 52, -24, -210 + i * 52, 22, -214 + i * 52, 22], GLOOM); quad(g, [-250, -2, 250, -8, 250, -2, -250, 4], GLOOM); dark(g, [-260, -60, 260, -60, 260, 26, 120, 40, -20, 32, -140, 42, -260, 34], { len: [6, 22], w: 9 });
        // the rail between here and there
        cut(g, form('-86,34! -62,34! -56,350! -92,350!', { w: [2.4, 6] }), HOT, (g) => quad(g, [-70, 20, -40, 20, -40, 360, -72, 360], NIGHT)); orb(g, -74, 19, 17, HOT, 5); dot(g, -80, 12, 4, 3, BONE, -0.6);
        // lunch. It went down one step at a time
        at(g, -150, 67, -0.5, 1, () => { form('-26,-17! 26,-17! 27,17! -27,17!', { w: [2.2, 6] }).draw(g, SUN, NIGHT); quad(g, [-26, -3, 27, -3, 27, 3, -26, 3], NIGHT); brush('-9,-18,4.4 -8,-28,5 8,-28,5 9,-18,4.4').fill(g, NIGHT); dot(g, 0, 0, 5, 5, NIGHT); dot(g, 0, 0, 2.6, 2.6, BONE); });
        for (const [x, y, a] of [[-196, 128, 0.1], [-130, 176, -2.9]]) at(g, x, y, a, 1, () => { form('-19,8! -17,-9 0,-15 17,-9 20,8!', { w: [2, 5] }).draw(g, BONE, NIGHT); brush('-20,2,2 -6,5,6 8,1,6 20,3,2').fill(g, HOT); });
        at(g, -122, 119, 0, 1, () => { dot(g, 1, 1, 13, 12.4, NIGHT); dot(g, 0, 0, 10, 9.4, HOT); dot(g, -3.6, -3, 2.4, 2, BONE); line(g, [[0, -9, 3.6], [4, -17, 3]], NIGHT); });
        // spaghetti day
        for (const [x, l, d] of [[-212, 34, -5], [-201, 58, 5], [-190, 44, -5], [-179, 62, 5], [-168, 36, 6]]) { const q = [[x, 216], [x + d, 232], [x - d, 230 + l * 0.6], [x + d * 0.6, 230 + l]]; for (const [w, c] of [[9, NIGHT], [4, BONE]]) line(g, q.map(([a, b]) => [a, b, w]), c); } blot('-226,226! -214,204 -190,198 -166,204 -154,226!').fill(g, NIGHT); blot('-219,221! -208,208 -190,203 -172,208 -161,221!').fill(g, HOT);
      }, all());
      Q.gface = form('0,-46 -34,-42 -51,-14 -50,16 -34,42 0,51 34,42 50,16 51,-14 34,-42', { w: [2.8, 7] }); Q.gfaceSh = shade('42,-60! 80,-60! 80,80! -10,80! 38,28');
      Q.fringe = blot('-58,2! -60,-34 -36,-60 0,-64 38,-60 60,-32 57,4! 48,-14 42,-28! 34,-20 26,-32! 12,-22 4,-34! -8,-23 -20,-34! -30,-20 -40,-28! -48,-12');
      Q.bun = form('-6,2! 6,-16 24,-22 36,-10 34,10 46,22! 26,28 8,22 -4,14!', { w: [2, 5] }); Q.bunHi = brush('12,-9,1 24,-13,4 29,-2,1');
      Q.dress = form('-24,42! -40,62 -58,110! -30,120 0,116 30,121 60,110! 42,62 24,42! 0,50', { w: [2.8, 7] }); Q.dressSh = join(shade('26,30! 80,30! 80,140! 22,140!'), brush('-4,72,1 -8,90,4 -3,110,1'));
      Q.boot = form('-16,12! -17,-6 -8,-15 7,-15 17,-5 17,12!', { w: [2, 5.4] });
      Q.star = form('0,-34! 10,-12 34,-10! 16,7 22,31! 0,19 -22,31! -16,7 -34,-10! -10,-12', { w: [1.8, 4.6] });
    },
    draw(g, t, q, Q) {
      const u = q.u, give = q.pick === 0, walk = q.pick === 1; g.save(); if (walk && u > 0.52) { nobody(g, t, u, q, Q); g.restore(); return; } Q.back.draw(g);
      /* she stops to see whether it is working */
      const c = (q.clock + 1.4) % 7, held = smooth(3.6, 3.75, c) * (1 - smooth(5.3, 5.36, c)), hush = held * q.still, wah = c > 5.3 ? (1 - part(c, 5.4, 6.6)) * q.still : 0, stop = give ? Math.max(held, smooth(0.2, 0.3, u)) : hush, cry = (1 - stop) * (0.72 + wah * 0.28 + Math.sin(t * 2.2) * 0.05), peek = smooth(3.85, 4.1, c) * (1 - smooth(5.1, 5.25, c)) * q.still, y0 = 104 - wah * 5 * (0.5 + 0.5 * Math.sin(t * 26)) + Math.sin(t * 2.2) * 1.4, got = give && u > 0.34, out = give ? spring(u, 0.86, 0.3, 2) : 0, gz = give ? part(u, 0.02, 0.3) : 0;
      quake(g, t, wah > 0.7 ? (wah - 0.7) * 1.4 : 0);
      // what has come out of her so far
      { const w = 40 + Math.sin(t * 3) * 3; for (const [k, col] of [[5, NIGHT], [0, WET]]) { g.fillStyle = col; g.beginPath(); g.moveTo(HERX - 34 - k, 206); for (let i = 0; i < 4; i++) { const y = 224 + i * 50; g.lineTo(HERX - w - i * 9 - k - Math.sin(t * 5 + i) * 2, y); g.lineTo(HERX - w - i * 9 - 5 - k, y + 38); g.lineTo(HERX - w - i * 9 - 17 - k, y + 48); } for (let i = 3; i >= 0; i--) { const y = 224 + i * 50; g.lineTo(HERX + w + i * 9 + 17 + k, y + 48); g.lineTo(HERX + w + i * 9 + 5 + k, y + 38); g.lineTo(HERX + w + i * 9 + k + Math.sin(t * 5 + i * 2) * 2, y); } g.lineTo(HERX + 34 + k, 206); g.closePath(); g.fill(); }
        for (let i = 0; i < 9; i++) { const k = (t * 0.7 + i * 0.37) % 1, x = HERX + ((i * 29) % 84) - 42, y = 224 + k * 104; line(g, [[x, y, 0.8], [x + 1, y + 11, 3.6], [x, y + 22, 0.8]], i % 3 ? BONE : TEAL); } for (const y of [224, 274]) line(g, [[HERX - w - 12, y - 4, 1], [HERX, y - 2, 4], [HERX + w + 12, y - 4, 1]], BONE); }
      // sitting
      at(g, HERX, 104, 0, 1, () => { for (const s of [-1, 1]) { tube(g, [[s * 18, 104, 25], [s * 25, 118, 23], [s * 24, 142, 20]], BONE, { w: [2.2, 5.6], ink: NIGHT }); line(g, [[s * 24 - 10, 134, 5], [s * 24 + 10, 133, 5]], HOT); at(g, s * 27, 156 + (cry > 0.3 ? Math.max(0, Math.sin(t * 13 + s)) * -5 : 0), s * -0.1, 1, () => cut(g, Q.boot, HOT, (g) => { quad(g, [-20, 5, 20, 5, 20, 14, -20, 14], BONE); if (s > 0) quad(g, [4, -20, 20, -20, 20, 14, 7, 14], NIGHT); })); }
        cut(g, Q.dress, SUN, (g) => { Q.dressSh.fill(g, NIGHT); for (const [x, y] of [[-34, 84], [-10, 98], [-14, 70], [-44, 104], [10, 104]]) dot(g, x, y, 4.4, 4.4, HOT); }); });
      const arm = (s, hx, hy) => { tube(g, [[HERX + s * 30, 160, 23], [HERX + s * 47, 180, 21], [hx, hy, 17]], BONE, { w: [2.2, 5.6], ink: NIGHT }); tube(g, [[HERX + s * 24, 152, 26], [HERX + s * 38, 167, 27]], SUN, { w: [2, 5], ink: NIGHT, blunt: 0.4 }); };
      const beat = cry > 0.3 ? Math.sin(t * 13) * 5 : 0; if (!(out > 0.05)) { arm(-1, HERX - 26, 207 + beat); dot(g, HERX - 24, 207 + beat, 13, 12, NIGHT); dot(g, HERX - 24.6, 206 + beat, 9.8, 9, BONE); } arm(1, HERX + 26, 207 - beat); dot(g, HERX + 25, 207 - beat, 13, 12, NIGHT); dot(g, HERX + 24.4, 206 - beat, 9.8, 9, BONE);
      at(g, HERX, y0, Math.sin(t * 1.1) * 0.03 + cry * Math.sin(t * 15) * 0.012 - (got ? 0.06 : 0), 1 + wah * 0.05, () => girl(g, t, Q, { wet: give && u > 0.3 ? 0 : cry * (0.86 + wah * 0.4), cry: give ? cry * (1 - stop) : cry, peek, look: give ? (out > 0.3 ? [-0.1, 0.12] : [-0.4, 0.3]) : q.see(HERX - 22, 104, [-0.55, 0.3]), wide: give && u > 0.22, chew: got && u < 1.06 ? 1 : 0, smile: u > 1.06 }));
      // the last one. It swells where the fountain was, under her eye, runs down her cheek and is gone at her chin
      { const k = (t * 0.6) % 1, run = part(k, 0.3, 1), wet = give ? stop * (1 - smooth(0.8, 1, u)) : hush; if (wet > 0.05) drip(g, HERX + 30 + run * 3, y0 + (give && u > 0.22 ? 11 : 4) + run * run * 30, 5.4 * smooth(0, 0.3, k) * (1 - smooth(0.86, 1, k)) * wet, Math.PI / 2, WET, NIGHT); }
      at(g, -34, 223, 0, 1.2, () => mouse(g, t, stop > 0.5 ? [0.75, -0.5] : q.see(-22, 190, [-0.5, 0.1]), Math.min(lerp(1, 0.62, hush), give ? 1 - spring(u, 1, 0.3, 1.4) : 1), cry));
      if (wah > 0.4 && !q.calm) for (const [a, l] of [[-2.5, 26], [-2, 32], [-1.57, 26], [-1.1, 32], [-0.6, 26]]) line(g, [[HERX + Math.cos(a) * 84, y0 + Math.sin(a) * 76, 1], [HERX + Math.cos(a) * (84 + l * 0.6), y0 + Math.sin(a) * (76 + l * 0.6), 6], [HERX + Math.cos(a) * (84 + l), y0 + Math.sin(a) * (76 + l), 1]], WET);
      // open wide
      if (give && u < 0.36) { const k = outCubic(gz); sweet(g, lerp(-150, HERX, k), lerp(330, y0 + 26, k) - hop(k) * 40, lerp(30, 9, k), t * 9); } if (give && u > 0.33 && u < 0.42) bang(g, HERX, y0 + 24, 36, 4, SUN, NIGHT, 9);
      // the one she was saving
      if (out > 0.02) { const x = lerp(HERX - 30, -52, out), y = lerp(200, 118, out) + Math.sin(t * 1.7) * 2; tube(g, [[HERX - 30, 160, 23], [HERX - 55, 188, 22], [x + 26, y + 58, 18]], BONE, { w: [2.2, 5.6], ink: NIGHT }); tube(g, [[HERX - 24, 152, 26], [HERX - 42, 170, 27]], SUN, { w: [2, 5], ink: NIGHT, blunt: 0.4 });
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.2 + Math.sin(t * 0.8) * 0.12, r = 80 * out; if (Math.cos(a) < 0.5) line(g, [[x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, 1], [x + Math.cos(a) * r, y + Math.sin(a) * r, 6], [x + Math.cos(a) * r * 1.24, y + Math.sin(a) * r * 1.24, 1]], i % 2 ? BONE : SUN); }
        /* the very one you are going to get */
        if (q.item && BT.Stickers && BT.Stickers.ART[q.item]) at(g, x, y - 6, -0.1 + Math.sin(t * 1.7) * 0.06, 1, () => BT.Stickers.draw(g, q.item, 0, 0, 142 * out, { t, shadow: false })); else
        at(g, x, y, -0.16 + Math.sin(t * 1.7) * 0.07, out * 1.3, () => { g.save(); g.scale(1.6, 1.6); Q.star.draw(g, BONE, NIGHT); g.restore(); Q.star.draw(g, SUN, NIGHT); Q.star.within(g, (g) => blot2(g, [12, -40, 50, -40, 50, 50, -4, 50, 12, 20, 16, 0], NIGHT)); for (const s of [-1, 1]) { dot(g, s * 7 - 2, -2, 3.6, 5, NIGHT); dot(g, s * 7 - 3, -4, 1.2, 1.6, BONE); } line(g, [[-10, 6, 1], [-2, 12, 3.4], [7, 6, 1]], NIGHT); });
        // her right hand, its back to us: four fingers on this side of it, the thumb on hers
        at(g, x + 14, y + 47, -0.72, 1, () => { tube(g, [[2, 22, 17], [1, 9, 20], [0, 2, 19.6]], BONE, { w: [1.8, 4.4], ink: NIGHT, root: 9, blunt: 0.6 }); for (let i = 3; i >= 0; i--) { const X = [-7.4, -2.4, 2.6, 7.2][i]; tube(g, [[X * 0.7, 5, 6.4], [X, -8, 6.8], [X * 1.04 - 0.6, -18 - [0, 2.6, 1, -3.4][i], 5.4]], BONE, { w: [1.3, 3], ink: NIGHT, root: 9 }); } }); }
      if (walk) { const k = smooth(0.1, 0.5, u); lids(g, -30 + 200 * k, -30 + 220 * k, 350 - 184 * k, 350 - 164 * k); }
      g.restore();
    },
  });
  /* nobody saw */
  function nobody(g, t, u, q, Q) {
    const k = u - 0.52, op = smooth(0, 0.2, k); g.fillStyle = NIGHT; g.fillRect(-260, -50, 520, 460);
    // a long way back there
    quad(g, [-46, -30, -14, -30, 74, 108, -122, 108], TEAL); for (let i = 0; i < 3; i++) quad(g, [-90 - i * 16, 84 + i * 14, 38 + i * 16, 84 + i * 14, 40 + i * 16, 90 + i * 14, -92 - i * 16, 90 + i * 14], BONE);
    for (const [d, c] of [[4, NIGHT], [0, WET]]) blot2(g, [-40 - d, 82, -48 - d, 100, -40 - d, 124, -74 - d, 150, -60 - d, 190, -150 - d, 300, -160 - d, 360, 130 + d, 360, 90 + d, 280, 10 + d, 200, 22 + d, 150, -14 + d, 122, -14 + d, 82], c); for (let i = 0; i < 7; i++) { const a = (t * 0.34 + i / 7) % 1, y = 92 + a * a * 220, w = 6 + a * 26; line(g, [[-32 + Math.sin(i * 3) * a * 54 - w, y, 0.8], [-32 + Math.sin(i * 3) * a * 54, y + 3, 1 + a * 5], [-32 + Math.sin(i * 3) * a * 54 + w, y, 0.8]], i % 2 ? BONE : TEAL); }
    at(g, -30, 50, 0, 0.36, () => { cut(g, Q.dress, SUN, (g) => Q.dressSh.fill(g, NIGHT)); girl(g, t, Q, { wet: 0.8, cry: 0.8, peek: 0, look: [0, 0], wide: 0, chew: 0, smile: 0 }); });
    // your hand, and what is in it
    const h = spring(k, 0.06, 0.34, 1.5), y = lerp(400, 214, h) + Math.sin(t * 1.3) * 2; at(g, -10, y, -0.04, 1.1, () => { 
      // a right hand, the palm up. It is not quite flat, or it would all roll off
      at(g, 0, 56, 0, -2.1, () => F.hand(g, { curl: [0.14, 0.1, 0.13, 0.2], spread: 0.9, thumb: -0.95, tuck: 0.24, lean: 0 }, YOU, { long: 0.84, shade: false }), 1.42); tube(g, [[-2, 52, 72], [2, 80, 66], [6, 110, 60]], BONE, { w: [2.6, 7], ink: NIGHT, root: 21 }); BT.Hero.sleeve(g, [[22, 210, 96], [13, 140, 86], [7, 93, 76]], { w: [3, 9], blunt: 0.2, start: 0 });
      // you did
      const lit = [[-40, 6, 0], [-2, -14, 1], [35, 4, 2], [-22, 43, 3], [21, 42, 4]]; for (const [x, yy, i] of lit) { const wake = part(k, 0.5 + i * 0.07, 0.6 + i * 0.07); at(g, x, yy, 0, 1, () => { if (wake < 0.5) sweet(g, 0, 0, 16, 0.4 + i); else { at(g, 0, 0, [2.7, 1.57, 0.4, 2.2, 0.9][i], 1.5, () => { for (const s of [-1, 1]) { quad(g, [s * 7, 0, s * 20, -9, s * 16.4, 0, s * 20, 9], NIGHT); quad(g, [s * 8, 0, s * 17, -5.6, s * 14, 0, s * 17, 5.6], HOT); } }); peep(g, i % 2 ? 1 : -1, { x: 0, y: 0, r: 15, look: q.see(x - 10, y + yy, [Math.sin(t * 0.6) * 0.1, -0.05]), pupil: 0.27, lid: Math.max(1 - (wake - 0.5) * 2, 0.12, blink(t, 3.6 + i * 0.3, i * 1.3)) }, { iris: HOT, lid: HOT, rim: 3.4 }); } }); } });
    if (op < 1) lids(g, 170 - 210 * op, 190 - 230 * op, 166 + 204 * op, 186 + 204 * op);
  }

  // ============================================================ THE TIME CAPSULE. The class of 1974 has not gone anywhere
  const MINT = '#86efc4';
  /* two of the eyes in the box, and the hair that goes with them. i which of them, up 0..1 how far he has come */
  function pal(g, t, i, up, look, wide) {
    if (i === 0) { dot(g, 0, -12, 46, 42, NIGHT); for (let k = 0; k < 11; k++) { const a = -Math.PI + k / 10 * Math.PI; dot(g, Math.cos(a) * 41, -14 + Math.sin(a) * 38, 11, 11, NIGHT); } line(g, [[-36, -34, 1], [-22, -47, 4.4], [-4, -52, 1]], BONE); dot(g, 0, 4, 28, 27, NIGHT); dot(g, 0, 3, 24.6, 23.6, BONE); quad(g, [-27, -18, 27, -18, 26, -8, -26, -8], NIGHT); quad(g, [-25, -16, 25, -16, 24, -10, -24, -10], HOT); }
    if (i === 1) { blot2(g, [-27, 40, -32, -8, -20, -34, 0, -38, 20, -34, 32, -8, 27, 40], NIGHT); dot(g, 0, 2, 21, 23, BONE); blot2(g, [-24, 14, -24, -22, 0, -28, 0, -20, -12, -8, -16, 14], NIGHT); blot2(g, [24, 14, 24, -22, 0, -28, 0, -20, 12, -8, 16, 14], NIGHT); }
    if (i === 2) { dot(g, 0, 0, 27, 26, NIGHT); dot(g, 0, 2, 23, 22, BONE); blot2(g, [-27, 4, -28, -24, -6, -34, 20, -30, 28, 0, 18, -14, -8, -12, -22, -10], NIGHT); dot(g, 2, 15, 11, 5, NIGHT); dot(g, -8, 13.6, 5, 3, NIGHT, 0.3); }
    const col = [SUN, BONE, BONE][i], r = [11, 9, 9.6][i]; for (const s of [-1, 1]) peep(g, s, { x: s * (i ? 9.6 : 12), y: 1, r, look, pupil: wide ? 0.34 : 0.5, lid: Math.max(wide ? 0 : 0.3, blink(t, 3.7, i * 1.1)) }, { white: col, rim: 2.8, lid: i ? BONE : NIGHT }); if (!i) line(g, [[-2, 0, 3], [2, 0, 3]], NIGHT); line(g, i === 0 ? [[-9, 17, 1], [0, 20, 3.4], [9, 16, 1]] : [[-7, i === 1 ? 14 : 20, 1], [0, i === 1 ? 15.6 : 21.6, 3.4], [7, i === 1 ? 14 : 20, 1]], NIGHT);
  }
  /* two fingers. 0,0 the wrist */
  const peace = (g, z) => at(g, 0, 0, 0, z, () => { tube(g, [[-5, -18, 13], [-11, -34, 12], [-15, -49, 10]], BONE, { w: [2, 4.8], ink: NIGHT }); tube(g, [[5, -18, 13], [11, -34, 12], [16, -48, 10]], BONE, { w: [2, 4.8], ink: NIGHT }); dot(g, 1, -12, 17.4, 15, NIGHT); dot(g, 0, -13, 14, 12, BONE); for (const y of [-14, -7]) line(g, [[4, y, 1], [12, y - 1, 3]], NIGHT); tube(g, [[-10, -8, 11], [2, -13, 10]], BONE, { w: [1.6, 4], ink: NIGHT }); });
  /* he has read the rest of the sign. 0,0 where he comes out of the ground */
  function mole(g, t, look, Q, scared) {
    const b = Math.sin(t * 1.9) * 1.2 + scared * 13; g.save(); g.beginPath(); g.rect(-60, -110, 130, 112); g.clip(); g.translate(0, b - 15); blot2(g, [-28, 40, -30, -26, -20, -48, 0, -54, 20, -48, 30, -26, 28, 40], NIGHT); line(g, [[-24, -26, 1], [-18, -42, 3.6], [-6, -49, 1]], TEAL); for (const s of [-1, 1]) peep(g, s, { x: s * 9.6 - 2, y: -33, r: 9, look, pupil: scared ? 0.24 : 0.4, lid: scared ? 0 : Math.max(0.16, blink(t, 4.7, 2)) }, { white: SUN, rim: 0, lid: NIGHT }); ring(g, -11.6, -33, 9.6, 9.6, 2, BONE); ring(g, 7.6, -33, 9.6, 9.6, 2, BONE); dot(g, -2, -20, 7.4, 5.4, HOT); dot(g, -4.4, -22, 1.8, 1.3, BONE);
      // his paws are behind it, the claws come round its two ends
      at(g, -4, 0, -0.05 + Math.sin(t * 1.9 - 0.6) * 0.03, 1, () => { for (const s of [-1, 1]) { dot(g, s * 51, 2, 11, 11.6, NIGHT); dot(g, s * 51, 1.6, 8, 8.8, HOT); } Q.bit.draw(g, BONE, NIGHT); pen(g, 'IT IS QUIET', 1, 0.6, 10.8, 0.02, NIGHT, 'Thick'); for (const s of [-1, 1]) for (const d of [6.4, 0.4, -5.6]) { const y = 1 + d, x = s * (d > 6 ? 45 : 43); quad(g, [x, y - 3, x - s * 9, y + 0.8, x, y + 3], NIGHT); quad(g, [x, y - 1.7, x - s * 6, y + 0.4, x, y + 1.7], BONE); line(g, [[s * 54, y * 0.8, 7], [x, y, 6.6]], NIGHT); line(g, [[s * 54, y * 0.8, 4], [x, y, 3.8]], HOT); } }); g.restore(); quad(g, [-46, 0, 52, -2, 60, 16, -54, 18], NIGHT); for (const x of [-44, -26, 24, 46]) dot(g, x, 2, 11, 7, NIGHT);
  }
  scene('capsule', {
    picks: ['bury', 'dig'], dur: [1.6, 1.5], eye: (q) => (q.pick < 0 ? 172 : lerp(172, q.pick ? 150 : 178, smooth(0.3, 0.7, q.u))),
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = MINT; g.fillRect(-260, -50, 520, 420);
        // trees far behind, without a leaf, and the night that comes down on the lawn from the side where the moon is not
        { const D = '#4fa48c'; for (const [x, h, z] of [[-22, 112, 1], [40, 96, 0.84], [-210, 104, 1]]) { line(g, [[x, 180, 9 * z], [x + 2, 180 - h * 0.55, 6 * z], [x - 1, 180 - h, 1.4]], D); for (const [a, b, c, d] of [[0.4, 26, 0.72, 1], [0.5, -24, 0.86, 1], [0.66, 20, 0.94, 0.8], [0.74, -16, 1.04, 0.8]]) line(g, [[x + 1, 180 - h * a, 4.4 * d * z], [x + b * 0.6, 180 - h * (a * 0.5 + c * 0.5), 3 * d * z], [x + b, 180 - h * c, 1]], D); } }
        fall(g, -112, 56, 128, 112, [[1, 0.24], [1.5, 0.36], [2.1, 0.46]]); for (const [x, y, r] of [[-28, 36, 4], [22, 62, 3], [66, 34, 4.6], [-196, 84, 3], [190, 52, 4]]) bang(g, x, y, r, 3, BONE, null, 4);
        dot(g, -120, 46, 40, 40, BONE); for (const [x, y, r] of [[-134, 34, 7], [-108, 58, 9], [-126, 68, 4]]) { dot(g, x, y, r, r * 0.8, NIGHT); dot(g, x + 1.6, y + 1.6, r * 0.9, r * 0.7, BONE); }
        dark(g, [-260, -60, 260, -60, 260, 16, 140, 8, 20, 12, -90, 0, -260, 6], { len: [6, 26], w: 9 });
        // the school, with one light on
        quad(g, [86, 200, 86, 96, 104, 96, 104, 74, 127, 54, 150, 74, 150, 96, 260, 96, 260, 200], NIGHT); for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) if ((r * 5 + c * 3) % 4) quad(g, [100 + c * 26, 110 + r * 30, 114 + c * 26, 110 + r * 30, 114 + c * 26, 126 + r * 30, 100 + c * 26, 126 + r * 30], r === 0 && c === 2 ? SUN : TEAL); dot(g, 127, 79, 10.4, 10.4, BONE); quad(g, [125.6, 72, 128.4, 72, 128.4, 80.4, 125.6, 80.4], NIGHT); quad(g, [125.6, 77.6, 133, 77.6, 133, 80.4, 125.6, 80.4], NIGHT);
        blot('-250,160! -190,150 -170,166 -150,146 -120,160 -96,170 -60,164 0,176 250,168! 250,220! -250,220!').fill(g, NIGHT);
        // the lawn, and the hole in it
        cut(g, form('-250,186! -120,176 0,180 120,175 250,184! 250,360! -250,360!', { w: [4, 5] }), TEAL, (g) => { quad(g, [214, 150, 270, 150, 270, 370, 190, 370], NIGHT); for (const [x, y] of [[-222, 214], [-186, 296], [-126, 204], [-64, 206], [140, 316]]) for (const [d, h] of [[-7, 13], [0, 18], [7, 13]]) quad(g, [x + d * 0.4 - 2.4, y, x + d * 0.4 + 2.4, y, x + d * 1.5, y - h], NIGHT); fall(g, -30, 232, 158, 64, [[1, 0.34], [1.4, 0.42]]); });
        blot('-104,262 -96,236 -50,224 10,222 70,226 104,240 110,264 96,300! -92,300!').fill(g, NIGHT); for (const [x, y, r] of [[-112, 268, 17], [-128, 280, 13], [-96, 282, 12], [104, 284, 13]]) at(g, x, y, 0, 1, () => orb(g, 0, 0, r, HOT, 4), 0.74);
      }, all());
      // DO NOT OPEN UNTIL
      Q.sign = bake((g) => { quad(g, [-157, 180, -143, 180, -141, 264, -155, 264], NIGHT); quad(g, [-153, 180, -148, 180, -146, 259, -151, 259], BONE); cut(g, form('-206,102! -106,96! -102,120! -112,128! -100,138! -112,150! -104,162! -116,178! -206,186! -210,140', { w: [2.6, 7] }), BONE); pen(g, 'DO NOT', -160, 121, 20.5, -0.04, HOT, 'Thick'); pen(g, 'OPEN', -164, 142, 20.5, -0.03, HOT, 'Thick'); pen(g, 'UNTIL', -164, 163, 17, -0.04, NIGHT, 'Thick'); for (const [x, y] of [[-198, 110], [-197, 178]]) dot(g, x, y, 3, 3, NIGHT); }, [-216, 90, -94, 268]);
      Q.pole = bake((g) => { quad(g, [57, -40, 67, -40, 70, 226, 57, 226], NIGHT); quad(g, [59, -40, 62.6, -40, 63.6, 212, 59.6, 212], BONE); quad(g, [44, 228, 48, 212, 80, 212, 84, 228], NIGHT); }, [40, -40, 90, 234]);
      // somebody has raised something
      Q.shorts = form('0,0! -62,-3! -70,54! -40,58! -32,28! -22,58! 6,56!', { w: [2.2, 6] });
      Q.shortsSh = merge(brush('4,8,5 -66,5,5'), brush('-24,8,3 -26,30,4'));
      Q.box = bake((g) => { cut(g, form('-74,0! 74,-2! 68,64! -68,66!', { w: [3, 8] }), SUN, (g) => quad(g, [56, -10, 90, -10, 90, 80, 48, 80], NIGHT)); const daisy = (x, y, r, c, m) => { for (const [k, col] of [[3, NIGHT], [0, c]]) for (let i = 0; i < 6; i++) dot(g, x + Math.cos(i / 6 * TAU) * r, y + Math.sin(i / 6 * TAU) * r, r * 0.62 + k, r * 0.62 + k, col); dot(g, x, y, r * 0.7, r * 0.7, m); }; daisy(-46, 24, 9.4, HOT, BONE); daisy(-23, 48, 6.6, BONE, HOT); pen(g, "'74", 18, 39, 33, -0.1, NIGHT, 'Thick'); }, [-84, -10, 84, 76]);
      Q.lid = form('-80,6! -78,-14! -60,-22 0,-26 60,-23 78,-15! 80,4!', { w: [2.6, 7] }); Q.bit = form('-52,-12! -40,-6! -30,-14! 20,-13! 46,-15! 50,12! -10,13! -48,14! -38,4!', { w: [2, 5] });
      Q.mound = form('-128,300! -110,262 -74,232 -30,214 20,210 66,228 102,258 122,300! 0,308', { w: [3, 9] }); Q.moundSh = join(shade('66,190! 150,190! 150,320! 40,320!'), brush('-90,278,1 -62,262,6 -32,272,1'), brush('-42,246,1 -18,235,5 8,243,1'), brush('-26,292,1 0,281,5 26,290,1'));
      Q.spade = bake((g) => { quad(g, [-5, -152, 5, -152, 5, -40, -5, -40], NIGHT); quad(g, [-2.4, -149, 2, -149, 2, -44, -2.4, -44], SUN); cut(g, form('-30,-52! 30,-52! 32,-10 18,16 0,26 -18,16 -32,-10', { w: [2.6, 7] }), BONE, (g) => quad(g, [9, -60, 50, -60, 50, 40, 9, 40], NIGHT)); quad(g, [-4, -52, 4, -52, 0, -18], NIGHT); }, [-40, -160, 40, 34]);
      Q.note = form('-40,-21! 39,-23! 42,20! -39,23!', { w: [2, 5] });
    },
    draw(g, t, q, Q) {
      const u = q.u, bury = q.pick === 0, dig = q.pick === 1; g.save(); Q.back.draw(g); { const d = clamp(206 - q.half, 0, 68); Q.sign.draw(g, d, d * -0.36); }      // where it is narrow it stands further in, or nobody can read it
      /* first they knock. Then they look who it is. Then one of them remembers his manners */
      const c = (q.clock + 0.4) % 7.2, knock = c > 2.4 && c < 3.3 ? Math.abs(Math.sin((c - 2.4) * TAU * 1.666)) * q.still : 0, ajar = q.pick < 0 ? 0.24 * smooth(3.6, 3.9, c) * (1 - smooth(6.3, 6.4, c)) : dig ? spring(u, 0.3, 0.3, 2.2) : lerp(1, 0, inCubic(part(u, 0.44, 0.56))) * 0.5, sign = spring(c, 4.5, 0.3, 2.2) * (1 - smooth(5.9, 6.05, c)) * q.still, pry = dig ? part(u, 0, 0.3) : 0;
      // flying the flag
      { const w = Math.sin(t * 2.1); for (const y of [12, 62]) line(g, [[62, y, 3], [50, y + 3, 3]], NIGHT); at(g, 50, 12, 0.04, 1.14, () => { g.transform(1 + w * 0.03, w * 0.1 - 0.02, Math.sin(t * 2.1 - 0.8) * 0.14, 1, 0, 0); cut(g, Q.shorts, BONE, (g) => { for (const [x, y] of [[-13, 22], [-37, 20], [-60, 24], [-10, 44], [-54, 45]]) love(g, x, y, 0.42, HOT, 0.1); Q.shortsSh.fill(g, NIGHT); }); }); }
      Q.pole.draw(g);
      if (!bury || u < 0.62) { const jx = dig && u < 0.3 ? Math.sin(t * 50) * 3 * pry : 0; at(g, jx, 236 - knock * 5, knock ? Math.sin(c * 21) * 0.02 : 0, 1, () => {
        if (ajar > 0.02) { // the class of 1974
          const e = dig ? spring(u, 0.4, 0.34, 1.7) : 0, L = q.see(0, 220, [Math.sin(t * 0.7) * 0.5, -0.1]); if (dig) { g.save(); g.beginPath(); g.rect(-240, -330, 480, 332); g.clip(); for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.3 + Math.sin(t * 0.6) * 0.05, r = 330 * ajar; quad(g, [-10, 10, Math.cos(a - 0.07) * r, Math.sin(a - 0.07) * r, Math.cos(a + 0.07) * r, Math.sin(a + 0.07) * r], SUN); } g.restore(); }
          // the lid stands open behind them
          if (dig) at(g, 0, -4, 0, 1, () => { quad(g, [-80, 4, -70, -58 * ajar, 70, -60 * ajar, 80, 4], NIGHT); quad(g, [-73, 0, -64, -52 * ajar, 64, -54 * ajar, 73, 0], TEAL); }); else quad(g, [-70, 6, -72, -30 * ajar * 4, 72, -34 * ajar * 4, 70, 6], NIGHT);
          g.save(); g.beginPath(); g.rect(-120, -260, 240, 264); g.clip(); if (dig) for (const [i, x, y] of [[1, -48, -20], [2, 47, -26], [0, 0, -40]]) at(g, x, lerp(40, y, clamp(e, 0, 1.1)) + Math.sin(t * 1.6 + i * 2) * 1.6, 0, 1, () => pal(g, t, i, 1, L, u > 0.5 && u < 0.9)); else if (ajar > 0.05 && !bury) for (const [x, i] of [[-46, 0], [0, 1], [46, 2]]) { const h = Math.min(1, ajar * 4.2); for (const s of [-1, 1]) peep(g, s, { x: x + s * 9.6 + (i === 1 ? 2 : 0), y: -13, r: 8, look: L, pupil: 0.44, lid: Math.max(1 - h, blink(t, 2.7, i)) }, { white: [SUN, BONE, BONE][i], rim: 0, lid: NIGHT }); } g.restore(); }
        Q.box.draw(g); const a = dig ? 0 : ajar; if (!dig || u < 0.3) at(g, 78, 2, a * 0.36, 1, () => { g.translate(-78, -2 - a * 62); cut(g, Q.lid, SUN, (g) => { quad(g, [58, -40, 100, -40, 100, 20, 54, 20], NIGHT); }); line(g, [[-66, -9, 1], [-30, -14, 5], [10, -15, 1]], BONE); quad(g, [-13, -4, 13, -5, 11, 16, -11, 16], NIGHT); quad(g, [-9, -1, 9, -2, 7.6, 12, -7.6, 12], BONE); dot(g, 0, 4, 2.6, 3.6, NIGHT); });
        if (sign > 0.02) at(g, -58, 2 - sign * 6, -0.2 + Math.sin(t * 5) * 0.06, 1, () => { g.save(); g.beginPath(); g.rect(-60, -140, 120, 128); g.clip(); g.translate(0, 60 * (1 - sign)); tube(g, [[4, 40, 27], [2, 10, 26], [0, -14, 24]], HOT, { w: [2.2, 5.6], ink: NIGHT, blunt: 0.2 }); g.translate(0, -14); g.scale(-1, 1); peace(g, 1); g.restore(); }); });       // the one on the left: a right hand
     
        if (knock > 0.5) for (const s of [-1, 1]) for (const d of [0, 1]) line(g, [[s * (88 + d * 5), 230 + d * 22, 1], [s * (100 + d * 6), 224 + d * 24, 5], [s * (114 + d * 6), 218 + d * 27, 1]], BONE); }
      if (dig && u < 0.36) { const k = pry; at(g, 116 - k * 14, 236 + k * 8, 0.9 - k * 0.5 + Math.sin(t * 40) * 0.03 * k, 1, () => { g.rotate(Math.PI * 0.12); Q.spade.draw(g, 0, 0); }); } if (dig && u > 0.29 && u < 0.38) bang(g, 0, 214, 118, 4, BONE, NIGHT, 13);
      if (dig && u > 0.5) { // take it, and go
        const k = spring(u, 0.62, 0.3, 2), n = spring(u, 0.96, 0.24, 2.4), y = 128 - k * 6 + (1 - k) * 33 + Math.sin(t * 1.8) * 2; if (k > 0.02) { at(g, 104, 210, 0, 1, () => { tube(g, [[-34, 26, 28], [2, -4, 27], [1, -33 * k, 23]], HOT, { w: [2.4, 6], ink: NIGHT, blunt: 0.2 }); }); bang(g, 108, y + 6, 44 * k, 3, SUN, NIGHT, 12); at(g, 108, y + 26, 0, 0.46, () => F.hold.shaft(g, YOU, { r: 12, wrist: [6, 62] }, (g) => thing(g, q.item, 0, -48, 113 * k, t))); }        // held up by its lower end, in a fist
        if (n > 0.02) at(g, -4, 262, -0.07 + Math.sin(t * 1.5) * 0.02, n * 1.24, () => { cut(g, Q.note, BONE, null); pen(g, 'PUT IT BACK.', 0.5, 0.6, 10, -0.02, HOT, 'Thick'); at(g, 0, -22, 0.08, 1, () => { quad(g, [-13, -6, 13, -6, 12, 6, -12, 6], NIGHT); quad(g, [-11, -4, 11, -4, 10, 4, -10, 4], SUN); }); }); }
      if (bury) covered(g, t, u, q, Q);
      const near = clamp((206 - q.half) / 68, 0, 1); at(g, 142 - 52 * near, 256 + 42 * near, 0, 1.2 - 0.22 * near, () => mole(g, t, ajar > 0.05 ? [-0.9, -0.1] : q.see(146, 230, [-0.3, 0.1]), Q, q.pick < 0 ? knock * 0.5 : dig && u > 0.3 && u < 0.8 ? 1 : 0)); g.restore();
    },
  });
  /* you will be so happy */
  function covered(g, t, u, q, Q) {
    const id = q.give || q.item, k = part(u, 0.04, 0.42), up = spring(u, 0.68, 0.24, 1.7), pat = [0.9, 1.08, 1.26].reduce((m, a) => Math.max(m, u > a - 0.08 && u < a + 0.1 ? 1 - Math.abs(u - a) / 0.1 : 0), 0); 
    // it falls into a hand that comes up out of the box, and goes down again with it. Both are behind the front of the box
    if (u < 0.46) { const y = k < 0.86 ? lerp(60, 216, inCubic(k)) : lerp(159, 290, Math.pow(part(k, 0.86, 1), 1.3)), h = k < 0.86 ? lerp(310, 173, smooth(0.42, 0.86, k)) : y + 14; g.save(); g.beginPath(); g.rect(-240, -60, 480, 297); g.clip();
      if (k > 0.42) tube(g, [[12, h + 170, 32], [10, h + 90, 28], [7, h + 48, 23]], HOT, { w: [2.2, 5.6], ink: NIGHT, blunt: 0.2 }); const catches = (part) => k > 0.42 && at(g, 1, h, 0, 0.58, () => F.hold.cup(g, YOU, { r: 24, wrist: [10, 88], part })); catches('behind'); thing(g, id, 0, y, 62, t, Math.sin(u * 9) * 0.2); catches('front'); g.restore(); }
    if (u > 0.55 && u < 0.62) bang(g, 0, 226, 60, 3, BONE, NIGHT, 11);
    for (let i = 0; i < 12; i++) { const a = part(u, 0.5 + i * 0.012, 0.76 + i * 0.012); if (a > 0 && a < 1) { const x = lerp(170, hash(i) * 74, a), y = lerp(290, 230, a) - hop(a) * (120 + (i % 3) * 30), r = 9 + (i * 5) % 9; dot(g, x, y, r + 3, r * 0.8 + 3, NIGHT); dot(g, x, y, r, r * 0.8, HOT); } }
    if (up > 0.02) { const s = pat * 0.05; at(g, 0, 304, 0, 1 + s, () => { g.translate(0, -304); cut(g, Q.mound, HOT, (g) => Q.moundSh.fill(g, NIGHT)); }, up * (1 - s * 1.6)); }
    if (u > 0.8 && u < 1.42) { const y = 226 - (1 - pat) * 56 - smooth(1.3, 1.42, u) * 260; at(g, 26, y, 0.22, 1, () => Q.spade.draw(g)); if (pat > 0.7) for (const s of [-1, 1]) line(g, [[s * 60 + 10, 214, 1], [s * 78 + 10, 206, 5], [s * 96 + 10, 200, 1]], BONE); }
    const n = spring(u, 1.36, 0.22, 2.4); if (n > 0.02) { at(g, -40, 224, -0.1 + Math.sin(t * 1.4) * 0.02, n, () => { line(g, [[0, 12, 9], [0, -36, 9]], NIGHT); line(g, [[-0.6, 10, 3.4], [-0.6, -36, 3.4]], BONE); at(g, 0, -52, 0, 1.06, () => { cut(g, Q.note, BONE); pen(g, 'TO: YOU', 0, -8, 13.4, -0.02, HOT, 'Thick'); pen(g, 'FROM: YOU', 0, 9, 11.4, -0.02, NIGHT, 'Thick'); }); }); at(g, 44, 232, 0.1 + Math.sin(t * 4) * 0.08, n * 0.86, () => { tube(g, [[0, 14, 25], [0, -8, 23]], HOT, { w: [2.2, 5.6], ink: NIGHT, blunt: 0.2 }); g.translate(0, -8); peace(g, 1); }); dot(g, 45, 238, 26, 9, HOT); line(g, [[24, 240, 1], [44, 246, 4], [66, 239, 1]], NIGHT); }
  }

  // ============================================================ THE BOTTOM DRAWER. He is out for coffee. His picture is not
  const ALARM = '#d3122f';
  /* the man on the wall. 0,0 is between his eyes. o: look, wide 0..1 he has seen it, smile -1..1, lid */
  function payne(g, Q, o) {
    Q.suit.draw(g, '#3f4a48', NIGHT); quad(g, [-11, 46, 11, 46, 15, 90, -15, 90], BONE); quad(g, [-6, 50, 6, 50, 9, 90, -9, 90], NIGHT); quad(g, [-4, 52, 4, 52, 6.6, 90, -6.6, 90], HOT); for (const y of [58, 68, 78]) quad(g, [-8, y + 4, 8, y - 3, 8, y + 1, -8, y + 8], NIGHT);
    for (const s of [-1, 1]) { dot(g, s * 30, 5, 7, 11, NIGHT); dot(g, s * 29, 4, 4.4, 8, BONE); }
    cut(g, Q.face, BONE, (g) => { Q.faceSh.fill(g, NIGHT); }); Q.hair.fill(g, NIGHT); line(g, [[-16, -40, 1], [-4, -46, 2.6], [10, -41, 1]], '#6d7a78');
    for (const s of [-1, 1]) { peep(g, s, { x: s * 12, y: 1, r: 7.4 + o.wide * 2.6, look: o.look, pupil: o.wide > 0.4 ? 0.26 : 0.44, lid: o.lid }, { lid: BONE, rim: 2 }); const y = -11 - o.wide * 6; line(g, [[s * 4, y + 3 * (1 - o.wide), 1.6], [s * 13, y - 2, 4], [s * 22, y + 3, 1]], NIGHT); line(g, [[s * 8, 12, 0.8], [s * 14, 13.4, 1.8], [s * 19, 11, 0.6]], NIGHT); }
    line(g, [[1, 4, 1], [5, 16, 2.2], [-1, 18, 1.4]], NIGHT); if (o.wide > 0.5) line(g, [[-8, 29, 1.4], [0, 27.4, 3], [8, 29, 1.4]], NIGHT); else line(g, [[-13, 26 - o.smile * 4, 1.2], [0, 27 + o.smile * 4, 3.2], [13, 26 - o.smile * 4, 1.2]], NIGHT);
  }
  scene('drawer', {
    picks: ['one', 'two', 'shut'], dur: [1.5, 1.5, 1.15], eye: (q) => (q.pick < 0 ? ((q.h || 340) < 160 ? 152 : 120) : lerp(120, 156, smooth(0, 0.4, q.u))),
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = ALARM; g.fillRect(-260, -60, 520, 420); for (let i = 0; i < 17; i++) { const a = Math.PI * (1 + (i + 0.5) / 17), w = 0.044, P = (b) => [Math.cos(b) * 520, 226 + Math.sin(b) * 520]; quad(g, [0, 226, ...P(a - w), ...P(a + w)], NIGHT); } fall(g, 0, 150, 120, 118, [[1, 0.26], [1.4, 0.36], [1.84, 0.46]]);
        // files on everybody, up to the ceiling
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * 214, y = 4 + i * 38; quad(g, [x - 52, y - 18, x + 52, y - 18, x + 52, y + 20, x - 52, y + 20], NIGHT); quad(g, [x - 47, y - 14, x + 47, y - 14, x + 47, y + 16, x - 47, y + 16], TEAL); quad(g, [x - s * 30 - 12, y - 7, x - s * 30 + 12, y - 7, x - s * 30 + 12, y + 3, x - s * 30 - 12, y + 3], BONE); quad(g, [x - s * 30 - 9, y + 8, x - s * 30 + 9, y + 8, x - s * 30 + 9, y + 12, x - s * 30 - 9, y + 12], NIGHT); } fall(g, 0, 150, 190, 120, [[1, 0.36]], [-262, -60, 262, 146]);
        // the desk
        quad(g, [-216, 146, 216, 146, 226, 172, -226, 172], NIGHT); quad(g, [-210, 150, 210, 150, 218, 166, -218, 166], SUN); quad(g, [-206, 172, 206, 172, 206, 350, -206, 350], NIGHT); quad(g, [-198, 176, -136, 176, -136, 350, -198, 350], '#b9791f'); quad(g, [136, 176, 198, 176, 198, 350, 136, 350], '#b9791f'); quad(g, [176, 176, 198, 176, 198, 350, 168, 350], NIGHT);
        for (const x of [-186, -160, 150]) line(g, [[x, 186, 1], [x + 4, 240, 3], [x - 2, 300, 1]], NIGHT); quad(g, [-128, 178, 128, 178, 128, 196, -128, 196], '#b9791f'); dot(g, 0, 187, 13, 4.4, NIGHT); quad(g, [-132, 200, 132, 200, 132, 350, -132, 350], NIGHT);
        // what he keeps on top: a cup that is not there any more, and an opinion
        g.fillStyle = NIGHT; ring(g, -150, 158, 17, 4.4, 2.4, NIGHT); quad(g, [120, 96, 176, 88, 181, 124, 125, 132], NIGHT); quad(g, [124, 99.6, 173, 92.6, 177, 121, 128, 128], HOT); pen(g, 'NO', 150.6, 111, 22, -0.13, BONE, 'Thick'); quad(g, [147, 128, 156, 127, 160, 154, 149, 155], NIGHT);
      }, all());
      Q.frame = bake((g) => { quad(g, [-62, -74, 64, -76, 66, 82, -64, 84], NIGHT); quad(g, [-57, -69, 58, -71, 60, 76, -58, 78], SUN); for (const [x, y] of [[-49, -61], [50, -63], [51, 67], [-50, 69]]) dot(g, x, y, 4.6, 4.6, NIGHT); quad(g, [-45, -57, 46, -59, 48, 64, -46, 66], NIGHT); quad(g, [-41, -53, 42, -55, 44, 60, -42, 62], '#8fa39f'); }, [-70, -82, 72, 90]);
      Q.suit = form('-50,90! -46,60 -24,48 -10,42! 10,42! 24,48 46,60 50,90!', { w: [2, 4] }); Q.face = form('0,-40 -22,-34 -29,-10 -26,18 -16,38 0,45 16,38 26,18 29,-10 22,-34', { w: [2, 4.6] }); Q.faceSh = shade('20,-60! 60,-60! 60,60! 9,60! 17,30 22,8');
      Q.hair = blot('-30,-6! -33,-30 -20,-50 4,-54 26,-47 33,-28 30,-6! 25,-22 16,-32 3,-22! -8,-33 -22,-24');
      Q.plate = bake((g) => { quad(g, [-34, -9, 34, -10, 35, 9, -35, 10], NIGHT); quad(g, [-31, -6, 31, -7, 32, 6, -32, 7], SUN); pen(g, 'MR. PAYNE', 0, 0.4, 11, 0, NIGHT, 'Thick'); }, [-38, -13, 38, 13]);
      // the front of the drawer. 0,0 is the middle of its upper edge
      Q.front = bake((g) => {
        cut(g, form('-138,0! 0,-2 138,0! 133,92! 0,96 -133,92!', { w: [3.4, 8] }), '#d99b2b', (g) => { quad(g, [104, -10, 160, -10, 160, 110, 92, 110], NIGHT); for (const [x, y] of [[-122, 16], [-118, 60], [70, 74]]) line(g, [[x, y, 1], [x + 26, y + 4, 2.6], [x + 54, y + 1, 1]], NIGHT); });
        quad(g, [-108, 13, 98, 5, 101, 45, -105, 54], NIGHT); quad(g, [-103, 17, 94, 9.6, 96, 41, -101, 49], BONE); pen(g, 'FORBIDDEN', -3.6, 30, 32, -0.036, ALARM, 'Thick'); for (const [x, y, a] of [[-104, 33, 1.42], [97, 25, 1.7]]) at(g, x, y, a, 1, () => { quad(g, [-15, -8, 15, -9, 14, 8, -14, 9], NIGHT); quad(g, [-12.6, -5.6, 12.6, -6.4, 11.6, 5.4, -11.8, 6.4], SUN); });
        ring(g, 0, 68, 24, 8, 6, NIGHT);
      }, [-146, -12, 146, 104]);
    },
    draw(g, t, q, Q) {
      const u = q.u, shut = q.pick === 2, took = q.pick === 0 || q.pick === 1, c = q.clock % 5.4, two = q.both && q.both.length ? q.both : q.item ? [q.item] : [];
      /* something in there has a cold */
      const sneeze = part(c, 4.1, 4.5) * (1 - part(c, 4.5, 4.9)) * q.still, itch = smooth(3.2, 4.1, c) * (c < 4.1 ? q.still : 0), open = took ? 1 - inCubic(part(u, 0.78, 1.02)) : shut ? 1 - inCubic(part(u, 0.34, 0.66)) : 1, slam = took ? 1.02 : 0.66, hit = q.pick >= 0 ? Math.max(0, 1 - Math.abs(u - slam - 0.06) * 7) : 0, sunk = took ? smooth(0.2, 0.6, u) : shut ? smooth(0.05, 0.4, u) : 0;
      g.save(); quake(g, t, hit * 0.9 + (c > 4.1 && c < 4.35 ? 0.35 * q.still : 0)); Q.back.draw(g);
      /* he follows whatever moves: you, and then what you have in your hand */
      const caught1 = took ? smooth(0.12, 0.3, u) : 0, swing = hit * 0.05 * Math.sin(t * 40) + 0.012 * Math.sin(t * 0.9), idle = [Math.sin(t * 0.7) * 0.5, 0.7]; at(g, -4, 60, swing, 0.96, () => { Q.frame.draw(g); g.save(); g.beginPath(); g.rect(-41, -53, 83, 113); g.clip(); at(g, 0, -2, 0, 0.92, () => payne(g, Q, { look: took ? [q.pick ? 0.6 : -0.6, 0.8] : q.see(-4, 58, idle), wide: caught1, smile: shut ? smooth(0.5, 0.8, u) : -0.1, lid: Math.max(blink(t, 4.3, 0.4) * (1 - caught1), shut ? 0.35 * smooth(0.6, 0.9, u) : 0) })); g.restore(); at(g, 0, 79, 0, 1, () => Q.plate.draw(g)); });
      // the light that comes out, and what stands in it
      const y0 = 204, y1 = 204 + 20 * open, L = open * (0.92 + 0.08 * Math.sin(t * 5.3)); quad(g, [-124, y0 - 4, 124, y0 - 4, 134, y1 + 8, -134, y1 + 8], NIGHT);
      if (L > 0.03) { const top = y0 - 128 * L; g.save(); g.globalAlpha = 0.93; quad(g, [-112, y1, 112, y1, 150, top + 8, 96, top + 22, 52, top - 4, 6, top + 18, -44, top - 6, -92, top + 20, -152, top + 4], SUN); g.restore(); }
      two.forEach((id, i) => { const mine = took && (two.length < 2 || i === q.pick), x0 = two.length < 2 ? 0 : i ? 72 : -72, bob = Math.sin(t * 1.7 + i * 2.2) * 3 * q.still, jump = (i ? 0.6 : 1) * sneeze * 15, tilt = (i ? 0.08 : -0.08) + Math.sin(t * 1.3 + i) * 0.03 + itch * 0.03 * Math.sin(t * 46); if (mine) return; const k = 1 - 0.3 * sunk; if (sunk < 0.98) thing(g, id, x0, 164 + bob - jump + 96 * sunk, 104 * k, t, tilt); });
      if (sneeze > 0.05) for (let i = 0; i < 5; i++) { const a = -1.9 + i * 0.34, d = 34 + 40 * part(c, 4.1, 4.9), r = 6.4 * sneeze * (1 - 0.1 * i); dot(g, 6 + Math.cos(a) * d * 1.5, 176 + Math.sin(a) * d, r + 2.6, r + 2.6, NIGHT); dot(g, 6 + Math.cos(a) * d * 1.5, 176 + Math.sin(a) * d, r, r, BONE); }
      at(g, 0, y1, 0, 0.94 + 0.06 * open, () => Q.front.draw(g));
      if (hit > 0.05) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = -0.5 + i * 0.42, d = 146 + 20 * (1 - hit); line(g, [[s * d, 226 + i * 22, 5 * hit], [s * (d + 24), 226 + i * 22 + Math.sin(a) * 26, 1]], BONE); }
      if (took) { const i = two.length < 2 ? 0 : q.pick, up = spring(u, 0.06, 0.5, 1.5), off = inCubic(part(u, 1.06, 1.5)), x0 = two.length < 2 ? 0 : i ? 72 : -72; if (two[i] && off < 1) { const y = lerp(164, 112, up) + 330 * off, z = 104 * (1 + 0.42 * up + 0.5 * off); bang(g, lerp(x0, 0, up), y, 92 * Math.max(0, up) * (1 - off), 7, BONE, NIGHT, 13); thing(g, two[i], lerp(x0, 0, up), y, z, t, (i ? 0.08 : -0.08) * (1 - up) + Math.sin(t * 9) * 0.04 * (1 - off)); } }
      g.restore();
    },
  });
})(window.BT = window.BT || {});

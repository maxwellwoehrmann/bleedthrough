/* BLEEDTHROUGH: three more pictures of what happens in the hallway: secondgrader, capsule, trenchcoat.
   The stage, the camera and the tools come from vignettes-a.js, and its head comment says how a picture is asked for and where it leaves room. */
(function (BT) {
  'use strict';
  const I = BT.Ink, F = BT.Figure, { TAU, clamp, lerp, smooth, outCubic, inCubic, rnd, form, blot, brush, merge } = I, { at, dot, line, blink, hash, track } = F;
  const { NIGHT, TEAL, HOT, SUN, BONE, all, bake, scene, feather, tube, quad, pen, ring, cut, part, spring, quake, lids, peep, sweet, bang, blot2, thing, love } = BT.VignetteKit;
  /* the way a thing goes that has been thrown: 0 at both ends, 1 in the middle */
  const hop = (k) => 4 * k * (1 - k);

  // ============================================================ TWO KIDS IN A TRENCH COAT. They are here to do one business
  const CAMEL = '#e8ab58', COATX = -34;
  /* the top half. 0,0 is between his eyes. o: look, lid, wide 0..1, brow, tash [x, y, turn], gulp 0..1, bt, pipe, hat how far it has left him */
  function boss(g, t, Q, o) {
    for (const s of [-1, 1]) { dot(g, s * 41, 6, 12, 14, NIGHT); dot(g, s * 40, 5, 8.6, 10.6, BONE); line(g, [[s * 43, 0, 0.8], [s * 37, 4, 2.8], [s * 42, 11, 0.8]], NIGHT); }
    cut(g, Q.face, BONE, (g) => { Q.faceSh.fill(g, NIGHT); });
    const r = 13 + o.wide * 3; for (const s of [-1, 1]) { peep(g, s, { x: s * 16, y: -2, r: r * (s < 0 ? 1.08 : 0.95), look: o.look, pupil: o.wide > 0.5 ? 0.26 : 0.46, lid: Math.max(o.lid, blink(o.bt, 3.9, 1) * (1 - o.wide)) }, { lid: BONE, rim: 3 }); const y = -21 - o.wide * 6 - (s < 0 ? 5 * (1 - o.wide) : 0); line(g, [[s * 6, y + 2 - o.brow * 4, 2], [s * 17, y - 3, 5.6], [s * 29, y + 3, 1.6]], NIGHT); }
    // a mouth that knows how grown-ups talk
    if (o.gulp > 0.3) dot(g, 1, 27, 6 + o.gulp * 3, 4 + o.gulp * 5, NIGHT); else line(g, [[-12, 27, 1], [0, 30, 3.6], [15, 24, 1.4]], NIGHT);
    ring(g, 0, 11, 6, 4.4, 2.6, NIGHT); for (const [x, y] of [[-27, 14], [-22, 19], [-31, 20]]) dot(g, x, y, 1.6, 1.5, HOT);
    if (o.pipe) at(g, 15, 25, -0.12 + Math.sin(t * 1.4) * 0.03, 1, () => { line(g, [[-2, 0, 7], [18, 4, 7.4], [28, 1, 9]], NIGHT); quad(g, [20, -13, 43, -13, 40, 8, 24, 9], NIGHT); line(g, [[0, 0, 3], [18, 4, 3.4], [28, 1, 4]], HOT); quad(g, [23.6, -9.6, 39, -9.6, 37, 5, 26, 5.6], HOT); quad(g, [22, -12, 41, -12, 41, -8.6, 22, -8.6], SUN); });
    if (!o.bare) mustache(g, Q, o.tash);
    at(g, -2, -31 - o.wide * 5 - o.hat, -0.1 + o.hat * 0.006, 1, () => hat(g, Q));
  }
  const hat = (g, Q) => { Q.crown.draw(g, NIGHT, NIGHT); Q.crown.within(g, (g) => { quad(g, [-50, -13, 50, -15, 50, 0, -50, 2], TEAL); Q.hatHi.fill(g, BONE); }); at(g, 13, -23, 0.13, 1, () => { quad(g, [-19, -16, 18, -17, 20, 15, -18, 16], NIGHT); quad(g, [-16, -13, 15, -14, 16.6, 12, -15, 13], BONE); pen(g, 'I AM', -0.6, -6.6, 8.6, 0, HOT, 'Display'); pen(g, '43', 0, 4.6, 15, 0, NIGHT, 'Display'); }); Q.brim.draw(g, NIGHT, NIGHT); line(g, [[-52, -2, 1], [-30, -6, 3.4], [4, -8, 1.2]], BONE); };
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
  const hand = (g, len) => { quad(g, [-14, -10, len + 6, -9, len + 6, 9, -14, 10], NIGHT); quad(g, [-12, -6.6, len + 4, -6, len + 4, 5.6, -12, 6.4], SUN); for (let i = 0; i * 6 < len; i++) quad(g, [i * 6 - 5, -6.4, i * 6 - 3.2, -6.4, i * 6 - 3.2, i % 2 ? -2.6 : 0.6, i * 6 - 5, i % 2 ? -2.6 : 0.6], NIGHT); at(g, len + 4, 0, 0, 1, () => { dot(g, 21, 1, 24, 18, NIGHT); at(g, 9, -15, -0.5, 1, () => { dot(g, 4, -2, 13, 9.4, NIGHT); dot(g, 4, -2, 9.6, 6, HOT); }); dot(g, 20, 0, 20.4, 14.4, HOT); blot2(g, [2, 16, 10, 8, 26, 9, 40, 0, 40, 18, 20, 20], NIGHT); quad(g, [-6, -14, 6, -15, 7, 15, -5, 15], NIGHT); quad(g, [-3, -11.6, 3.6, -12, 4, 12, -2, 12], BONE); line(g, [[12, -8, 0.8], [22, -10.6, 2.6], [32, -6, 0.8]], BONE); }); };
  /* what the lamp thinks of it. sway: how hard the upper one has to balance */
  function truth(g, sway) {
    for (const s of [-1, 1]) { line(g, [[s * 9, 274, 17], [s * 13, 300, 14], [s * 22, 314, 13]], NIGHT); line(g, [[s * 14, 224, 9], [s * 29, 214, 10], [s * 38, 232, 5]], NIGHT); } blot2(g, [-19, 284, -25, 256, -24, 238, 0, 232, 24, 238, 25, 256, 19, 284], NIGHT); dot(g, 0, 222, 21, 20, NIGHT);
    at(g, 0, 240, sway, 1, () => { for (const s of [-1, 1]) { line(g, [[s * 20, 2, 12], [s * 31, -24, 10], [s * 10, -62, 14]], NIGHT); line(g, [[s * 11, -98, 12], [s * 32, -100 - s * sway * 190, 9], [s * 50, -108 - s * sway * 330, 8]], NIGHT); } blot2(g, [-15, -56, -18, -84, -14, -104, 0, -108, 14, -104, 18, -84, 15, -56], NIGHT); dot(g, 0, -122, 20, 19, NIGHT); line(g, [[-2, -137, 7], [-6, -149, 4], [-14, -152, 1]], NIGHT); line(g, [[4, -138, 6], [7, -149, 1]], NIGHT); });
  }
  scene('trenchcoat', {
    seed: 480000, picks: ['deal', 'tell'], dur: [1.5, 1.6], eye: (q) => (q.pick === 0 ? lerp(128, 150, smooth(0.7, 1, q.u)) : q.pick === 1 ? lerp(128, 196, smooth(0.8, 1.1, q.u)) : 128),
    make(Q) {
      Q.back = bake((g) => {
        I.seed(480100); g.fillStyle = NIGHT; g.fillRect(-260, -50, 520, 420);
        // the wall, and as much light as gets through the blinds
        const f = blot('-250,-60! 250,-60! 250,350! -250,350!', { rough: 1 }); f.fill(g, NIGHT); for (let i = 0; i < 4; i++) { const x = -244 + i * 40; cut(g, form(`${x},-60! ${x + 37},-60! ${x + 37},296! ${x},296!`, { w: [1.4, 3.4], rough: 0.8 }), TEAL, (g) => { blot(`${x + 14 + (i > 2 ? -20 : 0)},-70! ${x + 50},-70! ${x + 50},310! ${x + 12 + (i > 2 ? -20 : 0)},310! ${x + 18},180 ${x + 11},60`, { rough: 1.4 }).fill(g, NIGHT); for (let j = 0; j < 4; j++) brush(`${x + 5},${46 + j * 9},.6 ${x + 13},${45 + j * 9},3 ${x + 22},${46 + j * 9},.8`).fill(g, NIGHT); }); }
        blot('-124,8! 246,-26! 246,322! -92,322! -104,180', { rough: 2 }).fill(g, HOT); feather('-124,8 -104,180 -92,318', { n: 34, len: [6, 30], w: 9, dir: 0.02, flat: 1 }).fill(g, NIGHT);
        for (let i = 0; i < 4; i++) blot(`-250,${32 + i * 19}! 250,${4 + i * 19}! 250,${9 + i * 19}! -250,${39 + i * 19}!`, { rough: 1 }).fill(g, NIGHT);
        // the floor
        blot('-250,298! 250,296! 250,360! -250,360!', { rough: 1.4 }).fill(g, NIGHT); brush('-240,303,1 -120,301,4 20,303,2 210,300,4 240,301,1').fill(g, TEAL);
      }, all());
      Q.face = form('0,-42 -28,-36 -41,-12 -38,16 -24,36 0,43 24,36 38,16 41,-12 28,-36', { w: [2.6, 6.6] }); Q.faceSh = merge(blot('26,-50! 60,-50! 60,60! 4,60! 24,34 34,10 30,-14 34,-30'), feather('31,-24 30,-10 34,10 24,32', { n: 9, len: [4, 12], w: 5, dir: Math.PI, flat: 1 }));
      Q.crown = form('-38,4! -40,-24 -32,-42 -16,-46 -2,-39 14,-46 30,-41 37,-22 38,3!', { w: [2.4, 6] }); Q.hatHi = brush('-30,-20,1 -27,-35,4.4 -16,-40,1'); Q.brim = form('-60,4 -46,-4 0,-9 46,-5 61,3 44,12 0,15 -44,12', { w: [2.2, 5] });
      Q.tash = form('0,-6 -14,-11 -32,-3 -45,-11! -44,6 -27,14 -8,9 0,4 8,9 27,14 44,6 45,-11! 32,-3 14,-11', { w: [1.2, 2], rough: 0.7 }); Q.tashHi = merge(brush('-10,-3,.6 -24,3,2.4 -36,1,.6'), brush('8,3,.6 14,5,2 22,5,.6'));
      // ---- the coat: small shoulders on top of small shoulders
      Q.coat = form('-20,98! -46,108 -56,132 -58,160 -80,182 -88,214 -86,252 -98,290! -40,299 10,293 54,299 99,288! 88,250 90,212 80,180 58,158 55,130 46,107 20,98!', { w: [3, 9], shade: 0.7, rough: 1.2 }); Q.coatSh = merge(blot('40,90! 120,90! 120,310! 60,310! 66,262 56,230 68,200 44,168 34,130', { rough: 1.4 }), feather('36,124 44,166 68,200 56,230 66,262 60,296', { n: 26, len: [8, 28], w: 8, dir: Math.PI, flat: 1 }));
      Q.folds = merge(...['-50,170,1 -36,166,4 -12,170,1', '-78,200,.8 -58,196,4.4 -44,200,1', '-80,232,.8 -60,238,4.2 -40,232,1', '-70,286,.8 -62,262,4 -50,244,1', '4,290,1 2,268,4.6 0,246,1', '30,166,.8 18,163,3.4 4,168,1'].map((q) => brush(q)));
      Q.lapL = form('-14,92! -44,84! -56,112 -44,138! -24,150! -4,128!', { w: [2.4, 6] }); Q.lapR = form('16,92! 46,82! 58,110 44,136! 24,150! 2,128!', { w: [2.4, 6] });
      Q.gap = form('-45,206! -28,180 0,173 28,180 45,204! 30,230 0,240 -28,232', { w: [2.6, 6.4], rough: 0.9 });
      Q.shoe = form('-30,2! -29,-13 -14,-19 0,-14 14,-22! 27,-20! 31,2! 0,5', { w: [2, 5.4] });
      Q.box = bake((g) => { I.seed(480500); brush('-14,-26,5 -13,-39,6 14,-39,6 14,-26,5').fill(g, NIGHT); const f = form('-41,-26! 40,-28! 42,26! -40,29!', { w: [2.4, 7] }); f.draw(g, TEAL, NIGHT); f.within(g, (g) => { quad(g, [-50, -3, 50, -5, 50, 2, -50, 4], NIGHT); blot('26,-40! 60,-40! 60,40! 20,40! 30,14 24,-10').fill(g, NIGHT); }); form('-32,-15! 32,-17! 33,15! -31,17!', { w: [1.6, 4] }).draw(g, BONE, NIGHT); pen(g, 'BUSNESS', 0.6, 0.6, 13.4, -0.03, NIGHT, 'Display'); }, [-52, -48, 54, 40], { edge: 0.3 });
      Q.heap = form('-150,300! -140,262 -104,240 -84,214 -46,196 0,202 40,194 78,216 96,244 134,258 152,300! 0,312', { w: [3, 9], rough: 1.4 }); Q.heapSh = merge(blot('70,180! 170,180! 170,330! 20,330! 62,290 50,262 84,240', { rough: 1.4 }), feather('84,232 50,262 62,290 30,312', { n: 18, len: [8, 26], w: 8, dir: Math.PI, flat: 1 }), brush('-120,286,1 -84,268,5 -40,276,1'), brush('-96,254,1 -66,242,4.4 -34,250,1'), brush('-60,222,1 -36,216,4 -10,226,1'));
    },
    draw(g, t, q, Q) {
      const u = q.u, deal = q.pick === 0, tell = q.pick === 1; g.save(); Q.back.draw(g); if (tell && u > 0.24) { caught(g, t, u, q, Q); g.restore(); return; }
      /* one of them has a cold. First it tickles, then it comes, and then somebody has to look as if nothing has happened */
      const c = (q.clock + 1.2) % 6.6, tick = smooth(3, 4.2, c) * (c < 4.3 ? q.still : 0), boom = c > 4.3 ? (1 - part(c, 4.3, 4.72)) * q.still : 0, off = c > 4.3 && c < 6.1 ? q.still : 0, up = off * hop(part(c, 4.3, 4.78)), hx = off ? smooth(4.3, 4.5, c) * (1 - smooth(5.75, 6.05, c)) * off : 0;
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
      const ly = 236 + br * 1.2 - up * 8, lx = 118 + Math.sin(t * 0.9 - 0.8) * 3 + boom * 8; tube(g, [[42, 128 - up * 8, 40], [74, 162, 40], [lx - 6, 192 + br, 39]], CAMEL, { w: [2.8, 7], ink: NIGHT, inside: (g, s, N) => { F.combed(g, s, N, 0.12, NIGHT, 5); } }); Q.box.draw(g, lx, ly + 10); dot(g, lx, ly - 29, 15.4, 13, NIGHT); dot(g, lx - 0.6, ly - 30, 12, 9.8, BONE); for (const d of [-5, 1, 7]) line(g, [[lx + d - 1, ly - 31, 2.4], [lx + d, ly - 23, 1]], NIGHT); quad(g, [lx - 29, ly - 58, lx + 18, ly - 59, lx + 20, ly - 37, lx - 27, ly - 35], NIGHT); quad(g, [lx - 25, ly - 54, lx + 14, ly - 55, lx + 16, ly - 41, lx - 23, ly - 39], CAMEL);
      const gz = 1 + tick * 0.12 + boom * 0.5 + open * 0.34; at(g, 0, 205, 0, gz, () => { g.translate(0, -205); cut(g, Q.gap, NIGHT, (g) => at(g, tick ? Math.sin(t * 34) * tick * 1.6 : Math.sin(t * 0.7) * 2, 204 - tick * 5 + boom * 6, 0, 0.98, () => legs(g, t, Q, { look: q.see(X, 200, [Math.sin(t * 0.6) * 0.4, 0.1]), squeeze: Math.max(tick, boom > 0 ? 1 : 0), wide: deal && !open ? 1 : 0, grin: open > 0.4 }))); });
      for (const [x, y] of [[3, 160], [2, 256], [2, 280]]) if (!(open && y < 170)) { dot(g, x + 0.8, y + 0.8, 7.6, 7.6, NIGHT); dot(g, x, y, 5, 5, SUN); dot(g, x - 1.6, y, 1, 1, NIGHT); dot(g, x + 1.6, y, 1, 1, NIGHT); }
      // the top half
      const hy = 62 + br * 1.4 - up * 26, wide = Math.max(boom > 0.1 ? 1 : 0, deal && u > 0.6 ? 1 : 0, tell ? 1 : 0), down = tick > 0.25 || (off > 0.5 && c > 4.7 && c < 5.3);
      quad(g, [-20, 92 - up * 14, 22, 92 - up * 14, 26, 128, 0, 154, -24, 128], BONE); quad(g, [8, 90 - up * 14, 24, 90 - up * 14, 28, 128, 4, 154, 14, 120], NIGHT);
      at(g, 0, 104 - up * 14, Math.sin(t * 1.3) * 0.02 + boom * 0.7, 1, () => { quad(g, [-9, -4, 10, -5, 7, 7, 15, 38, 1, 50, -13, 38, -6, 7], NIGHT); quad(g, [-6, -1, 7, -2, 4.6, 6, -4, 6], TEAL); quad(g, [-3.6, 9, 4.6, 9, 11, 36, 1, 45, -9, 36], TEAL); line(g, [[-6, 22, 4], [7, 16, 4]], SUN); line(g, [[-8, 33, 4], [9, 26, 4]], SUN); });
      at(g, 0, hy, sway * 1.4 + (deal ? jerk * 0.05 : 0), 1, () => { g.translate(0, jerk * 4); boss(g, t, Q, { look: down ? [-0.05, 0.95] : deal && u > 0.6 ? [-0.9, 0.6] : q.see(X, 60, [Math.sin(t * 0.5) * 0.35, 0.1]), lid: wide || down ? 0.12 : 0.36, wide, brow: down ? 1 : 0, gulp: wide, bt: q.pick < 0 ? t : 1, pipe: boom < 0.1 && !(deal && u > 0.6), hat: up * 30, tash: [lerp(1, 5, hx), lerp(20, -26, hx) - up * 16, lerp(0.1, -0.24, hx) + up * 2.4] }); });
      cut(g, Q.lapL, CAMEL, (g) => line(g, [[-48, 104, 1], [-38, 126, 3], [-26, 138, 1]], NIGHT)); cut(g, Q.lapR, CAMEL, (g) => blot2(g, [36, 70, 70, 70, 70, 160, 14, 160, 30, 132, 42, 110], NIGHT));
      // bubbles. He has been told not to inhale
      if (!deal) for (let i = 0; i < 3; i++) { const k = (t * 0.3 + i / 3) % 1, r = 3 + k * (5 + i * 1.6), x = 50 + k * 26 + Math.sin(k * 7 + i) * 6, y = 76 - k * 62; if (k < 0.94) { ring(g, x, y, r, r, 4.6, NIGHT); ring(g, x, y, r, r, 2, BONE); dot(g, x - r * 0.4, y - r * 0.4, 1.6, 1.4, BONE); } else for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; line(g, [[x + Math.cos(a) * r, y + Math.sin(a) * r, 2.6], [x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 6), 0.6]], BONE); } }
      // the arm for doing business with
      const gone = deal && u > 0.62, sx = -92 + (gone ? 10 : 0), sy = (gone ? 216 : 176) + br * 1.6 + jerk * 9 + boom * -10, wag = gone ? Math.sin(t * 2.1) * 4 : 0; if (!gone) at(g, sx - 4, sy + 1, Math.PI + 0.14 + Math.sin(t * 1.2) * 0.05 + jerk * 0.14, 1, () => { g.scale(1, -1); hand(g, 34 + tick * 3); });
      tube(g, [[-42, 128 - up * 8, 40], [-66, 158 + (gone ? 8 : 6), 41], [sx + wag, sy, 40]], CAMEL, { w: [2.8, 7], ink: NIGHT, blunt: 0.16, inside: (g, s, N) => { F.combed(g, s, N, 0.2, NIGHT, 8); } }); at(g, sx + wag, sy, gone ? -1.1 : 0, 1, () => { dot(g, -2, 0.6, 9, 17, NIGHT); });
      // bless you
      if (boom) { at(g, -4, 218, 0, 1, () => { for (let i = 0; i < 11; i++) { const a = 1.2 + i * 0.19 + hash(i) * 0.1, d = 34 + (1 - boom) * (90 + (i % 3) * 34), r = (5 + (i * 3) % 5) * boom; F.drop(g, Math.cos(a) * d * 1.5, Math.sin(a) * d * 0.62, r, a, BONE, NIGHT); } }); for (const [a, l] of [[2.7, 40], [3, 52], [3.4, 40], [0.4, 40], [0.05, 50], [-0.3, 40]]) line(g, [[Math.cos(a) * 92, 205 + Math.sin(a) * 60, 1], [Math.cos(a) * (92 + l * 0.6), 205 + Math.sin(a) * (60 + l * 0.6), 7 * boom], [Math.cos(a) * (92 + l), 205 + Math.sin(a) * (60 + l), 1]], SUN); }
      // it was a pleasure
      if (open) at(g, 0, 258, Math.sin(t * 1.6) * 0.05, 1, () => { const z = 66 * open; bang(g, 0, 0, z * 0.78, 6, SUN, NIGHT, 12); if (z > 4) thing(g, q.item, 0, 0, z, t); });
      g.restore(); if (deal) yours(g, t, u, shake, jerk, came);
    },
  });
  /* you, shaking on it. And then you are the one who is holding it */
  function yours(g, t, u, shake, jerk, came) {
    const inn = smooth(0.02, 0.22, u), off = u > 0.62, x = off ? lerp(-178, -150, came) : lerp(-300, -178, inn), y = off ? lerp(196, 214, came) : 196 + jerk * 12, a = off ? lerp(0, -0.5, came) + Math.sin(t * 2.1) * 0.04 : jerk * 0.1;
    if (u > 0.6 && u < 0.7) bang(g, -120, 180, 62, 9, SUN, NIGHT, 11);
    if (off) at(g, x + 6, y - 6, a - 0.9, 1.25, () => { g.translate(92, 0); g.scale(-1, 1); hand(g, 56); });
    tube(g, [[x - 80, y + 150, 66], [x - 44, y + 74, 58], [x - 10, y + 22, 48]], TEAL, { w: [2.8, 8], ink: NIGHT, inside: (g, s, N) => F.combed(g, s, N, 0.16, NIGHT, 7) }); at(g, x, y, a, 1.1, () => { dot(g, 1, 3, 25, 22, NIGHT); dot(g, 0, 1, 21, 18, BONE); for (let i = 0; i < 4; i++) tube(g, [[-8 + i * 2, -11 + i * 8.4, 12], [10, -14 + i * 9, 12.4], [16, -12 + i * 9, 11]], BONE, { w: [1.6, 4], ink: NIGHT }); dot(g, -4, 2, 14, 13, BONE); tube(g, [[-10, -10, 13], [4, -20, 12], [15, -19, 10]], BONE, { w: [1.6, 4], ink: NIGHT }); });
  }
  /* the legs have understood */
  function caught(g, t, u, q, Q) {
    const X = COATX, run = part(u, 0.24, 1.6), fall = inCubic(part(u, 0.84, 1.04)), flat = u > 1.04, look = smooth(0.5, 0.62, u);
    { const x = lerp(X + 20, 172, outCubic(part(u, 0.24, 0.8))), y = lerp(208, 202, part(u, 0.3, 1)), z = lerp(1.04, 0.86, part(u, 0.3, 1)), b = Math.abs(Math.sin(t * 13)) * 9, sx = x + 24;
      // running takes no time at all if you leave the talking part behind
      for (let i = 0; i < 4; i++) { const k = (t * 2.2 + i / 4) % 1; dot(g, x - 40 - k * 50, y + 70 * z - k * 16, (4 + k * 12) * (1 - k) + 3, (4 + k * 10) * (1 - k) + 3, NIGHT); dot(g, x - 40 - k * 50, y + 70 * z - k * 16, (4 + k * 12) * (1 - k), (4 + k * 10) * (1 - k), BONE); }
      at(g, x, y - b, 0.16, z, () => { for (let i = 0; i < 5; i++) { const a = t * 17 + i / 5 * TAU; line(g, [[0, 58, 13], [Math.cos(a) * 14, 66 + Math.sin(a) * 9, 13], [Math.cos(a) * 25, 74 + Math.sin(a) * 15, 13]], NIGHT); at(g, Math.cos(a) * 28, 76 + Math.sin(a) * 16, a * 0.2, 1, () => { dot(g, 0, 0, 12, 8, NIGHT); dot(g, -1, -1, 8, 4.6, BONE); }); }
        blot2(g, [-30, 30, -30, 60, -22, 70, 20, 70, 32, 62, 28, 30], NIGHT); blot2(g, [-26, 30, -26, 58, -20, 66, 10, 66, 16, 50, 14, 30], SUN); for (const s of [-1, 1]) { const w = Math.sin(t * 26 + s) * 6; line(g, [[s * 24, 38, 15], [s * 44, 26 + w, 14], [s * 52, 6 + w, 13]], NIGHT); line(g, [[s * 24, 38, 8], [s * 44, 26 + w, 8], [s * 52, 6 + w, 8]], BONE); }
        for (const s of [-1, 1]) dot(g, s * 34, -24, 13, 13, NIGHT); dot(g, 0, 0, 43, 38, NIGHT); g.save(); g.beginPath(); g.ellipse(0, 0, 39, 34, 0, 0, TAU); g.clip(); g.translate(0, -2); legs(g, t, Q, { look: [0.7, 0], squeeze: 0, wide: 1, grin: true }); g.restore(); }); }
    g.translate(X, 314); g.scale(0.94, 0.94); g.translate(-X, -314);
    // the shoes were never going to come along
    for (const s of [-1, 1]) at(g, X + s * 38, 312, s * 0.05, 1.08, () => { cut(g, Q.shoe, NIGHT, null, BONE); dot(g, -s * 4, -15, 11, 4, HOT); line(g, [[-24, -6, 0.8], [-20, -12, 3.4], [-10, -14, 0.8]], BONE); });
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
  /* one fountain. s side, f 0..1 how hard, sag how far it still falls */
  function fountain(g, t, x, y, s, f, seed) {
    if (f < 0.03) return; const P = [], reach = 34 + f * 70, high = 20 + f * 56; for (let i = 0; i < 10; i++) { const k = i / 9; P.push([x + s * (reach * k * 1.25), y - high * hop(Math.min(1, k * 0.62)) * 0.9 + k * k * 150 * (0.62 + f * 0.38), (9 + k * 15 + Math.sin(t * 17 - i * 1.7 + seed) * 2.4) * (0.4 + f * 0.6)]); }
    line(g, P.map(([a, b, w]) => [a + 0.6, b + 0.6, w + 7]), NIGHT); line(g, P, WET); line(g, P.slice(0, 8).map(([a, b, w], i) => [a - s * w * 0.2, b - w * 0.16, i % 7 ? w * 0.24 : 0.6]), BONE);
    { const [a, b, w] = P[9]; for (const [k, c] of [[3.4, NIGHT], [0, BONE]]) for (let i = 0; i < 5; i++) dot(g, a + (i - 2) * w * 0.42, b + 2 + Math.abs(i - 2) * 1.6 - Math.abs(Math.sin(t * 11 + i * 2)) * 5, w * (0.3 - Math.abs(i - 2) * 0.05) + k, w * (0.3 - Math.abs(i - 2) * 0.05) + k, c); }
    for (let i = 0; i < 4; i++) { const k = (t * 1.5 + i / 4 + seed * 0.13) % 1, a = reach * k * (1.4 + (i % 2) * 0.36); F.drop(g, x + s * a, y - high * hop(Math.min(1, k * 0.62)) * (1.24 + (i % 3) * 0.12) + k * k * 130, (4.4 + (i % 2) * 1.6) * f, Math.PI / 2 - s * (0.9 - k), WET, NIGHT); }
  }
  /* 0,0 is the middle of her face. o: cry 0..1, peek 0..1 one eye, look, wide both eyes, chew 0..1, smile */
  function girl(g, t, Q, o) {
    const wob = o.cry * Math.sin(t * 31) * 1.2; for (const s of [-1, 1]) at(g, s * 47, -26, s * (0.3 + Math.sin(t * 2.1 + s) * 0.05 + o.cry * Math.sin(t * 23 + s) * 0.05), 1, () => { g.scale(s, 1); Q.bun.draw(g, NIGHT, NIGHT); Q.bunHi.fill(g, BONE); dot(g, 1, 6, 10.6, 9.6, NIGHT); dot(g, 0.6, 5.4, 7.4, 6.4, HOT); });
    dot(g, 0, -8, 59, 55, NIGHT); cut(g, Q.gface, BONE, (g) => { Q.gfaceSh.fill(g, NIGHT); }); Q.fringe.fill(g, NIGHT); line(g, [[-30, -45, 1], [-14, -51, 5], [4, -52, 1]], BONE);
    for (const s of [-1, 1]) { const x = s * 22, y = -3, open = o.wide || (s < 0 && o.peek > 0.1); if (open) { peep(g, s, { x, y, r: o.wide ? 14.6 : 13.6, look: o.look, pupil: o.wide ? 0.66 : 0.44, lid: o.wide ? blink(t, 3.3, 1) : 1 - o.peek * 0.86, low: o.wide ? 0 : 0.2 }, { lid: BONE, rim: 3.4 }); if (o.wide) dot(g, x - 5, y - 6, 3.4, 3.4, BONE); } else { line(g, [[x - 15, y + 5, 2], [x, y - 6, 7], [x + 15, y + 5, 2]], NIGHT); for (const d of [-1, 1]) line(g, [[x + s * 16, y + d * 3, 3], [x + s * 23, y + d * 7 - 1, 0.8]], NIGHT); }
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
    for (const s of [-1, 1]) { dot(g, s * 13, -46 + b, 11, 11, NIGHT); dot(g, s * 13, -46 + b, 6, 6, HOT); } dot(g, 0, -33 + b, 16.4, 14, NIGHT); for (const s of [-1, 1]) peep(g, s, { x: s * 6.6, y: -36 + b, r: 5.4, look, pupil: 0.46, lid: Math.max(0.34, blink(t, 4.3, s < 0 ? 0 : 0.02)), ang: 0.16 }, { rim: 0, lid: NIGHT, white: SUN }); dot(g, 0, -27 + b, 3, 2.4, BONE); for (const s of [-1, 1]) for (const d of [0, 1]) line(g, [[s * 5, -26 + d * 2 + b, 1.4], [s * 20, -29 + d * 6 + b, 0.6]], BONE);
    at(g, 13, -14, lerp(-0.9, -0.14 + wet * Math.sin(t * 29) * 0.03, up), 1, () => { line(g, [[0, 8, 5], [0, -52, 5]], NIGHT); line(g, [[0, 6, 2], [0, -52, 2]], BONE); const w = lerp(9, 42, up); g.translate(0, -48); g.fillStyle = NIGHT; g.beginPath(); g.moveTo(-w - 3, 4); g.quadraticCurveTo(-w, -34, 0, -37); g.quadraticCurveTo(w, -34, w + 3, 4); g.closePath(); g.fill(); for (let i = -2; i < 2; i++) { const a = i / 2 * w, c = (i + 1) / 2 * w; g.fillStyle = i % 2 ? HOT : BONE; g.beginPath(); g.moveTo(a + 1, 0); g.quadraticCurveTo(a * 0.9, -26, 0, -33); g.quadraticCurveTo(c * 0.9, -26, c - 1, 0); g.quadraticCurveTo((a + c) / 2, -7, a + 1, 0); g.fill(); } line(g, [[0, -34, 4], [0, -43, 3]], NIGHT); });
    dot(g, 12, -13, 5, 4.4, NIGHT); dot(g, 12, -13.4, 3, 2.6, BONE);
  }
  scene('secondgrader', {
    seed: 460000, picks: ['give', 'walk'], dur: [1.5, 1.5], eye: (q) => (q.pick === 1 ? lerp(118, 178, smooth(0.5, 0.52, q.u)) : 118),
    make(Q) {
      Q.back = bake((g) => {
        I.seed(460100); g.fillStyle = NIGHT; g.fillRect(-260, -50, 520, 420);
        // the stairs, and the other stairs. A light somewhere on the left
        for (let i = 0; i < 6; i++) { const y = 36 + i * 50, x = -74 + i * 2; if (i) cut(g, form(`${x - 170},${y}! ${x},${y}! ${x},${y + 36}! ${x - 170},${y + 36}!`, { w: [1.4, 4], rough: 0.8 }), TEAL, (g) => { blot(`${x - 40 - i * 7},${y - 6}! ${x + 9},${y - 6}! ${x + 9},${y + 46}! ${x - 30 - i * 7},${y + 46}!`, { rough: 1 }).fill(g, NIGHT); feather(`${x - 40 - i * 7},${y} ${x - 32 - i * 7},${y + 36}`, { n: 6, len: [8, 26], w: 7, dir: Math.PI, flat: 1 }).fill(g, NIGHT); });
          if (i) { form(`${x - 176},${y - 12}! ${x + 3},${y - 12}! ${x + 1},${y + 2}! ${x - 176},${y + 2}!`, { w: [1.6, 4], rough: 0.8 }).draw(g, BONE, NIGHT); }
          const X = -58 + i * 2; cut(g, form(`${X},${y}! 250,${y}! 250,${y + 36}! ${X},${y + 36}!`, { w: [1.4, 4], rough: 0.8 }), TEAL, (g) => { blot(`${120 - i * 9},${y - 6}! 260,${y - 6}! 260,${y + 46}! ${132 - i * 9},${y + 46}!`, { rough: 1 }).fill(g, NIGHT); feather(`${120 - i * 9},${y} ${132 - i * 9},${y + 36}`, { n: 6, len: [10, 34], w: 7, dir: Math.PI, flat: 1 }).fill(g, NIGHT); });
          form(`${X - 2},${y - 12}! 250,${y - 12}! 250,${y + 2}! ${X},${y + 2}!`, { w: [1.6, 4], rough: 0.8 }).draw(g, TEAL, NIGHT); if (i > 1) { blot(`${X},${y - 10}! ${158 - i * 9},${y - 10}! ${148 - i * 9},${y}! ${X + 2},${y}!`, { rough: 0.8 }).fill(g, BONE); feather(`${156 - i * 9},${y - 10} ${148 - i * 9},${y}`, { n: 3, len: [6, 16], w: 4, dir: 0, flat: 1 }).fill(g, BONE); } }
        blot('-250,-60! 250,-60! 250,18 120,40 40,20 -40,38 -120,22 -250,46!', { rough: 1.8 }).fill(g, NIGHT); feather('-240,40 -120,22 -40,38 40,20 120,40 240,18', { n: 40, len: [6, 24], w: 9, dir: Math.PI / 2, flat: 1 }).fill(g, NIGHT);
        // the rail between here and there
        cut(g, form('-86,34! -62,34! -56,350! -92,350!', { w: [2.4, 6] }), HOT, (g) => { blot('-72,20! -40,20! -40,360! -76,360! -70,200', { rough: 1 }).fill(g, NIGHT); }); dot(g, -73, 20, 21, 21, NIGHT); dot(g, -74, 19, 16, 16, HOT); blot('-66,2! -50,2! -50,40! -80,40! -68,30 -62,18', { rough: 0.6 }).fill(g, NIGHT); dot(g, -80, 12, 4, 3, BONE, -0.6);
        // lunch. It went down one step at a time
        at(g, -150, 67, -0.5, 1, () => { form('-26,-17! 26,-17! 27,17! -27,17!', { w: [2.2, 6] }).draw(g, SUN, NIGHT); quad(g, [-26, -3, 27, -3, 27, 3, -26, 3], NIGHT); brush('-9,-18,4.4 -8,-28,5 8,-28,5 9,-18,4.4').fill(g, NIGHT); dot(g, 0, 0, 5, 5, NIGHT); dot(g, 0, 0, 2.6, 2.6, BONE); });
        for (const [x, y, a] of [[-196, 128, 0.1], [-130, 176, -2.9]]) at(g, x, y, a, 1, () => { form('-19,8! -17,-9 0,-15 17,-9 20,8!', { w: [2, 5] }).draw(g, BONE, NIGHT); brush('-19,2,1 -6,5,5 8,2,4 19,4,1').fill(g, HOT); brush('-15,-2,.8 0,-6,1.8 14,-3,.8').fill(g, NIGHT); });
        at(g, -122, 119, 0, 1, () => { dot(g, 1, 1, 13, 12.4, NIGHT); dot(g, 0, 0, 10, 9.4, HOT); dot(g, -3.6, -3, 2.4, 2, BONE); line(g, [[0, -9, 3], [3, -16, 2]], NIGHT); });
        // spaghetti day
        const R = rnd(4607); for (let i = 0; i < 9; i++) { const x = -214 + i * 7 + R.range(-4, 4), l = R.range(18, 58), q = [[x, 220, 1], [x + R.range(-9, 9), 232, 1], [x + R.range(-7, 7), 236 + l * 0.6, 1], [x + R.range(-12, 12), 238 + l, 1]]; line(g, q.map(([a, b]) => [a, b, 6.4]), NIGHT); line(g, q.map(([a, b]) => [a, b, 2.8]), BONE); } blot('-224,224! -214,204 -190,198 -166,206 -156,224!', { rough: 1 }).fill(g, NIGHT); blot('-218,221! -208,208 -190,203 -172,209 -162,221!', { rough: 1 }).fill(g, HOT);
      }, all());
      Q.gface = form('0,-46 -34,-42 -51,-14 -50,16 -34,42 0,51 34,42 50,16 51,-14 34,-42', { w: [2.8, 7] }); Q.gfaceSh = merge(blot('34,-60! 80,-60! 80,70! -8,70! 22,48 38,26 42,0 38,-24', { rough: 1 }), feather('40,-20 42,2 37,26 20,48', { n: 10, len: [4, 13], w: 6, dir: Math.PI, flat: 1 }));
      Q.fringe = blot('-58,2! -60,-34 -36,-60 0,-64 38,-60 60,-32 57,4! 48,-14 42,-28! 34,-20 26,-32! 12,-22 4,-34! -8,-23 -20,-34! -30,-20 -40,-28! -48,-12', { rough: 0.8 });
      Q.bun = form('-6,2! 6,-16 24,-22 36,-10 34,10 46,22! 26,28 8,22 -4,14!', { w: [2, 5] }); Q.bunHi = brush('12,-9,1 24,-13,4 29,-2,1');
      Q.dress = form('-24,42! -40,62 -58,110! -30,120 0,116 30,121 60,110! 42,62 24,42! 0,50', { w: [2.8, 7] }); Q.dressSh = merge(blot('26,40! 80,40! 80,130! 16,130! 32,100 22,76', { rough: 1.2 }), feather('28,52 22,76 32,100 20,120', { n: 10, len: [6, 18], w: 7, dir: Math.PI, flat: 1 }), brush('-22,66,.8 -28,86,3.6 -24,108,1'), brush('2,72,.8 -1,90,3.4 3,110,1'));
      Q.boot = form('-16,12! -17,-6 -8,-15 7,-15 17,-5 17,12!', { w: [2, 5.4] });
      Q.star = form('0,-34! 10,-12 34,-10! 16,7 22,31! 0,19 -22,31! -16,7 -34,-10! -10,-12', { w: [1.8, 4.6], rough: 0.4 });
    },
    draw(g, t, q, Q) {
      const u = q.u, give = q.pick === 0, walk = q.pick === 1; g.save(); if (walk && u > 0.52) { nobody(g, t, u, q, Q); g.restore(); return; } Q.back.draw(g);
      /* she stops to see whether it is working */
      const c = (q.clock + 1.4) % 7, hush = smooth(3.6, 3.75, c) * (1 - smooth(5.3, 5.36, c)) * q.still, wah = c > 5.3 ? (1 - part(c, 5.4, 6.6)) * q.still : 0, stop = give ? smooth(0.2, 0.3, u) : hush, cry = (1 - stop) * (0.72 + wah * 0.28 + Math.sin(t * 2.2) * 0.05), peek = smooth(3.85, 4.1, c) * (1 - smooth(5.1, 5.25, c)) * q.still, y0 = 104 - wah * 5 * (0.5 + 0.5 * Math.sin(t * 26)) + Math.sin(t * 2.2) * 1.4, got = give && u > 0.34, out = give ? spring(u, 0.86, 0.3, 2) : 0, gz = give ? part(u, 0.02, 0.3) : 0;
      quake(g, t, wah > 0.7 ? (wah - 0.7) * 1.4 : 0);
      // what has come out of her so far
      { const w = 40 + Math.sin(t * 3) * 3; for (const [k, col] of [[5, NIGHT], [0, WET]]) { g.fillStyle = col; g.beginPath(); g.moveTo(HERX - 34 - k, 206); for (let i = 0; i < 4; i++) { const y = 224 + i * 50; g.lineTo(HERX - w - i * 9 - k - Math.sin(t * 5 + i) * 2, y); g.lineTo(HERX - w - i * 9 - 5 - k, y + 38); g.lineTo(HERX - w - i * 9 - 17 - k, y + 48); } for (let i = 3; i >= 0; i--) { const y = 224 + i * 50; g.lineTo(HERX + w + i * 9 + 17 + k, y + 48); g.lineTo(HERX + w + i * 9 + 5 + k, y + 38); g.lineTo(HERX + w + i * 9 + k + Math.sin(t * 5 + i * 2) * 2, y); } g.lineTo(HERX + 34 + k, 206); g.closePath(); g.fill(); }
        for (let i = 0; i < 9; i++) { const k = (t * 0.7 + i * 0.37) % 1, x = HERX + ((i * 29) % 84) - 42, y = 224 + k * 104; line(g, [[x, y, 0.8], [x + 1, y + 11, 3.6], [x, y + 22, 0.8]], i % 3 ? BONE : TEAL); } for (const y of [224, 274]) line(g, [[HERX - w - 12, y - 4, 1], [HERX, y - 2, 4], [HERX + w + 12, y - 4, 1]], BONE); }
      // sitting
      at(g, HERX, 104, 0, 1, () => { for (const s of [-1, 1]) { tube(g, [[s * 18, 104, 25], [s * 25, 118, 23], [s * 24, 142, 20]], BONE, { w: [2.2, 5.6], ink: NIGHT }); line(g, [[s * 24 - 10, 134, 5], [s * 24 + 10, 133, 5]], HOT); at(g, s * 27, 156 + (cry > 0.3 ? Math.max(0, Math.sin(t * 13 + s)) * -5 : 0), s * -0.1, 1, () => cut(g, Q.boot, HOT, (g) => { quad(g, [-20, 5, 20, 5, 20, 14, -20, 14], BONE); if (s > 0) quad(g, [4, -20, 20, -20, 20, 14, 7, 14], NIGHT); })); }
        cut(g, Q.dress, SUN, (g) => { Q.dressSh.fill(g, NIGHT); for (const [x, y] of [[-34, 84], [-10, 98], [-14, 70], [-44, 104], [10, 104]]) dot(g, x, y, 4.4, 4.4, HOT); }); });
      const arm = (s, hx, hy) => { tube(g, [[HERX + s * 30, 160, 23], [HERX + s * 47, 180, 21], [hx, hy, 17]], BONE, { w: [2.2, 5.6], ink: NIGHT }); tube(g, [[HERX + s * 24, 152, 26], [HERX + s * 38, 167, 27]], SUN, { w: [2, 5], ink: NIGHT, blunt: 0.4 }); };
      const beat = cry > 0.3 ? Math.sin(t * 13) * 5 : 0; if (!(out > 0.05)) { arm(-1, HERX - 26, 207 + beat); dot(g, HERX - 24, 207 + beat, 13, 12, NIGHT); dot(g, HERX - 24.6, 206 + beat, 9.8, 9, BONE); } arm(1, HERX + 26, 207 - beat); dot(g, HERX + 25, 207 - beat, 13, 12, NIGHT); dot(g, HERX + 24.4, 206 - beat, 9.8, 9, BONE);
      at(g, HERX, y0, Math.sin(t * 1.1) * 0.03 + cry * Math.sin(t * 15) * 0.012 - (got ? 0.06 : 0), 1 + wah * 0.05, () => girl(g, t, Q, { cry: give ? cry * (1 - stop) : cry, peek, look: give ? (out > 0.3 ? [-0.1, 0.12] : [-0.4, 0.3]) : q.see(HERX - 22, 104, [-0.55, 0.3]), wide: give && u > 0.22, chew: got && u < 1.06 ? 1 : 0, smile: u > 1.06 }));
      for (const s of [-1, 1]) fountain(g, t, HERX + s * 30, y0 + 2, s, cry * (0.86 + wah * 0.4) * (give && u > 0.3 ? 0 : 1), s * 3); if (hush || (give && u < 1)) F.drop(g, HERX + 30, y0 + 20 + ((t * 0.6) % 1) * 22, 5, Math.PI / 2, WET, NIGHT);
      at(g, -34, 223, 0, 1.2, () => mouse(g, t, stop > 0.5 ? [0.75, -0.5] : q.see(-22, 190, [-0.5, 0.1]), give ? 1 - spring(u, 1, 0.3, 1.4) : lerp(1, 0.62, hush), cry));
      if (wah > 0.4 && !q.calm) for (const [a, l] of [[-2.5, 26], [-2, 32], [-1.57, 26], [-1.1, 32], [-0.6, 26]]) line(g, [[HERX + Math.cos(a) * 84, y0 + Math.sin(a) * 76, 1], [HERX + Math.cos(a) * (84 + l * 0.6), y0 + Math.sin(a) * (76 + l * 0.6), 6], [HERX + Math.cos(a) * (84 + l), y0 + Math.sin(a) * (76 + l), 1]], WET);
      // open wide
      if (give && u < 0.36) { const k = outCubic(gz); sweet(g, lerp(-150, HERX, k), lerp(330, y0 + 26, k) - hop(k) * 40, lerp(30, 9, k), t * 9); } if (give && u > 0.33 && u < 0.42) bang(g, HERX, y0 + 24, 36, 4, SUN, NIGHT, 9);
      // the one she was saving
      if (out > 0.02) { const x = lerp(HERX - 30, -52, out), y = lerp(200, 118, out) + Math.sin(t * 1.7) * 2; tube(g, [[HERX - 30, 160, 23], [HERX - 58, 184, 22], [x + 12, y + 40, 19]], BONE, { w: [2.2, 5.6], ink: NIGHT }); tube(g, [[HERX - 24, 152, 26], [HERX - 42, 170, 27]], SUN, { w: [2, 5], ink: NIGHT, blunt: 0.4 });
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.2 + Math.sin(t * 0.8) * 0.12, r = 80 * out; if (Math.cos(a) < 0.5) line(g, [[x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, 1], [x + Math.cos(a) * r, y + Math.sin(a) * r, 6], [x + Math.cos(a) * r * 1.24, y + Math.sin(a) * r * 1.24, 1]], i % 2 ? BONE : SUN); }
        /* the very one you are going to get */
        if (q.item && BT.Stickers && BT.Stickers.ART[q.item]) at(g, x, y - 6, -0.1 + Math.sin(t * 1.7) * 0.06, 1, () => BT.Stickers.draw(g, q.item, 0, 0, 142 * out, { t, shadow: false })); else
        at(g, x, y, -0.16 + Math.sin(t * 1.7) * 0.07, out * 1.3, () => { g.save(); g.scale(1.6, 1.6); Q.star.draw(g, BONE, NIGHT); g.restore(); Q.star.draw(g, SUN, NIGHT); Q.star.within(g, (g) => blot2(g, [12, -40, 50, -40, 50, 50, -4, 50, 12, 20, 16, 0], NIGHT)); for (const s of [-1, 1]) { dot(g, s * 7 - 2, -2, 3.6, 5, NIGHT); dot(g, s * 7 - 3, -4, 1.2, 1.6, BONE); } line(g, [[-10, 6, 1], [-2, 12, 3.4], [7, 6, 1]], NIGHT); });
        dot(g, x + 9, y + 42, 13.6, 11.6, NIGHT); dot(g, x + 8.6, y + 41, 10.4, 8.6, BONE); tube(g, [[x + 2, y + 41, 11], [x - 3, y + 31, 10]], BONE, { w: [1.6, 4], ink: NIGHT }); }
      if (walk) { const k = smooth(0.1, 0.5, u); lids(g, -30 + 200 * k, -30 + 220 * k, 350 - 180 * k, 350 - 160 * k); }
      g.restore();
    },
  });
  /* nobody saw */
  function nobody(g, t, u, q, Q) {
    const k = u - 0.52, op = smooth(0, 0.2, k); g.fillStyle = NIGHT; g.fillRect(-260, -50, 520, 460);
    // a long way back there
    quad(g, [-46, -30, -14, -30, 74, 108, -122, 108], TEAL); for (let i = 0; i < 3; i++) quad(g, [-90 - i * 16, 84 + i * 14, 38 + i * 16, 84 + i * 14, 40 + i * 16, 90 + i * 14, -92 - i * 16, 90 + i * 14], BONE);
    for (const [d, c] of [[4, NIGHT], [0, WET]]) blot2(g, [-40 - d, 82, -48 - d, 100, -40 - d, 124, -74 - d, 150, -60 - d, 190, -150 - d, 300, -160 - d, 360, 130 + d, 360, 90 + d, 280, 10 + d, 200, 22 + d, 150, -14 + d, 122, -14 + d, 82], c); for (let i = 0; i < 7; i++) { const a = (t * 0.34 + i / 7) % 1, y = 92 + a * a * 220, w = 6 + a * 26; line(g, [[-32 + Math.sin(i * 3) * a * 54 - w, y, 0.8], [-32 + Math.sin(i * 3) * a * 54, y + 3, 1 + a * 5], [-32 + Math.sin(i * 3) * a * 54 + w, y, 0.8]], i % 2 ? BONE : TEAL); }
    at(g, -30, 50, 0, 0.36, () => { cut(g, Q.dress, SUN, (g) => Q.dressSh.fill(g, NIGHT)); girl(g, t, Q, { cry: 0.8, peek: 0, look: [0, 0], wide: 0, chew: 0, smile: 0 }); for (const s of [-1, 1]) fountain(g, t, s * 30, 2, s, 0.8, s * 3); });
    // your hand, and what is in it
    const h = spring(k, 0.06, 0.34, 1.5), y = lerp(400, 214, h) + Math.sin(t * 1.3) * 2; at(g, -10, y, -0.04, 1.1, () => { tube(g, [[34, 180, 96], [22, 100, 84], [10, 56, 84]], TEAL, { w: [3, 9], ink: NIGHT, blunt: 0.2 });
      for (const [a, b, c, d, w] of [[-44, -6, -58, -58, 27], [-17, -20, -23, -86, 28], [12, -21, 15, -84, 28], [40, -9, 50, -62, 25]]) tube(g, [[a, b + 26, w + 3], [(a + c) / 2, (b + d) / 2, w], [c, d, w - 5]], BONE, { w: [2.6, 7], ink: NIGHT }); tube(g, [[44, 44, 34], [80, 22, 30], [96, -10, 24]], BONE, { w: [2.6, 7], ink: NIGHT }); dot(g, 2, 26, 64, 52, NIGHT); dot(g, 0, 23, 58, 46, BONE); blot2(g, [36, 66, 58, 40, 60, 10, 76, 40, 50, 80, 0, 90, -30, 78, 10, 72], NIGHT); line(g, [[50, 8, 1], [30, 26, 4.4], [26, 58, 1]], NIGHT); for (const [a, b] of [[-37, -27], [-20, -42], [13, -42], [46, -30]]) line(g, [[a - 10, b, 0.8], [a, b + 3, 3], [a + 10, b, 0.8]], NIGHT);
      // you did
      const lit = [[-40, 6, 0], [-2, -14, 1], [35, 4, 2], [-22, 43, 3], [21, 42, 4]]; for (const [x, yy, i] of lit) { const wake = part(k, 0.5 + i * 0.07, 0.6 + i * 0.07); at(g, x, yy, 0, 1, () => { if (wake < 0.5) sweet(g, 0, 0, 16, 0.4 + i); else { at(g, 0, 0, [2.7, 1.57, 0.4, 2.2, 0.9][i], 1.5, () => { for (const s of [-1, 1]) { quad(g, [s * 7, 0, s * 20, -9, s * 16.4, 0, s * 20, 9], NIGHT); quad(g, [s * 8, 0, s * 17, -5.6, s * 14, 0, s * 17, 5.6], HOT); } }); peep(g, i % 2 ? 1 : -1, { x: 0, y: 0, r: 15, look: q.see(x - 10, y + yy, [Math.sin(t * 0.6) * 0.1, -0.05]), pupil: 0.27, lid: Math.max(1 - (wake - 0.5) * 2, 0.12, blink(t, 3.6 + i * 0.3, i * 1.3)) }, { iris: HOT, lid: HOT, rim: 3.4 }); } }); } });
    if (op < 1) lids(g, 170 - 210 * op, 190 - 230 * op, 170 + 200 * op, 190 + 200 * op);
  }

  // ============================================================ THE TIME CAPSULE. The class of 1974 has not gone anywhere
  const MINT = '#86efc4';
  /* two of the eyes in the box, and the hair that goes with them. i which of them, up 0..1 how far he has come */
  function pal(g, t, i, up, look, wide) {
    if (i === 0) { dot(g, 0, -12, 46, 42, NIGHT); for (let k = 0; k < 11; k++) { const a = -Math.PI + k / 10 * Math.PI; dot(g, Math.cos(a) * 41, -14 + Math.sin(a) * 38, 11, 11, NIGHT); } line(g, [[-36, -34, 1], [-22, -47, 4.4], [-4, -52, 1]], BONE); dot(g, 0, 4, 28, 27, NIGHT); dot(g, 0, 3, 24.6, 23.6, BONE); quad(g, [-27, -18, 27, -18, 26, -8, -26, -8], NIGHT); quad(g, [-25, -16, 25, -16, 24, -10, -24, -10], HOT); }
    if (i === 1) { blot2(g, [-27, 40, -32, -8, -20, -34, 0, -38, 20, -34, 32, -8, 27, 40], NIGHT); dot(g, 0, 2, 21, 23, BONE); blot2(g, [-24, 14, -24, -22, 0, -28, 0, -20, -12, -8, -16, 14], NIGHT); blot2(g, [24, 14, 24, -22, 0, -28, 0, -20, 12, -8, 16, 14], NIGHT); }
    if (i === 2) { dot(g, 0, 0, 27, 26, NIGHT); dot(g, 0, 2, 23, 22, BONE); blot2(g, [-27, 4, -28, -24, -6, -34, 20, -30, 28, 0, 18, -14, -8, -12, -22, -10], NIGHT); dot(g, 2, 15, 11, 5, NIGHT); dot(g, -8, 13.6, 5, 3, NIGHT, 0.3); }
    const col = [SUN, BONE, BONE][i], r = [11, 9, 9.6][i]; for (const s of [-1, 1]) peep(g, s, { x: s * (i ? 9.6 : 12), y: 1, r, look, pupil: wide ? 0.34 : 0.5, lid: Math.max(wide ? 0 : 0.3, blink(t, 3.7, i * 1.1)) }, { white: col, rim: 2.8, lid: i ? BONE : NIGHT }); if (!i) line(g, [[-2, 0, 3], [2, 0, 3]], NIGHT); line(g, i === 0 ? [[-9, 17, 1], [0, 20, 3.4], [9, 16, 1]] : [[-6, i === 1 ? 14 : 20, 1], [0, i === 1 ? 15 : 21, 2.6], [6, i === 1 ? 14 : 20, 1]], NIGHT);
  }
  /* two fingers. 0,0 the wrist */
  const peace = (g, z) => at(g, 0, 0, 0, z, () => { tube(g, [[-5, -18, 13], [-11, -34, 12], [-15, -49, 10]], BONE, { w: [2, 4.8], ink: NIGHT }); tube(g, [[5, -18, 13], [11, -34, 12], [16, -48, 10]], BONE, { w: [2, 4.8], ink: NIGHT }); dot(g, 1, -12, 17.4, 15, NIGHT); dot(g, 0, -13, 14, 12, BONE); for (const y of [-14, -7]) line(g, [[4, y, 1], [12, y - 1, 3]], NIGHT); tube(g, [[-10, -8, 11], [2, -13, 10]], BONE, { w: [1.6, 4], ink: NIGHT }); });
  /* he has read the rest of the sign. 0,0 where he comes out of the ground */
  function mole(g, t, look, Q, scared) {
    const b = Math.sin(t * 1.9) * 1.2 + scared * 13; g.save(); g.beginPath(); g.rect(-60, -110, 130, 112); g.clip(); g.translate(0, b - 15); blot2(g, [-28, 40, -30, -26, -20, -48, 0, -54, 20, -48, 30, -26, 28, 40], NIGHT); line(g, [[-24, -26, 1], [-18, -42, 3.6], [-6, -49, 1]], TEAL); for (const s of [-1, 1]) peep(g, s, { x: s * 9.6 - 2, y: -33, r: 9, look, pupil: scared ? 0.24 : 0.4, lid: scared ? 0 : Math.max(0.16, blink(t, 4.7, 2)) }, { white: SUN, rim: 0, lid: NIGHT }); ring(g, -11.6, -33, 9.6, 9.6, 2, BONE); ring(g, 7.6, -33, 9.6, 9.6, 2, BONE); dot(g, -2, -20, 8, 6, BONE); dot(g, -2, -21, 5.6, 4.4, HOT);
      at(g, -4, 0, -0.05 + Math.sin(t * 1.9 - 0.6) * 0.03, 1, () => { Q.bit.draw(g, BONE, NIGHT); pen(g, 'IT IS QUIET', 1, 0.6, 10.8, 0.02, NIGHT, 'Display'); }); for (const s of [-1, 1]) { const x = -4 + s * 43; dot(g, x, 3, 9, 8, NIGHT); dot(g, x, 2.4, 6, 5.4, HOT); for (const d of [-4, 0, 4]) line(g, [[x + d, 0, 3], [x + d - s * 2, -7, 0.8]], BONE); } g.restore(); quad(g, [-46, 0, 52, -2, 60, 16, -54, 18], NIGHT); for (const x of [-44, -26, 24, 46]) dot(g, x, 2, 11, 7, NIGHT);
  }
  scene('capsule', {
    seed: 470000, picks: ['bury', 'dig'], dur: [1.6, 1.5], eye: (q) => (q.pick < 0 ? 172 : lerp(172, q.pick ? 150 : 178, smooth(0.3, 0.7, q.u))),
    make(Q) {
      Q.back = bake((g) => {
        I.seed(470100); g.fillStyle = MINT; g.fillRect(-260, -50, 520, 420); dot(g, -120, 46, 40, 40, BONE); for (const [x, y, r] of [[-134, 34, 7], [-108, 58, 9], [-126, 68, 4]]) { dot(g, x, y, r, r * 0.8, NIGHT); dot(g, x + 1.6, y + 1.6, r * 0.9, r * 0.7, BONE); }
        blot('-250,-60! 250,-60! 250,4 120,-6 0,6 -120,-4 -250,8!', { rough: 1.6 }).fill(g, NIGHT); feather('-240,6 -120,-4 0,6 120,-6 240,4', { n: 46, len: [5, 22], w: 9, dir: Math.PI / 2, flat: 1 }).fill(g, NIGHT);
        // the school, with one light on
        blot('86,190! 86,96! 104,96! 104,74! 128,54! 150,74! 150,96! 250,94! 250,190!', { rough: 1.2 }).fill(g, NIGHT); for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) if ((r * 5 + c * 3) % 4) quad(g, [100 + c * 26, 110 + r * 30, 114 + c * 26, 110 + r * 30, 114 + c * 26, 126 + r * 30, 100 + c * 26, 126 + r * 30], r === 0 && c === 2 ? SUN : TEAL); dot(g, 127, 78, 8, 8, BONE); line(g, [[127, 78, 2], [127, 72.6, 2]], NIGHT); line(g, [[127, 78, 2], [131, 80, 2]], NIGHT);
        blot('-250,160! -190,150 -170,166 -150,146 -120,160 -96,170 -60,164 0,176 250,168! 250,220! -250,220!', { rough: 1.8 }).fill(g, NIGHT);
        // the lawn, and the hole in it
        cut(g, form('-250,186! -120,176 0,180 120,175 250,184! 250,360! -250,360!', { w: [2, 5], rough: 1.6 }), TEAL, (g) => { blot('214,160! 270,160! 270,370! 190,370! 212,300 200,240 220,200', { rough: 1.6 }).fill(g, NIGHT); feather('218,180 200,240 212,300 192,350', { n: 16, len: [10, 34], w: 10, dir: Math.PI, flat: 1 }).fill(g, NIGHT); const R = rnd(4711); for (let i = 0; i < 34; i++) { const x = R.range(-236, 200), y = R.range(192, 300); brush(`${x},${y},3 ${x - 2},${y - 7},2 ${x - 6},${y - 13},.6`).fill(g, NIGHT); brush(`${x + 4},${y},3 ${x + 7},${y - 10},.6`).fill(g, NIGHT); } });
        feather('-240,186 -120,176 0,180 120,175 240,184', { n: 80, len: [4, 14], w: 5, dir: -Math.PI / 2, flat: 1 }).fill(g, NIGHT);
        blot('-104,262 -96,236 -50,224 10,222 70,226 104,240 110,264 96,300! -92,300!', { rough: 2 }).fill(g, NIGHT); for (const [x, y, r] of [[-112, 268, 17], [-128, 280, 13], [-96, 282, 12], [104, 284, 13]]) { dot(g, x, y, r + 3, r * 0.72 + 3, NIGHT); dot(g, x - 1, y - 1, r, r * 0.72, HOT); blot2(g, [x + r * 0.3, y - r, x + r * 1.3, y - r, x + r, y + r, x - r * 0.4, y + r, x + r * 0.5, y + r * 0.3], NIGHT); }
        // DO NOT OPEN UNTIL
        brush('-150,180,13 -148,262,14', { rough: 0.8 }).fill(g, NIGHT); brush('-151,196,4 -150,250,5').fill(g, BONE); cut(g, form('-206,102! -106,96! -102,120! -112,128! -100,138! -112,150! -104,162! -116,178! -206,186! -210,140', { w: [2.6, 7], rough: 0.7 }), BONE, (g) => { brush('-202,112,.8 -160,109,2 -120,111,.8').fill(g, NIGHT); brush('-204,176,.8 -170,173,2.4 -128,174,.8').fill(g, NIGHT); }); pen(g, 'DO NOT', -160, 121, 20.5, -0.04, HOT, 'Display'); pen(g, 'OPEN', -164, 142, 20.5, -0.03, HOT, 'Display'); pen(g, 'UNTIL', -164, 163, 17, -0.04, NIGHT, 'Display'); for (const [x, y] of [[-199, 108], [-198, 179]]) dot(g, x, y, 2.4, 2.4, NIGHT);
      }, all());
      Q.pole = bake((g) => { I.seed(470300); brush('62,-30,10 63,120,11 64,226,14', { rough: 0.5 }).fill(g, NIGHT); brush('60.4,-30,3 61,120,3.6 61.6,210,4', { rough: 0.4 }).fill(g, BONE); blot('44,228! 48,212! 80,212! 84,228!', { rough: 0.6 }).fill(g, NIGHT); }, [40, -40, 90, 234], { edge: 0.3 });
      // somebody has raised something
      Q.shorts = form('0,0! -62,-3! -70,54! -40,58! -32,28! -22,58! 6,56!', { w: [2.2, 6] });
      Q.shortsSh = merge(brush('4,7,4 -30,6,5 -66,4,4'), brush('-22,8,1 -25,20,3 -26,28,2'), brush('0,30,1 -6,50,5 2,60,8'));
      Q.box = bake((g) => { I.seed(470500); const f = form('-74,0! 74,-2! 68,64! -68,66!', { w: [3, 8] }); f.draw(g, SUN, NIGHT); f.within(g, (g) => { blot('60,-10! 90,-10! 90,80! 50,80! 62,50 55,26', { rough: 1.2 }).fill(g, NIGHT); feather('60,2 55,26 62,50 52,66', { n: 9, len: [6, 20], w: 7, dir: Math.PI, flat: 1 }).fill(g, NIGHT); }); const daisy = (x, y, r, c, m) => { for (const [k, col] of [[3, NIGHT], [0, c]]) for (let i = 0; i < 6; i++) dot(g, x + Math.cos(i / 6 * TAU) * r, y + Math.sin(i / 6 * TAU) * r, r * 0.62 + k, r * 0.62 + k, col); dot(g, x, y, r * 0.7, r * 0.7, m); }; daisy(-46, 18, 9, HOT, BONE); daisy(-20, 46, 6.6, BONE, HOT); daisy(40, 46, 6, HOT, BONE); pen(g, "'74", 10, 27, 32, -0.1, NIGHT, 'Display'); }, [-84, -10, 84, 76], { edge: 0.4 });
      Q.lid = form('-80,6! -78,-14! -60,-22 0,-26 60,-23 78,-15! 80,4!', { w: [2.6, 7] }); Q.bit = form('-52,-12! -40,-6! -30,-14! 20,-13! 46,-15! 50,12! -10,13! -48,14! -38,4!', { w: [2, 5], rough: 0.5 });
      Q.mound = form('-128,300! -110,262 -74,232 -30,214 20,210 66,228 102,258 122,300! 0,308', { w: [3, 9], rough: 1.8 }); Q.moundSh = merge(blot('60,200! 140,200! 140,320! 20,320! 56,284 44,254 70,236', { rough: 1.6 }), feather('66,232 44,254 56,284 26,308', { n: 16, len: [8, 26], w: 8, dir: Math.PI, flat: 1 }), brush('-90,276,1 -64,262,5 -36,270,1'), brush('-50,246,1 -24,234,4.4 0,242,1'), brush('-30,290,1 0,280,4.4 24,288,1'));
      Q.spade = bake((g) => { I.seed(470700); brush('0,-150,9 0,-40,10', { rough: 0.5 }).fill(g, NIGHT); brush('-1,-148,3.4 -1,-46,4').fill(g, SUN); const f = form('-30,-52! 30,-52! 32,-10 18,16 0,26 -18,16 -32,-10', { w: [2.6, 7] }); f.draw(g, BONE, NIGHT); f.within(g, (g) => { blot('8,-60! 50,-60! 50,40! 0,40! 14,-6').fill(g, NIGHT); brush('-20,-40,1 -21,-14,4 -10,8,1').fill(g, TEAL); }); brush('0,-52,6 0,-20,1').fill(g, NIGHT); }, [-40, -160, 40, 34], { edge: 0.4 });
      Q.note = form('-40,-21! 39,-23! 42,20! -39,23!', { w: [2, 5], rough: 0.5 });
    },
    draw(g, t, q, Q) {
      const u = q.u, bury = q.pick === 0, dig = q.pick === 1; g.save(); Q.back.draw(g);
      /* first they knock. Then they look who it is. Then one of them remembers his manners */
      const c = (q.clock + 0.4) % 7.2, knock = c > 2.4 && c < 3.3 ? Math.abs(Math.sin((c - 2.4) * TAU * 1.666)) * q.still : 0, ajar = q.pick < 0 ? 0.24 * smooth(3.6, 3.9, c) * (1 - smooth(6.3, 6.4, c)) : dig ? spring(u, 0.3, 0.3, 2.2) : lerp(1, 0, inCubic(part(u, 0.44, 0.56))) * 0.5, sign = spring(c, 4.5, 0.3, 2.2) * (1 - smooth(5.9, 6.05, c)) * q.still, pry = dig ? part(u, 0, 0.3) : 0;
      // flying the flag
      { const w = Math.sin(t * 2.1); for (const y of [12, 62]) line(g, [[62, y, 3], [50, y + 3, 3]], NIGHT); at(g, 50, 12, 0.04, 1.14, () => { g.transform(1 + w * 0.03, w * 0.1 - 0.02, Math.sin(t * 2.1 - 0.8) * 0.14, 1, 0, 0); cut(g, Q.shorts, BONE, (g) => { for (const [x, y] of [[-14, 20], [-38, 16], [-60, 24], [-10, 42], [-54, 45], [-26, 32]]) love(g, x, y, 0.42, HOT, 0.1); Q.shortsSh.fill(g, NIGHT); }); }); }
      Q.pole.draw(g);
      if (!bury || u < 0.62) { const jx = dig && u < 0.3 ? Math.sin(t * 50) * 3 * pry : 0; at(g, jx, 236 - knock * 5, knock ? Math.sin(c * 21) * 0.02 : 0, 1, () => {
        if (ajar > 0.02) { // the class of 1974
          const e = dig ? spring(u, 0.4, 0.34, 1.7) : 0, L = q.see(0, 220, [Math.sin(t * 0.7) * 0.5, -0.1]); if (dig) { g.save(); g.beginPath(); g.rect(-240, -330, 480, 332); g.clip(); for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.3 + Math.sin(t * 0.6) * 0.05, r = 330 * ajar; quad(g, [-10, 10, Math.cos(a - 0.07) * r, Math.sin(a - 0.07) * r, Math.cos(a + 0.07) * r, Math.sin(a + 0.07) * r], SUN); } g.restore(); }
          // the lid stands open behind them
          if (dig) at(g, 0, -4, 0, 1, () => { quad(g, [-80, 4, -70, -58 * ajar, 70, -60 * ajar, 80, 4], NIGHT); quad(g, [-73, 0, -64, -52 * ajar, 64, -54 * ajar, 73, 0], TEAL); }); else quad(g, [-70, 6, -72, -30 * ajar * 4, 72, -34 * ajar * 4, 70, 6], NIGHT);
          g.save(); g.beginPath(); g.rect(-120, -260, 240, 264); g.clip(); if (dig) for (const [i, x, y] of [[1, -48, -20], [2, 47, -26], [0, 0, -40]]) at(g, x, lerp(40, y, clamp(e, 0, 1.1)) + Math.sin(t * 1.6 + i * 2) * 1.6, 0, 1, () => pal(g, t, i, 1, L, u > 0.5 && u < 0.9)); else if (ajar > 0.05 && !bury) for (const [x, i] of [[-46, 0], [0, 1], [46, 2]]) { const h = Math.min(1, ajar * 4.2); for (const s of [-1, 1]) peep(g, s, { x: x + s * 9.6 + (i === 1 ? 2 : 0), y: -13, r: 8, look: L, pupil: 0.44, lid: Math.max(1 - h, blink(t, 2.7, i)) }, { white: [SUN, BONE, BONE][i], rim: 0, lid: NIGHT }); } g.restore(); }
        Q.box.draw(g); const a = dig ? 0 : ajar; if (!dig || u < 0.3) at(g, 78, 2, a * 0.36, 1, () => { g.translate(-78, -2 - a * 62); cut(g, Q.lid, SUN, (g) => { blot2(g, [56, -40, 100, -40, 100, 20, 44, 20, 62, -6], NIGHT); }); line(g, [[-66, -9, 1], [-30, -14, 4], [10, -15, 1]], BONE); quad(g, [-13, -4, 13, -5, 11, 16, -11, 16], NIGHT); quad(g, [-9, -1, 9, -2, 7.6, 12, -7.6, 12], BONE); dot(g, 0, 4, 2.6, 3.6, NIGHT); });
        if (sign > 0.02) at(g, -58, 2 - sign * 6, -0.2 + Math.sin(t * 5) * 0.06, 1, () => { g.save(); g.beginPath(); g.rect(-60, -140, 120, 128); g.clip(); g.translate(0, 60 * (1 - sign)); tube(g, [[4, 40, 27], [2, 10, 26], [0, -14, 24]], HOT, { w: [2.2, 5.6], ink: NIGHT, blunt: 0.2 }); g.translate(0, -14); peace(g, 1); g.restore(); }); });
        if (knock > 0.5) for (const s of [-1, 1]) for (const d of [0, 1]) line(g, [[s * (88 + d * 5), 230 + d * 22, 1], [s * (100 + d * 6), 224 + d * 24, 5], [s * (114 + d * 6), 218 + d * 27, 1]], BONE); }
      if (dig && u < 0.36) { const k = pry; at(g, 116 - k * 14, 236 + k * 8, 0.9 - k * 0.5 + Math.sin(t * 40) * 0.03 * k, 1, () => { g.rotate(Math.PI * 0.12); Q.spade.draw(g, 0, 0); }); } if (dig && u > 0.29 && u < 0.38) bang(g, 0, 214, 118, 4, BONE, NIGHT, 13);
      if (dig && u > 0.5) { // take it, and go
        const k = spring(u, 0.62, 0.3, 2), n = spring(u, 0.96, 0.24, 2.4), y = 128 - k * 6 + Math.sin(t * 1.8) * 2; if (k > 0.02) { at(g, 104, 210, 0, 1, () => { tube(g, [[-34, 26, 28], [2, -6, 27], [2, -40 * k, 24]], HOT, { w: [2.4, 6], ink: NIGHT, blunt: 0.2 }); }); bang(g, 108, y + 6, 44 * k, 3, SUN, NIGHT, 12); thing(g, q.item, 108, y + 4, 52 * k, t); dot(g, 106, y + 40, 15, 12, NIGHT); dot(g, 105.4, y + 39, 11.8, 9, BONE); for (const d of [-6, 0, 6]) line(g, [[105 + d, y + 34, 2.6], [105 + d, y + 41, 1]], NIGHT); }
        if (n > 0.02) at(g, -4, 262, -0.07 + Math.sin(t * 1.5) * 0.02, n * 1.24, () => { cut(g, Q.note, BONE, (g) => { for (const y of [-12, 14]) line(g, [[-36, y, 0.8], [36, y, 0.8]], TEAL); }); pen(g, 'PUT IT BACK.', 0.5, 0.6, 10, -0.02, HOT, 'Display'); at(g, 0, -22, 0.08, 1, () => { quad(g, [-13, -6, 13, -6, 12, 6, -12, 6], NIGHT); quad(g, [-11, -4, 11, -4, 10, 4, -10, 4], SUN); }); }); }
      if (bury) covered(g, t, u, q, Q);
      at(g, 142, 256, 0, 1.2, () => mole(g, t, ajar > 0.05 ? [-0.9, -0.1] : q.see(146, 230, [-0.3, 0.1]), Q, q.pick < 0 ? knock * 0.5 : dig && u > 0.3 && u < 0.8 ? 1 : 0)); g.restore();
    },
  });
  /* you will be so happy */
  function covered(g, t, u, q, Q) {
    const id = q.give || q.item, k = part(u, 0.04, 0.42), up = spring(u, 0.68, 0.24, 1.7), pat = [0.9, 1.08, 1.26].reduce((m, a) => Math.max(m, u > a - 0.08 && u < a + 0.1 ? 1 - Math.abs(u - a) / 0.1 : 0), 0); if (u < 0.46) { const y = lerp(60, 216, inCubic(k)); thing(g, id, 0, y, 62, t, Math.sin(u * 9) * 0.2); if (k > 0.5) at(g, 40, 236, 0, 1, () => { g.save(); g.beginPath(); g.rect(-60, -140, 120, 140); g.clip(); const r = hop(part(k, 0.5, 1)) * 60; tube(g, [[4, 60, 26], [0, 40 - r, 24], [-14, 26 - r, 22]], HOT, { w: [2.2, 5.6], ink: NIGHT, blunt: 0.2 }); dot(g, -18, 20 - r, 15, 13, NIGHT); dot(g, -18.6, 19 - r, 11.6, 9.8, BONE); g.restore(); }); }
    if (u > 0.55 && u < 0.62) bang(g, 0, 226, 60, 3, BONE, NIGHT, 11);
    for (let i = 0; i < 12; i++) { const a = part(u, 0.5 + i * 0.012, 0.76 + i * 0.012); if (a > 0 && a < 1) { const x = lerp(170, hash(i) * 74, a), y = lerp(290, 230, a) - hop(a) * (120 + (i % 3) * 30), r = 9 + (i * 5) % 9; dot(g, x, y, r + 3, r * 0.8 + 3, NIGHT); dot(g, x, y, r, r * 0.8, HOT); } }
    if (up > 0.02) { const s = pat * 0.05; at(g, 0, 304, 0, 1 + s, () => { g.translate(0, -304); cut(g, Q.mound, HOT, (g) => Q.moundSh.fill(g, NIGHT)); }, up * (1 - s * 1.6)); }
    if (u > 0.8 && u < 1.42) { const y = 226 - (1 - pat) * 56 - smooth(1.3, 1.42, u) * 260; at(g, 26, y, 0.22, 1, () => Q.spade.draw(g)); if (pat > 0.7) for (const s of [-1, 1]) line(g, [[s * 60 + 10, 214, 1], [s * 78 + 10, 206, 5], [s * 96 + 10, 200, 1]], BONE); }
    const n = spring(u, 1.36, 0.22, 2.4); if (n > 0.02) { at(g, -40, 224, -0.1 + Math.sin(t * 1.4) * 0.02, n, () => { line(g, [[0, 12, 9], [0, -36, 9]], NIGHT); line(g, [[-0.6, 10, 3.4], [-0.6, -36, 3.4]], BONE); at(g, 0, -52, 0, 1.06, () => { cut(g, Q.note, BONE); pen(g, 'TO: YOU', 0, -8, 13.4, -0.02, HOT, 'Display'); pen(g, 'FROM: YOU', 0, 9, 11.4, -0.02, NIGHT, 'Display'); }); }); at(g, 44, 232, 0.1 + Math.sin(t * 4) * 0.08, n * 0.86, () => { tube(g, [[0, 14, 25], [0, -8, 23]], HOT, { w: [2.2, 5.6], ink: NIGHT, blunt: 0.2 }); g.translate(0, -8); peace(g, 1); }); dot(g, 45, 238, 26, 9, HOT); line(g, [[24, 240, 1], [44, 246, 4], [66, 239, 1]], NIGHT); }
  }
})(window.BT = window.BT || {});

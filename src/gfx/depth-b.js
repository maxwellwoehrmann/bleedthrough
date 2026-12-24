/* BLEEDTHROUGH: the fall, floors seven to twelve. (One to six, and what the fall is, are in depth-a.js.)

     BT.Depth.floors[6..11] = {id, name, at, paint(g), hit(g, t)}
     at        [x, y] where the ink lands: a stream that comes from the ceiling should end here
     paint(g)  the still picture, 390 x 460, everybody minding their own business. Slow enough to be kept
     hit(g, t) goes over it, t seconds after the ink has landed: the stain on the ceiling, the last of the stream, the splash, and who minds.
               Only t counts, so it can be asked for in any order; from 0.6 on nothing moves (calm: ask for t = 1)

   The upper and lower rim of every floor is solid NIGHT, and what lies in it keeps clear of the seam. The blue belongs to the ink alone.
   What moves in hit is painted by the same lines as in paint (`k` 0: before), on top of a patch of the flat color behind it. */
(function (BT) {
  'use strict';
  const I = BT.Ink, F = BT.Figure, { TAU, clamp, lerp, smooth, outBack, outCubic, rnd } = I, { at, dot, line, tube, hash } = F;
  const { NIGHT, TEAL, HOT, SUN, BONE, quad, pen, peep, part, spring } = BT.VignetteKit, BLUE = '#1a2bc4', W = 390, H = 460;
  const D = (BT.Depth = BT.Depth || { floors: [] });

  // ============================================================ tools
  /* shapes with numbers of their own: whoever draws after us must not find his line changed */
  let sd = 0;
  const own = (f) => (s, o = {}) => f(s, Object.assign({ seed: ++sd }, o)), form = own(I.form), blot = own(I.blot), brush = own(I.brush), feather = own(I.feather);
  /* a floor. make(Q) builds its shapes, once, when somebody first gets near it */
  function floor(n, id, name, to, make, paint, hit) {
    let Q = null; const q = () => { if (!Q) { sd = 700000 + n * 1000; make(Q = {}); } return Q; }, run = (g, fn) => { const was = I.boil; I.boil = 0; g.save(); try { fn(q()); } finally { g.restore(); I.boil = was; } };
    D.floors[n - 1] = { id, name, at: to, build() { q(); }, paint(g) { run(g, (Q) => paint(g, Q)); }, hit(g, t) { t = BT.Stage && BT.Stage.calm ? 1 : Math.max(0, t); run(g, (Q) => hit(g, t, Q)); }, free() { Q = null; } };
  }
  const flat = (g, col, x = 0, y = 0, w = W, h = H) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const ell = (g, x, y, a, b, r = 0) => { g.moveTo(x + Math.cos(r) * a, y + Math.sin(r) * a); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), r, 0, TAU); };

  /* everything wet at once, so that it is one puddle with one rim: list of [x, y, rx, ry], or of [[x, y, w], ...] for a run */
  function wet(g, L, rim = BONE, r = 2.4) {
    for (const [col, k] of [[rim, r], [BLUE, 0]]) { if (!col) continue; for (const q of L) if (typeof q[0] === 'number') { if (q[2] > 0) dot(g, q[0], q[1], q[2] + k, q[3] + k, col, q[4] || 0); } else line(g, q.map((p) => [p[0], p[1], p[2] + k * 2]), col); }
  }
  /* the same for shapes: each is a function that traces one path */
  function pool(g, L, r = 2.6) { g.lineJoin = 'round'; g.strokeStyle = BONE; g.lineWidth = r * 2; for (const f of L) { g.beginPath(); f(g); g.stroke(); } g.fillStyle = BLUE; for (const f of L) { g.beginPath(); f(g); g.fill(); } }
  /* a run of ink w wide hanging from x, y, with a drop at its end */
  const run = (x, y, w, l) => (g) => { const r = w * 0.62, e = y + l; g.moveTo(x - w * 1.5, y - 3); g.bezierCurveTo(x - w * 0.5, y + 1, x - w * 0.42, y + l * 0.3, x - w * 0.36, y + l * 0.6); g.bezierCurveTo(x - w * 0.4, e - r * 1.4, x - r, e - r * 1.2, x - r, e); g.arc(x, e, r, Math.PI, 0, true); g.bezierCurveTo(x + r, e - r * 1.2, x + w * 0.4, e - r * 1.4, x + w * 0.36, y + l * 0.6); g.bezierCurveTo(x + w * 0.42, y + l * 0.3, x + w * 0.5, y + 1, x + w * 1.5, y - 3); g.closePath(); };
  /* through the ground from the seam, out of the ceiling at x, y and down to y1: the way in, a puddle that hangs there, its runs, and for a moment the end of the
     stream. The same as on the floors above: it is one tall drawing. z: how wide, runs: [[x, width, length], ...] */
  function pour(g, t, x, y, y1, z = 1, runs = [[-41, 6, 17], [-20, 8, 40], [23, 7, 28], [43, 6, 12], [1, 13, 56]]) {
    const k = outCubic(part(t, 0, 0.55)), w = (50 + 18 * k) * z, L = [(g) => { g.moveTo(x - 14, -3); g.quadraticCurveTo(x - 9, y * 0.5, x - 17, y + 3); g.lineTo(x + 16, y + 3); g.quadraticCurveTo(x + 11, y * 0.4, x + 15, -3); g.closePath(); }];
    L.push((g) => { g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.6, y - 7, x, y - 5); g.quadraticCurveTo(x + w * 0.7, y - 7, x + w * 0.92, y + 1); g.quadraticCurveTo(x + w * 0.8, y + 9, x + w * 0.3, y + 9); g.quadraticCurveTo(x - w * 0.2, y + 13, x - w * 0.6, y + 8); g.quadraticCurveTo(x - w * 0.95, y + 8, x - w, y); g.closePath(); });
    for (const [d, e, l] of runs) L.push(run(x + d * w / 68, y + 5, e, 5 + l * k));
    if (t < 0.3) { const a = lerp(y + 20, y1, I.inCubic(t / 0.3)), q = 9 * (1 - t / 0.36); L.push((g) => { g.moveTo(x - q, a); g.quadraticCurveTo(x, a - 26, x + q, a); g.lineTo(x + q * 1.3, y1); g.lineTo(x - q * 1.3, y1); g.closePath(); }); }
    pool(g, L); line(g, [[x - 7, 8, 1], [x - 5, y * 0.5, 3], [x - 9, y - 4, 1]], BONE);
  }
  /* it lands: drops go up and out and come down again. All of them are back by 0.55. n how many, v how hard, low where they end */
  function splash(g, t, x, y, o = {}) {
    if (t > 0.56) return; const R = rnd(o.seed || 5), n = o.n || 9, v = o.v || 1, L = [], G = (o.g || 1) * 900;
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1 + R.range(-0.08, 0.08), vx = u * 210 * v, vy = -(1 - u * u * 0.55) * R.range(180, 300) * v, r = R.range(2.6, 6.4) * (1 - part(t, 0.4, 0.56)), X = x + vx * t, Y = y + (vy * t + G * t * t) * (o.up || 1), a = Math.atan2(vy + 2 * G * t, vx) * (o.up || 1); L.push([X, Y, r * 1.35, r, a]); }
    wet(g, L, o.rim === undefined ? BONE : o.rim, 1.8);
    const k = part(t, 0, 0.14); if (k < 1) for (let i = 0; i < 7; i++) { const a = -Math.PI * (i + 0.5) / 7 * (o.up || 1), c = Math.cos(a), s = Math.sin(a), p = 16 + 34 * k, q = p + 26 * (1 - k); line(g, [[x + c * p, y + s * p, 1], [x + c * (p + q) / 2, y + s * (p + q) / 2, 5 * (1 - k) + 1], [x + c * q, y + s * q, 1]], o.ray || BONE); }
  }
  /* solid ground above and below. The points are its edge from left to right */
  const lid = (s) => blot(`-12,-12! ${s.split(' ').reverse().join(' ').replace(/^(\S+)/, '$1!').replace(/(\S+)$/, '$1!')} -12,-12!`.replace('-12,-12! ', '402,-12! ').replace(/ -12,-12!$/, ' -12,-12!'), { rough: 1.6 });
  const base = (s) => blot(`-12,472! ${s.replace(/^(\S+)/, '$1!').replace(/(\S+)$/, '$1!')} 402,472!`, { rough: 1.6 });
  const teeth = (s, down, o = {}) => feather(s, Object.assign({ n: 46, len: [4, 13], w: 8, dir: down ? Math.PI / 2 : -Math.PI / 2, flat: 1 }, o));
  /* small strokes in the black: [x, y, length, turn] */
  const nicks = (g, L, col, w = 2.6) => { for (const [x, y, l, a = 0] of L) { const c = Math.cos(a) * l / 2, s = Math.sin(a) * l / 2; line(g, [[x - c, y - s, 0.7], [x + 1, y + 1, w], [x + c, y + s, 0.6]], col); } };
  /* a curved bone with knuckles at both ends */
  const bone = (g, q, col = BONE) => tube(g, q, col, { w: [2, 4.6], ink: NIGHT, round: 1, step: 5 });

  // ============================================================ 7 THE BONES. He has been told to wait here
  const hinge = [282, 204];
  function jaw(g, Q, k) { at(g, hinge[0], hinge[1], -0.21 * k, 1, () => { g.translate(-hinge[0], -hinge[1]); Q.jaw.draw(g, BONE, NIGHT); Q.jaw.within(g, () => Q.jawSh.fill(g, NIGHT)); for (const [x, y, l] of [[92, 262, 15], [112, 262, 20], [134, 261, 16], [156, 258, 19], [178, 254, 14], [198, 249, 11]]) quad2(g, [x - 8, y + 5, x + 1, y - l, x + 8, y + 3]); }); }
  const quad2 = (g, q) => { const cx = (q[0] + q[2] + q[4]) / 3, cy = (q[1] + q[3] + q[5]) / 3, P = q.map((v, i) => { const c = i % 2 ? cy : cx; return c + (v - c) * 1.38; }); quad(g, P, NIGHT); quad(g, q, BONE); };
  function skull(g, Q) {
    for (const [x, y, l] of [[80, 226, 20], [99, 227, 30], [120, 226, 24], [142, 224, 32], [164, 221, 23], [185, 217, 27], [205, 213, 18], [222, 210, 13]]) quad2(g, [x - 9, y - 3, x + 9, y - 4, x - 1, y + l]);
    Q.skull.draw(g, BONE, NIGHT); Q.skull.within(g, () => { Q.skullSh.fill(g, NIGHT); Q.crack.fill(g, NIGHT); }); for (const h of Q.holes) h.fill(g, NIGHT);
  }
  floor(7, 'bones', 'The bones', [203, 112], (Q) => {
    Q.top = lid('-12,58 30,48 74,62 118,50 160,56 212,48 262,62 308,52 350,70 402,60'); Q.topT = teeth('-8,54 74,60 160,54 262,60 350,68 398,60', 1);
    Q.low = base('-12,404 40,396 92,408 150,400 214,410 280,398 330,382 402,352'); Q.lowT = teeth('-8,406 92,410 214,412 330,386 398,356', 0);
    Q.skull = form('56,206 58,178 78,158 112,142 152,130 176,116 204,110 240,112 280,124 306,148 314,178 304,206! 280,198 266,216! 240,212 206,220 150,228 104,234 70,232', { w: [3, 8], rough: 0.9 });
    Q.skullSh = blot('330,100! 330,240! 60,250! 78,224 150,217 214,206 240,200 262,204 276,190 296,190 300,168 290,140', { rough: 1.2 }); Q.crack = brush('150,132,1 158,144,4 154,152,2.6 162,160,1');
    Q.holes = ['200,158 208,138 226,132 242,142 246,164 236,182 218,186 204,176', '126,190 150,168 176,152 184,164 178,186 156,198 134,200', '76,190 88,174 102,174 104,186 92,196', '264,150 278,148 286,164 280,182 268,176'].map((s) => blot(s, { rough: 1.1 }));
    Q.jaw = form('268,200 294,202 300,226 280,250 240,270 190,282 130,290 90,286 76,268! 92,260 150,258 200,248 244,226', { w: [3, 8], rough: 0.9 }); Q.jawSh = blot('330,220! 280,238 236,258 180,272 120,280 80,278! 80,310! 330,310!', { rough: 1.2 });
    Q.tag = form('-50,-33! 49,-35! 51,32! -49,34!', { w: [2.4, 6], rough: 0.6 }); Q.pass = form('-22,-15! 22,-16! 23,15! -22,16!', { w: [2, 5], rough: 0.5 });
  }, (g, Q) => {
    flat(g, TEAL); for (const [a, b, c, w] of [[84, 98, 88, 5], [318, 306, 324, 6], [356, 346, 340, 9]]) line(g, [[-6, a, w * 0.5], [120, b, w], [250, c, w * 0.4], [396, a + 6, w]], NIGHT);
    // curled up, like a dog
    for (const [x, y, x1, y1, w] of [[300, 330, 312, 424, 17], [268, 338, 268, 430, 18], [234, 346, 224, 432, 18], [200, 354, 184, 430, 16], [170, 362, 150, 428, 14]]) bone(g, [[x, y, w * 0.7], [(x + x1) / 2 + 15, (y + y1) / 2, w], [x1, y1, w * 0.8]]);
    const S = [[306, 170, 34], [334, 184, 36], [352, 210, 37], [357, 242, 37], [350, 275, 38], [332, 304, 38], [304, 324, 36], [272, 334, 34], [240, 342, 32], [208, 350, 29], [178, 358, 26], [150, 368, 22], [124, 379, 18], [102, 390, 14], [82, 398, 11]];
    S.forEach(([x, y, r], i) => { const n = S[i + 1] || S[i], p = S[i - 1] || S[i], a = Math.atan2(n[1] - p[1], n[0] - p[0]); at(g, x, y, a, r / 34, () => { quad(g, [-9, -14, 9, -14, 4, -31, -5, -28], NIGHT); quad(g, [-5, -13, 5, -13, 1.6, -26, -2, -24], BONE); dot(g, 1, 1, 19, 17.4, NIGHT); dot(g, -1, -1, 14.6, 13, BONE); line(g, [[6, -9, 1], [9, 1, 4.6], [5, 9, 1]], NIGHT); }); });
    Q.low.fill(g, NIGHT); Q.lowT.fill(g, NIGHT); jaw(g, Q, 0); skull(g, Q);
    // the arm, and what he holds up in it since then
    bone(g, [[160, 354, 13], [130, 360, 11], [112, 354, 10]]); at(g, 70, 344, -0.14, 1.12, () => { Q.pass.draw(g, SUN, NIGHT); pen(g, 'HALL', 0, -5.5, 12, 0, NIGHT, 'Display'); pen(g, 'PASS', 0, 7, 12, 0, NIGHT, 'Display'); }); for (const y of [342, 353]) line(g, [[118, y + 7, 8], [104, y, 9.4], [92, y + 1, 5]], NIGHT), line(g, [[118, y + 7, 4], [104, y, 5], [94, y + 1, 1.6]], BONE);
    line(g, [[356, 230, 4], [330, 262, 3], [318, 282, 3]], NIGHT); at(g, 309, 305, 0.1, 1, () => { Q.tag.draw(g, BONE, NIGHT); Q.tag.within(g, () => flat(g, HOT, -60, -40, 120, 25)); pen(g, 'hello my name is', 0, -23.6, 12, 0, BONE); pen(g, 'DEREK', 0, 9, 25, -0.03, NIGHT, 'Display'); });
    Q.top.fill(g, NIGHT); Q.topT.fill(g, NIGHT); nicks(g, [[60, 26, 24, 0.2], [108, 36, 12, -0.3], [286, 30, 26, -0.1], [330, 40, 12, 0.4], [44, 432, 26, 0.1], [214, 436, 18, -0.2], [356, 416, 30, -0.4]], TEAL, 4);
    for (const [x, y, r] of [[138, 26, 9], [360, 30, 7], [118, 434, 8]]) { dot(g, x, y, r, r * 0.8, BONE); line(g, [[x - r * 0.4, y + 1, 1], [x, y - r * 0.4, 2], [x + r * 0.5, y, 2], [x, y + r * 0.5, 1]], NIGHT); }
  }, (g, t, Q) => {
    pour(g, t, 203, 54, 116); const k = spring(t, 0.12, 0.3, 3); if (k > 0) { flat(g, TEAL, 58, 232, 190, 66); quad(g, [240, 230, 262, 226, 262, 262, 240, 270], TEAL); jaw(g, Q, k); skull(g, Q); }
    const r = part(t, 0, 0.16); wet(g, [[203, 113, 30 * outBack(part(t, 0, 0.12)), 8], [[186, 114, 9], [184, 114 + 22 * r, 6]], [[208, 114, 15], [215, 114 + 16 * r, 9], [221, 114 + 30 * r, 8]]]);
    // an empty socket. Not any more
    const e = spring(t, 0.14, 0.26, 2.6); if (e > 0.02) { dot(g, 222, 160, 16 * e + 2.2, 17.6 * e + 2.2, BONE); dot(g, 222, 160, 16 * e, 17.6 * e, BLUE); const l = smooth(0.34, 0.46, t); dot(g, 222 - 6 * l, lerp(152, 157, l), 5.8 * e, 6.6 * e, BONE); }
    splash(g, t, 203, 108, { seed: 71 });
  });

  // ============================================================ 8 A TRAIN, APPARENTLY. Nobody has ever got on
  const WIN = [[-24, 104], [122, 268], [286, 414]];
  const fingers = (g, x, y, s, col) => { for (let i = 0; i < 4; i++) { const Y = y + i * 8; line(g, [[x - s * 5, Y, 9.6], [x + s * 6, Y + 0.6, 10.6], [x + s * 11, Y + 1, 6]], NIGHT); line(g, [[x - s * 4, Y, 5.6], [x + s * 5.4, Y + 0.6, 6.6], [x + s * 9.4, Y + 1, 2.6]], col); } };
  /* k 0: reading. 1: not reading any more */
  function reader(g, Q, k) {
    g.save(); g.beginPath(); g.rect(122, 172, 146, 124); g.clip(); flat(g, SUN, 122, 172, 146, 124); Q.coat.fill(g, NIGHT); const y = -7 * k;
    at(g, 0, y, 0, 1, () => { Q.face.draw(g, BONE, NIGHT); Q.face.within(g, () => Q.faceSh.fill(g, NIGHT)); Q.hair.fill(g, NIGHT); for (const s of [-1, 1]) peep(g, s, { x: 195 + s * 17, y: 226, r: 12.6 + 2 * k, look: [-0.5 * s * k, lerp(0.9, -0.3, k)], pupil: 0.34, lid: lerp(0.52, 0, k), low: 0 }, { white: BONE, lid: BONE, rim: 2.6 });
      for (const s of [-1, 1]) line(g, [[195 + s * 30, 211 - 5 * k, 1.4], [195 + s * 19, 206 - 9 * k, 5], [195 + s * 8, 211 - 5 * k, 1.4]], NIGHT); dot(g, 196, 242, 6, 5, NIGHT); dot(g, 195, 240.6, 4, 3.2, HOT); });
    g.restore();
    at(g, 0, 5 * k, 0, 1, () => { Q.book.draw(g, TEAL, NIGHT); quad(g, [191, 262, 199, 262, 199, 318, 191, 318], NIGHT); pen(g, 'HOW TO', 169, 278, 10, 0, BONE, 'Display'); pen(g, 'WAIT', 169, 293, 13, 0, BONE, 'Display'); dot(g, 228, 286, 13, 13, BONE); line(g, [[228, 286, 2], [228, 277, 3]], NIGHT); line(g, [[228, 286, 3], [234, 289, 2]], NIGHT); fingers(g, 130, 280, 1, BONE); fingers(g, 260, 280, -1, BONE); });
  }
  floor(8, 'train', 'A train, apparently', [195, 236], (Q) => {
    Q.top = lid('-12,50 60,46 130,48 260,46 330,48 402,50'); Q.low = base('-12,410 100,412 250,410 402,412');
    Q.car = form('-30,136! 4,122 60,117 195,115 330,117 386,122 420,136! 420,372! -30,372!', { w: [4, 9], rough: 0.8 }); Q.carSh = blot('-40,348! 120,342 260,346 430,338! 430,390! -40,390!', { rough: 1.4 }); Q.carT = teeth('-20,348 120,344 260,348 410,340', 0, { n: 50 });
    Q.win = WIN.map(([a, b]) => form(`${a},172! ${b},171! ${b},296! ${a},297!`, { w: [5, 7], rough: 0.5 }));
    Q.coat = blot('130,310! 138,272 164,254 195,250 228,254 254,272 262,310!'); Q.face = form('160,214 162,240 176,258 195,264 215,258 229,240 231,214 216,196 176,196', { w: [2.4, 5.4] }); Q.faceSh = blot('226,190! 250,190! 250,280! 190,280! 214,254 222,236 220,214');
    Q.hair = blot('152,228! 150,200 164,182 192,176 222,180 240,198 239,230! 230,216 222,204 206,212 200,202 186,212 178,202 166,214'); Q.book = form('128,266! 160,262 193,268! 230,262 264,266! 263,316! 228,312 195,318! 160,312 129,316!', { w: [3, 6.4], rough: 0.6 });
    Q.news = form('-14,204! 42,196 90,203! 91,306! 40,301 -14,306!', { w: [3, 6.4], rough: 0.7 }); Q.hat = blot('12,206! 6,197 16,192! 18,176 40,170 62,176 63,192! 74,197 68,206!');
    Q.bones = form('316,196 330,180 352,176 376,182 388,200 384,222 374,232! 372,248! 332,247! 330,232! 316,222', { w: [2.4, 5.4] }); Q.old = form('300,262! 346,256 400,262! 400,320! 346,312 301,318!', { w: [3, 6.4], rough: 0.7 }); Q.shoulders = blot('296,310! 304,268 330,252 380,252 410,266! 410,310!');
    Q.sign = form('283,136! 382,135! 382,160! 283,161!', { w: [2, 4], rough: 0.4 });
  }, (g, Q) => {
    flat(g, NIGHT); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const x = i * 46 - 20 + (j % 2) * 23, y = 56 + j * 20; if (hash(i * 7 + j * 31) > -0.5) quad(g, [x + 2, y + 1, x + 41, y, x + 42, y + 15, x + 1, y + 16], TEAL); }
    Q.car.draw(g, HOT, NIGHT); Q.car.within(g, () => { Q.carSh.fill(g, NIGHT); Q.carT.fill(g, NIGHT); line(g, [[-20, 131, 3], [195, 125, 6], [410, 131, 3]], BONE); flat(g, BONE, -20, 318, 440, 9); });
    Q.win.forEach((w) => { w.draw(g, SUN, NIGHT); }); Q.sign.draw(g, NIGHT, BONE); pen(g, 'NOT TODAY', 332.5, 148.6, 14.6, 0, SUN, 'Display');
    // two who have read worse
    Q.win[0].within(g, () => { Q.news.draw(g, BONE, NIGHT); Q.hat.fill(g, NIGHT); line(g, [[18, 188, 2], [40, 186, 5], [63, 188, 2]], HOT); pen(g, 'STILL', 38, 218, 21, 0, NIGHT, 'Display'); pen(g, 'GOING', 38, 238, 21, 0, NIGHT, 'Display'); for (const [x, a] of [[4, 24], [48, 32]]) for (let i = 0; i < 5; i++) line(g, [[x, 256 + i * 9, 1], [x + a / 2, 255 + i * 9, 3], [x + a, 256 + i * 9, 1]], NIGHT); fingers(g, 91, 262, -1, BONE); });
    Q.win[2].within(g, () => { Q.shoulders.fill(g, NIGHT); Q.bones.draw(g, BONE, NIGHT); for (const x of [336, 366]) dot(g, x, 216, 10, 11, NIGHT); quad(g, [351, 224, 357, 233, 346, 233], NIGHT); for (const x of [340, 348, 356, 364]) line(g, [[x, 238, 2], [x, 247, 2]], NIGHT); dot(g, 352, 180, 30, 7, HOT); dot(g, 352, 174, 19, 10, HOT); dot(g, 352, 163, 5, 5, HOT); Q.old.draw(g, TEAL, NIGHT); pen(g, 'ARE WE', 350, 277, 14, 0, BONE, 'Display'); pen(g, 'THERE', 350, 293, 14, 0, BONE, 'Display'); fingers(g, 300, 276, 1, BONE); });
    reader(g, Q, 0); quad(g, [108, 164, 118, 164, 118, 318, 108, 318], NIGHT); quad(g, [272, 164, 282, 164, 282, 318, 272, 318], NIGHT);
    for (const x of [70, 118, 288, 336]) { dot(g, x, 388, 21, 21, BONE); dot(g, x + 1, 389, 16, 16, NIGHT); dot(g, x, 388, 6, 6, HOT); } Q.top.fill(g, NIGHT); Q.low.fill(g, NIGHT); line(g, [[-6, 409, 6], [195, 410, 4], [396, 409, 6]], BONE); for (let i = 0; i < 8; i++) quad(g, [i * 52 + 4, 420, i * 52 + 32, 419, i * 52 + 34, 427, i * 52 + 3, 428], TEAL); nicks(g, [[46, 28, 34], [116, 34, 14], [282, 30, 40], [344, 22, 16]], TEAL, 4);
  }, (g, t, Q) => {
    const k = clamp(spring(t, 0.06, 0.26, 2.4), 0, 1.25); reader(g, Q, k); pour(g, t, 195, 50, 238); const r = outCubic(part(t, 0, 0.4));
    // through the roof, through the window, onto one nose
    wet(g, [[195, 119, 34 * outBack(part(t, 0, 0.1)), 6], [[186, 118, 9], [186, 118 + 22 * r, 6]], [[202, 118, 11], [202, 118 + 36 * r, 7]], [202, 118 + 36 * r, 4, 5]]);
    const y = 239 - 7 * k; wet(g, [[195, y, 11, 9], [[195, y, 10], [198, y + 9 * r, 8], [198, y + 16 * r, 5]]]); dot(g, 191, y - 3, 2.6, 2.2, BONE); splash(g, t, 195, 232, { seed: 82, v: 0.8 });
  });

  // ============================================================ 9 MOLE SCHOOL. The same lesson, in the dark
  /* k 0: teaching. 1: it has landed on the only thing he sees with */
  function teacher(g, Q, k) {
    Q.mole.draw(g, TEAL, NIGHT); Q.mole.within(g, () => { Q.moleSh.fill(g, NIGHT); Q.moleT.fill(g, NIGHT); line(g, [[214, 122, 2], [242, 131, 6], [269, 158, 8], [281, 206, 7], [301, 250, 8], [317, 310, 9], [319, 340, 6]], TEAL); });
    for (const s of [-1, 1]) for (const [a, l] of [[-0.12, 54], [0.14, 58], [0.4, 48]]) { const c = Math.cos(a - 0.3 * k), q = Math.sin(a - 0.3 * k); line(g, [[195 + s * 34, 232, 3.4], [195 + s * (34 + c * l * 0.6), 232 + q * l * 0.6 - 4, 2.4], [195 + s * (34 + c * l), 232 + q * l, 0.8]], BONE); }
    quad(g, [184, 258, 206, 258, 205, 280, 185, 280], NIGHT); quad(g, [187, 256, 194, 256, 194, 276, 188, 275], BONE); quad(g, [196.4, 256, 203, 256, 202, 275, 196.4, 276], BONE);
    Q.snout.draw(g, TEAL, NIGHT); line(g, [[172, 252, 1.4], [184, 258, 4], [195, 254, 3], [206, 258, 4], [218, 252, 1.4]], NIGHT); dot(g, 196.6, 219, 21, 17, NIGHT); dot(g, 195, 217, 17, 13, HOT); dot(g, 189, 212, 5, 3, BONE);
    if (k > 0.1) for (const s of [-1, 1]) { dot(g, 195 + s * 31, 176, 11.4, 11.4, NIGHT); dot(g, 195 + s * 31, 176, 8.6, 8.6, BONE); dot(g, 195 + s * 29, 177, 2.4, 2.4, NIGHT); }
    at(g, 195, 178 - 34 * k, 0.1 * k, 1, () => { line(g, [[-16, -3, 4], [0, -7, 5], [16, -3, 4]], BONE); for (const s of [-1, 1]) { dot(g, s * 32, 0, 23, 21, BONE); dot(g, s * 32, 0, 18.4, 16.6, NIGHT); line(g, [[s * 32 - 11, 3, 1], [s * 32 - 7, -7, 4.6], [s * 32 + 2, -11, 1]], BONE); } });
  }
  /* he, his desk, and what one brings a teacher here. All of it at once, or there is a seam where the patch ends */
  function lectern(g, Q, k) {
    teacher(g, Q, k); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = 195 + s * (92 - i * 15), y = 304 + i * 2; line(g, [[x, y - 14, 17], [x + s * 1, y + 6, 15], [x - s * 2, y + 28, 4]], NIGHT); line(g, [[x, y - 10, 10], [x + s * 1, y + 6, 9], [x - s * 2, y + 24, 1.6]], BONE); }
    quad(g, [60, 322, 330, 320, 336, 336, 54, 338], NIGHT); quad(g, [64, 325, 328, 323, 332, 331, 60, 333], SUN); flat(g, NIGHT, 62, 336, 268, 90); line(g, [[176, 322, 9], [182, 310, 13], [195, 318, 14], [207, 306, 14], [212, 296, 12]], NIGHT); line(g, [[177, 321, 4], [183, 311, 8], [195, 318.6, 9], [206, 307, 9], [211, 297, 7]], HOT); quad(g, [195, 318, 181, 308, 183, 325], SUN); quad(g, [195, 318, 209, 312, 208, 328], SUN); dot(g, 195, 318, 4, 4, NIGHT); dot(g, 213, 296, 1.6, 1.6, NIGHT);
  }
  /* one who learns. x, y the neck, turn where the nose points */
  const pupil = (g, x, y, s, turn, up) => at(g, x, y, 0, s, () => {
    if (up) { line(g, [[up * 26, 44, 27], [up * 48, 6, 23], [up * 52, -22, 20]], NIGHT); line(g, [[up * 26, 44, 20], [up * 48, 6, 16], [up * 52, -24, 13]], TEAL); for (const d of [-8, 0, 8]) line(g, [[up * 52 + d * 0.7, -26, 9], [up * 52 + d * 1.3, -44, 9], [up * 52 + d * 1.5, -54, 3]], NIGHT), line(g, [[up * 52 + d * 0.7, -26, 5], [up * 52 + d * 1.3, -44, 4.4], [up * 52 + d * 1.5, -52, 1]], BONE); }
    dot(g, 0, 44, 53, 58, NIGHT); dot(g, 0, 44, 48, 53, TEAL); line(g, [[34, 20, 2], [42, 44, 9], [36, 74, 12]], NIGHT); at(g, 0, 0, turn, 1, () => { line(g, [[-10, 0, 64], [26, 0, 44], [50, 0, 21]], NIGHT); dot(g, -12, 0, 33, 33, NIGHT); line(g, [[-10, 0, 55], [26, 0, 35], [48, 0, 13]], TEAL); dot(g, -12, 0, 28, 28, TEAL); dot(g, 54, 0, 12.6, 11.6, NIGHT); dot(g, 54, 0, 9.6, 8.6, HOT); for (const d of [-1, 1]) line(g, [[36, d * 6, 2], [28, d * 21, 2.4], [22, d * 32, 0.7]], BONE); });
    for (const [a, l] of [[-0.5, 16], [0, 20], [0.5, 15]]) line(g, [[-6 + a * 26, 22, 1], [-6 + a * 34, 22 + l * 0.6, 4], [-6 + a * 38, 22 + l, 0.8]], NIGHT);
  });
  const CLASS = [[60, 378, 0.9, -0.35, 0, -0.95], [196, 396, 0.8, -2.5, 0, -1.57], [322, 378, 0.9, -2.75, 1, -2.2]];
  const pupils = (g, k) => { for (const [x, y, s, a, up, b] of CLASS) pupil(g, x, y, s, lerp(a, b, k), up); };
  const under = (g, Q) => { Q.low.fill(g, NIGHT); nicks(g, [[30, 440, 28, -0.1], [150, 446, 20, 0.2], [290, 440, 34]], TEAL, 4); };
  floor(9, 'moles', 'Mole school', [195, 214], (Q) => {
    Q.board = form('22,84! 368,80! 370,252! 20,256!', { w: [6, 9], rough: 0.9 }); Q.mole = form('195,122 240,130 268,158 280,206 300,250 316,310 318,400! 72,400! 74,310 90,250 110,206 122,158 150,130', { w: [3, 8], rough: 1 });
    Q.moleSh = blot('262,110! 340,110! 340,420! 214,420! 250,350 262,300 246,246 254,200 246,160'); Q.moleT = teeth('246,140 254,200 246,246 262,300 250,350 220,400', 0, { dir: Math.PI + 0.2, n: 34, len: [6, 18] }); Q.snout = form('158,232 164,212 180,202 210,202 226,212 232,232 222,250 195,256 168,250', { w: [1.4, 4.6] });
    Q.top = lid('-12,54 40,64 96,50 150,58 220,50 280,62 340,52 402,66'); Q.topT = teeth('-8,54 40,62 96,50 150,58 220,50 280,60 340,52 398,64', 1); Q.low = base('-12,418 100,424 200,416 300,424 402,416'); Q.roots = ['48,40,7 44,66,5 56,84,3 50,104,1', '58,60,4 70,74,2.6 74,92,1', '372,40,8 376,64,5 366,84,3 372,104,1', '370,62,4 356,74,2.4 354,86,1'].map((s) => brush(s, { rough: 0.8 }));
  }, (g, Q) => {
    flat(g, NIGHT); Q.board.draw(g, NIGHT, BONE);
    for (const q of [[52, 104, 50, 212], [82, 102, 84, 210], [24, 140, 112, 138], [26, 176, 110, 178]]) line(g, [[q[0], q[1], 2], [(q[0] + q[2]) / 2 + 1, (q[1] + q[3]) / 2, 4.4], [q[2], q[3], 1.6]], BONE);
    for (const [x, y, o] of [[38, 121, 0], [66, 158, 0], [97, 195, 0], [97, 121, 1], [66, 121, 1], [38, 195, 1]]) if (o) { dot(g, x, y, 11, 11, BONE); dot(g, x + 0.6, y - 0.4, 7, 7.4, NIGHT); } else { line(g, [[x - 9, y - 10, 2], [x, y, 5], [x + 9, y + 10, 1.4]], BONE); line(g, [[x + 9, y - 9, 2], [x, y, 5], [x - 9, y + 9, 1.4]], BONE); }
    pen(g, 'today:', 316, 116, 20, -0.04, BONE); pen(g, 'DARK', 319, 144, 28, -0.04, BONE, 'Display'); pen(g, 'tomorrow:', 320, 180, 17, 0.02, BONE); pen(g, 'dark', 322, 202, 21, 0.02, BONE);
    lectern(g, Q, 0);
    pupils(g, 0); under(g, Q); Q.top.fill(g, NIGHT); Q.topT.fill(g, NIGHT); Q.roots.forEach((r) => r.fill(g, TEAL)); nicks(g, [[92, 30, 26, 0.3], [140, 40, 12], [276, 28, 22, -0.2]], TEAL, 4);
  }, (g, t, Q) => {
    const k = clamp(spring(t, 0.05, 0.3, 3), 0, 1.3); flat(g, NIGHT, 128, 92, 134, 40); lectern(g, Q, k); pupils(g, smooth(0.14, 0.4, t)); under(g, Q);     // the class cannot see it. They all know where it is
    pour(g, t, 195, 54, 212); const r = outCubic(part(t, 0, 0.4)); wet(g, [[195, 216, 20 * outBack(part(t, 0, 0.1)), 15], [[186, 222, 9], [184, 226 + 16 * r, 5]], [[203, 222, 10], [204, 226 + 24 * r, 6]], [204, 226 + 24 * r, 4, 5]]); dot(g, 187, 210, 5, 3.4, BONE);
    splash(g, t, 195, 206, { seed: 93 });
  });

  // ============================================================ 10 THE HOT MIDDLE. If she stops, everything stops
  /* k 0: stirring, 1: not */
  function cook(g, Q, k) {
    Q.dress.draw(g, TEAL, NIGHT); Q.dress.within(g, () => { Q.dressSh.fill(g, NIGHT); Q.apron.fill(g, BONE); }); at(g, 0, -4 * k, 0, 1, () => {
      Q.bun.draw(g, BONE, NIGHT); Q.head.draw(g, BONE, NIGHT); Q.head.within(g, () => Q.headSh.fill(g, NIGHT)); Q.net.fill(g, NIGHT); Q.net2.fill(g, HOT); for (const s of [-1, 1]) peep(g, s, { x: 118 + s * 19, y: 178, r: 15, look: [lerp(0.1, 0.75, k), lerp(0.5, 0.6, k)], pupil: 0.36, lid: lerp(0.5, 0.16, k) }, { white: BONE, lid: BONE, rim: 3 }); for (const s of [-1, 1]) line(g, [[118 + s * 34, 158 - 5 * k, 2], [118 + s * 20, 154 - 7 * k, 6], [118 + s * 6, 158 - 3 * k, 2]], NIGHT);
      line(g, [[104, 214, 1.4], [119, 211 + 2 * k, 5], [134, 215, 1.4]], NIGHT); dot(g, 120, 197, 9, 7, NIGHT); dot(g, 118.6, 195, 6.4, 4.8, HOT); F.drop(g, 74, 172, 6, Math.PI / 2, SUN, NIGHT); });
  }
  const spoon = (g) => { line(g, [[132, 216, 16], [156, 264, 16], [188, 322, 16]], NIGHT); line(g, [[133, 219, 9], [156, 264, 9], [188, 322, 9]], BONE); };
  const arms = (g) => { for (const q of [[[74, 256, 32], [92, 304, 30], [160, 286, 24]], [[160, 240, 30], [190, 262, 26], [152, 254, 20]]]) tube(g, q, TEAL, { w: [2, 5], ink: NIGHT }); for (const [x, y] of [[147, 250], [166, 284]]) { dot(g, x + 1, y + 1, 17, 14, NIGHT, 0.5); dot(g, x, y, 13, 10, BONE, 0.5); for (const d of [-5, 0, 5]) line(g, [[x - 6 + d * 0.4, y + d, 1], [x, y + d + 1, 2.4], [x + 6, y + d, 1]], NIGHT); } };
  const cracks = (g, L) => { for (const q of L) { line(g, [[q[0], q[1], 1], [q[2], q[3], 5], [q[4], q[5], 1]], HOT); line(g, [[q[2], q[3], 3], [q[2] + 9, q[3] + 9, 0.8]], HOT); } };
  function kitchen(g, Q, k) {
    cook(g, Q, k); Q.pot.draw(g, NIGHT, NIGHT); Q.rim.draw(g, BONE, NIGHT); soup(g, Q); spoon(g); quad(g, [170, 318, 202, 314, 206, 340, 168, 340], SUN); line(g, [[164, 326, 1], [186, 320, 4], [208, 327, 1]], NIGHT); arms(g);
    // a fan. It helps as much as it can
    at(g, 330, 262, 0, 1, () => { line(g, [[0, 20, 9], [2, 50, 9]], NIGHT); line(g, [[-15, 52, 5], [2, 47, 14], [19, 52, 5]], NIGHT); dot(g, 1, 1, 30, 30, NIGHT); dot(g, 0, 0, 25, 25, TEAL); for (let i = 0; i < 3; i++) at(g, 0, 0, i / 3 * TAU + 0.3, 1, () => { dot(g, 0, -13, 7.4, 11, BONE, 0.3); }); for (const r of [0.4, 1.45, 2.5]) line(g, [[Math.cos(r) * 26, Math.sin(r) * 26, 2], [-Math.cos(r) * 26, -Math.sin(r) * 26, 2]], NIGHT); dot(g, 0, 0, 5, 5, NIGHT); for (const [y, l] of [[-14, 30], [2, 40], [16, 24]]) line(g, [[-36, y, 4], [-36 - l * 0.6, y + 3, 3], [-36 - l, y - 1, 1]], BONE); });
    at(g, 284, 390, 0.05, 1, () => { Q.note.draw(g, SUN, NIGHT); pen(g, 'DO NOT', 0, -9, 14, 0, NIGHT, 'Display'); pen(g, 'STOP', 0, 9, 18, 0, NIGHT, 'Display'); }); line(g, [[52, 362, 1], [70, 402, 6], [82, 420, 1]], HOT); line(g, [[96, 372, 1], [150, 380, 5], [214, 381, 1]], HOT);
    Q.low.fill(g, NIGHT); cracks(g, [[40, 440, 90, 432, 126, 444], [220, 442, 270, 436, 336, 440]]);
  }
  floor(10, 'middle', 'The hot middle', [214, 326], (Q) => {
    Q.top = lid('-12,96 24,120 46,84 84,60 122,72 150,54 200,48 250,58 288,50 320,84 350,72 372,130 402,150'); Q.topT = teeth('-8,96 46,86 84,62 150,54 250,56 288,52 320,84 350,74', 1, { len: [6, 22] });
    Q.sides = [blot('-12,80! 22,100 14,170 26,230 10,300 22,420! -12,420!', { rough: 1.6 }), blot('402,100! 372,130 380,200 364,260 378,320 366,420! 402,420!', { rough: 1.6 })];
    Q.dress = form('92,216 62,232 46,280 40,370! 196,370! 186,290 170,234 146,216', { w: [3, 7] }); Q.dressSh = blot('160,210! 220,210! 220,380! 160,380! 166,300 158,250'); Q.apron = blot('90,238! 142,238! 152,380! 76,380!');
    Q.head = form('76,172 78,148 98,134 138,134 158,148 160,176 154,206 140,226 118,232 96,226 82,206', { w: [2.6, 6.4] }); Q.headSh = blot('148,130! 180,130! 180,240! 110,240! 140,220 148,196 144,160'); Q.bun = form('98,120 100,100 118,90 138,100 140,120 118,130', { w: [2.6, 6] });
    Q.net = blot('70,166 74,142 96,126 118,122 142,126 162,142 166,166! 150,150 118,144 86,150'); Q.net2 = brush('72,157,3 92,139,8 118,133,9 144,139,8 164,157,3');
    Q.pot = form('28,326! 362,326! 356,384 336,440! 54,440! 34,384', { w: [4, 7] }); Q.rim = form('20,326 48,306 120,295 195,292 270,295 342,306 370,326 342,348 270,360 195,363 120,360 48,348', { w: [3, 7] }); Q.soup = form('38,327 66,312 130,303 195,301 260,303 324,312 352,327 324,341 260,350 195,353 130,350 66,341', { w: [2, 4] });
    Q.note = form('-36,-21! 35,-23! 37,20! -35,22!', { w: [2.4, 5.4] }); Q.low = base('-12,412 60,418 195,424 330,416 402,410');
  }, (g, Q) => {
    flat(g, HOT); for (const [x, y, s] of [[248, 262, 1], [292, 226, 0.8], [204, 200, 0.6]]) at(g, x, y, 0, s, () => { line(g, [[0, 40, 2], [-14, 6, 17], [10, -34, 22], [-8, -78, 15], [8, -112, 2]], NIGHT); line(g, [[0, 36, 1], [-14, 6, 10], [10, -34, 15], [-8, -78, 8], [6, -106, 1]], SUN); });
    Q.sides.forEach((s) => s.fill(g, NIGHT)); kitchen(g, Q, 0);
    Q.top.fill(g, NIGHT); Q.topT.fill(g, NIGHT); cracks(g, [[30, 30, 64, 40, 96, 28], [250, 30, 290, 24, 330, 40]]);
  }, (g, t, Q) => {
    const k = clamp(spring(t, 0.05, 0.24, 1.6), 0, 1.15); flat(g, HOT, 66, 88, 104, 128); kitchen(g, Q, k); pour(g, t, 214, 56, 326);
    // it spreads in the soup, and comes up again to say one word
    const r = outCubic(part(t, 0, 0.6)), b = part(t, 0.16, 0.44), pop = t > 0.44; Q.soup.within(g, () => { wet(g, [[214 + 16 * r, 328, 22 + 62 * r, 6 + 9 * r], [250 + 20 * r, 333, 50 * r, 9 * r], [196, 324, 34 * r, 7 * r]], NIGHT, 2.6); line(g, [[180, 330, 1], [226, 334, 4 * r], [284, 328, 1]], SUN); line(g, [[210, 322, 1], [246, 321, 3 * r], [272, 324, 1]], SUN); });
    if (b > 0 && !pop) { const R = 27 * outBack(b); dot(g, 246, 328 - R * 0.8, R + 3, R + 3, BONE); dot(g, 246, 328 - R * 0.8, R, R, BLUE); line(g, [[246 - R * 0.6, 328 - R * 0.9, 1], [246 - R * 0.45, 328 - R * 1.4, 5], [246, 328 - R * 1.55, 1]], BONE); }
    if (pop) { const u = part(t, 0.44, 0.6); for (let i = 0; i < 6; i++) { const a = -Math.PI * (i + 0.5) / 6, p = 22 + 14 * u, q = p + 12; line(g, [[246 + Math.cos(a) * p, 312 + Math.sin(a) * p, 2], [246 + Math.cos(a) * q, 312 + Math.sin(a) * q, 6]], NIGHT); line(g, [[246 + Math.cos(a) * p, 312 + Math.sin(a) * p, 1], [246 + Math.cos(a) * q, 312 + Math.sin(a) * q, 3.4]], BONE); } } splash(g, t, 214, 322, { seed: 104, v: 1.1 });
  });
  const soup = (g, Q) => { Q.soup.draw(g, SUN, NIGHT); Q.soup.within(g, () => { for (const [x, y, w] of [[92, 326, 60], [280, 338, 80], [120, 340, 50], [300, 318, 40], [232, 312, 60]]) line(g, [[x - w / 2, y, 1], [x, y - 3, 4.4], [x + w / 2, y, 1]], HOT); }); for (const [x, y, r] of [[72, 322, 9], [312, 326, 12]]) { dot(g, x, y, r + 2.6, r + 2, NIGHT); dot(g, x, y, r, r - 0.6, SUN); dot(g, x - r * 0.3, y - r * 0.4, r * 0.3, r * 0.25, BONE); } };

  // ============================================================ 11 THE OTHER SIDE. It is ten in the morning, and he was winning
  /* everything in here stands on our ceiling: x to the left, y up */
  const over = (g, fn) => at(g, W, H, Math.PI, 1, fn);
  const CELL = (c, r) => [195 + (c - 1) * (56 + r * 5), 299 + r * 31];
  function winner(g, Q, k) {
    Q.body.draw(g, NIGHT, NIGHT); Q.body.within(g, () => { for (const y of [246, 268, 290]) line(g, [[108, y + 6, 9], [195, y - 4, 10], [282, y + 6, 9]], SUN); });
    at(g, 0, -7 * k, 0, 1, () => { for (const s of [-1, 1]) { dot(g, 195 + s * 57, 178, 14, 17, NIGHT); dot(g, 195 + s * 56, 177, 9, 12, BONE); } Q.face.draw(g, BONE, NIGHT); Q.face.within(g, () => Q.faceSh.fill(g, NIGHT)); Q.hair.draw(g, HOT, NIGHT);
      for (const s of [-1, 1]) { peep(g, s, { x: 195 + s * 23, y: 172, r: 17 + 3 * k, look: [0, 0.75], pupil: lerp(0.5, 0.24, clamp(k)), lid: lerp(0.4, 0, clamp(k)), low: lerp(0.5, 0, clamp(k)) }, { white: BONE, lid: BONE, rim: 3.2 }); line(g, [[195 + s * 42, 148 - 9 * k, 2], [195 + s * 25, 145 - 12 * k, 6.4], [195 + s * 8, 150 - 4 * k, 2]], NIGHT); }
      dot(g, 196, 195, 6, 5, NIGHT); if (k > 0.3) { dot(g, 195, 213, 8, 10 * clamp(k), NIGHT); dot(g, 195, 217, 4.4, 4, HOT); } else { line(g, [[170, 204, 1.4], [184, 213, 4], [204, 213, 5], [222, 202, 1.6]], NIGHT); dot(g, 212, 214, 7, 6, NIGHT); dot(g, 211, 213, 5, 4, HOT); } });
  }
  /* the page he has in front of him, the desk, and a hand on either side of it. up: how far it all jumps */
  function lesson(g, Q, up) {
    Q.desk.fill(g, NIGHT); at(g, 0, -up, 0, 1, () => { Q.page.draw(g, BONE, NIGHT); for (const c of [-0.5, 0.5]) { const a = CELL(1 + c, -0.4), b = CELL(1 + c, 2.4); line(g, [[a[0], a[1], 2], [(a[0] + b[0]) / 2, 330, 4], [b[0], b[1], 2]], NIGHT); } for (const r of [0.5, 1.5]) { const a = CELL(-0.4, r), b = CELL(2.4, r); line(g, [[a[0], a[1], 2], [195, a[1] - 1, 4], [b[0], b[1], 2]], NIGHT); }
      for (const [c, r] of [[0, 0], [2, 2], [2, 0], [0, 1]]) { const [x, y] = CELL(c, r); dot(g, x, y, 16 + r, 11 + r * 0.6, HOT); dot(g, x + 0.6, y - 0.2, 11 + r, 6.8 + r * 0.6, BONE); } });
    for (const s of [-1, 1]) at(g, 195 + s * 116, 330 - up * 0.6, 0, 1, () => { tube(g, [[s * 14, -46, 38], [s * 16, -20, 34], [-s * 2, 4, 30]], NIGHT, { w: [2, 4], ink: BONE }); for (let i = 0; i < 4; i++) { const y = -7 + i * 9; line(g, [[s * 8, y, 13], [-s * 14, y + 2, 13], [-s * 20, y + 3, 8]], NIGHT); line(g, [[s * 8, y, 8], [-s * 13, y + 2, 8], [-s * 18, y + 3, 4]], BONE); } });
    at(g, 88, 316 - up * 2.6, -0.5 - up * 0.02, 1, () => { quad(g, [-7, -48, 7, -48, 7, 22, 0, 38, -7, 22], NIGHT); quad(g, [-4, -45, 4, -45, 4, 21, -4, 21], HOT); quad(g, [-4, 22, 4, 22, 0, 33], BONE); quad(g, [-4, -45, 4, -45, 4, -37, -4, -37], BONE); });
  }
  /* he lives on their ceiling. He is the only one in here who is the right way up */
  const bat = (g, k) => at(g, 70, 414, 0, 1, () => { quad(g, [-8, 4, -7, -10, -2, -10, -2, 4], NIGHT); quad(g, [3, 4, 3, -10, 8, -10, 9, 4], NIGHT); g.fillStyle = NIGHT; g.beginPath(); g.moveTo(-30, -14); g.quadraticCurveTo(-34, -52, -17, -66); g.lineTo(-19, -88); g.lineTo(-6, -76); g.lineTo(6, -76); g.lineTo(19, -88); g.lineTo(17, -66); g.quadraticCurveTo(34, -52, 30, -14); g.lineTo(19, -20); g.lineTo(9, -8); g.lineTo(0, -18); g.lineTo(-9, -8); g.lineTo(-19, -20); g.closePath(); g.fill();
    line(g, [[-14, -20, 1], [-19, -38, 3], [-10, -50, 1]], TEAL); line(g, [[14, -20, 1], [19, -38, 3], [10, -50, 1]], TEAL); for (const s of [-1, 1]) { dot(g, s * 8, -62, 6.4, 6.4, BONE); if (k < 0.5) { flat(g, NIGHT, s * 8 - 7, -69, 14, 7); dot(g, s * 8, -59.6, 2, 2, NIGHT); } else dot(g, s * 8 + 2.4, -65, 2.2, 2.2, NIGHT); } quad(g, [-4, -52, 0, -52, -2, -47], BONE); quad(g, [0, -52, 4, -52, 2, -47], BONE); });
  floor(11, 'other', 'The other side', [195, 129], (Q) => {
    Q.top = lid('-12,45 60,47 130,45 260,47 330,45 402,47'); Q.low = base('-12,414 100,412 200,414 300,412 402,414');
    Q.body = form('150,226 116,240 92,272 84,320! 306,320! 298,272 274,240 240,226', { w: [3, 6] }); Q.face = form('140,160 146,190 160,216 180,230 195,234 212,230 232,216 246,190 250,160 236,126 195,114 154,126', { w: [3, 7.4] }); Q.faceSh = blot('236,110! 280,110! 280,250! 186,250! 214,222 230,196 236,164');
    Q.hair = form('130,172! 124,136 138,104 158,112! 164,86 186,100! 200,76 214,98! 236,84 238,110! 260,106 266,138 260,172! 248,148 236,134! 222,146 208,132! 194,146 178,132! 164,146 154,136! 142,150', { w: [3, 7.4] });
    Q.desk = blot('66,352! 74,300! 316,300! 326,352! 330,396! 316,398! 316,420! 296,420! 294,398! 98,398! 96,420! 76,420! 76,398! 60,396!', { rough: 0.9 }); Q.page = form('112,280! 278,279! 298,382! 92,384!', { w: [2.4, 5.4], rough: 0.7 }); Q.pane = form('20,74! 106,72! 107,196! 19,197!', { w: [5, 9], rough: 0.8 }); Q.map = form('286,136! 378,134! 379,206! 286,207!', { w: [3, 6], rough: 0.7 });
  }, (g, Q) => {
    flat(g, BONE); over(g, () => {
      Q.pane.draw(g, TEAL, NIGHT); Q.pane.within(g, () => { dot(g, 74, 112, 27, 27, NIGHT); dot(g, 74, 112, 22, 22, SUN); for (const [x, y] of [[14, 186], [44, 178], [78, 188], [104, 180]]) dot(g, x, y, 24, 17, NIGHT); }); quad(g, [60, 74, 66, 74, 66, 196, 60, 196], NIGHT); quad(g, [20, 134, 106, 133, 106, 139, 20, 140], NIGHT); quad(g, [10, 197, 116, 196, 118, 207, 8, 208], NIGHT);
      Q.map.draw(g, NIGHT, NIGHT); pen(g, 'GOOD', 332, 158, 23, 0, BONE, 'Display'); pen(g, 'MORNING', 332, 185, 16, 0, SUN, 'Display'); Q.top.fill(g, NIGHT);
      quad(g, [-6, 396, 60, 396, 60, 401, -6, 401], NIGHT); quad(g, [330, 396, 400, 396, 400, 401, 330, 401], NIGHT); winner(g, Q, 0); lesson(g, Q, 0); Q.low.fill(g, NIGHT);
    }); bat(g, 0); nicks(g, [[60, 24, 90], [186, 30, 60], [316, 22, 100], [110, 436, 60], [300, 434, 70]], TEAL, 3.4);
  }, (g, t, Q) => {
    const k = clamp(spring(t, 0.08, 0.26, 2.6), 0, 1.2), up = 15 * Math.sin(Math.PI * part(t, 0, 0.22)); over(g, () => { flat(g, BONE, 120, 58, 152, 176); flat(g, BONE, 62, 236, 266, 158); winner(g, Q, k); lesson(g, Q, up);
      // from below, out of nowhere
      const [x, y] = CELL(1, 1), a = outCubic(part(t, 0, 0.1)), b = outCubic(part(t, 0.09, 0.2)), Y = y - up; const X = [[[x - 30, Y - 22, 4], [x - 30 + 30 * a, Y - 22 + 22 * a, 11], [x - 30 + 62 * a, Y - 22 + 46 * a, 5]]]; if (b > 0) X.push([[x + 32, Y - 21, 4], [x + 32 - 32 * b, Y - 21 + 21 * b, 11], [x + 32 - 64 * b, Y - 21 + 44 * b, 5]]); wet(g, X, BONE, 3); });
    // up through the floor and the desk
    pour(g, t, 195, 47, 126, 0.72, [[-30, 5, 6], [34, 6, 18], [1, 10, 34]]); splash(g, t, 195, 126, { seed: 115, up: -1, rim: null, ray: NIGHT }); if (t > 0.3) bat(g, 1);
  });

  // ============================================================ 12 TOO FAR
  /* seen from so far away that the whole fall fits into it: when hit begins, the ink has just come out at the bottom */
  floor(12, 'far', 'Too far', [195, 246], (Q) => {
    Q.ball = form('195,166 217,170 233,182 239,202 234,222 218,235 195,240 172,235 156,222 151,202 157,182 173,170', { w: [0, 0], rough: 0.7 }); Q.land = ['150,182 164,168 188,166 200,176 190,184 194,194 178,198 172,210 160,204 150,206', '184,214 200,206 214,212 208,226 196,236 186,228', '214,176 226,180 230,190 218,192'].map((s) => blot(s, { rough: 1.4 }));
    Q.dark = feather('226,172 240,188 244,206 238,224 222,238 200,245', { n: 17, len: [8, 24], w: 9, dir: -2.55, flat: 1 });
  }, (g, Q) => {
    flat(g, NIGHT); dot(g, 195, 203, 47, 40, NIGHT); Q.ball.draw(g, TEAL, NIGHT); Q.ball.within(g, () => { Q.land.forEach((s) => s.fill(g, BONE)); Q.dark.fill(g, NIGHT); }); star(g, 0);
    // the school. The light is still on
    quad(g, [185, 168, 185, 159, 191, 159, 195, 154, 199, 159, 205, 159, 205, 168], BONE); quad(g, [193.6, 168, 193.6, 163, 196.6, 163, 196.6, 168], NIGHT); quad(g, [187, 161, 190, 161, 190, 164, 187, 164], HOT); quad(g, [200, 161, 203, 161, 203, 164, 200, 164], NIGHT);
  }, (g, t) => {
    const fall = part(t, 0, 0.5), y = lerp(246, 398, outCubic(fall)); g.save(); if (t > 0.02) { flat(g, NIGHT, 176, 330, 80, 90); star(g, spring(t, 0.16, 0.24, 2.6)); } g.restore();
    const L = [[[195, 167, 4], [195, lerp(167, y, 0.5), 3.4], [195, y, 4]], [195, y, 6, 8.4]]; wet(g, L, BONE, 1.7); dot(g, 193, y - 1, 1.6, 2.4, BONE);
    if (t > 0.1) { const p = outBack(part(t, 0.1, 0.24)); for (const s of [-1, 1]) line(g, [[195 + s * 7, 243, 2], [195 + s * (7 + 9 * p), 243 + 7 * p, 3.4], [195 + s * (7 + 13 * p), 243 + 14 * p, 1]], TEAL); at(g, 250, 270, -0.07, 0.6 + 0.4 * p, () => pen(g, 'thup.', 0, 0, 25, 0, BONE)); }
  });
  /* the only star there is. It steps aside */
  function star(g, k) { const x = 199 + 25 * k, y = 366 - 3 * k; at(g, x, y, 0.35 * k, 1, () => { g.fillStyle = SUN; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - TAU / 4, r = i % 2 ? 4.4 : 11; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); }); }
})(window.BT = window.BT || {});

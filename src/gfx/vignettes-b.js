/* BLEEDTHROUGH: what happens in the hallway, the second lot: closet armwrestle answers forge. (The first seven are in vignettes-a.js, the rest in vignettes-c.js.)
   build, draw, free, dur, picks and the box they are drawn in: see the head of vignettes-a.js. The stage and the tools come from there as well
   (BT.VignetteKit).

   closet      a mop in curlers, in love with a floor. BLUSH
   armwrestle  a small girl, a carton of milk, and what is left of the sixth grade. FROST
   answers     the copier has read them all. GLOW
   forge       a secretary who sees nothing, and a package that sees you. ORCHID
   One loud color each, that belongs to nobody else. Nobody has more than two hands; the ones that come in from below are yours. */
(function (BT) {
  'use strict';
  const I = BT.Ink, F = BT.Figure, { TAU, clamp, lerp, smooth, outBack, outCubic, inCubic, noise1, form, blot, brush, merge } = I, { at, dot, line, combed, stripes, mix, track, blink, hash } = F;
  const { NIGHT, TEAL, HOT, SUN, BONE, HIGH, all, bake, scene, feather, tube, quad, pen, cut, part, spring, quake, lids, peep, sweet, bang, blot2, thing, love } = BT.VignetteKit;
  const S = { l: -236, r: 236, t: -26, b: HIGH };                     // how far the paint goes
  /* your hands: bone, like everything of yours in here */
  const MINE = { fill: BONE, ink: NIGHT, nail: BONE, hi: BONE };


  // ============================================================ 3 THE ANSWER KEY. It has read them all, and it would like to tell somebody
  const GLOW = '#1fe8c4';
  scene('answers', {
    seed: 470000, picks: ['copy', 'back'], dur: [1.8, 1.7], eye: (q) => (q.pick === 0 && q.won ? lerp(158, 176, smooth(0.8, 1, q.u)) : 158),
    make(Q) {
      Q.back = bake((g) => {
        I.seed(470100); g.fillStyle = NIGHT; g.fillRect(S.l - 20, S.t - 20, 700, 500);
        // lockers down both sides, and a door at the far end with nobody behind the glass
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const X = (k) => s * (262 - k * 48 + k * k * 2.2), a = X(i) - s * 2, b = X(i + 1), ty = (x) => 26 + (250 - Math.abs(x)) * 0.16, by = (x) => 300 - (250 - Math.abs(x)) * 0.22; const f = form(`${a},${ty(a)}! ${b},${ty(b)}! ${b},${by(b)}! ${a},${by(a)}!`, { w: [1.4, 3.6], rough: 0.8 }); f.draw(g, TEAL, NIGHT);
          f.within(g, (g) => { const m = lerp(a, b, 0.42); blot(`${a - s * 4 + s * 60},0! ${a + s * 20},0! ${a + s * 20},330! ${m},330! ${m + s * 4},200 ${m - s * 3},100 ${m},0!`, { rough: 1.6 }).fill(g, NIGHT); line(g, [[b + s * 3, 40, 1.4], [b + s * 3, 160, 3], [b + s * 3, 280, 1.4]], GLOW); }); }
        blot('-250,298 -120,272 120,272 250,298! 250,360! -250,360!', { rough: 1 }).fill(g, NIGHT); blot('-128,318! 132,318! 190,356! -190,356!', { rough: 1.4 }).fill(g, TEAL);
        // it has done this to other people
        for (const [x, y, a, k] of [[-142, 82, -0.09, 0], [-116, 128, 0.12, 1]]) at(g, x, y, a, 1, () => { quad(g, [-24, -29, 25, -30, 26, 31, -23, 32], NIGHT); quad(g, [-21, -26, 22, -27, 22.6, 27.6, -20, 28.6], BONE); g.save(); g.beginPath(); g.rect(-21, -26, 43, 54); g.clip(); // a face that was in there when the light went by
          dot(g, k * 6 - 1, 4, 19, 24, NIGHT); blot2(g, [-13, -6, -6, -15, 6, -14, 15, -5, 14, 10, 6, 21, -6, 21, -14, 10], BONE); if (k) { for (const s of [-1, 1]) line(g, [[-4 + s * 9 - 5, -5, 1.4], [-4 + s * 9 + 1, -2, 2.6], [-4 + s * 9 + 5, -6, 1.4]], NIGHT); dot(g, 3, 6, 6, 7, NIGHT); dot(g, 3, 6, 4, 5, BONE); line(g, [[-9, 15, 1], [0, 17, 4], [12, 13, 1]], NIGHT); } else { dot(g, -7, -4, 4, 5, NIGHT); dot(g, 9, -3, 4, 5, NIGHT); dot(g, 1, 11, 9, 7, NIGHT); quad(g, [-5, 5.6, 7, 5.6, 6, 9.4, -4, 9.4], BONE); } g.restore(); quad(g, [-8, -33, 9, -35, 10, -25, -7, -23], SUN); });
        // the hall pass law
        at(g, 146, 100, 0.05, 1, () => { form('-27,-30! 27,-31! 28,32! -26,33!', { w: [2, 5], rough: 0.5 }).draw(g, SUN, NIGHT); pen(g, 'NO', 0, -14, 20, 0, NIGHT, 'Display'); pen(g, 'NOTHING', 0, 6, 11, 0, HOT, 'Display'); line(g, [[-18, 19, 1], [0, 18, 3], [18, 19, 1]], NIGHT); });
      }, all());
      const B = form('-104,158! 104,156! 100,336! -100,338!', { w: [3.4, 10], rough: 0.8 });
      Q.body = bake((g) => {
        I.seed(470300); cut(g, B, BONE, (g) => { blot('56,140! 130,140! 130,350! 30,350! 62,280 44,220', { rough: 1.2 }).fill(g, NIGHT); feather('54,166 44,220 62,280 34,332', { n: 18, len: [8, 24], w: 9, dir: Math.PI, flat: 1 }).fill(g, NIGHT); quad(g, [-120, 158, 120, 156, 120, 171, -120, 173], NIGHT); quad(g, [-98, 159, 20, 158, 12, 166, -98, 167], HOT);
          for (const y of [258, 296]) { line(g, [[-104, y, 3], [0, y - 1, 4.4], [104, y - 1, 3]], NIGHT); quad(g, [-20, y + 11, 22, y + 10, 21, y + 18, -19, y + 19], NIGHT); } });
        // the buttons, all of them on COPY
        for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { dot(g, -84 + c * 17, 188 + r * 16, 7, 6.6, NIGHT); dot(g, -85 + c * 17, 187 + r * 16, 4.6, 4.2, r === 1 && c === 0 ? HOT : TEAL); } form('58,182! 90,181! 90,205! 58,206!', { w: [1.8, 4] }).draw(g, NIGHT, NIGHT); quad(g, [60, 184, 88, 183, 88, 203, 60, 204], TEAL); pen(g, '99', 74, 194, 16, 0, BONE, 'Display');
      }, [-118, 144, 118, 348], { edge: 0.6 });
      Q.lid = form('-112,-2! -108,-46 -96,-56! 96,-58! 108,-46 112,-4! 0,1', { w: [3.4, 10], rough: 0.8 }); Q.lidSh = merge(blot('54,-80! 130,-80! 130,20! 40,20! 62,-20'), feather('56,-56 62,-24 46,-4', { n: 9, len: [7, 20], w: 8, dir: Math.PI, flat: 1 }), blot('-130,-11! 130,-13! 130,10! -130,10!'));
      Q.key = form('-96,-116! 94,-118! 98,122! -94,126!', { w: [3, 8], rough: 0.7 }); Q.rag = form('-60,-54! 62,-58! 66,30! 48,20! 34,40! 16,22! 0,46! -18,26! -34,44! -48,24! -62,36!', { w: [2.6, 7], rough: 0.7 });
    },
    draw(g, t, q, Q) {
      const u = q.u, copy = q.pick === 0, back = q.pick === 1; if (back && u > 0.72) return unlook(g, t, u - 0.72, q, Q);
      const c = q.clock % 6.6, jam = copy && !q.won ? smooth(0.62, 0.68, u) : 0, done = copy && q.won ? part(u, 0.86, 1.06) : 0; g.save(); quake(g, t, jam * (1.4 - part(u, 0.62, 1.6))); Q.back.draw(g);
      /* the light goes from left to right, and for as long as it takes, the hallway is not empty */
      const run = copy ? (u < 0.6 ? (u / 0.2) % 1 : 1) : back ? 1 : part(c, 3.2, 4.7), lit = run > 0 && run < 1, bar = lerp(-92, 92, run);
      [[-226, 118, 9, 0], [-190, 176, 8, 0], [-206, 224, 8.6, 0], [-150, 196, 7.4, 0], [-124, 226, 6.6, 0], [128, 170, 6.8, 1], [156, 208, 7.8, 1], [186, 150, 8.6, 1], [214, 200, 9, 1], [134, 240, 6.6, 1], [222, 110, 8.6, 1]].forEach(([x, y, r, s], i) => {
        const one = i === 6 && !copy && !back && c > 0.6 && c < 2.4, k = jam ? 1 : copy && q.won ? (u < 0.62 ? smooth(0.7, 1, 1 - Math.abs(bar / 92 - (s ? 0.7 : -0.7))) * 0 + (lit && (s ? bar > 0 : bar < 0) ? 1 : 0) : 0) : lit && (s ? bar > 10 : bar < -10) ? 1 : one ? 1 : 0; if (!k) return;
        for (const d of [-1, 1]) peep(g, d, { x: x + d * r * 1.12, y, r: r * (jam ? 1.24 : 1), look: jam ? [0, 0] : q.see(x, y, [clamp(-x / 160, -0.8, 0.8), 0.1]), pupil: jam ? 0.3 : 0.5, lid: jam ? 0 : one ? Math.max(0.4, blink(c, 0.9, 0.3)) : 0.26, ang: jam ? 0.3 : 0.1 }, { rim: 2.6, white: jam ? SUN : i % 3 ? BONE : GLOW }); });
      if (lit || jam) { const X = jam ? 0 : bar; quad(g, [X - 14, 150, X + 14, 150, X * 1.7 + 70, -30, X * 1.7 - 70, -30], jam ? HOT : GLOW); }
      copier(g, t, Q, { bar, lit, gape: jam ? 1 : 0, shut: back ? smooth(0.34, 0.44, u) : done, look: q.see(0, 90, [0, 0.35]), hum: lit ? 1 : 0, tongue: copy ? 1 - smooth(0, 0.14, u) : back ? 1 - smooth(0.1, 0.4, u) : 1, scream: jam, sly: back ? 1 : 0, wink: copy && q.won && u > 1.4 && u < 1.62 ? 1 : 0, warm: c });
      if (copy && !jam && u < 0.9 && u > 0.1) for (let i = 0; i < 3; i++) { const k = part(u, 0.18 + i * 0.2, 0.36 + i * 0.2); if (k > 0 && k < 1) at(g, 0, 160 + k * 240, k * (i - 1) * 0.5, 0.7, () => { Q.key.draw(g, BONE, NIGHT); for (let j = 0; j < 4; j++) line(g, [[-66, -70 + j * 48, 6], [0, -72 + j * 48, 11], [60, -70 + j * 48, 6]], NIGHT); }); }
      if (back && u < 0.4) { const k = smooth(0, 0.12, u) * (1 - smooth(0.26, 0.4, u)), hy = lerp(420, 236, k) - smooth(0.12, 0.3, u) * 40; arm2(g, 40, hy + 40, 1); at(g, 40, hy + 46, -0.1, 0.8, () => F.hand(g, { curl: [0.1, 0.1, 0.14, 0.2], spread: 0.4, thumb: -0.5, tuck: 0.2, lean: 0 }, MINE, { back: true })); }
      if (done > 0) { // it was always C
        const b = spring(u, 0.86, 0.3, 1.8), y = lerp(480, 196, b), sw = Math.sin(t * 1.2) * 0.012; for (const s of [-1, 1]) tube(g, [[s * 190, y + 220, 66], [s * 158, y + 140, 58], [s * 104, y + 66, 40]], TEAL, { w: [3, 8], ink: NIGHT, inside: (g, s2, N) => { stripes(g, s2, N, { gap: 17, color: BONE, bow: 5, start: 9 }); combed(g, s2, N, 0.12, NIGHT, 6 + s); } });
        at(g, 0, y - 22, -0.03 + sw, 0.98, () => { cut(g, Q.key, BONE, (g) => { quad(g, [80, -130, 110, -130, 110, 140, 70, 140, 84, 60], NIGHT); }); pen(g, 'ANSWER KEY', -8, -94, 22, 0, NIGHT, 'Display'); line(g, [[-82, -77, 1.6], [0, -78, 4], [76, -78, 1.6]], NIGHT); for (let i = 0; i < 8; i++) { const x = i < 4 ? -72 : 6, yy = -54 + (i % 4) * 42, z = part(u, 1.06 + i * 0.05, 1.12 + i * 0.05); pen(g, i + 1 + '.', x + 6, yy, 21, 0, NIGHT, 'Hand'); if (z > 0) { pen(g, 'C', x + 40, yy, 37 * (1.5 - 0.5 * z), (hash(i + 3)) * 0.14, i === 7 ? HOT : NIGHT, 'Display'); if (i === 7) ring2(g, x + 40, yy, t); } } });
        for (const s of [-1, 1]) at(g, s * 98, y + 66, s * -0.42, 1, () => { g.scale(s * 0.76, 0.76); F.hand(g, { curl: [0.62, 0.66, 0.7, 0.74], spread: 0.1, thumb: 0.5, tuck: 0.2, lean: -0.2 }, MINE, { back: true }); }); }
      if (jam) { // it is not a quiet machine
        for (let i = 0; i < 9; i++) { const k = (t * 0.9 + i * 0.111) % 1, a = i % 2 ? -2.95 + (i * 0.17) % 0.6 : -0.7 + (i * 0.13) % 0.55, d = 40 + k * 260; at(g, Math.cos(a) * d, 130 + Math.sin(a) * d + k * k * 190, k * 7 + i, 0.24 + (i % 3) * 0.05, () => { Q.key.draw(g, BONE, NIGHT); for (let j = 0; j < 4; j++) line(g, [[-60, -70 + j * 44, 7], [0, -72 + j * 44, 12], [60, -70 + j * 44, 7]], NIGHT); }); }
        // there you go, with what you have
        const k = outCubic(part(u, 0.8, 1.3)), X = lerp(-40, 112, k), Y = lerp(330, 262, k) + Math.abs(Math.sin(t * 9)) * -7; runner(g, X, Y, t, Q); }
      g.restore();
    },
  });
  const arm2 = (g, x, y, s) => tube(g, [[x + s * 60, y + 260, 66], [x + s * 24, y + 130, 56], [x, y + 4, 40]], TEAL, { w: [3, 8], ink: NIGHT, inside: (g, q, N) => { stripes(g, q, N, { gap: 17, color: BONE, bow: 5, start: 6 }); combed(g, q, N, 0.12, NIGHT, 6); } });
  /* somebody has circled it, twice */
  const ring2 = (g, x, y, t) => { const L = []; for (let i = 0; i <= 26; i++) { const a = -0.6 + i / 26 * TAU * 1.6, r = 1 + i * 0.006; L.push([x + Math.cos(a) * 25 * r, y + Math.sin(a) * 20 * r, 1 + Math.sin(i / 26 * Math.PI) * 2.6]); } line(g, L, HOT); };
  /* 0,158 is the edge of the glass. o: bar x of the light, lit, gape 0..1, shut 0..1, look, tongue 0..1, scream, sly, wink */
  function copier(g, t, Q, o) {
    const open = (1 - o.shut) * (1 + o.gape * 1.25), hum = Math.sin(t * (o.lit || o.scream ? 60 : 24)) * (o.scream ? 2 : o.lit ? 1 : 0.4), y = 156 - 30 * open; g.save(); g.translate(hum, 0);
    // what is under the lid
    if (open > 0.05) { quad(g, [-108, y - 4, 108, y - 6, 106, 162, -106, 163], NIGHT); quad(g, [-100, y + 2, 100, y, 98, 158, -98, 159], o.scream ? HOT : GLOW); if (o.lit) { quad(g, [o.bar - 13, y - 2, o.bar + 13, y - 2, o.bar + 15, 160, o.bar - 15, 160], BONE); }
      const n = 7; for (let i = 0; i < n; i++) { const x = -84 + i * 28; if (o.scream) { quad(g, [x - 13, y, x + 13, y, x + 1, y + 27], NIGHT); quad(g, [x - 9, y, x + 9, y, x + 1, y + 20], BONE); quad(g, [x + 1, 160, x + 27, 160, x + 14, 134], NIGHT); quad(g, [x + 5, 160, x + 23, 160, x + 14, 141], BONE); } else if (open > 0.5) { quad(g, [x - 9, y, x + 9, y, x + 7, y + 8, x - 7, y + 8], NIGHT); quad(g, [x - 6.6, y, x + 6.6, y, x + 5, y + 5, x - 5, y + 5], BONE); } } }
    Q.body.draw(g);
    // still warm
    if (o.tongue > 0.02) { const L = o.tongue, w = Math.sin(t * 1.6) * 4, yb = 158 + 92 * L, P = (k) => { g.beginPath(); g.moveTo(-37 - k, 146); g.quadraticCurveTo(0, 141 - k, 37 + k, 146); g.quadraticCurveTo(44 + k, 158, 40 + k, 172); g.quadraticCurveTo(38 + k + w * 0.5, 158 + 60 * L, 41 + k + w, yb + k); g.quadraticCurveTo(20 + w, yb + 12 * L + k, w, yb + k * 0.8); g.quadraticCurveTo(-22 + w, yb - 10 * L + k, -39 - k + w, yb + 2 + k); g.quadraticCurveTo(-34 - k + w * 0.5, 158 + 50 * L, -40 - k, 172); g.quadraticCurveTo(-44 - k, 158, -37 - k, 146); g.closePath(); };
      g.save(); g.translate(1.4, 1.8); P(4.4); g.fillStyle = NIGHT; g.fill(); g.restore(); P(0); g.fillStyle = BONE; g.fill(); g.save(); g.clip(); blot2(g, [24 + w, 130, 60, 130, 60, 280, 10 + w, 280, 26 + w, 230, 30, 180], NIGHT); pen(g, 'THE', -9, 170, 13, 0, HOT, 'Display'); pen(g, 'ANSWERS', -7 + w * 0.2, 185, 10.4, 0, NIGHT, 'Display'); for (let i = 0; i < 4; i++) { const yy = 201 + i * 13, d = w * (0.3 + i * 0.2); dot(g, -30 + d, yy, 2.4, 2.4, NIGHT); line(g, [[-22 + d, yy, 1.4], [-10 + d, yy - 1.6, 3.4], [2 + d, yy + 1, 3], [14 + d, yy - 1, 1.2]], i === 2 ? HOT : NIGHT); } g.restore();
      for (let i = 0; i < 2; i++) { const k = (t * 0.4 + i * 0.5) % 1, z = Math.sin(k * Math.PI), x = -58 + i * 112, y0 = 238 - k * 46; line(g, [[x, y0, 0.8], [x + 6 * Math.sin(k * 9), y0 - 11, 3.6 * z], [x - 4, y0 - 24, 0.8]], HOT); } }
    // the upper half of the conversation
    at(g, -104, y + 1, -0.035 * open - o.gape * 0.1, 1, () => { g.translate(104, 0); cut(g, Q.lid, HOT, (g) => { Q.lidSh.fill(g, NIGHT); line(g, [[-98, -18, 1.4], [-95, -40, 5], [-84, -49, 1.4]], BONE); });
      for (const s of [-1, 1]) { const w = o.wink && s > 0; at(g, s * 33 - 4, -48 - o.gape * 6, 0, 1, () => { dot(g, 2, 8, 29, 24, NIGHT); peep(g, s, { x: 0, y: 0, r: 22 + o.gape * 4, look: o.scream ? [0, 0] : o.look, pupil: o.scream ? 0.2 : 0.44, lid: w ? 1 : o.scream ? 0 : Math.max(o.sly ? 0.46 : 0.24, blink(t, 4.4, 0.4)), ang: o.scream ? -0.1 : 0.14, low: o.sly * 0.24 }, { lid: HOT, rim: 3.6 }); }); } });
    g.restore();
  }
  /* it is only cheating if you walk. 0,0 is the hips */
  function runner(g, x, y, t, Q) {
    at(g, x, y, 0.16, 1.05, () => { const a = Math.sin(t * 18), P = (s) => tube(g, [[0, 0, 17], [s * a * 20, 20, 16], [s * a * 32 - Math.abs(a) * 8, 40 - Math.max(0, s * a) * 10, 12]], NIGHT, { w: [1, 2], ink: BONE }); for (const s of [-1, 1]) { P(s); const fx = s * a * 32 - Math.abs(a) * 8, fy = 42 - Math.max(0, s * a) * 10; dot(g, fx + 5, fy + 2, 14, 8, NIGHT); dot(g, fx + 5, fy + 1, 11, 5, HOT); }
      tube(g, [[4, -36, 15], [-20, -28, 14], [-30, -12 + a * 8, 11]], TEAL, { w: [2, 5], ink: NIGHT }); dot(g, -31, -9 + a * 8, 8, 8, NIGHT); dot(g, -31.6, -9.6 + a * 8, 5.4, 5.4, BONE); tube(g, [[0, 2, 32], [3, -20, 36], [6, -40, 30]], TEAL, { w: [2.4, 6], ink: NIGHT, inside: (g, s, N) => { stripes(g, s, N, { gap: 11, color: BONE, bow: 3, start: 4 }); combed(g, s, N, 0.12, NIGHT, 4); } });
      dot(g, 13, -63, 25, 25, NIGHT); dot(g, 12, -64, 21, 21, BONE); blot2(g, [-14, -58, -16, -84, 4, -96, 30, -92, 40, -76, 30, -78, 18, -80, 10, -70, 6, -52, -6, -44, -14, -58], NIGHT); peep(g, 1, { x: 20, y: -64, r: 6.6, look: [-0.9, 0], pupil: 0.44, lid: 0 }, { rim: 1.6 }); dot(g, 23, -50, 4.6, 5.4, NIGHT);
      tube(g, [[6, -36, 15], [26, -36, 14], [40, -52, 11]], TEAL, { w: [2, 5], ink: NIGHT }); at(g, 50, -74 + a * 3, 0.3 + a * 0.12, 0.44, () => { cut(g, Q.rag, BONE, null); pen(g, '8. C', 0, -18, 44, 0, NIGHT, 'Display'); }); dot(g, 41, -54, 8, 8, NIGHT); dot(g, 40.4, -54.6, 5.4, 5.4, BONE); });
  }
  /* you close your eyes. It is written on the inside */
  function unlook(g, t, u, q, Q) {
    const shut = smooth(0, 0.2, u), X = S.l - 9; if (shut < 1) { Q.back.draw(g); copier(g, t, Q, { bar: 0, lit: false, gape: 0, shut: 1, look: [0, 0.2], tongue: 0, sly: 1 }); }
    const k = shut; lids(g, 190 * k - 10, 255 * k - 30, 400 - 200 * k, 400 - 140 * k); if (k > 0.96) { g.fillStyle = NIGHT; g.fillRect(X, S.t - 9, 500, 500); }
    if (u < 0.2) return; const c = u - 0.2, z = spring(c, 0, 0.3, 2), fl = c < 0.4 && !q.calm ? (Math.sin(c * 60) > -0.3 ? 1 : 0) : 1, dr = Math.sin(t * 0.8) * 5; if (!fl) return;
    for (const [d, col] of [[7, HOT], [0, GLOW]]) { at(g, dr + d, 156 + d * 0.8 + Math.sin(t * 1.1) * 3, -0.05 + Math.sin(t * 0.7) * 0.02, z, () => { pen(g, '8. C', 0, 0, 124, 0, col, 'Display'); }); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 0.25, z2 = 15 + (i % 3) * 7; pen(g, 'C', Math.cos(a) * 158, 158 + Math.sin(a) * 88, z2 * Math.min(1, c * 2), Math.sin(t + i) * 0.4, i % 2 ? TEAL : GLOW, 'Display'); }
    // a lash or two
    for (const e of [-0.9, -0.66, -0.4, 0.4, 0.66, 0.9]) { const x = e * 170, y = 258 - e * e * 34; line(g, [[x, y, 6], [x + e * 9, y + 12, 4.4], [x + e * 24, y + 22, 1]], GLOW); } line(g, [[-172, 222, 1.4], [-90, 252, 5], [0, 262, 7], [90, 252, 5], [172, 222, 1.4]], GLOW);
  }

  // ============================================================ 2 ARM WRESTLING. She does her homework with the other one
  const FROST = '#8fd6ff', LITTLE = { fill: SUN, ink: NIGHT, nail: BONE, hi: BONE }, SORE = { fill: HOT, ink: NIGHT, nail: BONE, hi: BONE };
  scene('armwrestle', {
    seed: 465000, picks: ['candy', 'thing'], dur: [1.8, 1.8], eye: () => 160,
    make(Q) {
      Q.back = bake((g) => {
        I.seed(465100); g.fillStyle = NIGHT; g.fillRect(S.l - 20, S.t - 20, 700, 500);
        blot('-228,20! -100,-4 -20,22! 70,30! 250,36! 250,300! -236,300! -222,200 -234,100', { rough: 1.8 }).fill(g, FROST); feather('-224,18 -100,-2 -20,22 70,30 240,36', { n: 46, len: [6, 24], w: 9, dir: Math.PI / 2, flat: 1 }).fill(g, NIGHT); feather('-230,40 -224,190 -232,280', { n: 20, len: [6, 22], w: 9, dir: 0, flat: 1 }).fill(g, NIGHT);
        // everybody who has tried, in order. The floor is wet from the ice
        for (const [x, l] of [[84, 20], [150, 12], [204, 26]]) brush(`${x},206,1 ${x + 30},${208},3 ${x + 60},206,1`, { rough: 0.6 }).fill(g, BONE);
        // the league table. She has done it in crayon, and she is honest
        at(g, -124, 82, -0.05, 0.9, () => { form('-50,-38! 48,-40! 50,40! -48,42!', { w: [2.4, 6], rough: 0.6 }).draw(g, BONE, NIGHT); pen(g, 'YOU', -25, -20, 20, 0, NIGHT, 'Hand'); pen(g, 'ME', 25, -20, 20, 0, HOT, 'Hand'); line(g, [[-44, -7, 1.4], [0, -8, 2.6], [44, -8, 1.4]], NIGHT); line(g, [[-2, -34, 1.4], [-1, 0, 2.4], [-2, 34, 1.4]], NIGHT);
          for (let r = 0; r < 3; r++) for (let j = 0; j < 2; j++) { const x = 5 + j * 19, y = 3 + r * 12; for (let i = 0; i < 4; i++) line(g, [[x + i * 3.6, y - 4, 1.6], [x + i * 3.6 - 0.8, y + 5, 1.8]], HOT); line(g, [[x - 3, y + 4, 1.4], [x + 14, y - 3, 1.8]], HOT); } pen(g, 'no', -26, 14, 22, -0.1, NIGHT, 'Hand'); quad(g, [-12, -46, 12, -48, 13, -37, -11, -35], SUN); });
      }, all());
      Q.table = bake((g) => {
        I.seed(465200); blot('-250,268! 250,268! 250,360! -250,360!').fill(g, NIGHT); cut(g, form('-214,236! 214,234! 236,268! -238,270!', { w: [3, 7], rough: 0.8 }), TEAL, (g) => { for (const [y, a, b] of [[243, -190, 60], [251, -60, 200], [260, -200, 20]]) brush(`${a},${y},.8 ${(a + b) / 2},${y + 1},2.4 ${b},${y},.8`).fill(g, NIGHT); blot('130,230! 250,230! 250,280! 90,280! 120,256').fill(g, NIGHT); });
        form('-240,270! 238,268! 236,284! -238,287!', { w: [2, 5], rough: 0.8 }).draw(g, BONE, NIGHT); quad(g, [-250, 279, 250, 277, 250, 300, -250, 300], NIGHT);
        // it is always the same spot
        blot('-190,250 -176,241 -158,244 -138,241 -122,250 -134,260 -156,258 -178,262', { rough: 1 }).fill(g, NIGHT); for (const [x, y, x1, y1] of [[-186, 250, -214, 244], [-178, 260, -196, 274], [-126, 252, -98, 247], [-134, 259, -112, 272], [-156, 244, -160, 232], [-156, 258, -152, 284]]) line(g, [[x, y, 4], [(x + x1) / 2, (y + y1) / 2 + 2, 3], [x1, y1, 0.8]], NIGHT); for (const [x, a] of [[-172, -0.4], [-160, 0.1], [-146, 0.3]]) at(g, x, 251, a, 1, () => quad(g, [-4, 3, 0, -12, 4, 3], BONE));
      }, [-250, 226, 250, 344], { edge: 0.7 });
      Q.head = form('-53,-50! 0,-56 52,-49! 56,0 52,40 40,51! 0,55 -41,51! -53,39 -57,0', { w: [3, 8.4], rough: 0.8 }); Q.headSh = merge(blot('34,-70! 90,-70! 90,70! 12,70! 34,36 42,8 32,-24', { rough: 1 }), feather('35,-44 42,6 32,36 18,52', { n: 14, len: [6, 18], w: 8, dir: Math.PI, flat: 1 }));
      Q.fringe = form('-58,-22! -58,-56 -30,-66 0,-68 34,-66 58,-54 58,-20! 44,-24! 40,-32! 24,-29! 8,-33! -10,-29! -26,-33! -42,-28! -46,-22!', { w: [3, 7.6], rough: 0.8 }); Q.tail = form('-6,-10! 10,-20 34,-22! 40,-4 36,26! 12,30 -4,14!', { w: [2.6, 6.6] });
      Q.dress = form('-30,56! -58,70 -70,92 -76,130! 76,130! 70,92 56,70 30,56!', { w: [3, 8] }); Q.puff = form('-22,-6 -14,-22 4,-24 20,-12 22,8 8,20 -14,18', { w: [2.4, 6] });
      Q.carton = form('-16,-22! 15,-22! 16,24! -16,25!', { w: [2.2, 5.4], rough: 0.4 }); Q.roof = form('-16,-22! -11,-36! 11,-36! 15,-22!', { w: [2, 4.6], rough: 0.4 });
      Q.bag = form('-28,4 -26,-12 -12,-19 -6,-25! 6,-25! 12,-19 27,-11 29,4 16,13 -14,14', { w: [2.4, 6] });
      Q.big = ['-34,-72! -30,-90 30,-92 36,-70! 38,-36 26,-22! 60,-12 78,20 84,180! -84,180! -78,20 -60,-12 -26,-22! -38,-38', '-30,-60 -40,-96! -24,-84! -14,-104! -2,-86! 12,-106! 20,-85! 36,-96! 32,-60 34,-34 24,-22! 56,-10 70,24 76,180! -76,180! -70,24 -56,-10 -24,-22! -34,-36', '-36,-70! -36,-84! 40,-86! 54,-76! 36,-68! 36,-36 24,-24! 62,-12 80,26 86,180! -86,180! -80,26 -60,-12 -24,-24! -36,-38'].map((q) => form(q, { w: [2.6, 6], rough: 1.2 }));
    },
    draw(g, t, q, Q) {
      const u = q.u, on = q.pick >= 0, won = on && q.won, slam = won ? 0.8 : 0.4, hit = on && u >= slam, c = q.clock % 6.4;
      const pump = on ? 0 : smooth(3.4, 3.56, c) * (1 - smooth(4.5, 4.9, c)), gasp = on ? (hit ? 1 : 0) : smooth(3.45, 3.6, c) * (1 - smooth(5, 5.3, c)), strain = on && !hit ? smooth(0.16, 0.24, u) : 0;
      g.save(); quake(g, t, hit ? 1.5 * (1 - part(u, slam, slam + 0.5)) : strain * 0.3); Q.back.draw(g);
      // the line
      [[216, 158, 0.78, 1, 2], [172, 148, 0.86, 2, 0], [122, 138, 0.94, 0, 1]].forEach(([x, y, z, k, i]) => sufferer(g, t, Q, x + gasp * 7, y + Math.sin(t * 1.5 + i) * 1.5 - gasp * 5, z, k, i, gasp, hit && !won));
      const say = won && hit ? smooth(1.3, 1.42, u) : 0, down = won && hit && u < 1.3;
      sister(g, t, Q, { look: down ? [-0.1, 0.95] : won && hit ? [0, 0.1] : q.see(0, 140, [-0.35, 0.1]), wide: say, lid: say ? 0 : down ? 0.42 : hit ? 1 : 0.4 - pump * 0.1, grin: say, sip: say ? 0 : 1, brow: pump * 0.7 + say, nod: hit ? spring(u, slam, 0.3, 3) * 2 : 0 }, !(won && hit));
      Q.table.draw(g);
      // they do not reach the floor yet
      for (const s of [-1, 1]) { const a = Math.sin(t * 2.4 + s * 0.9) * 0.24 * (1 - pump); at(g, -4 + s * 22, 284, a, 1, () => { tube(g, [[0, -4, 15], [0, 14, 14], [0, 28, 12]], SUN, { w: [2, 5], ink: NIGHT }); quad(g, [-8, 17, 8, 17, 8, 29, -8, 29], BONE); at(g, 0, 36, 0, s, () => { dot(g, 4, 0, 16, 9, HOT); quad(g, [-11, 4, 21, 4, 19, 9, -9, 9], BONE); }, 1); }); }
      // what it is about
      if (on) { const a = outCubic(part(u, 0, 0.14)), id = q.item || q.give; if (q.pick === 0) { if (!hit) for (let i = 0; i < 3; i++) sweet(g, 20 + i * 30, lerp(330, 250 - (i % 2) * 7, a), 11, i); else for (let i = 0; i < 6; i++) { const k = part(u, slam, slam + 0.5 + i * 0.05); if (won) sweet(g, lerp(40, -44 + i * 27, k), 254 - (i % 2) * 8 - Math.sin(k * Math.PI) * (26 + i * 5), 11.4, i + k * 6); else if (k < 1) sweet(g, lerp(40, 60, k), lerp(250, 292, k * k), 11, k * 3); } }
        else if (!hit) thing(g, id, 48, lerp(340, 244, a), 50, t, 0.1); else if (won) { const k = spring(u, slam + 0.12, 0.3, 2.6), sq = 1 + Math.sin(u * 30) * 0.24 * (1 - part(u, slam, slam + 0.5)); at(g, 58, 232, 0, 1, () => { at(g, 0, 0, q.calm ? 0 : t * 0.3, k, () => bang(g, 0, 0, 44, 21, BONE)); g.scale(sq, 2 - sq); thing(g, id, 0, 0, 66 * k, t, Math.sin(t * 1.4) * 0.06); }); } else at(g, 52, 257, 0.02, 1, () => { const k = spring(u, slam, 0.24, 2); g.scale(1.45, 0.3 + (1 - k) * 0.5); thing(g, id, 0, 0, 58, t); }); }
      /* the arm. It is seven years old as well */
      const shake = strain ? Math.sin(t * 60) * 2 : 0, ang = !on ? Math.sin(t * 1.2) * 0.04 : !hit ? (won ? -0.1 + track(u, [[0.2, 0], [0.4, -0.2], [0.6, 0.1], [0.72, 0.34], [slam, 1.5]]) : track(u, [[0.2, 0], [0.36, 0.05], [slam, -1.5]])) : won ? lerp(1.45, 0, outBack(part(u, 1.34, 1.6))) : lerp(-1.45, 0, part(u, slam + 0.1, slam + 0.26));
      const ex = -74, ey = 246, L = 62, hx = ex + Math.sin(ang) * L + shake, hy = ey - Math.cos(ang) * L, muscle = pump * (1 + Math.sin(t * 30) * 0.06) + strain * 0.12;
      tube(g, [[-46, 214, 21 + muscle * 26], [lerp(-62, -74, muscle), 226 - muscle * 34, 22 + muscle * 50], [ex, ey - 1, 21 + muscle * 10], [lerp(ex, hx, 0.5) - muscle * 8, lerp(ey, hy, 0.5), 21 + muscle * 24], [hx, hy, 15 + muscle * 8]], SUN, { w: [2.4, 6.4], ink: NIGHT, inside: (g, s, N) => combed(g, s, N, 0.2, NIGHT, 6) });
      if (muscle > 0.4) { line(g, [[-104, 192, 1], [-92, 176, 4], [-72, 176, 1]], NIGHT); line(g, [[-52, 206, 1], [-64, 214, 3.6], [-80, 212, 1]], NIGHT); for (const [x, y, a] of [[-112, 152, -2.2], [-62, 140, -1.3], [-126, 186, -2.9]]) line(g, [[x, y, 1], [x + Math.cos(a) * 12, y + Math.sin(a) * 12, 5], [x + Math.cos(a) * 24, y + Math.sin(a) * 24, 1]], NIGHT); }
      at(g, -46 - muscle * 4, 210 - muscle * 6, 0, 1 + muscle * 0.2, () => { cut(g, Q.puff, BONE, (g) => blot2(g, [4, -30, 40, -30, 40, 40, -10, 40, 10, 14, 12, -8], NIGHT)); if (muscle > 0.4) for (const [x, y] of [[-20, -2], [-12, 14], [-16, -18]]) quad(g, [x - 4, y, x + 6, y - 6, x + 8, y + 5], NIGHT); });
      const twiddle = Math.sin(t * 3) * 0.12, held = on && !hit && u > 0.12, limp = won && hit && u < 1.34;
      at(g, hx, hy, ang * 0.9 - 0.06, 0.5 + muscle * 0.08, () => F.hand(g, held ? F.hand.fist : limp ? F.hand.limp : pump > 0.3 ? F.hand.fist : { curl: [0.12 + twiddle, 0.14 - twiddle, 0.18 + twiddle, 0.24 - twiddle], spread: 0.8, thumb: -0.7, tuck: 0.3, lean: 0 }, LITTLE, {}));
      // and yours
      if (on && !hit) { const k = outCubic(part(u, 0, 0.14)), X = lerp(-150, hx - 2, k), Y = lerp(390, hy - 22, k); tube(g, [[-210, 380, 66], [-160 + shake, 306, 56], [X - 14, Y + 26, 38]], TEAL, { w: [3, 8], ink: NIGHT, inside: (g, s, N) => { stripes(g, s, N, { gap: 17, color: BONE, bow: 5, start: 6 }); combed(g, s, N, 0.12, NIGHT, 6); } }); at(g, X - 8, Y + 22, 0.24 + ang * 0.8, 0.72, () => F.hand(g, F.hand.fist, MINE, { back: true }));
        if (u > 0.14) for (let i = 0; i < 4; i++) tube(g, [[hx + 21 - i * 0.6, hy - 44 + i * 10, 9], [hx + 9, hy - 46 + i * 10, 9.4], [hx - 1 - i, hy - 43 + i * 10, 7.6]], SUN, { w: [1.6, 3.6], ink: NIGHT });
        if (strain) for (let i = 0; i < 4; i++) { const k2 = (t * 2.4 + i * 0.25) % 1, a = -2.7 + i * 0.6; F.drop(g, X + Math.cos(a) * (40 + k2 * 40), Y - 16 + Math.sin(a) * (40 + k2 * 40), 5 * Math.max(0, 1 - k2), a, BONE, NIGHT); } }
      if (hit && !won) { // nobody saw it happen
        const k = spring(u, slam, 0.2, 2.4), th = 1 + Math.max(0, Math.sin(t * 5)) * 0.05; for (const [x, y, x1, y1] of [[-150, 244, -190, 200], [-120, 246, -96, 214], [-196, 252, -236, 236], [-150, 262, -170, 306], [-110, 262, -78, 300]]) line(g, [[x, y, 8], [(x + x1) / 2 + 5, (y + y1) / 2, 5], [x1, y1, 1]], NIGHT);
        tube(g, [[-213, 372, 66], [-191, 318, 56], [-165, 272, 38]], TEAL, { w: [3, 8], ink: NIGHT, inside: (g, s, N) => { stripes(g, s, N, { gap: 17, color: BONE, bow: 5, start: 6 }); combed(g, s, N, 0.12, NIGHT, 6); } });
        at(g, -165, 262, 1.36, 1, () => { g.scale(0.62 + (1 - k) * 0.2, 0.86 * th); F.hand(g, { curl: [0, 0, 0, 0], spread: 1.5, thumb: -1.2, tuck: 0.1, lean: 0 }, SORE, { shade: false }); });
        const z = part(u, slam + 0.45, slam + 0.8); if (z > 0) icebag(g, Q, -124, lerp(90, 226, inCubic(z)) + (z >= 1 ? Math.sin(t * 2) * 0.8 : 0), 1.15, 0.08); if (u < slam + 0.09 && !q.calm) bang(g, -140, 236, 120, 5, BONE, NIGHT, 12); else for (let i = 0; i < 3; i++) { const a = t * 2.6 + i * 2.1; bang(g, -128 + Math.cos(a) * 44, 196 + Math.sin(a) * 11, 8, 3 + i, SUN, NIGHT, 5); } }
      if (hit && won) { if (u < slam + 0.1 && !q.calm) bang(g, -14, 236, 110, 5, BONE, NIGHT, 12); if (say) at(g, -78, 128, -0.1, say * (1 + Math.sin(t * 6) * 0.04), () => { for (const a of [-2.3, -1.57, -0.84]) line(g, [[Math.cos(a) * 14, Math.sin(a) * 14, 1.4], [Math.cos(a) * 26, Math.sin(a) * 26, 6], [Math.cos(a) * 38, Math.sin(a) * 38, 1]], HOT); }); }
      g.restore();
    },
  });
  /* one of the big ones. gasp 0..1, shut: does not want to see it */
  function sufferer(g, t, Q, x, y, z, k, i, gasp, shut) {
    at(g, x, y, Math.sin(t * 0.9 + i) * 0.015 + gasp * 0.05, z, () => { cut(g, Q.big[k], [HOT, SUN, TEAL][k], (g) => { quad(g, [-60, -120, 70, -120, 70, -24, -60, -22], [SUN, BONE, BONE][k]); quad(g, [-60, -120, 70, -120, 70, [-76, -84, -70][k], -60, [-74, -82, -68][k]], [NIGHT, NIGHT, HOT][k]); blot2(g, [16, -130, 100, -130, 100, 190, 0, 190, 24, 60, 10, -10, 24, -50], NIGHT); line(g, [[-30, -20, 2], [0, -14, 5], [30, -20, 2]], NIGHT); line(g, [[-52, 0, 1], [-64, 24, 4], [-70, 70, 1]], BONE); });
      for (const s of [-1, 1]) { const ex = -4 + s * 14; peep(g, s, { x: ex, y: -56 - gasp * 3, r: 10.6 + gasp * 2, look: [-0.8, 0.7], pupil: 0.42 - gasp * 0.12, lid: shut ? 1 : gasp ? 0 : Math.max(0.3, blink(t, 3.3 + i * 0.7, i)), ang: -0.4 }, { rim: 2.4, lid: [SUN, BONE, BONE][k] }); } if (gasp && !shut) dot(g, -6, -32, 5, 5.6, NIGHT); else line(g, [[-15, -29, 1.4], [-5, -35, 4], [7, -30, 1.4]], NIGHT);
      if (i === 1) { const d = (t * 0.6) % 1; F.drop(g, -22, -46 + d * 26, 4.4 * Math.max(0, Math.sin(d * Math.PI)), Math.PI / 2, BONE, NIGHT); }
      const th = 1 + Math.max(0, Math.sin(t * 5 + i * 2)) * 0.07; tube(g, [[-44, 110, 32], [-38, 74, 28], [-16, 50, 25]], [HOT, SUN, TEAL][k], { w: [2.4, 6], ink: NIGHT, inside: (g, s, N) => combed(g, s, N, 0.14, NIGHT, 5) }); at(g, -14, 52, 0.26, 0.6 * th, () => F.hand(g, F.hand.limp, SORE, {})); icebag(g, Q, 2, 8 - gasp * 5, 0.96, -0.1 + gasp * 0.1); });
  }
  function icebag(g, Q, x, y, z, turn) { at(g, x, y, turn, z, () => { cut(g, Q.bag, FROST, (g) => { blot2(g, [10, -30, 40, -30, 40, 30, -8, 30, 14, 10, 12, -8], NIGHT); for (const [a, b, r] of [[-14, -4, 0.2], [-2, 2, -0.3], [-10, 7, 0.5]]) at(g, a, b, r, 1, () => { quad(g, [-6, -5, 5, -6, 6, 4, -5, 6], NIGHT); quad(g, [-4, -3.4, 3.4, -4, 4, 2.4, -3.4, 4], BONE); }); }); dot(g, 0, -25, 11, 5.4, NIGHT); dot(g, -0.6, -25.6, 8, 3, HOT); }); }
  /* Brick's little sister. Same barber. o: look, lid, wide, grin, sip, brow, nod */
  function sister(g, t, Q, o, milk) {
    const br = Math.sin(t * 1.7) * 1.2; at(g, -2, 146 + br * 0.4, 0, 1, () => { cut(g, Q.dress, TEAL, (g) => { blot2(g, [28, 40, 100, 40, 100, 140, 10, 140, 40, 100, 34, 76], NIGHT); }); blot2(g, [-34, 58, -16, 80, 0, 66, 16, 80, 34, 58, 0, 50], NIGHT); blot2(g, [-28, 58, -15, 74, 0, 62, 15, 74, 28, 58, 0, 52], BONE); });
    at(g, -2, 146 + br + o.nod, Math.sin(t * 0.8) * 0.014, 1.04, () => {
      for (const s of [-1, 1]) at(g, s * 62, -20, s * (0.34 + Math.sin(t * 1.7 + s) * 0.05), 1, () => { g.scale(s, 1); cut(g, Q.tail, HOT, (g) => { blot2(g, s > 0 ? [18, -30, 50, -30, 50, 40, 6, 40, 24, 10] : [-10, 10, 40, 16, 44, 40, -10, 40], NIGHT); for (const d of [2, 13]) line(g, [[8 + d, -14, 0.8], [10 + d, 2, 2.6], [8 + d, 18, 0.8]], NIGHT); }); dot(g, -2, -2, 8, 11, NIGHT); dot(g, -2.6, -2.6, 5, 8, BONE); }); for (const s of [-1, 1]) { dot(g, s * 57, 4, 11, 14, NIGHT); dot(g, s * 56, 3, 7.4, 10.4, s < 0 ? SUN : NIGHT); }
      cut(g, Q.head, SUN, (g) => Q.headSh.fill(g, NIGHT)); for (const [x, y] of [[-40, 16], [-33, 21], [-42, 25], [-27, 14]]) dot(g, x, y, 1.9, 1.9, NIGHT); cut(g, Q.fringe, HOT, (g) => { blot2(g, [28, -90, 80, -90, 80, 0, 24, 0, 40, -30, 24, -56], NIGHT); for (const d of [-40, -22, -5, 12]) line(g, [[d, -60, 0.8], [d - 2, -48, 3], [d + 1, -36, 0.8]], NIGHT); line(g, [[-50, -44, 1], [-43, -56, 4], [-28, -61, 1]], BONE); });
      for (const s of [-1, 1]) { peep(g, s, { x: -4 + s * 21, y: -2, r: 13.4 + o.wide * 2.6, look: o.look, pupil: 0.46 - o.wide * 0.06, lid: Math.max(o.lid, blink(t, 4.3, 0.8)), low: o.grin * 0.24 }, { lid: SUN, rim: 3 }); const y = -20 - o.brow * 7; quad(g, [-4 + s * 21 - 15, y - 4, -4 + s * 21 + 15, y - 5, -4 + s * 21 + 14, y + 4, -4 + s * 21 - 14, y + 4.6], NIGHT); }
      line(g, [[-8, 12, 1], [-2, 18, 3.6], [5, 12, 1]], NIGHT);
      // it runs in the family
      if (o.grin > 0.5) { blot2(g, [-26, 24, -10, 28, -4, 29, 4, 28, 20, 24, 16, 42, -4, 48, -22, 42], NIGHT); for (const [x, w] of [[-17, 9], [4, 9]]) quad(g, [x, 28, x + w, 28.6, x + w - 0.6, 37, x + 0.6, 37], BONE); dot(g, -3, 43, 7, 3, HOT); } else { dot(g, -3, 34, 5.4, 4, NIGHT); }
      if (o.grin < 0.5) { blot2(g, [-19, 30, -16, 22, -8, 22, -3, 25, 2, 22, 10, 22, 14, 30, 4, 28.6, -3, 31, -10, 28.6, -19, 30], NIGHT); blot2(g, [-16, 28, -13, 24, -8, 24, -3, 27, 2, 24, 8, 24, 11, 28, 3, 26.6, -3, 29, -9, 26.6, -16, 28], BONE); }
    });
    if (milk) { const gulp = Math.max(0, Math.sin(t * 4.6)); at(g, 62, 188 + br, 0.12, 1, () => { line(g, [[-4, -34, 6.6], [-20, -52, 6.6], [-64, -14 , 6]], NIGHT); line(g, [[-4, -34, 3], [-20, -52, 3], [-62, -15, 2.6]], BONE); g.scale(1 - gulp * 0.07, 1); cut(g, Q.roof, HOT, null); cut(g, Q.carton, BONE, (g) => { blot2(g, [6, -30, 30, -30, 30, 40, 2, 40, 9, 10], NIGHT); quad(g, [-20, -14, 8, -14, 8, 2, -20, 2], HOT); pen(g, 'MILK', -5, -6, 10, 0, BONE, 'Display'); }); });
      tube(g, [[50, 212, 21], [94, 238, 21], [82, 216 + br, 16]], SUN, { w: [2.4, 6], ink: NIGHT, inside: (g, s, N) => combed(g, s, N, 0.2, NIGHT, 5) }); at(g, 82, 214 + br, -0.7, 0.42, () => F.hand(g, F.hand.fist, LITTLE, {})); }
    at(g, 46, 210, 0, 1, () => { g.scale(-1, 1); cut(g, Q.puff, BONE, (g) => blot2(g, [-30, -30, -8, -30, -14, 0, -4, 40, -40, 40], NIGHT)); });
  }
  // ============================================================ 1 THE JANITOR'S CLOSET. She has been standing here since 1994, and she looks forward to Mondays
  const BLUSH = '#ff9c7d';
  scene('closet', {
    seed: 460000, picks: ['tape', 'scrub'], dur: [1.5, 1.7], eye: (q) => (q.pick === 0 ? lerp(150, 176, smooth(0.6, 0.8, q.u)) : q.pick === 1 ? lerp(150, 164, smooth(0.3, 0.4, q.u)) : 150),
    make(Q) {
      Q.back = bake((g) => {
        I.seed(460100); g.fillStyle = NIGHT; g.fillRect(S.l - 20, S.t - 20, 700, 500);
        // as much light as comes in through the door, and you are standing in it
        blot('-120,-50! 60,26! 182,44! 176,110 188,180 176,250 184,292! -176,296! -190,200 -178,100 -170,0!', { rough: 1.6 }).fill(g, BLUSH); feather('-110,-44 60,28 180,46', { n: 30, len: [8, 30], w: 11, dir: Math.PI / 2 + 0.2, flat: 1 }).fill(g, NIGHT); feather('-190,-40 -178,60 -190,160 -178,284', { n: 34, len: [6, 26], w: 10, dir: 0.06, flat: 1 }).fill(g, NIGHT); feather('182,46 177,110 188,180 177,280', { n: 28, len: [8, 34], w: 10, dir: Math.PI, flat: 1 }).fill(g, NIGHT);
        blot('-190,292! 204,288! 250,352! -250,352!', { rough: 1 }).fill(g, TEAL); brush('-220,293,3 0,290,5 230,288,3', { rough: 0.9 }).fill(g, NIGHT); for (const [a, b] of [[-120, -190], [-40, -66], [44, 62], [120, 182]]) brush(`${a},294,2 ${b},352,4`, { rough: 0.6 }).fill(g, NIGHT);
        // the shelf nobody is meant to reach
        blot('-44,113! 226,110! 226,121! -44,124!', { rough: 0.8 }).fill(g, NIGHT); brush('-38,114.4,1 90,112.8,2.6 210,112,1').fill(g, BONE); for (const x of [-22, 158]) blot(`${x},122! ${x + 9},122! ${x + 7},128 ${x + 6},150! ${x},142!`).fill(g, NIGHT);
        blot('-40,126! 200,123! 196,136 120,130 40,137 -30,131!', { rough: 1 }).fill(g, NIGHT);
        // the picture of the floor. He has had it framed
        const fr = form('-19,151! 71,149! 73,216! -17,218!', { w: [3, 6.4], rough: 0.6 }); at(g, 0, 0, 0, 1, () => { line(g, [[4, 151, 1.6], [26, 136, 2.6], [50, 150, 1.6]], NIGHT); fr.draw(g, SUN, NIGHT); quad(g, [-10, 159, 63, 157.6, 65, 208, -8, 209.6], NIGHT); quad(g, [-8, 161, 61, 159.6, 62.6, 206, -6.4, 207.6], BONE); g.save(); g.beginPath(); for (const [x, y] of [[-8, 161], [61, 159.6], [62.6, 206], [-6.4, 207.6]]) g.lineTo(x, y); g.closePath(); g.clip(); quad(g, [-20, 150, 80, 150, 80, 173, -20, 174], TEAL);
          const X = (i, r) => 27 + (i - 4) * (7 + r * 5), Y = (r) => 174 + r * r * 2.2 + r * 2.4; for (let r = 0; r < 4; r++) for (let i = -2; i < 10; i++) if ((r + i) % 2 === 0) quad(g, [X(i, r), Y(r), X(i + 1, r), Y(r), X(i + 1, r + 1), Y(r + 1), X(i, r + 1), Y(r + 1)], NIGHT); bang(g, 38, 184, 13, 5, SUN, NIGHT, 4); g.restore(); });
        // and where other people have a cat, he has a small altar
        blot('-26,247! 82,245! 82,253! -26,255!', { rough: 0.6 }).fill(g, NIGHT); brush('-20,247.6,.8 30,246.6,2.4 76,247,.8').fill(g, BONE);
        cut(g, form('-15,247! -14,226! 0,225! 1,246!', { w: [1.8, 4.4] }), BONE, (g) => { blot('-5,220! 10,220! 10,250! -4,250!').fill(g, NIGHT); }); brush('-14,227,2 -15,234,4.4 -14.4,240,2').fill(g, BONE);
        cut(g, form('54,246! 51,232 56,226! 68,226! 72,232 70,245!', { w: [1.8, 4.4] }), TEAL, (g) => blot('64,220! 80,220! 80,250! 62,250!').fill(g, NIGHT)); line(g, [[61, 227, 2.4], [58, 214, 2.6], [61, 203, 2]], NIGHT); blot('58,214 50,208 48,212 56,218').fill(g, NIGHT);
        form('61,190 53,191 50,199 56,206 66,206 72,199 69,191', { w: [1.8, 4] }).draw(g, HOT, NIGHT); line(g, [[56, 196, 1], [62, 200, 3], [67, 196, 1]], NIGHT);
        // two relatives, asleep, facing the wall
        for (const [x, y, z, c] of [[-172, 70, 0.9, HOT], [-150, 30, 0.76, TEAL]]) { brush(`${x},${y},7 ${x + 6},330,8`).fill(g, NIGHT); brush(`${x - 1},${y},3.6 ${x + 5},330,4.4`).fill(g, c); at(g, x, y, 0, z, () => { cut(g, form('-26,0 -12,-14 10,-14 26,0 34,50 38,104! 26,96! 22,112! 10,98! 2,114! -8,98! -20,110! -26,94! -38,100! -34,50', { w: [2.4, 6] }), BONE, (g) => { blot('-14,-20! 50,-20! 50,120! -10,120! 0,60').fill(g, NIGHT); for (const d of [-26, -18, -9]) brush(`${d * 0.6},-6,1 ${d},50,3 ${d * 1.1},104,1.4`).fill(g, NIGHT); }); }); }
      }, all());
      // what stands in front of the tape, and has a warning on it
      const J = form('-21,0! -25,-10 -25,-30 -18,-44 -9,-49! -9,-58! 9,-58! 10,-50! 21,-41 25,-28 25,-9 21,0!', { w: [2.4, 6.4], rough: 0.6 });
      Q.jug = bake((g) => { I.seed(460300); form('-11,-57! -11,-68! 11,-68! 11,-57!', { w: [2, 4.6] }).draw(g, HOT, NIGHT); cut(g, J, BONE, (g) => { blot('10,-64! 40,-64! 40,10! 6,10! 16,-14 10,-36').fill(g, NIGHT); quad(g, [-30, -30, 16, -31, 17, -9, -30, -8], TEAL); pen(g, 'BLEACH', -5, -19.4, 11, -0.02, BONE, 'Display'); brush('-17,-34,1 -13,-42,3.4 -6,-46,1').fill(g, BONE); }); }, [-32, -74, 32, 8], { edge: 0.4 });
      Q.chair = bake((g) => {
        I.seed(460400); for (const [a, b, c, d, w] of [[118, 256, 112, 306, 7], [168, 252, 177, 304, 7]]) { brush(`${a},${b},${w + 6} ${c},${d},${w + 5}`, { rough: 0.5 }).fill(g, NIGHT); brush(`${a - 1},${b},${w} ${c - 1},${d - 1},${w - 1}`, { rough: 0.4 }).fill(g, SUN); }
        // the fourth leg went missing. Now it reads
        form('96,310! 134,307! 136,317! 97,320!', { w: [2, 4.6] }).draw(g, HOT, NIGHT); quad(g, [101, 317, 134, 315, 134, 312, 100, 314], BONE);
        for (const x of [106, 172]) { brush(`${x},158,13 ${x + 1},250,13`, { rough: 0.5 }).fill(g, NIGHT); brush(`${x - 1},159,7 ${x},250,7`, { rough: 0.4 }).fill(g, SUN); }
        cut(g, form('98,146! 180,144! 181,172! 99,174!', { w: [2.4, 6] }), SUN, (g) => { blot('150,130! 200,130! 200,190! 140,190! 156,160').fill(g, NIGHT); }); at(g, 122, 160, -0.06, 1, () => { love(g, 0, 0, 0.6, HOT); });
        cut(g, form('90,238! 188,234! 194,254! 88,259!', { w: [2.4, 7] }), SUN, (g) => { blot('150,230! 200,230! 200,262! 120,262! 150,252').fill(g, NIGHT); }); brush('97,241,1 124,240,3 146,239,1').fill(g, BONE);
        for (const [a, b, c, d] of [[96, 258, 88, 326], [184, 254, 194, 324]]) { brush(`${a},${b},14 ${c},${d},12`, { rough: 0.5 }).fill(g, NIGHT); brush(`${a - 1},${b + 1},8 ${c - 1},${d - 2},6`, { rough: 0.4 }).fill(g, SUN); }
      }, [70, 130, 216, 344], { edge: 0.6 });
      // the bucket. 0,0 is the floor under it
      Q.pail = form('-32,-52! 34,-54! 26,-6 22,-3! -20,-2! -25,-5', { w: [2.6, 7], rough: 0.7 }); Q.pailSh = merge(blot('8,-70! 60,-70! 60,10! 2,10! 12,-20 6,-40'), feather('9,-52 10,-30 5,-6', { n: 7, len: [5, 13], w: 6, dir: Math.PI, flat: 1 }));
      // ---- her. 0,0 is the clamp on top, her hair hangs down to about 150
      Q.hair = bake((g) => {
        I.seed(460500); const f = form('-34,2 -14,-12 14,-13 36,0 54,30 64,74 70,130! 58,120! 54,148! 40,132! 30,158! 18,138! 4,160! -8,138! -22,156! -32,134! -46,148! -54,122! -68,130! -62,74 -52,28', { w: [3, 8], rough: 1 }); f.draw(g, BONE, NIGHT);
        f.within(g, (g) => { blot('20,-30! 90,-30! 90,180! 24,180! 34,130 26,80 34,36', { rough: 1.2 }).fill(g, NIGHT); feather('24,0 32,40 26,80 34,130', { n: 16, len: [6, 18], w: 7, dir: Math.PI, flat: 1 }).fill(g, NIGHT); [[-26, -44, -56], [-16, -30, -38], [-6, -14, -20], [6, 6, 2]].forEach(([a, b, c]) => brush(`${a * 0.7},4,1.4 ${b},66,4 ${c},140,1.6`).fill(g, NIGHT)); });
      }, [-80, -26, 82, 172], { edge: 0.7 });
      Q.lips = merge(blot('-15,0 -7,-6 0,-2 7,-6 15,0 0,3'), blot('-13,2 0,5 13,2 6,10 -6,10')); Q.lipsOut = merge(blot('-19,0 -8,-10 0,-6 8,-10 19,0 0,6'), blot('-17,0 0,2 17,0 9,14 -9,14'));
      // ---- you, afterwards
      Q.shirt = form('-58,210! -84,226 -106,262 -120,352! 120,352! 106,262 84,226 58,210! 0,222', { w: [3, 9], rough: 0.8 }); Q.shirtSh = merge(blot('58,196! 140,196! 140,360! 40,360! 66,300 50,250'), feather('54,226 50,252 66,300 44,346', { n: 14, len: [7, 22], w: 9, dir: Math.PI, flat: 1 }));
      Q.hat = form('-58,200! -50,106 -46,96! 44,94! 50,104 60,198!', { w: [3.4, 10], rough: 0.8 }); Q.hatSh = merge(blot('26,80! 90,80! 90,220! 26,220! 34,160 22,120'), feather('28,98 24,130 34,164 28,196', { n: 12, len: [7, 22], w: 9, dir: Math.PI, flat: 1 }));
      Q.wash = blot('-250,-60! 250,-60! 250,306 214,330 176,300 140,350 104,308 60,326 22,296 -14,346 -52,306 -88,318 -120,290 -160,338 -200,300 -250,322!', { rough: 1.4 });
      // ---- him
      Q.face = form('-44,-70 -22,-92 28,-94 54,-66 58,-12 52,30 59,60 54,92 32,106 14,96! 2,104 -20,100 -33,84 -38,56 -44,20 -50,-20', { w: [3.4, 10], rough: 0.9 }); Q.faceSh = merge(blot('28,-110! 100,-110! 100,126! 6,126! 24,92 32,66 34,30 24,0 34,-40', { rough: 1.2 }), feather('30,-86 34,-40 24,0 34,30 30,66 20,98', { n: 20, len: [7, 24], w: 9, dir: Math.PI, flat: 1 }));
      Q.nose = form('-13,-26! -19,6 -27,38 -36,58 -35,71 -26,74 -17,64 -11,38 -5,6 -1,-22!', { w: [2.2, 5.4], rough: 0.5 }); Q.coat = form('-30,70! -90,96 -128,150 -142,260! 170,260! 160,140 124,96 52,64!', { w: [3, 9] });
      Q.clamp = form('-37,-7! 37,-8! 40,4! 31,10! -30,10! -40,3!', { w: [2.4, 5.6], rough: 0.5 });
      Q.sheet = form('-92,-58! 90,-62! 94,62! -90,66!', { w: [2.6, 7], rough: 0.6 });
    },
    draw(g, t, q, Q) {
      const u = q.u, up = q.pick === 0, rub = q.pick === 1;
      if (up && u > 0.86) return bleached(g, t, u - 0.86, q, Q); if (rub && u > 0.36) return weeping(g, t, u - 0.36, q, Q);
      const c = q.clock % 7, tilt = up ? inCubic(part(u, 0.34, 0.62)) : 0, wob = up && u > 0.2 ? Math.sin(u * 46) * 0.05 * part(u, 0.2, 0.4) : 0; g.save(); quake(g, t, up ? part(u, 0.4, 0.8) * 0.5 : 0); Q.back.draw(g);
      // the flame, and what it does to the wall
      { const f = Math.sin(t * 9) * 1.2 + noise1(t * 6, 5) * 2; blot2(g, [-7, 227, -13, 216, -9 + f * 0.4, 208, -6 + f, 197, -2 + f * 0.4, 209, 1, 217, -7, 227], NIGHT); blot2(g, [-7, 224, -10, 216, -7 + f * 0.4, 210, -6 + f, 204, -4, 211, -2, 217, -7, 224], SUN); }
      // the tape, and three good reasons to leave it there
      const got = up ? smooth(0.26, 0.36, u) : 0, tx = 85, ty = 87; if (!got) { roll(g, tx, ty, 23, 0); const s = q.clock % 3.4; if (s < 0.5) bang(g, tx + 6, ty - 15, 13 * Math.sin(s / 0.5 * Math.PI), 2, BONE, NIGHT, 4); }
      [[42, 0], [128, 1], [-14, 2]].forEach(([x, i]) => at(g, x - tilt * (30 + i * 16), 112 + tilt * tilt * (70 + i * 20), -tilt * (1.5 + i * 0.3) + wob * (i - 1) * 2, 1, () => Q.jug.draw(g)));
      /* the bucket would like to be under the chair. It only moves when nobody is looking */
      const creep = q.pick < 0 ? smooth(1.8, 2.5, c) - smooth(5.1, 5.35, c) : up ? 1 : 0, look = q.pick < 0 && c > 4.6 && c < 6.3, bx = 18 + creep * 32, sq = creep > 0 && creep < 1 ? Math.sin(t * 40) * 0.02 : 0;
      at(g, wob * 60, 0, 0, 1, () => at(g, 140, 320, wob, 1, () => { g.translate(-140, -320); Q.chair.draw(g); }));
      at(g, bx, 324, sq, 1, () => pail(g, t, Q, { look: look ? [-0.2, -1] : creep > 0.5 ? [0.9, -0.5] : [0.5, -0.3], lid: creep > 0 && !look ? 0.36 : 0.2, wide: look, blinkt: t }));
      // Marguerite
      const blow = q.pick < 0 ? smooth(4.3, 4.5, c) * (1 - smooth(6.2, 6.6, c)) : u > 0.1 ? 1 : 0; at(g, -96, 92, Math.sin(t * 0.9) * 0.02, 1.06, () => mop(g, t, Q, { blow, look: up ? [0.7, -0.7] : look ? [0.95, 0.75] : q.see(-96, 150, [0.35, -0.1]), oh: up || (c > 4.3 && c < 4.6 && q.pick < 0) ? 1 : 0, sway: 1, wide: up ? 1 : 0 }));
      if (up) { // that is you, on a chair with three legs and a book
        const k = outCubic(part(u, 0, 0.26)), d = part(u, 0.5, 0.86), hx = lerp(150, tx + 2, k) + Math.sin(u * 40) * part(u, 0.3, 0.5) * 6 + d * 26, hy = lerp(400, 150, k) + inCubic(d) * 120, curl = mix(F.hand.open, F.hand.fist, smooth(0.2, 0.3, u));
        tube(g, [[hx + 50, hy + 210, 60], [hx + 26, hy + 100, 50], [hx + 6, hy + 14, 38]], TEAL, { w: [2.6, 8], ink: NIGHT, inside: (g, s, N) => { stripes(g, s, N, { gap: 17, color: BONE, bow: 5, start: 6 }); combed(g, s, N, 0.12, NIGHT, 6); } }); at(g, hx, hy + 6, 0.06, 0.72, () => F.hand(g, curl, MINE, { back: false, prop: () => { if (got) roll(g, 0, -66, 32, 0); } }));
        if (tilt > 0) { const k2 = tilt; for (const [x, y, r] of [[-30, 150, 16], [30, 180, 24], [90, 150, 18], [60, 230, 30], [-60, 210, 22], [130, 220, 20]]) { dot(g, x + 1.6, y + 2 + k2 * 70, r * k2 + 5, r * k2 * 1.3 + 5, NIGHT); dot(g, x, y + k2 * 70, r * k2, r * k2 * 1.3, BONE); } }
        const w = inCubic(part(u, 0.62, 0.86)); if (w > 0) { g.save(); g.translate(0, lerp(-380, 30, w)); g.save(); g.translate(0, 9); Q.wash.fill(g, NIGHT); g.restore(); Q.wash.fill(g, BONE); g.restore(); }
      }
      if (rub) { const k = part(u, 0, 0.36), y = lerp(420, -60, k * k); suds(g, t, y); }
      g.restore();
    },
  });
  /* a roll of tape, from the front, with a loose end */
  function roll(g, x, y, r, turn) { at(g, x, y, turn, r / 23, () => { quad(g, [14, 10, 34, 13, 31, 18, 36, 23, 33, 28, 6, 26], NIGHT); quad(g, [12, 14, 31, 16, 28, 19, 32, 23.4, 8, 22], SUN); dot(g, 1.4, 1.6, 27, 27, NIGHT); dot(g, 0, 0, 23, 23, SUN); g.save(); g.beginPath(); g.arc(0, 0, 23, 0, TAU); g.clip(); blot2(g, [10, -30, 40, -30, 40, 40, -14, 40, 12, 20, 17, -4], NIGHT); g.restore(); dot(g, 0, 0, 12.6, 12.6, NIGHT); dot(g, 1.6, 1.8, 8.4, 8.4, BLUSH); line(g, [[-18, -2, 1], [-15, -11, 3.4], [-6, -17.4, 1]], BONE); }); }
  /* somebody lives in it. o: look, lid, wide */
  function pail(g, t, Q, o) {
    for (const x of [-16, 16]) { dot(g, x + 0.6, 1, 6.6, 6.6, NIGHT); dot(g, x, 1, 2.4, 2.4, BONE); } cut(g, Q.pail, TEAL, (g) => { Q.pailSh.fill(g, NIGHT); line(g, [[-24, -40, 1], [-21, -24, 3.6], [-18, -10, 1]], BONE); });
    dot(g, 1, -53, 36, 11, NIGHT); dot(g, 1, -53, 30, 6.6, BONE); dot(g, 3, -51, 27, 5, TEAL); const r = 9.6 + (o.wide ? 1.4 : 0), l = Math.max(o.lid, blink(o.blinkt, 3.1, 1.2)); for (const s of [-1, 1]) peep(g, s, { x: 1 + s * 11.6, y: -58 - (o.wide ? 3 : 0), r, look: o.look, pupil: o.wide ? 0.34 : 0.5, lid: o.wide ? 0 : l, ang: o.wide ? -0.1 : 0.16 }, { lid: TEAL, rim: 2.8 });
    // its lower lip is the rim
    g.save(); g.beginPath(); g.rect(-40, -53, 82, 60); g.clip(); dot(g, 1, -53, 36, 11, NIGHT); dot(g, 1, -54, 33, 8.4, TEAL); dot(g, 1, -55.4, 31, 6.6, BONE); g.restore(); line(g, [[-31, -44, 2.6], [-34, -28, 2.6], [-14, -17, 3.2], [14, -17, 3], [30, -27, 2.4]], NIGHT);
  }
  /* the mop. 0,0 is where the stick goes in. o: blow 0..1 her fringe is up, look, oh, wide, sway, tear, soft: in love */
  function mop(g, t, Q, o) {
    brush2(g, 0, 40, 8, 260, 13, NIGHT); brush2(g, -1, 40, 7, 260, 7, HOT);
    const w = Math.sin(t * 1.3) * 0.03 * o.sway; at(g, 0, 0, w, 1, () => { Q.hair.draw(g);
      // the face is somewhere in there
      at(g, -2, 58, 0, 1, () => { dot(g, 0, 4, 43, 34, NIGHT); dot(g, 0, 4, 39.4, 30.4, BLUSH); g.save(); g.beginPath(); g.ellipse(0, 4, 39.4, 30.4, 0, 0, TAU); g.clip(); blot2(g, [22, -40, 60, -40, 60, 50, 4, 50, 26, 26, 30, 0], NIGHT); g.restore();
        for (const s of [-1, 1]) { peep(g, s, { x: s * 16.6, y: -2, r: 13 + (o.wide ? 2 : 0), look: o.look, pupil: o.wide ? 0.34 : 0.5, lid: Math.max(o.wide ? 0 : 0.3, o.soft ? 0.5 : 0, blink(t, 3.7, 0.7)), low: o.soft ? 0.3 : 0 }, { lid: TEAL, rim: 2.8 }); for (const d of [0, 1, 2]) line(g, [[s * (24 + d * 2.6), -11 + d * 5, 3.6], [s * (33 + d * 2.4), -18 + d * 7, 0.8]], NIGHT); }
        at(g, 0, 23, 0, o.oh ? 0.66 : 1, () => { if (o.oh) { dot(g, 0, 2, 11, 11, NIGHT); dot(g, 0, 2, 8, 8, HOT); dot(g, 0, 2, 3.4, 3.6, NIGHT); } else { Q.lipsOut.fill(g, NIGHT); Q.lips.fill(g, HOT); } }); dot(g, -28, 14, 5.6, 3.8, HOT); });
      // the fringe, one lock at a time
      const L = [[-46, 90, 13], [-31, 62, 13], [-16, 54, 13], [0, 56, 13], [15, 60, 12], [31, 86, 12]], b = o.blow; L.forEach(([x, l, wd], i) => { const f = b * (i > 0 && i < 5 ? 1 : 0.35), wave = Math.sin(t * (b > 0.02 && b < 0.98 ? 22 : 1.7) + i * 0.9) * (2 + (b > 0.02 && b < 0.98 ? 3 : 0)), mx = x * 0.9 + (x < 0 ? -1 : 1) * f * 18, my = lerp(l * 0.56, 2, f), ex = x * 1.16 + wave + (x < 0 ? -1 : 1) * f * 34, ey = lerp(l, 4 - Math.abs(3 - i) * 2, f); tube(g, [[x * 0.42, 2, wd], [mx, my, wd + 1], [ex, ey, wd * 0.8]], BONE, { w: [1.8, 4.4], ink: NIGHT }); for (const k of [0.4, 0.62, 0.84]) line(g, [[lerp(x * 0.42, ex, k) - 4, lerp(2, ey, k) + (k < 0.7 ? (my - ey * 0.5) * 0.6 : 0) - 2, 0.6], [lerp(x * 0.42, ex, k) + 3, lerp(2, ey, k) + (k < 0.7 ? (my - ey * 0.5) * 0.6 : 0) + 2, 2.2]], NIGHT); });
      // it is not the weekend yet
      for (const [x, y, a, c] of [[-27, 0, -0.5, SUN], [27, 0, 0.5, SUN], [0, -11, 0, HOT]]) at(g, x, y, a, 1, () => { quad(g, [-17, -10, 17, -10, 17, 10, -17, 10], NIGHT); dot(g, -17, 0, 5, 10, NIGHT); dot(g, 17, 0, 5, 10, NIGHT); quad(g, [-15, -7, 15, -7, 15, 7, -15, 7], c); dot(g, 15, 0, 3.6, 7, c); quad(g, [-15, 2, 15, 2, 15, 7, -15, 7], NIGHT); for (const d of [-9, -1, 7]) dot(g, d, -2.4, 2, 2, NIGHT); });
      if (o.tear) F.drop(g, -22, 74 + o.tear * 40, 5 * Math.sin(o.tear * Math.PI), Math.PI / 2, BONE, NIGHT);
    });
  }
  const brush2 = (g, x0, y0, x1, y1, w, c) => line(g, [[x0, y0, w], [(x0 + x1) / 2 + 1, (y0 + y1) / 2, w * 1.04], [x1, y1, w]], c);
  /* a wall of soap going up, with the sponge in front of it. solid 1: it covers what is under it */
  function suds(g, t, y) {
    for (const [d, c] of [[4, NIGHT], [0, BONE]]) for (let i = -6; i < 7; i++) dot(g, i * 40 + 6 * Math.sin(i * 7), y + Math.sin(i * 5) * 9, 27 + (i % 3) * 5 + d, 24 + (i % 2) * 6 + d, c); g.fillStyle = BONE; g.fillRect(S.l - 9, y + 24, 500, 900);
    for (const [x, d, r] of [[-120, 50, 16], [96, 74, 21], [-30, 110, 12], [160, 130, 14], [-180, 150, 20], [20, 170, 17]]) { dot(g, x, y + d, r, r, NIGHT); dot(g, x - 0.6, y + d - 0.6, r - 2.6, r - 2.6, BONE); line(g, [[x - r * 0.6, y + d - r * 0.1, 1], [x - r * 0.4, y + d - r * 0.5, 3]], NIGHT); }
    sponge(g, Math.sin(y * 0.026) * 90, y + 6);
  }
  function sponge(g, X, y) { at(g, X, y, -0.12, 1, () => { tube(g, [[130, 620, 80], [40, 180, 56], [12, 66, 44]], TEAL, { w: [3, 8], ink: NIGHT, inside: (g, s, N) => { stripes(g, s, N, { gap: 18, color: BONE, bow: 5, start: 6 }); combed(g, s, N, 0.12, NIGHT, 6); } }); quad(g, [-60, -34, 62, -38, 66, 16, -56, 22], NIGHT); quad(g, [-55, -29, 57, -33, 60, 4, -52, 10], SUN); for (const [a, b] of [[-38, -18], [-8, -22], [26, -16], [44, -26], [-24, -2], [10, -4]]) dot(g, a, b, 4.6, 3.4, NIGHT); at(g, 6, 62, 0, 0.9, () => F.hand(g, { curl: [0.5, 0.46, 0.46, 0.52], spread: 0.6, thumb: -0.6, tuck: 0.4, lean: 0 }, MINE, { back: true })); }); }
  /* you got the tape. The bucket got you */
  function bleached(g, t, u, q, Q) {
    const b = spring(u, 0.06, 0.3, 2.2), X = S.l - 9, Y = S.t - 9; g.fillStyle = BONE; g.fillRect(X, Y, 500, 460);
    // there were colors here
    for (const [x, y, w, h] of [[-60, 113, 280, 9], [96, 160, 10, 180], [176, 150, 10, 190]]) quad(g, [x, y, x + w, y - 3, x + w, y + h, x, y + h], NIGHT); quad(g, [94, 236, 190, 232, 196, 250, 92, 256], NIGHT); quad(g, [98, 240, 185, 237, 188, 246, 97, 250], BONE); quad(g, [X, 306, 270, 300, 270, 360, X, 360], NIGHT);
    for (const [x, y, r, l] of [[-196, -20, 30, 96], [-140, -20, 22, 40], [26, -20, 26, 58], [196, -20, 34, 120]]) { quad(g, [x - r, y, x + r, y, x + r * 0.4, y + l, x - r * 0.4, y + l], NIGHT); dot(g, x, y + l, r * 0.52, r * 0.6, NIGHT); }
    at(g, -132, 78, 0.06, 1, () => mop(g, t, Q, { blow: 1, look: [0.95, 0.5], oh: 1, sway: 0.7, wide: 1 }));
    const y = lerp(150, 0, b), wob = Math.sin(t * 1.3) * 0.02; g.save(); g.translate(24, y); g.scale(1, 1 + (1 - b) * 0.2);
    // the arm that was worth it
    const ay = Math.sin(t * 1.7) * 3; tube(g, [[66, 262, 54], [116, 214, 48], [104, 158 + ay, 34]], BONE, { w: [3, 8], ink: NIGHT, inside: (g, s, N) => { stripes(g, s, N, { gap: 17, color: TEAL, bow: 5, start: 40 }); combed(g, s, N, 0.12, NIGHT, 6); } });
    cut(g, Q.shirt, BONE, (g) => { for (const [d, c] of [[232, BONE], [264, BONE], [296, TEAL], [328, TEAL]]) line(g, [[-130, d + 4, 9], [0, d + 12, 11], [130, d + 2, 9]], c); Q.shirtSh.fill(g, NIGHT); line(g, [[-70, 268, 1.4], [-20, 278, 2.6], [30, 276, 1.4]], NIGHT); line(g, [[-84, 246, 1], [-50, 252, 2.2]], NIGHT); });
    at(g, 102, 152 + ay, 0.12, 0.76, () => F.hand(g, F.hand.fist, MINE, { prop: () => roll(g, 4, -78, 38, 0) }));
    // the hat
    at(g, 0, 196, wob, 1, () => { g.translate(0, -196); cut(g, Q.hat, TEAL, (g) => { Q.hatSh.fill(g, NIGHT); line(g, [[-40, 112, 2], [-46, 150, 7], [-49, 186, 2]], BONE); quad(g, [-70, 168, 70, 167, 70, 176, -70, 177], NIGHT); }); dot(g, 1, 200, 62, 13, NIGHT); dot(g, 1, 199, 54, 8, BONE); dot(g, 1, 202, 50, 7, NIGHT); line(g, [[-57, 194, 3], [-44, 224, 4.4], [0, 238, 5], [46, 224, 4], [59, 192, 3]], NIGHT);
      // its eyes are where yours were
      for (const s of [-1, 1]) peep(g, s, { x: -6 + s * 21, y: 142, r: 17, look: [Math.sin(t * 0.8) * 0.5 + s * 0.1, 0.2], pupil: 0.42, lid: Math.max(0.42, blink(t, 3.3, 0.6)), low: 0.35, ang: 0.1 }, { lid: TEAL, rim: 3.4 }); });
    for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i * 0.27) % 1, x = [-54, -20, 22, 57][i]; F.drop(g, x, 208 + inCubic(k) * 120, 6.4 * Math.sin(Math.min(1, k * 3) * 1.57), Math.PI / 2, BONE, NIGHT); }
    g.restore(); if (u < 0.1 && !q.calm) bang(g, 24, 170, 60 + u * 1600, 5, HOT, NIGHT, 12);
  }
  const DAMP = '#8fd0c7';                                              // the same skin he has in Detention: thirty-one years under a sink
  /* thirty-one years, and somebody finally helped */
  function weeping(g, t, u, q, Q) {
    const k = part(u, 0, 0.34), X = S.l - 9, in2 = outCubic(part(u, 0.12, 0.5)), sob = Math.max(0, Math.sin(t * 2.2)) * 2.4; g.fillStyle = BLUSH; g.fillRect(X, S.t - 9, 500, 460);
    for (let r = 0; r < 9; r++) line(g, [[-240, r * 38 - 10, 1.6], [0, r * 38 - 9, 2.8], [240, r * 38 - 10, 1.6]], NIGHT); for (let r = 0; r < 9; r++) for (let i = -5; i < 6; i++) if (hash(r * 11 + i * 3) > -0.1) line(g, [[i * 48 + (r % 2) * 24, r * 38 - 9, 1.6], [i * 48 + (r % 2) * 24, r * 38 + 28, 2]], NIGHT); blot2(g, [270, -50, 130, -50, 150, 60, 116, 160, 150, 260, 130, 360, 270, 360], NIGHT);
    // him
    at(g, lerp(330, 62, in2), 140 + sob, 0.03 + Math.sin(t * 2.2) * 0.012, 1.02, () => {
      cut(g, Q.coat, TEAL, (g) => { blot2(g, [60, 40, 190, 60, 190, 270, 30, 270, 66, 190, 40, 120], NIGHT); }); line(g, [[-20, 92, 2], [-34, 150, 4], [-30, 250, 2]], NIGHT); quad(g, [-112, 150, -58, 144, -54, 172, -110, 179], NIGHT); quad(g, [-108, 154, -62, 148, -58, 169, -106, 175], BONE); pen(g, 'GROUT', -83, 161.6, 13, -0.1, NIGHT, 'Display');
      // what he wears is the other half of his mop: a clamp with a screw on it, and wet cotton straight down
      const yarn = (x, y, x1, y1, i) => { const w = Math.sin(t * 1.3 + i) * 2.4, X = x1 + w, end = (e, c) => blot2(g, [X - 6.6 - e, y1 - 5, X - 7.6 - e, y1 + 9 + e, X - 3, y1 + 3 + e, X - 0.6, y1 + 15 + e * 1.4, X + 2.6, y1 + 3 + e, X + 8 + e, y1 + 8 + e, X + 6.6 + e, y1 - 5], c); end(2.8, NIGHT); tube(g, [[x, y, 11], [lerp(x, x1, 0.72), y + 7, 13], [x1, y + 32, 14], [x1 + w * 0.4 + 2, lerp(y, y1, 0.66), 13.6], [X, y1, 13.2]], BONE, { w: [2, 4.8], ink: NIGHT, blunt: 0.1 }); end(0, BONE); line(g, [[x1 - 1, lerp(y, y1, 0.4), 0.6], [x1 + w * 0.5, lerp(y, y1, 0.7), 2.4], [X, y1 + 5, 1.4]], NIGHT); };
      [[38, -100, 92, 26], [34, -98, 74, 88], [40, -98, 108, 62]].forEach((q, i) => yarn(...q, i));
      dot(g, 60, 2, 19, 25, NIGHT); dot(g, 58, 0, 15, 21, DAMP); line(g, [[52, -10, 1], [62, 0, 4], [54, 11, 1]], NIGHT); cut(g, Q.face, DAMP, (g) => { for (const [x, y, l] of [[-34, 34, 30], [-25, 48, 34], [2, 44, 36], [12, 30, 30]]) line(g, [[x, y, 0.8], [x + 3, y + l * 0.45, 3.4], [x - 1, y + l, 0.8]], TEAL); Q.faceSh.fill(g, NIGHT); }); for (const d of [0, 1, 2]) line(g, [[-22 + d * 4, -76 + d * 9, 1], [4, -80 + d * 10, 3], [24, -74 + d * 10, 1]], NIGHT);
      [[-22, -100, -50, -34], [-26, -98, -62, -12]].forEach((q, i) => yarn(...q, i + 3)); at(g, 6, -103, 0.03, 1, () => { for (const [e, c] of [[3, NIGHT], [0, BONE]]) quad(g, [-4 - e, -22, 4 + e, -22, 4 + e, 0, -4 - e, 0], c); dot(g, 0, -24, 14.6, 8.4, NIGHT); dot(g, 0, -24, 11.6, 5.6, BONE); line(g, [[-1, -31, 3.4], [1, -20, 3]], NIGHT); cut(g, Q.clamp, TEAL, (g) => blot2(g, [12, -20, 60, -20, 60, 20, -50, 20, -20, 4, 16, 3], NIGHT)); line(g, [[-32, -2, 0.8], [-18, -3.4, 3], [-4, -3, 0.8]], BONE); });
      for (const s of [-1, 1]) { const ex = -14 + s * 25 + (s > 0 ? 5 : 0); peep(g, s, { x: ex, y: -18, r: s < 0 ? 16 : 17, look: q.see(60 + ex, 120, [-0.5, 0.5]), pupil: 0.56, lid: Math.max(0.42, blink(t, 3.4, 0.5)), ang: -0.42, low: 0.2 }, { lid: TEAL, rim: 3.2 }); tube(g, [[ex - s * 14, -50 - sob, 11], [ex, -46 - sob * 0.4, 12], [ex + s * 18, -32, 8]], BONE, { w: [2, 4.6], ink: NIGHT }); }
      line(g, [[-25, 88, 1], [-13, 82 - sob * 0.4, 4.6], [1, 87, 1]], NIGHT); for (const [x, y] of [[-15, 74], [-19, 89], [-7, 88]]) line(g, [[x, y, 0.6], [x + 0.6, y + 3.4, 2], [x + 0.4, y + 7, 0.6]], NIGHT);
      cut(g, Q.nose, DAMP, (g) => blot2(g, [-3, -30, 20, -30, 20, 84, -27, 82, -19, 62, -8, 30], NIGHT)); { const d = (t * 0.5) % 1; F.drop(g, -30, 78 + inCubic(clamp((d - 0.7) / 0.3)) * 60, 5.6 * smooth(0, 0.6, d) * (1 - smooth(0.92, 1, d)), Math.PI / 2, BONE, NIGHT); }
      // the ear that holds his keys
      g.lineWidth = 7; g.strokeStyle = NIGHT; g.beginPath(); g.arc(62, 36, 11, 0, TAU); g.stroke(); g.lineWidth = 3; g.strokeStyle = SUN; g.stroke(); for (const a of [0.5, -0.45, 0.04]) at(g, 62, 46, a + Math.sin(t * 1.3 + a) * 0.04, 1, () => { for (const [e, c] of [[2.4, NIGHT], [0, a ? SUN : BONE]]) { dot(g, 0, 4, 5.4 + e, 5.4 + e, c); quad(g, [-2 - e, 6, 2 + e, 6, 2 + e, 28 + e, -2 - e, 28 + e], c); quad(g, [0, 20 - e, 7 + e, 20 - e, 7 + e, 24 + e, 0, 24 + e], c); } dot(g, 0, 3, 2, 2, NIGHT); });
      // there is always one more
      for (const [s, o] of [[-1, 0], [1, 0.5]]) { const k2 = (t * 0.42 + o) % 1, ex = -14 + s * 25 + (s > 0 ? 5 : 0); F.drop(g, ex - 5 - smooth(0.4, 1, k2) * 8, 2 + inCubic(k2) * 92, 8.6 * smooth(0, 0.25, k2) * (1 - smooth(0.9, 1, k2)), Math.PI / 2, BONE, NIGHT); }
    });
    // one hand, one very small mop, one cheek
    const dab = u > 0.6 ? Math.sin(t * 5) * 7 : 0, mi = outCubic(part(u, 0.44, 0.7)); { const mx = lerp(-70, 16, mi) + dab, my = lerp(420, 176, mi) - Math.abs(dab) * 0.5; tube(g, [[150, 372, 62], [66, 330, 56], [mx - 14, my + 106, 40]], TEAL, { w: [3, 8], ink: NIGHT, inside: (g, s, N) => combed(g, s, N, 0.12, NIGHT, 5) }); at(g, mx, my, 0.24 + dab * 0.012, 1, () => { brush2(g, -4, -10, -32, 128, 11, NIGHT); brush2(g, -5, -10, -33, 128, 5.6, HOT); at(g, -21, 100, 0.2, 0.62, () => F.hand(g, F.hand.fist, { fill: DAMP, ink: NIGHT, nail: DAMP, hi: BONE }, {})); at(g, 0, -10, Math.PI - 0.34, 0.32, () => Q.hair.draw(g)); }); }
    // your page. It has never looked like this
    const pg = spring(u, 0.06, 0.4, 1.4); at(g, lerp(-360, -122, pg), 232, -0.13, 0.8, () => { Q.sheet.draw(g, BONE, NIGHT); for (let i = 1; i < 3; i++) { line(g, [[-32 + (i - 1) * 60, -44, 3], [-31 + (i - 1) * 60, 0, 5], [-32 + (i - 1) * 60, 46, 3]], NIGHT); line(g, [[-78, -20 + (i - 1) * 38, 3], [0, -21 + (i - 1) * 38, 5], [78, -21 + (i - 1) * 38, 3]], NIGHT); } const tw = t % 2.4; for (const [x, y, d] of [[-56, -32, 0], [58, 28, 0.5], [30, -40, 1.1]]) { const z = tw > d && tw < d + 0.8 ? Math.sin((tw - d) / 0.8 * Math.PI) : 0; if (z > 0.05) bang(g, x, y, 22 * z, 3, SUN, NIGHT, 4); } });
    for (let i = 0; i < 3; i++) { const a = part(u, 0.7 + i * 0.1, 1.05 + i * 0.1); if (a > 0) sweet(g, -164 + i * 42, lerp(60, 300, inCubic(a)) - (a >= 1 ? Math.abs(Math.sin(clamp((u - 1.05 - i * 0.1) * 6) * Math.PI)) * 9 : 0), 11.4, i + a * 4); }
    if (k < 1) { const y = lerp(400, -110, smooth(0, 1, k)); g.fillStyle = BONE; g.fillRect(X, S.t - 9, 500, Math.max(0, y - S.t + 9)); for (const [d, c] of [[4, NIGHT], [0, BONE]]) for (let i = -6; i < 7; i++) dot(g, i * 40 + 6 * Math.sin(i * 7), y - 6 + Math.sin(i * 5) * 9, 27 + (i % 3) * 5 + d, 24 + (i % 2) * 6 + d, c); g.fillStyle = BONE; g.fillRect(X, S.t - 9, 500, Math.max(0, y - 20 - S.t)); sponge(g, Math.sin(y * 0.026) * 90, y - 40); }
  }

  // ============================================================ 4 FORGE A SIGNATURE. She has not seen anything since 1988, and she has seen it very well
  const ORCHID = '#e05cf0', LADY = { fill: BONE, ink: NIGHT, nail: HOT, hi: BONE };
  scene('forge', {
    seed: 475000, picks: ['sign', 'leave'], dur: [2, 1.7], eye: () => 158,
    make(Q) {
      Q.back = bake((g) => {
        I.seed(475100); g.fillStyle = NIGHT; g.fillRect(S.l - 20, S.t - 20, 700, 500);
        blot('-232,8! -60,24 60,10 250,26! 236,120 250,300! -240,300! -226,190 -240,100', { rough: 1.8 }).fill(g, ORCHID); feather('-228,8 -60,24 60,10 240,26', { n: 46, len: [6, 26], w: 10, dir: Math.PI / 2, flat: 1 }).fill(g, NIGHT); feather('-236,40 -226,190 -236,280', { n: 20, len: [6, 24], w: 9, dir: 0, flat: 1 }).fill(g, NIGHT); feather('238,40 232,120 244,280', { n: 20, len: [8, 30], w: 9, dir: Math.PI, flat: 1 }).fill(g, NIGHT);
        // the shadow she throws is bigger than she is
        blot('58,240! 66,150 52,90 70,30 118,14! 250,14! 250,300! 60,300!', { rough: 1.6 }).fill(g, NIGHT); feather('64,220 66,150 52,90 70,34', { n: 22, len: [6, 22], w: 9, dir: Math.PI, flat: 1 }).fill(g, NIGHT);
        // the ones who tried before you
        g.save(); g.translate(92, 116); g.scale(0.76, 0.84); g.translate(-88, -116);
        form('86,62! 214,58! 216,172! 88,176!', { w: [3, 7], rough: 0.7 }).draw(g, HOT, NIGHT); quad(g, [94, 70, 207, 66, 208, 164, 95, 168], NIGHT); quad(g, [97, 73, 204, 69.6, 205, 161, 98, 165], SUN); pen(g, 'NICE TRY', 142, 83, 16.4, -0.03, NIGHT, 'Display');
        const note = (x, y, w, h, a, L, sg) => at(g, x, y, a, 1, () => { quad(g, [-w / 2 + 2, -h / 2 + 3, w / 2 + 4, -h / 2 + 2, w / 2 + 3, h / 2 + 4, -w / 2 + 1, h / 2 + 4], NIGHT); quad(g, [-w / 2, -h / 2, w / 2, -h / 2 - 1, w / 2, h / 2, -w / 2 + 1, h / 2 + 1], BONE); L.forEach((s, i) => pen(g, s, 0, -h / 2 + 9 + i * 10.4, 10.6, 0, NIGHT)); pen(g, sg, 3, h / 2 - 9, 13, -0.07, HOT); dot(g, 0, -h / 2, 3.4, 3.4, NIGHT); dot(g, -0.6, -h / 2 - 0.6, 2, 2, HOT); });
        note(120, 124, 42, 54, -0.07, ['he is sick', 'it is real'], 'his mom'); note(171, 118, 44, 46, 0.09, ['no gym', 'EVER'], 'Doctor'); note(188, 152, 30, 22, -0.1, [], 'Dad');
        g.restore();
      }, all());
      Q.desk = bake((g) => {
        I.seed(475200); blot('-250,262! 250,262! 250,360! -250,360!').fill(g, NIGHT); cut(g, form('-250,232! 250,230! 250,254! -250,257!', { w: [3, 7], rough: 0.8 }), BONE, (g) => { quad(g, [186, 220, 260, 220, 260, 260, 160, 260], NIGHT); }); cut(g, form('-236,257! 236,254! 230,352! -230,352!', { w: [2, 6], rough: 0.8 }), TEAL, (g) => { blot('60,250! 260,250! 260,360! 20,360! 48,300', { rough: 1.4 }).fill(g, NIGHT); for (const x of [-170, -90, -10]) brush(`${x},262,1.6 ${x + 2},300,4 ${x},350,2`).fill(g, NIGHT); blot('-250,254! 250,254! 250,264! -250,267!').fill(g, NIGHT); });
        form('-52,278! 54,277! 55,303! -53,305!', { w: [2, 5] }).draw(g, SUN, NIGHT); pen(g, 'NEXT', 0, 291, 19, 0, NIGHT, 'Display');
      }, [-250, 222, 250, 344], { edge: 0.7 });
      // ---- her. 0,0 is the middle of the face
      Q.hive = form('-50,18! -60,-20 -58,-58 -40,-92 -6,-106 30,-98 54,-66 59,-24 50,20! 42,-14 10,-30 -24,-22 -42,-4!', { w: [3.4, 10], rough: 1 }); Q.hiveSh = merge(blot('16,-120! 90,-120! 90,40! 34,40! 42,-6 30,-40 36,-76', { rough: 1 }), feather('26,-102 36,-76 30,-40 42,-6', { n: 16, len: [8, 24], w: 9, dir: Math.PI, flat: 1 })); Q.hiveLn = merge(brush('-46,-8,1 -48,-50,4 -22,-98,1'), brush('-32,-18,1 -30,-56,4.4 -8,-102,1'), brush('-16,-25,1 -10,-60,4.4 6,-102,1'), brush('0,-29,1 10,-62,4.4 16,-98,1'), brush('16,-27,1 28,-58,4 26,-92,1')); Q.hiveHi = merge(brush('-54,-40,1 -46,-74,5.4 -26,-94,1'), brush('-39,-34,.8 -37,-58,3.4 -29,-74,.8'));
      // it turns up at the ends, whether it wants to or not
      Q.flip = form('-6,-34! 10,-32! 13,-6 22,8 36,8 40,-4! 50,10 40,28 18,30 -2,18 -10,-8', { w: [2.8, 7] }); Q.band = form('-55,-30! -30,-42 6,-47 40,-40 56,-28! 54,-14! 34,-27 4,-34 -28,-29 -53,-15!', { w: [2.4, 6] });
      Q.face = form('-40,-26 -20,-40 16,-40 38,-24 42,4 36,30 20,46 2,52 -18,46 -34,28 -42,2', { w: [2.8, 7.6], shade: 0.8, rough: 0.7 }); Q.faceSh = merge(blot('26,30! 60,-10! 60,70! -30,70! -20,47 6,48 22,38'), feather('24,34 8,47 -14,47', { n: 6, len: [3, 8], w: 5, dir: -Math.PI / 2, flat: 1 }));
      Q.gown = form('-20,42! -52,58 -78,78 -92,130! 92,130! 76,78 50,58 20,42!', { w: [3, 9] }); Q.gownSh = merge(blot('30,30! 110,30! 110,140! 14,140! 34,104 26,76'), feather('27,60 34,104 20,126', { n: 9, len: [6, 18], w: 8, dir: Math.PI, flat: 1 }));
      // ---- the package. 0,0 is the middle of its bottom edge
      Q.box = form('-46,-68! 44,-70! 46,-1! -45,0!', { w: [3, 8], rough: 0.7 }); Q.boxSh = merge(blot('20,-80! 70,-80! 70,10! 8,10! 24,-30'), feather('20,-66 24,-30 14,-4', { n: 7, len: [5, 15], w: 7, dir: Math.PI, flat: 1 })); Q.top = form('-51,-3! -50,-17! 49,-19! 51,-4!', { w: [2.6, 6.4], rough: 0.7 }); Q.hole = merge(blot('-22,-46! -10,-52 -2,-60! 8,-52! 21,-50! 18,-38 23,-28! 8,-24 0,-16! -8,-24! -21,-27! -17,-36'));
      Q.sheet = form('-128,-98! 126,-102! 130,100! -126,104!', { w: [3.4, 9], rough: 0.8 });
      Q.phone = form('-26,2! -22,-16 -12,-22 12,-22 22,-16 26,2!', { w: [2.4, 6] });
      Q.hood = form('-66,150! -76,100 -60,70 -30,58! 30,58! 60,70 76,100 66,150!', { w: [3, 9] }); Q.mane = form('-52,20 -62,-14 -50,-46 -66,-62! -34,-60 -28,-82! -8,-66 14,-86! 22,-64 48,-72! 46,-46 66,-40! 56,-10 58,24 40,52! 28,40! 14,62! 0,44! -18,60! -26,42! -44,50!', { w: [3, 8], rough: 0.9 });
      // the way she does it. x, y, and where the pen leaves the paper
      Q.mom = [[[-92, 34], [-84, 0], [-76, -34], [-68, -8], [-60, 14], [-50, -14], [-40, -36], [-36, 0], [-32, 28], [-22, 24], [-12, 4]], [[4, -8], [-8, -4], [-13, 10], [-4, 23], [9, 18], [13, 4], [4, -8], [18, -2]], [[22, 2], [28, -8], [28, 8], [27, 24], [32, 4], [42, -9], [48, 4], [47, 24], [52, 6], [62, -9], [70, 2], [70, 20], [82, 20], [96, 4]], [[-88, 50], [-20, 42], [60, 42], [98, 34], [60, 50], [10, 56]]].map((q) => I.sample(q.map(([x, y]) => ({ x, y, w: 5 })), false, 3));
    },
    draw(g, t, q, Q) {
      const u = q.u, sign = q.pick === 0, leave = q.pick === 1, c = q.clock % 6.8, late = sign ? smooth(1.08, 1.2, u) : 0, years = leave ? part(u, 0.08, 1.05) : 0, id = q.got || q.item;
      g.save(); quake(g, t, sign && u > 1.3 ? 0.8 * (1 - part(u, 1.3, 1.6)) : 0); Q.back.draw(g);
      // days, one after the other
      const month = leave ? ['SEPT', 'OCT', 'NOV', 'DEC', 'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUNE'][Math.min(9, Math.floor(years * 10))] : 'SEPT'; at(g, -122, 86, -0.04 + Math.sin(t * 40) * 0.03 * (years > 0 && years < 1 ? 1 : 0), 1, () => { quad(g, [-33, -31, 36, -33, 38, 36, -31, 38], NIGHT); quad(g, [-30, -28, 31, -29.4, 32, 30, -29, 31.4], BONE); quad(g, [-30, -28, 31, -29.4, 31.4, -8, -30, -7], HOT); pen(g, month, 0.6, -18, 16, -0.02, BONE, 'Display'); pen(g, leave ? String(1 + Math.floor(years * 239) % 30) : '4', 1, 12, 32, -0.02, NIGHT, 'Display'); for (const x of [-16, 16]) { dot(g, x, -30, 3.4, 5, NIGHT); } });
      if (years > 0 && years < 1) for (let i = 0; i < 6; i++) { const k = (u * 2.6 + i / 6) % 1; at(g, -122 + k * (90 + i * 34) - (i % 2) * k * 190, 84 - Math.sin(k * 3) * 54 + k * k * 210, k * 8 + i, 0.9 - k * 0.3, () => { quad(g, [-26, -20, 27, -21, 28, 24, -25, 25], NIGHT); quad(g, [-23, -17, 23, -18, 24, 20, -22, 21], BONE); quad(g, [-23, -17, 23, -18, 23, -8, -23, -7], HOT); }); }
      /* chewing. She does look, once, for exactly as long as it takes */
      const peek = q.pick < 0 ? smooth(4.4, 4.48, c) * (1 - smooth(5, 5.08, c)) : 0, face = Math.max(peek * 0.9, late), chew = Math.sin(t * 5.2), hx = 2, hy = 148 + Math.sin(t * 1.3) * 1.2; at(g, hx, hy + 6, 0, 1, () => { cut(g, Q.gown, HOT, (g) => { for (let r = 0; r < 4; r++) for (let i = -4; i < 5; i++) dot(g, i * 21 + (r % 2) * 10, 62 + r * 19, 4.4, 4.4, BONE); Q.gownSh.fill(g, NIGHT); }); quad(g, [-17, 34, 17, 34, 20, 62, -20, 62], NIGHT); quad(g, [-13, 34, 13, 34, 15, 58, -15, 58], BONE); quad(g, [-13, 44, 15, 50, 15, 58, -15, 58], NIGHT); for (let i = -4; i < 5; i++) { const y = 66 - i * i * 0.7; dot(g, i * 7.4, y + 3, 6, 6, NIGHT); dot(g, i * 7.4 - 0.4, y + 2.6, 4, 4, SUN); } });
      at(g, hx, hy, 0.05 - face * 0.05 + Math.sin(t * 0.8) * 0.012, 1.26, () => secretary(g, t, Q, { turn: 1 - face, chew, gone: late, brow: peek + late, smile: late, shut: leave && years >= 1 ? 0 : 0 }));
      // somebody has been on hold since breakfast
      Q.desk.draw(g); at(g, 118, 243, 0, 1.06, () => { cut(g, Q.phone, SUN, (g) => blot2(g, [4, -30, 40, -30, 40, 10, -8, 10, 8, -6], NIGHT)); dot(g, 0, -9, 8, 7, NIGHT); dot(g, -0.4, -9.4, 5, 4.4, BONE); }); at(g, 164, 246, 0.12 + (q.pick < 0 ? Math.sin(t * 34) * 0.03 : 0), 1, () => { line(g, [[-20, 0, 15], [0, -7, 11], [20, 1, 15]], NIGHT); line(g, [[-20, 0, 9], [0, -7, 6], [20, 1, 9]], SUN); }); line(g, [[134, 242, 1.4], [139, 250, 2.6], [144, 242, 2.6], [148, 249, 1.4]], NIGHT); if (!leave) for (let i = 0; i < 3; i++) { const z = Math.max(0, Math.sin(t * 9 + i)) * 7; line(g, [[132 + i * 9, 214 - i * 3 - z, 1], [132 + i * 9, 220 - i * 3, 3], [132 + i * 9, 224 - i * 3, 1]], BONE); }
      // the package has holes in it. Packages do not have holes for no reason
      const hop = q.pick < 0 ? smooth(1.7, 1.8, c) * (1 - smooth(2.7, 2.8, c)) : 0, open = sign ? part(u, 1.12, 1.3) : 0, shiver = hop ? Math.sin(t * 44) * 0.02 : 0;
      at(g, -117, 247, shiver, 0.98, () => { if (open) { quad(g, [-44, -66, 42, -68, 60, -84, -60, -82], NIGHT); } else if (hop) { quad(g, [-44, -86, 42, -88, 42, -60, -44, -60], NIGHT); for (const s of [-1, 1]) peep(g, s, { x: s * 13, y: -76, r: 8.6, look: q.see(-117, 160, [0.4, 0.3]), pupil: 0.5, lid: blink(c, 0.6, 0.2) }, { rim: 0, white: SUN }); }
        cut(g, Q.box, SUN, (g) => { Q.boxSh.fill(g, NIGHT); quad(g, [-60, -13, 60, -14, 60, -8, -60, -7], HOT); line(g, [[-38, -56, 1], [-37, -44, 3.6], [-38, -30, 1]], BONE); }); Q.hole.fill(g, NIGHT); if (!open && !hop) peep(g, -1, { x: 0, y: -38, r: 11.6, look: q.see(-117, 208, [Math.sin(t * 0.7) * 0.5 + 0.3, 0]), pupil: 0.5, lid: leave && years >= 0.9 ? 1 : Math.max(0.16, blink(t, 3.1, 0.3)) }, { rim: 0, white: BONE, lid: NIGHT });
        if (!open) at(g, 0, -64 - hop * 20, hop * -0.07, 1, () => { cut(g, Q.top, SUN, (g) => { quad(g, [18, -30, 70, -30, 70, 10, 10, 10], NIGHT); quad(g, [-8, -30, 6, -30, 7, 10, -8, 10], HOT); }); blot2(g, [0, -18, -22, -36, -26, -20, 0, -17, 24, -36, 26, -19, 0, -16], NIGHT); blot2(g, [0, -18, -18, -30, -20, -21, 0, -18, 19, -30, 21, -20, 0, -17], HOT); }); });
      if (open) { const z = spring(u, 1.12, 0.34, 2.4); at(g, -114, 138 + Math.sin(t * 1.6) * 3, 0, z, () => { at(g, 0, 0, q.calm ? 0 : t * 0.3, 1, () => bang(g, 0, 0, 44, 21, BONE)); thing(g, id, 0, 0, 62, t, Math.sin(t * 1.4) * 0.08); }); at(g, -166 + 6 * z, 238, -0.9, 1, () => { cut(g, Q.top, SUN, (g) => quad(g, [18, -30, 70, -30, 70, 10, 10, 10], NIGHT)); }); }
      // sign here
      if (!sign || u < 0.2) at(g, 6, 243, -0.02, 1, () => { quad(g, [-42, -9, 40, -10, 56, 11, -56, 12], NIGHT); quad(g, [-38, -6.6, 37, -7.6, 49, 8, -49, 9], BONE); pen(g, 'X', -33, 3, 13, 0, HOT, 'Display'); line(g, [[-24, 6, 1.6], [6, 5.4, 2.4], [38, 5, 1.6]], NIGHT); });
      // one hand has the pen, the other one has all day
      const sl = (g, s, N) => { combed(g, s, N, 0.14, NIGHT, 5); }, off = sign ? smooth(0.12, 0.24, u) : 0, px = lerp(-46, -40, off), py = 214 + Math.sin(t * 1.5) * 1.6 + off * 22 + (q.pick < 0 ? 0 : 0); tube(g, [[-58, 220, 33], [-46, 244, 31], [px + 2, py + 9, 24]], HOT, { w: [2.6, 7], ink: NIGHT, inside: sl }); at(g, px - 2, py + 8, -0.78, 0.56, () => F.hand(g, { curl: [0.62, 0.7, 0.9, 0.96], spread: 0.1, thumb: 0.5, tuck: 0.3, lean: 0 }, LADY, { prop: () => { if (off < 0.6) quill(g, 0, -60, 0.52, 1.35); } }));
      if (late < 0.5) { const T = (i) => Math.max(0, Math.sin(t * 7 - i * 0.7)) * (peek ? 0 : 5); tube(g, [[62, 222, 32], [84, 240, 29], [66, 243, 22]], HOT, { w: [2.6, 7], ink: NIGHT, inside: sl }); dot(g, 54, 239, 15, 12, NIGHT); dot(g, 53.4, 238, 12, 9.4, BONE); for (let i = 0; i < 4; i++) { const x = 40 + i * 6.4 - (i === 3 ? 1 : 0), y = 243 - T(i); tube(g, [[52 + i * 2, 236, 8], [x + 2, y - 4, 8], [x - 5, y + 2, 6.6]], BONE, { w: [1.6, 3.4], ink: NIGHT }); dot(g, x - 6, y + 2.4, 4, 2.8, HOT); } }
      if (leave) { const k = part(u, 0.5, 1.15); if (k > 0) { web(g, -72, 184, 58 * k, 1.75, 3.2); web(g, 52, 78, 52 * k, -1.3, 0.2); web(g, -58, 232, 48 * k, -1.7, -0.5); web(g, 98, 218, 44 * k, -2.9, -1.4); web(g, -160, 246, 38 * k, -1.6, -0.2); const s = 118 + Math.sin(t * 1.1) * 9; if (k >= 1) { line(g, [[-72, 20, 1.6], [-72, s - 8, 1.6]], BONE); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) line(g, [[-72, s, 2], [-72 + d * 12, s - 7 + i * 5, 2.4], [-72 + d * 16, s + 1 + i * 6, 0.8]], NIGHT); dot(g, -72, s, 8.6, 9.6, NIGHT); for (const d of [-1, 1]) peep(g, d, { x: -72 + d * 3.8, y: s + 1, r: 3.6, look: [0, 0.4], pupil: 0.5, lid: 0.3 }, { rim: 0 }); } }
        if (years > 0 && years < 1 && !q.calm) { const d = Math.sin(u * 44); if (d > 0.55) { g.globalAlpha = 1; blot2(g, [S.l - 9, -40, 0, -30, S.r + 9, -40, S.r + 9, 40, 0, 74, S.l - 9, 40], NIGHT); } } }
      if (sign && u > 0.1 && u < 1.14) signing(g, t, u, Q);
      if (late > 0) { // then you feel the gum
        const k = spring(u, 1.14, 0.3, 1.8), X = 104, Y = lerp(480, 236, k), z = part(u, 1.3, 1.4), st = spring(u, 1.36, 0.4, 3), gx = X - 20, gy = Y - 42, mx = hx + 6, my = hy + 41; at(g, X, Y, 0.03 * Math.sin(t * 1.1), 0.86, () => { cut(g, Q.hood, TEAL, (g) => { for (const y of [84, 106, 128]) line(g, [[-90, y + 6, 6], [0, y, 8], [90, y + 6, 6]], BONE); blot2(g, [20, 40, 100, 40, 100, 170, 10, 170, 34, 110], NIGHT); }); cut(g, Q.mane, NIGHT, (g) => { for (const [x, y, a] of [[-34, -34, 0.3], [-16, -44, 0.1], [-40, 4, 0.2], [-14, 10, 0], [16, -36, -0.2], [34, -8, -0.3], [10, 22, 0], [34, 22, -0.2]]) at(g, x, y, a, 1, () => line(g, [[0, -14, 0.8], [2, 2, 4], [0, 18, 0.8]], TEAL)); }, BONE); for (const s of [-1, 1]) { dot(g, s * 60, 8, 12, 15, NIGHT); dot(g, s * 59, 7, 8, 11, BONE); } });
        if (z > 0) { const sag = 20 * st + Math.sin(t * 2.2) * 5; for (const [d, col] of [[4, NIGHT], [0, ORCHID]]) { line(g, [[mx, my, 9 + d * 2], [lerp(mx, gx, 0.3 * z), lerp(my, gy, 0.3 * z) + sag * 0.8, 6 + d * 2], [lerp(mx, gx, 0.7 * z), lerp(my, gy, 0.7 * z) + sag, 7 + d * 2], [lerp(mx, gx, z), lerp(my, gy, z), 16 + d * 2]], col); if (z >= 1) { for (const [a, b, r] of [[0, 0, 19], [16, -8, 14], [-6, 15, 13], [22, 10, 12], [8, 24, 10], [34, -2, 8]]) dot(g, gx + a * st, gy + b * st, r + d, r * 0.88 + d, col); } } if (z >= 1) { line(g, [[gx - 11, gy - 2, 1], [gx - 6, gy - 11, 4.4], [gx + 5, gy - 13, 1]], BONE); if (u < 1.46 && !q.calm) bang(g, gx, gy, 66, 5, BONE, NIGHT, 11); } } }
      g.restore();
    },
  });
  /* a school pen, on a string that somebody has cut. 0,0 is where you hold it */
  function quill(g, x, y, a, z = 1) { at(g, x, y, a, z, () => { line(g, [[0, -44, 13], [0, 34, 13]], NIGHT); quad(g, [-6.5, 30, 6.5, 30, 0, 54], NIGHT); line(g, [[-0.6, -43, 7.6], [-0.6, 30, 7.6]], TEAL); quad(g, [-3.4, 32, 3, 32, 0, 45], SUN); quad(g, [-5, -46, 4, -46, 4, -34, -5, -34], HOT); }); }
  function web(g, x, y, r, a0, a1) {
    if (r < 4) return; const n = 4; for (const [d, col] of [[2.4, NIGHT], [0, BONE]]) { for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), R = r * (1 + (i % 2) * 0.16); line(g, [[x, y, 1.6 + d], [x + Math.cos(a) * R, y + Math.sin(a) * R, 1.2 + d]], col); } for (let j = 1; j < 4; j++) for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), m = (a + b) / 2, R = r * j / 3.6; line(g, [[x + Math.cos(a) * R, y + Math.sin(a) * R, 1.2 + d], [x + Math.cos(m) * R * 0.82, y + Math.sin(m) * R * 0.82, 1.6 + d], [x + Math.cos(b) * R, y + Math.sin(b) * R, 1.2 + d]], col); } }
  }
  /* o: turn 1 she looks the other way .. 0 at you, chew -1..1, brow, smile, gone: the gum is not in there any more */
  function secretary(g, t, Q, o) {
    const T = o.turn, X = 15 * T; for (const s of [1, -1]) { if (s < 0 || T < 0.5) { const ex = s < 0 ? -41 + T * 7 : 42; dot(g, ex, 5, 9.6, 13, NIGHT); dot(g, ex - 0.6, 4, 6.4, 9.6, BONE); const sw = Math.sin(t * 2.6 + s) * 2.4; dot(g, ex + sw, 26, 8.4, 8.4, NIGHT); dot(g, ex + sw - 0.4, 25.6, 5.4, 5.4, SUN); } }
    const j = o.chew * (1 - o.gone); at(g, X * 0.5 + j * 3.4, 6 + Math.abs(j) * 2.6, 0, 1, () => { g.save(); g.beginPath(); g.rect(-70, 2, 140, 80); g.clip(); cut(g, Q.face, BONE, (g) => Q.faceSh.fill(g, NIGHT)); g.restore(); }); at(g, X * 0.5, 0, 0, 1, () => { g.save(); g.beginPath(); g.rect(-70, -70, 140, 80); g.clip(); cut(g, Q.face, BONE, (g) => Q.faceSh.fill(g, NIGHT)); g.restore(); });
    dot(g, X * 0.9 + 27, 20, 8, 5, HOT); dot(g, X * 0.9 - 24, 21, 8, 5, HOT);
    // her glasses have wings
    const ey = -4; for (const s of [-1, 1]) { const k = s > 0 ? 1 - T * 0.12 : 1, x = X * 0.7 + s * 19.6; at(g, x, ey, 0, 1, () => { g.scale(s * k, 1); quad(g, [-17, -12, 10, -16, 31, -28, 23, 6, 12, 18, -8, 18, -18, 7], NIGHT); quad(g, [-14.6, -9.6, 10.6, -13.2, 26, -22.6, 20, 5, 11, 15.6, -7, 15.6, -15.4, 6], SUN); });
      peep(g, s, { x, y: ey + 2, r: 10.6 * (s > 0 ? 1 - T * 0.08 : 1), look: [lerp(0, 0.86, T), lerp(0.1, -0.2, T)], pupil: 0.44, lid: Math.max(lerp(0.26, 0.46, T), blink(t, 3.9, 0.8)), low: o.smile * 0.2 }, { rim: 2, lid: ORCHID }); for (const d of [0, 1, 2]) line(g, [[x + s * (8 + d * 3) * k, ey - 8 + d * 4, 3.2], [x + s * (15 + d * 4) * k, ey - 16 + d * 4.6, 0.8]], NIGHT); line(g, [[x - s * 11, ey - 23 - o.brow * 5, 1], [x + s * 4, ey - 29 - o.brow * 6, 4.2], [x + s * 20 * k, ey - 24 - o.brow * 3, 1]], NIGHT); }
    // a nose that has been held high for thirty years
    blot2(g, [X - 3, 4, X + 4 + T * 6, 6, X + 8 + T * 20, 11, X + 8 + T * 18, 19, X, 19, X - 5, 17, X - 3, 4], NIGHT); blot2(g, [X - 0.6, 6, X + 4 + T * 5, 9, X + 5 + T * 18, 12, X + 5 + T * 16, 16, X + 1, 16, X - 2, 15, X - 0.6, 6], BONE);
    const my = 31 + Math.abs(j) * 3; at(g, X * 0.8 + j * 4, my, j * 0.1, 1, () => { if (o.smile > 0.5) { blot2(g, [-18, -4, -9, -3, 0, -1, 9, -3, 18, -4, 11, 9, 0, 12, -11, 9, -18, -4], NIGHT); blot2(g, [-14, -2, 0, 2, 14, -2, 9, 7, 0, 9, -9, 7, -14, -2], HOT); quad(g, [-9, 1, 9, 1, 7, 4.6, -7, 4.6], BONE); } else { const s = 1 + j * 0.16; blot2(g, [-13 * s, 0, -6, -8, 0, -4, 6, -8, 13 * s, 0, 6, 9, 0, 9, -6, 9, -13 * s, 0], NIGHT); blot2(g, [-9 * s, 0, -5, -5, 0, -1.6, 5, -5, 9 * s, 0, 5, 6, 0, 6, -5, 6, -9 * s, 0], HOT); line(g, [[-8, 0.6, 1], [0, 1.6, 2.2], [8, 0.6, 1]], NIGHT); if (j > 0.2) dot(g, 2, 1, 4.4 * j + 2, 3 * j + 1.6, ORCHID); } });
    // it holds everything she has confiscated
    at(g, X * 0.24, 0, Math.sin(t * 5.2) * 0.008, 1, () => { at(g, -52, -62, -0.95, 0.66, () => quill(g, 0, 0, Math.PI)); at(g, 26, -100, 0.42, 0.8, () => { line(g, [[0, 24, 5.4], [0, -8, 5.4]], NIGHT); dot(g, 0, -20, 14, 14, NIGHT); dot(g, 0, -20, 10.4, 10.4, SUN); line(g, [[-5, -20, 2], [0, -25, 3], [5, -20, 2.4], [0, -16, 1.4]], HOT); }); at(g, -22, -101, -0.3, 0.8, () => { quad(g, [-7, 18, -9, -22, 8, -23, 7, 18], NIGHT); quad(g, [-4, 18, -5.4, -19, 4.6, -20, 4, 18], BONE); for (const y of [-14, -8, -2]) line(g, [[-5, y, 1.6], [0, y, 1.6]], NIGHT); });
      cut(g, Q.hive, HOT, (g) => { Q.hiveLn.fill(g, NIGHT); Q.hiveSh.fill(g, NIGHT); Q.hiveHi.fill(g, BONE); }); for (const s of [-1, 1]) at(g, s * 47, 4, 0, 1, () => { g.scale(s * 0.86, 0.86); cut(g, Q.flip, HOT, (g) => blot2(g, s > 0 ? [-20, 10, 10, 14, 60, 0, 60, 50, -20, 50] : [-20, 22, 14, 24, 60, 14, 60, 50, -20, 50], NIGHT)); });
      cut(g, Q.band, TEAL, (g) => quad(g, [26, -60, 80, -60, 80, 0, 20, 0], NIGHT)); at(g, -34, -37, -0.3, 1, () => { for (const [d, c] of [[4, NIGHT], [0, TEAL]]) for (const s of [-1, 1]) blot2(g, [0, 0, s * (12 + d), -13 - d, s * (20 + d), -8 - d, s * (20 + d), 8 + d, s * (12 + d), 12 + d, 0, 0], c); dot(g, 0, 0, 7, 7, NIGHT); dot(g, 0, 0, 4.4, 4.4, SUN); }); });
  }
  /* the real one takes her half as long */
  function signing(g, t, u, Q) {
    const inn = spring(u, 0.1, 0.24, 1.4), out = inCubic(part(u, 0.98, 1.14)), k = part(u, 0.28, 0.84), n = Q.mom.reduce((a, q) => a + q.length, 0); let left = Math.floor(k * n), tip = Q.mom[0][0];
    at(g, lerp(6, -4, inn) - out * 60, lerp(243, 168, inn) + out * 420, -0.05 - out * 0.7, lerp(0.35, 1, inn), () => { cut(g, Q.sheet, BONE, (g) => blot2(g, [100, -120, 150, -120, 150, 120, 90, 120, 112, 40, 96, -30], NIGHT)); pen(g, 'I am a grown-up.', -16, -68, 23, 0, NIGHT, 'Hand'); line(g, [[-104, -46, 1.6], [0, -48, 3], [84, -47, 1.6]], NIGHT); pen(g, 'X', -106, 32, 27, 0, HOT, 'Display'); line(g, [[-90, 66, 2], [0, 65, 4], [94, 66, 2]], NIGHT);
      for (const q of Q.mom) { if (left <= 0) break; const m = Math.min(q.length, left); left -= q.length; tip = q[m - 1]; line(g, q.slice(0, Math.max(2, m)).map((p, i) => [p[0], p[1], 3.4 + 2.6 * Math.abs(Math.sin(i * 0.22))]), TEAL); }
      const hx = tip[0], hy = tip[1]; if (u < 0.98) { const aw = part(u, 0.86, 0.98) * 260; at(g, hx + aw * 0.4, hy + aw, 0, 1, () => { quill(g, 25, -49, 0.47, 1); tube(g, [[180, 330, 70], [110, 170, 58], [58, 40, 42]], TEAL, { w: [3, 8], ink: NIGHT, inside: (g, s, N) => { stripes(g, s, N, { gap: 17, color: BONE, bow: 5, start: 6 }); combed(g, s, N, 0.12, NIGHT, 6); } }); at(g, 54, 34, -0.5, 0.84, () => F.hand(g, { curl: [0.62, 0.72, 0.92, 0.96], spread: 0.1, thumb: 0.44, tuck: 0.3, lean: 0 }, MINE, { back: true })); }); }
      if (u > 0.86) { const z = part(u, 0.86, 0.92); at(g, 78, 68, 0.24, 2 - z * 1.14, () => { if (z >= 1) { ring3(g, 0, 0, 33); pen(g, 'OK', 0, 1, 29, 0, HOT, 'Display'); } }); } });
  }
  const ring3 = (g, x, y, r) => { const L = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU * 1.03; L.push([x + Math.cos(a) * r, y + Math.sin(a) * r, 5]); } line(g, L, HOT); };
})(window.BT = window.BT || {});

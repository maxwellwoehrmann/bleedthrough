/* TIC TAC GO: what happens in the hallway, the second lot: closet armwrestle answers forge. (The first seven are in vignettes-a.js, the rest in vignettes-c.js.)
   build, draw, free, dur, picks and the box they are drawn in: see the head of vignettes-a.js. The stage and the tools come from there as well
   (BT.VignetteKit).

   closet      a mop in curlers, in love with a floor. BLUSH
   armwrestle  a small girl on four phone books, an empty chair, and what is left of the sixth grade. FROST
   answers     the copier has read them all. GLOW
   forge       a secretary who sees nothing, and a package that sees you. ORCHID
   One loud color each, that belongs to nobody else. Nobody has more than two hands; the ones that come in from below are yours. */
(function (BT) {
  'use strict';
  const I = BT.Ink.knife, F = BT.Figure, { TAU, clamp, lerp, smooth, outBack, outCubic, inCubic, noise1, form, blot, brush, merge } = I, { at, dot, line, combed, stripes, mix, track, blink, hash } = F;
  const { NIGHT, TEAL, HOT, SUN, BONE, HIGH, all, bake, scene, tube, quad, pen, cut, part, spring, quake, lids, peep, sweet, bang, blot2, thing, love, drip } = BT.VignetteKit;
  const S = { l: -236, r: 236, t: -26, b: HIGH };                     // how far the paint goes
  /* your hands: bone, like everything of yours in here */
  const MINE = { fill: BONE, ink: NIGHT, nail: BONE, hi: BONE }, BLUE = '#1729b4';


  // ============================================================ 3 THE ANSWER KEY. It has read them all, and it would like to tell somebody
  const GLOW = '#1fe8c4';
  scene('answers', {
    picks: ['copy', 'back'], dur: [1.8, 1.7], eye: (q) => (q.pick === 0 && q.won ? lerp(158, 176, smooth(0.8, 1, q.u)) : 158),
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = NIGHT; g.fillRect(S.l - 20, S.t - 20, 700, 500);
        // lockers down both sides, and what gets to them of the light
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const X = (k) => s * (262 - k * 48 + k * k * 2.2), a = X(i) - s * 2, b = X(i + 1), m = lerp(a, b, 0.42), ty = (x) => 26 + (250 - Math.abs(x)) * 0.16, by = (x) => 300 - (250 - Math.abs(x)) * 0.22; quad(g, [m, ty(m), b, ty(b), b, by(b), m, by(m)], TEAL); quad(g, [b + s * 4, ty(b), b, ty(b), b, by(b), b + s * 4, by(b)], GLOW); }
        // it has done this to other people
        for (const [x, y, a, k] of [[-146, 78, -0.09, 0], [-152, 152, 0.1, 1]]) at(g, x, y, a, 1, () => { quad(g, [-24, -29, 25, -30, 26, 31, -23, 32], NIGHT); quad(g, [-21, -26, 22, -27, 22.6, 27.6, -20, 28.6], BONE); g.save(); g.beginPath(); g.rect(-21, -26, 43, 54); g.clip(); // a face that was in there when the light went by
          dot(g, k * 6 - 1, 4, 19, 24, NIGHT); blot2(g, [-13, -6, -6, -15, 6, -14, 15, -5, 14, 10, 6, 21, -6, 21, -14, 10], BONE); if (k) { for (const s of [-1, 1]) line(g, [[1 + s * 8 - 5, -5, 1.4], [1 + s * 8, -1.6, 3.4], [1 + s * 8 + 5, -5, 1.4]], NIGHT); dot(g, 3, 6, 6, 7, NIGHT); dot(g, 3, 6, 4, 5, BONE); line(g, [[-9, 15, 1], [0, 17, 4], [12, 13, 1]], NIGHT); } else { dot(g, -7, -4, 4, 5, NIGHT); dot(g, 9, -3, 4, 5, NIGHT); dot(g, 1, 11, 9, 7, NIGHT); quad(g, [-5, 5.6, 7, 5.6, 6, 9.4, -4, 9.4], BONE); } g.restore(); quad(g, [-8, -33, 9, -35, 10, -25, -7, -23], SUN); });
        // the hall pass law
        at(g, 146, 100, 0.05, 1, () => { form('-27,-30! 27,-31! 28,32! -26,33!', { w: [2, 5] }).draw(g, SUN, NIGHT); pen(g, 'NO', 0, -14, 20, 0, NIGHT, 'Thick'); pen(g, 'NOTHING', 0.4, 6, 9.4, 0, HOT, 'Thick'); line(g, [[-18, 19, 1], [0, 18, 3], [18, 19, 1]], NIGHT); });
      }, all());
      const B = form('-104,158! 104,156! 100,336! -100,338!', { w: [3.4, 10] });
      Q.body = bake((g) => {
        cut(g, B, BONE, (g) => { quad(g, [42, 140, 130, 140, 130, 350, 26, 350], NIGHT); quad(g, [-120, 158, 120, 156, 120, 171, -120, 173], NIGHT); quad(g, [-98, 159, 20, 158, 12, 166, -98, 167], HOT);
          for (const y of [258, 296]) { line(g, [[-104, y, 3], [0, y - 1, 4.4], [104, y - 1, 3]], NIGHT); quad(g, [-20, y + 11, 22, y + 10, 21, y + 18, -19, y + 19], NIGHT); } });
        // the buttons, all of them on COPY
        for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { dot(g, -84 + c * 17, 188 + r * 16, 7, 6.6, NIGHT); dot(g, -85 + c * 17, 187 + r * 16, 4.6, 4.2, r === 1 && c === 0 ? HOT : TEAL); } form('58,182! 90,181! 90,205! 58,206!', { w: [1.8, 4] }).draw(g, NIGHT, NIGHT); quad(g, [60, 184, 88, 183, 88, 203, 60, 204], TEAL); pen(g, '99', 74, 194, 16, 0, BONE, 'Thick');
      }, [-118, 144, 118, 348]);
      Q.lid = form('-112,-2! -108,-46 -96,-56! 96,-58! 108,-46 112,-4! 0,1', { w: [3.4, 10] }); Q.lidSh = merge(blot('64,-80! 130,-80! 130,20! 54,20!'), blot('-130,-11! 130,-13! 130,10! -130,10!'));
      Q.key = form('-96,-116! 94,-118! 98,122! -94,126!', { w: [3, 8] }); Q.rag = form('-60,-54! 62,-58! 66,30! 48,20! 34,40! 16,22! 0,46! -18,26! -34,44! -48,24! -62,36!', { w: [2.6, 7] });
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
        const b = spring(u, 0.86, 0.3, 1.8), y = lerp(480, 184, b), sw = Math.sin(t * 1.2) * 0.012; const mine = (part) => { for (const s of [-1, 1]) at(g, s * 86, y + 76, s * -0.03 + sw, s * -0.86, () => F.hold.sheet(g, MINE, { part, wrist: [-44, 56] }), 0.86); }; for (const s of [-1, 1]) BT.Hero.sleeve(g, [[s * 214, y + 254, 60], [s * 170, y + 178, 48], [s * 119, y + 118, 32]], { start: 1 }); mine('behind');
        at(g, 0, y - 22, -0.03 + sw, 0.98, () => { cut(g, Q.key, BONE, null); pen(g, 'ANSWER KEY', -8, -94, 22, 0, NIGHT, 'Thick'); line(g, [[-82, -77, 1.6], [0, -78, 4], [76, -78, 1.6]], NIGHT); for (let i = 0; i < 8; i++) { const x = i < 4 ? -72 : 6, yy = -52 + (i % 4) * 36, z = part(u, 1.06 + i * 0.05, 1.12 + i * 0.05); pen(g, i + 1 + '.', x + 6, yy, 21, 0, NIGHT, 'Hand'); if (z > 0) { pen(g, 'C', x + 40, yy, 33 * (1.5 - 0.5 * z), (hash(i + 3)) * 0.14, i === 7 ? HOT : NIGHT, 'Thick'); if (i === 7) ring2(g, x + 40, yy, t); } } });
        mine('front'); }
      if (jam) { // it is not a quiet machine
        for (let i = 0; i < 9; i++) { const k = (t * 0.9 + i * 0.111) % 1, a = i % 2 ? -2.95 + (i * 0.17) % 0.6 : -0.7 + (i * 0.13) % 0.55, d = 40 + k * 260; at(g, Math.cos(a) * d, 130 + Math.sin(a) * d + k * k * 190, k * 7 + i, 0.24 + (i % 3) * 0.05, () => { Q.key.draw(g, BONE, NIGHT); for (let j = 0; j < 4; j++) line(g, [[-60, -70 + j * 44, 7], [0, -72 + j * 44, 12], [60, -70 + j * 44, 7]], NIGHT); }); }
        // there you go, with what you have
        const k = outCubic(part(u, 0.8, 1.3)), X = lerp(-40, 112, k), Y = lerp(330, 262, k) + Math.abs(Math.sin(t * 9)) * -7; runner(g, X, Y, t, Q); }
      g.restore();
    },
  });
  const arm2 = (g, x, y, s) => BT.Hero.sleeve(g, [[x + s * 60, y + 260, 66], [x + s * 24, y + 130, 56], [x, y + 4, 40]]);
  /* somebody has circled it, twice */
  const ring2 = (g, x, y, t) => { const L = []; for (let i = 0; i <= 26; i++) { const a = -0.6 + i / 26 * TAU * 1.6, r = 1 + i * 0.006; L.push([x + Math.cos(a) * 25 * r, y + Math.sin(a) * 20 * r, 1 + Math.sin(i / 26 * Math.PI) * 2.6]); } line(g, L, HOT); };
  /* 0,158 is the edge of the glass. o: bar x of the light, lit, gape 0..1, shut 0..1, look, tongue 0..1, scream, sly, wink */
  function copier(g, t, Q, o) {
    const open = (1 - o.shut) * (1 + o.gape * 1.25), hum = Math.sin(t * (o.lit || o.scream ? 60 : 24)) * (o.scream ? 2 : o.lit ? 1 : 0.4), y = 156 - 30 * open; g.save(); g.translate(hum, 0);
    // what is under the lid
    if (open > 0.05) { quad(g, [-108, y - 4, 108, y - 6, 106, 162, -106, 163], NIGHT); quad(g, [-100, y + 2, 100, y, 98, 158, -98, 159], o.scream ? HOT : GLOW); if (o.lit) { quad(g, [o.bar - 13, y - 2, o.bar + 13, y - 2, o.bar + 15, 160, o.bar - 15, 160], BONE); }
      const n = 7; for (let i = 0; i < n; i++) { const x = -84 + i * 28; if (o.scream) { quad(g, [x - 13, y, x + 13, y, x + 1, y + 27], NIGHT); quad(g, [x - 9, y, x + 9, y, x + 1, y + 20], BONE); quad(g, [x + 1, 160, x + 27, 160, x + 14, 134], NIGHT); quad(g, [x + 5, 160, x + 23, 160, x + 14, 141], BONE); } } }
    Q.body.draw(g);
    // still warm
    if (o.tongue > 0.02) { const L = o.tongue, w = Math.sin(t * 1.6) * 4, yb = 158 + 92 * L, P = (k) => { g.beginPath(); g.moveTo(-37 - k, 146); g.quadraticCurveTo(0, 141 - k, 37 + k, 146); g.quadraticCurveTo(44 + k, 158, 40 + k, 172); g.quadraticCurveTo(38 + k + w * 0.5, 158 + 60 * L, 41 + k + w, yb + k); g.quadraticCurveTo(20 + w, yb + 12 * L + k, w, yb + k * 0.8); g.quadraticCurveTo(-22 + w, yb - 10 * L + k, -39 - k + w, yb + 2 + k); g.quadraticCurveTo(-34 - k + w * 0.5, 158 + 50 * L, -40 - k, 172); g.quadraticCurveTo(-44 - k, 158, -37 - k, 146); g.closePath(); };
      g.save(); g.translate(1.4, 1.8); P(4.4); g.fillStyle = NIGHT; g.fill(); g.restore(); P(0); g.fillStyle = BONE; g.fill(); g.save(); P(2); g.clip(); quad(g, [31, 130, 70, 130, 70 + w, 290, 18 + w, 290], NIGHT); pen(g, 'THE', -9, 170, 13, 0, HOT, 'Thick'); pen(g, 'ANSWERS', -7 + w * 0.2, 185, 10.4, 0, NIGHT, 'Thick'); for (let i = 0; i < 4; i++) { const yy = 201 + i * 13, d = w * (0.3 + i * 0.2); dot(g, -30 + d, yy, 2.4, 2.4, NIGHT); line(g, [[-22 + d, yy, 1.4], [-10 + d, yy - 1.6, 3.4], [2 + d, yy + 1, 3], [14 + d, yy - 1, 1.2]], i === 2 ? HOT : NIGHT); } g.restore();
      }
    // the upper half of the conversation
    if (!o.scream && !o.shut) for (let i = 0; i < 3; i++) { const k = (t * 0.32 + i * 0.37) % 1, z = Math.sin(k * Math.PI) * 6, x = 74 + i * 16, y0 = y - 58 - k * 26; if (z > 3) line(g, [[x, y0, 1], [x + 6, y0 - 10, z], [x - 3, y0 - 22, z], [x + 4, y0 - 34, 1]], HOT, z); }
    at(g, -104, y + 1, -0.035 * open - o.gape * 0.1, 1, () => { g.translate(104, 0); if (!o.scream && open > 0.5) for (let i = 0; i < 7; i++) { const x = -84 + i * 28; quad(g, [x - 13, -6, x + 13, -6, x + 11, 25, x - 11, 25], NIGHT); quad(g, [x - 9.4, -6, x + 9.4, -6, x + 7.6, 20, x - 7.6, 20], BONE); } cut(g, Q.lid, HOT, (g) => { Q.lidSh.fill(g, NIGHT); line(g, [[-98, -18, 1.4], [-95, -40, 5], [-84, -49, 1.4]], BONE); });
      for (const s of [-1, 1]) { const w = o.wink && s > 0; at(g, s * 33 - 4, -48 - o.gape * 6, 0, 1, () => { dot(g, 2, 8, 29, 24, NIGHT); peep(g, s, { x: 0, y: 0, r: 22 + o.gape * 4, look: o.scream ? [0, 0] : o.look, pupil: o.scream ? 0.2 : 0.44, lid: w ? 1 : o.scream ? 0 : Math.max(o.sly ? 0.46 : 0.24, blink(t, 4.4, 0.4)), ang: o.scream ? -0.1 : 0.14, low: o.sly * 0.24 }, { lid: HOT, rim: 3.6 }); }); } });
    g.restore();
  }
  /* it is only cheating if you walk. 0,0 is the hips */
  function runner(g, x, y, t, Q) {
    at(g, x, y, 0.16, 1.05, () => { const a = Math.sin(t * 18), P = (s) => tube(g, [[0, 0, 17], [s * a * 20, 20, 16], [s * a * 32 - Math.abs(a) * 8, 40 - Math.max(0, s * a) * 10, 12]], NIGHT, { w: [2.4, 3.4], ink: BONE }); for (const s of [-1, 1]) { P(s); const fx = s * a * 32 - Math.abs(a) * 8, fy = 42 - Math.max(0, s * a) * 10; dot(g, fx + 5, fy + 2, 14, 8, NIGHT); dot(g, fx + 5, fy + 1, 11, 5, HOT); }
      BT.Hero.sleeve(g, [[4, -36, 15], [-20, -28, 14], [-30, -12 + a * 8, 11]], { w: [2, 5], gap: 6, start: 1, bare: 1 }); dot(g, -31, -9 + a * 8, 8, 8, NIGHT); dot(g, -31.6, -9.6 + a * 8, 5.4, 5.4, BONE); BT.Hero.sleeve(g, [[0, 2, 32], [3, -20, 36], [6, -40, 30]], { w: [2.4, 6], gap: 7, start: 1 });
      dot(g, 13, -63, 25, 25, NIGHT); dot(g, 12, -64, 21, 21, BONE); for (const [d, c] of [[2.4, NIGHT], [0, BLUE]]) blot2(g, [10, -88 - d, -12 - d, -80 - d, -28 - d, -76, -16 - d, -68, -27 - d, -58 + d, -12, -58 + d, -15 - d, -44 + d, 2 + d, -52 + d, 9 + d, -70, 18, -76 + d, 34 + d, -78 + d, 26, -88 - d], c); at(g, 12, -2, -0.06, 0.3, () => BT.Hero.paper(g)); peep(g, 1, { x: 20, y: -64, r: 6.6, look: [-0.9, 0], pupil: 0.44, lid: 0 }, { rim: 1.6 }); dot(g, 23, -50, 4.6, 5.4, NIGHT);
      BT.Hero.sleeve(g, [[6, -36, 15], [26, -36, 14], [40, -52, 11]], { w: [2, 5], gap: 6, start: 1, bare: 1 }); at(g, 50, -74 + a * 3, 0.3 + a * 0.12, 0.44, () => { cut(g, Q.rag, BONE, null); pen(g, '8. C', 0, -18, 44, 0, NIGHT, 'Thick'); }); dot(g, 41, -54, 8, 8, NIGHT); dot(g, 40.4, -54.6, 5.4, 5.4, BONE); });
  }
  /* you close your eyes. It is written on the inside */
  function unlook(g, t, u, q, Q) {
    const shut = smooth(0, 0.2, u), X = S.l - 9; if (shut < 1) { Q.back.draw(g); copier(g, t, Q, { bar: 0, lit: false, gape: 0, shut: 1, look: [0, 0.2], tongue: 0, sly: 1 }); }
    const k = shut; lids(g, 190 * k - 10, 255 * k - 30, 400 - 200 * k, 400 - 140 * k); if (k > 0.96) { g.fillStyle = NIGHT; g.fillRect(X, S.t - 9, 500, 500); }
    if (u < 0.2) return; const c = u - 0.2, z = spring(c, 0, 0.3, 2), fl = c < 0.4 && !q.calm ? (Math.sin(c * 60) > -0.3 ? 1 : 0) : 1, dr = Math.sin(t * 0.8) * 5; if (!fl) return;
    for (const [d, col] of [[7, HOT], [0, GLOW]]) { at(g, dr + d, 156 + d * 0.8 + Math.sin(t * 1.1) * 3, -0.05 + Math.sin(t * 0.7) * 0.02, z, () => { pen(g, '8. C', 0, 0, 124, 0, col, 'Thick'); }); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 0.25, z2 = 15 + (i % 3) * 7; pen(g, 'C', Math.cos(a) * 158, 158 + Math.sin(a) * 88, z2 * Math.min(1, c * 2), Math.sin(t + i) * 0.4, i % 2 ? TEAL : GLOW, 'Thick'); }
    // a lash or two
    for (const e of [-0.9, -0.66, -0.4, 0.4, 0.66, 0.9]) { const x = e * 170, y = 258 - e * e * 34; line(g, [[x, y, 6], [x + e * 9, y + 12, 4.4], [x + e * 24, y + 22, 1]], GLOW); } line(g, [[-172, 222, 1.4], [-90, 252, 5], [0, 262, 7], [90, 252, 5], [172, 222, 1.4]], GLOW);
  }

  // ============================================================ 2 ARM WRESTLING. Seen from the side, like a stage: she sits on a pile of phone books, and the other chair is yours
  const FROST = '#8fd6ff', LIT = '#d9f1f7', LITTLE = { fill: SUN, ink: NIGHT, nail: BONE, hi: BONE }, SORE = { fill: HOT, ink: NIGHT, nail: BONE, hi: BONE }, TOP = 196, GX = -61, GY = 114, HX = -8;
  scene('armwrestle', {
    picks: ['candy', 'thing'], dur: [1.8, 1.8], eye: () => 160,
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = TEAL; g.fillRect(S.l - 20, S.t - 20, 700, 500);
        // lockers, as far as anybody can see them
        for (let i = -7; i < 8; i++) { const x = i * 38 + 10; quad(g, [x, -40, x + 3.4, -40, x + 3.4, 300, x, 300], NIGHT); for (let k = 0; k < 3; k++) quad(g, [x + 12, 56 + k * 9, x + 28, 56 + k * 9, x + 28, 60 + k * 9, x + 12, 60 + k * 9], NIGHT); }
        // one lamp, and what it shows
        quad(g, [-70, -40, 92, -40, 178, 290, -150, 290], FROST); quad(g, [-260, 284, 260, 284, 260, 360, -260, 360], NIGHT); g.fillStyle = FROST; g.beginPath(); g.ellipse(14, 287, 166, 12, 0, 0, TAU); g.fill(); quad(g, [6, -40, 58, -40, 116, 288, -14, 288], LIT); g.fillStyle = LIT; g.beginPath(); g.ellipse(51, 288, 65, 7, 0, 0, TAU); g.fill();
      }, all());
      // ---- her seat: half the town is under her
      Q.books = bake((g) => {
        [[-104, 271, 68, 18, HOT, 'S-Z', BONE], [-99, 255, 60, 17, SUN, 'L-R', NIGHT], [-104, 237, 70, 18, BONE, 'PHONE BOOK', NIGHT], [-100, 219, 62, 19, HOT, 'A-F', BONE]].forEach(([x, y, w, h, c, s, ink], i) => at(g, x + w / 2, y + h / 2, [0.01, -0.02, 0.015, -0.03][i], 1, () => { cut(g, form(`${-w / 2},${-h / 2}! ${w / 2},${-h / 2}! ${w / 2 + 1},${h / 2}! ${-w / 2},${h / 2}!`, { w: [2.2, 4], shade: 2.2 }), c, (g) => quad(g, [-w / 2 - 4, -20, -w / 2 + 6, -20, -w / 2 + 4, 20, -w / 2 - 4, 20], NIGHT)); pen(g, s, 3.4, 0.8, s.length > 5 ? 10.6 : 12, 0, ink, 'Thick'); }));
      }, [-130, 200, -30, 300]);
      Q.table = bake((g) => {
        quad(g, [13, 204, 31, 204, 30, 290, 14, 290], NIGHT); quad(g, [17, 204, 22, 204, 22, 282, 18, 282], TEAL); form('-13,290! -6,281! 49,281! 57,290!', { w: [1.6, 3] }).draw(g, TEAL, NIGHT);
        cut(g, form(`-32,${TOP - 10}! 77,${TOP - 10}! 86,${TOP + 5}! -39,${TOP + 5}!`, { w: [2, 4] }), TEAL); form(`-39,${TOP + 5}! 86,${TOP + 5}! 86,${TOP + 13}! -39,${TOP + 13}!`, { w: [2, 5] }).draw(g, SUN, NIGHT);
      }, [-50, 176, 98, 296]);
      Q.chair = bake((g) => {
        const w = { w: [2.2, 5] }; for (const q of ['47,234! 53,234! 52,284! 47,284!', '82,232! 88,232! 92,284! 86,284!']) form(q, w).draw(g, TEAL, NIGHT);
        form('86,196! 92,198! 91,236! 85,236!', w).draw(g, SUN, NIGHT); cut(g, form('86,172! 98,178! 96,210! 84,205!', w), SUN, (g) => quad(g, [93, 150, 110, 150, 110, 220, 91, 220], NIGHT));
        for (const q of ['41,236! 48,236! 45,291! 38,291!', '86,236! 93,236! 99,291! 92,291!']) form(q, w).draw(g, SUN, NIGHT);
        cut(g, form('36,228! 82,226! 95,234! 94,241! 38,241!', w), SUN, (g) => quad(g, [36, 236.4, 100, 234.6, 100, 250, 36, 250], NIGHT));
      }, [28, 160, 112, 298]);
      Q.arrow = bake((g) => { cut(g, form('-26,-30! 26,-31! 25,0! 37,0! 0,33! -37,1! -25,0!', { w: [2.4, 6] }), HOT); pen(g, 'NEXT', 0, -12, 21, -0.02, BONE, 'Thick'); }, [-48, -40, 50, 48], { zoom: 1.1 });
      // ---- her. The lamp is in front of her, so her dark side is behind
      const back = { shade: 2.4 };
      Q.tail = form('8,5! 18,-10 30,-20 51,-26! 36,-32 24,-32! 32,-42 48,-52! 26,-57 9,-52! 0,-61 -13,-66! -16,-60 -20,-56! -40,-52 -51,-32 -52,-4 -50,26 -44,52 -53,86! -42,82 -36,74! -36,94 -30,116! -22,100 -20,82! -15,90 -7,97! -10,72 -14,48 -18,28 -14,12 -6,8!', { w: [3, 7.4], ...back });
      Q.tailSh = blot('-60,48! -47,58 -42,70 -39,80! -33,70 -31,60! -27,72 -23,80! -18,68 -13,54! 0,130! -60,130!'); Q.tailIn = merge(brush('-7,-2,1 -22,-20,4.8 -34,-10,5 -36,26,1'), brush('-3,-6,1 -16,-32,4.8 -32,-40,4.6 -43,-22,1'), brush('2,-6,1 4,-26,4.8 -4,-46,1'), brush('6,-3,1 16,-22,4.4 28,-26,1'), brush('-8,4,1 -20,4,4.4 -26,28,4 -25,46,1')); Q.tailHi = brush('-22,-49,1 -38,-40,5 -46,-20,1');
      Q.torso = bake((g) => { cut(g, form('-68,156! -84,164 -96,190 -102,221! -72,228 -32,227! -25,212 -32,192 -36,174 -40,157!', { w: [3, 7.4], ...back }), TEAL, (g) => { quad(g, [-130, 140, -88, 140, -95, 240, -130, 240], NIGHT); form('-120,214! -98,217 -70,221 -20,217! -20,240! -120,240!', { w: [2, 3] }).draw(g, BONE, NIGHT); for (let i = 0; i < 10; i++) quad(g, [-96 + i * 7.4, 221, -93 + i * 7.4, 221, -93 + i * 7.4, 240, -96 + i * 7.4, 240], NIGHT); pen(g, 'B', -75, 200, 33, -0.06, BONE, 'Thick'); }); }, [-134, 146, -20, 240]);
      Q.cuff = form('-10,-20 0,-25 10,-20 12,0 10,20 0,25 -10,20 -12,0', { w: [2.2, 5], ...back });
      Q.head = bake((g) => {
        cut(g, form('-42,-10 -36,-34 -10,-47 20,-45 39,-30! 42,-12 45,2 47,16 45,30 37,41 22,45 4,43 -14,38 -33,26 -42,8', { w: [3, 7], ...back }), SUN, (g) => blot('-60,8! -38,22 -20,34 8,48! -60,60!').fill(g, NIGHT));
        cut(g, form('44,-28! 38,-46 8,-57 -28,-53 -50,-33 -55,-8 -48,20! -40,8! -39,-4! -28,-12! -25,-30! -15,-26! -5,-38! 8,-32! 18,-42! 28,-34! 36,-39!', { w: [2.6, 6.4], ...back }), HOT, (g) => { blot('-70,-40! -47,-30 -44,0 -42,40! -70,40!').fill(g, NIGHT); for (const q of [[[-32, -14, 1], [-34, -32, 4.4], [-26, -48, 1]], [[-8, -24, 1], [-13, -38, 4.4], [-18, -50, 1]], [[14, -28, 1], [7, -42, 4], [-6, -52, 1]]]) line(g, q, NIGHT); line(g, [[14, -49, 1], [26, -45, 4.4], [35, -35, 1]], BONE); });
        dot(g, -29, 9, 10, 12, NIGHT); dot(g, -28.4, 8.6, 7, 9, SUN); line(g, [[-32, 4, 1], [-27, 7, 3], [-29, 13, 1]], NIGHT); for (const [w, c] of [[5, NIGHT], [0, HOT]]) line(g, [[-27, -16, 6 + w], [-20, -6, 5 + w], [-21, 4, 3.6 + w], [-17, 10 + w * 0.4, 0.8 + w * 0.6]], c);
        dot(g, -10, 24, 7.4, 5, HOT); for (const [x, y] of [[-15, 17], [-7, 16.6], [41, 11], [38, 14.6]]) dot(g, x, y, 1.8, 1.8, NIGHT);
      }, [-66, -68, 62, 60], { zoom: 1.1 });
      Q.shoe = form('-9,36! 6,35! 16,40 20,46 19,49! -10,49!', { w: [2, 5], ...back });
      // ---- you, seen from the side: what never changes is baked
      const H = BT.Hero, mini = (draw, box) => bake((g) => at(g, 0, 0, 0, 0.42, () => { g.translate(0, 243); draw(g); }), box, { zoom: 1.1 });
      Q.hair = mini((g) => { H.hair(g); g.translate(-8, 0); H.face(g); H.paint(g); line(g, [[1, -228, 1], [-8, -220, 3.6], [2, -217, 1.4]], NIGHT); }, [-64, -56, 64, 30]); Q.fringe = mini((g) => { g.translate(-7, 0); H.fringe(g); }, [-46, -34, 40, 2]); Q.paper = mini((g) => { g.translate(-5, 0); H.paper(g); }, [-58, -84, 56, -14]);
      Q.shirt = form('-14,-72! 13,-72! 21,-46 22,2! -20,2! -20,-40', { w: [2.4, 5.6] }); Q.boot = form('19,-34! -12,-34! -17,-24 -40,-19 -49,-8 -47,-1! 21,-1! 23,-16', { w: [3.4, 8] });
      // ---- the big ones
      Q.bag = form('-28,4 -26,-12 -12,-19 -6,-25! 6,-25! 12,-19 27,-11 29,4 16,13 -14,14', { w: [2.4, 6] });
      Q.kids = [0, 1, 2, 3].map((k) => bake((g) => kid(g, Q, k), [-66, -66, 62, 236]));
      // the same three after they have seen it happen once more: both hands behind their backs
      Q.shy = [0, 1, 2].map((k) => bake((g) => kid(g, Q, k, true), [-66, -66, 62, 236]));
    },
    draw(g, t, q, Q) {
      const u = q.u, on = q.pick >= 0, won = on && q.won, slam = won ? 0.8 : 0.4, hit = on && u >= slam, lost = hit && !won, came = on ? outCubic(part(u, 0, 0.16)) : 0, held = on && u > 0.12 && !hit, strain = on && !hit ? smooth(0.16, 0.24, u) : 0, off = (q.off || 0) * (q.off || 0), gone = on ? came * (1 - off) : 0, after = lost ? smooth(slam, slam + 0.22, u) : hit ? smooth(slam + 0.1, slam + 0.5, u) : 0;
      /* the camera. A narrow window shows less, so it stands further back there. It comes closer while they wrestle, and lets go when somebody flies */
      const thin = 1 - clamp((q.half - 122) / 60), cam = [[0.97, 0.77, 21, -2], [1.02, 0.76, 10, 6], won ? [0.98, 0.76, 11, 6] : [0.88, 0.7, 27, 51]].map(([a, b, c, d]) => [lerp(a, b, thin), lerp(c, d, thin)]), [zoom, cx] = [0, 1].map((i) => lerp(lerp(lerp(cam[0][i], cam[1][i], came), cam[2][i], after), cam[0][i], off)), low = 288 + thin * 14 + gone * (1 - after) * (1 - thin) * 12;
      /* she beckons: all four fingers, twice. And while she does she looks at you */
      const c = q.clock % 5.6, come = on ? 0 : Math.max(0, Math.sin(part(c, 3, 4.2) * TAU * 2 - 1.57) * 0.5 + 0.5) * (c > 3 && c < 4.2 ? 1 : 0), call = on ? 0 : smooth(2.7, 2.9, c) * (1 - smooth(4.6, 4.8, c));
      /* what has become of the two hands: up in the middle, or down on the table. When you win hers stays down there: it is the first thing one has to see. She looks at it, and then at you */
      const over = won ? track(u, [[0.2, 0], [0.4, 0.14], [0.56, -0.1], [0.7, 0.3], [slam, 1]]) : track(u, [[0.2, 0], [0.34, -0.04], [slam, 1]]), shake = strain && !q.calm ? Math.sin(t * 60) * 1.5 : 0, admire = won ? smooth(1.0, 1.1, u) * (1 - smooth(1.36, 1.46, u)) : 0, say = won ? smooth(1.4, 1.52, u) : 0;
      at(g, 0, -21, 0, 1, () => Q.back.draw(g, 0, 21), 1 + thin * 0.05);
      g.save(); g.translate(0, low); g.scale(zoom, zoom); g.translate(-cx, -288); quake(g, t, hit ? 1.4 * (1 - part(u, slam, slam + 0.45)) : strain * 0.25);
      for (let i = 0; i < 4; i++) { const x = lerp(128, 112, thin) + [0, 52, 104, 158][i] + gone * (lost ? 78 : 60), y = [82, 70, 92, 66][i], z = [1, 1.08, 1.06, 1.2][i]; if (x - 48 * z > q.half / zoom + cx) break; const fear = lost ? (0.6 + 0.4 * Math.sin(part(u, slam, slam + 0.5) * Math.PI)) * (1 - off) : 0; at(g, x, y + 206 * z + Math.sin(t * 1.5 + i) * 1.2, fear * 0.13, z, () => { g.translate(0, -206); (lost && !(off > 0.4) && Q.shy[i] || Q.kids[i]).draw(g); worry(g, t, i, { look: lost ? [-0.7, 0.8] : [-0.85, call && i !== 1 ? 0.2 : 0.4], shut: lost && u < slam + 0.3, gasp: hit, sore: !lost }); }); }
      if (came < 1 || off) { const b = Math.abs(Math.sin(t * 2.6)) * 7 + (on ? Math.max(came - off, 0) * 190 : 0), x = lerp(64, 66, thin), y = lerp(56, 22, thin) - b; for (const s of [-1, 1]) line(g, [[x + s * 16, -200, 3], [x + s * 16, y - 26, 3]], NIGHT); at(g, x, y, 0, 0.9, () => Q.arrow.draw(g)); }
      const down = lost ? off * 220 : 0, slide = lerp(lerp(22, 5, thin), 35, gone);
      if (lost) fallen(g, t, u - slam, q, Q, down); if (!lost || off) at(g, slide, lost ? (1 - off) * 150 : 0, 0, 1, () => Q.chair.draw(g));
      const seat = 35 + (1 - came) * 170 + (hit && !lost ? off * 170 : 0), mine = { x: seat, lean: won ? over * -0.03 : strain * 0.07, joy: won && hit ? 1 : 0, effort: strain }; if (on && !lost) you.legs(g, t, Q, mine);
      at(g, HX, 0, 0, 1, () => { sleeve(g, t, Q, won && hit ? 14 * Math.sin((u - slam) * 9) * (1 - part(u, slam, slam + 0.7)) : 0); Q.books.draw(g);
        girl(g, t, Q, { look: admire > 0.4 ? [0.66, 0.62] : say || (on && hit) ? [say ? 0.05 : 0.5, say ? 0.12 : 0.3] : call > 0.5 || on ? [on ? 0.7 : 0.02, 0.1] : q.see(GX + HX + 14, GY, [0.62, 0.1]), wide: say, joy: say, small: Math.max(admire, won && hit ? 1 - say : 0), fly: won ? track(u, [[slam - 0.06, 0], [slam + 0.08, 0.7], [slam + 0.3, 0.5], [slam + 0.6, -0.1], [slam + 0.8, 0]]) : 0, jerk: won && hit ? 1 - outCubic(part(u, slam, slam + 0.4)) : won ? over * 0.4 : 0 }); }); Q.table.draw(g);
      const C = [lerp(16, 30, over) + shake, lerp(120, 172, over)], flat = won && over > 0.62;
      if (lost ? q.pick === 0 : over > 0.5 && !hit) stake(g, t, u, q, Q, on, won, hit, slam);
      if (on && !lost) { if (hit && u > slam + 0.24) you.cheer(g, t, seat, part(u, slam + 0.24, slam + 0.44)); else you.arm(g, flat ? [58, 172] : [C[0] + 34, C[1] + 41], seat); you.body(g, t, q, Q, mine); }
      if (held && !flat) { arm(g, Q, [C[0] - 8, C[1] + 15], 3); clasp(g, C[0], C[1], over * 0.4); }
      else if (won && (flat || hit) && !off) { arm(g, Q, [0, 194], 0, 1); beaten(g, -2, 194, t, admire); if (u < slam + 0.24) press(g, 30, 184); }
      else if (lost && off < 0.5) { arm(g, Q, [6, 192], 0, 1); laid(g, 5, 192); }
      else { const a = 0.32 + Math.sin(t * 1.2) * 0.03, x = HX - 1 + Math.sin(a) * 42, y = TOP - 4 - Math.cos(a) * 42; arm(g, Q, [x + 4, y - 11], 3); at(g, x + 10, y - 24, a - 0.24, 0.9, () => hers(g, 1 - come * 0.75, t)); }
      if (won ? hit || over <= 0.5 : !lost || q.pick) stake(g, t, u, q, Q, on, won, hit, slam);
      if (strain) for (let i = 0; i < 4; i++) { const k = (t * 2.2 + i * 0.25) % 1, a = -2.5 + i * 0.62; drip(g, 116 + Math.cos(a) * (46 + k * 26), 108 + Math.sin(a) * (44 + k * 26), 5 * (1 - k), a, BONE, NIGHT); }
      if (hit && u < slam + 0.09 && !q.calm) bang(g, 34, 176, 74, 5, BONE, NIGHT, 12);
      if (lost) paperhat(g, t, u - slam, Q, down);
      g.restore();
    },
  });
  /* what it is about. It lies on the table between the two elbows as long as nobody has it. Then it is on your side, or in her sweater */
  function stake(g, t, u, q, Q, on, won, hit, slam) {
    if (!on) return; const a = outCubic(part(u, 0.04, 0.2)), id = q.item || q.give, off = (q.off || 0) * (q.off || 0) * 200;
    if (q.pick === 0) { const P = [[23, 195], [41, 195], [32, 181]]; if (!hit) P.forEach(([x, y], i) => sweet(g, x, lerp(y - 210, y, part(a, i * 0.12, 0.76 + i * 0.12)), 8.4, i)); else if (won) [[61, 195], [75, 195], [89, 195], [68, 182], [82, 182], [75, 169]].forEach(([x, y], i) => { const k = part(u, slam + 0.2 + i * 0.07, slam + 0.46 + i * 0.07); if (k > 0) sweet(g, lerp(12, x, k * k), y - (1 - k * k) * 230 + off, 7.4, i + k * 6); }); else P.forEach(([x, y], i) => { const k = part(u, slam, slam + 0.34); if (k < 1) sweet(g, lerp(x, -62, k), y - Math.sin(k * Math.PI) * 14, 8.4 * (1 - k * 0.3), i + k * 6); }); return; }
    if (!hit) { thing(g, id, 32, lerp(-20, 184, a), 38, t); return; }
    if (won) { const k = spring(u, slam + 0.2, 0.3, 2.6), sq = 1 + Math.sin(u * 30) * 0.24 * (1 - part(u, slam, slam + 0.5)); if (k > 0.02) at(g, 20, 53 + Math.sin(t * 1.7) * 2 - off * 1.4, 0, 1, () => { at(g, 0, 0, q.calm ? 0 : t * 0.3, k, () => bang(g, 0, 0, 34, 21, BONE)); g.scale(sq, 2 - sq); thing(g, id, 0, 0, 54 * k, t, Math.sin(t * 1.4) * 0.06); }); return; }
    at(g, 65, 195 + off, 0.02, 1, () => { const k = spring(u, slam, 0.24, 2); g.scale(1.1, 0.34 + (1 - k) * 0.5); thing(g, id, 0, 0, 38, t); });
  }
  /* a hand that lies on something, seen from the back: the arm comes from the right */
  const mitt = (g, x, y) => { tube(g, [[x, y, 13], [x - 10, y, 15]], BONE, { w: [1.6, 4], ink: NIGHT }); for (let i = 2; i >= 0; i--) tube(g, [[x - 8 - i * 1.4, y - 5 + i * 5, 6.4], [x - 17 - i, y - 2 + i * 5, 6]], BONE, { w: [1.3, 3.4], ink: NIGHT, root: 5 }); };
  /* you on the other chair: from the side, but the face is the one everybody knows. o: x how far away still, lean, joy, effort 0..1 */
  const PANTS = '#0b1470', you = {
    legs(g, t, Q, o) { for (const s of [1, -1]) { const x = 72 + o.x + s * 5, d = s > 0 ? 6 : 0; tube(g, [[x + 6, 222, 24], [x - 24 - d, 222, 23], [x - 29 - d, 240, 20], [x - 27 - d, 274, 16]], PANTS, { w: [2, 5], ink: NIGHT }); at(g, x - 29 - d, 290, 0, 0.42, () => { Q.boot.draw(g, BT.Hero.WHITE, NIGHT); line(g, [[-50, -10, 5], [24, -10, 5]], NIGHT); }); } },
    // the right one is on the far side: elbow on the table, and up. w: where the wrist is
    arm(g, w, x) { const d = x - 35; BT.Hero.sleeve(g, [[72 + x, 174, 20], [41 + x - d * 0.3, 190, 20], [lerp(72, w[0], 0.5) + 2 + d * 0.5, lerp(188, w[1], 0.5), 19], [w[0] + d * 0.3, w[1], 17]], { w: [2, 5], gap: 7, start: 0, bare: true }); },
    // and when it has won it goes up
    cheer(g, t, x, k) { const y = lerp(170, 128, outCubic(k)) + Math.sin(t * 6) * 2; BT.Hero.sleeve(g, [[70 + x, 174, 20], [30 + x, 180, 20], [14 + x, lerp(180, y, 0.6), 18], [6 + x, y, 16]], { w: [2, 5], gap: 7, start: 0, bare: true }); at(g, 6 + x, y + 2, -0.16, -0.42, () => F.hand(g, { curl: [1, 1, 1, 1], spread: 0.3, thumb: 0.6, tuck: 0.5, lean: 0 }, PALE, { shade: false }), 0.42); },
    body(g, t, q, Q, o) {
      const X = 80 + o.x, br = Math.sin(t * 1.7) * 0.8, stripes = (g) => { for (let y = -61; y < 4; y += 11) line(g, [[-26, y, 5], [0, y + 3, 5.4], [26, y, 5]], BLUE); quad(g, [10, -80, 40, -80, 40, 10, 14, 10], NIGHT); };
      at(g, X, 230, o.lean, 1, () => { cut(g, Q.shirt, BT.Hero.WHITE, stripes); line(g, [[11, -70, 7], [-2, -40, 7.4], [-18, -12, 7]], NIGHT); line(g, [[11, -70, 4], [-2, -40, 4.4], [-18, -12, 4]], BLUE); });
      // the left one is on this side and has nothing to do but hold on to a knee
      mitt(g, X - 14, 217); BT.Hero.sleeve(g, [[X + 5, 178, 20], [X + 10, 202, 19], [X - 13, 216, 15]], { w: [2, 5], gap: 7, start: 0 });
      at(g, X - 2 + o.lean * 94, 136 + br - o.joy * 3, o.lean * 2 + o.effort * -0.05, 1, () => { Q.hair.draw(g); at(g, 0, 0, 0, 0.42, () => { g.translate(-13, 243); BT.Hero.look(g, { look: o.joy ? { x: -0.3, y: 0 } : { x: -0.8, y: 0.1 }, blink: o.effort * 0.2 + blink(t, 3.7, 1.2) * (1 - o.effort * 0.2) }); if (o.joy) BT.Hero.grin(g, 0.6); else if (o.effort > 0.3) { for (const s of [-1, 1]) line(g, [[2 + s * 10, -262, 5], [s * 34, -270, 9], [s * 52, -266, 3]], NIGHT); quad(g, [-25, -216, 23, -216, 21, -196, -23, -196], NIGHT); quad(g, [-20, -212, 18, -212, 17, -200, -19, -200], BONE); for (const x of [-10, 0, 9]) quad(g, [x - 1.6, -214, x + 1.6, -214, x + 1.6, -198, x - 1.6, -198], NIGHT); } else line(g, [[-14, -206, 1.4], [0, -209, 6], [14, -205, 1.4]], NIGHT); }); Q.fringe.draw(g); Q.paper.draw(g, 0, o.joy * -2); });
    },
  };
  const PALE = { fill: BONE, ink: NIGHT, nail: BONE, hi: BONE };
  /* it was very fast. The chair has gone over backwards with you on it: its feet are under the table, and yours are in the air. k: seconds since. Everything has its own place, nothing lies on anything else */
  function fallen(g, t, k, q, Q, down) {
    const f = part(k, 0, 0.26), tip = f * f, thud = Math.sin(part(k, 0.26, 0.5) * Math.PI) * 0.07, a = (Math.PI / 2) * tip - thud, land = spring(k, 0.26, 0.3, 2.4) * (k > 0.26 ? 1 : 0), px = lerp(127, 27, tip);
    // the arm that lost is the far one, so it is behind everything
    if (land) { const y = lerp(250, 208, land) + down, th = 1 + Math.max(0, Math.sin(t * 5)) * 0.06; BT.Hero.sleeve(g, [[156, 256 + down, 20], [162, lerp(254, 230, land) + down, 19], [167, y, 16]], { w: [2, 5], gap: 7, start: 0 }); at(g, 167, y, 0.24 + Math.sin(t * 2.2) * 0.05, -0.5 * th * land, () => F.hand(g, { curl: [0.06, 0.02, 0.06, 0.1], spread: 1.25, thumb: -0.9, tuck: 0.1, lean: 0 }, SORE, { shade: false, slim: 1.3, long: 0.8 }), 0.5 * th * land); throb(g, t, 172, 177 + down, 1.1, 0.1); }
    at(g, px, 291 + down, a, 1, () => { g.translate(-96, -291); Q.chair.draw(g);
      at(g, 71, 220, 0, 1, () => cut(g, Q.shirt, BT.Hero.WHITE, (g) => { for (let y = -61; y < 4; y += 11) line(g, [[-26, y, 5], [0, y + 3, 5.4], [26, y, 5]], BLUE); quad(g, [10, -80, 40, -80, 40, 10, 14, 10], NIGHT); }));
      form0(Q, 'post', '87,168! 98,170! 95,238! 86,238!').draw(g, SUN, NIGHT); at(g, 73, 142, 0, 1, () => { Q.hair.draw(g); at(g, 0, 0, 0, 0.42, () => { g.translate(-13, 243); for (const x of [-28, 29]) { line(g, [[x - 13, -256, 6], [x + 13, -230, 6]], NIGHT, 20); line(g, [[x - 13, -256, 6], [x + 13, -230, 6]], NIGHT); line(g, [[x + 13, -256, 6], [x - 13, -230, 6]], NIGHT); } dot(g, 2, -205, 17, 8, NIGHT); dot(g, 9, -198, 8, 11, NIGHT); dot(g, 9, -200, 5, 9, HOT); form0(Q, 'crown', '-88,-284! -80,-316 -44,-336 0,-341 44,-336 80,-316 88,-284! 0,-262').draw(g, BLUE, NIGHT); }); Q.fringe.draw(g); });
    });
    // the legs go on when the rest has stopped
    const hx = lerp(140, 107, tip), hy = lerp(222, 256, tip) + down; for (const s of [1, -1]) { const b = lerp(-1.5, s > 0 ? 0.11 : -0.12, outCubic(part(k, 0.04, 0.34))) + Math.sin(t * 5 + s) * 0.05 * land; at(g, hx + (s > 0 ? 8 : 0), hy, b, 1, () => { tube(g, [[0, 4, 25], [s * 2, -44, 22], [0, -92, 17]], PANTS, { w: [2, 5], ink: NIGHT }); at(g, 0, -110, Math.PI, 0.42, () => { Q.boot.draw(g, BT.Hero.WHITE, NIGHT); line(g, [[-50, -10, 5], [24, -10, 5]], NIGHT); }); }); }
  }
  /* the hat takes its time. It hangs up there like a leaf that has not heard yet */
  function paperhat(g, t, k, Q, down) { const up = outCubic(part(k, 0, 0.3)), f = smooth(0.3, 1.2, k); at(g, lerp(108, 126, up) + Math.sin(t * 1.5) * 10 * f, lerp(lerp(96, 28, up), 84, f) + Math.cos(t * 3) * 3 * f - down * 1.2, lerp(up * 0.7, 0.05, f) + Math.cos(t * 1.5) * 0.16 * f, 0.9, () => Q.paper.draw(g)); }
  /* it hurts, and one can see where */
  const throb = (g, t, x, y, z, lean = 0) => { const k = 0.5 + 0.5 * Math.sin(t * 5); for (const a of [-2.3 + lean, -1.6 + lean, -0.9 + lean]) line(g, [[x + Math.cos(a) * (24 + k * 3) * z, y + Math.sin(a) * (24 + k * 3) * z, 1.4], [x + Math.cos(a) * (30 + k * 4) * z, y + Math.sin(a) * (30 + k * 4) * z, 4.4], [x + Math.cos(a) * (36 + k * 6) * z, y + Math.sin(a) * (36 + k * 6) * z, 1]], HOT); };
  /* her right hand from the back, the way one offers it for this: thumb up, and the four fingers bent away from us, one above the other. open 1: there is room for a hand in it, 0: it has got one. 0,0 is the middle, the wrist is at -13,36 */
  const OPEN = [[[4, -14, 12], [19, -28, 11.4], [35, -27, 9.4]], [[8, -5, 12.4], [27, -16, 12], [43, -12, 9.6]], [[8, 5, 12], [27, -3, 11.4], [41, 3, 9.2]], [[4, 14, 11], [20, 9, 10], [32, 15, 8]]], SHUT = [[[4, -15, 12.4], [21, -19, 12.6], [33, -12, 11]], [[8, -5, 12.6], [25, -8, 13], [37, -1, 11]], [[8, 5, 12.4], [24, 3, 12.4], [35, 9, 10.6]], [[4, 14, 11], [18, 13, 11], [28, 18, 9.4]]];
  function hers(g, open, t) {
    const w = { w: [2.2, 5], ink: NIGHT };
    tube(g, [[-13, 36, 13], [-11, 24, 17.6], [-8, 15, 25], [-4, 6, 33], [-1, -6, 32]], SUN, { ...w, root: 12, blunt: 0.6 });
    for (let i = 3; i >= 0; i--) { const v = open * (1 - 0.06 * Math.max(0, Math.sin(t * 3 - i * 0.6))); tube(g, SHUT[i].map((p, n) => p.map((a, m) => lerp(a, OPEN[i][n][m], v))), SUN, { ...w, w: [1.8, 4.4], root: 15 }); }
    tube(g, [[-12, -2, 15], [lerp(-11, -15, open), lerp(-24, -25, open), 13], [lerp(8, -8, open), lerp(-37, -44, open), 10.6]], SUN, { ...w, root: 12 });
  }
  /* two right hands holding each other, seen from her right side (tried out by two people at a table). She sits on the left, so the back of her hand is towards us: her thumb is on the left, next to her, and her four
     fingers go to the right, round the edge of your hand and away from us. Yours is behind hers, palm to us, and does the same the other way round: four fingers come round the edge on the left, below her thumb, and
     their tips lie across the back of her hand. The two thumbs cross on top, and hers is the one in front. 0,0 is the middle of it, your wrist is at 34,41 */
  function clasp(g, x, y, lean) {
    at(g, x, y, lean, 1, () => { const w = { w: [2.2, 5], ink: NIGHT };
      tube(g, [[34, 43, 15], [28, 24, 20], [16, 4, 30], [9, -10, 26]], BONE, { ...w, blunt: 0.7 }); tube(g, [[20, -8, 15], [11, -30, 13], [-9, -41, 10.6]], BONE, w);
      hers(g, 0, 0);
      for (let i = 3; i >= 0; i--) { const b = -6 + i * 9; tube(g, [[-26 + i * 1.2, b + 2, 9.6], [-16, b - 0.6, 10.6], [-6 - [1, 0, 1, 4][i], b + 2.4, 9]], BONE, { ...w, w: [1.8, 4.4], round: 1 }); } });
  }
  /* hers is down: it lies there on its back with the palm up, and does not know what to do with that. x, y: the wrist */
  function beaten(g, x, y, t, look) { at(g, x, y, Math.PI / 2 - 0.04, -0.36, () => F.hand(g, { curl: [0.16, 0.24, 0.3, 0.36].map((v, i) => v + Math.max(0, Math.sin(t * 7 - i * 0.7)) * look * 0.2), spread: 0.9, thumb: -0.8, tuck: 0.3, lean: 0 }, LITTLE, { shade: false }), 0.42); }
  /* and yours is on top of it */
  function press(g, x, y) { const w = { w: [2, 4.6], ink: NIGHT }; tube(g, [[x + 26, y - 12, 16], [x + 14, y - 6, 22], [x - 2, y - 2, 26]], BONE, w); for (let i = 3; i >= 0; i--) { const X = x - 12 + i * 8; tube(g, [[X + 1, y - 4, 9.4], [X - 1, y + 9, 9.8], [X, y + 18 - (i ? 0 : 2), 8]], BONE, { ...w, w: [1.7, 4.2], root: 9 }); } }
  /* hers when it has won: flat on the table with the back up, so the thumb is on the far side */
  function laid(g, x, y) { at(g, x, y, Math.PI / 2, 0.36, () => F.hand(g, { curl: [0.04, 0.02, 0.05, 0.1], spread: 0.7, thumb: -0.7, tuck: 0.2, lean: 0 }, LITTLE, { back: true, shade: false }), 0.42); }
  /* Brick's little sister. o: look, wide 0..1 her eyes, joy 0..1 the big grin, small 0..1 no grin at all, fly: where the ponytail is, jerk 0..1 pulled down by her arm */
  function girl(g, t, Q, o) {
    const br = Math.sin(t * 1.7), rx = GX - 27, ry = GY - 47 + br, sway = Math.sin(t * 1.3) * 0.07;
    at(g, rx + o.jerk * 8, ry + o.jerk * 6, sway * 0.6 + o.fly, 1, () => { const w = (x, y, p) => { const a = Math.hypot(x, y) / 90 * (sway * 1.6 + o.fly * 0.3), c = Math.cos(a), s = Math.sin(a); p[0] = x * c - y * s; p[1] = x * s + y * c; }; Q.tail.draw(g, HOT, NIGHT, w); Q.tail.within(g, (g) => { Q.tailSh.fill(g, NIGHT, w); Q.tailIn.fill(g, NIGHT, w); Q.tailHi.fill(g, BONE, w); }, w); });
    // heels
    for (const s of [1, -1]) { const a = Math.sin(t * 7 + (s > 0 ? 0 : 1.7)) * 0.16 + 0.1; at(g, -22 + (s > 0 ? 8 : 0), 220, a, 1, () => { tube(g, [[-8, -2, 15], [0, 0, 16], [1, 18, 13], [0, 34, 11]], SUN, { w: [2, 5], ink: NIGHT, shade: 2.4, round: 1 }); quad(g, [-7, 26, 8, 26, 8, 37, -7, 37], NIGHT); quad(g, [-5, 28, 6, 28, 6, 36, -5, 36], BONE); Q.shoe.draw(g, HOT, NIGHT); quad(g, [-9, 46, 19, 46, 19, 49, -9, 49], BONE); if (s < 0) at(g, 3, 5, 0.4, 1, () => plaster(g, 9, 4)); }); }
    quad(g, [-65, 146, -42, 146, -40, 166, -69, 166], NIGHT); Q.torso.draw(g);
    at(g, GX + o.jerk * 7, GY + br + o.jerk * 6, -0.06 + Math.sin(t * 0.9) * 0.015 + o.jerk * 0.16 - o.joy * 0.03, 1, () => { Q.head.draw(g); at(g, -29, -46, -0.62, 1, () => { form0(Q, 'band', '-16,0 -14,-7 -8,-6! -4,-10 2,-6! 7,-9 12,-5! 17,-4 16,3 11,4! 7,9 1,6! -4,10 -9,5! -15,6').draw(g, FROST, NIGHT); for (const x of [-7, 2, 10]) line(g, [[x, -4, 1], [x + 1, 0, 3], [x, 3, 1]], NIGHT); });
      const up = Math.max(o.wide, o.small * 0.7) * 5, lid = blink(t, 4.3, 0.8) * (1 - o.wide);
      for (const s of [-1, 1]) peep(g, s, { x: s < 0 ? 1.4 : 32, y: s < 0 ? -2 : -3, r: (s < 0 ? 15.8 : 13.2) + o.wide * 1.2, look: o.look, pupil: 0.58 + o.wide * 0.05, lid }, { lid: SUN, rim: 2.8 }); if (o.wide > 0.5) for (const [x, y] of [[8, 5], [37, 4]]) dot(g, x + o.look[0] * 5, y + o.look[1] * 5, 2.4, 2.4, BONE);
      line(g, [[-9, -23 - up * 0.8, 1.4], [1, -28 - up * 0.8, 4.4], [12, -24 - up * 0.8, 1.8]], NIGHT); line(g, [[26, -23 - up * 0.8, 1.8], [34, -30 - up * 0.6, 4.4], [42, -27, 1.4]], NIGHT); for (const [x, y, X, Y] of [[-9, -14, -14, -21], [-13, -9, -21, -14], [-15, -3, -23, -5]]) line(g, [[x, y, 4.4], [(x + X) / 2 - 0.6, (y + Y) / 2 + 0.6, 3.6], [X, Y, 1]], NIGHT);
      line(g, [[21, 11, 1], [28, 13.6, 4], [22, 17.4, 1.4]], NIGHT);
      // a grin with a gap in it. The bigger it gets, the more of the tongue there is
      if (o.small > 0.4) { dot(g, 26, 27, 6, 5, NIGHT); } else { const j = o.joy * 5; g.fillStyle = NIGHT; g.beginPath(); g.moveTo(1 - j, 19 - j * 0.6); g.quadraticCurveTo(22, 25, 42, 15); g.quadraticCurveTo(43, 31 + j, 26, 33 + j); g.quadraticCurveTo(6 - j, 33 + j, 1 - j, 19 - j * 0.6); g.fill(); g.save(); g.clip(); quad(g, [-8, 8, 44, 8, 44, 21, 26, 26, -8, 25], BONE); for (const x of [9, 33]) quad(g, [x, 8, x + 2, 8, x + 2, 30, x, 30], NIGHT); quad(g, [17, 8, 26, 8, 26, 30, 17, 30], NIGHT); dot(g, 25, 33 + j * 0.8, 10, 4 + j * 0.3, HOT); g.restore(); line(g, [[-3 - j, 15 - j * 0.6, 1], [0 - j, 19 - j * 0.6, 3.6], [1 - j, 23 - j * 0.6, 1]], NIGHT); }
      at(g, 25, 41 + o.joy * 2, -0.3, 1, () => plaster(g, 8.4, 3.6));
    });
  }
  /* the left arm is behind her back. It ends somewhere in there, and the sleeve goes on without it */
  function sleeve(g, t, Q, swing) {
    const w = Math.sin(t * 1.9) * 5 + swing, k = (x, y, p) => { const d = Math.max(0, y - 180) / 86; p[0] = x + w * d * d; p[1] = y; }, f = form0(Q, 'empty', '-84,166! -98,172 -107,190 -110,214 -112,250! -118,268! -96,271! -95,252! -90,220 -80,196!'); f.draw(g, TEAL, NIGHT, k); f.within(g, (g) => { quad(g, [-124, 247, -88, 251, -88, 255, -124, 251], NIGHT); quad(g, [-124, 250, -88, 254, -88, 280, -124, 280], BONE); for (const x of [-113, -107, -101]) quad(g, [x, 252, x + 2.8, 252.4, x + 2.4, 276, x - 0.6, 276], NIGHT); line(g, [[-104, 196, 1], [-101, 214, 4], [-103, 236, 1]], NIGHT); }, k);
  }
  const form0 = (Q, id, str) => Q[id] || (Q[id] = form(str, { w: [2, 4.6], shade: 2.2 }));
  const plaster = (g, w, h) => { quad(g, [-w - 2, -h - 2, w + 2, -h - 2, w + 2, h + 2, -w - 2, h + 2], NIGHT); quad(g, [-w, -h, w, -h, w, h, -w, h], BONE); quad(g, [-w * 0.36, -h, w * 0.36, -h, w * 0.36, h, -w * 0.36, h], HOT); };
  /* the right arm: a sleeve rolled up as far as it goes, and what comes out of it. The hand is somebody else's business: they all begin at the wrist. w [x, y]: the wrist */
  function arm(g, Q, w, bend = 0, down = 0) {
    const ex = HX - 1, ey = TOP - 4;
    tube(g, down ? [[-50, 184, 15], [-32, 189, 16], [-14, 192, 17], [w[0], w[1], 16]] : [[-46, 184, 15], [-26, 193, 15], [ex - 2, ey - 3, 17], [lerp(ex, w[0], 0.45) + bend, lerp(ey, w[1], 0.45), 17], [w[0], w[1], 16.4]], SUN, { w: [2.4, 5.6], ink: NIGHT, shade: 2.4, blunt: 0.3 });
    at(g, HX, 0, 0, 1, () => { tube(g, [[-64, 172, 33], [-50, 179, 35], [-38, 185, 35]], TEAL, { w: [2.6, 6], ink: NIGHT, shade: 2.4, blunt: 0.3, root: 22 }); at(g, -33, 188, 0.44, 0.9, () => cut(g, Q.cuff, TEAL, (g) => { for (const x of [-5, 2]) line(g, [[x + 3, -26, 3], [x - 1.4, 0, 3.4], [x + 3, 26, 3]], NIGHT); })); });
  }
  function icebag(g, Q, x, y, z, turn) { at(g, x, y, turn, z, () => { cut(g, Q.bag, FROST, (g) => { quad(g, [14, -40, 50, -40, 50, 40, 6, 40], NIGHT); for (const [a, b, r] of [[-14, -4, 0.2], [-2, 2, -0.3], [-10, 7, 0.5]]) at(g, a, b, r, 1, () => { quad(g, [-6, -5, 5, -6, 6, 4, -5, 6], NIGHT); quad(g, [-4, -3.4, 3.4, -4, 4, 2.4, -3.4, 4], BONE); }); }); dot(g, 0, -25, 11, 5.4, NIGHT); dot(g, -0.6, -25.6, 8, 3, HOT); }); }
  /* one of the big ones, all of him that does not move. 0,0 the middle of his face, his feet are 210 below */
  function kid(g, Q, k, shy) {
    const skin = [BONE, SUN, BONE, SUN][k], shirt = [TEAL, BONE, SUN, TEAL][k], arm = [BONE, BONE, SUN, TEAL][k], dark = (x) => (g) => quad(g, [x, -80, 90, -80, 90, 260, x - 8, 260], NIGHT);
    for (const s of [1, -1]) { tube(g, [[4 + s * 13, 112, 24], [4 + s * 14, 160, 22], [3 + s * 14, 198, 20]], NIGHT, { w: [1, 2], ink: NIGHT }); at(g, 2 + s * 14, 212, 0, 1, () => form('-20,0! -18,-9 -4,-14 10,-14! 12,0!', { w: [2, 4] }).draw(g, BONE, NIGHT)); }
    cut(g, form('-14,28! -30,34 -38,58 -36,124! 42,124! 46,62 38,36 18,28!', { w: [2.6, 6.4] }), shirt, dark(22));
    tube(g, [[2, 14, 24], [2, 32, 26]], skin, { w: [2, 5], ink: NIGHT, blunt: 0.4 });
    const H = ['-30,-28! 26,-30! 30,-8 28,16 12,29 -14,28 -30,16 -35,2', '-29,-20 0,-32 28,-22 33,2 26,24 2,32 -22,26 -34,6', '-26,-30! 22,-30! 26,0 22,24 4,34 -14,31 -28,16 -32,0', '-31,-26 -4,-34 28,-28 33,0 30,26! 0,31 -24,28! -35,4'][k];
    if (k === 2) blot('-30,-34 0,-46 34,-34 44,0 46,40 30,48 20,20 -20,-20').fill(g, NIGHT);
    cut(g, form(H, { w: [2.6, 6.4] }), skin, dark(17));
    if (k === 0) blot('-34,-22! -36,-44! 34,-48! 35,0! 20,2! 18,-18!').fill(g, NIGHT); if (k === 1) { cut(g, form('-33,-12! -30,-34 0,-46 30,-36 37,-8! 0,-16', { w: [2.4, 5.6] }), HOT, dark(16)); line(g, [[-33, -13, 6], [0, -17, 8], [36, -10, 6]], NIGHT); } if (k === 2) blot('-34,-14! -28,-42 4,-46 34,-34 38,10! 22,4 20,-16 -4,-20 -16,-28! -20,-16').fill(g, NIGHT); if (k === 3) for (const [x, y, r] of [[-26, -30, 13], [-8, -40, 15], [12, -40, 15], [29, -28, 14], [35, -10, 12]]) dot(g, x, y, r, r, NIGHT);
    if (shy) { tube(g, [[36, 58, 27], [47, 92, 26], [34, 116, 22]], arm, { w: [2.4, 6], ink: NIGHT, blunt: 0.2, inside: (g, s, N) => F.combed(g, s, N, 0.1, NIGHT, 5) }); return; }
    // the right one is the one that hurts: palm to us, thumb towards him. The left one holds the ice on it
    tube(g, [[4, 104, 24], [-14, 104, 24], [-22, 92, 21]], arm, { w: [2.2, 5], ink: NIGHT, blunt: 0.3, round: 1 }); at(g, -24, 90, -0.06, -0.52, () => F.hand(g, { curl: [0.06, 0.02, 0.06, 0.1], spread: 1.25, thumb: -0.9, tuck: 0.1, lean: 0 }, SORE, { shade: false, slim: 1.3, long: 0.8 }), 0.52);
    icebag(g, Q, -26, 82, 0.6, -0.1); 
    tube(g, [[36, 58, 27], [42, 96, 26], [8, 92, 21]], arm, { w: [2.4, 6], ink: NIGHT, blunt: 0.4, inside: (g, s, N) => F.combed(g, s, N, 0.1, NIGHT, 5) }); tube(g, [[14, 92, 20], [4, 90, 17], [-6, 87, 19]], skin, { w: [2, 4.4], ink: NIGHT, root: 9 }); for (let i = 3; i >= 0; i--) tube(g, [[-4, 79 + i * 5, 8], [-14, 76 + i * 5.4, 7.6], [-22 + Math.abs(i - 1) * 2, 77 + i * 5.6, 6]], skin, { w: [1.4, 3.4], ink: NIGHT, root: 6 });
  }
  /* and what does: the eyes and the mouth */
  function worry(g, t, i, o) {
    for (const s of [-1, 1]) { const x = s < 0 ? -20 : 4; peep(g, s, { x, y: -3, r: s < 0 ? 9.6 : 11, look: o.look, pupil: 0.38, lid: o.shut ? 1 : blink(t, 3.3 + i * 0.7, i) }, { rim: 2.4, lid: i % 2 ? SUN : BONE }); }
    line(g, [[-33, -11, 1.6], [-23, -19, 5], [-12, -25, 2.4]], NIGHT); line(g, [[-4, -26, 2.4], [8, -21, 5], [19, -12, 1.6]], NIGHT); line(g, [[-10, 4, 1], [-15, 9, 3], [-9, 10, 1]], NIGHT); if (o.gasp && !o.shut) dot(g, -11, 20, 6, 6.6, NIGHT); else line(g, i === 1 ? [[-21, 22, 1.4], [-12, 15, 4], [0, 21, 1.4]] : [[-23, 23, 1.4], [-18, 17, 3.6], [-12, 19, 3.6], [-5, 16, 3.6], [2, 22, 1.4]], NIGHT);
    if (i === 1) { const d = (t * 0.6) % 1; drip(g, -26, 6 + d * 18, 4 * Math.max(0, Math.sin(d * Math.PI)), Math.PI / 2, FROST, NIGHT); } if (o.sore) throb(g, t + i, -28, 52, 0.7);
  }
  // ============================================================ 1 THE JANITOR'S CLOSET. She has been standing here since 1994, and she looks forward to Mondays
  const BLUSH = '#ff9c7d';
  scene('closet', {
    picks: ['climb', 'scrub'], dur: [1.5, 1.7], eye: (q) => (q.pick === 0 ? lerp(150, 176, smooth(0.6, 0.8, q.u)) : q.pick === 1 ? lerp(150, 164, smooth(0.3, 0.4, q.u)) : 150),
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = BLUSH; g.fillRect(S.l - 20, S.t - 20, 700, 500);
        // as much light as comes in through the door, and you are standing in it
        quad(g, [30, -60, 260, -60, 260, 58], NIGHT); quad(g, [-260, -60, -170, -60, -186, 300, -260, 300], NIGHT); quad(g, [190, -60, 260, -60, 260, 300, 182, 300], NIGHT);
        quad(g, [-250, 292, 250, 290, 250, 360, -250, 360], TEAL); quad(g, [-250, 290, 250, 288, 250, 293, -250, 295], NIGHT); for (const [a, b] of [[-120, -190], [-40, -66], [44, 62], [120, 182]]) quad(g, [a - 1.6, 292, a + 1.6, 292, b + 2.6, 352, b - 2.6, 352], NIGHT);
        // the shelf nobody is meant to reach
        quad(g, [-44, 113, 226, 110, 226, 128, -44, 131], NIGHT); for (const x of [-22, 158]) quad(g, [x, 126, x + 10, 126, x, 152], NIGHT);
        // the picture of the floor. He has had it framed
        const fr = form('-19,151! 71,149! 73,216! -17,218!', { w: [3, 6.4] }); at(g, 0, 0, 0, 1, () => { fr.draw(g, SUN, NIGHT); quad(g, [-10, 159, 63, 157.6, 65, 208, -8, 209.6], NIGHT); quad(g, [-8, 161, 61, 159.6, 62.6, 206, -6.4, 207.6], BONE); g.save(); g.beginPath(); for (const [x, y] of [[-8, 161], [61, 159.6], [62.6, 206], [-6.4, 207.6]]) g.lineTo(x, y); g.closePath(); g.clip(); quad(g, [-20, 150, 80, 150, 80, 173, -20, 174], TEAL);
          const X = (i, r) => 27 + (i - 4) * (7 + r * 5), Y = (r) => 174 + r * r * 2.2 + r * 2.4; for (let r = 0; r < 4; r++) for (let i = -2; i < 10; i++) if ((r + i) % 2 === 0) quad(g, [X(i, r), Y(r), X(i + 1, r), Y(r), X(i + 1, r + 1), Y(r + 1), X(i, r + 1), Y(r + 1)], NIGHT); bang(g, 38, 184, 13, 5, SUN, NIGHT, 4); g.restore(); });
        // and where other people have a cat, he has a small altar
        quad(g, [-26, 247, 82, 245, 82, 254, -26, 256], NIGHT);
        cut(g, form('-15,247! -14,226! 0,225! 1,246!', { w: [1.8, 4.4] }), BONE, (g) => quad(g, [-5, 220, 10, 220, 10, 250, -5, 250], NIGHT));
        cut(g, form('54,246! 51,232 56,226! 68,226! 72,232 70,245!', { w: [1.8, 4.4] }), TEAL, (g) => quad(g, [63, 220, 80, 220, 80, 250, 63, 250], NIGHT)); line(g, [[61, 228, 3.4], [58, 214, 3.4], [61, 203, 3.4]], NIGHT); quad(g, [58, 219, 48, 214, 46, 206, 55, 209], NIGHT);
        dot(g, 61.4, 198.6, 14, 13, NIGHT); dot(g, 61, 198, 11, 10, HOT); line(g, [[52, 194, 1.4], [60, 191, 3], [67, 196, 3], [64, 202, 3], [58, 200, 1.4]], NIGHT);
        // two relatives, asleep, facing the wall
        for (const [x, y, z, c] of [[-172, 70, 0.9, HOT], [-150, 30, 0.76, TEAL]]) { quad(g, [x - 4, y, x + 5, y, x + 11, 330, x + 1, 330], NIGHT); quad(g, [x - 3, y, x + 1, y, x + 7, 330, x + 3, 330], c); at(g, x, y, 0, z, () => cut(g, form('-26,0 -12,-14 10,-14 26,0 34,50 38,104! 26,94! 20,114! 8,96! -2,114! -12,96! -24,110! -38,98! -34,50', { w: [2.4, 6] }), BONE, (g) => { quad(g, [4, -20, 60, -20, 60, 130, 8, 130], NIGHT); for (const d of [-24, -10]) quad(g, [d * 0.5, 4, d - 2, 98, d + 2.4, 98], NIGHT); })); }
      }, all());
      // what stands in front of the pens, and has a warning on it
      const J = form('-21,0! -25,-10 -25,-30 -18,-44 -9,-49! -9,-58! 9,-58! 10,-50! 21,-41 25,-28 25,-9 21,0!', { w: [2.4, 6.4] });
      Q.jug = bake((g) => { form('-11,-57! -11,-68! 11,-68! 11,-57!', { w: [2, 4.6] }).draw(g, HOT, NIGHT); cut(g, J, BONE, (g) => { quad(g, [-30, -30, 40, -31, 40, -9, -30, -8], TEAL); quad(g, [16, -70, 40, -70, 40, 10, 16, 10], NIGHT); pen(g, 'BLEACH', -5, -19.4, 9.4, -0.02, BONE, 'Thick'); }); }, [-32, -74, 32, 8]);
      Q.chair = bake((g) => {
        const leg = (a, b, c, d, w) => { quad(g, [a - w, b, a + w, b, c + w * 0.9, d, c - w * 0.9, d], NIGHT); quad(g, [a - w + 3, b, a + w - 4, b, c + w * 0.9 - 4, d - 3, c - w * 0.9 + 3, d - 3], SUN); }; leg(118, 250, 112, 306, 7); leg(168, 250, 177, 304, 7);
        // the fourth leg went missing. Now it reads
        form('96,310! 134,307! 136,317! 97,320!', { w: [2, 4.6] }).draw(g, HOT, NIGHT); quad(g, [101, 317, 134, 315, 134, 312, 100, 314], BONE);
        leg(106, 158, 107, 250, 7); leg(172, 158, 173, 250, 7);
        cut(g, form('98,146! 180,144! 181,172! 99,174!', { w: [2.4, 6] }), SUN, (g) => quad(g, [152, 130, 200, 130, 200, 190, 146, 190], NIGHT)); love(g, 122, 160, 0.66, HOT, -0.06);
        cut(g, form('90,238! 188,234! 194,254! 88,259!', { w: [2.4, 7] }), SUN, (g) => quad(g, [156, 220, 210, 220, 210, 270, 148, 270], NIGHT));
        leg(96, 256, 88, 326, 8); leg(184, 252, 194, 324, 8);
      }, [70, 130, 216, 344]);
      // the bucket. 0,0 is the floor under it
      Q.pail = form('-32,-52! 34,-54! 26,-6 22,-3! -20,-2! -25,-5', { w: [2.6, 7] }); Q.pailSh = blot('10,-70! 60,-70! 60,10! 6,10!');
      // ---- her. 0,0 is the clamp on top, her hair hangs down to about 150
      Q.hair = bake((g) => {
        cut(g, form('-34,2 -14,-12 14,-13 36,0 54,30 64,74 70,130! 58,120! 54,148! 40,132! 30,158! 18,138! 4,160! -8,138! -22,156! -32,134! -46,148! -54,122! -68,130! -62,74 -52,28', { w: [3, 8] }), BONE, (g) => { quad(g, [24, -30, 90, -30, 90, 180, 32, 180], NIGHT); for (const [a, b] of [[-18, -48], [-8, -22], [4, 6]]) quad(g, [a, 30, b - 2.4, 142, b + 2.4, 142], NIGHT); });
      }, [-80, -26, 82, 172]);
      Q.lips = merge(blot('-16,0! -7,-6.4 0,-3! 7,-6.4 16,0! 0,1.4!'), blot('-13,3! 0,5 13,3! 6,10 0,11 -6,10')); Q.lipsOut = blot('-19.6,1! -8,-9.4 0,-6! 8,-9.4 19.6,1! 8,12.6 0,14 -8,12.6');
      // ---- you, afterwards
      Q.shirt = form('-58,210! -84,226 -106,262 -120,352! 120,352! 106,262 84,226 58,210! 0,222', { w: [3, 9] }); Q.shirtSh = blot('62,190! 140,190! 140,360! 46,360!');
      Q.hat = form('-58,200! -50,106 -46,96! 44,94! 50,104 60,198!', { w: [3.4, 10] }); Q.hatSh = blot('24,80! 90,80! 90,220! 32,220!');
      Q.wash = blot('-250,-60! 250,-60! 250,306 214,330 176,300 140,350 104,308 60,326 22,296 -14,346 -52,306 -88,318 -120,290 -160,338 -200,300 -250,322!');
      // ---- him
      Q.face = form('-44,-70 -22,-92 28,-94 54,-66 58,-12 52,30 59,60 54,92 32,106 14,96! 2,104 -20,100 -33,84 -38,56 -44,20 -50,-20', { w: [3.4, 10] }); Q.faceSh = blot('30,-110! 100,-110! 100,126! 14,126! 32,60');
      Q.nose = form('-13,-26! -19,6 -27,38 -36,58 -35,71 -26,74 -17,64 -11,38 -5,6 -1,-22!', { w: [2.2, 5.4] }); Q.coat = form('-30,70! -90,96 -128,150 -142,260! 170,260! 160,140 124,96 52,64!', { w: [3, 9] });
      Q.clamp = form('-37,-7! 37,-8! 40,4! 31,10! -30,10! -40,3!', { w: [2.4, 5.6] });
      Q.sheet = form('-92,-58! 90,-62! 94,62! -90,66!', { w: [2.6, 7] });
    },
    draw(g, t, q, Q) {
      const u = q.u, up = q.pick === 0, rub = q.pick === 1;
      if (up && u > 0.86) return bleached(g, t, u - 0.86, q, Q); if (rub && u > 0.36) return weeping(g, t, u - 0.36, q, Q);
      const c = q.clock % 7, tilt = up ? inCubic(part(u, 0.34, 0.62)) : 0, wob = up && u > 0.2 ? Math.sin(u * 46) * 0.05 * part(u, 0.2, 0.4) : 0; g.save(); quake(g, t, up ? part(u, 0.4, 0.8) * 0.5 : 0); Q.back.draw(g);
      // the flame, and what it does to the wall
      { const f = Math.sin(t * 9) * 1.2 + noise1(t * 6, 5) * 2; blot2(g, [-7, 227, -13, 216, -9 + f * 0.4, 208, -6 + f, 197, -2 + f * 0.4, 209, 1, 217, -7, 227], NIGHT); blot2(g, [-7, 224, -10, 216, -7 + f * 0.4, 210, -6 + f, 204, -4, 211, -2, 217, -7, 224], SUN); }
      // the pens, and three good reasons to leave them there
      const got = up ? smooth(0.26, 0.36, u) : 0, tx = 85, ty = 87; if (!got) { tin(g, tx, ty, 23, 0); const s = q.clock % 3.4; if (s < 0.5) bang(g, tx + 6, ty - 15, 13 * Math.sin(s / 0.5 * Math.PI), 2, BONE, NIGHT, 4); }
      [[42, 0], [128, 1], [-14, 2]].forEach(([x, i]) => at(g, x - tilt * (30 + i * 16), 112 + tilt * tilt * (70 + i * 20), -tilt * (1.5 + i * 0.3) + wob * (i - 1) * 2, 1, () => Q.jug.draw(g)));
      /* the bucket would like to be under the chair. It only moves when nobody is looking */
      const creep = q.pick < 0 ? smooth(1.8, 2.5, c) - smooth(5.1, 5.35, c) : up ? 1 : 0, look = q.pick < 0 && c > 4.6 && c < 6.3, bx = 18 + creep * 32, sq = creep > 0 && creep < 1 ? Math.sin(t * 40) * 0.02 : 0;
      at(g, wob * 60, 0, 0, 1, () => at(g, 140, 320, wob, 1, () => { g.translate(-140, -320); Q.chair.draw(g); }));
      at(g, bx, 324, sq, 1, () => pail(g, t, Q, { look: look ? [-0.2, -1] : creep > 0.5 ? [0.9, -0.5] : [0.5, -0.3], lid: creep > 0 && !look ? 0.36 : 0.2, wide: look, blinkt: t }));
      // Marguerite
      const blow = q.pick < 0 ? smooth(4.3, 4.5, c) * (1 - smooth(6.2, 6.6, c)) : u > 0.1 ? 1 : 0; at(g, -96, 92, Math.sin(t * 0.9) * 0.02, 1.06, () => mop(g, t, Q, { blow, look: up ? [0.7, -0.7] : look ? [0.95, 0.75] : q.see(-96, 150, [0.35, -0.1]), oh: up || (c > 4.3 && c < 4.6 && q.pick < 0) ? 1 : 0, sway: 1, wide: up ? 1 : 0 }));
      if (up) { // that is you, on a chair with three legs and a book
        const k = outCubic(part(u, 0, 0.26)), d = part(u, 0.5, 0.86), hx = lerp(150, tx + 2, k) + Math.sin(u * 40) * part(u, 0.3, 0.5) * 6 + d * 26, hy = lerp(400, 150, k) + inCubic(d) * 120, curl = mix(F.hand.open, F.hand.limp, smooth(0.2, 0.28, u));
        BT.Hero.sleeve(g, [[hx + 50, hy + 210, 58], [hx + 22, hy + 110, 46], [hx - 6, hy + 32, 28]]);
        const over = got * 4 - 1; if (got) at(g, hx, hy - 41, 0.04, 1, () => { if (over < 0) tin(g, 0, 0, 29, 0); }); if (over < 0) at(g, hx - 6, hy + 30, 0.06, -0.8 * Math.min(0, over), () => F.hand(g, curl, MINE, { back: true }), 0.8); else at(g, hx, hy - 41, 0.04, -0.8 * Math.min(1, over + 0.1), () => F.hold.cup(g, MINE, { r: 29 }, () => at(g, 0, 0, 0, -1, () => tin(g, 0, 0, 29, 0), 1)), 0.8);
        if (tilt > 0) { const k2 = tilt; for (const [x, y, r] of [[-30, 150, 16], [30, 180, 24], [90, 150, 18], [60, 230, 30], [-60, 210, 22], [130, 220, 20]]) { dot(g, x + 1.6, y + 2 + k2 * 70, r * k2 + 5, r * k2 * 1.3 + 5, NIGHT); dot(g, x, y + k2 * 70, r * k2, r * k2 * 1.3, BONE); } }
        const w = inCubic(part(u, 0.62, 0.86)); if (w > 0) { g.save(); g.translate(0, lerp(-380, 30, w)); g.save(); g.translate(0, 9); Q.wash.fill(g, NIGHT); g.restore(); Q.wash.fill(g, BONE); g.restore(); }
      }
      if (rub) { const k = part(u, 0, 0.36), y = lerp(420, -60, k * k); suds(g, t, y); }
      g.restore();
    },
  });
  /* the good pens, in the tin he keeps them in. As large as r from the middle to the edge */
  function tin(g, x, y, r, turn) { at(g, x, y, turn, r / 23, () => {
    for (const [a, b, c, d] of [[-9, -8, -19, HOT], [1, 1, -29, BONE], [10, 14, -21, TEAL]]) { line(g, [[a, 4, 9], [b, c, 9], [b + (b - a) * 0.12, c - 5, 5]], NIGHT); line(g, [[a, 4, 5.4], [b, c, 5.4]], d); line(g, [[b, c, 3.4], [b + (b - a) * 0.12, c - 4, 1.6]], d === BONE ? HOT : BONE); }
    quad(g, [-19, -9, 20, -9.6, 17.6, 25, -16, 25.4], NIGHT); quad(g, [-15.6, -5.6, 16.4, -6.2, 14.4, 21.6, -13, 22], SUN); quad(g, [7, -6, 16.4, -6.2, 14.4, 21.6, 4, 21.8], NIGHT); quad(g, [-15, 2.4, 15.8, 1.8, 15.2, 12, -14.2, 12.6], BONE); line(g, [[-9, 4.4, 2.4], [-3, 10.6, 2.4]], NIGHT); line(g, [[-3, 4.4, 2.4], [-9, 10.6, 2.4]], NIGHT); }); }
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
      at(g, -2, 58, 0, 1, () => { dot(g, 0, 4, 43, 34, NIGHT); dot(g, 0, 4, 39.4, 30.4, BLUSH); g.save(); g.beginPath(); g.ellipse(0, 4, 41, 32, 0, 0, TAU); g.clip(); quad(g, [27, -40, 60, -40, 60, 50, 16, 50], NIGHT); g.restore();
        for (const s of [-1, 1]) { peep(g, s, { x: s * 16.6, y: -2, r: 13 + (o.wide ? 2 : 0), look: o.look, pupil: o.wide ? 0.34 : 0.5, lid: Math.max(o.wide ? 0 : 0.3, o.soft ? 0.5 : 0, blink(t, 3.7, 0.7)), low: o.soft ? 0.3 : 0 }, { lid: TEAL, rim: 2.8 }); for (const d of [0, 1, 2]) line(g, [[s * (24 + d * 2.6), -11 + d * 5, 3.6], [s * (33 + d * 2.4), -18 + d * 7, 0.8]], NIGHT); }
        at(g, 0, 23, 0, o.oh ? 0.66 : 1, () => { if (o.oh) { dot(g, 0, 2, 11, 11, NIGHT); dot(g, 0, 2, 8, 8, HOT); dot(g, 0, 2, 3.4, 3.6, NIGHT); } else { Q.lipsOut.fill(g, NIGHT); Q.lips.fill(g, HOT); } }); dot(g, -28, 14, 5.6, 3.8, HOT); });
      // the fringe, one lock at a time
      const L = [[-46, 90, 13], [-31, 62, 13], [-16, 54, 13], [0, 56, 13], [15, 60, 12], [31, 86, 12]], b = o.blow; L.forEach(([x, l, wd], i) => { const f = b * (i > 0 && i < 5 ? 1 : 0.35), wave = Math.sin(t * (b > 0.02 && b < 0.98 ? 22 : 1.7) + i * 0.9) * (2 + (b > 0.02 && b < 0.98 ? 3 : 0)), mx = x * 0.9 + (x < 0 ? -1 : 1) * f * 18, my = lerp(l * 0.56, 2, f), ex = x * 1.16 + wave + (x < 0 ? -1 : 1) * f * 34, ey = lerp(l, 4 - Math.abs(3 - i) * 2, f); tube(g, [[x * 0.42, 2, wd], [mx, my, wd + 1], [ex, ey, wd * 0.8]], BONE, { w: [1.8, 4.4], ink: NIGHT }); });
      // it is not the weekend yet
      for (const [x, y, a, c] of [[-27, 0, -0.5, SUN], [27, 0, 0.5, SUN], [0, -11, 0, HOT]]) at(g, x, y, a, 1, () => { quad(g, [-17, -10, 17, -10, 17, 10, -17, 10], NIGHT); dot(g, -17, 0, 5, 10, NIGHT); dot(g, 17, 0, 5, 10, NIGHT); quad(g, [-15, -7, 15, -7, 15, 7, -15, 7], c); dot(g, 15, 0, 3.6, 7, c); quad(g, [-15, 2, 15, 2, 15, 7, -15, 7], NIGHT); for (const d of [-9, -1, 7]) dot(g, d, -2.4, 2, 2, NIGHT); });
      if (o.tear) drip(g, -22, 74 + o.tear * 40, 5 * Math.sin(o.tear * Math.PI), Math.PI / 2, BONE, NIGHT);
    });
  }
  const brush2 = (g, x0, y0, x1, y1, w, c) => line(g, [[x0, y0, w], [(x0 + x1) / 2 + 1, (y0 + y1) / 2, w * 1.04], [x1, y1, w]], c);
  /* a wall of soap going up, with the sponge in front of it. solid 1: it covers what is under it */
  function suds(g, t, y) {
    for (const [d, c] of [[4, NIGHT], [0, BONE]]) for (let i = -6; i < 7; i++) dot(g, i * 40 + 6 * Math.sin(i * 7), y + Math.sin(i * 5) * 9, 27 + (i % 3) * 5 + d, 24 + (i % 2) * 6 + d, c); g.fillStyle = BONE; g.fillRect(S.l - 9, y + 6, 500, 900);
    for (const [x, d, r] of [[-120, 50, 16], [96, 74, 21], [-30, 110, 12], [160, 130, 14], [-180, 150, 20], [20, 170, 17]]) { dot(g, x, y + d, r, r, NIGHT); dot(g, x - 0.6, y + d - 0.6, r - 2.6, r - 2.6, BONE); line(g, [[x - r * 0.6, y + d - r * 0.1, 1], [x - r * 0.4, y + d - r * 0.5, 3]], NIGHT); }
    sponge(g, Math.sin(y * 0.026) * 90, y + 6);
  }
  function sponge(g, X, y) { at(g, X, y, -0.12, 1, () => { BT.Hero.sleeve(g, [[150, 620, 80], [66, 180, 54], [32, 66, 30]]); quad(g, [-60, -34, 62, -38, 66, 16, -56, 22], NIGHT); quad(g, [-55, -29, 57, -33, 60, 4, -52, 10], SUN); for (const [a, b] of [[-38, -18], [-8, -22], [26, -16], [44, -26], [-24, -2], [10, -4]]) dot(g, a, b, 4.6, 3.4, NIGHT); at(g, 6, -6, Math.PI / 2, 0.9, () => F.hold.back(g, MINE, { r: 26, part: 'front', wrist: [76, 26] }), -0.9); }); }
  /* you got a good pen. The bucket got you */
  function bleached(g, t, u, q, Q) {
    const b = spring(u, 0.06, 0.3, 2.2), X = S.l - 9, Y = S.t - 9; g.fillStyle = BONE; g.fillRect(X, Y, 500, 460);
    // there were colors here
    for (const [x, y, w, h] of [[-60, 113, 280, 9], [96, 160, 10, 180], [176, 150, 10, 190]]) quad(g, [x, y, x + w, y - 3, x + w, y + h, x, y + h], NIGHT); quad(g, [94, 236, 190, 232, 196, 250, 92, 256], NIGHT); quad(g, [98, 240, 185, 237, 188, 246, 97, 250], BONE); quad(g, [X, 306, 270, 300, 270, 360, X, 360], NIGHT);
    for (const [x, y, r, l] of [[-196, -20, 30, 96], [-140, -20, 22, 40], [26, -20, 26, 58], [196, -20, 34, 120]]) { quad(g, [x - r, y, x + r, y, x + r * 0.4, y + l, x - r * 0.4, y + l], NIGHT); dot(g, x, y + l, r * 0.52, r * 0.6, NIGHT); }
    at(g, -132, 78, 0.06, 1, () => mop(g, t, Q, { blow: 1, look: [0.95, 0.5], oh: 1, sway: 0.7, wide: 1 }));
    const y = lerp(150, 0, b), wob = Math.sin(t * 1.3) * 0.02; g.save(); g.translate(24, y); g.scale(1, 1 + (1 - b) * 0.2);
    // the arm that was worth it
    const ay = Math.sin(t * 1.7) * 3; tube(g, [[66, 262, 54], [118, 222, 46], [109, 170 + ay, 28]], BONE, { w: [3, 8], ink: NIGHT, inside: (g, s, N) => { stripes(g, s, N, { gap: 17, color: BLUE, bow: 5, start: 40 }); combed(g, s, N, 0.12, NIGHT, 6); } });
    cut(g, Q.shirt, BONE, (g) => { for (const [d, c] of [[232, BONE], [264, BONE], [296, BLUE], [328, BLUE]]) line(g, [[-130, d + 4, 9], [0, d + 12, 11], [130, d + 2, 9]], c); Q.shirtSh.fill(g, NIGHT); });
    at(g, 106, 92 + ay, 0.06, 0.8, () => F.hold.cup(g, MINE, { r: 32 }, () => tin(g, 0, 0, 32, 0)));
    // the hat
    at(g, 0, 196, wob, 1, () => { g.translate(0, -196); cut(g, Q.hat, TEAL, (g) => { Q.hatSh.fill(g, NIGHT); line(g, [[-40, 112, 2], [-46, 150, 7], [-49, 186, 2]], BONE); quad(g, [-70, 168, 70, 167, 70, 176, -70, 177], NIGHT); }); dot(g, 1, 200, 62, 13, NIGHT); dot(g, 1, 199, 54, 8, BONE); dot(g, 1, 202, 50, 7, NIGHT); line(g, [[-57, 194, 3], [-44, 224, 4.4], [0, 238, 5], [46, 224, 4], [59, 192, 3]], NIGHT);
      // its eyes are where yours were
      for (const s of [-1, 1]) peep(g, s, { x: -6 + s * 21, y: 142, r: 17, look: [Math.sin(t * 0.8) * 0.5 + s * 0.1, 0.2], pupil: 0.42, lid: Math.max(0.42, blink(t, 3.3, 0.6)), low: 0.35, ang: 0.1 }, { lid: TEAL, rim: 3.4 }); });
    for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i * 0.27) % 1, x = [-54, -20, 22, 57][i]; drip(g, x, 208 + inCubic(k) * 120, 6.4 * Math.sin(Math.min(1, k * 3) * 1.57), Math.PI / 2, BONE, NIGHT); }
    g.restore(); if (u < 0.1 && !q.calm) bang(g, 24, 170, 60 + u * 1600, 5, HOT, NIGHT, 12);
  }
  const DAMP = '#8fd0c7';                                              // the same skin he has in Detention: thirty-one years under a sink
  /* thirty-one years, and somebody finally helped */
  function weeping(g, t, u, q, Q) {
    const k = part(u, 0, 0.34), X = S.l - 9, in2 = outCubic(part(u, 0.12, 0.5)), sob = Math.max(0, Math.sin(t * 2.2)) * 2.4; g.fillStyle = BLUSH; g.fillRect(X, S.t - 9, 500, 460);
    quad(g, [150, -60, 270, -60, 270, 360, 116, 360], NIGHT);
    // him
    at(g, lerp(330, 62, in2), 140 + sob, 0.03 + Math.sin(t * 2.2) * 0.012, 1.02, () => {
      cut(g, Q.coat, TEAL, (g) => { blot2(g, [60, 40, 190, 60, 190, 270, 30, 270, 66, 190, 40, 120], NIGHT); }); line(g, [[-20, 92, 2], [-34, 150, 4], [-30, 250, 2]], NIGHT); quad(g, [-128, 148, -72, 142, -68, 170, -126, 177], NIGHT); quad(g, [-124, 152, -76, 146, -72, 167, -122, 173], BONE); pen(g, 'GROUT', -98, 159.6, 12.4, -0.1, NIGHT, 'Thick');
      // what he wears is the other half of his mop: a clamp with a screw on it, and wet cotton straight down
      const yarn = (x, y, x1, y1, i) => { const w = Math.sin(t * 1.3 + i) * 2.4, X = x1 + w, end = (e, c) => blot2(g, [X - 6.6 - e, y1 - 5, X - 7.6 - e, y1 + 9 + e, X - 3, y1 + 3 + e, X - 0.6, y1 + 15 + e * 1.4, X + 2.6, y1 + 3 + e, X + 8 + e, y1 + 8 + e, X + 6.6 + e, y1 - 5], c); end(2.8, NIGHT); tube(g, [[x, y, 11], [lerp(x, x1, 0.72), y + 7, 13], [x1, y + 32, 14], [x1 + w * 0.4 + 2, lerp(y, y1, 0.66), 13.6], [X, y1, 13.2]], BONE, { w: [2, 4.8], ink: NIGHT, blunt: 0.1 }); end(0, BONE); };
      [[38, -100, 92, 26], [34, -98, 74, 88], [40, -98, 108, 62]].forEach((q, i) => yarn(...q, i));
      dot(g, 60, 2, 19, 25, NIGHT); dot(g, 58, 0, 15, 21, DAMP); line(g, [[52, -10, 1], [62, 0, 4], [54, 11, 1]], NIGHT); cut(g, Q.face, DAMP, (g) => { for (const [x, y, l] of [[-34, 34, 30], [-25, 48, 34], [2, 44, 36], [12, 30, 30]]) line(g, [[x, y, 0.8], [x + 3, y + l * 0.45, 3.4], [x - 1, y + l, 0.8]], TEAL); Q.faceSh.fill(g, NIGHT); }); for (const d of [0, 1, 2]) line(g, [[-22 + d * 4, -76 + d * 9, 1], [4, -80 + d * 10, 3], [24, -74 + d * 10, 1]], NIGHT);
      [[-22, -100, -50, -34], [-26, -98, -62, -12]].forEach((q, i) => yarn(...q, i + 3)); at(g, 6, -103, 0.03, 1, () => { for (const [e, c] of [[3, NIGHT], [0, BONE]]) quad(g, [-4 - e, -22, 4 + e, -22, 4 + e, 0, -4 - e, 0], c); dot(g, 0, -24, 14.6, 8.4, NIGHT); dot(g, 0, -24, 11.6, 5.6, BONE); line(g, [[-1, -31, 3.4], [1, -20, 3]], NIGHT); cut(g, Q.clamp, TEAL, (g) => blot2(g, [12, -20, 60, -20, 60, 20, -50, 20, -20, 4, 16, 3], NIGHT)); line(g, [[-32, -2, 0.8], [-18, -3.4, 3], [-4, -3, 0.8]], BONE); });
      for (const s of [-1, 1]) { const ex = -14 + s * 25 + (s > 0 ? 5 : 0); peep(g, s, { x: ex, y: -18, r: s < 0 ? 16 : 17, look: q.see(60 + ex, 120, [-0.5, 0.5]), pupil: 0.56, lid: Math.max(0.42, blink(t, 3.4, 0.5)), ang: -0.42, low: 0.2 }, { lid: TEAL, rim: 3.2 }); for (const [y, w] of [[7, 13], [14, 10]]) line(g, [[ex - w, y - 5, 1], [ex, y, 4], [ex + w, y - 5, 1]], NIGHT); tube(g, [[ex - s * 14, -50 - sob, 11], [ex, -46 - sob * 0.4, 12], [ex + s * 18, -32, 8]], BONE, { w: [2, 4.6], ink: NIGHT }); }
      line(g, [[-25, 88, 1], [-13, 82 - sob * 0.4, 4.6], [1, 87, 1]], NIGHT);
      cut(g, Q.nose, DAMP, (g) => blot2(g, [-3, -30, 20, -30, 20, 84, -27, 82, -19, 62, -8, 30], NIGHT)); { const d = (t * 0.5) % 1; drip(g, -30, 78 + inCubic(clamp((d - 0.7) / 0.3)) * 60, 5.6 * smooth(0, 0.6, d) * (1 - smooth(0.92, 1, d)), Math.PI / 2, BONE, NIGHT); }
      // the ear that holds his keys
      g.lineWidth = 7; g.strokeStyle = NIGHT; g.beginPath(); g.arc(62, 36, 11, 0, TAU); g.stroke(); g.lineWidth = 3; g.strokeStyle = SUN; g.stroke(); for (const a of [0.5, -0.45, 0.04]) at(g, 62, 46, a + Math.sin(t * 1.3 + a) * 0.04, 1, () => { for (const [e, c] of [[2.4, NIGHT], [0, a ? SUN : BONE]]) { dot(g, 0, 4, 5.4 + e, 5.4 + e, c); quad(g, [-2 - e, 6, 2 + e, 6, 2 + e, 28 + e, -2 - e, 28 + e], c); quad(g, [0, 20 - e, 7 + e, 20 - e, 7 + e, 24 + e, 0, 24 + e], c); } dot(g, 0, 3, 2, 2, NIGHT); });
      // there is always one more
      for (const [s, o] of [[-1, 0], [1, 0.5]]) { const k2 = (t * 0.42 + o) % 1, ex = -14 + s * 25 + (s > 0 ? 5 : 0); drip(g, ex - 5 - smooth(0.4, 1, k2) * 8, 2 + inCubic(k2) * 92, 8.6 * smooth(0, 0.25, k2) * (1 - smooth(0.9, 1, k2)), Math.PI / 2, BONE, NIGHT); }
    });
    // one hand, one very small mop, one cheek
    const dab = u > 0.6 ? Math.sin(t * 5) * 7 : 0, mi = outCubic(part(u, 0.44, 0.7)); { const mx = lerp(-70, 16, mi) + dab, my = lerp(420, 176, mi) - Math.abs(dab) * 0.5; tube(g, [[150, 372, 62], [62, 336, 52], [mx - 14, my + 125, 27]], TEAL, { w: [3, 8], ink: NIGHT, inside: (g, s, N) => combed(g, s, N, 0.12, NIGHT, 5) }); at(g, mx, my, 0.24 + dab * 0.012, 1, () => { at(g, -21, 88, 0.2, 0.66, () => F.hold.shaft(g, { fill: DAMP, ink: NIGHT, nail: DAMP, hi: BONE }, { r: 8, part: 'behind', wrist: [62, 46] })); brush2(g, -4, -10, -32, 128, 11, NIGHT); brush2(g, -5, -10, -33, 128, 5.6, HOT); at(g, -21, 88, 0.2, 0.66, () => F.hold.shaft(g, { fill: DAMP, ink: NIGHT, nail: DAMP, hi: BONE }, { r: 8, part: 'front', wrist: [62, 46] })); at(g, 0, -10, Math.PI - 0.34, 0.32, () => Q.hair.draw(g)); }); }
    // your page. It has never looked like this
    const pg = spring(u, 0.06, 0.4, 1.4); at(g, lerp(-360, -122, pg), 232, -0.13, 0.8, () => { Q.sheet.draw(g, BONE, NIGHT); for (let i = 1; i < 3; i++) { line(g, [[-32 + (i - 1) * 60, -44, 3], [-31 + (i - 1) * 60, 0, 5], [-32 + (i - 1) * 60, 46, 3]], NIGHT); line(g, [[-78, -20 + (i - 1) * 38, 3], [0, -21 + (i - 1) * 38, 5], [78, -21 + (i - 1) * 38, 3]], NIGHT); } const tw = t % 2.4; for (const [x, y, d] of [[-56, -32, 0], [58, 28, 0.5], [30, -40, 1.1]]) { const z = tw > d && tw < d + 0.8 ? Math.sin((tw - d) / 0.8 * Math.PI) : 0; if (z > 0.05) bang(g, x, y, 22 * z, 3, SUN, NIGHT, 4); } });
    for (let i = 0; i < 3; i++) { const a = part(u, 0.7 + i * 0.1, 1.05 + i * 0.1); if (a > 0) sweet(g, -164 + i * 42, lerp(60, 300, inCubic(a)) - (a >= 1 ? Math.abs(Math.sin(clamp((u - 1.05 - i * 0.1) * 6) * Math.PI)) * 9 : 0), 11.4, i + a * 4); }
    if (k < 1) { const y = lerp(400, -110, smooth(0, 1, k)); g.fillStyle = BONE; g.fillRect(X, S.t - 9, 500, Math.max(0, y - S.t + 9)); for (const [d, c] of [[4, NIGHT], [0, BONE]]) for (let i = -6; i < 7; i++) dot(g, i * 40 + 6 * Math.sin(i * 7), y - 6 + Math.sin(i * 5) * 9, 27 + (i % 3) * 5 + d, 24 + (i % 2) * 6 + d, c); g.fillStyle = BONE; g.fillRect(X, S.t - 9, 500, Math.max(0, y - 3 - S.t)); sponge(g, Math.sin(y * 0.026) * 90, y - 40); }
  }

  // ============================================================ 4 FORGE A SIGNATURE. She has not seen anything since 1988, and she has seen it very well
  const ORCHID = '#e05cf0', PEN = '#1729b4', LADY = { fill: BONE, ink: NIGHT, nail: HOT, hi: BONE, nails: true };
  scene('forge', {
    picks: ['sign', 'leave'], dur: [2, 1.7], eye: () => 158, up: 6,
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = ORCHID; g.fillRect(S.l - 20, S.t - 20, 700, 500); quad(g, [-260, -60, 260, -60, 260, 10, -260, 22], NIGHT);
        // the shadow she throws is bigger than she is
        quad(g, [100, -60, 260, -60, 260, 320, 36, 320], NIGHT);
        // the ones who tried before you
        g.save(); g.translate(92, 116); g.scale(0.76, 0.84); g.translate(-88, -116);
        form('86,62! 214,58! 216,172! 88,176!', { w: [3, 7] }).draw(g, HOT, NIGHT); quad(g, [94, 70, 207, 66, 208, 164, 95, 168], NIGHT); quad(g, [97, 73, 204, 69.6, 205, 161, 98, 165], SUN); pen(g, 'NICE TRY', 142, 83, 16.4, -0.03, NIGHT, 'Thick');
        const note = (x, y, w, h, a, L, sg) => at(g, x, y, a, 1, () => { quad(g, [-w / 2 + 2, -h / 2 + 3, w / 2 + 4, -h / 2 + 2, w / 2 + 3, h / 2 + 4, -w / 2 + 1, h / 2 + 4], NIGHT); quad(g, [-w / 2, -h / 2, w / 2, -h / 2 - 1, w / 2, h / 2, -w / 2 + 1, h / 2 + 1], BONE); L.forEach((s, i) => pen(g, s, 0, -h / 2 + 9 + i * 10.4, 10.6, 0, NIGHT)); pen(g, sg, 1, h / 2 - 9, 11.4, -0.07, HOT); dot(g, 0, -h / 2, 3.4, 3.4, NIGHT); dot(g, -0.6, -h / 2 - 0.6, 2, 2, HOT); });
        note(120, 124, 42, 54, -0.07, ['he is sick', 'it is real'], 'his mom'); note(171, 118, 44, 46, 0.09, ['no gym', 'EVER'], 'Doctor'); note(188, 152, 30, 22, -0.1, [], 'Dad');
        g.restore();
      }, all());
      Q.desk = bake((g) => {
        quad(g, [-250, 262, 250, 262, 250, 360, -250, 360], NIGHT); cut(g, form('-250,232! 250,230! 250,254! -250,257!', { w: [3, 7] }), BONE, (g) => quad(g, [200, 220, 260, 220, 260, 260, 176, 260], NIGHT)); cut(g, form('-250,257! 236,254! 230,352! -250,352!', { w: [2, 6] }), TEAL, (g) => { quad(g, [76, 250, 260, 250, 260, 360, 42, 360], NIGHT); for (const x of [-170, -90, -10]) quad(g, [x - 2, 262, x + 2, 262, x + 2, 352, x - 2, 352], NIGHT); quad(g, [-260, 250, 250, 250, 250, 264, -260, 267], NIGHT); });
        form('-52,271! 54,270! 55,295! -53,297!', { w: [2, 5] }).draw(g, SUN, NIGHT); pen(g, 'NEXT', 0, 283.4, 18, 0, NIGHT, 'Thick');
      }, [-250, 222, 250, 344]);
      // ---- her. 0,0 is the middle of the face
      Q.hive = form('-50,18! -60,-20 -58,-58 -40,-92 -6,-106 30,-98 54,-66 59,-24 50,20! 42,-14 10,-30 -24,-22 -42,-4!', { w: [3.4, 10] }); Q.hiveSh = blot('20,-120! 90,-120! 90,40! 34,40!'); Q.hiveLn = merge(brush('-34,-34,3 -30,-62,5 -10,-102,1'), brush('-10,-40,3 -5,-66,5 6,-104,1'), brush('10,-42,3 14,-66,4.6 14,-98,1')); Q.hiveHi = brush('-52,-40,1 -45,-74,6.4 -26,-94,1');
      // it turns up at the ends, whether it wants to or not
      Q.flip = form('-6,-34! 10,-32! 13,-6 22,8 36,8 40,-4! 50,10 40,28 18,30 -2,18 -10,-8', { w: [2.8, 7] }); Q.band = form('-55,-30! -30,-42 6,-47 40,-40 56,-28! 54,-14! 34,-27 4,-34 -28,-29 -53,-15!', { w: [2.4, 6] });
      Q.face = form('-40,-26 -20,-40 16,-40 38,-24 42,4 36,30 20,46 2,52 -18,46 -34,28 -42,2', { w: [2.8, 7.6], shade: 0.8 }); Q.faceSh = blot('48,8! 90,8! 90,90! -30,90! 4,47 28,32');
      Q.gown = form('-20,42! -52,58 -78,78 -92,130! 92,130! 76,78 50,58 20,42!', { w: [3, 9] }); Q.gownSh = blot('32,30! 110,30! 110,140! 18,140!');
      // ---- the package. 0,0 is the middle of its bottom edge
      Q.box = form('-46,-68! 44,-70! 46,-1! -45,0!', { w: [3, 8] }); Q.boxSh = blot('27,-80! 70,-80! 70,10! 20,10!'); Q.top = form('-51,-3! -50,-17! 49,-19! 51,-4!', { w: [2.6, 6.4] }); Q.hole = merge(blot('-22,-46! -10,-52 -2,-60! 8,-52! 21,-50! 18,-38 23,-28! 8,-24 0,-16! -8,-24! -21,-27! -17,-36'));
      Q.sheet = form('-128,-98! 126,-102! 130,100! -126,104!', { w: [3.4, 9] });
      Q.phone = form('-30,2! -20,-20! 20,-20! 30,2!', { w: [2.4, 6] });
      Q.you = bake((g) => { g.scale(0.7, 0.7); g.translate(8, 306); BT.Hero.back(g); BT.Hero.behind(g); }, [-94, -96, 100, 222]);
      // the way she does it. x, y, and where the pen leaves the paper
      Q.mom = [[[-92, 34], [-84, 0], [-76, -34], [-68, -8], [-60, 14], [-50, -14], [-40, -36], [-36, 0], [-32, 28], [-22, 24], [-12, 4]], [[4, -8], [-8, -4], [-13, 10], [-4, 23], [9, 18], [13, 4], [4, -8], [18, -2]], [[22, 2], [28, -8], [28, 8], [27, 24], [32, 4], [42, -9], [48, 4], [47, 24], [52, 6], [62, -9], [70, 2], [70, 20], [82, 20], [96, 4]], [[-88, 50], [-20, 42], [60, 42], [98, 34], [60, 50], [10, 56]]].map((q) => I.sample(q.map(([x, y]) => ({ x, y, w: 5 })), false, 3));
    },
    draw(g, t, q, Q) {
      const u = q.u, sign = q.pick === 0, leave = q.pick === 1, c = q.clock % 6.8, late = sign ? smooth(1.08, 1.2, u) : 0, years = leave ? part(u, 0.08, 1.05) : 0, id = q.got || q.item;
      g.save(); quake(g, t, sign && u > 1.3 ? 0.8 * (1 - part(u, 1.3, 1.6)) : 0); Q.back.draw(g);
      // days, one after the other
      const month = leave ? ['SEPT', 'OCT', 'NOV', 'DEC', 'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUNE'][Math.min(9, Math.floor(years * 10))] : 'SEPT'; at(g, -122, 86, -0.04 + Math.sin(t * 40) * 0.03 * (years > 0 && years < 1 ? 1 : 0), 1, () => { quad(g, [-33, -31, 36, -33, 38, 36, -31, 38], NIGHT); quad(g, [-30, -28, 31, -29.4, 32, 30, -29, 31.4], BONE); quad(g, [-30, -28, 31, -29.4, 31.4, -8, -30, -7], HOT); pen(g, month, 0.6, -18, 16, -0.02, BONE, 'Thick'); pen(g, leave ? String(1 + Math.floor(years * 239) % 30) : '4', 1, 12, 32, -0.02, NIGHT, 'Thick'); for (const x of [-16, 16]) { dot(g, x, -30, 3.4, 5, NIGHT); } });
      if (years > 0 && years < 1) for (let i = 0; i < 6; i++) { const k = (u * 2.6 + i / 6) % 1; at(g, -122 + k * (90 + i * 34) - (i % 2) * k * 190, 84 - Math.sin(k * 3) * 54 + k * k * 210, k * 8 + i, 0.9 - k * 0.3, () => { quad(g, [-26, -20, 27, -21, 28, 24, -25, 25], NIGHT); quad(g, [-23, -17, 23, -18, 24, 20, -22, 21], BONE); quad(g, [-23, -17, 23, -18, 23, -8, -23, -7], HOT); }); }
      /* chewing. She does look, once, for exactly as long as it takes */
      const peek = q.pick < 0 ? smooth(4.4, 4.48, c) * (1 - smooth(5, 5.08, c)) : 0, face = Math.max(peek * 0.9, late), chew = Math.sin(t * 5.2), hx = 2, hy = 148 + Math.sin(t * 1.3) * 1.2; at(g, hx, hy + 6, 0, 1, () => { cut(g, Q.gown, HOT, (g) => { for (let r = 0; r < 4; r++) for (let i = -4; i < 5; i++) dot(g, i * 21 + (r % 2) * 10, 62 + r * 19, 4.4, 4.4, BONE); Q.gownSh.fill(g, NIGHT); }); quad(g, [-17, 34, 17, 34, 20, 62, -20, 62], NIGHT); quad(g, [-13, 34, 13, 34, 15, 58, -15, 58], BONE); quad(g, [-13, 44, 15, 50, 15, 58, -15, 58], NIGHT); for (let i = -4; i < 5; i++) { const y = 66 - i * i * 0.7; dot(g, i * 7.4, y + 3, 6, 6, NIGHT); dot(g, i * 7.4 - 0.4, y + 2.6, 4, 4, SUN); } });
      at(g, hx, hy, 0.05 - face * 0.05 + Math.sin(t * 0.8) * 0.012, 1.26, () => secretary(g, t, Q, { turn: 1 - face, chew, gone: late, brow: peek + late, smile: late, shut: leave && years >= 1 ? 0 : 0 }));
      // somebody has been on hold since breakfast
      Q.desk.draw(g); at(g, 116, 243, 0, 1.06, () => { for (const x of [-12, 12]) quad(g, [x - 5, -29, x + 5, -29, x + 5, -18, x - 5, -18], NIGHT); Q.phone.draw(g, SUN, NIGHT); dot(g, 0, -8.6, 11, 8.6, NIGHT); dot(g, 0, -8.6, 5, 4, BONE); }); at(g, 170, 246, 0.1 + (q.pick < 0 ? Math.sin(t * 34) * 0.03 : 0), 1, () => { for (const [w, c] of [[6, NIGHT], [0, SUN]]) { line(g, [[-19, -5, 8 + w], [0, -10, 8 + w], [19, -5, 8 + w]], c); for (const s of [-1, 1]) quad(g, [s * 13 - w / 2, -8 - w / 2, s * 13 + s * 12 + w / 2 * s + (s < 0 ? w / 2 : 0), -8 - w / 2, s * 25 + s * w / 2, 4 + w / 2, s * 13 - s * w / 2, 4 + w / 2], c); } }); if (!leave) for (let i = 0; i < 3; i++) { const z = Math.max(0, Math.sin(t * 9 + i)) * 6; line(g, [[162 + i * 11, 212 - z, 1], [162 + i * 11, 220, 4], [162 + i * 11, 227, 1]], BONE); }
      // the package has holes in it. Packages do not have holes for no reason
      const hop = q.pick < 0 ? smooth(1.7, 1.8, c) * (1 - smooth(2.7, 2.8, c)) : 0, open = sign ? part(u, 1.12, 1.3) : 0, shiver = hop ? Math.sin(t * 44) * 0.02 : 0;
      at(g, -117, 247, shiver, 0.98, () => { if (open) { quad(g, [-44, -66, 42, -68, 60, -84, -60, -82], NIGHT); } else if (hop) { quad(g, [-44, -86, 42, -88, 42, -60, -44, -60], NIGHT); for (const s of [-1, 1]) peep(g, s, { x: s * 13, y: -76, r: 8.6, look: q.see(-117, 160, [0.4, 0.3]), pupil: 0.5, lid: blink(c, 0.6, 0.2) }, { rim: 0, white: SUN }); }
        cut(g, Q.box, SUN, (g) => { quad(g, [-60, -13, 60, -14, 60, -8, -60, -7], HOT); Q.boxSh.fill(g, NIGHT); }); Q.hole.fill(g, NIGHT); if (!open && !hop) peep(g, -1, { x: 0, y: -38, r: 11.6, look: q.see(-117, 208, [Math.sin(t * 0.7) * 0.5 + 0.3, 0]), pupil: 0.5, lid: leave && years >= 0.9 ? 1 : Math.max(0.16, blink(t, 3.1, 0.3)) }, { rim: 0, white: BONE, lid: NIGHT });
        if (!open) at(g, 0, -64 - hop * 20, hop * -0.07, 1, () => { cut(g, Q.top, SUN, (g) => { quad(g, [18, -30, 70, -30, 70, 10, 10, 10], NIGHT); quad(g, [-8, -30, 6, -30, 7, 10, -8, 10], HOT); }); blot2(g, [0, -18, -22, -36, -26, -20, 0, -17, 24, -36, 26, -19, 0, -16], NIGHT); blot2(g, [0, -18, -18, -30, -20, -21, 0, -18, 19, -30, 21, -20, 0, -17], HOT); }); });
      if (open) { const z = spring(u, 1.12, 0.34, 2.4); at(g, -114, 138 + Math.sin(t * 1.6) * 3, 0, z, () => { at(g, 0, 0, q.calm ? 0 : t * 0.3, 1, () => bang(g, 0, 0, 44, 21, BONE)); thing(g, id, 0, 0, 62, t, Math.sin(t * 1.4) * 0.08); }); at(g, -166 + 6 * z, 238, -0.9, 1, () => { cut(g, Q.top, SUN, (g) => quad(g, [18, -30, 70, -30, 70, 10, 10, 10], NIGHT)); }); }
      // sign here
      if (!sign || u < 0.2) at(g, 6, 243, -0.02, 1, () => { quad(g, [-42, -9, 40, -10, 56, 11, -56, 12], NIGHT); quad(g, [-38, -6.6, 37, -7.6, 49, 8, -49, 9], BONE); pen(g, 'X', -8, 1, 14, 0, HOT, 'Thick'); });
      // one hand has the pen, the other one has all day
      const sl = (g, s, N) => { combed(g, s, N, 0.14, NIGHT, 5); }, off = sign ? smooth(0.12, 0.24, u) : 0, px = lerp(-46, -40, off), py = 214 + Math.sin(t * 1.5) * 1.6 + off * 22 + (q.pick < 0 ? 0 : 0); tube(g, [[-58, 220, 33], [-40, 250, 29], [px - 6, py + 20, 20]], HOT, { w: [2.6, 7], ink: NIGHT, inside: sl }); at(g, px + 18, py - 24, 0, -0.54, () => F.hold.pinch(g, LADY, { slim: 0.9, curl: 0.3 }, () => { if (off < 0.6) quill(g, 2, 2, 0.42, 1.3); }), 0.54);
      if (late < 0.5) { const T = (i) => Math.max(0, Math.sin(t * 7 - i * 0.7)) * (peek ? 0 : 5); tube(g, [[62, 222, 32], [84, 240, 29], [66, 243, 22]], HOT, { w: [2.6, 7], ink: NIGHT, inside: sl }); dot(g, 54, 239, 15, 12, NIGHT); dot(g, 53.4, 238, 12, 9.4, BONE); for (let i = 0; i < 4; i++) { const x = 40 + i * 6.4 - (i === 3 ? 1 : 0), y = 243 - T(i); tube(g, [[52 + i * 2, 236, 8], [x + 2, y - 4, 8], [x - 5, y + 2, 6.6]], BONE, { w: [1.6, 3.4], ink: NIGHT }); dot(g, x - 6, y + 2.4, 4, 2.8, HOT); } }
      if (leave) { const k = part(u, 0.5, 1.15); if (k > 0) { web(g, -72, 184, 58 * k, 1.75, 3.2); web(g, 52, 78, 52 * k, -1.3, 0.2); web(g, -58, 232, 48 * k, -1.7, -0.5); web(g, 98, 218, 44 * k, -2.9, -1.4); web(g, -160, 246, 38 * k, -1.6, -0.2); const s = 118 + Math.sin(t * 1.1) * 9; if (k >= 1) { line(g, [[-72, 0, 3], [-72, s - 8, 3]], BONE); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) line(g, [[-72, s, 3], [-72 + d * 12, s - 7 + i * 5, 3], [-72 + d * 17, s + 1 + i * 6, 1]], NIGHT); dot(g, -72, s, 8.6, 9.6, NIGHT); for (const d of [-1, 1]) peep(g, d, { x: -72 + d * 3.8, y: s + 1, r: 3.6, look: [0, 0.4], pupil: 0.5, lid: 0.3 }, { rim: 0 }); } }
        if (years > 0 && years < 1 && !q.calm) { const d = Math.sin(u * 44); if (d > 0.55) { g.globalAlpha = 1; blot2(g, [S.l - 9, -40, 0, -30, S.r + 9, -40, S.r + 9, 40, 0, 74, S.l - 9, 40], NIGHT); } } }
      if (sign && u > 0.1 && u < 1.14) signing(g, t, u, Q);
      if (late > 0) { // then you feel the gum
        const k = spring(u, 1.14, 0.3, 1.8), X = 104, Y = lerp(480, 236, k), z = part(u, 1.3, 1.4), st = spring(u, 1.36, 0.4, 3), gx = X - 20, gy = Y - 42, mx = hx + 6, my = hy + 41; at(g, X, Y, 0.03 * Math.sin(t * 1.1), 0.86, () => Q.you.draw(g));
        if (z > 0) { const sag = 20 * st + Math.sin(t * 2.2) * 5; for (const [d, col] of [[4, NIGHT], [0, ORCHID]]) { line(g, [[mx, my, 9 + d * 2], [lerp(mx, gx, 0.3 * z), lerp(my, gy, 0.3 * z) + sag * 0.8, 6 + d * 2], [lerp(mx, gx, 0.7 * z), lerp(my, gy, 0.7 * z) + sag, 7 + d * 2], [lerp(mx, gx, z), lerp(my, gy, z), 16 + d * 2]], col); if (z >= 1) { for (const [a, b, r] of [[0, 0, 19], [16, -8, 14], [-6, 15, 13], [22, 10, 12], [8, 24, 10], [34, -2, 8]]) dot(g, gx + a * st, gy + b * st, r + d, r * 0.88 + d, col); } } if (z >= 1) { line(g, [[gx - 11, gy - 2, 1], [gx - 6, gy - 11, 4.4], [gx + 5, gy - 13, 1]], BONE); if (u < 1.46 && !q.calm) bang(g, gx, gy, 66, 5, BONE, NIGHT, 11); } } }
      g.restore();
    },
  });
  /* a school pen, on a string that somebody has cut. 0,0 is where you hold it */
  function quill(g, x, y, a, z = 1) { at(g, x, y, a, z, () => { line(g, [[0, -44, 13], [0, 34, 13]], NIGHT); quad(g, [-6.5, 30, 6.5, 30, 0, 54], NIGHT); line(g, [[-0.6, -43, 7.6], [-0.6, 30, 7.6]], TEAL); quad(g, [-3.4, 32, 3, 32, 0, 45], SUN); quad(g, [-5, -46, 4, -46, 4, -34, -5, -34], HOT); }); }
  function web(g, x, y, r, a0, a1) {
    if (r < 12) return; const n = 3; for (const [d, col] of [[3, NIGHT], [0, BONE]]) { for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), R = r * (1 + (i % 2) * 0.16); line(g, [[x, y, 3 + d], [x + Math.cos(a) * R, y + Math.sin(a) * R, 3 + d]], col); } for (let j = 1; j < 3; j++) for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), m = (a + b) / 2, R = r * j / 2.5; line(g, [[x + Math.cos(a) * R, y + Math.sin(a) * R, 3 + d], [x + Math.cos(m) * R * 0.78, y + Math.sin(m) * R * 0.78, 3 + d], [x + Math.cos(b) * R, y + Math.sin(b) * R, 3 + d]], col); } }
  }
  /* o: turn 1 she looks the other way .. 0 at you, chew -1..1, brow, smile, gone: the gum is not in there any more */
  function secretary(g, t, Q, o) {
    const T = o.turn, X = 15 * T; blot2(g, [-58, -20, 58, -20, 58, 26, 44, 56, 30, 74, -30, 74, -44, 56, -58, 26], NIGHT);        // her neck is in the shade of all that hair
    for (const s of [1, -1]) { if (s < 0 || T < 0.5) { const ex = s < 0 ? -41 + T * 7 : 42; dot(g, ex, 5, 9.6, 13, NIGHT); dot(g, ex - 0.6, 4, 6.4, 9.6, BONE); const sw = Math.sin(t * 2.6 + s) * 2.4; dot(g, ex + s * 4 + sw, 35, 8.4, 8.4, NIGHT); dot(g, ex + s * 4 + sw - 0.4, 34.6, 5.6, 5.6, SUN); } }
    const j = o.chew * (1 - o.gone); at(g, X * 0.5 + j * 3.4, 6 + Math.abs(j) * 2.6, 0, 1, () => { g.save(); g.beginPath(); g.rect(-70, 2, 140, 80); g.clip(); cut(g, Q.face, BONE, (g) => Q.faceSh.fill(g, NIGHT)); g.restore(); }); at(g, X * 0.5, 0, 0, 1, () => { g.save(); g.beginPath(); g.rect(-70, -70, 140, 80); g.clip(); cut(g, Q.face, BONE, (g) => Q.faceSh.fill(g, NIGHT)); g.restore(); quad(g, [-40.4, 7, 30, 7, 30, 14, -40, 14], BONE); });
    dot(g, X * 0.9 + 27, 20, 8, 5, HOT); dot(g, X * 0.9 - 24, 21, 8, 5, HOT);
    // her glasses have wings
    const ey = -4; for (const s of [-1, 1]) { const k = s > 0 ? 1 - T * 0.12 : 1, x = X * 0.7 + s * 19.6; at(g, x, ey, 0, 1, () => { g.scale(s * k, 1); quad(g, [-17, -12, 10, -16, 31, -28, 23, 6, 12, 18, -8, 18, -18, 7], NIGHT); quad(g, [-14.6, -9.6, 10.6, -13.2, 26, -22.6, 20, 5, 11, 15.6, -7, 15.6, -15.4, 6], SUN); });
      peep(g, s, { x, y: ey + 2, r: 10.6 * (s > 0 ? 1 - T * 0.08 : 1), look: [lerp(0, 0.86, T), lerp(0.1, -0.2, T)], pupil: 0.44, lid: Math.max(lerp(0.26, 0.46, T), blink(t, 3.9, 0.8)), low: o.smile * 0.2 }, { rim: 2.4, lid: ORCHID }); line(g, [[x - s * 11, ey - 23 - o.brow * 5, 1], [x + s * 4, ey - 29 - o.brow * 6, 4.2], [x + s * 20 * k, ey - 24 - o.brow * 3, 1]], NIGHT); }
    // a nose that has been held high for thirty years
    blot2(g, [X - 3, 4, X + 4 + T * 6, 6, X + 8 + T * 20, 11, X + 8 + T * 18, 19, X, 19, X - 5, 17, X - 3, 4], NIGHT); blot2(g, [X - 0.6, 6, X + 4 + T * 5, 9, X + 5 + T * 18, 12, X + 5 + T * 16, 16, X + 1, 16, X - 2, 15, X - 0.6, 6], BONE);
    const my = 31 + Math.abs(j) * 3; at(g, X * 0.8 + j * 4, my, j * 0.1, 1, () => { if (o.smile > 0.5) { blot2(g, [-18, -4, -9, -3, 0, -1, 9, -3, 18, -4, 11, 9, 0, 12, -11, 9, -18, -4], NIGHT); blot2(g, [-14, -2, 0, 2, 14, -2, 9, 7, 0, 9, -9, 7, -14, -2], HOT); quad(g, [-9, 1, 9, 1, 7, 4.6, -7, 4.6], BONE); } else { const s = 1 + j * 0.16; blot2(g, [-13 * s, 0, -6, -8, 0, -4, 6, -8, 13 * s, 0, 6, 9, 0, 9, -6, 9, -13 * s, 0], NIGHT); blot2(g, [-9 * s, 0, -5, -5, 0, -1.6, 5, -5, 9 * s, 0, 5, 6, 0, 6, -5, 6, -9 * s, 0], HOT); line(g, [[-9, 0.4, 1], [0, 1.6, 3], [9, 0.4, 1]], NIGHT); if (j > 0.2) dot(g, 2, 1, 4.4 * j + 2, 3 * j + 1.6, ORCHID); } });
    // it holds everything she has confiscated
    at(g, X * 0.24, 0, Math.sin(t * 5.2) * 0.008, 1, () => { at(g, -52, -62, -0.95, 0.66, () => quill(g, 0, 0, Math.PI)); at(g, 26, -100, 0.42, 0.8, () => { line(g, [[0, 24, 5.4], [0, -8, 5.4]], NIGHT); dot(g, 0, -20, 14, 14, NIGHT); dot(g, 0, -20, 10.4, 10.4, SUN); line(g, [[-5, -20, 2], [0, -25, 3], [5, -20, 2.4], [0, -16, 1.4]], HOT); }); at(g, -22, -101, -0.3, 0.8, () => { quad(g, [-7, 18, -9, -22, 8, -23, 7, 18], NIGHT); quad(g, [-4, 18, -5.4, -19, 4.6, -20, 4, 18], BONE); for (const y of [-14, -5]) quad(g, [-5, y, 1, y, 1, y + 3.4, -5, y + 3.4], NIGHT); });
      cut(g, Q.hive, HOT, (g) => { Q.hiveLn.fill(g, NIGHT); Q.hiveSh.fill(g, NIGHT); Q.hiveHi.fill(g, BONE); }); for (const s of [-1, 1]) at(g, s * 47, 4, 0, 1, () => { g.scale(s * 0.86, 0.86); cut(g, Q.flip, HOT, (g) => quad(g, s > 0 ? [-20, 14, 60, 4, 60, 60, -20, 60] : [-20, 24, 60, 16, 60, 60, -20, 60], NIGHT)); });
      cut(g, Q.band, TEAL, (g) => quad(g, [26, -60, 80, -60, 80, 0, 20, 0], NIGHT)); at(g, -34, -37, -0.3, 1, () => { for (const [d, c] of [[4, NIGHT], [0, TEAL]]) for (const s of [-1, 1]) blot2(g, [0, 0, s * (12 + d), -13 - d, s * (20 + d), -8 - d, s * (20 + d), 8 + d, s * (12 + d), 12 + d, 0, 0], c); dot(g, 0, 0, 7, 7, NIGHT); dot(g, 0, 0, 4.4, 4.4, SUN); }); });
  }
  /* the real one takes her half as long */
  function signing(g, t, u, Q) {
    const inn = spring(u, 0.1, 0.24, 1.4), out = inCubic(part(u, 0.98, 1.14)), k = part(u, 0.28, 0.84), n = Q.mom.reduce((a, q) => a + q.length, 0); let left = Math.floor(k * n), tip = Q.mom[0][0];
    at(g, lerp(6, -4, inn) - out * 60, lerp(243, 168, inn) + out * 420, -0.05 - out * 0.7, lerp(0.35, 1, inn), () => { Q.sheet.draw(g, BONE, NIGHT); pen(g, 'I am a grown-up.', -16, -68, 23, 0, NIGHT, 'Hand'); line(g, [[-104, -46, 1.6], [0, -48, 3], [84, -47, 1.6]], NIGHT); pen(g, 'X', -106, 32, 27, 0, HOT, 'Thick'); line(g, [[-90, 66, 2], [0, 65, 4], [94, 66, 2]], NIGHT);
      for (const q of Q.mom) { if (left <= 0) break; const m = Math.min(q.length, left); left -= q.length; tip = q[m - 1]; line(g, q.slice(0, Math.max(2, m)).map((p, i) => [p[0], p[1], 3.4 + 2.6 * Math.abs(Math.sin(i * 0.22))]), PEN); }
      const hx = tip[0], hy = tip[1]; if (u < 0.98) { const aw = part(u, 0.86, 0.98) * 260; at(g, hx + aw * 0.4, hy + aw, 0, 1, () => { BT.Hero.sleeve(g, [[210, 340, 70], [150, 160, 52], [91, 18, 27]]); at(g, 13, -26, -0.13, 0.8, () => F.hold.write(g, MINE, {}, () => at(g, 0, 0, 0.13, 1.25, () => quill(g, 12, -23, 0.47, 1)))); }); }
      if (u > 0.86) { const z = part(u, 0.86, 0.92); at(g, 78, 68, 0.24, 2 - z * 1.14, () => { if (z >= 1) { ring3(g, 0, 0, 33); pen(g, 'OK', 0, 1, 29, 0, HOT, 'Thick'); } }); } });
  }
  const ring3 = (g, x, y, r) => { const L = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU * 1.03; L.push([x + Math.cos(a) * r, y + Math.sin(a) * r, 5]); } line(g, L, HOT); };
})(window.BT = window.BT || {});

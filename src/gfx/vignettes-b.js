/* TIC TAC GO: what happens in the hallway, the second lot: closet armwrestle answers forge. (The first seven are in vignettes-a.js, the rest in vignettes-c.js.)
   build, draw, free, dur, picks and the box they are drawn in: see the head of vignettes-a.js. The stage and the tools come from there as well
   (BT.VignetteKit).

   closet      a mop in curlers, in love with a floor. BLUSH
   armwrestle  a small girl, a very big belt, and what is left of the sixth grade. FROST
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

  // ============================================================ 2 ARM WRESTLING. The table is too big for her, the belt is too big for her, and you are next
  const FROST = '#8fd6ff', LITTLE = { fill: SUN, ink: NIGHT, nail: BONE, hi: BONE }, HERS = Object.assign({ nails: 1 }, LITTLE), SORE = { fill: HOT, ink: NIGHT, nail: BONE, hi: BONE }, KX = 4, HELD = 0.68;
  scene('armwrestle', {
    picks: ['candy', 'thing'], dur: [1.8, 1.8], eye: () => 160,
    make(Q) {
      Q.back = bake((g) => { g.fillStyle = FROST; g.fillRect(S.l - 20, S.t - 20, 700, 500); quad(g, [168, -60, 280, -60, 280, 300, 146, 300], NIGHT); }, all());
      // everything she has won so far. The shelf knows it
      Q.cup = form('-17,-46! 17,-46! 16,-27 5,-15 5,-9! 13,-6! 13,0! -13,0! -13,-6! -5,-9! -5,-15 -16,-27', { w: [1.6, 3.6] }); Q.star = form('0,-26! 6.4,-9 25,-8! 10.6,3 16,21! 0,10.6 -16,21! -10.6,3 -25,-8! -6.4,-9', { w: [1.6, 4] });
      Q.shelf = bake((g) => {
        g.fillStyle = NIGHT; g.beginPath(); g.moveTo(-260, -60); g.lineTo(260, -60); for (let x = 260; x > -270; x -= 20) g.lineTo(x, SAG(x) + 4); g.closePath(); g.fill();
        [[-216, 1, 0.9], [-160, 0, 0.98], [-104, 1, 0.94], [-50, 0, 1.04], [6, 1, 1.04], [62, 0, 1], [118, 1, 0.94], [172, 0, 0.98], [226, 1, 0.9]].forEach(([x, k, z]) => at(g, x, SAG(x), (KX - x) * 0.0012, z, () => trophy(g, Q, k)));
        for (const [c, w] of [[NIGHT, 17], [TEAL, 9]]) line(g, [-260, -170, -90, KX, 90, 170, 260].map((x) => [x, SAG(x) + 5, w]), c);
      }, all());
      // a table for grown-ups. It goes all the way across, and she is behind it
      Q.table = bake((g) => {
        quad(g, [-250, 278, 250, 278, 250, 360, -250, 360], NIGHT); quad(g, [-252, 209, 252, 207, 252, 290, -252, 290], NIGHT); quad(g, [-252, 213.6, 252, 211.6, 252, 283, -252, 285], BONE);
        quad(g, [-252, 288.6, 252, 286.6, 252, 298, -252, 300], TEAL);
        for (const [x, y, l] of [[-196, 226, 40], [-60, 277, 46], [-22, 229, 30], [-170, 272, 30], [10, 279, 28], [176, 232, 34], [196, 274, 40]]) line(g, [[x, y, 1], [x + l * 0.5, y + 1, 3], [x + l, y, 1]], NIGHT);
      }, [-250, 200, 250, 344]);
      // her
      Q.head = form('0,-52 -34,-43 -52,-10 -53,12 -42,37 -20,49 0,51 20,49 42,37 53,12 52,-10 34,-43', { w: [3, 7.6] }); Q.headSh = blot('30,-70! 80,-70! 80,70! 4,70! 32,44 42,14 41,-20');
      Q.milk = form('-20,25.4 -16,19.4 -8,16.8 0,19.4! 8,16.8 16,19.4 20,25.4 13,23.8 6,22.8 -6,22.8 -13,23.8', { w: [1.3, 2], rough: 0.1 });
      Q.hair = form('-57,10! -62,-14 -52,-46 -28,-65 0,-69 28,-65 52,-46 62,-14 57,10! 51,-6 45,-26 26,-41 -4,-52! -26,-40 -45,-25 -51,-6', { w: [2.8, 7] });
      Q.tail = form('0,-7! 14,-17 30,-21 43,-21! 38,-11! 50,-6! 42,1! 47,11! 35,11! 30,19 14,14 0,7!', { w: [2.6, 6] });
      Q.loop = form('0,0! 6,-9 19,-13 21,0 18,11 7,8', { w: [2, 4.6] });
      Q.shirt = form('-14,48! -34,56 -40,74 -42,120! 42,120! 40,74 34,56 14,48!', { w: [2.8, 7] });
      // the belt
      Q.plate = form('0,-43! 14,-34 35,-36! 40,-26 53,-20! 48,0 53,20! 40,26 35,36! 14,35 0,43! -14,35 -35,36! -40,26 -53,20! -48,0 -53,-20! -40,-26 -35,-36! -14,-34', { w: [3, 7.6] });
      Q.side = form('-13,-18! 13,-18! 17,0 13,18! -13,18! -17,0', { w: [2.4, 5.8] });
      Q.strap = form('10,-22! 60,-22 106,-22! 116,0 106,22! 60,23 10,24!', { w: [2.4, 6.4] });
      Q.belt = bake((g) => belt(g, Q), [-70, -56, 130, 62], { zoom: 1.2 });
      Q.carton = form('-15,-20! 14,-20! 15,24! -15,25!', { w: [2.2, 5.4] }); Q.roof = form('-15,-20! -10,-34! 10,-34! 14,-20!', { w: [2, 4.6] });
      // ice for the one who was before you
      Q.bag = form('-28,4 -26,-12 -12,-19 -6,-25! 6,-25! 12,-19 27,-11 29,4 16,13 -14,14', { w: [2.4, 6] });
      Q.ice = bake((g) => icebag(g, Q), [-36, -36, 36, 22], { zoom: 1.2 });
      Q.sore = bake((g) => { g.scale(0.6, 0.5); F.hand(g, { curl: [0, 0, 0, 0], spread: 1.3, thumb: -1, tuck: 0.1, lean: 0 }, SORE, { shade: false }); }, [-60, -90, 60, 30], { zoom: 1.2 });
    },
    draw(g, t, q, Q) {
      const u = q.u, on = q.pick >= 0, won = on && q.won, slam = won ? 0.8 : 0.4, hit = on && u >= slam, strain = on && !hit ? smooth(0.2, 0.28, u) : 0, jolt = hit ? 1 - part(u, slam, slam + 0.4) : 0;
      const c = q.clock % 6.4, sip = on ? smooth(0.08, 0.22, u) * (won ? 1 - smooth(0.5, 0.58, u) : 1) : smooth(3.6, 3.9, c) * (1 - smooth(5, 5.3, c)), come = on ? 0 : smooth(0.6, 0.8, c) * (1 - smooth(2.3, 2.6, c));
      const joy = won && hit ? smooth(1.2, 1.36, u) : 0, down = won && hit && u < 1.2, br = Math.sin(t * 1.7) * 1.1, slip = won && hit ? spring(u, slam + 0.06, 0.4, 1.4) : 0;
      g.save(); quake(g, t, hit ? 1.5 * jolt : strain * 0.3); Q.back.draw(g); Q.shelf.draw(g, 0, jolt * Math.sin(u * 50) * 3);
      torso(g, Q, br); Q.table.draw(g);
      // the belt hangs over her shoulder, and the rest of it lies on the table
      dot(g, 80 + slip * 12, 266 + slip * 6, 60, 9, NIGHT, 0.2); { const q2 = [[56 + slip * 6, 228 + slip * 10, 40], [27 + slip * 16, 211 + slip * 8, 39], [21 + slip * 34, 192 + slip * 18, 36], [36 + slip * 42, 174 + slip * 28, 30]]; tube(g, q2, HOT, { w: [2.4, 5.6], ink: NIGHT, inside: (g, s, N) => { for (const d of [-1, 1]) for (let i = 1; i < s.length - 1; i += 3) line(g, [[s[i][0] + N[i][0] * d * s[i][2] * 0.36, s[i][1] + N[i][1] * d * s[i][2] * 0.36, 3], [s[i + 1][0] + N[i + 1][0] * d * s[i + 1][2] * 0.36, s[i + 1][1] + N[i + 1][1] * d * s[i + 1][2] * 0.36, 3]], BONE); } }); }
      head(g, t, Q, { br, grin: on ? (down ? 1 : 0) : come, look: down ? [-0.7, 0.7] : joy ? [0, 0.1] : q.see(KX, 122, [0, 0.12]), lid: won && u > 0.5 ? 0 : 0.08 + sip * 0.12 + (hit ? 0.09 : 0), joy, sip, tilt: sip * 0.05 + (down ? -0.05 : 0) });
      // milk. Now and then she has some, and does not take her eyes off you
      const mx = 93 - sip * 20, my = 168 + sip * 13; tube(g, [[97, 236, 17], [mx + 25, my + 44, 15], [mx + 22, my + 30, 12], [mx + 20, my + 20, 9]], SUN, { w: [1.8, 4], ink: NIGHT }); at(g, mx, my, 0.05 - sip * 0.05, 1.04, () => { tube(g, [[-2, -30, 4.6], [-7 - sip * 2, -47, 4.6], [-34 - sip * 5, -44 + sip * 15, 4.6]], BONE, { w: [1.6, 2.6], ink: NIGHT, blunt: 0.2, step: 3, inside: (g, a, N) => F.stripes(g, a, N, { gap: 4, color: HOT, bow: 0.6, end: 1 }) }); cut(g, Q.roof, HOT, null); cut(g, Q.carton, BONE, (g) => { quad(g, [-20, -14, 20, -14, 20, 2, -20, 2], HOT); quad(g, [10, -30, 30, -30, 30, 40, 10, 40], NIGHT); pen(g, 'MILK', -3, -5.6, 9.4, 0, BONE, 'Thick'); }); });
      at(g, mx + 14, my + 15, 0.06, -0.34, () => F.hold.wrap(g, LITTLE, { wrist: [-26, 56], long: 0.9 }), 0.34); line(g, [[mx + 22, my + 27, 8], [mx + 21, my + 33, 11], [mx + 23, my + 42, 11]], SUN);
      at(g, 68 + slip * 10, 232 + slip * 12, 0.2 + slip * 0.16 + jolt * 0.02 * Math.sin(u * 40), 0.92, () => Q.belt.draw(g));
      /* her right arm. The elbow stands on the table, the hand waits a little above and in front of her. ang: how far it has been pushed over, to the left if you win, to the right if you do not. pull: her elbow gives way, on a narrow screen more, or nobody would see her hand land. Its hand is the one of the clasp
         from the beginning, only open: grip 0 .. 1 closes it round yours */
      const shake = strain ? Math.sin(t * 60) * 2 : 0, ang = !on ? Math.sin(t * 1.2) * 0.025 : !hit ? (won ? track(u, [[0.2, 0], [0.4, 0.16], [0.6, -0.1], [0.72, -0.4], [slam, -1.75]]) : track(u, [[0.2, 0], [0.36, -0.05], [slam, 1.2]])) : won ? lerp(-1.75, 0, outBack(part(u, 1.3, 1.56))) : lerp(1.2, 0, part(u, slam + 0.1, slam + 0.26));
      const L = 80 - Math.max(0, -ang) * 13, lean = 0.28 + ang, pull = clamp(196 - q.half, 34, 76), ex = EX + smooth(0.3, 1.7, -ang) * pull, cx = ex + Math.sin(lean) * L + shake, cy = EY - Math.cos(lean) * L, tilt = hit ? ang * 0.95 : ang * 0.5, twice = come * Math.pow(Math.max(0, Math.sin((c - 0.8) * 7.4)), 0.8);
      const grip = !on ? twice * 0.5 : hit ? (won && u < 1.3 ? 0.2 : 0) : smooth(0.1, 0.2, u), W = ([a, b, w]) => [cx + (Math.cos(tilt) * a - Math.sin(tilt) * b) * HELD, cy + (Math.sin(tilt) * a + Math.cos(tilt) * b) * HELD, w * HELD], M = (a, b) => W(a.map((v, i) => lerp(v, b[i], grip)));
      const come2 = on && !hit ? outCubic(part(u, 0, 0.16)) : 0, X = lerp(60, cx, come2), Y = lerp(390, cy, come2);
      dot(g, ex + 10, EY + 9, 26, 5.6, NIGHT, -0.04); tube(g, [[KX - 38, 196, 17], [(KX - 38 + ex) / 2 - 4, 232, 17], [ex, EY, 18]], SUN, { w: [2.2, 5.8], ink: NIGHT }); sleeve2(g, -1, br);
      if (on && !hit && grip < 1) at(g, X, Y, tilt, HELD, () => reach(g, MINE, grip));
      { const w0 = W([-19, 42, 0]); tube(g, [[ex, EY, 18], [lerp(ex, w0[0], 0.55), lerp(EY, w0[1], 0.55), 18.5], M([-20, 42, 25], [-19, 40, 25.7]), M([-24, 10, 47], [-31, 8, 42]), M([-30, -16, 42], [-28, -18, 35])], SUN, { w: [2.2, 5.8], ink: NIGHT, round: 1 }); }
      at(g, cx, cy, tilt, HELD, () => thumb(g, LITTLE, grip));
      if (!on || hit) at(g, cx, cy, tilt, HELD, () => fingers(g, LITTLE, grip));
      // what it is about. What you lose lies beside her elbow, what you win on your side
      if (on) { const a = outCubic(part(u, 0, 0.14)), id = q.item || q.give; if (q.pick === 0) for (let i = 0; i < (won && hit ? 6 : 3); i++) { const k = hit ? part(u, slam, slam + 0.46 + i * 0.05) : 0, x = -44 + i * 26, y = 268 - (i % 2) * 4, to = won ? [-60 + (i % 4) * 25 + (i > 3 ? 13 : 0), i > 3 ? 250 : 268] : [-60 + i * 24, 237 - (i % 2) * 4]; sweet(g, lerp(i > 2 ? 0 : x, to[0], k), lerp(lerp(340, i > 2 ? 268 : y, a), to[1], k) - Math.sin(k * Math.PI) * (26 + i * 5), 11.4, i + k * (won ? 6 : -6)); }
        else if (!hit) thing(g, id, -20, lerp(340, 256, a), 50, t, 0.1); else if (won) { const k = spring(u, slam + 0.12, 0.3, 2.6), sq = 1 + Math.sin(u * 30) * 0.24 * (1 - part(u, slam, slam + 0.5)); at(g, -14, 250, 0, 1, () => { at(g, 0, 0, q.calm ? 0 : t * 0.3, k, () => bang(g, 0, 0, 46, 21, SUN)); g.scale(sq, 2 - sq); thing(g, id, 0, 0, 62 * k, t, Math.sin(t * 1.4) * 0.06); }); } else at(g, -38, 227 + (q.off || 0) * 110, 0.02, 1, () => { const k = spring(u, slam, 0.24, 2); g.scale(1.45, 0.3 + (1 - k) * 0.5); thing(g, id, 0, 0, 48, t); }); }
      // the ones who were before you, on our side of the table. The near one makes room for you, the far one only when it comes his way
      if (q.half > 150) { const k = won ? part(u, 0.5, slam) : 0; if (k < 1) sore(g, t, Q, -KX - clamp(q.half - 44, 138, 170) - k * 50, 278 + k * k * 170, 0.2, 0, jolt); }
      if (on ? u < 0.4 : 1) { const k = on ? part(u, 0, 0.3) : 0; sore(g, t + 0.6, Q, -46 - k * 40, 285 + k * k * 170, 0.42, 1, 0); }
      // and yours
      if (on && !hit) { const r = tilt, wx = X + (Math.cos(r) * 53 - Math.sin(r) * 56) * HELD, wy = Y + (Math.sin(r) * 53 + Math.cos(r) * 56) * HELD; BT.Hero.sleeve(g, [[124, 396, 62], [lerp(80, wx + 32, 0.5) + shake, lerp(318, wy + 50, 0.5), 47], [wx, wy, 28]]); at(g, X, Y, r, HELD, () => clasp(g, MINE)); at(g, cx, cy, r, HELD, () => fingers(g, HERS, grip));
        if (strain) for (let i = 0; i < 4; i++) { const k2 = (t * 2.4 + i * 0.25) % 1, a = -2.24 + i * 0.6; drip(g, X + Math.cos(a) * (40 + k2 * 40), Y - 16 + Math.sin(a) * (40 + k2 * 40), 5 * Math.max(0, 1 - k2), a, BONE, NIGHT); } }
      if (hit && !won) { // nobody saw it happen
        const k = spring(u, slam, 0.2, 2.4), th = 1 + Math.max(0, Math.sin(t * 5)) * 0.05, off = (q.off || 0) * (q.off || 0) * 190; g.save(); g.translate(off * 0.4, off); dot(g, -8, 279, 50, 6, NIGHT); BT.Hero.sleeve(g, [[104, 392, 64], [74, 330, 54], [32, 283, 36]], { start: 1 });
        at(g, 29, 268, -1.36, 1, () => { g.scale(0.58 + (1 - k) * 0.2, 0.8 * th); F.hand(g, { curl: [0, 0, 0, 0], spread: 1.4, thumb: -0.8, tuck: 0.1, lean: 0 }, SORE, { shade: false }); });
        if (u < slam + 0.09 && !q.calm) bang(g, -6, 252, 100, 5, SUN, NIGHT, 12); else for (let i = 0; i < 3; i++) { const a = t * 2.6 + i * 2.1; bang(g, -8 + Math.cos(a) * 24, 248 + Math.sin(a) * 8, 8, 3 + i, SUN, NIGHT, 5); } g.restore(); }
      if (hit && won && u < slam + 0.1 && !q.calm) bang(g, -146 + pull, 254, 96, 5, SUN, NIGHT, 12);
      g.restore();
    },
  });
  /* where her elbow stands, and how low the shelf hangs at x */
  const EX = -96, EY = 262, SAG = (x) => 53 - (x - KX) * (x - KX) * 0.00055;
  /* k 0 a cup, 1 a star on a stand. One piece each, and it stands on 0,0 */
  function trophy(g, Q, k) {
    if (!k) { for (const s of [-1, 1]) line(g, [[s * 11, -40, 6], [s * 25, -39, 6], [s * 23, -26, 6], [s * 9, -21, 6]], SUN); cut(g, Q.cup, SUN, (g) => { line(g, [[-11, -41, 1], [-10, -31, 4], [-5, -23, 1]], BONE); quad(g, [-13, -5, 13, -5, 13, 1, -13, 1], BONE); }, SUN); at(g, 2, -34, 0, 0.3, () => Q.star.inn.fill(g, NIGHT)); }
    else { quad(g, [-14, -10, 14, -10, 15, 1, -15, 1], BONE); quad(g, [-4.6, -26, 4.6, -26, 4.6, -9, -4.6, -9], SUN); at(g, 0, -33, 0, 0.86, () => { Q.star.draw(g, SUN, SUN); line(g, [[-14, -5, 1], [-5, -7, 3.6], [-1, -15, 1]], BONE); }); }
  }
  /* a championship belt, made for somebody four times as wide. 0,0 is the middle of its plate */
  function belt(g, Q) {
    cut(g, Q.strap, HOT, (g) => { for (const s of [-1, 1]) for (let i = 0; i < 7; i++) quad(g, [i * 20, s * 17.6 - 1.5, 10 + i * 20, s * 17.6 - 1.5, 10 + i * 20, s * 17.6 + 1.5, i * 20, s * 17.6 + 1.5], BONE); });
    at(g, 77, 0, 0, 0.94, () => { cut(g, Q.side, SUN, (g) => quad(g, [11, -40, 40, -40, 40, 40, 9, 40], NIGHT)); at(g, -1, 0, 0, 0.46, () => Q.star.draw(g, BONE, NIGHT)); });
    cut(g, Q.plate, SUN, (g) => { quad(g, [42, -60, 80, -60, 80, 60, 35, 60], NIGHT); line(g, [[-44, -15, 1], [-40, -22, 4], [-31, -30, 4], [-14, -30, 1]], BONE); });
    dot(g, 1.4, -8.6, 28.4, 25.4, NIGHT); dot(g, 0, -10, 24, 21.4, HOT); flex(g, 0, -10, 0.82);
    form('-46,12! 46,12! 41,21! 46,32! -46,32! -41,21!', { w: [2, 5.4] }).draw(g, BONE, NIGHT); pen(g, 'CHAMP', 0, 22.6, 19.6, 0, NIGHT, 'Thick');
  }
  /* an arm that has eaten its spinach */
  const flex = (g, x, y, z) => at(g, x, y, 0, z, () => { for (const [d, c] of [[5, NIGHT], [0, BONE]]) { line(g, [[-19, 13, 10 + d], [-4, 13, 11 + d], [11, 12, 11 + d], [14, -4, 9 + d], [9, -13, 8 + d]], c); dot(g, -18, 13, 4.8 + d / 2, 4.8 + d / 2, c); dot(g, -4, 6, 10 + d / 2, 9 + d / 2, c); dot(g, 5, -14, 8 + d / 2, 7 + d / 2, c); } line(g, [[-12, 4, 1], [-4, -0.6, 3], [4, 5, 1]], NIGHT, 3); });
  /* the sleeve of a plain T-shirt with a red hem. It has no line where it grows out of the shirt */
  const sleeve2 = (g, s, br) => tube(g, [[KX + s * 18, 190 + br * 0.4, 14], [KX + s * 31, 192, 20], [KX + s * 46, 202, 23]], BONE, { w: [2.2, 5.6], ink: NIGHT, blunt: 0.3, root: 16, inside: (g, a, N) => { const e = a.length - 1, d = [N[e][1] * s, -N[e][0] * s], n = a[e]; g.strokeStyle = HOT; g.lineWidth = 6; g.beginPath(); g.moveTo(n[0] + N[e][0] * 20 , n[1] + N[e][1] * 20); g.lineTo(n[0] - N[e][0] * 20, n[1] - N[e][1] * 20); g.stroke(); if (s > 0) quad(g, [KX + 40, 160, KX + 70, 160, KX + 70, 230, KX + 34, 230], NIGHT); } });
  /* a right hand that has already been, flat on the table: red, thick, and warm. ice 1 with something cold on it. x, y is its wrist, the sleeve comes from our side */
  function sore(g, t, Q, x, y, turn, ice, jolt) {
    const th = 1 + Math.max(0, Math.sin(t * 5)) * 0.06; dot(g, x + 14, y - 12, 34, 7, NIGHT);
    tube(g, [[x - 40, y + 90, 40], [x - 14, y + 40, 34], [x, y + 6, 26]], ice ? TEAL : FROST, { w: [2.4, 6], ink: NIGHT });
    at(g, x, y - jolt * 7, turn, th, () => Q.sore.draw(g)); if (ice) at(g, x + Math.sin(turn) * 26, y - Math.cos(turn) * 25, turn * 0.4, 0.84, () => Q.ice.draw(g));
  }
  /* arm wrestling with two right hands, seen by one of the two (checked against photographs). Your hand stands on the right with its palm to the left, away from you; hers is on the left, and her four fingers
     come round towards you and lie across the back of yours, the tips on the right, the first one on top. Your thumb looks out above it. 0,0 is the middle of the two hands, your arm comes from below on the right,
     hers from straight below, behind yours (and is drawn before this, wrist and all). What is hers in it: thumb(), before your hand, and fingers(), after it */
  function clasp(g, S) {
    const w = { w: [1.6, 5.4], ink: NIGHT };
    tube(g, [[58, 62, 33], [40, 34, 38], [26, 2, 49], [16, -26, 46]], S.fill, { ...w, root: 1, inside: (g, s, N) => combed(g, s, N, 0.24, NIGHT, 5) });
    tube(g, [[12, -26, 21], [-1, -46, 19.4], [-7, -68, 15]], S.fill, { ...w, root: 10 }); line(g, [[-12, -50, 0.8], [-4, -52, 2.6], [3, -50, 0.8]], NIGHT);
  }
  /* your fingers on their way round the far side of her hand: drawn before her arm. Once she has closed hers nobody sees them any more */
  function reach(g, S, k) { for (let i = 3; i >= 0; i--) tube(g, [[20, -38 + i * 14, 17], [-6 + k * 14, -52 + i * 13 + k * 24, 17], [-30 + k * 26, -48 + i * 13 + k * 26, 13]], S.fill, { w: [1.6, 5.4], ink: NIGHT, root: 4 }); }
  /* her four fingers, k 0 half open and waiting .. 1 closed round your hand. Each: knuckle, joint, tip, how thick */
  const OPEN = [[-14, -26, -8, -53, 12, -61, 16.4], [-27, -26, -25, -59, 2, -74, 17], [-39, -16, -42, -49, -18, -68, 16.4], [-46, 0, -56, -26, -38, -48, 14.4]], SHUT = [[-34, -36, -14, -44, 9, -34, 16.4], [-45, -19, -14, -29, 27, -24, 17], [-46, 0, -12, -13, 33, -10, 16.4], [-39, 18, -10, 3, 29, 4, 14.4]];
  const fingers = (g, S, k) => { if (k < 0.6) { quad(g, [-47, 3, -42, -22, -16, -38, 0, -28, 3, -8, -12, 8, -32, 8], S.fill); line(g, [[-6, -39, 3], [2, -30, 6], [1, -16, 4], [3, -5, 1]], NIGHT); line(g, [[-30, 0, 0.8], [-16, -5, 3.4], [-8, 7, 1]], NIGHT); } for (let i = 3; i >= 0; i--) { const [a, b, c, d, e, f, z] = mix(OPEN[i], SHUT[i], k); F.hold.digit(g, [[a, b, z * 1.12], [c, d, z * 1.04], [e, f, z * 0.88]], S, { root: 12 * (1 - k), round: k > 0.5, w: [1.6, 5.4], bare: k < 0.6 }); } if (k < 0.3) { dot(g, -43, -11, 5, 7, S.fill, -0.3); dot(g, -31, -24, 4, 4, S.fill); } };
  const thumb = (g, S, k) => { tube(g, [[-10, 18, 24], [8, -4, 20], [14 - k * 4, -30 + k * 8, 15]], S.fill, { w: [1.6, 5.4], ink: NIGHT, root: 18 }); line(g, [[-32, 0, 0.8], [-16, -4, 3.4], [-8, 8, 1]], NIGHT); };
  function icebag(g, Q) { cut(g, Q.bag, FROST, (g) => { quad(g, [21, -40, 50, -40, 50, 40, 14, 40], NIGHT); line(g, [[-22, -2, 1], [-19, -10, 4], [-10, -14, 1]], BONE); for (const [a, b, r] of [[-11, -3, 0.2], [4, -1, -0.3], [-4, 7, 0.5]]) at(g, a, b, r, 1, () => { quad(g, [-6, -5, 5, -6, 6, 4, -5, 6], NIGHT); quad(g, [-4, -3.4, 3.4, -4, 4, 2.4, -3.4, 4], BONE); }); }); dot(g, 0, -25, 11, 5.4, NIGHT); dot(g, -0.6, -25.6, 8, 3, HOT); }
  /* Brick's little sister. First what is below the chin: the table comes in front of it, and the belt over it */
  function torso(g, Q, br) {
    at(g, KX, 122 + br * 0.4, 0, 1, () => cut(g, Q.shirt, BONE, (g) => { quad(g, [28, 40, 60, 40, 60, 130, 24, 130], NIGHT); line(g, [[-24, 44, 5], [0, 58, 6], [24, 44, 5]], HOT); pen(g, '7', -14, 76, 26, 0, HOT, 'Thick'); })); sleeve2(g, 1, br);
  }
  /* o: br how she breathes, look, lid, joy 0..1, sip 0..1, grin 0..1, tilt */
  function head(g, t, Q, o) {
    at(g, KX + o.sip * 5, 122 + o.br + o.sip * 3, Math.sin(t * 0.8) * 0.014 + o.tilt, 1, () => {
      for (const s of [-1, 1]) at(g, s * 47, -36, s * (-0.42 + Math.sin(t * 1.7 + s) * 0.05), 1, () => { g.scale(s, 1); cut(g, Q.tail, HOT, (g) => { quad(g, [-10, 9, 24, 9, 60, 3, 60, 50, -10, 50], NIGHT); line(g, [[6, -3, 1], [20, -8, 3.6], [34, -9, 1]], NIGHT); }); });
      for (const s of [-1, 1]) { dot(g, s * 53, 14, 10, 12, NIGHT); dot(g, s * 52, 13, 6.6, 8.6, s < 0 ? SUN : NIGHT); }
      cut(g, Q.head, SUN, (g) => Q.headSh.fill(g, NIGHT)); for (const [x, y] of [[-40, 17], [-33, 22], [-42, 26], [31, 20], [36, 26]]) dot(g, x, y, 2, 2, HOT);
      cut(g, Q.hair, HOT, (g) => { blot2(g, [36, -80, 80, -80, 80, 20, 40, 20, 50, -10, 44, -30, 34, -48], NIGHT); for (const [a, b, c2, d] of [[-12, -55, -36, -47], [-10, -63, -34, -59]]) line(g, [[a, b, 1], [(a + c2) / 2 - 2, (b + d) / 2 - 2, 3.4], [c2 - 10, d + 12, 1]], NIGHT); line(g, [[-52, -22, 1], [-46, -38, 5], [-34, -50, 1]], BONE); });
      for (const s of [-1, 1]) at(g, s * 49, -39, s * (0.5 + Math.sin(t * 1.7 + s) * 0.05), 1, () => { g.scale(s, 1); at(g, 0, 0, -0.95, 0.74, () => cut(g, Q.loop, BONE, null)); at(g, 0, 0, 2.05, 0.74, () => cut(g, Q.loop, BONE, null)); dot(g, 0.4, 0.6, 6, 6, NIGHT); dot(g, 0, 0, 3.4, 3.4, BONE); });
      for (const s of [-1, 1]) { peep(g, s, { x: s * 21, y: -2, r: 15 + o.joy * 2, tall: 1.06, look: o.look, pupil: 0.62, lid: Math.max(o.lid, blink(t, 4.3, 0.8)) }, { lid: SUN, rim: 3 }); const y = -27 - o.joy * 4 - (s < 0 ? 0 : 3); line(g, [[s * 12, y + 3, 2.6], [s * 21, y - 1, 5.4], [s * 32, y + 3, 1.6]], NIGHT); }
      line(g, [[-6, 8, 1.4], [-1, 14, 4], [6, 8.6, 1.4]], NIGHT);
      // delighted, and there is a hole in it. Drinking. Come on then, with the same hole. Or simply sure of herself
      if (o.joy > 0.4) { g.fillStyle = NIGHT; g.beginPath(); g.moveTo(-25, 25); g.quadraticCurveTo(0, 31, 25, 24); g.quadraticCurveTo(23, 50, 0, 50); g.quadraticCurveTo(-23, 50, -25, 25); g.fill(); quad(g, [-16, 28, -3, 30, -3.4, 38.6, -14, 37], BONE); quad(g, [7, 30, 17, 28, 15, 36.6, 7, 38.4], BONE); dot(g, 0, 45.6, 9, 3.4, HOT); }
      else if (o.sip > 0.5) { line(g, [[-14, 34, 1], [0, 37, 4], [16, 34, 4.4], [24, 32, 4]], NIGHT); dot(g, 25, 32, 5, 4.6, NIGHT); }
      else if (o.grin > 0.5) { g.fillStyle = NIGHT; g.beginPath(); g.moveTo(-23, 31); g.quadraticCurveTo(0, 40, 23, 29); g.quadraticCurveTo(17, 46.6, 0, 47); g.quadraticCurveTo(-18, 46.6, -23, 31); g.fill(); quad(g, [-15, 33.4, -8, 35, -8, 41, -12.6, 39.6], BONE); quad(g, [-6.4, 35.2, 2, 35.6, 2, 42, -6, 41.6], BONE); quad(g, [10.6, 34, 17, 32, 14, 38.4, 10.6, 40], BONE); line(g, [[-27, 27, 1], [-24, 32, 3.6], [-20, 35, 1]], NIGHT); line(g, [[27, 25, 1], [24, 31, 3.6], [20, 34, 1]], NIGHT); }
      else { line(g, [[-24, 27, 1], [-14, 37, 4], [2, 40, 5], [16, 36, 4], [25, 25, 1]], NIGHT); line(g, [[-28, 28, 1], [-24, 27, 3.4], [-21, 23, 1]], NIGHT); line(g, [[29, 26, 1], [25, 25, 3.4], [22, 21, 1]], NIGHT); }
      // and the milk above it. It runs in the family
      Q.milk.draw(g, BONE, NIGHT);
    });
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

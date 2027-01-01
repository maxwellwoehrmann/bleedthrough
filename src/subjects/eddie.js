/* TIC TAC GO: Corrupted Eddie, the mini boss in the school basement, and how he got that way.

   He is the same Eddie: every part of his head and his hands comes out of the stall (Cine.stall.pieces). What is new is the goo.
     GOO      one way to draw it: black, with a film of colour that lies just inside its edge
     FACE     his head. taken: 0 himself, 1 half of it (look A), 2 both eyes (look B)
     A        SOLD: the coat is an aquarium. The goo has bought him
     B        FREE: squeezed out of the pipe like toothpaste
     FILM     film(g, u): the entrance, on the whole glass, a function of the second
   One thing is never dirty, and that is the hat.

   BT.Scenes.eddie.look = 'A' | 'B' (or ?v=B in the preview) */
(function (BT) {
  'use strict';
  const I = BT.Ink, { TAU, clamp, lerp, smooth, outBack, outCubic, inCubic, noise1, rnd, seed, merge, form, blot, brush } = I.knife;
  const F = BT.Figure, { at, dot, line, tube, lay } = F, Stage = BT.Stage;

  const C = { ink: '#14100f', deep: '#0d6a72', hot: '#df3d1c', accent: '#b4e61e', pale: '#f9ebd0', wall: '#7a5cc9', wall2: '#4b348f', iron: '#cdc3ec', pink: '#ff4f9e', violet: '#7a3ff2', sun: '#ffc914' };
  let look = (new URLSearchParams(typeof location === 'undefined' ? '' : location.search).get('v') || 'A').toUpperCase();
  let E = null, L = null, S = null;                       // his parts, the layers, the baked pictures

  /* ================================================================ GOO */
  const pt = (q) => q.map((a) => ({ x: a[0], y: a[1], w: a[2] || 0, c: !!a[3] }));
  const trace = (g, q) => { g.beginPath(); for (let i = 0; i < q.length; i++) i ? g.lineTo(q[i][0], q[i][1]) : g.moveTo(q[i][0], q[i][1]); g.closePath(); };
  const smoothed = (q, step = 5) => I.sample(pt(q), true, step);
  /* [how far inside the edge, how wide, colour, moved x, y]: moved, so that it is wide on one side and gone on the other, like oil on a puddle */
  const FILM = [[9, 3, C.violet, 3, 4], [4.6, 3.4, C.pink, 2, 2.6], [1.6, 1.8, C.accent, 1, 1.4]];
  const road = (q) => { const P = new Path2D(); for (let i = 0; i < q.length; i++) i ? P.lineTo(q[i][0], q[i][1]) : P.moveTo(q[i][0], q[i][1]); P.closePath(); return P; };
  function goo(g, q, o = {}) {
    const P = q instanceof Path2D ? q : road(q); g.fillStyle = C.ink; g.fill(P); g.lineJoin = 'round'; g.strokeStyle = C.ink; if (o.rim) { g.lineWidth = o.rim * 2; g.stroke(P); }
    const k = o.k || 1, d = o.dir || 1; g.save(); g.clip(P); if (o.under) o.inside(g);
    for (const [off, w, col, dx, dy] of o.film || FILM) { const x = (dx || 0) * k * d, y = (dy || 0) * k; g.translate(x, y); g.lineWidth = (off + w) * 2 * k; g.strokeStyle = col; g.stroke(P); g.lineWidth = off * 2 * k; g.strokeStyle = C.ink; g.stroke(P); g.translate(-x, -y); }
    if (o.inside && !o.under) o.inside(g); g.restore(); g.lineWidth = 1.6; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke(P);
  }
  /* an edge that hangs down, from left to right. drops: [x, half as wide, how long] */
  function hang(x0, x1, base, drops) {
    const p = [[x0, base(x0)]];
    for (const [x, w, l] of drops) p.push([x - w * 2, base(x - w * 2)], [x - w * 0.8, base(x) + l * 0.3], [x - w * 0.56, base(x) + l * 0.7], [x - w * 0.8, base(x) + l * 0.92], [x, base(x) + l + w * 0.5], [x + w * 0.8, base(x) + l * 0.92], [x + w * 0.56, base(x) + l * 0.7], [x + w * 0.8, base(x) + l * 0.3], [x + w * 2, base(x + w * 2)]);
    p.push([x1, base(x1)]); return p;
  }
  /* the same film along one side of a limb that Figure.tube has just painted (q: what it returns). It begins and ends in nothing */
  function filmOn(g, q, side, a = 0, b = 1, k = 1) { const N = I.normals(q, false), n = q.length - 1; for (const [off, w, col] of FILM) line(g, [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1].map((u, z) => { const i = Math.round(lerp(a, b, u) * n), h = q[i][2] / 2 - (off + w / 2) * k; return [q[i][0] + N[i][0] * h * side, q[i][1] + N[i][1] * h * side, Math.sin(z / 6 * Math.PI) * w * 1.15 * k + 0.4]; }), col, 1); }
  /* a light on something wet */
  const wet = (g, x, y, r, a = -0.9) => { g.save(); g.translate(x, y); g.rotate(a); line(g, [[-r, 0, 0.8], [0, -r * 0.22, r * 0.42], [r, 0, 0.8]], C.pale, 1); g.restore(); };
  /* ribbons of colour in a black bath, slowly going round: [y, amplitude, width, colour, speed, phase] */
  function marble(g, t, x0, x1, list) {
    for (const [y, a, w, col, sp, ph] of list) { const q = [], n = 14; for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(x0, x1, u), v = 0.5 + 0.5 * Math.sin(u * 7.4 + ph * 1.7 + t * sp * 0.5); q.push([x, y + Math.sin(u * 5.2 + ph + t * sp) * a + Math.sin(u * 11 - t * sp * 0.7 + ph * 2) * a * 0.3, w * (0.12 + 0.88 * v * v)]); } line(g, q, col, 1); }
  }
  /* a bead of it on its way down */
  const bead = (g, x, y, r, col) => { g.beginPath(); g.moveTo(x, y - r * 2.2); g.quadraticCurveTo(x + r * 1.15, y - r * 0.4, x + r, y + r * 0.3); g.arc(x, y + r * 0.3, r, 0, Math.PI); g.quadraticCurveTo(x - r * 1.15, y - r * 0.4, x, y - r * 2.2); g.closePath(); g.fillStyle = col; g.fill(); };

  /* ================================================================ FACE */
  /* 0,0 is between his eyes. mute: his mouth is inside his coat, and a corner of it would only look out like a crumb. o: lid, wide, squint 0..1, look {x, y}, brow, worry 0..1, grin 0..1, talk 0..1, taken, tag, wet 0..1 */
  function eyeOf(g, t, s, o) {
    const sadly = o.worry || 0, x = s * 25, y = 5, r = (s < 0 ? 16 : 17.5) + sadly * 1.5, wide = o.wide || 0, ry = r * (0.86 + wide * 0.2), lid = clamp((o.lid === undefined ? 0.42 : o.lid) + (s > 0 && !(o.tiny > 0.5) ? 0.1 : 0)), ly = lerp(y - ry - 4, y + ry * 0.95, lid);
    if (o.shut > 0.5) { line(g, [[x - 17, y + 1, 1.4], [x, y + 9, 5.4], [x + 17, y, 1.4]], C.pale); line(g, [[x - 14, y - 9, 1], [x, y - 3, 3], [x + 13, y - 10, 1]], C.pale, 1); return; }
    g.save(); g.beginPath(); g.ellipse(x, y, r * (1 + wide * 0.1), ry, 0, 0, TAU); g.clip(); g.fillStyle = C.pale; g.fillRect(x - 24, y - 24, 48, 48);
    line(g, [[x + s * 17, y + 4, 3.6], [x + s * 11, y + 5.6, 2.8], [x + s * 7.4, y + 8.6, 0.8]], C.hot, 1); const px = x + o.look.x * 8, py = y + 3 + o.look.y * 5, pr = lerp(5.9 - wide * 2 + sadly * 1.6, 3.1, o.tiny || 0);
    dot(g, px, py, pr, pr * 1.03, C.ink); if (!(o.tiny > 0.5)) dot(g, px - 2, py - 2, 1.8 + sadly * 0.8, 1.8 + sadly * 0.8, C.pale);
    g.fillStyle = C.deep; g.beginPath(); g.moveTo(x - 26, y - 30); g.lineTo(x + 26, y - 30); g.lineTo(x + 26, ly - s * 2.5 + s * sadly * 11); g.quadraticCurveTo(x, ly + 5, x - 26, ly + s * 2.5 - s * sadly * 11); g.closePath(); g.fill(); g.restore();
    if (lid > 0.02) line(g, [[x - 18, ly - s * 1 + 1 - s * sadly * 6, 1], [x, ly + 3, 5.4], [x + 18, ly + s * 1 + 1 + s * sadly * 6, 1]], C.ink);
  }
  /* an eye that nobody is behind any more: one colour, and it turns slowly */
  function blank(g, t, x, y, r, col = C.accent, turn = 1, rot = t * 1.1 * turn) {
    dot(g, x, y, r + 3.4, r + 3.4, C.ink); dot(g, x, y, r, r, col);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); const q = [], n = 26; for (let i = 0; i <= n; i++) { const u = i / n, a = u * TAU * 2.1 + rot; q.push([x + Math.cos(a) * r * (0.06 + u * 0.98), y + Math.sin(a) * r * (0.06 + u * 0.98), 1.4 + u * r * 0.2]); } line(g, q, C.ink, 1); g.restore();
  }
  /* what he chews on like a cigarette. x, y: where it leaves his mouth; back: how much of it is still inside */
  function chalk(g, t, o, x, y, back) { at(g, x, y, 0.27 + Math.sin(t * 2.1) * 0.07 + (o.talk || 0) * 0.1, 1.15, () => { line(g, [[-back - 2, 0, 6.4], [35 - back, 1.6, 6]], C.ink); line(g, [[-back, 0, 2.9], [33 - back, 1.6, 2.9]], C.pale, 1); }); }
  /* two rows of teeth with the dark between them. The stick lies on the lower row, comes out of the dark and hangs over his lip; the upper teeth make room for it and never touch it */
  function mouthOf(g, t, o) {
    const gr = o.grin === undefined ? 0.8 : o.grin, op = lerp(4 + gr * 13.6, 12.5, clamp(o.talk || 0)) + (o.jaw || 0) * 0.64, sk = gr * 5, L0 = [-29 - sk, -5 - sk * 1.3], R0 = [30 + sk * (o.pull || 0) * 2.4, -8 - sk * (1 + (o.pull || 0) * 1.6)], sad = o.sad || 0, has = o.lolly !== 0, green = lerp(12, -40, smooth(0.35, 0.8, o.e || 0)), half = (x) => (o.taken === 1 && x > green && !(o.slip > 0.4) ? C.accent : C.pale);
    g.save(); g.translate(-2, 74);
    if (o.chatter) {      // both rows, and they do not hold still. What he had between them does not either
      const c = Stage.calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 66), gap = (has && !(o.fell > 0) ? 6 : 3) + c * 3.4, y = 3.4, path = () => { g.beginPath(); g.moveTo(-27, -3); g.quadraticCurveTo(-2, -15, 26, -5); g.quadraticCurveTo(33, 5, 25, 14); g.quadraticCurveTo(0, 11 + c * 4, -22, 15.5); g.quadraticCurveTo(-33, 7, -27, -3); g.closePath(); };
      path(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill(); g.save(); path(); g.clip();
      [-26.5, -17.6, -8.8, 0, 8.8, 17.6, 26.5].forEach((x, i) => { g.fillStyle = half(x); g.fillRect(x - 3.6, y + gap / 2 + [1.4, 0.4, 0, 0.6, 0, 0.8, 1.6][i], 7.2, 30); }); g.restore();
      line(g, [[8, 20 + c * 1.6, 0.6], [17, 19.4 + c, 2.4], [26, 16.4, 2], [31, 10, 0.5]], C.pale, 1);
      if (has && !(o.fell > 0)) chalk(g, t, o, 21, y + gap / 2 - 2.2 + Math.sin(t * 58) * 0.8, 5);
      g.save(); path(); g.clip(); [[-32, 8], [-22.6, 9], [-12.6, 9.4], [-1.6, 10.8], [9.6, 9.4], [19.8, 9], [29.6, 8.6]].forEach(([x, w], i) => { g.fillStyle = i === 2 ? C.sun : half(x); g.fillRect(x - w / 2, -40, w, 40 + y - gap / 2 - (i > 3 && has && !(o.fell > 0) ? 3.6 : 0)); }); g.restore();
      if (has && o.fell > 0 && o.fell < 0.9) { const f = o.fell; at(g, 21 + 46 * f, y + 340 * f * f - 34 * f, f * 7, 1, () => chalk(g, 0, {}, 0, 0, 16)); }
      g.restore(); return;
    }
    if (sad > 0.5) { const w = Math.sin(t * 9) * 1.2; line(g, [[-28, 8, 1.4], [-14, 0 + w, 4.4], [0, 3 - w, 4.6], [14, -1 + w, 4.4], [27, 6, 1.4]], C.ink); if (has) { chalk(g, t, o, 17, 0.6 + w, 1); line(g, [[4, 2.2 - w * 0.6, 3], [12, -0.8 + w, 4.8], [17.5, 0.8 + w, 7.4]], C.ink); } g.restore(); return; }
    const RC = [R0[0] - 4, 5 + op * 1.24], M = [0, 4 + op * 1.24], LC = [L0[0] + 7, 3 + op], two = (a, b, c, u) => [0, 1].map((n) => (1 - u) * (1 - u) * a[n] + 2 * u * (1 - u) * b[n] + u * u * c[n]);
    const path = () => { g.beginPath(); g.moveTo(L0[0], L0[1]); g.quadraticCurveTo(0, 5, R0[0], R0[1]); g.quadraticCurveTo(RC[0], RC[1], M[0], M[1]); g.quadraticCurveTo(LC[0], LC[1], L0[0], L0[1]); g.closePath(); };
    const lip = (x) => { let a = 0, b = 1; const q = (u) => x > 0 ? two(M, RC, R0, u) : two(M, LC, L0, u); for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (Math.abs(q(m)[0]) < Math.abs(x)) a = m; else b = m; } return q(a)[1]; };
    const row = clamp((op - 5) * 0.55, 0, 6), sx = 19, sy = lip(15.4) - row - 1.4;
    path(); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill(); g.save(); path(); g.clip();
    if (op > 21) dot(g, -4, M[1] - row - 0.5, 13, op * 0.24, C.hot);
    if (row > 0) [-14.6, -5.4, 3.6, 12.4].forEach((x, i) => { const y = Math.min(lip(x - 3), lip(x + 3)) - row + [1.6, 0, 0.7, 1.2][i]; g.fillStyle = C.ink; g.fillRect(x - 5, y - 1.8, 10, 40); g.fillStyle = half(x); g.fillRect(x - 3.6, y, 7.2, 40); });
    g.restore(); if (o.taken !== 1) line(g, [10, 13, 16, 18, 20].map((x, i) => [x + 2.4, lip(x) + 4.8, [0.6, 1.8, 2.2, 1.6, 0.5][i]]), C.pale, 1); if (has) chalk(g, t, o, sx, sy, 6.5); g.save(); path(); g.clip();
    const T = [[-33, 8.6, 6], [-23, 9.4, 7.4], [-12.6, 9.6, 8.6], [-1.6, 10.8, 9.4], [9.4, 9, 7], [20, 9, 6], [30, 9, 6], [40, 9, 6]], most = sy - 6.5; T.forEach(([x, w, h], i) => { const y = Math.min(-2 + h * (0.6 + op / 40), has && x > 4 ? most - (x > 14 ? 1.4 : 0) : 99); g.fillStyle = i === 2 ? C.sun : half(x); g.fillRect(x - w / 2, -40, w, 40 + y); });
    g.restore(); line(g, [[L0[0] - 4, L0[1] - 6, 0.8], [L0[0] - 1, L0[1], 4.4], [L0[0] - 4, L0[1] + 6, 0.8]], C.ink); g.restore();
  }
  /* where it ends on his face. e 1: everything but one eye and the cheek under it */
  const MASK = (t, e = 0, jaw = 0, loose = 0) => { const Q = HALF(t); if (loose) for (const a of Q) a[3] = 0; if (jaw > 0.5) for (const a of Q) if (a[1] > 62) a[1] += jaw * 0.8; if (e > 0.02) MOST.forEach(([x, y], i) => { const k = clamp(e * 1.6 - i * 0.06), a = Q[i], d = i > 6 && i < 11 ? a[1] - 84 : 0; a[0] = lerp(a[0], x, k); a[1] = lerp(a[1], y + d, k); }); return Q; };
  const MOST = [[-54, -44], [-31, -29], [-5, -15], [-7, 17], [-15, 33], [-40, 47], [-46, 72], [-38, 82], [-32, 82], [-25, 82], [-22, 88], [4, 104], [22, 108]];
  const HALF = (t) => { const d = (i, a) => a * (0.82 + 0.18 * Math.sin(t * 0.9 + i * 2.1)), y1 = d(1, 26), y2 = d(2, 52), y3 = d(3, 32); return [[-8, -46, 0, 1], [-1, -16], [-1, 6], [4, 24], [10, 48], [14, 70], [13, 84], [14, 84 + y1 * 0.7], [19, 88 + y1], [25, 84 + y1 * 0.7], [25, 92], [32, 94], [36, 104], [35, 96 + y2 * 0.7], [33, 100 + y2 * 0.86], [41, 104 + y2], [49, 100 + y2 * 0.86], [47, 96 + y2 * 0.6], [48, 88], [56, 74], [60, 76 + y3 * 0.6], [66, 78 + y3], [72, 76 + y3 * 0.6], [70, 56], [80, 26], [80, -10], [66, -40, 0, 1]]; };
  function tagOf(g, str, col = C.hot, k = 1) {
    S.tag.draw(g); g.font = `${26 * k}px Thick`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(str, 4, 1.5);
  }
  function face(g, t, o) {
    const k = o.taken || 0, jaw = o.jaw || 0, slip = o.slip || 0, e = o.e || 0, low = (y) => (y > 62 ? y + (y - 62) * jaw / 46 : y); if (o.ears > 0.01) { S.hair.draw(g); for (const s of [-1, 1]) { g.save(); g.translate(s * 56, 14); g.rotate(s * 0.62 * o.ears); g.translate(s * -56, -14 + 5 * o.ears); S[s < 0 ? 'earL' : 'earR'].draw(g); g.restore(); } S.bare.draw(g); } else if (jaw > 0.5) { g.save(); g.beginPath(); g.rect(-200, -200, 400, 262); g.clip(); S.skull.draw(g); g.restore(); g.save(); g.beginPath(); g.rect(-200, 62, 400, 300); g.clip(); g.translate(0, 62); g.scale(1, 1 + jaw / 46); g.translate(0, -62); S.skull.draw(g); g.restore(); } else S.skull.draw(g);
    if (k === 1 && slip > 0.02) eyeOf(g, t, 1, o);
    if (k === 1 && slip < 0.98) { g.save(); if (slip > 0) { g.translate(6 * slip, 110 * slip); g.scale(1 - 0.3 * slip, 1 - 0.45 * slip); } const q = road(smoothed(MASK(t, e, jaw, slip > 0), 4)); g.fillStyle = C.ink; g.fill(q); g.save(); g.beginPath(); g.rect(lerp(13, -80, smooth(0.1, 0.5, e)), -60, 190, 300); g.clip(); goo(g, q, { film: [[7, 2.6, C.violet, -3, 1], [3.4, 3.2, C.pink, -2, 0.6], [0.8, 1.8, C.accent, -1, 0]] }); g.restore(); g.restore(); }
    if (k === 0 || k === 1) eyeOf(g, t, -1, o); if (k === 0) eyeOf(g, t, 1, o);
    if (k === 1 && slip < 0.9) blank(g, 0, 29 + 5 * slip, 4 + 96 * slip, (o.gx || 19) * (1 - 0.45 * slip), C.accent, 1, o.rot === undefined ? t * 1.1 : o.rot);
    if (k === 2) {      // both gone, and the colour runs
      for (const [x, l, w] of [[-31, 58, 3.4], [-20, 40, 2.6], [22, 46, 3], [35, 66, 3.6]]) { const e = 10 + l * (0.85 + 0.15 * Math.sin(t * 1.1 + x)); line(g, [[x, 14, w * 1.7 + 5], [x, 10 + e * 0.6, w + 5], [x, 10 + e, w * 1.9 + 5]], C.ink); dot(g, x, 10 + e, w * 0.95 + 2.6, w * 1.1 + 2.6, C.ink); line(g, [[x, 14, w * 1.7], [x, 10 + e * 0.6, w], [x, 10 + e, w * 1.7]], C.accent, 1); dot(g, x, 10 + e, w * 0.95, w * 1.1, C.accent); }
      blank(g, t, -26, 5, 20 + (o.wide || 0) * 2, C.accent, -1); blank(g, t, 28, 5, 21 + (o.wide || 0) * 2); }
    const b = o.brow || 0, w = o.worry || 0; if (!(o.shut > 0.5)) { line(g, [[-49, lerp(-10, 1, w) - b * 5, 1.4], [-37, lerp(-21, -9, w) - b * 8, 6.4], [-22, lerp(-21, -19, w) - b * 6, 7.4], [-7, lerp(-13, -26, w) - b * 3, 3]], C.ink); if (k !== 1 || slip > 0.3) line(g, [[8, lerp(-16, -26, w) - b * 3, 3], [22, lerp(-25, -20, w) - b * 8, 7.6], [38, lerp(-24, -10, w) - b * 9, 6.6], [49, lerp(-13, 0, w) - b * 5, 1.4]], C.ink); }
    
    for (const [x, y] of [[-42, 47], [-36, 54], [-40, 60], [-33, 66], [-36, 74], [-28, 100], [-20, 104], [-12, 107]]) dot(g, x + 1, low(y) - 1, 1.9, 2.1, C.ink); S.nose.draw(g); if (k === 1 && e > 0.4 && slip < 0.3) { const l = smooth(0.4, 0.9, e), y = 12 + 34 * l + Math.sin(t * 1.1) * 3; line(g, [[4, -24, 14], [5, y * 0.4, 8.6], [10, y, 10]], C.ink); dot(g, 10, y + 1, 5.6, 6.4, C.ink); line(g, [[4, -22, 5], [5, y * 0.4, 3], [10, y, 5]], C.pink, 1); dot(g, 10, y + 1, 2.8, 3.4, C.pink); } if (!o.mute) mouthOf(g, t, o);
    if (o.bare) mop(g, t, o.hop); else hat(g, t, o);
    /* where his face is, for what the game hangs on it: the bubble, the stars, a word over his head */
    if (o.anchor && BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-25, 5, 20], [29 + 5 * slip, 4, 22]], mouth: [-2, 84 + jaw * 0.4, 34], chin: [0, 110 + jaw], brow: [2, -40, 58], top: [6, -118 - (o.up || 0), 60, 46] });
  }
  function hat(g, t, o = {}) {
    g.save(); g.translate(0, -(o.up || 0)); S.hat.draw(g); g.save(); g.translate(104, -44); g.rotate(Math.sin(t * 1.9) * 0.16 + (o.bob || 0)); g.translate(-104, 44); S.pom.draw(g); g.restore();
    if (o.tag) { const a = Math.sin(t * 1.35) * 0.16 + (o.bob || 0); g.save(); g.translate(57, -30); g.rotate(a); line(g, [[0, 0, 4.6], [16, 10, 4.6], [24, 26, 4.6]], C.ink); line(g, [[0, 0, 2], [16, 10, 2], [24, 26, 2]], C.pale, 1); g.translate(50, 38); g.rotate(0.12 - a * 0.4); tagOf(g, o.tag); g.restore(); dot(g, 57, -30, 4.4, 4.4, C.ink); dot(g, 56.6, -30.4, 2.6, 2.6, C.pale); }
    g.restore();
  }

  /* ================================================================ A: SOLD
     The man in the coat, from the hips up, eyes at (0, -196). One body for the fight and for both films: body(g, t, p, o), and p is a pose. What does not bend is baked: the wings of the coat, and the bath in
     them as two pictures that go round and round, one to the left and one to the right. On the right side of the picture it has him already. The other one is still Eddie: that eye, and the hand on your page */
  const OUT = [[26, -92, 0, 1], [80, -150], [150, -196], [206, -214], [238, -204, 0, 1], [254, -150], [262, -60], [262, 30], [276, 140, 0, 1], [50, 140, 0, 1], [40, 20], [26, -50]];
  const LIN = [[44, -96, 0, 1], [100, -140], [160, -184], [204, -196, 0, 1], [228, -150], [243, -60], [243, 30], [256, 140, 0, 1], [70, 140, 0, 1], [58, 20], [40, -50]];
  /* what swims in his coat: [which one, x, y, size, tilt] */
  const BATH = { [-1]: [[0, -196, -92, 66, -0.2], [1, -118, -66, 66, 0.16]], 1: [[2, 126, -76, 66, -0.12], [3, 204, -100, 64, 0.2]] };
  const TURN = 220, BACK = 180, WIDE = 262, round = (a, n) => ((a % n) + n) % n;       // after so much it is the same picture again
  const ribbon = (g, n, x1, y, a, w, col, h, ph) => { const q = []; for (let x = -n * 0.3; x <= x1; x += n / 20) { const c = x / n * TAU, v = 0.5 + 0.5 * Math.sin(c * h + ph * 1.7); q.push([x, y + Math.sin(c + ph) * a + Math.sin(c * 2 + ph * 2) * a * 0.3, w * (0.12 + 0.88 * v * v)]); } line(g, q, col, 1); };
  function paintFlap(g, all) {
    const out = smoothed(OUT), lin = road(smoothed(LIN)); { const P = road(out); g.fillStyle = C.ink; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke(P); g.fill(P); } if (all) goo(g, out, { film: FILM.map(([a, b, c]) => [a * 0.7, b * 0.86, c, -1, 1]) });
    g.save(); g.clip(lin); g.fillStyle = C.hot; g.fillRect(-300, -300, 600, 500); line(g, [[60, -80, 14], [74, -160, 4]], C.ink); line(g, [[150, -100, 3], [158, -150, 7], [176, -200, 5]], C.ink);
    if (all > 1) { const q = hang(20, 270, (x) => -168 + Math.abs(x - 130) * 0.1, [[84, 8, 18], [128, 7, 8], [176, 9, 26], [222, 7, 14]]); q.push([290, -320, 0, 1], [0, -320, 0, 1]); goo(g, smoothed(q), { film: FILM.map(([a, b, c]) => [a * 0.7, b * 0.86, c, 0, -1]) }); } g.restore();
  }
  function paintBath(g) {
    const x1 = WIDE + TURN + 50, q = []; for (let x = -50; x <= x1; x += 11) { const c = x / TURN * TAU; q.push([x, -132 + Math.sin(c) * 7 + Math.sin(c * 3 + 1) * 2.6]); } q.push([x1, 230], [-50, 230]);
    goo(g, smoothed(q), { film: [[11, 4, C.violet, 0, 3], [5.4, 4, C.pink, 0, 1.6], [1.4, 2.4, C.accent, 0, 0.4]], inside: () => { for (const [y, a, w, col, h, ph] of [[-94, 8, 15, C.violet, 1, 0.5], [-64, 8, 15, C.pink, 1, 2.2], [-30, 9, 19, C.violet, 2, 4], [2, 8, 17, C.pink, 1, 3.3], [30, 8, 18, C.violet, 1, 5.5]]) ribbon(g, TURN, x1, y, a, w, col, h, ph); } });
  }
  const paintVeil = (g) => { for (const [y, a, w, col, h, ph] of [[-80, 6, 8, C.accent, 1, 1.1], [-46, 9, 13, C.violet, 1, 3.1], [-14, 7, 9, C.accent, 1, 5], [16, 7, 12, C.pink, 1, 0.6]]) ribbon(g, BACK, WIDE + BACK + 40, y, a, w, col, h, ph); };
  const CLOT = [[-32, -4], [-20, -18], [0, -23], [21, -17], [32, 0], [25, 15], [20, 30], [13, 35], [7, 29], [5, 15], [-2, 17], [-5, 45], [-12, 51], [-19, 44], [-19, 19], [-29, 11]];
  let CLIP = null;
  /* one wing. low: how much of the bath has run out of it */
  function flap(g, t, s, op, low, e) {
    const sh = Math.sin(t * 1.2 + s) * 0.014, two = e > 0.55 ? 2 : s > 0 ? 1 : 0, calm = Stage.calm ? 0 : 1; g.save(); g.transform(s * op, 0, sh, 1, sh * 200, 0); S['flap' + two].draw(g); g.clip(CLIP || (CLIP = road(smoothed(LIN))));
    const y = 170 * low + Math.sin(t * 1.9 + s) * 2 * calm; g.save(); g.translate(-round(t * 21 + (s > 0 ? 90 : 0), TURN), y); S.bath.draw(g); g.restore(); g.save(); g.translate(-round(-t * 15, BACK), y); S.veil.draw(g); g.restore();
    for (let i = 0; i < 3; i++) { const u = (t * (0.17 + i * 0.03) + i * 0.37 + (s > 0 ? 0.2 : 0)) % 1, x = 84 + i * 56 + Math.sin(t * 2 + i) * 4, r = (3.4 + i % 3 * 1.6) * smooth(0, 0.15, u) * (1 - smooth(0.9, 1, u)), Y = lerp(6, -128, u) + 170 * low; dot(g, x, Y, r + 2.2, r + 2.2, C.ink); dot(g, x, Y, r, r, [C.accent, C.pink, C.violet][(i + (s > 0 ? 1 : 0)) % 3]); }
    g.restore();
    for (const [i, x, y, z, r] of BATH[s]) { const a = t * 1.3 + i * 2.4 + s, k = 1 - low * 0.5, Y = y + Math.sin(a) * 5 + 190 * low * low, X = (x + Math.cos(a * 0.7) * 3) * op; if (Y > 60) continue; at(g, X, Y, r + Math.sin(a * 0.8) * 0.12 + low * 5 * s, z / 64 * k, () => S.ware[i].draw(g)); at(g, X + 8, Y + z * 0.62, -r * 0.5 + Math.sin(a + 1) * 0.1 - low * 4, 0.84 * k, () => S.price[i].draw(g)); }
  }
  /* what holds his coat open, and him upright. k: how far down it has come. torn: there is no ceiling any more (he is beaten), so it has let go of it up there: a long drop with its tail in the air, that runs down into the coat */
  function strand(g, t, x, y, k, top, i = 0, lump = 1, torn) {
    if (k <= 0.02) return;
    if (torn) { const T = lerp(y - 12, top + 46, k), X = x * 1.02, q = (w, d, a) => [[X + d * 0.4, T + a, 0.4], [lerp(X, x, 0.4) + d, lerp(T, y, 0.4), 8 * w], [lerp(X, x, 0.75) + d, lerp(T, y, 0.75), 11 * w], [x + d, y, 17 * w]]; line(g, q(1, 0, 0), C.ink); if (k > 0.3) { line(g, q(0.42, 1, 22), C.pink, 1); line(g, q(0.18, 3, 40), C.accent, 1); } at(g, x, y, 0, lump * smooth(0, 0.4, k), () => S.clot.draw(g)); return; }
    const X = x * 1.05 + Math.sin(t * 0.9 + i * 2) * 5, e = lerp(top - 20, y, k), q = (w, d) => [[X + d, top - 26, 34 * w], [lerp(X, x, 0.35) + d, lerp(top, e, 0.3), 15 * w], [lerp(X, x, 0.7) + Math.sin(t * 1.6 + i) * 3 + d, lerp(top, e, 0.72), 10 * w], [x + d, e, 17 * w]];
    const thin = (w, d) => { const a = q(w, d); a[0][1] = top - 2; a[0][2] = 0.6; return a; }; line(g, q(1, 0), C.ink); line(g, thin(0.42, 1), C.pink, 1); line(g, thin(0.18, 3), C.accent, 1); if (lump) at(g, x, e, 0, lump, () => S.clot.draw(g));
  }
  const WRISTS = { grip: [3, -52], clasp: [56, 0], open: [43, 58], pinch: [43, 58], write: [60, 10], fist: [38, 64] };
  /* a candy, with paper wings */
  const sweet = (g, x, y, a = 0, z = 1) => at(g, x, y, a, z, () => { if (BT.Skin && BT.Skin.candy) g.drawImage(BT.Skin.candy(30), -22, -17.6, 44, 35.2); });
  /* His left arm, the one on our right. p.hand [x, y, turn, size], p.arm [x, y, x, y]: two places it goes through on the way there. kind: which of his hands */
  function arm(g, t, p, o) {
    const kind = o.kind, [hx, hy, r, k] = p.hand, w = WRISTS[kind], c = Math.cos(r), n = Math.sin(r), wx = hx + (w[0] * c - w[1] * n) * k, wy = hy + (w[0] * n + w[1] * c) * k, ex = p.arm[2], ey = p.arm[3], d = Math.hypot(wx - ex, wy - ey) || 1, ux = (wx - ex) / d, uy = (wy - ey) / d, hand = (key) => at(g, hx, hy, r, k, () => S[key].draw(g));
    if (kind === 'fist') { const top = o.sky || -420, x = hx + Math.sin(r) * 46 * k, y = hy - 44 * k; g.lineCap = 'butt'; g.lineWidth = 8; g.strokeStyle = C.ink; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (o.sway || 0), top); g.stroke(); g.lineWidth = 9; g.setLineDash([9, 5]); g.stroke(); g.lineWidth = 3.6; g.strokeStyle = C.iron; g.setLineDash([6, 8]); g.lineDashOffset = -1.5; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; }
    const fat = kind === 'grip' ? 1 : 0.86, q = [[66, -128, 92], [p.arm[0], p.arm[1], 86 * fat], [ex, ey, 76 * fat], [wx, wy, 56]]; if (kind === 'grip') hand('grip');
    const sv = tube(g, q, C.ink, { w: [0, 0], ink: C.ink, blunt: 0.4, step: 9 }); filmOn(g, sv, 1, 0.04, kind === 'grip' ? 0.95 : 0.74);
    if (kind === 'grip') { g.save(); g.translate(hx - 26, hy + 30); g.scale(1, 1 + 0.12 * Math.sin(t * 1.2)); S.drips.draw(g); g.restore(); }
    else { hand(kind); tube(g, [[wx - ux * 44, wy - uy * 44, 60], [wx - ux * 18, wy - uy * 18, 58], [wx + ux * 2, wy + uy * 2, 54]], C.ink, { w: [0, 0], ink: C.ink, blunt: 0.4, step: 9 }); }
    line(g, [[wx - uy * 27, wy + ux * 27, 1], [wx + ux * 7, wy + uy * 7, 5.6], [wx + uy * 27, wy - ux * 27, 1]], C.pale);
    if (o.thing) o.thing(g, hx, hy, r, k); if (kind === 'pinch') hand('tips'); if (kind === 'write') { at(g, hx, hy, r + 0.6, k * 1.02, () => S.pen.draw(g)); hand('nib'); }
  }
  /* and his own right one, on the coat as well: before it has to lie on your page, and while somebody holds on to him. k: how far it has come */
  function other(g, t, op, k) {
    if (k <= 0.02) return; const out = (1 - k) * 150, hx = 207 * op + out + Math.sin(t * 1.1 - 1) * 1.6, hy = -196 + out * 0.5 + Math.sin(t * 1.3 - 2) * 1.6, z = 1.32, r = -0.45, c = Math.cos(r), n = Math.sin(r), wx = hx + (3 * c + 52 * n) * z, wy = hy + (3 * n - 52 * c) * z; g.save(); g.scale(-1, 1); at(g, hx, hy, r, z, () => S.grip.draw(g));
    tube(g, [[64, -128, 92], [lerp(136, 112, op), lerp(-190, -206, op), 86], [lerp(120, 146, op) + out * 0.5, -254, 78], [wx, wy, 58]], C.ink, { w: [0, 0], ink: C.ink, step: 9 }); const ux = Math.cos(r + Math.PI / 2), uy = Math.sin(r + Math.PI / 2); line(g, [[wx - 27 * c, wy - 27 * n, 1], [wx + ux * 7, wy + uy * 7, 5.6], [wx + 27 * c, wy + 27 * n, 1]], C.pale); line(g, [[84, -222, 1], [116, -264, 5], [168, -290, 1]], C.pale); g.restore();
  }
  /* o: top (where the ceiling is), kind, own (0..1 his right hand is on the coat), look, talk, e, rot (how far that eye has turned), blink, tag, thing(g, x, y, turn, size) */
  function body(g, t, p, o) {
    const br = Math.sin(t * 1.5), e = o.e || 0, shut = p.shutc > 0.5, lean = Math.sin(t * 0.8) * 0.012, over = p.over > 0.5, limb = () => arm(g, t, p, o);
    if (!shut) for (const q of [-1, 1]) at(g, 0, br * -1, 0, 1, () => flap(g, t, q, p.op[q < 0 ? 0 : 1], p.low, e));
    at(g, 0, -196 + br * -1.6 + p.y * 0.2, 0, 1.43, () => { g.translate(0, -124); if (shut) S.shut.draw(g); else { S.shirt.draw(g); S.neck.draw(g); g.save(); g.translate(0, 222); g.rotate(Math.sin(t * 1.4) * 0.07 - p.turn * 0.5); S.pass.draw(g); g.restore(); } });
    if (!shut) { const own = o.own === undefined ? 0 : o.own; strand(g, t, -207 * p.op[0], -210, p.strand[0] * (1 - own), o.top, 1, 1, o.torn); strand(g, t, 207 * p.op[1], -210, p.strand[1], o.top, 3, 1, o.torn); other(g, t, p.op[0], own); }
    if (o.rests) tube(g, [[-64, -130, 88], [-94, -96, 80], [-92, -54, 74], [-86, -16, 72]], C.ink, { w: [0, 0], ink: C.ink, step: 9 }); if (o.behind) o.behind(g); if ((!over || o.kind === 'fist') && !shut) limb();
    at(g, 0, -196 + br * -1.6 + p.y * 0.3, 0, 1.43, () => { g.translate(0, -124); S.collar.draw(g); }); if (e > 0.25 && !shut) { const k = smooth(0.25, 0.6, e); g.save(); g.translate(0, -232 + p.y * 0.3); g.scale(1, k * (1 + 0.03 * Math.sin(t * 1.1))); S.mantle.draw(g); g.restore(); }
    const f = Object.assign({ taken: 1, lid: clamp(p.lid + (o.blink || 0) * 0.8), look: { x: lerp(0.25 * o.look.x - 0.05, p.lead[0], p.lead[2]), y: lerp(0.05 + 0.3 * o.look.y, p.lead[1], p.lead[2]) }, wide: p.wide, tiny: p.tiny, worry: p.worry, grin: p.grin, pull: p.pull, brow: p.brow, shut: p.shut, chatter: p.grit > 0.5 ? 1 : 0, sad: p.sad, jaw: p.jaw, talk: o.talk || 0, tag: o.tag === undefined ? 'SOLD' : o.tag, up: p.up, bob: p.bob, e, slip: p.slip, rot: o.rot, gx: p.gx, anchor: o.anchor, mute: shut }, o.face), head = () => { g.save(); g.translate(p.x + Math.sin(t * 0.7) * 3, -196 + br * -2.6 + p.y); g.rotate(lean + p.turn); g.scale(1.22 * (1 + p.sq), 1.22 * (1 - p.sq)); face(g, t, f); g.restore(); };
    if (shut) { head(); at(g, 0, -196 + br * -1.6 + p.y * 0.2, 0, 1.43, () => { g.translate(0, -90); S.shut.draw(g); }); limb(); } else head();
    /* the fist on the chain is in front of his face, the shoulder it hangs on is not: over his cheek it would cut the stream that runs down there */
    if (over && !shut) { if (o.kind === 'fist') { g.save(); g.beginPath(); g.rect(106, -900, 500, 1400); g.clip(); limb(); g.restore(); } else limb(); }
  }
  /* p.x .. sq: his head. lid .. jaw: his face. up, bob: the hat. lead [x, y, how much]: he looks there and not where the game says. gx: how large that eye is. op: the wings of the coat, low: what has run out of them. shutc: he has closed it.
     hand, arm: his left one. strand: what holds the wings. slip: how far it has slid off his face. wave: how high it stands behind him. over: the hand is in front of his face */
  const IDLE = { x: 0, y: 0, turn: 0, sq: 0, lid: 0.2, wide: 0, tiny: 0, worry: 1, grin: 0.95, pull: 1, brow: 0, shut: 0, grit: 0, sad: 0, jaw: 0, up: 7, bob: 0, lead: [0, 0, 0], spin: 1, gx: 19, op: [1, 1], low: 0, shutc: 0, hand: [207, -196, -0.45, 1.32], arm: [112, -206, 146, -254], strand: [1, 0], slip: 0, wave: 0, over: 0, grab: 0 };
  /* the film: both hands on the coat, nothing that holds it for him */
  function bossA(g, t, s) {
    g.scale(0.955, 0.955); const op = s.open === undefined ? 1 : s.open, d = s.drop, x = 207 * op; body(g, t, Object.assign({}, IDLE, { op: [op, op], hand: [x + Math.sin(t * 1.1 + 1) * 1.6, -196 + Math.sin(t * 1.3 + 2) * 1.6, -0.45, 1.32], arm: [lerp(136, 112, op), lerp(-190, -206, op), lerp(120, 146, op), -254], bob: d === undefined ? 0 : -1.7 * Math.exp(-Math.max(0, d - 0.2) * 5) * Math.cos(Math.max(0, d - 0.2) * 13) }), { top: -372, kind: 'grip', own: 1, look: s.gaze || { x: 0, y: 0 }, talk: s.talk, blink: d === undefined ? F.blink(t) : 0, tag: d === undefined || d > 0.2 ? 'SOLD' : 0, rot: t * 1.1 });
  }

  /* ---------------------------------------------------------------- the fight */
  const CHAIN = { up: 0.15, pull: 0.29, dur: 1.15, back: 0.85 }, PAY = { dur: 0.95, bite: 0.24, drop: 0.6 };      // the hand on the chain and the water on the page go by the same clock
  const KIND = { smug: 'pinch', think: 'write', rattled: 'open', dread: 'clasp', hurt: 'open', windup: 'fist', attack: 'fist', roar: 'open', dying: 'open', crossed: 'open', paid: 'pinch', win: 'pinch' };
  const FIGHT = {
    idle: IDLE,
    /* look what I have got here. That other eye is sorry */
    smug: (mt, t) => ({ x: 5, y: -5, turn: 0.06, grin: 1.16, lead: [-0.7, 0.35, 0.8], up: 9, gx: 21, spin: 1.6, hand: [190, -160 + Math.sin(t * 2.2) * 2, 0.04, 1.28], arm: [146, -44, 224, -12], strand: [1, 1] }),
    /* one more nine */
    think: (mt, t) => ({ x: -6, y: 4, turn: 0.09, grin: 0.4, lead: [0.95, 0.75, 1], lid: 0.28, up: 8, hand: [190 + Math.sin(t * 9) * 3 * smooth(0.2, 0.3, mt) * (1 - smooth(1.4, 1.6, mt)), -120 + Math.sin(t * 13) * 2, 0.1, 1.26], arm: [150, -30, 232, -22], strand: [1, 1] }),
    rattled: (mt, t) => ({ x: -9, y: -9, turn: -0.07, wide: 1, tiny: 0.8, lid: 0, grin: 0.3, grit: 1, up: 20 + 10 * Math.exp(-mt * 6), gx: 14, spin: 4, hand: [186 + Math.sin(t * 31) * 1.6, -168 + Math.sin(t * 27) * 1.6, -0.06, 1.26], arm: [128, -44, 214, -8], strand: [1, 1], op: [0.97, 0.93] }),
    /* the shop is closed */
    dread: (mt, t) => ({ x: Math.sin(t * 37) * 1.4, y: 24, wide: 1, tiny: 0.5, lid: 0, worry: 1, grin: 0.2, up: 1, gx: 15, spin: 0.3, shutc: 1, op: [0.5, 0.5], hand: [38 + Math.sin(t * 37) * 1.4, -72, 0, 1.36], arm: [118, -84, 170, -46], strand: [0, 0] }),
    hurt: (mt) => { const j = Math.exp(-mt * 5); return { x: -10 - 18 * j, y: 4 + 10 * j, turn: -0.12 - 0.14 * j, sq: 0.13 * j * Math.cos(mt * 26), shut: 1, grit: 1, grin: 0.4, up: 8 + 26 * j, bob: 0.9 * j * Math.cos(mt * 19), gx: 24 - 7 * (1 - j), spin: 7, hand: [192, -198 - 10 * j, 0.22, 1.26], arm: [148, -76, 224, -66], strand: [1, 1], op: [1, 1 - 0.1 * j], low: 0.12 * j }; },
    /* a chain. There is one in every toilet */
    windup: (mt, t) => { const k = Stage.calm ? 0 : smooth(0, 0.8, mt); return { x: -8 + Math.sin(t * 41) * 1.6 * k, y: 7, turn: -0.05, wide: 0.7, tiny: 0.35, lid: 0, grin: 1.2, up: 5, gx: 23, spin: 3, hand: [174 + Math.sin(t * 47) * 1.8 * k, -232 + Math.sin(t * 39) * 1.8 * k, 0, 1.24], arm: [142, -92, 224, -72], strand: [1, 1], over: 1 }; },
    attack: (mt, t) => { const tr = F.track, y = tr(mt, [[0, -232], [CHAIN.up, -254], [CHAIN.pull, -112, true], [0.62, -106], [CHAIN.back, -226]]); return { x: tr(mt, [[0, -8], [CHAIN.up, -2], [CHAIN.pull, 8, true], [1.15, 0]]), y: tr(mt, [[0, 7], [CHAIN.up, -10], [CHAIN.pull, 12, true], [0.6, 4], [1.15, 0]]), turn: tr(mt, [[0, -0.05], [CHAIN.up, -0.1], [CHAIN.pull, 0.09, true], [0.7, 0.05], [1.15, 0]]), shut: mt > CHAIN.pull && mt < 0.95 ? 1 : 0, wide: 0.8, lid: 0, grin: 1.1, jaw: tr(mt, [[CHAIN.up, 0], [CHAIN.pull, 16, true], [0.8, 12], [1.05, 0]]), up: tr(mt, [[CHAIN.up, 4], [CHAIN.pull, 17, true], [0.6, 7]]), gx: 24, spin: 9, low: tr(mt, [[CHAIN.pull, 0], [0.6, 1], [0.8, 1], [1.15, 0]]), hand: [174, y, 0, 1.24], arm: [lerp(142, 132, (y + 254) / 148), lerp(-92, -58, (y + 254) / 148), lerp(222, 238, (y + 254) / 148), lerp(-86, 40, (y + 254) / 148)], strand: [1, 1], over: 1 }; },
    /* it laughs, and he does not */
    roar: (mt, t) => ({ x: Math.sin(t * 43) * 2.2, y: -9 + Math.sin(t * 33) * 2, turn: Math.sin(t * 4) * 0.06, sq: -0.03 + Math.sin(t * 21) * 0.02, wide: 1, tiny: 0.2, lid: 0, grin: 1.2, jaw: 26 + Math.sin(t * 24) * 4, up: 14 + Math.abs(Math.sin(t * 12)) * 8, bob: Math.sin(t * 24) * 0.3, gx: 26, spin: 6, op: [1, 1], hand: [186, -214 + Math.sin(t * 19) * 4, 0.16, 1.32], arm: [148, -84, 224, -92], strand: [1, 1], wave: 1 }),
    /* it is letting go of him, and he can hardly believe it */
    dying: (mt, t) => { const j = Math.exp(-mt * 6), k = smooth(0.25, 1.5, mt), w = Stage.calm ? 0 : Math.sin(mt * 7) * (1 - k); return { x: -14 * j + 8 * w, y: 26 * k, turn: -0.2 * j + 0.13 * k + 0.05 * w, sq: 0.1 * j, wide: 0.5 + 0.4 * j, tiny: 0.4 * j, lid: 0.1 + 0.16 * k, grin: lerp(0.9, 0.2, k), grit: mt < 0.2 ? 1 : 0, up: 8 + 20 * j + 5 * k, lead: [0.05, 0.25, smooth(0.2, 0.5, mt)], gx: 20 - 6 * k, spin: 0.25, slip: 0.62 * k, op: [lerp(1, 0.86, k), lerp(1, 0.84, k)], low: 0.5 * k, hand: [188, -176 + 70 * k, 0.12 + 0.4 * k, 1.26], arm: [142, -50 + 14 * k, 214, -16 + 20 * k], strand: [1 - smooth(0.1, 0.32, mt), 1 - smooth(0.2, 0.42, mt)] }; },
    crossed: (mt) => { const j = F.track(mt, [[0, 0], [0.06, 1, true], [0.16, 0.5], [0.3, 0.42]]); return { x: 18 * j, y: 6 * j, turn: 0.2 * j, sq: 0.12 * j, shut: 1, grit: 1, grin: 0.3, up: 7 + 18 * j, bob: -0.8 * j, gx: 12, spin: 0, hand: [186, -170, -0.1, 1.26], arm: [142, -50, 214, -26], strand: [1, 1] }; },
    /* somebody has paid. One bite, whether it is real, and into the bath with it */
    paid: (mt) => { const tr = F.track, near = mt < 0.44 ? 1 : 0; return { x: tr(mt, [[0, 0], [0.16, 5], [PAY.bite, 9, true], [0.5, 0]]), y: tr(mt, [[0.14, 0], [PAY.bite, 5, true], [0.34, 5], [0.44, -3]]), turn: tr(mt, [[0, 0], [PAY.bite, 0.09, true], [0.36, 0.1], [0.5, 0.02]]), jaw: tr(mt, [[0, 0], [0.13, 12], [PAY.bite - 0.04, 9], [PAY.bite, 0, true]]), grit: mt > PAY.bite && mt < 0.4 ? 1 : 0, lid: 0.1, wide: tr(mt, [[0, 0.3], [PAY.bite, 0.9], [0.6, 0]]), lead: [0.35, 0.95, mt < 0.7 ? 0.9 : 0], grin: 1.1, gx: tr(mt, [[0, 19], [PAY.bite, 25, true], [0.9, 19]]), spin: 5, up: tr(mt, [[0.14, 7], [PAY.bite, 15, true], [0.4, 7]]), over: near, hand: tr(mt, [[0, [150, -58, 0.2, 1.26]], [0.14, [20, -88, -0.12, 1.26]], [0.36, [21, -86, -0.12, 1.26]], [0.5, [150, -196, 0.1, 1.26]], [PAY.drop, [158, -158, 0.35, 1.26], true], [0.72, [160, -160, 0.3, 1.26]], [0.95, [196, -190, 0, 1.3]]]), arm: tr(mt, [[0, [130, -20, 200, 10]], [0.14, [128, -40, 136, 6]], [0.36, [128, -40, 136, 6]], [0.5, [140, -44, 224, -28]], [0.72, [134, -26, 220, 4]], [0.95, [140, -60, 218, -44]]]), strand: [1, 1] }; },
    win: (mt, t) => ({ x: Math.sin(t * 15) * 1.6, y: -5 + Math.abs(Math.sin(t * 7.5)) * -5, turn: 0.05 + Math.sin(t * 3) * 0.04, grin: 1.2, jaw: 8 + 7 * Math.abs(Math.sin(t * 7.5)), lead: [0, 0.12, 0.85], up: 10, gx: 22, spin: 3, hand: [190, -164 + Math.sin(t * 7.5) * 3, 0.02, 1.28], arm: [146, -46, 226, -14], strand: [1, 1] }),
  };
  const QUICK = { hurt: 0.09, crossed: 0.07, attack: 0.1, paid: 0.12, rattled: 0.2, dread: 0.2, windup: 0.42, roar: 0.24, think: 0.42, dying: 0.16 };
  let M = null;                                           // what he remembers from frame to frame
  const newMind = () => ({ pose: F.poser(FIGHT, QUICK), kind: 'grip', mood: 'idle', rot: 0, t: -1, last: null, look: F.gaze(300) });
  /* the pose of this frame, with everything that comes on top of the mood */
  function minded(s, t) {
    const m = M, key = [t, s.mood, s.moodT, s.enraged].join(); if (m.key === key) return m; m.key = key; const p = Object.assign({}, m.pose(s, t)), mood = FIGHT[s.mood] ? s.mood : 'idle', dt = t - m.t, slow = Stage.calm ? 0.3 : 1; m.t = t;
    if (mood !== m.mood) { m.was = m.kind; m.mood = mood; } const want = mood === 'paid' && s.moodT > 0.82 ? 'grip' : KIND[mood] || 'grip'; m.kind = s.moodT > 0.06 || !m.was ? want : m.was; m.rot = dt > 0 && dt < 0.4 ? m.rot + dt * 1.1 * p.spin * slow : t * 1.1;
    const e = s.enraged || 0, load = s.load || 0, hit = (s.hurt || 0) * (Stage.calm ? 0.3 : 1), still = mood === 'idle'; m.talk = (s.talk || 0) * (0.3 + 0.7 * Math.abs(Math.sin(t * 11) * Math.cos(t * 4.3)));
    p.x += Math.sin(t * 71) * 6 * hit; p.y += Math.cos(t * 63) * 5 * hit + (s.beat || 0) * 4; p.sq += hit * 0.05; p.turn += (s.cross || 0) * 0.1; p.jaw = Math.max(p.jaw, m.talk * 9); p.gx += 4 * e; p.bob += (s.beat || 0) * 0.12 + Math.sin(t * 60) * 0.3 * hit; if (e > 0.5) p.spin *= 1.5;
    /* they count what is lit, and one of the two in there begins to sweat */
    if (load > 0.02 && (still || mood === 'smug')) { p.wide = Math.max(p.wide, load * 0.7); p.lid *= 1 - load; p.up += 5 * load; p.grin -= 0.25 * load; }
    /* Every now and then everything stops, the grin slips, and somebody looks out of that eye who would like to say something. Then it pulls the corners of his mouth up again */
    const b = still && !(s.talk > 0.05) ? F.beat(t, 8.6, 3.4, 0.22, 0.08) : 0; m.plea = b; if (b > 0) { const say = b > 0.9 && !Stage.calm ? Math.abs(Math.sin(t * 5.2)) : 0; p.lead = [lerp(p.lead[0], 0, b), lerp(p.lead[1], 0.16, b), Math.max(p.lead[2], b)]; p.wide = Math.max(p.wide, 0.55 * b); p.lid *= 1 - b; p.grin = lerp(p.grin, 0.12, b); p.pull *= 1 - b; p.jaw += 3 * b + 6 * say; p.y += 5 * b; p.turn += -0.035 * b; m.rot -= 0; p.gx -= 4 * b; }
    m.p = p; m.e = e; m.s = s; return m;
  }
  const THINGS = {
    smug: (t) => (g, x, y) => { const a = Math.sin(t * 1.7) * 0.12; at(g, x, y + 3, a, 1, () => { line(g, [[0, 0, 6], [1, 46, 6]], C.ink); line(g, [[0, 0, 2.2], [1, 46, 2.2]], C.pale, 1); at(g, -4, 72, 0, 1.24, () => S.ware[1].draw(g)); at(g, -4, 124, 0.06 - a, 1.24, () => tagOf(g, 'YOURS', C.hot, 0.82)); }); },
    win: (t) => (g, x, y) => { const a = Math.sin(t * 2.1) * 0.12; at(g, x, y + 3, a, 1, () => { line(g, [[0, 0, 6], [1, 40, 6]], C.ink); line(g, [[0, 0, 2.2], [1, 40, 2.2]], C.pale, 1); at(g, -22, 74, 0.04 - a, 1.8, () => tagOf(g, 'SOLD')); }); },
    paid: (t, mt) => (g, x, y) => { if (mt < PAY.drop - 0.02) sweet(g, x - 3, y - 2, -0.2 + (mt > PAY.bite && mt < 0.36 ? Math.sin(mt * 90) * 0.12 : 0), 1.25); },
  };
  /* tight: across, the page lies in front of whatever is further out than it begins, and a hand on the coat needs 270 to either side. Where there is less, half of it he is smaller, and the other half he holds the coat less far open */
  const roomed = () => { const v = Stage.view, tight = v.side ? Math.sqrt(clamp(Math.min(v.flip ? (v.cx - v.pr) / v.s : -v.l, v.flip ? v.r : (v.pl - v.cx) / v.s) / 270, 0.5, 1)) : 1, k = room() * 0.955 * tight; return { k, tight, top: Math.max(-352, v.t + (v.side ? 10 : 2)) / k, sky: (v.t - 30) / k, roof: (v.t + (v.side ? 7 : 5 + 25 / v.s)) / k }; };
  /* his pose in the window there is. However high his head goes, the hat stays under the bar, and upright also under what he does, which is written below his name: first it sits lower on him, then he ducks */
  function fitted(p, q) {
    const n = q.tight, o = Object.assign({}, p, { op: p.op.map((a) => a * n), hand: [p.hand[0] * n, ...p.hand.slice(1)], arm: [p.arm[0] * n, p.arm[1], p.arm[2] * n, p.arm[3]] }), z = 1.22 * (1 - p.sq), high = q.roof - (-199 + p.y - z * (132 + p.up) - 60 * Math.abs(p.turn)); if (high <= 0) return o;
    const low = Math.min(high / z, Math.max(0, p.up - 4)); o.up -= low; o.y += high - low * z; return o;
  }
  function fight(g, t, s) {
    const m = minded(s, t), e = m.e, fit = roomed(), p = fitted(m.p, fit), { k, top, sky } = fit, mt = s.moodT, look = m.look(s, t, -30, -190), thing = THINGS[m.mood]; g.save(); g.scale(k, k);
    const nines = m.mood === 'think' && m.kind === 'write' ? (g) => { const n = mt < 0.5 ? 1 : mt < 1 ? 2 : 3, y = -106 + Math.sin(t * 1.3) * 2, a = 0.05 + Math.sin(t * 1.1) * 0.03; strand(g, t, 88, y - 22, smooth(0.02, 0.22, mt), top, 5, 0.5); at(g, 124, y, a, 1.95 * outBack(clamp(mt / 0.25)), () => { S.tag.draw(g); g.font = '29px Thick'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = C.hot; g.fillText('999'.slice(0, n), -20, 1.5); }); } : null;
    body(g, t, p, { top, sky, torn: m.mood === 'dying', kind: m.kind, own: smooth(0.55, 1, s.lift || 0), rests: (s.lift || 0) < 0.5 && !(m.mood === 'dying' && mt > 1), look, talk: m.talk, blink: m.plea > 0.1 || p.wide > 0.6 ? 0 : F.blink(t), e, rot: m.rot, sway: Math.sin(t * 1.4) * 3, anchor: 1, thing: m.kind === 'pinch' && thing ? thing(t, mt) : null, behind: nines });
    // ---- what flies off him, and what falls in
    if (m.mood === 'hurt' || m.mood === 'crossed') { spray(g, 40, -200, mt / 0.5, 13, 170, [C.accent, C.pink, C.violet], 41); } if (m.mood === 'paid') { const a = mt - PAY.drop; if (a > -0.02 && a < 0.14) sweet(g, 156, lerp(-158, -112, clamp(a / 0.12)), a * 9, 1.25); spray(g, 156, -122, (a - 0.12) / 0.3, 7, 60, [C.accent, C.pink, C.violet], 43); }
    if (m.mood === 'dying') spray(g, 60, -190, mt / 0.7, 15, 200, [C.accent, C.pink, C.violet], 47);
    if ((s.load || 0) > 0.35 || m.mood === 'dread') for (const [x, y, n] of [[-66, -214, 0], [-52, -238, 0.5]]) { const q = (t * 0.9 + n) % 1, r = 5.4 * Math.min(1, q * 6); if (Stage.calm && n) continue; bead(g, x + p.x - 14 * q, y + p.y + 60 * q * q, r + 2.4, C.ink); bead(g, x + p.x - 14 * q, y + p.y + 60 * q * q, r, WATER); }
    g.restore();
  }

  /* ================================================================ B: FREE */
  const PIPE = [-176, -262];
  /* the way he comes: out of the pipe, down, along the desk and up to his neck. A lump goes through him now and then */
  function worm(t) { const w = Math.sin(t * 1.3), v = Math.cos(t * 1.1), P = [[-200, -262, 96], [-160, -262, 112], [-122, -238 + v, 88], [-110 + w * 3, -186, 74], [-126 + w * 5, -120, 76], [-112 + w * 4, -54, 80], [-52 + w * 2, -20 + v * 2, 84], [6, -40, 86], [22, -92, 78]]; const u = (t * 0.36) % 1.5; return P.map(([x, y, z], i) => [x, y, z * (1 + 0.24 * Math.exp(-Math.pow((i / 8 - u) * 7, 2)))]); }
  /* an old one, of stone. 0,0 is the middle of its mouth, which looks to the right and a little at us */
  function pipe(g, r, len = 260, lump = null) {
    const k = r / 70; g.save(); g.scale(k, k); const wide = (x) => 118 * (1 + (lump ? lump[1] * Math.exp(-Math.pow((x * k - lump[0]) / 58, 2)) : 0)), P = []; for (let i = 0; i <= 12; i++) { const x = lerp(-len / k, -6, i / 12); P.push([x, -10 * (1 - i / 12), wide(x)]); } tube(g, P, C.iron, { w: [4, 9], ink: C.ink, blunt: 0.2, inside: (c, q, N) => F.combed(c, q, N, 0.12, C.ink, 7) }); { const hi = []; for (let i = 0; i <= 8; i++) { const x = lerp(-len / k, -34, i / 8); hi.push([x, -10 * (1 - i / 8) - wide(x) * 0.36, 1 + 6.4 * Math.sin((0.12 + i / 8 * 0.88) * Math.PI)]); } line(g, hi, C.pale); }
    for (const x of [-96, -200]) { const h = wide(x) / 118; line(g, [[x, -66 * h, 13], [x + 10, 0, 15], [x, 62 * h, 13]], C.ink); line(g, [[x, -62 * h, 5], [x + 10, -4, 6], [x + 7, 24, 2]], C.iron); }
    dot(g, -12, 0, 38, 84, C.ink); dot(g, -12, 0, 31, 77, C.iron); g.save(); g.beginPath(); g.ellipse(-12, 0, 31, 77, 0, 0, TAU); g.clip(); blot('-60,20! 0,30 14,90! -60,90!').fill(g, C.ink); g.restore(); dot(g, 2, 0, 33, 76, C.ink); dot(g, 3, 0, 28, 70, C.wall2); dot(g, 9, 2, 25, 65, C.ink); g.restore();
  }
  function pipeB(g, t, front) {
    if (!front) { at(g, PIPE[0], PIPE[1], 0.04, 1, () => pipe(g, 68)); return; }
    // what comes out round him, over the lower lip
    const d = (a, b, c) => a + Math.sin(t * b + c) * a * 0.12; at(g, PIPE[0], PIPE[1], 0, 1, () => goo(g, smoothed([[24, 4], [34, 12], [38, 34], [31, 56], [28, d(88, 0.9, 0)], [22, d(97, 0.9, 0)], [16, d(88, 0.9, 0)], [14, 76], [8, 80], [6, d(142, 0.7, 1)], [-3, d(156, 0.7, 1)], [-12, d(142, 0.7, 1)], [-13, 84], [-20, 82], [-23, d(108, 1.1, 2)], [-29, d(116, 1.1, 2)], [-35, d(107, 1.1, 2)], [-36, 76], [-30, 60], [-12, 62], [4, 48], [14, 26]])));
  }
  const CAPE = [[-74, -112, 0, 1], [-30, -128], [30, -124], [92, -116, 0, 1], [122, -66], [130, -10], [120, 60, 0, 1], [-46, 60, 0, 1], [-70, 0], [-86, -60]];
  const HANG = (t) => [158 + Math.sin(t * 0.8) * 3, -180 + Math.sin(t * 1.2) * 4];
  function bossB(g, t, s) {
    const br = Math.sin(t * 1.5), hx = 10 + Math.sin(t * 0.9) * 4, hy = -192 + br * -2, sq = 1 + Math.sin(t * 1.5) * 0.012;
    pipeB(g, t, false);
    tube(g, worm(t), C.deep, { w: [3, 8], ink: C.ink, blunt: 0.4, inside: (c, q, N) => { F.stripes(c, q, N, { gap: 21, bow: 11, color: C.ink, end: 1 }); F.combed(c, q, N, 0.3, C.ink, 9); } }); pipeB(g, t, true);
    // his left arm goes a long way round
    const [px, py] = HANG(t), k = 1.3, wx = px + 43 * k, wy = py + 58 * k; const arm = [[64, -62, 76], [124, -22, 66], [178, 22, 58], [226, 6, 52], [wx + 8, wy + 6, 50]];
    at(g, 0, br * -1.2, 0, 1, () => { const q = smoothed(CAPE); trace(g, q); g.fillStyle = C.ink; g.fill(); g.save(); trace(g, smoothed([[-52, -112, 0, 1], [60, -112, 0, 1], [76, 60, 0, 1], [-52, 60, 0, 1]])); g.clip(); g.fillStyle = C.hot; g.fillRect(-90, -130, 220, 220); at(g, 6, -196, 0, 1.24, () => { g.scale(0.5, 1); g.translate(0, -124); S.shirt.draw(g); }); g.restore(); });
    at(g, px, py, 0, k, () => S.pinch.draw(g)); tube(g, arm, C.ink, { w: [0, 0], ink: C.ink, blunt: 0.4 }); line(g, [[wx - 24, wy + 3, 1], [wx + 4, wy - 7, 5.4], [wx + 26, wy - 5, 1]], C.pale); line(g, [[238, -76, 1], [246, -30, 5], [232, 6, 1]], C.pale);
    // the first thing he has ever given away
    const a = Math.sin(t * 1.7) * 0.12; at(g, px, py + 3, a, 1, () => { line(g, [[0, 0, 6], [1, 60, 6]], C.ink); line(g, [[0, 0, 2.2], [1, 60, 2.2]], C.pale, 1); at(g, -4, 86, 0, 1.24, () => S.ware[1].draw(g)); at(g, 0, 138, 0.06 - a, 1.2, () => tagOf(g, 'FREE')); }); at(g, px, py, 0, k, () => S.tips.draw(g));
    at(g, 8, -196 + br * -1.6, 0, 1.24, () => { g.translate(0, -124); S.collar.draw(g); });
    at(g, 6, -196 + br * -1.6, 0, 1.3, () => { g.translate(0, 105); g.rotate(Math.sin(t * 1.4) * 0.08); S.pass.draw(g); });
    g.save(); g.translate(hx, hy); g.rotate(Math.sin(t * 0.9) * 0.05 - 0.03); g.scale(1.08 / sq, 1.25 * sq); face(g, t, { taken: 2, wide: 1, look: { x: 0, y: 0 }, grin: 1, brow: 0.2, talk: s.talk || 0, up: 13 }); g.restore();
  }

  /* ================================================================ the basement
     One lamp over his shop, and it does not reach far: in the middle the wall is as violet as it always was, outside of that there is what has been standing down here for years (BT.Basement). Everything in it is for sale.
     late: the lamp has gone out. What light there is comes off the thing that stands behind him, and everything has been sold */
  const NIGHT = { far: '#1b1330', dim: '#2b1e58', wall: '#4b348f', lit: '#7a5cc9' }, DARK = { ink: C.ink, body: '#251a47', rim: '#6a50b4', pale: '#8f7fc9', word: C.ink, glow: '#c2331a' }, GONE = { ink: C.ink, body: '#1b1330', rim: '#5a2fc0', pale: '#8f7fc9', word: C.ink, glow: '#9cc81c' };
  const inner = (v) => clamp((-v.l - 215) * 0.4, 6, 66), shop = (v) => ({ pipe: [v.l + inner(v), -236], boiler: [Math.max(v.r - 72, 232), 0], sign: [v.l + 62, -104] });
  function paintRoom(g, v, late) {
    seed(910000); const D = BT.Basement, N = NIGHT, T = late ? GONE : DARK; if (!D) { g.fillStyle = late ? N.dim : N.wall; g.fillRect(-900, -520, 1800, 1500); g.fillStyle = C.ink; g.fillRect(-900, 2, 1800, v.b + 30); return; }
    const top = v.t - 40, B = D.masonry(rnd(77), -560, 560, top, -9);
    if (!late) D.lit(g, [[null, C.ink, N.far], [D.beam([-300, 210], [-430, 430], top, 40, 84), N.far, N.dim], [D.beam([-196, 120], [-338, 338], top, 40, 70), N.dim, C.ink], [D.beam([-134, 62], [-268, 268], top, 40, 54), N.wall, N.dim], [D.pool(-16, -214, 168, 140, 46, 60), N.lit, N.wall]], B);
    else D.lit(g, [[null, C.ink, N.far], [D.pool(0, -150, 330, 236, 110, 96), N.far, C.ink], [D.pool(0, -150, 268, 232, 60, 90), N.dim, C.ink]], B);
    const X = shop(v); D.across(g, -560, 560, v.t + 15, 9, T, [-300, -96, 96, 300].filter((x) => Math.abs(x) < v.r + 40));
    D.put(g, 'boiler', X.boiler[0], X.boiler[1], 0.98, T, -1); D.upright(g, X.boiler[0] - 92, v.t, -40, 7, T, -1, [-232]); D.put(g, 'wheel', X.boiler[0] - 92, -262, 0.82, T, -1);
    /* the pipe he has come out of. It was lilac when somebody looked at it */
    const iron = C.iron, pale = C.pale, hole = C.wall2; Object.assign(C, late ? { iron: '#3b2b70', pale: '#5a2fc0', wall2: N.far } : { iron: '#54459a', pale: '#8f7fc9', wall2: N.dim }); try { at(g, X.pipe[0], X.pipe[1], 0.04, 1, () => pipe(g, 66, 420)); } finally { Object.assign(C, { iron, pale, wall2: hole }); }
    if (v.l < -330) { const [x, y] = X.sign; at(g, x, y, late ? 0.34 : -0.05, 0.86, () => { for (const q of [-34, 34]) line(g, [[q, 18, 4], [q * 0.94, 36, 4]], C.ink); at(g, 0, 49, 0.03, 1, () => form('-40,-12! 40,-13! 41,12! -40,13!', { w: [1.6, 4], rough: 0.5 }).draw(g, '#0a3f45', C.ink)); S.sign.draw(g, T.pale, C.ink); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '30px Thick'; g.fillStyle = late ? C.ink : '#8a2413'; g.fillText('STALL 3', 0, 2); g.font = '20px Thick'; g.fillStyle = T.pale; g.fillText(late ? 'SOLD' : 'OPEN', 0, 50.5); }); }
    /* what it costs */
    D.put(g, 'tag', X.boiler[0] - 54, -236, 0.86, Object.assign({}, T, { says: late ? 'SOLD' : '9.99' }));
    g.fillStyle = C.ink; g.fillRect(-900, 2, 1800, v.b + 30);
  }
  /* the ceiling is not a ceiling any more */
  const DROPS = [[-236, 13, 46], [-196, 8, 20], [-150, 10, 34], [-60, 9, 16], [96, 9, 24], [150, 12, 52], [196, 8, 22], [238, 14, 66], [300, 12, 40], [-300, 12, 58]];
  /* baked in five pieces that hang from the same edge, and each of them grows and shrinks in its own time. The edge itself is one picture and keeps still (down to RIM), or one would see where they meet */
  const RIM = 9;
  const BAYS = [-520, -268, -110, 20, 217, 520], ceiling = (g) => { const q = hang(-560, 560, (x) => Math.sin(x * 0.02) * 5, DROPS.slice().sort((a, b) => a[0] - b[0])); q[0][3] = 1; q[q.length - 1][3] = 1; q.push([560, -90, 0, 1], [-560, -90, 0, 1]); goo(g, smoothed(q)); };
  function world(g, t, s) {
    const v = Stage.view, m = minded(s, t), e = m.e, top = Math.max(-352, v.t + (v.side ? 10 : 2)); if (L.deep.dirty && (e > 0 || s.hp < 0.7)) L.deep.paint();       // painted in a quiet moment before it is needed
    // in the second round it stands behind him, and then it is part of the wall. In the first one it only comes when it laughs
    const up = Math.max(smooth(0.05, 0.8, e), clamp(m.p.wave) * 0.92), stands = up > 0.995; lay(g, stands ? L.deep : L.room); if (up > 0.01) { if (!stands) { g.globalAlpha = smooth(0, 1, e); g.fillStyle = C.wall2; g.fillRect(-900, v.t - 60, 1800, 420 - v.t); g.globalAlpha = 1; } at(g, 0, 440 * (1 - up), 0, 1, () => { if (!stands) goo(g, S.crest || (S.crest = road(wave(0, 384))), { film: BROAD }); swirl(g, t * (Stage.calm ? 0.12 : 0.4), -186, 0.94); }); }
    g.fillStyle = C.ink; g.fillRect(-900, v.t - 60, 1800, top - v.t + 34); for (let i = 0; i < 5; i++) { g.save(); g.translate(0, top + RIM); g.scale(1, 1 + 0.08 * Math.sin(t * 0.7 + i * 1.9) + (e > 0.5 ? 0.28 : 0)); g.translate(0, -RIM); S.bays[i].draw(g); g.restore(); } g.save(); g.translate(0, top); S.eaves.draw(g); g.restore();
    for (let i = 0; i < 4; i++) { const [x, w, l] = DROPS[[0, 3, 6, 8][i]], u = (t * 0.23 + i * 0.37) % 1; if (u >= 0.5 || (Stage.calm && i)) continue; const y = top + l * 1.05 + w + 1340 * u * u; bead(g, x, y, w * 0.62 + 2, C.ink); bead(g, x, y + 0.4, w * 0.62 - 1, COLS[i % 3]); }
  }

  /* ================================================================ */
  const WARES = ['trinket', 'trinket', 'trinket', 'trinket'], IDS = ['magnet', 'volcano', 'straightedge', 'paperclip'];
  function build() {
    E = BT.Cine.stall.pieces(); M = newMind(); L = {}; S = {}; S.sign = form('-58,-21! 58,-22! 59,21! -58,22!', { w: [2, 5], rough: 0.6 }); L.room = Stage.crisp((g, v) => paintRoom(g, v)); L.deep = Stage.crisp((g, v) => { paintRoom(g, v, 1); goo(g, wave(0, 384), { film: BROAD }); }); L.room.paint();
    const sp = (key, zoom = 1.3) => { const b = E.box(key).slice(); if (key === 'shirt') b[3] = 372; /* below that is the desk */ return F.sprite((g) => E.paint(g, key), b.map((q, i) => q + (i < 2 ? -3 : 3)), { zoom }); };
    for (const k of ['skull', 'nose', 'hat', 'pom']) S[k] = sp(k, 1.4); for (const k of ['shirt', 'neck', 'collar', 'pass', 'shut', 'shoe']) S[k] = sp(k, 1.4); S.grip = sp('grip', 1.4); S.pinch = sp('pinch', 1.4); S.tips = sp('tips', 1.4); S.open = sp('open', 1.4); S.clasp = sp('clasp', 1.4); S.hat0 = sp('hat0', 1.4);
    { const Q = E.Q, b = E.box('skull').map((q, i) => q + (i < 2 ? -3 : 3)), ear = (s) => (g) => { g.beginPath(); g.rect(s < 0 ? -300 : 0, -300, 300, 600); g.clip(); Q.earL.draw(g, C.pale, C.ink); Q.earR.draw(g, C.pale, C.ink); Q.earIn.fill(g, C.hot); Q.earLn.fill(g, C.ink); if (s < 0) { dot(g, -70, 29, 9, 9, C.ink); g.beginPath(); g.arc(-70, 29, 5.8, 0, TAU); g.lineWidth = 3.2; g.strokeStyle = C.sun; g.stroke(); } };      // the skull again, in three pieces: only when he is afraid
      S.hair = F.sprite((g) => Q.hair.fill(g, C.ink), b, { zoom: 1.4 }); S.earL = F.sprite(ear(-1), b, { zoom: 1.4 }); S.earR = F.sprite(ear(1), b, { zoom: 1.4 });
      S.bare = F.sprite((g) => { Q.face.draw(g, C.pale, C.ink); Q.face.within(g, (g) => { for (const [x, y] of Q.stub) dot(g, x, y, 2, 2.2, C.ink); Q.faceSh.fill(g, C.ink); Q.hollow.fill(g, C.ink); }); Q.socket.fill(g, C.ink); Q.bags.fill(g, C.ink); Q.bagR.fill(g, C.pale); }, b, { zoom: 1.4 }); }
    { const f = form('-40,-12! 40,-13! 41,12! -40,13!', { w: [1.6, 4], rough: 0.5 }); S.card = F.sprite((g) => { f.draw(g, C.deep, C.ink); g.font = '20px Thick'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.pale; g.fillText('OPEN', 0, 1.5); }, [-48, -20, 48, 20], { zoom: 1.4 }); }
    seed(911000); const T = form('-36,-1! -26,-18! 40,-19! 41,18! -26,19!', { w: [1.8, 5], rough: 0.5, step: 3 }), P = form('-32,-1! -24,-15! 30,-16! 31,15! -24,16!', { w: [1.8, 4.4], rough: 0.5, step: 3 });
    S.tag = F.sprite((g) => { T.draw(g, C.pale, C.ink); dot(g, -25, 0, 3.4, 3.4, C.ink); }, [-44, -28, 50, 28], { zoom: 1.4 });
    S.four = F.sprite((g) => { P.draw(g, C.pale, C.ink); g.font = '25px Thick'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.ink; g.fillText('4', -9, 1.5); if (BT.Hud) g.drawImage(BT.Skin.candy(20), 0, -9, 25, 20); }, [-40, -24, 40, 24], { zoom: 1.3 });
    const all = Object.keys(BT.Rules.TRINKETS); S.ware = IDS.map((id, i) => F.sprite((g) => { seed(912000 + i * 50); E.thing(g, WARES[i], all.includes(id) ? id : all[i * 7 + 3]); }, [-48, -48, 48, 48], { zoom: 1.3 }));
    S.bays = [0, 1, 2, 3, 4].map((i) => F.sprite(ceiling, [BAYS[i], RIM, BAYS[i + 1], 84], { still: true, tight: true })); S.eaves = F.sprite(ceiling, [BAYS[0], -34, BAYS[5], RIM + 0.6], { still: true, tight: true });
    /* the hat once more, as large as he holds it out, and the hand that does it. Nobody needs them before the end */
    S.gift = F.sprite((g) => E.paint(g, 'hat'), E.box('hat').map((q, i) => q + (i < 2 ? -3 : 3)), { zoom: 2.3, still: true }); S.gem = F.sprite((g) => E.paint(g, 'pom'), E.box('pom').map((q, i) => q + (i < 2 ? -3 : 3)), { zoom: 2.3, still: true }); S.give = F.sprite((g) => { seed(74000); E.HANDS.grip(g, [0, 0, 0, 0]); }, [-66, -74, 56, 52], { zoom: 1.7, still: true });
    S.flap0 = F.sprite((g) => paintFlap(g, 0), [14, -226, 286, 152], { still: true }); S.flap1 = F.sprite((g) => paintFlap(g, 1), [14, -226, 286, 152], { still: true }); S.flap2 = F.sprite((g) => paintFlap(g, 2), [14, -226, 286, 152], { still: true });
    S.bath = F.sprite(paintBath, [0, -146, WIDE + TURN, 60], { still: true, tight: true }); S.veil = F.sprite(paintVeil, [0, -100, WIDE + BACK, 40], { still: true, tight: true }); S.clot = F.sprite((g) => goo(g, smoothed(CLOT), { film: FILM.map(([a, b, c, x, y]) => [a * 0.62, b * 0.7, c, x * 0.7, y * 0.7]) }), [-38, -30, 38, 58], { still: true });
    S.pen = sp('pen', 1.4); S.write = sp('write', 1.4); S.nib = sp('nib', 1.4); S.rest = [null, 0, 1, 2, 3].map((n) => F.sprite((g) => { seed(74000); E.HANDS.grip(g, [0, 1, 2, 3].map((i) => (i === n ? 1 : 0))); }, [-66, -74, 56, 52], { zoom: 1.4 }));
    S.fist = F.sprite((g) => { seed(914000); const H = form('-10,-46! 10,-46! 11,-30 8,-8 9,24 14,40! 10,47 -10,47 -14,40! -9,24 -8,-8 -11,-30', { w: [2, 5] }); F.hold.shaft(g, { fill: C.pale, ink: C.ink, hi: C.pale, nail: C.pale }, { r: 9, wrist: [38, 64] }, (g) => { H.draw(g, C.hot, C.ink); line(g, [[-5, -38, 0.8], [-5, -28, 4], [-3, -18, 0.8]], C.pale, 1); }); E.plaster(g, [15, 2], [15, 17], 9); }, [-44, -64, 72, 92], { zoom: 1.4 });
    S.drips = F.sprite((g) => { [[-10, 0, 24, 4.6], [6, 4, 40, 5.4], [22, -6, 16, 4]].forEach(([x, y, l, w], i) => { line(g, [[x, y, w * 2.4], [x, y + l * 0.5, w], [x, y + l, w * 2]], C.ink); dot(g, x, y + l, w * 1.15, w * 1.35, C.ink); const c = [C.accent, C.pink, C.violet][i]; line(g, [[x, y + 1, w * 0.9], [x, y + l * 0.5, w * 0.42], [x, y + l, w * 0.9]], c, 1); dot(g, x, y + l, w * 0.55, w * 0.75, c); }); }, [-24, -14, 34, 56], { still: true });
    S.mantle = F.sprite((g) => { const q = smoothed([[-60, 14], [-40, 4], [10, 2], [60, 0], [118, 6], [150, 22], [164, 48], [152, 62], [146, 88], [138, 94], [130, 86], [128, 62], [116, 56], [112, 104], [103, 114], [94, 104], [92, 62], [78, 58], [70, 80], [62, 84], [55, 76], [50, 50], [34, 46], [28, 116], [19, 126], [10, 114], [8, 50], [-8, 46], [-14, 66], [-21, 70], [-28, 62], [-34, 40]]); goo(g, q); }, [-70, -8, 174, 134], { still: true });
    S.price = ['9', '99', '999', '?'].map((p, i) => F.sprite((g) => { P.draw(g, C.pale, C.ink); g.save(); P.within(g, () => { g.fillStyle = [C.accent, C.pink, C.violet, C.accent][i]; g.fillRect(-36, -20, 13, 40); }); g.restore(); g.font = '25px Thick'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.ink; g.fillText(p, 4, 1.5); }, [-40, -24, 40, 24], { zoom: 1.3 }));
  }
  function free() { if (!S) return; for (const k in L) L[k].free(); for (const k in S) [].concat(S[k]).forEach((q) => q.free && q.free()); if (wall) wall.cv.width = 0; L = S = E = wall = M = null; }

  /* ================================================================ FILM: how he came by it
     film(g, u): the whole glass, u in seconds. Nothing in it remembers anything, so any second can be asked for on its own.
     Its own space: 0,0 is where he will stand, on the floor, and across the page 400 is as high as the glass.
     It begins as an ordinary visit: a wall, his sign, nothing else. Not one drop of the goo is to be seen before `drop`.
       gurgle  something is stuck in the pipe        hat, head  the hat, then he, sideways       slip, land  he falls out of it
       sell    his old self                          drop       one drop falls on his shoulder   up          he looks up, and behind him
       scare   he has seen it. fall: the stick       take       it takes him from below and from behind; the last of him is one eye. It looks at us, and it closes
       gone    a lump. hatDown: his hat, on top      open       he opens his coat for us
     Whoever taps is in a hurry: the host lets u run three times as fast from there on (film.haste). Calm: three pictures and nothing that moves (film.calm: from this second on, that moment) */
  const T = { gurgle: 0.9, hat: 1.7, head: 2.1, slip: 2.5, land: 2.86, sell: 3.05, drop: 4.9, up: 5.3, scare: 6.05, fall: 6.95, take: 7.7, gone: 8.95, hatDown: 9.38, open: 9.62, end: 10.4 }, MOUTH = [-254, -232], R0 = 88, CALM = [[0, 6.8], [2, 9.55], [3.4, 10.35]], WATER = '#8fd6dd';
  const SAYS = { sell: ['Psst.', 'Second location.', 'Same prices.'], scare: ["Uh. Kid? Whatever", "I'm sellin' next,", "don't buy it."] };
  /* what one hears: [second, sound, how]. Pitch is in half steps. gum_pop swells first and bursts 0.83 later, at that pitch */
  const CUES = [[0.35, 'drip', { vol: 0.6 }], [T.gurgle, 'bubble', { pitch: -11 }], [T.gurgle + 0.16, 'bubble', { pitch: -8 }], [T.hat - 0.83, 'gum_pop', { pitch: -5 }], [T.gurgle + 0.44, 'bubble', { pitch: -12 }], [T.gurgle + 0.62, 'bubble', { pitch: -6 }], [T.hat, 'pop', { pitch: -10 }], [T.hat + 0.05, 'stain', { pitch: 2, vol: 0.6 }], [T.head, 'stain', { pitch: -4 }], [T.slip, 'slide', { pitch: -4 }], [T.land, 'land', { pitch: -9 }], [T.land + 0.03, 'stain', { pitch: -7 }], [T.sell, 'eddie_psst', {}], [4.1, 'drip', { vol: 0.5, pitch: 2 }],
    [T.drop, 'drip', { pitch: -12 }], [T.drop + 0.03, 'stain', { pitch: 3, vol: 0.7 }], [T.drop + 0.2, 'gum_peel', { pitch: -14 }], [T.up, 'transform_rumble', { vol: 0.55 }], [T.scare, 'unpin', { vol: 0.8 }], [T.scare + 0.34, 'land', { pitch: 3, vol: 0.6 }], [T.fall, 'pop', { pitch: 7, vol: 0.4 }], [T.fall + 0.75, 'land', { pitch: 9, vol: 0.4 }], [T.take, 'gum_peel', { pitch: -12 }], [T.take + 0.5, 'bubble', { pitch: -9 }], [T.take + 0.85, 'bubble', { pitch: -12 }],
    [T.gone, 'bite', { pitch: -9 }], [T.gone + 0.03, 'land', { pitch: -10 }], [T.gone + 0.2, 'bubble', { pitch: -14 }], [T.hatDown, 'land', { pitch: 2, vol: 0.6 }], [T.open, 'coat_open', {}], [T.open + 0.06, 'stain', { pitch: -9 }], [T.open + 0.3, 'candy_spill', { pitch: -7, vol: 0.6 }]];
  /* The camera: what lies in the middle of the glass (fx, fy) and how large. On an upright phone it is close to him and goes along with him; there the floor lies higher */
  function cam(u) {
    const v = Stage.view, tr = F.track;
    if (v.side) { const low = v.H < 500 ? 34 : 0, k0 = Math.min(v.H / (400 - low), v.W / 660), near = low ? 1.04 : 1.09, z = tr(u, [[0, 1], [T.up, 1], [T.scare + 0.25, near], [T.take + 0.5, near], [T.gone, 0.98], [T.gone + 0.12, 0.9], [T.open, 0.9], [T.open + 0.16, low ? 0.95 : 1]]), k = k0 * z, fx = tr(u, [[0, -62], [T.up, -62], [T.scare + 0.25, 34], [T.take + 0.5, 28], [T.gone, 0]]), deep = low ? -4 : -22, bottom = tr(u, [[0, 0], [T.up, 0], [T.scare + 0.25, deep], [T.take + 0.5, deep], [T.gone, 0]]), under = low * tr(u, [[0, 1], [T.gone, 1], [T.gone + 0.12, 0.12]]); return { k, x: v.W / 2 - fx * k, y: v.H - (bottom - under) * k }; }
    const k = v.W / tr(u, [[0, 404], [T.hat, 404], [T.head + 0.06, 440], [T.slip, 446], [T.land, 492], [T.sell + 0.2, 480], [T.scare, 480], [T.take + 0.5, 478], [T.gone, 456], [T.open - 0.06, 456], [T.open + 0.08, 540]]), fx = tr(u, [[0, -170], [T.hat, -170], [T.head + 0.06, -112], [T.slip, -100], [T.land, 10], [T.scare, 14], [T.scare + 0.14, 0]]); return { k, x: v.W / 2 - fx * k, y: v.H * 0.86 };
  }
  const tall = () => !Stage.view.side;
  /* the wall is baked once, as large as the camera will ever want it, and lies in the space of the film */
  let wall = null;
  function wallNow() {
    const v = Stage.view, key = [v.W, v.H, v.dpr, Stage.epoch].join(); if (wall && wall.key === key) return wall; if (wall) wall.cv.width = 0;
    let k = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9; for (let u = 0; u <= T.end * 2; u += 0.05) { const c = u <= T.end ? cam(u) : cam2(u - T.end); k = Math.max(k, c.k); x0 = Math.min(x0, -c.x / c.k); x1 = Math.max(x1, (v.W - c.x) / c.k); y0 = Math.min(y0, -c.y / c.k); } x0 -= 12; x1 += 12; y0 -= 12; k *= v.dpr;
    const cv = I.canvas(Math.ceil((x1 - x0) * k), Math.ceil((8 - y0) * k)), g = cv.getContext('2d'); g.scale(k, k); g.translate(-x0, -y0); paintWall(g, x0, x1, y0); return (wall = { key, cv, x0, y0, w: cv.width / k, h: cv.height / k });
  }
  /* His shop is as large as what the lamp reaches. Round it the same cellar as in the fight, only that one sees more of it */
  function paintWall(g, x0, x1, y0) {
    seed(913000); const D = BT.Basement, N = NIGHT, T = DARK, up = tall(), hi = up ? -960 : -560, L = up ? -62 : -20; if (!D) { g.fillStyle = N.wall; g.fillRect(x0, y0, x1 - x0, 20 - y0); return; }
    D.lit(g, [[null, C.ink, N.far], [D.beam([L - 120, L + 120], [L - 440, L + 400], hi, 40, 110, 64), N.far, N.dim], [D.beam([L - 74, L + 74], [L - 340, L + 300], hi, 40, 90, 64), N.dim, C.ink], [D.beam([L - 40, L + 40], [L - 250, L + 212], hi, 40, 66, 60), N.wall, N.dim], [up ? D.beam([L - 12, L + 12], [L - 160, L + 130], hi, 40, 46, 60) : D.pool(L + 20, -210, 200, 150, 60, 70), N.lit, N.wall]], D.masonry(rnd(41), x0, x1, y0, -9));
    D.across(g, x0 - 20, x1 + 20, up ? -806 : -386, 11, T, [-420, -180, 150, 330]);
    D.put(g, 'boiler', 352, 2, 1.12, T, -1); D.upright(g, 250, y0 - 20, -40, 8, T, -1, [-420, -250]); D.put(g, 'wheel', 250, -292, 0.9, T, -1); D.put(g, 'tag', 300, -266, 0.9, Object.assign({}, T, { says: '9.99' }));
    D.put(g, 'chairs', -430, 2, 1.1, T, 1); if (up) D.put(g, 'portrait', 190, -640, 0.9, T, -1);
  }
  const pool = (t, k) => { const q = []; for (let i = 0; i <= 22; i++) { const x = lerp(-660, 560, i / 22); q.push([x, -17 + Math.sin(x * 0.021 + t * 1.5) * 4 + Math.sin(x * 0.05 - t * 1.1) * 2 - k * 16 * Math.exp(-Math.pow((Math.abs(x) - 190) / 60, 2))]); } q.push([600, 900], [-700, 900]); return smoothed(q, 9); };
  /* drops that fly off something: n of them from x, y, p 0..1 */
  function spray(g, x, y, p, n, far, cols, sd, up = 1) { if (p <= 0 || p >= 1) return; const R = rnd(sd); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.7, d = far * (0.45 + R() * 0.6), r = (4 + R() * 7) * (1 - p * p * 0.75), at1 = (z) => [x + Math.cos(a) * d * outCubic(z) * 1.15, y + Math.sin(a) * d * up * outCubic(z) + 230 * z * z], A = at1(Math.max(0, p - 0.12)), B = at1(p); for (const [e, c] of [[2.8, C.ink], [0, cols[i % cols.length]]]) { line(g, [[A[0], A[1], 1 + e], [lerp(A[0], B[0], 0.6), lerp(A[1], B[1], 0.6), r * 1.1 + e], [B[0], B[1], r * 2 + e * 2]], c, 1); dot(g, B[0], B[1], r + e, r + e, c); } } }
  /* the arm on our right with a sleeve on it, from the shoulder to the wrist */
  const sleeve = (g, q, cuff) => { tube(g, q, C.ink, { w: [0, 0], ink: C.ink, blunt: 0.4 }); const [x, y] = cuff; line(g, [[x - 24, y + 3, 1], [x + 2, y - 7, 5.4], [x + 26, y - 5, 1]], C.pale); };
  /* Eddie as he is: coat shut, one hand on it, and in the other the first thing he can think of.
     scare 0..1: shoulders up, head between them, both hands before him, open. shake: how much of him trembles */
  const HOLD = () => (tall() ? [160, -178] : [178, -178]);      // far enough from his pom that a tail of speech goes through between them
  function clean(g, t, o) {
    const br = Math.sin(t * 1.5), h = o.hold || 0, sc = o.scare || 0, sh = o.shake || 0, tr1 = Math.sin(t * 53) * sh, tr2 = Math.sin(t * 47 + 1) * sh, k = 1.26, up = -13 * sc;
    at(g, tr2, -196 + br * -1 + up * 0.6, 0, 1.43, () => { g.translate(0, -124); S.shut.draw(g); });
    const ware = (x, y, a) => at(g, x, y, a, 1, () => { line(g, [[0, 0, 6], [1, 40, 6]], C.ink); line(g, [[0, 0, 2.2], [1, 40, 2.2]], C.pale, 1); at(g, -2, 66, 0, 1.2, () => S.ware[0].draw(g)); at(g, 2, 112, 0.06 - a, 1.12, () => S.four.draw(g)); });
    if (sc > 0.02) {      // both hands up. It is not him, he has not done anything
      if (o.lost < 0.8) ware(HOLD()[0] + o.lost * 60, HOLD()[1] + 900 * o.lost * o.lost - 60 * o.lost, o.lost * 2.2);
      for (const s of [1, -1]) { const ax = lerp(s > 0 ? HOLD()[0] : 60, tall() ? 140 : 148, sc) + tr1 * 1.6, ay = lerp(s > 0 ? HOLD()[1] : -60, -124, sc) + tr2 * 2.2, wx = ax + 43 * k, wy = ay + 58 * k; g.save(); g.scale(s, 1); tube(g, [[96, -136 + up, 88], [150, -58, 76], [200, -14, 66], [wx - 4, wy + 26, 56]], C.ink, { w: [0, 0], ink: C.ink, blunt: 0.4 }); line(g, [[126, -160 + up, 1], [168, -110, 5], [180, -84, 1]], C.pale); if (s < 0) { g.scale(-1, 1); splat(g, o.spot, t); g.scale(-1, 1); } at(g, ax, ay, -0.1 * sc, k, () => S.open.draw(g)); sleeve(g, [[wx - 4, wy + 60, 60], [wx - 5, wy + 34, 58], [wx - 5, wy + 12, 54]], [wx - 8, wy + 4]); g.restore(); }
    } else {
      const ax = lerp(120, HOLD()[0], h), ay = lerp(-40, HOLD()[1], h) + Math.sin(t * 2.2) * 2, wx = ax + 43 * k, wy = ay + 58 * k;
      if (h > 0.05) { at(g, ax, ay, 0, k, () => S.pinch.draw(g)); sleeve(g, [[104, -124, 84], [168, -52, 74], [220, -56, 64], [wx + 4, wy + 6, 52]], [wx, wy]); line(g, [[236, -92, 1], [240, -60, 4.6], [220, -30, 1]], C.pale); ware(ax, ay + 3, Math.sin(t * 2.6) * 0.16); at(g, ax, ay, 0, k, () => S.tips.draw(g)); }
      if (o.wave > 0) {      // his right one says goodbye
        const w = o.wave, r = Math.sin(t * 12) * 0.24 * w - 0.05, X = lerp(60, tall() ? 118 : 150, w), Y = lerp(-70, tall() ? -168 : -196, w), px = X + (43 * Math.cos(r) - 58 * Math.sin(r)) * k, py = Y + (43 * Math.sin(r) + 58 * Math.cos(r)) * k; g.save(); g.scale(-1, 1); at(g, X, Y, r, k, () => S.open.draw(g)); tube(g, [[98, -128, 84], [X, -44, 76], [X + 62, -30, 68], [px, py, 54]], C.ink, { w: [0, 0], ink: C.ink, blunt: 0.4 }); line(g, [[px - 25, py + 3, 1], [px, py + 7, 5.4], [px + 25, py - 6, 1]], C.pale); line(g, [[X + 93, -44, 1], [X + 90, -72, 4.6], [X + 80, -98, 1]], C.pale); g.restore();
      } else { g.save(); g.translate(-22, -74 + br * -1); g.scale(-1.34, 1.34); S.clasp.draw(g); g.restore(); tube(g, [[-104, -124, 84], [-160, -62, 76], [-140, -58, 66], [-94, -72, 54]], C.ink, { w: [0, 0], ink: C.ink, blunt: 0.4 }); line(g, [[-104, -98, 1], [-90, -74, 5.4], [-102, -48, 1]], C.pale); line(g, [[-128, -146, 1], [-172, -96, 5], [-182, -54, 1]], C.pale); }
    }
    at(g, 0, -196 + br * -1.6 + up, 0, 1.43, () => { g.translate(0, -124); S.collar.draw(g); });
    at(g, (o.hx || 0) + tr1 * 1.5, -196 + br * -2.6 + (o.hy || 0) + 9 * sc, o.tilt || 0, 1.22, () => face(g, t, Object.assign({ taken: 0 }, o.face)));
    // he is wet through
    if (o.wet && sc < 0.5) for (const [x, y, v, n] of [[-62, -168, 0.9, 0], [66, -168, 1.1, 0.4], [123, -240, 1.3, 0.7], [-168, -120, 0.8, 0.2]]) { const p = (t * v + n) % 1; bead(g, x, y + 120 * p * p, 4.4 * Math.min(1, p * 5) + 2.4, C.ink); bead(g, x, y + 120 * p * p, 4.4 * Math.min(1, p * 5), n > 0.5 ? C.pale : WATER); }
    // and now it is sweat
    if (sc > 0.5) for (const [s, n, a, far] of [[-1, 0, 1, 62], [-1, 0.45, 0.6, 56], [1, 0.25, 0.95, 60], [1, 0.7, 0.55, 54]]) { const p = (t * 1.5 + n) % 1, x = s * (72 + Math.cos(a) * far * outCubic(p)), y = -214 - Math.sin(a) * far * outCubic(p) + 46 * p * p, r = 6.4 * Math.min(1, p * 6) * (1 - p * p * 0.6); at(g, x, y, s * lerp(-1.1, -0.1, p), 1, () => { bead(g, 0, 0, r + 2.4, C.ink); bead(g, 0, 0, r, WATER); }); }
  }
  /* the first of it, on his shoulder. a: seconds since it fell there */
  function splat(g, a, t) { if (a < 0) return; const k = outBack(clamp(a / 0.16)), d = 16 + 34 * smooth(0.1, 1.2, a) + Math.sin(t * 2) * 2; at(g, -138, -150, -0.42, 1, () => { g.scale(k, k); const q = smoothed([[-40, 4], [-24, -10], [2, -15], [26, -10], [40, 3], [28, 9], [21, 14], [17, d * 0.8], [11, d * 0.92], [5, d * 0.8], [3, 14], [-6, 13], [-10, d * 0.5], [-16, d * 0.6], [-22, d * 0.5], [-26, 11]]); trace(g, q); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.pink; g.fill(); g.save(); g.clip(); g.translate(5, 6); trace(g, q); g.lineWidth = 7; g.strokeStyle = C.violet; g.stroke(); g.restore(); line(g, [[-22, -3, 0.8], [-4, -9, 3.6], [16, -7, 0.8]], C.accent, 1); }); spray(g, -138, -158, a / 0.45, 7, 74, [C.accent, C.pink, C.violet], 77); }
  /* what stands up behind him. h: how high, w: how it sways */
  const wave = (t, h) => { const s = (x, y, a) => [x + Math.sin(t * 2 + y * 3) * 7 * y, -h * y + a * Math.sin(t * 2.6 + x) * 3]; return smoothed([[-330, 40, 0, 1], s(-262, 0.12, 1), s(-236, 0.4, 1), s(-232, 0.72, 1), s(-206, 0.93, 1), s(-164, 0.99, 1), s(-128, 0.96, 1), s(-76, 1.02, 1), s(-20, 1.05, 1), s(40, 0.98, 1), s(92, 1.03, 1), s(142, 0.94, 1), s(190, 0.97, 1), s(228, 0.78, 1), s(234, 0.45, 1), s(262, 0.14, 1), [330, 40, 0, 1]], 7); };
  const BROAD = FILM.map(([a, b, col, x, y]) => [a * 1.3, b * 1.4, col, x, y]), crest = () => (tall() ? 520 : 376), EYE = [-31, -181];
  /* And it comes round to the front. p 0..1: what is left of him is a hole in it, and the hole gets smaller: first his coat from below, then his arms, his neck, his mouth, the hat, and at last there is only the eye it closes round.
     Fingers of it reach into the hole all round */
  function swallow(g, t, p) {
    const tr = F.track, hi = crest() + 90, yb = tr(p, [[0, 50], [0.16, -26], [0.36, -74], [0.55, -108], [0.66, -136], [0.8, -154], [0.93, -157], [1, EYE[1] + 2]]), yt = tr(p, [[0, -hi], [0.42, -hi], [0.6, -330], [0.72, -256], [0.8, -209], [0.93, -206], [1, EYE[1] - 2]]), xl = tr(p, [[0, -330], [0.2, -270], [0.42, -196], [0.58, -136], [0.71, -92], [0.8, -64], [0.93, -60], [1, EYE[0] - 2]]), xr = tr(p, [[0, 330], [0.2, 270], [0.42, 200], [0.58, 140], [0.7, 74], [0.8, 0], [0.93, -6], [1, EYE[0] + 2]]);
    const cx = (xl + xr) / 2, cy = (yt + yb) / 2, rx = (xr - xl) / 2, ry = (yb - yt) / 2, q = [], n = 28, deep = 0.3 * smooth(0, 0.12, p) * (1 - smooth(0.7, 0.82, p));
    for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), e = 0.62, f = i % 2 ? 1 - deep * (0.55 + 0.45 * Math.sin(i * 2.4 + t * 2.2)) * (s > -0.3 ? 1 : 0.5) : 1; q.push([cx + Math.sign(c) * Math.pow(Math.abs(c), e) * rx * f, cy + Math.sign(s) * Math.pow(Math.abs(s), e) * ry * (s > 0.3 ? lerp(1, f, 0.6 * Math.min(1, 130 / ry)) : f)]); }
    const hole = smoothed(q, 5); g.save(); g.beginPath(); g.rect(-900, -1400, 1800, 2400); for (let i = 0; i < hole.length; i++) i ? g.lineTo(hole[i][0], hole[i][1]) : g.moveTo(hole[i][0], hole[i][1]); g.closePath(); g.clip('evenodd');
    goo(g, wave(t, crest() + 14 * smooth(0, 0.3, p)), { film: BROAD, under: 1, inside: () => { swirl(g, t, -190, 1.35 * crest() / 376); g.lineJoin = 'round'; const z = 0.45 + 0.55 * smooth(0, 0.25, p); for (const [off, w, col] of BROAD) { trace(g, hole); g.lineWidth = (off + w) * 2 * z; g.strokeStyle = col; g.stroke(); g.lineWidth = off * 2 * z; g.strokeStyle = C.ink; g.stroke(); } } }); g.restore();
  }
  const LOW = () => (tall() ? 1 : 0.88);                        // there is less height over him on a wide glass, and the hat has to fit on top
  /* foot: it lies in the open and not in a pool, so one sees where it ends: a round rim on the floor */
  const lumpAt = (t, k, j, foot) => smoothed((foot ? [[-190, 27], [-236, 12], [-232, -6]] : [[-250, 40, 0, 1]]).concat([[-196, -24], [-176, -96], [-170, -160], [-140, -212], [-86, -240 - j * 10], [-40, -262 - j * 16], [0, -268 - j * 20], [40, -262 - j * 16], [86, -240 - j * 10], [140, -212], [170, -160], [176, -96], [196, -24]], foot ? [[232, -6], [236, 12], [190, 27], [96, 34], [0, 36], [-96, 34]] : [[250, 40, 0, 1]]).map(([x, y, w, c], i) => [x * k + Math.sin(t * 7 + i * 1.7) * 5 * (y < -20 ? 1 : 0), y * (2 - k) + Math.cos(t * 6 + i * 2.3) * 4 * (y < -20 ? 1 : 0), 0, c]), 7);
  function swirl(g, t, cy, k = 1) { const cols = [C.violet, C.pink, C.accent, C.violet, C.pink, C.violet]; for (let i = 0; i < 6; i++) { const q = [], a0 = i / 6 * TAU + t * 2.4; for (let j = 0; j <= 12; j++) { const u = j / 12, a = a0 + u * 3.1, r = (18 + u * 196) * k; q.push([Math.cos(a) * r * 0.96, cy + Math.sin(a) * r * 0.86, 3 + Math.sin(u * Math.PI) * [30, 24, 13, 26, 20, 22][i] * k]); } line(g, q, cols[i], 1); } }
  /* what he says, on a scrap of the dark, as in the stall. The tail goes round his cheek to his mouth. k: how far it is open, u: seconds since he began. Never smaller than 20 on the glass.
     Paper and tail are one shape with one outline: the tail comes out of the lower edge, however short the paper is, and wherever that edge lies while it opens. The words lie on the paper the way the paper lies: the same slope, as much air on the left as on the right.
     z0: the camera, edge and roof: where the glass ends on the right and above. The whole paper stays away from both */
  function scrap(g, rows, k, u, z0, edge, roof, dx = 0) {      // dx: he stands that far to the side
    if (k <= 0) return; const up = tall(), z = Math.max(up ? 32 : 21, 20.5 / z0), lh = z * 1.15; g.save(); g.font = `italic ${z}px Pencil`; g.textAlign = 'left'; const M = rows.map((r) => g.measureText(r)), l = Math.max(...M.map((q) => q.actualBoundingBoxLeft)), r = Math.max(...M.map((q) => q.actualBoundingBoxRight)), w = (l + r) / 2 + z * 0.68, h = rows.length * lh + z * 0.6, air = Math.max(14, 14 / z0);
    const x = (up ? edge : Math.min(306, edge)) - air - w, y = up ? -404 - h / 2 : Math.max(-386, roof + air) + h / 2, H = h * k / 2, e0 = 4 * clamp(k * 2.5), wide = Math.min(32, w * 0.5), foot = clamp((up ? 166 : 172) - x, -w + 15, w - (up ? 10 : 16) - wide), low = clamp(k), at1 = (q, p) => lerp(q, p, low);
    g.translate(x, y); const c = [(up ? 176 : 158) + dx * 0.7 - x, at1(H, (up ? -218 : -206) - y)], tip = [66 + dx - x, at1(H, (up ? -122 : -126) - y)];
    for (const [e, col] of [[e0, C.pale], [0, C.ink]]) {
      const R = [w + e - 2, H + e - 1], L = [-w - e + 2, H + e + 1], on = (q) => lerp(L[1], R[1], (q - L[0]) / (R[0] - L[0])), a = foot - e * 1.15, b = foot + wide + e * 1.15;
      g.beginPath(); g.moveTo(-w - e, -H - e + 2); g.lineTo(w + e, -H - e - 1); g.lineTo(R[0], R[1]); g.lineTo(b, on(b)); g.quadraticCurveTo(c[0] + 9 + e, c[1] + 6 * low, tip[0] - e * 0.9, tip[1] + e * 1.6); g.quadraticCurveTo(c[0] - 9 - e, c[1], a, on(a)); g.lineTo(L[0], L[1]); g.closePath(); g.fillStyle = col; g.fill();
    }
    g.scale(1, k); g.rotate(-1.25 / w); g.fillStyle = C.pale; g.textBaseline = 'middle'; let n = Math.ceil(u * 85); rows.forEach((q, i) => { g.fillText(q.slice(0, Math.max(0, n)), (l - r) / 2, -h / 2 + z * 0.3 + lh * (i + 0.52)); n -= q.length; }); g.restore();
  }
  function film(g, u0) {
    const v = Stage.view, calm = Stage.calm, u = calm ? CALM.reduce((a, [s, w]) => (u0 >= s ? w : a), CALM[0][1]) : u0, c = cam(u), t = u + 2, tr = F.track; Stage.screen(g); g.fillStyle = C.ink; g.fillRect(0, 0, v.W, v.H); g.save(); g.translate(c.x, c.y);
    const jolt = calm ? 0 : (u > T.land ? 7 * Math.exp(-(u - T.land) * 9) : 0) + (u > T.gone ? 8 * Math.exp(-(u - T.gone) * 10) : 0) + (u > T.open ? 10 * Math.exp(-(u - T.open) * 9) : 0); g.scale(c.k, c.k); g.translate(Math.sin(u * 71) * jolt, Math.cos(u * 83) * jolt);
    MOUTH[1] = tall() ? -330 : -232; const W = wallNow(), top = -c.y / c.k, seep = smooth(T.drop - 0.7, T.up, u), flood = smooth(T.drop + 0.05, T.scare, u); g.drawImage(W.cv, W.x0, W.y0, W.w, W.h);
    if (u >= T.open) { const n = 13, r = 1100 * outCubic((u - T.open) / 0.2); g.fillStyle = C.wall2; g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU + (calm ? 0 : t * 0.12), w = 0.13 + 0.05 * Math.sin(i * 2.3); g.moveTo(0, -190); g.lineTo(Math.cos(a - w) * r, -190 + Math.sin(a - w) * r); g.lineTo(Math.cos(a + w) * r, -190 + Math.sin(a + w) * r); g.closePath(); } g.fill(); }
    // ---- where this pipe comes from. A shop like any other
    const gur = u < T.hat ? smooth(T.gurgle, T.gurgle + 0.2, u) * lerp(0.6, 1.2, clamp((u - T.gurgle) / (T.hat - T.gurgle))) : Math.max(0, 1 - (u - T.hat) * 3);
    if (tall()) { const a = Math.sin(t * 1.6) * 0.03 + (calm ? 0 : Math.sin(u * 21) * 0.03 * gur), y = 84; at(g, -62, top - 6, a, 1, () => { line(g, [[0, 0, 5], [0, y, 5]], C.ink); trace(g, [[-15, y - 6], [15, y - 6], [66, y + 46], [-66, y + 46]]); g.fillStyle = C.ink; g.fill(); line(g, [[-22, y + 8, 1], [-48, y + 36, 6], [-52, y + 42, 1]], C.pale); dot(g, 0, y + 50, 19, 15, C.ink); dot(g, 0, y + 49, 14, 11, C.sun); }); }
    at(g, MOUTH[0] + 112, MOUTH[1] - 102, -0.05 + (calm ? 0 : Math.sin(u * 40) * 0.014 * gur), 1, () => { for (const x of [-34, 34]) line(g, [[x, 18, 4], [x * 0.94, 36, 4]], C.ink); at(g, 0, 49, 0.03, 1, () => S.card.draw(g)); S.sign.draw(g, C.pale, C.ink); for (const x of [-51, 51]) dot(g, x, 0, 2.6, 2.6, C.ink); g.font = '30px Thick'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.hot; g.fillText('STALL 3', 0, 2); });
    // ---- the ceiling: it comes through when he has said what he has to say, and one drop is heavier than the others
    const DX = -138; if (seep > 0.001) { const ready = u < T.drop - 0.3 ? smooth(T.drop - 0.7, T.drop - 0.3, u) : 0.2, D = DROPS.map(([x, w, l], i) => [x * 1.3, w, l * (0.8 + 0.2 * Math.sin(t * 0.7 + i * 1.9)) * (0.3 + 0.7 * seep)]).filter(([x]) => Math.abs(x - DX) > 34).concat([[DX, 11, 64 * ready]]).sort((a, b) => a[0] - b[0]), q = hang(-620, 520, (x) => top + 14 - 40 * (1 - seep) + Math.sin(x * 0.02) * 5, D); q.push([520, -1500, 0, 1], [-620, -1500, 0, 1]); goo(g, smoothed(q)); }
    // ---- the wave, behind everything. Slowly: he has time to see it, and so have we
    const rise = u < T.gone ? tr(u, [[T.drop + 0.1, 0], [T.up + 0.15, 0.4], [T.scare, 0.94], [T.take, 1]]) : 0; if (u > T.drop + 0.1 && rise > 0) goo(g, wave(t, crest() * rise + 6), { film: BROAD, under: 1, inside: () => swirl(g, t, -190, 1.35 * crest() / 376) });
    // ---- the pipe: something is coming, and it is too large. The first time it gets stuck
    const out = u > T.hat, half = lerp(T.gurgle, T.hat, 0.45), bul = u < half ? -250 + 130 * Math.sin(clamp((u - T.gurgle) / (half - T.gurgle)) * Math.PI) : lerp(-250, -16, clamp((u - half) / (T.hat - half))), big = u < half ? 0.34 : 0.62;
    at(g, MOUTH[0] + (calm ? 0 : Math.sin(u * 52) * 2.6 * gur), MOUTH[1] + (calm ? 0 : Math.cos(u * 61) * 2.2 * gur), 0.03, 1, () => pipe(g, R0 * (u > T.hat && u < T.hat + 0.2 ? 1 + 0.08 * Math.sin((u - T.hat) / 0.2 * Math.PI) : 1), 330, u > T.gurgle && u < T.hat ? [bul, big] : null));
    if (!out) { for (let i = 0; i < 3; i++) spray(g, MOUTH[0] + 14, MOUTH[1] + 50, ((u - T.gurgle - 0.1 - i * 0.24) / 0.34), 5, 90, [WATER, C.pale, C.deep], 60 + i, 0.7); }
    if (!out || u > T.land + 0.4) { const p = (u * 1.1 + 0.2) % 1, y = MOUTH[1] + 82 + 210 * p * p, r = Math.min(1, p * 8); bead(g, MOUTH[0] + 6, y, 7.6 * r, C.ink); bead(g, MOUTH[0] + 6, y, 5 * r, WATER); }
    // ---- water
    const gush = smooth(T.hat, T.hat + 0.08, u) * (1 - smooth(T.slip, T.land, u)); if (gush > 0.02) { const w = 46 * gush, W = (e) => [[MOUTH[0] + 2, MOUTH[1] + 70 - w * 1.3 - e, 0, 1], [MOUTH[0] + 60 + e, MOUTH[1] + 66 - w - e * 0.6], [MOUTH[0] + 104 + w * 0.4 + e, MOUTH[1] + 130], [MOUTH[0] + 118 + w * 0.5 + e, 20, 0, 1], [MOUTH[0] + 100 - w * 0.6 - e, 20, 0, 1], [MOUTH[0] + 84 - w * 0.4 - e, MOUTH[1] + 146], [MOUTH[0] + 48, MOUTH[1] + 92 + e], [MOUTH[0] + 2, MOUTH[1] + 78 + e, 0, 1]]; for (const [e, col] of [[4, C.ink], [0, C.deep]]) { trace(g, smoothed(W(e))); g.fillStyle = col; g.fill(); } line(g, [[MOUTH[0] + 20, MOUTH[1] + 62, 1], [MOUTH[0] + 78, MOUTH[1] + 86, 8 * gush], [MOUTH[0] + 104, MOUTH[1] + 200, 5 * gush]], WATER); }
    spray(g, MOUTH[0] + 90, MOUTH[1] - 20, (u - T.head) / 0.55, 16, 230, [WATER, C.pale, C.deep], 9);
    // ---- he comes out of it, hat first
    if (out && u < T.land) {
      const x = tr(u, [[T.hat, -420], [T.hat + 0.1, MOUTH[0] - 26, true], [T.head - 0.06, MOUTH[0] - 40], [T.head + 0.12, MOUTH[0] + 136, true], [T.slip, MOUTH[0] + 156], [T.land, 0]]), y = tr(u, [[T.hat, MOUTH[1]], [T.slip, MOUTH[1] + 6], [T.slip + 0.13, tall() ? -262 : -226], [T.land, -186]]), a = tr(u, [[T.hat, 1.57], [T.head + 0.12, 1.42], [T.slip, 1.2], [T.land - 0.04, -0.06]]), sq = tr(u, [[T.hat, 0.8], [T.hat + 0.08, 1.14, true], [T.hat + 0.2, 1], [T.head, 0.86], [T.head + 0.1, 1.1, true], [T.slip, 1], [T.land, 1]]);
      g.save(); g.beginPath(); g.ellipse(MOUTH[0] + 9, MOUTH[1], 32, 82, 0.03, 0, TAU); g.rect(MOUTH[0] + 8, -1400, 2000, 2400); (u < T.slip ? [[8, 104], [-30, 104], [-30, 1400], [8, 1400]] : [[8, 96], [-62, 82], [-340, 58], [-1100, 58], [-1100, 1400], [8, 1400]]).forEach(([px, py], i) => (i ? g.lineTo(MOUTH[0] + px, MOUTH[1] + py) : g.moveTo(MOUTH[0] + px, MOUTH[1] + py))); g.closePath(); g.clip();      /* what hangs out of the pipe: at first only the end of his hat, and later all of him along its lower side. In the pipe one sees nothing of him */
      const nx = x - Math.sin(a) * 96, ny = y + Math.cos(a) * 96, loose = smooth(T.slip + 0.02, T.land, u), tx = lerp(MOUTH[0] - 60, nx - 40, loose), ty = lerp(MOUTH[1], ny + 210, loose);
      if (u > T.head - 0.04) { tube(g, [[tx, ty, lerp(150, 250, loose)], [lerp(tx, nx, 0.5), lerp(ty, ny, 0.5) - 14 * (1 - loose), lerp(136, 240, loose)], [nx, ny, lerp(120, 190, loose)]], C.ink, { w: [0, 0], ink: C.ink, blunt: 0.5, round: 1 }); if (loose > 0.3) { const dx = tx - nx, dy = ty - ny, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, far = lerp(60, 175, loose); for (const q of [-1, 1]) at(g, tx + ux * far - uy * q * 44, ty + uy * far + ux * q * 44, Math.atan2(-ux, uy) + q * 0.2, 1.35, () => { g.scale(q, 1); S.shoe.draw(g); }); line(g, [[tx - 40, ty - 90, 1], [lerp(tx, nx, 0.45) - 60, lerp(ty, ny, 0.45) - 70, 6], [nx - 74, ny - 10, 1]], C.pale); } at(g, x, y, a, 1.43, () => { g.translate(0, -124); S.collar.draw(g); }); }
      g.save(); g.translate(x, y); g.rotate(a); g.scale(1.22 / sq, 1.22 * sq); face(g, t, { taken: 0, lid: 0, wide: 1, look: { x: 0.2, y: 0.3 }, grin: 1, brow: 0.8, up: 6, bob: Math.sin(u * 30) * 0.5 }); g.restore(); g.restore();
      spray(g, MOUTH[0] + 40, MOUTH[1], (u - T.hat) / 0.42, 13, 150, [WATER, C.pale, C.deep], 5);
    }
    // ---- open for business. Then his shoulder, then what is behind him, then us
    if (u >= T.land && u < T.gone) {
      const l = u - T.land, squash = 1 - 0.16 * Math.exp(-l * 9) * Math.cos(l * 24), odd = smooth(T.drop + 0.08, T.drop + 0.2, u), sc = u > T.scare ? outBack(clamp((u - T.scare) / 0.2)) : 0, hold = outBack(clamp((u - T.sell) / 0.2)), shut = u > T.gone - 0.14 ? 1 : 0, taken = clamp((u - T.take) / (T.gone - T.take));
      const lk = { x: tr(u, [[T.land, 0.15], [T.drop + 0.06, 0.15], [T.drop + 0.16, -1], [T.up, -1], [T.up + 0.3, -0.75], [T.scare - 0.14, 0.75], [T.scare, 0.7], [T.scare + 0.09, 0]]), y: tr(u, [[T.land, 0.3], [T.drop + 0.06, 0.3], [T.drop + 0.16, 1], [T.up, 1], [T.up + 0.3, -1.1], [T.scare, -1.1], [T.scare + 0.09, 0.12]]) }, wide = tr(u, [[T.drop, 0], [T.drop + 0.16, 0.25], [T.up, 0.25], [T.up + 0.3, 0.8], [T.scare + 0.09, 1]]);
      const face = { lid: shut ? 1 : lerp(0.4, 0, clamp(wide * 1.8)), wide, shut, look: lk, tiny: clamp(sc), ears: clamp(sc), worry: tr(u, [[T.up, 0], [T.up + 0.35, 0.7], [T.scare + 0.1, 1]]), grin: lerp(1, 0.25, odd), chatter: sc > 0.5 ? 1 : 0, sad: 0, talk: u < T.drop - 0.8 ? Math.abs(Math.sin(u * 13)) * 0.7 * smooth(T.sell, T.sell + 0.05, u) : 0, up: tr(u, [[T.land, 3], [T.scare, 5], [T.scare + 0.08, 22, true], [T.scare + 0.3, 11]]), brow: 0.2 + 0.5 * clamp(sc), fell: u - T.fall };
      g.save(); g.scale(2 - squash, squash); clean(g, t, { hold: u > T.sell ? hold : 0, wet: 1, scare: clamp(sc, 0, 1.1), shake: calm ? 0 : clamp(sc) * (1 - taken * 0.6), lost: u - T.scare, spot: u - T.drop, hy: 0, tilt: tr(u, [[T.land, -0.05], [T.drop + 0.06, -0.05], [T.drop + 0.2, -0.17], [T.up, -0.17], [T.scare - 0.14, 0.12], [T.scare + 0.1, 0]]), face }); g.restore();
      if (u <= T.scare) splat(g, u - T.drop, t);
      if (u > T.drop - 0.3 && u < T.drop) { const p = (u - T.drop + 0.3) / 0.3, y = lerp(top + 78, -158, p * p); bead(g, DX, y, 15, C.ink); bead(g, DX, y + 0.5, 11, C.pink); bead(g, DX + 1.4, y + 2.6, 7.4, C.ink); }
      const says = (rows, a, b) => { if (u > a && u < b) scrap(g, rows, outBack(clamp((u - a) / 0.13)) * (1 - inCubic(clamp((u - b + 0.1) / 0.1))), calm ? 9 : u - a, c.k, (v.W - c.x) / c.k, top); }; says(SAYS.sell, T.sell, T.drop + 0.16); says(SAYS.scare, T.scare + 0.12, T.take + 0.12);
      if (u > T.take) swallow(g, t, clamp((u - T.take) / (T.gone - 0.03 - T.take)));
    }
    // ---- and then it has him
    if (u >= T.gone && u < T.open) {
      const l = u - T.gone, thud = u > T.hatDown ? Math.exp(-(u - T.hatDown) * 12) * Math.cos((u - T.hatDown) * 30) : 0, k = 1 + 0.16 * Math.exp(-l * 8) * Math.cos(l * 22) + 0.07 * thud - 0.12 * smooth(T.open - 0.14, T.open, u);
      if (l < 0.16) { const p = inCubic(l / 0.16); g.save(); g.scale(lerp(1, 0.72, p), 1); goo(g, wave(t, lerp(crest(), 250, p)), { film: BROAD, under: 1, inside: () => swirl(g, t, -190, 1.35 * crest() / 376) }); g.restore(); }
      goo(g, lumpAt(t, k, Math.max(0, Math.sin(l * 9)) * 0.6).map(([x, y, ...q]) => [x, y * LOW(), ...q]), { film: FILM.map(([a, b, col, x, y]) => [a * 1.4, b * 1.5, col, x, y]), under: 1, inside: () => swirl(g, t, -120) });
      [0, 1, 2, 3].forEach((i) => { const a = t * 2.1 + i * TAU / 4, y = (-146 + Math.sin(a) * 62) * LOW(), x = Math.cos(a) * 108; at(g, x, y, a * 0.6, 1.1, () => S.ware[i].draw(g)); at(g, x + 18, y + 42, Math.sin(a) * 0.4, 0.9, () => S.price[i].draw(g)); });
      spray(g, 0, -200, l / 0.5, 16, 240, [C.accent, C.pink, C.violet], 21);
    }
    // ---- there he is again
    if (u >= T.open) { const l = u - T.open, k = 1 + 0.13 * Math.exp(-l * 9) * Math.cos(l * 20); spray(g, 0, -190, l / 0.55, 22, 330, [C.accent, C.pink, C.violet], 33); g.save(); g.translate(0, -20); g.scale(k, 2 - k); bossA(g, t, { gaze: { x: 0, y: 0 }, open: lerp(0.18, 1, outBack(clamp(l / 0.24))), drop: l }); g.restore(); }
    // ---- the only thing that it cannot get a hold of
    if (u >= T.gone && u < T.open) { const p = clamp((u - T.gone) / (T.hatDown - T.gone)), rest = -230 * LOW() - (1 - LOW()) * 22, leap = clamp(rest - top - 196, 20, 96), y = u < T.hatDown ? lerp(-150, rest, clamp(p * 2)) - Math.sin(p * Math.PI) * leap : rest + 9 * Math.exp(-(u - T.hatDown) * 12) * Math.cos((u - T.hatDown) * 30), sq = u > T.hatDown ? 1 - 0.2 * Math.exp(-(u - T.hatDown) * 12) * Math.cos((u - T.hatDown) * 30) : 1; g.save(); g.translate(0, y); g.rotate(u < T.hatDown ? Math.sin(p * TAU) * 0.34 : 0); g.scale(1.22 * (2 - sq), 1.22 * sq); hat(g, t, { bob: u < T.hatDown ? Math.sin(u * 22) * 0.6 : 0 }); g.restore(); }
    // ---- the floor, then the water he came with, then the other thing
    g.fillStyle = C.ink; g.fillRect(-900, -9, 1800, 1200); const wet = smooth(T.hat + 0.05, T.land, u); if (wet > 0 && flood < 1) { const q = pool(t, u > T.land ? Math.exp(-(u - T.land) * 4) : 0).map(([x, y]) => [x, y + 26 * (1 - wet)]); trace(g, q); g.fillStyle = C.ink; g.fill(); g.save(); g.translate(0, 4.5); trace(g, q); g.fillStyle = C.deep; g.fill(); g.restore(); for (const [x, w] of [[-236, 60], [-96, 34], [70, 52], [214, 38]]) line(g, [[x - w, 7 + 26 * (1 - wet), 0.6], [x + Math.sin(t * 1.4 + x) * 12, 5 + 26 * (1 - wet), 4], [x + w, 7 + 26 * (1 - wet), 0.6]], WATER); g.fillStyle = C.ink; g.fillRect(-900, 26, 1800, 1200); }
    if (flood > 0) { g.save(); g.translate(0, 60 * (1 - flood)); goo(g, pool(t, 0), { film: FILM.map(([a, b, col]) => [a * 1.2, b * 1.3, col, 0, 1.6]), inside: () => marble(g, t * 0.6, -640, 540, [[-2, 6, 12, C.violet, 0.7, 1], [18, 6, 9, C.pink, -0.7, 3], [58, 9, 15, C.violet, 0.5, 5], [96, 8, 9, C.accent, -0.5, 2], [134, 9, 16, C.pink, 0.5, 4]]) }); g.restore(); }
    for (const q of [-1, 1]) spray(g, q * 172, -26, (u - T.land + 0.05) / 0.55, 10, 170, [WATER, C.pale, C.deep], 14 + q);
    g.restore(); Stage.screen(g);
  }

  /* upright on a tall phone there is less height over the desk: he is smaller there */
  const room = () => { const v = Stage.view; return v.side ? 1 : lerp(0.77, 0.915, clamp((-v.t - 262) / 80)); };
  const gazeA = F.gaze(300);
  function boss(g, t, s) { if (look !== 'B') return fight(g, t, s); const k = room(); g.save(); g.scale(k, k); bossB(g, t, Object.assign({}, s, { gaze: gazeA(s, t, -30, -190) })); g.restore(); }
  /* his right hand, the one that is still his: four fingers over the edge, the thumb behind it. While he waits they drum. It holds on when it hurts */
  function bossHand(g, t, s) {
    const lift = s.lift || 0; if (lift > 0.98) return; const v = Stage.view, z = room(), p = F.corner(0, 0), up = smooth(0, 1, lift), m = look === 'B' ? null : minded(s, t), hard = m ? Math.max(s.hurt || 0, /^(hurt|windup|dread|crossed)$/.test(m.mood) ? 1 : 0) : 0, late = m && m.mood === 'dying' ? inCubic(clamp((s.moodT - 0.5) / 0.7)) : 0; if (late > 0.98) return;
    const x0 = v.side ? Math.min(p.x + 46, -150) : Math.max(p.x + 74, -178), x = x0 - up * Math.max(200, x0 - v.l + 130), y = (v.side ? p.y : p.y + 20) - up * 120 + hard * 3 + late * 130 + Math.sin(t * 63) * 1.4 * hard * (Stage.calm ? 0 : 1);
    /* the hand he holds a coat with, turned */
    const k = 1.24 * z, wx = x + 66 * k / 1.24, wy = y - 10 * z, beat = (t % 3.7) * 7, tap = !m || hard || Stage.calm || m.mood !== 'idle' || beat > 4 || m.plea > 0.1 ? 0 : 4 - Math.floor(beat);
    const paint = () => { g.save(); g.translate(x, y); g.rotate(Math.PI / 2 + 0.1); g.scale(-k, k); S.rest[tap].draw(g); g.restore(); }; if (late > 0) F.sill(g, paint); else paint();
    F.sill(g, () => {
      const q = m ? [[wx + 34 * z, wy - 44 * z, 66 * z], [wx + 26 * z, wy - 14 * z, 76 * z], [wx + 13 * z, wy + 4 * z, 78 * z], [wx - 7 * z, wy + 8 * z, 70 * z]].filter((a, i) => i || up < 0.02) : [[-40 * z, -28 * z, 66 * z], [-70 * z, -40 * z, 62 * z], [wx + 14, wy + 2, 74 * z], [wx - 6, wy + 8, 68 * z]];
      if (m && up >= 0.02) q.unshift([-90 * z, -112 * z, 66 * z], [lerp(-90 * z, wx + 26 * z, 0.5), lerp(-112 * z, wy, 0.45), 72 * z]); tube(g, q, C.ink, { w: [0, 0], ink: C.ink, blunt: 0.4, step: 9 }); line(g, [[wx - 2, wy - 27 * z, 1], [wx - 13, wy + 2, 5], [wx - 8, wy + 32 * z, 1]], C.pale);
    });
  }

  /* ================================================================ FLUSH  (page space)
     He pulls the chain, and everything on this square and round it goes down the drain. a.cells: before it happens these are the drains, one or two of them. While it happens they are either the same or every square that goes:
     then the drains are the ones with the most of them round about (or a.hubs says so). a.size is a square */
  const COLS = [C.violet, C.pink, C.accent];
  /* water going round a hole. r: how far it reaches, r0: where it ends, turn: how far it has gone round */
  function vortex(g, x, y, r, r0, turn, n = 6, fat = 1, wound = 2.6, cols = COLS) {
    for (let i = 0; i < n; i++) { const a0 = i / n * TAU + turn, q = []; for (let j = 0; j <= 9; j++) { const u = j / 9, a = a0 - u * wound, d = lerp(r0, r, u); q.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.96, 0.6 + Math.sin(Math.min(1, u * 1.08 + 0.02) * Math.PI) * r * [0.15, 0.1, 0.055][i % 3] * fat]); } line(g, q, cols[i % 3], 1); }
  }
  const puddle = (g, x, y, r, t, n = 44, w = 0.05) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, d = r * (1 + w * Math.sin(a * 5 + t * 2.3) + w * 0.6 * Math.sin(a * 3 - t * 1.7)); i ? g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) : g.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); };
  /* a drain in the page. What is written on the square stays to be read: it all goes on round it. k: how far it is open, near: it is the next thing that happens */
  function drain(g, x, y, z, t, k, near, mark) {
    const w = t * (Stage.calm ? 0.25 : near ? 2.4 : 1), r = z * 0.47 * k, r0 = z * (mark ? 0.33 : 0.13) * k; if (k <= 0.02) return;
    // it pulls already
    if (near) for (let i = 0; i < 6; i++) { const u = round(-w * 0.21 + i * 0.37, 1), a = i / 6 * TAU + w * 0.8, d = z * lerp(0.62, 0.98, u), l = 0.5 + 0.2 * Math.sin(i * 2); for (const [e, c] of [[4, C.ink], [0, COLS[i % 3]]]) line(g, [0, 1, 2, 3].map((j) => [x + Math.cos(a - j * l / 3) * (d + j * 2), y + Math.sin(a - j * l / 3) * (d + j * 2), (z * 0.05 + e) * Math.sin((j + 0.3) / 3.6 * Math.PI) * Math.sin(u * Math.PI) + 0.5]), c, 1); }
    puddle(g, x, y, r + z * 0.045, w); g.lineJoin = 'round'; if (mark) { g.moveTo(x + r0, y); g.arc(x, y, r0, 0, TAU, true); } g.fillStyle = C.ink; g.fill('evenodd');
    vortex(g, x, y, r * 0.98, r0 + z * 0.02, w * 1.4, 6, mark ? 0.62 : 1.05, mark ? 1.5 : 2.3); if (!mark) { dot(g, x, y, r0 * 1.15, r0 * 1.15, C.ink); }
    // bubbles come up out of it, and burst
    for (let i = 0; i < (near ? 5 : 3); i++) { const u = round(t * (Stage.calm ? 0.2 : 0.62) + i * 0.41, 1), a = -0.5 - i * 2.4 + Math.floor(t * 0.62 + i * 0.41) * 1.9, d = r * 0.92, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d - z * 0.12 * u, b = z * (0.05 + 0.022 * (i % 3)) * outBack(clamp(u / 0.35)) * k, c = COLS[(i + 1) % 3]; if (u > 0.84) { const q = (u - 0.84) / 0.16; for (let j = 0; j < 5; j++) { const h = j / 5 * TAU + i; line(g, [[X + Math.cos(h) * b * (1 + q * 0.5), Y + Math.sin(h) * b * (1 + q * 0.5), 1], [X + Math.cos(h) * b * (1.4 + q * 0.9), Y + Math.sin(h) * b * (1.4 + q * 0.9), z * 0.035 * (1 - q)]], C.ink, 1); } } else { dot(g, X, Y, b + z * 0.022, b + z * 0.022, C.ink); dot(g, X, Y, b, b, c); dot(g, X - b * 0.34, Y - b * 0.36, b * 0.26, b * 0.26, C.pale); } }
  }
  function hubs(a) {
    if (a.hubs && a.hubs.length) return a.hubs; const L = a.cells || []; if (L.length < 4) return L; const z = a.size || L[0].size, near = (p, q) => Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) < z * 1.2, out = []; let left = L.slice();
    while (left.length && out.length < 2) { const cx = left.reduce((n, q) => n + q.x, 0) / left.length, cy = left.reduce((n, q) => n + q.y, 0) / left.length, best = L.map((q) => [left.filter((p) => near(p, q)).length * 1000 - Math.hypot(q.x - cx, q.y - cy), q]).sort((p, q) => q[0] - p[0])[0][1]; out.push(best); left = left.filter((p) => !near(p, best)); } return out;
  }
  function telegraph(g, t, a) { hubs(a).forEach((c, i) => drain(g, c.x, c.y, c.size || a.size, t + i * 0.7, 1, a.turnsLeft === undefined || a.turnsLeft <= 1, c.mark)); }
  /* a mark as he sees it go, in ink: the real one lies under the water by then */
  function written(g, m, x, y, z, turn) { at(g, x, y, turn, z / 100, () => { if (m === 'O') { g.beginPath(); g.ellipse(0, 0, 32, 32, 0, 0, TAU); g.lineWidth = 17; g.strokeStyle = C.ink; g.stroke(); g.lineWidth = 9; g.strokeStyle = '#d3231b'; g.stroke(); return; } for (const [w, c] of [[16, C.ink], [8, C.pale]]) for (const q of [-1, 1]) line(g, [[-30 * q, -30, w], [30 * q, 30, w]], c, 1); }); }
  const attack = {
    dur: CHAIN.dur, hit: CHAIN.pull / CHAIN.dur,
    draw(g, p, a) {
      const t = p * CHAIN.dur, u = t - CHAIN.pull, L = a.cells || [], H = hubs(a), size = a.size || (L[0] && L[0].size) || 90; if (!H.length) return;
      if (u < 0) { telegraph(g, t, Object.assign({}, a, { turnsLeft: 1 })); return; }
      const grow = u < 0.12 ? outBack(clamp(u / 0.12)) : 1, gone = inCubic(clamp((t - 0.82) / 0.24)), R = size * 1.62 * grow * (1 - gone), spin = Stage.calm ? 0 : u * 9 + u * u * 6;
      for (const h of H) if (R > 2) { puddle(g, h.x, h.y, R, t * 3, 64, 0.035); g.fillStyle = C.ink; g.fill(); g.save(); g.clip(); vortex(g, h.x, h.y, R * 1.02, size * 0.12, spin, 9, 0.92, 3.1); g.restore(); puddle(g, h.x, h.y, R, t * 3, 64, 0.035); g.lineWidth = size * 0.05 * (1 - gone * 0.6); g.lineJoin = 'round'; g.strokeStyle = C.accent; g.stroke(); g.lineWidth = size * 0.02; g.strokeStyle = C.ink; g.stroke(); }
      // round and round, and down
      const go = clamp((u - 0.03) / 0.52); for (const c of L) { if (!c.mark) continue; const h = H.reduce((b, q) => (Math.hypot(q.x - c.x, q.y - c.y) < Math.hypot(b.x - c.x, b.y - c.y) ? q : b), H[0]), d = Math.hypot(c.x - h.x, c.y - h.y), k = clamp(go * 1.25 - 0.25 * Math.min(1, d / size / 1.5)), e = k * k, z = size * (1 - 0.82 * e); if (k >= 1) continue; const w = Math.atan2(c.y - h.y, c.x - h.x) + 5.2 * e, q = d * (1 - e); written(g, c.mark, h.x + Math.cos(w) * q, h.y + Math.sin(w) * q, z, 6 * e); }
      // the hole, and what it says when the last of it has gone
      for (const h of H) { const r = size * 0.13 * (1 - gone); if (r > 1) { dot(g, h.x, h.y, r * 1.5, r * 1.5, C.ink); } const l = t - 1; if (l > -0.02 && l < 0.13) { const q = clamp(l / 0.12), b = size * 0.17 * outBack(clamp(q * 2)) * (1 - inCubic(q)); if (b > 0.5) { dot(g, h.x, h.y - size * 0.1 * q, b + size * 0.03, b + size * 0.03, C.ink); dot(g, h.x, h.y - size * 0.1 * q, b, b, C.pink); dot(g, h.x - b * 0.3, h.y - size * 0.1 * q - b * 0.35, b * 0.25, b * 0.25, C.pale); } } }
    },
  };
  /* ================================================================ THE LAST FILM: what is left of it is Eddie
     defeat.draw(g, u), the same space and the same rules as the film above (any second on its own, haste, calm).
       cover  it hurts, he shuts his eyes, and it closes over him once more    pop  it cannot hold him    run  off it runs, down the drain in the floor
       gulp   gone. ask  he has no idea       doff  his hat    give  it is for us    down  he stands it on the edge of the page    bye  he waves    flush  the usual way out */
  const Z = { cover: 0.2, pop: 0.85, run: 1.05, gulp: 1.95, ask: 2.05, doff: 3.2, give: 3.65, down: 4.6, bye: 4.7, flush: 5.05, gone: 5.6, end: 6 }, CALM2 = [[0, 1.45], [1.3, 2.9], [2.9, 4.3], [4.5, 5.98]];
  const LAST = { ask: ['Did I sell', 'anything?'], give: ['Take it.', "It's still warm."] };
  const CUES2 = [[0, 'gum_peel', { pitch: -9 }], [Z.cover + 0.02, 'bubble', { pitch: -12 }], [Z.cover + 0.28, 'bubble', { pitch: -9 }], [Z.pop, 'pop', { pitch: -10 }], [Z.pop + 0.02, 'stain', { pitch: -3 }], [Z.run, 'slide', { pitch: -8 }], [Z.run + 0.25, 'bubble', { pitch: -6 }], [Z.run + 0.5, 'bubble', { pitch: -2 }], [Z.gulp, 'bubble', { pitch: -14 }], [Z.gulp + 0.04, 'pop', { pitch: 4, vol: 0.5 }], [Z.ask, 'eddie_psst', { vol: 0.8 }], [2.9, 'drip', { vol: 0.5 }],
    [Z.doff + 0.08, 'flap', { pitch: 3, vol: 0.7 }], [Z.give, 'whoosh', { pitch: 4, vol: 0.5 }], [Z.give + 0.25, 'sparkle', { vol: 0.8 }], [Z.down, 'land', { pitch: 2, vol: 0.7 }], [Z.flush - 0.1, 'toilet_flush', {}], [Z.gone - 0.1, 'bubble', { pitch: -10 }], [Z.gone, 'pop', { pitch: 2, vol: 0.6 }]];
  const DRAIN = () => (tall() ? [172, 66] : [244, 30]), GIFT = () => (tall() ? [52, 112, 1.48] : [146, 57, 1.7]), KEEP = () => (tall() ? [-34, 118, 1.95] : [-8, 40, 2.3]);
  function cam2(u) { const v = Stage.view, z = F.track(u, [[0, tall() ? 0.92 : 0.94], [Z.pop + 0.12, tall() ? 0.92 : 0.94], [Z.run + 0.3, 1], [Z.gone, 1], [Z.end, 1.05]]); if (v.side) { const k = Math.min(v.H / 446, v.W / 700) * z; return { k, x: v.W / 2 - 16 * k, y: v.H - 54 * k }; } const k = v.W / 500 * z; return { k, x: v.W / 2 - 4 * k, y: v.H * 0.8 }; }
  /* What is under the hat has been under the hat for years. One tuft of it still hopes */
  function mop(g, t, bob = 0) {
    const w = Math.sin(t * 5) * 3 + bob * 14, q = smoothed([[-59, -8, 0, 1], [-63, -40], [-48, -66], [-22, -78], [2, -80], [6 + w * 0.4, -98], [22 + w, -116, 0, 1], [17 + w * 0.4, -98], [17, -79], [42, -70], [58, -46], [60, -8, 0, 1], [52, -27], [45, -42], [34, -30, 0, 1], [28, -47], [12, -29, 0, 1], [3, -49], [-13, -31, 0, 1], [-20, -50], [-36, -29, 0, 1], [-42, -45], [-52, -30]], 5); trace(g, q); g.fillStyle = C.ink; g.fill(); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = C.ink; g.stroke();
    line(g, [[-46, -52, 0.8], [-34, -65, 4], [-14, -71, 0.8]], C.teal); line(g, [[-30, -50, 0.8], [-22, -60, 2.6], [-8, -64, 0.8]], C.teal); line(g, [[24, -68, 0.8], [38, -59, 3], [46, -46, 0.8]], C.teal);
  }
  /* a hole in the floor with water going round it. k: how far it is open, cols: whose water */
  function plug(g, x, y, r, t, k, cols) { if (k <= 0.02) return; at(g, x, y, 0, 1, () => { g.scale(1, 0.3); dot(g, 0, 0, r * 1.16, r * 1.24, C.iron); dot(g, 0, 0, r * 1.02, r * 1.02, C.ink); if (cols) { g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); vortex(g, 0, 0, r * 1.04, r * 0.12, t * 7, 6, 1.1 * k, 2.6, cols); g.restore(); } }); }
  function defeat(g, u0) {
    const v = Stage.view, calm = Stage.calm, u = calm ? CALM2.reduce((a, [s, w]) => (u0 >= s ? w : a), CALM2[0][1]) : u0, c = cam2(u), t = u + 2, tr = F.track, D = DRAIN(), wild = calm ? 0 : 1; Stage.screen(g); g.fillStyle = C.ink; g.fillRect(0, 0, v.W, v.H); g.save(); g.translate(c.x, c.y);
    const jolt = wild * (7 * Math.exp(-u * 6) + (u > Z.pop ? 9 * Math.exp(-(u - Z.pop) * 9) : 0) + (u > Z.gone ? 4 * Math.exp(-(u - Z.gone) * 10) : 0)); g.scale(c.k, c.k); g.translate(Math.sin(u * 71) * jolt, Math.cos(u * 83) * jolt); const W = wallNow(), top = -c.y / c.k; g.drawImage(W.cv, W.x0, W.y0, W.w, W.h);
    // ---- the ceiling dries up, and what stood behind him falls over
    const seep = 1 - smooth(Z.pop, Z.gulp - 0.2, u); if (seep > 0.001) { const q = hang(-620, 560, (x) => top + 14 - 40 * (1 - seep) + Math.sin(x * 0.02) * 5, DROPS.map(([x, w, l], i) => [x * 1.3, w, l * (0.8 + 0.2 * Math.sin(t * 0.7 + i * 1.9)) * (0.3 + 0.7 * seep)]).sort((a, b) => a[0] - b[0])); q.push([560, -1500, 0, 1], [-620, -1500, 0, 1]); goo(g, smoothed(q)); }
    const high = tr(u, [[0, 1], [Z.cover, 1], [Z.pop, 0.55], [Z.pop + 0.35, 0]]); if (high > 0.02) goo(g, wave(t, crest() * high + 6), { film: BROAD, under: 1, inside: () => swirl(g, t, -190, 1.35 * crest() / 376) });
    // ---- the light is his again
    if (u >= Z.pop) { const n = 13, r = 1100 * outCubic((u - Z.pop) / 0.25) * (1 - smooth(Z.gulp, Z.ask, u)); if (r > 2) { g.fillStyle = C.wall2; g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU + wild * t * 0.12, w = 0.13 + 0.05 * Math.sin(i * 2.3); g.moveTo(0, -190); g.lineTo(Math.cos(a - w) * r, -190 + Math.sin(a - w) * r); g.lineTo(Math.cos(a + w) * r, -190 + Math.sin(a + w) * r); g.closePath(); } g.fill(); } }
    // ---- he, as it had him
    const over = smooth(Z.cover, Z.cover + 0.32, u); if (u < Z.pop && over < 0.99) { g.save(); g.translate(0, -13); g.scale(0.955, 0.955); const j = Math.exp(-u * 5); body(g, t, Object.assign({}, IDLE, { x: Math.sin(u * 60) * 4 * wild, y: 8 * over, turn: -0.12 * j, shut: 1, grit: 1, grin: 0.3, up: 8 + 20 * j, op: [1 - 0.5 * over, 1 - 0.5 * over], low: 0.4 * over, hand: [188, -176 + 40 * over, 0.12, 1.26], arm: [142, -50, 214, -16], strand: [1 - smooth(0.02, 0.2, u), 1 - smooth(0.08, 0.26, u)], gx: 15 }), { top: (top + 13) / 0.955, kind: 'open', own: 1, look: { x: 0, y: 0 }, tag: 'SOLD', rot: 0 }); g.restore(); }
    // ---- and he, as he is
    const sink = inCubic(clamp((u - Z.flush - 0.05) / (Z.gone - Z.flush - 0.05))), here = u >= Z.pop && u < Z.gone, spin = smooth(Z.flush, Z.flush + 0.2, u), off = u > Z.doff + 0.14, gift = GIFT(), keep = KEEP();
    // the way of the hat: from his head, round to the front, and down on to the edge
    const hx = tr(u, [[Z.doff + 0.14, 0], [Z.doff + 0.32, 66], [Z.give + 0.12, gift[0], true], [Z.gone - 0.15, gift[0]], [Z.gone + 0.2, keep[0]]]), hy = tr(u, [[Z.doff + 0.14, -196], [Z.doff + 0.32, -150], [Z.give + 0.12, gift[1] - 16, true], [Z.down - 0.05, gift[1] - 16], [Z.down, gift[1], true], [Z.gone - 0.15, gift[1]], [Z.gone + 0.2, keep[1]]]), hz = tr(u, [[Z.doff + 0.14, 1.22], [Z.doff + 0.32, 1.26], [Z.give + 0.12, gift[2], true], [Z.gone - 0.15, gift[2]], [Z.gone + 0.2, keep[2]]]), hr = tr(u, [[Z.doff + 0.14, 0], [Z.doff + 0.3, 0.2], [Z.give + 0.12, -0.08], [Z.down, 0.02]]) + (u > Z.give && u < Z.down ? Math.sin(u * 5) * 0.02 : 0);
    const aside = (tall() ? -26 : -64) * smooth(Z.doff + 0.3, Z.give + 0.16, u);
    if (here) {
      const l = u - Z.pop, sq = 1 - 0.14 * Math.exp(-l * 8) * Math.cos(l * 22), back = smooth(Z.bye - 0.05, Z.bye + 0.1, u), blinkd = (l > 0.42 && l < 0.5) || (l > 0.62 && l < 0.7) || (u > 2.62 && u < 2.7) || (u > 4.42 && u < 4.5) ? 1 : 0;
      const look = { x: tr(u, [[Z.pop + 0.4, 0], [Z.run + 0.3, 0.95], [Z.gulp, 0.95], [Z.ask - 0.1, 0], [Z.doff, 0], [Z.doff + 0.3, 0.5], [Z.give + 0.1, 0.2], [Z.give + 0.3, 0]]), y: tr(u, [[Z.pop + 0.4, 0.1], [Z.run + 0.3, 0.9], [Z.gulp, 0.9], [Z.ask - 0.1, 0.1], [Z.doff, 0.1], [Z.doff + 0.2, -0.6], [Z.give, 0.3], [Z.give + 0.3, 0.1]]) };
      const ask = u > Z.ask && u < Z.doff ? 1 : 0, talk = (ask && u < Z.ask + 0.75) || (u > Z.give + 0.1 && u < Z.give + 0.85) ? Math.abs(Math.sin(u * 13)) * 0.7 : 0, f = { lid: tr(u, [[Z.pop, 0], [Z.run, 0], [Z.ask, 0.26]]), wide: tr(u, [[Z.pop, 1], [Z.gulp, 0.7], [Z.ask, 0.2], [Z.flush, 0.1], [Z.flush + 0.2, 0.9]]), shut: blinkd, look, worry: tr(u, [[Z.pop, 0.8], [Z.ask, 0.7], [Z.doff, 0.7], [Z.give, 0.1]]), grin: tr(u, [[Z.pop, 0.3], [Z.gulp, 0.35], [Z.doff, 0.4], [Z.give, 1]]), brow: tr(u, [[Z.pop, 0.6], [Z.ask, 0.3], [Z.give, 0.5]]), up: tr(u, [[Z.pop, 30], [Z.pop + 0.28, 2], [Z.pop + 0.36, 5]]), bob: 0.6 * Math.exp(-l * 4) * Math.sin(l * 18), talk, bare: off ? 1 : 0, hop: off ? Math.exp(-(u - Z.doff - 0.14) * 5) * Math.cos((u - Z.doff) * 20) : 0 };
      g.save(); if (u > Z.flush) { g.beginPath(); g.rect(-900, -1500, 1800, 1500 + 6); g.clip(); } g.translate(aside, 440 * sink); const turn = spin * wild * (0.5 + 0.5 * Math.cos((u - Z.flush) * 26 + Math.PI)); g.scale((2 - sq) * (1 - 0.42 * turn), sq * (1 + 0.1 * spin)); clean(g, t, { hold: 0, wet: 1, wave: back, tilt: tr(u, [[Z.pop, 0], [Z.run + 0.3, 0.1], [Z.gulp, 0.1], [Z.ask, -0.1], [Z.doff, -0.1], [Z.give, 0.03], [Z.bye, 0.03], [Z.bye + 0.2, -0.06]]), face: f });
      g.restore();
    }
    // ---- the floor, and the drain in it. A wet one
    g.fillStyle = C.ink; g.fillRect(-900, -9, 1800, 1200); for (const [x, y, w] of [[-250, 2, 70], [-150, 24, 40], [92, 2, 44], [-40, 40, 54], [330, 6, 40]]) line(g, [[x - w, y, 0.6], [x + Math.sin(t * 1.4 + x) * 8, y - 1.6, 3.6], [x + w, y, 0.6]], C.deep);
    const pull = u < Z.run ? 0.35 : u < Z.gulp ? 1 : 0; plug(g, D[0], D[1], 58, t, 1, pull ? COLS : null);
    // it runs, and it does not look back
    if (u > Z.pop && u < Z.gulp) {
      const p = clamp((u - Z.pop) / (Z.gulp - Z.pop)), a = lerp(tall() ? -206 : -300, D[0] - 10, inCubic(p)), b = lerp(230, D[0], smooth(0, 0.2, p)), fat = 40 * (1 - 0.6 * p) * smooth(0, 0.1, p), up = [], down = [], n = 16; for (let i = 0; i <= n; i++) { const s = i / n, x = lerp(a, b, s), y = lerp(8, D[1], Math.pow(s, 2.4)), h = fat * Math.pow(Math.sin(Math.min(1, s * 0.94 + 0.05) * Math.PI), 0.55) * (1 + 0.34 * Math.sin(s * 15 - u * 26)); up.push([x, y - h * 1.25]); down.unshift([x, y + h * 0.42]); }
      goo(g, smoothed(up.concat(down), 4), { film: FILM.map(([q, w, col, x, y]) => [q, w * 1.1, col, x, y]) }); at(g, D[0], D[1], 0, 1, () => { g.scale(1, 0.3); vortex(g, 0, 0, 56, 6, t * 9, 6, 1.1, 2.6, COLS); });
      if (u > Z.pop + 0.1) at(g, lerp(a, b, 0.62), lerp(8, D[1], 0.3) - fat * 1.1, 0.2 * Math.sin(u * 20), 1 - 0.5 * p, () => { tagOf(g, 'SOLD'); });
    }
    if (u >= Z.gulp && u < Z.gulp + 0.5) { const p = (u - Z.gulp) / 0.42, r = 17 * outBack(clamp(p * 3)), y = D[1] - 8 - 40 * p; if (p < 0.72) { dot(g, D[0], y, r + 3, r + 3, C.ink); dot(g, D[0], y, r, r, C.pink); dot(g, D[0] - r * 0.3, y - r * 0.36, r * 0.24, r * 0.24, C.pale); } else spray(g, D[0], y + 6, (p - 0.72) / 0.5, 7, 52, [C.pink, C.accent], 91); }
    // it closes over him once more, and it cannot hold him
    if (u > Z.cover && u < Z.pop + 0.34) {
      const l = u - Z.pop, k = l < 0 ? 1 + 0.03 * Math.sin(u * 30) + 0.1 * smooth(-0.14, 0, l) : 1 + 0.45 * outCubic(l / 0.34), s = l < 0 ? over : 1 - inCubic(clamp(l / 0.3)) * 0.92; if (s > 0.02) { g.save(); g.translate(0, 12); g.scale(k, s); goo(g, lumpAt(t, 1, l < 0 ? Math.max(0, Math.sin(u * 16)) * 0.9 : 0, 1), { film: FILM.map(([a, b, col, x, y]) => [a * 1.4, b * 1.5, col, x, y]), under: 1, inside: () => swirl(g, t, -120) }); g.restore(); }
      if (l < 0 && over > 0.3) at(g, 0, lerp(-196, -238, over) + 13 + Math.sin(u * 30) * 3, Math.sin(u * 22) * 0.07, 1.22, () => hat(g, t, { bob: Math.sin(u * 22) * 0.5 }));
    }
    spray(g, 0, -190, (u - Z.pop) / 0.6, 24, 320, [C.accent, C.pink, C.violet], 33);
    // ---- the usual way out
    if (u > Z.flush - 0.1) { const k = outBack(clamp((u - Z.flush + 0.1) / 0.2)) * (1 - smooth(Z.gone - 0.05, Z.gone + 0.25, u)), R = 186 * k, w = [WATER, C.deep, C.pale]; if (R > 2) at(g, aside, 10, 0, 1, () => { g.scale(1, 0.2); dot(g, 0, 0, R + 14, R + 30, C.ink); g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); if (u < Z.gone) g.ellipse(0, -40, 96 * (1 - sink * 0.4), 120, 0, 0, TAU, true); g.clip('evenodd'); dot(g, 0, 0, R, R, C.deep); vortex(g, 0, 0, R * 1.03, R * 0.14, t * 9 * (wild || 0.1), 9, 1, 2.8, w); g.restore(); });
      g.save(); g.translate(aside, 0); if (u < Z.gone) for (let i = 0; i < 4; i++) { const a = u * 13 + i * 1.7, y = -14 - i * 21 * spin, r = (150 - i * 17) * k, h = Math.sin(a) * 10; for (const [e, col] of [[4.6, C.ink], [0, w[i % 3]]]) line(g, [[-r, y - 14 + h * 0.4, 1 + e], [-r * 0.45, y + 8 + h, 11 + e], [r * 0.2, y + 11 - h * 0.5, 13 + e], [r * 0.78, y + 2 - h, 7 + e], [r, y - 14, 1 + e]], col, 1); }
      spray(g, 0, -30, (u - Z.flush) / 0.5, 14, 170, w, 17); spray(g, 0, -10, (u - Z.gone) / 0.34, 12, 130, w, 19); g.restore(); }
    // ---- the only thing it never got a hold of. For you
    if (u > Z.doff - 0.16) {
      const near = smooth(Z.doff - 0.16, Z.doff + 0.05, u), leave = smooth(Z.down + 0.02, Z.down + 0.16, u), hk = lerp(1.26, 1.62, smooth(Z.doff + 0.3, Z.give + 0.12, u)), gx = hx + Math.cos(hr) * 66 * hz + (1 - near) * 90 + leave * 120, gy = hy + (Math.sin(hr) * 66 - 32) * hz + (1 - near) * 120 + leave * 14, wx = gx + 2, wy = gy - 46 * hk, low = smooth(Z.doff + 0.2, Z.give, u);
      if (leave < 0.98 && here) { g.save(); tube(g, [[66 + aside, -128, 88], [lerp(150, 130, low), lerp(-120, -74, low) + (1 - near) * 80, 80], [lerp(206, 190, low) + leave * 60, lerp(-226, -96, low) + leave * 60 + (1 - near) * 190, 72], [wx, wy + 6, 56 * hk / 1.26]], C.ink, { w: [0, 0], ink: C.ink, step: 9 }); at(g, gx, gy, 0, hk, () => S.give.draw(g)); g.restore(); }
      if (off) { const bob = Math.exp(-Math.abs(u - Z.down) * 7) * Math.cos((u - Z.down) * 24) * (u > Z.down ? 1 : 0), end = u > Z.gone ? Math.exp(-(u - Z.gone - 0.12) * 6) * Math.sin((u - Z.gone) * 20) : 0; at(g, hx, hy, hr, hz, () => { g.scale(1 + 0.1 * bob, 1 - 0.1 * bob); S.gift.draw(g); at(g, 104, -44, Math.sin(t * 1.9) * 0.16 + bob * 0.6 + end * 0.5, 1, () => { g.translate(-104, 44); S.gem.draw(g); }); });
        // still warm
        const warm = smooth(Z.give + 0.2, Z.give + 0.5, u); if (warm > 0) for (const [x, n] of [[-46, 0], [6, 0.4], [40, 0.75]]) { if (x < 0 && here) continue; const q = calm ? 0.5 : (t * 0.6 + n) % 1, y = -138 - 34 * q, a = Math.sin(q * Math.PI) * warm; at(g, hx, hy, hr, hz, () => line(g, [[x, y + 13, 0.4], [x + 5, y + 6, 4 * a], [x - 4, y - 4, 4.6 * a], [x + 3, y - 14, 0.4]], C.sun)); } }
      if (leave < 0.98 && here && (off || near > 0.6)) { if (!off) at(g, 0, -196 - 2.6 * Math.sin(t * 1.5), 0, 1.22, () => hat(g, t, { up: 5 })); g.save(); at(g, gx, gy, 0, hk, () => { g.beginPath(); g.rect(-80, -26, 200, 120); g.clip(); S.give.draw(g); }); g.restore(); }
    }
    const says = (rows, a, b) => { if (u > a && u < b) scrap(g, rows, outBack(clamp((u - a) / 0.13)) * (1 - inCubic(clamp((u - b + 0.1) / 0.1))), calm ? 9 : u - a, c.k, (v.W - c.x) / c.k, top, aside); }; says(LAST.ask, Z.ask, Z.doff - 0.05); says(LAST.give, Z.give + 0.1, Z.flush);
    g.restore(); Stage.screen(g);
  }

  /* where the round begins: a black page, and he comes up. The entrance is a film of its own, so there is nothing to add */
  BT.Scenes = BT.Scenes || {};
  /* the wall of the films is as large as the glass and larger, and nobody needs it in between. After the last one the large hat goes as well */
  const strike = () => { if (wall) { wall.cv.width = 0; wall = null; } if (S) for (const k of ['gift', 'gem', 'give']) S[k].free(); };
  BT.Scenes.eddie = { border: [0.34, 0.41], title: 'CORRUPTED EDDIE', moods: ['crossed', 'paid', 'win'], palette: C, build, free, world, boss, classroom: world, student: boss, studentHand: bossHand, bossHand, telegraph, attack, paid: PAY.dur, drain,
    film: { get dur() { return Stage.calm ? 5 : T.end; }, haste: 3, calm: CALM, draw: film, at: T, says: SAYS, cues: CUES, songs: [[0, 'stall'], [T.drop, null, { fade: 0.25 }], [T.open, 'boss', { fade: 0.1 }]], free: strike },
    defeat: { get dur() { return Stage.calm ? 6.4 : Z.end; }, haste: 3, calm: CALM2, draw: defeat, at: Z, says: LAST, cues: CUES2, songs: [], free: strike }, get look() { return look; }, set look(v) { look = v; } };
})(window.BT = window.BT || {});

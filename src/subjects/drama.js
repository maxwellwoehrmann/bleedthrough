/* BLEEDTHROUGH: Drama. Thea, who cries on the side that is in the light, and the Phantom, who is all sides.

     PARTS    what the two of them share: the glove and the arm it sits on, the crack down the middle, the face under it
     ACTING   who moves when: cues, springs, blows
     HALL     the classroom: she brought her own spotlight, her own applause, and her own understudy. And the color that gets into it
     THEA     poses, then parts, then draw
     STAGE    the world: ink, a lime spot that is always a little late, and a puppet show on the edge of the page
     PHANTOM  poses and scenes, then parts, then draw
     CURTAIN  telegraph, attack and the page dressed as a stage, in page space
   The echo: hair tied back like a curtain, a face split in light and dark that cannot agree with itself, long gloves,
   the back of the hand to the brow, something white round the neck, a prompt up the sleeve, and a spotlight nobody else asked for.
   Two hands each, never more. A hand is on the page or it is in the air (grip 1 .. 0), and it can always be followed to a shoulder. He has a page, a hat,
   a cape, two puppets and a face to hold on to, and two hands to do it with. That is the joke. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, rnd, noise1, noise2, sample, normals, seed, merge, form, blot, brush, feather, spatter } = BT.Ink;
  const F = BT.Figure, { at, dot, line, track, mix, lay, corner } = F, Stage = BT.Stage;

  const C = { ink: '#140609', deep: '#a50f2d', hot: '#ff8fa0', accent: '#d8f24a', pale: '#faf3e3' };
  const BLUE = '#1729b4', RED = '#d3231b';                            // the two marks, wherever they turn up as actors
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const mirror = (s) => s.replace(/(^|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');
  const write = (g, str, x, y, size, color, turn = 0, font = 'Hand') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const poly = (g, pts, color) => { g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.closePath(); g.fillStyle = color; g.fill(); };
  const starAt = (g, x, y, r, color, a = -Math.PI / 2) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = a + i * TAU / 10, d = i % 2 ? r * 0.44 : r; g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } g.closePath(); g.fillStyle = color; g.fill(); };
  const soft = (k) => { k = clamp(k); return k * k * (3 - 2 * k); }, to = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  let R = null, T = null, W = null, P = null, L = null, S0 = null, inWorld = false;   // hall, Thea, world, Phantom, layers, shared parts

  /* ================================================================ PARTS */
  /* a limb as an outline with normals, so that several can be inked and then filled as one shape: [x, y, normal x, normal y, how far along it 0..1]
     q: [x, y, width] points. o: end, start: how blunt the caps are, 0 for none */
  function hull(q, o = {}) {
    const s = sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2] })), false, o.step || 5), N = normals(s, false), n = s.length, H = [];
    const cap = (e, nx, ny, r, k, u) => { const K = r > 20 ? 14 : 8, a0 = Math.atan2(ny, nx); for (let i = 1; i < K; i++) { const a = a0 + Math.PI * i / K, x = Math.cos(a), y = Math.sin(a), f = Math.sin(Math.PI * i / K) * r * (k - 1); H.push([e[0] + x * r - ny * f, e[1] + y * r + nx * f, x, y, u]); } };
    for (let i = 0; i < n; i++) { const h = s[i][2] * 0.5; H.push([s[i][0] + N[i][0] * h, s[i][1] + N[i][1] * h, N[i][0], N[i][1], i / (n - 1)]); }
    if (o.end !== 0) cap(s[n - 1], N[n - 1][0], N[n - 1][1], s[n - 1][2] * 0.5, o.end || 1, 1);
    for (let i = n - 1; i >= 0; i--) { const h = s[i][2] * 0.5; H.push([s[i][0] - N[i][0] * h, s[i][1] - N[i][1] * h, -N[i][0], -N[i][1], i / (n - 1)]); }
    if (o.start) cap(s[0], -N[0][0], -N[0][1], s[0][2] * 0.5, o.start, 0);
    H.s = s; H.N = N; return H;
  }
  /* the ink round it, thin on one side and thick on the other. k: {ink, w: [thin, thick], sx, sy: where the thick side is}. from, till: it begins somewhere
     along the limb, the way a brush does, and what comes before stays under the paint. gone: and there it has given out again */
  function rind(g, H, k, from = -1, till = 0, gone = 9) { g.beginPath(); for (const p of H) { const d = clamp((p[2] * k.sx + p[3] * k.sy) * 0.5 + 0.5), v = (from < 0 ? 1 : smooth(from, till, p[4])) * (p[4] > gone - 0.14 ? 1 - smooth(gone - 0.14, gone, p[4]) : 1), w = (k.w[0] + (k.w[1] - k.w[0]) * d * Math.sqrt(d)) * v, e = w < 0.6 ? -1.2 : w; g.lineTo(p[0] + p[2] * e, p[1] + p[3] * e); } g.closePath(); g.fillStyle = k.ink; g.fill(); }
  function flesh(g, H, color, e = 0) { g.beginPath(); for (const p of H) g.lineTo(p[0] + p[2] * e, p[1] + p[3] * e); g.closePath(); g.fillStyle = color; g.fill(); }
  /* everything between two places along a limb, bowed as if it went round it: a cuff, a hem, a bit of skin. wide: how far it sticks out */
  function band(g, H, u0, u1, color, wide = 0, bow = 5) {
    const { s, N } = H, n = s.length - 1, i0 = Math.round(u0 * n), i1 = Math.max(i0 + 1, Math.round(u1 * n)), put = (i, v, z) => { const h = s[i][2] * 0.5 * v + Math.sign(v) * wide * Math.abs(v); g.lineTo(s[i][0] + N[i][0] * h - N[i][1] * z, s[i][1] + N[i][1] * h + N[i][0] * z); };
    g.beginPath(); for (let i = i0; i <= i1; i++) put(i, 1, 0); for (let v = 0.6; v > -0.9; v -= 0.4) put(i1, v, bow * (1 - v * v)); for (let i = i1; i >= i0; i--) put(i, -1, 0); for (let v = -0.6; v < 0.9; v += 0.4) put(i0, v, bow * (1 - v * v)); g.closePath(); g.fillStyle = color; g.fill();
  }

  /* An evening glove. The wrist is at 0,0 and the fingers point up, the thumb on the left. From index to little finger:
     u curl 0 straight .. 1 folded, a the way it points (radians), h how far it bends sideways on the way. th [angle, tuck] thumb, lean all of it, front 1 we look into the palm,
     stiff 1 every fingertip is awake, also in a glove that is too long */
  const KN = [[-17, -55, 15], [-5.6, -61, 15.6], [7, -59, 15], [17.6, -51, 13]], LEN = [[27, 18, 14], [30, 20, 15], [28, 19, 14], [20, 14, 11]];
  const PALM = [[0, 19], [-10, 14], [-14, 4], [-16, -4], [-22, -20], [-26, -38], [-24.5, -52], [-17, -60], [-11, -58.5], [-5, -64], [1, -61.5], [7, -62.5], [12.5, -57.5], [18, -56], [24.5, -50], [25.5, -36], [22, -18], [16, -4], [13.5, 4], [9.5, 14]];
  let palm = null;
  function palmOf() {
    if (palm) return palm; const s = sample(PALM.map(([x, y]) => ({ x, y, w: 0, c: false })), true, 5), N = normals(s, true), k = BT.Ink.area(s) > 0 ? 1 : -1; return (palm = s.map((p, i) => [p[0], p[1], N[i][0] * k, N[i][1] * k, clamp((12 - p[1]) / 24)]));
  }
  /* w: which way the fingers point (0 up). f: 1 thumb on the left .. -1 thumb on the right. In between the hand is turning over
     c: {fill, ink, seam, hi, w, shade: where the thick side of the line is, long, fat, tip, empty: too big, the last joints have nobody in them and hang}
     o: prop(g) something in the fist, limp how far the empty ends swing, bent: it hangs down over its own cuff, so there is a wrist to be seen */
  function glove(g, x, y, w, z, side, p, c, o = {}) {
    const f = side < 0 ? -1 : 1, sh = (c.shade === undefined ? 0.8 : c.shade) - w; g.save(); g.translate(x, y); g.rotate(w); g.scale(z * f * Math.max(0.24, Math.abs(side)), z);
    const L = c.long || 1, fat = c.fat || 1, tip = c.tip || 0.46, k = { ink: c.ink, w: c.w, sx: Math.cos(sh) * f, sy: Math.sin(sh) }, skin = palmOf(), front = p.front > 0.5, over = [], E = c.empty ? { x: Math.sin(w + (o.limp || 0)) * f, y: Math.cos(w + (o.limp || 0)) } : null;
    const D = [3, 2, 1, 0].map((i) => {
      const [kx, ky, w0] = KN[i], u = clamp(p.u[i], -0.12, 1.08), a = (p.lean || 0) + p.a[i], t1 = u * 1.3, t2 = t1 + u * 1.45, X = [kx], Y = [ky], A = [a, a + p.h[i] * 0.55, a + p.h[i] * 1.25], l = [LEN[i][0] * Math.cos(t1), LEN[i][1] * Math.cos(t2), LEN[i][2] * Math.cos(t2 + u * 0.75)];
      for (let j = 0; j < 3; j++) { X.push(X[j] + Math.sin(A[j]) * l[j] * L); Y.push(Y[j] - Math.cos(A[j]) * l[j] * L); } return { i, w: w0 * fat, u, X, Y, A, a };
    });
    const finger = ({ i, w: v, u, X, Y, A, a }) => {
      const q = [[X[0] - Math.sin(a) * 13, Y[0] + Math.cos(a) * 13, v], [X[0], Y[0], v], [X[1], Y[1], v * 0.94]];
      const s = p.stiff || 0; if (E && u < 0.5 && s < 0.98) {    // the cloth goes on where her finger stops, and wilts
        const dx = Math.sin(A[2]), dy = -Math.cos(A[2]), up = clamp(-(dx * E.x + dy * E.y) * 0.8 + 0.2), d = E.x * -dy + E.y * dx + (i - 1.5) * 0.08 > 0 ? 1 : -1, sx = -dy * d, sy = dx * d, m = 17 * L, e = (n, f1, r, h, X1, Y1) => [lerp(X[2] + dx * lerp(m * n, f1, up) + sx * up * r + E.x * m * h, X1, s), lerp(Y[2] + dy * lerp(m * n, f1, up) + sy * up * r + E.y * m * h, Y1, s)];
        q.push([X[2], Y[2], v * 0.86], [...e(0.6, 6, 8, 0, lerp(X[2], X[3], 0.5), lerp(Y[2], Y[3], 0.5)), v * lerp(0.8, 0.68, s)], [...e(1.3, 1, 15, 0.8, X[3], Y[3]), v * 0.5]);
      } else q.push([X[2], Y[2], v * 0.78], [X[3], Y[3], v * tip]);
      return hull(q, { step: 4 });
    };
    const [ta, tb] = p.th, J = [[-10, -9]]; for (const [l, q] of [[27, 0], [20 * L, 0.6], [14 * L, 1.3]]) { const e = J[J.length - 1]; J.push([e[0] + Math.sin(ta + tb * q) * l, e[1] - Math.cos(ta + tb * q) * l]); }
    const thumb = hull([[-3, 4, 18], [J[0][0] + Math.sin(ta) * 10, J[0][1] - Math.cos(ta) * 10, 21], [...J[1], 17 * fat], [...J[2], 14 * fat], [...J[3], 14 * fat * (tip + 0.1)]], { step: 4 }), across = ta > 0.12;
    rind(g, skin, k, o.bent ? -1 : 0, 0.7); if (!across) { rind(g, thumb, k, 0.05, 0.3); flesh(g, thumb, c.fill); }
    for (const q of D) if (q.u > 0.5 && front) over.push(q); else { const e = finger(q); rind(g, e, k); flesh(g, e, c.fill); }
    flesh(g, skin, c.fill); if (!across) flesh(g, thumb.filter((q) => q[4] < 0.42), c.fill);
    if (!front) for (const [x0, y0, x1, y1] of [[-11.5, -57, -6.5, -24], [1, -60, 0.6, -24], [12.6, -56, 7.4, -25]]) line(g, [[x0, y0, 0.5], [lerp(x0, x1, 0.45), lerp(y0, y1, 0.45), 2.6], [x1, y1, 0.4]], c.seam);        // the three darts on the back of a dress glove
    else for (const [x, y, d, i] of [[-11.4, -60, 1.6, 0], [0.8, -63, 0.4, 1], [12.4, -58.5, -1.6, 2]]) if (p.u[i] < 0.5 && p.u[i + 1] < 0.5) line(g, [[x, y, 3], [x + d, y + 8, 2.4], [x + d * 2.4, y + 18, 0.4]], c.seam);        // where two fingers meet the line runs out into the palm
    if (front && !over.length) { line(g, [[-21, -36, 0.4], [-9, -30, 2.4], [-2, -15, 2], [-4, 0, 0.4]], c.seam); line(g, [[-15, -46, 0.4], [4, -42, 2.2], [20, -47, 0.4]], c.seam); }
    if (o.prop) o.prop(g);
    for (const q of over) {                                    // folded over the palm: the near joint, then the far one coming back on top of it
      const { X, Y, w: v, a } = q, m = hull([[X[0] - Math.sin(a) * 4, Y[0] + Math.cos(a) * 4, v], [X[1], Y[1], v * 1.06]], { step: 4, start: 1 }), e = hull([[X[1], Y[1], v * 1.06], [X[2], Y[2], v], [X[3], Y[3], v * 0.8]], { step: 4, start: 1 });
      rind(g, m, k); flesh(g, m, c.fill); rind(g, e, k); flesh(g, e, c.fill); if (c.hi) line(g, [[X[1] - v * 0.26, Y[1] - 1, 0.4], [X[1] + 1, Y[1] - 4, 1.8], [X[1] + v * 0.3, Y[1] - 1, 0.4]], c.hi);
    }
    if (across) { rind(g, thumb, k, 0.3, 0.55); flesh(g, thumb, c.fill); }
    if (c.hi) for (const { u, X, Y, w: v, a } of D) if (u < 0.4) { const nx = -Math.cos(a) * v * 0.2, ny = -Math.sin(a) * v * 0.2; line(g, [[lerp(X[0], X[1], 0.35) + nx, lerp(Y[0], Y[1], 0.35) + ny, 0.4], [lerp(X[0], X[1], 0.72) + nx, lerp(Y[0], Y[1], 0.72) + ny, 2.2], [X[1] + nx, Y[1] + ny, 0.4]], c.hi); }        // it is satin
    g.restore();
  }
  const hand = (u, a, h, th, front = 0, lean = 0, stiff = 0) => ({ u, a, h, th, front, lean, stiff });
  const HAND = {
    open: hand([0, 0, 0.04, 0], [-0.3, -0.06, 0.17, 0.44], [-0.12, -0.02, 0.06, 0.12], [-0.95, 0.35]), palm: hand([0, 0, 0.04, 0], [-0.3, -0.06, 0.17, 0.44], [-0.12, -0.02, 0.06, 0.12], [-0.95, 0.35], 1),
    limp: hand([0.18, 0.3, 0.36, 0.3], [-0.06, 0.02, 0.1, 0.2], [0.3, 0.42, 0.5, 0.56], [-0.3, 0.3], 0, 0.1), swoon: hand([0.06, 0.12, 0.16, 0.1], [-0.16, -0.04, 0.08, 0.24], [-0.24, -0.3, -0.34, -0.3], [-0.55, 0.4], 1),
    claw: hand([0.24, 0.18, 0.22, 0.3], [-0.52, -0.16, 0.24, 0.62], [0.86, 0.4, -0.4, -0.9], [-1.1, 1.2], 0, 0, 1), string: hand([0.06, 0.34, 0.12, -0.04], [-0.24, -0.04, 0.12, 0.34], [0.3, 0.2, -0.1, -0.3], [-0.6, 0.6]),
    point: hand([0, 0.94, 1, 1], [-0.04, 0, 0.02, 0.04], [0, 0, 0, 0], [0.5, 0.5], 1), fist: hand([0.95, 1, 1, 0.95], [0, 0, 0.02, 0.04], [0, 0, 0, 0], [0.62, 0.6], 1),
    ok: hand([0.1, 0.06, -0.02, -0.06], [-0.34, 0.1, 0.3, 0.56], [-2, -0.24, -0.1, 0.1], [-0.8, 0.12], 1), cup: hand([0.24, 0.2, 0.2, 0.24], [-0.1, -0.03, 0.05, 0.14], [0.3, 0.2, 0.1, 0], [-0.24, 0.5], 1),
    page: hand([0.16, 0.08, 0.12, 0.2], [-0.26, -0.06, 0.12, 0.32], [0.3, 0.22, 0.16, 0.06], [-0.7, 0.5]), rest: hand([0.02, 0.2, 0.24, 0], [-0.34, -0.04, 0.12, 0.42], [-0.2, 0.44, 0.42, -0.1], [-0.72, 0.5]),
  };
  /* an arm in a sleeve: S shoulder, E elbow, H wrist, w how thick it is at each of them. It grows out of the shoulder without a line, and where it folds over itself there is one.
     c: {fill, ink, w, shade, fold: the color of the creases}. Gives back the two halves, for cuffs and hems */
  function sleeve(g, S, E, H, w, c) {
    const sh = c.shade === undefined ? 0.8 : c.shade, k = { ink: c.ink, w: c.w, sx: Math.cos(sh), sy: Math.sin(sh) };
    const up = hull([[...S, w[0]], [...to(S, E, 0.55), lerp(w[0], w[1], 0.45)], [...E, w[1]]], { step: 8, start: 1 }), low = hull([[...E, w[1]], [...to(E, H, 0.45), lerp(w[1], w[2], 0.35)], [...H, w[2]]], { step: 8, start: 1, end: 0.3 });
    rind(g, up, k, 0.02, 0.3); flesh(g, up, c.fill); rind(g, low, k, 0.02, 0.26, 0.97); flesh(g, low, c.fill);
    const ax = S[0] - E[0], ay = S[1] - E[1], bx = H[0] - E[0], by = H[1] - E[1], al = Math.hypot(ax, ay) || 1, bl = Math.hypot(bx, by) || 1, ux = ax / al + bx / bl, uy = ay / al + by / bl, ul = Math.hypot(ux, uy);
    if (c.fold && ul > 0.25) {                                 // cloth gathers inside the elbow: three creases side by side, one from each half of the arm and one from the corner
      const X = ux / ul, Y = uy / ul, r = w[1] * 0.5, n = clamp(ul * 1.3); for (const [vx, vy, d, l, q] of [[ax / al, ay / al, 15, 0.7, 0.35], [X, Y, 0, 1.2, 0], [bx / bl, by / bl, 15, 0.7, 0.35]]) { const x = E[0] + X * r + vx * d, y = E[1] + Y * r + vy * d; line(g, [[x, y, 0.8], [x - X * r * l * 0.4 - vx * q * 3, y - Y * r * l * 0.4 - vy * q * 3, 3 * n], [x - X * r * l * 1.2 + vx * q * 12, y - Y * r * l * 1.2 + vy * q * 12, 0.4]], c.fold); }
    }
    return { up, low };
  }
  /* the end of the arm: a wrist that bends. The hand goes on top */
  function wrist(g, E, H, w, z, c, bent) {
    const d = Math.hypot(H[0] - E[0], H[1] - E[1]) || 1, fx = (H[0] - E[0]) / d, fy = (H[1] - E[1]) / d, sh = c.shade === undefined ? 0.8 : c.shade, q = [[H[0] - fx * 24, H[1] - fy * 24, 29 * z], [H[0] + (bent ? fx * 5 : 0), H[1] + (bent ? fy * 5 : 0), 27 * z], [H[0] + Math.sin(w) * 13 * z, H[1] - Math.cos(w) * 13 * z, 29 * z]];
    rind(g, hull(q, { step: 4, end: 0 }), { ink: c.ink, w: c.w, sx: Math.cos(sh), sy: Math.sin(sh) }, 0.04, 0.3, bent ? 9 : 0.96); flesh(g, hull(q, { step: 4, start: 0.6, end: 0.6 }), c.fill);
  }

  /* the crack. she has it as a shadow, he has it as a crack */
  const ZIG = [[0, -112], [-8, -64], [8, -22], [-7, 16], [8, 52], [-8, 84], [5, 118], [0, 146]];
  function buildParts() {
    seed(130900); S0 = {};
    // her face. everybody's last mask
    S0.smudge = blot('-33,2 -29,-20 -12,-31 10,-31 28,-20 32,2 27,20 20,24! 14,32 8,27! -2,37 -8,29! -20,33 -24,24! -31,18');
    S0.face = form('-76,-74 -92,-22 -92,26 -74,68 -36,93 2,99 38,93 76,68 94,26 94,-22 78,-74 0,-112', { w: [1.4, 3.6], shade: 0.7 });
    S0.half = blot('0,-130! -5,-64! 9,-24! -5,14! 9,48! -5,80! 6,130! 130,130! 130,-130!', { rough: 0.7 });
    S0.shade = blot('112,-130! 60,-116! 72,-88 76,-60 66,-44! 82,-38 84,-14 72,4! 88,6 86,26 70,44! 82,46 74,64 52,76! 62,82 40,94 22,96! 26,130! 130,130! 130,-130!', { rough: 0.8 });       // what stays black of the dark half once it has a color
    S0.curl = brush('-86,52,1 -72,40,4 -58,48,5.4 -62,64,4.4 -76,62,3 -74,52,1.4', { rough: 0.3 });       // the swirl on the cheek: hers in the end, his from the start
    S0.nose = brush('-9,40,1 -4,46,3.6 5,47,3.8 12,41,3 9,33,1', { rough: 0.3 });
    S0.freckles = spatter(-56, 44, 0, 6, 15, 7, 1.4, 1304);
  }

  /* ================================================================ ACTING
     Nobody goes from pose to pose all at once. The eyes go first, then the head, then the arms, and what hangs from them comes when it likes. */
  /* one move the way somebody makes it who means it: a little back, across, a little too far, home */
  const stride = (x, back, past) => { if (x <= 0) return 0; if (x >= 1) return 1; const a = back > 0.001 ? 0.3 : 0, b = past > 0.001 ? 0.72 : 1; return x < a ? -back * soft(x / a) : x < b ? lerp(-back, 1 + past, Math.pow(soft((x - a) / (b - a)), 1.2)) : lerp(1 + past, 1, soft((x - b) / (1 - b))); };
  /* a hand that has to turn from hanging down to pointing up goes round the outside, not across the face. d 1 right hand, -1 left */
  const SPIN = { wrist: 1, wr: 1, lwrist: -1, wl: -1 }, outward = (a, b, d) => { a *= d; b *= d; if (b < -2 && a > -0.95) b += TAU; else if (a < -2 && b > -0.95) a += TAU; return [a * d, b * d]; };
  /* poses   {idle: complete pose, others: what differs from it, or (seconds, t, s) => what differs}
     cues    {part: [late, long, back, past, arc]}: when it sets off and how long it takes, in units of the tempo; how much of the mood's wind-up and overshoot it
             takes part in; and for a place: how far round it goes instead of straight across, away from the face
     tempo   {mood: [seconds, back, past]}
     act(s, t, scene, u) gives the pose. scene, u: idle is a play in several scenes, this is the one that is on, and since when. act.jump: the clock was put forward, nothing may swing
     act.turn: when they last changed their mind */
  function actor(poses, cues, tempo) {
    let now = null, from = null, id = null, was = 0, seen = -9; const plain = [0.12, 0.8, 1, 1];
    const act = (s, t, scene, v) => {
      const m = scene || (poses[s.mood] ? s.mood : 'idle'), u = scene ? Math.min(v, s.moodT) : s.moodT, gap = t - seen; if (now && gap === 0 && m === id && u === was) { act.jump = false; return now; }
      act.jump = !now || gap < 0 || gap > 0.4 || u - (m === id ? was : 0) > gap + 0.2;
      if (m !== id || u < was - 1e-4) { act.again = m === id; from = now; if (m !== id) act.turn = t; id = m; } if (act.jump) from = null; was = u; seen = t;
      const f = poses[m], goal = m === 'idle' ? poses.idle : mix(poses.idle, typeof f === 'function' ? f(u, t, s) : f, 1); if (!from) return (now = goal);
      const [len, back, past] = tempo[m] || tempo.idle, o = {}; let done = true;
      for (const k in goal) {
        const q = cues[k] || plain, x = (u - q[0] * len) / (q[1] * len); if (x >= 1) { o[k] = goal[k]; continue; } done = false; const e = stride(x, back * q[2], past * q[3]), z = SPIN[k]; if (z) { const [a, b] = outward(from[k], goal[k], z); o[k] = a + (b - a) * e; } else o[k] = mix(from[k], goal[k], e);
        if (q[4]) { const a = from[k], b = goal[k], dx = b[0] - a[0], dy = b[1] - a[1], mx = (a[0] + b[0]) / 2 - (o.x || 0), my = (a[1] + b[1]) / 2 + 190, side = -dy * mx + dx * my > 0 ? 1 : -1, h = Math.sin(Math.PI * clamp(e)) * q[4] * side; o[k][0] -= dy * h; o[k][1] += dx * h; }
      }
      if (done) from = null; return (now = o);
    };
    act.turn = -9; return act;
  }
  /* whatever hangs, wobbles or arrives late: a weight on a spring that follows what it hangs from. hz how fast it swings, z how soon it stops (1 at once) */
  function loose() {
    const m = {}; let dt = 0, snap = true;
    const f = (k, goal, hz = 2.6, z = 0.3) => { let q = m[k]; if (!q || snap) { m[k] = [goal, 0]; return goal; } const w = TAU * hz, n = Math.ceil(dt / 0.012), h = dt / (n || 1); for (let i = 0; i < n; i++) { q[1] += ((goal - q[0]) * w * w - 2 * z * w * q[1]) * h; q[0] += q[1] * h; } return q[0]; };
    f.tick = (d, jump) => { dt = d > 0 && !jump ? Math.min(d, 0.1) : 0; snap = jump; }; f.kick = (k, v) => { if (m[k]) m[k][1] += v; }; return f;
  }
  /* a blow, as a number: 1 at once, held for two frames, and then it rings out past zero and back. b.hit is the held part, for squashing. b.new: it landed just now */
  function blows() { let f = 0, t0 = -9, was = 0; const b = (s, t) => { b.new = s.hurt > was + 0.04 && s.hurt > 0.12; if (b.new) { f = s.hurt; t0 = t; } was = s.hurt; const u = t - t0; b.hit = u < 0 || u > 0.16 ? 0 : f * (u < 0.055 ? 1 : 1 - (u - 0.055) / 0.105); if (u < 0 || u > 1.3) return 0; const v = Math.max(0, u - 0.055); return s.calm ? f * 0.4 * Math.exp(-v * 7) : f * Math.exp(-v * 5.4) * Math.cos(v * 19); }; return b; }
  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));

  /* ================================================================ HALL
     Everything is black except where she has pointed the lamp. Until it starts to hurt: then the color of her subject gets in, one whole shape after the other,
     the loudest first. Her spotlight, the curtains, the props, what she wears, her gloves and her hair, and last of all herself. */
  const TIDE = [0.05, 0.22, 0.39, 0.56, 0.73, 0.9];                    // s.flood at which each of them goes
  const INKED = { fill: INK, ink: PAPER, seam: PAPER, hi: PAPER, w: [-0.2, 3], shade: -2.3, long: 0.92, fat: 1.08, empty: true }, PINK = { fill: C.hot, ink: INK, seam: INK, hi: C.pale, w: [1.4, 4.2], shade: 0.8, long: 0.92, fat: 1.08, empty: true };
  const TONE = [0, 1, 2, 3, 4, 5, 6].map((n) => ({
    n, spot: n > 0 ? C.accent : PAPER, room: n > 1 ? 1 : 0, prop: n > 2 ? 1 : 0, bow: n > 3 ? C.hot : PAPER, dots: n > 3 ? C.deep : INK, rope: n > 3 ? C.accent : PAPER, tag: n > 3 ? C.accent : PAPER, word: n > 3 ? C.deep : INK, rim: n > 3 ? C.hot : PAPER,
    glove: n > 4 ? PINK : INKED, arm: n > 4 ? { fill: C.hot, ink: INK, w: [1.4, 4.2], shade: 0.8, fold: INK } : { fill: INK, ink: PAPER, w: [-0.8, 3.4], shade: -2.3, fold: PAPER }, hair: n > 4 ? C.hot : PAPER, sheen: n > 4 ? C.deep : PAPER,
    lit: n > 5 ? C.pale : PAPER, dark: n > 5 ? C.hot : PAPER, on: INK, cheek: n > 5 ? C.hot : null, lips: n > 5 ? C.deep : PAPER, iris: n > 5 ? C.accent : null,
  }));
  /* how far it has got: n shapes are done and the next one is k through. One at a time, a fifth of a second each, however big the blow was */
  const wet = { n: 0, k: 0, t: -9, f: 0 };
  function tide(s, t) {
    const f = s.flood || 0, d = t - wet.t; let n = 0; while (n < 6 && f >= TIDE[n]) n++;
    if (d < 0 || d > 0.4 || (d === 0 && f !== wet.f) || n < wet.n) { wet.n = n; wet.k = 0; } else if (n > wet.n) { wet.k += d / 0.2; if (wet.k >= 1) { wet.n++; wet.k = 0; } }
    wet.t = t; wet.f = f; return wet;
  }
  /* the edge of the wet ink on its way across the picture: blunt fingers, some of them far ahead. it comes up off the page */
  function shore(g, w) {
    const r0 = lerp(30, 640, w.k), x0 = [-30, 120, -140, 60, -60, 20][w.n], N = 72; g.beginPath();
    for (let i = 0; i < N; i++) { const a = i / N * TAU, c = Math.cos(a), q = Math.sin(a), r = r0 * (1 + 0.13 * noise2(c * 2.4 + 9, q * 2.4 + 9, w.n) + 0.3 * Math.pow(Math.max(0, noise2(c * 7 + 3, q * 7 + 3, w.n + 40)), 2)); g.lineTo(x0 + c * r, 40 + q * r); } g.closePath();
  }
  /* draw(c) once in the colors that are there, and once more in the new ones as far as they have come */
  function flooded(g, w, from, till, draw) { draw(TONE[w.n]); if (w.k > 0 && w.n >= from && w.n < till) { g.save(); shore(g, w); g.clip(); draw(TONE[w.n + 1]); g.restore(); } }

  function paintHall(g, v, col) {
    seed(131000); const ink = col ? C.ink : INK, light = col ? C.hot : PAPER; g.fillStyle = ink; g.fillRect(-500, -520, 1000, 1500);
    // the set for a play nobody else is in
    for (const d of [-1, 1]) {
      const Q = rnd(d + 60); if (col) { g.fillStyle = C.deep; g.fillRect(d < 0 ? -500 : 176, -520, 324, 540); brush(`${d * 174},-500,14 ${d * 180},-320,30 ${d * 172},-160,16 ${d * 180},30,32`, { rough: 1.6 }).fill(g, C.ink); }
      for (let i = 0; i < 9; i++) { const x = d * (206 + i * 31), a = Q.range(4, 9), b = Q.range(9, 17); if (col) brush(`${x + d * 9},-500,${a} ${x + d * 12},-230,${(a + b) / 2} ${x + d * 7},24,${b}`, { rough: 1.6, step: 9 }).fill(g, C.ink); brush(`${x},-490,.6 ${x + d * 5},-240,${Q.range(2, 3.6)} ${x - d * 2},14,1`, { rough: 1.4, dry: 0.3 }).fill(g, i % 2 || !col ? light : C.deep); }
    }
    // a moon on a stick, and the ladder it needs
    at(g, 336, -232, 0.12, 1, () => { const m = col ? C.pale : PAPER; brush('0,20,9 4,250,9').fill(g, ink); brush('0,20,5.4 4,250,5.4').fill(g, light); form('14,-46 -22,-40 -44,-10 -36,28 -4,46 24,38! -2,26 -14,2 -6,-26', { w: [2, 5] }).draw(g, m, ink); if (col) dot(g, -30, 8, 6, 5, C.hot); dot(g, -26, -8, 3.4, 4, ink); line(g, [[-24, 14, 1], [-14, 20, 3], [-6, 18, 1]], ink); write(g, 'MOON', 36, 6, 17, m, 0.1, 'Display'); });
    const wood = col ? C.accent : PAPER; for (const s of ['-372,-170,5 -390,10,5', '-332,-170,5 -318,10,5']) brush(s).fill(g, wood); for (let i = 0; i < 6; i++) brush(`${-374 - i * 2.6},${-150 + i * 28},4 ${-330 + i * 2},${-150 + i * 28},4`).fill(g, wood);
    // the desk
    seed(131400); g.fillStyle = ink; g.fillRect(-500, 2, 1000, v.b + 20); brush('-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4', { rough: 1.2 }).fill(g, light);
    const Q = rnd(131); for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1, y = 14 + Q() * Math.max(60, v.b - 20), x = side * Q.range(230, 420), l = Q.range(60, 170); brush(`${x - l},${y},.2 ${x - l * 0.3},${y + 2},${Q.range(0.8, 1.8)} ${x + l},${y - 1},.2`, { rough: 0.6, step: 9 }).fill(g, col ? C.deep : PAPER); }
  }
  function buildHall() {
    seed(131500); R = { sprites: [], tinted: [], dust: 0 };
    const ring = []; for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, r = 200 * (1 + 0.018 * F.hash(i * 7 + 3) + (i % 3 === 0 ? 0.02 : 0)); ring.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`); }
    R.pool = blot(ring.join(' '), { rough: 2, step: 7 });
    const both = (box, draw, zoom = 1) => [0, 1].map((col) => { const s = F.sprite((g) => { seed(131600); draw(g, col); }, box, { still: true, zoom }); (col ? R.tinted : R.sprites).push(s); return s; });
    R.sign = [0, 1].map((on) => both([-76, -34, 76, 34], (g, col) => { const lit = col ? C.accent : PAPER, wood = col ? C.deep : INK; form('-68,-25! 68,-26! 69,24! -67,26!', { w: [2, 4], rough: 0.6 }).draw(g, wood, on ? lit : col ? C.hot : PAPER); if (on) form('-61,-19! 61,-20! 62,18! -60,20!', { w: [0, 0], rough: 0.5 }).draw(g, lit, lit); write(g, 'APPLAUSE', 0, 1, 23, on ? (col ? C.ink : INK) : col ? C.hot : PAPER, 0, 'Display'); }));
    // her understudy. it knows the part
    R.mop = both([-48, -72, 48, 172], (g, col) => {
      const ink = col ? C.ink : INK, face = col ? C.pale : PAPER, a = col ? C.hot : PAPER, b = col ? C.deep : INK; brush('0,20,12 3,260,12', { rough: 0.6 }).fill(g, ink); brush('0,20,7.6 3,260,7.6', { rough: 0.4 }).fill(g, col ? C.accent : INK); if (!col) brush('2,30,2 5,250,2', { rough: 0.4 }).fill(g, PAPER);
      for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const q = (w) => `${d * 2},-46,${4 + w} ${d * (16 + i * 4)},${-36 + i * 2},${7 + w} ${d * (28 + i * 2.6)},${-4 + i * 4},${7 + w} ${d * (20 + i * 3)},${20 + i},${5 + w} ${d * (28 + i * 3)},${44 + i * 3},${2.4 + w}`; if (col) brush(q(3), { rough: 0.8 }).fill(g, ink); brush(q(0), { rough: 0.8 }).fill(g, i % 2 ? a : b); }
      form('-24,0 -17,-19 0,-26 17,-19 24,0 17,19 0,26 -17,19', { w: [1.6, 3.6] }).draw(g, face, ink);
      form('-37,64! 37,60! 38,104! -36,108!', { w: [1.4, 3.6], rough: 0.5 }).draw(g, face, ink); write(g, 'under-', 0, 76, 17, col ? C.deep : INK, -0.05); write(g, 'study', 1, 93, 18, col ? C.deep : INK, -0.05);
    }, 1.72);
    R.lamp = both([-60, -60, 60, 60], (g, col) => { const a = col ? C.hot : INK, b = col ? INK : PAPER, d = col ? C.accent : PAPER; form('-34,-20 -30,-36 -6,-44 22,-38 34,-18! 40,22! -40,26!', { w: [2.4, 5] }).draw(g, a, b); form('-46,20! 46,16! 44,30 0,38 -44,34', { w: [2, 4] }).draw(g, d, col ? INK : INK); for (const s of ['-16,-36,2 -14,-22,2', '0,-40,2 0,-26,2', '16,-36,2 14,-22,2']) brush(s).fill(g, b); });
    L.hall = Stage.layer((g, v) => paintHall(g, v, 0)); L.color = Stage.layer((g, v) => paintHall(g, v, 1));
  }
  /* the mop has moods of its own: glad -1 .. 1, wide 0..1, look -1..1. it reacts. not while you are watching it */
  function mop(g, c, m) { R.mop[c.prop].draw(g); const ink = c.prop ? C.ink : INK; for (const d of [-8, 8]) { dot(g, d + m.look * 2.6, -5, 2.6 + m.wide * 1.8, 3.6 + m.wide * 1.6, ink); } line(g, [[-8, 12 - m.glad * 2.4, 0.8], [0, 12 + m.glad * 3, 2.8], [8, 12 - m.glad * 2.4, 0.8]], ink); if (m.glad < 0.2) line(g, [[9, 0, 0.6], [10, 7, 2.6], [9, 12, 1]], ink); }
  function classroom(g, t, s) {
    inWorld = false; const w = tide(s, t); if (L.color.dirty && (s.flood > 0 || (s.flood === 0 && R.dust++ > 40))) { L.color.paint(); R.tinted.forEach((q) => q.bake()); }      // asked for early, so that nobody has to wait for it
    const [x, y] = follow(R, t, T ? T.hx : -14, T ? T.hy : -196), k = T && T.k ? T.k : null, out = s.mood === 'hurt' && !s.calm && s.moodT > 0.1 && s.moodT < 0.26, busy = (s.mood === 'smug' || s.mood === 'dying' || s.mood === 'roar') && !s.morph;
    const clap = busy ? Math.floor(t * 2.9) % 2 : 0, m = !k ? { glad: -1, wide: 0, look: 0 } : k.mop;
    flooded(g, w, 0, 3, (c) => {
      lay(g, c.room ? L.color : L.hall); if (!out) at(g, x, y, 0, 1, () => R.pool.fill(g, c.spot));      // a fuse goes, once
      const rope = c.room ? C.hot : PAPER; at(g, 160, -331, 0.03, 1, () => { line(g, [[-50, -120, 2], [-48, -24, 2]], rope); line(g, [[50, -120, 2], [48, -24, 2]], rope); R.sign[clap][c.prop].draw(g); });
      if (!(k && k.p.mop > 0.5)) at(g, -209, -226, -0.06 + Math.sin(t * 1.1) * 0.02 + m.sway, 0.92, () => mop(g, c, m));
      const a = Math.atan2(y + 322, x + 188); at(g, -188, -322, a - Math.PI / 2 + 0.06, 0.84, () => { line(g, [[0, -30, 9], [-34, -160, 9]], c.prop ? C.ink : INK); line(g, [[-2, -30, 2.4], [-36, -160, 2.4]], c.prop ? C.hot : PAPER); R.lamp[c.prop].draw(g); });
    });
  }
  /* the spot follows its star, a quarter of a second behind, with somebody's little brother on the lamp */
  function follow(o, t, x, y) {
    const f = o.spot || (o.spot = { x, y, vx: 0, vy: 0, t }), d = t - f.t; f.t = t;
    if (!(d >= 0 && d < 0.3)) { f.x = x; f.y = y; f.vx = f.vy = 0; } else for (let i = 0, n = Math.ceil(d / 0.02) || 0; i < n; i++) { const h = d / n; f.vx += ((x - f.x) * 60 - f.vx * 7) * h; f.vy += ((y - f.y) * 60 - f.vy * 7) * h; f.x += f.vx * h; f.y += f.vy * h; }
    return [f.x + noise1(t * 1.3, 3) * 5, f.y + noise1(t * 1.1, 4) * 5];
  }

  /* ================================================================ THEA
     Head space: 0,0 is between her eyes; the head hangs at scene -12,-184. Her lit half is on the left.
       head   x y turn size flat (squashed)       open [l, r], sq lower lids, slant, iris, wince, cross (eyes on her own nose)      brow [up, slant] each      mouth see BT.Figure.mouth
       cry    0..1 how far the mascara has run (it can run back)      act 1 performing .. 0 she has stopped
       hand   wrist, wrist the way it points, fingers (HAND), elbow, on 1: it goes where her head goes
       grip   1 her other hand is on the page .. 0 it is in the air, and then: lhand lwrist lfingers lelbow.   faint 1 the one on the page has fainted, press it digs in, drum
       close  [l, r] 0..1 her hair comes loose and shuts like a curtain       gloom lit from below      bow -1 it hangs .. 1 it stands up
       props  card the prompt she keeps up her sleeve, torch, mop 1 she is behind it       mirth what the mop thinks of it, -1..1
       sweat, bead one drop on its way down, tear, spout, sink, over, lead, shoulders */
  const KID = {
    /* the swoon. the hand on the page has fainted along */
    idle: {
      x: 0, y: 0, turn: 0.2, size: 1, flat: 0, open: [0.5, 0.62], sq: [0.1, 0.34], slant: [-0.6, 0.5], iris: 0.9, wince: 0, cross: 0, brow: [[15, -0.75], [4, 0.45]],
      mouth: { w: 34, l: 13, r: -15, top: 1, open: 11, skew: 0, tooth: 8, low: 0, grit: 0, tongue: 0, lip: 6.5 }, cry: 1, act: 1,
      hand: [90, -294], wrist: -1.62, fingers: HAND.swoon, elbow: [218, -212], on: 1, grip: 1, lhand: [-190, -120], lwrist: 0, lfingers: HAND.palm, lelbow: [-214, -20], faint: 1, press: 0, drum: 0,
      card: 0, torch: 0, close: [0, 0], gloom: 0, bow: 0, sweat: 0, bead: 0, tear: 0, sink: 0, over: 0, lead: [-0.3, -0.7, 0.6], shoulders: 0, mop: 0, spout: 0, mirth: -0.7,
    },
    swoon: {},
    /* a word to the audience, about the mop */
    aside: (u, t) => ({
      x: 16, y: 5, turn: 0.1, open: [0.6, 0.7], sq: [0.3, 0.34], slant: [0.3, 0.3], brow: u < 1 ? [[-2, 0.6], [16, -0.15]] : [[14, -0.2], [-1, 0.5]], mouth: { w: 17, l: 1, r: -7, top: 3, open: u > 0.5 && u < 2.3 ? 5 + 6 * Math.abs(Math.sin(t * 9)) : 2, skew: 0.7, tooth: 4 }, cry: 0.35,
      hand: [122, -64], wrist: -0.3, fingers: HAND.cup, elbow: [206, 12], on: 0.7, lead: u < 0.8 || (u > 1.7 && u < 2.1) ? [-1, 0.1, 1] : [0, 0.12, 1], faint: 0.3, mirth: 0.1,
    }),
    /* she would like to thank absolutely nobody */
    muse: (u, t) => ({
      x: -4, y: 3, turn: -0.12, open: [0.9, 0.95], sq: [0.24, 0.24], slant: [-0.3, -0.3], iris: 1.05, brow: [[20, -0.5], [20, -0.5]], mouth: { w: 20, l: -5, r: -7, top: 2, open: 1, skew: 0, tooth: 0 }, cry: 0.5,
      hand: [100, -40], wrist: -0.86, fingers: HAND.muse, elbow: [196, 18], on: 0.8, lead: [0.5 + 0.2 * Math.sin(u * 1.3), -1, 1], faint: 0.6, bow: 0.3,
    }),
    /* now and then the performance stops. the face underneath is not doing anything at all */
    blank: { turn: 0, size: 1.1, open: [0.82, 0.82], sq: [0, 0], slant: [0, 0], iris: 0.62, brow: [[2, 0], [2, 0]], mouth: { w: 22, l: 0, r: 0, top: 0, open: 1, skew: 0, tooth: 0, lip: 7 }, cry: 0, act: 0, lead: [0, 0.1, 1], hand: [136, -18], wrist: -0.9, fingers: HAND.limp, elbow: [214, 34], on: 0, faint: 0, mirth: 0 },
    /* hold for applause. hold. hold */
    smug: (mt, t) => {
      const peep = mt > 0.9 && Math.sin(mt * 2.2) > 0.2;
      return {
        x: -12, y: -4, turn: -0.15, open: [0, 0.4 + (peep ? 0.3 : 0)], sq: [1, 0.5], slant: [0, 0.1], brow: [[14, -0.2], [peep ? 26 : 17, -0.3]], mouth: { w: 40, l: -16, r: -22, top: 2, open: 24, tooth: 10, tongue: 0.8 }, cry: 0, lead: [0.4, 0, peep ? 0 : 1],
        hand: [128, -140], wrist: -0.12 + Math.sin(t * 3) * 0.05, fingers: HAND.cup, elbow: [214, -44], on: 1, faint: 0, drum: smooth(0.6, 1.1, mt), bow: 0.8, mirth: 0,
      };
    },
    /* "Line?" */
    think: (mt, t) => ({
      x: -6, turn: -0.06, open: [0.72, 0.78], sq: [0, 0.1], slant: [0.1, 0.1], lead: [0.95, 0.1 + 0.3 * Math.sin(Math.floor(mt * 2.4) * 2.1), 1], brow: [[12, 0.2], [20, -0.3]], mouth: { w: 17, l: 3, r: 2, top: 1, open: 4, skew: 0.4, tooth: 0 }, cry: 0.3,
      hand: [190, -92 + Math.sin(t * 2) * 2], wrist: 0.02, fingers: HAND.ok, elbow: [226, 8], on: 0, card: 1, faint: 0.4, mirth: 0,
    }),
    /* "Curtain! CURTAIN!" and since there is none she uses her own */
    rattled: (mt, t) => {
      const j = Math.sin(t * 36) * (s0calm() ? 0 : 1);
      return {
        x: 0, y: -8, turn: -0.03 + j * 0.008, flat: track(mt, [[0, 0.5], [0.07, 1], [0.2, -0.7], [0.36, 0]]), open: [1.3, 1.34], sq: [0, 0], slant: [-0.5, -0.5], iris: 0.32, lead: [0, 0, 0], brow: [[24, -0.7], [24, -0.7]], mouth: { w: 24, l: 12, r: 10, top: -2, open: 34 + Math.sin(t * 27) * 3, tooth: 9, tongue: 0.4 },
        cry: 0.5, hand: [78 + j * 1.6, -64], wrist: -0.3, fingers: HAND.fist, elbow: [182, 12], grip: 0, lhand: [-102 - j * 1.6, -60], lwrist: 0.3, lfingers: HAND.fist, lelbow: [-190, 14], on: 1, close: [0.62 + Math.sin(t * 13) * 0.05, 0.7 + Math.sin(t * 12 + 1) * 0.05], faint: 0, sweat: 1, shoulders: -8, bow: 1, mirth: 0.5,
      };
    },
    /* waterproof, it said on the tube */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.7, 1.3, mt) * 0.6, w = mt > 0.3 && !Stage.calm ? Math.sin(t * 33) : 0;
      return {
        x: 4 + w * 2, y: -8 - 6 * b, turn: 0.07 + 0.08 * b + w * 0.012, size: 1.02 + 0.05 * b, open: [0, 0], sq: [0, 0], slant: [-0.6, -0.6], brow: [[24, -1], [24, -1]], mouth: { w: 34 + 10 * b, l: 17 + 5 * b, r: 17 + 5 * b, top: -8, open: 38 + 30 * b + w * 3, tooth: 8, tongue: 1.1, lip: 7 }, cry: 1, spout: (0.3 + 0.75 * b) * k,
        hand: [186, -188 - 34 * b], wrist: 0.3 + w * 0.04, fingers: HAND.palm, elbow: [216, -46], on: 0.3, faint: 0, press: 1, lead: [0, 0, 0], bow: -1, mirth: -1,
      };
    },
    /* this is what an understudy is for */
    dread: (mt, t) => {
      const j = s0calm() ? 0 : Math.sin(t * 36) * 1.4;
      return {
        x: -62 + j, y: 0, turn: -0.12, open: [1.3, 1.3], sq: [0, 0], slant: [-0.5, -0.5], iris: 0.36, brow: [[24, -0.8], [24, -0.8]], mouth: { w: 15, l: 6, r: 6, top: 0, open: 9, tooth: 0 }, cry: 0.4, lead: [0.2, 0.7, 0.4], mop: 1, hand: [96 + j, -22], wrist: -1.45, fingers: HAND.fist, elbow: [206, 14], on: 0,
        grip: 0, lhand: [8 + j, -62], lwrist: 1.45, lfingers: HAND.fist, lelbow: [-92, 4], faint: 0, sweat: 1, shoulders: -8, bow: -0.4, mirth: -1,
      };
    },
    /* a torch under the chin. she has practised this in the mirror */
    windup: (mt, t) => {
      const j = Stage.calm ? 0 : smooth(0, 0.8, mt);
      return { x: 2, y: -2, turn: 0.04, size: 1.06, open: [0.86, 0.9], sq: [0.4, 0.4], slant: [0.95, 0.95], iris: 0.4, brow: [[-6, 0.9], [-6, 0.9]], gloom: 1, lead: [0, 0, 0], mouth: { w: 46, l: -16, r: -18, top: 2, open: 22, grit: 1, tooth: 9 }, cry: 0, hand: [72 + Math.sin(t * 45) * 1.4 * j, -20 + Math.sin(t * 40) * 1.4 * j], wrist: -1.42, fingers: HAND.fist, elbow: [196, 12], on: 0, torch: 1, close: [0.24, 0.24], faint: 0, shoulders: -10, bow: 0.6, mirth: -0.6 };
    },
    attack: (mt) => ({
      x: track(mt, [[0, -4], [0.24, 16], [0.33, -20, 1], [1, 0]]), y: track(mt, [[0, 6], [0.24, -18], [0.33, 24, 1], [1, 0]]), size: track(mt, [[0, 1.06], [0.24, 1], [0.33, 1.2, 1], [1, 1.02]]), turn: track(mt, [[0, 0.05], [0.24, 0.26], [0.33, -0.12, 1], [1, 0.1]]), flat: track(mt, [[0.24, 0], [0.3, -0.8], [0.35, 1], [0.6, 0]]),
      open: [1.2, 1.24], sq: [0, 0], slant: [0.8, 0.8], iris: 0.5, lead: [0, 0, 0], brow: [[4, 0.8], [4, 0.8]], gloom: track(mt, [[0.1, 1], [0.3, 0]]), cry: 0, mouth: { w: 40, l: 0, r: -4, top: -6, open: track(mt, [[0, 22], [0.24, 36], [0.33, 56, 1], [1, 20]]), tooth: 11, low: 7, tongue: 1 },
      hand: track(mt, [[0, [150, -150]], [0.24, [196, -262]], [0.33, [108, -64], 1], [0.72, [108, -60]], [1.05, [150, -200]]]), wrist: track(mt, [[0, -0.4], [0.24, 0.5], [0.33, -2.75, 1], [0.72, -2.75], [1.05, -1.2]]), fingers: mt > 0.26 ? HAND.open : HAND.fist, elbow: track(mt, [[0, [214, -20]], [0.24, [220, -110]], [0.33, [214, -150], 1], [0.72, [214, -146]], [1.05, [220, -90]]]), on: 0, over: mt > 0.29 && mt < 0.84 ? 1 : 0, faint: 0, press: 1, bow: 1, mirth: 0,
    }),
    /* the laugh of somebody who has taken a class in it */
    roar: (mt, t) => {
      const h = Math.sin(t * 25);
      return { x: -4, y: -12 + h * 3, turn: -0.16 + Math.sin(t * 5) * 0.05, size: 1.04, open: [0, 0], sq: [1, 1], brow: [[12, -0.2], [12, -0.2]], mouth: { w: 42, l: -12, r: -16, top: 0, open: 52 + h * 6, tooth: 11, tongue: 1 }, cry: 0.4, hand: [186, -150 + h * 2], wrist: 0.16, fingers: HAND.claw, elbow: [216, -22], on: 0.3, grip: 0, lhand: [-196, -146 - h * 2], lwrist: -0.2, lfingers: HAND.claw, lelbow: [-214, -18], faint: 0, shoulders: -10 + h, bow: 1, mirth: 0.4 };
    },
    /* she dies, she is not finished, she dies, there is one more verse, she dies */
    dying: (mt, t) => {
      const back = track(mt, [[0.1, 0], [0.52, 0.72], [0.64, 0.72], [0.76, 0.02, 1], [1.22, 0.8], [1.34, 0.8], [1.46, 0.1, 1], [2.6, 1]]), wave = mt > 2.7, wilt = smooth(4.3, 4.7, mt);
      return {
        x: track(mt, [[0, 0], [0.52, -44], [0.76, 10, 1], [1.22, 44], [1.46, -8, 1], [2.6, -30]]), turn: track(mt, [[0, 0.1], [0.52, -0.56], [0.76, 0.1, 1], [1.22, 0.52], [1.46, -0.12, 1], [2.6, -0.5]]), flat: track(mt, [[0.6, 0], [0.68, 0.8], [0.8, -0.8], [0.95, 0], [1.32, 0], [1.4, 0.8], [1.5, -0.8], [1.66, 0]]), open: [back > 0.3 ? 0 : 1.15, back > 0.3 ? 0 : 1.15], iris: 0.8, sq: [0, 0], slant: [-0.6, -0.6], brow: [[22, -0.85], [22, -0.85]], lead: [0, 0.4, 0.8],
        mouth: { w: 23, l: 10, r: 9, top: 0, open: 26 + Math.sin(t * 8) * 8, tooth: 7, tongue: 0.7 }, cry: 1, tear: 1, hand: wave ? [150, -322 + 14 * Math.abs(Math.sin(mt * 7)) * (1 - wilt) + 150 * smooth(4.7, 5, mt)] : track(mt, [[0, [90, -294]], [0.52, [40, -270]], [0.76, [184, -236], 1], [1.22, [120, -270]], [1.46, [184, -230], 1], [2.6, [60, -250]]]), wrist: wave ? lerp(Math.sin(mt * 7) * 0.4, 1.9, wilt) : track(mt, [[0, -1.6], [0.52, -1.5], [0.76, 0.3, 1], [1.22, -1.5], [1.46, 0.3, 1], [2.6, -1.6]]), fingers: wave ? (wilt > 0.5 ? HAND.swoon : HAND.palm) : back > 0.3 ? HAND.swoon : HAND.palm,
        elbow: wave ? [178, -170] : track(mt, [[0, [218, -212]], [0.52, [206, -190]], [0.76, [214, -70], 1], [1.22, [216, -190]], [1.46, [214, -70], 1], [2.6, [206, -180]]]), on: wave ? 0 : 0.4, sink: 236 * back * (0.55 + 0.45 * smooth(1.46, 2.6, mt)), faint: 1, bow: -0.8, mirth: track(mt, [[0, -1], [2.4, -1], [2.8, 1]]),
      };
    },
    /* somebody has drawn on the artwork */
    crossed: (mt, t, s) => {
      const k = s.cross > 0 ? clamp(s.cross) : clamp(mt / 0.15), held = k >= 1 ? 1 : 0, u = Math.max(0, mt - 0.15), ring = held && !s.calm ? Math.exp(-u * 8) * Math.cos(u * 24) : 0, tick = u > 0.5 ? Math.max(0, Math.sin(t * 5.2)) * 1.6 : 0;
      return {
        x: lerp(-28, 12, k) + ring * 12, y: lerp(-18, 4, k) + ring * 8, turn: lerp(-0.22, 0.12, k) + ring * 0.09, size: 0.98, flat: held ? ring * 0.4 : 0.7, open: held ? [1.2, 0.86] : [0, 0], sq: held ? [0, 0.3] : [0, 0], slant: [0.1, 0.55], iris: 0.62, cross: held, wince: 0, lead: [0, 0, 0], brow: [[26, -0.35], [-3, 0.8]], cry: 0.5,
        mouth: held ? { w: 13, l: 5 + tick, r: 7 - tick, top: 2, open: 8 + tick, skew: -0.4, tooth: 0 } : { w: 30, l: 8, r: 4, top: 0, open: 26, skew: 0, tooth: 9, tongue: 0.4 }, hand: [78, -34], wrist: -1.42, fingers: HAND.open, elbow: [204, 4], on: 0, faint: 0, press: 1, shoulders: held ? -6 : 0, bow: held ? 1 : 0, mirth: held ? 1 : -1,
      };
    },
  };
  HAND.muse = hand([0.5, 0.42, 0.34, 0.1], [0, 0.06, 0.12, 0.3], [-0.5, -0.5, -0.4, -0.2], [-0.5, 0.3], 0);
  const s0calm = () => Stage.calm;
  /*              late  long  back past arc */
  const KID_CUE = {
    open: [0, 0.4, 0, 0], sq: [0, 0.4, 0, 0], slant: [0, 0.4, 0, 0], iris: [0, 0.3, 0, 1], lead: [0, 0.3, 0, 0], cross: [0, 0.3, 0, 0], wince: [0, 0.3, 0, 0], brow: [0.04, 0.5, 0.6, 1.2], mouth: [0.08, 0.6, 0.4, 0.9], cry: [0, 0.8, 0, 0], act: [0, 0.4, 0, 0],
    x: [0.08, 0.86, 1, 1], y: [0.06, 0.86, 1, 1], turn: [0.1, 0.9, 1.4, 1.3], size: [0.08, 0.86, 0.6, 1], flat: [0, 0.02, 0, 0], shoulders: [0.2, 0.8, 1, 1], bow: [0.3, 0.7, 1, 1.6],
    hand: [0.12, 0.8, 1, 0.8, 0.26], elbow: [0.06, 0.86, 1, 0.8, 0.1], wrist: [0.22, 0.78, 1, 1.6], fingers: [0.3, 0.7, 0, 0.7], lhand: [0.1, 0.82, 1, 0.8, 0.2], lelbow: [0.05, 0.86, 1, 0.8], lwrist: [0.2, 0.78, 1, 1.6], lfingers: [0.3, 0.7, 0, 0.7], grip: [0.05, 0.75, 1, 0.8], on: [0, 0.8, 0, 0],
    faint: [0.3, 0.7, 0, 0], card: [0.4, 0.5, 0, 0], torch: [0.2, 0.4, 0, 0], mop: [0.1, 0.3, 0, 0], over: [0, 0.02, 0, 0], sink: [0, 0.6, 0, 0], sweat: [0.2, 0.6, 0, 0], tear: [0.2, 0.6, 0, 0], spout: [0, 0.4, 0, 0], gloom: [0, 0.6, 0, 0], close: [0.1, 0.8, 0.6, 1],
  };
  const KID_TEMPO = { idle: [0.6, 0.1, 0.07], swoon: [0.7, 0.1, 0.07], aside: [0.5, 0.1, 0.1], muse: [0.66, 0.08, 0.06], blank: [0.3, 0, 0.05], smug: [0.5, 0.14, 0.12], think: [0.5, 0.12, 0.1], rattled: [0.26, 0, 0.16], hurt: [0.11, 0, 0.2], dread: [0.3, 0, 0.12], windup: [0.6, 0.12, 0.08], attack: [0.12, 0, 0], roar: [0.42, 0.16, 0.12], dying: [0.24, 0, 0], crossed: [0.05, 0, 0] };
  /* the play she is giving when nobody asked */
  const BILL = [['swoon', 4.6], ['aside', 2.9], ['muse', 3.3], ['blank', 2.5]], RUN = BILL.reduce((n, q) => n + q[1], 0);
  const playing = (list, long, t) => { let u = ((t % long) + long) % long; for (const [id, l] of list) { if (u < l) return [id, u]; u -= l; } return [list[0][0], u]; };
  const STARING = { windup: 1, attack: 1, roar: 1, rattled: 1, dread: 1, hurt: 1, dying: 1, crossed: 1 };       // nobody blinks in these
  const GRIN = { w: 40, l: -8, r: -9, top: 1, open: 13, skew: 0, tooth: 9, low: 0, grit: 1, tongue: 0, lip: 6.5 };
  /* there is something lying on the page that has not gone off yet. v 0..1: a glance at it, a smile that has gone stiff, and then she holds on to the curtain */
  function nervous(p, v, t) {
    const peek = smooth(0.1, 0.34, v) * (v > 0.5 ? (Math.sin(t * 2.6) > -0.5 ? 1 : 0) : Math.sin(t * 2.1) > 0.35 ? 1 : 0), stiff = smooth(0.42, 0.7, v), away = smooth(0.7, 0.98, v), j = Stage.calm ? 0 : Math.sin(t * 31) * away, q = mix(p, { mouth: GRIN, brow: [[22, -0.55], [22, -0.55]], sq: [0, 0], cry: p.cry * 0.6, bead: 1, mirth: -1 }, stiff);
    if (peek) { q.lead = [0.12, 1, 1]; q.open = [Math.max(q.open[0], 0.95), Math.max(q.open[1], 0.95)]; } if (stiff > 0) { q.open = mix(q.open, [1.1, 1.1], stiff); q.iris = lerp(q.iris, 0.6, stiff); }
    return away > 0 ? mix(q, { x: -26 + j, y: -4, turn: -0.17, size: 0.94, close: [0, 0.78], hand: [72 + j, -66], wrist: -0.3, fingers: HAND.fist, elbow: [184, 10], on: 1, faint: 0, press: 1, shoulders: -6, bow: -0.4 }, away) : q;
  }

  function buildThea() {
    seed(130100); T = { act: actor(KID, KID_CUE, KID_TEMPO), look: F.gaze(240), swing: loose(), blow: blows(), hx: -12, hy: -190, k: null, t: -9 };
    // two swags and a parting, held back with rope
    const left = '4,-130! -34,-146 -84,-132 -118,-92 -130,-36 -126,20 -110,52! -128,78 -146,108 -158,146! -138,134 -130,156! -114,140 -98,164! -84,140 -62,150! -50,110 -40,60 0,0!';
    T.panel = [left, mirror(left)].map((q) => blot(q, { rough: 0.9, step: 6 }));
    const locks = ['-108,60,.8 -122,98,4 -142,150,.8', '-102,62,.8 -108,106,3.4 -116,156,.7', '-95,60,.8 -90,104,3.6 -82,142,.8'];
    T.locks = [all(locks, brush, { rough: 0.4 }), all(locks.map(mirror), brush, { rough: 0.4 })];
    const swag = '3,-128! -6,-96 -26,-74 -46,-62! -52,-56 -48,-48! -66,-50 -88,-40! -96,-4 -100,40! -126,30 -134,-40 -104,-114 -40,-146';
    T.swag = [swag, mirror(swag)].map((q) => blot(q, { rough: 0.7, step: 6 }));
    // every hair of it runs from the parting to the rope, and none of them cross
    const hair = ['-9,-104,.4 -34,-76,3 -66,-58,3.4 -92,-38,2.2 -101,8,1.4 -104,42,.5', '-10,-120,.4 -46,-101,3 -84,-70,3.4 -106,-24,2.6 -107,40,.6'], sheen = ['-22,-131,.4 -66,-116,2.2 -100,-78,2.6 -118,-24,2 -112,38,.5'];
    T.hair = [0, 1].map((k) => all(hair.map((q) => (k ? mirror(q) : q)), brush, { rough: 0.3 })); T.sheen = [0, 1].map((k) => all(sheen.map((q) => (k ? mirror(q) : q)), brush, { rough: 0.3 }));
    T.rope = form('-17,-5 0,-10 17,-5 17,5 0,10 -17,5', { w: [1.4, 3], rough: 0.4 }); T.tassel = form('-5,0! 5,0! 6,8 11,34! -11,34! -6,8', { w: [1.4, 3], rough: 0.4 }); T.tasselLn = all(['-3,12,1 -6,32,1.8', '0,12,1 0,32,1.8', '3,12,1 6,32,1.8'], brush, { rough: 0.2 });
    T.neck = blot('-26,90! -24,130 -40,176! 40,176! 26,130 26,90!'); T.body = blot('-196,60! -176,16 -140,-16 -118,-32 -86,-44 -34,-54 30,-54 84,-46 122,-28 144,8 152,60!', { rough: 1 });
    // the bow. it is the best actor of the two
    T.loop = form('-5,-5 -20,-21 -44,-29 -68,-21 -77,2 -66,23 -42,23 -18,13 -5,6', { w: [1.6, 4.4], shade: 0.8, rough: 0.5 }); T.fold = all(['-9,-1,.6 -26,-9,4.4 -47,-8,.8', '-9,3,.5 -24,6,3 -38,13,.6'], brush, { rough: 0.3 });
    T.tail = form('-3,4! -15,28 -34,60! -20,55 -8,67! 4,36 6,8!', { w: [1.6, 4.4], shade: 0.8, rough: 0.5 }); T.knot = form('-12,-10 0,-14 12,-9 14,6 7,14 -8,13 -14,5', { w: [1.6, 4], shade: 0.8, rough: 0.5 });
    T.badge = form('-34,-19! 34,-21! 35,18! -33,20!', { w: [1.2, 3], rough: 0.5 });
    T.gloom = blot('-120,-150! 120,-150! 110,44! 84,60 66,42! 48,58 28,46! 10,62 -10,44! -30,58 -50,42! -70,58 -92,44! -112,50!', { rough: 1 });
    T.stray = all(['-20,-138,3 -44,-164,2.4 -70,-160,1.4 -66,-148,.5', '30,-140,3 50,-168,2.2 44,-184,.6', '-122,-60,3 -146,-70,2 -150,-90,.6', '124,-50,3 148,-52,2 158,-38,.6'], brush, { rough: 0.3 });
    T.torch = form('-13,-30! 13,-30! 9,22 6,30! -6,30! -9,22', { w: [1.6, 4], shade: 0.8 }); T.lens = form('-22,-56! 22,-56! 14,-30! -14,-30!', { w: [1.6, 4], shade: 0.8 });
    T.card = form('-30,-42! 30,-44! 31,22! -29,24!', { w: [1.2, 3.4], rough: 0.5 });
  }

  /* a round child's eye with her mother's mascara on it. line1: what the lids are drawn in */
  function peeper(g, e, line1, ink, pale, glow, smudge, iris) {
    const f = e.flip, s = e.s, open = clamp(e.open, 0, 1.35), sq = clamp(e.sq || 0), X = (v) => e.x + v * s * f, Y = (v) => e.y + v * s, a = e.ang || 0;
    if (e.wince > 0.5) { line(g, [[X(-26), Y(-13), 2], [X(20), Y(2), 9, 1], [X(-24), Y(15), 2]], line1); line(g, [[X(24), Y(-10), 0.6], [X(29), Y(2), 3], [X(24), Y(12), 0.6]], line1); return; }
    if (smudge > 0.05) S0.smudge.fill(g, ink, (x, y, o) => { o[0] = X(x * (0.6 + 0.4 * smudge)); o[1] = Y(y * (0.6 + 0.4 * smudge)); });
    const top = lerp(8, -24, open), bot = lerp(8, 22, clamp(open * 1.8)) - sq * 17 * clamp(open * 2), O = [-26, 4 - a * 3], I = [25, 6 + a * 4], tc = 2 * top - 5, bc = 2 * bot - 5;
    if (open < 0.06) { const u = sq > 0.5 ? -1 : 1; if (smudge > 0.05) line1 = pale; line(g, [[X(-25), Y(4 + u), 2], [X(0), Y(6 + u * 12), 8], [X(25), Y(4 + u), 2]], line1); for (const k of [-1, 0, 1]) line(g, [[X(k * 13), Y(5 + u * 11 - Math.abs(k) * 2), 3], [X(k * 18), Y(5 + u * 21 - Math.abs(k) * 3), 0.6]], line1); return; }
    const path = () => { g.beginPath(); g.moveTo(X(O[0]), Y(O[1])); g.quadraticCurveTo(X(-2 + a * 4), Y(tc), X(I[0]), Y(I[1])); g.quadraticCurveTo(X(0), Y(bc), X(O[0]), Y(O[1])); g.closePath(); };
    path(); g.fillStyle = glow || pale; g.fill(); g.save(); path(); g.clip();
    const r = 15 * e.iris * s, ix = X(0) + e.look.x * 12 * s, iy = Y(lerp(top, bot, 0.55)) + e.look.y * 8 * s; dot(g, ix, iy, r, r, ink); if (iris && r > 5 && !glow) { dot(g, ix, iy, r * 0.84, r * 0.84, iris); dot(g, ix, iy, r * 0.5, r * 0.5, ink); } if (r > 5) { dot(g, ix - r * 0.32, iy - r * 0.3, r * 0.3, r * 0.34, pale); dot(g, ix + r * 0.4, iy + r * 0.42, r * 0.14, r * 0.14, pale); }
    g.restore();
    const q = (k) => { const v = 1 - k; return [X(v * v * O[0] + 2 * v * k * (-2 + a * 4) + k * k * I[0]), Y(v * v * O[1] + 2 * v * k * tc + k * k * I[1])]; };
    line(g, [[...q(0), 4], [...q(0.25), 8], [...q(0.55), 8.5], [...q(0.85), 6.5], [...q(1), 2]], line1); line(g, [[X(-20), Y(top - 5), 0.5], [X(-2), Y(top - 9), 2.2], [X(18), Y(top - 5 + a * 4), 0.5]], line1);
    line(g, [[X(-19), Y(lerp(O[1], bot, 0.72)), 0.6], [X(0), Y(bot + 0.6), 2.4], [X(18), Y(bot - 3), 0.6]], line1); for (const k of [0.04, 0.2]) { const p = q(k); line(g, [[...p, 4], [p[0] - 8 * s * f, p[1] - (k > 0.1 ? 9 : 5) * s, 0.6]], line1); }
  }
  /* the face. q: a pose's face plus {look, lit 0..1, glow, tears}. ink, pale: the two colors of it. c: {dark, on, cheek, lips, iris} what the half that is not in the light is
     painted in, and what is drawn on it. half: false leaves the split out */
  function face(g, q, ink, pale, half = true, c = { dark: ink, on: pale }) {
    const m = { ...q.mouth }, drop = Math.max(0, m.open - 14) * 0.9, jaw = (x, y, o) => { const k = smooth(36, 104, y); o[0] = x * (1 - drop * 0.0016 * k); o[1] = y + drop * k; }, lit = q.lit || 0, dark = q.gloom > 0.5 || lit > 0.4, on = c.on;
    S0.face.draw(g, pale, ink, jaw);
    S0.face.within(g, () => { if (c.cheek) { dot(g, -62, 55 + drop * 0.1, 18, 16, c.cheek); at(g, 7, 3 + drop * 0.1, 0, 1, () => S0.curl.fill(g, c.lips)); } if (half) { S0.half.fill(g, c.dark, jaw); if (c.dark !== ink) S0.shade.fill(g, ink, jaw); } const k = Math.max(q.gloom || 0, lit); if (k > 0.02 && T.gloom) at(g, 0, (k - 1) * 110 - 72, 0, 1, () => T.gloom.fill(g, ink)); }, jaw);
    for (const [i, x, flip] of [[0, -42, 1], [1, 43, -1]]) {
      const inv = half && i === 1, look = q.cross ? { x: lerp(q.look.x, i ? -1.05 : 1.05, q.cross), y: lerp(q.look.y, 0.3, q.cross) } : q.look, e = { x, y: 12, flip, s: 1.12, open: lerp(q.open[i], 1.2, lit), sq: q.sq[i] * (1 - lit), ang: q.slant[i], iris: q.iris * (1 - lit * 0.7), look, wince: q.wince * (1 - lit) };
      peeper(g, e, inv ? on : ink, ink, pale, lit > 0.3 ? q.glow : null, inv ? 0 : q.smudge === undefined ? 1 : q.smudge, c.iris);
      F.brow(g, x + 2 * flip, 2, { up: q.brow[i][0], ang: q.brow[i][1], arch: 0.5, w: 1.05, s: 1, flip }, inv ? on : ink);
    }
    // it only runs on the side people can see
    if (q.cry > 0.03 && !dark) for (const [x, l, w] of [[-62, 34, 6], [-47, 56, 8.5], [-32, 40, 6]]) { const k = smooth(0, 1, q.cry * 1.25 - (x + 47) * 0.012), y1 = 38 + l * k; if (k > 0.03) { line(g, [[x, 34, w * 0.9], [x - 1.5 + noise1(x, 2) * 3, lerp(34, y1, 0.5), w * 0.6], [x + noise1(x, 5) * 5, y1, w]], ink); dot(g, x + noise1(x, 5) * 5, y1, w * 0.56, w * 0.7, ink); } }
    if (!dark) S0.freckles.fill(g, ink); if (half) { S0.nose.fill(g, ink); g.save(); S0.half.clip(g); S0.nose.fill(g, on); g.restore(); } else S0.nose.fill(g, ink);
    g.save(); g.translate(1, 70); F.mouth(g, m, { ink, teeth: pale, tongue: c.lips || pale }, { n: 6, gapAt: 2 });
    if (half && !dark && on !== ink) {                         // black lips on a black cheek: what the light finds of them, a line that begins at the crack and gives out at the corner
      const low = (m.top + Math.max(0, m.open) - (m.l + m.r) * 0.125) / 0.75, B = (k) => { const v = 1 - k, a = v * v * v, b = 3 * v * v * k, d = 3 * v * k * k, e = k * k * k, W = m.w; return [a * W + b * W * 0.95 - d * W * 0.95 - e * W, a * m.r + b * lerp(m.r, low, 0.98) + d * lerp(m.l, low, 0.98) + e * m.l]; }, Q = [];
      if (m.open < 4) Q.push([5, m.top + 1, 0.6], [m.w * 0.6, lerp(m.top, m.r, 0.4) + 1, 3], [m.w + 3, m.r, 0.8]); else for (const [k, w, e] of [[0.485, 0.5, 5], [0.38, 2.6, 5.4], [0.24, 3.8, 5.4], [0.1, 3, 5], [0, 1, 5]]) { const p = B(k), n = Math.atan2(p[1] - m.top - m.open * 0.3, p[0] * 0.8); Q.push([p[0] + Math.cos(n) * e, p[1] + Math.sin(n) * e, w]); }
      line(g, Q, on);
    }
    if (m.l < 0) line(g, [[-m.w - 4, m.l - 9, 0.5], [-m.w - 9, m.l, 3], [-m.w - 5, m.l + 9, 0.5]], ink); if (m.r < 0) line(g, [[m.w + 6, m.r - 11, 0.5], [m.w + 12, m.r, 3], [m.w + 8, m.r + 9, 0.5]], half ? on : ink);
    g.restore();
    starAt(g, 62, 50, 6.6, half ? on : ink);
  }

  /* where everything of her is right now. Asked by the room, by her and by her hand: whoever comes first in a frame moves the clock */
  function play(s, t) {
    const sc = s.mood === 'idle' || !KID[s.mood] ? playing(BILL, RUN, t) : null, act = T.act; let p = act(s, t, sc && sc[0], sc && sc[1]); const M = T.swing; if (t !== T.t || act.jump) M.tick(t - T.t, act.jump); T.t = t;
    const v = M('load', sc || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0, 1.7, 0.85); if (v > 0.02) p = nervous(p, v, t);
    const r = T.blow(s, t), hit = T.blow.hit, live = p.act, breath = Math.sin(t * 1.5), sway = (Math.sin(t * 0.7) * 0.6 + Math.sin(t * 0.43 + 1) * 0.4) * live, sob = p.cry * live * (sc && sc[0] === 'swoon' && v < 0.4 ? Math.max(0, Math.sin(t * 6.3)) * Math.max(0, Math.sin(t * 0.9)) : 0);
    const turn = p.turn + sway * 0.03 + r * 0.11, x = p.x + sway * 5 + r * 15, y = p.y - breath * 1.6 + sob * 4 - s.beat * 3 - r * 14, hx = -12 + x, hy = -184 + y, bx = M('bx', x * 0.34, 1.7, 0.5), by = M('by', p.shoulders - breath * 1.2 - sob * 3 - r * 5, 2.2, 0.4);
    const k = { p, t, r, hit, sway, breath, sob, hx, hy, turn, bx, by, sc, load: v, flat: p.flat * 0.09 + hit * 0.11, hdx: clamp(M('hx', hx, 2.1, 0.24) - hx, -60, 60), hdy: clamp(M('hy', hy + p.sink, 2.4, 0.26) - hy - p.sink, -44, 44), ht: M('ht', turn, 1.9, 0.22), tas: M('tas', turn - (M('hx', hx) - hx) * 0.018, 1.5, 0.13), flop: M('flop', p.bow + r * 0.8 - (M('by', by) - by) * 0.03, 2.6, 0.18), limp: clamp(M('limp', p.hand[0] * 0.01, 2.2, 0.2) - p.hand[0] * 0.01, -0.9, 0.9) };
    const dx = (hx + 12) * p.on, dy = (hy + 184) * p.on; k.H = [p.hand[0] + dx, p.hand[1] + dy]; k.E = [p.elbow[0] + dx * 0.4, p.elbow[1] + dy * 0.4]; k.LH = [p.lhand[0] + dx, p.lhand[1] + dy]; k.LE = [p.lelbow[0] + dx * 0.4, p.lelbow[1] + dy * 0.4]; k.S = [112 + bx, -30 + by]; k.LS = [-112 + bx, -30 + by];
    k.mop = { glad: M('mg', p.mirth, 2.4, 0.4), wide: M('mw', s.mood === 'hurt' || s.mood === 'dread' || v > 0.5 ? 1 : 0, 3, 0.5), look: M('ml', s.mood === 'crossed' || (sc && sc[0] === 'aside') ? 1 : 0, 3, 0.5), sway: M('ms', r * 0.09, 1.3, 0.12) };
    T.hx = hx * 0.9; T.hy = hy + p.sink * 0.6; return (T.k = k);
  }

  function student(g, t, s) { const w = tide(s, t), k = play(s, t); flooded(g, w, 3, 6, (c) => her(g, t, s, k, c)); }
  function her(g, t, s, k, c) {
    const { p, r, hx, hy, bx, by } = k, lit = clamp((s.morph || 0) * 6), jig = s.calm ? 0 : 1, z = 1.0 * p.size, sx = z * (1 + k.flat), sy = z * (1 - k.flat * 1.1);
    g.save(); g.translate(noise1(t * 40, 6) * 5 * k.hit * jig, p.sink);
    at(g, bx, by, 0, 1, () => { T.body.fill(g, INK); line(g, [[-124, -22, 0.4], [-98, -39, 3], [-58, -49, 0.6]], c.rim); });
    // ---- the head, and everything that hangs off it a little later
    const head = (fn) => { g.save(); g.translate(hx, hy); g.rotate(k.turn * (1 - lit)); g.translate(0, 100); g.scale(sx, sy); g.translate(0, -100); fn(); g.restore(); };
    const hang = (x, y, o) => { const d = clamp((y + 70) / 235), e = clamp((y - 36) / 124); o[0] = x + k.hdx * d * 1.15 - k.ht * 118 * e + (Math.sin(t * 1.25 - 0.7 + y * 0.01) * 4 * p.act + Math.sin(t * 2.1 + y * 0.03) * 1.6) * d; o[1] = y + k.hdy * d * 0.9 + Math.sin(t * 1.7 + x * 0.04) * 1.6 * d; };
    head(() => { T.stray.fill(g, INK, hang); T.neck.fill(g, INK); for (const i of [0, 1]) { T.panel[i].fill(g, INK, hang); T.locks[i].fill(g, c.hair, hang); } });
    ribbon(g, k, c, bx * 0.7 + hx * 0.18 - 2, -62 + by * 0.8 + Math.max(0, p.mouth.open - 30) * 0.12);
    head(() => {
      const see = T.look(s, t, hx, hy), still = lit > 0 || !p.act || k.load > 0.75, u = t - T.act.turn, turning = !STARING[s.mood] && u > 0.05 && u < 0.24 ? Math.sin((u - 0.05) / 0.19 * Math.PI) : 0, shut = still ? 0 : Math.max(STARING[s.mood] ? 0 : F.blink(t, 4.3) > 0.45 ? 1 : 0, turning > 0.35 ? 1 : 0, k.hit > 0.3 && s.mood !== 'dying' ? 1 : 0, s.mood === 'crossed' && s.moodT % 1.5 > 1.36 ? 1 : 0);
      const look = { x: lerp(see.x, p.lead[0], p.lead[2]) * (1 - lit), y: lerp(see.y, p.lead[1], p.lead[2]) * (1 - lit) };
      const q = { ...p, open: [p.open[0] * (1 - shut), p.open[1] * (1 - shut)], look, lit, glow: s.glow, mouth: { ...p.mouth, open: Math.max(0, p.mouth.open + s.talk * 17 * Math.abs(Math.sin(t * 12)) + k.sob * 5 + lit * 8 + k.hit * 16) }, cry: k.sc && k.sc[0] === 'swoon' ? p.cry * run(k.sc[1]) : p.cry };
      if (k.sc && k.sc[0] === 'swoon' && k.load < 0.2) q.look = { x: lerp(look.x, see.x, 0.5), y: lerp(look.y, see.y, 0.5) };       // the eye in the dark never plays along. it is checking whether you are buying this
      face(g, q, INK, c.lit, true, c);
      // ---- the curtain: open, tied; or not
      const o = [0, 0]; for (const i of [0, 1]) {
        const d = i ? 1 : -1, v = p.close[i], drawn = (x, y, e) => { hang(x, y, e); const f = clamp((y + 120) / 60); e[0] -= d * v * (60 + (s.calm ? 6 : 12) * Math.sin(y * 0.05 + t * 9)) * f; }; T.swag[i].fill(g, INK, drawn); T.hair[i].fill(g, c.hair, drawn); T.sheen[i].fill(g, c.sheen, drawn);
        hang(d * 108, 52, o); const free = clamp(v * 2 - 0.4); at(g, o[0] + d * free * 12, o[1] + free * 26, d * -0.12 - k.ht * 0.5 + free * d * 0.7, 1, () => { T.rope.draw(g, c.rope, INK); at(g, d * 8, 6, Math.sin(t * 1.9 + d) * 0.08 - k.tas * 1.1, 1, () => { T.tassel.draw(g, c.rope, INK); T.tasselLn.fill(g, INK); }); });
      }
      if (p.sweat > 0.15) for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, u1 = (t * 1.5 + i * 0.37) % 1; F.drop(g, d * (96 + u1 * 70), -60 - i * 10 - u1 * 30 + u1 * u1 * 96, (8 - i * 0.6) * p.sweat * (1 - u1 * 0.5), d > 0 ? 0.7 + u1 * 0.9 : Math.PI - 0.7 - u1 * 0.9, c.lit, INK); }
      if (p.bead > 0.1) { const u1 = (t * 0.42) % 1, y = lerp(-46, 78, u1 * u1); F.drop(g, -84 + 9 * Math.sin(u1 * 3), y, 8.5 * p.bead * Math.min(1, u1 * 5), Math.PI / 2 + 0.1, c.lit, INK); }
      if (p.tear > 0.1) for (const q1 of [0, 0.5]) { const u1 = (t * 0.9 + q1) % 1; F.drop(g, -44 - u1 * 26, 26 + u1 * 70 - Math.sin(u1 * 3) * 20, 7 * p.tear * Math.min(1, u1 * 4), 1.9, c.lit, INK); }
      if (p.spout > 0.05) spout(g, t, p.spout, c.lit);
      if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-42, 12, 28], [43, 12, 28]], mouth: [1, 68 + q.mouth.top, Math.max(26, q.mouth.w * 0.9)], chin: [0, 108 + Math.max(0, q.mouth.open - 14) * 0.9], brow: [0, -44, 52], top: [0, -92, 82, 62] });
    });
    if (p.mop > 0.5) at(g, 50 + (s.calm ? 0 : Math.sin(t * 36) * 1.4), -132, 0.05 + Math.sin(t * 31) * 0.012 * jig, 1.72, () => mop(g, c, { glad: -1, wide: 1, look: 0 }));
    if (p.torch > 0.5) at(g, 28, -24, 0.02, 1.16, () => torch(g, c));
    if (p.grip < 0.5) arm(g, t, s, k, c, -1);
    if (p.over < 0.5) arm(g, t, s, k, c, 1);
    g.restore();
  }
  /* the bow round her neck. up it is pleased, down it is not, and it is always the last to hear */
  function ribbon(g, k, c, x, y) {
    const f = clamp(k.flop, -1.6, 1.6), dotted = (list) => { for (const [a, b, q] of list) dot(g, a, b, q, q, c.dots); };
    at(g, x, y, k.turn * 0.25, 1, () => {
      for (const d of [-1, 1]) { const sw = -k.tas * 0.5 + d * 0.06 - k.r * 0.2 * d, wag = (px, py, o) => { const e = clamp((py - 4) / 60), a = sw * e * 1.4 + 0.05 * Math.sin(k.t * 1.7 + py * 0.05) * e; o[0] = d * px * -1 * (d < 0 ? 1 : 0.94) + a * 40; o[1] = py * (d < 0 ? 1 : 0.9); }; T.tail.draw(g, c.bow, INK, wag); T.tail.within(g, () => { const o = [0, 0]; for (const [a, b] of [[-8, 20], [-4, 38], [-20, 44], [-14, 58], [-27, 58]]) { wag(a, b, o); dot(g, o[0], o[1], 3.6, 3.6, c.dots); } }, wag); }
      for (const d of [-1, 1]) at(g, 0, 0, d * -0.34 * f + d * 0.04 * Math.sin(k.t * 2.3), 1, () => { g.scale(-d, 1); T.loop.draw(g, c.bow, INK); T.loop.within(g, () => { dotted([[-28, -15, 4.6], [-50, -17, 4.8], [-66, -4, 4.6], [-54, 9, 4.8], [-34, 13, 4]]); }); T.fold.fill(g, INK); });
      T.knot.draw(g, c.bow, INK); dotted([[-4, -4, 3.6], [6, 4, 3.4]]);
    });
  }
  /* municipal, almost. two of them */
  function spout(g, t, k, pale) {
    for (const d of [-1, 1]) {
      const w = Math.sin(t * 23 + d) * 3, X = (v) => d * (44 + v * k), b = Math.sin(t * 31 + d * 2) * 2.5, q = [[X(-4), 20, 8], [X(22), -14 * k, 19 + b], [X(70), -40 * k + w, 25 - b], [X(118), -12 * k + w, 29 + b], [X(142), 60 + w, 27 - b], [X(148), 150, 22 + b]];
      const f = 0.6 + 0.5 * k; line(g, q.map((v) => [v[0], v[1], v[2] * f + 8]), INK); line(g, q.map((v) => [v[0], v[1], v[2] * f]), pale);      // water is white. black it was two thin arms with claws
      line(g, [[X(50), -28 * k, 0.6], [X(86), -28 * k + w, 4], [X(116), 6 * k + w, 3.4], [X(130), 56 + w, 0.6]], INK); line(g, [[X(134), 34 + w, 0.6], [X(145), 78 - w, 3.6], [X(146), 118, 0.6]], INK);
      for (let i = 0; i < 4; i++) { const u = (t * 1.7 + i * 0.27) % 1, r = (21 - (i % 2) * 6) * k * (u < 0.15 ? u / 0.15 : 1 - u * 0.35); if (r > 1.5) F.drop(g, X(86 + i * 9) + d * u * (40 + i * 12), -46 * k - (46 + (i % 3) * 16) * Math.sin(u * 2.7) * k + u * u * 60, r, d > 0 ? 0.2 + u * 1.3 : Math.PI - 0.2 - u * 1.3, pale, INK); }
    }
  }
  /* on, and off. and on */
  const run = (u) => (u < 0.6 ? 0.1 : u < 3 ? smooth(0.6, 3, u) * 0.9 + 0.1 : 1);
  /* what you put under your chin when you want to be somebody else */
  function torch(g, c) { const [a, b] = c.prop ? [C.accent, INK] : [INK, PAPER]; T.torch.draw(g, a, b); T.lens.draw(g, a, b); g.fillStyle = c.lit; g.beginPath(); g.ellipse(0, -56, 21, 6, 0, 0, TAU); g.fill(); }

  /* her arm: a sleeve, a bit of skin, and a glove that was made for somebody else. d 1 the one she acts with, -1 the other */
  function arm(g, t, s, k, c, d, S = d > 0 ? k.S : k.LS, E = d > 0 ? k.E : k.LE, H = d > 0 ? k.H : k.LH, w = d > 0 ? k.p.wrist : k.p.lwrist, f = d > 0 ? k.p.fingers : k.p.lfingers, z = 1.04) {
    const p = k.p, a = sleeve(g, S, E, H, [54, 46, 31 * z], c.arm); dot(g, S[0], S[1], 31, 31, INK);
    band(g, a.up, 0, 0.3, INK, 4.6, 0); band(g, a.up, 0.3, 0.42, INK, 2.4, 7); band(g, a.up, 0.31, 0.41, c.lit, 0.4, 7);
    if (d > 0 && p.mop < 0.5) at(g, 72 + k.bx, -20 + k.by, 0.07, 0.94, () => { T.badge.draw(g, c.tag, INK); write(g, 'TREE', 0, -8, 17, c.word, 0, 'Display'); write(g, 'no. 2', 0, 8, 16, c.word); });
    if (d > 0 && p.card > 0.4) at(g, H[0] - 53, H[1] - 84, -0.12 + Math.sin(t * 2) * 0.03, outBack(clamp((p.card - 0.4) / 0.6)), () => { T.card.draw(g, c.lit, INK); write(g, '(cry', 0, -24, 20, INK, -0.04); write(g, 'here)', 1, -3, 20, INK, -0.04); });
    wrist(g, E, H, w, z, c.glove); glove(g, H[0], H[1], w, z, d * (2 * f.front - 1), f, c.glove, { limp: d > 0 ? k.limp : 0 });
  }
  /* the hand on the page has fainted. it is checking, with one finger, whether anybody noticed */
  function studentHand(g, t, s) { const w = tide(s, t), k = play(s, t); flooded(g, w, 4, 5, (c) => { if (k.p.grip >= 0.5) onPage(g, t, s, k, c); if (k.p.over >= 0.5) { g.save(); g.translate(0, k.p.sink); arm(g, t, s, k, c, 1); g.restore(); } }); }
  /* where the edge of the page is, and everything below it cut away */
  function edgeOf() { const v = Stage.view, h = -v.pageH / 2, a = Stage.pageToScene(-200, h), b = Stage.pageToScene(200, h), m = (b.y - a.y) / (b.x - a.x); return (x) => a.y + (x - a.x) * m; }
  const above = (g, y) => { g.beginPath(); g.moveTo(-600, -700); g.lineTo(600, -700); g.lineTo(600, y(600) + 1); g.lineTo(-600, y(-600) + 1); g.closePath(); g.clip(); };
  function onPage(g, t, s, k, c) {
    const p = k.p, up = smooth(0, 1, s.lift), q = corner(0, -4); if (up > 0.985) return; const away = clamp((1 - p.grip) * 2), faint = clamp(p.faint - s.hurt * 2) * (1 - up), u = s.mood === 'dying' ? s.moodT - 1.6 : t % 6.2, look = (k.sc || s.mood === 'dying') && u > 4 && u < 5.4 ? Math.sin((u - 4) / 1.4 * Math.PI) : 0, off = clamp(up / 0.42), low = smooth(0.4, 1, up), dig = p.press * (1 - up);
    let H = [q.x + 48 - off * 20, q.y - lerp(38, 58, faint) - off * 46 + low * 190 + dig * 5 + p.sink * 0.06], w = lerp(1.94, 2.14, faint) - off * 0.5, f = mix(mix(HAND.page, HAND.claw, dig * 0.8), HAND.limp, faint); if (faint > 0.6) f = { ...f, a: f.a.map((v, i) => (i === 0 ? v - look * 0.9 : v)), u: f.u.map((v, i) => (i === 0 ? v * (1 - look) : v)) };
    if (p.drum > 0.05) f = { ...f, u: f.u.map((v, i) => v + 0.3 * p.drum * Math.max(0, Math.sin(t * 9 - (3 - i) * 0.9))) };
    if (away > 0) { H = to(H, k.LH, away); H[1] -= Math.sin(away * Math.PI) * 20; w = lerp(w, k.p.lwrist, away); f = mix(f, k.p.lfingers, away); }
    const S = k.LS, fold = clamp(1 - (S[0] - H[0] - 74) / 46), E = away > 0 ? to(elbow(S, H, fold), k.LE, away) : elbow(S, H, fold); E[1] += low * 150;
    g.save(); if (up > 0.4) above(g, edgeOf()); 
    arm(g, t, s, k, c, -1, S, E, H, w, f, 1.02); g.restore();
  }
  const elbow = (S, H, fold) => [lerp((S[0] + H[0]) / 2, H[0] - 30, fold), lerp(-84, -112, fold)];      // on a narrow phone it has to stick out, or there would be a hand without a shoulder

  /* ================================================================ STAGE
     Ink, two walls of crimson, and one lime spot. In phase two the curtain is gone and you can see what he keeps behind it. */
  function drape(g, d, n) {                                    // the curtain at one side: a few big folds, more shadow the further from the light, one thin lit edge each
    const Q = rnd(d + 43); g.fillStyle = C.deep; g.fillRect(d < 0 ? -500 : 168, -440, 332, 470); let x = 176;
    for (let i = 0; i < n; i++) { const w = Q.range(38, 54), a = w * Q.range(0.34, 0.44), b = w * Q.range(0.56, 0.74); brush(`${d * (x + w * 0.62)},-460,${a} ${d * (x + w * 0.56) + Q.range(-5, 5)},-200,${(a + b) / 2} ${d * (x + w * 0.62)},50,${b}`, { rough: 1.8, step: 9 }).fill(g, C.ink); if (i % 2 === 0) brush(`${d * (x + w * 0.16)},-440,.6 ${d * (x + w * 0.1)},-150,2.8 ${d * (x + w * 0.18)},30,.8`, { rough: 1 }).fill(g, C.hot); x += w; }
  }
  function paintStage(g, late) {
    seed(132000 + late * 60); g.fillStyle = C.ink; g.fillRect(-500, -520, 1000, 1500);
    if (!late) {
      for (const d of [-1, 1]) { drape(g, d, 7); brush(`${d * 166},-460,14 ${d * 172},-300,30 ${d * 164},-160,16 ${d * 172},40,34`, { rough: 1.6 }).fill(g, C.ink); }
      box(g, 326, -196);
      // the valance, with gold he could not afford
      for (let i = 0; i < 7; i++) { const x = -420 + i * 140; const q = `${x - 74},-470! ${x + 74},-470! ${x + 72},-352! ${x + 46},-326 ${x},-314 ${x - 46},-326 ${x - 72},-352!`; form(q, { w: [2, 6], shade: 1.4, rough: 1 }).draw(g, C.deep, C.ink); for (const d of [-44, 0, 44]) brush(`${x + d * 0.4},-440,1 ${x + d * 0.8},-370,${8 + Math.abs(d) * 0.12} ${x + d * 0.92},-330,2`, { rough: 1 }).fill(g, C.ink); }
      for (let i = 0; i < 7; i++) { const x = -420 + i * 140; for (let k = 0; k < 13; k++) { const u = k / 12 * 2 - 1, y = -318 - Math.pow(Math.abs(u), 2.4) * 34, xx = x + u * 70; brush(`${xx},${y},4 ${xx + 1},${y + 12},4.6 ${xx},${y + 17},1`, { rough: 0.6 }).fill(g, C.accent); } }
    } else {
      // backstage. ropes, sandbags, and everybody he has ever been
      for (const [x, w] of [[-440, 4], [-392, 3], [-300, 5], [-236, 3], [-150, 4], [96, 3], [160, 5], [226, 3], [300, 4], [366, 5], [430, 3]]) brush(`${x},-480,${w} ${x + 5},-250,${w} ${x - 2},20,${w}`, { rough: 1 }).fill(g, C.deep);
      for (const [x, y] of [[-300, -120], [366, -260], [160, -330]]) { form(`${x - 14},${y - 24}! ${x + 14},${y - 24}! ${x + 24},${y + 18} ${x + 12},${y + 34} ${x - 12},${y + 34} ${x - 24},${y + 18}`, { w: [2, 5] }).draw(g, C.deep, C.ink); brush(`${x - 14},${y - 18},3 ${x + 14},${y - 18},3`).fill(g, C.accent); }
      for (const [x0, x1] of [[-330, -470], [330, 470]]) poly(g, [[x0, -480], [x0 * 1.1, -480], [x1, 40], [x1 * 0.74, 40]], C.deep);
    }
    // the edge of the stage
    g.fillStyle = C.ink; g.fillRect(-500, -10, 1000, 900); brush('-500,-12,3 -200,-9,6 0,-12,5 240,-9,6 500,-13,3', { rough: 1.4 }).fill(g, late ? C.deep : C.hot);
  }
  /* Box Five is reserved. it is always the same patron */
  function box(g, x, y) {
    form(`${x - 62},${y - 74}! ${x + 62},${y - 74}! ${x + 62},${y + 66}! ${x - 62},${y + 66}!`, { w: [3, 7] }).draw(g, C.ink, C.ink);
    for (let i = 0; i < 6; i++) for (const d of [-1, 1]) brush(`${x + d},${y - 40},3 ${x + d * (12 + i * 2.6)},${y - 34 + i * 2},5 ${x + d * (20 + i * 2)},${y - 6 + i * 3},5 ${x + d * (15 + i * 3)},${y + 14 + i * 2},2`).fill(g, i % 2 ? C.pale : C.deep);
    form(`${x - 19},${y - 8} ${x - 13},${y - 23} ${x},${y - 28} ${x + 13},${y - 23} ${x + 19},${y - 8} ${x + 13},${y + 7} ${x},${y + 12} ${x - 13},${y + 7}`, { w: [1.6, 4] }).draw(g, C.pale, C.ink); dot(g, x - 7, y - 11, 6.4, 6.4, C.ink); dot(g, x + 8, y - 11, 6.4, 6.4, C.ink); dot(g, x - 7, y - 11, 3.4, 3.4, C.accent); dot(g, x + 8, y - 11, 3.4, 3.4, C.accent); line(g, [[x + 14, y - 8, 3], [x + 30, y + 24, 3]], C.accent);
    form(`${x - 74},${y + 26}! ${x + 74},${y + 26}! ${x + 62},${y + 62} ${x},${y + 74} ${x - 62},${y + 62}`, { w: [3, 7] }).draw(g, C.deep, C.ink); for (let i = -2; i < 3; i++) brush(`${x + i * 24},${y + 30},6 ${x + i * 21},${y + 64},3`).fill(g, C.ink); brush(`${x - 74},${y + 26},8 ${x + 74},${y + 26},8`).fill(g, C.accent); write(g, '5', x, y + 50, 26, C.accent, 0, 'Display');
    brush(`${x - 66},${y - 80},14 ${x - 52},${y - 20},17 ${x - 62},${y + 24},8`).fill(g, C.deep); brush(`${x + 66},${y - 80},14 ${x + 52},${y - 20},17 ${x + 62},${y + 24},8`).fill(g, C.deep);
  }
  function buildStage() {
    seed(132500); W = { sprites: [], swing: loose(), t: -9 };
    const ring = []; for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, r = 150 * (1 + 0.02 * F.hash(i * 7 + 3) + (i % 3 === 0 ? 0.025 : 0)); ring.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`); }
    W.pool = blot(ring.join(' '), { rough: 2, step: 7 });
    const sp = (b, draw, o = { still: true }) => { const s = F.sprite(draw, b, o); W.sprites.push(s); return s; };
    W.lamp = sp([-26, -26, 26, 14], (g) => { form('-20,8! -18,-8 -8,-18 8,-18 18,-8 20,8!', { w: [2, 4.4], shade: 0.8 }).draw(g, C.accent, C.ink); for (const x of [-9, 0, 9]) brush(`${x},-15,1.4 ${x * 1.3},6,2.4`).fill(g, C.ink); });
    // the old parts, on hooks
    const mug = (fill, eyes, mouths, extra) => sp([-44, -56, 44, 56], (g) => {
      form('-34,-30 -20,-46 0,-50 20,-46 34,-30 36,0 24,32 0,48 -24,32 -36,0', { w: [2, 6], shade: -0.8 }).draw(g, fill, C.ink); blot('-36,-44! 36,-44! 34,-18! 16,-26 0,-20 -16,-26 -34,-18!', { rough: 0.8 }).fill(g, C.ink);
      for (const s of eyes) blot(s, { rough: 0.4 }).fill(g, C.ink); for (const s of mouths) brush(s, { rough: 0.4 }).fill(g, C.ink); if (extra) extra(g);
    });
    W.mugs = [
      mug(C.pale, ['-26,-6! -14,-16 -4,-6! -14,-10', '26,-6! 14,-16 4,-6! 14,-10'], ['-20,16,2 0,32,7 20,16,2']), mug(C.hot, ['-26,-2! -14,-12 -5,-8! -14,2', '26,-2! 14,-12 5,-8! 14,2'], ['-18,30,2 0,16,7 18,30,2']),
      mug(C.deep, ['-26,-12! -4,-2! -14,4', '26,-12! 4,-2! 14,4'], ['-20,18,3 20,18,3'], (g) => { for (const x of [-12, -4, 4, 12]) blot(`${x - 4},19! ${x + 4},19! ${x},30!`).fill(g, C.pale); }), mug(C.pale, ['-22,-6 -14,-14 -6,-6 -14,2', '22,-6 14,-14 6,-6 14,2'], ['-6,24,3 0,18,5 6,24,5 0,30,5 -6,24,3'], (g) => { dot(g, -18, 12, 6, 6, C.hot); dot(g, 18, 12, 6, 6, C.hot); }),
    ];
    W.hung = [[-206, -258, 1, 0], [-262, -140, 0.86, 2], [-176, -330, 0.6, 3], [212, -262, 1, 1], [270, -150, 0.86, 3], [186, -336, 0.6, 2], [-346, -246, 0.9, 1], [352, -262, 0.9, 0], [-110, -346, 0.54, 1], [116, -350, 0.54, 0]];
    L.stage = Stage.layer((g) => paintStage(g, 0), 0); L.late = Stage.layer((g) => paintStage(g, 1), 0);
  }
  function world(g, t, s) {
    const e = s.enraged; inWorld = true; if (L.late.dirty && (e > 0 || s.hp < 0.7)) L.late.paint();
    if (e <= 0) lay(g, L.stage); else if (e >= 1) lay(g, L.late);
    else { lay(g, L.late); const k = Math.pow(e, 1.6) * 620; lay2(g, L.stage, k); }                 // the curtain rail gives way
    if (e > 0.4) for (const [i, [x, y, z, m]] of W.hung.entries()) { if (e < 0.45 + i * 0.05) continue; const a = Math.sin(t * (0.7 + (i % 3) * 0.13) + i) * 0.13; at(g, x, -470, a, 1, () => { line(g, [[0, 0, 2], [0, y + 420, 2]], C.deep); at(g, 0, y + 470, -a * 0.5, z, () => { W.mugs[m].draw(g); const b = (t * 0.7 + i * 1.7) % 5 < 0.14, lx = clamp((s.look.x - x) / 260, -1, 1) * 3; if (!b) for (const d of [-14, 14]) { dot(g, d + lx * 0.4, -5, 4.4, 4, C.accent); dot(g, d + lx, -4, 1.6, 2, C.ink); } }); }); }      // they all know where you put your last X
    W.swing.tick(t - W.t, !(t - W.t >= 0 && t - W.t < 0.3)); W.t = t;
    const [x, y] = follow(W, t, P ? P.hx : 0, P ? P.hy : -206), lost = s.mood === 'hurt' && s.moodT > 0.08 && s.moodT < 0.24 && !s.calm, red = (s.mood === 'windup' || s.mood === 'attack') && (s.moodT > 0.12 || s.mood === 'attack');      // a fuse goes. and before he does something bad the light grows teeth
    const glare = W.swing('glare', red && e < 0.5 ? 1 : 0, 5, 0.42);
    if (!lost && e < 0.5) at(g, x, y - 18, 0, 1, () => { if (glare > 0.04) { const spin = s.calm ? 0 : t * 0.5; g.beginPath(); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU + spin, q = i % 2 ? 128 : 128 + (96 + 16 * Math.sin((s.calm ? 0 : t * 21) + i * 2.3)) * glare; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = C.accent; g.fill(); } W.pool.fill(g, C.accent); });      // still lime: a pink one swallowed his pink half
    if (e > 0.5) at(g, x, y - 10, t * 0.05, 1, () => { g.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = i % 2 ? 112 : 160 + 14 * Math.sin(t * 3 + i * 2); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = red ? C.hot : C.deep; g.fill(); });
  }
  const lay2 = (g, layer, dy) => { g.save(); layer.draw(g, 0, dy * Stage.view.s); g.restore(); };

  /* footlights along the edge of the page, and on the right a play in one act. it is about you */
  function footlights(g, t) {
    for (let i = 0; i < 9; i++) { const x = -372 + i * 93, f = Math.sin(t * 13 + i * 5) * Math.sin(t * 7.3 + i) > 0.86 ? 0.7 : 1; at(g, x, -12, 0, 1.1, () => W.lamp.draw(g)); for (const d of [-1, 0, 1]) line(g, [[x + d * 9, -36, 0.6], [x + d * 14, -45 - f * 7, 3.6 * f], [x + d * 19, -57 - f * 8, 0.4]], C.accent); }
  }
  function doll(g, x, y, who, o) {
    const c = who ? RED : BLUE, a = o.tilt || 0, w = o.walk || 0;
    at(g, x, y, a, 1, () => {
      for (const d of [-1, 1]) { const k = Math.sin(w + (d > 0 ? Math.PI : 0)) * 0.5; line(g, [[d * 5, -13, 5], [d * 6 + k * 8, -5, 4.6], [d * 7 + k * 14, 0, 6]], C.ink); }
      if (who) { dot(g, 0, -27, 17, 17, C.ink); dot(g, 0, -27, 14.4, 14.4, c); dot(g, 0, -27, 7, 7, C.ink); poly(g, [[-13, -40], [13, -42], [13, -45], [8, -45], [8, -58], [-8, -57], [-8, -44], [-13, -43]], C.ink); }
      else for (const [k, col] of [[12, C.ink], [7, c]]) for (const d of [-1, 1]) { g.lineCap = 'round'; g.lineWidth = k; g.strokeStyle = col; g.beginPath(); g.moveTo(-10 * d, -38); g.lineTo(10 * d, -16); g.stroke(); }
      const e = o.dead ? null : who ? [[-7, -30], [7, -30]] : [[-5, -31], [6, -31]]; if (e) for (const [ex, ey] of e) { dot(g, ex, ey, 4.2, 4.6, C.pale); if (o.nap) line(g, [[ex - 4, ey, 3], [ex + 4, ey, 3]], C.ink); else dot(g, ex + (who ? -1.4 : 1.4) + (o.lx || 0), ey + (o.ly || 0), 1.8, 2, C.ink); } else for (const ex of [-6, 6]) line(g, [[ex - 3, -33, 2.4], [ex + 3, -27, 2.4]], C.pale);
      if (o.bat !== undefined) { const b = o.bat; line(g, [[-14, -24, 5], [-22, -26, 4]], C.ink); at(g, -22, -26, b, 1, () => { line(g, [[0, 0, 6], [0, -30, 11]], C.ink); line(g, [[0, -1, 3], [0, -29, 7]], C.accent); }); }
      if (o.wave) line(g, [[12, -26, 4.4], [22, -34 + Math.sin(o.wave) * 6, 4]], C.ink);
    });
  }
  /* they are alive for as long as he holds the strings. hold 0..1. from: four fingertips. When he needs that hand for something else they lie where they fell, and wait */
  function puppets(g, t, hold, from) {
    const k = t % 9, up = soft(hold), x0 = 142, y = -9, bonk = k > 3.2 && k < 5.2, hop = Math.abs(Math.sin(t * 7)) * up, walk = k < 2.8 && up > 0.5;
    const xo = lerp(236, 190, smooth(0.4, 2.8, k)) + 40 * smooth(8, 8.8, k), xx = x0 - 26 + 30 * smooth(0, 2.4, k), down = k > 3.9 && k < 7.4 ? smooth(3.9, 4.05, k) * (1 - smooth(7.1, 7.4, k)) : 0, lie = 1 - up;
    const A = [[xx - Math.max(down * 14, lie * 10), y - 40 + Math.max(down * 26, lie * 24)], [xo + lie * 8, y - 56 + lie * 32]];
    if (hold > 0.22) A.forEach(([px, py], i) => [-9, 9].forEach((d, j) => { const f = from[i * 2 + j], b = lie * 46; line(g, [[f[0], f[1], 1.8], [(f[0] + px + d) / 2 + b * (j ? 1 : -1) * 0.4, (f[1] + py) / 2 + b, 1.8], [px + d, py + (i ? 14 : 4), 1.8]], C.pale); }));
    else for (const [i, [px]] of A.entries()) line(g, [[px - 6, y - 18, 1.8], [px + 14 + i * 6, y - 34, 1.8], [px + 26, y - 8, 1.8], [px + 8 + i * 14, y - 2, 1.8], [px + 30 + i * 8, y + 2, 1.4]], C.pale);      // the string, where it fell
    const nap = lie > 0.6, peek = nap && (t * 0.6) % 2 > 1.5;                                     // one of them looks up whether he is coming back
    doll(g, xx - Math.max(down * 14, lie * 10), y - (walk ? hop * 3 : 0) + lie * 2, 0, { walk: walk ? t * 9 : 0, tilt: lerp(-1.5 * down, -1.25, lie), dead: down > 0.5 && !nap, nap });
    doll(g, xo + lie * 8, y - (walk ? hop * 3 : k > 5.4 && k < 7 ? hop * 8 : 0) + lie * 2, 1, { walk: walk ? t * 9 : 0, bat: k > 2.9 && k < 5.4 && !nap ? track(k, [[2.9, 0.2], [3.7, 0.9], [3.9, -1.5, 1], [5.4, -1.2]]) : lerp(-0.2, 1.9, lie), wave: k > 5.4 && k < 7 && !nap ? t * 14 : 0, tilt: lerp(k > 7.4 && k < 7.9 ? 0.5 * Math.sin((k - 7.4) * TAU) : 0, 1.2, lie), nap: nap && !peek, lx: peek ? -2 : 0, ly: peek ? -2 : 0 });
    if (k > 3.88 && k < 4.1 && !nap) { starAt(g, xx, y - 34, 30, C.ink); starAt(g, xx, y - 34, 24, C.accent); }
  }

  /* ================================================================ PHANTOM
     Head space: 0,0 is between the eyes of the mask; the head hangs at scene 0,-196.
       head    x y turn size flat (squashed)
       l r     the two halves: [slide x, slide y, eye outer y, eye inner y, eye top, eye bottom, brow up, brow slant, mouth corner (- up), mouth open]
       pupil, lead, grit 0..1, cross (eyes on his own nose), mask [x, y, turn] the whole mask and the hat, away from the head that wears them
       right   hr wrist, wr which way it points, fr fingers (HAND), er elbow, onr 1 it goes where the head goes.  work 1 it has the puppets
       left    grip 1 it has hold of the page .. 0 it is in the air, and then: hl wl fl el onl
       veil 0..1 the cape across his face, hat [x, y, turn], tear, sweat, bead one drop on its way down, press, sink, over (right hand over the page), card the prompt sheet
       down 0..1 the curtain falls on him, rage 1 the second mask keeps its own face, split how much of her shows, peek 1 both curtains shut but for the eyes, fall seconds since the mask let go */
  const LAUGH = [0, 0, 8, 2, -66, -22, 8, -0.2, -52, 40], WEEP = [0, 8, 22, -12, -42, 40, 8, -0.7, 34, 26], STIFF = [0, 0, 4, 2, -58, 34, 26, -0.5, -30, 22];
  HAND.bunch = hand([0.2, 0.16, 0.18, 0.24], [0.14, 0.02, -0.12, -0.32], [-0.1, 0, 0.12, 0.24], [-0.14, 0.34]); HAND.hold = hand([0.3, 0.26, 0.3, 0.36], [-0.12, -0.03, 0.08, 0.2], [0.5, 0.42, 0.34, 0.24], [-0.7, 0.9], 1);
  const swing = (t, a, b) => Math.sin(t * a) * b, calm = () => Stage.calm;
  const POSE = {
    /* he works the strings with one hand and keeps the page with the other */
    idle: {
      x: 0, y: 0, turn: -0.05, size: 1, flat: 0, l: LAUGH, r: WEEP, pupil: 0.34, lead: [0, 0, 0], grit: 0, cross: 0, mask: [0, 0, 0],
      hr: [194, -276], wr: -2.72, fr: HAND.string, er: [230, -140], onr: 0, work: 1, grip: 1, hl: [-190, -160], wl: 0, fl: HAND.palm, el: [-222, -30], onl: 0,
      veil: 0, hat: [0, 0, 0], tear: 0.6, sweat: 0, bead: 0, press: 0, sink: 0, over: 0, down: 0, rage: 1, split: 0, peek: 0, fall: 0, card: 0,
    },
    strings: (u, t) => {
      const ha = Math.max(0, Math.sin(t * 1.25)) * Math.abs(Math.sin(t * 8.5)), sob = Math.max(0, Math.sin(t * 1.25 + 2.4)) * Math.sin(t * 13); return { hr: [194 + swing(t, 3.3, 3), -276 + swing(t, 6.6, 5)], wr: -2.72 + swing(t, 3.3, 0.06), x: swing(t, 0.9, 4), y: -ha * 4, turn: -0.05 + swing(t, 1.6, 0.03), l: [0, -ha * 3, 8, 2, -66 - ha * 4, -22, 8 + ha * 5, -0.2, -52, 38 + ha * 13], r: [0, 8 + sob * 1.4, 22, -12, -42, 40, 8 + sob * 2, -0.7, 34 + sob * 3, 25 + sob * 3] };      // one side of him thinks it is funny, and then the other one hears about it
    },
    /* back of the hand to the brow. he taught her this one. it needs the hand that has the strings */
    woe: { x: 14, y: 6, turn: 0.22, hr: [92, -296], wr: -1.36, fr: HAND.swoon, er: [222, -196], onr: 1, work: 0, l: [0, 6, 10, 2, -60, -26, 12, -0.4, -30, 14], r: [0, 0, 24, -14, -46, 30, 16, -0.9, 40, 30], tear: 1 },
    behold: (u, t) => ({ x: -8, y: -2, turn: -0.16, hr: [178, -184], wr: 0.1 + swing(t, 2, 0.04), fr: HAND.palm, er: [212, -50], work: 0, l: [0, -6, 8, 2, -72, -28, 16, -0.2, -54, 44], r: [0, 4, 20, -10, -44, 36, 10, -0.7, 30, 20] }),
    cloak: (u) => ({ x: 6, y: 2, turn: 0.1, veil: 1, hr: [44, -96], wr: -1.45, fr: HAND.fist, er: [196, -40], onr: 1, work: 0, l: [0, 0, 2, 6, -58, 8, -2, 0.4, -44, 26], r: [0, 0, 2, 6, -56, 8, -2, 0.4, 36, 20], pupil: 0.22, lead: [u < 0.9 ? -1 : u < 1.7 ? 1 : 0, 0.3, 0.9], tear: 0 }),
    /* the unsettling one: he lifts his face the way other people lift a hat, and the eyes stay where they were */
    unmask: (u) => {
      const k = track(u, [[0, 0], [0.46, 0], [0.54, -0.04], [0.74, 1, true], [2.5, 1], [2.72, 0, true]]);
      return { turn: 0, mask: [36 * k, -212 * k, 0.16 * k], hr: [124 + 20 * k, -92 - 196 * k], wr: -0.12, fr: HAND.hold, er: [214 + 10 * k, -10 - 130 * k], onr: 1, work: 0, pupil: k > 0.3 ? 0.16 : 0.34, lead: k > 0.3 ? (u > 1.5 && u < 2 ? [0.5, -1, 1] : [0, 0.1, 1]) : [0, 0, 0], tear: k > 0.3 ? 0 : 0.6 };
    },
    /* the hat goes, and there is no hand free. he lets go of the page to save the hat, and then it occurs to him what he has let go of */
    hatfall: (u, t) => {
      const slip = track(u, [[0, 0], [0.3, 0], [0.86, 1], [1.04, 1.14], [1.16, 1], [1.5, 1], [1.7, -0.16, true], [1.9, 0]]), free = u > 0.4 && u < 2.7;
      return {
        turn: lerp(-0.05, 0.04, clamp(slip)), y: u > 1.6 && u < 1.8 ? 8 : 0, hat: [-34 * slip, 6 * slip, -0.3 * slip], hr: [194 + swing(t, 3.3, 3), -276 + swing(t, 6.6, 4)],
        grip: track(u, [[0, 1], [0.66, 1], [0.9, 0, true], [2.36, 0], [2.52, 1.14, true], [2.66, 1]]), hl: track(u, [[0, [-184, -140]], [0.9, [-188, -134]], [1.04, [-190, -122]], [1.16, [-188, -132]], [1.5, [-188, -134]], [1.7, [-146, -176], true], [2, [-150, -170]], [2.2, [-176, -190]]]), wl: track(u, [[0.9, 0.05], [1.5, 0.05], [1.7, 0.16, true], [2.2, 0]]), el: [-226, -24],
        l: free ? (u < 1.6 ? [0, -8, 0, 0, -78, 70, 30, -0.6, 10, 26] : u < 1.95 ? [0, 0, 8, 2, -66, -22, 8, -0.2, -46, 20] : [0, -8, 0, 0, -78, 70, 30, -0.6, 10, 34]) : LAUGH, r: free ? (u < 1.6 ? [0, 6, 0, 0, -78, 70, 28, -0.6, 12, 30] : u < 1.95 ? [0, 4, 10, 6, -60, -10, 10, -0.3, -30, 12] : [0, 6, 0, 0, -78, 70, 28, -0.6, 12, 38]) : WEEP,
        pupil: free ? 0.18 : 0.34, lead: u < 0.3 ? [0, 0, 0] : u < 1.6 ? [-0.7, -1, 1] : u < 1.9 ? [0, 0, 0.6] : u < 2.7 ? [-0.8, 1, 1] : [0, 0, 0], tear: free ? 0 : 0.6, sweat: u > 1.9 && u < 2.7 ? 1 : 0,
      };
    },
    /* he kisses it. he kisses his own performance */
    smug: (mt, t) => {
      const go = mt > 0.42, h = calm() ? 0 : Math.abs(Math.sin(t * 6.5));
      return {
        x: -6, y: -4, turn: track(mt, [[0, 0.1], [0.4, 0.12], [0.54, -0.2, true], [0.9, -0.15]]), l: go ? [0, -6, 10, 6, -70, -44, 16, -0.2, -52, 34 + h * 8] : [0, 0, 10, 6, -70, -44, 12, -0.2, -14, 8], r: go ? [0, 4, 10, 6, -70, -44, 14, -0.2, -40, 30 + h * 8] : [0, 4, 10, 6, -70, -44, 12, -0.2, -10, 8],
        hr: track(mt, [[0, [108, -46]], [0.4, [104, -50]], [0.54, [188, -178], true], [1, [186, -168]]]), wr: track(mt, [[0, -0.62], [0.4, -0.66], [0.54, 0.42, true], [1, 0.22]]), fr: go ? HAND.palm : HAND.bunch, er: track(mt, [[0, [206, 22]], [0.4, [206, 20]], [0.54, [216, -44], true]]), work: 0, tear: 0,
      };
    },
    /* consults the prompt sheet */
    think: (mt, t) => ({ x: -8, turn: 0.06, l: [0, -6, 2, 2, -60, 40, 22, -0.1, -10, 5], r: [0, 4, 2, 4, -44, 34, -2, 0.4, 8, 5], lead: [0.9, 0.35 + 0.3 * Math.sin(Math.floor(mt * 2.2) * 2.3), 1], hr: [188, -76 + swing(t, 2, 2)], wr: 0, fr: HAND.ok, er: [222, 18], work: 0, card: 1, tear: 0, rage: 0.35 }),
    /* "That was my entrance!" and he holds on to his hat, with everything he has */
    rattled: (mt, t) => {
      const j = calm() ? 0 : 1; return {
        y: 22, flat: track(mt, [[0, 0.4], [0.07, 1], [0.2, -0.6], [0.36, 0]]), turn: 0.03 + swing(t, 33, 0.01) * j, l: [-8, -12 + swing(t, 30, 3) * j, 0, 0, -84, 84, 30, -0.6, 16, 34], r: [8, 12 - swing(t, 30, 3) * j, 0, 0, -84, 84, 30, -0.6, 18, 38], pupil: 0.14,
        hr: [150 + swing(t, 38, 1.6) * j, -176], wr: -0.1, fr: HAND.hold, er: [220, -44], onr: 1, work: 0, grip: 0, hl: [-150 + swing(t, 36, 1.6) * j, -178], wl: 0.1, fl: HAND.hold, el: [-220, -44], onl: 1, hat: [0, track(mt, [[0, 0], [0.12, -46, true], [0.3, 4], [0.4, 0]]), 0.03], sweat: 1, tear: 0, rage: 0,
      };
    },
    /* the crack goes all the way through, and somebody is in there. he puts himself together again by hand */
    hurt: (mt, t, s) => {
      const b = force(s), k = b * (1 - smooth(0.5, 0.66, mt) * 0.9), w = mt > 0.2 && !calm() ? swing(t, 37, 1.6) : 0, got = smooth(0.2, 0.32, mt), clap = mt > 0.5 ? Math.exp(-(mt - 0.5) * 9) : 0, lx = -22 - 42 * k, rx = 22 + 42 * k;
      return {
        x: w, y: 4, turn: 0.02, flat: clap * -0.5, l: [lx, 4 + 12 * k + w, 20, -8, -30, 44, 4, -0.8, 36, 34], r: [rx, -10 * k - w, 8, 2, -70, -20, 20, -0.2, -50, 42], split: k, hat: [0, -30 * k + w, 0.16 * k], sweat: 0.6, tear: 0, rage: 0.3, press: 1, work: 0,
        hr: [lerp(208, 132 + rx, got), lerp(-196, -96, got) - 8 * k], wr: lerp(0.6, -0.34, got), fr: got > 0.5 ? HAND.hold : HAND.palm, er: [226, lerp(-90, 10, got)], grip: 0, hl: [lerp(-204, -132 + lx, got), lerp(-190, -92, got) + 8 * k], wl: lerp(-0.6, 0.34, got), fl: got > 0.5 ? HAND.hold : HAND.palm, el: [-226, lerp(-90, 14, got)],
      };
    },
    /* the best seat in the house is behind it */
    dread: (mt, t) => ({ x: calm() ? 0 : swing(t, 35, 1.5), y: 6, turn: 0, l: [0, 0, 0, 0, -84, 84, 30, -0.6, 16, 20], r: [0, 0, 0, 0, -84, 84, 30, -0.6, 18, 20], pupil: 0.16, hat: [0, 6, 0], tear: 0, rage: 0, peek: track(mt, [[0, 0], [0.11, 1, true]]), hr: [60, -70], wr: -1.4, er: [196, -10], fr: HAND.fist, grip: 0, hl: [-60, -100], wl: 1.4, el: [-196, -20], fl: HAND.fist, work: 0, press: 1 }),
    /* no more puppets. now he has strings on something of yours */
    windup: (mt, t) => {
      const k = smooth(0.1, 0.9, mt), j = k * (calm() ? 0 : 1);
      return { x: swing(t, 1.7, 5) * k, y: 14, turn: 0.04 + swing(t, 1.7, 0.03) * k, size: 1.07, l: [0, 0, -14, 14, -48, 34, -4, 0.8, -46, 24], r: [0, 0, -14, 14, -48, 34, -4, 0.8, -42, 24], pupil: 0.15, grit: 1, hr: [184 + swing(t, 41, 1.6) * j, -282 - 10 * k + swing(t, 47, 1.6) * j], wr: -2.9, fr: HAND.claw, er: [234, -150], grip: 0, hl: [-184 + swing(t, 44, 1.6) * j, -282 - 10 * k + swing(t, 39, 1.6) * j], wl: 2.9, fl: HAND.claw, el: [-234, -150], work: 0, tear: 0, press: 1 };
    },
    /* one hand for the hat, one for the cape, and the whole evening goes across your page */
    attack: (mt) => ({
      x: track(mt, [[0, 0], [0.26, 30], [0.35, -34, 1], [0.64, -30], [1.3, 0]]), y: track(mt, [[0, 14], [0.26, -10], [0.35, 24, 1], [1.3, 0]]), turn: track(mt, [[0, 0.04], [0.26, 0.26], [0.35, -0.24, 1], [0.64, -0.2], [1.3, -0.05]]), size: track(mt, [[0, 1.07], [0.26, 1], [0.35, 1.13, 1], [1.3, 1]]), flat: track(mt, [[0, 0], [0.26, -0.5], [0.36, 0.8, 1], [0.7, 0]]),
      l: [0, 0, -12, 12, -70, 60, 10, 0.7, -40, track(mt, [[0, 24], [0.35, 50, 1], [1.3, 26]])], r: [0, 0, -12, 12, -70, 60, 10, 0.7, -36, track(mt, [[0, 24], [0.35, 50, 1], [1.3, 24]])], pupil: 0.15, tear: 0, press: 1, work: 0,
      hr: CAST.hand(mt), wr: CAST.wrist(mt), fr: HAND.fist, er: track(mt, [[0, [232, -150]], [0.26, [214, -96]], [0.35, [150, -90], 1], [0.64, [150, -88]], [0.86, [214, -70]]]), over: mt > 0.28 && mt < 0.8 ? 1 : 0,
      grip: 0, hl: track(mt, [[0, [-184, -292]], [0.2, [-160, -196]], [0.35, [-166, -160], 1], [1.3, [-166, -170]]]), wl: track(mt, [[0, -3.383], [0.2, 0.2], [1.3, 0.1]]), fl: HAND.hold, el: [-228, -50], hat: [0, 0, track(mt, [[0.26, 0], [0.36, 0.14, 1], [0.8, 0]])],
    }),
    /* both arms as wide as the picture. then the left one comes down on the page */
    roar: (mt, t) => {
      const j = calm() ? 0 : 1, slam = track(mt, [[0, 0], [0.8, 0], [0.85, 0], [0.91, 1.12, true], [1.05, 1]]);
      return { x: swing(t, 47, 3) * j, y: -4 + swing(t, 41, 2) * j, turn: swing(t, 3.1, 0.06), size: 1.07, l: [-6, -8, -8, 6, -90, 70, 22, 0.3, -36, 60 + swing(t, 23, 5) * j], r: [6, 8, -8, 6, -90, 70, 22, 0.3, -30, 60 + swing(t, 23, 5) * j], pupil: 0.1, hr: [190, -206 + swing(t, 23, 2) * j], wr: 0.14, fr: HAND.palm, er: [220, -60], grip: slam, hl: track(mt, [[0, [-190, -206]], [0.7, [-190, -206]], [0.85, [-206, -290]]]), wl: -0.14, fl: HAND.palm, el: [-220, -60], hat: [0, -22, 0.05], tear: 0, press: 1, work: 0 };
    },
    /* it falls, both halves of it, and it is only her. she has a test tomorrow */
    dying: (mt, t) => {
      const f = Math.max(0, mt - 0.16), slack = smooth(0.24, 0.5, mt), hold = mt > 1.95 && mt < 2.6 ? 1 : 0;
      return {
        x: 0, y: -8 * (1 - slack) + 22 * slack, turn: track(mt, [[0, 0], [1.2, 0], [1.34, -0.07, true], [2.4, 0.03]]), l: [-7, -12, 0, 0, -84, 84, 30, -0.6, 16, 38], r: [7, 12, 0, 0, -84, 84, 30, -0.6, 18, 38], pupil: 0.14, fall: f, work: 0, tear: 0, rage: 0, down: clamp((mt - 2.6) / 0.55),
        hr: track(mt, [[0, [190, -200]], [0.2, [196, -214]], [0.62, [176, -98]], [1.9, [176, -96]], [2.1, [150, -150]]]), wr: track(mt, [[0, 0.3], [0.62, 0.06], [2.1, -0.2 + 0.24 * hold * Math.sin(t * 13)]]), fr: mt < 0.2 ? HAND.palm : HAND.empty, er: [214, 6], grip: 0, hl: track(mt, [[0, [-190, -200]], [0.2, [-196, -214]], [0.62, [-176, -92]], [2.3, [-176, -90]]]), wl: track(mt, [[0, -0.3], [0.62, -0.06]]), fl: mt < 0.2 ? HAND.palm : HAND.empty, el: [-214, 8],
        hat: [0, track(mt, [[0.06, -50], [0.4, -8], [0.5, 16, true], [1.34, 16], [1.5, 40, true], [2.2, 40]]), track(mt, [[0.2, 0], [0.5, 0.12, true], [1.34, 0.12], [1.5, 0.2, true]])],
      };
    },
    /* for the first time in his life both sides of him feel the same */
    crossed: (mt, t, s) => {
      const k = s.cross > 0 ? clamp(s.cross) : clamp(mt / 0.15), held = k >= 1 ? 1 : 0, u = Math.max(0, mt - 0.15), ring = held && !calm() ? Math.exp(-u * 8) * Math.cos(u * 23) : 0, tick = u > 0.6 ? Math.max(0, Math.sin(t * 4.6)) * 3 : 0;
      const q = held ? [0, 0, 2, 4, -56, 40, 24, 0.35, 12, 9 + tick] : [0, 0, 10, 6, -30, 30, -2, 0.6, 20, 30];
      return { x: lerp(-30, 10, k) + ring * 12, y: lerp(-18, 4, k) + ring * 8, turn: lerp(-0.2, 0.1, k) + ring * 0.08, flat: held ? ring * 0.4 : 0.6, l: held ? q : [-10, 6, ...q.slice(2)], r: held ? q : [10, -6, ...q.slice(2)], pupil: 0.3, cross: held, lead: [0, 0, 0], hr: [184, lerp(-120, -138, held)], wr: 0.02 + ring * 0.2, fr: HAND.point, er: [216, -12], work: 0, tear: 0, press: 1, hat: [held ? 0 : 14, 0, held ? -0.03 : 0.12], rage: 0 };
    },
  };
  HAND.empty = hand([0.1, 0.14, 0.18, 0.2], [-0.2, -0.04, 0.14, 0.34], [0.2, 0.3, 0.4, 0.5], [-0.6, 0.5], 1);
  /*            late  long  back past arc */
  const CUE = {
    pupil: [0, 0.3, 0, 0], lead: [0, 0.3, 0, 0], cross: [0, 0.3, 0, 0], l: [0.03, 0.6, 0.4, 0.8], r: [0.08, 0.66, 0.4, 0.8], grit: [0, 0.4, 0, 0], tear: [0, 0.5, 0, 0], split: [0, 0.4, 0, 0], fall: [0, 0.02, 0, 0], rage: [0, 0.5, 0, 0], peek: [0, 0.02, 0, 0], down: [0, 0.02, 0, 0], over: [0, 0.02, 0, 0], flat: [0, 0.02, 0, 0], work: [0, 0.3, 0, 0], veil: [0.12, 0.6, 0, 0], card: [0.3, 0.4, 0, 0], sink: [0, 0.5, 0, 0], sweat: [0.2, 0.6, 0, 0], bead: [0.2, 0.6, 0, 0],
    x: [0.08, 0.86, 1, 1], y: [0.06, 0.86, 1, 1], turn: [0.1, 0.9, 1.4, 1.3], size: [0.08, 0.86, 0.6, 1], hat: [0.2, 0.8, 1, 1.8], mask: [0, 0.3, 0, 0], press: [0, 0.4, 0, 0],
    hr: [0.12, 0.8, 1, 0.8, 0.24], er: [0.06, 0.86, 1, 0.8, 0.1], wr: [0.22, 0.78, 1, 1.6], fr: [0.3, 0.7, 0, 0.7], onr: [0, 0.8, 0, 0], hl: [0.1, 0.82, 1, 0.8, 0.2], el: [0.05, 0.86, 1, 0.8], wl: [0.2, 0.78, 1, 1.6], fl: [0.3, 0.7, 0, 0.7], onl: [0, 0.8, 0, 0], grip: [0.05, 0.75, 1, 0.9],
  };
  /* he does not move from pose to pose. he arrives */
  const TEMPO = { idle: [0.46, 0.12, 0.12], strings: [0.5, 0.1, 0.1], woe: [0.42, 0.12, 0.12], behold: [0.4, 0.16, 0.14], cloak: [0.4, 0.16, 0.12], unmask: [0.44, 0.1, 0.08], hatfall: [0.4, 0.08, 0.08], duet: [0.46, 0.12, 0.12], layers: [0.4, 0.1, 0.1], quarrel: [0.4, 0.12, 0.12], lean: [0.6, 0.12, 0.08], smug: [0.3, 0.1, 0.1], think: [0.44, 0.12, 0.1], rattled: [0.24, 0, 0.14], hurt: [0.1, 0, 0.16], dread: [0.12, 0, 0], windup: [0.56, 0.14, 0.1], attack: [0.1, 0, 0], roar: [0.24, 0, 0.14], dying: [0.1, 0, 0], crossed: [0.05, 0, 0] };
  /* the program. the hand with the strings is also the hand for everything else, so whenever he feels something the puppets drop */
  const PLAYBILL = [['strings', 3.4], ['woe', 2.9], ['strings', 2.2], ['hatfall', 3.9], ['behold', 2.5], ['cloak', 2.7], ['unmask', 3]], ENCORE = [['duet', 3.6], ['layers', 3.7], ['quarrel', 3.8], ['lean', 2.9]], long = (list) => list.reduce((n, q) => n + q[1], 0);

  /* PHASE TWO. comedy and tragedy have come off. he has them on sticks now, one in each hand: his own best audience. Same two hands
       hr er, grip hl el as above; tr tl which way the sticks lean; gone: seconds since he threw the one in his right hand into the air */
  const DARK = {
    idle: { hr: [204, -74], wr: -1.45, er: [226, 14], grip: 1, hl: [-204, -84], wl: 1.45, el: [-226, 10], tr: 0.04, tl: -0.02, gone: 0, chat: 0.6 },
    duet: (u, t) => ({ hr: [204, -74 + swing(t, 2.6, 4)], tr: 0.02 + swing(t, 2.6, 0.08), tl: 0.06 + swing(t, 2.2, 0.06), chat: 1 }), layers: { hr: [212, -58], tr: 0.3, tl: -0.26, chat: 0.1 },
    quarrel: (u, t) => (u < 2.3 ? { hr: [196, -84 + swing(t, 9, 3)], tr: -0.14 + swing(t, 9, 0.06), hl: [-210, -84], tl: 0.12 + swing(t, 8, 0.06), chat: 2 } : { hr: [216, -48], tr: 0.42, tl: -0.4, chat: 0 }), lean: { hr: [196, -84], tr: -0.16, tl: 0.16, chat: 0 },
    smug: (mt, t) => ({ hr: [202, -84 + swing(t, 13, 4)], tr: 0.1 + swing(t, 13, 0.07), tl: -0.1 + swing(t, 12, 0.07), chat: 1.6 }), think: { hr: [188, -78], tr: -0.34, tl: 0.1, chat: 0.7 }, rattled: (mt, t) => ({ hr: [206, -104], tr: 0.3 + swing(t, 33, 0.02), grip: 0, hl: [-206, -104], tl: -0.3 + swing(t, 31, 0.02), chat: 0 }),
    hurt: (mt) => ({ hr: [218, -70 - 30 * Math.exp(-mt * 5)], tr: 0.62, tl: -0.6, chat: 0 }), dread: { chat: 0 }, windup: (mt, t) => ({ hr: [200, -142], er: [234, -40], tr: -0.12 + swing(t, 40, 0.012), grip: 0, hl: [-200, -142], el: [-234, -40], tl: 0.12 + swing(t, 43, 0.012), chat: 0 }),
    attack: (mt) => ({ hr: CAST.hand(mt), wr: CAST.wrist(mt), er: track(mt, [[0, [232, -60]], [0.26, [214, -96]], [0.35, [150, -90], 1], [0.64, [150, -88]], [0.86, [214, -20]]]), grip: 0, hl: [-206, -96], tl: track(mt, [[0, 0], [0.3, -0.4, 1], [1.3, 0]]), gone: mt < 1.24 ? Math.max(0.001, mt) : 0, chat: 0 }),
    roar: (mt, t) => ({ hr: [210, -112 + swing(t, 23, 2)], er: [232, -14], tr: 0.34, grip: track(mt, [[0, 0], [0.85, 0], [0.91, 1.12, true], [1.05, 1]]), hl: track(mt, [[0, [-210, -112]], [0.7, [-210, -112]], [0.85, [-222, -210]]]), el: [-232, -14], tl: -0.34, chat: 2 }), dying: (mt) => ({ hr: [200, -84], wr: -1.45, tr: 0.2 + mt * 0.3, grip: 0, hl: [-200, -80], tl: -0.2 - mt * 0.3, chat: 0 }), crossed: { hr: [200, -84], tr: -0.12, hl: [-208, -84], tl: 0.1, chat: 0.15 },
  };
  Object.assign(POSE, {
    duet: (u, t) => ({ lead: [Math.sin(u * 1.7) > 0 ? 1 : -1, 0.2, 0.8], turn: swing(t, 1.7, 0.03) }), layers: {}, lean: (u) => ({ y: 10, size: 1.1, turn: 0, lead: [0, 0.1, 1], pupil: 0.14 }),
    quarrel: (u, t) => (u < 2.3 ? { lead: [Math.floor(u * 2.6) % 2 ? 1 : -1, 0.1, 1], l: [0, 0, -8, 10, -44, 24, -10, 0.7, 6, 20], r: [0, 0, -8, 10, -44, 24, -10, 0.7, 6, 20], rage: 0.2, turn: 0 } : { y: -8, size: 1.06, l: [0, 0, -14, 12, -80, 60, 8, 0.9, -30, 62], r: [0, 0, -14, 12, -80, 60, 8, 0.9, -30, 62], rage: 0.3, turn: swing(t, 31, 0.02) }),
  });

  /* something of yours is lying on the page, loaded. v 0..1: a glance; both halves of him agree on the same frozen smile; and then he holds his face together, and that takes two hands */
  function uneasy(p, v, t, dark) {
    const peek = smooth(0.1, 0.34, v) * (v > 0.5 ? (Math.sin(t * 2.6) > -0.5 ? 1 : 0) : Math.sin(t * 2.1) > 0.35 ? 1 : 0), stiff = smooth(0.42, 0.7, v), away = smooth(0.7, 0.98, v), j = calm() ? 0 : swing(t, 31, 1) * away, q = mix(p, { l: STIFF, r: STIFF, grit: 1, bead: 1, tear: 0, pupil: 0.22, rage: 0.1, veil: 0, mask: [0, 0, 0], hat: [0, 0, 0] }, stiff);
    if (peek) q.lead = [0.1, 1, 1]; if (away <= 0 || dark) return away > 0 ? mix(q, { y: -10, size: 0.93, turn: -0.08 }, away) : q;
    return mix(q, { x: -8 + j, y: -6, turn: -0.06, size: 0.95, l: [-4 - j, ...STIFF.slice(1)], r: [4 + j, ...STIFF.slice(1)], hr: [134 + j, -92], wr: -0.3, fr: HAND.hold, er: [220, 14], onr: 1, work: 0, grip: 0, hl: [-134 - j, -92], wl: 0.3, fl: HAND.hold, el: [-220, 14], onl: 1 }, away);
  }

  function buildPhantom() {
    seed(135000); P = { act: actor(POSE, CUE, TEMPO), arms: actor(DARK, CUE, TEMPO), look: F.gaze(300), swing: loose(), blow: blows(), sprites: [], hx: 0, hy: -206, t: -9, k: null, tips: null };
    const zig = ZIG.map(([x, y]) => `${x},${y}!`), up = zig.slice().reverse();
    P.half = [form(`${zig[0]} -34,-118 -76,-104 -104,-66 -114,-14 -106,40 -86,88 -54,126 ${up.slice(0, -1).join(' ')}`, { w: [2.4, 6], shade: -1.2, rough: 0.7 }), form(`${zig[0]} 34,-118 76,-104 104,-66 114,-14 106,40 86,88 54,126 ${up.slice(0, -1).join(' ')}`, { w: [2.4, 6], shade: -1.2, rough: 0.7 })];
    // footlights: everything under the brim is dark, and so is the top of every bump
    P.shade = [blot('-130,-140! 20,-140! 13,-44! 2,-34 -10,-46! -30,-52 -58,-50 -84,-38! -98,-20 -106,4! -130,10!', { rough: 1 }), blot('130,-140! -20,-140! -13,-44! 6,-34 14,-46! 32,-52 60,-50 86,-38! 99,-20 107,4! 130,10!', { rough: 1 })];
    P.fe = [feather('-60,-52 -84,-40 -99,-20', { n: 5, len: [12, 24], w: 9, dir: 1.2, flat: 1 }), feather('62,-52 86,-40 100,-20', { n: 5, len: [12, 24], w: 9, dir: 1.94, flat: 1 })];
    P.nose = [form('-5,-14! -10,12 -17,28 -20,37 -13,44 -6,41! 7,39! -7,16! 8,-18!', { w: [1.4, 3.4], shade: -1.4, rough: 0.4 }), form('6,-16! 10,12 17,28 21,37 14,44 7,41! 8,39! -7,16! 8,-18!', { w: [1.4, 3.4], shade: -1.4, rough: 0.4 })];
    P.noseSh = blot('4,-18! -2,16! 8,35 21,30! 28,48! 18,18! 14,-18!', { rough: 0.6 });
    P.tears = [form('56,44 48,62 48,76 58,84 68,76 68,62', { w: [1.4, 3], shade: -1.2, rough: 0.4 })]; P.tracks = all(['42,38,.6 40,64,4 44,98,.6', '78,34,.6 82,56,4 76,86,.6'], brush, { rough: 0.5 });
    // what the hat is for: a bald dome and three hairs, combed
    P.head = blot('-98,-60 -88,-112 -58,-146 0,-158 58,-146 88,-112 98,-60 104,-20 84,70 40,122 0,136 -40,122 -84,70 -104,-20', { rough: 1 }); P.hairs = all(['-14,-154,4 -34,-178,3.4 -22,-196,2.4 -8,-186,.8', '4,-156,4 8,-186,3.4 26,-198,2.4 34,-186,.8', '22,-152,4 40,-168,3 56,-166,.8'], brush, { rough: 0.3 });
    // topper
    P.crown = form('-86,-116! -98,-300! 98,-300! 86,-116! 0,-104', { w: [2, 5], shade: 0.8, rough: 0.8 }); P.band = blot('-88,-122! 0,-110 88,-122! 90,-154! 0,-142 -90,-154!', { rough: 0.8 }); P.rim = brush('-150,-124,2 -112,-108,6 0,-98,5 112,-108,6 150,-124,2', { rough: 0.8 });
    P.brim = form('-160,-134 -140,-142 -90,-128 0,-120 90,-128 140,-142 160,-134 130,-106 60,-94 0,-91 -60,-94 -130,-106', { w: [2, 5], shade: -1.4, rough: 0.8 }); P.gleam = bristlesOf('-70,-280,8 -76,-220,16 -72,-160,8');
    P.ticket = F.sprite((g) => { form('-22,-14! 22,-14! 22,-5! 17,0! 22,5! 22,14! -22,14! -22,5! -17,0! -22,-5!', { w: [1.4, 3], rough: 0.3 }).draw(g, C.accent, C.ink); write(g, 'No.5', 0, 1, 16, C.ink, 0, 'Display'); }, [-28, -20, 28, 20], { still: true }); P.sprites.push(P.ticket);
    P.ruff = form('-58,96! -78,120 -60,136! -74,160 -46,166! -40,190 -10,176! 10,192 30,174! 58,176 54,152! 76,142 60,124! 72,104 52,94! 0,120', { w: [2, 5.4], shade: -1.2, rough: 0.8 }); P.ruffLn = all(['-30,120,1 -40,140,4 -46,160,.8', '0,126,1 -2,150,4.4 2,176,.8', '30,120,1 40,140,4 48,164,.8'], brush, { rough: 0.5 });
    P.prompt = F.sprite((g) => { form('-30,-46! 30,-48! 31,40! -30,42!', { w: [1.4, 3.4], rough: 0.5 }).draw(g, C.pale, C.ink); write(g, 'LAUGH', 0, -31, 16, C.deep, -0.03, 'Display'); write(g, '(evil)', 1, -11, 17, C.ink, -0.03); write(g, 'ha', -9, 9, 17, C.ink); write(g, 'ha', 8, 26, 17, C.ink); }, [-36, -54, 36, 48], { still: true }); P.sprites.push(P.prompt);
    P.gem = form('-13,0! 0,-13! 13,0! 0,13!', { w: [2, 4], rough: 0.3 });
    buildDemon();
  }
  const bristlesOf = (s) => BT.Ink.bristles(s, { n: 6, w: 2.2 });
  const SATIN = { fill: C.hot, ink: C.ink, seam: C.ink, hi: C.pale, w: [1.8, 4.6], shade: -1.1, long: 1.2, fat: 0.98, tip: 0.42 }, LEFTOVER = { ...SATIN, empty: true, long: 1.1 }, TAIL = { fill: C.ink, ink: C.hot, w: [-2, 4.4], shade: 1.1, fold: C.deep };

  /* where everything of him is right now, for the world, for him and for his hand */
  function perform(s, t) {
    const dark = s.enraged > 0.5, sc = s.mood === 'idle' || !POSE[s.mood] ? playing(dark ? ENCORE : PLAYBILL, dark ? 14 : 20.6, t) : null, act = P.act, M = P.swing; let p = act(s, t, sc && sc[0], sc && sc[1]); const jump = act.jump; if (t !== P.t || jump) M.tick(t - P.t, jump); P.t = t;
    const v = M('load', sc || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0, 1.7, 0.85); if (v > 0.02) p = uneasy(p, v, t, dark);
    let stick = null; const took = clamp((s.enraged - 0.5) / 0.3), n2 = soft(took);
    if (dark) {                                                // his face comes in half, and he catches both halves
      stick = P.arms(s, t, sc && sc[0], sc && sc[1]); const c = took < 1 ? (a, b) => mix(a, b, n2) : (a, b) => b;
      p = { ...p, hr: c(p.hr, stick.hr), wr: c(p.wr, stick.wr), er: c(p.er, stick.er), grip: c(p.grip, stick.grip), hl: c(p.hl, stick.hl), wl: c(p.wl, stick.wl), el: c(p.el, stick.el), onr: 0, onl: 0, fr: c(p.fr, HAND.fist), fl: c(p.fl, HAND.fist), work: 0, card: 0, veil: 0, hat: [0, 0, 0], mask: [0, 0, 0] };
    }
    const r = P.blow(s, t), hit = P.blow.hit, breath = Math.sin(t * 1.2), hx = p.x + r * 13, hy = -196 + p.y - breath * 2 - s.beat * 3 - r * 13, turn = p.turn + breath * 0.008 + r * 0.09, bx = M('bx', hx * 0.4, 1.6, 0.5), by = M('by', (hy + 196) * 0.3 - r * 6, 2, 0.45), fd = dark ? s.lift : 0;
    const k = { p, t, dark, stick, took, r, hit, hx, hy, turn, bx, by, sc, load: v, breath, flat: p.flat * 0.08 + hit * 0.1, S: [80 + bx, -84 + by], LS: [-80 + bx, -84 + by], H: [p.hr[0] + hx * p.onr, p.hr[1] + (hy + 196) * p.onr], E: [p.er[0] + hx * p.onr * 0.4, p.er[1] + (hy + 196) * p.onr * 0.4], w: p.wr, wl: p.wl, fl: p.fl };
    // ---- the left one: it lets go of the page in a curve, and it lands on it a little too hard
    const q = corner(0, 0), up = smooth(0, 1, s.lift), off = clamp(up / 0.42), low = smooth(0.4, 1, up), g = clamp(p.grip, 0, 1.2), a = clamp(g), free = [p.hl[0] + hx * p.onl, p.hl[1] + (hy + 196) * p.onl], page = dark ? [q.x + 58, q.y - 34] : [q.x + 46, q.y - 52], fold = clamp(1 - (k.LS[0] - page[0] - 104) / 50), arc = Math.sin(a * Math.PI);
    k.up = up; k.off = off; k.low = low; k.grip = g; k.LH = [lerp(free[0], page[0], a) - arc * 12 - off * 30 * a, lerp(free[1], page[1], a) - arc * 26 + (g - a) * 60 + (p.press * 4 - off * 40 + low * 230) * a + p.sink * 0.4]; k.LE = [lerp(p.el[0] + hx * p.onl * 0.4, lerp((k.LS[0] + page[0]) / 2, page[0] - 34, fold), a), lerp(p.el[1], lerp(-116, -138, fold), a) + low * 200 * a];
    k.wl = lerp(p.wl, dark ? 1.5 : 2.12, a) - off * 0.4 * a; k.fl = dark ? p.fl : mix(p.fl, HAND.rest, a); if (!dark && a > 0.9) k.fl = { ...k.fl, u: k.fl.u.map((u, i) => u + 0.2 * Math.max(0, Math.sin(t * 5.2 - (3 - i) * 0.8)) * Math.max(0, Math.sin(t * 0.8))) };      // drums his fingers now and then
    // ---- what hangs from him and comes later
    k.hat = [p.hat[0] + M('hatx', hx, 3.4, 0.3) - hx, p.hat[1] + clamp(M('haty', hy, 3.4, 0.3) - hy, -40, 6) * 0.8, p.hat[2] + (M('hatr', turn, 2.8, 0.24) - turn) * 0.7]; k.ticket = M('ticket', -turn + (M('hatx', hx) - hx) * 0.02, 1.4, 0.12);
    const wing = (d, S, E, H, on) => { const u = lerp(0.3, 0.05, on), n = d > 0 ? 'r' : 'l', x = lerp(E[0], H[0], u), y = lerp(E[1], H[1], u); return [M('cx' + n, x, 1.9, 0.26), M('cy' + n, y, 1.7, 0.24)]; }; k.CR = wing(1, k.S, k.E, k.H, 0); k.CL = wing(-1, k.LS, k.LE, k.LH, a);
    if (stick) { k.tr = stick.tr + clamp((M('str', stick.hr[0], 2.4, 0.2) - stick.hr[0]) * 0.02, -0.5, 0.5) - r * 0.3; k.tl = stick.tl + clamp((M('stl', stick.hl[0], 2.2, 0.2) - stick.hl[0]) * 0.02, -0.5, 0.5) + r * 0.3; }
    k.away = clamp(M('away', dark || s.mood === 'windup' || s.mood === 'attack' ? 1 : 0, 1.5, 0.9)); k.work = clamp(M('work', p.work * clamp(1.4 - Math.abs(p.hr[1] + 276) / 60), 3.4, 0.9) * 1.04); P.hx = hx; P.hy = hy + p.sink; P.k = k;
    const tip = (H, w) => [H[0] + Math.sin(w) * 150, H[1] - Math.cos(w) * 150]; P.tips = [g > 0.5 || p.over > 0.5 ? tip(k.H, k.w) : tip(k.LH, k.wl), tip(k.H, k.w)]; return k;
  }

  /* cloth ends where the floor is. behind the page nobody can see how far down it goes */
  function onStage(g, fn) { const e = -corner(0, 0).x - 4; g.save(); g.beginPath(); g.rect(-700, -800, 1400, 794); g.rect(-e, -7, e * 2, 80); g.clip(); fn(); g.restore(); }
  /* one side of the cape, from his neck over the arm and down to the boards. it is also the curtain. A: where it hangs from, which is always a little behind the arm */
  function cape(g, t, d, k, A) {
    const nx = d * 40 + k.bx, ny = -104 + k.by, bx = A[0] + d * 34 + (d > 0 ? k.S[0] - 80 : k.LS[0] + 80) * 0.5, sag = 30 + clamp((-A[1] - 110) / 150) * 46, cx = lerp(nx, A[0], 0.6), cy = lerp(ny, A[1], 0.5) + sag, top = (u) => { const v = 1 - u; return [v * v * nx + 2 * v * u * cx + u * u * A[0], v * v * ny + 2 * v * u * cy + u * u * A[1]]; };
    const mid = (u, q) => { const [x, y] = top(u), fx = lerp(d * 14, bx, u), w = Math.sin(t * 1.3 + u * 5) * 4; return [lerp(x, fx, q) + (d * 16 * u + w) * Math.sin(q * Math.PI), lerp(y, 52, q)]; };
    const path = (e) => { g.beginPath(); for (let i = 0; i <= 10; i++) { const q = top(i / 10); g.lineTo(q[0], q[1] - e); } for (let i = 1; i <= 8; i++) { const q = mid(1, i / 8); g.lineTo(q[0] + d * e, q[1]); } g.lineTo(d * -8, 58); g.closePath(); };
    path(6); g.fillStyle = C.ink; g.fill(); path(0); g.fillStyle = C.deep; g.fill();
    for (const [u, w, h] of [[0.2, 15, 0.14], [0.47, 24, 0.3], [0.74, 20, 0.08], [0.95, 17, 0.02]]) { const a = mid(u, h), b = mid(u + 0.02, 0.55), c = mid(u + 0.03, 1); line(g, [[a[0], a[1], 0.8], [b[0], b[1], w * 0.62], [c[0], c[1], w * 1.5]], C.ink); }      // few folds, big ones, and red between them
    for (const u of [0.34, 0.86]) { const a = mid(u, 0.12), b = mid(u + 0.01, 0.5), c = mid(u + 0.02, 0.94); line(g, [[a[0], a[1], 0.6], [b[0], b[1], 3.4], [c[0], c[1], 1]], C.hot); }
    const T1 = []; for (let i = 0; i <= 5; i++) { const q = top(i / 5); T1.push([q[0], q[1] - 1, i === 0 ? 2 : 5]); } line(g, T1, C.accent);
  }
  function hole(g, d, q) {
    const [, , o, i, top, bot] = q, O = [d * 88, o], I = [d * 18, i]; g.beginPath(); g.moveTo(O[0], O[1]); g.quadraticCurveTo(d * 54, 2 * top - (o + i) / 2 + 20, I[0], I[1]); g.quadraticCurveTo(d * 52, 2 * bot - (o + i) / 2 - 12, O[0], O[1]); g.closePath();
  }
  function lips(g, d, q) {
    const cy = q[8], open = q[9], y0 = 82, K = [d * 78, y0 + cy], lift = cy < 0 ? 26 : -20;
    g.beginPath(); g.moveTo(0, y0); g.quadraticCurveTo(d * 40, y0 + cy * 0.2 + lift, K[0], K[1]); g.quadraticCurveTo(d * 52, y0 + open * 1.5 + cy * 0.3 + (cy < 0 ? 18 : -8), 0, y0 + open); g.closePath();
    return (k) => { const v = 1 - k; return [2 * v * k * d * 40 + k * k * K[0], v * v * y0 + 2 * v * k * (y0 + cy * 0.2 + lift) + k * k * K[1]]; };
  }
  /* one half of the mask. d -1 laughs, 1 weeps, as a rule. The jaw goes down with the mouth: there is always a chin under it */
  function side(g, t, s, p, d, look, shut, alone, paint) {
    const i = d < 0 ? 0 : 1, q = i ? p.r : p.l, fill = paint || (i ? C.hot : C.pale), glum = q[8] > 0, drop = Math.max(0, q[9] - 24) * 0.95, jaw = drop > 0.5 ? (x, y, o) => { o[0] = x; o[1] = y + drop * smooth(74, 148, y); } : undefined;
    P.half[i].draw(g, fill, C.ink, jaw);
    P.half[i].within(g, () => {
      P.shade[i].fill(g, C.ink); P.fe[i].fill(g, C.ink);
      if (i && (glum || !paint)) { P.tracks.fill(g, C.deep); for (const f of P.tears) f.draw(g, C.accent, C.ink); } else if (!glum) at(g, 0, 0, 0, i ? -1 : 1, () => { dot(g, -68, 52, 19, 18, fill === C.hot ? C.deep : C.hot); S0.curl.fill(g, C.deep); }, 1);
      // mouth
      const at1 = lips(g, d, q); g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill(); g.save(); lips(g, d, q); g.clip();
      const open = q[9], n = 4; if (open > 9) for (let k = 0; k < n; k++) { const [x, y] = at1((k + 0.62) / (n + 0.5)), w = 15 - k * 1.6, h = lerp(Math.min(13, open * 0.4), open * 0.52 + 5, p.grit); poly(g, [[x - w / 2, y - 4], [x + w / 2, y - 4], [x + w * 0.42, y + h * 0.8], [x, y + h], [x - w * 0.42, y + h * 0.8]], C.pale); if (p.grit > 0.5) poly(g, [[x - w / 2, y + open + 14], [x + w / 2, y + open + 14], [x + w * 0.4, y + h + 5], [x, y + h + 3], [x - w * 0.4, y + h + 5]], C.pale); }
      if (open > 34) dot(g, 0, 82 + open * 1.02, 34, open * 0.34, C.deep);
      g.restore();
    }, jaw);
    // eye: whatever is in there is not the mask's
    hole(g, d, q); g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill();
    if (!alone) { g.save(); hole(g, d, q); g.clip(); eye(g, d, p, look, shut); g.restore(); }
    const b = q[6] + 9, a = q[7], bx = (x) => d * x, by = (x, y) => y - b + (x - 52) * a * -0.34; line(g, [[bx(12), by(12, -28), 2], [bx(26), by(26, -44), 8], [bx(54), by(54, -56), 10], [bx(84), by(84, -46), 7], [bx(100), by(100, -34), 3], [bx(104), by(104, -46), 3], [bx(96), by(96, -50), 1]], fill);
    P.nose[i].draw(g, fill, C.ink); if (i) { g.save(); P.nose[1].within(g, () => P.noseSh.fill(g, C.ink)); g.restore(); }
  }
  function eye(g, d, p, look, shut) { const x = d * 52, r = 25, lx = lerp(look.x, d * -1.05, p.cross || 0), ly = lerp(look.y, 0.35, p.cross || 0); if (shut > 0.6) return; dot(g, x + lx * 9, 2 + ly * 7, r, r, C.accent); const pr = r * p.pupil; dot(g, x + lx * 19, 2 + ly * 15, pr, pr, C.ink); dot(g, x + lx * 19 - pr * 0.4 - 3, 2 + ly * 15 - pr * 0.5 - 3, 3, 3, C.pale); }

  function boss(g, t, s) {
    const e = s.enraged, k = perform(s, t), { p, dark, r, hit, hx, hy, load } = k, jig = s.calm ? 0 : 1;
    g.save(); g.translate(noise1(t * 40, 6) * 5 * hit * jig, p.sink);
    onStage(g, () => { cape(g, t, 1, k, k.CR); cape(g, t, -1, k, k.CL); });
    limb(g, t, 1, k, 1); limb(g, t, -1, k, 1);                 // the upper arms go behind his head
    footlights(g, t);
    // ---- hat, head, mask
    const z = p.size * (dark ? 0.9 : 1), away = p.mask, see = P.look(s, t, hx, hy), u = t - P.act.turn, turning = !STARING[s.mood] && !p.mask[1] && u > 0.05 && u < 0.22 ? Math.sin((u - 0.05) / 0.17 * Math.PI) : 0, bare = away[1] < -40, look = { x: lerp(see.x, p.lead[0], p.lead[2]), y: lerp(see.y, p.lead[1], p.lead[2]) }, shut = bare || load > 0.75 ? 0 : Math.max(STARING[s.mood] ? 0 : F.blink(t, 4.9), turning > 0.3 ? 1 : 0, hit > 0.3 && s.mood !== 'hurt' && s.mood !== 'dying' ? 1 : 0, s.mood === 'crossed' && s.moodT % 1.6 > 1.44 ? 1 : 0); P.last = look;
    g.save(); g.translate(hx, hy); g.rotate(k.turn); if (dark) g.translate(0, 12); g.translate(0, 110); g.scale(z * (1 + k.flat), z * (1 - k.flat * 1.1)); g.translate(0, -110);
    P.ruff.draw(g, C.pale, C.ink); P.ruffLn.fill(g, C.ink); P.head.fill(g, C.ink); if (!dark) P.hairs.fill(g, C.ink);
    if (p.fall > 0) homework(g, t, p.fall < 0.38 ? 0.3 : 1, p.fall); else if (p.split > 0.08) homework(g, t, 1, 0);
    if (dark) { if (p.fall < 1) at(g, p.split * 20 + p.fall * 60, -p.split * 92 - 150 * p.fall + 900 * p.fall * p.fall, p.split * 0.3 + p.fall * 1.2, 1, () => demon(g, t, s, p, look, shut, e, k.sc)); }
    else if (p.fall < 1) {
      if (bare) { eye(g, -1, p, look, 0); eye(g, 1, p, look, 0); }
      const burst2 = e * 2, word = s.talk * 20 * Math.sin(t * 11), speak = (h, v) => (v > 0.5 ? [...h.slice(0, 9), h[9] + v] : h), says = s.talk > 0.05 ? { ...p, l: speak(p.l, word), r: speak(p.r, -word) } : p; at(g, away[0], away[1], away[2], 1, () => {
        for (const d of [1, -1]) { const q = d < 0 ? p.l : p.r, f = Math.max(0, p.fall - (d < 0 ? 0.1 : 0)); at(g, q[0] + d * burst2 * 90 + d * 150 * f, q[1] + s.talk * d * 4 * Math.sin(t * 11) - burst2 * 40 - 130 * f + 900 * f * f, d * burst2 * 0.5 + d * (0.24 * p.split + 2.6 * f), 1, () => side(g, t, s, says, d, look, shut, bare || p.fall > 0 || p.split > 0.3)); }
        if (BT.Doodles && p.fall <= 0 && burst2 < 0.4) BT.Doodles.draw(g, t, { eyes: [[-52 + p.l[0], 2 + p.l[1], 27], [52 + p.r[0], 2 + p.r[1], 27]], mouth: [(p.l[0] + p.r[0]) / 2, 80 + (p.l[1] + p.r[1]) / 2, 50], chin: [0, 152], brow: [0, -64, 60], k: 1.25, only: UNDER });
      });
    }
    const h = k.hat, fly = dark ? 1 : clamp(e * 2.4); if (fly < 1) at(g, h[0] + away[0], h[1] - fly * 260 + away[1], h[2] + fly * 1.2 + away[2], 1, () => { P.crown.draw(g, C.ink, C.ink); P.gleam.fill(g, C.deep); P.band.fill(g, C.deep); P.brim.draw(g, C.ink, C.ink); P.rim.fill(g, C.hot); at(g, 128, -112, k.ticket - h[2], 1, () => { line(g, [[0, 0, 2], [0, 26, 2]], C.pale); g.translate(0, 38); g.rotate(0.06); P.ticket.draw(g); }); if (BT.Doodles && fly < 0.05) BT.Doodles.draw(g, t, { eyes: [[-h[0], 2 - h[1], 27]], mouth: [-h[0], 80 - h[1], 50], chin: [-h[0], 152 - h[1]], brow: [-h[0], -64 - h[1], 60], top: [0, -104, 92, 52], k: 1.25, only: OVER }); });
    if (p.sweat > 0.15) for (let i = 0; i < 5; i++) { const d = i % 2 ? 1 : -1, u1 = (t * 1.5 + i * 0.37) % 1; F.drop(g, d * (112 + u1 * 70), -40 - i * 10 - u1 * 30 + u1 * u1 * 96, (9 - i * 0.6) * p.sweat * (1 - u1 * 0.5), d > 0 ? 0.7 + u1 * 0.9 : Math.PI - 0.7 - u1 * 0.9, C.accent, C.ink); }
    if (p.bead > 0.1) { const u1 = (t * 0.42) % 1; F.drop(g, (dark ? 104 : 96) - 10 * Math.sin(u1 * 3), lerp(-60, 74, u1 * u1), 10 * p.bead * Math.min(1, u1 * 5), Math.PI / 2 - 0.1, dark ? C.hot : C.accent, C.ink); }
    if (p.tear > 0.1 && !dark && !bare) for (const j of [0, 0.5]) { const u1 = (t * 0.55 + j) % 1; F.drop(g, 60 + p.r[0] + u1 * 6, 40 + p.r[1] + u1 * u1 * 120, 9 * p.tear * Math.min(1, u1 * 5), Math.PI / 2, C.accent, C.ink); }
    g.restore();
    if (p.veil > 0.02) { limb(g, t, 1, k, 3, s); onStage(g, () => veil(g, t, k, p.veil)); }
    if (k.away < 0.97) at(g, 0, -430 * k.away * k.away, 0, 1, () => puppets(g, t, k.away > 0.02 ? 1 : k.work, k.away > 0.02 ? [140, 158, 200, 218].map((x) => [x, -400]) : [-24, -8, 10, 26].map((x) => [P.tips[1][0] + x, P.tips[1][1] - Math.abs(x) * 0.4])));
    if (p.peek > 0.02) peekaboo(g, t, p.peek, hx, hy, dark); else { if (k.grip < 0.5) limb(g, t, -1, k, 2, s); if (p.veil > 0.02) glove(g, k.H[0], k.H[1], k.w, 1.12, 2 * p.fr.front - 1, p.fr, SATIN); else if (p.over < 0.5) limb(g, t, 1, k, 2, s); }
    g.restore();
    if (p.down > 0) finale(g, t, p.down, s.moodT + 0.5);
  }
  const UNDER = ['glasses', 'moustache', 'tooth', 'pox', 'cross'], OVER = ['horns'];      // the hat sits between them

  /* his arm. part 1: the upper arm, behind him. part 2: from the elbow to the fingertips. part 3: the same without the hand, for when there is a cape to go in between */
  function limb(g, t, d, k, part, s) {
    const S = d > 0 ? k.S : k.LS, E = d > 0 ? k.E : k.LE, H = d > 0 ? k.H : k.LH, w = d > 0 ? k.w : k.wl, f = d > 0 ? k.p.fr : k.fl, z = 1.12, sh = TAIL.shade, ink = { ink: TAIL.ink, w: TAIL.w, sx: Math.cos(sh), sy: Math.sin(sh) };
    if (part === 1) { if (k.p.peek > 0.5) return; const up = hull([[...S, 66], [...to(S, E, 0.55), 62], [...E, 58]], { step: 8, start: 1 }); rind(g, up, ink, 0.02, 0.3); flesh(g, up, C.ink); return; }
    const L = Math.hypot(H[0] - E[0], H[1] - E[1]) || 1, low = hull([[...E, 58], [...to(E, H, 0.5), 54], [...to(E, H, Math.max(0.5, 1 - 16 / L)), 45]], { step: 8, start: 1, end: 0.2 }), cuffed = () => cuff(g, E, H, L, d), a = Math.atan2(H[0] - E[0], E[1] - H[1]); let bend = Math.abs(w - a) % TAU; if (bend > Math.PI) bend = TAU - bend;
    rind(g, low, ink, 0.02, 0.2, 0.95); flesh(g, low, C.ink); const glv = k.p.fall > 0 ? LEFTOVER : SATIN, live = d > 0 && k.work > 0.3 ? { ...f, u: f.u.map((v, i) => v + 0.16 * k.work * Math.sin(t * 6.5 + i * 1.7)) } : f, o = { limp: d > 0 ? 0 : 0.1 };
    const bent = bend > 1.35; if (bent) o.bent = 1; const paw = () => { wrist(g, E, H, w, z, glv, bent); if (d > 0 && k.p.card > 0.4) at(g, H[0] - 62, H[1] - 124, -0.08 + Math.sin(t * 2) * 0.03, outBack(clamp((k.p.card - 0.4) / 0.6)) * 1.06, () => P.prompt.draw(g)); if (k.stick) { if (d < 0 || !k.stick.gone) o.prop = stickOf(g, t, s, k, d, H, w, z); else { tossed(g, t, s, k); } } glove(g, H[0], H[1], w, z, d * (2 * f.front - 1), live, glv, o); };
    if (part === 3) { wrist(g, E, H, w, z, glv, bent); cuffed(); return; } if (!bent) { paw(); cuffed(); } else { cuffed(); paw(); }
    if (d < 0 && !k.dark && k.grip > 0.4 && k.p.fall <= 0) { const n = d * (2 * f.front - 1), lx = -6 * n * z, ly = -72 * z; at(g, H[0] + lx * Math.cos(w) - ly * Math.sin(w), H[1] + lx * Math.sin(w) + ly * Math.cos(w), w * 0.4, 1, () => { P.gem.draw(g, C.accent, C.ink); line(g, [[-5, -2, 0.6], [0, -7, 2.4], [2, -8, 0.6]], C.pale); }); }      // the ring goes over the glove, obviously
  }
  function cuff(g, E, H, L, d) {
    const a = to(E, H, 1 - 40 / L), b = to(E, H, 1 - 7 / L), q = hull([[...a, 47], [...b, 54]], { step: 6, end: 0 }), n = [(H[1] - E[1]) / L, -(H[0] - E[0]) / L]; rind(g, q, { ink: C.ink, w: [2, 5], sx: 0.36, sy: -0.93 }); flesh(g, q, C.pale);
    for (const [c, h, w] of [[a, 24, 3], [b, 27.5, 3.6]]) line(g, [[c[0] + n[0] * h, c[1] + n[1] * h, w * 0.7], [c[0] - n[1] * -3, c[1] + n[0] * -3, w], [c[0] - n[0] * h, c[1] - n[1] * h, w * 0.7]], C.ink); const m = to(a, b, 0.5); dot(g, m[0] + n[0] * 11 * d, m[1] + n[1] * 11 * d, 6.6, 6.6, C.ink); dot(g, m[0] + n[0] * 11 * d, m[1] + n[1] * 11 * d, 4.4, 4.4, C.accent);
  }
  /* half a face on a stick. It is painted before the hand; what comes back is the stick, for inside the fist */
  function stickOf(g, t, s, k, d, H, w, z) {
    const a = d > 0 ? k.tr : k.tl, cx = H[0] + Math.sin(w) * 40 * z, cy = H[1] - Math.cos(w) * 40 * z, x = cx + Math.sin(a) * 116, y = cy - Math.cos(a) * 116, chat = k.stick.chat * Math.abs(Math.sin(t * (d < 0 ? 9 : 5.2) + d)), scared = k.stick.chat === 0;
    const rod = (up) => { line(g, [[Math.sin(a) * -44, Math.cos(a) * 44, 8], [Math.sin(a) * up, Math.cos(a) * -up, 8]], C.ink); line(g, [[Math.sin(a) * -42, Math.cos(a) * 42, 3.6], [Math.sin(a) * up, Math.cos(a) * -up, 3.6]], C.accent); };
    const n = soft(k.took), u = (from, till) => lerp(from, till, n); if (n > 0.6) at(g, cx, cy, 0, 1, () => rod(80));
    at(g, u(k.hx + d * 90, x), u(k.hy - 40, y), u(d * 0.5, a), u(1, 0.56), () => { g.translate(d * u(0, -52), u(0, -16)); side(g, t, s, scared ? { l: [0, 0, 0, 0, -80, 70, 26, -0.6, 12, 26], r: [0, 0, 0, 0, -80, 70, 26, -0.6, 14, 30], pupil: 0.18, grit: 0 } : { l: [0, 0, 8, 2, -66, -22, 10, -0.2, -52, 20 + chat * 20], r: [0, 0, 22, -12, -42, 40, 8, -0.8, 34, 10 + chat * 18], pupil: 0.3, grit: 0 }, d, k.sc && k.sc[0] === 'quarrel' ? { x: -d, y: 0 } : P.last, F.blink(t + d, 3.7)); });
    return () => { const f = d < 0 ? -1 : 1; if (n < 0.6) return; g.save(); g.translate(0, -40); g.scale(f / z, 1 / z); g.rotate(-w); rod(22); g.restore(); };
  }
  /* he needs the hand, so she goes up in the air. He catches her. He has always caught her */
  function tossed(g, t, s, k) { const u = k.stick.gone, x = 176 + Math.sin(u * 2.4) * 12, y = -120 - 620 * u + 500 * u * u; at(g, x, y, u * TAU * 1.62, 0.56, () => { line(g, [[0, 60, 13], [0, 290, 13]], C.ink); line(g, [[0, 60, 6], [0, 288, 6]], C.accent); g.translate(-52, -16); side(g, t, s, { l: LAUGH, r: [0, 0, 0, 0, -84, 80, 30, -0.6, 18, 44], pupil: 0.14, grit: 0 }, 1, { x: 0, y: 1 }, 0); }); }

  /* not here. try the matinee. one hand over the other, so that nothing can get out. busy: the other one is out there holding a mask */
  function peekaboo(g, t, k, hx, hy, busy) {
    const v = Stage.view, far = Math.max(400, v.r + 20), j = calm() ? 0 : 1, Y = [-470, -400, -330, -290, -250, -210, -170, -130, -90, -40, 20, 60], gap = (y) => (1 - k) * 330 + 5 + 80 * Math.exp(-Math.pow((y - hy - 2) / 50, 4)) + 3 * Math.sin(t * 29 + y * 0.05) * j;
    for (const d of [-1, 1]) {
      const edge = (e) => Y.map((y) => [hx * 0.5 + d * (gap(y) - e), y]), path = (e) => { g.beginPath(); edge(e).forEach((q) => g.lineTo(q[0], q[1])); g.lineTo(d * far, 60); g.lineTo(d * far, -470); g.closePath(); };
      path(7); g.fillStyle = C.ink; g.fill(); path(0); g.fillStyle = C.deep; g.fill();
      for (let i = 0; i < 6; i++) { const x = (y) => hx * 0.5 + d * (gap(y) * (1 - i * 0.12) + 30 + i * 58), w = 15 + (i * 7) % 9; line(g, [[x(-460), -470, w * 0.5], [x(-210) + d * 8, -210, w], [x(-120), -110, w * 0.7], [x(40) + d * 4, 60, w * 1.6]], C.ink); if (i % 2) line(g, [[x(-460) - d * 14, -470, 0.6], [x(-210) - d * 9, -200, 3.6], [x(40) - d * 14, 50, 1]], C.hot); }
      line(g, edge(-3).map((q) => [q[0], q[1], 6]), C.accent);
    }
    if (k > 0.6) for (const [d, y] of busy ? [[1, -92]] : [[-1, -118], [1, -72]]) {
      const x0 = hx * 0.5, sh = { ink: C.ink, w: SATIN.w, sx: Math.cos(SATIN.shade), sy: Math.sin(SATIN.shade) }; g.save(); g.beginPath(); g.rect(d < 0 ? x0 - 200 : x0 - 1, y - 60, 201, 120); g.clip();
      for (let i = 0; i < 4; i++) { const yy = y - 26 + i * 16.5 + swing(t, 31 + d, 1) * j, l = [30, 36, 34, 27][i], q = hull([[x0 - d * 12, yy, 18], [x0 + d * l * 0.5, yy - 2 + i, 18.5], [x0 + d * l, yy + (i - 1.5) * 1.6, 14]], { step: 4 }); rind(g, q, sh); flesh(g, q, C.hot); line(g, [[x0 + d * l * 0.42, yy - 6, 0.5], [x0 + d * (l * 0.42 + 2), yy, 2.2], [x0 + d * l * 0.42, yy + 6, 0.5]], C.ink); line(g, [[x0 + d * l * 0.6, yy - 4, 0.4], [x0 + d * l * 0.82, yy - 4, 2], [x0 + d * l * 0.98, yy - 2, 0.4]], C.pale); }
      g.restore();
    }
  }
  /* across the face, up to the eyes. he has been waiting all day to do this */
  function veil(g, t, k, v) {
    const hx = k.H[0], hy = k.H[1] - 6, w = Math.sin(t * 1.4) * 6, far = Math.max(330, Stage.view.r + 20), low = (1 - v) * 260, Q = [[far, 60], [far - 12, -170 + low], [250, -146 + w + low * 0.8], [158, -104 + w + low * 0.4], [hx - 46, hy - 14], [hx - 100, hy + 34], [hx - 122, 60]];
    const path = (e) => { g.beginPath(); g.moveTo(Q[0][0], Q[0][1]); g.lineTo(Q[1][0], Q[1][1] - e); g.bezierCurveTo(Q[2][0], Q[2][1] - e, Q[3][0], Q[3][1] - e, Q[4][0], Q[4][1] - e); g.bezierCurveTo(Q[5][0] - e, Q[5][1] - 40, Q[5][0] - e, Q[5][1], Q[6][0] - e, Q[6][1]); g.closePath(); };
    path(7); g.fillStyle = C.ink; g.fill(); path(0); g.fillStyle = C.deep; g.fill();
    for (let i = 0; i < 5; i++) { const u = (i + 0.3) / 5, x = lerp(hx - 30, 292, u), y = lerp(hy + 10, -136 + low, u); line(g, [[x, y, 0.8], [x - 6 + u * 10, lerp(y, 50, 0.5), 11 + (i % 3) * 5], [x - 20 + u * 30, 58, 24 + (i % 2) * 12]], C.ink); }
    for (const u of [0.1, 0.52]) { const x = lerp(hx - 60, 260, u); line(g, [[x, hy + 30, 0.6], [x - 6, -20, 3.4], [x - 10, 40, 1]], C.hot); }
    line(g, [[far - 12, -171 + low, 4], [250, -148 + w + low * 0.8, 5], [146, -110 + w + low * 0.4, 5], [hx - 44, hy - 15, 5], [hx - 86, hy + 4, 3]], C.accent);
  }
  function buildDemon() {
    const m = (s) => [s, mirror(s)];
    P.horn = m('-46,-92! -84,-84 -112,-104 -140,-146 -146,-196 -122,-244! -176,-206 -194,-140 -170,-80 -122,-44 -84,-46!').map((q) => form(q, { w: [2.4, 7], shade: -1.2, rough: 0.8 })); P.hornLn = all(m('-92,-50,2 -88,-70,7 -98,-90,2 ').concat(m('-124,-58,2 -122,-86,8 -130,-112,2'), m('-156,-84,2 -150,-116,8 -146,-142,2'), m('-180,-124,2 -166,-150,7 -150,-172,2'), m('-184,-168,1.6 -166,-186,5 -146,-200,1')), brush, { rough: 0.5 });
    P.devil = form('0,-104! -30,-124 -74,-116 -112,-84 -128,-30 -120,22! -146,34 -124,60! -140,80 -112,92! -98,120 -60,154 -22,146 0,170! 22,146 60,154 98,120 112,92! 140,80 124,60! 146,34 120,22! 128,-30 112,-84 74,-116 30,-124', { w: [2.6, 7], shade: -1.2, rough: 0.8 });
    P.devilSh = blot('-150,-150! 150,-150! 140,10! 118,-30 96,-50! 84,-68 60,-62 40,-44! 30,-70 14,-50 0,-20! -14,-50 -30,-70 -40,-44! -60,-62 -84,-68 -96,-50! -118,-30 -140,10!', { rough: 1.2 }); P.devilFe = feather('-112,-34 -96,-50 -84,-68 -60,-62 -40,-44 -14,-50 0,-20 14,-50 40,-44 60,-62 84,-68 96,-50 112,-34', { n: 26, len: [6, 20], w: 6, dir: 1.57, flat: 1 });
    P.snout = form('-10,-20! -14,10 -34,24 -42,42 -28,52 -12,46! 0,54 12,46! 28,52 42,42 34,24 14,10 10,-20!', { w: [2, 5], shade: -1.3, rough: 0.6 }); P.snoutLn = merge(blot('-30,44 -22,36 -14,42! -20,48', { rough: 0.3 }), blot('30,44 22,36 14,42! 20,48', { rough: 0.3 }), all(['-22,14,.8 0,6,4 22,14,.8', '-16,2,.6 0,-5,3 16,2,.6'], brush, { rough: 0.4 }));
    P.whorl = all(m('-104,30,1.6 -92,20,5 -80,28,6 -84,42,5 -96,42,3.4 -94,33,1.6').concat(m('-66,-6,.8 -84,2,4 -104,0,.8'), m('-52,26,.8 -62,44,4.6 -86,56,.8')), brush, { rough: 0.4 });
  }
  const FURY = [0, 0, -20, 18, -44, 34, -6, 0.9, -40, 30];
  /* the mask under the mask. and now and then, the ones under that */
  function demon(g, t, s, p, look, shut, e, sc) {
    const k = sc && sc[0] === 'layers' && !s.calm && e >= 1 ? sc[1] - 0.55 : -1, STEP = [0, 0.34, 0.68, 2.3], n = k < 0 || k > 2.5 ? 0 : k < STEP[1] ? 1 : k < STEP[2] ? 2 : k < STEP[3] ? 3 : 0, since = n ? k - STEP[n - 1] : k >= STEP[3] ? k - STEP[3] : 9;
    const draw = (m) => { if (m === 0) devil(g, t, s, p, look, shut, e); else if (m === 3) homework(g, t, k - STEP[2], 0); else { const q = m === 1 ? { l: LAUGH, r: LAUGH } : { l: WEEP, r: WEEP }; for (const d of [1, -1]) side(g, t, s, { ...p, ...q, pupil: 0.3 }, d, look, 0, false, m === 1 ? C.pale : C.hot); } };
    if (n === 0 && since < 0.2) { homework(g, t, 1.62, 0); const u = Math.min(1, since / 0.1); at(g, 0, -330 * (1 - u * u), 0, since < 0.1 ? 1 : 1.08 - since * 0.4, () => draw(0)); return; }        // back on, quick
    draw(n); if (n && since < 0.16) at(g, since * 700, -since * 2600, since * 5, 1, () => draw(n - 1));
  }
  function devil(g, t, s, p, look, shut, e) {
    const grow = outBack(clamp((e - 0.5) * 2.2)), w = p.rage, L1 = mix(p.l, FURY, w), R1 = mix(p.r, FURY, w), gape = (p.l[9] + p.r[9]) / 2, wide = Math.max(0, gape - 40) * 1.1 + s.talk * 12, jaw = (x, y, o) => { o[0] = x; o[1] = y + wide * smooth(70, 160, y); }, heat = 1 + 0.012 * Math.sin(t * 9);
    P.horn.forEach((h, i) => at(g, 0, 0, (i ? 1 : -1) * Math.sin(t * 1.6) * 0.012, grow * heat, () => h.draw(g, C.pale, C.ink))); at(g, 0, 0, 0, grow * heat, () => P.hornLn.fill(g, C.ink));
    P.devil.draw(g, C.accent, C.ink, jaw); P.devil.within(g, () => { P.devilSh.fill(g, C.ink); P.devilFe.fill(g, C.ink); }, jaw); P.whorl.fill(g, C.deep);
    for (const [d, q] of [[-1, L1], [1, R1]]) {
      const z = [0, 0, q[2], q[3], q[4], q[5]]; hole(g, d, z); g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill(); g.save(); hole(g, d, z); g.clip();
      if (shut < 0.6 && !(p.fall > 0)) { const x = d * 52, r = 24, pr = r * Math.min(0.24, p.pupil), lx = lerp(look.x, d * -1.05, p.cross || 0), ly = lerp(look.y, 0.35, p.cross || 0); dot(g, x + lx * 8, 2 + ly * 6, r, r, C.pale); dot(g, x + lx * 18, 2 + ly * 13, pr + 6, pr + 6, C.deep); dot(g, x + lx * 18, 2 + ly * 13, pr, pr, C.ink); } g.restore();
      const a = q[7], b = q[6], f = (x, y) => [d * x, y - b + (x - 52) * a * -0.4]; for (const [j, c] of [[4, C.ink], [0, C.hot]]) line(g, [[...f(4, -10), 4 + j], [...f(26, -28), 13 + j], [...f(56, -46), 17 + j], [...f(92, -62), 12 + j], [...f(120, -86), 3 + j]], c);       // eyebrows on fire
      line(g, [[...f(60, -52), 8], [...f(76, -78 - Math.sin(t * 9 + d) * 5), 5], [...f(82, -98 - Math.sin(t * 7 + d) * 7), 0.6]], C.hot);
    }
    // the grin goes all the way round
    const cy = (L1[8] + R1[8]) / 2, open = Math.max(p.cross ? 8 : 20, gape * 0.95) + s.talk * 18 * Math.abs(Math.sin(t * 11)), y = 78, X = lerp(100, 40, p.cross || 0), yl = y + L1[8] * 0.5, yr = y + R1[8] * 0.5, up = y + 14 - cy * 0.3, low = y + 24 + open * 1.15 - cy * 0.3;
    const path = () => { g.beginPath(); g.moveTo(-X, yl); g.quadraticCurveTo(0, up * 2 - (yl + yr) / 2, X, yr); g.quadraticCurveTo(X * 0.62, low, 0, low); g.quadraticCurveTo(-X * 0.62, low, -X, yl); g.closePath(); };
    path(); g.lineWidth = 9; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill(); g.save(); path(); g.clip(); if (open > 34) dot(g, 0, low + 4, 48, open * 0.5, C.deep);
    for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, v = 1 - u, tx = lerp(-X, X, u), ty = v * v * yl + 2 * v * u * (up * 2 - (yl + yr) / 2) + u * u * yr, by = lerp(yl * v + yr * u, low, Math.pow(4 * u * v, 0.6)), room = by - ty, fang = i === 2 || i === 6, h = fang ? room * 0.86 : room * 0.46, w2 = X * 0.2; poly(g, fang ? [[tx - w2 * 0.5, ty - 4], [tx + w2 * 0.5, ty - 4], [tx + 1, ty + h]] : [[tx - w2 * 0.46, ty - 4], [tx + w2 * 0.46, ty - 4], [tx + w2 * 0.4, ty + h], [tx - w2 * 0.4, ty + h]], C.pale); const low2 = i === 1 || i === 7 || i === 4; if (!fang) poly(g, low2 && i !== 4 ? [[tx - w2 * 0.5, by + 4], [tx + w2 * 0.5, by + 4], [tx, by - room * 0.9]] : [[tx - w2 * 0.44, by + 4], [tx + w2 * 0.44, by + 4], [tx + w2 * 0.36, by - room * 0.4], [tx - w2 * 0.36, by - room * 0.4]], C.pale); }
    g.restore(); P.snout.draw(g, C.accent, C.ink); P.snoutLn.fill(g, C.ink);
    if (BT.Doodles && p.fall <= 0) BT.Doodles.draw(g, t, { eyes: [[-52, 2, 28], [52, 2, 28]], mouth: [0, 74, 66], chin: [0, 172 + wide], brow: [0, -62, 60], top: [0, -92, 86, 52], k: 1.3 });
    if (p.tear > 0.8 && w < 0.5) for (const j of [0, 0.5]) { const u = (t * 0.55 + j) % 1; F.drop(g, 74, 30 + u * u * 120, 9 * Math.min(1, u * 5), Math.PI / 2, C.hot, C.ink); }
  }
  /* she has a test tomorrow. u: how long she has been sitting there uncovered, she looks up after a while. gone: seconds since the mask fell for good */
  function homework(g, t, u, gone = 0) {
    const seen2 = u > 0.75, shy = gone > 1.5, look = !seen2 ? { x: 0.1 + 0.3 * Math.sin(t * 5), y: 0.9 } : gone > 0.62 && gone < 1.05 ? { x: gone < 0.84 ? -1 : 1, y: 0.1 } : { x: 0, y: 0.05 }, lids = gone > 1.06 && gone < 1.2 ? 0 : 1;
    at(g, 0, 8 + (seen2 ? -4 : 6), seen2 ? 0 : 0.1, 1.12, () => {
      face(g, { open: seen2 ? [1.2 * lids, 1.2 * lids] : [0.5, 0.5], sq: shy ? [0.3, 0.3] : [0, 0], slant: [0, 0], iris: seen2 ? 0.5 : 1, wince: 0, look, brow: seen2 ? [[18, shy ? -0.6 : -0.2], [18, shy ? -0.6 : -0.2]] : [[0, 0.1], [0, 0.1]], mouth: shy ? { w: 22, l: -4, r: -8, top: 1, open: 8, lip: 6, skew: 0, tooth: 7, grit: 1 } : seen2 ? { w: 11, l: 1, r: 1, top: -3, open: 13, lip: 6, skew: 0, tooth: 0 } : { w: 16, l: 4, r: 2, top: 0, open: 2, lip: 6, skew: 0.3, tooth: 0 }, cry: 0, smudge: 0 }, C.ink, C.pale, false);
      g.lineWidth = 5; g.strokeStyle = C.deep; for (const x of [-42, 43]) { g.beginPath(); g.arc(x, seen2 ? 14 : 22, 37, 0, TAU); g.stroke(); } line(g, [[-6, 14, 4], [0, 9, 5], [7, 14, 4]], C.deep);
      for (const i of [0, 1]) { T.swag[i].fill(g, C.ink); T.hair[i].fill(g, C.pale); } line(g, [[52, -66, 9], [118, -104, 9]], C.ink); line(g, [[54, -67, 5], [116, -103, 5]], C.accent); line(g, [[112, -101, 6], [122, -107, 6]], C.hot);        // pencil
      if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-42, 14, 30], [43, 14, 30]], mouth: [1, 66, 26], chin: [0, 110], brow: [0, -40, 48], top: [0, -84, 76, 54] });        // it went right through
    });
  }
  /* it comes down like a verdict. then a hand finds the gap */
  function finale(g, t, k, mt) {
    const y = lerp(-960, 0, k * k) + (k >= 1 ? Math.abs(Math.sin(Math.min(1, (mt - 3.65) * 2.6) * Math.PI)) * -16 : 0), sway = k >= 1 ? Math.exp(-(mt - 3.65) * 1.6) * Math.sin((mt - 3.65) * 9) * 14 : 0;
    g.fillStyle = C.deep; g.fillRect(-500, y - 900, 1000, 900 + 40);
    for (let i = 0; i < 15; i++) { const x = -430 + i * 62 + sway * 0.4, w = 16 + (i * 7) % 13, z = Math.sin(t * 1.2 + i) * 2 + sway; line(g, [[x, y - 470, w * 0.6], [x + z * 0.5, y - 220, w], [x + z, y + 40, w * 1.6]], C.ink); if (i % 3 === 1) line(g, [[x + 24, y - 470, 0.6], [x + 25 + z * 0.5, y - 200, 3.6], [x + 24 + z, y + 30, 1]], C.hot); }
    for (let i = 0; i < 34; i++) line(g, [[-420 + i * 26, y + 18, 5], [-419 + i * 26 + sway * 0.3, y + 36, 6]], C.accent);
    const h = smooth(4.4, 4.8, mt) * (1 - smooth(7.4, 7.8, mt)); if (h > 0) { const yy = -150 + (1 - h) * 60, wv = Math.sin(mt * 6.4) * 0.34 * (mt > 5 ? 1 : 0), E = [20, 60], H = [28, yy + 14]; poly(g, [[16, -470], [30, -240], [74 * h, -140], [84 * h, -40], [90 * h, 40], [-46 * h, 40], [-40 * h, -40], [-20 * h, -140], [8, -260]], C.ink); const q = hull([[...E, 58], [...to(E, H, 0.5), 52], [...to(E, H, 0.9), 45]], { step: 8, end: 0.2 }); rind(g, q, { ink: C.hot, w: TAIL.w, sx: 0.45, sy: 0.9 }); flesh(g, q, C.ink); wrist(g, E, H, wv, 1.1, LEFTOVER); glove(g, H[0], H[1], wv, 1.1, 1, HAND.palm, LEFTOVER, { limp: wv * 2 }); cuff(g, E, H, Math.hypot(H[0] - E[0], H[1] - E[1]) || 1, 1); }
  }
  /* he has hold of the corner of the page, the way you hold a tablecloth */
  function bossHand(g, t, s) {
    const k = perform(s, t); g.save(); g.translate(0, k.p.sink);
    if (k.grip >= 0.5 && k.up < 0.985) { g.save(); if (k.up > 0.4) above(g, edgeOf()); limb(g, t, -1, k, 2, s); g.restore(); }
    if (k.p.over >= 0.5) limb(g, t, 1, k, 2, s); g.restore();
  }

  /* ================================================================ CURTAIN  (page space)
     The cape goes across the whole page once, and lies there for a moment. Whatever stood under one of his lights turns round underneath it. When he pulls it
     away, that is somebody else. Seconds from the start of the attack mood, so his arm and the cloth agree. */
  const SWISH = { dur: 1.42, throws: 0.29, covers: 0.12, turns: 0.45, still: 0.63, leaves: 0.68, clears: 0.13, from: 330, to: -470 };
  const passes = (x) => SWISH.leaves + SWISH.clears * clamp((SWISH.from - x) / (SWISH.from - SWISH.to));        // when the trailing edge goes by
  const lime = () => (inWorld ? C.accent : PAPER), black = () => (inWorld ? C.ink : INK);

  /* a little two-faced mask on a coin's edge. turn: 0 laughs, half a turn on it weeps */
  function coin(g, x, y, r, turn, rot = 0) {
    const c = Math.cos(turn * Math.PI), glad = c > 0, w = Math.max(0.08, Math.abs(c)), k = r / 40, ink = black(), fill = glad ? (inWorld ? C.pale : PAPER) : inWorld ? C.hot : PAPER, b = BT.Ink.boil;
    at(g, x, y, rot, k * w, () => {
      const trace = (e) => { g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, q = 1 + 0.02 * F.hash(i * 3 + b); g.lineTo(Math.cos(a) * (34 + e) * q, (Math.sin(a) * (Math.sin(a) > 0 ? 45 : 36) + e * Math.sin(a)) * q); } g.closePath(); g.fill(); };
      g.fillStyle = ink; trace(5); g.fillStyle = fill; trace(0); g.fillStyle = ink;
      for (const d of [-1, 1]) { g.beginPath(); if (glad) { g.moveTo(d * 24, -2); g.quadraticCurveTo(d * 14, -24, d * 5, -3); g.quadraticCurveTo(d * 14, -11, d * 24, -2); } else { g.moveTo(d * 25, 1); g.quadraticCurveTo(d * 16, -14, d * 5, -11); g.quadraticCurveTo(d * 8, 6, d * 25, 1); } g.fill(); }
      g.beginPath(); if (glad) { g.moveTo(-21, 8); g.quadraticCurveTo(0, 18, 21, 8); g.quadraticCurveTo(14, 36, 0, 36); g.quadraticCurveTo(-14, 36, -21, 8); } else { g.moveTo(-19, 32); g.quadraticCurveTo(-12, 10, 0, 10); g.quadraticCurveTo(12, 10, 19, 32); g.quadraticCurveTo(0, 20, -19, 32); } g.fill();
      if (!glad) { g.fillStyle = inWorld ? C.accent : INK; g.beginPath(); g.ellipse(17, 10, 3.6, 6, 0, 0, TAU); g.fill(); }
    }, k);
  }
  /* two arrows chasing each other: one of yours, one of his */
  function swap(g, x, y, r, a, w) {
    for (const [pass, extra] of [[0, 5], [1, 0]]) for (const [i, col] of [[0, BLUE], [1, RED]]) {
      const q = a + i * Math.PI, e = q + 2.25; g.lineCap = 'butt'; g.lineWidth = w + extra; g.strokeStyle = pass ? col : black(); g.beginPath(); g.arc(x, y, r, q, e); g.stroke();
      const h = w * 1.5 + extra * 0.8; g.fillStyle = pass ? col : black(); g.beginPath(); for (const [u, v] of [[-h, 0], [h, 0], [0, h * 1.7]]) { const px = r + u, py = v - (pass ? 0 : extra * 0.3); g.lineTo(x + Math.cos(e) * px - Math.sin(e) * py, y + Math.sin(e) * px + Math.cos(e) * py); } g.fill();
    }
  }
  /* spot: a ragged ring of light with a hole in it, so that the mark stays readable */
  function spot(g, x, y, r, w, sd) { for (const [e, c] of [[4, black()], [0, lime()]]) { g.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, q = r + w + e + 3 * F.hash((i % 26) * 7 + sd); i ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } for (let i = 26; i >= 0; i--) { const a = i / 26 * TAU, q = r - e; i === 26 ? g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fillStyle = c; g.fill('evenodd'); } }
  /* a string from one of his fingertips to a square, taut */
  function string(g, t, c, i, tug) {
    const n = c.x > 0 ? 1 : 0, h = P && P.tips ? P.tips[n] : [n ? 180 : -180, -250], q = Stage.sceneToScreen(h[0] + (i % 3 - 1) * 14, h[1]), a = Stage.screenToPage(q.x, q.y), top = -Stage.view.pageH / 2, y1 = c.y - c.size * 0.5 + tug, k = clamp((top - 6 - a.y) / (y1 - a.y)), x0 = lerp(a.x, c.x, k), y0 = lerp(a.y, y1, k), v = Math.sin(t * 40 + i) * 1.6;
    line(g, [[a.x, a.y, 2], [x0, y0, 2]], inWorld ? C.pale : INK); line(g, [[x0, y0, 2], [(x0 + c.x) / 2 + v, (y0 + y1) / 2, 2], [c.x, y1, 2]], black()); dot(g, c.x, y1, 4, 4, black());
  }
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1;
    a.cells.forEach((c, i) => {
      const z = c.size, beat = 0.5 + 0.5 * Math.sin(t * (near ? 8 : 3) + i * 1.4), tug = near ? -Math.pow(Math.max(0, Math.sin(t * 5 + i * 2)), 6) * 5 : 0;
      spot(g, c.x, c.y + tug * 0.4, z * 0.52, z * (near ? 0.055 + beat * 0.035 : 0.035), i * 9 + (near ? Math.floor(t * 9) : 1));
      swap(g, c.x, c.y + tug, z * 0.455, t * (near ? 3.2 : 1) + i, near ? z * 0.056 : z * 0.042);
      string(g, t, c, i, tug);
      coin(g, c.x + z * 0.34, c.y - z * 0.4 + tug, z * (near ? 0.2 : 0.15), t * (near ? 1.6 : 0.7) + i * 0.4, 0.14);
    });
  }
  /* his right hand, in scene space: back for the cape, across in two frames, hold, and away with it. home again below his chin */
  const CAST = {
    hand: (u) => track(u, [[0, [184, -292]], [0.18, [222, -262]], [0.28, [232, -244]], [0.37, [-146, -36], 1], [0.62, [-150, -38]], [0.68, [-140, -42]], [0.8, [-250, -96], 1], [0.92, [-196, -70]], [1.1, [40, -34]], [1.38, [186, -170]]]),
    wrist: (u) => track(u, [[0, 3.383], [0.18, 0.5], [0.28, 0.66], [0.37, -1.8, 1], [0.68, -1.74], [0.8, -1.2, 1], [1.1, -0.9], [1.38, 0.1]]),
  };
  const attack = {
    dur: SWISH.dur, hit: 0.8 / SWISH.dur,
    draw(g, p, a) {
      const t = p * SWISH.dur, h = Stage.view.pageH / 2, tick = Math.floor(t * 20), ink = black(); if (!a.cells.length) return;
      if (t < SWISH.throws + SWISH.covers) a.cells.forEach((c, i) => { const k = clamp(t / SWISH.throws); spot(g, c.x, c.y, c.size * 0.52, c.size * lerp(0.05, 0.13, k), tick + i); swap(g, c.x, c.y, c.size * 0.455, t * lerp(3, 16, k), c.size * 0.056); if (t < 0.22) string(g, t, c, i, -k * 6); });
      a.cells.forEach((c, i) => {                                    // the reveal. a square he has taken weeps, one he has given away laughs
        const u = t - passes(c.x); if (u < 0) return; const z = c.size, die = clamp((t - SWISH.dur + 0.18) / 0.18), pop = u < 0.06 ? lerp(0.4, 1.3, u / 0.06) : lerp(1.3, 1, clamp((u - 0.06) / 0.14)), k = pop * (1 - die * die), sd = a.seed * 7 + i * 31;
        if (u < 0.3) { const q = u / 0.3; for (let j = 0; j < 12; j++) { const b = j / 12 * TAU + F.hash(sd + j) * 0.2, r0 = z * lerp(0.5, 1.05, q), r1 = r0 + z * 0.55 * (1 - q); line(g, [[c.x + Math.cos(b) * r0, c.y + Math.sin(b) * r0, 0.6], [c.x + Math.cos(b) * (r0 + r1) / 2, c.y + Math.sin(b) * (r0 + r1) / 2, 9 * (1 - q)], [c.x + Math.cos(b) * r1, c.y + Math.sin(b) * r1, 0.6]], ink); } }
        burst(g, c.x, c.y, z * 0.72 * k, 14, ink, sd); burst(g, c.x, c.y, z * 0.62 * k, 14, lime(), sd); coin(g, c.x, c.y, z * 0.42 * k, (c.mark === 'X' ? 5 : 4) * (1 - Math.pow(1 - clamp(u / 0.34), 2.4)), Math.sin(u * 14) * 0.18 * Math.exp(-u * 5));
        confetti(g, c, u, sd);
      });
      if (t > SWISH.throws && t < SWISH.leaves + SWISH.clears + 0.02) {
        sheet(g, t, h); a.cells.forEach((c, i) => { if (t < passes(c.x)) twistUnder(g, c, t - SWISH.throws - SWISH.covers * 0.9 - i * 0.02, t); });
        if (inWorld && P && P.k && P.k.p.over >= 0.5) { g.save(); Stage.scene(g); limb(g, t, 1, P.k, 2, { talk: 0, mood: 'attack', moodT: t }); g.restore(); }        // the fist that holds it is on top of the cloth
      }
    },
  };
  /* something is turning round under there, on exactly this square */
  function twistUnder(g, c, u, t) {
    if (u < 0) return; const z = c.size, grow = u < 0.05 ? lerp(0.3, 1.2, u / 0.05) : lerp(1.2, 1, clamp((u - 0.05) / 0.08)), k = clamp((t - SWISH.turns) / (SWISH.still - SWISH.turns)), a = 11 * (k * k * (3 - 2 * k)), r = z * 0.47 * grow, push = 1 + 0.07 * Math.sin(k * 24) * (1 - k); 
    at(g, c.x, c.y, 0, 1, () => {
      dot(g, z * 0.05, z * 0.07, r * 1.14, r * 1.12, C.ink); dot(g, 0, 0, r * push, r / push, C.deep); g.save(); g.beginPath(); g.ellipse(0, 0, r * push, r / push, 0, 0, TAU); g.clip();
      for (let i = 0; i < 7; i++) { const b = a + i / 7 * TAU; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(b + 0.7) * r * 0.62, Math.sin(b + 0.7) * r * 0.62, Math.cos(b) * r * 1.1, Math.sin(b) * r * 1.1); g.lineTo(Math.cos(b + 0.4) * r * 1.1, Math.sin(b + 0.4) * r * 1.1); g.quadraticCurveTo(Math.cos(b + 1) * r * 0.62, Math.sin(b + 1) * r * 0.62, 0, 0); g.closePath(); g.fillStyle = C.ink; g.fill(); }
      line(g, [[-r * 0.86, -r * 0.1, 0.6], [-r * 0.6, -r * 0.62, z * 0.07], [r * 0.06, -r * 0.84, 0.8]], C.hot); g.restore(); spot(g, 0, 0, r * 1.02, z * 0.045, Math.floor(t * 20) + c.x);
    });
  }
  function burst(g, x, y, r, n, color, sd) { if (r < 1) return; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i + 0.3 * F.hash(i * 5 + sd)) / (n * 2) * TAU, q = i % 2 ? r * 0.68 : r * (1 + 0.22 * F.hash(i * 11 + sd)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = color; g.fill(); }
  function confetti(g, c, u, sd) {
    const Q = rnd(sd + 3); for (let i = 0; i < 16; i++) { const a = -Math.PI * Q(), v = Q.range(150, 430), life = Q.range(0.45, 0.8), r = Q.range(4, 8) * (1 - u / life), x = c.x + Math.cos(a) * v * u, y = c.y + Math.sin(a) * v * u + 620 * u * u; if (r < 0.6) continue; const col = [C.hot, C.accent, C.deep, BLUE][i % 4]; if (i % 3) at(g, x, y, a + u * 10, 1, () => { g.fillStyle = black(); g.fillRect(-r - 1.6, -r * 0.6 - 1.6, r * 2 + 3.2, r * 1.2 + 3.2); g.fillStyle = col; g.fillRect(-r, -r * 0.6, r * 2, r * 1.2); }); else { starAt(g, x, y, r * 1.7, black(), a + u * 8); starAt(g, x, y, r * 1.2, col, a + u * 8); } }
  }
  /* the whole evening, in crimson, right to left. while it lies still it goes on breathing */
  function sheet(g, t, h) {
    const k = clamp((t - SWISH.throws) / SWISH.covers), lead = lerp(SWISH.from, -262, 1 - Math.pow(1 - k, 1.6)) - 340 * Math.pow(clamp((t - SWISH.leaves) / SWISH.clears), 1.3), tail = lerp(SWISH.from + 40, SWISH.to, clamp((t - SWISH.leaves) / SWISH.clears)), y0 = -h - 74, y1 = h + 80, fast = k < 1 || t > SWISH.leaves ? 1 : 0.22; if (tail - lead < 4) return;
    const edge = (x, y, sd) => x + y * -0.2 + Math.sin(y * 0.021 + t * 26 * fast + sd) * lerp(6, 16, fast), N = 12, L1 = [], T1 = []; for (let i = 0; i <= N; i++) { const y = lerp(y0, y1, i / N); L1.push([edge(lead, y, 0), y]); T1.push([edge(tail, y, 2), y]); }
    const hem = (u) => [lerp(L1[0][0], T1[0][0], u), y0 + 34 * (1 - u) + Math.sin(u * Math.PI) * 14 + Math.sin(u * 17 + t * 15 * fast) * lerp(4, 9, fast) - u * 46], path = (e) => { g.beginPath(); for (let i = 14; i >= 0; i--) { const q = hem(i / 14); g.lineTo(q[0], q[1] - e); } L1.slice(1).forEach(([x, y]) => g.lineTo(x - e, y)); for (let i = 0; i <= 14; i++) { const u = i / 14; g.lineTo(lerp(L1[N][0], T1[N][0], u), y1 + e + Math.abs(Math.sin(u * 21 + t * 18 * fast)) * lerp(12, 24, fast)); } T1.slice(1).reverse().forEach(([x, y]) => g.lineTo(x + e, y)); g.closePath(); };
    path(8); g.fillStyle = C.ink; g.fill(); path(0); g.fillStyle = C.deep; g.fill(); g.save(); path(0); g.clip();
    const wide = tail - lead; for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, X = (y) => lerp(edge(lead, y, 0), edge(tail, y, 2), u) + Math.sin(y * 0.016 + i * 1.7 + t * 20 * fast) * lerp(8, 14, fast), w = Math.min(40, wide / 15) * (0.7 + 0.5 * F.hash(i * 3)); line(g, [[X(y0), y0 - 60, w * 0.7], [X(-h * 0.3), -h * 0.3, w * 1.2], [X(h * 0.4), h * 0.4, w], [X(y1 + 20), y1 + 20, w * 1.6]], C.ink); if (i % 3 === 1) line(g, [[X(y0) + w, y0 - 50, 1], [X(0) + w * 1.4, 0, 6], [X(y1) + w, y1, 1]], C.hot); }
    g.restore(); const E = []; for (let i = 0; i <= 7; i++) { const q = hem(i / 7); E.push([q[0], q[1] + 2, 8]); } line(g, E, C.accent); line(g, L1.filter((q, i) => i % 2 === 0).map(([x, y]) => [x, y, 9]), C.accent);
    if (k < 1 || t > SWISH.leaves + 0.02) for (let i = 0; i < 7; i++) { const y = lerp(-h * 0.9, h * 0.9, i / 6) + 16 * Math.sin(i * 5), x = (k < 1 ? lead : tail) + 60 + 40 * Math.abs(Math.sin(i * 3)); line(g, [[x, y, 0.6], [x + 60, y - 5, 7], [x + 190, y - 12, 0.6]], k < 1 ? C.hot : C.ink); }        // it is quick
  }
  /* the page is a stage: a valance, a row of lamps, and two critics on a nail, one of whom is lying */
  function twist(g, t, a) {
    if (a.x0 === undefined) return; const ink = black(), z = a.size, x1 = a.x0 + z * a.cols, y1 = a.y0 + z * a.rows, n = a.cols * 3, w = (x1 - a.x0) / n, y = a.y0 - 17;
    for (let i = 0; i < n; i++) { const x = a.x0 + i * w, d = 9 + Math.sin(t * 1.8 + i * 0.7) * 1.2; g.beginPath(); g.moveTo(x, y - 1); g.lineTo(x + w, y - 1); g.quadraticCurveTo(x + w, y + d, x + w / 2, y + d); g.quadraticCurveTo(x, y + d, x, y - 1); g.fillStyle = inWorld ? C.deep : i % 2 ? INK : PAPER; g.fill(); g.lineWidth = 2; g.strokeStyle = ink; g.stroke(); if (inWorld) line(g, [[x + w * 0.5, y, 3], [x + w * 0.5, y + d - 2, 0.6]], C.ink); }
    line(g, [[a.x0 - 5, y - 1, 3], [(a.x0 + x1) / 2, y - 1.6, 3.6], [x1 + 5, y - 1, 2.4]], ink);
    for (let i = 0; i < n; i += 2) { const x = a.x0 + (i + 1) * w; g.beginPath(); g.arc(x, y1 + 11, 5, Math.PI, 0); g.closePath(); g.fillStyle = lime(); g.fill(); g.lineWidth = 2; g.strokeStyle = ink; g.stroke(); }
    const lie = Math.floor(t / 2.4) % 2, u = (t % 2.4) < 0.22 ? (t % 2.4) / 0.22 : 1; for (const i of [0, 1]) coin(g, a.x0 - 16, -Stage.view.pageH / 2 + 94 + i * 25, 10.5, (i ? 1 : 0) + (i === lie ? u * 2 : 0), Math.sin(t * 1.7 + i * 2) * 0.14);
  }
  /* "Thea lifts one hand to her face, and lifts the face." what she puts back is his */
  function morphBeat(g, t, p, s) {
    const k = (p - 0.215) / 0.13; if (k < 0 || k > 1.12) return; const u = clamp(k / 0.42), e = u * u, out = clamp((k - 0.86) / 0.26), x = lerp(300, -12, e), y = lerp(-430, -190, e) + out * 60;
    at(g, x, y, lerp(1.5, 0, e) + (k > 0.42 && k < 0.6 ? Math.sin(k * 90) * 0.03 : 0), lerp(0.7, 0.92, e) * (1 - out * out), () => { for (const d of [1, -1]) side(g, t, s, { l: LAUGH, r: WEEP, pupil: 0.16, grit: 0 }, d, { x: 0, y: 0 }, 0); });
    if (k > 0.42 && k < 0.7) { const q = (k - 0.42) / 0.28; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = 130 + q * 120; line(g, [[-12 + Math.cos(a) * r, -190 + Math.sin(a) * r, 0.6], [-12 + Math.cos(a) * (r + 34), -190 + Math.sin(a) * (r + 34), 12 * (1 - q)], [-12 + Math.cos(a) * (r + 80), -190 + Math.sin(a) * (r + 80), 0.6]], i % 2 ? C.accent : C.pale); } }
  }

  /* ================================================================ */
  function build() {
    L = {}; buildParts(); buildHall(); buildThea(); buildStage(); buildPhantom();
    for (const k in L) if (k !== 'late' && k !== 'color') L[k].paint();                // pay for the pictures now, not on the first frame. Those two are asked for when somebody will need them
    [...R.sprites, ...W.sprites, ...P.sprites].forEach((s) => s.bake());
  }
  function free() {
    if (!L) return;
    for (const k in L) L[k].free();
    [...R.sprites, ...R.tinted, ...W.sprites, ...P.sprites].forEach((s) => s.free());
    R = T = W = P = L = S0 = null; wet.t = -9;
  }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.drama = {
    palette: C, build, free,
    classroom, student, studentHand,
    world, boss, bossHand,
    telegraph, attack, twist, morphBeat,
  };
})(window.BT = window.BT || {});

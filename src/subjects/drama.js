/* TIC TAC GO: Drama. Thea, who cries on the side that is in the light, and the Phantom, who is all sides.

     PARTS    what the two of them share: the glove and the arm it sits on, the crack down the middle, the face under it
     ACTING   who moves when: cues, springs, blows
     HALL     the classroom: she brought her own spotlight and her own applause. And the color that gets into it
     THEA     poses, then parts, then draw
     STAGE    the world: an opera house at night, a lime spot that is always a little late, and what is behind the curtain
     PHANTOM  poses and scenes, then parts, then draw
     CURTAIN  telegraph and attack, in page space
   The echo: hair tied back like a curtain, a face split in light and dark that cannot agree with itself, long gloves,
   the back of the hand to the brow, something white round the neck, a card with one word on it, and a spotlight nobody else asked for.
   Two hands each, never more. A hand is on the page or it is in the air (grip 1 .. 0), and it can always be followed to a shoulder. He has a page, a hat,
   a cape and a face to hold on to, and two hands to do it with. That is the joke. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, rnd, noise1, noise2, sample, normals, seed, merge, form, blot, brush, feather, hatch, bristles } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, track, mix, lay, corner, sill } = F, Stage = BT.Stage;
  /* across the page ends the window earlier than any upright phone does: this much closer everything on their other side has to come, 0 .. -34, so that one sees what they hold */
  const tight = () => { const v = Stage.view; return v.side ? Math.max(-34, Math.min(0, (v.flip ? v.r - v.safe.right / v.s * 0.5 : (v.pl - v.cx) / v.s) - 237)) : 0; };
  /* a hand is slapped down on your page. Across the page lies beside them, and the hand comes down on the lower edge of their window: so much higher. low: how deep the fingertips reach upright. They may go a little over the edge */
  const rise = (low) => { const v = Stage.view; return v.side ? low - v.b - v.reach / v.s : 0; };

  const C = { ink: '#140609', deep: '#a50f2d', hot: '#ff8fa0', accent: '#d8f24a', pale: '#faf3e3' };
  const BLUE = '#1729b4', RED = '#d3231b';                            // the two marks, wherever they turn up as actors
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const thin = (q) => { const n = q.length >> 2, o = []; for (let h = 0; h < 2; h++) for (let i = 0; i < n; i++) if (i % 3 === 0 || i === n - 1) { const k = (h * n + i) * 2; o.push(q[k], q[k + 1]); } return new Float32Array(o); };       // a hair needs a third of its points, and there are forty of them in every frame
  const pulls = (list, w) => { const all = merge(...list.map((s) => { const [p, n] = s.split('|'); return bristles(p, { n: +n, w }); })); return new BT.Ink.Shape(() => all.v.map((one) => one.map(thin))); };       // pulls of a nearly dry brush, as one shape: 'x,y,w x,y,w ..|how many hairs'
  const mirror = (s) => s.replace(/(^|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');
  const write = (g, str, x, y, size, color, turn = 0, font = 'Hand') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const poly = (g, pts, color) => { g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.closePath(); g.fillStyle = color; g.fill(); };
  const starAt = (g, x, y, r, color, a = -Math.PI / 2) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = a + i * TAU / 10, d = i % 2 ? r * 0.44 : r; g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } g.closePath(); g.fillStyle = color; g.fill(); };
  const soft = (k) => { k = clamp(k); return k * k * (3 - 2 * k); }, to = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  let R = null, T = null, W = null, P = null, L = null, S0 = null;   // hall, Thea, world, Phantom, layers, shared parts

  /* what moves but does not bend is painted once and stamped, one picture for every color it can have. cel(list, colors, draw(g, color), box, zoom) -> { color: picture }. They go on a list, and are let go with the scene */
  const cel = (list, colors, draw, box, zoom = 1.2) => { const o = { live: draw }; for (const c of colors) list.push(o[c] = F.sprite((g) => draw(g, c), box, { still: true, zoom })); return o; };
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
     along the limb, the way a brush does, and what comes before is not there at all: two edges on top of each other would leave a seam. gone: and there it has given out again */
  function rind(g, H, k, from = -1, till = 0, gone = 9) { g.beginPath(); for (const p of H) { if (p[4] < from || p[4] > gone) continue; const d = clamp((p[2] * k.sx + p[3] * k.sy) * 0.5 + 0.5), v = (from < 0 ? 1 : smooth(from, till, p[4])) * (p[4] > gone - 0.14 ? 1 - smooth(gone - 0.14, gone, p[4]) : 1), w = (k.w[0] + (k.w[1] - k.w[0]) * d * Math.sqrt(d)) * v, e = w < 1.2 ? -1.2 : w; g.lineTo(p[0] + p[2] * e, p[1] + p[3] * e); } g.closePath(); g.fillStyle = k.ink; g.fill(); }
  function flesh(g, H, color, e = 0) { g.beginPath(); for (const p of H) g.lineTo(p[0] + p[2] * e, p[1] + p[3] * e); g.closePath(); g.fillStyle = color; g.fill(); }
  /* everything between two places along a limb, bowed as if it went round it: a cuff, a hem, a bit of skin. u0, u1: shares of its length, so that they stay where they are when the arm gets longer. wide: how far it sticks out */
  function band(g, H, u0, u1, color, wide = 0, bow = 5) {
    const R = F.ruler(H.s, H.N), d0 = u0 * R.all, d1 = u1 * R.all, m = Math.max(1, Math.ceil((d1 - d0) / 6)), put = (d, v, z) => { const [x, y, w, a, b] = R.at(d), h = w * 0.5 * v + Math.sign(v) * wide * Math.abs(v); g.lineTo(x + a * h - b * z, y + b * h + a * z); };
    g.beginPath(); for (let k = 0; k <= m; k++) put(lerp(d0, d1, k / m), 1, 0); for (let v = 0.6; v > -0.9; v -= 0.4) put(d1, v, bow * (1 - v * v)); for (let k = m; k >= 0; k--) put(lerp(d0, d1, k / m), -1, 0); for (let v = -0.6; v < 0.9; v += 0.4) put(d0, v, bow * (1 - v * v)); g.closePath(); g.fillStyle = color; g.fill();
  }

  /* An evening glove. The wrist is at 0,0 and the fingers point up, the thumb on the left. From index to little finger:
     u curl 0 straight .. 1 folded, a the way it points (radians), h how far it bends sideways on the way. k how far it bends at the knuckle halfway, and only there. th [angle, tuck] thumb, lean all of it, front 1 we look into the palm,
     stiff 1 every fingertip is awake, also in a glove that is too long (nobody wears one of those any more: empty tips that hang down looked like hooks) */
  const KN = [[-17, -55, 15], [-5.6, -61, 15.6], [7, -59, 15], [17.6, -51, 13]], LEN = [[27, 18, 14], [30, 20, 15], [28, 19, 14], [20, 14, 11]];
  const PALM = [[0, 19], [-10, 14], [-14, 4], [-16, -4], [-22, -20], [-26, -38], [-24.5, -52], [-17, -60], [-11, -58.5], [-5, -64], [1, -61.5], [7, -62.5], [12.5, -57.5], [18, -56], [24.5, -50], [25.5, -36], [22, -18], [16, -4], [13.5, 4], [9.5, 14]];
  let palm = null;
  function palmOf() {
    if (palm) return palm; const s = sample(PALM.map(([x, y]) => ({ x, y, w: 0, c: false })), true, 5), N = normals(s, true), k = BT.Ink.area(s) > 0 ? 1 : -1; return (palm = s.map((p, i) => [p[0], p[1], N[i][0] * k, N[i][1] * k, clamp((12 - p[1]) / 24)]));
  }
  /* w: which way the fingers point (0 up). f: 1 thumb on the left .. -1 thumb on the right. In between the hand is turning over
     c: {fill, ink, seam, hi, w, shade: where the thick side of the line is, long, fat, tip, gap: how far the darts on the back have to move over to meet the gaps between the fingers, empty: too big, the last joints have nobody in them and hang}
     o: prop(g) something in the fist, card(g) something between the pointer and the middle finger, 0,0 is where they hold it, brim(g) a thing that is there already and has to be painted once more in front of the fingers, limp how far the empty ends swing, bent: it hangs down over its own cuff, so there is a wrist to be seen */
  function glove(g, x, y, w, z, side, p, c, o = {}) {
    const f = side < 0 ? -1 : 1, sh = (c.shade === undefined ? 0.8 : c.shade) - w; g.save(); g.translate(x, y); g.rotate(w); g.scale(z * f * Math.max(0.24, Math.abs(side)), z);
    const L = c.long || 1, fat = c.fat || 1, tip = c.tip || 0.46, k = { ink: c.ink, w: c.w, sx: Math.cos(sh) * f, sy: Math.sin(sh) }, skin = palmOf(), front = p.front > 0.5, laid = !!o.brim, over = [], gap = c.gap || 0, E = c.empty ? { x: Math.sin(w + (o.limp || 0)) * f, y: Math.cos(w + (o.limp || 0)) } : null;
    const D = [3, 2, 1, 0].map((i) => {
      const [kx, ky, w0] = KN[i], u = clamp(p.u[i], -0.12, 1.08), a = (p.lean || 0) + p.a[i], t1 = u * 1.3, t2 = t1 + u * 1.45, X = [kx], Y = [ky], b = p.k ? p.k[i] : 0, A = [a, a + p.h[i] * 0.55 + b, a + p.h[i] * 1.25 + b * 1.1], l = [LEN[i][0] * Math.cos(t1), LEN[i][1] * Math.cos(t2), LEN[i][2] * Math.cos(t2 + u * 0.75)];
      for (let j = 0; j < 3; j++) { X.push(X[j] + Math.sin(A[j]) * l[j] * L); Y.push(Y[j] - Math.cos(A[j]) * l[j] * L); } return { i, w: w0 * fat, u, X, Y, A, a };
    });
    const finger = ({ i, w: v, u, X, Y, A, a }) => {
      const q = [[X[0] - Math.sin(a) * 13, Y[0] + Math.cos(a) * 13, v], [X[0], Y[0], v], [X[1], Y[1], v * 0.94]]; if (front ? laid && u > 0.36 : u > 0.6) return hull(q, { step: 4 });        // from there on it turns away from us
      const s = p.stiff || 0; if (E && u < 0.5 && s < 0.98) {    // the cloth goes on where her finger stops, and wilts
        const dx = Math.sin(A[2]), dy = -Math.cos(A[2]), up = clamp(-(dx * E.x + dy * E.y) * 0.8 + 0.2), d = E.x * -dy + E.y * dx + (i - 1.5) * 0.08 > 0 ? 1 : -1, sx = -dy * d, sy = dx * d, m = 17 * L, e = (n, f1, r, h, X1, Y1) => [lerp(X[2] + dx * lerp(m * n, f1, up) + sx * up * r + E.x * m * h, X1, s), lerp(Y[2] + dy * lerp(m * n, f1, up) + sy * up * r + E.y * m * h, Y1, s)];
        q.push([X[2], Y[2], v * 0.86], [...e(0.6, 6, 8, 0, lerp(X[2], X[3], 0.5), lerp(Y[2], Y[3], 0.5)), v * lerp(0.8, 0.68, s)], [...e(1.3, 1, 15, 0.8, X[3], Y[3]), v * 0.5]);
      } else q.push([X[2], Y[2], v * 0.78], [X[3], Y[3], v * tip]);
      return hull(q, { step: 4 });
    };
    const [ta, tb] = p.th, J = [[-10, -9]], near = 1 - 0.32 * smooth(0, 0.4, ta); for (const [l, q] of [[27 * near, 0], [20 * L * near, 0.6], [14 * L * near, 1.3]]) {      // laid across the fist it comes towards you, so it is short, and it ends on the fingers
      const e = J[J.length - 1]; J.push([e[0] + Math.sin(ta + tb * q) * l, e[1] - Math.cos(ta + tb * q) * l]); }
    const thumb = hull([[-3, 4, 18], [J[0][0] + Math.sin(ta) * 10, J[0][1] - Math.cos(ta) * 10, 21], [...J[1], 17 * fat], [...J[2], 14 * fat], [...J[3], 14 * fat * (tip + 0.1)]], { step: 4 }), across = ta > 0.12 || laid;
    rind(g, skin, k, o.bent ? -1 : 0, 0.7); if (!across) { rind(g, thumb, k, 0.05, 0.3); flesh(g, thumb, c.fill); }
    for (const q of o.card ? [D[0], D[1], D[3], D[2]] : c.lap && !front ? D.slice().reverse() : D) { if (o.card && q.i === 1) at(g, lerp(q.X[2], q.X[3], 0.3) - 4, lerp(q.Y[2], q.Y[3], 0.3), 0, 1, () => o.card(g));          // the pointer is behind the card, the middle finger in front of it
      if (q.u > 0.5 && front) over.push(q); else { const e = finger(q); rind(g, e, k); flesh(g, e, c.fill); } }
    flesh(g, skin, c.fill); if (!across) flesh(g, thumb.filter((q) => q[4] < 0.42), c.fill);
    if (!front) for (const [x0, y0, x1, y1] of [[-11.5, -59, -6.5, -22], [1, -62, 0.6, -22], [12.6, -58, 7.4, -23]]) line(g, [[x0 + gap, y0 + gap * 1.8, 0.8 - gap * 0.5], [lerp(x0 + gap, x1, 0.4), lerp(y0, y1, 0.4), 3.6], [x1, y1, 0.8]], c.seam);        // the three darts on the back of a dress glove
    else if (c.lap) { if (p.u[1] < 0.5 && p.u[2] < 0.5) for (const q of [[[-13, -47, 0.8], [-3, -37, 3.6], [-3.4, -22, 3.4], [-9, -9, 0.8]], [[-10, -51, 0.8], [3, -44, 3.4], [19, -47, 0.8]]]) line(g, q, c.seam); }        // the ball of her thumb and one crease: in black satin nothing else tells the inside of a hand from its back
    else for (const [x, y, d, i] of [[-11.4, -60, 1.6, 0], [0.8, -63, 0.4, 1], [12.4, -58.5, -1.6, 2]]) if (p.u[i] < 0.5 && p.u[i + 1] < 0.5) line(g, [[x, y - 5, 0.8], [x + d * 0.6, y + 4, 3.6], [x + d * 2.6, y + 21, 0.8]], c.seam);        // where two fingers meet the line runs out into the palm
    if (o.prop) o.prop(g);
    for (const q of over) {                                    // folded over the palm: the near joint, then the far one coming back on top of it
      const { X, Y, w: v, a } = q, m = hull([[X[0] - Math.sin(a) * 4, Y[0] + Math.cos(a) * 4, v], [X[1], Y[1], v * 1.06]], { step: 4, start: 1 }), e = hull([[X[1], Y[1], v * 1.06], [X[2], Y[2], v], [X[3], Y[3], v * 0.8]], { step: 4, start: 1 });
      rind(g, m, k); flesh(g, m, c.fill); rind(g, e, k); flesh(g, e, c.fill);
    }
    if (o.brim) o.brim(g);
    if (across) { rind(g, thumb, k, 0.3, 0.55); flesh(g, thumb, c.fill); }
    if (c.satin && !laid) for (const { i, u, X, Y, w: v, a } of D) if (i === 1 && u < 0.4) { const nx = -Math.cos(a) * v * 0.16, ny = -Math.sin(a) * v * 0.16, on = (j, q) => [lerp(X[j], X[j + 1], q) + nx, lerp(Y[j], Y[j + 1], q) + ny]; line(g, [[...on(0, 0.2), 0.8], [...on(0, 0.95), 4], [...on(1, 0.9), 0.8]], c.hi); }        // one gleam. That is how one knows that it is not a hand
    g.restore();
  }
  /* the same glove round something upright: a stick, a torch, a handful of hair. Fingers that point up cannot hold a thing like that, so they go across it: the back of the hand is on the outside, four fingers come round the front, and the thumb goes round behind the thing: only its tip looks out.
     x, y the wrist, a which way the thing leans, d 1 an arm from the right (her left hand) .. -1 from the left, r half as thick as the thing. thing(g) draws it where it goes through, 0,0 the middle of the grip */
  const GRASP = 50, WRAPS = [[-22, 15.4, 0], [-6.4, 15.8, -3], [9, 15, -2], [22.8, 12.8, 3]], round = (H, a, z, d) => [H[0] - Math.cos(a - d * 0.12) * d * GRASP * z, H[1] - Math.sin(a - d * 0.12) * d * GRASP * z];
  function grasp(g, H, a, z, d, r, c, thing, bent) {
    const [x, y] = round(H, a, z, d), sh = (c.shade === undefined ? 0.8 : c.shade) - a, k = { ink: c.ink, w: c.w, sx: Math.cos(sh) * d, sy: Math.sin(sh) }, end = Math.max(-r - 5, r - 34);
    g.save(); g.translate(x, y); g.rotate(a); g.scale(z * d, z);
    const back = hull([[GRASP, GRASP * -0.12 + 12, 28], [lerp(GRASP, r + 14, 0.5), 3, 42], [r + 14, 0.4, 57]], { step: 4, start: 0.8 }); rind(g, back, k, bent ? -1 : 0.02, 0.3); flesh(g, back, c.fill);
    const thumb = hull([[r + 18, -7, 20], [r + 9, -25, 18.6], [-r * 0.2, -33, 16.4], [-r - 8, -28, 12.6]], { step: 4, start: 1 }); rind(g, thumb, k); flesh(g, thumb, c.fill);
    if (thing) thing(g);
    for (let i = 3; i >= 0; i--) { const [v, w, e] = WRAPS[i], f = hull([[r + 21, v + 1.4, w * 0.92], [r + 9, v - 0.6, w * 1.05], [end + e, v + 0.8, w * 0.92]], { step: 4 }); rind(g, f, k, 0.02, 0.34); flesh(g, f, c.fill); }
    for (const [v, u] of [[-14.4, -9], [1.2, 1.6], [16, 11]]) line(g, [[r + 20, v, 0.8], [r + 28, lerp(v, u, 0.4), 3.2], [r + 41, u, 0.8]], c.seam);        // the darts: this is the back of it
    g.restore();
  }
  const hand = (u, a, h, th, front = 0, lean = 0, stiff = 0, stick = 0, brim = 0, k = [0, 0, 0, 0]) => ({ u, a, h, th, front, lean, stiff, stick, brim, k });
  const HAND = {
    open: hand([0, 0, 0.04, 0], [-0.3, -0.06, 0.17, 0.44], [-0.12, -0.02, 0.06, 0.12], [-0.95, 0.35]), palm: hand([0, 0, 0.04, 0], [-0.3, -0.06, 0.17, 0.44], [-0.12, -0.02, 0.06, 0.12], [-0.95, 0.35], 1),
    limp: hand([0.18, 0.3, 0.36, 0.3], [-0.06, 0.02, 0.1, 0.2], [0.3, 0.42, 0.5, 0.56], [-0.3, 0.3], 0, 0.1),
    claw: hand([0.05, 0, 0.02, 0.06], [-0.56, -0.2, 0.18, 0.56], [0, 0, 0, 0], [-1.15, 0.5], 0, 0, 1, 0, 0, [0.66, 0.34, -0.3, -0.66]),        // spread, and every finger bends once, towards the middle
    point: hand([0, 0.94, 1, 1], [-0.04, 0, 0.02, 0.04], [0, 0, 0, 0], [0.5, 0.5], 1), fist: hand([0.95, 1, 1, 0.95], [0, 0, 0.02, 0.04], [0, 0, 0, 0], [0.62, 0.6], 1),
    grip: hand([0.95, 1, 1, 0.95], [0, 0, 0.02, 0.04], [0, 0, 0, 0], [0.62, 0.6], 1, 0, 0, 1),        // round a stick. see grasp()
    knuckle: hand([0.78, 0.8, 0.82, 0.84], [0, 0, 0.02, 0.04], [0, 0, 0, 0], [0.08, 0.1]),        // the same fist, but he keeps his palm to himself
 trick: hand([0, 0, 1, 0.95], [-0.16, 0.06, 0.1, 0.1], [0.1, -0.06, 0, 0], [0.62, 0.6], 1, 0, 1),        // pointer and middle finger up with a card between them, the thumb on the other two
 cup: hand([0.24, 0.2, 0.2, 0.24], [-0.1, -0.03, 0.05, 0.14], [0.3, 0.2, 0.1, 0], [-0.24, 0.5], 1),
 rest: hand([0.02, 0.2, 0.24, 0], [-0.34, -0.04, 0.12, 0.42], [-0.2, 0.44, 0.42, -0.1], [-0.72, 0.5]),
  };
  /* the oldest trick on any stage: the wrist goes back, snaps, and there is a card between two fingers. On the way out it turns over once, so first you see the back of it.
     want: the card is meant to be there. Gives back {v 0..1 how far it has got, wrist what that does to the wrist, card(g, front, back) draws it}. Away again it is the same thing backwards, and faster */
  function star5(g, color) { g.fillStyle = color; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, l = i % 2 ? 7 : 17; g.lineTo(Math.sin(a) * l, -Math.cos(a) * l); } g.closePath(); g.fill(); }         // what is on the back of every one of these cards
  function trickster() {
    const o = { v: 0, wrist: 0, card: null }; let was = -9;
    return (s, t, want) => {
      const dt = t - was; was = t; if (dt < 0 || dt > 0.3) o.v = want && s.moodT > 0.3 ? 1 : 0; else o.v = clamp(o.v + (want ? (s.moodT > 0.16 ? dt / 0.5 : 0) : -dt / 0.2));
      const v = o.v, e = clamp((v - 0.36) / 0.4), out = outBack(e), wide = Math.cos(Math.PI * (1 - smooth(0.05, 0.95, e)));
      o.wrist = Stage.calm ? 0 : v < 0.36 ? -0.8 * smooth(0, 0.34, v) : v < 0.62 ? lerp(-0.8, 0.3, smooth(0.36, 0.62, v)) : 0.3 * (1 - smooth(0.62, 1, v));
      o.on = e > 0; o.card = (g, front, back) => { g.rotate(-2.3 * (1 - out) - 0.05 + Math.sin(t * 2) * 0.02); g.translate(3, -27); g.scale(Math.abs(wide) < 0.06 ? 0.06 : Math.abs(wide), 1); (wide > 0 ? front : back)(g); };
      return o;
    };
  }
  /* an arm in a sleeve: S shoulder, E elbow, H wrist, w how thick it is at each of them. It grows out of the shoulder without a line, and where it folds over itself there is one.
     c: {fill, ink, w, shade, fold: the color of the creases}. Gives back the two halves, for cuffs and hems */
  function sleeve(g, S, E, H, w, c) {
    const sh = c.shade === undefined ? 0.8 : c.shade, k = { ink: c.ink, w: c.w, sx: Math.cos(sh), sy: Math.sin(sh) };
    const up = hull([[...S, w[0]], [...to(S, E, 0.55), lerp(w[0], w[1], 0.45)], [...E, w[1]]], { step: 8, start: 1 }), low = hull([[...E, w[1]], [...to(E, H, 0.45), lerp(w[1], w[2], 0.35)], [...H, w[2]]], { step: 8, start: 1, end: 0.3 });
    // black on black there is room for one line at the elbow, two of them leave crumbs. While the arm is open it is the forearm's. Folded shut, that one steps back for the one of the upper arm if the hand hangs
    // below it, and otherwise there is none of the upper arm to be seen. By degrees, because she breathes
    const ax = E[0] - S[0], ay = E[1] - S[1], bx = H[0] - E[0], by = H[1] - E[1], l = (Math.hypot(ax, ay) || 1) * (Math.hypot(bx, by) || 1), shut = c.fill === INK ? smooth(0.2, 0.42, -(ax * bx + ay * by) / l) : 0, hang = smooth(-0.14, 0.14, (ax * by - ay * bx) * Math.sign(ax) / l), v = lerp(1, hang, shut), from = lerp(0.02, 0.4, shut * hang);
    if (v > 0.05) rind(g, up, v < 1 ? { ...k, w: [c.w[0] * v, c.w[1] * v] } : k, 0.44, 0.6); flesh(g, up, c.fill); rind(g, low, k, from, from + 0.2, 0.97); flesh(g, low, c.fill);
    if (c.fold) {                                             // cloth gathers inside the elbow: three creases side by side, one from each half of the arm and one from the corner
      const al = Math.hypot(ax, ay) || 1, bl = Math.hypot(bx, by) || 1, ux = bx / bl - ax / al, uy = by / bl - ay / al, ul = Math.hypot(ux, uy), X = ux / ul, Y = uy / ul, r = w[1] * 0.5, n = clamp(ul * 1.3);
      if (ul > 0.25) F.lines(g, [[-ax / al, -ay / al, 15, 0.7, 0.35], [X, Y, 0, 1.2, 0], [bx / bl, by / bl, 15, 0.7, 0.35]].map(([vx, vy, d, h, q]) => { const x = E[0] + X * r + vx * d, y = E[1] + Y * r + vy * d; return [[x, y, 0.8], [x - X * r * h * 0.4 - vx * q * 3, y - Y * r * h * 0.4 - vy * q * 3, 3.4 * n], [x - X * r * h * 1.2 + vx * q * 12, y - Y * r * h * 1.2 + vy * q * 12, 0.6]]; }), c.fold);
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
    S0.smudge = blot('-33,3 -30,-19 -13,-31 10,-31 28,-20 33,2 30,15! 28,27 21,28 18,20! 11,24! 8,37 -1,38 -4,27! -11,26! -13,32 -21,32 -23,22! -31,17', { step: 2 });       // it has begun to run before she has begun to cry
    S0.face = form('-76,-74 -92,-22 -92,26 -74,68 -36,93 2,99 38,93 76,68 94,26 94,-22 78,-74 0,-112', { w: [1.4, 3.6], shade: 0.7 });
    // the side the lamp cannot reach. The curtain throws it, so it has the edge of one: three points, and a swag of light between every two of them
    S0.half = blot('0,-130! -5,-64! 9,-24! -5,14! 9,48! -5,80! 3,103! 14,101! 40,94 58,82 55,75! 78,62 86,44 74,29! 90,12 90,-26 55,-51! 76,-68 66,-98 40,-124! 36,-130!');       // it stops where the shade begins
    S0.shade = blot('112,-130! 33,-130! 62,-100 72,-70 49,-53! 82,-30 86,8 69,28! 82,42 73,60 49,74! 54,83 36,94 12,99! 26,130! 130,130!');
    S0.curl = brush('-86,52,1 -72,40,4 -58,48,5.4 -62,64,4.4 -76,62,3 -74,52,1.4', { rough: 0.3 });       // the swirl on the cheek: hers in the end, his from the start
    S0.freckles = BT.Ink.spatter(-58, 54, 0, 5, 13, 7, 1.9, 1304);
    S0.nose = brush('-9,40,1 -4,46,3.6 5,47,3.8 12,41,3 9,33,1', { rough: 0.3 });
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
     Everything is black except where she has pointed the lamp, and there it is a curtain. Until the very end: then the color of her subject gets in, all of it at once.
     Her spotlight, the curtains, the props, what she wears, her gloves and her hair, and herself. */
  const INKED = { fill: INK, ink: PAPER, seam: PAPER, hi: PAPER, w: [2, 4.2], shade: -2.3, long: 0.94, fat: 1.08, tip: 0.7, lap: true }, PINK = { fill: C.hot, ink: INK, seam: INK, hi: C.pale, w: [1.4, 4.2], shade: 0.8, long: 0.94, fat: 1.08, tip: 0.7, lap: true };
  const TONE = [0, 1, 2, 3, 4, 5, 6].map((n) => ({
    n, spot: n > 0 ? C.accent : PAPER, room: n > 1 ? 1 : 0, prop: n > 2 ? 1 : 0, bow: n > 3 ? C.hot : PAPER, dots: n > 3 ? C.deep : INK, rope: n > 3 ? C.accent : PAPER, rim: n > 3 ? C.hot : PAPER, tag: n > 3 ? C.accent : PAPER, word: n > 3 ? C.deep : INK, sheen: n > 4 ? C.deep : PAPER,
    glove: n > 4 ? PINK : INKED, arm: n > 4 ? { fill: C.hot, ink: INK, w: [1.4, 4.2], shade: 0.8, fold: INK } : { fill: INK, ink: PAPER, w: [-0.8, 3.4], shade: -2.3, fold: PAPER }, hair: n > 4 ? C.hot : PAPER,
    lit: n > 5 ? C.pale : PAPER, dark: n > 5 ? C.hot : PAPER, on: INK, cheek: n > 5 ? C.hot : null, lips: n > 5 ? C.deep : PAPER, iris: n > 5 ? C.accent : null,
  }));
  /* how far it has got: n is 0 or 6, k how far the one big wave is through. The whole fight is ink on paper; only a red comes up in the curtain (ember). The last blow lets everything in at once, in less than half a second */
  const BURST = 0.5, wet = { n: 0, k: 0, t: -9, f: 0 };
  function tide(s, t) {
    const f = s.flood || 0, d = t - wet.t, n = f >= BURST ? 6 : 0;
    if (d < 0 || d > 0.4 || (d === 0 && f !== wet.f) || n < wet.n || (s.calm && n !== wet.n)) { wet.n = n; wet.k = 0; } else if (n > wet.n) { wet.k += d / 0.42; if (wet.k >= 1) { wet.n = n; wet.k = 0; } }
    wet.t = t; wet.f = f; return wet;
  }
  /* the edge of the wet ink on its way across the picture: blunt fingers, some of them far ahead. it comes up off the page */
  function shore(g, w, more = 0) {
    const r0 = lerp(20, 760, 1 - Math.pow(1 - w.k, 1.6)) + more, N = 72; g.beginPath();
    for (let i = 0; i < N; i++) { const a = i / N * TAU, c = Math.cos(a), q = Math.sin(a), r = r0 * (1 + 0.13 * noise2(c * 2.4 + 9, q * 2.4 + 9, 3) + 0.3 * Math.pow(Math.max(0, noise2(c * 7 + 3, q * 7 + 3, 43)), 2)); g.lineTo(-10 + c * r, 20 + q * r); } g.closePath();
  }
  /* draw(c) once in the colors that are there, and once more in the new ones as far as they have come. foam: with the edge of the wave, once in a frame */
  function flooded(g, w, draw, foam) {
    draw(TONE[w.n]); if (!(w.k > 0)) return; if (foam) for (const [m, c] of [[34, C.deep], [15, C.hot]]) { shore(g, w, m * (1 - w.k) + 3); g.fillStyle = c; g.fill(); }
    g.save(); shore(g, w); g.clip(); draw(TONE[6]); g.restore();
  }

  /* The hall, from the back to the front: the curtain, black; what stands about in front of it, in ink thinned with water (DIM the shadows, GREY what the lamp grazes); the seam and the swags of the curtain above, black again.
     lit: the same curtain where the lamp is on it. It is another picture, and one only ever sees a round piece of it */
  const DIM = '#2c2422', GREY = '#8d8171', WASH = '#cabfa9';
  const FOLDS = [-400, -362, -338, -290, -246, -222, -172, -118, -92, -44, 4, 32, 90, 136, 162, 212, 236, 286, 330, 352, 398], deep = (i) => clamp(((FOLDS[i + 1] || 440) - FOLDS[i]) / 40, 0.5, 1.3);       // no two of them alike. deep: how much curtain is in each
  function paintHall(g, v, col, lit) {
    const ink = col ? C.ink : INK, light = col ? C.hot : PAPER, back = lit ? col ? C.accent : PAPER : col ? C.deep : INK; seed(131000); g.fillStyle = col ? back : ink; g.fillRect(-500, -520, 1000, col || lit ? 530 : 1500); g.fillStyle = back; g.fillRect(-500, -520, 1000, 524);
    const Q = rnd(61), seen = (x, r) => Math.abs(x) - r < v.r + 10;
    FOLDS.forEach((x0, i) => {
      const x = x0 + Q.range(-4, 4), d = x < 0 ? -1 : 1, a = deep(i) * Q.range(0.85, 1.1), up = Q.range(-380, -300); if (!seen(x0, 40)) return;
      if (lit) {       // a fold in the light: a soft side, a hard line, and the line combed into the soft side
        brush(`${x + 9 * a},-520,${15 * a} ${x + 15 * a},${up},${30 * a} ${x + 9 * a},-130,${16 * a} ${x + 13 * a},20,${30 * a}`, { rough: 1.2, step: 8 }).fill(g, col ? '#a9c13a' : WASH); brush(`${x + 1},-520,1.4 ${x + 3},${up},${4.6 * a} ${x - 2},-150,1.6 ${x + 1},-40,${3.6 * a} ${x + 4},20,6`, { rough: 0.9, dry: 0.12 }).fill(g, ink);
        hatch(`${x + 3},-30! ${x + 30 * a},-26! ${x + 34 * a},20! ${x + 3},20!`, { a: 1.42, s: 5, w: 2.4, fray: 16 }).fill(g, ink); brush(`${x + 20 * a},-500,1 ${x + 24 * a},${up - 30},2.6 ${x + 17 * a},${up + 70},.8`, { rough: 0.8 }).fill(g, ink);
      } else {
        brush(`${x + d * 9},-520,${9 * a} ${x + d * 12},-230,${15 * a} ${x + d * 7},24,${22 * a}`, { rough: 1.6, step: 9 }).fill(g, col ? C.ink : DIM);
        if (Math.abs(x) > 190) brush(`${x},-490,.8 ${x + d * 5},-240,${3.4 * a} ${x - d * 2},14,1.2`, { rough: 1.4, dry: 0.3 }).fill(g, light);
      }
    });
    if (v.r > 300) { const grey = col ? C.accent : GREY; for (const s of ['-368,-250,5 -392,10,6', '-334,-250,5 -320,10,6']) brush(s, { rough: 0.8 }).fill(g, grey); for (let i = 0; i < 8; i++) brush(`${-370 - i * 2.6},${-226 + i * 30},4 ${-334 + i * 1.6},${-225 + i * 30},4`, { rough: 0.6 }).fill(g, grey); }       // the ladder that the moon needs
    // swags along the top, and the cord they are hemmed with
    for (let i = -5; i <= 5; i++) { const x = i * 86 + 20; if (!seen(x, 60)) continue; blot(`${x - 47},-530! ${x + 47},-530! ${x + 46},-384! ${x + 24},-361 ${x},-354 ${x - 24},-361 ${x - 46},-384!`, { rough: 1.2 }).fill(g, ink); for (const [k, w] of [[0, 4], [11, 1.6]]) brush(`${x - 45},${-386 - k},1.4 ${x - 23},${-365 - k},${w} ${x},${-358 - k},${w} ${x + 23},${-365 - k},${w} ${x + 45},${-386 - k},1.4`, { rough: 0.9 }).fill(g, col ? C.accent : PAPER); for (const k of [-1, 1]) brush(`${x + k * 40},-400,1 ${x + k * 26},-440,3 ${x + k * 30},-500,1`, { rough: 1, dry: 0.3 }).fill(g, light); }
    if (lit) return;
    // the desk
    seed(131400); g.fillStyle = ink; g.fillRect(-500, 2, 1000, col ? 8 : v.b + 20); brush('-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4', { rough: 1.2 }).fill(g, light);
  }
  function buildHall() {
    seed(131500); R = { sprites: [], tinted: [], dust: 0, hoist: 0 };
    const ring = []; for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, r = 200 * (1 + 0.016 * F.hash(i * 7 + 3) + (i % 3 === 0 ? 0.018 : 0)); ring.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`); }
    R.pool = blot(ring.join(' '), { rough: 2, step: 7 });
    R.red = merge(...FOLDS.map((x, i) => { const d = x < 0 ? -1 : 1, a = deep(i); return brush(`${x + d * 9},-520,${10 * a} ${x + d * 12},-230,${17 * a} ${x + d * 7},24,${25 * a}`, { rough: 2, step: 9 }); }));
    const both = (box, draw, zoom = 1) => [0, 1].map((col) => { const s = F.sprite((g) => { seed(131600); draw(g, col); }, box, { still: true, zoom }); (col ? R.tinted : R.sprites).push(s); return s; });
    R.sign = [0, 1].map((on) => both([-76, -34, 76, 34], (g, col) => {
      const lit = col ? C.accent : PAPER, wood = col ? C.deep : INK; form('-68,-25! 68,-26! 69,24! -67,26!', { w: [2, 4], rough: 0.6 }).draw(g, wood, on ? lit : col ? C.hot : PAPER); if (on) form('-61,-19! 61,-20! 62,18! -60,20!', { w: [0, 0], rough: 0.5 }).draw(g, lit, lit); write(g, 'APPLAUSE', 0, 1, 21, on ? (col ? C.ink : INK) : col ? C.hot : PAPER, 0, 'Thick');
    }));
    // her understudy. it knows the part. Under it hangs the label that says so, but not when it comes on
    R.mop = both([-52, -72, 52, 266], (g, col) => {
      const ink = col ? C.ink : INK, face = col ? C.pale : PAPER, a = col ? C.hot : PAPER, b = col ? C.deep : INK; brush('0,20,12 3,260,12', { rough: 0.6 }).fill(g, ink); brush('0,20,7.6 3,260,7.6', { rough: 0.4 }).fill(g, col ? C.accent : INK); if (!col) brush('2,30,2 5,250,2', { rough: 0.4 }).fill(g, PAPER);
      for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const q = (w) => `${d * 2},-46,${4 + w} ${d * (16 + i * 4)},${-36 + i * 2},${7 + w} ${d * (28 + i * 2.6)},${-4 + i * 4},${7 + w} ${d * (20 + i * 3)},${20 + i},${5 + w} ${d * (28 + i * 3)},${44 + i * 3},${2.4 + w}`; brush(q(3), { rough: 0.8 }).fill(g, ink); brush(q(0), { rough: 0.8 }).fill(g, i % 2 ? a : b); }
      form('-24,0 -17,-19 0,-26 17,-19 24,0 17,19 0,26 -17,19', { w: [1.6, 3.6] }).draw(g, face, ink);
    }, 1.72);
    R.tag = both([-42, 56, 42, 112], (g, col) => { form('-37,64! 37,60! 38,104! -36,108!', { w: [1.4, 3.6], rough: 0.5 }).draw(g, col ? C.pale : PAPER, col ? C.ink : INK); write(g, 'under-', 0, 76, 18, col ? C.deep : INK, -0.05); write(g, 'study', 1, 93, 19, col ? C.deep : INK, -0.05); });
    // a lamp: a can with ribs, two flaps to keep the light off the neighbours, and the glass
    R.lamp = both([-64, -64, 64, 64], (g, col) => {
      const a = col ? C.hot : INK, b = col ? INK : PAPER, d = col ? C.accent : PAPER; for (const k of [-1, 1]) form(`${k * 36},22! ${k * 62},44! ${k * 56},56! ${k * 32},36!`, { w: [2, 4], rough: 0.5 }).draw(g, a, b);
      form('-32,-18 -28,-40 -8,-48 16,-46 30,-30 34,-14! 41,24! -41,26!', { w: [2.4, 5] }).draw(g, a, b); form('-44,22! 44,20! 42,32 0,40 -42,34', { w: [2, 4] }).draw(g, d, INK); for (const y of [-30, -18, -6]) brush(`${-22 - y * 0.1},${y},1 4,${y - 3},3.6 ${25 + y * 0.12},${y},1.4`, { rough: 0.6 }).fill(g, b);
      brush('-42,-2,7 -50,-22,7 -36,-52,7 0,-62,7 36,-52,7 50,-22,7 42,-2,7', { rough: 0.4 }).fill(g, INK); brush('-42,-2,2 -50,-22,3 -36,-52,3 0,-62,3 36,-52,3 50,-22,3 42,-2,2', { rough: 0.4 }).fill(g, b); for (const k of [-1, 1]) dot(g, k * 42, -2, 5, 5, b);
    });
    // the moon, on a string. It is not looking either
    R.moon = both([-52, -56, 52, 54], (g, col) => {
      const m = col ? C.pale : PAPER, ink = col ? C.ink : INK, b = col ? C.accent : PAPER; form('16,-48 -20,-42 -43,-12 -37,26 -6,46 24,38! -2,26 -14,2 -4,-26', { w: [2, 5], rough: 0.7 }).draw(g, m, ink); hatch('-43,-12 -37,26 -6,46 20,40 -10,34 -30,16', { a: 0.5, s: 6, w: 2.4, bow: 2 }).fill(g, ink); if (col) dot(g, -28, 10, 6, 5, C.hot); line(g, [[-34, -2, 1], [-28, 1, 3.4], [-22, -3, 1]], ink); line(g, [[-25, 15, 1], [-16, 21, 3.2], [-8, 18, 1]], ink); dot(g, 14, -43, 3, 3, ink);
    }, 1.1);
    // TREE no. 1, who got the better part, and the hat. It stands in the dark and says nothing
    R.tree = both([-66, -234, 66, 14], (g, col) => {
      const ink = col ? C.ink : INK, light = col ? C.hot : PAPER, dim = col ? C.ink : DIM, grey = col ? C.accent : GREY; brush('0,10,26 -3,-60,17 2,-110,15', { rough: 1.2 }).fill(g, ink); brush('0,10,20 -3,-60,12 2,-110,10', { rough: 1 }).fill(g, dim); brush('8,4,1 6,-50,2.6 9,-96,1', { rough: 0.8 }).fill(g, grey); brush('-30,8,8 -4,-50,8').fill(g, ink); brush('-30,8,3.4 -4,-50,3.4').fill(g, grey);
      form('-50,-106 -58,-130 -42,-148 -36,-170 -12,-176 6,-188 28,-176 48,-164 50,-144 60,-124 48,-102 22,-96 4,-88 -18,-98 -36,-92', { w: [1.4, 3.4], shade: -2.6, rough: 0.8 }).draw(g, dim, grey); hatch('10,-172 46,-158 56,-124 44,-106 14,-98 30,-134', { a: 1.2, s: 8, w: 2.4, bow: 2 }).fill(g, ink);
      at(g, -6, -181, -0.16, 1.06, () => { form('-15,-2! -18,-36! 0,-38 18,-36! 15,-2!', { w: [2.4, 2.4], rough: 0.5 }).draw(g, ink, col ? C.accent : PAPER); form('-28,-3 0,-8 28,-3 26,4 0,1 -26,4', { w: [2.4, 2.4], rough: 0.5 }).draw(g, ink, light); brush('-14,-10,5 0,-12,5 14,-10,5', { rough: 0.3 }).fill(g, col ? C.hot : GREY); brush('-11,-32,1 -9,-22,3 -9,-15,1', { rough: 0.3 }).fill(g, light); });
      write(g, 'TREE', -3, -141, 22, light, -0.04, 'Thick'); write(g, 'no. 1', -1, -118, 18, light, -0.04);
    }, 1);
    L.hall = Stage.layer((g, v) => paintHall(g, v, 0, 0)); L.light = Stage.layer((g, v) => paintHall(g, v, 0, 1)); L.color = Stage.layer((g, v) => paintHall(g, v, 1, 0)); L.blaze = Stage.layer((g, v) => paintHall(g, v, 1, 1)); L.dusk = Stage.crisp((g) => { lay(g, L.hall); ember(g, (L.dusk.step || 0) / 20); });
  }
  /* the mop has moods of its own: glad -1 .. 1, wide 0..1, look -1..1. it reacts. not while you are watching it */
  function mop(g, c, m) { R.mop[c.prop].draw(g); const ink = c.prop ? C.ink : INK; for (const d of [-8, 8]) dot(g, d + m.look * 2.6, -5, 3 + m.wide * 1.8, 3.8 + m.wide * 1.6, ink); line(g, [[-8, 12 - m.glad * 2.4, 0.8], [0, 12 + m.glad * 3, 3], [8, 12 - m.glad * 2.4, 0.8]], ink); if (m.glad < 0.2) line(g, [[9, 0, 1], [10, 6, 2.4], [9.6, 10, 3]], ink); }
  /* The one colour that comes before the end: a red in the folds of the curtain, while she has less and less left (flood 0 .. 0.3) */
  function ember(g, f) { const k = smooth(0.02, 0.3, f); if (k <= 0) return; g.save(); g.beginPath(); g.rect(-500, -384, 1000, 384); g.clip(); g.globalCompositeOperation = 'lighten'; g.globalAlpha = k; R.red.fill(g, '#8a0f28'); g.restore(); }
  /* That colour is laid into a copy of the room, in six steps: the room itself is painted once for every size, and the copy once for every step. Until a step is ready (and it is never waited for) the colour is laid on by hand */
  function evening(g, f) {
    const l = L.dusk, n = Math.round(clamp(f / 0.3) * 6); if (!n) return lay(g, L.hall); if (n !== l.step && !l.asked) { l.step = n; l.key = ''; }
    if (l.key && l.step === n) return lay(g, l); lay(g, L.hall); ember(g, f); if (g.canvas.width > 16) l.paint();
  }
  function classroom(g, t, s) {
    const w = tide(s, t); if (L.color.dirty && (s.flood > 0.03 || (s.flood === 0 && R.dust++ > 40))) { L.color.paint(); L.blaze.paint(); R.tinted.forEach((q) => q.bake()); }      // asked for early, so that nobody has to wait for it
    const v = Stage.view, [x, y] = follow(R, t, T ? T.hx : -14, T ? T.hy : -196), k = T && T.k ? T.k : null, out = s.mood === 'hurt' && !s.calm && s.moodT > 0.1 && s.moodT < 0.26, busy = (s.mood === 'smug' || s.mood === 'dying' || s.mood === 'roar') && !s.morph;
    const clap = busy ? s.calm ? 1 : Math.floor(t * 2.9) % 2 : 0, m = k ? k.mop : { glad: -1, wide: 0, look: 0, sway: 0 }, air = s.calm ? 0.4 : 1;
    { const left = Math.exp(-s.moodT * 11); R.hoist = s.mood === 'hurt' || s.mood === 'dying' || s.mood === 'think' ? Math.max(R.hoist, 1 - left) : Math.min(R.hoist, left); }       // the sign is on a rope: it goes up when her hand needs the place, or when she holds up a word of her own
    const lx = -clamp(v.r - 78, 176, 200), ly = -322 + F.below(-322, 18), mx = -clamp(v.r - 42, 202, 286), far = v.r > 320, ox = far ? 288 : 242;
    // on a narrow phone the sign hangs over the moon. On a wide one there is writing where it would be (src/ui/hud.js): it comes down beside her, the moon below it. Across there is no room for the moon and the tree: behind her face they would only be in the way
    const wide = far && !v.side, low = v.side ? 0 : 14, sx = wide ? 292 : 160 + tight(), sy = wide ? v.t + 76 : -331 + low + F.below(-331 + low, 32), nx = wide ? 262 : ox, ny = wide ? v.t + 182 : far ? -252 : -246 + low * 0.6;
    flooded(g, w, (c) => {
      if (c.room) { lay(g, L.hall); lay(g, L.color); } else evening(g, s.flood || 0);
      if (!out) { g.save(); g.translate(x, y); R.pool.clip(g); g.translate(-x, -y); lay(g, c.room ? L.blaze : L.light); g.restore(); }      // a fuse goes, once
      const rope = c.room ? C.hot : PAPER; if (v.r > 250) at(g, nx, -480, Math.sin(t * 0.8) * 0.016 * air + m.sway * 0.2, 1, () => { line(g, [[14, ny + 436, 2], [0, 0, 2]], rope); g.translate(0, ny + 480); R.moon[c.prop].draw(g); }, 1);
      if (v.r > 250) at(g, far ? v.r - 46 : ox + 8, 0, 0.03, wide ? 0.78 : far ? 0.92 : 0.84, () => R.tree[c.prop].draw(g));
      if (!(k && k.p.mop > 0.5)) at(g, mx, -226, -0.06 + Math.sin(t * 1.1) * 0.02 + m.sway, 0.92, () => { mop(g, c, m); R.tag[c.prop].draw(g); });
      at(g, sx, sy - 185 * R.hoist, 0.03, wide ? 0.94 : 1, () => { for (const d of [-50, 50]) line(g, [[d, -260, 2], [d * 0.96, -24, 2]], rope); R.sign[clap][c.prop].draw(g); });
      const a = Math.atan2(y - ly, x - lx); at(g, lx, ly, a - Math.PI / 2 + 0.06, 0.84, () => { line(g, [[0, -58, 9], [-30, -170, 9]], c.prop ? C.ink : INK); line(g, [[0, -58, 2.4], [-30, -170, 2.4]], c.prop ? C.hot : PAPER); R.lamp[c.prop].draw(g); });
    }, true);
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
       props  torch, mop 1 she is behind it
       sweat, bead one drop on its way down, tear, spout, sink, over, lead, shoulders */
  /* Her hand on her own face, or beside it: the palm is on her side, so we see the back of the glove. It is her left one: the thumb is on the side away from her nose (up, when the fingers point at it), and the little finger is the one nearest to us */
  HAND.brow = hand([0, 0, 0, 0], [-0.12, -0.02, 0.08, 0.2], [0, 0, 0, 0], [-0.62, 0.1], 0, 0, 0, 0, 0, [0.16, 0.2, 0.24, 0.26]); HAND.hush = hand([0, 0, 0, 0], [-0.08, -0.01, 0.07, 0.17], [0, 0, 0, 0], [-0.7, 0.3], 0, 0, 0, 0, 0, [0.14, 0.18, 0.22, 0.24]);
  HAND.muse = hand([0, 0, 0, 0], [-0.1, 0, 0.1, 0.24], [0, 0, 0, 0], [-0.85, 0.2], 0, 0, 0, 0, 0, [0.34, 0.5, 0.62, 0.66]);
  const KID = {
    /* the swoon. the hand on the page has fainted along */
    idle: {
      x: 0, y: 0, turn: 0.2, size: 1, flat: 0, open: [0.5, 0.62], sq: [0.1, 0.34], slant: [-0.6, 0.5], iris: 0.9, wince: 0, cross: 0, brow: [[15, -0.75], [4, 0.45]],
      mouth: { w: 34, l: 13, r: -15, top: 1, open: 11, skew: 0, tooth: 8, low: 0, grit: 0, tongue: 0, lip: 6.5 }, cry: 1, act: 1,
      hand: [90, -294], wrist: -1.62, fingers: HAND.brow, elbow: [218, -212], on: 1, grip: 1, lhand: [-190, -120], lwrist: 0, lfingers: HAND.palm, lelbow: [-214, -20], faint: 1, press: 0, drum: 0,
      torch: 0, close: [0, 0], gloom: 0, bow: 0, sweat: 0, bead: 0, tear: 0, sink: 0, over: 0, lead: [-0.3, -0.7, 0.6], shoulders: 0, mop: 0, spout: 0, 
    },
    swoon: {},
    /* a word to the audience, about the mop */
    aside: (u, t) => ({
      x: 16, y: 5, turn: 0.1, open: [0.6, 0.7], sq: [0.3, 0.34], slant: [0.3, 0.3], brow: u < 1 ? [[-2, 0.6], [16, -0.15]] : [[14, -0.2], [-1, 0.5]], mouth: { w: 17, l: 1, r: -7, top: 3, open: u > 0.5 && u < 2.3 ? 5 + 6 * Math.abs(Math.sin(t * 9)) : 2, skew: 0.7, tooth: 4 }, cry: 0.35,
      hand: [122, -64], wrist: -0.3, fingers: HAND.hush, elbow: [206, 12], on: 0.7, lead: u < 0.8 || (u > 1.7 && u < 2.1) ? [-1, 0.1, 1] : [0, 0.12, 1], faint: 0.3, 
    }),
    /* she would like to thank absolutely nobody */
    muse: (u, t) => ({
      x: -4, y: 3, turn: -0.12, open: [0.9, 0.95], sq: [0.24, 0.24], slant: [-0.3, -0.3], iris: 1.05, brow: [[20, -0.5], [20, -0.5]], mouth: { w: 20, l: -5, r: -7, top: 2, open: 1, skew: 0, tooth: 0 }, cry: 0.5,
      hand: [120, -40], wrist: -0.66, fingers: HAND.muse, elbow: [196, 18], on: 0.8, lead: [0.5 + 0.2 * Math.sin(u * 1.3), -1, 1], faint: 0.6, bow: 0.3,
    }),
    /* now and then the performance stops. the face underneath is not doing anything at all */
    blank: { turn: 0, size: 1.1, open: [0.82, 0.82], sq: [0, 0], slant: [0, 0], iris: 0.62, brow: [[2, 0], [2, 0]], mouth: { w: 22, l: 0, r: 0, top: 0, open: 1, skew: 0, tooth: 0, lip: 7 }, cry: 0, act: 0, lead: [0, 0.1, 1], hand: [136, -18], wrist: -0.9, fingers: HAND.limp, elbow: [214, 34], on: 0, faint: 0 },
    /* hold for applause. hold. hold */
    smug: (mt, t) => {
      const peep = mt > 0.9 && Math.sin(mt * 2.2) > 0.2;
      return {
        x: -12, y: -4, turn: -0.15, open: [0, 0.4 + (peep ? 0.3 : 0)], sq: [1, 0.5], slant: [0, 0.1], brow: [[14, -0.2], [peep ? 26 : 17, -0.3]], mouth: { w: 40, l: -16, r: -22, top: 2, open: 24, tooth: 10, tongue: 0.8 }, cry: 0, lead: [0.4, 0, peep ? 0 : 1],
        hand: [128, -140], wrist: -0.12 + Math.sin(t * 3) * 0.05, fingers: HAND.hush, elbow: [214, -44], on: 1, faint: 0, drum: smooth(0.6, 1.1, mt), bow: 0.8, 
      };
    },
    /* "Line?" */
    think: (mt, t) => ({
      x: -6, turn: -0.06, open: [0.72, 0.78], sq: [0, 0.1], slant: [0.1, 0.1], lead: [0.95, 0.1 + 0.3 * Math.sin(Math.floor(mt * 2.4) * 2.1), 1], brow: [[12, 0.2], [20, -0.3]], mouth: { w: 17, l: 3, r: 2, top: 1, open: 4, skew: 0.4, tooth: 0 }, cry: 0.3,
      hand: [174, -92 + Math.sin(t * 2) * 2], wrist: 0.04, fingers: HAND.trick, elbow: [222, 12], on: 0, faint: 0.4, 
    }),
    /* "Curtain! CURTAIN!" and since there is none she uses her own */
    rattled: (mt, t) => {
      const j = Math.sin(t * 36) * (s0calm() ? 0 : 1);
      return {
        x: 0, y: -8, turn: -0.03 + j * 0.008, flat: track(mt, [[0, 0.5], [0.07, 1], [0.2, -0.7], [0.36, 0]]), open: [1.3, 1.34], sq: [0, 0], slant: [-0.5, -0.5], iris: 0.32, lead: [0, 0, 0], brow: [[24, -0.7], [24, -0.7]], mouth: { w: 24, l: 12, r: 10, top: -2, open: 34 + Math.sin(t * 27) * 3, tooth: 9, tongue: 0.4 },
        cry: 0.5, hand: [120 + j * 1.6, -100], wrist: -1.3, fingers: HAND.grip, elbow: [182, 12], grip: 0, lhand: [-144 - j * 1.6, -96], lwrist: 1.3, lfingers: HAND.grip, lelbow: [-190, 14], on: 1, close: [0.62 + Math.sin(t * 13) * 0.05, 0.7 + Math.sin(t * 12 + 1) * 0.05], faint: 0, sweat: 1, shoulders: -8, bow: 1, 
      };
    },
    /* waterproof, it said on the tube */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.7, 1.3, mt) * 0.6, w = mt > 0.3 && !Stage.calm ? Math.sin(t * 33) : 0;
      return {
        x: 4 + w * 2, y: -8 - 6 * b, turn: 0.07 + 0.08 * b + w * 0.012, size: 1.02 + 0.05 * b, open: [0, 0], sq: [0, 0], slant: [-0.6, -0.6], brow: [[24, -1], [24, -1]], mouth: { w: 34 + 10 * b, l: 17 + 5 * b, r: 17 + 5 * b, top: -8, open: 38 + 30 * b + w * 3, tooth: 8, tongue: 1.1, lip: 7 }, cry: 1, spout: (0.3 + 0.75 * b) * k,
        hand: [186, -188 - 34 * b], wrist: 0.3 + w * 0.04, fingers: HAND.palm, elbow: [216, -46], on: 0.3, faint: 0, press: 1, lead: [0, 0, 0], bow: -1, 
      };
    },
    /* this is what an understudy is for */
    dread: (mt, t) => {
      const j = s0calm() ? 0 : Math.sin(t * 36) * 1.4;
      return {
        x: -62 + j, y: 0, turn: -0.12, open: [1.3, 1.3], sq: [0, 0], slant: [-0.5, -0.5], iris: 0.36, brow: [[24, -0.8], [24, -0.8]], mouth: { w: 15, l: 6, r: 6, top: 0, open: 9, tooth: 0 }, cry: 0.4, lead: [0.2, 0.7, 0.4], mop: 1, hand: [102 + j, -20], wrist: -1.45, fingers: HAND.grip, elbow: [206, 14], on: 0,
        grip: 0, lhand: [-2 + j, -64], lwrist: 1.45, lfingers: HAND.grip, lelbow: [-92, 4], faint: 0, sweat: 1, shoulders: -8, bow: -0.4, 
      };
    },
    /* a torch under the chin. she has practised this in the mirror */
    windup: (mt, t) => {
      const j = Stage.calm ? 0 : smooth(0, 0.8, mt);
      return { x: 2, y: -2, turn: 0.04, size: 1.06, open: [0.86, 0.9], sq: [0.4, 0.4], slant: [0.95, 0.95], iris: 0.4, brow: [[-6, 0.9], [-6, 0.9]], gloom: 1, lead: [0, 0, 0], mouth: { w: 46, l: -16, r: -18, top: 2, open: 22, grit: 1, tooth: 9 }, cry: 0, hand: [80 + Math.sin(t * 45) * 1.4 * j, -18 + Math.sin(t * 40) * 1.4 * j], wrist: -1.42, fingers: HAND.grip, elbow: [196, 12], on: 0, torch: 1, close: [0.24, 0.24], faint: 0, shoulders: -10, bow: 0.6 };
    },
    attack: (mt) => ({
      x: track(mt, [[0, -4], [0.24, 16], [0.33, -20, 1], [1, 0]]), y: track(mt, [[0, 6], [0.24, -18], [0.33, 24, 1], [1, 0]]), size: track(mt, [[0, 1.06], [0.24, 1], [0.33, 1.2, 1], [1, 1.02]]), turn: track(mt, [[0, 0.05], [0.24, 0.26], [0.33, -0.12, 1], [1, 0.1]]), flat: track(mt, [[0.24, 0], [0.3, -0.8], [0.35, 1], [0.6, 0]]),
      open: [1.2, 1.24], sq: [0, 0], slant: [0.8, 0.8], iris: 0.5, lead: [0, 0, 0], brow: [[4, 0.8], [4, 0.8]], gloom: track(mt, [[0.1, 1], [0.3, 0]]), cry: 0, mouth: { w: 40, l: 0, r: -4, top: -6, open: track(mt, [[0, 22], [0.24, 36], [0.33, 56, 1], [1, 20]]), tooth: 11, low: 0, tongue: 1 },
      hand: track(mt, [[0, [150, -150]], [0.24, [196, -262]], [0.33, [Stage.view.side ? 90 : 108, -64 - rise(82)], 1], [0.72, [Stage.view.side ? 90 : 108, -60 - rise(82)]], [1.05, [150, -200]]]), wrist: track(mt, [[0, -0.4], [0.24, 0.5], [0.33, -2.75, 1], [0.72, -2.75], [1.05, -1.2]]), fingers: mt > 0.26 ? HAND.open : HAND.fist, elbow: track(mt, [[0, [214, -20]], [0.24, [220, -110]], [0.33, [214, -150 - 0.4 * rise(82)], 1], [0.72, [214, -146 - 0.4 * rise(82)]], [1.05, [220, -90]]]), on: 0, over: mt > 0.29 && mt < 0.84 ? 1 : 0, faint: 0, press: 1, bow: 1, 
    }),
    /* the laugh of somebody who has taken a class in it */
    roar: (mt, t) => {
      const h = Math.sin(t * 25);
      return { x: -4, y: -12 + h * 3, turn: -0.16 + Math.sin(t * 5) * 0.05, size: 1.04, open: [0, 0], sq: [1, 1], brow: [[12, -0.2], [12, -0.2]], mouth: { w: 42, l: -12, r: -16, top: 0, open: 52 + h * 6, tooth: 11, tongue: 1 }, cry: 0.4, hand: [186, -150 + h * 2], wrist: 0.16, fingers: HAND.open, elbow: [216, -22], on: 0.3, grip: 0, lhand: [-196, -146 - h * 2], lwrist: -0.2, lfingers: HAND.open, lelbow: [-214, -18], faint: 0, shoulders: -10 + h, bow: 1 };
    },
    /* she dies, she is not finished, she dies, there is one more verse, she dies */
    dying: (mt, t) => {
      const back = track(mt, [[0.1, 0], [0.52, 0.72], [0.64, 0.72], [0.76, 0.02, 1], [1.22, 0.8], [1.34, 0.8], [1.46, 0.1, 1], [2.6, 1]]), wave = mt > 2.7, wilt = smooth(4.3, 4.7, mt);
      return {
        x: track(mt, [[0, 0], [0.52, -44], [0.76, 10, 1], [1.22, 44], [1.46, -8, 1], [2.6, -30]]), turn: track(mt, [[0, 0.1], [0.52, -0.56], [0.76, 0.1, 1], [1.22, 0.52], [1.46, -0.12, 1], [2.6, -0.5]]), flat: track(mt, [[0.6, 0], [0.68, 0.8], [0.8, -0.8], [0.95, 0], [1.32, 0], [1.4, 0.8], [1.5, -0.8], [1.66, 0]]), open: [back > 0.3 ? 0 : 1.15, back > 0.3 ? 0 : 1.15], iris: 0.8, sq: [0, 0], slant: [-0.6, -0.6], brow: [[22, -0.85], [22, -0.85]], lead: [0, 0.4, 0.8],
        mouth: { w: 23, l: 10, r: 9, top: 0, open: 26 + Math.sin(t * 8) * 8, tooth: 7, tongue: 0.7 }, cry: 1, tear: 1, hand: wave ? [150, -322 + 14 * Math.abs(Math.sin(mt * 7)) * (1 - wilt) + 150 * smooth(4.7, 5, mt)] : track(mt, [[0, [90, -294]], [0.52, [40, -270]], [0.76, [184, -236], 1], [1.22, [120, -270]], [1.46, [184, -230], 1], [2.6, [60, -250]]]), wrist: wave ? lerp(Math.sin(mt * 7) * 0.4, 1.9, wilt) : track(mt, [[0, -1.6], [0.52, -1.5], [0.76, 0.3, 1], [1.22, -1.5], [1.46, 0.3, 1], [2.6, -1.6]]), fingers: wave ? (wilt > 0.5 ? HAND.swoon : HAND.palm) : back > 0.3 ? HAND.brow : HAND.palm,
        elbow: wave ? [178, -170] : track(mt, [[0, [218, -212]], [0.52, [206, -190]], [0.76, [214, -70], 1], [1.22, [216, -190]], [1.46, [214, -70], 1], [2.6, [206, -180]]]), on: wave ? 0 : 0.4, sink: 236 * back * (0.55 + 0.45 * smooth(1.46, 2.6, mt)), faint: 1, bow: -0.8, 
      };
    },
    /* somebody has drawn on the artwork */
    crossed: (mt, t, s) => {
      const k = s.cross > 0 ? clamp(s.cross) : clamp(mt / 0.15), held = k >= 1 ? 1 : 0, u = Math.max(0, mt - 0.15), ring = held && !s.calm ? Math.exp(-u * 8) * Math.cos(u * 24) : 0, tick = u > 0.5 ? Math.max(0, Math.sin(t * 5.2)) * 1.6 : 0;
      return {
        x: lerp(-28, 12, k) + ring * 12, y: lerp(-18, 4, k) + ring * 8, turn: lerp(-0.22, 0.12, k) + ring * 0.09, size: 0.98, flat: held ? ring * 0.4 : 0.7, open: held ? [1.2, 0.86] : [0, 0], sq: held ? [0, 0.3] : [0, 0], slant: [0.1, 0.55], iris: 0.62, cross: held, wince: 0, lead: [0, 0, 0], brow: [[26, -0.35], [-3, 0.8]], cry: 0.5,
        mouth: held ? { w: 13, l: 5 + tick, r: 7 - tick, top: 2, open: 8 + tick, skew: -0.4, tooth: 0 } : { w: 30, l: 8, r: 4, top: 0, open: 26, skew: 0, tooth: 9, tongue: 0.4 }, hand: [78, -34], wrist: -1.42, fingers: HAND.open, elbow: [204, 4], on: 0, faint: 0, press: 1, shoulders: held ? -6 : 0, bow: held ? 1 : 0, 
      };
    },
  };
  const s0calm = () => Stage.calm;
  /*              late  long  back past arc */
  const KID_CUE = {
    open: [0, 0.4, 0, 0], sq: [0, 0.4, 0, 0], slant: [0, 0.4, 0, 0], iris: [0, 0.3, 0, 1], lead: [0, 0.3, 0, 0], cross: [0, 0.3, 0, 0], wince: [0, 0.3, 0, 0], brow: [0.04, 0.5, 0.6, 1.2], mouth: [0.08, 0.6, 0.4, 0.9], cry: [0, 0.8, 0, 0], act: [0, 0.4, 0, 0],
    x: [0.08, 0.86, 1, 1], y: [0.06, 0.86, 1, 1], turn: [0.1, 0.9, 1.4, 1.3], size: [0.08, 0.86, 0.6, 1], flat: [0, 0.02, 0, 0], shoulders: [0.2, 0.8, 1, 1], bow: [0.3, 0.7, 1, 1.6],
    hand: [0.12, 0.8, 1, 0.8, 0.26], elbow: [0.06, 0.86, 1, 0.8, 0.1], wrist: [0.22, 0.78, 1, 1.6], fingers: [0.3, 0.7, 0, 0.7], lhand: [0.1, 0.82, 1, 0.8, 0.2], lelbow: [0.05, 0.86, 1, 0.8], lwrist: [0.2, 0.78, 1, 1.6], lfingers: [0.3, 0.7, 0, 0.7], grip: [0.05, 0.75, 1, 0.8], on: [0, 0.8, 0, 0],
    faint: [0.3, 0.7, 0, 0], torch: [0.2, 0.4, 0, 0], mop: [0.1, 0.3, 0, 0], over: [0, 0.02, 0, 0], sink: [0, 0.6, 0, 0], sweat: [0.2, 0.6, 0, 0], tear: [0.2, 0.6, 0, 0], spout: [0, 0.4, 0, 0], gloom: [0, 0.6, 0, 0], close: [0.1, 0.8, 0.6, 1],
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
    return away > 0 ? mix(q, { x: -26 + j, y: -4, turn: -0.17, size: 0.94, close: [0, 0.78], hand: [112 + j, -106], wrist: -1.3, fingers: HAND.grip, elbow: [184, 10], on: 1, faint: 0, press: 1, shoulders: -6, bow: -0.4 }, away) : q;
  }

  function buildThea() {
    seed(130100); T = { trick: trickster(), act: actor(KID, KID_CUE, KID_TEMPO), look: F.gaze(240), swing: loose(), blow: blows(), hx: -12, hy: -190, k: null, t: -9 };
    // two swags and a parting, held back with rope
    const left = '4,-130! -34,-146 -84,-132 -118,-92 -130,-36 -126,20 -110,52! -130,84 -148,116 -162,154! -132,160! -112,168! -88,140! -58,158! -50,110 -40,60 0,0!';
    T.panel = [left, mirror(left)].map((q) => blot(q, { rough: 0.9, step: 6 }));
    const locks = ['-109,62,.8 -124,104,4.8 -143,146,.8', '-104,64,.8 -111,106,3.4 -117,154,.8', '-98,64,.8 -96,106,4.4 -88,144,.8'];
    T.locks = [all(locks, brush, { rough: 0.4 }), all(locks.map(mirror), brush, { rough: 0.4 })];
    const swag = '3,-130! -7,-100 -34,-76 -70,-56 -92,-34 -97,0 -100,40! -126,30 -134,-40 -104,-114 -40,-146';
    T.swag = [swag, mirror(swag)].map((q) => blot(q, { rough: 0.7, step: 6 }));
    // a curtain, held back: every fold of it runs from the parting to the rope, and none of them cross
    const hair = ['-9,-114,.8 -42,-88,4 -80,-66,4.6 -103,-28,3.6 -106,40,1', '-16,-129,.8 -62,-112,4 -102,-74,4.6 -119,-20,3.6 -111,40,1'];
    const sheen = ['-22,-133,.5 -66,-121,2.4 -106,-82,3 -126,-24,2.4 -116,38,.5', '-4,-104,.5 -26,-74,2.2 -62,-54,2.6 -90,-32,2 -98,6,.5'], ends = '-116,60 -134,96 -150,140 -132,152 -106,156 -86,142 -62,150 -52,112', side = '-98,-112 -122,-80 -131,-36 -128,10 -116,44';
    T.sheen = [0, 1].map((k) => all(sheen.map((q) => (k ? mirror(q) : q)), brush, { rough: 0.3 })); T.ends = [0, 1].map((k) => merge(feather(k ? mirror(ends) : ends, { n: 11, len: [8, 30], w: 9, dir: k ? 1.25 : 1.9, flat: 1 }), feather(k ? mirror(side) : side, { n: 10, len: [10, 34], w: 6, dir: k ? 1.1 : 2.04, flat: 1 })));       // hair is combed, and then it goes where it likes
    T.hair = [0, 1].map((k) => all(hair.map((q) => (k ? mirror(q) : q)), brush));
    T.rope = form('-17,-5 0,-10 17,-5 17,5 0,10 -17,5', { w: [1.4, 3], rough: 0.4 }); T.tassel = form('-5,0! 5,0! 6,8 11,34! -11,34! -6,8', { w: [1.4, 3], rough: 0.4 }); T.tasselLn = all(['-2.2,11,1 -4,32,3', '2.2,11,1 4,32,3'], brush);
    T.neck = blot('-26,90! -24,130 -40,176! 40,176! 26,130 26,90!'); T.body = blot('-196,60! -180,8 -150,-30 -118,-50 -84,-62 -34,-78 30,-78 84,-62 124,-46 156,-12 170,60!');
    // the bow. it is the best actor of the two
    T.loop = form('-5,-5 -20,-21 -44,-29 -68,-21 -77,2 -66,23 -42,23 -18,13 -5,6', { w: [1.6, 4.4], shade: 0.8, rough: 0.5 }); T.fold = all(['-9,-1,.8 -26,-8,5 -47,-7,.8', '-9,4,.8 -24,7,3.6 -38,14,.8'], brush, { rough: 0.3 });
    T.tail = form('-3,4! -15,28 -34,60! -20,55 -8,67! 4,36 6,8!', { w: [1.6, 4.4], shade: 0.8, rough: 0.5 }); T.knot = form('-12,-10 0,-14 12,-9 14,6 7,14 -8,13 -14,5', { w: [1.6, 4], shade: 0.8, rough: 0.5 });
    T.badge = form('-34,-19! 34,-21! 35,18! -33,20!', { w: [1.2, 3], rough: 0.5 });
    T.gloom = blot('-120,-150! 120,-150! 110,44! 84,60 66,42! 48,58 28,46! 10,62 -10,44! -30,58 -50,42! -70,58 -92,44! -112,50!', { rough: 1 });       // and that is the curtain itself, coming down
    T.stray = all(['-10,-128,7 -30,-158,5.4 -62,-162,3.4 -66,-147,.8', '30,-140,3 50,-166,2.6 46,-184,.8', '-122,-60,3 -146,-70,2.4 -152,-90,.8', '124,-50,3 148,-52,2.4 158,-36,.8'], brush, { rough: 0.3 });       // there are always some that will not be directed
    T.lit = pulls(['-168,4,3 -146,-24,8 -112,-42,5|4', '-96,-46,3 -66,-62,7 -34,-68,4|4', '-150,30,3 -136,4,6 -118,-14,3|3'], 1.6);       // the lamp, on her shoulder
    T.shade = feather('34,-126 62,-100 72,-70 50,-53 80,-32 86,6 69,28 80,42 72,60 50,74 52,84 34,94', { n: 24, len: [6, 20], w: 5, dir: Math.PI - 0.25, flat: 1 });       // and where it does not get to
    T.torch = form('-13,-30! 13,-30! 9,22 6,30! -6,30! -9,22', { w: [1.6, 4], shade: 0.8 }); T.lens = form('-22,-56! 22,-56! 14,-30! -14,-30!', { w: [1.6, 4], shade: 0.8 });
    T.card = form('-44,-31! 43,-33! 45,30! -43,32!', { w: [1.2, 3.4], rough: 0.5 });
  }

  /* an eye that is closed. u 1 it hangs .. -1 it laughs */
  function lidded(g, X, Y, u, ink) {
    line(g, [[X(-25), Y(4 + u), 2], [X(0), Y(6 + u * 12), 8], [X(25), Y(4 + u), 2]], ink); for (const k of [-1, 0, 1]) line(g, [[X(k * 13), Y(5 + u * 11 - Math.abs(k) * 2), 3], [X(k * 18), Y(5 + u * 21 - Math.abs(k) * 3), 0.6]], ink);
  }
  /* a round child's eye with her mother's mascara on it. line1: what the lids are drawn in */
  function peeper(g, e, line1, ink, pale, glow, smudge, iris) {
    const f = e.flip, s = e.s, open = clamp(e.open, 0, 1.35), sq = clamp(e.sq || 0), X = (v) => e.x + v * s * f, Y = (v) => e.y + v * s, a = e.ang || 0;
    if (e.wince > 0.5) { line(g, [[X(-26), Y(-13), 2], [X(20), Y(2), 9, 1], [X(-24), Y(15), 2]], line1); line(g, [[X(24), Y(-10), 0.6], [X(29), Y(2), 3], [X(24), Y(12), 0.6]], line1); return; }
    if (smudge > 0.05) S0.smudge.fill(g, ink, (x, y, o) => { o[0] = X(x * (0.6 + 0.4 * smudge)); o[1] = Y(y * (0.6 + 0.4 * smudge)); });
    const top = lerp(8, -24, open), bot = lerp(8, 22, clamp(open * 1.8)) - sq * 17 * clamp(open * 2), O = [-26, 4 - a * 3], I = [25, 6 + a * 4], tc = 2 * top - 5, bc = 2 * bot - 5;
    if (open < 0.06) { lidded(g, X, Y, sq > 0.5 ? -1 : 1, smudge > 0.05 ? pale : line1); return; }
    const path = () => { g.beginPath(); g.moveTo(X(O[0]), Y(O[1])); g.quadraticCurveTo(X(-2 + a * 4), Y(tc), X(I[0]), Y(I[1])); g.quadraticCurveTo(X(0), Y(bc), X(O[0]), Y(O[1])); g.closePath(); };
    path(); g.fillStyle = glow || pale; g.fill(); g.save(); path(); g.clip();
    const r = 15 * e.iris * s, ix = X(0) + e.look.x * 12 * s, iy = Y(lerp(top, bot, 0.55)) + e.look.y * 8 * s; dot(g, ix, iy, r, r, ink); if (iris && r > 5 && !glow) { dot(g, ix, iy, r * 0.84, r * 0.84, iris); dot(g, ix, iy, r * 0.5, r * 0.5, ink); } if (r > 5) { dot(g, ix - r * 0.32, iy - r * 0.3, r * 0.3, r * 0.34, pale); dot(g, ix + r * 0.4, iy + r * 0.42, r * 0.14, r * 0.14, pale); }
    g.restore(); if (smudge > 0.05) { path(); g.lineWidth = 2.4; g.strokeStyle = ink; g.stroke(); }
    const q = (k) => { const v = 1 - k; return [X(v * v * O[0] + 2 * v * k * (-2 + a * 4) + k * k * I[0]), Y(v * v * O[1] + 2 * v * k * tc + k * k * I[1])]; };
    line(g, [[...q(0), 4], [...q(0.25), 8], [...q(0.55), 8.5], [...q(0.85), 6.5], [...q(1), 2]], line1); if (!(smudge > 0.05)) line(g, [[X(-20), Y(top - 6), 0.8], [X(-2), Y(top - 11), 3], [X(18), Y(top - 6 + a * 4), 0.8]], line1);
    line(g, [[X(-22), Y(lerp(O[1], bot, 0.5)), 0.8], [X(0), Y(bot + 0.4), 3.6], [X(21), Y(lerp(I[1], bot, 0.55)), 0.8]], line1); for (const k of [0.04, 0.2]) { const p = q(k); line(g, [[...p, 4], [p[0] - 8 * s * f, p[1] - (k > 0.1 ? 9 : 5) * s, 0.6]], line1); }
  }
  /* the face. q: a pose's face plus {look, lit 0..1, glow, tears, mute: no mouth}. ink, pale: the two colors of it. c: {dark, on, cheek, lips, iris} what the half that is not in the light is
     painted in, and what is drawn on it. half: false leaves the split out */
  function face(g, q, ink, pale, half = true, c = { dark: ink, on: pale }) {
    const m = { ...q.mouth }, drop = Math.max(0, m.open - 14) * 0.9, jaw = (x, y, o) => { const k = smooth(36, 104, y); o[0] = x * (1 - drop * 0.0016 * k); o[1] = y + drop * k; }, lit = q.lit || 0, dark = q.gloom > 0.5 || lit > 0.4, on = c.on;
    S0.face.draw(g, pale, ink, jaw);
    S0.face.within(g, () => { if (c.cheek) { dot(g, -70, 57 + drop * 0.1, 18, 16, c.cheek); at(g, -1, 5 + drop * 0.1, 0, 1, () => S0.curl.fill(g, c.lips)); } if (half) { if (c.dark !== pale) S0.half.fill(g, c.dark, jaw); S0.shade.fill(g, ink, jaw); T.shade.fill(g, ink, jaw); } const k = Math.max(q.gloom || 0, lit); if (k > 0.02 && T.gloom) at(g, 0, (k - 1) * 110 - 72, 0, 1, () => T.gloom.fill(g, ink)); }, jaw);
    for (const [i, x, flip] of [[0, -42, 1], [1, 43, -1]]) {
      const inv = half && i === 1, look = q.cross ? { x: lerp(q.look.x, i ? -1.05 : 1.05, q.cross), y: lerp(q.look.y, 0.3, q.cross) } : q.look, e = { x, y: 12, flip, s: 1.12, open: lerp(q.open[i], 1.2, lit), sq: q.sq[i] * (1 - lit), ang: q.slant[i], iris: q.iris * (1 - lit * 0.7), look, wince: q.wince * (1 - lit) };
      peeper(g, e, inv ? on : ink, ink, pale, lit > 0.3 ? q.glow : null, inv ? 0 : q.smudge === undefined ? 1 : q.smudge, c.iris);
      F.brow(g, x + 2 * flip, 2, { up: q.brow[i][0], ang: q.brow[i][1], arch: 0.5, w: 1.05, s: 1, flip }, inv ? on : ink);
    }
    // it only runs on the side people can see
    if (q.cry > 0.03 && !dark) for (const [x, l, w, late] of [[-62, 30, 7.4, 0.2], [-39, 58, 10.5, 0], [-25, 30, 5.4, 0.34]]) { const k = smooth(0, 1, q.cry * 1.25 - late), y1 = 38 + l * k; if (k > 0.03) { line(g, [[x, 34, w * 1.5], [x, lerp(34, y1, 0.45), w * 0.7], [x, y1, w]], ink); dot(g, x, y1, w * 0.6, w * 0.76, ink); } }
    if (!dark) S0.freckles.fill(g, ink);
    if (half) { S0.nose.fill(g, ink); g.save(); S0.half.clip(g); S0.nose.fill(g, on); g.restore(); } else S0.nose.fill(g, ink);
    if (q.mute) return;
    g.save(); g.translate(1, 70); F.mouth(g, m, { ink, teeth: pale, tongue: c.lips || pale }, { n: 6, gapAt: m.open > 13 ? 2 : undefined });       // the gap shows when she means it
    if (half && !dark && on !== ink) {                         // black lips on a black cheek: what the light finds of them, a line that begins at the crack and gives out at the corner
      const low = (m.top + Math.max(0, m.open) - (m.l + m.r) * 0.125) / 0.75, B = (k) => { const v = 1 - k, a = v * v * v, b = 3 * v * v * k, d = 3 * v * k * k, e = k * k * k, W = m.w; return [a * W + b * W * 0.95 - d * W * 0.95 - e * W, a * m.r + b * lerp(m.r, low, 0.98) + d * lerp(m.l, low, 0.98) + e * m.l]; }, Q = [];
      if (m.open < 4) Q.push([5, m.top + 1, 0.6], [m.w * 0.6, lerp(m.top, m.r, 0.4) + 1, 3], [m.w + 3, m.r, 0.8]); else for (const [k, w, e] of [[0.485, 0.5, 5], [0.38, 2.6, 5.4], [0.24, 3.8, 5.4], [0.1, 3, 5], [0, 1, 5]]) { const p = B(k), n = Math.atan2(p[1] - m.top - m.open * 0.3, p[0] * 0.8); Q.push([p[0] + Math.cos(n) * e, p[1] + Math.sin(n) * e, w]); }
      line(g, Q, on);
    }
    if (m.l < 0 && (!half || m.w < 38)) line(g, [[-m.w - 4, m.l - 9, 0.5], [-m.w - 9, m.l, 3], [-m.w - 5, m.l + 9, 0.5]], ink); if (m.r < 0 && (!half || m.w < 38)) line(g, [[m.w + 6, m.r - 11, 0.5], [m.w + 12, m.r, 3], [m.w + 8, m.r + 9, 0.5]], half ? on : ink);
    g.restore();
    starAt(g, half ? 59 : 71, half ? 47 : 60, 7.4, half ? on : ink);
  }

  /* where everything of her is right now. Asked by the room, by her and by her hand: whoever comes first in a frame moves the clock */
  function play(s, t) {
    const sc = s.mood === 'idle' || !KID[s.mood] ? playing(BILL, RUN, t) : null, act = T.act; let p = act(s, t, sc && sc[0], sc && sc[1]); const M = T.swing; if (t !== T.t || act.jump) M.tick(t - T.t, act.jump); T.t = t;
    const v = M('load', sc || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0, 1.7, 0.85); if (v > 0.02) p = nervous(p, v, t); const trick = T.trick(s, t, s.mood === 'think' && v < 0.7); if (trick.wrist) p = { ...p, wrist: p.wrist + trick.wrist };
    const r = T.blow(s, t), hit = T.blow.hit, live = p.act, breath = Math.sin(t * 1.5), sway = (Math.sin(t * 0.7) * 0.6 + Math.sin(t * 0.43 + 1) * 0.4) * live, sob = p.cry * live * (sc && sc[0] === 'swoon' && v < 0.4 ? Math.max(0, Math.sin(t * 6.3)) * Math.max(0, Math.sin(t * 0.9)) : 0);
    const turn = p.turn + sway * 0.03 + r * 0.11, x = p.x + sway * 5 + r * 15, y = p.y - breath * 1.6 + sob * 4 - s.beat * 3 - r * 14, hx = -12 + x, hy = -184 + y, bx = M('bx', x * 0.34, 1.7, 0.5), by = M('by', p.shoulders - breath * 1.2 - sob * 3 - r * 5, 2.2, 0.4);
    const k = { p, t, trick, r, hit, sway, breath, sob, hx, hy, turn, bx, by, sc, load: v, flat: p.flat * 0.09 + hit * 0.11, hdx: clamp(M('hx', hx, 2.1, 0.24) - hx, -60, 60), hdy: clamp(M('hy', hy + p.sink, 2.4, 0.26) - hy - p.sink, -44, 44), ht: M('ht', turn, 1.9, 0.22), tas: M('tas', turn - (M('hx', hx) - hx) * 0.018, 1.5, 0.13), flop: M('flop', p.bow + r * 0.8 - (M('by', by) - by) * 0.03, 2.6, 0.18), limp: clamp(M('limp', p.hand[0] * 0.01, 2.2, 0.2) - p.hand[0] * 0.01, -0.9, 0.9) };
    k.mop = { glad: M('mg', { smug: 1, roar: 1, hurt: -1.4, dying: -1.4 }[s.mood] || -0.9, 2.4, 0.4), wide: M('mw', s.mood === 'hurt' || s.mood === 'dread' || v > 0.5 ? 1 : 0, 3, 0.5), look: M('ml', s.mood === 'crossed' || (sc && sc[0] === 'aside') ? 1 : 0, 3, 0.5), sway: M('ms', r * 0.09, 1.3, 0.12) };
    const dx = (hx + 12) * p.on, dy = (hy + 184) * p.on; k.H = [p.hand[0] + dx, p.hand[1] + dy]; k.E = [p.elbow[0] + dx * 0.4, p.elbow[1] + dy * 0.4]; k.LH = [p.lhand[0] + dx, p.lhand[1] + dy]; k.LE = [p.lelbow[0] + dx * 0.4, p.lelbow[1] + dy * 0.4]; { const n = tight() * smooth(90, 170, k.H[0]) * (1 - p.on); if (n) { k.H[0] += n; k.E[0] += n; } } k.S = [112 + bx, -30 + by]; k.LS = [-112 + bx, -30 + by];
    T.hx = hx * 0.9; T.hy = hy + p.sink * 0.6; return (T.k = k);
  }

  function student(g, t, s) { const w = tide(s, t), k = play(s, t); flooded(g, w, (c) => her(g, t, s, k, c)); }
  function her(g, t, s, k, c) {
    const { p, r, hx, hy, bx, by } = k, lit = clamp((s.morph || 0) * 6), jig = s.calm ? 0 : 1, z = 1.0 * p.size, sx = z * (1 + k.flat), sy = z * (1 - k.flat * 1.1);
    g.save(); g.translate(noise1(t * 40, 6) * 5 * k.hit * jig, p.sink);
    at(g, bx, by, 0, 1, () => { T.body.fill(g, INK); T.lit.fill(g, c.rim); });
    // ---- the head, and everything that hangs off it a little later
    const head = (fn) => { g.save(); g.translate(hx, hy); g.rotate(k.turn * (1 - lit)); g.translate(0, 100); g.scale(sx, sy); g.translate(0, -100); fn(); g.restore(); };
    const hang = (x, y, o) => { const d = clamp((y + 70) / 235), e = clamp((y - 36) / 124); o[0] = x + k.hdx * d * 1.15 - k.ht * 118 * e + (Math.sin(t * 1.25 - 0.7 + y * 0.01) * 4 * p.act + Math.sin(t * 2.1 + y * 0.03) * 1.6) * d; o[1] = y + k.hdy * d * 0.9 + Math.sin(t * 1.7 + x * 0.04) * 1.6 * d; };
    head(() => { T.stray.fill(g, INK, hang); T.neck.fill(g, INK); for (const i of [0, 1]) { T.ends[i].fill(g, INK, hang); T.panel[i].fill(g, INK, hang); T.locks[i].fill(g, c.hair, hang); } });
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
      if (p.tear > 0.1) for (const q1 of [0, 0.5]) { const u1 = (t * 0.9 + q1) % 1; F.drop(g, -46 - u1 * 24, 37 + u1 * 62 - Math.sin(u1 * 3) * 14, 7 * p.tear * Math.min(1, u1 * 4), 1.9, c.lit, INK); }
      const well = p.spout * (1 - clamp(Math.max(p.open[0], p.open[1]) * 3)); if (well > 0.05) spout(g, t, well, c.lit);
      if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-42, 12, 28], [43, 12, 28]], mouth: [1, 68 + q.mouth.top, Math.max(26, q.mouth.w * 0.9)], chin: [0, 108 + Math.max(0, q.mouth.open - 14) * 0.9], brow: [0, -44, 52], top: [0, -92, 82, 62] });
    });
    if (p.mop > 0.5) at(g, 50 + (s.calm ? 0 : Math.sin(t * 36) * 1.4), -132, 0.05 + Math.sin(t * 31) * 0.012 * jig, 1.72, () => mop(g, c, { glad: -1, wide: 1, look: 0 }));
    if (p.grip < 0.5) arm(g, t, s, k, c, -1);
    if (p.over < 0.5) arm(g, t, s, k, c, 1);
    g.restore();
  }
  /* the bow round her neck. up it is pleased, down it is not, and it is always the last to hear */
  function ribbon(g, k, c, x, y) {
    const f = clamp(k.flop, -1.6, 1.6), dotted = (list) => { for (const [a, b, q] of list) dot(g, a, b, q, q, c.dots); };
    at(g, x, y, k.turn * 0.25, 1, () => {
      for (const d of [-1, 1]) { const sw = -k.tas * 0.5 + d * 0.06 - k.r * 0.2 * d, wag = (px, py, o) => { const e = clamp((py - 4) / 60), a = sw * e * 1.4 + 0.05 * Math.sin(k.t * 1.7 + py * 0.05) * e; o[0] = d * px * -1 * (d < 0 ? 1 : 0.94) + a * 40; o[1] = py * (d < 0 ? 1 : 0.9); }; T.tail.draw(g, c.bow, INK, wag); T.tail.within(g, () => { const o = [0, 0]; for (const [a, b] of [[-8, 20], [-4, 38], [-20, 44], [-14, 58], [-27, 58]]) { wag(a, b, o); dot(g, o[0], o[1], 3.7, 3.7, c.dots); } }, wag); }
      for (const d of [-1, 1]) at(g, 0, 0, d * -0.34 * f + d * 0.04 * Math.sin(k.t * 2.3), 1, () => { g.scale(-d, 1); T.loop.draw(g, c.bow, INK); T.loop.within(g, () => { dotted([[-28, -16, 4.6], [-51, -17, 5], [-67, -3, 4.8], [-54, 11, 5], [-33, 15, 4.4]]); }); T.fold.fill(g, INK); });
      T.knot.draw(g, c.bow, INK); dotted([[-4, -4, 4], [6, 4, 4]]);
    });
  }
  /* municipal, almost. two of them. It comes out of the closed eye and nowhere else: below the lid there is no water, and the lashes lie on top of it */
  function spout(g, t, k, pale) {
    for (const d of [-1, 1]) {
      g.save(); g.beginPath(); g.moveTo(d * 8, -400); g.lineTo(d * 8, 17); g.lineTo(d * 15, 17.6); g.quadraticCurveTo(d * 42.5, 46.4, d * 70, 17.6); g.lineTo(d * 92, 17); g.lineTo(d * 92, 500); g.lineTo(d * 420, 500); g.lineTo(d * 420, -400); g.closePath(); g.clip();
      const w = Math.sin(t * 23 + d) * 3, X = (v) => d * (44 + v * k), b = Math.sin(t * 31 + d * 2) * 2.5, q = [[X(-8), 48, 30], [X(2), 18, 27], [X(26), -16 * k, 21 + b], [X(70), -40 * k + w, 25 - b], [X(118), -12 * k + w, 29 + b], [X(142), 60 + w, 27 - b], [X(148), 150, 22 + b], [X(149), 290, 20 + b]];
      const f = 0.6 + 0.5 * k; line(g, q.map((v) => [v[0], v[1], v[2] * f + 8]), INK); line(g, q.map((v) => [v[0], v[1], v[2] * f]), pale);      // water is white. black it was two thin arms with claws
      line(g, [[X(50), -28 * k, 0.6], [X(86), -28 * k + w, 4], [X(116), 6 * k + w, 3.4], [X(130), 56 + w, 0.6]], INK); line(g, [[X(134), 34 + w, 0.6], [X(145), 78 - w, 3.6], [X(146), 118, 0.6]], INK);
      for (let i = 0; i < 4; i++) { const u = (t * 1.7 + i * 0.27) % 1, r = (21 - (i % 2) * 6) * k * (u < 0.15 ? u / 0.15 : 1 - u * 0.35); if (r > 1.5) F.drop(g, X(86 + i * 9) + d * u * (40 + i * 12), -46 * k - (46 + (i % 3) * 16) * Math.sin(u * 2.7) * k + u * u * 60, r, d > 0 ? 0.2 + u * 1.3 : Math.PI - 0.2 - u * 1.3, pale, INK); }
      g.restore(); const E = (v) => d * (42.5 - v * 1.12), L = (v) => 12 + v * 1.12; if (d > 0) lidded(g, E, L, 1, INK); else { line(g, [[E(-25), L(-1), 2], [E(0), L(12), 7], [E(25), L(-1), 2]], INK); lidded(g, E, L, 1, pale); }      // in all that mascara the lid is the light one
    }
  }
  /* on, and off. and on */
  const run = (u) => (u < 0.6 ? 0.1 : u < 3 ? smooth(0.6, 3, u) * 0.9 + 0.1 : 1);
  /* what you put under your chin when you want to be somebody else */
  function torch(g, c) { const [a, b] = c.prop ? [C.accent, INK] : [INK, PAPER]; T.torch.draw(g, a, b); T.lens.draw(g, a, b); g.fillStyle = c.lit; g.beginPath(); g.ellipse(0, -56, 21, 6, 0, 0, TAU); g.fill(); }

  /* her arm: a sleeve, a bit of skin, and a glove that was made for somebody else. d 1 the one she acts with, -1 the other */
  function arm(g, t, s, k, c, d, S = d > 0 ? k.S : k.LS, E = d > 0 ? k.E : k.LE, H = d > 0 ? k.H : k.LH, w = d > 0 ? k.p.wrist : k.p.lwrist, f = d > 0 ? k.p.fingers : k.p.lfingers, z = 1.04) {
    const p = k.p, hem = to(S, E, 0.3), l = Math.hypot(H[0] - E[0], H[1] - E[1]) || 1; dot(g, hem[0], hem[1] - 2, 36, 36, INK);       // the dress goes down to the cuff, and no lamp shines between them
    const a = sleeve(g, S, E, H, [54, 46, 31 * z], c.arm); dot(g, S[0], S[1] - 3, 40, 40, INK);
    band(g, a.up, 0, 0.3, INK, 4.6, 0); band(g, a.up, 0.27, 0.45, INK, 3, 7); band(g, a.up, 0.31, 0.41, c.lit, 0, 7);
    if (d > 0 && p.mop < 0.5 && p.torch < 0.5) at(g, (Stage.view.side ? 84 : 72) + k.bx, (Stage.view.side ? -45 : -22) + k.by, 0.07, 0.94, () => { T.badge.draw(g, c.tag, INK); write(g, 'TREE', 0, -8, 18, c.word, 0, 'Thick'); write(g, 'no. 2', 0, 8, 16, c.word); });       // her part
    wrist(g, E, H, w, z, c.glove); if (c.arm.fill === INK) flesh(g, hull([[...to(H, E, Math.min(0.5, 27 / l)), 31 * z], [...to(H, E, 3 / l), 30 * z]], { end: 0 }), INK);       // black on black: where the line of the wrist runs inside the sleeve it is nobody's edge
    if (f.stick > 0.5 || d > 0 && p.torch > 0.5) { const lit = d > 0 && p.torch > 0.5; grasp(g, H, w + d * 1.45, z, d, lit ? 13 : p.mop > 0.5 ? 7 : 9, c.glove, lit ? (q) => at(q, 0, 2, 0, 1.16 / z, () => torch(q, c)) : p.mop > 0.5 ? (q) => { line(q, [[0, -34, 19], [0, 36, 19]], c.prop ? C.ink : INK); line(q, [[0, -34, c.prop ? 12.4 : 3.4], [0, 36, c.prop ? 12.4 : 3.4]], c.prop ? C.accent : PAPER); } : (q) => { line(q, [[-4, -48, 20], [0, 0, 19], [3, 34, 15], [-2, 54, 3]], INK); line(q, [[-5, -46, 1], [0, 0, 4], [3, 34, 3.6], [-1, 48, 0.8]], c.hair); }); return; }
    glove(g, H[0], H[1], w, z, d * (2 * f.front - 1), f, c.glove, { limp: d > 0 ? k.limp : 0, card: d > 0 && k.trick.on ? (q) => k.trick.card(q, () => { T.card.draw(q, c.lit, INK); write(q, 'CRY', 0, -6, 30, INK, -0.02, 'Thick'); }, () => { T.card.draw(q, c.lit, INK); star5(q, INK); }) : null });
  }
  /* the hand on the page. When she faints it goes limp, and checks with one finger whether anybody noticed */
  function studentHand(g, t, s) { const w = tide(s, t), k = play(s, t); flooded(g, w, (c) => { if (k.p.grip >= 0.5) onPage(g, t, s, k, c); if (k.p.over >= 0.5) { g.save(); g.translate(0, k.p.sink); arm(g, t, s, k, c, 1); g.restore(); } }); }
  /* where the edge of the page is, and everything below it cut away */
  function edgeOf() { const v = Stage.view; if (v.side) return () => (v.foot - v.desk) / v.s; const h = -v.pageH / 2, a = Stage.pageToScene(-200, h), b = Stage.pageToScene(200, h), m = (b.y - a.y) / (b.x - a.x); return (x) => a.y + (x - a.x) * m; }
  const above = (g, y) => { g.beginPath(); g.moveTo(-600, -700); g.lineTo(600, -700); g.lineTo(600, y(600) + 1); g.lineTo(-600, y(-600) + 1); g.closePath(); g.clip(); };
  /* across her black fingers lie on a black panel: one pale line goes all the way round each of them. In grip()'s own units, and they move as grip() moves them */
  const LONG = [[-97, -20, -109, 12, -109, 42, -102, 61, 32], [-55, -33, -63, 8, -63, 50, -57, 76, 36], [-9, -36, -13, 7, -12, 54, -6, 84, 37], [35, -25, 39, 11, 39, 48, 33, 71, 35]];
  function rims(h, how, up) {
    const k = 0.5 + how.slim * 0.5, X = (x) => -36 + (x + 36) * k; LONG.forEach((f, i) => {
      const b = Math.sin(clamp(Math.max(how.drum(i), clamp(up * 2.4 - (3 - i) * 0.16))) * Math.PI / 2), z = (i - 1.5) * b, w = f[8] * how.slim * 0.5 - 1, y0 = f[3] - 8 * b, m = [X(f[4]) + z * 3, f[5] - 24 * b - how.press * 2], e = [X(f[6]) + z * 8, f[7] - 38 * b + how.press * 4];
      line(h, [[X(f[2]) - w, y0 - 6, 0.8], [m[0] - w * 0.98, m[1], 5], [e[0] - w * 0.72, e[1] + w * 0.3, 5.4], [e[0], e[1] + w * 1, 5.4], [e[0] + w * 0.78, e[1] + w * 0.3, 5], [m[0] + w, m[1], 4], [X(f[2]) + w, y0 - 2, 0.8]], PAPER);
    });
  }
  /* four fingers of a long glove over the edge, and the arm comes round from her shoulder. Black satin shows where the light runs along it */
  function onPage(g, t, s, k, c) {
    const p = k.p, up = smooth(0, 1, Math.max(s.lift, clamp((1 - p.grip) * 1.8))); if (up > 0.985) return;
    const v = Stage.view, q = v.side ? corner(76, -20) : corner(110, -7), z = 0.66, S = k.LS, E = [v.side ? Math.min(q.x - 190, v.l - 40) : q.x - 190, -34 + 40 * up], fill = c.glove.fill, dark = fill === INK, faint = clamp(p.faint - s.hurt * 2) * (1 - up), u = s.mood === 'dying' ? s.moodT - 1.6 : t % 6.2, look = (k.sc || s.mood === 'dying') && u > 4 && u < 5.4 ? Math.sin((u - 4) / 1.4 * Math.PI) : 0;
    const tap = (i) => Math.max(faint * (i === 3 ? 0.9 * look : 0), p.drum > 0.05 ? 0.5 * p.drum * Math.max(0, Math.sin(t * 9 - (3 - i) * 0.9)) : 0);
    if (up < 0.5) sill(g, () => { const a = hull([[...S, 54], [...to(S, E, 0.5), 50], [...E, 48]], { step: 8, start: 1 }), sh = { ink: c.arm.ink, w: c.arm.w, sx: Math.cos(c.arm.shade), sy: Math.sin(c.arm.shade) }; rind(g, a, sh, 0.02, 0.3); flesh(g, a, fill); dot(g, S[0], S[1] - 3, 40, 40, INK); band(g, a, 0, 0.24, INK, 4.6, 0); band(g, a, 0.21, 0.38, INK, 3, -7); if (!v.side) band(g, a, 0.25, 0.34, c.lit, 0, -7); });
    const how = { s: z, slim: 0.84, lift: up, drum: tap, press: p.press + s.hurt - faint * 0.6 }, x = q.x, y = q.y + p.sink * 0.06, sleeved = (d, col) => (h) => line(h, [...(v.side ? [[-900, -60 - d, 92 + d]] : []), [-330, -40 - d, 88 + d], [-240, -26 - d, 84 + d], [-150, -20 - d, 82 + d]], col);
    if (dark) F.grip(g, x - 2.4, y - 3.6, { fill: PAPER, ink: PAPER, nail: PAPER, hi: PAPER }, { ...how, arm: sleeved(2, PAPER) });       // black satin on a black dress: first the light, then the hand in front of it
    F.grip(g, x, y, { fill, ink: INK, nail: fill, hi: fill }, { ...how, arm: (h) => { if (!dark) sleeved(8, INK)(h); sleeved(0, fill)(h); },
      over: (h) => { if (dark && v.side) return rims(h, how, up); if (dark) for (const [a, b] of [[-84, -87], [-38, -39], [9, 13]]) line(h, [[a + 3, -36, 0.8], [a, -8, 5], [b, 26, 5], [b, 44, 0.8]], PAPER); } });
  }

  /* ================================================================ STAGE
     An opera house at night, seen from the first row. Nobody has paid for more than the footlights, so everything is lit from below and the top of every fold is black.
     In the middle the big curtain, and on it one lime spot that is always a little late. On our left the wings: a catwalk, a ladder, and two puppets on their hooks. On our right the boxes. Box Five is reserved.
     In the second round the curtain burns, and there he keeps everybody he has ever been. It does not end anywhere */
  const LOW = { wall: '#2e0811', red: '#650a1e', rose: '#a8566a', lime: '#74841f', pale: '#a99d88' };       // the five colors again, out of the light
  /* where things are, for a window this wide. X the curtain goes from -X to X, then a pillar, and from S outwards there is what one sees past it */
  const scenery = (v) => { const r = Math.min(v.r, 394), X = clamp(r - 126, 168, 252); return { r, X, S: X + 30, w: Math.max(0, r + 14 - X - 30) }; };
  const put = (s, x, y, a = 0, z = 1, f = 1) => s.split(' ').map((q) => { const m = q.match(/^(-?[\d.]+),(-?[\d.]+)(?:,([\d.]+))?(!?)$/), u = m[1] * z * f, v = m[2] * z; return `${(x + u * Math.cos(a) - v * Math.sin(a)).toFixed(1)},${(y + u * Math.sin(a) + v * Math.cos(a)).toFixed(1)}${m[3] ? ',' + (m[3] * z).toFixed(2) : ''}${m[4]}`; }).join(' ');       // the same stroke somewhere else
  /* the big curtain. lit: as it looks where the spot is on it */
  const PLEATS = [-262, -222, -192, -148, -112, -78, -34, 2, 46, 80, 118, 156, 190, 232, 268];
  function folds(g, X, lit) {
    g.save(); g.beginPath(); g.rect(-X - 2, -520, X * 2 + 4, 530); g.clip(); g.fillStyle = lit ? C.accent : C.ink; g.fillRect(-X - 4, -520, X * 2 + 8, 540); const Q = rnd(137);
    for (let i = 0; i < PLEATS.length - 1; i++) {
      const a = PLEATS[i], b = PLEATS[i + 1], w = b - a, c = (a + b) / 2 + Q.range(-2, 2), top = -Q.range(190, 300); if (c + w < -X || c - w > X) continue;
      if (lit) { brush(`${c + w * 0.3},-500,${w * 0.26} ${c + w * 0.33},-240,${w * 0.18} ${c + w * 0.28},20,${w * 0.3}`, { rough: 1.2, step: 9 }).fill(g, LOW.lime); brush(`${b},-500,${w * 0.16} ${b + 2},-240,${w * 0.1} ${b - 1},20,${w * 0.24}`, { rough: 1.3, step: 8 }).fill(g, C.ink); feather(`${b - w * 0.06},14 ${b - w * 0.02},-240 ${b - w * 0.05},-470`, { n: 15, len: [22, 52], w: 6, dir: -Math.PI / 2 - 0.2, flat: 1 }).fill(g, C.ink); continue; }
      // every fold is a dark red, the light comes up it like a flame, and its edge is the last thing that one sees of it. Above that the house is black
      brush(`${c},16,${w * 0.84} ${c + 2},-150,${w * 0.66} ${c - 1},${top - 20},${w * 0.34} ${c + 1},${top - 130},1`, { rough: 1.5, step: 8 }).fill(g, LOW.red); brush(`${c - w * 0.04},16,${w * 0.66} ${c - w * 0.1},-70,${w * 0.5} ${c - w * 0.06},${top * 0.55},${w * 0.26} ${c},${top * 0.95},.6`, { rough: 1.6, step: 7 }).fill(g, C.deep);
      brush(`${c - w * 0.26},12,${2 + w * 0.06} ${c - w * 0.3},${top * 0.3},${1.2 + w * 0.05} ${c - w * 0.22},${top * 0.66},.6`, { rough: 1, dry: 0.14 }).fill(g, C.hot);
      feather(`${c + w * 0.44},14 ${c + w * 0.34},-150 ${c + w * 0.2},${top - 60}`, { n: 13, len: [26, 70], w: 7, dir: -Math.PI / 2 - 0.16, flat: 1 }).fill(g, C.ink);
    }
    if (!lit) { blot('-290,-530! 290,-530! 290,-372! -290,-368!', { rough: 2 }).fill(g, C.ink); feather('-282,-376 0,-366 282,-376', { n: 64, len: [20, 96], w: 15, dir: Math.PI / 2 - 0.04, flat: 1 }).fill(g, C.ink); }
    // what it ends in: a border, and a fringe he could not afford
    brush(`-280,-30,7 0,-28,7 280,-30,7`, { rough: 1.2 }).fill(g, lit ? C.ink : LOW.lime); for (let x = -272, i = 0; x < 276; x += 12.5, i++) blot(`${x - 4.6},-22! ${x + 4.6},-22! ${x + 5.6},${-5 - (i % 3)}! ${x - 5},${-4 - (i % 2) * 2}!`, { rough: 0.5 }).fill(g, lit ? C.ink : i % 4 ? LOW.lime : C.accent);
    g.restore();
  }
  function swags(g, X) {                                                    // over it, and nearly black: three of them, and the cord they are hemmed with
    for (let i = -2; i <= 2; i++) { const x = i * 124, y = i % 2 ? -338 : -326; blot(`${x - 68},-530! ${x + 68},-530! ${x + 66},${y - 40}! ${x + 38},${y - 9} ${x},${y} ${x - 38},${y - 9} ${x - 66},${y - 40}!`, { rough: 1.4 }).fill(g, C.ink); for (const [k, w, c] of [[6, 9, LOW.red], [0, 3.4, LOW.lime]]) brush(`${x - 62},${y - 42 - k},1 ${x - 36},${y - 13 - k},${w} ${x},${y - 4 - k},${w} ${x + 36},${y - 13 - k},${w} ${x + 62},${y - 42 - k},1`, { rough: 0.9 }).fill(g, c); for (const d of [-1, 1]) brush(`${x + d * 50},${y - 58},1 ${x + d * 22},${y - 92},3 ${x + d * 30},-500,1`, { rough: 1, dry: 0.3 }).fill(g, C.deep); for (let k = -4; k < 5; k++) brush(`${x + k * 13},${y - 2 - k * k * 1.7},2.4 ${x + k * 13},${y + 11 - k * k * 1.7},4.4`, { rough: 0.4 }).fill(g, LOW.lime); }
  }
  /* what holds the house up: fluted, with a little gold, and lit from below like everything */
  function pillar(g, d, X) {
    const x = d * (X + 15); blot(`${x - 22},-530! ${x + 22},-530! ${x + 20},10! ${x - 20},10!`, { rough: 1.4 }).fill(g, C.ink); for (const k of [-9, 0, 9]) brush(`${x + k},6,5 ${x + k},-150,4 ${x + k},-300,2.6 ${x + k},-470,1`, { rough: 0.9, dry: 0.12 }).fill(g, k ? LOW.red : C.deep);
    brush(`${x - d * 13},4,3.4 ${x - d * 13.5},-120,2.4 ${x - d * 13},-236,.7`, { rough: 0.7, dry: 0.16 }).fill(g, C.hot); feather(`${x + d * 14},4 ${x + d * 14},-170 ${x + d * 13},-340`, { n: 26, len: [7, 20], w: 10, dir: -Math.PI / 2 - d * 0.7, flat: 1, flip: d > 0 ? 0 : 1 }).fill(g, C.ink);
    for (const [y, w, c] of [[-286, 24, LOW.lime], [-276, 20, C.ink], [-268, 22, LOW.lime], [-44, 22, LOW.lime], [-32, 25, C.accent], [-20, 24, LOW.lime]]) brush(`${x - w},${y},5 ${x + w},${y},5`, { rough: 0.6 }).fill(g, c);
  }
  /* ---- our left: the wings. Everything hangs from somewhere up there */
  function paintWings(g, q) {
    const a = -q.S, b = -q.r - 24; if (q.w < 20) return; g.save(); g.beginPath(); g.rect(b, -530, a - b, 540); g.clip(); g.fillStyle = C.ink; g.fillRect(b, -530, a - b, 550);
    // the back wall: bricks, as far as the light gets
    const Q = rnd(141); for (let y = -8, i = 0; y > -250; y -= 17, i++) for (let x = a + 14 - (i % 2) * 15; x > a - q.w * 0.62; x -= 30) { if (Q() < 0.3 + i * 0.07 || i > 8) continue; blot(`${x - 26},${y - 12}! ${x - 1},${y - 12}! ${x - 1},${y}! ${x - 26},${y}!`, { rough: 0.8 }).fill(g, i < 3 ? LOW.red : LOW.wall); } feather(`${b - 10},-196 ${a + 10},-210`, { n: 20, len: [30, 120], w: 15, dir: Math.PI / 2, flat: 1 }).fill(g, C.ink);
    // a ladder, and the catwalk it goes to
    const l = a - q.w * 0.8; for (const s of [`${l - 9},6,6 ${l - 7},-250,4.6`, `${l + 13},6,6 ${l + 11},-250,4.6`]) { brush(s.replace(/,(6|4.6)(?=\s|$)/g, ',11'), { rough: 0.8 }).fill(g, C.ink); brush(s, { rough: 0.8 }).fill(g, LOW.red); } for (let y = -14; y > -240; y -= 21) { brush(`${l - 11},${y},8 ${l + 15},${y},8`, { rough: 0.6 }).fill(g, C.ink); brush(`${l - 9},${y},3.6 ${l + 13},${y},3.6`, { rough: 0.6 }).fill(g, LOW.red); }
    blot(`${b - 10},-270! ${a + 10},-264! ${a + 10},-242! ${b - 10},-246!`, { rough: 1 }).fill(g, C.ink); brush(`${b - 8},-247,5 ${a + 8},-243,5`, { rough: 0.9 }).fill(g, C.deep); brush(`${b - 8},-242.5,1.6 ${a + 8},-239,2`, { rough: 0.7 }).fill(g, C.hot); for (let x = a - 12; x > b; x -= 27) { brush(`${x},-262,3 ${x},-306,3`, { rough: 0.5 }).fill(g, LOW.red); } brush(`${b - 8},-308,4 ${a + 8},-304,4`, { rough: 0.8 }).fill(g, LOW.red);
    // two ropes that hold something up. Nobody remembers what
    for (const [u, w, c] of [[0.03, 3, LOW.rose], [0.97, 3.4, LOW.pale]]) { const x = a - q.w * u; brush(`${x},-236,${w + 4} ${x + 1},-110,${w + 4} ${x - 1},2,${w + 4}`, { rough: 0.6 }).fill(g, C.ink); brush(`${x},-236,${w} ${x + 1},-110,${w} ${x - 1},2,${w}`, { rough: 0.6 }).fill(g, c); }
    g.restore();
  }
  /* ---- our right: three rows of boxes, and the further out the nearer. u 0..1 along them, y: above the boards */
  const TIERS = [-92, -184, -276], tierAt = (q) => (u, y) => [q.S + (q.r + 30 - q.S) * u, -150 + (y + 150) * (1 + 0.26 * u)];
  function paintBoxes(g, q) {
    if (q.w < 20) return; const T0 = tierAt(q), P0 = (...l) => l.map(([u, y, b = '!']) => { const [x, v] = T0(u, y); return `${x.toFixed(1)},${v.toFixed(1)}${b}`; }).join(' '), B0 = (w, ...l) => l.map(([u, y, k = 1]) => { const [x, v] = T0(u, y); return `${x.toFixed(1)},${v.toFixed(1)},${(w * k).toFixed(2)}`; }).join(' ');
    g.save(); g.beginPath(); g.rect(q.S, -530, q.r + 40 - q.S, 540); g.clip(); g.fillStyle = C.ink; g.fillRect(q.S, -530, 400, 550);
    TIERS.forEach((y, k) => {
      for (const m of [0, 1]) {
        const a = m * 0.52 + 0.03, b = a + 0.46, c = (a + b) / 2; blot(P0([a, y + 4], [a, y - 42], [a + 0.06, y - 58, ''], [c, y - 66, ''], [b - 0.06, y - 58, ''], [b, y - 42], [b, y + 4]), { rough: 0.9 }).fill(g, LOW.wall); hatch(P0([a, y + 4], [a, y - 66], [b, y - 66], [b, y + 4]), { a: 1.1, s: 7, w: 3.4, fray: 12 }).fill(g, C.ink);
        // its own little curtain, on the side where nobody sits
        brush(B0(1, [a + 0.05, y - 60, 9], [a + 0.075, y - 30, 12], [a + 0.03, y + 2, 5]), { rough: 0.9 }).fill(g, k ? LOW.red : C.deep); brush(B0(1, [a + 0.09, y - 58, 2], [a + 0.12, y - 30, 3.4], [a + 0.06, y, 1]), { rough: 0.6 }).fill(g, C.ink);
      }
      // the front of it: red, a string of gold on it, and a rail for elbows
      blot(P0([-0.02, y], [1.04, y], [1.04, y + 30], [-0.02, y + 30]), { rough: 1 }).fill(g, LOW.red); feather(P0([-0.02, y + 2, ''], [0.5, y + 2, ''], [1.04, y + 2, '']), { n: 20, len: [7, 20], w: 9, dir: Math.PI / 2 - 0.2, flat: 1 }).fill(g, C.ink); if (!k) feather(P0([-0.02, y + 31, ''], [0.5, y + 31, ''], [1.04, y + 31, '']), { n: 18, len: [6, 17], w: 9, dir: -Math.PI / 2 - 0.2, flat: 1 }).fill(g, C.deep);
      for (let i = 0; i < 5; i++) { const u = i / 4.6; brush(B0(1, [u, y + 9, 1], [u + 0.1, y + 20, 4.4], [u + 0.2, y + 9, 1]), { rough: 0.5 }).fill(g, k ? LOW.lime : i % 2 ? LOW.lime : C.accent); }
      brush(B0(5.4, [-0.02, y, 1], [1.04, y, 1.3]), { rough: 0.7 }).fill(g, C.ink); brush(B0(3, [-0.02, y, 1], [1.04, y, 1.3]), { rough: 0.7 }).fill(g, LOW.lime); brush(B0(3, [-0.02, y + 31, 1], [1.04, y + 31, 1.3]), { rough: 0.7 }).fill(g, k ? LOW.red : C.hot);
      for (const u of [0.005, 0.52, 1.02]) { brush(B0(1, [u, y - 88, 9], [u, y + 2, 9]), { rough: 0.6 }).fill(g, C.ink); brush(B0(1, [u, y - 86, 3.6], [u, y, 4]), { rough: 0.6, dry: 0.1 }).fill(g, LOW.rose); }
    });
    // who has come tonight. One only sees what they look through
    for (const [u, y, z] of GUESTS) { const [x, v] = T0(u, y); blot(put('-15,30! -13,8 -17,-8 0,-21 17,-8 13,8 16,30!', x, v, 0, z), { rough: 0.6 }).fill(g, C.ink); }
    { const [x, v] = T0(GUESTS[0][0], GUESTS[0][1]); for (const s of ['-4,-18,3 -18,-16,7 -24,0,7 -17,10,5 -23,22,2', '2,-19,3 17,-18,7 24,-3,7 17,8,5 24,20,2', '-9,-20,2 0,-27,8 10,-20,2']) brush(put(s, x, v), { rough: 0.5 }).fill(g, LOW.rose); brush(put('9,2,5 14,14,6 10,30,8', x, v), { rough: 0.5 }).fill(g, LOW.pale); write(g, '5', x + 2, v + 41, 22, C.accent, 0.02, 'Thick'); }      // always the same patron
    g.restore();
  }
  const GUESTS = [[0.27, -116, 1], [0.77, -210, 0.86], [0.24, -299, 0.72]];
  const shells = (g, q, on, off) => { for (const x of [-q.r + 20, -q.X + 34, -q.X + 104, q.X - 104, q.X - 34, q.r - 20, -q.S - 14, q.S + 14]) { feather(put('-15,-14 -8,-23 0,-26 8,-23 15,-14', x, -4), { n: 7, len: [6, 16], w: 5, flat: 1, flip: 1 }).fill(g, off); dot(g, x, -12, 17, 15, C.ink); dot(g, x, -13, 14.4, 12.6, on); dot(g, x, -8, 15, 11.6, C.ink); for (const k of [-7, 0, 7]) brush(`${x + k * 0.6},-17,.8 ${x + k},-6,2`, { rough: 0.3 }).fill(g, off); } };
  function boards(g, c) { g.fillStyle = C.ink; g.fillRect(-560, -8, 1120, 20); brush('-500,-9,3 -200,-6,5 0,-9,4 240,-6,5 500,-10,3', { rough: 1.4 }).fill(g, c); }
  function paintStage(g, v) {
    const q = scenery(v); seed(132000); g.fillStyle = C.ink; g.fillRect(-560, -560, 1120, 572); folds(g, q.X, false); swags(g, q.X); seed(132200); paintWings(g, q); seed(132300); paintBoxes(g, q); seed(132400); for (const d of [-1, 1]) pillar(g, d, q.X); boards(g, C.hot); shells(g, q, C.accent, LOW.lime);
  }
  /* ---- everybody he has ever been. Holes and paint, and nobody behind them. 0,0 between the eyes, about 100 wide. No mouths: one is enough in this house */
  const ALIKE = [
    { face: '0,-62 34,-54 48,-22 44,18 26,52 0,66 -26,52 -44,18 -48,-22 -34,-54', holes: ['-36,-2! -24,-16 -9,-4! -23,1', '36,-2! 24,-16 9,-4! 23,1'], lines: ['-4,4,1 -8,22,4 2,26,1', '-38,-26,1 -24,-34,4 -8,-26,1', '38,-26,1 24,-34,4 8,-26,1'] },
    { face: '-52,-24! -56,-64! -30,-44 0,-38 30,-44 56,-64! 52,-24 46,10 22,24 0,14 -22,24 -46,10', holes: ['-40,-10! -24,-22 -8,-4! -26,4', '40,-10! 24,-22 8,-4! 26,4'], lines: ['0,3,8 0,10,2', '-34,16,1 -56,18,2.4 -72,12,.6', '34,16,1 56,18,2.4 72,12,.6'] },
    { face: '-46,-24 -28,-44 0,-50 28,-44 46,-24 44,4 24,18 14,40 2,92! -12,40 -24,18 -44,4', holes: ['-34,-6 -23,-17 -12,-6 -23,4', '34,-6 23,-17 12,-6 23,4'], lines: ['-9,10,1 -7,40,3 1,80,.8', '9,10,1 7,34,2 4,58,.6'] },
    { face: '-46,-20 -58,-46 -54,-78! -36,-52 -18,-48 0,-54 18,-48 36,-52 54,-78! 58,-46 46,-20 40,22 20,48 0,58! -20,48 -40,22', holes: ['-36,-14! -8,2! -24,8', '36,-14! 8,2! 24,8'], lines: ['-38,-30,1.4 -20,-22,5 -6,-8,1', '38,-30,1.4 20,-22,5 6,-8,1', '0,13,8 0,20,2'] },
    { face: '-50,-10 -66,-40 -78,-34! -66,-66 -36,-62 -24,-40 0,-82! 24,-40 36,-62 66,-66 78,-34! 66,-40 50,-10 40,16 18,22 0,14 -18,22 -40,16', holes: ['-36,-4! -23,-16 -9,-2! -23,5', '36,-4! 23,-16 9,-2! 23,5'], lines: ['-52,-52,1 -40,-40,4 -30,-24,1', '52,-52,1 40,-40,4 30,-24,1', '0,-66,1 0,-44,4 0,-28,1'] },
  ];
  /* k which one, on: what it is painted with and what its dark side is */
  function part(g, k, on, dark, f = 1) {
    const m = ALIKE[k], q = form(f < 0 ? mirror(m.face) : m.face, { w: [3, 7], shade: 0.9, rough: 0.9 }); q.draw(g, on, C.ink); q.within(g, () => { blot(put('70,-90! 12,-90! 26,-30! 14,20! 30,100! 80,100!', 0, 0, 0, 1, f), { rough: 1.2 }).fill(g, dark); feather(put('14,-84 26,-30 14,20 28,92', 0, 0, 0, 1, f), { n: 15, len: [6, 20], w: 11, dir: f > 0 ? Math.PI - 0.3 : 0.3, flat: 1 }).fill(g, dark); feather(put('44,-60 50,-20 44,20 24,60', 0, 0, 0, 1, f), { n: 11, len: [6, 18], w: 11, dir: f > 0 ? Math.PI - 0.2 : 0.2, flat: 1 }).fill(g, C.ink); });
    for (const s of m.holes) blot(s, { rough: 0.5 }).fill(g, C.ink); for (const s of m.lines) brush(put(s, 0, 0, 0, 1, f), { rough: 0.5 }).fill(g, C.ink);
  }
  /* a tunnel of them: small ones far away, and bigger towards us, all on strings. [angle, how far out, which] */
  function paintMasks(g, v) {
    const q = scenery(v), Q = rnd(149), hung = []; for (const [n, r0, c, d] of [[34, 150, LOW.wall, C.ink], [28, 205, LOW.red, LOW.wall], [22, 268, LOW.red, LOW.wall], [16, 336, LOW.rose, LOW.red]]) for (let i = 0; i < n; i++) { const a = (i + Q.range(-0.24, 0.24)) / n * TAU, r = r0 * Q.range(0.92, 1.1), x = Math.cos(a) * r * 1.16, y = -196 + Math.sin(a) * r * 0.86; if (y > -30 || y < -470 || Math.abs(x) > q.r + 30) continue; hung.push([x, y, r / 620, Math.floor(Q() * 5), r0 > 300 && i % 3 === 0 ? LOW.pale : c, d, Q.range(-0.14, 0.14), Q() < 0.5 ? -1 : 1]); }
    for (const [x, y, z, k, c, d, a, f] of hung) { brush(`${x},-500,${1.6 * z + 0.6} ${x},${y},${2 * z + 0.6}`, { rough: 0.5 }).fill(g, LOW.red); at(g, x, y, a, z, () => part(g, k, c, d, f)); }
  }
  /* what is left of the curtain on one side: a rag with holes, and its edge still glows */
  const RAG = '170,-560! -14,-560! -6,-452 14,-404! 30,-416! 34,-352 52,-318! 72,-334! 74,-280 92,-236! 112,-252! 116,-206 134,-176! 170,-186!', EDGE = RAG.split(' ').slice(1, -1).map((p) => p.replace('!', ''));
  function paintRag(g, d, q) {
    const x = d * (q.r - 92), on = (s) => put(s, x, 0, 0, 1, d), b = blot(on(RAG), { rough: 2.4, step: 5 }); g.save(); g.lineJoin = 'round'; brush(on(EDGE.map((p) => p + ',17').join(' ')), { rough: 2 }).fill(g, C.ink); b.fill(g, C.ink); b.clip(g);
    for (let i = 0; i < 7; i++) { const u = -4 + i * 25; brush(on(`${u + 10},-560,19 ${u + 13},-400,17 ${u + 10},-170,20`), { rough: 1.8 }).fill(g, LOW.red); brush(on(`${u + 6},${-440 + i * 34},1 ${u + 8},${-370 + i * 36},9 ${u + 6},${-300 + i * 30},15`), { rough: 1.6 }).fill(g, C.deep); feather(on(`${u + 20},-550 ${u + 22},-380 ${u + 19},-170`), { n: 14, len: [22, 56], w: 7, dir: -Math.PI / 2 - d * 0.16, flat: 1, flip: d > 0 ? 0 : 1 }).fill(g, C.ink); }
    for (const [w, c] of [[22, C.ink], [13, C.deep], [7.6, C.hot], [3, C.accent]]) brush(on(EDGE.map((p) => `${p},${w}`).join(' ')), { rough: 1.4 }).fill(g, c); g.restore();
  }
  /* and the chandelier has come down. It always does, in the end */
  function paintWreck(g, q) {
    if (q.w < 50) return; g.save(); g.translate(q.r - 62, -34); g.rotate(-0.3); const ring = (ry, y) => `-58,${y} -42,${y + ry} 0,${y + ry * 1.4} 42,${y + ry} 58,${y}`;
    brush('0,-66,5 -4,-30,8 0,0,10', { rough: 0.8 }).fill(g, C.ink); brush('0,-66,2 -4,-30,4 0,0,5', { rough: 0.6 }).fill(g, LOW.lime); for (const x of [-58, -30, 30, 58]) { brush(`0,-56,4 ${x * 0.6},-34,4 ${x},-2,5`, { rough: 0.6 }).fill(g, C.ink); brush(`0,-56,1.6 ${x * 0.6},-34,1.8 ${x},-2,2`, { rough: 0.5 }).fill(g, LOW.lime); }
    for (const [w, c] of [[15, C.ink], [8, LOW.lime], [2.4, C.accent]]) brush(ring(12, c === C.accent ? -4 : -1).split(' ').map((p) => `${p},${w}`).join(' '), { rough: 0.9 }).fill(g, c); for (const x of [-50, -26, 0, 26, 50]) { const y = 10 - Math.abs(x) * 0.16; blot(put('0,1! 3.4,9! 0,19! -3.4,9!', x, y), { rough: 0.3 }).fill(g, LOW.pale); } for (const x of WICKS) { brush(`${x},-2,9 ${x},-26,8`, { rough: 0.5 }).fill(g, C.ink); brush(`${x},-3,5 ${x},-25,5`, { rough: 0.4 }).fill(g, LOW.pale); } g.restore();
  }
  /* the rest of the curtain lies where it fell, and it is not finished yet */
  function paintHeap(g, q) {
    if (q.w < 50) return; const x = -q.r + 6, h = form(put('-70,-3! -70,-62 -34,-78 -8,-60 14,-66 40,-40 66,-34 92,-10 116,-10 126,-3!', x, 0), { w: [2, 5], rough: 1.6 }); h.draw(g, LOW.red, C.ink);
    h.within(g, () => { for (const p of ['-60,-50,3 -30,-64,14 -6,-40,9 6,-4,2', '-50,-20,3 -14,-34,12 14,-22,10 30,2,2', '20,-56,2 44,-30,9 58,-4,3', '66,-26,2 86,-10,8 112,0,2']) brush(put(p, x, 0), { rough: 1.4 }).fill(g, C.ink); for (const p of ['-62,-64,2 -32,-78,9 -6,-60,3', '8,-62,2 22,-62,8 42,-40,2', '52,-36,2 72,-32,7 92,-10,2']) brush(put(p, x, 2), { rough: 1.1 }).fill(g, C.deep); });
    brush(put('-72,-62,2 -36,-79,5 -8,-61,3 14,-67,5 40,-41,3 66,-35,5 92,-11,3 116,-7,4 130,4,1', x, 0), { rough: 1 }).fill(g, C.hot);
  }
  const FIRES = [[-42, -72, 12, 46], [-14, -58, 13, 66], [14, -60, 12, 48], [44, -36, 11, 54], [68, -31, 9, 34], [96, -6, 8, 26]];
  const WICKS = [-46, -16, 18, 48];
  function paintLate(g, v) { const q = scenery(v); seed(133000); g.fillStyle = C.ink; g.fillRect(-560, -560, 1120, 572); paintMasks(g, v); seed(133400); for (const d of [-1, 1]) paintRag(g, d, q); boards(g, C.deep); seed(133600); paintWreck(g, q); paintHeap(g, q); }

  function buildStage() {
    seed(132500); W = { swing: loose(), t: -9, sprites: [], late: [] }; const bake = (draw, box, o) => { const s = F.sprite(draw, box, { still: true, ...o }); W.sprites.push(s); return s; }, later = (draw, box, o) => { const s = bake(draw, box, o); W.late.push(s); return s; };
    L.stage = Stage.crisp(paintStage); L.late = Stage.crisp(paintLate); W.tear = blot(F.star(15, 70, 112, 13044), { rough: 1 });
    W.lime = bake((g) => { seed(132000); folds(g, 176, true); }, [-176, -366, 176, -4], { zoom: 1 });
    const ring = (r, o) => { const p = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; p.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`); } return feather(p.join(' '), o); }; const edge = ring(144, { n: 110, len: [6, 22], w: 10, flat: 1 }); W.teeth = bake((g) => edge.fill(g, C.ink), [-148, -148, 148, 148], { zoom: 1 });
    /* an X and an O who have had better days. 0,0 is the hook, and the strings are part of it */
    W.dolls = [0, 1].map((who) => bake((g) => {
      for (const x of who ? [-13, 0, 13] : [-11, 11, 0]) brush(`${x * 0.4},-2,1.2 ${x},104,1.2`, { rough: 0.3 }).fill(g, LOW.pale); brush('-13,-2,6 13,-3,6', { rough: 0.5 }).fill(g, C.ink); brush('-12,-2,3 12,-3,3', { rough: 0.5 }).fill(g, LOW.rose); for (const d of [-1, 1]) { brush(`${d * 5},128,4 ${d * 8},142,4 ${d * 6},156,3.6 ${d * 11},158,5`, { rough: 0.4 }).fill(g, C.ink); brush(`${d * 5},128,1.4 ${d * 8},142,1.4 ${d * 6},156,1.4`, { rough: 0.3 }).fill(g, LOW.rose); }
      if (who) { dot(g, 0, 118, 21, 21, C.ink); dot(g, 0, 118, 17.6, 17.6, RED); dot(g, 0, 118, 8, 8, C.ink); brush('10,105,3 14,118,6 9,131,3', { rough: 0.5 }).fill(g, '#86130f'); dot(g, 0, 118, 8, 8, C.ink); } else for (const [w, c] of [[14, C.ink], [8.4, BLUE]]) for (const d of [-1, 1]) brush(`${d * -12},104,${w} ${d * 12},132,${w}`, { rough: 0.5 }).fill(g, c);
      for (const x of [-6.5, 6.5]) { dot(g, x, 113, 5.4, 5.8, C.ink); dot(g, x, 113, 4, 4.4, LOW.pale); dot(g, x + 1, 115, 1.8, 2, C.ink); }
    }, [-26, -8, 26, 164]));
    // the nearest ones hang free
    W.near = [[0, C.pale, LOW.pale], [3, C.hot, LOW.rose], [1, C.deep, LOW.red], [4, C.accent, LOW.lime]].map(([k, on, dark], i) => later((g) => { seed(133800 + i); part(g, k, on, dark, i % 2 ? -1 : 1); for (const d of [-1, 1]) brush(`${d * 46},-14,4 ${d * 58},20,7 ${d * 52},58,5 ${d * 62},84,1`, { rough: 0.8 }).fill(g, i % 2 ? LOW.lime : LOW.red); }, [-84, -90, 84, 92], { zoom: 1 }));
  }
  /* a flame that sits on an edge: it licks up, and it has three colors */
  function flame(g, x, y, w, h, t, sd) {
    for (const [k, c, e] of [[1, C.ink, 4], [1, C.hot, 0], [0.66, C.accent, 0], [0.3, C.pale, 0]]) {
      const W2 = w * k + e, tip = (i, u, m) => [x + m * w * k + Math.sin(t * 6.3 + sd + i * 2.1) * w * 0.26 * k, y - (h * k * u * (0.84 + 0.16 * Math.sin(t * 9.1 + sd * 3 + i * 1.7)) + e * 1.6)], [a, b, d] = [tip(0, 0.56, -0.8), tip(1, 1, 0.06), tip(2, 0.68, 0.86)], lo = y - h * k * 0.2;
      g.beginPath(); g.moveTo(x - W2, y - h * k * 0.08); g.quadraticCurveTo(x - W2 * 1.1, lo - h * k * 0.16, a[0], a[1]); g.quadraticCurveTo(x - w * k * 0.3 - e, lo - h * k * 0.1, x - w * k * 0.28 - e * 0.6, lo - h * k * 0.16); g.quadraticCurveTo(x - w * k * 0.3 - e, lo - h * k * 0.4, b[0], b[1]); g.quadraticCurveTo(x + w * k * 0.5 + e, lo - h * k * 0.4, x + w * k * 0.4 + e * 0.6, lo - h * k * 0.18); g.quadraticCurveTo(x + w * k * 0.7 + e, lo - h * k * 0.24, d[0], d[1]); g.quadraticCurveTo(x + W2 * 1.2, lo - h * k * 0.1, x + W2, y - h * k * 0.06); g.quadraticCurveTo(x + W2 * 0.7, y + w * 0.5 * k + e, x, y + w * 0.5 * k + e); g.quadraticCurveTo(x - W2 * 0.7, y + w * 0.5 * k + e, x - W2, y - h * k * 0.08); g.closePath(); g.fillStyle = c; g.fill();
    }
  }
  function world(g, t, s) {
    const e = s.enraged, v = Stage.view, q = scenery(v), still = s.calm ? 0 : 1; if (L.late.dirty && (e > 0 || s.hp < 0.7)) { L.late.paint(); W.late.forEach((p) => p.bake()); }
    W.swing.tick(t - W.t, !(t - W.t >= 0 && t - W.t < 0.3)); W.t = t; g.fillStyle = C.ink; g.fillRect(-560, 2, 1120, v.b + 20);
    const [x, y] = follow(W, t, P ? P.hx : 0, P ? P.hy : -206), lost = s.mood === 'hurt' && s.moodT > 0.08 && s.moodT < 0.24 && !s.calm, red = (s.mood === 'windup' || s.mood === 'attack') && (s.moodT > 0.12 || s.mood === 'attack');      // a fuse goes. and before he does something bad the light grows teeth
    if (e < 1) { lay(g, L.stage); backstage(g, t, s, q, still); }
    if (e > 0) {                                                // it burns through from behind his head
      g.save(); if (e < 1) { const k = e * e * 6.4, big = (a) => (x0, y0, o) => { o[0] = x0 * (k + a); o[1] = y0 * (k + a); }; g.translate(0, -200); W.tear.fill(g, C.ink, big(0.5)); W.tear.fill(g, C.accent, big(0.34)); W.tear.fill(g, C.hot, big(0.14)); W.tear.clip(g, big(0)); g.translate(0, 200); } lay(g, L.late); others(g, t, q, still, e); g.restore();
    }
    const glare = W.swing('glare', red && e < 0.5 ? 1 : 0, 5, 0.42);
    if (!lost && e < 0.5) { g.save(); if (glare > 0.04) { const spin = s.calm ? 0 : t * 0.5; g.beginPath(); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU + spin, u = i % 2 ? 128 : 128 + (96 + 16 * Math.sin((s.calm ? 0 : t * 21) + i * 2.3)) * glare; g.lineTo(x + Math.cos(a) * u, y - 18 + Math.sin(a) * u); } g.closePath(); g.fillStyle = C.accent; g.fill(); }
      g.beginPath(); g.arc(x, y - 18, 143, 0, TAU); g.clip(); W.lime.draw(g); if (glare < 0.3) at(g, x, y - 18, 0, 1, () => W.teeth.draw(g)); g.restore(); }      // still lime: a pink one swallowed his pink half
    if (e > 0.5) at(g, x, y - 10, t * 0.05, 1, () => { g.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = i % 2 ? 112 : 160 + 14 * Math.sin(t * 3 + i * 2); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = red ? C.hot : C.deep; g.fill(); });
  }
  /* what moves past the pillars. The puppets twitch when he plays to the gallery: whoever has hung there for so long knows the steps */
  function backstage(g, t, s, q, still) {
    if (q.w > 50) { const k = P && P.k && P.k.sc && P.k.sc[0] === 'strings' && s.mood === 'idle' ? still : 0, a = W.swing('jig', k, 1.2, 0.5), hang = (u) => -q.S - q.w * u; [[0.19, 0], [0.48, 1]].forEach(([u, i]) => at(g, hang(u), -226 - a * 6 * Math.abs(Math.sin(t * 6.4 + i * 1.6)), Math.sin(t * 0.9 + i * 2) * 0.03 + a * 0.07 * Math.sin(t * 6.4 + i * 2.6), 1, () => W.dolls[i].draw(g))); }
    if (q.w < 20) return; const T0 = tierAt(q); GUESTS.forEach(([u, y, z], i) => { const [x, v] = T0(u, y), lx = clamp((s.look ? s.look.x : 0) / 300, -1, 1) * 2, ly = 1.4, wink = still && (t * 0.9 + i * 2.3) % 6.1 < 0.16; if (x - 12 > q.r) return; for (const d of [-1, 1]) { dot(g, x + d * 7.4 * z + lx, v - 3 + ly, 7 * z, 7 * z, C.ink); dot(g, x + d * 7.4 * z + lx, v - 3 + ly, 5.2 * z, 5.2 * z, i ? LOW.pale : C.pale); dot(g, x + d * 7.4 * z + lx * 1.8 + 1, v - 2 + ly, 2.4 * z, 2.4 * z, C.deep); } if (wink) { const r = 15 * z; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, l = k % 2 ? r * 0.2 : r; g.lineTo(x + 7.4 * z + lx + Math.cos(a) * l, v - 3 + Math.sin(a) * l); } g.closePath(); g.fillStyle = C.pale; g.fill(); } });       // one of them always catches the light
  }
  /* the ones that hang nearest turn on their strings, and what is left of the curtain burns */
  function others(g, t, q, still, e) {
    for (let i = 0; i < 8; i++) { const u = (t * (0.1 + 0.05 * Math.abs(F.hash(i * 17))) + i * 0.37) % 1, d = i % 2 ? 1 : -1, r = (1.1 + 1.1 * Math.abs(F.hash(i * 7))) * Math.min(1, (1 - u) * 4), x1 = d * (q.r - 20 - 90 * Math.abs(F.hash(i * 29))) + Math.sin(u * 9 + i) * 14, y1 = -40 - 400 * u; dot(g, x1, y1, r, r * 2.4, i % 3 ? C.hot : C.accent); }        // sparks
    for (const [x0, y, z, k, w] of [[-0.8, -268, 0.62, 0, 0.9], [0.84, -250, 0.66, 1, 0.8], [-0.96, -142, 0.54, 2, 1.1], [0.66, -318, 0.44, 3, 1.3]]) { const x = x0 * (q.r - 18), a = Math.sin(t * w + k * 2) * 0.05; at(g, x, -480, a, 1, () => { line(g, [[0, 0, 2.4], [0, y + 480 - 40 * z, 2.4]], LOW.pale); at(g, 0, y + 480, -a * 0.4, z, () => W.near[k].draw(g)); }); }
    const x = q.r - 92; for (const [u, y, w, h] of [[16, -398, 9, 32], [53, -312, 11, 46], [93, -230, 11, 42]]) for (const d of [-1, 1]) flame(g, d * (x + u) + d * 3, y, w, h, t * (still || 0.4), u + d); if (q.w >= 50) FIRES.forEach(([u, y, w, h], i) => flame(g, -q.r + 6 + u, y + 4, w, h, t * (still || 0.4), i * 1.7)); if (q.w >= 50) for (const [i, u] of WICKS.entries()) if (i % 2 === 0) { const c = Math.cos(-0.3), n = Math.sin(-0.3); flame(g, q.r - 62 + u * c + 28 * n, -34 + u * n - 28 * c, 4.4, 17, t * (still || 0.4), i * 2); }
  }

  /* ================================================================ PHANTOM
     Head space: 0,0 is between the eyes of the mask; the head hangs at scene 0,-196.
       head    x y turn size flat (squashed)
       l r     the two halves: [slide x, slide y, eye outer y, eye inner y, eye top, eye bottom, brow up, brow slant, mouth corner (- up), mouth open]
       pupil, lead, grit 0..1, cross (eyes on his own nose), mask [x, y, turn] the whole mask and the hat, away from the head that wears them
       right   hr wrist, wr which way it points, fr fingers (HAND), er elbow, onr 1 it goes where the head goes.
       left    grip 1 it has hold of the page .. 0 it is in the air, and then: hl wl fl el onl
       veil 0..1 the cape across his face, hat [x, y, turn], tear, sweat, bead one drop on its way down, press, sink, over (right hand over the page)
       down 0..1 the curtain falls on him, rage 1 the second mask keeps its own face, split how much of her shows, peek 1 both curtains shut but for the eyes, fall seconds since the mask let go */
  const LAUGH = [0, 0, 8, 2, -66, -22, 8, -0.2, -52, 40], WEEP = [0, 8, 22, -12, -42, 40, 8, -0.7, 34, 26], STIFF = [0, 0, 4, 2, -58, 34, 26, -0.5, -30, 22];
  HAND.bunch = hand([0.2, 0.16, 0.18, 0.24], [0.14, 0.02, -0.12, -0.32], [-0.1, 0, 0.12, 0.24], [-0.52, 0.5]); HAND.brim = hand([0.42, 0.4, 0.42, 0.45], [-0.1, -0.02, 0.08, 0.2], [0.1, 0.04, 0, -0.06], [-0.16, 0.3], 1, 0, 0, 0, 1);        // his hat: the fingers go up behind the brim, the thumb is on it
  HAND.press = hand([0.1, 0.08, 0.1, 0.16], [-0.2, -0.1, 0, 0.08], [0.1, 0.06, 0.04, 0], [-0.62, 0.3]); HAND.edge = hand([0.2, 0.16, 0.18, 0.24], [-0.04, 0, 0.06, 0.12], [0.1, 0.1, 0.1, 0.1], [0.06, 0.06]);        // flat on his face, and round the edge of it, thumb behind: both times it is the back of the hand that we see
  const swing = (t, a, b) => Math.sin(t * a) * b, calm = () => Stage.calm;
  const POSE = {
    /* he plays to the gallery with one hand and keeps the page with the other */
    idle: {
      x: 0, y: 0, turn: -0.05, size: 1, flat: 0, l: LAUGH, r: WEEP, pupil: 0.34, lead: [0, 0, 0], grit: 0, cross: 0, mask: [0, 0, 0],
      hr: [196, -136], wr: 0.14, fr: HAND.palm, er: [228, -14], onr: 0, grip: 1, hl: [-190, -160], wl: 0, fl: HAND.palm, el: [-222, -30], onl: 0,
      veil: 0, hat: [0, 0, 0], tear: 0.6, sweat: 0, bead: 0, press: 0, sink: 0, over: 0, down: 0, rage: 1, split: 0, peek: 0, fall: 0,
    },
    strings: (u, t) => {
      const ha = Math.max(0, Math.sin(t * 1.25)) * Math.abs(Math.sin(t * 8.5)), sob = Math.max(0, Math.sin(t * 1.25 + 2.4)) * Math.sin(t * 13); return { hr: [196 + swing(t, 1.6, 5), -136 + swing(t, 3.2, 5)], wr: 0.14 + swing(t, 1.6, 0.12), x: swing(t, 0.9, 4), y: -ha * 4, turn: -0.05 + swing(t, 1.6, 0.03), l: [0, -ha * 3, 8, 2, -66 - ha * 4, -22, 8 + ha * 5, -0.2, -52, 38 + ha * 13], r: [0, 8 + sob * 1.4, 22, -12, -42, 40, 8 + sob * 2, -0.7, 34 + sob * 3, 25 + sob * 3] };      // one side of him thinks it is funny, and then the other one hears about it
    },
    /* back of the hand to the brow. he taught her this one */
    woe: { x: 14, y: 6, turn: 0.22, hr: [92, -296], wr: -1.36, fr: HAND.brow, er: [222, -196], onr: 1, l: [0, 6, 10, 2, -60, -26, 12, -0.4, -30, 14], r: [0, 0, 24, -14, -46, 30, 16, -0.9, 40, 30], tear: 1 },
    behold: (u, t) => ({ x: -8, y: -2, turn: -0.16, hr: [178, -184], wr: 0.1 + swing(t, 2, 0.04), fr: HAND.palm, er: [212, -50], l: [0, -6, 8, 2, -72, -28, 16, -0.2, -54, 44], r: [0, 4, 20, -10, -44, 36, 10, -0.7, 30, 20] }),
    cloak: (u) => ({ x: 6, y: 2, turn: 0.1, veil: 1, hr: [44, -96], wr: -1.45, fr: HAND.knuckle, er: [196, -40], onr: 1, l: [0, 0, 2, 6, -58, 8, -2, 0.4, -44, 26], r: [0, 0, 2, 6, -56, 8, -2, 0.4, 36, 20], pupil: 0.22, lead: [u < 0.9 ? -1 : u < 1.7 ? 1 : 0, 0.3, 0.9], tear: 0 }),
    /* the unsettling one: he lifts his face the way other people lift a hat, and the eyes stay where they were */
    unmask: (u) => {
      const k = track(u, [[0, 0], [0.46, 0], [0.54, -0.04], [0.74, 1, true], [2.5, 1], [2.72, 0, true]]);
      return { turn: 0, mask: [36 * k, -212 * k, 0.16 * k], hr: [170 + 20 * k, -104 - 196 * k], wr: -1.15, fr: HAND.edge, er: [214 + 10 * k, -10 - 130 * k], onr: 1, pupil: k > 0.3 ? 0.16 : 0.34, lead: k > 0.3 ? (u > 1.5 && u < 2 ? [0.5, -1, 1] : [0, 0.1, 1]) : [0, 0, 0], tear: k > 0.3 ? 0 : 0.6 };
    },
    /* the hat goes, and there is no hand free. he lets go of the page to save the hat, and then it occurs to him what he has let go of */
    hatfall: (u, t) => {
      const slip = track(u, [[0, 0], [0.3, 0], [0.86, 1], [1.04, 1.14], [1.16, 1], [1.5, 1], [1.7, -0.16, true], [1.9, 0]]), free = u > 0.4 && u < 2.7;
      return {
        turn: lerp(-0.05, 0.04, clamp(slip)), y: u > 1.6 && u < 1.8 ? 8 : 0, hat: [-34 * slip, 6 * slip, -0.3 * slip], hr: [196, -136 + swing(t, 3.2, 4)],
        grip: track(u, [[0, 1], [0.66, 1], [0.9, 0, true], [2.36, 0], [2.52, 1.14, true], [2.66, 1]]), hl: track(u, [[0, [-184, -140]], [0.9, [-188, -134]], [1.04, [-190, -122]], [1.16, [-188, -132]], [1.5, [-188, -134]], [1.7, [-138, -218], true], [2, [-138, -214]], [2.2, [-176, -196]]]), fl: u > 1.58 && u < 2.06 ? HAND.brim : HAND.palm, wl: track(u, [[0.9, 0.05], [1.5, 0.05], [1.7, 0.16, true], [2.2, 0]]), el: [-226, -24],
        l: free ? (u < 1.6 ? [0, -8, 0, 0, -78, 70, 30, -0.6, 10, 26] : u < 1.95 ? [0, 0, 8, 2, -66, -22, 8, -0.2, -46, 20] : [0, -8, 0, 0, -78, 70, 30, -0.6, 10, 34]) : LAUGH, r: free ? (u < 1.6 ? [0, 6, 0, 0, -78, 70, 28, -0.6, 12, 30] : u < 1.95 ? [0, 4, 10, 6, -60, -10, 10, -0.3, -30, 12] : [0, 6, 0, 0, -78, 70, 28, -0.6, 12, 38]) : WEEP,
        pupil: free ? 0.18 : 0.34, lead: u < 0.3 ? [0, 0, 0] : u < 1.6 ? [-0.7, -1, 1] : u < 1.9 ? [0, 0, 0.6] : u < 2.7 ? [-0.8, 1, 1] : [0, 0, 0], tear: free ? 0 : 0.6, sweat: u > 1.9 && u < 2.7 ? 1 : 0,
      };
    },
    /* he kisses it. he kisses his own performance */
    smug: (mt, t) => {
      const go = mt > 0.42, h = calm() ? 0 : Math.abs(Math.sin(t * 6.5));
      return {
        x: -6, y: -4, turn: track(mt, [[0, 0.1], [0.4, 0.12], [0.54, -0.2, true], [0.9, -0.15]]), l: go ? [0, -6, 10, 6, -70, -44, 16, -0.2, -52, 34 + h * 8] : [0, 0, 10, 6, -70, -44, 12, -0.2, -14, 8], r: go ? [0, 4, 10, 6, -70, -44, 14, -0.2, -40, 30 + h * 8] : [0, 4, 10, 6, -70, -44, 12, -0.2, -10, 8],
        hr: track(mt, [[0, [108, -46]], [0.4, [104, -50]], [0.54, [188, -178], true], [1, [186, -168]]]), wr: track(mt, [[0, -0.62], [0.4, -0.66], [0.54, 0.42, true], [1, 0.22]]), fr: go ? HAND.palm : HAND.bunch, er: track(mt, [[0, [206, 22]], [0.4, [206, 20]], [0.54, [216, -44], true]]), tear: 0,
      };
    },
    /* consults the prompt sheet */
    think: (mt, t) => ({ x: -8, turn: 0.06, l: [0, -6, 2, 2, -60, 40, 22, -0.1, -10, 5], r: [0, 4, 2, 4, -44, 34, -2, 0.4, 8, 5], lead: [0.9, 0.35 + 0.3 * Math.sin(Math.floor(mt * 2.2) * 2.3), 1], hr: [178, -100 + swing(t, 2, 2)], wr: 0.02, fr: HAND.trick, er: [226, 4], tear: 0, rage: 0.35 }),
    /* "That was my entrance!" and he holds on to his hat, with everything he has */
    rattled: (mt, t) => {
      const j = calm() ? 0 : 1; return {
        y: 22, flat: track(mt, [[0, 0.4], [0.07, 1], [0.2, -0.6], [0.36, 0]]), turn: 0.03 + swing(t, 33, 0.01) * j, l: [-8, -12 + swing(t, 30, 3) * j, 0, 0, -84, 84, 30, -0.6, 16, 34], r: [8, 12 - swing(t, 30, 3) * j, 0, 0, -84, 84, 30, -0.6, 18, 38], pupil: 0.14,
        hr: [140 + swing(t, 38, 1.6) * j, -211], wr: -0.16, fr: HAND.brim, er: [220, -44], onr: 1, grip: 0, hl: [-140 + swing(t, 36, 1.6) * j, -211], wl: 0.16, fl: HAND.brim, el: [-220, -44], onl: 1, hat: [0, track(mt, [[0, 0], [0.12, -46, true], [0.3, 4], [0.4, 0]]), 0.03], sweat: 1, tear: 0, rage: 0,
      };
    },
    /* the crack goes all the way through, and somebody is in there. he puts himself together again by hand */
    hurt: (mt, t, s) => {
      const b = force(s), k = b * (1 - smooth(0.5, 0.66, mt) * 0.9), w = mt > 0.2 && !calm() ? swing(t, 37, 1.6) : 0, got = smooth(0.2, 0.32, mt), clap = mt > 0.5 ? Math.exp(-(mt - 0.5) * 9) : 0, lx = -22 - 42 * k, rx = 22 + 42 * k;
      return {
        x: w, y: 4, turn: 0.02, flat: clap * -0.5, l: [lx, 4 + 12 * k + w, 20, -8, -30, 44, 4, -0.8, 36, 34], r: [rx, -10 * k - w, 8, 2, -70, -20, 20, -0.2, -50, 42], split: k, hat: [0, -30 * k + w, 0.16 * k], sweat: 0.6, tear: 0, rage: 0.3, press: 1, 
        hr: [lerp(208, 132 + rx, got), lerp(-196, -96, got) - 8 * k], wr: lerp(0.6, -0.34, got), fr: got > 0.5 ? HAND.press : HAND.palm, er: [226, lerp(-90, 10, got)], grip: 0, hl: [lerp(-204, -132 + lx, got), lerp(-190, -92, got) + 8 * k], wl: lerp(-0.6, 0.34, got), fl: got > 0.5 ? HAND.press : HAND.palm, el: [-226, lerp(-90, 14, got)],
      };
    },
    /* the best seat in the house is behind it */
    dread: (mt, t) => ({ x: calm() ? 0 : swing(t, 35, 1.5), y: 6, turn: 0, l: [0, 0, 0, 0, -84, 84, 30, -0.6, 16, 20], r: [0, 0, 0, 0, -84, 84, 30, -0.6, 18, 20], pupil: 0.16, hat: [0, 6, 0], tear: 0, rage: 0, peek: track(mt, [[0, 0], [0.11, 1, true]]), hr: [60, -70], wr: -1.4, er: [196, -10], fr: HAND.fist, grip: 0, hl: [-60, -100], wl: 1.4, el: [-196, -20], fl: HAND.fist, press: 1 }),
    /* now it is the other one's turn */
    windup: (mt, t) => {
      const k = smooth(0.1, 0.9, mt), j = k * (calm() ? 0 : 1);
      return { x: swing(t, 1.7, 5) * k, y: 14, turn: 0.04 + swing(t, 1.7, 0.03) * k, size: 1.07, l: [0, 0, -14, 14, -48, 34, -4, 0.8, -46, 24], r: [0, 0, -14, 14, -48, 34, -4, 0.8, -42, 24], pupil: 0.15, grit: 1, hr: [184 + swing(t, 41, 1.6) * j, -282 - 10 * k + swing(t, 47, 1.6) * j], wr: -2.9, fr: HAND.claw, er: [234, -150], grip: 0, hl: [-184 + swing(t, 44, 1.6) * j, -282 - 10 * k + swing(t, 39, 1.6) * j], wl: 2.9, fl: HAND.claw, el: [-234, -150], tear: 0, press: 1 };
    },
    /* one hand for the hat, one for the cape, and the whole evening goes across your page */
    attack: (mt) => ({
      x: track(mt, [[0, 0], [0.26, 30], [0.35, -34, 1], [0.64, -30], [1.3, 0]]), y: track(mt, [[0, 14], [0.26, -10], [0.35, 24, 1], [1.3, 0]]), turn: track(mt, [[0, 0.04], [0.26, 0.26], [0.35, -0.24, 1], [0.64, -0.2], [1.3, -0.05]]), size: track(mt, [[0, 1.07], [0.26, 1], [0.35, 1.13, 1], [1.3, 1]]), flat: track(mt, [[0, 0], [0.26, -0.5], [0.36, 0.8, 1], [0.7, 0]]),
      l: [0, 0, -12, 12, -70, 60, 10, 0.7, -40, track(mt, [[0, 24], [0.35, 50, 1], [1.3, 26]])], r: [0, 0, -12, 12, -70, 60, 10, 0.7, -36, track(mt, [[0, 24], [0.35, 50, 1], [1.3, 24]])], pupil: 0.15, tear: 0, press: 1, 
      hr: CAST.hand(mt), wr: CAST.wrist(mt), fr: HAND.knuckle, er: track(mt, [[0, [232, -150]], [0.26, [214, -96]], [0.35, [150, -90], 1], [0.64, [150, -88]], [0.86, [214, -70]]]), over: mt > 0.28 && mt < 0.8 ? 1 : 0,
      grip: 0, hl: track(mt, [[0, [-184, -292]], [0.2, [-160, -212]], [0.35, [-162, -178], 1], [1.3, [-156, -204]]]), wl: track(mt, [[0, -3.383], [0.2, 0.2], [1.3, 0.1]]), fl: HAND.brim, el: [-228, -50], hat: [0, 0, track(mt, [[0.26, 0], [0.36, 0.14, 1], [0.8, 0]])],
    }),
    /* both arms as wide as the picture. then the left one comes down on the page */
    roar: (mt, t) => {
      const j = calm() ? 0 : 1, slam = track(mt, [[0, 0], [0.8, 0], [0.85, 0], [0.91, 1.12, true], [1.05, 1]]), up = -206 + F.below(-206, 160);
      return { x: swing(t, 47, 3) * j, y: -4 + swing(t, 41, 2) * j, turn: swing(t, 3.1, 0.06), size: 1.07, l: [-6, -8, -8, 6, -90, 70, 22, 0.3, -36, 60 + swing(t, 23, 5) * j], r: [6, 8, -8, 6, -90, 70, 22, 0.3, -30, 60 + swing(t, 23, 5) * j], pupil: 0.1, hr: [190, up + swing(t, 23, 2) * j], wr: 0.14, fr: HAND.palm, er: [220, -60], grip: slam, hl: track(mt, [[0, [-190, up]], [0.7, [-190, up]], [0.85, [-206, -290]]]), wl: -0.14, fl: HAND.palm, el: [-220, -60], hat: [0, -22, 0.05], tear: 0, press: 1 };
    },
    /* it falls, both halves of it, and it is only her. she has a test tomorrow */
    dying: (mt, t) => {
      const f = Math.max(0, mt - 0.16), slack = smooth(0.24, 0.5, mt), hold = mt > 1.95 && mt < 2.6 ? 1 : 0;
      return {
        x: 0, y: -8 * (1 - slack) + 22 * slack, turn: track(mt, [[0, 0], [1.2, 0], [1.34, -0.07, true], [2.4, 0.03]]), l: [-7, -12, 0, 0, -84, 84, 30, -0.6, 16, 38], r: [7, 12, 0, 0, -84, 84, 30, -0.6, 18, 38], pupil: 0.14, fall: f, tear: 0, rage: 0, down: clamp((mt - 2.6) / 0.55),
        hr: track(mt, [[0, [190, -200]], [0.2, [196, -214]], [0.62, [176, -98]], [1.9, [176, -96]], [2.1, [150, -150]]]), wr: track(mt, [[0, 0.3], [0.62, 0.06], [2.1, -0.2 + 0.24 * hold * Math.sin(t * 13)]]), fr: mt < 0.2 ? HAND.palm : HAND.empty, er: [214, 6], grip: 0, hl: track(mt, [[0, [-190, -200]], [0.2, [-196, -214]], [0.62, [-176, -92]], [2.3, [-176, -90]]]), wl: track(mt, [[0, -0.3], [0.62, -0.06]]), fl: mt < 0.2 ? HAND.palm : HAND.empty, el: [-214, 8],
        hat: [0, track(mt, [[0.06, -50], [0.4, -8], [0.5, 16, true], [1.34, 16], [1.5, 40, true], [2.2, 40]]), track(mt, [[0.2, 0], [0.5, 0.12, true], [1.34, 0.12], [1.5, 0.2, true]])],
      };
    },
    /* for the first time in his life both sides of him feel the same */
    crossed: (mt, t, s) => {
      const k = s.cross > 0 ? clamp(s.cross) : clamp(mt / 0.15), held = k >= 1 ? 1 : 0, u = Math.max(0, mt - 0.15), ring = held && !calm() ? Math.exp(-u * 8) * Math.cos(u * 23) : 0, tick = u > 0.6 ? Math.max(0, Math.sin(t * 4.6)) * 3 : 0;
      const q = held ? [0, 0, 2, 4, -56, 40, 24, 0.35, 12, 9 + tick] : [0, 0, 10, 6, -30, 30, -2, 0.6, 20, 30];
      return { x: lerp(-30, 10, k) + ring * 12, y: lerp(-18, 4, k) + ring * 8, turn: lerp(-0.2, 0.1, k) + ring * 0.08, flat: held ? ring * 0.4 : 0.6, l: held ? q : [-10, 6, ...q.slice(2)], r: held ? q : [10, -6, ...q.slice(2)], pupil: 0.3, cross: held, lead: [0, 0, 0], hr: [184, lerp(-120, -138, held)], wr: 0.02 + ring * 0.2, fr: HAND.point, er: [216, -12], tear: 0, press: 1, hat: [held ? 0 : 14, 0, held ? -0.03 : 0.12], rage: 0 };
    },
  };
  HAND.empty = hand([0.06, 0.06, 0.08, 0.08], [-0.16, -0.03, 0.11, 0.27], [0, 0, 0, 0], [-0.6, 0.4], 1, 0, 0, 0, 0, [0.14, 0.2, 0.24, 0.3]);
  /*            late  long  back past arc */
  const CUE = {
    pupil: [0, 0.3, 0, 0], lead: [0, 0.3, 0, 0], cross: [0, 0.3, 0, 0], l: [0.03, 0.6, 0.4, 0.8], r: [0.08, 0.66, 0.4, 0.8], grit: [0, 0.4, 0, 0], tear: [0, 0.5, 0, 0], split: [0, 0.4, 0, 0], fall: [0, 0.02, 0, 0], rage: [0, 0.5, 0, 0], peek: [0, 0.02, 0, 0], down: [0, 0.02, 0, 0], over: [0, 0.02, 0, 0], flat: [0, 0.02, 0, 0], work: [0, 0.3, 0, 0], veil: [0.12, 0.6, 0, 0], sink: [0, 0.5, 0, 0], sweat: [0.2, 0.6, 0, 0], bead: [0.2, 0.6, 0, 0],
    x: [0.08, 0.86, 1, 1], y: [0.06, 0.86, 1, 1], turn: [0.1, 0.9, 1.4, 1.3], size: [0.08, 0.86, 0.6, 1], hat: [0.2, 0.8, 1, 1.8], mask: [0, 0.3, 0, 0], press: [0, 0.4, 0, 0],
    hr: [0.12, 0.8, 1, 0.8, 0.24], er: [0.06, 0.86, 1, 0.8, 0.1], wr: [0.22, 0.78, 1, 1.6], fr: [0.3, 0.7, 0, 0.7], onr: [0, 0.8, 0, 0], hl: [0.1, 0.82, 1, 0.8, 0.2], el: [0.05, 0.86, 1, 0.8], wl: [0.2, 0.78, 1, 1.6], fl: [0.3, 0.7, 0, 0.7], onl: [0, 0.8, 0, 0], grip: [0.05, 0.75, 1, 0.9],
  };
  /* he does not move from pose to pose. he arrives */
  const TEMPO = { idle: [0.46, 0.12, 0.12], strings: [0.5, 0.1, 0.1], woe: [0.42, 0.12, 0.12], behold: [0.4, 0.16, 0.14], cloak: [0.4, 0.16, 0.12], unmask: [0.44, 0.1, 0.08], hatfall: [0.4, 0.08, 0.08], duet: [0.46, 0.12, 0.12], layers: [0.4, 0.1, 0.1], quarrel: [0.4, 0.12, 0.12], lean: [0.6, 0.12, 0.08], smug: [0.3, 0.1, 0.1], think: [0.44, 0.12, 0.1], rattled: [0.24, 0, 0.14], hurt: [0.1, 0, 0.16], dread: [0.12, 0, 0], windup: [0.56, 0.14, 0.1], attack: [0.1, 0, 0], roar: [0.24, 0, 0.14], dying: [0.1, 0, 0], crossed: [0.05, 0, 0] };
  /* the program */
  const PLAYBILL = [['strings', 3.4], ['woe', 2.9], ['strings', 2.2], ['hatfall', 3.9], ['behold', 2.5], ['cloak', 2.7], ['unmask', 3]], ENCORE = [['duet', 3.6], ['layers', 3.7], ['quarrel', 3.8], ['lean', 2.9]], long = (list) => list.reduce((n, q) => n + q[1], 0);

  /* PHASE TWO. comedy and tragedy have come off. he has them on sticks now, one in each hand, the way they do at a masked ball: holes and paint, nobody behind them and no mouth on them. Same two hands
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
    return mix(q, { x: -8 + j, y: -6, turn: -0.06, size: 0.95, l: [-4 - j, ...STIFF.slice(1)], r: [4 + j, ...STIFF.slice(1)], hr: [134 + j, -92], wr: -0.3, fr: HAND.press, er: [220, 14], onr: 1, work: 0, grip: 0, hl: [-134 - j, -92], wl: 0.3, fl: HAND.press, el: [-220, 14], onl: 1 }, away);
  }

  function buildPhantom() {
    seed(135000); P = { trick: trickster(), act: actor(POSE, CUE, TEMPO), arms: actor(DARK, CUE, TEMPO), look: F.gaze(300), swing: loose(), blow: blows(), sprites: [], hx: 0, hy: -206, t: -9, k: null };
    const zig = ZIG.map(([x, y]) => `${x},${y}!`), up = zig.slice().reverse();
    P.half = [form(`${zig[0]} -34,-118 -76,-104 -104,-66 -114,-14 -106,40 -86,88 -54,126 ${up.slice(0, -1).join(' ')}`, { w: [2.4, 6], shade: -1.2, rough: 0.7 }), form(`${zig[0]} 34,-118 76,-104 104,-66 114,-14 106,40 86,88 54,126 ${up.slice(0, -1).join(' ')}`, { w: [2.4, 6], shade: -1.2, rough: 0.7 })];
    // footlights: everything under the brim is dark, and so is the top of every bump
    const sides = (fn) => [-1, 1].map((d) => fn(d, (q) => (d > 0 ? q : mirror(q)), (a) => (d > 0 ? a : Math.PI - a)));       // the same thing on either side. to: a direction, as it is on the right
    P.shade = [blot('-130,-140! 20,-140! 13,-44! 2,-34 -10,-46! -30,-53 -58,-51 -82,-40! -115,12! -130,12!'), blot('130,-140! -20,-140! -13,-44! 6,-34 14,-46! 32,-53 60,-51 84,-40! 115,12! 130,12!')];
    P.rimSh = sides((d, on, to) => feather(on('114,-12 108,36 88,86 60,122'), { n: 11, len: [9, 27], w: 7, dir: to(Math.PI - 0.5), flat: 1, flip: d > 0 ? 0 : 1 }));
    P.tone = sides((d, on, to) => pile(blot(on('130,-60! 106,-20 101,34 86,76! 56,112 30,128! 26,150! 130,150!'), { rough: 0.8 }), feather(on('106,-20 101,34 86,76 56,112'), { n: 9, len: [10, 28], w: 13, dir: to(Math.PI - 0.5), flat: 1, flip: d > 0 ? 0 : 1 })));
    P.nose = [form('-5,-14! -10,12 -17,28 -20,37 -13,44 -6,41! 7,39! -7,16! 8,-18!', { w: [2.6, 4.2], shade: -1.4, step: 2.5 }), form('6,-16! 10,12 17,28 21,37 14,44 7,41! 8,39! -7,16! 8,-18!', { w: [2.6, 4.2], shade: -1.4, step: 2.5 })];
    P.noseSh = blot('4,-18! -2,16! 8,35 21,30! 28,48! 18,18! 14,-18!', { rough: 0.6 });
    P.ball = form('0,-30 46,-60 104,-74! 116,-34 98,18 66,40 32,30 0,8 -32,30 -66,40 -98,18 -116,-34 -104,-74! -46,-60', { w: [2.6, 6], shade: -1.2, rough: 0.6 });      // a mask for a ball, glad or sorry
    P.holes = [all(['-88,2! -56,-40 -20,2! -56,-16', '88,2! 56,-40 20,2! 56,-16'], blot, { rough: 0.5 }), all(['-86,8! -62,-30 -18,-36! -26,4 -56,16', '86,8! 62,-30 18,-36! 26,4 56,16'], blot, { rough: 0.5 })];
    P.tears = form('57,39! 49,53 50,63 57,68 64,63 65,53', { w: [2, 3.4], shade: -1.2 }); P.tracks = all(['41,38,.8 38,64,4.8 43,98,.8', '79,33,.8 84,56,4.8 77,88,.8'], brush);
    // what the hat is for: a bald dome and three hairs, combed
    P.head = blot('-98,-60 -88,-112 -58,-146 0,-158 58,-146 88,-112 98,-60 104,-20 84,70 40,122 0,136 -40,122 -84,70 -104,-20', { rough: 1 }); P.hairs = all(['-14,-154,4 -34,-178,3.4 -22,-196,2.4 -8,-186,.8', '4,-156,4 8,-186,3.4 26,-198,2.4 34,-186,.8', '22,-152,4 40,-168,3 56,-166,.8'], brush, { rough: 0.3 });
    // topper
    P.crown = form('-86,-116! -98,-300! 98,-300! 86,-116! 0,-104', { w: [2, 5], shade: 0.8, rough: 0.8 }); P.band = blot('-88,-122! 0,-110 88,-122! 90,-154! 0,-142 -90,-154!', { rough: 0.8 }); P.rim = brush('-150,-124,2 -112,-108,6 0,-98,5 112,-108,6 150,-124,2', { rough: 0.8 });
    P.silk = [pile(blot('-84,-300! -46,-300! -44,-150! -76,-140!', { rough: 1 }), feather('-47,-300 -45,-150', { n: 9, len: [14, 36], w: 9, dir: 0.6, flat: 1, flip: 1 }), blot('62,-300! 80,-300! 74,-150! 60,-150!', { rough: 1 })), all(['-78,-296,1 -70,-230,6 -66,-166,1.4', '-58,-280,.8 -54,-220,2.6 -53,-172,.8', '72,-290,.8 69,-230,3 66,-170,.8'], brush, { rough: 0.6, dry: 0.16 })];       // silk: it has been brushed a hundred times, and one sees it from below
    P.bandSh = pile(blot('100,-170! 52,-170! 46,-108! 100,-108!', { rough: 1 }), feather('53,-160 47,-108', { n: 5, len: [14, 40], w: 9, dir: Math.PI - 0.16, flat: 1 }));
    P.under = all(['-120,-116,1 -70,-106,4 -24,-101,1', '30,-101,1 74,-106,4 118,-116,1'], brush, { rough: 0.7, dry: 0.2 });
    P.brim = form('-160,-134 -140,-142 -90,-128 0,-120 90,-128 140,-142 160,-134 130,-106 60,-94 0,-91 -60,-94 -130,-106', { w: [2, 5], shade: -1.4, rough: 0.8 });
    P.ruff = form('-58,96! -78,120 -60,136! -74,160 -46,166! -40,190 -10,176! 10,192 30,174! 58,176 54,152! 76,142 60,124! 72,104 52,94! 0,120', { w: [2, 5.4], shade: -1.2, rough: 0.8 }); P.ruffLn = all(['-30,120,1 -40,140,4 -46,160,.8', '0,126,1 -2,150,4.4 2,176,.8', '30,120,1 40,140,4 48,164,.8'], brush, { rough: 0.5 });
    P.ruffSh = pile(blot('-90,88! 90,88! 90,120! 62,128 40,126 14,138 -4,134 -30,140 -52,126 -90,122!', { rough: 0.8 }), feather('-76,122 -40,130 0,134 40,126 78,122', { n: 12, len: [12, 36], w: 9, dir: Math.PI / 2, flat: 1 }));
    P.blank = form('-66,-32! 65,-34! 67,31! -65,33!', { w: [1.8, 4.4], rough: 0.6 }); P.prompt = F.sprite((g) => { P.blank.draw(g, C.pale, C.ink); write(g, 'LAUGH', 0, -6, 29, C.deep, -0.02, 'Thick'); }, [-74, -42, 76, 42], { still: true }); P.sprites.push(P.prompt);
    buildDemon();
    P.heads = cel(P.sprites, [0, 1], (g, dark) => { P.ruff.draw(g, C.pale, C.ink); P.ruff.within(g, () => P.ruffSh.fill(g, LOW.pale)); P.ruffLn.fill(g, C.ink); P.head.fill(g, C.ink); if (!dark) P.hairs.fill(g, C.ink); }, [-116, -210, 116, 206]); P.top = cel(P.sprites, [0], (g) => { P.crown.black(g, C.ink); P.crown.within(g, () => P.silk.forEach((q, i) => q.fill(g, i ? LOW.rose : LOW.wall))); P.band.fill(g, C.deep); P.bandSh.fill(g, C.ink); P.brim.black(g, C.ink); P.rim.fill(g, C.hot); P.under.fill(g, LOW.red); }, [-174, -314, 174, -76])[0];
    P.scales = F.sprite((g) => { P.devilTone.fill(g, LOW.lime); P.devilRim.fill(g, C.ink); P.devilSh.fill(g, C.ink); }, [-152, -130, 152, 174], { still: true, zoom: 1.1 }); P.horns = P.horn.map((h, i) => F.sprite((g) => { h.draw(g, C.pale, C.ink); h.within(g, () => { P.hornSh[i].fill(g, LOW.pale); P.hornLn.fill(g, C.ink); }); }, i ? [34, -254, 208, -32] : [-208, -254, -34, -32], { still: true, zoom: 1.1 })); P.sprites.push(P.scales, ...P.horns);
    P.halves = cel(P.sprites, [0, 1], (g, i) => { P.half[i].draw(g, i ? C.hot : C.pale, C.ink); P.half[i].within(g, () => { P.tone[i].fill(g, i ? LOW.rose : LOW.pale); P.rimSh[i].fill(g, C.ink); P.shade[i].fill(g, C.ink); }); }, [-132, -136, 132, 170]);
  }
  const SATIN = { satin: true, fill: C.hot, ink: C.ink, seam: C.ink, hi: C.pale, w: [1.8, 4.6], shade: -1.1, long: 1.2, fat: 0.98, tip: 0.42, lap: true, gap: -3 }, LEFTOVER = { ...SATIN, long: 1.06 }, TAIL = { fill: C.ink, ink: C.hot, w: [-2, 5.4], shade: 1.1 };

  /* where everything of him is right now, for the world, for him and for his hand */
  function perform(s, t) {
    const dark = s.enraged > 0.5, sc = s.mood === 'idle' || !POSE[s.mood] ? playing(dark ? ENCORE : PLAYBILL, dark ? 14 : 20.6, t) : null, act = P.act, M = P.swing; let p = act(s, t, sc && sc[0], sc && sc[1]); const jump = act.jump; if (t !== P.t || jump) M.tick(t - P.t, jump); P.t = t;
    const v = M('load', sc || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0, 1.7, 0.85); if (v > 0.02) p = uneasy(p, v, t, dark);
    const trick = P.trick(s, t, s.mood === 'think' && v < 0.6 && !dark); let stick = null; const took = clamp((s.enraged - 0.5) / 0.3), n2 = soft(took);
    if (dark) {                                                // his face comes in half, and he catches both halves
      stick = P.arms(s, t, sc && sc[0], sc && sc[1]); const c = took < 1 ? (a, b) => mix(a, b, n2) : (a, b) => b;
      p = { ...p, hr: c(p.hr, stick.hr), wr: c(p.wr, stick.wr), er: c(p.er, stick.er), grip: c(p.grip, stick.grip), hl: c(p.hl, stick.hl), wl: c(p.wl, stick.wl), el: c(p.el, stick.el), onr: 0, onl: 0, fr: c(p.fr, HAND.knuckle), fl: c(p.fl, HAND.knuckle), veil: 0, hat: [0, 0, 0], mask: [0, 0, 0] };
    }
    { const n = tight() * 1.3 * smooth(90, 170, p.hr[0]) * (1 - p.onr); if (n) p = { ...p, hr: [p.hr[0] + n, p.hr[1]], er: [p.er[0] + n * 0.6, p.er[1]] }; }
    const r = P.blow(s, t), hit = P.blow.hit, breath = Math.sin(t * 1.2), hx = p.x + r * 13, hy = -196 + p.y - breath * 2 - s.beat * 3 - r * 13, turn = p.turn + breath * 0.008 + r * 0.09, bx = M('bx', hx * 0.4, 1.6, 0.5), by = M('by', (hy + 196) * 0.3 - r * 6, 2, 0.45), fd = dark ? s.lift : 0;
    const k = { p, t, trick, dark, stick, took, r, hit, hx, hy, turn, bx, by, sc, load: v, breath, flat: p.flat * 0.08 + hit * 0.1, S: [80 + bx, -84 + by], LS: [-80 + bx, -84 + by], H: [p.hr[0] + hx * p.onr, p.hr[1] + (hy + 196) * p.onr], E: [p.er[0] + hx * p.onr * 0.4, p.er[1] + (hy + 196) * p.onr * 0.4], w: p.wr + (dark ? 0 : trick.wrist), wl: p.wl, fl: p.fl };
    // ---- the left one: it lets go of the page in a curve, and it lands on it a little too hard
    const wide = Stage.view.side, lies = wide && !dark, q = corner(0, 0), up = smooth(0, 1, s.lift), off = clamp(up / 0.42), low = smooth(0.4, 1, up), g = clamp(p.grip, 0, 1.2), a = clamp(g), free = [p.hl[0] + hx * p.onl, p.hl[1] + (hy + 196) * p.onl], page = dark ? (wide ? [q.x - 22, q.y - 4] : [q.x + 58, q.y - 34]) : [q.x + 46, q.y - 52], fold = clamp(1 - (k.LS[0] - page[0] - 104) / 50), arc = Math.sin(a * Math.PI);
    k.up = up; k.off = off; k.low = low; k.grip = g; k.LH = [lerp(free[0], page[0], a) - arc * 12 - off * 30 * a, lerp(free[1], page[1], a) - arc * 26 + (g - a) * 60 + (p.press * 4 - off * 40 + low * 230) * a + p.sink * 0.4]; k.LE = [lerp(p.el[0] + hx * p.onl * 0.4, lerp((k.LS[0] + page[0]) / 2, page[0] - 34, fold), a), lerp(p.el[1], lerp(-116, -138, fold), a) + low * 200 * a];
    k.wl = lerp(p.wl, dark ? 1.5 : 2.12, a) - off * 0.4 * a; k.fl = dark ? p.fl : mix(p.fl, HAND.rest, a); if (!dark && a > 0.9) k.fl = { ...k.fl, u: k.fl.u.map((u, i) => u + 0.2 * Math.max(0, Math.sin(t * 5.2 - (3 - i) * 0.8)) * Math.max(0, Math.sin(t * 0.8))) };      // drums his fingers now and then
    /* across his hand lies on the lower edge of their window, over it with the fingers (laid): the same place and the same way out as everybody's. The arm knows where the wrist of it is, and the elbow is out to the side */
    k.lies = lies && a > 0.86; if (lies) {
      const v = Stage.view, G = corner(95, -19), n = -0.5 * up, c0 = Math.cos(n), s0 = Math.sin(n), at0 = (x, y) => [G.x + x * c0 - y * s0, G.y + x * s0 + y * c0]; G.x -= up * Math.max(190, G.x - v.l + 110); G.y -= up * 250 + Math.sin(up * Math.PI) * 26; const W1 = at0(-100, -11), E1 = at0(-205, -52);
      k.LH = [lerp(free[0], W1[0], a) - arc * 12, lerp(free[1], W1[1], a) - arc * 26 + (g - a) * 60 + p.sink * 0.4]; k.LE = [lerp(p.el[0] + hx * p.onl * 0.4, E1[0], a), lerp(p.el[1], E1[1], a)]; k.wl = lerp(p.wl, 1.5, a) - 0.5 * up * a; k.G = [corner(95, -19), (g - a) * 60, s.lift];
    }
    // ---- what hangs from him and comes later
    k.hat = [p.hat[0] + M('hatx', hx, 3.4, 0.3) - hx, p.hat[1] + clamp(M('haty', hy, 3.4, 0.3) - hy, -40, 6) * 0.8, p.hat[2] + (M('hatr', turn, 2.8, 0.24) - turn) * 0.7]; 
    const wing = (d, S, E, H, on) => { const u = lerp(0.3, 0.05, on), n = d > 0 ? 'r' : 'l', x = lerp(E[0], H[0], u), y = lerp(E[1], H[1], u); return [M('cx' + n, x, 1.9, 0.26), M('cy' + n, y, 1.7, 0.24)]; }; k.CR = wing(1, k.S, k.E, k.H, 0); k.CL = wing(-1, k.LS, k.LE, k.LH, a);
    if (stick) { k.tr = stick.tr + clamp((M('str', stick.hr[0], 2.4, 0.2) - stick.hr[0]) * 0.02, -0.5, 0.5) - r * 0.3; k.tl = stick.tl + clamp((M('stl', stick.hl[0], 2.2, 0.2) - stick.hl[0]) * 0.02, -0.5, 0.5) + r * 0.3; }
    P.hx = hx; P.hy = hy + p.sink; P.k = k;
    return k;
  }

  const pile = (...list) => ({ fill: (g, c) => { for (const q of list) q.fill(g, c); } });       // one shade out of several shapes that lie over each other. merge() would punch holes where they do
  /* teeth along a line, as one shape: how the knife takes a dark place out of a light one. P(u) a point of the line, u 0..1, V where the teeth point, n of them */
  function comb(g, P1, V, n, color, sd = 0) { g.beginPath(); for (let i = 0; i < n; i++) { const a = P1(i / n), b = P1((i + 1) / n), m = P1((i + 0.5) / n), l = 0.45 + 0.55 * Math.abs(F.hash(i * 13 + sd)); g.moveTo(a[0], a[1]); g.lineTo(m[0] + V[0] * l, m[1] + V[1] * l); g.lineTo(b[0], b[1]); } g.fillStyle = color; g.fill(); }
  /* cloth ends where the floor is. behind the page nobody can see how far down it goes */
  function onStage(g, fn) { const e = -corner(0, 0).x - 4; g.save(); g.beginPath(); g.rect(-700, -800, 1400, 794); g.rect(-e, -7, e * 2, 80); g.clip(); fn(); g.restore(); }
  /* one side of the cape, from his neck over the arm and down to the boards. it is also the curtain. A: where it hangs from, which is always a little behind the arm */
  function cape(g, t, d, k, A) {
    const nx = d * 40 + k.bx, ny = -104 + k.by, bx = A[0] + d * 34 + (d > 0 ? k.S[0] - 80 : k.LS[0] + 80) * 0.5, sag = 30 + clamp((-A[1] - 110) / 150) * 46, cx = lerp(nx, A[0], 0.6), cy = lerp(ny, A[1], 0.5) + sag, top = (u) => { const v = 1 - u; return [v * v * nx + 2 * v * u * cx + u * u * A[0], v * v * ny + 2 * v * u * cy + u * u * A[1]]; };
    const mid = (u, q) => { const [x, y] = top(u), fx = lerp(d * 14, bx, u), w = Math.sin(t * 1.3 + u * 5) * 4; return [lerp(x, fx, q) + (d * 16 * u + w) * Math.sin(q * Math.PI), lerp(y, 52, q)]; };
    const path = (e) => { g.beginPath(); for (let i = 0; i <= 10; i++) { const q = top(i / 10); g.lineTo(q[0], q[1] - e); } for (let i = 1; i <= 8; i++) { const q = mid(1, i / 8); g.lineTo(q[0] + d * e, q[1]); } g.lineTo(d * -8, 58); g.closePath(); };
    path(6); g.fillStyle = C.ink; g.fill(); path(0); g.fillStyle = C.deep; g.fill();
    for (const [u, w, h] of [[0.2, 15, 0.14], [0.47, 24, 0.1], [0.74, 20, 0.04], [0.95, 17, 0.02]]) { const a = mid(u, h), b = mid(u + 0.02, 0.55), c = mid(u + 0.03, 1); line(g, [[a[0], a[1], w * 0.3], [b[0], b[1], w * 0.68], [c[0], c[1], w * 1.5]], C.ink); comb(g, (q) => { const [x, y] = mid(u + 0.02, lerp(0.16, 0.96, q)); return [x - d * w * lerp(0.16, 0.6, q), y]; }, [-d * 9, -26], 9, C.ink, u * 90); }      // few folds, big ones, and red between them
    for (const u of [0.34, 0.86]) { const a = mid(u, 0.36), b = mid(u + 0.01, 0.66), c = mid(u + 0.02, 0.96); line(g, [[a[0], a[1], 0.6], [b[0], b[1], 3.4], [c[0], c[1], 1]], C.hot); }
    // the light comes from his feet and does not get any higher than this
    g.beginPath(); for (let i = 0; i <= 10; i++) { const q = top(i / 10); g.lineTo(q[0], q[1] - 2); } for (let i = 26; i >= 0; i--) { const q = mid(i / 26, i % 2 ? 0.16 + 0.05 * Math.abs(F.hash(i * 7)) : 0.3 + 0.16 * Math.abs(F.hash(i * 11 + 3))); g.lineTo(q[0], q[1]); } g.closePath(); g.fillStyle = C.ink; g.fill();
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
    const calm = !jaw && !paint; if (calm) P.halves[i].draw(g); else P.half[i].draw(g, fill, C.ink, jaw);
    P.half[i].within(g, () => {
      if (!calm) { P.tone[i].fill(g, fill === C.hot ? LOW.rose : LOW.pale); P.rimSh[i].fill(g, C.ink); P.shade[i].fill(g, C.ink); }
      if (i && (glum || !paint)) { P.tracks.fill(g, C.deep); if (glum && !(p.tear > 0.1) && q[5] < 50) P.tears.draw(g, C.accent, C.ink); } else if (!glum) at(g, 0, 0, 0, i ? -1 : 1, () => { dot(g, -68, 52, 19, 18, fill === C.hot ? C.deep : C.hot); S0.curl.fill(g, C.deep); }, 1);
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
    // ---- hat, head, mask
    const z = p.size * (dark ? 0.9 : 1), away = p.mask, see = P.look(s, t, hx, hy), u = t - P.act.turn, turning = !STARING[s.mood] && !p.mask[1] && u > 0.05 && u < 0.22 ? Math.sin((u - 0.05) / 0.17 * Math.PI) : 0, bare = away[1] < -40, look = { x: lerp(see.x, p.lead[0], p.lead[2]), y: lerp(see.y, p.lead[1], p.lead[2]) }, shut = bare || load > 0.75 ? 0 : Math.max(STARING[s.mood] ? 0 : F.blink(t, 4.9), turning > 0.3 ? 1 : 0, hit > 0.3 && s.mood !== 'hurt' && s.mood !== 'dying' ? 1 : 0, s.mood === 'crossed' && s.moodT % 1.6 > 1.44 ? 1 : 0); P.last = look;
    g.save(); g.translate(hx, hy); g.rotate(k.turn); if (dark) g.translate(0, 12); g.translate(0, 110); g.scale(z * (1 + k.flat), z * (1 - k.flat * 1.1)); g.translate(0, -110);
    P.heads[dark ? 1 : 0].draw(g);
    if (p.fall > 0) homework(g, t, p.fall < 0.38 ? 0.3 : 1, p.fall); else if (p.split > 0.08) homework(g, t, 1, 0, dark, true);      // while a mask is on, the mouth is on the mask
    if (dark) { if (p.fall < 1) at(g, p.split * 20 + p.fall * 60, -p.split * 92 - 150 * p.fall + 900 * p.fall * p.fall, p.split * 0.3 + p.fall * 1.2, 1, () => demon(g, t, s, p, look, shut, e, k.sc)); }
    else if (p.fall < 1) {
      if (bare) { eye(g, -1, p, look, 0); eye(g, 1, p, look, 0); }
      const burst2 = e * 2, word = s.talk * 20 * Math.sin(t * 11), speak = (h, v) => (v > 0.5 ? [...h.slice(0, 9), h[9] + v] : h), says = s.talk > 0.05 ? { ...p, l: speak(p.l, word), r: speak(p.r, -word) } : p; at(g, away[0], away[1], away[2], 1, () => {
        for (const d of [1, -1]) { const q = d < 0 ? p.l : p.r, f = Math.max(0, p.fall - (d < 0 ? 0.1 : 0)); at(g, q[0] + d * burst2 * 90 + d * 150 * f, q[1] + s.talk * d * 4 * Math.sin(t * 11) - burst2 * 40 - 130 * f + 900 * f * f, d * burst2 * 0.5 + d * (0.24 * p.split + 2.6 * f), 1, () => side(g, t, s, says, d, look, shut, bare || p.fall > 0 || p.split > 0.3)); }
        if (BT.Doodles && p.fall <= 0 && burst2 < 0.4) BT.Doodles.draw(g, t, { eyes: [[-52 + p.l[0], 2 + p.l[1], 27], [52 + p.r[0], 2 + p.r[1], 27]], mouth: [(p.l[0] + p.r[0]) / 2, 80 + (p.l[1] + p.r[1]) / 2, 50], chin: [0, 152], brow: [0, -64, 60], k: 1.25, only: UNDER });
      });
    }
    const h = k.hat, fly = dark ? 1 : clamp(e * 2.4); P.hatAt = null; if (fly < 1) at(g, h[0] + away[0], h[1] - fly * 260 + away[1], h[2] + fly * 1.2 + away[2], 1, () => { P.hatAt = g.getTransform(); P.top.draw(g); if (BT.Doodles && fly < 0.05) BT.Doodles.draw(g, t, { eyes: [[-h[0], 2 - h[1], 27]], mouth: [-h[0], 80 - h[1], 50], chin: [-h[0], 152 - h[1]], brow: [-h[0], -64 - h[1], 60], top: [0, -104, 92, 52], k: 1.25, only: OVER }); });
    if (p.sweat > 0.15) for (let i = 0; i < 5; i++) { const d = i % 2 ? 1 : -1, u1 = (t * 1.5 + i * 0.37) % 1; F.drop(g, d * (112 + u1 * 70), -40 - i * 10 - u1 * 30 + u1 * u1 * 96, (9 - i * 0.6) * p.sweat * (1 - u1 * 0.5), d > 0 ? 0.7 + u1 * 0.9 : Math.PI - 0.7 - u1 * 0.9, C.accent, C.ink); }
    if (p.bead > 0.1) { const u1 = (t * 0.42) % 1; F.drop(g, (dark ? 104 : 96) - 10 * Math.sin(u1 * 3), lerp(-60, 74, u1 * u1), 10 * p.bead * Math.min(1, u1 * 5), Math.PI / 2 - 0.1, dark ? C.hot : C.accent, C.ink); }
    if (p.tear > 0.1 && !dark && !bare) for (const j of [0, 0.5]) { const u1 = (t * 0.55 + j) % 1; F.drop(g, 60 + p.r[0] + u1 * 6, 40 + p.r[1] + u1 * u1 * 120, 9 * p.tear * Math.min(1, u1 * 5), Math.PI / 2, C.accent, C.ink); }
    g.restore();
    if (p.veil > 0.02) { limb(g, t, 1, k, 3, s); onStage(g, () => veil(g, t, k, p.veil)); }
    const cur = drawn(s, p), out = s.mood === 'crossed'; if (cur > 0.02 && !out) peekaboo(g, t, cur, hx, hy, dark); else { if (k.grip < 0.5) limb(g, t, -1, k, 2, s); if (p.veil > 0.02) { glove(g, k.H[0], k.H[1], k.w, 1.12, 2 * p.fr.front - 1, p.fr, SATIN); lap(g, k.H[0], k.H[1], p.veil); } else if (p.over < 0.5) limb(g, t, 1, k, 2, s); }
    if (cur > 0.02 && out) peekaboo(g, t, cur, hx, hy, null);      // nobody holds on to it any more: both hands are somewhere else
    g.restore();
    if (p.down > 0) finale(g, t, p.down, s.moodT + 0.5);
  }
  const UNDER = ['glasses', 'moustache', 'tooth', 'pox', 'cross'], OVER = ['horns'];      // the hat sits between them

  /* his arm. part 1: the upper arm, behind him. part 2: from the elbow to the fingertips. part 3: the same without the hand, for when there is a cape to go in between */
  function limb(g, t, d, k, part, s) {
    const S = d > 0 ? k.S : k.LS, E = d > 0 ? k.E : k.LE, H = d > 0 ? k.H : k.LH, rod = k.stick && k.took > 0.5 && (d < 0 || !k.stick.gone), w = rod ? (d > 0 ? k.tr : k.tl) - d * 1.45 : d > 0 ? k.w : k.wl, f = d > 0 ? k.p.fr : k.fl, z = 1.12, sh = TAIL.shade, ink = { ink: TAIL.ink, w: TAIL.w, sx: Math.cos(sh), sy: Math.sin(sh) };
    if (part === 1) { if (k.p.peek > 0.5) return; const up = hull([[...S, 66], [...to(S, E, 0.55), 62], [...E, 58]], { step: 8, start: 1 }); rind(g, up, ink, 0.4, 0.7); flesh(g, up, C.ink); return; }
    const L = Math.hypot(H[0] - E[0], H[1] - E[1]) || 1, low = hull([[...E, 58], [...to(E, H, 0.5), 54], [...to(E, H, Math.max(0.5, 1 - 16 / L)), 45]], { step: 8, start: 1, end: 0.2 }), cuffed = () => cuff(g, E, H, L, d), a = Math.atan2(H[0] - E[0], E[1] - H[1]); let bend = Math.abs(w - a) % TAU; if (bend > Math.PI) bend = TAU - bend;
    if (d > 0 || k.grip < 0.5) rind(g, low, ink, 0.02, 0.2, 0.95); flesh(g, low, C.ink);      // folded up over the page there is only a crumb of that line left
    const glv = k.p.fall > 0 ? LEFTOVER : SATIN, o = { limp: d > 0 ? 0 : 0.1 };
    const bent = bend > 1.35; if (bent) o.bent = 1; if (f.brim > 0.5 && P.hatAt) o.brim = (q) => { q.save(); q.beginPath(); q.rect(-60, -160, 120, 126); q.clip(); q.setTransform(P.hatAt); P.top.draw(q); q.restore(); }; const paw = () => { if (!bent) wrist(g, E, H, w, z, glv); if (d > 0 && k.trick.on) o.card = (q) => k.trick.card(q, () => P.prompt.draw(q), () => { P.blank.draw(q, C.pale, C.ink); star5(q, C.deep); }); if (k.stick && d > 0 && k.stick.gone) tossed(g, t, s, k); if (rod) grasp(g, H, w + d * 1.45, z, d, 5, glv, stickOf(g, t, s, k, d, H, w, z), bent); else { if (k.stick && !(d > 0 && k.stick.gone)) stickOf(g, t, s, k, d, H, w, z); glove(g, H[0], H[1], w, z, d * (2 * f.front - 1), f, glv, o); } };
    if (part === 3) { wrist(g, E, H, w, z, glv, bent); cuffed(); return; } if (!bent) { paw(); cuffed(); } else { wrist(g, E, H, w, z, glv, bent); cuffed(); paw(); }       // a hand that folds back lies on its cuff, the wrist stays inside it
  }
  /* across: the hand on the edge of the window. Forearm, hand, and then the cuff over the wrist of it */
  function laid(g, t, k) {
    const E = k.LE, H = k.LH, L = Math.hypot(H[0] - E[0], H[1] - E[1]) || 1, low = hull([[...E, 58], [...to(E, H, 0.5), 54], [...to(E, H, Math.max(0.5, 1 - 16 / L)), 45]], { step: 8, start: 1, end: 0.2 }), { p } = k, [q, slam, lift] = k.G, busy = Math.max(0, Math.sin(t * 0.8));
    sill(g, () => { rind(g, low, { ink: TAIL.ink, w: TAIL.w, sx: Math.cos(TAIL.shade), sy: Math.sin(TAIL.shade) }, 0.02, 0.2, 0.95); flesh(g, low, C.ink); });
    F.grip(g, q.x, q.y + slam, { fill: C.hot, ink: C.ink, hi: C.pale }, {
      s: 0.66, slim: 0.74, lift, press: p.press + k.r, drum: (i) => 0.6 * busy * Math.max(0, Math.sin(t * 5.2 - (3 - i) * 0.8)),        // drums his fingers now and then
      over: (h) => { for (const [x0, x1] of [[-72, -80], [-33, -34], [5, 11]]) line(h, [[x0, -58, 0.8], [(x0 + x1) / 2, -42, 5], [x1, -18, 0.8]], C.ink); line(h, [[24, -30, 0.8], [32, 6, 5.4], [31, 40, 0.8]], C.pale); },        // the three darts on the back of a dress glove, and one gleam
    });
    sill(g, () => cuff(g, E, H, L, -1));
  }
  function cuff(g, E, H, L, d) {
    const a = to(E, H, 1 - 40 / L), b = to(E, H, 1 - 7 / L), q = hull([[...a, 47], [...b, 54]], { step: 6, end: 0 }), n = [(H[1] - E[1]) / L, -(H[0] - E[0]) / L]; rind(g, q, { ink: C.ink, w: [2, 5], sx: 0.36, sy: -0.93 }); flesh(g, q, C.pale);
    for (const [c, h, w] of [[a, 24, 3], [b, 27.5, 3.6]]) line(g, [[c[0] + n[0] * h, c[1] + n[1] * h, w * 0.7], [c[0] - n[1] * -3, c[1] + n[0] * -3, w], [c[0] - n[0] * h, c[1] - n[1] * h, w * 0.7]], C.ink); const m = to(a, b, 0.5); dot(g, m[0] + n[0] * 11 * d, m[1] + n[1] * 11 * d, 6.6, 6.6, C.ink); dot(g, m[0] + n[0] * 11 * d, m[1] + n[1] * 11 * d, 4.4, 4.4, C.accent);
  }
  /* one of the two masks. sorry 0 it is the glad one. up 0..1 the ribbons stand on end */
  function ballMask(g, t, sorry, up) {
    for (const d of [-1, 1]) for (const j of [0, 1]) { const f = Stage.calm ? 0 : Math.sin(t * 5 + d + j * 1.7) * 9, y = lerp(44 + j * 26, -110 + j * 24, up); line(g, [[d * 104, -34, 6], [d * 132, lerp(-8, -60, up) + f * 0.4, 13 - j * 3], [d * (128 + j * 22) + f, y + f, 2]], C.ink); line(g, [[d * 104, -34, 2.6], [d * 132, lerp(-8, -60, up) + f * 0.4, 8 - j * 3], [d * (128 + j * 22) + f, y + f, 0.8]], sorry ? C.accent : C.deep); }
    P.ball.draw(g, sorry ? C.hot : C.pale, C.ink); P.holes[sorry].fill(g, C.ink);
    if (sorry) F.drop(g, 62, 40, 13, Math.PI / 2, C.accent, C.ink); else for (const d of [-1, 1]) dot(g, d * 74, 16, 11, 9, C.hot);
  }
  /* a mask on a stick. It is painted before the hand; what comes back is the stick, for inside the fist */
  function stickOf(g, t, s, k, d, H, w, z) {
    const a = d > 0 ? k.tr : k.tl, [cx, cy] = round(H, a, z, d), x = cx + Math.sin(a) * 116, chat = k.stick.chat * Math.abs(Math.sin(t * (d < 0 ? 9 : 5.2) + d)), y = cy - Math.cos(a) * 116 - chat * 7, scared = k.stick.chat === 0;
    const n = soft(k.took), u = (from, till) => lerp(from, till, n), X = Math.sin(a), Y = Math.cos(a), low = [cx - X * 52, cy + Y * 52], rod = (e) => { for (const [i, v, c] of [[0, 8, C.ink], [2, 3.6, C.accent]]) line(g, [[low[0] + X * i, low[1] - Y * i, v], [cx, cy, v], [lerp(cx, x, e), lerp(cy, y, e), v]], c); };
    if (n > 0.6) rod(1);                                        // all the way up behind the mask, wherever that is nodding
    at(g, u(k.hx + d * 90, x), u(k.hy - 40, y), u(d * 0.5, a), u(1, 0.56), () => ballMask(g, t, d > 0 ? 1 : 0, scared ? 1 : 0));
    return () => { if (n < 0.6) return; g.save(); g.scale(d / z, 1 / z); g.rotate(-a); g.translate(-cx, -cy); rod(0.55); g.restore(); };
  }
  /* he needs the hand, so she goes up in the air. He catches her. He has always caught her */
  function tossed(g, t, s, k) { const u = k.stick.gone, x = 176 + Math.sin(u * 2.4) * 12, y = -120 - 620 * u + 500 * u * u; at(g, x, y, u * TAU * 1.62, 0.56, () => { line(g, [[0, 0, 13], [0, 290, 13]], C.ink); line(g, [[0, 0, 6], [0, 288, 6]], C.accent); ballMask(g, t, 1, 1); }); }

  /* not here. try the matinee. one hand over the other, so that nothing can get out. busy: the other one is out there holding a mask */
  /* how far the curtain is shut. He is struck out behind it, and then it takes a moment to open */
  let shut = 0, open0 = 0; const drawn = (s, p) => { if (s.mood !== 'crossed') return (shut = p.peek); if (s.moodT < 0.02) open0 = shut; shut = Math.max(p.peek, open0 * (1 - smooth(0.02, 0.24, s.moodT))); return shut; };
  function peekaboo(g, t, k, hx, hy, busy) {
    const v = Stage.view, far = Math.max(v.side ? 660 : 400, v.r + 20), j = calm() ? 0 : 1, Y = [-470, -400, -330, -290, -250, -210, -170, -130, -90, -40, 20, 60], gap = (y) => (1 - k) * 330 + 5 + 80 * Math.exp(-Math.pow((y - hy - 2) / 50, 4)) + 3 * Math.sin(t * 29 + y * 0.05) * j;
    for (const d of [-1, 1]) {
      const edge = (e) => Y.map((y) => [hx * 0.5 + d * (gap(y) - e), y]), path = (e) => { g.beginPath(); edge(e).forEach((q) => g.lineTo(q[0], q[1])); g.lineTo(d * far, 60); g.lineTo(d * far, -470); g.closePath(); };
      path(7); g.fillStyle = C.ink; g.fill(); path(0); g.fillStyle = LOW.red; g.fill();
      for (let i = 0; i < (v.side ? 11 : 6); i++) { const x0 = (y) => hx * 0.5 + d * (gap(y) * (1 - Math.min(i, 8) * 0.12) + 58 + i * 58); line(g, [[x0(-360), -360, 1], [x0(-210), -210, 26], [x0(40), 60, 36]], C.deep); }
      for (let i = 0; i < (v.side ? 11 : 6); i++) { const x = (y) => hx * 0.5 + d * (gap(y) * (1 - Math.min(i, 8) * 0.12) + 30 + i * 58), w = 15 + (i * 7) % 9; line(g, [[x(-460), -470, w * 0.5], [x(-210) + d * 8, -210, w], [x(-120), -110, w * 0.7], [x(40) + d * 4, 60, w * 1.6]], C.ink); comb(g, (q) => { const y = lerp(-380, 40, q); return [x(y) + d * w * 0.4, y]; }, [d * 15, -40], 15, C.ink, i * 31); if (i % 2) line(g, [[x(-260) - d * 12, -260, 0.6], [x(-130) - d * 11, -130, 5], [x(40) - d * 14, 50, 2]], C.hot); }
      g.beginPath(); g.moveTo(d * far, -480); g.lineTo(hx * 0.5 + d * (gap(-470) - 7), -480); { const a = hx * 0.5 + d * (gap(-380) - 7), n = v.side ? 44 : 30; for (let i = 0; i <= n; i++) g.lineTo(lerp(a, d * far, i / n), i % 2 ? -360 + 20 * F.hash(i * 5) : -300 + 46 * F.hash(i * 9 + 2)); } g.closePath(); g.fillStyle = C.ink; g.fill();
      line(g, edge(-3).map((q) => [q[0], q[1], 6]), C.accent);
    }
    if (k > 0.6 && busy !== null) for (const [d, y] of busy ? [[1, -84]] : [[-1, -100], [1, -62]]) {
      const sh = { ink: C.ink, w: SATIN.w, sx: Math.cos(SATIN.shade), sy: Math.sin(SATIN.shade) };        // they come round the edge from behind it, and that is where they begin
      for (let i = 0; i < 4; i++) { const yy = y - 26 + i * 16.5 + swing(t, 31 + d, 1) * j, x0 = hx * 0.5 + d * (gap(yy) - 1), l = [27, 33, 31, 24][i], q = hull([[x0, yy, 17], [x0 + d * l * 0.5, yy - 2 + i, 18.5], [x0 + d * l, yy + (i - 1.5) * 1.6, 14]], { step: 4, start: 0.9 }); rind(g, q, sh); flesh(g, q, C.hot); line(g, [[x0 + d * l * 0.42, yy - 6, 0.5], [x0 + d * (l * 0.42 + 2), yy, 2.2], [x0 + d * l * 0.42, yy + 6, 0.5]], C.ink); line(g, [[x0 + d * l * 0.6, yy - 4, 0.4], [x0 + d * l * 0.82, yy - 4, 2], [x0 + d * l * 0.98, yy - 2, 0.4]], C.pale); }
    }
  }
  /* the hem goes round behind his fist and over his wrist, so his arm is under it and not simply over */
  function lap(g, x, y, v) {
    if (v < 0.5) return; const q = (e) => { g.beginPath(); g.moveTo(x + 46, y - 21); g.quadraticCurveTo(x + 2 - e, y - 29 - e, x + 3 - e, y - 2); g.quadraticCurveTo(x + 4 - e, y + 26, x + 20 - e, y + 52); g.lineTo(x + 44, y + 52); g.closePath(); }; q(5); g.fillStyle = C.ink; g.fill(); q(0); g.fillStyle = C.deep; g.fill();
    line(g, [[x + 48, y - 20, 4], [x + 50, y + 8, 13], [x + 42, y + 56, 20]], C.ink); comb(g, (u) => [x + 46 - u * 6, y - 8 + u * 54], [-15, -18], 6, C.ink, 5); line(g, [[x + 50, y - 20, 5], [x + 20, y - 26, 5], [x + 4, y - 16, 4.6], [x + 3, y + 4, 4], [x + 9, y + 26, 2.4], [x + 19, y + 50, 0.8]], C.accent);
  }
  /* across the face, up to the eyes. he has been waiting all day to do this */
  function veil(g, t, k, v) {
    const hx = k.H[0], hy = k.H[1] - 6, w = Math.sin(t * 1.4) * 6, far = Math.max(330, Stage.view.r + 60), low = (1 - v) * 260, Q = [[far, 60], [far - 12, -170 + low], [250, -146 + w + low * 0.8], [158, -104 + w + low * 0.4], [hx - 46, hy - 14], [hx - 100, hy + 34], [hx - 122, 60]];
    const path = (e) => { g.beginPath(); g.moveTo(Q[0][0], Q[0][1]); g.lineTo(Q[1][0], Q[1][1] - e); g.bezierCurveTo(Q[2][0], Q[2][1] - e, Q[3][0], Q[3][1] - e, Q[4][0], Q[4][1] - e); g.bezierCurveTo(Q[5][0] - e, Q[5][1] - 40, Q[5][0] - e, Q[5][1], Q[6][0] - e, Q[6][1]); g.closePath(); };
    path(7); g.fillStyle = C.ink; g.fill(); path(0); g.fillStyle = C.deep; g.fill();
    for (let i = 0, n = Math.round(5 + (far - 330) / 62); i < n; i++) { const u = (i + 0.3) / 5, x = lerp(hx - 30, 292, u), y = lerp(hy + 10, -136 + low, Math.min(1, u)); line(g, [[x, y, 0.8], [x - 6 + u * 10, lerp(y, 50, 0.5), 11 + (i % 3) * 5], [x - 20 + u * 30, 58, 24 + (i % 2) * 12]], C.ink); comb(g, (q) => [lerp(x, x - 14 + u * 22, q) + lerp(2, 9 + (i % 2) * 4, q), lerp(y + 6, 50, q)], [13, -20], 7, C.ink, i * 17); }
    for (const u of [0.1, 0.52, 0.86]) { const x = lerp(hx - 60, 280, u); line(g, [[x, hy + 34, 0.6], [x - 6, -20, 3.6], [x - 10, 40, 1]], C.hot); }
    { const Y = (x) => (x < hx - 46 ? hy - 12 : x < 250 ? lerp(hy - 12, -146 + w + low * 0.8, smooth(hx - 46, 250, x)) : -150 + low), x0 = hx - 70, n = 32; g.beginPath(); for (let i = 0; i <= n; i++) { const x = lerp(x0, far, i / n); g.lineTo(x, Y(x) + 2); } for (let i = n; i >= 0; i--) { const x = lerp(x0, far, i / n); g.lineTo(x + 3, Y(x) + (i % 2 ? 9 : 22 + 26 * Math.abs(F.hash(i * 9 + 4))) * Math.min(1, i / 5)); } g.closePath(); g.fillStyle = C.ink; g.fill(); }
    line(g, [[far - 12, -171 + low, 4], [250, -148 + w + low * 0.8, 5], [146, -110 + w + low * 0.4, 5], [hx - 44, hy - 15, 5], [hx - 86, hy + 4, 3]], C.accent);
  }
  function buildDemon() {
    const m = (s) => [s, mirror(s)];
    P.horn = m('-46,-92! -84,-84 -112,-104 -140,-146 -146,-196 -122,-244! -176,-206 -194,-140 -170,-80 -122,-44 -84,-46!').map((q) => form(q, { w: [2.4, 7], shade: -1.2, rough: 0.8 })); P.hornLn = all(m('-92,-50,2 -88,-70,7 -98,-90,2 ').concat(m('-124,-58,2 -122,-86,8 -130,-112,2'), m('-156,-84,2 -150,-116,8 -146,-142,2'), m('-180,-124,2 -166,-150,7 -150,-172,2'), m('-184,-168,1.6 -166,-186,5 -146,-200,1')), brush, { rough: 0.5 });
    P.devil = form('0,-104! -30,-124 -74,-116 -112,-84 -128,-30 -120,22! -146,34 -124,60! -140,80 -112,92! -98,120 -60,154 -22,146 0,170! 22,146 60,154 98,120 112,92! 140,80 124,60! 146,34 120,22! 128,-30 112,-84 74,-116 30,-124', { w: [2.6, 7], shade: -1.2, rough: 0.8 });
    P.devilSh = blot('-150,-150! 150,-150! 140,10! 118,-30 96,-50! 84,-68 60,-62 40,-44! 30,-70 14,-50 0,-20! -14,-50 -30,-70 -40,-44! -60,-62 -84,-68 -96,-50! -118,-30 -140,10!', { rough: 1.2 });
    const both = [-1, 1].map((d) => [d, (q) => (d > 0 ? q : mirror(q)), d > 0 ? Math.PI - 0.5 : 0.5, d > 0 ? 0 : 1]);
    P.devilTone = pile(...both.flatMap(([, on, dir, flip]) => [blot(on('160,-30! 120,-20 114,22 112,64! 92,110! 50,160! 160,170!'), { rough: 1 }), feather(on('120,-20 114,22 112,64 92,110'), { n: 9, len: [10, 30], w: 13, dir, flat: 1, flip })]));
    P.devilRim = pile(...both.map(([, on, dir, flip]) => feather(on('126,-4 120,40 116,80 100,118'), { n: 10, len: [8, 24], w: 7, dir, flat: 1, flip })));
    P.hornSh = m('-200,-60! -60,-40! -96,-62 -132,-98 -158,-148 -146,-236! -230,-200!').map((q, i) => pile(blot(q, { rough: 1 }), feather((i ? mirror : (a) => a)('-96,-62 -132,-98 -158,-148 -150,-210'), { n: 9, len: [10, 28], w: 11, dir: i ? Math.PI + 0.9 : -0.9, flat: 1, flip: i })));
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
    P.horns.forEach((h, i) => at(g, 0, 0, (i ? 1 : -1) * Math.sin(t * 1.6) * 0.012, grow * heat, () => h.draw(g)));
    P.devil.draw(g, C.accent, C.ink, jaw); P.devil.within(g, () => P.scales.draw(g), jaw); P.whorl.fill(g, C.deep);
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
    for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, v = 1 - u, tx = lerp(-X, X, u), ty = v * v * yl + 2 * v * u * (up * 2 - (yl + yr) / 2) + u * u * yr, by = lerp(yl * v + yr * u, low, Math.pow(4 * u * v, 0.6)), room = by - ty, fang = i === 2 || i === 6, h = fang ? room * 0.86 : room * 0.46, w2 = X * 0.2; poly(g, fang ? [[tx - w2 * 0.5, ty - 4], [tx + w2 * 0.5, ty - 4], [tx + 1, ty + h]] : [[tx - w2 * 0.46, ty - 4], [tx + w2 * 0.46, ty - 4], [tx + w2 * 0.4, ty + h], [tx - w2 * 0.4, ty + h]], C.pale); const low2 = i === 1 || i === 7 || i === 4; if (!fang) poly(g, low2 && i !== 4 ? [[tx - w2 * 0.4, by + 4], [tx + w2 * 0.4, by + 4], [tx, by - room * 0.44]] : [[tx - w2 * 0.44, by + 4], [tx + w2 * 0.44, by + 4], [tx + w2 * 0.36, by - room * 0.4], [tx - w2 * 0.36, by - room * 0.4]], C.pale); }
    g.restore(); P.snout.draw(g, C.accent, C.ink); P.snoutLn.fill(g, C.ink);
    if (BT.Doodles && p.fall <= 0) BT.Doodles.draw(g, t, { eyes: [[-52, 2, 28], [52, 2, 28]], mouth: [0, 74, 66], chin: [0, 172 + wide], brow: [0, -62, 60], top: [0, -92, 86, 52], k: 1.3 });
    if (p.tear > 0.8 && w < 0.5) for (const j of [0, 0.5]) { const u = (t * 0.55 + j) % 1; F.drop(g, 74, 30 + u * u * 120, 9 * Math.min(1, u * 5), Math.PI / 2, C.hot, C.ink); }
  }
  /* she has a test tomorrow. u: how long she has been sitting there uncovered, she looks up after a while. gone: seconds since the mask fell for good. under: the mask only hops, her chin is all you get. mute: the mask does the talking */
  function homework(g, t, u, gone = 0, under = false, mute = false) {
    const seen2 = u > 0.75, shy = gone > 1.5, look = !seen2 ? { x: 0.1 + 0.3 * Math.sin(t * 5), y: 0.9 } : gone > 0.62 && gone < 1.05 ? { x: gone < 0.84 ? -1 : 1, y: 0.1 } : { x: 0, y: 0.05 }, lids = gone > 1.06 && gone < 1.2 ? 0 : 1;
    at(g, 0, 8 + (seen2 ? -4 : 6), seen2 ? 0 : 0.1, 1.12, () => {
      face(g, { open: seen2 ? [1.2 * lids, 1.2 * lids] : [0.5, 0.5], sq: shy ? [0.3, 0.3] : [0, 0], slant: [0, 0], iris: seen2 ? 0.5 : 1, wince: 0, look, brow: seen2 ? [[18, shy ? -0.6 : -0.2], [18, shy ? -0.6 : -0.2]] : [[0, 0.1], [0, 0.1]], mouth: shy ? { w: 22, l: -4, r: -8, top: 1, open: 8, lip: 6, skew: 0, tooth: 7, grit: 1 } : seen2 ? { w: 11, l: 1, r: 1, top: -3, open: 13, lip: 6, skew: 0, tooth: 0 } : { w: 16, l: 4, r: 2, top: 0, open: 2, lip: 6, skew: 0.3, tooth: 0 }, cry: 0, smudge: 0, mute }, C.ink, C.pale, false);
      g.lineWidth = 5; g.strokeStyle = C.deep; for (const x of [-42, 43]) { g.beginPath(); g.arc(x, seen2 ? 14 : 22, 37, 0, TAU); g.stroke(); } line(g, [[-6, 14, 4], [0, 9, 5], [7, 14, 4]], C.deep);
      for (const i of [0, 1]) { T.swag[i].fill(g, C.ink); if (!under) T.hair[i].fill(g, C.pale); } line(g, [[52, -66, 9], [118, -104, 9]], C.ink); line(g, [[54, -67, 5], [116, -103, 5]], C.accent); line(g, [[112, -101, 6], [122, -107, 6]], C.hot);        // pencil
      if (BT.Doodles && !mute) BT.Doodles.draw(g, t, { eyes: [[-42, 14, 30], [43, 14, 30]], mouth: [1, 66, 26], chin: [0, 110], brow: [0, -40, 48], top: [0, -84, 76, 54] });        // it went right through
    });
  }
  /* it comes down like a verdict. then a hand finds the gap */
  function finale(g, t, k, mt) {
    const y = lerp(-960, 0, k * k) + (k >= 1 ? Math.abs(Math.sin(Math.min(1, (mt - 3.65) * 2.6) * Math.PI)) * -16 : 0), sway = k >= 1 ? Math.exp(-(mt - 3.65) * 1.6) * Math.sin((mt - 3.65) * 9) * 14 : 0;
    g.fillStyle = LOW.red; g.fillRect(-560, y - 900, 1120, 900 + 40);
    for (let i = 0; i < 17; i++) { const x = -496 + i * 62 + sway * 0.4, w = 16 + (i * 7) % 13, z = Math.sin(t * 1.2 + i) * 2 + sway; line(g, [[x + 31, y - 350, 1], [x + 31 + z * 0.5, y - 180, 25], [x + 30 + z, y + 40, 38]], C.deep); line(g, [[x, y - 470, w], [x + z * 0.5, y - 220, w], [x + z, y + 40, w * 1.6]], C.ink); comb(g, (q) => [x + z * q + w * lerp(0.42, 0.74, q), y + lerp(-380, 30, q)], [14, -40], 13, C.ink, i * 31); if (i % 3 === 1) line(g, [[x + 22, y - 250, 0.6], [x + 23 + z * 0.5, y - 120, 4], [x + 24 + z, y + 30, 2]], C.hot); }
    g.beginPath(); g.moveTo(-560, y - 900); for (let i = 0; i <= 56; i++) g.lineTo(-560 + i * 20, y + (i % 2 ? -350 + 20 * F.hash(i * 5) : -290 + 50 * F.hash(i * 9 + 2))); g.lineTo(560, y - 900); g.closePath(); g.fillStyle = C.ink; g.fill();
    for (let i = 0; i < 24; i++) { const x = -414 + i * 36, q = sway * 0.3; poly(g, [[x - 5, y + 14], [x + 5, y + 14], [x + 10 + q, y + 38], [x - 10 + q, y + 38]], C.accent); }
    const h = smooth(4.4, 4.8, mt) * (1 - smooth(7.4, 7.8, mt)); if (h > 0) { const yy = -150 + (1 - h) * 60, wv = Math.sin(mt * 6.4) * 0.34 * (mt > 5 ? 1 : 0), E = [20, 60], H = [28, yy + 14]; poly(g, [[16, -470], [30, -240], [74 * h, -140], [84 * h, -40], [90 * h, 40], [-46 * h, 40], [-40 * h, -40], [-20 * h, -140], [8, -260]], C.ink); const q = hull([[...E, 58], [...to(E, H, 0.5), 52], [...to(E, H, 0.9), 45]], { step: 8, end: 0.2 }); rind(g, q, { ink: C.hot, w: TAIL.w, sx: 0.45, sy: 0.9 }); flesh(g, q, C.ink); wrist(g, E, H, wv, 1.1, LEFTOVER); glove(g, H[0], H[1], wv, 1.1, 1, HAND.palm, LEFTOVER, { limp: wv * 2 }); cuff(g, E, H, Math.hypot(H[0] - E[0], H[1] - E[1]) || 1, 1); }
  }
  /* he has hold of the corner of the page, the way you hold a tablecloth */
  function bossHand(g, t, s) {
    const k = perform(s, t); g.save(); g.translate(0, k.p.sink);
    if (k.grip >= 0.5 && k.up < 0.985) { g.save(); if (k.lies) laid(g, t, k); else { if (k.up > 0.4) above(g, edgeOf()); limb(g, t, -1, k, 2, s); } g.restore(); }
    if (k.p.over >= 0.5) limb(g, t, 1, k, 2, s); g.restore();
  }

  /* ================================================================ CURTAIN  (page space)
     X's become O's, and O's become X's. The warning is two arrows chasing each other round the mark. The blow: his arm goes across, a bit of curtain is on every marked square and
     nowhere else, something turns round under it (BT.Board flips the marks, twice), and then it is off, and that is somebody else. Seconds from the start of the attack mood */
  const SWISH = { dur: 1.42, covers: 0.3, hit: 0.44, opens: 1.06 };

  /* two arrows chasing each other: one of yours, one of his */
  function swap(g, x, y, r, a, w) {
    for (const [pass, extra] of [[0, 5], [1, 0]]) for (const [i, col] of [[0, BLUE], [1, RED]]) {
      const q = a + i * Math.PI, e = q + 2.25; g.lineCap = 'butt'; g.lineWidth = w + extra; g.strokeStyle = pass ? col : C.ink; g.beginPath(); g.arc(x, y, r, q, e); g.stroke();
      const h = w * 1.5 + extra * 0.8; g.fillStyle = pass ? col : C.ink; g.beginPath(); for (const [u, v] of [[-h, 0], [h, 0], [0, h * 1.7]]) { const px = r + u, py = v - (pass ? 0 : extra * 0.3); g.lineTo(x + Math.cos(e) * px - Math.sin(e) * py, y + Math.sin(e) * px + Math.cos(e) * py); } g.fill();
    }
  }
  function telegraph(g, t, a) { a.cells.forEach((c, i) => swap(g, c.x, c.y, c.size * 0.445, (Stage.calm ? 0.6 : t * 1.7) + i, c.size * 0.074)); }
  /* his right hand, in scene space: back for the cape, across in two frames, hold, and away with it. home again below his chin */
  const CAST = {
    hand: (u) => track(u, [[0, [184, -292]], [0.18, [222, -262]], [0.28, [232, -244]], [0.37, [-146, -36], 1], [0.62, [-150, -38]], [0.68, [-140, -42]], [0.8, [-250, -96], 1], [0.92, [-196, -70]], [1.1, [40, -34]], [1.38, [186, -170]]]),
    wrist: (u) => track(u, [[0, 3.383], [0.18, 0.5], [0.28, 0.66], [0.37, -1.8, 1], [0.68, -1.74], [0.8, -1.2, 1], [1.1, -0.9], [1.38, 0.1]]),
  };
  const attack = {
    dur: SWISH.dur, hit: SWISH.hit / SWISH.dur,
    draw(g, p, a) {
      const t = p * SWISH.dur, right = Math.max(...a.cells.map((c) => c.x), 0);
      a.cells.forEach((c, i) => {
        const z = c.size, u = t - SWISH.covers - clamp((right - c.x) / 400) * 0.08, v = t - SWISH.opens - i * 0.02, off = clamp(v / 0.11);
        if (u < 0) { swap(g, c.x, c.y, z * 0.445, t * lerp(2, 12, clamp(t / SWISH.covers)) + i, z * 0.074); return; }
        if (off < 1) twistUnder(g, c, u, t, 1 - off * off);
        if (v > 0.09 && v < 0.33) { const q = (v - 0.09) / 0.24; for (let j = 0; j < 9; j++) { const b = j / 9 * TAU + 0.2, r0 = z * lerp(0.4, 0.62, q), r1 = r0 + z * 0.3 * (1 - q); line(g, [[c.x + Math.cos(b) * r0, c.y + Math.sin(b) * r0, 0.6], [c.x + Math.cos(b) * (r0 + r1) / 2, c.y + Math.sin(b) * (r0 + r1) / 2, 8 * (1 - q)], [c.x + Math.cos(b) * r1, c.y + Math.sin(b) * r1, 0.6]], C.deep); } }
      });
    },
  };
  /* a small curtain on the top edge of the square, with the fringe of the big one. It falls, somebody turns round behind it, and it is up again. k 1 it hangs .. 0 it is gone */
  function twistUnder(g, c, u, t, k) {
    const z = c.size, down = (u < 0.05 ? lerp(0.15, 1.08, u / 0.05) : 1 + 0.08 * Math.exp((0.05 - u) * 26) * Math.cos((u - 0.05) * 60)) * k, H = z * 0.84 * down, W = z * 0.46, top = -z * 0.48, big = Stage.calm ? 0 : Math.sin(clamp((u - 0.16) / 0.4) * Math.PI), whip = 1 - k; if (down < 0.05) return;
    const X = (a, v) => W * a * (1 + big * Math.sin(v * 2.7) * (0.09 + 0.5 * (1 - a * a))), Y = (a, v) => top + H * v + z * v * (0.016 * Math.cos(a * 15.7) + whip * 0.07 * Math.sin(a * 5 + u * 60) - big * 0.05 * (1 - a * a)), V = [0, 0.2, 0.4, 0.6, 0.8, 1];
    at(g, c.x, c.y, 0, 1, () => {
      g.beginPath(); for (const v of V) g.lineTo(X(-1, v), Y(-1, v)); for (let i = -19; i < 20; i++) g.lineTo(X(i / 20, 1), Y(i / 20, 1)); for (let i = 5; i >= 0; i--) g.lineTo(X(1, V[i]), Y(1, V[i])); g.closePath();
      g.lineJoin = 'round'; g.lineWidth = z * 0.07; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.deep; g.fill();
      for (const [e, col] of [[z * 0.024, C.ink], [0, C.accent]]) for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 3 - 1, x = X(a, 1), y = Y(a, 1), l = z * (0.095 + 0.05 * whip), h = z * 0.03 + e, f = z * 0.052 + e, q = z * 0.008 * Math.sin(u * 30 + i); poly(g, [[x - h, y - e], [x + h, y - e], [x + f + q, y + l + e], [x - f + q, y + l + e]], col); }
      for (let i = 0; i < 5; i++) { const a = (i + 0.66) / 2.5 - 1, f = (v) => 0.03 + 0.075 * v; g.beginPath(); for (const v of V) g.lineTo(X(a - f(v), v), Y(a - f(v), v)); for (let j = 5; j >= 0; j--) g.lineTo(X(a + f(V[j]), V[j]), Y(a + f(V[j]), V[j])); g.closePath(); g.fillStyle = C.ink; g.fill(); if (i % 2 === 0) line(g, [[X(a - 0.25, 0.06), Y(a, 0.06), 0.6], [X(a - 0.25, 0.5), Y(a, 0.5), z * 0.026], [X(a - 0.25, 0.92), Y(a, 0.92), 0.6]], C.hot); }
      if (down > 0.5) comb(g, (q) => [X(q * 1.96 - 0.98, 0.04), Y(q * 1.96 - 0.98, 0.04)], [0, H * 0.4], 11, C.ink, 7);        // dark at the top, like the big one
      g.fillStyle = C.ink; g.fillRect(-z * 0.5, top - z * 0.03, z, z * 0.055);                 // what it hangs on
    });
  }
  /* "Thea lifts one hand to her face, and lifts the face." what she puts back is his */
  function morphBeat(g, t, p, s) {
    const k = (p - 0.215) / 0.13; if (k < 0 || k > 1.12) return; const u = clamp(k / 0.42), e = u * u, out = clamp((k - 0.86) / 0.26), x = lerp(300, -12, e), y = lerp(-430, -190, e) + out * 60;
    at(g, x, y, lerp(1.5, 0, e) + (k > 0.42 && k < 0.6 ? Math.sin(k * 90) * 0.03 : 0), lerp(0.7, 0.92, e) * (1 - out * out), () => { for (const d of [1, -1]) side(g, t, s, { l: LAUGH, r: WEEP, pupil: 0.16, grit: 0 }, d, { x: 0, y: 0 }, 1); });
    if (k > 0.42 && k < 0.7) { const q = (k - 0.42) / 0.28; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = 130 + q * 120; line(g, [[-12 + Math.cos(a) * r, -190 + Math.sin(a) * r, 0.6], [-12 + Math.cos(a) * (r + 34), -190 + Math.sin(a) * (r + 34), 12 * (1 - q)], [-12 + Math.cos(a) * (r + 80), -190 + Math.sin(a) * (r + 80), 0.6]], i % 2 ? C.accent : C.pale); } }
  }

  /* ================================================================ */
  function build() {
    L = {}; buildParts(); buildHall(); buildThea(); buildStage(); buildPhantom();
    for (const k in L) if (k !== 'late' && k !== 'color' && k !== 'blaze' && k !== 'dusk') L[k].paint();                // pay for the pictures now, not on the first frame. Those four are asked for when somebody will need them
    [...R.sprites, ...P.sprites, ...W.sprites].forEach((s) => { if (!W.late.includes(s)) s.bake(); });
  }
  function free() {
    if (!L) return;
    for (const k in L) L[k].free();
    [...R.sprites, ...R.tinted, ...P.sprites, ...W.sprites].forEach((s) => s.free());
    R = T = W = P = L = S0 = null; wet.t = -9;
  }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.drama = { moods: ['crossed'],
    palette: C, build, free,
    classroom, student, studentHand,
    world, boss: F.back(boss), bossHand: F.back(bossHand),
    telegraph, attack, morphBeat,
  };
})(window.BT = window.BT || {});

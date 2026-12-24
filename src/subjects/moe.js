/* BLEEDTHROUGH: Detention. Moe, asleep since October. Full color from the first second, no boss half.

   Two of him. s.enraged 0: a mountain that used to be a hoodie, with dust for snow and somebody's flag on it, black hair for a sea, and a
   cheek on the Z key. s.enraged 1: the hair is a wave that breaks over his face, and only one half of that face has woken up.
     TOOLS    letters, dust, a mouth, a hand nobody has cut the nails of
     ROOM     a projector and his lines: "I will not sleep in class." He got as far as the third. And what is on the wall behind it
     ASLEEP   poses, then parts, then draw. What he dreams hangs over him in a cloud: it is the only way to see what he thinks
     WAKING   the two seconds in between, on a clock of its own: it starts when s.enraged leaves 0, whatever mood he is in
     AWAKE    poses, then parts, then draw
     PAGE     the Z's that hang over it, and a drop of drool that says how much noise he will still take
   Never more than two hands: the one on the page is one of them, and when he needs it upstairs it leaves the page first. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, inCubic, outCubic, rnd, noise1, seed, merge, form, blot, brush, feather } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner } = F, Stage = BT.Stage;

  const C = { ink: '#0a0c14', deep: '#3c4a7a', hot: '#e0483e', accent: '#9ad1c0', pale: '#e8e6ef' };
  const YOU = '#1729b4';                                                // your ink. He has nightmares about it
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const say = (g, str, x, y, size, turn, color, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const ring = (g, x, y, rx, ry = rx) => { g.lineWidth = 3; g.strokeStyle = C.ink; g.beginPath(); g.ellipse(x, y, rx + 1, ry + 1, 0, 0, TAU); g.stroke(); };      // over the edge of something that has just been clipped
  const shapeOf = (g, pts, color) => { g.fillStyle = color; g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };

  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  /* hit again before the last one is over: they stay in it, instead of coming to it once more from whatever they were doing before */
  const steady = (poses, speed) => { const pose = F.poser(poses, speed), first = speed.hurt; let m = null, u = 0; return (s, t) => { if (s.mood !== m) speed.hurt = first; else if (m === 'hurt' && s.moodT < u) speed.hurt = -1; m = s.mood; u = s.moodT; return pose(s, t); }; };
  /* follow(rate)(t, target): eases towards the target, so what only the idle does can fade out when a mood begins */
  function follow(rate) { let v = null, last = 0; return (t, to) => { const dt = t - last; last = t; if (v === null || dt <= 0 || dt > 0.4) return (v = to); return (v += (to - v) * (1 - Math.exp(-dt * rate))); }; }

  /* the two or three frames the other way before anything sudden */
  const ant = (mt, d = 0.13) => (mt < d ? Math.sin(mt / d * Math.PI) : 0);

  let R = null, Z = null, M = null, L = null;                         // room, the sleeper, the other one, layers

  /* ================================================================ TOOLS */
  /* a letter to sleep by. x, y its middle, z its height */
  const ZED = [[-0.42, -0.5], [0.46, -0.54], [0.43, -0.27], [-0.04, 0.25], [0.46, 0.2], [0.5, 0.48], [-0.5, 0.54], [-0.46, 0.27], [0.03, -0.24], [-0.42, -0.2]];
  function zed(g, x, y, z, a, fill, rim = C.ink, pad = 0.16) {
    const c = Math.cos(a) * z, d = Math.sin(a) * z; g.beginPath(); for (const [u, v] of ZED) g.lineTo(x + u * c - v * d, y + u * d + v * c); g.closePath();
    if (pad) { g.lineJoin = 'round'; g.lineWidth = z * pad * 2; g.strokeStyle = rim; g.stroke(); } g.fillStyle = fill; g.fill();
  }
  /* half a year of it, all at once: one lump that comes apart and is gone. k 0..1, r how big, fall which way it drifts (+ is down) */
  function dust(g, x, y, r, k, sd, fall = 0) {
    if (k <= 0 || k >= 1) return; const q = [], e0 = outCubic(k);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + F.hash(sd + i) * 0.5, d = r * (0.18 + (0.62 + 0.24 * F.hash(sd + i * 3)) * e0), z = r * (0.44 + 0.13 * F.hash(sd + i * 7)) * Math.min(1, k * 9) * (1 - Math.pow(k, 2.2)); if (z > r * (0.05 + 0.2 * k)) q.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6 + fall * r * k * k, z]); }
    for (const [e, col] of [[4.4, C.ink], [0, C.pale]]) { g.fillStyle = col; g.beginPath(); for (const [a, b, z] of q) { g.moveTo(a + z + e, b); g.arc(a, b, z + e, 0, TAU); } g.fill(); }
    q.forEach(([a, b, z], i) => { if (z > 10 && i % 2) line(g, [[a + z * 0.55, b - z * 0.3, 0.6], [a + z * 0.62, b + z * 0.24, z * 0.12], [a + z * 0.1, b + z * 0.62, z * 0.1], [a - z * 0.3, b + z * 0.5, 0.6]], C.ink); });
  }
  /* a mouth in head space. w half width, l r heights of the corners (+ is down), open, sag: how far the lower lip has slid to one side, o 1: as round as the
     letter. teeth, tongue 0..1. */
  function gob(g, m) {
    const { w, l, r, open } = m, sag = m.sag || 0, o = clamp(m.o || 0), low = open * 1.3;
    const path = (e) => {
      g.beginPath(); if (o > 0.98) { g.ellipse(0, open * 0.5, w + e, open * 0.56 + e, 0, 0, TAU); return; }
      const up = lerp(8, open * 0.4, o); g.moveTo(-w - e, lerp(l, open * 0.4, o) - e * 0.5); g.bezierCurveTo(-w * lerp(0.5, 0.98, o) - e * o, (l + r) / 2 - up - e, w * lerp(0.4, 0.98, o) + e * o, (l + r) / 2 - up - e, w + e, lerp(r, open * 0.4, o) - e * 0.5); g.bezierCurveTo(w * 1.02 + e, r + low + e * 1.2, -w * lerp(0.9, 1.02, o) - sag - e, l + low + sag * 0.5 + e * 1.2, -w - e, lerp(l, open * 0.4, o) - e * 0.5); g.closePath();
    };
    path(4.6); g.fillStyle = C.ink; g.fill(); if (open < 3) return;
    g.save(); path(0); g.clip(); g.fillStyle = C.ink; g.fillRect(-w * 2, -80, w * 4, 320);
    if (m.tongue > 0.02) { const ty = Math.max(l, r) * (1 - o) + open * 0.98 + 4; dot(g, -sag * 0.5, ty, w * 0.74, open * 0.42 * m.tongue + 3, C.hot, 0.1); line(g, [[-sag * 0.5 - 2, ty - open * 0.3, 0.6], [-sag * 0.55, ty - open * 0.08, 3.4], [-sag * 0.6, ty + 8, 1]], C.ink); }
    if (open > 52) { const y = -2 + (l + r) / 2 * (1 - o), a = Math.sin(m.t * 27) * 5; line(g, [[1, y - 6, 5], [2 + a * 0.4, y + 12, 5], [3 + a, y + 22, 13]], C.hot); }       // that thing at the back
    const T = m.teeth === undefined ? 1 : m.teeth, tooth = (x0, x1, y0, y1) => { const q = Math.min(3, (x1 - x0) * 0.3) * (y1 > y0 ? 1 : -1); g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x1 - 0.6, y1 - q); g.quadraticCurveTo(x1 - 1, y1, x1 - 1 - Math.abs(q), y1); g.lineTo(x0 + 1 + Math.abs(q), y1); g.quadraticCurveTo(x0 + 1, y1, x0 + 0.6, y1 - q); g.closePath(); }; g.fillStyle = C.pale; g.beginPath();
    if (m.low > 0.5 && open < 26) {                                     // clenched: one row, and where it bites
      const n = 6, b = w * 1.86 / n; for (let i = 0; i < n; i++) { const x0 = -w * 0.93 + b * i, q = (x0 / w + 1) / 2, y0 = lerp(l, r, q) * (1 - o); g.rect(x0 - sag * 0.2, y0 - 14, b - 2.2, open + 34); } g.fill(); line(g, [[-w - 6, l * (1 - o) + open * 0.42, 2.6], [0, (l + r) / 2 * (1 - o) + open * 0.58 - 1, 3.2], [w + 6, r * (1 - o) + open * 0.42, 2.6]], C.ink); g.restore(); return;
    }
    if (T > 0.02) for (const [x, b, h] of [[-0.8, 0.36, 11], [-0.4, 0.42, 17], [0.06, 0.4, 18.5], [0.5, 0.32, 12]]) tooth(x * w, (x + b) * w - 1.2, lerp(l, r, (x + 1) / 2) * (1 - o) - 14 - o * open * 0.06, lerp(l, r, (x + 1) / 2) * (1 - o) - 5 - o * open * 0.06 + h * T);
    if (m.low) for (const [x, b, h] of [[-0.66, 0.31, 9], [-0.31, 0.3, 12], [0.03, 0.3, 11], [0.37, 0.27, 8]]) { const y = open * 1.0 + lerp(l, r, (x + 1) / 2) * 0.6 * (1 - o); tooth(x * w - sag * 0.4, (x + b) * w - 1.2 - sag * 0.4, y + 30, y - h * m.low); }
    g.fill();
    g.restore();
  }
  /* long, bent, and nobody's favorite color. x, y is the end of the finger, a the way it points */
  function nail(g, x, y, a, w, len = 1) {
    at(g, x + Math.cos(a) * w * 0.28, y + Math.sin(a) * w * 0.28, a - Math.PI / 2, 1, () => { g.beginPath(); g.moveTo(-w * 0.32, -4); g.quadraticCurveTo(-w * 0.42, 12, w * 0.12, 23); g.quadraticCurveTo(w * 0.42, 9, w * 0.32, -4); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.accent; g.fill(); line(g, [[-w * 0.14, 2, 0.5], [-w * 0.16, 9, 2.4], [0, 16, 0.5]], C.pale); }, len);
  }
  /* the hand that is not on the page. The same numbers as BT.Figure.hand (wrist at 0,0, fingers up, thumb left), but all bone
     o: back we see its back, shade false for a hand held upside down */
  const ROOT = [[-19, -58], [-6.5, -63], [7.5, -61], [20, -52]], ONE = [33, 37, 35, 27], TWO = [27, 30, 28, 22], FAT = [16, 16.5, 15.6, 13.4];
  const SHAKE = { curl: [0.1, 0.05, 0.12, 0.2], spread: 0.25, thumb: -0.5, tuck: 0.3, lean: 0 }, PRY = { curl: [0.16, 0.86, 0.95, 1], spread: 0.1, thumb: -0.72, tuck: 0.5, lean: 0.1 };
  function bones(g, p, o = {}) {
    const long = 1.12, l2w = { w: [1.6, 5], ink: C.ink }, bent = []; R.palm.draw(g, C.pale, C.ink);
    for (let i = 3; i >= 0; i--) {
      const u = clamp(p.curl[i], -0.1, 1.1), a = (p.lean || 0) + (p.spread || 0) * (i - 1.4) * 0.23, t1 = u * 1.38, t2 = t1 + u * 1.72, dx = Math.sin(a), dy = -Math.cos(a), l1 = ONE[i] * long * Math.cos(t1), l2 = TWO[i] * long * Math.cos(t2), w = FAT[i] * (1 + 0.14 * u), k = ROOT[i];
      const mx = k[0] + dx * l1, my = k[1] + dy * l1, x = mx + dx * l2, y = my + dy * l2, talon = () => nail(g, x, y, Math.atan2(dy, dx) + (Math.cos(t2) < 0 ? Math.PI : 0), w * 1.16, 0.42 + 0.6 * Math.abs(Math.cos(t2)));
      if (u < 0.5) { talon(); tube(g, [[k[0] - dx * 9, k[1] - dy * 9, w * 0.98], [mx, my, w * 1.04], [x, y, w * 0.8]], C.pale, { ...l2w, blunt: 1.1 }); line(g, [[mx - w * 0.34, my + 1, 0.4], [mx, my + 3, 2.2], [mx + w * 0.34, my + 1, 0.4]], C.ink); }
      else { tube(g, [[k[0] - dx * 9, k[1] - dy * 9, w], [mx, my, w * 1.04]], C.pale, l2w); bent.push(() => { tube(g, [[mx, my, w * 1.06], [x, y, w * 0.9]], C.pale, { ...l2w, round: 1 }); talon(); }); }
    }
    // the palm once more without its line: now the fingers grow out of it. Those that are bent lie on top
    R.palm.inn.fill(g, C.pale); if (o.shade !== false) R.palm.within(g, () => R.palmSh.fill(g, C.ink));
    if (o.back) for (const [x, y] of [[-17, -34], [-5, -38], [8, -37], [18, -30]]) line(g, [[x, y - 14, 0.6], [x * 0.8, y, 3.6], [x * 0.55, y + 16, 0.6]], C.ink); else line(g, [[-18, -48, 0.5], [2, -43, 2.4], [17, -46, 0.5]], C.ink);
    for (const f of bent) f();
    const a = p.thumb === undefined ? -0.9 : p.thumb, b = p.tuck || 0, jx = -18 + Math.sin(a) * 29, jy = -17 - Math.cos(a) * 29, tx = jx + Math.sin(a + b) * 25 * long, ty = jy - Math.cos(a + b) * 25 * long, q = Math.hypot(jx + 12, jy + 8), c = (jx + 12) / q, d = (jy + 8) / q, on = (u, v) => [-12 + c * u - d * v, -8 + d * u + c * v];      // on(): along the thumb, and towards the fingers
    nail(g, tx, ty, a + b - Math.PI / 2, 15, 1); tube(g, [[-12, -8, 20], [jx, jy, 17.5], [tx, ty, 12.5]], C.pale, { ...l2w, blunt: 1.2 }); R.palm.within(g, () => shapeOf(g, [on(60, 0), on(-3, 8), on(-14, 6), on(-14, -40), on(60, -40)], C.pale));
    if (o.back) line(g, [[...on(8, 12.4), 4.4], [...on(0, 12.2), 4], [...on(-13, 9), 0.6]], C.ink); else line(g, [[-20, -34, 0.6], [-8, -30, 3.4], [-1, -17, 4.6], [-4, 3, 0.6]], C.ink); line(g, [[jx - 5, jy + 1, 0.4], [jx, jy + 3, 2], [jx + 5, jy + 1.5, 0.4]], C.ink);
  }
  /* what anybody draws first on somebody who sleeps: open eyes. On his hair, where eyes would be; later on the lid that is still shut; an eye that is
     really open only gets a frame and lashes. [asleep, half awake, wide awake] for BT.Doodles */
  const PEN = (() => {
    const lash = (d) => [`${-0.5 * d},-1.1,.9 ${-0.8 * d},-1.75,.6`, `${0.1 * d},-1.24,.9 ${0.05 * d},-1.95,.6`, `${0.7 * d},-1.02,.9 ${1.02 * d},-1.6,.6`], round = (r, w, miss) => { const o = []; for (let i = 0; i <= 9; i++) { const a = -2.2 + i / 9 * (TAU + 0.4), q = r * (1 + miss * (i / 9 - 0.5)); o.push(`${(Math.cos(a) * q).toFixed(2)},${(Math.sin(a) * q * 0.94).toFixed(2)},${w}`); } return o.join(' '); }, dotAt = (x, y, r) => '#' + [0, 1, 2, 3, 4, 5, 6].map((i) => `${(x + Math.cos(i * 1.05) * r).toFixed(2)},${(y + Math.sin(i * 1.05) * r).toFixed(2)},.5`).join(' ');
    const awakeOne = (on, d, x, drip) => ({ on, s: ['=' + round(1.18, 1.1, 0.12), dotAt(x, 0.22, 0.36), ...lash(d)], drip: [[0, 0.42, drip]] }), frame = (on, d, drip) => ({ on, s: [round(1.5, 1.1, 0.1), ...lash(d).map((q) => q.replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, a, b) => `${a * 1.28},${b * 1.28}`))], drip: [[0, 0.42, drip]] });
    const L1 = awakeOne('l', 1, 0.3, 24), R1 = awakeOne('r', -1, -0.12, 15), L2 = frame('l', 1, 22), R2 = frame('r', -1, 15); return [[L1, R1], [L1, R2], [L2, R2]].map((g) => ({ glasses: g }));
  })();
  const wale = (g, x0, y0, x1, y1, w) => line(g, [[x0, y0, w * 0.6], [x1, y1, w]], C.ink);
  /* the arm that goes with it, from an elbow to a ribbed cuff. x, y wrist, a which way the hand points, side 1 the right of the picture, -1 the left */
  function sleeve(g, x, y, a, elbow, side = 1) {
    const c = Math.cos(a), d = Math.sin(a), wx = x - d * 16, wy = y + c * 16, [ex, ey] = elbow;
    tube(g, [[ex + 150 * side, ey + 160, 150], [ex + 34 * side, ey + 52, 140], [ex, ey, 124], [lerp(ex, wx, 0.55) + 8 * side, lerp(ey, wy, 0.55), 98], [lerp(ex, wx, 0.88), lerp(ey, wy, 0.88), 72]], C.deep, { w: [3, 9], shade: 0.75, round: 1, blunt: 0.3, ink: C.ink, inside: (q, S, N) => {
      F.combed(q, S, N, 0.1, C.ink, 5); const n = S.length; for (const [u, w] of [[0.5, 6], [0.62, 5], [0.76, 6]]) { const i = Math.floor(u * n), s = S[i], e = N[i], z = side > 0 ? 1 : -1; line(q, [[s[0] + e[0] * s[2] * 0.5 * z, s[1] + e[1] * s[2] * 0.5 * z, 1.4], [s[0] + e[0] * s[2] * 0.22 * z + 2, s[1] + e[1] * s[2] * 0.22 * z + 2, w], [s[0] - e[0] * s[2] * 0.06 * z + 5, s[1] - e[1] * s[2] * 0.06 * z + 7, 0.6]], C.ink); }
    } });
    at(g, wx, wy, a, 1, () => { for (const [e, col] of [[4.4, C.ink], [0, C.deep]]) { g.beginPath(); g.moveTo(-33 - e, 24 + e); g.quadraticCurveTo(-36 - e, 4, -29 - e, -8 - e); g.quadraticCurveTo(0, -15 - e, 29 + e, -8 - e); g.quadraticCurveTo(36 + e, 4, 33 + e, 24 + e); g.quadraticCurveTo(0, 16 + e, -33 - e, 24 + e); g.closePath(); g.fillStyle = col; g.fill(); } for (let i = -3; i < 4; i++) wale(g, i * 8.6, -10 + Math.abs(i) * 0.8, i * 9.6, 18 + Math.abs(i) * 0.8, 3.6); });
  }
  /* the hand on the page, and the one on the keys: seen from its back, hanging over an edge at y 0. Four fingers as [root, joint, tip, width], little finger first */
  const LIMP = [[[-76, -10], [-88, 10], [-86, 26], 24], [[-44, -8], [-51, 16], [-46, 33], 27], [[-9, -10], [-10, 16], [-2, 34], 28], [[24, -18], [36, 4], [47, 21], 26]], LIMP_T = [[18, -42], [58, -36], [90, -18]];
  const DIG = [[[-74, -30], [-104, -22], [-108, 14], 24], [[-44, -34], [-61, -14], [-60, 27], 27], [[-9, -34], [-12, -8], [-8, 32], 28], [[22, -36], [42, -14], [48, 23], 26]], DIG_T = [[18, -46], [66, -48], [92, -12]];
  /* grip 0 limp .. 1 it digs in, lift(i) raises finger i, twitch, sleeve as deep blue or none */
  function paw(g, t, o = {}) {
    const k = clamp(o.grip || 0), P = F.mix(LIMP, DIG, k), T = F.mix(LIMP_T, DIG_T, k), up = o.lift || (() => 0), sh = o.shadow === undefined ? 1 : o.shadow, back = k > 0.5 ? R.backHi : R.back;
    P.forEach((f, i) => { const u = up(i); f[1][1] -= u * 9; f[2][1] -= u * 19; f[2][0] += u * 3; });
    if (sh > 0.05) for (const [a, b, c, w] of P) line(g, [[a[0] + 9, a[1] + 6, w], [b[0] + 10, b[1] + 3, w], [c[0] + 9, c[1] + 6, w * 0.9], [c[0] + 12, c[1] + 16, 4]], C.ink);
    tube(g, [[-330, -22, 178], [-226, -40, 158], [-128, -50 - k * 6, 116]], C.deep, { w: [4, 11], shade: 1.3, ink: C.ink, blunt: 0.1, round: 1, inside: (c, S, N) => { F.combed(c, S, N, 0.14, C.ink, 5); line(c, [[-320, -76, 1], [-262, -94, 6], [-196, -88, 1]], C.accent); line(c, [[-216, -100, 1], [-196, -66, 6], [-204, -34, 1]], C.ink); line(c, [[-180, -96, 1], [-164, -70, 5], [-168, -44, 1]], C.ink); } });
    const cuff = [[-142, -49 - k * 6, 124], [-104, -50 - k * 6, 112]]; tube(g, cuff, C.deep, { w: [4, 9], ink: C.ink, blunt: 0.12, inside: (c) => { for (let i = -4; i < 5; i++) wale(c, -146, -49 - k * 6 + i * 14, -100, -50 - k * 6 + i * 12.6, 5); } });
    { const [a, b, c] = T; nail(g, c[0], c[1], Math.atan2(c[1] - b[1], c[0] - b[0]), 24); tube(g, [[a[0], a[1], 33], [b[0], b[1], 30], [c[0], c[1], 23]], C.pale, { w: [2.4, 7], ink: C.ink, blunt: 1.1 }); }
    P.forEach(([a, b, c, w]) => {
      nail(g, c[0], c[1], Math.atan2(c[1] - b[1], c[0] - b[0]), w);
      tube(g, [[a[0], a[1], w * 1.06], [b[0], b[1], w * 1.06], [c[0], c[1], w * 0.84]], C.pale, { w: [2.4, 7], shade: 0.9, ink: C.ink, blunt: 0.9 });
      const n = Math.atan2(c[1] - a[1], c[0] - a[0]), x = Math.cos(n), y = Math.sin(n); line(g, [[b[0] + y * w * 0.3, b[1] - x * w * 0.3 - 2, 0.6], [b[0] - x * 3, b[1] - y * 3 - 2, 3], [b[0] - y * w * 0.3, b[1] + x * w * 0.3 - 2, 0.6]], C.ink);
    });
    back.draw(g, C.pale, C.ink); const z = -k * 12; for (const [x0, y0, x1, y1] of [[-84, -70, -72, -26], [-52, -66, -42, -22], [-16, -54, -8, -20], [18, -40, 24, -20]]) line(g, [[x0, y0 + z, 0.6], [lerp(x0, x1, 0.6), lerp(y0, y1, 0.55) + z, 4 + k * 1.6], [x1, y1 + z, 0.8]], C.ink);
  }
  /* it was here before any of this. x, y, a the way it looks, buzz 1 in the air */
  function bug(g, t, x, y, a, buzz, k = 1) {
    at(g, x, y, a, k, () => { if (buzz > 0.4) { const f = Math.floor(t * 30) % 2 ? 1 : 0.4; for (const d of [-1, 1]) at(g, d * 4, 1, d * (0.9 + f * 0.5), 1, () => { dot(g, 0, 9, 4.6, 10, C.ink); dot(g, 0, 9, 2.4, 7.6, C.pale); }); } Z.fly.draw(g); });
  }
  /* where the fly is: it eases to wherever it wants to be, and goes round in circles when it is upset. scare 0..1 */
  function pilot() { let x = 0, y = 0, a = 0, last = -9; return (t, tx, ty, scare, r = 60) => { const dt = t - last; last = t; const gx = tx + scare * r * (Math.sin(t * 7.1) + 0.5 * Math.sin(t * 12.3)), gy = ty - scare * (r * 0.5 + r * 0.6 * Math.cos(t * 8.7)); if (dt <= 0 || dt > 0.3) { x = gx; y = gy; return { x, y, a: 0, buzz: scare > 0.3 ? 1 : 0 }; } const k = 1 - Math.exp(-dt * 11), px = x, py = y; x += (gx - x) * k; y += (gy - y) * k; const v = Math.hypot(x - px, y - py) / dt, on = v > 90 || scare > 0.3 ? 1 : 0, to = on ? clamp((x - px) / dt / 400, -1, 1) * 0.9 : 0; a += (to - a) * k; return { x, y, a, buzz: on }; }; }

  /* ================================================================ WAKING, the clock
     Seconds since he began to wake, or -1. The scene counts for itself: the light in the room, the figure and the hand on the page have to agree, and whoever only
     ever sees him awake (a saved fight, a photograph) must not get the whole performance. */
  const W = { lift: 0.36, snap: 0.62, peel: 0.66, gone: 0.88, back: 1.28, land: 1.5, yawn: 1.74, eye: 2.66, done: 2.95 }, FALL = 0.98;      // and how long it takes to knock him out for good
  let nap = { e: 0, t: -99, at: null, two: null, hp: 1 };
  function up(t, s) {
    if (t !== nap.t || s.enraged !== nap.e || s.hp !== nap.hp) {
      const dt = t - nap.t, live = dt > 0 && dt < 0.3; if (s.enraged < 0.02) nap.at = null; else if (nap.at === null) nap.at = live && nap.e < 0.02 ? t : t - 99; else if (t < nap.at) nap.at = t - 99;
      if (nap.at === null || s.hp >= 0.5) nap.two = null; else if (nap.two === null) { if (s.mood !== 'dying' || !live) nap.two = live && nap.hp >= 0.5 ? Math.max(t, nap.at + W.done) : t - 99; } else if (t < nap.two - 3) nap.two = t - 99;
      nap.t = t; nap.e = s.enraged; nap.hp = s.hp;
    }
    return nap.at === null ? -1 : t - nap.at;
  }
  /* below half his health the other eye opens as well. Seconds since it began to, or -1. How far it is: it sticks, it stretches, it is open */
  const both = (t) => (nap.two === null || t < nap.two ? -1 : t - nap.two), peel = (u) => (u < 0 ? 0 : track(u, [[0, 0], [0.12, 0.26, 1], [0.5, 0.34], [0.6, 1.16, 1], [0.78, 1]]));
  /* seconds since his forehead met the desk, or -1. From then on he is asleep again, and happy */
  const fell = (w, s) => (w >= 0 && s.mood === 'dying' && s.moodT >= FALL ? s.moodT - FALL : -1);
  /* what he is really doing: on the way up he only stares, whatever mood he is told to be in, and once he is down again he yawns first. A blow is a blow */
  const STAGED = { idle: 1, smug: 1, think: 1, roar: 1, windup: 1 };
  const acting = (w, s) => (s.calm || w < 0 || w >= W.eye + 0.1 || (w >= W.yawn && !STAGED[s.mood]) || s.mood === 'dying' ? s : w < W.yawn ? { ...s, mood: 'idle', moodT: w, load: 0 } : { ...s, mood: 'yawn', moodT: w - W.yawn, load: 0 });
  const lying = (w, s) => w < (s.calm ? 0.3 : W.lift) || fell(w, s) >= 0;

  /* ================================================================ ROOM
     Lights off, a projector on. The keyboard under his cheek is still plugged in. */
  const ROWS = ['I will not sleep in class.', 'I will not sleep in class.', 'I will not slzzzzzzzzzzzzzzzzzzz', 'zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz'];
  function desk(g, v, line3) {
    g.fillStyle = C.ink; g.fillRect(-520, 0, 1040, v.b + 20);
    brush('-480,3,3 -260,1.5,4.5 -60,3,3', { rough: 1 }).fill(g, line3); brush('180,2,3 330,1.4,4.4 480,3,3', { rough: 1 }).fill(g, line3);
    for (const [q, y, z] of [['MOE', 72, 23], ['WAS', 102, 21], ['HERE', 131, 19]]) say(g, q, -321, y, z, -0.06, line3, 'Display'); brush('-345,105,2 -321,99,5 -297,102,2', { rough: 0.6 }).fill(g, C.pale); say(g, 'is', -302, 87, 25, -0.14, C.pale);      // somebody has kept it up to date
    const Q = rnd(27); for (let i = 0; i < 16; i++) { const side = i % 2 ? 1 : -1, y = 180 + Q() * Math.max(60, v.b - 170), x = side * Q.range(300, 400), l = Q.range(40, 90); brush(`${x - l},${y},.2 ${x},${y + 2},${Q.range(1.4, 3)} ${x + l},${y - 1},.2`, { rough: 0.6, step: 9 }).fill(g, line3); }
  }
  function paintNight(g, v) {
    seed(270000); g.fillStyle = C.ink; g.fillRect(-520, -560, 1040, 1700); R.screen.fill(g, C.accent);
    ROWS.forEach((q, i) => say(g, q, -196, -323 + i * 31, 28, 0, C.ink, 'Hand', 'left'));
    // the last page anybody turned
    at(g, -296, -254, -0.05, 1, () => {
      brush('-6,-86,3 0,-74,4', {}).fill(g, C.pale); form('-56,-72! 54,-74! 57,66! -54,70!', { w: [2, 5], rough: 0.7 }).draw(g, C.pale, C.deep); blot('-36,-10 -44,-34 -30,-54 -6,-58 18,-56 38,-40 38,-14 22,2 0,4 -20,2', { rough: 0.8 }).fill(g, C.ink); brush('0,-56,7 4,-68,4', {}).fill(g, C.ink);
      for (const q of ['-26,-36! -10,-36! -18,-22!', '8,-36! 24,-38! 17,-23!', '-28,-16! -16,-10! -12,-15! 2,-9! 8,-15! 26,-18! 14,-4! -14,-3!']) blot(q, { rough: 0.3 }).fill(g, C.hot); say(g, 'OCT', 0, 38, 46, 0, C.ink, 'Display');
    });
    brush('236,-330,1.4 239,-250,2.4 235,-196,1.6', { rough: 0.8 }).fill(g, C.deep); dot(g, 235, -190, 5, 8, C.deep);      // the cord of the screen. Nobody has dared to pull it
    desk(g, v, C.deep);
  }
  /* what was behind the screen the whole time */
  function paintDay(g, v) {
    seed(270500); g.fillStyle = C.hot; g.fillRect(-520, -560, 1040, 1700); const Q = rnd(275), l = Math.max(-420, v.l - 4), Z0 = [40, 27, 34, 46, 24, 38, 30, 52, 28, 36, 44, 30, 40];
    let y = -352; for (let i = 0; y < 30; i++) { const z = Z0[i % 13]; y += z * 0.46; let str = ''; while (str.length < 110) str += 'I will not sleep  '; at(g, l + Q.range(-8, 24), y, Q.range(-0.03, 0.022), 1, () => say(g, str, 0, 0, z, 0, C.ink, 'Hand', 'left')); y += z * 0.52; }
    desk(g, v, C.hot);
  }
  function buildRoom() {
    seed(270100); R = { screen: blot('-214,-520! 214,-520! 208,-24! -209,-20!', { rough: 1.6, step: 8 }) };
    R.palm = form('-24,6 -30,-24 -26,-54! -10,-65 10,-64 27,-52! 30,-26 22,6 10,13 -10,13', { w: [1.6, 5], shade: 0.9, rough: 0.5 }); R.palmSh = blot('34,-62! 16,-46 19,-28 8,-12 12,16! 46,20! 46,-62!', { rough: 0.7 });
    R.back = form('-112,-100 -76,-98 -36,-86 8,-66 42,-42 48,-22 36,-8 18,-12! 10,-2 -8,2 -22,-9! -32,3 -50,4 -60,-7! -72,3 -92,0 -112,-12', { w: [2.6, 7.5], shade: 1, rough: 0.6 });
    R.backHi = form('-112,-106 -76,-112 -36,-104 8,-84 42,-58 46,-34 36,-22 16,-28! 6,-18 -8,-16 -24,-28! -34,-16 -48,-15 -60,-26! -72,-12 -92,-14 -112,-18', { w: [2.6, 7.5], shade: 1, rough: 0.6 });
    // a cloud for whatever is going on in there
    R.cloud = form('-104,32! -124,6 -108,-22 -80,-30! -74,-56 -38,-66 -8,-52! 10,-72 52,-72 70,-48! 98,-50 118,-24 108,2! 122,22 104,48 74,44! 50,64 10,64 -8,48! -34,64 -76,58 -82,38!', { w: [2.6, 7], shade: 1.2, rough: 0.8, step: 5 });
    // the sea, for when the other eye opens. It comes up behind him
    const surf = '-440,90! -440,-120 -424,-196 -384,-244 -326,-268 -264,-262 -214,-234 -186,-194! -210,-206 -226,-200 -222,-172! -246,-186 -260,-176 -250,-146! -272,-154 -282,-140 -268,-108! -236,-40 -200,90!';
    R.sea = { body: blot(surf, { rough: 1.4, step: 7 }), lines: all(['-430,-60,1 -420,-160,9 -380,-218,11 -318,-240,9 -258,-230,6 -214,-204,1', '-420,20,1 -404,-110,9 -364,-184,11 -314,-206,9 -270,-196,5 -240,-176,1', '-400,60,1 -372,-70,8 -340,-146,10 -304,-168,7 -272,-158,1'], brush, { rough: 1 }), foam: all(['-186,-194! -206,-212 -232,-222 -250,-224! -232,-212 -222,-202 -222,-186 -212,-198 -200,-202!', '-222,-172! -240,-190 -262,-196! -254,-184 -252,-170 -240,-180!', '-250,-146! -266,-160 -286,-162! -278,-152 -274,-138 -264,-148!'], blot, { rough: 0.6 }) };
    L.night = Stage.layer(paintNight); L.day = Stage.layer(paintDay);
  }
  /* what he needs when he wakes up is made in a quiet moment while he still sleeps: the wall, the print on his chest, and the sea for later. Pictures may have been
     let go in between, so they are asked every time; they know whether they are there */
  function ahead() {
    if (L.day.dirty) L.day.paint(); if (!M.print.painted) M.print.bake(); if (R.ready) return; R.ready = true;
    const list = [R.sea.body, R.sea.lines, R.sea.foam, M.wave.inn, M.wave.out, M.flow, M.flow2, M.scalp, M.foam.inn, M.foam.out, M.half, M.halfFe, M.body.inn, M.body.out, M.bodySh, M.cast, M.cowlSh].map((q) => () => { void q.v; }), q = BT.Ink.queue; if (q) q.push(...list); else list.forEach((f) => f());
  }
  /* every blow puts his face back on the keys, and one of them is Caps Lock */
  let caps = { on: 0, done: 0 };
  function classroom(g, t, s) {
    if (s.mood !== 'hurt' || s.moodT < 0.28) caps.done = 0; else if (!caps.done) caps = { on: 1 - caps.on, done: 1 };
    const w = up(t, s), f = fell(w, s), k = f >= 0 ? 1 - outCubic(clamp(f / 0.16)) : w < 0 ? 0 : s.calm ? (w > 0.3 ? 1 : 0) : inCubic(clamp((w - W.snap) / 0.16));      // how far the screen is up
    if (k > 0 || s.hp < 0.96) ahead();
    if (k > 0) {
      { const q = w - W.land, jump = q > 0 && q < 0.5 && !s.calm ? 9 * Math.exp(-q * 8) * Math.sin(q * 46) : 0; g.save(); L.day.draw(g, 0, jump); g.restore(); } const l = Stage.view.l + 6, loud = both(t) > 0.6, type = loud ? 'I WILL NOT SLEEP' : 'I will not sleep', n = Math.floor(t * (loud ? 14 : 7)) % 26; say(g, (s.calm ? type : type.slice(0, n)) + (Math.floor(t * 3.4) % 2 ? '|' : ''), l, -212, loud ? 40 : 33, -0.02, C.pale, 'Hand', 'left');        // he does not look at his hand while he does this
      const u = both(t); if (u > 0.45 && k >= 1) { const h = outBack(clamp((u - 0.45) / 0.6)), q = s.calm ? 0 : 1; for (const [d, x0, y0, z, sp] of [[1, 0, 0, 1, 0.8], [-1, 26, 46, 1.02, 0.62]]) { const nod = Math.sin(t * sp + d) * q, roll = (x, y, o) => { const r = clamp((60 - y) / 330); o[0] = x + nod * 13 * r * r; o[1] = y + Math.cos(t * sp + d) * 6 * r * q; }; at(g, x0, y0 + (1 - h) * 300, 0, z * d, () => { R.sea.body.fill(g, C.ink, roll); R.sea.lines.fill(g, C.deep, roll); R.sea.foam.fill(g, C.pale, roll); }, z); } }
      if (k >= 1) for (let i = 0; i < 16; i++) { const u = (t * (0.05 + 0.03 * Math.abs(F.hash(i))) + i * 0.37) % 1, x = F.hash(i * 7 + 2) * 380 + Math.sin(t * 0.8 + i) * 14, y = -380 + u * 390; dot(g, x, y, 3.6, 3, C.ink); dot(g, x, y, 2, 1.6, C.pale); }       // his snow, still coming down
    }
    if (k >= 1) return;
    g.save(); const y = lerp(40, -500, k); if (k > 0) { g.beginPath(); g.rect(-540, -620, 1080, 620 + y); g.clip(); } lay(g, L.night);
    const b = breathe(t, s), n = Math.floor(clamp(b.typed) * 12); say(g, (caps.on ? 'Z' : 'z').repeat(n) + (Math.floor(t * 2.2) % 2 ? '|' : ''), -196, -199, 28, 0, C.ink, 'Hand', 'left');
    // the others in here. They have not moved since October either
    const fear = Math.max(s.hurt, w >= 0 || s.mood === 'rattled' || s.mood === 'hurt' || s.mood === 'windup' || s.mood === 'dread' ? 1 : 0);
    for (const [x, y0, z, d] of [[290, -272, 1, 0], [342, -216, 1.2, 1.7], [258, -168, 0.8, 3.1], [-340, -150, 1, 2.2], [-282, -146, 0.8, 0.9]]) { const shut = fear < 0.3 && (t + d) % 3.9 < 0.14 ? 0.1 : 1, r = (8.4 + 2.8 * fear) * z, lx = (x > 0 ? -1 : 1) * 3 * z * (1 - fear), ly = 2.4 * z * (1 - fear), j = fear * noise1(t * 22, x) * 1.6; for (const q of [-1, 1]) { dot(g, x + q * 11 * z + j, y0, r, r * shut, C.pale); if (shut > 0.5) dot(g, x + q * 11 * z + lx + j, y0 + ly, (3.8 - 1.7 * fear) * z, (3.8 - 1.7 * fear) * z, C.ink); } }
    g.restore();
    if (k > 0) { g.fillStyle = C.ink; g.fillRect(-540, y - 9, 1080, 20); g.fillStyle = C.pale; g.fillRect(-540, y - 4, 1080, 6); line(g, [[0, y + 8, 3], [6, y + 34, 3]], C.ink); dot(g, 7, y + 42, 9, 9, C.ink); dot(g, 7, y + 42, 4.6, 4.6, C.hot); }
  }

  /* ================================================================ ASLEEP
     Everything in scene space; the head turns round NECK. HEAD space (0,0 between his eyes, which nobody has seen since October) lies on its side in it.
       x y turn     the head: + turn lifts it off the keys        squash       hill air in him, on top of the breath      shake, lean of the whole mountain
       hair         0 flat .. 1 on end, - pulled towards the mouth       mouth see gob, puff what the breath adds to it, snore how much breath there is
       bubble 0..1  hood 0..1 pulled down over his eyes, tug 0..1 the hand is what pulls it       dream 0..1 the cloud. What is in it depends on the mood
       hand wrist fingers elbow    the other hand. y 60 is out of sight       over it lands on the page
       dig the hand on the page wakes up a little       twitch its fingers run       drag it is pulled off       sweat stars sink flag scare (of the fly) blast */
  const NECK = [96, -60], EYES = [-38, -98], LIE = -0.96;
  const head = (g, fn) => at(g, EYES[0], EYES[1], LIE, 1, fn);
  const HANG = { curl: [0.3, 0.36, 0.42, 0.5], spread: 0.3, thumb: -0.4, tuck: 0.3, lean: 0 };
  const GAPE = { w: 27, l: 8, r: 0, open: 17, sag: 12, tongue: 1, teeth: 1, low: 0, o: 0 };
  const SNORE = {
    idle: { x: 0, y: 0, turn: 0, squash: 0, hill: 0, shake: 0, lean: 0, hair: 0, mouth: GAPE, puff: 20, snore: 1, nose: 0, bubble: 1, hood: 0, dream: 0, hand: [286, 60], wrist: 0, fingers: HANG, elbow: [356, 70], tug: 0, over: 0, dig: 0, twitch: 0, drag: 0, sweat: 0, stars: 0, sink: 0, flag: 0, scare: 0, blast: 0 },
    /* he is winning in there */
    smug: (mt, t) => ({ turn: 0.012 + Math.sin(t * 11) * 0.012 - 0.04 * ant(mt, 0.2), hill: 0.12 * Math.sin(t * 11), mouth: { ...GAPE, w: 37, l: -7, r: -15, open: 12, sag: 5, tongue: 0, low: 1 }, puff: 0, snore: 0.4, bubble: 0, dream: 1, twitch: 0.5, flag: 0.12 * Math.sin(t * 11) }),
    think: (mt, t) => ({ turn: 0.02, mouth: { ...GAPE, w: 17, l: 5, r: 1, open: 5 + 5 * Math.max(0, Math.sin(t * 7.3)), sag: 5, tongue: 0, teeth: 0 }, puff: 0, snore: 0.5, bubble: 0, dream: 1, twitch: 1 }),
    /* somebody has said something in his sleep. Him */
    rattled: (mt, t) => ({ y: -4 + 6 * ant(mt), turn: 0.05 - 0.05 * ant(mt), hill: 0.5 - 1.1 * ant(mt), shake: 0.7, hair: 0.75, mouth: { ...GAPE, w: 25, l: 1, r: 1, open: 15 + Math.sin(t * 31) * 2, sag: 0, tongue: 0, low: 1 }, puff: 0, snore: 0, nose: 1, bubble: 0, dream: 1, dig: 1, scare: 1, sweat: 1, flag: 0.2 * Math.sin(t * 26) }),
    /* off the keys and back on to them. He does not wake up. That is the frightening part */
    hurt: (mt, t, s) => { const b = force(s), k = Math.exp(-mt * 2.2), u = clamp((mt - 0.26) / 0.1) * Math.exp(-Math.max(0, mt - 0.36) * 7); return {
      x: -10 * b * k, turn: track(mt, [[0, 0.36], [0.07, 0.46, 1], [0.24, 0], [0.34, 0.1], [0.44, 0]]) * (0.5 + 0.6 * b), squash: u * b, hill: 0.8 * b * k, shake: 1.2 * b * k, hair: 1.15 * b * k + 0.12, mouth: { ...GAPE, w: 30, l: 10, r: -6, open: 26 + 26 * b * k, sag: 18, tongue: 1.15 }, puff: 6 * (1 - k), snore: 1 - k, nose: 0.6, bubble: 0, dig: k, scare: k > 0.3 ? 1 : 0, stars: smooth(0.24, 0.4, mt), sweat: 0.4 * b, flag: 0.7 * k * Math.sin(mt * 24) };
    },
    /* if he can not see it, it is not there. He can not see anything anyway */
    dread: (mt, t) => { const j = Math.sin(t * 37), k = track(mt, [[0.1, 0], [0.32, 1.06, 1], [0.42, 1]]), q = outCubic(mt / 0.1); return { x: 5 + j * 1.3, y: -7 * ant(mt, 0.2), turn: 0.02 + 0.07 * ant(mt, 0.2), hill: -0.2 + 0.7 * ant(mt, 0.2), shake: 0.5, hair: 0.12 + 0.5 * ant(mt, 0.24), mouth: { ...GAPE, w: 30, l: 2, r: 2, open: 20 + Math.sin(t * 41) * 3, sag: 0, tongue: 0, low: 1 }, puff: 0, snore: 0, nose: 1, bubble: 0, hood: k, dream: 1, hand: [lerp(250, 150, q), lerp(60, -120, q)], wrist: -1.42, fingers: { curl: [0.74, 0.7, 0.72, 0.78], spread: 0.1, thumb: -0.1, tuck: 0.42, lean: 0 }, elbow: [lerp(340, 262, q), lerp(60, -158, q)], tug: smooth(0.06, 0.12, mt), dig: 1, scare: 0.8, flag: 0.14 * Math.sin(t * 31) }; },
    /* in, and in, and in */
    windup: (mt, t) => { const k = smooth(0, 0.9, mt), j = Stage.calm ? 0 : k; return { x: 8 * k, y: -3 * k, turn: 0.035 * k, hill: 2.7 * k, shake: 0.5 * j, hair: -0.8 * k, mouth: { ...GAPE, w: 25 + 6 * k, l: 0, r: 0, open: 34 + 12 * k, sag: 2, tongue: 0.7, o: 0.6 * k }, puff: 0, snore: 0, nose: k, bubble: 0, hand: [174 + Math.sin(t * 41) * 2 * j, -168 + Math.sin(t * 37) * 2 * j], wrist: 0.12, fingers: { curl: [0.1, 0.04, 0.08, 0.16], spread: 1.1, thumb: -1, tuck: 0.3, lean: 0 }, elbow: [268, -40], dig: k, scare: 0, flag: -0.3 * k }; },
    /* five more minutes. He hits what he thinks is the alarm */
    attack: (mt) => ({ y: track(mt, [[0, -3], [0.2, -8], [0.3, 5, 1], [1, 0]]), turn: track(mt, [[0, 0.035], [0.2, 0.09], [0.3, -0.02, 1], [1, 0]]), squash: track(mt, [[0.28, 0], [0.32, 0.7, 1], [0.6, 0]]), hill: track(mt, [[0, 2.7], [0.2, 3.1], [0.32, -0.9, 1], [1, 0]]), shake: track(mt, [[0.28, 0.4], [0.32, 1.4, 1], [0.7, 0]]), hair: track(mt, [[0, -0.8], [0.3, 0.9, 1], [1, 0]]), mouth: { ...GAPE, w: 27, l: track(mt, [[0.25, 0], [0.32, -4, 1]]), r: 2, open: track(mt, [[0, 40], [0.22, 46], [0.32, 8, 1], [1, 14]]), low: mt > 0.3 && mt < 0.85 ? 1 : 0 }, puff: 0, snore: 0, bubble: 0, dig: 1, scare: mt > 0.3 ? 1 : 0, flag: track(mt, [[0.3, -0.3], [0.36, 0.9, 1], [1, 0]]),
      hand: track(mt, [[0, [174, -168]], [0.2, [204, -200]], [0.3, [150, -44], 1], [0.82, [152, -40]], [1.15, [300, 60]]]), wrist: track(mt, [[0, 0.12], [0.2, 0.42], [0.3, -2.02, 1], [0.82, -1.98], [1.15, -0.4]]), fingers: { curl: [0.04, 0, 0.03, 0.1], spread: 0.9, thumb: -1, tuck: 0.2, lean: 0 }, elbow: track(mt, [[0.2, [276, -70]], [0.3, [292, -122], 1], [0.82, [294, -116]], [1.15, [380, 70]]]), over: mt > 0.25 ? track(mt, [[0.82, 1], [1.15, 0]]) : 0 }),
    /* the windows know this one */
    roar: (mt, t) => ({ x: Math.sin(t * 45) * 1.6, y: -10, turn: 0.1 + Math.sin(t * 5) * 0.02, hill: 1 + 0.5 * Math.sin(t * 5), shake: 1.3, hair: 1.1 + 0.2 * Math.sin(t * 29), mouth: { ...GAPE, w: 38, l: 4, r: -6, open: 56 + Math.sin(t * 27) * 5, sag: 10, tongue: 1.1, low: 1 }, puff: 0, snore: 0, nose: 1, bubble: 0, dig: 1, scare: 1, blast: 1, flag: 0.5 * Math.sin(t * 23) }),
    /* a ship that goes down with everybody asleep on board */
    dying: (mt, t) => { const k = smooth(0.9, 3.4, mt), j = Math.exp(-mt * 3); return { turn: 0.2 * j - 0.05 * k, lean: 0.12 * k, hill: 0.6 * j - 0.4 * k, shake: j, hair: 0.8 * j, mouth: { ...GAPE, w: 32, l: -4, r: -12, open: 8 + 22 * j, sag: 6, tongue: 0.4 }, puff: 4, bubble: mt > 0.7 ? 1 : 0, drag: k, sink: 330 * k * k, scare: mt < 0.8 ? 1 : 0, stars: 0, flag: 0.5 * j * Math.sin(mt * 22) + 0.3 * k }; },
    /* after FALL: a tree that has been cut down, and is glad of it */
    slump: (mt, t) => { const j = Math.exp(-mt * 5), k = smooth(1.5, 3.9, mt); return { turn: track(mt, [[0, 0], [0.1, 0.17, 1], [0.25, 0], [0.33, 0.05], [0.42, 0]]), squash: Math.exp(-mt * 9), hill: 0.9 * j - 0.4 * k, lean: 0.1 * k, shake: 1.4 * j, hair: j, mouth: { ...GAPE, w: 33, l: -5, r: -13, open: 10 + 20 * j, sag: 6, tongue: 0.5 }, puff: 8, bubble: smooth(0.5, 0.8, mt), scare: mt < 0.9 ? 1 : 0, drag: k, sink: 330 * k * k, stars: smooth(0.3, 0.5, mt) * (1 - smooth(1.6, 2, mt)), flag: 0.8 * j * Math.sin(mt * 24) }; },
    /* excuse me */
    crossed: (mt, t) => { const j = Math.exp(-mt * 9), k = smooth(0.3, 0.55, mt); return { x: 14 * j, y: 6 * j, turn: -0.03 - 0.1 * j, hill: 0.5 * j, shake: 1.2 * j, hair: 0.7 * j + 0.1, mouth: { ...GAPE, w: 27, l: 8, r: 8, open: 0, sag: 0, tongue: 0, teeth: 0 }, puff: 0, snore: 0, nose: 1, bubble: 0, dig: 0.6, scare: j > 0.1 ? 1 : 0, hand: [mix2(286, 180, k), mix2(60, -86, k)], wrist: 0.06, fingers: F.hand.point, elbow: [mix2(356, 262, k), mix2(70, 0, k)], flag: 0.4 * j * Math.sin(mt * 30) }; },
  };
  function mix2(a, b, k) { return a + (b - a) * k; }
  const SNORE_SPEED = { hurt: 0.04, dread: 0.12, attack: 0.07, rattled: 0.12, windup: 0.5, roar: 0.2, smug: 0.34, think: 0.34, dying: 0.08, crossed: 0.05 };

  /* fourteen seconds of him: two good breaths, then one that goes out and does not come back. Everybody in the room stops too. Then it does
     v 0 empty .. 1 full, air + in - out, held: nobody is breathing, typed: how much of a line of z's this breath has written, snort 1 .. 0 */
  const TIDE = 14.2, LUNGS = [[0, 0], [1.7, 1], [2.05, 1], [3.95, 0], [4.3, 0], [6, 1], [6.35, 1], [8.2, 0], [8.6, 0], [9.9, 1], [10.2, 1], [11.6, -0.12], [13, -0.12], [13.16, 1.2, 1], [13.5, 0.9], [14.2, 0]], OUTS = [[2.05, 3.95], [6.35, 8.2], [10.2, 11.6]];
  function breathe(t, s) {
    const k = ((t % TIDE) + TIDE) % TIDE, v = track(k, LUNGS), air = (track(Math.min(k + 0.05, TIDE), LUNGS) - v) / 0.05; let typed = 1; for (const [a, b] of OUTS) if (k >= a - 0.35 && k < a + 3.4) typed = clamp((k - a) / (b - a));
    const held = smooth(11.5, 11.7, k) * (k < 13 ? 1 : 0), snort = k > 13 ? Math.exp(-(k - 13) * 4.5) : 0; return s && s.calm ? { v, air: clamp(air, -1, 1), held, typed, snort: 0 } : { v, air: clamp(air, -1.4, 1.4), held, typed, snort };
  }

  function buildSleeper() {
    seed(271000); Z = { sprites: [], pose: steady(SNORE, SNORE_SPEED), lag: follow(5), rest: follow(9), fly: null, pilot: pilot(), about: 'think', since: 0, last: 0 }; const E = { rough: 0.8, step: 6 }, bake = (draw, box, o) => { const s = F.sprite(draw, box, o); Z.sprites.push(s); return s; };
    // a mountain. It used to be a hoodie
    Z.hill = form('-520,90! -480,6 -400,-20 -320,-42 -240,-72 -168,-116 -104,-164 -44,-206 16,-240 70,-261 116,-268 160,-262 198,-242 234,-206 272,-160 318,-114 372,-74 432,-42 500,-14 540,90!', { w: [4, 10], rough: 1.2, step: 7 });
    Z.gully = all(['560,90! 214,90! 224,40 200,-22! 240,2 236,-78! 268,-34 262,-124! 298,-78 292,-138! 330,-92 336,-106! 372,-62 384,-68! 430,-24 560,10!', '118,90! 128,30 122,-50 140,-140! 150,-56 164,10 160,90!', '176,90! 186,10 172,-70 190,-126! 200,-60 204,20 200,90!', '62,-70! 74,-120 92,-190! 98,-130 104,-76 96,-20!', '-24,-128! 4,-166 34,-212! 32,-166 14,-126!', '-104,-104! -66,-144 -30,-182! -40,-144 -68,-104!', '-500,90! -420,20 -330,10 -250,-20! -300,20 -330,90!'], blot, { rough: 1.2, step: 7 });
    Z.ridge = all(['50,-206,.6 38,-172,4 14,-140,.6', '196,-168,.6 212,-120,4 216,-84,.6', '246,-164,.6 262,-138,3.4 276,-120,.6', '-60,-160,.6 -92,-132,3.6 -130,-112,.6', '160,-190,.6 166,-150,3.4 162,-116,.6'], brush, { rough: 0.6 });
    Z.lit = all(['-84,-172,.6 -44,-201,4 -6,-222,.8', '256,-172,.6 296,-128,4 340,-92,.8', '-150,-122,.6 -124,-141,3.4 -104,-155,.6'], brush, { rough: 0.7 });
    Z.snow = form('12,-247! 66,-268 116,-275 163,-268 206,-243 247,-199! 238,-206 230,-180! 222,-212 208,-217 199,-196 190,-154! 181,-198 170,-223 156,-223 149,-210 142,-190! 136,-214 126,-229 113,-223 107,-198 99,-142! 91,-196 82,-227 68,-231 60,-218 54,-198! 47,-222 38,-238 25,-212!', { w: [2.2, 4.8], rough: 0.6, step: 5 });
    Z.snowLn = all(['84,-256,.6 98,-236,3.4 101,-196,.6', '172,-256,.6 186,-234,3.4 191,-200,.6', '216,-232,.6 226,-216,2.8 229,-200,.6'], brush, { rough: 0.4 });
    // the hood, for a scarf
    Z.collar = form('38,-150! 84,-152 126,-130 152,-92 166,-44 170,8 168,60! 128,60! 130,6 122,-36 106,-72 80,-100 44,-116!', { w: [3, 8], rough: 0.8, step: 6 });
    Z.collarSh = all(['70,-108! 104,-80 124,-38 134,10 128,60! 146,60! 150,0 140,-50 116,-94 84,-120!', '96,-142! 128,-112 146,-70 154,-20 156,-64 138,-110!'], blot, { rough: 0.7 });
    Z.nape = blot('20,-150! 70,-130 112,-84 130,-30 134,40! 40,40! 60,-60!', E);
    Z.cord = brush('120,-118,3 136,-86,4 140,-50,4 132,-20,4 144,-6,4', { rough: 0.4, k: 2.1 }); Z.cordIn = brush('120,-118,1.4 136,-86,2.6 140,-50,2.6 132,-20,2.6 144,-6,2.4', { rough: 0.3, k: 1.7 });
    // black water at its foot
    Z.hair = blot('-22,-146! -42,-170 -92,-192! -84,-176 -90,-164! -114,-184 -160,-196! -148,-178 -152,-162! -182,-172 -228,-170! -210,-154 -210,-138! -244,-138 -288,-120! -266,-108 -262,-88! -298,-76 -334,-44! -308,-40 -302,-22! -326,10 -330,70! -60,70! -84,0 -110,-40 -104,-100 -60,-134!', { rough: 0.9, step: 6 });
    Z.fringe = blot('-130,-140! -70,-156 -30,-152 -2,-132! 8,-110 4,-84! -8,-98 -18,-116! -10,-86 -14,-58! -32,-76 -42,-96! -36,-68 -48,-44! -62,-58 -68,-76! -70,-56 -88,-36! -98,-44 -108,-56! -112,-40 -132,-24! -150,-20 -170,-90!', { rough: 0.8, step: 5 });
    Z.flow = all(['-40,-148,.6 -62,-168,5 -88,-186,.6', '-56,-140,.6 -104,-162,8 -152,-190,.6', '-70,-128,.6 -140,-146,9 -218,-166,.6', '-84,-112,.6 -170,-122,10 -278,-118,.6', '-96,-92,.6 -190,-92,9 -322,-46,.6', '-104,-70,.6 -190,-60,8 -300,-10,.6', '-110,-46,.6 -180,-28,7 -270,20,.6'], brush, { rough: 0.7 });
    Z.flow2 = all(['-64,-134,.4 -122,-156,2.6 -182,-176,.4', '-78,-120,.4 -154,-134,3 -246,-142,.4', '-90,-102,.4 -180,-106,3 -300,-82,.4', '-100,-82,.4 -186,-76,2.6 -304,-26,.4'], brush, { rough: 0.6 });
    Z.locks = all(['-20,-140,.4 -4,-124,3 0,-98,.4', '-36,-140,.4 -22,-122,4 -20,-92,.4', '-52,-132,.4 -40,-108,4 -44,-70,.4', '-72,-122,.4 -66,-100,4 -70,-80,.4'], brush, { rough: 0.6 });
    Z.rim = all(['-46,-166,.4 -66,-178,3 -84,-186,.4', '-106,-176,.4 -128,-187,3.4 -150,-191,.4', '-170,-167,.4 -194,-170,3.4 -216,-168,.4', '-232,-135,.4 -254,-131,3.4 -276,-120,.4'], brush, { rough: 0.4 });
    // a face that has been put down
    Z.face = form('-140,-30! -152,-74 -126,-126 -72,-154 -10,-160 46,-143 86,-108 112,-70 124,-42 114,-22 92,-16! 40,-17 -40,-16 -112,-15', { w: [1.6, 5.5], shade: 1.5, rough: 0.6 });
    Z.faceSh = blot('-160,-34! -112,-24 -50,-27 0,-24 60,-28 100,-34 128,-58! 140,10! -160,10!', { rough: 0.7 });
    Z.nose = form('-32,-104 -10,-100 14,-90 26,-74 22,-58 4,-52 -14,-58 -28,-72', { w: [1.4, 4.8], shade: 1.4, rough: 0.5 }); Z.noseSh = blot('30,-80! 20,-66 0,-62 -20,-70! -20,-40! 40,-40!', { rough: 0.5 });
    Z.ear = form('80,-16! 92,-33 110,-30 117,-10 112,12 101,30 86,28!', { w: [1.8, 5], shade: 2.6, rough: 0.5 }); Z.earLn = merge(brush('92,-16,.8 101,-22,3.4 107,-8,3 102,10,2.6 94,18,.8', { rough: 0.3 }), brush('91,-4,.6 97,-6,2.4 96,6,.6', { rough: 0.2 }));
    Z.crease = all(['-34,-50,.6 -26,-41,3.4 -12,-38,.6', '-46,-40,.6 -34,-33,3 -18,-31,.6', '84,-70,.5 94,-56,3.2 94,-42,.6', '66,-94,.5 76,-84,2.6 82,-72,.5'], brush, { rough: 0.4 }); Z.frown = all(['-20,-104,.6 -10,-112,4 4,-110,.6', '-26,-110,.6 -14,-122,4 2,-120,.6'], brush, { rough: 0.4 });
    // the hood when he means it: down over his eyes like a blanket. What hangs out of it is a nose and some teeth
    Z.sack = form('128,20! 146,-20 142,-70 118,-118 76,-156 22,-182 -40,-190 -96,-176 -138,-142 -162,-96 -166,-48 -150,20!', { w: [3, 9], shade: 0.9, rough: 1, step: 6 });
    Z.sackSh = blot('-170,30! -176,-40 -160,-104! -148,-66 -128,-40 -84,-26! -70,30!', { rough: 0.8 }); Z.tug = all(['20,-150,9 -22,-164,6 -70,-164,.6', '8,-140,10 -46,-146,7 -112,-132,.6', '-8,-126,9 -58,-122,6.5 -116,-98,.6', '-26,-104,7 -66,-96,5 -112,-70,.6'], brush, { rough: 0.5 });
    Z.keys = bake(keyboard, [-176, -70, 246, 12]);
    Z.fly = bake((c) => { for (const d of [-1, 1]) at(c, 0, 0, d * 0.5, 1, () => { dot(c, d * 9, 5, 7.6, 4.6, C.ink, d * 0.3); dot(c, d * 9, 5, 5.2, 2.6, C.pale, d * 0.3); }); dot(c, 0, 3, 5.6, 8, C.ink); dot(c, 0, -6, 5.2, 4.6, C.ink); dot(c, -3.6, -8, 3, 3, C.hot); dot(c, 3.6, -8, 3, 3, C.hot); for (const d of [-1, 1]) for (const [x, y] of [[8, -4], [10, 4], [8, 11]]) line(c, [[d * 3, y * 0.6, 1.8], [d * x, y, 1.6], [d * (x + 2), y + 3, 0.8]], C.ink); }, [-20, -16, 20, 20], { still: true, zoom: 1.6 });
  }
  /* four rows, seen from the front. The cheek is on the Z */
  function keyboard(g) {
    const l = -166, r = 236, top = -58, bot = 4; shapeOf(g, [[l + 14, top], [r - 16, top], [r, bot], [l, bot]], C.ink);
    [[14, 0], [13, 5], [12, 9], [11, 2]].forEach(([n, off], j) => { const y = (k) => lerp(top + 4, bot, k * k * 0.3 + k * 0.7), y0 = y(j / 4), y1 = y((j + 1) / 4) - 3, m = (j + 0.5) / 4, a = lerp(l + 14, l, m) + 5 + off * 0.4, w = (lerp(r - 16, r, m) - 5 - a) / n; for (let i = 0; i < n; i++) { const x = a + i * w; shapeOf(g, [[x + 2, y0 + 1], [x + w - 2, y0 + 1], [x + w - 1, y1], [x + 1, y1]], i === n - 1 && j === 1 ? C.hot : C.pale); } });
  }
  /* one key by itself */
  function cap(g, ch) { shapeOf(g, [[-15, -13], [14, -14], [19, 13], [-18, 14]], C.ink); shapeOf(g, [[-11, -10], [10, -11], [12, 5], [-13, 6]], C.pale); shapeOf(g, [[-13, 8], [13, 7], [15, 10.6], [-14, 11.4]], C.accent); say(g, ch, -1, -2, 16, 0, C.ink, 'Display'); }
  /* and several of them on their way somewhere. u seconds since they jumped */
  function hail(g, u, x, y, n, sd, force = 1) { if (u < 0 || u > 1.1) return; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + F.hash(sd + i * 5) * 0.95, v = (330 + 130 * F.hash(sd + i * 3)) * force, px = x + F.hash(sd + i * 11) * 70 + Math.cos(a) * v * u, py = y + Math.sin(a) * v * u + 760 * u * u; if (py < 30) at(g, px, py, F.hash(sd + i) * 3 + u * 11 * F.hash(sd + i * 7), 0.86, () => cap(g, 'QWZOX'[(sd + i) % 5])); } }

  // ---- what he dreams
  function sheep(g, x, y, k, a, t, fear) {
    at(g, x, y, a, k, () => {
      for (const [lx, d] of [[-13, 1], [-6, -1], [7, 1], [13, -1]]) line(g, [[lx, 6, 5], [lx + d * 3 * Math.sin(t * 13) * (fear ? 0 : 1), 23, 4.4]], C.ink);
      const puff = [[-14, -2, 11], [-7, -11, 11], [5, -12, 12], [14, -4, 11], [8, 5, 11], [-6, 6, 11]]; for (const [e, c] of [[3.4, C.ink], [0, C.pale]]) for (const [px, py, r] of puff) dot(g, px, py, r + e, r + e, c); dot(g, 0, -2, 14, 11, C.pale);
      at(g, -21, -9, fear ? 0 : 0.2, 1, () => { dot(g, 0, 0, 9, 11, C.ink); dot(g, 9, -7, 6, 3, C.ink, 0.5); const r = fear ? 5 : 3.2; dot(g, -3, -3, r, r, C.pale); dot(g, 5, -3, r, r, C.pale); dot(g, -3 - (fear ? 1.4 : 0.6), -3, 1.6, 1.6, C.ink); dot(g, 5 - (fear ? 1.4 : 0.6), -3, 1.6, 1.6, C.ink); if (fear) dot(g, 0, 6, 2.6, 3, C.hot); });
    });
  }
  /* yours, as he sees it */
  function beast(g, x, y, k, t) {
    at(g, x, y, Math.sin(t * 9) * 0.05, k, () => {
      for (const [w, c] of [[31, C.pale], [22, YOU]]) { line(g, [[-40, -44, w * 0.8], [0, 0, w], [42, 42, w * 0.7]], c); line(g, [[42, -42, w * 0.7], [0, 0, w], [-40, 44, w * 0.8]], c); }
      for (const d of [-1, 1]) { shapeOf(g, [[d * 3, -6], [d * 20, -18], [d * 20, -4], [d * 6, 1]], C.pale); dot(g, d * 11, -6, 2.8, 2.8, C.ink); } g.beginPath(); g.moveTo(-15, 8); g.lineTo(15, 8); g.lineTo(9, 20); g.lineTo(-9, 20); g.closePath(); g.fillStyle = C.ink; g.fill(); for (let i = 0; i < 4; i++) shapeOf(g, [[-13 + i * 7, 8], [-7 + i * 7, 8], [-10 + i * 7, 16]], C.pale);
    });
  }
  const DREAMS = { smug: 1, think: 1, rattled: 1, dread: 1 };             // the cloud goes away with the dream that was in it
  function dream(g, t, s, k) {
    if (DREAMS[s.mood]) { Z.about = s.mood; Z.since = s.moodT; } else Z.since += clamp(t - Z.last, 0, 0.1); Z.last = t; if (k < 0.04) return; const m = Z.about, mt = Z.since, bad = m === 'dread', z = outBack(clamp(k)), jolt = m === 'rattled' ? Math.sin(t * 34) * 2 : 0;
    for (const [x, y, r] of [[-66, -176, 5], [-78, -193, 8]]) { dot(g, x, y, (r + 3) * z, (r + 3) * z, C.ink); dot(g, x, y, r * z, r * z, bad ? C.deep : C.pale); }
    at(g, -96 + jolt, -266 + Math.sin(t * 1.3) * 3, Math.sin(t * 0.9) * 0.02, z, () => {
      R.cloud.draw(g, bad ? C.deep : C.pale, C.ink); R.cloud.within(g, () => {
        if (m === 'smug') {                                            // three in a row, again and again
          const u = (mt * 0.8) % 1; for (let i = 0; i < 3; i++) { const h = Math.abs(Math.sin(mt * 5 - i * 0.9)) * 7, x = -62 + i * 60, y = -2 - h; for (const [w, c, r] of [[15, C.ink, 19], [8.4, C.hot, 19]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.ellipse(x, y, r, r * 0.96, 0.2, 0, TAU); g.stroke(); } }
          if (u > 0.2) { const q = clamp((u - 0.2) / 0.16); for (const [w, c] of [[17, C.ink], [9, C.hot]]) line(g, [[-96, 6, w * 0.5], [lerp(-96, 0, q), lerp(6, -4, q), w], [lerp(-96, 96, q), lerp(6, -14, q), w * 0.6]], c); }
        } else if (m === 'dread') { const u = clamp(mt / 0.5); beast(g, 14, -2, lerp(0.5, 1.12, u) + 0.04 * Math.sin(t * 21), t); sheep(g, -70 + Math.sin(t * 30) * 2, 24, 0.7, 0.1 * Math.sin(t * 23), t * 2, 1); }
        else if (m === 'rattled') { beast(g, 46, 0, 0.62, t); sheep(g, -40, 14 - Math.max(0, 1 - mt * 4) * 24, 1, 0, t, 1); say(g, '!', -74, -18, 40, -0.1, C.hot, 'Display'); }
        else {                                                         // he counts them over the only fence he knows
          const rail = (x, y, w, h) => { g.fillStyle = C.ink; g.fillRect(x, y, w, h); }; rail(-10, -18, 7, 66); rail(16, -20, 7, 68); rail(-28, -6, 72, 7); rail(-29, 18, 74, 7);
          for (let i = 0; i < 2; i++) { const u = ((mt * 0.55 + 0.2 + i * 0.5) % 1), x = lerp(148, -148, u), q = clamp((u - 0.28) / 0.44), y = 26 - 66 * Math.sin(q * Math.PI); sheep(g, x + 6, y, 0.86, q > 0 && q < 1 ? lerp(0.42, -0.42, q) : 0, t + i, 0); }
        }
      });
    });
  }

  const QUIET = { idle: 1, smug: 1, think: 1 };                        // moods in which he listens to what you have loaded
  function asleep(g, t, s, w, f) {
    const wake = f < 0 && w >= 0; if (wake) s = { ...s, mood: 'idle', moodT: w, load: 0 }; let p = Z.pose(f >= 0 ? { ...s, mood: 'slump', moodT: f } : s, t); const still = wake ? 1 : 0, jig = s.calm ? 0 : 1, blow = f >= 0 ? 0 : s.hurt * s.hurt;
    const b = wake ? { v: 0, air: 0, held: 1, snort: 0 } : breathe(t, s), rest = Z.rest(t, QUIET[s.mood] && !wake && f < 0 ? 1 : 0), load = (s.load || 0) * rest, l3 = smooth(0.12, 0.4, load), l6 = smooth(0.42, 0.7, load), l9 = smooth(0.72, 1, load);
    if (load > 0.01) { const j = Math.sin(t * 33) * 1.4 * l9 * jig; p = F.mix(p, { x: p.x + 14 * l9 + j, turn: p.turn + 0.05 * l9, nose: Math.max(p.nose, l3), sweat: Math.max(p.sweat, l6), snore: p.snore * (1 - 0.6 * l6), bubble: p.bubble * (1 - 0.55 * l6), shake: Math.max(p.shake, 0.4 * l9), dig: Math.max(p.dig, 0.8 * l9), mouth: { ...p.mouth, w: lerp(p.mouth.w, 18, l6), open: lerp(p.mouth.open, 6, l6), l: lerp(p.mouth.l, 9, l6), r: lerp(p.mouth.r, 6, l6), low: Math.max(p.mouth.low, l9) }, puff: p.puff * (1 - 0.8 * l6), hand: [lerp(p.hand[0], 168 + j, l9), lerp(p.hand[1], -18, l9)], wrist: lerp(p.wrist, -0.3, l9), fingers: F.mix(p.fingers, F.hand.fist, l9), elbow: [lerp(p.elbow[0], 286, l9), lerp(p.elbow[1], 50, l9)] }, 1); }
    const stir = clamp((1 - s.hp) * 4) * rest, V = b.v * p.snore + p.hill + b.snort * 1.4 * p.snore, late = Z.lag(t, V), sh = (p.shake + b.snort * 0.8 * rest) * jig, hold = b.held * p.snore;
    g.save(); g.beginPath(); g.rect(-560, -620, 1120, 626); g.clip(); g.translate(noise1(t * 38, 6) * 9 * blow * jig, p.sink - 4 * blow);

    // ---- the mountain, and everything that has settled on it
    const lung = (x, y, o) => { o[0] = x + (x - 100) * 0.014 * V - y * p.lean + Math.sin(t * 43 + y * 0.05) * 3 * sh; o[1] = y * (1 + 0.05 * V) + Math.sin(t * 39 + x * 0.03) * 2.6 * sh; }, q = [0, 0], on = (x, y) => { lung(x, y, q); return [q[0], q[1]]; };
    if (f < 0 && !p.sink) web(g, on, hold, t);
    Z.hill.draw(g, C.deep, C.ink, lung); Z.hill.within(g, () => { Z.gully.fill(g, C.ink, lung); Z.lit.fill(g, C.accent, lung); }, lung); Z.ridge.fill(g, C.ink, lung); Z.snow.draw(g, C.pale, C.ink, lung); Z.snowLn.fill(g, C.ink, lung);
    const top = on(118, -270), fa = 0.06 + Math.sin(t * 1.4) * 0.05 * (1 - hold) + (late - V) * 0.55 + p.flag + p.lean + b.snort * Math.sin(t * 26) * 0.5 * rest + blow * 0.4 * Math.sin(t * 31); pennant(g, t, top[0], top[1], fa, 1 - hold);
    const fallen = s.mood === 'hurt' ? s.moodT / 0.85 : s.mood === 'attack' ? (s.moodT - 0.3) / 0.8 : f >= 0 ? f / 0.8 : s.mood === 'crossed' ? s.moodT / 0.6 : b.snort > 0 && rest > 0.5 ? (1 - b.snort) * 0.9 : 2;       // half a year of dust comes loose
    if (fallen > 0 && fallen < 1) { const z = s.mood === 'hurt' || f >= 0 ? 1 : 0.62, a = on(156, -190), c = on(84, -196), d = on(222, -172); dust(g, a[0], a[1], 54 * z, fallen, 3, 1.3); dust(g, c[0], c[1], 36 * z, clamp(fallen * 1.2 - 0.12), 11, 1.6); dust(g, d[0], d[1], 42 * z, clamp(fallen * 1.15 - 0.06), 17, 1.5); }

    // ---- the desk under his face. When he is hit some of it leaves
    const hop = p.squash * 5; at(g, 0, -hop, 0, 1, () => { Z.keys.draw(g); shapeOf(g, [[163, -68], [203, -68], [206, -56], [162, -56]], C.ink); dot(g, 176, -62, 3.4, 3, C.deep); dot(g, 191, -62, 4, 3.6, caps.on ? C.hot : C.deep); });

    // ---- the head. out() is where a point of it is right now
    const ang = -0.014 * V + p.turn + Math.sin(t * 2.3) * 0.004 * (1 - hold) + stir * 0.012 * Math.sin(t * 5.7), ca = Math.cos(ang), sa = Math.sin(ang), ox = p.x, oy = p.y - 2 * V, out = (x, y) => { const dx = x - NECK[0], dy = y - NECK[1]; return [NECK[0] + ox + dx * ca - dy * sa, NECK[1] + oy + dx * sa + dy * ca]; };
    const pose = (fn) => { g.save(); g.translate(NECK[0] + ox, NECK[1] + oy); g.rotate(ang); g.translate(-NECK[0], -NECK[1]); if (p.squash > 0.01) { g.translate(-20, -16); g.scale(1 + 0.07 * p.squash, 1 - 0.13 * p.squash); g.translate(20, 16); } fn(); g.restore(); };
    const m = { ...p.mouth, t }; m.open = Math.max(0, m.open + p.puff * b.v + Math.max(0, -b.air) * Math.sin(t * 38) * 1.7 * p.snore * jig) + s.talk * 10 * Math.abs(Math.sin(t * 9)); if (hold > 0) { m.open = lerp(m.open, 8, hold); m.tongue *= 1 - hold; } if (wake) m.open = lerp(17, 2, clamp(w * 6));
    // no two breaths alike: before the second he tastes something, and its bubble gets out of hand
    const tide = ((t % TIDE) + TIDE) % TIDE, taste = s.mood === 'idle' && !wake && tide > 4.2 && tide < 5.5 ? Math.sin((tide - 4.2) / 1.3 * Math.PI) * rest : 0, proud = smooth(6.7, 8, tide) * (1 - smooth(8.7, 9.5, tide)) * rest; if (taste > 0) { m.open = lerp(m.open, 2 + 13 * Math.abs(Math.sin((tide - 4.2) * 8.2)), taste); m.tongue = 1.2; m.w -= 5 * taste; }
    const muzzle = () => { head(g, () => { g.translate(4, 80); if (m.open < 4) { const c = (m.l + m.r) / 2, pout = p.nose > 0.6 ? 1 : 0; line(g, [[-m.w - 6, m.l + 5, 1], [-m.w, m.l, 6], [-m.w * 0.4, c - 7 - 4 * pout, 7.5], [m.w * 0.4, c - 8 - 4 * pout, 7.5], [m.w, m.r, 6], [m.w + 6, m.r + 5, 1]], C.ink); if (pout) line(g, [[-m.w * 0.62, c + 7, 0.8], [0, c + 13, 5], [m.w * 0.62, c + 6, 0.8]], C.ink); } else gob(g, m); }); const n = 1 + 0.05 * p.nose + Math.max(0, b.air) * 0.05 * p.snore; g.save(); g.translate(-4, -78); g.scale(n, n); g.translate(4, 78); Z.nose.draw(g, C.pale, C.ink); Z.nose.within(g, () => Z.noseSh.fill(g, C.ink)); g.restore(); };
    g.save(); g.translate(ox * 0.5, oy * 0.5); Z.nape.fill(g, C.ink); Z.collar.draw(g, C.deep, C.ink); Z.collar.within(g, () => Z.collarSh.fill(g, C.ink)); Z.cord.fill(g, C.ink); Z.cordIn.fill(g, C.pale); dot(g, 146, -4, 7, 9, C.ink, 0.4); dot(g, 146, -4, 3.6, 5.6, C.pale, 0.4); g.restore();
    const H = p.hair + b.snort * 0.5 * rest, sea = (x, y, o) => { const d = clamp((-30 - x) / 260), up = H > 0 ? H * (100 * d * d + 30 * d) * (1 + 0.16 * Math.sin(t * 31 + x * 0.05) * jig) : 0; o[0] = x + Math.sin(t * 1.1 + x * 0.02) * 3 * d * (1 - hold) - Math.min(0, H) * 46 * d + up * 0.24; o[1] = y + Math.sin(t * 1.25 - x * 0.022) * 4.6 * d * (1 - hold) - up; };
    const lock = (x, y, o) => { const d = clamp((y + 140) / 90); o[0] = x + Math.sin(t * 1.3 + y * 0.04) * 2 * d * (1 - hold) + b.air * 3 * d * p.snore; o[1] = y - clamp(H) * 15 * d; };
    pose(() => {
      Z.hair.fill(g, C.ink, sea); Z.flow.fill(g, C.deep, sea); Z.flow2.fill(g, C.deep, sea); Z.rim.fill(g, C.accent, sea); if (p.hood < 0.55) head(g, () => { Z.ear.draw(g, C.pale, C.ink); Z.earLn.fill(g, C.ink); });
      Z.face.draw(g, C.pale, C.ink); Z.face.within(g, () => Z.faceSh.fill(g, C.ink)); Z.crease.fill(g, C.ink); muzzle(); if (p.nose > 0.5) Z.frown.fill(g, C.ink);
      Z.fringe.fill(g, C.ink, lock); Z.locks.fill(g, C.deep, lock);
      if (p.sweat > 0.15) for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i * 0.36) % 1, x = 34 + i * 26 + u * 22, y = -132 + i * 16 + u * u * 62; F.drop(g, x, y, (7.4 - i) * p.sweat * Math.min(1, u * 6) * (1 - u * 0.3), 1.2, C.accent, C.ink); }
      if (BT.Doodles) head(g, () => BT.Doodles.draw(g, t, { eyes: wake ? [[40, 0, 30]] : [[-40, 0, 27], [40, 0, 27]], mouth: [4, 74, Math.max(26, m.w)], chin: [6, 128], brow: [2, -48, 56], top: [0, -82, 58, 52], k: 1.12, own: PEN[0] }));
      if (wake) head(g, () => glare(g, 40, 0, 29 * outBack(clamp((w - 0.03) / 0.1)), { x: 0.1, y: 0.5 }, { iris: 0.8 }));       // since October
      if (p.hood > 0.02) hoodie(g, p.hood);
    });
    drool(g, t, out(25, -45), f >= 0 ? clamp(f * 2) : 1);
    // ---- the bubble goes out when the air does, and on it sits the fly
    const br = (7 + 27 * (1 - clamp(b.v, 0, 1))) * p.bubble * (1 + hold * 0.05 * Math.sin(t * 24) + proud * (0.42 + 0.04 * Math.sin(t * 13))) * (1 - clamp(b.snort * 3)), N = out(20, -76), bx = N[0] + br * 0.42, by = N[1] - br * 0.88; if (br > 3 && !wake && p.hood < 0.5) bubble(g, bx, by, br);
    if (b.snort > 0.25 && p.bubble > 0.5) pop(g, N[0] + 14, N[1] - 30, 1 - b.snort); if (wake && w < 0.24) pop(g, N[0] + 10, N[1] - 24, w / 0.24);
    if (p.stars > 0.05) for (let i = 0; i < 4; i++) { const a = t * 3.6 + i * TAU / 4, c = out(-56, -196), z = p.stars * (1 + 0.24 * Math.sin(a)); zed(g, c[0] + Math.cos(a) * 82, c[1] + Math.sin(a) * 19, 21 * z, Math.sin(a) * 0.3, i % 2 ? C.accent : C.pale); }
    if (p.blast > 0.1) { const c = out(66, -46); for (let i = 0; i < 6; i++) { const u = (t * 1.15 + i / 6) % 1, z = (14 + 62 * u) * p.blast * (u > 0.86 ? (1 - u) / 0.14 : 1); zed(g, c[0] + 30 + u * 210 * (i % 2 ? 1 : 0.62), c[1] - u * (i % 2 ? 150 : 250) - 6, z, -0.12 + 0.24 * F.hash(i * 3) + Math.sin(t * 5 + i) * 0.06, i % 3 ? C.pale : C.hot); } }
    if (s.mood === 'hurt') hail(g, s.moodT - 0.03, -10, -40, 5, Math.floor(struck * 17), 0.6 + 0.6 * struck); if (f >= 0) hail(g, f - 0.02, -20, -40, 5, 40, 1); if (s.mood === 'attack') hail(g, s.moodT - 0.3, 40, -30, 4, 70, 0.8);
    dream(g, t, s, p.dream);
    if (p.hand[1] < 52 && p.over <= 0.04) { let [x, y] = p.hand; if (p.tug > 0.01) { const h = tugged(p.hood, 92, -146), q = out(h[0], h[1]); x = lerp(x, q[0], p.tug); y = lerp(y, q[1], p.tug); } sleeve(g, x, y, p.wrist, p.elbow); at(g, x, y, p.wrist, 1.05, () => bones(g, p.fingers)); }
    // ---- the fly
    const suck = s.mood === 'windup' ? smooth(0.1, 0.8, s.moodT) : 0, seat = br > 9 && p.hood < 0.5 && !wake ? [bx + br * 0.5, by - br * 1.0 - 5] : p.hood > 0.5 ? out(34, -186) : out(50, -128), throat = out(62, -62), scare = Math.max(p.scare, b.snort * rest, wake ? 0.5 : 0);
    const fl = Z.pilot(t, lerp(seat[0], throat[0] + 14, suck), lerp(seat[1], throat[1] - 8, suck), scare, 54); bug(g, t, fl.x + (suck ? Math.sin(t * 60) * 2 : 0), fl.y, fl.a + 0.5 * (1 - fl.buzz) + hold * Math.sin(t * 7) * 0.5 + suck * 2, Math.max(fl.buzz, suck));
    g.restore();
    seen = { x: fl.x, y: fl.y, t };
  }
  let seen = { x: 0, y: -200, t: -9 };                                  // where the fly was last: the other half of the file takes over from there
  /* nobody builds one of these between two things that move. hold: even the web waits */
  function web(g, on, hold, t) {
    const a = [[214, -340], [214, -258], on(178, -264), [168, -346]], c = [196, -298 + Math.sin(t * 1.1) * 1.4 * (1 - hold)], thread = (x0, y0, w0, x1, y1, w1, sag) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) * 2 || 1, nx = -dy / l, ny = dx / l, mx = (x0 + x1) / 2 + (c[0] - (x0 + x1) / 2) * sag, my = (y0 + y1) / 2 + (c[1] - (y0 + y1) / 2) * sag, m = (w0 + w1) * 0.4; g.moveTo(x0 + nx * w0, y0 + ny * w0); g.quadraticCurveTo(mx + nx * m, my + ny * m, x1 + nx * w1, y1 + ny * w1); g.lineTo(x1 - nx * w1, y1 - ny * w1); g.quadraticCurveTo(mx - nx * m, my - ny * m, x0 - nx * w0, y0 - ny * w0); g.closePath(); };
    g.beginPath(); for (const p of a) thread(c[0], c[1], 1.6, p[0], p[1], 3.2, 0); for (const k of [0.34, 0.62, 0.88]) a.forEach((p, i) => { const n = a[(i + 1) % 4]; thread(lerp(c[0], p[0], k), lerp(c[1], p[1], k), 2, lerp(c[0], n[0], k), lerp(c[1], n[1], k), 2, 0.36); }); g.fillStyle = C.ink; g.fill();
  }
  /* somebody got to the top. x, y where it stands, a its lean, wind 0..1 */
  function pennant(g, t, x, y, a, wind) {
    at(g, x, y, a, 1, () => { line(g, [[0, 6, 4], [0, -44, 3.4]], C.ink); const f = (u) => Math.sin(t * 5.2 - u * 4) * 4.5 * u * (0.3 + 0.7 * wind) + (1 - wind) * u * 7; for (const [e, c] of [[4.4, C.ink], [0, C.hot]]) { g.beginPath(); g.moveTo(1 - e * 0.4, -45 - e); for (const u of [0.33, 0.66, 1]) g.lineTo(1 + 38 * u + (u === 1 ? e * 2 : 0), -45 + 9.5 * u - e * (1 - u * 0.8) + f(u)); for (const u of [0.66, 0.33, 0]) g.lineTo(1 + 38 * u - (u ? 0 : e * 0.4), -26 - 9.5 * u + e * (1 - u * 0.5) + f(u)); g.closePath(); g.fillStyle = c; g.fill(); } });
  }
  function bubble(g, x, y, r) { dot(g, x, y, r + 3.4, r + 3.4, C.ink); dot(g, x, y, r, r, C.accent); if (r > 10) { line(g, [[x - r * 0.62, y - r * 0.05, 0.6], [x - r * 0.44, y - r * 0.5, r * 0.17], [x - r * 0.04, y - r * 0.7, 0.8]], C.pale); dot(g, x + r * 0.42, y + r * 0.46, r * 0.12, r * 0.09, C.pale, -0.7); } }
  function pop(g, x, y, k) { if (k <= 0 || k >= 1) return; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, d = 24 + 34 * outCubic(k), z = (1 - k); line(g, [[x + Math.cos(a) * d * 0.7, y + Math.sin(a) * d * 0.7, 0.6], [x + Math.cos(a) * d, y + Math.sin(a) * d, 8 * z], [x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * 1.3, 0.5]], C.ink); dot(g, x + Math.cos(a + 0.35) * d * 1.1, y + Math.sin(a + 0.35) * d * 1.1, 4.4 * z + 1, 4.4 * z + 1, C.ink); dot(g, x + Math.cos(a + 0.35) * d * 1.1, y + Math.sin(a + 0.35) * d * 1.1, 2.8 * z, 2.8 * z, C.accent); } }
  /* out of the lower corner, over the keys, and on its way to you. a: where that corner is */
  let spill = 52;                                                      // where it reaches the edge of the page: the page decides
  function drool(g, t, a, k) {
    const x1 = spill, thin = clamp(1 - Math.hypot(a[0] - 25, a[1] + 45) / 90, 0.25, 1), w = Math.sin(t * 1.7) * 0.8, far = clamp((x1 - 52) / 60, -1, 1), low = [[x1 - 0.4, -11, (26.5 - w) * k], [x1, -4, 28.4 * k], [x1, 9, 28.4 * k]];
    const q = [[a[0], a[1], 1.5], [lerp(a[0], 20, 0.7) + far * 6, a[1] + 8, 5 * thin], [lerp(a[0], x1, 0.26), lerp(a[1], -10, 0.42), 8 * thin], [lerp(21, x1, 0.68), -20, (16 + w) * k], ...low];
    line(g, q.map((p) => [p[0], p[1], p[2] + 7.4]), C.ink); line(g, q, C.accent); if (k > 0.8) { line(g, [[x1 - 7, -15, 0.6], [x1 - 8.4, -7, 4], [x1 - 8, 4, 1]], C.pale); dot(g, x1 + 7, -9, 2.4, 1.8, C.pale); }
  }
  /* the hood comes over from behind and is pulled down over his eyes, the way you do it with a blanket. In the space of the face, so it goes where that goes
     k 0 down his neck .. 1 at his nose. HEM runs from the desk, along his nose, through his fist and down to the neck; what lies below it stays out in the cold */
  const HEM = [[-86, 34, 9], [-70, -22, 12], [-44, -78, 13], [-12, -124, 12], [28, -150, 11], [78, -138, 11], [116, -96, 12], [138, -44, 12], [148, 24, 10]], over = (k) => [(1 - clamp(k)) * 0.7, lerp(0.42, 1, outBack(clamp(k))) + Math.max(0, k - 1)];
  const tugged = (k, x, y) => { const [a, z] = over(k), c = Math.cos(a) * z, d = Math.sin(a) * z; x -= NECK[0]; y -= NECK[1]; return [NECK[0] + x * c - y * d, NECK[1] + x * d + y * c]; };
  function hoodie(g, k) {
    const [a, z] = over(k); at(g, NECK[0], NECK[1], a, z, () => {
      g.translate(-NECK[0], -NECK[1]); g.save(); g.beginPath(); g.rect(-420, -420, 900, 560); HEM.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip('evenodd');
      Z.sack.draw(g, C.deep, C.ink); Z.sack.within(g, () => { Z.sackSh.fill(g, C.ink); Z.tug.fill(g, C.ink); }); line(g, [[-128, -134, 1], [-84, -164, 7], [-22, -176, 1]], C.accent); g.restore();
      line(g, [[-62, -10, 3], [-50, -44, 13], [-28, -82, 16], [4, -120, 17], [34, -138, 13], [74, -126, 10], [106, -90, 8], [124, -48, 4]], C.ink);
      for (const [e, w, col] of [[10, 1, C.ink], [0, 1, C.deep], [0, 0.36, C.pale]]) line(g, HEM.map(([x, y, r]) => [x, y, r * w + e]), col);
    });
  }

  /* ================================================================ AWAKE
     HEAD space: 0,0 between his eyes; the head hangs at scene 6,-168. The left half of the picture sleeps, the right half does not.
       x y turn size     lid 0 open .. 1 shut, wide, iris, wince: the awake eye      two 0..1 how far the other one is open      cross both look at his nose
       brow, ang [sleeping, awake] up and slant (+ angry)       mouth see gob
       wave + stands up, - breaks over him       wild
       type 1 the hand is on the keys .. 0 it is hand wrist fingers elbow. The first half of the way it leaves, the second half it arrives: never both
       pry 0 the other hand is on the page .. 1 it holds the sleeping eye open. The same trick      over the hand passes over the page
       drool bubble sweat sink lead grip scare fake (he says z) */
  const LIPS = { w: 44, l: 8, r: 1, open: 0, sag: 3, tongue: 0, teeth: 1, low: 0, o: 0 };
  const STARE = {
    idle: { x: 0, y: 0, turn: 0, size: 1, lid: 0, wide: 0, iris: 1, wince: 0, two: 0, cross: 0, brow: [0, 0], ang: [0, 0], mouth: LIPS, wave: 0, wild: 0, type: 1, hand: [204, 64], wrist: 0, fingers: SHAKE, elbow: [280, 90], back: 0, pry: 0, over: 0, drool: 1, bubble: 1, sweat: 0, sink: 0, lead: [0, 0, 0], grip: 0.5, scare: 0, fake: 0 },
    /* now you be quiet */
    smug: (mt, t) => ({ x: -4, y: -26 + 26 * ant(mt, 0.2), turn: -0.09 + 0.07 * ant(mt, 0.2), lid: 0.3, brow: [3, 15], ang: [0, -0.25], mouth: { ...LIPS, w: 42, l: 5, r: -9 }, wave: -0.08, type: 0, hand: [86, 20 + Math.sin(t * 2) * 1.5], wrist: -0.46, fingers: F.hand.point, elbow: [232, 44], back: 1, bubble: 0 }),
    /* thinking is hard on an eye that has been up for two minutes */
    think: (mt, t) => { const k = mt % 3.6, nod = track(k, [[0.75, 0], [2, 1], [2.12, 1], [2.2, 0, 1], [3.6, 0]]); return { x: 4, y: 40 * nod, turn: 0.1 + 0.12 * nod, lid: 0.94 * nod, wide: k > 2.12 && k < 2.6 ? 0.2 : 0, lead: [0.35, -0.95, 0.95 * (1 - nod)], brow: [2, 14 - 14 * nod], mouth: { ...LIPS, w: 30, l: 6, r: 3, open: 7 * nod }, type: 0, hand: [178 + Math.sin(t * 13) * 4, -186 + 40 * nod + Math.cos(t * 13) * 3], wrist: -0.46, fingers: { curl: [0.4 + 0.16 * Math.sin(t * 13), 0.34, 0.4, 0.46], spread: 0.8, thumb: -0.8, tuck: 0.6, lean: 0 }, elbow: [264, -62 + 20 * nod], wave: 0.05 * Math.sin(t * 13) }; },
    rattled: (mt, t) => ({ x: -4 + Math.sin(t * 35) * 1.4, y: -10 + 22 * ant(mt), turn: 0.05 - 0.08 * ant(mt), size: 1 - 0.04 * ant(mt), wide: 0.24, iris: 0.5, two: 0.36, brow: [15, 24], ang: [-0.4, -0.5], mouth: { ...LIPS, w: 27, l: 5, r: 7, open: 21 + Math.sin(t * 29) * 2, sag: 0, low: 1 }, wave: 0.85 - 1.2 * ant(mt), wild: 0.6, type: 0, hand: [186 + Math.sin(t * 37) * 2, -112], wrist: 0.17, fingers: F.hand.open, elbow: [264, 6], bubble: 0, sweat: 1, grip: 1, scare: 1 }),
    /* one half of him is in agony. The other half has not noticed */
    hurt: (mt, t, s) => { const b = force(s), k = 1 - smooth(0.45, 1.2, mt) * 0.6, q = mt > 0.32 && !Stage.calm ? Math.sin(t * 31) : 0; return { x: -14 - 26 * b * k + q * 2, y: -6 - 10 * b * k, turn: -0.15 - 0.24 * b * k + q * 0.012, size: 1 + 0.03 * b, wince: 1, two: 0, iris: 0.5, lead: [0.35 * Math.cos(t * 9), 0.35 * Math.sin(t * 9), 0.9], brow: [0, -9], ang: [0, 0.5], mouth: { ...LIPS, w: 41, l: 9, r: -9 * b, open: 22 + 24 * b * k, sag: -6, tongue: 1.1, low: 1 }, wave: 0.55 * b * k, wild: 1.2 * b * k, type: 0, hand: [198 + q * 2, -126 - 36 * b * k], wrist: 0.46, fingers: { curl: [0.22, 0.05, 0.3, 0.1], spread: 1.35, thumb: -1.1, tuck: 0.4, lean: 0 }, elbow: [268, 0], drool: 1, bubble: 0.9, sweat: 0.6 * b, grip: 1, scare: 1 }; },
    /* he is asleep. Honestly. Look */
    dread: (mt, t) => { const k = mt < 1.3 ? mt : 0.55 + (mt - 1.3) % 1.7, peek = track(k, [[0.02, 0], [0.12, 1, 1], [0.56, 1], [0.64, 0.45], [0.98, 0.45], [1.05, 1, 1]]); return { x: 22 - 20 * ant(mt, 0.16), y: 30 - 44 * ant(mt, 0.16), turn: 0.42 + Math.sin(t * 37) * 0.006 - 0.3 * ant(mt, 0.16), lid: peek, iris: 0.5, lead: [0, -0.4, 0], brow: [2, peek < 0.9 ? 12 : 2], ang: [0, -0.3], mouth: { ...LIPS, w: 23, l: 5, r: 2, open: 7 + 3 * Math.sin(t * 5), o: 0.6 }, wave: -0.5, type: 0, hand: [158, -50], wrist: -0.3, fingers: { curl: [0.04, 0.02, 0.05, 0.1], spread: 0.04, thumb: -0.25, tuck: 0.1, lean: -0.06 }, elbow: [262, 40], back: 1, bubble: 0, sweat: 1, grip: 0, fake: 1, scare: 0.7 }; },
    /* you have not seen the other one yet. Neither has he. It is stuck */
    windup: (mt, t) => { const k = smooth(0.24, 0.95, mt), j = Stage.calm ? 0 : k; return { x: 4 + Math.sin(t * 41) * 1.5 * j, y: 14, turn: -0.05, size: 1.1, wide: 0.12, iris: 0.6, two: 0.44 * k * (1 + 0.12 * Math.sin(t * 17) * j), brow: [15 * k, -8], ang: [0.2 * k, 0.8], mouth: { ...LIPS, w: 38, l: 4, r: 3, open: 13, sag: 0, low: 1 }, wave: -0.16, wild: 0.25 * j, type: 0, hand: [190 + Math.sin(t * 43) * 2 * j, -150 + Math.sin(t * 39) * 2 * j], wrist: 0.3, fingers: F.hand.claw, elbow: [274, -24], pry: smooth(0, 0.3, mt), bubble: 0, grip: 1, scare: 1 }; },
    /* it is a yawn. It is still the worst thing you have ever seen */
    attack: (mt) => ({ x: track(mt, [[0, 4], [0.2, 16], [0.3, -14, 1], [1.1, 0]]), y: track(mt, [[0, 12], [0.2, 30], [0.3, -72, 1], [0.8, -62], [1.15, 0]]), size: track(mt, [[0, 1.1], [0.2, 1], [0.3, 1.2, 1], [0.8, 1.17], [1.15, 1]]), turn: track(mt, [[0, -0.05], [0.2, 0.12], [0.3, -0.1, 1], [1.1, 0]]), wide: 0.2, iris: 0.45, two: track(mt, [[0, 0.44], [0.2, 0.2], [0.3, 0.5, 1], [0.8, 0.4], [0.92, 0, 1]]), brow: [18, 18], ang: [0.4, 0.4], mouth: { ...LIPS, w: track(mt, [[0, 32], [0.2, 26], [0.3, 40, 1], [0.8, 38], [1.1, 40]]), l: 2, r: 0, open: track(mt, [[0, 14], [0.2, 8], [0.3, 92, 1], [0.8, 84], [1.08, 0]]), o: mt < 1 ? 1 : 0, sag: 0, tongue: 1, low: 0.8 }, wave: track(mt, [[0, -0.16], [0.2, 0.5], [0.32, -0.5, 1], [1.1, 0]]), wild: 0.5, type: 0,
      hand: track(mt, [[0, [190, -150]], [0.2, [204, -206]], [0.3, [198, -44], 1], [0.82, [200, -40]], [1.15, [290, 64]]]), wrist: track(mt, [[0, 0.3], [0.2, 0.5], [0.3, -2.02, 1], [0.82, -1.98], [1.15, -0.3]]), fingers: { curl: [0.04, 0, 0.03, 0.1], spread: 1, thumb: -1, tuck: 0.2, lean: 0 }, elbow: track(mt, [[0.2, [272, -70]], [0.3, [318, -124], 1], [0.82, [320, -116]], [1.15, [370, 90]]]), over: mt > 0.25 ? track(mt, [[0.82, 1], [1.15, 0]]) : 0, pry: track(mt, [[0.02, 1], [0.24, 0]]), drool: 0, bubble: 0, grip: 1, scare: 1 }),
    roar: (mt, t) => { const k = smooth(0, 0.35, mt); return { x: Math.sin(t * 43) * 1.4, y: -46 * k, turn: -0.12 + Math.sin(t * 2.4) * 0.03, size: 1.05, lid: 1, brow: [10, 18], ang: [0, -0.2], mouth: { ...LIPS, w: 45, l: -2, r: -6, open: (90 + Math.sin(t * 21) * 4) * k, o: 0.55, sag: 2, tongue: 1, low: 1 }, wave: 0.42, wild: 0.35, type: 0, hand: [206, -196 + Math.sin(t * 19) * 2], wrist: 0.2, fingers: F.hand.fist, elbow: [272, -78], drool: 0, bubble: 0, grip: 1, scare: 1 }; },
    /* first things first. And then the eye, all at once */
    yawn: (mt, t) => { const k = smooth(0, 0.3, mt) * (1 - smooth(0.68, 0.88, mt)), q = mt > 0.9 ? Math.exp(-(mt - 0.9) * 6) : 0; return { x: Math.sin(t * 43) * 1.2 * k, y: -48 * k + 6 * q, turn: -0.13 * k, size: 1 + 0.05 * k + 0.05 * q, lid: track(mt, [[0.02, 0], [0.16, 1], [0.88, 1], [0.93, 0, 1]]), wide: 0.4 * q, iris: 1 - 0.5 * q, brow: [10 * k, 18 * k + 10 * q], mouth: { ...LIPS, w: lerp(44, 46, k), l: lerp(8, -2, k), r: lerp(1, -6, k), open: 92 * k, o: 0.55 * k, sag: 2, tongue: 1, low: k }, wave: 0.42 * k + 0.3 * q, wild: 0.3 * k + 0.5 * q, type: 0, hand: [206, lerp(60, -198, clamp(k * 1.05))], wrist: 0.2, fingers: F.hand.fist, elbow: [272, lerp(120, -78, clamp(k * 1.05))], drool: 0, bubble: 0, grip: 1, scare: 1 }; },
    /* the eye goes, then the rest of him. See FALL: after that he is the mountain again */
    dying: (mt, t) => { const j = Math.exp(-mt * 9), n = smooth(0.16, 0.74, mt), k = inCubic(clamp((mt - 0.74) / (FALL - 0.74))); return { x: -10 * j + 10 * n * (1 - k) - 44 * k, y: -8 * j + 12 * n + 60 * k, turn: -0.12 * j + 0.14 * n * (1 - k) - 0.92 * k, size: 1 + 0.06 * k, lid: clamp(1.06 * n + 0.1 * Math.sin(mt * 24) * (1 - n) * n), wide: 0.3 * j, iris: 0.6, two: 0, brow: [12 * j, 20 * j + 8 * n], ang: [0, -0.4], mouth: { ...LIPS, w: 34, l: 8, r: 3, open: 26 * j + 13 * n, sag: 8, tongue: 0.6 }, wave: 0.6 * j - 0.2 * n + 0.9 * k, wild: j, type: 0, hand: [210, lerp(-86, 64, smooth(0.12, 0.7, mt))], wrist: 0.3 + 0.5 * n, fingers: F.mix(F.hand.open, HANG, n), elbow: [276, lerp(10, 100, n)], bubble: 0, grip: 1 - n, scare: j > 0.2 ? 1 : 0 }; },
    /* there is something on his face. Both of them have noticed */
    crossed: (mt, t) => { const j = Math.exp(-mt * 8.5), k = smooth(0.34, 0.62, mt); return { x: 26 * j, y: 16 * j, turn: 0.17 * j + 0.02, wide: 0.14, iris: 0.6, two: 0.42 * smooth(0.05, 0.16, mt), cross: smooth(0.1, 0.2, mt), brow: [12, 15], ang: [-0.35, -0.35], mouth: { ...LIPS, w: 19, l: 8, r: 7, open: 0 }, wave: -0.3 * j, wild: 0.8 * j, type: 0, hand: [lerp(204, 172, k), lerp(64, -40, k)], wrist: -0.62, fingers: F.hand.point, elbow: [274, 40], back: 1, bubble: 0, grip: 0.8, scare: j > 0.1 ? 1 : 0 }; },
  };
  const STARE_SPEED = { idle: 0.5, hurt: 0.05, dread: 0.16, attack: 0.07, rattled: 0.16, windup: 0.42, roar: 0.22, smug: 0.3, think: 0.3, dying: 0.08, crossed: 0.05, yawn: 0.1 };

  function buildAwake() {
    seed(273000); M = { sprites: [], pose: steady(STARE, STARE_SPEED), look: F.gaze(300), rest: follow(8), pilot: pilot(), lag: follow(7), heavy: follow(9), heavyX: follow(7), swing: follow(7) }; const E = { rough: 0.8, step: 6 }, bake = (draw, box, o) => { const s = F.sprite(draw, box, o); M.sprites.push(s); return s; };
    M.body = form('-560,340! -540,30 -492,-70 -414,-134 -322,-168 -226,-178 -130,-166! 130,-166! 226,-182 322,-172 414,-136 492,-70 540,30 560,340!', { w: [4, 10], rough: 1.2, step: 8 });
    M.bodySh = all(['250,-200! 290,-130 262,-70 300,-10 286,340! 580,340! 560,0 480,-90 400,-150!', '-420,-150! -380,-90 -404,-30 -372,340! -330,340! -346,-20 -330,-90 -350,-170!', '-230,-120! -210,-20 -232,120 -216,340! -196,340! -204,120 -190,-20 -206,-140!', '206,-60! 190,40 210,150 196,340! 176,340! 184,140 176,30 184,-60!'], blot, E);
    M.cast = blot('-150,-200! -120,-110 -150,-50 -120,20 -60,60 20,70 120,40 196,-20 170,-100 200,-200!', E);
    M.cowl = form('-176,-166! -150,-196 -100,-196 -72,-150 -40,-92 0,-64 44,-92 78,-150 106,-200 156,-198 182,-166! 150,-110 104,-52 50,-16 0,-4 -50,-16 -104,-54 -150,-110', { w: [3, 8], rough: 0.9, step: 6 });
    M.cowlSh = all(['-150,-176! -118,-120 -70,-60 -20,-30 0,-28! 0,-64 -40,-92 -80,-150 -110,-190!', '190,-190! 150,-120 104,-60 50,-26 0,-14 0,-40! 50,-60 90,-110 120,-180!'], blot, E);
    M.print = bake((c) => { [['MORNING', -44, 62], ['PERSON', 21, 66]].forEach(([q, y, z]) => { c.font = `${z}px Display`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; let x = 0; const ws = [...q].map((ch) => c.measureText(ch).width + 3), all0 = ws.reduce((a, b) => a + b, 0); x = -all0 / 2; [...q].forEach((ch, i) => { const cx = x + ws[i] / 2, u = cx / 200; x += ws[i]; at(c, cx, y + u * u * 22, u * 0.22, 1, () => { c.lineWidth = 11; c.strokeStyle = C.ink; c.strokeText(ch, 0, 0); c.fillStyle = C.pale; c.fillText(ch, 0, 0); }); }); }); }, [-230, -80, 230, 100], { still: true });
    // the wave that comes after a mountain. Hair, really
    M.wave = form('62,98! 108,112 150,100 188,60 208,4 208,-54 190,-108 150,-148 94,-170 28,-178 -40,-175 -104,-162 -160,-136 -204,-96 -222,-56! -200,-66 -184,-84 -160,-96 -134,-106 -108,-114 -80,-116! -96,-70 -90,20! 0,60!', { w: [2, 5], rough: 1, step: 6 });
    M.flow = all(['128,100,1 174,46,9 185,-28,12 165,-92,13 112,-136,13 36,-156,12 -42,-153,10 -114,-132,8 -172,-98,4 -208,-66,.8', '104,94,1 146,34,8 156,-28,11 138,-80,12 92,-119,12 28,-134,10 -36,-132,8 -98,-118,6 -140,-104,1', '90,78,1 122,24,6 130,-28,9 114,-72,10 77,-101,10 22,-115,8 -30,-114,6 -70,-110,1'], brush, { rough: 0.9, step: 6 });
    M.flow2 = all(['148,98,.6 188,38,3 197,-34,4 177,-100,4.4 122,-146,4.6 40,-167,4.6 -46,-164,4 -124,-142,3 -192,-100,.6', '118,98,.6 160,40,3 170,-28,4 151,-87,4.4 102,-128,4.4 32,-145,4 -40,-143,3 -110,-124,2 -156,-102,.6'], brush, { rough: 0.7, step: 6 });
    M.scalp = blot('60,98! 110,96 140,60 150,-10 134,-74 90,-118 30,-138 -24,-138 -72,-120 -100,-84 -108,-40 -105,14! -88,24! 0,60!', { rough: 0.8, step: 6 });
    // the crest: big, small, small, big, as Hokusai would have it if he had had dandruff. Never five of a size: that would be a hand
    M.foam = form('-226,-58 -214,-82! -205,-75 -197,-95! -188,-87 -178,-104! -169,-95 -158,-114! -148,-104 -137,-120! -127,-110 -114,-125! -104,-116 -92,-126! -84,-119 -74,-124! -75,-108 -83,-92! -88,-101 -90,-107! -93,-88 -103,-70! -104,-86 -103,-99! -109,-88 -117,-81! -117,-91 -114,-101! -121,-74 -140,-40! -136,-64 -132,-89! -139,-77 -147,-69! -146,-79 -142,-89! -151,-67 -166,-50! -162,-65 -157,-81! -164,-71 -172,-63! -171,-71 -166,-81! -177,-48 -203,-12! -196,-40 -187,-65! -195,-55 -204,-48! -202,-56 -196,-66! -208,-46 -224,-32! -219,-45 -211,-59! -224,-38 -256,-12! -242,-36!', { w: [2, 4.8], shade: 0.8, rough: 0.5, step: 4 });
    M.foamLn = all(['-184,-88,.6 -180,-72,3 -188,-48,.6', '-140,-104,.6 -133,-86,3 -137,-62,.6', '-106,-112,.6 -100,-98,2.4 -102,-84,.6', '-214,-70,.6 -218,-54,2.6 -232,-32,.6', '-162,-100,.6 -157,-88,2.4 -160,-72,.6'], brush, { rough: 0.4 });
    M.spray = [[-268, -36, 4.6], [-254, 8, 3], [-228, 0, 4.4], [-278, -10, 2.6], [-206, 14, 3], [-182, -10, 2.4], [-160, -20, 3.8], [-218, 26, 2.2], [-136, -14, 2.2], [-116, -50, 2.6], [-238, 26, 3.4]];
    // a long face. The jaw goes down with the mouth
    M.face = form('-18,-114 -60,-102 -86,-68 -95,-20 -94,28 -85,68 -62,101 -26,122 10,125 46,111 74,78 88,34 92,-16 84,-68 58,-100 22,-114', { w: [1.8, 5.5], shade: 0.6, rough: 0.6 });
    M.half = blot('30,-140! 8,-108 22,-78! 0,-50 12,-22! -4,4 10,30! 2,52 16,76! 4,100 14,150! 150,150! 150,-140!', { rough: 0.8 });
    M.halfFe = merge(feather('8,-108 20,-80 0,-50 10,-24', { n: 11, len: [8, 24], w: 6, dir: Math.PI }), feather('10,34 2,52 14,76 4,104', { n: 10, len: [8, 22], w: 6, dir: Math.PI }));
    M.ear = form('-88,-6! -100,-26 -118,-26 -126,-6 -120,18 -106,36 -90,34!', { w: [1.8, 5], shade: 2.4, rough: 0.5 }); M.earLn = brush('-98,-10,.8 -108,-16,3.2 -115,-2,3 -109,16,2.6 -100,24,.8', { rough: 0.3 });
    M.nose = form('-10,-18 -14,8 -34,28 -42,46 -34,62 -14,66 4,62 20,66 34,56 32,40 14,24 8,-18', { w: [1.6, 5], shade: 0.8, rough: 0.5 }); M.noseSh = blot('4,-40! 0,-10! 8,16 -4,34 4,48 -6,58! -30,58 -44,54! -40,80! 60,80! 60,-40!', { rough: 0.6 }); M.nostril = brush('-28,58,.6 -20,54,3.4 -12,60,.8', { rough: 0.3 });
    // what a keyboard leaves
    M.marks = merge(...[0, 1, 2, 3].flatMap((j) => [0, 1, 2].filter((i) => !(i === 1 && j === 1)).map((i) => { const x = -91 + i * 21 + j * 7.4, y = 31 + j * 18 + i * 3 - i * i * 1.2, w0 = 16 - j * 0.5, h = 13; return blot(`${x + 2.6},${y}! ${x + w0 - 2.6},${y - 0.6}! ${x + w0},${y + 2}! ${x + w0 + 0.6},${y + h - 2}! ${x + w0 - 2},${y + h + 0.6}! ${x + 3},${y + h + 0.6}! ${x + 0.8},${y + h - 2}! ${x},${y + 2.6}!`, { rough: 0.15, step: 3 }); })));
    M.lid = form('-76,0 -66,-20 -44,-28 -22,-20 -12,2 -26,16 -46,21 -66,15', { w: [1.4, 4], shade: 1.5, rough: 0.5 });
    M.lines = all(['-74,29,.6 -48,40,4 -20,30,.6'], brush, { rough: 0.4 });
  }
  /* wide open, and it has been a long night. o: lid 0..1 from above, iris, wide, wince */
  function glare(g, x, y, r0, look, o = {}) {
    if (r0 < 2) return; const r = r0 * (1 + 0.5 * (o.wide || 0)), lid = clamp(o.lid || 0);
    if (o.wince > 0.5) { for (const [w, c] of [[19, C.hot], [9.5, C.pale]]) line(g, [[x + r * 0.95, y - r * 0.5, w * 0.2], [x + r * 0.1, y - 5, w], [x - r * 0.62, y + 3, w * 1.05, 1], [x + r * 0.06, y + 9, w * 0.9], [x + r * 0.9, y + r * 0.48, w * 0.2]], c); return; }
    const rim = lerp(8.6, 6, smooth(0.8, 1, lid));
    dot(g, x, y, r + rim, r + rim, C.hot); dot(g, x, y, r + rim * 0.46, r + rim * 0.46, C.ink); dot(g, x, y, r, r, C.pale);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
    for (const [a, l] of [[0.5, 0.5], [1.2, 0.36], [2.3, 0.44], [3.5, 0.5], [4.4, 0.34], [5.6, 0.46]]) { const c = Math.cos(a), d = Math.sin(a), p = (k, j) => [x + c * r * k - d * j, y + d * r * k + c * j]; line(g, [[...p(1, 0), 3.6], [...p(1 - l * 0.5, 4), 2.2], [...p(1 - l, -2), 0.5]], C.hot); line(g, [[...p(1 - l * 0.5, 4), 1.8], [...p(1 - l * 0.9, 9), 0.5]], C.hot); }
    const px = x + look.x * r * 0.54, py = y + look.y * r * 0.54, i = r * 0.42 * lerp(0.62, 1, clamp(o.iris === undefined ? 1 : o.iris)), q = r * 0.15 * lerp(0.55, 1, clamp(o.iris === undefined ? 1 : o.iris)); dot(g, px, py, i + 2.8, i + 2.8, C.ink); dot(g, px, py, i, i, C.accent); dot(g, px, py, q, q, C.ink); dot(g, px - i * 0.42, py - i * 0.44, i * 0.2, i * 0.2, C.pale);
    if (lid > 0.02) {                                                   // a blue lid that has not been used much lately. h: how far it is down in the middle
      const e = Math.min(1, lid * 1.02), h = y - r * 1.04 + r * 1.62 * e, bend = lerp(-0.2, 0.42, e) * r; g.fillStyle = C.deep; g.beginPath(); g.moveTo(x - r * 1.2, y - r * 1.3); g.lineTo(x + r * 1.2, y - r * 1.3); g.lineTo(x + r * 1.2, h - bend); g.quadraticCurveTo(x, h + bend, x - r * 1.2, h - bend); g.fill();
      if (e > 0.96) { g.beginPath(); g.moveTo(x - r * 1.2, h - bend); g.quadraticCurveTo(x, h + bend, x + r * 1.2, h - bend); g.lineTo(x + r * 1.2, y + r * 1.3); g.lineTo(x - r * 1.2, y + r * 1.3); g.closePath(); g.fillStyle = C.ink; g.fill(); }
      if (e > 0.2) line(g, [[x - r * 0.7, h - bend - r * 0.34 * e, 0.6], [x, h - r * 0.42 * e, 3], [x + r * 0.7, h - bend - r * 0.34 * e, 0.6]], C.ink); if (e > 0.5) line(g, [[x - r * 0.66, y - r * 0.44, 0.6], [x - r * 0.34, y - r * 0.74, 5], [x + r * 0.06, y - r * 0.84, 0.8]], C.pale);
      line(g, [[x - r * 1.1, h - bend * 0.8, 4], [x, h, 8], [x + r * 1.1, h - bend * 0.8, 4]], C.ink);
    }
    g.restore(); ring(g, x, y, r);
    if (lid > 0.96) for (const [u, v] of [[-0.62, 0.52], [-0.22, 0.72], [0.22, 0.74], [0.62, 0.54]]) line(g, [[x + u * r, y + v * r, 5], [x + u * r * 1.32, y + v * r + r * 0.42, 0.8]], C.pale);
  }
  /* the one that is not up yet. k 0 shut .. 1 open: it is stuck, and it comes off in strings */
  function sleepy(g, k, look, iris, wide, t) {
    if (k < 0.05) { M.lid.draw(g, C.pale, C.ink); { const run = clamp(Math.sin(t * 0.9) * 3 - 1.2), x = -45 + run * 9 * Math.sin(t * 11), y = -4 + run * 3 * Math.sin(t * 7.3); if (run > 0.06) line(g, [[x - 11, y - 4, 0.6], [x - 1, y - 11, 2.8 * run], [x + 10, y - 5, 0.6]], C.ink); } line(g, [[-82, 0, 1], [-68, 14, 7], [-46, 20, 9], [-24, 14, 7], [-10, 0, 1]], C.ink); M.lines.fill(g, C.ink); dot(g, -13, 9, 3.4, 3, C.ink); dot(g, -13, 9, 2, 1.7, C.accent); return; }
    const x = -45, y = 0, r = 31 * (0.8 + 0.2 * clamp(k)) * (1 + 0.3 * wide); dot(g, x, y, r + 7.5, r + 7, C.hot); dot(g, x, y, r + 4, r + 4, C.ink); dot(g, x, y, r, r, C.pale); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
    for (const [a, l] of [[0.2, 0.4], [1.4, 0.3], [2.6, 0.46], [3.9, 0.34], [5.2, 0.4]]) { const c = Math.cos(a), d = Math.sin(a), p = (u, j) => [x + c * r * u - d * j, y + d * r * u + c * j]; line(g, [[...p(1, 0), 3.4], [...p(1 - l * 0.5, 3), 2], [...p(1 - l, -2), 0.5]], C.hot); }
    const px = x + look.x * r * 0.52, py = y + look.y * r * 0.52, i = r * 0.4 * lerp(0.62, 1, iris); dot(g, px, py, i + 2.6, i + 2.6, C.ink); dot(g, px, py, i, i, C.accent); dot(g, px, py, i * 0.34, i * 0.34, C.ink); dot(g, px - i * 0.42, py - i * 0.44, i * 0.2, i * 0.2, C.pale);
    if (k < 1) { const h = lerp(y + r * 0.7, y - r - 6, k); g.fillStyle = C.pale; g.beginPath(); g.moveTo(x - r * 1.3, y - r * 1.4); g.lineTo(x + r * 1.3, y - r * 1.4); g.lineTo(x + r * 1.3, h - 6); g.quadraticCurveTo(x, h + r * 0.3, x - r * 1.3, h - 6); g.fill(); line(g, [[x - r * 1.1, h - 4, 3], [x, h + r * 0.13, 8], [x + r * 1.1, h - 4, 3]], C.ink); if (k > 0.1 && k < 0.96) for (const u of [-0.5, -0.05, 0.42]) { const x0 = x + u * r, y1 = y + Math.sqrt(1 - u * u) * r; line(g, [[x0, h, 4.4], [x0 + 1.4, (h + y1) / 2, 2 * (1 - k) + 0.8], [x0, y1, 4.4]], C.accent); } }
    g.restore(); ring(g, x, y, r);
  }

  /* his hand types without him: sixteen letters, a rest, sixteen letters. The wall behind him says the same (see classroom) */
  const typing = (t) => ((t * (both(t) > 0.6 ? 14 : 7)) % 26 < 16.4 ? 1 : 0);
  /* nine seconds of the fly: about, about, down on to the open eye, across it, off. down 0..1 it sits there, x -1..1 where */
  function visit(t) { const k = ((t % 9.6) + 9.6) % 9.6; return { near: smooth(3, 3.7, k) * (1 - smooth(7.5, 7.7, k)), down: k > 3.8 && k < 7.5 ? 1 : 0, x: track(k, [[3.8, -0.62], [4.6, -0.5], [5.1, -0.1], [5.9, -0.06], [6.3, 0.34], [7, 0.4], [7.4, 0.62]]) }; }
  function awake(g, t, s, w0) {
    s = acting(w0, s); const w = s.calm ? 99 : w0, jig = s.calm ? 0 : 1, blow = s.hurt * s.hurt, rest = M.rest(t, QUIET[s.mood] && w > W.done ? 1 : 0), idle = s.mood === 'idle' ? rest : 0, load = (s.load || 0) * rest, l3 = smooth(0.1, 0.4, load), l6 = smooth(0.42, 0.7, load), l9 = smooth(0.7, 1, load);
    let p = M.pose(s, t);
    if (load > 0.01) { const j = Math.sin(t * 34) * 1.3 * l9 * jig, peek = l3 * ((t * 0.9) % 1 < lerp(0.3, 0.75, load) ? 1 : 0); p = F.mix(p, { x: p.x + 14 * l9 + j, y: p.y - 12 * l9, turn: p.turn + 0.09 * l9, size: p.size * (1 - 0.05 * l9), wide: Math.max(p.wide, 0.16 * l6), iris: lerp(p.iris, 0.62, l6), lid: p.lid * (1 - l6), lead: [lerp(p.lead[0], 0.05, peek), lerp(p.lead[1], 1, peek), Math.max(p.lead[2], peek)], brow: [p.brow[0] + 6 * l9, p.brow[1] + 14 * l6], ang: [p.ang[0], lerp(p.ang[1], -0.5, l6)], mouth: { ...p.mouth, w: lerp(p.mouth.w, 30, l6), l: lerp(p.mouth.l, 9, l6), r: lerp(p.mouth.r, 9, l6), open: Math.max(p.mouth.open, 11 * l9), low: Math.max(p.mouth.low, l9), sag: 0 }, sweat: Math.max(p.sweat, l6), wave: p.wave + 0.2 * l9, bubble: p.bubble * (1 - l6), type: Math.min(p.type, 1 - l9), hand: [lerp(p.hand[0], 142 + j, l9), lerp(p.hand[1], -12, l9)], wrist: lerp(p.wrist, -0.5, l9), fingers: F.mix(p.fingers, F.hand.fist, l9), elbow: [lerp(p.elbow[0], 250, l9), lerp(p.elbow[1], 44, l9)], grip: Math.max(p.grip, l9) }, 1); }
    // ---- the other eye. From now on there is no half of him left that you could wait for
    const u2 = both(t), E = peel(s.calm && u2 >= 0 ? 9 : u2), full = smooth(0.5, 0.75, u2); if (E > 0) {
      const m = s.mood, plain = m !== 'dread' && m !== 'dying' && m !== 'hurt', pull = u2 < 0.6 ? 1 : Math.exp(-(u2 - 0.6) * 5), calmly = m === 'idle' ? full : 0;
      p = F.mix(p, { two: plain ? Math.max(p.two, E) : m === 'hurt' ? 1.12 * full : (1 - p.lid) * full, lid: m === 'roar' ? p.lid * (1 - full) : p.lid, wide: p.wide + (plain ? 0.14 * full : 0), iris: plain ? p.iris * (1 - 0.3 * full) : p.iris, bubble: 0, drool: p.drool * (1 - full), size: p.size * (1 + 0.05 * full + 0.03 * pull * full), y: p.y + 6 * full, brow: [p.brow[0] + (plain ? 13 : m === 'hurt' ? 26 : 0) * full, p.brow[1] + (plain ? 5 * full : 0)], wave: p.wave + 0.22 * full + 0.6 * pull * full, wild: Math.max(p.wild, 0.12 * full, pull * full), pry: p.pry * (1 - full), grip: Math.max(p.grip, 0.85 * full), mouth: { ...p.mouth, open: lerp(p.mouth.open, 9, calmly), low: Math.max(p.mouth.low, calmly), l: lerp(p.mouth.l, 2, calmly), sag: p.mouth.sag * (1 - full) } }, 1);
    }
    // ---- the part where he sits up, and up, and up
    const wy = track(w, [[W.lift, 72], [0.5, -10, 1], [0.6, 4], [W.gone, -430], [W.back, -430], [W.land, 42], [W.land + 0.05, 42], [W.land + 0.17, -9], [W.land + 0.32, 0]]), wx = track(w, [[W.lift, -44], [0.5, 0, 1]]), wr = track(w, [[W.lift, -0.96], [0.5, 0.1, 1], [0.62, 0.02], [W.gone, 0], [W.back, 0.34], [W.land, -0.11], [W.land + 0.05, -0.11], [W.land + 0.19, 0.035], [W.land + 0.34, 0]]), wz = track(w, [[W.lift, 0.94], [0.5, 1, 1], [W.gone, 1], [W.back, 1.5], [W.land, 1.17], [W.land + 0.05, 1.17], [W.land + 0.19, 0.98], [W.land + 0.34, 1]]), by = track(w, [[W.lift, 240], [0.52, 30, 1], [0.62, 36], [W.gone, -196], [W.back, -204], [W.land, 22], [W.land + 0.05, 22], [W.land + 0.2, -4], [W.land + 0.36, 0]]);
    const V = idle * visit(t).down, fv = visit(t), br = Math.sin(t * 0.9), night = breathe(t, s), key = w < W.peel ? 0 : w < 1.04 ? (w - W.peel) / 0.38 : 1;
    const size = 1.06 * p.size * wz * (1 + V * 0.05 - blow * 0.04), hx = 6 + p.x + wx + noise1(t * 34, 2) * 10 * blow * jig + Math.sin(t * 0.42) * 3 * rest, hy = -168 + p.y + wy - br * 2 - s.beat * 3 - 5 * blow, turn = -0.05 + p.turn + wr + Math.sin(t * 0.55) * 0.018 * rest + V * 0.05, ct = Math.cos(turn), st = Math.sin(turn), out = (x, y) => [hx + (x * ct - y * st) * size, hy + (x * st + y * ct) * size];
    g.save(); g.beginPath(); g.rect(-560, -620, 1120, 626); g.clip(); if (p.sink) g.translate(0, p.sink);
    if (w < 0.54) { const k = clamp((w - W.lift) / 0.17), fall = (x, y, o) => { o[0] = x + (x - 100) * 0.3 * k; o[1] = y * (1 - inCubic(k) * 0.96); }; Z.hill.draw(g, C.deep, C.ink, fall); Z.snow.draw(g, C.pale, C.ink, fall); }
    if (w < 0.95) { const k = (w - W.lift) / 0.56; dust(g, -196, -150, 96, k, 3, -0.3); dust(g, 214, -170, 110, clamp(k * 1.12 - 0.05), 23, -0.3); dust(g, 40, -268, 96, clamp(k * 1.05), 31, -0.2); }       // what was the snow, behind him
    // ---- the mountain stands up
    const slow = M.heavy(t, p.y * 0.3), side = M.heavyX(t, p.x * 0.35); g.save(); g.translate(side, br * -3 + by + slow); M.body.draw(g, C.deep, C.ink); M.body.within(g, () => { M.bodySh.fill(g, C.ink); if (wy > -160) { g.save(); g.translate(hx - 6, wy * 0.6); M.cast.fill(g, C.ink); g.restore(); } }); if (w > 0.6 && w < W.land + 0.1) at(g, 0, 78, 0, 1, () => M.print.draw(g)); M.cowl.draw(g, C.deep, C.ink); M.cowl.within(g, () => M.cowlSh.fill(g, C.ink));
    { const to = by + p.y, pull = clamp((M.swing(t, to) - to) * 0.004, -1.1, 1.1); for (const [x, y, l, d] of [[-50, -62, 96, 1], [54, -66, 66, 0.8]]) at(g, x, y, pull * d * Math.sign(x) + Math.sin(t * 1.3 + x) * 0.05, 1, () => { for (const [e, c] of [[8.6, C.ink], [3.8, C.pale]]) line(g, [[0, -8, e], [3 * d, l * 0.5, e * 1.1], [0, l, e]], c); dot(g, 0, l + 3, 7.6, 9.6, C.ink); dot(g, 0, l + 3, 4, 6, C.pale); }); }       // the cords come after everything else
    g.restore();
    if (w < 0.72) { const k = (w - W.lift) / 0.34; dust(g, -170, -14, 54, k, 23, 0.1); dust(g, 176, -14, 60, clamp(k * 1.1 - 0.05), 31, 0.1); }
    if (key >= 1) { const u = (w - 1.04) / 0.2, h = u < 1 ? Math.sin(u * Math.PI) * 9 : 0; at(g, 0, -h - (w > W.land && w < W.land + 0.18 ? Math.sin((w - W.land) / 0.18 * Math.PI) * 6 : 0), 0, 1, () => Z.keys.draw(g)); if (w < 2.4) hail(g, w - 1.04, 60, -30, 5, 9, 0.9); }

    // ---- the head
    const late = M.lag(t, turn), roll = (p.wave + (late - turn) * 0.9 + (w < W.land + 0.6 ? track(w, [[W.lift, 0.6], [0.6, -0.4], [W.back, 0.9], [W.land, -0.75], [W.land + 0.2, 0.3], [W.land + 0.4, -0.08], [W.land + 0.55, 0]]) : 0)), wild = p.wild * jig, foot = [118, 62];
    const surf = (x, y, o) => { const dx = x - foot[0], dy = y - foot[1], r = Math.hypot(dx, dy), k = clamp((r - 40) / 330), a = (roll * 0.5 + Math.sin(t * 1.15 - k * 2.6) * 0.045 + wild * 0.1 * Math.sin(t * 27 - k * 7)) * k * k * 1.7, c = Math.cos(a), d = Math.sin(a), z = 1 + 0.012 * Math.sin(t * 0.9 - k * 3) * k; o[0] = foot[0] + (dx * c - dy * d) * z; o[1] = foot[1] + (dx * d + dy * c) * z; };
    const m = { ...p.mouth, t }; m.open = Math.max(0, m.open) + s.talk * 15 * Math.abs(Math.sin(t * 10)); const drop = Math.max(0, m.open - 8) * 0.86, jaw = (x, y, o) => { const k = smooth(34, 112, y); o[0] = x * (1 - drop * 0.0011 * k); o[1] = y + drop * k; };
    const see = M.look(s, t, hx, hy), L0 = w < W.yawn ? [0, 0.42, 1] : p.lead, eye = { x: lerp(lerp(see.x, L0[0], L0[2]), fv.x, V), y: lerp(lerp(see.y, L0[1], L0[2]), 0.1, V) }, shut = blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' ? 1 : 0;
    at(g, hx, hy, turn, size, () => {
      if (w < W.peel) at(g, 0, 0, -LIE, 0.94, () => { g.translate(-EYES[0], -EYES[1]); Z.keys.draw(g); });       // it has been there for so long that it comes along
      M.wave.draw(g, C.ink, C.ink, surf); M.flow.fill(g, C.deep, surf); M.flow2.fill(g, C.pale, surf); const q = [0, 0];
      const claws = (x, y, o) => { const k = clamp((y + 116 - (-80 - x) * 0.43) / 70), a = Math.sin(t * 1.6 + x * 0.045) * 7 + wild * 9 * Math.sin(t * 25 + x * 0.09); surf(x + a * k * k, y + k * (2.4 * Math.sin(t * 1.3 + x * 0.03) - roll * 10), o); }; M.foam.draw(g, C.pale, C.ink, claws); M.foamLn.fill(g, C.ink, claws);
      M.spray.forEach(([x, y, r], i) => { surf(x, y, q); const u = q[1] + Math.sin(t * 1.3 + i * 1.9) * 5, v = q[0] + Math.sin(t * 0.9 + i) * 4; dot(g, v, u, r + 2.8, r + 2.6, C.ink); dot(g, v, u, r, r * 0.94, C.pale); });
      M.scalp.fill(g, C.ink); M.ear.draw(g, C.pale, C.ink); M.earLn.fill(g, C.ink);
      M.face.draw(g, C.pale, C.ink, jaw); M.face.within(g, () => { M.marks.fill(g, C.hot, jaw); M.half.fill(g, C.deep, jaw); M.halfFe.fill(g, C.deep, jaw); }, jaw);
      { const u = s.mood === 'hurt' ? clamp(s.moodT / 0.6) : 1, h = Math.sin(u * Math.PI); at(g, -58 - h * 34, 61 + drop * 0.1 - h * 96, -0.14 - (1 - u) * 12.4 * (u < 1 ? 1 : 0), 1 + h * 0.3, () => cap(g, 'Z')); }       // it jumps, turns over twice and sticks again
      // eyes: one that has not blinked yet, one that has not started
      const nose = p.cross; sleepy(g, p.two, { x: lerp(eye.x, 0.95, nose), y: lerp(eye.y, 0.45, nose) }, p.iris, p.wide, t); glare(g, 52, -6, 35, { x: lerp(eye.x, -0.95, nose), y: lerp(eye.y, 0.45, nose) }, { lid: Math.max(p.lid, shut), wide: p.wide + V * 0.06 + (w < W.yawn ? 0.14 : 0), iris: p.iris, wince: p.wince });
      if (full > 0.1) { const z = full * (0.8 + 0.2 * Math.sin(t * 7)); for (const q of [[[-74, -70, 0.6], [-62, -78, 4], [-52, -70, 3.4], [-42, -80, 0.6]], [[-62, -78, 3], [-66, -92, 0.6]], [[-52, -70, 2.6], [-50, -58, 0.6]]]) line(g, q.map((c) => [c[0], c[1], c[2] * z]), C.hot); }        // now everybody has a headache
      const b = p.brow, e = p.ang; line(g, [[-80, -39 - b[0] * 0.8 - e[0] * 8, 1], [-55, -46 - b[0], 9], [-22, -36 - b[0] * 0.9 + e[0] * 13, 3]], C.ink); line(g, [[21, -60 - b[1] * 0.9 + e[1] * 13, 2.4], [52, -74 - b[1], 8.4], [90, -57 - b[1] * 0.8 - e[1] * 9, 1.4]], C.ink);
      M.nose.draw(g, C.pale, C.ink); M.nose.within(g, () => M.noseSh.fill(g, C.ink)); M.nostril.fill(g, C.ink);
      g.save(); g.translate(0, 92); if (m.open < 4) { const mid = (m.l + m.r) * 0.32 - 2, W2 = m.w; line(g, [[-W2 - 5, m.l + 7, 1], [-W2, m.l, 5], [-W2 * 0.4, lerp(m.l, mid, 0.7), 6.4], [9, mid, 6]], C.ink); line(g, [[5, mid, 1.4], [W2 * 0.45, lerp(mid, m.r, 0.5), 5.4], [W2, m.r, 4.6], [W2 + 6, m.r + (m.r < -4 ? -6 : 2), 1]], C.ink); } else gob(g, m); g.restore();
      // the sleeping half goes on doing what it did
      if (p.drool > 0.05 && w > W.land) { const x = -m.w + 3, y = 92 + m.l + 2 + drop * 0.3, sw = Math.sin(t * 1.3) * 5 + (late - turn) * 60, l = (44 + 10 * Math.sin(t * 0.7)) * p.drool; for (const [z, c] of [[7, C.ink], [0, C.accent]]) line(g, [[x, y, 6 * p.drool + z], [x + sw * 0.3 - 1, y + l * 0.45, 3 + z], [x + sw * 0.7, y + l * 0.84, 4 + z], [x + sw, y + l, 9 * p.drool + z]], c); dot(g, x + sw, y + l + 1, 5.4 * p.drool, 6 * p.drool, C.accent); dot(g, x + sw - 1.6, y + l - 1, 1.5, 2, C.pale); }
      const nb = (4 + 11 * (1 - clamp(night.v, 0, 1))) * p.bubble * (w > W.done ? 1 : 0); if (nb > 3) bubble(g, -30 - nb * 0.75, 62 + nb * 0.5, nb);
      if (p.sweat > 0.15) for (let i = 0; i < 4; i++) { const u = (t * 1.1 + i * 0.27) % 1, right = i % 2; F.drop(g, right ? 74 + u * 26 : -84 - u * 18, -66 + i * 7 + u * u * 96, (8 - i * 0.7) * p.sweat * Math.min(1, u * 6) * (1 - u * 0.4), right ? 1.1 : 2.04, C.accent, C.ink); }
      if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-45, 0, 27], [52, -6, 31]], mouth: [0, 90 + (m.o > 0.5 ? 0 : -2), Math.max(28, m.w)], chin: [4, 122 + drop], brow: [0, -72, 58], top: [-4, -112, 70, 56], k: 1.16, own: PEN[full > 0.3 ? 2 : 1] });
    });
    // ---- hands. One at a time comes and goes
    const T = clamp(p.type), P = clamp(p.pry), late1 = w < W.done ? 1 - smooth(W.eye + 0.04, W.done, w) : 0; if (T > 0.5 && w > W.eye) { const y = (1 - (T - 0.5) * 2) * 120 + late1 * 120 + Math.max(0, p.over) * 700, live = typing(t) * (1 - V) * (idle > 0.5 ? 1 : 0) * (1 - l3 * 0.6) * jig; at(g, 178 + Math.sin(Math.floor(t * 3.4) * 2.1) * 9 * live, -23 + y, 0.05, -0.86, () => paw(g, t, { grip: 0.42, shadow: 0, lift: (i) => (live ? Math.max(0, Math.sin(t * 21 + i * 2.3 + Math.floor(t * 7) * 1.9)) * 0.9 : i === 3 ? 0.5 * Math.max(0, Math.sin(t * 2.2)) * V : 0) }), 0.86); }
    if (T < 0.5 && p.hand[1] < 44 && p.over <= 0.04 && w > W.land) { const [x, y0] = p.hand, y = y0 + (1 - clamp((0.5 - T) * 2)) * 190; sleeve(g, x, y, p.wrist, [p.elbow[0], p.elbow[1] + y - y0]); if (l9 > 0.5) { const c = [84, -58]; line(g, [[c[0], c[1], 9], [lerp(c[0], x, 0.6), lerp(c[1], y, 0.5) + 10, 9], [x - 34, y - 34, 8]], C.ink); line(g, [[c[0], c[1], 3.6], [lerp(c[0], x, 0.6), lerp(c[1], y, 0.5) + 10, 4], [x - 34, y - 34, 3.6]], C.pale); } at(g, x, y, p.wrist, 1.08, () => bones(g, p.fingers, { back: p.back > 0.5 })); }
    if (P > 0.5) { const k = (P - 0.5) * 2, e = out(-45, 0), z = 1.02, r = 34 * size * lerp(0.62, 1, p.two), x = e[0] - 86 * z - 4, y = e[1] - r + 112 * z + (1 - outCubic(k)) * 210; sleeve(g, x, y, 0.54, [-262, 0 + (1 - k) * 120], -1); at(g, x, y, 0.54 + 0.012 * Math.sin(t * 39) * jig, -z, () => bones(g, F.mix(PRY, { thumb: lerp(-0.5, -0.72, clamp(p.two)) }, 1), { back: true }), z); }
    // ---- what he says when he is asleep
    if (p.fake > 0.3) { const k = outBack(clamp(p.fake * 1.4 - 0.4)); at(g, -150, -262, -0.06 + Math.sin(t * 31) * 0.012 * jig, k, () => { for (const [e, col] of [[5, C.ink], [0, C.pale]]) { g.beginPath(); g.ellipse(0, 0, 66 + e, 38 + e, 0, 0, TAU); g.fillStyle = col; g.fill(); shapeOf(g, [[20 - e, 26], [44 + e, 24], [62 + e * 1.4, 66 + e * 1.6]], col); } say(g, 'zzz', 0, -3, 50, 0, C.ink); }); }
    if (key > 0 && key < 1) { const u = key, a = out(-70, 90); at(g, lerp(a[0] + 40, 0, u), lerp(-210, 0, u * u), (1 - u) * 1.1, 1, () => Z.keys.draw(g)); }
    // ---- the fly. It has seen all of this
    { const scare = w < W.land + 0.4 ? 1 : Math.max(p.scare, 0), e = out(52 + fv.x * 30, -8 - 2 * Math.abs(fv.x)), a = t * 0.9, home = [-150 + 70 * Math.sin(a * 1.3) + 40 * Math.sin(a * 3.1), -250 + 40 * Math.cos(a * 1.7) + 18 * Math.sin(a * 4.3)], fake = p.fake > 0.5 ? 1 : 0, k = fake || fv.near * idle; if (fake) { e[0] = -168; e[1] = -309; } if (nap.t - seen.t < 0.3 && w < W.lift + 0.1) M.pilot(t - 0.001, seen.x, seen.y, 0); const fl = M.pilot(t, lerp(home[0], e[0], k), lerp(home[1], e[1], k), fake ? 0 : scare * 0.9 + (1 - k) * 0.12, 70); bug(g, t, fl.x, fl.y, V > 0.5 ? 1.45 + 0.08 * Math.sin(t * 9) : fl.a, V > 0.5 ? 0 : 1, 1.1); }
    g.restore();
  }

  /* ================================================================ who is on */
  function student(g, t, s) { const w = up(t, s), f = fell(w, s); if (lying(w, s)) asleep(g, t, s, w, f); else awake(g, t, s, w); }

  /* the hand that comes down flat on your page: on what he takes for the alarm. Halfway between there and gone it is up in the air, it does not slide over the paper */
  function slap(g, t, p, mt) {
    const o = clamp(p.over), x = p.hand[0], y = p.hand[1] - 4 * o * (1 - o) * 80; if (o === 1 && mt > 0.29 && mt < 0.62) { const k = clamp((mt - 0.29) / 0.33); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.04 + 0.92 * i / 8), c = Math.cos(a), d = -Math.sin(a), r0 = 84 + 60 * k, r1 = r0 + 58 * (1 - k); line(g, [[x - 74 + c * r0 * 1.15, y + 34 + d * r0 * 0.62, 0.6], [x - 74 + c * (r0 + r1) * 0.575, y + 34 + d * (r0 + r1) * 0.31, 11 * (1 - k)], [x - 74 + c * r1 * 1.15, y + 34 + d * r1 * 0.62, 0.6]], C.ink); } }
    sleeve(g, x, y, p.wrist, p.elbow); at(g, x, y, p.wrist, -1.14, () => bones(g, p.fingers, { back: true, shade: false }), 1.14);
  }
  function studentHand(g, t, s) {
    const w = up(t, s), f = fell(w, s), q = corner(112, -4), jig = s.calm ? 0 : 1;
    if (lying(w, s)) {
      const wake = f < 0 && w >= 0; if (wake) s = { ...s, mood: 'idle', moodT: w, load: 0 }; const p = Z.pose(f >= 0 ? { ...s, mood: 'slump', moodT: f } : s, t), k = t % 7.9, load = QUIET[s.mood] ? smooth(0.7, 1, s.load || 0) : 0, lift = Math.max(s.lift, wake ? smooth(W.lift - 0.09, W.lift, w) : 0), u = smooth(0, 1, lift);
      const runs = (i) => Math.max(p.twitch * Math.max(0, Math.sin(t * 9.5 - i * 1.1)), !wake && s.mood === 'idle' && k > 5 && k < 5.9 && i > 1 ? Math.max(0, Math.sin((k - 5) * 14 - (3 - i) * 0.7)) : 0, clamp(lift * 2.4 - (3 - i) * 0.16)) * jig;
      if (u < 0.985 && p.drag < 0.98) { const d = p.drag * p.drag, v = wake ? 0 : breathe(t, s).v * p.snore, hop = (f >= 0 ? Math.exp(-f * 7) * Math.abs(Math.sin(f * 19)) : s.hurt * s.hurt) * 15 * jig; at(g, q.x - u * 190 - d * 330 - v, q.y - u * 250 - Math.sin(u * Math.PI) * 26 + d * 10 - v * 1.8 - hop, -0.5 * u - d * 0.1 + v * 0.008 - hop * 0.004, 0.88, () => paw(g, t, { grip: Math.max(p.dig * 0.8 + s.hurt * 0.3, load), lift: runs, shadow: 1 - u * 3 })); }
      if (p.over > 0.04) slap(g, t, p, s.moodT); return;
    }
    s = acting(w, s); const p = M.pose(s, t), away = s.calm ? 0 : w < W.land - 0.07 ? 1 : 1 - inCubic(clamp((w - W.land + 0.07) / 0.09)), lift = Math.max(s.lift, clamp(p.pry * (1 - smooth(0.5, 0.75, both(t))) * 2), away, s.mood === 'dying' ? smooth(0.6, 0.9, s.moodT) : 0), u = smooth(0, 1, lift), l9 = QUIET[s.mood] ? smooth(0.7, 1, s.load || 0) : 0, land = w - W.land, slam = land > 0 && land < 0.4 && !s.calm ? Math.exp(-land * 9) : 0;
    if (u < 0.985) at(g, q.x - u * 190, q.y - u * 250 - Math.sin(u * Math.PI) * 26 + slam * 6 - s.hurt * s.hurt * 9 * jig, -0.5 * u, 0.94 + slam * 0.08, () => paw(g, t, { grip: Math.max(p.grip, l9, slam), shadow: 1 - u * 3, lift: (i) => { const k = (t * 0.8 % 3.3) * 3.4 - (3 - i) * 0.6; return Math.max(s.mood === 'idle' && k > 0 && k < 1 && w > W.done ? Math.sin(k * Math.PI) * 0.8 * jig : 0, clamp(lift * 2.4 - (3 - i) * 0.16)); } }));
    if (slam > 0.05) for (let i = 0; i < 7; i++) { const a = Math.PI * (0.1 + 0.8 * i / 6), r = 70 + 90 * (1 - slam); line(g, [[q.x + 6 + Math.cos(a) * r, q.y - Math.sin(a) * r * 0.5, 0.6], [q.x + 6 + Math.cos(a) * (r + 22), q.y - Math.sin(a) * (r + 22) * 0.5, 9 * slam], [q.x + 6 + Math.cos(a) * (r + 52 * slam), q.y - Math.sin(a) * (r + 52 * slam) * 0.5, 0.6]], C.ink); }
    if (p.over > 0.04) slap(g, t, p, s.moodT);
  }

  /* ================================================================ PAGE  (page space)
     While he sleeps: Z's hover over the crossings, fewer the more noise you make, and a drop of drool grows down one of the lines between the squares
     until it reaches the eye that is drawn there. Then he is up, the Z's come down and the eye is open.
     Awake: as many small O's in the margin as he is going to write (plan.os, or three), and the eye looks at the squares in a.cells. Below half his health it has a brother.
     From a: x0 y0 size rows cols (where the lines are), seed (which crossings), cells, fired or stage 'fire' (he wakes now), plan.noise 0..1 if the rules have a number
     for it. Without one it is counted from his health: a quarter of it and he is awake. */
  let page = { n: -1, pops: [], t: -9, plan: null, fresh: false, born: 0, seen: -9 };
  /* an eye on a line of the grid. k size, open 0 shut .. 1, at what it looks */
  function peeper(g, X, y, k, open, at0) {
    if (open < 0.06) { for (const [e, c] of [[3.2, '#f7f1e3'], [0, C.ink]]) line(g, [[X - 14 * k, y - 2, 1 + e], [X, y + 6 * k, 4.6 * k + e], [X + 14 * k, y - 2, 1 + e]], c); for (const u of [-0.5, 0, 0.5]) line(g, [[X + u * 15 * k, y + (5 - Math.abs(u) * 3) * k, 2.4 * k], [X + u * 21 * k, y + (11 - Math.abs(u) * 4) * k, 0.6]], C.ink); return; }
    const d = Math.hypot(at0.x - X, at0.y - y) || 1, lx = (at0.x - X) / d, ly = (at0.y - y) / d, r = 11.5 * k * open;
    const o = clamp(open), R0 = 11.5 * k; for (const [e, c] of [[2.3 * k, C.ink], [0, C.accent]]) {                    // it is sitting in what fell on it
      g.fillStyle = c; g.beginPath(); g.ellipse(X + 1 * k, y + 5 * k, R0 * 1.62 * o + e, R0 * 1.16 * o + e, 0, 0, TAU); g.ellipse(X - 9 * k, y + 1 * k, R0 * 0.92 * o + e, R0 * 0.8 * o + e, 0, 0, TAU); g.ellipse(X + 12 * k, y + 2 * k, R0 * 0.7 * o + e, R0 * 0.6 * o + e, 0, 0, TAU); g.fill();
      line(g, [[X + 5 * k, y + 12 * k, (8 * k + e * 2) * o], [X + 5.4 * k, y + 21 * k, (4 * k + e * 2) * o], [X + 5 * k, y + 25 * k, (5 * k + e * 2) * o]], c); dot(g, X + 5 * k, y + 26 * k, (3.6 * k + e) * o, (4.2 * k + e) * o, c); for (const [a, b, q] of [[-20, 19, 2.6], [23, 17, 1.9]]) dot(g, X + a * k * o, y + b * k * o, q * k * o + e, q * k * o + e, c);
    }
    dot(g, X, y, r + 1.6 * k, r + 1.6 * k, C.ink); dot(g, X, y, r, r, C.pale); for (const b of [0.6, 2.4, 4]) line(g, [[X + Math.cos(b) * r, y + Math.sin(b) * r, 2.2 * k], [X + Math.cos(b + 0.2) * r * 0.6, y + Math.sin(b + 0.2) * r * 0.6, 0.5]], C.hot); dot(g, X + lx * r * 0.4, y + ly * r * 0.4, r * 0.4, r * 0.4, C.ink);
  }
  function twist(g, t, a) {
    if (a.x0 === undefined || a.cols < 2) return; const top = -Stage.view.pageH / 2, z = a.size, plan = a.plan || {}, own = plan.noise !== undefined ? plan.noise : a.noise, noise = clamp(own === undefined ? (1 - nap.hp) * 4 : own), w = nap.at !== null ? nap.t - nap.at : a.fired ? t - a.fired : a.stage === 'fire' ? 0.1 : -1;
    let line0 = 1; for (let i = 1; i < a.cols; i++) if (Math.abs(a.x0 + z * i - 44) < Math.abs(a.x0 + z * line0 - 44)) line0 = i; const X = a.x0 + z * line0; spill = Stage.pageToScene(X, top).x;
    const k = z / 84, end = a.y0 + z * 0.72, full = end - top - 17 * k, b = breathe(t, null);
    // ---- the eye it is falling towards, and later its brother on the next line. They look at the squares he is going to write on, one after the other
    const soon = a.cells && a.cells.length ? a.cells[Math.floor(t * 0.8) % a.cells.length] : { x: X + 90 * Math.sin(Math.floor(t * 0.7) * 2.4), y: 60 }; peeper(g, X, end, k, w < 0 ? 0 : outBack(clamp((w - 0.17) / 0.1)), soon);
    if (w >= 0) { const E = peel(both(nap.t)), X2 = X + z * (line0 + 1 < a.cols ? 1 : -1); if (E > 0.05 && a.cols > 2) peeper(g, X2, end, k, E, soon); }
    // ---- three marks on the way down
    if (w < 0.4) for (const u of [0.33, 0.66]) { const y = top + 12 * k + full * u; for (const d of [-1, 1]) line(g, [[X + d * 11 * k, y, 0.8], [X + d * 18 * k, y - 1, 2.8 * k], [X + d * 23 * k, y, 0.6]], C.ink); }
    // ---- the drop
    if (w < 0) {
      const tense = smooth(0.6, 1, noise), L = lerp(12 * k, full - 9 * k, noise) * (1 + 0.05 * Math.sin(t * 1.6)) + (1 - b.v) * 3 * k, sw = Math.sin(t * 1.1) * 1.6 + tense * Math.sin(t * 31) * 1.1, r = lerp(7.4, 9.6, noise) * k, y = top + 6 * k + L, neck = lerp(8, 3.2, noise) * k, sc = 1 / (Stage.pageToScene(1, 0).x - Stage.pageToScene(0, 0).x), hw = 14.2 * sc, rim = 3.7 * sc;      // hw: as wide as what comes over the edge up there
      const mid = lerp(r, neck * 0.5, smooth(0, 0.4, noise)), path = (e) => { const h = hw + (e ? rim : 0), y0 = top - 3.4 * sc; g.beginPath(); g.moveTo(X - h, y0); g.bezierCurveTo(X - h * 0.98, top + 7 * k, X - neck - e * 1.1, top + 10 * k, X + sw * 0.4 - mid - e, lerp(top, y, 0.6)); g.bezierCurveTo(X + sw * 0.8 - mid - e, lerp(top, y, 0.82), X + sw - r - e, y - r * 0.9, X + sw - r - e, y + r * 0.2); g.bezierCurveTo(X + sw - r - e, y + r * 1.5 + e, X + sw + r + e, y + r * 1.5 + e, X + sw + r + e, y + r * 0.2); g.bezierCurveTo(X + sw + r + e, y - r * 0.9, X + sw * 0.8 + mid + e, lerp(top, y, 0.82), X + sw * 0.4 + mid + e, lerp(top, y, 0.6)); g.bezierCurveTo(X + neck + e * 1.1, top + 10 * k, X + h * 0.98, top + 7 * k, X + h, y0); g.closePath(); };
      path(3.4 * k); g.fillStyle = C.ink; g.fill(); path(0); g.fillStyle = C.accent; g.fill(); line(g, [[X + sw - r * 0.55, y - r * 0.5, 0.6], [X + sw - r * 0.55, y + r * 0.2, r * 0.36], [X + sw - r * 0.2, y + r * 0.74, 0.6]], C.pale);
    } else if (w < 0.2) { const u = w / 0.2, y = lerp(top + 6 * k + full * 0.85, end - 6 * k, u * u); F.drop(g, X, y, 8 * k, Math.PI / 2, C.accent, C.ink); }
    // ---- and the Z's
    const spots = []; for (let r = 1; r < a.rows; r++) for (let c = 1; c < a.cols; c++) if (!(c === line0 && r === 1)) spots.push([a.x0 + z * c, a.y0 + z * r, (r * 7 + c * 13 + (a.seed || 0)) % 17]); if (!spots.length) spots.push([a.x0 + z * a.cols * 0.5, a.y0 + z * a.rows * 0.5, 0]); spots.sort((p, q) => p[2] - q[2]);
    const most = Math.min(spots.length, 5), n = w >= 0 ? 0 : Math.max(1, Math.ceil(most * (1 - noise * 0.92)));
    if (page.n >= 0 && n < page.n && w < 0 && t - page.t < 0.5) for (let i = n; i < page.n; i++) page.pops.push([i, t]); page.n = n; page.t = t; page.pops = page.pops.filter((q) => t - q[1] < 0.4 && t >= q[1]);
    for (const [i, t0] of page.pops) { const q = spots[i], u = (t - t0) / 0.4; if (q) { for (let j = 0; j < 6; j++) { const c = j / 6 * TAU + 0.5, d = z * (0.12 + 0.2 * outCubic(u)); line(g, [[q[0] + Math.cos(c) * d * 0.6, q[1] + Math.sin(c) * d * 0.6 - 8, 0.6], [q[0] + Math.cos(c) * d, q[1] + Math.sin(c) * d - 8, 5 * k * (1 - u)], [q[0] + Math.cos(c) * d * 1.4, q[1] + Math.sin(c) * d * 1.4 - 8, 0.5]], C.ink); } } }
    if (w < 0.75) for (let i = 0; i < (w >= 0 ? most : n); i++) {
      const q = spots[i], bob = Math.sin(t * 1.25 + i * 1.7), size = z * (0.215 + 0.035 * (i % 3)) * (1 + 0.08 * (1 - b.v)), fall = w < 0 ? 0 : clamp((w - 0.06 * i) / 0.16), up0 = lerp(11 + bob * 3.4, 0, fall * fall) * k, x = q[0] + Math.sin(t * 0.8 + i * 2.3) * 3 * (1 - fall); if (fall >= 1) { const u = clamp((w - 0.06 * i - 0.16) / 0.24); if (u < 1) for (let j = 0; j < 5; j++) { const c = -Math.PI * (0.1 + 0.8 * j / 4), d = z * 0.3 * u; at(g, q[0] + Math.cos(c) * d, q[1] + Math.sin(c) * d * 0.9 + z * 0.24 * u * u, j + u * 6, 1 - u, () => shapeOf(g, [[-6 * k, -4 * k], [7 * k, -5 * k], [2 * k, 6 * k]], C.ink)); } continue; }
      zed(g, x + up0 * 0.55, q[1] + up0 * 0.5, size * 0.94, 0.04 + bob * 0.06, C.deep, C.deep, 0); zed(g, x, q[1] - up0, size, 0.04 + bob * 0.08 + (noise > 0.6 ? Math.sin(t * 27 + i) * 0.05 : 0), C.accent, C.ink, 0.15);
    }
    // ---- once he is up: how many O's he is going to write this turn, in the margin. They come out one after the other, like something that is catching
    if (w > 0.8) {
      const fresh = page.plan !== a.plan; if (fresh && !page.fresh) page.born = page.plan && t - page.seen < 0.5 ? t : t - 9; page.fresh = fresh; page.plan = a.plan; page.seen = t; const os = clamp(plan.os || 3, 1, 5), right = Math.min(a.x0 + z * a.cols, 184) - 44;      // left of the page number
     
      for (let i = 0; i < os; i++) { const u = Math.min(t - page.born, w - 0.8) - i * 0.16, s1 = outBack(clamp(u / 0.2)); if (s1 < 0.05) continue; const bob = Math.sin(t * 2.1 - i * 0.9), x = right - (os - 1 - i) * 23, y = top + 19 + bob * 1.6, r = 7.4 * s1; for (const [lw, c] of [[9.6, C.ink], [4.8, C.hot]]) { g.lineWidth = lw * Math.min(1, s1); g.strokeStyle = c; g.beginPath(); g.ellipse(x, y, r * (1 + 0.05 * bob), r * (1 - 0.05 * bob), 0.2, 0, TAU); g.stroke(); } }
    }
  }

  /* ================================================================ */
  function build() { caps = { on: 0, done: 0 }; nap = { e: 0, t: -99, at: null, two: null, hp: 1 }; page = { n: -1, pops: [], t: -9, plan: null, fresh: false, born: 0, seen: -9 }; seen = { x: 0, y: -200, t: -9 }; spill = 52; L = {}; buildRoom(); buildSleeper(); buildAwake(); L.night.paint(); [...Z.sprites, ...M.sprites].forEach((q) => q.bake()); }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...Z.sprites, ...M.sprites].forEach((q) => q.free()); R = Z = M = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.moe = { solo: true, palette: C, build, free, classroom, student, studentHand, twist };
})(window.BT = window.BT || {});

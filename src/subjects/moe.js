/* TIC TAC GO: Detention. Moe, asleep since October. No boss half.

   Two of him. Asleep: a mountain that used to be a hoodie, with dust for snow and somebody's flag on it, and at its foot his face, flat on the desk.
   Awake: he sits up, and only one half of his face has noticed. From half health on so has the other.
     TOOLS    letters, dust, a mouth, a hand nobody has cut the nails of
     WAKING   the two seconds in between, on a clock of its own. The rules say when: a line of yours lights up, and he is up; he gets a page, and he goes back to sleep
     ROOM     a projector somebody has left on, and what is behind the screen. Two pictures: asleep, awake
     ASLEEP   poses, then parts, then draw. What he dreams hangs over him in a cloud: it is the only way to see what he thinks
     AWAKE    poses, then parts, then draw
   Never more than two hands: the one on the page is one of them, and when he needs it upstairs it leaves the page first. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, inCubic, outCubic, noise1, seed, merge, form, blot, brush, feather, hatch } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner } = F, Stage = BT.Stage;

  const PALETTE = { ink: '#0a0c14', deep: '#3c4a7a', hot: '#e0483e', accent: '#9ad1c0', pale: '#e8e6ef' }, INK = '#14100f', BONE = '#f3ecdc';
  /* Two pots of paint, as in the rooms next door: the whole fight is ink on bone, and what he is really made of comes back with the last blow (s.flood), all of it at once. C is the pot the brush is in right now, and everything that is
     painted asks it at that moment; what is painted ahead and kept says with dyed() which of the two it is.
     In ink his hoodie is black, and black in front of black needs a lit edge: nap is the fluff on it, edge its rim. The half of his face that is awake is black as well: what is drawn on it is drawn in bone (on) */
  const POT = {
    bare: { ink: INK, pale: BONE, cloth: INK, nap: BONE, edge: BONE, strand: BONE, half: INK, on: BONE, lid: INK, ring: BONE, rim: INK, vein: INK, iris: BONE, tongue: BONE, snot: BONE, nail: BONE, flag: BONE, oh: INK, rib: BONE, gloss: INK,
      wall: '#1f1917', dim: '#2b2421', dim2: '#40372f', far: '#3d3530', faint: '#6f6457', lit: '#b3a796', lit2: '#6a5d4f', note: '#7d7162', page: '#8d8072', grin: '#8d8072' },
    dusk: { lit: '#7fae9f', lit2: '#47695f', note: '#4f7c70' },       // ink on bone, and only the light is green
    full: { ink: INK, pale: PALETTE.pale, cloth: PALETTE.deep, nap: INK, edge: INK, strand: PALETTE.deep, half: PALETTE.deep, on: INK, lid: PALETTE.deep, ring: PALETTE.hot, rim: PALETTE.hot, vein: PALETTE.hot, iris: PALETTE.accent, tongue: PALETTE.hot, snot: PALETTE.accent, nail: PALETTE.accent, flag: PALETTE.hot, oh: PALETTE.hot, rib: PALETTE.deep, gloss: PALETTE.pale,
      wall: '#182038', dim: '#1d2540', dim2: '#1d2540', far: '#2c3860', faint: '#4a5a92', lit: PALETTE.accent, lit2: PALETTE.hot, note: INK, page: PALETTE.pale, grin: PALETTE.hot },
  };
  POT.dusk = Object.assign({}, POT.bare, POT.dusk); const C = Object.assign({}, POT.bare), TONES = ['bare', 'full']; let pot = 'bare';
  const dyed = (which, fn) => { const was = pot; if (was === which) return fn(); pot = which; Object.assign(C, POT[which]); try { return fn(); } finally { pot = was; Object.assign(C, POT[was]); } };
  const RIM = 3.9;       // where the light comes from: from the left and from above
  /* a picture of a part of him, one for either pot: draw(g) takes the one the brush is in. They go on a list, and are let go with the scene */
  const picture = (list, draw, box, o) => { const q = {}; for (const which of TONES) list.push(q[which] = Object.assign(F.sprite((g) => dyed(which, () => draw(g)), box, o), { pot: which })); return { draw: (g) => q[pot].draw(g) }; };
  const YOU = '#1729b4';                                                // your ink. He has nightmares about it
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const ring = (g, x, y, rx, ry = rx) => { g.lineWidth = 3; g.strokeStyle = C.ink; g.beginPath(); g.ellipse(x, y, rx + 1, ry + 1, 0, 0, TAU); g.stroke(); };      // over the edge of something that has just been clipped
  const shapeOf = (g, pts, color) => { g.fillStyle = color; g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };

  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  /* hit again before the last one is over: they stay in it, instead of coming to it once more from whatever they were doing before */
  const steady = (poses, speed) => { const pose = F.poser(poses, speed), first = speed.hurt; let m = null, u = 0; return (s, t) => { if (s.mood !== m) speed.hurt = first; else if (m === 'hurt' && s.moodT < u) speed.hurt = -1; m = s.mood; u = s.moodT; return pose(s, t); }; };
  /* follow(rate)(t, target): eases towards the target, so what only the idle does can fade out when a mood begins */
  function follow(rate) { let v = null, last = 0; return (t, to) => { const dt = t - last; last = t; if (v === null || dt < 0 || dt > 0.4) return (v = to); if (!dt) return v; return (v += (to - v) * (1 - Math.exp(-dt * rate))); }; }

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
    if (m.split && pot !== 'full') { g.save(); g.beginPath(); g.rect(4, -200, 300, 600); g.clip(); path(9.4); g.fillStyle = C.on; g.fill(); g.restore(); }      // the corner of it that lies in the dark half of his face
    path(4.6); g.fillStyle = C.ink; g.fill(); if (open < 3) return;
    g.save(); path(0); g.clip(); g.fillStyle = C.ink; g.fillRect(-w * 2, -80, w * 4, 320);
    if (m.tongue > 0.02 && open > 24) { const ty = Math.max(l, r) * (1 - o) + open * 0.98 + 4; dot(g, -sag * 0.5, ty, w * 0.74, open * 0.42 * m.tongue + 3, C.tongue, 0.1); if (pot !== 'full') line(g, [[-sag * 0.5 - 1, ty - open * 0.3 * m.tongue, 0.8], [-sag * 0.5 + 1, ty - 2, 3.4], [-sag * 0.5, ty + open * 0.3, 1]], C.ink); }
    if (open > 66) { const y = -2 + (l + r) / 2 * (1 - o), a = Math.sin(m.t * 27) * 5; line(g, [[1, y - 6, 6], [2 + a * 0.4, y + 14, 6], [3 + a, y + 29, 15]], C.tongue); dot(g, 3 + a, y + 29, 7.5, 6, C.tongue); }       // that thing at the back
    const T = m.teeth === undefined ? 1 : m.teeth, tooth = (x0, x1, y0, y1) => { const q = Math.min(3, (x1 - x0) * 0.3) * (y1 > y0 ? 1 : -1); g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x1 - 0.6, y1 - q); g.quadraticCurveTo(x1 - 1, y1, x1 - 1 - Math.abs(q), y1); g.lineTo(x0 + 1 + Math.abs(q), y1); g.quadraticCurveTo(x0 + 1, y1, x0 + 0.6, y1 - q); g.closePath(); }; g.fillStyle = C.pale; g.beginPath();
    if (m.low > 0.5 && open < 26) {                                     // clenched: one row, and where it bites
      const n = 4, b = w * 1.9 / n; for (let i = 0; i < n; i++) { const x0 = -w * 0.95 + b * i, q = (x0 / w + 1) / 2, y0 = lerp(l, r, q) * (1 - o); g.rect(x0 - sag * 0.2, y0 - 14, b - 3.6, open + 34); } g.fill(); line(g, [[-w - 6, l * (1 - o) + open * 0.42, 3.6], [0, (l + r) / 2 * (1 - o) + open * 0.58 - 1, 4.2], [w + 6, r * (1 - o) + open * 0.42, 3.6]], C.ink); g.restore(); return;
    }
    if (T > 0.02) for (const [x, b, h] of [[-0.82, 0.5, 13], [-0.26, 0.54, 19], [0.34, 0.46, 14]]) tooth(x * w, (x + b) * w - 1.2, lerp(l, r, (x + 1) / 2) * (1 - o) - 14 - o * open * 0.06, lerp(l, r, (x + 1) / 2) * (1 - o) - 5 - o * open * 0.06 + h * T);
    if (m.low && !(m.tongue > 0.3)) for (const [x, b, h] of [[-0.62, 0.38, 10], [-0.18, 0.4, 13], [0.28, 0.34, 9]]) { const y = open * 1.0 + lerp(l, r, (x + 1) / 2) * 0.6 * (1 - o); tooth(x * w - sag * 0.4, (x + b) * w - 1.2 - sag * 0.4, y + 30, y - h * m.low); }
    g.fill();
    g.restore();
  }
  /* long, bent, and nobody's favorite color. x, y is the end of the finger, a the way it points */
  function nail(g, x, y, a, w, len = 1) {
    at(g, x + Math.cos(a) * w * 0.28, y + Math.sin(a) * w * 0.28, a - Math.PI / 2, 1, () => { g.beginPath(); g.moveTo(-w * 0.32, -4); g.quadraticCurveTo(-w * 0.42, 12, w * 0.12, 23); g.quadraticCurveTo(w * 0.42, 9, w * 0.32, -4); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.nail; g.fill(); }, len);
  }
  /* the hand that is not on the page. The same numbers as BT.Figure.hand (wrist at 0,0, fingers up, thumb left), but all bone
     o: back we see its back, shade false for a hand held upside down */
  const ROOT = [[-19, -58], [-6.5, -63], [7.5, -61], [20, -52]], ONE = [33, 37, 35, 27], TWO = [27, 30, 28, 22], FAT = [16, 16.5, 15.6, 13.4];
  const SHAKE = { curl: [0.1, 0.05, 0.12, 0.2], spread: 0.25, thumb: -0.5, tuck: 0.3, lean: 0 }, HUSH = { curl: [0, 0.96, 1, 1], spread: 0, thumb: -0.62, tuck: 0.35, lean: 0 }, PRY = { curl: [0.06, 0.06, 0.94, 1], spread: 2.3, thumb: -0.62, tuck: 0.3, lean: 0.46 };
  function bones(g, p, o = {}) {
    const long = 1.12, l2w = { w: [1.6, 5], ink: C.ink }, bent = []; R.palm.draw(g, C.pale, C.ink);
    for (let i = 3; i >= 0; i--) {
      const u = clamp(p.curl[i], -0.1, 1.1), a = (p.lean || 0) + (p.spread || 0) * (i - 1.4) * 0.23, t1 = u * 1.38, t2 = t1 + u * 1.72, dx = Math.sin(a), dy = -Math.cos(a), l1 = ONE[i] * long * Math.cos(t1), l2 = TWO[i] * long * Math.cos(t2), w = FAT[i] * (1 + 0.14 * u), k = ROOT[i];
      const mx = k[0] + dx * l1, my = k[1] + dy * l1, x = mx + dx * l2, y = my + dy * l2, talon = () => nail(g, x, y, Math.atan2(dy, dx) + (Math.cos(t2) < 0 ? Math.PI : 0), w * 1.16, 0.42 + 0.6 * Math.abs(Math.cos(t2)));
      if (u < 0.5) { talon(); tube(g, [[k[0] - dx * 9, k[1] - dy * 9, w * 0.98], [mx, my, w * 1.04], [x, y, w * 0.8]], C.pale, { ...l2w, blunt: 1.1 }); }
      else { tube(g, [[k[0] - dx * 9, k[1] - dy * 9, w], [mx, my, w * 1.04]], C.pale, l2w); bent.push(() => { if (o.back) return tube(g, [[k[0] - dx * 9, k[1] - dy * 9, w], [mx, my, w * 1.04]], C.pale, { ...l2w, root: 20, blunt: 1.2 }); tube(g, [[mx, my, w * 1.06], [x, y, w * 0.9]], C.pale, { ...l2w, round: 1 }); talon(); }); }
    }
    // the palm once more without its line: now the fingers grow out of it. Those that are bent lie on top
    R.palm.inn.fill(g, C.pale); if (o.shade !== false) R.palm.within(g, () => R.palmSh.fill(g, C.ink));
    if (o.back) for (const [x, y] of [[-13, -36], [2, -39], [16, -34]]) line(g, [[x, y - 14, 0.8], [x * 0.8, y, 4.4], [x * 0.55, y + 16, 0.8]], C.ink);
    const a = p.thumb === undefined ? -0.9 : p.thumb, b = p.tuck || 0, jx = -18 + Math.sin(a) * 29, jy = -17 - Math.cos(a) * 29, tx = jx + Math.sin(a + b) * 25 * long, ty = jy - Math.cos(a + b) * 25 * long, q = Math.hypot(jx + 12, jy + 8), c = (jx + 12) / q, d = (jy + 8) / q, on = (u, v) => [-12 + c * u - d * v, -8 + d * u + c * v];      // on(): along the thumb, and towards the fingers
    for (const f of bent) f();
    nail(g, tx, ty, a + b - Math.PI / 2, 15, 1); tube(g, [[-12, -8, 20], [jx, jy, 17.5], [tx, ty, 12.5]], C.pale, { ...l2w, blunt: 1.2 }); const shut = !o.back && bent.length > 1;
    if (shut) dot(g, -13, -5, 9.6, 9, C.pale); else R.palm.within(g, () => shapeOf(g, [on(60, 0), on(-3, 8), on(-14, 6), on(-14, -40), on(60, -40)], C.pale));      // the ball of the thumb is a part of the palm. Fingers that are folded over it are not
    if (o.back) line(g, [[...on(8, 12.4), 4.4], [...on(0, 12.2), 4], [...on(-13, 9), 0.6]], C.ink); else if (shut) line(g, [[4, -13, 0.8], [3, -5, 3.6], [-3, 4, 0.8]], C.ink); else line(g, [[-20, -34, 0.8], [-8, -30, 3.8], [-1, -17, 4.6], [-4, 3, 0.8]], C.ink);
  }
  /* what anybody draws first on somebody who sleeps: open eyes. On his hair, where eyes would be; later on the lid that is still shut; an eye that is
     really open only gets a frame and lashes. [asleep, half awake, wide awake] for BT.Doodles */
  const PEN = (() => {
    const lash = (d) => [`${-0.5 * d},-1.1,.9 ${-0.8 * d},-1.75,.6`, `${0.1 * d},-1.24,.9 ${0.05 * d},-1.95,.6`, `${0.7 * d},-1.02,.9 ${1.02 * d},-1.6,.6`], round = (r, w, miss) => { const o = []; for (let i = 0; i <= 9; i++) { const a = -2.2 + i / 9 * (TAU + 0.4), q = r * (1 + miss * (i / 9 - 0.5)); o.push(`${(Math.cos(a) * q).toFixed(2)},${(Math.sin(a) * q * 0.94).toFixed(2)},${w}`); } return o.join(' '); }, dotAt = (x, y, r) => '#' + [0, 1, 2, 3, 4, 5, 6].map((i) => `${(x + Math.cos(i * 1.05) * r).toFixed(2)},${(y + Math.sin(i * 1.05) * r).toFixed(2)},.5`).join(' ');
    const awakeOne = (on, d, x, drip) => ({ on, s: ['=' + round(1.18, 1.1, 0.12), dotAt(x, 0.22, 0.36), ...lash(d)], drip: [[0, 0.42, drip]] }), frame = (on, d, drip) => ({ on, s: [round(1.5, 1.1, 0.1), ...lash(d).map((q) => q.replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, a, b) => `${a * 1.28},${b * 1.28}`))], drip: [[0, 0.42, drip]] });
    const L1 = awakeOne('l', 1, 0.3, 24), R1 = awakeOne('r', -1, -0.12, 15), L2 = frame('l', 1, 22), R2 = frame('r', -1, 15); return [[L1, R1], [L1, R2], [L2, R2]].map((g) => ({ glasses: g }));
  })();
  const wale = (g, x0, y0, x1, y1, w) => line(g, [[x0, y0, w * 0.6], [x1, y1, w]], C.ink);
  /* the inside of a sleeve. In colour its dark side, in ink the fluff on the lit one: strokes along the arm, each a little shorter than the one before */
  function fluff(g, S, N, off) {
    if (pot === 'full') return F.combed(g, S, N, off, C.ink, 5); let a = 0; for (const q of N) a += (q[0] + q[1]) * 0.7; const d = a > 0 ? -1 : 1, n = S.length, L = [];
    for (let j = 0; j < 9; j++) { const u = (0.46 - j * 0.052) * d, i0 = Math.round(n * (0.06 + 0.1 * Math.abs(F.hash(j * 3)))), i1 = Math.round(n * (0.94 - j * 0.045 - 0.16 * Math.abs(F.hash(j * 5 + 1)))), P = (i, w) => [S[i][0] + N[i][0] * S[i][2] * u, S[i][1] + N[i][1] * S[i][2] * u, w]; if (i1 - i0 < 4) continue; const w = 4.8 - j * 0.36; L.push([P(i0, 0.8), P(i0 + Math.round((i1 - i0) * 0.3), w), P(i0 + Math.round((i1 - i0) * 0.66), w * 0.7), P(Math.min(n - 1, i1), 0.5)]); }
    F.lines(g, L, C.nap);
  }
  /* the arm that goes with it, from an elbow to a ribbed cuff. x, y wrist, a which way the hand points, side 1 the right of the picture, -1 the left */
  function sleeve(g, x, y, a, elbow, side = 1) {
    const c = Math.cos(a), d = Math.sin(a), wx = x - d * 16, wy = y + c * 16, [ex, ey] = elbow;
    tube(g, [[ex + 150 * side, ey + 160, 150], [ex + 34 * side, ey + 52, 140], [ex, ey, 124], [lerp(ex, wx, 0.55) + 8 * side, lerp(ey, wy, 0.55), 98], [lerp(ex, wx, 0.88), lerp(ey, wy, 0.88), 72]], C.cloth, { w: pot === 'full' ? [3, 9] : [0.3, 4.6], shade: pot === 'full' ? 0.75 : RIM, round: 1, blunt: 0.3, ink: C.edge, inside: (q, S, N) => fluff(q, S, N, 0.16) });
    at(g, wx, wy, a, 1, () => { for (const [e, col] of [[4.4, C.ink], [0, C.rib]]) { g.beginPath(); g.moveTo(-33 - e, 24 + e); g.quadraticCurveTo(-36 - e, 4, -29 - e, -8 - e); g.quadraticCurveTo(0, -15 - e, 29 + e, -8 - e); g.quadraticCurveTo(36 + e, 4, 33 + e, 24 + e); g.quadraticCurveTo(0, 16 + e, -33 - e, 24 + e); g.closePath(); g.fillStyle = col; g.fill(); } for (const i of [-2, -0.7, 0.7, 2]) wale(g, i * 9.4, -10 + Math.abs(i), i * 10.6, 18 + Math.abs(i), 5); });
  }
  /* the hand on the page, and the one on the desk: seen from its back, hanging over an edge at y 0. Four fingers as [root, joint, tip, width], little finger first */
  const LIMP = [[[-76, -10], [-88, 10], [-86, 26], 24], [[-44, -8], [-51, 16], [-46, 33], 27], [[-9, -10], [-10, 16], [-2, 34], 28], [[24, -18], [36, 4], [47, 21], 26]], LIMP_T = [[18, -42], [58, -36], [90, -18]];
  const DIG = [[[-74, -30], [-104, -22], [-108, 14], 24], [[-44, -34], [-61, -14], [-60, 27], 27], [[-9, -34], [-12, -8], [-8, 32], 28], [[22, -36], [42, -14], [48, 23], 26]], DIG_T = [[18, -46], [66, -48], [92, -12]];
  /* grip 0 limp .. 1 it digs in, lift(i) raises finger i, twitch, sleeve as deep blue or none */
  function paw(g, t, o = {}) {
    const k = clamp(o.grip || 0), P = F.mix(LIMP, DIG, k), T = F.mix(LIMP_T, DIG_T, k), up = o.lift || (() => 0), sh = o.shadow === undefined ? 1 : o.shadow, back = k > 0.5 ? R.backHi : R.back;
    P.forEach((f, i) => { const u = up(i); f[1][1] -= u * 9; f[2][1] -= u * 19; f[2][0] += u * 3; });
    if (sh > 0.05) for (const [a, b, c, w] of P) line(g, [[a[0] + 9, a[1] + 6, w], [b[0] + 10, b[1] + 3, w], [c[0] + 9, c[1] + 6, w * 0.9], [c[0] + 12, c[1] + 16, 4]], C.ink);
    tube(g, [[-330, -22, 178], [-226, -40, 158], [-128, -50 - k * 6, 116]], C.cloth, { w: pot === 'full' ? [4, 11] : [0.3, 5], shade: pot === 'full' ? 1.3 : -1.7, ink: C.edge, blunt: 0.1, round: 1, inside: (c, S, N) => fluff(c, S, N, 0.14) });
    const cuff = [[-142, -49 - k * 6, 124], [-104, -50 - k * 6, 112]]; tube(g, cuff, C.rib, { w: [4, 9], ink: C.ink, blunt: 0.12, inside: (c) => { for (const i of [-1.5, -0.5, 0.5, 1.5]) wale(c, -146, -49 - k * 6 + i * 27, -100, -50 - k * 6 + i * 24, 8); } });
    /* across, his hands lie on the edge of the window, and a hand on an edge has its thumb tucked away. free 0..1: it comes out while the hand is lifted */
    const free = Stage.view.side && o.free !== undefined ? smooth(0.08, 0.5, o.free) : 1; if (free < 1) for (const q of [T[1], T[2]]) { q[0] = lerp(T[0][0] - 8, q[0], free); q[1] = lerp(T[0][1] + 4, q[1], free); }
    if (free > 0.02) { const [a, b, c] = T; nail(g, c[0], c[1], Math.atan2(c[1] - b[1], c[0] - b[0]), 24); tube(g, [[a[0], a[1], 33], [b[0], b[1], 30], [c[0], c[1], 23]], C.pale, { w: [2.4, 7], ink: C.ink, blunt: 1.1 }); }
    P.forEach(([a, b, c, w]) => {
      nail(g, c[0], c[1], Math.atan2(c[1] - b[1], c[0] - b[0]), w);
      tube(g, [[a[0], a[1], w * 1.06], [b[0], b[1], w * 1.06], [c[0], c[1], w * 0.84]], C.pale, { w: [2.4, 7], shade: 0.9, ink: C.ink, blunt: 0.9 });
    });
    back.draw(g, C.pale, C.ink); const z = -k * 12; for (const [x0, y0, x1, y1] of [[-76, -74, -64, -26], [-38, -66, -28, -22], [0, -52, 9, -18]]) line(g, [[x0, y0 + z, 0.8], [lerp(x0, x1, 0.6), lerp(y0, y1, 0.55) + z, 5.6 + k], [x1, y1 + z, 0.8]], C.ink);       // there is not much on him but this
  }
  /* ================================================================ WAKING, the clock
     Seconds since he began to wake, or -1. The scene counts for itself: the light in the room, the figure and the hand on the page have to agree, and whoever only
     ever sees him awake (a saved fight, a photograph) must not get the whole performance. */
  const W = { lift: 0.36, snap: 0.62, peel: 0.66, gone: 0.76, back: 0.84, land: 1.02, yawn: 1.26, eye: 2.18, done: 2.47 }, FALL = 0.98;      // and how long it takes to knock him out for good
  /* is he up? In a fight the rules know. The sign with his dreams on it goes away in the same moment, so the page and the room agree. Anywhere else (a photograph, the title) it is s.enraged.
     second: the other eye */
  const duel = () => { const run = BT.Game && BT.Game.run, D = run && run.duel; return D && D.foe && D.foe.subject === 'moe' ? D : null; };
  const risen = (s) => { const D = duel(), S = BT.Board && BT.Board.state; return !D ? s.enraged : (D.tw || {}).up && !(S && (S.signs || []).some((v) => v.icon === 'sleep')) ? 1 : 0; }, second = (s) => { const D = duel(); return D ? !!D.foe.enraged : s.hp < 0.5; };
  const FRESH = { e: 0, t: -99, at: null, off: null, two: null, both: false }; let nap = Object.assign({}, FRESH);
  function up(t, s) {
    const e = risen(s), two = e > 0.02 && second(s); if (t !== nap.t || e !== nap.e || two !== nap.both) {
      const dt = t - nap.t, live = dt > 0 && dt < 0.3; if (e < 0.02) { if (nap.at !== null) nap.off = live && s.mood !== 'dying' ? t : null; nap.at = null; } else { nap.off = null; if (nap.at === null) nap.at = live && nap.e < 0.02 ? t : t - 99; else if (t < nap.at) nap.at = t - 99; }
      if (nap.off !== null && t < nap.off) nap.off = null;
      if (nap.at === null || !two) nap.two = null; else if (nap.two === null) { if (s.mood !== 'dying' || !live) nap.two = live && !nap.both ? Math.max(t, nap.at + W.done) : t - 99; } else if (t < nap.two - 3) nap.two = t - 99;
      nap.t = t; nap.e = e; nap.both = two;
    }
    return nap.at === null ? -1 : t - nap.at;
  }
  /* seconds since he began to go back to sleep, or -1: first his forehead has to find the desk */
  const nods = (t) => (nap.off === null || t - nap.off > FALL + 1.2 ? -1 : t - nap.off);
  /* below half his health the other eye opens as well. Seconds since it began to, or -1. How far it is: it sticks, it stretches, it is open */
  const both = (t) => (nap.two === null || t < nap.two ? -1 : t - nap.two), peel = (u) => (u < 0 ? 0 : track(u, [[0, 0], [0.12, 0.26, 1], [0.5, 0.34], [0.6, 1.16, 1], [0.78, 1]]));
  /* seconds since his forehead met the desk, or -1. From then on he is asleep again, and happy */
  const fell = (w, s) => (w >= 0 && s.mood === 'dying' && s.moodT >= FALL ? s.moodT - FALL : -1);
  /* what he is really doing: on the way up he only stares, whatever mood he is told to be in, and once he is down again he yawns first. A blow is a blow */
  const STAGED = { idle: 1, smug: 1, think: 1, roar: 1, windup: 1 };
  const acting = (w, s) => (s.calm || w < 0 || w >= W.eye + 0.1 || (w >= W.yawn && !STAGED[s.mood]) || s.mood === 'dying' ? s : w < W.yawn ? { ...s, mood: 'idle', moodT: w, load: 0 } : { ...s, mood: 'yawn', moodT: w - W.yawn, load: 0 });
  const lying = (w, s) => w < (s.calm ? 0.3 : W.lift) || fell(w, s) >= 0;

  /* ================================================================ ROOM
     Lights off. What light there is comes out of a projector that somebody has left on, a round spot of it, and the mountain stands in front of it like in front of a moon. What he was to write a hundred times is still up there; he got as
     far as the third. When he wakes up the screen goes up, the lamp finds the wall behind it, and there are the other ninety-seven.
     Three depths: the spot; the dark round it, with the last page anybody has turned; and him.
       L.night L.day   in ink      + Dusk: the same, and the light has its colour      + Full: the room in all of its colours */
  const SPOT = [-26, -214, 214], ROWS = ['I will not sleep in class.', 'I will not sleep in class.', 'I will not slzzzzzzz', 'zzzzzzzz'];
  const round = (x, y, rx, ry, n = 26, z = 0.03) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, k = 1 + z * F.hash(i * 7 + 3); return `${(x + Math.cos(a) * rx * k).toFixed(1)},${(y + Math.sin(a) * ry * k).toFixed(1)}`; }).join(' ');
  /* the edge of a spot of light: teeth of dark all the way round, longer where it is further from the lamp */
  function burn(g, x, y, rx, ry, color, len) { for (let q = 0; q < 4; q++) { const P = []; for (let i = 0; i <= 8; i++) { const a = (q + i / 8) * TAU / 4; P.push(`${(x + Math.cos(a) * (rx + 7)).toFixed(1)},${(y + Math.sin(a) * (ry + 7)).toFixed(1)}`); } feather(P.join(' '), { n: 24, len, w: 8, dir: Math.PI / 2 * 0 + Math.PI + (q + 0.5) * TAU / 4, flat: 1 }).fill(g, color); } }
  const say = (g, str, x, y, size, turn, color, align = 'left', font = 'Hand') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  function desk(g, v) {
    g.fillStyle = C.ink; g.fillRect(-520, 0, 1040, v.b + 20); for (const q of ['-520,9,2 -200,6,4 140,9,3 520,6,2', '-520,20,.8 -60,18,2 520,21,.8']) brush(q, { rough: 1, dry: 0.2 }).fill(g, C.far);
    hatch('-300,40! 300,40! 320,300! 130,230 0,260 -140,220 -320,290!', { a: 1.5, s: 17, w: 1.7, fray: 70, dash: 90 }).fill(g, C.dim);      // the front of it. One sees it when one lifts the page
  }
  /* in the corner behind him, and nobody has been there since October */
  function web(g, v) { const x = Math.min(v.r, 390) - 4, y = v.t - 4; for (const [a, l] of [[1.62, 118], [1.95, 104], [2.3, 112], [2.66, 96], [3.02, 120]]) line(g, [[x, y, 2.4], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, 2], [x + Math.cos(a) * l, y + Math.sin(a) * l, 0.8]], C.faint, 1); for (const r of [34, 58, 84]) for (let i = 0; i < 4; i++) { const a = 1.62 + i * 0.35, b = a + 0.35, m = a + 0.175; line(g, [[x + Math.cos(a) * r, y + Math.sin(a) * r, 1.6], [x + Math.cos(m) * r * 0.9, y + Math.sin(m) * r * 0.9, 1.3], [x + Math.cos(b) * r, y + Math.sin(b) * r, 1.6]], C.faint, 1); } }
  function paintNight(g, v) {
    seed(270000); const [x, y, r] = SPOT; g.fillStyle = C.ink; g.fillRect(-520, -560, 1040, 1700);
    // the screen hangs in the dark, and only the middle of it is lit
    R.screen.fill(g, C.wall); for (const d of [-1, 1]) brush(`${d * 262},-560,2 ${d * 259},-240,3.6 ${d * 258},-20,2`, { rough: 1, dry: 0.2 }).fill(g, C.far);
    blot(round(x, y, r, r), { rough: 2 }).fill(g, C.lit); burn(g, x, y, r, r, C.wall, [10, 40]);
    ROWS.forEach((q, i) => say(g, q, -178 + [6, 0, -4, 6][i], -306 + i * 31, 27, 0.012, C.note));
    if (v.r > 340) at(g, -330, -226, -0.05, 1, () => {       // the last page anybody has turned
      brush('-6,-86,3 0,-74,4', {}).fill(g, C.faint); form('-50,-72! 48,-74! 51,62! -48,66!', { w: [2, 5], rough: 0.7 }).draw(g, C.page, C.ink); blot('-32,-12 -40,-34 -27,-52 -5,-56 16,-54 34,-39 34,-14 20,0 0,2 -18,0', { rough: 0.8 }).fill(g, C.ink); brush('0,-54,7 4,-66,4', {}).fill(g, C.ink);
      for (const q of ['-24,-36! -9,-36! -16,-23!', '7,-36! 22,-38! 15,-24!', '-26,-17! -15,-11! -11,-16! 2,-10! 7,-16! 24,-19! 13,-5! -13,-4!']) blot(q, { rough: 0.3 }).fill(g, C.grin); say(g, 'OCT', 0, 34, 42, 0, C.ink, 'center', 'Thick');
    });
    web(g, v); desk(g, v);
  }
  /* what was behind the screen the whole time */
  function paintDay(g, v) {
    seed(270500); const x = -20, y = -226, rx = 318, ry = 214, l = Math.max(-430, v.l - 30), Z0 = [34, 25, 30, 42, 23, 36, 28, 46, 26, 32]; g.fillStyle = pot === 'full' ? C.lit2 : C.ink; g.fillRect(-520, -560, 1040, 1700);
    const rows = (color) => { let Y = -366; for (let i = 0; Y < 10; i++) { const z = Z0[i % 10]; Y += z * 0.5; let str = ''; while (str.length < 110) str += 'I will not sleep  '; say(g, str, l - 26 + 52 * F.hash(i * 7), Y, z, 0.009 * F.hash(i * 5 + 1), color); Y += z * 0.56; } };
    if (pot !== 'full') { rows(C.dim2); g.save(); blot(round(x, y, rx, ry, 30, 0.05), { rough: 2, seed: 270512 }).clip(g); g.fillStyle = C.lit2; g.fillRect(-520, -560, 1040, 640); rows(C.dim); burn(g, x, y, rx, ry, C.ink, [14, 62]); g.restore(); } else { rows(C.ink); for (const d of [-1, 1]) feather(`${d * (v.r + 6)},-420 ${d * (v.r + 6)},10`, { n: 40, len: [20, 70], w: 12, dir: d > 0 ? Math.PI : 0, flat: 1 }).fill(g, C.ink); }
    desk(g, v);
  }
  function buildRoom() {
    seed(270100); R = { wet: blot(F.star(19, 78, 108, 31), { rough: 2 }), zag: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => 46 * F.hash(i * 7 + 3)), shy: follow(5), more: follow(1.6), screen: blot('-258,-560! 258,-560! 252,-24! -253,-20!', { rough: 1.6, step: 8 }) };
    R.palm = form('-24,6 -30,-24 -26,-54! -10,-65 10,-64 27,-52! 30,-26 22,6 10,13 -10,13', { w: [1.6, 5], shade: 0.9, rough: 0.5 }); R.palmSh = blot('34,-62! 16,-46 19,-28 8,-12 12,16! 46,20! 46,-62!', { rough: 0.7 });
    R.back = form('-112,-100 -76,-98 -36,-86 8,-66 42,-42 48,-22 36,-8 18,-12! 10,-2 -8,2 -22,-9! -32,3 -50,4 -60,-7! -72,3 -92,0 -112,-12', { w: [2.6, 7.5], shade: 1, rough: 0.6 });
    R.backHi = form('-112,-106 -76,-112 -36,-104 8,-84 42,-58 46,-34 36,-22 16,-28! 6,-18 -8,-16 -24,-28! -34,-16 -48,-15 -60,-26! -72,-12 -92,-14 -112,-18', { w: [2.6, 7.5], shade: 1, rough: 0.6 });
    // a cloud for whatever is going on in there
    R.cloud = form('-104,32! -124,6 -108,-22 -80,-30! -74,-56 -38,-66 -8,-52! 10,-72 52,-72 70,-48! 98,-50 118,-24 108,2! 122,22 104,48 74,44! 50,64 10,64 -8,48! -34,64 -76,58 -82,38!', { w: [2.6, 7], shade: 1.2, rough: 0.8, step: 5 });
    for (const [k, draw] of [['night', paintNight], ['day', paintDay]]) for (const [n, which] of [['', 'bare'], ['Dusk', 'dusk'], ['Full', 'full']]) L[k + n] = Stage.layer((g, v) => dyed(which, () => draw(g, v)), 0.6);
  }
  /* s.flood. Up to 0.3, and all of it by 0.15, because the game may stop there, one single thing in the room gets its colour back: the light. After that nothing, until the last blow: then all the rest of it, his own colours too, breaks
     out of his face and over everything. fn paints once with the pot it is given; only while it runs is anything painted twice */
  const soaked = (s) => clamp(((s.flood || 0) - 0.36) / 0.6);
  function twice(g, s, fn) {
    const k = soaked(s); if (k < 1) dyed('bare', fn); if (k <= 0) return; if (k >= 1) return dyed('full', fn);
    g.save(); g.translate(0, -150); R.wet.clip(g, (x, y, o) => { const z = 0.4 + 7 * k * (0.35 + 0.65 * k); o[0] = x * z; o[1] = y * z; }); g.translate(0, 150); dyed('full', fn); g.restore();
  }
  function one(g, k, s, dy = 0) {
    const put = (n) => { if (!dy) return lay(g, L[n]); g.save(); L[n].draw(g, 0, dy); g.restore(); }, f = smooth(0.02, 0.15, s.flood || 0); if (pot === 'full') return put(k + 'Full'); if (f >= 1) return put(k + 'Dusk'); put(k); if (f <= 0) return;
    const X = lerp(-430, 500, f); g.save(); g.beginPath(); g.moveTo(-600, -720); R.zag.forEach((z, i) => { const y = -480 + i * 51; g.lineTo(X + z, y); g.lineTo(X + z + 9, y + 51); }); g.lineTo(-600, 80); g.closePath(); g.clip(); put(k + 'Dusk'); g.restore();
  }
  /* Somebody lives here. Two pairs of eyes, as long as it is quiet: they belong to the dark, and nobody has ever asked. From half his health on, when his own second eye opens, all the others open too. [from the edge, y, how large, only then] */
  const SHY = { hurt: 1, rattled: 1, windup: 1, attack: 1, roar: 1, dread: 1 }, THEM = [[-36, -284, 1, 0], [118, -140, 0.85, 0], [-112, -318, 1.1, 1], [122, -322, 0.9, 1], [-72, -226, 0.8, 1], [26, -328, 1.15, 1], [34, -128, 0.8, 1], [-22, -196, 1.05, 1]];      // (+ from the left edge, - from the right)
  function them(g, t, s) {
    const v = Stage.view, quiet = 1 - R.shy(t, SHY[s.mood] ? 1 : 0), many = R.more(t, second(s) ? 1 : 0); if (many > 0.02 && pot !== 'full') { g.globalAlpha = 0.36 * many; g.fillStyle = C.ink; g.fillRect(-540, -560, 1080, 566); g.globalAlpha = 1; }      // and the lamp is not what it was
    const a = clamp(s.look.x / 300, -1, 1), b = clamp(s.look.y / 300, -1, 1); THEM.forEach(([x, y, z, late], i) => {
      const k = late ? clamp(many * 8 - i * 0.9) : Math.max(quiet, clamp(many * 2)); if (k < 0.05) return; const X = (x > 0 ? Math.max(v.l, -392) : Math.min(v.r, 392)) + x, q = (t + i * 1.7) % (3.4 + i * 0.6), lid = k * (q < 0.14 ? 0.1 : late ? 1 : 0.7); for (const d of [-8.6, 8.6]) { dot(g, X + d * z, y, 7 * z, 7 * z * lid, C.pale); if (lid > 0.3) dot(g, X + d * z + a * 2.6 * z, y + b * 2 * z, 2.9 * z, Math.min(2.9, 6 * lid) * z, C.ink); }
    });
  }
  /* what he needs when he wakes up is made in a quiet moment while he still sleeps. Pictures may have been
     let go in between, so they are asked every time; they know whether they are there */
  function ahead() {
    if (R.ready) return; R.ready = true;
    const list = [M.wave.inn, M.wave.out, M.flow, M.scalp, M.half, M.body.inn, M.body.out, M.bodySh, M.cast, M.cowlSh].map((q) => () => { void q.v; }), q = BT.Ink.queue; if (q) q.push(...list); else list.forEach((f) => f());
  }
  function classroom(g, t, s) {
    const w = up(t, s), o = nods(t), f = o >= FALL ? o - FALL : fell(w, s), k = f >= 0 ? 1 - outCubic(clamp(f / 0.16)) : o >= 0 ? 1 : w < 0 ? 0 : s.calm ? (w > 0.3 ? 1 : 0) : inCubic(clamp((w - W.snap) / 0.16));      // how far the screen is up
    const hp = s.hp === undefined ? 1 : s.hp; if (k > 0 || hp < 0.96) ahead(); for (const [n, due] of [['day', k > 0 || hp < 0.96], ['nightDusk', hp < 0.34], ['dayDusk', hp < 0.34], ['nightFull', hp < 0.3], ['dayFull', hp < 0.3]]) if (due && L[n].dirty) { L[n].paint(); break; }       // a picture nobody needs yet is painted in a quiet moment before that, and one at a time
    twice(g, s, () => {
      if (k > 0) { const q = w - W.land, jump = q > 0 && q < 0.5 && !s.calm ? 9 * Math.exp(-q * 8) * Math.sin(q * 46) : 0; one(g, 'day', s, jump); }
      if (k < 1) { g.save(); const y = lerp(40, -500, k); if (k > 0) { g.beginPath(); g.rect(-540, -620, 1080, 620 + y); g.clip(); } one(g, 'night', s); g.restore(); if (k > 0) { g.fillStyle = C.ink; g.fillRect(-266, y - 24, 532, 14); g.fillStyle = C.pale; g.fillRect(-262, y - 20, 524, 5); } }
      them(g, t, s);
    });
  }

  /* ================================================================ ASLEEP
     Everything in scene space; the head turns round NECK. HEAD space (0,0 between his eyes, which nobody has seen since October) lies on its side in it.
       x y turn     the head: + turn lifts it off the desk        squash       hill air in him, on top of the breath      shake, lean of the whole mountain
       hair         0 flat .. 1 on end, - pulled towards the mouth       mouth see gob, puff what the breath adds to it, snore how much breath there is
       bubble 0..1  hood 0..1 pulled down over his eyes, tug 0..1 the hand is what pulls it       dream 0..1 the cloud. What is in it depends on the mood
       hand wrist fingers elbow    the other hand. y 60 is out of sight       over it lands on the page
       dig the hand on the page wakes up a little       twitch its fingers run       drag it is pulled off       sweat stars sink flag blast */
  const NECK = [96, -60], EYES = [-14, -90], LIE = -1.22;
  const head = (g, fn) => at(g, EYES[0], EYES[1], LIE, 1, fn);
  const HANG = { curl: [0.3, 0.36, 0.42, 0.5], spread: 0.3, thumb: -0.4, tuck: 0.3, lean: 0 };
  const GAPE = { w: 27, l: 8, r: 0, open: 17, sag: 12, tongue: 1, teeth: 1, low: 0, o: 0 };
  const SNORE = {
    idle: { x: 0, y: 0, turn: 0, squash: 0, hill: 0, shake: 0, lean: 0, hair: 0, mouth: GAPE, puff: 20, snore: 1, nose: 0, bubble: 1, hood: 0, dream: 0, hand: [286, 60], wrist: 0, fingers: HANG, elbow: [356, 70], tug: 0, over: 0, dig: 0, twitch: 0, drag: 0, sweat: 0, stars: 0, sink: 0, flag: 0, blast: 0 },
    /* he is winning in there */
    smug: (mt, t) => ({ turn: 0.012 + Math.sin(t * 11) * 0.012 - 0.04 * ant(mt, 0.2), hill: 0.12 * Math.sin(t * 11), mouth: { ...GAPE, w: 37, l: -7, r: -15, open: 12, sag: 5, tongue: 0, low: 1 }, puff: 0, snore: 0.4, bubble: 0, dream: 1, twitch: 0.5, flag: 0.12 * Math.sin(t * 11) }),
    think: (mt, t) => ({ turn: 0.02, mouth: { ...GAPE, w: 17, l: 5, r: 1, open: 5 + 5 * Math.max(0, Math.sin(t * 7.3)), sag: 5, tongue: 0, teeth: 0 }, puff: 0, snore: 0.5, bubble: 0, dream: 1, twitch: 1 }),
    /* somebody has said something in his sleep. Him */
    rattled: (mt, t) => ({ y: -4 + 6 * ant(mt), turn: 0.05 - 0.05 * ant(mt), hill: 0.5 - 1.1 * ant(mt), shake: 0.7, hair: 0.75, mouth: { ...GAPE, w: 25, l: 1, r: 1, open: 15 + Math.sin(t * 31) * 2, sag: 0, tongue: 0, low: 1 }, puff: 0, snore: 0, nose: 1, bubble: 0, dream: 1, dig: 1, sweat: 1, flag: 0.2 * Math.sin(t * 26) }),
    /* off the desk and back on to it. He does not wake up. That is the frightening part */
    hurt: (mt, t, s) => { const b = force(s), k = Math.exp(-mt * 2.2), u = clamp((mt - 0.26) / 0.1) * Math.exp(-Math.max(0, mt - 0.36) * 7); return {
      x: -10 * b * k, turn: track(mt, [[0, 0.36], [0.07, 0.46, 1], [0.24, 0], [0.34, 0.1], [0.44, 0]]) * (0.5 + 0.6 * b), squash: u * b, hill: 0.8 * b * k, shake: 1.2 * b * k, hair: 1.15 * b * k + 0.12, mouth: { ...GAPE, w: 30, l: 10, r: -6, open: 26 + 26 * b * k, sag: 18, tongue: 1.15 }, puff: 6 * (1 - k), snore: 1 - k, nose: 0.6, bubble: 0, dig: k, stars: smooth(0.24, 0.4, mt), sweat: 0.4 * b, flag: 0.7 * k * Math.sin(mt * 24) };
    },
    /* if he can not see it, it is not there. He can not see anything anyway */
    dread: (mt, t) => { const j = Math.sin(t * 37), k = track(mt, [[0.1, 0], [0.32, 1.06, 1], [0.42, 1]]), q = outCubic(mt / 0.1); return { x: 5 + j * 1.3, y: -7 * ant(mt, 0.2), turn: 0.02 + 0.07 * ant(mt, 0.2), hill: -0.2 + 0.7 * ant(mt, 0.2), shake: 0.5, hair: 0.12 + 0.5 * ant(mt, 0.24), mouth: { ...GAPE, w: 30, l: 2, r: 2, open: 20 + Math.sin(t * 41) * 3, sag: 0, tongue: 0, low: 1 }, puff: 0, snore: 0, nose: 1, bubble: 0, hood: k, dream: 1, hand: [lerp(250, 150, q), lerp(60, -120, q)], wrist: -1.95, fingers: { curl: [0.56, 0.52, 0.54, 0.6], spread: 0.2, thumb: -0.5, tuck: 0.3, lean: 0 }, elbow: [lerp(340, 262, q), lerp(60, -158, q)], tug: smooth(0.06, 0.12, mt), dig: 1, flag: 0.14 * Math.sin(t * 31) }; },
    /* in, and in, and in */
    windup: (mt, t) => { const k = smooth(0, 0.9, mt), j = Stage.calm ? 0 : k; return { x: 8 * k, y: -3 * k, turn: 0.035 * k, hill: 2.7 * k, shake: 0.5 * j, hair: -0.8 * k, mouth: { ...GAPE, w: 25 + 6 * k, l: 0, r: 0, open: 34 + 12 * k, sag: 2, tongue: 0.7, o: 0.6 * k }, puff: 0, snore: 0, nose: k, bubble: 0, hand: [174 + Math.sin(t * 41) * 2 * j, -168 + Math.sin(t * 37) * 2 * j], wrist: 0.12, fingers: { curl: [0.1, 0.04, 0.08, 0.16], spread: 1.1, thumb: -1, tuck: 0.3, lean: 0 }, elbow: [268, -40], dig: k, flag: -0.3 * k }; },
    /* five more minutes. He hits what he thinks is the alarm */
    attack: (mt) => ({ y: track(mt, [[0, -3], [0.2, -8], [0.3, 5, 1], [1, 0]]), turn: track(mt, [[0, 0.035], [0.2, 0.09], [0.3, -0.02, 1], [1, 0]]), squash: track(mt, [[0.28, 0], [0.32, 0.7, 1], [0.6, 0]]), hill: track(mt, [[0, 2.7], [0.2, 3.1], [0.32, -0.9, 1], [1, 0]]), shake: track(mt, [[0.28, 0.4], [0.32, 1.4, 1], [0.7, 0]]), hair: track(mt, [[0, -0.8], [0.3, 0.9, 1], [1, 0]]), mouth: { ...GAPE, w: 27, l: track(mt, [[0.25, 0], [0.32, -4, 1]]), r: 2, open: track(mt, [[0, 40], [0.22, 46], [0.32, 8, 1], [1, 14]]), low: mt > 0.3 && mt < 0.85 ? 1 : 0 }, puff: 0, snore: 0, bubble: 0, dig: 1, flag: track(mt, [[0.3, -0.3], [0.36, 0.9, 1], [1, 0]]),
      hand: track(mt, [[0, [174, -168]], [0.2, [204, -200]], [0.3, [150, -44], 1], [0.82, [152, -40]], [1.15, [300, 60]]]), wrist: track(mt, [[0, 0.12], [0.2, 0.42], [0.3, -2.02, 1], [0.82, -1.98], [1.15, -0.4]]), fingers: { curl: [0.04, 0, 0.03, 0.1], spread: 0.9, thumb: -1, tuck: 0.2, lean: 0 }, elbow: track(mt, [[0.2, [276, -70]], [0.3, [292, -122], 1], [0.82, [294, -116]], [1.15, [380, 70]]]), over: mt > 0.25 ? track(mt, [[0.82, 1], [1.15, 0]]) : 0 }),
    /* the windows know this one */
    roar: (mt, t) => ({ x: Math.sin(t * 45) * 1.6, y: -10, turn: 0.1 + Math.sin(t * 5) * 0.02, hill: 1 + 0.5 * Math.sin(t * 5), shake: 1.3, hair: 1.1 + 0.2 * Math.sin(t * 29), mouth: { ...GAPE, w: 38, l: 4, r: -6, open: 56 + Math.sin(t * 27) * 5, sag: 10, tongue: 1.1, low: 1 }, puff: 0, snore: 0, nose: 1, bubble: 0, dig: 1, blast: 1, flag: 0.5 * Math.sin(t * 23) }),
    /* a ship that goes down with everybody asleep on board */
    dying: (mt, t) => { const k = smooth(0.9, 3.4, mt), j = Math.exp(-mt * 3); return { turn: 0.2 * j - 0.05 * k, lean: 0.12 * k, hill: 0.6 * j - 0.4 * k, shake: j, hair: 0.8 * j, mouth: { ...GAPE, w: 32, l: -4, r: -12, open: 8 + 22 * j, sag: 6, tongue: 0.4 }, puff: 4, bubble: mt > 0.7 ? 1 : 0, drag: k, sink: 330 * k * k, stars: 0, flag: 0.5 * j * Math.sin(mt * 22) + 0.3 * k }; },
    /* after FALL: a tree that has been cut down, and is glad of it */
    slump: (mt, t) => { const j = Math.exp(-mt * 5), k = smooth(1.5, 3.9, mt); return { turn: track(mt, [[0, 0], [0.1, 0.17, 1], [0.25, 0], [0.33, 0.05], [0.42, 0]]), squash: Math.exp(-mt * 9), hill: 0.9 * j - 0.4 * k, lean: 0.1 * k, shake: 1.4 * j, hair: j, mouth: { ...GAPE, w: 33, l: -5, r: -13, open: 10 + 20 * j, sag: 6, tongue: 0.5 }, puff: 8, bubble: smooth(0.5, 0.8, mt), drag: k, sink: 330 * k * k, stars: smooth(0.3, 0.5, mt) * (1 - smooth(1.6, 2, mt)), flag: 0.8 * j * Math.sin(mt * 24) }; },
    /* excuse me */
    crossed: (mt, t) => { const j = Math.exp(-mt * 9), k = smooth(0.3, 0.55, mt); return { x: 14 * j, y: 6 * j, turn: -0.03 - 0.1 * j, hill: 0.5 * j, shake: 1.2 * j, hair: 0.7 * j + 0.1, mouth: { ...GAPE, w: 27, l: 8, r: 8, open: 0, sag: 0, tongue: 0, teeth: 0 }, puff: 0, snore: 0, nose: 1, bubble: 0, dig: 0.6, hand: [mix2(286, 180, k), mix2(60, -86, k)], wrist: 0.06, fingers: F.hand.point, elbow: [mix2(356, 262, k), mix2(70, 0, k)], flag: 0.4 * j * Math.sin(mt * 30) }; },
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

  /* A hand on the page rests most of the time. key: the numbers it depends on (null: it is not at rest). As long as they stay what they were it is one stamp, on the very pixels it was painted on, and while they move it is drawn. box: [left, top, right, bottom] of it.
     One small canvas, there from the first rehearsal on. Whoever has bent the brush (the map by night, a head cut off its body) gets the drawing itself */
  function hold(list) {
    let cv = null, was = null, on = null, x = 0, y = 0, e = 0, f = 0; const own = Object.prototype.hasOwnProperty, near = (p, q) => !!p && p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) < 0.004);
    const h = { bake() {}, free() { if (cv) BT.Ink.drop(cv); cv = was = on = null; }, draw(g, key, box, paint) {
      if (!key || own.call(g, 'drawImage') || own.call(g, 'save')) { was = null; paint(g); return; } const v = Stage.view, m = g.getTransform(), k = [m.a * 99, m.b * 99, m.c * 99, m.d * 99, v.W, v.H, v.dpr, v.cx, Stage.epoch || 0, pot === 'full' ? 9 : 0].concat(key);
      if (!near(on, k)) {
        const X = [box[0], box[2]].flatMap((p) => [box[1], box[3]].map((q) => m.a * p + m.c * q + m.e)), Y = [box[0], box[2]].flatMap((p) => [box[1], box[3]].map((q) => m.b * p + m.d * q + m.f)), l = Math.floor(Math.max(-30, Math.min(...X))), t = Math.floor(Math.max(-30, Math.min(...Y))), w = Math.ceil(Math.min(v.W * v.dpr + 30, Math.max(...X))) - l, d = Math.ceil(Math.min(v.H * v.dpr + 30, Math.max(...Y))) - t;
        if (w > 0 && d > 0 && (!cv || cv.width < w || cv.height < d) && !(cv && near(was, k))) { if (cv) BT.Ink.drop(cv); cv = BT.Ink.canvas(w + 2, d + 2); on = null; }
        if (!near(was, k) || g.canvas.width < 16 || !cv || cv.width < w || cv.height < d) { was = k; paint(g); return; }
        const q = cv.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, cv.width, cv.height); q.setTransform(m.a, m.b, m.c, m.d, m.e - l, m.f - t); q.save(); paint(q); q.restore(); on = k; x = l; y = t; e = m.e; f = m.f;
      }
      was = k; g.save(); g.setTransform(1, 0, 0, 1, x + Math.round(m.e - e), y + Math.round(m.f - f)); g.drawImage(cv, 0, 0); g.restore();
    } };
    list.push(h); return h;
  }
  function buildSleeper() {
    seed(271000); Z = { sprites: [], pose: steady(SNORE, SNORE_SPEED), lag: follow(5), rest: follow(9), about: 'think', since: 0, last: 0 }; const E = { rough: 0.8, step: 6 };
    // a mountain. It used to be a hoodie
    Z.hill = (o) => form('-520,90! -480,6 -400,-20 -320,-42 -240,-72 -168,-116 -104,-164 -44,-206 16,-240 70,-261 116,-268 160,-262 198,-242 234,-206 272,-160 318,-114 372,-74 432,-42 500,-14 540,90!', Object.assign({ rough: 1.2, step: 7, seed: 271010 }, o)); Z.hill = { full: Z.hill({ w: [4, 10] }), bare: Z.hill({ w: [1.4, 6.4], shade: RIM + 0.5 }) };
    // three folds: that is all that is left of it
    Z.gully = all(['560,90! 222,90! 214,-10 250,-128! 268,-60 300,-30 560,20!', '130,90! 134,0 158,-178! 172,-40 180,90!', '52,-60! 70,-130 94,-196! 102,-110 100,-20!'], blot, { step: 7 });
    // and in ink, where the moon gets to it
    { const P = []; for (const [x, y, n, d] of [[38, -196, 7, -1], [-44, -150, 7, -1], [-130, -112, 6, -1], [-226, -66, 5, -1], [150, -150, 5, 1], [232, -158, 5, 1], [306, -98, 5, 1]]) for (let i = 0; i < n; i++) { const a = x + (i - n / 2) * 9, h = 26 + 60 * Math.abs(F.hash(x + i * 7)) * (1 - Math.abs(i / n - 0.5)), q = y + 7 * Math.abs(i - n / 2) * 0.4; P.push(`${a},${q},.8 ${a + d * h * 0.14},${q + h * 0.4},3.6 ${a + d * h * 0.42},${q + h},.5`); } Z.nap = all(P, brush, { rough: 0.5 }); }
    Z.snow = form('12,-247! 66,-268 116,-275 163,-268 206,-243 247,-199! 238,-206 230,-180! 222,-212 208,-217 199,-196 190,-154! 181,-198 170,-223 156,-223 149,-210 142,-190! 136,-214 126,-229 113,-223 107,-198 99,-142! 91,-196 82,-227 68,-231 60,-218 54,-198! 47,-222 38,-238 25,-212!', { w: [2.2, 4.8], rough: 0.6, step: 5 });

    // the hood, for a scarf
    Z.collar = form('38,-150! 84,-152 126,-130 152,-92 166,-44 170,8 168,60! 128,60! 130,6 122,-36 106,-72 80,-100 44,-116!', { w: [3, 8], rough: 0.8, step: 6 });
    Z.collarSh = blot('30,-110! 80,-84 104,-40 112,10 110,60! 148,60! 152,0 140,-54 112,-100 78,-126!');
    Z.trim = all(['40,-148,1 84,-150,3.6 126,-128,4.4 152,-91,4 166,-44,3 169,20,1', '60,-134,.8 104,-112,2.6 134,-66,3 146,-10,.8', '72,-112,.8 104,-86,2.2 124,-42,.8'], brush, { rough: 0.5 }); Z.nape = blot('20,-150! 70,-130 112,-84 130,-30 134,40! 40,40! 60,-60!', E);
    // black water at its foot
    Z.hair = blot('-22,-146! -60,-158 -104,-160! -160,-184 -236,-172! -222,-146! -290,-144 -360,-120! -360,70! -60,70! -84,0 -110,-40 -104,-100 -60,-134!', { step: 6 });
    Z.flow = all(['-60,-144,1 -116,-168,9 -176,-178,1', '-80,-116,1 -160,-134,12 -262,-134,3 -360,-108,1', '-100,-78,1 -190,-86,13 -290,-62,5 -360,-40,1', '-110,-40,1 -190,-36,12 -280,-6,4 -350,30,1'], brush);
    // the face he has when he is up, put down on its side. Head space, like everything on it
    Z.face = form('-18,-114 -60,-102 -86,-68 -96,-20 -97,28 -90,72 -66,104 -26,122 10,125 46,111 74,78 88,34 92,-16 84,-68 58,-100 22,-114', { w: [1.8, 5.5], shade: 2.2, rough: 0.6 });
    Z.faceSh = blot('-130,-130! -74,-110 -82,-60 -70,-20 -82,18 -68,54 -76,84 -52,104 -30,140! -130,140!', { rough: 0.8 });
    Z.nose = form('-10,-18 -14,8 -34,28 -42,46 -34,62 -14,66 4,62 20,66 34,56 32,40 14,24 8,-18', { w: [1.6, 5], shade: 2.2, rough: 0.5 }); Z.noseSh = blot('-60,-30! -6,-10 -12,16 -26,36 -26,52 -14,58 4,54 14,80! -60,80!', { rough: 0.5 });
    Z.ear = form('86,-16! 98,-33 116,-32 124,-10 118,14 106,32 88,28!', { w: [1.8, 5], shade: 2.6, rough: 0.5 }); Z.earLn = brush('98,-16,.8 107,-22,3.8 113,-8,3.6 108,10,3.2 100,18,.8', {});
    Z.fine = all(['-60,-146,.6 -130,-166,3.6 -210,-172,.6', '-70,-132,.6 -150,-150,4.4 -250,-150,.6', '-76,-112,.6 -168,-132,4.2 -290,-122,.6', '-88,-92,.6 -190,-106,4.6 -340,-88,.6', '-98,-70,.6 -190,-78,4.2 -330,-54,.6', '-106,-48,.6 -200,-50,4 -350,-14,.6', '-112,-26,.6 -200,-22,3.6 -330,16,.6'], brush, { rough: 0.5 }); Z.fringe = blot('-104,-6! -108,-70 -84,-112 -30,-134 34,-134 82,-110 104,-64 102,-14! 92,-34 84,-52! 80,-36 66,-22! 62,-48 52,-66! 44,-48 28,-36! 24,-58 10,-76! 2,-56 -14,-44! -20,-64 -32,-76! -42,-54 -56,-38! -62,-58 -74,-70! -80,-42 -92,-26!', { rough: 0.8, step: 5 });
    Z.locks = all(['-70,-104,.4 -66,-80,5 -72,-60,.4', '-30,-120,.4 -20,-94,5 -26,-70,.4', '20,-122,.4 30,-94,5 20,-66,.4', '64,-108,.4 72,-82,5 62,-52,.4'], brush, { rough: 0.6 });

    { const print = (draw, box) => picture(Z.sprites, draw, box, { still: true, zoom: 1.04 }); Z.scarf = print((g) => { Z.collar.draw(g, C.cloth, C.ink); if (pot === 'full') Z.collar.within(g, () => Z.collarSh.fill(g, C.ink)); else Z.trim.fill(g, C.edge); }, [26, -166, 184, 76]); Z.lug = print((g) => { Z.ear.draw(g, C.pale, C.ink); Z.earLn.fill(g, C.ink); }, [74, -46, 136, 46]); Z.mask = print((g) => { Z.face.draw(g, C.pale, C.ink); Z.face.within(g, () => Z.faceSh.fill(g, C.ink)); }, [-112, -128, 104, 138]); }
    // the hood when he means it: down over his eyes like a blanket. What hangs out of it is a nose and some teeth
    Z.sack = form('128,20! 146,-20 142,-70 118,-118 76,-156 22,-182 -40,-190 -96,-176 -138,-142 -162,-96 -166,-48 -150,20!', { w: [3, 9], shade: 0.9, rough: 1, step: 6 });
    Z.sackSh = blot('-170,30! -176,-40 -160,-104! -148,-66 -128,-40 -84,-26! -70,30!', { rough: 0.8 }); Z.tug = all(['20,-150,9 -22,-164,6 -70,-164,.6', '8,-140,10 -46,-146,7 -112,-132,.6', '-8,-126,9 -58,-122,6.5 -116,-98,.6', '-26,-104,7 -66,-96,5 -112,-70,.6'], brush, { rough: 0.5 });
  }
  /* his eyes. Nobody has seen them open since October. k 0 at rest .. 1 squeezed shut; one: the other has just come open */
  function lids(g, k, one) {
    for (const d of one ? [-1] : [-1, 1]) {
      const x = d * 40, y = 4; line(g, [[x - 26, y - 5 + 3 * k, 1.6], [x - 13, y + 7 - 5 * k, 8.6], [x + 3, y + 11 - 10 * k, 10.4], [x + 17, y + 6 - 5 * k, 8.2], [x + 27, y - 6 + 3 * k, 1.6]], C.ink);
      line(g, [[x - 19, y - 15, 0.8], [x + 1, y - 10 - 3 * k, 3.6], [x + 20, y - 16, 0.8]], C.ink); if (k < 0.5) for (const u of [-0.72, 0, 0.72]) { const yy = y + 11 - u * u * 13; line(g, [[x + u * 21, yy, 6.4], [x + u * 37, yy + 17 - Math.abs(u) * 4, 0.8]], C.ink); }       // three lashes each: that is how you can tell from the back row. Screwed up tight there are none
    }
  }
  // ---- what he dreams
  function sheep(g, x, y, k, a, t) {
    at(g, x, y, a, k, () => {
      for (const [lx, d] of [[-13, 1], [-6, -1], [7, 1], [13, -1]]) line(g, [[lx, 6, 5], [lx + d * 3 * Math.sin(t * 13), 23, 4.4]], C.ink);
      const puff = [[-14, -2, 11], [-7, -11, 11], [5, -12, 12], [14, -4, 11], [8, 5, 11], [-6, 6, 11]]; for (const [e, c] of [[3.4, C.ink], [0, C.pale]]) for (const [px, py, r] of puff) dot(g, px, py, r + e, r + e, c); dot(g, 0, -2, 14, 11, C.pale);
      at(g, -21, -9, 0.2, 1, () => { dot(g, 0, 0, 9, 11, C.ink); dot(g, 9, -7, 6, 3, C.ink, 0.5); for (const q of [-3, 5]) { dot(g, q, -3, 3.4, 3.4, C.pale); dot(g, q - 0.6, -3, 1.6, 1.6, C.ink); } });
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
    for (const [x, y, r] of [[-64, -178, 5], [-76, -197, 8]]) { dot(g, x, y, (r + 3) * z, (r + 3) * z, C.ink); dot(g, x, y, r * z, r * z, bad && pot === 'full' ? C.cloth : C.pale); }
    const v = BT.Stage.view, under = v.side ? 0 : 21 / v.s, small = under ? 0.85 : 1;         // upright there is a line right below his name, and what he dreams of has to be seen under it
    at(g, -96 + jolt, -275 + Math.min(under ? 38 : 30, F.below(-275, under + 78 * small)) + Math.sin(t * 1.3) * 3, Math.sin(t * 0.9) * 0.02, z * small, () => {
      if (bad && pot !== 'full') R.cloud.black(g, C.edge); R.cloud.draw(g, bad ? C.cloth : C.pale, C.ink); R.cloud.within(g, () => {
        if (m === 'smug') {                                            // three in a row, again and again
          const u = (mt * 0.8) % 1; for (let i = 0; i < 3; i++) { const h = Math.abs(Math.sin(mt * 5 - i * 0.9)) * 7, x = -62 + i * 60, y = -2 - h; for (const [w, c, r] of [[15, C.ink, 19], [8.4, C.oh, 19]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.ellipse(x, y, r, r * 0.96, 0.2, 0, TAU); g.stroke(); } }
          if (u > 0.2) { const q = clamp((u - 0.2) / 0.16); for (const [w, c] of [[17, C.ink], [9, C.flag]]) line(g, [[-96, 6, w * 0.5], [lerp(-96, 0, q), lerp(6, -4, q), w], [lerp(-96, 96, q), lerp(6, -14, q), w * 0.6]], c); }
        } else if (m === 'dread') { const u = clamp(mt / 0.5); beast(g, 0, -2, lerp(0.5, 1.2, u) + 0.04 * Math.sin(t * 21), t); }
        else if (m === 'rattled') beast(g, 0, 0, 0.84, t);
        else { const u = (mt * 0.9) % 1, h = Math.sin(u * Math.PI); sheep(g, 4, 20 - 26 * h, 1.7, lerp(0.16, -0.16, u) * h, t); }       // he counts them. He never gets further than one
      });
    });
  }

  const QUIET = { idle: 1, smug: 1, think: 1 };                        // moods in which he listens to what you have loaded
  const raised = (p) => F.shown(p, 'hand', 'elbow', 95 * smooth(-60, -115, p.hand[1]));       // five long nails in the air: the little one stays in the window too
  function asleep(g, t, s, w, f) {
    const wake = f < 0 && w >= 0; if (wake) s = { ...s, mood: 'idle', moodT: w, load: 0 }; let p = raised(Z.pose(f >= 0 ? { ...s, mood: 'slump', moodT: f } : s, t)); const jig = s.calm ? 0 : 1, blow = f >= 0 ? 0 : s.hurt * s.hurt;
    const b = wake ? { v: 0, air: 0, held: 1, snort: 0 } : breathe(t, s), rest = Z.rest(t, QUIET[s.mood] && !wake && f < 0 ? 1 : 0), load = (s.load || 0) * rest, l3 = smooth(0.12, 0.4, load), l6 = smooth(0.42, 0.7, load), l9 = smooth(0.72, 1, load);
    if (load > 0.01) { const j = Math.sin(t * 33) * 1.4 * l9 * jig; p = F.mix(p, { x: p.x + 14 * l9 + j, turn: p.turn + 0.05 * l9, nose: Math.max(p.nose, l3), sweat: Math.max(p.sweat, l6), snore: p.snore * (1 - 0.6 * l6), bubble: p.bubble * (1 - 0.55 * l6), shake: Math.max(p.shake, 0.4 * l9), dig: Math.max(p.dig, 0.8 * l9), mouth: { ...p.mouth, w: lerp(p.mouth.w, 18, l6), open: lerp(p.mouth.open, 6, l6), l: lerp(p.mouth.l, 9, l6), r: lerp(p.mouth.r, 6, l6), low: Math.max(p.mouth.low, l9) }, puff: p.puff * (1 - 0.8 * l6), hand: [lerp(p.hand[0], 168 + j, l9), lerp(p.hand[1], -18, l9)], wrist: lerp(p.wrist, -0.3, l9), fingers: F.mix(p.fingers, F.hand.fist, l9), elbow: [lerp(p.elbow[0], 286, l9), lerp(p.elbow[1], 50, l9)] }, 1); }
    const stir = clamp((1 - s.hp) * 4) * rest, V = b.v * p.snore + p.hill + b.snort * 1.4 * p.snore, late = Z.lag(t, V), sh = (p.shake + b.snort * 0.8 * rest) * jig, hold = b.held * p.snore;
    g.save(); g.beginPath(); g.rect(-560, -620, 1120, 626); g.clip(); g.translate(noise1(t * 38, 6) * 9 * blow * jig, p.sink - 4 * blow - (Stage.view.side ? clamp(6 - Stage.view.b, 0, 60) * 0.4 : 0));      // on a phone that lies across, their window ends above the desk, and his mouth is right on it: he lies a little higher

    // ---- the mountain, and everything that has settled on it
    const lung = (x, y, o) => { o[0] = x + (x - 100) * 0.014 * V - y * p.lean + Math.sin(t * 43 + y * 0.05) * 3 * sh; o[1] = y * (1 + 0.05 * V) + Math.sin(t * 39 + x * 0.03) * 2.6 * sh; }, q = [0, 0], on = (x, y) => { lung(x, y, q); return [q[0], q[1]]; };
    Z.hill[pot].draw(g, C.cloth, C.edge, lung); Z.hill[pot].within(g, () => { if (pot === 'full') Z.gully.fill(g, C.ink, lung); else Z.nap.fill(g, C.nap, lung); }, lung); Z.snow.draw(g, C.pale, C.ink, lung);
    const top = on(118, -270), fa = 0.06 + Math.sin(t * 1.4) * 0.05 * (1 - hold) + (late - V) * 0.55 + p.flag + p.lean + b.snort * Math.sin(t * 26) * 0.5 * rest + blow * 0.4 * Math.sin(t * 31); pennant(g, t, top[0], top[1], fa, 1 - hold);
    const fallen = s.mood === 'hurt' ? s.moodT / 0.85 : s.mood === 'attack' ? (s.moodT - 0.3) / 0.8 : f >= 0 ? f / 0.8 : s.mood === 'crossed' ? s.moodT / 0.6 : b.snort > 0 && rest > 0.5 ? (1 - b.snort) * 0.9 : 2;       // half a year of dust comes loose
    if (fallen > 0 && fallen < 1) { const z = s.mood === 'hurt' || f >= 0 ? 1 : 0.62, a = on(156, -190), c = on(84, -196), d = on(222, -172); dust(g, a[0], a[1], 54 * z, fallen, 3, 1.3); dust(g, c[0], c[1], 36 * z, clamp(fallen * 1.2 - 0.12), 11, 1.6); dust(g, d[0], d[1], 42 * z, clamp(fallen * 1.15 - 0.06), 17, 1.5); }


    // ---- the head. out() is where a point of it is right now
    const ang = -0.014 * V + p.turn + Math.sin(t * 2.3) * 0.004 * (1 - hold) + stir * 0.012 * Math.sin(t * 5.7), ca = Math.cos(ang), sa = Math.sin(ang), ox = p.x, oy = p.y - 2 * V, out = (x, y) => { const dx = x - NECK[0], dy = y - NECK[1]; return [NECK[0] + ox + dx * ca - dy * sa, NECK[1] + oy + dx * sa + dy * ca]; };
    const pose = (fn) => { g.save(); g.translate(NECK[0] + ox, NECK[1] + oy); g.rotate(ang); g.translate(-NECK[0], -NECK[1]); if (p.squash > 0.01) { g.translate(-20, -16); g.scale(1 + 0.07 * p.squash, 1 - 0.13 * p.squash); g.translate(20, 16); } fn(); g.restore(); };
    const m = { ...p.mouth, t }; m.open = Math.max(0, m.open + p.puff * b.v + Math.max(0, -b.air) * Math.sin(t * 38) * 1.7 * p.snore * jig) + s.talk * 10 * Math.abs(Math.sin(t * 9)); if (hold > 0) { m.open = lerp(m.open, 8, hold); m.tongue *= 1 - hold; } if (wake) m.open = lerp(17, 2, clamp(w * 6));
    // no two breaths alike: before the second he tastes something, and its bubble gets out of hand
    const tide = ((t % TIDE) + TIDE) % TIDE, taste = s.mood === 'idle' && !wake && tide > 4.2 && tide < 5.5 ? Math.sin((tide - 4.2) / 1.3 * Math.PI) * rest : 0, proud = smooth(6.7, 8, tide) * (1 - smooth(8.7, 9.5, tide)) * rest; if (taste > 0) { m.open = lerp(m.open, 2 + 13 * Math.abs(Math.sin((tide - 4.2) * 8.2)), taste); m.tongue = 1.2; m.w -= 5 * taste; }
    const muzzle = () => { head(g, () => { g.translate(2, 90); if (m.open < 4) { const c = (m.l + m.r) / 2, pout = p.nose > 0.6 ? 1 : 0; line(g, [[-m.w - 6, m.l + 5, 1], [-m.w, m.l, 6], [-m.w * 0.4, c - 7 - 4 * pout, 7.5], [m.w * 0.4, c - 8 - 4 * pout, 7.5], [m.w, m.r, 6], [m.w + 6, m.r + 5, 1]], C.ink); if (pout) line(g, [[-m.w * 0.62, c + 7, 0.8], [0, c + 13, 5], [m.w * 0.62, c + 6, 0.8]], C.ink); } else gob(g, m); }); head(g, () => { const n = 1 + 0.05 * p.nose + Math.max(0, b.air) * 0.05 * p.snore; g.translate(0, 46); g.scale(n, n); g.translate(0, -46); Z.nose.draw(g, C.pale, C.ink); Z.nose.within(g, () => Z.noseSh.fill(g, C.ink)); }); };
    g.save(); g.translate(ox * 0.5, oy * 0.5); Z.nape.fill(g, C.ink); Z.scarf.draw(g); g.restore();
    const H = p.hair + b.snort * 0.5 * rest, sea = (x, y, o) => { const d = clamp((-30 - x) / 260), up = H > 0 ? H * (100 * d * d + 30 * d) * (1 + 0.16 * Math.sin(t * 31 + x * 0.05) * jig) : 0; o[0] = x + Math.sin(t * 1.1 + x * 0.02) * 3 * d * (1 - hold) - Math.min(0, H) * 46 * d + up * 0.24; o[1] = y + Math.sin(t * 1.25 - x * 0.022) * 4.6 * d * (1 - hold) - up; };
    const lock = (x, y, o) => { const d = clamp((y + 110) / 80); o[0] = x + Math.sin(t * 1.3 + x * 0.04) * 2.4 * d * (1 - hold) + b.air * 3 * d * p.snore; o[1] = y - clamp(H) * 18 * d; };
    pose(() => {
      if (Stage.view.side) { const o = [0, 0], to = (x, y) => { sea(x, y, o); g.lineTo(o[0], o[1]); }; g.fillStyle = C.ink; g.beginPath(); for (let x = -340; x >= -700; x -= 30) to(x, -124); to(-700, 260); to(-130, 260); to(-130, 20); g.closePath(); g.fill(); } Z.hair.fill(g, C.ink, sea); (pot === 'full' ? Z.flow : Z.fine).fill(g, C.strand, sea); if (p.hood < 0.55) head(g, () => Z.lug.draw(g));
      head(g, () => { Z.mask.draw(g); if (p.hood < 0.8) lids(g, clamp(p.nose), wake); }); muzzle();
      head(g, () => { Z.fringe.fill(g, C.ink, lock); Z.locks.fill(g, C.strand, lock); });
      if (p.sweat > 0.35) for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i * 0.36) % 1, x = 34 + i * 26 + u * 22, y = -132 + i * 16 + u * u * 62; F.drop(g, x, y, (7.8 - i * 0.6) * Math.min(1, u * 6, (1 - u) * 7) * (1 - u * 0.3), 1.2, C.snot, C.ink); }
      if (BT.Doodles) head(g, () => BT.Doodles.draw(g, t, { eyes: wake ? [[40, 0, 30]] : [[-40, 0, 27], [40, 0, 27]], mouth: [2, 90, Math.max(26, m.w)], chin: [6, 122], brow: [2, -48, 56], top: [0, -82, 58, 52], k: 1.12, own: PEN[0] }));
      if (wake) head(g, () => glare(g, 40, 0, 31 * outBack(clamp((w - 0.03) / 0.1)), { x: 0.1, y: 0.5 }, { iris: 0.8 }));       // since October
      if (p.hood > 0.02) hoodie(g, p.hood);
    });
    // ---- the bubble goes out when the air does
    const br = (7 + 27 * (1 - clamp(b.v, 0, 1))) * p.bubble * (1 + hold * 0.05 * Math.sin(t * 24) + proud * (0.42 + 0.04 * Math.sin(t * 13))) * (1 - clamp(b.snort * 3)), N = out(48, -84), bx = N[0] + br * 0.42, by = N[1] - br * 0.88; if (br > 3 && !wake && p.hood < 0.5) bubble(g, bx, by, br);
    if (b.snort > 0.25 && p.bubble > 0.5) pop(g, N[0] + 14, N[1] - 30, 1 - b.snort); if (wake && w < 0.24) pop(g, N[0] + 10, N[1] - 24, w / 0.24);
    if (p.stars > 0.05) for (let i = 0; i < 4; i++) { const a = t * 3.6 + i * TAU / 4, c = out(-56, -196), z = p.stars * (1 + 0.24 * Math.sin(a)); if (z > 0.55) zed(g, c[0] + Math.cos(a) * 82, c[1] + Math.sin(a) * 19, 21 * z, Math.sin(a) * 0.3, i % 2 ? C.snot : C.pale); }
    if (p.blast > 0.1) { const c = out(66, -46); for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3) % 1, z = (20 + 58 * u) * p.blast * (u > 0.86 ? (1 - u) / 0.14 : 1); zed(g, c[0] + 34 + u * 78, c[1] - u * 210 - 6, z, -0.12 + 0.24 * F.hash(i * 3) + Math.sin(t * 5 + i) * 0.06, C.pale); } }
    dream(g, t, s, p.dream);
    if (p.hand[1] < 52 && p.over <= 0.04) { let [x, y] = p.hand; if (p.tug > 0.01) { const h = tugged(p.hood, 92, -146), q = out(h[0], h[1]); x = lerp(x, q[0], p.tug); y = lerp(y, q[1], p.tug); } sleeve(g, x, y, p.wrist, p.elbow); const over = p.tug > 0.5; at(g, x, y, p.wrist, over ? -1.05 : 1.05, () => bones(g, p.fingers, { back: over }), 1.05); }       // he hooks four fingers over the edge from outside: we see the back of it, and the thumb stays on the cloth
    g.restore();
  }
  /* somebody got to the top. x, y where it stands, a its lean, wind 0..1 */
  function pennant(g, t, x, y, a, wind) {
    at(g, x, y, a, 1, () => { line(g, [[0, 6, 4], [0, -44, 3.4]], C.ink); const f = (u) => Math.sin(t * 5.2 - u * 4) * 4.5 * u * (0.3 + 0.7 * wind) + (1 - wind) * u * 7; for (const [e, c] of [[4.4, C.ink], [0, C.flag]]) { g.beginPath(); g.moveTo(1 - e * 0.4, -45 - e); for (const u of [0.33, 0.66, 1]) g.lineTo(1 + 38 * u + (u === 1 ? e * 2 : 0), -45 + 9.5 * u - e * (1 - u * 0.8) + f(u)); for (const u of [0.66, 0.33, 0]) g.lineTo(1 + 38 * u - (u ? 0 : e * 0.4), -26 - 9.5 * u + e * (1 - u * 0.5) + f(u)); g.closePath(); g.fillStyle = c; g.fill(); } });
  }
  function bubble(g, x, y, r) { dot(g, x, y, r + 3.4, r + 3.4, C.ink); dot(g, x, y, r, r, C.snot); if (r > 10) { line(g, [[x - r * 0.62, y - r * 0.05, 0.6], [x - r * 0.44, y - r * 0.5, r * 0.17], [x - r * 0.04, y - r * 0.7, 0.8]], C.gloss); dot(g, x + r * 0.42, y + r * 0.46, r * 0.12, r * 0.09, C.gloss, -0.7); } }
  function pop(g, x, y, k) { if (k <= 0 || k >= 1) return; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, d = 24 + 34 * outCubic(k), z = (1 - k); line(g, [[x + Math.cos(a) * d * 0.7, y + Math.sin(a) * d * 0.7, 0.6], [x + Math.cos(a) * d, y + Math.sin(a) * d, 8 * z], [x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * 1.3, 0.5]], C.ink); dot(g, x + Math.cos(a + 0.35) * d * 1.1, y + Math.sin(a + 0.35) * d * 1.1, 4.4 * z + 1, 4.4 * z + 1, C.ink); dot(g, x + Math.cos(a + 0.35) * d * 1.1, y + Math.sin(a + 0.35) * d * 1.1, 2.8 * z, 2.8 * z, C.snot); } }
  /* the hood comes over from behind and is pulled down over his eyes, the way you do it with a blanket. In the space of the face, so it goes where that goes
     k 0 down his neck .. 1 at his nose. HEM runs from the desk, along his nose, through his fist and down to the neck; what lies below it stays out in the cold */
  const HEM = [[-86, 34, 9], [-70, -22, 12], [-44, -78, 13], [-12, -124, 12], [28, -150, 11], [78, -138, 11], [116, -96, 12], [138, -44, 12], [148, 24, 10]], over = (k) => [(1 - clamp(k)) * 0.7, lerp(0.42, 1, outBack(clamp(k))) + Math.max(0, k - 1)];
  const tugged = (k, x, y) => { const [a, z] = over(k), c = Math.cos(a) * z, d = Math.sin(a) * z; x -= NECK[0]; y -= NECK[1]; return [NECK[0] + 34 + x * c - y * d, NECK[1] - 14 + x * d + y * c]; };
  function hoodie(g, k) {
    const [a, z] = over(k); at(g, NECK[0] + 34, NECK[1] - 14, a, z, () => {
      g.translate(-NECK[0], -NECK[1]); g.save(); g.beginPath(); g.rect(-420, -420, 900, 560); HEM.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip('evenodd');
      if (pot !== 'full') Z.sack.black(g, C.edge); Z.sack.draw(g, C.cloth, C.ink); Z.sack.within(g, () => { Z.sackSh.fill(g, C.ink); Z.tug.fill(g, C.nap); }); if (pot === 'full') line(g, [[-128, -134, 1], [-84, -164, 7], [-22, -176, 1]], C.snot); g.restore();
      line(g, [[-62, -10, 3], [-50, -44, 13], [-28, -82, 16], [4, -120, 17], [34, -138, 13], [74, -126, 10], [106, -90, 8], [124, -48, 4]], C.ink);
      for (const [e, w, col] of [[10, 1, C.ink], [0, 1, C.cloth], [0, 0.36, C.pale]]) line(g, HEM.map(([x, y, r]) => [x, y, r * w + e]), col);
    });
  }

  /* ================================================================ AWAKE
     HEAD space: 0,0 between his eyes; the head hangs at scene 6,-168. The left half of the picture sleeps, the right half does not.
       x y turn size     lid 0 open .. 1 shut, wide, iris, wince: the awake eye      two 0..1 how far the other one is open      cross both look at his nose
       brow, ang [sleeping, awake] up and slant (+ angry)       mouth see gob
       wave + stands up, - breaks over him       wild
       type 1 the hand lies on the desk .. 0 it is hand wrist fingers elbow. The first half of the way it leaves, the second half it arrives: never both
       pry 0 the other hand is on the page .. 1 it holds the sleeping eye open. The same trick      over the hand passes over the page
       drool sweat sink lead grip */
  const LIPS = { w: 44, l: 8, r: 1, open: 0, sag: 3, tongue: 0, teeth: 1, low: 0, o: 0 };
  const STARE = {
    idle: { x: 0, y: 0, turn: 0, size: 1, lid: 0, wide: 0, iris: 1, wince: 0, two: 0, cross: 0, brow: [0, 0], ang: [0, 0], mouth: LIPS, wave: 0, wild: 0, type: 1, hand: [204, 64], wrist: 0, fingers: SHAKE, elbow: [280, 90], back: 0, pry: 0, over: 0, drool: 1, sweat: 0, sink: 0, lead: [0, 0, 0], grip: 0.5},
    /* now you be quiet */
    smug: (mt, t) => ({ x: -4, y: -26 + 26 * ant(mt, 0.2), turn: -0.09 + 0.07 * ant(mt, 0.2), lid: 0.3, brow: [3, 15], ang: [0, -0.25], mouth: { ...LIPS, w: 42, l: 5, r: -9 }, wave: -0.08, type: 0, hand: [86, 20 + Math.sin(t * 2) * 1.5], wrist: -0.46, fingers: HUSH, elbow: [232, 44], back: 1}),
    /* thinking is hard on an eye that has been up for two minutes */
    think: (mt, t) => { const k = mt % 3.6, nod = track(k, [[0.75, 0], [2, 1], [2.12, 1], [2.2, 0, 1], [3.6, 0]]); return { x: 4, y: 40 * nod, turn: 0.1 + 0.12 * nod, lid: 0.94 * nod, wide: k > 2.12 && k < 2.6 ? 0.2 : 0, lead: [0.35, -0.95, 0.95 * (1 - nod)], brow: [2, 14 - 14 * nod], mouth: { ...LIPS, w: 30, l: 6, r: 3, open: 7 * nod }, type: 0, hand: [178 + Math.sin(t * 13) * 4, -186 + 40 * nod + Math.cos(t * 13) * 3], wrist: -0.46, back: 1, fingers: { curl: [0.28 + 0.16 * Math.sin(t * 13), 0.26, 0.32, 0.4], spread: 0.8, thumb: -0.8, tuck: 0.3, lean: 0 }, elbow: [264, -62 + 20 * nod], wave: 0.05 * Math.sin(t * 13) }; },
    rattled: (mt, t) => ({ x: -4 + Math.sin(t * 35) * 1.4, y: -10 + 22 * ant(mt), turn: 0.05 - 0.08 * ant(mt), size: 1 - 0.04 * ant(mt), wide: 0.24, iris: 0.5, two: 0.36, brow: [15, 24], ang: [-0.4, -0.5], mouth: { ...LIPS, w: 27, l: 5, r: 7, open: 21 + Math.sin(t * 29) * 2, sag: 0, low: 1 }, wave: 0.85 - 1.2 * ant(mt), wild: 0.6, type: 0, hand: [184 + Math.sin(t * 37) * 2, -112], wrist: 0.12, fingers: { curl: [0, 0, 0.03, 0.08], spread: 0.55, thumb: -0.7, tuck: 0.1, lean: 0 }, elbow: [264, 6], sweat: 1, grip: 1}),
    /* one half of him is in agony. The other half has not noticed */
    hurt: (mt, t, s) => { const b = force(s), k = 1 - smooth(0.45, 1.2, mt) * 0.6, q = mt > 0.32 && !Stage.calm ? Math.sin(t * 31) : 0; return { x: -14 - 26 * b * k + q * 2, y: -6 - 10 * b * k, turn: -0.15 - 0.24 * b * k + q * 0.012, size: 1 + 0.03 * b, wince: 1, two: 0, iris: 0.5, lead: [0.35 * Math.cos(t * 9), 0.35 * Math.sin(t * 9), 0.9], brow: [0, -9], ang: [0, 0.5], mouth: { ...LIPS, w: 41, l: 9, r: -9 * b, open: 22 + 24 * b * k, sag: -6, tongue: 1.1, low: 1 }, wave: 0.55 * b * k, wild: 1.2 * b * k, type: 0, hand: [198 + q * 2, -126 - 36 * b * k], wrist: 0.46, fingers: { curl: [0.22, 0.05, 0.3, 0.1], spread: 1.35, thumb: -1.1, tuck: 0.4, lean: 0 }, elbow: [268, 0], drool: 1, sweat: 0.6 * b, grip: 1}; },
    /* he is asleep. Honestly. Look */
    dread: (mt, t) => { const k = mt < 1.3 ? mt : 0.55 + (mt - 1.3) % 1.7, peek = track(k, [[0.02, 0], [0.12, 1, 1], [0.56, 1], [0.64, 0.45], [0.98, 0.45], [1.05, 1, 1]]); return { x: 22 - 20 * ant(mt, 0.16), y: 30 - 44 * ant(mt, 0.16), turn: 0.42 + Math.sin(t * 37) * 0.006 - 0.3 * ant(mt, 0.16), lid: peek, iris: 0.5, lead: [0, -0.4, 0], brow: [2, peek < 0.9 ? 12 : 2], ang: [0, -0.3], mouth: { ...LIPS, w: 23, l: 5, r: 2, open: 7 + 3 * Math.sin(t * 5), o: 0.6 }, wave: -0.5, type: 0, hand: [158, -50], wrist: -0.3, fingers: { curl: [0.04, 0.02, 0.05, 0.1], spread: 0.04, thumb: -0.25, tuck: 0.1, lean: -0.06 }, elbow: [262, 40], back: 1, sweat: 1, grip: 0}; },
    /* you have not seen the other one yet. Neither has he. It is stuck */
    windup: (mt, t) => { const k = smooth(0.24, 0.95, mt), j = Stage.calm ? 0 : k; return { x: 4 + Math.sin(t * 41) * 1.5 * j, y: 14, turn: -0.05, size: 1.1, wide: 0.12, iris: 0.6, two: 0.44 * k * (1 + 0.12 * Math.sin(t * 17) * j), brow: [15 * k, -8], ang: [0.2 * k, 0.8], mouth: { ...LIPS, w: 38, l: 4, r: 3, open: 13, sag: 0, low: 1 }, wave: -0.16, wild: 0.25 * j, type: 0, hand: [190 + Math.sin(t * 43) * 2 * j, -150 + Math.sin(t * 39) * 2 * j], wrist: 0.3, fingers: F.hand.claw, elbow: [274, -24], pry: smooth(0, 0.3, mt), grip: 1}; },
    /* it is a yawn. It is still the worst thing you have ever seen */
    attack: (mt) => ({ x: track(mt, [[0, 4], [0.2, 16], [0.3, -14, 1], [1.1, 0]]), y: track(mt, [[0, 12], [0.2, 30], [0.3, -72, 1], [0.8, -62], [1.15, 0]]), size: track(mt, [[0, 1.1], [0.2, 1], [0.3, 1.2, 1], [0.8, 1.17], [1.15, 1]]), turn: track(mt, [[0, -0.05], [0.2, 0.12], [0.3, -0.1, 1], [1.1, 0]]), wide: 0.2, iris: 0.45, two: track(mt, [[0, 0.44], [0.2, 0.2], [0.3, 0.5, 1], [0.8, 0.4], [0.92, 0, 1]]), brow: [18, 18], ang: [0.4, 0.4], mouth: { ...LIPS, w: track(mt, [[0, 32], [0.2, 26], [0.3, 40, 1], [0.8, 38], [1.1, 40]]), l: 2, r: 0, open: track(mt, [[0, 14], [0.2, 8], [0.3, 92, 1], [0.8, 84], [1.08, 0]]), o: mt < 1 ? 1 : 0, sag: 0, tongue: 1, low: 0.8 }, wave: track(mt, [[0, -0.16], [0.2, 0.5], [0.32, -0.5, 1], [1.1, 0]]), wild: 0.5, type: 0,
      hand: track(mt, [[0, [190, -150]], [0.2, [204, -206]], [0.3, [198, -44], 1], [0.82, [200, -40]], [1.15, [290, 64]]]), wrist: track(mt, [[0, 0.3], [0.2, 0.5], [0.3, -2.02, 1], [0.82, -1.98], [1.15, -0.3]]), fingers: { curl: [0.04, 0, 0.03, 0.1], spread: 1, thumb: -1, tuck: 0.2, lean: 0 }, elbow: track(mt, [[0.2, [272, -70]], [0.3, [318, -124], 1], [0.82, [320, -116]], [1.15, [370, 90]]]), over: mt > 0.25 ? track(mt, [[0.82, 1], [1.15, 0]]) : 0, pry: track(mt, [[0.02, 1], [0.24, 0]]), drool: 0, grip: 1}),
    roar: (mt, t) => { const k = smooth(0, 0.35, mt); return { x: Math.sin(t * 43) * 1.4, y: -46 * k, turn: -0.12 + Math.sin(t * 2.4) * 0.03, size: 1.05, lid: 1, brow: [10, 18], ang: [0, -0.2], mouth: { ...LIPS, w: 45, l: -2, r: -6, open: (90 + Math.sin(t * 21) * 4) * k, o: 0.55, sag: 2, tongue: 1, low: 1 }, wave: 0.42, wild: 0.35, type: 0, hand: [206, -196 + Math.sin(t * 19) * 2], wrist: 0.2, fingers: F.hand.fist, elbow: [272, -78], drool: 0, grip: 1}; },
    /* first things first. And then the eye, all at once */
    yawn: (mt, t) => { const k = smooth(0, 0.3, mt) * (1 - smooth(0.68, 0.88, mt)), q = mt > 0.9 ? Math.exp(-(mt - 0.9) * 6) : 0; return { x: Math.sin(t * 43) * 1.2 * k, y: -48 * k + 6 * q, turn: -0.13 * k, size: 1 + 0.05 * k + 0.05 * q, lid: track(mt, [[0.02, 0], [0.16, 1], [0.88, 1], [0.93, 0, 1]]), wide: 0.4 * q, iris: 1 - 0.5 * q, brow: [10 * k, 18 * k + 10 * q], mouth: { ...LIPS, w: lerp(44, 46, k), l: lerp(8, -2, k), r: lerp(1, -6, k), open: 92 * k, o: 0.55 * k, sag: 2, tongue: 1, low: k }, wave: 0.42 * k + 0.3 * q, wild: 0.3 * k + 0.5 * q, type: 0, hand: [206, lerp(60, -198, clamp(k * 1.05))], wrist: 0.2, fingers: F.hand.fist, elbow: [272, lerp(120, -78, clamp(k * 1.05))], drool: 0, grip: 1}; },
    /* the eye goes, then the rest of him. See FALL: after that he is the mountain again */
    dying: (mt, t) => { const j = Math.exp(-mt * 9), n = smooth(0.16, 0.74, mt), k = inCubic(clamp((mt - 0.74) / (FALL - 0.74))); return { x: -10 * j + 10 * n * (1 - k) - 44 * k, y: -8 * j + 12 * n + 60 * k, turn: -0.12 * j + 0.14 * n * (1 - k) - 0.92 * k, size: 1 + 0.06 * k, lid: clamp(1.06 * n + 0.1 * Math.sin(mt * 24) * (1 - n) * n), wide: 0.3 * j, iris: 0.6, two: 0, brow: [12 * j, 20 * j + 8 * n], ang: [0, -0.4], mouth: { ...LIPS, w: 34, l: 8, r: 3, open: 26 * j + 13 * n, sag: 8, tongue: 0.6 }, wave: 0.6 * j - 0.2 * n + 0.9 * k, wild: j, type: 0, hand: [210, lerp(-86, 64, smooth(0.12, 0.7, mt))], wrist: 0.3 + 0.5 * n, fingers: F.mix(F.hand.open, HANG, n), elbow: [276, lerp(10, 100, n)], grip: 1 - n}; },
    /* there is something on his face. Both of them have noticed */
    crossed: (mt, t) => { const j = Math.exp(-mt * 8.5), k = smooth(0.34, 0.62, mt); return { x: 26 * j, y: 16 * j, turn: 0.17 * j + 0.02, wide: 0.14, iris: 0.6, two: 0.42 * smooth(0.05, 0.16, mt), cross: smooth(0.1, 0.2, mt), brow: [12, 15], ang: [-0.35, -0.35], mouth: { ...LIPS, w: 19, l: 8, r: 7, open: 0 }, wave: -0.3 * j, wild: 0.8 * j, type: 0, hand: [lerp(204, 172, k), lerp(64, -40, k)], wrist: -0.62, fingers: HUSH, elbow: [274, 40], back: 1, grip: 0.8}; },
  };
  const STARE_SPEED = { idle: 0.5, hurt: 0.05, dread: 0.16, attack: 0.07, rattled: 0.16, windup: 0.42, roar: 0.22, smug: 0.3, think: 0.3, dying: 0.08, crossed: 0.05, yawn: 0.1 };

  function buildAwake() {
    seed(273000); M = { sprites: [], pose: steady(STARE, STARE_SPEED), look: F.gaze(300), rest: follow(8), lag: follow(7), heavy: follow(9), heavyX: follow(7) }; const E = { rough: 0.8, step: 6 };
    M.body = form('-560,340! -540,30 -492,-70 -414,-134 -322,-168 -226,-178 -130,-166! 130,-166! 226,-182 322,-172 414,-136 492,-70 540,30 560,340!', { w: [4, 10], rough: 1.2, step: 8 });
    M.bodySh = all(['250,-200! 290,-130 262,-70 300,-10 286,340! 580,340! 560,0 480,-90 400,-150!', '-420,-150! -380,-90 -404,-30 -372,340! -330,340! -346,-20 -330,-90 -350,-170!'], blot, E);
    // and in ink the light on his shoulders
    M.nap = merge(feather('-560,60 -492,-70 -414,-134 -322,-168 -226,-178 -150,-170', { n: 54, len: [14, 62], w: 8, dir: 1.25, flat: 1 }), feather('150,-170 226,-182 322,-172 414,-136 492,-70 556,60', { n: 46, len: [8, 36], w: 6, dir: 1.9, flat: 1 })); M.hem = all(['-160,-158,1 -116,-104,4.4 -56,-46,4 0,-26,1', '-136,-170,.8 -92,-112,3.4 -44,-58,.8', '164,-158,.8 118,-98,2.8 58,-44,2.6 4,-24,.8'], brush, { rough: 0.6 });
    M.cast = blot('-150,-200! -120,-110 -150,-50 -120,20 -60,60 20,70 120,40 196,-20 170,-100 200,-200!', E);
    M.cowl = form('-176,-166! -150,-196 -100,-196 -72,-150 -40,-92 0,-64 44,-92 78,-150 106,-200 156,-198 182,-166! 150,-110 104,-52 50,-16 0,-4 -50,-16 -104,-54 -150,-110', { w: [3, 8], rough: 0.9, step: 6 });
    M.cowlSh = all(['-150,-176! -118,-120 -70,-60 -20,-30 0,-28! 0,-64 -40,-92 -80,-150 -110,-190!', '190,-190! 150,-120 104,-60 50,-26 0,-14 0,-40! 50,-60 90,-110 120,-180!'], blot, E);
    // the wave that comes after a mountain. Hair, really
    M.wave = form('62,98! 108,112 150,100 188,60 208,4 208,-54 190,-108 150,-148 94,-170 28,-178 -40,-175 -104,-162 -160,-136 -204,-96 -222,-56! -200,-66 -184,-84 -160,-96 -134,-106 -108,-114 -80,-116! -96,-70 -90,20! 0,60!', { w: [2, 5], rough: 1, step: 6 });
    M.flow = all(['128,100,1 174,46,8 185,-28,11 165,-92,12 112,-136,12 36,-156,11 -42,-153,9 -114,-132,7 -172,-98,4 -208,-66,.8', '100,94,1 142,30,7 152,-30,10 134,-82,11 88,-120,11 26,-134,1'], brush, { rough: 0.9, step: 6 });
    M.fine = all(['118,98,.8 178,50,3.6 200,-28,4.6 178,-100,5 120,-146,4.6 36,-170,4 -48,-168,3 -120,-148,2.4 -182,-112,.6', '112,97,.8 166,44,3.4 186,-26,4.2 164,-92,4.4 110,-134,4 32,-156,3.4 -52,-155,2.6 -124,-134,.6', '106,96,.6 154,38,2.8 170,-26,3.6 150,-84,3.6 102,-122,3.2 28,-142,2.6 -40,-142,.6', '100,94,.6 142,32,2.2 154,-26,2.8 136,-76,2.8 92,-110,2.4 30,-128,.6'], brush, { rough: 0.7, step: 6 });
    M.scalp = blot('60,98! 110,96 140,60 150,-10 134,-74 90,-118 30,-138 -24,-138 -72,-120 -100,-84 -108,-40 -105,14! -88,24! 0,60!', { rough: 0.8, step: 6 });
    // a long face. The jaw goes down with the mouth
    M.face = form('-18,-114 -60,-102 -86,-68 -95,-20 -94,28 -85,68 -62,101 -26,122 10,125 46,111 74,78 88,34 92,-16 84,-68 58,-100 22,-114', { w: [1.8, 5.5], shade: 0.6, rough: 0.6 });
    M.cheek = brush('30,-113,.6 58,-100,2.6 84,-68,3.6 92,-16,4 88,34,4 74,78,3.4 46,110,2.6 14,124,.6', { rough: 0.5 });
    M.half = merge(blot('10,-140! 4,150! 150,150! 150,-140!'), feather('10,-120 8,-40 6,40 4,126', { n: 30, len: [5, 17], w: 5, dir: Math.PI, flat: 1 }));       // the border between the half that sleeps and the half that does not
    M.ear = form('-88,-6! -100,-26 -118,-26 -126,-6 -120,18 -106,36 -90,34!', { w: [1.8, 5], shade: 2.4, rough: 0.5 }); M.earLn = brush('-98,-10,.8 -108,-16,3.2 -115,-2,3 -109,16,2.6 -100,24,.8', { rough: 0.3 });
    M.nose = form('-10,-18 -14,8 -34,28 -42,46 -34,62 -14,66 4,62 20,66 34,56 32,40 14,24 8,-18', { w: [1.6, 5], shade: 0.8, rough: 0.5 }); M.noseSh = blot('6,-40! 4,-10 12,18 2,36 8,50 -2,58! -44,56! -40,80! 60,80! 60,-40!');
    M.lid = form('-76,0 -66,-20 -44,-28 -22,-20 -12,2 -26,16 -46,21 -66,15', { w: [1.4, 4], shade: 1.5, rough: 0.5 });
    M.bag = brush('-76,29,.8 -49,42,5.4 -21,31,.8');
    // what does not bend is painted once, and then it is a picture. The hand on the page is one while it rests
    const print = (draw, box, zoom = 1.04) => picture(M.sprites, draw, box, { still: true, zoom });
    M.bulk = print((g) => { if (pot !== 'full') M.body.black(g, C.edge); M.body.draw(g, C.cloth, C.ink); M.body.within(g, () => { if (pot === 'full') M.bodySh.fill(g, C.ink); else M.nap.fill(g, C.nap); }); }, [-574, -200, 574, 90], 1); M.neck = print((g) => { if (pot !== 'full') M.cowl.black(g, C.edge); M.cowl.draw(g, C.cloth, C.ink); M.cowl.within(g, () => { if (pot === 'full') M.cowlSh.fill(g, C.ink); else M.hem.fill(g, C.nap); }); }, [-190, -214, 196, 10], 1);
    M.back = print((g) => { M.scalp.fill(g, C.ink); M.ear.draw(g, C.pale, C.ink); M.earLn.fill(g, C.ink); }, [-138, -148, 160, 112], 1.08); M.mask = print((g) => { M.face.draw(g, C.pale, C.ink); M.face.within(g, () => { M.half.fill(g, C.half); if (pot !== 'full') M.cheek.fill(g, C.on); }); }, [-108, -128, 104, 138], 1.08);
    M.snout = print((g) => { M.nose.draw(g, C.pale, C.ink); M.nose.within(g, () => M.noseSh.fill(g, C.ink)); }, [-54, -30, 48, 80], 1.08); M.calm = [hold(M.sprites), hold(M.sprites)];
  }
  /* a long night, in red: each one comes in from the rim and forks. list: [angle, how far in] */
  const veins = (g, x, y, r, list) => { for (const [a, l] of list) { const c = Math.cos(a), d = Math.sin(a), p = (k, j) => [x + c * r * k - d * j, y + d * r * k + c * j]; for (const q of [-1, 1]) line(g, [[...p(1.05, 0), 4.6], [...p(1 - l * 0.45, 0), pot === 'full' ? 3.6 : 2.4], [...p(1 - l, q * r * 0.17), 0.8]], C.vein); } };
  /* wide open, and it has been a long night. o: lid 0..1 from above, iris, wide, wince */
  function glare(g, x, y, r0, look, o = {}) {
    if (r0 < 2) return; const r = r0 * (1 + 0.5 * (o.wide || 0)), lid = clamp(o.lid || 0);
    if (o.wince > 0.5) { for (const [w, c] of pot === 'full' ? [[19, C.ring], [9.5, C.pale]] : [[21, C.ink], [13, C.on]]) line(g, [[x + r * 0.95, y - r * 0.5, w * 0.2], [x + r * 0.1, y - 5, w], [x - r * 0.62, y + 3, w * 1.05, 1], [x + r * 0.06, y + 9, w * 0.9], [x + r * 0.9, y + r * 0.48, w * 0.2]], c); return; }
    const rim = lerp(8.6, 6, smooth(0.8, 1, lid));
    dot(g, x, y, r + rim, r + rim, C.ring); dot(g, x, y, r + rim * 0.46, r + rim * 0.46, C.ink); dot(g, x, y, r, r, C.pale);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
    veins(g, x, y, r, [[0.4, 0.46], [2.5, 0.44], [3.5, 0.52], [4.5, 0.4], [5.6, 0.5]]);
    const px = x + look.x * r * 0.54, py = y + look.y * r * 0.54, i = r * 0.42 * lerp(0.62, 1, clamp(o.iris === undefined ? 1 : o.iris)), q = r * 0.15 * lerp(0.55, 1, clamp(o.iris === undefined ? 1 : o.iris)); dot(g, px, py, i + 2.8, i + 2.8, C.ink); dot(g, px, py, i, i, C.iris); dot(g, px, py, q, q, C.ink); dot(g, px - i * 0.42, py - i * 0.44, i * 0.2, i * 0.2, C.pale);
    if (lid > 0.02) {                                                   // a blue lid that has not been used much lately. h: how far it is down in the middle
      const e = Math.min(1, lid * 1.02), h = y - r * 1.04 + r * 1.62 * e, bend = lerp(-0.2, 0.42, e) * r; g.fillStyle = C.lid; g.beginPath(); g.moveTo(x - r * 1.2, y - r * 1.3); g.lineTo(x + r * 1.2, y - r * 1.3); g.lineTo(x + r * 1.2, h - bend); g.quadraticCurveTo(x, h + bend, x - r * 1.2, h - bend); g.fill();
      if (e > 0.96) { g.beginPath(); g.moveTo(x - r * 1.2, h - bend); g.quadraticCurveTo(x, h + bend, x + r * 1.2, h - bend); g.lineTo(x + r * 1.2, y + r * 1.3); g.lineTo(x - r * 1.2, y + r * 1.3); g.closePath(); g.fill(); }          // shut: the lower lid is there too, and all there is between the two is one dark crescent
      if (e > 0.5) line(g, [[x - r * 0.7, h - bend - r * 0.34 * e, 0.8], [x, h - r * 0.42 * e, 3.4], [x + r * 0.7, h - bend - r * 0.34 * e, 0.8]], C.on); if (e > 0.5 && pot === 'full') line(g, [[x - r * 0.66, y - r * 0.44, 0.6], [x - r * 0.34, y - r * 0.74, 5], [x + r * 0.06, y - r * 0.84, 0.8]], C.pale);
      line(g, [[x - r * 1.1, h - bend * 0.8, 4], [x, h, e > 0.96 ? 13 : 8], [x + r * 1.1, h - bend * 0.8, 4]], e > 0.96 ? C.on : C.ink);
    }
    g.restore(); ring(g, x, y, r);
  }
  /* the one that is not up yet. k 0 shut .. 1 open: it is stuck, and it comes off in strings */
  function sleepy(g, k, look, iris, wide, t) {
    if (k < 0.05) { M.lid.draw(g, C.pale, C.ink); { const run = clamp(Math.sin(t * 0.9) * 3 - 1.2), x = -45 + run * 9 * Math.sin(t * 11), y = -4 + run * 3 * Math.sin(t * 7.3); if (run > 0.06) line(g, [[x - 11, y - 4, 0.6], [x - 1, y - 11, 2.8 * run], [x + 10, y - 5, 0.6]], C.ink); } line(g, [[-82, 0, 1], [-68, 14, 7], [-46, 20, 9], [-24, 14, 7], [-10, 0, 1]], C.ink); M.bag.fill(g, C.ink); return; }
    const x = -45, y = 0, r = 31 * (0.8 + 0.2 * clamp(k)) * (1 + 0.3 * wide); dot(g, x, y, r + 7.5, r + 7, C.rim); dot(g, x, y, r + 4, r + 4, C.ink); dot(g, x, y, r, r, C.pale); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
    veins(g, x, y, r, [[0.2, 0.46], [2.6, 0.48], [3.9, 0.42], [5.2, 0.46]]);
    const px = x + look.x * r * 0.52, py = y + look.y * r * 0.52, i = r * 0.4 * lerp(0.62, 1, iris); dot(g, px, py, i + 2.6, i + 2.6, C.ink); dot(g, px, py, i, i, C.iris); dot(g, px, py, i * 0.34, i * 0.34, C.ink); dot(g, px - i * 0.42, py - i * 0.44, i * 0.2, i * 0.2, C.pale);
    if (k < 1) { const h = lerp(y + r * 0.7, y - r - 6, k); g.fillStyle = C.pale; g.beginPath(); g.moveTo(x - r * 1.3, y - r * 1.4); g.lineTo(x + r * 1.3, y - r * 1.4); g.lineTo(x + r * 1.3, h - 6); g.quadraticCurveTo(x, h + r * 0.3, x - r * 1.3, h - 6); g.fill(); line(g, [[x - r * 1.1, h - 4, 3], [x, h + r * 0.13, 8], [x + r * 1.1, h - 4, 3]], C.ink); if (k > 0.1 && k < 0.96) for (const u of [-0.5, -0.05, 0.42]) { const x0 = x + u * r, y1 = y + Math.sqrt(1 - u * u) * r; line(g, [[x0, h, 4.4], [x0 + 1.4, (h + y1) / 2, 2 * (1 - k) + 0.8], [x0, y1, 4.4]], pot === 'full' ? C.snot : C.ink); } }
    g.restore(); ring(g, x, y, r);
  }

  function awake(g, t, s, w0) {
    s = acting(w0, s); const w = s.calm ? 99 : w0, jig = s.calm ? 0 : 1, blow = s.hurt * s.hurt, rest = M.rest(t, QUIET[s.mood] && w > W.done ? 1 : 0), idle = s.mood === 'idle' ? rest : 0, load = (s.load || 0) * rest, l3 = smooth(0.1, 0.4, load), l6 = smooth(0.42, 0.7, load), l9 = smooth(0.7, 1, load);
    let p = raised(M.pose(s, t));
    if (load > 0.01) { const j = Math.sin(t * 34) * 1.3 * l9 * jig, peek = l3 * ((t * 0.9) % 1 < lerp(0.3, 0.75, load) ? 1 : 0); p = F.mix(p, { x: p.x + 14 * l9 + j, y: p.y - 12 * l9, turn: p.turn + 0.09 * l9, size: p.size * (1 - 0.05 * l9), wide: Math.max(p.wide, 0.16 * l6), iris: lerp(p.iris, 0.62, l6), lid: p.lid * (1 - l6), lead: [lerp(p.lead[0], 0.05, peek), lerp(p.lead[1], 1, peek), Math.max(p.lead[2], peek)], brow: [p.brow[0] + 6 * l9, p.brow[1] + 14 * l6], ang: [p.ang[0], lerp(p.ang[1], -0.5, l6)], mouth: { ...p.mouth, w: lerp(p.mouth.w, 30, l6), l: lerp(p.mouth.l, 9, l6), r: lerp(p.mouth.r, 9, l6), open: Math.max(p.mouth.open, 11 * l9), low: Math.max(p.mouth.low, l9), sag: 0 }, sweat: Math.max(p.sweat, l6), wave: p.wave + 0.2 * l9, bubble: p.bubble * (1 - l6), type: Math.min(p.type, 1 - l9), hand: [lerp(p.hand[0], 142 + j, l9), lerp(p.hand[1], -12, l9)], wrist: lerp(p.wrist, -0.5, l9), fingers: F.mix(p.fingers, F.hand.fist, l9), elbow: [lerp(p.elbow[0], 250, l9), lerp(p.elbow[1], 44, l9)], grip: Math.max(p.grip, l9) }, 1); }
    // ---- the other eye. From now on there is no half of him left that you could wait for
    const u2 = both(t), E = peel(s.calm && u2 >= 0 ? 9 : u2), full = smooth(0.5, 0.75, u2); if (E > 0) {
      const m = s.mood, plain = m !== 'dread' && m !== 'dying' && m !== 'hurt', pull = u2 < 0.6 ? 1 : Math.exp(-(u2 - 0.6) * 5), calmly = m === 'idle' ? full : 0;
      p = F.mix(p, { two: plain ? Math.max(p.two, E) : m === 'hurt' ? 1.12 * full : (1 - p.lid) * full, lid: m === 'roar' ? p.lid * (1 - full) : p.lid, wide: p.wide + (plain ? 0.14 * full : 0), iris: plain ? p.iris * (1 - 0.3 * full) : p.iris, bubble: 0, drool: p.drool * (1 - full), size: p.size * (1 + 0.05 * full + 0.03 * pull * full), y: p.y + 6 * full, brow: [p.brow[0] + (plain ? 13 : m === 'hurt' ? 26 : 0) * full, p.brow[1] + (plain ? 5 * full : 0)], wave: p.wave + 0.22 * full + 0.6 * pull * full, wild: Math.max(p.wild, 0.12 * full, pull * full), pry: p.pry * (1 - full), grip: Math.max(p.grip, 0.85 * full), mouth: { ...p.mouth, open: lerp(p.mouth.open, 9, calmly), low: Math.max(p.mouth.low, calmly), l: lerp(p.mouth.l, 2, calmly), sag: p.mouth.sag * (1 - full) } }, 1);
    }
    // ---- the part where he sits up, and up, and up
    const wy = track(w, [[W.lift, 72], [0.5, -10, 1], [0.6, 4], [W.gone, -58], [W.back, -58], [W.land, 42], [W.land + 0.05, 42], [W.land + 0.17, -9], [W.land + 0.32, 0]]), wx = track(w, [[W.lift, -44], [0.5, 0, 1]]), wr = track(w, [[W.lift, -0.96], [0.5, 0.1, 1], [0.62, 0.02], [W.gone, 0], [W.back, 0.1], [W.land, -0.11], [W.land + 0.05, -0.11], [W.land + 0.19, 0.035], [W.land + 0.34, 0]]), wz = track(w, [[W.lift, 0.94], [0.5, 1, 1], [W.gone, 1], [W.back, 1.08], [W.land, 1.17], [W.land + 0.05, 1.17], [W.land + 0.19, 0.98], [W.land + 0.34, 1]]), by = track(w, [[W.lift, 240], [0.52, 30, 1], [0.62, 36], [W.gone, -30], [W.back, -30], [W.land, 22], [W.land + 0.05, 22], [W.land + 0.2, -4], [W.land + 0.36, 0]]);
    const br = Math.sin(t * 0.9);
    const size = 1.06 * p.size * wz * (1 - blow * 0.04), hx = 6 + p.x + wx + noise1(t * 34, 2) * 10 * blow * jig + Math.sin(t * 0.42) * 3 * rest, hy = -168 + p.y + wy - br * 2 - s.beat * 3 - 5 * blow, turn = -0.05 + p.turn + wr + Math.sin(t * 0.55) * 0.018 * rest, ct = Math.cos(turn), st = Math.sin(turn), out = (x, y) => [hx + (x * ct - y * st) * size, hy + (x * st + y * ct) * size];
    g.save(); g.beginPath(); g.rect(-560, -620, 1120, 626); g.clip(); if (p.sink) g.translate(0, p.sink);
    if (w < 0.54) { const k = clamp((w - W.lift) / 0.17), fall = (x, y, o) => { o[0] = x + (x - 100) * 0.3 * k; o[1] = y * (1 - inCubic(k) * 0.96); }; Z.hill[pot].draw(g, C.cloth, C.edge, fall); Z.snow.draw(g, C.pale, C.ink, fall); }
    if (w < 0.95) { const k = (w - W.lift) / 0.56; dust(g, -196, -150, 96, k, 3, -0.3); dust(g, 214, -170, 110, clamp(k * 1.12 - 0.05), 23, -0.3); dust(g, 40, -268, 96, clamp(k * 1.05), 31, -0.2); }       // what was the snow, behind him
    // ---- the mountain stands up
    const slow = M.heavy(t, p.y * 0.3), side = M.heavyX(t, p.x * 0.35); g.save(); g.translate(side, br * -3 + by + slow); M.bulk.draw(g); if (wy > -160) M.body.within(g, () => { g.translate(hx - 6, wy * 0.6); M.cast.fill(g, C.ink); }); M.neck.draw(g);
    g.restore();
    if (w < 0.72) { const k = (w - W.lift) / 0.34; dust(g, -170, -14, 54, k, 23, 0.1); dust(g, 176, -14, 60, clamp(k * 1.1 - 0.05), 31, 0.1); }

    // ---- the head
    const late = M.lag(t, turn), roll = (p.wave + (late - turn) * 0.9 + (w < W.land + 0.6 ? track(w, [[W.lift, 0.6], [0.6, -0.4], [W.back, 0.9], [W.land, -0.75], [W.land + 0.2, 0.3], [W.land + 0.4, -0.08], [W.land + 0.55, 0]]) : 0)), wild = p.wild * jig, foot = [118, 62];
    const surf = (x, y, o) => { const dx = x - foot[0], dy = y - foot[1], r = Math.hypot(dx, dy), k = clamp((r - 40) / 330), a = (roll * 0.5 + Math.sin(t * 1.15 - k * 2.6) * 0.045 + wild * 0.1 * Math.sin(t * 27 - k * 7)) * k * k * 1.7, c = Math.cos(a), d = Math.sin(a), z = 1 + 0.012 * Math.sin(t * 0.9 - k * 3) * k; o[0] = foot[0] + (dx * c - dy * d) * z; o[1] = foot[1] + (dx * d + dy * c) * z; };
    const m = { ...p.mouth, t }; m.open = Math.max(0, m.open) + s.talk * 15 * Math.abs(Math.sin(t * 10)); const drop = Math.max(0, m.open - 8) * 0.86, jaw = (x, y, o) => { const k = smooth(34, 112, y); o[0] = x * (1 - drop * 0.0011 * k); o[1] = y + drop * k; };
    const see = M.look(s, t, hx, hy), L0 = w < W.yawn ? [0, 0.42, 1] : p.lead, eye = { x: lerp(see.x, L0[0], L0[2]), y: lerp(see.y, L0[1], L0[2]) }, shut = blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' ? 1 : 0;
    at(g, hx, hy, turn, size, () => {
      M.wave.draw(g, C.ink, C.ink, surf); (pot === 'full' ? M.flow : M.fine).fill(g, C.strand, surf);
      M.back.draw(g);
      if (drop < 0.05) M.mask.draw(g); else { M.face.draw(g, C.pale, C.ink, jaw); M.face.within(g, () => { M.half.fill(g, C.half, jaw); if (pot !== 'full') M.cheek.fill(g, C.on, jaw); }, jaw); }
      // eyes: one that has not blinked yet, one that has not started
      const nose = p.cross; sleepy(g, p.two, { x: lerp(eye.x, 0.95, nose), y: lerp(eye.y, 0.45, nose) }, p.iris, p.wide, t); glare(g, 52, -6, 35, { x: lerp(eye.x, -0.95, nose), y: lerp(eye.y, 0.45, nose) }, { lid: Math.max(p.lid, shut), wide: p.wide + (w < W.yawn ? 0.14 : 0), iris: p.iris, wince: p.wince });
      const b = p.brow, e = p.ang; line(g, [[-80, -39 - b[0] * 0.8 - e[0] * 8, 1], [-55, -46 - b[0], 9], [-22, -36 - b[0] * 0.9 + e[0] * 13, 3]], C.ink); line(g, [[21, -60 - b[1] * 0.9 + e[1] * 13, 2.4], [52, -74 - b[1], 8.4], [90, -57 - b[1] * 0.8 - e[1] * 9, 1.4]], C.on);
      M.snout.draw(g);
      g.save(); g.translate(0, 92); if (m.open < 4) { const mid = (m.l + m.r) * 0.32 - 2, W2 = m.w; line(g, [[-W2 - 5, m.l + 7, 1], [-W2, m.l, 5], [-W2 * 0.4, lerp(m.l, mid, 0.7), 6.4], [9, mid, 6]], C.ink); line(g, [[5, mid, 1.4], [W2 * 0.45, lerp(mid, m.r, 0.5), 5.4], [W2, m.r, 4.6], [W2 + 6, m.r + (m.r < -4 ? -6 : 2), 1]], C.on); } else gob(g, Object.assign(m, { split: 1 })); g.restore();
      // the sleeping half goes on doing what it did
      if (p.drool > 0.05 && w > W.land) { const x = -m.w + 3, y = 92 + m.l + 2 + drop * 0.3, sw = Math.sin(t * 1.3) * 5 + (late - turn) * 60, l = (44 + 10 * Math.sin(t * 0.7)) * p.drool; for (const [z, c] of [[7, C.ink], [0, C.snot]]) line(g, [[x, y, 6 * p.drool + z], [x + sw * 0.3 - 1, y + l * 0.45, 3 + z], [x + sw * 0.7, y + l * 0.84, 4 + z], [x + sw, y + l, 9 * p.drool + z]], c); dot(g, x + sw, y + l + 1, 5.4 * p.drool, 6 * p.drool, C.snot); dot(g, x + sw - 1.6, y + l - 1, 1.5, 2, C.gloss); }
      if (p.sweat > 0.6) for (let i = 0; i < 4; i++) { const u = (t * 1.1 + i * 0.27) % 1, right = i % 2; F.drop(g, right ? 74 + u * 26 : -84 - u * 18, -66 + i * 7 + u * u * 96, (8.4 - i * 0.6) * Math.min(1, u * 6) * (1 - u * 0.4), right ? 1.1 : 2.04, C.snot, C.ink); }
      if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-45, 0, 27], [52, -6, 31]], mouth: [0, 90 + (m.o > 0.5 ? 0 : -2), Math.max(28, m.w)], chin: [4, 122 + drop], brow: [0, -72, 58], top: [-4, -112, 70, 56], k: 1.16, own: PEN[full > 0.3 ? 2 : 1] });
    });
    // ---- hands. One at a time comes and goes
    const T = clamp(p.type), P = clamp(p.pry), late1 = w < W.done ? 1 - smooth(W.eye + 0.04, W.done, w) : 0; if (T > 0.5 && w > W.eye) { const y = (1 - (T - 0.5) * 2) * 120 + late1 * 120 + Math.max(0, p.over) * 700, live = idle * (1 - l3 * 0.6) * jig * (t % 5.2 < 2.4 ? 1 : 0); at(g, 186, -38 + y - (Stage.view.side ? Math.max(0, 10 - Stage.view.b) : 0), 0.05, -0.8, () => { const lift = (i) => live * 0.7 * Math.max(0, Math.sin(t * 9 - i * 0.9)); M.calm[1].draw(g, y ? null : [lift(0), lift(1), lift(2), lift(3), Stage.view.side ? 1 : 0], [-440, -160, 140, 84], (g) => paw(g, t, { grip: 0.42, shadow: 0, lift, free: 0 })); }, 0.8); }
    if (T < 0.5 && p.hand[1] < 44 && p.over <= 0.04 && w > W.land) { const [x, y0] = p.hand, y = y0 + (1 - clamp((0.5 - T) * 2)) * 190; sleeve(g, x, y, p.wrist, [p.elbow[0], p.elbow[1] + y - y0]); if (l9 > 0.5) { const c = [84, -58]; line(g, [[c[0], c[1], 9], [lerp(c[0], x, 0.6), lerp(c[1], y, 0.5) + 10, 9], [x - 34, y - 34, 8]], C.ink); line(g, [[c[0], c[1], 3.6], [lerp(c[0], x, 0.6), lerp(c[1], y, 0.5) + 10, 4], [x - 34, y - 34, 3.6]], C.pale); } at(g, x, y, p.wrist, p.back > 0.5 ? -1.08 : 1.08, () => bones(g, p.fingers, { back: p.back > 0.5 }), 1.08); }
    /* the other hand holds the sleeping eye open: first finger on the upper lid, second one on the lower. It is on his own face, so what we see is the back of it; the thumb is up, the other two are folded */
    if (P > 0.5) { const k = (P - 0.5) * 2, e = out(-45, 0), z = 1.02, r = 34 * size * lerp(0.62, 1, p.two), A = 1.22, x = e[0] - 149 * z + (1 - outCubic(k)) * -120, y = e[1] + 75 * z + (34 - r) * 0.2 + (1 - outCubic(k)) * 190; sleeve(g, x, y, A - 0.3, [-318, -34 + (1 - k) * 120], -1); at(g, x, y, A + 0.012 * Math.sin(t * 39) * jig, z, () => bones(g, F.mix(PRY, { spread: lerp(1.9, 2.5, clamp(p.two * 2)), lean: 0.52 }, 1), { back: true }), z); }
    g.restore();
  }

  /* ================================================================ who is on */
  function him(g, t, s) { const w = up(t, s), o = nods(t), f = o >= FALL ? o - FALL : fell(w, s); if (o >= 0 && o < FALL) awake(g, t, { ...s, mood: 'dying', moodT: o }, 99); else if (o >= 0 || lying(w, s)) asleep(g, t, s, w, f); else awake(g, t, s, w); }

  /* the hand that comes down flat on your page: on what he takes for the alarm. Halfway between there and gone it is up in the air, it does not slide over the paper */
  function slap(g, t, p, mt) {
    const o = clamp(p.over), v = Stage.view, down = v.side ? o * clamp((p.hand[1] + 130) / 80) : 0, x = p.hand[0] + 22 * down, y = p.hand[1] - 4 * o * (1 - o) * 80 - down * (Math.max(0, -v.b) - 8), a = p.wrist + 0.3 * down;      // down: across it is the edge of the desk he hits, and the hand comes down flatter, or his fingers would be cut off below it
    sleeve(g, x, y, a, p.elbow); at(g, x, y, a, -1.14, () => bones(g, down ? { ...p.fingers, spread: lerp(p.fingers.spread, 0.5, down) } : p.fingers, { back: true, shade: false }), 1.14);
  }
  function hisHand(g, t, s) {
    const o = nods(t); let w = up(t, s); const f = o >= FALL ? o - FALL : fell(w, s), q = corner(112, -4), jig = s.calm ? 0 : 1, going = o >= 0 && o < FALL; if (Stage.view.side) { const v = Stage.view; q.x = Math.min(q.x, -140); if (!v.flip) q.x = Math.max(q.x, Math.min(-118, (v.rest - v.cx - 9 * v.z) / v.s + 46)); q.y += 8; }      // across there is less room between the desk and his face. His thumb stays out of his mouth
    if (going) { s = { ...s, mood: 'dying', moodT: o }; w = 99; }
    if (!going && (o >= 0 || lying(w, s))) {
      const wake = f < 0 && w >= 0; if (wake) s = { ...s, mood: 'idle', moodT: w, load: 0 }; const p = Z.pose(f >= 0 ? { ...s, mood: 'slump', moodT: f } : s, t), k = t % 7.9, load = QUIET[s.mood] ? smooth(0.7, 1, s.load || 0) : 0, lift = Math.max(s.lift, wake ? smooth(W.lift - 0.09, W.lift, w) : 0), u = smooth(0, 1, lift), out = Stage.view.side ? Math.max(190, q.x - Stage.view.l + 110) : 190;
      const runs = (i) => Math.max(p.twitch * Math.max(0, Math.sin(t * 9.5 - i * 1.1)), !wake && s.mood === 'idle' && k > 5 && k < 5.9 && i > 1 ? Math.max(0, Math.sin((k - 5) * 14 - (3 - i) * 0.7)) : 0, clamp(lift * 2.4 - (3 - i) * 0.16)) * jig;
      if (u < 0.985 && p.drag < 0.98) { const d = p.drag * p.drag, v = wake ? 0 : breathe(t, s).v * p.snore, hop = (f >= 0 ? Math.exp(-f * 7) * Math.abs(Math.sin(f * 19)) : s.hurt * s.hurt) * 15 * jig; at(g, q.x - u * out - d * 330 - v, q.y - u * 250 - Math.sin(u * Math.PI) * 26 + d * 10 - v * 1.8 - hop, -0.5 * u - d * 0.1 + v * 0.008 - hop * 0.004, 0.88, () => paw(g, t, { grip: Math.max(p.dig * 0.8 + s.hurt * 0.3, load), lift: runs, shadow: 1 - u * 3, free: u })); }
      if (p.over > 0.04) slap(g, t, p, s.moodT); return;
    }
    s = acting(w, s); const p = M.pose(s, t), away = s.calm ? 0 : w < W.land - 0.07 ? 1 : 1 - inCubic(clamp((w - W.land + 0.07) / 0.09)), lift = Math.max(s.lift, clamp(p.pry * (1 - smooth(0.5, 0.75, both(t))) * 2), away, s.mood === 'dying' ? smooth(0.6, 0.9, s.moodT) : 0), u = smooth(0, 1, lift), high = Math.max(s.lift, away) > 0 ? 250 : 44, l9 = QUIET[s.mood] ? smooth(0.7, 1, s.load || 0) : 0, land = w - W.land, out = Stage.view.side && high > 99 ? Math.max(190, q.x - Stage.view.l + 110) : 190, slam = land > 0 && land < 0.4 && !s.calm ? Math.exp(-land * 9) : 0;
    /* when it goes to his eye it leaves to the side, where its arm is. Only a page that flies takes it up into the air */
    if (u < 0.985) at(g, q.x - u * out, q.y - u * high - Math.sin(u * Math.PI) * 26 + slam * 6 - s.hurt * s.hurt * 9 * jig, -0.5 * u, 0.94 + slam * 0.08, () => { const o = { free: u, grip: Math.max(p.grip, l9, slam), shadow: 1 - u * 3, lift: (i) => { const k = (t * 0.8 % 3.3) * 3.4 - (3 - i) * 0.6; return Math.max(s.mood === 'idle' && k > 0 && k < 1 && w > W.done ? Math.sin(k * Math.PI) * 0.8 * jig : 0, clamp(lift * 2.4 - (3 - i) * 0.16)); } }; M.calm[0].draw(g, u > 0 || slam > 0 ? null : [o.grip, 0, 1, 2, 3].map((v, i) => (i ? o.lift(v) : v)).concat(Stage.view.side ? 1 : 0), [-440, -160, 140, 84], (g) => paw(g, t, o)); });
    if (slam > 0.05) for (let i = 0; i < 7; i++) { const a = Math.PI * (0.1 + 0.8 * i / 6), r = 70 + 90 * (1 - slam); line(g, [[q.x + 6 + Math.cos(a) * r, q.y - Math.sin(a) * r * 0.5, 0.6], [q.x + 6 + Math.cos(a) * (r + 22), q.y - Math.sin(a) * (r + 22) * 0.5, 9 * slam], [q.x + 6 + Math.cos(a) * (r + 52 * slam), q.y - Math.sin(a) * (r + 52 * slam) * 0.5, 0.6]], C.ink); }
    if (p.over > 0.04) slap(g, t, p, s.moodT);
  }

  const student = (g, t, s) => twice(g, s, () => him(g, t, s)), studentHand = (g, t, s) => twice(g, s, () => hisHand(g, t, s));

  /* ================================================================ */
  function build() { nap = Object.assign({}, FRESH); L = {}; buildRoom(); buildSleeper(); buildAwake(); L.night.paint(); [...Z.sprites, ...M.sprites].forEach((q) => { if (q.pot !== 'full') q.bake(); }); }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...Z.sprites, ...M.sprites].forEach((q) => q.free()); R = Z = M = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.moe = { moods: ['crossed'], sleeve: true, solo: true, palette: PALETTE, build, free, classroom, student, studentHand };
})(window.BT = window.BT || {});

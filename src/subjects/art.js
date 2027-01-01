/* TIC TAC GO: Art. Dot across the desk, and Mona Leer, not for sale.

     STUDIO   the classroom: one baked layer, a white canvas and nothing on it
     DOT      poses, then parts, then draw
     GALLERY  the world: a pink wall, the painted valley inside the frame, and phase two's running paint
     MONA     poses, the frame, then parts, then draw
     STROKE   telegraph and attack, in page space
   The echo: one measures you with a thumb, the other has been looking at you for five hundred years. The centre parting
   and the mole on the left cheek cross over. Dot never smiles. Mona has all of the smiles Dot did not use. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, hatch, bristles, spatter, Shape } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner } = F, Stage = BT.Stage;
  /* where a hand rests. Across that is the lower edge of the window, right beside your heart: out is how far its little finger reaches from the middle of the hand, so that all four of them lie in the open, and up how much higher the hand lies than others do. In a very narrow window it also goes up a little, because your candy is right below it */
  const beside = (dx, dy, out, up = 0) => { const v = Stage.view, q = corner(dx, dy); if (v.side) { q.x = (v.rest - v.cx) / v.s + out; q.y -= up + (v.hero[2] < 280 * v.z ? 9 : 0); } return q; };

  const C = { ink: '#16100a', deep: '#1f55d6', hot: '#e0288a', accent: '#d9a520', pale: '#f5e6c4' };
  const RED = '#d3231b';                                             // the foe's own color, for what she does to your marks
  const KID = { fill: PAPER, ink: INK, nail: INK, hi: PAPER }, KID2 = { fill: C.pale, ink: INK, nail: C.hot, hi: PAPER };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  /* over a small page the picture comes closer: this much of each side is gone then, 0 .. -34. Whatever has to be seen whole moves in by as much, and so does the arm that acts */
  const tight = () => { const v = Stage.view; return Math.max(-34, Math.min(0, (v.side ? (v.flip ? v.r - v.safe.right / v.s * 0.5 : (v.pl - v.cx) / v.s) : v.r) - 237)); };          // across it is the page that ends the window, or half a notch
  const narrow = (p, hand, elbow, f = 1) => { const n = tight() * f; if (!n) return p; const k = n * smooth(90, 170, p[hand][0]), q = (a) => [a[0] + k, ...a.slice(1)]; return { ...p, [hand]: q(p[hand]), [elbow]: q(p[elbow]) }; };
  const mirror = (s) => s.replace(/(^|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');
  const say = (g, str, x, y, size, turn, color, font = 'Hand') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  /* a thrown splash of paint: fat lobes with a few long tongues, and its droplets */
  function splat(r, sd, n = 13, o = {}) {
    const R = rnd(sd), a = [], q0 = R() * TAU;
    for (let i = 0; i < n; i++) {
      const q = q0 + (i + R.range(-0.2, 0.2)) / n * TAU, w = 0.42 / n * TAU, out = r * (R() < 0.34 ? R.range(1.25, 1.75) : R.range(0.82, 1.06)), inn = r * R.range(0.58, 0.72), k = o.flat || 1;
      a.push(`${Math.cos(q - w) * inn},${Math.sin(q - w) * inn * k}`, `${Math.cos(q - w * 0.45) * out * 0.9},${Math.sin(q - w * 0.45) * out * 0.9 * k}`, `${Math.cos(q + w * 0.2) * out},${Math.sin(q + w * 0.2) * out * k}`, `${Math.cos(q + w * 0.7) * out * 0.86},${Math.sin(q + w * 0.7) * out * 0.86 * k}`);
    }
    return a.join(' ');
  }

  /* follow(rate)(t, target): eases towards the target, so what only the idle does can fade out when a mood begins */
  function follow(rate) { let v = null, lead = 0, last = 0; return (t, to) => { const dt = t - last, k = 1 - Math.exp(-dt * rate * 1.6); last = t; if (v === null || dt <= 0 || dt > 0.4) return (lead = v = to); lead += (to - lead) * k; v += (lead - v) * k; return v; }; }

  /* force()(mood seconds, s): how hard the blow was, 0 a scratch .. 1. s.hurt falls by itself, so its top is remembered until the next one */
  function force() { let top = 0, last = 9; return (mt, s) => { if (mt < last) top = 0; last = mt; top = Math.max(top, s.hurt); return clamp((top - 0.35) / 0.6); }; }
  const kidHit = force(), monaHit = force();
  /* the last mood plays once and is then held at `rest` seconds, still there to be melted. Whoever sees the boss out may start that mood
     from the beginning again, and nobody should lose the same thing twice */
  function once(rest) {
    let seen = null, raw = 0, eff = 0;
    return (s, t) => {
      if (s.mood !== 'dying') { seen = null; return s; }
      if (seen === null || t < seen) eff = s.moodT; else if (t > seen) eff += Math.max(0, s.moodT - raw);
      seen = t; raw = s.moodT; return Object.assign({}, s, { moodT: Math.min(eff, rest) });
    };
  }
  const leaving = once(1.65);

  /* ================================================================ MOVING
     A pose says where everything belongs, WAY says how it gets there: [seconds it waits, how hard it is pulled, how soon it is quiet again (1: no
     overshoot), how far it goes the wrong way first]. A new mood lets go of the distance like a spring, every part by itself: eyes, head, elbow, hand,
     wrist, and the hat last. Keyframes stay where they were put, and nothing ever pops. 'cut' is for what is there or not there */
  const WAY = {
    eyes: [0, 44, 0.9, 0], face: [0.03, 30, 0.6, 0], head: [0.035, 20, 0.48, 0.4], body: [0.055, 15, 0.52, 0.3], elbow: [0.015, 20, 0.6, 0.35], hand: [0.05, 19, 0.5, 0.55], sweep: [0.05, 19, 0.56, 0.4], wrist: [0.085, 21, 0.32, 0.7],
    fingers: [0.06, 28, 0.62, 0], loose: [0.09, 13, 0.24, 0.4], soft: [0, 17, 1, 0], far: [0, 30, 1, 0], cut: [0.03],
  };
  const flat = (a, out = []) => { if (typeof a === 'number') out.push(a); else for (const k in a) flat(a[k], out); return out; };
  const fold = (a, v, q = { i: 0 }) => { if (typeof a === 'number') return v[q.i++]; if (Array.isArray(a)) return a.map((b) => fold(b, v, q)); const o = {}; for (const k in a) o[k] = fold(a[k], v, q); return o; };
  /* one step of a spring that wants to be at 0, worked out exactly, so it does not matter how long the step is: [x from x, x from v, v from x, v from v] */
  function spring(w, z, dt) { const a = z * w, d = w * Math.sqrt(1 - Math.min(0.9999, z * z)), e = Math.exp(-a * dt), c = Math.cos(d * dt), s = Math.sin(d * dt) / d; return [e * (c + a * s), e * s, -e * w * w * s, e * (c - a * s)]; }
  /* base: a complete pose. poses: {mood: what differs, or (seconds in it, t, s) => what differs}. part: which WAY each key goes. tempo: {mood: [faster, wind back, quiet, {key: [faster, quiet]}]}.
     returns pose(s, t, mood?, seconds?). Asked at some other time than the last one (somebody takes a picture for the yearbook), it answers without losing its place */
  function mover(base, poses, part, tempo = {}) {
    const keys = Object.keys(base), off = {}, vel = {}, free = {}; let now = null, hold = null, mood = null, since = 0, was = 0, last = 0, stray = -1;
    const want = (m, mt, t, s) => { const p = poses[m]; return F.mix(base, typeof p === 'function' ? p(mt, t, s) : p, 1); };
    function pose(s, t, m = s.mood, mt = s.moodT) {
      if (!poses[m]) m = 'idle'; if (now && t === last && m === mood && mt === was) return now;
      const goal = want(m, mt, t, s);
      if (now && t < last - 1e-4) { const again = stray >= 0 && t > stray && t - stray < 0.4; stray = t; if (!again) return goal; now = null; } stray = -1;
      const fresh = m !== mood || mt < was - 1e-4, dt = now ? Math.min(4, !fresh ? Math.max(t - last, mt - was) : t > last && t - last < 0.1 ? Math.min(mt, t - last) : mt) : 0; if (!now) { now = goal; mood = m; was = mt; last = t; since = 9; for (const k of keys) { off[k] = flat(goal[k]).fill(0); vel[k] = off[k].slice(); free[k] = 1; } return now; }      // (a small act that ends in the middle of a mood hands over to it: then one frame has gone by, not the whole age of the mood)
      if (fresh) { pose.from = mood; hold = now; since = 0; for (const k of keys) free[k] = 0; } mood = m; was = mt; last = t; since += dt; const [fast0, wind, quiet0, own] = tempo[m] || [1, 1, 1], out = {}; pose.mood = m; pose.since = since;
      for (const k of keys) {
        const [wait0, pull, z0, back] = WAY[part[k] || 'head'], mine = own && own[k], fast = fast0 * (mine ? mine[0] : 1), quiet = quiet0 * (mine ? mine[1] : 1), wait = wait0 / fast; if (!pull) { out[k] = since >= wait || !hold ? goal[k] : hold[k]; continue; }
        if (since < wait) { out[k] = hold[k]; continue; }
        const g = flat(goal[k]), x = off[k], v = vel[k], two = g.length === 2, w0 = pull * fast; let step = dt; if (!free[k]) { const h = flat(hold[k]); for (let i = 0; i < g.length; i++) { x[i] = h[i] - g[i]; v[i] = x[i] * back * wind * w0; } free[k] = 1; step = since - wait; }
        let q = null; for (let i = 0; i < g.length; i++) { if (x[i] === 0 && v[i] === 0) continue; if (!q || two) q = spring(two ? w0 * (part[k] === 'sweep' ? (i ? 0.78 : 1.35) : i ? 1.16 : 0.86) : w0, Math.min(1, z0 * quiet), step); const a = x[i], b = v[i]; x[i] = a * q[0] + b * q[1]; v[i] = a * q[2] + b * q[3]; if (Math.abs(x[i]) < 1e-4 && Math.abs(v[i]) < 1e-3) x[i] = v[i] = 0; g[i] += x[i]; }      // sideways and up arrive at different times: a hand moves in an arc
        out[k] = fold(goal[k], g);
      }
      return (now = out);
    }
    pose.since = 9; pose.mood = 'idle'; pose.from = 'idle'; return pose;
  }
  /* something that hangs on something else and is always late: (t, where the other one is) -> where this one is */
  function late(pull, quiet) { let x = null, v = 0, last = 0; const f = (t, to) => { const dt = t - last; last = t; if (x === null || dt < 0 || dt > 0.3) { x = to; v = 0; } else if (dt > 0) { const [a, b, c, d] = spring(pull, quiet, dt), o = x - to; x = to + o * a + v * b; v = o * c + v * d; } return x; }; f.kick = (n) => { v += n; }; return f; }
  const pulse = (u, a, b, c, d) => smooth(a, b, u) * (1 - smooth(c, d, u));       // up between a and b, down between c and d

  /* ================================================================ COLOUR
     s.flood 0 is ink on paper, and that is how it stays for most of a fight. In the last quarter of her health (up to about 0.3) one thing changes, and it is the canvas she never touched: a stain of ochre comes up behind her,
     slowly and without a rim. All the rest waits for the last blow (flood 1) and comes at once then, one wet front on the heels of the other, out from her face, where you hit her */
  const WASH = [0.03, 0.5, 0.54, 0.58, 0.62, 0.66], REACH = [[70, 400], [90, 310], [60, 300], [130, 560], [60, 280], [10, 340]], CANVAS = 0, SMOCK = 1, HAT = 2, ROOM = 3, PAINT = 4, SKIN = 5;
  const wet = { k: [0, 0, 0, 0, 0, 0], t: -1, at: null, on: -1 };
  function seep(g, t, s) {
    const f = s.flood || 0; if (t !== wet.t) {
      const dt = t - wet.t, jump = dt < 0 || dt > 0.3; wet.t = t; wet.on = -1;
      for (let i = 0, open = true; i < 6; i++) { const k = wet.k[i]; if (f < WASH[i]) wet.k[i] = 0; else if (jump) wet.k[i] = 1; else if (open && !(i === CANVAS ? L.tint : L.loud).dirty) wet.k[i] = Math.min(1, k + dt / (i === CANVAS && f < WASH[1] ? 1.3 : 0.24)); if (wet.k[i] > 0 && wet.k[i] < 1) wet.on = i; if (wet.k[i] < (i === CANVAS ? 0.02 : 0.22) && f >= WASH[i]) open = false; }
    }
    if (wet.on >= 0) wet.at = g.getTransform();
  }
  function front(g, i, pad) {
    const [a, b] = REACH[i], k = wet.k[i], r = lerp(a, b, k * (1.3 - 0.3 * k)) + pad, n = 30; g.beginPath();
    for (let j = 0; j < n * 2; j++) { const q = j / (n * 2) * TAU, z = j % 2 ? 0.9 + 0.05 * F.hash(j * 7 + i) : 1 + 0.13 * F.hash(j * 13 + i * 5); g.lineTo(Math.cos(q) * r * z, -196 + Math.sin(q) * r * z * 0.9); } g.closePath();
  }
  /* what moves but does not bend is painted once and stamped, one picture for every color it can have. cel(list, colors, draw(g, color), box, zoom) -> { color: picture }. They go on a list, and are let go with the scene */
  const cel = (list, colors, draw, box, zoom = 1.2) => { const o = { live: draw }; for (const c of colors) list.push(o[c] = F.sprite((g) => draw(g, c), box, { still: true, zoom })); return o; };
  const press = (g, set, c) => (set[c] ? set[c].draw(g) : set.live(g, c));            // the dark rim of a wash is there for a moment only: no picture of that
  /* paint(colour) in the old colour, in the new one, or half way from one to the other. a colour of null: nothing there */
  function wash(g, i, old, now, paint) {
    const k = wet.k[i], p = (c) => { if (c) paint(c); }; if (k <= 0 || k >= 1 || !wet.at) return p(k >= 1 ? now : old);
    const m = g.getTransform(); p(old); for (const [pad, c] of [[7, INK], [0, now]]) { g.save(); g.setTransform(wet.at); front(g, i, pad); g.clip(); g.setTransform(m); p(c); g.restore(); }
  }
  const tint = (i, old, now) => (wet.k[i] >= 0.5 ? now : old);         // for things too small to watch
  const skin = () => (wet.k[SKIN] >= 0.5 ? KID2 : KID);

  let R = null, D = null, W = null, M = null, L = null;               // room, Dot, gallery, Mona, layers
  let inWorld = false;                                                // which of the two pictures was drawn last (the page dressing needs to know)

  /* ================================================================ STUDIO
     Evening in the art room. One lamp is on, and all it shows is a canvas with nothing on it. Everything else has to be looked for. From the back to the front:
       the next room    a hall with a tiled floor, and at the end of it somebody who was painted a long time ago and watches (Mona. Dot has not met her yet)
       the wall         the same bowl three times, the rule, a plaster boy whom the class has improved, and paint that goes on arriving
       the canvas       lit from the left. Her own shadow falls on it, and that one moves with her (cast)
     Painted three times per size and kept: L.room ink on paper, L.tint with the ochre canvas, L.loud with everything. Nothing under the edge of the desk is in those pictures. Where things hang depends on how much of the wall this glass shows (hung) */
  const TILT = 0.055;
  const tilted = (g, fn) => { g.save(); g.translate(0, -180); g.rotate(TILT); g.translate(0, 180); fn(); g.restore(); };

  const SHEET = [[-168, -420], [180, -424], [190, -14], [-178, -8]], DUSK = '#40372e';       // DUSK: what stands furthest back. One finds it at the second look, and the negative of a blow swallows it
  const trace = (g, q) => { g.beginPath(); for (const [x, y] of q) g.lineTo(x, y); g.closePath(); };
  function hung(v) {
    const r = Math.min(v.r, 392), l = Math.max(v.l, -392), top = v.t + (v.side ? 24 : 22) / v.s;      // top: where the rule under her name ends
    if (r > 320) return { r, l, top, lamp: [l + 46, top + 40, 0.94], bowls: [[l + 124, -206, 0.05, 0.8], [l + 46, -142, -0.05, 0.84], [l + 126, -112, -0.03, 0.8]], eaten: [3, 2, 0], hall: [192, r - 112, 240, -158], label: [214, -236, 0.94], rule: [r - 57, top + 58, 0.84], bust: [r - 60, -62, 1.02] };
    if (r > 260) return { r, l, top, lamp: [l + 26, top + 24, 0.7], bowls: [[l + 34, -216, -0.05, 0.68], [l + 31, -150, 0.05, 0.68], [l + 36, -86, -0.03, 0.66]], eaten: [3, 2, 0], hall: [192, r + 30, 242, -158], label: [239, -248, 1.12], rule: null, bust: [r - 36, -58, 0.98] };
    return { r, l, top, lamp: null, bowls: [[l + 20, -262, -0.05, 0.62]], eaten: [2], hall: [192, r + 30, r - 12, -142], label: [184, -236, 1.02], rule: null, bust: null };
  }
  /* the next room. X, Y are measured from the middle of it, z is how far away: 1 where we stand, 4.4 the wall at its end */
  function paintHall(g, [x0, x1, vx, vy], c) {
    const P = (X, Y, z) => [vx + X / z, vy + Y / z], F = -vy, far = 4.4, W2 = 176, T = -250, glow = c ? c.hot : PAPER, quad = (q, color) => { trace(g, q); g.fillStyle = color; g.fill(); };
    g.save(); g.beginPath(); g.rect(x0, -440, x1 - x0, 450); g.clip(); g.fillStyle = INK; g.fillRect(x0, -440, x1 - x0, 450);
    quad([P(-W2, T, far), P(W2, T, far), P(W2, F, far), P(-W2, F, far)], c ? '#1a2c66' : DUSK);
    const Z = [1, 1.16, 1.38, 1.68, 2.1, 2.8, far], n = 6; for (let i = 0; i < Z.length - 1; i++) for (let k = 0; k < n; k++) if ((i + k) % 2) { const a = -W2 + k * W2 * 2 / n, b = a + W2 * 2 / n; quad([P(a, F, Z[i]), P(b, F, Z[i]), P(b, F, Z[i + 1]), P(a, F, Z[i + 1])], i > 3 ? (c ? c.deep : DUSK) : c ? c.deep : PAPER); }      // tiles, and the furthest ones are only known to be there
    for (const [X, Y] of [[-W2, T], [W2, T], [W2, F], [-W2, F]]) { const a = P(X, Y, far), b = P(X, Y, 0.9); brush(`${a[0]},${a[1]},1 ${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2},2.2 ${b[0]},${b[1]},4`, { rough: 0.5 }).fill(g, c ? c.pale : PAPER); }
    for (const [s, a, b] of [[1, 1.26, 1.62], [1, 2, 2.9], [-1, 1.9, 2.7]]) { const q = [P(s * W2, -96, a), P(s * W2, -96, b), P(s * W2, 24, b), P(s * W2, 24, a)], m = [0, 1].map((i) => q.reduce((h, p) => h + p[i], 0) / 4), at1 = (k) => q.map((p) => [m[0] + (p[0] - m[0]) * k, m[1] + (p[1] - m[1]) * k]); quad(at1(1), c ? c.accent : PAPER); quad(at1(0.86), INK); quad(at1(0.62), c ? c.hot : DUSK); }      // whoever hangs on the side walls is seen from the side
    // she has the end wall to herself, and a little lamp of her own
    const [mx, my] = MONA(vx, vy); at(g, mx, my, 0, 1, () => { g.fillStyle = glow; g.fillRect(-9, -33, 18, 3.4); g.fillRect(-1.4, -38, 2.8, 6); g.fillStyle = c ? c.accent : PAPER; g.fillRect(-19, -26, 38, 50); g.fillStyle = c ? c.deep : DUSK; g.fillRect(-16, -23, 32, 44); dot(g, 0, -1, 11, 14, INK); blot('-11,0! -12.5,12 -16,22! 16,22! 12.5,12 11,0!', { rough: 0.3, step: 2 }).fill(g, INK); dot(g, 0, 1, 6.9, 10, c ? c.pale : '#9c907c'); blot('-3,9! 3,9! 4,14! 9,22! -9,22! -4,14!', { rough: 0.2, step: 2 }).fill(g, c ? c.pale : '#9c907c'); brush('-4.6,6,.4 0,7.6,1.3 4.6,5.4,.4', { rough: 0.1, step: 1.5 }).fill(g, INK); });
    g.restore(); brush(`${x0},-440,7 ${x0 + 1},-200,5 ${x0 - 1},10,7`, { rough: 0.8 }).fill(g, INK);
  }
  const MONA = (vx, vy) => [vx, vy - 15];
  /* everyone drew the bowl, and the bowl keeps getting emptier. n: what is left in it */
  function paintBowl(g, [x, y, r, k], n, c) {
    at(g, x, y, r, k, () => {
      blot('-39,-37! 46,-39! 48,50! -36,51!', { rough: 1 }).fill(g, INK); form('-40,-42! 40,-44! 41,42! -39,43!', { w: [1.6, 5], rough: 0.8 }).draw(g, INK, PAPER); form('-33,-35! 33,-37! 34,35! -32,36!', { w: [1, 2.4], rough: 0.8 }).draw(g, PAPER, INK);
      blot('-28,8! 28,8! 18,24 0,29 -18,24', { rough: 0.5 }).fill(g, INK); brush('-31,8,3 0,6,4 31,8,3', { rough: 0.4 }).fill(g, INK); hatch('-30,31! 31,30! 31,33! -30,34!', { a: -0.9, s: 4, w: 1.4 }).fill(g, INK);
      const f = [[-13, -4, 11], [10, -5, 12], [-2, -16, 10]]; for (let i = 0; i < n; i++) { dot(g, f[i][0], f[i][1], f[i][2] + 1.4, f[i][2] + 1.4, INK); dot(g, f[i][0] - 2, f[i][1] - 2, f[i][2] - 3.4, f[i][2] - 3.6, c ? [c.hot, c.accent, c.hot][i] : PAPER); brush(`${f[i][0]},${f[i][1] - f[i][2]},2.4 ${f[i][0] + 4},${f[i][1] - f[i][2] - 7},1.2`).fill(g, INK); }
      if (!n) { brush('-8,-20,3 -5,-9,1.6 -8,2,3.4', { rough: 0.3 }).fill(g, INK); brush('9,-12,3 7,-5,1.4 10,4,3', { rough: 0.3 }).fill(g, INK); say(g, 'burp', 7, -25, 15, -0.12, INK); }
      dot(g, 0, -37.6, 3, 3, PAPER);
    });
  }
  function paintLamp(g, [x, y, k], c) {
    at(g, x, y, 0, k, () => {
      hatch('44,-36! 190,-86! 236,40! 176,150! 20,52!', { a: 0.5, s: 7, w: 2.6, dash: 40, fray: 26, dens: (x, y) => 1.15 - Math.hypot(x - 20, y) / 200 }).fill(g, c ? c.accent : PAPER);
      brush('-60,-34,5 -34,-30,5 -14,-12,5', { rough: 0.4 }).fill(g, PAPER); at(g, 0, 0, 0.44, 1, () => { form('-24,-9! -10,-14 26,-34! 32,0 26,34! -10,14 -24,9!', { w: [2, 4], rough: 0.5 }).draw(g, INK, PAPER); dot(g, 27, 0, 9, 30, PAPER); dot(g, 27, 0, 6, 25, c ? c.accent : PAPER); bristles('-8,-8,3 8,-15,8 22,-24,4', { n: 4, w: 1.6 }).fill(g, PAPER); });
    });
  }
  /* c: null, ink on paper; C, the same room after the last blow. ochre: only the canvas has turned */
  function paintRoom(g, v, c, ochre) {
    const lit = (i) => (c ? [c.hot, c.deep, c.accent, c.hot, c.pale][i % 5] : PAPER), H = hung(v), cloth = ochre ? C.accent : PAPER, keep = BT.Ink.boil; BT.Ink.boil = 0;
    seed(61000); g.save(); g.beginPath(); g.rect(-560, -620, 1120, 632); g.clip(); g.fillStyle = INK; g.fillRect(-560, -620, 1120, 640);
    tilted(g, () => {
      // the wall. Plaster in the dark, and where the lamp gets to it the light has claws
      hatch('-420,-440! -170,-440! -178,10! -420,10!', { a: -0.95, s: 11, w: 3.2, dash: 60, fray: 20 }).fill(g, c ? '#37102a' : DUSK);
      seed(61040); paintHall(g, H.hall, c);
      if (H.r > 320) { const x = H.hall[1]; g.fillStyle = INK; g.fillRect(x, -440, 300, 460); hatch(`${x + 8},-440! 420,-440! 420,10! ${x + 8},10!`, { a: -2.2, s: 11, w: 3.2, dash: 60, fray: 20 }).fill(g, c ? '#37102a' : DUSK); brush(`${x},-440,4 ${x + 1},-200,6 ${x},10,4`, { rough: 1 }).fill(g, lit(4)); }
      seed(61080); feather('-172,-430 -178,-210 -180,-20', { n: 15, len: [16, 74], w: 20, dir: Math.PI - 0.16, flat: 1 }).fill(g, lit(1)); feather('182,-430 188,-200 190,-20', { n: 15, len: [6, 22], w: 17, dir: 0.18, flat: 1 }).fill(g, lit(0));
      // the canvas. nothing will ever happen to it
      seed(61120); const sheet = form(SHEET.map(([x, y]) => `${x},${y}!`).join(' '), { w: [3, 6], rough: 0.9 }); sheet.draw(g, cloth, INK);
      sheet.within(g, () => {
        feather('196,-440 198,-220 200,0', { n: 25, len: [12, 46], w: 17, dir: Math.PI - 0.2, flat: 1 }).fill(g, INK); feather('-190,0 0,4 200,0', { n: 20, len: [14, 46], w: 18, dir: -Math.PI / 2 + 0.3, flat: 1 }).fill(g, INK); feather('-190,-392 0,-396 200,-392', { n: 18, len: [30, 76], w: 20, dir: Math.PI / 2 + 0.3, flat: 1 }).fill(g, INK);
        hatch('128,-420! 196,-420! 196,-20! 140,-20!', { a: 2.1, s: 8, w: 2.2, fray: 26, dens: (x) => (x - 112) / 80 }).fill(g, INK);
      });
      for (const y of [-352, -262, -172, -82]) { const e = (y + 420) / 410; for (const x of [-162 - 10 * e, 174 + 10 * e]) { g.fillStyle = INK; g.fillRect(x - 4, y - 1.4, 8, 2.8); } }      // staples
      // the same bowl, as often as there is wall for it
      seed(61140); if (H.lamp) paintLamp(g, H.lamp, c);
      seed(61160); H.bowls.forEach((q, i) => paintBowl(g, q, H.eaten[i], c));
      // the rule, and what everybody thinks of it
      if (H.rule) at(g, H.rule[0], H.rule[1], -0.06, H.rule[2], () => { for (const x of [-34, 34]) brush(`${x},-58,2.6 ${x * 0.8},-160,2.6`, { rough: 0.3 }).fill(g, lit(4)); blot('-46,-52! 58,-54! 60,66! -46,67!', { rough: 1 }).fill(g, INK); form('-52,-58! 52,-60! 53,58! -51,60!', { w: [2, 6], rough: 0.8 }).draw(g, c ? c.accent : PAPER, INK); say(g, 'PLEASE', 0, -40, 24, 0, INK, 'Thick'); say(g, 'DO NOT', 0, -16, 26, 0, INK, 'Thick'); say(g, 'TOUCH', 0, 10, 28, 0, INK, 'Thick'); say(g, 'the art', 0, 37, 20, 0, INK); at(g, 38, 40, 0.5, 0.8, () => { dot(g, 0, 0, 12, 16, c ? c.hot : INK); for (const w of [3.2, 6.4, 9.4]) line(g, [[-w, 9, 0.5], [-w, -1, 1.7], [-w * 0.6, -w * 1.1, 1.9], [w * 0.6, -w * 1.1, 1.9], [w, -1, 1.7], [w * 0.9, 8, 0.5]], c ? c.accent : PAPER, 1.9); }); });      // a thumb, not a whole hand: two hands are hers and there must be no others up here
      // a plaster boy, improved by the class
      if (H.bust) at(g, H.bust[0], H.bust[1], 0.03, H.bust[2], () => { R.bust.draw(g, c ? c.pale : PAPER, INK); R.bust.within(g, () => { if (c) at(g, -9, 0, 0, 1, () => R.bustSh.fill(g, c.deep)); R.bustSh.fill(g, INK); R.bustFe.fill(g, INK); }); R.bustRim.fill(g, lit(4)); R.bustLn.fill(g, INK); R.bustBiro.fill(g, c ? c.deep : INK); R.bustBiro2.fill(g, c ? c.deep : PAPER); form('-62,78! 62,78! 68,94! -66,94!', { w: [2, 3] }).draw(g, lit(4), INK); });
      // its label. It hangs beside the canvas, and a little over it, so that nobody thinks the canvas is the wall
      seed(61240); at(g, H.label[0], H.label[1], 0.05, H.label[2], () => { blot('-29,-23! 37,-25! 38,33! -28,34!', { rough: 0.8 }).fill(g, INK); form('-32,-27! 32,-29! 33,27! -32,28!', { w: [1.4, 4.5], rough: 0.6 }).draw(g, PAPER, INK); say(g, 'Untitled', 0, -15, 15.5, -0.03, INK); say(g, '(you, losing)', 0, 0, 10.4, -0.03, INK); say(g, '$11', 1, 15, 21, -0.05, INK, 'Thick'); });
    });
    if (!v.side) { seed(61400); g.fillStyle = INK; g.fillRect(-560, 2, 1120, 20); brush('-480,3,4 -240,2,5 -60,3,3 180,2,5 480,3,4', { rough: 1.2 }).fill(g, lit(4)); }      // the edge of the desk. Across, the window ends in the middle of it: a sliver of it left over there looks like a mistake
    g.restore(); BT.Ink.boil = keep;
  }
  function buildRoom() {
    seed(60900); R = {};
    R.bust = form('-58,78! -54,58 -40,44 -17,36 -12,26 -12,14! -23,3 -29,-14 -31,-34! -40,-44 -32,-56! -33,-70 -19,-72! -12,-84 2,-78! 14,-85 21,-72! 34,-70 32,-56! 40,-46 31,-34! 30,-14 24,3 12,14! 12,26 18,36 42,44 55,58 58,78!', { w: [1.8, 4.6], rough: 0.5 });
    R.bustSh = blot('4,-90! 11,-62! 0,-44! 9,-22! 2,-8! 12,8! 3,26! 20,44! 8,80! 70,80! 70,-90!', { rough: 0.5 }); R.bustFe = feather('8,-78 7,-50 5,-20 7,8 10,40 12,76', { n: 17, len: [5, 14], w: 5, dir: Math.PI + 0.1, flat: 1 }); R.bustRim = brush('24,-71,.6 35,-66,2.6 33,-55,1.4 40,-45,2.8 32,-33,1.4 31,-14,2.6 25,3,1.8 13,15,.6', { rough: 0.3, step: 2 });
    R.bustLn = all(['-31,-35,.6 -22,-44,2.4 -18,-54,2.6 -24,-60,.6', '-18,-38,.6 -8,-48,2.4 -7,-62,2.6 -14,-67,.6', '-26,-31,1 -15,-36,3.4 -5,-31,2.2 -5,-16,2 -9,-8,2.6 -2,-6,.8', '-25,-24,.6 -17,-28,2 -9,-23,.8 -17,-20,1.6 -25,-24,.6', '-9,4,.6 -3,6,2.8 3,5,.8', '-12,15,.6 -6,19,2.2 3,18,.6', '-30,58,.6 -18,52,2.4 -8,58,.6'], brush, { rough: 0.3 });
    R.bustBiro = all(['-3,-2,1.6 -12,1,3.4 -22,-1,2.4 -27,-9,1.8 -22,-13,1.6 -19,-8,1'], brush, { rough: 0.2 }); R.bustBiro2 = all(['3,-2,1.6 11,1,3 20,-1,2.2 25,-9,1.6 20,-13,1.4 17,-8,1'], brush, { rough: 0.2 });       // a moustache in biro. Where the light does not get to, it was white chalk
    R.hit = [splat(26, 61, 12), splat(21, 62, 11), splat(30, 63, 13)].map((s) => blot(s, { rough: 0.8 }));
    L.room = Stage.layer((g, v) => paintRoom(g, v, null, false), 0.5); L.tint = Stage.layer((g, v) => paintRoom(g, v, null, true), 0.5); L.loud = Stage.layer((g, v) => paintRoom(g, v, C, true), 0.5);
  }
  /* her shadow on the canvas. It is there as long as she is: whoever has just been knocked out of the picture leaves none behind */
  function cast(g, t) { const q = D.at; if (!q || Math.abs(t - q.t) > 0.15 || q.fall > 0.5) return; g.save(); g.translate(q.x + 22, q.y + 52); g.rotate(q.turn); g.scale(q.size * 1.05, q.size * 1.05); D.shadow.draw(g); g.restore(); }
  function classroom(g, t, s) {
    inWorld = false; seep(g, t, s); const f = s.flood || 0, wall = (l) => lay(g, l), lazy = (l, at0) => { if (!l.dirty || !(f >= at0 || (s.mood === 'idle' && s.moodT > 1.2))) return false; l.paint(); return true; }; if (!lazy(L.tint, WASH[0] - 0.02)) lazy(L.loud, WASH[1] - 0.06); if (f >= WASH[0] && !D.asked) { D.asked = true; D.late.forEach((q) => q.bake()); }      // her things in color, in good time
    const a = wet.k[CANVAS], b = wet.k[ROOM], H = hung(Stage.view);
    if (a <= 0) wall(L.room); else if (b < 1) { if (a < 1) { wall(L.room); g.save(); front(g, CANVAS, 0); g.clip(); } wall(L.tint); if (a < 1) g.restore(); }      // (the stain has no rim: it is only damp)
    if (b > 0) { g.save(); if (b < 1) { front(g, ROOM, 0); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); front(g, ROOM, 0); g.clip(); } wall(L.loud); g.restore(); }
    cast(g, t); g.fillStyle = INK; g.fillRect(-560, 9, 1120, Stage.view.b + 60);
    tilted(g, () => {
      // whoever hangs at the end of the hall keeps an eye on you. Now and then she shuts them, and not often
      const [, x1, vx, vy] = H.hall; if (vx < H.r - 10 && vx < x1) { const [mx, my] = MONA(vx, vy), u = (t + 2) % 9.1, shut = u < 0.16 ? 0.15 : 1, lx = clamp((s.look.x - vx) / 260, -1, 1), ly = clamp((s.look.y - vy) / 260, -1, 1); for (const d of [-1, 1]) { dot(g, mx + d * 3.9, my - 1, 2.9, 2.3 * shut, tint(ROOM, PAPER, C.pale)); dot(g, mx + d * 3.9 + lx * 1.3, my - 1 + ly * 0.8, 1.25, 1.25 * shut, INK); } }
      // paint goes on arriving from somewhere. it always just misses
      const X = [-184, H.l + 12, H.r - 9]; for (let i = 0; i < 3; i++) {
        const u = (t * 0.11 + i * 0.27) % 1, w = [10, 9, 12, 11][i], y1 = H.top + 8 + outCubic(clamp(u * 1.3)) * (40 + i * 17), c = tint(ROOM, PAPER, [C.deep, C.hot, C.accent, C.deep][i]);
        line(g, [[X[i], H.top - 60, w * 1.5], [X[i] + 1, lerp(H.top - 60, y1, 0.7), w * 0.5], [X[i], y1, w * 0.6]], c); if (u < 0.86) dot(g, X[i], y1, w * 0.52, w * 0.8, c); else F.drop(g, X[i], y1 + Math.pow((u - 0.86) * 7, 2) * 190, w * 0.42, Math.PI / 2, c, INK);
      }
      const k = t % 5.7, n = Math.floor(t / 5.7), side = n % 2 ? 1 : -1;
      if (k < 1.6 && !s.calm) { const u = k / 0.12, z = u < 1 ? 0.3 + u : 1 + 0.12 * Math.exp(-k * 5) * Math.sin(k * 30), x = side * Math.min(H.r - 20, 232 + 30 * Math.abs(F.hash(n))), y = -130 - 90 * Math.abs(F.hash(n + 5)); at(g, x, y, n, z * (1 - inCubic((k - 1.2) / 0.4)), () => { R.hit[n % 3].fill(g, tint(ROOM, PAPER, [C.hot, C.accent, C.deep][n % 3])); }); }
    });
  }

  /* ================================================================ DOT
     Head space: 0,0 is between her eyes; the head hangs at scene -26,-188.
       head   x y turn size       lid   [left, right] 0 shut .. 1 wide, squeeze 1 screws them up
       brow   [height, slant]     mouth w half width, bend (+ sulks), open, creep: how far the line runs on past where a mouth should end
       thumb  x, y, turn, bend: the measuring arm. y 150 is under the desk
       hand   the same arm with a brush in it: x, y, wrist, fingers, brush angle in the grip, elbow; dip 1 wet, drip 1 dripping, over: in front of the page
       beret  [x, y, turn]        doll  the wooden figure: see mannequin()       fall: she topples, stiff as a board
       cube   where her features have been knocked to, [dx, dy, turn, scale] for left eye, right eye, nose and mouth. All zero: a face
       pal    0..1 the palette comes up and she looks through the hole in it      tear 0..1      bead 0..1 a drop of sweat
       cross  0..1 both eyes on the thing on her nose      verdict 0..1 the thumb goes from up to sideways, which from her is a review */
  const HOLD = { curl: [0.3, 0.86, 0.92, 0.94], spread: 0.1, thumb: -0.6, tuck: 0.5, lean: 0, pinch: 1 };
  const DAINTY = { curl: [0.3, 0.3, 0.12, 0], spread: 0.75, thumb: -0.6, tuck: 0.5, lean: 0.1, pinch: 1 };
  const POSE = {
    idle: {
      x: 0, y: 0, turn: -0.07, size: 1, lid: [0.66, 0], squeeze: 0, ang: 0, iris: 1, brow: [[6, -0.12], [-5, 0.2]], mouth: { w: 25, bend: 3, open: 0, creep: 0, skew: 0.2, tooth: 0 },
      thumb: [138, 6, 0.04], bend: 0, hand: [150, -64], wrist: -0.3, fingers: HOLD, prop: [0, 0], elbow: [226, 14], dip: 0, drip: 0, over: 0, beret: [0, 0, 0], doll: [0, 0, 0.35, 0.2, 2.9, 0.15, 0.12, 0], lead: [0, 0, 0], fall: 0, sink: 0, shoulders: 0, grip: 0, drum: 1, gloom: 0, cube: [[0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 1]], pal: 0, tear: 0, cross: 0, verdict: 0, bead: 0,
    },
    /* looks at you the way one looks at a hotel painting */
    smug: (mt, t) => ({
      x: 8, y: -6, turn: 0.11, lid: [0.26, 0.24], brow: [[14, -0.1], [15, -0.12]], mouth: { w: 24, bend: -4, open: 0, creep: 0.35 + 0.1 * Math.sin(t * 1.3), skew: 0.8 },
      hand: [178, -78 + Math.sin(t * 1.7) * 4], wrist: 0.12 + Math.sin(t * 1.7) * 0.08, fingers: DAINTY, prop: [0.4 + Math.sin(t * 1.7) * 0.12, 0.24], elbow: [250, 14], dip: 1, beret: [6, -4, 0.05], doll: [0.12, -0.2, 0.9, -2.0, 0.9, -2.0, 0.16, 0], drum: 0,
    }),
    /* brush against the lip, painting herself while she decides about you */
    think: (mt, t) => ({
      x: -6, y: 3, turn: -0.15, lid: [0.74, 0.62], lead: [0.35, -0.95, 0.9], brow: [[14, -0.25], [-1, 0.24]], mouth: { w: 15, bend: 1, open: 0, creep: 0, skew: 0.9 },
      hand: [164 + Math.sin(t * 2.6) * 4, -36 + Math.sin(t * 2.6) * 3], wrist: -0.72, fingers: DAINTY, prop: [-0.42 + Math.sin(t * 2.6) * 0.05, -0.36], elbow: [246, 34], dip: 1, doll: [-0.14, 0.3, 2.3, 1.9, 0.5, 0.2, 0.1, 0], drum: 2, 
    }),
    rattled: (mt, t) => ({
      x: -4 + Math.sin(t * 36) * 1.2, y: -12, turn: 0.03, lid: [1.14, 1.1], iris: 0.42, brow: [[24, -0.4], [22, -0.36]], mouth: { w: 13, bend: 2, open: 21 + Math.sin(t * 30) * 2, creep: 0, skew: 0, tooth: 7 },
      thumb: [134, 14 + Math.sin(t * 31) * 1.6, 0.13 + Math.sin(t * 34) * 0.03], bend: 1.15, beret: [2, -26, 0.16], doll: [0.1, 0.1, 2.75, 1.3, 2.75, 1.3, 0.3, 0], drum: 0, grip: 1, shoulders: -10,
    }),
    /* what she would paint if she ever painted. The features come back one at a time, each to roughly the right place */
    hurt: (mt, t, s) => {
      const f = kidHit(mt, s), hold = 0.3 + 0.25 * f, back = (d) => 1 - 0.72 * outBack(clamp((mt - hold - d) * 5.5)), z = 0.62 + 0.5 * f, q = (d, x, y, a, k) => { const u = back(d) * z; return [x * u, y * u, a * u, 1 + (k - 1) * u]; }, late = smooth(hold, hold + 0.2, mt);
      return {
        x: -14 - 8 * f, y: -4, turn: -0.2, size: 1.02, lid: [1.1, 1.16], iris: 0.5, squeeze: 1, brow: [[4, 0.35], [26, -0.3]], lead: [0.75, -0.7, 0.9],
        cube: [q(0, -16, -34, -0.5, 1.05), q(0.16, 12, 52, 0.75, 1.42), q(0.08, 26, -28, 1.25, 1.35), q(0.24, -34, 2, -0.85, 1.25)],
        mouth: { w: 25, bend: 5, open: 12 + 10 * f, creep: 0, skew: -0.6, tooth: 13 }, thumb: [146, 26, 0.3], bend: -0.5, beret: [-18 - 16 * f, -26 - 34 * f * (1 - late), -0.3 - 0.25 * f], doll: [1.45, 0.3, 1.9, 0.4, 2.4, 0.3, 0.4, 6], drum: 0, grip: 1, shoulders: 6,
      };
    },
    /* somebody has corrected HER. she reads it, cross-eyed, and then the thumb gives its review */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.15, 0.6], [0.3, 0.5]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9), v = track(mt, [[0.42, 0], [0.5, -0.12], [0.6, 1, 1]]); return {
      x: 2 + 26 * j, y: 20 * j - 8, turn: 0.2 * j - 0.02, size: 1.02, lid: [1.08, 1.02], iris: 0.8, cross: smooth(0.05, 0.16, mt), lead: [0, 0, 1], brow: [[-2, 0.5], [22, -0.36]], mouth: { w: 12, bend: 10, open: 0, creep: 0, skew: -0.5, tooth: 0 }, cube: [[4 * w, 4 * w, 0, 1], [10 * w, 10 * w, 0, 1.06], [14 * w, 12 * w, 0.2 * w, 1], [18 * w, 14 * w, 0.2 * w, 1]],
      thumb: [138 + 16 * clamp(v), 6 - 10 * w - 34 * clamp(v), 0.03 + 0.12 * w], bend: 0.3 * w, verdict: v, beret: [10 + 26 * w, -8 - 24 * w, 0.1 + 0.22 * w], doll: [0.2, 0.3, 2.3, 1.9, 0.4, 0.2, 0.12, 0], drum: 0, grip: 1, shoulders: -10,
    }; },
    /* a palette is a shield with a window in it */
    dread: (mt, t) => ({
      x: -16, y: 2, turn: 0.02, size: 1.04, lid: [1.2, 1.2], iris: 0.34, brow: [[26, -0.42], [24, -0.4]], mouth: { w: 15, bend: 7, open: 0, creep: 0, skew: 0 }, pal: 1, cube: [[-9, 0, 0, 1], [6, 2, 0, 1.24], [0, 0, 0, 1], [0, 0, 0, 1]],
      thumb: [170, 190, 0.3], beret: [4, -20, 0.1], doll: [0.12, 0.1, 2.75, 1.7, 2.75, 1.7, 0.1, 0], drum: 0, grip: 1, shoulders: -14,
    }),
    /* the hat comes down, and only one of the eyes comes back */
    windup: (mt, t) => {
      const k = smooth(0, 0.8, mt), j = k * (Stage.calm ? 0 : 1);
      return {
        x: -10, y: 16, turn: 0.07, size: 1.08, lid: [0.86, 0.92], ang: 0.7, iris: 0.5, brow: [[-8, 0.7], [-8, 0.7]], gloom: 1, mouth: { w: 38, bend: -9, open: 0, creep: 0.6 * k + Math.sin(t * 9) * 0.03, skew: 0 },
        hand: [226 + Math.sin(t * 44) * 1.8 * j, -156 + Math.sin(t * 39) * 1.8 * j], wrist: -0.2, fingers: HOLD, prop: [-2.66, 0.24], elbow: [282, -20], dip: 1, drip: 1, beret: [-4, 14, -0.04], doll: [-0.1, 0, 2.9, 0.5, 0.3, 0.2, 0.3, 0], drum: 0, grip: 1, shoulders: -8,
      };
    },
    attack: (mt) => ({
      x: track(mt, [[0, -10], [0.24, 14], [0.33, -20, 1], [1, 0]]), y: track(mt, [[0, 14], [0.24, -14], [0.33, 30, 1], [1, 2]]), size: track(mt, [[0, 1.06], [0.24, 1], [0.33, 1.18, 1], [1, 1.02]]), turn: track(mt, [[0, 0.07], [0.24, 0.18], [0.33, -0.12, 1], [1, -0.05]]),
      lid: [1.1, 1.12], ang: 0.5, iris: 0.5, brow: [[0, 0.6], [0, 0.6]], gloom: track(mt, [[0.2, 1], [0.34, 0]]), mouth: { w: track(mt, [[0, 38], [0.24, 22], [0.33, 30, 1], [1, 24]]), bend: 0, open: track(mt, [[0, 2], [0.24, 20], [0.33, 42, 1], [1, 6]]), creep: 0, skew: 0, tooth: 10 },
      hand: track(mt, [[0, [226, -156]], [0.24, [248, -210]], [0.33, [158, -8], 1], [0.72, [166, -6]], [1.05, [200, -84]]]), wrist: track(mt, [[0, -0.2], [0.24, 0.3], [0.33, -0.9, 1], [0.72, -1], [1.05, -0.2]]), fingers: HOLD, prop: [-2.5, 0.36], elbow: track(mt, [[0.2, [280, -30]], [0.33, [274, -96], 1], [0.72, [274, -88]], [1.05, [258, 4]]]), dip: 1, drip: 1, over: mt > 0.3 && mt < 0.85 ? 1 : 0, beret: [4, -10, 0.1], doll: [-0.3, 0, 1.6, 0, 0.3, 0.2, 0.4, 0], drum: 0, grip: 1,
    }),
    /* her laugh: one syllable, no expression, for as long as it takes */
    roar: (mt, t) => { const h = Math.max(0, Math.sin(t * 9)); return {
      y: -6 - h * 7, turn: 0, size: 1.03, lid: [1.05, 1.05], iris: 0.8, brow: [[4, 0], [4, 0]], mouth: { w: 27, bend: 0, open: 8 + h * 34, creep: 0, skew: 0, tooth: 11 }, thumb: [128, -8 - h * 10, 0], bend: -0.4, beret: [0, -6 - h * 9, 0], doll: [0, 0, 2.6 + h * 0.4, 0.2, 2.6 + h * 0.4, 0.2, 0.3, -h * 6], drum: 0, grip: 1,
    }; },
    /* goes down like a ship, looking straight ahead. the thumb stays up; the beret takes a moment to notice, and then has nowhere else to go */
    dying: (mt, t) => { const k = clamp((mt - 0.5) / 0.62), sink = 300 * k * k, land = smooth(0.62, 1.12, mt), cap = 1 + 0.12 * Math.sin(clamp((mt - 1.12) * 6) * Math.PI), end = 240 * inCubic(clamp((mt - 1.75) / 0.8)); return {
      x: 0, y: 0, turn: -0.03 - 0.05 * k, lid: [1.0, 1.0], iris: 0.62 - 0.25 * smooth(0, 0.2, mt), brow: [[10 + 12 * smooth(0, 0.12, mt), -0.3], [10 + 12 * smooth(0, 0.12, mt), -0.3]], mouth: { w: 17, bend: 9, open: 0, creep: 0, skew: 0 }, tear: smooth(0.1, 0.5, mt), shoulders: 0,
      thumb: [128, 2 - sink + end + 9 * Math.sin(clamp((mt - 1.1) * 5) * Math.PI), 0.02], bend: 0.16 * smooth(1.1, 1.18, mt),
      beret: [150 * land, 76 * land * cap - 46 * Math.sin(land * Math.PI) - (sink - end) / 1.06, 0.14 * land], doll: [1.5 * smooth(0.5, 0.9, mt), 0, 3, 0.1, 3, 0.1, 0.1, 6 * smooth(0.5, 0.9, mt)], sink, drum: 0, grip: 0,
    }; },
  };
  const PART = {
    x: 'head', y: 'head', turn: 'head', size: 'head', lid: 'eyes', squeeze: 'cut', ang: 'eyes', iris: 'eyes', brow: 'face', mouth: 'face', lead: 'eyes', cross: 'eyes', cube: 'face', tear: 'soft', bead: 'soft', gloom: 'soft', 
    thumb: 'hand', bend: 'loose', verdict: 'wrist', hand: 'hand', wrist: 'wrist', fingers: 'fingers', prop: 'wrist', elbow: 'elbow', dip: 'cut', drip: 'cut', over: 'cut', pal: 'soft', beret: 'loose', doll: 'body', fall: 'soft', sink: 'soft', shoulders: 'body', grip: 'soft', drum: 'cut',
  };
  const TEMPO = { hurt: [3.4, 0, 1.6], crossed: [4, 0, 1.5], dread: [1.7, 0.3, 1.1], attack: [2.8, 0, 1.4, { thumb: [3, 1.6] }], rattled: [1.6, 0.4, 1], windup: [1.15, 0.8, 1.1], roar: [1.5, 0.6, 1], dying: [2.4, 0, 1.4], idle: [1, 0.5, 1.15] };
  /* what the free arm has in its hand. There is ONE free arm: before it can come up with something else it has to put this away and fetch that. The brush lives behind her ear, everything else under the desk (ear 1: that is where it is going to or coming from) */
  const TOOL = { smug: 'brush', think: 'brush', windup: 'brush', attack: 'brush', dread: 'pal' };
  function fetch(t, want, s) {
    const a = D.arm, dt = t - a.t, late = s.mood !== a.mood && s.moodT > 0.3; if (dt === 0 && !late) return; a.t = t; a.mood = s.mood; if (!a.kind || dt < 0 || dt > 0.3 || late) { a.kind = want; a.up = 1; a.v = 0; a.go = a.ear = 0; return; }
    const next = a.kind === want ? want : a.kind === 'brush' ? 'thumb' : want === 'brush' && a.kind !== 'thumb' ? 'thumb' : want, ear = next === 'brush' || a.kind === 'brush' ? 1 : 0;      // from the ear to under the desk only with an empty hand
    if (a.kind !== next && (a.go || a.ear === ear || a.up > 0.85)) { if (!a.go) { a.go = 1; a.ear = ear; } a.v = Math.min(ear ? -2.6 : -5, a.v - (ear ? 34 : 90) * dt); a.up += a.v * dt; if (a.up <= 0) { a.up = 0; a.v = ear ? 3 : 6; a.kind = next; a.go = 0; } return; }
    const [x, y, z, w] = spring(21, 0.62, dt), o = a.up - 1; a.go = 0; a.up = 1 + o * x + a.v * y; a.v = o * z + a.v * w;
  }
  /* s.load: there is something on the page, and it has composition. First the open eye slips down to it, then she forgets to keep the other one shut,
     then she leans out of the picture and holds on to her hat */
  function fret(p, n, t) {
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.55) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.56 + 0.2 * b, 0.68 + 0.2 * b), c * 0.92), m = p.mouth, j = Stage.calm ? 0 : c;
    return { ...p, x: lerp(p.x, -22, c), y: p.y + 6 * peek * (1 - c) - 6 * c, turn: lerp(p.turn, -0.17, c), size: p.size * (1 - 0.06 * c), lead: F.mix(p.lead, [0.3, 1, 1], peek), iris: p.iris * (1 - 0.45 * Math.max(b * 0.5, c)), lid: [lerp(p.lid[0], 1.12, Math.max(b * 0.8, c)), lerp(p.lid[1], 1.08, Math.max(b * 0.8, c))], brow: [[lerp(p.brow[0][0], 20, b), lerp(p.brow[0][1], -0.36, b)], [lerp(p.brow[1][0], 18, b), lerp(p.brow[1][1], -0.32, b)]],
      mouth: { ...m, w: lerp(m.w, 33 - 7 * c, b), bend: lerp(m.bend, 0, b) + 5 * c, open: lerp(m.open, 0, b), creep: m.creep * (1 - b), skew: m.skew * (1 - b) }, bead: b, thumb: [p.thumb[0], p.thumb[1] + 12 * b, p.thumb[2] + Math.sin(t * 33) * 0.02 * b], bend: lerp(p.bend, 1.1, b), shoulders: p.shoulders - 12 * c, drum: c > 0.4 ? 0 : p.drum, grip: Math.max(p.grip, c),
      beret: F.mix(p.beret, [4, 12, 0.06], c), hand: D.arm.kind === 'hat' ? [130 + Math.sin(t * 36) * 1.2 * j, -222] : p.hand, elbow: D.arm.kind === 'hat' ? [238, -96] : p.elbow, wrist: D.arm.kind === 'hat' ? -0.42 : p.wrist, fingers: D.arm.kind === 'hat' ? CLUTCH : p.fingers };
  }
  const CLUTCH = { curl: [0.24, 0.2, 0.24, 0.32], spread: 0.3, thumb: 0.1, tuck: 0.2, lean: 0.1 };

  function buildDot() {
    seed(60100); D = { move: mover(POSE.idle, POSE, PART, TEMPO), look: F.gaze(240), rest: follow(11), nerve: late(7, 1), arm: { kind: null, up: 1, v: 0, t: -1 }, n: 0, nt: -1, tip: late(12, 0.3) };
    D.pose = (s, t) => { const m = s.mood; if (t !== D.nt || m !== D.arm.mood) { D.nt = t; D.n = D.nerve(t, m === 'idle' || m === 'smug' || m === 'think' ? s.load || 0 : 0); fetch(t, D.n > (D.arm.kind === 'hat' ? 0.6 : 0.74) ? 'hat' : TOOL[m] || 'thumb', s); } return narrow(fret(D.move(s, t), D.n, t), 'hand', 'elbow'); };
    // she cuts it herself, without a mirror
    D.hair = blot('0,-124 -62,-108 -104,-60 -122,-6 -136,50 -160,112! -130,98! -112,122! -84,98! -62,122! -38,80! 38,80! 56,110! 80,98! 106,128! 128,116! 154,112! 134,50 120,-8 98,-64 60,-108');
    D.shine = merge(...['-96,-40,4 -115,20,15 -137,90,7|8', '-82,24,3 -96,62,9 -106,100,4|5', '92,-30,4 112,26,13 127,86,6|7', '82,50,3 91,76,7 97,104,3|3'].map((q) => { const [a, n] = q.split('|'); return bristles(a, { n: +n, w: 2 }); }));      // the lamp on wet black hair, and its answer
    D.hairRim = brush('106,-60,.5 125,-8,3 139,50,2.6 154,102,.5', { rough: 0.5 }); D.beretRim = merge(brush('-196,-74,.5 -206,-96,3.4 -186,-126,3.8 -140,-150,2.6 -84,-163,.5', { rough: 0.5 }), brush('156,-88,.5 161,-106,2.8 140,-132,2.8 96,-151,.5', { rough: 0.5 }));      // and round the edge of her, so that black hair is not lost in a black room
    D.face = form('-72,-90! -80,-30 -78,14 -66,56 -44,92 -18,110 4,112 28,100 54,66 70,26 76,-20 72,-90!', { w: [1.2, 4], shade: 0.4 });
    // the fringe is her own work too, and the light gives up on the right side: a brow, a cheekbone, the corner of a mouth
    D.shade = blot('-90,-100! 100,-100! 100,120! 8,120! 28,92! 42,72! 32,52! 54,34! 40,13! 58,0! 63,-20! 50,-38! 27,-26! 12,-41! -20,-27! -38,-44! -62,-30! -90,-54!');
    D.shadeFe = merge(feather('58,2 42,14 54,33 34,51 43,71 28,93 10,118', { n: 24, len: [7, 25], w: 5.5, dir: Math.PI + 0.16, flat: 1 }), feather('-82,-50 -62,-31 -38,-45 -20,-28 12,-42 27,-27 50,-39', { n: 22, len: [5, 15], w: 4.5, dir: 1.72, flat: 1 }), feather('62,-20 58,0', { n: 4, len: [6, 14], w: 5, dir: Math.PI + 0.2, flat: 1 }));
    D.smear = all(['-78,31,3 -58,35,8 -40,35,7 -24,32,2', '-76,44,3 -57,49,9 -42,50,6', '-70,58,3 -57,63,7 -44,63,3'], brush, { rough: 1.1, dry: 0.5 });       // charcoal, wiped off with the back of a hand
    D.flecks = merge(spatter(-18, 78, 2.6, 2.4, 40, 8, 3, 61), spatter(-52, -6, 2.2, 1.6, 24, 4, 2.2, 63));
    D.gloom = blot('-120,-150! 120,-150! 112,18! 78,30 40,22 10,30 -24,20 -60,30 -110,14!', { rough: 1 });
    D.nose = merge(brush('-3,-22,.8 2,0,3 7,24,5 13,38,5.4 8,47,4 -4,49,2.6', { step: 2 }), brush('-16,39,.8 -20,46,3.4 -13,51,2.8 -7,46,.8', { step: 1.5 }), blot('4,16! 14,36 12,46 2,50! 8,40', { step: 2 }));
    // a flying saucer she calls a beret
    D.beret = blot('-84,-66! -128,-52 -172,-44 -196,-62 -200,-92 -182,-122 -136,-146 -70,-162 0,-168 70,-160 128,-142 158,-116 158,-92 128,-76 78,-70! 20,-78 -36,-76', { rough: 1.1, step: 6 });
    D.beretLit = blot('-216,-76! -210,-150! -136,-182! 0,-190! 172,-160! 172,-118! 122,-122 70,-128 10,-126 -20,-112! -60,-122 -110,-112 -164,-88!', { step: 6 });
    D.locks = merge(blot('-84,-60! -112,-14 -128,46 -140,102! -112,54 -96,0!'), blot('90,-56! 114,-6 126,44 132,98! 110,54 100,10!'));
    D.warm = blot('44,13! 30,15! 43,34! 20,53! 30,72! 16,91! -8,122! 9.5,121! 29.5,92.5! 43.5,72.5! 34,52.5! 55.5,34.5!'); D.warm2 = blot('-90,40! -70,52 -58,78 -36,100 -10,108! -30,130! -110,130!', { rough: 1 });
    D.nub = brush('-14,-162,13 -12,-176,9 -20,-186,7', { rough: 0.3 });
    D.beretLn = merge(all(['-182,-72,.6 -140,-78,4.4 -92,-85,.8', '-188,-90,.5 -150,-102,3.6 -106,-106,.6', '146,-98,.6 112,-94,3.6 66,-93,.8', '-64,-153,.6 -10,-160,3.4 44,-156,.6'], brush, { rough: 0.5 }), bristles('-162,-120,6 -96,-142,18 -30,-152,7', { n: 8, w: 2.2 }), bristles('58,-148,6 104,-136,12 140,-116,5', { n: 5, w: 1.9 }), bristles('-120,-94,4 -76,-104,10 -28,-108,4', { n: 4, w: 1.5 }));       // felt, and where it folds
    D.beretPaint = merge(blot(splat(18, 71, 11), { rough: 0.6 }), spatter(6, 4, 0.4, 1.6, 54, 12, 5, 64)); D.beretRun = brush('0,4,11 1,20,6 0,34,9 0,38,2');
    D.band = brush('-82,-66,8 -40,-74,10 20,-77,10 78,-70,8', { rough: 0.4 });
    // smock: her father's shirt, on backwards
    D.neck = blot('-104,60! -98,106! -66,136! 66,136! 108,122! 116,50!');       // as wide as the bob: nothing shines through between hair and chin
    D.smock = form('-206,70! -202,6 -190,-62 -146,-90 -84,-98 -36,-98! 0,-56 36,-94! 84,-86 132,-70 168,-38 186,10 192,70!', { w: [2, 6] });
    D.smockSh = merge(all(['64,-96! 44,-44 58,-4 42,70! 220,70! 220,-96!', '-64,-90! -82,-30 -68,10 -74,70! -54,70! -50,10 -60,-30 -46,-90!', '-160,-60! -172,-6 -158,70! -136,70! -148,8 -140,-64!'], blot, { rough: 1 }), feather('62,-90 46,-44 57,-4 44,64', { n: 17, len: [8, 30], w: 8, dir: Math.PI + 0.12, flat: 1 }), feather('-75,-60 -80,-30 -68,10 -73,64', { n: 12, len: [6, 18], w: 6, dir: Math.PI + 0.2, flat: 1 }), feather('-166,-50 -171,-6 -158,64', { n: 10, len: [5, 15], w: 6, dir: Math.PI + 0.2, flat: 1 }));       // folds, and the shoulder that is in the dark
    D.spots = [[-118, -22, 15, 72], [-6, -6, 13, 74], [26, 34, 12, 75], [-40, 26, 13, 76], [-178, 18, 13, 78]].map(([x, y, r, k]) => merge(blot(put(splat(r, k, 11), x, y), { rough: 0.5 }), brush(`${x + 2},${y + r * 0.5},6 ${x + 3},${y + r * 1.4},3 ${x + 2},${y + r * 2},5 ${x + 2},${y + r * 2.15},1`, { rough: 0.2 })));       // five colors have landed on her. none of them ever on the canvas
    D.collar = [form('-44,-74! -78,-60 -112,-26! -66,-4! -8,-46!', { w: [1.8, 5.5], rough: 0.5 }), form('40,-74! 74,-60 104,-22! 58,-2! 4,-46!', { w: [1.8, 5.5], rough: 0.5 })];
    // the fist you are being measured with, seen head on
    D.cuff = form('-58,-16 -84,14 -98,64 -108,430! 128,430! 100,62 86,12 58,-18 0,-30', { w: [2, 7], rough: 0.9 });
    D.cuffIn = blot('-56,-10 -40,-26 0,-31 42,-26 60,-8 40,10 0,17 -40,10', { rough: 0.6 }); D.cuffLn = merge(all(['-82,36,.8 -56,49,5 -26,54,.8', '-94,80,.8 -60,90,6 -18,93,.8', '-98,122,.8 -66,133,5 -34,136,.8'], brush, { rough: 0.5 }), feather('66,-20 41,10 46,70 52,150 58,260', { n: 22, len: [8, 30], w: 7, dir: Math.PI + 0.14, flat: 1 }), blot(put(splat(13, 73, 11), -32, 112), { rough: 0.5 }));
    D.cuffSh = blot('70,-40! 40,10! 62,430! 150,430! 150,-40!');
    D.fist = form('-28,-106 -50,-101 -59,-90 -52,-79! -65,-72 -67,-60 -58,-51! -67,-44 -67,-32 -57,-25! -60,-15 -54,-3 -36,8 0,14 34,10 54,-6 64,-36 64,-68 54,-92 34,-106 2,-111', { w: [2, 6.5], shade: 0.7, rough: 0.5 });
    D.fistSh = blot('64,-112! 44,-86! 56,-62! 42,-38! 52,-12! 34,24! 80,24! 80,-112!');
    D.rolls = all(['-55,-79,5.4 -30,-83,4.8 4,-81,3.6 38,-73,.6', '-61,-51,5.4 -32,-56,4.8 4,-54,3.6 40,-47,.6', '-60,-25,5.4 -32,-30,4.8 2,-29,3.6 36,-23,.6'], brush, { rough: 0.4 });       // four fingers rolled in, one above the other
    D.rollLn = all(['-40,-99,.5 -46,-91,2.8 -41,-85,.5', '-47,-72,.5 -54,-62,2.8 -48,-57,.5', '-48,-45,.5 -55,-36,2.8 -48,-31,.5', '-42,-18,.5 -47,-11,2.6 -40,-5,.5'], brush, { rough: 0.3 });
    D.thumb = form('-28,4! -31,-26 -24,-52 -28,-80 -25,-106 -11,-122 7,-121 21,-106 24,-82 17,-56 24,-28 34,6!', { w: [1.8, 6], shade: 0.6, rough: 0.4 });
    D.thumbInk = blot('-40,-140! 40,-140! 40,-66! 22,-62 14,-72 4,-60 -6,-70 -14,-58 -22,-68 -40,-60!', { rough: 1 });
    D.whorl = all([5, 14].map((r) => `${-r},${-90 + r * 0.6},1 ${-r * 0.9},${-90 - r * 0.9},3 -1,${-92 - r * 1.35},3.6 ${r * 0.86},${-90 - r * 0.9},3 ${r * 0.94},${-90 + r * 0.6},1`), brush);
    D.thumbLn = brush('-20,-46,.8 -4,-40,3.6 14,-46,.8');
    D.lock = blot('74,-40! 104,-46! 112,-10 110,26 100,60! 80,60! 84,26 80,0', { rough: 0.6 }); D.lockLn = brush('86,-14,.6 88,16,3 84,46,.6');        // the hair that keeps it there
    // the palette. 0,0 is the thumb hole. every color on it is black
    D.pal = form('-52,-34 -34,-68 20,-88 88,-90 148,-68 182,-24 176,26 138,58 88,62 62,44 38,52 6,68 -34,56 -54,18', { w: [3, 9], shade: 0.9, rough: 0.8 });
    D.palPaint = merge(...(D.palBlobs = [[52, -56, 17, 83], [104, -50, 21, 84], [76, 0, 21, 87]].map(([x, y, r, k]) => blot(put(splat(r, k, 8), x, y)))));
    // brush: 0,0 is where it is held, bristles up
    D.stick = form('-4,86! -3,20 -4.5,-40! 4.5,-40! 3,20 1,86!', { w: [1.4, 2.4], rough: 0.3 }); D.ferrule = form('-6,-38! 6,-38! 7.5,-64! -7.5,-64!', { w: [1.4, 2.4], rough: 0.3 }); D.hairs = blot('-8,-63! -13,-80 -9,-98 1,-116! 9,-98 12,-80 8,-63!', { rough: 0.6 }); D.hairsHi = brush('-5,-70,.5 -6,-84,2 -2,-98,.4', { rough: 0.2 });
    seed(60700); const shape = merge(blot('0,-124 -62,-108 -104,-60 -122,-6 -136,50 -160,112! -110,140! 110,140! 154,112! 134,50 120,-8 98,-64 60,-108'), blot('-84,-66! -128,-52 -172,-44 -196,-62 -200,-92 -182,-122 -136,-146 -70,-162 0,-168 70,-160 128,-142 158,-116 158,-92 128,-76 78,-70!'), blot('-150,110! 150,110! 190,190! -190,190!'));
    const comb = merge(feather('160,-104 128,-76 100,-60 120,-8 134,50 152,112 176,180', { n: 22, len: [16, 44], w: 15, dir: -0.35, flat: 1 }), feather('20,-166 80,-158 140,-136 160,-110', { n: 9, len: [10, 30], w: 13, dir: -1.1, flat: 1 }));
    D.shadow = F.sprite((g) => { shape.fill(g, INK); comb.fill(g, INK); }, [-204, -204, 232, 192], { still: true, zoom: 0.8 });
    /* the light on her hair and on the felt is a great many hairs: painted once. It leans with what it lies on, near enough (gleam, felt) */
    const gloss = (shape, box) => F.sprite((g) => shape.fill(g, PAPER), box, { still: true, zoom: 1.1 }); D.gleam = gloss(D.shine, [-146, -66, 136, 112]); D.felt = [[-196, -172, 0, -62], [0, -172, 166, -82]].map((q) => F.sprite((g) => { g.beginPath(); g.rect(q[0], q[1], q[2] - q[0], q[3] - q[1]); g.clip(); D.beretLn.fill(g, PAPER); }, q, { still: true, zoom: 1.1 }));
    const two = [PAPER, C.pale], dyed = [PAPER, C.deep]; D.sprites = [D.shadow, D.gleam, ...D.felt];
    D.smocks = cel(D.sprites, dyed, (g, c) => { D.smock.draw(g, c, INK); D.smock.within(g, () => { D.spots.forEach((q, i) => q.fill(g, c === C.deep ? [C.accent, C.pale, C.hot][i % 3] : INK)); D.smockSh.fill(g, INK); }); }, [-216, -112, 204, 82], 1);
    D.skins = cel(D.sprites, two, (g, c) => { D.face.draw(g, c, INK); D.face.within(g, () => { if (c !== PAPER) { D.warm.fill(g, c === INK ? INK : C.accent); D.warm2.fill(g, c === INK ? INK : C.accent); } D.shade.fill(g, INK); D.shadeFe.fill(g, INK); D.smear.fill(g, c === C.pale ? C.hot : INK); D.flecks.fill(g, c === C.pale ? C.hot : INK); }); }, [-100, -110, 100, 124]);
    D.cuffs = cel(D.sprites, dyed, (g, c) => { D.cuff.draw(g, c, INK); D.cuff.within(g, () => { D.cuffSh.fill(g, INK); D.cuffLn.fill(g, INK); }); D.cuffIn.fill(g, INK); }, [-126, -44, 146, 446], 1);
    D.fists = cel(D.sprites, two, (g, c) => { D.fist.draw(g, c, INK); D.fist.within(g, () => D.fistSh.fill(g, INK)); D.rolls.fill(g, INK); D.rollLn.fill(g, INK); }, [-84, -128, 84, 34]);
    D.thumbs = cel(D.sprites, two, (g, c) => { D.thumb.draw(g, c, INK); D.thumb.within(g, () => D.thumbInk.fill(g, INK)); D.whorl.fill(g, PAPER); D.thumbLn.fill(g, INK); }, [-50, -140, 50, 24]);
    D.late = [D.smocks[C.deep], D.skins[C.pale], D.cuffs[C.deep], D.fists[C.pale], D.thumbs[C.pale]];
  }

  /* for tube's inside: the dark side of a sleeve, one clean edge from the shoulder to the wrist. An arm that lies along the light has none, so it can never jump from one side to the other */
  function lee(g, s, N, off, back = -30, ink = INK) {       // back: where the shade begins, behind (-) or before (+) the first point
    let a = 0; for (const n of N) a += (n[0] + n[1]) * 0.7; a /= N.length; const d = a > 0 ? 1 : -1, e = lerp(0.56, off, smooth(0, 0.3, Math.abs(a))), at1 = (i, k) => g.lineTo(s[i][0] + N[i][0] * s[i][2] * k * d, s[i][1] + N[i][1] * s[i][2] * k * d);
    const n = s.length - 1, past = (i, k, l) => g.lineTo(s[i][0] + (N[i][0] * s[i][2] * k * d) - N[i][1] * l, s[i][1] + (N[i][1] * s[i][2] * k * d) + N[i][0] * l);
    g.fillStyle = ink; g.beginPath(); past(0, e, back); for (let i = 0; i <= n; i++) at1(i, e); past(n, e, 30); past(n, 0.8, 30); for (let i = n; i >= 0; i--) at1(i, 0.8); past(0, 0.8, back); g.closePath(); g.fill();
  }
  /* the same shade, combed into the light, and a few drops of everything she has ever painted with. Every tooth and every drop is counted from the hand, so nothing hops about when the arm gets longer */
  function shaggy(g, s, N, off, back, sd, paint = INK) {
    lee(g, s, N, off, back); let a = 0; for (const n of N) a += (n[0] + n[1]) * 0.7; a /= N.length; const d = a > 0 ? 1 : -1, e = lerp(0.56, off, smooth(0, 0.3, Math.abs(a))), Q = F.ruler(s, N); g.fillStyle = INK; g.beginPath();
    for (let k = 0, x = 3; x < Q.all - 4 && k < 40; k++, x += 9 + 5 * Math.abs(F.hash(k * 5 + sd))) { const p = Q.at(Q.all - x), l = p[2] * (0.07 + 0.26 * Math.pow(Math.abs(F.hash(k * 31 + sd)), 1.4)), h = p[2] * e * d, w = 5, X = p[0] + p[3] * h, Y = p[1] + p[4] * h, tx = -p[4], ty = p[3], c = 1.4 * d; g.moveTo(X - tx * w + p[3] * c, Y - ty * w + p[4] * c); g.lineTo(X - p[3] * d * l + tx * l * 0.25, Y - p[4] * d * l + ty * l * 0.25); g.lineTo(X + tx * w + p[3] * c, Y + ty * w + p[4] * c); }
    g.fill(); if (paint) for (let k = 0; k < 9; k++) { const x = 16 + k * 23; if (x > Q.all) break; const p = Q.at(Q.all - x), h = p[2] * 0.36 * F.hash(k * 7 + sd), r = 1.8 + 4.6 * Math.abs(F.hash(k * 3 + sd)); dot(g, p[0] + p[3] * h, p[1] + p[4] * h, r, r * 0.8, paint, h); }
  }
  /* heavy-lidded, drawn by someone who does not flatter. e: open 0..1.15, ang (+ angry), iris, look, flip, squeeze */
  function judge(g, x, y, f, e, glow, dark) {
    const { open, look } = e, skin = dark ? INK : PAPER, pen = dark ? PAPER : INK;
    g.save(); g.translate(x, y); g.scale(f, 1);
    if (e.squeeze > 0.5) { line(g, [[-32, -9, 1.4], [-12, -3, 7], [12, 4, 9], [27, 2, 3]], pen); line(g, [[-30, 14, 1], [-8, 7, 5], [12, 4, 6]], pen); line(g, [[-38, -20, 0.5], [-34, -12, 3], [-36, -4, 0.5]], pen); line(g, [[-42, 4, 0.5], [-36, 6, 2.6], [-34, 14, 0.5]], pen); g.restore(); return; }
    if (open < 0.06) {                                               // the shut half of a measurement: a cheek doing all the work
      line(g, [[-31, -2, 1.4], [-14, 6, 6], [6, 7, 8.5], [27, -3, 2]], pen); line(g, [[-24, 17, 0.8], [2, 21.5, 4], [23, 13, 0.8]], pen); g.restore(); return;
    }
    const W = 29, H = 19 * Math.min(1, 0.7 + open * 0.34), top = lerp(H * 0.7, -H, clamp(open)), round = Math.max(0, open - 0.9) * 26;
    g.beginPath(); g.ellipse(0, 0, W + 3, H + 3.4 + round, 0, 0, TAU); g.fillStyle = INK; g.fill();
    g.save(); g.beginPath(); g.ellipse(0, 0, W, H + round, 0, 0, TAU); g.clip(); g.fillStyle = glow || PAPER; g.fillRect(-40, -40, 80, 80);
    const r = 14.5 * (e.iris === undefined ? 1 : e.iris), ix = look.x * 13 * f, iy = look.y * 8 + 1, gap = H + round - iy - r; dot(g, ix, iy, r, r, INK); if (r > 10 && gap > -1 && gap < 4) dot(g, ix, iy + gap + 1.5, r, r, INK); if (e.color && r > 5) { dot(g, ix, iy, r - 2, r - 2, e.color); dot(g, ix, iy, r * 0.46, r * 0.46, INK); } const gy = Math.max(iy - 7.5, top - round + 4.5); if (r > 6 && H + round - gy > 10) { g.fillStyle = PAPER; g.fillRect(ix - 7 * f - 2.4, gy, 5, 6); }       // a glint hangs under the lid, and goes when there is no room for it
    const a = e.ang || 0, l = top - round, sl = 7 * a;
    g.beginPath(); g.moveTo(-40, -60); g.lineTo(40, -60); g.lineTo(40, l + 5 + sl); g.quadraticCurveTo(0, l - 5 + sl * 0.3, -40, l + 6 - sl); g.fillStyle = skin; g.fill(); g.restore();
    if (!dark) { g.beginPath(); g.ellipse(0, 0, W + 1, H + round + 1.2, 0, 0, TAU); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }      // the rim goes on last: nothing shines through between it and the iris
    line(g, [[-W - 9, 1 + (l + 6) * 0.3 - sl, 0.8], [-W, l * 0.55 + 4 - sl * 0.7, 6], [-9, l - 1, 7.5], [12, l - 0.5 + sl * 0.5, 7], [W + 2, l * 0.5 + 5 + sl * 0.7, 2.4]], pen);
    if (!dark && !e.bald) { line(g, [[-W * 0.8, l - 9 - round * 0.2, 0.4], [-2, l - 14, 2.2], [W * 0.8, l - 6 + sl, 0.4]], INK); for (const q of [-15, -4, 8]) line(g, [[q, (H + round) * Math.sqrt(1 - q * q / W / W) + 1.6, 3.8], [q * 1.18 - 1, H + round + 10, 0.8]], INK); line(g, [[-21, H + 15 + round, 0.8], [0, H + 19.5 + round, 3.6], [19, H + 13 + round, 0.8]], INK); }       // she has been looking at other people's work all day
    g.restore();
  }
  /* F.mouth paints them in one piece. These are the three gaps between hers: without them a wide mouth is only a white one */
  function teeth(g, W, l, r, open, skew, h) {
    if (h < 4 || open < 5) return; const cy = -(l + r) / 2, low = (open - (l + r) * 0.125) / 0.75;
    g.save(); g.beginPath(); g.moveTo(-W, l); g.quadraticCurveTo(skew * W * 0.6, cy, W, r); g.bezierCurveTo(W * 0.95, lerp(r, low, 0.98), -W * 0.95, lerp(l, low, 0.98), -W, l); g.closePath(); g.clip();
    for (const k of [0.25, 0.5, 0.75]) { const v = 1 - k, x = W * (k * k - v * v) + 2 * v * k * skew * W * 0.6, y = v * v * l + 2 * v * k * cy + k * k * r; line(g, [[x, y - 3, 3.6], [x - (k - 0.5) * 3, y + h + 1, 2.4]], INK); } g.restore();
  }
  /* a very small mouth. creep lets the line run on past where it should stop */
  function pout(g, m, pen = INK, flesh = PAPER, lip = null) {
    const W = m.w, c = m.creep || 0, l = m.bend, r = m.bend - (m.skew || 0) * 7;
    if (m.open > 3) { F.mouth(g, { w: W, l: l * 0.6, r: r * 0.6, top: 0, open: m.open, skew: (m.skew || 0) * 0.4, tooth: m.tooth || 0, low: 0, grit: 0, tongue: m.open > 22 ? 0.8 : 0, lip: 7 }, { ink: INK, teeth: PAPER, tongue: lip || PAPER }, { n: 5 }); teeth(g, W, l * 0.6, r * 0.6, m.open, (m.skew || 0) * 0.4, m.tooth || 0); return; }
    const q = []; if (c > 0.03) q.push([-W - 40 * c, l - 34 * c, 0.5], [-W - 16 * c, l - 9 * c, 2.6]); q.push([-W, l, c > 0.03 ? 3.6 : 1], [-W * 0.4, 0, 5.4], [W * 0.35, -1, 5.4], [W, r, c > 0.03 ? 3.6 : 1]); if (c > 0.03) q.push([W + 18 * c, r - 11 * c, 2.8], [W + 46 * c, r - 40 * c, 0.5]);
    line(g, q, pen); if (c > 0.03) line(g, [[-W - 42 * c - 5, l - 34 * c - 8, 0.8], [-W - 48 * c, l - 34 * c - 1, 4], [-W - 44 * c - 5, l - 34 * c + 9, 0.8]], pen);       // the other corner is in the dark
    g.fillStyle = pen; g.beginPath(); g.moveTo(-W * 0.62, 0); g.quadraticCurveTo(-W * 0.3, -9, 0, -4.5); g.quadraticCurveTo(W * 0.3, -9, W * 0.62, -1); g.quadraticCurveTo(0, 4, -W * 0.62, 0); g.fill(); if (lip) line(g, [[-W * 0.4, 5.5, 1], [0, 8, 5], [W * 0.4, 5, 1]], lip);
    line(g, [[-W * 0.4, 10, 0.4], [0, 13, 3], [W * 0.4, 9.5, 0.4]], pen);
  }
  /* the wooden figure on the easel ledge. it takes everything personally.
     d: [lean, head, left arm, left elbow, right arm, right elbow, legs apart, drop]. arms: 0 hangs down, PI straight up */
  function mannequin(g, x, y, k, d, body, joint, t) {
    at(g, x, y, 0, k, () => {
      form0(g, body, joint);
      at(g, 0, -42 + d[7], d[0], 1, () => {
        const limb = (px, py, a, b, l1, l2, w, s) => { const ex = px + Math.sin(a) * l1 * s, ey = py + Math.cos(a) * l1, fx = ex + Math.sin(a + b) * l2 * s, fy = ey + Math.cos(a + b) * l2; for (const [e, c] of [[2.4, joint], [0, body]]) { line(g, [[px, py, w + e], [(px + ex) / 2, (py + ey) / 2, w * 1.25 + e], [ex, ey, w * 0.6 + e]], c); line(g, [[ex, ey, w * 0.6 + e], [(ex + fx) / 2, (ey + fy) / 2, w * 1.05 + e], [fx, fy, w * 0.5 + e]], c); } dot(g, ex, ey, w * 0.42, w * 0.42, joint); dot(g, fx, fy, w * 0.62 + 1, w * 0.62 + 1, joint); dot(g, fx, fy, w * 0.62, w * 0.62, body); return [fx, fy]; };
        for (const s of [-1, 1]) limb(s * 5, 0, d[6], -d[6] * 0.7, 18, 17, 7, s);
        dot(g, 0, -4, 10, 7.5, joint); dot(g, 0, -4, 9, 6.5, body); dot(g, 0, -13, 5, 5, joint);
        g.beginPath(); g.moveTo(-13, -40); g.quadraticCurveTo(0, -46, 13, -40); g.quadraticCurveTo(12, -22, 7, -15); g.quadraticCurveTo(0, -12, -7, -15); g.quadraticCurveTo(-12, -22, -13, -40); g.fillStyle = body; g.fill(); g.lineWidth = 1.8; g.strokeStyle = joint; g.stroke();
        limb(-14, -38, d[2], d[3], 15, 15, 5.4, -1); limb(14, -38, d[4], d[5], 15, 15, 5.4, 1);
        at(g, 0, -45, d[1], 1, () => { dot(g, 0, -1, 3.4, 5, joint); dot(g, 0, -14, 10, 12.4, joint); dot(g, 0, -14, 8.8, 11.2, body); line(g, [[0, -25, 0.8], [0, -14, 2.4], [0, -4, 0.8]], joint, 2.4); });      // a seam for a face
      });
    });
  }
  function form0(g, body, joint) { dot(g, 0, 3, 23, 7, joint); dot(g, 0, 1, 21, 5.4, body); line(g, [[0, 0, 2.6], [0, -34, 2.6]], joint); }

  const BRIM = [150, -90];              // where one takes hold of the beret, in its own space
  const EAR = [126, -4, 0.9];           // where the brush is when she does not need it, and how it lies there. In head space
  function brushTool(g, t) {
    D.stick.draw(g, PAPER, INK); D.ferrule.draw(g, PAPER, INK); const c = tint(PAINT, null, C.hot); D.hairs.fill(g, INK); if (c) at(g, 0, -4, 0, 1, () => { g.scale(0.72, 0.9); g.translate(0, -8); D.hairs.fill(g, c); }); D.hairsHi.fill(g, PAPER);
  }

  function student(g, t, s) {
    const p = D.pose(s, t), jig = s.calm ? 0 : 1, idle = s.mood === 'idle' && !s.morph, rest = D.rest(t, idle ? 1 : 0) * (1 - smooth(0.3, 0.6, D.n)), creep = rest * F.beat(t, 7.8, 3.4, 0.45, 0.1, 1),  lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, breath = Math.sin(t * 1.35);
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * jig, p.sink * 0.5 - 6 * blow);
    // the whole girl tips over from the desk up
    g.save(); g.translate(0, 40); g.rotate(-p.fall * 0.5); g.translate(0, -40 + p.sink * 0.5); if (p.fall) g.scale(1, 1 - p.fall * 0.12);

    // ---- smock
    const lift = breath * -1.8 + p.shoulders;
    g.save(); g.translate(0, lift);
    wash(g, SMOCK, PAPER, C.deep, (c) => press(g, D.smocks, c));
    g.restore();

    // ---- head
    const step = rest * Math.sin(t * 0.7) * 0.5, hx = -26 + p.x + step * 3 * (1 - creep), hy = -188 + p.y - breath * 1.3 * (1 - creep) + creep * 8 - s.beat * 3, size = p.size * (1.06 - blow * 0.05) * (1 + creep * 0.09), turn = p.turn * (1 - lit) + step * 0.025 * (1 - creep) + creep * 0.1;
    g.save(); g.translate(0, lift); g.translate(hx * 0.6 + 14, -108); D.neck.fill(g, INK, (x, y, o) => { o[0] = x + (hx + 16) * 0.3 * (1 - clamp((y - 60) / 76)); o[1] = y - 60; }); g.restore();
    g.save(); g.translate(0, lift); D.collar.forEach((c) => c.draw(g, tint(SMOCK, PAPER, C.pale), INK)); g.restore();
    D.at = { x: hx, y: hy, turn, size, fall: p.fall + p.sink / 60, t };
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size);
    const swing = -turn * 0.7 + Math.sin(t * 1.1) * 0.012, wh = (x, y, o) => { const d = clamp((y + 40) / 200), a = swing * d * d * 1.6; o[0] = x - (y + 60) * a + Math.sin(t * 1.5 + y * 0.03) * 2.2 * d; o[1] = y - Math.abs(x) * 0.02 * Math.sin(t * 1.2) * d; };
    D.hair.fill(g, INK, wh); wash(g, PAINT, null, C.deep, (c) => D.locks.fill(g, c, wh));
    const drop = Math.max(0, p.mouth.open + s.talk * 8 - 6) * 0.72, jaw = (x, y, o) => { const k = smooth(40, 104, y); o[0] = x * (1 - drop * 0.0012 * k); o[1] = y + drop * k; };
    if (drop) { wash(g, SKIN, PAPER, C.pale, (c) => D.face.draw(g, c, INK, jaw)); D.face.within(g, () => { wash(g, SKIN, null, C.accent, (c) => { D.warm.fill(g, c, jaw); D.warm2.fill(g, c, jaw); }); D.shade.fill(g, INK, jaw); D.shadeFe.fill(g, INK, jaw); const q = tint(SKIN, INK, C.hot); D.smear.fill(g, q); D.flecks.fill(g, q, jaw); }, jaw); } else wash(g, SKIN, PAPER, C.pale, (c) => press(g, D.skins, c));
    if (Math.max(p.gloom, lit) > 0.02) D.face.within(g, () => { const k = Math.max(p.gloom, lit); if (k > 0.02) at(g, 0, (k - 1) * 90, 0, 1, () => D.gloom.fill(g, INK)); }, drop ? jaw : undefined);
    dot(g, -27, 60, 8.4, 8.4, skin().fill); dot(g, -27, 60, 5.8, 5.8, INK);
    if (wet.k[PAINT] < 1) { g.save(); g.transform(1, 0, -swing * 0.9, 1, -swing * 40, 0); D.gleam.draw(g); g.restore(); } D.hairRim.fill(g, PAPER, wh);
    const see = D.look(s, t, hx, hy), eye = { x: lerp(see.x, p.lead[0], p.lead[2]) * (1 - lit), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.3, creep) * (1 - lit) }, broke = Math.abs(p.cube[1][1]) > 1, shut = lit > 0 || creep > 0.1 || broke || p.pal > 0.1 || p.cross > 0.1 || s.mood === 'dying' ? 0 : Math.max(F.blink(t, 5.3), blow > 0.5 ? 1 : 0), glow = lit > 0.3 ? (s.glow || PAPER) : null, dark = p.gloom > 0.5 || lit > 0.5;
    const knock = (i, x, y, fn) => { const q = p.cube[i]; at(g, x + q[0], y + q[1], q[2], q[3], fn); };
    for (const [i, x, y, f] of [[0, -37, 4, 1], [1, 37, 2, -1]]) knock(i, x, y, () => judge(g, 0, 0, f, { open: lerp(p.lid[i] * (1 - shut) + creep * (i ? 0.95 : 0.4), 1.1, lit), ang: p.ang, iris: p.iris * (1 - lit * 0.72 - creep * 0.3), color: lit > 0.1 ? null : tint(SKIN, null, C.deep), look: p.cross > 0.01 ? { x: lerp(eye.x, i ? -1.3 : 1.35, p.cross), y: lerp(eye.y, 0.7, p.cross) } : eye, squeeze: i && broke ? 0 : p.squeeze * (1 - lit), bald: i && p.pal > 0.5 }, glow, dark));
    for (const [i, x, f] of [[0, -37, 1], [1, 38, -1]]) { const b = p.brow[i], y = -53 - b[0] * 0.55 - creep * 4 + (dark ? 28 : 0); at(g, x, y, b[1] * f, 1, () => line(g, [[-20, 1, 6], [0, -2, 9], [16, 0, 8]], PAPER)); }          // two dashes, one per opinion
    knock(2, 2, 18, () => at(g, -2, -18, 0, 1, () => D.nose.fill(g, INK)));
    const m = { ...p.mouth }; if (creep) { m.creep = Math.max(m.creep, creep * 1.25); m.bend = lerp(m.bend, -6, creep); m.skew *= 1 - creep; m.w += 10 * creep; }
    m.open += s.talk * 11 * Math.abs(Math.sin(t * 11));
    knock(3, -3, 78, () => pout(g, m, INK, PAPER, tint(SKIN, null, C.hot)));
    if (p.tear > 0.02) { const u = p.tear; line(g, [[-40, 24, 1], [-42, 24 + 26 * u, 3], [-41, 24 + 52 * u, 5]], INK); F.drop(g, -41, 26 + 56 * u, 6.5, Math.PI / 2, tint(SKIN, INK, C.deep), tint(SKIN, PAPER, INK)); }
    if (p.bead > 0.05) { const u = (t * 0.34) % 1, z = Math.min(1, u * 6) * p.bead; F.drop(g, -75 + 3 * u, -34 + 84 * u * u, 7.5 * z, Math.PI / 2, tint(SKIN, PAPER, C.deep), INK); }
    if (BT.Doodles) { const q = p.cube, w = m.open > 3 ? m.w : 27; BT.Doodles.draw(g, t, { eyes: [[-37 + q[0][0], 4 + q[0][1], 27], [37 + q[1][0], 2 + q[1][1], 27 * q[1][3]]], mouth: [-3 + q[3][0], 76 + q[3][1], w], chin: [2, 106 + drop], brow: [4, -46, 62], top: [0, -78, 74, 58], k: 1 }); }
    if (D.arm.kind !== 'brush') { at(g, EAR[0], EAR[1], EAR[2], 1.12, () => brushTool(g, t)); D.lock.fill(g, INK); D.lockLn.fill(g, PAPER); }          // behind her ear, under the hair
    g.restore();
    // ---- hat. whoever holds on to it has one part of the hand behind it, so it can be drawn once more over that
    const tip = D.tip(t, turn), q = p.beret, qy = q[1] - Math.max(0, blow) * 16, qa = q[2] + (tip - turn) * 0.7 + Math.sin(t * 0.9) * 0.008 - 0.04;
    const wb = (x, y, o) => { const d = clamp((Math.abs(x) - 70) / 120); o[0] = x; o[1] = y + (Math.sin(t * 1.1 + (x < 0 ? 0 : 2)) * 4 + turn * x * 0.12) * d; };
    const hat = D.hat = () => { g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size); g.translate(q[0], qy); g.translate(0, -70); g.rotate(qa); g.translate(0, 70);
    D.beret.fill(g, INK, wb); wash(g, HAT, null, C.hot, (c) => { g.save(); D.beret.clip(g, wb); D.beretLit.fill(g, c, wb); g.restore(); }); D.nub.fill(g, INK); D.felt.forEach((q, i) => { g.save(); g.transform(1, turn * 0.09, 0, 1, 0, Math.sin(t * 1.1 + i * 2) * 2.4); q.draw(g); g.restore(); }); D.beretRim.fill(g, PAPER, wb);
    at(g, 52, -122, 0, 1, () => { const c = tint(HAT, PAPER, C.accent); D.beretPaint.fill(g, c); D.beretRun.fill(g, c); });
    g.restore(); };
    hat(); if (D.arm.kind === 'hat') { const o = [0, 0], a = Math.cos(qa), b = Math.sin(qa), c = Math.cos(turn), d = Math.sin(turn); wb(BRIM[0], BRIM[1], o); const x = q[0] + a * o[0] - b * (o[1] + 70), y = qy - 70 + b * o[0] + a * (o[1] + 70); D.brim = [hx + (c * x - d * y) * size, hy + (d * x + c * y) * size, qa + turn]; }
    D.ear = [hx + (Math.cos(turn) * EAR[0] - Math.sin(turn) * EAR[1]) * size, hy + (Math.sin(turn) * EAR[0] + Math.cos(turn) * EAR[1]) * size, EAR[2] + turn];
    mannequin(g, -201 - tight(), -58 - p.sink * 0.4, 1.32, p.doll.map((v, i) => v + (i < 7 ? Math.sin(t * 1.7 + i * 2) * 0.03 : 0)), tint(ROOM, INK, C.hot), tint(ROOM, PAPER, INK), t);
    if (p.over < 0.5) { if (D.arm.kind === 'pal') palette(g, t, p, hx + 44 * size, hy + 3); else arms(g, t, s, p, breath, rest); } else arms(g, t, s, p, breath, rest, 1);
    g.restore(); g.restore();
  }
  /* x, y: the eye that is looking through it */
  function palette(g, t, p, x, y) {
    const up = (1 - D.arm.up) * 330, j = Stage.calm ? 0 : 1;
    at(g, x + Math.sin(t * 39) * 1.5 * j, y + up + Math.sin(t * 34) * 1.5 * j, 0, 1, () => {
      // it is held the way one shows a thing to somebody: her hand comes from behind its lower edge, four fingers lie over the edge on our side, the thumb is on hers
      const grasp = (part) => at(g, 160, 42, 0.87, -NEAR, () => { if (part === 'front') tube(g, [[-5, -21, 20], [-6, 17, 16]], skin().fill, { w: [0, 0] }); F.hold.wrap(g, skin(), { slim: 0.88, long: 0.92, wrist: [-78, 30], part }); }, NEAR);          // between two fingers there is skin and not the rim
      grasp('behind');
      tube(g, [[236, 260, 112], [222, 186, 104], [193, 138, 70]], tint(SMOCK, PAPER, C.deep), { w: [2, 7], round: 1, blunt: 0.3, inside: (q, u, N) => shaggy(q, u, N, 0.16, -30, 5, tint(SMOCK, INK, C.accent)) });
      g.save(); g.beginPath(); g.rect(-200, -200, 520, 420); g.ellipse(0, 0, 43, 39, 0.1, 0, TAU); g.clip('evenodd'); D.pal.draw(g, PAPER, INK); if (wet.k[PAINT] >= 0.5) D.palBlobs.forEach((b, i) => b.fill(g, [C.hot, C.deep, C.accent][i])); else D.palPaint.fill(g, INK); g.restore();
      g.beginPath(); g.ellipse(0, 0, 43, 39, 0.1, 0, TAU); g.lineWidth = 5.5; g.strokeStyle = INK; g.stroke(); line(g, [[-42, 12, 0.8], [-16, 40, 7], [28, 33, 0.8]], INK);
      grasp('front');
    });
  }
  /* one arm, two jobs: measuring you, or holding the brush, which she takes from behind her ear and puts back there. NEAR, FAR: it is the same hand, and nobody may see it grow.
     part 1: only from under the desk to the elbow, which stays behind the page while the rest of it reaches over (part 2) */
  const NEAR = 1.18, FAR = 0.9;
  const off = (x, y, a, k) => { const [u, v] = F.hand.TIP, c = Math.cos(a) * NEAR * k, d = Math.sin(a) * NEAR * k; return [x + u * c - v * d, y + u * d + v * c]; };         // from the wrist to what the fingers hold (k 1) or back (k -1)
  /* the brush goes through between the tip of her thumb, in front, and the tip of her first finger, behind it. The other three have nothing to do and look it.
     prop[0] is how the brush lies, prop[1] how far the grip is turned on the wrist, so that the fingers always come at the handle from the side.
     When she means it, it is a fist: her left hand, the backs of the fingers to us and the thumb behind the handle */
  function holdBrush(g, t, p, x, y) {
    const b = p.prop[1], c = Math.cos(b), d = Math.sin(b), [u, v] = F.hand.TIP, at0 = off(x, y, p.wrist, 1), q = p.fingers.curl;
    if (q[1] + q[2] + q[3] > 1.6) { const a = p.wrist + p.prop[0] + Math.PI, e = Math.cos(a), f = Math.sin(a), X = x - at0[0], Y = y - at0[1], l = Math.hypot(X, Y) * 1.3 / NEAR, w = clamp(Math.atan2(X * e + Y * f, Y * e - X * f), 0.45, 1.5); return void at(g, at0[0], at0[1], a, NEAR, () => F.hold.shaft(g, skin(), { r: 5, slim: 0.88, wrist: [Math.sin(w) * l, Math.cos(w) * l] }, () => at(g, 0, 0, Math.PI, 1, () => brushTool(g, t)))); }
    at(g, at0[0], at0[1], p.wrist + b, NEAR, () => F.hold.pinch(g, skin(), { slim: 0.88, curl: (q[1] + q[2] + q[3]) / 3, wrist: [-1.3 * (u * c + v * d), 1.3 * (u * d - v * c)] }, () => at(g, 0, 0, p.prop[0] - b, 1, () => brushTool(g, t))));
  }
  function arms(g, t, s, p, breath, rest = 0, part = 0) {
    const a = D.arm, kind = a.kind, w = a.ear ? 1 - a.up : 0, sunk = a.ear ? 0 : (1 - a.up) * 330, flesh = skin().fill, cloth = tint(SMOCK, PAPER, C.deep); if (sunk > 325) return;
    if (!a.go) a.last = { hand: p.hand, elbow: p.elbow, wrist: p.wrist, fingers: p.fingers, prop: p.prop, thumb: p.thumb }; else if (a.ear && a.last) p = { ...p, ...a.last };         // on its way to the ear it starts from where it was, not from where the next mood would like to have it
    if (w) { const [ex, ey, ea] = D.ear, tilt = -0.5; p = kind === 'thumb' ? { ...p, thumb: F.mix(p.thumb, [ex + 34, ey + 96, -0.3], w) } : { ...p, hand: F.mix(p.hand, off(ex, ey, tilt, -1), w), elbow: F.mix(p.elbow, [ex + 160, ey + 190], w), wrist: lerp(p.wrist, tilt, w), fingers: F.mix(p.fingers, DAINTY, clamp(w)), prop: F.mix(p.prop, [ea - tilt, 0], w) }; }
    if (kind !== 'thumb') {
      /* she holds on to her hat: four fingers over the edge of it, on top, the thumb under it, and her arm comes up from below */
      const brim = kind === 'hat' ? [D.brim[0], D.brim[1] + sunk, D.brim[2] + 0.5] : null, clasp = (part) => at(g, brim[0], brim[1], brim[2], -NEAR, () => F.hold.wrap(g, skin(), { slim: 0.88, wrist: [-62, 52], part }), NEAR);
      const c = Math.cos(p.wrist), d = Math.sin(p.wrist), x = brim ? brim[0] + NEAR * (52 * Math.cos(brim[2]) - 44 * Math.sin(brim[2])) : p.hand[0], y = brim ? brim[1] + NEAR * (52 * Math.sin(brim[2]) + 44 * Math.cos(brim[2])) : p.hand[1] + sunk, ey = p.elbow[1] + sunk * 0.6;
      if (ey < -20 && part < 2) tube(g, [[p.elbow[0] - 14, ey + 170, 116], [p.elbow[0], ey + 30, 98]], cloth, { w: [2, 7], inside: (q, u, N) => { const d = N[0][0] > 0 ? -1 : 1, n = u.length - 1; q.fillStyle = INK; q.beginPath(); for (let i = 0; i <= n; i++) q.lineTo(u[i][0] + N[i][0] * u[i][2] * 0.02 * d, u[i][1]); for (let i = n; i >= 0; i--) q.lineTo(u[i][0] + N[i][0] * u[i][2] * 0.8 * d, u[i][1]); q.closePath(); q.fill(); } });      // an arm that comes from above is two shapes. The dark side is the inner one, under the forearm: outside is the light edge that shows where the arm goes, also in front of a black window
      if (part === 1) return;
      if (brim) clasp('behind'); else holdBrush(g, t, p, x, y - breath * 1.4);          // her wrist goes into the sleeve
      tube(g, [[p.elbow[0], ey + 30, 96], [lerp(p.elbow[0], x, 0.5) + 16, lerp(ey, y, 0.5) + 8, 88], [x - d * 25, y + c * 25, 67]], cloth, { w: [2, 7], round: 1, blunt: 0.3, inside: (q, u, N) => shaggy(q, u, N, 0.16, -60, 5, tint(SMOCK, INK, C.accent)) });
      if (brim) { D.hat(); clasp('front'); }
      if (p.drip > 0.4 && kind === 'brush') { const a = p.wrist + p.prop[0], b = off(x, y, p.wrist, 1), bx = b[0] + Math.sin(a) * 112 * NEAR, by = b[1] - Math.cos(a) * 112 * NEAR; for (let i = 0; i < 2; i++) { const u = (t * 1.1 + i * 0.5) % 1; F.drop(g, bx, by + u * u * 150, 5.5 * Math.min(1, u * 5), Math.PI / 2, tint(PAINT, INK, C.hot), tint(PAINT, PAPER, INK)); } }
    }
    if (kind === 'thumb') {
      const k = (t * 0.42) % 3, up = -24 * rest * smooth(1, 1.12, k) * (1 - smooth(2, 2.12, k)), flat = Math.max(rest * smooth(2.3, 2.42, k) * (1 - smooth(2.86, 2.98, k)), p.verdict) + Math.min(0, p.verdict);
      const x = p.thumb[0] + Math.sin(t * 0.8) * 2, y = p.thumb[1] + sunk + up - breath * 2 + flat * -6;
      at(g, x, y, p.thumb[2] + Math.sin(t * 1.1) * 0.012, FAR, () => {
        wash(g, SMOCK, PAPER, C.deep, (q) => press(g, D.cuffs, q));
        at(g, 0, -4, -flat * 1.45, 1, () => {
          at(g, -4, -92, p.bend * 0.7 + Math.sin(t * 1.9) * 0.02, 1, () => { if (wet.k[PAINT] <= 0) return D.thumbs[flesh].draw(g); D.thumb.draw(g, flesh, INK); D.thumb.within(g, () => { D.thumbInk.fill(g, INK); wash(g, PAINT, null, C.hot, (q) => at(g, 0, -7, 0, 1, () => D.thumbInk.fill(g, q))); }); D.whorl.fill(g, PAPER); D.thumbLn.fill(g, INK); });
          D.fists[flesh].draw(g);
        });
      });
    }
  }

  /* a hand hung over the page's top edge by the wrist: five separate fingers with joints, nothing like a paw.
     o: s scale, fingers [[root x, root y, reach over the edge, sideways, width]...], far how much of that reach is left across (long nails add to it), sunk how far down the space already is that it paints in, tap(i) 0..1, press, lift, nail(g, i) at each tip, skin, over(g), arm(g) */
  function drape(g, x, y, skin, o) {
    const lift = o.lift || 0, ink = skin.ink; if (lift > 0.985) return; const up = smooth(0, 1, lift);
    const v = Stage.view, here = { x: x - up * (v.side ? Math.max(200, x - v.l + 110) : 200), y: y - up * 250 - Math.sin(up * Math.PI) * 24, rot: -0.45 * up, s: o.s };          // across it starts further in, and has to be out of the window before it is gone
    at(g, here.x, here.y, here.rot, here.s, () => {
      const far = Stage.view.side ? o.far || 1 : 1, F2 = o.fingers.map((f, i) => { const d = Math.max(o.tap ? o.tap(i) : 0, clamp(lift * 2.2 - i * 0.12)); return { x0: f[0], y0: f[1], x1: f[0] + f[3] * 0.45, y1: -6 - d * 16, x2: f[0] + f[3], y2: f[2] * far * (1 - d * 0.55) + (o.press || 0) * 4, w: f[4], d }; });
      if (lift < 0.3) for (const f of F2) tube(g, [[f.x1 + 9, 0, f.w * 1.04], [f.x2 + 9 + f.d * 5, f.y2 + 2 + f.d * 8, f.w * 0.76]], ink, { w: [0, 0], blunt: 1.15 });
      F.sill(g, o.arm, { ...here, y: here.y + (o.sunk || 0) }); o.palm.draw(g, skin.fill, ink); o.palm.within(g, () => o.palmSh.fill(g, ink));
      F2.forEach((f, i) => {
        tube(g, [[f.x0 - (f.x1 - f.x0) * 0.4, f.y0 - 15, f.w * 0.92], [f.x0, f.y0, f.w * 1.04], [f.x1, f.y1, f.w * 1.1], [f.x2, f.y2, f.w * 0.72]], skin.fill, { w: [1.8, 5.5], shade: 0.7, ink, blunt: 1.15, root: 26, inside: o.inside ? (q, u, N) => o.inside(q, u, N, i, f) : null });
        line(g, [[f.x1 - f.w * 0.36, f.y1 + 1, 0.5], [f.x1, f.y1 - 3, 2.8], [f.x1 + f.w * 0.34, f.y1 + 1.6, 0.5]], ink);
        if (o.nail) at(g, f.x2, f.y2, Math.atan2(f.y2 - f.y1, f.x2 - f.x1) - Math.PI / 2, 1, () => o.nail(g, i, f));
      });
      if (o.over) o.over(g);
    });
  }
  function studentHand(g, t, s) {
    const p = D.pose(s, t), q = beside(84, 0, 50), busy = p.drum;
    const tap = (i) => { const k = ((t * Math.max(1, busy)) % 2.9) * 3.2 - i * 0.42; return busy > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    g.save(); if (p.sink) g.translate(-p.sink * (Stage.view.side ? 1.3 : 0.7), p.sink * 0.1);
    const side = Stage.view.side, cloth = tint(SMOCK, PAPER, C.deep), dye = (i) => tint(PAINT, INK, [C.deep, C.hot, C.accent, C.deep, C.hot][i]);
    drape(g, q.x, q.y, skin(), {
      s: 0.92, tap, lift: s.lift, press: p.grip + s.hurt, palm: D.paw || (D.paw = pawShape()), palmSh: D.pawSh, far: 0.9, sunk: p.sink * 0.1,
      fingers: [[-38, -28, 30, -12, 19], [-12, -32, 42, -2, 21], [14, -30, 40, 8, 21], [38, -22, 28, 20, 19]],
      arm: () => {                                                     // a rolled sleeve, a wrist, a hand
        tube(g, [...(side ? [[-430, 66, 118]] : []), [-250, 14, 110], [-180, -8, 98], [-120, -24, 86]], cloth, { w: [2, 7], shade: 1.2, blunt: 0.1, inside: (c, u, N) => shaggy(c, u, N, 0.2, -30, 21, tint(SMOCK, INK, C.accent)) });
        at(g, -118, -25, -0.2, 1, () => { dot(g, 6, 0, 13.5, 47, INK); dot(g, 3, 0, 12, 43.5, cloth); dot(g, 9, 1, 8.4, 37, INK); });
        tube(g, [[-112, -28, 44], [-90, -36, 44], [-66, -40, 48]], skin().fill, { w: [1.8, 5.5], round: 1, blunt: 0.2 });
        if (!side) tube(g, [[-6, -40, 26], [46, -30, 22], [78, -19, 19], [98, -13, 14]], skin().fill, { w: [1.6, 5], blunt: 1.1 }), dot(g, 97, -14, 8.6, 6, dye(4), 0.3);          // the thumb comes from under the palm, behind the four fingers, and lies along the edge. Across it stays under the palm
      },
      inside: (c, u, N, i, f) => {
        c.fillStyle = dye(i); c.beginPath(); const e = u.length - 1 - Math.ceil(Math.hypot(f.x2 - f.x1, f.y2 - f.y1) / 6) + [1, 0, 1, 1][i];
        if (side && dye(i) === INK) { const n = u.length - 1, h = (k) => u[k][2] * 0.5 - 2.4; for (let k = e; k <= n; k++) c.lineTo(u[k][0] + N[k][0] * h(k), u[k][1] + N[k][1] * h(k)); for (let k = n; k >= e; k--) c.lineTo(u[k][0] - N[k][0] * h(k), u[k][1] - N[k][1] * h(k)); c.closePath(); c.fill(); dot(c, u[n][0], u[n][1], h(n), h(n) + 1, INK); return; }          // black fingertips on the dark panel would be missing: there a rim of skin goes round the ink
        for (let k = e; k < u.length; k++) c.lineTo(u[k][0] + N[k][0] * u[k][2], u[k][1] + N[k][1] * u[k][2]); c.lineTo(u[u.length - 1][0], u[u.length - 1][1] + 30); for (let k = u.length - 1; k >= e; k--) c.lineTo(u[k][0] - N[k][0] * u[k][2], u[k][1] - N[k][1] * u[k][2]); c.fill();
      },          // dipped to the second joint
      nail: (c, i, f) => { dot(c, 0, 2, f.w * 0.24, f.w * 0.3, PAPER); },
    });
    if (p.over >= 0.5) F.sill(g, () => arms(g, t, s, p, 0, 0, 2), { x: 0, y: p.sink * 0.1, rot: 0, s: 1 });
    g.restore();
  }
  function pawShape() { seed(60800); D.pawSh = blot('-90,-20! -40,-26 0,-20 40,-22 60,-6! 60,20! -90,20!', { rough: 0.8 }); return form('-86,-62 -50,-68 -10,-66 26,-56 50,-38 52,-18 30,-10 -10,-12 -48,-10 -84,-18', { w: [1.8, 5], rough: 0.6 }); }

  /* ================================================================ GALLERY
     A museum, and everybody has gone home. There is one lamp, and it belongs to her. From the back to the front:
       the next rooms   one behind the other through an arch on our right, and in the last one a canvas with nothing on it (Dot has not met her yet). The guard has gone: his cap, his chair, his torch on the floor
       the wall         paper with eyes on it that are shut, black but for where her lamp reaches it; a duchess in a ruff who does not let you out of hers; the rule
       her picture      a mountain at night behind her, and up the path goes somebody with a lantern. That is where the guard is
       the frame        carved, combed with shadow, two angels asleep on its corners
     In the second round the lamp hangs by one screw and flickers, the paper has opened its eyes, everybody has left their frames and stands in the arch, and all paint runs up instead of down.
     How much there is to see beside the frame: 150 units on a small phone, 50 on a tall one, nothing across (hangs) */
  /* put an authored string somewhere else: move, turn, scale */
  function put(str, x, y, rot = 0, k = 1, flip = 1) {
    const c = Math.cos(rot), d = Math.sin(rot);
    return str.trim().split(/\s+/).map((q) => { const e = q.endsWith('!'), a = q.replace('!', '').split(',').map(Number), px = a[0] * k * flip, py = a[1] * k; return `${(x + px * c - py * d).toFixed(1)},${(y + px * d + py * c).toFixed(1)}${a[2] === undefined ? '' : ',' + a[2] * k}${e ? '!' : ''}`; }).join(' ');
  }
  const IN = { l: -190, r: 190, t: -320, b: 74 }, OUT = { l: -237, r: 237, t: -374, b: 118 };       // the frame, inside and outside
  const DIM = { wall: '#3a112c', hot: '#7d1450', deep: '#12307e', gold: '#7b5612', pale: '#b7a37c', sky: '#0b1737' };       // the same five colors where her lamp does not get to
  /* on a small phone the bar with her name hides the top of the frame: there it hangs a little lower, and the angels are seen */
  const sag = () => clamp(Stage.view.t + 356, 0, 22);
  function hangs(v) { const r = Math.min(v.r, 392), far = r > 330; return { r, lady: r < 274 ? null : far ? [70 - r, -250, 1.02, -0.05] : [8 - r, -246, 1.02, -0.04], rule: far ? [68 - r, -130, 0.98] : null, arch: r < 250 ? null : far ? 324 : r + 4 }; }

  const LID = '-24,0! -12,-11 0,-14 12,-11 24,0! 12,10 0,13 -12,10', LEAF = '0,-20! 9,-34 0,-54 -9,-34';
  /* the wallpaper: an eye, a leaf above it and one below. flower on ground; awake: it looks */
  function damask(g, r, flower, ground, awake) {
    for (let y = -478, j = 0; y < -70; y += 62, j++) for (let x = -494 + (j % 2) * 38; x < 520; x += 76) {
      if (Math.abs(x) > r + 30 || (Math.abs(x) < 196 && y > -330)) continue;
      if (awake) { const a = 0.24 * F.hash(x * 3 + y); blot(put(LID, x, y, a, 1.06), { rough: 0.8 }).fill(g, flower); blot(put(LID, x, y + 1, a, 0.84), { rough: 0.5 }).fill(g, awake); dot(g, x - 5 * Math.sign(x), y + 2, 7.4, 8.4, C.ink); dot(g, x - 5 * Math.sign(x) - 2.4, y - 1, 2, 2.2, awake); brush(put('-28,-3,1 -12,-15,4 12,-15,4 28,-3,1', x, y, a), { rough: 0.5 }).fill(g, flower); continue; }
      blot(put(LID, x, y), { rough: 0.6 }).fill(g, flower); for (const a of [0, Math.PI]) blot(put(LEAF, x, y, a), { rough: 0.5 }).fill(g, flower);
      brush(put('-24,-1,1 -10,5,3.2 10,5,3.2 24,-1,1', x, y), { rough: 0.3 }).fill(g, ground); for (const k of [-12, 0, 12]) brush(put(`${k},5,2.6 ${k * 1.25},12,1`, x, y), { rough: 0.2 }).fill(g, ground);
    }
  }
  /* where her lamp falls on the wall: a bell of light with claws */
  const BELL = '-318,-470! -322,-388 -312,-330 -292,-276 -272,-226 -262,-170 -250,-112! -236,-70! 236,-70! 250,-120! 260,-186 276,-240 298,-290 318,-340 326,-392 318,-470!';
  function bell(g, r) {
    const b = blot(BELL, { rough: 2, step: 8 }); g.save(); b.clip(g); g.fillStyle = C.hot; g.fillRect(-340, -480, 680, 420); damask(g, r, C.ink, C.hot, null); g.restore();
    feather('-320,-400 -312,-330 -292,-276 -272,-226 -262,-170 -248,-110', { n: 26, len: [14, 52], w: 15, dir: Math.PI - 0.5, flat: 1 }).fill(g, C.hot); feather('326,-400 318,-340 298,-290 276,-240 260,-186 250,-120', { n: 26, len: [14, 48], w: 15, dir: 0.5, flat: 1 }).fill(g, C.hot);
    feather('-330,-440 -320,-380 -308,-322 -286,-262 -268,-206 -256,-140', { n: 22, len: [16, 54], w: 12, dir: -0.5, flat: 1 }).fill(g, C.ink); feather('334,-440 322,-380 312,-326 290,-268 268,-206 254,-140', { n: 22, len: [16, 54], w: 12, dir: Math.PI + 0.5, flat: 1 }).fill(g, C.ink);
  }
  /* and in the second round, when the lamp hangs: it only gets round the edge of the frame now */
  function gleam(g) {
    const E = '-252,-60 -264,-150 -272,-230 -280,-300 -266,-372 -140,-404 0,-410 140,-404 262,-376 272,-300 262,-220 256,-140 250,-60', ring = (e) => blot(e.replace(/^\S+/, '$&!') + '! 200,-60! 196,-320! -196,-320! -200,-60!', { rough: 2.4, step: 7 }); seed(63030); ring(E).fill(g, DIM.hot);
    feather(E, { n: 54, len: [14, 46], w: 16, flat: 1, flip: 1 }).fill(g, DIM.hot); const near = '-246,-60 -252,-140 -258,-226 -264,-300 -252,-366 -140,-394 -20,-396'; blot(near.replace(/^\S+/, '$&!') + '! -20,-330! -196,-320! -200,-60!', { rough: 2 }).fill(g, C.hot); feather(near, { n: 34, len: [10, 34], w: 13, flat: 1, flip: 1 }).fill(g, C.hot); feather(E, { n: 44, len: [6, 20], w: 11, flat: 1 }).fill(g, C.ink);          // it has slid to the left, so that is where it is pink
  }
  /* the duchess, from the ruff up. 0,0 between her eyes, which are painted without what looks out of them: that part is alive (peer) */
  function duchess(g, skin, wig, lace, dress) {
    blot('-54,74! -48,46 -28,36 28,36 48,46 54,74!', { rough: 0.8 }).fill(g, dress);
    form('-18,2 -29,-16 -28,-40 -15,-58 4,-63 22,-54 31,-34 29,-12 18,2! 0,-10', { w: [1.6, 4], rough: 0.8 }).draw(g, wig, C.ink); for (const s of ['-17,-4,1 -24,-22,3 -18,-44,2.4 -4,-54,.8', '-6,-12,1 -11,-30,3 -2,-48,2.4 10,-52,.8', '8,-12,1 6,-28,3 15,-42,1', '18,-6,1 21,-20,2.6 26,-32,.8']) brush(s, { rough: 0.5 }).fill(g, C.ink);
    const ruff = form('-46,42 -40,30 -20,24 0,22 20,24 40,30 46,42 38,53 18,58 0,59 -18,58 -38,53', { w: [1.8, 4.6], rough: 0.9 }); ruff.draw(g, lace, C.ink); ruff.within(g, () => { for (let i = -8; i < 9; i++) { const a = i * 0.172, x = Math.sin(a) * 50, y = 30 + Math.cos(a) * 32; brush(`${x * 0.2},26,.6 ${x * 0.7},${lerp(28, y, 0.6)},2.2 ${x},${y},3.6`, { rough: 0.3 }).fill(g, C.ink); } blot('-50,20! -16,20! -26,40! -18,62! -50,62!').fill(g, C.ink); });
    const face = form('-16,-14 -18,4 -13,22 -3,33 7,30 15,14 17,-10 2,-20', { w: [1.4, 3.6], rough: 0.5 }); face.draw(g, skin, C.ink); face.within(g, () => { blot('-24,-24! -5,-24! -10,-10! -4,2! -9,14! -3,24! -8,40! -24,40!', { rough: 0.8 }).fill(g, C.ink); feather('-6,-22 -8,-8 -5,4 -8,16 -4,32', { n: 11, len: [4, 11], w: 4, dir: 0.16, flat: 1 }).fill(g, C.ink); });
    brush('3,-4,.8 5,8,2 1,13,2.6 -3,12,1', { rough: 0.3 }).fill(g, C.ink); brush('-4,21,1 1,19,3.4 7,22,1', { rough: 0.3 }).fill(g, C.hot); brush('-5,22,.6 1,20.5,1.4 8,24,.6', { rough: 0.2 }).fill(g, C.ink); dot(g, 11, 15, 1.7, 1.7, C.ink);
    for (const x of [-8, 9]) { dot(g, x, 0, 6.2, 4.6, C.ink); dot(g, x, 0.4, 5, 3.5, skin); brush(`${x - 7},-1,1 ${x},-6,3 ${x + 7},-1,1`, { rough: 0.2 }).fill(g, C.ink); brush(`${x - 6},-12,1 ${x + 1},-16,2.2 ${x + 7},-13,.8`, { rough: 0.3 }).fill(g, C.ink); }
  }
  /* somebody's eyes that were painted without their dots. They go with you, and now and then they have to shut them */
  function peer(g, t, s, x, y, k, i, w = 5, h = 3.5, apart = 8.5, color = C.pale) {
    const b = (t + i * 2.7) % 5.3 < 0.15, q = clamp((s.look.x - x) / 260, -1, 1), u = clamp((s.look.y - y) / 320, -1, 1); for (const d of [-1, 1]) { const X = x + (d * apart + 0.5) * k; if (b) { dot(g, X, y, w * k * 1.2, h * k * 1.2, C.ink); continue; } if (color) dot(g, X, y, w * k, h * k, color); dot(g, X + q * (w - h * 0.62) * k, y + u * k * 0.9, h * 0.72 * k, h * 0.78 * k, C.ink); }
  }
  /* a frame for anybody else: gold that has seen no lamp for a while */
  function oldFrame(g, w, h, lit) {
    form(`${-w - 11},${-h - 11}! ${w + 11},${-h - 12}! ${w + 12},${h + 11}! ${-w - 11},${h + 12}!`, { w: [2.4, 6], rough: 0.9 }).draw(g, DIM.gold, C.ink); if (lit) blot(`${w - 1},${-h - 10}! ${w + 10},${-h - 11}! ${w + 11},${h + 9}! ${w - 1},${h + 9}!`, { rough: 0.8 }).fill(g, C.accent);
    for (let y = -h; y <= h; y += 15) for (const d of [-1, 1]) brush(`${d * (w + 11)},${y - 6},1 ${d * (w + 5)},${y},4 ${d * (w - 1)},${y + 6},1`, { rough: 0.5 }).fill(g, C.ink); for (let x = -w; x <= w; x += 15) for (const d of [-1, 1]) brush(`${x - 6},${d * (h + 11)},1 ${x},${d * (h + 5)},4 ${x + 6},${d * (h - 1)},1`, { rough: 0.5 }).fill(g, C.ink);
    blot(`${-w},${-h}! ${w},${-h - 1}! ${w + 1},${h}! ${-w},${h + 1}!`, { rough: 0.6 }).fill(g, C.ink);
  }
  function paintLady(g, [x, y, k, rot], gone) {
    at(g, x, y, rot, k, () => {
      blot('-52,-68! 78,-64! 88,92! -46,90!', { rough: 1.4 }).fill(g, C.ink); oldFrame(g, 46, 58, 1);
      if (!gone) { g.save(); g.beginPath(); g.rect(-45, -57, 90, 114); g.clip(); blot('-50,-60! 50,-60! 50,20 20,-4 -4,-40 -40,-52 -50,-20!', { rough: 2 }).fill(g, DIM.deep); feather('50,16 22,-8 -2,-42 -40,-54', { n: 14, len: [8, 26], w: 9, dir: 2.3, flat: 1 }).fill(g, DIM.deep); at(g, 0, 0, 0, 1, () => duchess(g, C.pale, DIM.pale, C.pale, C.ink)); g.restore(); return; }
      // she has stepped out. What is left is the hole she made, and her color, which goes up
      blot('-45,-57! -20,-56! -28,-36! -14,-20! -30,2! -18,22! -34,40! -24,57! -45,57!', { rough: 1 }).fill(g, DIM.deep); blot('45,-57! 30,-57! 34,-30! 24,-8! 36,16! 26,38! 34,57! 45,57!', { rough: 1 }).fill(g, DIM.deep); for (const q of ['-28,-36,1 -16,-32,5 -10,-22,1', '-30,2,1 -18,8,6 -8,20,1', '24,-8,1 14,-2,5 8,10,1']) brush(q, { rough: 0.6 }).fill(g, DIM.pale);
    });
  }
  function paintRule(g, [x, y, k], loose) {       // on a brass stand, and the rope hangs from it
    if (!loose) for (const d of [-1, 1]) { brush(`${x + d * 8},-86,14 ${x + d * 42},-60,16 ${x + d * 92},-78,14`, { rough: 0.8 }).fill(g, C.ink); brush(`${x + d * 8},-87,9 ${x + d * 42},-62,10.5 ${x + d * 92},-80,9`, { rough: 0.6 }).fill(g, C.hot); for (let i = 0; i < 7; i++) brush(`${x + d * (14 + i * 12)},${-84 + 21 * Math.sin((i + 0.5) / 7 * 3)},1 ${x + d * (19 + i * 12)},${-72 + 21 * Math.sin((i + 0.5) / 7 * 3)},3`, { rough: 0.3 }).fill(g, C.ink); }
    form(`${x - 6},-96! ${x + 6},-96! ${x + 7},30! ${x - 7},30!`, { w: [1.6, 4], shade: 0 }).draw(g, C.accent, C.ink); brush(`${x + 1},-90,5 ${x + 1},26,5`, { rough: 0.5 }).fill(g, DIM.gold);
    at(g, x, y, loose ? 0.34 : -0.02, k, () => { blot('-46,-38! 58,-38! 60,52! -44,50!', { rough: 1 }).fill(g, C.ink); form('-50,-44! 50,-45! 51,44! -49,45!', { w: [2.4, 7], rough: 0.8 }).draw(g, loose ? DIM.pale : C.pale, C.ink); blot('-50,-45! -18,-45! -30,-10! -24,12! -38,45! -50,46!', { rough: 1 }).fill(g, loose ? DIM.gold : DIM.pale); say(g, 'NO', 0, -24, 29, 0, loose ? DIM.hot : C.hot, 'Thick'); say(g, 'FLASH', 0, 2, 27, 0, C.ink, 'Thick'); say(g, 'she wakes up', 0, 27, 17, -0.03, C.ink); });
  }
  /* room after room. Z: how far away, 1 is the arch itself. X and Y are measured from the point where everything disappears */
  const RUN = [1, 1.9, 3.6, 7], EYE = -214;
  function paintRooms(g, cx, gone) {
    const P = (X, Y, z) => [cx + X / z, EYE + Y / z], F0 = 150, T = -128, quad = (q, c) => { trace(g, q); g.fillStyle = c; g.fill(); }, arch = (z, half, crown, foot = F0) => { const [l, b] = P(-half, foot, z), [r, c] = P(half, crown, z), m = P(0, crown + half * 0.9, z)[1]; g.beginPath(); g.moveTo(l, b); g.lineTo(l, m); g.bezierCurveTo(l, c, r, c, r, m); g.lineTo(r, b); g.closePath(); };
    g.save(); arch(1, 70, T - 4); g.clip(); g.fillStyle = C.ink; g.fillRect(cx - 90, -400, 180, 400);
    if (gone) {          // nobody is where they belong. Behind them the last lamp is pink
      g.fillStyle = DIM.hot; g.fillRect(cx - 90, -400, 180, 400); const glow = `${cx - 54},-120 ${cx - 52},-206 ${cx - 34},-264 ${cx + 2},-282 ${cx + 36},-268 ${cx + 54},-206 ${cx + 56},-120`; blot(glow.replace(/^\S+/, '$&!') + '!', { rough: 2, step: 7 }).fill(g, C.hot); feather(glow, { n: 22, len: [8, 26], w: 11, flat: 1, flip: 1 }).fill(g, C.hot);
      // the gentleman in the hat, the one with the pearl, and the duchess, who has come to the front
      at(g, cx + 30, -232, 0.06, 0.96, () => { blot('-40,120! -38,40 -18,28 -18,6 -20,-14! -34,-16! -33,-22! -19,-23! -18,-60! 18,-61! 19,-23! 33,-22! 34,-16! 20,-14! 18,6 18,28 38,40 42,120!', { rough: 0.9 }).fill(g, C.ink); brush('-17,15,1 -9,9,6 0,12,4 9,9,6 17,15,1', { rough: 0.4 }).fill(g, DIM.pale); });
      at(g, cx + 24, -160, -0.1, 0.86, () => { blot('-34,90! -30,38 -12,28 -18,8 -20,-14 -8,-30 14,-32 26,-18 22,4 36,26! 24,28 18,20 12,30 30,40 36,90!', { rough: 0.9 }).fill(g, C.ink); brush('-20,-14,2 -2,-20,9 22,-14,2', { rough: 0.6 }).fill(g, DIM.deep); dot(g, -17, 22, 4.4, 5.4, C.pale); });
      at(g, cx - 27, -190, 0.05, 1.14, () => duchess(g, C.ink, C.ink, DIM.pale, C.ink)); g.fillStyle = C.ink; g.fillRect(cx - 90, -96, 180, 100);
    } else {
      const tiles = (z0, z1, n, half, light, dark) => { for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { const a = Math.pow(z1 / z0, i / n) * z0, b = Math.pow(z1 / z0, (i + 1) / n) * z0, x = -half + k * half / 4; quad([P(x, F0, a), P(x + half / 4, F0, a), P(x + half / 4, F0, b), P(x, F0, b)], (i + k) % 2 ? light : dark); } };
      const wall = (z, half, c) => quad([P(-half, T - 30, z), P(half, T - 30, z), P(half, F0, z), P(-half, F0, z)], c);
      wall(1.9, 110, DIM.wall); hatch(`${cx - 62},-310! ${cx + 62},-310! ${cx + 62},-136! ${cx - 62},-136!`, { a: -1, s: 7, w: 2.6, dash: 40, fray: 10 }).fill(g, C.ink); tiles(1, 1.9, 4, 130, DIM.gold, C.ink);
      for (const d of [-1, 1]) quad([P(d * 140, T - 40, 1), P(d * 110, T - 30, 1.9), P(d * 110, F0, 1.9), P(d * 140, F0, 1)], C.ink);
      // two more of them, left and right of the door: the gentleman in the hat, and the one with the pearl
      for (const d of [-1, 1]) at(g, cx + d * 40, -212, d * 0.04, 1, () => { blot('-12,-16! 14,-16! 15,20! -10,20!').fill(g, C.ink); form('-12,-17! 12,-17! 12,17! -12,17!', { w: [1, 2.6], rough: 0.4, step: 3 }).draw(g, C.accent, C.ink); g.fillStyle = C.ink; g.fillRect(-8.6, -13.6, 17.2, 27); g.fillStyle = DIM.pale; dot(g, 0, 1, 5.4, 7, DIM.pale); if (d < 0) { g.fillStyle = C.ink; g.fillRect(-5, -12, 10, 8); g.fillRect(-7.6, -5, 15.2, 2.4); brush('-4.6,5,.6 0,3.4,2.6 4.6,5,.6', { rough: 0.1, step: 2 }).fill(g, C.ink); } else { blot('-7,-1 -5,-9 4,-10 8,-3! 2,-5', { rough: 0.2, step: 2 }).fill(g, C.deep); dot(g, -5.4, 7, 1.8, 2.2, C.pale); } });
      // the room behind that one has the moon in its skylight
      g.save(); arch(1.9, 50, -84); g.clip(); wall(3.6, 130, C.deep); g.fillStyle = C.ink; g.fillRect(cx - 40, -330, 80, 84); tiles(1.9, 3.6, 4, 110, C.pale, DIM.deep); for (const d of [-1, 1]) quad([P(d * 130, T - 90, 1.9), P(d * 78, T - 30, 3.6), P(d * 78, F0, 3.6), P(d * 130, F0, 1.9)], DIM.deep); feather(`${cx - 24},-252 ${cx},-250 ${cx + 24},-252`, { n: 10, len: [6, 18], w: 6, dir: Math.PI / 2, flat: 1 }).fill(g, C.ink);
      // and in the last one somebody has hung a canvas with nothing on it
      g.save(); arch(3.6, 46, -74); g.clip(); g.fillStyle = C.ink; g.fillRect(cx - 20, -260, 40, 90); tiles(3.6, 7, 2, 80, DIM.hot, C.ink); g.fillStyle = C.pale; g.fillRect(cx - 7, -224, 14, 17); g.restore(); g.lineWidth = 2; g.strokeStyle = C.ink; arch(3.6, 46, -74); g.stroke(); g.restore(); g.lineWidth = 4; g.strokeStyle = C.ink; arch(1.9, 50, -84); g.stroke(); g.lineWidth = 1.8; g.strokeStyle = C.accent; arch(1.9, 54, -90); g.stroke();
      // the guard's chair, the guard's cap, the guard's torch. No guard
      const [fx, fy] = P(20, F0, 1.26); g.save(); trace(g, [[fx - 2, fy - 3], [cx - 74, fy - 21], [cx - 74, fy + 20], [fx - 2, fy + 4]]); g.clip(); tiles(1, 1.9, 4, 130, C.pale, C.accent); g.restore(); at(g, fx, fy, 0.04, 1.1, () => { form('-5,-5.5! 3,-4! 24,-3.4! 24,3.4! 3,4! -5,6!', { w: [1.2, 3], rough: 0.3, step: 3 }).draw(g, DIM.deep, C.ink); g.fillStyle = C.pale; g.fillRect(-5, -4.4, 3, 9.4); g.fillStyle = C.ink; g.fillRect(3, -4, 1.8, 8); });
      const [sx, sy] = P(-36, F0, 1.5); at(g, sx, sy, 0, 0.72, () => { for (const q of ['-17,0,5 -18,-44,5 -20,-92,5', '17,2,5 18,-44,5 16,-96,5', '-8,-10,4 -8,-40,4', '25,-8,4 24,-42,4', '-20,-86,7 16,-90,7', '-19,-70,5 16,-73,5']) { brush(q.replace(/,(\d+)(?=\s|$)/g, (m, w) => ',' + (+w + 4)), { rough: 0.4 }).fill(g, C.ink); } for (const q of ['-17,0,5 -18,-44,5 -20,-92,5', '17,2,5 18,-44,5 16,-96,5', '-8,-10,4 -8,-40,4', '25,-8,4 24,-42,4', '-20,-86,7 16,-90,7', '-19,-70,5 16,-73,5']) brush(q, { rough: 0.4 }).fill(g, C.accent); form('-22,-46! 20,-48! 29,-38! -14,-36!', { w: [1.4, 4], rough: 0.5 }).draw(g, C.accent, C.ink); form('-34,-88 -32,-102 -16,-110 2,-106 8,-94! -12,-90', { w: [1.4, 3.6], rough: 0.5 }).draw(g, DIM.deep, C.ink); brush('-36,-87,2 -14,-88,5 12,-92,2', { rough: 0.3 }).fill(g, C.ink); dot(g, -14, -100, 3.4, 3.4, C.accent); });
    }
    g.restore();
    // what the arch is made of: two strips of gold, and the one nearer to her lamp is lit
    g.lineJoin = 'round'; for (const [w, c] of [[17, C.ink], [10, DIM.gold], [3, C.ink]]) { arch(1, 72, T - 6); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } if (!gone) { g.save(); g.beginPath(); g.rect(cx - 100, -420, 92, 330); g.clip(); arch(1, 75, T - 10); g.lineWidth = 3.6; g.strokeStyle = C.accent; g.stroke(); g.restore(); }
  }
  /* mode 1: the second round, with what her lamp shows when it is on. When it is not, somebody paints over that (W.dusk) */
  function paintWall(g, mode, v) {
    const H = hangs(v), r = H.r + 10; seed(63000 + mode); g.save(); g.beginPath(); g.rect(-560, -560, 1120, 566); g.clip(); g.fillStyle = C.ink; g.fillRect(-560, -560, 1120, 570); damask(g, r, mode ? DIM.hot : DIM.wall, C.ink, mode ? DIM.pale : null);
    if (!mode) { seed(63020); bell(g, r); seed(63030); blot('-222,-350! 262,-382! 276,-60! -210,-50!', { rough: 1.6 }).fill(g, C.ink); feather('262,-350 268,-220 274,-90', { n: 12, len: [12, 40], w: 20, dir: 0.24, flat: 1 }).fill(g, C.ink); }          // the frame's shadow
    else gleam(g);
    // the wood below, and a strip of gold on top of it
    g.fillStyle = C.ink; g.fillRect(-560, -76, 1120, 90); brush('-520,-80,8 0,-78,9 520,-82,8', { rough: 1 }).fill(g, DIM.gold); brush('-520,-83,2 -300,-82,3.4 -236,-82,2', { rough: 0.8 }).fill(g, mode ? DIM.gold : C.accent);
    seed(63060 + mode * 7); if (H.arch) { g.fillStyle = C.ink; g.fillRect(H.arch - 82, -90, 164, 100); paintRooms(g, H.arch, mode); }
    seed(63120 + mode * 7); if (H.lady) paintLady(g, mode ? [H.lady[0] + 3, H.lady[1] + 9, H.lady[2], 0.17] : H.lady, mode);
    seed(63160 + mode * 7); if (H.rule) paintRule(g, H.rule, mode); g.restore();
  }
  /* what there is below: nobody sees it before the page is out of the way. Parquet, and the rest of her light */
  function paintFloor(g, v) {
    seed(63200); const Y = [152, 170, 192, 220, 256, 300], X = (k, y) => (k - 0.5) * 84 * (y + 90) / 260;          // a few tiles that still shine, and then it is dark
    for (let r = 0; r < 5; r++) for (let k = -3; k < 4; k++) { if ((k + r) % 2) continue; const m = Math.abs(k) + r * 0.5, [a, b] = [Y[r], Y[r + 1]], c = m < 1.6 ? DIM.hot : DIM.wall; if (m > 4) continue; blot(`${X(k, a)},${a}! ${X(k + 1, a)},${a}! ${X(k + 1, b)},${b}! ${X(k, b)},${b}!`, { rough: 0.8 }).fill(g, c); feather(`${X(k, b)},${b + 2} ${X(k + 1, b)},${b + 2}`, { n: 9, len: [(b - a) * 0.3, (b - a) * (0.5 + r * 0.14)], w: 9, dir: -Math.PI / 2 - 0.1, flat: 1 }).fill(g, C.ink); }
  }
  /* behind her: a lake, a mountain, a moon and a path. Everybody knows it, nobody has ever looked at it */
  const PATH = [[-148, -128], [-186, -146], [-148, -166], [-184, -187], [-150, -207], [-178, -226], [-156, -241], [-163, -256]];
  function paintValley(g) {
    seed(63300); g.fillStyle = DIM.sky; g.fillRect(IN.l - 46, IN.t - 46, 480, 500);
    // the sky is brightest right behind her hair
    blot('-176,-120! -184,-210 -168,-286 -112,-336 -20,-352 76,-346 142,-312 176,-246 180,-120!', { rough: 3, step: 8 }).fill(g, C.deep); feather('-178,-130 -186,-210 -170,-286 -114,-338 -20,-354 78,-348 144,-314 178,-246 182,-130', { n: 46, len: [10, 34], w: 13, flat: 1, flip: 1 }).fill(g, C.deep); hatch('-230,-370! 230,-370! 230,-286! 120,-300! 0,-330! -120,-300! -230,-280!', { a: 0.16, s: 9, w: 3.4, dash: 50, fray: 20 }).fill(g, C.ink);
    for (const q of ['-236,-286,2 -186,-294,10 -120,-286,2', '-200,-268,1 -164,-274,7 -128,-270,1', '236,-252,3 190,-262,10 126,-254,2']) brush(q, { rough: 1.6, dry: 0.3 }).fill(g, C.ink);
    dot(g, 150, -283, 15, 15, C.pale); dot(g, 156, -287, 12.4, 12.4, C.deep); brush('110,-279,1 150,-274,5 198,-280,1', { rough: 1, dry: 0.3 }).fill(g, C.ink);
    // far away, and blue; then black, with the moon along its edges
    blot('-250,-196! -214,-216! -196,-238! -178,-222! -150,-246! -116,-206! -84,-190! 84,-186! 112,-214! 138,-204! 160,-240! 186,-214! 204,-228! 250,-196! 250,-90! -250,-90!', { rough: 1.6 }).fill(g, DIM.deep); for (const q of ['-196,-237,.6 -186,-222,3 -190,-204,.6', '-150,-245,.6 -140,-226,4 -126,-212,.6', '160,-239,.6 172,-222,4 178,-204,.6', '112,-213,.6 120,-202,3 122,-190,.6']) brush(q, { rough: 0.8 }).fill(g, C.pale);
    // what one sees of it when she is not at home: the biggest mountain of them all, exactly behind her head
    blot('-112,-180! -70,-226! -52,-218! -4,-288! 14,-262! 30,-268! 62,-218! 78,-222! 112,-180!', { rough: 1.6 }).fill(g, DIM.deep); blot('-4,-288! 14,-262! 30,-268! 62,-218! 78,-222! 112,-180! 30,-180! 12,-214! 18,-232! 2,-250!', { rough: 1.6 }).fill(g, C.ink); feather('-4,-286 2,-250 18,-232 12,-214 30,-180', { n: 13, len: [8, 20], w: 9, dir: Math.PI - 0.5, flat: 1 }).fill(g, C.ink); blot('-4,-288! -26,-256! -18,-250! -12,-258! -4,-246! 1,-256! 3,-262!', { rough: 0.8 }).fill(g, C.pale);
    for (const q of ['-110,-252,1 -74,-258,8 -40,-252,1', '30,-300,1 70,-306,8 112,-299,1', '-96,-306,1 -60,-311,6 -24,-305,1', '40,-206,1 74,-211,7 112,-204,1']) brush(q, { rough: 1.4, dry: 0.3 }).fill(g, C.ink); blot('-112,-184! -60,-196 0,-190 60,-198 112,-184! 112,-110! -112,-110!', { rough: 2 }).fill(g, C.ink);
    blot('-250,-166! -216,-190! -204,-184! -186,-232! -170,-262! -160,-270! -148,-240! -136,-224! -96,-150! -90,-90! -250,-90!', { rough: 1.6 }).fill(g, C.ink); blot('250,-178! 214,-200! 198,-190! 178,-214! 152,-180! 128,-170! 96,-132! 96,-90! 250,-90!', { rough: 1.6 }).fill(g, C.ink);
    brush(PATH.map(([x, y], i) => `${x},${y},${(8 - i * 0.9).toFixed(1)}`).join(' '), { rough: 0.8 }).fill(g, DIM.pale); brush('-157,-266,.6 -146,-238,3.4 -130,-225,2.4 -112,-184,.6', { rough: 0.8 }).fill(g, C.deep); brush('178,-213,.6 194,-192,3 212,-199,2 232,-186,.6', { rough: 0.8 }).fill(g, C.pale);
    // the lake, and the bridge the road was meant for
    g.fillStyle = C.ink; g.fillRect(-240, -124, 480, 260); for (const q of ['104,-118,2 150,-121,9 236,-116,3', '118,-104,1 164,-106,6 220,-102,1', '-236,-112,2 -180,-116,6 -126,-112,1']) brush(q, { rough: 1, dry: 0.2 }).fill(g, DIM.deep); for (const q of ['136,-118,.6 152,-120,3 176,-118,.6', '146,-106,.6 158,-107,2.4 170,-105,.6']) brush(q, { rough: 0.6 }).fill(g, C.pale);
    brush('112,-130,7 150,-146,8 196,-130,7', { rough: 0.5 }).fill(g, C.ink); brush('112,-134,1 150,-151,3 196,-134,1', { rough: 0.4 }).fill(g, C.accent); for (const x of [130, 150, 171]) brush(`${x},-142,6 ${x},-116,6`, { rough: 0.4 }).fill(g, C.ink);
    for (const [x, y, h] of [[-122, -112, 34], [-112, -108, 26], [116, -110, 30], [-198, -116, 30]]) blot(`${x - 6},${y}! ${x - 5},${y - h * 0.5} ${x},${y - h} ${x + 5},${y - h * 0.5} ${x + 6},${y}!`, { rough: 0.8 }).fill(g, C.ink);
  }
  /* the same view with the plug pulled out at the top: everything in it goes up */
  function paintMelt(g) {
    seed(63360); g.fillStyle = DIM.wall; g.fillRect(IN.l - 46, IN.t - 46, 480, 500); blot('-210,-60! -200,-210 -150,-300 -40,-350 60,-346 150,-296 200,-200 210,-60!', { rough: 3, step: 8 }).fill(g, DIM.hot); blot('-150,-60! -160,-200 -128,-286 -40,-322 50,-318 128,-280 158,-196 150,-60!', { rough: 3, step: 8 }).fill(g, C.hot); feather('-152,-70 -162,-200 -130,-288 -40,-324 50,-320 130,-282 160,-196 152,-70', { n: 44, len: [12, 46], w: 14, flat: 1, flip: 1 }).fill(g, C.hot);
    const Z = rnd(65); for (let i = 0; i < 15; i++) { const x = -226 + i * 32 + Z() * 10, h = (Math.abs(x) < 110 ? 40 : 96) + 130 * Z(), w = 15 + 16 * Z(); brush(`${x},-60,${w * 2} ${x + 4},${-96 - h * 0.4},${w} ${x - 2},${-110 - h},${w * 0.62}`, { rough: 1.2, step: 8 }).fill(g, C.ink); dot(g, x - 2, -112 - h, w * 0.46, w * 0.62, C.ink); if (i % 3 === 1) dot(g, x - 1, -140 - h, w * 0.2, w * 0.32, C.ink); }
  }
  /* carved by somebody who was paid by the curl. Her lamp hangs at the top, so the gold goes out towards the floor, and from outside the shadow is combed into it all the way round */
  function carve(g) {
    seed(63700); const CURL = ['-20,7,.6 -17,-7,4 -6,-9,5.4 -2,0,4 -9,4,2.4 -11,-1,.8', '-2,-2,1 6,-11,4.6 18,-10,5 21,1,4 13,5,2.8 12,-1,.8', '-1,9,.6 8,6,4.6 20,11,.6'], leaf = '-3,2! 4,-7 12,-6 9,3! 3,9 -4,8!', ink = [], gold = [], hi = [];
    W.ink.fill(g, C.ink); W.gold.fill(g, C.accent); g.save(); W.gold.clip(g);
    for (const [y0, y1, n, len, w, c] of [[-330, -190, 11, [8, 20], 13, DIM.gold], [-200, -40, 13, [20, 34], 15, DIM.gold], [-50, 120, 12, [30, 50], 17, DIM.gold], [-380, -230, 12, [3, 12], 10, C.ink], [-240, -90, 13, [12, 24], 13, C.ink], [-100, 130, 18, [26, 44], 16, C.ink]]) for (const d of [-1, 1]) feather(`${d * 239},${y0} ${d * 240},${(y0 + y1) / 2} ${d * 239},${y1}`, { n, len, w, dir: d > 0 ? Math.PI - 0.24 : 0.24, flat: 1 }).fill(g, c);
    for (const [len, w, c] of [[[10, 22], 14, DIM.gold], [[3, 11], 10, C.ink]]) feather('-240,-376 0,-377 240,-376', { n: 34, len, w, dir: Math.PI / 2 - 0.2, flat: 1 }).fill(g, c); blot('-240,70! 240,70! 240,130! -240,130!').fill(g, DIM.gold); feather('-246,132 0,133 246,132', { n: 40, len: [16, 38], w: 15, dir: -Math.PI / 2 - 0.2, flat: 1 }).fill(g, C.ink); brush('-246,128,18 0,126,16 246,128,18', { rough: 1.4 }).fill(g, C.ink); brush('-200,82,2 0,80,5 200,82,2', { rough: 0.8 }).fill(g, C.accent);
    const motif = (x, y, r, f, low) => { CURL.forEach((c) => (low ? gold : ink).push(brush(put(c, x, y, r, 1, f), { rough: 0.3 }))); (low ? gold : hi).push(blot(put(leaf, x, y, r, 1, f), { rough: 0.3 })); };
    for (let y = -268, k = 0; y < 90; y += 47, k++) for (const d of [-1, 1]) motif(d * 219, y, Math.PI / 2, k % 2 ? d : -d, y > -130); for (let x = -150, k = 0; x < 160; x += 50, k++) motif(x, -352, 0, k % 2 ? 1 : -1, 0);
    merge(...ink).fill(g, C.ink); merge(...gold).fill(g, DIM.gold); merge(...hi).fill(g, C.pale); g.restore();
    // a string of beads along the inside, and the light on the near ones
    for (let y = -300; y < 70; y += 14) for (const d of [-1, 1]) { dot(g, d * 199, y, 5.4, 5.8, C.ink); dot(g, d * 199, y, 3.8, 4.4, y < -60 ? C.accent : DIM.gold); if (y < -170) dot(g, d * 198.6, y - 1.6, 1.5, 1.6, C.pale); } for (let x = -190; x < 196; x += 14) { dot(g, x, -331, 5.8, 5.4, C.ink); dot(g, x, -331, 4.4, 3.8, C.accent); dot(g, x, -330, 1.6, 1.5, C.pale); }
    W.lip.fill(g, C.ink);
  }
  /* the corners are angels. They were told it would be a good school. fear: both eyes open, and not much of a smile */
  function cherub(g, fear) {
    for (const d of [-1, 1]) for (const [s, l, c] of [['8,10! 22,4 36,10 44,20! 34,26 20,24 8,20!', '14,13,1 26,13,3 38,19,1', DIM.gold], ['8,4! 24,-8 42,-8 52,2! 40,12 22,14 8,16!', '14,6,1 30,1,3 46,2,1', C.accent], ['6,2! 18,-18 38,-28 54,-24! 46,-8 28,2 8,10!', '14,-2,1 28,-13,3.4 48,-22,1', C.accent]]) { const w = form(put(s, 0, 0, 0, 1, d), { w: [1.8, 4.6], rough: 0.6 }); w.draw(g, c, C.ink); brush(put(l, 0, 0, 0, 1, d), { rough: 0.3 }).fill(g, C.ink); }
    const f = form('-25,-6 -22,-22 0,-30 22,-22 25,-6 24,10 11,24 0,26 -11,24 -24,10', { w: [2.2, 5.6], rough: 0.6 }); f.draw(g, C.accent, C.ink); f.within(g, () => { blot('14,-34! 20,-12! 13,2! 21,14! 8,32! 40,32! 40,-34!').fill(g, DIM.gold); feather('17,-20 17,0 18,14 10,26', { n: 9, len: [3, 9], w: 4, dir: Math.PI, flat: 1 }).fill(g, DIM.gold); });
    for (const s of ['-23,-8,2 -21,-22,8 -8,-25,3', '-11,-25,3 -1,-33,9 10,-25,3', '9,-25,2 21,-20,8 24,-6,2', '-6,-23,1 0,-17,4 6,-21,1']) brush(s, { rough: 0.4 }).fill(g, C.ink); for (const s of ['-19,-15,.6 -16,-22,2 -11,-24,.6', '-5,-29,.6 0,-31,2 6,-28,.6']) brush(s, { rough: 0.2 }).fill(g, C.pale);
    for (const e of [-1, 1]) { if (fear) { dot(g, e * 9, -3, 6.6, 7.2, C.ink); dot(g, e * 9, -3, 5, 5.6, C.pale); dot(g, e * 9 - 2.2, -1, 2.2, 2.4, C.ink); brush(`${e * 5},-14,.8 ${e * 10},-15,2.4 ${e * 15},-10,.8`, { rough: 0.2 }).fill(g, C.ink); } else brush(`${e * 9 - 6},-3,.8 ${e * 9},1,3.4 ${e * 9 + 6},-3,.8`, { rough: 0.2 }).fill(g, C.ink); dot(g, e * 15, 8, 4.4, 3.2, C.hot); }
    dot(g, 0, 5, 3, 2, C.ink); if (fear) { dot(g, 0, 15, 5.6, 6, C.ink); dot(g, 0, 17, 3.4, 2.6, C.hot); } else brush('-8,11,.6 0,16.5,3 8,11,.6', { rough: 0.2 }).fill(g, C.ink);
  }
  function paintLight(g) {                                                  // a brass tube with a bulb in it. The light comes out below
    brush('0,-44,9 0,-10,9', { rough: 0.3 }).fill(g, C.ink); brush('0,-44,4 0,-10,4', { rough: 0.2 }).fill(g, DIM.gold); const f = form('-74,-11! -66,-15 0,-17 66,-15 74,-9! 72,7! 0,8 -72,7!', { w: [2.4, 5.4], rough: 0.6 }); f.draw(g, C.accent, C.ink);
    f.within(g, () => { blot('-80,-2! 0,-4! 80,-2! 80,12! -80,12!').fill(g, DIM.gold); feather('-76,-1 0,-3 76,-1', { n: 24, len: [3, 8], w: 6, dir: -1.3, flat: 1 }).fill(g, DIM.gold); brush('-62,-11,1 -20,-13,3 30,-12.5,1', { rough: 0.3 }).fill(g, C.pale); }); for (const x of [-66, 66]) brush(`${x},-15,2.6 ${x},8,2.6`, { rough: 0.2 }).fill(g, C.ink);
  }
  function buildGallery() {
    seed(63600); W = { sprites: [], late: [] };
    const bake = (draw, box, o) => { const s = F.sprite(draw, box, { still: true, ...o }); W.sprites.push(s); return s; }, later = (draw, box, o) => { const s = bake(draw, box, o); W.late.push(s); return s; };
    W.valley = bake(paintValley, [IN.l - 42, IN.t - 34, IN.r + 42, IN.b + 30]);
    W.tear = blot(F.star(15, 70, 112, 64), { rough: 1 });
    W.cloud = [blot('-250,-380! 10,-380! 14,-356 -12,-342! -22,-322 -56,-326! -66,-300 -104,-306! -108,-276 -144,-276! -140,-246 -168,-236! -160,-204 -186,-192! -176,-160 -204,-146! -226,-132 -250,-146!', { rough: 1.2 }), blot('250,-380! -30,-380! -30,-352 4,-346! 12,-318 44,-324! 54,-294 84,-300! 90,-264 118,-262! 114,-228 138,-214! 130,-182 152,-168! 150,-136 178,-126! 208,-112 250,-126!', { rough: 1.2 })];
    W.chips = [bake((g) => { form('-15,-6! -2,-13! 14,-5! 9,10! -8,12!', { w: [1.6, 4] }).draw(g, C.pale, C.ink); }, [-20, -20, 22, 22]), bake((g) => { form('-10,-9! 8,-8! 12,6! -4,11!', { w: [1.6, 4] }).draw(g, C.accent, C.ink); }, [-16, -16, 18, 18])];
    // frame: two outlines, one hole
    const box = (b, o) => form(`${b.l},${b.t}! 0,${b.t - (o.e || 0)} ${b.r},${b.t}! ${b.r + (o.e || 0)},-130 ${b.r},${b.b}! ${b.l},${b.b}! ${b.l - (o.e || 0)},-130`, { step: 9, ...o });
    const ring = (a, b) => new Shape(b.v.map((_, k) => { const h = b.v[k][0], r = new Float32Array(h.length); for (let i = 0; i < h.length; i += 2) { r[i] = h[h.length - 2 - i]; r[i + 1] = h[h.length - 1 - i]; } return [a.v[k][0], r]; }));
    const o = box(OUT, { w: [3, 7], rough: 1.4, e: 5, shade: 0.8 }), i = box(IN, { w: [2, 3], rough: 0.8, e: -2 }), mid = (b, d) => ({ l: b.l - d, r: b.r + d, t: b.t - d, b: b.b + d });
    W.ink = ring(o.out, box(mid(IN, -5), { rough: 0.8 }).inn); W.gold = ring(o.inn, i.inn); W.lip = ring(box(mid(IN, 4), {}).inn, box({ l: IN.l - 1, r: IN.r + 1, t: IN.t - 1, b: IN.b + 2 }, {}).inn);
    /* each side is a picture of its own, [picture, which way it runs, how many strips it is laid down in (bent)]. The one below is under her arms */
    const side = (l, t, r, b) => bake(carve, [l, t, r, b], { tight: true }); W.sides = [[side(-252, -322, -182, 74), 1, 12], [side(182, -322, 252, 74), 1, 12], [side(-252, 70, 252, 134), 0, 1], [side(-252, -388, 252, -308), 0, 14]];
    W.angel = [0, 1].map((k) => bake((g) => cherub(g, k), [-60, -44, 60, 36]));
    // Dot's beret, hung where she left it
    W.beret = bake((g) => { blot('-38,8! -58,2 -62,-14 -44,-30 -10,-38 26,-34 46,-20 48,-4 32,8! 0,2', { rough: 0.8 }).fill(g, C.ink); brush('-6,-36,5 -5,-44,3', { rough: 0.2 }).fill(g, C.ink); bristles('-50,-8,3 -36,-24,8 -8,-32,4', { n: 4, w: 1.8 }).fill(g, C.pale); at(g, 18, -20, 0, 1, () => blot(splat(8, 71, 11), { rough: 0.4 }).fill(g, C.pale)); }, [-68, -50, 54, 14]);
    W.light = bake(paintLight, [-82, -50, 82, 14]);
    L.wall = Stage.crisp((g, v) => paintWall(g, 0, v)); L.night = Stage.crisp((g, v) => paintWall(g, 1, v)); L.floor = Stage.crisp(paintFloor);
    W.melt = later(paintMelt, [IN.l - 42, IN.t - 34, IN.r + 42, IN.b + 30]); seed(63030); W.dusk = blot('-246,-50! -324,-90 -326,-300 -300,-440 0,-466 300,-440 326,-300 312,-90 246,-50! 200,-60! 196,-320! -196,-320! -200,-60!', { rough: 3, step: 9 });
    // phase two breaks the frame along these lines: [clip polygon, flies to x, y, turn, at which share of enraged]
    W.shards = [['-260,-400! -90,-400! -118,-300! -170,-262! -260,-250!', -8, -10, -0.16, 0.2], ['-90,-400! 74,-400! 56,-300! -118,-300!', 6, -16, 0.07, 0.42], ['74,-400! 260,-400! 260,-268! 176,-280! 56,-300!', 12, -8, 0.18, 0.12], ['-260,-250! -170,-262! -180,-150! -260,-128!', -10, 6, 0.13, 0.55], ['-260,-128! -180,-150! -176,-20! -260,-40!', 5, 8, -0.12, 0.3], ['260,-268! 176,-280! 182,-176! 260,-190!', 12, -4, -0.2, 0.62], ['260,-190! 182,-176! 178,-60! 260,-34!', -4, 6, 0.11, 0.36], ['-260,-40! -176,-20! -170,130! -260,130!', -6, 0, 0.05, 0.7], ['260,-34! 178,-60! 170,130! 260,130!', 6, 0, -0.06, 0.5]]
      .map(([q, x, y, r, th]) => { const P = q.split(' ').map((a) => a.replace('!', '').split(',').map(Number)), cx = P.reduce((a, b) => a + b[0], 0) / P.length, cy = P.reduce((a, b) => a + b[1], 0) / P.length; return { P, x, y, r, th, cx, cy }; });
    /* a piece of it: the gold, and where it broke, the wood inside in long splinters */
    const wood = (x, y) => x > OUT.l + 2 && x < OUT.r - 2 && y > OUT.t + 2 && y < OUT.b - 2 && !(x > IN.l - 4 && x < IN.r + 4 && y > IN.t - 4 && y < IN.b + 4);
    const splinters = (h, i) => h.P.flatMap((A, k) => {
      const B = h.P[(k + 1) % h.P.length], on = []; for (let j = 0; j <= 40; j++) { const x = lerp(A[0], B[0], j / 40), y = lerp(A[1], B[1], j / 40); if (wood(x, y)) on.push([x, y]); } if (on.length < 5) return [];
      const [x0, y0] = on[0], [x1, y1] = on[on.length - 1], l = Math.hypot(x1 - x0, y1 - y0), d = (x0 - h.cx) * (y1 - y0) - (y0 - h.cy) * (x1 - x0) > 0 ? 1 : -1, nx = (y1 - y0) / l * d, ny = -(x1 - x0) / l * d, n = Math.max(3, Math.round(l / 8)), q = [[x0 - nx * 6, y0 - ny * 6]];
      for (let j = 0; j < n; j++) { const u = (j + 0.5 + 0.5 * F.hash(j * 7 + i * 31 + k)) / n, w = 6 + 15 * Math.abs(F.hash(j * 13 + i * 17 + k * 5)); q.push([lerp(x0, x1, u) + nx * w, lerp(y0, y1, u) + ny * w]); if (j < n - 1) q.push([lerp(x0, x1, (j + 1) / n) + nx, lerp(y0, y1, (j + 1) / n) + ny]); } q.push([x1 - nx * 6, y1 - ny * 6]);
      return [form(q.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}!`).join(' '), { w: [1.8, 3.4], rough: 0.5, step: 3 })];
    });
    W.bits = W.shards.map((h, i) => { const X = h.P.map((q) => q[0]), Y = h.P.map((q) => q[1]), cut = (g) => { g.beginPath(); for (const [x, y] of h.P) g.lineTo(x, y); g.closePath(); }; seed(63900 + i); const wd = splinters(h, i); return later((g) => { wd.forEach((f) => f.draw(g, DIM.pale, C.ink)); g.save(); cut(g); g.clip(); W.sides.forEach((q) => q[0].draw(g)); W.ink.clip(g); cut(g); g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke(); g.restore(); }, [Math.min(...X) - 26, Math.min(...Y) - 26, Math.max(...X) + 26, Math.max(...Y) + 26], { zoom: 1.2 }); });
  }
  /* is her lamp on? It has been hanging by one screw since the second round, and every few seconds the wire does not touch */
  const burns = (t, e, calm) => e < 0.5 || calm || !((t % 5.9) < 0.62 && ((t % 5.9) / 0.155 | 0) % 2 === 0);
  function world(g, t, s) {
    inWorld = true; const e = s.enraged, H = hangs(Stage.view);
    if (L.night.dirty && (e > 0 || s.hp < 0.7)) { L.night.paint(); W.late.forEach((q) => q.bake()); M.late.forEach((q) => q.bake()); }
    const late = () => { lay(g, L.night); if (!burns(t, e, s.calm)) W.dusk.fill(g, C.ink); }; g.fillStyle = C.ink; g.fillRect(-560, 2, 1120, Stage.view.b + 20); lay(g, L.floor);
    if (e <= 0) lay(g, L.wall); else if (e >= 1) late();
    else { lay(g, L.wall); g.save(); g.translate(0, -200); W.tear.clip(g, (x, y, o) => { const k = e * e * 6.2; o[0] = x * k; o[1] = y * k; }); g.translate(0, 200); late(); g.restore(); }
    if (e < 0.5) { if (H.lady) peer(g, t, s, H.lady[0], H.lady[1] + 0.4, H.lady[2], 0, 5, 3.5, 8.5, null); if (H.arch) for (const d of [-1, 1]) peer(g, t, s, H.arch + d * 40, -212, 1, 2 + d, 2, 1.6, 2.6, C.pale); }
    else if (H.arch) for (const [x, y, k, i, w] of [[-27, -190, 1.14, 0, 5.4], [30, -232, 0.96, 1, 5], [22, -160, 0.86, 2, 5]]) peer(g, t, s, H.arch + x, y, k, i, w, 4.2, 8.5, C.pale);          // they have come out to watch
    if (e > 0.3) rising(g, t, e, Stage.view.r > 300 ? 8 : 5, 8, 380);
  }
  /* paint that has stopped believing in down. A streak is gone when its tail is out at the top as well, not when its head is */
  function rising(g, t, e, n, sd, half) {
    for (let i = 0; i < n; i++) {
      const h = F.hash(i * 7 + sd), x = (i + 0.5) / n * half * 2 - half + h * 20, v = 53 + 42 * Math.abs(h), l = 120 + 90 * Math.abs(F.hash(i * 5 + sd)), way = 554 + l * 1.7, y = 84 - (t * v + Math.abs(F.hash(i * 3 + sd)) * way) % way, w = (11 + 9 * Math.abs(F.hash(i * 11 + sd))) * clamp((e - 0.3) * 3), c = [C.deep, C.hot, C.accent, C.deep, C.pale][i % 5], z = Math.sin(t * 1.4 + i) * 5;
      if (Math.abs(x) > Stage.view.r + 24 || (hangs(Stage.view).arch && Math.abs(x - hangs(Stage.view).arch) < 76)) continue;          // (not across the faces in the arch)
      line(g, [[x, y + l * 1.7, w * 0.3], [x + z, y + l * 0.7, w * 0.62], [x, y, w * 1.1]], c); dot(g, x, y, w * 0.72, w * 0.95, c); if (i % 2) dot(g, x + 3, y - w * 2.4 - 6 * Math.sin(t * 3 + i), w * 0.24, w * 0.34, c);
    }
  }

  /* ================================================================ MONA
     Head space: 0,0 is between her eyes; the head hangs at scene 0,-206. She does not move. She is somewhere else when you look again.
       head   x y turn size       out  1 she is in front of her own frame       bow how far the frame bends to let her through
       lid    [left, right] 0 shut .. 1 wide      ang (+ angry)      iris size
       smile  w half width, lift of the corners, open, skew, wave (nerves), run: how far the line goes on past the end of the mouth
       hand   the free hand: x, y, wrist, fingers, elbow; back 1 we see its back; over: in front of the page; load 1 holds the brush, aim of the brush
       hang   the whole picture swings on its nail      crack     gum: how far it has been pulled off
       storm  0..1 how much of the blue sky behind her has gone black. that is all the shadow there is: her face keeps its color in every mood
       off    0..1 the smile runs back into the very small mouth it was painted over. It never hangs beside her: she has one mouth
       sign   0..1 the plaque comes up. museums have rules      low 1 the sleeve comes in from the side, 0 from under the desk
       cross  0..1 both eyes on what is on her nose      slit how far the two halves of the smile have slipped apart along the cut
       slide  [x, y, turn] the smile, tiptoeing off without her      bead 0..1 she sweats varnish */
  const REST = { curl: [0.12, 0.1, 0.14, 0.2], spread: 0.28, thumb: -0.32, tuck: 0.35, lean: -0.12 };
  const PINCH = { curl: [0.84, 0.9, 0.88, 0.62], spread: 0.16, thumb: 0.62, tuck: 0.5, lean: 0 };       // round the handle of the big brush
  const GRIN = { w: 160, lift: 92, open: 15, skew: 0, wave: 0, run: 0 };
  const LEER = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, out: 0, bow: 0, lid: [0.62, 0.62], ang: 0, iris: 1, smile: GRIN, hand: [-52, -36], wrist: -1.6, fingers: REST, elbow: [176, -56], back: 1, over: 1, load: 0, aim: -2.62,
      zoom: 1.14, hang: 0, crack: 0.35, storm: 0, lead: [0, 0, 0], sink: 0, grip: 0, tap: 1, still: 1, off: 0, sign: 0, low: 1, cross: 0, slit: 0, slide: [0, 0, 0], bead: 0,
    },
    /* a hand to the mouth, for manners. it does not cover it. nothing would */
    smug: (mt, t) => ({ low: 0.5, x: 6, y: -6, turn: 0.09, lid: [0.34, 0.3], smile: { ...GRIN, w: 184, lift: 112, open: 20, run: 0.6 }, hand: [104, -46 + Math.sin(t * 2.2) * 2], wrist: -0.72 + Math.sin(t * 2.2) * 0.03, fingers: { curl: [0.12, 0.2, 0.3, 0.4], spread: 0.4, thumb: -0.4, tuck: 0.3, lean: 0 }, elbow: [214, -44], tap: 0, still: 0 }),
    /* she can measure too */
    think: (mt, t) => ({ low: 0, x: -8, y: 0, turn: -0.08, lid: [0.86, 0], iris: 0.9, smile: { ...GRIN, w: 120, lift: 46, open: 7, skew: 0.5 }, hand: [146, -108 + (Math.floor(t * 1.4) % 2) * -26], wrist: 0.02, fingers: { curl: [1, 1, 1, 1], spread: 0, thumb: -0.12, tuck: 0.06, lean: 0 }, elbow: [214, 20], back: 0, over: 0, zoom: 1.32, tap: 0, still: 0 }),
    rattled: (mt, t) => ({ low: 0, x: -10 + Math.sin(t * 37) * 1.2, y: -4, turn: -0.05, size: 0.97, lid: [1.25, 1.2], iris: 0.42, smile: { w: 118, lift: 8, open: 17, skew: 0, wave: 1, run: 0 }, hand: [140 + Math.sin(t * 33) * 2, -120], wrist: 0.12, fingers: F.hand.open, elbow: [210, 24], back: 0, over: 0, hang: 0.03 * Math.sin(t * 9) * Math.exp(-mt * 1.2), tap: 0, grip: 1, still: 0 }),
    /* knocks the smile clean off her. what is left of it is very small */
    hurt: (mt, t, s) => { const f = monaHit(mt, s), hold = 0.12, u = Math.max(0, mt - hold); return {
      low: 0, x: 16, y: -4, turn: 0.13 + 0.09 * f, size: 1.02, lid: [1.3, 1.3], ang: -0.3, iris: 0.24, lead: [0, 0.95, 1], smile: { ...GRIN, w: 142 + 22 * f, lift: 66, open: 19, wave: 0 }, off: mt < hold ? 1 : 1 + (0.1 + 0.2 * f) * Math.sin(u * 13) * Math.exp(-u * 3),
      hand: [156, -96], wrist: 0.5, fingers: F.hand.claw, elbow: [214, 30], back: 0, over: 0, hang: (0.05 + 0.08 * f) * Math.cos(mt * 9) * Math.exp(-mt * 1.6), crack: 1, tap: 0, grip: 1, still: 0 }; },
    /* a slash across a five hundred year old painting. the smile is in two pieces, and she cannot believe the nerve */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.5], [0.3, 0.42]]), w = Math.exp(-Math.max(0, mt - 0.06) * 8); return {
      low: 0.25, x: 26 * j, y: 12 * j - 8, turn: 0.2 * j - 0.03, size: 1.03, lid: [1.3, 1.26], ang: -0.25, iris: 0.62, cross: smooth(0.05, 0.16, mt), lead: [0, 0, 1], smile: { w: 104, lift: 20 * w - 5, open: 13, skew: 0, wave: 0, run: 0 }, slit: track(mt, [[0.04, 0], [0.09, 1, 1], [0.34, 0.8], [0.62, 1.25]]),
      hand: [track(mt, [[0.1, 150], [0.32, 104]]), track(mt, [[0.1, -110], [0.32, -16]])], wrist: track(mt, [[0.1, 0.3], [0.34, -1.2]]), fingers: { curl: [0.06, 0.02, 0.08, 0.2], spread: 0.95, thumb: -0.7, tuck: 0.2, lean: 0 }, elbow: [226, 2], back: 1, over: 0, hang: 0.09 * j * Math.cos(mt * 9) * Math.exp(-mt * 2.2), crack: 1, tap: 0, grip: 1, still: 0,
    }; },
    /* do not touch */
    dread: (mt, t) => ({ low: 0, x: -26, y: 0, turn: -0.07, size: 1, lid: [1.3, 1.3], ang: -0.35, iris: 0.3, smile: { w: 46, lift: -17, open: 12, skew: 0, wave: 0.5, run: 0 }, hand: [142 + Math.sin(t * 35) * 1.6, -104], wrist: 0.06, fingers: { curl: [0.86, 0.9, 0.92, 0.9], spread: 0.1, thumb: 0.8, tuck: 0.5, lean: 0 }, elbow: [214, 20], back: 0, over: 0, sign: 1, hang: 0.02 * Math.sin(t * 21), tap: 0, grip: 1, still: 0 }),
    /* comes out to load the brush */
    windup: (mt, t) => { const k = smooth(0, 0.9, mt), j = Stage.calm ? 0 : k; return {
      low: 0, x: -16, y: 18, turn: -0.07, size: 1.2, out: 1, bow: 1, lid: [0.5, 0.5], ang: 0.8, iris: 0.6, storm: 1, smile: { w: 176, lift: 96, open: 26, skew: 0, wave: 0, run: 0.8 }, hand: [170 + Math.sin(t * 41) * 1.8 * j, -206 + Math.sin(t * 37) * 1.8 * j], wrist: -0.12, fingers: PINCH, elbow: [262, -20], back: 0, over: 0, load: 1, aim: -2.42, zoom: 1.36, tap: 0, grip: 1, still: 0,
    }; },
    /* STROKE.lands is where hand and brush agree */
    attack: (mt) => ({
      low: track(mt, [[0.24, 0], [0.34, 1, 1], [0.86, 1], [1.1, 0]]), x: track(mt, [[0, -14], [0.26, 16], [0.36, -10, 1], [1.1, 0]]), y: track(mt, [[0, 14], [0.26, -8], [0.36, 40, 1], [1.1, 4]]), size: track(mt, [[0, 1.18], [0.26, 1.08], [0.36, 1.34, 1], [1.15, 1.02]]), turn: track(mt, [[0, -0.07], [0.26, 0.14], [0.36, -0.12, 1], [1.1, 0]]), out: mt < 1.1 ? 1 : 0, bow: track(mt, [[0, 1], [0.26, 0.6], [0.36, 1.5, 1], [1.15, 0]]),
      lid: [1.15, 1.15], ang: 0.6, iris: 0.5, storm: track(mt, [[0.5, 1], [1.1, 0]]), smile: { w: track(mt, [[0, 170], [0.26, 150], [0.36, 178, 1], [1.1, 160]]), lift: 92, open: track(mt, [[0, 26], [0.26, 40], [0.36, 74, 1], [1.1, 16]]), skew: 0, wave: 0, run: 0.7 },
      zoom: track(mt, [[0, 1.36], [0.26, 1.26], [0.36, 1.56, 1], [0.8, 1.5], [1.15, 1.14]]), hand: track(mt, [[0, [170, -206]], [0.26, [206, -284]], [0.36, [108, -14], 1], [0.8, [114, -10]], [1.15, [170, -120]]]), wrist: track(mt, [[0, -0.12], [0.26, 0.35], [0.36, -0.75, 1], [0.8, -0.85], [1.15, -0.3]]), fingers: PINCH, elbow: track(mt, [[0.2, [262, -30]], [0.36, [300, -84], 1], [0.8, [300, -78]], [1.15, [240, 0]]]), back: 0, over: mt > 0.3 && mt < 0.95 ? 1 : 0, load: 1, aim: track(mt, [[0, -2.42], [0.26, -2.62]]), tap: 0, grip: 1, still: 0,
    }),
    /* it opens, and goes on opening, until the top of her head is only a lid */
    roar: (mt, t) => ({ low: 0, x: Math.sin(t * 47) * 2.4, y: -30, turn: Math.sin(t * 3) * 0.04, size: 1.12, out: 1, bow: 1.4, lid: [1.25, 1.25], iris: 0.34, smile: { w: 176, lift: 74, open: 112 + Math.sin(t * 21) * 6, skew: 0, wave: 0, run: 1 }, hand: [180, -190], zoom: 1.28, wrist: 0.2 + Math.sin(t * 11) * 0.06, fingers: F.hand.claw, elbow: [262, -10], back: 0, over: 0, crack: 1, tap: 0, grip: 1, still: 0 }),
    /* the smile finally goes. it was load-bearing: next goes the nail */
    dying: (mt, t) => { const k = smooth(0.2, 0.4, mt), f = clamp((mt - 1.75) / 1.3); return {
      low: 0, x: 0, y: 8 * k, turn: 0.05 * k, lid: [1.25 - 0.55 * f, 1.25 - 0.55 * f], ang: -0.5 * k, iris: 0.4, lead: [0, lerp(0.9, -0.55, smooth(0.8, 0.95, mt)), 0.9 * k], smile: { ...GRIN, w: 150, lift: 84 }, off: track(mt, [[0.16, 0], [0.32, 1.25, true], [0.44, 0.95], [0.56, 1]]),
      hand: [160, -96 - 30 * k], wrist: 0.7, fingers: F.hand.limp, elbow: [220, 30], back: 0, over: 0, hang: track(mt, [[0, 0], [0.88, 0.02], [1.0, -0.09, 1], [1.12, -0.05], [1.24, 0.26, 1], [1.5, 0.2], [1.8, 0.24]]), crack: 1, sink: 420 * f * f, tap: 0, grip: 1, still: 0,
    }; },
  };
  const LEER_PART = {
    x: 'head', y: 'head', turn: 'head', size: 'head', out: 'cut', bow: 'soft', lid: 'eyes', ang: 'eyes', iris: 'eyes', smile: 'face', hand: 'sweep', wrist: 'wrist', fingers: 'fingers', elbow: 'elbow', back: 'cut', over: 'cut', load: 'soft', aim: 'cut', low: 'soft',
    zoom: 'soft', hang: 'body', crack: 'cut', storm: 'soft', lead: 'eyes', sink: 'soft', grip: 'soft', tap: 'soft', still: 'soft', off: 'face', sign: 'soft', cross: 'eyes', slit: 'cut', slide: 'loose', bead: 'soft',
  };
  const LEER_TEMPO = { hurt: [3.4, 0, 1.6, { off: [2, 1.6] }], crossed: [4, 0, 1.5], dread: [1.7, 0.3, 1.1], attack: [2.8, 0, 1.4], rattled: [1.6, 0.4, 1], windup: [1, 1, 1.1], roar: [1.5, 0.7, 1], dying: [2.2, 0, 1.4], smug: [1.1, 0.7, 1.1], think: [1.1, 0.7, 1.1], idle: [1, 0.5, 1.2] };
  /* s.load for a masterpiece: the eyes go down, the smile goes stiff, and in the end she backs into her own frame and holds on to it, while the
     smile tries to leave without her */
  function qualm(p, n, h, t) {          // h: the hand is on its way to the frame, or there. It goes in one go and does not wait half way, however heavy the load is
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.55) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.56 + 0.2 * b, 0.68 + 0.2 * b), c * 0.92), m = p.smile, j = Stage.calm ? 0 : c;
    return { ...p, x: lerp(p.x, 14, c), y: p.y + 5 * peek * (1 - c) - 12 * c, turn: lerp(p.turn, 0.13, c), size: p.size * (1 - 0.07 * c), lead: F.mix(p.lead, [-0.25, 1, 1], peek), lid: p.lid.map((v) => lerp(v, 1.15, Math.max(b * 0.7, c))), iris: p.iris * (1 - 0.5 * Math.max(b * 0.6, c)), ang: lerp(p.ang, -0.3, b), smile: { ...m, w: lerp(m.w, 122, b), lift: lerp(m.lift, 26, b), open: lerp(m.open, 17, b), skew: m.skew * (1 - b), wave: Math.max(m.wave, 0.45 * c), run: m.run * (1 - b) }, bead: b, slide: [-46 * c, 8 * c, -0.13 * c], bow: Math.max(p.bow, 0.35 * c), low: lerp(p.low, 0.2, c), cling: h,
      hand: F.mix(p.hand, [286, -128], h), wrist: lerp(p.wrist, -0.7, h), elbow: F.mix(p.elbow, [312, -24], h), fingers: F.mix(p.fingers, GRAB, smooth(0, 0.5, h)), zoom: lerp(p.zoom, 1.14, h), back: h > 0.4 ? 1 : p.back, over: h > 0.4 ? 0 : p.over, tap: p.tap * (1 - b), grip: Math.max(p.grip, c) };
  }
  const GRAB = { curl: [0.46, 0.42, 0.46, 0.54], spread: 0.3, thumb: -0.1, tuck: 0.3, lean: 0 };
  /* the idle: she sits there and breathes, and every now and then she is closer, all at once. One lunge, a quarter of a second, and never from one frame to the next: that was meant as a film with frames missing, and it looked like a phone that cannot keep up. [until, x, y, size, turn, lids, iris, smile width, lift, out] */
  const CUTS = [[3.0, 0, 0, 1, 0, 0.62, 1, 0, 0, 0], [4.6, -20, 4, 1.02, -0.11, 0.5, 1, 4, 6, 0], [4.68, -20, 4, 1.02, -0.11, 0, 1, 4, 6, 0], [6.3, 24, -2, 0.98, 0.13, 0.7, 1, 8, 10, 0], [6.8, 8, -4, 1.2, 0.05, 0.86, 0.8, 8, 12, 1], [8.7, 0, -20, 1.44, -0.03, 1.12, 0.5, 0, 10, 1], [8.78, 0, 0, 1, 0, 0, 1, 0, 0, 0], [9.6, 0, 0, 1, 0, 0.62, 1, 0, 0, 0]];
  /* all of that on its way: [0, x, y, size, turn, lids, iris, width, lift, out, how far the smile has crept by itself]. The lids are quicker, or she never gets to blink */
  function gliding() { const F1 = CUTS[0].concat(0).map((_, i) => follow(i === 5 ? 24 : 9)); return (t, c, creep) => F1.map((f, i) => f(t, i === 10 ? creep : i ? c[i] : 0)); }
  function cutAt(t, calm) { const k = (t + 0.6) % 9.6; let c = CUTS.find((q) => k < q[0]); if (calm && c[9]) c = CUTS[0]; return c; }

  function buildMona() {
    seed(65000); M = { move: mover(LEER.idle, LEER, LEER_PART, LEER_TEMPO), nerve: late(7, 1), n: 0, nt: -1, reach: follow(9), h: 0, look: F.gaze(260), bend: 0, rest: follow(13), cut: CUTS[0], glide: gliding(), w: 0 };
    M.pose = (s, t) => { const m = s.mood; if (t !== M.nt) { M.nt = t; M.n = M.nerve(t, m === 'idle' || m === 'smug' || m === 'think' ? s.load || 0 : 0); M.h = M.reach(t, M.n > 0.8 ? 1 : 0); } return narrow(folded(qualm(M.move(s, t), M.n, M.h, t)), 'hand', 'elbow'); };
    /* one hand lies on the other. Across the lower one lies somewhere else, and this one goes with it, but not up to her mouth */
    const folded = (p) => { if (!Stage.view.side || p.tap < 0.01) return p; const q = beside(84, -2, 70, 3), x = (q.x + 216) * p.tap, y = Math.max(-40, q.y + 15) * p.tap; return { ...p, hand: [p.hand[0] + x, p.hand[1] + y], elbow: [p.elbow[0] + x * 0.4, p.elbow[1] + y * 0.6] }; };
    const fine = { rough: 0.6 };
    M.hair = blot('0,-128 -56,-120 -104,-82 -130,-20 -140,40 -156,84 -150,124 -176,160 -168,214! 168,214! 176,160 150,124 156,84 140,40 130,-20 104,-82 56,-120', { rough: 1.2, step: 6 });
    M.waves = all(['-28,-121,.8 -86,-86,6.5 -119,-14,.8', '-114,30,.8 -131,88,7.5 -156,158,.8', '28,-121,.8 86,-86,6.5 119,-14,.8', '114,30,.8 131,88,7.5 156,158,.8'], brush);       // hair, combed once, in 1503
    M.sheen = merge(bristles('-34,-121,3 -92,-80,15 -122,-16,16 -132,44,5', { n: 6, w: 2 }), bristles('34,-121,3 92,-80,15 122,-16,16 132,44,5', { n: 6, w: 2 }), bristles('-121,52,2 -140,104,13 -162,172,4', { n: 4, w: 1.8 }), bristles('121,52,2 140,104,13 162,172,4', { n: 4, w: 1.8 }));
    M.scrawl = all(['0,-124,3 56,-117,3.6 102,-80,3.6 127,-20,3.6 137,40,3.4 152,84,3.4 147,124,3.2 172,160,3 164,212,1', '20,-118,2 74,-90,2.6 102,-24,2.8 110,60,2.4 118,176,.8', '52,-110,1.6 104,-60,2.6 118,20,2.4 130,110,2.4 146,190,.8', '98,30,1 106,86,2.2 100,140,1.8 112,206,.8', '104,150,1 122,182,2 128,212,.8'], brush, { rough: 1, dry: 0.16 });       // nobody got further with her hair than this
    M.face = form('0,-118 -38,-108 -72,-76 -90,-24 -88,28 -72,74 -46,108 -16,124 0,126 16,124 46,108 72,74 88,28 90,-24 72,-76 38,-108', { w: [1.6, 4], rough: 0.6 });
    M.warm = blot('18,-130! 36,-92! 20,-54! 62,-32! 66,-6! 48,20! 60,44! 38,70! 30,104! 6,136! 43,140! 63,83! 87,46.5! 75.5,30.5! 88.5,-25.5! 60,-50! 72,-84! 56,-130!'); M.warm2 = blot('-100,34! -74,44! -64,72! -46,92! -20,114! -20,140! -110,140!');
    M.comb = merge(feather('54,-122 67,-84 57,-50 72,-38 86,-26 76,8 75,30 85,46 62,82 43,128', { n: 40, len: [7, 24], w: 6.5, dir: Math.PI + 0.26, flat: 1 }), feather('-84,-26 -74,-70 -44,-99 -8,-109', { n: 17, len: [4, 12], w: 5, dir: 0.95, flat: 1 }), feather('8,-109 44,-99 72,-72', { n: 10, len: [5, 14], w: 5, dir: 1.9, flat: 1 })); M.glow = feather('22,-128 35,-92 22,-54 60,-32 66,-6 49,20 59,44 39,70 30,104 10,132', { n: 30, len: [4, 15], w: 5.5, dir: Math.PI + 0.3, flat: 1 });
    M.jaw = merge(hatch('-92,26! -79,40! -60,80! -34,112! -24,132! -110,132!', { a: -0.86, s: 6.4, w: 2.6, fray: 7 }), hatch('-84,-14! -64,-24! -66,-64! -80,-60!', { a: -0.9, s: 6, w: 1.9, fray: 6 }));
    M.shade = blot('52,-130! 68,-84! 56,-50! 87,-26! 74,30! 86,46! 62,82! 42,140! 130,140! 130,-130!');
    // the curtains of her hair, from a parting you could rule a line with
    M.part = merge(blot('3,-130! -8,-108 -40,-96 -68,-62 -82,-10 -84,40 -98,90 -92,130! -150,130! -140,20 -112,-84 -50,-126!', { rough: 1 }), blot('-3,-130! 8,-108 40,-96 68,-62 82,-10 84,40 98,90 92,130! 150,130! 140,20 112,-84 50,-126!', { rough: 1 }));
    M.veil = brush('-90,-22,.8 -72,-74,4.4 -36,-104,5 0,-114,5 36,-104,5 72,-74,4.4 90,-22,.8');
    M.nose = merge(brush('-12,-32,.6 -10,-8,2.4 -14,18,3 -18,34,2.4', fine), brush('-20,40,1 -14,49,4 0,52,4 13,47,3', fine), brush('-24,36,.6 -28,44,3 -20,51,1', fine));
    M.noseSh = blot('6,-30! 12,-4 14,18 24,34 24,46 12,50! 2,53! 8,38 2,16', { rough: 0.6 }); M.noseHi = brush('-3,-4,.6 -4,18,4 -6,36,5 -5,42,1', fine);
    M.lines = all(['-30,54,.8 -45,66,4.4 -51,85,.8', '30,54,.8 45,66,4.4 51,85,.8'], brush);
    // five hundred years, and one bad afternoon with a pencil case
    M.craze = all(['-62,30,3! -71,44,4! -52,58,5! -57,78,4.4! -38,96,3.6! -43,120,.8', '-52,58,4! -30,62,3.4! -19,77,.8', '-71,44,3! -86,51,.8', '-63,-36,3.4! -73,-55,4.4! -58,-72,3.6! -63,-93,.8', '-58,-72,3! -43,-69,.8'], brush);
    M.tag = form('-29,-17! 28,-19! 30,15! -27,18!', { w: [1.8, 5], rough: 0.5 });
    // body, scene space
    M.plaque = form('-74,-146! 0,-149 75,-146! 76,-64 73,4! 0,6 -75,3! -76,-74', { w: [2.4, 7], rough: 0.7 }); M.plaqueIn = blot('-67,-127! 67,-128! 68,-16! -68,-17!', { rough: 0.7 });
    M.gown = blot('-214,90! -206,-6 -176,-40 -128,-52 -60,-62! 60,-62! 128,-52 176,-40 206,-6 214,90!');       // black to the chin. There is enough to look at
    /* between the two curtains of her hair: a neck with her chin's shadow on it, a hem of gold, and the folds below. In the second round the painter got as far as the middle, and the rest is chalk on black */
    const neck = blot('-40,-124! -38,-92 -52,-68 -84,-52 -96,-46! -60,-22 0,-12 60,-22 96,-46! 84,-52 52,-68 38,-92 40,-124!', { rough: 0.8 }), chin = merge(blot('-60,-130! -37,-96 -22,-76 8,-66 30,-48 62,-30 100,-20! 130,-130!', { rough: 1 }), feather('-38,-100 -24,-76 8,-65 32,-47 62,-31', { n: 15, len: [6, 20], w: 7, dir: 2.3, flat: 1 })), gold = blot('-60,-90! -40,-76 -30,-64 0,-56 20,-40 50,-22 40,0! -20,-10! -30,-40! -60,-60!', { rough: 1 });
    const hem = brush('-98,-52,2 -62,-32,8 0,-21,10 62,-32,8 98,-52,2', { rough: 0.6 }), pearls = merge(...[-76, -58, -40, -20, 0, 20, 40, 58, 76].map((x) => blot(put('-3.4,0 0,-3.6 3.4,0 0,3.6', x, -21 - Math.pow(Math.abs(x) / 98, 2) * 30), { rough: 0.2, step: 4 }))), cloth = blot('-130,-40! -98,-51 -62,-29 0,-17 62,-29 98,-51 130,-40! 130,70! -130,70!', { rough: 0.6 });
    const fold = all(['-84,-34,.6 -76,-4,5 -88,44,1', '-54,-22,.6 -50,8,7 -64,54,1', '-22,-12,.6 -20,14,5 -28,56,1', '14,-12,.6 16,16,6 22,56,1', '50,-22,.6 48,6,6 62,54,1', '82,-34,.6 76,-4,4 86,44,1'], brush, { rough: 1, dry: 0.16 }), chalk = all(['0,-22,2.4 62,-33,3 98,-52,2', '2,-14,1.6 62,-25,2 94,-42,1.4', '50,-20,1.4 48,6,3 62,54,1.4', '82,-34,1 76,-4,2.4 86,44,1', '16,-10,1.4 16,16,2.6 22,56,1.2', '30,-120,1.6 36,-92,2.8 50,-68,3 86,-51,1.4', '4,-50,1 26,-46,2 52,-58,1'], brush, { rough: 1, dry: 0.24 });
    M.neck = (g, dark) => { g.save(); if (dark) { g.beginPath(); g.rect(-140, -140, 138, 220); g.clip(); } neck.fill(g, C.pale); gold.fill(g, C.accent); chin.fill(g, C.ink); cloth.fill(g, C.ink); fold.fill(g, dark ? DIM.hot : DIM.deep); hem.fill(g, C.accent); pearls.fill(g, C.ink); g.restore(); if (dark) chalk.fill(g, C.pale); };
    M.palm = form('-96,-58 -54,-66 -10,-62 28,-50 52,-32 50,-14 30,-6 -10,-8 -48,-6 -92,-14', { w: [1.8, 5.5], rough: 0.6 }); M.palmSh = blot('-100,-22! -44,-26 0,-20 36,-24 60,-10! 60,20! -100,20!', { rough: 0.8 });
    // the brush, held like a verdict: 0,0 in the fingers, bristles up
    M.stick = form('-4,96! -3,20 -6,-50! 6,-50! 4,20 1,96!', { w: [1.8, 3.4], rough: 0.4 }); M.ferrule = form('-8,-46! 8,-46! 12,-82! -12,-82!', { w: [1.8, 3.6], rough: 0.4 }); M.ferLn = all(['-10,-56,2 0,-54,2.4 10,-57,2', '-11,-68,2 0,-66,2.4 11,-69,2'], brush, { rough: 0.3 });
    M.hairs = form('-12,-80! -22,-104 -16,-132 2,-160! 14,-134 20,-104 12,-80!', { w: [2, 5], rough: 0.9 }); M.hairsHi = brush('-9,-94,.6 -11,-114,5 -4,-136,1', fine);
    // phase two: cubism on the left, unfinished on the right
    M.cube = [['-130,-140! 4,-140! -6,-60! -46,-34! -130,-60!', C.pale], ['-130,-60! -46,-34! -70,30! -130,40!', C.deep], ['-46,-34! -6,-60! 0,54! -40,58! -70,30!', C.pale], ['-130,40! -70,30! -40,58! -58,140! -130,140!', C.accent], ['-40,58! 0,54! 6,140! -58,140!', C.pale]].map(([q, c]) => [form(q, { w: [2.4, 4.4], rough: 0.8 }), c]);
    M.nick = merge(feather('-46,-34 -58,-2 -70,30', { n: 8, len: [8, 22], w: 7, dir: Math.PI, flat: 1 }), feather('-70,30 -40,58 -58,140', { n: 12, len: [6, 20], w: 7, dir: Math.PI - 0.1, flat: 1 }), hatch('-130,-140! -60,-140! -70,-70! -130,-60!', { a: 0.7, s: 7, w: 2.6, fray: 8 }), feather('-40,58 -20,57 0,54', { n: 6, len: [8, 26], w: 6, dir: 1.6, flat: 1 }));          // every facet has a dark side of its own
    M.profile = form('-4,-40! -14,-10 -34,24 -52,44! -40,54 -22,52! -14,58! 0,58!', { w: [2.4, 6], rough: 0.7 });
    M.sketch = all(['5,-4,3 60,-2,3.2 96,2,3', '10,-30,1 13,14,3 26,40,3.6 6,50,2'], brush);       // the axis of the eyes, and a nose in one line
    M.squares = all([-62, 2, 66].map((y) => `2,${y},1.8 60,${y + 1},2 100,${y - 1},1.6`).concat(['31,-130,1.6 32,0,2 30,140,1.6', '64,-130,1.6 63,0,2 65,140,1.6']), brush, { rough: 0.5 }); M.rim = feather('52,-112 74,-74 91,-24 89,28 73,74 47,107 18,126', { n: 24, len: [6, 20], w: 6, flat: 1, dir: Math.PI + 0.1 });       // the painter's squares, to copy her from something bigger
    M.hatch = all(['52,62,.8 64,56,3.6 80,40,.8', '56,76,.8 66,69,3.6 78,56,.8', '56,91,.8 64,85,3.6 72,74,.8'], brush);
    M.sprites = []; const pic = (draw, box) => cel(M.sprites, [0], draw, box)[0]; M.dress = [pic((g) => M.neck(g, 0), [-134, -130, 134, 60]), pic((g) => M.neck(g, 1), [-134, -130, 134, 60])]; M.mane = [pic((g) => M.hair.fill(g, C.ink), [-184, -136, 184, 222]), pic((g) => { M.hair.fill(g, C.ink); g.save(); g.beginPath(); g.rect(4, -140, 190, 400); g.clip(); M.scrawl.fill(g, C.pale); g.restore(); }, [-184, -136, 184, 222])];
    M.bust = pic((g) => visage(g), [-110, -136, 110, 146]); M.curtain = pic((g) => { M.part.fill(g, C.ink); M.waves.fill(g, C.deep); M.sheen.fill(g, C.deep); M.veil.fill(g, C.hot); }, [-170, -140, 170, 170]);
    /* the seam stays where it is while a half slips along it, 8 to 14 one way and 5.6 to 9.8 the other: it is cut for the middle of that */
    M.halves = [-1, 1].map((d) => pic((g) => { g.save(); g.translate(0, d > 0 ? -11 : 7.7); half(g, d, 420); g.translate(0, d > 0 ? 11 : -7.7); (d > 0 ? bare : cubed)(g); g.restore(); }, d > 0 ? [-10, -140, 110, 158] : [-190, -140, 12, 192])); M.late = [...M.halves, M.dress[1], M.mane[1]];
  }

  /* the mouth: a crescent of any width. teeth all the way, because there was room.
     m: w, lift, open, skew, wave, run    o: hot, teeth, ink, lip, bare (only an outline), from/to -1..1 which part of it */
  function grin(g, m, t, o) {
    const N = 40, U = [], lo = o.from === undefined ? -1 : o.from, hi = o.to === undefined ? 1 : o.to, ink = o.ink, lip = o.lip === undefined ? 1 : o.lip, wide = clamp((m.open - 24) / 50);
    for (let i = 0; i <= N; i++) {
      const u = lerp(lo, hi, i / N), a = Math.abs(u), body = Math.pow(Math.max(0, 1 - Math.pow(a, 2.2)), 0.62), h = m.open * body, base = -m.lift * Math.pow(a, 1.75) * (1 + (m.skew || 0) * u * 0.45) + (m.wave || 0) * Math.sin(u * 13 + t * 5) * 6;
      U.push([u * m.w, base - h * lerp(0.45, 0.2, wide), base + h * lerp(0.55, 0.8, wide), body]);
    }
    const path = (e, f) => { g.beginPath(); for (const q of U) g.lineTo(q[0], q[1] - e * q[3] - f); for (let i = N; i >= 0; i--) g.lineTo(U[i][0], U[i][2] + e * 1.25 * U[i][3] + f); g.closePath(); };
    if (m.run > 0.03) for (const s of [-1, 1]) { if (s < 0 ? lo > -1 : hi < 1) continue; const e = U[s < 0 ? 0 : N], r = m.run; line(g, [[e[0] - s * 12, e[1] + 7, 6], [e[0] + s * 16 * r, e[1] - 20 * r, 4], [e[0] + s * 22 * r, e[1] - 52 * r, 0.6]], ink); }
    if (o.bare) { path(6, 1); g.fillStyle = o.teeth; g.fill(); g.lineWidth = 3.4; g.lineJoin = 'round'; g.strokeStyle = ink; g.stroke(); path(0, 0); g.lineWidth = 2.6; g.stroke(); }
    else { path(8.5 * lip, 4); g.fillStyle = ink; g.fill(); path(8.5 * lip, 0); g.fillStyle = o.hot; g.fill(); path(1.4, 1.6); g.fillStyle = ink; g.fill(); }
    g.save(); path(0, 0); g.clip();
    const tall = m.open > 30 ? Math.max(15, m.open * 0.3) : 0;
    if (!o.bare) {
      if (!tall) { path(0, 0); g.fillStyle = o.teeth; g.fill(); }
      else {
        const y0 = U[N >> 1]; if (lo < 0 && hi > 0) { const ty = y0[2] - tall * 0.5, th = (m.open - tall) * 0.62; dot(g, 6, ty, m.w * 0.44, th, o.hot); line(g, [[4, ty - th * 0.8, 0.6], [8, ty - th * 0.3, 4.4], [6, ty, 1]], ink); }
        for (const [k, dir] of [[1, 1], [2, -1]]) for (let i = 0; i < N; i++) { const a = U[i], b = U[i + 1], f = tall * (dir > 0 ? 1 : 0.8), ha = f * (0.35 + 0.65 * a[3]), hb = f * (0.35 + 0.65 * b[3]); g.beginPath(); g.moveTo(a[0], a[k]); g.lineTo(b[0] + 0.5, b[k]); g.lineTo(b[0] + 0.5, b[k] + hb * dir); g.lineTo(a[0], a[k] + ha * dir); g.fillStyle = o.teeth; g.fill(); }
      }
    }
    // gaps between the teeth, 17 apart, and the line where they meet. The teeth stay where they are, however wide the lips go: there are more of them to be seen at the corners, that is all
    g.beginPath();
    for (let i = 1 - Math.ceil(m.w / 17); i * 17 < m.w; i++) { const u = i * 17 / m.w; if (u < lo + 0.03 || u > hi - 0.03) continue; const f = (u - lo) / (hi - lo) * N, j = Math.min(N - 1, Math.floor(f)), k = f - j, a = U[j], b = U[j + 1], x = lerp(a[0], b[0], k), y0 = lerp(a[1], b[1], k), y1 = lerp(a[2], b[2], k), body = lerp(a[3], b[3], k), w = lerp(0.6, o.bare ? 1.2 : 1.6, body), z = x * 0.03, tl = tall ? tall * 1.1 : 0, seg = tall ? [[y0, y0 + tl], [y1 - tl * 0.9, y1]] : [[y0, y1]]; for (const [p, q] of seg) { g.moveTo(x - w, p); g.lineTo(x + w, p); g.lineTo(x + w - z, q); g.lineTo(x - w - z, q); } }
    g.fillStyle = ink; g.fill();
    if (!tall && m.open > 9) { g.beginPath(); const h = o.bare ? 1.1 : 1.7; for (const q of U) g.lineTo(q[0], lerp(q[1], q[2], 0.56) - h * q[3]); for (let i = N; i >= 0; i--) g.lineTo(U[i][0], lerp(U[i][1], U[i][2], 0.56) + h * U[i][3]); g.fill(); }
    g.restore();
    if (o.cut) { const q = U[o.cut > 0 ? N : 0]; line(g, [[q[0] - 1, q[1] - 12, 2], [q[0], (q[1] + q[2]) / 2, 5], [q[0] + 1, q[2] + 14, 2]], ink); }       // cut, not finished
  }
  /* an eye that has been open since 1503. heavy lid, big wet iris, nowhere to hide */
  function stare(g, x, y, f, e, o = {}) {
    const W = 33, round = Math.max(0, e.open - 0.9) * 22, H = 17 + round, k = clamp(e.open), lid = o.lid || C.hot, ink = o.ink || C.ink;
    g.save(); g.translate(x, y); g.scale(f, 1);
    const al = (p) => { g.beginPath(); g.moveTo(-W - p, 3); g.bezierCurveTo(-W * 0.62, -H * 1.36 - p, W * 0.5, -H * 1.42 - p, W + p * 1.4, 5); g.bezierCurveTo(W * 0.5, H * 1.12 + p, -W * 0.62, H * 1.16 + p, -W - p, 3); g.closePath(); };
    if (!o.bare) { const top = (q) => { g.beginPath(); g.moveTo(-W - q * 0.7, 5); g.bezierCurveTo(-W * 0.8, -H * 1.5 - q * 1.5, W * 0.6, -H * 1.55 - q * 1.5, W + q * 0.7, 6); g.quadraticCurveTo(0, 14, -W - q * 0.7, 5); g.closePath(); }; top(11); g.fillStyle = ink; g.fill(); top(7); g.fillStyle = lid; g.fill(); }
    al(2.6); g.fillStyle = ink; g.fill(); g.save(); al(0); g.clip(); g.fillStyle = o.white || C.pale; g.fillRect(-60, -60, 120, 120);
    const r = 15.5 * (e.iris === undefined ? 1 : lerp(0.5, 1, e.iris)), ix = e.look.x * 15 * f, iy = e.look.y * 9; if (o.blank) line(g, [[-15, 2, 0.8], [0, -11, 3], [12, 0, 3.4], [0, 10, 3], [-7, 1, 2.6], [3, -2, 0.8]], ink); else { dot(g, ix, iy, r + 1.6, r + 1.6, ink); if (k > 0.45) { dot(g, ix, iy, r - 1, r - 1, o.iris || C.deep); dot(g, ix, iy, r * 0.52 * lerp(0.7, 1, e.iris), r * 0.52 * lerp(0.7, 1, e.iris), ink); dot(g, ix - 5 * f, iy - 5, 3.4, 3.8, C.pale); } }
    if (k < 0.995 || Math.abs(e.ang || 0) > 0.4) { const l = lerp(H + 4, -H - 3, k), sl = 9 * (e.ang || 0); g.beginPath(); g.moveTo(-60, -60); g.lineTo(60, -60); g.lineTo(60, l + 7 + sl); g.quadraticCurveTo(0, l - 5, -60, l + 9 - sl); g.closePath(); g.fillStyle = lid; g.fill(); line(g, [[-W - 6, l + 8 - sl * 0.6, 4], [-8, l + 1, 6.6], [W + 6, l + 6 + sl * 0.7, 4]], ink); }
    g.restore();
    if (!o.bare) { line(g, [[-W + 1, H * 0.62 + 11, 0.8], [-2, H + 14.5, 4], [W - 5, H * 0.6 + 11, 0.8]], ink); line(g, [[-W - 7, 0, 1], [-W - 14, -5, 3.4], [-W - 17, -12, 0.5]], ink); }
    g.restore();
  }
  /* velvet, laid in pleats: a black wedge every so often, deep at the edge and gone before it reaches the other one */
  const pleat = (g, s, N, ink = C.ink) => { for (let i = 3; i < s.length - 2; i += 5) { const w = s[i][2] * 0.5, z = 7 + 3 * F.hash(i * 3), P = (k, u) => [s[i][0] + N[i][0] * w * k - N[i][1] * z * u, s[i][1] + N[i][1] * w * k + N[i][0] * z * u]; line(g, [[...P(1.1, -0.4), 9], [...P(0.2, 0.7), 6], [...P(-0.75, 0), 0.8]], ink); } };
  const velvet = (g, s, N, off) => { lee(g, s, N, off - 0.14, -30, DIM.hot); pleat(g, s, N); shaggy(g, s, N, off, -30, 9, null); };          // and the shade on it is combed up into the light
  const LILY = { fill: C.pale, ink: C.ink, nail: C.hot, hi: C.pale, nails: true };       // she has them done

  /* the frame bends round her when she leans out, and creaks all the time. d: how much lower it hangs (sag) */
  function bower(t, b, hy, d = 0) { return (x, y, o) => { const k = Math.exp(-Math.pow((y + d - hy) / 130, 2)), c = Math.exp(-Math.pow(x / 150, 2)); o[0] = x + Math.sign(x) * (b * 26 + Math.sin(t * 1.1) * 1.2) * k * clamp((Math.abs(x) - 120) / 60); o[1] = y + d - (y < -290 ? b * 15 * c : 0) + Math.sin(t * 0.9 + x * 0.02) * 0.8; }; }
  /* Every side of it is one picture, carving and all, and bends all the same: it is laid down in strips, and every strip leans from where its one end has gone to where its other end has. They lie a hair over each other, so there is no seam */
  function bent(g, pic, down, n, warp) {
    let was = null; const m = g.getTransform(), a = [0, 0], b = [0, 0]; pic.draw({ drawImage: (...q) => { was = q; }, getTransform: () => m }); if (!was) return;
    const [cv, x, y, w, h] = was, all = down ? cv.height : cv.width, mid = down ? x + w / 2 : y + h / 2, u0 = down ? y : x, k = (down ? h : w) / all;
    for (let i = 0; i < n; i++) {
      const p = Math.round(all * i / n), q = Math.min(all, Math.round(all * (i + 1) / n) + (i < n - 1 ? 2 : 0)), u = u0 + p * k, v = u0 + q * k, l = v - u; if (down) { warp(mid, u, a); warp(mid, v, b); } else { warp(u, mid, a); warp(v, mid, b); }
      const c = (b[0] - a[0]) / l, d = (b[1] - a[1]) / l; g.save();
      if (down) { g.transform(1, 0, c, d, a[0] - mid - c * u, a[1] - d * u); g.drawImage(cv, 0, p, cv.width, q - p, x, u, w, l); } else { g.transform(c, d, 0, 1, a[0] - c * u, a[1] - mid - d * u); g.drawImage(cv, p, 0, q - p, cv.height, u, y, l, h); } g.restore();
    }
  }
  function frame(g, warp, bend = 0) { for (const [pic, down, n] of W.sides) bent(g, pic, down, bend > 0.05 ? n : Math.ceil(n / 3), warp); }          // as long as it only creaks, a few strips will do
  /* the angels on its corners. They sleep and smile; if something happens they look at her, and hold on to the gold */
  function angel(g, d, t, fear) { at(g, 0, Math.sin(t * 1.3 + d) * 1.1, d * 0.1 + (fear > 0.5 && !Stage.calm ? noise1(t * 24, 5 + d) * 0.05 : 0), d, () => W.angel[fear > 0.3 ? 1 : 0].draw(g), 1); if (d > 0) at(g, 2, -18 + Math.sin(t * 1.3 + d) * 1.1, 0.22, 0.74, () => W.beret.draw(g)); }
  function corners(g, warp, t = 0, fear = 0) { const q = [0, 0]; for (const d of [-1, 1]) { warp(d * 212, -335, q); at(g, q[0], q[1], 0, 1, () => angel(g, d, t, fear)); } }
  /* her lamp, screwed to the top of the frame, and the moth that lives on it. Later it hangs by one screw and swings */
  function lamp(g, warp, t, e, on, calm) {
    const q = [0, 0], loose = smooth(0.3, 0.6, e), swing = loose * (0.24 + (calm ? 0 : 0.07 * Math.sin(t * 1.9) + 0.03 * Math.sin(t * 3.1))); warp(0, -343, q);
    at(g, q[0], q[1] - 6 * loose, 0, 1, () => { g.rotate(-swing); g.translate(-64 * loose, 0); W.light.draw(g); if (on) { g.fillStyle = C.ink; g.beginPath(); g.moveTo(-64, 7); g.lineTo(64, 7); g.lineTo(57, 18); g.lineTo(-57, 18); g.fill(); g.fillStyle = C.pale; g.beginPath(); g.moveTo(-59, 8); g.lineTo(59, 8); g.lineTo(53, 15); g.lineTo(-53, 15); g.fill(); } });
    if (on && loose < 0.5) { const a = t * 2.3, x = q[0] + 58 * Math.sin(a) + 18 * Math.sin(a * 2.7), y = q[1] + 22 + 9 * Math.sin(a * 1.9 + 1), f = calm ? 0.7 : Math.abs(Math.sin(t * 21)), r = Math.sin(a * 1.3) * 0.7; at(g, x, y, r, 1, () => { for (const d of [-1, 1]) { g.beginPath(); g.moveTo(0, -1); g.lineTo(d * (3 + 7 * f), -8); g.lineTo(d * (4 + 6 * f), 2); g.lineTo(d * 2, 4); g.closePath(); g.fillStyle = C.pale; g.fill(); g.lineWidth = 1.3; g.strokeStyle = C.ink; g.stroke(); } line(g, [[0, -5, 1.6], [0, 5, 2.6]], C.ink); }); }
  }

  /* the smile where it belongs, or on its way back into the very small mouth it was covering. It is always one of the two */
  function smirk(g, p, m, t, o) {
    const off = p.off; if (off < 0.01) { if (p.slit > 0.02) { const k = p.slit; at(g, 9 * k, 82 + 13 * k, 0.07 * k, 1, () => grin(g, m, t, { ...o, from: 0.02, cut: -1 })); at(g, -7 * k, 82 - 11 * k, 0.05 * k, 1, () => grin(g, m, t, { ...o, to: 0.02, cut: 1 })); } else at(g, p.slide[0], 82 + p.slide[1], p.slide[2], 1, () => grin(g, m, t, o)); return; }
    if (off < 0.5) { const k = smooth(0, 0.5, off); at(g, 6 * k, 82 + 2 * k, 0, 1, () => grin(g, { ...m, w: lerp(m.w, 24, k), lift: lerp(m.lift, 0, k), skew: (m.skew || 0) * (1 - k), wave: 0 }, t, o)); return; }
    at(g, 6, 84, -0.05, off, () => { dot(g, 0, 0, 23, 19, C.ink); dot(g, 0, 0, 19, 15.4, o.hot); dot(g, 0, 1, 11, 9, C.ink); dot(g, -1, -5, 6, 3, o.teeth); });
  }
  /* what she would fetch right now. The tag waits for the blow to land, and it does not argue */
  function worth(s) { const h = s.hp === undefined ? 1 : s.hp, now = s.mood === 'dying' ? 0 : h > 0.76 ? 11 : h > 0.5 ? 10 : Math.max(1, Math.round(1 + h * 16)); if (M.worth === undefined || now > M.worth || s.hurt > 0.2 || !now) M.worth = now; return M.worth ? ['$' + M.worth, 25] : ['FREE', 20]; }
  const bead = (g, t, p, x, y) => { if (p.bead < 0.05) return; const u = (t * 0.34) % 1, z = Math.min(1, u * 6) * p.bead; F.drop(g, x + 5 * u, y + 96 * u * u, 9 * z, Math.PI / 2, C.deep, C.ink); };
  function visage(g, jaw) { M.face.draw(g, C.pale, C.ink, jaw); M.face.within(g, () => { M.warm.fill(g, C.accent, jaw); M.warm2.fill(g, C.accent, jaw); M.glow.fill(g, C.accent, jaw); M.shade.fill(g, C.ink, jaw); M.comb.fill(g, C.ink, jaw); M.jaw.fill(g, C.ink, jaw); }, jaw); }
  /* phase two: her two halves, cut along the seam. Halves that keep their mouth shut are pictures */
  const SEAM = [[3, -240], [-7, -128], [6, -60], [-4, 10], [5, 58], [-6, 130], [4, 260]], half = (g, d, far) => { g.beginPath(); for (const [x, y] of SEAM) g.lineTo(x, y); g.lineTo(d * far, 260); g.lineTo(d * far, -240); g.closePath(); g.clip(); };
  const bare = (g, jaw) => { M.face.draw(g, C.pale, C.ink, jaw); M.face.within(g, () => { M.squares.fill(g, DIM.pale, jaw); M.rim.fill(g, C.ink, jaw); }, jaw); M.sketch.fill(g, C.ink, jaw); M.hatch.fill(g, C.ink); };
  const cubed = (g, jaw) => { M.face.black(g, C.ink, jaw); M.face.within(g, () => { M.cube.forEach(([f, c]) => f.draw(g, c, C.ink, jaw)); M.nick.fill(g, C.ink, jaw); }, jaw); M.part.fill(g, C.ink); M.waves.fill(g, C.deep); M.sheen.fill(g, C.deep); };
  function head(g, t, s, p, ctx) {
    const { dark, eye, shut, grinNow, jawDrop } = ctx, e = s.enraged, toNose = (d) => (p.cross > 0.01 ? { x: lerp(eye.x, d * 1.05, p.cross), y: lerp(eye.y, 0.6, p.cross) } : eye);
    const jaw = (x, y, o) => { const k = smooth(66, 112, y); o[0] = x * (1 + jawDrop * 0.0012 * k); o[1] = y + jawDrop * k; };
    if (!dark) {
      if (!jawDrop) M.bust.draw(g); else visage(g, jaw);
      M.nose.fill(g, C.ink); M.noseSh.fill(g, C.ink); if (p.off > 0.5 || p.smile.w < 126) M.lines.fill(g, C.ink); M.noseHi.fill(g, C.accent);      // that smile leaves no room for a cheek
      if (p.crack > 0.5) M.craze.fill(g, C.ink); dot(g, -58, 46, 6.6, 6.2, C.ink);       // the paint cracks when it hurts. the mole is Dot's
      M.curtain.draw(g);
      stare(g, -44, 0, 1, { open: p.lid[0] * (1 - shut), ang: p.ang, iris: p.iris, look: toNose(1) }); stare(g, 44, 0, -1, { open: p.lid[1] * (1 - shut), ang: p.ang, iris: p.iris, look: toNose(-1) });
      // what she would fetch
      at(g, 26, -76, 0.16 + Math.sin(t * 1.4) * 0.015, 1, () => { M.tag.draw(g, C.accent, C.ink); say(g, ctx.tag[0], 0, 0, ctx.tag[1], -0.03, C.ink, 'Thick'); });
      smirk(g, p, grinNow, t, { hot: C.hot, teeth: C.pale, ink: C.ink }); bead(g, t, p, 80, -36);
      return;
    }
    // ---- phase two. somebody took the varnish off and this was underneath
    const slip = 11 + Math.sin(t * 1.7) * 3, live = jawDrop > 0;
    g.save(); if (live) { half(g, 1, 420); g.translate(0, slip); bare(g, jaw); } else { at(g, 0, slip, 0, 1, () => M.halves[1].draw(g)); g.beginPath(); for (const [x, y] of SEAM.slice(1, 6)) g.lineTo(x, y); g.lineTo(200, 170); g.lineTo(200, -60); g.closePath(); g.clip(); g.translate(0, slip); }
    stare(g, 43, 0, -1, { open: 1.05 * (1 - shut), iris: 1, look: eye }, { bare: 1, blank: 1, lid: C.pale }); if (p.off < 0.01) at(g, p.slide[0] + 9 * p.slit, 82 + p.slide[1] + 13 * p.slit, p.slide[2], 1, () => grin(g, { ...grinNow, lift: grinNow.lift * 0.9 }, t, { teeth: C.pale, ink: C.ink, bare: 1, from: -0.06 })); g.restore();
    g.save(); if (live) { half(g, -1, 420); g.translate(0, -slip * 0.7); cubed(g, jaw); } else { g.translate(0, -slip * 0.7); M.halves[0].draw(g); } g.restore();
  }

  function boss(g, t, s) {
    s = leaving(s, t);
    const p = M.pose(s, t), e = s.enraged, dark = e > 0.5, calm = s.calm, jig = calm ? 0 : 1, blow = s.hurt * s.hurt, idle = s.mood === 'idle' && s.moodT > 0.4 ? 1 : 0, rest = M.rest(t, idle) * (1 - smooth(0.2, 0.55, M.n));
    if (idle) M.cut = cutAt(t, calm); if (rest < 0.02) M.cut = CUTS[0];
    const at0 = (t + 0.6) % 9.6, cut = M.glide(t, M.cut, calm || at0 > 8.7 ? 0 : at0 * 1.6).map((v, i) => (i === 3 || i === 9 || (i > 4 && i < 7) || !i ? v : v * rest)), out = Math.max(p.out, cut[9] * rest) > 0.5;
    const near = cut[3], size = p.size * lerp(1, near, rest) * (1 - blow * 0.05), hx = p.x + cut[1] + noise1(t * 34, 2) * 12 * blow * jig + (Math.sin(t * 0.83) * 3 + Math.sin(t * 1.9)) * rest * jig, hy = -206 + p.y + cut[2] - blow * 8 + s.beat * -3 + Math.sin(t * 1.3) * 2.2 * rest, turn = p.turn + cut[4] + blow * 0.08 + Math.sin(t * 0.71) * 0.014 * rest * jig;
    // the frame is springy: it goes on ringing after she has moved
    const want = Math.max(p.bow, cut[9] * rest * (near > 1.4 ? 1.35 : 0.7)); M.v = (M.v || 0); const dt = clamp(t - (M.last || 0), 0, 0.05); M.last = t; M.v += ((want - M.bend) * 420 - M.v * 13) * dt; M.bend += M.v * dt; if (dt === 0 || Math.abs(M.bend) > 4) { M.bend = want; M.v = 0; }
    const low = sag(), on = burns(t, e, calm), warp = bower(t, M.bend, hy + 20, low), swing = p.hang + blow * 0.05 * Math.sin(t * 40) * jig + Math.sin(t * 0.8) * 0.004;
    g.save(); if (p.sink) g.translate(0, p.sink); g.translate(-150, -400); g.rotate(swing); g.translate(150, 400);

    // ---- the picture. it fits the wall it hangs on
    const fit = Math.min(1, Stage.view.r / 234); g.save(); g.scale(fit, 1);
    if (e < 0.35) { W.valley.draw(g); wanderer(g, t); if (p.storm > 0.02) { g.save(); g.beginPath(); g.rect(IN.l - 42, IN.t - 34, 464, 434); g.clip(); storm(g, p.storm, s.moodT, calm); g.restore(); } }
    else {          // the view has come loose, and runs up
      g.save(); g.beginPath(); g.rect(IN.l - 30, IN.t - 40, 440, 440); g.clip(); if (on) W.melt.draw(g); else { g.fillStyle = C.ink; g.fillRect(-240, -380, 480, 500); }
      for (let i = 0; i < 4; i++) { const x = [-176, -128, 130, 180][i], u = (t * (0.07 + 0.03 * Math.abs(F.hash(i * 3))) + i * 0.37) % 1, y = lerp(-60, -400, u), w = 22 + 14 * Math.abs(F.hash(i * 9)), c = on ? C.ink : DIM.wall; line(g, [[x, 90, w * 1.5], [x + 5 * Math.sin(t + i), lerp(90, y, 0.6), w * 0.7], [x, y, w * 0.9]], c); dot(g, x, y, w * 0.55, w * 0.72, c); } g.restore();
    }
    g.restore();
    // ---- the sitter
    const br = () => Math.sin(t * 1.1) * 1.4, sitter = () => { g.save(); g.translate(0, br()); M.gown.fill(g, C.ink); g.restore(); };
    const see = M.look(s, t, hx, hy), eye = { x: lerp(clamp(see.x * 1.25, -1, 1), p.lead[0], p.lead[2]), y: lerp(see.y, p.lead[1], p.lead[2]) }, held = smooth(1.2, 1.42, near) * rest, stareAt = { x: lerp(eye.x, 0, held), y: lerp(eye.y, 0.3, held) };
    const m = { ...p.smile }; if (rest > 0.01) { m.w += cut[7] + cut[10]; m.lift += cut[8] + cut[10] * 0.8; m.open += cut[9] * 8 * rest; m.run = Math.max(m.run, cut[9] * rest); } m.open += s.talk * 20 * Math.abs(Math.sin(t * 12));
    const ctx = { dark, tag: worth(s), eye: stareAt, shut: blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' && s.mood !== 'crossed' ? 1 : 0, grinNow: m, jawDrop: Math.max(0, m.open - 24) * 0.62 }, q = p;
    const sit = (dark) => { ctx.dark = dark; const P = rest > 0.01 ? { ...q, lid: [lerp(q.lid[0], cut[5], rest), lerp(q.lid[1], cut[5], rest)], iris: lerp(q.iris, cut[6], rest) } : q, tilt = () => { g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size); }; tilt(); M.mane[dark ? 1 : 0].draw(g); g.restore(); g.save(); g.translate(p.x * 0.5, br() + p.y * 0.3); M.dress[dark ? 1 : 0].draw(g); g.restore(); tilt(); head(g, t, s, P, ctx); if (dark) overlay(g, t, P, ctx); if (BT.Doodles) { const w = Math.min(m.w, 74), o = p.off > 0.4; BT.Doodles.draw(g, t, { eyes: [[-44, 0, 29], [44, 0, 29]], mouth: o ? [6, 72, 30] : [0, 80 - m.open * 0.45, w], chin: [0, 118 + ctx.jawDrop], brow: [-24, -76, 56], top: [0, -112, 78, 60], k: 1.1 }); } g.restore(); };
    /* the varnish tears open from the bridge of her nose, and the other one is underneath */
    const bust = () => { if (e <= 0.36 || e >= 0.64) return sit(dark); const k = (e - 0.36) / 0.28; sit(false); for (const [pad, c] of [[1.06, C.ink], [1, null]]) { g.save(); g.translate(hx, hy + 20); W.tear.clip(g, (x, y, o) => { o[0] = x * k * k * 3.2 * pad; o[1] = y * k * 3.2 * pad; }); if (c) { g.fillStyle = c; g.fillRect(-440, -440, 880, 900); } else { g.translate(-hx, -hy - 20); sit(true); } g.restore(); } };
    sitter(); if (!out) bust();
    // ---- the frame, whole or not
    g.save(); g.scale(fit, 1);
    const fear = Math.max(/rattled|dread|roar|crossed|hurt|dying/.test(s.mood) ? 1 : /windup|attack/.test(s.mood) ? 0.6 : 0, s.hurt, e > 0.3 ? 1 : 0, smooth(0.4, 0.8, M.n), cut[9] * rest); if (e < 0.1) { frame(g, warp, M.bend); corners(g, warp, t, fear); }
    else for (const [i, h] of W.shards.entries()) {
      const k = outBack(clamp((e - h.th) * 5)), z = 1 + (e >= 1 ? 0.5 * Math.sin(t * 0.9 + i * 2) : 0); g.save(); g.translate(h.cx + h.x * k * (1 + z * 0.4), h.cy + low + h.y * k + Math.sin(t * 1.2 + i) * 4 * k); g.rotate(h.r * k * z); g.translate(-h.cx, -h.cy); W.bits[i].draw(g); if (i === 0 || i === 2) at(g, (i - 1) * 212, -335, 0, 1, () => angel(g, i - 1, t, 1)); g.restore();
    }
    lamp(g, e < 0.1 ? warp : bower(t, 0, hy + 20, low), t, e, on, calm); g.restore(); if (out) bust();
    if (blow > 0.02 && jig) for (let i = 0; i < 5; i++) { const u = 1 - s.hurt, a = -2.6 + i * 0.52, v = 200 + 130 * Math.abs(F.hash(i)); at(g, hx + Math.cos(a) * (60 + v * u), hy + Math.sin(a) * (60 + v * u) + 260 * u * u, i + t * 9, 1.1 - u * 0.5, () => W.chips[i % 2].draw(g)); }
    M.post = post(e, warp, fit, t, low); if (p.over < 0.5) freeArm(g, t, s, p);
    g.restore();
  }
  /* the outer edge of the frame on our right, where she holds on to it: x, y, turn. Once it is broken it is the edge of the piece that hangs there */
  function post(e, warp, fit, t, low) {
    const y = -176 - low, a = [0, 0], b = [0, 0]; if (e < 0.1) { warp(OUT.r + 4, y, a); warp(OUT.r + 4, y + 40, b); return [a[0] * fit, a[1], Math.atan2(a[0] - b[0], b[1] - a[1])]; }
    const h = W.shards[6], k = outBack(clamp((e - h.th) * 5)), z = 1 + (e >= 1 ? 0.5 * Math.sin(t * 0.9 + 12) : 0), r = h.r * k * z, x0 = OUT.r + 4 - h.cx, y0 = -128 - h.cy; return [(h.cx + h.x * k * (1 + z * 0.4) + x0 * Math.cos(r) - y0 * Math.sin(r)) * fit, h.cy + low + h.y * k + Math.sin(t * 1.2 + 6) * 4 * k + x0 * Math.sin(r) + y0 * Math.cos(r), r];
  }
  /* somebody with a lantern goes up the mountain behind her. He gets to the top, and then he is at the bottom again */
  function wanderer(g, t) {
    const u = (t * 0.022 + 0.34) % 1, k = u * (PATH.length - 1), j = Math.min(PATH.length - 2, Math.floor(k)), f = k - j, a = PATH[j], b = PATH[j + 1], z = lerp(1.05, 0.62, u) * Math.min(1, u * 30, (1 - u) * 20), d = Math.sign(b[0] - a[0]), h = Math.sin(t * 6) * 1.6; if (z < 0.05) return;
    at(g, lerp(a[0], b[0], f), lerp(a[1], b[1], f), 0, d * z, () => { line(g, [[-1, -7, 3.4], [-2 - h, 1, 2.8]], C.ink); line(g, [[1, -7, 3.4], [2 + h, 1, 2.8]], C.ink); line(g, [[0, -18, 6.4], [0, -6, 8.4]], C.ink); dot(g, 0, -22, 4.4, 4.8, C.ink); line(g, [[-5, -25, 3], [6, -25, 3]], C.ink); line(g, [[1, -15, 2.4], [8, -12, 2]], C.ink); dot(g, 10, -8, 7.4, 7.4, C.ink); dot(g, 10, -8, 5.8, 5.8, C.accent); dot(g, 10, -8, 2.8, 2.8, C.pale); }, z);
  }
  /* she never frowns. the weather in the picture does it for her: black clouds shut from both sides */
  function storm(g, k, mt, calm) {
    for (const [i, d] of [[0, -1], [1, 1]]) at(g, d * 250 * (1 - k), -60 * (1 - k), 0, 1, () => W.cloud[i].fill(g, C.ink));
    const n = (mt - 0.2) / 1.2; if (k > 0.8 && !calm && n >= 0 && n % 1 < 0.3) F.bolt(g, -146, -322, -176, -232, 0.7, { hot: C.pale, core: C.pale, ink: C.ink });          // now and then it strikes the mountain
  }
  /* the parts that no longer agree on a face */
  function overlay(g, t, p, ctx) {
    const u = Math.sin(t * 1.7) * 3, w = { open: 1.1 * (1 - ctx.shut), iris: 0.75, look: p.cross > 0.01 ? { x: lerp(ctx.eye.x, 1, p.cross), y: lerp(ctx.eye.y, 0.5, p.cross) } : ctx.eye };
    at(g, -46, -14 - u, -0.14, 1.12, () => stare(g, 0, 0, 1, w, { lid: C.accent, iris: C.hot }));
    at(g, -2, -8 - u * 0.7, 0, 1.12, () => { M.profile.draw(g, C.pale, C.ink); dot(g, -33, 46, 4.4, 3, C.ink, 0.5); });       // seen from the side, whichever way she looks
    if (p.off >= 0.01) smirk(g, p, ctx.grinNow, t, { hot: C.hot, teeth: C.pale, ink: C.ink }); else at(g, p.slide[0] - 7 * p.slit, 68 - u + p.slide[1] - 11 * p.slit, -0.05 + p.slide[2], 1, () => grin(g, { ...ctx.grinNow, w: ctx.grinNow.w * 1.06, open: Math.max(20, ctx.grinNow.open * 1.15), lift: ctx.grinNow.lift * 1.12 }, t, { hot: C.hot, teeth: C.pale, ink: C.ink, to: 0.05 }));
    bead(g, t, p, 68, -40); at(g, 34, -88, 0.3 + Math.sin(t * 2) * 0.05, 1, () => { M.tag.draw(g, C.accent, C.ink); say(g, ctx.tag[0], 0, 0, ctx.tag[1] + 1, -0.03, C.ink, 'Thick'); });
  }

  /* the back of a hand: the lines between the fingers run on into it and thin out, as sinews do. (F.hand stops them at the knuckles) */
  const ROOTS = [[-20, -57, 17], [-7, -61, 17.5], [8, -59, 16.5], [20.5, -51, 14]];
  function sinews(g, p, slim, ink) {
    const side = (i, d, l) => { const [x, y, w] = ROOTS[i], a = (p.lean || 0) + (p.spread || 0) * (i - 1.4) * 0.21, c = Math.cos(a), e = Math.sin(a), h = w * slim * 0.52 * d; return [x + e * l + c * h, y - c * l + e * h]; };       // l: so far up the finger
    for (let i = 0; i < 3; i++) { const a = side(i, 1, 13), b = side(i, 1, -3), q = side(i + 1, -1, -3); line(g, [[a[0], a[1], 2.8], [b[0], b[1], 3.8], [(b[0] + q[0]) / 2, Math.max(b[1], q[1]) + 22, 0.8]], ink); }
  }
  /* the free arm: sleeve, wrist, and whatever the hand is up to */
  function freeArm(g, t, s, p) {
    const [x, y] = p.hand, z = p.zoom, tap = p.tap > 0.02 && s.mood === 'idle' ? p.tap * Math.max(0, Math.sin(t * 2.1)) * 0.12 : 0, f = tap ? F.mix(p.fingers, { curl: p.fingers.curl.map((v, i) => v + (i === 0 ? tap : 0)) }, 1) : p.fingers;
    let hx = x, hy = y, ha = p.wrist;          // where the sleeve ends, and which way the hand goes on from there
    // round something: the grip is at gx, gy, turned by rot (sx, sy: mirrored), and its wrist goes from where the empty hand had it to w. The sleeve follows
    const round = (grip, gx, gy, rot, sx, sy, w, k, o, thing) => {
      const c = Math.cos(rot), d = Math.sin(rot), a = lerp(((x - gx) * c + (y - gy) * d) / sx, w[0], k), b = lerp(((y - gy) * c - (x - gx) * d) / sy, w[1], k); hx = gx + a * sx * c - b * sy * d; hy = gy + a * sx * d + b * sy * c; ha = Math.atan2(gx - hx, hy - gy); const m = 1 + 15 / Math.hypot(a, b);          // m: the wrist goes on into the cuff
      at(g, gx, gy, rot, sx, () => grip(g, LILY, { slim: 0.84, wrist: [a * m, b * m], ...o }, thing), sy);
    };
    const up = (l) => [x + Math.sin(p.wrist) * l, y - Math.cos(p.wrist) * l], c0 = Math.cos(p.wrist);
    if (p.sign > 0.3) {          // from below: four fingers over the lower edge on our side, the thumb is on hers
      const k = smooth(0.1, 0.8, p.sign), a = p.wrist - 0.03 - (1 - k) * 0.5, [ox, oy] = up(40 * z);
      round(F.hold.wrap, ox - Math.sin(a) * 9 * k, oy + Math.cos(a) * 9 * k, a - Math.PI / 2, z, -z, [-61, 9], smooth(0.3, 0.7, p.sign), { long: 1.16 }, () => at(g, 0, 0, -Math.PI / 2, k / z, () => { g.translate(0, -9); plaque(g); }, -(0.4 + 0.6 * k) / z));
    } else if (p.load > 0.3) {          // a fist, the way one holds what one is going to hit with: the brush comes out below the little finger and its end above the thumb
      const over = p.over > 0.5, k = 1.12 * smooth(0.1, 0.7, p.load), rot = over && STROKE.an !== null ? STROKE.an : p.wrist + p.aim + Math.PI, c = Math.cos(rot), d = Math.sin(rot), [gx, gy] = M.fist = up(34 * z), ex = p.elbow[0] - gx, ey = p.elbow[1] - gy, u = clamp(Math.atan2(ex * c + ey * d, ey * c - ex * d), 0.45, 1.5);
      M.aim = p.wrist + p.aim + Math.PI; M.zoom = z;
      round(F.hold.shaft, gx, gy, rot, z, z, [72 * Math.sin(u), 72 * Math.cos(u)], smooth(0.3, 0.7, p.load), { r: 6 * k / z }, () => { at(g, 0, 0, Math.PI, k / z, () => M.stick.draw(g, C.deep, C.ink), (over ? 0.9 : k) / z); if (!over || STROKE.an === null) at(g, 0, 0, Math.PI, k / z, () => tuft(g)); });          // while she leans over the page the end of it is short, or it would be in her eye
      if (p.load > 0.5 && !over) for (let i = 0; i < 2; i++) { const q = (t * 1.2 + i * 0.5) % 1; F.drop(g, gx - d * 178, gy + c * 178 + q * q * 190, 7 * Math.min(1, q * 5), Math.PI / 2, RED, C.ink); }
    } else if (p.cling > 0.6) round(F.hold.wrap, M.post[0], M.post[1], M.post[2], -z, z, [-46, 54], smooth(0.6, 0.95, p.cling), {});          // round the frame, from outside: her fingers on the gold, the thumb behind it
    // the hand on our right: from behind its thumb is on our right, with the palm to us it is on our left. m: mirrored or not
    else { const m = p.back > 0.5 ? -1 : 1; at(g, x, y, p.wrist, m * z, () => F.hand(g, f, LILY, { long: 1.3, slim: 0.8, back: p.back > 0.5, under: p.back > 0.5, shade: c0 > 0.35 && p.back < 0.5 }), z); if (p.back > 0.5) at(g, x, y, p.wrist, -z, () => sinews(g, f, 0.8, C.ink), z); }
    const c = Math.cos(ha), d = Math.sin(ha), n = z / 1.14; tube(g, [[p.elbow[0] + lerp(130, 200, p.low), p.elbow[1] + lerp(210, 26, p.low), 104 * n], [p.elbow[0] + lerp(30, 50, p.low), p.elbow[1] + lerp(70, 4, p.low), 96 * n], [p.elbow[0], p.elbow[1], 92 * n], [lerp(p.elbow[0], hx, 0.5) + 6, lerp(p.elbow[1], hy, 0.5) + 2, 81 * n], [hx - d * 22 * n, hy + c * 22 * n, 64 * n]], C.hot, { w: [2.4, 8], round: 1, blunt: 0.12, ink: C.ink, per: [26, 9, 13, 12], inside: (q, u, N) => { velvet(q, u, N, 0.16); } });
    cuff(g, hx - d * 14 * n, hy + c * 14 * n, ha, 37 * n);
  }
  function plaque(g) {
    M.plaque.draw(g, C.accent, C.ink); M.plaqueIn.fill(g, C.ink); for (const [x, y] of [[-63, -136], [63, -136], [-63, -7], [63, -7]]) { dot(g, x, y, 5, 5, C.ink); dot(g, x - 1, y - 1, 2.4, 2.4, C.pale); }
    say(g, 'DO NOT', 0, -104, 28, -0.02, C.accent, 'Thick'); say(g, 'TOUCH', 0, -70, 32, 0.02, C.pale, 'Thick');
  }
  /* a stiff gold band across a sleeve's end */
  function cuff(g, x, y, a, w) {
    at(g, x, y, a, 1, () => { for (const [e, col] of [[4, C.ink], [0, C.accent]]) { g.beginPath(); g.moveTo(-w - e, -6 - e); g.quadraticCurveTo(0, -15 - e, w + e, -6 - e); g.lineTo(w + 1 + e, 11 + e); g.quadraticCurveTo(0, 2 + e, -w - 1 - e, 11 + e); g.closePath(); g.fillStyle = col; g.fill(); } for (let i = -3; i < 4; i++) dot(g, i * 9.4, -3.4 + Math.abs(i) * 1.2, 2.2, 3, C.ink); });
  }
  function bigBrush(g, t) { M.stick.draw(g, C.deep, C.ink); tuft(g); }
  function tuft(g) { M.ferrule.draw(g, C.accent, C.ink); M.ferLn.fill(g, C.ink); M.hairs.draw(g, RED, C.ink); M.hairsHi.fill(g, C.pale); }

  function bossHand(g, t, s) {
    s = leaving(s, t);
    const p = M.pose(s, t), q = beside(84, -2, 70, 3), tap = (i) => { const k = ((t * 0.9) % 3.7) * 3 - i * 0.5; return p.tap > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) * 0.8 : 0; }, e = s.enraged;
    g.save(); if (p.sink) g.translate(-p.sink * 0.5, p.sink * 0.2);
    const skin = LILY;
    drape(g, q.x, q.y, skin, {
      s: 1.06, tap, lift: s.lift, press: p.grip + s.hurt * 2, palm: M.palm, palmSh: M.palmSh, far: 0.68, sunk: p.sink * 0.2, fingers: [[-46, -30, 34, -16, 17], [-20, -34, 46, -7, 18.5], [8, -32, 45, 3, 18.5], [34, -24, 32, 15, 17]],
      arm: () => { tube(g, [...(Stage.view.side ? [[-430, 88, 124]] : []), [-250, 16, 118], [-170, -18, 104], [-100, -36, 76]], C.hot, { w: [2.4, 8], shade: 1.2, blunt: 0.2, ink: C.ink, inside: (c, u, N) => { velvet(c, u, N, 0.12); } }); cuff(g, -98, -36, -1.5, 36); },
      nail: (c, i, f) => { const l = f.w * 1.15; c.beginPath(); c.moveTo(-f.w * 0.32, -f.w * 0.2); c.quadraticCurveTo(0, -f.w * 0.5, f.w * 0.32, -f.w * 0.2); c.quadraticCurveTo(f.w * 0.36, l * 0.5, 0, l); c.quadraticCurveTo(-f.w * 0.36, l * 0.5, -f.w * 0.32, -f.w * 0.2); c.closePath(); c.fillStyle = skin.nail; c.fill(); c.lineWidth = 2.4; c.strokeStyle = C.ink; c.stroke(); dot(c, -f.w * 0.1, l * 0.12, 1.3, 3.4, C.pale, 0.1); },
    });
    if (p.over >= 0.5) { const up = smooth(0, 1, s.lift); if (up < 0.98 || p.tap < 0.5) { const w = p.tap > 0.5 ? up : 0; g.save(); if (w) g.translate(w * 260, w * 80); F.sill(g, () => freeArm(g, t, s, p), { x: 0, y: p.sink * 0.2 + w * 80, rot: 0, s: 1 }); g.restore(); } }
    g.restore();
  }

  /* the picture finds its sitter: the frame comes down on her while she is still made of ink */
  function morphBeat(g, t, p) {
    const u = (p - 0.246) / 0.024; if (u < 0 || p > 0.415) return;
    const k = (p - 0.27) / 0.1, y = u < 1 ? -460 * (1 - u * u) : -13 * Math.exp(-k * 5) * Math.abs(Math.cos(k * 16)), tilt = u < 1 ? 0.12 * (1 - u) : 0.05 * Math.exp(-k * 5) * Math.sin(k * 20), low = sag();
    g.save(); g.translate(0, y - 180); g.rotate(tilt); g.translate(0, 180); const lay = bower(0, 0, 0, low); frame(g, lay); corners(g, lay, t, 1); g.restore();
    if (u >= 1 && k < 0.6 && !Stage.calm) for (let i = 0; i < 14; i++) { const a = Math.PI * (1.02 + 0.96 * i / 13), r0 = 250 + 260 * k, r1 = r0 + 90 * (1 - k); line(g, [[Math.cos(a) * r0, 10 + Math.sin(a) * r0 * 0.9, 0.6], [Math.cos(a) * (r0 + r1) / 2, 10 + Math.sin(a) * (r0 + r1) * 0.45, 9 * (0.6 - k)], [Math.cos(a) * r1, 10 + Math.sin(a) * r1 * 0.9, 0.5]], C.accent); }
  }

  /* ================================================================ STROKE  (page space)
     telegraph: a wet O round the X she means, and the brush goes on painting it.
     attack: seconds from the start of the attack mood. The brush is as long as it has to be. */
  const STROKE = { dur: 1.25, leaves: 0.29, lands: 0.37, step: 0.16, hold: 0.2, an: null };          // an: how the long brush lies just now, so that the fist it comes out of can lie the same way. null: there is no long brush
  function loop(g, x, y, r, from, to, w, color, sd) {
    const n = Math.max(3, Math.ceil((to - from) * 5.4)), q = [];
    for (let i = 0; i <= n; i++) { const a = lerp(from, to, i / n); q.push([x + Math.cos(a) * r, y + Math.sin(a) * r, w * (0.9 + 0.16 * Math.sin(a * 2 + sd)) * (i === 0 ? 0.3 : i === n ? 0.75 : 1)]); }
    line(g, q, color);
  }
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1;
    a.cells.forEach((c, i) => {
      const z = c.size, r = z * 0.44, w = z * 0.105, a1 = -0.7 + (Stage.calm ? 0 : t * (near ? 2.6 : 1.3) + i * 1.9);
      loop(g, c.x, c.y, r, a1 - TAU * 0.97, a1, w + z * 0.055, C.ink, i); loop(g, c.x, c.y, r, a1 - TAU * 0.97, a1, w, C.hot, i);
      at(g, c.x + Math.cos(a1) * r, c.y + Math.sin(a1) * r, 0.62 + 0.2 * Math.cos(a1), z / 88 * 0.46, () => { g.scale(1, -1); g.translate(0, 156); bigBrush(g, t); });
    });
  }
  const spatters = new Map();
  const blob = (sd, n = 10) => { const k = sd + ':' + n; let b = spatters.get(k); if (!b) { if (spatters.size > 24) spatters.clear(); const keep = [splat(50, sd, n), splat(50, sd + 40, n)]; b = keep.map((q) => blot(q, { rough: 1, seed: 66000 + sd % 900 })); spatters.set(k, b); } return b; };
  const attack = {
    dur: STROKE.dur, hit: (STROKE.lands + STROKE.step + 0.03) / STROKE.dur,
    draw(g, p, a) {
      const T = STROKE, t = p * T.dur, cells = a.cells.slice().sort((x, y) => x.y - y.y || x.x - y.x), n = cells.length; if (!n) return;
      STROKE.an = null; const land = (i) => T.lands + (n > 1 ? T.step * Math.min(1, 2 / n) * i : 0), end = land(n - 1) + T.hold, calm = Stage.calm, fist = M.fist || [74, -58], pg = (x, y) => { const q = Stage.sceneToScreen(x, y); return Stage.screenToPage(q.x, q.y); }, H = pg(fist[0], fist[1]);
      if (t < T.lands) { const k = clamp(t / T.leaves); cells.forEach((c, i) => { const r = c.size * lerp(0.9, 0.44, k * k), q = t * 9 + i * 2; loop(g, c.x, c.y, r, q, q + 5.9, c.size * 0.16, C.ink, i); loop(g, c.x, c.y, r, q, q + 5.9, c.size * 0.105, C.hot, i); }); }
      if (t < T.leaves) return;
      // where the bristles are now
      const start = { x: 210, y: -Stage.view.pageH / 2 - 190 }; let tip, press = 0, seg = 0, back = 0;
      if (t < T.lands) { const k = (t - T.leaves) / (T.lands - T.leaves), e = k * k; tip = { x: lerp(start.x, cells[0].x, e), y: lerp(start.y, cells[0].y, e) }; }
      else if (t < end) {
        seg = 0; while (seg < n - 1 && t > land(seg) + 0.08) seg++;
        const c = cells[seg], b = cells[Math.max(0, seg - 1)], k = seg ? clamp((t - land(seg - 1) - 0.08) / (land(seg) - land(seg - 1) - 0.08)) : 1, e = k * k; tip = { x: lerp(b.x, c.x, e) + (seg % 2 ? 1 : -1) * Math.sin(e * Math.PI) * 26, y: lerp(b.y, c.y, e) }; press = 1;
        if (k >= 1 && !calm) { const w = (t - land(seg)) * 34; tip.x += Math.cos(w) * c.size * 0.2 * Math.min(1, (t - land(seg)) * 9); tip.y += Math.sin(w) * c.size * 0.2 * Math.min(1, (t - land(seg)) * 9); }
      } else { const k = clamp((t - end) / 0.16), c = cells[n - 1]; const a0 = M.aim || 0, e0 = pg(fist[0] - Math.sin(a0) * 178, fist[1] + Math.cos(a0) * 178); back = k * k; tip = { x: lerp(c.x, e0.x, back), y: lerp(c.y, e0.y, back) }; if (k >= 1) tip = null; }          // it draws in again until it is as long as it was, and stays in her fist
      // paint already on the page
      const die = (i) => clamp((t - end - i * 0.05) / 0.42);
      for (let i = 1; i < n; i++) {                                  // the drag from one square to the next
        const b = cells[i - 1], c = cells[i], u0 = land(i - 1) + 0.08, k = clamp((t - u0) / (land(i) - u0)), z = 1 - outCubic(clamp((t - land(i) - 0.1) / 0.2)); if (k <= 0 || z <= 0.02) continue; const e = k * k, s = i % 2 ? 1 : -1, w = c.size * 0.34 * z, q = [];
        for (let j = 0; j <= 8; j++) { const f = e * j / 8; q.push([lerp(b.x, c.x, f) + s * Math.sin(f * Math.PI) * 26, lerp(b.y, c.y, f), w * (0.75 + 0.3 * Math.sin(j * 1.3))]); }
        line(g, q.map((v) => [v[0], v[1], v[2] + 9]), C.ink); line(g, q, RED); line(g, q.map((v) => [v[0] - w * 0.2, v[1], v[2] * 0.14]), C.pale);
      }
      cells.forEach((c, i) => {
        const u = t - land(i); if (u < 0) return;
        const z = c.size / 50, d = die(i), pop = u < 0.05 ? lerp(0.45, 1.32, u / 0.05) : lerp(1.18, 1, clamp((u - 0.05) / 0.14)), sd = (a.seed * 7 + i * 13) % 400, b = blob(sd), k = 0.74 * z * pop * (1 - inCubic(d));
        if (u < 0.22 && !calm) for (let j = 0; j < 13; j++) { const h = F.hash(sd + j), q = j / 13 * TAU + h * 0.3, r0 = c.size * (0.5 + u * (5 + 2 * h)); F.drop(g, c.x + Math.cos(q) * r0, c.y + Math.sin(q) * r0 + u * u * 300, (5 + 5 * Math.abs(h)) * (1 - u * 4), q, j % 4 === 3 ? '#1729b4' : RED, C.ink); }
        if (k > 0.03) {
          // it runs: drips first, then the splash follows them down and is gone
          for (let j = 0; j < 4; j++) { const x = c.x + (j - 1.5) * c.size * 0.2 * (1 - d * 0.6), l = c.size * (0.34 + 0.2 * F.hash(sd + j * 5)) * clamp(u * 5) * (1 - d * d), y = c.y + c.size * 0.22; if (l < 2) continue; line(g, [[x, y, 13 * z * 0.6 + 6], [x, y + l, 8 * z * 0.6 + 6]], C.ink); dot(g, x, y + l, 6 * z * 0.6 + 3, 8 * z * 0.6 + 3, C.ink); line(g, [[x, y, 13 * z * 0.6], [x, y + l, 8 * z * 0.6]], RED); dot(g, x, y + l, 6 * z * 0.6, 8 * z * 0.6, RED); }
          at(g, c.x, c.y + d * d * c.size * 0.12, i, k * 1.12, () => b[0].fill(g, C.ink)); at(g, c.x, c.y + d * d * c.size * 0.12, i, k, () => b[0].fill(g, RED));
          if (d < 0.5) line(g, [3.3, 3.9, 4.5].map((q, j) => [c.x + Math.cos(q) * c.size * 0.27, c.y + Math.sin(q) * c.size * 0.27, j === 1 ? c.size * 0.1 * (1 - d * 2) : 0.8]), C.pale);
        }
      });
      if (!tip) return;
      // the brush, from her hand to the paper
      let from; if (t < T.lands) { const k = (t - T.leaves) / (T.lands - T.leaves); from = { x: tip.x + lerp(130, H.x - cells[0].x, k), y: tip.y - lerp(330, Math.max(120, cells[0].y - H.y), k) }; const c = Stage.pageToScene(cells[0].x, cells[0].y); T.an = Math.atan2(c.y - fist[1], c.x - fist[0]) - Math.PI / 2; }
      else { const c = Stage.pageToScene(tip.x, tip.y), l = 30 * (M.zoom || 1); T.an = Math.atan2(c.y - fist[1], c.x - fist[0]) - Math.PI / 2; from = pg(fist[0] - Math.sin(T.an) * l, fist[1] + Math.cos(T.an) * l); }          // it comes out of the fist below the little finger
      const dx = tip.x - from.x, dy = tip.y - from.y, L = Math.max(120, Math.hypot(dx, dy)), an = Math.atan2(dy, dx) - Math.PI / 2, W = (1.25 + 0.0009 * L) * (1 - 0.4 * back);
      if (t < T.lands && !calm) for (let i = -2; i <= 2; i++) { const o = i * 30, c = Math.cos(an), s = Math.sin(an); line(g, [[tip.x + c * o + s * 330, tip.y + s * o - c * 330, 0.5], [tip.x + c * o + s * 170, tip.y + s * o - c * 170, 7], [tip.x + c * o + s * 40, tip.y + s * o - c * 40, 0.5]], C.ink); }
      at(g, tip.x, tip.y, an, 1, () => {                              // local: 0,0 the tip, y up the handle is negative
        line(g, [[0, -L, 11], [0, -L * 0.55, 21 * W], [0, -118 * W, 15 * W]], C.ink); line(g, [[0, -L, 6], [0, -L * 0.55, 14.5 * W], [0, -118 * W, 9.5 * W]], C.deep); line(g, [[-2, -L * 0.9, 0.6], [-3.4 * W, -L * 0.55, 3.4], [-2, -130 * W, 0.6]], C.pale);
        at(g, 0, 0, 0, W, () => {
          const f = (e, col) => { g.beginPath(); g.moveTo(-12 - e, -124 - e); g.lineTo(12 + e, -124 - e); g.lineTo(19 + e, -72 + e); g.lineTo(-19 - e, -72 + e); g.closePath(); g.fillStyle = col; g.fill(); }; f(3.4, C.ink); f(0, C.accent); line(g, [[-15, -108, 3], [0, -106, 3.4], [15, -109, 3]], C.ink); line(g, [[-16, -92, 3], [0, -90, 3.4], [16, -93, 3]], C.ink);
          const sp = press * 13, h = (e, col) => { g.beginPath(); g.moveTo(-19 - e, -76); g.bezierCurveTo(-32 - e - sp, -50, -26 - e - sp, -16, -press * 16 - e, 7 + e); g.quadraticCurveTo(press * 3, 1 + e, press * 18 + e, 9 + e); g.bezierCurveTo(26 + e + sp, -16, 32 + e + sp, -50, 19 + e, -76); g.closePath(); g.fillStyle = col; g.fill(); };
          h(3.8, C.ink); h(0, RED); line(g, [[-13, -66, 0.6], [-20 - sp * 0.6, -40, 5], [-12 - sp * 0.5, -14, 0.8]], C.pale);
        });
      });
    },
  };

  /* ================================================================ */
  function build() {
    L = {}; buildRoom(); buildDot(); buildGallery(); buildMona(); for (const k in L) if (k !== 'night' && k !== 'tint' && k !== 'loud') L[k].paint();
    const late = [...D.late, ...W.late, ...M.late]; [...W.sprites, ...D.sprites, ...M.sprites].forEach((s) => { if (!late.includes(s)) s.bake(); });
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...W.sprites, ...D.sprites, ...M.sprites].forEach((s) => s.free()); R = D = W = M = L = null; }
  BT.Scenes = BT.Scenes || {};
  BT.Scenes.art = { moods: ['crossed'], palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat };
})(window.BT = window.BT || {});

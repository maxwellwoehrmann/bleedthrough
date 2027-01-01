/* TIC TAC GO: Physics. Newt, who hangs from the ceiling because nobody has told him why not,
   and Sir Isaac Newton, who will tell you, and write you a ticket.

     CLOCK    one clock for the whole room, so that he can stop it
     LAB      the classroom
     NEWT     poses, then parts, then draw. He is drawn the right way up and turned over
     ORCHARD  the world: a sky and a horizon
     NEWTON   poses, then parts, then draw
     APPLE    telegraph and attack, in page space
   The echo: an apple and somebody who holds it, a round lens, a plaster on the forehead, and hanging upside down. Newton does the first three.
   In phase two he does the fourth. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, rnd, noise1, seed, merge, form, blot, brush, feather, hatch, bristles } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner, sill } = F, Stage = BT.Stage;

  const C = { ink: '#0f0d1c', deep: '#3a2c9e', hot: '#e5261f', accent: '#7fe0b5', pale: '#f1efe6' };
  const NEG = { skin: C.hot, apple: C.accent, wig: C.ink, curl: C.deep };          // phase two is the negative: what was mint is red, what was red is mint, what was white is black
  const LEFT = 2.35;                                                  // Newton is lit from the right: contours swell to the lower left
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const num = (v) => v.toFixed(1);
  /* the points of a shape string, scaled, turned and moved */
  function put(str, x, y, sx, sy = sx, rot = 0) {
    const c = Math.cos(rot), d = Math.sin(rot), k = Math.min(Math.abs(sx), Math.abs(sy));
    return str.trim().split(/\s+/).map((q) => { const a = q.replace('!', '').split(',').map(Number), u = a[0] * sx, v = a[1] * sy; return `${num(x + u * c - v * d)},${num(y + u * d + v * c)}${a.length > 2 ? ',' + num(a[2] * k) : ''}${q.endsWith('!') ? '!' : ''}`; }).join(' ');
  }
  const sparse = (s, n = 3) => { s.part = true; return new BT.Ink.Shape(() => s.v.map((polys) => polys.map((q) => { const m = q.length / 2, h = m >> 1, o = []; for (let i = 0; i < m; i++) if (i % n === 0 || i === h - 1 || i === h || i === m - 1) o.push(q[i * 2], q[i * 2 + 1]); return new Float32Array(o); }))); };       // a hair that moves needs a third of its points
  const write = (g, str, x, y, size, color, turn = 0, font = 'Hand') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  /* force()(mood seconds, s): how hard the blow was, 0 a scratch .. 1. s.hurt falls by itself, so its top is remembered until the next one */
  function force() { let top = 0, last = 9; return (mt, s) => { if (mt < last) top = 0; last = mt; top = Math.max(top, s.hurt); return clamp((top - 0.35) / 0.6); }; }
  const kidHit = force(), lawHit = force();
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
  const leaving = once(1.25);

  /* ================================================================ MOVING
     A pose says where everything belongs, WAY says how it gets there: [seconds it waits, how hard it is pulled, how soon it is quiet again (1: no
     overshoot), how far it goes the wrong way first]. Every part travels by itself: eyes, head, elbow, hand, wrist, and what hangs on something
     last. The pose may go on moving meanwhile, so keyframes stay where they were put, and nothing pops. 'cut' is for what is there or not there */
  const WAY = {
    eyes: [0, 44, 0.9, 0], face: [0.03, 30, 0.6, 0], head: [0.035, 20, 0.48, 0.4], elbow: [0.015, 20, 0.6, 0.35], hand: [0.05, 19, 0.5, 0.55], wrist: [0.085, 21, 0.36, 0.6],
    fingers: [0.06, 28, 0.62, 0], loose: [0.09, 13, 0.26, 0.4], soft: [0, 17, 1, 0], far: [0, 30, 1, 0], cut: [0.03],
  };
  const flat = (a, out = []) => { if (typeof a === 'number') out.push(a); else for (const k in a) flat(a[k], out); return out; };
  const fold = (a, v, q = { i: 0 }) => { if (typeof a === 'number') return v[q.i++]; if (Array.isArray(a)) return a.map((b) => fold(b, v, q)); const o = {}; for (const k in a) o[k] = fold(a[k], v, q); return o; };
  /* one step of a spring that wants to be at 0, worked out exactly, so it does not matter how long the step is: [x from x, x from v, v from x, v from v] */
  function spring(w, z, dt) { const a = z * w, d = w * Math.sqrt(1 - Math.min(0.9999, z * z)), e = Math.exp(-a * dt), c = Math.cos(d * dt), s = Math.sin(d * dt) / d; return [e * (c + a * s), e * s, -e * w * w * s, e * (c - a * s)]; }
  /* base: a complete pose. poses: {mood: what differs, or (seconds in it, t, s) => what differs}. part: which WAY each key goes. tempo: {mood: [faster, wind back, quiet, {key: [faster, quiet]}]}.
     returns pose(s, t, mood?, seconds?). Asked at some other time than the last one (somebody takes a picture for the yearbook), it answers without losing its place */
  function mover(base, poses, part, tempo = {}) {
    const keys = Object.keys(base), off = {}, vel = {}, free = {}; let now = null, hold = null, mood = null, since = 0, was = 0, last = 0, stray = -1, side = 0;
    const want = (m, mt, t, s) => { const p = poses[m]; return F.mix(base, typeof p === 'function' ? p(mt, t, s) : p, 1); };
    function pose(s, t, m = s.mood, mt = s.moodT) {
      if (!poses[m]) m = 'idle'; if (now && t === last && m === mood && mt === was && side === s.enraged > 0.5) return now; side = s.enraged > 0.5;
      const goal = want(m, mt, t, s);
      if (now && t < last - 1e-4) { const again = stray >= 0 && t > stray && t - stray < 0.4; stray = t; pose.clock++; if (!again) return goal; now = null; } if (stray >= 0) pose.clock++; stray = -1;
      const fresh = m !== mood || mt < was - 1e-4, dt = now ? Math.min(4, !fresh ? Math.max(t - last, mt - was) : t > last && t - last < 0.1 ? Math.min(mt, t - last) : mt) : 0; if (!now) { now = goal; mood = m; was = mt; last = t; since = 9; for (const k of keys) { off[k] = flat(goal[k]).fill(0); vel[k] = off[k].slice(); free[k] = 1; } return now; }      // (a small act that ends in the middle of a mood hands over to it: then one frame has gone by, not the whole age of the mood)
      if (fresh) { pose.from = mood; hold = now; since = 0; for (const k of keys) free[k] = 0; } mood = m; was = mt; last = t; since += dt; pose.clock += dt; const [fast0, wind, quiet0, own] = tempo[m] || [1, 1, 1], out = {}; pose.mood = m; pose.since = since;
      for (const k of keys) {
        const [wait0, pull, z0, back] = WAY[part[k] || 'head'], mine = own && own[k], fast = fast0 * (mine ? mine[0] : 1), quiet = quiet0 * (mine ? mine[1] : 1), wait = wait0 / fast; if (!pull) { out[k] = since >= wait || !hold ? goal[k] : hold[k]; continue; }
        if (since < wait) { out[k] = hold[k]; continue; }
        const g = flat(goal[k]), x = off[k], v = vel[k], two = g.length === 2, w0 = pull * fast; let step = dt; if (!free[k]) { const h = flat(hold[k]); for (let i = 0; i < g.length; i++) { x[i] = h[i] - g[i]; v[i] = x[i] * back * wind * w0; } free[k] = 1; step = since - wait; }
        let q = null; for (let i = 0; i < g.length; i++) { if (x[i] === 0 && v[i] === 0) continue; if (!q || two) q = spring(two ? w0 * (i ? 1.16 : 0.86) : w0, Math.min(1, z0 * quiet), step); const a = x[i], b = v[i]; x[i] = a * q[0] + b * q[1]; v[i] = a * q[2] + b * q[3]; if (Math.abs(x[i]) < 1e-4 && Math.abs(v[i]) < 1e-3) x[i] = v[i] = 0; g[i] += x[i]; }      // sideways and up arrive at different times: a hand moves in an arc
        out[k] = fold(goal[k], g);
      }
      return (now = out);
    }
    pose.since = 9; pose.clock = 0; pose.mood = 'idle'; pose.from = 'idle'; return pose;                    // clock: for springs that are not part of the pose. Whoever takes a picture of the second second finds them where they are by then
  }
  /* something that hangs on something else and is always late: (t, where the other one is) -> where this one is */
  function late(pull, quiet) { let x = null, v = 0, last = 0; const f = (t, to) => { const dt = t - last; last = t; if (x === null || dt < 0 || dt > 0.3) { x = to; v = 0; } else if (dt > 0) { const [a, b, c, d] = spring(pull, quiet, dt), o = x - to; x = to + o * a + v * b; v = o * c + v * d; } return x; }; f.kick = (n) => { v += n; }; return f; }
  let R = null, K = null, W = null, N = null, L = null, A = null, inWorld = false;       // lab, kid, world, Newton, layers, the apple

  /* ================================================================ CLOCK
     Every nine seconds he stops it. The pendulum, the orbit, the apple: everything hangs where it was and only his eye goes on. */
  const held = late(16, 1), stare = (t, s) => clamp(held(t, s.mood !== 'idle' || s.calm || s.morph ? 0 : F.beat(t, 9.2, 3, 0.1, 0.06, 4.4)));       // whoever is hit in the middle of it lets go of it, in a tenth of a second and not in one picture
  const STARING = { windup: 1, attack: 1, roar: 1, rattled: 1, crossed: 1 };       // nobody blinks in these
  let clock = 0, seen = -9;
  function tick(t, s) {
    const d = t - seen; seen = t;
    if (d !== 0) clock = d > 0 && d < 0.4 ? clock + d * (1 - stare(t, s)) : t;
    return clock;
  }

  /* ================================================================ COLOUR
     The whole fight is ink on paper. Only apples begin to redden, all of them, when he has lost three quarters of his health (glow). Everything else, and he himself, waits for the last blow, and then all of it breaks out of his face at once.
     His skin comes last. Before that it is not the same person: when Newton goes home he leaves behind somebody who has got his colours back (flood: `home`, below), and is not red */
  const LOUD = { trim: C.deep, cloth: C.deep, apple: C.hot, shine: C.accent, plaster: C.accent, skin: C.hot };
  const ROOM = 0, CLOTH = 0, HAIR = 0, LEAF = 0, SKIN = 1, wet = { k: [0, 0], glow: 0, at: null };
  function seep(g, t, s) { const f = s.flood || 0; wet.k[0] = clamp((f - 0.36) / 0.46); wet.k[1] = clamp((f - 0.88) / 0.1); wet.glow = smooth(0.02, 0.16, f); wet.at = g.getTransform(); }
  function wave(g, i, pad) {
    const k = wet.k[i], r = (i ? lerp(10, 340, k) : lerp(60, 940, k * (0.45 + 0.55 * k))) + pad, n = 30; g.beginPath();
    for (let j = 0; j < n * 2; j++) { const q = j / (n * 2) * TAU, z = j % 2 ? 0.84 + 0.05 * F.hash(j * 7 + i) : 1 + 0.13 * F.hash(j * 13 + i * 5); g.lineTo(-6 + Math.cos(q) * r * z, -186 + Math.sin(q) * r * z * 0.9); } g.closePath();
  }
  /* paint(colour) in the old colour, in the new one, or half way from one to the other */
  function wash(g, i, old, now, paint) {
    const k = wet.k[i]; if (k <= 0 || k >= 1 || !wet.at) return paint(k >= 1 ? now : old);
    const m = g.getTransform(); paint(old); for (const [pad, c] of [[7, INK], [0, now]]) { g.save(); g.setTransform(wet.at); wave(g, i, pad); g.clip(); g.setTransform(m); paint(c); g.restore(); }
  }
  const tint = (i, old, now) => (wet.k[i] >= 0.5 ? now : old);         // for things too small to watch
  /* paint(colour): an apple, in paper, and as red as it is by now on top of that */
  const ripe = (g, paint) => { if (wet.glow < 1) paint(PAPER); if (wet.glow <= 0) return; g.save(); g.globalAlpha *= wet.glow; paint(LOUD.apple); g.restore(); };

  /* ================================================================ LAB
     Physics, after hours. He has come through the ceiling, and through the hole behind him comes all the light there is: three long shafts of it. What is outside them is dark, and there the room agrees with him: the sign, the poster and the chairs hang the way he does.
     A pendulum goes round behind his head. Now and then an apple lets go, and one in five of them has not heard about gravity.
       L.room   in ink      L.loud   in all of its colours.      The apples are holes in both of them: their colour lies underneath, and so it can change without a third picture */
  const ROOMS = { bare: { ink: INK, pale: PAPER, far: '#5a5148', dim: '#2c2622', light: PAPER, joint: INK, red: PAPER, sign: PAPER }, full: { ink: INK, pale: C.pale, far: '#3a2c9e', dim: '#211a58', light: C.accent, joint: '#4fa888', red: C.hot, sign: C.pale } };
  const say = (g, str, x, y, size, color, turn = 0, font = 'Thick') => write(g, str, x, y, size, color, turn, font);
  const cut = (g, fn) => { g.globalCompositeOperation = 'destination-out'; fn(); g.globalCompositeOperation = 'source-over'; };
  /* where things hang. A tall phone is narrow: there only the sign finds room, between his chin and his arm. Across only the box does, and whoever holds the picture to look at all of it sees the rest. Upright a line of the game is written over the first inch of the room, and whatever wants to be read hangs below it (top) */
  const hangs = (v) => { const wide = v.side || v.r > 330, top = v.side ? v.t : v.t + 26 / v.s; return { wide, top, sign: wide ? [328, top + 34, 0.86] : [134, top + 30, 0.7], poster: top + 130, box: v.side ? v.l + 40 : -346, board: v.side ? -360 : -190 }; };
  const HOLE = [104, -640], beam = (x, y) => lerp(HOLE[0], x, (y - HOLE[1]) / (40 - HOLE[1]));       // all light comes from there. beam: how far to the side a ray is at height y that reaches the bench at x
  const SHAFTS = [[-236, -172], [-160, 118], [132, 272]];
  function chair(g, x, y, k, flip, c, rim) { at(g, x, y, 0, k, () => { g.scale(flip, 1); for (const q of ['-30,-90,7 -32,-20,7 -33,4,8', '28,-90,7 30,-30,7 31,2,8', '-33,0,9 31,-2,9', '-34,2,8 -40,50,8 -46,104,7']) brush(q, { rough: 0.8 }).fill(g, c); blot('-38,44! -50,46! -58,106! -40,106!', { rough: 0.8 }).fill(g, c); brush('-32,-3,1.4 0,-4.6,2.4 30,-5,1.6', { rough: 0.5 }).fill(g, rim); brush('33,-88,.8 35,-30,2 36,2,1.4', { rough: 0.5 }).fill(g, rim); brush('-35,46,1 -38,80,2 -37,104,1', { rough: 0.5 }).fill(g, rim); }, k); }
  /* an apple that lies somewhere: the ink of it, and a hole. turn: how it came to rest */
  function windfall(g, T, x, y, r, turn) { at(g, x, y, turn, r / 60, () => { A.stem.fill(g, T.pale); A.body.draw(g, INK, INK); cut(g, () => A.body.within(g, () => g.fillRect(-90, -90, 180, 180))); A.body.within(g, () => A.dark.fill(g, INK)); brush('20,-44,1 40,-34,7 46,-16,2', { rough: 0.5 }).fill(g, T.pale); }); }
  function paintLab(g, v, T) {
    seed(31060); const H = hangs(v), { ink, dim, far, pale } = T, L0 = -v.cx / v.s - 50, R0 = (v.W - v.cx) / v.s + 50;
    g.fillStyle = ink; g.fillRect(-900, -900, 1800, 1000);
    // ---- the far dark: a wall of boards, and the chairs, all of them, on the ceiling
    for (let x = -58 * Math.floor(-L0 / 58); x < R0; x += 58) brush(`${x},-900,1.4 ${x + 1},-300,2.6 ${x - 1},0,1.6`, { rough: 1.2, step: 12 }).fill(g, dim); brush(`${L0},-64,3 -200,-65,4 200,-63,3 ${R0},-64,4`, { rough: 1.2, step: 10 }).fill(g, dim);
    for (const [x, y, k, d] of [[-300, -330, 0.84, 1], [-178, -346, 0.66, -1], [262, -344, 0.7, 1], [368, -326, 0.84, -1], [-470, -334, 0.9, 1], [500, -330, 0.9, 1], [620, -344, 0.7, -1], [740, -330, 0.9, -1]]) if (x > L0 && x < R0) chair(g, x, y, k, d, dim, far);
    // ---- the light
    SHAFTS.forEach(([a, b], i) => {
      const q = (x, y) => `${beam(x, y).toFixed(1)},${y}`; blot(`${q(a, -600)}! ${q(b, -600)}! ${q(b, -300)} ${q(b, 20)}! ${q(a, 20)}! ${q(a, -300)}`, { rough: 1.2, step: 9 }).fill(g, T.light);
    });
    g.save(); g.beginPath(); for (const [a, b] of SHAFTS) { g.moveTo(beam(a, -600), -600); g.lineTo(beam(b, -600), -600); g.lineTo(beam(b, 20), 20); g.lineTo(beam(a, 20), 20); } g.clip();
    for (const [x, y] of [[-116, 0], [-58, 0], [0, 0], [58, 0], [116, 0], [174, 0], [232, 0], [-174, 0], [-232, 0]]) brush(`${x},-460,1 ${x + 1},-250,2 ${x - 1},${y},1`, { rough: 1, step: 9 }).fill(g, T.joint); for (const y of [-64, -58]) brush(`-260,${y},1 -60,${y + 1},2.6 260,${y - 1},1`, { rough: 1, step: 9 }).fill(g, T.joint);
    // the dark creeps in from both sides
    const edge = (x, d, n, l) => [[n, l, 10], [n * 2, [4, l[1] * 0.5], 6]].forEach(([n, len, w]) => feather(d > 0 ? `${beam(x, -420)},-420 ${beam(x, -200)},-200 ${x},20` : `${x},20 ${beam(x, -200)},-200 ${beam(x, -420)},-420`, { n, len, w, dir: d > 0 ? 0.5 : Math.PI - 0.9, flat: 1 }).fill(g, ink));
    edge(-236, 1, 30, [10, 64]); edge(272, -1, 26, [8, 50]); g.restore();
    for (const [x, y, r, a] of [[-176, -214, 5, 0.3], [-104, -300, 4, 1], [158, -262, 6, 0.6], [172, -96, 4, 1.4], [-198, -60, 4, 0.2], [128, -318, 5, 2], [186, -182, 3.4, 0.8], [-150, -122, 3, 1.1]]) blot(put('-1,-0.7! 0.9,-1! 1,0.8! -0.7,1!', x, y, r, r, a), { rough: 0.4 }).fill(g, ink);      // crumbs of the ceiling. They are not falling
    // ---- left: the board. Nobody asked him to show his working
    const B = H.board, by = H.top + (v.side ? 22 : 6); blot(`-900,${by - 2}! ${B + 82},${by}! ${B + 80},${by + 92}! -900,${by + 94}!`, { rough: 1 }).fill(g, ink);
    for (const q of [`-900,${by},3 ${B - 60},${by - 1},4 ${B + 82},${by + 1},5`, `${B + 82},${by - 2},4 ${B + 80},${by + 50},5 ${B + 81},${by + 94},4`, `-900,${by + 94},5 ${B - 40},${by + 95},8 ${B + 88},${by + 93},6`]) brush(q, { rough: 0.9 }).fill(g, pale);
    brush(`${B - 60},${by + 78},1 ${B},${by + 74},12 ${B + 60},${by + 80},1`, { rough: 1.8, dry: 0.5 }).fill(g, dim); say(g, 'F = ma', B + 27, by + 32, 27, pale, -0.04); say(g, '(ow)', B + 12, by + 64, 24, pale, 0.06, 'Hand');
    if (v.side || L0 < -560) { say(g, 'UP = DOWN', B - 330, by + 34, 28, pale, 0.02); say(g, '(today)', B - 300, by + 66, 22, pale, 0.03, 'Hand'); }
    windfall(g, T, B + 60, by + 76, 16, 0.5);
    // ---- right: both of these are the right way up. Ask him
    at(g, H.sign[0], H.sign[1], Math.PI + 0.05, H.sign[2], () => { brush('-52,30,2 -50,200,1.4', { rough: 0.4 }).fill(g, pale); brush('52,30,2 50,200,1.4', { rough: 0.4 }).fill(g, pale); form('-62,-32! 62,-33! 63,32! -61,33!', { w: [2, 5], rough: 0.9, shade: 2.6 }).draw(g, T.sign, ink); brush('-55,-26,1.4! 0,-27,2 55,-26,1.4! 56,25,2! 0,26,1.4 -55,26,2! -55,-26,1.4!', { rough: 0.5 }).fill(g, ink); say(g, 'THIS WAY', -12, -9, 20, ink); say(g, 'UP', -18, 13, 23, ink); brush('42,20,7 42,-6,7', { rough: 0.4 }).fill(g, ink); blot('42,-22! 53,-4! 42,-8! 31,-4!', { rough: 0.3 }).fill(g, ink); });
    if (H.wide) {
      at(g, 330, H.poster, Math.PI - 0.05, 0.94, () => {
        form('-50,-60! 50,-61! 50,60! -49,61!', { w: [2, 5], rough: 0.9 }).draw(g, T.red, ink); brush('-42,-50,3 0,-47,5 42,-50,3', { rough: 0.5 }).fill(g, ink);
        blot('-13,-47! -15,-28 -22,-10 -18,12 -8,22 8,22 18,12 22,-10 15,-28 13,-47! 6,-47! 4,-28 -4,-28 -6,-47!', { rough: 0.6 }).fill(g, ink); blot('-15,-24 -19,-41! -8,-34 8,-34 19,-41! 15,-24 0,-14', { rough: 0.5 }).fill(g, ink);
        dot(g, -6, -24, 4.4, 5.4, T.pale); dot(g, 6, -24, 4.4, 5.4, T.pale); dot(g, -6, -24, 1.4, 3.8, ink); dot(g, 6, -24, 1.4, 3.8, ink); brush('10,20,5 17,31,4 8,38,1.4', { rough: 0.4 }).fill(g, ink);
        say(g, 'HANG IN', 0, 38, 18, ink); say(g, 'THERE', 0, 53, 17, ink);
      });
      for (const [x, y, r, a] of H.top > -280 ? [[356, -18, 18, 0.2], [310, -18, 18, -0.5]] : [[356, -22, 22, 0.2], [312, -21, 21, -0.5], [334, -54, 20, 0.3]]) windfall(g, T, x, y, r, a);
      // somebody has told him not to
      at(g, H.box, 0, 0, 1, () => { form('-40,-62! 42,-63! 41,2! -39,2!', { w: [1.6, 4.4], rough: 0.8, shade: 0 }).draw(g, ink, pale); brush('-44,-64,5 0,-66,7 46,-64,5', { rough: 0.6 }).fill(g, pale); say(g, 'do not', 0, -36, 20, pale, -0.04, 'Hand'); say(g, 'open', 2, -16, 20, pale, -0.04, 'Hand'); hatch('16,-62! 42,-62! 42,2! 24,2!', { a: 1.2, s: 6, w: 1.6, fray: 8 }).fill(g, far); });
    }
    if (R0 > 440) at(g, 560, -140, 0, 1, () => { for (const y of [-116, 0]) { brush(`-120,${y},6 0,${y - 1},8 130,${y},6`, { rough: 0.8 }).fill(g, pale); let x = -108; for (let i = 0; x < 108; i++) { const w = 15 + 9 * Math.abs(F.hash(i * 3 + y)), h = 58 + 26 * Math.abs(F.hash(i * 7 + y)); form(`${x},${y + 5}! ${x + w - 2},${y + 5}! ${x + w - 2},${y + 5 + h}! ${x},${y + 5 + h}!`, { w: [0.8, 2.6], rough: 0.8, shade: 2.8 }).draw(g, i % 3 ? dim : ink, far); x += w + 1; } } });      // books. They fell, too
    // ---- the bench
    seed(31400); g.fillStyle = ink; g.fillRect(-900, 2, 1800, v.b + 20); if (!v.side) brush('-760,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 760,3,4', { rough: 1.2 }).fill(g, pale);
  }
  function buildLab() {
    seed(31500); R = { sits: -1, edge: brush('-760,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 760,3,4', { rough: 1.2, step: 10 }), ball: form('-20,-8 -12,-19 0,-22 12,-19 20,-8 21,6 12,18 0,22 -12,18 -21,6', { w: [3, 6], rough: 0.5 }) };
    L.room = Stage.layer((g, v) => paintLab(g, v, ROOMS.bare), 0.55); L.loud = Stage.layer((g, v) => paintLab(g, v, ROOMS.full), 0.55);
  }
  function classroom(g, t, s) {
    inWorld = false; seep(g, t, s); if (L.loud.dirty && ((s.flood || 0) > 0.02 || (s.mood === 'idle' && s.moodT > 1.2))) L.loud.paint();      // the second coat is mixed in a quiet moment
    const q = tick(t, s), H = hangs(Stage.view); R.sits = t;
    wash(g, ROOM, 0, 1, (c) => {
      if (c === INK) { g.fillStyle = INK; g.fillRect(-900, -900, 1800, 1800); return; }      // the rim of the wave
      const T = c ? ROOMS.full : ROOMS.bare; ripe(g, (k) => { g.fillStyle = k; g.fillRect(-900, -900, 1800, 920); }); lay(g, c ? L.loud : L.room);
      pendulum(g, s.calm ? 2 : q, T); windfalls(g, q, s, T); if (H.wide) inside(g, t, s, T, H);
    });
  }
  /* it hangs from the same hole as he does, and goes behind him from one side to the other */
  function pendulum(g, t, T) { const a = 0.385 * Math.sin(t * 1.55), x = 8 + Math.sin(a) * 470, y = -560 + Math.cos(a) * 470; line(g, [[8, -560, 7], [x, y - 20, 7]], INK); line(g, [[8, -560, 2.6], [x, y - 20, 2.6]], T.pale); at(g, x, y, -a, 1, () => { dot(g, 0, 0, 27, 28, T.pale); R.ball.draw(g, INK, INK); line(g, [[9, -14, 1], [15, -4, 4.4], [14, 8, 1]], T.pale); dot(g, 0, -22, 6, 5, INK); }); }
  /* (by his clock) one at a time. Down it goes, and sometimes up. His eyes go with it: K.ball */
  function windfalls(g, t, s, T) {
    if (s.calm) return; const k = t / 3.7 + 0.4, n = Math.floor(k), u = (k - n) * 3.7, up = n % 5 === 3, x = (n % 2 && Stage.view.r > 330 ? 176 : -176) + 9 * F.hash(n), y = up ? 30 - 260 * u * u : -470 + 330 * u * u; if (y > 40 || y < -480) return;
    K.ball = { t, x, y, k: 1 }; for (const d of [-9, 0, 9]) line(g, [[x + d, y - (up ? -34 : 34), 1], [x + d, y - (up ? -1 : 1) * (62 + 8 * Math.abs(d % 2)), 3], [x + d, y - (up ? -94 : 94), 0.6]], INK);
    at(g, x, y, (up ? Math.PI : 0) + u * 2.4 * F.hash(n + 3), 0.34, () => { dot(g, 0, 0, 71, 69, INK); A.stem.fill(g, INK); ripe(g, (c) => A.body.draw(g, c, INK)); A.body.within(g, () => A.dark.fill(g, INK)); });
  }
  /* he has not opened it. It opened */
  function inside(g, t, s, T, H) {
    const b = t % 6.3, up = s.mood === 'dread' || s.mood === 'rattled' ? 0.4 : 1, o = s.hurt > 0.3 ? 0 : smooth(0.1, 0.4, b) * (1 - smooth(4.6, 4.8, b)) * up, x = H.box + 1, look = clamp(s.look.x / 200 + 0.5, -1, 1); if (o < 0.02) return;
    at(g, x, -64, 0, 1, () => { g.fillStyle = INK; g.fillRect(-42, -2 - 21 * o, 84, 22 * o); at(g, -44, -22 * o, -0.02, 1, () => line(g, [[0, 0, 5], [44, -2, 7], [90, 0, 5]], T.pale)); for (const d of [-14, 14]) { const shut = F.blink(t, 2.3, 4) > 0.5; if (shut || o < 0.7) { line(g, [[d - 8, -9 * o, 1], [d, -8 * o, 3], [d + 8, -9 * o, 1]], T.pale); continue; } dot(g, d, -9, 9, 7.6, T.pale); dot(g, d + look * 3, -9, 3, 5, INK); } });
  }

  /* ================================================================ NEWT
     Head space is the right way up: 0,0 between his eyes, chin at +118, hair at -90. The whole boy is turned over and hangs at scene -6,-172.
       head   x y turn size       lid [l, r] upper lids, low, slant (+ angry), pupil      specs [x, y, turn] his glasses, on their way up
       brow   [up, slant] each    mouth see BT.Figure.mouth      gloom his face goes dark and the lenses do not
       hand   wrist x, y, turn in the scene, fingers, elbow, back 1 the back of it is towards us, as on his own chin      hold 1 the apple is stuck to the fingertip, else at free [x, y]
       hair   0 hanging .. 1 all directions      swing how far he swings      steps how fast his fingers drum on the page
       drop   he comes off the ceiling      sweat, tear, press, over, lead: as for any other face
       lick   0..1 his tongue has fallen out of his mouth, and there is only one way things fall      dizzy 0..1 */
  const HANGS = { curl: [0.38, 0.78, 0.9, 0.98], spread: 0.15, thumb: 0.2, tuck: 0.15, lean: 0 }, LIES = () => (Stage.view.side ? [170, Stage.view.b - 36] : [188, -37]), REST = (mt) => { const [x, y] = LIES(); return [x, y - 28 * Math.abs(Math.cos(mt * 9)) * Math.exp(-4 * mt)]; };       // the stem of the apple is between his finger and his thumb. REST: he has let go of it, and it hops on the edge of the page and stays there. LIES: across there is no page below him, so it is the edge of the window. He always has it or it lies where he can see it: it never leaves the picture, except when he throws it
  const KID = {
    idle: {
      x: 0, y: 0, turn: 0.07, size: 1, lid: [0.4, 0.26], low: [0.14, 0.2], slant: 0.1, pupil: 0.44, specs: [0, 0, 0], brow: [[0, 0.3], [13, -0.2]],
      mouth: { w: 41, l: -2, r: -17, top: 2, open: 9, skew: 0.35, tooth: 12, low: 0, grit: 0, tongue: 0, lip: 7 }, gloom: 0,
      hand: [176, -190], wrist: 3.12, fingers: HANGS, elbow: [250, -424], back: 0, hold: 1, free: [192, -60], hair: 0, swing: 1, steps: 1, drop: 0, sweat: 0, tear: 0, press: 0, over: 0, lead: [0, 0, 0], still: 1, lick: 0, dizzy: 0, cross: 0, bead: 0,
    },
    smug: (mt, t) => ({
      x: -8, turn: -0.12 + Math.sin(t * 6.5) * 0.02, lid: [1, 0.4], low: [0.4, 0.2], slant: -0.1, lead: [0.12, -0.1, 0.9], brow: [[8, -0.2], [20, -0.35]], mouth: { w: 48, l: -16, r: -24, top: 4, open: 26 + Math.abs(Math.sin(t * 6.5)) * 6, tooth: 12, low: 0, tongue: 0.8, lip: 7, skew: 0.1 },
      hand: [174, -204 + Math.abs(Math.sin(t * 6.5)) * 8], wrist: 3.12 + Math.sin(t * 6.5) * 0.2, hold: 1, still: 0,
    }),
    /* the finger goes to the chin, which from here is up. The apple stays where he let go of it: things do, in here */
    think: (mt, t) => ({
      x: 6, turn: 0.15, lid: [0.02, 0.24], low: [0, 0.26], slant: 0.05, lead: [0.5, 0.95, 0.9], brow: [[18, -0.2], [-2, 0.55]], mouth: { w: 20, l: 2, r: -3, top: 2, open: 2, skew: 0.8, tooth: 0, low: 0, lip: 8 },
      hand: [160 + Math.sin(t * 2.2) * 3, -240 + Math.sin(t * 2.2) * 4], wrist: 5.3, fingers: { curl: [0.14, 0.9, 1, 1], spread: 0.1, thumb: -0.5, tuck: 0.3, lean: -0.1 }, back: 1, elbow: [262, -230], hold: 0, free: Stage.view.side ? REST(mt) : [190 + Math.sin(t * 1.4) * 4, -68 + Math.cos(t * 1.9) * 5], steps: 2, still: 0,
    }),
    /* his glasses fall off, and so does the apple. It does not get far */
    rattled: (mt, t) => ({
      y: 6, turn: 0.02 + Math.sin(t * 35) * 0.01, lid: [-0.1, -0.1], low: [-0.1, -0.1], slant: -0.4, pupil: 0.13, specs: [-10 - mt * 30, -26 - Math.min(1.1, mt) * Math.min(1.1, mt) * 560, -0.3 - mt * 1.6], brow: [[24, -0.7], [26, -0.75]],
      mouth: { w: 34, l: 12, r: 9, top: 0, open: 24 + Math.sin(t * 28) * 3, grit: 1, tooth: 10, lip: 7, skew: 0 }, hand: [166 + Math.sin(t * 37) * 2.5, -206], wrist: 2.9, fingers: F.hand.open, hold: 0, free: REST(mt), hair: 0.9, swing: 2, steps: 4, sweat: 1, press: 1, still: 0,
    }),
    /* rung like a bell. for him the tongue hangs out; for everybody else it hangs up */
    hurt: (mt, t, s) => { const f = kidHit(mt, s), hold = 0.2, u = Math.max(0, mt - hold), a = 0.3 + 0.42 * f; return {
      x: -8 - 10 * f, y: 6, turn: u ? a * Math.cos(u * 8) * Math.exp(-1.5 * u) : a, size: 1.04, lid: [-0.1, -0.1], low: [-0.1, -0.1], dizzy: 1, brow: [[24 + 8 * f, -0.7], [26 + 8 * f, -0.75]], specs: [2, 6, 0.1 + 0.1 * f], mouth: { w: 37 + 5 * f, l: 7, r: 5, top: -2, open: 34 + 16 * f, grit: 0, skew: 0, tooth: 11, low: 0, tongue: 0, lip: 7 }, lick: 0.72 + 0.34 * f,
      hand: [178, -190], wrist: 2.5, fingers: F.hand.claw, hold: 0, free: REST(mt), hair: 0.5 + 0.6 * f, swing: 0.4, steps: 0, press: 1, still: 0,
    }; },
    /* somebody has drawn on him. with his own page watching */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.55], [0.3, 0.46]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9); return {
      x: 28 * j, y: 20 * j - 4, turn: 0.05 + 0.24 * j, lid: [-0.06, -0.06], low: [0.06, 0.1], slant: -0.1, pupil: 0.3, cross: smooth(0.05, 0.16, mt), specs: [3, 9 + 10 * w, -0.13 - 0.2 * w], brow: [[24, -0.6], [2, 0.75]],
      mouth: { w: 13, l: 7, r: 7, top: 8, open: 6, skew: 0, tooth: 0, low: 0, grit: 0, tongue: 0, lip: 9 }, hand: [168, -204 - 12 * w], wrist: 2.72 - 0.3 * w, fingers: { curl: [0.05, 0.12, 0.2, 0.26], spread: 1, thumb: -0.9, tuck: 0, lean: 0 }, hold: 0, free: REST(mt), hair: 0.55 * w, swing: 0.1, steps: 0, press: 1, still: 0,
    }; },
    /* whatever is coming is coming from down there. he puts the apple in its way */
    dread: (mt, t) => ({
      x: -20, y: -14, turn: -0.05, size: 1, lid: [-0.1, -0.1], low: [-0.1, -0.1], slant: -0.45, pupil: 0.15, brow: [[26, -0.75], [28, -0.8]], mouth: { w: 21, l: 10, r: 8, top: 0, open: 10 + Math.sin(t * 29) * 2, grit: 1, skew: 0, tooth: 6, low: 5, lip: 7 },
      hand: [112 + Math.sin(t * 35) * 1.6, -214], wrist: 3.3, elbow: [214, -430], hold: 1, hair: 0.8, swing: 0.6, steps: 0, sweat: 1, press: 1, still: 0,
    }),
    windup: (mt, t) => {
      const k = smooth(0, 0.8, mt), j = k * (Stage.calm ? 0 : 1);
      return {
        x: 6, y: 8, turn: -0.07, size: 1.09, lid: [0.3, 0.3], low: [0.34, 0.34], slant: 0.7, pupil: 0.16, brow: [[-8, 0.85], [-8, 0.85]], gloom: 1, mouth: { w: 54, l: -20, r: -23, top: 4, open: 23, grit: 1, skew: 0, tooth: 10, lip: 7 },
        hand: [180 + Math.sin(t * 44) * 1.8 * j, -226 + Math.sin(t * 40) * 1.8 * j], wrist: 3.12, hold: 1, hair: 0.3, swing: 0.25, steps: 0, press: 1, still: 0,
      };
    },
    attack: (mt) => { const v = Stage.view, u = v.side ? v.b + 11 : 0, far = v.side ? 1 : 0, [lx, ly] = LIES(); return {      // across there is no page below him: he slams the apple on the edge of the window
      x: track(mt, [[0, 6], [0.24, 14], [0.33, -10, 1], [1, 0]]), y: track(mt, [[0, 8], [0.24, -24], [0.33, 26, 1], [1, 0]]), size: track(mt, [[0, 1.08], [0.24, 0.98], [0.33, 1.2, 1], [1, 1.02]]), turn: track(mt, [[0, -0.07], [0.24, -0.18], [0.33, 0.12, 1], [1, 0.07]]),
      lid: [0, 0], low: [0, 0], slant: 0.6, pupil: 0.16, brow: [[2, 0.8], [2, 0.8]], gloom: track(mt, [[0.2, 1], [0.34, 0]]), hair: 0.7, press: 1, steps: 0, still: 0, mouth: { w: 44, l: -4, r: -8, top: -4, open: track(mt, [[0, 23], [0.24, 34], [0.33, 50, 1], [1, 26]]), tooth: 12, low: 7, tongue: 1, lip: 7 },
      hand: track(mt, [[0, [180, -226]], [0.24, [176, -266]], [0.33, [108, -88 - 32 * far + u], 1], [0.72, [108, -84 - 32 * far + u]], [1.05, [176, -190]]]), wrist: track(mt, [[0, 3.12], [0.24, 2.8], [0.33, 3.3, 1], [1.05, 3.12]]), hold: mt < 0.3 ? 1 : 0, free: [track(mt, [[0.58, 104], [0.86, lx]]), track(mt, far ? [[0.3, -90 + u], [0.36, -30 + u, 1], [0.58, -24 + u], [0.74, -96], [0.94, ly, 1]] : [[0.3, -40], [0.36, 30, 1], [0.58, 60], [0.74, -96], [0.94, -37, 1]])], over: mt > 0.3 && mt < 0.85 ? 1 : 0, elbow: track(mt, [[0, [250, -424]], [0.24, [258, -410]], [0.33, [262, -286], 1], [0.72, [262, -290]], [1.05, [250, -424]]]),
    }; },
    /* laughing upside down. the tears go into his hair */
    roar: (mt, t) => ({
      y: -4 + Math.sin(t * 24) * 3, turn: 0.18 + Math.sin(t * 5) * 0.05, size: 1.05, lid: [1, 1], low: [0.6, 0.6], brow: [[8, -0.3], [10, -0.35]], mouth: { w: 48, l: -16, r: -18, top: 0, open: 50 + Math.sin(t * 24) * 6, tooth: 12, low: 0, tongue: 1, lip: 7 },
      hand: [166, -214], wrist: 2.95 + Math.sin(t * 12) * 0.12, fingers: F.hand.claw, hold: 0, free: REST(mt), hair: 0.55, swing: 1.6, steps: 5, tear: 1, press: 0, still: 0,
    }),
    /* everything in the room agrees to fall normally again. he hears about it last, and has time to wave */
    dying: (mt, t) => { const go = 0.66; return {
      turn: track(mt, [[0, 0.02], [0.3, -0.05], [0.62, 0.04], [1.2, 0.3]]), lid: [-0.1, -0.1], low: [-0.1, -0.1], slant: -0.5, pupil: 0.13, specs: [0, track(mt, [[0.1, 0], [0.6, 18]]), 0.1], brow: [[27, -0.75], [29, -0.8]], lead: [0, track(mt, [[0.1, 0.9], [0.24, -0.9, 1], [0.42, -0.9], [0.52, 0.3, 1]]), 0.9],
      mouth: { w: track(mt, [[0.42, 14], [0.56, 30, 1], [0.7, 40]]), l: track(mt, [[0.4, 8], [0.52, -4, 1], [0.66, 8]]), r: track(mt, [[0.4, 8], [0.52, -6, 1], [0.66, 8]]), top: 0, open: track(mt, [[0, 14], [0.42, 9], [0.54, 13], [0.64, 13], [0.74, 58, 1]]), tooth: 9, tongue: 0.6, low: 7, grit: mt < 0.64 ? 1 : 0, lip: 7, skew: 0 },
      hand: track(mt, [[0, [180, -200]], [0.3, [182, -150]], [0.7, [182, -168]], [1, [196, -300]]]), wrist: mt < 0.7 ? track(mt, [[0, 3], [0.3, 0.1]]) + Math.sin(mt * 34) * 0.3 * smooth(0.28, 0.36, mt) : 0.5, fingers: F.hand.open, elbow: track(mt, [[0.1, [250, -424]], [0.3, [262, -110]]]),
      hold: 0, free: [206, track(mt, [[0.02, -60], [0.3, 60]])], hair: track(mt, [[0.6, 0], [0.76, 1]]), swing: 0.6, steps: 0, sweat: mt < go ? 1 : 0, drop: mt < go ? track(mt, [[0.18, 0], [0.24, 16, 1], [0.42, 16], [0.48, 24, 1]]) : 24 + 1500 * (mt - go) * (mt - go), press: 0, still: 0,
    }; },
  };
  const KID_PART = { lid: 'eyes', low: 'eyes', slant: 'eyes', pupil: 'eyes', lead: 'eyes', cross: 'eyes', specs: 'loose', brow: 'face', mouth: 'face', gloom: 'soft', hand: 'hand', wrist: 'wrist', fingers: 'fingers', elbow: 'elbow', back: 'soft', hold: 'far', free: 'far', hair: 'loose', swing: 'soft', steps: 'cut', drop: 'far', sweat: 'soft', bead: 'soft', tear: 'soft', press: 'far', over: 'cut', still: 'soft', lick: 'fingers', dizzy: 'cut', brolly: 'soft' };
  const KID_TEMPO = { hurt: [3.4, 0, 1.6], crossed: [4, 0, 1.5], dread: [1.8, 0.3, 1.2], rattled: [1.7, 0.3, 1], attack: [2.6, 0, 1.4], dying: [1.8, 0.4, 1.3], roar: [1.2, 1, 1.1], windup: [1.1, 1, 1.1], idle: [0.92, 0.5, 1.15] };
  const CALMLY = { idle: 1, smug: 1, think: 1 };                      // s.load only counts in these
  const kid = (s, t) => { const p = K.fret(K.pose(s, t), K.nerve(t, CALMLY[s.mood] && !s.morph ? s.load || 0 : 0), t); return F.shown(p, 'hand', 'elbow', 76 + 6 * smooth(1.4, 2.6, p.wrist)); };          // the hand hangs down between him and the edge: all its fingers are to be seen
  /* s.load: there is something lying on the page. He looks at it, then his grin goes stiff, then he holds on to his glasses. Things fall up in here */
  function kidFret(p, n, t) {
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.5) % 1, peek = Math.max(a * smooth(0.28, 0.33, u) * (1 - smooth(0.62 + 0.2 * b, 0.68 + 0.2 * b, u)), c * 0.92), m = p.mouth, j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.4;
    return { ...p, x: lerp(p.x, -16, c), y: p.y - 14 * c + 5 * peek * (1 - c), turn: lerp(p.turn, -0.08, c), size: p.size * (1 - 0.05 * c), lead: F.mix(p.lead, [-0.1, 1, 1], peek), pupil: p.pupil * (1 - 0.45 * Math.max(b * 0.5, c)), slant: lerp(p.slant, -0.3, b), swing: p.swing * (1 - 0.8 * c),
      lid: p.lid.map((v) => lerp(v, -0.06, Math.max(b * 0.7, c, peek * 0.6))), low: p.low.map((v) => lerp(v, -0.06, Math.max(b * 0.6, c))), brow: [[lerp(p.brow[0][0], 20, b), lerp(p.brow[0][1], -0.5, b)], [lerp(p.brow[1][0], 22, b), lerp(p.brow[1][1], -0.55, b)]],
      mouth: { ...m, w: lerp(m.w, 36, b), l: lerp(m.l, 1 + 7 * c, b), r: lerp(m.r, -1 + 7 * c, b), open: lerp(m.open, 13, b), skew: m.skew * (1 - b), grit: lerp(m.grit, 1, b), tongue: (m.tongue || 0) * (1 - b) }, bead: b, sweat: Math.max(p.sweat, 0.8 * c), hair: Math.max(p.hair, 0.35 * c),
      hand: F.mix(p.hand, [142 + j, -158 + j], c), wrist: lerp(p.wrist, 4.62, c), fingers: F.mix(p.fingers, { curl: [0.42, 0.5, 0.9, 1], spread: 0.1, thumb: -0.1, tuck: 0.3, lean: 0 }, c), elbow: F.mix(p.elbow, [250, -262], c), hold: p.hold * (1 - c), free: F.mix(p.free, [206 + Math.sin(t * 1.4) * 5, -74 + Math.cos(t * 1.4) * 8], c), steps: b > 0.6 ? 0 : p.steps, press: Math.max(p.press, c) };
  }

  function buildNewt() {
    seed(30100); K = { pose: mover(KID.idle, KID, KID_PART, KID_TEMPO), look: F.gaze(240), nerve: late(7, 1), fret: kidFret, lean: late(16, 1), slip: late(22, 0.7), stroll: late(10, 1), bob: late(30, 1), follow: late(20, 1), ball: { t: -9, x: 0, y: 0, k: 0 }, feet: [0, 1].map(() => [late(36, 0.85), late(36, 0.85)]) };
    // gravity's one success in this drawing
    K.hair = blot('-96,30! -114,-10 -118,-56 -156,-112! -118,-102 -102,-100! -116,-150 -140,-186! -104,-160 -72,-104! -86,-164 -96,-232! -56,-184 -34,-106! -28,-170 -26,-236! 4,-184 16,-106! 34,-170 50,-230! 68,-174 64,-106! 96,-142 136,-176! 126,-120 118,-60 114,-10 98,30!', { step: 5 });
    K.ears = [-1, 1].map((d) => form([[70, -26], [98, -40], [116, -20], [112, 14], [92, 34], [72, 28]].map(([x, y]) => `${x * d},${y}`).join(' '), { w: [1.6, 5], shade: -0.8 }));
    K.earIn = [-1, 1].map((d) => brush([[82, -14, 1], [100, -22, 4], [104, -4, 4], [92, 14, 2.4], [84, 6, 0.8]].map(([x, y, w]) => `${x * d},${y},${w}`).join(' ')));
    K.face = form('-72,-92 -86,-46 -87,0 -80,46 -58,88 -28,116 4,128 32,117 60,88 80,46 87,0 86,-46 72,-92 0,-110', { w: [1.4, 4], shade: -0.8 });
    // one half of him is not in the light, and that half still has its lens on. The dark ends above the mouth: what he says is always in the light
    K.half = blot('5,-130! 5,-20! 0,30! 6,67! 96,36! 130,36! 130,-130!');
    K.halfFe = [feather('5,-112 5,-20 0,30 5,64', { n: 24, len: [6, 21], w: 6, dir: Math.PI - 0.22, flat: 1 }), feather('8,66 50,52 88,38', { n: 12, len: [6, 18], w: 6, dir: Math.PI * 0.62, flat: 1 })].map((q) => sparse(q, 2));         // combed into the light
    K.comb = sparse(merge(...[['-92,-40,2 -116,-72,5 -138,-98,1'], ['-76,-108,2 -100,-148,6 -122,-176,1'], ['-62,-120,2 -76,-168,6 -90,-212,1'], ['-20,-122,2 -18,-176,5 -20,-216,1'], ['30,-122,2 38,-166,6 46,-208,1'], ['84,-100,2 108,-136,5 126,-164,1']].map(([q]) => bristles(q, { n: 3, w: 1.9 }))), 3);
    K.gloom = blot('-130,-150! 130,-150! 130,22! -130,8!');         // one straight edge across the glasses. Below it he stays in the light: nose, cheek and mouth
    K.fringe = blot('-90,-42! -88,-68! -74,-90! -58,-76! -36,-104! -14,-79! 8,-107! 30,-79! 50,-101! 68,-75! 80,-86! 88,-68! 90,-42! 112,-70 84,-106 0,-120 -84,-106 -112,-70');
    K.nose = form('-6,-2 -9,20 -16,42 -17,54 -8,63 4,66 16,61 21,51 17,40 10,20 6,-2', { w: [2, 4.4], shade: -0.8 }); K.noseSh = blot('0,-20! 3,14! 7,40! 2,70! 40,70! 40,-20!');
    K.freckles = [[-64, 52], [-52, 57], [-40, 52], [-58, 67], [-46, 68]]; K.plaster = form('-24,-7 -19,-8.5 19,-8.5 24,0 19,8.5 -19,8.5 -24,0', { w: [2, 3], shade: -0.8 });
    // the rest of him. it says which way up he is
    K.body = blot('-40,104! -54,128 -96,140 -152,152 -186,190 -196,250! -132,260! -124,470! 124,470! 132,260! 196,250! 188,190 152,152 96,140 54,128 40,104!', { rough: 1.2, step: 7 });
    K.collar = [form('-44,112! -64,130 -52,158! -16,140 -6,130!', { w: [1.6, 4], shade: -0.8 }), form('44,112! 64,130 54,158! 18,140 6,130!', { w: [1.6, 4], shade: -0.8 })];
    K.legs = merge(blot('-120,455! -112,640! -30,640! -8,500! 8,500! 30,640! 112,640! 120,455!', { rough: 1 }));
    K.sock = [-72, 72].map((x) => form(`${x - 24},636! ${x + 24},636! ${x + 20},730! ${x - 20},730!`, { w: [2, 4], shade: -0.8 })); K.bands = all([-72, 72].flatMap((x) => [654, 684, 712].map((y) => `${x - 24},${y},10 ${x + 24},${y + 1},10`)), brush, { rough: 0.6 });
    K.shoe = form('-26,-12! 22,-14! 26,8 56,24 60,40! -30,42!', { w: [2.4, 6], shade: -0.8 }); K.shoeIn = merge(blot('-26,10! 0,14 24,42! -32,44!', { rough: 0.8 }), brush('4,-4,3 26,2,2.4'), brush('8,6,3 32,12,2.4')); K.sole = brush('-32,42,7 14,43,8 62,42,6', { rough: 0.5 });
    K.tape = form('-9,-8! 9,-8! 9,8! -9,8!', { w: [2.4, 3] });
  }
  /* an eye that fills its whole lens. Newton will keep one of them */
  function swirl(g, x, y, r, a, col) { const q = []; for (let i = 0; i <= 15; i++) { const k = i / 15, b = a + k * 12; q.push([x + Math.cos(b) * r * k, y + Math.sin(b) * r * k, 2.4 + 3 * k]); } line(g, q, col); }
  function orb(g, x, y, r, e, line1) {
    const { lid, low, look, pupil, dark } = e, d = (e.slant || 0) * r * 0.62;
    dot(g, x, y, r + 5, r + 5, line1);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); dot(g, x, y, r - 0.9, r - 0.9, PAPER);       // a little smaller than the hole, or a hairline of it shows round every closed lid
    if (e.dizzy > 0.5) { swirl(g, x, y, r * 0.98, e.spin, INK); g.restore(); return; }
    if (lid > 0.96) { if (dark) { g.fillStyle = INK; g.fillRect(x - r, y - r, r * 2, r * 2); } else if (e.skin) { g.fillStyle = e.skin; g.fillRect(x - r, y - r, r * 2, r * 2); } const c = dark ? PAPER : INK, u = low > 0.5 ? -1 : 1; line(g, [[x - r * 0.8, y + 4 * u, 1.6], [x, y + 13 * u, 7], [x + r * 0.8, y + 4 * u, 1.6]], c); for (const k of [-1, 0, 1]) line(g, [[x + k * r * 0.46, y + 12 * u - Math.abs(k) * 3 * u, 2.4], [x + k * r * 0.62, y + 21 * u - Math.abs(k) * 4 * u, 0.6]], c); g.restore(); return; }
    const px = x + look.x * r * 0.42, py = y + look.y * r * 0.42, pr = r * pupil; dot(g, px, py, pr, pr, INK); if (pr > 7) dot(g, px + pr * 0.32, py + pr * 0.34, pr * 0.3, pr * 0.34, PAPER);
    for (const [k, side] of [[lid, -1], [low, 1]]) { if (k <= 0.1) continue; const h = y + side * (r - r * 2 * k), q = side < 0 ? d : 0; const o = -side * (dark ? 3 : 5); for (const [c, a, b] of dark ? [[PAPER, h, o], [INK, y + side * (r + 6), 0]] : [[e.skin || PAPER, y + side * (r + 6), 0], [INK, h, o]]) { g.fillStyle = c; g.beginPath(); if (b && dark) g.rect(px - pr - 1, y - r, pr * 2 + 2, r * 2), g.save(), g.clip(), g.beginPath(); if (b) { g.moveTo(x - r - 3, h - q); g.quadraticCurveTo(x, h + side * 10, x + r + 3, h + q); } else { g.moveTo(x - r - 3, a); g.lineTo(x + r + 3, a); } g.lineTo(x + r + 3, h + q + b); g.quadraticCurveTo(x, h + side * 10 + b, x - r - 3, h - q + b); g.fill(); if (b && dark) g.restore(); } }        // a black lid needs a thread of light where it lies on the pupil
    g.restore();
  }
  function student(g, t, s) {
    const p = kid(s, t), tk = K.pose.clock, jig = s.calm ? 0 : 1, lit = clamp((s.morph || 0) * 6), lean = clamp(K.lean(tk, s.mood === 'idle' && !s.morph ? F.beat(t, 7.9, 3.1, 0.34, 0.14, 1.4) * jig : 0)), blow = s.hurt * s.hurt, breath = Math.sin(t * 1.5), T = t;
    const sway = Math.sin(T * 1.75) * 0.03 * p.swing * (1 - lean);
    if (p.drop > 40) shoeLeft(g, t, p.drop);
    g.save(); if (blow) g.translate(noise1(t * 40, 6) * 10 * blow * jig, -8 * blow);
    g.translate(0, p.drop); g.translate(0, -620); g.rotate(sway); g.translate(0, 620);
    const hx = -6 + p.x, hy = -172 + p.y + breath * 1.6 + s.beat * 3, z = 1.02 * p.size * (1 - blow * 0.05) * (1 + lean * 0.13);
    g.save(); g.translate(hx, hy); g.rotate(Math.PI);
    // ---- body: ink, with instructions
    at(g, 0, 0, p.turn * 0.25, 1, () => {
      K.body.fill(g, INK); if (p.drop > 40) { K.legs.fill(g, INK); for (const q of K.sock) q.draw(g, tint(CLOTH, PAPER, LOUD.apple), INK); K.bands.fill(g, INK); at(g, -72, 738, 0, 1, () => { g.scale(-1, 1); K.shoe.draw(g, PAPER); K.shoeIn.fill(g, INK); K.sole.fill(g, INK); }); }
      wash(g, CLOTH, PAPER, LOUD.cloth, (c) => { for (const q of K.collar) q.draw(g, c, INK); });
    });
    g.rotate(p.turn * (1 - lit) + lean * 0.1); g.scale(z, z);
    // ---- hair hangs, the way everything he drops should
    const wild = Math.max(p.hair, lit * 0.8), hw = (x, y, o) => { const d = clamp((-y - 40) / 150), n = wild * (0.12 + 0.12 * Math.sin(x * 0.035 + Math.floor(t * 9) * jig)); o[0] = x * (1 + d * n * 2.2) + (Math.sin(T * 1.75 - 0.9) * 7 * p.swing + p.turn * 46 * (1 - wild)) * d + Math.sin(t * 2.3 + x * 0.05) * 2 * d; o[1] = y * (1 + n * d * 0.6) + Math.sin(t * 1.9 + x * 0.07) * 2.6 * d; };
    K.hair.fill(g, INK, hw); K.comb.fill(g, PAPER, hw);
    const dropJaw = Math.max(0, p.mouth.open + s.talk * 9 - 14) * 0.8, jaw = (x, y, o) => { const k = smooth(54, 124, y); o[0] = x * (1 - dropJaw * 0.0016 * k); o[1] = y + dropJaw * k; };
    wash(g, SKIN, PAPER, LOUD.skin, (c) => { K.ears.forEach((e, i) => { e.draw(g, i ? INK : c, INK); K.earIn[i].fill(g, i ? c : INK); }); K.face.draw(g, c, INK, jaw); }); const skin = tint(SKIN, PAPER, LOUD.skin);
    const gloom = Math.max(p.gloom, lit);
    K.face.within(g, () => { K.half.fill(g, INK, jaw); for (const q of K.halfFe) q.fill(g, INK, jaw); for (const [x, y] of K.freckles) dot(g, x, y, 2.9, 2.9, INK); }, jaw);
    // ---- mouth, nose, and the glasses that are working their way loose
    const m = { ...p.mouth }; if (lean) { m.w += 11 * lean; m.l -= 16 * lean; m.r -= 4 * lean; m.open += 9 * lean; m.grit = Math.max(m.grit, lean); m.skew *= 1 - lean; } m.open += s.talk * 16 * Math.abs(Math.sin(t * 12)) + lit * 10;
    g.save(); g.translate(2, 84); F.mouth(g, m, { ink: INK, teeth: PAPER, tongue: PAPER }, {}); front2(g, m); g.restore();
    const B = K.ball, by = K.follow(tk, t - B.t < 0.1 && s.mood === 'idle' ? B.k : 0), see = K.look(s, t, hx, hy); if (by > 0.01) { see.x = lerp(see.x, clamp((B.x - hx) / 110, -1, 1), by); see.y = lerp(see.y, clamp((B.y - hy) / 110, -1, 1), by); }
    const look = { x: lerp(-see.x, -p.lead[0], p.lead[2]) * (1 - lit), y: lerp(lerp(-see.y, -p.lead[1], p.lead[2]), -0.3, lean) * (1 - lit) }, shut = lit > 0 || lean > 0.1 || p.dizzy > 0.5 || p.cross > 0.1 || s.mood === 'dying' ? 0 : Math.max(STARING[s.mood] ? 0 : F.blink(t, 4.7), blow > 0.5 ? 1 : 0), glow = lit > 0.3 ? s.glow : null;
    const slip = K.slip(tk, s.mood === 'idle' ? slide(t) * (1 - lean) : 0), [sx, sy, sr] = p.specs, off = smooth(20, 70, Math.abs(sy)), gy = sy + slip * 11, gr = sr + slip * 0.07, up = clamp(-look.y * 1.25) * p.still * (1 - Math.max(lean, lit));       // the page is above his forehead. Lids go where the eyes go, or he would be looking at the inside of them
    wash(g, SKIN, PAPER, LOUD.skin, (c) => K.nose.draw(g, c, INK)); K.nose.within(g, () => K.noseSh.fill(g, INK)); if (gloom > 0.02) K.face.within(g, () => at(g, 0, (gloom - 1) * 140, 0, 1, () => K.gloom.fill(g, INK)), jaw); line(g, [[13, 27, 0.8], [18, 38, 2.4], [22, 51, 3.2], [15, 62, 2.6], [4, 67, 0.8]], PAPER);
    for (const [i, x] of [[0, -40], [1, 41]]) {
      const lid = Math.max(lerp(lerp(p.lid[i], 0.13 - 0.05 * i, up), -0.05, Math.max(lean, lit)), shut), dark = i === 1 || gloom > 0.5 || skin === PAPER;      // on white paper a white lid is no lid
      const small = 1 - off * 0.62, X = lerp(sx + x * Math.cos(gr), x, off), Y = lerp(gy + x * Math.sin(gr), 0, off);                                 // it was the glasses all along: what is so big is the picture in the lens, and it goes where the lens goes
      orb(g, X, Y, (i ? 35 : 33) * small, { lid, low: lerp(lerp(p.low[i], 0.04, up), 0, Math.max(lean, lit)), look: p.cross > 0.01 ? { x: lerp(look.x, i ? -1 : 1, p.cross), y: lerp(look.y, 0.5, p.cross) } : look, pupil: lerp(lerp(p.pupil, 0.2, lean), 0.12, lit), slant: p.slant * (i ? -1 : 1), dark, skin, dizzy: p.dizzy, spin: (i ? -1 : 1) * s.moodT * 9 * jig + i }, INK);
      if (glow) { dot(g, X, Y, 33, 33, glow); dot(g, X, Y, 3.4, 3.4, INK); }
    }
    at(g, sx, gy, gr, 1, () => glasses(g, t, off));
    // his eyebrows: ink where he is in the light, paper on everything that is black
    const brow = (i, color) => F.brow(g, i ? 43 : -42, -34, { up: p.brow[i][0] - (gloom > 0.5 ? 2 : 0) + lean * 10, ang: p.brow[i][1], arch: 0.4, w: 0.95, s: 1.02, flip: i ? -1 : 1 }, color);
    const high = clamp(p.brow[0][0] + lean * 10 - 6, 0, 24) * 1.7, line1 = (x, y, o) => hw(x, y > -112 ? lerp(y, Math.min(y, -100), clamp(high / 30)) : y, o);        // and when they go up, his hairline goes with them, until it is one straight line
    brow(0, INK); K.fringe.fill(g, INK, line1); if (gloom > 0.5) brow(0, PAPER); brow(1, PAPER);
    at(g, -56, -100 - high * 0.4, 0.3, 1, () => { for (const r of [-0.8, 0.8]) at(g, 0, 0, r, 1, () => K.plaster.draw(g, tint(HAIR, PAPER, LOUD.plaster), INK)); });
    if (p.lick > 0.03) {                                                // over the lip, past the nose, and into his own eye
      const l = 128 * p.lick, w = Math.sin(t * 11) * 5 * jig - p.turn * 40, y = 84 + m.top + m.open * 0.5; tube(g, [[4, y, 34], [6 + w * 0.2, y - 26, 36], [8 + w * 0.6, y - 26 - (l - 26) * 0.5, 38], [10 + w * 1.4, y - l, 32]], PAPER, { w: [2.4, 5.4], ink: INK, shade: -0.8, blunt: 1.15 }); line(g, [[4, y - 8, 1], [7 + w * 0.5, y - l * 0.45, 3.6], [9 + w * 1.1, y - l * 0.82, 0.6]], INK); F.drop(g, 11 + w * 1.4, y - l - 26 - (t * 1.4 % 1) * 40, 6 * Math.min(1, (t * 1.4 % 1) * 6, (1 - t * 1.4 % 1) * 5), -Math.PI / 2, PAPER, INK);
    }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-40, 0, 33], [41, 0, 34]], mouth: [2, 84, Math.max(26, m.w * 0.95)], chin: [4, 122 + dropJaw], brow: [2, -58, 58], top: [0, -96, 72, 60], k: 1 });
    if (p.sweat > 0.15) for (let i = 0; i < 5; i++) { const q = i % 2 ? 1 : -1, u = (t * 1.5 + i * 0.37) % 1; F.drop(g, q * (92 + u * 60), 20 - i * 9 - u * u * 110, (7.5 - i * 0.6) * p.sweat * (1 - u * 0.5), q > 0 ? -0.9 : -2.2, PAPER, INK); }
    if (p.bead > 0.05) { const u = (t * 0.36) % 1; F.drop(g, -70 + u * 10, 34 - u * u * 74, 10 * p.bead * Math.min(1, u * 5, (1 - u) * 6), -Math.PI / 2, PAPER, INK); }
    if (p.tear > 0.1) for (const q of [-1, 1]) for (const k of [0, 0.5]) { const u = (t * 0.9 + k) % 1; F.drop(g, q * (70 + u * 30), -4 - u * 120, 7 * p.tear * Math.min(1, u * 4, (1 - u) * 6), -Math.PI / 2, PAPER, INK); }
    g.restore();
    if (p.over < 0.5) armFront(g, t, s, p);
    g.restore(); if (R.sits === t) { g.fillStyle = INK; g.fillRect(-900, 4, 1800, 300); if (!Stage.view.side) wash(g, ROOM, PAPER, C.pale, (c) => R.edge.fill(g, c)); } R.sits = -1;      // in his room he hangs behind the bench. With GO! there is no room, and no bench
  }
  /* they slide up his nose, he twitches, they fall back */
  const slide = (t) => { const k = t % 5.2; return k < 3.6 ? smooth(0.6, 3.6, k) : k < 3.72 ? 1 - (k - 3.6) / 0.12 : 0; };
  /* two front teeth that do not touch. Clenched, there is a second row under them */
  function front2(g, m) {
    if (m.open < 5 || !((m.tooth || 0) > 0)) return; const W = m.w, top = m.top || 0, k = (m.skew || 0) * W * 0.6, x = k * 0.5, grit = clamp(m.grit || 0), h = lerp(m.tooth, m.open * 0.52 + 3, grit) * 0.95, low = (top + m.open - (m.l + m.r) * 0.125) / 0.75;
    g.save(); g.beginPath(); g.moveTo(-W, m.l); g.quadraticCurveTo(k, 2 * top - (m.l + m.r) / 2, W, m.r); g.bezierCurveTo(W * 0.95, lerp(m.r, low, 0.98), -W * 0.95, lerp(m.l, low, 0.98), -W, m.l); g.closePath(); g.clip();        // the same mouth as F.mouth has
    if (grit < 0.5) line(g, [[x, top - 4, 4.4], [x + 0.5, top + h + 1, 5.6]], INK);
    else { for (const [u, w] of W < 28 ? [[0, 4]] : [[-0.52, 3], [0, 4.6], [0.52, 3]]) line(g, [[u * W + x * (1 - Math.abs(u)), top - 30, w], [u * W + x * (1 - Math.abs(u)), top + m.open + 4, w]], INK); const mid = top + m.open * 0.5; line(g, [[-W, lerp(m.l, mid, 0.3), 2.4], [x, mid, 4], [W, lerp(m.r, mid, 0.3), 2.4]], INK); }
    g.restore();
  }
  function glasses(g, t, off) {
    const loose = off > 0.5;
    g.lineWidth = 6; g.strokeStyle = INK; for (const [x, r] of [[-40, 37], [41, 39]]) { g.beginPath(); g.arc(x, 0, r, 0, TAU); g.stroke(); }
    const bow = (r, a, b, w) => { const q = []; for (let i = 0; i <= 8; i++) { const k = i / 8, z = lerp(a, b, k); q.push([41 + Math.cos(z) * r, Math.sin(z) * r, 0.5 + w * Math.pow(Math.sin(k * Math.PI), 0.8)]); } line(g, q, PAPER); };      // on the dark side the rim is only where the light finds it
    bow(43, -1.7, 1.5, 4.6);
    line(g, [[-7, -4, 5], [0, -11, 6], [6, -4, 5]], INK); at(g, 0, -9, 0.1, 1, () => { K.tape.draw(g, PAPER); });     // tape
    if (loose) for (const [x, d] of [[-76, -1], [80, 1]]) line(g, [[x, -2, 4], [x + d * 26, -8, 4], [x + d * 40, 6, 3]], INK);
    const k = (t * 0.8) % 3; if (k < 0.4 || loose) for (const x of [-40, 41]) { g.save(); g.beginPath(); g.arc(x, 0, 33, 0, TAU); g.clip(); g.fillStyle = PAPER; const u = loose ? 0 : lerp(-60, 60, k / 0.4); g.beginPath(); g.moveTo(x + u - 4, -40); g.lineTo(x + u + 14, -40); g.lineTo(x + u - 14, 40); g.lineTo(x + u - 32, 40); g.fill(); g.restore(); }
  }
  const paw = (c) => ({ fill: c, ink: INK });
  const sleeve = (g, q) => tube(g, q, INK, { ink: tint(CLOTH, PAPER, LOUD.trim), w: [2, 6], shade: 2.5, round: 1, blunt: 0.4, step: 11 });
  function armFront(g, t, s, p) {
    // He hangs upside down, so what is on the right is his right hand, its palm towards us and the thumb on the side of his face. HANGS: thumb and index finger meet at `tip`, wherever the apple is, and the wrist goes where they need it
    const hx = p.hand[0], hy = p.hand[1] + Math.sin(t * 1.5) * 2, [ex, ey] = p.elbow, w = p.wrist + Math.sin(t * 1.75 + 1) * 0.03, c = Math.cos(w), d = Math.sin(w), k = 0.92, tip = [hx + k * (-13 * c + 88 * d), hy + k * (-13 * d - 88 * c)], pin = smooth(0.4, 0.8, p.hold), [px, py] = F.hand.TIP, x = lerp(hx, tip[0] + k * (px * c + py * d), pin), y = lerp(hy, tip[1] + k * (px * d - py * c), pin);
    // One black sleeve, like the other one. The cuff lies square across the end of it, as wide as the sleeve, and the hand bends out of the cuff
    const wx = x - d * 17, wy = y + c * 17, el = Math.hypot(ex - wx, ey - wy) || 1, ux = (ex - wx) / el * 0.6 - d * 0.4, uy = (ey - wy) / el * 0.6 + c * 0.4, ul = Math.hypot(ux, uy) || 1, nx = ux / ul, ny = uy / ul, far = Math.min(120, el * 0.55);
    if (ey > -390) sleeve(g, [[60, p.drop > 40 ? -580 : -1100, 92], [70, -500, 92], [96, -390, 86], [ex - 16, ey - 60, 86], [ex, ey, 88]]);        // most of the time his elbow is above the picture. When he falls the sleeve ends inside him, or a black post would come down after his feet
    sleeve(g, [[ex, ey, 88], [wx + nx * far, wy + ny * far, 74], [wx + nx * 4, wy + ny * 4, 58]]);

    // by its stem. It would only have to be let go of
    const r = 38, z = r / 60, held = smooth(0.7, 1, p.hold), sway = Math.sin(t * 1.75 + 2) * 0.12 + (1 - p.hold) * Math.sin(t * 2) * 0.6, ax = lerp(p.free[0], tip[0] - z * (12 * Math.cos(sway) + 84 * Math.sin(sway)), held), ay = lerp(p.free[1], tip[1] + z * (84 * Math.cos(sway) - 12 * Math.sin(sway)), held);        // it waits where it is until the hand is nearly there, or it would fly to his chin to fetch the hand. Then it swings from the two fingertips
    const fruit = () => at(g, ax, ay, sway, z, () => { A.stem.fill(g, INK); if (held) line(g, [[5, -66, 6], [9, -80, 7.5], [15, -96, 9]], INK); A.leaf.draw(g, tint(LEAF, PAPER, C.accent), INK); ripe(g, (c) => A.body.draw(g, c, INK)); A.body.within(g, () => A.dark.fill(g, INK)); if (wet.glow > 0) { g.save(); g.globalAlpha *= wet.glow; A.shine.fill(g, PAPER); g.restore(); } });
    const bk = clamp(p.back) * 2 - 1;        // it turns over on the way
    at(g, x, y, w, k * (bk < 0 ? Math.min(-0.45, bk) : Math.max(0.45, bk)), () => wash(g, SKIN, PAPER, LOUD.skin, (q) => F.hand(g, pin ? { ...p.fingers, pinch: pin } : p.fingers, paw(q), { long: 1.2, slim: 0.96, shade: false, back: bk > 0, away: bk > 0, prop: held ? () => { g.save(); g.scale(-1 / k, 1 / k); g.rotate(-w); g.translate(-x, -y); fruit(); g.restore(); } : null })), k);
    at(g, wx, wy, Math.atan2(ny, nx) + Math.PI / 2, k, () => { tube(g, [[-28, 0, 22], [28, 0, 22]], tint(CLOTH, PAPER, LOUD.cloth), { ink: INK, w: [1.8, 4], round: 1, blunt: 0.4 }); for (const u of [-22, -11, 0, 11, 22]) line(g, [[u, -9, 1], [u + 1, 9, 2.6]], INK); });
    if (!held) fruit();
  }
  /* he has gone. one shoe has not */
  function shoeLeft(g, t, drop) { const k = clamp((drop - 40) / 200), a = Math.sin(t * 2.3) * 0.3; at(g, -70, -420, a * k, 1, () => { line(g, [[2, -20, 3.4], [6, 120, 3], [0, 196, 3]], INK); for (const d of [-1, 1]) line(g, [[0, 200, 3], [d * 20, 186, 3.4], [d * 22, 204, 3], [2, 204, 2]], INK); at(g, 2, 226, 0.34, 1.05, () => { K.shoe.draw(g, PAPER, INK); K.shoeIn.fill(g, INK); K.sole.fill(g, INK); }); }); }

  /* A hand on the page rests most of the time. key: the numbers it depends on (null: it is not at rest). As long as they stay what they were it is one stamp, on the very pixels it was painted on, and while they move it is drawn. box: [left, top, right, bottom] of it.
     One small canvas, there from the first rehearsal on. Whoever has bent the brush (the map by night, a head cut off its body) gets the drawing itself */
  function hold(list) {
    let cv = null, was = null, on = null, x = 0, y = 0, e = 0, f = 0; const own = Object.prototype.hasOwnProperty, near = (p, q) => !!p && p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) < 0.004);
    const h = { bake() {}, free() { if (cv) BT.Ink.drop(cv); cv = was = on = null; }, draw(g, key, box, paint) {
      if (!key || own.call(g, 'drawImage') || own.call(g, 'save')) { was = null; paint(g); return; } const v = Stage.view, m = g.getTransform(), k = [m.a * 99, m.b * 99, m.c * 99, m.d * 99, v.W, v.H, v.dpr, v.cx, Stage.epoch || 0].concat(key);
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
  /* what does not bend is painted once, and then it is a picture */
  const print = (list, draw, box, zoom = 1) => { const q = F.sprite(draw, box, { still: true, zoom }); list.push(q); return q; };

  /* A hand that has hold of the page, seen from this side: the arm comes from above, four fingers are bent over the edge, the thumb is on the other side of the paper.
     0,0 is on the edge under the knuckles. lean: how far the wrist lies over to the right. c {fill, ink, nail, nails}. o: long, drum(i) lifts finger i (3 is the index), grab 0..1 clings, free: it is in the air, and the thumb shows
     It is a right hand. left: the other one, for whoever hangs upside down: then the hand on the left is the left one, and its thumb is on the outside */
  const OVER = [[-35, -45, 0, -47, 23, 20.5], [-12, -17, 2, -18, 34, 24], [12.5, 12.5, 3, 12.5, 39, 25], [36, 40, 1, 43, 31, 23]];       // along the knuckles, the joint on the edge, the tip, how thick
  const wristOf = (x, y, k, lean) => [x + Math.sin(lean) * 66 * k, y - (42 + Math.cos(lean) * 66) * k];
  function holds(g, x, y, k, lean, c, o = {}) {
    if (o.left) { g.save(); g.translate(x, y); g.scale(-1, 1); holds(g, 0, 0, k, -lean, c, { ...o, left: false }); g.restore(); return; }
    const { fill, ink, nail } = c, lift = o.drum || (() => 0), grab = o.grab || 0, long = o.long || 1, slim = o.slim || 1, cs = Math.cos(lean), sn = Math.sin(lean), turn = (a, b) => [a * cs - b * sn, -42 + a * sn + b * cs];
    const side = (h, s, M) => { const n = s.length - 1, d = M[n >> 1][0] > 0 ? 1 : -1; h.beginPath(); for (let i = 0; i <= n; i++) { const z = (0.5 - 0.2 * Math.sin(Math.min(1, i / n * 1.15) * Math.PI)) * s[i][2] * d; h.lineTo(s[i][0] + M[i][0] * z, s[i][1] + M[i][1] * z); } for (let i = n; i >= 0; i--) h.lineTo(s[i][0] + M[i][0] * s[i][2] * 0.7 * d, s[i][1] + M[i][1] * s[i][2] * 0.7 * d); h.closePath(); h.fillStyle = ink; h.fill(); };
    const q = { w: [2, 4.4], shade: 0.85, ink, blunt: 1.05, root: 36, inside: side }, half = (y0, fn) => { g.save(); g.beginPath(); g.rect(-160, y0, 320, 170); g.clip(); fn(); g.restore(); };
    at(g, x, y, 0, k, () => {
      const P = OVER.map(([a, jx, jy, tx, ty, w0], i) => { const u = lift(i), s = (i - 1.4) * grab * 3, w = w0 * slim, [kx, ky] = i < 3 ? turn(a, 0) : turn(a - 1.5, -5); return { u, w, kx, ky, r: i < 3 ? 1 : 0.86, jx: jx + s * 0.4, jy: jy - 5 * u, tx: tx + s, ty: ty * long - w * 0.42 - 19 * u + 3 * grab }; });
      const finger = (f, col, z, dx = 0, dy = 0) => tube(g, [[f.kx + dx, f.ky + dy, f.w * f.r], [f.jx + dx, f.jy + dy, f.w * 1.07], [f.tx + dx, f.ty + dy, f.w * 0.84]], col, z);
      if (!o.free) half(1, () => { for (const f of P) finger(f, ink, { w: [0, 0], blunt: 1.05 }, 4 + 8 * f.u, 5 + 6 * f.u); });
      const thumb = () => { const [ax, ay] = turn(22, -34), [bx, by] = turn(50, -20); tube(g, [[ax, ay, 24], [bx, by, 21.5], [bx + 9 - 6 * sn, by + 23, 19], [bx + 4 - 10 * sn, by + 46, 14]], fill, q); };
      if (o.free) thumb();
      at(g, 0, -42, lean, 1, () => { A.paw.draw(g, fill, ink); A.paw.within(g, () => at(g, 0, 0, -lean, 1, () => A.pawSh.fill(g, ink))); });
      for (const f of P) {
        const w = f.w; finger(f, fill, q);
        if (c.nails) { dot(g, f.tx, f.ty + w * 0.02, w * 0.31, w * 0.4, ink); dot(g, f.tx, f.ty + w * 0.04, w * 0.31 - 2.4, w * 0.4 - 2.4, nail); }
      }
      for (let i = 0; i < 3; i++) { const a = P[i], b = P[i + 1], m = (u, w) => [(lerp(a.kx, a.jx, u) + a.w / 2 + lerp(b.kx, b.jx, u) - b.w / 2) / 2, (lerp(a.ky, a.jy, u) + lerp(b.ky, b.jy, u)) / 2, w]; line(g, [m(0.02, 0.8), m(0.38, 5.5), m(0.9, 0.8)], ink); }       // between two fingers there is one clean cut
    });
  }
  /* where the hand is: upright on the corner of the page. Across it is the lower edge of their window, and the last finger lies right beside your heart (with a left thumb the hand is between your pockets and the candy). half: from its middle to that finger, most: further right it would be in front of a face */
  const seat = (dx, dy, half, most) => { const v = Stage.view, q = corner(dx, dy); if (v.side) q.x = Math.min(most, v.flip ? (v.rest - v.cx + 46 * v.z) / v.s : (v.rest - v.cx - 9 * v.z) / v.s + half); return q; };
  function studentHand(g, t, s) {
    const p = kid(s, t), up = smooth(0, 1, s.lift), k = 0.9, v = Stage.view, q = seat(52, v.side ? 7 : -2, 52, -105), gone = up > 0.985; if (gone && p.over < 0.5) return;
    if (!gone) {
      const x = q.x - up * 20, y = q.y - up * (v.side ? Math.max(300, q.y - v.t + 50) : 300) - (p.drop > 40 ? p.drop - 40 : 0) + (s.hurt || 0) * 4, free = up > 0.04 || p.drop > 30, lean = 0.1 + Math.sin(t * 1.1) * 0.02 * (free ? 3 : 1), [wx, wy] = wristOf(x, y, k, lean), beat = (i) => (p.steps > 0 && !s.morph && !s.calm ? Math.max(0, Math.sin(t * 2.6 * Math.min(2, p.steps) + i * 0.8) - 0.55) * 1.5 : 0);
      const e = v.side ? Math.max(0, q.x + 148) : 0; sleeve(g, [[wx - 74 - e * 1.6, wy - 390, 108], [wx - 42 - e, wy - 190, 90], [wx + 1, wy + 4, 60]]);      // e: over a narrow window the hand lies further in, and the arm goes past his glasses, not over them
      wash(g, SKIN, PAPER, LOUD.skin, (c) => holds(g, x, y, k, lean, paw(c), { left: true, grab: p.press, free, drum: beat }));
      const c = Math.cos(lean), d = Math.sin(lean); tube(g, [[wx - 30 * c, wy + 2 - 30 * d, 25], [wx + 30 * c, wy + 2 + 30 * d, 25]], tint(CLOTH, PAPER, LOUD.cloth), { ink: INK, w: [1.8, 4], round: 1, blunt: 0.4 }); for (const u of [-24, -12, 0, 12, 24]) line(g, [[wx + u * c, wy - 8 + u * d, 1], [wx + u * c + 1, wy + 12 + u * d, 2.6]], INK);
    }
    if (p.over >= 0.5) armFront(g, t, s, p);
  }
  function morphBeat(g, t, p, s) {
    const k = (p - 0.2) / 0.14; if (k < 0 || k > 1) return; const y = k < 0.45 ? lerp(-460, -34, (k / 0.45) * (k / 0.45)) : -34 - Math.sin((k - 0.45) / 0.55 * Math.PI) * 60 + (k - 0.45) * 60, x = k < 0.45 ? 2 : 2 + (k - 0.45) * 190;
    if (k < 0.45) for (const d of [-26, 0, 26]) line(g, [[x + d, y - 230, 0.6], [x + d, y - 110, 9], [x + d, y - 40, 0.6]], C.hot);
    apple(g, x, y, 46, k < 0.45 ? 0 : (k - 0.45) * 5, { sq: k < 0.45 ? -1 : k < 0.55 ? 2.6 : 0 });
    if (k > 0.42 && k < 0.7) for (let i = 0; i < 7; i++) spark(g, 2 + Math.cos(i * 0.9 + 3.3) * 120 * (k - 0.2) * 1.6, -40 + Math.sin(i * 0.9 + 3.3) * 90 * (k - 0.2) * 1.6, 17 * (1 - (k - 0.42) / 0.28), i % 2 ? C.hot : C.pale, i);
  }

  /* ================================================================ ORCHARD
     Night, a large moon behind his profile, and on it the wheels and rings he says it all runs on. Rows of black trees, and one with a light on it: that one.
     In phase two gravity turns over: the orchard hangs from above, and the moon has come up to see, from below and much too near. What fell goes on falling, the other way.
     Both are mirrored about the same line as he is (MIRROR), so that the trees hang as far down as they stood up. */
  const SHADE = { night: '#19133c', dusk: '#281e6b', lit: '#8a80dd', rust: '#31091a', blood: '#8a141c', moss: '#15393a', leaf: '#3f9a80' }, MIRROR = -372, MOON = [160, -194, 170];
  const ring = (x, y, r, a0, a1, n, sq = 1, rot = 0, j = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n), q = r * (1 + j * F.hash(i * 5 + n)), u = Math.cos(a) * q, v = Math.sin(a) * q * sq; return `${num(x + u * Math.cos(rot) - v * Math.sin(rot))},${num(y + u * Math.sin(rot) + v * Math.cos(rot))}`; }).join(' ');
  const wood = (v) => (v.r > 330 ? [314, 1] : v.side ? [v.r - 16, 0.66] : [v.r - 22, 0.7]);             // where the tree stands, and how near
  const HILL = '-960,-20! -760,-58 -560,-40 -420,-62 -300,-46 -180,-30 0,-48 90,-56 190,-40 300,-58 400,-64 520,-40 700,-60 960,-30! 960,60! -960,60!';
  /* an old tree without a leaf on it. lit: the side of it the moon can see */
  function bare(g, x, y, k, d, c, lit) {
    at(g, x, y, 0, k, () => {
      const limbs = ['0,10,30 -4,-50,19 6,-100,15 -4,-150,9 -20,-196,1.4', '2,-84,13 34,-118,9 50,-160,5 82,-186,1', '40,-130,6 70,-136,4 96,-156,.8', '-2,-112,11 -36,-140,7 -46,-176,4 -74,-204,.8', '-30,-136,6 -62,-134,4 -84,-148,.8', '0,-140,6 20,-180,4 18,-222,.8'].map((q) => put(q, 0, 0, d, 1));
      for (const q of limbs) brush(q, { rough: 1.2 }).fill(g, c);
      if (lit) for (const q of ['8,0,2.4 4,-48,3.4 11,-98,2.4', '38,-122,1.4 54,-162,2.4 82,-187,.8', '-32,-140,1 -42,-176,2 -72,-204,.6']) brush(put(q, 0, 0, d, 1), { rough: 0.8, dry: 0.15 }).fill(g, lit);
    }, k);
  }
  /* the tree. everybody knows what happened under it, and he has hung a lamp in it since */
  function lamp(g, x, y, k, over) {
    const [glow, dark, leaf, hi, fruit] = over ? [SHADE.rust, '#4d0d18', SHADE.blood, C.hot, C.accent] : ['#102a31', SHADE.moss, SHADE.leaf, C.accent, C.hot];
    at(g, x, y, 0, k, () => {
      blot(ring(0, -134, 96, 0, TAU * 0.95, 18, 0.94, 0, 0.05), { rough: 1.6 }).fill(g, glow); feather(ring(0, -134, 93, TAU, 0, 30, 0.94), { n: 62, len: [10, 46], w: 9, flat: 1 }).fill(g, glow);
      brush('-4,14,34 2,-30,21 -3,-76,17 4,-120,11', { rough: 1.3 }).fill(g, C.ink); brush('0,-60,11 28,-88,8 46,-112,4', { rough: 1 }).fill(g, C.ink); brush('0,-70,10 -28,-96,7 -42,-116,3', { rough: 1 }).fill(g, C.ink); brush('9,4,2.6 9,-30,3.6 6,-70,2', { rough: 0.8, dry: 0.2 }).fill(g, leaf);
      const crown = '-70,-96! -84,-118 -74,-146 -56,-150! -56,-178 -30,-196 -10,-186! 8,-206 42,-196 48,-172! 74,-172 88,-142 72,-120! 78,-98 52,-82 34,-92! 16,-76 -12,-78 -20,-92! -40,-78 -62,-80';
      blot(crown, { rough: 2.2 }).fill(g, C.ink); at(g, 4, 0, 0, 1, () => blot(put(crown, 0, -138 + 138 * 0.9, 0.9, 0.9), { rough: 2 }).fill(g, dark));
      const Q = rnd(812 + over); for (let i = 0; i < 58; i++) { const a = Q() * TAU, r = Math.sqrt(Q()) * 66, u = 6 + Math.cos(a) * r, w = -138 + Math.sin(a) * r * 0.84, near = clamp((u * 0.8 - (w + 138)) / 90 + 0.5); blot(put('-10,0! -2,-6 11,-1! 2,5', u, w, 1, 1, -0.5 + Q() * 1.4), { rough: 0.6 }).fill(g, Q() < near * 0.5 ? hi : Q() < 0.35 ? C.ink : leaf); }
      for (const [u, w, q] of [[-44, -112, 9], [-22, -158, 8], [18, -104, 10], [44, -142, 9], [56, -104, 8]]) { dot(g, u, w, q + 3, q + 3, C.ink); dot(g, u, w, q, q, fruit); brush(`${u},${w - q + 2},1.6 ${u + 3},${w - q - 7},2.2`, { rough: 0.3 }).fill(g, C.ink); dot(g, u + q * 0.35, w - q * 0.3, q * 0.2, q * 0.34, C.pale, 0.4); }
    }, k);
  }
  /* Pisa. He is not allowed up there any more */
  function tower(g, x, y, k, c, lit) {
    at(g, x, y, 0.13, k, () => { for (let i = 0; i < 6; i++) {
      const b = -i * 40, w = 38 - i * 1.6; blot(`${-w},${b - 36}! ${w},${b - 36}! ${w},${b}! ${-w},${b}!`, { rough: 1 }).fill(g, c); blot(`${-w * 0.1},${b - 35}! ${-w + 2},${b - 35}! ${-w + 2},${b - 1}! ${-w * 0.3},${b - 1}!`, { rough: 1.6 }).fill(g, lit);
      for (let j = 0; j < 4; j++) { const u = -w + 12 + j * (w * 2 - 24) / 3; blot(`${u - 5},${b - 4}! ${u - 5},${b - 20} ${u},${b - 27} ${u + 5},${b - 20} ${u + 5},${b - 4}!`, { rough: 0.4 }).fill(g, C.ink); } blot(`${-w - 5},${b - 40}! ${w + 5},${b - 40}! ${w + 4},${b - 34}! ${-w - 4},${b - 34}!`, { rough: 0.6 }).fill(g, c);
    } }, k);
  }
  /* everything that stands in the ground. over: everything that hangs from it */
  function orchard(g, v, over) {
    const far = over ? '#150812' : '#120e26', rim = over ? SHADE.blood : SHADE.dusk, Q = rnd(3320);
    blot('-960,-40! -700,-76 -470,-64 -300,-80 -120,-66 60,-78 240,-68 420,-84 640,-66 960,-78! 960,40! -960,40!', { rough: 1.6, step: 9 }).fill(g, far);
    for (let x = -900; x < 920; x += 66) { const u = x + Q.range(-7, 7), k = Q.range(0.78, 1.05); brush(`${u},-66,8 ${u + 1},-112,5`, { rough: 0.6 }).fill(g, far); blot(put('-24,0! -30,-16 -18,-32 2,-38 20,-32 29,-14 22,2! 0,-4', u, -112, k), { rough: 1.8 }).fill(g, far); const d = u < MOON[0] ? 1 : -1; brush(put('4,-36,.6 20,-29,2.6 27,-13,1', u, -112, k * d, k), { rough: 0.8, dry: 0.3 }).fill(g, rim); }      // in rows, like everything that belongs to him
    tower(g, 580, -50, 1.15, over ? SHADE.blood : SHADE.dusk, over ? SHADE.rust : SHADE.night); tower(g, -600, -50, 1.05, over ? SHADE.blood : SHADE.dusk, over ? SHADE.rust : SHADE.night);
    const [x, k] = wood(v); for (const [u, z, d] of [[-262, 1.06, -1], ...(over ? [[v.r > 330 ? 250 : 206, 0.86, -1], [-170, 0.8, 1], [70, 0.9, 1]] : []), [446, 1.2, -1], [-430, 1.3, 1], [-760, 1.1, -1], [740, 1.05, 1]]) bare(g, u, -36, z, d, C.ink, rim);
    blot(HILL, { rough: 2, step: 8 }).fill(g, C.ink); feather(HILL.split(' ').slice(1, 14).join(' ').replace(/!/g, ''), { n: 150, len: [6, 22], w: 6, dir: -1.45, flat: 1 }).fill(g, C.ink);
    at(g, x, -50, 0, k, () => { hatch('-96,16! -40,2 40,0 92,10! 50,30 -50,34', { a: 0.06, s: 6, w: 2.2, fray: 16 }).fill(g, over ? SHADE.blood : SHADE.leaf); dot(g, -38, 6, 10, 10, C.ink); dot(g, -38, 5, 7.6, 7.6, over ? C.accent : C.hot); }, k);          // that one has fallen already
  }
  function paintSky(g, v) {
    const [mx, my, mr] = MOON; seed(33000); g.fillStyle = C.ink; g.fillRect(-960, -900, 1920, 2400);
    const Q = rnd(331); for (let i = 0; i < 90; i++) { const x = Q.range(-900, 900), y = Q.range(-420, -90), r = Q.range(0.9, 2.3); if (Math.hypot(x - mx, y - my) > mr + 50) blot(`${x},${y - r * 2.4}! ${x + r},${y}! ${x},${y + r * 2.4}! ${x - r},${y}!`, { rough: 0 }).fill(g, i % 5 ? SHADE.dusk : SHADE.lit); }
    blot(ring(mx, my, mr + 30, 0, TAU * 0.97, 24, 1, 0, 0.03), { rough: 1.8, step: 8 }).fill(g, SHADE.night); feather(ring(mx, my, mr + 27, TAU, 0, 44), { n: 120, len: [14, 62], w: 10, flat: 1 }).fill(g, SHADE.night);
    // the rings. It would all run like this, if everybody did as he was told
    for (const [r, sq, rot, w] of [[250, 0.34, -0.42, 2.6], [352, 0.42, -0.42, 3.4], [366, 0.42, -0.42, 1.5]]) brush(ring(mx, my, r, 0, TAU, 60, sq, rot).split(' ').map((q, i) => q + ',' + (w * (1 + 0.3 * F.hash(i)))).join(' '), { rough: 0.7, step: 9 }).fill(g, SHADE.dusk);
    const ball = blot(ring(mx, my, mr, 0, TAU * 0.97, 30), { rough: 1.1, step: 7 }); ball.fill(g, C.deep); g.save(); ball.clip(g);
    blot(ring(mx + 62, my - 40, mr + 18, 0.5, 4.3, 16) + ` ${mx - 300},${my - 220}! ${mx - 300},${my + 300}! ${mx + 200},${my + 300}!`, { rough: 1.6 }).fill(g, SHADE.dusk); feather(ring(mx + 62, my - 40, mr + 20, 4.3, 0.5, 26), { n: 64, len: [12, 50], w: 10, flat: 1, dir: -0.55 }).fill(g, SHADE.dusk);
    for (const [x, y, r] of [[96, -52, 17], [-44, 78, 26], [34, 96, 12], [-92, -18, 15], [118, 30, 10], [-30, -128, 13], [60, 30, 8]]) { dot(g, mx + x, my + y, r, r * 0.8, SHADE.dusk, 0.3); brush(ring(mx + x, my + y, r, -0.9, 1.9, 8, 0.8, 0.3).split(' ').map((q, i) => q + ',' + (1 + 2.4 * Math.sin(i / 8 * Math.PI))).join(' '), { rough: 0.5 }).fill(g, SHADE.night); }
    g.restore(); brush(ring(mx, my, mr - 4, -1.5, 1.15, 26).split(' ').map((q, i) => q + ',' + (0.6 + 4.6 * Math.sin(i / 26 * Math.PI))).join(' '), { rough: 0.9, dry: 0.12 }).fill(g, SHADE.lit);
    for (const q of ['40,-322! 130,-334 250,-322 372,-330! 300,-312 200,-306 120,-310']) { blot(q, { rough: 1.8 }).fill(g, C.ink); }
    orchard(g, v, 0);
  }
  function paintOver(g, v) {
    seed(33050); g.fillStyle = C.ink; g.fillRect(-960, -900, 1920, 2400); const mx = -10, my = 424, mr = 610;
    const Q = rnd(337); for (let i = 0; i < 70; i++) { const x = Q.range(-900, 900), y = Q.range(-330, 0), r = Q.range(0.9, 2.1); blot(`${x},${y - r * 3.4}! ${x + r},${y}! ${x},${y + r * 3.4}! ${x - r},${y}!`, { rough: 0 }).fill(g, i % 5 ? SHADE.dusk : SHADE.blood); }
    for (const [r, c, n, l] of [[112, '#3f0d1d', 170, 96], [36, '#6b1420', 230, 54]]) { blot(ring(mx, my, mr + r, Math.PI, TAU, 50, 1, 0, 0.006) + ' 760,800! -780,800!', { rough: 2, step: 9 }).fill(g, c); feather(ring(mx, my, mr + r - 3, Math.PI, TAU, 60), { n, len: [14, l], w: 12, flat: 1 }).fill(g, c); }
    const ball = blot(ring(mx, my, mr, Math.PI, TAU, 60) + ' 600,800! -620,800!', { rough: 1.3, step: 8 }); ball.fill(g, SHADE.dusk); g.save(); ball.clip(g);
    for (const [x, y, r] of [[-306, -46, 34], [300, -50, 40], [-226, -92, 15], [232, -104, 13], [-380, 20, 30], [392, -2, 26], [-120, -100, 30], [110, -90, 24], [-470, 90, 40], [500, 100, 40], [352, -96, 8]]) { dot(g, x, y, r, r * 0.46, C.ink, x * 0.0016); brush(ring(x, y, r + 2, 0.4, 2.8, 8, 0.46, x * 0.0016).split(' ').map((q, i) => q + ',' + (0.8 + 3.4 * Math.sin(i / 8 * Math.PI))).join(' '), { rough: 0.6 }).fill(g, C.deep); }
    for (const q of ['-250,-158,1 -262,-110,6 -240,-76,4 -268,-30,7 -250,20,3', '262,-150,1 250,-112,5 276,-80,4 262,-40,6 290,10,3', '-356,-80,1 -344,-40,5 -360,-10,2']) brush(q, { rough: 1.4, step: 5 }).fill(g, C.ink);
    blot(ring(mx, my, mr - 186, Math.PI, TAU, 50, 1, 0, 0.006) + ' 420,900! -440,900!', { rough: 2, step: 9 }).fill(g, C.ink); feather(ring(mx, my, mr - 189, Math.PI, TAU, 50), { n: 150, len: [14, 70], w: 12, flat: 1 }).fill(g, C.ink);       // and the rest of it is in the dark
    g.restore(); brush(ring(mx, my, mr - 2, Math.PI + 0.3, TAU - 0.3, 60).split(' ').map((q, i) => q + ',' + (1 + 4.4 * Math.sin(i / 60 * Math.PI))).join(' '), { rough: 1.1, dry: 0.1 }).fill(g, C.hot);
    g.fillStyle = C.ink; g.fillRect(-960, 620, 1920, 900); g.save(); g.translate(0, MIRROR); g.scale(1, -1); orchard(g, v, 1); g.fillStyle = C.ink; g.fillRect(-960, 20, 1920, 700); g.restore();
  }
  /* things that were in the room when the floor stopped being in charge. All of them have been up there since */
  function buildOrchard() {
    seed(33500); W = { sprites: [] }; const ink = C.ink, lit = SHADE.lit, bit = (box, draw) => { const q = F.sprite(draw, box, { still: true }); W.sprites.push(q); return q; }, f = (q, w) => form(q, { w: w || [2.4, 6], shade: LEFT, rough: 0.5 });
    // 0.7734. Turn a calculator over
    W.calc = bit([-34, -46, 34, 46], (g) => {
      f('-28,-38! 28,-38! 28,38! -28,38!').draw(g, lit, ink); blot('-28,-38! -18,-38! -15,38! -28,38!').fill(g, SHADE.dusk); g.fillStyle = ink; g.fillRect(-15, -31, 38, 19);
      const seg = { 0: 'abcdef', 7: 'abc', 3: 'abgcd', 4: 'fgbc' }, G = { a: [0, 0, 5, 1.6], b: [4, 0, 1.6, 6.4], c: [4, 6, 1.6, 6.4], d: [0, 11, 5, 1.6], e: [-0.6, 6, 1.6, 6.4], f: [-0.6, 0, 1.6, 6.4], g: [0, 5.6, 5, 1.6] };
      g.fillStyle = C.accent; [0, 7, 7, 3, 4].forEach((n, i) => { const x = -13 + i * 7.3 + (i ? 1.4 : 0); for (const k of seg[n]) g.fillRect(x + G[k][0], -28 + G[k][1], G[k][2], G[k][3]); }); g.fillRect(-6, -18, 1.8, 1.8); for (let i = 0; i < 9; i++) { g.fillStyle = i === 8 ? C.hot : ink; g.fillRect(-11 + (i % 3) * 12, -6 + ((i / 3) | 0) * 14, 8, 9); }
    });
    W.shoe = bit([-52, -42, 50, 42], (g) => { f('-34,-26! -10,-28! 0,-12 22,-4 40,6 40,18! -38,18! -40,-4').draw(g, SHADE.blood, ink); blot('-40,-10! -16,-6 -8,18! -40,20!').fill(g, ink); f('-42,14! 42,14! 40,26! -40,26!', [1.6, 3]).draw(g, lit, ink); for (const q of ['-8,-20,3 8,-24,2', '-2,-13,3 14,-17,2', '6,-7,3 22,-10,2', '-30,-26,2 -44,-34,2.4 -36,-20,2 -48,-14,1']) brush(q).fill(g, lit); });
    W.cone = bit([-46, -50, 46, 46], (g) => { f('-8,-42! 8,-42! 26,28! -26,28!').draw(g, SHADE.blood, ink); blot('-8,-42! -1,-42! -8,28! -26,28!').fill(g, ink); f('-14,-14! 14,-14! 19,6! -19,6!', [1, 1.6]).draw(g, lit, ink); f('-38,28! 38,28! 38,38! -38,38!').draw(g, SHADE.blood, ink); });
    // nobody has looked in the box. until somebody does, the cat is both
    const box = (g, open) => { if (open) f('-34,-14! -50,-34! -20,-28! -8,-14!').draw(g, lit, ink); f('-34,-14! 34,-14! 32,34! -32,34!').draw(g, lit, ink); blot('-34,-14! -12,-14! -14,34! -32,34!').fill(g, SHADE.dusk); if (open) f('34,-14! 50,-34! 20,-28! 8,-14!').draw(g, lit, ink); write(g, '?', 11, 11, 34, ink, 0, 'Display'); };
    W.box = bit([-56, -44, 56, 42], (g) => box(g, false)); W.boxOpen = bit([-56, -44, 56, 42], (g) => box(g, true));
    W.cat = [0, 1].map((alive) => bit([-30, -34, 30, 20], (g) => { blot('-22,18! -24,-8 -20,-30! -9,-19 9,-19 20,-30! 24,-8 22,18!', { rough: 0.7 }).fill(g, ink); g.lineWidth = 3.4; g.strokeStyle = alive ? C.accent : C.pale; g.lineCap = 'round'; for (const x of [-10, 10]) { g.beginPath(); if (alive) g.arc(x, -4, 5, 0, TAU); else { g.moveTo(x - 5, -9); g.lineTo(x + 5, 1); g.moveTo(x + 5, -9); g.lineTo(x - 5, 1); } g.stroke(); } }));
    const cog = (r, n) => bit([-r - 14, -r - 14, r + 14, r + 14], (g) => { const q = []; for (let i = 0; i < n; i++) for (const [a, d] of [[0, 0], [0.2, 11], [0.52, 11], [0.72, 0]]) { const b = (i + a) / n * TAU; q.push(`${num(Math.cos(b) * (r + d))},${num(Math.sin(b) * (r + d))}!`); } blot(q.join(' '), { rough: 0.9 }).fill(g, SHADE.dusk); dot(g, 0, 0, r - 11, r - 11, ink); for (let i = 0; i < 5; i++) at(g, 0, 0, i * TAU / 5, 1, () => brush(`0,0,15 ${r * 0.5},2,9 ${r - 6},0,15`, { rough: 1 }).fill(g, SHADE.dusk)); dot(g, 0, 0, r * 0.3, r * 0.3, SHADE.dusk); dot(g, 0, 0, r * 0.13, r * 0.13, ink); });
    W.cogs = [cog(60, 14), cog(33, 8)];
    W.planets = [[17, C.hot, 0], [13, C.accent, 1], [10, C.pale, 0]].map(([r, c, belt]) => bit([-r * 2.2, -r * 1.6, r * 2.2, r * 1.6], (g) => { dot(g, 0, 0, r + 3, r + 3, ink); const b = blot(ring(0, 0, r, 0, TAU * 0.95, 14), { rough: 0.3, step: 4 }); b.fill(g, c); g.save(); b.clip(g); blot(ring(r * 0.5, -r * 0.4, r * 1.1, 0.6, 4.2, 10) + ` ${-r * 2},${-r * 2}! ${-r * 2},${r * 2}! ${r},${r * 2}!`, { rough: 0.5, step: 4 }).fill(g, ink); g.restore(); if (belt) brush(ring(0, 0, r * 1.9, -0.25, 3.4, 16, 0.3, -0.35).split(' ').map((q) => q + ',2.4').join(' '), { rough: 0.3 }).fill(g, lit); }));
    W.proof = bit([-14, -18, 14, 14], (g) => { blot('0,-7! 4,-10 10,-7 11,1 6,10 0,9 -6,10 -11,1 -10,-7 -4,-10', { rough: 0.5, step: 4 }).fill(g, ink); brush('5,-6,1 8,-1,2.4 5,6,1', { rough: 0.3 }).fill(g, lit); brush('0,-8,1.6 3,-14,2.2', { rough: 0.3 }).fill(g, ink); });
    W.lamp = [0, 1].map((o) => bit([-148, -286, 152, 22], (g) => { seed(33800 + o); lamp(g, 0, 0, 1, o); }));
    W.hill = blot(HILL, { rough: 2, step: 12 }); W.edge = brush('-960,0,10 -400,3,14 0,-2,11 420,4,15 960,0,10', { rough: 2.4, step: 9 });
    // [what, where, its own time, seconds for the way, how it tumbles]
    W.fall = [['calc', -264, 0.05, 12, 0.9], ['shoe', 262, 0.66, 11, -1.3], ['box', -264, 0.55, 12, 0.3], ['cone', 366, 0.16, 11, 1.1], ['calc', 560, 0.5, 9, 1], ['box', -480, 0.8, 12, 0.3], ['shoe', -700, 0.3, 11, 1], ['cone', 700, 0.9, 10, -1]];
    L.sky = Stage.layer(paintSky); L.over = Stage.layer(paintOver);
  }
  const shine = (g, o) => { const [x, k] = wood(Stage.view); at(g, x, -44, 0, k, () => W.lamp[o ? 1 : 0].draw(g), k); };
  /* it has been falling for a while, and there is plenty more */
  function falling(g, T, t, over) {
    const v = Stage.view, L0 = -v.cx / v.s, R0 = (v.W - v.cx) / v.s, near = v.r > 330 ? 1 : v.r / 385;
    for (const [what, x0, u0, time, spin] of W.fall) {
      const u = (T / time * (over ? 1.7 : 1) + u0) % 1, x = (Math.abs(x0) < 400 ? x0 * near : x0) + Math.sin(u * 7) * 6, y0 = lerp(-470, 10, Math.pow(u, 1.5)), y = over ? MIRROR - y0 : y0; if (x < L0 - 60 || x > R0 + 60) continue;
      at(g, x, y, (over ? Math.PI : 0) + spin * (u * 5 - 2), 0.8, () => {
        if (what !== 'box') return W[what].draw(g);
        const open = smooth(0.34, 0.42, u) * smooth(0.74, 0.66, u); if (open < 0.05) return W.box.draw(g);
        W.boxOpen.draw(g); g.save(); g.beginPath(); g.rect(-40, -90, 80, 76); g.clip(); at(g, 0, 12 - open * 32, Math.sin(t * 2) * 0.05, 1, () => W.cat[Math.floor(T / time + u0) % 2].draw(g)); g.restore();
      });
    }
  }
  /* and a great many apples, far away: every one of them is a proof */
  function proofs(g, T, over) { for (let i = 0; i < 9; i++) { const u = (T / (7 + (i % 3)) * (over ? 1.6 : 1) + i * 0.37) % 1, y = lerp(-420, -60, Math.pow(u, 1.5)); at(g, [84, 282, -246, 128, 372, 232, 480, 620, -420][i], over ? MIRROR - y : y, (over ? Math.PI : 0) + i + u * 3, 0.8 + 0.1 * (i % 3), () => W.proof.draw(g)); } }
  /* the machine that runs it all. Round two it runs backwards */
  function works(g, T, over) {
    const v = Stage.view, L0 = -v.cx / v.s;
    for (const k of [1, -1]) { const x = k > 0 ? -264 : -560, y = k > 0 ? -236 : -214; if (x + 80 < L0 || (k > 0 && (over || v.l > -300))) continue; const a = T * (over ? -0.5 : 0.16); at(g, x, over ? MIRROR - y : y, a, 1, () => W.cogs[0].draw(g)); at(g, x + 66, (over ? MIRROR - y : y) - 84, -a * 1.75 + 0.2, 1, () => W.cogs[1].draw(g)); }
    if (!over) W.planets.forEach((q, i) => { const a = T * [0.1, 0.16, 0.24][i] + [0.35, 5.4, 2.6][i], r = [359, 250, 250][i], sq = [0.42, 0.34, 0.34][i], u = Math.cos(a) * r, w = Math.sin(a) * r * sq; at(g, MOON[0] + u * 0.913 + w * 0.408, MOON[1] - u * 0.408 + w * 0.913, 0, 1, () => q.draw(g)); });
  }
  /* how far he has gone over, 0 .. 1: up with a swing, back down evenly. Edge on, at a half, he changes colour, because then nobody can see it happen */
  const tipped = (s, p) => { const e = clamp(s.enraged * (1 - p.right)); return Stage.calm ? (e > 0.5 ? 1 : 0) : p.right > 0.001 ? smooth(0, 1, e) : outBack(e); };
  const over = (s, p) => tipped(s, p) > 0.5;             // on the ceiling, and in negative
  /* he does not turn round. he goes over the top, thin as a coin on the way */
  function flip(g, e, fn) {
    if (e <= 0) return fn();
    const a = Math.PI * e, k = Math.cos(a), w = Math.abs(k) < 0.14 ? 0.14 * (k < 0 ? -1 : 1) : k;
    g.save(); g.translate(0, -186); g.rotate(a); g.scale(w, 1); g.translate(0, 186); fn(); g.restore();
  }
  function world(g, t, s) {
    const e = s.enraged, T = tick(t, s); inWorld = true;
    if (L.over.dirty && (e > 0 || s.hp < 0.7)) L.over.paint();             // the other world is painted in a quiet moment before it is needed
    const scene = (o) => { lay(g, o ? L.over : L.sky); proofs(g, T, o); works(g, T, o); falling(g, T, t, o); g.save(); if (o) { g.translate(0, MIRROR); g.scale(1, -1); } g.save(); g.translate(0, 16); W.hill.fill(g, C.ink); g.restore(); shine(g, o); g.restore(); };            // behind the tree. In front of it they looked as if they had got caught in it
    if (e <= 0 || e >= 1) scene(e >= 1);
    else { scene(false); const h = 480 * smooth(0, 0.8, e); g.save(); g.beginPath(); g.rect(-960, -430, 1920, h); g.clip(); scene(true); g.restore(); at(g, 0, -430 + h, 0, 1, () => W.edge.fill(g, C.pale)); }      // the new gravity comes down from the ceiling
  }

  /* ================================================================ NEWTON
     Head space: 0,0 is the eye he has on you; the head hangs at scene -30,-204 and is drawn .9 times. He faces right.
       head   x y turn size            lid upper 0..1, low the lower, ang slant (+ angry), pupil size, lens 0 in place .. 1 has popped out
       brow   [up, slant (+ angry)]    jaw -.3 shut .. 1.2 cave, grin corner of the mouth -1..1.3, grit 0..1 clenched, tongue
       hand   wrist x, y, turn, fingers (BT.Figure.hand), elbow
       apple  hold 1 sits on the fingertip, 0 it is at free [x, y]; fat its size; heavy 0..1 it wants to come down; whirl spin
       wig    [x, y, turn] off the head, flare 0..1 blown about      right 1 stands him on his feet again, whatever the phase
       sweat, sink, press, over (hand over the page), lead, stars: as for any other face
       crump  0..1 the nose, folded like a concertina      pop 0..1 the eye behind the lens comes out to see      slate 0..1 he has worked it out */
  const UP1 = { curl: [0, 0.92, 1, 1], spread: 0.1, thumb: 0.6, tuck: 0.6, lean: 0 };
  /* where he points, there lies the page: before him upright, beside him across, on the right or on the left */
  const onto = (down, right, left) => { const v = Stage.view; return !v.side ? down : v.flip ? left : right; };
  const LAW = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, lid: 0.3, low: 0.1, ang: 0.14, pupil: 0.3, lens: [0, 128, -18, 0.5], brow: [2, 0.1], jaw: 0.1, grin: 0.75, grit: 0, tongue: 0,
      hand: [198, -88], wrist: 0.02, fingers: UP1, elbow: [290, 30], back: 0, hold: 1, free: [178, -276], fat: 1, heavy: 0, whirl: 0, wig: [0, 0, 0], flare: 0, right: 0,
      sweat: 0, sink: 0, press: 0, over: 0, lead: [0, 0, 0], stars: 0, still: 1, crump: 0, pop: 0, slate: 0, cross: 0, bead: 0, clutch: 0,
    },
    /* spins it on his finger. he has all day. he has, technically, all of time */
    smug: (mt, t) => ({ x: -6, y: -4, turn: -0.13, lid: 0.62, low: 0.34, ang: -0.1, brow: [17, -0.3], jaw: 0, grin: 1.2, hand: [198, -96 + Math.sin(t * 5) * 3], whirl: 1, still: 0 }),
    /* the apple can look after itself for a moment */
    think: (mt, t) => ({
      x: 4, turn: 0.07, lid: 0.1, low: 0, brow: [18, -0.1], jaw: -0.22, grin: -0.1, lead: [0.8, -0.75, 0.9], hand: [194 + Math.sin(t * 2.4) * 4, -34 + Math.sin(t * 2.4) * 3], wrist: -1.02, fingers: { curl: [0.12, 0.84, 0.95, 1], spread: 0.1, thumb: -0.5, tuck: 0.3, lean: 0 }, elbow: [300, 66], back: 1,
      hold: 0, free: [186 + Math.cos(t * 1.7) * 34, -262 + Math.sin(t * 1.7) * 16], still: 0,
    }),
    rattled: (mt, t) => ({
      x: -8, y: -10, turn: -0.08 + Math.sin(t * 33) * 0.008, lid: -0.1, low: -0.1, ang: -0.3, pupil: 0.13, lens: [1, 122 + mt * 10, -34 - Math.abs(Math.sin(t * 8)) * 10, 0.5 + t * 2], brow: [30, -0.5], jaw: 0.62 + Math.sin(t * 27) * 0.05, grin: -0.6, grit: 1,
      hand: [196 + Math.sin(t * 8) * 16, -104], wrist: 0.1 + Math.sin(t * 8) * 0.16, fingers: F.hand.open, hold: 0, free: [180 + Math.sin(t * 8) * 24, -288 - Math.abs(Math.sin(t * 8)) * 16], whirl: 0.3, wig: [-34, -16 + Math.sin(t * 29) * 2, -0.27], flare: 0.4, sweat: 1, still: 0,
    }),
    /* every action has one of these. the nose folds, the wig goes on without him, and when it comes back it is not careful */
    hurt: (mt, t, s) => { const f = lawHit(mt, s), hold = 0.3 + 0.26 * f, u = Math.max(0, mt - hold), back = clamp(u * 5), up = 1 - back * back; return {
      x: -22 - 8 * f, y: lerp(4, 42, up), turn: -0.1 - 0.08 * f, size: 1, lid: -0.1, low: -0.1, pupil: 0.1, lead: [0.55, 0.2, 1], brow: [40 + 10 * f, -0.7], jaw: 0.72 + 0.3 * f, grin: -0.5, grit: 0, tongue: 1, lens: [1, 150 + mt * 120, -60 - 90 * mt + 330 * mt * mt, 1 + mt * 8], hand: [188, -112], wrist: 0.4, fingers: F.hand.claw,
      hold: 0, free: [Math.min(196, 70 + mt * 330), Math.min(-60, -330 - 60 * mt + 520 * mt * mt)], wig: [lerp(16, -20 - 30 * f, up), lerp(46, -120 - 70 * f, up), lerp(0.1, -0.24 - 0.14 * f, up)], flare: 0.4 + 0.5 * up, crump: (0.55 + 0.45 * f) * (1 - 0.55 * smooth(0.1, 0.35, u)), pop: up * (0.5 + 0.5 * f), sweat: 0, stars: 1, still: 0,
    }; },
    /* he has raised a finger. there is an objection. it will not come out */
    crossed: (mt, t, s) => { const up = s.enraged > 0.5 ? -1 : 1, j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.5], [0.3, 0.4]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9), late1 = smooth(0.1, 0.34, mt); return {
      x: 26 * j - 6, y: up * 20 * j, turn: up * 0.24 * j - 0.02, lid: -0.1, low: -0.1, ang: -0.2, pupil: 0.2, cross: smooth(0.05, 0.16, mt), lead: [0.8, 0.72, 1], brow: [26 + 8 * w, up > 0 ? 0.5 : -0.6], jaw: lerp(0.5, -0.3, smooth(0.08, 0.2, mt)), grin: -0.45, grit: 1,
      hand: [190, -78 - 26 * late1 - 6 * w], wrist: 0.02 - 0.3 * w, hold: 0, free: [214 + 200 * mt, -300 - 500 * mt], wig: [22 * late1, 12 * late1, 0.13 * late1], flare: 0.5 * w, press: 1, still: 0,
    }; },
    /* force equals. The apple stays above it, as evidence */
    dread: (mt, t) => ({
      x: -42, y: -8, turn: -0.07, lid: -0.1, low: -0.1, ang: -0.3, pupil: 0.14, brow: [32, -0.55], jaw: 0.26 + Math.sin(t * 29) * 0.03, grin: -0.75, grit: 1, hand: [158 + Math.sin(t * 34) * 1.6, -62], wrist: 0.05, fingers: { curl: [0.72, 0.76, 0.8, 0.84], spread: 0.35, thumb: 0.75, tuck: 0.5, lean: 0 }, elbow: [280, 50],
      hold: 0, free: [180 + Math.sin(t * 34) * 2, -296 + Math.sin(t * 2.6) * 4], slate: 1, wig: [-22, -10, -0.16], flare: 0.3, sweat: 1, press: 1, still: 0,
    }),
    windup: (mt, t) => {
      const k = smooth(0, 0.7, mt), j = k * (Stage.calm ? 0 : 1);
      return {
        x: -4 + Math.sin(t * 34) * 1.2 * j, y: 14, turn: 0.15, size: 1.06, lid: 0.42, low: 0.34, ang: 0.42, pupil: 0.17, brow: [-10, 0.6], jaw: 0.14, grin: 1.3, grit: 1,
        hand: [198 + Math.sin(t * 43) * 2 * j, -78 + 32 * k + Math.sin(t * 39) * 2 * j], fat: 1.06 + 0.36 * k, heavy: k, flare: 0.25, press: 1, still: 0,
      };
    },
    /* one finger, turned over. the apple leaves at DROP.leaves */
    attack: (mt, t, s) => ({
      x: track(mt, [[0, -4], [0.24, -14], [0.34, 14, 1], [1.2, 0]]), y: track(mt, [[0, 12], [0.24, -22], [0.34, -6, 1], [1.2, 0]]), turn: track(mt, [[0, 0.14], [0.24, -0.18], [0.34, 0.12, 1], [0.8, 0.08], [1.2, 0]]), size: track(mt, [[0, 1.05], [0.24, 1], [0.34, 1.1, 1], [1.2, 1]]),
      lid: 0, low: 0.1, ang: 0.4, pupil: 0.13, brow: [4, 0.5], jaw: track(mt, [[0, 0.2], [0.24, 0.5], [0.34, 1.05, 1], [1.2, 0.3]]), grin: 0.9, tongue: 1, flare: 0.7, press: 1, still: 0,
      // on the ceiling his finger already points the right way
      hand: s.enraged > 0.5 ? track(mt, [[0, [200, -72]], [0.24, [212, -40]], [0.34, [172, -262], 1], [0.86, [172, -258]], [1.2, [198, -88]]]) : track(mt, [[0, [200, -72]], [0.24, [214, -128]], [0.34, onto([168, -74], [118, -34], [176, -36]), 1], [0.86, onto([168, -70], [118, -30], [176, -32])], [1.2, [198, -88]]]),
      wrist: s.enraged > 0.5 ? track(mt, [[0, 0], [0.24, 0.22], [0.34, -0.06, 1], [1.2, 0]]) : track(mt, [[0, 0], [0.24, 0.3], [0.34, onto(-3.05, 1.22, -1.44), 1], [0.86, onto(-3.05, 1.22, -1.44)], [1.2, 0]]), elbow: s.enraged > 0.5 ? [290, 30] : track(mt, [[0.24, [290, 30]], [0.34, onto([300, -150], [84, 70], [300, -20]), 1], [0.86, onto([300, -150], [84, 70], [300, -20])], [1.2, [290, 30]]]),
      over: mt > 0.28 && mt < 1 ? 1 : 0, hold: mt < 0.3 ? 1 : 0, fat: mt < 0.3 ? 1.42 : lerp(0, 1, smooth(1, 1.2, mt)), free: [180, lerp(-420, -276, smooth(0.95, 1.2, mt))], heavy: mt < 0.3 ? 1 : 0,
    }),
    roar: (mt, t) => ({
      x: Math.sin(t * 47) * 3, y: -52 + Math.sin(t * 41) * 2, turn: -0.26 + Math.sin(t * 3.3) * 0.04, size: 1.02, lid: -0.1, low: -0.1, ang: 0.3, pupil: 0.09, brow: [14, 0.3], jaw: 1.2 + Math.sin(t * 25) * 0.05, grin: 0.5, tongue: 1.2,
      hand: [178, -92], wrist: 0.1 + Math.sin(t * 13) * 0.06, fingers: F.hand.claw, hold: 0, free: [178 + Math.sin(t * 19) * 5, -268 + Math.sin(t * 23) * 5], fat: 1.2, whirl: 0, wig: [-4, -34 + Math.sin(t * 31) * 3, -0.08], flare: 1, press: 1, still: 0,
    }),
    /* he looks up. "so THAT's what that feels like" */
    dying: (mt, t) => {
      const k = smooth(1.2, 3.4, mt), hit = smooth(0.4, 0.43, mt), daze = smooth(0.62, 0.9, mt);
      return {
        right: smooth(0, 0.34, mt), x: track(mt, [[0.42, 0], [0.5, 6, 1], [4, -14]]), y: track(mt, [[0, -10], [0.16, -30], [0.26, 8], [0.41, 0], [0.47, 44, 1], [0.8, 8]]), turn: track(mt, [[0, 0], [0.4, -0.1], [0.46, 0.18, 1], [0.8, 0.05], [3.4, 0.24]]) + Math.sin(t * 2.1) * 0.05 * hit,
        lid: lerp(-0.1, 0.58 + 0.3 * k, daze), low: -0.1 + 0.2 * daze, ang: -0.3, pupil: lerp(0.11, 0.3, daze), lens: [hit, 128 - 60 * k, 40 + 170 * k, 0.9], brow: [30, -0.6], jaw: lerp(track(mt, [[0.1, 0.05], [0.4, 0.5], [0.46, 1.05, 1], [0.7, 0.5]]), 0.05, k), grin: lerp(-0.7, 0.95, smooth(0.7, 1.05, mt)), tongue: hit, lead: [0.12, -0.95, 1 - 0.2 * daze],
        hand: [206, lerp(-70, 50, k)], wrist: 0.2, fingers: F.hand.limp, hold: 0, free: track(mt, [[0.14, [30, -500]], [0.41, [22, -318]], [0.47, [26, -290], 1], [0.6, [22, -330]], [0.72, [22, -314]], [3.4, [16, -300]]]), wig: [-10 * hit - 40 * k, 6 * hit + 46 * k, -0.06 * hit - 0.42 * k], crump: 0.5 * hit * (1 - smooth(0.5, 0.9, mt)), sink: 250 * k * k, stars: hit * (1 - k), still: 0,
      };
    },
  };
  const LAW_PART = { back: 'soft', lid: 'eyes', low: 'eyes', ang: 'eyes', pupil: 'eyes', lead: 'eyes', cross: 'eyes', lens: 'loose', brow: 'face', jaw: 'face', grin: 'face', grit: 'face', tongue: 'face', hand: 'hand', wrist: 'wrist', fingers: 'fingers', elbow: 'elbow', hold: 'far', free: 'far', fat: 'far', heavy: 'soft', whirl: 'soft', wig: 'loose', flare: 'loose', right: 'far', sweat: 'soft', bead: 'soft', sink: 'far', press: 'far', over: 'cut', stars: 'far', still: 'soft', crump: 'far', pop: 'far', slate: 'face', clutch: 'far' };
  const LAW_TEMPO = { hurt: [3.4, 0, 1.6], crossed: [4, 0, 1.5], dread: [1.7, 0.4, 1.1], rattled: [1.6, 0.5, 1], attack: [2.8, 0, 1.4], dying: [1.8, 0, 1.3], roar: [1.5, 0.8, 1], windup: [0.85, 1.2, 1.1], idle: [0.85, 0.5, 1.15] };
  /* and he gives his a spin, to see whether it still obeys */
  const lawSpin = (p, s, t) => { const k = s.mood === 'idle' && !s.calm && !s.morph ? F.beat(t, 12.4, 1.7, 0.16, 0.3, 4.9) * (1 - stare(t, s)) : 0; return k < 0.01 ? p : { ...p, whirl: Math.max(p.whirl, k), hand: [p.hand[0], p.hand[1] - 8 * k], wrist: p.wrist - 0.07 * k, lead: F.mix(p.lead, [0.9, s.enraged > 0.5 ? 0.2 : -0.5, 1], k), brow: [p.brow[0] + 9 * k, p.brow[1] - 0.2 * k] }; };
  const law = (s, t) => lawFret(lawSpin(N.pose(s, t), s, t), N.nerve(t, CALMLY[s.mood] && !s.morph ? s.load || 0 : 0), t, s);
  /* s.load for a man of science: he takes a reading, he does not care for the reading, he holds on to his apple */
  function lawFret(p, n, t, s) {
    if (n < 0.02) return p; const up = s.enraged > 0.5 ? -1 : 1, a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.46) % 1, peek = Math.max(a * smooth(0.28, 0.33, u) * (1 - smooth(0.62 + 0.2 * b, 0.68 + 0.2 * b, u)), c * 0.94), j = Stage.calm ? 0 : c * Math.sin(t * 36) * 1.5, hand = [178 + j, -62 + j];
    return { ...p, x: lerp(p.x, up > 0 ? -34 : -22, c), y: p.y + (up > 0 ? -14 : 22) * c, turn: lerp(p.turn, -0.13, c), lead: F.mix(p.lead, [0.25, up, 1], peek), lid: lerp(p.lid, -0.05, Math.max(b * 0.6, c)), low: lerp(p.low, -0.05, Math.max(b * 0.6, c)), ang: lerp(p.ang, -0.2, b), pupil: p.pupil * (1 - 0.5 * Math.max(b * 0.5, c)), brow: F.mix(p.brow, [20 + 8 * c, -0.5], b), jaw: lerp(p.jaw, 0.12, b), grin: lerp(p.grin, 0.3 - 0.8 * c, b), grit: lerp(p.grit, 1, b),
      bead: b, sweat: Math.max(p.sweat, 0.8 * c), still: p.still * (1 - b), whirl: p.whirl * (1 - b), wig: F.mix(p.wig, [-14, -6, -0.1], c), hand: F.mix(p.hand, hand, c), wrist: lerp(p.wrist, -0.16, c), fingers: F.mix(p.fingers, { curl: [0.7, 0.74, 0.78, 0.82], spread: 0.55, thumb: -0.55, tuck: 0.9, lean: 0 }, c), hold: p.hold * (1 - c), free: F.mix(p.free, [hand[0] - 13, hand[1] - 102], c), fat: lerp(p.fat, 0.84, c), clutch: c, press: Math.max(p.press, c) };
  }

  const ROLL = '-50,4 -43,-19 -18,-29 18,-28 43,-17 51,4 41,21 12,28 -22,27 -43,20';
  /* one horizontal curl of a judge's wig: a sausage, its coil, and one shadow under it. dim: round the back, where the light does not go, there is only the coil */
  function roll(x, y, w, h, rot, dim) {
    const f = (s) => put(s, x, y, w / 100, h / 56, rot), coil = brush(f('-41,-2,1.4 -33,-17,6 -15,-15,7.5 -10,0,6.5 -22,9,5.5 -31,1,3.6 -25,-5,1.2'), { step: 5 });
    return { x, y, body: dim ? null : form(f(ROLL), { w: [2.4, 5], shade: LEFT, step: 7 }), ink: dim ? null : merge(blot(f('-47,14! -22,19 6,17 32,14 52,4! 44,23 13,31 -23,30 -47,22'), { step: 7 }), coil), coil: dim ? coil : null };
  }
  function buildNewton() {
    seed(35000); N = { pose: mover(LAW.idle, LAW, LAW_PART, LAW_TEMPO), look: F.gaze(300), nerve: late(7, 1), sprites: [] };
    const fine = { rough: 0.5 };
    // a nose like a ski jump with a potato at the end of it: he follows it upwards, and so does the chin
    N.skull = form('-150,-40 -150,-120 -104,-174 -30,-184 26,-156 48,-108 46,-60! -20,20! -130,40', { w: [2, 6], shade: LEFT, rough: 0.7 });
    N.hairs = all(['-90,-170,6 -112,-206,5 -96,-228,1', '-66,-178,6 -70,-216,5 -46,-234,1', '-40,-180,6 -28,-210,5 -4,-216,1'], brush); N.bald = blot('-96,-100! -84,-140 -30,-156 14,-144 34,-116! 24,-96!');        // three hairs, and the skin between his forehead and the top of his head
    N.face = form('-90,-120! -30,-140 22,-126 46,-94 54,-62 70,-42! 56,-22 60,-2 80,14 104,20 122,12 142,6 161,17 168,38 159,58 139,68 118,68 102,74! 94,86 84,92 76,101! 72,108! 40,116 -4,112! -40,124 -96,126!', { w: [1.6, 5], shade: 2.0, rough: 0.6 });
    N.jaw = form('-92,30! -20,80 30,116 66,120! 84,117 94,128 87,141 74,147! 78,157 92,161 106,156 118,145 130,139 142,148! 147,166 138,190 112,209 70,217 20,207 -36,180 -86,134!', { w: [1.6, 6], shade: 1.7, rough: 0.6 });
    N.jawSh = blot('146,170! 128,190 104,201 66,204 24,192 -14,164 -40,126! -110,120! -60,240! 150,240!');
    N.jawFe = feather('138,182 120,194 104,201 66,204 24,192 -14,164 -40,126', { n: 13, len: [14, 40], w: 6, dir: -0.34, flat: 1 }); N.cheekFe = merge(feather('-44,-60 -42,0 -42,60 -44,118', { n: 26, len: [10, 34], w: 7, dir: 0.1, flat: 1 }), feather('100,76 118,68 139,68 160,56', { n: 10, len: [5, 14], w: 4.6, dir: -1.3, flat: 1 }));        // the shadow of the wig, combed into the light
    N.shadow = blot('-120,-190! 0,-190! -42,-40! -42,60! -44,120! 14,200! 10,240! -140,240!');
    N.wrinkles = all(['54,-36,.8 43,-18,5 50,0,.8', '90,48,.8 102,39,4.6 110,53,5.4 102,69,.8'], brush);        // the frown and the wing of his nose
    N.nostril = blot('118,62! 120,52 134,49 145,58! 133,64', { rough: 0.4 });
    N.noseHi = brush('136,14,1 151,18,6.5 158,32,6 157,43,1');
    N.brow = blot('-22,-46! -6,-58 14,-66! 16,-74 30,-69! 38,-78 48,-68! 62,-76 70,-62! 88,-68 102,-54! 82,-50! 96,-40! 72,-42! 80,-30! 58,-38 34,-46 6,-46', { rough: 0.8 });
    N.bump = form('-26,14! -26,-8 -12,-30 10,-28 25,-8 24,14! 0,20', { w: [2, 5], shade: 2, rough: 0.5 });
    N.plaster = form('-25,-7 -19,-9 19,-8 25,0 19,8 -19,8 -25,3', { w: [1.4, 3], shade: LEFT, rough: 0.4 });
    // the wig: the back of it, the front of it, and the two horns of a serious man
    const Q = rnd(351), rolls = [];
    for (let i = 0; i < 12; i++) { const y = -236 + i * 44, x = Q.range(-10, 10), r = Q.range(-0.1, 0.12); if (i < 4) rolls.push(roll(-180 + x, y, 108, 58, r, true), roll(-82 + Q.range(-6, 6), y + 12, 116, 60, Q.range(-0.12, 0.08), false)); }        // further down his arm is in front of it, and only crumbs of them would be left
    for (let i = 0; i < 6; i++) rolls.push(roll(-86 + Q.range(-7, 5), -24 + i * 46, 104 + Q.range(-8, 10), 60, Q.range(-0.08, 0.16), false));
    for (const [x, y, w, r] of [[-12, -190, 122, 0.16], [-6, -150, 100, 0.36], [44, -226, 104, 0.34], [-60, -262, 120, -0.1]]) rolls.push(roll(x, y, w, 60, r, false));
    N.rolls = rolls.sort((a, b) => a.y - b.y);
    N.mass = blot('-228,-230 -204,-284 -146,-318 -72,-328 6,-314 62,-268 44,-190 24,-136! -10,-110 -34,-60 -48,-10 -46,60 -40,130 -34,280! -230,300! -238,0', { rough: 1.4, step: 8 });
    // coat, badge. scene space
    N.coat = blot('-262,-20 -204,-60 -120,-74! 40,-50! 104,-30 140,20! 140,80! -280,80!', { rough: 1.4 });
    N.paw = hold(N.sprites);
    // lace round a wrist: a shallow frill of many small scallops with a hole in each, so that nobody takes it for a glove
    N.ruff = form('-45,13! -52,2 -51,-10! -47,-22 -38,-15! -33,-28 -24,-19! -17,-32 -8,-22! 0,-34 8,-22! 17,-32 24,-19! 33,-28 38,-15! 47,-22 51,-10! 52,2 45,13! 0,20', { w: [1.6, 4], shade: LEFT, rough: 0.4 });
    N.ruffLn = merge(...[[-42, -10], [-29, -16], [-14, -20], [0, -21.5], [14, -20], [29, -16], [42, -10]].map(([x, y]) => blot(`${x - 2.6},${y} ${x},${y - 3.4} ${x + 2.6},${y} ${x},${y + 3.4}`, { rough: 0 })), brush('-46,2,1.4 -22,-4,3 0,-6,3.4 22,-4,3 46,2,1.4'));
    N.slate = form('-74,-56! 0,-59 75,-55! 77,0 74,54! 0,57 -75,55! -77,0', { w: [2.4, 6], shade: LEFT, rough: 0.6 }); N.slateIn = blot('-64,-45! 64,-44! 63,43! -65,44!', { rough: 0.8 });
    N.cuff = form('-62,20! -58,-14 -40,-30! 40,-32! 60,-16 66,20! 30,34 -26,34', { w: [2, 6], shade: LEFT }); N.cuffSh = blot('-70,-40! -20,-40! -28,0 -18,40! -70,40!', { rough: 1 });
    N.lace = print(N.sprites, (g) => { N.ruff.draw(g, C.pale, C.ink); N.ruffLn.fill(g, C.ink); g.translate(0, 40); N.cuff.draw(g, C.deep, C.ink); N.cuff.within(g, () => N.cuffSh.fill(g, C.ink)); }, [-76, -46, 78, 86]);
    N.apples = [0, 1].map((neg) => print(N.sprites, (g) => fresh(g, neg), [-74, -98, 74, 72]));
    N.chin = print(N.sprites, (g) => { N.jaw.draw(g, C.accent, C.ink); N.jaw.within(g, () => { N.jawSh.fill(g, C.ink); N.jawFe.fill(g, C.ink); }); }, [-104, 18, 160, 230]); N.cheek = print(N.sprites, (g) => { N.face.draw(g, C.accent, C.ink); N.face.within(g, () => N.cheekFe.fill(g, C.ink)); }, [-108, -152, 180, 140]);
    N.knob = print(N.sprites, (g) => { N.bump.draw(g, C.hot, C.ink); g.translate(0, -8); plaster(g); }, [-42, -48, 42, 36], 1.1);
  }
  /* phase two. All this time he has been standing side-on. Now he has turned to look at you, from the ceiling,
     and it is Newt's face from this morning: the round lens, the plaster, the wrong way up. 0,0 is between the eyes */
  const both = (str) => { const a = str.trim().split(/\s+/); return a.concat(a.slice(1, -1).reverse().map((q) => (q[0] === '-' ? q.slice(1) : '-' + q))).join(' '); };
  function buildFront() {
    seed(35600); const fine = { rough: 0.5 };
    N.front = {
      face: form(both('0,-128 62,-122 100,-92 112,-44 106,0! 118,26 110,62 100,92 84,122 58,148 36,160! 40,178 22,194 0,198'), { w: [2, 6], shade: 0.8, rough: 0.7 }),
      half: blot('150,-160! 70,-150! 96,-50! 92,40! 66,120! 30,164! 24,230! 150,230!'),
      halfFe: sparse(feather('70,-146 96,-50 92,40 66,120 30,164', { n: 30, len: [8, 26], w: 7, dir: Math.PI + 0.16, flat: 1 }), 2),
      hollow: blot('-130,20! -100,42! -80,96! -130,96!'),
      socket: blot(both('0,-16! 8,-34 22,-50 56,-60 92,-46! 112,-30 98,0 92,30 64,52 34,50 16,30 9,6! 0,2!'), { rough: 0.9 }),
      nose: form('-10,-24 -13,16 -20,44 -34,60 -35,78 -20,86 -9,84! 0,100 9,84! 20,86 35,78 34,60 20,44 13,16 10,-24', { w: [1.6, 5], shade: 0.8, rough: 0.5 }), noseSh: blot('4,-30! 2,10 10,44 4,70 14,104! 60,104! 60,-30!', { rough: 0.8 }), holes: merge(blot('-28,78! -20,68 -10,76! -18,82', fine), blot('28,78! 20,68 10,76! 18,82', fine)),
      lines: all(['-66,-92,.8 -30,-104,4.6 0,-96,3.6 30,-106,4.6 60,-98,.8', '-22,62,.8 -54,66,5 -86,40,.8'], brush),
      brow: blot('-34,8! -40,-10 -26,-22! -30,-34 -6,-32! -4,-44 18,-36! 28,-46 40,-32! 56,-36 58,-18! 74,-16 66,-2! 46,-10 20,-12 -6,-2 -22,12', { rough: 0.8 }),
    };
    // the wig in negative: black, and only the curls catch any light
    N.front.mass = blot(both('0,-128! 18,-190 60,-214 112,-206 150,-176 168,-130 200,-96 206,-40 196,10 212,60 204,120 216,170 206,240 190,330! 96,330! 88,200 104,120 98,60 90,0 104,-60 84,-104 40,-122'), { rough: 1.6, step: 7 });
    const curls = []; for (const d of [-1, 1]) { for (let i = 0; i < 5; i++) curls.push([d * (156 + (i > 2 ? 8 : 0)), -122 + i * 76, 118, 92, d * 0.08 * (i % 2 ? 1 : -1), d]); curls.push([d * 74, -170, 112, 84, d * 0.34, d]); }
    N.front.curls = merge(...curls.map(([x, y, w, h, r, d]) => { return brush(put('-46,-6,1.4 -34,-21,8 -8,-20,11 2,-2,9 -10,12,7 -30,9,5 -32,-5,4 -18,-6,1', x, y, d * w / 100, h / 56, r)); }));
  }
  /* the apple, once for everybody. 0,0 is its middle, its radius about 60 */
  function buildApple() {
    const back = () => { seed(36900); A.paw = form('-23,-70! -27,-50 -37,-30 -46,-10 -46,6 -36,14! -24,10! -12,13 0,8! 12,11 24,7! 36,13 46,8! 50,-6 42,-26 31,-46 25,-70!', { w: [2, 5], shade: 0.85, rough: 0.5 }); A.pawSh = blot('19,-90! 27,-40! 46,6! 90,30! 90,-90!'); };       // the back of a hand that hangs over the page. 0,0 is the middle of the knuckles
    seed(35900); A = {};
    A.body = form('0,-46! 16,-60 42,-58 60,-34 62,0 48,36 24,58 6,54 -10,60 -34,54 -56,28 -62,-6 -54,-40 -34,-58 -12,-56', { w: [2.6, 8], shade: 2.1, rough: 0.8 });
    A.dark = blot('-52,-60! -42,-26 -40,8 -20,34 10,38 46,20! 40,80! -90,80! -90,-60!');
    A.shine = blot('26,-46 44,-34 50,-12 42,-14 34,-28 22,-38');
    A.dip = brush('-18,-50,.8 0,-42,5 20,-51,.8', { rough: 0.3 }); A.stem = brush('0,-44,5 3,-62,6 14,-78,9', { rough: 0.4 });
    A.leaf = form('4,-62! 18,-84 44,-88 62,-74! 46,-60 22,-54', { w: [2, 4.6], shade: 2 }); A.vein = brush('8,-63,.6 30,-73,2.4 56,-75,.5');

    // phase two: somebody has been at it, and somebody else was home
            back();
  }
  function apple(g, x, y, r, turn, o = {}) {
    const k = r / 60, sq = o.sq || 0;
    at(g, x, y, turn, k * (1 + sq * 0.14) * (o.thin || 1) * (o.neg ? -1 : 1), () => {
      if (o.print) N.apples[o.neg ? 1 : 0].draw(g); else fresh(g, o.neg);
    }, k * (1 - sq * 0.14));
  }
  function fresh(g, neg) {
    A.stem.fill(g, C.ink); A.leaf.draw(g, neg ? C.deep : C.accent, C.ink); if (!neg) A.vein.fill(g, C.ink);      // upside down and purple, a leaf with a line in it is a pair of lips
    A.body.draw(g, neg ? NEG.apple : C.hot, C.ink); A.body.within(g, () => A.dark.fill(g, C.ink)); A.dip.fill(g, C.ink); A.shine.fill(g, C.pale);
  }

  function boss(g, t, s) {
    s = leaving(s, t);
    const T = tick(t, s), p = law(s, t), e = s.enraged, blow = s.hurt * s.hurt, jig = s.calm ? 0 : 1;
    g.save(); g.translate(0, p.sink); if (blow) g.translate(noise1(t * 40, 6) * 12 * blow * jig, -9 * blow);
    flip(g, tipped(s, p), () => {
      (over(s, p) ? front : body)(g, t, T, s, p);
      if (p.over < 0.5) arm(g, t, T, s, p);
    });
    g.restore();
  }
  function body(g, t, T, s, p) {
    const mark = C.ink, skin = C.accent, still = stare(t, s) * p.still, blow = s.hurt * s.hurt, breath = Math.sin(T * 1.3);
    g.save(); g.translate(0, -900); g.rotate(Math.sin(T * 1.9) * 0.021); g.translate(0, 900);       // he hangs from somewhere very high up and has never been plumb
    hump(g); N.coat.fill(g, C.ink);
    const hx = -30 + p.x, hy = -204 + p.y - breath * 2.4 - s.beat * 3, z = 0.9 * p.size * (1 - blow * 0.05) * (1 + still * 0.09);
    g.save(); g.translate(hx, hy); g.rotate(p.turn - 0.04 + Math.sin(T * 1.9 - 0.9) * 0.02); g.scale(z, z);
    // ---- the lens hangs on a chain behind his ear. As long as it is where it belongs nobody needs to see that
    if (p.lens[0] > 0.05) { const o = clamp(p.lens[0]), x = lerp(2, p.lens[1], o), y = lerp(-6, p.lens[2], o); line(g, [[x - 38, y + 18, 3.6], [lerp(x, 10, 0.5) - 8, lerp(y, -20, 0.5) + 36 + Math.sin(T * 1.9 + 0.5) * 5, 3.4], [10, -20, 3.4]], C.pale); }
    // ---- behind the wig there is a man
    const jaw = p.jaw + s.talk * 0.4 * Math.abs(Math.sin(t * 11)) + still * 0.16, a = jaw * 0.44, J = (x, y) => [-60 + (x + 60) * Math.cos(a) - (y - 70) * Math.sin(a), 70 + (x + 60) * Math.sin(a) + (y - 70) * Math.cos(a)];
    at(g, -60, 70, a, 1, () => { g.translate(60, -70); N.chin.draw(g); });
    if (Math.abs(p.wig[1]) > 3 || p.wig[2]) { N.hairs.fill(g, C.ink); N.skull.draw(g, skin, C.ink); at(g, -92, -150, -0.6, 0.9, () => plaster(g)); }
    const cr = p.crump, fold = cr < 0.02 ? undefined : (x, y, o) => { const d = smooth(-24, 4, y) * smooth(120, 104, y); o[0] = x > 60 ? lerp(x, 60 + (x - 60) * 0.12, d) : x; o[1] = y; };
    if (fold) N.face.draw(g, skin, C.ink, fold); else N.cheek.draw(g); if (Math.abs(p.wig[1]) > 3 || p.wig[2]) N.bald.fill(g, skin);
    mouth(g, t, p, J, jaw, skin, still, mark);
    N.face.within(g, () => { g.translate(Math.min(0, p.wig[2]) * 170, 0); N.shadow.fill(g, C.ink); });
    const throb = 1 + Math.max(0, Math.sin(T * 5.4)) * 0.07 + p.stars * 0.2, bump = () => at(g, 44, -100 - clamp(p.brow[0] - 12, 0, 40) * 0.9, 0.72, throb, () => N.knob.draw(g)); if (p.brow[0] <= 16) bump();
    N.wrinkles.fill(g, mark, fold); if (!fold) { N.nostril.fill(g, C.ink); N.noseHi.fill(g, C.pale); } else bellows(g, t, cr, skin);
    eye(g, t, T, s, p, hx, hy, skin, still, blow, mark); if (p.brow[0] > 16) bump();      // a high brow would lie right across it, and red, white and a black line is a mouth
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[2, -6, 38 + 14 * p.pop]], mouth: [66 - 20 * cr, 112 + jaw * 6, 34], chin: J(104, 160), brow: [6, -92, 50], top: [-60, -190, 80, 60], k: 1.15, own: SIDE });
    // ---- the wig rides on top and is a little late for everything
    const f = p.flare + blow * 0.6, q = 1 + f * 1.4;
    const warp = (x, y, o) => { const d = clamp((y + 150) / 330), r = f * (0.1 + 0.07 * Math.sin(y * 0.05 + t * 11)); o[0] = x + Math.sin(T * 1.9 * q - 0.8 - y * 0.006) * 8 * d + p.turn * 0.95 * Math.max(0, y) + (x + 100) * r; o[1] = y + Math.sin(T * 1.9 * q + x * 0.03) * 2.4 * d - f * 10 * Math.sin(x * 0.04 + t * 9); };
    at(g, -90 + p.wig[0], -60 + p.wig[1], p.wig[2], 1, () => { g.translate(90, 60); N.mass.fill(g, C.ink, warp); for (const c of N.rolls) { if (c.coil) { c.coil.fill(g, C.pale, warp); continue; } c.body.draw(g, C.pale, C.ink, warp); c.ink.fill(g, C.ink, warp); } });
    if (p.bead > 0.05) { const u = (t * 0.36) % 1; F.drop(g, 40 + u * 6, -70 + u * u * 92, 11 * p.bead * Math.min(1, u * 5, (1 - u) * 6), Math.PI / 2, C.pale, C.ink); }
    if (p.sweat > 0.15) for (let i = 0; i < 4; i++) { const u = (t * 1.5 + i * 0.27) % 1; F.drop(g, 66 + u * 70 + i * 6, -86 - i * 6 - u * 40 + u * u * 120, (8 - i) * p.sweat * (1 - u * 0.5), 0.5 + u, C.pale, C.ink); }
    if (p.stars > 0.1) for (let i = 0; i < 5; i++) { const b = t * 3.2 + i * TAU / 5, x = 20 + Math.cos(b) * 96, y = -150 + Math.sin(b) * 22; spark(g, x, y, 17 * p.stars, i % 2 ? C.hot : C.pale, b); }
    g.restore();
    g.restore();
  }
  /* across one sees further to the left than his wig is wide: there is his back, bent over all those books */
  function hump(g) { if (!Stage.view.side) return; g.beginPath(); g.moveTo(-140, -440); g.lineTo(-226, -412); g.quadraticCurveTo(-290, -330, -372, -290); g.lineTo(-430, -266); g.quadraticCurveTo(-600, -190, -640, 160); g.lineTo(-100, 160); g.closePath(); g.fillStyle = C.ink; g.fill(); }
  /* the same numbers as the profile, read from the front */
  function front(g, t, T, s, p) {
    const f = N.front, still = stare(t, s) * p.still, blow = s.hurt * s.hurt, breath = Math.sin(T * 1.3), skin = NEG.skin, mark = C.ink;
    g.save(); g.translate(0, -900); g.rotate(Math.sin(T * 1.9) * 0.021); g.translate(0, 900);
    N.coat.fill(g, C.ink); g.fillStyle = C.ink; g.beginPath(); g.moveTo(-277, 60); g.lineTo(-330, 520); g.lineTo(190, 520); g.lineTo(138, 60); g.fill();          // upside down one looks past the end of his coat, once he is seen small enough
    const hx = -16 + p.x, hy = -253 + p.y * 0.55 - breath * 2.4 - s.beat * 3, z = 0.93 * p.size * (1 - blow * 0.05) * (1 + still * 0.1);
    g.translate(hx, hy); g.rotate(p.turn - 0.05 + Math.sin(T * 1.9 - 0.9) * 0.03); g.scale(z, z);
    const jaw = Math.max(-0.1, p.jaw + s.talk * 0.4 * Math.abs(Math.sin(t * 11)) + still * 0.1), drop = Math.max(0, jaw) * 46, J = (x, y, o) => { const k = smooth(70, 170, y); o[0] = x * (1 - drop * 0.0016 * k); o[1] = y + drop * k; };
    const fl = p.flare + blow * 0.6, q = 1 + fl * 1.2, W = (x, y, o) => { const d = clamp((y + 130) / 330), r = clamp((Math.abs(x) - 80) / 120); o[0] = x + Math.sin(T * 1.9 * q - 0.8 - y * 0.006) * 9 * d + Math.sign(x) * fl * r * (20 + 16 * Math.sin(y * 0.05 + t * 11)); o[1] = y + Math.sin(T * 1.9 * q + x * 0.03) * 3 * d - fl * 14 * r * Math.sin(x * 0.05 + t * 9); };
    at(g, p.wig[0], p.wig[1], p.wig[2] * 0.6, 1, () => { f.mass.fill(g, NEG.wig, W); f.curls.fill(g, NEG.curl, W); });
    f.face.draw(g, skin, C.ink, J);
    f.face.within(g, () => { f.half.fill(g, C.ink, J); f.halfFe.fill(g, C.ink, J); f.hollow.fill(g, C.ink, J); }, J);
    f.lines.fill(g, mark, J);
    grin(g, t, p, jaw, drop, still);
    f.socket.fill(g, C.ink);
    const cr = p.crump, fold = cr < 0.02 ? undefined : (x, y, o) => { const d = smooth(-10, 40, y); o[0] = x * (1 + 0.5 * cr * d) + Math.sin(y * 0.2) * 13 * cr * d; o[1] = lerp(y, 20 + (y - 20) * 0.66, cr * d); };
    f.nose.draw(g, skin, C.ink, fold); f.nose.within(g, () => f.noseSh.fill(g, C.ink, fold), fold); f.holes.fill(g, C.ink, fold); if (fold) for (let i = 0; i < 3; i++) line(g, [[-20 - i * 3, 12 + i * 13, 0.8], [0, 18 + i * 13, 5], [22 + i * 3, 11 + i * 13, 0.8]], C.ink); else line(g, [[12, 10, 0.6], [22, 44, 3], [37, 62, 3.4], [36, 78, 2.6], [22, 87, 0.8]], skin);
    const see = N.look(s, t, hx, hy), lx = lerp(see.x, p.lead[0], p.lead[2]) * (1 - still), ly = lerp(-see.y, p.lead[1], p.lead[2]) * (1 - still), shut = p.pop > 0.02 || p.slate > 0.1 || p.cross > 0.1 || s.mood === 'dying' ? 0 : Math.max(still > 0.1 || STARING[s.mood] ? 0 : F.blink(t, 4.4), blow > 0.4 && s.mood !== 'hurt' ? 1 : 0), lid = Math.max(p.lid * (1 - still) - still * 0.05, shut), low = Math.max(p.low * (1 - still), shut * 0.3), out = clamp(p.lens[0]);
    for (const [x, r0, d] of [[-50, 38, 1], [51, 46, -1]]) {
      const r = r0 * (1 + 0.32 * p.pop * (d < 0 ? 1 : 0)); if (p.pop > 0.02 && d < 0) dot(g, x, 0, r + 6, r + 6, C.ink);
      if (lid > 0.96 || (d > 0 && p.crump > 0.4 && p.right < 0.5)) { dot(g, x, 0, r, r, skin); line(g, [[x - r * 0.94, -4, 1.4], [x, 11, 9], [x + r * 0.94, -4, 1.4]], C.ink); for (const u of [-1, 0, 1]) line(g, [[x + u * r * 0.5, 9 - Math.abs(u) * 4, 4], [x + u * r * 0.66, 23 - Math.abs(u) * 5, 0.6]], C.ink); } else { g.save(); globe(g, x, 0, r, { lx: lerp(lx, d * 0.95, p.cross), ly: lerp(ly, 0.5, p.cross), lid: lid * 0.8, low: low * 0.8, ang: p.ang * d * 1.3, pupil: lerp(p.pupil * 0.62, 0.12, still) }, C.ink, skin); g.restore(); }
      const up = p.brow[0] + still * 8 + Math.sin(T * 1.7 + x) * 1.2; at(g, x + d * 4, -53 - up, (p.brow[1] * 0.8 + 0.16) * d, 1.12 * d, () => f.brow.fill(g, C.ink), 1.12);
    }
    at(g, lerp(51, p.lens[1] - 40, out), lerp(0, p.lens[2], out), out * p.lens[3], 1, () => {
      for (const [a, b, c] of [[58, 47, C.ink], [54.5, 49.5, C.pale]]) { g.beginPath(); g.arc(0, 0, a, 0, TAU); g.arc(0, 0, b, TAU, 0, true); g.fillStyle = c; g.fill(); }
      broken(g, 1.28);
    });
    at(g, 4, -106, -0.12, 1 + Math.max(0, Math.sin(T * 5.4)) * 0.07 + p.stars * 0.2, () => { N.bump.draw(g, NEG.apple, C.ink); g.translate(0, -8); plaster(g); });
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-50, 0, 36], [51, 0, 38]], mouth: [0, 104, 62], chin: [0, 158 + drop], brow: [0, -72, 62], top: [0, -110, 84, 66], k: 1.2 });
    if (p.bead > 0.05) { const u = (t * 0.36) % 1; F.drop(g, -98 + u * 4, 30 - u * u * 96, 12 * p.bead * Math.min(1, u * 5, (1 - u) * 6), -Math.PI / 2, C.pale, C.ink); }
    if (p.sweat > 0.15) for (let i = 0; i < 4; i++) { const u = (t * 1.5 + i * 0.27) % 1, d = i % 2 ? 1 : -1; F.drop(g, d * (100 + u * 60), -60 - i * 6 - u * 40 + u * u * 120, (9 - i) * p.sweat * (1 - u * 0.5), d > 0 ? 0.5 + u : 2.6 - u, C.pale, C.ink); }
    if (p.stars > 0.1) for (let i = 0; i < 5; i++) { const b = t * 3.2 + i * TAU / 5; spark(g, Math.cos(b) * 110, -140 + Math.sin(b) * 24, 18 * p.stars, i % 2 ? C.hot : C.pale, b); }
    g.restore();
  }
  /* from ear to ear, and every tooth in it has gone its own way */
  function grin(g, t, p, jaw, drop, still) {
    const k = clamp(p.grin + still * 0.6, -0.8, 1.4), W = 84 + k * 16 - Math.min(30, drop * 0.5), cy = 88 - k * 44 + drop * 0.1, top = 106 - Math.max(0, -k) * 14, low = top + 34 + drop * 0.95 + Math.max(0, k) * 6;
    const path = () => { g.beginPath(); g.moveTo(-W, cy); g.quadraticCurveTo(0, top * 2 - cy, W, cy); g.bezierCurveTo(W * 0.9, lerp(cy, low, 1.1), W * 0.4, low * 1.03, 0, low); g.bezierCurveTo(-W * 0.4, low * 1.03, -W * 0.9, lerp(cy, low, 1.1), -W, cy); g.closePath(); };
    path(); g.lineJoin = 'round'; g.lineWidth = 11; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill();
    g.save(); path(); g.clip(); if (p.tongue > 0.05) { const h = 8 + drop * 0.5 * p.tongue; dot(g, 4, low - 2, W * 0.66 + 4, h + 4, C.ink); dot(g, 4, low, W * 0.66, h, NEG.apple); }      // no groove down the middle: round and slit is an eye
    const n = 9, U = (u) => { const v = 1 - u; return v * v * cy + 2 * v * u * (top * 2 - cy) + u * u * cy; }, mid = (u) => lerp(cy, low, Math.pow(4 * u * (1 - u), 0.42)), grit = clamp(Math.max(p.grit, still, 1 - drop / 16));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, x = lerp(-W, W, u), w = W * 2 / n * (0.93 + 0.1 * F.hash(i * 7 + 3)), a = U(u) - 4, b = mid(u) + 5, room = b - a, cut = 0.56 + 0.07 * F.hash(i * 5 + 2);
      tooth(g, x, a, w, lerp(Math.min(room * 0.6, 28 + 9 * F.hash(i * 3 + 1)), room * cut * 1.02, grit), F.hash(i * 9 + 2) * 0.12);
      if (i !== 3) tooth(g, x + 3, b, w * 0.94, -lerp(Math.min(room * 0.4, 19 + 6 * F.hash(i * 11)), room * (1.02 - cut), grit), F.hash(i * 5 + 1) * 0.12);
    }
    g.restore();

  }
  /* he only has one of everything on this side. the moustache goes where the lip is; the horn, the pox and the tooth are the usual ones */
  const SIDE = { moustache: [{ on: 'mouth', s: ['.9,-.5,1.6 .5,-.74,3 -.1,-.5,3 -.7,-.34,2.2 -1.4,-.62,1.5 -1.6,-1.3,1.1 -1.1,-1.6,1 -.9,-1.1,.8', '1,-.46,1.4 1.5,-.7,1.6 2,-.4,1.1 2,.1,.7'], drip: [[0, 0.3, 22]] }], tooth: [{ on: 'mouth', s: ['#-.5,.02,1! -.42,.66,1! .1,.7,1! .16,.06,1! -.5,.02,1!'], drip: [[0, 0.5, 20]] }] };
  const plaster = (g) => { for (const r of [-0.8, 0.8]) at(g, 0, 0, r, 0.92, () => N.plaster.draw(g, C.pale, C.ink)); };
  function spark(g, x, y, r, color, a) { for (const [k, c] of [[1.5, C.ink], [1, color]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const q = a + i * TAU / 8, d = i % 2 ? r * 0.36 * k : r * (k > 1 ? 1.24 : 1); g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } g.closePath(); g.fillStyle = c; g.fill(); } }
  /* a mouth from the side: two rows of English teeth that have never been introduced */
  function mouth(g, t, p, J, jaw, skin, still, mark) {
    const grin = p.grin + still * 0.5, cx = lerp(26, -8, clamp(grin)), cy = 112 - grin * 26 + jaw * 8, U = [75, 105], cu = [38, 117 - Math.max(0, -grin) * 26], lip = J(78, 121), low = J(26, 146 - Math.max(0, grin) * 8), pout = 1 - smooth(2, 13, lip[1] - U[1]), Lp = F.mix(lip, [74, 107], pout), cl = F.mix(low, [cu[0] - 2, cu[1] + 3], pout);      // shut, it is a line and not a hole
    // cheek over the join of the jaw
    g.fillStyle = skin; g.beginPath(); g.moveTo(-60, 80); g.lineTo(cx, cy); g.lineTo(44, 112); const a = J(48, 128), b = J(-10, 156), c = J(-62, 136); g.lineTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.closePath(); g.fill();
    const path = () => { g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cu[0], cu[1], U[0], U[1]); g.quadraticCurveTo(U[0] + 7, (U[1] + Lp[1]) / 2, Lp[0], Lp[1]); g.quadraticCurveTo(cl[0], cl[1], cx, cy); g.closePath(); };
    path(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill();
    const gap = Lp[1] - U[1], grit = clamp(p.grit + still), B = (P, q, k) => { const v = 1 - k; return [v * v * cx + 2 * v * k * q[0] + k * k * P[0], v * v * cy + 2 * v * k * q[1] + k * k * P[1]]; };
    if (gap > 4) {
      g.save(); path(); g.clip();
      if (p.tongue > 0.05) { const m = B(Lp, cl, 0.55); dot(g, m[0] + 6, m[1] - gap * 0.02, 34, 9 + gap * 0.2 * p.tongue, C.hot, 0.16 + jaw * 0.3); }
      for (let i = 0; i < 6; i++) { const k = 0.26 + i * 0.136, q = B(U, cu, k), m = B(Lp, cl, k), room = m[1] - q[1], w = 7 + i * 1.5; tooth(g, q[0], q[1] - 2, w, Math.min(room * lerp(0.62, 0.56, grit), lerp(10 + i * 2.2, 60, grit)) + 2, (F.hash(i * 9 + 2) * 0.16), 1); if (i !== 3) tooth(g, m[0] - 3, m[1] + 2, w * 0.94, -Math.min(room * lerp(0.34, 0.52, grit), lerp(7 + i * 1.4, 60, grit)) - 2, F.hash(i * 5 + 1) * 0.14, 1); }
      g.restore();
    }
    line(g, [[cx + 4, cy - 15, 0.6], [cx - 9, cy - 1, 5.4], [cx - 1, cy + 14, 0.8]], mark);
    line(g, [[66, 58, 0.6], [lerp(50, 40, clamp(grin)), 78, 4], [cx + 20, cy - 8 + grin * 6, 0.8]], mark);
  }
  function tooth(g, x, y, w, h, r) { at(g, x, y, r, 1, () => { g.beginPath(); g.moveTo(-w * 0.52, 0); g.lineTo(w * 0.52, 0); g.lineTo(w * 0.42, h * 0.84); g.quadraticCurveTo(0, h * 1.1, -w * 0.42, h * 0.84); g.closePath(); g.fillStyle = C.pale; g.fill(); }); }
  /* a round eye with two lids of its own skin. leaves the clip on: whoever calls this restores */
  function globe(g, x, y, r, e, mark, skin) {
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.fillStyle = C.pale; g.fillRect(x - r, y - r, r * 2, r * 2);
    line(g, [[x - r, y + 12, 4], [x - r * 0.55, y + 11, 3], [x - r * 0.3, y + 17, 0.8]], C.hot); line(g, [[x - r, y - 6, 4], [x - r * 0.62, y - 7, 3], [x - r * 0.38, y - 14, 0.8]], C.hot);        // he has not blinked since 1687
    const px = x + e.lx * r * 0.52, py = y + e.ly * r * 0.52, pr = r * e.pupil;
    dot(g, px, py, pr + 7, pr + 7, C.hot); dot(g, px, py, pr, pr, C.ink); dot(g, px - pr * 0.5 - 2, py - pr * 0.6 - 2, 3, 3, C.pale);
    for (const [k, side, sl] of [[e.lid, -1, e.ang], [e.low, 1, -0.1]]) { if (k <= 0.12) continue; const h = y + side * (r - r * 2 * k), d = sl * r * 0.7; for (const [c, o] of [[mark, 4.5], [skin, 0]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - r - 3, y + side * (r + 6)); g.lineTo(x + r + 3, y + side * (r + 6)); g.lineTo(x + r + 3, h + d - side * o); g.quadraticCurveTo(x, h + side * 9 - side * o, x - r - 3, h - d - side * o); g.fill(); } }
  }
  /* one eye, and a lens so that it can be twice the size */
  function eye(g, t, T, s, p, hx, hy, skin, still, blow, mark) {
    const x = 2, y = -6, r = 34, see = N.look(s, t, hx, hy), lx = lerp(see.x, p.lead[0], p.lead[2]) * (1 - still), ly = lerp(see.y, p.lead[1], p.lead[2]) * (1 - still), shut = p.pop > 0.02 || p.slate > 0.1 || p.cross > 0.1 || s.mood === 'dying' ? 0 : Math.max(still > 0.1 || STARING[s.mood] ? 0 : F.blink(t, 4.4), blow > 0.4 && s.mood !== 'hurt' ? 1 : 0), lid = Math.max(p.lid * (1 - still) - still * 0.05, shut), low = Math.max(p.low * (1 - still), shut * 0.3), out = clamp(p.lens[0]);
    if (p.pop > 0.02) { g.save(); g.translate(x, y); g.scale(1 + 0.5 * p.pop, 1 + 0.5 * p.pop); g.translate(-x, -y); }
    dot(g, x, y, r + 5, r + 4, C.ink);
    if (lid > 0.96 || lid + low > 0.88) { dot(g, x, y, r, r, skin); line(g, [[x - r, y + 1, 1.6], [x - 4, y + 11, 8], [x + r + 4, y - 3, 2]], mark); } else {
      g.save(); globe(g, x, y, r, { lx, ly, lid, low, ang: p.ang, pupil: lerp(p.pupil, 0.16, still) }, mark, skin);
      g.restore();
    }
    if (p.pop > 0.02) g.restore();
    line(g, [[x - 28, y + 41, 0.8], [x - 2, y + 51, 5.4], [x + 28, y + 41, 0.8]], mark); line(g, [[x - 18, y + 55, 0.8], [x + 2, y + 62, 4], [x + 23, y + 54, 0.8]], mark);
    // the lens
    const lxx = lerp(x, p.lens[1], out), lyy = lerp(y, p.lens[2], out);
    at(g, lxx, lyy, out * p.lens[3], 1, () => {
      g.beginPath(); g.arc(0, 0, r + 9, 0, TAU); g.arc(0, 0, r + 1, TAU, 0, true); g.fillStyle = C.ink; g.fill(); g.beginPath(); g.arc(0, 0, r + 6.4, 0, TAU); g.arc(0, 0, r + 2.4, TAU, 0, true); g.fillStyle = C.pale; g.fill();
      if (lid < 0.96 || out) { g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.fillStyle = C.pale; g.beginPath(); const u = still > 0.5 ? 0 : Math.sin(T * 1.9) * 5; g.moveTo(8 + u, -r); g.lineTo(20 + u, -r); g.lineTo(-8 + u, r); g.lineTo(-20 + u, r); if (out || (T * 0.7) % 3 < 0.16) g.fill(); g.restore(); }
      if (s.enraged > 0.5) broken(g, 1);
    });
    const b = p.brow, up = b[0] + s.talk * 3 + Math.sin(T * 1.7) * 1.2 + still * 8; at(g, 20, -52 - up, b[1] * 0.8 - 0.05, 1, () => { g.translate(-20, 50); N.brow.fill(g, C.ink); });
  }
  /* what a lens looks like that has been turned over */
  const broken = (g, k) => { line(g, [[-30 * k, -20 * k, 1.4], [-12 * k, -8 * k, 5, 1], [-16 * k, 6 * k, 4.4, 1], [6 * k, 18 * k, 4, 1], [10 * k, 35 * k, 1.6]], C.ink); line(g, [[-12 * k, -8 * k, 4.4, 1], [4 * k, -22 * k, 3.8, 1], [10 * k, -35 * k, 1.6]], C.ink); };
  /* what is left of the nose. squeeze it and it plays a note */
  function bellows(g, t, k, skin) {
    const n = 5, step = lerp(19, 9.5, k) + Math.sin(t * 31) * 1.6 * (Stage.calm ? 0 : 1), a = 0.3; at(g, 58, 44, a, 1, () => {
      for (let i = 0; i < n; i++) { const x = i * step, h = 45 - i * 3.4; dot(g, x, 0, 11.5, h + 4, C.ink); dot(g, x + 0.6, -0.6, 7.6, h, skin); line(g, [[x + 1, -h * 0.8, 0.6], [x + 4.6, 0, 2.6], [x + 1, h * 0.8, 0.6]], C.pale); }
      const x = n * step + 7; dot(g, x, 2, 28, 31, C.ink); dot(g, x, 1, 23.6, 26.4, skin); dot(g, x - 5, 20, 9, 5.6, C.ink, -0.3); dot(g, x + 11, 16, 7, 5, C.ink, -0.5); dot(g, x + 6, -13, 7, 5, C.pale, 0.5);
    });
  }
  /* the second law, corrected */
  function slate(g, dark) {
    N.slate.draw(g, C.pale, C.ink); N.slateIn.fill(g, C.ink); write(g, 'F=OW', 0, dark ? 10 : -9, 42, C.pale, -0.05, 'Hand');
  }
  /* where the end of the first finger is */
  const tipOf = (p, x, y) => { const c = Math.cos(p.wrist), d = Math.sin(p.wrist); return [x - 19 * c + 128 * d, y - 19 * d - 128 * c]; };
  function arm(g, t, T, s, p) {
    const dark = N.neg = over(s, p), skin = { fill: dark ? NEG.skin : C.accent, ink: C.ink, nail: C.pale, nails: true }, free = p.over > 0.5 ? 0 : 1, big = 62 * p.fat * smooth(0.7, 1, p.hold), ax = p.hand[0] + Math.sin(T * 1.9 + 2.6) * 5 * free - Math.max(big ? F.within(p.hand[0] - 14, big) : 0, F.within(p.hand[0] + 5 * free, F.hand.out(p.fingers, p.wrist, 0.94, 1.55) * smooth(0, 0.5, Math.cos(p.wrist)))), ay = p.hand[1] + Math.sin(T * 1.3) * 3 * free + (big && !dark ? Math.min(26, F.below(p.hand[1] - 124, big * 2.3)) : 0), [ex, ey] = p.elbow, tip = tipOf(p, ax, ay), back = Math.atan2(ay - ey, ax - ex) + Math.PI / 2;
    tube(g, [[Math.max(520, ex + 200), ey + 90, 130], [Math.max(410, ex + 100), ey + 30, 122], [ex, ey, 110], [lerp(ex, ax, 0.5) + 10, lerp(ey, ay, 0.5), 96], [ax - Math.sin(p.wrist) * 34, ay + Math.cos(p.wrist) * 34, 74]], C.ink, { ink: C.deep, w: [2, 6], shade: LEFT, blunt: 0.4 });
    const [fx, fy] = p.free, r = 62 * p.fat, on = smooth(0.7, 1, p.hold), hx = lerp(fx, tip[0], on), hy = lerp(fy, tip[1] - r * 0.9 + p.heavy * 5, on);        // on: it waits until the finger is nearly under it
    if (p.hold > 0.9) N.at = { x: hx, y: s.enraged > 0.5 ? -372 - hy : hy, r };

    const held = p.clutch > 0.5, fruit = () => {
      const spin = T * 7 * p.whirl;
      apple(g, hx, hy, r, Math.sin(T * 1.9 + 2) * 0.12 * p.hold + (1 - p.hold) * Math.sin(T * 1.3) * 0.5, { print: true, thin: 1 - 0.3 * p.whirl * Math.abs(Math.sin(spin)), neg: dark, sq: p.heavy * 0.5 * Math.sin(t * 40) * 0.3 });
      if (p.whirl > 0.5) for (const side of hx + r + 46 > Stage.view.r ? [Math.PI] : [0, Math.PI]) for (const [out, wide, w] of [[17, 0.62, 6.5], [33, 0.36, 5]]) { const b = side + 0.16 * Math.sin(spin), q = (k) => [hx + Math.cos(b + k * wide) * (r + out), hy + Math.sin(b + k * wide) * (r + out)]; line(g, [[...q(-1), 0.8], [...q(-0.4), w], [...q(0.4), w], [...q(1), 0.8]], C.pale); }        // two arcs on each side of whatever spins, if there is room for them
    };
    at(g, ax, ay, p.wrist, 0.94, () => {
      // he has the slate by its edge: four fingers lie over it on our side, the thumb is behind it. The apple he holds like a jar: palm behind it, thumb up on the left, fingertips round the right
      if (p.slate > 0.05) { const z = clamp(p.slate, 0.1, 1.2); at(g, 2, -50 - 54 * z, -0.05, z, () => slate(g, dark), z * (dark ? -1 : 1)); at(g, 2, -54, Math.PI, 1, () => holds(g, 0, 0, 0.68, 0, skin, { left: true, long: 1.16 })); }
      else if (held) at(g, -4, -98, 0, 1, () => { tube(g, [[3, 104, 34], [-2, 76, 54], [-4, 44, 80]], skin.fill, { ink: C.ink, w: [1.3, 4.2] }); at(g, 4, 98, -p.wrist, 1 / 0.94, () => { g.translate(-ax, -ay); fruit(); }); F.hold.show(g, skin, { r: 46, slim: 0.92, wrist: [2, 96], part: 'front' }); });
      else {
        const bk = 1 - 2 * clamp(p.back), side = bk < 0 ? Math.min(-0.45, bk) : Math.max(0.45, bk);        // on his own chin it shows us its back. It turns over on the way
        at(g, 0, 0, 0, side, () => { F.hand(g, p.fingers, skin, { long: 1.55, slim: 0.8, shade: false, back: bk < 0, away: bk < 0 }); if (p.fingers.curl[0] < 0.4) for (const [y, w] of [[-84, 9], [-116, 7]]) line(g, [[-20 - w, y - 2, 0.6], [-20, y + 3, 2.6], [-20 + w, y - 2, 0.6]], C.ink); }, 1);
      }
      at(g, 0, 26, 0, 1, () => N.lace.draw(g));
    });
    if (p.fat > 0.05 && !held) fruit();
  }

  /* the hand on the page: long fingers, lace, and a sleeve that comes down out of the wig */
  function bossHand(g, t, s) {
    s = leaving(s, t);
    const T = tick(t, s), p = law(s, t), dark = over(s, p), skin = { fill: dark ? NEG.skin : C.accent, ink: C.ink, nail: C.pale, nails: true }, lift = s.lift, v = Stage.view, q = seat(56, v.side ? 6 : -2, 59, -90), grip = Math.max(p.press, s.hurt), up = smooth(0, 1, lift), k = 0.96, lean = -0.5 + up * 0.3, flat = v.side ? 0.8 : 1;      // flat: across one looks down on the hand, or it would hang there
    if (lift < 0.985) {
      const x = q.x - up * (v.side ? Math.max(150, q.x - v.l + 100) : 150), y = q.y - up * 250 + p.sink * 0.4 + s.hurt * 4, [wx, wy] = wristOf(x, y, k, lean), c = Math.cos(lean), d = Math.sin(lean), back = (n) => [wx + d * n, wy - c * n], [ax, ay] = back(92), [bx, by] = back(40);
      if (v.side) sill(g, () => { const f = (b) => y + (b - y) * flat; tube(g, [[ax - 900, f(ay) - 400, 210], [ax - 250, f(ay) - 120, 170], [ax - 90, f(ay) - 50, 140], [bx, f(by), 92]], C.ink, { ink: C.deep, w: [2, 6], shade: LEFT, blunt: 0.3 }); });
      else tube(g, [[ax - 90, ay - 150, 150], [ax - 20, ay - 20, 128], [bx, by, 88]], C.ink, { w: [0, 0], blunt: 0.3 });
      const drum = (i) => Math.max(0, Math.sin(T * TAU / 1.35 - (3 - i) * 0.7) - 0.7) * 2.4 * (1 - grip);
      N.paw.draw(g, up > 0 ? null : [x, y, grip, dark ? 1 : 0, drum(0), drum(1), drum(2), drum(3)], [x - 130, y - 200, x + 100, y + 76], (h) => {
        h.save(); if (v.side) { h.translate(0, y * (1 - flat)); h.scale(1, flat); } holds(h, x, y, k, lean, skin, { left: dark, long: 1.16, grab: grip, free: lift > 0.1, drum }); at(h, wx, wy, Math.PI + lean, 0.94, () => at(h, 0, 16, 0, 1, () => N.lace.draw(h))); h.restore();          // without it whatever is painted after the hand would be as flat as the hand
      });
    }
    if (p.over >= 0.5) { g.save(); g.translate(0, p.sink); sill(g, (h) => flip(h, tipped(s, p), () => arm(h, t, T, s, p)), { x: 0, y: p.sink, rot: 0, s: 1 }); g.restore(); }
  }

  /* ================================================================ APPLE  (page space)
     telegraph: an apple hangs right over the mark it will come down on.
     attack: it leaves his finger, goes up out of sight, and gravity does the rest: straight down, and if there is a second one, from the first to that.
     Seconds from the start of the attack mood, so the finger and the apple agree. */
  const DROP = { dur: 1.2, leaves: 0.3, gone: 0.4, lands: 0.5, step: 0.17, hold: 0.13 };
  const hang = (g, t, c, i, neg) => { const s = c.size * 0.31; apple(g, c.x, c.y - c.size * 0.5 + Math.sin(t * 3.2 + i) * c.size * 0.035, s, Math.sin(t * 2.2 + i) * 0.14, { neg }); };
  function telegraph(g, t, a) { a.cells.forEach((c, i) => hang(g, t, c, i, N && N.neg)); }
  const attack = {
    dur: DROP.dur, hit: (DROP.lands + 0.02) / DROP.dur,
    draw(g, p, a) {
      if (!a.cells.length) return;
      const neg = !!(N && N.neg), t = p * DROP.dur, stops = a.cells.slice().sort((x, y) => x.y - y.y), n = stops.length, last = DROP.lands + DROP.step * (n - 1), end = last + DROP.hold, z = stops[0].size, R0 = z * 0.5, sky = -Stage.view.pageH / 2 - 460;
      if (t < DROP.leaves) return stops.forEach((c, i) => hang(g, t, c, i, neg));                 // it is still on his finger
      const from = N && N.at ? N.at : { x: 170, y: -300, r: 60 }, q = Stage.sceneToScreen(from.x, from.y), f = Stage.screenToPage(q.x, q.y), rf = from.r * Stage.view.s / Stage.view.p;
      if (t < DROP.gone) {                                           // up and out, spinning
        const k = (t - DROP.leaves) / (DROP.gone - DROP.leaves), y = lerp(f.y, sky, k * k); for (const d of [-0.6, 0, 0.6]) line(g, [[f.x + d * rf, y + rf * 3.6, 0.5], [f.x + d * rf, y + rf * 2, 8], [f.x + d * rf, y + rf, 0.6]], C.ink); return apple(g, f.x, y, rf * (1 - 0.2 * k), k * 5, { neg, sq: -1.4 });
      }
      if (t < DROP.lands) {                                          // the whole height of the phone in six frames
        const c = stops[0], u = (t - DROP.gone) / (DROP.lands - DROP.gone), y = lerp(sky, c.y - z * 0.1, u * u);
        for (let i = 0; i < 3; i++) { const o = (i - 1) * z * 0.34, l = z * (3.4 - Math.abs(i - 1) * 1.1); line(g, [[c.x + o, y - l * 1.5, 0.6], [c.x + o, y - l * 0.6, z * 0.12], [c.x + o, y - z * 0.2, 1]], C.ink); }
        return apple(g, c.x, y, R0 * 1.2, 0.1, { neg, sq: -2.2 });
      }
      stops.forEach((c, i) => {
        const u = t - DROP.lands - i * DROP.step; if (u < 0) return;
        const pop = u < 0.05 ? lerp(0.6, 1.2, u / 0.05) : lerp(1.2, 1, clamp((u - 0.05) / 0.12)), die = clamp((t - DROP.dur + 0.2) / 0.2), sd = a.seed * 13 + i * 97;
        crater(g, c, z, pop * (1 - die * die), sd, clamp(u / 0.09) * (1 - die)); juice(g, c, z, u, sd);
      });
      const w = Math.min(n - 1, Math.floor((t - DROP.lands) / DROP.step)), u = t - DROP.lands - w * DROP.step, c = stops[w], next = stops[w + 1];
      if (next) {                                                    // bounce
        const k = u / DROP.step; if (k < 0.3) return apple(g, c.x, c.y + z * 0.1, R0 * 1.12, 0.1, { neg, sq: 3 });
        const v = (k - 0.3) / 0.7; return apple(g, lerp(c.x, next.x, v) + Math.sin(v * Math.PI) * z * 0.5, lerp(c.y, next.y, v) - Math.sin(v * Math.PI) * z * 0.7, R0 * 1.1, v * 6, { neg, sq: -0.8 });
      }
      const out = clamp((t - end) / 0.3), v = u - 0.07, hop = Math.max(0, Math.sin(clamp(v / 0.22) * Math.PI)) * z * 0.3;
      if (u < 0.07) apple(g, c.x, c.y + z * 0.12, R0 * 1.2, 0.08, { neg, sq: 2.2 }); else if (out < 1) apple(g, c.x, c.y - hop, R0 * 1.06 * (1 - out * out * 0.98), -0.12, { neg, sq: hop > 1 ? -0.6 : 0.8 });
    },
  };
  function crater(g, c, z, k, sd, open) {
    if (k < 0.02) return;
    for (let j = 0; j < 6; j++) { const b = j / 6 * TAU + F.hash(sd + j) * 0.5, l = z * (0.72 + F.hash(sd + j * 3) * 0.2) * open; crack(g, c.x, c.y, b, l, z * 0.06 * open, C.ink, sd + j); }
    jag(g, c.x, c.y + z * 0.06, z * 0.56 * k, 13, 0.76, C.ink, sd); jag(g, c.x, c.y + z * 0.04, z * 0.47 * k, 13, 0.8, C.hot, sd);
  }
  function jag(g, x, y, r, n, dip, color, sd) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const b = (i + 0.4 * F.hash(i * 5 + sd)) / (n * 2) * TAU, q = i % 2 ? r * dip : r * (1 + 0.2 * F.hash(i * 11 + sd)); g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q * 0.94); } g.closePath(); g.fillStyle = color; g.fill(); }
  function crack(g, x, y, b, l, w, color, sd) {
    const c = Math.cos(b), d = Math.sin(b), P = [0, 0.3, 0.52, 0.78, 1].map((u, i) => [u * l, i && i < 4 ? F.hash(sd * 5 + i) * l * 0.13 : 0, w * (1 - u)]);
    g.beginPath(); for (const q of P) g.lineTo(x + c * q[0] - d * (q[1] + q[2]), y + d * q[0] + c * (q[1] + q[2])); for (const q of P.reverse()) g.lineTo(x + c * q[0] - d * (q[1] - q[2]), y + d * q[0] + c * (q[1] - q[2])); g.fillStyle = color; g.fill();
  }
  function juice(g, c, z, u, sd) {
    const Q = rnd(sd + 1);
    for (let i = 0; i < 9; i++) {
      const b = -Math.PI * Q(), v = Q.range(200, 440) * z / 88, life = Q.range(0.3, 0.56), r = Q.range(4, 9) * (1 - u / life) * z / 88, x = c.x + Math.cos(b) * v * u, y = c.y + Math.sin(b) * v * u + 900 * u * u; if (r <= 0.6) continue;
      F.drop(g, x, y, r, Math.atan2(Math.sin(b) * v + 1800 * u, Math.cos(b) * v), i % 3 ? C.hot : C.pale, C.ink);
    }
  }

  /* ================================================================ */
  function build() {
    L = {}; wet.k.fill(0); wet.glow = 0; buildApple(); buildLab(); buildNewt(); buildOrchard(); buildNewton(); buildFront();
    for (const k in L) if (k !== 'over' && k !== 'loud') L[k].paint();                // pay for the pictures now, not on the first frame
    [...W.sprites, ...N.sprites].forEach((s) => s.bake());
  }
  function free() {
    if (!L) return;
    for (const k in L) L[k].free();
    [...W.sprites, ...N.sprites].forEach((s) => s.free());
    R = K = W = N = L = A = null;
  }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.physics = { moods: ['crossed'], home: 0.86,
    border: () => (N && N.neg ? [0.27, 0.33] : null),         // a red skin is paper too, when everything is ink on paper (src/gfx/epic.js)
    palette: C, build, free,
    classroom, student, studentHand,
    world, boss: F.back(boss), bossHand: F.back(bossHand),
    telegraph, attack, morphBeat,
  };
})(window.BT = window.BT || {});

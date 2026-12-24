/* BLEEDTHROUGH: Physics. Newt, who hangs from the ceiling because nobody has told him why not,
   and Sir Isaac Newton, who will tell you, and write you a ticket.

     CLOCK    one clock for the whole room, so that he can stop it
     LAB      the classroom
     NEWT     poses, then parts, then draw. He is drawn the right way up and turned over
     ORCHARD  the world: a Newton's cradle the size of a house, and what is in orbit round him
     NEWTON   poses, then parts, then draw
     APPLE    telegraph, attack and the gravity marks, in page space
   The echo: Newt balances an apple on the wrong side of his finger, looks at you through a round lens, has a
   plaster on his forehead and hangs upside down. Newton does the first three. In phase two he does the fourth. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, spatter, bristles } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, combed, track, lay, corner } = F, Stage = BT.Stage;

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
      const fresh = m !== mood || mt < was - 1e-4, dt = now ? Math.min(4, fresh ? mt : Math.max(t - last, mt - was)) : 0; if (!now) { now = goal; mood = m; was = mt; last = t; since = 9; for (const k of keys) { off[k] = flat(goal[k]).fill(0); vel[k] = off[k].slice(); free[k] = 1; } return now; }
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
  /* a Newton's cradle: how far the first and the last ball are out (0..1) */
  const swing = (T, every) => { const k = Math.sin(T * TAU / every); return [Math.max(0, -k), Math.max(0, k)]; };

  /* ================================================================ COLOUR
     s.flood 0 is ink on paper, 1 is an orchard. Six things change on the way, the biggest first and the skin last, each of them in one go: a wet
     front runs out from his face, where you hit him, with a dark rim, and is through in a fifth of a second */
  const LOUD = { sky: C.accent, hill: C.deep, trim: C.deep, cloth: C.deep, apple: C.hot, shine: C.accent, plaster: C.accent, skin: C.hot };
  const WASH = [0.03, 0.2, 0.37, 0.54, 0.71, 0.88], REACH = [[70, 420], [60, 330], [60, 330], [60, 330], [50, 190], [10, 340]], SKY = 0, ROOM = 1, CLOTH = 2, FRUIT = 3, HAIR = 4, SKIN = 5;
  const wet = { k: [0, 0, 0, 0, 0, 0], t: -1, at: null, on: -1 };
  function seep(g, t, s) {
    const f = s.flood || 0; if (t !== wet.t) {
      const dt = t - wet.t, jump = dt < 0 || dt > 0.3; wet.t = t; wet.on = -1;
      for (let i = 0, open = true; i < 6; i++) { const k = wet.k[i]; if (f < WASH[i]) wet.k[i] = 0; else if (jump) wet.k[i] = 1; else if (open && !(i <= ROOM && L.loud.dirty)) wet.k[i] = Math.min(1, k + dt / 0.21); if (wet.k[i] > 0 && wet.k[i] < 1) wet.on = i; if (wet.k[i] < 0.6 && f >= WASH[i]) open = false; }      // one after the other, even if one blow was enough for three
    }
    if (wet.on >= 0) wet.at = g.getTransform();
  }
  function halo(g, i, pad) {
    const [a, b] = REACH[i], k = wet.k[i], r = lerp(a, b, k * (1.3 - 0.3 * k)) + pad, n = 30; g.beginPath();
    for (let j = 0; j < n * 2; j++) { const q = j / (n * 2) * TAU, z = j % 2 ? 0.9 + 0.05 * F.hash(j * 7 + i) : 1 + 0.13 * F.hash(j * 13 + i * 5); g.lineTo(Math.cos(q) * r * z, -186 + Math.sin(q) * r * z); } g.closePath();
  }
  /* paint(colour) in the old colour, in the new one, or half way from one to the other */
  function wash(g, i, old, now, paint) {
    const k = wet.k[i]; if (k <= 0 || k >= 1 || !wet.at) return paint(k >= 1 ? now : old);
    const m = g.getTransform(); paint(old); for (const [pad, c] of [[7, INK], [0, now]]) { g.save(); g.setTransform(wet.at); halo(g, i, pad); g.clip(); g.setTransform(m); paint(c); g.restore(); }
  }
  const tint = (i, old, now) => (wet.k[i] >= 0.5 ? now : old);         // for things too small to watch

  /* ================================================================ LAB
     A window, a tree, and an apple every few seconds. Most of them fall down. */
  const TILT = 0.055;
  const tilted = (g, fn) => { g.save(); g.translate(0, -180); g.rotate(TILT); g.translate(0, 180); fn(); g.restore(); };
  function paintLab(g, v, c) {                                         // c: the same room in colour
    const sky = c ? c.sky : PAPER, pop = (k) => (c ? C[k] : PAPER);
    seed(31000); g.fillStyle = INK; g.fillRect(-500, -520, 1000, 1500);
    tilted(g, () => {
      R.pane.fill(g, sky);
      feather('-246,-440 -238,-210 -258,-20', { n: 36, len: [14, 54], w: 11, dir: 0.06, flat: 1 }).fill(g, INK); feather('252,-440 242,-210 262,-20', { n: 36, len: [14, 58], w: 12, dir: Math.PI - 0.06, flat: 1 }).fill(g, INK);
      g.save(); R.pane.clip(g);
      if (c) { R.hill.fill(g, c.hill); R.grass.fill(g, INK); }
      // the tree in question. it stands behind the half of him that is in the light
      brush('262,20,70 236,-60,50 244,-150,46 226,-250,36 200,-340,26', { rough: 3 }).fill(g, INK);
      blot('20,-470! 24,-392 -8,-372 -22,-330! 6,-312 -4,-284 14,-262! 2,-236 20,-206 50,-210! 46,-176 70,-152 96,-164! 104,-130 142,-122 160,-150! 184,-128 220,-134 232,-160! 262,-150 300,-170! 300,-470!', { rough: 3 }).fill(g, INK);
      feather('-20,-330 -2,-284 4,-236 48,-196 70,-154 104,-138 150,-128 226,-140', { n: 26, len: [8, 26], w: 11, dir: 2.1, flat: 1 }).fill(g, INK);
      const Q = rnd(311); for (let i = 0; i < 30; i++) blot(put('-13,0! -3,-7 13,-2! 2,6', Q.range(130, 240), Q.range(-340, -150), Q.range(0.6, 1), Q.range(0.7, 1), Q.range(-0.9, 0.9))).fill(g, c && i % 3 === 1 ? c.hill : sky);
      for (const [x, y, k] of [[148, -178, 1], [196, -268, 0.8], [172, -318, 0.9], [226, -196, 0.8]]) { form(put('0,-12 9,-16 18,-9 17,4 11,14 4,16 -4,15 -12,13 -17,3 -17,-9 -8,-16', x, y, k), { w: [1, 2], shade: 0.8 }).draw(g, pop('hot'), INK); brush(`${x + 5},${y - 2},1 ${x + 10},${y + 4},5 ${x + 2},${y + 11},1`).fill(g, INK); }
      brush('-240,-300,2 -170,-306,9 -110,-296,3', { rough: 1.8, dry: 0.4 }).fill(g, INK); brush('-230,-120,3 -190,-126,12 -130,-118,2', { rough: 1.8, dry: 0.4 }).fill(g, INK);
      blot('-300,30! -300,-22! -180,-30 -60,-22 60,-34 180,-24 300,-30! 300,30!', { rough: 1.6 }).fill(g, INK);
      feather('-190,-28 -60,-20 60,-32 180,-22 280,-28', { n: 40, len: [8, 26], w: 5, dir: -1.5, flat: 1 }).fill(g, INK);
      g.restore();
      for (const s of ['4,-450,13 0,-220,12 4,-10,14', '-270,-300,13 0,-296,11 270,-304,14']) brush(s, { rough: 1.4 }).fill(g, INK);
      brush('-290,-16,18 0,-10,14 300,-18,19', { rough: 1.6 }).fill(g, INK); brush('-290,-4,2.6 -40,1,4.6 310,-6,2.6', { rough: 1.2, dry: 0.2 }).fill(g, PAPER);
      // left: the board. nobody asked him to show his working
      for (const s of ['-460,-296,5 -360,-300,4 -276,-297,5', '-277,-300,4 -274,-180,5 -278,-62,4', '-460,-60,7 -360,-57,9 -274,-61,6']) brush(s, { rough: 0.8 }).fill(g, PAPER);
      write(g, 'F = ma', -324, -262, 25, PAPER, -0.05, 'Display'); write(g, '(ow)', -304, -234, 20, pop('hot'), 0.08);
      dot(g, -350, -152, 15, 15, PAPER); dot(g, -350, -152, 12, 12, INK); line(g, [[-350, -137, 2.4], [-348, -98, 2.4]], PAPER); for (const s of ['-348,-120,2.2 -372,-128,1', '-348,-120,2.2 -326,-112,1', '-348,-98,2.4 -364,-72,1', '-348,-98,2.4 -334,-72,1']) brush(s).fill(g, PAPER);
      dot(g, -350, -190, 8, 8, pop('hot')); line(g, [[-350, -198, 2], [-346, -206, 1.6]], pop('accent')); chevronInk(g, -324, -172, PAPER); write(g, 'me', -312, -140, 17, PAPER, 0.06);
      // right: the poster is the right way up, for him
      at(g, 317, -214, 0.06 + Math.PI, 1, () => {
        form('-46,-62! 46,-62! 46,62! -46,62!', { w: [2, 5], rough: 0.8 }).draw(g, pop('hot')); brush('-40,-50,3 0,-47,5 40,-50,3', { rough: 0.5 }).fill(g, INK);
        blot('-13,-46! -15,-26 -22,-8 -18,14 -8,24 8,24 18,14 22,-8 15,-26 13,-46! 6,-46! 4,-26 -4,-26 -6,-46!', { rough: 0.6 }).fill(g, INK); blot('-15,-22 -18,-38! -8,-32 8,-32 18,-38! 15,-22 0,-12', { rough: 0.5 }).fill(g, INK);
        dot(g, -6, -22, 4, 5, PAPER); dot(g, 6, -22, 4, 5, PAPER); dot(g, -6, -22, 1.4, 3.6, INK); dot(g, 6, -22, 1.4, 3.6, INK); brush('10,22,5 16,34,4 8,42,1.4').fill(g, INK);
        write(g, 'HANG IN', 0, 40, 17, INK, 0, 'Display'); write(g, 'THERE', 0, 54, 16, INK, 0, 'Display');
      });
      brush('284,-70,6 360,-74,9 460,-70,6', { rough: 0.8 }).fill(g, PAPER);
      form('300,-124! 376,-126! 374,-78! 302,-76!', { w: [2, 5], rough: 0.6 }).draw(g, pop('accent')); write(g, 'do not', 338, -98, 17, INK, -0.03); write(g, 'open', 338, -84, 16, INK, -0.03);
    });
    seed(31400); g.fillStyle = INK; g.fillRect(-500, 2, 1000, v.b + 20); brush('-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4', { rough: 1.2 }).fill(g, PAPER);
    const Q = rnd(37); for (let i = 0; i < 16; i++) { const side = i % 2 ? 1 : -1, y = 14 + Q() * Math.max(60, v.b - 20), x = side * Q.range(230, 420), l = Q.range(60, 170); brush(`${x - l},${y},.2 ${x - l * 0.3},${y + 2},${Q.range(0.8, 1.8)} ${x + l},${y - 1},.2`, { rough: 0.6, step: 9 }).fill(g, PAPER); }
  }
  const chevronInk = (g, x, y, c) => line(g, [[x - 7, y - 10, 1], [x, y + 8, 3.4, 1], [x + 7, y - 10, 1]], c);
  function buildLab() {
    seed(30990); R = { pane: blot('-260,-470! 262,-470! 248,-300 252,-160 272,-12! -268,-6! -248,-160 -244,-300', { rough: 2.4, step: 7 }) };
    R.fruit = blot('0,-9 6,-12 13,-7 13,2 9,10 3,12 -3,11 -9,10 -13,2 -13,-7 -6,-12', { rough: 0.6 }); R.glint = brush('5,-7,1 9,-3,2.4 8,3,.8'); L.room = Stage.layer((g, v) => paintLab(g, v, null)); L.loud = Stage.layer((g, v) => paintLab(g, v, LOUD));
    R.hill = blot('-300,40! -300,-58! -220,-70 -120,-58 -30,-66 70,-92 160,-104 300,-96! 300,40!', { rough: 1.8 });
    R.grass = merge(...[[-214, -44], [-170, -36], [96, -72], [122, -58], [158, -78], [186, -56], [70, -54]].map(([x, y]) => feather(`${x - 12},${y} ${x},${y + 2} ${x + 12},${y}`, { n: 4, len: [7, 17], w: 5, dir: -1.45, flat: 1 })));
  }
  function classroom(g, t, s) {
    inWorld = false; seep(g, t, s); if (L.loud.dirty && ((s.flood || 0) > 0.02 || (s.mood === 'idle' && s.moodT > 1.2))) L.loud.paint();
    const a = wet.k[SKY], b = wet.k[ROOM]; if (b < 1) lay(g, L.room);
    if (a > 0 && b < 1) {                                             // the sky comes first, then everything under it
      g.save(); if (a < 1 && wet.at) { halo(g, SKY, 0); g.clip(); } g.save(); g.translate(0, -180); g.rotate(TILT); g.translate(0, 180); R.pane.clip(g); g.translate(0, -180); g.rotate(-TILT); g.translate(0, 180); lay(g, L.loud); g.restore(); g.restore();
      g.save(); g.translate(0, -180); g.rotate(TILT); g.translate(0, 180); R.hill.clip(g); g.translate(0, -180); g.rotate(-TILT); g.translate(0, 180); lay(g, L.room); g.restore();
    }
    if (b > 0) { g.save(); if (b < 1 && wet.at) { halo(g, ROOM, 0); g.clip(); } lay(g, L.loud); g.restore(); }
    tilted(g, () => {
      for (let i = 0; i < 3; i++) {                                   // one in five has not heard about gravity
        const k = t * 0.31 + i * 0.35, n = Math.floor(k), u = k - n, up = (n * 3 + i) % 5 === 2, y = up ? lerp(-44, -400, u * u * 1.6) : lerp(-120, -40, Math.min(1, u * u * 5)), x = (up ? -158 : 146) + F.hash(n * 7 + i * 13) * 30; if (y < -420 || u > (up ? 0.9 : 0.56)) continue;
        at(g, x, y, (up ? Math.PI : 0) + u * 3 * F.hash(n + i), 0.9, () => { R.fruit.fill(g, INK); if (wet.k[FRUIT] >= 0.5) { g.save(); g.scale(0.74, 0.76); R.fruit.fill(g, LOUD.apple); g.restore(); } R.glint.fill(g, PAPER); brushStem(g); });
        for (const d of [-1, 1]) line(g, [[x + d * 7, y - (up ? -1 : 1) * 18, 0.4], [x + d * 7, y - (up ? -1 : 1) * 36, 2.2], [x + d * 7, y - (up ? -1 : 1) * 50, 0.4]], INK);
      }
      const b = t % 5.3; if (b < 3.4) { const lx = clamp((s.look.x - 330) / 300, -1, 1) * 2; g.fillStyle = INK; g.fillRect(309, -127, 58, 5); for (const x of [326, 350]) { dot(g, x, -134, 8.5, 8, INK); dot(g, x, -134, 6.2, b > 3.2 || b < 0.15 ? 0.8 : 5.6, PAPER); dot(g, x + lx, -133, 1.5, 4, INK); } }      // he did not open it. it opened
    });
  }
  const brushStem = (g) => line(g, [[0, -9, 2], [3, -17, 2.6]], INK);

  /* ================================================================ NEWT
     Head space is the right way up: 0,0 between his eyes, chin at +118, hair at -90. The whole boy is turned over and hangs at scene -6,-172.
       head   x y turn size       lid [l, r] upper lids, low, slant (+ angry), pupil      specs [x, y, turn] his glasses, on their way up
       brow   [up, slant] each    mouth see BT.Figure.mouth      gloom his face goes dark and the lenses do not
       hand   wrist x, y, turn in the scene, fingers, elbow      hold 1 the apple is stuck to the fingertip, else at free [x, y]
       hair   0 hanging .. 1 all directions      swing how far the pendulum goes      steps how fast the little man on the page walks
       drop   he comes off the ceiling      sweat, tear, press, over, lead: as for any other face
       lick   0..1 his tongue has fallen out of his mouth, and there is only one way things fall      dizzy 0..1      brolly 0..1 a very small umbrella */
  const HANGS = { curl: [0, 0.9, 1, 1], spread: 0.1, thumb: 0.5, tuck: 0.5, lean: 0 };
  const KID = {
    idle: {
      x: 0, y: 0, turn: 0.07, size: 1, lid: [0.4, 0.26], low: [0.14, 0.2], slant: 0.1, pupil: 0.44, specs: [0, 0, 0], brow: [[0, 0.3], [13, -0.2]],
      mouth: { w: 41, l: -2, r: -17, top: 2, open: 9, skew: 0.35, tooth: 12, low: 0, grit: 0, tongue: 0, lip: 7 }, gloom: 0,
      hand: [176, -190], wrist: 3.12, fingers: HANGS, elbow: [262, -286], hold: 1, free: [192, -60], hair: 0, swing: 1, steps: 1, drop: 0, sweat: 0, tear: 0, press: 0, over: 0, lead: [0, 0, 0], still: 1, lick: 0, dizzy: 0, brolly: 0, cross: 0, bead: 0,
    },
    smug: (mt, t) => ({
      x: -8, turn: -0.12 + Math.sin(t * 6.5) * 0.02, lid: [1, 0.4], low: [0.4, 0.2], slant: -0.1, lead: [0.12, -0.1, 0.9], brow: [[8, -0.2], [20, -0.35]], mouth: { w: 48, l: -16, r: -24, top: 4, open: 26 + Math.abs(Math.sin(t * 6.5)) * 6, tooth: 12, low: 0, tongue: 0.8, lip: 7, skew: 0.1 },
      hand: [174, -204 + Math.abs(Math.sin(t * 6.5)) * 8], wrist: 3.12 + Math.sin(t * 6.5) * 0.2, fingers: F.hand.point, hold: 1, still: 0,
    }),
    /* the finger goes to the chin, which from here is up */
    think: (mt, t) => ({
      x: 6, turn: 0.15, lid: [0.02, 0.24], low: [0, 0.26], slant: 0.05, lead: [0.5, 0.95, 0.9], brow: [[18, -0.2], [-2, 0.55]], mouth: { w: 20, l: 2, r: -3, top: 2, open: 2, skew: 0.8, tooth: 0, low: 0, lip: 8 },
      hand: [150 + Math.sin(t * 2.2) * 3, -262 + Math.sin(t * 2.2) * 4], wrist: 4.86, fingers: { curl: [0.14, 0.9, 1, 1], spread: 0.1, thumb: -0.4, tuck: 0.2, lean: -0.1 }, elbow: [262, -230], hold: 0, free: [204 + Math.sin(t * 1.4) * 14, -96 + Math.cos(t * 1.4) * 16], steps: 2, still: 0,
    }),
    /* his glasses fall off. they fall up */
    rattled: (mt, t) => ({
      y: 6, turn: 0.02 + Math.sin(t * 35) * 0.01, lid: [-0.1, -0.1], low: [-0.1, -0.1], slant: -0.4, pupil: 0.13, specs: [10 + mt * 60, 26 + Math.min(1.1, mt) * Math.min(1.1, mt) * 560, 0.3 + mt * 1.6], brow: [[24, -0.7], [26, -0.75]],
      mouth: { w: 34, l: 12, r: 9, top: 0, open: 24 + Math.sin(t * 28) * 3, grit: 1, tooth: 10, lip: 7, skew: 0 }, hand: [180 + Math.sin(t * 37) * 2.5, -200], wrist: 2.9, fingers: F.hand.open, hold: 0, free: [206 + mt * 6, -70 - 420 * mt * mt], hair: 0.9, swing: 2, steps: 4, sweat: 1, press: 1, still: 0,
    }),
    /* rung like a bell. for him the tongue hangs out; for everybody else it hangs up */
    hurt: (mt, t, s) => { const f = kidHit(mt, s), hold = 0.2, u = Math.max(0, mt - hold), a = 0.3 + 0.42 * f; return {
      x: -8 - 10 * f, y: 6, turn: u ? a * Math.cos(u * 8) * Math.exp(-1.5 * u) : a, size: 1.04, lid: [-0.1, -0.1], low: [-0.1, -0.1], dizzy: 1, brow: [[24 + 8 * f, -0.7], [26 + 8 * f, -0.75]], specs: [2, 6, 0.1 + 0.1 * f], mouth: { w: 37 + 5 * f, l: 7, r: 5, top: -2, open: 34 + 16 * f, grit: 0, skew: 0, tooth: 11, low: 0, tongue: 0, lip: 7 }, lick: 0.72 + 0.34 * f,
      hand: [194, -186], wrist: 2.5, fingers: F.hand.claw, hold: 0, free: [214 + mt * 240, -60 - 300 * mt + 760 * mt * mt], hair: 0.5 + 0.6 * f, swing: 0.4, steps: 0, press: 1, still: 0,
    }; },
    /* somebody has drawn on him. with his own page watching */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.55], [0.3, 0.46]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9); return {
      x: 28 * j, y: 20 * j - 4, turn: 0.05 + 0.24 * j, lid: [-0.06, -0.06], low: [0.06, 0.1], slant: -0.1, pupil: 0.3, cross: smooth(0.05, 0.16, mt), specs: [3, 9 + 10 * w, -0.13 - 0.2 * w], brow: [[24, -0.6], [2, 0.75]],
      mouth: { w: 13, l: 7, r: 7, top: 8, open: 6, skew: 0, tooth: 0, low: 0, grit: 0, tongue: 0, lip: 9 }, hand: [168, -204 - 12 * w], wrist: 2.72 - 0.3 * w, fingers: { curl: [0.05, 0.12, 0.2, 0.26], spread: 1, thumb: -0.9, tuck: 0, lean: 0 }, hold: 0, free: [204, -60 + 1100 * mt * mt], hair: 0.55 * w, swing: 0.1, steps: 0, press: 1, still: 0,
    }; },
    /* whatever is coming is coming from down there. he has made calculations */
    dread: (mt, t) => ({
      x: -20, y: -14, turn: -0.05, size: 1, lid: [-0.1, -0.1], low: [-0.1, -0.1], slant: -0.45, pupil: 0.15, brow: [[26, -0.75], [28, -0.8]], mouth: { w: 21, l: 10, r: 8, top: 0, open: 10 + Math.sin(t * 29) * 2, grit: 1, skew: 0, tooth: 6, low: 5, lip: 7 },
      hand: [196 + Math.sin(t * 35) * 1.6, -206], wrist: 3.4, fingers: { curl: [0.9, 1, 1, 0.98], spread: 0, thumb: 0.8, tuck: 0.5, lean: 0 }, hold: 0, free: [206, 120], brolly: 1, hair: 0.8, swing: 0.6, steps: 0, sweat: 1, press: 1, still: 0,
    }),
    windup: (mt, t) => {
      const k = smooth(0, 0.8, mt), j = k * (Stage.calm ? 0 : 1);
      return {
        x: 6, y: 8, turn: -0.07, size: 1.09, lid: [0.3, 0.3], low: [0.34, 0.34], slant: 0.7, pupil: 0.16, brow: [[-8, 0.85], [-8, 0.85]], gloom: 1, mouth: { w: 54, l: -20, r: -23, top: 4, open: 23, grit: 1, skew: 0, tooth: 10, lip: 7 },
        hand: [180 + Math.sin(t * 44) * 1.8 * j, -226 + Math.sin(t * 40) * 1.8 * j], wrist: 3.12, hold: 1, hair: 0.3, swing: 0.25, steps: 0, press: 1, still: 0,
      };
    },
    attack: (mt) => ({
      x: track(mt, [[0, 6], [0.24, 14], [0.33, -10, 1], [1, 0]]), y: track(mt, [[0, 8], [0.24, -24], [0.33, 26, 1], [1, 0]]), size: track(mt, [[0, 1.08], [0.24, 0.98], [0.33, 1.2, 1], [1, 1.02]]), turn: track(mt, [[0, -0.07], [0.24, -0.18], [0.33, 0.12, 1], [1, 0.07]]),
      lid: [0, 0], low: [0, 0], slant: 0.6, pupil: 0.16, brow: [[2, 0.8], [2, 0.8]], gloom: track(mt, [[0.2, 1], [0.34, 0]]), hair: 0.7, press: 1, steps: 0, still: 0, mouth: { w: 44, l: -4, r: -8, top: -4, open: track(mt, [[0, 23], [0.24, 34], [0.33, 50, 1], [1, 26]]), tooth: 12, low: 7, tongue: 1, lip: 7 },
      hand: track(mt, [[0, [180, -226]], [0.24, [196, -266]], [0.33, [108, -88], 1], [0.72, [108, -84]], [1.05, [176, -190]]]), wrist: track(mt, [[0, 3.12], [0.24, 2.8], [0.33, 3.3, 1], [1.05, 3.12]]), hold: mt < 0.3 ? 1 : 0, free: [104, track(mt, [[0.3, -40], [0.36, 30, 1], [0.6, 60]])], over: mt > 0.3 && mt < 0.85 ? 1 : 0,
    }),
    /* laughing upside down. the tears go into his hair */
    roar: (mt, t) => ({
      y: -4 + Math.sin(t * 24) * 3, turn: 0.18 + Math.sin(t * 5) * 0.05, size: 1.05, lid: [1, 1], low: [0.6, 0.6], brow: [[8, -0.3], [10, -0.35]], mouth: { w: 48, l: -16, r: -18, top: 0, open: 50 + Math.sin(t * 24) * 6, tooth: 12, low: 0, tongue: 1, lip: 7 },
      hand: [180, -212], wrist: 2.95 + Math.sin(t * 12) * 0.12, fingers: F.hand.claw, hold: 0, free: [206 + Math.sin(t * 6) * 8, -66 + Math.cos(t * 6) * 8], hair: 0.55, swing: 1.6, steps: 5, tear: 1, press: 0, still: 0,
    }),
    /* everything in the room agrees to fall normally again. he hears about it last, and has time to wave */
    dying: (mt, t) => { const go = 0.66; return {
      turn: track(mt, [[0, 0.02], [0.3, -0.05], [0.62, 0.04], [1.2, 0.3]]), lid: [-0.1, -0.1], low: [-0.1, -0.1], slant: -0.5, pupil: 0.13, specs: [0, track(mt, [[0.1, 0], [0.6, 18]]), 0.1], brow: [[27, -0.75], [29, -0.8]], lead: [0, track(mt, [[0.1, 0.9], [0.24, -0.9, 1], [0.42, -0.9], [0.52, 0.3, 1]]), 0.9],
      mouth: { w: track(mt, [[0.42, 14], [0.56, 30, 1], [0.7, 40]]), l: track(mt, [[0.4, 8], [0.52, -4, 1], [0.66, 8]]), r: track(mt, [[0.4, 8], [0.52, -6, 1], [0.66, 8]]), top: 0, open: track(mt, [[0, 14], [0.42, 9], [0.54, 13], [0.64, 13], [0.74, 58, 1]]), tooth: 9, tongue: 0.6, low: 7, grit: mt < 0.64 ? 1 : 0, lip: 7, skew: 0 },
      hand: track(mt, [[0, [180, -200]], [0.3, [182, -150]], [0.7, [182, -168]], [1, [196, -300]]]), wrist: mt < 0.7 ? track(mt, [[0, 3], [0.3, 0.1]]) + Math.sin(mt * 34) * 0.3 * smooth(0.28, 0.36, mt) : 0.5, fingers: F.hand.open, elbow: track(mt, [[0.1, [262, -286]], [0.3, [262, -110]]]),
      hold: 0, free: [206, track(mt, [[0.02, -60], [0.3, 60]])], hair: track(mt, [[0.6, 0], [0.76, 1]]), swing: 0.6, steps: 0, sweat: mt < go ? 1 : 0, drop: mt < go ? track(mt, [[0.18, 0], [0.24, 16, 1], [0.42, 16], [0.48, 24, 1]]) : 24 + 1500 * (mt - go) * (mt - go), press: 0, still: 0,
    }; },
  };
  const KID_PART = { lid: 'eyes', low: 'eyes', slant: 'eyes', pupil: 'eyes', lead: 'eyes', cross: 'eyes', specs: 'loose', brow: 'face', mouth: 'face', gloom: 'soft', hand: 'hand', wrist: 'wrist', fingers: 'fingers', elbow: 'elbow', hold: 'far', free: 'far', hair: 'loose', swing: 'soft', steps: 'cut', drop: 'far', sweat: 'soft', bead: 'soft', tear: 'soft', press: 'far', over: 'cut', still: 'soft', lick: 'fingers', dizzy: 'cut', brolly: 'soft' };
  const KID_TEMPO = { hurt: [3.4, 0, 1.6], crossed: [4, 0, 1.5], dread: [1.8, 0.3, 1.2], rattled: [1.7, 0.3, 1], attack: [2.6, 0, 1.4], dying: [1.8, 0.4, 1.3], roar: [1.2, 1, 1.1], windup: [1.1, 1, 1.1], idle: [0.92, 0.5, 1.15] };
  const CALMLY = { idle: 1, smug: 1, think: 1 };                      // s.load only counts in these
  /* now and then the apple forgets which way it is going, and he has to wait for it */
  function kidHop(p, s, t) {
    const u = ((t + 3.6) % 11.3) - 1; if (s.mood !== 'idle' || s.morph || s.calm || u < 0 || u > 1.2 || p.hold < 0.95 || (s.load || 0) > 0.3) { const x = K.hopX(K.pose.clock, 0), y = K.hopY(K.pose.clock, 0); return Math.abs(x) + Math.abs(y) < 0.3 ? p : { ...p, hop: [x, y, 0] }; }
    const dip = u < 0.2 ? Math.sin(u / 0.2 * Math.PI) * -9 : 0, k = clamp((u - 0.16) / 0.74), up = k * (1 - k) * 4, land = u > 0.9 ? Math.sin((u - 0.9) / 0.3 * TAU) * 7 * (1.2 - u) / 0.3 : 0, on = smooth(0.12, 0.24, u) * (1 - smooth(0.95, 1.2, u));
    return { ...p, hand: [p.hand[0], p.hand[1] + dip + land], hop: [K.hopX(K.pose.clock, 16 * up), K.hopY(K.pose.clock, -112 * up), k * TAU], lead: F.mix(p.lead, [0.95, 0.5 - up * 0.9, 1], on), lid: p.lid.map((v) => lerp(v, 0.06, on)) };
  }
  const kid = (s, t) => K.fret(kidHop(K.pose(s, t), s, t), K.nerve(t, CALMLY[s.mood] && !s.morph ? s.load || 0 : 0), t);
  /* s.load: there is something lying on the page. He looks at it, then his grin goes stiff, then he holds on to his glasses. Things fall up in here */
  function kidFret(p, n, t) {
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.5) % 1, peek = Math.max(a * smooth(0.28, 0.33, u) * (1 - smooth(0.62 + 0.2 * b, 0.68 + 0.2 * b, u)), c * 0.92), m = p.mouth, j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.4;
    return { ...p, x: lerp(p.x, -16, c), y: p.y - 14 * c + 5 * peek * (1 - c), turn: lerp(p.turn, -0.08, c), size: p.size * (1 - 0.05 * c), lead: F.mix(p.lead, [-0.1, 1, 1], peek), pupil: p.pupil * (1 - 0.45 * Math.max(b * 0.5, c)), slant: lerp(p.slant, -0.3, b), swing: p.swing * (1 - 0.8 * c),
      lid: p.lid.map((v) => lerp(v, -0.06, Math.max(b * 0.7, c, peek * 0.6))), low: p.low.map((v) => lerp(v, -0.06, Math.max(b * 0.6, c))), brow: [[lerp(p.brow[0][0], 20, b), lerp(p.brow[0][1], -0.5, b)], [lerp(p.brow[1][0], 22, b), lerp(p.brow[1][1], -0.55, b)]],
      mouth: { ...m, w: lerp(m.w, 36, b), l: lerp(m.l, 1 + 7 * c, b), r: lerp(m.r, -1 + 7 * c, b), open: lerp(m.open, 13, b), skew: m.skew * (1 - b), grit: lerp(m.grit, 1, b), tongue: (m.tongue || 0) * (1 - b) }, bead: b, sweat: Math.max(p.sweat, 0.8 * c), hair: Math.max(p.hair, 0.35 * c),
      hand: F.mix(p.hand, [142 + j, -158 + j], c), wrist: lerp(p.wrist, 4.62, c), fingers: F.mix(p.fingers, { curl: [0.42, 0.5, 0.9, 1], spread: 0.1, thumb: -0.1, tuck: 0.3, lean: 0 }, c), elbow: F.mix(p.elbow, [250, -262], c), hold: p.hold * (1 - c), free: F.mix(p.free, [206 + Math.sin(t * 1.4) * 5, -74 + Math.cos(t * 1.4) * 8], c), steps: b > 0.6 ? 0 : p.steps, press: Math.max(p.press, c) };
  }

  function buildNewt() {
    seed(30100); K = { pose: mover(KID.idle, KID, KID_PART, KID_TEMPO), look: F.gaze(240), nerve: late(7, 1), fret: kidFret, hopX: late(38, 0.9), hopY: late(38, 0.9), lean: late(16, 1), slip: late(22, 0.7), stroll: late(10, 1), bob: late(30, 1), follow: late(20, 1), ball: { t: -9, x: 0, y: 0, k: 0 }, feet: [0, 1].map(() => [late(36, 0.85), late(36, 0.85)]) };
    // gravity's one success in this drawing
    K.hair = blot('-96,30! -112,-10 -118,-50 -146,-84! -122,-82 -106,-88! -112,-120 -132,-158! -98,-138 -82,-122! -78,-152 -86,-190! -58,-160 -46,-132! -34,-164 -30,-206! -8,-168 0,-136! 14,-160 28,-196! 38,-162 40,-130! 58,-146 84,-178! 82,-146 74,-118! 98,-122 134,-140! 116,-106 98,-86! 118,-80 144,-68! 124,-44 112,-10 98,30!', { rough: 1, step: 5 });
    K.shine = all(['-92,-60,5 -84,-96,14 -98,-130,5', '-56,-96,5 -56,-130,13 -70,-164,4', '-14,-104,5 -18,-140,13 -28,-180,4', '26,-104,5 30,-134,12 30,-172,4', '66,-90,5 74,-120,12 78,-152,4', '-100,-20,4 -106,-56,10 -122,-74,4', '98,-30,4 104,-60,10 124,-68,4'].map((s) => s), (s) => bristles(s, { n: 5, w: 1.9 }));
    K.ears = [-1, 1].map((d) => form([[70, -26], [98, -40], [116, -20], [112, 14], [92, 34], [72, 28]].map(([x, y]) => `${x * d},${y}`).join(' '), { w: [1.6, 5], shade: -0.8 }));
    K.earIn = [-1, 1].map((d) => brush([[82, -14, 1], [100, -22, 4], [104, -4, 4], [92, 14, 2.4], [84, 6, 0.8]].map(([x, y, w]) => `${x * d},${y},${w}`).join(' ')));
    K.face = form('-72,-92 -86,-46 -87,0 -80,46 -58,88 -28,116 4,128 32,117 60,88 80,46 87,0 86,-46 72,-92 0,-110', { w: [1.4, 4], shade: -0.8 });
    // one half of him is not in the light, and that half still has its lens on
    K.half = blot('4,-120! 14,-80 4,-44 12,-20 2,10 16,40 8,66 24,92 14,140! 120,140! 120,-120!', { rough: 1 }); K.halfFe = feather('14,-84 4,-44 12,-20 2,10 16,40 8,66 24,92 16,124', { n: 22, len: [8, 26], w: 6, dir: Math.PI - 0.1, flat: 1 });
    K.gloom = blot('-130,-150! 130,-150! 130,40! 104,52 86,34! 66,56 44,38! 24,58 2,40! -18,56 -40,38! -62,54 -82,36! -104,50 -130,40!', { rough: 1 });
    K.fringe = blot('-92,-40! -84,-66 -76,-78! -66,-60 -58,-52! -50,-72 -40,-82! -26,-66 -20,-54! -8,-74 4,-84! 14,-68 24,-56! 34,-76 46,-82! 56,-66 64,-54! 74,-70 82,-78! 90,-60 94,-40! 112,-70 90,-130 0,-150 -90,-130 -112,-70', { rough: 0.8 });
    K.nose = form('-6,-14 -9,20 -16,42 -17,54 -8,63 4,66 16,61 21,51 17,40 10,20 6,-14', { w: [1.2, 4.4], shade: -0.8 }); K.noseSh = blot('0,-20! 3,14 8,38 4,52 10,72! 40,70! 40,-20!', { rough: 0.6 });
    K.freckles = spatter(-52, 58, 0, 6, 16, 8, 1.4, 34); K.plaster = form('-22,-6 -17,-8 17,-7 22,0 17,7 -17,7 -22,2', { w: [1.2, 2.6], shade: -0.8, rough: 0.4 });
    // the rest of him. it says which way up he is
    K.body = blot('-40,104! -54,128 -96,140 -152,152 -186,190 -196,250! -132,260! -124,470! 124,470! 132,260! 196,250! 188,190 152,152 96,140 54,128 40,104!', { rough: 1.2, step: 7 });
    K.collar = [form('-44,112! -64,130 -52,158! -16,140 -6,130!', { w: [1.6, 4], shade: -0.8 }), form('44,112! 64,130 54,158! 18,140 6,130!', { w: [1.6, 4], shade: -0.8 })];
    K.legs = merge(blot('-120,455! -112,640! -30,640! -8,500! 8,500! 30,640! 112,640! 120,455!', { rough: 1 }));
    K.sock = [-72, 72].map((x) => form(`${x - 24},636! ${x + 24},636! ${x + 20},730! ${x - 20},730!`, { w: [2, 4], shade: -0.8 })); K.bands = all([-72, 72].flatMap((x) => [654, 684, 712].map((y) => `${x - 24},${y},10 ${x + 24},${y + 1},10`)), brush, { rough: 0.6 });
    K.shoe = form('-26,-12! 22,-14! 26,8 56,24 60,40! -30,42!', { w: [2.4, 6], shade: -0.8 }); K.shoeIn = merge(blot('-26,10! 0,14 24,42! -32,44!', { rough: 0.8 }), brush('4,-4,3 26,2,2.4'), brush('8,6,3 32,12,2.4')); K.sole = brush('-32,42,7 14,43,8 62,42,6', { rough: 0.5 });
    K.mitt = form('-24,-32! -28,-10 -22,8 -4,14 16,12 28,2 30,-16 26,-32!', { w: [1.6, 4.6], shade: 0.9 });
    K.tape = form('-7,-6! 7,-6! 7,6! -7,6!', { w: [1, 2], rough: 0.3 }); K.label = form('-35,-25! 35,-27! 36,22! -34,24!', { w: [1.2, 3], shade: -0.8, rough: 0.6 });
  }
  /* an eye that fills its whole lens. Newton will keep one of them */
  function swirl(g, x, y, r, a, col) { const q = []; for (let i = 0; i <= 15; i++) { const k = i / 15, b = a + k * 12; q.push([x + Math.cos(b) * r * k, y + Math.sin(b) * r * k, 2.4 + 3 * k]); } line(g, q, col); }
  function orb(g, x, y, r, e, line1) {
    const { lid, low, look, pupil, dark } = e, d = (e.slant || 0) * r * 0.62;
    dot(g, x, y, r + 5, r + 5, line1);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); dot(g, x, y, r - 0.9, r - 0.9, PAPER);       // a little smaller than the hole, or a hairline of it shows round every closed lid
    if (e.dizzy > 0.5) { swirl(g, x, y, r * 0.98, e.spin, INK); g.restore(); return; }
    if (lid > 0.96) { if (dark) { g.fillStyle = INK; g.fillRect(x - r, y - r, r * 2, r * 2); } else if (e.skin) { g.fillStyle = e.skin; g.fillRect(x - r, y - r, r * 2, r * 2); } const c = dark ? PAPER : INK, u = low > 0.5 ? -1 : 1; line(g, [[x - r * 0.8, y + 4 * u, 1.6], [x, y + 13 * u, 7], [x + r * 0.8, y + 4 * u, 1.6]], c); for (const k of [-1, 0, 1]) line(g, [[x + k * r * 0.46, y + 12 * u - Math.abs(k) * 3 * u, 2.4], [x + k * r * 0.62, y + 21 * u - Math.abs(k) * 4 * u, 0.6]], c); g.restore(); return; }
    const px = x + look.x * r * 0.42, py = y + look.y * r * 0.42, pr = r * pupil; dot(g, px, py, pr, pr, INK); if (pr > 7) { dot(g, px + pr * 0.32, py + pr * 0.34, pr * 0.3, pr * 0.34, PAPER); dot(g, px - pr * 0.42, py - pr * 0.44, pr * 0.14, pr * 0.14, PAPER); }
    for (const [k, side] of [[lid, -1], [low, 1]]) { if (k <= 0.01) continue; const h = y + side * (r - r * 2 * k), q = side < 0 ? d : 0; const o = -side * (dark ? 3 : 5); for (const [c, a, b] of [[dark ? INK : e.skin || PAPER, y + side * (r + 6), 0], [dark ? PAPER : INK, h, o]]) { g.fillStyle = c; g.beginPath(); if (b) { g.moveTo(x - r - 3, h - q); g.quadraticCurveTo(x, h + side * 10, x + r + 3, h + q); } else { g.moveTo(x - r - 3, a); g.lineTo(x + r + 3, a); } g.lineTo(x + r + 3, h + q + b); g.quadraticCurveTo(x, h + side * 10 + b, x - r - 3, h - q + b); g.fill(); } }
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
    const wild = Math.max(p.hair, lit * 0.8), hw = (x, y, o) => { const d = clamp((-y - 40) / 150), n = wild * (0.12 + 0.12 * Math.sin(x * 0.12 + Math.floor(t * 9) * jig)); o[0] = x * (1 + d * n * 2.2) + (Math.sin(T * 1.75 - 0.9) * 7 * p.swing + p.turn * 46 * (1 - wild)) * d + Math.sin(t * 2.3 + x * 0.05) * 2 * d; o[1] = y * (1 + n * d * 0.6) + Math.sin(t * 1.9 + x * 0.07) * 2.6 * d; };
    K.hair.fill(g, INK, hw);
    const dropJaw = Math.max(0, p.mouth.open + s.talk * 9 - 14) * 0.8, jaw = (x, y, o) => { const k = smooth(54, 124, y); o[0] = x * (1 - dropJaw * 0.0016 * k); o[1] = y + dropJaw * k; };
    wash(g, SKIN, PAPER, LOUD.skin, (c) => { K.ears.forEach((e, i) => { e.draw(g, i ? INK : c, INK); K.earIn[i].fill(g, i ? c : INK); }); K.face.draw(g, c, INK, jaw); }); const skin = tint(SKIN, PAPER, LOUD.skin);
    const gloom = Math.max(p.gloom, lit);
    K.face.within(g, () => { K.half.fill(g, INK, jaw); K.halfFe.fill(g, INK, jaw); K.freckles.fill(g, INK); if (gloom > 0.02) at(g, 0, (gloom - 1) * 170, 0, 1, () => { K.gloom.fill(g, INK); }); }, jaw);
    // ---- mouth, nose, and the glasses that are working their way loose
    const m = { ...p.mouth }; if (lean) { m.w += 11 * lean; m.l -= 16 * lean; m.r -= 4 * lean; m.open += 9 * lean; m.grit = Math.max(m.grit, lean); m.skew *= 1 - lean; } m.open += s.talk * 16 * Math.abs(Math.sin(t * 12)) + lit * 10;
    g.save(); g.translate(2, 84); rim(g, m); F.mouth(g, m, { ink: INK, teeth: PAPER, tongue: PAPER }, { n: 7, gapAt: 3 }); g.restore();
    const B = K.ball, by = K.follow(tk, t - B.t < 0.1 && s.mood === 'idle' ? B.k : 0), see = K.look(s, t, hx, hy); if (by > 0.01) { see.x = lerp(see.x, clamp((B.x - hx) / 110, -1, 1), by); see.y = lerp(see.y, clamp((B.y - hy) / 110, -1, 1), by); }
    const look = { x: lerp(-see.x, -p.lead[0], p.lead[2]) * (1 - lit), y: lerp(lerp(-see.y, -p.lead[1], p.lead[2]), -0.3, lean) * (1 - lit) }, shut = lit > 0 || lean > 0.1 || p.dizzy > 0.5 || p.brolly > 0.1 || p.cross > 0.1 || s.mood === 'dying' ? 0 : Math.max(STARING[s.mood] ? 0 : F.blink(t, 4.7), blow > 0.5 ? 1 : 0), glow = lit > 0.3 ? s.glow : null;
    const slip = K.slip(tk, s.mood === 'idle' ? slide(t) * (1 - lean) : 0), [sx, sy, sr] = p.specs, off = smooth(20, 70, sy), up = clamp(-look.y * 1.25) * p.still * (1 - Math.max(lean, lit));       // the page is above his forehead. Lids go where the eyes go, or he would be looking at the inside of them
    for (const [i, x] of [[0, -40], [1, 41]]) {
      const lid = Math.max(lerp(lerp(p.lid[i], 0.13 - 0.05 * i, up), -0.05, Math.max(lean, lit)), shut), dark = i === 1 || gloom > 0.5 || skin === PAPER;      // on white paper a white lid is no lid
      const small = 1 - off * 0.62;                                 // it was the glasses all along
      orb(g, x, 0, (i ? 35 : 33) * small, { lid, low: lerp(lerp(p.low[i], 0.04, up), 0, Math.max(lean, lit)), look: p.cross > 0.01 ? { x: lerp(look.x, i ? -1 : 1, p.cross), y: lerp(look.y, 0.5, p.cross) } : look, pupil: lerp(lerp(p.pupil, 0.2, lean), 0.12, lit), slant: p.slant * (i ? -1 : 1), dark, skin, dizzy: p.dizzy, spin: (i ? -1 : 1) * s.moodT * 9 * jig + i }, INK);
      if (glow) { dot(g, x, 0, 33, 33, glow); dot(g, x, 0, 3.4, 3.4, INK); }
    }
    wash(g, SKIN, PAPER, LOUD.skin, (c) => K.nose.draw(g, gloom > 0.5 ? INK : c, INK)); K.nose.within(g, () => K.noseSh.fill(g, INK)); if (gloom > 0.5) line(g, [[-7, 0, 0.6], [-13, 34, 3], [-15, 50, 3], [-2, 60, 0.8]], PAPER); else line(g, [[10, 16, 0.5], [18, 38, 2], [22, 51, 3], [15, 62, 2.4], [4, 67, 0.8]], PAPER);
    at(g, sx, sy + slip * 15, sr + slip * 0.07, 1, () => glasses(g, t, off));
    for (const [i, x, f] of [[0, -42, 1], [1, 43, -1]]) F.brow(g, x, -34, { up: p.brow[i][0] - (gloom > 0.5 ? 2 : 0) + lean * 10, ang: p.brow[i][1], arch: 0.4, w: 0.95, s: 1.02, flip: f }, i || gloom > 0.5 ? PAPER : INK);
    g.save(); g.translate(0, -8); K.fringe.fill(g, INK, hw); g.restore(); wash(g, HAIR, PAPER, LOUD.shine, (c) => K.shine.fill(g, c, hw));
    at(g, -62, -76, 0.3, 1, () => { for (const r of [-0.8, 0.8]) at(g, 0, 0, r, 1, () => K.plaster.draw(g, tint(HAIR, PAPER, LOUD.plaster), INK)); });
    if (p.lick > 0.03) {                                                // over the lip, past the nose, and into his own eye
      const l = 128 * p.lick, w = Math.sin(t * 11) * 5 * jig - p.turn * 40, y = 84 + m.top + m.open * 0.5; tube(g, [[4, y, 34], [6 + w * 0.2, y - 26, 36], [8 + w * 0.6, y - 26 - (l - 26) * 0.5, 38], [10 + w * 1.4, y - l, 32]], PAPER, { w: [2.4, 5.4], ink: INK, shade: -0.8, blunt: 1.15 }); line(g, [[4, y - 8, 1], [7 + w * 0.5, y - l * 0.45, 3.6], [9 + w * 1.1, y - l * 0.82, 0.6]], INK); F.drop(g, 11 + w * 1.4, y - l - 26 - (t * 1.4 % 1) * 40, 6, -Math.PI / 2, PAPER, INK);
    }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-40, 0, 33], [41, 0, 34]], mouth: [2, 84, Math.max(26, m.w * 0.95)], chin: [4, 122 + dropJaw], brow: [2, -58, 58], top: [0, -96, 72, 60], k: 1 });
    if (p.sweat > 0.15) for (let i = 0; i < 5; i++) { const q = i % 2 ? 1 : -1, u = (t * 1.5 + i * 0.37) % 1; F.drop(g, q * (92 + u * 60), 20 - i * 9 - u * u * 110, (7.5 - i * 0.6) * p.sweat * (1 - u * 0.5), q > 0 ? -0.9 : -2.2, PAPER, INK); }
    if (p.bead > 0.05) { const u = (t * 0.36) % 1; F.drop(g, -70 + u * 10, 34 - u * u * 74, 10 * p.bead * Math.min(1, u * 5, (1 - u) * 6), -Math.PI / 2, PAPER, INK); }
    if (p.tear > 0.1) for (const q of [-1, 1]) for (const k of [0, 0.5]) { const u = (t * 0.9 + k) % 1; F.drop(g, q * (70 + u * 30), -4 - u * 120, 7 * p.tear * Math.min(1, u * 4), -Math.PI / 2, PAPER, INK); }
    g.restore();
    if (p.brolly > 0.02) brolly(g, t, p);
    if (p.over < 0.5) armFront(g, t, s, p);
    g.restore();
  }
  /* the kind that comes with a drink. it is up, which from here is down */
  function brolly(g, t, p) {
    const k = outBack(clamp(p.brolly * 1.6 - 0.5)), j = Stage.calm ? 0 : Math.sin(t * 37) * 1.5, W = 26 + 74 * k, H = 104 - 34 * k, X = [-1, -0.5, 0, 0.5, 1], rib = (x) => g.quadraticCurveTo(x * W * 1.02, -H * 0.86, x * W, 0);
    at(g, p.hand[0] - 14 + j, p.hand[1] + 22 + (1 - p.brolly) * 200, Math.PI + 0.5, 1.16, () => {        // 0,0 is his grip; drawn the way it would be anywhere else
      line(g, [[0, 26, 11], [0, -150, 11]], INK); line(g, [[0, 24, 5], [0, -150, 5]], PAPER);
      g.translate(0, -96); const dome = () => { g.beginPath(); g.moveTo(-W, 0); g.bezierCurveTo(-W, -H * 1.36, W, -H * 1.36, W, 0); for (let i = 3; i >= 0; i--) g.quadraticCurveTo((X[i] + X[i + 1]) / 2 * W, -H * 0.24, X[i] * W, 0); g.closePath(); };
      dome(); g.lineJoin = 'round'; g.lineWidth = 15; g.strokeStyle = PAPER; g.stroke(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.fillStyle = tint(CLOTH, PAPER, LOUD.apple); g.fill();
      g.save(); dome(); g.clip(); g.fillStyle = INK; for (const [u, v] of [[-1, -0.5], [0, 0.5]]) { g.beginPath(); g.moveTo(0, -H * 1.02); rib(u); g.lineTo(v * W, 0); g.quadraticCurveTo(v * W * 1.02, -H * 0.86, 0, -H * 1.02); g.fill(); } g.restore();
      line(g, [[0, -H - 14, 3], [0, -H + 2, 8]], INK);
    });
  }
  /* they slide up his nose, he twitches, they fall back */
  const slide = (t) => { const k = t % 5.2; return k < 3.6 ? smooth(0.6, 3.6, k) : k < 3.72 ? 1 - (k - 3.6) / 0.12 : 0; };
  function rim(g, m) {                                                // creases. In the dark half of the grin there are only teeth
    const W = m.w;
    if (m.l < 4) line(g, [[-W - 5, m.l - 10, 0.5], [-W - 10, m.l, 3.4], [-W - 5, m.l + 10, 0.5]], INK); if (m.r < 4) line(g, [[W + 8, m.r - 13, 0.5], [W + 14, m.r - 1, 3], [W + 9, m.r + 9, 0.5]], PAPER);
  }
  function glasses(g, t, off) {
    const loose = off > 0.5;
    g.lineWidth = 6; g.strokeStyle = INK; for (const [x, r] of [[-40, 37], [41, 39]]) { g.beginPath(); g.arc(x, 0, r, 0, TAU); g.stroke(); }
    const bow = (r, a, b, w) => { const q = []; for (let i = 0; i <= 8; i++) { const k = i / 8, z = lerp(a, b, k); q.push([41 + Math.cos(z) * r, Math.sin(z) * r, 0.5 + w * Math.pow(Math.sin(k * Math.PI), 0.8)]); } line(g, q, PAPER); };      // on the dark side the rim is only where the light finds it
    bow(43, -1.7, 1.5, 4); bow(34.5, 2.2, 4.3, 3.2);
    line(g, [[-7, -4, 5], [0, -11, 6], [6, -4, 5]], INK); at(g, 0, -9, 0.1, 1, () => { K.tape.draw(g, PAPER); });     // tape
    if (loose) for (const [x, d] of [[-76, -1], [80, 1]]) line(g, [[x, -2, 4], [x + d * 26, -8, 4], [x + d * 40, 6, 3]], INK);
    const k = (t * 0.8) % 3; if (k < 0.4 || loose) for (const x of [-40, 41]) { g.save(); g.beginPath(); g.arc(x, 0, 33, 0, TAU); g.clip(); g.fillStyle = PAPER; const u = loose ? 0 : lerp(-60, 60, k / 0.4); g.beginPath(); g.moveTo(x + u - 4, -40); g.lineTo(x + u + 14, -40); g.lineTo(x + u - 14, 40); g.lineTo(x + u - 32, 40); g.fill(); g.restore(); }
  }
  const paw = (c) => ({ fill: c, ink: INK, nail: INK, hi: PAPER });
  /* side, off: which side of it the light falls on, and how far round it comes. The other arm is in the shadow, like the other half of his face */
  const sleeve = (g, q, side = 0, off = 0) => tube(g, q, INK, { ink: tint(CLOTH, PAPER, LOUD.trim), w: [2, 6], shade: 2.5, round: 1, blunt: 0.4, step: 11, inside: side ? (k, u, N) => {
    const to = (i, z) => k.lineTo(u[i][0] + N[i][0] * z * u[i][2] * side, u[i][1] + N[i][1] * z * u[i][2] * side), n = u.length; k.beginPath();
    for (let i = 0; i < n; i++) { to(i, off + 0.05 * noise1(i * 0.36, 5)); if (i % 2 && i < n - 1) to(i, off - 0.06 - 0.2 * Math.pow(Math.abs(F.hash(i * 31 + 5)), 1.5)); } for (let i = n - 1; i >= 0; i--) to(i, 0.8); k.closePath(); k.fillStyle = tint(CLOTH, PAPER, LOUD.cloth); k.fill();
  } : null });
  function armFront(g, t, s, p) {
    const x = p.hand[0], y = p.hand[1] + Math.sin(t * 1.5) * 2, [ex, ey] = p.elbow, w = p.wrist + Math.sin(t * 1.75 + 1) * 0.03, c = Math.cos(w), d = Math.sin(w), k = 0.88, tip = [x + k * (-19 * c + 132 * d), y + k * (-19 * d - 132 * c)];
    sleeve(g, [[60, -1100, 92], [70, -500, 92], [96, -390, 86], [ex - 16, ey - 60, 78], [ex, ey, 74]], -1, 0.16); sleeve(g, [[ex, ey, 76], [lerp(ex, x, 0.5) + 6, lerp(ey, y, 0.5), 68], [x - d * 22, y + c * 22, 52]], -1, -0.05);
    line(g, [[ex + 20, ey - 26, 0.6], [ex + 6, ey - 6, 4], [ex - 18, ey - 2, 0.8]], PAPER);
    at(g, x, y, w, k, () => { wash(g, SKIN, PAPER, LOUD.skin, (c) => F.hand(g, p.fingers, paw(c), { long: 1.5, slim: 0.86, shade: false })); tube(g, [[-26, 18, 20], [24, 18, 20]], tint(CLOTH, PAPER, LOUD.cloth), { ink: INK, w: [1.4, 3], round: 1, blunt: 0.4 }); for (const u of [-16, -4, 8, 20]) line(g, [[u, 10, 1], [u + 1, 26, 2.4]], INK); });
    // it is resting on his finger. he will not discuss it
    const r = 29, ax = lerp(p.free[0], tip[0], p.hold), ay = lerp(p.free[1], tip[1] + r * 0.9, p.hold), hop = p.hop || [0, 0, 0];
    at(g, ax + hop[0], ay + hop[1], hop[2] + Math.PI + Math.sin(t * 1.75 + 2) * 0.12 + (1 - p.hold) * Math.sin(t * 2) * 0.6, r / 60, () => { A.stem.fill(g, INK); A.leaf.draw(g, tint(FRUIT, PAPER, C.accent), INK); A.body.draw(g, INK, INK); if (wet.k[FRUIT] >= 0.5) A.body.within(g, () => { g.fillStyle = LOUD.apple; g.fillRect(-80, -80, 160, 160); A.dark.fill(g, INK); A.fe.fill(g, INK); }); A.shine.fill(g, PAPER); at(g, -8, -4, Math.PI, 1, () => { g.strokeStyle = PAPER; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 50, -0.5, 0.9); if (wet.k[FRUIT] < 0.5) g.stroke(); }); });
  }
  /* he has gone. one shoe has not */
  function shoeLeft(g, t, drop) { const k = clamp((drop - 40) / 200), a = Math.sin(t * 2.3) * 0.3; at(g, -70, -420, a * k, 1, () => { line(g, [[2, -20, 3.4], [6, 120, 3], [0, 196, 3]], INK); for (const d of [-1, 1]) line(g, [[0, 200, 3], [d * 20, 186, 3.4], [d * 22, 204, 3], [2, 204, 2]], INK); at(g, 2, 226, 0.34, 1.05, () => { K.shoe.draw(g, PAPER, INK); K.shoeIn.fill(g, INK); K.sole.fill(g, INK); }); }); }

  /* the hand on the page is a little man out for a walk */
  function studentHand(g, t, s) {
    const p = kid(s, t), tk = K.pose.clock, q = corner(0, -2), up = smooth(0, 1, s.lift), gone = up > 0.985; if (gone && p.over < 0.5) return;
    const leg = (t * 0.105) % 1, walk = p.steps > 0 && p.press < 0.5 && !s.morph;
    // along the edge, a look over it, and back
    const go = track(leg, [[0, 0], [0.26, 1], [0.5, 1], [0.76, 0], [1, 0]]), to = walk ? go : 0.4, is = K.stroll(tk, to), run = Math.abs(to - is) > 0.12, moving = walk && (run || (leg > 0.01 && leg < 0.25) || (leg > 0.51 && leg < 0.75)), dir = (run ? to > is : leg < 0.4) ? 1 : -1, x = q.x + 66 + is * 62, y = q.y, st = t * 8.4;
    const kick = walk && !run && leg > 0.3 && leg < 0.46 ? Math.sin((leg - 0.3) / 0.16 * TAU * 2) : 0, bob = K.bob(tk, moving ? Math.abs(Math.sin(st)) * 5 : Math.sin(t * 2) * 1.4), jump = up * 150 + s.hurt * 26;
    g.save(); g.translate(0, p.drop > 40 ? -(p.drop - 40) : 0);
    if (!gone) {
      const hipX = x + (moving ? dir * 4 : 0), hipY = y - 70 - bob - jump + p.press * 10 * (1 - up);
      const step = (i) => { if (up > 0.02 || s.hurt > 0.3) return [hipX + (i ? 15 : -13), y + 10 - jump * 0.86]; if (p.press > 0.5) return [hipX + (i ? 40 : -38), y + 14]; if (moving) { const a = st + i * Math.PI; return [x + (i ? 6 : -6) + Math.cos(a) * 21 * dir, y + 13 - Math.max(0, Math.sin(a)) * 17]; } return i ? [x + 20 + Math.max(0, kick) * 22, y + 14 - Math.abs(kick) * 12] : [x - 12, y + 14]; };
      const feet = K.feet.map(([u, v], i) => { const f = step(i); return [hipX + u(tk, f[0] - hipX), y + v(tk, f[1] - y)]; }), foot = (i) => feet[i];
      for (let i = 0; i < 2; i++) { const f = foot(i); if (up < 0.1) dot(g, f[0] + 8, f[1] - 1, 13, 7, INK, 0.1); }
      sleeve(g, [[x - 92 - up * 40, -440, 104], [x - 58 - up * 30, -250, 86], [hipX - 14, hipY - 66, 66]]);
      at(g, lerp(x - 58, hipX - 14, 0.36) - up * 20, lerp(-250, hipY - 66, 0.36), Math.PI - 0.24, 1, () => K.label.draw(g, tint(CLOTH, PAPER, C.accent), INK));
      at(g, lerp(x - 58, hipX - 14, 0.36) - up * 20, lerp(-250, hipY - 66, 0.36), Math.PI - 0.24, 1, () => { write(g, 'THIS', 9, -11, 16, INK, 0, 'Display'); write(g, 'WAY UP', 0, 9, 16, INK, 0, 'Display'); g.fillStyle = INK; g.beginPath(); for (const [u, v] of [[-25, -4], [-25, -12], [-31, -12], [-22, -22], [-13, -12], [-19, -12], [-19, -4]]) g.lineTo(u, v); g.fill(); });
      tube(g, [[hipX - 32, hipY - 48, 22], [hipX + 26, hipY - 40, 22]], tint(CLOTH, PAPER, LOUD.cloth), { ink: INK, w: [1.6, 3.4], round: 1, blunt: 0.4 }); for (const u of [-24, -10, 4, 18]) line(g, [[hipX + u, hipY - 56 + (u + 24) * 0.13, 1], [hipX + u + 1, hipY - 38 + (u + 24) * 0.13, 2.6]], INK);
      wash(g, SKIN, PAPER, LOUD.skin, (col) => {
      const limb = (i) => { const f = foot(i), h = [hipX + (i ? 12 : -12), hipY], dx = f[0] - h[0], dy = f[1] - h[1], L = Math.min(75, Math.hypot(dx, dy)), l = 38, b = Math.sqrt(Math.max(0, l * l - L * L / 4)), an = Math.atan2(dy, dx), kx = h[0] + dx / 2 + Math.sin(an) * b * (p.press > 0.5 ? (i ? 1 : -1) : dir), ky = h[1] + dy / 2 - Math.cos(an) * b * (p.press > 0.5 ? (i ? 1 : -1) : dir); tube(g, [[h[0], h[1] - 8, 25], [kx, ky, 23], [f[0], f[1], 17]], col, { ink: INK, w: [1.6, 4.6], shade: 0.8, blunt: 1.1 }); line(g, [[kx - 8, ky - 1, 0.6], [kx, ky + 3, 2.6], [kx + 8, ky - 1, 0.6]], INK); at(g, f[0], f[1] + 1, Math.atan2(f[1] - ky, f[0] - kx) - Math.PI / 2, 1, () => { dot(g, 0, 0, 6.6, 9.4, INK); dot(g, -2, -3, 1.4, 3, PAPER); }); };
      limb(1); limb(0); at(g, hipX, hipY - 4, 0, 1, () => { K.mitt.draw(g, col, INK); });
      for (const [u, v] of [[20, 4], [9, 9]]) tube(g, [[hipX + u + 8, hipY - 18 + v, 16], [hipX + u + 2, hipY - 6 + v, 15]], col, { ink: INK, w: [1.4, 3.6], round: 1 });       // the two fingers that are not legs
      tube(g, [[hipX - 20, hipY - 26, 17], [hipX - 32, hipY - 8 - Math.sin(moving ? st : t * 2) * 6, 15], [hipX - 38 - (moving ? Math.sin(st) * 5 : 0), hipY + 12, 12]], col, { ink: INK, w: [1.4, 4], shade: 0.8 }); line(g, [[hipX - 14, hipY - 26, 0.6], [hipX - 6, hipY - 12, 2.4], [hipX - 10, hipY + 2, 0.6]], INK);
      });
    }
    if (walk && !run && !gone && up < 0.02 && !s.calm && Math.floor(t * 0.105) % 4 === 1) kickUp(g, t, (leg - 0.26) / 0.105, x + 52, y + 9);
    g.restore();
    if (p.over >= 0.5) armFront(g, t, s, p);
  }
  /* every fourth walk there is an apple the size of his boot. It comes down like any other. Then he kicks it, and it remembers whose room this is. u: seconds, x, y: where it lies */
  function kickUp(g, t, u, x, y) {
    const hit = 0.61, v = u - hit; if (u < 0 || v > 1.25) return; const drop = u < 0.26 ? -260 * (1 - Math.pow(u / 0.26, 2)) : u < 0.44 ? -20 * Math.sin((u - 0.26) / 0.18 * Math.PI) : 0, X = x + (v > 0 ? 120 * v : 0), Y = y + (v > 0 ? -46 * v - 330 * v * v : drop);
    Object.assign(K.ball, { t, x: X, y: Y, k: v > 0.04 ? 1 : 0 });
    at(g, X, Y, v > 0 ? v * 11 : 0, 0.86, () => { dot(g, 0, 0, 16, 15, PAPER); R.fruit.fill(g, INK); if (wet.k[FRUIT] >= 0.5) { g.save(); g.scale(0.74, 0.76); R.fruit.fill(g, LOUD.apple); g.restore(); } R.glint.fill(g, PAPER); brushStem(g); });
    if (v > 0 && v < 0.12) for (const b of [-0.9, -0.3, 0.3]) line(g, [[x + 4 + Math.cos(b) * 14, y + Math.sin(b) * 14, 0.6], [x + 4 + Math.cos(b) * 24, y + Math.sin(b) * 24, 4], [x + 4 + Math.cos(b) * 36, y + Math.sin(b) * 36, 0.6]], INK);
  }
  /* during the change: the apple. it was always going to be the apple */
  function morphBeat(g, t, p, s) {
    const k = (p - 0.2) / 0.14; if (k < 0 || k > 1) return; const y = k < 0.45 ? lerp(-460, -34, (k / 0.45) * (k / 0.45)) : -34 - Math.sin((k - 0.45) / 0.55 * Math.PI) * 60 + (k - 0.45) * 60, x = k < 0.45 ? 2 : 2 + (k - 0.45) * 190;
    if (k < 0.45) for (const d of [-26, 0, 26]) line(g, [[x + d, y - 230, 0.6], [x + d, y - 110, 9], [x + d, y - 40, 0.6]], C.hot);
    apple(g, x, y, 46, k < 0.45 ? 0 : (k - 0.45) * 5, { sq: k < 0.45 ? -1 : k < 0.55 ? 2.6 : 0 });
    if (k > 0.42 && k < 0.7) for (let i = 0; i < 7; i++) spark(g, 2 + Math.cos(i * 0.9 + 3.3) * 120 * (k - 0.2) * 1.6, -40 + Math.sin(i * 0.9 + 3.3) * 90 * (k - 0.2) * 1.6, 17 * (1 - (k - 0.42) / 0.28), i % 2 ? C.hot : C.pale, i);
  }

  /* ================================================================ ORCHARD
     Flat indigo with ink falling into it. In phase two the colors turn over along with everything else. */
  function paintSky(g, mode) {
    const back = C.deep, lit = mode ? C.hot : C.pale;
    seed(33000 + mode * 50); g.fillStyle = back; g.fillRect(-500, -520, 1000, 1500);
    blot('-520,-540! 520,-540! 520,-340 420,-300 340,-318 250,-336 140,-326 0,-352! -240,-330 -330,-298 -420,-316 -520,-260!', { rough: 2.4 }).fill(g, C.ink);
    feather('-500,-280 -420,-316 -330,-298 -240,-330 0,-352', { n: 24, len: [20, 74], w: 13, dir: 1.62, flat: 1 }).fill(g, C.ink);
    feather('40,-346 140,-326 250,-336 340,-318 420,-300 500,-340', { n: 22, len: [16, 60], w: 12, dir: 1.5, flat: 1 }).fill(g, C.ink);
    // what he worked out on the sky while waiting for you
    for (const s of ['-420,-232,.6 -330,-262,2 -200,-250,2.4 -60,-196,1 60,-150,2 220,-150,2.2 420,-210,.6', '-420,-120,.6 -300,-60,2.2 -120,-24,1.6 120,-30,2.2 300,-74,2 420,-150,.6']) brush(s, { rough: 1.2, dry: 0.2 }).fill(g, lit);
    tower(g, lit); tree(g, mode);
    blot('-520,0! -460,-40 -380,-54 -300,-42 -200,-30 0,-50 90,-58 180,-44 290,-60 380,-70 460,-44 520,0! 520,900! -520,900!', { rough: 2 }).fill(g, C.ink); feather('-480,-32 -380,-54 -300,-42 -200,-30 0,-50 90,-58 180,-44 290,-60 380,-70 470,-40', { n: 60, len: [8, 30], w: 7, dir: -1.45, flat: 1 }).fill(g, C.ink);
  }
  /* Pisa. He is not allowed up there any more */
  function tower(g, lit) {
    at(g, -346, -36, 0.13, 1, () => {
      const f = (s, w) => form(s, { w: w || [1.6, 4], shade: LEFT });
      for (let i = 0; i < 5; i++) {
        const y = -i * 40, w = 38 - i * 1.6; f(`${-w},${y - 36}! ${w},${y - 36}! ${w},${y}! ${-w},${y}!`).draw(g, lit, C.ink);
        blot(`${-w},${y - 36}! ${-w * 0.2},${y - 36}! ${-w * 0.34},${y}! ${-w},${y}!`, { rough: 1.4 }).fill(g, C.ink);
        for (let j = 0; j < 4; j++) { const x = -w + 12 + j * (w * 2 - 24) / 3; blot(`${x - 5},${y - 4}! ${x - 5},${y - 20} ${x},${y - 27} ${x + 5},${y - 20} ${x + 5},${y - 4}!`, { rough: 0.4 }).fill(g, C.ink); }
        f(`${-w - 5},${y - 40}! ${w + 5},${y - 40}! ${w + 4},${y - 34}! ${-w - 4},${y - 34}!`, [1, 2.4]).draw(g, lit, C.ink);
      }
    });
  }
  function tree(g, mode) {
    brush('392,10,44 376,-90,34 384,-180,30 360,-270,20 330,-330,10', { rough: 2 }).fill(g, C.ink);
    brush('380,-170,20 420,-230,14 470,-280,8', { rough: 1.6 }).fill(g, C.ink); brush('376,-200,15 338,-230,10 306,-262,5', { rough: 1.6 }).fill(g, C.ink);
    blot('300,-250! 286,-286 300,-316 326,-320! 330,-352 372,-366 398,-344! 430,-372 480,-356 500,-310! 520,-240 490,-218 456,-226! 430,-204 396,-214 388,-232! 364,-214 322,-222', { rough: 2.4 }).fill(g, C.ink);
    for (const [x, y, r, k] of [[318, -262, -0.4, 1], [346, -314, 0.6, 1.1], [404, -326, -0.2, 1], [372, -262, 0.3, 0.9], [436, -286, 0.8, 1]]) blot(put('-16,0! -4,-10 16,-4! 4,8', x, y, k, k, r)).fill(g, mode ? C.accent : C.deep);
    for (const [x, y] of [[334, -226], [412, -214], [452, -240]]) { form(put('0,-12 13,-10 15,4 6,15 -6,15 -15,4 -13,-10', x, y, 0.9), { w: [1.4, 3.6], shade: LEFT }).draw(g, C.hot, C.ink); brush(`${x},${y - 10},2 ${x + 3},${y - 22},2.6`).fill(g, C.ink); }
  }
  /* things that were in the room when the floor stopped being in charge */
  function buildOrchard() {
    seed(33500); W = { sprites: [] };
    const bit = (box, draw, o = { still: true }) => { const s = F.sprite(draw, box, o); W.sprites.push(s); return s; }, ink = C.ink, f = (s, w) => form(s, { w: w || [2, 5.5], shade: LEFT, rough: 0.5 });
    W.ball = bit([-66, -66, 66, 66], (g) => { dot(g, 0, 0, 60, 60, ink); brush('28,-44,.6 48,-18,4 46,18,.8', { rough: 0.6 }).fill(g, C.pale); });
    W.ball2 = bit([-66, -66, 66, 66], (g) => { dot(g, 0, 0, 60, 60, ink); brush('28,-44,.6 48,-18,4 46,18,.8', { rough: 0.6 }).fill(g, C.hot); });
    // 0.7734. Turn a calculator over
    W.calc = bit([-34, -44, 34, 44], (g) => {
      f('-28,-38! 28,-38! 28,38! -28,38!').draw(g, C.pale, ink); blot('-28,-38! -20,-38! -18,38! -28,38!').fill(g, ink); g.fillStyle = ink; g.fillRect(-15, -31, 38, 19);
      const seg = { 0: 'abcdef', 7: 'abc', 3: 'abgcd', 4: 'fgbc' }, G = { a: [0, 0, 5, 1.6], b: [4, 0, 1.6, 6.4], c: [4, 6, 1.6, 6.4], d: [0, 11, 5, 1.6], e: [-0.6, 6, 1.6, 6.4], f: [-0.6, 0, 1.6, 6.4], g: [0, 5.6, 5, 1.6] };
      g.fillStyle = C.accent; [0, 7, 7, 3, 4].forEach((n, i) => { const x = -13 + i * 7.3 + (i ? 1.4 : 0); for (const k of seg[n]) g.fillRect(x + G[k][0], -28 + G[k][1], G[k][2], G[k][3]); }); g.fillRect(-6, -18, 1.8, 1.8);
      for (let i = 0; i < 9; i++) { g.fillStyle = i === 8 ? C.hot : ink; g.fillRect(-13 + (i % 3) * 13, -6 + ((i / 3) | 0) * 14, 9, 9); }
    });
    W.shoe = bit([-50, -40, 50, 40], (g) => {
      f('-34,-26! -10,-28! 0,-12 22,-4 40,6 40,18! -38,18! -40,-4').draw(g, C.hot, ink); blot('-40,-10! -16,-6 -8,18! -40,20!').fill(g, ink); f('-42,14! 42,14! 40,26! -40,26!', [1.6, 3]).draw(g, C.pale, ink);
      for (const s of ['-8,-20,3 8,-24,2', '-2,-13,3 14,-17,2', '6,-7,3 22,-10,2']) brush(s).fill(g, C.pale); brush('-30,-26,2 -44,-34,2.4 -36,-20,2 -48,-14,1').fill(g, C.pale);
    });
    W.cone = bit([-46, -50, 46, 46], (g) => { f('-8,-42! 8,-42! 26,28! -26,28!').draw(g, C.hot, ink); blot('-8,-42! -1,-42! -8,28! -26,28!').fill(g, ink); f('-14,-14! 14,-14! 19,6! -19,6!', [1, 1.6]).draw(g, C.pale, ink); f('-38,28! 38,28! 38,38! -38,38!').draw(g, C.hot, ink); });
    // nobody has looked in the box. until somebody does, the cat is both
    const box = (g, open) => {
      if (open) f('-34,-14! -50,-34! -20,-28! -8,-14!').draw(g, C.pale, ink);
      f('-34,-14! 34,-14! 32,34! -32,34!').draw(g, C.pale, ink); blot('-34,-14! -12,-14! -14,34! -32,34!').fill(g, ink); g.fillStyle = C.hot; g.fillRect(-1, -14, 10, 18);
      if (open) f('34,-14! 50,-34! 20,-28! 8,-14!').draw(g, C.pale, ink); write(g, '?', 21, 18, 24, ink, 0, 'Display');
    };
    W.box = bit([-56, -44, 56, 40], (g) => box(g, false)); W.boxOpen = bit([-56, -44, 56, 40], (g) => box(g, true));
    W.cat = [0, 1].map((alive) => bit([-30, -34, 30, 20], (g) => {
      blot('-22,18! -24,-8 -20,-30! -9,-19 9,-19 20,-30! 24,-8 22,18!', { rough: 0.7 }).fill(g, ink); g.lineWidth = 3.4; g.strokeStyle = alive ? C.accent : C.pale; g.lineCap = 'round';
      for (const x of [-10, 10]) { g.beginPath(); if (alive) g.arc(x, -4, 5, 0, TAU); else { g.moveTo(x - 5, -9); g.lineTo(x + 5, 1); g.moveTo(x + 5, -9); g.lineTo(x - 5, 1); } g.stroke(); }
    }));
    // [what, phase, speed, size, lean]
    W.orbit = [['calc', 0.5, 0.21, 1, 0.12], ['shoe', 1.9, 0.21, 0.95, 0.6], ['box', 3.1, 0.21, 0.95, 0.08], ['cone', 4.6, 0.21, 0.9, 0.5]];
    L.sky = Stage.layer((g) => paintSky(g, 0)); L.over = Stage.layer((g) => paintSky(g, 1));
  }
  const over = (s, p) => s.enraged > 0.5 && p.right < 0.5;             // on the ceiling, and in negative
  /* he does not turn round. he goes over the top, thin as a coin on the way */
  function flip(g, e, fn) {
    if (Stage.calm) e = e > 0.5 ? 1 : 0;
    if (e <= 0) return fn();
    const a = Math.PI * outBack(e), k = Math.cos(a), w = Math.abs(k) < 0.14 ? 0.14 * (k < 0 ? -1 : 1) : k;
    g.save(); g.translate(0, -186); g.rotate(a); g.scale(e >= 1 ? -1 : w, 1); g.translate(0, 186); fn(); g.restore();
  }
  function world(g, t, s) {
    const T = tick(t, s), e = s.enraged, dark = e > 0.5; inWorld = true;
    if (L.over.dirty && (e > 0 || s.hp < 0.7)) L.over.paint();
    if (e <= 0 || e >= 1) lay(g, e >= 1 ? L.over : L.sky);
    else { lay(g, L.sky); const h = 480 * smooth(0, 0.8, e); g.save(); g.beginPath(); g.rect(-500, -430, 1000, h); g.clip(); lay(g, L.over); g.restore(); g.fillStyle = C.pale; g.fillRect(-500, -430 + h, 1000, 9); }      // the new gravity comes down from the ceiling
    flip(g, e, () => {
      const [a, b] = swing(T, 2.7), click = Math.pow(Math.max(0, Math.cos(T * TAU / 2.7 * 2)), 30) * 3, col = dark ? C.ink : C.pale, len = 420;
      for (let i = 0; i < 5; i++) {
        const an = i === 0 ? a * 0.36 : i === 4 ? -b * 0.36 : 0, x0 = (i - 2) * 121, x = x0 - Math.sin(an) * len + (i && i < 4 ? noise1(T * 30, i) * click : 0), y = -610 + Math.cos(an) * len;
        line(g, [[x0 - 26, -610, 2.4], [x, y - 58, 2]], col); line(g, [[x0 + 26, -610, 2.4], [x, y - 58, 2]], col); dot(g, x, y - 60, 7, 7, col); at(g, x, y, -an, 1, () => (dark ? W.ball2 : W.ball).draw(g));
      }
    });
    orbit(g, T, t, e, false);
  }
  function orbit(g, T, t, e, front) {
    const up = e > 0.5 ? Math.PI : 0;
    for (const [what, phase, v, size, lean] of W.orbit) {
      const a = T * v * (1 + e * 0.5) + phase, z = Math.sin(a); if ((z > 0.2) !== front) continue;
      const x = Math.cos(a) * 262, y = -178 + z * 212 + Math.cos(a) * 22;
      at(g, x, y, up + Math.sin(T * 0.9 + phase) * lean, size * (1 + z * 0.14), () => {
        if (what !== 'box') return W[what].draw(g);
        const k = (T * 0.21 + 0.2) % 2, open = k > 1.2 && k < 1.72 ? Math.sin((k - 1.2) / 0.52 * Math.PI) : 0;
        if (open > 0.05) { W.boxOpen.draw(g); g.save(); g.beginPath(); g.rect(-40, -90, 80, 76); g.clip(); at(g, 0, 12 - Math.min(1, open * 1.6) * 32, Math.sin(t * 2) * 0.05, 1, () => W.cat[Math.floor((T * 0.21 + 0.2) / 2) % 2].draw(g)); g.restore(); } else at(g, k < 0.16 ? noise1(t * 40, 2) * 3 : 0, 0, 0, 1, () => W.box.draw(g));
      });
    }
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
  const LAW = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, lid: 0.3, low: 0.1, ang: 0.14, pupil: 0.3, lens: [0, 128, -18, 0.5], brow: [2, 0.1], jaw: 0.1, grin: 0.75, grit: 0, tongue: 0,
      hand: [198, -88], wrist: 0.02, fingers: UP1, elbow: [290, 30], hold: 1, free: [178, -276], fat: 1, heavy: 0, whirl: 0, wig: [0, 0, 0], flare: 0, right: 0,
      sweat: 0, sink: 0, press: 0, over: 0, lead: [0, 0, 0], stars: 0, still: 1, crump: 0, pop: 0, slate: 0, cross: 0, bead: 0, clutch: 0,
    },
    /* spins it on his finger. he has all day. he has, technically, all of time */
    smug: (mt, t) => ({ x: -6, y: -4, turn: -0.13, lid: 0.62, low: 0.34, ang: -0.1, brow: [17, -0.3], jaw: 0, grin: 1.2, hand: [198, -96 + Math.sin(t * 5) * 3], whirl: 1, still: 0 }),
    /* the apple can look after itself for a moment */
    think: (mt, t) => ({
      x: 4, turn: 0.07, lid: 0.1, low: 0, brow: [18, -0.1], jaw: -0.22, grin: -0.1, lead: [0.8, -0.75, 0.9], hand: [160 + Math.sin(t * 2.4) * 3, -10 + Math.sin(t * 2.4) * 4], wrist: -0.52, fingers: { curl: [0.12, 0.8, 0.95, 1], spread: 0.1, thumb: -0.2, tuck: 0.3, lean: 0 }, elbow: [250, 90],
      hold: 0, free: [186 + Math.cos(t * 1.7) * 34, -262 + Math.sin(t * 1.7) * 16], still: 0,
    }),
    rattled: (mt, t) => ({
      x: -8, y: -10, turn: -0.08 + Math.sin(t * 33) * 0.008, lid: -0.1, low: -0.1, ang: -0.3, pupil: 0.13, lens: [1, 122 + mt * 10, -34 - Math.abs(Math.sin(t * 8)) * 10, 0.5 + t * 2], brow: [30, -0.5], jaw: 0.62 + Math.sin(t * 27) * 0.05, grin: -0.6, grit: 1,
      hand: [196 + Math.sin(t * 8) * 16, -104], wrist: 0.1 + Math.sin(t * 8) * 0.16, fingers: F.hand.open, hold: 0, free: [180 + Math.sin(t * 8) * 24, -288 - Math.abs(Math.sin(t * 8)) * 16], whirl: 0.3, wig: [-34, -16 + Math.sin(t * 29) * 2, -0.27], flare: 0.4, sweat: 1, still: 0,
    }),
    /* every action has one of these. the nose folds, the wig goes on without him, and when it comes back it is not careful */
    hurt: (mt, t, s) => { const f = lawHit(mt, s), hold = 0.3 + 0.26 * f, u = Math.max(0, mt - hold), back = clamp(u * 5), up = 1 - back * back; return {
      x: -22 - 8 * f, y: lerp(4, 42, up), turn: -0.1 - 0.08 * f, size: 1, lid: -0.1, low: -0.1, pupil: 0.1, lead: [0.55, 0.2, 1], brow: [40 + 10 * f, -0.7], jaw: 0.72 + 0.3 * f, grin: -0.5, grit: 0, tongue: 1, lens: [1, 150 + mt * 120, -60 - 90 * mt + 330 * mt * mt, 1 + mt * 8], hand: [226, -110], wrist: 0.4, fingers: F.hand.claw,
      hold: 0, free: [70 + mt * 330, -330 - 60 * mt + 520 * mt * mt], wig: [lerp(16, -20 - 30 * f, up), lerp(46, -120 - 70 * f, up), lerp(0.1, -0.24 - 0.14 * f, up)], flare: 0.4 + 0.5 * up, crump: (0.55 + 0.45 * f) * (1 - 0.55 * smooth(0.1, 0.35, u)), pop: up * (0.5 + 0.5 * f), sweat: 0, stars: 1, still: 0,
    }; },
    /* he has raised a finger. there is an objection. it will not come out */
    crossed: (mt, t, s) => { const up = s.enraged > 0.5 ? -1 : 1, j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.5], [0.3, 0.4]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9), late1 = smooth(0.1, 0.34, mt); return {
      x: 26 * j - 6, y: up * 20 * j, turn: up * 0.24 * j - 0.02, lid: -0.1, low: -0.1, ang: -0.2, pupil: 0.2, cross: smooth(0.05, 0.16, mt), lead: [0.8, 0.72, 1], brow: [26 + 8 * w, up > 0 ? 0.5 : -0.6], jaw: lerp(0.5, -0.3, smooth(0.08, 0.2, mt)), grin: -0.45, grit: 1,
      hand: [190, -78 - 26 * late1 - 6 * w], wrist: 0.02 - 0.3 * w, hold: 0, free: [214 + 200 * mt, -300 - 500 * mt], wig: [22 * late1, 12 * late1, 0.13 * late1], flare: 0.5 * w, press: 1, still: 0,
    }; },
    /* force equals */
    dread: (mt, t) => ({
      x: -42, y: -8, turn: -0.07, lid: -0.1, low: -0.1, ang: -0.3, pupil: 0.14, brow: [32, -0.55], jaw: 0.26 + Math.sin(t * 29) * 0.03, grin: -0.75, grit: 1, hand: [158 + Math.sin(t * 34) * 1.6, -62], wrist: 0.05, fingers: { curl: [0.72, 0.76, 0.8, 0.84], spread: 0.35, thumb: 0.75, tuck: 0.5, lean: 0 }, elbow: [280, 50],
      hold: 0, free: [186, -520], slate: 1, wig: [-22, -10, -0.16], flare: 0.3, sweat: 1, press: 1, still: 0,
    }),
    windup: (mt, t) => {
      const k = smooth(0, 0.7, mt), j = k * (Stage.calm ? 0 : 1);
      return {
        x: -4 + Math.sin(t * 34) * 1.2 * j, y: 14, turn: 0.15, size: 1.06, lid: 0.42, low: 0.34, ang: 0.42, pupil: 0.17, brow: [-10, 0.6], jaw: 0.14, grin: 1.3, grit: 1,
        hand: [200 + Math.sin(t * 43) * 2 * j, -78 + 26 * k + Math.sin(t * 39) * 2 * j], fat: 1.06 + 0.4 * k, heavy: k, flare: 0.25, press: 1, still: 0,
      };
    },
    /* one finger, turned over. the apple leaves at DROP.leaves */
    attack: (mt, t, s) => ({
      x: track(mt, [[0, -4], [0.24, -14], [0.34, 14, 1], [1.2, 0]]), y: track(mt, [[0, 12], [0.24, -22], [0.34, -6, 1], [1.2, 0]]), turn: track(mt, [[0, 0.14], [0.24, -0.18], [0.34, 0.12, 1], [0.8, 0.08], [1.2, 0]]), size: track(mt, [[0, 1.05], [0.24, 1], [0.34, 1.1, 1], [1.2, 1]]),
      lid: 0, low: 0.1, ang: 0.4, pupil: 0.13, brow: [4, 0.5], jaw: track(mt, [[0, 0.2], [0.24, 0.5], [0.34, 1.05, 1], [1.2, 0.3]]), grin: 0.9, tongue: 1, flare: 0.7, press: 1, still: 0,
      // on the ceiling his finger already points the right way
      hand: s.enraged > 0.5 ? track(mt, [[0, [200, -72]], [0.24, [212, -40]], [0.34, [172, -262], 1], [0.86, [172, -258]], [1.2, [198, -88]]]) : track(mt, [[0, [200, -72]], [0.24, [214, -128]], [0.34, [168, -74], 1], [0.86, [168, -70]], [1.2, [198, -88]]]),
      wrist: s.enraged > 0.5 ? track(mt, [[0, 0], [0.24, 0.22], [0.34, -0.06, 1], [1.2, 0]]) : track(mt, [[0, 0], [0.24, 0.3], [0.34, -3.05, 1], [0.86, -3.05], [1.2, 0]]), elbow: s.enraged > 0.5 ? [290, 30] : track(mt, [[0.24, [290, 30]], [0.34, [300, -150], 1], [0.86, [300, -150]], [1.2, [290, 30]]]),
      over: mt > 0.28 && mt < 1 ? 1 : 0, hold: mt < 0.3 ? 1 : 0, fat: mt < 0.3 ? 1.46 : lerp(0, 1, smooth(0.95, 1.2, mt)), free: [180, lerp(-420, -276, smooth(0.95, 1.2, mt))], heavy: mt < 0.3 ? 1 : 0,
    }),
    roar: (mt, t) => ({
      x: Math.sin(t * 47) * 3, y: -52 + Math.sin(t * 41) * 2, turn: -0.26 + Math.sin(t * 3.3) * 0.04, size: 1.02, lid: -0.1, low: -0.1, ang: 0.3, pupil: 0.09, brow: [14, 0.3], jaw: 1.2 + Math.sin(t * 25) * 0.05, grin: 0.5, tongue: 1.2,
      hand: [212, -112], wrist: 0.1 + Math.sin(t * 13) * 0.06, fingers: F.hand.claw, hold: 0, free: [186 + Math.sin(t * 19) * 5, -294 + Math.sin(t * 23) * 5], fat: 1.2, whirl: 0, wig: [-4, -34 + Math.sin(t * 31) * 3, -0.08], flare: 1, press: 1, still: 0,
    }),
    /* he looks up. "so THAT's what that feels like" */
    dying: (mt, t) => {
      const k = smooth(1.2, 3.4, mt), hit = smooth(0.4, 0.43, mt), daze = smooth(0.62, 0.9, mt);
      return {
        right: smooth(0, 0.2, mt), x: track(mt, [[0.42, 0], [0.5, 6, 1], [4, -14]]), y: track(mt, [[0, -10], [0.16, -30], [0.26, 8], [0.41, 0], [0.47, 44, 1], [0.8, 8]]), turn: track(mt, [[0, 0], [0.4, -0.1], [0.46, 0.18, 1], [0.8, 0.05], [3.4, 0.24]]) + Math.sin(t * 2.1) * 0.05 * hit,
        lid: lerp(-0.1, 0.58 + 0.3 * k, daze), low: -0.1 + 0.2 * daze, ang: -0.3, pupil: lerp(0.11, 0.3, daze), lens: [hit, 128 - 60 * k, 40 + 170 * k, 0.9], brow: [30, -0.6], jaw: lerp(track(mt, [[0.1, 0.05], [0.4, 0.5], [0.46, 1.05, 1], [0.7, 0.5]]), 0.05, k), grin: lerp(-0.7, 0.95, smooth(0.7, 1.05, mt)), tongue: hit, lead: [0.12, -0.95, 1 - 0.2 * daze],
        hand: [206, lerp(-70, 50, k)], wrist: 0.2, fingers: F.hand.limp, hold: 0, free: track(mt, [[0.14, [30, -500]], [0.41, [22, -318]], [0.47, [26, -290], 1], [0.6, [22, -330]], [0.72, [22, -314]], [3.4, [16, -300]]]), wig: [-10 * hit - 40 * k, 6 * hit + 46 * k, -0.06 * hit - 0.42 * k], crump: 0.5 * hit * (1 - smooth(0.5, 0.9, mt)), sink: 250 * k * k, stars: hit * (1 - k), still: 0,
      };
    },
  };
  const LAW_PART = { lid: 'eyes', low: 'eyes', ang: 'eyes', pupil: 'eyes', lead: 'eyes', cross: 'eyes', lens: 'loose', brow: 'face', jaw: 'face', grin: 'face', grit: 'face', tongue: 'face', hand: 'hand', wrist: 'wrist', fingers: 'fingers', elbow: 'elbow', hold: 'far', free: 'far', fat: 'far', heavy: 'soft', whirl: 'soft', wig: 'loose', flare: 'loose', right: 'far', sweat: 'soft', bead: 'soft', sink: 'far', press: 'far', over: 'cut', stars: 'far', still: 'soft', crump: 'far', pop: 'far', slate: 'face', clutch: 'far' };
  const LAW_TEMPO = { hurt: [3.4, 0, 1.6], crossed: [4, 0, 1.5], dread: [1.7, 0.4, 1.1], rattled: [1.6, 0.5, 1], attack: [2.8, 0, 1.4], dying: [1.8, 0, 1.3], roar: [1.5, 0.8, 1], windup: [0.85, 1.2, 1.1], idle: [0.85, 0.5, 1.15] };
  /* and he gives his a spin, to see whether it still obeys */
  const lawSpin = (p, s, t) => { const k = s.mood === 'idle' && !s.calm && !s.morph ? F.beat(t, 12.4, 1.7, 0.16, 0.3, 4.9) * (1 - stare(t, s)) : 0; return k < 0.01 ? p : { ...p, whirl: Math.max(p.whirl, k), hand: [p.hand[0], p.hand[1] - 8 * k], wrist: p.wrist - 0.07 * k, lead: F.mix(p.lead, [0.9, s.enraged > 0.5 ? 0.2 : -0.5, 1], k), brow: [p.brow[0] + 9 * k, p.brow[1] - 0.2 * k] }; };
  const law = (s, t) => lawFret(lawSpin(N.pose(s, t), s, t), N.nerve(t, CALMLY[s.mood] && !s.morph ? s.load || 0 : 0), t, s);
  /* s.load for a man of science: he takes a reading, he does not care for the reading, he holds on to his apple */
  function lawFret(p, n, t, s) {
    if (n < 0.02) return p; const up = s.enraged > 0.5 ? -1 : 1, a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.46) % 1, peek = Math.max(a * smooth(0.28, 0.33, u) * (1 - smooth(0.62 + 0.2 * b, 0.68 + 0.2 * b, u)), c * 0.94), j = Stage.calm ? 0 : c * Math.sin(t * 36) * 1.5, hand = [178 + j, -92 + j];
    return { ...p, x: lerp(p.x, up > 0 ? -34 : -22, c), y: p.y + (up > 0 ? -14 : 22) * c, turn: lerp(p.turn, -0.13, c), lead: F.mix(p.lead, [0.25, up, 1], peek), lid: lerp(p.lid, -0.05, Math.max(b * 0.6, c)), low: lerp(p.low, -0.05, Math.max(b * 0.6, c)), ang: lerp(p.ang, -0.2, b), pupil: p.pupil * (1 - 0.5 * Math.max(b * 0.5, c)), brow: F.mix(p.brow, [20 + 8 * c, -0.5], b), jaw: lerp(p.jaw, 0.12, b), grin: lerp(p.grin, 0.3 - 0.8 * c, b), grit: lerp(p.grit, 1, b),
      bead: b, sweat: Math.max(p.sweat, 0.8 * c), still: p.still * (1 - b), whirl: p.whirl * (1 - b), wig: F.mix(p.wig, [-14, -6, -0.1], c), hand: F.mix(p.hand, hand, c), wrist: lerp(p.wrist, -0.16, c), fingers: F.mix(p.fingers, { curl: [0.7, 0.74, 0.78, 0.82], spread: 0.55, thumb: -0.55, tuck: 0.9, lean: 0 }, c), hold: p.hold * (1 - c), free: F.mix(p.free, [hand[0] - 13, hand[1] - 72], c), fat: lerp(p.fat, 0.84, c), clutch: c, press: Math.max(p.press, c) };
  }

  const ROLL = '-50,4 -43,-19 -18,-29 18,-28 43,-17 51,4 41,21 12,28 -22,27 -43,20';
  /* one horizontal curl of a judge's wig. dim: the ones round the back, where the light does not go */
  function roll(x, y, w, h, rot, dim) {
    const f = (s) => put(s, x, y, w / 100, h / 56, rot), coil = brush(f('-43,-8,1 -30,-19,5.5 -13,-12,7 -14,2,5 -26,8,4 -35,1,3 -28,-6,1'), { rough: 0.3, step: 6 });
    const under = dim ? '-53,2! -45,-18 -30,-28 8,-31! 14,-20 4,-14 20,-8 8,0 24,4 14,11 36,14 51,5! 41,22 12,29 -22,28 -44,20' : '-47,12! -26,15 2,13 28,15 50,6! 41,21 12,28 -22,27 -43,20';
    const teeth = [brush(f('6,-25,.6 17,-14,4 19,4,.8'), { rough: 0.4, step: 7 }), brush(f('24,-23,.6 34,-13,4.4 36,3,.8'), { rough: 0.4, step: 7 })]; if (!dim) teeth.push(brush(f('-8,-26,.4 -1,-19,2 1,-10,.4'), { rough: 0.3, step: 6 }), coil);
    return { x, y, body: form(f(ROLL), { w: [1.4, 5], shade: LEFT, rough: 0.7, step: 9 }), ink: merge(blot(f(under), { rough: 0.8, step: 9 }), ...teeth), coil: dim ? coil : null };
  }
  function buildNewton() {
    seed(35000); N = { pose: mover(LAW.idle, LAW, LAW_PART, LAW_TEMPO), look: F.gaze(300), nerve: late(7, 1), sprites: [] };
    const fine = { rough: 0.5 };
    // a nose like a ski jump with a potato at the end of it: he follows it upwards, and so does the chin
    N.skull = form('-150,-40 -150,-120 -104,-174 -30,-184 26,-156 48,-108 46,-60! -20,20! -130,40', { w: [2, 6], shade: LEFT, rough: 0.7 });
    N.hairs = all(['-90,-170,2.6 -112,-206,2 -96,-226,.6', '-70,-178,2.6 -74,-216,2 -52,-232,.6', '-50,-180,2.4 -40,-208,1.6 -20,-214,.5'], brush, fine);
    N.face = form('-90,-120! -30,-140 22,-126 46,-94 54,-62 70,-42! 56,-22 60,-2 80,14 104,20 122,12 142,6 161,17 168,38 159,58 139,68 118,68 102,74! 94,86 84,92 76,101! 72,108! 40,116 -4,112! -40,124 -96,126!', { w: [1.6, 5], shade: 2.0, rough: 0.6 });
    N.jaw = form('-92,30! -20,80 30,116 66,120! 84,117 94,128 87,141 74,147! 78,157 92,161 106,156 118,145 130,139 142,148! 147,166 138,190 112,209 70,217 20,207 -36,180 -86,134!', { w: [1.6, 6], shade: 1.7, rough: 0.6 });
    N.jawSh = blot('146,170! 128,190 104,201 66,204 24,192 -14,164 -40,126! -110,120! -60,240! 150,240!', { rough: 1 });
    N.jawFe = feather('130,188 104,201 66,204 24,192 -14,164', { n: 14, len: [6, 18], w: 6, dir: -1.2, flat: 1 });
    N.shadow = blot('-120,-190! 2,-180! -4,-110 -20,-60 -34,-20 -28,20 -40,60 -30,110 -10,150 20,190! 10,240! -140,240!', { rough: 1.2 });
    N.shadowFe = feather('-4,-130 -16,-80 -34,-20 -28,20 -40,60 -30,108 -10,152', { n: 24, len: [10, 32], w: 7, dir: 0.12, flat: 1 });
    N.wrinkles = all(['-8,-96,.6 14,-104,3.4 34,-98,.8', '54,-34,.6 44,-18,4.6 50,-2,.8', '92,48,.6 102,40,4 109,52,5 102,68,.8', '116,24,.5 124,34,2.8 124,46,.5', '80,188,.5 102,178,3 116,162,.5', '74,24,.4 86,30,2 98,31,.4'], brush, fine);
    N.nostril = blot('118,62! 120,52 134,49 145,58! 133,64', { rough: 0.4 });
    N.noseHi = merge(brush('68,6,1 84,19,4 104,25,3.6 114,22,.8', fine), brush('136,14,1 151,18,5.5 158,32,5 157,42,1', fine), brush('30,-116,.6 42,-96,4 48,-74,.8', fine));
    N.brow = blot('-22,-46! -6,-58 14,-66! 16,-74 30,-69! 38,-78 48,-68! 62,-76 70,-62! 88,-68 102,-54! 82,-50! 96,-40! 72,-42! 80,-30! 58,-38 34,-46 6,-46', { rough: 0.8 });
    N.bump = form('-26,14! -26,-8 -12,-30 10,-28 25,-8 24,14! 0,20', { w: [2, 5], shade: 2, rough: 0.5 });
    N.plaster = form('-25,-7 -19,-9 19,-8 25,0 19,8 -19,8 -25,3', { w: [1.4, 3], shade: LEFT, rough: 0.4 }); N.holes = merge(...[[-3, -3], [3, -3], [-3, 3], [3, 3]].map(([x, y]) => blot(`${x - 1.3},${y} ${x},${y - 1.3} ${x + 1.3},${y} ${x},${y + 1.3}`, { rough: 0 })));
    // the wig: the back of it, the front of it, and the two horns of a serious man
    const Q = rnd(351), rolls = [];
    for (let i = 0; i < 12; i++) { const y = -236 + i * 44; rolls.push(roll(-180 + Q.range(-10, 10) - (i > 5 ? 8 : 0), y, 108, 58, Q.range(-0.1, 0.12), true)); if (i < 4) rolls.push(roll(-82 + Q.range(-6, 6), y + 12, 116, 60, Q.range(-0.12, 0.08), false)); }
    for (let i = 0; i < 6; i++) rolls.push(roll(-86 + Q.range(-7, 5), -24 + i * 46, 104 + Q.range(-8, 10), 60, Q.range(-0.08, 0.16), false));
    for (const [x, y, w, r] of [[-12, -190, 122, 0.16], [-6, -150, 100, 0.36], [44, -226, 104, 0.34], [-60, -262, 120, -0.1]]) rolls.push(roll(x, y, w, 60, r, false));
    N.rolls = rolls.sort((a, b) => a.y - b.y);
    N.mass = blot('-224,-290! 60,-290! 40,-190 24,-136! -10,-110 -34,-60 -48,-10 -46,60 -40,130 -34,280! -230,300! -238,0', { rough: 1.4, step: 8 });
    // coat, cravat, badge. scene space
    N.coat = blot('-262,-20 -204,-60 -120,-74! 40,-50! 104,-30 140,20! 140,80! -280,80!', { rough: 1.4 });
    N.lace = form('-30,-20! -8,-34 26,-28! 40,-14 60,-10 58,10 78,18 70,40 40,60! -40,60! -44,30 -62,20 -44,4', { w: [2, 5], shade: LEFT, rough: 1 });
    N.laceLn = all(['-14,-20,.6 -20,10,4 -34,40,.8', '14,-22,.6 14,14,4 6,50,.8', '36,-10,.6 42,16,4 36,46,.8'], brush, fine);
    // lace round a wrist: a shallow frill of many small scallops with a hole in each, so that nobody takes it for a glove
    N.ruff = form('-45,13! -52,2 -51,-10! -47,-22 -38,-15! -33,-28 -24,-19! -17,-32 -8,-22! 0,-34 8,-22! 17,-32 24,-19! 33,-28 38,-15! 47,-22 51,-10! 52,2 45,13! 0,20', { w: [1.6, 4], shade: LEFT, rough: 0.4 });
    N.ruffLn = merge(...[[-42, -10], [-29, -16], [-14, -20], [0, -21.5], [14, -20], [29, -16], [42, -10]].map(([x, y]) => blot(`${x - 2.6},${y} ${x},${y - 3.4} ${x + 2.6},${y} ${x},${y + 3.4}`, { rough: 0 })), brush('-46,2,1.4 -22,-4,3 0,-6,3.4 22,-4,3 46,2,1.4', fine), all(['-30,5,.5 -28,12,2.6 -29,17,.5', '-10,2,.5 -9,10,2.8 -10,18,.5', '10,2,.5 9,10,2.8 10,18,.5', '30,5,.5 28,12,2.6 29,17,.5'], brush, fine));
    N.slate = form('-74,-56! 0,-59 75,-55! 77,0 74,54! 0,57 -75,55! -77,0', { w: [2.4, 6], shade: LEFT, rough: 0.6 }); N.slateIn = blot('-64,-45! 64,-44! 63,43! -65,44!', { rough: 0.8 });
    N.palm = form('-92,-128 -40,-140 20,-134 62,-112 68,-84 58,-70! 44,-76 32,-66! 14,-76 0,-68! -18,-78 -34,-68! -48,-76 -68,-70! -98,-92', { w: [2, 6], shade: LEFT, rough: 0.6 }); N.palmSh = blot('-110,-150! -80,-110 -40,-92 10,-84 70,-86! 70,-50! -110,-50!', { rough: 0.8 });
    N.palmLn = all(['-66,-124,.6 -60,-108,3.4 -54,-92,.8', '-26,-130,.6 -20,-110,3.4 -20,-92,.8', '14,-126,.6 18,-106,3.4 16,-90,.8'], brush, fine);
    N.tiny = F.sprite((g) => { A.peri.draw(g, C.pale, C.ink); for (const x of [-12, 0, 12]) line(g, [[x - 4, -10, 0.5], [x, -6, 1.6], [x + 4, -10, 0.5]], C.ink); for (const x of [-17, 17]) { dot(g, x, 8, 6, 6, C.ink); dot(g, x, 8, 4.4, 4.4, C.pale); dot(g, x, 8, 1.4, 1.4, C.ink); } }, [-26, -24, 26, 18], { still: true }); N.sprites.push(N.tiny);
    N.cuff = form('-62,20! -58,-14 -40,-30! 40,-32! 60,-16 66,20! 30,34 -26,34', { w: [2, 6], shade: LEFT }); N.cuffSh = blot('-70,-40! -20,-40! -28,0 -18,40! -70,40!', { rough: 1 });
  }
  /* phase two. All this time he has been standing side-on. Now he has turned to look at you, from the ceiling,
     and it is Newt's face from this morning: the round lens, the plaster, the wrong way up. 0,0 is between the eyes */
  const both = (str) => { const a = str.trim().split(/\s+/); return a.concat(a.slice(1, -1).reverse().map((q) => (q[0] === '-' ? q.slice(1) : '-' + q))).join(' '); };
  function buildFront() {
    seed(35600); const fine = { rough: 0.5 };
    N.front = {
      face: form(both('0,-128 62,-122 100,-92 112,-44 106,0! 118,26 110,62 100,92 84,122 58,148 36,160! 40,178 22,194 0,198'), { w: [2, 6], shade: 0.8, rough: 0.7 }),
      half: blot('150,-160! 60,-150! 70,-110 92,-70 86,-46! 100,-10 84,22 96,50 78,84 70,120 44,150 30,162! 34,184 10,200 10,230! 150,230!', { rough: 1.1 }), halfFe: feather('72,-104 92,-70 90,-30 98,-10 84,22 96,50 78,84 70,120 44,150', { n: 26, len: [8, 26], w: 7, dir: Math.PI - 0.12, flat: 1 }),
      hollow: merge(blot('-130,20! -104,38 -84,66 -78,96! -92,86 -104,96 -130,90!', { rough: 0.8 }), feather('-112,34 -92,54 -80,80 -78,96', { n: 9, len: [8, 22], w: 5.5, dir: 0.5, flat: 1 })),
      socket: blot(both('0,-16! 8,-34 22,-50 56,-60 92,-46! 112,-30 98,0 92,30 64,52 34,50 16,30 9,6! 0,2!'), { rough: 0.9 }),
      nose: form('-10,-24 -13,16 -20,44 -34,60 -35,78 -20,86 -9,84! 0,100 9,84! 20,86 35,78 34,60 20,44 13,16 10,-24', { w: [1.6, 5], shade: 0.8, rough: 0.5 }), noseSh: blot('4,-30! 2,10 10,44 4,70 14,104! 60,104! 60,-30!', { rough: 0.8 }), holes: merge(blot('-28,78! -20,68 -10,76! -18,82', fine), blot('28,78! 20,68 10,76! 18,82', fine)),
      lines: all(['-66,-92,.6 -30,-104,4 0,-96,3 30,-106,4 60,-98,.6', '-50,-76,.6 -24,-84,3 0,-78,3.4 26,-86,2.6 44,-80,.5', '-22,60,.6 -52,62,4 -80,40,.8', '-30,118,.5 0,126,2.6 26,120,.5', '-14,176,.5 -2,168,3 8,180,.5', '-104,4,.6 -90,8,3 -82,2,.5', '-106,14,.6 -92,20,3 -80,18,.5'], brush, fine),
      brow: blot('-34,8! -40,-10 -26,-22! -30,-34 -6,-32! -4,-44 18,-36! 28,-46 40,-32! 56,-36 58,-18! 74,-16 66,-2! 46,-10 20,-12 -6,-2 -22,12', { rough: 0.8 }),
    };
    // the wig in negative: black, and only the curls catch any light
    N.front.mass = blot(both('0,-128! 18,-190 60,-214 112,-206 150,-176 168,-130 200,-96 206,-40 196,10 212,60 204,120 216,170 206,240 190,330! 96,330! 88,200 104,120 98,60 90,0 104,-60 84,-104 40,-122'), { rough: 1.6, step: 7 });
    const curls = []; for (const d of [-1, 1]) { for (let i = 0; i < 5; i++) curls.push([d * (156 + (i > 2 ? 8 : 0)), -122 + i * 76, 118, 92, d * 0.08 * (i % 2 ? 1 : -1), d]); curls.push([d * 74, -170, 112, 84, d * 0.34, d]); }
    N.front.curls = merge(...curls.map(([x, y, w, h, r, d]) => { const f = (q) => put(q, x, y, d * w / 100, h / 56, r); return merge(brush(f('-46,-6,1.4 -34,-21,8 -8,-20,11 2,-2,9 -10,12,7 -30,9,5 -32,-5,4 -18,-6,1'), { rough: 0.3 }), brush(f('12,-25,.6 24,-14,7 22,8,.8'), { rough: 0.4 }), brush(f('32,-20,.6 42,-10,6 40,6,.8'), { rough: 0.4 })); }));
  }
  /* the apple, once for everybody. 0,0 is its middle, its radius about 60 */
  function buildApple() {
    seed(35900); A = {};
    A.body = form('0,-46! 16,-60 42,-58 60,-34 62,0 48,36 24,58 6,54 -10,60 -34,54 -56,28 -62,-6 -54,-40 -34,-58 -12,-56', { w: [2.6, 8], shade: 2.1, rough: 0.8 });
    A.dark = blot('-58,-44! -44,-20 -42,14 -22,38 6,40 34,30! 20,70! -50,70! -80,20!', { rough: 1 });
    A.fe = feather('-52,-34 -42,14 -22,38 8,40 34,28', { n: 15, len: [8, 22], w: 6, dir: -0.75, flat: 1 });
    A.shine = merge(blot('26,-46 44,-34 50,-12 42,-14 34,-28 22,-38', { rough: 0.5 }), blot('46,0 50,8 44,12 42,4', { rough: 0.3 }));
    A.dip = brush('-18,-50,.8 0,-42,5 20,-51,.8', { rough: 0.3 }); A.stem = brush('0,-44,5 3,-62,6 14,-78,9', { rough: 0.4 });
    A.leaf = form('4,-62! 18,-84 44,-88 62,-74! 46,-60 22,-54', { w: [2, 4.6], shade: 2 }); A.vein = brush('8,-63,.6 30,-73,2.4 56,-75,.5');
    A.hole = blot('-6,10 2,-5 20,-6 30,7 22,20 4,21', { rough: 0.6 });
    // phase two: somebody has been at it, and somebody else was home
    A.bite = form('70,-46! 40,-40 32,-28! 18,-20 20,-6! 10,4 18,16! 22,28 40,28! 50,38 72,34!', { w: [2, 5], shade: LEFT, rough: 0.5 }); A.pips = merge(blot('30,-6 36,-10 38,-3 33,1'), blot('36,8 43,6 43,13 38,15'));
    A.worm = brush('24,2,15 48,-6,16 58,-30,17 50,-54,18', { rough: 0.3 }); A.peri = form('-15,8! -20,-4 -13,-14 0,-18 13,-14 20,-4 15,8! 9,0 0,-3 -9,0', { w: [1.2, 3], shade: LEFT, rough: 0.4 });
  }
  function apple(g, x, y, r, turn, o = {}) {
    const k = r / 60, sq = o.sq || 0;
    at(g, x, y, turn, k * (1 + sq * 0.14) * (o.thin || 1) * (o.bitten ? -1 : 1), () => {
      A.stem.fill(g, C.ink); A.leaf.draw(g, o.bitten ? C.deep : C.accent, C.ink); A.vein.fill(g, C.ink);
      A.body.draw(g, o.bitten ? NEG.apple : C.hot, C.ink); A.body.within(g, () => { A.dark.fill(g, C.ink); A.fe.fill(g, C.ink); if (o.bitten) { A.bite.draw(g, C.pale, C.ink); A.pips.fill(g, C.ink); } });
      A.dip.fill(g, C.ink); if (!o.bitten) A.shine.fill(g, C.pale);
      if (o.peek) { A.hole.fill(g, C.ink); for (const x of [6, 18]) { dot(g, x, 7, 5, 6 * o.peek, C.accent); dot(g, x, 8, 1.8, 2.4 * o.peek, C.ink); } }
    }, k * (1 - sq * 0.14));
  }

  function boss(g, t, s) {
    s = leaving(s, t);
    const T = tick(t, s), p = law(s, t), e = s.enraged, blow = s.hurt * s.hurt, jig = s.calm ? 0 : 1;
    g.save(); g.translate(0, p.sink); if (blow) g.translate(noise1(t * 40, 6) * 12 * blow * jig, -9 * blow);
    flip(g, e * (1 - p.right), () => {
      (over(s, p) ? front : body)(g, t, T, s, p);
      if (p.over < 0.5) arm(g, t, T, s, p);
    });
    g.restore();
    orbit(g, T, t, e, true);
  }
  function body(g, t, T, s, p) {
    const mark = C.ink, skin = C.accent, still = stare(t, s) * p.still, blow = s.hurt * s.hurt, breath = Math.sin(T * 1.3);
    g.save(); g.translate(0, -900); g.rotate(Math.sin(T * 1.9) * 0.021); g.translate(0, 900);       // he hangs from somewhere very high up and has never been plumb
    N.coat.fill(g, C.ink); N.lace.draw(g, C.pale, C.ink); N.laceLn.fill(g, C.ink);
    const hx = -30 + p.x, hy = -204 + p.y - breath * 2.4 - s.beat * 3, z = 0.9 * p.size * (1 - blow * 0.05) * (1 + still * 0.09);
    g.save(); g.translate(hx, hy); g.rotate(p.turn - 0.04 + Math.sin(T * 1.9 - 0.9) * 0.02); g.scale(z, z);
    // ---- behind the wig there is a man
    const jaw = p.jaw + s.talk * 0.4 * Math.abs(Math.sin(t * 11)) + still * 0.16, a = jaw * 0.44, J = (x, y) => [-60 + (x + 60) * Math.cos(a) - (y - 70) * Math.sin(a), 70 + (x + 60) * Math.sin(a) + (y - 70) * Math.cos(a)];
    at(g, -60, 70, a, 1, () => { g.translate(60, -70); N.jaw.draw(g, skin, C.ink); N.jaw.within(g, () => { N.jawSh.fill(g, C.ink); N.jawFe.fill(g, C.ink); }); });
    if (Math.abs(p.wig[1]) > 3 || p.wig[2]) { N.hairs.fill(g, C.ink); N.skull.draw(g, skin, C.ink); at(g, -92, -150, -0.6, 0.9, () => plaster(g)); }
    const cr = p.crump, fold = cr < 0.02 ? undefined : (x, y, o) => { const d = smooth(-24, 4, y) * smooth(120, 104, y); o[0] = x > 60 ? lerp(x, 60 + (x - 60) * 0.12, d) : x; o[1] = y; };
    N.face.draw(g, skin, C.ink, fold);
    mouth(g, t, p, J, jaw, skin, still, mark);
    N.face.within(g, () => { g.translate(Math.min(0, p.wig[2]) * 170, 0); N.shadow.fill(g, C.ink); N.shadowFe.fill(g, C.ink); });
    const throb = 1 + Math.max(0, Math.sin(T * 5.4)) * 0.07 + p.stars * 0.2; at(g, 44, -100, 0.72, throb, () => { N.bump.draw(g, C.hot, C.ink); g.translate(0, -8); plaster(g); });
    N.wrinkles.fill(g, mark, fold); if (!fold) { N.nostril.fill(g, C.ink); N.noseHi.fill(g, C.pale); } else bellows(g, t, cr, skin);
    eye(g, t, T, s, p, hx, hy, skin, still, blow, mark);
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[2, -6, 38 + 14 * p.pop]], mouth: [66 - 20 * cr, 112 + jaw * 6, 34], chin: J(104, 160), brow: [6, -92, 50], top: [-60, -190, 80, 60], k: 1.15, own: SIDE });
    // ---- the wig rides on top and is a little late for everything
    const f = p.flare + blow * 0.6, q = 1 + f * 1.4;
    const warp = (x, y, o) => { const d = clamp((y + 150) / 330), r = f * (0.1 + 0.07 * Math.sin(y * 0.05 + t * 11)); o[0] = x + Math.sin(T * 1.9 * q - 0.8 - y * 0.006) * 8 * d + p.turn * 0.95 * Math.max(0, y) + (x + 100) * r; o[1] = y + Math.sin(T * 1.9 * q + x * 0.03) * 2.4 * d - f * 10 * Math.sin(x * 0.04 + t * 9); };
    at(g, -90 + p.wig[0], -60 + p.wig[1], p.wig[2], 1, () => { g.translate(90, 60); N.mass.fill(g, C.ink, warp); for (const c of N.rolls) { c.body.draw(g, C.pale, C.ink, warp); c.ink.fill(g, C.ink, warp); if (c.coil) c.coil.fill(g, C.pale, warp); } });
    if (p.bead > 0.05) { const u = (t * 0.36) % 1; F.drop(g, 40 + u * 6, -70 + u * u * 92, 11 * p.bead * Math.min(1, u * 5, (1 - u) * 6), Math.PI / 2, C.pale, C.ink); }
    if (p.sweat > 0.15) for (let i = 0; i < 4; i++) { const u = (t * 1.5 + i * 0.27) % 1; F.drop(g, 66 + u * 70 + i * 6, -86 - i * 6 - u * 40 + u * u * 120, (8 - i) * p.sweat * (1 - u * 0.5), 0.5 + u, C.pale, C.ink); }
    if (p.stars > 0.1) for (let i = 0; i < 5; i++) { const b = t * 3.2 + i * TAU / 5, x = 20 + Math.cos(b) * 96, y = -150 + Math.sin(b) * 22; spark(g, x, y, 17 * p.stars, i % 2 ? C.hot : C.pale, b); }
    g.restore();
    g.restore();
  }
  /* the same numbers as the profile, read from the front */
  function front(g, t, T, s, p) {
    const f = N.front, still = stare(t, s) * p.still, blow = s.hurt * s.hurt, breath = Math.sin(T * 1.3), skin = NEG.skin, mark = C.ink;
    g.save(); g.translate(0, -900); g.rotate(Math.sin(T * 1.9) * 0.021); g.translate(0, 900);
    N.coat.fill(g, C.ink);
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
      const up = p.brow[0] + still * 8 + Math.sin(T * 1.7 + x) * 1.2; at(g, x + d * 4, -44 - up, (p.brow[1] * 0.8 + 0.16) * d, 1.12 * d, () => f.brow.fill(g, C.ink), 1.12);
    }
    at(g, lerp(51, p.lens[1] - 40, out), lerp(0, p.lens[2], out), out * p.lens[3], 1, () => {
      for (const [a, b, c] of [[58, 47, C.ink], [54.5, 49.5, C.pale]]) { g.beginPath(); g.arc(0, 0, a, 0, TAU); g.arc(0, 0, b, TAU, 0, true); g.fillStyle = c; g.fill(); }
      line(g, [[-36, -30, 0.6], [-16, -10, 3, 1], [-22, 8, 2.6, 1], [8, 22, 2.4, 1], [14, 46, 1]], C.ink); line(g, [[-16, -10, 2, 1], [6, -28, 2, 1], [14, -46, 1]], C.ink);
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
    g.save(); path(); g.clip(); if (p.tongue > 0.05) { const h = 8 + drop * 0.5 * p.tongue; dot(g, 4, low - 2, W * 0.66 + 4, h + 4, C.ink); dot(g, 4, low, W * 0.66, h, NEG.apple); line(g, [[2, low - h * 0.8, 0.6], [6, low - h * 0.4, 4], [4, low, 5]], C.ink); }
    const n = 9, U = (u) => { const v = 1 - u; return v * v * cy + 2 * v * u * (top * 2 - cy) + u * u * cy; }, mid = (u) => lerp(cy, low, Math.pow(4 * u * (1 - u), 0.42)), grit = clamp(Math.max(p.grit, still, 1 - drop / 16));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, x = lerp(-W, W, u), w = W * 2 / n * (0.93 + 0.1 * F.hash(i * 7 + 3)), a = U(u) - 4, b = mid(u) + 5, room = b - a, cut = 0.56 + 0.07 * F.hash(i * 5 + 2);
      tooth(g, x, a, w, lerp(Math.min(room * 0.6, 28 + 9 * F.hash(i * 3 + 1)), room * cut * 1.02, grit), F.hash(i * 9 + 2) * 0.12);
      if (i !== 3) tooth(g, x + 3, b, w * 0.94, -lerp(Math.min(room * 0.4, 19 + 6 * F.hash(i * 11)), room * (1.02 - cut), grit), F.hash(i * 5 + 1) * 0.12);
    }
    g.restore();
    for (const d of [-1, 1]) line(g, [[d * (W - 2), cy - 16, 0.6], [d * (W + 11), cy - 1, 6], [d * (W + 3), cy + 16, 0.8]], d < 0 ? C.ink : NEG.skin);
  }
  /* he only has one of everything on this side. the moustache goes where the lip is; the horn, the pox and the tooth are the usual ones */
  const SIDE = { moustache: [{ on: 'mouth', s: ['.9,-.5,1.6 .5,-.74,3 -.1,-.5,3 -.7,-.34,2.2 -1.4,-.62,1.5 -1.6,-1.3,1.1 -1.1,-1.6,1 -.9,-1.1,.8', '1,-.46,1.4 1.5,-.7,1.6 2,-.4,1.1 2,.1,.7'], drip: [[0, 0.3, 22]] }], tooth: [{ on: 'mouth', s: ['#-.5,.02,1! -.42,.66,1! .1,.7,1! .16,.06,1! -.5,.02,1!'], drip: [[0, 0.5, 20]] }] };
  const plaster = (g) => { for (const r of [-0.8, 0.8]) at(g, 0, 0, r, 0.92, () => N.plaster.draw(g, C.pale, C.ink)); N.holes.fill(g, C.ink); };
  function spark(g, x, y, r, color, a) { for (const [k, c] of [[1.5, C.ink], [1, color]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const q = a + i * TAU / 8, d = i % 2 ? r * 0.36 * k : r * (k > 1 ? 1.24 : 1); g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } g.closePath(); g.fillStyle = c; g.fill(); } }
  /* a mouth from the side: two rows of English teeth that have never been introduced */
  function mouth(g, t, p, J, jaw, skin, still, mark) {
    const grin = p.grin + still * 0.5, cx = lerp(26, -8, clamp(grin)), cy = 112 - grin * 26 + jaw * 8, U = [75, 105], cu = [38, 117 - Math.max(0, -grin) * 26], lip = J(78, 121), low = J(26, 146 - Math.max(0, grin) * 8), pout = 1 - smooth(2, 13, lip[1] - U[1]), Lp = F.mix(lip, [74, 107], pout), cl = F.mix(low, [cu[0] - 2, cu[1] + 3], pout);      // shut, it is a line and not a hole
    // cheek over the join of the jaw
    g.fillStyle = skin; g.beginPath(); g.moveTo(-46, 84); g.lineTo(cx, cy); g.lineTo(44, 112); const a = J(48, 128), b = J(-10, 156), c = J(-46, 140); g.lineTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.closePath(); g.fill();
    const path = () => { g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cu[0], cu[1], U[0], U[1]); g.quadraticCurveTo(U[0] + 7, (U[1] + Lp[1]) / 2, Lp[0], Lp[1]); g.quadraticCurveTo(cl[0], cl[1], cx, cy); g.closePath(); };
    path(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill();
    const gap = Lp[1] - U[1], grit = clamp(p.grit + still), B = (P, q, k) => { const v = 1 - k; return [v * v * cx + 2 * v * k * q[0] + k * k * P[0], v * v * cy + 2 * v * k * q[1] + k * k * P[1]]; };
    if (gap > 4) {
      g.save(); path(); g.clip();
      if (p.tongue > 0.05) { const m = B(Lp, cl, 0.55); dot(g, m[0] + 6, m[1] - gap * 0.02, 34, 9 + gap * 0.2 * p.tongue, C.hot, 0.16 + jaw * 0.3); }
      for (let i = 0; i < 6; i++) { const k = 0.26 + i * 0.136, q = B(U, cu, k), m = B(Lp, cl, k), room = m[1] - q[1], w = 7 + i * 1.5; tooth(g, q[0], q[1] - 2, w, Math.min(room * lerp(0.62, 0.56, grit), lerp(10 + i * 2.2, 60, grit)) + 2, (F.hash(i * 9 + 2) * 0.16), 1); if (i !== 3) tooth(g, m[0] - 3, m[1] + 2, w * 0.94, -Math.min(room * lerp(0.34, 0.52, grit), lerp(7 + i * 1.4, 60, grit)) - 2, F.hash(i * 5 + 1) * 0.14, 1); }
      g.restore();
    }
    line(g, [[cx + 4, cy - 15, 0.6], [cx - 9, cy - 1, 5.4], [cx - 1, cy + 14, 0.8]], mark); if (grin > 0.9) line(g, [[cx - 10, cy - 24, 0.4], [cx - 20, cy - 4, 3], [cx - 14, cy + 14, 0.4]], mark);
    line(g, [[66, 58, 0.6], [lerp(50, 40, clamp(grin)), 78, 4], [cx + 20, cy - 8 + grin * 6, 0.8]], mark);
  }
  function tooth(g, x, y, w, h, r) { at(g, x, y, r, 1, () => { g.beginPath(); g.moveTo(-w * 0.52, 0); g.lineTo(w * 0.52, 0); g.lineTo(w * 0.42, h * 0.84); g.quadraticCurveTo(0, h * 1.1, -w * 0.42, h * 0.84); g.closePath(); g.fillStyle = C.pale; g.fill(); }); }
  /* a round eye with two lids of its own skin. leaves the clip on: whoever calls this restores */
  function globe(g, x, y, r, e, mark, skin) {
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.fillStyle = C.pale; g.fillRect(x - r, y - r, r * 2, r * 2);
    line(g, [[x - r, y + 10, 1.8], [x - 18, y + 12, 1.2], [x - 10, y + 18, 0.4]], C.hot); line(g, [[x - r, y + 2, 1.6], [x - 20, y - 1, 1], [x - 14, y - 6, 0.4]], C.hot);
    const px = x + e.lx * r * 0.52, py = y + e.ly * r * 0.52, pr = r * e.pupil;
    dot(g, px, py, pr + 7, pr + 7, C.hot); dot(g, px, py, pr, pr, C.ink); dot(g, px - pr * 0.5 - 2, py - pr * 0.6 - 2, 3, 3, C.pale);
    for (const [k, side, sl] of [[e.lid, -1, e.ang], [e.low, 1, -0.1]]) { if (k <= 0.01) continue; const h = y + side * (r - r * 2 * k), d = sl * r * 0.7; for (const [c, o] of [[mark, 4.5], [skin, 0]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - r - 3, y + side * (r + 6)); g.lineTo(x + r + 3, y + side * (r + 6)); g.lineTo(x + r + 3, h + d - side * o); g.quadraticCurveTo(x, h + side * 9 - side * o, x - r - 3, h - d - side * o); g.fill(); } }
  }
  /* one eye, and a lens so that it can be twice the size */
  function eye(g, t, T, s, p, hx, hy, skin, still, blow, mark) {
    const x = 2, y = -6, r = 34, see = N.look(s, t, hx, hy), lx = lerp(see.x, p.lead[0], p.lead[2]) * (1 - still), ly = lerp(see.y, p.lead[1], p.lead[2]) * (1 - still), shut = p.pop > 0.02 || p.slate > 0.1 || p.cross > 0.1 || s.mood === 'dying' ? 0 : Math.max(still > 0.1 || STARING[s.mood] ? 0 : F.blink(t, 4.4), blow > 0.4 && s.mood !== 'hurt' ? 1 : 0), lid = Math.max(p.lid * (1 - still) - still * 0.05, shut), low = Math.max(p.low * (1 - still), shut * 0.3), out = clamp(p.lens[0]);
    if (p.pop > 0.02) { g.save(); g.translate(x, y); g.scale(1 + 0.5 * p.pop, 1 + 0.5 * p.pop); g.translate(-x, -y); }
    dot(g, x, y, r + 5, r + 4, C.ink);
    if (lid > 0.96) { dot(g, x, y, r, r, skin); line(g, [[x - r, y - 2, 1], [x - 4, y + 9, 7], [x + r + 4, y - 4, 2]], mark); line(g, [[x - r * 0.7, y + 13, 0.5], [x, y + 19, 3], [x + r * 0.8, y + 9, 0.5]], mark); line(g, [[x + r * 0.9, y - 16, 0.6], [x + r * 0.5, y - 6, 4], [x + r * 1.05, y + 6, 0.8]], mark); } else {
      g.save(); globe(g, x, y, r, { lx, ly, lid, low, ang: p.ang, pupil: lerp(p.pupil, 0.16, still) }, mark, skin);
      if (lid > 0.12) line(g, [[x - r * 0.8, y - r * 0.8 + lid * 12, 0.5], [x, y - r * 0.92 + lid * 10, 2.6], [x + r * 0.8, y - r * 0.6 + lid * 12, 0.5]], mark);
      g.restore();
    }
    if (p.pop > 0.02) g.restore();
    line(g, [[x - 26, y + 42, 0.6], [x - 2, y + 50, 4.4], [x + 26, y + 42, 0.8]], mark); line(g, [[x - 18, y + 54, 0.4], [x + 2, y + 60, 2.6], [x + 22, y + 54, 0.4]], mark);
    // the lens, on a chain that swings
    const sw = Math.sin(T * 1.9 + 0.5) * 0.2 + p.turn, lxx = lerp(x, p.lens[1], out), lyy = lerp(y, p.lens[2], out), hook = [-34, 196];
    line(g, [[lxx - 6, lyy + 40, 2.6], [lerp(lxx, hook[0], 0.4) + sw * 40 + 12, lerp(lyy, hook[1], 0.55) + 34 * (1 - out), 2.4], [hook[0], hook[1], 2]], C.ink);
    at(g, lxx, lyy, out * p.lens[3], 1, () => {
      g.beginPath(); g.arc(0, 0, r + 9, 0, TAU); g.arc(0, 0, r + 1, TAU, 0, true); g.fillStyle = C.ink; g.fill(); g.beginPath(); g.arc(0, 0, r + 6.4, 0, TAU); g.arc(0, 0, r + 2.4, TAU, 0, true); g.fillStyle = C.pale; g.fill();
      if (lid < 0.96 || out) { g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.fillStyle = C.pale; g.beginPath(); const u = still > 0.5 ? 0 : Math.sin(T * 1.9) * 5; g.moveTo(8 + u, -r); g.lineTo(20 + u, -r); g.lineTo(-8 + u, r); g.lineTo(-20 + u, r); if (out || (T * 0.7) % 3 < 0.16) g.fill(); g.restore(); }
      if (s.enraged > 0.5) { line(g, [[-30, -20, 0.6], [-12, -8, 3, 1], [-16, 6, 2.6, 1], [6, 18, 2.4, 1], [10, 36, 1]], C.ink); line(g, [[-12, -8, 2, 1], [4, -22, 2, 1], [10, -36, 1]], C.ink); }
    });
    const b = p.brow, up = b[0] + s.talk * 3 + Math.sin(T * 1.7) * 1.2 + still * 8; at(g, 20, -52 - up, b[1] * 0.8 - 0.05, 1, () => { g.translate(-20, 50); N.brow.fill(g, C.ink); });
  }
  /* what is left of the nose. squeeze it and it plays a note */
  function bellows(g, t, k, skin) {
    const n = 5, step = lerp(19, 9.5, k) + Math.sin(t * 31) * 1.6 * (Stage.calm ? 0 : 1), a = 0.3; at(g, 58, 44, a, 1, () => {
      for (let i = 0; i < n; i++) { const x = i * step, h = 45 - i * 3.4; dot(g, x, 0, 11.5, h + 4, C.ink); dot(g, x + 0.6, -0.6, 7.6, h, skin); line(g, [[x + 1, -h * 0.8, 0.6], [x + 4.6, 0, 2.6], [x + 1, h * 0.8, 0.6]], C.pale); }
      const x = n * step + 7; dot(g, x, 2, 28, 31, C.ink); dot(g, x, 1, 23.6, 26.4, skin); dot(g, x - 5, 20, 9, 5.6, C.ink, -0.3); dot(g, x + 11, 16, 7, 5, C.ink, -0.5); dot(g, x + 6, -13, 7, 5, C.pale, 0.5);
    });
  }
  /* the second law, corrected */
  function slate(g, dark) {
    N.slate.draw(g, C.pale, C.ink); N.slateIn.fill(g, C.ink); write(g, 'F=OW', 0, dark ? 6 : -7, 39, C.pale, -0.05, 'Hand'); line(g, [[-46, 26, 0.8], [-8, 23, 3.6], [44, 28, 0.8]], dark ? NEG.apple : C.hot);
  }
  /* where the end of the first finger is */
  const tipOf = (p, x, y) => { const c = Math.cos(p.wrist), d = Math.sin(p.wrist); return [x - 19 * c + 128 * d, y - 19 * d - 128 * c]; };
  function arm(g, t, T, s, p) {
    const dark = N.neg = over(s, p), skin = { fill: dark ? NEG.skin : C.accent, ink: C.ink, nail: C.pale, hi: C.pale }, free = p.over > 0.5 ? 0 : 1, ax = p.hand[0] + Math.sin(T * 1.9 + 2.6) * 5 * free, ay = p.hand[1] + Math.sin(T * 1.3) * 3 * free, [ex, ey] = p.elbow, tip = tipOf(p, ax, ay), back = Math.atan2(ay - ey, ax - ex) + Math.PI / 2;
    tube(g, [[ex, ey, 110], [lerp(ex, ax, 0.5) + 10, lerp(ey, ay, 0.5), 96], [ax - Math.sin(p.wrist) * 34, ay + Math.cos(p.wrist) * 34, 74]], C.ink, { ink: C.deep, w: [2, 6], shade: LEFT, blunt: 0.4 });
    const [fx, fy] = p.free, r = 62 * p.fat, hx = lerp(fx, tip[0], p.hold), hy = lerp(fy, tip[1] - r * 0.9 + p.heavy * 5, p.hold);
    if (p.hold > 0.9) N.at = { x: hx, y: s.enraged > 0.5 ? -372 - hy : hy, r };
    if (p.heavy > 0.05) weight(g, t, hx, hy, r, p.heavy);
    const held = p.clutch > 0.5, fruit = () => {
      const spin = T * 7 * p.whirl, peek = dark || p.whirl > 0.1 ? 0 : Math.max(p.clutch, stare(t, s) * p.still, (T % 7.3) > 6.2 ? Math.min(1, Math.sin(((T % 7.3) - 6.2) / 1.1 * Math.PI) * 3) : 0);
      apple(g, hx, hy, r, Math.sin(T * 1.9 + 2) * 0.12 * p.hold + (1 - p.hold) * Math.sin(T * 1.3) * 0.5, { thin: 1 - 0.3 * p.whirl * Math.abs(Math.sin(spin)), bitten: dark, peek, sq: p.heavy * 0.5 * Math.sin(t * 40) * 0.3 });
      if (p.whirl > 0.5) for (let i = 0; i < 3; i++) { const b = spin * 0.8 + i * 2.1, q = (o) => [hx + Math.cos(b + o) * (r + 20), hy + (i - 1) * 26 + Math.sin(b + o) * 11]; if (Math.sin(b + 0.5) > -0.4) line(g, [[...q(0), 0.6], [...q(0.7), 6], [...q(1.4), 0.6]], C.pale); }
    };
    at(g, ax, ay, p.wrist, 0.94, () => {
      F.hand(g, p.fingers, skin, { long: p.slate > 0.1 ? 1.2 : 1.55, slim: 0.8, shade: false, prop: p.slate > 0.05 ? () => at(g, 2, -104 + (1 - p.slate) * 60, -0.05, clamp(p.slate, 0.1, 1.2), () => slate(g, dark), clamp(p.slate, 0.1, 1.2) * (dark ? -1 : 1)) : held ? () => at(g, 0, 0, -p.wrist, 1 / 0.94, () => { g.translate(-ax, -ay); fruit(); }) : null });
      if (p.fingers.curl[0] < 0.4) for (const [y, w] of [[-84, 9], [-116, 7]]) line(g, [[-20 - w, y - 2, 0.6], [-20, y + 3, 2.6], [-20 + w, y - 2, 0.6]], C.ink);
      at(g, 0, 26, 0, 1, () => { N.ruff.draw(g, C.pale, C.ink); N.ruffLn.fill(g, C.ink); at(g, 0, 40, 0, 1, () => { N.cuff.draw(g, C.deep, C.ink); N.cuff.within(g, () => N.cuffSh.fill(g, C.ink)); for (const x of [6, 30]) { dot(g, x, 6, 7, 7, C.ink); dot(g, x, 6, 5, 5, C.pale); } }); });
    });
    if (p.fat > 0.05) { if (!held) fruit(); if (dark) worm(g, t, T, s, hx, hy, r); }
  }
  /* everything near it has started to lean in */
  function weight(g, t, x, y, r, k) {
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, u = (t * 1.5 + i * 0.37) % 1, d = r + 12 + (1 - u) * 60, c = Math.cos(a), q = Math.sin(a), l = 22 * k * Math.sin(u * Math.PI) + 2; line(g, [[x + c * (d + l), y + q * (d + l), 0.4], [x + c * d, y + q * d, 5 * k * Math.sin(u * Math.PI) + 0.4], [x + c * (d - 5), y + q * (d - 5), 0.4]], i % 2 ? C.pale : C.ink); }
  }
  /* he has read the paper, and he has notes. Gravity may do as it likes: he is the right way up, and wears the wig */
  function worm(g, t, T, s, x, y, r) {
    const k = r / 60, bob = Math.sin(T * 3) * 4, yes = Math.sin(T * 2.3) * 0.16;
    at(g, x, y, 0, k, () => {
      for (let i = 0; i <= 8; i++) { const u = i / 8, v = 1 - u, X = v * v * v * -14 - 3 * v * v * u * 40 - 3 * v * u * u * 92 - u * u * u * 74, Y = v * v * v * 8 + 3 * v * v * u * 26 + 3 * v * u * u * 8 + u * u * u * (-26 + bob), R1 = 13.5 - Math.sin(u * 3 + T * 3) * 0.9; dot(g, X, Y, R1 + 3, R1 + 3, C.ink); dot(g, X + 0.8, Y - 0.8, R1, R1, i % 2 ? C.hot : C.pale); if (i % 2) dot(g, X + 5, Y - 5, 2.6, 2.6, C.pale); }
      at(g, -80, -36 + bob, yes, 1.42, () => {
        dot(g, 0, 0, 14.5, 15.5, C.ink); dot(g, 0, 0, 12, 13, C.pale); const lx = clamp((s.look.x - x) / 200, -1, 1) * 2;
        for (const d of [-5, 6]) { dot(g, d, 1, 5.4, 5.8, C.ink); dot(g, d, 1, 4, 4.4, C.pale); dot(g, d + lx, 0, 2.2, 2.2, C.ink); } dot(g, 1, -8, 4.5, 1 + Math.abs(Math.sin(t * 9)) * (0.6 + s.talk * 3), C.ink);
        at(g, 0, 7, 0, 1, () => N.tiny.draw(g), -1);
      }, 1.42);
    });
  }
  /* the hand on the page is a Newton's cradle. it clicks. it does not stop clicking */
  function bossHand(g, t, s) {
    s = leaving(s, t);
    const T = tick(t, s), p = law(s, t), dark = over(s, p), skin = dark ? NEG.skin : C.accent, lift = s.lift, q = corner(98, 0), grip = Math.max(p.press, s.hurt), [a, b] = swing(T, 1.35), up = smooth(0, 1, lift);
    if (lift < 0.985) {
      g.save(); g.translate(q.x - up * 200, q.y - up * 250 + p.sink * 0.4); g.rotate(-0.4 * up); g.scale(0.82, 0.82);
      const ang = [a, 0, 0, b].map((v, i) => (i < 1 ? v * 0.62 : i > 2 ? -v * 0.62 : 0) * (1 - grip) + (i - 1.5) * -0.17 * grip + up * 0.3), root = (i) => [-52 + i * 33, -84 + [6, 0, 1, 8][i]], len = [104, 118, 122, 110];
      const jolt = Math.pow(Math.max(0, Math.cos(T * TAU / 1.35 * 2)), 24) * 2 * (1 - grip);
      if (lift < 0.3) for (let i = 0; i < 4; i++) { const [x, y] = root(i); dot(g, x - Math.sin(ang[i]) * len[i] + 9, y + Math.cos(ang[i]) * len[i] - 8, 15, 18 * (1 - lift * 3), C.ink, ang[i]); }
      tube(g, [[-330, -340, 150], [-206, -268, 128], [-104, -184, 92]], C.ink, { ink: C.deep, w: [2, 6], shade: LEFT, blunt: 0.3 });      // down from an elbow he keeps out of the picture
      at(g, -98, -166, 2.42, 1.02, () => { N.cuff.draw(g, C.deep, C.ink); N.cuff.within(g, () => N.cuffSh.fill(g, C.ink)); for (const x of [6, 32]) { dot(g, x, 6, 7, 7, C.ink); dot(g, x, 6, 5, 5, C.pale); } });
      for (let i = 3; i >= 0; i--) {
        const [x, y] = root(i), n = ang[i], l = len[i] + grip * 6, c = -Math.sin(n), d = Math.cos(n), P = (u, o) => [x + c * l * u + d * o + (i === 1 || i === 2 ? noise1(T * 30, i) * jolt : 0), y + d * l * u - c * o], k = [0, 0.3, 0.44, 0.62, 0.76, 0.93].map((u, j) => [...P(u, 0), [30, 24, 28, 21, 25, 21][j]]);
        tube(g, k, skin, { ink: C.ink, w: [2, 5.6], shade: LEFT, blunt: 1.1, inside: (h, z, M) => { h.fillStyle = C.ink; h.beginPath(); for (let j = 0; j < z.length; j += 2) h.lineTo(z[j][0] + M[j][0] * z[j][2] * (0.16 + 0.12 * (j % 4 ? 1 : 0)), z[j][1] + M[j][1] * z[j][2] * (0.16 + 0.12 * (j % 4 ? 1 : 0))); for (let j = z.length - 1; j >= 0; j--) h.lineTo(z[j][0] + M[j][0] * z[j][2], z[j][1] + M[j][1] * z[j][2]); h.fill(); } });
        for (const u of [0.42, 0.74]) { const m = P(u, 0); line(g, [[m[0] - d * 9, m[1] - c * 9 - 2, 0.6], [m[0], m[1] + 3, 3], [m[0] + d * 7, m[1] + c * 7 - 2, 0.6]], C.ink); }
        const m = P(0.93, 0); at(g, m[0], m[1], n, 1, () => { g.beginPath(); g.moveTo(-7, -7); g.quadraticCurveTo(0, -11, 7, -7); g.lineTo(6, 9); g.quadraticCurveTo(0, 19, -6, 9); g.closePath(); g.fillStyle = C.pale; g.fill(); g.lineWidth = 2.6; g.strokeStyle = C.ink; g.stroke(); });
      }
      N.palm.draw(g, skin, C.ink); N.palm.within(g, () => N.palmSh.fill(g, C.ink)); N.palmLn.fill(g, C.ink);
      at(g, -70, -126, 2.32, 0.96, () => { N.ruff.draw(g, C.pale, C.ink); N.ruffLn.fill(g, C.ink); });
      g.restore();
    }
    if (p.over >= 0.5) { g.save(); g.translate(0, p.sink); flip(g, s.enraged * (1 - p.right), () => arm(g, t, T, s, p)); g.restore(); }
  }

  /* ================================================================ APPLE  (page space)
     It leaves his finger, goes up out of sight, and gravity does the rest: straight down, always.
     A marked column gets one apple, on whatever is on top. Loose squares get one apple too, and it bounces from each to the next.
     Seconds from the start of the attack mood, so the finger and the apple agree. */
  const DROP = { dur: 1.3, leaves: 0.3, gone: 0.4, lands: 0.5, step: 0.17, hold: 0.13 };
  const byColumn = (cells) => { const m = new Map(); for (const c of cells) { const k = Math.round(c.x); if (!m.has(k)) m.set(k, []); m.get(k).push(c); } return [...m.values()].map((v) => v.sort((p, q) => p.y - q.y)); };
  const topOf = (list) => list.find((c) => c.mark) || list[list.length - 1];
  const inkOf = () => (inWorld ? C.ink : INK), gold = () => (inWorld ? C.accent : PAPER);

  function chevron(g, x, y, s, fill, ink) {
    for (const [k, c] of [[4, ink], [0, fill]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - s - k, y - s * 0.55 - k * 0.6); g.lineTo(x, y + s * 0.05 - k * 0.6); g.lineTo(x + s + k, y - s * 0.55 - k * 0.6); g.lineTo(x + s + k, y + s * 0.12); g.lineTo(x, y + s * 0.86 + k * 1.2); g.lineTo(x - s - k, y + s * 0.12); g.closePath(); g.fill(); }
  }
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1, rate = near ? 1.5 : 0.6;
    for (const list of byColumn(a.cells)) {
      const z = list[0].size, top = topOf(list), first = list[0], n = list.length, x = first.x, y0 = first.y - z * 0.5, H = z * n;
      // free body diagram: everything in this column has an arrow on it
      for (const d of [-1, 1]) for (let i = 0; i < n * 2; i++) { const u = ((i / (n * 2)) + t * rate / (n * 2)) % 1, s = 8.5 * (z / 88) * Math.min(1, u * 8, (1 - u) * 8) * (near ? 1.25 : 0.9); if (s > 0.6) chevron(g, x + d * z * 0.41, y0 + 6 + u * (H - 12), s, near && i % 3 === Math.floor(t * 9) % 3 ? C.pale : C.accent, C.ink); }
      // the ring says who. it closes in as the turn runs out
      const beat = 0.5 + 0.5 * Math.sin(t * (near ? 8 : 3)), r = z * (near ? 0.36 : 0.4) + beat * z * 0.035;
      for (const [w, c] of [[near ? 9 : 6, C.ink], [near ? 4.4 : 2.4, C.hot]]) { g.strokeStyle = c; g.lineWidth = w; for (let i = 0; i < 4; i++) { const q = t * (near ? 1.4 : 0.5) + i * TAU / 4; g.beginPath(); g.arc(top.x, top.y, r, q, q + 1.05); g.stroke(); } }
      // and there it is
      const s = z * (near ? 0.3 : 0.2), ay = y0 - s * 0.55 + Math.sin(t * 3) * 2, jx = near ? noise1(t * 26, 3) * 2.4 : 0;
      for (let i = 0; i < 3; i++) line(g, [[x + (i - 1) * s * 0.8, ay - s * 2.3 - (i === 1 ? 8 : 0), 0.4], [x + (i - 1) * s * 0.8, ay - s * 1.6, 3], [x + (i - 1) * s * 0.8, ay - s * 1.25, 0.4]], C.ink);
      apple(g, x + jx, ay, s, Math.sin(t * 2.2) * 0.14, { bitten: N && N.neg });
    }
  }
  const attack = {
    dur: DROP.dur, hit: (DROP.lands + 0.02) / DROP.dur,
    draw(g, p, a) {
      if (!a.cells.length) return;
      const bitten = !!(N && N.neg), t = p * DROP.dur, groups = byColumn(a.cells), column = groups.length === 1 && groups[0].length > 1, stops = column ? [topOf(groups[0])] : a.cells.slice().sort((x, y) => x.y - y.y), n = stops.length;
      const last = DROP.lands + DROP.step * (n - 1), end = last + DROP.hold, z = stops[0].size, R0 = z * 0.5, sky = -Stage.view.pageH / 2 - 460, boil = Math.floor(t * 24);
      if (t < DROP.leaves) return;                                   // it is still on his finger
      const from = N && N.at ? N.at : { x: 170, y: -300, r: 60 }, q = Stage.sceneToScreen(from.x, from.y), f = Stage.screenToPage(q.x, q.y), rf = from.r * Stage.view.s / Stage.view.p;
      if (t < DROP.gone) {                                           // up and out, spinning
        const k = (t - DROP.leaves) / (DROP.gone - DROP.leaves), y = lerp(f.y, sky, k * k); for (const d of [-0.6, 0, 0.6]) line(g, [[f.x + d * rf, y + rf * 3.6, 0.5], [f.x + d * rf, y + rf * 2, 8], [f.x + d * rf, y + rf, 0.6]], C.ink); apple(g, f.x, y, rf * (1 - 0.2 * k), k * 5, { bitten, sq: -1.4 });
      }
      if (t < DROP.lands) {                                          // the shadow arrives first
        const k = clamp((t - DROP.leaves) / (DROP.lands - DROP.leaves)), c = stops[0], r = z * lerp(1.5, 0.52, k); g.strokeStyle = C.ink; g.lineWidth = lerp(2, 15, k * k); g.beginPath(); g.arc(c.x, c.y, r, 0, TAU); g.stroke(); g.strokeStyle = C.hot; g.lineWidth = lerp(1, 6, k * k); g.stroke();
        if (t >= DROP.gone) {                                        // the whole height of the phone in six frames
          const u = (t - DROP.gone) / (DROP.lands - DROP.gone), y = lerp(sky, c.y - z * 0.1, u * u);
          for (let i = 0; i < 5; i++) { const o = (i - 2) * z * 0.21, l = z * (3.6 - Math.abs(i - 2) * 0.8); line(g, [[c.x + o, y - l * 1.5, 0.6], [c.x + o, y - l * 0.6, z * 0.12], [c.x + o, y - z * 0.2, 1]], i % 2 ? C.hot : C.ink); }
          apple(g, c.x, y, R0 * 1.2, 0.1, { bitten, sq: -2.2 });
        }
        return;
      }
      if (!Stage.calm) { const i = Math.min(n - 1, Math.floor((t - DROP.lands) / DROP.step)), u = t - DROP.lands - i * DROP.step; if (u < 0.13) focus(g, stops[i], z, u / 0.13, a.seed + i * 7 + boil); }
      stops.forEach((c, i) => {
        const u = t - DROP.lands - i * DROP.step; if (u < 0) return;
        const pop = u < 0.05 ? lerp(0.6, 1.2, u / 0.05) : lerp(1.2, 1, clamp((u - 0.05) / 0.12)), die = clamp((t - DROP.dur + 0.2) / 0.2), sd = a.seed * 13 + i * 97, k = pop * (1 - die * die);
        crater(g, c, z, k, sd, clamp(u / 0.09) * (1 - die));
        if (column) for (const o of groups[0]) if (o !== c) { const v = u - 0.03 - Math.abs(o.y - c.y) / z * 0.045; if (v > 0) dent(g, o, sd + o.r * 7, clamp(v / 0.06) * (1 - clamp((v - 0.35) / 0.3))); }      // everything it is standing on feels it
        juice(g, c, z, u, sd);
      });
      const w = Math.min(n - 1, Math.floor((t - DROP.lands) / DROP.step)), u = t - DROP.lands - w * DROP.step, c = stops[w], next = stops[w + 1];
      if (next) {                                                    // bounce
        const k = u / DROP.step; if (k < 0.3) return apple(g, c.x, c.y + z * 0.1, R0 * 1.12, 0.1, { bitten, sq: 3 });
        const v = (k - 0.3) / 0.7; return apple(g, lerp(c.x, next.x, v), lerp(c.y, next.y, v) - Math.sin(v * Math.PI) * z * 1.1, R0 * 1.1, v * 6, { bitten, sq: -0.8 });
      }
      const out = clamp((t - end) / 0.3);
      if (u < 0.07) apple(g, c.x, c.y + z * 0.12, R0 * 1.2, 0.08, { bitten, sq: 3.4 });
      else if (out < 1) { const v = u - 0.07, hop = Math.max(0, Math.sin(Math.min(v, 0.22) / 0.22 * Math.PI)) * z * 0.34; apple(g, c.x + (boil % 2 ? 1 : -1) * (v < 0.1 ? 2 : 0), c.y - hop, R0 * 1.06 * (1 - out * out * 0.98), -0.12 + out * 4, { bitten, sq: hop > 1 ? -0.6 : 0.8 }); }
      const card = clamp((t - DROP.lands - 0.12) / 0.1) * (1 - clamp((t - DROP.dur + 0.14) / 0.12)), side = c.x > 60 ? -1 : 1;
      if (card > 0.02) at(g, c.x + side * z * 0.78, c.y - z * 0.34 + (1 - outBack(card)) * z * 0.7, side * 0.14, outBack(card) * z / 88, () => {      // peer review
        g.fillStyle = C.ink; g.fillRect(-4, 10, 9, 50); g.fillRect(-31, -25, 62, 45); g.fillStyle = C.pale; g.fillRect(-27, -21, 54, 37); write(g, '9.8', 0, -1, 30, C.hot, 0, 'Display');
      });
    },
  };
  /* the page flinches: every line on it points at the place where it hurt */
  function focus(g, c, z, u, sd) {
    const Q = rnd(sd), h = Stage.view.pageH / 2; g.save(); g.beginPath(); g.moveTo(-70, -h); g.lineTo(199, -h); g.lineTo(199, h); g.lineTo(-199, h); g.lineTo(-199, -h + 62); g.lineTo(-76, -h + 58); g.closePath(); g.clip();       // it leaves the corner to his hand
    g.fillStyle = C.ink; g.beginPath();
    for (let i = 0; i < 34; i++) { const b = (i + Q.range(-0.3, 0.3)) / 34 * TAU, r = z * (1.02 + 0.9 * u + Q() * 0.55), w = Q.range(0.02, 0.085) * (1 - u * 0.7), X = (q, d) => g.lineTo(c.x + Math.cos(b + q) * d, c.y + Math.sin(b + q) * d); g.moveTo(c.x + Math.cos(b) * r, c.y + Math.sin(b) * r); X(w, 640); X(-w, 640); g.closePath(); }
    g.fill(); g.restore();
  }
  function crater(g, c, z, k, sd, open) {
    if (k < 0.02) return;
    for (let j = 0; j < 8; j++) { const b = j / 8 * TAU + F.hash(sd + j) * 0.5, l = z * (0.95 + F.hash(sd + j * 3) * 0.32) * open; crack(g, c.x, c.y, b, l, z * 0.06 * open, C.ink, sd + j); }
    jag(g, c.x, c.y + z * 0.06, z * 0.62 * k, 13, 0.76, C.ink, sd); jag(g, c.x, c.y + z * 0.04, z * 0.52 * k, 13, 0.8, C.hot, sd); jag(g, c.x, c.y + z * 0.06, z * 0.42 * k, 13, 0.8, C.ink, sd);
  }
  function jag(g, x, y, r, n, dip, color, sd) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const b = (i + 0.4 * F.hash(i * 5 + sd)) / (n * 2) * TAU, q = i % 2 ? r * dip : r * (1 + 0.2 * F.hash(i * 11 + sd)); g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q * 0.94); } g.closePath(); g.fillStyle = color; g.fill(); }
  function crack(g, x, y, b, l, w, color, sd) {
    const c = Math.cos(b), d = Math.sin(b), P = [0, 0.3, 0.52, 0.78, 1].map((u, i) => [u * l, i && i < 4 ? F.hash(sd * 5 + i) * l * 0.13 : 0, w * (1 - u)]);
    g.beginPath(); for (const q of P) g.lineTo(x + c * q[0] - d * (q[1] + q[2]), y + d * q[0] + c * (q[1] + q[2])); for (const q of P.reverse()) g.lineTo(x + c * q[0] - d * (q[1] - q[2]), y + d * q[0] + c * (q[1] - q[2])); g.fillStyle = color; g.fill();
  }
  /* the squares under it: corners knocked loose, nothing drawn over the mark itself */
  function dent(g, c, sd, k) {
    if (k <= 0.02) return; const s = c.size * 0.45;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) crack(g, c.x + u * s, c.y + v * s, Math.atan2(-v, -u) + F.hash(sd + u + v * 3) * 0.4, s * 0.62 * k, 4.4 * k, C.ink, sd + u * 3 + v);
    line(g, [[c.x - s * 0.8, c.y + s * 0.98, 0.6], [c.x, c.y + s * 0.9 + 5 * k, 5 * k], [c.x + s * 0.8, c.y + s * 0.98, 0.6]], C.hot);
  }
  function juice(g, c, z, u, sd) {
    const Q = rnd(sd + 1);
    for (let i = 0; i < 18; i++) {
      const b = -Math.PI * Q(), v = Q.range(200, 520) * z / 88, life = Q.range(0.3, 0.66), r = Q.range(3.5, 9) * (1 - u / life) * z / 88, x = c.x + Math.cos(b) * v * u, y = c.y + Math.sin(b) * v * u + 900 * u * u; if (r <= 0.6) continue;
      F.drop(g, x, y, r, Math.atan2(Math.sin(b) * v + 1800 * u, Math.cos(b) * v), [C.hot, C.pale, C.hot, C.accent][i % 4], C.ink);
    }
    if (u < 0.24) for (const d of [-1, 1]) { const k = u / 0.24; line(g, [[c.x + d * z * (0.5 + k * 0.4), c.y + z * 0.4, 0.6], [c.x + d * z * (0.72 + k * 0.55), c.y + z * (0.36 - k * 0.16), 11 * (1 - k)], [c.x + d * z * (0.9 + k * 0.9), c.y + z * 0.2, 0.6]], C.ink); }
  }
  /* the rule, the way he would draw it: a floor, and a plumb bob on every line. they swing with him, and stop when he stops */
  function twist(g, t, a) {
    if (a.x0 === undefined) return;
    const z = a.size, ink = inkOf(), x1 = a.x0 + z * a.cols, y1 = a.y0 + z * a.rows, beat = clock || t;
    g.fillStyle = ink; g.beginPath(); for (let x = a.x0 - 4; x < x1; x += 11) { g.moveTo(x, y1 + 12); g.lineTo(x + 8, y1 + 4); g.lineTo(x + 10.4, y1 + 4); g.lineTo(x + 2.4, y1 + 12); } g.fill(); line(g, [[a.x0 - 6, y1 + 3.4, 1.6], [(a.x0 + x1) / 2, y1 + 3, 3.2], [x1 + 4, y1 + 3.6, 1.4]], ink);
    for (let i = 1; i < a.cols; i++) {                              // they hang on the lines between the squares, never in them
      const x = a.x0 + z * i, w = Math.sin(beat * 1.9 + i * 0.5) * 0.2, l = 24, bx = x + Math.sin(w) * l, by = a.y0 - 15 + Math.cos(w) * l;
      line(g, [[x, a.y0 - 17, 1.6], [bx, by, 1.6]], ink); at(g, bx, by, -w, 1, () => { g.fillStyle = ink; g.beginPath(); g.moveTo(-6.4, -3); g.lineTo(6.4, -3); g.lineTo(0, 13); g.fill(); g.fillStyle = inWorld ? C.hot : PAPER; g.beginPath(); g.moveTo(-2.6, -0.6); g.lineTo(3, -0.6); g.lineTo(0, 7); g.fill(); });
    }
  }

  /* ================================================================ */
  function build() {
    L = {}; wet.k.fill(0); wet.t = -1; wet.on = -1; buildApple(); buildLab(); buildNewt(); buildOrchard(); buildNewton(); buildFront();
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
  BT.Scenes.physics = {
    palette: C, build, free,
    classroom, student, studentHand,
    world, boss, bossHand,
    telegraph, attack, twist, morphBeat,
  };
})(window.BT = window.BT || {});

/* BLEEDTHROUGH: Astronomy. Luna at the telescope, and The Event Horizon, which has no face and very good manners.

   The parts, in order:
     ROOM      a dark room, one enormous moon, and constellations that somebody is still naming
     LUNA      poses, then parts, then draw. her face goes through the phases of the moon
     SPACE     the world: everything in it is on its way to the same place
     HORIZON   poses, then parts, then draw
     PULL      telegraph, orbit marks and attack, in page space
   The echo: her telescope points straight at you, so what you see of it is a way down in a bright ring. That is
   what comes through. The two buns are the moons it looks with, and the stars of the hoodie are on its arms. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outCubic, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, bristles } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, combed, track, lay, corner, hash } = F, Stage = BT.Stage;

  const C = { ink: '#07060f', deep: '#5a2fd0', hot: '#ff3fa0', accent: '#ffe28a', pale: '#dff3ff' };
  const PALE = { fill: PAPER, ink: INK, nail: INK, hi: PAPER };
  const LIT = { fill: C.pale, ink: INK, nail: INK, hi: C.pale };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const mirror = (s) => s.replace(/(^|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');
  const letters = (g, str, x, y, size, turn, color, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const ring = (g, x, y, r, w, color) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.lineWidth = w; g.strokeStyle = color; g.stroke(); };
  /* points for brush(): an arc of radius r from a0 to a1, thickest at `fat` of the way */
  const bow = (r, a0, a1, w, fat = 0.5, squash = 1) => { const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) / 0.24)), o = []; for (let i = 0; i <= n; i++) { const u = i / n, a = lerp(a0, a1, u), k = u < fat ? u / fat : (1 - u) / (1 - fat); o.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * squash).toFixed(1)},${(w * (0.12 + 0.88 * Math.sin(Math.min(1, k) * Math.PI / 2))).toFixed(1)}`); } return o.join(' '); };
  /* a four-pointed star */
  function twinkle(g, x, y, r, color, rot = 0) { g.fillStyle = color; g.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + i / 8 * TAU, q = i % 2 ? r * 0.26 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }

  /* ================================================================ MOVING
     A pose says where everything belongs, WAY says how it gets there: [seconds it waits, how hard it is pulled, how soon it is quiet again (1: no
     overshoot), how far it goes the wrong way first]. Eyes first, then the head, the elbow, the hand, the wrist, and what hangs on something last */
  const WAY = {
    eyes: [0, 44, 0.9, 0], face: [0.03, 30, 0.62, 0], head: [0.035, 19, 0.5, 0.4], body: [0.055, 15, 0.55, 0.3], elbow: [0.015, 20, 0.62, 0.35], hand: [0.05, 18, 0.52, 0.5], wrist: [0.085, 20, 0.36, 0.6],
    fingers: [0.06, 26, 0.64, 0], loose: [0.09, 13, 0.3, 0.3], soft: [0, 17, 1, 0], far: [0, 30, 1, 0], cut: [0.03],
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
      const fresh = m !== mood || mt < was - 1e-4, dt = now ? Math.min(4, fresh ? mt : Math.max(t - last, mt - was)) : 0; if (!now) { now = goal; mood = m; was = mt; last = t; since = 9; for (const k of keys) { off[k] = flat(goal[k]).fill(0); vel[k] = off[k].slice(); free[k] = 1; } return now; }
      if (fresh) { pose.from = mood; hold = now; since = 0; for (const k of keys) free[k] = 0; } mood = m; was = mt; last = t; since += dt; const [fast0, wind, quiet0, own] = tempo[m] || [1, 1, 1], out = {}; pose.mood = m; pose.since = since;
      for (const k of keys) {
        const [wait0, pull, z0, back] = WAY[part[k] || 'head'], mine = own && own[k], fast = fast0 * (mine ? mine[0] : 1), quiet = quiet0 * (mine ? mine[1] : 1), wait = wait0 / fast; if (!pull) { out[k] = since >= wait || !hold ? goal[k] : hold[k]; continue; }
        if (since < wait) { out[k] = hold[k]; continue; }
        const g = flat(goal[k]), x = off[k], v = vel[k], two = g.length === 2, w0 = pull * fast; let step = dt; if (!free[k]) { const h = flat(hold[k]); for (let i = 0; i < g.length; i++) { x[i] = h[i] - g[i]; v[i] = x[i] * back * wind * w0; } free[k] = 1; step = since - wait; }
        let q = null; for (let i = 0; i < g.length; i++) { if (x[i] === 0 && v[i] === 0) continue; if (!q || two) q = spring(two ? w0 * (i ? 1.16 : 0.86) : w0, Math.min(1, z0 * quiet), step); const a = x[i], b = v[i]; x[i] = a * q[0] + b * q[1]; v[i] = a * q[2] + b * q[3]; if (Math.abs(x[i]) < 1e-4 && Math.abs(v[i]) < 1e-3) x[i] = v[i] = 0; g[i] += x[i]; }      // sideways and up arrive at different times: a hand moves in an arc
        out[k] = fold(goal[k], g);
      }
      return (now = out);
    }
    pose.since = 9; pose.mood = 'idle'; pose.from = 'idle'; return pose;
  }
  /* something that hangs on something else and is always late: (t, where the other one is) -> where this one is */
  function late(pull, quiet) { let x = null, v = 0, last = 0; const f = (t, to) => { const dt = t - last; last = t; if (x === null || dt < 0 || dt > 0.3) { x = to; v = 0; } else if (dt > 0) { const [a, b, c, d] = spring(pull, quiet, dt), o = x - to; x = to + o * a + v * b; v = o * c + v * d; } return x; }; f.kick = (n) => { v += n; }; return f; }
  const pulse = (u, a, b, c, d) => smooth(a, b, u) * (1 - smooth(c, d, u));       // up between a and b, down between c and d

  let R = null, U = null, S = null, E = null, Q = null, L = null, WAR = false;       // room, Luna, space, the horizon, the pull, layers

  /* ================================================================ COLOUR
     s.flood 0 is ink on paper, 1 is as loud as the place on the other side of the lens. Six things change on the way, the loudest first and her skin last,
     each in one go: a wet front runs out from her face, where you hit her, with a dark rim, and is through in a fifth of a second. Black stays black */
  const WASH = [0.03, 0.2, 0.37, 0.54, 0.71, 0.88], REACH = [[60, 270], [70, 300], [130, 620], [90, 330], [60, 270], [10, 340]], MOONLIT = 0, BRASS = 1, SKY = 2, CLOTH = 3, HAIR = 4, SKIN = 5;
  const wet = { k: [0, 0, 0, 0, 0, 0], t: -1, at: null, on: -1 };
  function seep(g, t, s) {
    const f = s.flood || 0; if (t !== wet.t) {
      const dt = t - wet.t, jump = dt < 0 || dt > 0.3; wet.t = t; wet.on = -1;
      for (let i = 0, open = true; i < 6; i++) { const k = wet.k[i]; if (f < WASH[i]) wet.k[i] = 0; else if (jump) wet.k[i] = 1; else if (open && !(i === SKY && L.loud.dirty)) wet.k[i] = Math.min(1, k + dt / 0.21); if (wet.k[i] > 0 && wet.k[i] < 1) wet.on = i; if (wet.k[i] < 0.6 && f >= WASH[i]) open = false; }      // one after the other, even if one blow was enough for three
    }
    if (wet.on >= 0) wet.at = g.getTransform();
  }
  function front(g, i, pad) {
    const [a, b] = REACH[i], k = wet.k[i], r = lerp(a, b, k * (1.3 - 0.3 * k)) + pad, n = 30; g.beginPath();
    for (let j = 0; j < n * 2; j++) { const q = j / (n * 2) * TAU, z = j % 2 ? 0.9 + 0.05 * F.hash(j * 7 + i) : 1 + 0.13 * F.hash(j * 13 + i * 5); g.lineTo(Math.cos(q) * r * z, -196 + Math.sin(q) * r * z * 0.9); } g.closePath();
  }
  /* paint(colour) in the old colour, in the new one, or half way from one to the other */
  function wash(g, i, old, now, paint) {
    const k = wet.k[i]; if (k <= 0 || k >= 1 || !wet.at) return paint(k >= 1 ? now : old);
    const m = g.getTransform(); paint(old); for (const [pad, c] of [[7, INK], [0, now]]) { g.save(); g.setTransform(wet.at); front(g, i, pad); g.clip(); g.setTransform(m); paint(c); g.restore(); }
  }
  const tint = (i, old, now) => (wet.k[i] >= 0.5 ? now : old);         // for things too small to watch
  const DRY = { rim: PAPER, tube: PAPER, glint: PAPER, leg: PAPER, star: PAPER, edge: PAPER, dot: PAPER, hood: INK, line: PAPER, string: PAPER, hair: PAPER, bun: PAPER, skin: PAPER, night: INK, on: PAPER };
  const WET = { rim: C.hot, tube: C.accent, glint: C.pale, leg: C.accent, star: C.accent, edge: C.hot, dot: C.pale, hood: C.deep, line: C.hot, string: C.accent, hair: C.hot, bun: C.hot, skin: C.pale, night: C.deep, on: C.pale };

  /* ================================================================ ROOM
     The blinds are down and the ceiling is off. Nobody asked the caretaker. */
  const MOON = [-14, -222, 172];
  /* what the stars are doing tonight: a name, dots, and the lines between them, around 0,0 and about 100 across */
  const NIGHTS = [
    { name: ['THE BIG', 'SPORK'], p: [[-34, 46], [-18, 20], [0, -6], [10, -34], [28, -22], [22, 2], [40, -50], [24, -56], [52, -32]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2], [4, 6], [3, 7], [4, 8]] },
    { name: ['CHAIR', '(MINOR)'], p: [[-28, -52], [-22, 0], [24, -6], [-26, 48], [-16, 40], [30, 42], [20, 34]], l: [[0, 1], [1, 2], [1, 3], [1, 4], [2, 5], [2, 6]] },
    { name: ['YOU,', 'LOSING'], p: [[0, -46], [-13, -34], [0, -22], [13, -34], [0, 14], [-28, -20], [30, 6], [-18, 48], [16, 48]], l: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [2, 5], [2, 6], [4, 7], [4, 8]] },
    { name: ['IT IS', 'LOOKING'], p: [[-48, -6], [-28, -22], [-10, -8], [-28, 4], [12, -8], [30, -22], [50, -6], [30, 4]], l: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4]], eyes: 1 },
  ];
  function planetoid(g, x, y, r, kind) {
    const f = form(`${x - r},${y} ${x - r * 0.7},${y - r * 0.7} ${x},${y - r} ${x + r * 0.7},${y - r * 0.7} ${x + r},${y} ${x + r * 0.7},${y + r * 0.7} ${x},${y + r} ${x - r * 0.7},${y + r * 0.7}`, { w: [1.6, 3.4], rough: 0.7 }); f.draw(g, PAPER, INK);
    f.within(g, () => { if (kind) for (const q of [-0.5, -0.06, 0.4]) brush(`${x - r},${y + q * r},${r * 0.16} ${x},${y + q * r + r * 0.14},${r * 0.22} ${x + r},${y + q * r},${r * 0.12}`, { rough: 0.8 }).fill(g, INK); blot(`${x + r * 0.3},${y - r * 1.2}! ${x + r * 0.62},${y - r * 0.2} ${x + r * 0.34},${y + r * 0.6} ${x - r * 0.3},${y + r * 1.1}! ${x + r * 1.3},${y + r * 1.3}! ${x + r * 1.3},${y - r * 1.2}!`, { rough: 0.8 }).fill(g, INK); });
  }
  /* the moon, which has come to see */
  function moonrise(g, c) { at(g, MOON[0], MOON[1], -0.2, 1, () => { R.moon.draw(g, c, INK); R.moon.within(g, () => { R.moonSh.fill(g, INK); R.moonFe.fill(g, INK); }); R.craters.fill(g, INK); }); }
  /* n: null for ink on paper, or the palette: then the slit in the dome is full of evening */
  function paintRoom(g, v, n) {
    const white = n ? C.pale : PAPER, gold = n ? C.accent : PAPER, hot = n ? C.hot : PAPER;
    seed(111000); g.fillStyle = INK; g.fillRect(-500, -520, 1000, 1500);
    if (n) {
      blot('-252,-560! 264,-560! 240,-330 248,-160 284,10! -270,10! -238,-160 -228,-330', { rough: 1.4 }).fill(g, C.deep);
      for (const q of ['-262,-452,10 -120,-438,34 40,-462,42 170,-436,30 268,-452,8', '-250,-300,6 -214,-262,22 -204,-196,26 -224,-120,20 -262,-70,5', '262,-250,6 206,-226,26 176,-160,34 196,-84,28 276,-52,6']) brush(q, { rough: 2.2, dry: 0.14, bristle: 6 }).fill(g, INK);
      for (const q of ['-240,-408,2 -150,-402,9 -60,-416,2', '120,-398,2 186,-394,10 244,-410,2', '-236,-52,2 -212,-88,9 -206,-132,2']) brush(q, { rough: 1.6 }).fill(g, C.hot);
    }
    const Z = rnd(41); for (let i = 0; i < 150; i++) { const x = Z.range(-420, 420), y = Z.range(-450, -20); if (Math.hypot(x - MOON[0], y - MOON[1]) < MOON[2] + 14) continue; dot(g, x, y, 0.9 + 1.5 * Math.pow(Z(), 4), 0.9 + 1.5 * Math.pow(Z(), 4), i % 3 ? white : gold); }
    moonrise(g, gold);
    const lines = (list, color, o) => list.forEach((q) => { const [a, x, y] = q.split('|'); at(g, +x || 0, +y || 0, 0, 1, () => brush(a, o).fill(g, color)); });
    // the slit of the dome, thrown open: two great ribs
    lines(['-250,-520,16 -226,-330,13 -236,-160,15 -268,-6,20', '262,-520,15 238,-330,13 246,-160,15 282,-6,20'], INK, { rough: 1.6 }); lines(['-262,-520,3 -239,-330,3.4 -249,-160,3 -284,-6,4', '275,-520,3 250,-330,3.4 258,-160,3 298,-6,4'], hot, { rough: 1 });
    for (const [x, y] of [[-250, -420], [-243, -330], [-245, -240], [-253, -150], [-268, -70], [262, -420], [255, -330], [256, -240], [264, -150], [282, -70]]) dot(g, x, y, 2.6, 2.6, gold);
    // left wall: a complaint
    at(g, -308, -196, -0.05, 1, () => { form('-42,-66! 42,-68! 40,64! -40,66!', { w: [2, 5], rough: 0.9 }).draw(g, white, INK); if (n) dot(g, 0, -28, 21, 21, C.hot); planetoid(g, 0, -28, 22, 0); brush('-9,-31,3 -8,-29,3.4', { rough: 0.2 }).fill(g, INK); brush('3,-32,3 4,-30,3.4', { rough: 0.2 }).fill(g, INK); brush('-9,-16,1 -2,-20,2.6 5,-16,1', { rough: 0.3 }).fill(g, INK); letters(g, 'MISSING', 0, 14, 18, 0, INK, 'Display'); letters(g, 'answers to', 0, 33, 17, 0, INK); letters(g, '"planet"', 0, 50, 18, 0, INK); });
    // right wall: a coat she hung on a nail in 2019, and the exit, which has given up
    at(g, 314, -236, 0.03, 0.94, () => { form('-46,-22! 46,-24! 44,20! -44,22!', { w: [2, 4], rough: 0.8 }).draw(g, INK, hot); letters(g, 'EXIT', 0, 0, 34, 0, hot, 'Display'); brush('-52,16,3 0,0,7 54,-18,2', { rough: 1, dry: 0.2 }).fill(g, white); letters(g, 'no', 40, 40, 26, -0.1, gold); });
    for (const q of ['318,-196,2 312,-110,5 306,-14,2', '390,-198,2 394,-110,5 400,-14,2', '318,-196,2 352,-199,4 390,-198,2']) brush(q, { rough: 0.8 }).fill(g, gold); dot(g, 380, -96, 5, 5, hot);
    // the desk
    g.fillStyle = INK; g.fillRect(-500, 2, 1000, v.b + 20); brush('-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4', { rough: 1.2 }).fill(g, hot);
    const Y = rnd(19); for (let i = 0; i < 40; i++) { const side = i % 2 ? 1 : -1, y = 14 + Y() * Math.max(60, v.b - 20), x = side * Y.range(225, 420); dot(g, x, y, 1 + 1.4 * Math.pow(Y(), 3), 1 + 1.4 * Math.pow(Y(), 3), white); }
  }
  function buildRoom() {
    seed(110990); const m = MOON[2], round = (r) => Array.from({ length: 20 }, (_, i) => `${(Math.cos(i / 20 * TAU) * r).toFixed(1)},${(Math.sin(i / 20 * TAU) * r).toFixed(1)}`).join(' ');
    R = { moon: form(round(m), { w: [1, 2], rough: 1.6 }), moonSh: blot(`${m * 0.5},${-m * 1.1}! ${m * 0.86},${-m * 0.5} ${m * 0.92},0 ${m * 0.7},${m * 0.62} ${m * 0.1},${m * 1.05}! ${m * 1.2},${m * 1.2}! ${m * 1.2},${-m * 1.1}!`, { rough: 2 }), moonFe: feather(`${m * 0.62},${-m * 0.9} ${m * 0.87},${-m * 0.46} ${m * 0.92},0 ${m * 0.7},${m * 0.62} ${m * 0.2},${m * 0.98}`, { n: 34, len: [14, 44], w: 10, dir: Math.PI + 0.2, flat: 1 }) };
    seed(110995); R.craters = merge(...[[-104, -70, 24], [-134, 6, 15], [-62, -128, 15], [-118, 62, 21], [-24, -150, 9], [96, -92, 20], [-150, -36, 7], [-78, -34, 8]].flatMap(([x, y, r]) => [bow(r, 2.3, 5.3, r * 0.4, 0.5, 0.84), bow(r * 1.25, -0.6, 0.9, r * 0.12, 0.5, 0.84)].map((q) => brush(q.split(' ').map((p) => { const a = p.split(',').map(Number); return `${a[0] + x},${a[1] + y},${a[2]}`; }).join(' '), { rough: 0.5 }))));
    R.away = late(12, 1); L.room = Stage.layer((g, v) => paintRoom(g, v, null)); L.loud = Stage.layer((g, v) => paintRoom(g, v, C));
  }
  function classroom(g, t, s) {
    WAR = false; seep(g, t, s); if (L.loud.dirty && ((s.flood || 0) > 0.02 || (s.mood === 'idle' && s.moodT > 1.2))) L.loud.paint();
    const k0 = wet.k[SKY], white = tint(SKY, PAPER, C.pale), gold = tint(MOONLIT, PAPER, C.accent); if (k0 < 1) lay(g, L.room);
    if (wet.k[MOONLIT] > 0 && k0 < 1) wash(g, MOONLIT, PAPER, C.accent, (c) => moonrise(g, c));
    if (k0 > 0) { g.save(); if (k0 < 1 && wet.at) { front(g, SKY, 0); g.clip(); } lay(g, L.loud); g.restore(); }
    // one drawing at a time, star by star. the last one is not a drawing
    const every = 8.5, u = t % every, S0 = NIGHTS[Math.floor(t / every) % NIGHTS.length], wide = Stage.view.r > 300, x = wide ? 214 : 196, y = -292, k = wide ? 0.9 : 0.8, room = R.away(t, s.morph || ['idle', 'smug', 'windup', 'attack'].includes(s.mood) ? 1 : 0), out = Math.min(clamp((every - u) / 0.5), room > 0.97 ? 1 : room);      // the board is wiped when her hand needs the place
    at(g, x, y, 0.05, k * 1.02, () => {
      const n = S0.l.length; g.strokeStyle = white; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < n; i++) { const d = clamp(u * 3.4 - 0.6 - i * 0.8); if (d <= 0 || out < 1) continue; const [a, b] = S0.l[i], P = S0.p[a], Z = S0.p[b]; g.moveTo(P[0], P[1]); g.lineTo(lerp(P[0], Z[0], d), lerp(P[1], Z[1], d)); } g.stroke();
      S0.p.forEach((q, i) => twinkle(g, q[0], q[1], (6.4 + 2 * Math.sin(t * 3 + i * 2)) * out * clamp(u * 3), gold, 0.2)); if (S0.eyes && u > 4) for (const e of [-29, 31]) { const o = Math.sin(clamp((u - 4) / 0.4) * Math.PI / 2); dot(g, e + clamp((s.look.x - 200) / 300, -1, 1) * 5, -7, 5 * o, 8 * o, gold); }
      if (u > 3.4 && out >= 1) { letters(g, S0.name[0], 4, 70, 19, 0, white); letters(g, S0.name[1], 4, 88, 19, 0, white); }
    });
    // somebody wishes, every now and then
    const q = (t + 3) % 7.3 / 0.6; if (q < 1 && !s.calm) { const a = [-236 + 150 * q, -346 + 60 * q]; line(g, [[a[0], a[1], 5 * (1 - q)], [a[0] - 34, a[1] - 14, 2.6], [a[0] - 84, a[1] - 34, 0.4]], white); twinkle(g, a[0], a[1], 9 * (1 - q * 0.5), gold, q * 3); }
  }

  /* ================================================================ LUNA
     Head space: 0,0 is between her eyes; the head hangs at scene -34,-188.
       phase    how much of her face is lit: 0 new moon, .5 half, 1 full        veil 0..1 the glass takes the light off her from above, as far as the eyes        eye [l, r] 0 shut .. 1.2, slant, iris
       scope    the big end of the telescope: x, y, radius. bind 1 her right eye is on the other end of it
       hand     as in BT.Figure.hand, wrist at scene x, y      lean her hair is being pulled at the glass       peek two crescents in the glass
       float    she has come loose, and goes up      grip, tap: the hand on the page */
  const PEN = { curl: [0.22, 0.4, 0.55, 0.66], spread: 0.3, thumb: -0.35, tuck: 0.4, lean: 0 };
  /* force()(mood seconds, s): how hard the blow was, 0 a scratch .. 1. s.hurt falls by itself, so its top is remembered until the next one */
  function force() { let top = 0, last = 9; return (mt, s) => { if (mt < last) top = 0; last = mt; top = Math.max(top, s.hurt); return clamp((top - 0.35) / 0.6); }; }
  const kidHit = force(), voidHit = force(), held = (f) => 0.34 + 0.16 * f;       // held: how long the hole keeps it in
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
  const leaving = once(1.5);
  const KID = {
    idle: {
      x: 0, y: 0, turn: 0.05, size: 1, phase: 0.56, veil: 0, eye: [0.62, 0.6], slant: [0.1, 0.1], iris: 1, wince: 0, lead: [0, 0, 0], brow: [[0, 0.1], [0, 0.1]], mouth: { w: 17, l: 1, r: -3, top: 2, open: 1, skew: 0.5, tooth: 0, low: 0, grit: 0, tongue: 0, lip: 6 },
      scope: [84, -108, 74], bind: 1, hand: [190, -88], elbow: [238, 4], wrist: -0.74, fingers: PEN, lean: 0, peek: 0, float: 0, bun: 0, sweat: 0, grip: 0, tap: 1, stars: 0,
      shades: 0, seeing: 0, beam: 0, cross: 0, bead: 0,        // shades 0..1 cardboard, one size, do not look directly at it      seeing 0..1 stars      beam 0..1 her lift is here
    },
    /* looks up from it. sees you. goes back to being taller than you, inside */
    smug: (mt, t) => ({
      x: -14, y: -12, turn: -0.17, phase: 0.42, eye: [0.34, 0.3], brow: [[8, -0.25], [15, -0.3]], mouth: { w: 21, l: -5, r: -12, top: 3, open: 2, skew: 0.3, lip: 7 }, bind: 0, scope: [132, -74, 62], hand: [20, -66 + Math.sin(t * 1.1) * 1.5], elbow: [124, 26], wrist: -0.34, fingers: { curl: [0.62, 0.8, 0.92, 1], spread: 0.1, thumb: -0.5, tuck: 0.5, lean: -0.05 }, tap: 0.4,
    }),
    think: (mt, t) => ({
      x: -10, y: -8, turn: 0.1, phase: 0.7, eye: [1, 0.96], slant: [-0.1, -0.1], lead: [0.75, -0.9, 0.95], brow: [[13, -0.2], [11, -0.2]], mouth: { w: 11, l: 2, r: 1, top: 0, open: 1, skew: -0.6, lip: 6 }, bind: 0, scope: [140, -66, 58], hand: [150, -196], elbow: [214, -70], wrist: 0.08, fingers: { curl: [0, 0.75, 0.9, 1], spread: 0.1, thumb: 0.4, tuck: 0.5, lean: 0 }, stars: 1, tap: 2,
    }),
    /* a full moon, and the ring the eyepiece left on it */
    rattled: (mt, t) => ({
      x: -12 + Math.sin(t * 35) * 1.6, y: -22, turn: -0.08, phase: 1, eye: [1.25, 1.28], slant: [-0.3, -0.3], iris: 0.34, brow: [[21, -0.5], [23, -0.5]], mouth: { w: 12, l: 3, r: 3, top: -6, open: 19, tooth: 0, tongue: 0, lip: 6 }, bind: 0, scope: [126 + Math.sin(t * 9) * 8 / (1 + mt), -62, 58], hand: [146, -168 + Math.sin(t * 34) * 2], elbow: [220, -40], wrist: 0.2, fingers: F.hand.open, bun: 1, sweat: 1, grip: 1, tap: 0,
    }),
    /* two new ones, and a small planetary system. she would like it known that she saw them first */
    hurt: (mt, t, s) => { const f = kidHit(mt, s), hold = 0.36 + 0.24 * f, u = Math.max(0, mt - hold), z = 1 - smooth(0, 0.3, u); return {
      x: -14 - 14 * f * z + (u ? Math.sin(u * 5) * 8 : 0), y: 4 + 8 * f * z, turn: (-0.14 - 0.16 * f) * z + (u ? Math.sin(u * 5) * 0.1 : 0), size: 1.02, phase: 1, eye: [1.2, 1.2], brow: [[24, -0.6], [26, -0.6]], mouth: F.mix({ w: 21, l: 9, r: 1, top: -1, open: 11, grit: 1, tooth: 6, low: 5, tongue: 0, skew: -0.6, lip: 6 }, { w: 22 + 4 * f, l: 15, r: 13, top: -9, open: 32 + 12 * f, grit: 0, tooth: 8, low: 6, tongue: 0.9, skew: 0, lip: 6 }, z), seeing: 0.7 + 0.5 * f, bind: 0, scope: [158, -46, 56], hand: [196, -120], elbow: [236, -20], wrist: 0.3, fingers: F.hand.open, bun: 1, grip: 1, tap: 0,
    }; },
    /* she has been saving these for the eclipse */
    dread: (mt, t) => ({
      x: -20, y: -6, turn: -0.05, phase: 1, eye: [1.2, 1.2], iris: 0.3, brow: [[23, -0.5], [25, -0.5]], mouth: { w: 10, l: 5, r: 4, top: -2, open: 9 + Math.sin(t * 31) * 1.4, tooth: 0, lip: 6 }, shades: 1, bind: 0, scope: [150, -40, 54], hand: [112 + Math.sin(t * 35) * 1.4, -128], elbow: [206, -10], wrist: -0.7, fingers: { curl: [0.1, 0.72, 0.86, 0.94], spread: 0.1, thumb: -0.2, tuck: 0.5, lean: 0 }, bun: 1, sweat: 1, grip: 1, tap: 0,
    }),
    /* new moon. every hair on her head leans toward the glass, and the glass opens its eyes */
    windup: (mt, t) => { const k = smooth(0, 0.9, mt); return {
      x: -6, y: 6, turn: 0.13, size: 1.05, phase: 0.86, veil: 1, eye: [0.95, 0.9], slant: [0.5, 0.5], iris: 0.5, brow: [[-4, 0.6], [-4, 0.6]], mouth: { w: 30, l: -8, r: -12, top: 2, open: 9, grit: 1, tooth: 6, skew: 0.2, lip: 6 }, bind: 0, scope: [74, -92, 74 + 12 * k + Math.sin(t * 9) * 1.6 * k], hand: [190, -74], wrist: -0.74, lean: k, peek: k, grip: 1, tap: 0,
    }; },
    attack: (mt) => ({
      x: -20, y: track(mt, [[0, 6], [0.22, -14], [0.32, 14, 1], [1, 0]]), turn: track(mt, [[0, 0.13], [0.22, -0.06], [0.32, 0.18, 1], [1, 0.05]]), size: 1.05, phase: track(mt, [[0.2, 0.86], [0.34, 0.6]]), veil: track(mt, [[0.2, 1], [0.32, 0]]), eye: [1.15, 1.1], slant: [0.5, 0.5], iris: 0.6, brow: [[2, 0.6], [2, 0.6]], mouth: { w: 20, l: 0, r: -4, top: -4, open: track(mt, [[0.2, 6], [0.32, 26, 1], [1, 8]]), tooth: 8, tongue: 0.6, lip: 6 },
      bind: 0, scope: track(mt, [[0, [74, -92, 86]], [0.22, [110, -170, 66]], [0.32, [66, -70, 122], 1], [0.7, [70, -76, 112]], [1.05, [84, -104, 78]]]), hand: track(mt, [[0, [170, -92]], [0.22, [196, -170]], [0.32, [146, -56], 1], [0.76, [146, -56]], [0.94, [216, -74]], [1.08, [172, -100]]]), wrist: -0.7, lean: 1, peek: mt < 0.8 ? 1 : 0, bun: 0.4, grip: 1, tap: 0,
    }),
    /* it has happened twice before, both times during funerals */
    roar: (mt, t) => ({
      x: -8, y: -20 + Math.sin(t * 24) * 3, turn: 0.16 + Math.sin(t * 4) * 0.05, size: 1.04, phase: 0.86, eye: [0, 0], slant: [0, 0], brow: [[11, -0.3], [13, -0.3]], mouth: { w: 30, l: -5, r: -8, top: -6, open: 44 + Math.sin(t * 24) * 6, tooth: 9, tongue: 1, lip: 6 }, bind: 0, scope: [146, -60, 56], hand: [150, -196 + Math.sin(t * 24) * 2], elbow: [216, -50], wrist: 0.1, fingers: F.hand.claw, bun: 0.8, grip: 1, tap: 0,
    }),
    /* your line is on her nose. it is not on any chart */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.15, 0.6], [0.3, 0.5]]); return {
      x: 26 * j - 10, y: 20 * j - 10, turn: 0.24 * j, phase: 1, eye: [1.2, 1.16], slant: [-0.2, -0.2], iris: 0.8, cross: smooth(0.05, 0.16, mt), brow: [[21, -0.5], [5, 0.5]], mouth: { w: 10, l: 4, r: 5, top: 1, open: 1.4, skew: -0.5, tooth: 0, low: 0, grit: 0, tongue: 0, lip: 6 }, bind: 0, scope: [146, -44, 58], hand: [track(mt, [[0.14, 170], [0.42, 76]]), track(mt, [[0.14, -76], [0.42, -80]])], elbow: [196, 6], wrist: -0.62, fingers: { curl: [0.04, 0.78, 0.9, 1], spread: 0.1, thumb: -0.2, tuck: 0.5, lean: 0 }, bun: 1.1 * j, grip: 0.7, tap: 0,
    }; },
    /* oh good, they got her message */
    dying: (mt, t) => ({
      x: Math.sin(t * 1.1) * 5, y: -8, turn: track(mt, [[0, -0.02], [0.2, -0.16], [0.6, -0.14], [1.6, 0.2]]), phase: track(mt, [[0, 0.8], [0.16, 1, 1]]), eye: [1.05, 1.02], slant: [-0.3, -0.3], iris: 0.9, lead: [0.1, -1, smooth(0.04, 0.14, mt)], brow: [[19, -0.5], [20, -0.5]], mouth: { w: track(mt, [[0.1, 9], [0.42, 19]]), l: track(mt, [[0.1, 3], [0.42, -5]]), r: track(mt, [[0.1, 3], [0.42, -7]]), top: track(mt, [[0.1, -4], [0.42, 2]]), open: track(mt, [[0.1, 14], [0.42, 6]]), tooth: 0, lip: 6 }, bind: 0, scope: [150, -46, 56], beam: smooth(0.06, 0.12, mt) * (1 - smooth(1.75, 1.85, mt)),
      hand: [156, -170], elbow: [214, -80], wrist: 0.1 + Math.sin(mt * 11) * 0.32 * smooth(0.36, 0.5, mt), fingers: F.hand.open, bun: 0.4, float: 420 * Math.pow(clamp((mt - 0.46) / 1.25), 1.9), lean: 0, grip: 0, tap: 0,
    }),
  };
  const KIDPART = {
    x: 'head', y: 'head', turn: 'head', size: 'head', phase: 'soft', veil: 'soft', eye: 'eyes', slant: 'eyes', iris: 'eyes', wince: 'eyes', lead: 'eyes', cross: 'eyes', brow: 'face', mouth: 'face', scope: 'body', bind: 'soft', hand: 'hand', elbow: 'elbow', wrist: 'wrist', fingers: 'fingers',
    lean: 'loose', peek: 'soft', float: 'far', bun: 'loose', sweat: 'soft', bead: 'soft', grip: 'soft', tap: 'soft', stars: 'soft', shades: 'far', seeing: 'soft', beam: 'far',
  };
  const KIDTEMPO = { hurt: [3.4, 0, 1.5, { bun: [1.6, 1] }], crossed: [4, 0, 1.5, { bun: [1.4, 1], hand: [1.3, 1.5], elbow: [1.2, 1.4], wrist: [1.6, 2], fingers: [1.6, 1.2] }], dread: [1.8, 0.3, 1.2], rattled: [1.7, 0.3, 1], attack: [2.6, 0, 1.4], dying: [1.8, 0.4, 1.3], roar: [1.2, 1, 1.1], windup: [1.1, 1, 1.1], idle: [0.92, 0.5, 1.15] };
  /* s.load: something is lying on the page and she did not predict it. first she looks at it, then the smile goes stiff and her face turns full, then she leans away and holds on to the telescope */
  function worry(p, n, t) {
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.55) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.54 + 0.2 * b, 0.66 + 0.2 * b), c * 0.92), j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.3, wide = Math.max(b * 0.7, c);
    return { ...p, x: lerp(p.x, -34 + j * 0.5, c), y: p.y + 5 * peek * (1 - c) - 6 * c, turn: lerp(p.turn, -0.2, c), size: p.size * (1 - 0.04 * c), phase: lerp(p.phase, 1, Math.max(b * 0.4, c)), eye: [lerp(p.eye[0], 1.2, wide), lerp(p.eye[1], 1.2, wide)], slant: F.mix(p.slant, [-0.3, -0.3], wide), iris: lerp(p.iris, 0.42, Math.max(b * 0.5, c)), lead: F.mix(p.lead, [0.1, 1, 1], peek), brow: F.mix(p.brow, [[18, -0.45], [20, -0.45]], b),
      mouth: F.mix(p.mouth, { w: 23, l: 3 * c - 1, r: 5 * c - 3, top: 1, open: 9, skew: -0.2, tooth: 6, low: 5, grit: 1, tongue: 0, lip: 6 }, b), bead: b, bind: p.bind * (1 - smooth(0.1, 0.5, c)), scope: F.mix(p.scope, [78, -66, 68], c), hand: F.mix(p.hand, [150 + j, -84], c), elbow: F.mix(p.elbow, [226, 6], c), wrist: lerp(p.wrist, -0.95, c), fingers: F.mix(p.fingers, { curl: [0.52, 0.6, 0.68, 0.76], spread: 0.55, thumb: -0.4, tuck: 0.3, lean: 0 }, c), stars: p.stars * (1 - c), bun: Math.max(p.bun, 0.5 * c), grip: Math.max(p.grip, 0.4 * b + 0.6 * c), tap: p.tap * (1 - c) };
  }
  /* every other time it is not the telescope that looks back: she has been up since the last eclipse. the head sinks, and then it has not been sinking at all */
  function nod(p, t) {
    const u = (t + 11.6) % 18.8, k = u < 3.1 ? smooth(0.2, 2.6, u) * (1 - smooth(2.92, 3.02, u)) : 0, w = pulse(u, 2.94, 3.02, 3.5, 4.1); if (k < 0.01 && w < 0.01) return p;
    return { ...p, y: p.y + 13 * k - 9 * w, turn: p.turn + 0.07 * k - 0.05 * w, eye: [lerp(lerp(p.eye[0], 0.02, smooth(0.1, 0.8, k)), 1.2, w), p.eye[1]], iris: lerp(p.iris, 0.5, w), brow: F.mix(p.brow, [[20, -0.4], [20, -0.4]], w), mouth: F.mix(p.mouth, { ...p.mouth, w: 11, l: 3, r: 2, open: 5 }, Math.max(k, w)), tap: p.tap * (1 - k), bun: Math.max(p.bun, 0.7 * w) };
  }
  function kid(s, t) { const p = U.pose(s, t), idle = s.mood === 'idle' && !s.morph, n = U.nerve(t, idle || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0); return worry(idle && n < 0.1 && !s.calm ? nod(p, t) : p, n, t); }

  function buildLuna() {
    seed(110100); U = { pose: mover(KID.idle, KID, KIDPART, KIDTEMPO), look: F.gaze(240), nerve: late(7, 1), sprites: [] };
    // long, straight, and cut with a ruler
    U.back = blot('-84,-70 -106,-30 -114,24 -120,90 -132,168 -140,250! -98,244 -88,256! -60,246 0,250 60,246 86,256! 98,244 134,250! 126,168 116,90 110,24 102,-30 80,-70 44,-98 0,-106 -46,-98', { rough: 1, step: 7 });
    U.backLn = merge(...['-108,20,5 -116,90,15 -126,190,8|6', '106,20,5 112,90,13 122,190,8|5', '-92,60,4 -98,130,10 -104,220,6|4', '92,70,4 96,140,10 104,226,6|4'].map((q) => { const [a, n] = q.split('|'); return bristles(a, { n: +n, w: 1.9 }); }));
    U.face = form('-70,-46 -80,-8 -78,30 -62,64 -34,88 -4,96 26,88 56,64 72,30 76,-8 68,-46 0,-84', { w: [1.4, 3.6], shade: 0.5 });
    // the edge of the shadow on her face. it is moved, never redrawn
    U.dark = blot('-10,-130! 8,-70 15,0 8,66 -12,124! 260,130! 260,-130!', { rough: 1, step: 5 }); U.darkFe = feather('-4,-104 9,-64 15,0 8,62 -6,106', { n: 22, len: [7, 22], w: 5, dir: Math.PI, flat: 1 });
    U.craters = merge(...[[-56, 30, 5], [-44, 42, 3.4], [-60, 46, 2.6]].map(([x, y, r]) => { const b = bow(r, 0, 6.2, 1.5, 0.5); return brush(b.split(' ').map((q) => { const a = q.split(',').map(Number); return `${a[0] + x},${a[1] + y},${a[2]}`; }).join(' '), { rough: 0.15, step: 2 }); }));
    U.fringe = blot('-96,58! -74,62! -72,20 -70,-20! -60,-18 -54,-29! -48,-19 -34,-17 -28,-29! -20,-17 -6,-16 0,-29! 8,-16 22,-17 28,-29! 34,-18 48,-19 54,-30! 60,-19 70,-20! 72,20 74,64! 97,60! 104,10 98,-46 74,-86 30,-106 -30,-106 -76,-86 -100,-46 -104,10', { rough: 0.7 });
    U.shine = merge(...['-66,-62,5 -40,-78,14 -8,-84,7|7', '14,-86,5 44,-78,12 70,-58,6|6', '-90,-20,4 -92,10,9 -86,40,5|4', '88,-20,4 91,10,9 85,42,5|4'].map((q) => { const [a, n] = q.split('|'); return bristles(a, { n: +n, w: 1.9 }); })); U.part = brush('-2,-108,1 -1,-70,2.4 0,-34,.6', { rough: 0.3 });
    U.bun = [blot('-44,0 -36,-28 -8,-44 24,-38 43,-12 40,20 16,42 -18,40 -38,22', { rough: 1 }), merge(brush('-28,14,.6 -32,-12,4.6 -8,-30,5 20,-20,4 22,8,3.4 0,20,3 -12,4,2 0,-8,.8', { rough: 0.4 }), brush('30,18,.6 14,32,3.4 -12,32,.6', { rough: 0.3 })), all(['-38,-20,2.2 -54,-34,1.6 -58,-50,.4', '30,-30,2 46,-44,1.6 58,-44,.4', '36,20,2 52,30,1.4 56,44,.4'], brush, { rough: 0.2 })];
    U.nose = merge(brush('4,10,.6 11,26,3 9,36,3.4 0,38,1', { rough: 0.3 }), brush('-8,37,.6 -4,40,2.4 1,39,.6', { rough: 0.2 }));
    // hoodie
    U.body = blot('-70,-94! -124,-78 -170,-46 -196,4 -206,70! 206,70! 190,2 162,-48 116,-80 66,-94! 0,-70', { rough: 1.2 }); U.hood = form('-78,-88! -100,-104 -92,-74 -56,-46 -4,-34 50,-46 86,-74 94,-104 74,-88! 40,-68 0,-60 -44,-68', { w: [2, 2.6], rough: 0.8, shade: 1.6 }); U.hoodLn = all(['-84,-84,.6 -50,-60,3 -4,-50,.6', '78,-84,.6 46,-60,3 10,-50,.6'], brush, { rough: 0.4 });
    U.strings = [[-34, -46], [30, -46]];
    U.pattern = [[-142, -34, 13], [-104, -52, 5], [-116, -8, 7], [-164, 10, 6], [-70, -26, 8], [-86, 14, 12], [-34, 6, 6], [96, -56, 6], [128, -26, 12], [84, -16, 7], [158, 8, 8], [112, 16, 6], [50, 8, 11], [10, -18, 5], [-10, 26, 8]];
    U.eyebag = 0;
  }
  /* half shut, on principle. e: x, y, f 1 left / -1 right, open, slant, iris, look, wince, glow. dark: drawn white on ink */
  function moonEye(g, e) {
    const PAPER = e.on, { x, y, f, open } = e, on = e.dark ? PAPER : INK, W = 25;
    at(g, x, y, 0, f, () => {
      if (e.wince > 0.5) { line(g, [[-25, -12, 1.6], [-2, -2, 7.4], [18, 4, 8.6, 1], [0, 8, 6.6], [-23, 17, 1.4]], on); return; }
      if (open < 0.08) { line(g, [[-W - 6, -2, 1], [-W, 3, 4], [-6, 9, 6.4], [W - 2, 4, 1.2]], on); for (const [a, b] of [[-26, 5], [-17, 9], [-7, 11]]) line(g, [[a, b, 3], [a - 6, b + 8, 0.5]], on); return; }
      const top = -4 - 15 * open, a = e.slant * 7, lid = () => { g.moveTo(-W, 1); g.bezierCurveTo(-W * 0.6, top - 3 - a * 0.4, W * 0.42, top - 1 + a, W, 6); }, path = () => { g.beginPath(); lid(); g.bezierCurveTo(W * 0.5, 17, -W * 0.52, 18, -W, 1); g.closePath(); };
      path(); g.fillStyle = e.glow || PAPER; g.fill(); g.save(); path(); g.clip();
      const r = 13.6 * e.iris, px = e.look.x * 11 * f, py = e.look.y * 7 + 1; dot(g, px, py, r, r * 1.1, INK); if (r > 5.5) { twinkle(g, px - 4 * f, py - 4.4, 6.4 * e.iris, PAPER, 0.1); dot(g, px + 5 * f, py + 5.6, 1.7, 1.7, PAPER); } else twinkle(g, px, py, 3, PAPER, 0); g.restore();
      g.beginPath(); path(); g.lineWidth = 2; g.strokeStyle = on; g.stroke(); g.beginPath(); lid(); g.lineWidth = 7; g.lineCap = 'butt'; g.strokeStyle = on; g.stroke();
      line(g, [[-W + 4, -2, 7], [-W - 8, -9, 4.4], [-W - 19, -19, 0.6]], on); line(g, [[-W + 2, 4, 5], [-W - 9, 1, 3], [-W - 18, -5, 0.5]], on);       // drawn on with a marker, every morning, in the dark
      line(g, [[-W * 0.7, top - 8 - a * 0.3, 0.5], [0, top - 11 + a * 0.4, 2.2], [W * 0.7, top - 1 + a, 0.5]], on); line(g, [[-13, 21, 0.4], [2, 24, 2], [15, 20, 0.4]], on);
    }, 1);
  }
  const wools = (seedy, k = DRY) => (c, z, n) => { for (let i = 2; i < z.length - 1; i += 3) { const u = hash(i * 13 + seedy) * 0.34, x = z[i][0] + n[i][0] * z[i][2] * u, y = z[i][1] + n[i][1] * z[i][2] * u; if ((i + seedy) % 2) twinkle(c, x, y, 5 + 3.4 * hash(i * 5 + seedy), k.star, i); else dot(c, x, y, 1.9, 1.9, k.dot); } };
  function student(g, t, s) {
    const p = kid(s, t), calm = s.calm ? 0 : 1, blow = s.hurt * s.hurt, lit = clamp((s.morph || 0) * 6), hush = s.mood === 'idle' && !s.morph ? F.beat(t, 18.8, 3.6, 0.4, 0.1, 2.2) * calm * (1 - Math.min(1, p.bead * 2)) : 0;       // now and then the telescope looks back
    const breath = Math.sin(t * 1.1), hx = -34 + p.x + Math.sin(t * 0.47) * 4 * (1 - hush), hy = -188 + p.y - breath * 2 - s.beat * 2 + 8 * blow, size = 1.04 * p.size * (1 - blow * 0.05), pull = Math.max(p.lean, hush, lit), glass = Math.max(p.peek, hush, lit), white = tint(SKIN, PAPER, C.pale), gold = tint(MOONLIT, PAPER, C.accent);
    const sc = [lerp(p.scope[0], 60, lit) + Math.sin(t * 0.6) * 2.4, lerp(p.scope[1], -96, lit) + breath, p.scope[2] * (1 + 0.1 * hush + 0.12 * lit)];
    if (p.beam > 0.02) saucer(g, t, p.beam, tint(MOONLIT, PAPER, C.accent));
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, -p.float);
    // ---- everything that hangs is being asked to come closer
    const T = p.turn * (1 - lit * 0.4) + Math.sin(t * 0.53) * 0.014, cT = Math.cos(T), sT = Math.sin(T), gx = ((sc[0] - hx) * cT + (sc[1] - hy) * sT) / size, gy = (-(sc[0] - hx) * sT + (sc[1] - hy) * cT) / size;
    const flow = (x, y, o) => { const d = clamp((y - 10) / 200), k = pull * clamp(d * 1.3) * 0.42; o[0] = lerp(x, gx, k) + Math.sin(t * 1.1 + y * 0.016) * 5 * d * (1 - pull * 0.6) + p.float * 0.02 * d; o[1] = lerp(y, gy, k * 0.7) - p.float * 0.16 * d; };
    const head = (fn) => at(g, hx, hy, T, size, fn);
    head(() => {
      for (const d of [-1, 1]) at(g, d * 76 - 2 + d * p.bun * 8, -107 + Math.sin(t * 1.7 + d) * 1.6 * (1 + p.bun * 2) - p.bun * 8, d * 0.2 + Math.sin(t * 1.3 + d) * 0.05 + p.bun * d * 0.3, 1.04 + pull * 0.04, () => { U.bun[2].fill(g, INK); U.bun[0].fill(g, INK); wash(g, HAIR, DRY, WET, (k) => { U.bun[1].fill(g, k.bun); twinkle(g, -d * 24, 24, 13, k.star, 0.2); }); });
      U.back.fill(g, INK, flow); wash(g, HAIR, DRY, WET, (k) => U.backLn.fill(g, k.hair, flow));
    });
    // ---- body
    at(g, 0, breath * -1.6, 0, 1, () => wash(g, CLOTH, DRY, WET, (k) => {
      tube(g, [[112, -52, 70], [170, -14, 74], [p.elbow[0], p.elbow[1] + 34, 66]], INK, { w: [1.6, 2.2], ink: k.edge, inside: wools(3, k) }); U.body.fill(g, INK); for (const [x, y, r] of U.pattern) r > 6.5 ? twinkle(g, x, y, r, k.star, x) : dot(g, x, y, r * 0.3, r * 0.3, k.dot);
      U.hood.draw(g, k.hood, k.line); U.hoodLn.fill(g, k.line);
      U.strings.forEach(([x, y], i) => { const w = Math.sin(t * 1.4 + i) * 3, ex = lerp(x + w, sc[0], pull * 0.34), ey = lerp(y + 50, sc[1], pull * 0.34) - p.float * 0.08; line(g, [[x, y, 3.4], [lerp(x, ex, 0.5) + w * 0.4, lerp(y, ey, 0.55), 3], [ex, ey, 2.6]], k.string); dot(g, ex, ey + 4, 6, 6, k.string); if (i) { g.lineWidth = 2; g.strokeStyle = k.string; g.beginPath(); g.ellipse(ex, ey + 4, 11, 3.4, -0.3, 0, TAU); g.stroke(); } else dot(g, ex + 2.6, ey + 3, 4.6, 4.6, INK); });
    }));
    // ---- head
    const seen = U.look(s, t, hx, hy);
    head(() => {
      const drop = Math.max(0, p.mouth.open + s.talk * 6 - 8) * 0.8, jaw = (x, y, o) => { const k = smooth(44, 94, y); o[0] = x; o[1] = y + drop * k; }, day = lerp(-104, 98, p.phase), veil = lerp(-92, 27, Math.max(p.veil, lit, hush * 0.9)), night = (x, y) => x > day + 14 || y < veil - 12;
      const m = { ...p.mouth }; m.open += s.talk * 10 * Math.abs(Math.sin(t * 11)); if (hush) { m.w += 9 * hush; m.l -= 7 * hush; m.r -= 7 * hush; }
      wash(g, SKIN, DRY, WET, (k) => { const PAPER = k.on;
      U.face.draw(g, k.skin, INK, jaw); U.face.within(g, () => { U.craters.fill(g, INK); at(g, day, 0, 0, 1, () => { U.dark.fill(g, k.night); U.darkFe.fill(g, k.night); }, 1); if (veil > -86) at(g, 0, veil, -1.68, 1, () => { U.dark.fill(g, k.night); U.darkFe.fill(g, k.night); }); }, jaw);
      const look = { x: lerp(lerp(seen.x, p.lead[0], p.lead[2]), 0.2, lit) * (1 - hush), y: lerp(lerp(seen.y, p.lead[1], p.lead[2]), 0.1, Math.max(lit, hush)) }, shut = lit || hush > 0.05 || p.cross > 0.02 || p.seeing || s.mood === 'dying' ? 0 : Math.max(F.blink(t, 5.2), blow > 0.5 ? 1 : 0), glow = lit > 0.3 ? s.glow || PAPER : null;
      [[-37, 4, 1], [37, 4, -1]].forEach(([x, y, f], i) => {
        if (i && p.bind > 0.5 && !lit) return; const o = lerp(lerp(p.eye[i], 0.94, hush), 1.1, lit) * (1 - shut), dark = night(x, y);
        if (i) { g.lineWidth = 6; g.strokeStyle = dark ? PAPER : INK; g.beginPath(); g.ellipse(x, y + 1, 37, 35, 0, 0.12, 6.1); g.stroke(); g.lineWidth = 1.8; g.beginPath(); g.ellipse(x, y + 1, 43, 41, 0, 0.6, 5.4); g.stroke(); }       // from the eyepiece. nobody has told her
        if (p.seeing > 0.1) { dot(g, x, y, 30, 29, INK); dot(g, x, y, 26, 25, PAPER); star5(g, x, y, (19 + 9 * p.seeing) * (1 + 0.08 * Math.sin(t * 23 + i * 2) * calm), f * (0.2 + s.moodT * 1.6 * calm), INK, PAPER); } else moonEye(g, { x, y, f, open: o, slant: p.slant[i] * (1 - hush), iris: lerp(p.iris, 0.5, Math.max(lit, hush * 0.6)), look: { x: lerp(look.x, f, p.cross), y: lerp(look.y, 0.62, p.cross) }, wince: p.wince * (1 - lit), glow, dark, on: k.on });
        const b = p.brow[i], up = b[0] + s.talk * 3 + hush * 4, a = b[1]; line(g, [[x - f * 26, y - 25 - up - a * 8, 1], [x - f * 8, y - 31 - up, 5.6], [x + f * 20, y - 25 - up + a * 14, 2]], dark ? PAPER : INK);
      });
      U.nose.fill(g, night(4, 40) ? PAPER : INK);
      g.save(); g.translate(-5, 66); if (day < 30) { F.mouth(g, { ...m, lip: (m.lip || 6) + 5 }, { ink: PAPER, throat: PAPER }); } F.mouth(g, m, { ink: INK, teeth: PAPER, tongue: PAPER }, { n: 7 }); g.restore();
      if (p.shades > 0.05) shades(g, t, p.shades, k.on);
      });
      U.fringe.fill(g, INK, flow); wash(g, HAIR, DRY, WET, (k) => { U.shine.fill(g, k.hair); U.part.fill(g, k.hair); });
      if (p.bead > 0.1) { const u = (t * 0.42) % 1, r = 7 * p.bead * Math.min(1, u * 5); F.drop(g, -62 - 7 * Math.sin(u * 2.6), 2 + 74 * inCubic(clamp((u - 0.22) / 0.7)), r * (u > 0.94 ? (1 - u) * 16 : 1), Math.PI / 2, white, INK); }
      if (BT.Doodles && !(p.bind > 0.5 && !lit)) BT.Doodles.draw(g, t, LUNA(m, drop)); else if (BT.Doodles) BT.Doodles.draw(g, t, LUNA(m, drop, 1));
      if (p.sweat > 0.1) for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.5 + i * 0.27) % 1; F.drop(g, d * (104 + u * 56), -20 - i * 8 - Math.sin(u * 2.6) * 26 + u * u * 60, 7 * p.sweat * (1 - u * 0.5), d > 0 ? 0.5 + u : Math.PI - 0.5 - u, white, INK); }
    });
    if (p.seeing > 0.1) head(() => { const PAPER = tint(MOONLIT, BT.Ink.PAPER, C.accent); const v = 3.4 * (1 + calm), n = 5; for (let i = 0; i < n; i++) { const a = s.moodT * v + i * TAU / n, x = Math.cos(a) * 128, y = -92 + Math.sin(a) * 30, z = 1 + 0.35 * Math.sin(a), r = [15, 9, 12, 8, 11][i] * z * p.seeing; if (i % 2) star5(g, x, y, r * 1.6, a, PAPER, INK); else { dot(g, x, y, r + 3, r + 3, INK); dot(g, x, y, r, r, PAPER); if (!i) { g.lineWidth = 6; g.strokeStyle = INK; g.beginPath(); g.ellipse(x, y, r * 1.8, r * 0.5, -0.3, 0, TAU); g.stroke(); g.lineWidth = 2.6; g.strokeStyle = PAPER; g.stroke(); } } } });
    if (p.stars > 0.3) pocketSystem(g, t, 150, -300, p.stars, tint(BRASS, PAPER, C.hot), gold);
    // ---- the telescope
    const B = p.bind * (1 - lit), ox = lerp(sc[0] - 54, hx + (37 * cT - 4 * sT) * size, B), oy = lerp(sc[1] - 66, hy + (37 * sT + 4 * cT) * size, B);
    const behind = s.mood === 'attack' && s.moodT > 0.25 && s.moodT < 0.95; if (behind) sleeveArm(g, t, p);           // there is an arm coming out of the glass: hers holds it from behind, two are enough
    g.save(); g.translate(0, p.float); if (p.float < 330) wash(g, BRASS, DRY, WET, (k) => scope(g, t, ox, oy, sc[0], sc[1], sc[2], glass, s, lit, k)); g.restore();
    if (!behind) sleeveArm(g, t, p);
    g.restore();
  }
  function star5(g, x, y, r, a, fill, edge) { for (const [k, c] of [[r * 0.2 + 2, edge], [0, fill]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const b = a + i / 10 * TAU - Math.PI / 2, q = (i % 2 ? r * 0.42 : r) + k; g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } g.closePath(); g.fill(); } }
  /* anchors for whoever has been drawing on her. while she is at the eyepiece, the second lens goes round the big one */
  const LUNA = (m, drop, busy) => ({ eyes: [[-37, 4, 27], [busy ? 40 : 37, 4, 27]], mouth: [-5, 64 + m.top, Math.max(22, m.w)], chin: [-5, 98 + drop], brow: [2, -48, 50], top: [0, -118, 62, 56], k: 0.95 });
  /* two black windows in a piece of cardboard, and what she is looking at in both of them */
  function shades(g, t, k, PAPER) {
    at(g, 0, 6 - (1 - k) * 90, -0.03, 1, () => {
      g.fillStyle = INK; g.beginPath(); for (const [x, y] of [[-92, -34], [0, -31], [96, -37], [96, 32], [12, 36], [0, 18], [-12, 37], [-92, 34]]) g.lineTo(x, y); g.closePath(); g.fill(); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke();
      g.fillStyle = PAPER; g.beginPath(); for (const [x, y] of [[-88, -30], [0, -27], [92, -33], [92, 28], [14, 32], [0, 13], [-14, 33], [-88, 30]]) g.lineTo(x, y); g.closePath(); g.fill();
      for (const x of [-46, 47]) { g.fillStyle = INK; g.fillRect(x - 33, -22, 66, 45); const z = 1 + 0.08 * Math.sin(t * 21 + x); for (const [w, c] of [[12, PAPER], [6.4, '#1729b4']]) for (const d of [-1, 1]) line(g, [[x - 13 * d * z, -11 * z, w], [x, 1, w], [x + 13 * d * z, 13 * z, w]], c); line(g, [[x - 28, 8, 0.6], [x - 27, -10, 4], [x - 18, -17, 0.8]], PAPER); }
    });
  }
  /* it hovers just out of frame. the light does not */
  function saucer(g, t, k, PAPER) {
    const w = 0.5 + 0.5 * k, j = Math.sin(t * 30) * 1.4; g.save(); g.translate(-22, 0); for (const [e, c] of [[6, INK], [0, PAPER]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-104 * w - e, -360); g.lineTo(104 * w + e, -360); g.lineTo((206 + j) * w + e, 30); g.lineTo((-206 - j) * w - e, 30); g.closePath(); g.fill(); }
    for (let i = 0; i < 4; i++) { const u = (t * 0.9 + i / 4) % 1, q = lerp(200, 106, u) * w; line(g, [[-q, lerp(10, -350, u), 0.6], [0, lerp(24, -342, u), 4 * (1 - u) + 1], [q, lerp(10, -350, u), 0.6]], INK); }
    dot(g, 0, -366, 152, 34, PAPER); dot(g, 0, -368, 146, 30, INK); for (let i = -3; i <= 3; i++) if ((Math.floor(t * 9) + i + 9) % 3) dot(g, i * 38, -350 - i * i * 1.3, 8, 6.4, PAPER); g.restore();
  }
  /* seen from the wrong end: a bright ring, and a way down in it. you will be seeing more of it */
  function scope(g, t, x0, y0, x1, y1, r, peek, s, lit, k) {
    line(g, [[x1 + 6, y1 + r * 0.7, 13], [x1 + 30, y1 + 150, 10]], INK); for (const d of [-1, 1]) line(g, [[x1 + d * r * 0.3, y1 + r * 0.8, 9], [x1 + d * 60, y1 + 170, 8]], k.leg);
    const n = 6; for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(x0, x1, u), y = lerp(y0, y1, u), q = lerp(28, r, Math.pow(u, 0.9)) + (i === 0 ? 9 : i === 4 ? 4 : 0); dot(g, x, y, q + 4, q + 4, INK); dot(g, x, y, q, q, i % 2 ? INK : k.tube); if (i % 2) ring(g, x, y, q - 1, 1.8, k.tube); }
    dot(g, x1, y1, r + 9, r + 9, INK); dot(g, x1, y1, r + 5, r + 5, k.rim); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + t * 0.05; line(g, [[x1 + Math.cos(a) * (r + 4), y1 + Math.sin(a) * (r + 4), 2.6], [x1 + Math.cos(a) * (r - 3), y1 + Math.sin(a) * (r - 3), 2.6]], INK); }
    dot(g, x1, y1, r - 4, r - 4, INK); if (lit > 0.3) ring(g, x1, y1, r - 7, 6, s.glow || k.glint);
    const q = r - 14; at(g, x1, y1, 0, q / 60, () => {
      line(g, [[-50, 10, 0.6], [-49, -20, 6.4], [-22, -47, 7], [8, -53, 0.8]], k.glint); dot(g, -40, 27, 3.4, 2.4, k.glint, 0.9); line(g, [[44, 28, 0.6], [32, 42, 3], [14, 51, 0.6]], k.glint);
      // the page, very small, upside down
      if (peek < 0.5) at(g, 6 + s.look.x * 0.03, 12, 3.2, 1 - peek * 2, () => { g.strokeStyle = k.glint; g.lineWidth = 1.8; g.beginPath(); for (const a of [-7, 7]) { g.moveTo(a - 1, -21); g.quadraticCurveTo(a * 1.3, 0, a - 1, 21); g.moveTo(-21, a); g.quadraticCurveTo(0, a * 1.3, 21, a); } g.stroke(); });
      if (peek > 0.05) { const o = smooth(0.15, 0.9, peek), on = lit > 0.3 ? s.glow || k.glint : k.glint, lid = { ...CROSS, low: 1, rot: 0.3 }, two = { ink: INK, hot: INK, pale: on, accent: on, deep: INK };
        for (let i = 0; i < 5; i++) line(g, Array.from({ length: 6 }, (_, j) => { const u = j / 5, a = t * 1.1 + i / 5 * TAU - 2.2 * u, r = 46 * Math.pow(0.2, u); return [Math.cos(a) * r, Math.sin(a) * r, j ? 6 * o * (1 - u) : 0.6]; }), k.glint);
        for (const f of [1, -1]) moon(g, f * -22, f * 5 - 3, (f > 0 ? 15 : 12.5) * lerp(0.6, 1, o), lid, f, o * (1 - F.blink(t, 3.3)), 0.8, { x: 0, y: 0.3 }, 0, 0, two); }
    });
  }
  function pocketSystem(g, t, x, y, k, orb, sun) {                               // six things and one she is not supposed to count
    at(g, x, y, 0, k, () => { ring(g, 0, 0, 23, 1.6, PAPER); ring(g, 0, 0, 38, 1.6, PAPER); ring(g, 0, 0, 38, 0.1, PAPER); dot(g, 0, 0, 15, 15, INK); twinkle(g, 0, 0, 17, sun, t); for (const [r, v, q] of [[23, 2.1, 5], [38, 1.2, 7.4], [38, 1.2, 4]]) { const a = t * v + q; dot(g, Math.cos(a) * r, Math.sin(a) * r, q + 2.4, q + 2.4, INK); dot(g, Math.cos(a) * r, Math.sin(a) * r, q, q, orb); } });
  }
  function sleeveArm(g, t, p) {
    const [x, y] = p.hand, [ex, ey] = p.elbow, c = Math.cos(p.wrist), d = Math.sin(p.wrist), wx = x - d * 8, wy = y + c * 8;
    at(g, x, y, p.wrist, 0.86, () => wash(g, SKIN, PALE, LIT, (q) => F.hand(g, p.fingers, q, { slim: 0.8, long: 1.16, shade: c > 0.5 })));
    wash(g, CLOTH, DRY, WET, (k) => {
    tube(g, [[ex, ey, 70], [lerp(ex, wx, 0.5), lerp(ey, wy, 0.5), 58], [wx, wy, 50]], INK, { w: [1.8, 2.8], ink: k.edge, round: 1, blunt: 0.5, inside: wools(8, k) }); line(g, [[wx - c * 25 + d * 10, wy - d * 25 - c * 10, 1], [wx + d * 22 * 0.1, wy, 3.4], [wx + c * 25 + d * 10, wy + d * 25 - c * 10, 1]], k.edge);
    });
  }
  /* mostly sleeve */
  function studentHand(g, t, s) {
    const p = kid(s, t), up = smooth(0, 1, Math.max(s.lift, clamp(p.float / 60))); if (up > 0.985) return;
    const q = corner(92, 2), x = q.x - up * 170, y = q.y - up * 210, roll = (i) => { const u = ((t * 0.3 * Math.max(0.6, p.tap)) % 1) * 6 - i * 0.5; return p.tap > 0.1 && u > 0 && u < 1 ? Math.sin(u * Math.PI) * 7 : 0; }, dig = (p.grip + s.hurt) * 3;
    if (up < 0.3) { g.fillStyle = INK; for (let i = 0; i < 3; i++) dot(g, x - 36 + i * 19 + 6, y + 39 - roll(i) * 0.4, 9, 7, INK); }
    for (let i = 2; i >= 0; i--) { const a = x - 38 + i * 19, r = roll(i); wash(g, SKIN, PAPER, C.pale, (c) => tube(g, [[a + 1, y - 6, 16], [a, y + 12 - r, 16.6], [a + 1, y + 34 - r + dig - (i === 2 ? 4 : 0), 13]], c, { w: [1.8, 4.4], blunt: 1.2 })); const n = y + 34 - r + dig - (i === 2 ? 4 : 0); dot(g, a + 1, n + 1, 4.6, 6.4, INK); if (i === 1) twinkle(g, a + 1, n + 1, 4.4, tint(CLOTH, PAPER, C.accent), 0.3); }
    const flop = Math.sin(t * 1.3) * 1.6; wash(g, CLOTH, DRY, WET, (k) => tube(g, [[x - 230, y + 6, 104], [x - 130, y - 20, 92], [x - 46, y - 22, 80], [x + 6, y - 12 + flop, 68]], INK, { w: [2, 3.2], ink: k.edge, blunt: 0.42, inside: (c, z, n) => { wools(2, k)(c, z, n); const e = z.length - 3; for (const [i, w] of [[e, 3], [e - 3, 1.6]]) line(c, [[z[i][0] + n[i][0] * z[i][2] * 0.5, z[i][1] + n[i][1] * z[i][2] * 0.5, 0.8], [z[i][0] + 7, z[i][1], w], [z[i][0] - n[i][0] * z[i][2] * 0.5, z[i][1] - n[i][1] * z[i][2] * 0.5, 0.8]], k.edge); } }));
  }

  /* ================================================================ SPACE
     0,-196 is the middle of everything, and the only direction there is */
  const MID = [0, -196], RAD = 126;
  function paintGround(g, v) {
    seed(113700); g.fillStyle = C.ink; g.fillRect(-500, 0, 1000, v.b + 20);
    // the desk is coming too
    for (const s of ['-520,30! -520,-34! -430,-30 -360,-46 -300,-84 -262,-132! -272,-84 -276,-44 -240,-28 -200,-46 -170,-78! -178,-40 -170,-14 -100,-6! 0,20!', '520,30! 520,-40! 440,-32 372,-50 316,-90 280,-140! 288,-88 290,-46 250,-26 214,-42 186,-70! 192,-36 180,-12 100,-6! 0,20!']) blot(s, { rough: 1.6 }).fill(g, C.ink);
    for (const s of ['-420,-20,1 -350,-30,5 -296,-66,3 -272,-104,.6', '-250,-14,1 -210,-24,4 -184,-48,.6', '420,-22,1 356,-34,5 312,-70,3 288,-112,.6', '262,-12,1 224,-22,4 200,-44,.6']) brush(s, { rough: 1 }).fill(g, C.hot);
  }
  function buildSpace() {
    seed(113200); S = { sprites: [], rot: 0, last: 0 };
    const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); S.sprites.push(s); return s; };
    // the great swirl: log spirals of solid ink, with a few lit ones between them
    const arm = (a0, r0, r1, turn, w) => { const o = [], n = 11; for (let i = 0; i <= n; i++) { const u = i / n, r = r0 * Math.pow(r1 / r0, u), a = a0 + turn * u; o.push(`${(Math.cos(a) * r).toFixed(0)},${(Math.sin(a) * r).toFixed(0)},${(w * Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.95)) * (0.35 + r / 420)).toFixed(1)}`); } return o.join(' '); };
    const Z = rnd(77), arms = (n, w, o, f = 0) => merge(...Array.from({ length: n }, (_, i) => brush(arm(i / n * TAU + f + Z.range(-0.12, 0.12), 150 * Z.range(0.9, 1.2), 620, 2.3 * Z.range(0.8, 1.1), w * Z.range(0.6, 1.25)), o)));
    S.arms = arms(7, 108, { rough: 3, step: 13, dry: 0.1, bristle: 9 }); S.thin = arms(9, 13, { rough: 1.6, step: 13 }, 0.4); S.lit = arms(5, 20, { rough: 2, step: 13, dry: 0.16, bristle: 5 }, 0.62);
    // what it has collected
    S.trash = {
      clock: bake((g) => {                                             // two minutes to three. it has been for some time
        dot(g, 2, 3, 45, 45, C.ink); dot(g, 0, 0, 41, 41, C.hot); dot(g, 0, 0, 34, 34, C.ink); dot(g, 0, 0, 30, 30, C.pale); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 3 ? 23 : 20; line(g, [[Math.cos(a) * 27, Math.sin(a) * 27, i % 3 ? 2.6 : 5], [Math.cos(a) * r, Math.sin(a) * r, i % 3 ? 2 : 4]], C.ink); }
        line(g, [[-3, 0, 6], [15, -1.6, 5]], C.ink); line(g, [[0.4, 3, 5], [-3, -21, 3.4]], C.ink); line(g, [[-6, -5, 2], [15, 13, 1.6]], C.hot); dot(g, 0, 0, 4.4, 4.4, C.ink); brush(bow(37.5, 3.4, 4.7, 4, 0.5), { rough: 0.3 }).fill(g, C.pale);
      }, [-46, -46, 50, 51]),
      sign: bake((g) => { brush('-40,-40,2.6 0,-74,2.6 40,-42,2.6', { rough: 0.3 }).fill(g, C.pale); form('-60,-42! 58,-46! 60,36! -58,38!', { w: [2.6, 6] }).draw(g, C.accent, C.ink); g.fillStyle = C.ink; dot(g, 0, -74, 5, 5, C.pale); letters(g, 'BACK IN', 0, -28, 20, -0.03, C.ink, 'Display'); letters(g, '5 BILLION', 0, -5, 20, -0.03, C.ink, 'Display'); letters(g, 'YEARS', 0, 18, 20, -0.03, C.ink, 'Display'); }, [-70, -82, 70, 48], { still: true }),
      page: bake((g) => { const f = form('-28,-34! 26,-38! 30,-6 22,30! -30,36! -24,2', { w: [2, 5] }); f.draw(g, C.pale, C.ink); for (const y of [-22, -10, 2, 14]) brush(`-22,${y},1.6 20,${y - 2},1.6`).fill(g, C.deep); letters(g, 'F', 8, -4, 34, 0.1, C.hot, 'Display'); }, [-40, -48, 42, 46], { still: true }),
      man: bake((g) => {                                               // he has been waving for some time
        form('-15,-8! -20,22 -14,40! -2,40! 0,26! 4,40! 16,40! 20,20 16,-8!', { w: [2, 4.6] }).draw(g, C.pale, C.ink); form('-20,-20 -12,-38 6,-40 20,-26 18,-6 0,2 -16,-4', { w: [2, 4.6] }).draw(g, C.pale, C.ink); blot('-12,-20 -6,-30 8,-31 14,-20 10,-10 -6,-9').fill(g, C.ink); brush('-7,-23,1 -2,-27,2.6 4,-27,1').fill(g, C.accent);
        tube(g, [[15, 0, 10], [28, -14, 10], [30, -32, 9]], C.pale, { w: [1.6, 3.4], ink: C.ink }); tube(g, [[-15, 2, 10], [-26, 14, 10]], C.pale, { w: [1.6, 3.4], ink: C.ink }); g.fillStyle = C.hot; g.fillRect(-9, 8, 14, 8); brush('-18,20,2 -40,34,2.4 -52,20,2 -66,30,.8').fill(g, C.pale);
      }, [-72, -48, 44, 48]),
    };
    // which, phase, reach, speed, size
    S.bus = 0; S.orbit = [['sign', 1.25, 1.06, 0.3, 0.68], ['clock', -0.35, 1.02, 0.3, 0.62], ['man', 4, 1.16, 0.24, 0.72], ['page', 5.1, 0.94, 0.36, 0.58], ['page', 2.9, 1.3, 0.3, 0.5]];
    L.ground = Stage.layer(paintGround, 0);
  }
  /* seconds of turning, faster when it is angry. integrated, so a change of speed never jumps */
  function spin(t, s) {
    const dt = t - S.last, hit = s.mood === 'hurt' && s.moodT - held(voidHit(s.moodT, s)); S.last = t; const fast = hit !== false ? (hit < 0 ? 0 : hit < 0.34 && !s.calm ? -7 : 1.4) : { windup: 2.6, attack: 4, roar: 5, rattled: 2.2, dying: 0.5, crossed: 0.02 }[s.mood] || 1;
    S.pace = S.pace === undefined || dt < 0 || dt > 0.5 ? fast : lerp(S.pace, fast, 1 - Math.exp(-dt * (s.mood === 'crossed' || s.mood === 'hurt' ? 22 : 3))); if (dt > 0 && dt < 0.5) S.rot += dt * S.pace * (1 + s.enraged * 0.7); else if (!S.rot) S.rot = t; return S.rot;
  }
  function world(g, t, s) {
    WAR = true; const e = s.enraged, w = spin(t, s);
    g.fillStyle = e >= 1 ? C.ink : C.deep; g.fillRect(-500, -520, 1000, 1400);
    if (e > 0 || s.hp < 0.7) { const q = E.late.find((x) => !x.ready); if (q) { q.bake(); q.ready = true; } }        // the second ring is painted when it starts to look likely, one picture a frame
    at(g, MID[0], MID[1], 0, 1, () => {
      g.save(); g.rotate(w * 0.1); S.arms.fill(g, C.ink); g.restore();
      g.save(); g.rotate(w * 0.14 + 1); S.lit.fill(g, e > 0.5 ? C.deep : C.hot); g.restore();
      g.save(); g.rotate(w * 0.17 + 2); S.thin.fill(g, e > 0.5 ? C.deep : C.accent); g.restore();
      falling(g, w, e);
    });
    lay(g, L.ground);
    noodles(g, t, s);
  }
  /* light on its way in */
  function falling(g, w, e) {
    const far = Math.hypot(Math.min(400, Stage.view.r) + 30, 230);
    const out = e > 0.5 ? (w * 0.9 % 60) : -1;                          // in phase two the stars go out one by one
    for (let i = 0; i < 46; i++) {
      if (i < out - 0.6) continue; const z = 0.05 + 0.035 * hash(i * 7), u = ((w * z + i * 0.61803) % 1), r = lerp(far, RAD * 0.9, Math.pow(u, 0.72)), a = i * 2.39996 + 1.5 * u * u + hash(i * 3), l = 5 + 46 * u * u, da = l / r * 0.5; if (Math.sin(a) * r > 190) continue;
      const x = Math.cos(a) * r, y = Math.sin(a) * r, col = i % 5 === 0 ? C.accent : C.pale;
      if (i < out) twinkle(g, x, y, 26 * (1 - (out - i) / 0.6), C.pale, 0); else if (u < 0.28) { if (i % 3) dot(g, x, y, 1.7, 1.7, col); else twinkle(g, x, y, 6 + 2 * Math.sin(w * 4 + i), col, 0.2); }
      else line(g, [[x, y, 2.6 + 1.6 * u], [Math.cos(a - da) * (r + l * 0.34), Math.sin(a - da) * (r + l * 0.34), 1.8], [Math.cos(a - da * 2) * (r + l * 0.75), Math.sin(a - da * 2) * (r + l * 0.75), 0.4]], col);
    }
  }
  /* everything that was on the desk, on its way up: x where it stood, how far round it goes, width, what it was */
  const NOODLES = [[-206, 1.15, 30, 'pencil'], [214, 0.95, 34, 'ruler'], [-96, 0.7, 26, 'paper'], [128, 0.62, 24, 'pencil'], [40, 0.42, 30, 'paper'], [-330, 1.3, 38, 'ruler'], [338, 1.2, 34, 'pencil']];
  function noodles(g, t, s) {
    const k = s.mood === 'windup' ? 1.12 : 1;
    for (const [x, turn, w, kind] of NOODLES) {
      if (Math.abs(x) > Stage.view.r + 40) continue;
      const r0 = Math.hypot(x, 200), a0 = Math.atan2(200, x), q = []; for (let i = 0; i <= 7; i++) { const u = i / 7, r = lerp(r0, 142, Math.pow(u, 0.86)), a = a0 + turn * k * u * u + Math.sin(t * 1.3 + x + u * 3) * 0.03 * u; q.push([MID[0] + Math.cos(a) * r, MID[1] + Math.sin(a) * r, lerp(w, 3, Math.pow(u, 0.7))]); }
      const fill = kind === 'pencil' ? C.accent : C.pale;
      tube(g, q, fill, { w: [1.8, 4.4], ink: C.ink, step: 9, blunt: 0.4, inside: (c, z, n) => {
        const L = z.length, side = (i, u) => [z[i][0] + n[i][0] * z[i][2] * u, z[i][1] + n[i][1] * z[i][2] * u];
        c.fillStyle = C.ink;
        if (kind === 'ruler') for (let i = 1; i < L - 4; i++) { const [ax, ay] = side(i, 0.55), [bx, by] = side(i, i % 4 ? 0.2 : -0.05); line(c, [[ax, ay, 2], [bx, by, 2]], C.ink); }
        else { c.beginPath(); for (let i = 0; i < L; i++) c.lineTo(...side(i, 0.14)); for (let i = L - 1; i >= 0; i--) c.lineTo(...side(i, 0.6)); c.fill(); if (kind === 'paper') { c.fillStyle = C.deep; for (let i = 2; i < L - 5; i += 2) { const [ax, ay] = side(i, -0.5), [bx, by] = side(i, 0.1); line(c, [[ax, ay, 1.8], [bx, by, 1.8]], C.deep); } } else { c.fillStyle = C.hot; c.beginPath(); for (const [i, u] of [[0, -0.6], [3, -0.6], [3, 0.6], [0, 0.6]]) c.lineTo(...side(i, u)); c.fill(); c.fillStyle = C.pale; c.beginPath(); for (const [i, u] of [[3, -0.6], [4, -0.6], [4, 0.6], [3, 0.6]]) c.lineTo(...side(i, u)); c.fill(); } }
      } });
    }
  }
  /* things in orbit, behind or in front of the disc. out: how far they have been thrown */
  function orbit(g, w, front, out, e) {
    const tilt = -0.17, rx = 214 + 150 * out, ry = (front ? 104 : 50) + 60 * out, P = (a, k) => { const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k; return [MID[0] + x * Math.cos(tilt) - y * Math.sin(tilt), MID[1] + x * Math.sin(tilt) + y * Math.cos(tilt)]; };
    for (const [what, a0, k, v, size] of S.orbit) {
      const a = w * v + a0, z = Math.sin(a); if (z > 0 !== front) continue; const [x, y] = P(a, k), turn = what === 'sign' ? Math.sin(w * 0.9) * 0.16 : what === 'man' ? Math.sin(w * 0.5) * 0.7 : w * 0.5 + a0;
      at(g, x, y, turn, size * (1 + 0.24 * z) * (1 - 0.3 * out), () => S.trash[what].draw(g));
    }
    // the field trip. it gets a little longer every time round
    const v = 0.27, head = w * v + 3.4, lap = Math.floor(head / TAU), len = 0.42 + 0.2 * (lap % 4) + e * 0.3, z = Math.sin(head - len * 0.5); if (z > 0 !== front) return;
    const n = 9, q = []; for (let i = 0; i <= n; i++) { const a = head - len * (1 - i / n); q.push([...P(a, 1.12), 34 * (1 + 0.26 * Math.sin(a)) * (0.8 + 0.2 * i / n)]); }
    tube(g, q, C.accent, { w: [2, 5], ink: C.ink, round: 1, blunt: 0.55, step: 6, inside: (c, m, nn) => {
      const L = m.length, up = nn[L >> 1][1] < 0 ? 1 : -1, S1 = (i, u) => [m[i][0] + nn[i][0] * m[i][2] * u * up, m[i][1] + nn[i][1] * m[i][2] * u * up]; c.fillStyle = C.ink;
      c.beginPath(); for (let i = 0; i < L; i++) c.lineTo(...S1(i, -0.16)); for (let i = L - 1; i >= 0; i--) c.lineTo(...S1(i, -0.26)); c.fill();
      for (let i = 2; i < L - 3; i += 4) { const a = S1(i, 0.36), b = S1(i + 2, 0.36), d = S1(i + 2, 0), f = S1(i, 0); c.fillStyle = C.ink; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.lineTo(...d); c.lineTo(...f); c.fill(); const [fx, fy] = S1(i + 1, 0.08); dot(c, fx, fy, m[i][2] * 0.12, m[i][2] * 0.14, i % 8 === 2 ? C.pale : C.hot); }
      const h = S1(L - 1, -0.05); dot(c, h[0], h[1], 5, 5, C.pale); } });
    for (const i of [1, n - 1]) { const [x, y, d] = q[i]; dot(g, x - (P(head, 1.12)[0] - P(head - 0.1, 1.12)[0]) * 0.1, y + d * 0.52, d * 0.22, d * 0.22, C.ink); dot(g, x, y + d * 0.52, d * 0.1, d * 0.1, C.pale); }
  }

  /* ================================================================ HORIZON
     Disc space: 0,0 is the middle of the disc, which hangs at scene 0,-196 with radius RAD.
     There is no face, and what is dark here is a hole and not somebody. There is a way down, terrace inside terrace, turning inwards for good, and at the far end somebody
     has left a light on over a desk and a chair. Two moons swim round that drain, their shadow is their lid, and two arms made of the same light reach out of it, far too long.
     In phase two the ring has teeth, all the way round, and the moons have climbed out to watch.
       eye      x, y, r 1: the moon as it is, up and low: how far the light reaches over its upper and its lower half (1 to the edge, 0 to the middle, -.4 not even there), rot
       pupil    0..1      lean: of the line between the two      lead x, y, how much: looks there and not at you      ouch 0..1 > <
       ring     tilt, flat 0 edge on .. 1 face on, wide      bend its two halves part ways      press 0 round .. .3 hit from below, less than 0 too tall      wob it shivers      jet it burps
       hand     wrist x, y, turn, curl of each finger, spread, thumb, size (0: it is not out)      planet [x, y, size], held 1 on the fingertip
       lamp     0..1 the light over the empty chair      kick how far somebody has pushed it      jaw how far the teeth are out (3: they meet), bite 0..1 so far, if it has any      out how far its collection is thrown
       sign     0..1 it hangs out the sign, say what it says      gulp 0..1 something is on its way up      burp 0..1 it is here */
  const HALF = { x: 74, y: -30, r: 1, up: 0.06, low: 1, rot: 0.1 }, GLAD = { x: 74, y: -26, r: 1, up: 1, low: -0.14, rot: 0.12 }, FULL = { x: 74, y: -32, r: 1, up: 1, low: 1, rot: 0 }, CROSS = { x: 70, y: -22, r: 1.06, up: 0.2, low: 0.9, rot: 0.42 };
  const VOID = {
    idle: {
      x: 0, y: 0, size: 0.96, wob: 0, tilt: -0.17, flat: 0.25, wide: 1, bend: 0, press: 0, eye: HALF, eye2: HALF, pupil: 0.62, ouch: 0, lean: -0.34, lead: [0, 0, 0], lamp: 1, kick: 0, jaw: 0, bite: 0, jet: 0, out: 0, grip: 0,
      hand: [196, -166], elbow: [236, -84], root: [92, -108], turn: -0.16, curl: [0.02, 0.62, 0.78, 0.9], spread: 0.5, thumb: -0.7, big: 0.95, planet: [196, -290, 1], held: 1, cross: 0, zip: 0, bead: 0, sign: 0, say: 0, gulp: 0, burp: 0,
    },
    /* somebody else's moons, eaten like grapes. they go round once, and down */
    smug: (mt, t) => {
      const u = (mt / 1.15) % 1, k = clamp((u - 0.1) / 0.56), r = 176 * Math.pow(1 - k, 0.8), a = -0.06 + 5.2 * k * k, flick = Math.sin(clamp(u / 0.2) * Math.PI);
      return { size: 0.96 + (u > 0.66 ? 0.06 * Math.sin((u - 0.66) / 0.34 * Math.PI) : 0), y: -4, tilt: -0.24, eye: GLAD, eye2: GLAD, pupil: 0.5, hand: [190, -150 - 26 * flick], turn: -0.5 - 0.5 * flick, curl: [0.25, 0.3, 0.34, 0.4], thumb: -0.2, planet: [Math.cos(a) * r, -208 + Math.sin(a) * r * 0.8, u > 0.66 ? 0 : 0.12 + 0.88 * (1 - k)], held: 0 };
    },
    /* one finger round the rim, the way you make a wine glass sing */
    think: (mt, t) => { const a = -0.58 + Math.sin(t * 1.4) * 0.46; return { tilt: -0.1 + Math.sin(t * 1.4) * 0.04, wob: 0.25, eye: { ...HALF, up: 0.02, low: 0.5, rot: 0.02 }, eye2: { ...HALF, y: -38, r: 1.1, up: 0.72, rot: -0.12 }, pupil: 0.8, lean: 0.3, lead: [0.7, -0.7, 0.8], hand: [Math.cos(a) * 186 + 40, -196 + Math.sin(a) * 168 + 52], elbow: [258, -110], turn: -0.85, curl: [0.12, 0.7, 0.9, 1], thumb: -0.1, planet: [214, -60, 0.8], held: 0 }; },
    rattled: (mt, t) => ({
      x: Math.sin(t * 37) * 2.4, y: -8, wob: 0.7, tilt: 0.22 + Math.sin(t * 19) * 0.05, flat: 0.32, eye: { ...FULL, x: 86 }, eye2: { ...FULL, x: 86, y: -40, r: 1.14 }, pupil: 1, kick: Math.sin(t * 9) * 0.22, out: 0.55, hand: [184, -172 + Math.sin(t * 34) * 2], turn: 0.16, curl: [-0.06, -0.03, 0, 0.05], spread: 1.25, thumb: -1.3, planet: [170 + 40 * mt, -300 - 60 * mt + 330 * mt * mt, 1], held: 0, grip: 1,
    }),
    /* nothing has ever come out of it before. every clock in there stops, the ring is bent, the lamp swings, and it holds on as long as it can. then time runs backwards, and out comes a chair */
    hurt: (mt, t, s) => { const f = voidHit(mt, s), hold = held(f), u = mt - hold, z = u < 0 ? 1 : 0, b = u < 0 ? 0 : Math.max(0, 1 - Math.max(0, u - 0.18 * f) * 3.4), k = smooth(0.36, 0.62, u), ring = Math.exp(-mt * 5) * Math.cos(mt * 21), q = Math.exp(-Math.max(0, u) * 6) * Math.cos(Math.max(0, u) * 24); return {
      x: -8, y: lerp(0, -10, z) - 16 * b, size: lerp(0.96, 0.98, z) + 0.09 * b, wob: 0.5 + 1.2 * b, tilt: lerp(-0.17, 0.12, z) - 0.3 * b, flat: 0.3 + 0.12 * b, bend: (0.2 + 0.24 * f) * (z ? ring : -0.7 * q * (1 - k)), press: (0.16 + 0.12 * f) * (z ? ring : -0.8 * q * (1 - k)), eye: F.mix({ ...FULL, x: 82 + 16 * b, y: -32 - 26 * b, rot: -0.3 }, HALF, k), eye2: F.mix({ ...FULL, x: 82 + 16 * b, y: -32 - 26 * b, rot: -0.3 }, HALF, k), pupil: 0.62 * k, ouch: 1 - smooth(0.2, 0.36, u), lead: [0, 0, 1 - k], lamp: 1, kick: (0.55 + 0.35 * f) * z * Math.cos(mt * 6), out: 0.12 + (0.3 + 0.4 * f) * b, gulp: z * (0.4 + 0.6 * smooth(0, hold, mt)) * (0.8 + 0.4 * f), burp: b, jaw: 0,
      hand: [lerp(182, 118, k), lerp(-186, -92, k) + 26 * Math.sin(k * Math.PI)], elbow: [248, lerp(-70, -40, k)], turn: lerp(0.3, -0.9, k), curl: F.mix([0, 0.03, 0.06, 0.1], [0.3, 0.34, 0.4, 0.5], k), spread: lerp(1.1, 0.3, k), thumb: -0.6, planet: [230 + mt * 300, -260, 0.8 * z], held: 0, grip: 1,
    }; },
    /* office hours */
    dread: (mt, t) => ({
      x: -6 + Math.sin(t * 35) * 1.6, y: -10, size: 0.92, wob: 0.4, tilt: 0.08, flat: 0.2, eye: { ...FULL, y: -44 }, eye2: { ...FULL, y: -44 }, pupil: 1, lead: [0, 0.7, 0.4], lamp: 0, out: 0.1, sign: 1, say: 0, hand: [186 + Math.sin(t * 35) * 1.6, -96], elbow: [250, -20], turn: -0.7, curl: [0.62, 0.66, 0.7, 0.76], spread: 0.35, thumb: -0.3, planet: [230, -300, 0], held: 0, grip: 1,
    }),
    /* come a little closer */
    windup: (mt, t) => { const c = 0.5 + 0.5 * Math.sin(t * 5.2); return {
      size: 1.1, y: 4, tilt: -0.08, flat: 0.3, wide: 1.04, lamp: 0, eye: CROSS, eye2: CROSS, lead: [0, 0.6, 0.3], hand: [184, -88], elbow: [252, -30], turn: -0.2, curl: [c * 0.95, 0.96, 1, 1.05], spread: 0.35, thumb: -0.15, big: 1.24, planet: [90, -150, 0], held: 0, grip: 1, out: -0.18,
    }; },
    /* the arm that does it is drawn by the attack */
    attack: (mt) => ({
      size: track(mt, [[0, 1.1], [0.24, 0.94], [0.34, 1.22, 1], [0.8, 1.12], [1.2, 1]]), y: track(mt, [[0, 4], [0.24, -18], [0.34, 26, 1], [1.2, 0]]), tilt: track(mt, [[0, -0.08], [0.34, 0.12, 1], [1.2, -0.17]]), flat: track(mt, [[0.24, 0.3], [0.34, 0.5, 1], [1.2, 0.26]]), eye: { ...CROSS, up: 0.55, y: -34 }, eye2: { ...CROSS, up: 0.55, y: -34 }, lamp: 0, pupil: 0.8, bite: track(mt, [[0.22, -0.12], [0.34, 1, 1], [0.5, 0.94], [0.8, 0]]), lead: [0, 1, 0.8], big: 0, hand: [96, -150], turn: 2.4, planet: [90, -150, 0], held: 0, grip: 1, out: -0.3, wob: 0.5,
    }),
    roar: (mt, t) => ({
      y: -10 + Math.sin(t * 33) * 2, size: 1.12 + Math.sin(t * 21) * 0.012, wob: 0.9, tilt: Math.sin(t * 4) * 0.12, flat: 0.44, wide: 1.1, eye: { ...CROSS, y: -40, r: 1.16, up: 0.5 }, eye2: { ...CROSS, y: -40, r: 1.16, up: 0.5 }, pupil: 0.8, lamp: 0, jaw: 1.1 + Math.sin(t * 17) * 0.05, jet: 1, out: 0.7, hand: [194, -224], turn: 0.14, curl: [0.2, 0.16, 0.2, 0.3], spread: 1.2, thumb: -1, big: 1.1, planet: [200, -380, 0], held: 0, grip: 1,
    }),
    /* there is a line across it. time has stopped, and this once it was not the one who stopped it */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.55], [0.3, 0.45]]); return {
      x: 24 * j - 6, y: 18 * j - 8, size: 1, tilt: lerp(-0.17, 0.52, j), flat: 0.24, wob: 0.8 * (1 - smooth(0.08, 0.3, mt)), eye: { ...FULL, x: 72, r: 1.12 }, eye2: { ...FULL, x: 72, r: 1.12 }, pupil: 1.1, cross: smooth(0.05, 0.16, mt), lamp: 1, kick: 0.5 * j, zip: 1, out: 0.05,
      hand: [190, -128], elbow: [244, -40], turn: track(mt, [[0.1, 0], [0.34, 0.5]]), curl: [-0.02, 0.06, 0.12, 0.2], spread: 1, thumb: -1.1, planet: [212, -330, 1], held: 0, grip: 1,
    }; },
    /* it leaves the way it came: smaller and smaller, apologising */
    dying: (mt, t) => ({
      x: noise1(t * 21, 3) * 4 * (1 - clamp(mt / 2)), y: track(mt, [[0, 0], [0.5, 18], [2.2, 84]]), size: track(mt, [[0, 0.96], [0.12, 1.12, 1], [0.24, 1.08], [0.6, 0.64, 1], [1.5, 0.5], [2.1, 0.34], [2.3, 0.42], [2.42, 0.001]]), wob: 0.6, tilt: track(mt, [[0, -0.17], [0.6, 0.14], [2.4, -1.2]]), flat: track(mt, [[0, 0.25], [2.4, 0.5]]), eye: mt < 0.24 ? FULL : { ...FULL, up: 0.4, rot: -0.44 }, eye2: mt < 0.24 ? FULL : { ...FULL, up: 0.4, rot: -0.44 }, pupil: 1, lead: [0, 0.3, 0.8], lamp: 0, out: track(mt, [[0, 0], [2.2, 1.8]]),
      sign: smooth(0.3, 0.42, mt), say: 1, hand: [track(mt, [[0, 200], [0.6, 166], [2, 120]]), -196 + Math.sin(mt * 9) * 6], turn: 0.1 + Math.sin(mt * 9) * 0.42, curl: [0.02, 0.04, 0.08, 0.14], spread: 0.7, thumb: -0.9, big: track(mt, [[0, 1], [1.5, 0.7], [2.2, 0]]), planet: [230, -300, 0], held: 0, grip: 0,
    }),
  };
  const VOIDPART = {
    x: 'head', y: 'head', size: 'head', tilt: 'body', flat: 'body', wide: 'body', bend: 'eyes', press: 'eyes', wob: 'soft', eye: 'eyes', eye2: 'eyes', pupil: 'eyes', ouch: 'cut', lean: 'eyes', lead: 'eyes', cross: 'eyes', lamp: 'far', kick: 'far', jaw: 'face', bite: 'soft', zip: 'soft', jet: 'soft', out: 'loose', grip: 'soft', hand: 'hand', elbow: 'elbow', root: 'body', turn: 'wrist', curl: 'fingers', spread: 'fingers', thumb: 'fingers', big: 'soft',
    planet: 'hand', held: 'soft', sign: 'face', say: 'cut', gulp: 'far', burp: 'far', bead: 'soft',
  };
  const VOIDTEMPO = { hurt: [3.2, 0, 1.5], crossed: [4, 0, 1.5, { hand: [1.6, 1.4], turn: [1.6, 2], planet: [1.2, 1] }], dread: [1.7, 0.3, 1.2], attack: [2.6, 0, 1.4], rattled: [1.6, 0.4, 1], windup: [1, 1.1, 1.1], roar: [1.5, 0.7, 1], dying: [1.8, 0, 1.3], smug: [1.2, 0.6, 1.1], idle: [0.85, 0.5, 1.15] };
  /* s.load, for something that has eaten galaxies: the eyes go round, it sweats into itself, and in the end it hugs its planet */
  function unease(p, n, t) {
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.55) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.54 + 0.2 * b, 0.66 + 0.2 * b), c * 0.9), j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.3, o = { ...FULL, r: 0.9 };
    return { ...p, x: lerp(p.x, -16, c), y: p.y + 4 * peek - 12 * c, size: p.size * (1 - 0.07 * c), tilt: lerp(p.tilt, 0.14, c), wob: Math.max(p.wob, 0.3 * c), eye: F.mix(p.eye, o, Math.max(b * 0.75, c)), eye2: F.mix(p.eye2, o, Math.max(b * 0.75, c)), pupil: Math.max(p.pupil, b), lead: F.mix(p.lead, [0, 1, 1], peek), bead: b, zip: Math.max(p.zip, b * 0.6), hand: F.mix(p.hand, [152 + j, -128], c), elbow: F.mix(p.elbow, [240, -44], c), turn: lerp(p.turn, -0.62, c), curl: F.mix(p.curl, [0.66, 0.62, 0.66, 0.74], c), spread: lerp(p.spread, 0.7, c), thumb: lerp(p.thumb, -0.5, c), planet: F.mix(p.planet, [150, -210, 1], c), held: Math.max(p.held, c), hug: c, grip: Math.max(p.grip, b * 0.5 + c * 0.5) };
  }
  function pit(s, t) { const p = E.pose(s, t); return unease(p, E.nerve(t, s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0), t); }

  function buildHorizon() {
    seed(115000); E = { pose: mover(VOID.idle, VOID, VOIDPART, VOIDTEMPO), look: F.gaze(300), nerve: late(7, 1), lamp: late(6.2, 0.09), swim: { from: 0, to: 0, t: -9, d: 1, mt: 9 }, planet: null, sprites: [] };
    const bake = (draw, box, o) => { const x = F.sprite(draw, box, o); E.sprites.push(x); return x; };
    const arcs = (g, list, color, o) => { for (const [r, a0, a1, w, fat] of list) brush(bow(r, a0, a1, w, fat), o).fill(g, color); };
    // the fire around it, seen from above: spun and flattened when drawn. two of them, before and after dinner
    const wet = { rough: 1.6, step: 7 }, dry = { rough: 1.4, step: 7, dry: 0.3, bristle: 3.4 };
    const disk = (rim, mid, core, glint) => bake((g) => {
      seed(115100); arcs(g, [[214, 0, 6.5, 96, 0.5]], C.ink, { rough: 4, step: 9 });
      arcs(g, [[232, 0.1, 2.5, 52, 0.4], [226, 2.2, 4.5, 58, 0.5], [234, 4.2, 6.5, 50, 0.5]], rim, wet); arcs(g, [[206, 0.5, 3, 52, 0.5], [202, 2.7, 5.1, 46, 0.4], [208, 4.8, 7, 54, 0.6]], mid, wet);
      arcs(g, [[181, 0, 2.4, 26, 0.5], [178, 2.1, 4.4, 30, 0.4], [182, 4.1, 6.5, 27, 0.6], [214, 1, 2.1, 9, 0.5], [218, 3.4, 4.6, 10, 0.4]], core, dry); arcs(g, [[170, 0.6, 2.7, 9, 0.5], [168, 3, 5.6, 10, 0.5]], glint, wet);
      arcs(g, [[194, 1.2, 2.9, 7, 0.4], [196, 4, 5.8, 8, 0.6], [221, 0.2, 1.5, 7, 0.5], [224, 2.6, 4, 7, 0.4], [245, 5, 6.4, 8, 0.5], [247, 1.7, 3, 8, 0.5], [188, 5.7, 7, 5, 0.5]], C.ink, wet); arcs(g, [[262, 0.3, 1.2, 7, 0.3], [268, 2, 3.1, 8, 0.4], [264, 4, 5, 7, 0.3]], mid, dry);
    }, [-284, -284, 284, 284]);
    // the light that got bent over the top
    const halo = (mid, core, glint) => bake((g) => {
      seed(115200); const tongues = (n, len, w, r, color, curve) => { const o = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; o.push(`${Math.cos(a) * r},${Math.sin(a) * r}`); } feather(o.join(' '), { n, len, w, flat: 1, curve }).fill(g, color); };
      tongues(46, [20, 62], 26, 150, C.ink, 0.35); tongues(40, [16, 48], 18, 148, mid, 0.35);
      arcs(g, [[153, 0, 6.5, 34, 0.5]], C.ink, wet); arcs(g, [[156, 0, 3.4, 24, 0.5], [156, 3, 6.6, 26, 0.5]], mid, wet); arcs(g, [[146, 0.4, 2.6, 15, 0.5], [147, 2.3, 4.8, 17, 0.4], [146, 4.5, 6.9, 15, 0.6]], core, dry); arcs(g, [[134, 0, 3.4, 7, 0.5], [134, 3.1, 6.5, 7.5, 0.5]], glint, wet); arcs(g, [[165, 0.8, 2, 6, 0.4], [164, 3.6, 5.2, 6, 0.5]], C.ink, wet);
    }, [-216, -216, 216, 216]);
    /* the way down. a spiral of this kind looks the same at every size, so turning it is falling into it: one set of strokes, drawn three times inside itself */
    seed(115400); const blade = (a0, w, r1, long, o) => brush(Array.from({ length: 10 }, (_, i) => { const u = i / 9, r = r1 * Math.pow(0.3, u), a = a0 - long * u; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)},${(w * r / 126 * Math.min(1, 0.08 + i * 0.4)).toFixed(1)}`; }).join(' '), o), five = (n) => [0, 1, 2, 3, 4].filter((i) => !n || i % 2 === n - 1).map((i) => i / 5 * TAU);
    const blades = (w) => merge(...five().map((a, i) => blade(a, w + 6 * hash(i * 3), 125, 2.5, { rough: 1.6, step: 9 })));
    E.well = { dusk: blades(50), night: blades(70), fine: merge(...five(1).map((a) => blade(a + 0.6, 9, 119, 2.1, { rough: 0.9, step: 9 }))), spark: merge(...five(2).map((a) => blade(a + 0.56, 6.5, 119, 1.8, { rough: 0.7, step: 9 }))) };
    E.late = []; E.disk = [disk(C.deep, C.hot, C.accent, C.pale), disk(C.deep, C.deep, C.pale, C.accent)]; E.halo = [halo(C.hot, C.accent, C.pale), halo(C.deep, C.pale, C.accent)]; E.late.push(E.disk[1], E.halo[1]); E.sprites = E.sprites.filter((x) => !E.late.includes(x));
    E.palm = form('-17,8 -21,-12 -13,-29 3,-35 18,-27 22,-8 15,9 0,16', { w: [1.6, 3], shade: 2.6, rough: 0.5 });
    E.planet = bake((g) => {                                            // Pluto. it never got over it, and now look
      brush(bow(40, 2.75, 6.7, 8, 0.5, 0.3), { rough: 0.5 }).fill(g, C.ink); brush(bow(40, 2.8, 6.65, 4.4, 0.5, 0.3), { rough: 0.4 }).fill(g, C.pale);
      const f = form('-25,0 -18,-18 0,-25 18,-18 25,0 18,18 0,25 -18,18', { w: [2.4, 5] }); f.draw(g, C.hot, C.ink); f.within(g, () => { brush('-30,-9,7 0,-5,8 30,-11,6', { rough: 1 }).fill(g, C.accent); brush('-30,9,4 0,12,5 30,6,4', { rough: 1 }).fill(g, C.accent); blot('8,-30! 14,-6 8,14 -8,30! 40,40! 40,-30!').fill(g, C.ink); });
      brush(bow(40, -0.3, 3.5, 9, 0.5, 0.3), { rough: 0.5 }).fill(g, C.ink); brush(bow(40, -0.2, 3.4, 5, 0.5, 0.3), { rough: 0.4 }).fill(g, C.pale);
    }, [-50, -36, 50, 36]);
  }
  /* a moon, R how big. the lid is its own shadow, so it wanes when it is bored and is new when it blinks. e, f 1 left / -1 right, k how far open, roll how far it has turned, hue the palette when it is not at home */
  const CRATERS = [[-0.6, 0.24, 0.17], [0.16, 0.68, 0.12], [0.62, -0.3, 0.14], [-0.16, -0.66, 0.11]];
  function moon(g, x, y, R, e, f, k, pupil, look, ouch, roll, hue = C) {
    const mid = (e.low - e.up) / 2, up = lerp(-mid, e.up, k), low = lerp(mid, e.low, k), edge = R + 0.6, c = Math.cos(roll), d = Math.sin(roll);
    dot(g, x, y, R + 5, R + 5, hue.ink); dot(g, x + 1.6, y + 2.2, R, R, hue.hot); dot(g, x - 0.8, y - 1, R - 0.6, R - 0.6, hue.pale); for (const [a, b, r] of CRATERS) dot(g, x + (a * c - b * d) * R, y + (a * d + b * c) * R, r * R, r * R * 0.86, hue.accent);
    if (ouch > 0.5) { for (const v of [-1, 1]) line(g, [[x - f * R * 0.52, y + v * R * 0.46, 2.6], [x - f * R * 0.05, y + v * R * 0.24, 7.4], [x + f * R * 0.44, y, 6.6]], hue.ink); return; }
    if (pupil > 0.05) { const px = x + look.x * R * 0.36, py = y + (low - up) * R * 0.34 + look.y * R * 0.26; twinkle(g, px, py, R * 0.5 * pupil, hue.ink, 0.3); dot(g, px, py, R * 0.17 * pupil, R * 0.17 * pupil, hue.ink); }
    at(g, x, y, e.rot * f, 1, () => { for (const [v, top] of [[up, 1], [low, 0]]) if (v < 0.97) for (const [o, col] of [[3.6, hue.ink], [0, hue.deep]]) {
      const h = v * R - o; g.beginPath(); g.ellipse(0, 0, edge, edge, 0, top ? Math.PI : 0, top ? TAU : Math.PI); g.ellipse(0, 0, edge, Math.abs(h), 0, top ? (h > 0 ? TAU : 0) : Math.PI, top ? Math.PI : h > 0 ? 0 : TAU, h > 0); g.fillStyle = col; g.fill();
    } });
  }
  /* four fingers and a thumb with a joint too many, all of it light: every finger ends in a star. returns the tip of the first one */
  const LIMB = C.pale, DUST = C.hot, limb = (g, q, o) => { tube(g, q, C.deep, o); tube(g, q.map(([x, y, w]) => [x + w * 0.12, y - w * 0.07, w * 0.74]), LIMB, { w: [0, 0], step: 16 }); };       // light on one side, evening on the other
  const RIM = { ink: C.ink, w: [2, 4.8], shade: 2.6 }, BASE = [[-13, -23], [-3, -31], [9, -30], [18, -20]], BONES = [0.96, 1.12, 1.04, 0.84];
  const spark = (g, x, y, r, rot = 0.2) => { twinkle(g, x, y, r + 4, C.ink, rot); twinkle(g, x, y, r, C.accent, rot); };
  function longHand(g, x, y, rot, size, h) {
    let tip = null;
    at(g, x, y, rot, size, () => {
      const finger = (bx, by, a, c, len, w) => { const q = [[bx * 0.45, by * 0.4 - 2, w * 0.8]]; let px = bx, py = by; for (const [l, b] of [[36, 0], [32, 0.62], [28, 1.06], [22, 0.9]]) { a -= c * b * 1.24; px += Math.sin(a) * l * len; py -= Math.cos(a) * l * len; q.push([px, py, w * [0.98, 0.92, 0.76, 0.4][q.length - 1]]); } limb(g, q, { ...RIM, step: 11, blunt: 1.5 }); dot(g, q[2][0] + 1, q[2][1], 2, 2, DUST); spark(g, px, py, 7, a); return [px, py]; };
      E.palm.black(g, C.ink); for (let i = 3; i >= 0; i--) { const q = finger(BASE[i][0], BASE[i][1], (h.lean || 0) + h.spread * (i - 1.3) * 0.24, h.curl[i], BONES[i], 14.6); if (!i) tip = q; }
      E.palm.inn.fill(g, LIMB); dot(g, 0, 13, 9.4, 9, LIMB);      // nobody can see where it has been put together
      finger(-14, -2, h.thumb, -0.36, 0.7, 14); dot(g, -8, 2, 7, 6, LIMB); for (const [a, b, r] of [[-3, -12, 1.6], [7, -19, 1.2], [10, -3, 1.8], [-4, 8, 1.1]]) dot(g, a, b, r, r, DUST);
    });
    const c = Math.cos(rot) * size, d = Math.sin(rot) * size; return [x + tip[0] * c - tip[1] * d, y + tip[0] * d + tip[1] * c];
  }
  /* an arm of light, as long as it needs to be. what is not in the light is evening, and there are stars in it */
  function starArm(g, q) { tube(g, q, LIMB, { ...RIM, w: [2.2, 5], step: 12, inside: (c, z, n) => {
    combed(c, z, n, 0.12, C.deep, 5); for (let i = 2; i < z.length - 1; i += 2) { const u = hash(i * 13) * 0.32, x = z[i][0] + n[i][0] * z[i][2] * u, y = z[i][1] + n[i][1] * z[i][2] * u, r = z[i][2] * (0.06 + 0.05 * hash(i * 7)); if (i % 6 === 2) twinkle(c, x, y, r * 3.4, i % 4 ? C.accent : DUST, i); else dot(c, x, y, r, r, DUST); } } }); }
  /* what there is to see down there: a light on a long flex, a desk, and a chair. It has kept you a seat.
     Every so often the bulb goes, and when it comes back on something is not where it was. The chair that flies out when it is hit was this one: until the bulb goes again there is
     none. k 0..1 lit, a how far the lamp has swung: the light goes with it, the furniture does not */
  const SEAT = [0, 0, 1, 2, 0, 3], BULB = 6.6;
  function seat(g, t, k, a, dead) {
    if (k < 0.04) return; const every = BULB, u = t % every, n = Math.floor(t / every), who = n === E.took ? 4 : SEAT[n % SEAT.length], on = k > 0.5 && !dead && !(u < 0.16 || (u > 0.24 && u < 0.3) || u > every - 0.5 && u < every - 0.4 || u > every - 0.16);
    if (on) {
      at(g, 0, -122, a, 1, () => { g.fillStyle = C.accent; g.beginPath(); g.moveTo(-8, 56); g.lineTo(-52, 154); g.quadraticCurveTo(0, 178, 52, 154); g.lineTo(8, 56); g.closePath(); g.fill(); }); dot(g, -156 * Math.sin(a), 34, 41, 8, C.pale);
      const q = (list, w) => { g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.beginPath(); for (const p of list) p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
      q([[[8, 2], [38, 2]], [[12, 2], [10, 34]], [[34, 2], [36, 34]], [[12, 12], [34, 12]]], 4.6); g.fillStyle = C.pale; g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(14, 0); g.lineTo(18, -8); g.lineTo(33, -8); g.lineTo(31, 0); g.closePath(); g.fill(); g.stroke();
      if (who === 3) q([[[-34, 32], [-8, 28]], [[-8, 28], [-12, 8]], [[-30, 32], [-32, 14]], [[-20, 30], [-14, 14], [-2, 6], [2, 26]]], 4.6);       // it has fallen over. or been pushed
      else if (who < 4) q([[[-27, -14], [-23, 14], [-4, 14]], [[-23, 14], [-26, 35]], [[-5, 14], [-3, 35]], [[-26, -5], [-24, -5]]], 5);
      if (who === 1 || who === 2) {                                  // a school jumper, a parting, a pencil. you would know them anywhere
        g.fillStyle = C.ink; g.beginPath(); g.moveTo(-23, 15); g.bezierCurveTo(-25, -4, -20, -14, -10, -15); g.bezierCurveTo(0, -14, 3, -2, 3, 15); g.closePath(); g.fill(); dot(g, -8, -24, 10.5, 11, C.ink); q([[[-6, -6], [6, 3], [18, -3]], [[0, 14], [6, 18], [5, 33], [10, 34]]], 5.4); q([[[18, -3], [22, -13]]], 2);
        if (who === 2) for (const x of [-12, -4]) dot(g, x, -24, 1.8, 2.6, C.pale);       // and you are looking back
      }
    }
    at(g, 0, -122, a, 1, () => {
      line(g, [[0, 0, 3], [0, 48, 3]], C.accent); if (on) dot(g, 0, 58, 7, 8, C.pale);
      g.fillStyle = on ? C.hot : C.deep; g.beginPath(); g.moveTo(-5, 40); g.lineTo(5, 40); g.lineTo(17, 58); g.lineTo(-17, 58); g.closePath(); g.fill();
    });
  }
  /* the inside. it is a long way down and everything is going there: three terraces, each a little nearer to where it is looking, the stars that are falling past them, and the light at the end */
  const DOWN = [1, 0.7, 0.47], SWELL = [0, 0.07, 0.17], GAPE = [0, 0.2, 0.62];
  function deep(g, t, w, i, vx, vy, p, lamp, dead) {
    const [band, fine, lit] = i ? [C.hot, C.deep, C.accent] : [C.deep, C.hot, C.pale];
    DOWN.forEach((k, n) => { const q = k * (1 + SWELL[n] * p.gulp * (1 + 0.3 * Math.sin(t * 31 - n * 2)) + GAPE[n] * p.burp), x = vx * n / 2, y = vy * n / 2, r = 128 * q; if (n) dot(g, x + 2.6, y + 3.4, r, r, lit); const night = i && !n; dot(g, x, y, r, r, C.ink); if (!night) dot(g, x, y, r * 0.945, r * 0.945, band); at(g, x, y, w * (0.34 + 0.14 * n) + n, q, () => { if (night) return E.well.dusk.fill(g, band); E.well.fine.fill(g, fine); E.well.spark.fill(g, lit); E.well[n ? 'night' : 'dusk'].fill(g, C.ink); }); });
    for (let j = 0; j < 9; j++) { const u = (w * 0.17 + j * 0.618) % 1, r = 116 * Math.pow(0.36, u), a = j * 2.4 + 2.3 * u, x = vx * u + Math.cos(a) * r, y = vy * u + Math.sin(a) * r, z = r / 116; if (j % 3) line(g, [[x, y, 4.4 * z], [vx * u + Math.cos(a - 0.12) * r * 1.05, vy * u + Math.sin(a - 0.12) * r * 1.05, 0.6]], j % 2 ? C.pale : C.accent); else twinkle(g, x, y, 9 * z + 1.5, C.pale, a); }
    const r = 47 * (1 + 0.24 * p.gulp + 0.85 * p.burp); dot(g, vx, vy, r + 5, r + 5, C.ink); dot(g, vx + 0.6, vy + 0.8, r + 1.6, r + 1.6, i ? C.pale : C.hot); dot(g, vx - 1.4, vy - 2, r - 0.6, r - 0.6, C.ink);
    at(g, vx, vy + 14, 0, 0.52, () => seat(g, t, p.lamp, lamp, dead));
  }
  /* phase two: it was never empty. it was hungry. the teeth are in the ring, all the way round, and there is nobody they belong to. k 1 out, 3 they meet */
  const TEETH = 17;
  function teeth(g, t, w, k, shiver) {
    const T = []; for (let i = 0; i < TEETH; i++) { const a = (i + 0.16 * hash(i * 5)) / TEETH * TAU - w * 0.05, l = Math.min(122, k * (33 + 11 * hash(i * 7) + 4 * Math.sin(t * 2.1 + i * 1.7)) + shiver * 5 * Math.sin(t * 38 + i * 2.3)), b = 0.15 + 0.02 * hash(i * 3); T.push([a, b, 133, 133 - l]); }
    const path = (f, o) => { g.beginPath(); for (const [a, b, R, r0] of T) { const r = r0 - o * 1.7, p = b + o / R, m = (R + r) / 2; g.moveTo(Math.cos(a - p * f) * R, Math.sin(a - p * f) * R); g.quadraticCurveTo(Math.cos(a - p * 0.5 * f) * m, Math.sin(a - p * 0.5 * f) * m, Math.cos(a + 0.05) * r, Math.sin(a + 0.05) * r); g.quadraticCurveTo(Math.cos(a + p * 0.62) * m, Math.sin(a + p * 0.62) * m, Math.cos(a + p) * R, Math.sin(a + p) * R); g.closePath(); } g.fill(); };
    g.fillStyle = C.ink; path(1, 5); g.fillStyle = C.pale; path(1, 0); g.fillStyle = C.ink; path(-0.3, 0);
  }

  /* the moons go round the drain: half a turn whenever nothing is on, all the way round when they have been hit. they change places in the dark, so nobody sees them do it.
     returns how far round they are, counted in half turns and never back */
  const SWIMS = { idle: 1, smug: 1, think: 1, hurt: 1 };
  function swim(t, s, idle, hold) {
    const q = E.swim, go = (n, wait, d) => { q.from = n > 1 ? Math.round(q.at || 0) : q.at || 0; q.to = Math.floor(q.from + 0.5) + n; q.t = t + wait; q.d = d; };
    if (t < q.last || q.last === undefined) { q.t = t - 9; q.from = q.to; } q.last = t;
    if (s.mood === 'hurt' && s.moodT < q.mt) go(2, Math.max(0, hold + 0.12 - s.moodT), 0.62); q.mt = s.mood === 'hurt' ? s.moodT : 9; if (idle && t > q.t + q.d + 3.9) go(1, 0, 1.05); else if (!SWIMS[s.mood] && t < q.t + q.d && q.d > 0.2) { q.from = q.at; q.t = t; q.d = 0.2; }      // something is up: get there
    return (q.at = lerp(q.from, q.to, smooth(0, 1, (t - q.t) / q.d)));
  }
  function boss(g, t, s) {
    s = leaving(s, t);
    const p = pit(s, t), w = S.rot, e = s.enraged, dark = e > 0.5, calm = s.calm ? 0 : 1, blow = s.hurt * s.hurt, idle = s.mood === 'idle', hurt = s.mood === 'hurt';
    const hush = idle ? F.beat(t, 9.2, 3.8, 0.5, 0.1, 3) * calm * (1 - Math.min(1, p.bead * 2)) : 0;       // the unsettling idle: it comes closer, very evenly, and looks at you instead of the page
    const breath = Math.sin(t * 0.8), cx = MID[0] + p.x + Math.sin(t * 0.43) * 5, cy = MID[1] + p.y + breath * 4 + hush * 12, seen = E.look(s, t, cx, cy), look = { x: lerp(lerp(seen.x, p.lead[0], p.lead[2]), 0, hush), y: lerp(lerp(seen.y, p.lead[1], p.lead[2]), 0.1, hush) };
    const size = p.size * (1 + breath * 0.012 + hush * 0.16 + s.beat * 0.015 - blow * 0.08), grown = clamp((e - 0.45) * 2), jaw = lerp(Math.max(p.jaw, grown * (1 + 0.12 * breath)) * (1 + s.talk * 0.4 * Math.abs(Math.sin(t * 9))) * (1 - 0.5 * p.zip), 3, p.bite * grown), vx = look.x * 13, vy = -12 + look.y * 8, lamp = E.lamp(t, p.kick + Math.sin(t * 1.1) * 0.05);
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, 0);
    orbit(g, w, false, p.out + blow * 0.2, e);
    if (size > 0.02) {
      if (p.jet > 0.04) jets(g, t, cx, cy, p.jet, p.tilt);
      const hum = s.talk * Math.sin(t * 34) * 0.035, wob = (p.wob + blow * 1.4 + s.talk * 0.35) * calm;
      at(g, cx, cy, 0, size, () => {
        const flat = p.flat + e * 0.24 + breath * 0.012, plate = (front) => { g.save(); g.rotate(p.tilt + Math.sin(t * 0.37) * 0.03 + (front ? 1 : -1) * p.bend); g.beginPath(); front ? g.rect(-460, 0, 920, 420) : g.rect(-460, -420, 920, 420); g.clip(); g.scale(p.wide + hum, flat * p.wide); g.rotate(w * 0.9); E.disk[dark ? 1 : 0].draw(g); g.restore(); };
        const hoop = (k, i, v) => { g.save(); g.rotate(-w * 0.22 * v); g.scale(k * (1 + 0.02 * wob * Math.sin(t * 19)), k); E.halo[i].draw(g); g.restore(); };
        g.scale(1 + 0.8 * p.press + 0.012 * wob * Math.sin(t * 23), 1 - p.press);
        if (dark) hoop(1.34 * smooth(0.5, 0.8, e), 0, -1.4);               // in phase two there is a second ring
        plate(false); deep(g, t, w, dark ? 1 : 0, vx, vy, p, lamp, hurt && (s.moodT < 0.05 || (s.moodT > 0.12 && s.moodT < 0.17)));
        if (jaw > 0.05) teeth(g, t, w, jaw, Math.min(1, blow + p.wob * 0.3) * calm); hoop(1, dark ? 1 : 0, 1);
        // ---- the moons
        const round = swim(t, s, idle && !hush && p.bead < 0.1, held(voidHit(s.moodT, s))), part = round - Math.floor(round), swap = Math.floor(round + 0.5) % 2, shut = p.ouch > 0.5 || hush > 0.02 ? 0 : Math.max(SWIMS[s.mood] ? F.blink(t, 4.7, 1.3) : 0, blow > 0.6 && !hurt ? 1 : 0), k = (1 - shut) * (1 - pulse(part, 0.02, 0.26, 0.74, 0.98)), li = p.lean + Math.sin(t * 0.61) * 0.07, lc = Math.cos(li), ld = Math.sin(li);
        const wide = (q) => (hush ? F.mix(q, { ...FULL, up: 0.8 }, hush) : dark && idle ? F.mix(q, CROSS, 0.75 * (1 - p.bead)) : q), here = [];
        for (const f of [1, -1]) {
          const q = wide(f > 0 ? p.eye : p.eye2), R = ((f > 0) !== !!swap ? 34 : 28) * q.r, a = (part > 0.5 ? part - 1 : part) * Math.PI, X = -f * q.x, Y = q.y, c = Math.cos(a), d = Math.sin(a);
          const u = X * c, v = X * d * 0.66, x = u * lc - v * ld + look.x * 8, y = Y * lerp(1, 0.4, Math.abs(d)) + u * ld + v * lc + look.y * 7 + breath * 2;
          moon(g, x, y, R, q, f, k, Math.max(p.pupil, hush), { x: lerp(look.x, 1.1 * f, p.cross), y: lerp(look.y, 0.5, p.cross) }, p.ouch, a + f * 0.3); here.push([x, y, R]);
        }
        if (p.bead > 0.1) { const v = (t * 0.36) % 1, z = Math.pow(clamp((v - 0.3) / 0.7), 2), b = 3.7 + z * 5.4, r = lerp(112, 14, z); F.drop(g, Math.cos(b) * r, Math.sin(b) * r, 11 * p.bead * Math.min(1, v * 6) * (1 - 0.8 * z), z > 0.02 ? b + Math.PI / 2 + 0.3 : Math.PI / 2, C.pale, C.ink); }      // it sweats, and then it has that back
        plate(true);
        if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: here, mouth: [0, 62, 52], chin: [0, 112], brow: [0, -84, 54], top: [0, -118, 96, 66], k: 1.5 });
      });
      if (p.burp > 0.05) spit(g, t, s, cx + vx * size, cy + vy * size, size, p.burp, dark);
    } else twinkle(g, cx, cy, 60 * Math.max(0, 1 - (s.moodT - 2.42) * 2.4), C.pale, t);
    orbit(g, w, true, p.out + blow * 0.2, e); if (size > 0.02 && p.sign > 0.03) board(g, t, cx, cy, size, p);
    // ---- the other hand
    if (p.big > 0.04) {
      const sway = Math.sin(t * 0.9) * 5 * (p.grip ? 0.3 : 1), x = p.hand[0] + Math.sin(t * 0.7) * 4, y = p.hand[1] + sway; starArm(g, [[cx + p.root[0], cy + 196 + p.root[1], 1], [lerp(cx + p.root[0], p.elbow[0], 0.6), lerp(p.root[1], p.elbow[1], 0.6) + 26, 17], [p.elbow[0], p.elbow[1] + sway * 0.5, 24], [lerp(p.elbow[0], x, 0.6) + 8, lerp(p.elbow[1], y, 0.6), 23], [x, y + 8, 21]].map((q) => [q[0], q[1], q[2] * Math.min(1, p.big)]));
      const tip = longHand(g, x, y, p.turn + Math.sin(t * 0.8) * 0.04, p.big * 0.94, p), [px, py, pk] = p.planet; if (pk > 0.04) at(g, lerp(px, tip[0], clamp(p.held)), lerp(py, tip[1] - 25 * pk, clamp(p.held)), -0.25 + Math.sin(t * 1.9) * 0.14, pk, () => { E.planet.draw(g); const q = (t * 1.4) % 1; dot(g, lerp(-16, 16, q), -2 + Math.sin(q * Math.PI) * 4, 4 * Math.sin(q * Math.PI), 5 * Math.sin(q * Math.PI), C.ink); });
    } else if (p.planet[2] > 0.04) at(g, p.planet[0], p.planet[1], t, p.planet[2], () => E.planet.draw(g));
    g.restore();
  }
  /* lost property. in phase two there are teeth in it */
  function spit(g, t, s, x, y, z, b, dark) {
    E.took = Math.floor(t / BULB); const u = 1 - b, M = [x, y], cast = Object.keys(S.trash);
    for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * 0.42, r = 46 + 330 * Math.pow(u, 0.6) * (0.8 + 0.3 * Math.abs(hash(i * 3))); line(g, [[M[0] + Math.cos(a) * r * 0.55, M[1] + Math.sin(a) * r * 0.5, 1], [M[0] + Math.cos(a) * r * 0.85, M[1] + Math.sin(a) * r * 0.75, 12 * b], [M[0] + Math.cos(a) * r, M[1] + Math.sin(a) * r * 0.9, 1]], i % 2 ? C.accent : C.pale); }
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.52, v = 380 + 120 * hash(i * 7), X = M[0] + Math.cos(a) * v * u, Y = M[1] + Math.sin(a) * v * u + 420 * u * u; at(g, X, Y, i + t * 5 * (i % 2 ? 1 : -1), 0.55 + 1.1 * u, () => { if (i === 2) chair(g); else if (dark && i !== 4) { g.beginPath(); g.moveTo(-15, -30); g.quadraticCurveTo(2, -36, 16, -28); g.quadraticCurveTo(16, 10, 5, 40); g.quadraticCurveTo(-12, 12, -15, -30); g.closePath(); g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.pale; g.fill(); } else S.trash[cast[i % cast.length]].draw(g); }); }
  }
  function chair(g) { for (const [w, c] of [[17, C.ink], [8, C.accent]]) { g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = c; g.beginPath(); for (const p of [[[-20, -46], [-16, 0], [20, 0]], [[-16, 0], [-20, 40]], [[20, 0], [23, 40]], [[-19, -26], [-18, -26]]]) p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); } }
  /* it is a very polite sign */
  function board(g, t, x, y, z, p) {
    const k = p.sign, sway = Math.sin(t * 7) * 0.05, w = 96, sorry = p.say > 0.5, m = sorry ? 0.94 : 1, Y = y + (sorry ? 74 : 42) * z; for (const d of [-1, 1]) for (const [q, c] of [[7, C.ink], [3, C.accent]]) line(g, [[x + d * 5, y - 126 * z, q], [x + d * 62, Y + 6, q]], c);
    at(g, x, Y - 40, sway - 0.03, m * Math.max(0.06, k), () => { g.translate(0, 82); for (const [e, c] of [[7, C.ink], [0, C.pale], [-6, C.hot], [-10, C.pale]]) { g.fillStyle = c; g.fillRect(-w - e, -40 - e, w * 2 + e * 2, 80 + e * 2); } for (const d of [-1, 1]) { dot(g, d * 62, -33, 5, 5, C.ink); } letters(g, sorry ? 'SORRY' : 'CLOSED', 0, 5, sorry ? 39 : 35, 0, sorry ? C.deep : C.hot, 'Display'); }, m);
  }
  /* it has eaten too quickly */
  function jets(g, t, x, y, k, tilt) {
    g.save(); g.beginPath(); g.rect(-600, -900, 1200, 904); g.clip();
    for (const d of [-1, 1]) at(g, x, y, 0.62 + tilt * 0.5, 1, () => { g.scale(1, d); for (const [w, col] of [[1.24, C.ink], [1, C.hot], [0.62, C.accent], [0.3, C.pale]]) { g.beginPath(); g.moveTo(-14 * w, 0); for (let i = 1; i <= 7; i++) { const u = i / 7; g.lineTo(-(16 + 92 * u * u) * w * k - 7 * Math.sin(t * 26 + i * 2) * w, -u * 520 * k); } for (let i = 7; i >= 1; i--) { const u = i / 7; g.lineTo((16 + 92 * u * u) * w * k + 7 * Math.sin(t * 24 + i * 2.4) * w, -u * 520 * k); } g.lineTo(14 * w, 0); g.fillStyle = col; g.fill(); } });
    g.restore();
  }
  /* during the change: every light in the room goes into the telescope, and then the room does */
  function morphBeat(g, t, p) {
    const u = (p - 0.16) / 0.18; if (u < 0 || u > 1) return; const x0 = 60, y0 = -96;
    for (let i = 0; i < 34; i++) { const k = clamp(u * 1.5 - 0.5 * ((i * 0.618) % 1)); if (k <= 0 || k >= 1) continue; const r = lerp(460, 16, k * k), a = i * 2.4 + k * k * 1.7, l = 0.1 + 0.34 * k; line(g, [[x0 + Math.cos(a) * r, y0 + Math.sin(a) * r * 0.9, 1], [x0 + Math.cos(a - l * 0.4) * r * 1.16, y0 + Math.sin(a - l * 0.4) * r * 1.04, 3 + 8 * k], [x0 + Math.cos(a - l) * r * 1.5, y0 + Math.sin(a - l) * r * 1.35, 0.5]], [C.accent, C.pale, C.hot][i % 3]); }
    const z = clamp((u - 0.55) / 0.45); if (z > 0) for (const [q, w, col] of [[1, 34, C.ink], [1, 20, C.hot], [0.94, 8, C.accent]]) ring(g, x0, y0, Math.max(1, lerp(430, 8, z * z) * q), w * (1 - z * 0.5), col);
  }

  /* it holds the corner the way a spider would, if the spider had been well brought up */
  function bossHand(g, t, s) {
    s = leaving(s, t);
    const p = pit(s, t), up = smooth(0, 1, Math.max(s.lift, s.mood === 'dying' ? smooth(0.4, 1.2, s.moodT) : 0)); if (up > 0.985) return;
    const q = corner(70, 0), cx = MID[0] - 96, cy = MID[1] + 66, k = 1 - up, X = (x) => lerp(cx, x, k), Y = (y) => lerp(cy, y, k * (2 - k)), hang = Math.sin(t * 0.8) * 2.4, px = X(q.x + 4), py = Y(q.y - 84 + hang), idle = s.mood === 'idle' ? 1 : 0, dig = (p.grip + s.hurt) * 3;
    const roll = (i) => { const u = ((t * 0.42) % 1) * 5.2 - i * 0.42; return idle && u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; }, TIP = [[-50, 34, -40], [-17, 43, -17], [17, 41, 15], [48, 30, 38]];
    if (up < 0.3) TIP.forEach(([x, y], i) => dot(g, q.x + x + 8, q.y + y + 2 - roll(i) * 5, 12, 5.5, C.ink, 0.2));
    starArm(g, [[cx, cy, 1], [lerp(cx, px, 0.5) - 2 * k, Math.min(cy, py) - 34 * k, 13 * k + 1], [px - 16 * k, py - 50 * k, 20 * k + 1.6], [px - 10 * k, py - 22 * k, 24 * k + 2], [px - 2 * k, py + 2 * k, 26 * k + 2]]);
    const palm = (what) => at(g, px, py + 10 * k, Math.PI, 1.1 * k + 0.04, () => what.fill(g, what === E.palm.inn ? LIMB : C.ink)); palm(E.palm.out);
    for (const i of [0, 3, 1, 2]) {
      const [x, y, out] = TIP[i], r = roll(i) * 15, sx = px + (i - 1.5) * 9 * k, sy = py + 14 * k, tx = X(q.x + x), ty = Y(q.y + y - r + dig), kx = X(q.x + 4 + out * 1.36), ky = Y(q.y - 56 - r * 0.6 + Math.abs(i - 1.5) * 9 + Math.sin(t * 0.9 + i) * 1.4), jx = X(q.x + x * 1.06 + out * 0.1), jy = Y(q.y - 8 - r * 0.8);
      limb(g, [[sx, sy, 16 * k + 1], [kx, ky, 14.5 * k + 1.4], [jx, jy, 12 * k + 1.2], [tx, ty, 6.6 * k + 0.8]], { ...RIM, step: 11, blunt: 1.4 }); if (k > 0.5) { spark(g, tx, ty, 8 + 5 * roll(i)); for (const [a, b] of [[kx, ky], [jx, jy]]) line(g, [[a - 5, b + 3, 0.5], [a, b + 0.5, 2.6], [a + 5, b + 3, 0.5]], DUST); }
    }
    palm(E.palm.inn);
    if (k > 0.4) for (const [a, b, r] of [[-8, -4, 1.8], [5, 4, 1.4], [8, -10, 2], [-3, 12, 1.2]]) dot(g, px + a, py + b, r * k, r * k, DUST);
  }

  /* ================================================================ PULL  (page space)
     telegraph: a small ring of fire round the square, and everything near it leaning in. the mark stays readable.
     attack: one hand comes down over the edge, with a very long finger for every square, and presses once. the squares go in. */
  const PULL = { dur: 1.35, leaves: 0.3, lands: 0.4, hold: 0.17 };
  function buildPull() { seed(116000); Q = { arcs: [brush(bow(47, 0, 1.75, 9, 0.7), { rough: 0.8, step: 3 }), brush(bow(47, 2.1, 3.85, 9, 0.7), { rough: 0.8, step: 3 }), brush(bow(47, 4.2, 5.95, 9, 0.7), { rough: 0.8, step: 3 })], thin: [brush(bow(40, 0.5, 2.3, 4, 0.7), { rough: 0.5, step: 3 }), brush(bow(40, 2.6, 4.4, 4, 0.7), { rough: 0.5, step: 3 }), brush(bow(40, 4.7, 6.5, 4, 0.7), { rough: 0.5, step: 3 })] }; Q.all = merge(...Q.arcs); Q.in = merge(...Q.thin); }
  function eddy(g, x, y, k, turn, a, b) { at(g, x, y, turn, k, () => { g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = C.ink; g.stroke(Q.all.p[BT.Ink.boil % 3]); Q.all.fill(g, a); }); at(g, x, y, -turn * 1.6, k, () => { g.lineWidth = 4; g.strokeStyle = C.ink; g.stroke(Q.in.p[BT.Ink.boil % 3]); Q.in.fill(g, b); }); }
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1;
    a.cells.forEach((c, i) => {
      const z = c.size, pulse = near ? Math.pow(0.5 + 0.5 * Math.sin(t * 6.5), 3) : 0, n = near ? 14 : 7;
      for (let j = 0; j < n; j++) { const u = (t * (near ? 0.75 : 0.3) + j * 0.618) % 1, r = lerp(near ? 1.75 : 1.2, 0.6, u) * z, b = j * 2.4 + u * u * 1.6, l = 0.13 + 0.1 * u; line(g, [[c.x + Math.cos(b) * r, c.y + Math.sin(b) * r, 0.5], [c.x + Math.cos(b + l * 0.6) * r * 0.95, c.y + Math.sin(b + l * 0.6) * r * 0.95, 4.4 * Math.sin(u * Math.PI)], [c.x + Math.cos(b + l * 1.3) * r * 0.86, c.y + Math.sin(b + l * 1.3) * r * 0.86, 0.5]], j % 3 ? C.ink : C.hot); }
      eddy(g, c.x, c.y, z / 100 * (near ? 1.06 - 0.1 * pulse : 0.96), t * (near ? 2.6 : 0.9) + i, near && pulse > 0.6 ? C.pale : C.hot, C.accent);
    });
  }
  const attack = {
    dur: PULL.dur, hit: PULL.lands / PULL.dur,
    draw(g, p, a) {
      const t = p * PULL.dur, h = Stage.view.pageH / 2, up = PULL.lands + PULL.hold, still = Stage.calm ? 0 : 1; if (!a.cells.length) return;
      a.cells.forEach((c, i) => {
        const z = c.size, lag = Math.min(0.05 * i, 0.2), u = t - lag;
        if (u < PULL.lands) { const k = clamp(u / PULL.leaves); eddy(g, c.x, c.y, z / 100 * lerp(1.7, 0.92, k * k), t * 5, C.hot, C.accent); }
        // ---- the hole: opens under the fingertip, eats, and closes behind itself
        if (u >= PULL.lands) {
          const d = u - PULL.lands, open = d < 0.05 ? lerp(0.3, 0.72, d / 0.05) : d < PULL.hold ? 0.5 : lerp(0.5, 0.6, clamp((d - PULL.hold) / 0.25)), shut = 1 - inCubic(clamp((t - PULL.dur + 0.24) / 0.22)), r = z * open * shut;
          if (r > 0.6) {
            const suck = clamp((d - 0.02) / 0.7), Z = 22; for (let j = 0; j < Z; j++) { const q = (suck * 2.3 + j * 0.618) % 1, on = Math.sin(clamp(d / 0.74) * Math.PI), rr = lerp(2.7, 0.4, Math.pow(q, 0.8)) * z, b = j * 2.4 + q * q * 2.6, l = 0.16 + 0.26 * q; if (on < 0.05) continue; line(g, [[c.x + Math.cos(b) * rr, c.y + Math.sin(b) * rr, 0.5], [c.x + Math.cos(b + l * 0.6) * rr * 0.92, c.y + Math.sin(b + l * 0.6) * rr * 0.92, z * 0.1 * on * Math.sin(q * Math.PI)], [c.x + Math.cos(b + l * 1.3) * rr * 0.78, c.y + Math.sin(b + l * 1.3) * rr * 0.78, 0.5]], [C.ink, C.deep, C.ink, C.hot][j % 4]); }
            for (const [q, col] of [[1.42, C.ink], [1.3, C.hot], [1.12, C.accent], [1.02, C.ink]]) { g.beginPath(); for (let j = 0; j < 26; j++) { const b = j / 26 * TAU, w = 1 + (q > 1.05 ? 0.07 * hash(j * 7 + Math.floor(t * 16)) * still : 0) + 0.03 * Math.sin(b * 3 + t * 18); g.lineTo(c.x + Math.cos(b) * r * q * w, c.y + Math.sin(b) * r * q * w); } g.closePath(); g.fillStyle = col; g.fill(); }
            if (d < 0.22) { const k = outCubic(d / 0.22); ring(g, c.x, c.y, z * lerp(0.6, 1.9, k), 13 * (1 - k), C.ink); ring(g, c.x, c.y, z * lerp(0.5, 1.8, k), 6 * (1 - k), C.hot); }
          }
        }
      });
      // ---- the hand. there is only one, and it has a finger for every square
      const drop = (u) => (u < PULL.leaves ? 0 : u < PULL.lands ? Math.pow((u - PULL.leaves) / (PULL.lands - PULL.leaves), 2) : u < up ? 1 : 1 - smooth(up, up + 0.3, u)), k = Math.max(drop(t), drop(t - 0.03)); if (k <= 0.01) return;
      const list = a.cells.map((c, i) => ({ c, u: t - Math.min(0.05 * i, 0.2) })).slice(0, 5).sort((p, q) => p.c.x - q.c.x || q.c.y - p.c.y), n = list.length, mean = list.reduce((m, q) => m + q.c.x, 0) / n, first = Math.min(...list.map((q) => q.c.y)), thin = 0.45 + 0.55 * k;
      const sx = lerp(a.from.x, mean, 0.2) + 24, X = lerp(sx, mean, k), Y = lerp(a.from.y + 40, first + 4, k), bend = 46 * Math.sin(k * Math.PI) + 16, L = Math.hypot(X - sx, Y - a.from.y), wx = lerp(sx, X, n > 1 ? 1 : 0.6) + 10, wy = Y - Math.min(L * 0.34, 118), s = Math.min(1, L / 200);
      starArm(g, [[a.from.x, a.from.y, 1], [lerp(a.from.x, sx, 0.8) + bend, lerp(a.from.y, Y, 0.24), 24 * thin], [lerp(sx, wx, 0.6) + bend * 0.8, lerp(a.from.y, wy, 0.66), 36 * thin], [wx, wy, 34 * thin]]);
      for (let j = 3; j >= n; j--) { const o = 8 + j * 11; limb(g, [[wx + (j - 1) * 9 * s, wy + 2, 19 * thin], [wx + (o + 14) * s, wy + 24 * s, 18 * thin], [wx + (o + 6) * s, wy + 50 * s, 16 * thin], [wx + (o - 12) * s, wy + 48 * s, 11 * thin]], { ...RIM, step: 7, blunt: 1.2 }); }
      if (n < 5) limb(g, [[wx - 14 * s, wy + 4, 20 * thin], [wx - 40 * s, wy + 22 * s, 17 * thin], [wx - 34 * s, wy + 50 * s, 10 * thin]], { ...RIM, step: 7 });
      const reach = list.map(({ c, u }, i) => {
        const o = i - (n - 1) / 2, q = Math.min(k, drop(u)), press = u > PULL.lands && u < up ? Math.sin((u - PULL.lands) * 34) * Math.exp(-(u - PULL.lands) * 13) * 7 : 0, bx = wx - (n > 1 ? 0 : 4 * s) + o * 12 * s, tx = lerp(bx + o * 14, c.x, q), ty = lerp(wy + 34 * s, c.y + 4, q) + press, out = n > 1 ? o * 34 * s * Math.sin(Math.PI * Math.min(1, q * 1.2) * 0.6) : -13 * s;
        return [[bx, wy - 4, (n > 1 ? 22 : 26) * thin], [lerp(bx, tx, 0.3) + out, wy + (ty - wy) * 0.28, 21 * thin], [lerp(bx, tx, 0.75) + out * 0.55, lerp(wy, ty, 0.68), 18 * thin], [tx, ty, 11 * thin]];
      });
      reach.sort((p, q) => q[3][1] - p[3][1]).forEach((q) => { limb(g, q, { ...RIM, w: [2.2, 5], step: 7, blunt: 1.4 }); spark(g, q[3][0], q[3][1], 11, t * 3); });
      if (n > 1) at(g, wx, wy + 2, Math.PI, 0.9 * s, () => E.palm.draw(g, LIMB, C.ink));
    },
  };
  /* the rule of the room: comets run round the track the ring is about to take */
  function twist(g, t, a) {
    const n = a.cells.length; if (n < 4) return; const k = a.size, xs = a.cells.map((c) => c.x), ys = a.cells.map((c) => c.y), o = k * 0.43, x0 = Math.min(...xs) - o, x1 = Math.max(...xs) + o, y0 = Math.min(...ys) - o, y1 = Math.max(...ys) + o, r = k * 0.3, w = x1 - x0, h = y1 - y0;
    const sides = [w - 2 * r, Math.PI / 2 * r, h - 2 * r, Math.PI / 2 * r, w - 2 * r, Math.PI / 2 * r, h - 2 * r, Math.PI / 2 * r], total = sides.reduce((p, q) => p + q, 0);
    const on = (d) => { d = ((d % total) + total) % total; let i = 0; while (d > sides[i]) d -= sides[i++]; const arc = (cx, cy, a0) => { const b = a0 + d / r; return [cx + Math.cos(b) * r, cy + Math.sin(b) * r, b + Math.PI / 2]; }; return [() => [x0 + r + d, y0, 0], () => arc(x1 - r, y0 + r, -Math.PI / 2), () => [x1, y0 + r + d, Math.PI / 2], () => arc(x1 - r, y1 - r, 0), () => [x1 - r - d, y1, Math.PI], () => arc(x0 + r, y1 - r, Math.PI / 2), () => [x0, y1 - r - d, -Math.PI / 2], () => arc(x0 + r, y0 + r, Math.PI)][i](); };
    const lit = WAR ? C.hot : PAPER, gold = WAR ? C.accent : PAPER, ink = WAR ? C.ink : INK, step = (t * 0.72) % 1, go = Math.floor(t * 0.72) + smooth(0.1, 0.62, step), dir = a.dir < 0 ? -1 : 1, rush = Math.sin(clamp((step - 0.1) / 0.52) * Math.PI);
    g.lineWidth = 2; g.strokeStyle = ink; g.setLineDash([3, 8]); g.beginPath(); for (let i = 0; i <= 60; i++) { const q = on(i / 60 * total); g.lineTo(q[0], q[1]); } g.stroke(); g.setLineDash([]);
    for (let i = 0; i < n; i++) {
      const d = (i + go * dir) * total / n, q = on(d), tail = []; for (let j = 0; j < 5; j++) { const z = on(d - dir * j * k * (0.05 + 0.1 * rush)); tail.push([z[0], z[1], (1 - j / 5) * k * 0.105]); } const s = k / 72;
      line(g, tail.map(([x, y, z]) => [x, y, z + 5 * s]), ink); line(g, tail, lit);
      if (i % 3) { dot(g, q[0], q[1], 7.4 * s, 7.4 * s, ink); dot(g, q[0], q[1], 5 * s, 5 * s, gold); } else { twinkle(g, q[0], q[1], 13 * s, ink, t * 2); twinkle(g, q[0], q[1], 8.6 * s, gold, t * 2); }
    }
  }

  /* ================================================================ */
  function build() { L = {}; wet.k.fill(0); wet.t = -1; wet.on = -1; buildRoom(); buildLuna(); buildSpace(); buildHorizon(); buildPull(); for (const k in L) if (k !== 'loud') L[k].paint(); [...U.sprites, ...S.sprites, ...E.sprites].forEach((x) => x.bake()); }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...U.sprites, ...S.sprites, ...E.sprites, ...E.late].forEach((x) => x.free()); R = U = S = E = Q = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.astronomy = { palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, twist, morphBeat };
})(window.BT = window.BT || {});

/* BLEEDTHROUGH: Art. Dot across the desk, and Mona Leer, not for sale.

     STUDIO   the classroom: one baked layer. Every surface has paint on it except the canvas
     DOT      poses, then parts, then draw
     GALLERY  the world: museum wall, the painted valley inside the frame, and phase two's running paint
     MONA     poses, the frame, then parts, then draw
     STROKE   telegraph, attack and the golden frame, in page space
   The echo: one measures you with a thumb, the other has been looking at you for five hundred years. The centre parting,
   the beret (it hangs on the frame), the smear on the left cheek (now a crack, filled with chewing gum) and the
   round spot under the eye cross over. Dot never smiles. Mona has all of the smiles Dot did not use. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, spatter, bristles, Shape } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner } = F, Stage = BT.Stage;

  const C = { ink: '#16100a', deep: '#1f55d6', hot: '#e0288a', accent: '#d9a520', pale: '#f5e6c4' };
  const RED = '#d3231b', RED_D = '#8d0f10';                          // the foe's own color, for what she does to your marks
  const KID = { fill: PAPER, ink: INK, nail: INK, hi: PAPER }, KID2 = { fill: C.pale, ink: INK, nail: C.hot, hi: PAPER };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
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
      const fresh = m !== mood || mt < was - 1e-4, dt = now ? Math.min(4, fresh ? mt : Math.max(t - last, mt - was)) : 0; if (!now) { now = goal; mood = m; was = mt; last = t; since = 9; for (const k of keys) { off[k] = flat(goal[k]).fill(0); vel[k] = off[k].slice(); free[k] = 1; } return now; }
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
     s.flood 0 is ink on paper, 1 is as loud as the gallery. Six things change on the way, the biggest first and the skin last, each in one go: a wet
     front runs out from her face, where you hit her, and is through in a fifth of a second. The first thing it takes is the canvas she never touched */
  const WASH = [0.03, 0.2, 0.37, 0.54, 0.71, 0.88], REACH = [[70, 340], [90, 310], [60, 300], [130, 500], [60, 280], [10, 340]], CANVAS = 0, SMOCK = 1, HAT = 2, ROOM = 3, PAINT = 4, SKIN = 5;
  const wet = { k: [0, 0, 0, 0, 0, 0], t: -1, at: null, on: -1 };
  function seep(g, t, s) {
    const f = s.flood || 0; if (t !== wet.t) {
      const dt = t - wet.t, jump = dt < 0 || dt > 0.3; wet.t = t; wet.on = -1;
      for (let i = 0, open = true; i < 6; i++) { const k = wet.k[i]; if (f < WASH[i]) wet.k[i] = 0; else if (jump) wet.k[i] = 1; else if (open && !L.loud.dirty) wet.k[i] = Math.min(1, k + dt / 0.21); if (wet.k[i] > 0 && wet.k[i] < 1) wet.on = i; if (wet.k[i] < 0.6 && f >= WASH[i]) open = false; }      // one after the other, even if one blow was enough for three
    }
    if (wet.on >= 0) wet.at = g.getTransform();
  }
  function front(g, i, pad) {
    const [a, b] = REACH[i], k = wet.k[i], r = lerp(a, b, k * (1.3 - 0.3 * k)) + pad, n = 30; g.beginPath();
    for (let j = 0; j < n * 2; j++) { const q = j / (n * 2) * TAU, z = j % 2 ? 0.9 + 0.05 * F.hash(j * 7 + i) : 1 + 0.13 * F.hash(j * 13 + i * 5); g.lineTo(Math.cos(q) * r * z, -196 + Math.sin(q) * r * z * 0.9); } g.closePath();
  }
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
     The brightest thing in the room is a canvas with nothing on it. It costs eleven dollars. */
  const TILT = 0.055;
  const tilted = (g, fn) => { g.save(); g.translate(0, -180); g.rotate(TILT); g.translate(0, 180); fn(); g.restore(); };

  const SHEET = [[-212, -420], [204, -424], [214, -14], [-222, -8]];
  /* c: null, ink on paper; C, the same room after somebody hit it */
  function paintRoom(g, v, c) {
    const lit = (i) => (c ? [c.hot, c.deep, c.accent, c.hot, c.pale][i % 5] : PAPER);
    seed(61000); g.fillStyle = INK; g.fillRect(-520, -540, 1040, 1700);
    tilted(g, () => {
      // clawed light on the wall behind the easel
      feather('-216,-430 -222,-210 -226,-20', { n: 11, len: [30, 96], w: 22, dir: Math.PI - 0.2, flat: 1 }).fill(g, lit(1));
      feather('206,-430 212,-200 214,-20', { n: 11, len: [24, 80], w: 22, dir: 0.18, flat: 1 }).fill(g, lit(0));
      // the canvas. nothing will ever happen to it
      form('-212,-420! 204,-424! 214,-14! -222,-8!', { w: [3, 6], rough: 0.8 }).draw(g, c ? c.accent : PAPER, INK);
      brush('-204,-416,1 -209,-200,2 -214,-18,1', { rough: 0.6 }).fill(g, INK);
      for (const y of [-352, -250, -150, -50]) { dot(g, -213 - (y + 400) * 0.02, y, 2.6, 2.6, INK); dot(g, 206 + (y + 400) * 0.02, y, 2.6, 2.6, INK); }
      hatchRow(g, -200, -404, 30, 0.9); hatchRow(g, 150, -30, 44, -0.7);
      // its label
      at(g, 168, -278, 0.05, 1.12, () => { form('-32,-27! 32,-29! 33,27! -32,28!', { w: [1.4, 4.5], rough: 0.6 }).draw(g, PAPER, INK); say(g, 'Untitled', 0, -15, 15.5, -0.03, INK); say(g, '(you, losing)', 0, 0, 10.4, -0.03, INK); say(g, '$11', 1, 15, 20, -0.05, INK, 'Display'); });
      // left wall: life drawing. everyone drew the bowl; the bowl keeps getting emptier
      for (const [x, y, r, n] of [[-306, -296, -0.05, 3], [-300, -196, 0.06, 2], [-310, -98, -0.03, 0]]) at(g, x, y, r, 1, () => {
        form('-40,-42! 40,-44! 41,42! -39,43!', { w: [1.6, 5], rough: 0.8 }).draw(g, PAPER, INK); blot('-34,8! 34,8! 22,26 0,32 -22,26').fill(g, INK); brush('-37,8,3 0,6,4 37,8,3', { rough: 0.4 }).fill(g, INK);
        const f = [[-16, -4, 13], [12, -5, 14], [-2, -17, 12]]; for (let i = 0; i < n; i++) { dot(g, f[i][0], f[i][1], f[i][2] + 1.4, f[i][2] + 1.4, INK); dot(g, f[i][0] - 2, f[i][1] - 2, f[i][2] - 3.4, f[i][2] - 3.6, c ? [c.hot, c.accent, c.hot][i] : PAPER); brush(`${f[i][0]},${f[i][1] - f[i][2]},2.4 ${f[i][0] + 4},${f[i][1] - f[i][2] - 8},1.2`).fill(g, INK); }
        if (!n) { brush('-10,-22,3 -6,-10,1.6 -10,2,3.4', { rough: 0.3 }).fill(g, INK); brush('10,-14,3 8,-6,1.4 12,4,3', { rough: 0.3 }).fill(g, INK); say(g, 'burp', 8, -30, 15, -0.12, INK); }
        dot(g, 0, -37, 4, 4, INK);
      });
      // right wall: the rule, and what everybody thinks of it
      at(g, 298, -262, -0.06, 1, () => { form('-52,-58! 52,-60! 53,58! -51,60!', { w: [2, 6], rough: 0.8 }).draw(g, c ? c.accent : PAPER, INK); say(g, 'PLEASE', 0, -40, 22, 0, INK, 'Display'); say(g, 'DO NOT', 0, -16, 23, 0, INK, 'Display'); say(g, 'TOUCH', 0, 9, 25, 0, INK, 'Display'); say(g, 'the art', 0, 35, 20, 0, INK); });
      // thumbs, not whole hands: two hands are hers and there must be no others up here
      for (const [x, y, r, k, q] of [[258, -222, -0.4, 0.85, lit(0)], [339, -222, 0.5, 0.9, INK], [304, -208, 0.15, 0.7, lit(0)]]) at(g, x, y, r, k, () => { dot(g, 0, 0, 12, 16, q); const o = q === INK ? (c ? c.accent : PAPER) : INK; for (const w of [3.2, 6.4, 9.4]) line(g, [[-w, 9, 0.5], [-w, -1, 1.6], [-w * 0.6, -w * 1.1, 1.8], [w * 0.6, -w * 1.1, 1.8], [w, -1, 1.6], [w * 0.9, 8, 0.5]], o); });
      // a plaster boy, improved by the class
      at(g, 306, -92, 0.02, 1.2, () => { R.bust.draw(g, PAPER, INK); R.bust.within(g, () => { if (c) at(g, -10, 0, 0, 1, () => R.bustSh.fill(g, c.deep)); R.bustSh.fill(g, INK); }); R.bustLn.fill(g, INK); });
      brush('240,-12,10 330,-10,13 440,-14,10', { rough: 1 }).fill(g, INK); brush('236,-18,2 320,-17,3 440,-20,2', { rough: 0.8 }).fill(g, lit(2));
      // the easel holds it by the ears
      for (const s of ['-26,-520,30 -22,-404,30', '-120,-8,26 0,-4,30 130,-8,26']) brush(s, { rough: 1 }).fill(g, INK);
    });
    // paint on the wall, the ceiling and the light switch. not on the canvas
    const S = [[-238, -334, 30, 1], [-250, -40, 24, 9], [-384, -250, 36, 15], [-388, -30, 44, 17]];
    for (const [x, y, r, k] of S) { const s = blot(splat(r, k), { rough: 0.8 }); at(g, x, y, 0, 1, () => { s.fill(g, lit(k + 1)); spatter(0, 0, k, 6.3, r * 2.6, 16, 5, k + 2).fill(g, lit(k + 1)); }); brush(`${x + r * 0.2},${y + r * 0.4},9 ${x + r * 0.22},${y + r * 1.4},5 ${x + r * 0.2},${y + r * 2.1},8 ${x + r * 0.2},${y + r * 2.3},1`, { rough: 0.3 }).fill(g, lit(k + 1)); }
    // the desk
    seed(61400); g.fillStyle = INK; g.fillRect(-520, 2, 1040, v.b + 40);
    brush('-480,3,4 -240,2,5 -60,3,3 180,2,5 480,3,4', { rough: 1.2 }).fill(g, lit(4));
    const Q = rnd(61);
    for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1, x = side * Q.range(236, 400), y = Q.range(30, Math.max(120, v.b - 30)), r = Q.range(8, 30); at(g, x, y, Q() * 6, 1, () => blot(splat(r, 40 + i, 11), { rough: 0.7 }).fill(g, lit(i))); }
  }
  function hatchRow(g, x, y, n, k) { for (let i = 0; i < 9; i++) brush(`${x + i * 5},${y},.5 ${x + i * 5 + 8 * k},${y + n * 0.5},1.8 ${x + i * 5 + 14 * k},${y + n},.4`, { rough: 0.3 }).fill(g, INK); }

  function buildRoom() {
    seed(60900); R = {};
    R.bust = form('-44,74! -46,48 -24,34 -20,18 -32,2 -34,-28 -26,-54 -4,-66 20,-60 32,-38 32,-20 40,-2! 32,2 34,12 24,26 16,30 20,42 44,54 46,74!', { w: [2, 5.5], rough: 0.8 });
    R.bustSh = blot('16,-70! 14,-50 8,-34 18,-18 10,0 18,16 8,32 24,50 14,76! 60,76! 60,-70!', { rough: 1 });
    R.bustLn = merge(blot('-24,-22! -12,-26 -4,-20! -12,-14', { rough: 0.3 }), all(['-26,8,1 -18,2,5 -8,5,5 -2,10,3', '-26,8,.6 -36,4,3.6 -42,-4,1', '-30,-34,1 -18,-38,3 -8,-34,1', '-12,-14,.6 -20,-2,2.4 -14,0,.6'], brush, { rough: 0.4 }));       // a biro moustache
    R.runs = [[-228, -372, 13], [226, -372, 11], [-356, -372, 15], [366, -372, 14]];
    R.hit = [splat(30, 61, 12), splat(24, 62, 11), splat(34, 63, 13)].map((s) => blot(s, { rough: 0.8 }));
    L.room = Stage.layer((g, v) => paintRoom(g, v, null)); L.loud = Stage.layer((g, v) => paintRoom(g, v, C));
  }
  function classroom(g, t, s) {
    inWorld = false; seep(g, t, s); if (L.loud.dirty && ((s.flood || 0) > 0.02 || (s.mood === 'idle' && s.moodT > 1.2))) L.loud.paint();
    const a = wet.k[CANVAS], b = wet.k[ROOM], rim = (i) => { front(g, i, 0); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); front(g, i, 0); g.clip(); };
    if (b < 1) lay(g, L.room); if (a > 0 && b < 1) { g.save(); tilted(g, () => { g.beginPath(); for (const [x, y] of SHEET) g.lineTo(x, y); g.closePath(); }); g.clip(); if (a < 1) rim(CANVAS); lay(g, L.loud); g.restore(); }
    if (b > 0) { g.save(); if (b < 1) rim(ROOM); lay(g, L.loud); g.restore(); }
    // paint goes on arriving from somewhere. it always just misses
    for (let i = 0; i < 4; i++) {
      const [x, y, w] = R.runs[i], u = ((t * 0.16 + i * 0.27) % 1), y1 = y + 40 + outCubic(clamp(u * 1.3)) * (46 + i * 17), c = tint(ROOM, PAPER, [C.deep, C.hot, C.accent, C.deep][i]);
      line(g, [[x, y - 10, w * 1.5], [x + 1, lerp(y, y1, 0.6), w * 0.5], [x, y1, w * 0.6]], c); if (u < 0.86) dot(g, x, y1, w * 0.52, w * 0.8, c); else F.drop(g, x, y1 + Math.pow((u - 0.86) * 7, 2) * 190, w * 0.42, Math.PI / 2, c, INK);
    }
    const k = t % 5.7, n = Math.floor(t / 5.7), side = n % 2 ? 1 : -1;
    if (k < 1.6 && !s.calm) { const u = k / 0.12, z = u < 1 ? 0.3 + u : 1 + 0.12 * Math.exp(-k * 5) * Math.sin(k * 30), x = side * (236 + 12 * Math.abs(F.hash(n))), y = -150 - 90 * Math.abs(F.hash(n + 5)); at(g, x, y, n, z * (1 - inCubic((k - 1.2) / 0.4)), () => { R.hit[n % 3].fill(g, tint(ROOM, PAPER, [C.hot, C.accent, C.deep][n % 3])); }); }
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
  const HOLD = { curl: [0.62, 0.7, 0.86, 0.9], spread: 0.1, thumb: 0.62, tuck: 0.5, lean: 0 };
  const DAINTY = { curl: [0.5, 0.62, 0.34, 0.02], spread: 0.5, thumb: 0.5, tuck: 0.42, lean: -0.05 };
  const POSE = {
    idle: {
      x: 0, y: 0, turn: -0.07, size: 1, lid: [0.66, 0], squeeze: 0, ang: 0, iris: 1, brow: [[6, -0.12], [-5, 0.2]], mouth: { w: 25, bend: 3, open: 0, creep: 0, skew: 0.2, tooth: 0 },
      thumb: [128, 6, 0.04], bend: 0, hand: [150, 130], wrist: -0.3, fingers: HOLD, prop: [0, 0], elbow: [220, 130], dip: 0, drip: 0, over: 0, beret: [0, 0, 0], doll: [0, 0, 0.35, 0.2, 2.9, 0.15, 0.12, 0], lead: [0, 0, 0], fall: 0, sink: 0, smear: 0, shoulders: 0, grip: 0, drum: 1, gloom: 0, cube: [[0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 1]], pal: 0, tear: 0, cross: 0, verdict: 0, bead: 0,
    },
    /* looks at you the way one looks at a hotel painting */
    smug: (mt, t) => ({
      x: 8, y: -6, turn: 0.11, lid: [0.26, 0.24], brow: [[14, -0.1], [15, -0.12]], mouth: { w: 24, bend: -4, open: 0, creep: 0.35 + 0.1 * Math.sin(t * 1.3), skew: 0.8 },
      thumb: [170, 190, 0.3], hand: [148, -98 + Math.sin(t * 1.7) * 4], wrist: 0.12 + Math.sin(t * 1.7) * 0.08, fingers: DAINTY, prop: [0.5 + Math.sin(t * 1.7) * 0.14, 0], elbow: [232, 6], dip: 1, beret: [6, -4, 0.05], doll: [0.12, -0.2, 0.9, -2.0, 0.9, -2.0, 0.16, 0], drum: 0,
    }),
    /* brush against the lip, painting herself while she decides about you */
    think: (mt, t) => ({
      x: -6, y: 3, turn: -0.15, lid: [0.74, 0.62], lead: [0.35, -0.95, 0.9], brow: [[14, -0.25], [-1, 0.24]], mouth: { w: 15, bend: 1, open: 0, creep: 0, skew: 0.9 },
      thumb: [170, 190, 0.3], hand: [90 + Math.sin(t * 2.6) * 4, -36 + Math.sin(t * 2.6) * 3], wrist: -0.72, fingers: DAINTY, prop: [-0.42 + Math.sin(t * 2.6) * 0.05, 0], elbow: [206, 26], dip: 1, doll: [-0.14, 0.3, 2.3, 1.9, 0.5, 0.2, 0.1, 0], drum: 2, smear: 1,
    }),
    rattled: (mt, t) => ({
      x: -4 + Math.sin(t * 36) * 1.2, y: -12, turn: 0.03, lid: [1.14, 1.1], iris: 0.42, brow: [[24, -0.4], [22, -0.36]], mouth: { w: 13, bend: 2, open: 21 + Math.sin(t * 30) * 2, creep: 0, skew: 0, tooth: 7 },
      thumb: [134, 14 + Math.sin(t * 31) * 1.6, 0.13 + Math.sin(t * 34) * 0.03], bend: 1.15, hand: [180, 130], beret: [2, -26, 0.16], doll: [0.1, 0.1, 2.75, 1.3, 2.75, 1.3, 0.3, 0], drum: 0, grip: 1, shoulders: -10,
    }),
    /* what she would paint if she ever painted. The features come back one at a time, each to roughly the right place */
    hurt: (mt, t, s) => {
      const f = kidHit(mt, s), hold = 0.3 + 0.25 * f, back = (d) => 1 - 0.72 * outBack(clamp((mt - hold - d) * 5.5)), z = 0.62 + 0.5 * f, q = (d, x, y, a, k) => { const u = back(d) * z; return [x * u, y * u, a * u, 1 + (k - 1) * u]; }, late = smooth(hold, hold + 0.2, mt);
      return {
        x: -14 - 8 * f, y: -4, turn: -0.2, size: 1.02, lid: [1.1, 1.16], iris: 0.5, squeeze: 1, brow: [[4, 0.35], [26, -0.3]], lead: [0.75, -0.7, 0.9],
        cube: [q(0, -16, -34, -0.5, 1.05), q(0.16, 12, 52, 0.75, 1.42), q(0.08, 26, -28, 1.25, 1.35), q(0.24, -34, 2, -0.85, 1.25)],
        mouth: { w: 25, bend: 5, open: 12 + 10 * f, creep: 0, skew: -0.6, tooth: 13 }, thumb: [146, 26, 0.3], bend: -0.5, hand: [190, 130], beret: [-18 - 16 * f, -26 - 34 * f * (1 - late), -0.3 - 0.25 * f], doll: [1.45, 0.3, 1.9, 0.4, 2.4, 0.3, 0.4, 6], drum: 0, grip: 1, shoulders: 6,
      };
    },
    /* somebody has corrected HER. she reads it, cross-eyed, and then the thumb gives its review */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.15, 0.6], [0.3, 0.5]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9), v = track(mt, [[0.42, 0], [0.5, -0.12], [0.6, 1, 1]]); return {
      x: 2 + 26 * j, y: 20 * j - 8, turn: 0.2 * j - 0.02, size: 1.02, lid: [1.08, 1.02], iris: 0.8, cross: smooth(0.05, 0.16, mt), lead: [0, 0, 1], brow: [[-2, 0.5], [22, -0.36]], mouth: { w: 12, bend: 10, open: 0, creep: 0, skew: -0.5, tooth: 0 }, cube: [[4 * w, 4 * w, 0, 1], [10 * w, 10 * w, 0, 1.06], [14 * w, 12 * w, 0.2 * w, 1], [18 * w, 14 * w, 0.2 * w, 1]],
      thumb: [138 + 16 * clamp(v), 6 - 10 * w - 34 * clamp(v), 0.03 + 0.12 * w], bend: 0.3 * w, verdict: v, beret: [10 + 26 * w, -8 - 24 * w, 0.1 + 0.22 * w], doll: [0.2, 0.3, 2.3, 1.9, 0.4, 0.2, 0.12, 0], drum: 0, grip: 1, shoulders: -10,
    }; },
    /* a palette is a shield with a window in it */
    dread: (mt, t) => ({
      x: -16, y: 2, turn: 0.02, size: 1.04, lid: [1.2, 1.2], iris: 0.34, brow: [[26, -0.42], [24, -0.4]], mouth: { w: 15, bend: 7, open: 0, creep: 0, skew: 0 }, pal: 1, cube: [[-9, 0, 0, 1], [6, 2, 0, 1.12], [0, 0, 0, 1], [0, 0, 0, 1]],
      thumb: [170, 190, 0.3], hand: [180, 130], beret: [4, -20, 0.1], doll: [0.12, 0.1, 2.75, 1.7, 2.75, 1.7, 0.1, 0], drum: 0, grip: 1, shoulders: -14,
    }),
    /* the hat comes down, and only one of the eyes comes back */
    windup: (mt, t) => {
      const k = smooth(0, 0.8, mt), j = k * (Stage.calm ? 0 : 1);
      return {
        x: -10, y: 16, turn: 0.07, size: 1.08, lid: [0.86, 0.92], ang: 0.7, iris: 0.5, brow: [[-8, 0.7], [-8, 0.7]], gloom: 1, mouth: { w: 38, bend: -9, open: 0, creep: 0.6 * k + Math.sin(t * 9) * 0.03, skew: 0 },
        thumb: [170, 190, 0.3], hand: [174 + Math.sin(t * 44) * 1.8 * j, -180 + Math.sin(t * 39) * 1.8 * j], wrist: -0.2, fingers: HOLD, prop: [-2.66, 0], elbow: [252, -30], dip: 1, drip: 1, beret: [-4, 14, -0.04], doll: [-0.1, 0, 2.9, 0.5, 0.3, 0.2, 0.3, 0], drum: 0, grip: 1, shoulders: -8,
      };
    },
    attack: (mt) => ({
      x: track(mt, [[0, -10], [0.24, 14], [0.33, -20, 1], [1, 0]]), y: track(mt, [[0, 14], [0.24, -14], [0.33, 30, 1], [1, 2]]), size: track(mt, [[0, 1.06], [0.24, 1], [0.33, 1.18, 1], [1, 1.02]]), turn: track(mt, [[0, 0.07], [0.24, 0.18], [0.33, -0.12, 1], [1, -0.05]]),
      lid: [1.1, 1.12], ang: 0.5, iris: 0.5, brow: [[0, 0.6], [0, 0.6]], gloom: track(mt, [[0.2, 1], [0.34, 0]]), mouth: { w: track(mt, [[0, 38], [0.24, 22], [0.33, 30, 1], [1, 24]]), bend: 0, open: track(mt, [[0, 2], [0.24, 20], [0.33, 42, 1], [1, 6]]), creep: 0, skew: 0, tooth: 10 },
      thumb: [170, 190, 0.3], hand: track(mt, [[0, [172, -180]], [0.24, [208, -256]], [0.33, [98, 8], 1], [0.72, [108, 14]], [1.05, [160, -110]]]), wrist: track(mt, [[0, -0.2], [0.24, 0.3], [0.33, -0.9, 1], [0.72, -1], [1.05, -0.2]]), fingers: HOLD, prop: [-2.5, 0], elbow: track(mt, [[0.2, [246, -40]], [0.33, [228, -90], 1], [0.72, [230, -80]], [1.05, [236, 0]]]), dip: 1, drip: 1, over: mt > 0.3 && mt < 0.85 ? 1 : 0, beret: [4, -10, 0.1], doll: [-0.3, 0, 1.6, 0, 0.3, 0.2, 0.4, 0], drum: 0, grip: 1,
    }),
    /* her laugh: one syllable, no expression, for as long as it takes */
    roar: (mt, t) => { const h = Math.max(0, Math.sin(t * 9)); return {
      y: -6 - h * 7, turn: 0, size: 1.03, lid: [1.05, 1.05], iris: 0.8, brow: [[4, 0], [4, 0]], mouth: { w: 27, bend: 0, open: 8 + h * 34, creep: 0, skew: 0, tooth: 11 }, thumb: [128, -8 - h * 10, 0], bend: -0.4, hand: [180, 130], beret: [0, -6 - h * 9, 0], doll: [0, 0, 2.6 + h * 0.4, 0.2, 2.6 + h * 0.4, 0.2, 0.3, -h * 6], drum: 0, grip: 1,
    }; },
    /* goes down like a ship, looking straight ahead. the thumb stays up; the beret takes a moment to notice, and then has nowhere else to go */
    dying: (mt, t) => { const k = clamp((mt - 0.5) / 0.62), sink = 300 * k * k, land = smooth(0.62, 1.12, mt), cap = 1 + 0.12 * Math.sin(clamp((mt - 1.12) * 6) * Math.PI), end = 240 * inCubic(clamp((mt - 1.75) / 0.8)); return {
      x: 0, y: 0, turn: -0.03 - 0.05 * k, lid: [1.0, 1.0], iris: 0.62 - 0.25 * smooth(0, 0.2, mt), brow: [[10 + 12 * smooth(0, 0.12, mt), -0.3], [10 + 12 * smooth(0, 0.12, mt), -0.3]], mouth: { w: 17, bend: 9, open: 0, creep: 0, skew: 0 }, tear: smooth(0.1, 0.5, mt), hand: [180, 130], shoulders: 0,
      thumb: [128, 2 - sink + end + 9 * Math.sin(clamp((mt - 1.1) * 5) * Math.PI), 0.02], bend: 0.16 * smooth(1.1, 1.18, mt),
      beret: [150 * land, 76 * land * cap - 46 * Math.sin(land * Math.PI) - (sink - end) / 1.06, 0.14 * land], doll: [1.5 * smooth(0.5, 0.9, mt), 0, 3, 0.1, 3, 0.1, 0.1, 6 * smooth(0.5, 0.9, mt)], sink, drum: 0, grip: 0,
    }; },
  };
  const PART = {
    x: 'head', y: 'head', turn: 'head', size: 'head', lid: 'eyes', squeeze: 'cut', ang: 'eyes', iris: 'eyes', brow: 'face', mouth: 'face', lead: 'eyes', cross: 'eyes', cube: 'face', tear: 'soft', bead: 'soft', gloom: 'soft', smear: 'soft',
    thumb: 'hand', bend: 'loose', verdict: 'wrist', hand: 'hand', wrist: 'wrist', fingers: 'fingers', prop: 'wrist', elbow: 'elbow', dip: 'cut', drip: 'cut', over: 'cut', pal: 'soft', beret: 'loose', doll: 'body', fall: 'soft', sink: 'soft', shoulders: 'body', grip: 'soft', drum: 'cut',
  };
  const TEMPO = { hurt: [3.4, 0, 1.6], crossed: [4, 0, 1.5], dread: [1.7, 0.3, 1.1], attack: [2.8, 0, 1.4, { thumb: [3, 1.6] }], rattled: [1.6, 0.4, 1], windup: [1.15, 0.8, 1.1], roar: [1.5, 0.6, 1], dying: [2.4, 0, 1.4], idle: [1, 0.5, 1.15] };
  /* what the free arm has in its hand. There is ONE free arm: before it can come up with something else it has to go down and fetch it */
  const TOOL = { smug: 'brush', think: 'brush', windup: 'brush', attack: 'brush', dread: 'pal' };
  function fetch(t, want, s) {
    const a = D.arm, dt = t - a.t, late = s.mood !== a.mood && s.moodT > 0.3; if (dt === 0 && !late) return; a.t = t; a.mood = s.mood; if (!a.kind || dt < 0 || dt > 0.3 || late) { a.kind = want; a.up = 1; a.v = 0; return; }
    if (a.kind !== want) { a.v = Math.min(-5, a.v - 90 * dt); a.up += a.v * dt; if (a.up <= 0) { a.up = 0; a.v = 6; a.kind = want; } return; }
    const [x, y, z, w] = spring(21, 0.62, dt), o = a.up - 1; a.up = 1 + o * x + a.v * y; a.v = o * z + a.v * w;
  }
  /* s.load: there is something on the page, and it has composition. First the open eye slips down to it, then she forgets to keep the other one shut,
     then she leans out of the picture and holds on to her hat */
  function fret(p, n, t) {
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.55) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.56 + 0.2 * b, 0.68 + 0.2 * b), c * 0.92), m = p.mouth, j = Stage.calm ? 0 : c;
    return { ...p, x: lerp(p.x, -22, c), y: p.y + 6 * peek * (1 - c) - 6 * c, turn: lerp(p.turn, -0.17, c), size: p.size * (1 - 0.06 * c), lead: F.mix(p.lead, [0.3, 1, 1], peek), iris: p.iris * (1 - 0.45 * Math.max(b * 0.5, c)), lid: [lerp(p.lid[0], 1.12, Math.max(b * 0.8, c)), lerp(p.lid[1], 1.08, Math.max(b * 0.8, c))], brow: [[lerp(p.brow[0][0], 20, b), lerp(p.brow[0][1], -0.36, b)], [lerp(p.brow[1][0], 18, b), lerp(p.brow[1][1], -0.32, b)]],
      mouth: { ...m, w: lerp(m.w, 33 - 7 * c, b), bend: lerp(m.bend, 0, b) + 5 * c, open: lerp(m.open, 0, b), creep: m.creep * (1 - b), skew: m.skew * (1 - b) }, bead: b, thumb: [p.thumb[0], p.thumb[1] + 12 * b, p.thumb[2] + Math.sin(t * 33) * 0.02 * b], bend: lerp(p.bend, 1.1, b), shoulders: p.shoulders - 12 * c, drum: c > 0.4 ? 0 : p.drum, grip: Math.max(p.grip, c),
      beret: F.mix(p.beret, [4, 12, 0.06], c), hand: D.arm.kind === 'hat' ? [130 + Math.sin(t * 36) * 1.2 * j, -222] : p.hand, elbow: D.arm.kind === 'hat' ? [238, -96] : p.elbow, wrist: D.arm.kind === 'hat' ? -0.42 : p.wrist, fingers: D.arm.kind === 'hat' ? CLUTCH : p.fingers };
  }
  const CLUTCH = { curl: [0.5, 0.56, 0.6, 0.66], spread: 0.16, thumb: 0.1, tuck: 0.2, lean: -0.1 };

  function buildDot() {
    seed(60100); D = { move: mover(POSE.idle, POSE, PART, TEMPO), look: F.gaze(240), rest: follow(11), nerve: late(7, 1), arm: { kind: null, up: 1, v: 0, t: -1 }, n: 0, nt: -1, tip: late(12, 0.3) };
    D.pose = (s, t) => { const m = s.mood; if (t !== D.nt || m !== D.arm.mood) { D.nt = t; D.n = D.nerve(t, m === 'idle' || m === 'smug' || m === 'think' ? s.load || 0 : 0); fetch(t, D.n > (D.arm.kind === 'hat' ? 0.6 : 0.74) ? 'hat' : TOOL[m] || 'thumb', s); } return fret(D.move(s, t), D.n, t); };
    D.hair = blot('-70,-96! -104,-60 -122,-6 -136,50 -158,112! -132,106! -126,118! -104,106! -92,116! -70,102! -52,112! -38,80! 38,80! 50,116! 72,104! 86,120! 102,106! 122,118! 128,104! 152,108! 134,50 120,-8 98,-64 66,-96!', { rough: 1 });
    D.shine = merge(...['-100,-30,4 -118,24,13 -136,84,6|6', '-86,30,3 -98,66,8 -108,96,4|4', '94,-22,4 112,30,11 126,86,5|5', '84,46,3 92,74,7 98,100,3|3'].map((s) => { const [p, n] = s.split('|'); return bristles(p, { n: +n, w: 1.9 }); }));
    D.face = form('-72,-90! -80,-30 -78,14 -66,56 -44,92 -18,110 4,112 28,100 54,66 70,26 76,-20 72,-90!', { w: [1.2, 4], shade: 0.4 });
    // the beret's shadow comes down over the forehead, and the light gives up on the right side
    D.shade = blot('-90,-100! 100,-100! 100,120! 10,120! 22,96 40,70 34,50 52,34 44,14! 66,2 62,-22 48,-36! 20,-30 -10,-34 -40,-42 -64,-40 -84,-52!', { rough: 1 });
    D.shadeFe = merge(feather('46,14 54,34 36,50 42,70 24,94', { n: 13, len: [8, 24], w: 5, dir: Math.PI + 0.2 }), feather('-80,-50 -40,-41 -8,-33 24,-30', { n: 11, len: [6, 15], w: 5, dir: 1.75 }));
    D.gloom = blot('-120,-150! 120,-150! 112,18! 78,30 40,22 10,30 -24,20 -60,30 -110,14!', { rough: 1 });
    D.nose = merge(brush('-3,-22,.8 2,0,3 7,24,5 13,38,5.4 8,47,4 -4,49,2.6', { rough: 0.3 }), brush('-17,40,1 -20,46,3 -13,51,2.4 -8,47,.8', { rough: 0.2 }), blot('4,16! 14,36 12,46 2,50! 8,40', { rough: 0.3 }));
    D.smear = all(['-78,30,3 -58,34,8 -38,34,7 -22,31,2', '-76,43,3 -56,48,9 -34,49,7 -22,47,2', '-70,57,3 -56,62,7 -42,62,3'], brush, { rough: 1.1, dry: 0.5 });
    D.flecks = merge(spatter(-20, 74, 2.6, 2.4, 44, 9, 3.4, 61), spatter(-50, -8, 2.2, 1.6, 26, 5, 2.4, 63));
    // a flying saucer she calls a beret
    D.beret = blot('-84,-66! -128,-52 -172,-44 -196,-62 -200,-92 -182,-122 -136,-146 -70,-162 0,-168 70,-160 128,-142 158,-116 158,-92 128,-76 78,-70! 20,-78 -36,-76', { rough: 1.1, step: 6 });
    D.beretLit = blot('-190,-64! -206,-96 -184,-130 -136,-152 -70,-168 0,-174 74,-166 132,-148 164,-122! 122,-122 70,-128 10,-126 -20,-112! -60,-122 -110,-112 -150,-90 -176,-64!', { rough: 1.4, step: 6 });
    D.locks = merge(...['-78,-70! -108,-24 -124,40 -134,98! -118,60 -100,0 -84,-34!', '-70,-20! -92,30 -96,78 -90,104! -80,70 -76,30!', '88,-60! 112,-10 122,40 130,96! 112,56 104,14 90,-24!'].map((q) => blot(q, { rough: 0.8 })));
    D.warm = blot('30,-46! 60,-20 58,4 36,18! 44,34 26,50 32,70 14,96 0,118! 24,108! 50,70! 56,40! 66,2! 64,-60!', { rough: 1 }); D.warm2 = blot('-90,40! -70,52 -58,78 -36,100 -10,108! -30,130! -110,130!', { rough: 1 });
    D.nub = brush('-14,-162,13 -12,-176,9 -20,-186,7', { rough: 0.3 });
    D.beretLn = merge(all(['-180,-66,.6 -140,-72,3.4 -92,-82,1', '-186,-86,.5 -150,-98,3 -110,-102,.6', '142,-94,.6 112,-90,3.4 70,-90,1', '-60,-150,.6 -10,-158,3 40,-154,.6'], brush, { rough: 0.5 }), bristles('-150,-124,5 -90,-144,14 -30,-152,6', { n: 6, w: 2 }), bristles('60,-146,5 104,-134,10 136,-116,4', { n: 4, w: 1.8 }));
    D.beretPaint = merge(blot(splat(17, 71, 11), { rough: 0.6 }), spatter(6, 4, 0.4, 1.6, 54, 12, 5, 64)); D.beretRun = brush('0,4,11 1,20,6 0,34,9 0,38,2', { rough: 0.3 });
    D.band = brush('-82,-66,8 -40,-74,10 20,-77,10 78,-70,8', { rough: 0.4 });
    // smock: her father's shirt, on backwards
    D.neck = blot('-34,60! -36,110! -60,136! 60,136! 36,110! 34,56!', { rough: 0.8 });
    D.smock = form('-196,70! -190,10 -166,-32 -120,-54 -74,-68 -36,-84! 0,-56 36,-84! 84,-66 128,-50 166,-20 184,20 190,70!', { w: [2, 6], rough: 1 });
    D.smockSh = all(['36,-90! 24,-40 40,0 30,70! 80,70! 66,10 70,-40 60,-80!', '-70,-70! -86,-30 -70,10 -76,70! -58,70! -52,10 -64,-30 -56,-72!', '118,-60! 110,-20 124,20 118,70! 200,70! 200,-10!', '-160,-40! -170,0 -156,70! -138,70! -148,10 -142,-46!'], blot, { rough: 1.3 });
    D.collar = [form('-44,-74! -78,-60 -112,-26! -66,-4! -8,-46!', { w: [1.8, 5.5], rough: 0.5 }), form('40,-74! 74,-60 104,-22! 58,-2! 4,-46!', { w: [1.8, 5.5], rough: 0.5 })];
    D.spots = [[-126, -14, 14, 72], [-8, -8, 12, 74], [96, -10, 15, 75], [-46, 24, 14, 76], [146, 10, 13, 77], [-164, 26, 14, 78]].map(([x, y, r, k]) => [x, y, blot(splat(r, k, 11), { rough: 0.5 }), brush(`${x + 2},${y + r * 0.5},6 ${x + 3},${y + r * 1.4},3 ${x + 2},${y + r * 2},5 ${x + 2},${y + r * 2.15},1`, { rough: 0.2 })]);
    // the fist you are being measured with, seen head on
    D.cuff = form('-58,-16 -84,14 -98,64 -102,130! 104,130! 100,62 86,12 58,-18 0,-30', { w: [2, 7], rough: 0.9 });
    D.cuffIn = blot('-56,-10 -40,-26 0,-31 42,-26 60,-8 40,10 0,17 -40,10', { rough: 0.6 }); D.cuffLn = all(['-80,34,.6 -56,48,4 -28,54,1', '-92,78,.6 -60,88,5 -20,92,1', '84,28,.6 66,46,5 30,54,1'], brush, { rough: 0.7 });
    D.cuffSh = blot('70,-10! 50,34 66,70 44,130! 120,130! 120,0!', { rough: 1.2 });
    D.fist = form('-42,14! -52,-14 -56,-56 -52,-94 -32,-108 6,-112 40,-106 58,-88 64,-50 60,-12 46,14!', { w: [2, 6.5], shade: 0.7, rough: 0.6 });
    D.fistSh = blot('60,-112! 38,-86 48,-62 36,-36 46,-10 30,20! 80,20! 80,-112!', { rough: 1 });
    D.bars = [['-57,-93 -40,-101 6,-103 34,-97 38,-84 30,-76 -8,-74 -46,-76 -58,-83'], ['-62,-68 -46,-75 4,-76 38,-71 42,-59 32,-51 -10,-49 -50,-51 -63,-58'], ['-58,-43 -42,-50 4,-50 36,-46 40,-35 30,-27 -10,-25 -46,-27 -59,-34'], ['-50,-19 -36,-26 2,-26 30,-22 34,-12 24,-4 -8,-3 -38,-5 -51,-11']].map(([s]) => form(s, { w: [1.4, 5], shade: 1.2, rough: 0.5 }));
    D.barLn = all(['-44,-96,.5 -47,-88,2.6 -43,-80,.5', '-49,-71,.5 -52,-62,2.6 -48,-54,.5', '-45,-46,.5 -48,-38,2.6 -44,-30,.5', '-38,-23,.5 -41,-15,2.4 -37,-8,.5'], brush, { rough: 0.3 });
    D.thumb = form('-30,2! -36,-30 -31,-62 -33,-92 -27,-116 -10,-129 9,-126 23,-108 24,-82 19,-58 26,-28 33,4!', { w: [1.8, 6], shade: 0.6, rough: 0.5 });
    D.thumbInk = blot('-40,-140! 40,-140! 40,-66! 22,-62 14,-72 4,-60 -6,-70 -14,-58 -22,-68 -40,-60!', { rough: 1 });
    D.whorl = all([4, 9.5, 15.5].map((r, i) => `${-r},${-94 + r * 0.6},.6 ${-r * 0.9},${-94 - r * 0.9},2.2 0,${-96 - r * 1.35},2.6 ${r * 0.9},${-94 - r * 0.9},2.2 ${r},${-94 + r * 0.6},.6`).concat(['-15,-72,.4 -3,-77,2 12,-73,.4', '0,-94,2.4 0,-86,2 1,-81,.6']), brush, { rough: 0.35 });
    D.thumbLn = all(['-24,-44,.5 -6,-39,2.8 12,-44,.5', '-20,-36,.4 -6,-33,1.8 6,-36,.4'], brush, { rough: 0.3 });
    // the palette. 0,0 is the thumb hole. every color on it is black
    D.pal = form('-52,-34 -34,-68 20,-88 88,-90 148,-68 182,-24 176,26 138,58 88,62 62,44 38,52 6,68 -34,56 -54,18', { w: [3, 9], shade: 0.9, rough: 0.8 });
    D.palPaint = merge(...(D.palBlobs = [[48, -58, 15, 83], [92, -56, 19, 84], [132, -26, 16, 85], [76, -8, 21, 87], [122, 20, 15, 88]].map(([x, y, r, k]) => blot(put(splat(r, k, 10), x, y), { rough: 0.6 })))); D.palHi = all(['84,-64,.6 90,-68,3.4 98,-66,.8', '66,-18,.6 72,-23,3.6 82,-22,.8', '126,-32,.5 131,-36,2.8 137,-34,.6'], brush, { rough: 0.2 });
    // brush: 0,0 is where it is held, bristles up
    D.stick = form('-4,86! -3,20 -4.5,-40! 4.5,-40! 3,20 1,86!', { w: [1.4, 2.4], rough: 0.3 }); D.ferrule = form('-6,-38! 6,-38! 7.5,-64! -7.5,-64!', { w: [1.4, 2.4], rough: 0.3 }); D.hairs = blot('-8,-63! -13,-80 -9,-98 1,-116! 9,-98 12,-80 8,-63!', { rough: 0.6 }); D.hairsHi = brush('-5,-70,.5 -6,-84,2 -2,-98,.4', { rough: 0.2 });
  }

  /* heavy-lidded, drawn by someone who does not flatter. e: open 0..1.15, ang (+ angry), iris, look, flip, squeeze */
  function judge(g, x, y, f, e, glow, dark) {
    const { open, look } = e, skin = dark ? INK : PAPER, pen = dark ? PAPER : INK;
    g.save(); g.translate(x, y); g.scale(f, 1);
    if (e.squeeze > 0.5) { line(g, [[-32, -9, 1.4], [-12, -3, 7], [12, 4, 9], [27, 2, 3]], pen); line(g, [[-30, 14, 1], [-8, 7, 5], [12, 4, 6]], pen); line(g, [[-38, -20, 0.5], [-34, -12, 3], [-36, -4, 0.5]], pen); line(g, [[-42, 4, 0.5], [-36, 6, 2.6], [-34, 14, 0.5]], pen); g.restore(); return; }
    if (open < 0.06) {                                               // the shut half of a measurement: a cheek doing all the work
      line(g, [[-31, -2, 1.4], [-14, 6, 6], [6, 7, 8.5], [27, -3, 2]], pen); line(g, [[-22, 17, 0.5], [0, 20, 2.6], [20, 14, 0.5]], pen); line(g, [[-30, 9, 0.5], [-38, 14, 2.6], [-42, 12, 0.4]], pen); line(g, [[-32, -8, 0.5], [-41, -9, 2.4], [-45, -14, 0.4]], pen); line(g, [[-18, 11, 0.4], [-22, 19, 2.2], [-20, 24, 0.4]], pen); g.restore(); return;
    }
    const W = 29, H = 19 * Math.min(1, 0.7 + open * 0.34), top = lerp(H * 0.7, -H, clamp(open)), round = Math.max(0, open - 0.9) * 26;
    g.beginPath(); g.ellipse(0, 0, W + 3, H + 3.4 + round, 0, 0, TAU); g.fillStyle = INK; g.fill();
    g.save(); g.beginPath(); g.ellipse(0, 0, W, H + round, 0, 0, TAU); g.clip(); g.fillStyle = glow || PAPER; g.fillRect(-40, -40, 80, 80);
    const r = 14.5 * (e.iris === undefined ? 1 : e.iris), ix = look.x * 13 * f, iy = look.y * 8 + 1; dot(g, ix, iy, r, r, INK); if (e.color && r > 5) { dot(g, ix, iy, r - 2, r - 2, e.color); dot(g, ix, iy, r * 0.46, r * 0.46, INK); } if (r > 6) { g.fillStyle = PAPER; g.fillRect(ix - 7 * f - 2.4, iy - 7.5, 5, 6); }
    const a = e.ang || 0, l = top - round, sl = 7 * a;
    g.beginPath(); g.moveTo(-40, -60); g.lineTo(40, -60); g.lineTo(40, l + 5 + sl); g.quadraticCurveTo(0, l - 5 + sl * 0.3, -40, l + 6 - sl); g.fillStyle = skin; g.fill(); g.restore();
    line(g, [[-W - 9, 1 + (l + 6) * 0.3 - sl, 0.8], [-W, l * 0.55 + 4 - sl * 0.7, 6], [-9, l - 1, 7.5], [12, l - 0.5 + sl * 0.5, 7], [W + 2, l * 0.5 + 5 + sl * 0.7, 2.4]], pen);
    if (!dark) { line(g, [[-W * 0.8, l - 9 - round * 0.2, 0.4], [-2, l - 14, 2.2], [W * 0.8, l - 6 + sl, 0.4]], INK); for (const q of [-15, -4, 8]) line(g, [[q, H + round - 1, 3.6], [q * 1.18 - 1, H + round + 9, 0.4]], INK); line(g, [[-19, H + 15 + round, 0.4], [0, H + 18.5 + round, 2.2], [17, H + 13 + round, 0.4]], INK); }
    g.restore();
  }
  /* a very small mouth. creep lets the line run on past where it should stop */
  function pout(g, m, pen = INK, flesh = PAPER, lip = null) {
    const W = m.w, c = m.creep || 0, l = m.bend, r = m.bend - (m.skew || 0) * 7;
    if (m.open > 3) { F.mouth(g, { w: W, l: l * 0.6, r: r * 0.6, top: 0, open: m.open, skew: (m.skew || 0) * 0.4, tooth: m.tooth || 0, low: 0, grit: 0, tongue: m.open > 22 ? 0.8 : 0, lip: 7 }, { ink: INK, teeth: PAPER, tongue: lip || PAPER }, { n: 5 }); return; }
    const q = []; if (c > 0.03) q.push([-W - 40 * c, l - 34 * c, 0.5], [-W - 16 * c, l - 9 * c, 2.6]); q.push([-W, l, c > 0.03 ? 3.6 : 1], [-W * 0.4, 0, 5.4], [W * 0.35, -1, 5.4], [W, r, c > 0.03 ? 3.6 : 1]); if (c > 0.03) q.push([W + 18 * c, r - 11 * c, 2.8], [W + 46 * c, r - 40 * c, 0.5]);
    line(g, q, pen); if (c > 0.03) for (const s of [-1, 1]) line(g, [[s * (W + 42 * c) - 5, (s < 0 ? l - 34 * c : r - 38 * c) - 7, 0.4], [s * (W + 47 * c), (s < 0 ? l - 34 * c : r - 38 * c) - 1, 2.6], [s * (W + 44 * c) + s * 5, (s < 0 ? l - 34 * c : r - 38 * c) + 8, 0.4]], pen);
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
        at(g, 0, -45, d[1], 1, () => { dot(g, 0, -1, 3.4, 5, joint); dot(g, 0, -14, 10, 12.4, joint); dot(g, 0, -14, 8.8, 11.2, body); line(g, [[0, -25, 0.5], [0, -14, 1.3], [0, -4, 0.5]], joint); });
      });
    });
  }
  function form0(g, body, joint) { dot(g, 0, 3, 23, 7, joint); dot(g, 0, 1, 21, 5.4, body); line(g, [[0, 0, 2.6], [0, -34, 2.6]], joint); }

  const speck = (g, s, N, sd, ink = INK) => { for (let i = 2; i < s.length - 1; i += 3) { const h = F.hash(i * 7 + sd), w = s[i][2] * 0.4 * h, r = 2 + 5.5 * Math.abs(F.hash(i * 3 + sd)); dot(g, s[i][0] + N[i][0] * w, s[i][1] + N[i][1] * w, r, r * 0.8, ink, h); } };
  function brushTool(g, t, dip, drip) {
    D.stick.draw(g, PAPER, INK); D.ferrule.draw(g, PAPER, INK); const c = tint(PAINT, null, C.hot); D.hairs.fill(g, INK); if (c) at(g, 0, -4, 0, 1, () => { g.scale(0.72, 0.9); g.translate(0, -8); D.hairs.fill(g, c); }); D.hairsHi.fill(g, PAPER);
  }

  function student(g, t, s) {
    const p = D.pose(s, t), jig = s.calm ? 0 : 1, idle = s.mood === 'idle' && !s.morph, rest = D.rest(t, idle ? 1 : 0) * (1 - smooth(0.3, 0.6, D.n)), creep = rest * F.beat(t, 7.8, 3.4, 0.45, 0.1, 1),  lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, breath = Math.sin(t * 1.35);
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * jig, p.sink * 0.5 - 6 * blow);
    mannequin(g, -196, -78 + p.sink * 0.1, 1, p.doll.map((v, i) => v + (i < 7 ? Math.sin(t * 1.7 + i * 2) * 0.03 : 0)), tint(ROOM, INK, C.hot), tint(ROOM, PAPER, INK), t);
    // the whole girl tips over from the desk up
    g.save(); g.translate(0, 40); g.rotate(-p.fall * 0.5); g.translate(0, -40 + p.sink * 0.5); if (p.fall) g.scale(1, 1 - p.fall * 0.12);

    // ---- smock
    const lift = breath * -1.8 + p.shoulders;
    g.save(); g.translate(0, lift);
    wash(g, SMOCK, PAPER, C.deep, (c) => D.smock.draw(g, c, INK)); D.smock.within(g, () => { D.smockSh.fill(g, INK); }); D.spots.forEach(([x, y, b, r], i) => { const c = tint(SMOCK, INK, [C.accent, C.hot, C.pale][i % 3]); r.fill(g, c); at(g, x, y, 0, 1, () => b.fill(g, c)); });
    g.restore();

    // ---- head
    const step = rest * Math.sin(t * 0.7) * 0.5, hx = -26 + p.x + step * 3 * (1 - creep), hy = -188 + p.y - breath * 1.3 * (1 - creep) + creep * 8 - s.beat * 3, size = p.size * (1.06 - blow * 0.05) * (1 + creep * 0.09), turn = p.turn * (1 - lit) + step * 0.025 * (1 - creep) + creep * 0.1;
    g.save(); g.translate(0, lift); g.translate(hx * 0.6 + 14, -108); D.neck.fill(g, INK, (x, y, o) => { o[0] = x + (hx + 16) * 0.3 * (1 - clamp((y - 60) / 76)); o[1] = y - 60; }); g.restore();
    g.save(); g.translate(0, lift); D.collar.forEach((c) => c.draw(g, tint(SMOCK, PAPER, C.pale), INK)); g.restore();
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size);
    const swing = -turn * 0.7 + Math.sin(t * 1.1) * 0.012, wh = (x, y, o) => { const d = clamp((y + 40) / 200), a = swing * d * d * 1.6; o[0] = x - (y + 60) * a + Math.sin(t * 1.5 + y * 0.03) * 2.2 * d; o[1] = y - Math.abs(x) * 0.02 * Math.sin(t * 1.2) * d; };
    D.hair.fill(g, INK, wh); wash(g, PAINT, null, C.deep, (c) => D.locks.fill(g, c, wh));
    const drop = Math.max(0, p.mouth.open + s.talk * 8 - 6) * 0.72, jaw = (x, y, o) => { const k = smooth(40, 104, y); o[0] = x * (1 - drop * 0.0012 * k); o[1] = y + drop * k; };
    wash(g, SKIN, PAPER, C.pale, (c) => D.face.draw(g, c, INK, jaw));
    D.face.within(g, () => { wash(g, SKIN, null, C.accent, (c) => { D.warm.fill(g, c, jaw); D.warm2.fill(g, c, jaw); }); D.shade.fill(g, INK, jaw); D.shadeFe.fill(g, INK, jaw); D.smear.fill(g, tint(SKIN, INK, C.hot)); D.flecks.fill(g, INK); const k = Math.max(p.gloom, lit); if (k > 0.02) at(g, 0, (k - 1) * 90, 0, 1, () => D.gloom.fill(g, INK)); }, jaw);
    dot(g, -27, 60, 8, 8, PAPER); dot(g, -27, 60, 5.4, 5.4, INK);
    D.shine.fill(g, PAPER, wh);
    const see = D.look(s, t, hx, hy), eye = { x: lerp(see.x, p.lead[0], p.lead[2]) * (1 - lit), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.3, creep) * (1 - lit) }, broke = Math.abs(p.cube[1][1]) > 1, shut = lit > 0 || creep > 0.1 || broke || p.pal > 0.1 || p.cross > 0.1 || s.mood === 'dying' ? 0 : Math.max(F.blink(t, 5.3), blow > 0.5 ? 1 : 0), glow = lit > 0.3 ? (s.glow || PAPER) : null, dark = p.gloom > 0.5 || lit > 0.5;
    const knock = (i, x, y, fn) => { const q = p.cube[i]; at(g, x + q[0], y + q[1], q[2], q[3], fn); };
    for (const [i, x, y, f] of [[0, -37, 4, 1], [1, 37, 2, -1]]) knock(i, x, y, () => judge(g, 0, 0, f, { open: lerp(p.lid[i] * (1 - shut) + creep * (i ? 0.95 : 0.4), 1.1, lit), ang: p.ang, iris: p.iris * (1 - lit * 0.72 - creep * 0.3), color: lit > 0.1 ? null : tint(SKIN, null, C.deep), look: p.cross > 0.01 ? { x: lerp(eye.x, i ? -1.3 : 1.35, p.cross), y: lerp(eye.y, 0.7, p.cross) } : eye, squeeze: i && broke ? 0 : p.squeeze * (1 - lit) }, glow, dark));
    for (const [i, x, f] of [[0, -37, 1], [1, 38, -1]]) { const b = p.brow[i], y = -53 - b[0] * 0.55 - creep * 4 + (dark ? 28 : 0); at(g, x, y, b[1] * f, 1, () => line(g, [[-20, 1, 6], [0, -2, 9], [16, 0, 8]], PAPER)); }          // two dashes, one per opinion
    knock(2, 2, 18, () => at(g, -2, -18, 0, 1, () => D.nose.fill(g, INK)));
    const m = { ...p.mouth }; if (creep) { m.creep = Math.max(m.creep, creep * 1.25); m.bend = lerp(m.bend, -6, creep); m.skew *= 1 - creep; m.w += 10 * creep; }
    m.open += s.talk * 11 * Math.abs(Math.sin(t * 11));
    knock(3, -3, 78, () => pout(g, m, INK, PAPER, tint(SKIN, null, C.hot)));
    if (p.tear > 0.02) { const u = p.tear; line(g, [[-40, 24, 1], [-42, 24 + 26 * u, 3], [-41, 24 + 52 * u, 5]], INK); F.drop(g, -41, 26 + 56 * u, 6.5, Math.PI / 2, tint(SKIN, INK, C.deep), tint(SKIN, PAPER, INK)); }
    if (p.bead > 0.05) { const u = (t * 0.34) % 1, z = Math.min(1, u * 6) * p.bead; F.drop(g, -75 + 3 * u, -34 + 84 * u * u, 7.5 * z, Math.PI / 2, tint(SKIN, PAPER, C.deep), INK); }
    if (BT.Doodles) { const q = p.cube, w = m.open > 3 ? m.w : 27; BT.Doodles.draw(g, t, { eyes: [[-37 + q[0][0], 4 + q[0][1], 27], [37 + q[1][0], 2 + q[1][1], 27 * q[1][3]]], mouth: [-3 + q[3][0], 76 + q[3][1], w], chin: [2, 106 + drop], brow: [4, -46, 62], top: [0, -78, 74, 58], k: 1 }); }
    // ---- hat
    const tip = D.tip(t, turn), q = p.beret; g.save(); g.translate(q[0], q[1] - Math.max(0, blow) * 16); g.translate(0, -70); g.rotate(q[2] + (tip - turn) * 0.7 + Math.sin(t * 0.9) * 0.008 - 0.04); g.translate(0, 70);
    const wb = (x, y, o) => { const d = clamp((Math.abs(x) - 70) / 120); o[0] = x; o[1] = y + (Math.sin(t * 1.1 + (x < 0 ? 0 : 2)) * 4 + turn * x * 0.12) * d; };
    D.beret.fill(g, INK, wb); wash(g, HAT, null, C.hot, (c) => { g.save(); D.beret.clip(g, wb); D.beretLit.fill(g, c, wb); g.restore(); }); D.nub.fill(g, INK); D.beretLn.fill(g, PAPER, wb);
    at(g, 52, -122, 0, 1, () => { const c = tint(HAT, PAPER, C.accent); D.beretPaint.fill(g, c); D.beretRun.fill(g, c); });
    g.restore();
    g.restore();
    if (p.over < 0.5) { if (D.arm.kind === 'pal') palette(g, t, p, hx + 44 * size, hy + 3); else arms(g, t, s, p, breath, rest); }
    g.restore(); g.restore();
  }
  /* x, y: the eye that is looking through it */
  function palette(g, t, p, x, y) {
    const up = (1 - D.arm.up) * 330, j = Stage.calm ? 0 : 1;
    at(g, x + Math.sin(t * 39) * 1.5 * j, y + up + Math.sin(t * 34) * 1.5 * j, 0, 1, () => {
      tube(g, [[214, 250, 112], [198, 156, 104], [156, 104, 72]], tint(SMOCK, PAPER, C.deep), { w: [2, 7], round: 1, blunt: 0.3, inside: (q, u, N) => { F.combed(q, u, N, 0.16, INK, 4); speck(q, u, N, 5, tint(SMOCK, INK, C.accent)); } });
      at(g, 148, 84, -0.62, NEAR, () => F.hand(g, HOLD, skin(), { long: 1.12, slim: 0.86, prop: () => at(g, 0, -36, 0.62, 1 / NEAR, () => at(g, -123, -49, 0, 1, () => {
        g.save(); g.beginPath(); g.rect(-200, -200, 520, 420); g.ellipse(0, 0, 43, 39, 0.1, 0, TAU); g.clip('evenodd'); D.pal.draw(g, PAPER, INK); if (wet.k[PAINT] >= 0.5) D.palBlobs.forEach((b, i) => b.fill(g, [C.hot, C.deep, C.accent, RED, C.deep][i])); else D.palPaint.fill(g, INK); D.palHi.fill(g, PAPER); g.restore();
        g.beginPath(); g.ellipse(0, 0, 43, 39, 0.1, 0, TAU); g.lineWidth = 5.5; g.strokeStyle = INK; g.stroke(); line(g, [[-42, 12, 0.6], [-16, 40, 7], [28, 33, 0.8]], INK);
      })) }));
    });
  }
  /* one arm, two jobs: measuring you, or holding the brush. whichever is not needed waits under the desk. NEAR, FAR: it is the same hand, and nobody may see it grow */
  const NEAR = 1.18, FAR = 0.9;
  function arms(g, t, s, p, breath, rest = 0) {
    const kind = D.arm.kind, sunk = (1 - D.arm.up) * 330, flesh = skin().fill, cloth = tint(SMOCK, PAPER, C.deep); if (sunk > 325) return;
    if (kind !== 'thumb') {
      const x = p.hand[0], y = p.hand[1] + sunk, ey = p.elbow[1] + sunk * 0.6, c = Math.cos(p.wrist), d = Math.sin(p.wrist);
      tube(g, [...(ey < -20 ? [[p.elbow[0] - 14, ey + 150, 114]] : []), [p.elbow[0], ey + 30, 96], [lerp(p.elbow[0], x, 0.5) + 16, lerp(ey, y, 0.5) + 8, 88], [x - d * 25, y + c * 25, 67]], cloth, { w: [2, 7], round: 1, blunt: 0.3, inside: (q, u, N) => { F.combed(q, u, N, 0.16, INK, 4); speck(q, u, N, 5, tint(SMOCK, INK, C.accent)); } });
      const tip = [0, -36];
      at(g, x, y - breath * 1.4, p.wrist, NEAR, () => F.hand(g, p.fingers, skin(), { long: 1.12, slim: 0.8, shade: c > 0.3, prop: kind === 'brush' ? () => at(g, tip[0], tip[1], p.prop[0], 1, () => brushTool(g, t)) : null }));
      if (p.drip > 0.4 && kind === 'brush') { const a = p.wrist + p.prop[0], bx = x + (Math.sin(p.wrist) * 36 + Math.sin(a) * 112) * NEAR, by = y - (36 * c + Math.cos(a) * 112) * NEAR; for (let i = 0; i < 2; i++) { const u = (t * 1.1 + i * 0.5) % 1; F.drop(g, bx, by + u * u * 150, 5.5 * Math.min(1, u * 5), Math.PI / 2, tint(PAINT, INK, C.hot), tint(PAINT, PAPER, INK)); } }
    }
    if (kind === 'thumb') {
      const k = (t * 0.42) % 3, up = -24 * rest * smooth(1, 1.12, k) * (1 - smooth(2, 2.12, k)), flat = Math.max(rest * smooth(2.3, 2.42, k) * (1 - smooth(2.86, 2.98, k)), p.verdict) + Math.min(0, p.verdict);
      const x = p.thumb[0] + Math.sin(t * 0.8) * 2, y = p.thumb[1] + sunk + up - breath * 2 + flat * -6;
      at(g, x, y, p.thumb[2] + Math.sin(t * 1.1) * 0.012, FAR, () => {
        wash(g, SMOCK, PAPER, C.deep, (q) => D.cuff.draw(g, q, INK)); D.cuff.within(g, () => { D.cuffSh.fill(g, INK); D.cuffLn.fill(g, INK); const q = tint(SMOCK, INK, C.accent); dot(g, -58, 62, 9, 8, q); dot(g, -44, 74, 4, 4, q); }); D.cuffIn.fill(g, INK);
        at(g, 0, -4, -flat * 1.45, 1, () => {
          at(g, -4, -92, p.bend * 0.7 + Math.sin(t * 1.9) * 0.02, 1, () => { D.thumb.draw(g, flesh, INK); D.thumb.within(g, () => { D.thumbInk.fill(g, INK); wash(g, PAINT, null, C.hot, (q) => at(g, 0, -7, 0, 1, () => D.thumbInk.fill(g, q))); }); D.whorl.fill(g, PAPER); D.thumbLn.fill(g, INK); });
          D.fist.draw(g, flesh, INK); D.fist.within(g, () => D.fistSh.fill(g, INK)); D.bars.forEach((b) => b.draw(g, flesh, INK)); D.barLn.fill(g, INK);
        });
      });
    }
  }

  /* a hand hung over the page's top edge by the wrist: five separate fingers with joints, nothing like a paw.
     o: s scale, fingers [[root x, root y, reach over the edge, sideways, width]...], tap(i) 0..1, press, lift, nail(g, i) at each tip, skin, over(g), arm(g) */
  function drape(g, x, y, skin, o) {
    const lift = o.lift || 0, ink = skin.ink; if (lift > 0.985) return; const up = smooth(0, 1, lift);
    at(g, x - up * 200, y - up * 250 - Math.sin(up * Math.PI) * 24, -0.45 * up, o.s, () => {
      const F2 = o.fingers.map((f, i) => { const d = Math.max(o.tap ? o.tap(i) : 0, clamp(lift * 2.2 - i * 0.12)); return { x0: f[0], y0: f[1], x1: f[0] + f[3] * 0.45, y1: -6 - d * 16, x2: f[0] + f[3], y2: f[2] * (1 - d * 0.55) + (o.press || 0) * 4, w: f[4], d }; });
      if (lift < 0.3) for (const f of F2) line(g, [[f.x1 + 9, 2, f.w * 0.9], [f.x2 + 9 + f.d * 5, f.y2 + 2 + f.d * 8, f.w * 0.96]], ink);
      o.arm(g); o.palm.draw(g, skin.fill, ink); o.palm.within(g, () => o.palmSh.fill(g, ink));
      F2.forEach((f, i) => {
        tube(g, [[f.x0, f.y0, f.w * 1.04], [f.x1, f.y1, f.w * 1.1], [f.x2, f.y2, f.w * 0.72]], skin.fill, { w: [1.8, 5.5], shade: 0.7, ink, blunt: 1.15, inside: o.inside ? (q, u, N) => o.inside(q, u, N, i, f) : null });
        dot(g, f.x0, f.y0, f.w * 0.44, f.w * 0.4, skin.fill);
        line(g, [[f.x1 - f.w * 0.36, f.y1 + 1, 0.5], [f.x1, f.y1 - 3, 2.8], [f.x1 + f.w * 0.34, f.y1 + 1.6, 0.5]], ink);
        if (o.nail) at(g, f.x2, f.y2, Math.atan2(f.y2 - f.y1, f.x2 - f.x1) - Math.PI / 2, 1, () => o.nail(g, i, f));
      });
      if (o.over) o.over(g);
    });
  }
  function studentHand(g, t, s) {
    const p = D.pose(s, t), q = corner(84, 0), busy = p.drum;
    const tap = (i) => { const k = ((t * Math.max(1, busy)) % 2.9) * 3.2 - i * 0.42; return busy > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    g.save(); if (p.sink) g.translate(-p.sink * 0.7, p.sink * 0.1);
    const cloth = tint(SMOCK, PAPER, C.deep), dye = (i) => tint(PAINT, INK, [C.deep, C.hot, C.accent, C.deep, C.hot][i]);
    drape(g, q.x, q.y, skin(), {
      s: 0.92, tap, lift: s.lift, press: p.grip + s.hurt, palm: D.paw || (D.paw = pawShape()), palmSh: D.pawSh,
      fingers: [[-38, -28, 30, -12, 19], [-12, -32, 42, -2, 21], [14, -30, 40, 8, 21], [38, -22, 28, 20, 19]],
      arm: () => tube(g, [[-240, 6, 96], [-150, -22, 88], [-74, -38, 66]], cloth, { w: [2, 7], shade: 1.2, blunt: 0.2, inside: (c, u, N) => { F.combed(c, u, N, 0.2, INK, 9); speck(c, u, N, 21, tint(SMOCK, INK, C.accent)); } }),
      inside: (c, u, N, i) => { c.fillStyle = dye(i); c.beginPath(); const e = Math.round(u.length * [0.52, 0.42, 0.48, 0.6][i]); for (let k = e; k < u.length; k++) c.lineTo(u[k][0] + N[k][0] * u[k][2], u[k][1] + N[k][1] * u[k][2]); c.lineTo(u[u.length - 1][0], u[u.length - 1][1] + 30); for (let k = u.length - 1; k >= e; k--) c.lineTo(u[k][0] - N[k][0] * u[k][2], u[k][1] - N[k][1] * u[k][2]); c.fill(); },          // dipped to the second joint
      nail: (c, i, f) => { dot(c, 0, 2, f.w * 0.24, f.w * 0.3, PAPER); },
      over: () => { tube(g, [[34, -30, 20], [62, -22, 19], [84, -10, 15]], skin().fill, { w: [1.6, 5], blunt: 1.1 }); dot(g, 84, -10, 8.4, 7, dye(4), 0.4); dot(g, 32, -30, 9, 8, skin().fill); },
    });
    if (p.over >= 0.5) arms(g, t, s, p, 0);
    g.restore();
  }
  function pawShape() { seed(60800); D.pawSh = blot('-90,-20! -40,-26 0,-20 40,-22 60,-6! 60,20! -90,20!', { rough: 0.8 }); return form('-86,-62 -50,-68 -10,-66 26,-56 50,-38 52,-18 30,-10 -10,-12 -48,-10 -84,-18', { w: [1.8, 5], rough: 0.6 }); }

  /* ================================================================ GALLERY
     A museum wall, a valley that belongs to no country, and the previous visitors. */
  /* put an authored string somewhere else: move, turn, scale */
  function put(str, x, y, rot = 0, k = 1, flip = 1) {
    const c = Math.cos(rot), d = Math.sin(rot);
    return str.trim().split(/\s+/).map((q) => { const e = q.endsWith('!'), a = q.replace('!', '').split(',').map(Number), px = a[0] * k * flip, py = a[1] * k; return `${(x + px * c - py * d).toFixed(1)},${(y + px * d + py * c).toFixed(1)}${a[2] === undefined ? '' : ',' + a[2] * k}${e ? '!' : ''}`; }).join(' ');
  }
  const IN = { l: -190, r: 190, t: -320, b: 74 }, OUT = { l: -237, r: 237, t: -374, b: 118 };       // the frame, inside and outside

  function paintWall(g, mode, v) {
    seed(63000 + mode); g.fillStyle = mode ? C.ink : C.hot; g.fillRect(-520, -560, 1040, 640);
    const eyeMotif = '-24,0! -12,-11 0,-14 12,-11 24,0! 12,10 0,13 -12,10', leaf = '0,-20! 9,-34 0,-54 -9,-34';
    for (let y = -470, j = 0; y < 60; y += 62, j++) for (let x = -496 + (j % 2) * 38; x < 520; x += 76) {
      if (Math.abs(x) < 210 && y > -340) continue;
      const ink = mode ? C.hot : C.ink; blot(put(eyeMotif, x, y), { rough: 0.6 }).fill(g, ink); dot(g, x, y, 8, 8.5, mode ? C.ink : C.hot); dot(g, x, y, 4, 4.4, ink);
      for (const a of [0, Math.PI]) blot(put(leaf, x, y, a), { rough: 0.5 }).fill(g, ink);
    }
    if (mode) {                                                       // the wall gives up in strips
      for (const [x, w, y] of [[-330, 70, -210], [-268, 40, -90], [318, 64, -250], [262, 36, -120], [390, 60, -60], [-400, 50, -60]]) form(`${x - w / 2},-560! ${x + w / 2},-560! ${x + w / 2 - 4},${y - 40}! ${x + w * 0.2},${y - 18}! ${x},${y + 16}! ${x - w * 0.3},${y - 26}!`, { w: [2, 5], rough: 1.4 }).draw(g, C.deep, C.ink);
    } else {
      blot('-196,-300! 268,-360! 284,90! -180,100!', { rough: 1.4 }).fill(g, C.ink);                                            // the frame's shadow
      feather('262,-352 276,-140 282,60', { n: 9, len: [16, 46], w: 24, dir: 0.24, flat: 1 }).fill(g, C.ink);
    }
    // wainscot, and the wall's other pictures
    g.fillStyle = C.ink; g.fillRect(-520, -74, 1040, 700);
    brush('-520,-78,7 0,-76,8 520,-80,7', { rough: 1 }).fill(g, C.accent);
    if (!mode) {
      at(g, -306, -214, -0.07, 1, () => {                             // still life. it is over
        form('-56,-48! 56,-50! 57,50! -55,49!', { w: [2.4, 7], rough: 0.8 }).draw(g, C.accent, C.ink); form('-42,-35! 42,-36! 43,36! -41,35!', { w: [1.6, 2.4], rough: 0.6 }).draw(g, C.deep, C.ink);
        blot('-42,16! 42,14! 43,36! -41,35!').fill(g, C.ink); blot('-30,6! 30,6! 20,24 0,29 -20,24', { rough: 0.5 }).fill(g, C.pale); blot('4,6! 30,6! 20,24 2,29!', { rough: 0.5 }).fill(g, C.ink);
        brush('-10,-18,4 -6,-6,1.8 -10,5,4', { rough: 0.3 }).fill(g, C.pale); brush('10,-10,4 8,-3,1.8 12,5,4', { rough: 0.3 }).fill(g, C.pale); brush('-24,4,2 -30,-10,5 -20,-16,2', { rough: 0.3 }).fill(g, C.accent);
        for (const s of ['-50,-30,.5 -49,-10,3 -50,20,.5', '49,-30,.5 50,0,3 50,26,.5', '-30,-43,.5 0,-43,3 30,-44,.5']) brush(s, { rough: 0.4 }).fill(g, C.ink);
      });
      at(g, 309, -232, 0.05, 1, () => {                               // the rule
        form('-48,-46! 48,-48! 49,46! -47,47!', { w: [2.4, 7], rough: 0.8 }).draw(g, C.pale, C.ink); say(g, 'NO', 0, -25, 30, 0, C.hot, 'Display'); say(g, 'FLASH', 0, 1, 25, 0, C.ink, 'Display'); say(g, 'she wakes up', 0, 27, 16.5, -0.03, C.ink);
      });
    }
    // what is left of the people who did not read it: three cameras and a shoe
    const cam = (x, y, r, k, c) => at(g, x, y, r, k, () => { form('-26,-15! -12,-16! -8,-24! 8,-24! 12,-16! 26,-15! 27,16! -26,17!', { w: [2, 5], rough: 0.6 }).draw(g, c, C.ink); dot(g, 1, 1, 12.6, 12.6, C.ink); dot(g, 1, 1, 9.4, 9.4, C.pale); dot(g, 1, 1, 6.4, 6.4, C.ink); dot(g, 20, -10, 3, 2.4, C.ink); });
    
    // brass post and rope. she is on the wrong side of it
    for (const x of [-268, -372]) { form(`${x - 6},-104! ${x + 6},-104! ${x + 7},20! ${x - 7},20!`, { w: [1.6, 4], shade: 0 }).draw(g, C.accent, C.ink); const k = form(`${x - 11},-114 ${x},-125 ${x + 11},-114 ${x},-103`, { w: [1.6, 4] }); k.draw(g, C.accent, C.ink); }
    brush('-372,-94,13 -340,-44,15 -300,-44,15 -268,-94,13', { rough: 0.7 }).fill(g, C.ink); brush('-372,-95,8 -340,-46,10 -300,-46,10 -268,-95,8', { rough: 0.5 }).fill(g, C.hot);
    // parquet
    g.fillStyle = C.ink; g.fillRect(-520, 6, 1040, v.b + 40); const Q = rnd(63);
    for (let i = 0, y = 34; y < v.b + 30; y += 38 + i * 5, i++) for (const d of [-1, 1]) for (let k = 0; k < 3; k++) { const x = d * (236 + k * 62 + (i % 2) * 24); if (Q() < 0.24) continue; brush(`${x},${y},1 ${x + d * 26},${y + (k + i) % 2 * 12 - 6},5 ${x + d * 52},${y + ((k + i) % 2 ? 9 : -9)},1`, { rough: 0.8, step: 8 }).fill(g, C.accent); }
    cam(330, 34, 0.18, 1, C.accent); cam(352, 70, -0.4, 0.94, C.deep); cam(318, 88, -0.12, 0.86, C.pale);
    at(g, 340, 124, -0.1, 0.9, () => { form('-30,-22! -14,-24! -6,-10 14,-4 30,2 30,12! -30,12!', { w: [2, 5], rough: 0.6 }).draw(g, C.hot, C.ink); brush('-30,12,5 0,13,5 31,12,5', { rough: 0.3 }).fill(g, C.pale); for (const x of [-4, 4]) brush(`${x},-14,2 ${x + 8},-8,2`, { rough: 0.2 }).fill(g, C.pale); });
  }
  /* the valley: a river that goes nowhere, and a road people keep trying to leave by */
  function paintValley(g) {
    seed(63300); g.fillStyle = C.deep; g.fillRect(IN.l - 46, IN.t - 46, 480, 500); g.fillStyle = C.ink; g.fillRect(-240, -150, 480, 70); g.fillStyle = C.accent; g.fillRect(-240, -118, 480, 260);
    for (const s of ['-196,-268,3 -150,-276,13 -96,-268,3', '104,-292,3 150,-298,11 196,-288,4', '120,-238,2 160,-243,8 198,-236,2']) brush(s, { rough: 1.4, dry: 0.3 }).fill(g, C.pale);
    blot('-200,-150! -186,-196 -172,-214! -160,-190 -150,-232! -140,-240! -128,-196 -112,-180! -96,-140! -96,-90! -200,-90!', { rough: 1.6 }).fill(g, C.ink);
    blot('200,-140! 190,-206! 178,-226! 166,-196 156,-206! 144,-168 128,-150! 108,-120! 108,-90! 200,-90!', { rough: 1.6 }).fill(g, C.ink);
    for (const s of ['-172,-212,.5 -180,-186,4 -190,-160,.6', '-144,-236,.5 -150,-206,5 -162,-176,.6', '-138,-236,.5 -130,-206,3 -124,-190,.5', '178,-222,.5 170,-196,4 158,-176,.6', '192,-204,.5 188,-180,4 178,-156,.5']) brush(s, { rough: 0.8 }).fill(g, C.pale);
    blot('-200,-120! -160,-132 -100,-118! -60,-100! -60,60! -200,60!', { rough: 1.4 }).fill(g, C.accent); blot('200,-124! 150,-134 104,-112! 60,-90! 60,60! 200,60!', { rough: 1.4 }).fill(g, C.accent);
    // road on the left, river and a bridge on the right
    brush('-150,-122,3 -168,-112,5 -140,-98,8 -176,-80,13 -146,-56,20 -190,-24,34', { rough: 0.8 }).fill(g, C.ink); brush('-150,-122,1.4 -168,-112,2.6 -140,-98,4.6 -176,-80,8 -146,-56,13 -190,-24,25', { rough: 0.6 }).fill(g, C.pale);
    brush('140,-126,4 168,-112,8 146,-92,14 178,-66,24 160,-20,40', { rough: 0.9 }).fill(g, C.ink); brush('140,-126,2 168,-112,4.6 146,-92,9 178,-66,17 160,-20,30', { rough: 0.6 }).fill(g, C.deep);
    brush('132,-84,5 158,-102,7 186,-84,5', { rough: 0.5 }).fill(g, C.ink); brush('134,-90,2 158,-107,3 184,-90,2', { rough: 0.3 }).fill(g, C.pale);
    for (const [x, y, h] of [[-122, -108, 22], [-114, -100, 17], [118, -104, 20], [126, -98, 15], [-186, -112, 16]]) blot(`${x - 5},${y}! ${x - 4},${y - h * 0.5} ${x},${y - h} ${x + 4},${y - h * 0.5} ${x + 5},${y}!`, { rough: 0.6 }).fill(g, C.ink);
  }
  function buildGallery() {
    seed(63600); W = { sprites: [] };
    const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); W.sprites.push(s); return s; };
    W.valley = bake(paintValley, [IN.l - 42, IN.t - 34, IN.r + 42, IN.b + 6], { still: true });
    W.tear = blot(F.star(15, 70, 112, 64), { rough: 1 });
    W.cloud = [blot('-250,-380! 10,-380! 14,-356 -12,-342! -22,-322 -56,-326! -66,-300 -104,-306! -108,-276 -144,-276! -140,-246 -168,-236! -160,-204 -186,-192! -176,-160 -204,-146! -226,-132 -250,-146!', { rough: 1.2 }), blot('250,-380! -30,-380! -30,-352 4,-346! 12,-318 44,-324! 54,-294 84,-300! 90,-264 118,-262! 114,-228 138,-214! 130,-182 152,-168! 150,-136 178,-126! 208,-112 250,-126!', { rough: 1.2 })];
    W.chips = [bake((g) => { form('-15,-6! -2,-13! 14,-5! 9,10! -8,12!', { w: [1.6, 4] }).draw(g, C.pale, C.ink); brush('-6,-6,.4 0,0,2 6,3,.4', { rough: 0.2 }).fill(g, C.ink); }, [-20, -20, 22, 22], { still: true }), bake((g) => { form('-10,-9! 8,-8! 12,6! -4,11!', { w: [1.6, 4] }).draw(g, C.accent, C.ink); }, [-16, -16, 18, 18], { still: true })];
    // frame: two outlines, one hole
    const box = (b, o) => form(`${b.l},${b.t}! 0,${b.t - (o.e || 0)} ${b.r},${b.t}! ${b.r + (o.e || 0)},-130 ${b.r},${b.b}! ${b.l},${b.b}! ${b.l - (o.e || 0)},-130`, { step: 9, ...o });
    const ring = (a, b) => new Shape([0, 1, 2].map((k) => { const h = b.v[k][0], r = new Float32Array(h.length); for (let i = 0; i < h.length; i += 2) { r[i] = h[h.length - 2 - i]; r[i + 1] = h[h.length - 1 - i]; } return [a.v[k][0], r]; }));
    const o = box(OUT, { w: [3, 7], rough: 1.4, e: 5, shade: 0.8 }), i = box(IN, { w: [2, 3], rough: 0.8, e: -2 }), mid = (b, d) => ({ l: b.l - d, r: b.r + d, t: b.t - d, b: b.b + d });
    W.ink = ring(o.out, box(mid(IN, -5), { rough: 0.8 }).inn); W.gold = ring(o.inn, i.inn);
    W.lipInk = ring(box(mid(IN, 13), { rough: 0.7 }).inn, box(mid(IN, 9.6), { rough: 0.7 }).inn); W.lipShade = ring(box(mid(IN, 9.6), { rough: 0.7 }).inn, box({ l: IN.l - 1, r: IN.r + 7.5, t: IN.t - 1, b: IN.b + 8 }, { rough: 0.7 }).inn);
    const curl = ['-20,7,.6 -17,-7,3.6 -6,-9,4.6 -2,0,3.4 -9,4,2 -11,-1,.8', '-2,-2,1 6,-11,4 18,-10,4.4 21,1,3.4 13,5,2.4 12,-1,.8', '-1,9,.6 8,6,4 20,11,.6'], leaf = '-3,2! 4,-7 12,-6 9,3! 3,9 -4,8!', marks = [], leaves = [], beads = [], hi = [];
    const motif = (x, y, r, f) => { curl.forEach((c) => marks.push(brush(put(c, x, y, r, 1, f), { rough: 0.3 }))); leaves.push(blot(put(leaf, x, y, r, 1, f), { rough: 0.3 })); };
    for (let y = -284, k = 0; y < 90; y += 47, k++) for (const d of [-1, 1]) motif(d * 220, y, Math.PI / 2, k % 2 ? d : -d);
    for (let x = -132, k = 0; x < 150; x += 44, k++) motif(x, -354, 0, k % 2 ? 1 : -1);
    for (let y = -306; y < 70; y += 13.5) for (const d of [-1, 1]) beads.push(blot(put('-3,0 0,-3.4 3,0 0,3.4', d * 206, y), { rough: 0.2, step: 5 })); for (let x = -196; x < 200; x += 13.5) beads.push(blot(put('-3,0 0,-3.4 3,0 0,3.4', x, -336), { rough: 0.2, step: 5 }));
    for (let y = -300; y < 80; y += 62) { hi.push(brush(`-233,${y},.6 -234.5,${y + 24},3.6 -233,${y + 48},.6`, { rough: 0.4 }), brush(`210.6,${y + 8},.5 211.6,${y + 30},2.6 210.6,${y + 50},.5`, { rough: 0.4 })); }
    for (let x = -190; x < 190; x += 76) hi.push(brush(`${x},-370,.6 ${x + 30},-371.4,3 ${x + 60},-370,.6`, { rough: 0.4 }));
    W.marks = merge(...marks, ...beads); W.leaves = merge(...leaves); W.hi = merge(...hi);
    W.flat = bake((g) => frame(g, 0, null, STILL), [-246, -384, 246, 128], { still: true });
    // the corners are cherubs. they were told it would be a good school
    W.cherub = form('-24,-8 -20,-24 0,-31 20,-24 24,-8 21,12 9,24 0,26 -9,24 -21,12', { w: [2, 5], rough: 0.6 }); W.wing = [form('-10,8! -30,-12 -46,-14 -40,-2! -48,4 -38,10! -42,18 -28,22 -8,22!', { w: [2, 5], rough: 0.6 }), form('10,8! 30,-12 46,-14 40,-2! 48,4 38,10! 42,18 28,22 8,22!', { w: [2, 5], rough: 0.6 })];
    W.locks = all(['-22,-10,2 -18,-24,7 -6,-26,3', '-8,-26,3 2,-33,8 12,-25,3', '12,-26,2 22,-20,7 23,-6,2'], brush, { rough: 0.4 });
    // Dot's beret, hung where she left it
    W.beret = bake((g) => { blot('-38,8! -58,2 -62,-14 -44,-30 -10,-38 26,-34 46,-20 48,-4 32,8! 0,2', { rough: 0.8 }).fill(g, C.ink); brush('-6,-36,5 -5,-44,3', { rough: 0.2 }).fill(g, C.ink); brush('-54,-6,.5 -40,-20,3 -20,-28,.6', { rough: 0.4 }).fill(g, C.deep); blot(splat(7.5, 71, 11), { rough: 0.4 }).fill(g, C.ink); at(g, 18, -20, 0, 1, () => blot(splat(8, 71, 11), { rough: 0.4 }).fill(g, C.pale)); }, [-68, -50, 54, 14]);
    L.wall = Stage.layer((g, v) => paintWall(g, 0, v)); L.night = Stage.layer((g, v) => paintWall(g, 1, v));
    // phase two breaks the frame along these lines: [clip polygon, flies to x, y, turn, at which share of enraged]
    W.shards = [['-260,-400! -90,-400! -118,-300! -170,-262! -260,-250!', -8, -10, -0.16, 0.2], ['-90,-400! 74,-400! 56,-300! -118,-300!', 6, -16, 0.07, 0.42], ['74,-400! 260,-400! 260,-268! 176,-280! 56,-300!', 12, -8, 0.18, 0.12], ['-260,-250! -170,-262! -180,-150! -260,-128!', -10, 6, 0.13, 0.55], ['-260,-128! -180,-150! -176,-20! -260,-40!', 5, 8, -0.12, 0.3], ['260,-268! 176,-280! 182,-176! 260,-190!', 12, -4, -0.2, 0.62], ['260,-190! 182,-176! 178,-60! 260,-34!', -4, 6, 0.11, 0.36], ['-260,-40! -176,-20! -170,130! -260,130!', -6, 0, 0.05, 0.7], ['260,-34! 178,-60! 170,130! 260,130!', 6, 0, -0.06, 0.5]]
      .map(([q, x, y, r, th]) => { const P = q.split(' ').map((a) => a.replace('!', '').split(',').map(Number)), cx = P.reduce((a, b) => a + b[0], 0) / P.length, cy = P.reduce((a, b) => a + b[1], 0) / P.length; return { P, x, y, r, th, cx, cy }; });
  }
  /* the previous visitors. they walk towards you, and every time they nearly make it */
  function lostKids(g, t, e) {
    const road = [[-150, -122, 0.3], [-166, -112, 0.4], [-142, -98, 0.56], [-172, -80, 0.8], [-150, -58, 1.15], [-176, -34, 1.6]];
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.028 + i / 3) % 1, k = u * 5, j = Math.min(4, Math.floor(k)), f = k - j, a = road[j], b = road[j + 1], x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f), z = lerp(a[2], b[2], f) * Math.min(1, (1 - u) * 14, u * 30), h = Math.sin(t * 7 + i * 2) * 0.5, wave = Math.sin(t * 9 + i) * 0.4;
      at(g, x, y, 0, z, () => { const c = C.ink; line(g, [[-1, -9, 3], [-2 - h * 3, 0, 2.4]], c); line(g, [[1, -9, 3], [2 + h * 3, 0, 2.4]], c); line(g, [[0, -21, 5.5], [0, -8, 7]], i === 1 ? C.hot : c); dot(g, 0, -26, 5, 5.4, c); line(g, [[-2, -18, 2.6], [-8, -27 - wave * 4, 2.2]], c); line(g, [[2, -18, 2.6], [8, -28 + wave * 4, 2.2]], c); if (z > 0.7 && i !== 1) { g.fillStyle = C.ink; g.fillRect(-18, -50, 36, 17); g.fillStyle = C.pale; g.fillRect(-16.4, -48.4, 32.8, 13.8); say(g, 'HELP', 0, -41, 10.5, 0, C.ink, 'Display'); } });
    }
  }
  function world(g, t, s) {
    inWorld = true; const e = s.enraged;
    if (L.night.dirty && (e > 0 || s.hp < 0.7)) L.night.paint();
    if (e <= 0) lay(g, L.wall); else if (e >= 1) lay(g, L.night);
    else { lay(g, L.wall); g.save(); g.translate(0, -200); W.tear.clip(g, (x, y, o) => { const k = e * e * 6.2; o[0] = x * k; o[1] = y * k; }); g.translate(0, 200); lay(g, L.night); g.restore(); }
    // the wallpaper watches too
    if (e < 0.5) for (let i = 0; i < 6; i++) { const x = (i % 2 ? 1 : -1) * [306, 268, 344][i >> 1], y = [-346, -284, -160][i >> 1] + (i % 2 ? 0 : 0), q = clamp((s.look.x - x) / 300, -1, 1), b = (t + i * 1.3) % 4.7 < 0.16; if (Math.abs(x) > Stage.view.r + 20) continue; dot(g, x, y, 21, b ? 2 : 11, C.ink); if (!b) { dot(g, x, y, 17, 8.6, C.pale); dot(g, x + q * 7, y + 2, 5.4, 5.6, C.ink); } }
    if (e > 0.3) rising(g, t, e, Stage.view.r > 300 ? 14 : 10, 8, 380);
  }
  /* paint that has stopped believing in down */
  function rising(g, t, e, n, sd, half) {
    for (let i = 0; i < n; i++) {
      const h = F.hash(i * 7 + sd), x = (i + 0.5) / n * half * 2 - half + h * 20, v = 0.1 + 0.08 * Math.abs(h), u = (t * v + Math.abs(F.hash(i * 3 + sd))) % 1, y = lerp(60, -470, u) , l = 120 + 90 * Math.abs(F.hash(i * 5 + sd)), w = (11 + 9 * Math.abs(F.hash(i * 11 + sd))) * clamp((e - 0.3) * 3), c = [C.deep, C.hot, C.accent, C.deep, C.pale][i % 5], z = Math.sin(t * 1.4 + i) * 5;
      if (Math.abs(x) > Stage.view.r + 24) continue;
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
       off    [0..1, angle, y] the smile comes loose at one corner, hangs by the other and falls. It was never attached to anything
       sign   0..1 the plaque comes up. museums have rules      low 1 the sleeve comes in from the side, 0 from under the desk
       cross  0..1 both eyes on what is on her nose      slit how far the two halves of the smile have slipped apart along the cut
       slide  [x, y, turn] the smile, tiptoeing off without her      bead 0..1 she sweats varnish */
  const REST = { curl: [0.12, 0.1, 0.14, 0.2], spread: 0.28, thumb: -0.32, tuck: 0.35, lean: -0.12 };
  const PINCH = { curl: [0.56, 0.62, 0.5, 0.18], spread: 0.35, thumb: 0.55, tuck: 0.45, lean: 0 };
  const GRIN = { w: 160, lift: 92, open: 15, skew: 0, wave: 0, run: 0 };
  const LEER = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, out: 0, bow: 0, lid: [0.62, 0.62], ang: 0, iris: 1, smile: GRIN, hand: [-52, -36], wrist: -1.6, fingers: REST, elbow: [176, -56], back: 1, over: 1, load: 0, aim: -2.62,
      zoom: 1.14, hang: 0, crack: 0.35, gum: 0, storm: 0, lead: [0, 0, 0], sink: 0, grip: 0, tap: 1, still: 1, off: [0, 0, 0], sign: 0, low: 1, cross: 0, slit: 0, slide: [0, 0, 0], bead: 0,
    },
    /* a hand to the mouth, for manners. it does not cover it. nothing would */
    smug: (mt, t) => ({ low: 0.5, x: 6, y: -6, turn: 0.09, lid: [0.34, 0.3], smile: { ...GRIN, w: 184, lift: 112, open: 20, run: 0.6 }, hand: [104, -46 + Math.sin(t * 2.2) * 2], wrist: -0.72 + Math.sin(t * 2.2) * 0.03, fingers: { curl: [0.12, 0.2, 0.3, 0.4], spread: 0.4, thumb: -0.4, tuck: 0.3, lean: 0 }, elbow: [214, -44], tap: 0, still: 0 }),
    /* she can measure too */
    think: (mt, t) => ({ low: 0, x: -8, y: 0, turn: -0.08, lid: [0.86, 0], iris: 0.9, smile: { ...GRIN, w: 120, lift: 46, open: 7, skew: 0.5 }, hand: [146, -108 + (Math.floor(t * 1.4) % 2) * -26], wrist: 0.02, fingers: { curl: [1, 1, 1, 1], spread: 0, thumb: 0.02, tuck: -0.08, lean: 0 }, elbow: [214, 20], back: 0, over: 0, zoom: 1.32, tap: 0, still: 0 }),
    rattled: (mt, t) => ({ low: 0, x: -10 + Math.sin(t * 37) * 1.2, y: -4, turn: -0.05, size: 0.97, lid: [1.25, 1.2], iris: 0.42, smile: { w: 118, lift: 8, open: 17, skew: 0, wave: 1, run: 0 }, hand: [140 + Math.sin(t * 33) * 2, -120], wrist: 0.12, fingers: F.hand.open, elbow: [210, 24], back: 0, over: 0, hang: 0.03 * Math.sin(t * 9) * Math.exp(-mt * 1.2), tap: 0, grip: 1, still: 0 }),
    /* knocks the smile clean off its hinge. she watches it go */
    hurt: (mt, t, s) => { const f = monaHit(mt, s), hold = 0.12, u = Math.max(0, mt - hold), a = 0.7 + 0.42 * f; return {
      low: 0, x: 16, y: -4, turn: 0.13 + 0.09 * f, size: 1.02, lid: [1.3, 1.3], ang: -0.3, iris: 0.24, lead: [-0.75, 0.85, 1], smile: { ...GRIN, w: 142 + 22 * f, lift: 66, open: 19, wave: 0 }, off: [1, mt < hold ? a : a + (0.24 + 0.3 * f) * Math.sin(u * 9) * Math.exp(-u * 2.6), 0],
      hand: [156, -96], wrist: 0.5, fingers: F.hand.claw, elbow: [214, 30], back: 0, over: 0, hang: (0.05 + 0.08 * f) * Math.cos(mt * 9) * Math.exp(-mt * 1.6), crack: 1, gum: clamp(mt * 5), tap: 0, grip: 1, still: 0 }; },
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
      zoom: track(mt, [[0, 1.36], [0.26, 1.26], [0.36, 1.56, 1], [0.8, 1.5], [1.15, 1.14]]), hand: track(mt, [[0, [170, -206]], [0.26, [206, -284]], [0.36, [90, -18], 1], [0.8, [98, -12]], [1.15, [170, -120]]]), wrist: track(mt, [[0, -0.12], [0.26, 0.35], [0.36, -0.75, 1], [0.8, -0.85], [1.15, -0.3]]), fingers: PINCH, elbow: track(mt, [[0.2, [262, -30]], [0.36, [230, -96], 1], [0.8, [232, -88]], [1.15, [240, 0]]]), back: 0, over: mt > 0.3 && mt < 0.95 ? 1 : 0, load: 1, aim: track(mt, [[0, -2.42], [0.26, -2.62]]), tap: 0, grip: 1, still: 0,
    }),
    /* it opens, and goes on opening, until the top of her head is only a lid */
    roar: (mt, t) => ({ low: 0, x: Math.sin(t * 47) * 2.4, y: -30, turn: Math.sin(t * 3) * 0.04, size: 1.12, out: 1, bow: 1.4, lid: [1.25, 1.25], iris: 0.34, smile: { w: 176, lift: 74, open: 112 + Math.sin(t * 21) * 6, skew: 0, wave: 0, run: 1 }, hand: [180, -190], zoom: 1.28, wrist: 0.2 + Math.sin(t * 11) * 0.06, fingers: F.hand.claw, elbow: [262, -10], back: 0, over: 0, crack: 1, tap: 0, grip: 1, still: 0 }),
    /* the smile finally drops. it was load-bearing: next goes the nail */
    dying: (mt, t) => { const k = smooth(0.2, 0.4, mt), d = Math.max(0, mt - 0.42), f = clamp((mt - 1.75) / 1.3); return {
      low: 0, x: 0, y: 8 * k, turn: 0.05 * k, lid: [1.25 - 0.55 * f, 1.25 - 0.55 * f], ang: -0.5 * k, iris: 0.4, lead: [0, lerp(0.9, -0.55, smooth(0.8, 0.95, mt)), 0.9 * k], smile: { ...GRIN, w: 150, lift: 84 }, off: [k > 0 ? 1 : 0, track(mt, [[0.2, 0], [0.3, 0.95, true], [0.42, 1.12]]) + d * 1.5, 900 * d * d],
      hand: [160, -96 - 30 * k], wrist: 0.7, fingers: F.hand.limp, elbow: [220, 30], back: 0, over: 0, hang: track(mt, [[0, 0], [0.88, 0.02], [1.0, -0.09, 1], [1.12, -0.05], [1.24, 0.26, 1], [1.5, 0.2], [1.8, 0.24]]), crack: 1, gum: 1, sink: 420 * f * f, tap: 0, grip: 1, still: 0,
    }; },
  };
  const LEER_PART = {
    x: 'head', y: 'head', turn: 'head', size: 'head', out: 'cut', bow: 'soft', lid: 'eyes', ang: 'eyes', iris: 'eyes', smile: 'face', hand: 'sweep', wrist: 'wrist', fingers: 'fingers', elbow: 'elbow', back: 'cut', over: 'cut', load: 'soft', aim: 'cut', low: 'soft',
    zoom: 'soft', hang: 'body', crack: 'cut', gum: 'soft', storm: 'soft', lead: 'eyes', sink: 'soft', grip: 'soft', tap: 'soft', still: 'soft', off: 'face', sign: 'soft', cross: 'eyes', slit: 'cut', slide: 'loose', bead: 'soft',
  };
  const LEER_TEMPO = { hurt: [3.4, 0, 1.6, { off: [2, 1.6] }], crossed: [4, 0, 1.5], dread: [1.7, 0.3, 1.1], attack: [2.8, 0, 1.4], rattled: [1.6, 0.4, 1], windup: [1, 1, 1.1], roar: [1.5, 0.7, 1], dying: [2.2, 0, 1.4], smug: [1.1, 0.7, 1.1], think: [1.1, 0.7, 1.1], idle: [1, 0.5, 1.2] };
  /* s.load for a masterpiece: the eyes go down, the smile goes stiff, and in the end she backs into her own frame and holds on to it, while the
     smile tries to leave without her */
  function qualm(p, n, t) {
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.55) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.56 + 0.2 * b, 0.68 + 0.2 * b), c * 0.92), m = p.smile, j = Stage.calm ? 0 : c;
    return { ...p, x: lerp(p.x, 14, c), y: p.y + 5 * peek * (1 - c) - 12 * c, turn: lerp(p.turn, 0.13, c), size: p.size * (1 - 0.07 * c), lead: F.mix(p.lead, [-0.25, 1, 1], peek), lid: p.lid.map((v) => lerp(v, 1.15, Math.max(b * 0.7, c))), iris: p.iris * (1 - 0.5 * Math.max(b * 0.6, c)), ang: lerp(p.ang, -0.3, b), smile: { ...m, w: lerp(m.w, 122, b), lift: lerp(m.lift, 26, b), open: lerp(m.open, 17, b), skew: m.skew * (1 - b), wave: Math.max(m.wave, 0.45 * c), run: m.run * (1 - b) }, bead: b, slide: [-46 * c, 8 * c, -0.13 * c], bow: Math.max(p.bow, 0.35 * c), low: lerp(p.low, 0.2, c),
      hand: F.mix(p.hand, [172 + Math.sin(t * 35) * 1.3 * j, -146], c), wrist: lerp(p.wrist, 0.66, c), elbow: F.mix(p.elbow, [206, -10], c), fingers: F.mix(p.fingers, GRAB, c), zoom: lerp(p.zoom, 1.14, c), back: c > 0.4 ? 1 : p.back, over: c > 0.4 ? 0 : p.over, tap: p.tap * (1 - b), grip: Math.max(p.grip, c) };
  }
  const GRAB = { curl: [0.46, 0.42, 0.46, 0.54], spread: 0.3, thumb: -0.1, tuck: 0.3, lean: 0 };
  /* the idle is a film with frames missing: [until, x, y, size, turn, lids, iris, smile width, lift, out] */
  const CUTS = [[3.0, 0, 0, 1, 0, 0.62, 1, 0, 0, 0], [4.6, -20, 4, 1.02, -0.11, 0.5, 1, 4, 6, 0], [4.68, -20, 4, 1.02, -0.11, 0, 1, 4, 6, 0], [6.3, 24, -2, 0.98, 0.13, 0.7, 1, 8, 10, 0], [6.8, 8, -4, 1.2, 0.05, 0.86, 0.8, 8, 12, 1], [8.7, 0, -20, 1.44, -0.03, 1.12, 0.5, 0, 10, 1], [8.78, 0, 0, 1, 0, 0, 1, 0, 0, 0], [9.6, 0, 0, 1, 0, 0.62, 1, 0, 0, 0]];
  function cutAt(t, calm) { const k = (t + 0.6) % 9.6; let c = CUTS.find((q) => k < q[0]); if (calm && c[9]) c = CUTS[0]; return c; }

  function buildMona() {
    seed(65000); M = { move: mover(LEER.idle, LEER, LEER_PART, LEER_TEMPO), nerve: late(7, 1), n: 0, nt: -1, look: F.gaze(260), bend: 0, rest: follow(13), cut: CUTS[0], w: 0 };
    M.pose = (s, t) => { const m = s.mood; if (t !== M.nt) { M.nt = t; M.n = M.nerve(t, m === 'idle' || m === 'smug' || m === 'think' ? s.load || 0 : 0); } return qualm(M.move(s, t), M.n, t); };
    const fine = { rough: 0.6 };
    M.hair = blot('0,-128 -56,-120 -104,-82 -130,-20 -140,40 -156,84 -150,124 -176,160 -168,214! 168,214! 176,160 150,124 156,84 140,40 130,-20 104,-82 56,-120', { rough: 1.2, step: 6 });
    M.hairLine = form('0,-128 -56,-120 -104,-82 -130,-20 -140,40 -156,84 -150,124 -176,160 -168,214! 168,214! 176,160 150,124 156,84 140,40 130,-20 104,-82 56,-120', { w: [1.4, 3], rough: 1.6, step: 6 });
    M.waves = all(['-20,-122,.6 -74,-92,5 -106,-20,4 -114,50,1', '-112,30,.6 -128,70,5 -120,110,4 -142,150,1', '-96,70,.6 -106,110,4 -98,150,3 -116,190,.6', '-52,-112,.5 -92,-70,3 -114,-10,.6', '22,-122,.6 76,-92,4 108,-20,3 116,40,.8', '116,40,.6 132,80,5 124,120,3 146,160,.8', '100,80,.6 110,120,4 102,160,2 118,196,.6'], brush, { rough: 0.7 });
    M.scrawl = all(['30,-118,.8 88,-76,1.8 116,0,1.6 130,90,1.2 160,190,.6', '20,-120,.8 70,-90,1.6 100,-20,1.8 112,70,1.4 134,190,.6', '44,-116,.6 104,-70,1.8 128,10,1.4 146,90,1.6 170,160,.6', '96,90,.6 104,130,1.8 98,170,1.2 112,210,.6', '118,-50,.6 132,0,1.6 142,50,.6', '90,-40,.5 104,30,1.4 112,110,.5'], brush, { rough: 1 });
    M.face = form('0,-118 -38,-108 -72,-76 -90,-24 -88,28 -72,74 -46,108 -16,124 0,126 16,124 46,108 72,74 88,28 90,-24 72,-76 38,-108', { w: [1.6, 4], rough: 0.6 });
    M.warm = blot('16,-130! 34,-92 22,-52! 60,-30 66,-6 50,22 58,44! 40,70 34,104 8,136! 120,136! 120,-130!', { rough: 1 }); M.warm2 = blot('-100,34! -76,44 -64,72 -50,92 -26,112! -20,140! -110,140!', { rough: 1 });
    M.shade = blot('50,-130! 66,-84 58,-48! 84,-24 78,8 72,30! 82,48 62,82 44,108 36,140! 130,140! 130,-130!', { rough: 1.1 });
    M.shadeFe = merge(feather('60,-90 58,-50 82,-22 76,20', { n: 12, len: [8, 26], w: 6, dir: Math.PI + 0.2 }), feather('80,48 62,80 44,106', { n: 8, len: [8, 22], w: 6, dir: Math.PI + 0.3 }));
    // the curtains of her hair, from a parting you could rule a line with
    M.part = merge(blot('3,-130! -8,-108 -40,-96 -68,-62 -82,-10 -84,40 -98,90 -92,130! -150,130! -140,20 -112,-84 -50,-126!', { rough: 1 }), blot('-3,-130! 8,-108 40,-96 68,-62 82,-10 84,40 98,90 92,130! 150,130! 140,20 112,-84 50,-126!', { rough: 1 }));
    M.veil = brush('-86,-28,1 -70,-72,2.2 -34,-101,2.6 0,-110,2.4 34,-101,2.6 70,-72,2.2 86,-28,1', { rough: 0.3 });
    M.nose = merge(brush('-12,-32,.6 -10,-8,2.4 -14,18,3 -18,34,2.4', fine), brush('-20,40,1 -14,49,4 0,52,4 13,47,3', fine), brush('-24,36,.6 -28,44,3 -20,51,1', fine));
    M.noseSh = blot('6,-30! 12,-4 14,18 24,34 24,46 12,50! 2,53! 8,38 2,16', { rough: 0.6 }); M.noseHi = brush('-3,-4,.6 -4,18,4 -6,36,5 -5,42,1', fine);
    M.lines = all(['-30,54,.5 -44,66,3 -50,84,.6', '30,54,.5 44,64,3 50,80,.6', '-66,-58,.4 -40,-68,2 -18,-60,.4', '20,-62,.4 42,-70,2 68,-58,.4'], brush, fine);
    // five hundred years, and one bad afternoon with a pencil case
    M.craze = [all(['-70,8,.5 -58,24,3 -64,38,2.6 -48,56,.6', '-62,30,2 -78,40,.5', '-58,24,1.6 -44,28,.4', '-64,38,2 -76,58,1.6 -70,72,.4'], brush, { rough: 0.8 }), all(['-70,8,3 -80,-8,3.4 -66,-26,2.6 -74,-48,.6', '-66,-26,2.4 -50,-34,2 -38,-28,.5', '-48,56,3 -34,74,3.6 -40,96,2.6 -26,118,.6', '-34,74,2.4 -16,80,2 -6,94,.5', '-80,-8,2 -92,-2,.6'], brush, { rough: 0.9 })];
    M.gum = form('-17,2 -14,-12 0,-16 15,-11 18,3 9,13 -6,14', { w: [2, 5], rough: 0.9 }); M.gumHi = brush('-9,-4,.6 -4,-9,4 4,-9,1', fine); M.gumLn = all(['-6,2,.5 0,5,2 8,1,.5', '-4,8,.4 2,10,1.6 7,7,.4'], brush, fine);
    M.tag = form('-29,-17! 28,-19! 30,15! -27,18!', { w: [1.8, 5], rough: 0.5 });
    // body, scene space
    M.plaque = form('-74,-146! 0,-149 75,-146! 76,-64 73,4! 0,6 -75,3! -76,-74', { w: [2.4, 7], rough: 0.7 }); M.plaqueIn = blot('-67,-127! 67,-128! 68,-16! -68,-17!', { rough: 0.7 });
    M.chest = form('-46,-112! -48,-86 -70,-62 -130,-44 -150,80! 150,80! 130,-44 70,-62 48,-86 46,-112!', { w: [1.6, 4], rough: 0.7 }); M.chestSh = merge(blot('-52,-120! -46,-92 -20,-78 14,-74 6,-46 -26,-20 -70,-4 -84,90! 170,90! 170,-120!', { rough: 1.2 }), blot('-52,-120! -30,-92 0,-84 40,-96 60,-120!'));
    M.gown = blot('-214,90! -206,-6 -176,-40 -128,-50! -112,-26 -60,-6 0,0 60,-6 112,-26 128,-50! 176,-40 206,-6 214,90!', { rough: 1.2 });
    M.trim = brush('-128,-48,3 -110,-24,7 -60,-4,8 0,2,8 60,-4,8 110,-24,7 128,-48,3', { rough: 0.5 }); M.trimLn = merge(...Array.from({ length: 19 }, (_, i) => { const u = i / 18 * 2 - 1, x = u * 116, y = 2 - Math.pow(Math.abs(u), 2.4) * 40; return blot(put('-2.6,0 0,-3 2.6,0 0,3', x, y - 1), { rough: 0.2, step: 5 }); }));
    M.folds = all(['-150,-34,.6 -140,0,5 -150,40,2', '-90,0,.6 -84,30,4 -92,60,1', '150,-34,.6 142,0,5 150,40,2', '88,0,.6 82,30,4 92,60,1'], brush, { rough: 0.8 });
    M.palm = form('-96,-58 -54,-66 -10,-62 28,-50 52,-32 50,-14 30,-6 -10,-8 -48,-6 -92,-14', { w: [1.8, 5.5], rough: 0.6 }); M.palmSh = blot('-100,-22! -44,-26 0,-20 36,-24 60,-10! 60,20! -100,20!', { rough: 0.8 });
    // the brush, held like a verdict: 0,0 in the fingers, bristles up
    M.stick = form('-4,96! -3,20 -6,-50! 6,-50! 4,20 1,96!', { w: [1.8, 3.4], rough: 0.4 }); M.ferrule = form('-8,-46! 8,-46! 12,-82! -12,-82!', { w: [1.8, 3.6], rough: 0.4 }); M.ferLn = all(['-10,-56,2 0,-54,2.4 10,-57,2', '-11,-68,2 0,-66,2.4 11,-69,2'], brush, { rough: 0.3 });
    M.hairs = form('-12,-80! -22,-104 -16,-132 2,-160! 14,-134 20,-104 12,-80!', { w: [2, 5], rough: 0.9 }); M.hairsHi = brush('-9,-94,.6 -11,-114,5 -4,-136,1', fine);
    // phase two: cubism on the left, unfinished on the right
    M.cube = [['-130,-140! 4,-140! -6,-60! -46,-34! -130,-60!', C.hot], ['-130,-60! -46,-34! -70,30! -130,40!', C.deep], ['-46,-34! -6,-60! 0,54! -40,58! -70,30!', C.pale], ['-130,40! -70,30! -40,58! -58,140! -130,140!', C.accent], ['-40,58! 0,54! 6,140! -58,140!', C.hot]].map(([q, c]) => [form(q, { w: [2.4, 4.4], rough: 0.8 }), c]);
    M.profile = form('-4,-40! -14,-10 -34,24 -52,44! -40,54 -22,52! -14,58! 0,58!', { w: [2.4, 6], rough: 0.7 });
    M.sketch = all(['8,-116,.6 60,-84,1.6 88,-10,2 74,70,2 34,116,1.6 6,126,.6', '14,-108,.5 70,-70,1.6 82,0,1.4 66,72,1.8 24,120,.6', '0,-126,1 2,0,1.6 0,132,1', '-4,2,1 50,0,1.6 104,4,.6', '4,50,.8 40,52,1.4 70,46,.5', '12,-30,.5 14,16,1.6 26,42,2 10,52,.8'], brush, { rough: 0.9 });
    M.hatch = merge(...Array.from({ length: 11 }, (_, i) => brush(`${50 + i * 4},${58 + i * -7},.4 ${64 + i * 3},${66 + i * -7},1.8 ${80 + i * 1.4},${70 + i * -7},.4`, { rough: 0.4 })));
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
    if (o.bare) { path(5, 1); g.fillStyle = o.teeth; g.fill(); g.lineWidth = 2.2; g.strokeStyle = ink; g.stroke(); path(0, 0); g.lineWidth = 1.7; g.stroke(); }
    else { path(8.5 * lip, 4); g.fillStyle = ink; g.fill(); path(8.5 * lip, 0); g.fillStyle = o.hot; g.fill(); path(1.4, 1.6); g.fillStyle = ink; g.fill(); }
    g.save(); path(0, 0); g.clip();
    const n = Math.round(m.w / 10.4), tall = m.open > 30 ? Math.max(15, m.open * 0.3) : 0;
    if (!o.bare) {
      if (!tall) { path(0, 0); g.fillStyle = o.teeth; g.fill(); }
      else {
        const y0 = U[N >> 1]; if (lo < 0 && hi > 0) { const ty = y0[2] - tall * 0.5, th = (m.open - tall) * 0.62; dot(g, 6, ty, m.w * 0.44, th, o.hot); line(g, [[4, ty - th * 0.8, 0.6], [8, ty - th * 0.3, 4.4], [6, ty, 1]], ink); }
        for (const [k, dir] of [[1, 1], [2, -1]]) for (let i = 0; i < N; i++) { const a = U[i], b = U[i + 1], f = tall * (dir > 0 ? 1 : 0.8), ha = f * (0.35 + 0.65 * a[3]), hb = f * (0.35 + 0.65 * b[3]); g.beginPath(); g.moveTo(a[0], a[k]); g.lineTo(b[0] + 0.5, b[k]); g.lineTo(b[0] + 0.5, b[k] + hb * dir); g.lineTo(a[0], a[k] + ha * dir); g.fillStyle = o.teeth; g.fill(); }
      }
    }
    // gaps between the teeth, and the line where they meet
    g.beginPath();
    for (let i = 1; i < n * 2; i++) { const u = (i / (n * 2)) * 2 - 1; if (u < lo || u > hi) continue; const f = (u - lo) / (hi - lo) * N, j = Math.min(N - 1, Math.floor(f)), k = f - j, a = U[j], b = U[j + 1], x = lerp(a[0], b[0], k), y0 = lerp(a[1], b[1], k), y1 = lerp(a[2], b[2], k), w = 0.7 + 0.5 * (i % 3 === 0 ? 1 : 0), z = x * 0.03, tl = tall ? tall * 1.1 : 0, seg = tall ? [[y0, y0 + tl], [y1 - tl * 0.9, y1]] : [[y0, y1]]; for (const [p, q] of seg) { g.moveTo(x - w, p); g.lineTo(x + w, p); g.lineTo(x + w - z, q); g.lineTo(x - w - z, q); } }
    g.fillStyle = ink; g.fill();
    if (!tall && m.open > 9) { g.beginPath(); for (const q of U) g.lineTo(q[0], lerp(q[1], q[2], 0.56) - 0.9); for (let i = N; i >= 0; i--) g.lineTo(U[i][0], lerp(U[i][1], U[i][2], 0.56) + 0.9); g.fill(); }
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
    const r = 15.5 * (e.iris === undefined ? 1 : lerp(0.5, 1, e.iris)), ix = e.look.x * 15 * f, iy = e.look.y * 9; if (o.blank) { line(g, [[-14, 2, 0.6], [0, -9, 2], [10, 0, 2], [0, 8, 2], [-6, 1, 1.4], [3, -1, 0.6]], ink); } else { dot(g, ix, iy, r + 1.6, r + 1.6, ink); dot(g, ix, iy, r - 1, r - 1, o.iris || C.deep); dot(g, ix, iy, r * 0.52 * lerp(0.7, 1, e.iris), r * 0.52 * lerp(0.7, 1, e.iris), ink); dot(g, ix - 5 * f, iy - 5, 3.4, 3.8, C.pale); }
    if (k < 0.995 || e.ang) { const l = lerp(H + 4, -H - 3, k), sl = 9 * (e.ang || 0); g.beginPath(); g.moveTo(-60, -60); g.lineTo(60, -60); g.lineTo(60, l + 7 + sl); g.quadraticCurveTo(0, l - 5, -60, l + 9 - sl); g.closePath(); g.fillStyle = lid; g.fill(); line(g, [[-W - 6, l + 8 - sl * 0.6, 4], [-8, l + 1, 6.6], [W + 6, l + 6 + sl * 0.7, 4]], ink); }
    g.restore();
    if (!o.bare) { line(g, [[-W + 2, H * 0.62 + 12, 0.5], [-2, H + 14, 3], [W - 6, H * 0.6 + 12, 0.5]], ink); line(g, [[-W - 7, 0, 1], [-W - 14, -5, 3.4], [-W - 17, -12, 0.5]], ink); }
    g.restore();
  }
  const pleat = (g, s, N, ink = C.ink) => { for (let i = 2; i < s.length - 1; i += 3) { const w = s[i][2] * 0.5, z = 5 + 4 * F.hash(i * 3); line(g, [[s[i][0] + N[i][0] * w, s[i][1] + N[i][1] * w, 5], [s[i][0] + N[i][0] * w * 0.2 - N[i][1] * z, s[i][1] + N[i][1] * w * 0.2 + N[i][0] * z, 3], [s[i][0] - N[i][0] * w * 0.7, s[i][1] - N[i][1] * w * 0.7, 0.5]], ink); } };
  const LILY = { fill: C.pale, ink: C.ink, nail: C.hot, hi: C.pale };

  /* the frame bends round her when she leans out, and creaks all the time */
  function bower(t, b, hy) { return (x, y, o) => { const k = Math.exp(-Math.pow((y - hy) / 130, 2)), c = Math.exp(-Math.pow(x / 150, 2)); o[0] = x + Math.sign(x) * (b * 26 + Math.sin(t * 1.1) * 1.2) * k * clamp((Math.abs(x) - 120) / 60); o[1] = y - (y < -290 ? b * 15 * c : 0) + Math.sin(t * 0.9 + x * 0.02) * 0.8; }; }
  function frame(g, t, s, warp) {
    W.ink.fill(g, C.ink, warp); W.gold.fill(g, C.accent, warp); W.lipShade.fill(g, C.ink, warp); W.lipInk.fill(g, C.ink, warp); W.leaves.fill(g, C.pale, warp); W.marks.fill(g, C.ink, warp); W.hi.fill(g, C.pale, warp);
  }
  function cherubs(g, t, s, p, warp) {
    const q = [0, 0], fear = Math.max(s.mood === 'rattled' || s.mood === 'dread' || s.mood === 'roar' || s.mood === 'crossed' ? 1 : s.mood === 'windup' || s.mood === 'attack' ? 0.6 : 0, s.hurt, s.enraged > 0.3 ? 1 : 0, smooth(0.4, 0.8, M.n)), sleep = fear < 0.2;
    for (const d of [-1, 1]) {
      warp(d * 212, -334, q); at(g, q[0], q[1] + Math.sin(t * 1.3 + d) * 1.2, d * (0.1 + 0.2 * p.storm) + (fear > 0.5 ? noise1(t * 24, 5 + d) * 0.06 : 0), 0.98, () => {
        W.wing.forEach((w) => w.draw(g, C.accent, C.ink)); W.cherub.draw(g, C.accent, C.ink); W.locks.fill(g, C.ink);
        for (const e of [-1, 1]) if (sleep) line(g, [[e * 9 - 5, -3, 0.8], [e * 9, 0, 3], [e * 9 + 5, -3, 0.8]], C.ink); else { dot(g, e * 9, -3, 6.4, 7 * (0.6 + fear * 0.4), C.ink); dot(g, e * 9, -3, 4.8, 5.4 * (0.6 + fear * 0.4), C.pale); dot(g, e * 9 - d * lerp(2.4, -2.6, p.storm), -1, 2, 2, C.ink); }
        dot(g, 0, 5, 3, 2, C.ink); if (sleep) line(g, [[-6, 12, 0.6], [0, 15, 2.6], [6, 12, 0.6]], C.ink); else dot(g, 0, 15, 5, 3 + 4 * fear, C.ink); dot(g, -15, 8, 4, 3, C.hot); dot(g, 15, 8, 4, 3, C.hot);
        if (d > 0) at(g, 2, -18, 0.12, 0.72, () => W.beret.draw(g));
      });
    }
  }

  /* the smile where it belongs, or swinging from its left corner over the very small mouth it was covering */
  function smirk(g, p, m, t, o) {
    const [off, a, y] = p.off; if (off < 0.01) { if (p.slit > 0.02) { const k = p.slit; at(g, 9 * k, 82 + 13 * k, 0.07 * k, 1, () => grin(g, m, t, { ...o, from: 0.02, cut: -1 })); at(g, -7 * k, 82 - 11 * k, 0.05 * k, 1, () => grin(g, m, t, { ...o, to: 0.02, cut: 1 })); } else at(g, p.slide[0], 82 + p.slide[1], p.slide[2], 1, () => grin(g, m, t, o)); return; }
    at(g, 6, 84, -0.05, 1, () => { dot(g, 0, 0, 23, 19, C.ink); dot(g, 0, 0, 19, 15.4, o.hot); dot(g, 0, 1, 11, 9, C.ink); dot(g, -1, -5, 6, 3, o.teeth); });
    const px = -m.w * 0.62, py = 82 - m.lift * 0.42; if (y < 460) at(g, px, py + y, a, 1, () => { at(g, -px, m.lift * 0.42, 0, 1, () => grin(g, m, t, o)); if (!y) { dot(g, 0, 4, 6, 6, C.ink); dot(g, -1, 3, 3.6, 3.6, C.accent); } });
  }
  /* what she would fetch right now. The tag waits for the blow to land, and it does not argue */
  function worth(s) { const h = s.hp === undefined ? 1 : s.hp, now = s.mood === 'dying' ? 0 : h > 0.76 ? 11 : h > 0.5 ? 10 : Math.max(1, Math.round(1 + h * 16)); if (M.worth === undefined || now > M.worth || s.hurt > 0.2 || !now) M.worth = now; return M.worth ? ['$' + M.worth, 25] : ['FREE', 20]; }
  const bead = (g, t, p, x, y) => { if (p.bead < 0.05) return; const u = (t * 0.34) % 1, z = Math.min(1, u * 6) * p.bead; F.drop(g, x + 5 * u, y + 96 * u * u, 9 * z, Math.PI / 2, C.deep, C.ink); };
  function head(g, t, s, p, ctx) {
    const { dark, eye, shut, grinNow, jawDrop } = ctx, e = s.enraged, toNose = (d) => (p.cross > 0.01 ? { x: lerp(eye.x, d * 1.05, p.cross), y: lerp(eye.y, 0.6, p.cross) } : eye);
    const jaw = (x, y, o) => { const k = smooth(66, 112, y); o[0] = x * (1 + jawDrop * 0.0012 * k); o[1] = y + jawDrop * k; };
    if (!dark) {
      M.hair.fill(g, C.ink); M.waves.fill(g, C.deep);
      M.face.draw(g, C.pale, C.ink, jaw);
      M.face.within(g, () => { M.warm.fill(g, C.accent, jaw); M.warm2.fill(g, C.accent, jaw); M.shade.fill(g, C.ink, jaw); M.shadeFe.fill(g, C.ink, jaw); }, jaw);
      M.nose.fill(g, C.ink); M.noseSh.fill(g, C.ink); M.lines.fill(g, C.ink); M.noseHi.fill(g, C.accent);
      M.craze[0].fill(g, C.ink); if (p.crack > 0.5) M.craze[1].fill(g, C.ink);
      M.part.fill(g, C.ink); M.waves.fill(g, C.deep); M.veil.fill(g, C.hot);
      stare(g, -44, 0, 1, { open: p.lid[0] * (1 - shut), ang: p.ang, iris: p.iris, look: toNose(1) }); stare(g, 44, 0, -1, { open: p.lid[1] * (1 - shut), ang: p.ang, iris: p.iris, look: toNose(-1) });
      // price, and the repair
      at(g, 26, -76, 0.16 + Math.sin(t * 1.4) * 0.015, 1, () => { M.tag.draw(g, C.accent, C.ink); say(g, ctx.tag[0], 0, 0, ctx.tag[1], -0.03, C.ink, 'Display'); });
      const k = p.gum, gx = -60 - k * 46, gy = 40 + k * 26 + k * k * 30; if (k > 0.04 && k < 0.96) line(g, [[-60, 40, 13 * (1 - k)], [(-60 + gx) / 2, (40 + gy) / 2 + 12 * k, 4], [gx, gy, 10]], C.hot); at(g, gx, gy, k * 1.2, 1 - 0.2 * k, () => { M.gum.draw(g, C.hot, C.ink); M.gumHi.fill(g, C.pale); M.gumLn.fill(g, C.ink); });
      smirk(g, p, grinNow, t, { hot: C.hot, teeth: C.pale, ink: C.ink }); bead(g, t, p, 80, -36);
      return;
    }
    // ---- phase two. somebody took the varnish off and this was underneath
    const seam = [[3, -240], [-7, -128], [6, -60], [-4, 10], [5, 58], [-6, 130], [4, 260]], side = (d, fn) => { g.save(); g.beginPath(); for (const [x, y] of seam) g.lineTo(x, y); g.lineTo(d * 420, 260); g.lineTo(d * 420, -240); g.closePath(); g.clip(); fn(); g.restore(); }, slip = 11 + Math.sin(t * 1.7) * 3;
    side(1, () => { g.translate(0, slip); M.hairLine.draw(g, C.pale, C.ink); M.scrawl.fill(g, C.ink); M.face.draw(g, C.pale, C.ink, jaw); M.sketch.fill(g, C.ink, jaw); M.hatch.fill(g, C.ink); stare(g, 43, 0, -1, { open: 1.05 * (1 - shut), iris: 1, look: eye }, { bare: 1, blank: 1, lid: C.pale }); if (!p.off[0]) at(g, p.slide[0] + 9 * p.slit, 82 + p.slide[1] + 13 * p.slit, p.slide[2], 1, () => grin(g, { ...grinNow, lift: grinNow.lift * 0.9 }, t, { teeth: C.pale, ink: C.ink, bare: 1, from: -0.06 })); });
    side(-1, () => {
      g.translate(0, -slip * 0.7); M.hair.fill(g, C.ink); M.waves.fill(g, C.hot); M.face.black(g, C.ink, jaw); M.face.within(g, () => M.cube.forEach(([f, c]) => f.draw(g, c, C.ink, jaw)), jaw); M.part.fill(g, C.ink); M.waves.fill(g, C.deep);
      M.profile.draw(g, C.pale, C.ink); dot(g, -34, 47, 4, 3, C.ink);
    });
  }

  function boss(g, t, s) {
    s = leaving(s, t);
    const p = M.pose(s, t), e = s.enraged, dark = e > 0.5, calm = s.calm, jig = calm ? 0 : 1, blow = s.hurt * s.hurt, idle = s.mood === 'idle' && s.moodT > 0.4 ? 1 : 0, rest = M.rest(t, idle) * (1 - smooth(0.2, 0.55, M.n));
    if (idle) M.cut = cutAt(t, calm); if (rest < 0.02) M.cut = CUTS[0];
    const cut = M.cut.map((v, i) => (i === 3 || i === 9 || (i > 4 && i < 7) || !i ? v : v * rest)), out = Math.max(p.out, cut[9] * rest) > 0.5;
    const near = cut[3], size = p.size * lerp(1, near, rest) * (1 - blow * 0.05), hx = p.x + cut[1] + noise1(t * 34, 2) * 12 * blow * jig, hy = -206 + p.y + cut[2] - blow * 8 + s.beat * -3, turn = p.turn + cut[4] + blow * 0.08;
    // the frame is springy: it goes on ringing after she has moved
    const want = Math.max(p.bow, cut[9] * rest * (near > 1.4 ? 1.35 : 0.7)); M.v = (M.v || 0); const dt = clamp(t - (M.last || 0), 0, 0.05); M.last = t; M.v += ((want - M.bend) * 420 - M.v * 13) * dt; M.bend += M.v * dt; if (dt === 0 || Math.abs(M.bend) > 4) { M.bend = want; M.v = 0; }
    const warp = bower(t, M.bend, hy + 20), swing = p.hang + blow * 0.05 * Math.sin(t * 40) * jig + Math.sin(t * 0.8) * 0.004;
    g.save(); if (p.sink) g.translate(0, p.sink); g.translate(-150, -400); g.rotate(swing); g.translate(150, 400);

    // ---- the picture
    if (e < 0.35) { W.valley.draw(g); g.save(); g.beginPath(); g.rect(IN.l - 42, IN.t - 34, 464, 434); g.clip(); lostKids(g, t, e); cloudlets(g, t); if (p.storm > 0.02) storm(g, p.storm, s.moodT, calm); g.restore(); }
    else { g.save(); g.beginPath(); g.rect(IN.l - 30, IN.t - 40, 440, 440); g.clip(); g.fillStyle = C.hot; g.fillRect(-300, -440, 600, 560); for (let i = 0; i < 9; i++) { const x = -196 + i * 49 + 9 * F.hash(i), u = (t * (0.09 + 0.05 * Math.abs(F.hash(i * 3))) + i * 0.37) % 1, y = lerp(-40, -420, u), c = i % 4 === 1 ? C.deep : C.ink, w = (c === C.ink ? 38 : 22) + 16 * Math.abs(F.hash(i * 9)); line(g, [[x, 90, w * 1.5], [x + 5 * Math.sin(t + i), lerp(90, y, 0.6), w * 0.7], [x, y, w * 0.9]], c); dot(g, x, y, w * 0.55, w * 0.72, c); } g.restore(); }
    // ---- the sitter
    const sitter = () => { const br = Math.sin(t * 1.1) * 1.4;
      g.save(); g.translate(0, br); M.chest.draw(g, C.pale, C.ink); M.chest.within(g, () => { M.chestSh.fill(g, C.ink); }); M.gown.fill(g, C.ink); M.folds.fill(g, C.deep); M.trim.fill(g, C.accent); M.trimLn.fill(g, C.ink); g.restore(); };
    const see = M.look(s, t, hx, hy), eye = { x: lerp(clamp(see.x * 1.25, -1, 1), p.lead[0], p.lead[2]), y: lerp(see.y, p.lead[1], p.lead[2]) }, stareAt = cut[9] && near > 1.4 && rest > 0.5 ? { x: 0, y: 0.3 } : eye;
    const m = { ...p.smile }; if (rest > 0.01) { const more = calm ? 0 : ((t + 0.6) % 9.6) * 1.6 * rest; m.w += cut[7] + more; m.lift += cut[8] + more * 0.8; m.open += cut[9] * 8 * rest; m.run = Math.max(m.run, cut[9] * rest); } m.open += s.talk * 20 * Math.abs(Math.sin(t * 12));
    const ctx = { dark, tag: worth(s), eye: stareAt, shut: blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' && s.mood !== 'crossed' ? 1 : 0, grinNow: m, jawDrop: Math.max(0, m.open - 24) * 0.62 }, q = p;
    const sit = (dark) => { ctx.dark = dark; const P = rest > 0.01 ? { ...q, lid: [lerp(q.lid[0], cut[5], rest), lerp(q.lid[1], cut[5], rest)], iris: lerp(q.iris, cut[6], rest) } : q; g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size); if (dark) sprout(g, t, e); head(g, t, s, P, ctx); if (dark) overlay(g, t, P, ctx); if (BT.Doodles) { const w = Math.min(m.w, 74), o = p.off[0] > 0.01; BT.Doodles.draw(g, t, { eyes: [[-44, 0, 29], [44, 0, 29]], mouth: o ? [6, 72, 30] : [0, 80 - m.open * 0.45, w], chin: [0, 118 + ctx.jawDrop], brow: [-24, -76, 56], top: [0, -112, 78, 60], k: 1.1 }); } g.restore(); };
    /* the varnish tears open from the bridge of her nose, and the other one is underneath */
    const bust = () => { if (e <= 0.36 || e >= 0.64) return sit(dark); const k = (e - 0.36) / 0.28; sit(false); for (const [pad, c] of [[1.06, C.ink], [1, null]]) { g.save(); g.translate(hx, hy + 20); W.tear.clip(g, (x, y, o) => { o[0] = x * k * k * 3.2 * pad; o[1] = y * k * 3.2 * pad; }); if (c) { g.fillStyle = c; g.fillRect(-440, -440, 880, 900); } else { g.translate(-hx, -hy - 20); sit(true); } g.restore(); } };
    sitter(); if (!out) bust();
    // ---- the frame, whole or not
    if (e < 0.1) { frame(g, t, s, warp); cherubs(g, t, s, p, warp); }
    else for (const [i, h] of W.shards.entries()) {
      const k = outBack(clamp((e - h.th) * 5)), z = 1 + (e >= 1 ? 0.5 * Math.sin(t * 0.9 + i * 2) : 0); g.save(); g.translate(h.cx + h.x * k * (1 + z * 0.4), h.cy + h.y * k + Math.sin(t * 1.2 + i) * 4 * k); g.rotate(h.r * k * z); g.translate(-h.cx, -h.cy); const cut = () => { g.beginPath(); for (const [x, y] of h.P) g.lineTo(x, y); g.closePath(); }; g.save(); W.ink.clip(g); cut(); g.lineWidth = 9; g.strokeStyle = C.ink; g.stroke(); g.restore(); cut(); g.clip(); W.flat.draw(g); if (i === 0 || i === 2) cherubs(g, t, s, p, STILL); g.restore();
    }
    if (out) bust();
    if (blow > 0.02 && jig) for (let i = 0; i < 9; i++) { const u = 1 - s.hurt, a = -2.6 + i * 0.27, v = 200 + 130 * Math.abs(F.hash(i)); at(g, hx + Math.cos(a) * (60 + v * u), hy + Math.sin(a) * (60 + v * u) + 260 * u * u, i + t * 9, 1.1 - u * 0.5, () => W.chips[i % 2].draw(g)); }
    if (p.over < 0.5) freeArm(g, t, s, p);
    g.restore();
  }
  const STILL = (x, y, o) => { o[0] = x; o[1] = y; };
  function cloudlets(g, t) { for (let i = 0; i < 3; i++) { const x = ((t * (5 + i * 2) + i * 170) % 460) - 230, y = [-292, -262, -238][i]; line(g, [[x - 34, y + 2, 0.6], [x - 8, y - 2, 9 - i * 2], [x + 30, y + 1, 0.6]], C.pale); } }
  /* she never frowns. the weather in the picture does it for her: black clouds shut from both sides, and now and then it strikes over the mountains */
  function storm(g, k, mt, calm) {
    for (const [i, d] of [[0, -1], [1, 1]]) at(g, d * 250 * (1 - k), -60 * (1 - k), 0, 1, () => W.cloud[i].fill(g, C.ink));
    const n = (mt - 0.2) / 1.2; if (k > 0.8 && (calm || (n >= 0 && n % 1 < 0.45))) F.bolt(g, -140, -334, -203, -172, 0.8, { hot: C.pale, core: C.pale, ink: C.ink });
  }
  /* phase two: her color leaves through the top */
  function sprout(g, t, e) { for (let i = 0; i < 6; i++) { const x = -112 + i * 21, h = 60 + 40 * Math.abs(F.hash(i)) + Math.sin(t * 2 + i * 1.7) * 12, c = [C.deep, C.accent, C.hot, C.deep, C.pale, C.accent][i]; line(g, [[x, -60, 26], [x + Math.sin(t + i) * 3, -100 - h * 0.4, 13], [x, -118 - h, 15]], C.ink); line(g, [[x, -60, 19], [x + Math.sin(t + i) * 3, -100 - h * 0.4, 7], [x, -118 - h, 9]], c); dot(g, x, -120 - h, 8, 11, c); } }
  /* the parts that no longer agree on a face */
  function overlay(g, t, p, ctx) {
    const u = Math.sin(t * 1.7) * 3, w = { open: 1.1 * (1 - ctx.shut), iris: 0.75, look: p.cross > 0.01 ? { x: lerp(ctx.eye.x, 1, p.cross), y: lerp(ctx.eye.y, 0.5, p.cross) } : ctx.eye }, skip = Math.floor(t / 1.7) % 3;
    at(g, -46, -14 - u, -0.14, 1.12, () => stare(g, 0, 0, 1, w, { lid: C.accent, iris: C.hot })); at(g, -108, 20 - u, 1.15 + (skip === 1 ? 0.5 : 0), 0.72, () => stare(g, 0, 0, 1, w, { lid: C.deep, iris: C.accent })); at(g, -34, -82 - u, -1.35 + (skip === 2 ? 0.5 : 0), 0.62, () => stare(g, 0, 0, 1, w, { lid: C.pale, iris: C.deep }));
    if (p.off[0]) smirk(g, p, ctx.grinNow, t, { hot: C.hot, teeth: C.pale, ink: C.ink }); else at(g, p.slide[0] - 7 * p.slit, 68 - u + p.slide[1] - 11 * p.slit, -0.05 + p.slide[2], 1, () => grin(g, { ...ctx.grinNow, w: ctx.grinNow.w * 1.06, open: Math.max(20, ctx.grinNow.open * 1.15), lift: ctx.grinNow.lift * 1.12 }, t, { hot: C.hot, teeth: C.pale, ink: C.ink, to: 0.05 }));
    bead(g, t, p, 68, -40); at(g, 34, -88, 0.3 + Math.sin(t * 2) * 0.05, 1, () => { M.tag.draw(g, C.accent, C.ink); say(g, ctx.tag[0], 0, 0, ctx.tag[1] + 1, -0.03, C.ink, 'Display'); });
  }

  /* the back of a hand: the lines between the fingers run on into it and thin out, as sinews do. (F.hand stops them at the knuckles) */
  const ROOTS = [[-20, -57, 17], [-7, -61, 17.5], [8, -59, 16.5], [20.5, -51, 14]];
  function sinews(g, p, slim, ink) {
    const side = (i, d) => { const [x, y, w] = ROOTS[i], a = (p.lean || 0) + (p.spread || 0) * (i - 1.4) * 0.21, c = Math.cos(a), e = Math.sin(a), h = w * slim * 0.52 * d; return [x - e * 6 + c * h, y + c * 6 + e * h]; };
    for (let i = 0; i < 3; i++) { const a = side(i, 1), b = side(i + 1, -1), x = (a[0] + b[0]) / 2, y = Math.max(a[1], b[1]) + 1; line(g, [[a[0], a[1] - 5, 2.8], [lerp(a[0], x, 0.25), a[1] + 4, 2.7], [lerp(a[0], x, 0.9), y + 18, 0.4]], ink); line(g, [[b[0], b[1] - 5, 2.8], [lerp(b[0], x, 0.25), b[1] + 2, 2.4], [lerp(b[0], x, 0.7), y + 9, 0.4]], ink); }
    const q = side(3, 1); line(g, [[q[0], q[1] - 3, 3], [27, -44, 4], [29, -30, 2.6]], ink);
  }
  /* the free arm: sleeve, wrist, and whatever the hand is up to */
  function freeArm(g, t, s, p) {
    const [x, y] = p.hand, c = Math.cos(p.wrist), d = Math.sin(p.wrist), tap = p.tap > 0.02 && s.mood === 'idle' ? p.tap * Math.max(0, Math.sin(t * 2.1)) * 0.12 : 0, f = tap ? F.mix(p.fingers, { curl: p.fingers.curl.map((v, i) => v + (i === 0 ? tap : 0)) }, 1) : p.fingers;
    if (p.load > 0.12) at(g, x, y, p.wrist, 1, () => at(g, 0, -40, p.aim, (p.over > 0.5 ? 0.6 : 1.12) * smooth(0.1, 0.7, p.load), () => (p.over > 0.5 ? M.stick.draw(g, C.deep, C.ink) : bigBrush(g, t))));
    at(g, x, y, p.wrist, -p.zoom, () => F.hand(g, f, LILY, { long: 1.3, slim: 0.8, back: p.back > 0.5, shade: c > 0.35 && p.back < 0.5, prop: p.sign > 0.12 ? () => { const k = smooth(0.1, 0.8, p.sign), z = 1 / p.zoom; at(g, 0, -40, 0.03 + (1 - k) * 0.5, -k * z, () => plaque(g), (0.4 + 0.6 * k) * z); } : null }), p.zoom); if (p.back > 0.5) at(g, x, y, p.wrist, -p.zoom, () => sinews(g, f, 0.8, C.ink), p.zoom);
    const z = p.zoom / 1.14; tube(g, [[p.elbow[0] + lerp(130, 200, p.low), p.elbow[1] + lerp(210, 26, p.low), 104 * z], [p.elbow[0] + lerp(30, 50, p.low), p.elbow[1] + lerp(70, 4, p.low), 96 * z], [p.elbow[0], p.elbow[1], 92 * z], [lerp(p.elbow[0], x, 0.5) + 6, lerp(p.elbow[1], y, 0.5) + 2, 81 * z], [x - d * 22 * z, y + c * 22 * z, 64 * z]], C.hot, { w: [2.4, 8], round: 1, blunt: 0.12, ink: C.ink, inside: (q, u, N) => { F.combed(q, u, N, 0.24, C.ink, 4); pleat(q, u, N); } });
    cuff(g, x - d * 14 * z, y + c * 14 * z, p.wrist, 37 * z);
    if (p.load > 0.5 && p.over < 0.5) for (let i = 0; i < 2; i++) { const u = (t * 1.2 + i * 0.5) % 1, a = p.wrist + p.aim, bx = x + d * 40 + Math.sin(a) * 178, by = y - c * 40 - Math.cos(a) * 178; F.drop(g, bx, by + u * u * 190, 7 * Math.min(1, u * 5), Math.PI / 2, RED, C.ink); }
  }
  function plaque(g) {
    M.plaque.draw(g, C.accent, C.ink); M.plaqueIn.fill(g, C.ink); for (const [x, y] of [[-63, -136], [63, -136], [-63, -7], [63, -7]]) { dot(g, x, y, 5, 5, C.ink); dot(g, x - 1, y - 1, 2.4, 2.4, C.pale); }
    say(g, 'DO NOT', 0, -105, 30, -0.02, C.accent, 'Display'); say(g, 'TOUCH', 0, -68, 37, 0.02, C.pale, 'Display');
  }
  /* a stiff gold band across a sleeve's end */
  function cuff(g, x, y, a, w) {
    at(g, x, y, a, 1, () => { for (const [e, col] of [[4, C.ink], [0, C.accent]]) { g.beginPath(); g.moveTo(-w - e, -6 - e); g.quadraticCurveTo(0, -15 - e, w + e, -6 - e); g.lineTo(w + 1 + e, 11 + e); g.quadraticCurveTo(0, 2 + e, -w - 1 - e, 11 + e); g.closePath(); g.fillStyle = col; g.fill(); } for (let i = -3; i < 4; i++) dot(g, i * 9.4, -3.4 + Math.abs(i) * 1.2, 2.2, 3, C.ink); });
  }
  function bigBrush(g, t) { M.stick.draw(g, C.deep, C.ink); M.ferrule.draw(g, C.accent, C.ink); M.ferLn.fill(g, C.ink); M.hairs.draw(g, RED, C.ink); M.hairsHi.fill(g, C.pale); }

  function bossHand(g, t, s) {
    s = leaving(s, t);
    const p = M.pose(s, t), q = corner(84, -2), tap = (i) => { const k = ((t * 0.9) % 3.7) * 3 - i * 0.5; return p.tap > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) * 0.8 : 0; }, e = s.enraged;
    g.save(); if (p.sink) g.translate(-p.sink * 0.5, p.sink * 0.2);
    const skin = e > 0.6 ? { ...LILY, fill: C.deep, nail: C.accent } : LILY;
    drape(g, q.x, q.y, skin, {
      s: 1.06, tap, lift: s.lift, press: p.grip + s.hurt * 2, palm: M.palm, palmSh: M.palmSh, fingers: [[-46, -30, 34, -16, 17], [-20, -34, 46, -7, 18.5], [8, -32, 45, 3, 18.5], [34, -24, 32, 15, 17]],
      arm: () => { tube(g, [[-250, 16, 118], [-170, -18, 104], [-100, -36, 76]], C.hot, { w: [2.4, 8], shade: 1.2, blunt: 0.2, ink: C.ink, inside: (c, u, N) => { F.combed(c, u, N, 0.2, C.ink, 9); pleat(c, u, N); } }); cuff(g, -98, -36, -1.5, 36); },
      nail: (c, i, f) => { const l = f.w * 1.15; c.beginPath(); c.moveTo(-f.w * 0.32, -f.w * 0.2); c.quadraticCurveTo(0, -f.w * 0.5, f.w * 0.32, -f.w * 0.2); c.quadraticCurveTo(f.w * 0.36, l * 0.5, 0, l); c.quadraticCurveTo(-f.w * 0.36, l * 0.5, -f.w * 0.32, -f.w * 0.2); c.closePath(); c.fillStyle = skin.nail; c.fill(); c.lineWidth = 2.4; c.strokeStyle = C.ink; c.stroke(); dot(c, -f.w * 0.1, l * 0.12, 1.3, 3.4, C.pale, 0.1); },
    });
    if (p.over >= 0.5) { const up = smooth(0, 1, s.lift); if (up < 0.98 || p.tap < 0.5) { g.save(); if (p.tap > 0.5) { g.translate(up * 260, up * -40 + up * 120); } freeArm(g, t, s, p); g.restore(); } }
    g.restore();
  }

  /* the picture finds its sitter: the frame comes down on her while she is still made of ink */
  function morphBeat(g, t, p) {
    const u = (p - 0.246) / 0.024; if (u < 0 || p > 0.415) return;
    const k = (p - 0.27) / 0.1, y = u < 1 ? -460 * (1 - u * u) : -13 * Math.exp(-k * 5) * Math.abs(Math.cos(k * 16)), tilt = u < 1 ? 0.12 * (1 - u) : 0.05 * Math.exp(-k * 5) * Math.sin(k * 20), S = { mood: 'rattled', hurt: 0, enraged: 0 };
    g.save(); g.translate(0, y - 180); g.rotate(tilt); g.translate(0, 180); frame(g, t, S, STILL); cherubs(g, t, S, { hurt: 0 }, STILL); g.restore();
    if (u >= 1 && k < 0.6 && !Stage.calm) for (let i = 0; i < 14; i++) { const a = Math.PI * (1.02 + 0.96 * i / 13), r0 = 250 + 260 * k, r1 = r0 + 90 * (1 - k); line(g, [[Math.cos(a) * r0, 10 + Math.sin(a) * r0 * 0.9, 0.6], [Math.cos(a) * (r0 + r1) / 2, 10 + Math.sin(a) * (r0 + r1) * 0.45, 9 * (0.6 - k)], [Math.cos(a) * r1, 10 + Math.sin(a) * r1 * 0.9, 0.5]], C.accent); }
  }

  /* ================================================================ STROKE  (page space)
     telegraph: a brush rehearses an O round your X. it does the same O again and again.
     attack: seconds from the start of the attack mood. The brush is as long as it has to be. */
  const STROKE = { dur: 1.25, leaves: 0.29, lands: 0.37, step: 0.16, hold: 0.2 };
  function loop(g, x, y, r, from, to, w, color, sd, wob = 1) {
    const n = Math.max(3, Math.ceil((to - from) * 5.4)), q = [];
    for (let i = 0; i <= n; i++) { const a = lerp(from, to, i / n), k = r * (1 + 0.035 * wob * Math.sin(a * 3 + sd) + 0.02 * wob * Math.sin(a * 7 + sd * 2)); q.push([x + Math.cos(a) * k, y + Math.sin(a) * k, w * (0.82 + 0.26 * Math.sin(a * 2 + sd)) * (i === 0 ? 0.4 : i === n ? 0.75 : 1)]); }
    line(g, q, color);
  }
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1, span = near ? 1.5 : 3.6;
    a.cells.forEach((c, i) => {
      const z = c.size, r = z * 0.46, k = ((t + i * 0.55) % span) / span, go = near ? smooth(0, 0.5, k) : 0.02 + 0.34 * smooth(0, 0.6, k), wet = near ? smooth(0.5, 0.62, k) * (1 - smooth(0.9, 1, k)) : 0, off = smooth(0.92, 1, k), a0 = -1.9, a1 = a0 + TAU * go * 1.04, w = z * (near ? 0.115 : 0.06) * (1 - off), beat = near ? 1 + 0.05 * wet * Math.sin(t * 22) : 1;
      // where it will go: pencil marks, always there
      g.lineCap = 'butt'; g.lineWidth = z * 0.034; g.strokeStyle = C.ink; g.setLineDash([z * 0.1, z * 0.075]); g.lineDashOffset = -t * (near ? 30 : 10); g.beginPath(); g.ellipse(c.x, c.y, r * 1.02, r, 0, 0, TAU); g.stroke(); g.setLineDash([]);
      if (w < 0.6) return;
      loop(g, c.x, c.y, r * beat, a0, a1, w + 7, C.ink, i); loop(g, c.x, c.y, r * beat, a0, a1, w, C.hot, i);
      if (near) {
        loop(g, c.x, c.y, r * beat + w * 0.12, a0 + 0.2, Math.max(a0 + 0.3, Math.min(a1 - 0.2, a0 + 1.5)), 3, C.pale, i);
        for (const [q, l] of [[0.5, 1], [1.5, 1.5], [2.35, 0.8]]) if (a1 > q) { const h = z * 0.3 * l * clamp((a1 - q) * 0.6) * (1 - off), x = c.x + Math.cos(q) * r, y = c.y + Math.sin(q) * r; line(g, [[x, y, w * 1.1 + 6], [x, y + h * 0.6, w * 0.4 + 6], [x, y + h, w * 0.7 + 6]], C.ink); dot(g, x, y + h, w * 0.4 + 3, w * 0.5 + 3, C.ink); line(g, [[x, y, w * 1.1], [x, y + h * 0.6, w * 0.4], [x, y + h, w * 0.7]], C.hot); dot(g, x, y + h, w * 0.4, w * 0.5, C.hot); }
      }
      // the brush that is doing it
      const bx = c.x + Math.cos(a1) * r * beat, by = c.y + Math.sin(a1) * r * beat, lift = wet * z * 0.16 + off * z * 0.3;
      at(g, bx + lift * 0.4, by - lift, 0.62 + Math.sin(t * 5 + i) * 0.05 + 0.2 * Math.cos(a1), z / 88 * (near ? 0.5 : 0.4), () => { g.scale(1, -1); g.translate(0, 156); bigBrush(g, t); });
    });
  }
  const spatters = new Map();
  const blob = (sd, n = 15) => { const k = sd + ':' + n; let b = spatters.get(k); if (!b) { if (spatters.size > 24) spatters.clear(); const keep = [splat(50, sd, n), splat(50, sd + 40, n)]; b = keep.map((q) => blot(q, { rough: 1, seed: 66000 + sd % 900 })); spatters.set(k, b); } return b; };
  const attack = {
    dur: STROKE.dur, hit: (STROKE.lands + STROKE.step + 0.03) / STROKE.dur,
    draw(g, p, a) {
      const T = STROKE, t = p * T.dur, cells = a.cells.slice().sort((x, y) => x.y - y.y || x.x - y.x), n = cells.length; if (!n) return;
      const land = (i) => T.lands + (n > 1 ? T.step * Math.min(1, 2 / n) * i : 0), end = land(n - 1) + T.hold, calm = Stage.calm, k0 = Stage.sceneToScreen(74, -58), H = Stage.screenToPage(k0.x, k0.y);
      if (t < T.lands) { const k = clamp(t / T.leaves); cells.forEach((c, i) => { const r = c.size * lerp(0.9, 0.44, k * k), q = t * 9 + i * 2; loop(g, c.x, c.y, r, q, q + 5.2, 12, C.ink, i); loop(g, c.x, c.y, r, q, q + 5.2, 6, k > 0.8 ? C.pale : C.hot, i); }); }
      if (t < T.leaves) return;
      // where the bristles are now
      const start = { x: 210, y: -Stage.view.pageH / 2 - 190 }; let tip, press = 0, seg = 0;
      if (t < T.lands) { const k = (t - T.leaves) / (T.lands - T.leaves), e = k * k; tip = { x: lerp(start.x, cells[0].x, e), y: lerp(start.y, cells[0].y, e) }; }
      else if (t < end) {
        seg = 0; while (seg < n - 1 && t > land(seg) + 0.08) seg++;
        const c = cells[seg], b = cells[Math.max(0, seg - 1)], k = seg ? clamp((t - land(seg - 1) - 0.08) / (land(seg) - land(seg - 1) - 0.08)) : 1, e = k * k; tip = { x: lerp(b.x, c.x, e) + (seg % 2 ? 1 : -1) * Math.sin(e * Math.PI) * 26, y: lerp(b.y, c.y, e) }; press = 1;
        if (k >= 1 && !calm) { const w = (t - land(seg)) * 34; tip.x += Math.cos(w) * c.size * 0.2 * Math.min(1, (t - land(seg)) * 9); tip.y += Math.sin(w) * c.size * 0.2 * Math.min(1, (t - land(seg)) * 9); }
      } else { const k = clamp((t - end) / 0.16), c = cells[n - 1]; tip = { x: lerp(c.x, 250, k * k), y: lerp(c.y, start.y - 160, k * k) }; if (k >= 1) tip = null; }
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
          if (d < 0.5) { loop(g, c.x, c.y, c.size * 0.3, 0.6, 0.6 + Math.min(5.9, u * 40), c.size * 0.17 * (1 - d * 2), RED_D, sd); loop(g, c.x - c.size * 0.05, c.y - c.size * 0.05, c.size * 0.36, 3.4, 4.6, c.size * 0.07 * (1 - d * 2), C.pale, sd); }
        }
      });
      if (!tip) return;
      // the brush, from her hand to the paper
      const from = t < T.lands ? { x: tip.x + lerp(130, H.x - cells[0].x, (t - T.leaves) / (T.lands - T.leaves)), y: tip.y - lerp(330, Math.max(120, cells[0].y - H.y), (t - T.leaves) / (T.lands - T.leaves)) } : t < end ? H : { x: H.x + 120 * clamp((t - end) / 0.16), y: H.y - 180 * clamp((t - end) / 0.16) };
      const dx = tip.x - from.x, dy = tip.y - from.y, L = Math.max(120, Math.hypot(dx, dy)), an = Math.atan2(dy, dx) - Math.PI / 2, W = 1.25 + 0.0009 * L;
      if (t < T.lands && !calm) for (let i = -2; i <= 2; i++) { const o = i * 30, c = Math.cos(an), s = Math.sin(an); line(g, [[tip.x + c * o + s * 330, tip.y + s * o - c * 330, 0.5], [tip.x + c * o + s * 170, tip.y + s * o - c * 170, 7], [tip.x + c * o + s * 40, tip.y + s * o - c * 40, 0.5]], C.ink); }
      at(g, tip.x, tip.y, an, 1, () => {                              // local: 0,0 the tip, y up the handle is negative
        line(g, [[0, -L, 11], [0, -L * 0.55, 21 * W], [0, -118 * W, 15 * W]], C.ink); line(g, [[0, -L, 6], [0, -L * 0.55, 14.5 * W], [0, -118 * W, 9.5 * W]], C.deep); line(g, [[-2, -L * 0.9, 0.6], [-3.4 * W, -L * 0.55, 3.4], [-2, -130 * W, 0.6]], C.pale);
        at(g, 0, 0, 0, W, () => {
          const f = (e, col) => { g.beginPath(); g.moveTo(-12 - e, -124 - e); g.lineTo(12 + e, -124 - e); g.lineTo(19 + e, -72 + e); g.lineTo(-19 - e, -72 + e); g.closePath(); g.fillStyle = col; g.fill(); }; f(3.4, C.ink); f(0, C.accent); line(g, [[-15, -108, 3], [0, -106, 3.4], [15, -109, 3]], C.ink); line(g, [[-16, -92, 3], [0, -90, 3.4], [16, -93, 3]], C.ink);
          const sp = press * 13, h = (e, col) => { g.beginPath(); g.moveTo(-19 - e, -76); g.bezierCurveTo(-32 - e - sp, -50, -26 - e - sp, -16, -press * 16 - e, 7 + e); g.quadraticCurveTo(press * 3, 1 + e, press * 18 + e, 9 + e); g.bezierCurveTo(26 + e + sp, -16, 32 + e + sp, -50, 19 + e, -76); g.closePath(); g.fillStyle = col; g.fill(); };
          h(3.8, C.ink); h(0, RED); line(g, [[-13, -66, 0.6], [-20 - sp * 0.6, -40, 5], [-12 - sp * 0.5, -14, 0.8]], C.pale); line(g, [[4, -70, 0.6], [6, -44, 3], [2, -18, 0.6]], RED_D); line(g, [[14, -66, 0.6], [19, -44, 3], [12, -20, 0.6]], RED_D);
        });
      });
    },
  };

  /* the golden frame. a small brother of hers, with the only label anybody reads */
  let hung = { key: '', t0: 0 };
  function buildFrame(g, world) {
    seed(66900); const gold = world ? C.accent : PAPER, ink = world ? C.ink : INK, hole = (a, b) => { const p = new Path2D(); const add = (q, back) => { const m = q.length / 2; for (let i = 0; i < m; i++) { const j = (back ? m - 1 - i : i) * 2; i ? p.lineTo(q[j], q[j + 1]) : p.moveTo(q[j], q[j + 1]); } p.closePath(); }; add(a.v[0][0]); add(b.v[0][0], true); return p; };
    const o = form('-50,-50! 0,-52 50,-50! 52,0 50,50! 0,52 -50,50! -52,0', { w: [2, 5], rough: 0.7 }), i = blot('-39,-39! 39,-39! 39,39! -39,39!', { rough: 0.4 }), m = blot('-36.6,-36.6! 36.6,-36.6! 36.6,36.6! -36.6,36.6!', { rough: 0.4 });
    g.fillStyle = ink; g.fill(hole(o.out, m)); g.fillStyle = gold; g.fill(hole(o.inn, i));
    for (let k = 0; k < 4; k++) at(g, 0, 0, k * Math.PI / 2, 1, () => { for (const x of [-26, -13, 13, 26]) { brush(put('-6,3,.6 -5,-3,2 1,-4,2.4 3,1,1.6 -1,2,.6', x, -45, 0, 0.9, x < 0 ? 1 : -1), { rough: 0.2, step: 2 }).fill(g, ink); } if (k !== 2) blot(put('-7,3! -4,-4 0,-6 4,-4 7,3! 0,1', 0, -45), { rough: 0.2 }).fill(g, ink); const c = form(put('-9,-2 -6,-9 2,-10 9,-5 9,4 2,9 -6,7', -45, -45), { w: [1.4, 3.4], rough: 0.4 }); c.draw(g, gold, ink); dot(g, -47, -46, 1.7, 1.9, ink); dot(g, -42.4, -46, 1.7, 1.9, ink); brush('-48,-41.6,.5 -44.6,-40.4,1.7 -41.4,-42,.5', { rough: 0.1, step: 2 }).fill(g, ink); });
  }
  function twist(g, t, a) {
    for (const c of a.cells) {
      const key = c.r + ',' + c.c + inWorld; if (hung.key !== key) hung = { key, t0: t }; const u = t - hung.t0, drop = u < 0.12 ? 1 - u / 0.12 : 0, sway = 0.11 * Math.exp(-u * 2.2) * Math.sin(u * 11) + 0.012 * Math.sin(t * 1.3), k = c.size / 100, gold = inWorld ? C.accent : PAPER, ink = inWorld ? C.ink : INK;
      at(g, c.x, c.y - c.size * 0.5 - drop * drop * 40, sway, k * (1 + drop * 0.5), () => {
        g.translate(0, 50); (inWorld ? W.small : R.small).draw(g);
        // times two press, if the line goes through here
        const n = 1 + 0.06 * Math.max(0, Math.sin(t * 3)); at(g, 0, 47, -0.03, n, () => { g.fillStyle = ink; g.beginPath(); g.moveTo(-22, -10.5); g.lineTo(21, -11.5); g.lineTo(23, 10.5); g.lineTo(-21, 11.5); g.fill(); BT.Type.text(g, '×2', 0, -0.4, 21, gold, { align: 'center', dry: false }); });
        const q = (t * 0.5) % 1; if (q < 0.16 && inWorld) { const e = Math.sin(q / 0.16 * Math.PI), x = -44, y = -44; g.fillStyle = C.pale; for (const [m, b] of [[15, 2.4], [2.4, 15]]) { g.beginPath(); g.moveTo(x - m * e, y); g.lineTo(x, y - b * e); g.lineTo(x + m * e, y); g.lineTo(x, y + b * e); g.fill(); } }
      });
    }
  }

  /* ================================================================ */
  function build() {
    L = {}; buildRoom(); buildDot(); buildGallery(); buildMona(); for (const k in L) if (k !== 'night' && k !== 'loud') L[k].paint();
    W.small = F.sprite((g) => buildFrame(g, true), [-60, -60, 60, 62], { still: true, zoom: 1.4 }); R.small = F.sprite((g) => buildFrame(g, false), [-60, -60, 60, 62], { still: true, zoom: 1.4 }); W.sprites.push(W.small, R.small);
    W.sprites.forEach((s) => s.bake());
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); W.sprites.forEach((s) => s.free()); R = D = W = M = L = null; }
  BT.Scenes = BT.Scenes || {};
  BT.Scenes.art = { palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, twist, morphBeat };
})(window.BT = window.BT || {});

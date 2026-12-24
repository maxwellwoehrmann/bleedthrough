/* BLEEDTHROUGH: Biology. Bea and her strategy hamster, and Mother Nature, PTA president. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, rnd, noise1, seed, merge, form, blot, brush, feather, spatter } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, combed, track, lay, corner, hash } = F, Stage = BT.Stage;

  const C = { ink: '#0d1410', deep: '#1f7a3a', hot: '#ff4f8b', accent: '#c7e02b', pale: '#f3f0d0' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const mirror = (s) => s.replace(/(^|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');
  const both = (s) => [s, mirror(s)];

  let Z = null, W = null, M = null, L = null, klass = false;           // Bea, garden world, Mother, layers; which of the two is on

  /* ================================================================ COLOUR
     s.flood 0 is ink on paper, 1 is as loud as her mother's garden. Six things change on the way, the biggest first and the skin last, each of them in
     one go: a wet front runs out from her face, where you hit her, with a dark rim, and is through in a fifth of a second */
  const WASH = [0.03, 0.2, 0.37, 0.54, 0.71, 0.88], REACH = [[60, 340], [120, 560], [90, 380], [60, 340], [60, 360], [10, 420]], HAIR = 0, GLASS = 1, TEE = 2, BUGS = 3, GEAR = 4, SKIN = 5;
  const wet = { k: [0, 0, 0, 0, 0, 0], t: -1, at: null, on: -1 };
  function seep(g, t, s) {
    const f = s.flood || 0; if (t !== wet.t) {
      const dt = t - wet.t, jump = dt < 0 || dt > 0.3; wet.t = t; wet.on = -1;
      for (let i = 0, open = true; i < 6; i++) { const k = wet.k[i]; if (f < WASH[i]) wet.k[i] = 0; else if (jump) wet.k[i] = 1; else if (open && !(i === GLASS && L.loud.dirty)) wet.k[i] = Math.min(1, k + dt / 0.21); if (wet.k[i] > 0 && wet.k[i] < 1) wet.on = i; if (wet.k[i] < 0.6 && f >= WASH[i]) open = false; }      // one after the other, even if one blow was enough for three
    }
    if (wet.on >= 0) wet.at = g.getTransform();
  }
  function front(g, i, pad) {
    const [a, b] = REACH[i], k = wet.k[i], r = lerp(a, b, k * (1.3 - 0.3 * k)) + pad, n = 30; g.beginPath();
    for (let j = 0; j < n * 2; j++) { const q = j / (n * 2) * TAU, z = j % 2 ? 0.9 + 0.05 * hash(j * 7 + i) : 1 + 0.13 * hash(j * 13 + i * 5); g.lineTo(Math.cos(q) * r * z, -190 + Math.sin(q) * r * z * 0.9); } g.closePath();
  }
  /* paint(colour) in the old colour, in the new one, or half way from one to the other */
  function wash(g, i, old, now, paint) {
    const k = wet.k[i]; if (k <= 0 || k >= 1 || !wet.at) return paint(k >= 1 ? now : old);
    const m = g.getTransform(); paint(old); for (const [pad, c] of [[7, INK], [0, now]]) { g.save(); g.setTransform(wet.at); front(g, i, pad); g.clip(); g.setTransform(m); paint(c); g.restore(); }
  }
  const tint = (i, old, now) => (wet.k[i] >= 0.5 ? now : old);         // for things too small to watch

  /* ================================================================ GREENHOUSE
     White glass, and a plant that has been behind Bea since September and is now all the way round her. */
  const LEAN = 0.055;
  const tilted = (g, fn) => { g.save(); g.translate(0, -180); g.rotate(LEAN); g.translate(0, 180); fn(); g.restore(); };
  const print = (g, str, x, y, size, color = INK, font = 'Display') => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `${size}px ${font}`; g.fillText(str, x, y); };

  /* n: 0 ink on paper, 1 the colours */
  function paintRoom(g, v, n = 0) {
    const glass = n ? C.accent : PAPER, page = n ? C.pale : PAPER, hot = n ? C.hot : INK, leaf = n ? C.deep : INK, weed = n ? C.deep : PAPER;
    seed(21000); g.fillStyle = INK; g.fillRect(-500, -520, 1000, 1500);
    tilted(g, () => {
      blot('-392,40! -384,-120 -360,-250 -300,-370 -200,-470! 210,-470! 310,-360 366,-240 386,-110 396,40!', { rough: 2.4 }).fill(g, glass);
      feather('-388,20 -376,-130 -350,-260 -290,-376 -200,-460', { n: 40, len: [14, 52], w: 11, dir: 0.5, flat: 1 }).fill(g, INK); feather('390,20 378,-120 356,-250 300,-362 210,-460', { n: 40, len: [14, 60], w: 11, dir: Math.PI - 0.4, flat: 1 }).fill(g, INK);
      // glazing bars, bent like ribs
      for (const q of ['-262,-470,13 -300,-220,12 -304,40,14', '262,-470,12 300,-220,13 306,40,14', '-430,-282,11 -300,-300,10', '430,-280,11 300,-298,10']) brush(q, { rough: 1.4 }).fill(g, INK);
      for (const d of [-1, 1]) blot(`${d * 60},-330! ${d * 150},-318 ${d * 226},-262! ${d * 236},-214 ${d * 282},-180! ${d * 262},-130 ${d * 306},-96! ${d * 270},-40 ${d * 290},40! ${d * 40},40!`, { rough: 2.6 }).fill(g, INK);        // the pots it has outgrown
      // the plant: blades with daylight between them, and one black heart
      g.save(); g.translate(0, -176); blot(F.star(17, 112, 150, 212), { rough: 3 }).fill(g, INK);
      for (let i = 0; i < 12; i++) { const a = -2.0 + i / 11 * 4 + 0.05 * hash(i * 5), w = 27 + 5 * hash(i * 3), l = 330 + 60 * hash(i * 9); at(g, 0, 0, a, 1, () => { blot(`-12,-90! ${-w},-190 ${-w * 0.9},-270! ${-w * 0.45},-262 ${-w * 0.7},-300! 0,${-l}! ${w * 0.7},-296! ${w * 0.4},-250 ${w * 0.95},-262! ${w},-180 12,-90!`, { rough: 1.4 }).fill(g, i % 3 === 1 ? leaf : INK); if (i % 3 === 1) { brush(`0,-150,.6 1,-240,3.4 0,${-l * 0.86},.6`, { rough: 0.8 }).fill(g, glass); for (const y of [-190, -224, -258]) for (const d of [-1, 1]) brush(`0,${y},.6 ${d * w * 0.4},${y - 14},2.4 ${d * w * 0.72},${y - 20},.5`, { rough: 0.6 }).fill(g, glass); } }); }
      g.restore();
      frond(g, -440, -60, 0.5, 1.5, INK); frond(g, 450, -90, -0.5, 1.5, INK);
      blot('-460,60! -440,-50 -340,-66 -270,-34 -170,-62 -90,-40! 90,-40! 180,-66 260,-36 350,-60 460,-40! 460,60!', { rough: 2 }).fill(g, INK);
      // it has been up for weeks
      at(g, -196, -296, -0.09, 0.94, () => {
        g.fillStyle = INK; g.fillRect(-42, -52, 92, 114); form('-45,-57! 44,-55! 45,55! -44,57!', { w: [1.5, 4], rough: 0.8 }).draw(g, page); blot('-10,-64! 14,-62! 13,-50! -11,-52!', { rough: 0.6 }).fill(g, INK);
        print(g, 'MISSING', 0, -33, 18, hot); g.fillStyle = INK; g.fillRect(-29, -27, 58, 52); g.fillStyle = weed; g.fillRect(-26, -24, 52, 46);
        form('0,-19 -15,-14 -17,2 -9,14 0,17 9,14 17,2 15,-14', { w: [1.4, 3] }).draw(g, page); blot('-19,0! -20,-16 -8,-24 10,-24 20,-14 19,0! 12,-10 2,-6 -10,-11!', { rough: 0.7 }).fill(g, INK); for (const d of [-1, 1]) dot(g, d * 6, 0, 2.2, 3, INK); brush('-5,9,1 0,6.6,2.2 5,9,1', { rough: 0.2 }).fill(g, INK); blot('-26,23! -14,15 14,15 26,23!').fill(g, INK);
        print(g, 'KEVIN', 0, 48, 24);
      });
      // left, for those who can see that far: the pickles
      g.fillStyle = INK; g.fillRect(-460, -88, 156, 14);
      const jar = (x, w, h, name, fn) => { form(`${x - w},${-90 - h}! ${x + w},${-90 - h}! ${x + w + 3},-89! ${x - w - 3},-89!`, { w: [2, 5], rough: 0.7 }).draw(g, weed); g.fillStyle = hot; g.fillRect(x - w - 4, -98 - h, w * 2 + 8, 11); fn(x, -90 - h); g.fillStyle = PAPER; g.fillRect(x - w + 3, -112, w * 2 - 6, 19); print(g, name, x, -96, 16); };
      jar(-346, 28, 74, 'PETE', (x, y) => { blot(`${x - 22},${y + 26}! ${x},${y + 18} ${x + 22},${y + 26}! ${x + 24},${y + 52}! ${x - 24},${y + 52}!`).fill(g, INK); for (const d of [-1, 1]) { dot(g, x + d * 8, y + 36, 5.4, 5.4, PAPER); dot(g, x + d * 8 + 1, y + 37, 2, 2, INK); } });
    });
    // the bench
    seed(21700); g.fillStyle = INK; g.fillRect(-500, 2, 1000, v.b + 20); brush('-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4', { rough: 1.2 }).fill(g, PAPER);
    const Q = rnd(27); for (let i = 0; i < 14; i++) { const d = i % 2 ? 1 : -1, x = d * Q.range(300, 420), y = 20 + Q() * Math.max(60, v.b - 30), z = Q.range(0.12, 0.3); frond(g, x, y, Q.range(-1.4, 1.4), z, n && i % 3 === 0 ? C.hot : weed, INK); }
    // right: the terrarium takes it personally
    form('252,-116! 372,-118! 376,4! 250,4!', { w: [3, 7], rough: 0.8 }).draw(g, INK, weed); brush('262,-104,1 268,-60,5 264,-20,1', { rough: 0.8 }).fill(g, PAPER); g.fillStyle = PAPER; g.fillRect(246, -128, 132, 12); at(g, 312, -22, -0.05, 1, () => { form('-50,-14! 50,-15! 51,15! -51,14!', { w: [1.6, 4] }).draw(g, PAPER, INK); print(g, "DON'T LOOK", 0, 7, 17, hot); });
  }
  function classroom(g, t, s) {
    klass = true; seep(g, t, s); if (L.loud.dirty && ((s.flood || 0) > 0.02 || (s.mood === 'idle' && s.moodT > 1.2))) L.loud.paint();
    const wk = wet.k[GLASS]; if (wk < 1) lay(g, L.room); if (wk > 0) { g.save(); if (wk < 1 && wet.at) { front(g, GLASS, 0); g.clip(); } lay(g, L.loud); g.restore(); }
    // what lives in the leaves
    const look = s.look || { x: 0, y: 0 };
    for (const [x, y, r, w, off] of [[168, -300, 8, 11, 0], [-150, -186, 6, 8, 2.1], [292, -186, 9, 12, 3.4], [-300, -236, 7, 10, 5.2], [312, -76, 13, 18, 1.3]]) {
      const k = (t * 0.19 + off) % 1.6, open = x === 312 ? 1 - F.blink(t, 5.1, off) : k > 1 ? 0 : clamp(Math.min(k * 9, (1 - k) * 9)) * (1 - F.blink(t, 2.7, off)); if (open < 0.05) continue;
      const dx = clamp((look.x - x) / 200, -1, 1), dy = clamp((look.y - y) / 200, -1, 1);
      for (const d of [-1, 1]) { dot(g, x + d * w, y, r, r * open, tint(GLASS, PAPER, C.hot)); dot(g, x + d * w + dx * r * 0.45, y + dy * r * 0.35 * open, r * 0.36, r * 0.62 * open, INK); }
    }
    // a moth, unsupervised
    const u = t * 0.31, x = Math.sin(u * 1.9) * 190 + Math.sin(u * 5.1) * 26, y = -300 + Math.sin(u * 2.7) * 34 + Math.sin(t * 6) * 5, f = Math.abs(Math.sin(t * 15)), a = Math.cos(u * 1.9) * 0.5;
    at(g, x, y, a, 1, () => { for (const d of [-1, 1]) { g.save(); g.scale(d * (0.25 + 0.75 * f), 1); Z.moth.draw(g, tint(BUGS, PAPER, C.hot), INK); g.restore(); } g.fillStyle = INK; g.fillRect(-1.6, -9, 3.4, 18); });
  }

  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));

  /* ================================================================ MOVING
     A pose says where everything belongs, WAY says how it gets there: [seconds it waits, how hard it is pulled, how soon it is quiet again (1: no
     overshoot), how far it goes the wrong way first]. When the mood changes, the distance between what is on screen and what the new pose wants is let
     go like a spring, every part by itself: eyes, head, elbow, hand, and what hangs on something last. So nothing pops, and nothing starts and stops
     together. 'cut' is for what is there or not there */
  const WAY = {
    eyes: [0, 44, 0.9, 0], face: [0.03, 30, 0.6, 0], head: [0.035, 20, 0.5, 0.4], body: [0.055, 15, 0.52, 0.3], elbow: [0.015, 20, 0.64, 0.3], hand: [0.05, 19, 0.54, 0.5], wrist: [0.085, 19, 0.34, 0.6],
    loose: [0.08, 13, 0.36, 0.3], soft: [0, 17, 1, 0], slow: [0, 8, 1, 0], sheet: [0.02, 13, 0.62, 0], cut: [0.03],
  }, ARC = [0.86, 1.16, 1, 0.94];
  const flat = (a, out = []) => { if (typeof a === 'number') out.push(a); else for (const k in a) flat(a[k], out); return out; };
  const pack = (a, v, q = { i: 0 }) => { if (typeof a === 'number') return v[q.i++]; if (Array.isArray(a)) return a.map((b) => pack(b, v, q)); const o = {}; for (const k in a) o[k] = pack(a[k], v, q); return o; };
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
        const [wait0, pull, z0, back] = WAY[part[k] || 'soft'], mine = own && own[k], fast = fast0 * (mine ? mine[0] : 1), quiet = quiet0 * (mine ? mine[1] : 1), wait = wait0 / fast; if (!pull) { out[k] = since >= wait || !hold ? goal[k] : hold[k]; continue; }
        if (since < wait) { out[k] = hold[k]; continue; }
        const g = flat(goal[k]), x = off[k], v = vel[k], two = g.length === 2 || k === 'lens', w0 = pull * fast; let step = dt; if (!free[k]) { const h = flat(hold[k]); for (let i = 0; i < g.length; i++) { x[i] = h[i] - g[i]; v[i] = x[i] * back * wind * w0; } free[k] = 1; step = since - wait; }
        let q = null; for (let i = 0; i < g.length; i++) { if (x[i] === 0 && v[i] === 0) continue; if (!q || two) q = spring(two ? w0 * ARC[i] : w0, Math.min(1, z0 * quiet), step); const a = x[i], b = v[i]; x[i] = a * q[0] + b * q[1]; v[i] = a * q[2] + b * q[3]; if (Math.abs(x[i]) < 1e-4 && Math.abs(v[i]) < 1e-3) x[i] = v[i] = 0; g[i] += x[i]; }      // sideways and up arrive at different times: a hand moves in an arc
        out[k] = pack(goal[k], g);
      }
      return (now = out);
    }
    pose.since = 9; pose.mood = 'idle'; pose.from = 'idle'; return pose;
  }
  /* something that hangs on something else and is always late: (t, where the other one is) -> where this one is */
  function late(pull, quiet) { let x = null, v = 0, last = 0; const f = (t, to) => { const dt = t - last; last = t; if (x === null || dt < 0 || dt > 0.3) { x = to; v = 0; } else if (dt > 0) { const [a, b, c, d] = spring(pull, quiet, dt), o = x - to; x = to + o * a + v * b; v = o * c + v * d; } return x; }; f.kick = (n) => { v += n; }; return f; }
  /* what somebody does while it is your turn: now and then one of the acts {name: seconds}, a different one first every time. and s.load works on their nerves */
  function player(pose, worry, acts, wait) {
    const nerve = late(7, 1), names = Object.keys(acts), round = names.reduce((n, k) => n + wait + acts[k], 0); let was = null, turns = 0;
    return (s, t) => {
      const idle = s.mood === 'idle' && !s.morph; if (s.mood !== was) { was = s.mood; if (idle) turns++; }
      let m = s.mood, mt = s.moodT; const n = nerve(t, idle || m === 'smug' || m === 'think' ? s.load || 0 : 0);
      if (idle && n < 0.25) { let u = mt % round, i = turns; for (;;) { const k = names[i++ % names.length]; if (u < wait) break; u -= wait; if (u < acts[k]) { if (!(s.calm && k === 'stare')) { m = k; mt = u; } break; } u -= acts[k]; } }
      return worry(pose(s, t, m, mt), n, t);
    };
  }
  const near = (n, p) => { const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n); return [b, c, Math.max(a * p, c * 0.92)]; };       // the smile, the nerves, the glance at the page
  const glance = (t, b) => { const u = (t * 0.55) % 1; return smooth(0.28, 0.36, u) * (1 - smooth(0.56 + 0.2 * b, 0.68 + 0.2 * b, u)); };
  const wince = (p) => (p.since > 0.02 && p.since < 0.12 && /think|windup|idle|dread|snail|consult|water|bee/.test(p.mood) ? 1 : 0);          // a blink on the big turns
  /* a drop of sweat on its way down a temple */
  const bead = (g, t, x, y, k, fill, ink) => { if (k < 0.05) return; const u = (t * 0.4) % 1, r = 7 * k * (0.7 + 0.3 * smooth(0, 0.3, u)) * (1 - smooth(0.86, 1, u)); if (r > 0.8) F.drop(g, x - 4 * u, y + 58 * u * u, r, Math.PI / 2, fill, ink); };

  /* ================================================================ BEA
     Head space: 0,0 is the middle of her face; the head hangs at scene -4,-190.
       head   x y turn size      open  round eyes [l, r], joy, wince      brow [up, slant]      smile as Mother Nature's (it is the same mouth)
       lens   centre x, y (scene), radius, angle of the handle, zoom, crack     snail 1: it is held over the snail on her plait     free 1: nobody is holding it      wild  plaits stand up      gloom
       note   the hamster: [alarm, writing, applause], pop: how far he is out of the pocket      tongue out      grip, drum, sink */
  const KID = {
    idle: {
      x: 0, y: 0, turn: -0.05, size: 1, open: [0.74, 0.8], joy: 0, wince: [0, 0], iris: 1, lead: [0, 0, 0], brow: [[4, 0.1], [2, 0]], gloom: 0,
      smile: { w: 39, up: 11, open: 9, skew: 0.35 }, lens: [46, -200, 64, 1.12], zoom: 2, crack: 0, beam: 0, over: 0, elbow: [250, 6], wild: 0, note: [0, 1, 0], pop: 8, tongue: 0, grip: 0, drum: 1, sink: 0, shoulders: 0, stare: 0, poster: 0, aim: 0, snail: 0, cross: 0, bead: 0,
    },
    /* idle, three ways, and each time the glass comes down and there she is: come here. have you met. and what do you think */
    stare: { stare: 1, drum: 0, open: [1.12, 1.12], lens: [152, -124, 54, 1.3], elbow: [254, 14] },
    snail: (mt, t) => { const [x, y] = Z.snail; return { x: -10, y: -4, turn: 0.09, open: [0.95, 1], lead: [0.96, 0.24, smooth(0.05, 0.2, mt) * (1 - smooth(1.5, 1.62, mt))], brow: [[9, -0.3], [12, -0.3]], smile: { w: 38, up: 14, open: 10, skew: 0.45 }, lens: [Math.min(x, 176), y, 57, 1.72], zoom: 1.66, snail: 1, elbow: [250, 22], pop: 10 }; },
    consult: (mt, t) => ({ x: -12, y: 8, turn: -0.12, open: [0.6, 0.7], lead: [0.1, 1, 1], brow: [[-2, 0.3], [9, -0.3]], smile: { w: 24, up: 5, open: 3, skew: 0.8 }, lens: [-2, -42, 55, 0.14], zoom: 2, elbow: [252, -20], note: [0, 1, 0], pop: 24 + 4 * Math.sin(mt * 9) }),
    /* so you can see it better */
    smug: (mt, t) => ({ y: -26 - Math.abs(Math.sin(t * 6)) * 4, turn: 0.1, open: [0, 0], joy: 1, brow: [[8, -0.2], [8, -0.2]], smile: { w: 41, up: 15, open: 12 + Math.abs(Math.sin(t * 6)) * 5, skew: 0.2 }, lens: [-6 + Math.sin(t * 1.4) * 5, -138, 68, 0.68], aim: 1, zoom: 2, note: [0, 0, 0.9], pop: 6, shoulders: -8 }),
    /* a second opinion */
    think: (mt, t) => ({ x: -14, turn: -0.14, y: 0, open: [0.5, 0.62], lead: [0.12, 1, 1], brow: [[-3, 0.5], [12, -0.3]], smile: { w: 20, up: 2, open: 1, skew: 1 }, lens: [-4 + Math.sin(t * 1.1) * 4, -40, 54, 0.12], zoom: 2, elbow: [252, -20], note: [0, 1, 0], pop: 24, stare: 0 }),
    rattled: (mt, t) => ({ y: -12, turn: 0.05 + Math.sin(t * 33) * 0.008, open: [1.2, 1.2], iris: 0.42, brow: [[17, -0.6], [17, -0.6]], smile: { w: 28, up: -6, open: 14 + Math.sin(t * 28) * 2, skew: 0 }, lens: [168 + Math.sin(t * 35) * 3, -226, 52, 1.5], wild: 1, note: [1, 0, 0], pop: 14, grip: 1, drum: 0, shoulders: -10, stare: 0 }),
    /* a grimace, at twice life size, for science */
    hurt: (mt, t, s) => {
      const b = force(s), k = smooth(0.6, 1.2, mt), w = mt > 0.32 && !Stage.calm ? Math.sin(t * 35) : 0;
      return { x: 2 + w * 2, y: -24 - 6 * b, turn: -0.07 + w * 0.01, size: 1, open: [0, 1.25], iris: 0.34, wince: [1, 0], lead: [0.1, 1, 1], brow: [[-6, 0.6], [24, -0.8]], smile: { w: 34 + 5 * b, up: -9 - 4 * b, open: 20 + 13 * b + w, skew: -0.3 }, lens: [2 + w * 2, -114 + 8 * k, 60 + 17 * b, 0.86], zoom: 1.75 + 0.4 * b, aim: 1, crack: b > 0.45 ? 1 : 0, elbow: [252, 20], wild: 0.7 + 0.3 * b, note: [1, 0, 0], pop: 10, grip: 1, drum: 0, stare: 0 };
    },
    /* she has never seen this girl before in her life */
    dread: (mt, t) => ({ x: Math.sin(t * 37) * 1.4, y: -20, turn: Math.sin(t * 33) * 0.008, open: [1.22, 1.22], iris: 0.4, brow: [[20, -0.7], [20, -0.7]], smile: { w: 18, up: -4, open: 3, skew: 0 }, lens: [320, 60, 52, 1.5], poster: 1, wild: 0.8, note: [1, 0, 0], pop: 4, grip: 1, drum: 0, shoulders: -10, stare: 0 }),
    /* a specimen may not touch the scientist */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.6], [0.3, 0.5]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9); return { x: 26 * j, y: 20 * j - 6, turn: 0.2 * j - 0.03, open: [1.24, 1.14], iris: 0.72, cross: smooth(0.05, 0.17, mt), brow: [[20, -0.5], [2, 0.6]], smile: { w: 15, up: -7, open: 1.5, skew: 0.3 }, lens: [1 + 14 * w, -46 - 20 * w, 58, 0.2 + 0.3 * w], zoom: 1.9, elbow: [252, -20], wild: 0.95 * w + 0.12, note: [1, 0, 0], pop: 26, grip: 1, drum: 0, shoulders: -10 }; },
    /* ants know this one */
    windup: (mt, t) => {
      const k = smooth(0, 0.7, mt), j = Stage.calm ? 0 : k;
      return { x: -26, y: 14, turn: -0.08, size: 1.06, open: [0.92, 0.92], iris: 0.5, brow: [[-9, 0.9], [-9, 0.9]], gloom: 1, smile: { w: 46, up: 15, open: 14, skew: 0 }, lens: [132 + Math.sin(t * 41) * 1.6 * j, -204 + Math.sin(t * 37) * 1.6 * j, 60, 1.05], beam: k, wild: 0.4, note: [0.7, 1, 0], pop: 4, grip: 1, drum: 0, shoulders: -8, stare: 0 };
    },
    /* a closer look: the glass hits, rings, and what is behind it goes over you from one side to the other */
    attack: (mt) => { const q = Math.max(0, mt - 0.33), ring = q && !Stage.calm ? Math.exp(-q * 9) * Math.sin(q * 58) : 0, L = track(mt, [[0, [132, -204, 60, 1.05]], [0.24, [182, -268, 58, 1.2]], [0.33, [20, -146, 112, 0.92], 1], [0.75, [22, -142, 112, 0.92]], [1, [46, -200, 64, 1.12]]]); return {
      x: track(mt, [[0, -26], [0.24, -10], [0.33, 0, 1], [1, 0]]), y: track(mt, [[0, 14], [0.24, -18], [0.33, 26, 1], [0.75, 22], [1, 0]]), size: track(mt, [[0, 1.06], [0.24, 0.95], [0.33, 1.2, 1], [0.75, 1.18], [1, 1]]), open: [1.2, 1.2], iris: 0.62, brow: [[4, 0.7], [4, 0.7]], gloom: track(mt, [[0.2, 1], [0.32, 0]]),
      smile: { w: 44, up: 13, open: track(mt, [[0, 14], [0.24, 26], [0.33, 44, 1], [0.8, 38], [1, 12]]), skew: 0 }, lens: [L[0] + 10 * ring, L[1] + 6 * ring, L[2] + 3 * ring, L[3]], lead: [track(mt, [[0.44, 0.1], [0.5, -0.8, 1], [0.6, -0.8], [0.66, 0.8, 1]]), 0.3, mt > 0.4 && mt < 0.86 ? 1 : 0], zoom: 1.75, over: mt > 0.28 && mt < 0.86 ? 1 : 0, wild: 0.8, note: [1, 0, 0], grip: 1, drum: 0, stare: 0,
    }; },
    roar: (mt, t) => ({ y: -14 + Math.sin(t * 26) * 3, turn: 0.14 + Math.sin(t * 4) * 0.04, size: 1.05, open: [0, 0], joy: 1, brow: [[9, -0.3], [9, -0.3]], smile: { w: 46, up: 17, open: 54 + Math.sin(t * 26) * 5, skew: 0 }, lens: [172, -128 + Math.sin(t * 13) * 5, 54, 1.3], wild: 0.7, note: [0.8, 0, 0], pop: 8, grip: 1, drum: 0, shoulders: -10, stare: 0 }),
    /* a possum could learn from this */
    dying: (mt, t) => {
      const k = smooth(2.1, 4, mt), peek = mt > 0.86 && mt < 1.42 ? 1 : 0;
      return { x: track(mt, [[0, 0], [0.16, 24], [0.36, -34, true], [3, -40]]), y: track(mt, [[0, -14], [0.16, -10], [0.36, 16, true], [3, 20]]), turn: track(mt, [[0, 0], [0.16, 0.24], [0.36, -0.56, true], [3, -0.58]]), open: [mt < 0.16 ? 1.2 : 0, mt < 0.16 ? 0.5 : 0.62 * peek], iris: 0.7, wince: [0, 0], lead: [0.35, 0.7, peek], brow: [[12, -0.7], [12 + 9 * peek, -0.7]], smile: { w: 25, up: -4, open: 8, skew: 0.3 }, tongue: 1, lens: [170, -60 + 70 * k, 52, 2.2], crack: 1, wild: 0, note: [0, 0, 1], pop: 26, drum: 0, sink: 250 * k * k, stare: 0 };
    },
  };
  const KID_PART = {
    x: 'head', y: 'head', turn: 'head', size: 'head', open: 'eyes', joy: 'eyes', wince: 'cut', iris: 'eyes', lead: 'eyes', cross: 'eyes', brow: 'face', smile: 'face', lens: 'hand', elbow: 'elbow', crack: 'cut', over: 'cut', wild: 'loose', pop: 'loose', tongue: 'cut', shoulders: 'body', stare: 'slow', poster: 'sheet',
  };
  const TEMPO = { hurt: [3.4, 0, 1.5], crossed: [3.6, 0, 1.4], dread: [1.7, 0.3, 1.2], rattled: [1.6, 0.4, 1.1], attack: [2.6, 0, 1.4], dying: [2.6, 0, 1.3], roar: [1.3, 0.9, 1.1], windup: [0.95, 1.1, 1.15, { up: [0.6, 1] }], think: [0.8, 0.7, 1.2], smug: [0.9, 0.8, 1.15], idle: [0.85, 0.6, 1.2], snail: [0.7, 0.7, 1.25], consult: [0.7, 0.7, 1.25], stare: [0.8, 0.5, 1.2], water: [0.7, 0.8, 1.25], bee: [0.8, 0.5, 1.2] };
  /* s.load, Bea: she looks at it, the grin sets hard, then the lens comes down to her chest and she holds on to it, and to the hamster behind it */
  function kidWorry(p, n, t) {
    if (n < 0.02) return p; const [b, c, peek] = near(n, glance(t, smooth(0.34, 0.62, n))), m = p.smile, j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.3;
    return { ...p, x: lerp(p.x, -26, c) + j * 0.5, y: lerp(p.y, -16, c) + 5 * peek * (1 - c), turn: lerp(p.turn, -0.15, c), size: p.size * (1 - 0.05 * c), joy: p.joy * (1 - Math.max(b, peek)), open: p.open.map((o) => lerp(lerp(o, 0.8, peek), 1.2, Math.max(b * 0.6, c))), iris: p.iris * (1 - 0.5 * Math.max(b * 0.5, c)), lead: F.mix(p.lead, [0.22, 1, 1], peek), brow: p.brow.map((q) => [lerp(q[0], 18, b), lerp(q[1], -0.5, b)]),
      smile: { w: lerp(m.w, 37, b), up: lerp(m.up, 5 - 8 * c, b), open: lerp(m.open, 13 + 3 * c, b), skew: m.skew * (1 - b) }, lens: F.mix(p.lens, [1 + j, -44, 58, 0.2], c), elbow: F.mix(p.elbow, [250, -16], c), pop: lerp(p.pop, 24, c), note: F.mix(p.note, [1, 0, 0], c), wild: Math.max(p.wild, 0.55 * c), grip: Math.max(p.grip, 0.3 * b + 0.7 * c), drum: p.drum * (1 - b), shoulders: p.shoulders - 12 * c, stare: p.stare * (1 - b), bead: b };
  }
  const PALM = { fill: PAPER, ink: INK, nail: INK, hi: PAPER }, POLISH = { ...PALM, nail: C.hot }, palm = () => tint(SKIN, PALM, POLISH);

  function buildBea() {
    seed(20100); Z = { snail: [172, -190], look: F.gaze(240), root: late(15, 0.9), dragX: late(12, 0.3), dragY: late(13, 0.3) }; Z.move = mover(KID.idle, KID, KID_PART, TEMPO); Z.pose = player(Z.move, kidWorry, { stare: 2.7, snail: 2.2, consult: 1.9 }, 2);
    Z.face = form('0,-94 -50,-86 -84,-48 -93,2 -84,46 -52,80 -4,93 46,83 80,48 91,4 82,-46 48,-86', { w: [1.6, 4.4], shade: 0.6 });
    Z.moon = blot('74,-100! 78,-60 62,-34 78,2 62,34 42,58 8,78 -26,104! 200,110! 200,-110!', { rough: 1 });
    Z.moonFe = feather('72,-70 62,-34 78,2 60,38 38,62 4,80', { n: 24, len: [8, 24], w: 6, dir: Math.PI + 0.55 });
    const cap = '3,-112! -46,-120 -96,-94 -118,-44 -114,14 -98,46! -88,10 -78,-28 -48,-58 -18,-74 3,-80!';
    Z.cap = both(cap).map((q) => form(q, { w: [2.6, 6.5], shade: 0.8, rough: 0.8 }));
    const strands = ['-3,-100,1 -50,-104,5 -92,-66,5 -106,-10,3 -104,28,.6', '-4,-92,.6 -46,-92,3.4 -82,-58,4 -96,-14,3 -98,14,.5', '-6,-84,.5 -34,-80,3 -66,-56,3 -86,-18,2 -92,4,.4', '-20,-110,.4 -66,-106,3 -104,-64,3 -112,-20,.5'];
    Z.strands = [all(strands, brush, { rough: 0.6 }), all(strands.map(mirror), brush, { rough: 0.6, k: 1.5 })];
    Z.shine = all(['24,-104,.6 60,-102,4 92,-66,3 104,-24,.6', '40,-86,.4 70,-68,3 88,-34,.5'], brush, { rough: 0.6 });
    Z.under = blot('0,-72! -20,-66 -46,-50 -70,-20 -82,18! -84,-30 -50,-84 0,-96! 50,-84 86,-30 84,22! 70,-14 48,-42 22,-62!', { rough: 0.8 });
    Z.gloom = blot('-130,-120! 130,-120! 120,30! 96,40 78,16! 60,34 40,10! 24,30 4,10! -14,30 -34,8! -52,32 -70,12! -88,38 -120,20!', { rough: 1 });
    Z.nose = brush('-9,15,.6 -12,22,2.6 -5,27,3.4 1,24,1.6 7,27,3.2 12,21,2.2 8,14,.5', { rough: 0.3 });
    Z.plaster = form('-21,-6! 20,-8! 23,5! -19,8!', { w: [1.4, 3], rough: 0.5 }); Z.plasterLn = merge(brush('-9,-7,1.6 -8,7,1.8', { rough: 0.2 }), brush('9,-7,1.6 11,5,1.8', { rough: 0.2 }));
    Z.freckles = merge(spatter(-52, 24, 0, 6, 15, 7, 1.5, 24), spatter(46, 24, 0, 6, 15, 7, 1.5, 25));
    // hair in ropes. things have moved in
    Z.lobe = form('4,27! -11,14 -17,-6 -7,-27! 10,-24 18,-4 15,15!', { w: [2.6, 5.6], shade: 0.8, rough: 0.5 }); Z.lobeLn = merge(blot('4,28! -9,13 -15,-6 -7,-28! -6,-6 1,10!', { rough: 0.6 }), brush('3,6,.4 6,-6,3 4,-18,.5', { rough: 0.3 }));
    Z.tuft = form('-9,4! -15,-16 -20,-40! -7,-27 -3,-50! 5,-28 19,-42! 14,-16 9,4!', { w: [1.6, 4], rough: 0.6 }); Z.bow = form('0,0! -22,-13 -25,11! 0,3! 23,13 26,-11!', { w: [1.8, 3.6], rough: 0.5 });
    Z.twig = merge(brush('0,4,6 4,-18,5 16,-42,3.4 20,-58,1', { rough: 0.7 }), brush('7,-24,4 -6,-38,3 -10,-50,.8', { rough: 0.6 })); Z.leaf = form('0,0! 9,-11 26,-13 42,-2! 26,9 10,8', { w: [1.4, 3.4], rough: 0.5 }); Z.leafLn = brush('2,-1,2 22,-3,1.8 38,-2,.4', { rough: 0.2 });
    Z.nest = form('-30,0! -34,-9! -22,-11 0,-8 22,-12 34,-8! 28,4 16,13 -14,13!', { w: [2, 5], rough: 1.2 }); Z.nestLn = all(['-30,-4,1 -4,1,2.4 30,-5,1', '-26,2,1 0,7,2.2 24,1,1', '-38,-12,.6 -24,-6,2 -6,-4,.6', '38,-13,.6 24,-5,2 8,-3,.6'], brush, { rough: 0.8 });
    Z.chick = form('-12,2! -14,-12 -7,-22 0,-24 8,-22 14,-12 12,2!', { w: [1.4, 3], rough: 0.5 });
    Z.shell = form('-14,0 -12,-14 0,-20 12,-14 14,0', { w: [1.6, 4], rough: 0.4 }); Z.shellLn = brush('-9,-2,1 -8,-12,2.4 2,-15,2.6 8,-8,2.4 3,-2,2 -2,-6,1.6 1,-9,.6', { rough: 0.2 });
    Z.moth = form('1,-4! 13,-17 27,-15 25,-2! 21,3 23,13 12,15 1,5!', { w: [1.4, 2.8], rough: 0.4 });
    // body, scene space
    Z.tee = form('-152,60! -150,-16 -126,-58 -84,-80 -42,-90 0,-78 44,-90 86,-80 128,-56 152,-14 156,60!', { w: [2, 5.5], rough: 0.8 });
    Z.teeLn = all(['-44,-88,.8 -14,-66,4.4 24,-66,4.6 46,-88,.8', '-112,-40,.4 -100,-10,3.4 -104,30,.5', '-128,-30,.4 -120,0,2.6 -124,30,.5'], brush, { rough: 0.4 });
    Z.teeSh = blot('92,-90! 76,-40 90,0 74,60! 200,60! 170,-90!', { rough: 1.2 }); Z.teeFe = feather('88,-80 76,-40 90,0 76,50', { n: 14, len: [8, 22], w: 6, dir: Math.PI + 0.1 });
    Z.neck = blot('-62,-124! -54,-92 -46,-78 -10,-66 30,-68 56,-80! 74,-96 84,-124!', { rough: 1 });
    Z.bib = form('-66,-58! 60,-60! 72,60! -80,60!', { w: [2.4, 4], rough: 0.8 }); Z.straps = merge(brush('-54,-52,21 -72,-76,20 -94,-92,17', { rough: 0.7 }), brush('50,-54,21 70,-78,20 92,-92,17', { rough: 0.7 }));
    Z.stitch = all(['-60,-51,2.2 -30,-52,2.2', '-20,-52,2.2 8,-53,2.2', '20,-53,2.2 52,-54,2.2', '-62,-40,2 -66,-16,2', '-68,-6,2 -71,20,2', '56,-42,2 60,-18,2', '61,-8,2 65,18,2'], brush, { rough: 0.3 });
    Z.pocket = form('-42,-19! 36,-21! 41,60! -46,60!', { w: [2, 3], rough: 0.7 }); Z.pocketLn = all(['-36,-11,2 -14,-12,2', '-4,-12,2 18,-13,2', '24,-13,2 32,-13,2', '-37,0,2 -39,24,2', '31,-2,2 34,22,2'], brush, { rough: 0.3 });
    Z.ham = buildHamster(20900, { ink: INK, pale: PAPER, hot: PAPER });
  }

  /* a round eye that has not blinked since the tadpoles. flip -1 for the viewer's right */
  function bugEye(g, x, y, flip, o) {
    const r = 23, open = clamp(o.open, 0, 1.25);
    g.save(); g.translate(x, y); g.scale(flip, 1);
    if (o.wince > 0.5) { line(g, [[-26, -13, 1.6], [-4, -3, 8], [20, 3, 9, 1], [0, 8, 7], [-22, 15, 1.4]], INK); g.restore(); return; }
    if (o.joy > 0.5) { line(g, [[-27, 11, 1.4], [-17, -6, 7], [1, -13, 9.5], [18, -5, 7.4], [26, 11, 1.4]], INK); for (const d of [0, 1]) line(g, [[-24 + d * 7, -2 - d * 5, 4], [-34 + d * 5, -11 - d * 6, 0.5]], INK); g.restore(); return; }
    if (open < 0.06) { line(g, [[-26, -1, 1.4], [-14, 8, 7], [4, 11, 8], [20, 6, 6], [26, 0, 1.2]], INK); for (const px of [-18, -7, 5]) line(g, [[px, 9, 3.6], [px - 5, 19, 0.5]], INK); g.restore(); return; }
    const R = r * (open > 1 ? 1 + (open - 1) * 0.5 : 1), lid = lerp(R * 0.75, -R * 1.02, Math.min(1, open)), a = o.ang || 0;
    dot(g, 1.4, 1.6, R + 4.6, R + 4.4, INK); dot(g, 0, 0, R, R, o.glow || PAPER);
    g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
    const q = 13.5 * o.iris, x0 = o.cross || 0, ix = lerp(o.look.x * 10 * flip, 12.5, x0), iy = lerp(o.look.y * 10, 7, x0); dot(g, ix, iy, q, q, INK); if (q > 6) { dot(g, ix, iy, q * 0.72, q * 0.72, o.glow || o.hue || PAPER); dot(g, ix, iy, q * 0.54, q * 0.54, INK); dot(g, ix - 4 * flip, iy - 5, q * 0.24, q * 0.26, PAPER); }
    if (open < 1) { g.beginPath(); g.moveTo(-R - 4, -R - 6); g.lineTo(R + 4, -R - 6); g.lineTo(R + 4, lid + a * 11 + 3); g.quadraticCurveTo(0, lid - 6 + a * 2, -R - 4, lid - a * 5 + 3); g.closePath(); g.fillStyle = o.skin || PAPER; g.fill(); }
    g.restore();
    if (open < 1) line(g, [[-R - 7, lid - a * 5 + 1, 0.8], [-R * 0.7, lid - a * 3 - 0.5, 6], [R * 0.2, lid - 3 + a * 3, 7], [R + 3, lid + a * 11 + 2, 2]], INK);
    for (const [k, l] of [[-2.5, 13], [-2.1, 14], [-1.72, 11]]) { const h = open < 1 ? Math.max(lid - 2, Math.sin(k) * R) : Math.sin(k) * R, px = Math.cos(k) * R; line(g, [[px, h, 4.4], [px + Math.cos(k) * l, h + Math.sin(k) * l * 0.8, 0.5]], INK); }
    if (o.bag !== false) line(g, [[-14, R + 9, 0.4], [2, R + 12, 2.2], [17, R + 7, 0.4]], INK);
    g.restore();
  }

  /* everything on the front of her head, so the lens can draw it again, bigger */
  function beaFace(g, t, s, p, lookAt, shut, lit, lean) {
    const m = { ...p.smile }; m.open += s.talk * 14 * Math.abs(Math.sin(t * 12)) + lit * 14; if (lean) { m.w += 14 * lean; m.up += 9 * lean; m.open += 4 * lean; m.skew *= 1 - lean; }
    const drop = Math.max(0, m.open - 15) * 0.9, jaw = (x, y, o) => { const k = smooth(20, 92, y); o[0] = x * (1 - drop * 0.0012 * k); o[1] = y + drop * k; }, dark = p.gloom > 0.5 || lit > 0.5, glow = lit > 0.3 ? s.glow || PAPER : null;
    Z.face.draw(g, PAPER, INK, jaw);
    Z.face.within(g, () => { const k = Math.max(p.gloom, lit); wash(g, SKIN, 0, C.hot, (c) => { if (c) for (const d of [-1, 1]) dot(g, d * 58, 32 + drop * 0.2, 20, 17, c); }); at(g, 24 * k, 0, 0, 1, () => { Z.moon.fill(g, INK, jaw); Z.moonFe.fill(g, INK, jaw); }); Z.under.fill(g, INK); Z.freckles.fill(g, INK); if (k > 0.02) { g.save(); g.translate(0, (k - 1) * 130 - 30); Z.gloom.fill(g, INK); g.restore(); } }, jaw);          // the shade stays over her eyes: when it comes down, the dark side of her face backs off from the grin
    for (const [i, d] of [[0, 1], [1, -1]]) {
      const x = -41 * d, y = -9; if (dark) dot(g, x, y, 30, 30, INK);
      bugEye(g, x, y, d, { open: lerp(lerp(p.open[i], 1.08, lean) * (1 - shut), 1.2, lit), joy: p.joy * (1 - lit), wince: p.wince[i] * (1 - lit), iris: p.iris * (1 - lean * 0.45 - lit * 0.5), ang: p.brow[i][1], look: lookAt, cross: p.cross, glow, hue: tint(SKIN, PAPER, C.accent), bag: !dark, skin: dark ? INK : PAPER });
    }
    F.brow(g, -42, -17, { up: p.brow[0][0], ang: p.brow[0][1], arch: 0.7, w: 0.9, s: 0.9 }, dark ? PAPER : INK);
    larva(g, 40, -39, p.brow[1], t, dark);
    Z.nose.fill(g, dark ? PAPER : INK); at(g, 1, 6, -0.12, 1, () => { Z.plaster.draw(g, tint(GEAR, PAPER, C.accent), INK); Z.plasterLn.fill(g, INK); for (const [x, y] of [[-3, -2], [3, -3], [-2, 3], [4, 2]]) dot(g, x, y, 0.9, 0.9, INK); });
    g.save(); g.translate(0, 47);
    if (p.tongue > 0.3) { tube(g, [[10, 2, 19], [14, 17, 21], [11, 33 + Math.sin(t * 2) * 2, 18]], tint(SKIN, PAPER, C.hot), { w: [1.8, 4] }); line(g, [[13, 9, 0.6], [14, 19, 2.4], [12, 28, 0.6]], INK); }
    smile(g, m, { ink: INK, teeth: PAPER, lip: INK, lp: 0.3, tongue: tint(SKIN, PAPER, C.hot), n: 7 }); g.restore(); bead(g, t, -67, -8, p.bead, PAPER, INK);
  }
  /* it was there when she woke up and it does the job */
  function larva(g, x, y, b, t, dark) {
    for (let i = 5; i >= 0; i--) {
      const u = i / 5, qx = x + lerp(32, -28, u), qy = y - 9 * Math.sin(u * Math.PI) + Math.sin(t * 2.2 - i * 0.9) * 1.4 - b[0] * 0.8 + (u - 0.5) * b[1] * 20, r = 6.8 - Math.abs(i - 3) * 0.4;
      dot(g, qx, qy, r + 3.8, r + 3.8, PAPER); line(g, [[qx, qy, 2], [qx + 1, qy + r + 3, 1.2]], INK); dot(g, qx, qy, r + 1.9, r + 1.9, INK); const c = tint(BUGS, 0, i % 2 ? C.accent : C.deep) || (i % 2 ? PAPER : 0); if (c) dot(g, qx, qy, r - 0.4, r - 0.4, c); if (c !== PAPER) dot(g, qx - 2, qy - 2.4, 1.8, 1.5, PAPER);
      if (i === 0) { dot(g, qx + 2, qy - 1, 1.3, 1.6, PAPER); line(g, [[qx + 3, qy - 6, 1.4], [qx + 7, qy - 13, 0.6]], dark ? PAPER : INK); }
    }
  }
  /* one plait. d -1 left, 1 right. up 0 calm .. 1 on end */
  function plait(g, t, d, up, look, dx = 0, dy = 0) {
    const w = Math.sin(t * 0.9 + d) * 5 * (1 - up), j = up * noise1(t * 30, d + 4) * 5, q = [[d * 92, 34, 36], [d * 138, 56 - up * 40, 44], [d * lerp(182, 176, up), 40 - up * 100 + w, 42], [d * lerp(209, 190, up) + j, 0 - up * 146 + w * 1.6, 36], [d * lerp(210, 186, up) + j, -36 - up * 164 + w * 2, 27]]; [0.12, 0.4, 0.8, 1.2].forEach((k, i) => { q[i + 1][0] += dx * k; q[i + 1][1] += dy * k; });
    const T = (u) => { const k = u * 4, i = Math.min(3, Math.floor(k)), f = k - i; return [lerp(q[i][0], q[i + 1][0], f), lerp(q[i][1], q[i + 1][1], f), Math.atan2(q[i + 1][1] - q[i][1], q[i + 1][0] - q[i][0])]; };
    const grow = (u, side, s, leafy) => { const [x, y, a] = T(u); at(g, x + Math.sin(a) * 12 * side, y - Math.cos(a) * 12 * side, a + (side > 0 ? 0.2 : Math.PI + 0.1) + Math.sin(t * 1.3 + u * 9) * 0.05, s, () => { Z.twig.fill(g, INK); if (leafy) { at(g, 17, -46, -0.7 + Math.sin(t * 1.9 + u * 7) * 0.12, 0.8, () => { Z.leaf.draw(g, green, INK); Z.leafLn.fill(g, INK); }); at(g, -7, -44, -2.3, 0.6, () => { Z.leaf.draw(g, green, INK); Z.leafLn.fill(g, INK); }); } }, s); };
    const green = tint(BUGS, PAPER, C.accent), straw = tint(BUGS, PAPER, C.accent); if (d > 0) { grow(0.55, -1, 1, 1); grow(0.86, 1, 0.8, 0); } else { grow(0.42, 1, 0.94, 1); grow(0.8, -1, 0.9, 1); }
    wash(g, HAIR, PAPER, C.hot, (c) => braid(g, q, { gap: 0.44, lobe: Z.lobe, line: Z.lobeLn, fill: c, ink: INK, hi: INK }));
    const e = q[4], a = Math.atan2(e[1] - q[3][1], e[0] - q[3][0]) + Math.PI / 2;
    at(g, e[0], e[1] - 6, a, 0.92, () => { wash(g, HAIR, PAPER, C.hot, (c) => Z.tuft.draw(g, c, INK)); at(g, 0, 2, 0.1 * Math.sin(t * 2), 0.92, () => { Z.bow.draw(g, tint(GEAR, PAPER, C.accent), INK); dot(g, 0, 0, 5, 5, INK); }); });
    if (d < 0) { const [x, y] = T(0.5), peep = t % 3.7 < 0.9 ? Math.abs(Math.sin(t * 13)) : 0.05; at(g, x + 14, y - 26 - up * 8, -0.12, 0.92, () => {        // somebody's first flat
        for (const [cx, k] of [[-10, 0], [11, 1]]) at(g, cx, -7 - up * 10 - k * 3, 0.1 * (k ? 1 : -1), 1, () => { Z.chick.draw(g, PAPER, INK); const o = 3 + (k ? peep : up) * 8; for (const d2 of [-1, 1]) dot(g, d2 * 5, -16, 2, up > 0.5 ? 3 : 2, INK); g.fillStyle = INK; g.beginPath(); g.moveTo(-6, -11); g.lineTo(0, -13 - o * 0.3); g.lineTo(6, -11); g.lineTo(0, -10 + o); g.fill(); });
        Z.nest.draw(g, straw, INK); Z.nestLn.fill(g, INK); }); }
    else { const u = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.07)), [x, y, r] = T(u), shy = clamp(up * 1.6); { const a = r * 0.5 + 0.1, c = Math.cos(a), d = Math.sin(a); Z.slug = [x - 4 + 8 * c + 12 * d, y - 16 + 8 * d - 12 * c]; } at(g, x - 4, y - 16, r * 0.5 + 0.1, 1.05, () => { for (const [w, c] of [[3.6, INK], [0, PAPER]]) { line(g, [[-24 - w * 0.6, 1, 2 + w], [0, 1, 7 + w * 2], [15, 0, 7 + w * 2], [23 + w * 0.4, -8, 6 + w * 2]], c); if (shy < 0.9) { line(g, [[22, -9, 3.4 + w * 1.6], [24, -20 + 9 * shy, 2.4 + w * 1.6]], c); line(g, [[25, -8, 3.4 + w * 1.6], [34 - 7 * shy, -17 + 7 * shy, 2.4 + w * 1.6]], c); } } if (shy < 0.5) { dot(g, 24, -20.5 + 9 * shy, 1.7, 1.9, INK); dot(g, 34 - 7 * shy, -17.5 + 7 * shy, 1.7, 1.9, INK); } Z.shell.draw(g, straw, INK); Z.shellLn.fill(g, INK); }); }
  }

  function student(g, t, s) {
    klass = true;
    const p = Z.pose(s, t), calm = s.calm ? 0 : 1, lean = clamp(p.stare), lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, still = 1 - lean, breath = Math.sin(t * 1.5) * still, sway = (Math.sin(t * 0.6) * 0.5 + Math.sin(t * 0.37 + 1) * 0.5) * still;
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, p.sink - 8 * blow);
    // ---- body
    g.save(); g.translate(0, breath * -1.6 + p.shoulders);
    tube(g, [[-120, -30, 62], [-186, 0, 58], [-240, 52, 50]], PAPER, { w: [2, 6] }); wash(g, TEE, PAPER, C.deep, (c) => { tube(g, [[-112, -36, 76], [-164, -14, 78]], c, { w: [2, 6], blunt: 0.2 }); Z.tee.draw(g, c, INK); }); Z.tee.within(g, () => { Z.teeSh.fill(g, INK); Z.teeFe.fill(g, INK); }); Z.teeLn.fill(g, INK);
    Z.straps.fill(g, INK); const brass = tint(GEAR, PAPER, C.accent); Z.bib.draw(g, INK, brass); Z.stitch.fill(g, brass);
    for (const d of [-1, 1]) { dot(g, d * 53 - 3, -47, 8.4, 8.4, brass); dot(g, d * 53 - 3, -47, 4.4, 4.4, INK); }
    pocket(g, t, s, p); g.restore(); Z.neck.fill(g, INK);
    // ---- head
    const see = Z.look(s, t, -4, -190), hx = -4 + p.x + sway * 3 + see.x * 4 * still, hy = -190 + p.y - breath * 1.6 + lean * 8 - s.beat * 3, turn = (p.turn + sway * 0.025) * still * (1 - lit) + lean * -0.13, size = p.size * (1 - blow * 0.05) * (1 + lean * 0.09), lookAt = { x: lerp(see.x, p.lead[0], p.lead[2]) * (1 - lit), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.32, lean) * (1 - lit) }, shut = lit > 0 || lean > 0.1 || s.mood === 'dread' || s.mood === 'hurt' || s.mood === 'crossed' ? 0 : Math.max(F.blink(t, 4.6), wince(Z.move), blow > 0.5 && s.mood !== 'dying' ? 1 : 0), up = Math.max(p.wild, lit * 0.9);
    const head = () => { g.translate(hx, hy); g.rotate(turn); g.scale(size, size); };
    const hair = (glass) => { Z.cap.forEach((f, i) => { wash(g, HAIR, PAPER, C.hot, (c) => { f.draw(g, c, INK); f.within(g, () => { if (i) Z.moon.fill(g, INK); }); Z.strands[i].fill(g, INK); if (i) Z.shine.fill(g, c); }); }); if (BT.Doodles) { const o = p.smile.open + (lean ? 4 * lean : 0); BT.Doodles.draw(g, t, { echo: glass, eyes: [[-41, -9, 25], [41, -9, 25]], mouth: [0, 45, Math.max(26, p.smile.w * 0.84)], chin: [0, 96 + Math.max(0, o - 15) * 0.9], brow: [0, -56, 50], top: [0, -92, 80, 62] }); } };
    g.save(); head(); const dx = clamp(Z.dragX(t, hx) - hx, -34, 34) * calm, dy = clamp(Z.dragY(t, hy) - hy, -30, 30) * calm; for (const d of [-1, 1]) plait(g, t, d, up, see, dx, dy); beaFace(g, t, s, p, lookAt, shut, lit, lean); hair(); g.restore();
    { const [x, y] = Z.slug, c = Math.cos(turn) * size, d = Math.sin(turn) * size; Z.snail = [hx + x * c - y * d, hy + x * d + y * c]; }
    const lens = lensAt(p, t, still, breath, lean, hx, hy);
    const inside = () => { g.save(); head(); if (p.snail > 0.3) plait(g, t, 1, up, see, dx, dy); beaFace(g, t, s, p, lookAt, shut, lit, lean); hair(true); g.restore(); if (lens.y > -110) { g.save(); g.translate(0, p.shoulders); pocket(g, t, s, p); g.restore(); } };
    if (p.poster > 0.4) { Z.held = null; missing(g, t, hx, hy + 134 + 260 * (1 - (p.poster - 0.4) / 0.6)); } else { Z.held = [lens, inside, lit]; if (!onPage(p, lit)) loupe(g, t, s, p, lens, inside, lit); }
    g.restore();
  }
  /* there is one of these for everybody. she drew hers last night, to be safe */
  function missing(g, t, x, y) {
    tube(g, [[250, Math.max(36, y + 90), 62], [186, Math.max(18, y + 60), 56], [x + 92, y + 22, 40]], PAPER, { w: [2, 6], round: 1, blunt: 0.4, inside: (q, u, N) => combed(q, u, N, 0.24, INK, 5) });
    at(g, x, y, -0.04 + Math.sin(t * 34) * 0.01, 1.06, () => {
      Z.sheet = Z.sheet || (seed(20995), [form('-74,-66! 72,-70! 76,78! -72,80!', { w: [2, 5.5], rough: 0.9 }), blot('-10,-78! 14,-76! 13,-62! -11,-64!', { rough: 0.6 })]); Z.sheet[0].draw(g, PAPER, INK); Z.sheet[1].fill(g, INK);
      print(g, 'MISSING', 0, -38, 28, tint(GEAR, INK, C.hot)); g.fillStyle = INK; g.fillRect(-46, -30, 92, 74); print(g, 'ME', 0, 70, 30); g.save(); g.beginPath(); g.rect(-42, -26, 84, 66); g.clip(); g.fillStyle = PAPER; g.fillRect(-42, -26, 84, 66);
      for (const d of [-1, 1]) { line(g, [[d * 20, -4, 9], [d * 32, 8, 11], [d * 36, 24, 8]], INK); } dot(g, 0, 8, 25, 27, INK); dot(g, 0, 9, 21.6, 23.6, PAPER); g.fillStyle = INK; g.beginPath(); g.moveTo(-25, 6); g.quadraticCurveTo(-24, -21, 0, -22); g.quadraticCurveTo(24, -21, 25, 6); g.quadraticCurveTo(12, -8, 0, -9); g.quadraticCurveTo(-12, -8, -25, 6); g.fill();
      for (const d of [-1, 1]) { dot(g, d * 9, 6, 6.4, 6.4, INK); dot(g, d * 9, 6, 4.2, 4.2, PAPER); dot(g, d * 9, 6, 1.6, 1.6, INK); } line(g, [[-10, 20, 1], [0, 24, 3], [10, 20, 1]], INK); g.restore();
    });
    for (let i = 0; i < 4; i++) { const q = y - 22 + i * 17; tube(g, [[x + 98, q + 6, 17], [x + 78, q, 17.5], [x + 62 - (i % 3) * 3, q + 2, 14]], PAPER, { w: [1.8, 5], round: 1 }); dot(g, x + 64 - (i % 3) * 3, q + 2, 4, 3.4, INK); } dot(g, x + 98, y + 12, 15, 34, PAPER);
  }
  const onPage = (p, lit) => p.over >= 0.5 || (p.beam > 0.35 && lit <= 0);           // the glass, or what comes out of it, is over the page
  function pocket(g, t, s, p) {
    Z.ham.hot = tint(BUGS, PAPER, C.hot); g.save(); hamster(g, t, Z.ham, -3, 16 - p.pop, 1.16, p.note, { x: s.look.x / 200, cross: p.cross }); g.restore();
    Z.pocket.draw(g, INK, INK); Z.pocketLn.fill(g, tint(GEAR, PAPER, C.accent));
  }
  function lensAt(p, t, still, breath, lean, hx, hy) {
    const L = p.lens, x = L[0] + Math.sin(t * 1.1) * 2.4 * still, y = L[1] + Math.sin(t * 0.8) * 2.4 * still - breath * 1.5 + lean * 6, [sx, sy] = Z.snail, on = p.snail * (1 - smooth(16, 90, Math.hypot(x - sx, y - sy)));
    return { x, y, r: L[2] * (1 + lean * 0.16), a: L[3], fx: lerp(lerp(x, hx + 3, p.aim), sx, on), fy: lerp(lerp(y, hy + 56 + p.smile.open * 0.4, p.aim), sy, on) };        // a frightened lens looks at the mouth, wherever that has got to. a proud one at the snail, once it is there
  }
  /* F.combed asks at every point which side is away from the light. An arm that lies exactly across the light changes its mind half way, and this one often does. Here the whole arm decides */
  function dusk(g, s, N, off, sd) {
    const n = s.length, d = N.reduce((a, v) => a + v[0] * 0.57 + v[1] * 0.82, 0) > 0 ? 1 : -1, to = (i, k) => g.lineTo(s[i][0] + N[i][0] * k * s[i][2] * d, s[i][1] + N[i][1] * k * s[i][2] * d);
    g.beginPath(); for (let i = 0; i < n; i++) { const w = off + noise1(i * 0.36, sd) * 0.05; to(i, w); if (i % 2 === 1 && i < n - 1) to(i, w - 0.05 - 0.17 * Math.pow(Math.abs(hash(i * 31 + sd)), 1.5)); }
    for (let i = n - 1; i >= 0; i--) to(i, 0.75); g.closePath(); g.fillStyle = INK; g.fill();
  }
  /* the magnifying glass really magnifies: inside() is drawn again through it */
  function loupe(g, t, s, p, l, inside, lit) {
    const { x, y, r, a } = l, c = Math.cos(a), d = Math.sin(a), gx = x + c * (r + 56), gy = y + d * (r + 56), phi = a - Math.PI, wx = gx + (-6 * Math.cos(phi) - 38 * Math.sin(phi)) * 0.98, wy = gy + (-6 * Math.sin(phi) + 38 * Math.cos(phi)) * 0.98;
    // forearm first, then the glass, then the fingers round its handle
    const far = Z.root(t, onPage(p, lit) ? 1 : 0); tube(g, [[lerp(p.elbow[0], 460, far), lerp(p.elbow[1] + 30, -80, far), lerp(62, 74, far)], [lerp(p.elbow[0], wx, 0.45) + 12, lerp(p.elbow[1] + 20, wy, 0.4), 54], [wx + 4, wy + 6, 37]], PAPER, { w: [2, 6], round: 1, blunt: 0.4, inside: (q, u, N) => dusk(q, u, N, 0.24, 5) });
    { const k = clamp(1 - 34 / Math.max(1, Math.hypot(wx - p.elbow[0], wy - p.elbow[1])), 0.5, 0.82), bx = lerp(lerp(p.elbow[0], wx, 0.45) + 12, wx, k), by = lerp(lerp(p.elbow[1] + 20, wy, 0.4), wy, k), an = Math.atan2(wy - p.elbow[1], wx - p.elbow[0]); at(g, bx, by, an + Math.PI / 2, 1, () => { for (const i of [0, 1, 2]) { g.fillStyle = INK; g.fillRect(-22, -4 + i * 7, 44, 7.5); if (i === 1) for (let j = -15; j < 14; j += 9) { g.fillStyle = tint(GEAR, PAPER, C.hot); g.fillRect(j, -2.5 + i * 7, 5, 4); } } }); }
    g.save(); g.beginPath(); g.arc(x, y, r + 1, 0, TAU); g.clip(); g.fillStyle = INK; g.fillRect(x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4);
    if (lit > 0.3) { dot(g, x, y, r, r, s.glow || PAPER); dot(g, x, y, r * 0.2, r * 0.3, INK); }
    else if (p.beam > 0.35) { dot(g, x, y, r, r, tint(GEAR, PAPER, C.accent)); }
    else { g.save(); g.translate(x, y); g.scale(p.zoom, p.zoom); g.translate(-l.fx, -l.fy); inside(); g.restore(); }
    if (lit <= 0.3) { line(g, [[x - r * 0.78, y - r * 0.1, 0.8], [x - r * 0.66, y - r * 0.52, r * 0.14], [x - r * 0.28, y - r * 0.8, 1]], p.beam > 0.35 ? INK : PAPER); }
    if (p.crack > 0.5) for (const [b, l2] of [[0.4, 1.3], [1.7, 0.9], [2.9, 1.2], [4.2, 1], [5.3, 1.1]]) line(g, [[x - r * 0.1, y - r * 0.1, 4], [x + Math.cos(b) * r * 0.45 * l2, y + Math.sin(b + 0.2) * r * 0.45 * l2, 2.6, 1], [x + Math.cos(b + 0.15) * r * l2, y + Math.sin(b + 0.15) * r * l2, 1]], INK);
    g.restore();
    for (const [w, col, o] of [[19, INK, 6], [6.4, tint(GEAR, PAPER, C.accent), 5.4]]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.arc(x, y, r + o, 0, TAU); g.stroke(); } g.lineWidth = 3.4; g.strokeStyle = INK; g.beginPath(); g.arc(x, y, r + 7.2, -0.5, 1.9); g.stroke();
    if (p.beam > 0.35 && lit <= 0) sunbeam(g, t, p, l, s);
    const rod = () => at(g, gx, gy, a, 1, () => { tube(g, [[-45, 0, 11], [-20, 0, 12]], PAPER, { w: [2, 4], round: 1 }); tube(g, [[-24, 0, 17], [30, 0, 19], [52, 0, 17]], INK, { w: [2, 2], ink: PAPER, round: 1 }); line(g, [[-14, -4, 1], [10, -5, 2.6], [40, -4, 1]], PAPER); });
    at(g, wx, wy, phi, 0.98, () => F.hand(g, { ...F.hand.fist, thumb: 0.8 }, palm(), { long: 1, slim: 1.06, shade: false, prop: () => at(g, 6, -38, -phi, 1 / 0.98, () => { g.translate(-gx, -gy); rod(); }) }));
  }
  /* sunlight in, trouble out */
  function sunbeam(g, t, p, l) {
    const { x, y, r } = l, fx = 92 + Math.sin(t * 2.1) * 8, fy = 46, k = clamp((p.beam - 0.35) / 0.5), a = Math.atan2(fy - y, fx - x), nx = -Math.sin(a) * r * 0.9, ny = Math.cos(a) * r * 0.9, ex = lerp(x, fx, k), ey = lerp(y, fy, k), z = 1 - k * 0.94, b = Math.floor(t * 14);
    if (k > 0.9) for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3) % 1, w = Math.sin(u * Math.PI) * 9, sx = fx + 14 + i * 6; line(g, [[sx, fy - u * 40, 0.6], [sx + 7, fy - 12 - u * 50, w], [sx - 5, fy - 26 - u * 62, w * 0.7], [sx + 5, fy - 40 - u * 70, 0.5]], INK); }
    const wedge = (u0, u1, col, pad) => { g.fillStyle = col; g.beginPath(); g.moveTo(x + nx * u0 + pad, y + ny * u0); g.lineTo(ex + nx * u0 * z + pad, ey + ny * u0 * z); g.lineTo(ex + nx * u1 * z - pad, ey + ny * u1 * z); g.lineTo(x + nx * u1 - pad, y + ny * u1); g.fill(); };
    const sun = tint(GEAR, PAPER, C.accent); wedge(1, -1, INK, 5); wedge(1, -1, sun, 0); wedge(0.62 + 0.05 * hash(b), 0.42, INK, 0); wedge(-0.2 + 0.05 * hash(b + 3), -0.52, INK, 0);
    dot(g, x, y, r - 1, r - 1, sun); line(g, [[x - r * 0.72, y - r * 0.1, 0.8], [x - r * 0.6, y - r * 0.5, 7], [x - r * 0.26, y - r * 0.74, 1]], INK);
    if (k > 0.9) { for (let i = 0; i < 11; i++) { const q = i / 11 * TAU + hash(b + i) * 0.4, m = 24 + 12 * hash(b * 3 + i); line(g, [[fx, fy, 8], [fx + Math.cos(q) * m, fy + Math.sin(q) * m * 0.8, 0.6]], INK); } dot(g, fx, fy, 9, 8, PAPER); }
  }
  function studentHand(g, t, s) {
    const p = Z.pose(s, t), q = corner(112, -10), tap = (i) => { const k = (t % 2.7) * 3.2 - (3 - i) * 0.55; return k > 0 && k < 1 ? Math.sin(k * Math.PI) * clamp(p.drum) : 0; };
    g.save(); if (p.sink) g.translate(-p.sink * 0.6, p.sink * 0.2);
    F.grip(g, q.x, q.y, palm(), {
      s: 0.62, slim: 0.94, claws: 0.7, drum: tap, lift: s.lift, press: p.grip + s.hurt,
      arm: () => tube(g, [[-380, 34, 96], [-236, 4, 74], [-140, -19, 62]], PAPER, { w: [2.6, 8], shade: 1.2, inside: (c, u, N) => combed(c, u, N, 0.12, INK, 9) }),
      over: () => {                                                      // the back of the hand is where she keeps what must not be forgotten. one plaster, one ladybird on its rounds
        g.fillStyle = PAPER; g.beginPath(); g.moveTo(-190, -34); g.lineTo(-150, -45); g.lineTo(-138, -20); g.lineTo(-146, 7); g.lineTo(-190, 13); g.fill(); for (const q of [[-133, -48, -104, -36, -93, -8], [-85, -53, -58, -38, -49, -6], [-31, -46, -10, -34, -3, -6], [17, -36, 33, -24, 40, -5]]) line(g, [[q[0], q[1], 8], [q[2], q[3], 13], [q[4], q[5], 7]], PAPER);
        g.save(); g.translate(-172, -11); g.rotate(-0.2); g.fillStyle = INK; g.fillRect(-9, -35, 9, 71); g.fillRect(5, -36, 5, 72); g.restore();
        g.save(); g.translate(-55, -12); g.rotate(0.05); print(g, 'feed Kevin', 0, 0, 36, INK, 'Hand'); g.restore();
        at(g, 40, 44, 0.06, 1, () => { form('-22,-11! 22,-12! 23,9! -21,11!', { w: [2, 4], seed: 20990 }).draw(g, PAPER, INK); for (const [x, y] of [[-5, -4], [4, -5], [-4, 4], [5, 3]]) dot(g, x, y, 1.6, 1.6, INK); });
        const u = (t * 0.05) % 1, x = lerp(-150, 50, u), y = -78 + 38 * smooth(0.45, 1, u); at(g, x, y, 0.1 + 0.5 * smooth(0.45, 1, u), 1.3, () => { for (let i = 0; i < 3; i++) line(g, [[-7 + i * 7, 4, 2], [-8 + i * 7 + Math.sin(t * 14 + i * 2) * 2, 11, 1]], INK); dot(g, 9, 0, 5, 5, INK); g.fillStyle = INK; g.beginPath(); g.ellipse(0, 2, 13.5, 13, 0, Math.PI, TAU); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.ellipse(0, 1, 11, 10.6, 0, Math.PI, TAU); g.fillStyle = tint(BUGS, PAPER, C.hot); g.fill(); dot(g, -5, -4, 2.4, 2.4, INK); dot(g, 3, -6, 2.2, 2.2, INK); dot(g, 5, -1.6, 1.6, 1.6, INK); });
      },
    });
    if (Z.held && onPage(p, Z.held[2])) { const [l, inside, lit] = Z.held; loupe(g, t, s, p, l, inside, lit); }
    g.restore();
  }

  /* ================================================================ GARDEN */
  function buildGarden() {
    seed(23000); W = { sprites: [] };
    L.day = Stage.layer((g, v) => paintLeaves(g, v, 0)); L.night = Stage.layer((g, v) => paintLeaves(g, v, 1));
    W.tear = blot(F.star(16, 74, 112, 23), { rough: 1 });
    // the vegetable patch. she labels everything
    const bit = (draw, box, o) => { const q = F.sprite(draw, box, o); W.sprites.push(q); return q; };
    W.label = bit((g) => { seed(23400); brush('0,2,7 1,34,6', { rough: 0.5 }).fill(g, C.ink); brush('0,0,3 1,33,2', { rough: 0.5 }).fill(g, C.pale); form('-30,-21! 31,-23! 32,3! -29,5!', { w: [2, 4.6], rough: 0.7 }).draw(g, C.pale, C.ink); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = '18px Display'; g.fillText('KEVIN', 1, -2); }, [-38, -30, 40, 38], { still: true });
    W.shoe = bit((g) => {                                              // a leg, the wrong way up
      seed(23450); brush('-4,50,20 0,24,20 0,4,18', { rough: 0.6 }).fill(g, C.ink); brush('-4,50,13 0,24,13 0,4,12', { rough: 0.5 }).fill(g, C.pale); for (const y of [20, 33, 46]) brush(`-9,${y},4 0,${y + 2},5 9,${y},4`, { rough: 0.4 }).fill(g, C.ink);
      const f = form('-13,9! -17,-10 -9,-20 12,-21 33,-17 41,-8 38,1! 20,3 9,11!', { w: [2.2, 5.4], rough: 0.5 }); f.draw(g, C.hot, C.ink);
      f.within(g, () => { g.fillStyle = C.pale; g.fillRect(-30, -30, 90, 17); g.fillStyle = C.ink; g.fillRect(-30, -14, 90, 3); blot('50,-12! 34,-10 26,20! 50,20!').fill(g, C.ink); for (let x = -12; x < 40; x += 8) g.fillRect(x, -26, 2.4, 8); }); for (const x of [4, 12, 20]) brush(`${x},-9,2.4 ${x + 5},0,2.4`, { rough: 0.2 }).fill(g, C.pale);
    }, [-26, -30, 48, 58], { still: true });
  }
  /* a big jungle leaf from its stalk at 0,0, pointing up, with slits like a monstera */
  function frond(g, x, y, rot, s, fill, vein) {
    at(g, x, y, rot, s, () => {
      blot('0,0! -20,-22 -60,-30! -40,-44 -74,-66! -50,-76 -74,-104! -44,-108 -54,-142! -24,-138 0,-186! 24,-138 54,-142! 44,-108 74,-104! 50,-76 74,-66! 40,-44 60,-30! 20,-22', { rough: 1.4 }).fill(g, fill);
      if (vein) all(['0,0,5 0,-90,3 0,-170,.6', '0,-24,.6 -26,-40,3 -46,-46,.5', '0,-56,.6 -30,-78,3 -54,-84,.5', '0,-88,.6 -24,-114,3 -40,-126,.5', '0,-24,.6 26,-40,3 46,-46,.5', '0,-56,.6 30,-78,3 54,-84,.5', '0,-88,.6 24,-114,3 40,-126,.5'], brush, { rough: 0.8 }).fill(g, vein);
    });
  }
  function paintLeaves(g, v, night) {
    seed(23100 + night * 50); const k = C.ink, vein = night ? C.deep : 0;
    for (const d of [-1, 1]) {
      frond(g, d * 420, -40, d * 0.5, 1.5, k, vein); frond(g, d * 300, -330, d * 1.9, 1.1, k, vein);
      frond(g, d * 460, -200, d * -0.7, 1.6, k); frond(g, d * 330, 50, d * 0.9, 1.4, k); frond(g, d * 180, -430, d * 2.6, 1, k);
    }
    g.fillStyle = C.ink; g.fillRect(-500, 0, 1000, v.b + 20);
  }
  function sky(g, t, night) {
    g.fillStyle = night ? C.ink : C.deep; g.fillRect(-520, -560, 1040, 580);
    const n = 16, w = night ? 0.085 : 0.1; g.beginPath();                // the glory behind her turns, once in four minutes
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU + t * (night ? -0.06 : 0.025); g.moveTo(0, -190); for (let j = 1; j <= 4; j++) { const r = j * 175, q = a - w + noise1(i * 7 + j, 3) * 0.02; g.lineTo(Math.cos(q) * r, -190 + Math.sin(q) * r); } for (let j = 4; j >= 1; j--) { const r = j * 175, q = a + w + noise1(i * 7 + j, 8) * 0.02; g.lineTo(Math.cos(q) * r, -190 + Math.sin(q) * r); } }
    g.fillStyle = night ? C.hot : C.pale; g.fill();
    lay(g, night ? L.night : L.day);
  }
  function world(g, t, s) {
    klass = false;
    const e = s.enraged, k = smooth(0.4, 0.64, e);
    if (e > 0 || s.hp < 0.7) { if (L.night.dirty) L.night.paint(); else if (M.late.length) M.late.shift().bake(); }         // phase two is painted a piece at a time, in a quiet moment before it is needed
    if (k < 1) sky(g, t, 0);
    if (k >= 1) sky(g, t, 1); else if (k > 0) { g.save(); g.translate(0, -190); W.tear.clip(g, (x, y, o) => { o[0] = x * k * 6.4; o[1] = y * k * 6.4; }); g.translate(0, 190); sky(g, t, 1); g.restore(); }
    // pollen, or spores
    const v = Stage.view, w = Math.min(400, v.r + 20); g.fillStyle = e > 0.5 ? C.accent : C.pale; g.beginPath();
    for (let i = 0; i < 22; i++) { const x = ((hash(i * 7) * w + Math.sin(t * 0.5 + i) * 22 + t * 9 + w) % (w * 2) + w * 2) % (w * 2) - w, y = -((t * (10 + 7 * (hash(i) + 1)) + i * 61) % 400), r = 2 + 1.4 * hash(i * 3); g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
    g.fill();
  }

  /* ================================================================ MOTHER NATURE
     Head space: 0,0 is the middle of her face; the head hangs at scene 0,-188.
     A pose is plain numbers, so any two moods blend.
       head    x y turn size          open  lids [l, r], joy turns them into laughing arcs, wince squeezes them shut, ang + is angry, iris share, lead looks elsewhere
       brow    [up, slant] of each caterpillar      smile  w half width, up corners, open, skew      shade 0..1 how far the shade of the leaves has come down over her eyes. it is green, and it ends above her cheeks: nothing dark comes near her mouth
       fold    petals: 0 spread, .5 straight at you, 1 shut over the face      flare blown back      droop hanging      shed how many have come off
       spots   how far the eyes in her wings are open      wing lifts them
       arm     elbow, hand, tip: lean of the watering can, wet: how much comes out of it
       scythe  what is inside the left glove: [elbow x, y, point x, y], mirrored. up 0 the glove is on the page .. 1 the blade is up
       bees    0 a halo .. 1 a swarm      note   what the hamster does: [alarm, writing, applause]      sink */
  const HEAD = [0, -188];
  const FOLDED = [262, 90, 236, 150], COCKED = [184, -304, 126, -152], RAISED = [186, -270, 150, -440], CHARGE = [186, -170, 100, -34], FLUNG = [182, -196, 164, -350];
  const MOM = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, open: [0.58, 0.58], joy: 0, wince: 0, ang: 0, iris: 1, lead: [0, 0, 0], brow: [[0, 0], [0, 0]], shade: 0,
      smile: { w: 46, up: 15, open: 9, skew: 0 }, fold: 0, flare: 0, droop: 0, shed: 0, wing: 0, spots: 0.7,
      arm: [240, -160], hand: [172, -112], tip: 0, wet: 0, scythe: FOLDED, up: 0, over: 0, bees: 0, note: [0, 1, 0], grip: 0, sink: 0, stare: 0, closed: 0, cross: 0, bead: 0,
    },
    /* idle: a long look. a drink for Kevin. a bee that thinks it is funny */
    stare: { stare: 1 },
    water: (mt, t) => ({ x: -4, y: 4, turn: 0.1, open: [0.5, 0.56], lead: [0.5, 1, 1], brow: [[5, -0.2], [9, -0.3]], smile: { w: 42, up: 17, open: 5, skew: 0.3 }, arm: [246, -186], hand: [186 + Math.sin(mt * 5) * 4, -132], tip: track(mt, [[0.1, 0.16], [0.45, -0.56], [1.7, -0.5], [2, 0]]), wet: track(mt, [[0.35, 0], [0.5, 1], [1.55, 1], [1.8, 0]]) }),
    bee: (mt, t) => { const k = smooth(1.35, 1.6, mt), a = mt * 4.4; return { turn: 0.05 * Math.cos(a) * (1 - k), y: -3, open: [lerp(1, 0.5, k), lerp(1, 0.5, k)], lead: [Math.cos(a), -0.55 + 0.4 * Math.sin(a), 1 - k], brow: [[11, -0.2], [11, -0.2]], smile: { w: lerp(24, 50, k), up: lerp(3, 18, k), open: lerp(2, 11, k), skew: 0 }, bees: 0.12 }; },
    /* waters you. pityingly */
    smug: (mt, t) => ({
      turn: 0.13, x: -8, y: 2 + Math.abs(Math.sin(t * 5)) * -3, open: [0, 0], joy: 1, brow: [[6, -0.1], [10, -0.2]], smile: { w: 48, up: 19, open: 17 + Math.abs(Math.sin(t * 5)) * 4, skew: 0.2 },
      arm: [246, -190], hand: [168, -164 + Math.sin(t * 2) * 4], tip: -0.62 + Math.sin(t * 2) * 0.05, wet: 1, stare: 0, note: [0, 0, 0.8],
    }),
    /* waters herself. it helps */
    think: (mt, t) => ({
      turn: -0.1, y: 6, open: [0.86, 0.6], lead: [0.35, -0.95, 0.9], brow: [[13, -0.3], [-2, 0.35]], smile: { w: 22, up: 1, open: 3, skew: 0.9 }, arm: [252, -214], hand: [138 + Math.sin(t * 1.6) * 5, -300], tip: -0.5 + Math.sin(t * 1.6) * 0.06, wet: 0.8, stare: 0,
    }),
    rattled: (mt, t) => ({
      y: -10, turn: Math.sin(t * 30) * 0.008, open: [1.2, 1.2], iris: 0.55, brow: [[17, -0.5], [17, -0.5]], smile: { w: 30, up: -5, open: 11 + Math.sin(t * 26) * 2, skew: 0 }, flare: 1, spots: 1.1,
      arm: [246, -180], hand: [186 + Math.sin(t * 34) * 3, -146], tip: 0.35 + Math.sin(t * 28) * 0.12, bees: 0.8, stare: 0, note: [1, 0, 0], grip: 1,
    }),
    /* ow. and then she is fine. everything is fine. mommy just needs a minute */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.6, 1.3, mt) * 0.4, w = mt > 0.3 && !Stage.calm ? 1 : 0, tic = w * (Math.sin(t * 27) > 0.2 ? 1 : 0), ow = mt < 0.26 + 0.1 * b || s.hurt > 0.62;
      return {
        x: -8 - 10 * b * k, y: -6, turn: -0.1 - 0.14 * b * k, size: 1.02 + 0.06 * b, wince: ow ? 1 : 0, open: [1.3, 0.34 - 0.22 * tic], ang: 0.3, iris: 0.42, lead: [0.15, 0.1, 1], brow: ow ? [[-7, 0.9], [-7, 0.9]] : [[22 + 6 * b, 0.6], [-6 + 5 * tic, 0.5]], smile: ow ? { w: 47 + 5 * b, up: -13 - 6 * b, open: 25 + 11 * b, skew: -0.6 * b } : { w: 58 + 8 * b, up: 19 + 5 * b, open: 21 + 3 * b, skew: -0.7 * b + 0.12 * tic }, flare: 0.4 + 0.7 * b, shed: (1 + 4 * b) * Math.min(1, mt * 4), spots: 1.2,
        arm: [250, -150], hand: [200, -120], tip: 0.55 + 0.1 * Math.sin(t * 29) * w, bees: 1.2, stare: 0, note: [1, 0, 0], grip: 1,
      };
    },
    /* we do not hit in this house */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.5], [0.3, 0.42]]), w = Math.exp(-Math.max(0, mt - 0.06) * 8); return { x: 28 * j, y: 14 * j - 4, turn: 0.22 * j - 0.02, size: 1.04, open: [1.24, 1.06], iris: 0.86, cross: smooth(0.05, 0.17, mt), brow: [[18, -0.5], [4, 0.5]], smile: { w: 21, up: -5, open: 2, skew: 0.4 }, flare: 0.2 + 0.8 * w, fold: 0.06, shed: 2 * smooth(0.05, 0.75, mt), spots: 1.2, arm: [250, -132], hand: [190, -104 - 26 * w], tip: track(mt, [[0.05, 0.1], [0.3, 0.72], [0.46, 0.58]]), bees: 0.5 * w, note: [1, 0, 0], grip: 1 }; },
    /* perennial, not stupid */
    dread: (mt, t) => ({
      y: 4, size: 1.04, turn: Math.sin(t * 34) * 0.01, open: [1.25, 1.25], iris: 0.5, brow: [[17, -0.6], [17, -0.6]], smile: { w: 24, up: -4, open: 3, skew: 0 }, fold: track(mt, [[0, 0.2], [0.13, 0.84, true]]), closed: 1, spots: 1.2,
      arm: [250, -120], hand: [206, -78], tip: 0.1, bees: 0.3, stare: 0, note: [1, 0, 0], grip: 1,
    }),
    /* nothing about her smile changes. everything else does */
    windup: (mt, t) => {
      const k = smooth(0, 0.7, mt);
      return {
        y: 14, size: 1.08, turn: Math.sin(t * 40) * 0.004 * k, open: [1.08, 1.08], iris: 0.5, ang: 0.5, brow: [[-6, 0.5], [-6, 0.5]], shade: 1, smile: { w: 50, up: 17, open: 9, skew: 0 }, fold: 0.26, spots: 1, wing: 0.05,
        arm: [246, -170], hand: [188 + Math.sin(t * 38) * 1.6 * k, -112], tip: 0.42 * k, scythe: [COCKED[0], COCKED[1], COCKED[2] + Math.sin(t * 43) * 2 * k, COCKED[3] + Math.sin(t * 37) * 2 * k], up: 1, bees: 0.6, stare: 0, note: [0.6, 1, 0], grip: 1,
      };
    },
    /* the mantis part. POUR in the attack table is when the can goes over */
    attack: (mt) => ({
      y: track(mt, [[0, 12], [0.26, -26], [0.36, 34, 1], [1.2, 2]]), size: track(mt, [[0, 1.08], [0.26, 0.96], [0.36, 1.2, 1], [1.2, 1]]), open: [1.2, 1.2], iris: 0.42, ang: 0.6, brow: [[8, 0.4], [8, 0.4]], shade: track(mt, [[0.5, 1], [1.1, 0]]), spots: 1, fold: track(mt, [[0, 0.26], [0.26, -0.02], [0.36, 0.2, 1], [1.2, 0]]), flare: track(mt, [[0, 0], [0.26, 1], [1.2, 0]]),
      smile: { w: track(mt, [[0, 50], [0.26, 54], [0.36, 62, 1], [1.2, 48]]), up: 15, open: track(mt, [[0, 9], [0.26, 30], [0.36, 66, 1], [0.8, 52], [1.2, 14]]), skew: 0 },
      arm: track(mt, [[0, [246, -170]], [0.26, [250, -290]], [0.36, [214, -190], 1], [0.85, [214, -190]], [1.2, [240, -160]]]), hand: track(mt, [[0, [188, -112]], [0.26, [206, -318]], [0.36, [112, -96], 1], [0.85, [116, -102]], [1.2, [172, -112]]]), tip: track(mt, [[0, 0.42], [0.26, 0.9], [0.36, -1.9, 1], [0.85, -1.7], [1.2, 0]]), wet: 0,
      scythe: track(mt, [[0, COCKED], [0.24, RAISED], [0.35, CHARGE, 1], [0.8, CHARGE], [1.1, RAISED]]), up: track(mt, [[0.82, 1], [1.2, 0]]), over: mt > 0.3 && mt < 0.95 ? 1 : 0, bees: 1, stare: 0, note: [0.8, 0, 0], grip: 1,
    }),
    roar: (mt, t) => ({
      y: -16 + Math.sin(t * 40) * 2, size: 1.06, turn: Math.sin(t * 2.6) * 0.05, open: [1.25, 1.25], iris: 0.34, ang: 0.6, brow: [[11, 0.35], [11, 0.35]], smile: { w: 62, up: 24, open: 74 + Math.sin(t * 24) * 4, skew: 0 }, flare: 0.8, spots: 1.1, wing: track(mt, [[0, -0.76], [0.5, -0.76], [0.72, 0.16, 1], [1.1, 0.08]]),
      arm: [246, -230], hand: [196, -226], tip: 0.3 + Math.sin(t * 9) * 0.1, scythe: FLUNG, up: 1, bees: 1, stare: 0, note: [1, 0, 0], grip: 1,
    }),
    /* he loves me. he loves me not. he loves me. oh */
    dying: (mt, t) => {
      const k = smooth(0.5, 1.15, mt), shock = 1 - smooth(0.08, 0.2, mt), low = smooth(1.5, 3.4, mt);
      return {
        x: 34 * k, turn: track(mt, [[0, 0], [0.45, -0.1], [1.05, 0.86], [1.2, 0.74], [1.4, 0.8]]), y: -10 * shock + 44 * k, open: [lerp(0.95, 0.42, k), lerp(1.1, 0.62, k)], ang: -0.8, iris: 0.85, lead: [track(mt, [[0.2, 0.2], [0.35, -0.8], [0.55, 0.8], [0.75, -0.6], [0.95, 0.2]]), -0.4, 0.9 * (1 - shock)], brow: [[14, -0.7], [14, -0.7]], smile: { w: 26, up: -6 + 2 * Math.sin(t * 5), open: 4, skew: 0.2 }, droop: k, shed: Math.max(0, (mt - 0.14) * 11.5), spots: 0.5 - 0.5 * k, wing: -0.12 * k,
        arm: [250, -120 + 60 * k], hand: [186, -90 + 50 * k], tip: 0.9 * k, wet: mt < 1.6 ? 0.3 : 0, bees: 0.5, note: [0, 0, 1], sink: 205 * low * low, stare: 0,
      };
    },
  };
  const MOM_PART = {
    x: 'head', y: 'head', turn: 'head', size: 'head', open: 'eyes', joy: 'eyes', wince: 'cut', ang: 'eyes', iris: 'eyes', lead: 'eyes', cross: 'eyes', brow: 'face', smile: 'face', fold: 'loose', wing: 'body', shed: 'cut', arm: 'elbow', hand: 'hand', tip: 'wrist', scythe: 'elbow', over: 'cut', closed: 'cut', stare: 'slow',
  };
  /* s.load, Mother Nature: a look, a smile with nothing behind it, and in the end she hugs her watering can */
  function momWorry(p, n, t) {
    if (n < 0.02) return p; const [b, c, peek] = near(n, glance(t, smooth(0.34, 0.62, n))), m = p.smile, j = Stage.calm ? 0 : c * Math.sin(t * 35) * 1.3;
    return { ...p, x: lerp(p.x, -20, c), y: lerp(p.y, -14, c) + 4 * peek * (1 - c), turn: lerp(p.turn, -0.13, c), size: p.size * (1 - 0.04 * c), joy: p.joy * (1 - Math.max(b, peek)), open: p.open.map((o) => lerp(lerp(o, 0.8, peek), 1.16, Math.max(b * 0.6, c))), iris: p.iris * (1 - 0.45 * Math.max(b * 0.5, c)), lead: F.mix(p.lead, [0.1, 1, 1], peek), brow: p.brow.map((q) => [lerp(q[0], 15, b), lerp(q[1], -0.5, b)]),
      smile: { w: lerp(m.w, 42, b), up: lerp(m.up, 8 - 8 * c, b), open: lerp(m.open, 11 + 2 * c, b), skew: m.skew * (1 - b) }, arm: F.mix(p.arm, [222, -60], c), hand: F.mix(p.hand, [104 + j, -84], c), tip: lerp(p.tip, 0.1, c), wet: p.wet * (1 - b), fold: Math.max(p.fold, 0.24 * c), spots: Math.max(p.spots, 1.1 * c), bees: Math.max(p.bees, 0.6 * c), note: F.mix(p.note, [1, 0, 0], c), grip: Math.max(p.grip, 0.3 * b + 0.7 * c), stare: p.stare * (1 - b), bead: b };
  }
  const SHED = [4, 9, 1, 7, 11, 3, 6, 0, 8, 2, 10, 5];                 // the order the petals let go in: he loves me, he loves me not

  function buildMom() {
    seed(25000); M = { look: F.gaze(300), sprites: [], lag: late(11, 0.3), lagX: late(11, 0.32), spin: 0, last: 0, bare: [] }; M.move = mover(MOM.idle, MOM, MOM_PART, TEMPO); M.pose = player(M.move, momWorry, { stare: 2.8, water: 2.2, bee: 2 }, 2.5);
    const spr = (draw, box, o) => { const s = F.sprite(draw, box, o); M.sprites.push(s); return s; };
    // ---- petals, base at 0,0, pointing up. three of them, because the light comes from the upper left
    const petal = '-15,6! -30,-24 -47,-66 -41,-104 -12,-122! 2,-110! 16,-123 42,-102 48,-64 32,-22 16,6!';
    M.petal = [0, 1, 2].map((k) => spr((g) => {
      seed(25100 + k * 40); const f = form(petal, { w: [2.6, 7], shade: 0.8, rough: 1 }); f.draw(g, C.hot, C.ink);
      f.within(g, () => {
        blot('-30,10! -26,-14 -14,-34! -10,-22 -3,-52! 4,-24 12,-40! 16,-20 30,-12! 30,10!', { rough: 1.2 }).fill(g, C.ink);
        if (k) blot(k === 1 ? '60,-120! 26,-104 34,-66 20,-30 12,10! 60,10!' : '60,-130! -4,-112 12,-74 -4,-34 -10,10! 60,10!', { rough: 1.4 }).fill(g, C.ink);
        if (k) feather(k === 1 ? '24,-108 34,-66 20,-28' : '0,-112 12,-74 -4,-34', { n: 9, len: [9, 26], w: 6, dir: Math.PI + 0.35 }).fill(g, C.ink);
        if (k < 2) all(['-20,-46,.6 -28,-72,3.4 -22,-98,.6', '-9,-60,.5 -13,-82,2.6 -9,-104,.5'], brush, { rough: 0.6 }).fill(g, C.pale);
        all(k < 2 ? ['4,-52,2.4 7,-76,2 6,-98,.5', '16,-40,2 24,-62,2 26,-86,.5'] : ['-14,-52,2 -18,-76,2 -16,-94,.5'], brush, { rough: 0.6 }).fill(g, C.ink);
      });
    }, [-58, -134, 58, 16]));
    M.sepal = spr((g) => {
      seed(25260); const f = form('-20,0! -34,-50 -22,-106 0,-160! 22,-106 34,-50 20,0!', { w: [3, 7], shade: 0.8, rough: 1 }); f.draw(g, C.deep, C.ink);
      f.within(g, () => { blot('2,-170! 4,-80 0,10! 50,10! 50,-170!', { rough: 1 }).fill(g, C.ink); all(['-3,-20,4 -4,-80,3 -1,-146,.6', '-6,-50,.6 -18,-66,3 -24,-84,.5', '-6,-84,.6 -14,-98,2.6 -18,-112,.5'], brush, { rough: 0.6 }).fill(g, C.accent); });
    }, [-44, -172, 44, 14]);
    // ---- the collar of little white petals. look again: they are molars
    M.teeth = spr((g) => {
      seed(25300);
      for (let i = 0; i < 22; i++) at(g, 0, 0, (i + 0.5) / 22 * TAU, 1, () => { const f = form('-10,-88! -15,-108 -11,-122 0,-119 11,-122 15,-108 10,-88!', { w: [2, 4.4], shade: 0.8 }); f.draw(g, C.pale, C.ink); f.within(g, () => { if (Math.cos((i + 0.5) / 22 * TAU + 0.9) < 0.1) blot('2,-130! 4,-106 0,-84! 30,-84! 30,-130!').fill(g, C.ink); }); });
    }, [-134, -134, 134, 134]);
    // ---- phase two: the same petals, once they stop pretending. fly trap, lashes and all
    M.jaw = [0, 1].map((k) => spr((g) => {
      seed(25340 + k * 60);
      for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const u = i / 5, x = d * (34 + 9 * Math.sin(u * 3)) * (1 - u * u * 0.75), y = -34 - u * 112; form(`${x - d * 9},${y + 9}! ${x + d * (24 - u * 8)},${y - 17 - u * 12}! ${x - d * 5},${y - 10}!`, { w: [1.6, 3.4], rough: 0.5 }).draw(g, C.accent, C.ink); }
      const f = form('-22,8! -42,-30 -44,-76 -28,-122 0,-176! 28,-122 44,-76 42,-30 22,8!', { w: [3.4, 8], shade: 0.8, rough: 1 }); f.draw(g, C.hot, C.ink);
      f.within(g, () => { blot(k ? '-60,20! -20,-10 -12,-60 2,-110 0,-190! 60,-190! 60,20!' : '-60,20! -28,0 -6,-24 10,-60 14,-110 0,-190! 60,-190! 60,20!', { rough: 1.6 }).fill(g, C.ink); feather(k ? '-20,-6 -12,-60 2,-112 2,-150' : '-8,-20 10,-60 14,-110 6,-150', { n: 12, len: [9, 24], w: 6, dir: Math.PI + 0.3 }).fill(g, C.ink); all(['-32,-46,.6 -36,-80,3.4 -22,-122,.6', '-22,-30,.5 -26,-64,3 -18,-98,.5'], brush, { rough: 0.6 }).fill(g, C.pale); });
    }, [-78, -190, 78, 22]));
    M.fangs = [[14, 168, 118, 30], [14, 174, 86, 40]].map(([n, r, tip, wd], j) => spr((g) => {
      seed(25460 + j * 50); const Q = rnd(31 + j);
      if (!j) { dot(g, 0, 0, r + 17, r + 17, C.ink); dot(g, 0, 0, r + 11, r + 11, C.hot); const gum = []; for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, q = r - 5 + (i % 2 ? 8 : -5); gum.push(`${Math.cos(a) * q},${Math.sin(a) * q}`); } blot(gum.join(' '), { rough: 1.2 }).fill(g, C.ink); }
      for (let i = 0; i < n; i++) at(g, 0, 0, (i + 0.5) / n * TAU, 1, () => { const l = tip + Q.range(-10, 12), b = wd * Q.range(0.4, 0.56), h = b * Q.range(-0.5, 0.5), f = form(`${-b},${-r}! ${-b * 0.45 + h * 0.4},${-lerp(r, l, 0.55)} ${h},${-l}! ${b * 0.5 + h * 0.4},${-lerp(r, l, 0.5)} ${b},${-r}!`, { w: [1.8, 4.6], shade: 0.8, rough: 0.6 }); f.draw(g, C.pale, C.ink); f.within(g, () => blot(`${b * 0.15},${-r - 9}! ${h * 0.6},${-l}! ${b + 9},${-l}! ${b + 9},${-r - 9}!`).fill(g, C.ink)); });
    }, [-190, -190, 190, 190]));
    // ---- face
    M.face = form('0,-99 -52,-88 -91,-46 -101,4 -88,54 -50,90 0,101 50,90 88,54 101,4 91,-46 52,-88', { w: [3, 6], shade: 0.8, rough: 0.7 });
    M.moon = blot('62,-110! 74,-60 66,-34 84,4 70,40 40,72 -10,92 -50,110! 260,120! 260,-110!', { rough: 1 });
    M.moonFe = feather('72,-70 68,-34 84,4 68,42 38,74 0,90', { n: 26, len: [8, 24], w: 6, dir: Math.PI + 0.55 });
    M.shade = blot('-120,-130! 120,-130! 120,-2! 96,9! 82,-8! 63,13! 45,4! 27,15! 14,-10! 1,9! -12,-10! -27,14! -45,4! -64,12! -82,-9! -97,8! -120,-3!', { rough: 1 });
    // a sensible bob, parted in the middle, in leaf
    const bob = '2,-104! -40,-112 -86,-92 -114,-46 -118,8 -100,62! -98,16 -84,-28 -56,-62 -22,-80 2,-84!';
    M.bob = both(bob).map((q) => form(q, { w: [2.6, 6], shade: 0.8, rough: 0.9 }));
    M.bobLn = [all(['-4,-96,1 -54,-88,4 -92,-44,4 -106,20,.8', '-46,-88,.5 -52,-78,2.6 -60,-64,.5', '-76,-68,.5 -76,-54,2.8 -80,-38,.5', '-96,-38,.5 -92,-22,2.6 -94,-6,.5'], brush, { rough: 0.6 }), brush(mirror('-4,-96,1 -54,-88,4 -92,-44,4 -106,20,.8'), { rough: 0.6 })];
    M.bobSh = blot('6,-120! 40,-92 78,-66 92,-20 96,70! 150,70! 140,-120!', { rough: 1 });
    M.nose = merge(brush('-10,16,.6 -13,24,2.6 -6,29,3 0,26,1.6 7,29,3 13,23,2.4 9,16,.6', { rough: 0.3 }), brush('6,-16,.4 9,0,2.4 7,10,.5', { rough: 0.3 }));
    // ---- wings: a luna moth in stained glass. drawn once, used twice
    M.wing = spr((g) => {
      seed(25500);
      const low = form('60,-130! 140,-156 230,-150 330,-118 374,-60 352,-8! 326,2 300,34! 306,80 276,116 240,70! 214,34 180,16! 130,0 86,-40 56,-90!', { w: [4, 9], shade: 0.8, rough: 1.2 });
      const top = form('56,-214! 104,-282 176,-326 270,-346 360,-342 424,-306! 416,-262 386,-236! 388,-200 344,-166! 280,-148 190,-146 110,-146 60,-150!', { w: [4, 9], shade: 0.8, rough: 1.2 });
      const vein = (list) => all(list, brush, { rough: 0.8 }).fill(g, C.ink);
      low.draw(g, C.accent, C.ink); low.within(g, () => {
        blot('380,-140! 336,-104 340,-58 318,-20! 296,-8 280,30! 284,66 268,90! 244,50 214,16! 180,0 120,-20 60,-70! 40,40! 200,140! 420,120!', { rough: 1.4 }).fill(g, C.ink);
        blot('352,-86! 366,-50 344,-16! 336,-26 346,-54!', { rough: 1 }).fill(g, C.hot); blot('300,40! 298,78 276,104! 278,78 284,48!', { rough: 1 }).fill(g, C.hot);
        blot('40,-170! 214,-160 196,-112 218,-84 188,-52 206,20! 40,20!', { rough: 1.6 }).fill(g, C.ink); feather('210,-160 196,-112 218,-84 188,-52 200,10', { n: 20, len: [14, 50], w: 11, dir: 0.1 }).fill(g, C.ink); blot('400,-140! 316,-128 306,-96 324,-64 300,-20! 270,-6 262,30 270,70 262,110! 420,130!', { rough: 1.6 }).fill(g, C.ink); blot('354,-90! 368,-50 344,-14! 330,-26 340,-54!', { rough: 1 }).fill(g, C.hot); blot('302,36! 300,78 274,106! 276,78 282,46!', { rough: 1 }).fill(g, C.hot);
        vein(['160,-116,5 250,-128,3 330,-116,.8', '160,-80,5 230,-66,3 320,-60,.8', '160,-40,5 200,-20,3 230,20,.8', '180,-118,1 196,-96,3 194,-74,1', '246,-126,1 262,-98,3 256,-66,1']);
      });
      top.draw(g, C.accent, C.ink); top.within(g, () => {
        blot('150,-360! 190,-306 280,-322 356,-314 390,-292! 380,-262 352,-240! 350,-208 322,-186! 250,-170 180,-162 60,-160! 60,-130! 440,-130! 460,-380!', { rough: 1.4 }).fill(g, C.ink);
        blot('212,-332! 290,-338 356,-332! 404,-304! 392,-300 350,-318 290,-324 220,-318!', { rough: 1 }).fill(g, C.hot); blot('394,-262! 368,-236 374,-200 342,-176! 348,-196 358,-216 356,-240!', { rough: 1 }).fill(g, C.hot);
        blot('40,-340! 192,-330 168,-280 204,-244 174,-206 196,-140! 40,-130!', { rough: 1.6 }).fill(g, C.ink); feather('186,-320 168,-280 204,-244 174,-206 192,-150', { n: 20, len: [14, 50], w: 11, dir: 0 }).fill(g, C.ink); blot('440,-300! 372,-284 352,-262 336,-238! 334,-212 310,-196! 250,-182 190,-172! 190,-140! 440,-140!', { rough: 1.6 }).fill(g, C.ink); blot('396,-258! 370,-232 376,-198 342,-172! 344,-194 356,-214 352,-238!', { rough: 1 }).fill(g, C.hot); blot('170,-360! 210,-300 300,-312 380,-292! 440,-300! 440,-380!', { rough: 1.4 }).fill(g, C.ink); blot('214,-334! 290,-339 356,-333! 406,-303! 392,-298 350,-316 290,-322 222,-318!', { rough: 1 }).fill(g, C.hot);
        vein(['150,-262,5 210,-300,3 270,-322,.8', '160,-224,6 260,-268,3.4 370,-290,.8', '160,-190,6 270,-206,3 350,-224,.8', '236,-300,1 252,-272,3 244,-240,1', '300,-316,1 312,-290,3 304,-262,1', '230,-232,1 246,-214,3 238,-194,1', '300,-262,1 318,-238,3 308,-214,1']);
      });
    }, [40, -368, 444, 134]);
    // the same wings with the lights off
    M.wingN = spr((g) => {
      seed(25600);
      const low = form('60,-130! 140,-156 230,-150 330,-118 374,-60 352,-8! 326,2 300,34! 306,80 276,116 240,70! 214,34 180,16! 130,0 86,-40 56,-90!', { w: [4, 9], shade: 0.8, rough: 1.2 }), top = form('56,-214! 104,-282 176,-326 270,-346 360,-342 424,-306! 416,-262 386,-236! 388,-200 344,-166! 280,-148 190,-146 110,-146 60,-150!', { w: [4, 9], shade: 0.8, rough: 1.2 });
      for (const [f, l] of [[low, ['150,-150! 260,-146 340,-104 356,-60 338,-20! 320,-50 250,-60 170,-60! 200,-110!', '180,-44! 250,-44 318,-24! 292,10 294,70 276,96! 240,40 210,16!']], [top, ['170,-316! 270,-334 360,-328 404,-300! 330,-276 250,-262 170,-220! 200,-270!', '180,-206! 270,-246 390,-280! 372,-240 366,-206 336,-178! 270,-166 200,-164!']]]) {
        f.draw(g, C.ink, C.deep); f.within(g, () => { l.forEach((q) => blot(q, { rough: 1.4 }).fill(g, C.deep)); all(['150,-262,5 210,-300,3 270,-322,.8', '160,-224,6 260,-268,3.4 370,-290,.8', '160,-190,6 270,-206,3 350,-224,.8', '236,-300,1 252,-272,3 244,-240,1', '300,-316,1 312,-290,3 304,-262,1', '230,-232,1 246,-214,3 238,-194,1', '300,-262,1 318,-238,3 308,-214,1', '160,-116,5 250,-128,3 330,-116,.8', '160,-80,5 230,-66,3 320,-60,.8', '180,-118,1 196,-96,3 194,-74,1', '246,-126,1 262,-98,3 256,-66,1', '200,-20,3 260,0,3 290,40,.8'], brush, { rough: 0.8 }).fill(g, C.ink); });
      }
    }, [40, -368, 444, 134]);
    M.antler = both('-16,-78! -30,-104 -62,-122 -104,-130! -100,-146 -112,-168! -92,-152 -90,-134! -124,-138 -160,-156 -186,-190! -190,-166 -176,-146! -206,-150 -232,-172! -218,-144 -186,-128 -140,-118 -96,-112 -62,-98 -40,-74!').map((q) => form(q, { w: [2.4, 6.5], shade: 0.8, rough: 0.8 }));
    M.antlerSh = all(both('-30,-88! -60,-108 -110,-118 -160,-130 -200,-146! -186,-118 -90,-100 -40,-66!'), blot, { rough: 1 });
    // ---- the can. origin in the grip of its handle
    M.can = spr((g) => {
      seed(25700); g.save(); g.translate(0, 52);
      brush('-40,20,24 -74,-4,19 -99,-41,15', { rough: 0.6 }).fill(g, C.ink); brush('-40,20,15 -74,-4,11 -98,-40,7.5', { rough: 0.5 }).fill(g, C.pale);
      at(g, -102, -45, -0.72, 1.16, () => { form('-6,8! -18,-12! 18,-12! 6,8!', { w: [2.4, 4.5] }).draw(g, C.pale, C.ink); dot(g, 0, -12, 18, 6, C.ink); for (const x of [-10, 0, 10]) dot(g, x, -12, 2, 1.5, C.pale); });
      brush('-45,-26,13 -47,-46,13 -30,-63,12 0,-68,12 30,-63,12 47,-46,13 45,-26,13', { rough: 0.5 }).fill(g, C.ink); brush('-45,-26,6 -47,-46,6 -30,-63,5 0,-68,5 30,-63,5 47,-46,6 45,-26,6', { rough: 0.4 }).fill(g, C.pale);
      // round: the bottom bulges, the rim is a hole you look into, and the words go round it with the tin
      const b = form('-50,-30! 50,-30! 57,34! 38,45 0,50 -38,45 -57,34!', { w: [3, 7], rough: 0.7 }); b.draw(g, C.pale, C.ink); b.within(g, () => { blot('42,-40! 41,0 47,60! 80,60! 80,-40!').fill(g, C.ink); });
      dot(g, 0, -30, 54, 12, C.ink); dot(g, 0, -30.5, 49, 8, C.pale); dot(g, 1, -29.5, 42, 4.8, C.ink);
      g.textAlign = 'center'; for (const [str, y, size, c] of [["WORLD'S", -1, 14.5, C.hot], ['OKAYEST', 18, 15.5, C.hot], ['MOM', 40, 21, C.ink]]) { g.fillStyle = c; g.font = size + 'px Display'; let x = -4 - g.measureText(str).width / 2; for (const q of str) { const w = g.measureText(q).width, m = x + w / 2; at(g, m, y - m * m / 330, -m / 165, 1, () => g.fillText(q, 0, 0)); x += w; } } g.restore();
    }, [-134, -28, 72, 110], { still: true });
    // ---- a gardening glove, half price. fingers are drawn live, this is the rest of it
    const DAISY = (g, x, y, r) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + x; dot(g, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, r * 0.72, C.accent); } dot(g, x, y, r * 0.62, r * 0.62, C.hot); };
    M.daisy = DAISY;
    M.glove = form('-150,-46! -112,-74 -58,-84 -4,-76 42,-54 66,-22 58,10 36,18! 18,10 -2,19 -24,10! -44,20 -66,20 -86,8! -106,18 -150,18!', { w: [3, 8], shade: 1, rough: 0.8 });
    M.gloveSh = blot('70,-30! 40,-34 22,-14 -8,-20 -30,-6 -60,-12 -84,0 -120,-8 -160,0! -160,40! 80,40!', { rough: 1.2 });
    M.gloveFe = feather('44,-34 22,-14 -8,-20 -30,-6 -60,-12 -84,0 -120,-8', { n: 20, len: [7, 18], w: 6, dir: -1.7 });
    [M.tag, M.sale] = [0, 1].map((sale) => spr((g) => {                // at half price from half health on
      seed(25800); const f = form('-30,-14! -20,-22! 32,-22! 32,20! -20,20! -30,12!', { w: [2.2, 5], rough: 0.7 }); f.draw(g, C.pale, C.ink); dot(g, -20, -1, 3.6, 3.6, C.ink); g.fillStyle = sale ? C.ink : C.hot; g.textAlign = 'center'; g.font = (sale ? 12 : 18) + 'px Display'; g.fillText('2.99', sale ? 6 : 9, sale ? -7 : 5);
      if (sale) { brush('-12,-6,1 6,-12,3 25,-15,.8', { rough: 0.4 }).fill(g, C.hot); g.fillStyle = C.hot; g.font = '20px Display'; g.fillText('1.49', 9, 14); } else brush('-10,13,2 8,11,2.4 28,13,1', { rough: 0.4 }).fill(g, C.ink);
    }, [-40, -32, 44, 32], { still: true }));
    M.lobe = form('0,15! -13,6 -15,-10 -4,-22 12,-16 16,2 10,12!', { w: [1.6, 4], shade: 0.8, rough: 0.5 }); M.lobeLn = brush('-6,4,.4 -7,-8,2.4 0,-16,.6', { rough: 0.3 });
    M.ham = buildHamster(25900, { ink: C.ink, pale: C.pale, hot: C.hot });
    M.bee = spr((g) => { seed(25850); const w = form('0,-3! -12,-16 -4,-22 3,-6! 10,-20 16,-13 5,-2!', { w: [1, 2], rough: 0.3 }), b = form('-13,1 -9,-7 2,-9 12,-4 14,2 8,9 -4,9 -11,7', { w: [1.2, 2.4], rough: 0.4 }); w.draw(g, C.pale, C.ink); b.draw(g, C.accent, C.ink); b.within(g, () => { g.fillStyle = C.ink; g.fillRect(-6, -10, 4.4, 22); g.fillRect(2, -10, 4.4, 22); g.fillRect(9, -10, 8, 22); }); dot(g, 12, -1, 1.6, 1.6, C.pale); blot('-13,0! -19,2! -12,4!').fill(g, C.ink); }, [-22, -26, 20, 14]);
  }

  /* what is growing at the edge of the page */
  function patch(g, t, p) {
    for (const [i, x, y] of [[0, 66, 2], [1, 96, 6]]) { const kick = t % 5.2 < 1.1 || p.wet > 0.5 ? Math.sin(t * 17 + i * 2.6) * 0.34 : Math.sin(t * 0.9 + i) * 0.04; at(g, x, y, kick + (i ? 0.16 : -0.1), 0.94, () => { g.translate(0, -46); W.shoe.draw(g); }); }
    at(g, 18, -12, -0.07 + Math.sin(t * 0.8) * 0.02, 1, () => W.label.draw(g));
  }
  /* the look of someone who is not angry, just disappointed. local: outer corner on the left; flip -1 for the viewer's right eye */
  function lidEye(g, x, y, flip, o) {
    const f = flip, open = clamp(o.open, 0, 1.3), O = [-33, 2], I = [26, 8], a = o.ang || 0;
    g.save(); g.translate(x, y); g.scale(f * (o.s || 1), o.s || 1);
    if (o.wince > 0.5) { line(g, [[-37, -17, 1.4], [-8, -5, 9], [25, 2, 10.5, 1], [-3, 9, 8.5], [-34, 19, 1.4]], C.ink); for (const [px, py, an] of [[-33, -16, -2.9], [-22, -11, -2.5]]) line(g, [[px, py, 4], [px + Math.cos(an) * 13, py + Math.sin(an) * 13, 0.5]], C.ink); g.restore(); return; }
    if (o.joy > 0.5) { const z = o.joy; line(g, [[-36, 13, 1.2], [-26, -3 * z, 6.5], [-3, -13 * z, 9.5], [18, -2 * z, 7], [28, 12, 1.2]], C.ink); for (const [px, py, an] of [[-31, 4, -2.7], [-24, -5, -2.3], [-13, -11, -1.95]]) line(g, [[px, py, 4.4], [px + Math.cos(an) * 14, py + Math.sin(an) * 14, 0.5]], C.ink); g.restore(); return; }
    const upper = (k) => g.bezierCurveTo(-22, lerp(8, -32, k) - a * 3, 14, lerp(12, -30, k) + a * 15, I[0], I[1]), lower = () => g.bezierCurveTo(16, 20, -18, 21, O[0], O[1]);
    g.beginPath(); g.moveTo(O[0], O[1]); upper(1.08); lower(); g.closePath(); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = o.lid || C.deep; g.fill();
    if (open > 0.04) {
      g.beginPath(); g.moveTo(O[0], O[1]); upper(open); lower(); g.closePath(); g.save(); g.clip(); g.fillStyle = o.white || C.pale; g.fillRect(-40, -44, 80, 74);
      const x0 = o.cross || 0, r = 14.5 * (o.iris === undefined ? 1 : o.iris), ix = lerp(-3 + o.look.x * 12 * f, 19, x0), iy = lerp(o.look.y * 8 - Math.max(0, open - 1) * 8, 3, x0);
      dot(g, ix, iy, r + 2.4, r + 2.4, C.ink); dot(g, ix, iy, r, r, o.color || C.accent); dot(g, ix, iy, r * 0.36, r * 0.62, C.ink); if (r > 6) dot(g, ix - 5 * f, iy - 5, r * 0.2, r * 0.24, C.pale);
      g.restore();
    }
    line(g, [[O[0] - 12, O[1] - 9, 0.6], [O[0], O[1] + 1, 5], [-14, lerp(6, -18.6, open) - a * 1.6, 7.6], [6, lerp(10, -18, open) + a * 6, 7.2], [I[0] + 3, I[1] + 2, 1.6]], C.ink);
    for (const [px, l, an] of [[-30, 17, -2.55], [-20, 18, -2.15], [-8, 15, -1.8]]) { const yy = lerp(px < -25 ? 3 : 7, px < -25 ? -4 : px < -15 ? -15 : -20, open) - a * 2; line(g, [[px, yy + 2, 5], [px + Math.cos(an) * l * 0.6, yy + Math.sin(an) * l * 0.6 + 1, 2.8], [px + Math.cos(an) * l, yy + Math.sin(an) * l - 2, 0.4]], C.ink); }
    line(g, [[-22, 17, 0.4], [0, 21, 2], [20, 15, 0.4]], C.ink);
    g.restore();
  }
  /* two caterpillars that have been her eyebrows for so long that they get a card at Christmas. b: [up, slant] */
  function crawler(g, x, y, b, flip, t) {
    for (let i = 5; i >= 0; i--) {
      const u = i / 5, px = lerp(-34, 26, u), arch = -11 * Math.sin(u * Math.PI) - 2, hump = Math.sin(t * 2.2 - i * 0.9) * 1.3 * (1 + Math.max(0, b[0]) * 0.1), qx = x + px * flip, qy = y + arch + hump - b[0] + (u - 0.5) * b[1] * 26, r = 7.6 - Math.abs(i - 3) * 0.5;
      line(g, [[qx, qy, 2], [qx + 1, qy + r + 3.4, 1.4]], C.ink); dot(g, qx, qy, r + 2, r + 2, C.ink); dot(g, qx - 0.6, qy - 0.8, r - 0.6, r - 0.6, i % 2 ? C.accent : C.deep); dot(g, qx - 2.4, qy - 3, 1.8, 1.5, C.pale);
      if (i === 0) { dot(g, qx - 3 * flip, qy - 1, 1.5, 2, C.ink); line(g, [[qx - 4 * flip, qy - 7, 1.6], [qx - 8 * flip, qy - 14, 0.8]], C.ink); }
    }
  }
  /* m: w half width, up how high the corners go, open, skew. lips, then far too many teeth, all the same size */
  function smile(g, m, c = {}) {
    const ink = c.ink || C.ink, lp = c.lp || 1, w = m.w, u = m.up, o = Math.max(0, m.open), sk = m.skew * 8, lip = c.lip || C.hot, yl = -u - sk, yr = -u + sk, mid = u * 0.9;
    g.beginPath(); g.moveTo(-w - 5, yl - 3); g.bezierCurveTo(-w * 0.55, mid * 0.62 - 6 * lp, -w * 0.22, mid - 12 * lp, -5, mid - 9 * lp); g.quadraticCurveTo(0, mid - 6 * lp, 5, mid - 9 * lp); g.bezierCurveTo(w * 0.22, mid - 12 * lp, w * 0.55, mid * 0.62 - 6 * lp, w + 5, yr - 3);
    g.bezierCurveTo(w * 0.78, mid + o * 1.32 + 13 * lp, -w * 0.78, mid + o * 1.32 + 13 * lp, -w - 5, yl - 3); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = ink; g.stroke(); g.fillStyle = lip; g.fill();
    const low = (k) => g.bezierCurveTo(w * 0.68, mid + o * 1.32 * k, -w * 0.68, mid + o * 1.32 * k, -w + 1, yl), inner = () => { g.beginPath(); g.moveTo(-w + 1, yl); g.bezierCurveTo(-w * 0.5, mid * 0.9, w * 0.5, mid * 0.9, w - 1, yr); low(1); g.closePath(); };
    inner(); g.fillStyle = ink; g.fill(); g.lineWidth = 2.6; g.stroke();
    if (o > 3) {
      g.save(); inner(); g.clip();
      const white = c.teeth || C.pale, n = c.n || Math.round(w / 4.6), wide = o > 24;
      if (wide) { dot(g, 0, mid + o * 0.98, w * 0.5, o * 0.4, c.tongue || C.hot); line(g, [[0, mid + o * 0.72, 0.5], [1, mid + o * 0.9, 2.6], [0, mid + o, 0.6]], ink); }
      const h = Math.min(o * 0.5, 17);
      if (!wide) { g.fillStyle = white; g.fillRect(-w - 4, -u - 20, w * 2 + 8, 200); g.fillStyle = ink; for (let i = 1; i < n; i++) { const x = -w + i / n * w * 2, z = i === Math.round(n / 2) ? 2.4 : 0.9; g.fillRect(x - z, -u - 20, z * 2, 200); } if (o > 13) { g.beginPath(); g.moveTo(-w, yl); g.bezierCurveTo(-w * 0.5, mid * 0.9 + o * 0.5, w * 0.5, mid * 0.9 + o * 0.5, w, yr); g.lineWidth = 3; g.stroke(); } }
      else for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n, x = -w + k * w * 2, v = 1 - k, b = 3 * v * k, yu = v * v * v * yl + b * mid * 0.9 + k * k * k * yr, yd = v * v * v * yl + b * (mid + o * 1.32) + k * k * k * yr, tw = w / n * 0.86, room = Math.min(h, (yd - yu) * 0.4);
        g.fillStyle = white; if (i !== n >> 1) { g.beginPath(); g.moveTo(x - tw, yu - 4); g.lineTo(x + tw, yu - 4); g.lineTo(x + tw * 0.8, yu + room); g.lineTo(x - tw * 0.8, yu + room); g.fill(); } g.beginPath(); g.moveTo(x - tw, yd + 5); g.lineTo(x + tw, yd + 5); g.lineTo(x + tw * 0.7, yd - room * 0.7); g.lineTo(x - tw * 0.7, yd - room * 0.7); g.fill();
      }
      g.restore();
    }
    for (const [x, y, d] of [[-w - 5, yl - 3, -1], [w + 5, yr - 3, 1]]) line(g, [[x + d * 1, y - 9, 0.6], [x + d * 6, y - 1, 3.4], [x + d * 2, y + 8, 0.6]], ink);
  }

  /* a rope of vine (or, on Bea, of hair): fat lobes laid left over right. q: [x, y, width] points */
  function braid(g, q, o) {
    const s = BT.Ink.sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2] })), false, 5), N = BT.Ink.normals(s, false);
    let acc = 1e9, k = 0; const P = [];
    for (let i = 0; i < s.length; i++) { if (i) acc += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); if (acc > s[i][2] * (o.gap || 0.36)) { P.push([s[i], N[i], k++]); acc = 0; } }
    if (o.back !== false) tube(g, q.map((a) => [a[0], a[1], a[2] * 0.7]), o.ink, { w: [0, 0] });
    for (const [a, n, i] of P) { const d = i % 2 ? 1 : -1, z = a[2] / 34; at(g, a[0] + n[0] * d * a[2] * 0.2, a[1] + n[1] * d * a[2] * 0.2, Math.atan2(n[1], n[0]) + (d > 0 ? 0.62 : -0.62) + (o.up ? Math.PI : 0), z * d, () => { o.lobe.draw(g, o.fill, o.ink); if (o.hi) o.line.fill(g, o.hi); }, z); }
    return s;
  }
  const VINE = () => ({ lobe: M.lobe, line: M.lobeLn, fill: C.deep, ink: C.ink, hi: C.accent });

  /* petal i of 12 at angle a. fold turns it up and over, like the real thing */
  function petals(g, t, p, fold, dark, front) {
    const N = 12;
    for (let n = 0; n < N; n++) {
      const j = [0, 11, 1, 10, 2, 9, 3, 8, 4, 7, 5, 6][n], u = clamp(fold + 0.03 * Math.sin(t * 1.1 - j * 0.5) + (fold > 0.02 && fold < 0.98 ? 0.07 * Math.sin(j * 2.3) : 0), -0.05, 1), c = Math.cos(u * Math.PI); if ((u > 0.5) !== front) continue;
      let a = (j + 0.5) / N * TAU; const gone = clamp(p.shed - SHED.indexOf(j), 0, 1), low = Math.atan2(Math.sin(Math.PI - a), Math.cos(Math.PI - a));
      a += low * p.droop * 0.62; const r = lerp(62, dark ? 128 : 112, Math.max(clamp(u * 1.6), dark ? 1 : 0)) + p.flare * 16 - gone * -20, lit = Math.cos(a + 0.9), k = p.droop > 0.6 ? 2 : lit > 0.25 ? 0 : lit > -0.6 ? 1 : 2;
      const b0 = M.bare[j] || [0, 0]; if (gone < b0[0] - 0.3) b0[1] = t; b0[0] = gone; M.bare[j] = b0; if (gone >= 1) continue; const age = t - b0[1], bud = age >= 0 && age < 0.45 ? Math.max(0.05, outBack(clamp(age / 0.45 - 0.02 * n))) : 1;          // what has come off grows back, it does not fly back
      const wob = Math.sin(t * 0.7 + j * 1.3) * 0.03 + Math.sin(t * 31 + j) * 0.03 * p.flare;
      at(g, Math.sin(a) * r + Math.sin(gone * 9 + j) * 30 * gone, -Math.cos(a) * r + gone * gone * 330, a + wob + gone * 2.4 * (j % 2 ? 1 : -1), bud * (1 + 0.1 * Math.sin(u * Math.PI)) * (1 - p.flare * 0.12), () => (dark ? M.jaw[lit > 0 ? 0 : 1] : M.petal[k]).draw(g), bud * (Math.abs(c) < 0.12 ? 0.12 * (c < 0 ? -1 : 1) : c) * (1 + p.flare * 0.08));
    }
  }

  function boss(g, t, s) {
    const p = M.pose(s, t), e = s.enraged, calm = s.calm ? 0 : 1, blow = s.hurt * s.hurt, lean = clamp(p.stare);
    const still = 1 - lean, breath = Math.sin(t * 1.1) * still, sway = Math.sin(t * 0.55) * still, see = M.look(s, t, HEAD[0], HEAD[1]), you = { x: 0, y: 0.5 };
    // phase two: the flower shuts, and what opens is not a flower
    const shut = e <= 0 || e >= 1 ? 0 : e < 0.5 ? smooth(0, 0.45, e) : 1 - smooth(0.55, 0.95, e), dark = e >= 0.5;
    const fold = Math.max(p.fold, shut, lean * 0.24);
    g.save(); if (p.sink) g.translate(0, p.sink * 0.2); if (blow) g.translate(noise1(t * 40, 6) * 13 * blow * calm, -7 * blow);

    // ---- wings, slowly working
    const open = e > 0.3 && e < 0.7 ? Math.max(0.12, Math.abs(Math.cos((e - 0.3) / 0.4 * Math.PI))) : 1;
    const beat = Math.sin(t * 0.9) * 0.03 * still + p.wing + blow * 0.08;
    for (const d of [-1, 1]) { g.save(); g.translate(d * 20, -160 + p.droop * 40); g.scale(d * (0.97 + beat) * open, 1); g.rotate(-beat * 0.6 + p.droop * 0.3); g.translate(0, 160); (dark ? M.wingN : M.wing).draw(g); spots(g, t, s, p, see, you, lean, dark, d); g.restore(); }
    

    g.save(); g.translate(HEAD[0] + p.x + sway * 4 + see.x * 5 * still, HEAD[1] + p.y - breath * 2 + p.sink * 0.8); g.rotate(p.turn + sway * 0.03 + s.beat * 0.012 * Math.sin(t * 6)); const size = p.size * (1 + lean * 0.07 - blow * 0.05); g.scale(size, size);
    bees(g, t, p, false);
    // ---- the flower
    if (!dark) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, low = Math.atan2(Math.sin(Math.PI - a), Math.cos(Math.PI - a)); at(g, Math.sin(a) * 52, -Math.cos(a) * 52, a + low * p.droop * 0.5 + Math.sin(t * 0.8 + i) * 0.03, 0.96 + 0.02 * Math.sin(t * 1.1 + i), () => M.sepal.draw(g)); }
    const lag = clamp(M.lag(t, p.turn) - p.turn, -0.3, 0.3) * calm, lagX = clamp(M.lagX(t, p.x) - p.x, -24, 24) * calm, late2 = (front) => { g.save(); g.translate(lagX * 0.5, 0); g.rotate(lag * 0.7); petals(g, t, p, fold, dark, front); g.restore(); };       // the flower comes after the face
    late2(false);
    if (dark) { at(g, 0, 0, 0.22 + Math.sin(t * 0.4) * 0.06, 1, () => M.fangs[0].draw(g)); at(g, 0, 0, Math.sin(t * 0.3) * -0.08, 1 + (0.035 * Math.sin(t * 1.7) + p.flare * 0.05) * still, () => M.fangs[1].draw(g)); }
    else at(g, 0, 0, Math.sin(t * 0.3) * 0.05, 1, () => M.teeth.draw(g));
    if (dark) at(g, Math.sin(t * 0.8) * 7 * still, Math.cos(t * 1.1) * 4 * still + 4, Math.sin(t * 0.6) * 0.07 * still, 0.76, () => face(g, t, s, p, see, you, lean, blow, dark)); else face(g, t, s, p, see, you, lean, blow, dark);          // it was only ever the bait
    if (fold > 0.5) late2(true);
    if (p.closed > 0.5 && s.moodT > 0.05) shutUp(g, t, see, dark, clamp((s.moodT - 0.05) / 0.07));

    bees(g, t, p, true);
    g.restore();

    if (p.up > 0.4) scythe(g, p);
    patch(g, t, p);
    if (p.over < 0.5) canArm(g, t, p, breath);
    g.restore();
  }
  /* BACK IN SPRING. and through the crack, two eyes that would like to know how much it was */
  function shutUp(g, t, see, dark, k) {
    g.fillStyle = C.deep; g.strokeStyle = C.ink; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-86, -20); g.quadraticCurveTo(0, -20 - 58 * k, 88, -20); g.quadraticCurveTo(0, -20 + 52 * k, -86, -20); g.closePath(); g.stroke(); g.fill();
    if (k > 0.6) for (const d of [-1, 1]) lidEye(g, d * 38, -20, -d, { open: 1.1, ang: -0.5, iris: 0.42, look: see, s: 0.86, ...(dark ? LAMP : 0) });
    at(g, 0, 60, Math.sin(t * 9) * 0.05, outBack(k), () => { line(g, [[-58, -20, 3], [0, -44, 3.4], [58, -20, 3]], C.ink); g.fillStyle = C.ink; g.fillRect(-79, -26, 160, 66); g.fillStyle = C.pale; g.fillRect(-73, -20, 146, 54); g.fillStyle = C.hot; g.textAlign = 'center'; g.font = '25px Display'; g.fillText('BACK IN', 0, 4); g.fillStyle = C.deep; g.font = '27px Display'; g.fillText('SPRING', 0, 29); });
  }
  const DAY_EYES = [[204, -226, 23], [304, -264, 30], [262, -88, 24]], NIGHT_EYES = [[204, -238, 21], [304, -266, 28], [262, -88, 24], [222, -186, 11], [252, -292, 10], [346, -214, 14], [268, -208, 9], [206, -128, 14], [318, -84, 10], [232, -36, 11], [366, -290, 9]];
  /* the eyes on her wings. nobody ever notices when they start */
  function spots(g, t, s, p, see, you, lean, dark, d) {
    const L = dark ? NIGHT_EYES : DAY_EYES;
    L.forEach(([x, y, r], i) => {
      const lid = Math.max(clamp(1 - p.spots - lean * 0.6, 0, 1), F.blink(t, 5.3 + i, x * 0.37 + d) * (1 - lean)), k = lean > 0.3 ? you : see;
      const b = r * 0.28; dot(g, x, y, r + b + 3, r + b + 3, C.ink); dot(g, x, y, r + b, r + b, C.hot); dot(g, x, y, r + 1, r + 1, C.ink);
      F.ball(g, { x, y, r, look: { x: lerp(k.x * d, -1, p.cross), y: lerp(k.y, 0.1, p.cross) }, pupil: lerp(0.44, 0.2, Math.max(lean, clamp(p.spots - 0.8) * 3)), top: lid, bot: 0.06, ang: -0.1 }, { fill: dark ? C.accent : C.pale, hi: C.pale, ink: C.ink });
    });
  }
  const LAMP = { white: C.accent, color: C.hot, lid: C.ink };
  function face(g, t, s, p, see, you, lean, blow, dark) {
    const m = { ...p.smile }; m.open += s.talk * 16 * Math.abs(Math.sin(t * 11)); m.w += lean * 30; m.up += lean * 13; m.open += lean * 5;
    const jawDrop = Math.max(0, m.open - 18) * 0.86, jaw = (x, y, o) => { const k = smooth(20, 100, y); o[0] = x * (1 - jawDrop * 0.0012 * k); o[1] = y + jawDrop * k; };
    M.face.draw(g, C.pale, C.ink, jaw);
    M.face.within(g, () => { if (p.shade > 0.02) at(g, 0, (p.shade - 1) * 130, 0, 1, () => M.shade.fill(g, C.deep)); at(g, Math.max(0, m.w - 46) * 1.3 + p.shade * 14, 0, 0, 1, () => { M.moon.fill(g, C.ink, jaw); M.moonFe.fill(g, C.ink, jaw); }); }, jaw);          // the wider she smiles, the further the dark edge backs off
    for (const d of [-1, 1]) dot(g, d * (58 + lean * 8), 32 - lean * 6, 19, 17, C.hot);
    M.bob.forEach((f, i) => { f.draw(g, C.deep, C.ink); f.within(g, () => { if (i) M.bobSh.fill(g, C.ink); }); M.bobLn[i].fill(g, C.accent); });
    const eye = lean > 0.3 ? you : { x: lerp(see.x, p.lead[0], p.lead[2]), y: lerp(see.y, p.lead[1], p.lead[2]) }, shut = lean > 0.05 || s.mood === 'dread' || s.mood === 'hurt' || s.mood === 'crossed' ? 0 : Math.max(F.blink(t, 4.7), wince(M.move), blow > 0.5 && s.mood !== 'dying' ? 1 : 0);
    for (const [i, d] of [[0, 1], [1, -1]]) lidEye(g, -40 * d, -10, d, { open: lerp(p.open[i], 1.06, lean) * (1 - shut), joy: p.joy, wince: p.wince, ang: p.ang, look: eye, cross: p.cross, iris: p.iris * (1 - lean * 0.45), ...(dark ? LAMP : 0) });
    crawler(g, -40, -47, p.brow[0], 1, t); crawler(g, 40, -47, p.brow[1], -1, t + 1);
    M.nose.fill(g, C.ink);
    g.save(); g.translate(0, 52); smile(g, m); g.restore(); bead(g, t, -76, -2, p.bead, C.pale, C.ink);
    M.antler.forEach((f, i) => { f.draw(g, C.pale, C.ink); if (!i) f.within(g, () => M.antlerSh.fill(g, C.ink)); else f.within(g, () => M.antlerSh.fill(g, C.ink)); });
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-40, -10, 26], [40, -10, 26]], mouth: [0, 50, Math.max(28, m.w * 0.72)], chin: [0, 104 + jawDrop], brow: [0, -74, 54], top: [0, -100, 100], k: 1.15, own: TREE });
  }
  /* two antlers. what would you have done */
  const ball = (x, y, r) => [`${x},${y - 0.34},.7 ${x},${y - r},.7`, '=' + BT.Doodles.ring(r, -1.6).split(' ').map((q) => { const [a, b, w] = q.split(',').map(Number); return `${(a + x).toFixed(3)},${(b + y).toFixed(3)},${w}`; }).join(' '), `${x - r * 0.86},${y - r * 0.2},.8 ${x},${y + r * 0.16},1.1 ${x + r * 0.86},${y - r * 0.2},.8`], TREE = BT.Doodles && { horns: [{ on: 'top', s: [...ball(-1.02, 0.12, 0.2), ...ball(1.04, 0.16, 0.21), ...ball(-1.62, 0.02, 0.18), ...ball(1.66, -0.02, 0.19), '=0,-.62,1! .1,-.34,1! .38,-.32,1! .16,-.14,1! .25,.14,1! 0,-.02,1! -.25,.14,1! -.16,-.14,1! -.38,-.32,1! -.1,-.34,1! 0,-.64,1!'], drip: [[1, 0.4, 16], [4, 0.5, 26], [12, 0.45, 14]] }] };
  /* a halo, as far as anyone can prove */
  function bees(g, t, p, front) {
    const n = 9, mad = p.bees, dt = t - M.last; if (dt) { M.spin = dt > 0 && dt < 0.4 ? M.spin + dt * (0.7 + mad * 1.4) : t * 0.7; M.last = t; }
    for (let i = 0; i < n; i++) {
      const a = M.spin + i / n * TAU, z = Math.sin(a); if ((z > 0) !== front) continue;
      const x = Math.cos(a) * (150 + mad * 44 * noise1(t * 1.7 + i * 5, 3)) + mad * 30 * noise1(t * 3 + i, 9), y = -112 + z * 26 + Math.sin(t * 5 + i * 2) * 3 + mad * (44 * noise1(t * 1.9 + i * 9, 5) - 22);          // they stay out of her eyes
      at(g, x, y, noise1(t * 4 + i, 2) * 0.3, (z > 0 ? 1.05 : 0.85) * (Math.sin(a) > 0 ? -1 : 1), () => M.bee.draw(g), z > 0 ? 1.05 : 0.85);
    }
  }
  /* the right hand: gloved, floral, carries the can */
  function canArm(g, t, p, breath) {
    const x = p.hand[0] + Math.sin(t * 0.9) * 3, y = p.hand[1] - breath * 3, ex = p.arm[0], ey = p.arm[1], r = p.tip + Math.sin(t * 1.3) * 0.035;
    braid(g, [[ex + 40, 60, 44], [ex + 18, lerp(60, ey, 0.55), 42], [ex, ey, 38], [lerp(ex, x, 0.55) + 6, lerp(ey, y, 0.4) - 10, 32], [x + 10, y - 12, 26]], VINE());
    if (p.wet > 0.05) water(g, t, x, y, r, p.wet);
    at(g, x, y, r, 1, () => { M.can.draw(g); });
    at(g, x, y, r * 0.5, 1.1, () => {                                  // four fat fingers over the handle, thumb underneath
      form('-30,-2 -26,-24 -4,-34 22,-28 34,-8 26,10 -10,14', { w: [2.4, 6], seed: 25871 }).draw(g, C.deep, C.ink);
      tube(g, [[-20, -14, 17], [-34, -2, 16], [-32, 13, 13]], C.deep, { w: [2, 4.6], ink: C.ink });
      for (let i = 3; i >= 0; i--) { const q = -17 + i * 14; tube(g, [[q, -20, 15.5], [q - 1, -3, 17], [q + 1, 13, 14.5]], C.deep, { w: [2, 5], ink: C.ink, inside: (c) => { c.fillStyle = C.accent; c.fillRect(q - 14, 3, 30, 30); c.fillStyle = C.ink; c.beginPath(); c.moveTo(q + 4, -20); c.lineTo(q + 6, 30); c.lineTo(q + 20, 30); c.lineTo(q + 20, -20); c.fill(); } }); }
      M.daisy(g, 0, -24, 4.8);
    });
  }
  function water(g, t, x, y, r, k) {
    const c = Math.cos(r), d = Math.sin(r), rx = x - 112 * c - 0 * d, ry = y - 112 * d + 0 * c;
    for (let i = 0; i < 14; i++) { const u = (t * 1.7 + i / 14) % 1, sp = (i % 5 - 2) * 9; if (i > 14 * k) continue; F.drop(g, rx - 14 * u + sp * (0.5 + u), ry + 150 * u * u + 26 * u, 4.6 - u * 1.4, Math.PI / 2, i % 3 ? C.pale : C.deep, C.ink); }
  }
  /* what the left glove is for. two hands is what a person has, so p.up is one number for both of its lives: up to 0.45 the glove leaves the page, from
     0.4 on the foreleg of a flower mantis comes down out of where it went, saw teeth all the way */
  const offPage = (s, p) => Math.max(s.lift, smooth(0, 0.45, p.up));
  function scythe(g, p) {
    const out = 1 - smooth(0.4, 1, p.up), far = [300, -350, 330, -520]; {
      g.save(); g.scale(-1, 1); const [ex, ey, px, py] = F.mix(p.scythe, far, out), a = Math.atan2(py - ey, px - ex), L = Math.hypot(px - ex, py - ey);
      const thigh = [[232, 84, 42], [lerp(226, ex, 0.4) + 12, lerp(70, ey, 0.45), 58], [ex + 4, ey, 34]];
      for (let i = 0; i < 6; i++) { const u = 0.25 + i * 0.12, x = lerp(232, ex, u) - 14, y = lerp(76, ey, u); line(g, [[x + 6, y + 8, 14], [x - 12, y + 1, 8], [x - 25, y - 8, 0.8]], C.ink); line(g, [[x + 6, y + 7, 8], [x - 10, y, 4], [x - 19, y - 5, 0.4]], C.pale); }
      tube(g, thigh, C.hot, { w: [3, 8], ink: C.ink, inside: (c, q, N) => combed(c, q, N, 0.02, C.ink, 5) });
      at(g, ex, ey, a, 1, () => {
        const side = Math.sign(Math.cos(a)) || 1, n = 8, blade = () => { g.beginPath(); g.moveTo(-16, -14 * side); g.quadraticCurveTo(L * 0.45, -30 * side, L, 4 * side); for (let i = n; i > 0; i--) { const u = i / n * 0.9; g.lineTo(L * u, (6 + 9 * (1 - u)) * side); g.lineTo(L * (u - 0.045), (21 + 13 * (1 - u)) * side); } g.lineTo(-16, 15 * side); g.closePath(); };
        g.lineJoin = 'round'; blade(); g.lineWidth = 9; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.pale; g.fill();
        g.save(); g.clip(); g.fillStyle = C.ink; g.beginPath(); g.moveTo(-20, 3 * side); g.quadraticCurveTo(L * 0.45, -8 * side, L, 4 * side); g.lineTo(L * 0.96, 9 * side); g.quadraticCurveTo(L * 0.5, 3 * side, -20, 13 * side); g.fill(); g.fillStyle = C.hot; g.beginPath(); g.moveTo(L * 0.72, -60); g.lineTo(L * 0.8, 0); g.lineTo(L * 0.74, 60); g.lineTo(L * 1.1, 60); g.lineTo(L * 1.1, -60); g.fill(); g.restore();
      });
      for (const [x, y, r] of [[204, -18, 0.3], [230, -12, 0.1], [254, -10, -0.1]]) at(g, x, y, r, 1, () => { for (const [k, c] of [[5, C.ink], [0, C.deep]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-17 - k, 70); g.lineTo(-15 - k, -16); g.lineTo(-3, -34 - k * 2.4); g.lineTo(4, -14 - k); g.lineTo(16 + k, -24 - k * 1.6); g.lineTo(17 + k, 70); g.fill(); } }); M.daisy(g, 216, 8, 7); M.daisy(g, 246, 22, 6);        // and that was the glove
      dot(g, ex, ey, 22, 22, C.ink); dot(g, ex - 2, ey - 2, 16, 16, C.accent); dot(g, ex - 6, ey - 7, 5, 4, C.pale);
      g.restore();
    }
  }
  function bossHand(g, t, s) {
    const p = M.pose(s, t), q = corner(94, -14), lift = offPage(s, p), up = smooth(0, 1, lift);
    g.save(); if (p.sink) g.translate(-p.sink * 0.3, p.sink * 0.3);
    if (lift < 0.985) at(g, q.x - up * 190, q.y - up * 250 - Math.sin(up * Math.PI) * 26, -0.5 * up, 0.95, () => glove(g, t, s, p, lift));
    if (p.over >= 0.5) canArm(g, t, p, 0);
    g.restore();
  }
  /* the left one. something inside it has outgrown the fingertips */
  function glove(g, t, s, p, lift) {
    const dig = p.grip * 6 + s.hurt * 5, wave = (i) => { const k = (t % 4.3) * 2.6 - (3 - i) * 0.55; return k > 0 && k < 1 ? Math.sin(k * Math.PI) * clamp(1 - p.grip * 1.4) : 0; }, X = [-88, -44, 2, 44], LEN = [52, 66, 66, 52];
    if (lift < 0.3) { for (let i = 0; i < 4; i++) dot(g, X[i] + 12, LEN[i] - 10, 23, 22 * (1 - lift * 3), C.ink, 0.1); g.fillStyle = C.ink; g.fillRect(-110, 20, 180, 34 * (1 - lift * 3)); }
    braid(g, [[-330, 6, 66], [-230, -26, 62], [-140, -26, 54]], VINE());
    for (let i = 0; i < 4; i++) {
      const u = Math.max(wave(i), clamp(lift * 2.4 - (3 - i) * 0.16)), y = LEN[i] + dig - u * 24, x = X[i];
      for (const k of [-1, 1]) line(g, [[x + k * 4, y - 12, 11], [x + k * 7, y + 2, 7], [x + k * 5 + 1, y + 13, 0.6]], C.ink);          // roots, or claws
      for (const k of [-1, 1]) line(g, [[x + k * 4, y - 12, 7], [x + k * 6.6, y + 1, 3.4], [x + k * 5 + 1, y + 9, 0.4]], C.pale);
      tube(g, [[x + 3, -14, 40], [x, 22 - u * 14, 44], [x + 1, y - 21, 37]], C.deep, { w: [2.8, 7.5], shade: 0.9, blunt: 0.62, ink: C.ink, inside: (c) => {
        c.fillStyle = C.ink; c.beginPath(); c.moveTo(x + 10, -20); c.quadraticCurveTo(x + 17, 14, x + 9, 34 - u * 14); c.lineTo(x + 12, y + 20); c.lineTo(x + 40, y + 20); c.lineTo(x + 40, -20); c.fill();
        c.fillStyle = C.accent; c.beginPath(); c.moveTo(x - 30, y - 34); c.quadraticCurveTo(x - 10, y - 26, x, y - 35); c.quadraticCurveTo(x + 12, y - 42, x + 30, y - 32); c.lineTo(x + 30, y + 20); c.lineTo(x - 30, y + 20); c.fill(); c.fillStyle = C.ink; c.beginPath(); c.moveTo(x + 9, y - 42); c.lineTo(x + 13, y - 10); c.lineTo(x + 6, y + 20); c.lineTo(x + 40, y + 20); c.lineTo(x + 40, y - 42); c.fill();
      } });
      line(g, [[x - 14, 24 - u * 14, 0.6], [x - 2, 19 - u * 14, 3.6], [x + 12, 23 - u * 14, 0.6]], C.ink);
    }
    M.glove.draw(g, C.deep, C.ink); M.glove.within(g, () => { M.gloveSh.fill(g, C.ink); M.gloveFe.fill(g, C.ink); });
    for (const [x, y, r] of [[-104, -44, 7], [-56, -56, 8.4], [-8, -48, 7.4], [30, -34, 5]]) M.daisy(g, x, y, r);
    for (const [x, y, a] of [[-86, -14, 0.1], [-32, -20, 0], [18, -14, 0.2]]) line(g, [[x - 12, y + 14, 0.6], [x - 2, y - 2, 4.4], [x + 4 + a, y - 18, 0.8]], C.ink);
    hamster(g, t, M.ham, -72, -80, 0.98, p.note, { x: 1 });
    // nobody has ever taken the tag off
    const sw = Math.sin(t * 1.7) * 0.1 + s.hurt * 0.5 + lift; line(g, [[36, -52, 2.4], [52, -66, 2], [60, -62, 1.6]], C.ink); at(g, 58, -64, 0.5 + sw, 1, () => { g.translate(20, 1); (s.enraged >= 0.5 ? M.sale : M.tag).draw(g); });
  }

  /* during the change: spring arrives, all of it, in about a third of a second */
  function morphBeat(g, t, p) {
    const k = (p - 0.25) / 0.125; if (k <= 0 || k >= 1) return;
    const up = smooth(0, 0.42, k), out = smooth(0.72, 1, k);
    for (let i = 0; i < 7; i++) {
      const d = i % 2 ? 1 : -1, x = d * (30 + i * 30), h = (300 + 60 * hash(i * 7)) * up, q = []; for (let j = 0; j <= 6; j++) { const u = j / 6; q.push([x + Math.sin(u * 5 + i + t * 2) * 34 * u - d * u * 60, 50 - h * u + out * 420, (28 - i) * (1 - u * 0.8)]); }
      tube(g, q, C.deep, { w: [3, 8], ink: C.ink }); for (const j of [2, 3, 4, 5]) at(g, q[j][0], q[j][1], (j % 2 ? 0.4 : 2.7) + hash(i + j) * 0.4, up * 1.5, () => { Z.leaf.draw(g, j % 2 ? C.accent : C.hot, C.ink); });
    }
  }

  /* ================================================================ STAMPEDE  (page space)
     telegraph: something is digging round the square from below. the middle stays clean, so what is in it can be read.
     attack: seconds from the start of the attack mood, so the can and the mice agree */
  const POUR = { dur: 1.25, tips: 0.33, first: 0.5, step: 0.07, hold: 0.17 };
  const spout = () => { const q = Stage.sceneToScreen(76, 6); return Stage.screenToPage(q.x, q.y); };

  function buildMice() {
    const spr = (draw, box, o) => { const q = F.sprite(draw, box, o); M.sprites.push(q); return q; };
    // on the run, seen from above, nose down the page. three inkings, three steps
    M.run = spr((g) => {
      const b = BT.Ink.boil; seed(26000);
      for (const [x, y, d, k] of [[-13, 14, -1, 0], [13, 14, 1, 1], [-14, -12, -1, 1], [14, -12, 1, 0]]) { const w = ((b + k * 1.5) % 3 - 1) * 6; line(g, [[x * 0.6, y, 7], [x + d * 8, y + w, 5], [x + d * 11, y + w + 6, 1.4]], C.ink); }
      const f = form('0,36! -10,26 -17,6 -15,-16 0,-26 15,-16 17,6 10,26', { w: [1, 2.6], rough: 0.6 }); f.draw(g, C.ink, C.ink); f.within(g, () => brush('-8,-14,1 -10,2,4 -6,18,1', { rough: 0.6 }).fill(g, C.deep));
      for (const d of [-1, 1]) { dot(g, d * 13, 12, 9.5, 8.5, C.ink); dot(g, d * 13, 12, 6.6, 5.6, C.hot); dot(g, d * 5, 22, 2.8, 3.4, C.accent); } dot(g, 0, 35, 3, 2.6, C.hot);
    }, [-32, -34, 32, 44]);
    // and the one that has seen you
    M.leap = spr((g) => {
      seed(26100);
      for (const d of [-1, 1]) dot(g, d * 34, 30, 17, 13, C.ink, d * 0.5);          // the hind legs are folded: two paws are plenty
      for (const [x, y, a] of [[-46, -4, -1.2], [46, -4, 1.2]]) { line(g, [[x * 0.4, y * 0.5 + 6, 21], [x, y, 17]], C.ink); at(g, x, y, a, 1, () => { for (const q of [-0.7, 0, 0.7]) line(g, [[0, 0, 9], [Math.sin(q) * 13, 14, 7], [Math.sin(q) * 19, 23, 0.8]], C.ink); }); line(g, [[x * 0.4, y * 0.5 + 6, 14], [x, y, 10]], C.deep); at(g, x, y, a, 1, () => dot(g, 0, 3, 6, 5.6, C.hot)); }
      for (const d of [-1, 1]) { dot(g, d * 34, -36, 27, 26, C.ink); dot(g, d * 34, -36, 21.5, 20.5, C.deep); dot(g, d * 34, -34, 14, 13, C.hot); }
      const f = form('0,-40 -30,-32 -42,-4 -36,24 -18,44 0,50 18,44 36,24 42,-4 30,-32', { w: [3, 7], rough: 1 }); f.draw(g, C.deep, C.ink); f.within(g, () => blot('30,-44! 36,-10 27,20 6,52! 60,60! 60,-44!', { rough: 1 }).fill(g, C.ink));          // green, like everything that grows here
      for (const d of [-1, 1]) { dot(g, d * 15, -12, 14, 15, C.accent); dot(g, d * 13, -10, 3.6, 4.4, C.ink); line(g, [[d * 3, -20, 5], [d * 18, -28, 7], [d * 32, -30, 1]], C.ink); for (const y of [8, 15]) line(g, [[d * 14, y, 2.6], [d * 40, y - 4 + (y - 8), 2.2], [d * 62, y - 8 + (y - 8) * 2, 0.5]], C.ink); }
      blot('-25,9! 0,16 25,9! 21,34 0,44 -21,34', { rough: 0.8 }).fill(g, C.ink); blot('-13,11! -1,13! -2,33! -11,32!', { rough: 0.4 }).fill(g, C.pale); blot('1,13! 13,11! 11,32! 2,33!', { rough: 0.4 }).fill(g, C.pale); dot(g, 0, 6, 7, 5, C.hot);
    }, [-76, -66, 76, 66]);
    // a nose, and an opinion
    M.peek = spr((g) => { seed(26200); for (const d of [-1, 1]) { dot(g, d * 14, -15, 11, 11, C.ink); dot(g, d * 14, -14.4, 7.4, 7.4, C.hot); } form('0,-18 -14,-10 -16,6 -8,17 0,20 8,17 16,6 14,-10', { w: [1, 2] }).draw(g, C.ink, C.ink); for (const d of [-1, 1]) { dot(g, d * 6.4, -2, 4.6, 5.2, C.accent); dot(g, d * 5.8, -1, 1.7, 2.2, C.ink); } dot(g, 0, 12, 3.4, 2.8, C.hot); }, [-28, -30, 28, 24]);
  }
  /* torn earth: a ragged ring, open in the middle */
  function burrow(g, x, y, r1, r0, sd, color) {
    g.beginPath(); for (const [r, n, dir] of [[r1, 26, 1], [r0, 18, -1]]) for (let i = 0; i <= n; i++) { const a = dir * i / n * TAU, q = r * (1 + (i % 2 ? 0.1 : -0.07) + 0.09 * hash((i % n) * 13 + sd)); i ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fillStyle = color; g.fill('evenodd');
  }
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1;
    a.cells.forEach((c, i) => {
      const z = c.size, dig = 0.5 + 0.5 * Math.sin(t * (near ? 8 : 3) + i * 1.3), r = z * (near ? 0.55 : 0.5) + dig * z * 0.025, n = near ? 4 : 2, sd = Math.floor(t * (near ? 9 : 4)) % 3 * 7 + i * 31;
      burrow(g, c.x, c.y, r + z * 0.03, z * 0.4, sd, C.ink); burrow(g, c.x, c.y, r * 0.95, z * 0.425, sd, C.hot); burrow(g, c.x, c.y, r * 0.88, z * 0.44, sd + 3, C.ink);
      for (let k = 0; k < (near ? 9 : 4); k++) { const u = (t * 1.6 + hash(k * 7 + i) * 0.5 + k * 0.37) % 1, b = k * 2.4 + i, d = r * (0.9 + u * 0.45); dot(g, c.x + Math.cos(b) * d, c.y + Math.sin(b) * d - Math.sin(u * Math.PI) * z * 0.2, z * 0.034 * (1 - u * 0.6), z * 0.03 * (1 - u * 0.6), k % 3 ? C.ink : C.deep); }
      for (let k = 0; k < n; k++) {                                   // up, look round, down, somewhere else
        const u = t * (near ? 1.15 : 0.55) + k / n + i * 0.21, f = u % 1, up = Math.min(1, Math.sin(f * Math.PI) * 2.4), b = Math.floor(u) * 2.13 + k * TAU / n + i; if (up < 0.1) continue;
        const px = c.x + Math.cos(b) * z * 0.49, py = c.y + Math.sin(b) * z * 0.49; at(g, px, py + (1 - up) * 6, Math.sin(t * 13 + k) * 0.12 * (near ? 1 : 0.3), z / 88 * 0.86, () => { g.save(); g.scale(1, up); M.peek.draw(g); g.restore(); });
      }
    });
  }
  const tail = (g, x, y, a, l, t, w = 3.4) => { const c = Math.cos(a), d = Math.sin(a), q = []; for (let i = 0; i < 4; i++) { const u = i / 3, s = Math.sin(t * 22 - i * 1.6) * 9 * u; q.push([x + c * l * u - d * s, y + d * l * u + c * s, w * (1 - u * 0.8)]); } line(g, q, C.ink); };
  const attack = {
    dur: POUR.dur, hit: 0.41,
    draw(g, p, a) {
      const cells = a.cells.slice().sort((x, y) => x.y - y.y), t = p * POUR.dur, h = Stage.view.pageH / 2, from = spout(), calm = Stage.calm, end = POUR.dur;
      if (t < POUR.first) { const k = clamp(t / POUR.first); cells.forEach((c, i) => { burrow(g, c.x, c.y, c.size * lerp(0.62, 0.5, k), c.size * lerp(0.42, 0.06, k * k), Math.floor(t * 14) + i * 9, C.ink); }); }
      // the river of them
      const n = calm ? 16 : 40;
      for (let i = 0; i < n; i++) {
        const born = POUR.tips + i / n * 0.3, u = (t - born) / (0.44 + 0.1 * hash(i * 3)); if (u <= 0 || u >= 1) continue;
        const aim = hash(i * 17) * 190, e = Math.min(1, u * 1.7), x = lerp(from.x, aim, 1 - Math.pow(1 - e, 2)) + Math.sin(u * 13 + i) * 7, y = lerp(from.y, h + 60, u * (0.55 + 0.45 * u)), hop = Math.abs(Math.sin(u * 16 + i)) * 6, z = (0.72 + 0.26 * hash(i * 7)) * (u < 0.1 ? 0.5 + u * 5 : 1), an = (aim - from.x) * (1 - e) * -0.004 + Math.sin(u * 13 + i) * 0.12;
        tail(g, x, y - hop - 20 * z, -Math.PI / 2 + an, 34 * z, t + i); at(g, x, y - hop, an, z, () => M.run.draw(g));
      }
      cells.forEach((c, i) => {
        const hit = POUR.first + Math.min(i * POUR.step, 0.35), z = c.size, sd = a.seed * 13 + i * 97, u = t - hit, fly = 0.17;
        if (u < -fly) return;
        if (u < 0) { const k = 1 + u / fly, sx = lerp(clamp(c.x + 60 * hash(sd), -170, 170), c.x, k), sy = lerp(-h - 20, c.y, k * k), big = z / 100 * lerp(0.7, 2.1, Math.sin(k * Math.PI * 0.62)); tail(g, sx, sy - 30, -Math.PI / 2, 80, t, 6); at(g, sx, sy, (1 - k) * 2 * (i % 2 ? 1 : -1), big, () => M.leap.draw(g)); return; }
        const live = u < POUR.hold, die = clamp((u - POUR.hold) / 0.24), gone = 1 - smooth(end - 0.14, end, t);
        const pop = u < 0.05 ? lerp(0.6, 1.25, u / 0.05) : lerp(1, 0.9, clamp((u - 0.05) / 0.2)), k = pop * (1 - die * die);
        for (let j = 0; j < 7; j++) root(g, c.x, c.y, j / 7 * TAU + hash(sd + j) * 0.5, z * (1.15 + 0.4 * hash(sd + j * 3)) * Math.min(1, u * 14) * gone, z * 0.13 * gone, sd + j);
        if (k > 0.02) { spike(g, c.x, c.y, z * 1.02 * k, C.ink, sd, 12); spike(g, c.x, c.y, z * 0.9 * k, C.hot, sd, 12); spike(g, c.x, c.y, z * 0.62 * k, C.accent, sd + 5, 9); }
        for (let j = 0; j < 12; j++) { const Q = rnd(sd + j), b = Q() * TAU, v = Q.range(150, 420), w = Q.range(4, 11) * (1 - u / Q.range(0.35, 0.7)); if (w > 0.6) { const x = c.x + Math.cos(b) * v * u, y = c.y + Math.sin(b) * v * u + 560 * u * u; at(g, x, y, b + u * 9, 1, () => { if (j % 3) dot(g, 0, 0, w, w * 0.8, j % 2 ? C.ink : C.deep); else { g.scale(w / 24, w / 24); Z.leaf.draw(g, C.accent, C.ink); } }); } }
        const sq = u < 0.09 ? 1 - Math.sin(u / 0.09 * Math.PI) * 0.34 : 1, sz = z / 100 * (live ? 1.12 : lerp(1.12, 0.2, smooth(0, 1, clamp((u - POUR.hold) / Math.max(0.12, end - hit - POUR.hold - 0.06)))));      // squash, stare, curl up
        if (t < end - 0.05) at(g, c.x + (live && !calm ? noise1(t * 60, i) * 4 : 0), c.y + (1 - sq) * 30, live ? 0 : (u - POUR.hold) * 7, sz * (2 - sq), () => M.leap.draw(g), sz * sq);
      });
    },
  };
  function spike(g, x, y, r, color, sd, n) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i + 0.4 * hash(i * 5 + sd)) / (n * 2) * TAU, q = i % 2 ? r * 0.56 : r * (1 + 0.24 * hash(i * 11 + sd)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = color; g.fill(); }
  /* where the page has been dug up: a root running away from the hit */
  function root(g, x, y, a, l, w, sd) { if (l < 2 || w < 0.4) return; const c = Math.cos(a), d = Math.sin(a), q = [0.2, 0.5, 0.78, 1].map((u, i) => { const s = hash(sd * 5 + i) * l * 0.16; return [x + c * l * u - d * s, y + d * l * u + c * s, w * (1.1 - u)]; }); line(g, q, C.ink); }

  /* the twist: which way each mouse is off next, and what for */
  function twist(g, t, a) {
    const L = a.plan && a.plan.moves; if (!L || a.fired) return;
    if (a.born === undefined) a.born = t; const age = t - a.born, ink = klass ? INK : C.ink, foe = '#d3231b';
    L.forEach((mv, i) => {
      if (!mv.to) return; const A = a.cell(mv.from.r, mv.from.c), B = a.cell(mv.to.r, mv.to.c), z = A.size, an = Math.atan2(B.y - A.y, B.x - A.x), c = Math.cos(an), d = Math.sin(an), D = Math.hypot(B.x - A.x, B.y - A.y), n = 3, walk = (t * 3.4 + i * 2) % (n + 2);
      const px = B.x + z * 0.24, py = B.y + z * 0.26, k = z / 88 * (0.9 + 0.08 * Math.sin(t * 4 + i)) * outBack(clamp(age * 3 - 0.8));
      if (k > 0.05) at(g, px, py, -0.12 + Math.sin(t * 2.3 + i) * 0.06, k, () => { for (const [w, col] of [[7, ink], [0, klass ? PAPER : C.accent]]) { g.beginPath(); g.moveTo(-15, 8); g.lineTo(-13, -3); g.lineTo(12, -11); g.lineTo(15, 7); g.closePath(); if (w) { g.lineWidth = w; g.lineJoin = 'round'; g.strokeStyle = col; g.stroke(); } g.fillStyle = col; g.fill(); } dot(g, -5, 3, 2.6, 2.3, ink); dot(g, 5, -1, 3.2, 2.8, ink); dot(g, 10, 4, 1.6, 1.4, ink); });
      for (let j = 0; j < n; j++) {
        if (age * 9 < j) break; const u = 0.43 + j / (n - 1) * 0.33, side = (j % 2 ? 1 : -1) * z * 0.08, x = A.x + c * D * u - d * side, y = A.y + d * D * u + c * side, on = Math.abs(walk - j) < 0.9 ? 1.45 : 1, r = z * 0.041 * on;
        at(g, x, y, an + Math.PI / 2, 1, () => { for (const [e, col] of [[1.6, '#f3ecdc'], [0, foe]]) { dot(g, 0, r * 0.7, r * 1.15 + e, r * 0.95 + e, col); for (const q of [-1, 0, 1]) dot(g, q * r * 1.05, -r * (q ? 0.8 : 1.25), r * 0.46 + e, r * 0.62 + e, col); } });
      }
    });
  }

  // ---- parts Bea and her mother share
  /* the strategy consultant. paid in sunflower seeds. feet at 0,0. note: [alarm, writing, applause] */
  function buildHamster(sd, k) {
    seed(sd);
    return { ...k, body: form('-19,1! -26,-14 -22,-33 -13,-46 0,-50 13,-46 22,-33 26,-14 19,1!', { w: [1.8, 4.4], shade: 0.8, rough: 0.5 }), patch: blot('4,-54! 6,-40 2,-28 10,-16 6,4! 36,4! 34,-54!', { rough: 0.8 }), ear: form('-7,3! -9,-7 0,-12 9,-7 7,3!', { w: [1.6, 3], rough: 0.4 }), tie: form('-4,-19! 4,-19! 2,-14! 5,-2! 0,4! -5,-2! -2,-14!', { w: [1.2, 2], rough: 0.3 }), board: form('-9,-12! 9,-12! 9,12! -9,12!', { w: [1.6, 3], rough: 0.4 }) };
  }
  function hamster(g, t, h, x, y, size, note, look) {
    const [alarm, write, clap] = note, hop = Math.abs(Math.sin(t * 11)) * 5 * alarm, busy = write * (t % 3.4 < 1.7 ? 1 : 0), nod = Math.sin(t * 1.4) * 0.05, claps = clap * Math.abs(Math.sin(t * 6));
    at(g, x, y - hop, nod, size, () => {
      for (const d of [-1, 1]) { dot(g, d * 9, 1, 7, 3.4, h.ink); at(g, d * 15, -46, d * 0.5, 1, () => { h.ear.draw(g, h.hot, h.ink); }); }
      h.body.draw(g, h.pale, h.ink); h.body.within(g, () => h.patch.fill(g, h.ink));
      const lx = clamp(look.x) * 1.6, r = lerp(3.4, 5, alarm);
      for (const d of [-1, 1]) { dot(g, d * 8, -35, r + 2.2, r + 2.2, h.ink); dot(g, d * 8, -35, r + 1, alarm > 0.5 ? r + 1 : r * (t % 4.1 < 0.14 ? 0.1 : 0.9), h.pale); dot(g, d * 8 + lerp(lx, d * -2.6, look.cross || 0), -34.4 + (look.cross || 0) * 1.6, lerp(2.6, 1.4, alarm), lerp(2.6, 1.4, alarm), h.ink); }
      dot(g, 0, -28, 2.4, 1.8, h.hot); dot(g, 0, -28, 3.4, 2.6, h.ink); dot(g, 0, -28.4, 2, 1.4, h.hot); g.fillStyle = h.ink; g.fillRect(-4.4, -25.4, 9, 7); g.fillStyle = h.pale; g.fillRect(-3, -25, 2.6, 5); g.fillRect(0.6, -25, 2.6, 5);
      h.tie.draw(g, h.hot, h.ink);
      if (clap > 0.5) for (const d of [-1, 1]) tube(g, [[d * 19, -16, 9], [d * (10 + claps * 6), -14, 8], [d * (3 + claps * 9), -17, 8]], h.pale, { w: [1.4, 2.6], ink: h.ink });
      else {
        at(g, -17, -12, -0.24, 1, () => { h.board.draw(g, h.pale, h.ink); for (const [q, l] of [[-6, 10], [-1, 7], [4, 11]]) { g.fillStyle = h.ink; g.fillRect(-6, q, l * (q > 3 && busy ? (t * 1.4) % 1 : 1), 1.7); } dot(g, 0, -12, 4, 2.4, h.ink); });
        const q = busy * Math.sin(t * 26) * 2.4; line(g, [[-9 + q, -10, 0.6], [-1 + q, -18, 3.2], [5 + q, -24, 3.2]], h.ink);
        tube(g, [[19, -14, 9], [10, -10, 8], [0 + q, -15, 8]], h.pale, { w: [1.4, 2.6], ink: h.ink }); dot(g, -25, -11, 4.4, 5.4, h.ink); dot(g, -25.4, -11.4, 2.8, 3.8, h.pale);
      }
    });
  }

  function build() {
    L = {}; L.room = Stage.layer((g, v) => paintRoom(g, v)); L.loud = Stage.layer((g, v) => paintRoom(g, v, 1)); buildBea(); buildGarden(); buildMom(); buildMice();
    for (const k in L) if (k !== 'night' && k !== 'loud') L[k].paint();
    M.late = [M.wingN, ...M.fangs, ...M.jaw]; [...W.sprites, ...M.sprites].forEach((q) => { if (!M.late.includes(q)) q.bake(); });
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...W.sprites, ...M.sprites].forEach((s) => s.free()); Z = W = M = L = null; }
  BT.Scenes = BT.Scenes || {};
  BT.Scenes.biology = { palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, twist, morphBeat };
})(window.BT = window.BT || {});

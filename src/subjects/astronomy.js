/* TIC TAC GO: Astronomy. Luna at the telescope, and The Event Horizon, which has no face and very good manners.

   The parts, in order:
     ROOM      a dark room and one enormous moon
     LUNA      poses, then parts, then draw. her face goes through the phases of the moon
     SPACE     the world: one swirl, and light on its way in
     HORIZON   poses, then parts, then draw
     PULL      telegraph and attack, in page space
   The echo: it is her hoodie, a few sizes up, stars and all, and where her head was there is what you saw in the
   telescope: a way down in a bright ring. The two buns are the moons it looks with. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outCubic, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, hatch, bristles } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner, hash } = F, Stage = BT.Stage;
  /* where a hand rests. Across that is the lower edge of the window, right beside your heart: out is how far its little finger reaches from the middle of the hand, so that all four of them lie in the open, and down how much
     lower than upright it lies. In a very narrow window it goes up a little, because your candy is right below it */
  const beside = (dx, dy, out, down = 0) => { const v = Stage.view, q = corner(dx, dy); if (v.side) { q.x = (v.rest - v.cx) / v.s + out; q.y += down - (v.hero[2] < 280 * v.z ? 9 : 0); } return q; };
  const LONG = (...q) => (Stage.view.side ? [q] : []);          // and there the sleeve goes on until it is out of the window
  /* across only fingers go over that edge: sill(h, fn) ends there whatever fn paints. g is the canvas before anything moves, h asks where the hand is just now */
  const sills = (g) => { if (!Stage.view.side) return (h, fn) => fn(h); const A = g.getTransform().inverse(); return (h, fn) => { const K = A.multiply(h.getTransform()); F.sill(h, fn, { x: K.e, y: K.f, rot: Math.atan2(K.b, K.a), s: Math.hypot(K.a, K.b) }); }; };

  const C = { ink: '#07060f', deep: '#5a2fd0', hot: '#ff3fa0', accent: '#ffe28a', pale: '#dff3ff' };
  /* her skin, and that of the hand that is left of her: brown, with a lighter edge where the light falls. Like every other colour it comes with the last blow */
  const BROWN = '#87463a', SHEEN = '#b0685a';
  const PALE = { fill: PAPER, ink: INK, nail: INK, hi: PAPER, nails: true };       // black polish, every finger
  const LIT = { fill: BROWN, ink: INK, nail: INK, hi: C.pale, nails: true };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const letters = (g, str, x, y, size, turn, color, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const ring = (g, x, y, r, w, color) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.lineWidth = w; g.strokeStyle = color; g.stroke(); };
  /* points for brush(): an arc of radius r from a0 to a1, thickest at `fat` of the way */
  const bow = (r, a0, a1, w, fat = 0.5, squash = 1) => { const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) / 0.24)), o = []; for (let i = 0; i <= n; i++) { const u = i / n, a = lerp(a0, a1, u), k = u < fat ? u / fat : (1 - u) / (1 - fat); o.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * squash).toFixed(1)},${(w * (0.12 + 0.88 * Math.sin(Math.min(1, k) * Math.PI / 2))).toFixed(1)}`); } return o.join(' '); };
  /* what moves but does not bend is painted once and stamped, one picture for every color it can have. cel(list, colors, draw(g, color), box, zoom) -> { color: picture }. They go on a list, and are let go with the scene */
  const cel = (list, colors, draw, box, zoom = 1.2) => { const o = { live: draw }; for (const c of colors) list.push(o[c] = F.sprite((g) => draw(g, c), box, { still: true, zoom })); return o; };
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
      const fresh = m !== mood || mt < was - 1e-4, dt = now ? Math.min(4, !fresh ? Math.max(t - last, mt - was) : t > last && t - last < 0.1 ? Math.min(mt, t - last) : mt) : 0; if (!now) { now = goal; mood = m; was = mt; last = t; since = 9; for (const k of keys) { off[k] = flat(goal[k]).fill(0); vel[k] = off[k].slice(); free[k] = 1; } return now; }      // (a small act that ends in the middle of a mood hands over to it: then one frame has gone by, not the whole age of the mood)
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

  let R = null, U = null, S = null, E = null, Q = null, L = null;       // room, Luna, space, the horizon, the pull, layers

  /* ================================================================ COLOUR
     s.flood 0 is ink on paper, and that is how it stays for most of a fight. In the last quarter of her health (up to about 0.3) one thing changes, and it is a quarter of a million miles away: an eclipse goes across the moon, and
     behind that it is gold (classroom). All the rest waits for the last blow (flood 1) and comes at once then, one wet front on the heels of the other, out from her face, where you hit her. Black stays black */
  const WASH = [0.5, 0.53, 0.56, 0.59, 0.62], REACH = [[130, 620], [90, 330], [60, 270], [70, 300], [10, 340]], SKY = 0, CLOTH = 1, HAIR = 2, BRASS = 3, SKIN = 4;
  const wet = { k: [0, 0, 0, 0, 0], t: -1, at: null, on: -1 };
  function seep(g, t, s) {
    const f = s.flood || 0; if (t !== wet.t) {
      const dt = t - wet.t, jump = dt < 0 || dt > 0.3 || s.calm; wet.t = t; wet.on = -1;
      for (let i = 0, open = true; i < WASH.length; i++) { const k = wet.k[i]; if (f < WASH[i]) wet.k[i] = 0; else if (jump) wet.k[i] = 1; else if (open && !L.loud.dirty) wet.k[i] = Math.min(1, k + dt / 0.26); if (wet.k[i] > 0 && wet.k[i] < 1) wet.on = i; if (wet.k[i] < 0.2 && f >= WASH[i]) open = false; }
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
  /* Two inks thinned with water: DIM is what stands in the dark, FAR is what still gets a little light. Both are black to whoever prints this in one colour. And the same two in the palette */
  const DIM = '#352e29', FAR = '#6a6055', PLUM = '#1d1146', DUSKY = '#3a2290';
  const DRY = { rim: PAPER, tube: PAPER, glint: PAPER, leg: PAPER, star: PAPER, edge: PAPER, dot: PAPER, hood: INK, line: PAPER, string: PAPER, hair: PAPER, bun: PAPER, skin: PAPER, sheen: null, night: INK, on: PAPER, fold: FAR, glass: DIM };
  const WET = { rim: C.hot, tube: C.accent, glint: C.pale, leg: C.accent, star: C.accent, edge: C.hot, dot: C.pale, hood: C.deep, line: C.hot, string: C.accent, hair: C.hot, bun: C.hot, skin: BROWN, sheen: SHEEN, night: C.deep, on: C.pale, fold: C.deep, glass: PLUM };

  /* ================================================================ ROOM
     The observatory on the roof of the school: one slit in the dome, thrown open, one enormous moon in it, and nobody has asked the caretaker. The moon is the lamp in here. What it does not reach is black, and full
     of things that somebody has hung up: a model of everything there is (one is missing), a complaint about that, and a way out. */
  const MOON = [-14, -222, 172], SCARS = [[-104, -72, 24], [-134, 8, 15], [-120, 62, 21], [-60, -130, 15], [104, -84, 17], [-148, -34, 8], [70, -136, 9], [124, -22, 11]];
  const cells = (q, x = 0, y = 0) => q.split(' ').map((p) => { const a = p.split(',').map(Number); return `${a[0] + x},${a[1] + y},${a[2]}`; }).join(' ');
  /* where things hang, by how much of the wall there is beside her. bill [x, y, size], chart (what the stars are doing tonight), exit, model: [x, y, r, which], and the two edges of the slit at six heights */
  function hung(v) {
    const e = Math.min(v.r, -v.l), top = Math.max(v.t, -392), wide = e > 330, mid = !wide && e > 245, K = clamp((e - 166) / 92, 0.44, 0.9);
    return { e, top, wide, mid, bill: wide ? [-312, -140, 1] : [-(160 + e) / 2 - 1, mid ? -232 : -262, K], chart: wide ? [-330, top + 62, 0.84] : null, exit: wide ? [324, -188, 1] : mid ? [e - 46, -204, 0.74] : null,
      model: wide ? [[264, top + 84, 31, 'big'], [346, top + 50, 20, 'ring'], [212, top + 48, 0, 'gone'], [168, top + 92, 11, 'red'], [304, top + 28, 9, 'grey']] : mid ? [[222, top + 92, 27, 'big'], [180, top + 58, 0, 'gone'], [142, top + 76, 11, 'red'], [e - 31, top + 46, 12, 'ring']] : [[e - 38, top + 104, 25, 'big'], [e - 82, top + 74, 0, 'gone'], [e - 104, top + 52, 9, 'red']],
      slit: wide || mid ? [[-90, -560], [-146, -392], [-184, -290], [-204, -190], [-216, -90], [-224, 20], [226, 20], [218, -90], [206, -190], [186, -290], [148, -392], [92, -560]] : [[-90, -560], [-130, -392], [-154, -290], [-162, -190], [-172, -90], [-184, 20], [212, 20], [204, -90], [192, -190], [176, -290], [140, -392], [92, -560]] };
  }
  /* the moon, which has come to see: a round hole in the dark, and the dark has combed a bite out of it already. c: what it is made of tonight */
  function moonrise(g, c) {
    at(g, MOON[0], MOON[1], 0, 1, () => { dot(g, 0, 0, MOON[2] + 3, MOON[2] + 3, INK); R.moon.fill(g, c); g.save(); R.moon.clip(g); R.scars.fill(g, INK); R.bite.fill(g, INK); g.restore(); });
  }
  const WORLDS = { big: ['accent', 'hot'], ring: ['hot', 'pale'], red: ['hot', 'hot'], grey: ['pale', 'pale'] };
  /* one of them, on its thread, lit from where the moon is. 0,0 is its middle */
  function globe(g, r, kind, c) {
    if (kind === 'gone') {                                            // a loop, and a number. He used to hang here
      brush('0,-12,1.6 -5,-4,2.6 0,4,2.6 5,-4,2.4 1,-12,1.6', { rough: 0.3 }).fill(g, c ? C.pale : PAPER); form('-9,9! 12,6! 15,28! -7,31!', { w: [1.4, 3], rough: 0.5 }).draw(g, c ? C.pale : PAPER, INK); letters(g, '9', 3, 19, 21, -0.1, c ? C.hot : INK, 'Thick'); brush('0,3,1.2 2,9,1.4', { rough: 0.2 }).fill(g, INK); return;
    }
    const [body, band] = WORLDS[kind], a = c ? C[body] : PAPER, b = c ? C[band] : INK, n = 16, round = (q) => Array.from({ length: n }, (_, i) => `${(Math.cos(i / n * TAU) * q).toFixed(1)},${(Math.sin(i / n * TAU) * q).toFixed(1)}`).join(' ');
    const hoop = (a0, a1, w, col) => { g.beginPath(); g.ellipse(0, 0, r * 1.75, r * 0.5, -0.3, a0, a1); g.lineWidth = w; g.strokeStyle = col; g.stroke(); }; if (kind === 'ring') { hoop(Math.PI * 0.9, Math.PI * 2.1, 9, INK); hoop(Math.PI * 0.9, Math.PI * 2.1, 4, c ? C.pale : FAR); }
    const f = form(round(r), { w: [2, 3], rough: 0.6 }); f.draw(g, a, INK); f.within(g, () => {
      if (kind === 'big') { for (const q of [-0.56, -0.08, 0.42]) brush(`${-r * 1.1},${q * r - 3},${r * 0.1} 0,${q * r + r * 0.1},${r * 0.22} ${r * 1.1},${q * r},${r * 0.14}`, { rough: 1, dry: 0.2 }).fill(g, b); dot(g, -r * 0.34, r * 0.16, r * 0.2, r * 0.13, b); } else if (kind === 'red') dot(g, -r * 0.3, r * 0.2, r * 0.22, r * 0.18, INK);
      const sh = `${r * 0.3},${-r * 1.2} ${r * 0.56},${-r * 0.3} ${r * 0.34},${r * 0.5} ${-r * 0.3},${r * 1.16}`; blot(`${sh.replace(' ', '! ')}! ${r * 1.4},${r * 1.4}! ${r * 1.4},${-r * 1.3}!`, { rough: 0.6 }).fill(g, INK); feather(sh, { n: Math.round(r * 0.7), len: [r * 0.16, r * 0.5], w: r * 0.16, dir: Math.PI + 0.25, flat: 1 }).fill(g, INK);
    });
    if (kind === 'ring') { hoop(-0.25, Math.PI * 0.96, 9, INK); hoop(-0.2, Math.PI * 0.94, 4, c ? C.pale : PAPER); }
    brush(bow(r - 1, -0.9, 1.1, 2.4), { rough: 0.3 }).fill(g, c ? C.deep : DIM);       // the dark side of it is still somebody
  }
  /* n: null for ink on paper, 'gold' for the same with the moon in its evening, or the palette: then the slit in the dome is full of it */
  function paintRoom(g, v, n) {
    const c = n === C, white = c ? C.pale : PAPER, gold = n ? C.accent : PAPER, hot = c ? C.hot : PAPER, dim = c ? PLUM : DIM, far = c ? DUSKY : FAR, H = hung(v), E = H.slit, e = H.e + 30, path = () => { g.beginPath(); E.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }, edge = (k) => (k < 0 ? E.slice(0, 6) : E.slice(6).reverse()), P = (q, dx, w) => q.map(([x, y], i) => `${x + dx},${y}${w === undefined ? '' : ',' + w * (0.5 + 0.5 * Math.sin((i + 0.5) / 6 * Math.PI))}`).join(' ');
    const boil = BT.Ink.boil; BT.Ink.boil = 0; seed(111000); g.save(); g.beginPath(); g.rect(-560, -620, 1120, 632); g.clip(); g.fillStyle = INK; g.fillRect(-560, -620, 1120, 640);
    // ---- the sky in the slit
    g.save(); path(); g.clip(); if (c) { g.fillStyle = C.deep; g.fillRect(-300, -560, 600, 580); }
    for (const q of ['-240,-392,8 -120,-352,26 20,-366,34 150,-330,24 260,-344,6', '-250,-118,6 -200,-84,24 -120,-92,10', '250,-196,6 190,-150,26 150,-120,8', '-250,-262,4 -206,-232,17 -170,-220,4', '240,-290,4 200,-268,15 160,-262,4']) brush(q, { rough: 2.4, dry: 0.16, bristle: 5 }).fill(g, c ? INK : DIM); if (c) for (const q of ['-240,-300,2 -196,-292,7 -150,-304,2', '250,-238,2 200,-226,8 160,-236,2']) brush(q, { rough: 1.4 }).fill(g, C.hot);
    const Z = rnd(41); for (let i = 0; i < 90; i++) { const x = Z.range(-230, 230), y = Z.range(-450, -20), r = 1.1 + 1.6 * Math.pow(Z(), 4); if (Math.hypot(x - MOON[0], y - MOON[1]) > MOON[2] + 12) dot(g, x, y, r, r, i % 3 ? white : gold); } for (const [x, y, r] of [[176, -338, 8], [198, -228, 7], [-198, -148, 8], [-176, -352, 7], [188, -112, 6]]) twinkle(g, x, y, r, gold, 0.1);
    moonrise(g, gold);
    blot('-240,20! -240,-44 -222,-50 -214,-66! -208,-50 -196,-38 -180,-44 -168,-30 180,-26 190,-52! 194,-84! 197,-52! 206,-40 240,-46! 240,20!', { rough: 1.4 }).fill(g, c ? INK : DIM); g.restore();       // the other roofs
    // ---- the dome: plates, seams, rivets. It curves away from the light, and is gone
    for (const k of [-1, 1]) {
      const q = edge(k), at0 = (i, d) => [q[i][0] + k * d * (0.62 + i * 0.09), q[i][1] + d * 0.1], rib = (d, w) => q.map((_, i) => { const [x, y] = at0(i, d); return `${x.toFixed(0)},${y.toFixed(0)},${w}`; }).join(' ');
      for (const d of [58, 122, 192]) if (Math.abs(at0(2, d)[0]) < e) { brush(rib(d, 9), { rough: 1.2 }).fill(g, dim); brush(rib(d + 2.5, 3.4), { rough: 1 }).fill(g, INK); }
      for (let i = 1; i < 5; i++) { const [x, y] = q[i]; brush(`${x + k * 6},${y + 4},3.4 ${x + k * 90},${y + 18},4 ${x + k * 230},${y + 50},3`, { rough: 1 }).fill(g, dim); }
      hatch(`${q[1][0] + k * 8},-400! ${q[4][0] + k * 8},-90! ${k * (e + 20)},-40! ${k * (e + 20)},-420!`, { a: k * 1.05, s: 9, w: 3, dash: 46, fray: 30, dens: (x, y) => 1.2 - Math.abs(x) / (e * 1.15) }).fill(g, dim);
      // the shutter: a thick edge, and what the moon does to it
      brush(P(q, k * 15, 38), { rough: 1.6 }).fill(g, INK); const near = (k < 0 && H.chart ? q.slice(2) : q).map(([x, y]) => `${x + k * 27},${y}!`).join(' ') + ' ' + (k < 0 && H.chart ? q.slice(2) : q).slice().reverse().map(([x, y], i) => `${x + k * (58 + 34 * ((i * 3) % 4))},${y + 14}!`).join(' ');
      hatch(near, { a: k * 0.2, s: 8, w: 4.4, fray: 34 }).fill(g, c ? C.deep : FAR); hatch(near, { a: k * 0.2, s: 21, w: 4, fray: 46, dens: (x) => 1.5 - Math.abs(Math.abs(x) - 200) / 60 }).fill(g, c ? C.hot : PAPER);
      brush(P(q, k * 1, 8.4), { rough: 1.3 }).fill(g, c ? gold : PAPER); brush(P(q, k * 23, 3.4), { rough: 1.2, dry: 0.2 }).fill(g, c ? C.hot : PAPER); feather(P(k < 0 ? q : q.slice().reverse(), k * 6), { n: 40, len: [4, 13], w: 5, dir: k < 0 ? 0.3 : Math.PI - 0.3, flat: 1 }).fill(g, INK);
      for (let i = 1; i < 5; i++) for (const u of [0.25, 0.75]) dot(g, lerp(q[i - 1][0], q[i][0], u) + k * 13, lerp(q[i - 1][1], q[i][1], u), 2.6, 2.6, white);
    }
    // ---- a complaint
    { const [x, y, k] = H.bill; seed(111400); at(g, x, y, -0.06, k, () => { blot('-42,-62! 52,-64! 50,74! -40,74!', { rough: 1 }).fill(g, INK); form('-46,-68! 45,-71! 43,66! -44,68!', { w: [1.6, 5], rough: 0.9 }).draw(g, white, INK); const f = form('-25,-31 -18,-49 0,-56 18,-49 25,-31 18,-13 0,-6 -18,-13', { w: [2.4, 4.4], rough: 0.6 }); f.draw(g, c ? C.hot : PAPER, INK); f.within(g, () => { blot('8,-60! 15,-36 8,-12 -8,0! 40,10! 40,-60!', { rough: 0.6 }).fill(g, INK); feather('8,-58 15,-36 8,-12 -4,-4', { n: 12, len: [5, 15], w: 5, dir: Math.PI + 0.2, flat: 1 }).fill(g, INK); });
      dot(g, -11, -34, 3, 3.6, INK); dot(g, 2, -35, 3, 3.6, INK); brush('-13,-19,1.6 -5,-24,3.2 3,-20,1.6', { rough: 0.3 }).fill(g, INK); letters(g, 'MISSING', 0, 13, 20, -0.01, INK, 'Thick'); letters(g, 'answers to', 0, 34, 18, -0.02, INK); letters(g, '"planet"', 0, 52, 20, -0.02, INK); dot(g, 0, -64, 4, 4, INK); feather('46,-60 46,0 44,60', { n: 10, len: [5, 16], w: 6, dir: Math.PI, flat: 1 }).fill(g, INK); }); }
    // ---- the way out: a light over a door, steps going down, and it is dark down there
    if (H.exit) { const [x, y, k] = H.exit; seed(111600); at(g, x, y, 0.03, k, () => {
      if (H.wide) { blot('-38,30! 46,28! 48,210! -40,210!', { rough: 1 }).fill(g, INK); for (const q of ['-41,212,5 -40,28,6', '-44,27,6 50,24,6', '49,24,5 51,212,5']) brush(q, { rough: 0.8 }).fill(g, far); for (let i = 0; i < 5; i++) brush(`-34,${196 - i * 24},${5 - i * 0.6} 44,${193 - i * 24},${5 - i * 0.6}`, { rough: 0.8 }).fill(g, dim); hatch('-34,34! 44,32! 44,110! -34,112!', { a: 1.2, s: 8, w: 3, fray: 30 }).fill(g, INK); feather('-34,31 4,29 44,28', { n: 13, len: [8, 30], w: 5, dir: 1.7, flat: 1 }).fill(g, c ? C.hot : FAR); }
      for (const d of [-26, 26]) brush(`${d},-20,2.4 ${d},-70,2.4`, { rough: 0.3 }).fill(g, far); blot('-49,-23! 50,-25! 51,25! -48,26!', { rough: 0.6 }).fill(g, INK); form('-44,-19! 44,-20! 45,19! -44,20!', { w: [1.6, 3.6], rough: 0.5 }).draw(g, c ? C.hot : PAPER, INK); letters(g, 'EXIT', 0, 1, 33, 0, INK, 'Thick'); brush('-38,15,1 0,15,2.6 38,14,1', { rough: 0.4 }).fill(g, INK); }); }
    seed(111700); g.fillStyle = INK; g.fillRect(-560, 2, 1120, 20); if (v.side) { g.fillStyle = hot; g.fillRect(-500, 0, 1000, 4.6); } else brush('-480,3,4 -240,2,5 -60,3,3 180,2,5 480,3,4', { rough: 1.2 }).fill(g, hot);
    g.restore(); BT.Ink.boil = boil;
  }
  /* what the stars are doing tonight: a name, dots, and the lines between them, around 0,0 and about 100 across. x and o: who has written where */
  const NIGHTS = [
    { name: ['THE BIG', 'SPORK'], p: [[-34, 46], [-18, 20], [0, -6], [10, -34], [28, -22], [22, 2], [40, -50], [24, -56], [52, -32]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2], [4, 6], [3, 7], [4, 8]] },
    { name: ['TIC, TAC', 'AND TOE'], p: [[-15, -46], [-18, 44], [16, -44], [14, 46], [-46, -16], [46, -14], [-44, 16], [47, 15]], l: [[0, 1], [2, 3], [4, 5], [6, 7]], x: [[-31, -31], [0, 0], [31, 31]], o: [[31, -30], [-31, 1]] },
    { name: ['CHAIR', '(MINOR)'], p: [[-28, -52], [-22, 0], [24, -6], [-26, 48], [-16, 40], [30, 42], [20, 34]], l: [[0, 1], [1, 2], [1, 3], [1, 4], [2, 5], [2, 6]] },
    { name: ['YOU,', 'LOSING'], p: [[0, -46], [-13, -34], [0, -22], [13, -34], [0, 14], [-28, -20], [30, 6], [-18, 48], [16, 48]], l: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [2, 5], [2, 6], [4, 7], [4, 8]] },
  ];
  function buildRoom() {
    seed(110990); const m = MOON[2], round = (r) => Array.from({ length: 24 }, (_, i) => `${(Math.cos(i / 24 * TAU) * r).toFixed(1)},${(Math.sin(i / 24 * TAU) * r).toFixed(1)}`).join(' ');
    R = { sprites: [], late: [], moon: blot(round(m), { rough: 1.6 }), bite: merge(blot(`${m * 0.5},${-m * 1.1}! ${m * 0.84},${-m * 0.5} ${m * 0.9},0 ${m * 0.7},${m * 0.62} ${m * 0.1},${m * 1.05}! ${m * 1.2},${m * 1.2}! ${m * 1.2},${-m * 1.1}!`, { rough: 2 }), feather(`${m * 0.6},${-m * 0.92} ${m * 0.85},${-m * 0.46} ${m * 0.9},0 ${m * 0.7},${m * 0.62} ${m * 0.2},${m * 0.98}`, { n: 36, len: [14, 52], w: 11, dir: Math.PI + 0.2, flat: 1 })),
      scars: merge(...SCARS.flatMap(([x, y, r]) => [brush(cells(bow(r, 2.3, 5.4, r * 0.46, 0.5, 0.84), x, y), { rough: 0.6 }), brush(cells(bow(r * 1.28, -0.6, 0.9, r * 0.14, 0.5, 0.84), x, y), { rough: 0.4 })]), ...['-150,-8,1 -118,-22,5 -84,-14,1', '-96,104,1 -60,112,5 -20,104,1', '-60,-60,1 -30,-74,4 10,-70,1'].map((q) => brush(q, { rough: 1, dry: 0.3, bristle: 2.4 }))) };
    for (const kind of ['big', 'ring', 'red', 'grey', 'gone']) { const r = { big: 31, ring: 20, red: 11, grey: 9, gone: 10 }[kind], z = kind === 'gone' ? 34 : r * (kind === 'ring' ? 2 : 1.2) + 5; seed(111200 + r * 9); R[kind] = [null, C].map((c) => F.sprite((g) => { const b = BT.Ink.boil; BT.Ink.boil = 0; seed(111200 + r * 9); globe(g, r, kind, c); BT.Ink.boil = b; }, [-z, -z, z, z], { still: true })); R[kind].r = r; R.sprites.push(R[kind][0]); R.late.push(R[kind][1]); }
    L.room = Stage.layer((g, v) => paintRoom(g, v, null), 0.5); L.tint = Stage.layer((g, v) => paintRoom(g, v, 'gold'), 0.5); L.loud = Stage.layer((g, v) => paintRoom(g, v, C), 0.5);
  }
  const SHY = { hurt: 1, rattled: 1, windup: 1, attack: 1, roar: 1, crossed: 1, think: 1, dread: 1 };
  function classroom(g, t, s) {
    seep(g, t, s); const f = s.flood || 0, peep = g.canvas.width < 16, v = Stage.view, H = hung(v), up = wet.k[SKY], on = up > 0.5, white = on ? C.pale : PAPER, gold = on ? C.accent : PAPER, calm = s.calm ? 0 : 1, lazy = (l, at0) => { if (!l.dirty || !(f >= at0 || (s.mood === 'idle' && s.moodT > 1.2))) return false; l.paint(); return true; };
    if (!lazy(L.tint, 0.01)) lazy(L.loud, 0.3); if (f > 0.1 && !R.asked) { R.asked = true; R.late.forEach((q) => q.bake()); }      // the other two rooms, one after the other, while she is only sitting there
    // the last quarter: an eclipse. Something as round as the moon goes across it, and behind that it is gold
    const k = clamp((f - 0.02) / 0.27);
    if (up < 1) { if (k < 1 || (L.tint.dirty && !peep)) lay(g, L.room); if (k > 0 && (!L.tint.dirty || peep)) { g.save(); if (k < 1) { const m = MOON[2] * 1.12; g.beginPath(); g.arc(MOON[0] - 2.1 * m * (1 - k), MOON[1] + 0.5 * m * (1 - k), m, 0, TAU); g.clip(); } lay(g, L.tint); g.restore(); } }
    if (up > 0) { g.save(); if (up < 1 && wet.at) { front(g, SKY, 0); g.clip(); } lay(g, L.loud); g.restore(); }
    g.fillStyle = INK; g.fillRect(-560, 9, 1120, Math.max(0, v.b) + 60);
    // somebody wishes, every now and then
    const q = (t + 3) % 7.3 / 0.6; if (q < 1 && calm) { const E = H.slit, x = 196 - 120 * q, y = -366 + 74 * q; g.save(); g.beginPath(); E.forEach((c, i) => (i ? g.lineTo(c[0], c[1]) : g.moveTo(c[0], c[1]))); g.clip(); line(g, [[x, y, 5 * (1 - q)], [x + 34, y - 20, 2.8], [x + 84, y - 50, 0.5]], white, 1); twinkle(g, x, y, 9 * (1 - q * 0.5), gold, q * 3); g.restore(); }
    // everything there is, on threads
    for (let i = 0; i < H.model.length; i++) { const [x, y, r, kind] = H.model[i], h = y + 470, a = (Math.sin(t * 0.6 + i * 1.9) * 0.012 + s.hurt * 0.05 * Math.sin(t * 17 + i)) * calm, z = R[kind]; at(g, x, -470, a, 1, () => { g.fillStyle = on ? C.pale : FAR; g.fillRect(-1, 0, 2, h - (r || 8)); g.translate(0, h); const u = r ? r / z.r : 1; if (u !== 1) g.scale(u, u); z[on ? 1 : 0].draw(g); }); }
    if (H.chart) chart(g, t, s, H.chart, white, gold);
    // it is not empty down there. It never looks at the same time as you do
    if (H.wide) { const u = (t + 4) % 11, o = SHY[s.mood] || u > 4.2 ? 0 : Math.min(1, u * 6, (4.2 - u) * 6) * (Math.abs(u - 2) < 0.08 ? 0 : 1); if (o > 0.1) for (const d of [-1, 1]) { dot(g, H.exit[0] + 6 + d * 11, H.exit[1] + 92, 6, 7 * o, white); dot(g, H.exit[0] + 6 + d * 11 - 2.4 + clamp(s.look.x / 300, -1, 1), H.exit[1] + 92 + 1.6 * o, 2.8, 4 * o, INK); } }
  }
  /* one drawing at a time, star by star, in chalk on the inside of the dome. Her hand may need the place: then the board is wiped */
  function chart(g, t, s, [x, y, k], white, gold) {
    const every = 9.5, u = t % every, N = NIGHTS[Math.floor(t / every) % NIGHTS.length], n = N.l.length, out = clamp((every - u) / 0.5), P = N.p;
    at(g, x, y, -0.06, k, () => {
      g.strokeStyle = white; g.lineWidth = 2.6; g.lineCap = 'round'; g.globalAlpha = out; g.beginPath(); for (let i = 0; i < n; i++) { const d = clamp(u * 3.4 - 0.6 - i * 0.8); if (d <= 0) continue; const a = P[N.l[i][0]], b = P[N.l[i][1]]; g.moveTo(a[0], a[1]); g.lineTo(lerp(a[0], b[0], d), lerp(a[1], b[1], d)); } g.stroke();
      P.forEach((q, i) => twinkle(g, q[0], q[1], (7 + 1.6 * Math.sin(t * 3 + i * 2)) * clamp(u * 3), gold, 0.2));
      if (N.x) { const mark = (i, w) => clamp(u * 2.4 - 8 - i * 1.5) * w; g.lineWidth = 3.4; g.beginPath(); N.x.forEach(([a, b], i) => { const d = mark(i * 1.6, 9); if (d > 0) { g.moveTo(a - d, b - d); g.lineTo(a + d, b + d); g.moveTo(a + d, b - d); g.lineTo(a - d, b + d); } }); N.o.forEach(([a, b], i) => { const d = mark(i * 1.6 + 0.8, 1); if (d > 0) { g.moveTo(a + 9, b); g.arc(a, b, 9, 0, TAU * d); } }); g.stroke(); }
      if (u > 3.4) { letters(g, N.name[0], 90, -2, 20, 0.03, white); letters(g, N.name[1], 90, 19, 20, 0.03, white); } g.globalAlpha = 1;
    });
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
      scope: [84, -108, 74], bind: 1, hand: [190, -88], elbow: [238, 4], wrist: -0.74, fingers: PEN, lean: 0, peek: 0, float: 0, bun: 0, sweat: 0, grip: 0, tap: 1, back: 0,
      shades: 0, seeing: 0, cross: 0, bead: 0, hold: 1,        // hold 1: her hand is round the rim of the telescope, wherever that is      shades 0..1 cardboard, one size, do not look directly at it      seeing 0..1 stars, one in each eye
    },
    /* looks up from it. sees you. goes back to being taller than you, inside */
    smug: (mt, t) => ({
      hold: 0, x: -14, y: -12, turn: -0.17, phase: 0.44, eye: [0.34, 0.3], brow: [[8, -0.25], [15, -0.3]], mouth: { w: 21, l: -5, r: -12, top: 3, open: 2, skew: 0.3, lip: 7 }, bind: 0, scope: [132, -74, 62], hand: [20, -66 + Math.sin(t * 1.1) * 1.5], elbow: [124, 26], wrist: -0.34, back: 1, fingers: { curl: [0.24, 0.3, 0.36, 0.42], spread: 0.2, thumb: -0.3, tuck: 0.3, lean: -0.05 }, tap: 0.4,
    }),
    think: (mt, t) => ({
      hold: 0, x: -10, y: -8, turn: 0.1, phase: 0.7, eye: [1, 0.96], slant: [-0.1, -0.1], lead: [0.75, -0.9, 0.95], brow: [[13, -0.2], [11, -0.2]], mouth: { w: 11, l: 2, r: 1, top: 0, open: 1, skew: -0.6, lip: 6 }, bind: 0, scope: [140, -66, 58], hand: [150, -196], elbow: [240, 8], wrist: 0.08, fingers: { curl: [0, 0.75, 0.9, 1], spread: 0.1, thumb: 0.4, tuck: 0.5, lean: 0 }, tap: 2,
    }),
    /* a full moon, and the ring the eyepiece left on it */
    rattled: (mt, t) => ({
      hold: 0, x: -12 + Math.sin(t * 35) * 1.6, y: -22, turn: -0.08, phase: 1, eye: [1.25, 1.28], slant: [-0.3, -0.3], iris: 0.34, brow: [[21, -0.5], [23, -0.5]], mouth: { w: 12, l: 3, r: 3, top: -6, open: 19, tooth: 0, tongue: 0, lip: 6 }, bind: 0, scope: [126 + Math.sin(t * 9) * 8 / (1 + mt), -62, 58], hand: [146, -168 + Math.sin(t * 34) * 2], elbow: [238, 10], wrist: 0.2, fingers: F.hand.open, bun: 1, sweat: 1, grip: 1, tap: 0,
    }),
  
    hurt: (mt, t, s) => { const f = kidHit(mt, s), hold = 0.36 + 0.24 * f, u = Math.max(0, mt - hold), z = 1 - smooth(0, 0.3, u); return {
      hold: 0, x: -14 - 14 * f * z + (u ? Math.sin(u * 5) * 8 : 0), y: 4 + 8 * f * z, turn: (-0.14 - 0.16 * f) * z + (u ? Math.sin(u * 5) * 0.1 : 0), size: 1.02, phase: 1, eye: [1.2, 1.2], brow: [[24, -0.6], [26, -0.6]], mouth: F.mix({ w: 21, l: 9, r: 1, top: -1, open: 11, grit: 1, tooth: 6, low: 5, tongue: 0, skew: -0.6, lip: 6 }, { w: 22 + 4 * f, l: 15, r: 13, top: -9, open: 32 + 12 * f, grit: 0, tooth: 8, low: 6, tongue: 0.9, skew: 0, lip: 6 }, z), seeing: 0.7 + 0.5 * f, bind: 0, scope: [158, -46, 56], hand: [196, -120], elbow: [248, 14], wrist: 0.3, fingers: F.hand.open, bun: 1, grip: 1, tap: 0,
    }; },
    /* she has been saving these for the eclipse */
    dread: (mt, t) => ({
      hold: 0, x: -20, y: -6, turn: -0.05, phase: 1, eye: [1.2, 1.2], iris: 0.3, brow: [[23, -0.5], [25, -0.5]], mouth: { w: 10, l: 5, r: 4, top: -2, open: 9 + Math.sin(t * 31) * 1.4, tooth: 0, lip: 6 }, shades: 1, bind: 0, scope: [150, -40, 54], hand: [112 + Math.sin(t * 35) * 1.4, -128], elbow: [206, -10], wrist: -0.7, back: 1, fingers: { curl: [0.1, 0.72, 0.86, 0.94], spread: 0.1, thumb: -0.2, tuck: 0.5, lean: 0 }, bun: 1, sweat: 1, grip: 1, tap: 0,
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
      hold: 0, x: -8, y: -20 + Math.sin(t * 24) * 3, turn: 0.16 + Math.sin(t * 4) * 0.05, size: 1.04, phase: 0.86, eye: [0, 0], slant: [0, 0], brow: [[11, -0.3], [13, -0.3]], mouth: { w: 30, l: -5, r: -8, top: -6, open: 44 + Math.sin(t * 24) * 6, tooth: 9, tongue: 1, lip: 6 }, bind: 0, scope: [146, -60, 56], hand: [150, -196 + Math.sin(t * 24) * 2], elbow: [238, 10], wrist: 0.1, fingers: F.hand.claw, bun: 0.8, grip: 1, tap: 0,
    }),
    /* your line is on her nose. it is not on any chart */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.15, 0.6], [0.3, 0.5]]); return {
      hold: 0, x: 26 * j - 10, y: 20 * j - 10, turn: 0.24 * j, phase: 1, eye: [1.2, 1.16], slant: [-0.2, -0.2], iris: 0.8, cross: smooth(0.05, 0.16, mt), brow: [[21, -0.5], [5, 0.5]], mouth: { w: 10, l: 4, r: 5, top: 1, open: 1.4, skew: -0.5, tooth: 0, low: 0, grit: 0, tongue: 0, lip: 6 }, bind: 0, scope: [146, -44, 58], hand: [track(mt, [[0.14, 170], [0.42, 76]]), track(mt, [[0.14, -76], [0.42, -80]])], elbow: [196, 6], wrist: -0.62, back: 1, fingers: { curl: [0.04, 0.78, 0.9, 1], spread: 0.1, thumb: -0.2, tuck: 0.5, lean: 0 }, bun: 1.1 * j, grip: 0.7, tap: 0,
    }; },
    /* she has always been a little lighter than the rest of us */
    dying: (mt, t) => ({
      hold: 0, x: Math.sin(t * 1.1) * 5, y: -8, turn: track(mt, [[0, -0.02], [0.2, -0.16], [0.6, -0.14], [1.6, 0.2]]), phase: track(mt, [[0, 0.8], [0.16, 1, 1]]), eye: [1.05, 1.02], slant: [-0.3, -0.3], iris: 0.9, lead: [0.1, -1, smooth(0.04, 0.14, mt)], brow: [[19, -0.5], [20, -0.5]], mouth: { w: track(mt, [[0.1, 9], [0.42, 19]]), l: track(mt, [[0.1, 3], [0.42, -5]]), r: track(mt, [[0.1, 3], [0.42, -7]]), top: track(mt, [[0.1, -4], [0.42, 2]]), open: track(mt, [[0.1, 14], [0.42, 6]]), tooth: 0, lip: 6 }, bind: 0, scope: [150, -46, 56], 
      hand: [156, -170], elbow: [238, 8], wrist: 0.1 + Math.sin(mt * 11) * 0.32 * smooth(0.36, 0.5, mt), fingers: F.hand.open, bun: 0.4, float: 420 * Math.pow(Math.min(1.45, Math.max(0, (mt - 0.46) / 1.25)), 1.9), lean: 0, grip: 0, tap: 0,
    }),
  };
  const KIDPART = {
    x: 'head', y: 'head', turn: 'head', size: 'head', phase: 'soft', veil: 'soft', eye: 'eyes', slant: 'eyes', iris: 'eyes', wince: 'eyes', lead: 'eyes', cross: 'eyes', brow: 'face', mouth: 'face', scope: 'body', bind: 'soft', hand: 'hand', elbow: 'elbow', wrist: 'wrist', fingers: 'fingers',
    lean: 'loose', peek: 'soft', float: 'far', bun: 'loose', sweat: 'soft', bead: 'soft', grip: 'soft', tap: 'soft', shades: 'far', seeing: 'soft', hold: 'hand', back: 'cut',
  };
  const KIDTEMPO = { hurt: [3.4, 0, 1.5, { bun: [1.6, 1] }], crossed: [4, 0, 1.5, { bun: [1.4, 1], hand: [1.3, 1.5], elbow: [1.2, 1.4], wrist: [1.6, 2], fingers: [1.6, 1.2] }], dread: [1.8, 0.3, 1.2], rattled: [1.7, 0.3, 1], attack: [2.6, 0, 1.4], dying: [1.8, 0.4, 1.3], roar: [1.2, 1, 1.1], windup: [1.1, 1, 1.1], idle: [0.92, 0.5, 1.15] };
  /* s.load: something is lying on the page and she did not predict it. first she looks at it, then the smile goes stiff and her face turns full, then she leans away and holds on to the telescope */
  function worry(p, n, t) {
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.55) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.54 + 0.2 * b, 0.66 + 0.2 * b), c * 0.92), j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.3, wide = Math.max(b * 0.7, c);
    return { ...p, x: lerp(p.x, -34 + j * 0.5, c), y: p.y + 5 * peek * (1 - c) - 6 * c, turn: lerp(p.turn, -0.2, c), size: p.size * (1 - 0.04 * c), phase: lerp(p.phase, 1, Math.max(b * 0.4, c)), eye: [lerp(p.eye[0], 1.2, wide), lerp(p.eye[1], 1.2, wide)], slant: F.mix(p.slant, [-0.3, -0.3], wide), iris: lerp(p.iris, 0.42, Math.max(b * 0.5, c)), lead: F.mix(p.lead, [0.1, 1, 1], peek), brow: F.mix(p.brow, [[18, -0.45], [20, -0.45]], b),
      mouth: F.mix(p.mouth, { w: 23, l: 3 * c - 1, r: 5 * c - 3, top: 1, open: 9, skew: -0.2, tooth: 6, low: 5, grit: 1, tongue: 0, lip: 6 }, b), bead: b, bind: p.bind * (1 - smooth(0.1, 0.5, c)), scope: F.mix(p.scope, [78, -66, 68], c), hand: F.mix(p.hand, [150 + j, -84], c), elbow: F.mix(p.elbow, [226, 6], c), wrist: lerp(p.wrist, -0.95, c), fingers: F.mix(p.fingers, { curl: [0.52, 0.6, 0.68, 0.76], spread: 0.55, thumb: -0.4, tuck: 0.3, lean: 0 }, c), bun: Math.max(p.bun, 0.5 * c), grip: Math.max(p.grip, 0.4 * b + 0.6 * c), tap: p.tap * (1 - c), hold: Math.max(p.hold, c) };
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
    const hairs = (list, w) => merge(...list.map((q) => { const [a, n] = q.split('|'); return bristles(a, { n: +n, w }); }));
    U.backLn = merge(brush('-110,-10,1 -115,46,4.4 -119,84,5 -126,140,1'), hairs(['-106,10,4 -112,80,13 -122,180,9|5', '-90,64,3 -96,130,10 -102,220,6|4', '100,40,3 108,110,12 116,200,8|4'], 2.2));       // where the moon stops, this goes on: the only thing that says how long it is
    U.face = form('-70,-46 -80,-8 -78,30 -62,64 -34,88 -4,96 26,88 56,64 72,30 76,-8 68,-46 0,-84', { w: [1.4, 3.6], shade: 0.5 });
    // the edge of the shadow on her face. it is moved, never redrawn
    U.dark = blot('-18,-130! 7,-68 15,0 7,68 -20,126! 260,130! 260,-130!');
    U.darkFe = merge(feather('-8,-96 9,-60 15,0 8,62 -8,108', { n: 21, len: [7, 25], w: 7, dir: Math.PI - 0.12, flat: 1 }), feather('8,-70 15,0 8,66', { n: 6, len: [26, 40], w: 6, dir: Math.PI - 0.16, flat: 1 }));       // and it is combed into the light
    U.craters = [[-58, 39, 6.2], [-43, 50, 4.4], [-57, 56, 3.4]];
    U.fringe = blot('-96,58! -74,62! -72,20 -70,-20! -60,-18 -54,-29! -48,-19 -34,-17 -28,-29! -20,-17 -6,-16 0,-29! 8,-16 22,-17 28,-29! 34,-18 48,-19 54,-30! 60,-19 70,-20! 72,20 74,64! 97,60! 104,10 98,-46 74,-86 30,-106 -30,-106 -76,-86 -100,-46 -104,10', { rough: 0.7 });
    U.shine = merge(brush('-84,-44,.8 -66,-74,8 -24,-95,1', { dry: 0.14, bristle: 2.4 }), hairs(['-72,-36,4 -50,-70,15 -12,-90,6|6', '16,-90,5 50,-76,13 76,-46,6|6', '-94,0,3 -97,26,8 -92,54,4|3'], 2)); U.part = brush('-2,-108,1 -1,-74,4 0,-30,.8');
    U.bun = brush(Array.from({ length: 29 }, (_, i) => { const u = i / 28, a = 2.7 + 8.6 * u, r = lerp(33, 5, Math.pow(u, 0.86)); return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)},${(6.2 * Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.86))).toFixed(1)}`; }).join(' '));       // two round moons of her own, wound like everything else out there
    U.sheen = merge(brush('-73,-6,.8 -73,14,4.4 -71,32,.8', { rough: 0.4 }), brush('-40,80,.8 -22,86,3.6 -4,87,.8', { rough: 0.4 }), brush('3,6,.8 1,18,3.6 3,28,.8', { rough: 0.3 }));
    U.nose = brush('10,26,.8 9,36,3.8 0,39,3.6 -8,36,.8');
    // hoodie
    U.body = blot('-70,-94! -124,-78 -170,-46 -196,4 -206,70! 206,70! 190,2 162,-48 116,-80 66,-94! 0,-70', { rough: 1.2 }); U.hem = form('-176,30! 176,30! 184,68 150,104 84,122 0,126 -84,122 -150,104 -184,68', { w: [3, 4.4], shade: 1.6, rough: 0.8 }); U.hood = form('-78,-88! -100,-104 -92,-74 -56,-46 -4,-34 50,-46 86,-74 94,-104 74,-88! 40,-68 0,-60 -44,-68', { w: [3.2, 3.8], shade: 1.6 });
    U.rim = [brush('-72,-92,1 -120,-76,3 -164,-46,4.4 -188,-4,2', { rough: 0.8 }), feather('-80,-86 -120,-73 -163,-43 -188,-2', { n: 26, len: [5, 21], w: 4.4, dir: 1.1, flat: 1 })]; U.folds = merge(hairs(['-120,-50,3 -96,-22,11 -88,30,5|4', '92,-56,3 104,-26,10 96,20,5|4', '-44,2,3 -38,24,8 -42,56,4|3'], 1.9), feather('-72,-66 -52,-44 -4,-31 46,-42 70,-58', { n: 15, len: [6, 19], w: 4.4, dir: 1.5 }));       // moonlight on one shoulder, and under the hood it is combed away
    U.ray = feather(Array.from({ length: 13 }, (_, i) => { const a = -0.75 + i / 12 * 2.7; return `${(Math.cos(a) * 60).toFixed(1)},${(Math.sin(a) * 60).toFixed(1)}`; }).join(' '), { n: 19, len: [8, 30], w: 9, dir: 3.9, flat: 1 });       // the dark side of a tube of 60
    U.strings = [[-34, -46], [30, -46]];
    U.pattern = [[-104, -54, 3], [-70, -24, 10], [-2, -16, 9], [96, -56, 3], [154, -24, 11]];
  }
  /* half shut, on principle. e: x, y, f 1 left / -1 right, open, slant, iris, look, wince, glow. dark: drawn white on ink */
  function moonEye(g, e) {
    const PAPER = e.on, { x, y, f, open } = e, on = e.dark ? PAPER : INK, W = 25, bag = () => line(g, [[-15, 23, 0.8], [2, 27.5, 3.4], [17, 21, 0.8]], on);       // up since the last eclipse
    at(g, x, y, 0, f, () => {
      if (e.wince > 0.5) { line(g, [[-25, -12, 1.6], [-2, -2, 7.4], [18, 4, 8.6, 1], [0, 8, 6.6], [-23, 17, 1.4]], on); return; }
      if (open < 0.08) { line(g, [[-W - 6, -2, 1], [-W, 3, 4], [-6, 9, 6.4], [W - 2, 4, 1.2]], on); for (const [a, b] of [[-26, 5], [-17, 9], [-7, 11]]) line(g, [[a, b, 3.4], [a - 6, b + 8, 0.8]], on); bag(); return; }
      const top = -4 - 15 * open, a = e.slant * 7, lid = () => { g.moveTo(-W, 1); g.bezierCurveTo(-W * 0.6, top - 3 - a * 0.4, W * 0.42, top - 1 + a, W, 6); }, path = () => { g.beginPath(); lid(); g.bezierCurveTo(W * 0.5, 17, -W * 0.52, 18, -W, 1); g.closePath(); };
      path(); g.fillStyle = e.glow || PAPER; g.fill(); g.save(); path(); g.clip();
      const r = 13.6 * e.iris, px = e.look.x * 11 * f, py = e.look.y * 7 + 1; dot(g, px, py, r, r * 1.1, INK); if (r > 6) twinkle(g, px - 2.6 * f, py - 3.4, 8 * e.iris, PAPER, 0.1); g.restore();
      g.beginPath(); path(); g.lineWidth = 3.2; g.strokeStyle = on; g.stroke(); g.beginPath(); lid(); g.lineWidth = 7.4; g.lineCap = 'butt'; g.strokeStyle = on; g.stroke();
      line(g, [[-W + 4, -2, 7.4], [-W - 8, -9, 5], [-W - 19, -19, 0.8]], on); line(g, [[-W + 2, 4, 5.4], [-W - 9, 2, 3.8], [-W - 18, -4, 0.8]], on);       // drawn on with a marker, every morning, in the dark
      if (!e.dark && open < 0.5) line(g, [[-W * 0.7, top - 8 - a * 0.3, 0.8], [0, top - 11.5 + a * 0.4, 3], [W * 0.7, top - 1 + a, 0.8]], on); bag();
    }, 1);
  }
  /* where the cloth gives: a few dry strokes in from the dark side, at shares of its length, so that they stay where they are when the arm gets longer */
  const creased = (c, z, n, color, side = -1, at0 = [[0.24, 0.5], [0.34, 0.34], [0.8, 0.44], [0.9, 0.3]]) => { for (const [u, l] of at0) { const i = Math.round(u * (z.length - 1)), [x, y, w] = z[i], [a, b] = n[i], P = (o, d, t) => [x + a * w * o * side - b * d, y + b * w * o * side + a * d, t]; line(c, [P(0.52, 0, 4.4), P(0.5 - l * 0.5, -w * 0.08, 3), P(0.5 - l, -w * 0.02, 0.6)], color); } };
  const wools = (seedy, k = DRY) => (c, z, n) => { creased(c, z, n, k.fold); for (let i = 2; i < z.length - 1; i += 4) { const u = hash(i * 13 + seedy) * 0.3, x = z[i][0] + n[i][0] * z[i][2] * u, y = z[i][1] + n[i][1] * z[i][2] * u; if ((i / 4 + seedy | 0) % 2) twinkle(c, x, y, 8 + 2 * hash(i * 5 + seedy), k.star, i); else dot(c, x, y, 2.6, 2.6, k.dot); } };
  function student(g, t, s) {
    const p = kid(s, t), calm = s.calm ? 0 : 1, blow = s.hurt * s.hurt, lit = clamp((s.morph || 0) * 6), hush = s.mood === 'idle' && !s.morph ? F.beat(t, 18.8, 3.6, 0.4, 0.1, 2.2) * calm * (1 - Math.min(1, p.bead * 2)) : 0;       // now and then the telescope looks back
    const breath = Math.sin(t * 1.1), hx = -34 + p.x + Math.sin(t * 0.47) * 4 * (1 - hush), hy = -188 + p.y - breath * 2 - s.beat * 2 + 8 * blow, size = 1.04 * p.size * (1 - blow * 0.05), pull = Math.max(p.lean, hush, lit), glass = Math.max(p.peek, hush, lit), white = tint(SKIN, PAPER, C.pale), gold = tint(SKY, PAPER, C.accent);
    const sc = [lerp(p.scope[0], 60, lit) + Math.sin(t * 0.6) * 2.4, lerp(p.scope[1], -96, lit) + breath, p.scope[2] * (1 + 0.1 * hush + 0.12 * lit)];
    g.save(); g.beginPath(); g.rect(-520, -1200, 1040, 1205); g.clip(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, -p.float);       // the desk begins at 0, and what is behind it stays behind it
    // ---- everything that hangs is being asked to come closer
    const T = p.turn * (1 - lit * 0.4) + Math.sin(t * 0.53) * 0.014, cT = Math.cos(T), sT = Math.sin(T), gx = ((sc[0] - hx) * cT + (sc[1] - hy) * sT) / size, gy = (-(sc[0] - hx) * sT + (sc[1] - hy) * cT) / size;
    const flow = (x, y, o) => { const d = clamp((y - 10) / 200), k = pull * clamp(d * 1.3) * 0.42; o[0] = lerp(x, gx, k) + Math.sin(t * 1.1 + y * 0.016) * 5 * d * (1 - pull * 0.6) + p.float * 0.02 * d; o[1] = lerp(y, gy, k * 0.7) - p.float * 0.16 * d; };
    const head = (fn) => at(g, hx, hy, T, size, fn);
    head(() => {
      for (const d of [-1, 1]) at(g, d * 76 - 2 + d * p.bun * 8, -107 + Math.sin(t * 1.7 + d) * 1.6 * (1 + p.bun * 2) - p.bun * 8, d * 0.2 + Math.sin(t * 1.3 + d) * 0.05 + p.bun * d * 0.3, 1.04 + pull * 0.04, () => { dot(g, 0, 0, 43, 43, INK); g.translate(d * 3, -4); wash(g, HAIR, DRY, WET, (k) => U.bun.fill(g, k.bun)); });
      U.back.fill(g, INK, flow); wash(g, HAIR, DRY, WET, (k) => U.backLn.fill(g, k.hair, flow));
    });
    // ---- body
    at(g, 0, breath * -1.6, 0, 1, () => wash(g, CLOTH, DRY, WET, (k) => {
      tube(g, [[112, -52, 70], [170, -14, 74], [p.elbow[0], p.elbow[1] + 34, 66]], INK, { w: [0, 0], per: [12, 15], inside: wools(3, k) }); if (p.float > 4) dangle(g, t, k); U.body.fill(g, INK); if (p.float > 4) for (const d of [-1, 1]) line(g, [[d * 184.5, 72, 4.2], [d * 185, 58, 3.6], [d * 182, 36, 2.4], [d * 177, 12, 0.6]], k.line);          // the line round the hem runs out on the body, it does not stop where that begins
      U.rim.forEach((q) => q.fill(g, k.line)); U.folds.fill(g, k.fold); for (const [x, y, r] of U.pattern) r > 5 ? twinkle(g, x, y, r, k.star, x) : dot(g, x, y, r, r, k.dot);
      U.hood.draw(g, k.hood, k.line);
      U.strings.forEach(([x, y], i) => { const w = Math.sin(t * 1.4 + i) * 3, ex = lerp(x + w, sc[0], pull * 0.34), ey = lerp(y + 28 + i * 5, sc[1], pull * 0.34) - p.float * 0.08; line(g, [[x, y, 3.8], [lerp(x, ex, 0.5) + w * 0.4, lerp(y, ey, 0.55), 3.6], [ex, ey, 3.4]], k.string); dot(g, ex, ey + 4, 5, 7, k.string); });
    }));
    // ---- head
    const seen = U.look(s, t, hx, hy);
    head(() => {
      const drop = Math.max(0, p.mouth.open + s.talk * 6 - 8) * 0.8, jaw = (x, y, o) => { const k = smooth(44, 94, y); o[0] = x; o[1] = y + drop * k; }, day = lerp(-104, 98, p.phase), veil = lerp(-92, 45, Math.max(p.veil, lit, hush * 0.9)), shadow = (x, y, a, fn) => { g.save(); g.translate(x, y); g.rotate(a); fn(); g.restore(); };
      const m = { ...p.mouth }; m.open += s.talk * 10 * Math.abs(Math.sin(t * 11)); if (hush) { m.w += 9 * hush; m.l -= 7 * hush; m.r -= 7 * hush; }
      wash(g, SKIN, DRY, WET, (k) => { const PAPER = k.on;
      U.face.draw(g, k.skin, INK, jaw); U.face.within(g, () => { if (k.sheen) U.sheen.fill(g, k.sheen); for (const [x, y, r] of U.craters) ring(g, x, y, r, 2.8, INK); const comb = () => { U.dark.fill(g, k.night); U.darkFe.fill(g, k.night); }; shadow(day, 0, 0, comb); if (veil > -86) shadow(0, veil, -1.68, comb); }, jaw);
      const look = { x: lerp(lerp(seen.x, p.lead[0], p.lead[2]), 0.2, lit) * (1 - hush), y: lerp(lerp(seen.y, p.lead[1], p.lead[2]), 0.1, Math.max(lit, hush)) }, shut = lit || hush > 0.05 || p.cross > 0.02 || p.seeing || s.mood === 'dying' ? 0 : Math.max(F.blink(t, 5.2), blow > 0.5 ? 1 : 0), glow = lit > 0.3 ? s.glow || PAPER : null;
      /* everything that is drawn on her: ink where the light falls, light where the shadow is, and it changes on the edge between the two */
      const features = (dark) => {
        const pen = dark ? PAPER : INK;
        [[-37, 4, 1], [37, 4, -1]].forEach(([x, y, f], i) => {
          if (i && p.bind > 0.5 && !lit) return; const o = lerp(lerp(p.eye[i], 0.94, hush), 1.1, lit) * (1 - shut);
          if (i) { g.lineWidth = 6.4; g.lineCap = 'butt'; g.strokeStyle = pen; g.beginPath(); g.arc(x + 3, y + 3, 36.5, 0.3, Math.PI + 0.68); g.stroke(); }       // from the eyepiece. nobody has told her
          if (p.seeing > 0.1) { dot(g, x, y, 30, 29, INK); dot(g, x, y, 26, 25, PAPER); star5(g, x, y, (19 + 9 * p.seeing) * (1 + 0.08 * Math.sin(t * 23 + i * 2) * calm), f * (0.2 + s.moodT * 1.6 * calm), INK, PAPER); } else moonEye(g, { x, y, f, open: o, slant: p.slant[i] * (1 - hush), iris: lerp(p.iris, 0.5, Math.max(lit, hush * 0.6)), look: { x: lerp(look.x, f, p.cross), y: lerp(look.y, 0.62, p.cross) }, wince: p.wince * (1 - lit), glow, dark, on: k.on });
          const b = p.brow[i], up = b[0] + s.talk * 3 + hush * 4, a = b[1]; if (!dark) line(g, [[x - f * 26, y - 25 - up - a * 8, 1], [x - f * 8, y - 31 - up, 5.6], [x + f * 20, y - 25 - up + a * 14, 2]], pen);
        });
        U.nose.fill(g, pen);
        g.save(); g.translate(-5, 66); if (dark) F.mouth(g, { ...m, lip: m.open < 5 ? 2 : 11 }, { ink: PAPER, throat: PAPER }); if (!dark || m.open >= 5) { F.mouth(g, m, { ink: INK, teeth: PAPER, tongue: PAPER }, { n: 7 }); if (m.grit > 0.5 && m.open > 7) bite(g, m, INK); } g.restore();       // the end of a smile that goes on in the dark is one line
      };
      features(false); if (day < 68) shadow(day, 0, 0, () => { U.dark.clip(g); g.translate(-day, 0); features(true); }); if (veil > -34) shadow(0, veil, -1.68, () => { U.dark.clip(g); g.rotate(1.68); g.translate(0, -veil); features(true); });
      if (p.shades > 0.05) shades(g, t, p.shades, k.on);
      });
      U.fringe.fill(g, INK, flow); wash(g, HAIR, DRY, WET, (k) => { U.shine.fill(g, k.hair); U.part.fill(g, k.hair); });
      if (p.bead > 0.1) { const u = (t * 0.42) % 1, r = 7 * p.bead * Math.min(1, u * 5); F.drop(g, -62 - 7 * Math.sin(u * 2.6), 2 + 74 * inCubic(clamp((u - 0.22) / 0.7)), r * (u > 0.94 ? (1 - u) * 16 : 1), Math.PI / 2, white, INK); }
      if (BT.Doodles && !(p.bind > 0.5 && !lit)) BT.Doodles.draw(g, t, LUNA(m, drop)); else if (BT.Doodles) BT.Doodles.draw(g, t, LUNA(m, drop, 1));
      if (p.sweat > 0.1) for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.5 + i * 0.27) % 1; F.drop(g, d * (104 + u * 56), -20 - i * 8 - Math.sin(u * 2.6) * 26 + u * u * 60, 7 * p.sweat * (1 - u * 0.5), d > 0 ? 0.5 + u : Math.PI - 0.5 - u, white, INK); }
    });
    // ---- the telescope
    const B = p.bind * (1 - lit), ox = lerp(sc[0] - 54, hx + (37 * cT - 4 * sT) * size, B), oy = lerp(sc[1] - 66, hy + (37 * sT + 4 * cT) * size, B);
    // a hand up in the air: that arm stands on the desk behind the telescope. And while one comes out of the glass hers holds it from behind, two are enough
    const up = s.mood !== 'dread' && p.hand[1] < sc[1] - sc[2], behind = up || (s.mood === 'attack' && s.moodT > 0.25 && s.moodT < 0.95); const held = p.hold > 0.8 && !up; if (behind || held) sleeveArm(g, t, p, up, held ? sc : null);
    g.save(); g.translate(0, p.float); wash(g, BRASS, DRY, WET, (k) => scope(g, t, ox, oy, sc[0], sc[1], sc[2], glass, s, lit, k)); g.restore();
    if (held) { if (!behind) clasp(g, sc, 'front'); } else if (!behind) sleeveArm(g, t, p);
    g.restore();
  }
  /* once she is off the ground one sees that the hoodie has an end, and what hangs out of it */
  function dangle(g, t, k) {
    for (const d of [-1, 1]) { const w = Math.sin(t * 2.3 + d * 1.3) * 7, x = d * 38 - 6, fx = x + d * 4 + w, fy = 196 + d * 5; for (const [q, c] of [[0, k.line], [7, INK]]) { line(g, [[x, 100, 38 - q], [lerp(x, fx, 0.5) - w * 0.3, 150, 34 - q], [fx, fy, 30 - q]], c); dot(g, fx + d * 9, fy + 9, 27 - q / 2, 15 - q / 2, c, d * 0.12); } line(g, [[fx + d * 9 - 20, fy + 14 - d * 2, 1.4], [fx + d * 9, fy + 17, 3.6], [fx + d * 9 + 20, fy + 14 + d * 2, 1.4]], k.line); }
    U.hem.draw(g, INK, k.line); line(g, [[-150, 78, 1], [-84, 97, 3.4], [0, 101, 3.8], [84, 97, 3.4], [150, 78, 1]], k.line);
  }
  /* clenched: cuts from lip to lip */
  function bite(g, m, ink) {
    const w = m.w, cy = 2 * m.top - (m.l + m.r) / 2, low = (m.top + m.open - (m.l + m.r) * 0.125) / 0.75, n = m.w > 26 ? 5 : 3;
    const up = (k) => { const v = 1 - k; return [w * (k * k - v * v) + 2 * v * k * (m.skew || 0) * w * 0.6, v * v * m.l + 2 * v * k * cy + k * k * m.r]; }, dn = (k) => { const v = 1 - k, a = v * v * v, b = 3 * v * v * k, c = 3 * v * k * k, d = k * k * k; return [w * (d - a + 0.95 * (c - b)), a * m.l + b * lerp(m.l, low, 0.98) + c * lerp(m.r, low, 0.98) + d * m.r]; };
    for (let i = 1; i <= n; i++) { const k = i / (n + 1); line(g, [[...up(k), 3.4], [...dn(k), 2.6]], ink); }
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
  /* seen from the wrong end: a bright ring, and a way down in it. you will be seeing more of it */
  function scope(g, t, x0, y0, x1, y1, r, peek, s, lit, k) {
    for (const d of [-1, 1]) line(g, [[x1 + d * r * 0.3, y1 + r * 0.8, 9], [x1 + d * 60, y1 + 170, 8]], k.leg);
    for (let i = 0; i < 4; i++) { const u = i / 4, x = lerp(x0, x1, u), y = lerp(y0, y1, u), q = lerp(28, r, Math.pow(u, 0.9)) + (i === 0 ? 9 : 0); dot(g, x, y, q + 4, q + 4, INK); if (i % 2 === 0) { dot(g, x, y, q, q, k.tube); at(g, x, y, 0, (q + 1) / 60, () => U.ray.fill(g, INK)); } else ring(g, x, y, q - 3, 2.6, k.glass); }
    dot(g, x1, y1, r + 9, r + 9, INK); dot(g, x1, y1, r + 5, r + 5, k.rim); g.lineWidth = 4.4; g.lineCap = 'butt'; g.strokeStyle = INK; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + t * 0.05, c = Math.cos(a), d = Math.sin(a); g.moveTo(x1 + c * (r + 6), y1 + d * (r + 6)); g.lineTo(x1 + c * (r - 6), y1 + d * (r - 6)); } g.stroke();       // a scale, as on everything one can be right with
    dot(g, x1, y1, r - 5, r - 5, INK); if (lit > 0.3) ring(g, x1, y1, r - 8, 6, s.glow || k.glint);
    const q = r - 14; for (const [a, w] of [[0.84, 9], [0.56, 7]]) ring(g, x1 - r * 0.04, y1 + r * 0.03, r * a, w, k.glass);       // and it goes on inside
    at(g, x1, y1, 0, q / 60, () => {
      line(g, [[-50, 12, 0.8], [-49, -20, 7.4], [-22, -47, 7.6], [10, -53, 0.8]], k.glint);
      // the page, very small, upside down
      if (peek < 0.5) at(g, 6 + s.look.x * 0.03, 12, 3.2, 1 - peek * 2, () => { g.strokeStyle = k.glint; g.lineWidth = 3.4; g.beginPath(); for (const a of [-8, 8]) { g.moveTo(a - 1, -23); g.quadraticCurveTo(a * 1.3, 0, a - 1, 23); g.moveTo(-23, a); g.quadraticCurveTo(0, a * 1.3, 23, a); } g.stroke(); });
      if (peek > 0.05) { const o = smooth(0.15, 0.9, peek), on = lit > 0.3 ? s.glow || k.glint : k.glint, lid = { ...CROSS, low: 1, rot: 0.3 }, two = { ink: INK, hot: INK, pale: on, accent: on, deep: INK };
        for (let i = 0; i < 5; i++) line(g, Array.from({ length: 6 }, (_, j) => { const u = j / 5, a = t * 1.1 + i / 5 * TAU - 2.2 * u, r = 46 * Math.pow(0.2, u); return [Math.cos(a) * r, Math.sin(a) * r, j ? 6 * o * (1 - u) : 0.6]; }), k.glint);
        for (const f of [1, -1]) moon(g, f * -22, f * 5 - 3, (f > 0 ? 15 : 12.5) * lerp(0.6, 1, o), lid, f, o * (1 - F.blink(t, 3.3)), 0.8, { x: 0, y: 0.3 }, 0, 0, two); }
    });
  }
  /* her hand round the rim of the telescope: four fingers over the edge of it on our side, the thumb behind. In two parts, the telescope goes in between. RIM: where on the rim */
  const RIM = -0.26;
  function clasp(g, sc, part, wrist) { const r = sc[2] + 9; at(g, sc[0] + r * Math.cos(RIM), sc[1] + r * Math.sin(RIM), RIM, -0.86, () => wash(g, SKIN, PALE, LIT, (q) => F.hold.wrap(g, q, { slim: 0.84, long: 0.8, wrist, part })), 0.86); }
  /* up: when she floats away one sees her elbow, and there the sleeve goes on, so it gets no line round its end. sc: the telescope, when her hand is on it */
  function sleeveArm(g, t, p, up, sc) {
    let [x, y] = p.hand, a = p.wrist; const [ex, ey] = p.elbow;
    if (sc) { const r = sc[2] + 9, c = Math.cos(RIM), d = Math.sin(RIM), qx = sc[0] + r * c, qy = sc[1] + r * d, k = smooth(0.8, 1, p.hold), u = lerp(((x - qx) * c + (y - qy) * d) / -0.86, -42, k), v = lerp(((y - qy) * c - (x - qx) * d) / 0.86, 54, k); clasp(g, sc, 'behind', [u * 1.15, v * 1.15]); x = qx - 0.86 * u * c - 0.86 * v * d; y = qy - 0.86 * u * d + 0.86 * v * c; a = Math.atan2(qx - x, y - qy); }
    const own = !sc && p.back > 0.5; if (own) { x -= 34 * Math.cos(a); y -= 34 * Math.sin(a); }       // on her own face we see the back of it: it is her left one, so the thumb is on the right, and the pointer, which is beside the thumb now, still ends where it did
    const c = Math.cos(a), d = Math.sin(a), wx = x - d * 8, wy = y + c * 8, h = sc ? lerp(a, Math.atan2(wx - ex, ey - wy), 0.8) : a, m = Math.cos(h), n = Math.sin(h);          // h: which way the end of the sleeve looks
    if (!sc) at(g, x, y, a, own ? -0.86 : 0.86, () => wash(g, SKIN, PALE, LIT, (q) => F.hand(g, p.fingers, q, { slim: 0.8, long: 1.16, shade: !own && c > 0.5, back: own, away: own })), 0.86);
    wash(g, CLOTH, DRY, WET, (k) => {
    tube(g, [[ex, ey, 70], [lerp(ex, wx, 0.5), lerp(ey, wy, 0.5), 58], [wx, wy, 50]], INK, { w: [1.8, 2.8], ink: k.edge, round: 1, blunt: 0.5, per: 10, inside: wools(8, k) }); line(g, [[wx - m * 25 + n * 10, wy - n * 25 - m * 10, 1], [wx + n * 22 * 0.1, wy, 3.4], [wx + m * 25 + n * 10, wy + n * 25 - m * 10, 1]], k.edge);
    }); if (up) tube(g, [[176, -8, 66], [ex, ey + 34, 62]], INK, { w: [0, 0] });
  }
  /* four fingers over the edge, and the rest is sleeve */
  function studentHand(g, t, s) {
    const p = kid(s, t), up = smooth(0, 1, Math.max(s.lift, clamp(p.float / 60))); if (up > 0.985) return;
    const q = beside(98, -5, 67), sill = sills(g), tap = (i) => { const u = ((t * 0.3 * Math.max(0.6, p.tap)) % 1) * 6 - (3 - i) * 0.5; return p.tap > 0.1 && u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; }, flop = Math.sin(t * 1.3) * 2.4;
    wash(g, SKIN, PALE, LIT, (skin) => F.grip(g, q.x, q.y, skin, { s: 0.58, slim: 0.84, lift: up, drum: tap, press: p.grip + s.hurt, over: (h) => sill(h, () => wash(h, CLOTH, DRY, WET, (k) => cuffed(h, [...(s.wide ? [[-1500, 200, 200]] : []), ...LONG(-640, 50, 200), [-420, 10, 190], [-300, -14, 176], [-200, -24, 160], [-138, -26 + flop, 142]], k.edge, (c, z, n) => creased(c, z, n, k.fold, 1, [[0.5, 0.5], [0.62, 0.36], [0.82, 0.3]])))) }));
  }
  /* a sleeve that ends in a cuff: its last bit is a band of its own. The inside of it is laid down twice, or the edge shows through where it bends */
  function cuffed(g, q, edge, inside, o = {}) {
    const cloth = o.cloth || INK; tube(g, q, cloth, { w: [3, 5], ink: edge, blunt: 0.34, step: 12, ...o }); tube(g, q.map(([x, y, w]) => [x, y, w - 7]), cloth, { w: [0, 0], blunt: 0.34, step: 12, ...o });
    tube(g, q, cloth, { w: [0, 0], blunt: 0.34, step: 12, ...o, inside: (c, z, n) => { inside(c, z, n); const i = z.length - 3; line(c, [[z[i][0] + n[i][0] * z[i][2] * 0.5, z[i][1] + n[i][1] * z[i][2] * 0.5, 1], [z[i][0] + (z[i][0] - z[Math.max(0, i - 1)][0]) * 0.9, z[i][1] + (z[i][1] - z[Math.max(0, i - 1)][1]) * 0.9, 5], [z[i][0] - n[i][0] * z[i][2] * 0.5, z[i][1] - n[i][1] * z[i][2] * 0.5, 1]], edge); } });
  }

  /* ================================================================ SPACE
     0,-196 is the middle of everything, and the only direction there is. It has not come alone: this was the observatory a minute ago. Three depths of it turn round the drain: dust (still), arms of light, and whatever was not
     screwed down. The edge of the desk is on its way as well. In the second round all of that has been eaten, and one sees whose mouth it was */
  const MID = [0, -196], RAD = 126;
  const swirl = (a0, r0, r1, turn, w) => { const o = [], n = 11; for (let i = 0; i <= n; i++) { const u = i / n, r = r0 * Math.pow(r1 / r0, u), a = a0 + turn * u; o.push(`${(Math.cos(a) * r).toFixed(0)},${(Math.sin(a) * r).toFixed(0)},${(w * Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.95)) * (0.35 + r / 420)).toFixed(1)}`); } return o.join(' '); };
  function paintFar(g, v) {
    const boil = BT.Ink.boil; BT.Ink.boil = 0; seed(113700); const Z = rnd(77); g.save(); g.beginPath(); g.rect(-560, -620, 1120, 632); g.clip(); g.fillStyle = C.ink; g.fillRect(-560, -620, 1120, 640); g.translate(MID[0], MID[1]);
    for (let i = 0; i < 7; i++) brush(swirl(i / 7 * TAU + Z.range(-0.2, 0.2), 160, 660, 1.9, 96 * Z.range(0.6, 1.2)), { rough: 3, step: 13, dry: 0.3, bristle: 7 }).fill(g, PLUM);
    for (let i = 0; i < 9; i++) brush(swirl(i / 9 * TAU + Z.range(-0.3, 0.3), 190, 600, 1.5, 9), { rough: 1.4, step: 13, dry: 0.4, bristle: 3 }).fill(g, '#2c1a72');
    for (let i = 0; i < 80; i++) { const a = Z() * TAU, r = Z.range(170, 470), q = 1 + 1.3 * Math.pow(Z(), 4); dot(g, Math.cos(a) * r, Math.sin(a) * r, q, q, i % 4 ? C.pale : C.accent); }
    g.restore(); BT.Ink.boil = boil;
  }
  /* the desk is coming too: its corners stand up, and what lay on them is being drawn out like gum */
  function paintGround(g, v) {
    const boil = BT.Ink.boil; BT.Ink.boil = 0; seed(113800); g.fillStyle = C.ink; g.fillRect(-560, 0, 1120, 12);
    for (const q of ['-560,14! -560,-40! -450,-34 -380,-52 -318,-96 -284,-150! -290,-96 -286,-52 -250,-34 -214,-50 -186,-84! -190,-44 -176,-16 -100,-4! 0,14!', '560,14! 560,-46! 450,-38 384,-58 330,-104 296,-164! 302,-104 300,-54 262,-32 226,-48 198,-80! 202,-42 188,-14 100,-4! 0,14!']) blot(q, { rough: 1.6 }).fill(g, C.ink);
    for (const q of ['-440,-27,1 -372,-43,6 -312,-86,4 -287,-134,.8', '-262,-28,1 -222,-38,5 -194,-66,.8', '440,-30,1 376,-49,6 322,-94,4 299,-146,.8', '274,-24,1 232,-36,5 204,-62,.8']) brush(q, { rough: 1, dry: 0.2 }).fill(g, C.hot);
    for (const k of [-1, 1]) gum(g, k, k < 0 ? 'ruler' : 'rail');
    for (const q of ['-330,-52,2 -306,-80,7 -292,-120,2', '342,-60,2 316,-90,7 300,-134,2', '-214,-34,1 -198,-50,5 -189,-74,1', '228,-32,1 210,-48,5 201,-72,1']) brush(q, { rough: 1.2, dry: 0.4, bristle: 2.6 }).fill(g, C.deep);
    BT.Ink.boil = boil;
  }
  /* k -1: a ruler that still stands on the desk, and its other end is in there already. 1: a rail of the dome, with its rivets */
  function gum(g, k, what) {
    const r0 = k < 0 ? 461 : 470, a0 = k < 0 ? 2.717 : -0.56, q = []; for (let i = 0; i <= 8; i++) { const u = i / 8, r = lerp(r0, 150, Math.pow(u, 0.9)), a = a0 + (k < 0 ? 1.05 : 0.8) * u * u; q.push([MID[0] + Math.cos(a) * r, MID[1] + Math.sin(a) * r, lerp(44, 3, Math.pow(u, 0.62))]); }
    tube(g, q, what === 'ruler' ? C.pale : C.deep, { w: [2, 5], ink: C.ink, step: 9, blunt: 0.4, inside: (c, z, n) => {
      const L = z.length, side = (i, u) => [z[i][0] + n[i][0] * z[i][2] * u, z[i][1] + n[i][1] * z[i][2] * u]; c.fillStyle = C.ink; c.beginPath(); for (let i = 0; i < L; i++) c.lineTo(...side(i, 0.18 + 0.05 * hash(i * 3))); for (let i = L - 1; i >= 0; i--) c.lineTo(...side(i, 0.6)); c.fill();
      if (what === 'ruler') for (let i = 1; i < L - 6; i++) line(c, [[...side(i, -0.55), 2.4], [...side(i, i % 4 ? -0.26 : -0.05), 2]], C.ink, 2.4); else for (let i = 1; i < L - 3; i += 3) dot(c, ...side(i, -0.16), Math.max(1.4, z[i][2] * 0.1), Math.max(1.4, z[i][2] * 0.1), C.accent);
    } });
  }
  /* what it has taken from the room. which: [draw, its box]. All of it about 100 across, lit from the middle of the picture */
  const LOOT = {
    exit: [(g) => { for (const q of ['-30,-20,2.4 -38,-44,2 -28,-60,.8', '28,-22,2.4 40,-42,2 36,-58,.8']) brush(q, { rough: 0.4 }).fill(g, C.pale); blot('-50,-24! 51,-26! 52,28! -49,28!', { rough: 0.8 }).fill(g, C.ink); form('-45,-20! 45,-22! 46,20! -45,22!', { w: [1.6, 3.6], rough: 0.7 }).draw(g, C.hot, C.ink); letters(g, 'EXIT', 0, 1, 34, 0, C.ink, 'Thick'); brush('-40,16,1 0,16,3 40,15,1', { rough: 0.4 }).fill(g, C.ink); }, [-56, -64, 58, 32]],
    clock: [(g) => {                                                  // two minutes to three. It has been for some time
      dot(g, 2, 3, 45, 45, C.ink); dot(g, 0, 0, 41, 41, C.hot); dot(g, 0, 0, 34, 34, C.ink); dot(g, 0, 0, 30, 30, C.pale); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 3 ? 23 : 20; line(g, [[Math.cos(a) * 27, Math.sin(a) * 27, i % 3 ? 3 : 5.4], [Math.cos(a) * r, Math.sin(a) * r, i % 3 ? 2.4 : 4.4]], C.ink); }
      line(g, [[-3, 0, 6], [15, -1.6, 5]], C.ink); line(g, [[0.4, 3, 5], [-3, -21, 3.4]], C.ink); dot(g, 0, 0, 4.4, 4.4, C.ink); brush(bow(37.5, 3.4, 4.7, 4, 0.5), { rough: 0.3 }).fill(g, C.pale); feather(Array.from({ length: 9 }, (_, i) => `${(Math.cos(-0.6 + i * 0.28) * 33).toFixed(1)},${(Math.sin(-0.6 + i * 0.28) * 33).toFixed(1)}`).join(' '), { n: 13, len: [5, 15], w: 5, dir: Math.PI + 0.9, flat: 1 }).fill(g, C.ink);
    }, [-46, -46, 50, 51]],
    bill: [(g) => { blot('-34,-44! 40,-46! 40,52! -32,50!', { rough: 1 }).fill(g, C.ink); form('-38,-48! 34,-50! 36,44! -36,46!', { w: [1.4, 4], rough: 1 }).draw(g, C.pale, C.ink); dot(g, 0, -20, 19, 19, C.ink); dot(g, 0, -20, 16, 16, C.hot); letters(g, 'MISSING', 0, 14, 16, 0, C.ink, 'Thick'); for (const y of [27, 36]) brush(`-22,${y},2 20,${y - 1},2`, { rough: 0.5 }).fill(g, C.ink); feather('36,-46 36,0 36,42', { n: 9, len: [6, 18], w: 7, dir: Math.PI, flat: 1 }).fill(g, C.ink); }, [-42, -54, 44, 56]],
    world: [(g) => { brush('0,-32,2 6,-56,2 -4,-74,1.6 4,-92,.6', { rough: 0.3 }).fill(g, C.pale); globe(g, 32, 'big', C); }, [-40, -96, 40, 40]],
    desk: [(g) => { for (const [w, c] of [[14, C.ink], [6.4, C.accent]]) { g.lineWidth = w; g.lineCap = 'round'; g.strokeStyle = c; g.beginPath(); for (const [a, b, x, y] of [[-34, 0, -44, 46], [34, 0, 44, 46], [-24, 4, -18, 38], [22, 4, 16, 38]]) { g.moveTo(a, b); g.lineTo(x, y); } g.stroke(); } form('-50,-12! 46,-14! 56,4! -56,6!', { w: [2, 4.4], rough: 0.7 }).draw(g, C.pale, C.ink); g.fillStyle = C.ink; g.fillRect(-52, 8, 104, 5); letters(g, 'x o', -8, -3, 17, 0, C.deep, 'Thick'); feather('50,-12 54,4', { n: 5, len: [14, 34], w: 5, dir: Math.PI, flat: 1 }).fill(g, C.ink); }, [-62, -20, 62, 56]],
    pencil: [(g) => { const f = form('-62,-9! 34,-10! 62,0! 34,10! -62,9!', { w: [2, 4.4], rough: 0.6 }); f.draw(g, C.accent, C.ink); f.within(g, () => { g.fillStyle = C.pale; g.fillRect(34, -12, 30, 24); g.fillStyle = C.hot; g.fillRect(-64, -12, 15, 24); g.fillStyle = C.ink; g.fillRect(-50, -12, 4, 24); g.fillRect(-46, 2, 80, 12); dot(g, 62, 0, 11, 8, C.ink); }); }, [-70, -16, 70, 16]],
  };
  const ORBIT = [['clock', -1, 0.96], ['exit', 1, 0.9], ['desk', -1, 1.05], ['world', 1, 0.86], ['bill', -1, 0.9], ['pencil', 1, 0.94]];       // on which side of it they come in: above and below nobody would see them
  function buildSpace() {
    seed(113200); S = { rot: 0, last: 0, sprites: [] };
    // the great swirl: log spirals, drawn with a brush that is nearly dry
    const Z = rnd(79), arms = (n, w, o, f = 0) => merge(...Array.from({ length: n }, (_, i) => brush(swirl(i / n * TAU + f + Z.range(-0.12, 0.12), 150 * Z.range(0.95, 1.2), 640, 2.2 * Z.range(0.85, 1.1), w * Z.range(0.7, 1.2)), o))); S.arms = arms(5, 34, { rough: 2.4, step: 13, dry: 0.4, bristle: 5 }); S.lit = arms(4, 11, { rough: 1.6, step: 13, dry: 0.3, bristle: 3.4 }, 0.5); S.thin = arms(3, 9, { rough: 1.2, step: 13, dry: 0.3, bristle: 3 }, 1.1);
    for (const k in LOOT) { const q = F.sprite((g) => { const b = BT.Ink.boil; BT.Ink.boil = 0; seed(113300 + k.length * 7); LOOT[k][0](g); BT.Ink.boil = b; }, LOOT[k][1], { still: true }); S[k] = q; S.sprites.push(q); }
    S.fangs = []; const e = Math.min(430, Math.max(190, Stage.view.r)), top = Stage.view.t, n = Math.max(4, Math.round(e / 62)), side = e > 250 ? 3 : 2, fang = (x, y, l, w) => { const a = Math.atan2(MID[1] - y, MID[0] - x); S.fangs.push([x, y, Math.cos(a), Math.sin(a), l, w]); };
    for (let i = 0; i < n; i++) { const u = lerp(-1, 1, (i + 0.5) / n); if (Math.abs(u) > 0.24) fang(u * e, top - 4, 34 + 66 * Math.abs(u) * clamp(e / 380) + 8 * hash(i * 7), e * 1.7 / n); } for (const k of [-1, 1]) for (let i = 0; i < side; i++) fang(k * (e + 4), lerp(top + 118, -84, i / (side - 1)), clamp((e - 170) * 0.6, 34, 128) * (1 + 0.14 * hash(i * 5 + k)), 92);
    L.far = Stage.layer(paintFar, 0.5); L.ground = Stage.crisp(paintGround);
  }
  /* seconds of turning, faster when it is angry. integrated, so a change of speed never jumps */
  function spin(t, s) {
    const dt = t - S.last, hit = s.mood === 'hurt' && s.moodT - held(voidHit(s.moodT, s)); S.last = t; const fast = hit !== false ? (hit < 0 ? 0 : hit < 0.34 && !s.calm ? -7 : 1.4) : { windup: 2.6, attack: 4, roar: 5, rattled: 2.2, dying: 0.5, crossed: 0.02 }[s.mood] || 1;
    S.pace = S.pace === undefined || dt < 0 || dt > 0.5 ? fast : lerp(S.pace, fast, 1 - Math.exp(-dt * (s.mood === 'crossed' || s.mood === 'hurt' ? 22 : 3))); if (dt > 0 && dt < 0.5) S.rot += dt * S.pace * (1 + s.enraged * 0.7); else if (!S.rot) S.rot = t; return S.rot;
  }
  function world(g, t, s) {
    const e = s.enraged, w = spin(t, s), night = e > 0.5, peep = g.canvas.width < 16; if (!night || peep) lay(g, L.far);
    if (e > 0 || s.hp < 0.7) { const q = E.late.find((x) => !x.ready); if (q) { q.bake(); q.ready = true; } }        // the second ring is painted when it starts to look likely, one picture a frame
    if (night) { g.fillStyle = C.ink; g.fillRect(-560, -620, 1120, 632); }
    at(g, MID[0], MID[1], 0, 1, () => {
      const arm = (q, v, a, c) => { g.save(); g.rotate(w * v + a); q.fill(g, c); g.restore(); }; arm(S.arms, 0.1, 0, night ? PLUM : C.deep); arm(S.lit, 0.13, 1, night ? C.deep : C.hot); arm(S.thin, 0.17, 2, night ? C.hot : C.accent);
      if (!night || peep) loot(g, t, w, s); if (night) maw(g, t, s); falling(g, w, e);
    });
    lay(g, L.ground); g.fillStyle = C.ink; g.fillRect(-560, 9, 1120, Math.max(0, Stage.view.b) + 60);
  }
  /* everything that was not screwed down, one thing behind the other, on the same way in. The nearer it gets the faster, the smaller and the longer: it is pulled by the end that arrives first */
  function loot(g, t, w, s) {
    const V = Stage.view, e = Math.min(400, Math.max(V.r, -V.l)), far = Math.hypot(e + 66, 130), z0 = clamp(e / 330, 0.72, 1), n = ORBIT.length;
    for (let i = 0; i < n; i++) {
      const [what, side, k] = ORBIT[i], u = ((w * 0.024 + i / n + 40) % 1), r = lerp(far, 160, Math.pow(u, 0.86)), a = (side < 0 ? 2.72 : -0.5) + 1.05 * u, x = Math.cos(a) * r, y = Math.sin(a) * r, q = u * u * u, own = what === 'pencil' ? a + Math.PI : 0.3 * Math.sin(w * 0.23 + i * 2) + side * 0.12;
      at(g, x, y, a, 1, () => { g.scale(1 + 1.7 * q, 1 - 0.5 * q); g.rotate(own - a); const z = k * z0 * lerp(1, 0.46, u); g.scale(z, z); S[what].draw(g); });
    }
  }
  /* round two: there has never been a wall behind it. All round the window there are gums, and teeth as large as doors, and they have time. They stay in the dark, for the ones that matter now are in the ring */
  const GUM = '#2e0b22';
  function maw(g, t, s) {
    const k = { windup: 1.12, attack: 1.3, roar: 1.2 }[s.mood] || 1, M = S.fangs.map(([x, y, c, d, l, w], i) => [x - MID[0], y - MID[1], c, d, l * (k + 0.05 * Math.sin(t * 0.9 + i * 1.3)), w * 0.5]);
    /* a tooth from its root to its point, a little bent, and how much of it: from u to v across */
    const tooth = (u, v, o) => { g.beginPath(); for (const [X, Y, c, d, l, w] of M) { const P = (z, q) => [X + c * z - d * q, Y + d * z + c * q], h = w + o, tip = l + o * 2.4; g.moveTo(...P(-30, u * h)); g.quadraticCurveTo(...P(l * 0.52, u * h * 0.98), ...P(tip, h * 0.16)); g.quadraticCurveTo(...P(l * 0.62, v * h * 0.66), ...P(-30, v * h)); g.closePath(); } };
    tooth(-1, 1, 5); g.fillStyle = C.ink; g.fill(); tooth(-1, 1, 0); g.fillStyle = C.deep; g.fill(); tooth(-0.62, 1, 0.8); g.fillStyle = PLUM; g.fill();
    for (const [o, c] of [[5, C.ink], [0, GUM]]) { g.beginPath(); for (const [X, Y, c, d, l, w] of M) { const r = w * 1.06 + o; g.moveTo(X + r * 1.1, Y); g.ellipse(X - c * w * 0.62, Y - d * w * 0.62, r * 1.1, r, Math.atan2(d, c), 0, TAU); } g.fillStyle = c; g.fill(); }
  }
  /* light on its way in */
  function falling(g, w, e) {
    const far = Math.hypot(Math.min(400, Stage.view.r) + 30, 230);
    const out = e > 0.5 ? (w * 0.6 % 34) : -1;                          // in phase two the stars go out one by one
    for (let i = 0; i < 12; i++) {
      if (i * 2 < out - 0.6) continue; const z = 0.05 + 0.035 * hash(i * 7), u = ((w * z + i * 0.61803) % 1), r = lerp(far, RAD * 0.9, Math.pow(u, 0.72)), a = i * 2.39996 + 1.5 * u * u + hash(i * 3), l = 14 + 52 * u * u, da = l / r * 0.5; if (Math.sin(a) * r > 190) continue;
      const x = Math.cos(a) * r, y = Math.sin(a) * r, col = i % 3 === 0 ? C.accent : C.pale;
      if (i * 2 < out) twinkle(g, x, y, 26 * (1 - (out - i * 2) / 0.6), C.pale, 0); else if (u < 0.36) twinkle(g, x, y, 8.5 + 2 * Math.sin(w * 4 + i), col, 0.2);
      else line(g, [[x, y, 5 + 2 * u], [Math.cos(a - da) * (r + l * 0.34), Math.sin(a - da) * (r + l * 0.34), 3.4], [Math.cos(a - da * 2) * (r + l * 0.75), Math.sin(a - da * 2) * (r + l * 0.75), 0.8]], col);
    }
  }
  /* ================================================================ HORIZON
     Disc space: 0,0 is the middle of the disc, which hangs at scene 0,-196 with radius RAD.
     There is a hoodie, and there is nobody in it. There is a way down, black, and at the far end somebody has left a light on over a desk and a chair.
     Two moons swim round that drain, their shadow is their lid. The hands are hers.
     In phase two the ring has teeth, all the way round, and the moons have climbed out to watch.
       eye      x, y, r 1: the moon as it is, up and low: how far the light reaches over its upper and its lower half (1 to the edge, 0 to the middle, -.4 not even there), rot
       pupil    0..1      lean: of the line between the two      lead x, y, how much: looks there and not at you      ouch 0..1 > <
       ring     tilt, flat 0 edge on .. 1 face on, wide      bend its two halves part ways      press 0 round .. .3 hit from below, less than 0 too tall      wob it shivers      jet it burps
       hand     wrist x, y, turn, curl of each finger, spread, thumb, size (0: it is not out)      planet [x, y, size], held 1 on the fingertip
       lamp     0..1 the light over the empty chair      kick how far somebody has pushed it      jaw how far the teeth are out (3: they meet), bite 0..1 so far, if it has any
       sign     0..1 it hangs out the sign, say what it says      gulp 0..1 something is on its way up      burp 0..1 it is here */
  const HALF = { x: 74, y: -30, r: 1, up: 0.06, low: 1, rot: 0.1 }, GLAD = { x: 74, y: -26, r: 1, up: 1, low: -0.14, rot: 0.12 }, FULL = { x: 74, y: -32, r: 1, up: 1, low: 1, rot: 0 }, CROSS = { x: 70, y: -22, r: 1.06, up: 0.2, low: 0.9, rot: 0.42 };
  /* A phone that lies across shows them only down to a point above the edge of the desk. low: how much of them is out of sight there. Upright and on a computer 0 */
  const low = () => (Stage.view.side ? Math.max(0, 6 - Stage.view.b) : 0);
  const VOID = {
    idle: {
      x: 0, y: 0, size: 0.96, wob: 0, tilt: -0.17, flat: 0.25, wide: 1, bend: 0, press: 0, eye: HALF, eye2: HALF, pupil: 0.62, ouch: 0, lean: -0.34, lead: [0, 0, 0], lamp: 1, kick: 0, jaw: 0, bite: 0, jet: 0, grip: 0,
      hand: [198, -120], elbow: [250, -44], turn: -0.12, curl: [0.02, 0.72, 0.82, 0.92], spread: 0.5, thumb: -0.8, big: 0.95, planet: [196, -290, 1], held: 1, cross: 0, zip: 0, bead: 0, sign: 0, say: 0, gulp: 0, burp: 0,
    },
    /* somebody else's moons, eaten like grapes. they go round once, and down */
    smug: (mt, t) => {
      const u = (mt / 1.15) % 1, k = clamp((u - 0.1) / 0.56), r = 176 * Math.pow(1 - k, 0.8), a = -0.06 + 5.2 * k * k, flick = Math.sin(clamp(u / 0.2) * Math.PI);
      return { size: 0.96 + (u > 0.66 ? 0.06 * Math.sin((u - 0.66) / 0.34 * Math.PI) : 0), y: -4, tilt: -0.24, eye: GLAD, eye2: GLAD, pupil: 0.5, hand: [190, -150 - 26 * flick], turn: -0.5 - 0.5 * flick, curl: [0.25, 0.3, 0.34, 0.4], thumb: -0.2, planet: [Math.cos(a) * r, -208 + Math.sin(a) * r * 0.8, u > 0.66 ? 0 : 0.12 + 0.88 * (1 - k)], held: 0 };
    },
    /* one finger round the rim, the way you make a wine glass sing */
    think: (mt, t) => { const a = -0.58 + Math.sin(t * 1.4) * 0.46; return { tilt: -0.1 + Math.sin(t * 1.4) * 0.04, wob: 0.25, eye: { ...HALF, up: 0.02, low: 0.5, rot: 0.02 }, eye2: { ...HALF, y: -38, r: 1.1, up: 0.72, rot: -0.12 }, pupil: 0.8, lean: 0.3, lead: [0.7, -0.7, 0.8], hand: [Math.cos(a) * 186 + 40, -196 + Math.sin(a) * 168 + 52], elbow: [258, -110], turn: -0.85, curl: [0.12, 0.7, 0.9, 1], thumb: -0.1, planet: [214, -60, 0.8], held: 0 }; },
    rattled: (mt, t) => ({
      x: Math.sin(t * 37) * 2.4, y: -8, wob: 0.7, tilt: 0.22 + Math.sin(t * 19) * 0.05, flat: 0.32, eye: { ...FULL, x: 86 }, eye2: { ...FULL, x: 86, y: -40, r: 1.14 }, pupil: 1, kick: Math.sin(t * 9) * 0.22, hand: [184, -172 + Math.sin(t * 34) * 2], turn: 0.16, curl: [-0.06, -0.03, 0, 0.05], spread: 1.25, thumb: -1.3, planet: [170 + 40 * mt, -300 - 60 * mt + 330 * mt * mt, 1], held: 0, grip: 1,
    }),
    /* nothing has ever come out of it before. every clock in there stops, the ring is bent, the lamp swings, and it holds on as long as it can. then time runs backwards, and out comes a chair */
    hurt: (mt, t, s) => { const f = voidHit(mt, s), hold = held(f), u = mt - hold, z = u < 0 ? 1 : 0, b = u < 0 ? 0 : Math.max(0, 1 - Math.max(0, u - 0.18 * f) * 3.4), k = smooth(0.36, 0.62, u), ring = Math.exp(-mt * 5) * Math.cos(mt * 21), q = Math.exp(-Math.max(0, u) * 6) * Math.cos(Math.max(0, u) * 24); return {
      x: -8, y: lerp(0, -10, z) - 16 * b, size: lerp(0.96, 0.98, z) + 0.09 * b, wob: 0.5 + 1.2 * b, tilt: lerp(-0.17, 0.12, z) - 0.3 * b, flat: 0.3 + 0.12 * b, bend: (0.2 + 0.24 * f) * (z ? ring : -0.7 * q * (1 - k)), press: (0.16 + 0.12 * f) * (z ? ring : -0.8 * q * (1 - k)), eye: F.mix({ ...FULL, x: 82 + 16 * b, y: -32 - 26 * b, rot: -0.3 }, HALF, k), eye2: F.mix({ ...FULL, x: 82 + 16 * b, y: -32 - 26 * b, rot: -0.3 }, HALF, k), pupil: 0.62 * k, ouch: 1 - smooth(0.2, 0.36, u), lead: [0, 0, 1 - k], lamp: 1, kick: (0.55 + 0.35 * f) * z * Math.cos(mt * 6), gulp: z * (0.4 + 0.6 * smooth(0, hold, mt)) * (0.8 + 0.4 * f), burp: b, jaw: 0,
      hand: [lerp(182, 118, k), lerp(-186, -92, k) + 26 * Math.sin(k * Math.PI)], elbow: [248, lerp(-70, -40, k)], turn: lerp(0.3, -0.9, k), curl: F.mix([0, 0.03, 0.06, 0.1], [0.3, 0.34, 0.4, 0.5], k), spread: lerp(1.1, 0.3, k), thumb: -0.6, planet: [230 + mt * 300, -260, 0.8 * z], held: 0, grip: 1,
    }; },
    /* office hours */
    dread: (mt, t) => ({
      x: -6 + Math.sin(t * 35) * 1.6, y: -10, size: 0.92, wob: 0.4, tilt: 0.08, flat: 0.2, eye: { ...FULL, y: -44 }, eye2: { ...FULL, y: -44 }, pupil: 1, lead: [0, 0.7, 0.4], lamp: 0, sign: 1, say: 0, hand: [186 + Math.sin(t * 35) * 1.6, -96], elbow: [250, -20], turn: -0.7, curl: [0.62, 0.66, 0.7, 0.76], spread: 0.35, thumb: -0.3, planet: [230, -300, 0], held: 0, grip: 1,
    }),
    /* come a little closer */
    windup: (mt, t) => { const c = 0.5 + 0.5 * Math.sin(t * 5.2); return {
      size: 1.1, y: 4, tilt: -0.08, flat: 0.3, wide: 1.04, lamp: 0, eye: CROSS, eye2: CROSS, lead: [0, 0.6, 0.3], hand: [184, -88], elbow: [252, -30], turn: -0.2, curl: [c * 0.95, 0.96, 1, 1.05], spread: 0.35, thumb: -0.15, big: 1.24, planet: [90, -150, 0], held: 0, grip: 1, 
    }; },
    /* the hand is wide open, and when it shuts, so does something else */
    attack: (mt) => ({
      size: track(mt, [[0, 1.1], [0.24, 0.94], [0.34, 1.22, 1], [0.8, 1.12], [1.2, 1]]), y: track(mt, [[0, 4], [0.24, -18], [0.34, 26, 1], [1.2, 0]]), tilt: track(mt, [[0, -0.08], [0.34, 0.12, 1], [1.2, -0.17]]), flat: track(mt, [[0.24, 0.3], [0.34, 0.5, 1], [1.2, 0.26]]), eye: { ...CROSS, up: 0.55, y: -34 }, eye2: { ...CROSS, up: 0.55, y: -34 }, lamp: 0, pupil: 0.8, bite: track(mt, [[0.22, -0.12], [0.34, 1, 1], [0.5, 0.94], [0.8, 0]]), lead: [0, 1, 0.8], hand: track(mt, [[0, [190, -120]], [0.24, [194, -206]], [0.36, [182, -112], 1], [1.1, [188, -140]]]), elbow: [248, -40], turn: track(mt, [[0, -0.2], [0.24, 0.12], [0.36, -0.44, 1]]), curl: F.mix([0, 0, 0.03, 0.08], [0.95, 1, 1, 1], smooth(0.32, 0.4, mt)), spread: lerp(1.1, 0, smooth(0.32, 0.4, mt)), thumb: lerp(-1.05, 0.62, smooth(0.32, 0.4, mt)), planet: [90, -150, 0], held: 0, grip: 1, wob: 0.5,
    }),
    roar: (mt, t) => ({
      y: -10 + Math.sin(t * 33) * 2, size: 1.12 + Math.sin(t * 21) * 0.012, wob: 0.9, tilt: Math.sin(t * 4) * 0.12, flat: 0.44, wide: 1.1, eye: { ...CROSS, y: -40, r: 1.16, up: 0.5 }, eye2: { ...CROSS, y: -40, r: 1.16, up: 0.5 }, pupil: 0.8, lamp: 0, jaw: 1.1 + Math.sin(t * 17) * 0.05, jet: 1, hand: [184, -224 + F.below(-224, 184)], turn: 0.08, curl: [0.2, 0.16, 0.2, 0.3], spread: 1.2, thumb: -1, big: 1.1, planet: [200, -380, 0], held: 0, grip: 1,
    }),
    /* there is a line across it. time has stopped, and this once it was not the one who stopped it */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.55], [0.3, 0.45]]); return {
      x: 24 * j - 6, y: 18 * j - 8, size: 1, tilt: lerp(-0.17, 0.52, j), flat: 0.24, wob: 0.8 * (1 - smooth(0.08, 0.3, mt)), eye: { ...FULL, x: 72, r: 1.12 }, eye2: { ...FULL, x: 72, r: 1.12 }, pupil: 1.1, cross: smooth(0.05, 0.16, mt), lamp: 1, kick: 0.5 * j, zip: 1, 
      hand: [190, -128], elbow: [244, -40], turn: track(mt, [[0.1, 0], [0.34, 0.5]]), curl: [-0.02, 0.06, 0.12, 0.2], spread: 1, thumb: -1.1, planet: [212, -330, 1], held: 0, grip: 1,
    }; },
    /* it leaves the way it came: smaller and smaller, apologising */
    dying: (mt, t) => ({
      x: noise1(t * 21, 3) * 4 * (1 - clamp(mt / 2)), y: track(mt, [[0, 0], [0.5, 18], [2.2, 84]]) - 0.6 * low() * smooth(0, 0.5, mt), size: track(mt, [[0, 0.96], [0.12, 1.12, 1], [0.24, 1.08], [0.6, 0.64, 1], [1.5, 0.5], [2.1, 0.34], [2.3, 0.42], [2.42, 0.001]]), wob: 0.6, tilt: track(mt, [[0, -0.17], [0.6, 0.14], [2.4, -1.2]]), flat: track(mt, [[0, 0.25], [2.4, 0.5]]), eye: mt < 0.24 ? FULL : { ...FULL, up: 0.4, rot: -0.44 }, eye2: mt < 0.24 ? FULL : { ...FULL, up: 0.4, rot: -0.44 }, pupil: 1, lead: [0, 0.3, 0.8], lamp: 0, 
      sign: smooth(0.3, 0.42, mt), say: 1, hand: [track(mt, [[0, 200], [0.6, 166], [2, 120]]), -196 + Math.sin(mt * 9) * 6], turn: 0.1 + Math.sin(mt * 9) * 0.42, curl: [0.02, 0.04, 0.08, 0.14], spread: 0.7, thumb: -0.9, big: track(mt, [[0, 1], [1.5, 0.7], [2.2, 0]]), planet: [230, -300, 0], held: 0, grip: 0,
    }),
  };
  const VOIDPART = {
    x: 'head', y: 'head', size: 'head', tilt: 'body', flat: 'body', wide: 'body', bend: 'eyes', press: 'eyes', wob: 'soft', eye: 'eyes', eye2: 'eyes', pupil: 'eyes', ouch: 'cut', lean: 'eyes', lead: 'eyes', cross: 'eyes', lamp: 'far', kick: 'far', jaw: 'face', bite: 'soft', zip: 'soft', jet: 'soft', grip: 'soft', hand: 'hand', elbow: 'elbow', turn: 'wrist', curl: 'fingers', spread: 'fingers', thumb: 'fingers', big: 'soft',
    planet: 'hand', held: 'soft', sign: 'face', say: 'cut', gulp: 'far', burp: 'far', bead: 'soft',
  };
  const VOIDTEMPO = { hurt: [3.2, 0, 1.5], crossed: [4, 0, 1.5, { hand: [1.6, 1.4], turn: [1.6, 2], planet: [1.2, 1] }], dread: [1.7, 0.3, 1.2], attack: [2.6, 0, 1.4], rattled: [1.6, 0.4, 1], windup: [1, 1.1, 1.1], roar: [1.5, 0.7, 1], dying: [1.8, 0, 1.3], smug: [1.2, 0.6, 1.1], idle: [0.85, 0.5, 1.15] };
  /* s.load, for something that has eaten galaxies: the eyes go round, it sweats into itself, and in the end it hugs its planet */
  function unease(p, n, h, t) {          // h: its hand is on the way to the planet, or has it. That goes in one go, however heavy the load is
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.55) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.54 + 0.2 * b, 0.66 + 0.2 * b), c * 0.9), j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.3, o = { ...FULL, r: 0.9 };
    return { ...p, x: lerp(p.x, -16, c), y: p.y + 4 * peek - 12 * c, size: p.size * (1 - 0.07 * c), tilt: lerp(p.tilt, 0.14, c), wob: Math.max(p.wob, 0.3 * c), eye: F.mix(p.eye, o, Math.max(b * 0.75, c)), eye2: F.mix(p.eye2, o, Math.max(b * 0.75, c)), pupil: Math.max(p.pupil, b), lead: F.mix(p.lead, [0, 1, 1], peek), bead: b, zip: Math.max(p.zip, b * 0.6), hand: F.mix(p.hand, [158 + j, -126], h), elbow: F.mix(p.elbow, [246, -44], h), turn: lerp(p.turn, -0.7, h), curl: F.mix(p.curl, [0.4, 0.4, 0.44, 0.5], h), spread: lerp(p.spread, 0.7, h), thumb: lerp(p.thumb, -0.6, h), hug: h, shake: j, grip: Math.max(p.grip, b * 0.5 + c * 0.5) };
  }
  function pit(s, t) { const p = E.pose(s, t); const n = E.nerve(t, s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0); return unease(p, n, clamp(E.arm(t, n > 0.8 ? 1 : 0)), t); }

  function buildHorizon() {
    seed(115000); E = { pose: mover(VOID.idle, VOID, VOIDPART, VOIDTEMPO), look: F.gaze(300), nerve: late(7, 1), arm: late(13, 1), at: [0, 0, 0], lamp: late(6.2, 0.09), swim: { from: 0, to: 0, t: -9, d: 1, mt: 9 }, planet: null, sprites: [] };
    const bake = (draw, box, o) => { const x = F.sprite(draw, box, { still: 1, ...o }); E.sprites.push(x); return x; };
    // the fire around it, seen from above: spun and flattened when drawn. two of them, before and after dinner. Clean rings, and a few dark streaks in them: without those nobody would see it turn
    const still = (n, fn) => (g) => { const b = BT.Ink.boil; BT.Ink.boil = 0; seed(n); fn(g); BT.Ink.boil = b; }, arcs = (g, list, color, o) => { for (const [r, a0, a1, w, fat] of list) brush(bow(r, a0, a1, w, fat), o).fill(g, color); }, drag = { rough: 1.4, step: 7, dry: 0.34, bristle: 3 }, wetly = { rough: 1.4, step: 7 };
    const disk = (rim, mid, core) => bake(still(115100, (g) => {
      ring(g, 0, 0, 232, 84, C.ink); ring(g, 0, 0, 255, 27, rim); ring(g, 0, 0, 225, 25, mid); ring(g, 0, 0, 202, 15, core);
      arcs(g, [[256, 0.2, 2, 13], [255, 2.5, 4, 15], [256, 4.6, 5.8, 12], [229, 0.9, 2.3, 7, 0.3], [224, 3.3, 4.9, 8, 0.6], [231, 5.4, 6.7, 6], [203, 1.6, 2.7, 5], [201, 4, 5.2, 5]], C.ink, drag); arcs(g, [[212, 0.3, 1.5, 7], [213, 2.9, 4.1, 8], [212, 4.9, 6, 6]], core, drag); arcs(g, [[242, 1.2, 2.2, 7], [241, 4.1, 5, 7], [272, 0.1, 1.1, 6], [273, 2.1, 3.3, 7], [271, 4.2, 5.2, 6]], mid, drag);
    }), [-284, -284, 284, 284]);
    // the light that got bent over the top: a ring of fire. The flames are few, and all of them lean the way it turns
    const halo = (mid, core, glint) => bake(still(115200, (g) => {
      const n = 15, flames = (o, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, h = Math.PI / n * 0.86 + o * 0.004, R = 160, r = R + [30, 16, 24][i % 3] + o * 1.7, P = (q, b) => [Math.cos(q) * b, Math.sin(q) * b]; g.moveTo(...P(a - h, R - 6)); g.quadraticCurveTo(...P(a - h * 0.1, R + (r - R) * 0.42 + o), ...P(a + h * 1.5, r)); g.quadraticCurveTo(...P(a + h * 0.96, R + (r - R) * 0.3), ...P(a + h, R - 6)); g.closePath(); } g.fill(); };
      const round = Array.from({ length: 41 }, (_, i) => `${(Math.cos(i / 40 * TAU) * 160).toFixed(1)},${(Math.sin(i / 40 * TAU) * 160).toFixed(1)}`).join(' '); feather(round, { n: 50, len: [12, 46], w: 17, flat: 1, curve: 0.4 }).fill(g, C.ink);
      flames(4, C.ink); ring(g, 0, 0, 148, 36, C.ink); feather(round, { n: 44, len: [8, 36], w: 9, flat: 1, curve: 0.4 }).fill(g, mid); flames(0, mid); ring(g, 0, 0, 157, 17, mid); ring(g, 0, 0, 143, 11, core); ring(g, 0, 0, 131, 7, glint);
      arcs(g, [[164, 0.7, 2, 8, 0.4], [165, 3.5, 5, 9, 0.5], [168, 2.4, 3.2, 6], [167, 5.5, 6.4, 7], [143, 1.9, 3.1, 4], [144, 4.7, 5.9, 4.4]], C.ink, drag); arcs(g, [[152, 0.2, 1.5, 7], [151, 2.5, 3.9, 8], [153, 4.4, 5.4, 7]], core, drag); arcs(g, [[136, 1, 2.2, 5], [137, 3.6, 4.9, 5]], glint, wetly);
    }), [-216, -216, 216, 216]);
    /* the way down. a spiral of this kind looks the same at every size, so turning it is falling into it: one set of strokes, drawn twice, one inside the other */
    seed(115400); const blade = (a0, w, r1, long, o) => brush(Array.from({ length: 10 }, (_, i) => { const u = i / 9, r = r1 * Math.pow(0.3, u), a = a0 - long * u; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)},${(w * r / 126 * Math.min(1, 0.08 + i * 0.4, 0.2 + (9 - i) * 0.4)).toFixed(1)}`; }).join(' '), o), five = (n) => [0, 1, 2, 3, 4].filter((i) => i % 2 === n - 1).map((i) => i / 5 * TAU);
    E.well = merge(...five(1).map((a) => blade(a + 0.6, 21, 119, 2.1, { rough: 1.2, step: 7, dry: 0.3, bristle: 2.6 }))); E.murk = merge(...five(2).map((a) => blade(a + 0.3, 46, 124, 2.3, { rough: 1.6, step: 7, dry: 0.3, bristle: 4 }))); E.spark = merge(...five(2).map((a) => blade(a + 0.9, 7, 121, 1.7, { rough: 0.8, step: 7, dry: 0.3, bristle: 2 })));
    // the shoulders of it, and what is printed on them
    E.body = form('-470,90! -446,10 -384,-38 -292,-68 -200,-92 -120,-114 -60,-98! 0,-84 60,-98! 120,-114 200,-92 292,-68 384,-38 446,10 470,90!', { w: [3, 6], shade: -1.57, rough: 1.2, step: 8 });
    E.stars = [[-300, -34, 13], [-190, -36, 14], [-104, -20, 11], [128, -46, 11], [312, -30, 13]];
    E.late = []; E.disk = [disk(C.deep, C.hot, C.accent), disk(C.deep, '#2c1a72', C.pale)]; E.halo = [halo(C.hot, C.accent, C.pale), halo(C.deep, '#2c1a72', C.pale)]; E.late.push(E.disk[1], E.halo[1]); E.sprites = E.sprites.filter((x) => !E.late.includes(x));
    E.planet = bake((g) => {                                            // Pluto. it never got over it, and now look
      const band = (a0, a1, w, c) => { g.beginPath(); g.ellipse(0, 0, 39, 11, 0, a0, a1); g.lineWidth = w; g.lineCap = 'round'; g.strokeStyle = c; g.stroke(); };
      band(0, TAU, 10, C.ink); band(0, TAU, 4.6, C.pale); dot(g, 0, 0, 29, 29, C.ink); dot(g, 0, 0, 25, 25, C.hot); g.save(); g.beginPath(); g.arc(0, 0, 25, 0, TAU); g.clip(); brush('-30,-9,8 0,-5,9 30,-11,7').fill(g, C.accent); dot(g, 34, 4, 26, 30, C.ink); g.restore(); ring(g, 0, 0, 27, 4.4, C.ink);
      band(0.12, Math.PI - 0.12, 10, C.ink); band(0.06, Math.PI - 0.06, 4.6, C.pale);
    }, [-50, -36, 50, 36]);
    E.folds = merge(...['-262,-60,3 -236,-20,13 -226,34,6|6', '-150,-84,3 -128,-44,12 -122,10,5|5', '-380,-20,3 -352,16,12 -346,60,6|5', '262,-58,3 240,-20,12 232,34,6|5', '150,-82,3 132,-46,11 128,0,5|5', '384,-18,3 356,18,12 350,60,6|5'].map((q) => { const [a, n] = q.split('|'); return bristles(a, { n: +n, w: 2.6 }); })); E.comb = feather('-440,26 -378,-28 -290,-58 -200,-83 -122,-104', { n: 34, len: [6, 26], w: 6, dir: 1.2, flat: 1 }); E.comb2 = feather('122,-104 200,-83 290,-58 378,-28 440,26', { n: 34, len: [6, 26], w: 6, dir: 1.9, flat: 1 });
    E.wide = Math.min(480, Math.max(280, Stage.view.r + 50)); E.gowns = cel(E.sprites, [C.hot, C.deep], (g, rim) => { E.body.draw(g, C.ink, rim); E.comb.fill(g, rim); E.comb2.fill(g, rim); E.folds.fill(g, rim === C.hot ? '#3a2290' : PLUM); for (const [x, y, r] of E.stars) twinkle(g, x, y, r, C.accent, x); }, [-E.wide, -124, E.wide, 100], 1);          // only as wide as the glass
  }
  /* a moon, R how big. the lid is its own shadow, so it wanes when it is bored and is new when it blinks. e, f 1 left / -1 right, k how far open, roll how far it has turned, hue the palette when it is not at home */
  const CRATERS = [[-0.62, 0.22, 0.17], [0.5, 0.6, 0.13], [0.6, -0.34, 0.14], [-0.16, -0.66, 0.12]];
  function moon(g, x, y, R, e, f, k, pupil, look, ouch, roll, hue = C) {
    const mid = (e.low - e.up) / 2, up = lerp(-mid, e.up, k), low = lerp(mid, e.low, k), edge = R + 1.6, c = Math.cos(roll), d = Math.sin(roll);
    dot(g, x, y, R + 5, R + 5, hue.ink); dot(g, x + 1.6, y + 2.2, R, R, hue.hot); dot(g, x - 0.8, y - 1, R - 0.6, R - 0.6, hue.pale); for (const [a, b, r] of CRATERS) dot(g, x + (a * c - b * d) * R, y + (a * d + b * c) * R, r * R, r * R * 0.86, hue.accent);
    if (ouch > 0.5) { for (const v of [-1, 1]) line(g, [[x - f * R * 0.52, y + v * R * 0.46, 2.6], [x - f * R * 0.05, y + v * R * 0.24, 7.4], [x + f * R * 0.44, y, 6.6]], hue.ink); return; }
    if (pupil > 0.05) { const px = x + look.x * R * 0.36, py = y + (low - up) * R * 0.34 + look.y * R * 0.26; twinkle(g, px, py, R * 0.5 * pupil, hue.ink, 0.3); dot(g, px, py, R * 0.17 * pupil, R * 0.17 * pupil, hue.ink); }
    at(g, x, y, e.rot * f, 1, () => { for (const [v, top] of [[up, 1], [low, 0]]) if (v < 0.97) for (const [o, col] of [[3.6, hue.ink], [0, hue.deep]]) {
      const h = v * R - o; g.beginPath(); g.ellipse(0, 0, edge, edge, 0, top ? Math.PI : 0, top ? TAU : Math.PI); g.ellipse(0, 0, edge, Math.abs(h), 0, top ? (h > 0 ? TAU : 0) : Math.PI, top ? Math.PI : h > 0 ? 0 : TAU, h > 0); g.fillStyle = col; g.fill();
    } });
  }
  const GLOW = { fill: BROWN, ink: C.ink, nail: C.ink, hi: C.pale, nails: true }, NIGHT = (c, z, n) => { for (let i = 2; i < z.length - 1; i += 3) { const u = hash(i * 13 + 4) * 0.32, x = z[i][0] + n[i][0] * z[i][2] * u, y = z[i][1] + n[i][1] * z[i][2] * u; if (i % 2) dot(c, x, y, 3, 3, C.pale); else twinkle(c, x, y, 10 + 2 * hash(i * 5), C.accent, i); } };
  /* where the empty hand is just now: x, y, turn, how far it has gone away, how far it sways */
  function wrist(t, p) { const away = 1 - Math.min(1, p.big / 0.95), sway = Math.sin(t * 0.9) * 5 * (p.grip ? 0.3 : 1); return [p.hand[0] + Math.sin(t * 0.7) * 4, p.hand[1] + sway + 300 * away, p.turn + Math.sin(t * 0.8) * 0.04, away, sway]; }
  /* her sleeve, up to a wrist at x, y. per: the night on it is counted by points, and they must not get more when the arm gets longer, or all the stars change places */
  function sleeve(g, t, p, rim, x, y, a) {
    const [, , , away, sway] = wrist(t, p), ex = p.elbow[0], ey = p.elbow[1] + sway * 0.5 + 300 * away, wx = x - Math.sin(a) * 14, wy = y + Math.cos(a) * 14, sx = 132, sy = 34 + 300 * away;
    cuffed(g, [[sx, sy, 118], [lerp(sx, ex, 0.66), lerp(sy, ey, 0.46) + 24, 112], [ex, ey, 96], [lerp(ex, wx, 0.55), lerp(ey, wy, 0.55), 82], [wx, wy, 68]], rim, NIGHT, { shade: Math.PI, round: 1, cloth: C.ink, per: [7, 7, 5, 4] });
  }
  /* her hand with nothing in it. returns the tip of the first finger */
  function reach(g, t, p, rim) {
    const [x, y, a] = wrist(t, p), k = 1.24 * Math.max(0.95, p.big), c = Math.cos(a), d = Math.sin(a);
    at(g, x, y, a, k, () => F.hand(g, { curl: p.curl, spread: p.spread, thumb: p.thumb, tuck: lerp(0.3, 1.05, smooth(0.1, 0.6, p.thumb)), lean: 0 }, GLOW, { long: 1.14, slim: 0.92, shade: c > 0.3, low: 12 * (1 - smooth(-0.5, 0.1, p.thumb)) }));
    sleeve(g, t, p, rim, x, y, a);
    const u = clamp(p.curl[0]), b = -0.294 * p.spread, l = 1.14 * (28 * Math.cos(u * 1.38) + 23 * Math.cos(u * 3.1)), tx = (-20 + Math.sin(b) * l) * k, ty = (-64 - Math.cos(b) * l) * k; return [x + tx * c - ty * d, y + tx * d + ty * c];
  }
  /* her hand round something at gx, gy. to: where its wrist belongs, in the space of the grip. k 0..1: from where the empty hand was to there. thing draws what she holds, between the two halves of the hand */
  function take(g, t, p, rim, grip, gx, gy, rot, to, k, o, thing) {
    const z = 1.18, [x, y] = wrist(t, p), c = Math.cos(rot), d = Math.sin(rot), a = lerp(((x - gx) * c + (y - gy) * d) / z, to[0], k), b = lerp(((y - gy) * c - (x - gx) * d) / z, to[1], k), m = 1 + 16 / Math.hypot(a, b), wx = gx + (a * c - b * d) * z, wy = gy + (a * d + b * c) * z, half = (part) => at(g, gx, gy, rot, z, () => grip(g, GLOW, { slim: 0.92, wrist: [a * m, b * m], ...o, part }));
    half('behind'); thing(); half('front'); sleeve(g, t, p, rim, wx, wy, Math.atan2(gx - wx, wy - gy));
  }
  /* what there is to see down there: a light on a long flex, a desk, and a chair. It has kept you a seat.
     Every so often the bulb goes, and when it comes back on something is not where it was. The chair that flies out when it is hit was this one: until the bulb goes again there is
     none. k 0..1 lit, a how far the lamp has swung: the light goes with it, the furniture does not */
  const SEAT = [0, 0, 1, 2, 0, 3], BULB = 6.6;
  function seat(g, t, k, a, dead) {
    if (k < 0.04) return; const every = BULB, u = t % every, n = Math.floor(t / every), who = n === E.took ? 4 : SEAT[n % SEAT.length], on = k > 0.5 && !dead && !(u < 0.16 || (u > 0.24 && u < 0.3) || u > every - 0.5 && u < every - 0.4 || u > every - 0.16);
    if (on) {
      at(g, 0, -122, a, 1, () => { g.fillStyle = C.accent; g.beginPath(); g.moveTo(-25, 57); g.lineTo(-58, 154); g.quadraticCurveTo(0, 178, 58, 154); g.lineTo(25, 57); g.closePath(); g.fill(); }); dot(g, -156 * Math.sin(a), 34, 41, 8, C.pale);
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
      g.fillStyle = on ? C.hot : C.deep; g.beginPath(); g.moveTo(-6, 36); g.lineTo(6, 36); g.lineTo(33, 58); g.lineTo(-33, 58); g.closePath(); g.fill();
    });
  }
  /* the inside: black, and a long way down. A thread that never stops falling, a few stars that will not make it, and the light at the end */
  function deep(g, t, w, i, vx, vy, p, lamp, dead, shut) {
    const r = 129 * (1 + 0.03 * p.gulp * Math.sin(t * 31)); dot(g, 0, 0, r, r, C.ink);
    if (!shut) { at(g, 0, 0, w * 0.26, 1, () => E.murk.fill(g, i ? '#571237' : '#2c1a72')); [1, 0.56].forEach((k, n) => at(g, vx * n * 0.6, vy * n * 0.6, w * (0.34 + 0.14 * n) + n, k * (1 + 0.5 * p.burp * n), () => { E.well.fill(g, i ? C.hot : C.deep); if (!n) E.spark.fill(g, i ? C.accent : C.hot); })); }
    if (!shut) for (let j = 0; j < 3; j++) { const u = (w * 0.17 + j * 0.618) % 1, r = 112 * Math.pow(0.4, u), a = j * 2.4 + 2.3 * u; twinkle(g, vx * u + Math.cos(a) * r, vy * u + Math.sin(a) * r, 11 * r / 112 + 1.5, C.pale, a); }
    at(g, vx, vy + 1, 0, 0.66, () => seat(g, t, p.lamp, lamp, dead));
  }
  /* phase two: it was never empty. it was hungry. the teeth are in the ring, all the way round, and there is nobody they belong to. k 1 out, 3 they meet */
  const TEETH = 17;
  function teeth(g, t, w, k, shiver) {
    const T = []; for (let i = 0; i < TEETH; i++) { const a = (i + 0.16 * hash(i * 5)) / TEETH * TAU - w * 0.05, l = Math.min(122, k * (33 + 11 * hash(i * 7) + 4 * Math.sin(t * 2.1 + i * 1.7)) + shiver * 5 * Math.sin(t * 38 + i * 2.3)), b = 0.15 + 0.02 * hash(i * 3); T.push([a, b, 133, 133 - l]); }
    const path = (e, o) => { g.beginPath(); for (const [a, b, R, r0] of T) { const r = r0 - o * 1.7, p = b + o / R, m = (R + r) / 2; g.moveTo(Math.cos(a - p) * R, Math.sin(a - p) * R); g.quadraticCurveTo(Math.cos(a - p * 0.5) * m, Math.sin(a - p * 0.5) * m, Math.cos(a + 0.05) * r, Math.sin(a + 0.05) * r); g.quadraticCurveTo(Math.cos(a + p * 0.62 * e) * m, Math.sin(a + p * 0.62 * e) * m, Math.cos(a + p * e) * R, Math.sin(a + p * e) * R); g.closePath(); } g.fill(); };
    g.fillStyle = C.ink; path(1, 5); g.fillStyle = C.pale; path(0.45, 0);       // the far side of every one is dark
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
    const size = p.size * (1 + breath * 0.012 + hush * 0.16 + s.beat * 0.015 - blow * 0.08), grown = clamp((e - 0.45) * 2), jaw = lerp(Math.max(p.jaw, grown * (1 + 0.12 * breath)) * (1 + s.talk * 0.4 * Math.abs(Math.sin(t * 9))) * (1 - 0.5 * p.zip), 3, p.bite * grown), vx = look.x * 13, vy = 6 + look.y * 8, lamp = E.lamp(t, p.kick + Math.sin(t * 1.1) * 0.05);
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, 0);
    const rim = dark ? C.deep : C.hot, away = 1 - Math.min(1, p.big / 0.95); at(g, 0, breath * 2 + 260 * away, 0, 1, () => { if (s.wide || Stage.view.r + 40 > E.wide || (Stage.view.side && s.mood === 'dying')) E.gowns.live(g, rim); else E.gowns[rim].draw(g); });
    if (size > 0.02) {
      if (p.jet > 0.04) jets(g, t, cx, cy, p.jet, p.tilt);
      const hum = s.talk * Math.sin(t * 34) * 0.035, wob = (p.wob + blow * 1.4 + s.talk * 0.35) * calm;
      at(g, cx, cy, 0, size, () => {
        const flat = p.flat + e * 0.24 + breath * 0.012, plate = (front) => { g.save(); g.rotate(p.tilt + Math.sin(t * 0.37) * 0.03); g.beginPath(); if (front) g.rect(-460, 0, 920, 420); else g.rect(-460, -420, 920, 421); g.clip(); g.rotate((front ? 1 : -1) * p.bend); g.scale(p.wide + hum, flat * p.wide); g.rotate(w * 0.9); E.disk[dark ? 1 : 0].draw(g); g.restore(); };
        // bent, the halves are each other's mirror image: cut along the line they are folded on, the ends of the bands always meet
        const hoop = (k, i, v) => { g.save(); g.rotate(-w * 0.22 * v); g.scale(k * (1 + 0.02 * wob * Math.sin(t * 19)), k); E.halo[i].draw(g); g.restore(); };
        g.scale(1 + 0.8 * p.press + 0.012 * wob * Math.sin(t * 23), 1 - p.press);
        if (dark) { const k = smooth(0.5, 0.8, e); hoop(1.38 * k, 0, -1.4); dot(g, 0, 0, 202 * k, 202 * k, C.ink); }      // in phase two there is a second ring, and night between the two
        plate(false); dot(g, 0, 0, 133, 133, C.ink); deep(g, t, w, dark ? 1 : 0, vx, vy, p, lamp, hurt && (s.moodT < 0.05 || (s.moodT > 0.12 && s.moodT < 0.17)), jaw > 1.7);
        if (jaw > 0.05) teeth(g, t, w, jaw, Math.min(1, blow + p.wob * 0.3) * calm); hoop(1, dark ? 1 : 0, 1);
        // ---- the moons
        const round = swim(t, s, idle && !hush && p.bead < 0.1, held(voidHit(s.moodT, s))), part = round - Math.floor(round), swap = Math.floor(round + 0.5) % 2, shut = p.ouch > 0.5 || hush > 0.02 ? 0 : Math.max(SWIMS[s.mood] ? F.blink(t, 4.7, 1.3) : 0, blow > 0.6 && !hurt ? 1 : 0), k = (1 - shut) * (1 - pulse(part, 0.02, 0.26, 0.74, 0.98)), li = p.lean + Math.sin(t * 0.61) * 0.07, lc = Math.cos(li), ld = Math.sin(li);
        const wide = (q) => (hush ? F.mix(q, { ...FULL, up: 0.8 }, hush) : dark && idle ? F.mix(q, CROSS, 0.75 * (1 - p.bead)) : q), here = [];
        for (const f of [1, -1]) {
          const q = wide(f > 0 ? p.eye : p.eye2), R = ((f > 0) !== !!swap ? 34 : 28) * q.r, a = (part > 0.5 ? part - 1 : part) * Math.PI, X = -f * q.x, Y = q.y - 14, c = Math.cos(a), d = Math.sin(a);
          const u = X * c, v = X * d * 0.66, x = u * lc - v * ld + look.x * 8, y = Y * lerp(1, 0.4, Math.abs(d)) + u * ld + v * lc + look.y * 7 + breath * 2;
          moon(g, x, y, R, q, f, k, Math.max(p.pupil, hush), { x: lerp(look.x, 1.1 * f, p.cross), y: lerp(look.y, 0.5, p.cross) }, p.ouch, a + f * 0.3); here.push([x, y, R]);
        }
        if (p.bead > 0.1) { const v = (t * 0.36) % 1, z = Math.pow(clamp((v - 0.3) / 0.7), 2), b = 3.7 + z * 5.4, r = lerp(112, 14, z); F.drop(g, Math.cos(b) * r, Math.sin(b) * r, 11 * p.bead * Math.min(1, v * 6) * (1 - 0.8 * z), z > 0.02 ? b + Math.PI / 2 + 0.3 : Math.PI / 2, C.pale, C.ink); }      // it sweats, and then it has that back
        plate(true);
        if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: here, mouth: [0, 62, 52], chin: [0, 112], brow: [0, -84, 54], top: [0, -118, 96, 66], k: 1.5 });
      });
      if (p.burp > 0.05) spit(g, t, cx + vx * size, cy + vy * size, size, p.burp);
    } else twinkle(g, cx, cy, 60 * Math.max(0, 1 - (s.moodT - 2.42) * 2.4), C.pale, t);
    // ---- the other hand
    const signs = size > 0.02 && p.sign > 0.03, pin = signs && p.sign > 0.6 && p.say < 0.5 && !away, pluto = (x, y, k) => at(g, x, y, -0.25 + Math.sin(t * 1.9) * 0.14, k * 1.2, () => { E.planet.draw(g); const q = (t * 1.4) % 1; dot(g, lerp(-16, 16, q), -2 + Math.sin(q * Math.PI) * 4, 4 * Math.sin(q * Math.PI), 5 * Math.sin(q * Math.PI), C.ink); });
    // the sign by its edge, between thumb and first finger
    if (pin) { const k = Math.max(0.06, p.sign), a = tilted(t), c = Math.cos(a), d = Math.sin(a); take(g, t, p, rim, F.hold.pinch, cx + (95 * c - 84 * d) * k, cy + 42 * size - 40 + (95 * d + 84 * c) * k, a - 0.72, [48, 82], smooth(0.6, 0.95, p.sign), { curl: 0.5 }, () => board(g, t, cx, cy, size, p)); return void g.restore(); }
    if (signs) board(g, t, cx, cy, size, p);
    // Pluto in the whole hand: the palm under it, the thumb on this side
    if (p.hug > 0.5) { const k = smooth(0.5, 1, p.hug), q = [lerp(E.at[0], 90, k) + p.shake, lerp(E.at[1], -206, k), lerp(E.at[2], 1, k)]; take(g, t, p, rim, F.hold.cup, q[0], q[1], -0.62, [12, 92], k, { r: 29 }, () => pluto(...q)); return void g.restore(); }
    const [px, py, pk] = p.planet, tip = away < 1 ? reach(g, t, p, rim) : [px, py];
    E.at = [lerp(px, tip[0], clamp(p.held)), lerp(py, tip[1] - 34 * pk, clamp(p.held)), pk]; if (pk > 0.04) pluto(...E.at);
    g.restore();
  }
  /* lost property: one chair */
  function spit(g, t, x, y, z, b) {
    E.took = Math.floor(t / BULB); const u = 1 - b;
    for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.5, r = 46 + 330 * Math.pow(u, 0.6) * (0.8 + 0.3 * Math.abs(hash(i * 3))); line(g, [[x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.5, 1], [x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.75, 12 * b], [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9, 1]], i % 2 ? C.accent : C.pale); }
    at(g, x - 60 * u, y - 380 * u + 420 * u * u, 2 + t * 5, 0.8 + 1.5 * u, () => chair(g));
  }
  function chair(g) { for (const [w, c] of [[17, C.ink], [8, C.accent]]) { g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = c; g.beginPath(); for (const p of [[[-20, -46], [-16, 0], [20, 0]], [[-16, 0], [-20, 40]], [[20, 0], [23, 40]], [[-19, -26], [-18, -26]]]) p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); } }
  const tilted = (t) => Math.sin(t * 7) * 0.05 - 0.03;
  /* it is a very polite sign */
  function board(g, t, x, y, z, p) {
    const k = p.sign, w = 96, sorry = p.say > 0.5, m = sorry ? 0.94 : 1, Y = y + (sorry ? 74 : 42) * z; for (const d of [-1, 1]) for (const [q, c] of [[7, C.ink], [3, C.accent]]) line(g, [[x + d * 5, y - 126 * z, q], [x + d * 62, Y + 6, q]], c);
    at(g, x, Y - 40, tilted(t), m * Math.max(0.06, k), () => { g.translate(0, 82); for (const [e, c] of [[7, C.ink], [0, C.pale], [-6, C.hot], [-10, C.pale]]) { g.fillStyle = c; g.fillRect(-w - e, -40 - e, w * 2 + e * 2, 80 + e * 2); } for (const d of [-1, 1]) { dot(g, d * 62, -33, 5, 5, C.ink); } letters(g, sorry ? 'SORRY' : 'CLOSED', 0, 5, sorry ? 39 : 35, 0, sorry ? C.deep : C.ink, 'Thick'); }, m);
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

  /* it has hold of the page the way she has */
  function bossHand(g, t, s) {
    s = leaving(s, t);
    const p = pit(s, t), up = smooth(0, 1, Math.max(s.lift, s.mood === 'dying' ? smooth(0.4, 1.2, s.moodT) : 0)); if (up > 0.985) return;
    const q = beside(118, -7, 75, -5), sill = sills(g), idle = s.mood === 'idle' ? 1 : 0, roll = (i) => { const u = ((t * 0.42) % 1) * 5.2 - (3 - i) * 0.42; return idle && u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; }, rim = s.enraged > 0.5 ? C.deep : C.hot;
    F.grip(g, q.x, q.y, GLOW, { s: Stage.view.side ? 0.62 : 0.74, slim: 0.86, claws: 1.3, lift: up, drum: roll, press: p.grip + s.hurt, over: (h) => sill(h, () => cuffed(h, [...(s.wide ? [[-1500, 430, 240]] : []), ...LONG(-620, 110, 240), [-430, 40, 230], [-310, -6, 204], [-204, -24, 176], [-138, -27, 152]], rim, () => {}, { shade: -1.2, cloth: C.ink })) });
  }

  /* ================================================================ PULL  (page space)
     telegraph: a ring of fire in the empty square, open in the middle, and everything next to it leaning in. Once somebody has written there it is plugged, and quiet.
     attack: the ring closes, the hole is there, swallows once, and shuts behind itself. A plugged one only coughs */
  const PULL = { dur: 1.35, leaves: 0.3, lands: 0.4, hold: 0.17 };
  function buildPull() { seed(116000); Q = { arcs: [brush(bow(47, 0, 1.75, 9, 0.7), { rough: 0.8, step: 3 }), brush(bow(47, 2.1, 3.85, 9, 0.7), { rough: 0.8, step: 3 }), brush(bow(47, 4.2, 5.95, 9, 0.7), { rough: 0.8, step: 3 })], thin: [brush(bow(40, 0.5, 2.3, 4, 0.7), { rough: 0.5, step: 3 }), brush(bow(40, 2.6, 4.4, 4, 0.7), { rough: 0.5, step: 3 }), brush(bow(40, 4.7, 6.5, 4, 0.7), { rough: 0.5, step: 3 })] }; Q.all = merge(...Q.arcs); Q.in = merge(...Q.thin); }
  function eddy(g, x, y, k, turn, a, b) { at(g, x, y, turn, k, () => { g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = C.ink; g.stroke(Q.all.p[BT.Ink.boil % Q.all.p.length]); Q.all.fill(g, a); }); at(g, x, y, -turn * 1.6, k, () => { g.lineWidth = 4; g.strokeStyle = C.ink; g.stroke(Q.in.p[BT.Ink.boil % Q.in.p.length]); Q.in.fill(g, b); }); }
  function telegraph(g, t, a) {
    a.cells.forEach((c, i) => {
      const z = c.size, busy = !c.mark, w = t * (Stage.calm ? 0.2 : 1.1) + i; if (busy) for (let j = 0; j < 4; j++) { const b = j / 4 * TAU + w; for (const [q, col] of [[5, C.ink], [0, C.hot]]) line(g, [0, 1, 2, 3, 4].map((n) => { const u = n / 4, r = z * lerp(0.92, 0.5, u), k = b + 1.25 * u; return [c.x + Math.cos(k) * r, c.y + Math.sin(k) * r, 0.6 + z * 0.1 * u + q * Math.min(1, u * 3)]; }), col); }
      eddy(g, c.x, c.y, z / 100 * (busy ? 1.02 - 0.07 * Math.pow(0.5 + 0.5 * Math.sin(t * 5), 3) : 0.92), t * (busy ? 2 : 0.3) + i, busy ? C.hot : C.deep, busy ? C.accent : C.pale);
    });
  }
  const attack = {
    dur: PULL.dur, hit: PULL.lands / PULL.dur,
    draw(g, p, a) {
      const t = p * PULL.dur, still = Stage.calm ? 0 : 1, d = t - PULL.lands;
      a.cells.forEach((c, i) => {
        const z = c.size; if (d < 0) { const k = clamp(t / PULL.leaves); eddy(g, c.x, c.y, z / 100 * lerp(1.04, c.mark ? 0.9 : 0.7, k * k), t * 6 + i, C.hot, C.accent); return; }
        if (c.mark) { const k = 1 - d / 0.22; if (k > 0.2) ring(g, c.x, c.y, z * lerp(0.62, 0.46, k), 9 * k, C.deep); return; }
        const open = d < 0.05 ? lerp(0.3, 0.7, d / 0.05) : d < PULL.hold ? 0.5 : lerp(0.5, 0.56, clamp((d - PULL.hold) / 0.25)), r = z * open * (1 - inCubic(clamp((t - PULL.dur + 0.24) / 0.22))); if (r < 0.6) return;
        const suck = clamp((d - 0.02) / 0.7), on = Math.sin(clamp(d / 0.74) * Math.PI); if (on > 0.05) for (let j = 0; j < 6; j++) { const b = (j + 0.3) / 6 * TAU, v = 0.3 + 0.7 * ((suck * 1.9 + j * 0.382) % 1); line(g, [0, 1, 2, 3, 4].map((n) => { const u = clamp(v - 0.5 + n * 0.13), r = z * lerp(1.5, 0.42, u), k = b + 1.5 * u * u; return [c.x + Math.cos(k) * r, c.y + Math.sin(k) * r, z * 0.14 * on * Math.sin((n + 0.3) / 4.6 * Math.PI)]; }), j % 2 ? C.deep : C.ink); }
        for (const [q, col] of [[1.46, C.ink], [1.32, C.hot]]) { g.beginPath(); for (let j = 0; j < 26; j++) { const b = j / 26 * TAU + t * 5 * still, w = (j % 2 ? 0.94 : 1.1) + 0.03 * Math.sin(b * 3 + t * 18); g.lineTo(c.x + Math.cos(b) * r * q * w, c.y + Math.sin(b) * r * q * w); } g.closePath(); g.fillStyle = col; g.fill(); }      // the same ring of fire, small
        dot(g, c.x, c.y, r * 1.14, r * 1.14, C.accent); dot(g, c.x, c.y, r * 1.02, r * 1.02, C.ink);
        if (d < 0.2) { const k = outCubic(d / 0.22); ring(g, c.x, c.y, z * lerp(0.6, 1.7, k), 1.6 + 8 * (1 - k), C.hot); }
      });
    },
  };

  /* ================================================================ */
  function build() { L = {}; wet.k.fill(0); wet.t = -1; wet.on = -1; buildRoom(); buildLuna(); buildSpace(); buildHorizon(); buildPull(); for (const k in L) if (k !== 'loud' && k !== 'tint') L[k].paint(); [...R.sprites, ...S.sprites, ...U.sprites, ...E.sprites].forEach((x) => x.bake()); }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...R.sprites, ...R.late, ...S.sprites, ...U.sprites, ...E.sprites, ...E.late].forEach((x) => x.free()); R = U = S = E = Q = L = null; }

  BT.Scenes = BT.Scenes || {};
  /* border: where black ends in the held pictures. Below the brown of the hand, for skin is paper there, and above the purple */
  BT.Scenes.astronomy = { moods: ['crossed'], palette: C, border: [0.31, 0.335], paw: (side) => (side ? [0.2, 0.6] : [0.08, 0.42]), build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat };
})(window.BT = window.BT || {});

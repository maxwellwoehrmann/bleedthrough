/* BLEEDTHROUGH: Gym. Dash across the desk (for now), and Coach Carnage, undefeated at dodgeball.

     MOVING   how anybody here gets from one pose into the next, arms with two bones, things that hang on other things
     COLOUR   the classroom takes on the colours of the gym, blow by blow
     HALL     the classroom: one baked layer, live speed lines, and the kid on the rope
     DASH     poses, then parts, then draw
     ARENA    the world: a poster that shouts, a scoreboard that adds up, the same kid on the same rope
     COACH    poses, then parts, then draw
     SPRINT   telegraph, attack and the dodgeball lane, in page space
   The echo: sweatband with two stripes, plaster across the nose, the missing tooth, the whistle, a body that cannot
   stop bouncing. Dash runs out of the picture. Coach Carnage runs into yours.
   Two hands each. One is on your page and belongs to the arm on the left, the other one acts. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, spatter, bristles } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner } = F, Stage = BT.Stage;

  const C = { ink: '#17100c', deep: '#1668c9', hot: '#f26a1b', accent: '#ffd91f', pale: '#fdf3e1' };
  const KID = { fill: PAPER, ink: INK, nail: PAPER, hi: PAPER }, TAN = { fill: C.hot, ink: INK, nail: C.pale, hi: C.pale };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const say = (g, str, x, y, size, turn, color, font = 'Hand') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  /* a dodgeball: rubber, pimpled, personally offended. squash > 0 flattens it along its x axis */
  function rubber(g, x, y, r, spin, c, o = {}) {
    const q = o.squash || 0; at(g, x, y, o.dir || 0, 1 - q * 0.45, () => {
      const e = o.edge || Math.max(2, r * 0.11); dot(g, r * 0.05, r * 0.07, r + e, r + e, c.ink); dot(g, 0, 0, r, r, c.fill);
      g.save(); g.beginPath(); g.arc(0, 0, r + e * 0.5, 0, TAU); g.clip(); g.fillStyle = c.ink; g.beginPath(); g.arc(0, 0, r + e, -0.75, 2.3); g.quadraticCurveTo(r * 0.36, r * 0.5, r * 0.72, -r * 0.66); g.fill(); g.restore();
      at(g, 0, 0, spin, 1, () => { const w = Math.max(1.4, r * 0.085); line(g, [[-r * 0.98, 0, w * 0.4], [-r * 0.4, r * 0.2, w], [r * 0.4, r * 0.2, w], [r * 0.98, 0, w * 0.4]], c.ink); line(g, [[0, -r * 0.98, w * 0.4], [r * 0.2, -r * 0.4, w], [r * 0.2, r * 0.4, w], [0, r * 0.98, w * 0.4]], c.ink); line(g, [[-r * 0.7, -r * 0.7, w * 0.4], [-r * 0.34, 0, w * 0.9], [-r * 0.7, r * 0.7, w * 0.4]], c.ink); });
      dot(g, -r * 0.42, -r * 0.46, r * 0.22, r * 0.13, c.hi, -0.7);
    }, 1 + q * 0.28);
  }
  const INKBALL = { ink: INK, fill: PAPER, hi: PAPER };
  const BALLS = [{ ink: C.ink, fill: C.hot, hi: C.pale }, { ink: C.ink, fill: C.accent, hi: C.pale }, { ink: C.ink, fill: C.deep, hi: C.pale }, { ink: C.ink, fill: C.pale, hi: C.pale }];

  let H = null, D = null, A = null, M = null, L = null;               // hall, Dash, arena, coach, layers
  let inWorld = false;

  /* ================================================================ MOVING
     A pose says where everything belongs, WAY says how it gets there: [seconds it waits, how hard it is pulled, how soon it is quiet again (1: no
     overshoot), how far it goes the wrong way first]. When the mood changes, the distance between what is on screen and what the new pose wants is let
     go like a spring, every part by itself: eyes first, then the head, the elbow, the hand, the wrist, and what hangs on a string last. The pose may
     go on moving meanwhile, so keyframes stay where they were put, and nothing ever pops. 'cut' is for props: there or not there */
  const WAY = {
    eyes: [0, 44, 0.9, 0], face: [0.03, 30, 0.6, 0], head: [0.035, 20, 0.48, 0.4], body: [0.055, 15, 0.52, 0.3], elbow: [0.015, 20, 0.6, 0.35], hand: [0.05, 19, 0.5, 0.55], wrist: [0.085, 21, 0.32, 0.7],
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
        let q = null; for (let i = 0; i < g.length; i++) { if (x[i] === 0 && v[i] === 0) continue; if (!q || two) q = spring(two ? w0 * (i ? 1.16 : 0.86) : w0, Math.min(1, z0 * quiet), step); const a = x[i], b = v[i]; x[i] = a * q[0] + b * q[1]; v[i] = a * q[2] + b * q[3]; if (Math.abs(x[i]) < 1e-4 && Math.abs(v[i]) < 1e-3) x[i] = v[i] = 0; g[i] += x[i]; }      // sideways and up arrive at different times: a hand moves in an arc
        out[k] = fold(goal[k], g);
      }
      return (now = out);
    }
    pose.since = 9; pose.mood = 'idle'; pose.from = 'idle'; return pose;
  }
  /* something that hangs on something else and is always late: (t, where the other one is) -> where this one is */
  function late(pull, quiet) { let x = null, v = 0, last = 0; const f = (t, to) => { const dt = t - last; last = t; if (x === null || dt < 0 || dt > 0.3) { x = to; v = 0; } else if (dt > 0) { const [a, b, c, d] = spring(pull, quiet, dt), o = x - to; x = to + o * a + v * b; v = o * c + v * d; } return x; }; f.kick = (n) => { v += n; }; return f; }
  /* the dark side of a limb: a belly of ink along the edge that is turned away from the lamp, and three long hairs of the brush that leave it and run
     along the limb. It narrows as the limb turns into the light, so it never jumps from one side to the other. For tube's `inside` */
  const HAIRS = [[0.1, 0.36, 0.15], [0.33, 0.4, 0.2], [0.6, 0.3, 0.13]];
  function lick(g, s, N, ink, k0 = 0.3, seedling = 3) {
    const n = s.length - 1; let c = 0; for (const q of N) c += q[0] * 0.6 + q[1] * 0.8; c /= n + 1; const side = c > 0 ? 1 : -1, k = k0 * smooth(0.04, 0.55, Math.abs(c)); if (k < 0.03 || n < 2) return;
    const go = (u, o) => { const f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), e = f - i, a = s[i], b = s[i + 1], w = lerp(a[2], b[2], e) * o * side; g.lineTo(lerp(a[0], b[0], e) + lerp(N[i][0], N[i + 1][0], e) * w, lerp(a[1], b[1], e) + lerp(N[i][1], N[i + 1][1], e) * w); };
    const edge = (u) => 0.52 - k * Math.pow(Math.sin(Math.PI * Math.pow(clamp(u, 0.001, 0.999), 0.8)), 0.8) * (1 + 0.12 * Math.sin(u * 9 + seedling));
    g.fillStyle = ink; g.beginPath(); go(0, 0.8); go(0.5, 0.8); go(1, 0.8); for (let i = 16; i >= 0; i--) go(i / 16, edge(i / 16)); g.closePath(); g.fill();
    for (const [a, L, d] of HAIRS) { const w = 0.05 + k * 0.05; g.beginPath(); for (let i = 0; i <= 8; i++) { const v = i / 8; go(a + L * v, lerp(edge(a), edge(a + L), v) + 0.03 - d * k * 2.2 * v * v); } for (let i = 8; i >= 0; i--) { const v = i / 8; go(a + L * v, lerp(edge(a), edge(a + L), v) + 0.03 - d * k * 2.2 * v * v + w * (1 - v) * (0.4 + v)); } g.closePath(); g.fill(); }
  }
  /* an arm of two bones, [[x, y, width], ...] each, drawn so that no line runs through a joint: the upper one, whatever it comes out of (sleeve), and the
     lower one over both. The elbow is a joint of the same skin */
  function limb(g, up, low, fill, ink, o = {}) {
    const w = o.w || [1.9, 5.4], inside = (i) => (q, s, N) => { if (o.under) o.under(q, s, N, i); if (o.dark !== 0) lick(q, s, N, ink, o.dark || 0.3, 3 + i * 11 + (o.seed || 0)); if (o.over) o.over(q, s, N, i); };
    tube(g, up, fill, { w, ink, round: 1, shade: 0.9, inside: inside(0) }); if (o.sleeve) o.sleeve();
    const n = up.length - 1, E = up[n], q = up[n - 1], L = Math.hypot(q[0] - E[0], q[1] - E[1]) || 1, r = E[2] * 0.42; tube(g, low, ink, { w, ink, round: 1, shade: 0.9 });
    tube(g, [[E[0], E[1], E[2] + 0.3], [E[0] + (q[0] - E[0]) / L * r, E[1] + (q[1] - E[1]) / L * r, E[2] + 0.5]], fill, { w: [0, 0], round: 1 }); tube(g, low, fill, { w: [0.9, 0], round: 1, inside: inside(1) });
  }
  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));

  /* ================================================================ COLOUR
     s.flood 0 is ink on paper, 1 is as loud as the coach's own gym. Six things change on the way, the biggest first and the skin last, each of them
     in one go: a wet front runs out from his face, where you hit him, with a dark rim, and is through in a fifth of a second */
  const WASH = [0.03, 0.2, 0.37, 0.54, 0.71, 0.88], REACH = [[70, 330], [90, 300], [130, 480], [60, 250], [80, 270], [10, 340]], BURST = 0, VEST = 1, ROOM = 2, TRIM = 3, HAIR = 4, SKIN = 5;
  const wet = { k: [0, 0, 0, 0, 0, 0], t: -1, at: null, on: -1 };
  function seep(g, t, s) {
    const f = s.flood || 0; if (t !== wet.t) {
      const dt = t - wet.t, jump = dt < 0 || dt > 0.3; wet.t = t; wet.on = -1;
      for (let i = 0, open = true; i < 6; i++) { const k = wet.k[i]; if (f < WASH[i]) wet.k[i] = 0; else if (jump) wet.k[i] = 1; else if (open && !(i === ROOM && L.loud.dirty)) wet.k[i] = Math.min(1, k + dt / 0.21); if (wet.k[i] > 0 && wet.k[i] < 1) wet.on = i; if (wet.k[i] < 0.6 && f >= WASH[i]) open = false; }      // one after the other, even if one blow was enough for three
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

  /* ================================================================ HALL */
  /* he went up in September. nobody has said he can come down. c: {pen, paper, skin, suit}. o: fear 0..1, look -1..1, wave 0..1, up (how far he has climbed), old */
  function ropeKid(g, t, x, y, k, c, o = {}) {
    const { pen, paper, skin, suit, legs } = c, w = o.fear || 0, swing = Math.sin(t * 0.9) * 0.045 + w * Math.sin(t * 17) * 0.015 + (o.blow || 0), slip = Math.sin(t * 1.3) * 2 + w * 9 - (o.up || 0) + (o.wave || 0) * 7, lag = Math.sin(t * 0.9 - 0.7);
    const both = (q, col) => { line(g, q.map((p) => [p[0], p[1], p[2] + 4.6]), pen); if (col !== pen) line(g, q, col); };
    at(g, x, y - 330, swing, 1, () => {
      const rope = (a, b) => { const n = Math.floor((b - a) / 15); line(g, [[0, a, 8], [0, (a + b) / 2, 8], [(b > 400 ? 5 * lag : 0), b, 8.5]], pen); for (let i = 0; i < n; i++) line(g, [[-3.4, a + i * 15 + 7, 1.8], [3.4, a + i * 15 + 2, 1.8]], paper); };
      rope(0, 500);
      at(g, 5 * lag * 0.8, 436, lag * 0.13, 1, () => { g.fillStyle = pen; g.beginPath(); g.moveTo(-37, -23); g.lineTo(35, -26); g.lineTo(38, 24); g.lineTo(-35, 27); g.fill(); g.fillStyle = o.old ? C.accent : paper; g.beginPath(); g.moveTo(-33, -19); g.lineTo(31, -22); g.lineTo(33.5, 20); g.lineTo(-31, 22.5); g.fill(); dot(g, 0, -15, 2.4, 2.4, pen); say(g, 'SINCE', 0, -4, 16.5, -0.04, pen, 'Display'); say(g, o.old ? '’86' : 'SEPT.', 0.5, 12, 17, -0.04, pen, 'Display'); });
      g.translate(0, 330 + slip); g.scale(k, k);
      // legs round it, body against it, and the rope in front of that
      both([[7, 16, 11], [24, 27 - w * 3, 10], [6, 43, 8]], legs); both([[2, -13, 17], [6, 4, 19], [3, 19, 16]], suit); g.save(); g.scale(1 / k, 1 / k); line(g, [[0, -24, 11], [0, 30, 11]], paper); rope(-26, 36); g.restore();
      both([[-1, 17, 11], [-18, 29 + w * 3, 10], [-2, 46, 8]], legs); for (const [a, b, r] of [[7, 47, -0.5], [-6, 50, 0.5]]) { dot(g, a, b, 9.4, 6, pen, r); dot(g, a, b - 0.6, 6.8, 3.4, paper, r); }
      if (o.old) beard(g, t, pen, paper, w);
      // the head sits beside the rope, and he would like it to stay there
      const hx = 7 + Math.sin(t * 1.1) * 0.8, hy = -40; dot(g, hx + 0.8, hy + 1, 17.6, 17.2, pen); dot(g, hx, hy, 14.6, 14.2, skin); if (o.old) line(g, [[hx - 13, hy + 4, 4], [hx - 6, hy + 11, 9], [hx + 3, hy + 9, 6], [hx + 10, hy + 11, 9], [hx + 14, hy + 3, 4]], paper);
      const b = (t % 3.7) < 0.12 && w < 0.5 ? 0.1 : 1, e = 4.9 + w * 1.3; for (const d of [-5.4, 4.6]) { dot(g, hx + d, hy - 1, e + 1.8, (e + 1.8) * Math.max(0.3, b), pen); dot(g, hx + d, hy - 1, e, e * b, PAPER); if (b > 0.5) dot(g, hx + d + (o.look || 0) * 2.4, hy - 0.2 + (o.wave ? 1 : 0), 2 - w * 0.6, 2.1 - w * 0.6, pen); }
      line(g, [[hx - 13, hy - 9, 3], [hx - 3, hy - 14.5, 8], [hx + 14, hy - 8, 3]], pen); line(g, [[hx - 5, hy - 14, 5], [hx - 8, hy - 21, 0.6]], pen); line(g, [[hx + 2, hy - 15, 5], [hx + 3, hy - 23, 0.6]], pen);
      if (w > 0.4) dot(g, hx, hy + 8, 2.6 + w * 1.2, 2 + w * 2.4, pen); else line(g, [[hx - 4, hy + 9.4, 0.8], [hx, hy + 7.6, 2], [hx + 4, hy + 9.4, 0.8]], pen);
      // hands. one of them can wave, for as long as the other one agrees
      const v = o.wave || 0, wv = Math.sin(t * 17) * 5 * v; both([[9, -9, 8], [lerp(21, 27, v), lerp(-14, -22, v), 7], [lerp(3, 31, v) + wv, lerp(-20, -47, v), 6]], suit); dot(g, lerp(1, 32, v) + wv, lerp(-20.5, -50, v), 7.4, 6.8, pen); dot(g, lerp(1, 32, v) + wv, lerp(-20.5, -50, v), 4.8, 4.2, skin);
      both([[-6, -7, 8], [-18, -11, 7], [-2, -9 + v * 3, 6]], suit); dot(g, 0, -9 + v * 3, 7.4, 6.8, pen); dot(g, 0, -9 + v * 3, 4.8, 4.2, skin);
    });
  }
  /* 1986 */
  function beard(g, t, pen, paper, w) {
    const a = Math.sin(t * 1.4) * 4, b = Math.sin(t * 1.4 - 0.6) * 7, q = (e, c) => { g.beginPath(); g.moveTo(-7 - e, -36); g.bezierCurveTo(-15 - e, -18, -12 + a - e, 10, -9 + b - e, 36 + e); g.lineTo(-2 + b, 27 + e); g.lineTo(3 + b, 47 + e * 1.4); g.lineTo(8 + b, 29 + e); g.lineTo(16 + b + e, 38 + e); g.bezierCurveTo(20 + a + e, 8, 27 + e, -14, 21 + e, -36); g.closePath(); g.fillStyle = c; g.fill(); };
    q(2.8, pen); q(0, paper); for (const [x, y, n] of [[-2, -14, 34], [6, -18, 44], [14, -12, 32]]) line(g, [[x, y, 0.5], [x + a * 0.6 + 1, y + n * 0.5, 2.2], [x + b * 0.8, y + n, 0.4]], pen);
  }
  const KIT = { pen: INK, paper: PAPER, skin: PAPER, suit: PAPER, legs: INK }, LOUD = { pen: INK, paper: PAPER, skin: C.hot, suit: C.deep, legs: C.deep }, GREY = { pen: C.ink, paper: C.pale, skin: C.hot, suit: C.deep, legs: C.deep };
  /* everything on the walls. n: null for ink on paper, or the palette */
  function paintHall(g, v, n) {
    g.beginPath(); g.rect(-560, -620, 1120, 623); g.clip(); seed(81000); const board = n ? C.pale : PAPER, hot = n ? C.hot : PAPER, gold = n ? C.accent : PAPER, deep = n ? C.deep : INK, white = n ? C.pale : PAPER;
    // backboard, and the ball that has been up there since the gym opened. it is so happy
    at(g, 186, -292, 0.07, 1.16, () => {
      brush('0,-120,13 -2,-60,12', { rough: 0.5 }).fill(g, INK); form('-66,-62! 66,-62! 66,30! -66,30!', { w: [4, 9], rough: 0.6 }).draw(g, board, INK); brush('-31,16,7 -31,-32,7! 31,-32,7! 31,16,7', { rough: 0.3 }).fill(g, n ? C.hot : INK);
      brush('-20,26,9 0,28,10 20,26,9', { rough: 0.3 }).fill(g, INK); for (const [w, c] of [[14, INK], [5.6, hot]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.ellipse(0, 36, 38, 9, 0, Math.PI, TAU); g.stroke(); }
      dot(g, 4.4, 8, 32, 32, INK); dot(g, 3, 6, 27, 27, hot); g.save(); g.beginPath(); g.arc(3, 6, 29, 0, TAU); g.clip(); g.fillStyle = INK; g.beginPath(); g.arc(3, 6, 32, -0.7, 2.2); g.quadraticCurveTo(17, 22, 24, -12); g.fill(); brush('-26,-14,1 -12,-7,3.4 -11,10,3.6 -21,26,1', { rough: 0.3 }).fill(g, INK); brush('-12,-24,1 2,-13,3.6 19,-20,1', { rough: 0.3 }).fill(g, INK); g.restore(); dot(g, -9, -10, 5.6, 3.2, white, -0.7); for (const d of [-6, 9]) brush(`${d - 5},4,2 ${d},-2.4,4.2 ${d + 5},4,2`, { rough: 0.2 }).fill(g, d < 0 ? INK : INK); brush('-8,12,1.6 2,20,4.6 13,11,1.6', { rough: 0.2 }).fill(g, INK);
      for (const [w, c] of [[14, INK], [5.6, hot]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.ellipse(0, 36, 38, 9, 0, 0, Math.PI); g.stroke(); }
      for (let i = 0; i < 5; i++) { const x = -34 + i * 17, z = x * 0.62; for (const d of [-1, 1]) { const X = x + d * 15, Z = X * 0.52; if (Math.abs(X) > 42) continue; brush(`${x},45,4.4 ${lerp(x, X, 0.52) * 0.9},62,3.8 ${Z},80,3`, { rough: 0.2 }).fill(g, INK); } if (i % 2) brush(`${z},78,3.4 ${z * 0.94},90,1.4`, { rough: 0.2 }).fill(g, INK); }
    });
    // left wall: encouragement
    at(g, -297, -270, -0.05, 1, () => { form('-56,-58! 56,-60! 57,54! -55,56!', { w: [2.6, 7], rough: 0.7 }).draw(g, gold, INK); say(g, 'NO PAIN', 0, -33, 21.5, 0, INK, 'Display'); say(g, 'NO PAIN', 0, -6, 21.5, 0, INK, 'Display'); say(g, '(please)', 0, 27, 23, -0.05, INK); });
    for (let i = 0; i < 6; i++) brush(`-376,${-138 + i * 24},9 -320,${-137 + i * 24},10 -262,${-139 + i * 24},9`, { rough: 0.5 }).fill(g, i % 2 ? white : hot); for (const x of [-372, -266]) brush(`${x},-154,12 ${x + 1},-80,13 ${x},10,12`, { rough: 0.5 }).fill(g, white);
    // right wall: the cup, with a lamp of its own
    blot('286,-400! 340,-400! 398,-34! 244,-30!', { rough: 1.6 }).fill(g, n ? C.deep : PAPER);
    at(g, 308, -112, 0.03, 1.12, () => { form('-30,-56! 30,-56! 24,-18 8,-2! 8,20! 26,28! 26,40! -26,40! -26,28! -8,20! -8,-2! -24,-18', { w: [2.6, 7], rough: 0.5 }).draw(g, gold, INK); blot('13,-56! 30,-56! 24,-18 8,-2! 8,20! 26,28! 26,40! 8,40! 3,0', { rough: 0.6 }).fill(g, INK); for (const d of [-1, 1]) brush(`${d * 29},-48,7 ${d * 48},-43,8 ${d * 42},-21,8 ${d * 22},-17,6`, { rough: 0.3 }).fill(g, INK); say(g, '9th', -8, -36, 21, 0, INK, 'Display'); });
    form('272,-66! 366,-68! 372,8! 266,8!', { w: [2.6, 7], rough: 0.7 }).draw(g, white, INK); say(g, 'of 8', 318, -38, 26, 0.02, INK);
  }
  function buildHall() {
    seed(80900); H = {}; const R = rnd(80), q = [];
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, r = (i % 2 ? R.range(236, 272) : R.range(186, 212)) * (a > 1.9 && a < 3.45 ? 0.74 : 1); q.push(`${(Math.cos(a) * r).toFixed(1)},${(-196 + Math.sin(a) * r * 0.86).toFixed(1)}!`); }
    H.burst = merge(blot(q.join(' '), { rough: 1.6 }), blot('-262,-420! -130,-420! -110,-330! -118,-240! -146,-196! -158,-214! -176,-178! -190,-206! -212,-176! -218,-208! -250,-190! -240,-236! -276,-262! -246,-296! -290,-330! -252,-352!', { rough: 1.4 }));      // and one torn window for whoever is on the rope
    seed(81400); const floor = [[], []]; for (let i = 0, y = 26; y < 700; y += 30, i++) for (const d of [-1, 1]) floor[i % 3 === 1 ? 0 : 1].push(brush(`${d * 236},${y},1 ${d * 320},${y + 2},5.6 ${d * 430},${y},1.6`, { rough: 0.9, step: 12 })); floor[0].push(brush('-480,3,4 -240,2,5 -60,3,3 180,2,5 480,3,4', { rough: 1.2 })); H.floor = floor.map((q) => merge(...q));      // a floor with lines on it. drawn live, so that the two painted walls stay small
    L.hall = Stage.layer((g, v) => paintHall(g, v, null), 0.45); L.loud = Stage.layer((g, v) => paintHall(g, v, C), 0.45);
  }
  /* the room itself. still 0..1: nothing in it dares to move */
  function classroom(g, t, s) {
    inWorld = false; seep(g, t, s); if (L.loud.dirty && ((s.flood || 0) > 0.02 || (s.mood === 'idle' && s.moodT > 1.2))) L.loud.paint(); const still = D.still || 0;
    g.fillStyle = INK; g.fillRect(-520, -560, 1040, 1800); wash(g, BURST, PAPER, C.accent, (c) => H.burst.fill(g, c));
    if (!s.calm) {                                                    // speed lines, re-ruled seven times a second
      const k = still > 0.5 ? 0 : BT.Ink.boil, n = 26; g.fillStyle = INK; g.beginPath();
      for (let i = 0; i < n; i++) { const a = (i + 0.5 * F.hash(i * 7 + k * 31)) / n * TAU, r = 128 + 50 * Math.abs(F.hash(i * 3 + k * 17)) + still * 46, w = 0.012 + 0.02 * Math.abs(F.hash(i * 5 + k)); g.moveTo(Math.cos(a) * r, -196 + Math.sin(a) * r * 0.86); g.lineTo(Math.cos(a - w * 1.5) * 280, -196 + Math.sin(a - w * 1.5) * 250); g.lineTo(Math.cos(a + w * 1.5) * 280, -196 + Math.sin(a + w * 1.5) * 250); }
      g.fill();
    }
    g.fillStyle = INK; g.fillRect(-520, 2, 1040, 1300); H.floor.forEach((q, i) => wash(g, ROOM, PAPER, i ? C.hot : C.accent, (c) => q.fill(g, c)));
    const k = wet.k[ROOM]; if (k < 1) lay(g, L.hall); if (k > 0) { g.save(); if (k < 1 && wet.at) { front(g, ROOM, 0); g.clip(); } lay(g, L.loud); g.restore(); }
    const m = s.mood; ropeKid(g, t, -190, -256, 1.02, tint(ROOM, KIT, LOUD), { fear: m === 'rattled' || m === 'windup' || m === 'dread' || m === 'crossed' ? 1 : Math.max(s.hurt, (s.load || 0) * 0.7), look: D.gone ? Math.sin(t * 5) : clamp((s.look.x + 196) / 200, -1, 1), wave: D.wave || 0, up: (s.load || 0) * 16 });
  }

  /* ================================================================ DASH
     Head space: 0,0 is between the eyes; the head hangs at scene 0,-196 and is drawn 1.12 up.
       jog    how hard they are running on the spot      eye [left, right] open, iris size, wince, sleep, cross: both eyes on the end of the nose
       brow   [up, slant (+ angry)] each      mouth  w, top, open, slide (the jaw chews sideways), grit, smile
       puff   cheeks full of whistle          bubble of gum      print: the ball leaves a mark      band: the sweatband, pulled out and let go
       elbow, hand   of the arm that acts; wrist, fingers; reach: it comes out of the picture; mitt I GOT IT; plant: it stands on the page like the other one
       paw    the hand on the page: jog on two fingers, roll the drums, tap one, grip the edge, splay with fright, up: taken away
       whistle [x, y, turn] in head space     hair -1 flat .. 1 on end     away: out of the picture    close: too close    still: he is NOT MOVING */
  const FIST = { curl: [0.98, 1, 1, 0.99], spread: 0, thumb: 0.92, tuck: 0.6, lean: 0 }, OPEN = { curl: [0.04, 0, 0.03, 0.08], spread: 1.25, thumb: -1.05, tuck: 0.15, lean: 0 }, FINGER = { curl: [0, 0.97, 1, 1], spread: 0, thumb: 0.72, tuck: 0.6, lean: 0 }, PINCH = { curl: [0.56, 0.62, 0.8, 0.9], spread: 0, thumb: 0.5, tuck: 0.5, lean: 0 };
  const BASE = {
    x: 0, y: 0, turn: 0.05, size: 1, jog: 1, shuffle: 0, still: 0, lean: 0, eye: [1, 0.94], iris: 1, ang: 0, wince: [0, 0], sleep: 0, lead: [0, 0, 0], cross: 0, brow: [[4, -0.1], [10, -0.2]], mouth: { w: 43, top: 40, open: 25, slide: 1, grit: 0.4, smile: 13 },
    puff: 0, kiss: 0, bubble: 0, print: 0, gloom: 0, squish: 0, band: 0, hand: [168, -112], elbow: [212, -34], wrist: 0.08, fingers: FIST, reach: 0, over: 0, flex: 0, mitt: 0, plant: 0, whistle: [6, 142, 0], blow: 0, hair: 0, sweat: 0.3, shoulders: 0, sink: 0,
    paw: { jog: 1, roll: 0, tap: 0, grip: 0, splay: 0, up: 0 }, away: 0, close: 0,
  };
  const PART = {
    x: 'head', y: 'head', turn: 'head', size: 'head', jog: 'soft', shuffle: 'soft', still: 'soft', lean: 'body', eye: 'eyes', iris: 'eyes', ang: 'eyes', wince: 'cut', sleep: 'eyes', lead: 'eyes', cross: 'eyes', brow: 'face', mouth: 'face', puff: 'face', kiss: 'eyes', bubble: 'soft', print: 'cut', gloom: 'soft', squish: 'face',
    band: 'cut', hand: 'hand', elbow: 'elbow', wrist: 'wrist', fingers: 'fingers', reach: 'soft', over: 'cut', flex: 'soft', mitt: 'cut', plant: 'cut', whistle: 'loose', blow: 'cut', hair: 'loose', sweat: 'soft', shoulders: 'body', sink: 'soft', paw: 'soft', away: 'far', close: 'far',
  };
  const TEMPO = { hurt: [3.4, 0, 1.6], crossed: [4, 0, 1.5], dread: [1.8, 0.3, 1.2, { hand: [2.6, 1.5], elbow: [2, 1.4] }], rattled: [1.7, 0.3, 1], attack: [2.6, 0, 1.4], dying: [1.8, 0.4, 1.3], roar: [1.2, 1, 1.1, { whistle: [2, 4] }], windup: [1.1, 1, 1.1], lap: [1.3, 1, 1.2], idle: [0.92, 0.5, 1.15] };
  const pulse = (u, a, b, c, d) => smooth(a, b, u) * (1 - smooth(c, d, u));       // up between a and b, down between c and d
  const POSE = {
    /* easy, then high knees, then easy. the fingers run along, get bored and do a drum roll */
    idle: (mt, t) => { const r = pulse((t + 1) % 6.1, 3.2, 3.35, 4.5, 4.7), b = pulse((t + 1) % 6.1, 4.6, 4.7, 5.5, 5.6), e = 0.5 + 0.5 * Math.sin(t * 0.8 + 1); return { jog: 0.86 + 0.32 * e, turn: 0.05 + 0.06 * Math.sin(t * 0.53), x: 6 * Math.sin(t * 0.61), paw: { jog: 1 - Math.max(r, b), roll: r, tap: b, grip: 0, splay: 0, up: 0 } }; },
    /* pulls the sweatband out as far as it goes. it goes back */
    snap: (mt) => { const pull = track(mt, [[0.26, 0], [0.78, 1]]), gone = clamp((mt - 0.8) / 0.07), w = mt > 0.8 ? Math.exp(-(mt - 0.8) * 7) : 0; return { jog: mt < 1.1 ? 0.12 : 0.7, x: -4 * pull * (1 - gone) + 13 * w, y: 5 * pull * (1 - gone) + 12 * w, turn: -0.07 * pull * (1 - gone) + 0.17 * w, size: 1 - 0.05 * w, eye: mt > 0.8 && mt < 1.02 ? [0, 0] : [1.12, 1.06], iris: 0.8, lead: [0.5, -1, mt < 0.8 ? 1 : 0], brow: [[14 + 8 * w, -0.3], [16 + 8 * w, -0.3]], mouth: { w: mt < 0.8 ? 17 : 34, top: 42, open: mt < 0.8 ? 7 : 16 + 9 * w, slide: 0, grit: mt < 0.8 ? 0 : 1, smile: mt < 0.8 ? 0 : 6 - 14 * w },
      band: mt < 0.26 ? 0 : mt < 0.8 ? pull : -0.5 * w * Math.cos((mt - 0.8) * 46), hand: mt < 0.8 ? [122 + 36 * pull, -204 + 30 * pull] : [170 + 10 * w, -176 + 12 * w], elbow: [214 + 6 * pull, -66 + 14 * pull], wrist: mt < 0.8 ? -0.78 + 0.16 * pull : 0.1, fingers: mt < 0.8 ? PINCH : OPEN, hair: 1.2 * w, paw: { jog: 0, roll: 0, tap: mt < 0.8 ? 0 : 0, grip: 0.4, splay: w, up: 0 } }; },
    /* a thumb for the kid on the rope. he waves back, which he should not */
    cheer: (mt, t) => { const u = pulse(mt, 0.1, 0.3, 1.55, 1.9); return { jog: 1 - 0.72 * u, x: -10, y: 2, turn: -0.12, lead: [-1, -0.6, u], eye: [1.1, 1.05], brow: [[14, -0.2], [16, -0.25]], mouth: { w: 45, top: 38, open: 27, slide: 0.4, grit: 0.7, smile: 17 }, hand: [154, -132 - 7 * Math.abs(Math.sin(mt * 9)) * u], elbow: [212, -14], wrist: 1.0, fingers: { curl: [1, 1, 1, 0.98], spread: 0, thumb: -1.02, tuck: -0.1, lean: 0 }, paw: { jog: 1 - u, roll: 0, tap: u, grip: 0, splay: 0, up: 0 } }; },
    /* left. left. he only has the one free */
    box: (mt, t) => { const J = (a) => (mt > a - 0.1 && mt < a ? -0.35 * Math.sin((mt - a + 0.1) / 0.1 * Math.PI) : mt >= a && mt < a + 0.06 ? (mt - a) / 0.06 : mt >= a + 0.06 ? 1 - outCubic((mt - a - 0.12) / 0.2) : 0), j = J(0.42) + J(0.78) + J(0.98), k = clamp(j); return { jog: 0.55 * (1 - k), x: -10 - 14 * j + 8 * Math.sin(t * 6), y: 10 + 6 * j, turn: -0.06 - 0.1 * j, eye: [0.72, 0.68], ang: 0.5, iris: 0.85, lead: [0, 0.1, 0.8], brow: [[-2, 0.6], [-2, 0.6]], mouth: { w: 24, top: 43, open: 9 + 9 * k, slide: 0, grit: k > 0.5 ? 1 : 0, smile: -2 }, hand: [130 - 34 * j, -128 + 24 * j], elbow: [204 - 8 * j, -34], wrist: -0.1, reach: j, sweat: 0.5, paw: { jog: 0.5, roll: 0, tap: 0, grip: 0, splay: 0, up: 0 } }; },
    /* out of one side, a moment of nobody, in at the other: far too close, and perfectly still */
    lap: (mt) => {
      const go = clamp((mt - 0.28) / 0.17), nob = mt >= 0.45 && mt < 1.02, inn = clamp((mt - 1.02) / 0.15), skid = mt > 1.17 ? Math.exp(-(mt - 1.17) * 7) : 0, back = smooth(2.75, 3.1, mt), w = Math.cos((mt - 1.17) * 17);
      return { away: mt < 0.45 ? 780 * Math.pow(go, 2.2) : nob ? 900 : inn < 1 ? -780 * Math.pow(1 - inn, 1.5) : 0, x: mt < 0.45 ? -34 * smooth(0, 0.2, mt) * (1 - go) : 52 * skid * w, y: mt < 0.45 ? 16 * smooth(0, 0.2, mt) : 6 * skid, turn: mt < 0.45 ? lerp(-0.2, 0.34, go) * smooth(0, 0.2, mt) : inn < 1 ? -0.2 : -0.09 + 0.26 * skid * w, close: mt < 1.02 ? 0 : outBack(inn) * (1 - back), jog: mt < 0.45 ? 0.2 + go : back,
        still: mt > 1.5 ? 1 - back : 0, eye: mt > 1.02 ? [1.1, 1.06] : [1.05, 1], iris: mt > 1.02 ? 0.62 : 1, lead: mt < 1 ? [1, 0, 1] : [0, 0.08, 1 - back], brow: mt > 1.02 ? [[14, -0.16], [16, -0.2]] : [[0, 0.4], [6, 0.3]], mouth: { w: 47, top: 39, open: 31, slide: 0, grit: 1, smile: 18 }, sweat: mt > 1.02 ? 0 : 1, hair: 0, hand: [170, -100], elbow: [212, 2], paw: { jog: 0, roll: 0, tap: 0, grip: 0.3, splay: 0, up: mt < 0.2 ? 0 : mt < 1.2 ? 1 : 0 } };
    },
    /* kisses the muscle. there is a muscle. look closer */
    smug: (mt, t) => {
      const u = mt < 1.7 ? mt : 0.24 + (mt - 1.7) % 1.9, k = pulse(u, 0.3, 0.46, 0.8, 0.98), kiss = pulse(u, 0.5, 0.56, 0.7, 0.8), peek = pulse(u, 0.9, 1, 1.9, 2);
      return { x: 6 + 58 * k, y: -4 + 36 * k, turn: 0.13 - 0.66 * k, kiss: k * (0.6 + 0.4 * kiss), jog: 0.35 * (1 - k), eye: [0, peek * 0.95], iris: 0.9, lead: [0, 0.3, peek], brow: [[10, -0.2], [12 + 8 * peek, -0.2]], mouth: { w: lerp(36, 8, k) * (1 + 0.5 * kiss), top: lerp(38, 43, k), open: lerp(18, 10, k) + 4 * kiss, slide: 0, grit: 1 - k, smile: lerp(14, 0, k) }, hand: [150, -176 + Math.sin(t * 6) * 3], elbow: [210, -84], wrist: -0.32, flex: 1 + 0.9 * kiss, paw: { jog: 0, roll: k > 0.5 ? 0 : 1, tap: 0, grip: 0, splay: 0, up: 0 } };
    },
    /* two fingers on the neck, counting. the number is worrying */
    think: (mt, t) => ({ x: -8, y: -8, turn: -0.13, jog: 0.16, eye: [0.86, 0.94], iris: 0.86, lead: [0.55, -0.95, 0.95], brow: [[14, -0.25], [0, 0.3]], mouth: { w: 17, top: 43, open: 6 + 5 * Math.abs(Math.sin(t * 8)), slide: 0.3, grit: 0, smile: -2 }, hand: [116, -50], wrist: -1.08, fingers: { curl: [0.03, 0.05, 1, 1], spread: 0.05, thumb: 0.35, tuck: 0.5, lean: 0 }, elbow: [204, 6], paw: { jog: 0, roll: 0, tap: 1, grip: 0, splay: 0, up: 0 } }),
    rattled: (mt, t) => { const j = Stage.calm ? 0 : Math.exp(-mt * 1.6), w = Math.exp(-mt * 5); return { x: -14 + Math.sin(t * 40) * 2.4 * j, y: -18 - 10 * w, turn: -0.11 + 0.02 * Math.sin(t * 9) * (1 - w), jog: 0, still: 0.4, eye: [1.3, 1.22], iris: 0.46, brow: [[21, -0.5], [23, -0.5]], mouth: { w: 34, top: 44, open: 17 + Math.sin(t * 31) * 3 * j, slide: 0, grit: 1, smile: -11 }, hand: [172 + Math.sin(t * 36) * 2 * j, -188 - 10 * w], wrist: -0.06, fingers: OPEN, elbow: [214, -86], whistle: [track(mt, [[0, 10], [0.16, 58], [0.6, 22]]), track(mt, [[0, 130], [0.16, 34], [0.55, 128]]), 1.6 * w + 0.2], hair: 1, sweat: 1, shoulders: -14, paw: { jog: 0, roll: 0, tap: 0, grip: 0, splay: 1, up: 0 } }; },
    /* got it. the ball stays in the cheek for a third of a second, and the face goes round it */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.32, 0.6, mt), w = mt > 0.34 && !Stage.calm ? Math.sin(t * 30) * Math.exp(-(mt - 0.34) * 3) : 0;
      return { x: 22 + 24 * b * k, y: 2, turn: 0.1 + 0.3 * b * k + w * 0.05, size: 1.02, jog: 0, still: 0.5, lean: 0.05 * b * k, eye: [0, 1.22 + 0.2 * b], iris: 0.42, wince: [1, 0], lead: [0.5, 0.1, 1], brow: [[-6, 0.5], [16 + 10 * b, -0.5]], mouth: { w: 31, top: 38, open: 22 + 6 * b, slide: 2.6 * b * k, grit: 1, smile: -9 }, print: 1, squish: b * k + w * 0.22, hand: [184, -134 - 34 * b * k], wrist: 0.42, fingers: OPEN, elbow: [216, -14], whistle: [30 + 70 * b * k, 96 + 40 * (1 - k), 1.3 * k], hair: 1, sweat: 0.8, shoulders: 6, paw: { jog: 0, roll: 0, tap: 0, grip: 1, splay: 0, up: 0 } };
    },
    /* I got it. I got it. I got it */
    dread: (mt, t) => ({ x: -10, y: -6, turn: -0.05, jog: 0, shuffle: 1, eye: [1.32, 1.3], iris: 0.44, brow: [[22, -0.5], [24, -0.5]], mouth: { w: 13, top: 44, open: 8 + 3 * Math.abs(Math.sin(t * 15)), slide: 0, grit: 0, smile: -4 }, hand: [154, track(mt, [[0, 60], [0.05, 130], [0.09, 120], [0.17, -68, 1], [0.27, -56]])], elbow: [218, 30], wrist: 0.04, fingers: OPEN, mitt: mt > 0.06 ? 1 : 0, whistle: [-24, 124, -0.4], hair: 0.9, sweat: 1, shoulders: -14, paw: { jog: 0, roll: 1, tap: 0, grip: 0, splay: 0, up: 0 } }),
    /* on your marks */
    windup: (mt, t) => { const k = smooth(0.05, 0.8, mt), j = Stage.calm ? 0 : k; return { x: Math.sin(t * 43) * 1.3 * j, y: 40 + 10 * k, turn: 0.03 + 0.03 * Math.sin(t * 2.3), size: 1.12 + 0.03 * k, jog: 0, eye: [0.7, 0.74], iris: 0.72, ang: 0.8, gloom: 1, brow: [[-4, 0.8], [-4, 0.8]], mouth: { w: 47, top: 32, open: 25, slide: 0, grit: 1, smile: 17 }, hand: [134, -8], elbow: [222, -70], wrist: 0, fingers: OPEN, plant: mt > 0.08 ? 1 : 0, over: mt > 0.08 ? 1 : 0, hair: -0.7, sweat: 0, shoulders: -30 - 4 * k, whistle: [4, 120, 0], paw: { jog: 0, roll: 0, tap: 0, grip: 0.7, splay: 0, up: 0 } }; },
    /* go. the other hand comes down on your page, flat, and stays there */
    attack: (mt) => ({
      x: track(mt, [[0, 0], [0.22, 16], [0.31, -10, 1], [0.8, -8], [1.05, 0]]), y: track(mt, [[0, 50], [0.22, 58], [0.31, 18, 1], [0.75, 14], [1.05, 0]]), size: track(mt, [[0, 1.15], [0.22, 1.02], [0.31, 1.42, 1], [0.75, 1.36], [1.05, 1]]), turn: track(mt, [[0, 0.03], [0.22, 0.2], [0.31, -0.13, 1], [1, 0.04]]), jog: mt > 0.95 ? 0.7 : 0,
      eye: [1.15, 1.15], iris: 0.6, ang: 0.4, brow: [[4, 0.5], [4, 0.5]], gloom: track(mt, [[0.2, 1], [0.3, 0]]), mouth: { w: 42, top: 32, open: track(mt, [[0, 25], [0.22, 34], [0.31, 58, 1], [0.8, 50], [1.05, 26]]), slide: 0, grit: 0, smile: 10 },
      hand: track(mt, [[0, [134, -8]], [0.22, [184, -224]], [0.31, [112, 2], 1], [0.78, [112, 2]], [1.05, [168, -104]]]), elbow: track(mt, [[0, [222, -70]], [0.22, [222, -120]], [0.31, [210, -86], 1], [0.78, [212, -80]], [1.05, [210, -6]]]), wrist: track(mt, [[0, 0], [0.22, 0.5], [0.31, 0, 1]]), fingers: mt > 0.1 && mt < 0.8 ? OPEN : FIST, plant: mt < 0.05 || (mt > 0.29 && mt < 0.84) ? 1 : 0, over: mt < 0.05 || mt > 0.27 && mt < 0.84 ? 1 : 0, hair: 0.6, shoulders: -14, paw: { jog: 0, roll: 0, tap: 0, grip: 1, splay: 0, up: 0 },
    }),
    /* the whistle, at close range. breathe in. again */
    roar: (mt, t) => { const u = (mt + 0.05) % 2.1, inn = pulse(u, 1.5, 1.62, 1.95, 2.08), on = 1 - inn, j = Stage.calm ? 0 : on; return { x: Math.sin(t * 43) * 2.4 * j + 4 * inn, y: -10 + Math.sin(t * 37) * 2 * j - 9 * inn, turn: Math.sin(t * 7) * 0.05 * on - 0.08 * inn, size: 1.06 - 0.03 * inn, jog: 0, eye: [1.3 - 0.5 * inn, 1.3 - 0.5 * inn], iris: 0.36 + 0.3 * inn, lead: [0, -0.8, inn], brow: [[18, -0.3], [18, -0.3]], mouth: { w: 15 - 4 * inn, top: 44, open: 6, slide: 0, grit: 0, smile: -3 }, puff: 1.05 * on - 0.25 * inn, blow: 1, whistle: [2, 64, 0], hand: [98, -108], wrist: -0.7, fingers: PINCH, elbow: [206, 0], hair: 1 - 0.7 * inn, shoulders: -10 - 6 * inn, paw: { jog: 0, roll: on, tap: 0, grip: 0, splay: 0, up: 0 } }; },
    /* asleep before they land. the fingers have not been told */
    dying: (mt, t) => { const k = smooth(0.2, 0.52, mt), th = mt > 0.52 ? Math.exp(-(mt - 0.52) * 5) * Math.abs(Math.sin((mt - 0.52) * 17)) : 0, d = clamp(1 - (mt - 0.6) / 1.9); return { x: -4 * k, y: -14 * (1 - k) + 122 * k * k - 26 * th, turn: track(mt, [[0, 0.05], [0.2, -0.2], [0.52, 0.5, 1], [2.6, 0.55]]), jog: 0.05, eye: [mt < 0.2 ? 1.2 : 0, mt < 0.2 ? 0.5 : 0], iris: 0.5, sleep: k, brow: [[14, -0.4], [14, -0.4]], mouth: { w: 26, top: 40, open: 14 + 7 * Math.sin(t * 2.2), slide: 0, grit: 0, smile: -4 }, hand: [140, 96], wrist: 0.8, fingers: F.hand.limp, elbow: [190, 60], whistle: [50, 90, 1.2], hair: -0.4 * k, sweat: 0, sink: 330 * inCubic(clamp((mt - 2) / 1.5)), shoulders: 60 * k, paw: { jog: d * (mt < 0.2 ? 0 : 1), roll: 0, tap: 0, grip: 0, splay: 0, up: 0 } }; },
    /* for the first time since he was born he does not move */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.15, 0.62], [0.3, 0.55]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9); return { x: 26 * j, y: 20 * j - 4, turn: 0.2 * j - 0.03, lean: 0.04 * j, jog: 0, still: mt > 0.12 ? 1 : 0, eye: [1.2, 1.14], iris: 0.96, cross: smooth(0.05, 0.16, mt), brow: [[18, -0.42], [4, 0.42]], mouth: { w: 11, top: 47, open: 3.4, slide: 0, grit: 0, smile: -6 }, puff: 0.42 * smooth(0.12, 0.24, mt), hand: [172, -132 - 8 * w], elbow: [214, -34], wrist: 0.02, fingers: FINGER, whistle: [34 + 50 * w, 128 - 30 * w, 0.2 + 1.1 * w], hair: 0.5 * w, sweat: 0, shoulders: -8, paw: { jog: 0, roll: 0, tap: 0, grip: 0, splay: 0.8, up: 0 } }; },
  };
  /* what he does between two bounces while he waits for you, never the same one first */
  const SHOW = ['snap', 'lap', 'box', 'cheer'], LAST = { snap: 1.5, lap: 3.15, box: 1.45, cheer: 2 }, WAIT = 2.8, ROUND = SHOW.reduce((n, k) => n + WAIT + LAST[k], 0);
  function stance(t, s) {
    const idle = s.mood === 'idle' && !s.morph; if (s.mood !== D.was) { D.was = s.mood; if (idle) D.turns++; }
    let m = s.mood, mt = s.moodT; const calmly = idle || m === 'smug' || m === 'think', n = D.nerve(t, calmly ? s.load || 0 : 0);
    if (idle && n < 0.25) { let u = mt % ROUND, i = D.turns; for (;;) { const k = SHOW[i++ % SHOW.length]; if (u < WAIT) break; u -= WAIT; if (u < LAST[k]) { if (!((s.calm && (k === 'lap' || k === 'box')) || (k === 'lap' && s.talk > 0.05))) { m = k; mt = u; } break; } u -= LAST[k]; } }
    return worry(D.pose(s, t, m, mt), n, t);
  }
  /* s.load: there is something lying on the page, and it is not his. first he looks at it, then the grin goes stiff, then he holds on to the hoop */
  function worry(p, n, t) {
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.55) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.3 + 0.24 + 0.2 * b, 0.42 + 0.24 + 0.2 * b), c * 0.92), m = p.mouth, j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.4;
    return { ...p, x: lerp(p.x, 19, c), y: p.y + 7 * c - 5 * peek * (1 - c), turn: lerp(p.turn, 0.17, c), size: p.size * (1 - 0.05 * c), jog: p.jog * (1 - 0.5 * b) * (1 - 0.9 * c), lean: p.lean + 0.05 * c, lead: F.mix(p.lead, [-0.12, 1, 1], peek), iris: p.iris * (1 - 0.42 * Math.max(b * 0.6, c)), eye: [lerp(p.eye[0], 1.2, Math.max(b * 0.7, c)), lerp(p.eye[1], 1.16, Math.max(b * 0.7, c))], brow: [[lerp(p.brow[0][0], 17, b), lerp(p.brow[0][1], -0.45, b)], [lerp(p.brow[1][0], 19, b), lerp(p.brow[1][1], -0.45, b)]],
      mouth: { w: lerp(m.w, 41, b), top: lerp(m.top, 41, b), open: lerp(m.open, 17, b), slide: m.slide * (1 - b), grit: lerp(m.grit, 1, b), smile: lerp(m.smile, 4 - 6 * c, b) }, bubble: p.bubble * (1 - b), bead: b, sweat: p.sweat * (1 - b) + 0.9 * c, shoulders: p.shoulders - 12 * c, hair: Math.max(p.hair, 0.6 * c),
      hand: F.mix(p.hand, [178 + j, -186], c), elbow: F.mix(p.elbow, [216, -92], c), wrist: lerp(p.wrist, 0.04, c), fingers: F.mix(p.fingers, FIST, c), flex: p.flex * (1 - b), paw: { ...p.paw, jog: p.paw.jog * (1 - b), roll: p.paw.roll * (1 - b), tap: p.paw.tap * (1 - c), grip: Math.max(p.paw.grip, 0.3 * b + 0.8 * c) } };
  }

  function buildDash() {
    seed(80100); D = { pose: mover(BASE, POSE, PART, TEMPO), look: F.gaze(240), nerve: late(7, 1), was: null, turns: 0, still: 0, wave: 0, tipX: late(17, 0.26), tipY: late(19, 0.24), tilt: late(16, 0.3), hangX: late(13, 0.22), hangY: late(17, 0.3), jowl: late(30, 0.3), cloth: late(12, 0.28) };
    D.hair = blot('-78,-44! -118,-74! -96,-82! -138,-128! -97,-104! -130,-184! -78,-112! -92,-230! -44,-118! -38,-256! -4,-116! 24,-266! 42,-117! 80,-242! 80,-111! 128,-194! 101,-103! 144,-130! 104,-80! 122,-72! 78,-42!', { rough: 1, step: 6 });
    D.lit = merge(...['-84,-50! -108,-76! -90,-80 -122,-118! -94,-96 -88,-70!', '-86,-60! -100,-102! -121,-166! -86,-112 -74,-80!', '-66,-70! -76,-112! -88,-206! -60,-130 -46,-84!', '-34,-74! -38,-118! -36,-228! -16,-130 -10,-80!', '6,-76! 2,-118! 23,-236! 30,-130 30,-80!', '44,-76! 46,-118! 76,-214! 66,-122 58,-78!', '70,-70! 82,-110! 120,-172! 92,-104 82,-66!'].map((q) => blot(q, { rough: 0.8 })));      // colour catches the left side of every spike
    D.shine = merge(...['-92,-88,3 -104,-120,8 -118,-166,3|4', '-62,-84,4 -72,-134,11 -86,-204,3|5', '-22,-86,4 -26,-150,12 -36,-228,3|6', '28,-86,4 32,-150,11 24,-236,3|5', '60,-84,4 72,-134,10 78,-212,3|5', '88,-78,3 104,-116,7 121,-170,3|4'].map((s) => { const [p, n] = s.split('|'); return bristles(p, { n: +n, w: 1.9 }); }));
    D.head = form('-72,-50 -84,-10 -84,26 -70,58 -42,80 -8,90 26,86 58,68 78,36 84,-4 74,-48 0,-64', { w: [1.6, 4.8], shade: 0.5, rough: 0.5 });
    D.shade = blot('96,-60! 60,-52 70,-20 54,2 64,24 46,44 52,66 26,96! 60,110 110,80!', { rough: 1 }); D.shadeFe = feather('66,-30 56,4 64,26 46,46 50,68', { n: 11, len: [12, 28], w: 6.4, dir: Math.PI + 0.1 });
    D.under = blot('-90,-60! 90,-60! 88,-14! 60,-22 30,-26 0,-28 -40,-26 -74,-18 -90,-8!', { rough: 1 }); D.gloom = blot('-120,-110! 120,-110! 112,8! 88,26 66,10! 40,30 16,14! -8,32 -30,12! -60,30 -84,10! -112,14!', { rough: 1 });
    D.ear = form('0,-24 18,-32 30,-16 26,8 12,24 -2,22', { w: [1.8, 5.2], rough: 0.5 }); D.earLn = merge(brush('6,-14,.8 18,-18,3.6 19,0,3.6 8,10,.8', { rough: 0.4 }), brush('10,-6,.6 14,-2,2.6 8,2,.6', { rough: 0.3 }));
    D.band = form('-85,-62! -44,-76 0,-80 44,-76 85,-62! 88,-33! 44,-46 0,-50 -44,-46 -88,-33!', { w: [2, 5.4], rough: 0.5 }); D.bandLn = all(['-86,-54,4 -44,-67,6 0,-71,6 44,-67,6 86,-54,4', '-87,-42,3.6 -44,-55,5.4 0,-59,5.4 44,-55,5.4 87,-42,3.6'], brush, { rough: 0.4 });
    D.nose = merge(brush('-12,20,1 -16,30,3.6 -8,37,3.2 2,36,3 11,37,3.2 17,29,3.6 13,20,.8', { rough: 0.3 }), brush('-6,34,.6 -3,31,2.6 0,34,.6', { rough: 0.2 }));
    D.plaster = form('-20,9! 19,4! 21,16! -18,21!', { w: [1.6, 3.8], rough: 0.4 }); D.plasterLn = merge(blot('-7,8.5! 7,6.8! 8,16.4! -6,18!', { rough: 0.3 }), all(['-14,13,2.2 -13,15.6,2.2', '13.4,9.4,2.2 14.4,12,2.2'], brush, { rough: 0.2 }));
    D.freckles = all(['-72,20,3 -70.4,20.8,3', '-65,26,3.4 -63.4,26.8,3.4', '-73,31,2.6 -71.8,31.8,2.6'], brush, { rough: 0.3 }); D.print = merge(...['-78,2,2 -58,20,4 -52,46,3 -60,68,1', '-60,-16,2 -36,8,4 -30,44,3 -40,76,1', '-84,28,2 -56,30,4 -20,22,2', '-76,54,2 -52,54,4 -16,48,1'].map((s) => brush(s, { rough: 0.7 })));
    // body, scene space
    D.torso = form('-26,-132! -29,-98 -46,-80 -76,-71 -92,-62 -98,-46 -94,-20 -92,80! 92,80! 94,-20 98,-46 92,-62 76,-71 46,-80 29,-98 26,-132!', { w: [1.8, 5.2], rough: 0.6 }); D.neckSh = blot('-40,-146! 40,-146! 38,-92 28,-78! 16,-90 2,-88 -8,-101 -20,-103 -34,-118!', { rough: 0.8 }); D.neckFe = feather('27,-80 14,-89 2,-89 -8,-101 -22,-104', { n: 6, len: [10, 24], w: 6, dir: 2.1 });
    D.bones = all(['-88,-62,.6 -58,-64,4.4 -30,-53,1', '88,-62,.6 58,-64,4.4 30,-53,1', '-5,-50,.6 0,-44,3 5,-50,.6'], brush, { rough: 0.5 });
    D.vest = blot('-86,-75! -94,-46 -112,-16 -117,14 -118,80! 118,80! 117,14 112,-16 94,-46 86,-75! 60,-79! 52,-50 30,-31 0,-25 -30,-31 -52,-50 -60,-79!', { rough: 0.8 }); D.vestSh = blot('130,-90! 74,-80! 70,-40 40,-14 56,10 30,34 44,90! 130,90!', { rough: 1.2 }); D.vestFe = feather('70,-42 42,-14 56,10 32,34', { n: 9, len: [14, 34], w: 8, dir: Math.PI + 0.25 });
    D.vestLn = brush('-61,-78,3 -52,-46,5 -30,-26,5.4 0,-20,5.6 30,-26,5.4 52,-46,5 61,-78,3', { rough: 0.4 }); D.strap = blot('-87,-76! -95,-46 -113,-14! -84,-8! -78,-22 -66,-50 -61,-79!', { rough: 0.6 }); D.strapLn = brush('-87,-75,2.6 -94,-46,4.8 -112,-13,3', { rough: 0.4 });
    /* a fielder's mitt: thumb, a laced web, three fat fingers and a heel. the web is what says it is not a hand */
    D.mitt = form('-24,62 -56,46 -74,10 -80,-30 -74,-60 -56,-68 -44,-54! -38,-66 -12,-72! -12,-96 6,-110 24,-98 26,-76! 38,-100 58,-94 60,-64! 74,-74 90,-58 90,-24 80,14 56,48 20,64', { w: [2.8, 6.8], shade: 0.7, rough: 0.6 });
    D.mittSh = blot('92,-40! 84,12 58,50 20,68 -28,66! 14,54 46,34 64,4 72,-30', { rough: 1 }); D.mittWeb = blot('-45,-52! -38,-62 -13,-68! -6,-34 -16,-8 -30,2! -40,-20', { rough: 0.8 }); D.mittLace = all(['-44,-38,3 -26,-42,3.6 -8,-48,3', '-40,-18,3 -26,-22,3.6 -9,-27,3', '-31,-62,3 -28,-34,3.6 -26,-4,3'], brush, { rough: 0.3 });
    D.mittLn = all(['26,-78,4.6 20,-46,5 6,-20,.6', '60,-66,4.6 50,-38,5 32,-14,.6', '-30,2,3 -22,24,5.4 2,36,5 28,28,.6', '-58,44,1 -38,34,2.6 -14,48,3 6,50,1'], brush, { rough: 0.5 }); D.mittSt = all(['-68,-44,3 -58,-48,3', '-70,-26,3 -60,-29,3', '-68,-8,3 -58,-10,3', '-3,-92,3 7,-96,3', '40,-82,3 49,-84,3', '74,-57,3 81,-54,3'], brush, { rough: 0.2 });
    D.whistle = form('-30,-4 -26,-20 -8,-28 6,-22! 42,-24! 42,-6! 14,-4! 14,6 4,20 -14,22 -28,12', { w: [2.2, 5.8], rough: 0.5 }); D.whistleLn = merge(blot('6,-22! 20,-22.6! 14,-10! 4,-12!', { rough: 0.3 }), brush('-26,6,1 -14,18,4.4 4,12,1', { rough: 0.4 }));
    // the back of the hand that stands on your page. the lower edge is four knuckles
    seed(80700); D.back = form('-62,-46 -53,-60 -32,-65 0,-63 25,-55 40,-44 42,-34! 35,-30 26,-30 17.5,-33.6! 10,-30.5 2,-30 -6.5,-33.4! -13,-29.6 -22,-29 -30,-32.4! -37,-27.6 -48,-27 -57,-35', { w: [2, 4.4], shade: 1.2, rough: 0.5 });
    D.soon = [D.lit, D.vestSh, D.vestFe];
    D.backLn = all(['-34,-51,.4 -30.5,-43,2.8 -30,-32,2', '-10,-52,.4 -7,-44,3 -6.5,-33,2', '13,-49,.4 16.5,-42,2.8 17.5,-33,2', '-50,-43,.4 -46,-47,2 -41,-45,.4', '-25,-46,.4 -20,-50,2.2 -15,-47,.4', '1,-46,.4 6,-49,2.2 11,-45,.4'], brush, { rough: 0.3 }); D.backSh = blot('30,-62! 34,-52 36,-44 34,-37 28,-32 30,-22! 60,-22! 60,-62!', { rough: 0.4 });
    // and a fist with the thumb where it belongs
    D.fist = form('-19,8 -25,-8 -27,-30! -26,-47 -18,-54 -12,-52! -7,-58 2,-59 7,-54! 13,-57 21,-54 24,-47! 29,-45 31,-34 28,-14 19,8!', { w: [1.9, 5.2], rough: 0.4 }); D.fistSh = blot('40,-52! 23,-44 20,-22 10,-14 -2,-10! 10,-4 14,14! 40,14!', { rough: 0.6 }); D.fistLn = all(['-12,-52,1 -13.5,-40,3.6 -12,-27,.8', '7,-54,1 5.5,-42,3.8 6,-28,.8', '24,-47,1 21,-38,3.4 21,-27,.8'], brush, { rough: 0.3 });
  }

  /* wide awake since four. the lids have resigned */
  function peeper(g, x, y, r, f, e, glow, dark) {
    const pen = dark ? PAPER : INK; g.save(); g.translate(x, y); g.scale(f, 1);
    if (e.wince > 0.5) { line(g, [[-26, -15, 1.4], [-4, -3, 8], [20, 2, 9, 1], [-2, 6, 7], [-26, 15, 1.4]], pen); line(g, [[-32, -4, 0.5], [-37, 0, 2.6], [-33, 5, 0.5]], pen); g.restore(); return; }
    if (e.open < 0.07) { const d = e.sleep > 0.4 ? 1 : -1; line(g, [[-24, -2 * d, 1.2], [-10, 7 * d, 6.6], [10, 7 * d, 6.6], [24, -2 * d, 1.2]], pen); if (d > 0) for (const q of [-14, 0, 14]) line(g, [[q, 8, 2.6], [q * 1.2, 15, 0.4]], pen); g.restore(); return; }
    const h = r * clamp(e.open, 0.12, 1.35); dot(g, 0, 0, r + 4.2, h + 4.2, INK); dot(g, 0, 0, r, h, glow || PAPER);
    g.save(); g.beginPath(); g.ellipse(0, 0, r + 1.6, h + 1.6, 0, 0, TAU); g.clip(); const q = 8.6 * e.iris, ix = e.look.x * r * 0.56 * f, iy = e.look.y * h * 0.54; dot(g, ix, iy, q, q, INK); if (q > 5) dot(g, ix - 2.6 * f, iy - 3, 2.2, 2.4, PAPER);
    if (e.ang > 0.05) { g.beginPath(); g.moveTo(-r - 6, -h - 8); g.lineTo(r + 6, -h - 8); g.lineTo(r + 6, -h * 0.05 + 7 * e.ang); g.lineTo(-r - 6, -h * 0.62 - 7 * e.ang); g.fillStyle = INK; g.fill(); } g.restore();
    if (!dark) { line(g, [[-r * 0.86, h * 0.66 + 7, 0.5], [0, h + 9, 3.4], [r * 0.86, h * 0.66 + 7, 0.5]], INK); if (f > 0 || h < r * 0.9) line(g, [[-r * 0.6, h + 11, 0.4], [0, h + 16, 2.4], [r * 0.6, h + 11, 0.4]], INK); line(g, [[-r - 7, -2, 0.6], [-r - 12, -7, 2.6], [-r - 12, -13, 0.4]], INK); }
    g.restore();
  }
  /* a grin with too many corners, a gap, and gum in it. chew slides the lower jaw. every tooth is somebody: its own width, its own lean, round at the end */
  const JAG = [[0.92, 0.3], [1.06, -0.2], [1.1, 0.2], [0, 0], [1.02, -0.5], [0.9, 0.4]];
  function chomp(g, m, chew, o) {
    const { w, top, open } = m, k = m.smile, ink = o.ink, sx = chew * 7 * m.slide, y1 = top + open;
    const path = (e) => { g.beginPath(); g.moveTo(-w - e, top - k - e); g.quadraticCurveTo(0, top + k * 0.7 - e, w + e, top - k - e); g.bezierCurveTo(w + e * 1.4 + sx, top + open * 0.5, w * 0.72 + sx + e, y1 + e, sx, y1 + 2 + e); g.bezierCurveTo(-w * 0.72 + sx - e, y1 + e, -w - e * 1.4 + sx, top + open * 0.5, -w - e, top - k - e); g.closePath(); };
    path(4.6); g.fillStyle = ink; g.fill(); if (open < 4) return; g.save(); path(0.6); g.clip(); g.fillStyle = o.throat || ink; g.fillRect(-w - 20, top - 40, w * 2 + 40, open + 80);
    const n = 6, tw = w * 2 / n, grit = m.grit, hU = lerp(Math.min(16, open * 0.56), open * 0.58 + 2, grit), hL = lerp(Math.min(8, open * 0.24), open * 0.5 + 2, grit), T = (x) => top - k + (k * 1.7) * (1 - Math.pow(x / w, 2)) * 0.5, B = (x) => lerp(y1 + 2, top + open * 0.42, Math.pow(Math.min(1, Math.abs(x - sx) / w), 2));
    if (o.tongue && grit < 0.7 && open > 18) dot(g, sx * 0.6, y1 + 2, w * 0.56, open * 0.36, o.tongue);
    const tooth = (x, y, W, h) => { const s = Math.sign(h), r = Math.min(W * 0.34, Math.abs(h) * 0.5) * s; g.beginPath(); g.moveTo(x - W / 2, y); g.lineTo(x + W / 2, y); g.lineTo(x + W / 2 - 0.5, y + h - r); g.quadraticCurveTo(x + W / 2 - 0.5, y + h, x + W * 0.2, y + h); g.lineTo(x - W * 0.2, y + h); g.quadraticCurveTo(x - W / 2 + 0.5, y + h, x - W / 2 + 0.5, y + h - r); g.closePath(); g.fill(); };
    g.fillStyle = o.teeth; for (let i = 0; i < n; i++) { const x = -w + tw * (i + 0.5) + sx + (i % 2 ? 0.7 : -0.5); tooth(x, B(x) + 6, tw * 0.86, -(hL * (0.88 + 0.12 * F.hash(i * 7)) + 6)); }
    if (grit < 1) { g.fillStyle = ink; g.beginPath(); for (let i = 0; i <= 12; i++) { const x = -w + w * i / 6; g.lineTo(x, T(x) - 8); } for (let i = 12; i >= 0; i--) { const x = -w + w * i / 6; g.lineTo(x, T(x) + (hU + 2.6) * (1 - 0.18 * Math.pow(x / w, 2))); } g.fill(); g.fillStyle = o.teeth; }
    for (let i = 0; i < n; i++) { if (i === 3) continue; const x = -w + tw * (i + 0.5), [z, lean] = JAG[i]; g.save(); g.translate(x, T(x) - 6); g.rotate(lean * 0.05); tooth(0, 0, tw * 0.87, (hU + 6) * lerp(z, 1, grit * 0.7) - Math.abs(x) * 0.06); g.restore(); }
    if (grit > 0.6) line(g, [[-w, top + open * 0.36 - k * 0.55, 1.6], [sx * 0.6, top + open * 0.6 + k * 0.1, 3.2 * grit], [w, top + open * 0.36 - k * 0.55, 1.6]], ink);
    if (o.gum && grit > 0.05) { dot(g, sx * 1.6 + 12, top + open * 0.52, 7.6, 5.8, ink); dot(g, sx * 1.6 + 12, top + open * 0.52, 5, 3.4, o.gum); }
    g.restore();
    if (k > 2) { line(g, [[-w - 3, top - k - 11, 0.5], [-w - 9, top - k - 1, 4], [-w - 5, top - k + 9, 0.5]], ink); line(g, [[w + 4, top - k - 7, 0.5], [w + 8, top - k, 3], [w + 5, top - k + 6, 0.5]], ink); }
    line(g, [[-w * 0.36 + sx, y1 + 9, 0.4], [sx, y1 + 12, 3], [w * 0.36 + sx, y1 + 9, 0.4]], ink);
  }
  /* mwah */
  function pucker(g, y, k) { const r = 7 + 5 * k; for (const [e, c] of [[4, INK], [0, tint(TRIM, PAPER, C.hot)]]) { g.beginPath(); g.moveTo(-r * 0.75 - e, y); g.bezierCurveTo(-r * 0.9 - e, y - r * 1.05 - e, -r * 0.1, y - r * 1.2 - e, 0, y - r * 0.72 - e); g.bezierCurveTo(r * 0.1, y - r * 1.2 - e, r * 0.9 + e, y - r * 1.05 - e, r * 0.75 + e, y); g.bezierCurveTo(r * 0.8 + e, y + r * 1.25 + e, -r * 0.8 - e, y + r * 1.25 + e, -r * 0.75 - e, y); g.fillStyle = c; g.fill(); } line(g, [[-r * 0.7, y - 0.5, 1], [-r * 0.2, y + 1.6, 3.2], [r * 0.2, y - 0.6, 3.2], [r * 0.7, y + 0.6, 1]], INK); if (k > 0.6) for (const d of [-1, 0, 1]) line(g, [[Math.sin(d * 0.7) * 26, y + Math.cos(d * 0.7) * 26, 0.5], [Math.sin(d * 0.7) * 34, y + Math.cos(d * 0.7) * 34, 4], [Math.sin(d * 0.7) * 44, y + Math.cos(d * 0.7) * 44, 0.4]], INK); }
  const STEP = 9.2;                                                    // footfalls: everything on them moves to this

  /* where his shoulders are in this frame. The arms ask, and the body asks */
  function frame(t, s) {
    if (D.at === t && D.f && D.f.mood === s.mood && D.f.mt === s.moodT) return D.f; const p = stance(t, s), jog = Math.max(0, p.jog) * (s.calm ? 0.35 : 1), st = t * STEP, hop = Math.abs(Math.sin(st)), sw = Math.sin(st), blow = s.hurt * s.hurt, jig = s.calm ? 0 : 1;
    D.at = t; D.still = p.still; D.gone = Math.abs(p.away) > 700; D.wave = D.pose.mood === 'cheer' ? pulse(D.pose.since, 0.55, 0.8, 1.6, 1.9) : 0;
    return (D.f = { mood: s.mood, mt: s.moodT, p, jog, st, hop, sw, blow, jig, land: Math.pow(1 - hop, 3) * jog, bx: sw * 6 * jog, by: -hop * 13 * jog + p.shoulders, dx: p.away + noise1(t * 40, 6) * 10 * blow * jig, dy: p.sink - 6 * blow, up: clamp(Math.max(s.lift || 0, p.paw.up)) });
  }
  function student(g, t, s) {
    if (D.soon.length && s.mood === 'idle') { const q = D.soon.pop(); void (q.p, q.v); }      // what only colour needs, one a frame, before there is any
    seep(g, t, s); const f = frame(t, s), k = wet.k[SKIN]; if (D.gone) { dust(g, D.pose.since - 0.3); return; }
    kid(g, t, s, f, k >= 1 ? TAN : KID); if (k > 0 && k < 1) { g.save(); front(g, SKIN, 0); g.clip(); kid(g, t, s, f, TAN); g.restore(); }
  }
  function kid(g, t, s, f, skin) {
    const { p, jog, st, hop, sw, blow, jig, land, bx, by } = f, fill = skin.fill, lit = clamp((s.morph || 0) * 6), away = p.away, close = p.close, bodyIn = p.lean + bx * 0.003;
    g.save(); g.translate(f.dx, f.dy); if (away) g.transform(1, 0, away > 0 ? -0.32 : 0.42, 1, 0, 0);
    // ---- body
    g.save(); g.translate(bx, by); g.translate(0, 80); g.rotate(bodyIn); g.translate(0, -80);
    D.torso.draw(g, fill, INK); D.torso.within(g, () => { D.neckSh.fill(g, INK); D.neckFe.fill(g, INK); }); D.bones.fill(g, INK);
    const cl = D.cloth(t, by) - by, vest = (x, y, o) => { const k = clamp((y + 74) / 90); o[0] = x; o[1] = y + clamp(cl, -14, 14) * 0.5 * k; };
    wash(g, VEST, INK, C.deep, (c) => D.vest.fill(g, c, vest)); if (wet.k[VEST] > 0.5) { g.save(); D.vest.clip(g, vest); D.vestSh.fill(g, INK); D.vestFe.fill(g, INK); g.restore(); } D.vestLn.fill(g, PAPER, vest); BT.Type.text(g, '00', 0, 4 + clamp(cl, -14, 14) * 0.4, 46, PAPER, { align: 'center' });
    g.restore();
    if (f.up >= 0.5 || away) wing(g, t, f, skin, f.up);

    // ---- head
    const hx = p.x + sw * 10 * jog + close * -6 + (p.shuffle ? Math.sin(t * 15) * 13 * p.shuffle * jig : 0), hy = -196 + p.y - hop * 17 * jog + close * 10 - (s.beat || 0) * 3, size = 1.12 * p.size * (1 - blow * 0.05) * (1 + close * 0.2), turn = p.turn * (1 - lit) + sw * 0.055 * jog - close * 0.02;
    // the whistle on its cord, always a beat behind
    const w0 = p.whistle, tx = hx + w0[0], ty = hy + w0[1] * 1.1 + 13, wx = D.hangX(t, tx), wy = D.hangY(t, ty) + clamp(-hop, -1, 0) * 0, wa = w0[2] + clamp((tx - wx) * 0.022, -0.8, 0.8);
    if (p.blow < 0.5) { for (const d of [-1, 1]) line(g, [[d * 32 + bx, -94 + by, 3], [lerp(d * 32 + bx, wx, 0.6), lerp(-94 + by, wy, 0.86), 3.4], [wx - 6 + d * 2, wy - 14, 2.8]], INK); pipe(g, t, wx, wy, wa, 1, 0); }
    else for (const d of [-1, 1]) line(g, [[d * 32 + bx, -94 + by, 3], [d * 22 + hx * 0.5, -104 + by, 3.4], [hx + d * 5, hy + 64, 2.8]], INK);
    const lagX = clamp(hx - D.tipX(t, hx) + clamp(away / 760, -1, 1) * 70, -90, 90), lagY = clamp(hy - D.tipY(t, hy), -46, 46), lagT = clamp(turn - D.tilt(t, turn), -0.5, 0.5);
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size * (1 + 0.03 * land), size * (1 - 0.045 * land)); if (p.squish) { const q = p.squish; g.translate(20 * q, 10 * q); g.transform(1 - 0.24 * q, 0.1 * q, -0.16 * q, 1 + 0.12 * q, 0, 0); }
    const hr = p.hair + lit * 0.8, wh = (x, y, o) => { const d = clamp((-y - 60) / 190), tall = hr < 0 ? 1 + hr * 0.42 * d : 1 + hr * 0.12 * d; o[0] = x * (1 + (hr < 0 ? -hr * 0.16 : hr * 0.1) * d) - (lagX * 1.5 + lagT * 120 - (hr < 0 ? 46 * hr : 0)) * d * d + (hr > 0.4 ? Math.sin(t * 38 + y) * 1.6 * d * jig * (1 - p.still) : 0); o[1] = -60 + (y + 60) * tall - lagY * 1.1 * d; };
    wash(g, HAIR, INK, C.deep, (c) => { if (c === INK) D.hair.fill(g, INK, wh); else { D.hair.fill(g, INK, wh); D.lit.fill(g, c, wh); } }); D.shine.fill(g, PAPER, wh);
    for (const d of [-1, 1]) at(g, d * 80, 4 - hop * 3 * jog, d * (0.05 + clamp(lagY * 0.012, -0.3, 0.3)), d, () => { D.ear.draw(g, fill, INK); D.earLn.fill(g, INK); }, 1);
    const chew = s.mood === 'idle' || s.mood === 'think' ? Math.sin(t * 7.1) * (1 - p.still) : 0, m = { ...p.mouth }; m.open += Math.abs(chew) * 5 * m.slide + s.talk * 20 * Math.abs(Math.sin(t * 13)) + close * 6; m.smile += close * 5; m.w += close * 6; m.grit = lerp(m.grit, 1, clamp(close));
    const drop = Math.max(0, m.open - 20) * 0.7, puff = p.puff * (1 + 0.08 * Math.sin(t * 40) * (p.blow > 0.5 ? 1 : 0)), flab = clamp(D.jowl(t, hy) - hy, -9, 9), jaw = (x, y, o) => { const k = smooth(30, 84, y), c = Math.exp(-Math.pow((y - 40) / 30, 2)) * puff; o[0] = x + chew * 5 * m.slide * k + Math.sign(x) * 26 * c * clamp(Math.abs(x) / 50); o[1] = y + drop * k + flab * k * 0.8; };
    D.head.draw(g, fill, INK, jaw); D.head.within(g, () => { D.under.fill(g, INK); D.shade.fill(g, INK, jaw); D.shadeFe.fill(g, INK, jaw); D.freckles.fill(g, INK); if (p.print > 0.05) D.print.fill(g, INK, jaw); const k = Math.max(p.gloom, lit); if (k > 0.02) at(g, 0, (k - 1) * 90 - 36, 0, 1, () => D.gloom.fill(g, INK));       // it stops at the brows: his face stays his face
      }, jaw);
    if (puff > 0.2) for (const d of [-1, 1]) line(g, [[d * (70 + 9 * puff), 14, 0.6], [d * (76 + 20 * puff), 30, 4], [d * (72 + 16 * puff), 54, 0.6]], INK);
    const see = D.look(s, t, hx, hy), lk = { x: lerp(see.x, p.lead[0], p.lead[2]) * (1 - lit), y: lerp(see.y, p.lead[1], p.lead[2]) * (1 - lit) }, shake = jig * (1 - close) * (1 - p.still) * 0.09, tw = p.still < 0.3 && p.jog > 0.3 && (t % 2.3) < 0.24 ? 0.55 + 0.45 * Math.cos((t % 2.3) * 78) : 1, dark = p.gloom > 0.5 || lit > 0.5, glow = lit > 0.3 ? (s.glow || PAPER) : null, shut = (blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' && s.mood !== 'crossed') || (D.pose.since < 0.12 && D.pose.since > 0.02 && BLINKS[D.pose.mood]) ? 1 : 0;
    for (const [i, x, y, r, d] of [[0, -36, -1, 26, 1], [1, 35, -3, 23, -1]]) peeper(g, x, y, r, d, { open: lerp(p.eye[i] * (1 - shut) * (i ? tw : 1) + close * 0.12, 1.1, lit), iris: p.iris * (1 - lit * 0.6), ang: p.ang * (1 - lit), wince: p.wince[i] * (1 - lit), sleep: p.sleep, look: { x: lerp(lk.x + shake * F.hash(Math.floor(t * 13) + i), d * 0.96, p.cross), y: lerp(lk.y + shake * F.hash(Math.floor(t * 11) + i * 5), 0.02, p.cross) } }, glow, false);
    for (const [i, x, d] of [[0, -38, 1], [1, 38, -1]]) { const b = p.brow[i]; at(g, x, -30 - b[0] * 0.5 - close * 4 + (dark ? 4 : 0), b[1] * d, 1, () => line(g, [[-20, 3, 2], [-4, -3, 8.4], [19, 1, 5]], PAPER)); }
    D.nose.fill(g, INK); D.plaster.draw(g, PAPER, INK); D.plasterLn.fill(g, INK);
    const gum = tint(TRIM, PAPER, C.hot); if (p.kiss > 0.5) pucker(g, m.top + 8, p.kiss * 2 - 1); else chomp(g, m, chew, { ink: INK, teeth: PAPER, tongue: tint(TRIM, null, C.hot), gum: p.blow > 0.5 || p.cross > 0.5 ? null : gum });
    if (p.bubble > 0.04) { const r = 34 * p.bubble; dot(g, 10, 52 + r * 0.3, r + 3.4, r + 3.4, INK); dot(g, 10, 52 + r * 0.3, r, r, gum); dot(g, 10 - r * 0.36, 52 - r * 0.12, r * 0.2, r * 0.3, tint(TRIM, INK, PAPER), 0.6); }
    if (p.sleep > 0.5) { const u = 0.5 + 0.5 * Math.sin(t * 2.2); dot(g, 30, 46, 13 * u + 3.4, 13 * u + 3.4, INK); dot(g, 30, 46, 13 * u, 13 * u, PAPER); }
    const pull = p.band, bw = pull ? (x, y, o) => { const k = Math.exp(-Math.pow((x - 56) / 30, 2)) * pull; o[0] = x + 46 * k; o[1] = y + (y > -56 ? 34 : 17) * k; } : null;
    D.band.draw(g, PAPER, INK, bw); D.band.within(g, () => wash(g, TRIM, INK, C.deep, (c) => D.bandLn.fill(g, c, bw)), bw);
    if (D.pose.mood === 'snap' && D.pose.since > 0.8 && D.pose.since < 0.95) for (let i = 0; i < 5; i++) { const a = -1.5 + i * 0.42; line(g, [[56 + Math.cos(a) * 40, -54 + Math.sin(a) * 40, 0.6], [56 + Math.cos(a) * 54, -54 + Math.sin(a) * 54, 6], [56 + Math.cos(a) * 72, -54 + Math.sin(a) * 72, 0.5]], INK); }
    if (p.blow > 0.5) pipe(g, t, w0[0], w0[1] - 6, Math.sin(t * 50) * 0.05 * (p.puff > 0.5 ? 1 : 0), 1.05, p.puff > 0.5 ? 1 : 0);
    if ((p.bead || 0) > 0.1) { const u = (t * 0.42) % 1, r = 8.6 * p.bead * Math.min(1, u * 5), y = -30 + 108 * inCubic(clamp((u - 0.22) / 0.7)); F.drop(g, -76 - 7 * Math.sin(clamp(u) * 2.6), y, r * (u > 0.94 ? (1 - u) * 16 : 1), Math.PI / 2, PAPER, INK); }      // one drop, and it takes its time
    sweat(g, t, p.sweat * (1 - close), PAPER, INK, 88, -40);
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-36, -1, 26], [35, -3, 23]], mouth: [chew * 5 * m.slide, m.top, Math.max(24, m.w * 0.86)], chin: [0, 92 + drop], brow: [0, -50, 48], top: [0, -80, 72, 60] });
    g.restore();
    D.hx = hx; D.hy = hy;
    if (s.mood === 'hurt' && s.moodT < 1) { const u = Math.max(0, s.moodT - 0.34), q = p.squish; rubber(g, hx - 104 + 14 * q - 420 * u, hy + 24 - 420 * u + 900 * u * u, 58, 0.4 - u * 14, tint(TRIM, INKBALL, BALLS[0]), { squash: 0.75 * q, dir: 0.1 }); if (!u) for (let i = 0; i < 7; i++) { const a = 1.9 + i * 0.4; line(g, [[hx - 100 + Math.cos(a) * 74, hy + 24 + Math.sin(a) * 78, 0.8], [hx - 100 + Math.cos(a) * 92, hy + 24 + Math.sin(a) * 96, 7], [hx - 100 + Math.cos(a) * 112, hy + 24 + Math.sin(a) * 118, 0.6]], INK); } const o = s.moodT; at(g, hx + 60 + 170 * o, hy + 40 - 210 * o + 420 * o * o, o * 15, 1.5, () => { g.fillStyle = INK; g.fillRect(-9.4, -11.4, 18.8, 22.8); g.fillStyle = PAPER; g.fillRect(-6, -8, 12, 16); }); }
    if (s.mood === 'hurt' && D.pose.from === 'dread' && s.moodT < 0.7) { const u = s.moodT; at(g, 160 + 190 * u, -110 - 420 * u + 900 * u * u, 7 * u, 1.1, () => glove(g)); }
    if (s.mood === 'think') count(g, t, s.moodT);
    if (p.over < 0.5) arm(g, t, f, skin);
    if (s.mood !== 'hurt' && s.mood !== 'dread' && D.pose.from === 'dread' && s.moodT < 0.42) { const u = s.moodT; at(g, 148 + 26 * u, -98 - 90 * u + 1900 * u * u, 1.6 * u, 1.03, () => glove(g)); }      // false alarm: it falls off the hand
    if (p.blow > 0.5 && p.puff > 0.5) for (let i = 0; i < 18; i++) { const b = i / 18 * TAU + 0.1, z = Math.floor(t * 14), r0 = 176 + 26 * F.hash(i + z * 7) + (i % 2) * 22, r1 = r0 + 64 + 26 * F.hash(i * 3 + z); if (Math.sin(b) > 0.6) continue; line(g, [[hx + Math.cos(b) * r0, hy + 50 + Math.sin(b) * r0, 0.6], [hx + Math.cos(b) * (r0 + 20), hy + 50 + Math.sin(b) * (r0 + 20), 15], [hx + Math.cos(b) * r1, hy + 50 + Math.sin(b) * r1, 0.6]], INK); }
    if (away) for (let i = 0; i < 7; i++) { const y = -300 + i * 46, d = Math.sign(away); line(g, [[-d * 90, y, 0.6], [-d * (200 + 60 * F.hash(i)), y + 4, 9], [-d * (420 + 90 * F.hash(i * 3)), y, 0.6]], INK); }
    g.restore();
  }
  const BLINKS = { idle: 1, smug: 1, think: 1, windup: 1, box: 1, cheer: 1 };       // a turn of the head begins with the lids
  /* what is left of him */
  function dust(g, u) { for (let i = 0; i < 7; i++) { const v = clamp((u - 0.04 * (i % 3)) / 0.62), x = -96 + i * 30 - v * (30 + 14 * (i % 3)), r = (15 + 9 * (i % 3)) * Math.sin(Math.sqrt(v) * Math.PI); if (r > 1) { dot(g, x, -12 - v * 34, r + 3.6, r * 0.84 + 3.6, INK); dot(g, x - 2, -14 - v * 34, r, r * 0.84, PAPER); } } }
  function sweat(g, t, k, fill, ink, x, y) { if (k < 0.15) return; for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, u = (t * 1.7 + i * 0.37) % 1, a = -0.8 - i * 0.18; F.drop(g, s * (x + u * 80), y - 12 * i + Math.sin(a) * u * 66 + u * u * 110, (7.5 - i * 0.6) * k * (1 - u * 0.5), s > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, fill, ink); } }
  /* the kid's whistle. on 1 = being blown */
  function pipe(g, t, x, y, a, k, on) { at(g, x, y, a, k, () => { wash(g, TRIM, PAPER, C.accent, (c) => D.whistle.draw(g, c, INK)); D.whistleLn.fill(g, INK); const q = on ? t * 40 : t * 3; dot(g, -9 + Math.cos(q) * 5 * on, -2 + Math.sin(q) * 5 * on, 6.4, 6.4, INK); }); }
  function wrap(g, x, y, a, w, fill, stripe, ink) { at(g, x, y, a, 1, () => { for (const [e, c] of [[3.6, ink], [0, fill]]) { g.beginPath(); g.moveTo(-w - e, -10 - e); g.quadraticCurveTo(0, -16 - e, w + e, -10 - e); g.lineTo(w + 1 + e, 14 + e); g.quadraticCurveTo(0, 8 + e, -w - 1 - e, 14 + e); g.closePath(); g.fillStyle = c; g.fill(); } for (const y of [-5, 4]) line(g, [[-w + 0.6, y + 0.3, 2.8], [0, y - 6, 4], [w - 0.6, y + 0.3, 2.8]], stripe); }); }
  /* 171. 176. 181. it only ever goes up */
  function count(g, t, u) { const n = 158 + Math.floor(u * 3.4) * 7, b = Math.exp(-((u * 3.4) % 1) * 5) * (Stage.calm ? 0 : 1), k = outBack(clamp((u - 0.16) / 0.14)); if (k <= 0) return; at(g, 148, -168, 0.06, k * (1 + 0.16 * b), () => { say(g, String(n), 0, 0, 40, 0, INK, 'Hand'); g.beginPath(); g.moveTo(0, 42); g.bezierCurveTo(-24, 28, -14, 14, 0, 25); g.bezierCurveTo(14, 14, 24, 28, 0, 42); g.fillStyle = tint(TRIM, INK, C.hot); g.fill(); }); }

  /* the arm that acts: shoulder, elbow, hand. It pumps while he runs */
  function arm(g, t, f, skin) {
    const { p, jog, st, bx, by } = f, near = clamp(p.reach, -0.3, 1), a = Math.sin(st - 0.2) * jog, b = Math.sin(st - 0.42) * jog, c = Math.sin(st - 0.8) * jog;
    if (p.plant > 0.5) { wing(g, t, f, skin, 0, 1); return; }
    const S = [100 + bx, -48 + by], E = [p.elbow[0] - a * 7, p.elbow[1] + a * 15 + by * 0.4], x = p.hand[0] + b * 7 + bx * 0.5, y = p.hand[1] - b * 44 + by * 0.3, w = p.wrist + c * 0.16, k = 1 + 0.75 * near, dx = Math.sin(w), dy = -Math.cos(w), W = [x - dx * 12, y - dy * 12];
    const fat = p.flex > 0.02 ? 1 : 0, mid = [lerp(S[0], E[0], 0.5), lerp(S[1], E[1], 0.5) + 2], up = [E[0] - S[0], E[1] - S[1]], L = Math.hypot(up[0], up[1]) || 1, nx = up[1] / L, ny = -up[0] / L;
    limb(g, [[S[0], S[1], 39], [mid[0], mid[1], 36], [E[0], E[1], 32]], [[E[0], E[1], 32], [lerp(E[0], W[0], 0.4) + 3, lerp(E[1], W[1], 0.4) + 2, 36 * (1 + 0.2 * near)], [W[0], W[1], 27 * (1 + 0.5 * near)]], skin.fill, INK, { seed: 1, sleeve: () => strap(g, f, 1) });
    if (fat) { const q = p.flex, bump = 9 * q, X = mid[0] + nx * (15 + bump * 0.4), Y = mid[1] + ny * (15 + bump * 0.4); dot(g, X, Y, 14 + bump * 0.6, 7 + bump, INK, Math.atan2(up[1], up[0])); dot(g, X - nx * 3.4, Y - ny * 3.4, 12.4 + bump * 0.6, 6 + bump, skin.fill, Math.atan2(up[1], up[0])); if (q > 0.6) for (const o of [-1, 0, 1]) { const a0 = Math.atan2(ny, nx) + o * 0.5, r = 26 + bump; line(g, [[X + Math.cos(a0) * r, Y + Math.sin(a0) * r, 0.5], [X + Math.cos(a0) * (r + 9), Y + Math.sin(a0) * (r + 9), 3.8], [X + Math.cos(a0) * (r + 19), Y + Math.sin(a0) * (r + 19), 0.4]], INK); } }      // look closer
    if (p.mitt > 0.5) { const j = Math.sin(t * 15 - 0.7) * (Stage.calm ? 0 : 1); at(g, x - 6 + j * 13, y - 40, p.wrist + j * 0.12, 1.03, () => glove(g)); return; }
    band(g, W[0] - dx * 13, W[1] - dy * 13, w, 17.5 * (1 + 0.5 * near));
    at(g, x, y, w, k, () => fingers(g, p.fingers, skin, Math.cos(w) > 0.35));
  }
  function glove(g) { wash(g, TRIM, PAPER, C.accent, (c) => { D.mitt.draw(g, c, INK); D.mitt.within(g, () => { D.mittSh.fill(g, INK); D.mittWeb.fill(g, INK); D.mittLace.fill(g, c); }); }); D.mittLn.fill(g, INK); D.mittSt.fill(g, INK); }
  /* the vest goes over the shoulder, so the arm comes out from under it. side 0 his right, 1 his left, -1 his left while everything is drawn mirrored */
  function strap(g, f, side) { g.save(); if (side < 0) g.scale(-1, 1); g.translate(f.bx, f.by + 80); g.rotate(f.p.lean + f.bx * 0.003); g.translate(0, -80); if (side) { g.scale(-1, 1); D.strap.fill(g, INK); } else wash(g, VEST, INK, C.deep, (c) => D.strap.fill(g, c)); D.strapLn.fill(g, PAPER); g.restore(); }
  /* any hand, and as soon as it is shut a fist of its own: four fingers and a thumb across them */
  function fingers(g, q, skin, lit, o = {}) {
    const ink = skin.ink; if (Math.min(...q.curl) < 0.93 || q.thumb < 0.5 || o.prop) return F.hand(g, q, skin, { long: o.long || 1.04, slim: o.slim || 0.94, shade: lit, prop: o.prop });
    if (o.fat) g.scale(o.fat, o.fat); D.fist.draw(g, skin.fill, ink); D.fist.within(g, () => { D.fistSh.fill(g, ink); }); D.fistLn.fill(g, ink); tube(g, [[-14, 7, 17], [-9, -17, 18], [12, -23, 15]], skin.fill, { w: [1.8, 5], ink, blunt: 1.15, shade: 1 }); dot(g, -15, 1, 7, 9, skin.fill, 0.2); line(g, [[-7, -26, 0.4], [-3, -20, 2.4], [-5, -13.5, 0.4]], ink); nail(g, 13, -23.4, 5.6, 4.6, 1.3, skin);
  }
  const band = (g, x, y, a, w) => wash(g, TRIM, INK, C.deep, (c) => wrap(g, x, y, a, w, PAPER, c, INK));

  /* the arm that is on your page: shoulder, an elbow that sticks out, and a hand that was told to lie still. gone 0..1 it is taken away: up, and down
     behind the desk. side 1: the other arm does the same, on the other corner */
  const TIPS = [[-52, 19, 15.6], [-25, 30, 17.4], [4, 33, 18], [33, 25, 17]], ROOTS = [[-45, -38], [-20, -41], [4, -42], [28, -40]];
  function wing(g, t, f, skin, gone, side) {
    const { p, jog, st, bx, by } = f, d = side ? -1 : 1, V = Stage.view, q = Stage.pageToScene(-200 * d, -V.pageH / 2), w = p.paw, u = smooth(0, 0.5, gone), v = smooth(0.5, 1, gone), S = [-100 + bx * d, -48 + by];
    let hx, hy; if (side) { hx = -p.hand[0]; hy = p.hand[1] + q.y; } else { hx = Math.max(q.x + 100, -178); hy = q.y - 6; } hy -= 62 * u; hx -= 12 * u; if (v) { hx = lerp(hx, S[0] - 46, v); hy = lerp(hy, 130, v * v); }
    const E = [lerp(side ? -p.elbow[0] : hx - 84, S[0] - 62, v), lerp(side ? p.elbow[1] : -102 + by * 0.5, -4, v)], W = [hx - 50, hy - 40], a = Math.atan2(-(W[0] - E[0]), W[1] - E[1]);
    g.save(); if (side) g.scale(-1, 1); g.save(); if (gone < 0.5) { const a0 = Stage.pageToScene(-200, -V.pageH / 2), b0 = Stage.pageToScene(200, -V.pageH / 2), m = -d * 0 + (side ? -1 : 1), l = side ? -b0.x : a0.x, r = side ? -a0.x : b0.x, ly = side ? b0.y : a0.y, ry = side ? a0.y : b0.y; g.beginPath(); for (const [x, y] of [[-900, -900], [900, -900], [900, ry], [r, ry], [l, ly], [l, 300], [-900, 300]]) g.lineTo(x - f.dx * m, y); g.closePath(); g.clip(); }
    limb(g, [[S[0], S[1], 39], [lerp(S[0], E[0], 0.5), lerp(S[1], E[1], 0.5) - 1, 36], [E[0], E[1], 32]], [[E[0], E[1], 32], [lerp(E[0], W[0], 0.45) - 4, lerp(E[1], W[1], 0.45) + 1, 36], [W[0] + 6, W[1] + 5, 28]], skin.fill, INK, { seed: 5, dark: side ? 0.2 : 0.3, sleeve: () => strap(g, f, side ? -1 : 0) }); g.restore();
    if (v < 0.98) { band(g, lerp(E[0], W[0], 0.7), lerp(E[1], W[1], 0.7), a, 18); at(g, hx, hy, -0.2 * u - 0.5 * v, 1.06, () => paw(g, t, f, skin, u, side)); }
    g.restore();
  }
  function paw(g, t, f, skin, off, other) {
    const { p, st } = f, w = p.paw, q = w.jog * (Stage.calm ? 0.5 : 1), kn = 7 * w.grip, held = skin.fill;
    /* how far each finger is off the paper: running on two of them, or all four in a row, or one that wants to know when it is his turn */
    const run = [0.14 * Math.abs(Math.sin(st)), 0.1 * Math.abs(Math.cos(st)), Math.max(0, -Math.sin(st)), Math.max(0, Math.sin(st))], R = (t * 2.5) % 1, T = (t * 3.4) % 1;
    const D4 = [0, 1, 2, 3].map((i) => { const r = (R - i * 0.13 + 1) % 1; return clamp(q * run[i] + w.roll * (r < 0.42 ? Math.sin(r / 0.42 * Math.PI) : 0) * 0.85 + (i === 3 ? w.tap * (T < 0.5 ? Math.sin(T * TAU) : 0) : 0) + w.splay * (0.62 + 0.3 * Math.sin(i * 2)) + off * 0.55, 0, 1.1); });
    const F4 = TIPS.map(([tx, ty, tw], i) => { const e = D4[i], [rx, ry] = ROOTS[i], out = (i - 1.6) * (4 * w.splay + 2.4 * e), x = tx + out, y = ty - 31 * e + 3 * w.grip; return { e, x, y, w: tw, rx, ry, kx: lerp(rx, x, 0.5) + (i < 2 ? -4 : 4) * (1 + w.grip), ky: lerp(ry, ty, 0.44) - 3 - 15 * e - kn }; });
    if (off < 0.4) for (const o of F4) dot(g, o.x + 7 + o.e * 7, Math.max(o.y, TIPS[0][1] - 4) - 3 + o.e * 24, o.w * 0.66 * (1 - o.e * 0.25), 8.4 * (1 - o.e * 0.4) * (1 - off * 2.4), INK, 0.1);
    // thumb, four fingers, and the back of the hand over their roots
    tube(g, [[20, -46, 22], [52, -32 - kn * 0.5, 19], [61, -5 - 5 * w.grip - 8 * w.splay, 14.6]], held, { w: [1.8, 5.2], ink: INK, blunt: 1.2, shade: 0.9 }); line(g, [[46, -29, 0.4], [52, -24, 2.4], [59, -27, 0.4]], INK); nail(g, 61.6, -2 - 5 * w.grip - 8 * w.splay, 4.8, 6, -0.15, skin);
    F4.forEach((o, i) => {
      tube(g, [[o.rx, o.ry, o.w * 1.04], [o.kx, o.ky, o.w * 1.14], [o.x, o.y - o.w * 0.42, o.w * 0.94]], held, { w: [1.8, 5.4], ink: INK, blunt: 1.08, shade: 0.9, inside: (c, s, N) => lick(c, s, N, INK, 0.24, 20 + i) });
      line(g, [[o.kx - o.w * 0.34, o.ky + 1.5, 0.4], [o.kx, o.ky - 2.6, 2.8], [o.kx + o.w * 0.32, o.ky + 1.5, 0.4]], INK); if (i !== 1 || other) line(g, [[o.kx - o.w * 0.24, o.ky + 6, 0.3], [o.kx, o.ky + 3, 1.9], [o.kx + o.w * 0.22, o.ky + 6, 0.3]], INK);
      if (i === 1 && !other) { const x = lerp(o.kx, o.x, 0.42), y = lerp(o.ky, o.y - 8, 0.42); at(g, x, y, Math.atan2(o.y - o.ky, o.x - o.kx) - Math.PI / 2, 1, () => { g.fillStyle = INK; g.fillRect(-o.w * 0.54, -7, o.w * 1.08, 14); g.fillStyle = PAPER; g.fillRect(-o.w * 0.5, -4.6, o.w, 9.2); dot(g, 0, 0, 2.6, 3.4, INK); }); }      // that one has a story
      nail(g, o.x + 0.4, o.y - o.w * 0.24, o.w * 0.29, o.w * 0.34, (i - 1.5) * -0.05, skin);
      if (o.e < 0.12 && w.jog > 0.4 && i > 1 && Math.cos(st) * (i === 2 ? -1 : 1) < 0) for (const s of [-1, 1]) line(g, [[o.x + s * (o.w * 0.72), o.y + 5, 0.4], [o.x + s * (o.w * 0.95), o.y + 1, 2.8], [o.x + s * (o.w * 1.2), o.y - 1, 0.3]], INK);
    });
    at(g, 0, w.grip * 5, 0, 1, () => { D.back.draw(g, held, INK); D.back.within(g, () => D.backSh.fill(g, INK)); D.backLn.fill(g, INK); });
  }
  /* a nail that has been bitten during every race */
  function nail(g, x, y, rx, ry, a, skin) { at(g, x, y, a, 1, () => { g.beginPath(); g.moveTo(-rx, -ry * 0.5); g.quadraticCurveTo(0, -ry * 1.25, rx, -ry * 0.5); g.lineTo(rx * 0.9, ry * 0.62); g.quadraticCurveTo(0, ry * 0.95, -rx * 0.9, ry * 0.62); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = skin.ink; g.stroke(); g.fillStyle = skin.nail; g.fill(); }); }
  function studentHand(g, t, s) {
    seep(g, t, s); const f = frame(t, s), p = f.p; if (D.gone || p.away) return; const k = wet.k[SKIN], draw = (skin) => { g.save(); g.translate(f.dx, f.dy); if (f.up < 0.5) { g.save(); g.translate(-f.dx * 0.6, p.sink ? -p.sink * 0.35 : -f.dy); wing(g, t, f, skin, f.up); g.restore(); } if (p.over >= 0.5) arm(g, t, f, skin); g.restore(); };
    draw(k >= 1 ? TAN : KID); if (k > 0 && k < 1) { g.save(); front(g, SKIN, 0); g.clip(); draw(TAN); g.restore(); }
  }
  /* one running shoe, toe to the right, sole at y 14 */
  function shoe(g, x, y, a, k, fill, ink, stripe) {
    at(g, x, y, a, k, () => {
      for (const [e, c] of [[4.4, ink], [0, fill]]) { g.beginPath(); g.moveTo(-24 - e, -20 - e); g.quadraticCurveTo(-6, -27 - e, 8 + e, -20 - e); g.quadraticCurveTo(20, -6 - e, 40 + e, -2 - e); g.quadraticCurveTo(52 + e, 4, 49 + e, 15 + e); g.lineTo(-26 - e, 15 + e); g.quadraticCurveTo(-32 - e, 0, -24 - e, -20 - e); g.closePath(); g.fillStyle = c; g.fill(); }
      g.fillStyle = ink; g.beginPath(); g.moveTo(-28, 7); g.lineTo(49, 7); g.lineTo(49, 11); g.lineTo(-28, 11); g.fill(); line(g, [[-14, 4, 3], [-2, -8, 6], [8, -16, 2]], stripe); line(g, [[2, 4, 3], [12, -5, 6], [18, -10, 2]], stripe); line(g, [[8, -20, 1], [16, -16, 2.6], [22, -8, 1]], ink); dot(g, 20, -20, 5, 3, ink, 0.6); dot(g, 14, -25, 5, 3, ink, -0.5);
    });
  }

  /* ================================================================ ARENA
     A poster of a gymnasium. The scoreboard counts what you owe. In the second round it counts who is still in, and that is a short list.
     M.wind -1 .. 1: he breathes in, he blows. Whatever hangs in here goes with it */
  function paintArena(g, mode, v) {
    seed(83000 + mode); const R = rnd(83), night = mode === 1; g.fillStyle = night ? C.ink : C.accent; g.fillRect(-520, -560, 1040, 700);
    for (let i = 0; i < 26; i++) {                                    // everything points at him
      const a = -Math.PI * (0.02 + 0.96 * (i + 0.5) / 26), w = (i % 2 ? 0.036 : 0.05) * R.range(0.8, 1.3); if (i % 2 && !night) continue; g.fillStyle = night ? (i % 2 ? C.deep : C.ink) : C.pale;
      g.beginPath(); g.moveTo(Math.cos(a) * 60, -200 + Math.sin(a) * 60); g.lineTo(Math.cos(a - w) * 900, -200 + Math.sin(a - w) * 900); g.lineTo(Math.cos(a + w) * 900, -200 + Math.sin(a + w) * 900); g.fill();
    }
    // bleachers, full of people who have already been
    for (const d of [-1, 1]) for (let j = 0; j < 4; j++) { const y = -206 + j * 34, x0 = d * (190 - j * 10), x1 = d * 440; blot(`${x0},${y}! ${x1},${y - 26}! ${x1},${y + 20}! ${x0},${y + 30}!`, { rough: 1.4 }).fill(g, C.ink); brush(`${x0},${y + 2},2 ${(x0 + x1) / 2},${y - 11},5 ${x1},${y - 24},4`, { rough: 0.6 }).fill(g, night ? C.deep : C.hot); }
    // shelf on the left: the good knee
    brush('-440,-240,9 -330,-243,10 -238,-240,8', { rough: 0.7 }).fill(g, C.ink); brush('-440,-244,3 -330,-247,3.6 -240,-244,3', { rough: 0.5 }).fill(g, C.hot);
    // the floor
    g.fillStyle = C.ink; g.fillRect(-520, -60, 1040, 900); for (let i = 0, y = 20; y < v.b + 40; y += 24 + i * 3, i++) for (const d of [-1, 1]) { const x = d * (232 + R() * 40); brush(`${x},${y},1 ${x + d * 60},${y + 1},7 ${x + d * 180},${y},2`, { rough: 1, step: 9 }).fill(g, i % 3 === 1 ? C.accent : C.hot); }
  }
  function buildArena() {
    seed(83600); A = { sprites: [], owe: null, extra: 0, sore: false, since: null, swing: late(6, 0.12) }; const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); A.sprites.push(s); return s; };
    A.tear = blot(F.star(15, 70, 112, 84), { rough: 1 });
    A.board = bake((g) => {
      brush('-52,-130,8 -50,-60,7', { rough: 0.4 }).fill(g, C.ink); brush('52,-130,8 50,-60,7', { rough: 0.4 }).fill(g, C.ink);
      form('-92,-62! 92,-62! 92,46! -92,46!', { w: [3, 9], rough: 0.8 }).draw(g, C.ink, C.ink); form('-85,-55! 85,-55! 85,39! -85,39!', { w: [0, 0], rough: 0.6 }).inn.fill(g, C.hot); form('-77,-23! 77,-23! 77,32! -77,32!', { w: [2, 4], rough: 0.5 }).black(g, C.ink);
      for (const x of [-80, 80]) for (const y of [-49, 34]) dot(g, x, y, 2.6, 2.6, C.ink);
    }, [-104, -132, 108, 62]);
    // "I got one good knee and it's in a jar"
    A.jar = bake((g) => {
      form('-31,-52! 31,-52! 33,30 26,38! -26,38! -33,30', { w: [2.4, 6], rough: 0.6 }).draw(g, C.accent, C.ink); blot('12,-52! 31,-52! 33,30 26,38! 8,38! 16,0', { rough: 0.8 }).fill(g, C.ink); form('-35,-68! 35,-68! 35,-50! -35,-50!', { w: [2, 5], rough: 0.5 }).draw(g, C.deep, C.ink);
      brush('-24,-42,.8 -26,-10,4.4 -23,24,.8', { rough: 0.4 }).fill(g, C.pale);
    }, [-42, -76, 44, 46]);
    A.knee = bake((g) => { form('-9,-19! 0,-22 9,-19! 8,-9 15,0 8,10 9,20! 0,23 -9,20! -8,10 -15,0 -8,-9', { w: [1.8, 4], rough: 0.5 }).draw(g, C.pale, C.ink); brush('-6,-3,.6 0,3,3 6,-3,.6', { rough: 0.2 }).fill(g, C.ink); brush('-7,-12,1 0,-9,2 7,-12,1', { rough: 0.2 }).fill(g, C.ink); }, [-20, -26, 20, 28]);
    A.cup = bake((g) => { form('-24,-44! 24,-44! 19,-14 6,-2! 6,12! 20,18! 20,28! -20,28! -20,18! -6,12! -6,-2! -19,-14', { w: [2, 5], rough: 0.6 }).draw(g, C.pale, C.ink); blot('9,-44! 24,-44! 19,-14 6,-2! 6,12! 20,18! 20,28! 4,28! 2,0', { rough: 0.6 }).fill(g, C.ink); say(g, '2nd', -7, -27, 16.5, 0, C.hot, 'Display'); }, [-32, -52, 32, 36]);
    A.balls = BALLS.map((c) => [0, 1].map((k) => bake((g) => rubber(g, 0, 0, 50, 0.5 + k * 1.9, c, { edge: 5 }), [-58, -58, 62, 63], { still: true, zoom: 1.1 })));
    L.arena = Stage.layer((g, v) => paintArena(g, 0, v)); L.night = Stage.layer((g, v) => paintArena(g, 1, v));
  }
  /* every hit he takes is ten laps for you. In the second round one more is out every two seconds, until there is only one left */
  function owed(t, s) {
    const dark = s.enraged > 0.5, down = s.mood === 'dying' ? s.moodT : -1; if (s.mood === 'hurt' || s.mood === 'dying') { if (!A.sore) A.extra += 10; A.sore = true; } else A.sore = false;
    if (dark && A.since === null) A.since = t; if (!dark) A.since = null; if (A.since > t) A.since = t;
    if (down > 0.5) return { label: 'LAPS OWED', str: down < 1.35 ? String(Math.round((412 + A.extra) * Math.pow(1 - (down - 0.5) / 0.85, 2))).padStart(3, '0') : '000', quick: down < 1.35, ashamed: smooth(1.3, 1.6, down) };
    if (dark) { const n = Math.max(1, 23 - Math.floor((t - A.since) / 1.9)); return { label: 'STILL IN', str: n > 1 ? String(n) : 'YOU', last: n < 2 }; }
    return { label: 'LAPS OWED', str: String(412 + A.extra + Math.floor(t / 1.7) % 9000) };
  }
  function scoreboard(g, t, s, x, k) {
    const o = owed(t, s), q = A.owe, wind = M.wind || 0; if (!q || t < q.t) A.owe = { now: o.str, was: o.str, label: o.label, old: o.label, t: -9, turned: -9 }; else { if (q.now !== o.str) { q.was = q.now; q.now = o.str; q.t = t; } if (q.label !== o.label) { q.old = q.label; q.label = o.label; q.turned = t; } } const b = A.owe, u = o.quick ? 1 : clamp((t - b.t) / 0.17), v = clamp((t - b.turned) / 0.3), sh = o.ashamed || 0, last = o.last && !s.calm ? Math.sin(t * 34) * 0.012 * (Math.sin(t * 2.4) > 0 ? 1 : 0) : 0, hang = A.swing(t, wind * 0.1);
    const flip = (z) => Math.max(0.04, Math.abs(1 - 2 * z));
    at(g, x, -300 - 130 * k, 0.04 + 0.012 * Math.sin(t * 1.3) + hang + last + 0.13 * sh, 1, () => { g.translate(0, 130 * k); g.scale(k, k); A.board.draw(g);
      at(g, 0, -39, 0, 1, () => say(g, v < 0.5 ? b.old : b.label, 0, 0, 22.5, 0, C.ink, 'Display'), flip(v));
      const str = u < 0.5 && b.was.length === b.now.length ? b.was : b.now, size = str.length > 3 ? 44 : 50, w = BT.Type.width(str, size); let X = -w / 2; g.save(); g.beginPath(); g.rect(-77, -23, 154, 55); g.clip();
      for (let i = 0; i < str.length; i++) { const c = str[i], z = BT.Type.width(c, size), turn = b.was.length !== b.now.length || b.was[i] !== b.now[i] ? flip(u) : 1; at(g, X + z / 2, 4, 0, 1, () => BT.Type.text(g, c, 0, 0, size, o.last ? C.hot : C.accent, { align: 'center', dry: false }), turn); X += z; } g.restore();
      line(g, [[-77, 4.6, 1.6], [77, 4.6, 1.6]], C.ink); if (sh > 0.05) F.drop(g, 70 + 5 * sh, -34 + 22 * ((t * 0.7) % 1), 8 * sh, Math.PI / 2, C.pale, C.ink);
    });
  }
  function world(g, t, s) {
    inWorld = true; const e = s.enraged, wind = M.wind || 0; if (L.night.dirty && (e > 0 || s.hp < 0.7)) L.night.paint();
    if (e <= 0) lay(g, L.arena); else if (e >= 1) lay(g, L.night);
    else { lay(g, L.arena); g.save(); g.translate(0, -200); A.tear.clip(g, (x, y, o) => { const k = e * e * 6.2; o[0] = x * k; o[1] = y * k; }); g.translate(0, 200); lay(g, L.night); g.restore(); }
    const dark = e > 0.5, wide = Stage.view.r > 300;
    if (wide) { at(g, -322, -284, 0, 0.92, () => { A.jar.draw(g); const k = Math.floor(t * 1.1) % 3 === 0 ? Math.abs(Math.sin(t * 16)) * 7 : 0; at(g, -4, -4 - k + Math.sin(t * 1.7) * 3, Math.sin(t * 1.1) * 0.3, 1, () => A.knee.draw(g)); g.fillStyle = C.ink; g.fillRect(-36, 6, 72, 36); g.fillStyle = C.pale; g.fillRect(-33.6, 8.4, 67.2, 31.2); say(g, 'GOOD', -1, 16.6, 17, -0.02, C.ink, 'Display'); say(g, 'KNEE', 1, 32, 17, -0.02, C.hot, 'Display'); }); at(g, -262, -272, 0, 0.96, () => A.cup.draw(g)); }
    // the crowd does the wave, because he is watching. when he blows they duck
    g.fillStyle = C.ink; for (const d of [-1, 1]) for (let i = 0; i < 9; i++) { const x = d * (206 + i * 25), y = -204 - i * 1.4 + 17 * Math.max(0, wind), k = Math.pow(Math.max(0, Math.sin(t * 2.6 - i * 0.42 - d)), 3) * 15 * (1 - Math.abs(wind)); if (Math.abs(x) > Stage.view.r + 20) break; dot(g, x, y - k, 11, 12, C.ink); g.fillRect(x - 11, y - k, 22, 30 + k); if (k > 6) for (const q of [-1, 1]) line(g, [[x + q * 9, y - k + 14, 6], [x + q * 15, y - k - 14, 5]], C.ink); if (dark) { dot(g, x - 3.6, y - k, 2.4, 2.8, C.accent); dot(g, x + 3.6, y - k, 2.4, 2.8, C.accent); } }
    if (dark) for (let i = 0; i < 6; i++) { const u = (t * (0.34 + 0.07 * i) + i * 0.31) % 1, x = (i % 2 ? 1 : -1) * (110 + 46 * i) , y = -420 + u * 330, b = 0.3 + 0.12 * (i % 3); if (Math.abs(x) < Stage.view.r + 40) at(g, x + Math.sin(u * 5) * 12, y, u * 6 + i, b, () => A.balls[i % 4][0].draw(g)); }
    scoreboard(g, t, s, wide ? 196 : 162, wide ? 0.92 : 0.82);
    ropeKid(g, t, -190, -262, 1.02, GREY, { old: 1, fear: dark ? 1 : Math.max(s.hurt, M.scare || 0, s.mood === 'roar' || s.mood === 'attack' || s.mood === 'crossed' ? 1 : 0), look: clamp((s.look.x + 196) / 200, -1, 1), blow: -0.16 * wind, up: (M.scare || 0) * 20 });
  }

  /* ================================================================ COACH
     Head space: 0,0 is between his eyes; the head hangs at scene 0,-262. It is far too small, until it is not.
       head   x y turn size      chin  tips the head back      eye [left, right] open, iris, ang, cross: both on the end of his nose
       brow   [up, slant (+ angry)]: one brow, two ends      mouth  w, top, open, teeth 0..1 clenched, smile, skew
       chest  how much air is in him     deflate 0..1      heave  how hard he bounces     yell  whether he is in the middle of a sentence
       use    what the right arm does. 0 it points at you: jab x, y, turn, size. 1 anything else: hand x, y, elbow, wrist, fingers;
              hold 0 nothing, 1 stopwatch, 2 yellow card, 3 medal, 4 the sign, 5 his whistle. There is one right arm, and it comes out of the right shoulder
       pipe   the whistle: 0 on its cord, 1 between his teeth, 2 being blown      puff cheeks      tilt of the shoulders      gulp how loud the whistle is in there
       lunge  into your face until only the mouth is left      tender  he thinks nobody is looking      slip  the sweatband has come down */
  const MAN0 = {
    x: 0, y: 0, turn: 0, size: 1, chin: 0, eye: [1, 1], iris: 1, ang: 0.6, cross: 0, brow: [0, 0.5], mouth: { w: 34, top: 48, open: 23, teeth: 1, smile: -5, skew: 0.3 }, chest: 0, deflate: 0, heave: 1, yell: 0,
    use: 0, jab: [152, -98, 0, 1], hand: [172, -40], wrist: -0.1, fingers: FIST, elbow: [236, 20], hold: 0, flex: 0, pipe: 0, puff: 0, tilt: 0, sink: 0, lead: [0, 0, 0], grip: 0, pump: 1, sweat: 0, gulp: 0, lunge: 0, tender: 0, slip: 0, still: 0, wind: 0,
  };
  const MANPART = {
    x: 'head', y: 'head', turn: 'head', size: 'head', chin: 'head', eye: 'eyes', iris: 'eyes', ang: 'eyes', cross: 'eyes', brow: 'face', mouth: 'face', chest: 'body', deflate: 'soft', heave: 'soft', yell: 'soft', use: 'cut', jab: 'hand', hand: 'hand', wrist: 'wrist', fingers: 'fingers', elbow: 'elbow',
    hold: 'cut', flex: 'soft', pipe: 'cut', puff: 'face', tilt: 'body', sink: 'soft', lead: 'eyes', grip: 'soft', pump: 'soft', sweat: 'soft', gulp: 'cut', lunge: 'far', tender: 'soft', slip: 'loose', still: 'soft', wind: 'soft',
  };
  const MANTEMPO = { hurt: [3.2, 0, 1.5], crossed: [4, 0, 1.5], dread: [1.6, 0.4, 1.1], attack: [2.8, 0, 1.4], rattled: [1.4, 0.6, 1], windup: [0.8, 1.2, 1.1], roar: [1.7, 0.6, 1], dying: [1.6, 0, 1.3], lunge: [1.6, 0, 1.3], idle: [0.85, 0.5, 1.15] };
  const CLICK = { curl: [0.6, 0.72, 0.8, 0.86], spread: 0.1, thumb: 0.3, tuck: 0.5, lean: 0 }, CARD = { curl: [0.5, 0.62, 0.9, 1], spread: 0, thumb: 0.42, tuck: 0.5, lean: 0 };
  const MAN = {
    idle: (mt, t) => { const y = Math.sin(t * 2.6 + 0.5); return { yell: clamp(y * 1.5 - 0.35), x: 5 * Math.sin(t * 0.7), turn: 0.03 * Math.sin(t * 0.9) }; },
    /* one arm. then he looks at it. then he looks whether you looked */
    smug: (mt, t) => { const u = mt % 2.2, away = pulse(u, 0.25, 0.4, 1.15, 1.3); return { x: lerp(-34, -20, away), y: -2, turn: lerp(-0.08, 0.16, away), eye: [0.5, 0.55], ang: 0.1, brow: [9, 0.05], mouth: { w: 33, top: 50, open: 15, teeth: 1, smile: 11, skew: 0.6 }, lead: [away * 0.95, -0.1, 0.4 + 0.4 * away], use: 1, jab: [140, -190, 0, 0.8], hand: [122, -186 + Math.sin(t * 5) * 5], wrist: -0.1, fingers: FIST, elbow: [184, -30], flex: 1, heave: 0.45, tilt: -0.05 }; },
    think: (mt, t) => ({ x: 10, y: 2, turn: 0.15, eye: [0.8, 0.7], ang: 0, lead: [0.62, 0.62, 0.95], brow: [10, -0.1], mouth: { w: 18, top: 54, open: 5 + 3 * Math.sin(t * 9), teeth: 0, smile: -3, skew: 0.6 }, use: 1, jab: [150, -150, 0, 0.8], hand: [142, -118 + Math.sin(t * 1.4) * 3], wrist: -0.16, fingers: { ...CLICK, thumb: 0.3 + 0.22 * (Math.floor(t * 2.2) % 2) }, hold: 1, elbow: [232, 14], heave: 0.35 }),
    /* INTERFERENCE. he is also the ref */
    rattled: (mt, t) => { const j = Stage.calm ? 0 : Math.exp(-mt * 1.2); return { x: -8 + Math.sin(t * 38) * 1.8 * j, y: -10, turn: -0.09, size: 1.12, eye: [1.35, 1.3], iris: 0.5, ang: -0.2, brow: [17, -0.45], mouth: { w: 27, top: 50, open: 30 + Math.sin(t * 27) * 3 * j, teeth: 0, smile: -9, skew: 0 }, use: 1, jab: [150, -150, 0, 0.8], hand: [148 + Math.sin(t * 31) * 2 * j, track(mt, [[0, -40], [0.2, -136, 1], [0.32, -116]])], wrist: -0.1 + 0.09 * Math.sin(mt * 15) * Math.exp(-mt * 2.4), fingers: CARD, hold: 2, elbow: [234, 14], heave: 0, chest: 0.4, tilt: 0.05, sweat: 1, pump: 0, grip: 1 }; },
    /* he has swallowed the whistle */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.6, 1.3, mt) * 0.5, w = mt > 0.3 && !Stage.calm ? Math.sin(t * 41) : 0;
      return { x: 6 + w * 2.4, y: 6 - 8 * b, turn: -0.1 - 0.16 * b * k + w * 0.014, size: 1.2 + 0.42 * b, eye: [1.4 + 0.25 * b, 0.95], iris: 0.42, ang: -0.3, lead: [0, 0.7, 1], brow: [20, -0.6], mouth: { w: 10, top: 53, open: 8 + 4 * b + w, teeth: 0, smile: -2, skew: 0.5 }, puff: (0.9 + 0.8 * b) * k + w * 0.05, pipe: 1, gulp: b, use: 1, jab: [180, -130, 0, 0.8], hand: [196, -62 - 16 * b * k], wrist: 0.4, fingers: { curl: [0.3, 0.1, 0.16, 0.4], spread: 1.3, thumb: -1.1, tuck: 0.4, lean: 0 }, elbow: [252, 34], heave: 0, chest: -0.3, tilt: 0.06, sweat: 1, pump: 0, grip: 1 };
    },
    /* he saw this in a cartoon and he has had the sign ready since */
    dread: (mt, t) => ({ x: -34 + Math.sin(t * 38) * 1.2, y: 6, turn: 0.07, size: 1.42, eye: [1.42, 1.36], iris: 0.46, ang: -0.2, brow: [20, -0.55], mouth: { w: 15, top: 56, open: 7, teeth: 0, smile: -8, skew: 0 }, use: 1, jab: [160, 40, 0, 0.8], hand: [158 + Math.sin(t * 31) * 1.4, track(mt, [[0, 70], [0.06, 70], [0.17, -66, 1], [0.27, -54]])], wrist: 0.02, fingers: FIST, hold: 4, elbow: [242, 56], heave: 0, chest: -0.2, tilt: 0.04, sweat: 1, pump: 0, grip: 1 }),
    /* air. all of it */
    windup: (mt, t) => { const k = smooth(0, 0.9, mt), j = Stage.calm ? 0 : k; return { x: Math.sin(t * 43) * 1.6 * j, y: -6 + 26 * k, size: 1.1 + 0.06 * k, chin: 1, eye: [0.62, 0.62], iris: 0.55, ang: 1, brow: [-6, 0.85], mouth: { w: 21, top: 50, open: 9, teeth: 1, smile: 0, skew: 0 }, pipe: 1, puff: 0.7 + 0.5 * k, chest: 2.3 * k, jab: [172, -66, -0.06, 1.12], heave: 0.12, sweat: 0.6, pump: 0, grip: 1, wind: -k }; },
    /* SPRINT.blow is where the whistle starts */
    attack: (mt, t) => ({
      x: 0, y: track(mt, [[0, -14], [SPRINT.blow - 0.05, -28], [SPRINT.blow + 0.04, 44, 1], [0.74, 34], [1.1, 0]]), turn: Math.sin(t * 60) * 0.02, size: track(mt, [[0, 1.16], [SPRINT.blow - 0.05, 0.9], [SPRINT.blow + 0.04, 2.15, 1], [0.74, 1.95], [1.1, 1]]), eye: [1.3, 1.3], iris: 0.4, ang: 0.5, brow: [2, 0.6], mouth: { w: 21, top: 50, open: 10, teeth: 1, smile: 0, skew: 0 }, pipe: 2, puff: track(mt, [[0, 1.2], [SPRINT.blow - 0.03, 1.55], [SPRINT.blow + 0.06, 1.1, 1], [0.84, 0.3], [1.1, 0]]), chest: track(mt, [[0, 2.3], [SPRINT.blow - 0.03, 2.8], [SPRINT.blow + 0.1, -0.7, 1], [0.8, -0.5], [1.1, 0]]),
      jab: track(mt, [[0, [172, -66, -0.06, 1.12]], [SPRINT.blow - 0.05, [196, -120, 0.1, 1]], [SPRINT.blow + 0.04, [232, 150, 0, 0.8], 1], [0.82, [232, 150, 0, 0.8]], [1.1, [152, -98, 0, 1]]]), heave: 0, sweat: 0.6, pump: 0, grip: 1, wind: track(mt, [[0, -1], [SPRINT.blow - 0.02, -1], [SPRINT.blow + 0.05, 1, 1], [0.74, 0.8], [1.05, 0]]),
    }),
    roar: (mt, t) => ({ x: Math.sin(t * 47) * 3, y: 44 + Math.sin(t * 41) * 3, turn: Math.sin(t * 5) * 0.05, size: 2.0, eye: [1.2, 1.2], iris: 0.42, ang: 0.8, brow: [4, 0.7], mouth: { w: 46, top: 36, open: 62 + Math.sin(t * 29) * 4, teeth: 0, smile: -4, skew: 0 }, chest: 0.8, use: 1, jab: [190, -190, 0, 0.8], hand: [188 + 3 * Math.sin(t * 13), -186 - 12 * Math.abs(Math.sin(t * 9))], wrist: 0.12 + 0.05 * Math.sin(t * 13), fingers: FIST, elbow: [238, -20], heave: 0, sweat: 1, pump: 0, grip: 1, wind: 0.7 }),
    /* a slow puncture. and then, at a normal volume, "Kid" */
    dying: (mt, t) => { const k = smooth(0.12, 1.05, mt), w = Stage.calm ? 0 : (1 - k) * Math.min(1, mt * 5); return { x: Math.sin(t * 23) * 34 * w, y: 82 * k - 16 * w, turn: 0.26 * Math.sin(t * 17) * w - 0.1 * k, size: 1.35 - 0.3 * k, eye: [lerp(1.1, 0.42, k), lerp(1.1, 0.42, k)], iris: 1, ang: -0.6 * k, brow: [12, -0.5], mouth: { w: 24, top: 52, open: lerp(12, 2, k), teeth: 0, smile: lerp(-2, 7, k), skew: 0.3 }, deflate: k, chest: -0.4 * k, use: 1, jab: [200, 90, 0, 0.7], hand: [130, lerp(74, -100, smooth(0.66, 0.98, mt))], wrist: -0.2, fingers: { curl: [0.5, 0.6, 0.86, 0.9], spread: 0, thumb: 0.4, tuck: 0.4, lean: 0 }, hold: mt > 0.5 ? 3 : 0, elbow: [226, 50], heave: 0, sink: 380 * inCubic(clamp((mt - 2.3) / 1.6)), pump: 0, lead: [0, 0.1, 0.6 * k], tilt: 0.05 * Math.sin(t * 13) * w }; },
    /* the finger has pointed at everybody. now it does not know where to point */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.5], [0.3, 0.42]]); return { x: 26 * j, y: 12 * j - 4, turn: 0.24 * j - 0.02, size: 1.3, eye: [1.3, 1.24], iris: 1.25, ang: -0.2, cross: smooth(0.05, 0.17, mt), brow: [17, -0.5], mouth: { w: 9, top: 58, open: 2, teeth: 0, smile: -5, skew: -0.4 }, chest: 0.6 * smooth(0.1, 0.3, mt), puff: 0.35 * smooth(0.14, 0.34, mt), use: 1, jab: [180, -180, 0, 0.8], hand: [track(mt, [[0.1, 190], [0.3, 212]]), track(mt, [[0.1, -180], [0.3, -184]])], wrist: track(mt, [[0.12, 0.25], [0.32, -1.3]]), fingers: FINGER, elbow: [262, -196], heave: 0, still: mt > 0.12 ? 1 : 0, slip: track(mt, [[0.05, 0], [0.2, 1]]), pump: 0, grip: 0.4, tilt: 0.03 * j }; },
    /* into your face, until only the mouth is left */
    lunge: (mt, t) => { const L = mt < 0.24 ? -0.12 * Math.sin(mt / 0.24 * Math.PI) : mt < 0.35 ? Math.pow((mt - 0.24) / 0.11, 2) : mt < 1.78 ? 1 : 1 - outCubic((mt - 1.78) / 0.34); return { lunge: L, heave: 1 - clamp(L), x: 0, turn: 0, mouth: { w: 46, top: 40, open: L > 0 ? 50 + Math.sin(t * 27) * 7 : 23, teeth: L > 0 ? 0 : 1, smile: -4, skew: 0 }, pump: 1 - clamp(L), wind: 0.4 * clamp(L) }; },
    /* something nobody was meant to see */
    tender: (mt) => { const k = pulse(mt, 0.05, 0.5, 2.3, 2.42); return { tender: k, heave: 1 - k, turn: 0.12 * k, eye: [lerp(1, 0.85, k), lerp(1, 0.85, k)], ang: 0.6 * (1 - k), brow: [13 * k, lerp(0.5, -0.35, k)], lead: [-0.75, 0.95, k], mouth: { w: lerp(34, 22, k), top: 49, open: lerp(23, 1, k), teeth: 1 - k, smile: lerp(-5, 9, k), skew: 0.3 }, pump: 1 - k }; },
    /* YOU UP THERE */
    climb: (mt, t) => { const k = pulse(mt, 0.08, 0.26, 1.5, 1.75), y = 0.5 + 0.5 * Math.sin(t * 13); return { x: -20 * k, turn: 0.13 * k, size: 1 + 0.12 * k, lead: [-1, -0.25, k], brow: [2, 0.75], ang: 0.8, heave: 0.3, mouth: { w: 36, top: 47, open: lerp(23, 24 + 16 * y, k), teeth: 1 - k, smile: -7, skew: -0.8 * k }, jab: [152 - 22 * k, -98 - 26 * k - 8 * y * k, -0.2 * k, 1 + 0.08 * k], pump: 1 - k }; },
  };
  const BEATS = 5.2;                                                  // he bounces on this
  const ACTS = ['lunge', 'climb', 'tender'], ACTLAST = { lunge: 2.15, climb: 1.8, tender: 2.6 }, PAUSE = 3.1, CIRCUIT = ACTS.reduce((n, k) => n + PAUSE + ACTLAST[k], 0);
  function posture(t, s) {
    if (s.mood !== M.was) { M.was = s.mood; if (s.mood === 'idle') M.turns++; } let m = s.mood, mt = s.moodT; const n = M.nerve(t, m === 'idle' || m === 'smug' || m === 'think' ? s.load || 0 : 0);
    if (m === 'idle' && n < 0.25) { let u = mt % CIRCUIT, i = M.turns; for (let g = 0; g < 9; g++) { const k = ACTS[i++ % ACTS.length]; if (!(u >= PAUSE)) break; u -= PAUSE; if (u < ACTLAST[k]) { if (!(k === 'lunge' && (s.calm || s.talk > 0.05))) { m = k; mt = u; } break; } u -= ACTLAST[k]; } }
    return brood(M.pose(s, t, m, mt), n, t);
  }
  /* s.load for a man like that: he looks at it in the middle of a sentence, the sentence stops, the finger gets heavy. In the end he holds on to his whistle */
  function brood(p, n, t) {
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.36, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.5) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.55 + 0.2 * b, 0.68 + 0.2 * b), c * 0.9), m = p.mouth, h = c > 0.45 ? 1 : 0, j = Stage.calm ? 0 : c * Math.sin(t * 39) * 1.3, stiff = p.use > 0.5 ? 0 : b;
    return { ...p, x: lerp(p.x, -22, c), y: p.y + 16 * c, turn: lerp(p.turn, -0.12, c), size: p.size * (1 - 0.05 * c), lead: F.mix(p.lead, [-0.1, 1, 1], peek), iris: p.iris * (1 - 0.42 * Math.max(0.5 * b, c)), eye: [lerp(p.eye[0], 1.26, Math.max(b * 0.6, c)), lerp(p.eye[1], 1.2, Math.max(b * 0.6, c))], ang: p.ang * (1 - b), brow: [lerp(p.brow[0], 14, b), lerp(p.brow[1], -0.35, b)], yell: p.yell * (1 - b), heave: p.heave * (1 - 0.6 * b) * (1 - 0.8 * c), pump: p.pump * (1 - 0.7 * b), grip: Math.max(p.grip, c),
      mouth: { w: lerp(m.w, 35, b), top: lerp(m.top, 50, b), open: lerp(m.open, 15, b), teeth: lerp(m.teeth, 1, b), smile: lerp(m.smile, 6 - 9 * c, b), skew: lerp(m.skew, 0.5, b) }, bead: b, sweat: Math.max(p.sweat, 0.9 * c), chest: lerp(p.chest, -1.3, c), tilt: p.tilt - 0.055 * c,
      jab: F.mix(p.jab, [138, -72, 0.24, 0.94], Math.max(stiff * 0.45, c)), use: h || p.use, hold: h ? 5 : p.hold, hand: F.mix(p.hand, [74 + j, -46], c), elbow: F.mix(p.elbow, [226, 40], c), wrist: lerp(p.wrist, -0.72, c), fingers: F.mix(p.fingers, FIST, c), flex: p.flex * (1 - b) };
  }

  function buildCoach() {
    seed(85000); M = { pose: mover(MAN0, MAN, MANPART, MANTEMPO), look: F.gaze(260), nerve: late(7, 1), was: null, turns: 0, wind: 0, scare: 0, bit: false, bitAt: -1, fly: 1, tipX: late(16, 0.25), tipY: late(19, 0.25), jowl: late(26, 0.24), medalSwing: late(8, 0.16), hang: late(9, 0.18), bob: late(14, 0.24) };
    const mid = { rough: 0.9 };
    // the triangle
    M.jacket = form('-480,120! -478,-40 -440,-118 -366,-170 -262,-200 -160,-222 -96,-250 -52,-276! 52,-276! 96,-250 160,-222 262,-200 366,-170 440,-118 478,-40 480,120!', { w: [4, 10], rough: 1.4, step: 7 });
    M.jacketSh = all(['22,-280! 54,-220 34,-160 74,-120 58,-60 104,-10 90,130! 500,130! 500,-160! 200,-240!', '-268,-56! -210,-8 -116,4 -40,-22 4,-44! 10,130! -268,130!', '-120,-240! -84,-196 -36,-160 -6,-140! -4,-168! -50,-196! -96,-238!', '-500,-60! -420,-30 -390,40 -400,130! -500,130!'], blot, { rough: 1.6, step: 7 });
    M.jacketFe = merge(feather('50,-222 34,-160 72,-120 58,-60 102,-10', { n: 20, len: [16, 52], w: 11, dir: Math.PI + 0.2 }), feather('-256,-52 -200,-8 -116,2 -44,-22', { n: 13, len: [10, 30], w: 9, dir: -1.7 }));
    M.stripes = all(['-86,-252,9 -168,-214,13 -270,-190,15 -366,-156,17 -434,-90,18 -462,20,18', '-110,-226,8 -180,-190,12 -276,-166,14 -350,-134,16 -404,-76,17 -426,20,17'], brush, { rough: 0.8 }); M.stripesR = all(['86,-252,9 168,-214,13 270,-190,15 366,-156,17 434,-90,18 462,20,18', '110,-226,8 180,-190,12 276,-166,14 350,-134,16 404,-76,17 426,20,17'], brush, { rough: 0.8 });
    M.jacketLn = all(['4,-210,2 0,-120,6 6,-30,6 0,80,4', '-150,-120,.6 -120,-96,5 -116,-66,1', '-210,-150,.6 -196,-112,6 -210,-70,1.6', '-60,-60,.6 -96,-44,5 -150,-44,1', '26,-70,.6 60,-50,5 110,-52,1'], brush, { rough: 0.8 });
    M.tee = blot('-44,-276! -14,-190 2,-168! 18,-190 44,-276!', { rough: 0.6 });
    M.collar = [form('-50,-282! -92,-262 -112,-236! -58,-190! -8,-168! -30,-222!', { w: [2.4, 6.5], rough: 0.7 }), form('50,-282! 92,-262 112,-236! 62,-190! 12,-168! 30,-222!', { w: [2.4, 6.5], rough: 0.7 })];
    M.pull = form('-7,0! 7,0! 6,22! -6,22!', { w: [1.6, 4], rough: 0.3 });
    // where the picture of him stops: a bench, brushed in, not a ruler
    M.bench = blot('-540,70! -470,63 -390,69 -300,62 -210,66 -90,61 40,66 150,61 230,67 330,62 420,68 540,63! 540,150! -540,150!', { rough: 1.6 }); M.benchLn = all(['-480,76,1 -390,73,6 -300,72,4.4 -232,74,1', '236,73,1 310,71,5 400,74,6 480,75,1'], brush, { rough: 0.9 });
    // head: a brick with an opinion
    M.head = form('-50,-50! -54,-16 -56,16 -64,44 -66,66 -54,86 -28,98 0,100 28,98 54,86 66,66 64,44 56,16 54,-16 50,-50! 0,-56', { w: [1.8, 5.5], shade: 0.6, rough: 0.6 });
    M.headSh = blot('70,-60! 34,-54 44,-26 32,-2 46,20 38,44 50,62 34,84 22,110! 90,110! 90,-60!', { rough: 0.8 }); M.headFe = feather('42,-30 32,-2 46,20 38,44 48,64', { n: 12, len: [6, 18], w: 4.6, dir: Math.PI + 0.1 }); M.headHi = merge(bristles('-52,-10,3 -52,10,8 -58,34,3', { n: 4, w: 1.7 }), bristles('-34,-36,3 -14,-34,7 4,-37,3', { n: 3, w: 1.5 }));
    M.stubble = spatter(-6, 78, 0, 6.3, 48, 46, 1.9, 9);
    M.hair = form('-50,-48! -64,-78! -50,-76! -58,-108! -36,-88! -34,-124! -14,-94! -2,-130! 10,-95! 28,-126! 32,-90! 56,-112! 50,-78! 66,-80! 50,-48!', { w: [2, 5.5], rough: 0.5 }); M.hairSh = merge(blot('14,-44! 16,-84 30,-116! 40,-120! 36,-88 50,-104 60,-112! 54,-82 70,-84! 56,-44!', { rough: 0.6 }), all(['-46,-56,2 -52,-76,4 -58,-98,.6', '-30,-58,2 -34,-86,5 -34,-112,.6', '-12,-60,2 -10,-88,5 -3,-118,.6', '4,-60,2 7,-80,4 12,-94,.6'], brush, { rough: 0.4 }));
    M.band = form('-54,-54! 0,-64 54,-54! 57,-32! 0,-41 -57,-32!', { w: [1.8, 5], rough: 0.4 }); M.bandLn = all(['-55,-48,2.4 0,-57.6,3.6 55,-48,2.4', '-56,-40,2.4 0,-49.6,3.6 56,-40,2.4'], brush, { rough: 0.3 });
    M.ear = form('0,-16 12,-20 20,-8 16,8 6,16 -2,14', { w: [1.6, 4.4], rough: 0.4 }); M.earLn = brush('4,-8,.6 13,-9,3 11,3,2.4 5,6,.6', { rough: 0.3 });
    M.nose = form('-6,-12 -13,0! -4,10! -9,22 -15,31 -9,37 0,36 9,38 15,31 11,20 13,8! 5,-1! 7,-12', { w: [1.4, 4.4], shade: 0.6, rough: 0.4 }); M.noseSh = blot('2,-14! 1,-1! 8,9! 5,22 8,30 5,42! 30,40 24,0!', { rough: 0.5 }); M.nostril = merge(blot('-11,32! -8,29 -4,32 -4,35!', { rough: 0.2 }), blot('4,36! 5,32 9,30 11,34!', { rough: 0.2 }));      // two knockouts and a door
    M.plaster = form('-14,7! 13,3! 14.6,13! -12.4,17!', { w: [1.3, 3.2], rough: 0.4 }); M.plasterLn = blot('-5,6! 5,4.4! 6.2,13! -3.8,14.6!', { rough: 0.2 });
    M.lines = all(['-22,34,.6 -36,44,3.4 -38,62,.6', '22,33,.6 36,42,3.4 39,60,.6', '-46,14,.5 -38,20,2.4 -26,18,.5', '46,12,.5 38,18,2.4 26,16,.5', '-8,90,.5 0,93,3 9,90,.5'], brush, { rough: 0.4 }); M.veins = all(['-47,-26,.6 -40,-18,3 -48,-8,2.6 -40,0,.6', '-40,-18,2 -32,-20,.5', '-58,52,.6 -50,60,2.6 -56,72,.6'], brush, { rough: 0.5 });
    // the same head without the skin: rubber, seams, a valve, and blown up until the band squeaks
    M.ball = form('0,-62 -34,-56 -62,-36 -80,-6 -84,26 -76,58 -54,84 -26,98 0,101 26,98 54,84 76,58 84,26 80,-6 62,-36 34,-56', { w: [2.4, 7], shade: 0.7, rough: 0.6 });
    M.ballSh = blot('60,-60! 44,-34 56,-6 44,22 56,48 38,74 28,112! 120,112! 120,-60!', { rough: 0.9 }); M.ballFe = feather('48,-34 56,-6 45,22 55,48 40,72', { n: 11, len: [9, 24], w: 5.6, dir: Math.PI + 0.1 });
    M.seams = all(['-44,-58,3 -28,-24,5.4 -26,30,5.8 -40,96,4', '44,-58,3 30,-24,5.4 28,30,5.8 40,96,4', '-86,30,3.6 -62,22,5.4 -34,26,4', '86,30,3.6 62,22,5.4 34,26,4', '-70,-34,3 -56,-14,4 -70,8,2', '70,-34,3 56,-14,4 70,8,2'], brush, { rough: 0.5 });
    // a whistle that thinks it is a trumpet: 0,0 where the teeth go, bell towards you
    M.pipe = form('-24,-14! 40,-22! 46,-6 66,-14 98,-8 116,18 112,48 88,68 54,64 34,44 30,16! -22,12!', { w: [2.4, 7.5], rough: 0.7 }); M.pipeSh = blot('100,-10! 84,18 94,40 62,56 40,52! 60,80! 130,70! 130,0!', { rough: 0.8 }); M.pipeLn = merge(blot('22,-20! 44,-23! 38,0! 26,-2!', { rough: 0.4 }), brush('-20,-8,1 0,-11,4 18,-13,1', { rough: 0.3 })); M.pipeHi = brush('46,4,1 44,26,7 58,46,1', { rough: 0.4 });
    // medal: "participation"
    M.medal = F.sprite((g) => { blot('-13,-48! 1,-48! 8,-14! -6,-12!', { rough: 0.4 }).fill(g, C.ink); blot('13,-48! 1,-48! -8,-14! 6,-12!', { rough: 0.4 }).fill(g, C.ink); blot('-10,-47! 0,-47! 6,-16! -4,-14!', { rough: 0.3 }).fill(g, C.pale); blot('11,-47! 3,-47! -4,-16! 4,-14!', { rough: 0.3 }).fill(g, C.hot); form(F.star(12, 31, 36, 3), { w: [2, 4.6], rough: 0.3 }).draw(g, C.accent, C.ink); dot(g, 0, 0, 25.4, 25.4, C.ink); dot(g, 0, 0, 23, 23, C.pale); say(g, 'YOU', 0, -7, 13.5, -0.05, C.ink, 'Display'); say(g, 'TRIED', 0, 7, 11.6, -0.05, C.ink, 'Display'); }, [-46, -54, 48, 46], { zoom: 1.5 });
    // the finger, pointing at exactly you
    M.cuffIn = blot('-64,-34 -40,-52 0,-58 42,-52 64,-34 40,-14 0,-8 -42,-14', { rough: 0.6 });
    M.fist = form('-60,-8! -72,-44 -66,-86 -44,-110 0,-118 44,-112 66,-88 72,-46 60,-8! 0,2', { w: [3, 9], rough: 0.7 }); M.fistSh = blot('80,-112! 62,-94 68,-60 58,-34 64,10! 90,10!', { rough: 0.8 });
    M.knuckles = [[40, -84, 25], [46, -54, 26], [40, -24, 24]];
    M.tip = form('-32,-4 -30,-26 -14,-38 12,-37 29,-24 32,0 26,24 6,34 -14,33 -28,20', { w: [3, 8], rough: 0.5 }); M.tipSh = blot('20,-40! 14,-10 22,12 4,40! 50,40! 50,-40!', { rough: 0.6 }); M.tipLn = all(['-18,2,.5 -4,-6,3 12,2,.5', '-16,12,.5 -3,4,3 11,12,.5', '-12,22,.4 -2,15,2.6 8,21,.4'], brush, { rough: 0.3 }); M.tipNail = form('-14,-34! 14,-33! 12,-24 0,-21 -12,-24', { w: [1.6, 3], rough: 0.3 });
    // phase two: what was under the windbreaker. [x, y, r, color, which stitching]
    M.pile = [[-372, -96, 74, 0, 0], [372, -96, 74, 2, 1], [-268, -138, 70, 1, 1], [268, -138, 70, 0, 0], [-162, -178, 64, 0, 0], [162, -178, 64, 1, 1], [-92, -232, 50, 3, 1], [92, -232, 50, 2, 0], [-300, 0, 74, 2, 0], [300, 0, 74, 1, 1], [-190, -62, 74, 0, 1], [190, -62, 74, 3, 0], [-74, -128, 62, 1, 0], [74, -128, 62, 0, 1], [0, -52, 74, 0, 0], [-104, 16, 70, 2, 1], [108, 16, 70, 1, 0]];
    M.rags = [form('-478,120! -470,-30 -440,-104 -396,-140! -404,-96! -372,-108! -384,-50! -350,-44! -372,10! -340,30! -366,120!', { w: [3, 8], rough: 1.4 }), form('478,120! 470,-30 440,-104 396,-140! 404,-90! 370,-104! 384,-46! 346,-40! 370,16! 338,34! 362,120!', { w: [3, 8], rough: 1.4 })];
    M.thighHair = all(['-20,-30,.4 -14,-22,2.4 -16,-12,.4', '-4,-34,.4 2,-26,2.4 -1,-16,.4', '10,-28,.4 15,-20,2.4 12,-10,.4', '-30,-14,.4 -24,-7,2.4 -27,2,.4', '2,-10,.4 7,-3,2.4 3,6,.4'], brush, { rough: 0.3 });
    M.sprites = [M.medal];
  }

  /* a small mean eye */
  function bead(g, x, y, f, e, dark) {
    g.save(); g.translate(x, y); g.scale(f, 1); const r = 12.5, h = r * clamp(e.open, 0.05, 1.4); dot(g, 0, 0, r + 3.2, Math.max(4, h + 3), C.ink);
    if (e.open > 0.08) { dot(g, 0, 0, r, h, C.pale); if (!dark || e.cross > 0.3) { const q = 5.4 * e.iris; g.save(); g.beginPath(); g.ellipse(0, 0, r, h, 0, 0, TAU); g.clip(); dot(g, lerp(e.look.x * 6.4 * f, 7.4, e.cross), lerp(e.look.y * 5.4 * Math.min(1, e.open), 1, e.cross), q, q, C.ink); g.restore(); } if (e.ang > 0.05) { g.save(); g.beginPath(); g.ellipse(0, 0, r + 1.6, h + 1.6, 0, 0, TAU); g.clip(); g.beginPath(); g.moveTo(-20, -24); g.lineTo(20, -24); g.lineTo(20, -h * 0.1 + 5 * e.ang); g.lineTo(-20, -h * 0.85 - 2 * e.ang); g.fillStyle = C.ink; g.fill(); g.restore(); } }
    else line(g, [[-14, -5, 1], [0, 2, 5], [14, 3, 5, 1], [0, 6, 4], [-14, 10, 1]], C.ink);
    line(g, [[-r + 1, h + 4, 0.4], [1, h + 7.5, 2.4], [r - 1, h + 3, 0.4]], C.ink); g.restore();
  }
  /* the only part of him that is always on. m: w, top, open, teeth clenched, smile, skew; big > 0 when it fills the picture */
  function bawl(g, m, t, big) {
    const { w, top, open } = m, k = m.smile, sk = m.skew * 6, y1 = top + open, c = clamp(m.teeth);
    const path = (e) => { g.beginPath(); g.moveTo(-w - e, top - k * 0.7 + sk * 0.4 - e * 0.6); g.quadraticCurveTo(-w * 0.5, top + k * 0.4 - e - 3, 0, top - e + k * 0.6); g.quadraticCurveTo(w * 0.5, top + k * 0.4 - e - 3, w + e, top - k * 0.7 - sk * 0.4 - e * 0.6); g.bezierCurveTo(w + e + 3, y1 - open * 0.1 + e, w * 0.86, y1 + 2 + e, w * 0.4, y1 + 2 + e); g.quadraticCurveTo(0, y1 - 1 + e, -w * 0.4, y1 + 2 + e); g.bezierCurveTo(-w * 0.86, y1 + 2 + e, -w - e - 3, y1 - open * 0.1 + e, -w - e, top - k * 0.7 + sk * 0.4 - e * 0.6); g.closePath(); };
    path(3.6); g.fillStyle = C.ink; g.fill(); if (open < 4) { line(g, [[-w * 0.5, y1 + 7, 0.4], [0, y1 + 9, 2.6], [w * 0.5, y1 + 7, 0.4]], C.ink); return; }
    g.save(); path(0); g.clip(); g.fillStyle = C.ink; g.fillRect(-w - 9, top - 30, w * 2 + 18, open + 60);
    if (c < 0.9 && open > 14) {
      dot(g, -3, y1 + 1, w * 0.66, open * 0.36, C.hot); dot(g, 5, y1 + 4, w * 0.5, open * 0.3, C.ink); dot(g, -1, y1 + 4, w * 0.5, open * 0.32, C.hot); line(g, [[-1, y1 - open * 0.2, 0.6], [0, y1 - 6, 2.4]], C.ink);
      // the uvula is a speed bag. somebody has been at it
      const a = Math.sin(t * 34) * 0.5; if (open > 38) at(g, 0, top + 8, a, 1, () => { line(g, [[0, 0, 3.4], [0, 10, 3]], C.hot); g.beginPath(); g.moveTo(0, 7); g.bezierCurveTo(10, 9, 10, 22, 0, 26); g.bezierCurveTo(-10, 22, -10, 9, 0, 7); g.fillStyle = C.hot; g.fill(); line(g, [[-5, 14, 0.5], [0, 16, 1.4], [5, 14, 0.5]], C.ink); dot(g, -3, 12, 1.2, 2.2, C.pale, 0.4); });
    }
    const n = 6, tw = w * 2 / n, hU = lerp(Math.min(15, open * 0.26), open * 0.5 + 2, c), hL = lerp(Math.min(12, open * 0.2), open * 0.5 + 2, c);      // the jaws close, they do not jump
    g.fillStyle = C.ink; g.fillRect(-w - 4, top - 14, w * 2 + 8, hU + 13); g.fillRect(-w - 4, y1 + 3.4 - hL, w * 2 + 8, hL + 9);
    g.fillStyle = C.pale; for (let i = 0; i < n; i++) { const x = -w + tw * (i + 0.5); if (i !== 4) g.fillRect(x - tw * 0.45, top - 12, tw * 0.9, hU + 12 - (i % 2) * 1.4); g.fillRect(x - tw * 0.45, y1 + 3 - hL - (i % 3 === 0 ? 1.4 : 0) + 0.8, tw * 0.9, hL + 9); }
    if (big > 0.3) { dot(g, -w + tw * 1.4, y1 - hL * 0.5, 2.6, 1.7, C.deep, 0.6); }
    g.restore();
    line(g, [[-w * 0.4, y1 + 8, 0.4], [1, y1 + 11, 3], [w * 0.42, y1 + 7.6, 0.4]], C.ink);
  }
  function whistle(g, t, on, dark) { M.pipe.draw(g, dark ? C.hot : C.accent, C.ink); M.pipe.within(g, () => M.pipeSh.fill(g, C.ink)); M.pipeLn.fill(g, C.ink); M.pipeHi.fill(g, C.pale); dot(g, 74, 28, 17, 16, C.ink); const q = on ? t * 46 : t * 2; dot(g, 74 + Math.cos(q) * 6 * on, 29 + Math.sin(q) * 6 * on, 9, 9, dark ? C.accent : C.hot); }

  function face(g, t, s, p, c) {
    const { eye, dark, big, m, puff, flab } = c, jawDrop = Math.max(0, m.open - 22) * 0.72, jaw = (x, y, o) => { const k = smooth(40, 92, y), b = Math.exp(-Math.pow((y - 50) / 26, 2)) * puff * clamp((Math.abs(x) - 18) / 40); o[0] = x * (1 + jawDrop * 0.002 * k) + Math.sign(x) * 34 * b; o[1] = y + jawDrop * k + flab * k * 0.7; };
    const tall = dark ? 1.3 : 1, w = (x, y, o) => { const d = clamp((-y - 50) / 70); o[0] = x * (dark ? 1 + 0.2 * d : 1) - c.sway * d; o[1] = -50 + (y + 50) * tall * (1 - clamp(c.bob * 0.012, -0.2, 0.2) * d); };
    const flesh = dark ? C.deep : C.hot, skull = dark ? M.ball : M.head, ear = dark ? 76 : 53; M.hair.draw(g, C.pale, C.ink, w); M.hairSh.fill(g, C.ink, w);
    for (const f of [-1, 1]) at(g, f * ear, 6, f * (0.06 + clamp(c.bob * 0.01, -0.2, 0.2)), f, () => { M.ear.draw(g, flesh, C.ink); M.earLn.fill(g, C.ink); }, 1);
    skull.draw(g, flesh, C.ink, jaw); skull.within(g, () => { if (dark) { M.seams.fill(g, C.ink, jaw); M.ballSh.fill(g, C.ink, jaw); M.ballFe.fill(g, C.ink, jaw); dot(g, -56, -14, 10, 17, C.pale, 0.5); dot(g, -64, 12, 4, 7, C.pale, 0.2); } else { M.headSh.fill(g, C.ink, jaw); M.headFe.fill(g, C.ink, jaw); M.stubble.fill(g, C.ink, jaw); } }, jaw); if (!dark) M.headHi.fill(g, C.pale, jaw); M.lines.fill(g, C.ink, jaw);
    if (!dark && (p.ang > 0.5 || puff > 0.3)) M.veins.fill(g, C.ink);
    if (puff > 0.4) for (const f of [-1, 1]) { line(g, [[f * 60, 30, 0.6], [f * 86, 44, 4], [f * 80, 70, 0.6]], C.ink); line(g, [[f * 52, 40, 0.4], [f * 60, 52, 2.4], [f * 54, 64, 0.4]], C.ink); }
    for (const [i, x, f] of [[0, -21, 1], [1, 21, -1]]) bead(g, x, 0, f, { open: p.eye[i], iris: p.iris, ang: p.ang, look: eye, cross: p.cross }, dark);
    M.nose.draw(g, flesh, C.ink); M.nose.within(g, () => M.noseSh.fill(g, C.ink)); M.nostril.fill(g, C.ink); M.plaster.draw(g, C.pale, C.ink); M.plasterLn.fill(g, C.ink);
    // one eyebrow. it does both sides
    const b = p.brow, y = -17 - b[0] * 0.7 + b[1] * 7, a = b[1] * 13; line(g, [[-45, y - a * 0.55 - 2, 3], [-26, y - a * 0.5 - 6, 12], [-6, y + a * 0.6, 11], [6, y + a * 0.6, 11], [26, y - a * 0.5 - 6, 12], [45, y - a * 0.55 - 2, 3]], C.ink);
    bawl(g, m, t, big);
    const down = p.slip, bw = dark || down ? (x, y, o) => { o[0] = x * (dark ? 1.12 : 1); o[1] = y + down * (9 + x * 0.13); } : null; M.band.draw(g, C.pale, C.ink, bw); M.bandLn.fill(g, C.deep, bw); if (dark) for (const d of [-1, 1]) line(g, [[d * 60, -38, 0.6], [d * 68, -31, 4], [d * 80, -32, 0.6]], C.ink);
    if (p.gulp > 0.05) tweet(g, t, m, p.gulp);
    else if (p.pipe > 0.5 && !(M.fly < 1)) at(g, 3, m.top + 6, 0.16 + (c.on ? Math.sin(t * 70) * 0.05 : 0), 0.72 + (c.on ? 0.06 * Math.sin(t * 55) : 0), () => whistle(g, t, c.on ? 1 : 0, dark));
    if ((p.bead || 0) > 0.1) { const u = (t * 0.42) % 1, r = 6.4 * p.bead * Math.min(1, u * 5); F.drop(g, (dark ? -78 : -52) - 6 * Math.sin(u * 2.6), -16 + 92 * inCubic(clamp((u - 0.22) / 0.7)), r * (u > 0.94 ? (1 - u) * 16 : 1), Math.PI / 2, C.pale, C.ink); }
    sweat(g, t, p.sweat, C.pale, C.ink, dark ? 82 : 62, -30);
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-21, 0, 14], [21, 0, 14]], mouth: [0, m.top - 1, Math.max(22, m.w * 0.9)], chin: [0, 102 + jawDrop], brow: [0, -42, 30], top: [0, -62, 46, 42], k: 0.72 });
  }
  /* very small, for something that size */
  function tweet(g, t, m, k) {
    const q = Math.floor(t * 9) % 2, x = 34, y = m.top + 8, z = 0.7 + 0.5 * k; for (let i = 0; i < 3; i++) { const a = -0.5 + i * 0.5; line(g, [[14 + Math.cos(a) * 6, y - 1 + Math.sin(a) * 6, 0.5], [14 + Math.cos(a) * 13, y - 1 + Math.sin(a) * 13, 3.6], [14 + Math.cos(a) * 22, y - 1 + Math.sin(a) * 22, 0.4]], C.ink); }
    at(g, x + 44, y - 4 - q * 2, -0.1 + q * 0.04, z, () => { g.beginPath(); g.moveTo(-38, 3); g.lineTo(-26, -4); g.lineTo(-24, -17); g.lineTo(38, -19); g.lineTo(40, 14); g.lineTo(-24, 15); g.lineTo(-26, 6); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.pale; g.fill(); say(g, 'tweet', 7, -1, 24, 0, C.ink); });
  }

  function boss(g, t, s) {
    const p = posture(t, s), e = s.enraged, dark = e > 0.5, jig = s.calm ? 0 : 1, blow = s.hurt * s.hurt, lunge = clamp(p.lunge, -0.2, 1), tender = p.tender, big = clamp(lunge);
    const heave = Math.max(0, p.heave) * (1 - big) * (s.calm ? 0.4 : 1) * (1 + e * 0.35), b0 = t * BEATS, hop = Math.abs(Math.sin(b0)), land = Math.pow(1 - hop, 3), air = p.chest + 0.25 * hop * heave; M.wind = p.wind * jig; M.scare = M.pose.mood === 'climb' ? pulse(M.pose.since, 0.2, 0.4, 1.6, 1.8) : 0;
    g.save(); g.translate(noise1(t * 40, 6) * 14 * blow * jig, p.sink - 5 * blow);
    // ---- the triangle
    const gust = M.wind; g.save(); g.translate(0, 60); g.rotate(p.tilt + Math.sin(b0 * 0.5) * 0.012 * heave); const fx = (1 + 0.05 * air) * (1 + land * 0.022 * heave) * (1 - 0.08 * p.deflate + 0.03 * p.deflate * Math.sin(t * 40)), fy = (1 + 0.09 * air - land * 0.045 * heave) * (1 - 0.42 * p.deflate); g.scale(fx, fy); g.translate(0, -60);
    if (e < 0.4) {
      const wob = p.deflate > 0.02 || blow > 0.05 || gust > 0.2 ? (x, y, o) => { const k = p.deflate * 9 + blow * 12 + Math.max(0, gust) * 5; o[0] = x + Math.sin(y * 0.05 + t * 21) * k; o[1] = y + Math.cos(x * 0.04 + t * 17) * k * 0.8; } : null;
      M.jacket.draw(g, C.deep, C.ink, wob); M.jacket.within(g, () => { M.stripes.fill(g, C.pale, wob); M.stripesR.fill(g, C.pale, wob); M.jacketSh.fill(g, C.ink, wob); M.jacketFe.fill(g, C.ink, wob); }, wob); M.jacketLn.fill(g, C.ink, wob); M.tee.fill(g, C.pale); M.collar.forEach((c) => c.draw(g, C.deep, C.ink)); at(g, 2, -170, Math.sin(b0 - 1) * 0.2 * heave, 1, () => M.pull.draw(g, C.accent, C.ink));
    } else heap(g, t, s, e, heave, p.deflate);
    if (e > 0.1 && e < 0.5) for (let i = 0; i < 7; i++) { const x = -260 + i * 88, k = clamp((e - 0.1) * 4 - i * 0.05) * (1 + 0.14 * Math.sin(t * 22 + i * 2)); if (k > 0.05) at(g, x, -110 + 24 * Math.sin(i * 2), 0, k, () => A.balls[i % 4][0].draw(g)); }         // something is trying to get out
    // medal, whistle, on their cords, both late
    const push = Math.sin(b0 * 0.5) * 0.1 * heave + p.tilt * 2 + p.turn * 0.3 - gust * 0.22, wm = M.medalSwing(t, push) - push * 0.4;
    at(g, -104, -200, wm + 0.04, 1.08 * (1 + tender * 0.14), () => { g.translate(0, 48); M.medal.draw(g); if (tender > 0.6) { const q = (t * 1.6) % 1, k = Math.sin(q * Math.PI), x = 14, y = -14; g.fillStyle = C.pale; for (const [a, c] of [[20, 3], [3, 20]]) { g.beginPath(); g.moveTo(x - a * k, y); g.lineTo(x, y - c * k); g.lineTo(x + a * k, y); g.lineTo(x, y + c * k); g.fill(); } } });
    const teeth = p.pipe > 0.5 && !(p.gulp > 0.05); if (M.bit !== teeth) { M.bit = teeth; M.bitAt = t; } if (t < M.bitAt) M.bitAt = -1; const trip = clamp((t - M.bitAt) / (teeth ? 0.09 : 0.2)), fly = t < M.bitAt || M.bitAt < 0 ? 1 : trip; M.fly = teeth ? fly : 1;
    if (p.pipe < 0.5 || (teeth && fly < 1)) { const drop = -hop * 12 * heave, sw = M.hang(t, push * 1.6 + blow * 0.5) - push * 0.5, py = -106 + (M.bob(t, drop) - drop) * 0.9, u = teeth ? 1 - fly * fly : fly * fly, X = lerp(p.x + 6, -2 + sw * 60, u), Y = lerp(-262 + p.y + 58 * p.size, py, u); line(g, [[-40, -236, 4], [lerp(-40, X, 0.5) + 8, lerp(-236, Y, 0.55), 5], [X, Y - 14, 4]], C.ink); line(g, [[44, -236, 4], [lerp(44, X, 0.5) + 4, lerp(-236, Y, 0.55), 5], [X + 8, Y - 14, 4]], C.ink); at(g, X, Y, 0.34 + sw + (1 - u) * (teeth ? -0.3 : 1.2) * Math.sin(u * Math.PI), lerp(0.76 * p.size, 0.92, u), () => whistle(g, t, 0, dark)); }
    g.restore();

    // ---- the head, small, then not
    const m = { ...p.mouth }, yell = clamp(p.yell) * (1 - tender); if (yell > 0.01) { m.teeth = lerp(m.teeth, 0, Math.min(1, yell * 2.4)); m.open = lerp(m.open, 16 + 22 * yell * (0.86 + 0.14 * Math.sin(t * 23)), Math.min(1, yell * 2.4)); m.smile = lerp(m.smile, -7, yell); }
    m.open += s.talk * 22 * Math.abs(Math.sin(t * 12)) * (p.pipe > 0.5 ? 0 : 1) * (1 - big); if (p.pipe < 0.5) m.teeth *= 1 - clamp(s.talk * 2);
    const size = p.size * (1 + (dark ? 0.16 : 0) - blow * 0.06) * (lunge < 0 ? 1 + lunge : lerp(1, 5.2, lunge)), my = m.top + m.open * 0.5, hx = p.x + Math.sin(b0 * 0.5) * 7 * heave + noise1(t * 34, 2) * 10 * blow * jig + big * Math.sin(t * 31) * 4 * jig, hy0 = -262 + p.y - hop * 10 * heave + land * 6 * heave - 14 * air + p.deflate * 14 - (s.beat || 0) * 4 + (dark ? 6 : 0), hy = lerp(hy0, -186 - my * 5.2, big), turn = p.turn + Math.sin(b0 * 0.5) * 0.06 * heave;
    const see = M.look(s, t, hx, hy), eye = { x: lerp(see.x, p.lead[0], p.lead[2]), y: lerp(see.y, p.lead[1], p.lead[2]) }, shut = (blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' && s.mood !== 'crossed') || (M.pose.since > 0.02 && M.pose.since < 0.12 && MANBLINKS[M.pose.mood]) || (s.mood === 'idle' && !big && (t % 4.3) < 0.11);
    const sway = clamp((hx - M.tipX(t, hx)) / size, -26, 26) + gust * 14, bob = clamp((hy0 - M.tipY(t, hy0)) / size, -16, 16), flab = clamp(M.jowl(t, hy0) - hy0, -8, 8) / size;
    g.save(); g.translate(hx, hy); g.rotate(turn * (1 - big)); g.scale(size * (1 + 0.03 * land * heave), size * (1 - p.chin * 0.05 - 0.04 * land * heave)); face(g, t, s, { ...p, eye: shut ? [0, 0] : p.eye }, { eye, dark, big: lunge, m, puff: p.puff * (1 + 0.05 * Math.sin(t * 47) * (1 - p.still)), on: p.pipe > 1.5, sway, bob, flab }); g.restore();
    if (lunge > 0.6 && jig) for (let i = 0; i < 8; i++) { const u = (t * 1.9 + i / 8) % 1, a = i / 8 * TAU + 0.4, r = 70 + u * 230; F.drop(g, Math.cos(a) * r, -170 + Math.sin(a) * r * 0.8 + u * u * 80, 9 * (1 - u * 0.5), a, C.pale, C.ink); }
    if (gust < -0.15) for (let i = 0; i < 8; i++) { const u = 1 - (t * 1.7 + i * 0.37) % 1, a = -0.3 + i * 0.19, r = 104 + u * 150, z = -gust * Math.sin(u * Math.PI); if (z < 0.2) continue; line(g, [[hx + 16 + Math.cos(a) * r, hy + 56 + Math.sin(a) * r * 0.9, 0.6 * z], [hx + 16 + Math.cos(a) * (r + 22 * z), hy + 56 + Math.sin(a) * (r + 22 * z) * 0.9, 11 * z], [hx + 16 + Math.cos(a) * (r + 60 * z), hy + 56 + Math.sin(a) * (r + 60 * z) * 0.9, 0.6 * z]], C.pale); }      // every bit of air in the building
    if (p.use < 0.5) finger(g, t, p, heave, M.pose.mood === 'idle' ? 1 - (p.bead || 0) : 0, dark); else otherHand(g, t, p, heave, dark);
    g.restore();
    M.bench.fill(g, C.ink); M.benchLn.fill(g, dark ? C.deep : C.hot);
  }
  const MANBLINKS = { idle: 1, smug: 1, think: 1, windup: 1, climb: 1, tender: 1 };
  /* phase two. the windbreaker was holding him together */
  function heap(g, t, s, e, heave, out) {                               // out 0..1: practice is over, everybody leaves
    if (out < 0.3) { g.fillStyle = C.ink; g.beginPath(); g.moveTo(-470, 120); g.quadraticCurveTo(-440, -150, -60, -270); g.lineTo(60, -270); g.quadraticCurveTo(440, -150, 470, 120); g.fill(); }
    M.pile.forEach(([x, y, r, c, k], i) => { if (out > 0) { const u = clamp(out * 1.5 - (i % 5) * 0.09) * 1.15, d = x < 0 || (!x && i & 1) ? -1 : 1; x += d * (60 + (i % 4) * 90) * u; y += -300 * u * (1 - u) * (0.6 + (i % 3) * 0.4) + Math.max(0, 40 - y) * u * 1.1; } const born = outBack(clamp((e - 0.4 - i * 0.012) * 6)), u = t * 3.4 + i * 1.7, puff = 1 + 0.05 * Math.sin(u) + (Math.floor(t * 1.3 + i * 0.37) % 7 === 0 ? 0.13 * Math.abs(Math.sin(t * 13)) : 0) + s.hurt * 0.14 * Math.sin(t * 40 + i); at(g, x + Math.sin(u * 0.7) * 3, y + Math.cos(u * 0.6) * 3, Math.sin(u * 0.3) * 0.25, r / 50 * born * puff, () => A.balls[c][k].draw(g)); });
    // two of them were here before you, and are being brave
    if (out < 0.1) for (const [x, y, z, d] of [[-162, -178, 1.12, 1], [174, -174, 1.1, -1], [-300, 0, 1.3, 2]]) at(g, x, y, Math.sin(t * 1.3 + x) * 0.1, z, () => { const b = (t + d) % 3.1 < 0.14; for (const q of [-1, 1]) { dot(g, q * 13, -7, 9, b ? 1.4 : 11, C.ink); if (!b) { dot(g, q * 13, -7, 6.6, 8.6, C.pale); dot(g, q * 13 + 3 * Math.sin(t * 0.9 + d), -5, 3, 3.4, C.ink); } } line(g, [[-13, 20, 0.8], [-5, 14, 4], [4, 19, 4], [13, 14, 0.8]], C.ink); });
    M.rags.forEach((f, i) => f.draw(g, C.deep, C.ink, (x, y, o) => { o[0] = x + Math.sin(t * 5 + y * 0.03 + i) * 5; o[1] = y; }));
  }
  /* two pale stripes down a sleeve, at shares a and b of its width */
  const piping = (g, u, N, a, b, w) => { for (const off of [a, b]) line(g, u.filter((_, i) => i % 5 === 0).map((v, i) => [v[0] + N[i * 5][0] * v[2] * off, v[1] + N[i * 5][1] * v[2] * off, w]), C.pale); };
  const MEAT = { fill: C.hot, ink: C.ink, nail: C.pale, hi: C.pale }, SHOULDER = [334, -128];
  /* without the sleeve an arm is a row of dodgeballs that has been told to look like an arm. q: [x, y, r, color, stitching], the shoulder first */
  function string(g, t, q) { q.forEach(([x, y, r, c, k], i) => at(g, x, y, Math.sin(t * 2.3 + i * 1.9) * 0.16, r / 50 * (1 + 0.045 * Math.sin(t * 8 + i * 1.3)), () => A.balls[c][k].draw(g))); }
  function finger(g, t, p, heave, idle, dark) {
    const j = p.jab, k = (t * 1.3) % 3, poke = idle * heave * (k < 1.6 ? Math.pow(Math.max(0, Math.sin(k / 0.8 * Math.PI * 2)), 6) : 0), z = j[3] * (1 + 0.2 * poke), x = j[0] - poke * 16, y = j[1] + poke * 12 + Math.sin(t * BEATS - 0.5) * 5 * heave, X = x + 16 * z, Y = y - 2 * z, S = SHOULDER;
    // the arm comes straight at you, so it is short, and the end of the sleeve is the biggest thing on it
    if (dark) string(g, t, [[S[0], S[1], 66, 2, 1], [lerp(S[0], X, 0.42), lerp(S[1], Y, 0.42) + 8, 64, 1, 0], [lerp(S[0], X, 0.76), lerp(S[1], Y, 0.76) + 10, 66 * z, 0, 1]]);
    else tube(g, [[S[0] + 130, S[1] - 6, 116], [lerp(S[0], X, 0.3), lerp(S[1], Y, 0.3) + 2, 132], [lerp(S[0], X, 0.84), lerp(S[1], Y, 0.84), 150 * z]], C.deep, { w: [3.4, 9.5], ink: C.ink, blunt: 0.4, shade: 1.2, inside: (q, u, N) => { piping(q, u, N, 0.3, 0.14, 11); lick(q, u, N, C.ink, 0.5, 9); } });
    if (!dark) { at(g, X, Y, 0, z, () => { dot(g, 2, 3, 91, 87, C.ink); dot(g, 0, 0, 83, 79, C.deep); g.save(); g.beginPath(); g.ellipse(0, 0, 83, 79, 0, 0, TAU); g.clip(); g.lineWidth = 7; g.strokeStyle = C.pale; g.beginPath(); g.ellipse(2, 2, 74, 70, 0, 0, TAU); g.stroke(); dot(g, 34, 52, 80, 74, C.ink); g.restore(); g.lineWidth = 3; g.strokeStyle = C.ink; g.beginPath(); g.ellipse(0, 0, 83, 79, 0, 0.02, 2.05); g.stroke(); dot(g, 3, 4, 67, 63, C.ink); }); }
    at(g, x, y + 50, j[2] + Math.sin(t * 1.7) * 0.03, z, () => {
      M.fist.draw(g, C.hot, C.ink); M.fist.within(g, () => M.fistSh.fill(g, C.ink));
      for (const [kx, ky, w] of M.knuckles) tube(g, [[kx + 14, ky, w], [kx - 26, ky + 1, w * 1.08], [kx - 58, ky + 5, w * 0.92]], C.hot, { w: [2, 6], shade: 1.3, ink: C.ink, round: 1, blunt: 0.9 });
      tube(g, [[-52, -26, 30], [-58, -58, 29], [-34, -78, 25]], C.hot, { w: [2.4, 7], ink: C.ink, round: 1 }); M.thighHair.fill(g, C.ink);
      const q = 1.06 + 0.24 * poke; at(g, -12, -72, 0, q, () => { M.tip.draw(g, C.hot, C.ink); M.tip.within(g, () => M.tipSh.fill(g, C.ink)); M.tipNail.draw(g, C.pale, C.ink); M.tipLn.fill(g, C.ink); dot(g, -19, -14, 4, 8, C.pale, 0.5); });
      if (poke > 0.5) for (let i = 0; i < 5; i++) { const a = -2.7 + i * 0.44; line(g, [[-12 + Math.cos(a) * 54, -72 + Math.sin(a) * 54, 0.6], [-12 + Math.cos(a) * 70, -72 + Math.sin(a) * 70, 6], [-12 + Math.cos(a) * 92, -72 + Math.sin(a) * 92, 0.5]], C.ink); }
    });
  }
  function otherHand(g, t, p, heave, dark) {
    const [x, y0] = p.hand, y = y0 + Math.sin(t * BEATS - 0.6) * 5 * heave, [ex, ey] = p.elbow, c = Math.cos(p.wrist), d = Math.sin(p.wrist), W = [x - d * 34, y + c * 34], S = [SHOULDER[0], SHOULDER[1] + 150 * p.deflate], h = p.hold;
    if (h === 5) at(g, x - 40, y - 56, -0.42, -0.96, () => whistle(g, t, 0, dark), 0.96);
    if (dark) string(g, t, [[S[0], S[1], 66, 2, 1], [lerp(S[0], ex, 0.55), lerp(S[1], ey, 0.55), 60, 1, 0], [ex, ey, 58, 0, 1], [lerp(ex, W[0], 0.4), lerp(ey, W[1], 0.4), 50, 3, 0], [lerp(ex, W[0], 0.76), lerp(ey, W[1], 0.76), 42, 2, 1]]);
    else {
      const bump = p.flex > 0.05 ? () => { const k = p.flex * (1 + 0.16 * Math.max(0, Math.sin(t * 5))), bx = lerp(S[0], ex, 0.6) - 26, by = lerp(S[1], ey, 0.6) - 50; dot(g, bx + 1, by + 1, 50 * k + 7, 42 * k + 7, C.ink, 0.6); dot(g, bx, by, 50 * k, 42 * k, C.deep, 0.6); line(g, [[bx - 34 * k, by - 6, 1], [bx - 12, by - 26 * k, 8], [bx + 20 * k, by - 22 * k, 2]], C.pale); for (let i = -1; i < 2; i++) { const a = -2.1 + i * 0.42, r = 62 * k; line(g, [[bx + Math.cos(a) * r, by + Math.sin(a) * r, 0.6], [bx + Math.cos(a) * (r + 14), by + Math.sin(a) * (r + 14), 7], [bx + Math.cos(a) * (r + 32), by + Math.sin(a) * (r + 32), 0.5]], C.accent); } } : null;
      limb(g, [[S[0] + 24, S[1] - 8, 128], [lerp(S[0], ex, 0.5) + 6, lerp(S[1], ey, 0.5), 126], [ex, ey, 116]], [[ex, ey, 116], [lerp(ex, W[0], 0.5) + 8, lerp(ey, W[1], 0.5) + 6, 102], [W[0], W[1], 70]], C.deep, C.ink, { w: [3.2, 9.5], dark: 0.4, seed: 2, sleeve: bump, under: (q, u, N) => piping(q, u, N, -0.24, -0.08, 9) });
    }
    wrap(g, x - d * 34, y + c * 34, p.wrist, 34, C.pale, C.deep, C.ink);
    const z = 1.42;
    if (h === 2) at(g, x, y, p.wrist + Math.sin(t * 17) * 0.05, z, () => at(g, -6, -92, -0.06, 1, () => { g.fillStyle = C.ink; g.fillRect(-31, -42, 64, 82); g.fillStyle = C.accent; g.fillRect(-27.5, -38.5, 54, 73); line(g, [[-20, -30, 0.6], [-21, 0, 3.4], [-20, 24, 0.6]], C.pale); say(g, 'FOUL', 1, -19, 19, -0.06, C.ink, 'Display'); line(g, [[-16, -2, 2], [18, -4, 2]], C.ink); }));
    if (h === 4) at(g, x, y, p.wrist + Math.sin(t * 33) * 0.02, 1, () => {          // with an arrow, so there is no mistake
      g.fillStyle = C.ink; g.fillRect(-13, -190, 18, 200); g.fillStyle = C.pale; g.fillRect(-9, -186, 7, 196); at(g, -8, -184, -0.05, 1, () => { const q = (e, c) => { g.beginPath(); g.moveTo(-70 - e, -46 - e); g.lineTo(66 + e, -50 - e); g.lineTo(70 + e, 44 + e); g.lineTo(-66 - e, 48 + e); g.closePath(); g.fillStyle = c; g.fill(); }; q(7, C.ink); q(0, C.accent); say(g, 'ME!', 6, -14, 56, 0, C.ink, 'Display'); line(g, [[46, 30, 7, 1], [-34, 31, 8, 1]], C.ink); g.beginPath(); g.moveTo(-54, 31); g.lineTo(-30, 17); g.lineTo(-31, 45); g.fill(); line(g, [[-60, -36, 0.8], [-61, 0, 4], [-59, 34, 0.8]], C.pale); });
    });
    at(g, x, y, p.wrist, z, () => fingers(g, p.fingers, MEAT, c > 0.3, { long: 0.86, slim: 1.2, fat: 1.12, prop: h === 1 ? () => at(g, -4, -96, 0.1, 1.16, () => clock(g, t, 1)) : null }));
    if (h === 3) at(g, x - 8, y - 66, Math.sin(t * 2.2) * 0.16, 1.4, () => { g.translate(0, 44); M.medal.draw(g); });
  }
  /* the stopwatch. local 0,0 is the middle of its face. k size */
  function clock(g, t, spin) {
    g.fillStyle = C.ink; g.fillRect(-8, -46, 16, 14); dot(g, 23, -29, 7, 7, C.ink); dot(g, 0, 0, 35, 35, C.ink); dot(g, 0, 0, 31, 31, C.accent); dot(g, 0, 0, 25, 25, C.ink); dot(g, 0, 0, 23.4, 23.4, C.pale); g.fillStyle = C.accent; g.fillRect(-5, -43, 10, 9);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 3 ? 20 : 17; line(g, [[Math.cos(a) * 22, Math.sin(a) * 22, 2], [Math.cos(a) * r, Math.sin(a) * r, 2]], C.ink); }
    const a = Math.floor(t * 8 * spin) / 8 * TAU * 0.5; line(g, [[-Math.cos(a) * 6, -Math.sin(a) * 6, 4], [Math.cos(a) * 17, Math.sin(a) * 17, 2]], C.hot); dot(g, 0, 0, 3, 3, C.ink);
  }

  /* his left arm is planted on your page, on its fingertips. he is doing push-ups with it */
  function bossHand(g, t, s) {
    const p = posture(t, s), q = corner(104, 0), dark = s.enraged > 0.5, up = smooth(0, 1, s.lift); if (up > 0.985) return;
    const rep = Math.max(0, p.pump) * (1 - clamp(p.lunge)), dip = (0.5 - 0.5 * Math.cos(t * 3.1)) * rep + p.grip * 0.25 + s.hurt * 0.5, ky = -86 + dip * 34, press = dip * 4;
    g.save(); g.translate(q.x - up * 210 - (p.sink ? p.sink * 0.4 : 0), q.y - up * 300 + (p.sink ? -p.sink * 0.1 : 0)); g.rotate(-0.4 * up);
    const tips = [[-74, 20, 27], [-36, 34, 30], [6, 37, 30], [44, 27, 28]], roots = [[-46, ky + 8], [-20, ky + 2], [8, ky + 2], [34, ky + 10]], K = clamp(up * 3);
    if (up < 0.3) for (const [x, y, w] of tips) dot(g, x + 9, y - 2, w * 0.62, 14, C.ink, 0.1);
    // forearm, from the shoulder that is off the edge of the picture
    if (dark) string(g, t, [[-330, -190 + dip * 20, 78, 1, 0], [-246, -156 + dip * 22, 66, 0, 1], [-172, -122 + dip * 24, 56, 3, 0], [-112, ky - 34, 48, 2, 1]]);
    else tube(g, [[-330, -196 + dip * 20, 150], [-210, -152 + dip * 24, 138], [-96, ky - 34, 100], [-44, ky - 6, 82]], C.deep, { w: [4, 10], shade: 1, ink: C.ink, blunt: 0.4, inside: (c, u, N) => { piping(c, u, N, -0.34, -0.18, 11); F.combed(c, u, N, 0.02, C.ink, 11); } });
    wrap(g, -74, ky - 24, -0.98, 48, C.pale, C.deep, C.ink);
    // thumb, back of the hand, then four fingers standing on their tips
    tube(g, [[24, ky + 14, 36], [66, ky + 40, 33], [84, -2 - K * 20, 27]], C.hot, { w: [2.6, 7.5], ink: C.ink, blunt: 1 });
    tube(g, [[-52, ky - 14, 74], [-14, ky + 2, 90], [16, ky + 12, 84]], C.hot, { w: [2.6, 7.5], ink: C.ink, round: 1, blunt: 0.8, inside: (c, u, N) => F.combed(c, u, N, 0.26, C.ink, 4) }); at(g, -14, ky + 2, 0, 1.1, () => M.thighHair.fill(g, C.ink));
    tips.forEach(([tx, ty, w], i) => {
      const [rx, ry] = roots[i], bx = lerp(rx, tx, 0.62) + (tx > 0 ? 9 : -9) * (0.5 + dip), by = lerp(ry, ty, 0.42) - 5 + dip * 6, Y = ty + press - K * 26;
      tube(g, [[rx, ry + 14, w * 1.12], [bx, by, w * 1.12], [tx, Y - 8, w * 0.96]], C.hot, { w: [2.4, 7.5], ink: C.ink, blunt: 1.05, inside: (c, u, N) => F.combed(c, u, N, 0.24, C.ink, 20 + i) });
      dot(g, rx + 2, ry + 9, w * 0.62, w * 0.54, C.hot); line(g, [[bx - w * 0.36, by + 1, 0.6], [bx, by - 4, 3.6], [bx + w * 0.34, by + 1, 0.6]], C.ink);
      if (i === 1 || i === 2) for (const k of [0.5, 0.7]) { const ax = lerp(bx, tx, k), ay = lerp(by, Y - 8, k); at(g, ax, ay, Math.atan2(Y - by, tx - bx) - Math.PI / 2, 1, () => { g.fillStyle = C.ink; g.fillRect(-w * 0.55, -6.4, w * 1.1, 12.4); g.fillStyle = C.pale; g.fillRect(-w * 0.5, -4.4, w, 8.4); }); }       // tape
      at(g, tx, Y - 3, (tx - 0) * -0.002, 1, () => { g.beginPath(); g.moveTo(-w * 0.31, -5); g.quadraticCurveTo(0, -11, w * 0.31, -5); g.lineTo(w * 0.27, 7); g.quadraticCurveTo(0, 10, -w * 0.27, 7); g.closePath(); g.fillStyle = C.pale; g.fill(); g.lineWidth = 2.6; g.strokeStyle = C.ink; g.stroke(); });
    });
    if (rep > 0.6 && dip > 0.93) for (const x of [-96, 100]) line(g, [[x, -14, 0.6], [x + Math.sign(x) * 12, -22, 5], [x + Math.sign(x) * 26, -26, 0.5]], C.ink);
    g.restore();
  }

  /* the bell for the end of gym is a dodgeball to the head */
  function morphBeat(g, t, p) {
    const u = (p - 0.25) / 0.022; if (u < 0 || p > 0.41) return;
    const k = (p - 0.272) / 0.13, hold = clamp((p - 0.272) / 0.03), fly = clamp((p - 0.312) / 0.09);
    if (u >= 1 && !Stage.calm) { const z = 1 - clamp(k * 1.3), n = 13; for (const [e, c] of [[1.16, C.ink], [1, C.accent], [0.7, C.pale]]) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU + 0.2, r = (i % 2 ? 150 : 300 + 60 * F.hash(i)) * e * z * (0.7 + 0.5 * hold); g.lineTo(Math.cos(a) * r, -200 + Math.sin(a) * r * 0.9); } g.closePath(); g.fillStyle = c; if (z > 0.03) g.fill(); } }
    const x = u < 1 ? lerp(420, 30, u * u) : lerp(30, 330, fly * fly), y = u < 1 ? lerp(-640, -214, u * u) : -214 - Math.sin(Math.min(1, fly * 1.2) * Math.PI * 0.6) * 300 + fly * fly * 60, sq = u < 1 ? -0.12 : fly > 0 ? 0 : 0.62 * Math.sin(hold * Math.PI * 0.9 + 0.2);
    rubber(g, x, y, 132, t * 7, BALLS[0], { squash: sq, dir: 0.95, edge: 11 });
  }

  /* ================================================================ SPRINT  (page space)
     His special has no squares: everybody runs, both ends, and the clock runs too. So it happens in the margins, one lap round the page.
     First you hear it, and then you see it: the whistle comes down on the page as a word. If the rules ever do name squares, each of them gets a dodgeball.
     attack: seconds from the start of the attack mood. blow is the whistle, slam is the word on the paper (the page shakes with it), clock takes two off the bell */
  const SPRINT = { dur: 1.3, blow: 0.22, slam: 0.33, gone: 0.62, off: 0.4, lap: 0.62, clock: 0.66, ball: 0.33, step: 0.11 };
  /* a point on the lap, u 0..1 from the bottom left corner: along the bottom, up the right, back, down. soles always outward */
  function rim(u, inset) {
    const w = 194 - inset, h = Stage.view.pageH / 2 - 6 - inset, c = 30, L = [2 * w, 2 * h, 2 * w, 2 * h], T = 4 * (w + h); let d = ((u % 1) + 1) % 1 * T, i = 0; while (d > L[i]) { d -= L[i]; i = (i + 1) % 4; }
    const P = [[-w + d, h], [w, h - d], [w - d, -h], [-w, -h + d]][i], near = d < c ? -(c - d) / c : d > L[i] - c ? (d - L[i] + c) / c : 0, cut = Math.abs(near) * near * near * Math.sign(near) * 7, q = [[0, -1], [-1, 0], [0, 1], [1, 0]][i]; return { x: P[0] + q[0] * Math.abs(cut), y: P[1] + q[1] * Math.abs(cut), a: -i * Math.PI / 2 - near * Math.PI / 4 };
  }
  /* one runner, who is only shoes. f is how far through the stride */
  function runner(g, u, f, k, c, air = 1) {
    const q = rim(u, 2); at(g, q.x, q.y, q.a, k, () => { for (const o of [Math.PI, 0]) { const a = f + o, x = 25 * Math.cos(a), up = Math.max(0, Math.sin(a)) * 27 * air; shoe(g, x, -up - 9, 0.7 * Math.max(0, Math.sin(a)) * air, 0.74, c, C.ink, c === C.pale ? C.hot : C.pale); } });
  }
  function lane(g, t, near) {
    const n = 46, run = t * (near ? 0.12 : 0.03);
    for (let i = 0; i < n; i++) { const u = i / n + run, a = rim(u, 2), b = rim(u + 0.52 / n, 2), w = near ? 7.5 : 4; g.lineCap = 'butt'; g.strokeStyle = C.ink; g.lineWidth = w + 5; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.strokeStyle = i % 4 ? C.accent : C.hot; g.lineWidth = w; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
  }
  function mark(g, c, t, i, near) {                                    // a square with a ball's name on it
    const z = c.size, r = z * 0.47, a = t * (near ? 2.2 : 0.7); g.lineCap = 'butt';
    for (const [w, col] of [[z * 0.12, C.ink], [z * 0.06, near && Math.sin(t * 12) > 0 ? C.accent : C.hot]]) { g.strokeStyle = col; g.lineWidth = w; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(c.x, c.y, r, a + k * Math.PI / 2 + (w > z * 0.1 ? 0 : 0.04), a + k * Math.PI / 2 + (w > z * 0.1 ? 1.12 : 1.08)); g.stroke(); } }
    const h = Math.abs(Math.sin(t * (near ? 6.4 : 3) + i)), R = z * 0.17; dot(g, c.x + z * 0.36, c.y - z * 0.3, R * (1.1 - h * 0.4), R * 0.4, C.ink); rubber(g, c.x + z * 0.36, c.y - z * 0.42 - h * z * 0.5, R, t * 5, BALLS[i % 2], { squash: h < 0.16 ? 0.4 : 0, dir: Math.PI / 2 });
  }
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1; lane(g, t, near); a.cells.forEach((c, i) => mark(g, c, t, i, near));
    // on the start line, hopping
    const n = near ? 3 : 1; for (let i = 0; i < n; i++) runner(g, 0.045 + i * 0.068, t * (near ? 13 : 5) + i * 1.9, 0.56, [C.pale, C.accent, C.hot][i], near ? 0.9 : 0.4);
    const q = rim(0.52, 18); at(g, q.x, q.y, Math.sin(t * (near ? 30 : 4)) * 0.08, 0.56, () => clock(g, t, near ? 3 : 0.4));
  }
  /* the word, letter by letter: cut out of card, a shadow under it. sizes shrink towards the whistle it comes out of */
  const GLYPH = { T: ['-35,-46! 35,-51! 38,-23! 14,-20! 16,49! -14,51! -12,-19! -36,-17!', 74], W: ['-53,-49! -25,-52! -17,6! -6,-31! 9,-32! 19,6! 26,-52! 54,-49! 35,49! 10,51! 1,14! -9,52! -34,49!', 108], E: ['-27,-48! 29,-52! 28,-26! 1,-24! 1,-11! 23,-13! 22,11! 1,12! 1,25! 30,22! 29,49! -28,52!', 62] };
  const WORD = [...'TWEEEET'].map((c, i) => ({ c, k: lerp(0.97, 0.54, i / 6) })); { let x = 0; for (const q of WORD) { const w = GLYPH[q.c][1] * q.k; q.x = x + w / 2; x += w; } for (const q of WORD) q.x -= x * 0.56; }
  function buildWord() {
    seed(87000); M.word = {}; for (const c in GLYPH) {
      const f = form(GLYPH[c][0], { w: [5, 11], rough: 0.8 }), hi = brush(c === 'W' ? '-44,-40,2 -36,-4,6 -30,26,2' : c === 'T' ? '-26,-38,2 0,-40,6 24,-42,2' : '-19,-36,2 -19,0,6 -20,34,2', { rough: 0.5 });
      M.word[c] = F.sprite((g) => { g.save(); g.translate(9, 11); f.black(g, C.ink); g.restore(); f.draw(g, C.accent, C.ink); f.within(g, () => { g.fillStyle = C.hot; g.beginPath(); g.moveTo(-70, 70); g.lineTo(70, 70); g.lineTo(70, 14); g.lineTo(-70, 30); g.fill(); hi.fill(g, C.pale); }); }, [-66, -66, 76, 78], { zoom: 1.35 }); M.sprites.push(M.word[c]);
    }
  }
  function tweeeet(g, t, W, calm) {
    const T = SPRINT; if (t < T.blow || t > T.gone + 0.16) return;
    WORD.forEach((q, i) => {
      const born = T.blow + i * 0.004, fly = clamp((t - born) / (T.slam - T.blow - 0.02)), out = clamp((t - T.gone - (6 - i) * 0.012) / 0.12); if (fly <= 0 || out >= 1) return;
      const X = q.x + 18, Y = 24 - 92 * Math.pow(i / 6, 1.25) + (i % 2 ? 7 : -7) * q.k, e = fly * fly, hold = t - T.slam, z = fly < 1 ? lerp(0.12, 1.5, e) : 1 + 0.5 * Math.exp(-hold * 26) * Math.cos(hold * 38), j = calm ? 0 : 2.6 * Math.exp(-Math.max(0, hold) * 5), dx = X - W.x, dy = Y - W.y;
      at(g, lerp(W.x, X, e) + F.hash(i * 7 + Math.floor(t * 40)) * j + dx * out * out * 0.9, lerp(W.y, Y, e) + F.hash(i * 11 + Math.floor(t * 40)) * j + dy * out * out * 0.9, lerp(0.5, -0.17 + 0.035 * i + 0.05 * F.hash(i * 5), e) - out * 0.8, q.k * z * (1 - out * out), () => M.word[q.c].draw(g));
    });
  }
  const attack = {
    dur: SPRINT.dur, hit: (SPRINT.slam + 0.01) / SPRINT.dur,
    draw(g, p, a) {
      const T = SPRINT, t = p * T.dur, calm = Stage.calm, n = a.cells.length, H = Stage.view.pageH / 2, k0 = Stage.sceneToScreen(120, -74), W = Stage.screenToPage(k0.x, k0.y), out = clamp((t - (T.dur - 0.16)) / 0.14);
      if (t < T.off) { lane(g, t * 3, true); for (let i = 0; i < 4; i++) runner(g, 0.03 + i * 0.05 - 0.03 * clamp(t / T.blow), t * 30 + i, 0.6, [C.pale, C.accent, C.hot, C.pale][i], 0.5); }
      // ---- the whistle, as weather: three hard rings out of its mouth
      if (t > T.blow && !calm) for (let r = 2; r >= 0; r--) {
        const u = (t - T.blow - r * 0.06) / 0.3; if (u <= 0 || u >= 1) continue; const R = 30 + 560 * outCubic(u), w = 40 * Math.pow(1 - u, 1.3); g.lineCap = 'butt'; for (const [e, c] of [[9, C.ink], [0, r % 2 ? C.pale : C.accent]]) { g.lineWidth = w + e; g.strokeStyle = c; g.beginPath(); g.ellipse(W.x, W.y, R, R * 0.92, 0, 0.1 * Math.PI, 1.14 * Math.PI); g.stroke(); }
      }
      // ---- dodgeballs, if there is anybody to dodge them
      a.cells.slice().sort((x, y) => x.y - y.y).forEach((c, i) => {
        const land = T.ball + i * T.step, fly = 0.1, u = t - land, z = c.size, F0 = { x: i % 2 ? -260 : 260, y: -H - 330 }, R = z * 0.44; if (u < -fly) { mark(g, c, t * 2, i, true); return; }
        if (u < 0) { const q = 1 + u / fly, e = q * q, x = lerp(F0.x, c.x, e), y = lerp(F0.y, c.y, e), an = Math.atan2(c.y - F0.y, c.x - F0.x); for (let j = -1; j < 2; j++) { const o = j * R * 0.8, cs = Math.cos(an), sn = Math.sin(an); line(g, [[x - cs * 300 - sn * o, y - sn * 300 + cs * o, 0.5], [x - cs * 150 - sn * o, y - sn * 150 + cs * o, 13], [x - cs * 30 - sn * o, y - sn * 30 + cs * o, 0.6]], C.ink); } rubber(g, x, y, R * 1.5, t * 20, BALLS[i % 2], { squash: -0.2, dir: an }); return; }
        const pop = u < 0.05 ? lerp(0.5, 1.2, u / 0.05) : 1, die = clamp((u - 0.14) / 0.2), B = 11, sd = a.seed * 3 + i * 17;
        if (die < 1) for (const [e, col] of [[1.2, C.ink], [1, C.accent], [0.62, C.pale]]) { g.beginPath(); for (let j = 0; j < B * 2; j++) { const q = j / (B * 2) * TAU + sd, d = z * (j % 2 ? 0.46 : 0.92 + 0.2 * F.hash(j + sd)) * e * pop * (1 - die); g.lineTo(c.x + Math.cos(q) * d, c.y + Math.sin(q) * d); } g.closePath(); g.fillStyle = col; g.fill(); }
        const off = u - 0.09, v = clamp(off / 0.5); if (v < 1) rubber(g, c.x + (off > 0 ? (i % 2 ? 1 : -1) * 190 * v : 0), c.y - (off > 0 ? Math.sin(v * Math.PI * 0.72) * (H + c.y + 190) * 0.9 - v * v * 60 : 0), R * (1.16 - v * 0.5) * (v > 0.8 ? (1 - v) * 5 : 1), t * 14, BALLS[i % 2], { squash: off < 0 ? 0.62 * (1 - u / 0.09) : 0, dir: Math.PI / 2 });
        for (let j = 0; j < 8 && u < 0.4; j++) { const q = j / 8 * TAU + 0.3, d = z * (0.5 + u * 3.2), s0 = z * 0.09 * (1 - u / 0.4); dot(g, c.x + Math.cos(q) * d, c.y + Math.sin(q) * d + 240 * u * u, s0 + 2, s0 * 0.8 + 2, C.ink); dot(g, c.x + Math.cos(q) * d, c.y + Math.sin(q) * d + 240 * u * u, s0, s0 * 0.8, C.pale); }
      });
      // ---- one lap, everybody, now
      if (t >= T.off) {
        const e = clamp((t - T.off) / T.lap), go = e * e * 0.25 + e * 0.75, pack = 6;
        for (let i = pack - 1; i >= 0; i--) {
          const u = 0.03 + go * 1.0 - i * 0.052 * (1 - out), gone = clamp((e - 0.94) / 0.06); if (gone >= 1) continue; const sp = Math.min(1, e * 6);
          for (let j = 0; j < 2; j++) { const b = rim(u - 0.05 - j * 0.03, 16 + j * 26), c = rim(u - 0.016, 16 + j * 26); line(g, [[b.x, b.y, 0.5], [(b.x + c.x) / 2, (b.y + c.y) / 2, 7 * sp * (1 - gone)], [c.x, c.y, 0.5]], C.ink); }
          runner(g, u, t * 46 + i * 1.7, 0.78 * (1 - gone), [C.pale, C.accent, C.hot, C.pale, C.deep, C.accent][i]);
        }
        for (let i = 0; i < 12; i++) { const born = i / 12 * 0.86, w = ((t - T.off) / T.lap - born) / 0.24; if (w <= 0 || w >= 1) continue; const q = rim(0.03 + (born * born * 0.25 + born * 0.75), 14), s0 = 15 * Math.sin(Math.sqrt(w) * Math.PI); const x = q.x + Math.sin(q.a) * 22 * w, y = q.y - Math.cos(q.a) * 22 * w; dot(g, x, y, s0 + 3, s0 * 0.8 + 3, C.ink); dot(g, x - 1, y - 1, s0, s0 * 0.8, C.pale); }
      }
      if (!n) tweeeet(g, t, W, calm);
      // ---- and the clock loses two
      if (!n && t > T.clock - 0.09) {
        const u = t - T.clock + 0.09, inn = clamp(u / 0.09), go = clamp((u - 0.5) / 0.13), y = lerp(-H - 190, -6, inn * inn) - go * go * (H + 220), hit = u - 0.09, sq = hit > 0 ? 0.26 * Math.exp(-hit * 20) * Math.cos(hit * 34) : -0.12 * inn, k = 1.8;
        if (hit > 0 && hit < 0.2) for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + 0.2, r = 74 + 330 * outCubic(hit / 0.2) * 0.3; line(g, [[Math.cos(q) * r, Math.sin(q) * r, 0.6], [Math.cos(q) * (r + 20), Math.sin(q) * (r + 20), 11 * (1 - hit / 0.2)], [Math.cos(q) * (r + 52), Math.sin(q) * (r + 52), 0.6]], C.ink); }
        if (go < 1) { at(g, 0, y + 34 * sq, calm ? 0 : Math.sin(t * 60) * 0.05 * (1 - go), k * (1 + sq), () => clock(g, t, 9), k * (1 - sq)); if (u > 0.16) { const z = outBack((u - 0.16) / 0.12); at(g, 54, y + 36, -0.12, z, () => { g.fillStyle = C.ink; g.beginPath(); g.moveTo(-38, -28); g.lineTo(36, -31); g.lineTo(40, 27); g.lineTo(-35, 30); g.fill(); BT.Type.text(g, '-2', 0, 0, 46, C.accent, { align: 'center' }); }); } }
      }
    },
  };

  /* the lane a ball is about to come down. it bounces at the end it starts from */
  function twist(g, t, a) {
    const ink = inWorld ? C.ink : INK, hot = inWorld ? C.hot : tint(ROOM, PAPER, C.hot), gold = inWorld ? C.accent : tint(ROOM, PAPER, C.accent), ball = inWorld ? BALLS[0] : tint(ROOM, INKBALL, BALLS[0]);
    if (a.row === undefined && a.col === undefined) return;
    const z = a.size, v = a.row === undefined, along = v ? a.rows : a.cols, x0 = a.x0, y0 = a.y0, L = z * along, d = a.dir < 0 ? -1 : 1;
    g.save(); if (v) { g.translate(x0 + z * (a.col + 0.5), y0 + (d > 0 ? 0 : L)); g.rotate(d > 0 ? Math.PI / 2 : -Math.PI / 2); } else { g.translate(x0 + (d > 0 ? 0 : L), y0 + z * (a.row + 0.5)); if (d < 0) g.scale(-1, 1); }
    // tape along both sides
    for (const q of [-0.45, 0.45]) { const y = q * z, w = z * 0.075; g.fillStyle = ink; g.fillRect(-4, y - w * 0.5 - 2.4, L + 8, w + 4.8); g.fillStyle = hot; for (let i = 0; i < along * 4; i++) { const x = ((i * z * 0.25 + t * 26) % L); g.fillRect(x, y - w * 0.5, Math.min(z * 0.14, L - x), w); } }
    // chevrons go the way the ball goes
    const n = along * 2, s = z * 0.13; for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n + t * 0.1) % 1, x = u * L, k = Math.min(1, u * 7, (1 - u) * 7) * (0.8 + 0.35 * Math.max(0, Math.sin(t * 7 - i * 0.9))), q = (e) => { g.beginPath(); g.moveTo(x - (s + e) * k, -(s * 1.7 + e) * k); g.lineTo(x + e * k * 0.4, -(s * 1.7 + e) * k); g.lineTo(x + (s + e * 1.5) * k, 0); g.lineTo(x + e * k * 0.4, (s * 1.7 + e) * k); g.lineTo(x - (s + e) * k, (s * 1.7 + e) * k); g.lineTo(x + (s * 0.35 - e * 0.8) * k, 0); g.closePath(); }; q(3); g.fillStyle = ink; g.fill(); q(0); g.fillStyle = gold; g.fill(); }
    // and the ball itself, revving
    const r = z * 0.21, w = Math.abs(Math.sin(t * 8)), x = r * 0.3 - w * r * 0.8; for (const q of [-1, 0, 1]) line(g, [[x - r * 2.1, q * r * 0.7, 0.5], [x - r * 1.6, q * r * 0.7, 5], [x - r * 1.15, q * r * 0.7, 0.6]], ink); rubber(g, x, 0, r, t * 12, ball, { squash: w < 0.2 ? 0.3 : 0 });
    g.restore();
  }

  /* ================================================================ */
  function build() { L = {}; wet.k.fill(0); wet.t = -1; wet.on = -1; buildHall(); buildDash(); buildArena(); buildCoach(); buildWord(); for (const k in L) if (k !== 'night' && k !== 'loud') L[k].paint(); [...A.sprites, ...M.sprites].forEach((s) => s.bake()); }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...A.sprites, ...M.sprites].forEach((s) => s.free()); H = D = A = M = L = null; }
  BT.Scenes = BT.Scenes || {};
  BT.Scenes.gym = { palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, twist, morphBeat };
})(window.BT = window.BT || {});

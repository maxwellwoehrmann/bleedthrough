/* TIC TAC GO: Gym. Dash across the desk (for now), and Coach Carnage, undefeated at dodgeball.

     MOVING   how anybody here gets from one pose into the next, arms with two bones, things that hang on other things
     COLOUR   the dodgeball in the hoop glows first, and with the last blow everything takes on the colours of the gym
     HALL     the classroom: the gym at night, one floodlight, a hoop with a dodgeball stuck in it, and somebody up a rope since September
     DASH     poses, then parts, then draw
     ARENA    the world: a stadium at night, black stands full of people and one mast of floodlights. In round two all but one lamp are out
     COACH    poses, then parts, then draw
     LINE UP  telegraph and attack, in page space
   The echo: sweatband with two stripes, plaster across the nose, the missing tooth, the whistle, a body that cannot
   stop bouncing. Dash runs out of the picture. Coach Carnage runs into yours.
   Two hands each. One is on your page and belongs to the arm on the left, the other one acts. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, hatch, bristles } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner } = F, Stage = BT.Stage;

  const C = { ink: '#17100c', deep: '#1668c9', hot: '#f26a1b', accent: '#ffd91f', pale: '#fdf3e1' };
  /* his skin, and the coach's: brown, with a lighter edge where the light falls. Like every other colour it comes with the last blow */
  const SKIN = '#a85a2c', SHEEN = '#c97f4b';
  const KID = { fill: PAPER, ink: INK, hi: PAPER }, TAN = { fill: SKIN, ink: INK, hi: C.pale };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  /* over a small page the picture comes closer: this much of each side is gone then, 0 .. -34. Whatever has to be seen whole moves in by as much, and so does the arm that acts */
  const tight = () => Math.max(-34, Math.min(0, Stage.view.r - 237));
  const narrow = (p, hand, elbow, f = 1) => { const n = tight() * f; if (!n) return p; const k = n * smooth(90, 170, p[hand][0]), q = (a) => [a[0] + k, ...a.slice(1)]; return { ...p, [hand]: q(p[hand]), [elbow]: q(p[elbow]) }; };
  const say = (g, str, x, y, size, turn, color, font = 'Hand') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  /* what moves but does not bend is painted once and stamped, one picture for every color it can have. cel(list, colors, draw(g, color), box, zoom) -> { color: picture }. They go on a list, and are let go with the scene */
  const cel = (list, colors, draw, box, zoom = 1.2) => { const o = { live: draw }; for (const c of colors) list.push(o[c] = F.sprite((g) => draw(g, c), box, { still: true, zoom })); return o; };
  /* a dodgeball: rubber, pimpled, personally offended. squash > 0 flattens it along its x axis */
  function rubber(g, x, y, r, spin, c, o = {}) {
    const q = o.squash || 0; at(g, x, y, o.dir || 0, 1 - q * 0.45, () => {
      const e = o.edge || Math.max(2, r * 0.11); dot(g, r * 0.05, r * 0.07, r + e, r + e, c.ink); dot(g, 0, 0, r, r, c.fill);
      g.save(); g.beginPath(); g.arc(0, 0, r + e * 0.5, 0, TAU); g.clip(); g.fillStyle = c.ink; g.beginPath(); g.arc(0, 0, r + e, -0.75, 2.3); g.quadraticCurveTo(r * 0.36, r * 0.5, r * 0.72, -r * 0.66); g.fill(); g.restore();
      at(g, 0, 0, spin, 1, () => { const w = Math.max(3.4, r * 0.095); line(g, [[-r, 0, w], [-r * 0.4, r * 0.2, w], [r * 0.4, r * 0.2, w], [r, 0, w]], c.ink); line(g, [[0, -r, w], [r * 0.2, -r * 0.4, w], [r * 0.2, r * 0.4, w], [0, r, w]], c.ink); if (r > 24) line(g, [[-r * 0.72, -r * 0.72, w], [-r * 0.36, 0, w], [-r * 0.72, r * 0.72, w]], c.ink); });      // seams, or it is an orange. A small one makes do with two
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
  /* the dark side of a limb: one belly of ink along the edge that is turned away from the lamp. It narrows as the limb turns into the light, so it
     never jumps from one side to the other. For tube's `inside` */
  function lick(g, s, N, ink, k0 = 0.3) {
    const n = s.length - 1; let c = 0; for (const q of N) c += q[0] * 0.6 + q[1] * 0.8; c /= n + 1; const side = c > 0 ? 1 : -1, k = k0 * smooth(0.04, 0.55, Math.abs(c)); if (k < 0.03 || n < 2) return;
    const go = (u, o) => { const f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), e = f - i, a = s[i], b = s[i + 1], w = lerp(a[2], b[2], e) * o * side; g.lineTo(lerp(a[0], b[0], e) + lerp(N[i][0], N[i + 1][0], e) * w, lerp(a[1], b[1], e) + lerp(N[i][1], N[i + 1][1], e) * w); };
    const edge = (u) => 0.52 - k * Math.pow(Math.sin(Math.PI * Math.pow(clamp(u, 0.001, 0.999), 0.8)), 0.8);
    g.fillStyle = ink; g.beginPath(); go(0, 0.8); go(0.5, 0.8); go(1, 0.8); for (let i = 16; i >= 0; i--) go(i / 16, edge(i / 16)); g.closePath(); g.fill();
  }
  const dusky = (g, s, N, i) => { if (!i) F.combed(g, s, N, 0.3, INK, 5); };      // the underside of his upper arms, where the one lamp does not get to
  /* an arm of two bones, [[x, y, width], ...] each, drawn so that no line runs through a joint: the upper one, whatever it comes out of (sleeve), and the
     lower one over both. The elbow is a joint of the same skin */
  function limb(g, up, low, fill, ink, o = {}) {
    const w = o.w || [1.9, 5.4], inside = (i) => (q, s, N) => { if (o.under) o.under(q, s, N, i); };
    tube(g, up, fill, { w, ink, round: 1, shade: 0.9, inside: inside(0) }); if (o.sleeve) o.sleeve();
    const n = up.length - 1, E = up[n], q = up[n - 1], L = Math.hypot(q[0] - E[0], q[1] - E[1]) || 1, r = E[2] * 0.42; tube(g, low, ink, { w, ink, round: 1, shade: 0.9 });
    tube(g, [[E[0], E[1], E[2] + 0.3], [E[0] + (q[0] - E[0]) / L * r, E[1] + (q[1] - E[1]) / L * r, E[2] + 0.5]], fill, { w: [0, 0], round: 1 }); tube(g, low, fill, { w: [0.9, 0], round: 1, inside: inside(1) });
  }
  /* a hand that lies over the edge of your page: the broad back of it on that side, four short fingers side by side over the edge, the thumb behind it and out of sight. 0,0 is on the edge.
     m: x where each finger is, w how thick, root its knuckle, tip its end, thumb, back, dark, w0 the contour     o: lift(i) 0..1 raises a finger, fan 0..1 spreads them, bend 0..1 the
     wrist goes down and the knuckles come up, shadow 0..1 what it throws on the paper, off 0..1 how far the hand has left it (then the thumb shows), nail its colour, or none */
  function clasp(g, m, skin, o) {
    const { fill, ink } = skin, bend = o.bend || 0, fan = o.fan || 0, Q = m.x.map((x, i) => { const e = clamp(o.lift ? o.lift(i) : 0, 0, 1.1), out = (i - 1.5) * (m.w[1] * 0.24 * fan), w = m.w[i]; return { e, w, a: x + out * 0.3, b: x + out, r: m.root[i] - bend * 3, y: m.tip[i] - w * (0.8 * e - 0.05 * bend) }; });
    if (o.shadow > 0.02) { g.save(); g.beginPath(); g.rect(-300, m.edge, 600, 200); g.clip(); for (const q of Q) { const d = (m.w[0] * 0.27 + q.e * 9) * o.shadow, u = q.e * 7 * o.shadow; tube(g, [[q.b + d, -10, q.w], [q.b + d, q.y - q.w * 0.5 + 3 + u, q.w * 0.94]], ink, { w: [0, 0] }); } g.restore(); }
    if (o.off > 0.3) { tube(g, m.thumb.map((v, i) => [v[0] + 5 * fan * i, v[1] - (5 * fan + 9 * (o.off || 0)) * i, v[2]]), fill, { w: m.w0, ink, blunt: 1.1, shade: 0.9 }); if (o.nail) { const [a, b] = m.thumb.slice(-2), z = Math.atan2(b[1] - a[1], b[0] - a[0]); at(g, b[0] + 5 * fan * 2 + Math.cos(z) * 2, b[1] - (5 * fan + 9 * (o.off || 0)) * 2 + Math.sin(z) * 2 - 2, z + Math.PI / 2, b[2] / 30, () => nail(g, o.nail, ink)); } }
    const wrist = (x, y, p) => { p[0] = x; p[1] = y + bend * m.dip * smooth(-24, -96, y); }; m.back.draw(g, fill, ink, wrist); m.back.within(g, () => m.dark.fill(g, ink, wrist), wrist);
    for (const q of Q) {      // the index finger, whose side is seen, comes out of the back of the hand without a corner
      const { w, a, b, r, y, e } = q, z = q === Q[3] ? 1 : 0, k = -w * 0.1 - e * w * 0.4;      // over the edge the finger comes towards you, so there it is thickest
      tube(g, [[a - w * 0.16 * z, r - w * 0.3 * z, w * (0.96 - 0.24 * z)], [b, k, w * 1.06], [b, y - w * 0.46, w * 0.92]], fill, { w: m.w0, ink, blunt: 1.04, root: w * 0.95, inside: () => { g.fillStyle = ink; g.beginPath(); for (const [u, v] of [[0.5, r - w * 0.1], [0.36, k], [0.34, y - w * 0.5], [0.12, y - w * 0.08], [-0.1, y + w * 0.2], [0.9, y + w * 0.2], [0.9, r - w * 0.1]]) g.lineTo(b + w * u, v); g.fill(); } });
      line(g, [[a - w * 0.34, r + w * 0.12, 0.6], [a - w * 0.02, r - w * 0.1, m.w0[1] * 0.8], [a + w * 0.3, r + w * 0.1, 0.6]], ink);      // the knuckle
      if (o.nail) at(g, b - w * 0.07, y - w * 0.42, 0, w / 38, () => nail(g, o.nail, ink));
    }
  }
  /* cut short and straight across */
  const nail = (g, c, ink) => { for (const [e, z] of [[2.8, ink], [0, c]]) { g.fillStyle = z; g.beginPath(); g.moveTo(-8 - e, 6 + e); g.quadraticCurveTo(-9.5 - e, -8 - e, 0, -9 - e); g.quadraticCurveTo(9.5 + e, -8 - e, 8 + e, 6 + e); g.quadraticCurveTo(0, 8.5 + e, -8 - e, 6 + e); g.fill(); } };
  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));

  /* ================================================================ COLOUR
     The whole fight is ink on paper. Up to a flood of 0.3, and all of it by 0.15, because the game may stop there, one single thing in the hall gets its colour: the ball that is stuck in the basket. After that nothing, until the last blow:
     then everything, the hall, his vest, his hair and his skin, breaks out of his face at once. full: which of the two is being painted right now. Only while it runs is anything painted twice */
  let full = false; const soaked = (s) => clamp(((s.flood || 0) - 0.36) / 0.6), one = (s) => smooth(0.02, 0.15, s.flood || 0);
  function twice(g, s, fn) {
    const k = soaked(s); full = false; if (k < 1) fn(); if (k <= 0) return; full = true; if (k >= 1) fn();
    else { g.save(); g.translate(0, -196); H.wet.clip(g, (x, y, o) => { const z = 0.4 + 7 * k * (0.35 + 0.65 * k); o[0] = x * z; o[1] = y * z; }); g.translate(0, 196); fn(); g.restore(); } full = false;
  }
  const wash = (old, now, paint) => paint(full ? now : old), tint = (old, now) => (full ? now : old);

  /* ================================================================ HALL
     The gym, at ten at night. One floodlight is still on, high up on the left, because the switch for it is in the office; it stands on the wall behind him and on everything that is in its way. Three depths: what hangs in the light (the basket
     and the ball that has been up there since the gym opened; the one on the rope, who went up in September, nobody has said he can come down); what stands at the edge of it, where it only finds a rim; and the hall itself, which goes back into the black: wall bars, girders, windows with the night in them.
       L.hall in ink     L.loud the same in all of its colours. All of it stands still and is one picture. Alive are the two who are stuck, and the dust */
  const DRY = { light: PAPER, air: '#cdc3ae', bone: PAPER, dim: '#554b42', far: '#2c2622', cup: PAPER, count: PAPER }, RICH = { light: C.accent, air: '#f6b32a', bone: C.pale, dim: '#1a5096', far: '#10294d', cup: C.accent, count: C.hot };
  const cut = (q, o) => blot(q.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}!`).join(' '), Object.assign({ rough: 1, step: 7 }, o));
  const EYES = -190, away3 = (x, h, k) => [x * k, EYES + (h - EYES) * k];      // everything in the hall runs to one point, and that is behind his eyes. k 1: next to us, 0: as far as it goes
  /* where things hang on this glass. lamp: high enough for a low window; hoop: on a narrow one a little closer to him; board: below the line that says what he does */
  const spots = (v) => { const r = v.side ? Math.min(v.r, (v.pl - v.cx) / v.s) : v.r; return { lamp: [Math.max(-326, -v.r - 20), Math.max(-312, v.t + 66)], hoop: [Math.min(200, Math.max(184, r - 50)), -292], rope: [-188, -244], board: [323, Math.max(-256, v.t + 84)] }; };
  function horse(g, x, y, z, T) { at(g, x, y, 0, z, () => {      // the vaulting horse. It has seen things
    for (const [a, b, far] of [[-34, -40, 1], [30, 37, 1], [-50, -66, 0], [47, 62, 0]]) { brush(`${a},-54,${far ? 8 : 12} ${(a + b) / 2},-26,${far ? 7 : 10} ${b},0,${far ? 8 : 11}`, { rough: 0.6 }).fill(g, far ? T.far : T.dim); if (!far) { brush(`${a - 4},-46,.8 ${(a + b) / 2 - 4},-26,2.6 ${b - 4},-3,1.4`, { rough: 0.5 }).fill(g, T.bone); brush(`${b - 8},-1,3 ${b + 8},-1,3`, { rough: 0.3 }).fill(g, T.bone); } }
    form('-76,-58 -78,-76 -64,-90 -20,-95 30,-94 64,-89 78,-74 75,-57 40,-50 0,-49 -42,-50', { w: [2, 3], rough: 0.9 }).draw(g, T.dim, INK); blot('-76,-62! -40,-60 20,-58 78,-66! 74,-54 40,-46 0,-45 -44,-46 -74,-54', { rough: 1 }).fill(g, INK); feather('-70,-61 -30,-60 20,-58 70,-64', { n: 15, len: [3, 9], w: 6, dir: -1.5, flat: 1 }).fill(g, INK);
    brush('-70,-82,1 -44,-91,5 10,-92.5,4.4 56,-89,1', { rough: 0.8 }).fill(g, T.bone); for (const a of [-34, 32]) brush(`${a},-94,2.4 ${a + 3},-74,3 ${a + 1},-50,2`, { rough: 0.4 }).fill(g, INK);
  }); }
  function mats(g, x, y, z, T) { at(g, x, y, 0, z, () => {      // and the mats, for whoever comes down. One has come down, and somebody was quicker with the next mat than with a question
    for (let i = 0; i < 5; i++) { const a = [0, -6, 5, -3, 7][i], h = -i * 18; cut([[-76 + a, h - 17], [74 + a, h - 18], [76 + a, h - 2], [-75 + a, h - 1]], { rough: 0.9 }).fill(g, i % 2 ? T.far : T.dim); brush(`${-74 + a},${h - 16.4},1.6 ${-20 + a},${h - 17.6},3.4 ${64 + a},${h - 17.8},.8`, { rough: 0.6 }).fill(g, T.bone); brush(`${-76 + a},${h - 0.4},2.6 ${76 + a},${h - 1},3`, { rough: 0.6 }).fill(g, INK); brush(`${30 + a},${h - 9},2 ${40 + a},${h - 4.6},3 ${50 + a},${h - 9},2`, { rough: 0.3 }).fill(g, INK); }
    for (const [dy, r] of [[-34, -0.12], [-26, 0.16]]) at(g, -74, dy, r, 0.8, () => { brush('20,0,13 2,0,12', { rough: 0.3 }).fill(g, INK); brush('20,0,8 2,0,7.4', { rough: 0.3 }).fill(g, T.bone); const f = form('4,-9! -8,-11 -16,-7! -22,-24! -33,-24 -36,-10 -33,10! 3,9!', { w: [2.4, 4.6] }); f.draw(g, T.bone, INK); brush('-29,-21,2 -28,-4,3 -28,8,2', { rough: 0.3 }).fill(g, INK); });
  }); }
  const cup = (g, x, y, z, T, lit, str) => at(g, x, y, 0, z, () => {
    const c = lit ? T.cup : T.dim; for (const d of [-1, 1]) { const q = `${d * 27},-50,6 ${d * 46},-46,7 ${d * 41},-25,7 ${d * 20},-20,5`; if (lit) brush(q, { rough: 0.3 }).fill(g, c); else brush(q, { rough: 0.3, k: 0.8 }).fill(g, c); }
    form('-30,-58! 30,-58! 24,-20 8,-4! 8,16! 25,24! 25,36! -25,36! -25,24! -8,16! -8,-4! -24,-20', { w: [2.4, 5.4], rough: 0.5 }).draw(g, c, INK); blot('12,-58! 31,-58! 24,-20 8,-4! 8,16! 25,24! 25,37! 6,37! 3,0', { rough: 0.7 }).fill(g, INK); feather('12,-56 9,-28 2,0 5,34', { n: 9, len: [4, 11], w: 4, dir: Math.PI, flat: 1 }).fill(g, INK); if (str) { blot('-26,-54! 16,-54! 12,-26! -20,-26!', { rough: 0.5 }).fill(g, c); say(g, str, -4, -39, 23, 0, INK, 'Display'); }
  });
  function paintHall(g, v, T) {
    seed(81000); const W = spots(v), [LX, LY] = W.lamp; g.fillStyle = INK; g.fillRect(-520, -620, 1040, 640); const Z = rnd(81);
    // ---- the hall, as far as one sees any: girders under the roof, and the windows, behind which it is night as well
    for (const [k, c, w] of [[0.62, T.far, 5], [0.8, T.dim, 7], [1, T.far, 10]]) {
      const y = EYES - 150 * k, h = 24 * k; for (const d of [0, h]) brush(`-420,${y + d + 2},${w * 0.8} 0,${y + d - 1},${w} 420,${y + d + 1},${w * 0.8}`, { rough: 1, step: 9 }).fill(g, c); for (let x = -420 * k, i = 0; x < 420 * k; x += 21 * k, i++) brush(`${x},${y + (i % 2 ? 0 : h)},${w * 0.5} ${x + 21 * k},${y + (i % 2 ? h : 0)},${w * 0.5}`, { rough: 0.4 }).fill(g, c);
    }
    for (const [x, w] of [[156, 34], [200, 36], [246, 38], [294, 40]]) { const y0 = -268, y1 = -196; cut([[x, y0], [x + w, y0 - 2], [x + w, y1], [x, y1 + 1]], { rough: 0.9 }).fill(g, T.far); for (const k of [0.33, 0.66]) brush(`${x - 1},${lerp(y0, y1, k)},2.4 ${x + w + 1},${lerp(y0, y1, k)},2.4`, { rough: 0.4 }).fill(g, INK); brush(`${x + w / 2},${y0 - 2},2.6 ${x + w / 2},${y1 + 2},2.6`, { rough: 0.4 }).fill(g, INK); brush(`${x - 1},${y1 + 3},1 ${x + w * 0.6},${y1 + 3.4},3 ${x + w + 2},${y1 + 3},1`, { rough: 0.5 }).fill(g, T.dim); }
    // ---- wall bars, along the wall on the left: every bar has a little light on its back
    const X = -420, ks = [1, 0.8, 0.64, 0.51, 0.41]; for (let h = -176; h < 60; h += 21) { const a = away3(X, h, 1), b = away3(X, h, 0.36); brush(`${a[0]},${a[1]},8 ${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2},5.6 ${b[0]},${b[1]},2.4`, { rough: 0.8, step: 9 }).fill(g, T.far); brush(`${a[0]},${a[1] - 2.6},1.4 ${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2 - 2},3 ${b[0]},${b[1] - 1},1`, { rough: 0.8, step: 9, dry: 0.2 }).fill(g, T.dim); }
    for (const k of ks) { const a = away3(X, -196, k), b = away3(X, 90, k); brush(`${a[0]},${a[1]},${13 * k} ${b[0]},${b[1]},${14 * k}`, { rough: 0.8 }).fill(g, INK); brush(`${a[0] + 5 * k},${a[1]},${3.4 * k} ${b[0] + 5 * k},${b[1]},${4 * k}`, { rough: 0.8 }).fill(g, T.dim); }
    // ---- the light: out of the lamp, and on the wall behind him. Its edge is torn by the dark
    const M = [LX + 30, LY + 10]; cut([[M[0], M[1] - 20], [M[0] + 84, -400], [20, -480], [150, -440], [152, -346], [166, -300], [146, -262], [158, -222], [126, -186], [132, -150], [100, -112], [64, -96], [-60, -104], [-112, -148], [-176, -194], [M[0] - 8, M[1] + 20]], { rough: 2.4 }).fill(g, T.light);
    for (let i = 0; i < 9; i++) { const a = lerp(-0.14, 0.64, (i + 0.4 * Z()) / 9), l = 190 + 120 * Z(), w = 5 + 9 * Z(); brush(`${M[0] + Math.cos(a) * 30},${M[1] + Math.sin(a) * 30},.6 ${M[0] + Math.cos(a) * l * 0.6},${M[1] + Math.sin(a) * l * 0.6},${w} ${M[0] + Math.cos(a) * l},${M[1] + Math.sin(a) * l},.4`, { rough: 1.2, step: 8 }).fill(g, T.air); }      // what hangs in the air of a gym
    for (const [x, y, n] of [[-120, -318, 3], [-138, -218, 2], [96, -330, 2], [104, -214, 2], [-96, -142, 2]]) for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = x + i * 25 + j * 12, b = y + j * 11; brush(`${a},${b},1 ${a + 12},${b - 0.6},2 ${a + 23},${b},1`, { rough: 0.5 }).fill(g, T.air); if (j) brush(`${a},${b},1.6 ${a},${b + 10},1.6`, { rough: 0.3 }).fill(g, T.air); }      // bricks, painted over every summer
    feather(`152,-346 166,-300 146,-262 158,-222 126,-186 132,-150 100,-112`, { n: 26, len: [14, 46], w: 9, dir: Math.PI - 0.14, flat: 1 }).fill(g, INK); feather(`-60,-104 -112,-148 -176,-196 ${M[0] - 8},${M[1] + 20}`, { n: 26, len: [10, 34], w: 8, dir: -1.05, flat: 1 }).fill(g, INK); feather('64,-96 0,-100 -60,-104', { n: 10, len: [8, 22], w: 8, dir: -1.5, flat: 1 }).fill(g, INK);
    for (let i = 0; i < 9; i++) { const a = lerp(0.66, 0.8, Z()), l = 120 + 150 * Z(); brush(`${M[0] + Math.cos(a) * 60},${M[1] + Math.sin(a) * 60},.5 ${M[0] + Math.cos(a) * l * 0.7},${M[1] + Math.sin(a) * l * 0.7},2 ${M[0] + Math.cos(a) * l},${M[1] + Math.sin(a) * l},.4`, { rough: 0.6 }).fill(g, T.bone); }
    // ---- for the moments when nobody is there
    at(g, 2, -184, -0.05, 1, () => { form('-45,-34! 44,-36! 47,30! -43,34!', { w: [2, 5] }).draw(g, T.bone, INK); say(g, 'back in', 0, -13, 23, 0, INK); say(g, '1 sec', 2, 12, 27, -0.03, INK); });
    // ---- the lamp, in its cage
    brush(`${LX - 20},-620,9 ${LX - 16},${LY - 20},8`, { rough: 0.4 }).fill(g, T.dim); at(g, LX, LY, 0.3, 1, () => { form('-40,-20! -12,-30! 22,-27! 24,27! -12,30! -40,18!', { w: [3, 6] }).draw(g, T.dim, INK); for (let i = 0; i < 4; i++) brush(`${-34 + i * 9},-20,2.4 ${-34 + i * 9},19,2.4`, { rough: 0.3 }).fill(g, INK); brush('-38,-20,1.4 -12,-29,3 20,-27,1.4', { rough: 0.4 }).fill(g, T.bone); dot(g, 25, 0, 11.5, 28.5, INK); dot(g, 26, 0, 8, 25, T.light); for (const y of [-13, 0, 13]) line(g, [[16, y * 0.9, 2], [34, y, 2.6]], INK); line(g, [[26, -25, 2], [33, 0, 2.6], [26, 25, 2]], INK); });
    // ---- at the edge of the light. Left: encouragement, and what one jumps over. Right: the score, what he has won, and the mats
    at(g, -334, -184, -0.05, 1, () => { form('-52,-50! 54,-52! 56,46! -50,50!', { w: [2.6, 6], rough: 0.8 }).draw(g, T.bone, INK); hatch('44,-56! 60,-56! 60,54! -20,54! 22,36 40,10', { a: -0.9, s: 6, w: 2.2, fray: 10 }).fill(g, INK); say(g, 'NO PAIN', -3, -29, 18.5, 0, INK, 'Display'); say(g, 'NO PAIN', -3, -5, 18.5, 0, INK, 'Display'); say(g, '(please)', -4, 24, 21, -0.05, INK); });
    horse(g, -322, -4, 1, T);
    const [BX, BY] = W.board; for (const d of [-30, 32]) brush(`${BX + d},-620,4 ${BX + d * 0.94},${BY - 36},4`, { rough: 0.4 }).fill(g, T.dim);
    at(g, BX, BY, 0.03, 1, () => { form('-58,-40! 58,-40! 58,38! -58,38!', { w: [2, 3] }).draw(g, INK, T.dim); brush('-59,-39,2 0,-41,4.4 36,-40,1', { rough: 0.6 }).fill(g, T.bone); brush('-58,-38,3.4 -59,0,2 -58,30,.8', { rough: 0.6 }).fill(g, T.bone); say(g, 'DASH', -29, -22, 17, 0, T.bone, 'Thick'); say(g, 'WALL', 30, -22, 17, 0, T.bone, 'Thick'); brush('0,-30,1.6 1,30,1.6', { rough: 0.3 }).fill(g, T.dim); say(g, '0', -28, 11, 42, 0, T.count, 'Thick'); say(g, '41', 30, 11, 42, 0, T.count, 'Thick'); });
    cut([[262, -98], [420, -102], [420, -91], [262, -88]], { rough: 0.8 }).fill(g, T.dim); brush('262,-98,1.6 320,-101,3.6 400,-102,1', { rough: 0.7 }).fill(g, T.bone); for (const x of [280, 366]) brush(`${x},-90,5 ${x + 2},-70,3`, { rough: 0.4 }).fill(g, T.dim); cup(g, 364, -132, 0.66, T, 0); cup(g, 312, -140, 1, T, 1, '9th'); at(g, 312, -84, 0.02, 1, () => { form('-29,-13! 29,-14! 30,13! -28,14!', { w: [1.6, 3.6] }).draw(g, T.bone, INK); say(g, 'of 8', 0, 0, 25, 0, INK); }); mats(g, 322, -2, 0.82, T);
    // ---- the basket, without what is in it: that one looks around
    const [HX, HY] = W.hoop; at(g, HX, HY, 0.05, 1.06, () => { brush('10,-20,11 70,-34,9 240,-60,12', { rough: 0.6 }).fill(g, T.dim); form('-62,-62! 62,-62! 62,30! -62,30!', { w: [4, 8], rough: 0.7 }).draw(g, T.bone, INK); hatch('18,-64! 66,-64! 66,34! -8,34! 30,-8', { a: -0.9, s: 6.4, w: 2.7, fray: 18 }).fill(g, INK); brush('-30,16,7 -30,-32,7! 30,-32,7! 30,16,7', { rough: 0.3 }).fill(g, INK); brush('-20,26,9 0,28,10 20,26,9', { rough: 0.3 }).fill(g, INK); hoopRing(g, Math.PI - 0.1, TAU + 0.1, T); });
    // ---- the edge of his desk
    g.fillStyle = INK; g.fillRect(-520, -2, 1040, 30); brush('-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4', { rough: 1.2 }).fill(g, T.light);
  }
  const hoopRing = (g, a, b, T) => { for (const [w, c] of [[13, INK], [5.6, T === RICH ? C.hot : PAPER]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.ellipse(0, 36, 38, 9, 0, a, b); g.stroke(); } };
  const net = (g, T) => { for (const [w, c] of [[8.4, INK], [3.6, T.bone]]) { g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = c; for (const k of [0, 1]) { g.beginPath(); for (let i = 0; i < 5; i++) { const x = -34 + i * 17, low = (i + k) % 2; g.lineTo(low ? x * 0.56 : x, low ? 80 : 44); } g.stroke(); } } };      // two zigzags, tied together
  /* whoever is on the rope. c: {skin, suit, legs}. 0,0 is the rope at his chest. His eyes are not in the picture, and the arm that waves is not either */
  function climber(g, c, waving) {
    const both = (q, col) => { line(g, q.map((p) => [p[0], p[1], p[2] + 4.6]), INK); if (col !== INK) line(g, q, col); }, rope = (a, b) => { line(g, [[0, a, 9], [0, b, 9]], INK); line(g, [[0, a, 5.4], [0, b, 5.4]], c.rope); for (let y = a + 4; y < b - 4; y += 9) line(g, [[-2.6, y + 4, 1.5], [2.6, y, 1.5]], INK); };
    both([[7, 16, 11], [24, 27, 10], [6, 43, 8]], c.legs); both([[2, -13, 17], [6, 4, 19], [3, 19, 16]], c.suit); rope(-30, 40); both([[-1, 17, 11], [-18, 29, 10], [-2, 46, 8]], c.legs); for (const [a, b, r] of [[7, 47, -0.5], [-6, 50, 0.5]]) { dot(g, a, b, 9.4, 6, INK, r); dot(g, a, b - 0.6, 6.8, 3.4, PAPER, r); }
    dot(g, 7.8, -39, 17.6, 17.2, INK); dot(g, 7, -40, 14.6, 14.2, c.skin); g.save(); g.beginPath(); g.arc(7, -40, 14.6, 0, TAU); g.clip(); hatch('12,-56! 26,-56! 26,-22! 8,-24! 15,-36', { a: -0.8, s: 3.4, w: 1.5 }).fill(g, INK); g.restore();
    line(g, [[-6, -49, 3], [4, -54.5, 8], [21, -48, 3]], INK); line(g, [[2, -54, 5], [-1, -61, 0.6]], INK); line(g, [[9, -55, 5], [10, -63, 0.6]], INK); line(g, [[15, -53, 4.4], [19, -60, 0.6]], INK);
    if (c.old) { const q = (k) => { g.beginPath(); g.moveTo(-8 - k, -36); g.lineTo(0, -31); g.lineTo(14, -31); g.lineTo(21 + k, -38); g.lineTo(19 + k * 0.7, -24); g.lineTo(13, -22 + k); g.lineTo(9, -10 + k * 1.6); g.lineTo(3, -20 + k); g.lineTo(-4 - k * 0.7, -24); g.closePath(); g.fill(); }; g.fillStyle = INK; q(2.6); g.fillStyle = c.beard; q(0); }
    if (!waving) { both([[9, -9, 8], [21, -14, 7], [3, -20, 6]], c.suit); dot(g, 1, -20.5, 7.4, 6.8, INK); dot(g, 1, -20.5, 4.8, 4.2, c.skin); } both([[-6, -7, 8], [-18, -11, 7], [-2, -9, 6]], c.suit); dot(g, 0, -9, 7.4, 6.8, INK); dot(g, 0, -9, 4.8, 4.2, c.skin);
  }
  const KIT = { rope: PAPER, skin: PAPER, suit: PAPER, legs: INK }, LOUD = { rope: C.pale, skin: C.hot, suit: C.deep, legs: C.deep };
  function buildHall() {
    seed(80900); H = { sprites: [], wave: late(9, 0.7), sway: late(3.4, 0.16), fear: late(9, 1), wet: blot(F.star(19, 78, 108, 31), { rough: 2 }) };
    const pair = (draw, box, o) => { const q = [DRY, RICH].map((T) => { const s = F.sprite((g) => draw(g, T), box, { still: true, zoom: 1.2, ...o }); H.sprites.push(s); return s; }); return { draw: (g, hot) => q[(hot === undefined ? full : hot) ? 1 : 0].draw(g) }; };
    H.ball = pair((g, T) => rubber(g, 0, 0, 28, 0.6, T === RICH ? BALLS[0] : INKBALL, { edge: 5 }), [-36, -36, 38, 38]); H.rim = pair((g, T) => { net(g, T); hoopRing(g, -0.06, Math.PI + 0.06, T); }, [-48, 22, 48, 88]);
    H.rope = pair((g, T) => { line(g, [[0, 0, 9], [0, 236, 9], [0, 470, 9.4]], INK); line(g, [[0, 0, 5.4], [0, 236, 5.4], [0, 470, 5.8]], T.bone); for (let y = 6; y < 466; y += 9) line(g, [[-2.6, y + 4, 1.5], [2.6, y, 1.5]], INK); at(g, 0, 426, 0.03, 1, () => { form('-36,-24! 34,-26! 37,23! -34,26!', { w: [2, 4.6] }).draw(g, T.bone, INK); dot(g, 0, -17, 2.4, 2.4, INK); say(g, 'SINCE', 0, -6, 16.5, -0.03, INK, 'Display'); say(g, 'SEPT.', 0.5, 11, 17, -0.03, INK, 'Display'); }); }, [-46, -4, 48, 480]);
    H.kid = [0, 1].map((w) => pair((g, T) => climber(g, T === RICH ? LOUD : KIT, w), [-36, -72, 40, 64]));
    L.hall = Stage.layer((g, v) => paintHall(g, v, DRY)); L.loud = Stage.layer((g, v) => paintHall(g, v, RICH));
  }
  /* he holds on. wave 0..1: as soon as nobody else is looking he waves, with the one hand he can spare */
  function dangler(g, t, s, x, y) {
    const calm = s.calm ? 0 : 1, w = H.fear(t, s.mood === 'rattled' || s.mood === 'windup' || s.mood === 'dread' || s.mood === 'roar' || s.mood === 'crossed' ? 1 : Math.max(s.hurt, (s.load || 0) * 0.7)), v = clamp(H.wave(t, D.gone || (s.mood === 'dying' && s.moodT > 1.2) ? 1 : 0)), up = y - 330;
    at(g, x, up, H.sway(t, Math.sin(t * 0.9) * 0.04 * calm) + w * Math.sin(t * 17) * 0.012 * calm, 1, () => {
      H.rope.draw(g); at(g, 0, 330 + (Math.sin(t * 1.3) * 2 + w * 7) * calm + v * 4, 0, 1.02, () => {
        H.kid[v > 0.1 ? 1 : 0].draw(g); const e = 4.9 + w * 1.3, shut = ((t + 1) % 3.7) < 0.12 && w < 0.5 ? 0.12 : 1, lx = D.gone ? Math.sin(t * 5) : clamp(((D.hx || 0) - x) / 190, -1, 1); for (const d of [1.6, 11.6]) { dot(g, d, -41, e + 1.8, (e + 1.8) * Math.max(0.3, shut), INK); dot(g, d, -41, e, e * shut, PAPER); if (shut > 0.5) dot(g, d + lx * 2.4, -40.2, 2 - w * 0.6, 2.1 - w * 0.6, INK); }
        if (w > 0.4) dot(g, 7, -32, 2.6 + w * 1.2, 2 + w * 2.4, INK); else line(g, v > 0.4 ? [[2, -33, 0.8], [7, -30.4, 2], [12, -33, 0.8]] : [[3, -30.6, 0.8], [7, -32.4, 2], [11, -30.6, 0.8]], INK);
        if (v > 0.1) { const c = full ? LOUD : KIT, q = [[9, -9, 8], [lerp(21, 29, v), lerp(-14, -24, v), 7], [lerp(3, 31, v) + Math.sin(t * 17) * 5 * v, lerp(-20, -50, v), 6]]; line(g, q.map((p) => [p[0], p[1], p[2] + 4.6]), INK); line(g, q, c.suit); dot(g, q[2][0], q[2][1] - 3, 7.4, 6.8, INK); dot(g, q[2][0], q[2][1] - 3, 4.8, 4.2, c.skin); }
      });
    });
  }
  function classroom(g, t, s) {
    inWorld = false; if (L.loud.dirty && ((s.flood || 0) > 0.02 || (s.hp < 0.34 || (s.mood === 'idle' && s.moodT > 1.2)))) L.loud.paint(); const v = Stage.view, W = spots(v), calm = s.calm ? 0 : 1, hot = one(s);
    twice(g, s, () => {
      lay(g, full ? L.loud : L.hall); g.fillStyle = INK; g.fillRect(-520, 8, 1040, v.b + 12);
      dangler(g, t, s, ...W.rope);
      /* the ball. It watches, it has nothing else to do; and it is the first here to get its colour */
      at(g, W.hoop[0], W.hoop[1], 0.05, 1.06, () => at(g, 2, 8, 0, 1, () => {
        if (full || hot >= 1) H.ball.draw(g, 1); else { H.ball.draw(g, 0); if (hot > 0) { g.save(); g.beginPath(); g.arc(-22, 24, 74 * hot, 0, TAU); g.clip(); H.ball.draw(g, 1); g.restore(); } }
        const ow = s.hurt > 0.3 || s.mood === 'attack', b = (t + 2.1) % 4.9 < 0.13, a = Math.atan2((D.hy || -196) - W.hoop[1], (D.hx || 0) - W.hoop[0]), lx = D.gone ? -Math.cos(t * 6) : Math.cos(a), ly = D.gone ? 0 : Math.sin(a); for (const d of [-11, 7]) { dot(g, d, -5, 8.4, ow || b ? 2.6 : 9.4, INK); if (ow || b) continue; dot(g, d, -5, 5.8, 6.8, PAPER); dot(g, d + lx * 2.4, -5 + ly * 3, 2.5, 2.7, INK); }
        line(g, ow ? [[-7, 11, 1], [-2, 8, 2.8], [3, 11, 1]] : [[-7, 9, 1], [-2, 11.4, 2.8], [3, 9, 1]], INK); H.rim.draw(g);
      }));
      motes(g, t, calm);
    });
  }
  /* dust, sinking through the light */
  function motes(g, t, calm) {
    g.fillStyle = INK; g.beginPath(); for (let i = 0; i < 9; i++) { const u = (t * (0.04 + 0.012 * (i % 3)) * calm + i * 0.137) % 1, x = -250 + 62 * ((i * 2.37) % 6) + Math.sin(t * 0.8 + i) * 6, y = -330 + 190 * ((i * 0.61 + u) % 1), r = (1 + (i % 3) * 0.5) * Math.sin(u * Math.PI); if (r < 0.3) continue; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill();
  }

  /* ================================================================ DASH
     Head space: 0,0 is between the eyes; the head hangs at scene 0,-196 and is drawn 1.12 up.
       jog    how hard they are running on the spot      eye [left, right] open, iris size, wince, sleep, cross: both eyes on the end of the nose
       brow   [up, slant (+ angry)] each      mouth  w, top, open, slide (the jaw chews sideways), grit, smile
       puff   cheeks full of whistle          print: the ball leaves a mark      band: the sweatband, pulled out and let go
       elbow, hand   of the arm that acts; wrist, fingers; reach: it comes out of the picture; ball: he has got one and hides behind it; plant: it stands on the page like the other one
       paw    the hand on the page: jog on two fingers, roll the drums, tap one, grip the edge, splay with fright, up: taken away
       whistle [x, y, turn] in head space     hair -1 flat .. 1 on end     away: out of the picture    close: too close    still: he is NOT MOVING */
  const FIST = { curl: [0.98, 1, 1, 0.99], spread: 0, thumb: 0.92, tuck: 0.6, lean: 0 }, OPEN = { curl: [0.04, 0, 0.03, 0.08], spread: 1.25, thumb: -1.05, tuck: 0.15, lean: 0 }, FINGER = { curl: [0, 0.97, 1, 1], spread: 0, thumb: 0.72, tuck: 0.6, lean: 0 }, PINCH = { curl: [0.56, 0.62, 0.8, 0.9], spread: 0, thumb: 0.5, tuck: 0.5, lean: 0 }, HUG = { curl: [0.12, 0.08, 0.12, 0.2], spread: 0.5, thumb: -0.7, tuck: 0.2, lean: 0 };
  const BASE = {
    x: 0, y: 0, turn: 0.05, size: 1, jog: 1, shuffle: 0, still: 0, lean: 0, eye: [1, 0.94], iris: 1, ang: 0, wince: [0, 0], sleep: 0, lead: [0, 0, 0], cross: 0, brow: [[4, -0.1], [10, -0.2]], mouth: { w: 36, top: 42, open: 21, slide: 1, grit: 0.05, smile: 12 },
    puff: 0, kiss: 0, print: 0, gloom: 0, squish: 0, band: 0, hand: [168, -112], elbow: [212, -34], wrist: 0.08, fingers: FIST, reach: 0, over: 0, flex: 0, ball: 0, plant: 0, whistle: [6, 142, 0], blow: 0, hair: 0, sweat: 0, shoulders: 0, sink: 0,
    paw: { jog: 1, roll: 0, tap: 0, grip: 0, splay: 0, up: 0 }, away: 0, close: 0, back: 0,
  };
  const PART = {
    x: 'head', y: 'head', turn: 'head', size: 'head', jog: 'soft', shuffle: 'soft', still: 'soft', lean: 'body', eye: 'eyes', iris: 'eyes', ang: 'eyes', wince: 'cut', sleep: 'eyes', lead: 'eyes', cross: 'eyes', brow: 'face', mouth: 'face', puff: 'face', kiss: 'eyes', print: 'cut', gloom: 'soft', squish: 'face',
    band: 'cut', hand: 'hand', elbow: 'elbow', wrist: 'wrist', fingers: 'fingers', reach: 'soft', over: 'cut', flex: 'soft', ball: 'cut', plant: 'cut', whistle: 'loose', blow: 'cut', hair: 'loose', sweat: 'soft', shoulders: 'body', sink: 'soft', paw: 'soft', away: 'far', close: 'far', back: 'cut',
  };
  const TEMPO = { hurt: [3.4, 0, 1.6], crossed: [4, 0, 1.5], dread: [1.8, 0.3, 1.2, { hand: [2.6, 1.5], elbow: [2, 1.4] }], rattled: [1.7, 0.3, 1], attack: [2.6, 0, 1.4], dying: [1.8, 0.4, 1.3], roar: [1.2, 1, 1.1, { whistle: [2, 4] }], windup: [1.1, 1, 1.1], lap: [1.3, 1, 1.2], idle: [0.92, 0.5, 1.15] };
  const pulse = (u, a, b, c, d) => smooth(a, b, u) * (1 - smooth(c, d, u));       // up between a and b, down between c and d
  const POSE = {
    /* easy, then high knees, then easy. the fingers run along, get bored and do a drum roll */
    idle: (mt, t) => { const r = pulse((t + 1) % 6.1, 3.2, 3.35, 4.5, 4.7), b = pulse((t + 1) % 6.1, 4.6, 4.7, 5.5, 5.6), e = 0.5 + 0.5 * Math.sin(t * 0.8 + 1); return { jog: 0.86 + 0.32 * e, turn: 0.05 + 0.06 * Math.sin(t * 0.53), x: 6 * Math.sin(t * 0.61), paw: { jog: 1 - Math.max(r, b), roll: r, tap: b, grip: 0, splay: 0, up: 0 } }; },
    /* pulls the sweatband out as far as it goes. it goes back */
    snap: (mt) => { const pull = track(mt, [[0.26, 0], [0.78, 1]]), gone = clamp((mt - 0.8) / 0.07), w = mt > 0.8 ? Math.exp(-(mt - 0.8) * 7) : 0; return { jog: mt < 1.1 ? 0.12 : 0.7, x: -4 * pull * (1 - gone) + 13 * w, y: 5 * pull * (1 - gone) + 12 * w, turn: -0.07 * pull * (1 - gone) + 0.17 * w, size: 1 - 0.05 * w, eye: mt > 0.8 && mt < 1.02 ? [0, 0] : [1.12, 1.06], iris: 0.8, lead: [0.5, -1, mt < 0.8 ? 1 : 0], brow: [[14 + 8 * w, -0.3], [16 + 8 * w, -0.3]], mouth: { w: mt < 0.8 ? 17 : 34, top: 42, open: mt < 0.8 ? 7 : 16 + 9 * w, slide: 0, grit: mt < 0.8 ? 0 : 1, smile: mt < 0.8 ? 0 : 6 - 14 * w },
      band: mt < 0.26 ? 0 : mt < 0.8 ? pull : -0.5 * w * Math.cos((mt - 0.8) * 46), hand: mt < 0.8 ? [122 + 36 * pull, -204 + 30 * pull] : [170 + 10 * w, -176 + 12 * w], elbow: [214 + 6 * pull, -66 + 14 * pull], wrist: mt < 0.8 ? -0.78 + 0.16 * pull : 0.1, fingers: mt < 0.8 ? PINCH : OPEN, hair: 1.2 * w, paw: { jog: 0, roll: 0, tap: mt < 0.8 ? 0 : 0, grip: 0.4, splay: w, up: 0 } }; },
    /* left. left. he only has the one free */
    box: (mt, t) => { const J = (a) => (mt > a - 0.1 && mt < a ? -0.35 * Math.sin((mt - a + 0.1) / 0.1 * Math.PI) : mt >= a && mt < a + 0.06 ? (mt - a) / 0.06 : mt >= a + 0.06 ? 1 - outCubic((mt - a - 0.12) / 0.2) : 0), j = J(0.42) + J(0.78) + J(0.98), k = clamp(j); return { jog: 0.55 * (1 - k), x: -10 - 14 * j + 8 * Math.sin(t * 6), y: 10 + 6 * j, turn: -0.06 - 0.1 * j, eye: [0.72, 0.68], ang: 0.5, iris: 0.85, lead: [0, 0.1, 0.8], brow: [[-2, 0.6], [-2, 0.6]], mouth: { w: 24, top: 43, open: 9 + 9 * k, slide: 0, grit: k > 0.5 ? 1 : 0, smile: -2 }, hand: [130 - 34 * j, -128 + 24 * j], elbow: [204 - 8 * j, -34], wrist: -0.1, reach: j, sweat: 0.5, paw: { jog: 0.5, roll: 0, tap: 0, grip: 0, splay: 0, up: 0 } }; },
    /* out of one side, a moment of nobody, in at the other: far too close, and perfectly still */
    lap: (mt) => {
      const go = clamp((mt - 0.28) / 0.17), nob = mt >= 0.45 && mt < 1.02, inn = clamp((mt - 1.02) / 0.15), skid = mt > 1.17 ? Math.exp(-(mt - 1.17) * 7) : 0, back = smooth(2.75, 3.1, mt), w = Math.cos((mt - 1.17) * 17);
      return { away: mt < 0.45 ? 780 * Math.pow(go, 2.2) : nob ? 900 : inn < 1 ? -780 * Math.pow(1 - inn, 1.5) : 0, x: mt < 0.45 ? -34 * smooth(0, 0.2, mt) * (1 - go) : 52 * skid * w, y: mt < 0.45 ? 16 * smooth(0, 0.2, mt) : 6 * skid, turn: mt < 0.45 ? lerp(-0.2, 0.34, go) * smooth(0, 0.2, mt) : inn < 1 ? -0.2 : -0.09 + 0.26 * skid * w, close: mt < 1.02 ? 0 : outBack(inn) * (1 - back), jog: mt < 0.45 ? 0.2 + go : back,
        still: mt > 1.5 ? 1 - back : 0, eye: mt > 1.02 ? [1.1, 1.06] : [1.05, 1], iris: mt > 1.02 ? 0.62 : 1, lead: mt < 1 ? [1, 0, 1] : [0, 0.08, 1 - back], brow: mt > 1.02 ? [[14, -0.16], [16, -0.2]] : [[0, 0.4], [6, 0.3]], mouth: { w: 39, top: 41, open: 23, slide: 0, grit: 0.55, smile: 15 }, sweat: mt > 1.02 ? 0 : 1, hair: 0, hand: [170, -100], elbow: [212, 2], paw: { jog: 0, roll: 0, tap: 0, grip: 0.3, splay: 0, up: mt < 0.2 ? 0 : mt < 1.2 ? 1 : 0 } };
    },
    /* kisses the muscle. there is a muscle. look closer */
    smug: (mt, t) => {
      const u = mt < 1.7 ? mt : 0.24 + (mt - 1.7) % 1.9, k = pulse(u, 0.3, 0.46, 0.8, 0.98), kiss = pulse(u, 0.5, 0.56, 0.7, 0.8), peek = pulse(u, 0.9, 1, 1.9, 2);
      return { x: 6 + 58 * k, y: -4 + 36 * k, turn: 0.13 - 0.66 * k, kiss: k * (0.6 + 0.4 * kiss), jog: 0.35 * (1 - k), eye: [0, peek * 0.95], iris: 0.9, lead: [0, 0.3, peek], brow: [[10, -0.2], [12 + 8 * peek, -0.2]], mouth: { w: lerp(36, 8, k) * (1 + 0.5 * kiss), top: lerp(38, 43, k), open: lerp(18, 10, k) + 4 * kiss, slide: 0, grit: 1 - k, smile: lerp(14, 0, k) }, hand: [150, -176 + Math.sin(t * 6) * 3], elbow: [210, -84], wrist: -0.32, flex: 1 + 0.9 * kiss, paw: { jog: 0, roll: k > 0.5 ? 0 : 1, tap: 0, grip: 0, splay: 0, up: 0 } };
    },
    /* two fingers on the neck, counting. the number is worrying */
    think: (mt, t) => ({ x: -8, y: -8, turn: -0.13, jog: 0.16, eye: [0.86, 0.94], iris: 0.86, lead: [0.55, -0.95, 0.95], brow: [[14, -0.25], [0, 0.3]], mouth: { w: 17, top: 43, open: 6 + 5 * Math.abs(Math.sin(t * 8)), slide: 0.3, grit: 0, smile: -2 }, hand: [114, -32], wrist: -1.08, back: 1, fingers: { curl: [0.03, 0.05, 1, 1], spread: 0.05, thumb: -0.62, tuck: 0.35, lean: 0 }, elbow: [206, 16], paw: { jog: 0, roll: 0, tap: 1, grip: 0, splay: 0, up: 0 } }),
    rattled: (mt, t) => { const j = Stage.calm ? 0 : Math.exp(-mt * 1.6), w = Math.exp(-mt * 5); return { x: -14 + Math.sin(t * 40) * 2.4 * j, y: -18 - 10 * w, turn: -0.11 + 0.02 * Math.sin(t * 9) * (1 - w), jog: 0, still: 0.4, eye: [1.3, 1.22], iris: 0.46, brow: [[21, -0.5], [23, -0.5]], mouth: { w: 34, top: 44, open: 17 + Math.sin(t * 31) * 3 * j, slide: 0, grit: 1, smile: -11 }, hand: [172 + Math.sin(t * 36) * 2 * j, -188 - 10 * w], wrist: -0.06, fingers: OPEN, elbow: [214, -86], whistle: [track(mt, [[0, 10], [0.16, 58], [0.6, 22]]), track(mt, [[0, 130], [0.16, 34], [0.55, 128]]), 1.6 * w + 0.2], hair: 1, sweat: 1, shoulders: -14, paw: { jog: 0, roll: 0, tap: 0, grip: 0, splay: 1, up: 0 } }; },
    /* got it. the ball stays in the cheek for a third of a second, and the face goes round it */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.32, 0.6, mt), w = mt > 0.34 && !Stage.calm ? Math.sin(t * 30) * Math.exp(-(mt - 0.34) * 3) : 0;
      return { x: 22 + 24 * b * k, y: 2, turn: 0.1 + 0.3 * b * k + w * 0.05, size: 1.02, jog: 0, still: 0.5, lean: 0.05 * b * k, eye: [0, 1.22 + 0.2 * b], iris: 0.42, wince: [1, 0], lead: [0.5, 0.1, 1], brow: [[-6, 0.5], [16 + 10 * b, -0.5]], mouth: { w: 31, top: 38, open: 22 + 6 * b, slide: 2.6 * b * k, grit: 1, smile: -9 }, print: 1, squish: b * k + w * 0.22, hand: [184, -134 - 34 * b * k], wrist: 0.42, fingers: OPEN, elbow: [216, -14], whistle: [30 + 70 * b * k, 96 + 40 * (1 - k), 1.3 * k], hair: 1, sweat: 0.8, shoulders: 6, paw: { jog: 0, roll: 0, tap: 0, grip: 1, splay: 0, up: 0 } };
    },
    /* I got it. I got it. I got it */
    dread: (mt, t) => ({ x: -10, y: -6, turn: -0.05, jog: 0, shuffle: 1, eye: [1.32, 1.3], iris: 0.44, brow: [[22, -0.5], [24, -0.5]], mouth: { w: 13, top: 44, open: 8 + 3 * Math.abs(Math.sin(t * 15)), slide: 0, grit: 0, smile: -4 }, hand: [84, track(mt, [[0, 60], [0.05, 130], [0.09, 120], [0.17, -88, 1], [0.27, -74]])], elbow: [218, 0], wrist: -1.36, fingers: HUG, ball: mt > 0.06 ? 1 : 0, whistle: [-24, 124, -0.4], hair: 0.9, sweat: 1, shoulders: -14, paw: { jog: 0, roll: 1, tap: 0, grip: 0, splay: 0, up: 0 } }),
    /* on your marks */
    windup: (mt, t) => { const k = smooth(0.05, 0.8, mt), j = Stage.calm ? 0 : k; return { x: Math.sin(t * 43) * 1.3 * j, y: 40 + 10 * k, turn: 0.03 + 0.03 * Math.sin(t * 2.3), size: 1.12 + 0.03 * k, jog: 0, eye: [0.7, 0.74], iris: 0.72, ang: 0.8, gloom: 1, brow: [[-4, 0.8], [-4, 0.8]], mouth: { w: 42, top: 34, open: 22, slide: 0, grit: 1, smile: 15 }, hand: [134, -8], elbow: [222, -70], wrist: 0, fingers: OPEN, plant: mt > 0.08 ? 1 : 0, over: mt > 0.08 ? 1 : 0, hair: -0.7, sweat: 0, shoulders: -30 - 4 * k, whistle: [4, 120, 0], paw: { jog: 0, roll: 0, tap: 0, grip: 0.7, splay: 0, up: 0 } }; },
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
  const SHOW = ['snap', 'lap', 'box'], LAST = { snap: 1.5, lap: 3.15, box: 1.45 }, WAIT = 2.8, ROUND = SHOW.reduce((n, k) => n + WAIT + LAST[k], 0);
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
      mouth: { w: lerp(m.w, 41, b), top: lerp(m.top, 41, b), open: lerp(m.open, 17, b), slide: m.slide * (1 - b), grit: lerp(m.grit, 1, b), smile: lerp(m.smile, 4 - 6 * c, b) }, bead: b, sweat: p.sweat * (1 - b) + 0.9 * c, shoulders: p.shoulders - 12 * c, hair: Math.max(p.hair, 0.6 * c),
      hand: F.mix(p.hand, [178 + j, -186], c), elbow: F.mix(p.elbow, [216, -92], c), wrist: lerp(p.wrist, 0.04, c), fingers: F.mix(p.fingers, FIST, c), flex: p.flex * (1 - b), paw: { ...p.paw, jog: p.paw.jog * (1 - b), roll: p.paw.roll * (1 - b), tap: p.paw.tap * (1 - c), grip: Math.max(p.paw.grip, 0.3 * b + 0.8 * c) } };
  }

  function buildDash() {
    seed(80100); D = { pose: mover(BASE, POSE, PART, TEMPO), look: F.gaze(240), nerve: late(7, 1), was: null, turns: 0, still: 0, wave: 0, tipX: late(17, 0.26), tipY: late(19, 0.24), tilt: late(16, 0.3), hangX: late(13, 0.22), hangY: late(17, 0.3), jowl: late(30, 0.3), cloth: late(12, 0.28) };
    D.hair = blot('-78,-44! -118,-74! -96,-82! -138,-128! -97,-104! -130,-184! -78,-112! -92,-230! -44,-118! -38,-256! -4,-116! 24,-266! 42,-117! 80,-242! 80,-111! 128,-194! 101,-103! 144,-130! 104,-80! 122,-72! 78,-42!', { rough: 1, step: 6 });
    D.lit = merge(...['-84,-50! -108,-76! -90,-80 -122,-118! -94,-96 -88,-70!', '-86,-60! -100,-102! -121,-166! -86,-112 -74,-80!', '-66,-70! -76,-112! -88,-206! -60,-130 -46,-84!', '-34,-74! -38,-118! -36,-228! -16,-130 -10,-80!', '6,-76! 2,-118! 23,-236! 30,-130 30,-80!', '44,-76! 46,-118! 76,-214! 66,-122 58,-78!', '70,-70! 82,-110! 120,-172! 92,-104 82,-66!'].map((q) => blot(q, { rough: 0.8 })));      // colour catches the left side of every spike
    D.shine = merge(...['-92,-88,3 -104,-120,8 -118,-166,3|4', '-62,-84,4 -72,-134,11 -86,-204,3|5', '-22,-86,4 -26,-150,12 -36,-228,3|6', '28,-86,4 32,-150,11 24,-236,3|5', '60,-84,4 72,-134,10 78,-212,3|5', '88,-78,3 104,-116,7 121,-170,3|4'].map((s) => { const [p, n] = s.split('|'); return bristles(p, { n: +n, w: 2 }); }), all(['-96,-88,.6 -110,-128,4 -122,-166,.6', '-70,-88,.6 -82,-150,5 -90,-208,.8', '-32,-92,.6 -38,-160,5.6 -38,-234,.8', '8,-92,.6 8,-160,5 20,-240,.8', '48,-90,.6 58,-150,5 75,-216,.8'], brush));      // one gleam on every spike, or they are a wall, and a brush that was nearly dry
    D.head = form('-72,-50 -84,-10 -84,26 -70,58 -42,80 -8,90 26,86 58,68 78,36 84,-4 74,-48 0,-64', { w: [1.6, 4.8], shade: 0.5, rough: 0.5 });
    D.shade = blot('110,-70! 44,-70! 48,6! 74,20! 53,44! 63,60! 22,98! 60,120! 120,80!');
    D.shadeFe = feather('47,-20 49,4! 74,20 54,43! 63,60 24,96', { n: 17, len: [9, 26], w: 6, dir: Math.PI + 0.12, flat: 1 }); D.temple = hatch('-84,-14! -60,-18! -70,22! -84,40!', { a: 0.75, s: 5.4, w: 1.9, fray: 8 });
    D.under = blot('-90,-60! 90,-60! 88,-14! 60,-22 30,-26 0,-28 -40,-26 -74,-18 -90,-8!', { rough: 1 }); D.gloom = blot('-120,-110! 120,-110! 112,8! 88,26 66,10! 40,30 16,14! -8,32 -30,12! -60,30 -84,10! -112,14!', { rough: 1 });
    D.ear = form('0,-24 18,-32 30,-16 26,8 12,24 -2,22', { w: [1.8, 5.2], rough: 0.5 }); D.earLn = brush('5,-14,.8 17,-18,4 19,0,4 8,11,.8');
    D.band = form('-85,-62! -44,-76 0,-80 44,-76 85,-62! 88,-33! 44,-46 0,-50 -44,-46 -88,-33!', { w: [2, 5.4], rough: 0.5 }); D.bandLn = all(['-86,-54,4 -44,-67,6 0,-71,6 44,-67,6 86,-54,4', '-87,-42,3.6 -44,-55,5.4 0,-59,5.4 44,-55,5.4 87,-42,3.6'], brush, { rough: 0.4 });
    D.sheen = merge(brush('-77,-8,.8 -77,12,4.6 -72,33,.8', { rough: 0.4 }), brush('-40,76,.8 -22,82,3.8 0,83,.8', { rough: 0.4 }), brush('-5,8,.8 -7,17,4 -5,25,.8', { rough: 0.3 }));
    D.nose = merge(brush('-12,20,1 -16,30,3.6 -8,37,3.2 2,36,3 11,37,3.2 17,29,3.6 13,20,.8', { rough: 0.3 }), brush('-6,34,.6 -3,31,2.6 0,34,.6', { rough: 0.2 }));
    D.plaster = form('-20,9! 19,4! 21,16! -18,21!', { w: [1.6, 3.8], rough: 0.4 }); D.plasterLn = merge(blot('-7,8.5! 7,6.8! 8,16.4! -6,18!', { rough: 0.3 }), all(['-14,13,2.2 -13,15.6,2.2', '13.4,9.4,2.2 14.4,12,2.2'], brush, { rough: 0.2 }));
    D.freckles = merge(...[[-71, 43, 2.7], [-62, 49, 2.4], [-65, 59, 2.7], [-53, 57, 2.4]].map(([x, y, r]) => blot(`${x - r},${y} ${x},${y - r} ${x + r},${y} ${x},${y + r}`, { step: 1 }))); D.print = merge(...['-78,2,2 -58,20,4 -52,46,3 -60,68,1', '-60,-16,2 -36,8,4 -30,44,3 -40,76,1', '-84,28,2 -56,30,4 -20,22,2', '-76,54,2 -52,54,4 -16,48,1'].map((s) => brush(s, { rough: 0.7 })));
    // body, scene space
    D.torso = form('-26,-132! -29,-98 -46,-80 -76,-71 -92,-62 -98,-46 -94,-20 -92,80! 92,80! 94,-20 98,-46 92,-62 76,-71 46,-80 29,-98 26,-132!', { w: [1.8, 5.2], rough: 0.6 }); D.neckSh = blot('-40,-146! 60,-146! 60,-76! -34,-112!'); D.neckFe = merge(feather('-34,-112 10,-95 44,-82', { n: 9, len: [8, 22], w: 6, dir: 1.95, flat: 1 }), hatch('34,-92! 92,-74! 96,-50! 60,-58!', { a: 2.1, s: 6, w: 2, fray: 9 }));
    D.bones = all(['-88,-62,.6 -58,-64,4.4 -30,-53,1', '88,-62,.6 58,-64,4.4 30,-53,1', '-5,-50,.6 0,-44,3 5,-50,.6'], brush, { rough: 0.5 });
    D.vest = blot('-86,-75! -94,-46 -112,-16 -117,14 -118,80! 118,80! 117,14 112,-16 94,-46 86,-75! 60,-79! 52,-50 30,-31 0,-25 -30,-31 -52,-50 -60,-79!', { rough: 0.8 }); D.vestSh = blot('130,-90! 74,-80! 40,-16! 58,4! 34,90! 130,90!'); D.vestFe = feather('72,-78 40,-16! 58,4 34,88', { n: 15, len: [12, 34], w: 8, dir: Math.PI + 0.2, flat: 1 });
    D.vestLn = brush('-61,-78,3 -52,-46,5 -30,-26,5.4 0,-20,5.6 30,-26,5.4 52,-46,5 61,-78,3', { rough: 0.4 }); D.strap = blot('-87,-76! -95,-46 -113,-14! -84,-8! -78,-22 -66,-50 -61,-79!', { rough: 0.6 }); D.strapLn = brush('-87,-75,3 -95,-46,4.6 -113,-14,.8'); D.sideLn = brush('-87,-75,3 -95,-46,4.6 -113,-14,4 -117,14,4 -118,60,4');
    D.whistle = form('-30,-4 -26,-20 -8,-28 6,-22! 42,-24! 42,-6! 14,-4! 14,6 4,20 -14,22 -28,12', { w: [2.2, 5.8], rough: 0.5 }); D.whistleLn = merge(blot('6,-22! 20,-22.6! 14,-10! 4,-12!', { rough: 0.3 }), brush('-26,6,1 -14,18,4.4 4,12,1', { rough: 0.4 }));
    // the hand that lies on your page
    seed(80700); D.paw = { x: [-47, -20, 7, 33], w: [24.5, 26.5, 26.5, 23.5], root: [-27, -32, -32, -26], tip: [25, 32, 32, 26], thumb: [[-4, -36, 30], [46, -28, 28], [66, -8, 24], [64, 24, 20]], w0: [1.8, 5.2], dip: 9, edge: 5, back: form('-60,-2 -67,-24 -65,-46 -55,-62 -36,-69 -12,-68 12,-61 30,-49 42,-32 45,-14 42,-2 -10,2', { w: [2, 5.4], shade: 1.1, rough: 0.5 }), dark: blot('70,-76! 10,-76! 28,-56 38,-40 40,-22! 46,10! 70,10!', { rough: 0.5 }) };
    D.soon = [D.lit, D.vestSh, D.vestFe];
    // and a fist with the thumb where it belongs
    D.fist = form('-19,8 -25,-8 -27,-30! -26,-47 -18,-54 -12,-52! -7,-58 2,-59 7,-54! 13,-57 21,-54 24,-47! 29,-45 31,-34 28,-14 19,8!', { w: [1.9, 5.2], rough: 0.4 }); D.fistSh = blot('40,-28! 30,-27 25,-17 12,-12 -2,-9! 10,-3 14,14! 40,14!', { rough: 0.6 });      // below the four fingers: in the dark one that is black is one that is missing
    D.fistLn = all(['-12,-52,1 -13.5,-40,3.6 -12,-27,.8', '7,-54,1 5.5,-42,3.8 6,-28,.8', '24,-47,1 21,-38,3.4 21,-27,.8'], brush, { rough: 0.3 });
  }

  /* wide awake since four. the lids have resigned */
  function peeper(g, x, y, r, f, e, glow) {
    const pen = INK; g.save(); g.translate(x, y); g.scale(f, 1);
    if (e.wince > 0.5) { line(g, [[-26, -15, 1.4], [-4, -3, 8], [20, 2, 9, 1], [-2, 6, 7], [-26, 15, 1.4]], pen); g.restore(); return; }
    if (e.open < 0.07) { const d = e.sleep > 0.4 ? 1 : -1; line(g, [[-24, -2 * d, 1.2], [-10, 7 * d, 6.6], [10, 7 * d, 6.6], [24, -2 * d, 1.2]], pen); g.restore(); return; }
    const h = r * clamp(e.open, 0.12, 1.35); dot(g, 0, 0, r + 4.2, h + 4.2, INK); dot(g, 0, 0, r, h, glow || PAPER);
    g.save(); g.beginPath(); g.ellipse(0, 0, r + 1.6, h + 1.6, 0, 0, TAU); g.clip(); const q = 8.6 * e.iris, ix = e.look.x * r * 0.56 * f, iy = e.look.y * h * 0.54; dot(g, ix, iy, q, q, INK); if (q > 5) dot(g, ix - 2.6 * f, iy - 3, 2.2, 2.4, PAPER);
    if (e.ang > 0.05) { g.beginPath(); g.moveTo(-r - 6, -h - 8); g.lineTo(r + 6, -h - 8); g.lineTo(r + 6, -h * 0.05 + 7 * e.ang); g.lineTo(-r - 6, -h * 0.62 - 7 * e.ang); g.fillStyle = INK; g.fill(); } g.restore();
    for (const [d, a, b, w] of [[9.5, 2.95, 1.25, 4], [17, 2.7, 1.75, 3.6]]) line(g, [0, 1, 2, 3, 4].map((i) => { const u = lerp(a, b, i / 4); return [Math.cos(u) * (r + d), Math.sin(u) * (h + d), i % 4 ? w : 0.8]; }), INK);      // a bag, and the bag has a bag. On the outer side, where the grin does not reach
    g.restore();
  }
  /* a grin with too many corners and a gap. chew slides the lower jaw. every tooth is somebody: its own width, its own lean, round at the end. fold: which cheek has room for a fold */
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
    g.restore();
    if (k > 2) for (const d of [0, 1]) if (o.fold[d]) line(g, [[(d ? 1 : -1) * (w + 4), top - k - 11, 0.6], [(d ? 1 : -1) * (w + 10), top - k - 1, 4.4], [(d ? 1 : -1) * (w + 6), top - k + 10, 0.6]], ink);
    line(g, [[-w * 0.36 + sx, y1 + 9, 0.4], [sx, y1 + 12, 3], [w * 0.36 + sx, y1 + 9, 0.4]], ink);
  }
  /* mwah */
  function pucker(g, y, k) { const r = 7 + 5 * k; for (const [e, c] of [[4, INK], [0, tint(PAPER, SKIN)]]) { g.beginPath(); g.moveTo(-r * 0.75 - e, y); g.bezierCurveTo(-r * 0.9 - e, y - r * 1.05 - e, -r * 0.1, y - r * 1.2 - e, 0, y - r * 0.72 - e); g.bezierCurveTo(r * 0.1, y - r * 1.2 - e, r * 0.9 + e, y - r * 1.05 - e, r * 0.75 + e, y); g.bezierCurveTo(r * 0.8 + e, y + r * 1.25 + e, -r * 0.8 - e, y + r * 1.25 + e, -r * 0.75 - e, y); g.fillStyle = c; g.fill(); } line(g, [[-r * 0.7, y - 0.5, 1], [-r * 0.2, y + 1.6, 3.2], [r * 0.2, y - 0.6, 3.2], [r * 0.7, y + 0.6, 1]], INK); if (k > 0.6) for (const d of [-1, 0, 1]) line(g, [[Math.sin(d * 0.7) * 26, y + Math.cos(d * 0.7) * 26, 0.5], [Math.sin(d * 0.7) * 34, y + Math.cos(d * 0.7) * 34, 4], [Math.sin(d * 0.7) * 44, y + Math.cos(d * 0.7) * 44, 0.4]], INK); }
  const STEP = 9.2;                                                    // footfalls: everything on them moves to this

  /* where his shoulders are in this frame. The arms ask, and the body asks */
  function frame(t, s) {
    if (D.at === t && D.f && D.f.mood === s.mood && D.f.mt === s.moodT) return D.f; const p = narrow(stance(t, s), 'hand', 'elbow', 0.8), jog = Math.max(0, p.jog) * (s.calm ? 0.35 : 1), st = t * STEP, hop = Math.abs(Math.sin(st)), sw = Math.sin(st), blow = s.hurt * s.hurt, jig = s.calm ? 0 : 1;
    D.at = t; D.still = p.still; D.gone = Math.abs(p.away) > 700;
    return (D.f = { mood: s.mood, mt: s.moodT, p, jog, st, hop, sw, blow, jig, land: Math.pow(1 - hop, 3) * jog, bx: sw * 6 * jog, by: -hop * 13 * jog + p.shoulders, dx: p.away + noise1(t * 40, 6) * 10 * blow * jig, dy: p.sink - 6 * blow, up: clamp(Math.max(s.lift || 0, p.paw.up)) });
  }
  function student(g, t, s) {
    if (D.soon.length && s.mood === 'idle') { const q = D.soon.pop(); void (q.p, q.v); }      // what only colour needs, one a frame, before there is any
    const f = frame(t, s); if (D.gone) { dust(g, D.pose.since - 0.3); return; } twice(g, s, () => kid(g, t, s, f, full ? TAN : KID));
  }
  function kid(g, t, s, f, skin) {
    const { p, jog, st, hop, sw, blow, jig, land, bx, by } = f, fill = skin.fill, lit = clamp((s.morph || 0) * 6), away = p.away, close = p.close, bodyIn = p.lean + bx * 0.003;
    g.save(); g.translate(f.dx, f.dy); if (away) g.transform(1, 0, away > 0 ? -0.32 : 0.42, 1, 0, 0);
    // ---- body
    g.save(); g.translate(bx, by); g.translate(0, 80); g.rotate(bodyIn); g.translate(0, -80);
    D.torso.draw(g, fill, INK); D.torso.within(g, () => { D.neckSh.fill(g, INK); D.neckFe.fill(g, INK); }); if (s.mood !== 'think') D.bones.fill(g, INK);
    const cl = D.cloth(t, by) - by, vest = (x, y, o) => { const k = clamp((y + 74) / 90); o[0] = x; o[1] = y + clamp(cl, -14, 14) * 0.5 * k; };
    wash(INK, C.deep, (c) => D.vest.fill(g, c, vest)); if (full) { g.save(); D.vest.clip(g, vest); D.vestSh.fill(g, INK); D.vestFe.fill(g, INK); g.restore(); } D.vestLn.fill(g, PAPER, vest);
    g.restore();
    if (f.up >= 0.5 || away) wing(g, t, f, skin, f.up); else stay(g, f, () => wing(g, t, f, skin, f.up, 0, 1)); if (p.plant > 0.5 && p.over > 0.5) wing(g, t, f, skin, 0, 1, away ? 0 : 1);       // as long as he is not back in the picture, no hand is drawn on the page: then the arm brings its own

    // ---- head
    const hx = p.x + sw * 10 * jog + close * -6 + (p.shuffle ? Math.sin(t * 15) * 13 * p.shuffle * jig : 0), hy = -196 + p.y - hop * 17 * jog + close * 10 - (s.beat || 0) * 3, size = 1.12 * p.size * (1 - blow * 0.05) * (1 + close * 0.2), turn = p.turn * (1 - lit) + sw * 0.055 * jog - close * 0.02;
    // the whistle on its cord, always a beat behind
    const w0 = p.whistle, tx = hx + w0[0], ty = hy + w0[1] * 1.1 + 13, wx = D.hangX(t, tx), wy = D.hangY(t, ty) + clamp(-hop, -1, 0) * 0, wa = w0[2] + clamp((tx - wx) * 0.022, -0.8, 0.8);
    if (p.blow < 0.5) { for (const d of [-1, 1]) line(g, [[d * 32 + bx, -94 + by, 3], [lerp(d * 32 + bx, wx, 0.6), lerp(-94 + by, wy, 0.86), 3.4], [wx - 6 + d * 2, wy - 14, 2.8]], INK); pipe(g, t, wx, wy, wa, 1, 0); }
    else for (const d of [-1, 1]) line(g, [[d * 32 + bx, -94 + by, 3], [d * 22 + hx * 0.5, -104 + by, 3.4], [hx + d * 5, hy + 64, 2.8]], INK);
    const lagX = clamp(hx - D.tipX(t, hx) + clamp(away / 760, -1, 1) * 70, -90, 90), lagY = clamp(hy - D.tipY(t, hy), -46, 46), lagT = clamp(turn - D.tilt(t, turn), -0.5, 0.5);
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size * (1 + 0.03 * land), size * (1 - 0.045 * land)); if (p.squish) { const q = p.squish; g.translate(20 * q, 10 * q); g.transform(1 - 0.24 * q, 0.1 * q, -0.16 * q, 1 + 0.12 * q, 0, 0); }
    const hr = p.hair + lit * 0.8, wh = (x, y, o) => { const d = clamp((-y - 60) / 190), tall = hr < 0 ? 1 + hr * 0.42 * d : 1 + hr * 0.12 * d; o[0] = x * (1 + (hr < 0 ? -hr * 0.16 : hr * 0.1) * d) - (lagX * 1.5 + lagT * 120 - (hr < 0 ? 46 * hr : 0)) * d * d + (hr > 0.4 ? Math.sin(t * 38 + x * 0.05) * 2.4 * d * jig * (1 - p.still) : 0); o[1] = -60 + (y + 60) * tall - lagY * 1.1 * d; };
    wash(INK, C.deep, (c) => { D.hair.fill(g, INK, wh); if (c === INK) D.shine.fill(g, PAPER, wh); else D.lit.fill(g, c, wh); });
    for (const d of [-1, 1]) at(g, d * 80, 4 - hop * 3 * jog, d * (0.05 + clamp(lagY * 0.012, -0.3, 0.3)), d, () => { D.ear.draw(g, fill, INK); D.earLn.fill(g, INK); }, 1);
    const chew = s.mood === 'idle' || s.mood === 'think' ? Math.sin(t * 7.1) * (1 - p.still) : 0, m = { ...p.mouth }; m.open += Math.abs(chew) * 5 * m.slide + s.talk * 20 * Math.abs(Math.sin(t * 13)) + close * 6; m.smile += close * 5; m.w += close * 6; m.grit = lerp(m.grit, 1, clamp(close));
    const drop = Math.max(0, m.open - 20) * 0.7, puff = p.puff * (1 + 0.08 * Math.sin(t * 40) * (p.blow > 0.5 ? 1 : 0)), flab = clamp(D.jowl(t, hy) - hy, -9, 9), jaw = (x, y, o) => { const k = smooth(30, 84, y), c = Math.exp(-Math.pow((y - 40) / 30, 2)) * puff; o[0] = x + chew * 5 * m.slide * k + Math.sign(x) * 26 * c * clamp(Math.abs(x) / 50); o[1] = y + drop * k + flab * k * 0.8; };
    D.head.draw(g, fill, INK, jaw); D.head.within(g, () => { if (full) D.sheen.fill(g, SHEEN, jaw); D.under.fill(g, INK); D.shade.fill(g, INK, jaw); D.shadeFe.fill(g, INK, jaw); D.temple.fill(g, INK); D.freckles.fill(g, INK); if (p.print > 0.05) D.print.fill(g, INK, jaw); const k = Math.max(p.gloom, lit); if (k > 0.02) at(g, 0, (k - 1) * 90 - 36, 0, 1, () => D.gloom.fill(g, INK));       // it stops at the brows: his face stays his face
      }, jaw);
    if (puff > 0.2) for (const d of [-1, 1]) line(g, [[d * (70 + 9 * puff), 14, 0.6], [d * (76 + 20 * puff), 30, 4], [d * (72 + 16 * puff), 54, 0.6]], INK);
    const see = D.look(s, t, hx, hy), lk = { x: lerp(see.x, p.lead[0], p.lead[2]) * (1 - lit), y: lerp(see.y, p.lead[1], p.lead[2]) * (1 - lit) }, shake = jig * (1 - close) * (1 - p.still) * 0.09, tw = p.still < 0.3 && p.jog > 0.3 && (t % 2.3) < 0.24 ? 0.55 + 0.45 * Math.cos((t % 2.3) * 78) : 1, dark = p.gloom > 0.5 || lit > 0.5, glow = lit > 0.3 ? (s.glow || PAPER) : null, shut = (blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' && s.mood !== 'crossed') || (D.pose.since < 0.12 && D.pose.since > 0.02 && BLINKS[D.pose.mood]) ? 1 : 0;
    const brows = (over) => { for (const [i, x, d] of [[0, -38, 1], [1, 38, -1]]) { const b = p.brow[i], wide = p.eye[i] + close * 0.12, hard = dark || p.ang > 0.05, y = -30 - b[0] * 0.5 - close * 4 + (dark ? 4 : 0), up = hard ? 0 : smooth(1.02, 1.18, wide); if (hard !== over || p.wince[i] > 0.5 || up > 0.95) continue; at(g, x, hard ? y : Math.max(-37, Math.min(y, -10 - 25 * wide)) - 13 * up, b[1] * d, 1, () => line(g, [[-21, 4, 0.8], [-5, -3, 8.4], [21, 2, 0.8]], PAPER)); } };      // frightened, they go up under the band
    brows(false); for (const [i, x, y, r, d] of [[0, -36, -1, 23.5, 1], [1, 35, -3, 21, -1]]) peeper(g, x, y, r, d, { open: lerp(p.eye[i] * (1 - shut) * (i ? tw : 1) + close * 0.12, 1.1, lit), iris: p.iris * (1 - lit * 0.6), ang: p.ang * (1 - lit), wince: p.wince[i] * (1 - lit), sleep: p.sleep, look: { x: lerp(lk.x + shake * F.hash(Math.floor(t * 13) + i), d * 0.96, p.cross), y: lerp(lk.y + shake * F.hash(Math.floor(t * 11) + i * 5), 0.02, p.cross) } }, glow);
    brows(true);
    D.nose.fill(g, INK); D.plaster.draw(g, PAPER, INK); D.plasterLn.fill(g, INK);
    if (p.kiss > 0.5) pucker(g, m.top + 8, p.kiss * 2 - 1); else chomp(g, m, chew, { ink: INK, teeth: PAPER, tongue: tint(null, C.hot), fold: [p.eye[0] < 0.07, p.eye[1] < 0.07] });
    if (p.sleep > 0.5) { const u = 0.5 + 0.5 * Math.sin(t * 2.2); dot(g, 30, 46, 13 * u + 3.4, 13 * u + 3.4, INK); dot(g, 30, 46, 13 * u, 13 * u, PAPER); }
    const pull = p.band, bw = pull ? (x, y, o) => { const k = Math.exp(-Math.pow((x - 56) / 30, 2)) * pull; o[0] = x + 46 * k; o[1] = y + (y > -56 ? 34 : 17) * k; } : null;
    D.band.draw(g, PAPER, INK, bw); D.band.within(g, () => wash(INK, C.deep, (c) => D.bandLn.fill(g, c, bw)), bw);
    if (D.pose.mood === 'snap' && D.pose.since > 0.8 && D.pose.since < 0.95) for (let i = 0; i < 5; i++) { const a = -1.5 + i * 0.42; line(g, [[56 + Math.cos(a) * 40, -54 + Math.sin(a) * 40, 0.6], [56 + Math.cos(a) * 54, -54 + Math.sin(a) * 54, 6], [56 + Math.cos(a) * 72, -54 + Math.sin(a) * 72, 0.5]], INK); }
    const toot = () => pipe(g, t, w0[0], w0[1] - 6, Math.sin(t * 50) * 0.05 * (p.puff > 0.5 ? 1 : 0), 1.05, p.puff > 0.5 ? 1 : 0), hooked = p.blow > 0.5 && Math.hypot(p.hand[0] - 98, p.hand[1] + 108) < 46; if (p.blow > 0.5) toot();
    if ((p.bead || 0) > 0.1) { const u = (t * 0.42) % 1, r = 8.6 * p.bead * Math.min(1, u * 5), y = -30 + 108 * inCubic(clamp((u - 0.22) / 0.7)); tear(g, -76 - 7 * Math.sin(clamp(u) * 2.6), y, r * (u > 0.94 ? (1 - u) * 16 : 1), Math.PI / 2, PAPER, INK); }      // one drop, and it takes its time
    sweat(g, t, p.sweat * (1 - close), PAPER, INK, 88, -40);
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-36, -1, 26], [35, -3, 23]], mouth: [chew * 5 * m.slide, m.top, Math.max(24, m.w * 0.86)], chin: [0, 92 + drop], brow: [0, -50, 48], top: [0, -80, 72, 60] });
    g.restore();
    D.hx = hx; D.hy = hy;
    if (s.mood === 'hurt' && s.moodT < 1) { const u = Math.max(0, s.moodT - 0.34), q = p.squish; rubber(g, hx - 104 + 14 * q - 420 * u, hy + 24 - 420 * u + 900 * u * u, 58, 0.4 - u * 14, tint(INKBALL, BALLS[0]), { squash: 0.75 * q, dir: 0.1 }); if (!u) for (let i = 0; i < 7; i++) { const a = 1.9 + i * 0.4; streak(g, [[hx - 100 + Math.cos(a) * 74, hy + 24 + Math.sin(a) * 78, 0.8], [hx - 100 + Math.cos(a) * 92, hy + 24 + Math.sin(a) * 96, 8], [hx - 100 + Math.cos(a) * 112, hy + 24 + Math.sin(a) * 118, 0.6]]); } const o = s.moodT; at(g, hx + 60 + 170 * o, hy + 40 - 210 * o + 420 * o * o, o * 15, 1.5, () => { g.fillStyle = INK; g.fillRect(-9.4, -11.4, 18.8, 22.8); g.fillStyle = PAPER; g.fillRect(-6, -8, 12, 16); }); }
    if (s.mood === 'hurt' && D.pose.from === 'dread' && s.moodT < 0.7) { const u = s.moodT; at(g, 160 + 190 * u, -110 - 420 * u + 900 * u * u, 7 * u, 1.1, () => wash(INKBALL, BALLS[0], (c) => rubber(g, 0, 0, 62, 0.5, c, { edge: 10 }))); }
    if (hooked) { const c = Math.cos(turn), d = Math.sin(turn), u = (w0[0] + 40) * size, v = (w0[1] - 14) * size; blows(g, t, f, skin, hx + u * c - v * d + p.hand[0] - 98, hy + u * d + v * c + p.hand[1] + 108, -0.42, () => { g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size); toot(); g.restore(); }); }
    else if (p.over < 0.5) arm(g, t, f, skin);
    if (s.mood === 'think') throb(g, t, p, s.moodT);
    if (s.mood !== 'hurt' && s.mood !== 'dread' && D.pose.from === 'dread' && s.moodT < 0.42) { const u = s.moodT; at(g, 148 + 26 * u, -98 - 90 * u + 1900 * u * u, 1.6 * u, 1.03, () => wash(INKBALL, BALLS[0], (c) => rubber(g, 0, 0, 62, 0.5, c, { edge: 10 }))); }      // false alarm: it falls off the hand
    if (p.blow > 0.5 && p.puff > 0.5) for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const b = -0.62 + i * 0.23, r0 = 122 + (i % 2) * 12 + 5 * F.hash(i + d + Math.floor(t * 14) * 7), c = Math.cos(b) * d, q = Math.sin(b); streak(g, [[hx + c * r0, hy + 40 + q * r0, 0.8], [hx + c * (r0 + 16), hy + 40 + q * (r0 + 16), 11], [hx + c * (r0 + 52), hy + 40 + q * (r0 + 52), 0.8]]); }
    if (away) for (let i = 0; i < 7; i++) { const y = -300 + i * 46, d = Math.sign(away); streak(g, [[-d * 90, y, 0.6], [-d * (200 + 60 * F.hash(i)), y + 4, 9], [-d * (420 + 90 * F.hash(i * 3)), y, 0.6]]); }
    g.restore();
  }
  /* a line that means speed, or noise: black, with a light in it, so that it is there in front of the lamp and in the dark */
  const streak = (g, q) => { line(g, q.map(([x, y, w]) => [x, y, w + 4]), INK); line(g, q.map(([x, y, w]) => [x, y, w * 0.8]), full ? C.pale : PAPER); };
  const BLINKS = { idle: 1, smug: 1, think: 1, windup: 1, box: 1, cheer: 1 };       // a turn of the head begins with the lids
  /* what is left of him */
  function dust(g, u) { for (let i = 0; i < 7; i++) { const v = clamp((u - 0.04 * (i % 3)) / 0.62), x = -96 + i * 30 - v * (30 + 14 * (i % 3)), r = (15 + 9 * (i % 3)) * Math.sin(Math.sqrt(v) * Math.PI); if (r > 1) { dot(g, x, -12 - v * 34, r + 3.6, r * 0.84 + 3.6, INK); dot(g, x - 2, -14 - v * 34, r, r * 0.84, PAPER); } } }
  /* a drop, with a line round it that can be seen */
  const tear = (g, x, y, r, dir, fill, ink) => { F.drop(g, x, y, r + 1.4, dir, ink, ink); F.drop(g, x, y, r, dir, fill, ink); };
  function sweat(g, t, k, fill, ink, x, y) { if (k < 0.15) return; for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, u = (t * 1.7 + i * 0.37) % 1, a = -0.8 - i * 0.18; tear(g, s * (x + u * 80), y - 12 * i + Math.sin(a) * u * 66 + u * u * 110, (7.5 - i * 0.6) * k * (1 - u * 0.5), s > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, fill, ink); } }
  /* the kid's whistle. on 1 = being blown */
  function pipe(g, t, x, y, a, k, on) { at(g, x, y, a, k, () => { wash(PAPER, C.accent, (c) => D.whistle.draw(g, c, INK)); D.whistleLn.fill(g, INK); const q = on ? t * 40 : t * 3; dot(g, -9 + Math.cos(q) * 5 * on, -2 + Math.sin(q) * 5 * on, 6.4, 6.4, INK); }); }
  function wrap(g, x, y, a, w, fill, stripe, ink) { at(g, x, y, a, 1, () => { for (const [e, c] of [[3.6, ink], [0, fill]]) { g.beginPath(); g.moveTo(-w - e, -10 - e); g.quadraticCurveTo(0, -16 - e, w + e, -10 - e); g.lineTo(w + 1 + e, 14 + e); g.quadraticCurveTo(0, 8 + e, -w - 1 - e, 14 + e); g.closePath(); g.fillStyle = c; g.fill(); } g.clip(); for (const y of [-5, 4]) line(g, [[-w - 5, y + 1.6, 4], [0, y - 4, 4], [w + 5, y + 1.6, 4]], stripe); }); }
  /* 171. 176. 181. it only ever goes up */
  /* what the two fingers on his neck feel: three short lines at their tips, and they jump much too fast. (Nothing else is drawn there meanwhile, not even his collarbones) */
  function throb(g, t, p, u) { const b = Stage.calm ? 0.5 : Math.exp(-((u * 3.6) % 1) * 3.4), k = outBack(clamp((u - 0.3) / 0.12)); if (k <= 0) return; const c = Math.cos(p.wrist), d = Math.sin(p.wrist), x = p.hand[0] + 118 * d + 12 * c, y = p.hand[1] - 118 * c + 12 * d; for (const [e, z] of [[7, PAPER], [0, INK]]) for (const a of [1.78, 2.4, 3.02]) { const r = 13 + 5 * b, l = (13 + 15 * b) * k, q = Math.cos(a), v = Math.sin(a); line(g, [[x + q * (r - e * 0.4), y + v * (r - e * 0.4), 2.6 + e], [x + q * (r + l + e * 0.4), y + v * (r + l + e * 0.4), 7.4 + e]], z); } }

  /* the arm that acts: shoulder, elbow, hand. It pumps while he runs */
  function arm(g, t, f, skin, what) {
    const { p, jog, st, bx, by } = f, near = clamp(p.reach, -0.3, 1), a = Math.sin(st - 0.2) * jog, b = Math.sin(st - 0.42) * jog, c = Math.sin(st - 0.8) * jog;
    if (p.plant > 0.5) { wing(g, t, f, skin, 0, 1, what); return; }
    const S = [94 + bx, -48 + by], E = [p.elbow[0] - a * 7, p.elbow[1] + a * 15 + by * 0.4], x = p.hand[0] + b * 7 + bx * 0.5, y = p.hand[1] - b * 44 + by * 0.3, w = p.wrist + c * 0.16, k = 1 + 0.75 * near, dx = Math.sin(w), dy = -Math.cos(w), W = [x - dx * 12, y - dy * 12];
    const fat = p.flex > 0.02 ? 1 : 0, mid = [lerp(S[0], E[0], 0.5), lerp(S[1], E[1], 0.5) + 2], up = [E[0] - S[0], E[1] - S[1]], L = Math.hypot(up[0], up[1]) || 1, nx = up[1] / L, ny = -up[0] / L;
    if (p.ball > 0.5) wash(INKBALL, BALLS[0], (c) => rubber(g, x - 40, y - 30, 70, 0.5 + 0.05 * Math.sin(t * 15), c, { edge: 11 }));       // his arm goes round it
    limb(g, [[S[0], S[1], 39], [mid[0], mid[1], 36], [E[0], E[1], 32]], [[E[0], E[1], 32], [lerp(E[0], W[0], 0.4) + 3, lerp(E[1], W[1], 0.4) + 2, 36 * (1 + 0.2 * near)], [W[0], W[1], 27 * (1 + 0.5 * near)]], skin.fill, INK, { sleeve: () => strap(g, f, 1), under: dusky });
    if (fat) { const q = p.flex, bump = 9 * q, X = mid[0] + nx * (15 + bump * 0.4), Y = mid[1] + ny * (15 + bump * 0.4); dot(g, X, Y, 14 + bump * 0.6, 7 + bump, INK, Math.atan2(up[1], up[0])); dot(g, X - nx * 3.4, Y - ny * 3.4, 12.4 + bump * 0.6, 6 + bump, skin.fill, Math.atan2(up[1], up[0])); }      // look closer
    if (p.ball > 0.5) hug(g, skin, x, y, w, x - 40, y - 30, 70); cuff(g, E, W, w, 17.5 * (1 + 0.5 * near)); if (p.ball > 0.5) return;
    at(g, x, y, w, k, () => { if (p.back > 0.5) g.scale(-1, 1); fingers(g, p.fingers, skin, false, { back: p.back > 0.5 }); }, k);      // on his own neck we see the back of it: the thumb on top, and the two that are folded go away from us
  }
  /* something thin between the tips of his left thumb and first finger, at 0,0, and we see the BACK of that hand: the thumb is behind the thing, only its tip looks out, and the other three fingers are folded away from us.
     (With the thumb in front and the three folded behind, as hold.pinch has it, it was a right hand on a left arm.) Asked like hold.pinch */
  function nip(g, S, o, thing) {
    const D1 = F.hold.digit, k = o.slim || 1, w = o.wrist, q = { bare: 1, root: 13 }, K = 0.86, P = (l) => l.map(([x, y, z]) => [x * K, y * K, z * K * k]);
    if (o.part !== 'front') D1(g, P([[40, 40, 24], [18, 26, 22], [-3, 6, 19]]), S, { bare: 1, root: 0 });
    if (thing) thing(g); if (o.part === 'behind') return;
    tube(g, [[w[0], w[1], 34 * k], [lerp(w[0], 34, 0.5), lerp(w[1], 32, 0.5), 46 * k], [33, 27, 57 * k]], S.fill, { w: [1.3, 4.2], ink: S.ink });
    for (const f of [[[24, 58, 21], [8, 49, 21], [-2, 41, 18.5]], [[34, 45, 23], [14, 34, 23], [3, 25, 20.5]], [[44, 31, 24], [24, 17, 24], [13, 8, 21]]]) D1(g, P(f), S, q);
    D1(g, P([[52, 16, 24], [36, -10, 23], [20, -17, 21], [4, -6, 17]]), S, { root: 13 });
    for (const [a, b, c] of [[[44, 12], [51, 14], [55, 21]], [[35, 27], [41, 29], [44, 35]], [[24, 41], [30, 42], [33, 48]]]) line(g, [[a[0] * K, a[1] * K, 0.8], [b[0] * K, b[1] * K, 3.2], [c[0] * K, c[1] * K, 0.8]], S.ink);
  }
  /* he blows, and the whistle is between his thumb and his finger. x, y: where that is. The arm comes from his elbow */
  function blows(g, t, f, skin, x, y, a, again) {
    const { p, bx, by } = f, S = [94 + bx, -48 + by], E = [p.elbow[0], p.elbow[1] + by * 0.4], w = [48, 78], z = 0.94, c = Math.cos(a) * z, d = Math.sin(a) * z, W = [x + c * w[0] - d * w[1], y + d * w[0] + c * w[1]], o = { wrist: w, part: 'behind' };
    limb(g, [[S[0], S[1], 39], [lerp(S[0], E[0], 0.5), lerp(S[1], E[1], 0.5) + 2, 36], [E[0], E[1], 32]], [[E[0], E[1], 32], [lerp(E[0], W[0], 0.4) + 3, lerp(E[1], W[1], 0.4) + 2, 36], [W[0], W[1], 28]], skin.fill, INK, { sleeve: () => strap(g, f, 1), under: dusky });
    at(g, x, y, a, z, () => nip(g, skin, o)); again(); at(g, x, y, a, z, () => { o.part = 'front'; nip(g, skin, o); });
    band(g, W[0], W[1], Math.atan2(W[1] - E[1], W[0] - E[0]) + Math.PI / 2, 17.5);
  }
  /* his left hand on the ball, seen from behind: it is as round as the ball is, so every finger bends with it and the tips go over the edge. cx, cy, R: the ball */
  const HUGS = [[17, -48, 0.3, 56, 17.6], [5, -55, 0.06, 64, 18], [-9, -52, -0.16, 60, 17], [-20, -43, -0.4, 48, 14.6]];
  function hug(g, skin, x, y, w, cx, cy, R) {
    const c = Math.cos(w), d = Math.sin(w), o = { w: [1.8, 5.2], ink: skin.ink, shade: 0.8, blunt: 1.15 }, on = (a, b, z) => { const X = x + c * a - d * b - cx, Y = y + d * a + c * b - cy, r = Math.hypot(X, Y) || 1, v = lerp(1, (R + 7) * Math.sin(Math.min(r / R, 1.5)) / r, smooth(-20, -50, b)); return [cx + X * v, cy + Y * v, z]; };
    tube(g, [on(12, -8, 22), on(29, -30, 20), on(38, -54, 18), on(38, -72, 14)], skin.fill, o);
    for (let i = 3; i >= 0; i--) { const [a, b, q, l, z] = HUGS[i], u = Math.sin(q), v = -Math.cos(q); tube(g, [on(a, b, z), on(a + u * l * 0.4, b + v * l * 0.4, z * 1.03), on(a + u * l * 0.75, b + v * l * 0.75, z * 0.98), on(a + u * l, b + v * l, z * 0.86)], skin.fill, o); }
    tube(g, [on(0, 14, 30), on(1, -16, 44), on(-1, -40, 56)], skin.fill, { ...o, blunt: 0.7 });
    for (let i = 0; i < 3; i++) { const a = HUGS[i], b = HUGS[i + 1], X = (a[0] + b[0]) / 2, Y = (a[1] + b[1]) / 2; line(g, [on(X * 1.12, Y - 13, 2), on(X * 1.04, Y - 4, 3.2), on(X * 0.9, Y + 8, 0.6)], skin.ink); }       // where two of them part
  }
  /* the vest goes over the shoulder, so the arm comes out from under it. side 0 his right, 1 his left, -1 his left while everything is drawn mirrored */
  function strap(g, f, side) { g.save(); if (side < 0) g.scale(-1, 1); g.translate(f.bx, f.by + 80); g.rotate(f.p.lean + f.bx * 0.003); g.translate(0, -80); if (side) { g.scale(-1, 1); D.strap.fill(g, INK); } else wash(INK, C.deep, (c) => D.strap.fill(g, c)); (side > 0 ? D.sideLn : D.strapLn).fill(g, PAPER); g.restore(); }
  /* any hand, and as soon as it is shut a fist of its own: four fingers and a thumb across them */
  function fingers(g, q, skin, lit, o = {}) {
    const ink = skin.ink; if (Math.min(...q.curl) < 0.93 || q.thumb < 0.5 || o.prop) return F.hand(g, q, skin, { long: o.long || 1.04, slim: o.slim || 0.94, shade: lit, back: o.back, away: o.back, under: o.back, prop: o.prop });
    if (o.fat) g.scale(o.fat, o.fat); D.fist.draw(g, skin.fill, ink); D.fist.within(g, () => { D.fistSh.fill(g, ink); }); D.fistLn.fill(g, ink); tube(g, [[-13, 6, 17], [-9, -17, 18], [12, -23, 15]], skin.fill, { w: [1.8, 5], ink, blunt: 1.15, shade: 1, root: 20 });
  }
  /* the sweatband sits on his forearm, so it lies the way the forearm does and only gives a little towards the hand. Turned like the hand it stood beside the arm as soon as the wrist was bent */
  function cuff(g, E, W, w, z) { const l = Math.hypot(W[0] - E[0], W[1] - E[1]) || 1, u = (W[0] - E[0]) / l, v = (W[1] - E[1]) / l; let d = Math.atan2(u, -v) - w; d = Math.atan2(Math.sin(d), Math.cos(d)); band(g, W[0] - u * 10, W[1] - v * 10, w + d * 0.75, z); }
  const band = (g, x, y, a, w) => wash(INK, C.deep, (c) => wrap(g, x, y, a, w, PAPER, c, INK));

  /* the arm that is on your page: shoulder, an elbow that sticks out, and a hand that was told to lie still. gone 0..1 it is taken away: up, and down
     behind the desk. side 1: the other arm does the same, on the other corner. what 1: the arm, it belongs to the body and his head comes over it. 2: the hand, that one lies on
     your page. 0: both */
  function drums(t, p, st, off) {                                      // how far each finger is off the paper: running on two of them, or all four in a row, or one that wants to know when it is his turn
    const w = p.paw, q = w.jog * (Stage.calm ? 0.5 : 1), run = [0.14 * Math.abs(Math.sin(st)), 0.1 * Math.abs(Math.cos(st)), Math.max(0, -Math.sin(st)), Math.max(0, Math.sin(st))], R = (t * 2.5) % 1, T = (t * 3.4) % 1;
    return [0, 1, 2, 3].map((i) => { const r = (R - i * 0.13 + 1) % 1; return clamp(q * run[i] + w.roll * (r < 0.42 ? Math.sin(r / 0.42 * Math.PI) : 0) * 0.85 + (i === 3 ? w.tap * (T < 0.5 ? Math.sin(T * TAU) : 0) : 0) + w.splay * (0.5 + 0.24 * Math.sin(i * 2)) + off, 0, 1.1); });
  }
  function wing(g, t, f, skin, gone, side, what = 0) {
    const { p, jog, st, bx, by } = f, d = side ? -1 : 1, V = Stage.view, q = V.side ? { x: corner(-42, 0).x, y: corner(0, 12).y } : Stage.pageToScene(-200 * d, -V.pageH / 2), w = p.paw, u = smooth(0, 0.5, gone), v = smooth(0.5, 1, gone), S = [-94 + bx * d, -48 + by];
    let hx, hy; if (side) { hx = -p.hand[0]; hy = (V.side ? Math.min(-12, p.hand[1]) : p.hand[1]) + q.y; } else { hx = V.side ? q.x + 100 : Math.max(q.x + 100, -178); hy = q.y - 6; } hy -= 62 * u; hx -= 12 * u; if (v) { hx = lerp(hx, S[0] - 46, v); hy = lerp(hy, 130, v * v); }
    const E = [lerp(side ? -p.elbow[0] : hx - 84, S[0] - 62, v), lerp(side ? p.elbow[1] : -102 + by * 0.5, -4, v)], W = [hx - 50, hy - 40], a = Math.atan2(-(W[0] - E[0]), W[1] - E[1]);
    g.save(); if (side) g.scale(-1, 1); if (what < 2) { g.save(); if (gone < 0.5 && !what && !V.side) { const a0 = Stage.pageToScene(-200, -V.pageH / 2), b0 = Stage.pageToScene(200, -V.pageH / 2), m = -d * 0 + (side ? -1 : 1), l = side ? -b0.x : a0.x, r = side ? -a0.x : b0.x, ly = side ? b0.y : a0.y, ry = side ? a0.y : b0.y; g.beginPath(); for (const [x, y] of [[-900, -900], [900, -900], [900, ry], [r, ry], [l, ly], [l, 300], [-900, 300]]) g.lineTo(x - f.dx * m, y); g.closePath(); g.clip(); }
    limb(g, [[S[0], S[1], 39], [lerp(S[0], E[0], 0.5), lerp(S[1], E[1], 0.5) - 1, 36], [E[0], E[1], 32]], [[E[0], E[1], 32], [lerp(E[0], W[0], 0.45) - 4, lerp(E[1], W[1], 0.45) + 1, 36], [W[0] + 5, W[1] - 4, 27]], skin.fill, INK, { sleeve: () => strap(g, f, side ? -1 : 0), under: dusky }); g.restore(); }
    if (v < 0.98 && what !== 1) { band(g, lerp(E[0], W[0], 0.52), lerp(E[1], W[1], 0.52), a, 20); at(g, hx, hy, -0.2 * u - 0.5 * v, 1.06, () => paw(g, t, f, skin, u)); }
    g.restore();
  }
  function paw(g, t, f, skin, off) { const w = f.p.paw, up = drums(t, f.p, f.st, off); clasp(g, D.paw, skin, { lift: (i) => up[i], fan: w.splay, bend: w.grip, off, shadow: 1 - clamp(off * 2.4) }); }
  /* whatever holds the page does not shake with him */
  const stay = (g, f, fn) => { g.save(); g.translate(-f.dx * 0.6, f.p.sink ? -f.p.sink * 0.35 : -f.dy); fn(); g.restore(); };
  function studentHand(g, t, s) {
    const f = frame(t, s), p = f.p; if (D.gone || p.away) return; twice(g, s, () => { const skin = full ? TAN : KID; g.save(); g.translate(f.dx, f.dy); if (f.up < 0.5) stay(g, f, () => wing(g, t, f, skin, f.up, 0, 2)); if (p.over >= 0.5) arm(g, t, f, skin, 2); g.restore(); });
  }
  /* ================================================================ ARENA
     A stadium, at night, and it is sold out. Round one: one mast of floodlights, its beams go over the crowd and behind him, and everything they do not touch is black. Round two: the lights are out. One lamp hangs on, the crowd is a few hundred eyes,
     and it is raining dodgeballs. The board counts what you owe; in the dark it counts who is still in, and that is a short list.
     M.wind -1 .. 1: he breathes in, he blows. Whatever hangs in here goes with it */
  const NAVY = '#0e2444', STEEL = '#1a5096', AMBER = '#f6b32a';
  const posts = (v) => { const r = v.side ? Math.min(v.r, (v.pl - v.cx) / v.s) : v.r, k = r > 300 ? (v.t > -325 ? 0.68 : 0.82) : v.side ? 0.64 : 0.74; return { mast: [Math.max(-318, -r + 52), v.t + (v.side ? 62 : 92)], k, board: [Math.min(252, r - 92 * k - 5), v.t + (v.side ? 54 : 58) + 62 * k], rope: [Math.max(-178, -r + 112), v.t + (v.side ? 118 : 96)] }; };
  const row = (j, x) => -236 + j * 17 - Math.abs(x) * (0.02 + 0.012 * j);      // where the heads of row j are
  function rig(g, x, y, dead) { at(g, x, y, 0.1, 1, () => {      // the mast, and its lamps: three above, three below
    brush('-4,20,10 -14,160,12 -20,420,14', { rough: 0.6 }).fill(g, dead ? NAVY : STEEL); for (let i = 0; i < 6; i++) brush(`${-11 - i * 1.4},${40 + i * 26},2 ${2 - i * 1.4},${54 + i * 26},2`, { rough: 0.3 }).fill(g, INK);
    form('-40,-31! 38,-33! 40,29! -38,31!', { w: [2, 4], rough: 0.6 }).draw(g, INK, dead ? STEEL : C.pale);
    for (let i = 0; i < 6; i++) { const a = -25 + (i % 3) * 25, b = i < 3 ? -16 : 14; dot(g, a, b, 11.4, 12.4, dead ? STEEL : AMBER); if (!dead) { dot(g, a + 0.6, b, 9.4, 10.4, C.pale); continue; } dot(g, a, b, 9, 10, INK); if (i === 5) { dot(g, a, b, 7.4, 8.4, C.pale); continue; } line(g, [[a - 7, b - 5, 0.6], [a - 1, b + 1, 2], [a + 1, b - 4, 1.6], [a + 7, b + 6, 0.6]], STEEL); }
  }); }
  function paintArena(g, v, night) {
    seed(83000 + (night ? 1 : 0)); const Z = rnd(83), W = posts(v), [X, Y] = W.mast; g.fillStyle = INK; g.fillRect(-520, -620, 1040, 1900);
    // ---- the sky over it: everything points at him, you only see it at the second look. Without the lights it is all there is
    for (let i = 0; i < 17; i++) { const a = -Math.PI * (0.03 + 0.94 * (i + 0.5) / 17) + (Z() - 0.5) * 0.05, w = 0.018 + 0.024 * Z(), l = 620, c = Math.cos(a), d = Math.sin(a), q = 90 + 60 * Z(); brush(`${c * q},${-200 + d * q},.6 ${c * 260},${-200 + d * 260},${260 * w * 2} ${c * l},${-200 + d * l},${l * w * 2}`, { rough: 1.4, step: 9 }).fill(g, night && i % 3 === 1 ? STEEL : NAVY); }
    // ---- the roof of the stand over there
    for (const d of [-1, 1]) { brush(`${d * 30},-262,4 ${d * 200},-270,8 ${d * 430},-292,13`, { rough: 1, step: 9 }).fill(g, INK); brush(`${d * 30},-266,1 ${d * 200},-275,3.4 ${d * 430},-299,5`, { rough: 0.8, step: 9 }).fill(g, STEEL); for (let i = 0; i < 7; i++) { const x = d * (70 + i * 54), y = -268 - i * 3.6; brush(`${x},${y},2 ${x + d * 26},${y - 24},1.4`, { rough: 0.4 }).fill(g, NAVY); brush(`${x},${y + 2},2.6 ${x + d * 3},${y + 32},2`, { rough: 0.4 }).fill(g, NAVY); } }
    // ---- the lights. They go over the crowd and end in the dark behind him
    if (!night) {
      const O = [X + 22, Y + 2]; [[-0.5, 0.062, 430], [-0.315, 0.05, 520], [-0.155, 0.056, 560], [0.012, 0.052, 530], [0.175, 0.046, 420]].forEach(([a, w, l], i) => {
        const p = (r, b) => [O[0] + Math.cos(b) * r, O[1] + Math.sin(b) * r], A1 = p(l, a - w), B1 = p(l * 0.94, a + w); cut([p(16, a - 0.1), p(l * 0.5, a - w * 1.04), A1, p(l * 1.06, a), B1, p(l * 0.5, a + w * 1.04), p(16, a + 0.1)], { rough: 2.2, step: 8 }).fill(g, C.accent);
        feather([p(l + 4, a - w * 1.05), p(l * 1.08, a), p(l * 0.95, a + w * 1.05)].map((q) => q.map((z) => z.toFixed(1)).join(',')).join(' '), { n: 9, len: [50, 190], w: 11, dir: a + Math.PI, flat: 1 }).fill(g, INK);
        for (let j = 0; j < 3; j++) { const b = a + w * (-0.6 + 0.6 * j), r0 = 30 + 60 * Z(), r1 = l * (0.36 + 0.3 * Z()); const s0 = p(r0, b), s1 = p((r0 + r1) / 2, b), s2 = p(r1, b); brush(`${s0[0]},${s0[1]},.6 ${s1[0]},${s1[1]},${3 + 4 * Z()} ${s2[0]},${s2[1]},.5`, { rough: 1, step: 8 }).fill(g, j === 1 ? C.pale : AMBER); } void i;
      });
    }
    // ---- and a few thousand people. The steps are blue, the heads are black, and whoever sits in the light has an edge of it
    for (const d of [-1, 1]) cut([[d * 46, -226], [d * 250, -236], [d * 470, -256], [d * 470, -140], [d * 46, -140]], { rough: 1.6 }).fill(g, NAVY);
    for (let j = 0; j < 3; j++) { const r = 7.4 + j * 1.7, n = 2.35 * r, H1 = [], B1 = []; for (const d of [-1, 1]) for (let x = 52 + j * 7; x < 450; x += n * (0.92 + 0.2 * Z())) H1.push([d * x, row(j, x) + 3 * Z(), Z()]);
      g.fillStyle = INK; for (const [x, y] of H1) { g.beginPath(); g.ellipse(x, y + r * 2.2, r * 1.28, r * 1.7, 0, 0, TAU); g.fill(); } for (const [x, y, z] of H1) B1.push([x, y, r, z]);
      for (const [x, y, q, z] of B1) { const c = night ? STEEL : x < 110 && j > 0 ? AMBER : STEEL, far = !night && j > 0 && x < 110; if (z > 0.18 || far) dot(g, x - 1, y - 1.2, q * 0.96, q * 1.04, c); dot(g, x + (far ? 0.9 : 0.5), y + (far ? 1.4 : 0.8), q * 0.95, q * 1.02, INK); if (z > 0.82) brush(`${x - q * 0.7},${y - q * 0.8},3 ${x},${y - q * 1.5},5 ${x + q * 0.7},${y - q * 0.8},3`, { rough: 0.3 }).fill(g, INK); else if (z > 0.7) { brush(`${x - q},${y - q * 0.4},3 ${x},${y - q * 0.9},5 ${x + q * 1.9},${y - q * 0.2},2.4`, { rough: 0.3 }).fill(g, INK); } } }
    g.fillStyle = INK; g.fillRect(-520, -150, 1040, 1350); rig(g, X, Y, night);
  }
  function buildArena() {
    seed(83600); A = { sprites: [], owe: null, extra: 0, sore: false, since: null, swing: late(6, 0.12) }; const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); A.sprites.push(s); return s; };
    A.tear = blot(F.star(15, 70, 112, 84), { rough: 1 });
    A.balls = BALLS.map((c) => [0, 1].map((k) => bake((g) => rubber(g, 0, 0, 50, 0.5 + k * 1.9, c, { edge: 5 }), [-58, -58, 62, 63], { still: true, zoom: 1.1 })));
    A.far = bake((g) => rubber(g, 0, 0, 20, 0.8, { ...BALLS[0], fill: STEEL, hi: C.deep }, { edge: 3 }), [-26, -26, 28, 28], { still: true });
    A.board = bake((g) => {
      for (const d of [-54, 54]) brush(`${d},-240,7 ${d * 0.95},-60,7`, { rough: 0.5 }).fill(g, STEEL); form('-92,-62! 92,-62! 92,46! -92,46!', { w: [2, 5], rough: 0.8 }).draw(g, STEEL, INK); blot('20,-66! 96,-66! 96,50! -96,50! -60,38 -20,20', { rough: 1 }).fill(g, INK); hatch('-94,-20! 60,-64! 20,20! -94,50!', { a: -0.8, s: 7, w: 2.6, fray: 14 }).fill(g, INK);
      brush('-91,-60,2 -20,-62.6,5 80,-61,1.4', { rough: 0.7 }).fill(g, AMBER); brush('-90,-60,4 -91.5,-10,3 -90,40,.8', { rough: 0.7 }).fill(g, AMBER); blot('-82,-54! 82,-54! 82,36! -82,36!', { rough: 0.8 }).fill(g, INK); brush('-82,-22,1.4 0,-23,2.4 82,-22,1.2', { rough: 0.5 }).fill(g, STEEL); for (const x of [-87, 87]) for (const y of [-53, 38]) dot(g, x, y, 2.2, 2.2, x < 0 ? INK : STEEL);
    }, [-104, -242, 108, 62], { still: true });
    A.old = [0, 1].map((n) => bake((g) => climber(g, { rope: n ? STEEL : C.pale, skin: n ? C.deep : C.hot, suit: n ? STEEL : C.deep, legs: n ? NAVY : C.deep, old: 1, beard: C.pale }, 0), [-36, -72, 40, 64], { still: true, zoom: 1 }));
    A.last = blot('10,-6! 210,-34! 420,-74! 470,-20! 430,38! 210,14! 10,7!', { rough: 2 }); A.core = all(['10,-2,1 120,-10,6 250,-22,.6', '14,2,1 90,2,7 190,1,.6'], brush, { rough: 1 });
    L.arena = Stage.layer((g, v) => paintArena(g, v, false)); L.night = Stage.layer((g, v) => paintArena(g, v, true));
  }
  /* every hit he takes is ten laps for you. In the second round one more is out every two seconds, until there is only one left */
  function owed(t, s) {
    const dark = s.enraged > 0.5, down = s.mood === 'dying' ? s.moodT : -1; if (s.mood === 'hurt' || s.mood === 'dying') { if (!A.sore) A.extra += 10; A.sore = true; } else A.sore = false;
    if (dark && A.since === null) A.since = t; if (!dark) A.since = null; if (A.since > t) A.since = t;
    if (down > 0.5) return { label: 'LAPS OWED', str: down < 1.35 ? String(Math.round((412 + A.extra) * Math.pow(1 - (down - 0.5) / 0.85, 2))).padStart(3, '0') : '000', quick: down < 1.35, ashamed: smooth(1.3, 1.6, down) };
    if (dark) { const n = Math.max(1, 23 - Math.floor((t - A.since) / 1.9)); return { label: 'STILL IN', str: n > 1 ? String(n) : 'YOU', last: n < 2 }; }
    return { label: 'LAPS OWED', str: String(412 + A.extra + Math.floor(t / 1.7) % 500) };
  }
  function scoreboard(g, t, s, x, y, k) {
    const o = owed(t, s), q = A.owe; if (!q || t < q.t) A.owe = { now: o.str, was: o.str, label: o.label, old: o.label, t: -9, turned: -9 }; else { if (q.now !== o.str) { q.was = q.now; q.now = o.str; q.t = t; } if (q.label !== o.label) { q.old = q.label; q.label = o.label; q.turned = t; } }
    const b = A.owe, u = o.quick ? 1 : clamp((t - b.t) / 0.17), v = clamp((t - b.turned) / 0.3), sh = o.ashamed || 0, dark = s.enraged > 0.5, last = o.last && !s.calm ? Math.sin(t * 34) * 0.012 * (Math.sin(t * 2.4) > 0 ? 1 : 0) : 0, hang = s.calm ? 0 : A.swing(t, M.wind * 0.1) + 0.012 * Math.sin(t * 1.3), flip = (z) => Math.max(0.04, Math.abs(1 - 2 * z));
    at(g, x, y - 190 * k, 0.02 + hang + last + 0.1 * sh, k, () => { g.translate(0, 190); A.board.draw(g);
      at(g, 0, -38, 0, 1, () => say(g, v < 0.5 ? b.old : b.label, 0, 0, 25, 0, C.pale, 'Thick'), flip(v));
      const str = u < 0.5 && b.was.length === b.now.length ? b.was : b.now, w = 42, c = o.last || dark ? C.hot : C.accent; for (let i = 0; i < str.length; i++) at(g, (i - (str.length - 1) / 2) * w, 8, 0, 1, () => say(g, str[i], 0, 0, 60, 0, c, 'Thick'), b.was.length !== b.now.length || b.was[i] !== b.now[i] ? flip(u) : 1);
      g.fillStyle = INK; g.fillRect(-82, 6.4, 164, 2); if (sh > 0.05) F.drop(g, 70 + 5 * sh, -34 + 22 * ((t * 0.7) % 1), 8 * sh, Math.PI / 2, C.pale, INK);
    });
  }
  /* the front row, and they are awake: they do the wave, because he is watching. When he blows they duck. In the dark there is nothing of them but eyes */
  function crowd(g, t, s, dark) {
    const R = Stage.view.r + 20, wind = M.wind, H1 = []; for (const d of [-1, 1]) for (let i = 0; i < 13; i++) { const x = d * (88 + i * 27); if (Math.abs(x) > R) break; const k = s.calm ? 0 : Math.pow(Math.max(0, Math.sin(t * 2.2 - i * 0.4 - d)), 3) * 13 * (1 - Math.abs(wind)); H1.push([x, row(3.1, x) + 15 * Math.max(0, wind) - k, k, i + (d > 0 ? 20 : 0)]); }
    g.fillStyle = dark ? STEEL : AMBER; g.beginPath(); for (const [x, y, , i] of H1) { if (!dark && x > 110) continue; g.moveTo(x + 11, y - 1.4); g.arc(x - 1.2, y - 1.4, 12, 0, TAU); void i; } g.fill(); if (!dark) { g.fillStyle = STEEL; g.beginPath(); for (const [x, y] of H1) if (x > 110) { g.moveTo(x + 11, y - 1.2); g.arc(x - 1, y - 1.2, 12, 0, TAU); } g.fill(); }
    g.fillStyle = INK; g.beginPath(); for (const [x, y] of H1) { g.moveTo(x + 12.3, y + 0.6); g.arc(x + 0.5, y + 0.6, 11.8, 0, TAU); g.rect(x - 14, y + 10, 29, 60); } g.fill();
    for (const [x, y, k] of H1) if (k > 5) for (const d of [-1, 1]) line(g, [[x + d * 10, y + 16, 7], [x + d * 16, y - 13, 5.4]], INK);
    if (dark) { g.fillStyle = C.accent; g.beginPath(); for (const [x, y, , i] of H1) { if ((t * 0.7 + i * 0.37) % 1 < 0.06) continue; for (const d of [-4, 4.6]) { g.moveTo(x + d + 2.6, y); g.ellipse(x + d, y, 2.6, 3, 0, 0, TAU); } } for (let i = 0; i < 30; i++) { const d = i % 2 ? 1 : -1, x = d * (70 + i * 11.3), j = i % 3, y = row(j, x) + 2; if (Math.abs(x) > R || (t * 0.5 + i * 0.71) % 1 < 0.1) continue; for (const e of [-2.6, 2.6]) { g.moveTo(x + e + 1.5, y); g.arc(x + e, y, 1.5, 0, TAU); } } g.fill(); }
  }
  /* he has been up there since September. By now he has a beard */
  function veteran(g, t, s, [x, y], dark) {
    const calm = s.calm ? 0 : 1, w = H.fear(t, dark ? 0.7 : Math.max(s.hurt, s.mood === 'roar' || s.mood === 'attack' ? 1 : 0)), k = 0.74; at(g, x, y - 190, H.sway(t, Math.sin(t * 0.9) * 0.04 * calm - 0.2 * M.wind * calm) + w * Math.sin(t * 17) * 0.01 * calm, 1, () => {
      line(g, [[0, -200, 7], [0, 250, 7]], INK); line(g, [[0, -200, 3.6], [0, 250, 3.6]], dark ? STEEL : C.pale); at(g, 0, 190 + (Math.sin(t * 1.3) * 2 + w * 5) * calm, 0, k, () => { A.old[dark ? 1 : 0].draw(g); const shut = (t + 1) % 3.7 < 0.12 ? 0.12 : 1, e = 4.9 + w * 1.3; for (const d of [1.6, 11.6]) { dot(g, d, -41, e + 1.8, (e + 1.8) * Math.max(0.3, shut), INK); dot(g, d, -41, e, e * shut, C.pale); if (shut > 0.5) dot(g, d + clamp(-x / 160, -1, 1) * 2.2, -40, 2, 2.1, INK); } });
    });
  }
  /* round two: whatever goes up comes down. Small ones far behind, and now and then one that is not that far */
  function hail(g, t, e) {
    const R = Stage.view.r + 30, top = Stage.view.t - 40; for (let i = 0; i < 9; i++) { const u = (t * (0.5 + 0.05 * (i % 4)) + i * 0.37) % 1, x = (i % 2 ? 1 : -1) * (88 + (i * 67) % 300), y = top + 250 * u * u; if (Math.abs(x) < R) at(g, x, y, u * 5 + i, 0.5 * e, () => A.far.draw(g)); }
    for (let i = 0; i < 4; i++) { const u = (t * 0.62 + i * 0.27) % 1, x = (i % 2 ? 1 : -1) * (128 + (i * 83) % 230), y = top + 330 * u * u; if (Math.abs(x) > R || u < 0.1) continue; line(g, [[x, y - 74 * u - 20, 0.6], [x, y - 24, 7 * e]], STEEL); at(g, x, y, u * 6 + i, 0.4 * e, () => A.balls[0][i % 2].draw(g)); }
  }
  function world(g, t, s) {
    inWorld = true; const e = s.enraged, dark = A.dark = e > 0.5, v = Stage.view, W = posts(v), calm = s.calm ? 0 : 1; if (L.night.dirty && (e > 0 || s.hp < 0.7)) L.night.paint();
    if (e <= 0) lay(g, L.arena); else if (e >= 1) lay(g, L.night);
    else { lay(g, L.arena); g.save(); g.translate(0, -200); A.tear.clip(g, (x, y, o) => { const k = e * e * 6.2; o[0] = x * k; o[1] = y * k; }); g.translate(0, 200); lay(g, L.night); g.restore(); }
    if (e >= 1) {      // the one lamp that hangs on. It thinks about it now and then
      const z = calm && ((t * 0.43) % 1 > 0.9 || (t * 0.43) % 1 < 0.03) ? (Math.sin(t * 61) > 0 ? 0.55 : 0) : 1; if (z) at(g, W.mast[0] + 26, W.mast[1] + 16, 0.05 + 0.02 * Math.sin(t * 0.7) * calm, 1, () => { A.last.fill(g, z < 1 ? NAVY : STEEL); if (z === 1) A.core.fill(g, C.deep); }); hail(g, t, 1);
      if (calm) { g.fillStyle = C.accent; g.beginPath(); for (let i = 0; i < 7; i++) { const u = (t * 0.9 + i * 0.143) % 1, x = W.mast[0] - 14 + 9 * i * (u + 0.2) * (i % 2 ? 1 : -0.4), y = W.mast[1] + 20 + 120 * u * u, r = 2.2 * (1 - u); g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); }
    } else if (e <= 0 && calm) { g.fillStyle = C.pale; g.beginPath(); for (let i = 0; i < 10; i++) { const u = (t * (0.05 + 0.014 * (i % 3)) + i * 0.137) % 1, x = W.mast[0] + 60 + 300 * ((i * 0.37 + u * 0.3) % 1), y = W.mast[1] - 50 + 90 * ((i * 0.61 + u) % 1), r = 1.7 * Math.sin(u * Math.PI); if (r < 0.3) continue; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); }
    veteran(g, t, s, W.rope, dark); crowd(g, t, s, dark); scoreboard(g, t, s, ...W.board, W.k);
  }

  /* ================================================================ COACH
     Head space: 0,0 is between his eyes; the head hangs at scene 0,-262. It is far too small, until it is not.
       head   x y turn size      chin  tips the head back      eye [left, right] open, iris, ang, cross: both on the end of his nose
       brow   [up, slant (+ angry)]: one brow, two ends      mouth  w, top, open, teeth 0..1 clenched, smile, skew
       chest  how much air is in him     deflate 0..1      heave  how hard he bounces     yell  whether he is in the middle of a sentence
       use    what the right arm does. 0 it points at you: jab x, y, turn, size. 1 anything else: hand x, y, elbow, wrist, fingers;
              hold 0 nothing, 1 stopwatch, 2 yellow card, 3 medal, 4 the sign, 5 his whistle. There is one right arm, and it comes out of the right shoulder
       pipe   the whistle: 0 on its cord, 1 between his teeth, 2 being blown      puff cheeks      tilt of the shoulders      gulp how loud the whistle is in there
       lunge  into your face until only the mouth is left      tender  he thinks nobody is looking      slip  the sweatband has come down
       low    1: the head comes down until all of his hair is in the window. Only while he blows: hit, he needs the room for his chin */
  const MAN0 = {
    x: 0, y: 0, turn: 0, size: 1, chin: 0, eye: [1, 1], iris: 1, ang: 0.6, cross: 0, brow: [0, 0.5], mouth: { w: 34, top: 48, open: 23, teeth: 1, smile: -5, skew: 0.3 }, chest: 0, deflate: 0, heave: 1, yell: 0,
    use: 0, jab: [179, -95, 0, 0.94], hand: [172, -40], wrist: -0.1, fingers: FIST, elbow: [236, 20], hold: 0, flex: 0, pipe: 0, puff: 0, tilt: 0, sink: 0, lead: [0, 0, 0], grip: 0, pump: 1, sweat: 0, gulp: 0, lunge: 0, tender: 0, slip: 0, still: 0, wind: 0, low: 0,
  };
  const MANPART = {
    x: 'head', y: 'head', turn: 'head', size: 'head', chin: 'head', eye: 'eyes', iris: 'eyes', ang: 'eyes', cross: 'eyes', brow: 'face', mouth: 'face', chest: 'body', deflate: 'soft', heave: 'soft', yell: 'soft', use: 'cut', jab: 'hand', hand: 'hand', wrist: 'wrist', fingers: 'fingers', elbow: 'elbow',
    hold: 'cut', flex: 'soft', pipe: 'cut', puff: 'face', tilt: 'body', sink: 'soft', lead: 'eyes', grip: 'soft', pump: 'soft', sweat: 'soft', gulp: 'cut', lunge: 'far', tender: 'soft', slip: 'loose', still: 'soft', wind: 'soft', low: 'head',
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
      return { x: 6 + w * 2.4, y: 6 - 8 * b, turn: -0.1 - 0.16 * b * k + w * 0.014, size: 1.2 + 0.42 * b, eye: [1.4 + 0.25 * b, 0.95], iris: 0.42, ang: -0.3, lead: [0, 0.7, 1], brow: [20, -0.6], mouth: { w: 10, top: 53, open: 8 + 4 * b + w, teeth: 0, smile: -2, skew: 0.5 }, puff: (0.9 + 0.8 * b) * k + w * 0.05, pipe: 1, gulp: b, use: 1, jab: [180, -130, 0, 0.8], hand: [207, -57 - 16 * b * k], wrist: 0.4, fingers: { curl: [0.3, 0.1, 0.16, 0.4], spread: 1.3, thumb: -1.1, tuck: 0.4, lean: 0 }, elbow: [252, 34], heave: 0, chest: -0.3, tilt: 0.06, sweat: 1, pump: 0, grip: 1 };
    },
    /* he saw this in a cartoon and he has had the sign ready since */
    dread: (mt, t) => ({ x: -34 + Math.sin(t * 38) * 1.2, y: 6, turn: 0.07, size: 1.42, eye: [1.42, 1.36], iris: 0.46, ang: -0.2, brow: [20, -0.55], mouth: { w: 15, top: 56, open: 7, teeth: 0, smile: -8, skew: 0 }, use: 1, jab: [160, 40, 0, 0.8], hand: [158 + Math.sin(t * 31) * 1.4, track(mt, [[0, 70], [0.06, 70], [0.17, -66, 1], [0.27, -54]])], wrist: 0.02, fingers: FIST, hold: 4, elbow: [242, 56], heave: 0, chest: -0.2, tilt: 0.04, sweat: 1, pump: 0, grip: 1 }),
    /* air. all of it */
    windup: (mt, t) => { const k = smooth(0, 0.9, mt), j = Stage.calm ? 0 : k; return { x: Math.sin(t * 43) * 1.6 * j, y: -6 + 26 * k, size: 1.1 + 0.06 * k, chin: 1, eye: [0.62, 0.62], iris: 0.55, ang: 1, brow: [-6, 0.85], mouth: { w: 21, top: 50, open: 9, teeth: 1, smile: 0, skew: 0 }, pipe: 1, puff: 0.7 + 0.5 * k, chest: 2.3 * k, jab: [174, -84, -0.08, 1.06], heave: 0.12, sweat: 0.6, pump: 0, grip: 1, wind: -k, low: 1 }; },
    /* LINEUP.blow is where the whistle starts */
    attack: (mt, t) => ({
      x: 0, y: track(mt, [[0, -14], [LINEUP.blow - 0.05, -28], [LINEUP.blow + 0.04, 44, 1], [0.74, 34], [1.1, 0]]), turn: Math.sin(t * 60) * 0.02, size: track(mt, [[0, 1.16], [LINEUP.blow - 0.05, 0.9], [LINEUP.blow + 0.04, 2.15, 1], [0.74, 1.95], [1.1, 1]]), eye: [1.3, 1.3], iris: 0.4, ang: 0.5, brow: [2, 0.6], mouth: { w: 21, top: 50, open: 10, teeth: 1, smile: 0, skew: 0 }, pipe: 2, puff: track(mt, [[0, 1.2], [LINEUP.blow - 0.03, 1.55], [LINEUP.blow + 0.06, 1.1, 1], [0.84, 0.3], [1.1, 0]]), chest: track(mt, [[0, 2.3], [LINEUP.blow - 0.03, 2.8], [LINEUP.blow + 0.1, -0.7, 1], [0.8, -0.5], [1.1, 0]]),
      jab: track(mt, [[0, [174, -84, -0.08, 1.06]], [LINEUP.blow - 0.05, [196, -120, 0.1, 1]], [LINEUP.blow + 0.04, [232, 150, 0, 0.8], 1], [0.82, [232, 150, 0, 0.8]], [1.1, [179, -95, 0, 0.94]]]), heave: 0, sweat: 0.6, pump: 0, grip: 1, wind: track(mt, [[0, -1], [LINEUP.blow - 0.02, -1], [LINEUP.blow + 0.05, 1, 1], [0.74, 0.8], [1.05, 0]]), low: 1,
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
  };
  const BEATS = 5.2;                                                  // he bounces on this
  /* s.stay: he is looked at through a small window (the map), where nothing would be left of him but a dark hole */
  const ACTS = ['lunge', 'tender'], ACTLAST = { lunge: 2.15, tender: 2.6 }, PAUSE = 3.1, CIRCUIT = ACTS.reduce((n, k) => n + PAUSE + ACTLAST[k], 0);
  function posture(t, s) {
    if (s.mood !== M.was) { M.was = s.mood; if (s.mood === 'idle') M.turns++; } let m = s.mood, mt = s.moodT; const n = M.nerve(t, m === 'idle' || m === 'smug' || m === 'think' ? s.load || 0 : 0);
    if (m === 'idle' && n < 0.25) { let u = mt % CIRCUIT, i = M.turns; for (let g = 0; g < 9; g++) { const k = ACTS[i++ % ACTS.length]; if (!(u >= PAUSE)) break; u -= PAUSE; if (u < ACTLAST[k]) { if (!(k === 'lunge' && (s.calm || s.stay || s.talk > 0.05))) { m = k; mt = u; } break; } u -= ACTLAST[k]; } }
    return brood(M.pose(s, t, m, mt), n, t);
  }
  /* s.load for a man like that: he looks at it in the middle of a sentence, the sentence stops, the finger gets heavy. In the end he holds on to his whistle */
  function brood(p, n, t) {
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.36, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.5) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.55 + 0.2 * b, 0.68 + 0.2 * b), c * 0.9), m = p.mouth, h = c > 0.45 ? 1 : 0, j = Stage.calm ? 0 : c * Math.sin(t * 39) * 1.3, stiff = p.use > 0.5 ? 0 : b;
    return { ...p, x: lerp(p.x, -22, c), y: p.y + 16 * c, turn: lerp(p.turn, -0.12, c), size: p.size * (1 - 0.05 * c), lead: F.mix(p.lead, [-0.1, 1, 1], peek), iris: p.iris * (1 - 0.42 * Math.max(0.5 * b, c)), eye: [lerp(p.eye[0], 1.26, Math.max(b * 0.6, c)), lerp(p.eye[1], 1.2, Math.max(b * 0.6, c))], ang: p.ang * (1 - b), brow: [lerp(p.brow[0], 14, b), lerp(p.brow[1], -0.35, b)], yell: p.yell * (1 - b), heave: p.heave * (1 - 0.6 * b) * (1 - 0.8 * c), pump: p.pump * (1 - 0.7 * b), grip: Math.max(p.grip, c),
      mouth: { w: lerp(m.w, 35, b), top: lerp(m.top, 50, b), open: lerp(m.open, 15, b), teeth: lerp(m.teeth, 1, b), smile: lerp(m.smile, 6 - 9 * c, b), skew: lerp(m.skew, 0.5, b) }, bead: b, sweat: Math.max(p.sweat, 0.9 * c), chest: lerp(p.chest, -1.3, c), tilt: p.tilt - 0.055 * c,
      jab: F.mix(p.jab, [166, -78, 0.3, 0.9], Math.max(stiff * 0.45, c)), use: h || p.use, hold: h ? 5 : p.hold, hand: F.mix(p.hand, [74 + j, -46], c), elbow: F.mix(p.elbow, [226, 40], c), wrist: lerp(p.wrist, -0.72, c), fingers: F.mix(p.fingers, FIST, c), flex: p.flex * (1 - b) };
  }

  function buildCoach() {
    seed(85000); M = { pose: mover(MAN0, MAN, MANPART, MANTEMPO), look: F.gaze(260), nerve: late(7, 1), was: null, turns: 0, wind: 0, bit: false, bitAt: -1, fly: 1, tipX: late(16, 0.25), tipY: late(19, 0.25), jowl: late(26, 0.24), medalSwing: late(8, 0.16), hang: late(9, 0.18), bob: late(14, 0.24) };
    const mid = { rough: 0.9 };
    // the triangle
    M.jacket = form('-480,120! -478,-40 -440,-118 -366,-170 -262,-200 -160,-222 -96,-250 -52,-276! 52,-276! 96,-250 160,-222 262,-200 366,-170 440,-118 478,-40 480,120!', { w: [4, 10], rough: 1.4, step: 7 });
    M.jacketSh = all(['24,-280! 62,-210! 40,-160! 88,-112! 62,-56! 116,4! 96,130! 500,130! 500,-200! 200,-260!', '-268,-34! -150,2! 4,-44! 10,130! -268,130!', '-120,-240! -84,-196 -36,-160 -6,-140! -4,-168! -50,-196! -96,-238!', '-500,-60! -414,-24! -390,130! -500,130!'], blot, { step: 7 });
    M.jacketFe = merge(feather('24,-280! 62,-210! 40,-160! 88,-112! 62,-56! 116,4! 100,110', { n: 48, len: [16, 46], w: 9, dir: Math.PI + 0.3, flat: 1 }), feather('-262,-32 -150,2! 0,-42', { n: 26, len: [10, 30], w: 9, dir: -1.15, flat: 1 })); M.jacketRim = brush('100,-240,1 166,-213,5 262,-191,6.4 352,-166,1', { rough: 0.9 });      // what is left of the light on the other side of him
    M.stripes = all(['-86,-252,9 -168,-214,13 -270,-190,15 -366,-156,17 -434,-90,18 -462,20,18', '-110,-226,8 -180,-190,12 -276,-166,14 -350,-134,16 -404,-76,17 -426,20,17'], brush, { rough: 0.8 });
    M.jacketLn = brush('3,-210,4 1,-120,6 3,-30,6 2,80,6');
    M.tee = blot('-44,-276! -14,-190 2,-168! 18,-190 44,-276!', { rough: 0.6 });
    M.collar = [form('-50,-282! -92,-262 -112,-236! -58,-190! -8,-168! -30,-222!', { w: [2.4, 6.5], rough: 0.7 }), form('50,-282! 92,-262 112,-236! 62,-190! 12,-168! 30,-222!', { w: [2.4, 6.5], rough: 0.7 })];
    M.pull = form('-7,0! 7,0! 6,22! -6,22!', { w: [1.6, 4], rough: 0.3 });
    // where the picture of him stops: a bench
    M.bench = blot('-540,64! 540,64! 540,150! -540,150!');
    // head: a brick with an opinion
    M.head = form('-50,-50! -54,-16 -56,16 -64,44 -66,66 -54,86 -28,98 0,100 28,98 54,86 66,66 64,44 56,16 54,-16 50,-50! 0,-56', { w: [1.8, 5.5], shade: 0.6, rough: 0.6 });
    M.headSh = blot('90,-70! 30,-70! 34,6! 54,20! 45,38! 58,56! 46,76! 20,110! 90,110!'); M.headFe = feather('32,-34 35,6! 55,20! 46,38! 59,56! 47,76! 24,106', { n: 24, len: [7, 19], w: 5.4, dir: Math.PI + 0.3, flat: 1 }); M.headRim = brush('50,-22,.6 55,12,2.6 61,42,3.4 62,62,3 52,82,.6', { rough: 0.5 }); M.ballRim = brush('62,-28,.6 76,0,3 79,26,4 72,54,3.4 52,78,.6', { rough: 0.5 });
    M.stubble = merge(...[[-57, 54], [-54, 67], [-46, 79], [-34, 87], [-20, 91], [-5, 92.5], [10, 91.5], [-46, 60], [-41, 71], [-31, 79]].map(([x, y]) => { const a = Math.atan2(y - 34, x); return brush(`${x},${y},3.6 ${x + Math.cos(a) * 7.5},${y + Math.sin(a) * 7.5},.6`); }));      // ten hairs, and he is proud of every one
    M.hair = form('-50,-48! -64,-78! -50,-76! -58,-108! -36,-88! -34,-124! -14,-94! -2,-130! 10,-95! 28,-126! 32,-90! 56,-112! 50,-78! 66,-80! 50,-48!', { w: [2, 5.5], rough: 0.5 }); M.hairSh = merge(blot('14,-44! 16,-84 30,-116! 40,-120! 36,-88 50,-104 60,-112! 54,-82 70,-84! 56,-44!', { rough: 0.6 }), all(['-46,-56,2 -52,-76,4 -58,-98,.6', '-30,-58,2 -34,-86,5 -34,-112,.6', '-12,-60,2 -10,-88,5 -3,-118,.6', '4,-60,2 7,-80,4 12,-94,.6'], brush, { rough: 0.4 }));
    M.band = form('-54,-54! 0,-64 54,-54! 57,-32! 0,-41 -57,-32!', { w: [1.8, 5], rough: 0.4 }); M.bandLn = all(['-55,-48,2.4 0,-57.6,3.6 55,-48,2.4', '-56,-40,2.4 0,-49.6,3.6 56,-40,2.4'], brush, { rough: 0.3 });
    M.ear = form('0,-16 12,-20 20,-8 16,8 6,16 -2,14', { w: [1.6, 4.4], rough: 0.4 }); M.earLn = brush('4,-8,.6 13,-9,3 11,3,2.4 5,6,.6', { rough: 0.3 });
    M.nose = form('-6,-12 -13,0! -4,10! -9,22 -15,31 -9,37 0,36 9,38 15,31 11,20 13,8! 5,-1! 7,-12', { w: [1.4, 4.4], shade: 0.6, rough: 0.4 }); M.noseSh = blot('2,-14! 1,-1! 8,9! 5,22 8,30 5,42! 30,40 24,0!', { rough: 0.5 }); M.nostril = merge(blot('-11,32! -8,29 -4,32 -4,35!', { rough: 0.2 }), blot('4,36! 5,32 9,30 11,34!', { rough: 0.2 }));      // two knockouts and a door
    M.plaster = form('-14,7! 13,3! 14.6,13! -12.4,17!', { w: [1.3, 3.2], rough: 0.4 }); M.plasterLn = blot('-5,6! 5,4.4! 6.2,13! -3.8,14.6!', { rough: 0.2 });
    M.bags = all(['-41,11,.8 -32,20,4 -18,19.5,.8', '41,11,.8 32,20,4 18,19.5,.8'], brush); M.folds = all(['-21,36,.8 -36,46,4 -41,66,.8', '21,36,.8 35,45,4 40,62,.8'], brush); M.vein = all(['-15,-44,4 -9,-35,4 -14,-27,3.6 -8,-19,.8', '-9,-35,3.6 0,-30,.8'], brush);
    // the same head without the skin: rubber, seams, a valve, and blown up until the band squeaks
    M.ball = form('0,-62 -34,-56 -62,-36 -80,-6 -84,26 -76,58 -54,84 -26,98 0,101 26,98 54,84 76,58 84,26 80,-6 62,-36 34,-56', { w: [2.4, 7], shade: 0.7, rough: 0.6 });
    M.ballSh = blot('120,-70! 34,-70! 38,6! 64,24! 52,46! 66,62! 26,112! 120,112!'); M.ballFe = feather('35,-40 39,6! 65,24! 53,46! 67,62! 30,106', { n: 24, len: [8, 22], w: 6.4, dir: Math.PI + 0.3, flat: 1 });
    M.seams = all(['-44,-58,3 -28,-24,5.4 -26,30,5.8 -40,96,4', '44,-58,3 30,-24,5.4 28,30,5.8 40,96,4', '-86,30,3.6 -62,22,5.4 -34,26,4', '86,30,3.6 62,22,5.4 34,26,4'], brush);
    // a whistle that thinks it is a trumpet: 0,0 where the teeth go, bell towards you
    M.pipe = form('-24,-14! 40,-22! 46,-6 66,-14 98,-8 116,18 112,48 88,68 54,64 34,44 30,16! -22,12!', { w: [2.4, 7.5], rough: 0.7 }); M.pipeSh = blot('100,-10! 84,18 94,40 62,56 40,52! 60,80! 130,70! 130,0!', { rough: 0.8 }); M.pipeLn = merge(blot('22,-20! 44,-23! 38,0! 26,-2!', { rough: 0.4 }), brush('-20,-8,1 0,-11,4 18,-13,1', { rough: 0.3 })); M.pipeHi = brush('46,4,1 44,26,7 58,46,1', { rough: 0.4 });
    // medal: "participation"
    M.medal = F.sprite((g) => { blot('-13,-48! 1,-48! 8,-14! -6,-12!', { rough: 0.4 }).fill(g, C.ink); blot('13,-48! 1,-48! -8,-14! 6,-12!', { rough: 0.4 }).fill(g, C.ink); blot('-10,-47! 0,-47! 6,-16! -4,-14!', { rough: 0.3 }).fill(g, C.pale); blot('11,-47! 3,-47! -4,-16! 4,-14!', { rough: 0.3 }).fill(g, C.hot); form(F.star(12, 31, 36, 3), { w: [2, 4.6], rough: 0.3 }).draw(g, C.accent, C.ink); dot(g, 0, 0, 25.4, 25.4, C.ink); dot(g, 0, 0, 23, 23, C.pale); say(g, 'YOU', 0, -7, 13.5, -0.05, C.ink, 'Thick'); say(g, 'TRIED', 0, 7, 11.6, -0.05, C.ink, 'Thick'); }, [-46, -54, 48, 46], { zoom: 1.5 });
    // the finger. The hand lies on its side, thumb up, and points to the left. Whoever draws it turns it at you
    M.point = form('70,-30 40,-44 6,-50 -26,-46 -44,-30! -40,0 -34,34! -14,54 20,52 52,38 72,28', { w: [2.8, 8], shade: 1.2, rough: 0.6 }); M.pointSh = blot('-30,66! 0,52 24,40 48,20 66,-4 90,-20! 100,60!');
    // phase two: what was under the windbreaker. [x, y, r, color, which stitching]
    M.pile = [[-360, -50, 104, 0, 0], [360, -50, 104, 0, 1], [-216, -120, 98, 0, 1], [216, -120, 98, 0, 0], [-92, -196, 84, 0, 0], [92, -196, 84, 0, 1], [-124, -16, 104, 0, 1], [124, -16, 104, 0, 0], [0, -92, 98, 0, 0]];
    M.rags = [form('-478,120! -470,-30 -440,-104 -396,-140! -404,-96! -372,-108! -384,-50! -350,-44! -372,10! -340,30! -366,120!', { w: [3, 8], rough: 1.4 }), form('478,120! 470,-30 440,-104 396,-140! 404,-90! 370,-104! 384,-46! 346,-40! 370,16! 338,34! 362,120!', { w: [3, 8], rough: 1.4 })];
    // the hand that does the push-ups
    M.paw = { x: [-69, -33, 4, 39], w: [35, 38, 38, 34], root: [-31, -38, -38, -31], tip: [35, 43, 44, 37], thumb: [[6, -62, 46], [66, -42, 41], [95, -12, 36], [92, 36, 30]], w0: [2.4, 7], dip: 14, edge: 11,
      back: form('-88,-4 -98,-34 -97,-66 -84,-92 -58,-104 -24,-104 10,-95 38,-78 56,-52 60,-24 56,-4 -16,2', { w: [2.8, 8], shade: 1.1, rough: 0.6 }), dark: blot('90,-100! 14,-100! 36,-74 48,-52 50,-28! 56,10! 90,10!') };
    M.sprites = [M.medal]; const flesh = [SKIN, C.deep];
    M.wide = Math.min(500, Math.max(300, Stage.view.r + 70)); M.zipped = cel(M.sprites, [0], (g) => zipped(g), [-M.wide, -290, M.wide, 130], 1.1)[0];          // only as wide as the glass
    M.ears = cel(M.sprites, flesh, (g, c) => { M.ear.draw(g, c, C.ink); M.earLn.fill(g, C.ink); }, [-10, -30, 30, 26], 1.6); M.noses = cel(M.sprites, flesh, (g, c) => { M.nose.draw(g, c, C.ink); M.nose.within(g, () => M.noseSh.fill(g, C.ink)); M.nostril.fill(g, C.ink); M.plaster.draw(g, C.pale, C.ink); M.plasterLn.fill(g, C.ink); }, [-26, -24, 26, 46], 1.8);
    M.piped = cel(M.sprites, [0], (g) => { M.pipe.draw(g, C.accent, C.ink); M.pipe.within(g, () => M.pipeSh.fill(g, C.ink)); M.pipeLn.fill(g, C.ink); M.pipeHi.fill(g, C.pale); dot(g, 74, 28, 17, 16, C.ink); }, [-36, -34, 130, 80], 1.4)[0];
  }

  /* a small mean eye */
  function bead(g, x, y, f, e, dark) {
    g.save(); g.translate(x, y); g.scale(f, 1); const r = 12.5, h = r * clamp(e.open, 0.05, 1.4); dot(g, 0, 0, r + 3.2, Math.max(4, h + 3), C.ink);
    if (e.open > 0.08) { dot(g, 0, 0, r, h, C.pale); if (!dark || e.cross > 0.3) { const q = 5.4 * e.iris; g.save(); g.beginPath(); g.ellipse(0, 0, r, h, 0, 0, TAU); g.clip(); dot(g, lerp(e.look.x * 6.4 * f, 7.4, e.cross), lerp(e.look.y * 5.4 * Math.min(1, e.open), 1, e.cross), q, q, C.ink); g.restore(); } if (e.ang > 0.05) { g.save(); g.beginPath(); g.ellipse(0, 0, r + 1.6, h + 1.6, 0, 0, TAU); g.clip(); g.beginPath(); g.moveTo(-20, -24); g.lineTo(20, -24); g.lineTo(20, -h * 0.1 + 5 * e.ang); g.lineTo(-20, -h * 0.85 - 2 * e.ang); g.fillStyle = C.ink; g.fill(); g.restore(); } }
    else line(g, [[-14, -5, 1], [0, 2, 5], [14, 3, 5, 1], [0, 6, 4], [-14, 10, 1]], C.ink);
    g.restore();
  }
  /* the only part of him that is always on. m: w, top, open, teeth clenched, smile, skew; big > 0 when it fills the picture */
  function bawl(g, m, t, big) {
    const { w, top, open } = m, k = m.smile, sk = m.skew * 6, y1 = top + open, c = clamp(m.teeth);
    const path = (e) => { g.beginPath(); g.moveTo(-w - e, top - k * 0.7 + sk * 0.4 - e * 0.6); g.quadraticCurveTo(-w * 0.5, top + k * 0.4 - e - 3, 0, top - e + k * 0.6); g.quadraticCurveTo(w * 0.5, top + k * 0.4 - e - 3, w + e, top - k * 0.7 - sk * 0.4 - e * 0.6); g.bezierCurveTo(w + e + 3, y1 - open * 0.1 + e, w * 0.86, y1 + 2 + e, w * 0.4, y1 + 2 + e); g.quadraticCurveTo(0, y1 - 1 + e, -w * 0.4, y1 + 2 + e); g.bezierCurveTo(-w * 0.86, y1 + 2 + e, -w - e - 3, y1 - open * 0.1 + e, -w - e, top - k * 0.7 + sk * 0.4 - e * 0.6); g.closePath(); };
    path(3.6); g.fillStyle = C.ink; g.fill(); if (open < 4) return;
    g.save(); path(0); g.clip(); g.fillStyle = C.ink; g.fillRect(-w - 9, top - 30, w * 2 + 18, open + 60);
    if (c < 0.9 && open > 14) {
      dot(g, 0, y1 + 2, w * 0.62, open * 0.37, C.hot); if (open > 30) line(g, [[0, y1 - open * 0.28, 0.8], [0, y1, 3.6]], C.ink);
      // the uvula is a speed bag. somebody has been at it
      const a = Math.sin(t * 34) * 0.5; if (open > 38) at(g, 0, top + 8, a, 1, () => { line(g, [[0, 0, 3.4], [0, 10, 3]], C.hot); g.beginPath(); g.moveTo(0, 7); g.bezierCurveTo(10, 9, 10, 22, 0, 26); g.bezierCurveTo(-10, 22, -10, 9, 0, 7); g.fillStyle = C.hot; g.fill(); });
    }
    const n = 6, tw = w * 2 / n, hU = lerp(Math.min(15, open * 0.26), open * 0.5 + 0.4, c), hL = lerp(Math.min(12, open * 0.2), open * 0.5 + 0.6, c);      // the jaws close, they do not jump, and there is a line where they meet
    g.fillStyle = C.ink; g.fillRect(-w - 4, top - 14, w * 2 + 8, hU + 17); g.fillRect(-w - 4, y1 - hL, w * 2 + 8, hL + 12);
    g.fillStyle = C.pale; for (let i = 0; i < n; i++) { const x = -w + tw * (i + 0.5); if (i !== 4) g.fillRect(x - tw * 0.45, top - 12, tw * 0.9, hU + 12 - (i % 2) * 1.4); g.fillRect(x - tw * 0.45, y1 + 3 - hL - (i % 3 === 0 ? 1.4 : 0) + 0.8, tw * 0.9, hL + 9); }
    if (big > 0.3) { dot(g, -w + tw * 1.4, y1 - hL * 0.5, 2.6, 1.7, C.deep, 0.6); }
    g.restore();
    line(g, [[-w * 0.4, y1 + 8, 0.4], [1, y1 + 11, 3], [w * 0.42, y1 + 7.6, 0.4]], C.ink);
  }
  function whistle(g, t, on) { M.piped.draw(g); const q = on ? t * 46 : t * 2; dot(g, 74 + Math.cos(q) * 6 * on, 29 + Math.sin(q) * 6 * on, 9, 9, C.hot); }

  function face(g, t, s, p, c) {
    const { eye, dark, big, m, puff, flab } = c, jawDrop = Math.max(0, m.open - 22) * 0.72, jaw = (x, y, o) => { const k = smooth(40, 92, y), b = Math.exp(-Math.pow((y - 50) / 26, 2)) * puff * clamp((Math.abs(x) - 18) / 40); o[0] = x * (1 + jawDrop * 0.002 * k) + Math.sign(x) * 34 * b; o[1] = y + jawDrop * k + flab * k * 0.7; };
    const tall = dark ? 1.3 : 1, w = (x, y, o) => { const d = clamp((-y - 50) / 70); o[0] = x * (dark ? 1 + 0.2 * d : 1) - c.sway * d; o[1] = -50 + (y + 50) * tall * (1 - clamp(c.bob * 0.012, -0.2, 0.2) * d); };
    const flesh = dark ? C.deep : SKIN, skull = dark ? M.ball : M.head, ear = dark ? 76 : 53; M.hair.draw(g, C.pale, C.ink, w); M.hairSh.fill(g, C.ink, w);
    for (const f of [-1, 1]) at(g, f * ear, 6, f * (0.06 + clamp(c.bob * 0.01, -0.2, 0.2)), f, () => { if (big <= 0.02) M.ears[flesh].draw(g); else M.ears.live(g, flesh); }, 1);
    skull.draw(g, flesh, C.ink, jaw); skull.within(g, () => { if (dark) { M.seams.fill(g, C.ink, jaw); M.ballSh.fill(g, C.ink, jaw); M.ballFe.fill(g, C.ink, jaw); M.ballRim.fill(g, flesh, jaw); dot(g, -57, -16, 9, 18, C.pale, 0.5); } else { at(g, Math.max(0, m.w - 34), 0, 0, 1, () => { M.headSh.fill(g, C.ink, jaw); M.headFe.fill(g, C.ink, jaw); }); M.headRim.fill(g, flesh, jaw); M.stubble.fill(g, C.ink, jaw); } }, jaw); if (!dark) M.bags.fill(g, C.ink); if (m.w < 30 && puff < 0.4) M.folds.fill(g, C.ink, jaw);        // a wide mouth has no room for folds, a full one has none
    if (!dark && p.ang > 0.45 && p.brow[0] < 8) M.vein.fill(g, C.ink);
    if (puff > 0.4) for (const f of [-1, 1]) { line(g, [[f * 60, 30, 0.6], [f * 86, 44, 4], [f * 80, 70, 0.6]], C.ink); }
    for (const [i, x, f] of [[0, -21, 1], [1, 21, -1]]) bead(g, x, 0, f, { open: p.eye[i], iris: p.iris, ang: p.ang, look: eye, cross: p.cross }, dark);
    if (big <= 0.02) M.noses[flesh].draw(g); else M.noses.live(g, flesh);          // up close he is painted, not stamped
    // one eyebrow. it does both sides
    const b = p.brow, y = -17 - b[0] * 0.7 + b[1] * 7, a = b[1] * 13; line(g, [[-45, y - a * 0.55 - 2, 3], [-26, y - a * 0.5 - 6, 12], [-6, y + a * 0.6, 11], [6, y + a * 0.6, 11], [26, y - a * 0.5 - 6, 12], [45, y - a * 0.55 - 2, 3]], C.ink);
    bawl(g, m, t, big);
    const down = p.slip, bw = dark || down ? (x, y, o) => { o[0] = x * (dark ? 1.12 : 1); o[1] = y + down * (9 + x * 0.13); } : null; M.band.draw(g, C.pale, C.ink, bw); M.bandLn.fill(g, C.deep, bw); if (dark) for (const d of [-1, 1]) line(g, [[d * 60, -38, 0.6], [d * 68, -31, 4], [d * 80, -32, 0.6]], C.ink);
    if (p.gulp > 0.05) tweet(g, t, m, p.gulp, dark ? 1 : 0);
    else if (p.pipe > 0.5 && !(M.fly < 1)) at(g, 3, m.top + 6, 0.16 + (c.on ? Math.sin(t * 70) * 0.05 : 0), 0.72 + (c.on ? 0.06 * Math.sin(t * 55) : 0), () => whistle(g, t, c.on ? 1 : 0));
    if ((p.bead || 0) > 0.1) { const u = (t * 0.42) % 1, r = 6.4 * p.bead * Math.min(1, u * 5); tear(g, (dark ? -78 : -52) - 6 * Math.sin(u * 2.6), -16 + 92 * inCubic(clamp((u - 0.22) / 0.7)), r * (u > 0.94 ? (1 - u) * 16 : 1), Math.PI / 2, C.pale, C.ink); }
    sweat(g, t, p.sweat, C.pale, C.ink, dark ? 82 : 62, -30);
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-21, 0, 14], [21, 0, 14]], mouth: [0, m.top - 1, Math.max(22, m.w * 0.9)], chin: [0, 102 + jawDrop], brow: [0, -42, 30], top: [0, -62, 46, 42], k: 0.72 });
  }
  /* very small, for something that size. up: his other head is so much larger that the word would end behind his hand, so there it stands higher */
  function tweet(g, t, m, k, up) {
    const q = Math.floor(t * 9) % 2, x = 34, y = m.top + 8, z = 0.7 + 0.5 * k; for (let i = 0; i < 3; i++) { const a = -0.5 + i * 0.5; line(g, [[14 + Math.cos(a) * 6, y - 1 + Math.sin(a) * 6, 0.5], [14 + Math.cos(a) * 13, y - 1 + Math.sin(a) * 13, 3.6], [14 + Math.cos(a) * 22, y - 1 + Math.sin(a) * 22, 0.4]], C.ink); }
    at(g, x + 44 - 5 * up, y - 4 - q * 2 - 13 * up, -0.1 + q * 0.04 - 0.14 * up, z, () => { g.beginPath(); g.moveTo(-38, 3); g.lineTo(-26, -4); g.lineTo(-24, -17); g.lineTo(38, -19); g.lineTo(40, 14); g.lineTo(-24, 15); g.lineTo(-26, 6); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.pale; g.fill(); say(g, 'tweet', 7, -1, 24, 0, C.ink); });
  }

  function boss(g, t, s) {
    const p = narrow(posture(t, s), 'hand', 'elbow'), e = s.enraged, dark = e > 0.5, jig = s.calm ? 0 : 1, blow = s.hurt * s.hurt, lunge = clamp(p.lunge, -0.2, 1), tender = p.tender, big = clamp(lunge);
    const heave = Math.max(0, p.heave) * (1 - big) * (s.calm ? 0.4 : 1) * (1 + e * 0.35), b0 = t * BEATS, hop = Math.abs(Math.sin(b0)), land = Math.pow(1 - hop, 3), air = p.chest + 0.25 * hop * heave; M.wind = p.wind * jig;
    g.save(); g.translate(noise1(t * 40, 6) * 14 * blow * jig, p.sink - 5 * blow);
    // ---- the triangle
    const gust = M.wind; g.save(); g.translate(0, 60); g.rotate(p.tilt + Math.sin(b0 * 0.5) * 0.012 * heave); const fx = (1 + 0.05 * air) * (1 + land * 0.022 * heave) * (1 - 0.08 * p.deflate + 0.03 * p.deflate * Math.sin(t * 40)), fy = (1 + 0.09 * air - land * 0.045 * heave) * (1 - 0.42 * p.deflate); g.scale(fx, fy); g.translate(0, -60);
    if (e < 0.4) {
      const wob = p.deflate > 0.02 || blow > 0.05 || gust > 0.2 ? (x, y, o) => { const k = p.deflate * 9 + blow * 12 + Math.max(0, gust) * 5; o[0] = x + Math.sin(y * 0.05 + t * 21) * k; o[1] = y + Math.cos(x * 0.04 + t * 17) * k * 0.8; } : null;
      if (wob || Stage.view.r + 60 > M.wide || Math.abs(p.tilt) > 0.15) zipped(g, wob); else M.zipped.draw(g); at(g, 2, -170, Math.sin(b0 - 1) * 0.2 * heave, 1, () => M.pull.draw(g, C.accent, C.ink));
    } else heap(g, t, s, e, heave, p.deflate);
    if (e > 0.1 && e < 0.5) for (let i = 0; i < 7; i++) { const x = -260 + i * 88, k = clamp((e - 0.1) * 4 - i * 0.05) * (1 + 0.14 * Math.sin(t * 22 + i * 2)); if (k > 0.05) at(g, x, -110 + 24 * Math.sin(i * 2), 0, k, () => A.balls[0][0].draw(g)); }         // something is trying to get out
    // medal, whistle, on their cords, both late
    const push = Math.sin(b0 * 0.5) * 0.1 * heave + p.tilt * 2 + p.turn * 0.3 - gust * 0.22, wm = M.medalSwing(t, push) - push * 0.4;
    if (p.hold !== 4 && p.hold !== 3 && s.mood !== 'hurt' && big < 0.12) at(g, -140, -224, wm + 0.04, 1.34 * (1 + tender * 0.1), () => { g.translate(0, 48); M.medal.draw(g); if (tender > 0.6) { const q = (t * 1.6) % 1, k = Math.sin(q * Math.PI), x = 27, y = -27; g.fillStyle = C.pale; for (const [a, c] of [[17, 3.4], [3.4, 17]]) { g.beginPath(); g.moveTo(x - a * k, y); g.lineTo(x, y - c * k); g.lineTo(x + a * k, y); g.lineTo(x, y + c * k); g.fill(); } } });
    const teeth = p.pipe > 0.5 && !(p.gulp > 0.05); if (M.bit !== teeth) { M.bit = teeth; M.bitAt = t; } if (t < M.bitAt) M.bitAt = -1; const trip = clamp((t - M.bitAt) / (teeth ? 0.09 : 0.2)), fly = t < M.bitAt || M.bitAt < 0 ? 1 : trip; M.fly = teeth ? fly : 1;
    if ((p.pipe < 0.5 && p.size < 1.8) || (teeth && fly < 1)) { const drop = -hop * 12 * heave, sw = M.hang(t, push * 1.6 + blow * 0.5) - push * 0.5, py = -112 + (M.bob(t, drop) - drop) * 0.9, u = teeth ? 1 - fly * fly : fly * fly, held = p.hold === 5, X = held ? p.hand[0] - 44 : lerp(p.x + 6, -28 + sw * 60, u), Y = held ? p.hand[1] - 62 : lerp(-262 + p.y + 58 * p.size, py, u); line(g, [[-40, -236, 4], [lerp(-40, X, 0.5) + 8, lerp(-236, Y, 0.55), 5], [X, Y - 14, 4]], C.ink); line(g, [[44, -236, 4], [lerp(44, X, 0.5) + 4, lerp(-236, Y, 0.55), 5], [X + 8, Y - 14, 4]], C.ink); if (!held) at(g, X, Y, 0.34 + sw + (1 - u) * (teeth ? -0.3 : 1.2) * Math.sin(u * Math.PI), lerp(0.76 * p.size, 0.92, u), () => whistle(g, t, 0)); }
    g.restore();

    // ---- the head, small, then not
    const m = { ...p.mouth }, yell = clamp(p.yell) * (1 - tender); if (yell > 0.01) { m.teeth = lerp(m.teeth, 0, Math.min(1, yell * 2.4)); m.open = lerp(m.open, 16 + 22 * yell * (0.86 + 0.14 * Math.sin(t * 23)), Math.min(1, yell * 2.4)); m.smile = lerp(m.smile, -7, yell); }
    m.open += s.talk * 22 * Math.abs(Math.sin(t * 12)) * (p.pipe > 0.5 ? 0 : 1) * (1 - big); if (p.pipe < 0.5) m.teeth *= 1 - clamp(s.talk * 2);
    const size = p.size * (1 + (dark ? 0.16 : 0) - blow * 0.06) * (lunge < 0 ? 1 + lunge : lerp(1, 5.2, lunge)), my = m.top + m.open * 0.5, hx = p.x + Math.sin(b0 * 0.5) * 7 * heave + noise1(t * 34, 2) * 10 * blow * jig + big * Math.sin(t * 31) * 4 * jig, hy0 = -262 + p.y - hop * 10 * heave + land * 6 * heave - 14 * air + p.deflate * 14 - (s.beat || 0) * 4 + (dark ? 6 : 0), hy = lerp(hy0 + F.below(hy0, 134 * size) * clamp(p.low) * smooth(2, 1.5, p.size), -186 - my * 5.2, big), turn = p.turn + Math.sin(b0 * 0.5) * 0.06 * heave;
    const see = M.look(s, t, hx, hy), eye = { x: lerp(see.x, p.lead[0], p.lead[2]), y: lerp(see.y, p.lead[1], p.lead[2]) }, shut = (blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' && s.mood !== 'crossed') || (M.pose.since > 0.02 && M.pose.since < 0.12 && MANBLINKS[M.pose.mood]) || (s.mood === 'idle' && !big && (t % 4.3) < 0.11);
    const sway = clamp((hx - M.tipX(t, hx)) / size, -26, 26) + gust * 14, bob = clamp((hy0 - M.tipY(t, hy0)) / size, -16, 16), flab = clamp(M.jowl(t, hy0) - hy0, -8, 8) / size;
    g.save(); g.translate(hx, hy); g.rotate(turn * (1 - big)); g.scale(size * (1 + 0.03 * land * heave), size * (1 - p.chin * 0.05 - 0.04 * land * heave)); face(g, t, s, { ...p, eye: shut ? [0, 0] : p.eye }, { eye, dark, big: lunge, m, puff: p.puff * (1 + 0.05 * Math.sin(t * 47) * (1 - p.still)), on: p.pipe > 1.5, sway, bob, flab }); g.restore();
    if (lunge > 0.6 && jig) for (let i = 0; i < 8; i++) { const u = (t * 1.9 + i / 8) % 1, a = i / 8 * TAU + 0.4, r = 70 + u * 230; tear(g, Math.cos(a) * r, -170 + Math.sin(a) * r * 0.8 + u * u * 80, 9 * (1 - u * 0.5), a, C.pale, C.ink); }
    if (gust < -0.15) for (let i = 0; i < 8; i++) { const u = 1 - (t * 1.7 + i * 0.37) % 1, a = -0.3 + i * 0.19, r = 104 + u * 150, z = -gust * Math.sin(u * Math.PI); if (z < 0.2) continue; line(g, [[hx + 16 + Math.cos(a) * r, hy + 56 + Math.sin(a) * r * 0.9, 0.6 * z], [hx + 16 + Math.cos(a) * (r + 22 * z), hy + 56 + Math.sin(a) * (r + 22 * z) * 0.9, 11 * z], [hx + 16 + Math.cos(a) * (r + 60 * z), hy + 56 + Math.sin(a) * (r + 60 * z) * 0.9, 0.6 * z]], C.pale); }      // every bit of air in the building
    if (p.use < 0.5) finger(g, t, p, heave, M.pose.mood === 'idle' ? 1 - (p.bead || 0) : 0, dark); else otherHand(g, t, p, heave, dark);
    g.restore();
    M.bench.fill(g, C.ink);
  }
  function zipped(g, wob) { M.jacket.draw(g, C.deep, C.ink, wob); M.jacket.within(g, () => { M.stripes.fill(g, C.pale, wob); M.jacketSh.fill(g, C.ink, wob); M.jacketFe.fill(g, C.ink, wob); M.jacketRim.fill(g, C.deep, wob); }, wob); M.jacketLn.fill(g, C.ink, wob); M.tee.fill(g, C.pale); M.collar.forEach((c) => c.draw(g, C.deep, C.ink)); }
  const MANBLINKS = { idle: 1, smug: 1, think: 1, windup: 1, tender: 1 };
  /* phase two. the windbreaker was holding him together */
  function heap(g, t, s, e, heave, out) {                               // out 0..1: practice is over, everybody leaves
    if (out < 0.3) { g.fillStyle = C.ink; g.beginPath(); g.moveTo(-470, 120); g.quadraticCurveTo(-440, -150, -60, -270); g.lineTo(60, -270); g.quadraticCurveTo(440, -150, 470, 120); g.fill(); }
    M.pile.forEach(([x, y, r, c, k], i) => { if (out > 0) { const u = clamp(out * 1.5 - (i % 5) * 0.09) * 1.15, d = x < 0 || (!x && i & 1) ? -1 : 1; x += d * (60 + (i % 4) * 90) * u; y += -300 * u * (1 - u) * (0.6 + (i % 3) * 0.4) + Math.max(0, 40 - y) * u * 1.1; } const born = outBack(clamp((e - 0.4 - i * 0.012) * 6)), u = t * 3.4 + i * 1.7, puff = 1 + 0.05 * Math.sin(u) + (Math.floor(t * 1.3 + i * 0.37) % 7 === 0 ? 0.13 * Math.abs(Math.sin(t * 13)) : 0) + s.hurt * 0.14 * Math.sin(t * 40 + i); at(g, x + Math.sin(u * 0.7) * 3, y + Math.cos(u * 0.6) * 3, Math.sin(u * 0.3) * 0.25, r / 50 * born * puff, () => A.balls[c][k].draw(g)); });
    M.rags.forEach((f, i) => f.draw(g, C.deep, C.ink, (x, y, o) => { o[0] = x + Math.sin(t * 5 + y * 0.03 + i) * 5; o[1] = y; }));
  }
  /* two pale stripes down a sleeve, at shares a and b of its width. bend: they come out of the elbow, and begin as a point */
  const piping = (g, u, N, a, b, w, bend) => { const R = F.ruler(u, N); for (const off of [a, b]) line(g, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const [x, y, v, nx, ny] = R.at(R.all * i / 7); return [x + nx * v * off, y + ny * v * off, bend ? w * smooth(-0.1, 3, R.all * i / 200) : w]; }), C.pale); };
  const MEAT = { fill: SKIN, ink: C.ink, hi: C.pale }, NAILED = { ...MEAT, nail: C.pale, nails: true }, SHOULDER = [334, -128];
  /* without the sleeve an arm is a row of dodgeballs that has been told to look like an arm. q: [x, y, r, color, stitching], the shoulder first */
  function string(g, t, q) { q.forEach(([x, y, r, c, k], i) => at(g, x, y, Math.sin(t * 2.3 + i * 1.9) * 0.16, r / 50 * (1 + 0.045 * Math.sin(t * 8 + i * 1.3)), () => A.balls[c][k].draw(g))); }
  /* the finger: down over the desk, at you and at your page. Every poke goes where it points */
  function finger(g, t, p, heave, idle, dark) {
    const j = p.jab, k = (t * 1.3) % 3, poke = idle * heave * (k < 1.6 ? Math.pow(Math.max(0, Math.sin(k / 0.8 * Math.PI * 2)), 6) : 0), z = j[3] * (1 + 0.08 * poke), a = -0.78 - j[2] + Math.sin(t * 1.7) * 0.03, c = Math.cos(a), d = Math.sin(a), x = j[0] + tight() - poke * 15 * c, y = j[1] - poke * 15 * d + Math.sin(t * BEATS - 0.5) * 5 * heave, S = SHOULDER;
    const W = [x + 78 * z * c, y + 78 * z * d], E = [lerp(S[0], W[0], 0.45) + 8, lerp(S[1], W[1], 0.45) - 26];
    if (dark) string(g, t, [[S[0], S[1], 66, 0, 1], [E[0], E[1], 60, 0, 0], [lerp(E[0], W[0], 0.55), lerp(E[1], W[1], 0.55), 54, 0, 1]]);
    else tube(g, [[S[0] + 90, S[1] + 10, 130], [E[0], E[1], 126], [W[0] + 8 * c, W[1] + 8 * d, 84 * z]], C.deep, { w: [3.4, 9.5], ink: C.ink, blunt: 0.3, shade: 1.2, inside: (q, u, N) => { piping(q, u, N, -0.24, -0.08, 9); lick(q, u, N, C.ink, 0.42); } });
    at(g, W[0], W[1], a - Math.PI / 2, z, () => wrap(g, 0, 0, 0, 40, C.pale, C.deep, C.ink));
    at(g, x, y, a, z, () => {
      // thumb, the back of the hand, three fingers folded away, and the one that means you
      tube(g, [[46, -22, 34], [10, -52, 33], [-32, -58, 28]], SKIN, { w: [2.4, 7], ink: C.ink, blunt: 1.1 }); at(g, -34, -60, -1.6, 0.8, () => nail(g, C.pale, C.ink));
      M.point.draw(g, SKIN, C.ink); M.point.within(g, () => M.pointSh.fill(g, C.ink));
      for (const [fy, fx, w] of [[45, -38, 27], [22, -50, 29], [-3, -54, 30]]) tube(g, [[0, fy - 5, w], [(fx - 6) / 2, fy - 3, w * 1.08], [fx, fy, w * 1.04]], SKIN, { w: [2.4, 6.4], ink: C.ink, blunt: 0.95, root: 36, shade: 1.6, inside: (q, u, N) => lick(q, u, N, C.ink, 0.1) });
      tube(g, [[-4, -27, 33], [-60, -30, 34], [-119, -28, 33]], SKIN, { w: [2.6, 7.5], ink: C.ink, blunt: 1.12, root: 34, shade: 1.5, inside: (q, u, N) => lick(q, u, N, C.ink, 0.14) }); at(g, -120, -32, -Math.PI / 2, 1, () => nail(g, C.pale, C.ink)); line(g, [[-70, -42, 0.6], [-75, -33, 3.4], [-73, -24, 0.6]], C.ink);
      if (poke > 0.5) for (let i = -1; i < 2; i++) { const b = Math.PI + i * 0.6; line(g, [[-122 + Math.cos(b) * 34, -28 + Math.sin(b) * 34, 0.6], [-122 + Math.cos(b) * 46, -28 + Math.sin(b) * 46, 6], [-122 + Math.cos(b) * 64, -28 + Math.sin(b) * 64, 0.5]], C.pale); }
    });
  }
  function otherHand(g, t, p, heave, dark) {
    const [x, y0] = p.hand, y = y0 + Math.sin(t * BEATS - 0.6) * 5 * heave, [ex, ey] = p.elbow, c = Math.cos(p.wrist), d = Math.sin(p.wrist), S = [SHOULDER[0], SHOULDER[1] + 150 * p.deflate], h = p.hold, z = 1.42;
    /* whatever he holds is really in his hand (F.hold): where that is, how it is turned, how big, and where the hand ends. The sleeve goes there */
    const G = h ? GRASP[h] : null, ga = G ? G.a + G.lean * p.wrist : 0, gc = Math.cos(ga), gd = Math.sin(ga), gx = h === 5 ? x - 50 : G ? x + c * G.x - d * G.y : 0, gy = h === 5 ? y - 46 : G ? y + d * G.x + c * G.y : 0, W = G ? [gx + G.k * (gc * G.o.wrist[0] - gd * G.o.wrist[1]), gy + G.k * (gd * G.o.wrist[0] + gc * G.o.wrist[1])] : [x - d * 34, y + c * 34];
    const grasp = (part) => { G.o.part = part; if (h === 1) G.o.press = 2.6 * (Math.floor(t * 2.2) % 2); at(g, gx, gy, ga, G.k, () => (G.how === 'nip' ? nip : F.hold[G.how] || G.how)(g, NAILED, G.o)); }, cuff = () => wrap(g, W[0], W[1], ga + G.cuff, 33, C.pale, C.deep, C.ink);       // the thumb on the stopwatch presses, and presses
    if (dark) string(g, t, [[S[0], S[1], 66, 0, 1], [lerp(S[0], ex, 0.55), lerp(S[1], ey, 0.55), 60, 0, 0], [ex, ey, 58, 0, 1], [lerp(ex, W[0], 0.4), lerp(ey, W[1], 0.4), 50, 0, 0], [lerp(ex, W[0], 0.76), lerp(ey, W[1], 0.76), 42, 0, 1]]);
    else {
      const bump = p.flex > 0.05 ? () => { const k = p.flex * (1 + 0.16 * Math.max(0, Math.sin(t * 5))), bx = lerp(S[0], ex, 0.6) - 26, by = lerp(S[1], ey, 0.6) - 50; dot(g, bx + 1, by + 1, 50 * k + 7, 42 * k + 7, C.ink, 0.6); dot(g, bx, by, 50 * k, 42 * k, C.deep, 0.6); line(g, [[bx - 32 * k, by - 4, 0.8], [bx - 14, by - 26 * k, 8], [bx + 20 * k, by - 24 * k, 0.8]], C.pale); for (let i = -1; i < 2; i++) { const a = -2.1 + i * 0.42, r = 62 * k; line(g, [[bx + Math.cos(a) * r, by + Math.sin(a) * r, 0.6], [bx + Math.cos(a) * (r + 14), by + Math.sin(a) * (r + 14), 7], [bx + Math.cos(a) * (r + 32), by + Math.sin(a) * (r + 32), 0.5]], C.accent); } } : null;
      limb(g, [[S[0] + 24, S[1] - 8, 128], [lerp(S[0], ex, 0.5) + 6, lerp(S[1], ey, 0.5), 126], [ex, ey, 116]], [[ex, ey, 116], [lerp(ex, W[0], 0.5) + 8, lerp(ey, W[1], 0.5) + 6, 102], [W[0], W[1], 70]], C.deep, C.ink, { w: [3.2, 9.5], sleeve: bump, under: (q, u, N, i) => piping(q, u, N, -0.24, -0.08, 9, i) });
    }
    if (G) { grasp('behind'); if (G.how !== 'nip') cuff(); if (h === 5) at(g, x - 40, y - 56, -0.42, -0.96, () => whistle(g, t, 0), 0.96); if (h === 1) at(g, gx, gy, p.wrist - 0.85, 1.28 * z, () => clock(g, t, 1)); }
    else wrap(g, W[0], W[1], p.wrist, 34, C.pale, C.deep, C.ink);
    if (h === 2) at(g, gx, gy, p.wrist, z, () => { g.fillStyle = C.ink; g.rotate(-0.05); g.fillStyle = C.ink; g.fillRect(-46, -76, 63, 87); g.fillStyle = C.accent; g.fillRect(-42.5, -72.5, 56, 80); });
    if (h === 4) at(g, x, y, p.wrist + Math.sin(t * 33) * 0.02, 1, () => {          // he had it ready
      g.fillStyle = C.ink; g.fillRect(-13, -190, 18, 218); g.fillStyle = C.pale; g.fillRect(-9, -186, 10, 210); at(g, -8, -184, -0.05, 1, () => { const q = (e, c) => { g.beginPath(); g.moveTo(-80 - e, -42 - e); g.lineTo(68 + e, -46 - e); g.lineTo(72 + e, 42 + e); g.lineTo(-76 - e, 46 + e); g.closePath(); g.fillStyle = c; g.fill(); }; q(7, C.ink); q(0, C.accent); at(g, -3, 1, -0.03, 1, () => say(g, 'YIKES!', 0, 0, 39, 0, C.ink, 'Thick'), 1.62); });
    });
    if (h === 3) at(g, x - 8, y - 66, Math.sin(t * 2.2) * 0.16, 1.4, () => { g.translate(0, 53); M.medal.draw(g); });
    if (G) { grasp('front'); if (G.how === 'nip') cuff(); } else at(g, x, y, p.wrist, z, () => fingers(g, p.fingers, MEAT, c > 0.3, { long: 0.86, slim: 1.2, fat: 1.12 }));
  }
  /* The stopwatch: it lies deep in his palm, the palm to us, four fingertips curled over the top of it and the thumb gripping it from below. The button looks out beside the forefinger.
     0,0 is the middle of the thing. tips: [x, y, angle it comes from], the forefinger first. thumb: from the palm to its tip. All of it in hand units */
  function shows(g, S, o) {
    const D1 = F.hold.digit, k = o.slim || 1, T = [20, 21, 20, 17.5];
    if (o.part !== 'front') {
      for (let i = 3; i >= 0; i--) { const [x, y, a] = o.tips[i], c = Math.cos(a), d = Math.sin(a); D1(g, [[x - 12 * c, y - 12 * d, T[i] * k], [x + 9 * c, y + 9 * d, T[i] * k]], S, { bare: 1, root: 0 }); }
      tube(g, [[o.wrist[0], o.wrist[1], 42 * k], [lerp(o.wrist[0], o.palm[0], 0.55), lerp(o.wrist[1], o.palm[1], 0.55), 52 * k], [o.palm[0], o.palm[1], 66 * k]], S.fill, { w: [1.3, 4.2], ink: S.ink });
      return;
    }
    for (let i = 3; i >= 0; i--) { const [x, y, a] = o.tips[i], c = Math.cos(a), d = Math.sin(a), l = o.deep[i]; D1(g, [[x + 8 * c, y + 8 * d, T[i] * k], [x - l * 0.4 * c, y - l * 0.4 * d, T[i] * k], [x - l * c, y - l * d, T[i] * k * 0.9]], S, { root: 0, round: 1 }); }
    D1(g, o.thumb.map(([x, y, w], i) => [x, y - (i === 3 ? (o.press || 0) : 0), w * k]), S, { root: 30 });
  }
  /* The yellow card, as a referee shows it. We see the back of the hand: the bent forefinger lies in front and presses on the corner of the card, the thumb is behind it and hardly to be seen, the other three are folded into the fist below, and the card stands up free out of the hand. 0,0 is where the forefinger presses */
  function booked(g, S, o) {
    const D1 = F.hold.digit, w = o.wrist;
    if (o.part !== 'front') {
      D1(g, [[32, 82, 30], [18, 58, 25], [7, 34, 21.5], [3, 12, 18]], S, { bare: 1, root: 20 });
      tube(g, [[w[0], w[1], 46], [lerp(w[0], 44, 0.45), lerp(w[1], 52, 0.45), 62], [45, 46, 64]], S.fill, { w: [1.3, 4.2], ink: S.ink });
      return;
    }
    for (const [x0, y0, x1, y1, z] of [[50, 82, 18, 73, 19], [54, 64, 12, 53, 22], [56, 44, 13, 31, 23]]) D1(g, [[x0, y0, z * 0.96], [(x0 + x1) / 2, (y0 + y1) / 2 - 1.5, z * 1.04], [x1, y1, z * 0.94]], S, { root: 30, bare: 1 });
    D1(g, [[59, 40, 27], [52, 15, 25.5], [26, 2, 22], [-7, 1, 18]], S, { root: 34 });
  }
  /* stopwatch: shows(). card: booked(). medal: between thumb and finger (nip). his own whistle too. sign: a fist round the stick
     x y from the pose's hand, a turn, lean how much of the pose's wrist, k size, cuff the turn of the cuff */
  const GRASP = {
    1: { how: shows, x: 7, y: -104, a: 0, lean: 1, k: 1.42, cuff: -0.12, o: { tips: [[-20.2, -39.6, -2.04], [-0.8, -44.5, -1.59], [18.8, -40.3, -1.13], [34.1, -28.6, -0.70]], deep: [8, 9, 9, 7], palm: [14, 18], thumb: [[36, 47, 28], [13, 55, 26], [-8, 49, 22], [-9, 32, 17.5]], wrist: [37, 79] } },
    2: { how: booked, x: -14, y: -93, a: 0, lean: 1, k: 1.3, cuff: 0, o: { wrist: [38, 112] } },
    3: { how: 'nip', x: -8, y: -68, a: -0.8, lean: 0, k: 1.36, cuff: 0.62, o: { slim: 1.08, wrist: [14, 92] } },
    4: { how: 'shaft', x: -4, y: -48, a: 0, lean: 1, k: 1.46, cuff: -0.3, o: { r: 6.5, slim: 1.06, knob: 26, wrist: [38, 62] } },
    5: { how: 'nip', x: 0, y: 0, a: 0, lean: 0, k: 1.36, cuff: -0.5, o: { slim: 1.08, wrist: [66, 74] } },
  };
  /* the stopwatch. local 0,0 is the middle of its face. k size */
  function clock(g, t, spin) {
    g.fillStyle = C.ink; g.fillRect(-8, -46, 16, 14); dot(g, 23, -29, 7, 7, C.ink); dot(g, 0, 0, 35, 35, C.ink); dot(g, 0, 0, 31, 31, C.accent); dot(g, 0, 0, 25, 25, C.ink); dot(g, 0, 0, 23.4, 23.4, C.pale); g.fillStyle = C.accent; g.fillRect(-5, -43, 10, 9);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; line(g, [[Math.cos(a) * 24, Math.sin(a) * 24, 3.6], [Math.cos(a) * 16, Math.sin(a) * 16, 3.6]], C.ink); }
    const a = Math.floor(t * 8 * spin) / 8 * TAU * 0.5; line(g, [[-Math.cos(a) * 6, -Math.sin(a) * 6, 4], [Math.cos(a) * 17, Math.sin(a) * 17, 2]], C.hot); dot(g, 0, 0, 3, 3, C.ink);
  }

  /* his left arm is planted on your page, on its fingertips. he is doing push-ups with it */
  function bossHand(g, t, s) {
    const p = posture(t, s), v = Stage.view, q = v.side ? corner(66, 2) : corner(104, 0), dark = s.enraged > 0.5, up = smooth(0, 1, s.lift); if (up > 0.985) return;          // across he lies beside your heart, and a little smaller, so that he does not cover his own medal
    const rep = Math.max(0, p.pump) * (1 - clamp(p.lunge)), dip = (0.5 - 0.5 * Math.cos(t * 3.1)) * rep + p.grip * 0.25 + s.hurt * 0.5, ky = -92 + dip * 14;
    g.save(); g.translate(q.x - up * (v.side ? Math.max(210, q.x - v.l + 110) : 210) - (p.sink ? p.sink * 0.4 : 0), q.y - up * 300 + (p.sink ? -p.sink * 0.1 : 0)); g.rotate(-0.4 * up); if (v.side) g.scale(0.84, 0.84);
    const K = clamp(up * 3);
    // forearm, from the shoulder that is off the edge of the picture
    if (dark) string(g, t, [[-330, -190 + dip * 20, 78, 0, 0], [-246, -156 + dip * 22, 66, 0, 1], [-172, -122 + dip * 24, 56, 0, 0], [-112, ky - 34, 48, 0, 1]]);
    else tube(g, [v.side ? [-620, -302 + dip * 20, 160] : [-330, -196 + dip * 20, 150], [-210, -152 + dip * 24, 138], [-96, ky - 34, 100], [-64, ky - 16, 80]], C.deep, { w: [4, 10], shade: 1, ink: C.ink, blunt: 0.4, inside: (c, u, N) => { piping(c, u, N, -0.34, -0.18, 11); F.combed(c, u, N, 0.02, C.ink, 11); } });
    wrap(g, -74, ky - 24, -0.98, 48, C.pale, C.deep, C.ink);
    clasp(g, M.paw, MEAT, { bend: dip, lift: () => K, off: K, shadow: 1 - K, nail: C.pale });
    if (rep > 0.6 && dip > 0.93) for (const x of [-110, 128]) line(g, [[x, -14, 0.6], [x + Math.sign(x) * 12, -22, 5], [x + Math.sign(x) * 26, -26, 0.5]], C.ink);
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

  /* ================================================================ LINE UP  (page space)
     He blows, and a ball comes down every row: whoever stands first is out. Telegraph: the balls are waiting at the side they will come from, and everybody who would be hit stands in a ring.
     attack: seconds from the start of the attack mood. blow is the whistle, ball the first one that leaves, fly how long it takes. */
  const LINEUP = { dur: 1.3, blow: 0.22, ball: 0.34, step: 0.045, fly: 0.13 };
  /* one ball for each of them. From both sides the last one in the row gets his from the other end. d: which way it goes, x: where it waits */
  const lanes = (a) => { const P = a.plan || {}; return a.cells.map((c) => { const row = a.cells.filter((q) => q.r === c.r), left = P.both && row.length > 1 ? c.c === Math.min(...row.map((q) => q.c)) : P.side !== 'right'; return { c, d: left ? 1 : -1, x: left ? a.x0 - 24 : a.x0 + a.size * a.cols + 22 }; }); };
  function target(g, c, t, near) {
    const z = c.size, r = z * 0.45, a = Stage.calm ? 0.4 : t * (near ? 1.5 : 0.6); g.lineCap = 'butt'; for (const [w, col, e] of [[z * 0.115, C.ink, 0.05], [z * 0.065, C.hot, 0]]) { g.strokeStyle = col; g.lineWidth = w; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(c.x, c.y, r, a + k * Math.PI / 2 - e, a + k * Math.PI / 2 + 1.06 + e); g.stroke(); } }
  }
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1; lanes(a).forEach(({ c, d, x }, i) => { const r = Math.min(19, c.size * 0.2), h = Stage.calm ? 0.3 : Math.abs(Math.sin(t * (near ? 6.4 : 3) + i * 0.9)); target(g, c, t, near); dot(g, x, c.y + r * 1.2, r * (1.05 - h * 0.35), r * 0.3, C.ink); rubber(g, x, c.y + r * 0.2 - h * r, r, t * (near ? 7 : 2.4) * d + i, BALLS[0], { squash: h < 0.16 ? 0.36 : 0, dir: Math.PI / 2 }); });
  }
  const attack = {
    dur: LINEUP.dur, hit: (LINEUP.ball + LINEUP.fly + 0.01) / LINEUP.dur,
    draw(g, p, a) {
      const T = LINEUP, t = p * T.dur, calm = Stage.calm, k0 = Stage.sceneToScreen(20, -150), W = Stage.screenToPage(k0.x, k0.y);
      if (t > T.blow && !calm) for (let r = 1; r >= 0; r--) {          // the whistle, as weather
        const u = (t - T.blow - r * 0.07) / 0.3; if (u <= 0 || u >= 1) continue; const R = 30 + 560 * outCubic(u), w = 34 * Math.pow(1 - u, 1.3); g.lineCap = 'butt'; for (const [e, c] of [[9, C.ink], [0, C.pale]]) { g.lineWidth = w + e; g.strokeStyle = c; g.beginPath(); g.ellipse(W.x, W.y, R, R * 0.92, 0, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke(); }
      }
      lanes(a).forEach(({ c, d, x }, i) => {
        const u = t - T.ball - Math.min(i, 8) * T.step, z = c.size, r = z * 0.3, hit = u - T.fly; if (hit < 0) target(g, c, t * 2, true);
        if (u < 0) { const back = clamp(t / T.ball), j = calm ? 0 : Math.sin(t * 60 + i) * 2 * back; rubber(g, x - d * 14 * back + j, c.y, Math.min(19, z * 0.2) * (1 + 0.3 * back), t * 14 * d, BALLS[0]); return; }
        if (hit < 0) { const q = u / T.fly, X = lerp(x - d * 14, c.x - d * r * 0.6, q * q); for (const o of [-0.7, 0, 0.7]) line(g, [[X - d * z * 1.7, c.y + o * r, 0.5], [X - d * z * 0.9, c.y + o * r, 10], [X - d * r, c.y + o * r, 0.6]], C.ink); rubber(g, X, c.y, r, t * 24 * d, BALLS[0], { squash: -0.22 }); return; }
        const die = clamp((hit - 0.12) / 0.18), pop = hit < 0.05 ? lerp(0.5, 1.15, hit / 0.05) : 1, sd = (a.seed || 1) * 3 + i * 17;
        if (die < 1) for (const [e, col] of [[1.18, C.ink], [1, C.pale]]) { g.beginPath(); for (let j = 0; j < 22; j++) { const q = j / 22 * TAU + sd, k = z * (j % 2 ? 0.36 : 0.62 + 0.14 * F.hash(j + sd)) * e * pop * (1 - die); g.lineTo(c.x + Math.cos(q) * k, c.y + Math.sin(q) * k); } g.closePath(); g.fillStyle = col; g.fill(); }
        const off = hit - 0.07, v = clamp(off / 0.5); if (v < 1) rubber(g, c.x - d * (r * 0.5 * (1 - v) + (off > 0 ? 150 * v : 0)), c.y - (off > 0 ? Math.sin(v * Math.PI * 0.8) * 190 - v * v * 330 : 0), r * (v > 0.8 ? (1 - v) * 5 : 1), t * -12 * d, BALLS[0], { squash: off < 0 ? 0.6 * (1 - hit / 0.07) : 0 });       // back where it came from, over the edge of the desk
      });
    },
  };

  /* ================================================================ */
  function build() { L = {}; buildHall(); buildDash(); buildArena(); buildCoach(); for (const k in L) if (k !== 'night' && k !== 'loud') L[k].paint(); [...H.sprites, ...A.sprites, ...M.sprites].forEach((s) => s.bake()); }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...H.sprites, ...A.sprites, ...M.sprites].forEach((s) => s.free()); H = D = A = M = L = null; }
  BT.Scenes = BT.Scenes || {};
  /* border: where black ends in the held pictures. A man in a blue suit, and the suit is black then; but under the suit his face is blue, and a face is paper */
  BT.Scenes.gym = { moods: ['crossed'], palette: C, build, free, classroom, student, studentHand, world, border: () => (A && A.dark ? [0.3, 0.345] : [0.365, 0.405]), paw: (side) => (side ? [0, 0.5] : [0.08, 0.42]), boss: F.back(boss), bossHand: F.back(bossHand), telegraph, attack, morphBeat };
})(window.BT = window.BT || {});

/* BLEEDTHROUGH: Chemistry. Molly, who no longer has eyebrows, and Dr. Meltdown, who no longer has a body. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, spatter, puff } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, combed, track, lay, corner } = F, Stage = BT.Stage;

  const C = { ink: '#0e1210', deep: '#6a2bb0', hot: '#ff7a1a', accent: '#8be01f', pale: '#eef7cf' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));

  /* force()(mood seconds, s): how hard the blow was, 0 a scratch .. 1. s.hurt falls by itself, so its top is remembered until the next one */
  function force() { let top = 0, last = 9; return (mt, s) => { if (mt < last) top = 0; last = mt; top = Math.max(top, s.hurt); return clamp((top - 0.35) / 0.6); }; }
  const kidHit = force(), docHit = force();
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
  const leaving = once(1.3);

  /* ================================================================ MOVING
     A pose says where everything belongs, WAY says how it gets there: [seconds it waits, how hard it is pulled, how soon it is quiet again (1: no
     overshoot), how far it goes the wrong way first]. When the mood changes, the distance between what is on screen and what the new pose wants is let
     go like a spring, every part by itself: eyes first, then the head, the elbow, the hand, and what is only hanging on last. 'cut' is for props */
  const WAY = {
    eyes: [0, 44, 0.9, 0], face: [0.03, 30, 0.6, 0], head: [0.035, 20, 0.48, 0.4], body: [0.055, 15, 0.52, 0.3], vessel: [0.05, 15, 0.42, 0.35], elbow: [0.015, 20, 0.6, 0.35], hand: [0.05, 19, 0.52, 0.5],
    fingers: [0.06, 28, 0.62, 0], loose: [0.09, 13, 0.24, 0.4], jelly: [0.05, 17, 0.26, 0.3], soft: [0, 17, 1, 0], cut: [0.03],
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
  /* a slow pulse: up from a to b, held, down from c to d */
  const pulse = (u, a, b, c, d) => smooth(a, b, u) * (1 - smooth(c, d, u));

  let R = null, M = null, W = null, D = null, L = null;                // room, Molly, world, doctor, layers
  let color = false;                                                  // which world we were last seen in: the page dressing has to match

  /* ================================================================ parts they share */
  /* one goggle lens with a wet eye behind it.
     e: look {x, y}, iris 0..1 of r, pupil 0..1 of iris, top / bot lids 0..1, ang slant (+ angry on the viewer's left, pass -ang on the right),
        flash 0..1 a slab of light wipes the eye out, screw squeezed shut, joy laughing shut, cross 0..1 both at the nose, side 1 | -1, crack 0..1. c: {ink, white, iris, lid, flash} */
  function lens(g, x, y, r, e, c) {
    dot(g, x, y, r + 1.5, r + 1.5, c.ink);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
    g.fillStyle = c.white; g.fillRect(x - r, y - r, r * 2, r * 2);
    if (e.joy > 0.5) {
      g.fillStyle = c.lid; g.fillRect(x - r, y - r, r * 2, r * 2); const k = r / 36; line(g, [[x - 25 * k, y + 12 * k, 2], [x - 13 * k, y - 7 * k, 9 * k], [x, y - 12 * k, 10 * k], [x + 13 * k, y - 7 * k, 9 * k], [x + 25 * k, y + 12 * k, 2]], c.ink); line(g, [[x - 14 * k, y + 20 * k, 0.5], [x, y + 16 * k, 2.4], [x + 14 * k, y + 20 * k, 0.5]], c.ink);
    } else if (e.screw > 0.5) {
      g.fillStyle = c.lid; g.fillRect(x - r, y - r, r * 2, r * 2); const d = e.side, k = r / 36;
      line(g, [[x - d * 24 * k, y - 16 * k, 3], [x + d * 2 * k, y - 3 * k, 8], [x + d * 17 * k, y + 2 * k, 10, 1], [x, y + 7 * k, 7.5], [x - d * 22 * k, y + 17 * k, 2]], c.ink);
    } else {
      const m = r * 0.4, z = e.cross || 0, px = x + lerp(e.look.x, e.side * 1.32, z) * m, py = y + lerp(e.look.y, 0.5, z) * m, ir = r * e.iris, pr = ir * e.pupil;
      dot(g, px, py, ir + 2.6, ir + 2.6, c.ink); if (c.iris !== c.ink) dot(g, px, py, ir, ir, c.iris); dot(g, px, py, pr, pr, c.ink);
      dot(g, px - ir * 0.36, py - ir * 0.42, ir * 0.27, ir * 0.24, c.white, -0.5); dot(g, px + ir * 0.4, py + ir * 0.46, ir * 0.12, ir * 0.12, c.white);
      const lid = (sgn, k, d) => {
        if (k < 0.02) return; const h = y - sgn * r + sgn * r * 2 * k, a = [x - r * 1.1, h - d], b = [x + r * 1.1, h + d], q = [x, h - sgn * r * 0.34];
        g.fillStyle = c.lid; g.beginPath(); g.moveTo(a[0], y - sgn * r * 1.2); g.lineTo(b[0], y - sgn * r * 1.2); g.lineTo(...b); g.quadraticCurveTo(...q, ...a); g.fill();
        g.strokeStyle = c.ink; g.lineWidth = sgn > 0 ? r * 0.2 : r * 0.11; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...q, ...b); g.stroke();
      };
      lid(1, e.top, (e.ang || 0) * r); lid(-1, e.bot, 0);
    }
    if (e.flash > 0.02) {
      const w = r * 2.6 * e.flash, z = x - r * 1.3 + w; g.fillStyle = c.flash; g.beginPath(); g.moveTo(z + r * 0.4, y - r * 1.1); g.lineTo(x - r * 1.4, y - r * 1.1); g.lineTo(x - r * 1.4, y + r * 1.1); g.lineTo(z - r * 0.5, y + r * 1.1); g.fill();
      if (e.flash > 0.6) { g.fillStyle = c.ink; for (const [o, q] of [[0.42, 0.1], [0.66, 0.2]]) { g.beginPath(); g.moveTo(x + r * o, y - r * 1.1); g.lineTo(x + r * (o + q), y - r * 1.1); g.lineTo(x + r * (o + q - 0.9), y + r * 1.1); g.lineTo(x + r * (o - 0.9), y + r * 1.1); g.fill(); } }
    } else line(g, [[x - r * 0.84, y - r * 0.1, 0.8], [x - r * 0.68, y - r * 0.55, r * 0.11], [x - r * 0.24, y - r * 0.86, 0.8]], c.gleam || c.white);
    if (e.crack > 0.5) line(g, [[x + r * 0.9, y - r * 0.5, 0.6], [x + r * 0.42, y - r * 0.12, 3, 1], [x + r * 0.5, y + r * 0.2, 2.4, 1], [x + r * 0.1, y + r * 0.62, 0.6]], c.ink);
    if (e.crack > 0.5) line(g, [[x + r * 0.42, y - r * 0.12, 2.6], [x + r * 0.1, y - r * 0.3, 1.8, 1], [x - r * 0.05, y - r * 0.7, 0.5]], c.ink);
    g.restore();
  }

  /* a mouth that can run. warp bends every point, so it melts with the face it is on.
     m: w half width, l / r corner heights, top middle of the upper lip, open, skew, tooth, low lengths of the teeth, grit 0..1, lip thickness
     c: {ink, lip, throat, teeth, tongue}  o: n teeth, gap index of the one that is missing, tongue 0..1, sag 0..1 the lower lip drips */
  function maw(g, m, warp, c, o = {}) {
    const N = 16, V = m.w, sk = (m.skew || 0) * V * 0.55, up = [], dn = [], q = [0, 0], cy = 2 * m.top - (m.l + m.r) / 2, low = m.top + Math.max(0, m.open), put = (x, y) => { warp(x, y, q); return [q[0], q[1]]; };
    const U = (k) => { const v = 1 - k; return [v * v * -V + 2 * v * k * sk + k * k * V, v * v * m.l + 2 * v * k * cy + k * k * m.r]; };
    const B = (k) => { const b = Math.pow(4 * k * (1 - k), 0.62), sag = (o.sag || 0) * (6 * Math.max(0, Math.sin(k * 19 + 1)) + 9 * Math.max(0, Math.sin(k * 11 + 3))) * b; return [lerp(-V, V, k) + sk * 0.35 * b, lerp(lerp(m.l, m.r, k), low, b) + sag]; };
    for (let i = 0; i <= N; i++) { up.push(put(...U(i / N))); dn.push(put(...B(i / N))); }
    const path = () => { g.beginPath(); up.forEach((a) => g.lineTo(a[0], a[1])); for (let i = N - 1; i > 0; i--) g.lineTo(dn[i][0], dn[i][1]); g.closePath(); };
    g.lineJoin = 'round'; path(); g.strokeStyle = c.ink; g.lineWidth = (c.lip ? m.lip * 2 + 6 : m.lip); g.stroke();
    if (c.lip) { g.save(); g.translate(0, 1.6); path(); g.strokeStyle = c.lip; g.lineWidth = m.lip * 2; g.stroke(); g.restore(); path(); g.strokeStyle = c.ink; g.lineWidth = 4; g.stroke(); }
    path(); g.fillStyle = c.throat || c.ink; g.fill(); if (m.open < 3) return;
    g.save(); path(); g.clip();
    const n = o.n || 7, grit = clamp(m.grit || 0), hU = lerp(m.tooth, m.open * 0.54 + 3, grit), hL = lerp(m.low || 0, m.open * 0.54 + 3, grit);
    if (o.tongue > 0.05) { const a = put(sk * 0.3, low + 4 - m.open * 0.12 * o.tongue); dot(g, a[0], a[1], V * 0.56, m.open * 0.36 * o.tongue + 3, c.ink); dot(g, a[0], a[1] + 3, V * 0.56 - 1, m.open * 0.36 * o.tongue, c.tongue); }
    const tooth = (k0, k1, h, f, dir) => { const a = f(k0), b = f(k1), P = [put(a[0], a[1] - dir * 4), put(b[0], b[1] - dir * 4), put(lerp(a[0], b[0], 0.92), b[1] + dir * h * 0.86), put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + dir * h), put(lerp(a[0], b[0], 0.08), a[1] + dir * h * 0.84)]; g.beginPath(); P.forEach((z) => g.lineTo(z[0], z[1])); g.closePath(); g.fillStyle = c.teeth; g.fill(); };
    if (hL > 1) for (let i = 0; i < n; i++) tooth((i + 0.08) / n, (i + 0.92) / n, hL * (0.9 + 0.12 * F.hash(i * 7)), B, -1);
    if (hU > 1) for (let i = 0; i < n; i++) if (i !== o.gap) tooth((i + 0.06) / n, (i + 0.94) / n, hU * (1 - Math.abs((i + 0.5) / n - 0.5) * 0.5) * (1 + 0.1 * F.hash(i * 5 + 2)), U, 1);
    g.restore();
  }
  function bubble(g, x, y, r, rim, ink, shine) { if (r < 0.8) return; dot(g, x, y, r + 2.2, r + 2.2, ink); dot(g, x, y, r, r, rim); if (r > 4) { dot(g, x + r * 0.12, y + r * 0.12, r * 0.72, r * 0.72, ink); dot(g, x - r * 0.38, y - r * 0.42, r * 0.24, r * 0.18, shine || rim, -0.7); } }

  /* ================================================================ COLOUR
     s.flood 0 is ink on paper, 1 is as loud as the doctor's own lab. Six things change on the way, the biggest first and the skin last, each of them
     in one go: a wet front runs out from her face, where you hit her, with a dark rim, and is through in a fifth of a second. By then she is the
     colour of the other one */
  const WASH = [0.03, 0.2, 0.37, 0.54, 0.71, 0.88], REACH = [[70, 340], [60, 330], [130, 480], [40, 260], [70, 270], [10, 340]], FLASH = 0, COAT = 1, ROOM = 2, JUICE = 3, TIPS = 4, SKIN = 5;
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

  /* ================================================================ ROOM
     black ink on paper: the flash has just gone off behind her and nobody has looked up. the room keeps score */
  const say = (g, str, x, y, size, rot, col, font = 'Display') => at(g, x, y, rot, 1, () => { g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  function ware(g, kind, x, y, k, level, c = INK, glass = PAPER) {                              // one piece of glass standing at x, y: black, with the light cut out of it
    const S = { jar: '-26,0! -26,-58! -20,-64! -20,-74! 20,-74! 20,-64! 26,-58! 26,0!', cone: '-34,0! -40,-8 -12,-56! -12,-82! -17,-88! 17,-88! 12,-82! 12,-56! 40,-8 34,0!', round: '-14,0! -34,-14 -40,-38 -26,-62 -10,-70! -10,-104! -15,-110! 15,-110! 10,-104! 10,-70! 26,-62 40,-38 34,-14 14,0!', tube: '-9,0! -9,-70! 9,-70! 9,0!' }[kind];
    at(g, x, y, 0, k, () => { const f = form(S, { w: [2.4, 5] }); f.draw(g, glass, INK); f.within(g, () => { blot(`-60,${-level}! -20,${-level - 4} 10,${-level + 3} 60,${-level - 2}! 60,20! -60,20!`, { rough: 1 }).fill(g, c); if (c !== INK) brush(`-60,${-level},3 -20,${-level - 4},3 10,${-level + 3},3 60,${-level - 2},3`, { rough: 0.6 }).fill(g, INK); blot('8,-120! 60,-120! 60,20! 16,20! 14,-40', { rough: 1 }).fill(g, INK); }); brush(`-24,${-level * 0.3},1 -20,${-level * 0.75},4 -14,${-level * 0.9},1`, { rough: 0.4 }).fill(g, glass); });
  }
  /* everything in front of the flash. n: null for ink on paper, or the palette */
  function paintRoom(g, v, n) {
    seed(41060); const white = n ? C.pale : PAPER, a1 = n ? C.hot : INK, a2 = n ? C.accent : INK, a3 = n ? C.deep : INK;
    // shelves, and everything on them that has survived so far
    for (const [x0, x1, y] of [[-520, -148, -196], [-520, -168, -72], [208, 520, -92]]) { blot(`${x0},${y}! ${x1},${y - 3}! ${x1 - 3},${y + 11}! ${x0},${y + 13}!`, { rough: 1.4 }).fill(g, INK); brush(`${x0},${y - 1.5},1.6 ${(x0 + x1) / 2},${y - 2},2.6 ${x1},${y - 4},1`, { rough: 0.8 }).fill(g, white); }
    ware(g, 'cone', -262, -198, 1, 34, a2, white); ware(g, 'jar', -330, -198, 0.9, 40, a1, white); ware(g, 'round', -398, -198, 0.9, 40, a2, white); ware(g, 'jar', -208, -74, 0.82, 26, a1, white); ware(g, 'round', -270, -74, 0.86, 44, a2, white); ware(g, 'tube', -318, -74, 0.8, 30, a1, white); ware(g, 'tube', -338, -74, 0.8, 50, a3, white); ware(g, 'cone', -396, -74, 0.9, 20, a2, white);
    ware(g, 'round', 262, -94, 0.8, 30, a1, white); ware(g, 'cone', 398, -94, 0.9, 26, a2, white);
    // in case of
    at(g, 318, -214, 0.05, 1, () => {
      form('-56,-74! 56,-74! 57,66! -57,66!', { w: [3, 7], rough: 0.8 }).draw(g, n ? C.hot : PAPER, INK); blot('-46,-30! 46,-30! 46,56! -46,56!', { rough: 1 }).fill(g, INK);
      say(g, 'IN CASE OF', 0, -61, 15, 0, INK); say(g, 'MOLLY', 0, -43, 20, 0, INK);
      form('-13,48! -13,-2 -9,-10 9,-10 13,-2 13,48!', { w: [1, 2] }).draw(g, n ? C.hot : PAPER, INK); blot('3,48! 4,0 13,-4! 13,48!').fill(g, INK); brush('0,-10,5 0,-19,5 -14,-22,3', { rough: 0.3 }).fill(g, white); brush('4,-17,2 26,-12,3 26,12,1.6', { rough: 0.3 }).fill(g, white);
      for (const q of ['-46,-30,1 -24,-4,2.6 -34,20,.6', '46,56,1 24,34,3 34,8,.6', '-24,-4,2.4 -46,8,.6', '24,34,2.4 46,26,.6']) brush(q, { rough: 0.6 }).fill(g, white);
    });
    // the bench
    seed(41800); g.fillStyle = INK; g.fillRect(-500, 2, 1000, v.b + 20); brush('-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4', { rough: 1.2 }).fill(g, white);
    for (const [x, y, r] of [[-320, 60, 40], [330, 130, 52], [300, 40, 26], [-340, 210, 30], [350, 260, 34]]) { const a = []; for (let i = 0; i <= 14; i++) { const w = i / 14 * TAU; a.push(`${x + Math.cos(w) * r},${y + Math.sin(w) * r * 0.4},${1 + 2.6 * Math.abs(Math.sin(w * 1.5 + x))}`); } brush(a.join(' '), { rough: 0.8 }).fill(g, white); }
  }
  /* it nearly makes it to one. every time */
  const HOPE = 6.8;
  function classroom(g, t, s) {
    color = false; seep(g, t, s); if (L.loud.dirty && ((s.flood || 0) > 0.02 || (s.mood === 'idle' && s.moodT > 1.2))) L.loud.paint();      // the second coat is mixed in a quiet moment
    g.fillStyle = INK; g.fillRect(-520, -560, 1040, 1800); wash(g, FLASH, PAPER, C.deep, (c) => R.flash.fill(g, c)); R.rays.fill(g, INK);
    wash(g, ROOM, 0, 1, (c) => lay(g, c ? L.loud : L.room)); const loud = tint(ROOM, 0, 1), white = loud ? C.pale : PAPER, k = t % HOPE, bang = k < 0.5 && t > 0.6 ? k / 0.5 : 1;
    // somebody's experiment, on the top shelf
    if (bang >= 1 && k > 2.4) at(g, -206, -199, k > HOPE - 1 ? noise1(t * 40, 2) * 0.09 * (k - HOPE + 1) : 0, Math.min(1, (k - 2.4) * 5), () => R.pot[loud].draw(g));
    else if (bang < 1) { const r = outCubic(Math.min(1, bang * 2.4)), z = 1 - smooth(0.5, 1, bang); at(g, -206, -240, 0.3, r * z * 0.92 + 0.01, () => { R.pow.black(g, INK); g.scale(0.62, 0.62); R.pow.draw(g, loud ? C.hot : PAPER, INK); }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.4, d = 40 + 110 * r; quadBit(g, -206 + Math.cos(a) * d, -240 + Math.sin(a) * d * 0.8 + 90 * bang * bang, 7 * z, a + t * 9, INK); } }
    // days since
    const sw = Math.sin(t * 1.1) * 0.03 + (bang < 1 ? Math.sin(bang * 22) * 0.14 * (1 - bang) : 0), flip = k > 4.4 ? 1 : 0, drop = k > 4.4 && k < 4.55 ? (k - 4.4) / 0.15 : 1;
    line(g, [[148, -400, 3], [144, -340, 3]], INK); line(g, [[204, -400, 3], [208, -340, 3]], INK);
    at(g, 180, -350, sw, 1, () => { R.sign[loud].draw(g); at(g, 28, 40, flip ? 0 : -0.1, 1, () => { g.scale(1, drop); R.card.draw(g, loud ? C.accent : PAPER, INK); say(g, flip ? '1' : '0', 0, 1, 34, 0, INK); }); });
  }
  function quadBit(g, x, y, r, a, col) { if (r < 0.6) return; g.beginPath(); for (let i = 0; i < 3; i++) g.lineTo(x + Math.cos(a + i * 2.2) * r * (i ? 1 : 1.8), y + Math.sin(a + i * 2.2) * r * (i ? 1 : 1.8)); g.closePath(); g.fillStyle = col; g.fill(); }
  function buildRoom() {
    seed(41900); R = { sprites: [], pow: form(F.star(11, 34, 82, 9), { w: [2, 5], rough: 1 }), card: form('-19,-21! 19,-20! 20,21! -18,20!', { w: [1.8, 4], rough: 0.6 }) };
    seed(41000); const tilt = (x, y) => [x * Math.cos(0.05) - y * Math.sin(0.05) - 30, x * Math.sin(0.05) + y * Math.cos(0.05) - 190], spin = (q) => q.replace(/(-?[\d.]+(?:e-?\d+)?),(-?[\d.]+(?:e-?\d+)?)/g, (_, x, y) => tilt(+x, +y).map((v) => v.toFixed(1)).join(','));
    R.flash = blot(spin(F.star(27, 205, 560, 77, 1.2, 0.9)), { rough: 2.4 });
    R.rays = merge(...Array.from({ length: 15 }, (_, i) => { const a = i / 15 * TAU + 0.12, r = 226 + (i * 37) % 60, l = 60 + (i * 53) % 90, P = (b, d, w) => `${tilt(Math.cos(b) * d, Math.sin(b) * d * 0.86).map((v) => v.toFixed(1)).join(',')},${w}`; return brush(`${P(a, r, 1)} ${P(a + 0.012, r + l * 0.6, 7)} ${P(a, r + l, 0.6)}`, { rough: 1 }); }));
    R.pot = [INK, C.accent].map((c, i) => F.sprite((g) => { seed(41940); ware(g, 'cone', 0, 0, 0.9, 40, c, i ? C.pale : PAPER); }, [-44, -90, 44, 8])); R.sprites.push(...R.pot);
    R.sign = [PAPER, C.hot].map((w) => F.sprite((g) => { form('-56,-24! 56,-24! 57,66! -57,66!', { w: [2.4, 6], rough: 0.8, seed: 41950 }).draw(g, INK, INK); brush('-50,-18,1.6 0,-19,2 51,-18,1.6 51,60,2 0,61,1.6 -51,60,2 -50,-18,1.6', { rough: 0.6, seed: 41951 }).fill(g, w); say(g, 'DAYS', -24, 22, 19, 0, w); say(g, 'since', -24, 38, 16, 0, w, 'Hand'); say(g, 'fire', -24, 52, 17, 0, w, 'Hand'); }, [-66, -34, 66, 76], { still: true })); R.sprites.push(...R.sign);
    L.room = Stage.layer((g, v) => paintRoom(g, v, null)); L.loud = Stage.layer((g, v) => paintRoom(g, v, C));
  }

  /* ================================================================ MOLLY
     Head space: 0,0 is between her goggles. The head hangs at scene -38,-176.
       head   x y turn size         eyes  see lens()          skew  how far the goggles have been knocked round
       brow   [dx, dy, turn] each: they are drawn on, so they do not bend. they jump
       flask  x y turn of the bulb she is holding, held 1 in the sleeve. fizz how hard it boils
       cuff   where the end of the right sleeve is, elbow      wrist, grip, back: the hand in it when it holds nothing. where its fingers point (0 is up), how they lie (F.hand), 1 from behind
       hair   0 calm .. 1 straight up, soot smoke off the tips, gloom shadow down over the brow, over the arm comes over the page
       boom   0..1 it went off next to her face, and everything soft on it leaves to the left      ext  0..1 the fire extinguisher is up. nobody has ever filled it      shut  0..1 a slow blink */
  /* idle, now and then: is it done? she holds the neck of it under her nose. it is done */
  const sniffs = (t, mt) => { const u = (t + 1.4) % 15.6; return mt > 1 ? pulse(u, 4.6, 5.1, 6.5, 7) * (1 - smooth(0.08, 0.3, M ? M.nerves : 0)) : 0; };
  const KID = {
    idle: (mt, t) => { const b = sniffs(t, mt); return {
      x: 5 * b, y: -3 * b, turn: -0.07 + 0.17 * b, size: 1, top: [0.04, lerp(0.3, 0.06, b)], bot: [0, 0.12], ang: 0.2, iris: 0.46, flash: 0, screw: 0, joy: 0, cross: 0, skew: 0, brow: [[0, -5 * b, -0.1 * b], [0, -13 * b, 0.12 * b]],
      mouth: { w: lerp(45, 24, b), l: -3, r: lerp(-19, -6, b), top: 6, open: lerp(21, 9, b), skew: 0.3, tooth: 15, low: 0, grit: 0, lip: 6 }, tongue: 0, hair: 0.2 + 0.5 * b, soot: 0.5 + b, gloom: 0,
      flask: [lerp(164, 134, b), lerp(-150, -92, b) + 4 * b * Math.sin(t * 11), lerp(-0.12, -0.46, b)], held: 1, fizz: 0.3 + 0.9 * b, cuff: [lerp(174, 176, b), lerp(-62, -14, b)], elbow: [230, 36], wrist: 0, grip: F.hand.limp, back: 0, over: 0, sweat: 0, sink: 0, lead: [0.75, 0.75, b], drum: 1, shoulders: -5 * b, boom: 0, ext: 0, shut: 0, hug: 0,
    }; },
    /* giggles behind her hand, like the ladies in old films */
    smug: (mt, t) => { const ha = Math.abs(Math.sin(t * 8)); return {
      x: 4, y: 6 - 5 * ha, turn: 0.13, top: [0, 0], bot: [0, 0], joy: 1, brow: [[0, -7, -0.1], [2, -8, 0.12]], mouth: { w: 40, l: -10, r: -15, top: 6, open: 26, skew: 0.2, tooth: 12, low: 0, grit: 0, lip: 6 }, tongue: 0.6, hair: 0.3,
      flask: [172, -84, 0.1], held: 0, fizz: 0.2, cuff: [112, -34 - 4 * ha], elbow: [214, 2], wrist: -0.86 - 0.07 * ha, grip: { curl: [0.1, 0.06, 0.1, 0.02], spread: 0.35, thumb: -0.62, tuck: 0.3, lean: 0 }, back: 1, shoulders: -7 - 5 * ha,
    }; },
    think: (mt, t) => ({
      x: -6, y: 4, turn: 0.1, top: [0.06, 0.2], bot: [0, 0.2], ang: 0.05, lead: [0.62, -0.8, 1], brow: [[0, 6, 0.24], [0, -6, 0.1]], mouth: { w: 27, l: 2, r: -3, top: 5, open: 11, skew: 0.5, tooth: 0, lip: 6 }, tongue: 1.6,
      flask: [160 + Math.sin(t * 3) * 5, -232, 0.3 + Math.sin(t * 3) * 0.16], fizz: 0.7, cuff: [172 + Math.sin(t * 3) * 4, -146], elbow: [230, -20], drum: 2,
    }),
    /* it jumps out of her hand. she watches it go up, she watches it come down, and she shuts her hand on it when it is already past */
    rattled: (mt, t) => { const late = pulse(mt, 1.02, 1.08, 1.4, 1.62), shake = Stage.calm ? 0 : Math.sin(t * 24); return {
      x: -8, y: -8, turn: -0.03 + Math.sin(t * 34) * 0.01, lead: [0.8, lerp(-0.9, 0.9, smooth(0.5, 1.1, mt)), 0.9 * (1 - smooth(1.3, 1.5, mt))], top: [0, 0], bot: [0, 0], ang: -0.3, iris: 0.2, brow: [[-4, -13, -0.35], [4, -14, 0.3]], mouth: { w: 34, l: 10, r: 8, top: 0, open: 26 + Math.sin(t * 29) * 3, skew: 0, tooth: 11, low: 9, grit: 0.8, lip: 6 }, hair: 1, soot: 1,
      flask: [166, Math.min(170, -188 - 250 * mt + 330 * mt * mt), mt < 1.36 ? 0.1 + mt * 5 : 0], held: 0, fizz: 1, cuff: [154 + shake * 3, -62 - 26 * late], elbow: [226, 30], wrist: 0.12 + shake * 0.06, grip: F.mix(F.hand.open, F.hand.fist, late * 0.8), back: 0, sweat: 1, drum: 0, shoulders: -9,
    }; },
    /* the flask goes off beside her ear. hair, cheeks, lips and eyebrows leave for the next room; the skull stays where it is */
    hurt: (mt, t, s) => { const f = kidHit(mt, s), hold = 0.36 + 0.22 * f, late = smooth(hold, hold + 0.16, mt), w = 1 - late; return {
      x: -14 - 12 * f * w, y: -2, turn: -0.2 * w - 0.06, size: 1.03, boom: lerp(0.16, 0.36 + 0.84 * f, w), iris: 0.16, top: [0, 0], bot: [0, 0], ang: 0, screw: w, skew: -0.13 * w, lead: [-0.15, 0.1, 0.8], shut: mt > hold + 0.26 && mt < hold + 0.35 ? 1 : 0, brow: [[-46 - 30 * f, -10 - 18 * f, -0.9], [-34 - 40 * f, -26 - 20 * f, -0.7]],
      mouth: late < 0.5 ? { w: 45 + 8 * f, l: -12, r: 4, top: -4, open: 40 + 12 * f, skew: -0.4, tooth: 15, low: 13, grit: 0.9, lip: 6 } : { w: 16, l: 8, r: 6, top: 0, open: 15, skew: 0, tooth: 0, low: 0, grit: 0, lip: 6 }, hair: 1, soot: 2,
      flask: [178, -96, 0.12], held: 1, fizz: 1.2, cuff: [196, -10], elbow: [240, 60], drum: 0, sweat: 0, shoulders: 4,
    }; },
    /* she has read as far as "point it". the label is why there is a label */
    dread: (mt, t) => ({
      x: -30, y: -2, turn: -0.09, size: 1.03, top: [0, 0], bot: [0, 0], ang: -0.3, iris: 0.2, brow: [[-4, -12, -0.35], [6, -15, 0.4]], mouth: { w: 21, l: 9, r: 11, top: 0, open: 13 + Math.sin(t * 31) * 2, skew: 0, tooth: 6, low: 6, grit: 1, lip: 6 }, hair: 1, soot: 1, ext: 1,
      flask: [240, 120, 0.6], held: 0, fizz: 1, cuff: [187, -18], elbow: [236, 60], sweat: 1, drum: 0, shoulders: -12,
    }),
    /* a line, from one ear to the other shoulder. she looks at it. it cannot be on her face, that is where her face is. so does the flask */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.5], [0.3, 0.42]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9), a = smooth(0.12, 0.26, mt); return {
      x: 28 * j, y: 20 * j - 4, turn: 0.2 * j - 0.05, size: 1.02, top: [0, 0], bot: [0, 0], iris: 0.3, cross: smooth(0.05, 0.16, mt), skew: 0.14 * j, brow: [[3 + 12 * j, -13 * a + 12 * j, 0.1 + 0.3 * j], [-6 + 12 * j, 7 * a, -0.34 * a]],
      mouth: { w: 15 + 10 * w, l: 6, r: 7, top: 2, open: 4 + 10 * w, skew: -0.3 * a, tooth: 0, low: 0, grit: 0, lip: 7 }, hair: 0.45 * w - 0.05, soot: 1.2, flask: [172 + 14 * w, -132 - 10 * w, 0.06 + 0.3 * w], fizz: 0, cuff: [180, -44], elbow: [232, 40], drum: 0, shoulders: -9,
    }; },
    /* the goggles go white. people in the next room put their coats on */
    windup: (mt, t) => {
      const j = smooth(0, 0.8, mt) * (Stage.calm ? 0 : 1);
      return {
        x: -2, y: 16, turn: 0.03, size: 1.07, top: [0.1, 0.1], bot: [0, 0], flash: 1, gloom: 1, brow: [[6, 9, 0.42], [-6, 13, -0.42]], mouth: { w: 56, l: -13, r: -18, top: 6, open: 29, skew: 0, tooth: 14, grit: 1, lip: 6 }, hair: 0.75, soot: 1,
        flask: [170 + Math.sin(t * 47) * 2.4 * j, -168 + Math.sin(t * 41) * 2.4 * j, Math.sin(t * 38) * 0.07 * j], fizz: 1.4, cuff: [178, -80], elbow: [232, 26], drum: 0, shoulders: -11,
      };
    },
    attack: (mt) => ({
      x: track(mt, [[0, 0], [0.24, 8], [0.33, -10, 1], [1, 0]]), y: track(mt, [[0, 14], [0.24, -12], [0.33, 22, 1], [1, 2]]), size: track(mt, [[0, 1.05], [0.24, 1], [0.33, 1.14, 1], [1, 1]]), turn: track(mt, [[0, 0.03], [0.24, 0.16], [0.33, -0.12, 1], [1, 0]]), top: [0, 0], bot: [0, 0], ang: 0.4, iris: 0.3, flash: track(mt, [[0.1, 1], [0.3, 0]]), brow: [[4, 4, 0.36], [-4, 6, -0.36]],
      mouth: { w: 50, l: -8, r: -12, top: 0, open: track(mt, [[0, 30], [0.33, 54, 1], [1, 26]]), skew: 0, tooth: 14, low: 8, grit: 0, lip: 6 }, tongue: 1, hair: 0.9, soot: 1, fizz: 1.4,
      flask: track(mt, [[0, [170, -168, 0]], [0.24, [196, -230, 0.5]], [0.34, [92, -52, -2.5], 1], [0.8, [92, -48, -2.4]], [1.1, [164, -150, -0.12]]]), cuff: track(mt, [[0, [178, -80]], [0.24, [206, -170]], [0.34, [142, -92], 1], [0.8, [142, -88]], [1.1, [174, -62]]]), elbow: track(mt, [[0.2, [230, 10]], [0.34, [232, -110], 1], [0.8, [232, -106]], [1.1, [230, 36]]]), over: mt > 0.3 && mt < 0.9 ? 1 : 0, drum: 0, shoulders: -8,
    }),
    roar: (mt, t) => ({
      x: -4, y: -6 + Math.sin(t * 25) * 3, turn: -0.15 + Math.sin(t * 5) * 0.05, size: 1.04, joy: 1, brow: [[0, -14, -0.2], [0, -16, 0.2]], mouth: { w: 50, l: -14, r: -20, top: 0, open: 52 + Math.sin(t * 25) * 5, skew: 0, tooth: 14, low: 0, grit: 0, lip: 6 }, tongue: 1.1, hair: 0.8, soot: 1,
      flask: [180, -220 + Math.sin(t * 25) * 4, 0.2 + Math.sin(t * 9) * 0.2], fizz: 1.6, cuff: [186, -134], elbow: [234, -4], drum: 0, shoulders: -10,
    }),
    /* the eyebrows come off, a small cough of smoke, and a hand that says goodbye for her. it is the last of her to go */
    dying: (mt, t) => {
      const k = smooth(1.55, 2.7, mt), u = Math.max(0, mt - 0.12), v = Math.max(0, mt - 0.3), up = outBack(clamp((mt - 0.42) / 0.3)), w = Math.sin(mt * 9);
      return {
        x: track(mt, [[0, 0], [0.3, -4], [0.55, -14], [3, -20]]), y: track(mt, [[0, -8], [0.3, 0], [0.55, 14]]), turn: track(mt, [[0, -0.02], [0.3, -0.02], [0.55, 0.2], [2.6, 0.36]]), top: [0.5 * smooth(0.3, 0.5, mt), 0.42 * smooth(0.3, 0.5, mt)], bot: [0, 0], ang: -0.4, iris: 0.26, skew: -0.14 * smooth(0.3, 0.5, mt),
        brow: [[-14 * Math.sin(u * 8), 230 * u * u - 14, -0.5 - u * 2.4], [22 * Math.sin(v * 7), 230 * v * v - 14, 0.5 + v * 3]], mouth: { w: 17, l: 7, r: 7, top: 0, open: 16 + 8 * Math.sin(clamp(mt * 2.4) * Math.PI) + Math.sin(t * 4) * 2, skew: 0, tooth: 0, lip: 6 }, hair: lerp(0.8, -0.7, smooth(0.25, 0.6, mt)), soot: 1.8, lead: [0, lerp(-0.9, -0.4, smooth(0.3, 0.6, mt)), 0.8],
        flask: [240, 90, 0.6], held: 0, fizz: 0, cuff: [148 + w * 9, lerp(10, -118, up) + 40 * k * k], elbow: [212, 20 - 30 * up + 60 * k * k], wrist: 0.06 + w * 0.34, grip: F.hand.limp, back: 0, sink: 250 * k * k, drum: 0, shoulders: 4,
      };
    },
  };
  const KID_PART = { x: 'head', y: 'head', turn: 'head', size: 'head', top: 'eyes', bot: 'eyes', ang: 'eyes', iris: 'eyes', lead: 'eyes', cross: 'eyes', flash: 'soft', screw: 'cut', joy: 'cut', shut: 'cut', skew: 'loose', brow: 'face', mouth: 'face', tongue: 'soft', hair: 'loose', soot: 'soft', gloom: 'soft',
    flask: 'hand', cuff: 'hand', elbow: 'elbow', wrist: 'loose', grip: 'fingers', back: 'cut', held: 'cut', over: 'cut', drum: 'cut', fizz: 'soft', sweat: 'soft', sink: 'soft', shoulders: 'body', boom: 'soft', ext: 'body', hug: 'soft' };
  const KID_TEMPO = { hurt: [3.3, 0, 1.6], crossed: [4, 0, 1.5], dread: [1.7, 0.4, 1.2], attack: [2.6, 0, 1.4], rattled: [1.8, 0.3, 1], windup: [1.05, 1.1, 1.1], dying: [1.8, 0.4, 1.2], roar: [1.2, 1, 1], idle: [0.95, 0.5, 1.1] };
  const ON_PAPER = { ink: INK, white: PAPER, iris: INK, lid: PAPER, flash: PAPER }, IMP = { ink: INK, white: PAPER, iris: INK, lid: INK, flash: PAPER, gleam: PAPER };

  function buildMolly() {
    seed(42000); M = { pose: mover(KID.idle(0, 0), KID, KID_PART, KID_TEMPO), look: F.gaze(240), nerve: late(7, 1), nerves: 0, bead: 0, last: null, dip: late(15, 0.72), sprites: [], broken: false, down: 0, clock: 0 };
    M.hair = blot('-92,40! -100,22! -154,42! -114,-8! -184,-24! -116,-50! -180,-98! -104,-86! -142,-160! -72,-116! -74,-186! -30,-126! 8,-190! 28,-126! 78,-184! 78,-112! 146,-150! 106,-82! 178,-88! 116,-46! 182,-14! 110,-6! 150,42! 100,24! 92,40! 60,-40 0,-60 -60,-40', { rough: 1.2, step: 6 });
    M.hairHi = all(['-140,34,.6 -118,20,4 -104,12,.6', '-160,-24,.6 -132,-28,5 -108,-30,.6', '-158,-90,.6 -128,-78,6 -106,-66,.6', '-128,-142,.6 -106,-118,6 -88,-98,.6', '-72,-164,.6 -62,-138,6 -52,-114,.6', '8,-170,.6 6,-142,6 2,-118,.6', '72,-164,.6 60,-138,5 50,-116,.6', '132,-138,.6 110,-116,5 92,-96,.6', '158,-82,.6 132,-74,5 112,-64,.6', '162,-14,.6 134,-18,4 112,-22,.6'], brush, { rough: 0.5 });
    M.face = form('-86,-76 -96,-22 -100,18 -96,56 -74,90 -36,109 6,112 46,104 80,80 97,44 98,4 92,-36 80,-80 30,-108 -36,-106', { w: [1.4, 3.8], shade: 0.5 });
    M.ear = form('86,-14! 100,-28 116,-24 120,-4 112,16 98,22 88,14!', { w: [1.4, 3.6] }); M.earIn = brush('94,-10,1 106,-14,3 108,0,3 98,8,1', { rough: 0.3 });
    M.fringe = blot('-104,-20! -100,-62! -88,-56! -84,-86! -68,-74! -58,-100! -42,-82! -28,-106! -14,-88! 4,-108! 18,-88! 36,-104! 46,-84! 64,-94! 72,-70! 88,-78! 92,-44! 102,-20! 124,-70 90,-124 0,-142 -90,-124 -124,-70', { rough: 0.8 });
    M.dark = blot('-140,-140! -30,-140! -52,-108 -78,-86 -84,-50 -46,-46 -20,-20 -30,34 -58,34 -36,48 -52,68 -26,90 -34,124! -140,130!', { rough: 1 }); M.darkFe = merge(feather('-60,34 -38,48 -54,68 -28,90 -36,110', { n: 13, len: [12, 34], w: 6, dir: -0.25 }), feather('-44,-108 -78,-86 -84,-56', { n: 7, len: [8, 22], w: 5, dir: 0.2 }));
    M.gloom = blot('-120,-150! 120,-150! 118,-6! 70,-30 30,-40 0,-18 -30,-40 -74,-30 -118,-4!', { rough: 1 });
    // eyebrows, from memory
    M.brow = [merge(brush('-76,-52,4 -64,-68,9 -42,-72,10 -20,-60,5', { rough: 1.2 }), brush('-66,-54,2 -46,-61,3 -26,-52,1', { rough: 1 })), brush('18,-66,5 29,-79,8 42,-67,9 56,-80,9 70,-68,8 82,-75,3', { rough: 0.8 })];
    M.nose = merge(brush('-9,40,1 -10,49,3.6 0,54,4.4 11,49,3.6 10,40,1', { rough: 0.3 }), brush('-4,45,.6 0,43,1.6 4,45,.6'));
    M.smudge = merge(blot('58,30! 70,26 84,32 80,42 88,50 72,54 60,48 66,40!', { rough: 1.4 }), brush('52,58,1 66,62,4 82,58,.6', { rough: 0.8, dry: 0.3 }), spatter(66, 42, 0, 6, 30, 10, 2, 5)); M.chin = brush('-16,100,.6 2,104,3 20,99,.6', { rough: 0.3 });
    M.plaster = form('-15,-6 15,-6 17,0 15,6 -15,6 -17,0', { w: [1.4, 2.4], rough: 0.4 });
    // coat, scene space
    M.neck = blot('-52,-120! -60,-70! -30,-40! 44,-40! 66,-74! 58,-120!');
    M.coat = form('-160,-16 -128,-58 -76,-78 -30,-86 38,-86 84,-76 130,-54 158,-12 172,60! -176,60!', { w: [1.6, 4], shade: 0.5 });
    M.coatSh = blot('-190,70! -190,-60! -100,-100! -62,-86 -78,-52 -56,-30 -72,2 -52,30 -60,70!', { rough: 1.2 }); M.coatFe = feather('-66,-54 -58,-30 -70,2 -54,30 -58,56', { n: 9, len: [10, 30], w: 7, dir: -0.1 });
    M.shirt = blot('-38,-92! 48,-92! 30,-40 12,60! -6,60! -20,-30!', { rough: 0.8 }); M.lapel = [form('-36,-92! -66,-66! -50,-44! -56,-34! -8,40! -16,-20!', { w: [1.6, 4] }), form('46,-92! 78,-64! 60,-42! 66,-32! 16,44! 24,-20!', { w: [1.6, 4] })];
    M.coatLn = merge(brush('96,-50,.6 88,-14,4 96,40,1', { rough: 0.6 }), brush('128,-30,.6 118,4,4 124,44,1', { rough: 0.6 }), brush('70,-16,3 92,-19,3.6 112,-17,3', { rough: 0.5 }), brush('71,-16,2 73,12,2.4 92,18,2.4 110,11,2.4 112,-17,2', { rough: 0.5 })); M.pen = merge(blot('80,-38! 86,-39! 88,-18! 82,-17!'), blot('94,-32! 100,-32! 101,-18! 95,-18!')); M.burn = form(F.star(9, 7, 12, 5), { w: [1.4, 2.4] });
    M.back = form('-19,10 -21,-5 -35,-22 -33,-36 -10,-42 12,-42 33,-36 38,-22 22,-5 19,10', { w: [1.6, 4.2], shade: 0.8 }); M.heel = blot('-17,8 -19,-6 -32,-22 -31,-29 -16,-33 0,-35 16,-34 31,-29 34,-21 20,-6 17,8'); M.heelSh = blot('4,14! 7,-2 17,-13 13,-20 24,-24 22,-32 40,-44! 60,-20! 40,14!', { rough: 0.9 });
    // the flask she has been told about
    M.bulb = form('-13,-104! -20,-110! 20,-110! 13,-104! 13,-58 34,-50 56,-22 58,10 42,40 14,56 -16,55 -44,38 -58,8 -55,-24 -33,-51 -13,-58', { w: [3, 6], shade: 0.9 });
    M.stuff = blot('-70,20! -60,2 -46,-4 -44,-22! -32,-14 -26,-34! -14,-22 -6,-46! 4,-24 14,-40! 22,-18 34,-30! 40,-8 54,-12! 60,6 70,20! 70,70! -70,70!', { rough: 0.8 });
    M.shine = merge(blot('-48,-16! -46,-32 -32,-44! -28,-39 -40,-28 -42,-14!', { rough: 0.4 }), blot('-8,-98! -4,-98! -4,-66! -8,-64!', { rough: 0.3 }));
    M.ext = form('-34,-52! -31,-68 -12,-80 12,-80 31,-68 34,-52! 35,0 34,78! 0,82 -34,78! -36,0', { w: [3, 7], shade: 0.4 }); M.extSh = blot('16,-90! 24,-40 18,0 24,90! 60,90! 60,-90!', { rough: 0.7 }); M.extTop = merge(blot('-12,-78! 12,-78! 10,-98! -10,-98!'), blot('-8,-98! -42,-122! -48,-114! -14,-90! 26,-92! 28,-101!'), blot('4,-100! 30,-114! 34,-107! 12,-94!'));
    M.horn = blot('-6,-8! 14,-11! 46,-31! 50,0 46,31! 14,11! -6,8!'); M.hornHi = brush('8,-5,.6 24,-12,3.4 38,-20,.8', { rough: 0.2 });
    M.stump = form('-58,-2! -44,10! -34,-14! -20,8! -4,-6! 10,12! 24,-10! 36,10! 58,2! 54,24 42,40 14,56 -16,55 -44,38 -56,22', { w: [3, 6], shade: 0.9 }); M.bang = [[9, 40, 78, 7], [11, 66, 118, 4]].map((a) => blot(F.star(...a), { rough: 0.8 }));
    M.hem = form('-64,-12 -40,-18 0,-19 40,-17 64,-10 68,2 60,13 30,19 -10,20 -46,17 -66,8', { w: [2.4, 6], shade: 0.9 });
  }
  const cloth = (sd, off = 0.12) => (g, s, N) => { combed(g, s, N, off, INK, sd); };
  /* sleeve from the elbow to the cuff */
  function sleeve(g, t, p, front) { wash(g, COAT, PAPER, C.hot, (c) => sleeved(g, p, front, c)); }
  function sleeved(g, p, front, coat) {
    const [cx, cy] = p.cuff, [ex, ey] = p.elbow;
    if (!front) {
      const X = 104, Y = -34 + p.shoulders, b = Math.atan2(lerp(-34, ey, 0.6) + 8 - Y, lerp(104, ex, 0.6) - X), c = Math.cos(b), d = Math.sin(b);
      tube(g, [[104, -34 + p.shoulders, 70], [lerp(104, ex, 0.6), lerp(-34, ey, 0.6) + 8, 74], [ex, ey, 70]], coat, { w: [1.8, 6], inside: cloth(4, 0.1) });
      line(g, [[X + d * 28, Y - c * 28, 4], [X - d * 5, Y + c * 5, 4]], coat);             // the shoulder is sewn on: no seam of ink where the sleeve begins
    }
    tube(g, [[ex, ey, 70], [lerp(ex, cx, 0.5) + 6, lerp(ey, cy, 0.5), 68], [cx, cy, 60]], coat, { w: [1.8, 6], round: 1, blunt: 0.5, inside: cloth(9, 0.16) });
    for (const k of [0.35, 0.62]) line(g, [[lerp(ex, cx, k) - 22, lerp(ey, cy, k) + 4, 0.6], [lerp(ex, cx, k) - 6, lerp(ey, cy, k) + 9, 3.6], [lerp(ex, cx, k) + 8, lerp(ey, cy, k) + 3, 0.6]], INK);
  }
  function flask(g, t, s, p, see, lit) {
    const [x, y, r] = p.flask, hold = p.held > 0.5; wash(g, JUICE, PAPER, C.accent, (c) => bulb(g, t, s, p, see, lit, x, y, r, hold, c));
    if (hold) holding(g, t, x, y, p.cuff);
  }
  function bulb(g, t, s, p, see, lit, x, y, r, hold, juice) {
    const wet = juice !== PAPER, glass = wet ? C.pale : PAPER, foam = wet ? C.accent : INK, LOOK = wet ? { ink: INK, white: C.pale, iris: C.hot, lid: C.deep, flash: C.pale, gleam: C.pale } : IMP;
    if (M.broken) {                                                 // what is left of it
      const u = s.mood === 'hurt' ? s.moodT : 9, z = u < 0.07 ? 0.8 : 1.12 - 0.12 * smooth(0.07, 0.3, u), out = smooth(0.34, 0.5, u);
      if (out < 1) at(g, x + 10, y - 66, 0.2, z * (1 - out), () => { M.bang[1].fill(g, INK); at(g, 0, 0, 0, 0.88, () => M.bang[1].fill(g, wet ? C.accent : PAPER)); M.bang[0].fill(g, INK); at(g, 0, 0, 0, 0.7, () => M.bang[0].fill(g, wet ? C.hot : PAPER)); });
      for (let i = 0; i < 6; i++) { const a = -2.7 + i * 0.42, v = 210 + 90 * F.hash(i * 3), X = x + Math.cos(a) * v * u * 1.3, Y = y - 30 + Math.sin(a) * v * u + 420 * u * u; if (u < 1) at(g, X, Y, i + u * 9, 1, () => { g.beginPath(); g.moveTo(-10, 8); g.lineTo(2, -14); g.lineTo(11, 6); g.closePath(); g.fillStyle = PAPER; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }); }
      at(g, x, y, r, 1.12, () => M.stump.draw(g, glass, INK));
    } else at(g, x, y, r + (hold ? Math.sin(t * 2.6) * 0.05 : 0), 1.12, () => {
      M.bulb.draw(g, glass, INK);
      M.bulb.within(g, () => { g.save(); g.rotate(-r * 0.92 + Math.sin(t * 2.6 - 0.8) * 0.1); const swill = (a, b, o) => { o[0] = a; o[1] = b + (b < 10 ? Math.sin(t * 4 + a * 0.1) * 3.4 * (0.6 + p.fizz) : 0) - p.fizz * 4; }; if (wet) { g.save(); g.translate(0, -5); M.stuff.fill(g, INK, swill); g.restore(); } M.stuff.fill(g, wet ? C.accent : INK, swill); if (wet) { dot(g, 0, 5, 42, 38, INK); dot(g, -2, 4, 37, 33, C.deep); } for (let i = 0; i < 4; i++) { const u = (t * (0.5 + p.fizz * 0.6) + i * 0.27) % 1; dot(g, F.hash(i * 9) * 34 + Math.sin(t * 3 + i) * 3, 46 - u * 84, 2 + 2.6 * u, 2 + 2.6 * u, u < 0.6 ? (wet ? C.pale : PAPER) : INK); } g.restore(); });
      // who is that
      g.save(); g.rotate(-r * 0.92); const glee = Math.max(p.fizz - 0.4, lit), you = s.mood === 'idle' && !lit ? F.beat(t, 51, 1.9, 0.06, 0.05, 27) * (1 - M.nerves) : 0, look = { x: lerp(see.x * 0.9, 0, you), y: lerp(see.y, 0.02, you) }, wob = Math.sin(t * 1.9) * 2 * (1 - you);      // once in a while it does not watch the page. it watches you. she has never noticed
      const dull = Math.max(p.cross, p.hug, you * 0.9), shut = Math.max(0.2 * (1 - dull), you > 0.1 ? 0 : F.blink(t, 3.3, 1), p.held > 0.5 ? 0 : 0.34 * p.joy), ey = -13 + Math.sin(t * 2.3) * 1.5;
      if (shut > 0.8) line(g, [[wob - 19, ey - 3, 0.8], [wob, ey + 6, 5], [wob + 19, ey - 3, 0.8]], glass);      // one eye is enough to see that it will not work
      else lens(g, wob, ey, 21, { look, cross: 0, iris: lerp(lerp(0.42, 0.24, dull), 0.56, you), pupil: wet ? 0.55 : 1, top: shut, bot: 0.06 + glee * 0.1, ang: lerp(0.16, 0, dull), flash: lit, screw: 0, side: 1, crack: 0 }, LOOK);
      maw(g, { w: lerp(30 + glee * 5, 13, dull), l: lerp(-6, 5, dull), r: lerp(-11, 4, dull), top: 3, open: lerp(13 + glee * 8 + Math.sin(t * 6) * 1.6, 7 + p.hug * Math.sin(t * 33) * 1.4, dull), skew: 0, tooth: 7, grit: lerp(0.35, 1, dull), lip: 2 }, (a, b, o) => { o[0] = a + wob; o[1] = b + 18; }, { ink: wet ? INK : glass, throat: INK, teeth: glass, tongue: wet ? C.hot : PAPER }, { n: 7, gap: 4, sag: 0.2 }); g.restore();
      M.shine.fill(g, INK);
      for (let i = 0; i < 3 + p.fizz * 3; i++) { const u = (t * (0.5 + p.fizz * 0.5) + i * 0.23) % 1, z = (3 + p.fizz * 5) * (0.5 + u); dot(g, Math.sin(u * 6 + i * 2) * 7 * (1 + u), -112 - u * (22 + p.fizz * 46), z + 2, z + 2, INK); if (u < 0.8) dot(g, Math.sin(u * 6 + i * 2) * 7 * (1 + u), -112 - u * (22 + p.fizz * 46), z, z, wet ? foam : PAPER); }
    });
  }
  /* the end of a sleeve, rolled up and open at the top. what is in it comes out between the back of the roll and the front */
  function cuffed(g, inside) {
    const coat = tint(COAT, PAPER, C.hot), o = { w: [1.8, 4.6], round: 1 }; tube(g, [[-33, 0, 16], [0, -9, 14], [33, 0, 16]], coat, o); dot(g, 0, 1, 33, 10, INK); inside(); tube(g, [[-34, 1, 17], [0, 13, 21], [34, 1, 17]], coat, o); line(g, [[-26, 11, 0.6], [-2, 19, 3], [22, 13, 0.6]], INK);
  }
  /* four fingers and a thumb round whatever stands in them: its middle is at x, y, wide is half of what it measures */
  function holding(g, t, x, y, cuff, wide = 56) {
    const skin = tint(SKIN, PAPER, C.accent), o = { w: [1.5, 4.2], shade: 0.8 };
    at(g, x, y, Math.atan2(cuff[1] - y, cuff[0] - x) - Math.PI / 2, 1, () => { g.translate(0, 111); cuffed(g, () => {
      M.back.draw(g, skin, INK); tube(g, [[24, -18, 21], [wide * 0.84, -38, 20], [wide, -60, 15]], skin, o); nail(g, wide + 0.5, -61, 0.16, 15);
      for (const [i, x0, x1, y1, w] of [[3, -26, -34, -57, 17], [2, -9, -13, -66, 19], [1, 9, 10, -68, 19.5], [0, 25, 31, -61, 18.5]]) { const k = wide / 56, X = lerp(x0, x1, k), u = Math.max(0, Math.sin(t * 5 - i)) * 2.4, y = y1 - u; tube(g, [[x0, -24, w], [lerp(x0, X, 0.6), -44, w * 1.04], [X, y + 4, w * 0.86]], skin, o); line(g, [[lerp(x0, X, 0.6) - w * 0.3, -43, 0.5], [lerp(x0, X, 0.6), -46, 2.6], [lerp(x0, X, 0.6) + w * 0.3, -43, 0.5]], INK); nail(g, X, y + 3, (X - x0) * 0.02, w); }
      M.heel.fill(g, skin); M.back.within(g, () => M.heelSh.fill(g, INK));
    }); });
  }
  /* black, all ten of them. she says it is varnish */
  const nail = (g, x, y, a, w) => { dot(g, x, y, w * 0.27, w * 0.34, INK, a); dot(g, x - 2, y - 2, 1.5, 2.8, PAPER, a + 0.2); };
  /* the same hand with nothing in it */
  function bare(g, p) {
    const [x, y] = p.cuff, a = Math.atan2(y - p.elbow[1], x - p.elbow[0]) + Math.PI / 2;
    at(g, x, y, a, 1, () => cuffed(g, () => at(g, 0, 2, p.wrist - a, -1.04, () => F.hand(g, p.grip, { fill: tint(SKIN, PAPER, C.accent), ink: INK, hi: PAPER }, { back: p.back > 0.5, slim: 1.08 }), 1.04)));
  }
  /* pointed, as instructed, at the fire: her */
  function extinguisher(g, t, p, hx, hy) {
    const y = (1 - p.ext) * 320, j = Stage.calm ? 0 : noise1(t * 30, 4) * 5;
    at(g, 0, y, 0, 1, () => {
      const nx = hx + 122 + j, ny = hy + 58 + j * 0.6; line(g, [[166, -236, 12], [140, -276, 12], [106 + hx * 0.2, -232, 12], [nx + 26, ny - 30, 12], [nx, ny, 12]], INK);
      at(g, nx, ny, 2.98 + j * 0.02, 1, () => { dot(g, 49, 0, 9, 34, PAPER); M.horn.fill(g, INK); M.hornHi.fill(g, PAPER); dot(g, 47, 0, 6.5, 27, tint(ROOM, PAPER, C.hot)); dot(g, 48.5, 0, 5, 24, INK); });
      at(g, 168 + j * 0.5, -140, 0.1, 1.04, () => { M.ext.draw(g, INK, INK); line(g, [[-25, -46, 1], [-26, -56, 7], [-14, -68, 1.4]], PAPER); M.extTop.fill(g, INK); dot(g, -2, -88, 8.5, 8.5, INK); dot(g, -2, -88, 6.6, 6.6, PAPER); line(g, [[-2, -87, 1.8], [-6, -91, 1.8]], INK);
        g.save(); M.ext.inn.clip(g); g.fillStyle = tint(ROOM, PAPER, C.hot); g.fillRect(-60, -40, 120, 46); g.restore(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '19px Display'; g.fillText('EMPTY', 0, -16); });
    });
  }
  /* the pose, and what it does not know: how much is loaded, what is broken, and that a hand stays on what it holds */
  function molly(s, t) {
    if (M.last && M.last.t === t && M.last.m === s.mood && M.last.mt === s.moodT) return M.last.p;
    if (t < M.clock || t - M.clock > 0.3) M.broken = false; M.clock = t;
    const m = s.mood, n = M.nerve(t, m === 'idle' || m === 'smug' || m === 'think' ? s.load || 0 : 0); let p = worry(M.pose(s, t), n, t); M.nerves = n; M.bead = smooth(0.34, 0.62, n);
    if (m === 'hurt' && s.moodT < 0.3) M.broken = true; else if (M.broken && m !== 'hurt' && p.held > 0.5 && M.down > 215) M.broken = false;      // the next one is already under the bench. they come by the crate
    M.down = M.dip(t, M.broken && m !== 'hurt' && p.held > 0.5 ? 290 : 0); if (p.held <= 0.5 && p.flask[1] > 90) M.broken = false;
    const f = [p.flask[0], p.flask[1] + Math.max(-16, M.down), p.flask[2]], c = [p.cuff[0], p.cuff[1] + Math.max(-16, M.down)];
    if (p.held > 0.5) { const dx = c[0] - f[0], dy = c[1] - f[1], r = Math.hypot(dx, dy) || 1, k = clamp(r, 107, 113) / r; c[0] = f[0] + dx * k; c[1] = f[1] + dy * k; }
    p = { ...p, flask: f, cuff: c }; M.last = { t, m, mt: s.moodT, p }; return p;
  }
  /* s.load: there is something on the page that she did not mix. first a look, then the grin sets like plaster, then she needs somebody to hold */
  function worry(p, n, t) {
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.55) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.56 + 0.2 * b, 0.68 + 0.2 * b), c * 0.92), m = p.mouth, j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.4;
    return { ...p, x: lerp(p.x, -16, c), y: p.y + 6 * c - 4 * peek * (1 - c), turn: lerp(p.turn, 0.15, c), size: p.size * (1 - 0.04 * c), lead: F.mix(p.lead, [-0.1, 1, 1], peek), iris: p.iris * (1 - 0.45 * Math.max(b * 0.6, c)), top: p.top.map((v) => v * (1 - b)), joy: b > 0.4 ? 0 : p.joy, brow: [[lerp(p.brow[0][0], -4, b), lerp(p.brow[0][1], -9, b), lerp(p.brow[0][2], -0.3, b)], [lerp(p.brow[1][0], 5, b), lerp(p.brow[1][1], -13, b), lerp(p.brow[1][2], 0.3, b)]],
      mouth: { ...m, w: lerp(m.w, 40, b), l: lerp(m.l, -4 + 8 * c, b), r: lerp(m.r, -6 + 10 * c, b), top: lerp(m.top, 4, b), open: lerp(m.open, 17 + j, b), skew: m.skew * (1 - b), tooth: lerp(m.tooth, 11, b), grit: Math.max(m.grit, b) }, tongue: p.tongue * (1 - b), hair: Math.max(p.hair, 0.8 * c), sweat: Math.max(p.sweat, 0.8 * c), shoulders: p.shoulders - 9 * c, fizz: p.fizz * (1 - b),
      hug: c, held: c > 0.05 ? 1 : p.held, flask: F.mix(p.flask, [112 + j, -128, -0.2], c), cuff: F.mix(p.cuff, [160 + j, -52], c), elbow: F.mix(p.elbow, [238, 6], c) };
  }
  function student(g, t, s) {
    const p = molly(s, t), calm = s.calm ? 0 : 1, lean = s.mood === 'idle' && !s.morph ? F.beat(t, 7.8, 3.4, 0.34, 0.14, 1.4) * calm * (1 - p.hug) * smooth(0.2, 0.9, s.moodT) * (M.nerves > 0.25 ? 0 : 1) : 0, lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, breath = Math.sin(t * 1.9), still = 1 - lean;
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, p.sink - 8 * blow);
    const hx = -38 + p.x + Math.sin(t * 0.8) * 3 * still, hy = -176 + p.y - breath * 1.6 * still - s.beat * 3 + lean * 10, see = M.look(s, t, hx, hy);
    // ---- coat
    g.save(); g.translate(0, breath * -1.6 + p.shoulders);
    wash(g, COAT, PAPER, C.hot, (coat) => { tube(g, [[-118, -34, 70], [-190, -4, 76], [-250, 50, 72]], coat, { w: [1.8, 6], inside: cloth(3, -0.08) });
    M.neck.fill(g, INK); M.coat.draw(g, coat, INK); M.coat.within(g, () => { M.coatSh.fill(g, INK); M.coatFe.fill(g, INK); }); M.shirt.fill(g, INK); M.lapel.forEach((q) => q.draw(g, coat, INK)); M.coatLn.fill(g, INK); }); M.pen.fill(g, INK); at(g, 118, 8, 0, 1, () => M.burn.black(g, INK));
    g.restore();
    // ---- head
    g.save(); g.translate(hx, hy); g.rotate(p.turn + Math.sin(t * 0.7) * 0.015 * still - blow * 0.08 + lean * 0.1); const size = 1.06 * p.size * (1 - blow * 0.05) * (1 + lean * 0.12); g.scale(size, size);
    const up = Math.max(p.hair, lit * 0.9), bris = (x, y, o) => { const r = Math.hypot(x, y + 30), d = clamp((r - 90) / 90), a = Math.sin(t * 2.1 + x * 0.05 + y * 0.03) * 3; o[0] = x * (1 + d * (up * 0.06)) + a * d + (up < 0 ? x * d * -up * 0.12 : noise1(t * 22 + x, 3) * 5 * up * d * calm) - p.boom * d * (74 + 0.5 * Math.max(0, x)) * (1 + 0.1 * Math.sin(t * 40 * calm + y * 0.2)); o[1] = y + (up > 0 ? -up * d * 14 * clamp(-y / 60 + 0.3) : -up * d * 74 * clamp(-y / 90)); };
    M.hair.fill(g, INK, bris); wash(g, TIPS, PAPER, C.hot, (c) => M.hairHi.fill(g, c, bris)); smokes(g, t, p.soot, up);
    wash(g, SKIN, PAPER, C.accent, (c) => M.ear.draw(g, c, INK)); M.earIn.fill(g, INK);
    const drop = Math.max(0, p.mouth.open + s.talk * 9 - 22) * 0.85, boom = p.boom > 0.1,
      gale = (x, y, o) => { const k = p.boom * smooth(-6, 66, y) * clamp((110 - x) / 190), r = Math.sin(y * 0.16 - t * 52 * calm) * 7 * p.boom * smooth(0, 60, y) * clamp((70 - x) / 120); o[0] = x - 58 * k + r; o[1] = y - 7 * k; }, jaw = (x, y, o) => { const k = smooth(40, 108, y); gale(x * (1 - drop * 0.0014 * k), y + drop * k, o); };
    wash(g, SKIN, PAPER, C.accent, (c) => M.face.draw(g, c, INK, jaw)); M.face.within(g, () => { M.dark.fill(g, INK, jaw); M.darkFe.fill(g, INK, jaw); }, jaw); M.smudge.fill(g, INK); M.chin.fill(g, INK, jaw);
    const gloom = Math.max(p.gloom, lit); if (gloom > 0.02) M.face.within(g, () => at(g, 0, (gloom - 1) * 110, 0, 1, () => M.gloom.fill(g, INK)), jaw);
    M.fringe.fill(g, INK, bris);
    [0, 1].forEach((i) => { const [dx, dy, a] = p.brow[i], cx = i ? 52 : -48, col = gloom > 0.5 ? tint(SKIN, PAPER, C.accent) : INK; at(g, cx + dx, -64 + dy - s.talk * 3, a, 1, () => { g.translate(-cx, 64); M.brow[i].fill(g, col); }); });
    // ---- goggles
    const white = tint(TIPS, PAPER, C.pale), rim = tint(TIPS, PAPER, C.hot);
    g.save(); g.rotate(p.skew);
    line(g, [[-108, -8, 20], [-84, -2, 22]], INK); line(g, [[84, -2, 22], [101, -10, 18]], INK); line(g, [[90, -7, 1], [98, -11, 2.4], [101, -12, 0.8]], white);
    const held = boom || p.ext > 0.1 || p.cross > 0.1 || s.mood === 'dying', shut = lit > 0 || lean > 0.1 ? 0 : Math.max(held ? p.shut : F.blink(t, 3.6), blow > 0.5 && !held ? 1 : 0), look = { x: lerp(lerp(see.x, p.lead[0], p.lead[2]), 0, lean), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.35, lean) }, K = lit > 0.3 ? { ...ON_PAPER, white: s.glow || PAPER, flash: s.glow || PAPER } : { ...ON_PAPER, white, lid: tint(SKIN, PAPER, C.accent), flash: white, iris: tint(TIPS, INK, C.deep) };
    for (const [i, x, side] of [[0, -46, 1], [1, 46, -1]]) {
      dot(g, x, 0, 46, 45, INK); if (rim !== PAPER) { dot(g, x, 0, 42.5, 41.5, rim); g.save(); g.beginPath(); g.arc(x, 0, 42.5, 0, TAU); g.clip(); dot(g, x - 9, -8, 44, 43, INK); dot(g, x - 11, -10, 0.1, 0.1, INK); g.restore(); } line(g, [[x - 37, 14, 0.8], [x - 41, -8, 3.4], [x - 28, -30, 3], [x - 8, -41, 0.8]], rim); line(g, [[x + 24, 33, 0.6], [x + 36, 20, 2.4], [x + 41, 4, 0.6]], rim);
      lens(g, x, 0, 34, { look, cross: p.cross, iris: p.iris * (1 - lean * 0.4) * (1 - lit * 0.6), pupil: K.iris === INK ? 1 : 0.62, top: Math.max(p.top[i] * still, shut), bot: p.bot[i] * still, ang: p.ang * side * (1 - shut), flash: p.flash * (1 - lit), screw: boom && !i ? 0 : p.screw * (1 - lit), joy: p.joy * (1 - lit), side, crack: i }, K);
    }
    dot(g, 0, -2, 9, 11, INK); line(g, [[-6, -8, 0.6], [0, -11, 2], [6, -8, 0.6]], rim); g.restore();
    M.nose.fill(g, INK, boom ? gale : undefined);
    const m = { ...p.mouth }; m.open += s.talk * 17 * Math.abs(Math.sin(t * 12)) + lit * 8; if (lean) { m.w += 12 * lean; m.l -= 12 * lean; m.r -= 4 * lean; m.grit = Math.max(m.grit, lean); m.open += 6 * lean; }
    maw(g, m, (x, y, o) => { gale(x + 4, y + 71, o); }, { ink: INK, teeth: white, tongue: tint(TIPS, PAPER, C.hot) }, { n: 7, gap: 4, tongue: Math.min(1, p.tongue) });
    if (p.tongue > 1.2) { const w = Math.sin(t * 5) * 2; tube(g, [[20, 78, 15], [30, 88 + w, 16], [32, 98 + w, 13]], tint(TIPS, PAPER, C.hot), { w: [1.6, 3.4] }); line(g, [[25, 82, 0.6], [31, 91 + w, 2]], INK); }
    if ((boom && p.boom < 0.3) || s.mood === 'dying') { const u = (s.moodT * 1.15 + 0.62) % 1.3; if (u < 1) puffRing(g, 14 + u * 96, 74 - u * 34 - u * u * 22, 7 + 21 * u, 1 - u * u); }
    if (p.boom > 0.3) for (let i = 0; i < 5; i++) { const y = 8 + i * 17, x = -92 - 40 * p.boom * smooth(0, 60, y), w = Math.sin(t * 50 * calm + i * 2) * 3; line(g, [[x - 2, y, 0.6], [x + 16 + w, y + 7, 4], [x + 34, y + 3, 0.6]], PAPER); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-46, 0, 36], [46, 0, 36]], mouth: [4 - p.boom * 34, 70, Math.max(24, m.w * 0.8)], chin: [4 - p.boom * 34, 110 + drop], brow: [2, -66, 60], top: [0, -104, 76, 70], k: 1.1 });
    line(g, [[4 + m.w + 5, 71 + m.r - 10, 0.5], [4 + m.w + 9, 71 + m.r, 3.4], [4 + m.w + 4, 71 + m.r + 10, 0.5]], INK);
    at(g, 70, 74 + drop * 0.6, -0.5, 1, () => { if (p.mouth.w < 50) { M.plaster.draw(g, tint(SKIN, PAPER, C.hot), INK); line(g, [[-5, -5, 1.4], [-5, 5, 1.4]], INK); line(g, [[5, -5, 1.4], [5, 5, 1.4]], INK); dot(g, 0, 0, 1.3, 1.3, INK); } });
    if (M.bead > 0.02) { const u = (t * 0.36) % 1, z = smooth(0, 0.2, u) * M.bead * (1 - smooth(0.93, 1, u)), y = -34 + 8 * smooth(0.1, 0.4, u) + 96 * smooth(0.4, 1, u); F.drop(g, -90 - 9 * Math.sin(smooth(0.4, 1, u) * 3), y, 10.5 * z + 0.01, Math.PI / 2, tint(JUICE, PAPER, C.pale), INK); }
    if (p.sweat > 0.2) for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.5 + i * 0.37) % 1; F.drop(g, d * (112 + u * 60), -40 - 10 * i + u * u * 80 - u * 40, 7 * p.sweat * (1 - u * 0.5), d > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, tint(JUICE, PAPER, C.pale), INK); }
    g.restore();
    const gives = p.ext > 0.02 && p.held <= 0.5; if (p.over < 0.5) { if (p.held > 0.5 || gives) sleeve(g, t, p); if (p.flask[1] < 90) flask(g, t, s, p, lit ? { x: 0, y: 0 } : lean > 0.2 ? { x: Math.sin(t * 1.3), y: 0.5 } : see, lit); if (p.ext > 0.02) extinguisher(g, t, p, hx, hy); if (gives) holding(g, t, 168, -120 + (1 - p.ext) * 320, p.cuff, 40); else if (p.held <= 0.5) { sleeve(g, t, p); bare(g, p); } }
    g.restore();
  }
  /* one cough */
  function puffRing(g, x, y, r, k) { for (const [e, c] of [[4, INK], [0, PAPER]]) { dot(g, x, y, r * 0.62 * k + e * k, r * 0.5 * k + e * k, c); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; dot(g, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.55, r * 0.5 * k + e * k, r * 0.46 * k + e * k, c); } } }
  /* the tips never quite went out */
  function smokes(g, t, k, up) {
    for (const [i, x, y] of [[0, -78, -178], [1, 54, -186], [2, -132, -140], [3, -166, -84]]) { const h = up < 0 ? -up * 74 : -up * 12, u = (t * 0.45 + i * 0.27) % 1, w = 5.5 * k * Math.sin(u * Math.PI); if (w < 0.4) continue; const Y = y + h - u * 30; line(g, [[x, Y, 0.6], [x + 9 * Math.sin(t * 2 + i), Y - 14, w], [x - 7 * Math.sin(t * 2 + i + 1), Y - 30, w * 0.8], [x + 6 * Math.sin(t * 2 + i + 2), Y - 46, 0.6]], INK); }
  }
  function studentHand(g, t, s) {
    seep(g, t, s); const p = molly(s, t), q = corner(96, -8), up = smooth(0, 1, s.lift); if (up > 0.985) return;
    const tap = (i) => { const k = ((t * Math.max(1, p.drum)) % 2.1) * 3.8 - (3 - i) * 0.5; return p.drum > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    g.save(); if (p.sink) g.translate(-p.sink * 0.6, p.sink * 0.2);
    at(g, q.x - up * 190, q.y - up * 230, -0.5 * up, 0.7, () => {
      if (up < 0.3) { g.fillStyle = INK; g.beginPath(); g.ellipse(26, 40, 78, 26 * (1 - up * 3), 0, 0, TAU); g.fill(); }
      wash(g, COAT, PAPER, C.hot, (coat) => { tube(g, [[-420, -64, 128], [-240, -86, 126], [-110, -72, 126], [-34, -30, 134]], coat, { w: [2.6, 8], shade: 1.1, blunt: 0.12, inside: cloth(12, 0.06) });
      for (const [x, y, k] of [[-318, -70, 1], [-236, -76, 1.2], [-176, -84, 1], [-120, -78, 1.2]]) line(g, [[x - 6, y - 46, 1], [x + 16 * k, y - 8, 9 * k], [x + 4, y + 40, 1.6]], INK);
      at(g, -22, -20, -0.95, 1.06, () => M.hem.draw(g, coat, INK)); }); at(g, -14, -14, -0.95, 1, () => dot(g, 0, 0, 58, 11, INK));
      wash(g, SKIN, PAPER, C.accent, (skin) => [[[-44, 26], [-34, 46], [-34, 66]], [[-22, 0], [2, 28], [4, 76]], [[0, -24], [36, 8], [41, 74]], [[18, -50], [66, -16], [74, 56]]].forEach((f, i) => {
        const u = tap(i) * 13 * (1 - M.bead) - s.hurt * 5, w = [25, 28, 28, 25][i], [A, B, E] = f, y = E[1] - 14 - u;
        tube(g, [[A[0], A[1], w], [B[0], B[1] - u * 0.6, w * 1.06], [E[0], y, w * 0.9]], skin, { w: [2.2, 6], shade: 0.9, inside: (c) => { c.fillStyle = INK; c.beginPath(); c.moveTo(B[0] + w * 0.2, A[1]); c.quadraticCurveTo(B[0] + w * 0.4, B[1], E[0] + w * 0.14, y + 20); c.lineTo(E[0] + w, y + 20); c.lineTo(B[0] + w * 1.4, A[1] - 10); c.fill(); } });
        line(g, [[B[0] - w * 0.36, B[1] + 2 - u * 0.6, 0.6], [B[0] - 2, B[1] - 3 - u * 0.6, 3], [B[0] + w * 0.24, B[1] + 2 - u * 0.6, 0.6]], INK);
        if (i === 2) { g.fillStyle = PAPER; at(g, lerp(B[0], E[0], 0.5), lerp(B[1], y, 0.62), 0.04, 1, () => { dot(g, 0, 0, w * 0.6, 10, INK); dot(g, 0, 0, w * 0.6 - 2, 7.6, PAPER); for (const d of [-4, 4]) dot(g, d, 0, 1.3, 1.3, INK); }); }      // it is always that finger
        dot(g, E[0] - 1, y + 4, w * 0.26, w * 0.3, INK); dot(g, E[0] - 3, y + 1, 1.8, 3.2, PAPER, 0.2);
      }));
    });
    if (p.over >= 0.5) { sleeve(g, t, p, true); flask(g, t, s, p, { x: 0, y: 1 }, 0); for (let i = 0; i < 6; i++) { const u = (t * 2.4 + i * 0.17) % 1; F.drop(g, 40 + F.hash(i) * 14 - u * 16, 40 + u * u * 150, 9 * (1 - u * 0.5), Math.PI / 2, tint(JUICE, PAPER, C.accent), INK); } }
    g.restore();
  }

  /* ================================================================ RUBBER GLOVES
     one pair, size XL. g: hot rubber, no nails, a wet shine down every finger. Wrist at 0,0, fingers up, thumb on the left.
     p: the same numbers as BT.Figure.hand, so poses blend with mix(). o: cuff false leaves it off, torn 0..1 lets the inside out */
  const KNUCK = [[-27, -56], [-9, -63], [11, -61], [30, -50]], LONG = [[31, 27], [35, 30], [32, 28], [25, 23]], WIDE = [27, 28, 27, 25];
  function glove(g, p, c, o = {}) {
    const { fill, ink, hi } = c, w = { w: [2, 5.5], ink, shade: o.shade === undefined ? 0.8 : o.shade };
    if (o.cuff !== false) { D.cuff.draw(g, fill, ink); D.cuff.within(g, () => D.cuffSh.fill(g, ink)); D.cuffRim.draw(g, fill, ink); D.cuffHi.fill(g, hi); }
    D.palm.draw(g, fill, ink); D.palm.within(g, () => D.palmSh.fill(g, ink));
    for (let i = 3; i >= 0; i--) {
      const u = clamp(p.curl[i], -0.1, 1.1), a = (p.lean || 0) + (p.spread || 0) * (i - 1.5) * 0.24, t1 = u * 1.3, t2 = t1 + u * 1.7, dx = Math.sin(a), dy = -Math.cos(a), k = KNUCK[i], l1 = LONG[i][0] * Math.cos(t1), l2 = LONG[i][1] * Math.cos(t2), z = WIDE[i] * (1 + 0.12 * u);
      const mx = k[0] + dx * l1, my = k[1] + dy * l1, x = mx + dx * l2, y = my + dy * l2, bx = k[0] - dx * 5, by = k[1] - dy * 5;
      if (u < 0.55) { tube(g, [[bx, by, z], [mx, my, z * 0.98], [x, y, z * 0.92]], fill, { ...w, blunt: 1.1 }); line(g, [[mx - z * 0.34, my, 0.5], [mx, my + 3, 2.6], [mx + z * 0.36, my, 0.5]], ink); }
      else { tube(g, [[bx, by, z], [mx, my, z * 1.04]], fill, w); tube(g, [[mx, my, z * 1.06], [x, y, z]], fill, { ...w, round: 1 }); }
      dot(g, k[0] - dx * 9, k[1] - dy * 9, z * 0.47, z * 0.5, fill);
      const h = -z * 0.24; line(g, [[lerp(bx, mx, 0.55) + h, lerp(by, my, 0.55), 0.8], [mx + h, my, 5], [lerp(mx, x, 0.75) + h, lerp(my, y, 0.75), 1.2]], hi); if (u < 0.55) dot(g, x + dx * z * 0.22 + h * 0.8, y + dy * z * 0.22, 2.4, 3, hi);
    }
    const a = p.thumb === undefined ? -0.9 : p.thumb, b = p.tuck || 0, jx = -25 + Math.sin(a) * 29, jy = -14 - Math.cos(a) * 29, tx = jx + Math.sin(a + b) * 25, ty = jy - Math.cos(a + b) * 25;
    tube(g, [[-14, -4, 31], [jx, jy, 28], [tx, ty, 25]], fill, { ...w, blunt: 1.15 }); dot(g, -13, -4, 14, 13, fill);
    line(g, [[lerp(-14, jx, 0.4) - 5, lerp(-4, jy, 0.4) - 5, 0.8], [jx - 6, jy - 3, 5], [lerp(jx, tx, 0.8) - 5, lerp(jy, ty, 0.8) - 2, 1]], hi);
    line(g, [[-20, -40, 0.6], [2, -35, 3.4], [22, -40, 0.6]], ink);
  }
  /* corrugated hose: her arms */
  const hose = (g, q, c = C.deep) => tube(g, q, c, { w: [3, 8], ink: C.ink, inside: (k, u, N) => { F.stripes(k, u, N, { gap: 9, bow: 7, color: C.ink }); combed(k, u, N, 0.2, C.ink, 7); } });
  /* the glove that has hold of the page. x, y is on the page's edge. SEAT is where its cuff sits: x, y, turn */
  const SEAT = [-88, -74, 2.72];
  const FAT = [[-92, 66, 50], [-46, 80, 54], [2, 78, 53], [47, 62, 46]];
  function clutch(g, x, y, o) {
    const lift = o.lift || 0, press = o.press || 0, fill = o.fill || C.hot; if (lift > 0.985) return;
    const up = smooth(0, 1, lift);
    at(g, x - up * 210, y - up * 230, -0.6 * up, 0.84, () => {
      const Q = FAT.map((f, i) => { const d = Math.max(o.drum(i), clamp(lift * 2.4 - (3 - i) * 0.16)); return { x: f[0], y: f[1] + press * 5, w: f[2], up: d * 15 }; });
      if (lift < 0.3) { for (const f of Q) dot(g, f.x + 14, f.y - 16, f.w * 0.56, 25 * (1 - lift * 3), C.ink, 0.12); g.fillStyle = C.ink; g.fillRect(-112, 24, 196, 32 * (1 - lift * 3)); }
      at(g, SEAT[0], SEAT[1], SEAT[2], 1.16, () => { D.cuff.draw(g, fill, C.ink); D.cuff.within(g, () => D.cuffSh.fill(g, C.ink)); D.cuffRim.draw(g, fill, C.ink); D.cuffHi.fill(g, C.pale); });
      Q.forEach((f, i) => {
        const X = f.x, v = f.w, u = f.up;
        tube(g, [[X + 3, -16, v * 0.9], [X, 18 - u, v * 1.06], [X - 1, f.y - v * 0.5 - u * 1.4, v * 0.96]], fill, { w: [3, 8], shade: 0.9, blunt: 1.02, ink: C.ink, inside: (c) => { c.fillStyle = C.ink; c.beginPath(); c.moveTo(X + v * 0.2, -20); c.quadraticCurveTo(X + v * 0.44, 10, X + v * 0.24, 30 - u); c.quadraticCurveTo(X + v * 0.12, 44 - u, X + v * 0.3, f.y); c.lineTo(X + v, f.y); c.lineTo(X + v, -20); c.fill(); } });
        line(g, [[X - v * 0.24, 6 - u, 1.4], [X - v * 0.3, 26 - u, 7.5], [X - v * 0.24, 42 - u, 1.6]], C.pale); dot(g, X - v * 0.18, f.y - v * 0.3 - u * 1.4, 4, 5, C.pale, 0.3);
        if (o.torn && i % 2) { const w = Math.sin((o.t || 0) * 1.4 + i) * 4; tube(g, [[X - 1, f.y - 27, v * 0.62], [X, f.y - 8, v * 0.56], [X + 1, f.y + 6 + w, v * 0.3]], C.accent, { w: [2.4, 5], ink: C.ink }); dot(g, X - 6, f.y - 14, 2.4, 5, C.pale); }
        else for (const k of [0, 1, 2]) line(g, [[X - v * 0.1, f.y - 8 - k * 7 - u * 1.4, 0.6], [X + v * 0.06, f.y - 5 - k * 7 - u * 1.4, 2.6], [X + v * 0.2, f.y - 8 - k * 7 - u * 1.4, 0.6]], C.ink);
      });
      D.back.draw(g, fill, C.ink); D.back.within(g, () => D.backSh.fill(g, C.ink)); D.backLn.fill(g, C.ink); D.backHi.fill(g, C.pale);
    });
  }
  function buildGloves() {
    seed(44000);
    D.palm = form('-38,6 -45,-22 -42,-50! -20,-66 14,-68 42,-54! 47,-24 38,6 14,16 -14,16', { w: [2, 5.5], shade: 0.8 });
    D.palmSh = blot('50,-60! 26,-50 28,-30 16,-10 22,20! 60,20!', { rough: 0.8 });
    D.cuff = form('-34,0! 34,0! 46,44! -46,44!', { w: [2, 5], shade: 0.8 }); D.cuffSh = blot('16,-4! 20,20 26,50! 70,50! 60,-4!', { rough: 0.8 });
    D.cuffRim = form('-50,38 -30,44 0,46 30,44 50,38 55,48 50,58 26,64 0,66 -26,64 -50,58 -55,48', { w: [2.4, 6], shade: 1.2 });
    D.cuffHi = merge(brush('-44,49,1 -30,54,5 -8,56,4 4,56,1', { rough: 0.4 }), brush('-28,8,1 -32,24,5 -36,36,1', { rough: 0.4 }));
    D.back = form('-132,-50 -118,-84 -78,-104 -28,-98 24,-80 66,-46 78,-6 66,22 46,24 28,10! 20,28 0,30 -20,14! -28,28 -48,28 -68,12! -78,24 -102,24 -122,4 -134,-20', { w: [4, 9], shade: 1, rough: 0.8 });
    D.backSh = blot('96,-60! 40,-34 30,-10 34,6 24,14! 10,20 -10,18 -20,8! -34,22 -56,20 -68,6! -84,16 -104,14 -122,-6! -140,20! 0,60! 100,50!', { rough: 1 });
    D.backLn = all(['-94,-6,.8 -100,-34,6 -90,-58,1.4', '-46,0,.8 -48,-32,6 -38,-58,1.4', '4,2,.8 0,-26,6 6,-48,1.4', '-124,-30,.8 -112,-44,4 -98,-46,.6'], brush, { rough: 0.6 });
    D.backHi = merge(blot('-108,-72 -84,-92 -46,-90 -30,-82 -52,-78 -84,-74 -100,-60', { rough: 0.7 }), blot('-14,-82 6,-78 18,-68 8,-68 -8,-74', { rough: 0.5 }));
  }

  /* ================================================================ THE LAB, LARGER THAN THE SCHOOL
     purple night over a skyline of glassware. Phase two: the lot goes up */
  const CARDS = ['Uh', 'Oh', 'No'];
  function smoke(g, x0, x1, y, h, sd, ink, rim) {
    const Q = rnd(sd), n = 5, a = [`${x0},${y + h * 0.3}!`]; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, w = (x1 - x0) / n; a.push(`${lerp(x0, x1, u) - w * 0.42},${y - h * 0.5 * Math.sin(Math.PI * u) * Q.range(0.7, 1)}`, `${lerp(x0, x1, u)},${y - h * Math.sin(Math.PI * u) * Q.range(0.8, 1.1)}`); if (i < n - 1) a.push(`${lerp(x0, x1, (i + 1) / n)},${y - h * 0.42 * Math.sin(Math.PI * u)}!`); }
    a.push(`${x1},${y + h * 0.3}!`, `${lerp(x0, x1, 0.5)},${y + h * 0.5}`); const b = blot(a.join(' '), { rough: 2 }); b.fill(g, ink); g.save(); b.clip(g); g.translate(8, 14); b.fill(g, rim); g.translate(10, 14); b.fill(g, ink); g.restore();
  }
  function paintSky(g, mode) {
    const lit = mode ? C.pale : C.accent, back = mode ? C.hot : C.deep, ink = C.ink;
    seed(43000 + mode * 300); g.fillStyle = back; g.fillRect(-500, -520, 1000, 1400);
    if (mode) {
      g.save(); g.translate(-10, -170); blot(F.star(21, 250, 640, 31, 1, 0.9), { rough: 3 }).fill(g, ink); blot(F.star(19, 176, 400, 34, 1, 0.86), { rough: 3 }).fill(g, C.hot); g.restore();
      for (const [x0, x1, y, h, sd] of [[-460, -190, -300, 120, 51], [190, 470, -300, 130, 52], [-500, -300, -150, 90, 53], [310, 520, -170, 90, 54]]) { smoke(g, x0, x1, y, h, sd, ink, C.deep); }
    }
    else {
      // fumes: one long ink curl that has clearly been there for years
      blot('-520,-520! 520,-520! 520,-372! 400,-350 330,-372 270,-340 200,-352 150,-330 60,-350 -40,-336 -120,-352 -190,-318 -240,-330 -300,-296 -380,-316 -520,-270!', { rough: 3 }).fill(g, ink);
      for (const q of ['-236,-300,1 -206,-286,7 -186,-300,6 -196,-314,3 -206,-306,1', '-330,-262,1 -292,-248,9 -266,-268,7 -282,-286,4 -296,-274,1', '196,-316,1 226,-304,7 246,-318,5 236,-332,3 226,-324,1', '330,-330,1 366,-314,9 392,-334,7 376,-352,4']) brush(q, { rough: 0.8 }).fill(g, ink);
    }
    // the skyline. every tower is something she should have washed
    const jar = (s, fill, level, sd) => { const f = form(s, { w: [3, 7], rough: 1 }); f.draw(g, ink, ink); f.within(g, () => { blot(`-900,${level}! -400,${level + 4} -360,${level - 3} -320,${level + 5} -260,${level - 2} 260,${level + 3} 320,${level - 4} 380,${level + 3} 900,${level}! 900,200! -900,200!`, { rough: 1 }).fill(g, fill); }); };
    // left: a retort bowing to an erlenmeyer
    jar('-360,30! -372,-40 -410,-110 -436,-180 -400,-250 -330,-262 -280,-222! -238,-196 -196,-150 -178,-96! -192,-92! -214,-138 -250,-170 -284,-178! -290,-120 -304,-50 -296,30!', lit, -128, 1);
    jar('-268,30! -262,-6 -226,-70! -226,-104! -190,-104! -190,-70! -150,-8 -140,30!', mode ? ink : C.hot, -34, 2);
    // right: a coil still, and a tower that thinks it is a city
    jar('214,30! 216,-60 190,-108 206,-160 252,-172! 252,-214! 288,-214! 288,-172! 334,-156 346,-104 318,-58 320,30!', lit, -96, 3);
    for (let i = 0; i < 5; i++) brush(`${300 + i},${-300 + i * 22},3 ${356},${-306 + i * 22},8 ${380},${-294 + i * 22},8 ${350},${-284 + i * 22},8 ${302},${-288 + i * 22},4`, { rough: 0.8 }).fill(g, i % 2 && !mode ? C.accent : ink);
    jar('352,30! 352,-120! 366,-130! 366,-168! 384,-168! 384,-130! 398,-120! 398,30!', mode ? ink : C.hot, -70, 4); jar('420,30! 420,-200! 480,-200! 480,30!', lit, -120, 5);
    // graduations, all wrong
    for (const [x, y, n, d] of [[-300, -110, 5, 1], [230, -84, 4, 1], [360, -62, 5, 1]]) for (let i = 0; i < n; i++) brush(`${x},${y + i * 16},3 ${x + (i % 2 ? 12 : 20) * d},${y + i * 16 + 1},2`, { rough: 0.5 }).fill(g, ink);
    // burners along the bench
    for (const [x, h, k] of [[-470, 90, 1], [-398, 60, 1], [-330, 84, 1.1], [-236, 50, 0.9], [-120, 40, 1], [150, 44, 1], [212, 56, 0.9], [306, 88, 1.1], [390, 58, 1], [470, 96, 1]]) {
      const q = `${x - 44 * k},24! ${x - 36 * k},${-h * 0.3} ${x - 18 * k},${-h * 0.62}! ${x - 12 * k},${-h * 0.4} ${x + 2},${-h}! ${x + 14 * k},${-h * 0.46} ${x + 26 * k},${-h * 0.7}! ${x + 38 * k},${-h * 0.24} ${x + 46 * k},24!`;
      form(q, { w: [3, 7], rough: 1 }).draw(g, mode ? C.accent : C.hot, ink); at(g, x + 2, 24, 0, 0.55, () => { g.translate(-x, -24); blot(q, { rough: 1 }).fill(g, C.pale); });
    }
  }
  function paintGround(g, v) { seed(43900); g.fillStyle = C.ink; g.fillRect(-500, 6, 1000, v.b + 20); }
  function buildWorld() {
    seed(43600); W = { sprites: [] };
    const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); W.sprites.push(s); return s; };
    // the periodic table has come off the wall, and it is trying to warn you
    W.cards = CARDS.map((e, i) => bake((g) => { form('-31,-33! 31,-32! 32,33! -31,32!', { w: [2.4, 6.5], rough: 0.8, seed: 43610 + i }).draw(g, i === 1 ? C.accent : C.pale, C.ink); blot('14,-34.5! 34.5,-34.5! 34.5,35.5! 2,35.5!', { rough: 0.8, seed: 43620 + i }).fill(g, C.ink); g.textAlign = 'center'; g.fillStyle = C.ink; g.font = '34px Display'; g.fillText(e, -4, 14); g.font = '13px Display'; g.fillText(['115', '8', '102'][i], -16, -16); }, [-40, -42, 42, 42], { still: true }));
    W.foam = ['-60,34! -74,10 -58,-14 -34,-16! -26,-44 10,-52 30,-30! 58,-34 78,-10 68,14! 84,24 70,40!', '-56,38! -78,22 -64,-2 -40,-4! -40,-32 -8,-46 16,-30! 36,-46 66,-30 64,-4! 86,4 84,30 62,40!'].map((q, i) => { const l = puff(q, 43700 + i * 9); return [[C.pale, C.accent], [C.accent, C.deep]].map(([lit, cool]) => bake((g) => l.lump(g, lit, cool, C.ink, 0.8), [-92, -66, 96, 56])); });
    W.flames = blot(Array.from({ length: 41 }, (_, i) => `${-500 + i * 25},${i % 2 ? 0 : 46 + 34 * F.hash(i * 7)}!`).join(' ') + ' 500,1100! -500,1100!', { rough: 2, step: 9 });
    W.sud = [[-396, 18, 1.2, 0], [-300, 30, 0.9, 1], [-216, 24, 0.8, 0], [214, 26, 0.86, 1], [300, 20, 1, 0], [398, 26, 1.2, 1], [-130, 34, 0.7, 1], [138, 36, 0.66, 0]];
    L.sky = Stage.layer((g) => paintSky(g, 0)); L.fire = Stage.layer((g) => paintSky(g, 1)); L.ground = Stage.layer(paintGround, 0);
  }
  function world(g, t, s) {
    color = true; const e = s.enraged;
    if (L.fire.dirty && (e > 0 || s.hp < 0.7)) L.fire.paint();             // the explosion is painted in a quiet moment before it is needed
    if (e < 1) lay(g, L.sky);
    if (e >= 1) lay(g, L.fire);
    else if (e > 0.02) { const y = lerp(30, -460, smooth(0.02, 0.9, e)), lick = (x, v, o) => { o[0] = x + Math.sin(t * 9 + x * 0.05) * 7; o[1] = v + y + Math.sin(t * 13 + x * 0.11) * 9; }; g.save(); g.translate(0, -12); W.flames.fill(g, C.ink, lick); g.restore(); g.save(); W.flames.clip(g, lick); lay(g, L.fire); g.restore(); }
    // bubbles go up everywhere, always
    for (let i = 0; i < 16; i++) { const v = 0.1 + 0.05 * F.hash(i * 7), u = (t * v * (1 + e) + i * 0.137) % 1, r = (5 + 9 * Math.abs(F.hash(i * 3))) * (u < 0.94 ? smooth(0, 0.3, u) : 1.35), x = F.hash(i * 11) * 380 + Math.sin(t * 1.1 + i) * 12, y = 10 - u * 380; if (u > 0.965) { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + i; line(g, [[x + Math.cos(a) * r, y + Math.sin(a) * r, 3], [x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6, 0.6]], C.pale); } } else bubble(g, x, y, r, i % 3 ? C.accent : C.pale, e > 0.5 ? C.deep : C.ink, C.pale); }
    W.cards.forEach((c, i) => { const a = t * 0.21 * (1 + e) + i * 2.1, z = Math.sin(a); at(g, Math.cos(a) * 292 + 20, -238 + z * 76, Math.sin(t * 0.6 + i * 2) * 0.5, 0.86 + 0.2 * z, () => c.draw(g)); });
    lay(g, L.ground);
  }

  /* ================================================================ DR. MELTDOWN
     Flask space: 0,0 is the middle of the bulb. Glass space is the same, turned with the flask (the neck is up).
     Face space: 0,0 is between her goggles. run() carries a face point into flask space: it is where all the melting happens. */
  const BULB = 176, GLASS = 162, TIP = 0.92, LIP = 318;
  /* the pour, in seconds since the attack mood began. pose, stream and splashes all read it */
  const ACID = { dur: 1.35, pops: 0.24, leaves: 0.36, lands: 0.45, step: 0.07, hold: 0.36 };
  /*  flask  x y (middle of the bulb) tip size, slosh tilts the liquid        face [x, y] in the flask, turn, fat [w, h]
      melt   0 a face .. 1 a suggestion      apart / slip  the goggles drift off sideways / down      top bot ang iris pupil flash screw  see lens()
      hair   height of the splash            level  how far the liquid has drained                   boil duck  how alarmed the bubbles and the duck are
      glove  wrist x y turn, fingers see glove(), elbow       tap  it knocks on the glass            over  glove and neck come out over the page
      own    how much of the idle rhythm (swirl, swell, pop) is left       puff  steam from the neck
      gift   0..1 the duck is outside, in the glove, being offered      flat  0..1 pressed against the glass from the inside, with prints */
  const CRADLE = { curl: [0.12, 0.14, 0.2, 0.3], spread: 0.6, thumb: -0.8, tuck: 0.3, lean: -0.1 }, FIST = { curl: [1, 1, 1, 1], spread: 0.1, thumb: 0.7, tuck: 0.5, lean: 0 }, STAR = { curl: [-0.05, 0, 0, 0.04], spread: 1.25, thumb: -1.2, tuck: -0.1, lean: 0 }, POKE = { curl: [0, 1, 1, 1], spread: 0.1, thumb: 0.65, tuck: 0.5, lean: 0 }, GRAB = { curl: [0.42, 0.44, 0.48, 0.52], spread: 0.2, thumb: -0.5, tuck: 0.9, lean: 0 };
  /* idle, now and then: there is a spot on the glass. it is on the inside. it is her */
  const wipes = (t, mt) => { const u = (t + 3) % 16.8; return mt > 1 ? pulse(u, 5, 5.5, 7.5, 8.1) * (1 - smooth(0.08, 0.3, D ? D.nerves : 0)) : 0; };
  const DOC = {
    idle: (mt, t) => { const b = wipes(t, mt), q = Math.sin(t * 9); return {
      x: -14, y: -160, tip: TIP, size: 1, slosh: 0, face: [7 * b, -24], turn: -0.04 + 0.06 * b, fat: [1.1, 1.06], melt: 0.18, apart: 0, slip: [0, 0], top: [0.12, lerp(0.36, 0.1, b)], bot: [0, 0.1], ang: 0.2, iris: 0.4, pupil: 0.5, flash: 0, screw: 0, cross: 0,
      mouth: { w: lerp(72, 40, b), l: lerp(-8, 2, b), r: lerp(-26, -4, b), top: 8, open: lerp(38, 14, b), skew: 0.1, tooth: 17, low: 0, grit: 0, lip: 8 }, tongue: 0.6 * (1 - b), hair: 1, level: 0, boil: 0.3, duck: 0,
      glove: [lerp(222 + 3 * Math.sin(t * 1.25), 176 + 22 * q, b), lerp(-104 + 5 * Math.sin(t * 2.5 - 1.1), -126 + 9 * Math.cos(t * 9), b), lerp(-0.42 + 0.05 * Math.sin(t * 1.25 - 0.8), -0.62 + 0.14 * q, b)], fingers: F.mix({ ...CRADLE, curl: CRADLE.curl.map((v, i) => v + 0.16 * Math.max(0, Math.sin(t * 1.7 - i * 0.55))) }, { curl: [0.06, 0.02, 0.04, 0.1], spread: 0.3, thumb: -0.7, tuck: 0.2, lean: -0.1 * q }, b), elbow: [264, lerp(-4, -24, b)], tap: 0, over: 0, lead: [0.8, lerp(-0.1, 0.05, b), b], grip: 0, sink: 0, own: 1 - 0.8 * b, puff: 0.3, gift: 0, flat: 0, wipe: b,
    }; },
    /* thumbs down, from somebody without thumbs */
    smug: (mt, t) => ({
      face: [-6, -30], turn: 0.12, melt: 0.1, top: [0.44, 0.5], bot: [0.12, 0.2], ang: -0.12, iris: 0.46, hair: 1.08, slosh: 0.06, own: 0.6,
      mouth: { w: 64, l: 2, r: -32, top: 12, open: 20, skew: 0.7, tooth: 30, grit: 0.6, lip: 9 }, tongue: 0,
      glove: [214, -150 + Math.sin(t * 5) * 6, -1.3 + Math.sin(t * 5) * 0.09], fingers: { curl: [1, 1, 1, 1], spread: 0.1, thumb: -1.5, tuck: -0.1, lean: 0 }, elbow: [282, -30],
    }),
    /* knocks on herself for ideas, and loses her shape a little while she has one */
    think: (mt, t) => ({
      face: [-10, -14], turn: -0.12, melt: 0.55, slip: [2, 12], top: [0.1, 0.44], bot: [0, 0.16], ang: 0.05, iris: 0.42, lead: [0.35, -0.95, 0.9], hair: 0.72, boil: 0.7,
      mouth: { w: 30, l: 4, r: -4, top: 4, open: 13, skew: 0.8, tooth: 0, lip: 10 }, tongue: 0, tap: 1,
      glove: [216 + Math.max(0, Math.sin(t * 8)) * 6, -138 + Math.max(0, Math.sin(t * 8)) * 5, -0.86], fingers: POKE, elbow: [274, -22],
    }),
    rattled: (mt, t) => ({
      x: -14 + Math.sin(t * 34) * 2.5, tip: 0.86 + Math.sin(t * 29) * 0.02, face: [0, -34], turn: 0.05, fat: [0.98, 1.14], apart: 0.3, slip: [-10, 6], top: [0, 0], bot: [0, 0], ang: -0.2, iris: 0.2, hair: 1.28, boil: 1, duck: 0.4, melt: 0.3, own: 0.2,
      mouth: { w: 50, l: 12, r: 8, top: 4, open: 34 + Math.sin(t * 27) * 4, skew: 0, tooth: 12, low: 10, grit: 0.7, lip: 9 }, tongue: 0,
      glove: [222 + Math.sin(t * 37) * 3, -132, 0.1], fingers: STAR, elbow: [258, -10], puff: 1,
    }),
    /* thrown against her own window, and held there by the rest of her. then she slides down it, squeaking */
    hurt: (mt, t, s) => { const f = docHit(mt, s), hold = 0.34 + 0.24 * f, w = 1 - smooth(hold, hold + 0.5, mt); return {
      x: -14 - 16 * f * w, tip: TIP - (0.1 + 0.18 * f) * w, slosh: -0.24 * w, face: [-8, lerp(26, -14 - 12 * f, w)], turn: -0.16 - 0.14 * f, fat: [lerp(1.22, 1.26 + 0.34 * f, w), lerp(0.98, 1.0 + 0.1 * f, w)], melt: lerp(0.7, 0.1, w), apart: 0.12 + 0.2 * f * w, slip: [-14 * f, 16 + 14 * f], top: [0, 0], bot: [0, 0], iris: 0.18, lead: [0.1, -0.1, 0.9], screw: 1, hair: 0.62, boil: 1, duck: 0.8, own: 0, flat: w > 0.02 ? 1 : 0,
      mouth: { w: 27 + 5 * f, l: 13, r: 17, top: -6 - 5 * f, open: 22 + 8 * f, skew: 0, tooth: 0, low: 0, grit: 0, lip: 15 + 7 * f }, tongue: 0,
      glove: [226, -156, 0.3], fingers: STAR, elbow: [262, -20], grip: 1, puff: 1,
    }; },
    /* take the duck. please. he has had a full life */
    dread: (mt, t) => ({
      x: -34 + Math.sin(t * 34) * 1.6, tip: TIP - 0.08, face: [-16, -26], turn: -0.12, fat: [1, 1.12], apart: 0.16, slip: [-6, 4], top: [0, 0], bot: [0, 0], ang: -0.25, iris: 0.2, hair: 1.24, boil: 1, duck: 4, melt: 0.3, own: 0,
      mouth: { w: 40, l: 16, r: 12, top: 0, open: 20 + Math.sin(t * 27) * 2, skew: 0.1, tooth: 9, low: 8, grit: 1, lip: 8 }, tongue: 0,
      glove: [186 + Math.sin(t * 31) * 2, -62, -0.12], fingers: { curl: [0.12, 0.2, 0.2, 0.12], spread: 1, thumb: -1, tuck: 0.4, lean: 0 }, elbow: [262, 4], gift: 1, grip: 1, puff: 1,
    }),
    /* a line right across the safety glass. she has gone very flat and very quiet, and she would like it noted: on ME */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.45], [0.3, 0.36]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9), a = smooth(0.12, 0.28, mt); return {
      x: -14 + 22 * j, y: -160 + 13 * j, tip: TIP + 0.12 * j, slosh: 0.34 * w - 0.02, face: [16 * j, -22 + 16 * j], turn: 0.2 * j - 0.04, fat: [1.04 + 0.12 * w, 1.1 - 0.12 * w], melt: 0.04, apart: -0.08, slip: [-6 * a, 7 * a], top: [0, 0], bot: [0, 0], iris: 0.26, cross: smooth(0.05, 0.16, mt), hair: lerp(0.94, 1.25, w), boil: 0, own: 0, puff: 0, duck: 0.3 * w,
      mouth: { w: 20 + 26 * w, l: 8, r: 9, top: 6, open: 6 + 16 * w, skew: -0.3 * a, tooth: 0, low: 0, grit: 0, lip: 13 }, tongue: 0,
      glove: [track(mt, [[0.1, 226], [0.3, 214]]), track(mt, [[0.1, -150], [0.3, -118]]), track(mt, [[0.1, 0.1], [0.3, -1.02]])], fingers: mt < 0.1 ? STAR : POKE, elbow: [272, -24], grip: 1,
    }; },
    /* thumb over the neck, pressure rising: the face fills the flask and the goggles go white */
    windup: (mt, t) => {
      const k = smooth(0, 0.8, mt), j = Stage.calm ? 0 : k;
      return {
        x: -14 + Math.sin(t * 47) * 2.6 * j, y: -158 + Math.sin(t * 41) * 2 * j, tip: 0.98 + Math.sin(t * 38) * 0.018 * j, size: 1 + 0.03 * k, face: [0, -16], turn: 0.02, fat: [1.24, 1.12], melt: 0.06, top: [0.2, 0.2], bot: [0.1, 0.1], ang: 0.34, iris: 0.24, flash: 1, hair: 1.2, boil: 1, duck: 0.5, own: 0, puff: 0,
        mouth: { w: 74, l: -16, r: -20, top: 10, open: 38, skew: 0, tooth: 17, grit: 1, lip: 8 }, tongue: 0,
        glove: [210 + Math.sin(t * 43) * 2 * j, -224, -0.72], fingers: GRAB, elbow: [250, -62], grip: 1,
      };
    },
    /* out pops the duck, over goes the flask. it leaves the lip at ACID.leaves */
    attack: (mt, t) => ({
      x: track(mt, [[0, -14], [0.24, 6], [0.38, -54, 1], [0.95, -50], [1.3, -14]]), y: track(mt, [[0, -158], [0.24, -150], [0.38, -196, 1], [0.95, -192], [1.3, -160]]), tip: track(mt, [[0, 0.98], [0.24, 0.5], [0.38, 2.5, 1], [0.95, 2.44], [1.3, TIP]]), size: 1, slosh: track(mt, [[0.2, 0], [0.38, 0.34, 1], [0.9, 0.2], [1.2, 0]]),
      face: track(mt, [[0, [0, -20]], [0.24, [-10, -34]], [0.38, [16, -4], 1], [1, [8, -16]]]), turn: track(mt, [[0, 0], [0.24, -0.16], [0.38, 0.24, 1], [1, 0.05]]), fat: [1.16, 1.12], melt: track(mt, [[0.24, 0], [0.38, 0.4, 1]]), top: [0, 0], bot: [0, 0.05], ang: 0.4, iris: 0.24, flash: track(mt, [[0.1, 1], [0.26, 0]]), hair: 1.25, boil: 1, duck: track(mt, [[0.18, 0.4], [0.3, 4]]), own: 0, puff: 0,
      mouth: { w: 74, l: -10, r: -14, top: 4, open: track(mt, [[0, 40], [0.24, 48], [0.38, 74, 1], [1, 44]]), skew: 0, tooth: 19, low: 11, grit: 0, lip: 8 }, tongue: 1,
      glove: track(mt, [[0, [210, -224, -0.72]], [0.24, [186, -270, -0.9]], [0.38, [150, -70, -2.1], 1], [0.95, [152, -76, -2.1]], [1.3, [222, -104, -0.42]]]), fingers: GRAB, elbow: track(mt, [[0.2, [250, -62]], [0.38, [262, -168], 1], [0.95, [262, -166]], [1.3, [264, -4]]]), over: mt > 0.3 && mt < 1.05 ? 1 : 0, grip: 1,
    }),
    roar: (mt, t) => ({
      x: Math.sin(t * 44) * 3, y: -170 + Math.sin(t * 37) * 2, tip: 0.94 + Math.sin(t * 5) * 0.05, size: 1.05, face: [0, -34], turn: Math.sin(t * 3.4) * 0.07, fat: [1.14, 1.1], melt: 0.12, top: [0, 0], bot: [0, 0], ang: 0.36, iris: 0.2, hair: 1.3 + Math.sin(t * 19) * 0.06, boil: 1, duck: 0.5, own: 0, puff: 1,
      mouth: { w: 76, l: -14, r: -18, top: -6, open: 92 + Math.sin(t * 21) * 5, skew: 0, tooth: 22, low: 13, grit: 0, lip: 8 }, tongue: 1.1,
      glove: [222 + Math.sin(t * 29) * 2, -196, 0.06], fingers: { curl: [0.34, 0.3, 0.32, 0.4], spread: 1, thumb: -1, tuck: 0.8, lean: 0 }, elbow: [262, -50], grip: 1,
    }),
    /* somebody left the tap open. the eyebrows stay where they are; so does the duck, until there is nothing left to float in */
    dying: (mt, t) => {
      const k = smooth(0.12, 1.3, mt), late = smooth(0.95, 2, mt), o = smooth(0, 0.14, mt) * (1 - smooth(0.3, 0.6, mt));
      return {
        x: -14, tip: TIP - 0.1 * k, face: [0, -24 + 126 * k], turn: -0.04 + 0.22 * k, fat: [1.08 + 0.34 * k, 1.1 - 0.56 * k], melt: 0.3 + 0.7 * k, apart: 0.12 * k, slip: [20 * k, 2 * k], top: [0.34 * k, 0.4 * k], bot: [0, 0.1], ang: -0.45, iris: 0.24 + 0.14 * k, lead: [0.05, -1, 0.9], hair: 1.1 - 0.9 * k, level: 88 * late, boil: 0.2, duck: -2.4 * late, own: 0, puff: 0,
        mouth: { w: 44, l: 14, r: 12, top: -6 * o, open: 24 + 26 * o + Math.sin(t * 5) * 3, skew: 0, tooth: 8, grit: 0, lip: 8 }, tongue: 0.5,
        glove: [222, -160 + 130 * late, 0.2 + Math.sin(mt * 9) * 0.34 * (1 - late) + 0.9 * late], fingers: { curl: [0.24, 0.3, 0.36, 0.42], spread: 0.6, thumb: -0.6, tuck: 0.3, lean: 0 }, elbow: [260, -14 + 40 * late], grip: 0,
      };
    },
  };
  const DOC_PART = { x: 'vessel', y: 'vessel', tip: 'vessel', size: 'vessel', slosh: 'jelly', face: 'head', turn: 'head', fat: 'jelly', melt: 'soft', apart: 'jelly', slip: 'jelly', top: 'eyes', bot: 'eyes', ang: 'eyes', iris: 'eyes', pupil: 'eyes', lead: 'eyes', cross: 'eyes', flash: 'soft', screw: 'cut', mouth: 'face', tongue: 'soft', hair: 'loose', level: 'soft', boil: 'soft', duck: 'soft',
    glove: 'hand', fingers: 'fingers', elbow: 'elbow', tap: 'cut', over: 'cut', grip: 'soft', sink: 'soft', own: 'soft', puff: 'soft', gift: 'soft', flat: 'cut', wipe: 'soft' };
  const DOC_TEMPO = { hurt: [3.2, 0, 1.5], crossed: [4, 0, 1.5], dread: [1.7, 0.4, 1.2], attack: [2.6, 0, 1.4], rattled: [1.7, 0.3, 1], windup: [0.95, 1.2, 1.1], dying: [1.7, 0, 1.2], roar: [1.6, 0.8, 1], idle: [0.85, 0.5, 1.1] };
  const RUBBER = { fill: C.hot, ink: C.ink, hi: C.pale };

  function buildDoctor() {
    seed(45000); D = { pose: mover(DOC.idle(0, 0), DOC, DOC_PART, DOC_TEMPO), look: F.gaze(300), nerve: late(7, 1), nerves: 0, bead: 0, whole: false, seen: 0, blew: -9, bang: null, sprites: [] }; buildGloves(); seed(45100);
    const ring = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return `${(Math.sin(a) * r).toFixed(1)},${(-Math.cos(a) * r).toFixed(1)}`; }).join(' ');
    D.glass = form(`-44,-300! -54,-304 -56,-316 -46,-320! 46,-320! 56,-316 54,-304 44,-300! 43,-200 48,-176! ${ring(BULB, 0.34, TAU - 0.34, 26)} -48,-176! -43,-200`, { w: [6, 11], shade: 0.75 - TIP, rough: 0.4, step: 6 });
    D.hollow = blot(`-33,-330! 33,-330! 33,-196 42,-166! ${ring(BULB - 10, 0.32, TAU - 0.32, 26)} -42,-166! -33,-196`, { rough: 0.4, step: 6 });
    D.backwall = blot('-190,10! -130,34 -90,4 -20,30 60,-2 120,26 190,6! 190,190! -190,190!', { rough: 1.4, step: 8 });
    // light on the glass, fixed to the room and not to the flask
    D.shine = merge(blot('-150,-34! -148,-76 -124,-116 -92,-140! -86,-130 -114,-102 -132,-70 -137,-32!', { rough: 0.7 }), blot('-152,-16 -143,-20 -140,-4 -146,4', { rough: 0.4 }), blot('-78,-150 -66,-154 -62,-146 -72,-141', { rough: 0.4 }));
    D.rimlight = blot('60,146! 110,112 142,62 150,20! 158,24 152,68 120,120 70,154!', { rough: 0.7 });
    // her: one mass of liquid that remembers having been a woman. the hair is a splash that never came down
    D.hair = form('-96,30! -136,30 -166,6 -180,-30 -168,-44 -150,-32! -134,-24 -118,-40! -146,-74 -166,-112 -152,-130 -132,-118! -106,-92 -84,-96! -96,-130 -100,-168 -80,-178 -66,-156! -48,-120 -26,-112! -24,-150 -10,-192 12,-190 14,-164! 16,-126 34,-110! 58,-138 88,-168 106,-158 96,-134! 78,-106 88,-88! 118,-108 152,-122 162,-102 142,-86! 114,-68 116,-42! 142,-46 174,-40 174,-18 150,-14! 122,-8 100,36! 0,60', { w: [3, 9], rough: 1, step: 6 });
    D.hairSh = blot('-96,50! -112,20 -140,0 -108,-10! -110,-52 -132,-92 -100,-72 -78,-74! -78,-116 -84,-146 -56,-104 -22,-92! -8,-126 2,-162 10,-116 34,-90! 62,-118 84,-144 74,-106 80,-70! 110,-86 134,-100 114,-68 108,-34! 136,-32 156,-26 124,-2 96,50!', { rough: 1.2, step: 7 });
    D.hairHi = all(['-172,-28,1 -150,-12,8 -124,-8,1', '-154,-116,1 -134,-92,9 -112,-68,1', '-88,-164,1 -82,-132,9 -64,-100,1', '-4,-180,1 -8,-146,9 -10,-112,1', '96,-150,1 78,-124,8 62,-100,1', '152,-106,1 128,-92,7 108,-70,1', '166,-30,1 144,-30,6 122,-20,1'], brush, { rough: 0.4 });
    D.face = form('-84,-52 -102,-30 -108,-4 -98,24! -112,44 -114,70 -104,88 -96,68! -84,92 -64,112 -60,140 -48,118! -28,134 -2,140 14,162 28,136! 54,126 80,102 92,122 100,92! 104,62 96,30! 110,0 104,-34 84,-56 46,-78 0,-84 -46,-76', { w: [3, 8], rough: 0.8, step: 6 });
    D.faceSh = blot('96,-120! 74,-84 100,-56! 84,-46 94,-30 104,4 80,28! 90,46 74,64 84,84 62,96 48,112 22,124 34,180! 160,170! 160,-110!', { rough: 1.2, step: 7 });
    D.faceFe = feather('92,34 76,62 84,86 60,98 46,114', { n: 11, len: [10, 30], w: 7, dir: Math.PI + 0.25 });
    D.hollows = merge(blot('-112,30! -92,40 -72,58 -62,80 -72,92! -84,74 -98,64 -114,62!', { rough: 1 }), blot('-70,-66! -48,-64 -40,-52 -28,-68 -10,-70 0,-56 12,-72 34,-72 46,-58 60,-66 90,-48! 70,-90 0,-100!', { rough: 1 }));
    D.lines = all(['-88,96,.6 -74,104,4 -60,100,.8', '-18,122,.6 2,127,4.4 24,120,.6', '-76,54,.6 -84,66,4 -80,82,.8'], brush, { rough: 0.6 });
    D.wet = merge(blot('-96,-24! -88,-46 -68,-62 -52,-66 -58,-57 -76,-46 -86,-22!', { rough: 0.5 }), blot('-102,48 -104,66 -98,72 -95,56', { rough: 0.4 }), blot('-36,112 -14,122 2,122 -14,116', { rough: 0.4 }), blot('-86,44 -72,50 -66,60 -76,56', { rough: 0.4 }));
    D.nose = form('-7,24! -10,36 -22,46 -20,58 -8,58 0,66 10,58 20,58 22,46 10,36 7,24!', { w: [1.4, 4.6], shade: 0.6, rough: 0.5 }); D.noseSh = blot('4,20! 6,40 12,48 6,60 0,70! 40,70! 30,20!', { rough: 0.4 }); D.nostril = all(['-14,55,.8 -9,51,3 -5,55,.8', '6,55,.8 11,51,3 16,55,.8'], brush, { rough: 0.2 });
    // safety goggles, evening wear
    D.frame = [1, -1].map((d) => form([[46, 0], [44, 18], [32, 36], [10, 46], [-14, 44], [-34, 32], [-45, 12], [-48, -10], [-62, -30], [-84, -50, 1], [-50, -47], [-26, -42], [0, -47], [24, -41], [40, -24]].map(([x, y, c]) => `${x * d},${y}${c ? '!' : ''}`).join(' '), { w: [3, 7], shade: 0.8, rough: 0.6 }));
    D.frameSh = [1, -1].map((d) => blot(`${44 * d},-10! ${40 * d},20 ${20 * d},40 ${-10 * d},46 ${-36 * d},34! ${-30 * d},52! ${50 * d},52! ${60 * d},-10!`, { rough: 0.5 })); D.frameHi = [1, -1].map((d) => brush(`${-70 * d},-42,1 ${-48 * d},-34,4.5 ${-40 * d},-20,1`, { rough: 0.3 }));
    // her eyebrows are not on her. they are on the glass, in marker
    D.brows = [form('-92,-88! -80,-104 -52,-110 -24,-94 -8,-74! -10,-68 -30,-80 -54,-92 -74,-90!', { w: [2.6, 2.6], rough: 1 }), form('8,-76! 24,-98 52,-118 82,-114 98,-98! 80,-100 56,-101 32,-84 12,-68!', { w: [2.6, 2.6], rough: 1 })];
    D.browLn = ['-84,-93,.8 -56,-103,2.4 -24,-86,.8', '18,-82,.8 48,-108,2.4 84,-106,.8'].map((q) => brush(q, { rough: 0.4 }));
    // phase two: what is left of the flask sits on her like a bonnet. same place as the whole one, cut in upright space
    const turn = (x, y) => `${(x * Math.cos(TIP) - y * Math.sin(TIP)).toFixed(1)},${(x * Math.sin(TIP) + y * Math.cos(TIP)).toFixed(1)}`;
    const jag = [[158, 40], [138, -26], [112, 8], [92, -62], [66, -40], [44, -84], [16, -52], [-8, -92], [-36, -56], [-64, -88], [-90, -34], [-114, -58], [-138, 22], [-158, -8]], edge = (dy, k = 1) => jag.map(([x, y]) => `${x * k},${y + dy}!`), neck = (w, h) => [turn(-w, -330), turn(w, -330), turn(w, h)];
    D.shell = form(`${turn(-44, -300)}! ${turn(-56, -316)} ${turn(56, -316)} ${turn(44, -300)}! ${turn(43, -200)} ${turn(48, -176)}! ${ring(BULB, 0.34 + TIP, 1.8, 6)}! ${edge(0).join(' ')} ${ring(BULB, -1.52, TIP - 0.34, 14)}! ${turn(-48, -176)}! ${turn(-43, -200)}`, { w: [5, 10], shade: 0.75, rough: 0.5, step: 6 });
    D.shellIn = blot(`${neck(33, -196).join('! ')}! ${turn(42, -166)}! ${ring(BULB - 11, 0.34 + TIP, 1.7, 6)}! ${edge(-13, 0.95).join(' ')} ${ring(BULB - 11, -1.44, TIP - 0.34, 14)}! ${turn(-42, -166)}! ${turn(-33, -196)}`, { rough: 0.4, step: 6 });
    const rim = jag.map((p, i) => { const a = jag[Math.max(0, i - 1)], b = jag[Math.min(jag.length - 1, i + 1)], n = (u, v) => { const x = v[1] - u[1], y = u[0] - v[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, m = i ? n(a, p) : n(p, b), o = i < jag.length - 1 ? n(p, b) : m, d = Math.max(0.45, 1 + m[0] * o[0] + m[1] * o[1]); return `${(p[0] - (m[0] + o[0]) / d * 12).toFixed(1)},${(p[1] - (m[1] + o[1]) / d * 12).toFixed(1)}!`; });      // broken glass is as thick on the steep side as on the flat one
    D.brim = form(`${edge(0).join(' ')} ${rim.reverse().join(' ')}`, { w: [2.4, 5], rough: 0.5 });
    D.cracks = all(['-60,-160,5 -40,-120,3.4! -70,-90,3! -36,-50,2.6! -60,-10,.6', '-40,-120,2.6 0,-104,2.2! 20,-120,.6', '150,40,5 110,30,3.4! 100,66,3! 60,60,2.4! 40,96,.6', '110,30,2.4 96,0,2! 70,-6,.6', '-160,30,4 -120,40,3! -110,80,2.4! -70,90,.6'], brush, { rough: 0.6 });
    seed(45290); D.bang = blot(F.star(15, 168, 262, 12), { rough: 1 });
    // the stopper. it floats, which is more than can be said for the stopper it replaced
    const rubber = (g) => {
      const body = form('-30,14 -36,-2 -26,-14 -8,-10! -14,-26 -8,-44 10,-50 26,-42 28,-24 18,-8! 34,-2 38,12 26,26 0,30 -20,26', { w: [2.4, 6], shade: 0.9, seed: 45300 }); body.draw(g, C.pale, C.ink); body.within(g, () => blot('38,-30! 20,-16 22,4 6,18 -20,20! -10,40! 50,40!', { rough: 0.6, seed: 45304 }).fill(g, C.ink));
      form('24,-32! 44,-34 50,-26 42,-20 24,-20!', { w: [1.8, 4], seed: 45308 }).draw(g, C.hot, C.ink); brush('26,-27,.6 38,-27,2 47,-27,.6', { rough: 0.2, seed: 45309 }).fill(g, C.ink); brush('-24,0,1 -12,10,4 2,4,1', { rough: 0.3, seed: 45310 }).fill(g, C.ink);
      dot(g, 13, -33, 9, 9, C.ink); dot(g, 13, -33, 6.2, 6.2, C.accent); brush('5,-36,3 -10,-32,5 -14,-28,3', { rough: 0.2, seed: 45312 }).fill(g, C.ink);
    };
    D.duck = F.sprite(rubber, [-44, -60, 58, 40]); D.sprites.push(D.duck);
    D.tag = F.sprite((g) => { form('-38,-20! 30,-20! 42,-2 30,18! -38,18!', { w: [2, 5.5], seed: 45320 }).draw(g, C.pale, C.ink); dot(g, 31, -1, 4.4, 4.4, C.ink); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = '22px Display'; g.fillText('JUICE', -5, 7); }, [-46, -28, 50, 28], { still: true }); D.sprites.push(D.tag);
  }
  /* the pose, and what is loaded on the page: she looks at it, the grin sets, and in the end she holds on to her own neck, the only thing up there with a grip */
  function doctor(s, t) {
    const m = s.mood; if (t !== D.clock) { D.clock = t; D.nerves = D.nerve(t, m === 'idle' || m === 'smug' || m === 'think' ? s.load || 0 : 0); D.bead = smooth(0.34, 0.62, D.nerves); }
    const p = D.pose(s, t), n = D.nerves; if (n < 0.02) return p;
    const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.55) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.56 + 0.2 * b, 0.68 + 0.2 * b), c * 0.92), q = p.mouth, j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.6;
    return { ...p, x: p.x - 12 * c, y: p.y - 4 * c, tip: p.tip - 0.15 * c, slosh: p.slosh - 0.12 * c, face: [p.face[0] - 12 * c, p.face[1] - 6 * c + 5 * peek * (1 - c)], turn: lerp(p.turn, -0.13, c), fat: [lerp(p.fat[0], 0.98, c), lerp(p.fat[1], 1.12, c)], lead: F.mix(p.lead, [0.05, 1, 1], peek), iris: p.iris * (1 - 0.45 * Math.max(b * 0.6, c)), top: p.top.map((v) => v * (1 - b)), bot: p.bot.map((v) => v * (1 - b)), own: p.own * (1 - 0.7 * b) * (1 - c), boil: Math.max(p.boil, c), duck: Math.max(p.duck, 0.45 * c), hair: lerp(p.hair, 1.22, c), tap: b > 0.3 ? 0 : p.tap, grip: Math.max(p.grip, c), wipe: p.wipe * (1 - b),
      mouth: { ...q, w: lerp(q.w, 56, b), l: lerp(q.l, -4 + 12 * c, b), r: lerp(q.r, -6 + 14 * c, b), top: lerp(q.top, 6, b), open: lerp(q.open, 25 + j, b), skew: q.skew * (1 - b), tooth: lerp(q.tooth, 13, b), grit: Math.max(q.grit, b) }, tongue: p.tongue * (1 - b),
      glove: F.mix(p.glove, [178 + j, -212, -0.72], c), fingers: F.mix(p.fingers, GRAB, c), elbow: F.mix(p.elbow, [240, -58], c) };
  }
  /* where the flask is this frame. everything sloshes a little late */
  function vessel(t, p, s, lean) {
    const w = 2.5, k = p.own * (1 - lean) * (s.calm ? 0.35 : 1), jolt = s.hurt * s.hurt * (s.calm ? 0 : 1);
    return { x: p.x + Math.sin(t * w) * 7 * k + noise1(t * 38, 6) * 13 * jolt, y: p.y + Math.cos(t * w) * 3 * k + p.sink - 9 * jolt - s.beat * 3, a: p.tip + Math.sin(t * w + 0.6) * 0.045 * k + noise1(t * 30, 3) * 0.09 * jolt, size: p.size * (1 - jolt * 0.04), tilt: p.slosh - Math.sin(t * w - 0.8) * 0.13 * k + noise1(t * 26, 8) * 0.3 * jolt };
  }
  /* she rises, wobbles, pops, and starts again. 1 just before the pop */
  const RHYTHM = 3.4;
  function swelling(t) { const k = (t / RHYTHM) % 1; return k < 0.94 ? smooth(0, 0.94, k) - 0.5 * Math.exp(-k * 13) * Math.cos(k * 46) : 1 - (k - 0.94) / 0.06; }

  function boss(g, t, s) {
    s = leaving(s, t);
    const p = doctor(s, t), e = s.enraged, broke = e > 0.55, jig = s.calm ? 0 : 1, lean = s.mood === 'idle' ? F.beat(t, 8.4, 3.9, 0.36, 0.1, 3) * jig * smooth(0.2, 0.9, s.moodT) * (1 - D.bead) : 0, f = vessel(t, p, s, lean), swell = swelling(t) * p.own * (1 - lean) * (s.calm ? 0.5 : 1);
    const k = { lean, swell, broke, e, see: D.look(s, t, f.x, f.y - 30) };
    g.save(); hoses(g, t, s, p, f, e);
    if (broke) spare(g, t, s, k, { x: -190, y: -196 + Math.sin(t * 1.3) * 9, k: 0.54 * outBack(clamp((e - 0.6) * 5)), turn: -0.2 + Math.sin(t * 1.1) * 0.1, melt: 0.7, fat: [0.94, 1.1], root: [-190, 10], face: 0 });
    at(g, f.x, f.y, f.a, f.size, () => {
      if (!broke) {
        D.glass.draw(g, C.pale, C.ink); D.hollow.fill(g, C.ink);
        g.save(); D.hollow.clip(g); g.rotate(-f.a); inside(g, t, s, p, f, k); g.restore();
      } else at(g, 0, 0, -TIP, 1, () => { D.shell.draw(g, C.pale, C.ink); D.shellIn.fill(g, C.ink); });
      if (p.duck < 2.2) { g.save(); (broke ? { clip() { g.beginPath(); g.rect(-33, -330, 66, 180); g.clip(); } } : D.hollow).clip(g); const fall = Math.max(0, -p.duck) / 2.4, y = lerp(-226 - Math.sin(t * 2.3) * 5 * (1 - lean) - clamp(p.duck) * 22 - Math.max(0, p.duck - 1) * 110, 128, fall * fall); at(g, fall * 40 + clamp(p.duck) * noise1(t * 24, 5) * 5, y, 0.12 * Math.sin(t * 1.9) - f.a * (0.35 + fall * 0.65), 1.02, () => D.duck.draw(g)); g.restore(); }
    });
    if (broke) at(g, f.x, f.y, 0, f.size, () => inside(g, t, s, p, f, k));
    if (e > 0.12 && !broke) at(g, f.x, f.y, f.a - TIP, f.size, () => { g.save(); g.translate(1.6, 2); D.cracks.fill(g, C.ink); g.restore(); D.cracks.fill(g, C.pale); });
    // brows, in marker, on the outside of the glass
    at(g, f.x, f.y, f.a - TIP, f.size, () => { if (broke) D.brim.draw(g, C.pale, C.ink); [0, 1].forEach((i) => { D.brows[i].draw(g, C.ink, C.pale); D.browLn[i].fill(g, C.pale); }); });
    if (!broke) at(g, f.x, f.y, 0, f.size, () => { D.shine.fill(g, C.pale); if (Math.abs(p.tip - TIP) < 0.5) D.rimlight.fill(g, C.deep); });
    tag(g, t, p, f);
    if (D.bead > 0.02) { const u = (t * 0.33) % 1, z = smooth(0, 0.2, u) * D.bead * (1 - smooth(0.92, 1, u)), v = smooth(0.4, 1, u); F.drop(g, f.x - 104 - 20 * Math.sin(v * 3.1), f.y - 84 + 10 * smooth(0.1, 0.4, u) + 140 * v, 14 * z + 0.01, Math.PI / 2, C.pale, C.ink); }      // on the glass, but it is hers
    smash(g, t, f, broke);
    steam(g, t, p, f);
    if (p.over < 0.5) arm(g, t, p, e);
    g.restore();
    for (const [x, y, z, i] of W.sud) at(g, x + Math.sin(t * 0.5 + x) * 5, y + Math.sin(t * 0.9 + x) * 3, 0, z, () => W.foam[i][broke ? 1 : 0].draw(g));
  }
  /* what it says on the bottle. it hangs from the neck, over the edge of the desk too */
  function tag(g, t, p, f) {
    const c = Math.cos(f.a), d = Math.sin(f.a), x = f.x + (46 * c + 184 * d) * f.size, y = f.y + (46 * d - 184 * c) * f.size, w = Math.sin(t * 2.5 - 1.2) * 0.16 * p.own + noise1(t * 9, 4) * (1 - p.own) * 0.3; line(g, [[x, y, 2.6], [x + 5 - w * 16, y + 24, 2.6]], C.ink); at(g, x + 5 - w * 16, y + 22, 1.6 + w, 1, () => { g.translate(-31, 1); D.tag.draw(g); });
  }
  const DUCK_EYES = [[1, -43, 9], [19, -41, 9.6]];                    // he knows
  /* two arms of one hose each. they come out of the back of the flask, where the shoulders would be, and one can follow both of them to a glove */
  const wrist = (p, e) => { const lift = 104 * smooth(0.62, 0.78, e) * p.own; return { x: p.glove[0] + lift * 0.04, y: p.glove[1] - lift, a: p.glove[2] + 0.3 * lift / 104, up: lift }; };
  function hoses(g, t, s, p, f, e) {
    const c = e > 0.65 ? C.hot : C.deep, w = wrist(p, e), q = corner(96, -8), up = smooth(0, 1, s.lift || 0), sway = Math.sin(t * 2.5 - 0.9) * 4 * p.own, k = 0.84;
    const cx = q.x - up * 210 + SEAT[0] * k, cy = q.y - up * 230 + SEAT[1] * k, b = SEAT[2] - 0.6 * up, ox = cx - Math.sin(b) * 56, oy = cy + Math.cos(b) * 56;
    hose(g, [[f.x - 40, f.y + 20, 66], [lerp(f.x - 40, ox, 0.62) + 6, Math.min(oy, f.y + 20) - 34 + sway, 70], [ox + (cx - ox) * 0.1, oy + (cy - oy) * 0.1, 66], [cx, cy, 60]], c);
    hose(g, [[f.x + 74, f.y + 112, 80], [lerp(f.x + 74, p.elbow[0], 0.6), lerp(f.y + 112, p.elbow[1], 0.6) + 12, 82], [p.elbow[0], p.elbow[1] - w.up * 0.55 + sway, 80], [w.x - Math.sin(w.a) * 42, w.y + Math.cos(w.a) * 42, 70]], c);
  }
  function arm(g, t, p, e) {
    const c = e > 0.65 ? { fill: C.deep, ink: C.ink, hi: C.pale } : RUBBER, { x, y, a } = wrist(p, e);
    at(g, x, y, a, 1, () => glove(g, p.fingers, c));
    if (p.gift > 0.05) at(g, x - 14, y - 98, a + Math.sin(t * 29) * 0.03, -1.95 * p.gift, () => { D.duck.draw(g); for (const [ex, ey, r] of DUCK_EYES) { dot(g, ex, ey, r + 2, r + 2.4, C.ink); dot(g, ex, ey, r, r + 0.4, C.pale); dot(g, ex + 2.5 + Math.sin(t * 33) * 0.6, ey + 3, 2.2, 2.4, C.ink); } }, 1.95 * p.gift);
    if (p.tap > 0.5 && Math.sin(t * 8) < -0.2) { const X = x + Math.sin(a) * 122, Y = y - Math.cos(a) * 122; for (let i = 0; i < 5; i++) { const b = a - Math.PI / 2 + (i - 2) * 0.5; line(g, [[X + Math.cos(b) * 13, Y + Math.sin(b) * 13, 1], [X + Math.cos(b) * 20, Y + Math.sin(b) * 20, 4.5], [X + Math.cos(b) * 34, Y + Math.sin(b) * 34, 0.6]], C.pale); } }
  }
  /* the moment the flask goes: a flash as big as she is, and everything that was glass leaves */
  function smash(g, t, f, broke) {
    if (broke && D.whole && t >= D.seen && t - D.seen < 0.2) D.blew = t; if (!broke || t < D.blew) D.blew = -9; D.whole = !broke; D.seen = t; const u = t - D.blew; if (u > 0.7) return;
    if (u < 0.1 && !Stage.calm) at(g, f.x, f.y + 20, 0.2, u < 0.05 ? 0.94 : 1.12, () => { D.bang.fill(g, C.ink); at(g, 0, 0, 0, 0.92, () => D.bang.fill(g, C.pale)); if (u > 0.05) at(g, 0, 0, 0, 0.74, () => D.bang.fill(g, C.ink)); });
    for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + 0.3 * F.hash(i), v = 330 + 260 * Math.abs(F.hash(i * 3 + 1)), r = 120 + v * u, x = f.x + Math.cos(a) * r, y = f.y + Math.sin(a) * r * 0.9 + 620 * u * u, z = (13 + 15 * Math.abs(F.hash(i * 5))) * (1 - smooth(0.45, 0.7, u)); if (z < 1 || u < 0.1) continue; at(g, x, y, a + u * 11 * F.hash(i * 7), 1, () => { g.beginPath(); g.moveTo(-z, z * 0.5); g.lineTo(z * 0.1, -z * 1.3); g.lineTo(z * 0.8, z * 0.7); g.closePath(); g.lineJoin = 'miter'; g.lineWidth = 7; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.pale; g.fill(); }); }
  }
  function steam(g, t, p, f) {
    if (p.puff < 0.1) return; const x0 = f.x + Math.sin(f.a) * LIP * f.size, y0 = f.y - Math.cos(f.a) * LIP * f.size;
    for (let i = 0; i < 4; i++) { const u = (t * (0.5 + p.puff * 0.7) + i / 4) % 1, x = x0 + u * 26 + Math.sin(u * 7 + i) * 9, y = y0 - u * 60; bubble(g, x, y, (6 + 8 * u) * p.puff * (1 - u * u), C.accent, C.ink, C.pale); }
  }
  function inside(g, t, s, p, f, k) {
    const { lean, broke, see } = k, still = 1 - lean;
    if (!broke) D.backwall.fill(g, C.deep);
    const c = Math.cos(p.turn), d = Math.sin(p.turn), fat = [p.fat[0] * (1 + k.swell * 0.07 + lean * 0.2) * (broke ? 1.06 : 1), p.fat[1] * (1 + k.swell * 0.09 + lean * 0.12) * (broke ? 0.98 : 1)], melt = p.melt + (broke ? 0.3 : 0) - lean * 0.1, fx = p.face[0] - Math.sin(t * 2.5 - 0.6) * 5 * p.own * still, fy = p.face[1] - k.swell * 7 + (broke ? 22 : 0), R0 = broke ? 170 : GLASS - 20;
    const run = (x, y, o) => {
      const low = smooth(-10, 130, y), drip = 0.5 + 0.5 * Math.sin(x * 0.088 + 1) * Math.sin(x * 0.043 + 4);
      const X = x * fat[0] + Math.sin(t * 1.9 + y * 0.03) * 3 * still, Y = y * fat[1] + melt * low * (20 + 80 * drip) + Math.sin(t * 2.3 + x * 0.035) * 2 * still;
      const u = X * c - Y * d + fx, v = X * d + Y * c + fy, r = Math.hypot(u, v), z = r > R0 ? (R0 + 20 * (1 - Math.exp((R0 - r) / 20))) / r : 1; o[0] = u * z; o[1] = v * z;
    };
    const high = p.hair * (1 + k.swell * 0.08), hair = (x, y, o) => run(x, y < -50 ? -50 + (y + 50) * high + Math.sin(t * 3.1 + x * 0.06) * 6 * clamp((-50 - y) / 60) * still : y, o);
    const n = Math.round(4 + p.boil * 9); if (still > 0.5) for (let i = 0; i < n; i++) { const u = (t * (0.4 + p.boil * 0.5) * (1 + 0.3 * F.hash(i * 5)) + i * 0.31) % 1, x = F.hash(i * 13) * 140 + Math.sin(t * 3 + i) * 5; bubble(g, x, 100 - u * 220, (3 + 5 * Math.abs(F.hash(i * 3))) * Math.min(1, u * 5), C.accent, C.ink, C.pale); }
    if (broke) { g.save(); g.rotate(f.a - TIP); D.shellIn.clip(g); g.rotate(TIP - f.a); }
    D.hair.draw(g, C.deep, C.ink, hair); D.hair.within(g, () => D.hairSh.fill(g, C.ink, hair), hair); D.hairHi.fill(g, broke ? C.hot : C.pale, hair); if (broke) g.restore();
    // the pool she stands in, and is
    const wide = broke ? 330 : 180, Y = 92 + p.level + (broke ? 18 : 0), surf = (x) => Y + (broke ? 0 : f.tilt * x) + Math.sin(x * 0.05 + t * 3 * still) * 3 - 34 * (1 - p.level / 90) * Math.exp(-(x - fx) * (x - fx) / 5000);
    for (const [e, col] of [[-6, C.ink], [0, C.accent]]) { g.beginPath(); for (let x = -wide; x <= wide; x += 15) g.lineTo(x, surf(x) + e); g.lineTo(wide, 220); g.lineTo(-wide, 220); g.fillStyle = col; g.fill(); }
    line(g, [[fx - 104, surf(fx - 104) + 13, 0.8], [fx - 76, surf(fx - 76) + 16, 5], [fx - 44, surf(fx - 44) + 22, 0.8]], C.pale); line(g, [[fx + 60, surf(fx + 60) + 26, 0.8], [fx + 90, surf(fx + 90) + 18, 7], [fx + 126, surf(fx + 126) + 12, 0.8]], C.ink);

    D.face.draw(g, C.accent, C.ink, run); D.face.within(g, () => { D.faceSh.fill(g, C.ink, run); D.faceFe.fill(g, C.ink, run); D.hollows.fill(g, C.ink, run); }, run);
    D.lines.fill(g, C.ink, run); D.wet.fill(g, C.pale, run);
    const q = [0, 0], shut = lean > 0.1 || p.cross > 0.1 || s.mood === 'dying' || p.gift > 0.1 || p.top[0] + p.slip[1] > 14 ? 0 : Math.max(F.blink(t, 3.7), s.hurt > 0.6 ? 1 : 0), look = { x: lerp(lerp(see.x, p.lead[0], p.lead[2]), 0, lean), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.42, lean) };
    D.nose.draw(g, C.accent, C.ink, run); D.nose.within(g, () => D.noseSh.fill(g, C.ink, run), run); D.nostril.fill(g, C.ink, run);
    const u = (t * 0.7) % 1; run(0, 66, q); if (still > 0.5 && u < 0.9) F.drop(g, q[0], q[1] + 4 + u * u * 74, 5.5 * smooth(0, 0.4, u), Math.PI / 2, C.accent, C.ink);
    const m = { ...p.mouth }; m.open += (Math.sin(t * 5) * 2 * p.own + k.swell * 4) * still + s.talk * 24 * Math.abs(Math.sin(t * 11)); if (lean) { m.w += 16 * lean; m.l -= 8 * lean; m.r -= 4 * lean; m.open = lerp(m.open, 30, lean); m.grit = lerp(m.grit, 1, lean); m.skew *= 1 - lean; }
    maw(g, m, (x, y, o) => run(x, y + 66, o), { ink: C.ink, throat: broke ? C.hot : C.ink, lip: C.deep, teeth: C.pale, tongue: broke ? C.ink : C.hot }, { n: 8, gap: 5, tongue: p.tongue * (1 - lean), sag: 0.3 + melt });
    if (p.flat > 0.5) {                                                 // where she touches the window
      const print = (x, y, r, h) => { run(x, y, q); dot(g, q[0], q[1], r + 2, h + 2, C.ink); dot(g, q[0], q[1], r, h, C.pale); line(g, [[q[0] - r * 0.6, q[1] + h * 0.2, 0.6], [q[0], q[1] + h * 0.4, 2.4], [q[0] + r * 0.6, q[1] + h * 0.1, 0.6]], C.accent); };
      print(-62, 58, 19, 25); print(64, 60, 18, 24); print(0, 40, 29, 17); run(0, 78 + m.top - m.lip * 0.6, q); dot(g, q[0] - 6, q[1], 17, 4.6, C.pale, p.turn); run(0, 70 + m.open + m.lip * 0.4, q); dot(g, q[0] + 4, q[1], 13, 4.2, C.pale, p.turn);
    }
    // a bubble from the gap in her teeth, one per breath
    if (p.own > 0.5 && still > 0.5) { const b = (t / RHYTHM) % 1; run(m.w * 0.36, 66 + (m.r + m.top) * 0.4 + 18, q); if (b < 0.94 && b > 0.35) bubble(g, q[0], q[1], 26 * Math.pow((b - 0.35) / 0.59, 1.6), C.accent, C.ink, C.pale); else if (b >= 0.94) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, r = 22 + (b - 0.94) * 300; line(g, [[q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r, 5], [q[0] + Math.cos(a) * (r + 15), q[1] + Math.sin(a) * (r + 15), 0.8]], C.pale); } }
    // the goggles float. in the big idle one of them comes loose and goes on staring
    for (const [i, x, side] of [[1, 49, -1], [0, -49, 1]]) {
      run(x * (1 + p.apart), 0, q); const y = q[1] + p.slip[i] + (i ? lean * 30 + (broke ? 24 + Math.sin(t * 1.4) * 4 : 0) : 0), bob = Math.sin(t * 2.2 + i * 1.7) * 2.5 * still;
      at(g, q[0], y + bob, p.turn + side * 0.04 + (i ? lean * 0.2 + (broke ? 0.24 : 0) : 0), 1, () => { D.frame[i].draw(g, C.hot, C.ink); D.frame[i].within(g, () => D.frameSh[i].fill(g, C.ink)); D.frameHi[i].fill(g, C.pale); });
      lens(g, q[0], y + bob, 35, { look: p.flat > 0.5 ? { x: look.x - side * 0.5, y: look.y + side * 0.35 } : look, iris: p.iris * (1 - lean * 0.4) * (broke ? 0.8 : 1), pupil: p.pupil, cross: p.cross, top: Math.max(p.top[i] * (1 - lean), shut), bot: Math.max(p.bot[i] * (1 - lean), shut * 0.3), ang: p.ang * side * (1 - shut), flash: p.flash, screw: p.flat > 0.5 && i ? 0 : p.screw, side, crack: i || broke ? 1 : 0 }, { ink: C.ink, white: C.pale, iris: broke ? C.hot : C.deep, lid: C.accent, flash: broke ? C.hot : C.pale });
    }
    // somebody has been drawing on the glass. it runs with her all the same
    if (BT.Doodles) { const E = [-1, 1].map((d, i) => { run(d * 49 * (1 + p.apart), 0, q); return [q[0], q[1] + p.slip[i] + (i ? lean * 30 + (broke ? 24 : 0) : 0), 36]; }), M1 = [0, 0], N1 = [0, 0], B1 = [0, 0]; run(m.l * 0, 64 + m.top * 0.5, M1); run(0, 120 + m.open * 0.2, N1); run(0, -56, B1); BT.Doodles.draw(g, t, { eyes: E, mouth: [M1[0], M1[1], Math.min(58, m.w * 0.9)], chin: N1, brow: [B1[0], B1[1], 64], top: [B1[0] * 0.9, B1[1] - 28, 74, 66], k: 1.15 }); }
  }
  /* phase two is a crowd. two more tries at the same face, neither of them finished */
  function spare(g, t, s, k, o) {
    const gone = s.mood === 'dying' ? smooth(0.1, 1.2, s.moodT) : 0; if (gone) o = { ...o, y: o.y + 64 * gone, melt: o.melt + 0.9 * gone, fat: [o.fat[0] * (1 + 0.1 * gone), o.fat[1] * (1 - 0.3 * gone)] }; if (o.k < 0.05) return; const z = o.k, c = Math.cos(o.turn), d = Math.sin(o.turn), q = [0, 0];
    if (o.root) tube(g, [[o.root[0], o.root[1], 96], [lerp(o.root[0], o.x, 0.4) + Math.sin(t * 1.6) * 8, lerp(o.root[1], o.y, 0.45), 52], [o.x, o.y + 40, 44]], C.accent, { w: [3, 7], ink: C.ink, inside: (a, b, N) => combed(a, b, N, 0.14, C.ink, 4) });
    const run = (x, y, r) => { const low = smooth(-10, 130, y), X = x * o.fat[0] + Math.sin(t * 2.1 + y * 0.03 + o.x) * 5, Y = y * o.fat[1] + o.melt * low * (20 + 60 * (0.5 + 0.5 * Math.sin(x * 0.088 + o.x) * Math.sin(x * 0.043 + 2))) + Math.sin(t * 2.6 + x * 0.04) * 3; r[0] = o.x + (X * c - Y * d) * z; r[1] = o.y + (X * d + Y * c) * z; };
    if (o.root) { D.hair.draw(g, C.ink, C.ink, run); D.hairHi.fill(g, C.hot, run); }      // black: in the purple of the gloves the locks looked like fingers
    D.face.draw(g, C.accent, C.ink, run); D.face.within(g, () => { D.faceSh.fill(g, C.ink, run); D.hollows.fill(g, C.ink, run); }, run); D.wet.fill(g, C.pale, run);
    const talk = s.talk * 20 * Math.abs(Math.sin(t * 11 + 1));
    maw(g, s.mood === 'dying' || s.mood === 'dread' ? { w: 34 * z, l: 14 * z, r: 12 * z, top: -2 * z, open: (24 + Math.sin(t * 23 + o.x) * 3) * z, tooth: 9 * z, low: 8 * z, grit: 1, lip: 4.5 } : o.face ? { w: 74 * z, l: -10 * z, r: -20 * z, top: 8 * z, open: (34 + Math.abs(Math.sin(t * 6)) * 12 + talk) * z, tooth: 16 * z, lip: 4.5 } : { w: 44 * z, l: 20 * z, r: 14 * z, top: -4 * z, open: (34 + Math.sin(t * 3) * 8 + talk) * z, tooth: 13 * z, lip: 4.5 }, (x, y, r) => run(x / z, y / z + 70, r), { ink: C.ink, throat: C.hot, lip: C.deep, teeth: C.pale, tongue: C.ink }, { n: 6, gap: 4, sag: 0.2 });
    for (const [i, x, side] of [[0, -50, 1], [1, 50, -1]]) { run(x, (i ? 20 : 0) * o.melt, q); const r = 35 * z; dot(g, q[0], q[1], r + 9, r + 9, C.ink); dot(g, q[0], q[1], r + 6, r + 6, C.hot); lens(g, q[0], q[1], r, { look: s.mood === 'crossed' ? { x: o.x < 0 ? 1 : -0.9, y: o.x < 0 ? 0.15 : -0.7 } : k.see, iris: 0.42, pupil: 0.5, top: Math.max(s.mood === 'dying' || s.mood === 'dread' || s.mood === 'crossed' ? 0 : o.face ? 0.1 : 0.42, F.blink(t, 3.1, o.x)), bot: o.face ? 0.2 : 0, ang: (o.face ? 0.3 : -0.42) * side, flash: s.mood === 'windup' ? 1 : 0, screw: s.mood === 'hurt' ? 1 : 0, side, crack: 0 }, { ink: C.ink, white: C.pale, iris: C.hot, lid: C.accent, flash: C.hot }); }
  }
  function bossHand(g, t, s) {
    s = leaving(s, t);
    const p = doctor(s, t), e = s.enraged, broke = e > 0.55, q = corner(100, -8);
    const tap = (i) => { const k = (t % 2.7) * 3.4 - (3 - i) * 0.5; return p.grip < 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    if (broke) {                                                        // she is not staying on her side of the desk
      const k = clamp((e - 0.55) * 3), w = 420, runs = (pad) => { g.beginPath(); g.moveTo(-w, pad ? -6 : -11); for (let i = 0, x = -w; x < w; i++) { const v = 13 + 17 * Math.abs(F.hash(i * 7 + 2)), gap = 14 + 34 * Math.abs(F.hash(i * 5 + 9)), l = (12 + 34 * Math.pow(Math.abs(F.hash(i * 3 + 1)), 1.6) + Math.sin(t * 1.1 + i * 2) * 4) * k; g.quadraticCurveTo(x + gap * 0.5, 2 + pad, x + gap - pad * 0.6, 5 + pad); g.lineTo(x + gap - pad * 0.7, l); g.bezierCurveTo(x + gap - pad * 0.7, l + v * 0.7 + pad, x + gap + v + pad * 0.7, l + v * 0.7 + pad, x + gap + v + pad * 0.7, l); g.lineTo(x + gap + v + pad * 0.6, 5 + pad); x += gap + v; } g.lineTo(w, pad ? -6 : -11); g.closePath(); };
      g.save(); g.translate(0, Stage.pageToScene(0, -Stage.view.pageH / 2).y); runs(5); g.fillStyle = C.ink; g.fill(); runs(0); g.fillStyle = C.accent; g.fill(); g.restore();
      spare(g, t, s, { see: D.look(s, t, 0, -190) }, { x: 142, y: 6 - 30 * outBack(clamp((e - 0.75) * 5)) + Math.sin(t * 1.1) * 3, k: 0.6 * outBack(clamp((e - 0.75) * 6)), turn: 0.1 + Math.sin(t * 0.9) * 0.05, melt: 0.5, fat: [1.42, 0.7], root: null, face: 1 });
    }
    clutch(g, q.x, q.y, { drum: tap, lift: s.lift, press: p.grip + s.hurt, fill: e > 0.65 ? C.deep : C.hot, torn: e > 0.8, t });
    if (p.over >= 0.5) {                                                // the neck comes down over the page, and the glove with it
      const f = vessel(t, p, s, 0); g.save(); g.beginPath(); g.rect(-500, -14, 1000, 500); g.clip(); at(g, f.x, f.y, f.a, f.size, () => { D.glass.draw(g, C.pale, C.ink); D.hollow.fill(g, C.accent); }); tag(g, t, p, f); g.restore();
      arm(g, t, p, e);
    }
  }

  /* ================================================================ ACID  (page space) */
  const toPage = (x, y) => { const q = Stage.sceneToScreen(x, y); return Stage.screenToPage(q.x, q.y); };
  /* a flat round-lobed puddle */
  function splat(g, x, y, r, sd, wob = 0, sy = 1) {
    const n = 13, P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = r * (i % 2 ? 0.8 : 1.08) * (1 + 0.16 * F.hash(i * 7 + sd)) * (1 + 0.04 * Math.sin(wob + i * 2)); P.push([x + Math.cos(a) * k, y + Math.sin(a) * k * sy]); }
    for (let i = 0; i <= n; i++) { const a = P[i % n], b = P[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; i ? g.quadraticCurveTo(a[0], a[1], mx, my) : g.moveTo(mx, my); } g.closePath();
  }
  /* it creeps in from the edges of the square and leaves the mark readable in the middle */
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1;
    const pass = (pad, color) => a.cells.forEach((c, i) => {
      const z = c.size, b = near ? 0.5 + 0.5 * Math.sin(t * 7 + i) : 0.4, out = z * (0.5 + 0.03 * b) + pad, hole = z * (near ? 0.36 - 0.03 * b : 0.42) - pad * 0.8, n = 16;
      g.beginPath(); for (let k = 0; k <= n; k++) { const q = k / n * TAU - Math.PI / 4, m = 1 / Math.max(Math.abs(Math.cos(q)), Math.abs(Math.sin(q))), r = out * lerp(1, m, 0.72) * (1 + 0.035 * Math.sin(t * 3 + k * 2.3 + i)); g.lineTo(c.x + Math.cos(q) * r, c.y + Math.sin(q) * r); } g.closePath();
      for (let k = n; k >= 0; k--) { const q = k / n * TAU, r = hole * (1 + 0.1 * Math.sin(k * 2.4 + i * 3) + 0.05 * Math.sin(t * 4 + k * 1.7)); k === n ? g.moveTo(c.x + Math.cos(q) * r, c.y + Math.sin(q) * r) : g.lineTo(c.x + Math.cos(q) * r, c.y + Math.sin(q) * r); } g.closePath();
      g.fillStyle = color; g.fill('evenodd');
    });
    pass(5, C.ink); pass(0, near && Math.sin(t * 9) > 0.7 ? C.pale : C.accent);
    a.cells.forEach((c, i) => {
      const z = c.size, q = z / 88; line(g, [[c.x - z * 0.42, c.y - z * 0.16, 1], [c.x - z * 0.41, c.y - z * 0.34, 5 * q], [c.x - z * 0.24, c.y - z * 0.43, 1]], C.pale);
      for (let k = 0; k < (near ? 5 : 2); k++) { const u = (t * (near ? 1.1 : 0.6) + k * 0.23 + i * 0.4) % 1, w = k / 5 * TAU + i * 2, x = c.x + Math.cos(w) * z * 0.44, y = c.y + Math.sin(w) * z * 0.42 - u * 12; if (u < 0.88) bubble(g, x, y, 8 * q * smooth(0, 0.7, u), C.accent, C.ink, C.pale); else for (let j = 0; j < 4; j++) { const e = j / 4 * TAU + k; line(g, [[x + Math.cos(e) * 8, y + Math.sin(e) * 8, 3], [x + Math.cos(e) * 14, y + Math.sin(e) * 14, 0.6]], C.ink); } }
      const u = (t * 0.8 + i * 0.37) % 1; if (near && u < 0.55) { const y0 = -Stage.view.pageH / 2 - 10, y = lerp(y0, c.y - z * 0.4, u * u / 0.3); F.drop(g, c.x + z * 0.1, Math.min(y, c.y - z * 0.4), 7 * q, Math.PI / 2, C.accent, C.ink); }
    });
  }
  const attack = {
    dur: ACID.dur, hit: ACID.lands / ACID.dur,
    draw(g, p, a) {
      const t = p * ACID.dur, cells = a.cells.slice().sort((x, y) => x.y - y.y || x.x - y.x), pour = DOC.attack(Math.min(t, 0.95), t), from = toPage(pour.x + Math.sin(pour.tip) * LIP, pour.y - Math.cos(pour.tip) * LIP);
      const flat = Stage.calm ? 0.5 : 1;
      if (t < ACID.lands) cells.forEach((c, i) => { const k = clamp(t / ACID.leaves), r = c.size * lerp(1.1, 0.42, k * k); for (const [w, col] of [[12, C.ink], [6, k > 0.7 ? C.pale : C.accent]]) { g.lineWidth = w; g.strokeStyle = col; g.setLineDash([r * 0.5, r * 0.28]); g.lineDashOffset = t * 260; g.beginPath(); g.arc(c.x, c.y, r, 0, TAU); g.stroke(); } g.setLineDash([]); });
      cells.forEach((c, i) => {
        const born = ACID.lands + i * ACID.step, go = born - 0.1, end = ACID.lands + ACID.hold + i * 0.03, u = t - born, z = c.size, sd = a.seed * 13 + i * 29;
        // ---- the puddle: slaps down, eats, and is gone
        if (u >= 0) {
          if (u < 0.13) { const v = u < 0.09 ? 1 : 1 - (u - 0.09) / 0.04; for (const [pad, col] of [[7, C.ink], [0, C.accent]]) { g.beginPath(); for (let j = 0; j < 18; j++) { const w = j / 18 * TAU + sd, r = z * (j % 2 ? 0.5 : 1.12 + 0.3 * F.hash(sd + j)) * v * flat + pad; g.lineTo(c.x + Math.cos(w) * r, c.y + Math.sin(w) * r); } g.closePath(); g.fillStyle = col; g.fill(); } }
          const eat = clamp((t - end - 0.12) / (ACID.dur - end - 0.16)), k = (u < 0.06 ? lerp(0.3, 1.3, u / 0.06) : lerp(1.3, 1, clamp((u - 0.06) / 0.14))) * (1 - inCubic(eat));
          if (k > 0.03) {
            const r = z * 0.62 * k; for (const [pad, col] of [[7, C.ink], [0, C.accent]]) { g.beginPath(); splat(g, c.x, c.y, r + pad, sd, t * 9); g.fillStyle = col; g.fill(); }
            g.beginPath(); splat(g, c.x + r * 0.08, c.y + r * 0.1, r * lerp(0.3, 0.86, clamp(u * 2.4)), sd + 5, t * 11); g.fillStyle = C.ink; g.fill(); g.beginPath(); splat(g, c.x + r * 0.1, c.y + r * 0.14, r * lerp(0.1, 0.7, clamp(u * 2.4)), sd + 9, t * 8); g.fillStyle = C.deep; g.fill();
            line(g, [[c.x - r * 0.86, c.y - r * 0.06, 1], [c.x - r * 0.72, c.y - r * 0.56, 7 * k], [c.x - r * 0.2, c.y - r * 0.86, 1]], C.pale);
            for (let j = 0; j < 5; j++) { const w = (t * 2.2 + j * 0.27) % 1; bubble(g, c.x + F.hash(sd + j) * r * 0.62, c.y + F.hash(sd + j * 5) * r * 0.5 - w * 14, z * 0.1 * smooth(0, 0.6, w) * (w < 0.86 ? 1 : 0), C.accent, C.ink, C.pale); }
          }
          for (let j = 0; j < 11; j++) { const w = F.hash(sd + j * 3) * Math.PI, v = z * (3 + 2.2 * F.hash(sd + j * 7)) * flat, x = c.x + Math.cos(w) * v * u, y = c.y + Math.sin(w) * v * u * 0.8 - 190 * u + 900 * u * u, r = z * 0.085 * (1 + 0.5 * F.hash(sd + j)) * (1 - u / 0.62); if (r > 0.6) F.drop(g, x, y, r, Math.atan2(Math.sin(w) * v * 0.8 - 190 + 1800 * u, Math.cos(w) * v), j % 4 ? C.accent : C.pale, C.ink); }
          for (let j = 0; j < 3; j++) { const w = clamp((u - 0.12 - j * 0.07) * 1.5); if (w <= 0 || w >= 1) continue; const d = F.hash(sd + j * 2) > 0 ? 1 : -1, x = c.x + (j - 1) * z * 0.3, y = c.y - w * z * 1.05, b = 13 * Math.sin(w * Math.PI); line(g, [[x, y + 34, 0.6], [x + 10 * d, y + 16, b], [x - 7 * d, y - 4, b * 0.8], [x + 8 * d, y - 22, b * 0.4], [x + 2 * d, y - 32, 0.4]], j === 1 ? C.deep : C.ink); }
        }
        // ---- the rope of it, from the lip to the square
        if (t > go && t < end) {
          const head = clamp((t - go) / 0.1), tail = Math.pow(clamp((t - end + 0.12) / 0.12), 2), hx = (from.x + c.x) / 2 + (c.x < from.x ? -30 : 20), hy = Math.min(from.y, c.y) - 70 + i * 12, P = []; for (let j = 0; j <= 8; j++) { const k = lerp(tail, head * head, j / 8), v = 1 - k; P.push([v * v * from.x + 2 * v * k * hx + k * k * c.x + Math.sin(t * 40 + j * 1.8) * 3, v * v * from.y + 2 * v * k * hy + k * k * c.y, lerp(30, 20, k) * (0.8 + 0.25 * Math.sin(j * 2.2 - t * 50)) * z / 88 + 6]); }
          line(g, P.map((q) => [q[0], q[1], q[2] + 11]), C.ink); line(g, P, C.accent); line(g, P.map((q) => [q[0] - q[2] * 0.2, q[1] - 1, q[2] * 0.2]), C.pale); if (head < 1) { const q = P[8]; dot(g, q[0], q[1], 21, 21, C.ink); dot(g, q[0], q[1], 16, 16, C.accent); }
        }
      });
      // the duck was the stopper
      if (t > ACID.pops && D) { const u = t - ACID.pops, k = u / 0.86, q = toPage(180, -300), x = q.x - 190 * u, y = q.y + 40 * u - 620 * u + 1500 * u * u; if (y < Stage.view.pageH) at(g, x, y, u * -9, 1.25 * (k < 1 ? 1 : 0.001), () => D.duck.draw(g)); if (u < 0.12) for (let i = 0; i < 7; i++) { const w = i / 7 * TAU, r = 30 + u * 500; line(g, [[q.x + Math.cos(w) * r, q.y + Math.sin(w) * r, 8], [q.x + Math.cos(w) * (r + 34), q.y + Math.sin(w) * (r + 34), 1]], C.pale); } }
    },
  };
  /* the square that bubbles is a beaker with nobody supervising it */
  function twist(g, t, a) {
    const gone = a.fired ? clamp((t - a.fired) * 3) : 0, ink = color ? C.ink : INK, wet = color ? C.accent : INK, hi = color ? C.pale : PAPER;
    a.cells.forEach((c, i) => {
      const z = c.size, q = z / 88, w = z * 0.44, top = c.y + z * 0.14, y = (x) => top + Math.sin(x * 0.09 / q + t * 4) * 3.4 * q + Math.sin(x * 0.05 / q - t * 2.7) * 2 * q, base = c.y + z * 0.44; if (gone >= 1) return;
      for (const [pad, col] of [[3.4 * q, ink], [0, wet]]) { g.beginPath(); for (let k = 0; k <= 10; k++) { const x = c.x - w - pad + (w + pad) * 2 * k / 10; g.lineTo(x, y(x) - pad); } g.quadraticCurveTo(c.x + w + pad, base + pad, c.x + w * 0.8, base + pad); g.lineTo(c.x - w * 0.8, base + pad); g.quadraticCurveTo(c.x - w - pad, base + pad, c.x - w - pad, top); g.closePath(); g.fillStyle = col; g.fill(); }
      line(g, [[c.x - w * 0.86, top + 8 * q, 1], [c.x - w * 0.84, c.y + z * 0.3, 4 * q], [c.x - w * 0.6, base - 4 * q, 1]], hi);
      for (let k = 0; k < 4; k++) line(g, [[c.x + w, c.y - z * (0.34 - k * 0.12), 2.6 * q], [c.x + w - (k % 2 ? 8 : 14) * q, c.y - z * (0.34 - k * 0.12), 2 * q]], ink);
      for (let k = 0; k < 7; k++) { const u = (t * (0.55 + 0.1 * (k % 3)) + k * 0.29) % 1, x = c.x + F.hash(k * 7 + 3) * w * 0.8 + Math.sin(t * 3 + k) * 2 * q, v = lerp(base - 6 * q, c.y - z * (0.1 + 0.26 * Math.abs(F.hash(k * 5))), u), r = q * (3.4 + (k * 5) % 5) * (0.4 + 0.6 * u); if (u < 0.9) { dot(g, x, v, r + 2 * q, r + 2 * q, v > top ? hi : ink); dot(g, x, v, r, r, v > top ? wet : color ? C.accent : PAPER); dot(g, x - r * 0.35, v - r * 0.4, r * 0.3, r * 0.24, hi); } else for (let j = 0; j < 5; j++) { const b = j / 5 * TAU + k; line(g, [[x + Math.cos(b) * r, v + Math.sin(b) * r, 2.6 * q], [x + Math.cos(b) * r * 2, v + Math.sin(b) * r * 2, 0.5]], ink); } }
    });
  }
  /* during the change the flask comes down round her */
  function morphBeat(g, t, p) {
    const k = (p - 0.27) / 0.075; if (k < 0 || k > 1.7) return; const r = lerp(640, BULB, k < 1 ? k * k : 1) * (k > 1 ? 1 + 0.05 * Math.sin((k - 1) * 9) : 1), w = k > 1.4 ? 1 - (k - 1.4) / 0.3 : 1;
    for (const [e, col] of [[26, C.ink], [12, C.pale]]) { g.lineWidth = e * w; g.strokeStyle = col; g.beginPath(); g.arc(-14, -160, r, 0, TAU); g.stroke(); }
    if (k > 1) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; bubble(g, -14 + Math.cos(a) * (r + 30 * (k - 1)), -160 + Math.sin(a) * (r + 30 * (k - 1)), 16 * w * (0.6 + 0.4 * F.hash(i)), C.accent, C.ink, C.pale); }
  }

  function build() { L = {}; wet.k.fill(0); wet.t = -1; wet.on = -1; buildRoom(); buildMolly(); buildWorld(); buildDoctor(); for (const k in L) if (k !== 'fire' && k !== 'loud') L[k].paint(); [...R.sprites, ...W.sprites, ...D.sprites].forEach((q) => q.bake()); }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...R.sprites, ...W.sprites, ...D.sprites].forEach((s) => s.free()); R = M = W = D = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.chemistry = { palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, twist, morphBeat };
})(window.BT = window.BT || {});

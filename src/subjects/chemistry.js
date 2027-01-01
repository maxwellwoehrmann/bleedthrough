/* TIC TAC GO: Chemistry. Molly, who no longer has eyebrows, and Dr. Meltdown, who no longer has a body. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, hatch, bristles, puff } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, combed, track, lay, corner } = F, Stage = BT.Stage;
  /* across the page ends the window earlier than any upright phone does: this much closer everything on their other side has to come, 0 .. -34, so that one sees what they hold */
  const tight = () => { const v = Stage.view; return v.side ? Math.max(-34, Math.min(0, (v.flip ? v.r - v.safe.right / v.s * 0.5 : (v.pl - v.cx) / v.s) - 237)) : 0; };
  const pulled = (p, keys, f = 1) => { const n = tight() * f; if (!n) return p; p = { ...p }; for (const k of keys) { const a = p[k]; p[k] = [a[0] + n * smooth(90, 170, a[0]), ...a.slice(1)]; } return p; };
  /* where a hand rests. Across that is the lower edge of the window, right beside your heart: out is how far its little finger reaches from the middle of the hand, so that all four of them lie in the open, and down how much
     lower than upright it lies. In a very narrow window it goes up a little, because your candy is right below it */
  const beside = (dx, dy, out, down = 0) => { const v = Stage.view, q = corner(dx, dy); if (v.side) { q.x = (v.rest - v.cx) / v.s + out - (slim() ? 84 : full() ? 36 : 0); q.y += down - (slim() ? 9 : 0); } return q; };
  /* these two have the widest grins there are. Where their face fills the whole window (a small phone, a computer) the hand goes a little behind the heart, or it would lie on the teeth; on the small phone it is smaller as well */
  const slim = () => Stage.view.side && Stage.view.hero[2] < 280 * Stage.view.z, full = () => slim() || (Stage.view.side && !Stage.view.short);
  /* across only fingers go over that edge: sill(h, fn) ends there whatever fn paints. g is the canvas before anything moves, h asks where the hand is just now */
  const sills = (g) => { if (!Stage.view.side) return (h, fn) => fn(h); const A = g.getTransform().inverse(); return (h, fn) => { const K = A.multiply(h.getTransform()); F.sill(h, fn, { x: K.e, y: K.f, rot: Math.atan2(K.b, K.a), s: Math.hypot(K.a, K.b) }); }; };

  const C = { ink: '#0e1210', deep: '#6a2bb0', hot: '#ff7a1a', accent: '#8be01f', pale: '#eef7cf' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const sparse = (s, n = 3) => { s.part = true; return new BT.Ink.Shape(() => s.v.map((polys) => polys.map((q) => { const m = q.length / 2, h = m >> 1, o = []; for (let i = 0; i < m; i++) if (i % n === 0 || i === h - 1 || i === h || i === m - 1) o.push(q[i * 2], q[i * 2 + 1]); return new Float32Array(o); }))); };       // a hair that moves needs a third of its points
  /* what moves but does not bend is painted once and stamped, one picture for every color it can have. cel(list, colors, draw(g, color), box, zoom) -> { color: picture }. They go on a list, and are let go with the scene */
  const cel = (list, colors, draw, box, zoom = 1.2) => { const o = { live: draw }; for (const c of colors) list.push(o[c] = F.sprite((g) => draw(g, c), box, { still: true, zoom })); return o; };
  const put = (g, set, c) => (set[c] ? set[c].draw(g) : set.live(g, c));            // the dark rim of a wash is there for a fifth of a second: no picture of that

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
  /* a slow pulse: up from a to b, held, down from c to d */
  const pulse = (u, a, b, c, d) => smooth(a, b, u) * (1 - smooth(c, d, u));

  let R = null, M = null, W = null, D = null, L = null;                // room, Molly, world, doctor, layers
  let color = false;                                                  // which world we were last seen in: the page dressing has to match

  /* ================================================================ parts they share */
  /* one goggle lens with a wet eye behind it.
     e: look {x, y}, iris 0..1 of r, pupil 0..1 of iris, top / bot lids 0..1, ang slant (+ angry on the viewer's left, pass -ang on the right),
        flash 0..1 a slab of light wipes the eye out, screw squeezed shut, joy laughing shut, cross 0..1 both at the nose, side 1 | -1, crack 0..1. c: {ink, white, iris, lid, skin, flash}.
     skin: what an eye that is shut is drawn on, if the lid is ink: on white paper a white lid is no lid */
  function lens(g, x, y, r, e, c) {
    const skin = c.skin || c.lid; let wet = null; dot(g, x, y, r + 1.5, r + 1.5, c.ink);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); dot(g, x, y, r - 0.8, r - 0.8, c.white);       // a little smaller than the hole, or a hairline of it shows round every lid
    if (e.joy > 0.5) {
      dot(g, x, y, r - 0.8, r - 0.8, skin); const k = r / 36; line(g, [[x - 25 * k, y + 14 * k, 2], [x - 13 * k, y - 6 * k, 9 * k], [x, y - 11 * k, 10.5 * k], [x + 13 * k, y - 6 * k, 9 * k], [x + 25 * k, y + 14 * k, 2]], c.ink);
    } else if (e.screw > 0.5) {
      dot(g, x, y, r - 0.8, r - 0.8, skin); const d = e.side, k = r / 36;
      line(g, [[x - d * 24 * k, y - 16 * k, 3], [x + d * 2 * k, y - 3 * k, 8], [x + d * 17 * k, y + 2 * k, 10, 1], [x, y + 7 * k, 7.5], [x - d * 22 * k, y + 17 * k, 2]], c.ink);
    } else if (e.top > 0.9) {
      dot(g, x, y, r - 0.8, r - 0.8, skin); line(g, [[x - r * 0.8, y + r * 0.1, 1.6], [x, y + r * 0.42, r * 0.24], [x + r * 0.8, y + r * 0.1, 1.6]], c.ink);
    } else {
      const m = r * 0.4, z = e.cross || 0, px = x + lerp(e.look.x, e.side * 1.32, z) * m, py = y + lerp(e.look.y, 0.5, z) * m, ir = r * e.iris, pr = ir * e.pupil;
      dot(g, px, py, ir + 2.6, ir + 2.6, c.ink); if (c.iris !== c.ink) dot(g, px, py, ir, ir, c.iris); dot(g, px, py, pr, pr, c.ink);
      if (e.top < 0.3 && !(e.flash > 0.02)) wet = [px - ir * 0.36, py - ir * 0.42, ir * 0.28, ir * 0.25, c.white, -0.5]; dot(g, px - ir * 0.36, py - ir * 0.42, ir * 0.28, ir * 0.25, c.white, -0.5);
      const lid = (sgn, k, d) => {
        if (k < 0.14) return; const h = y - sgn * r + sgn * r * 2 * k, a = [x - r * 1.1, h - d], b = [x + r * 1.1, h + d], q = [x, h - sgn * r * 0.34];        // less than that is not a lid but a splinter
        g.fillStyle = c.lid; g.beginPath(); g.moveTo(a[0], y - sgn * r * 1.2); g.lineTo(b[0], y - sgn * r * 1.2); g.lineTo(...b); g.quadraticCurveTo(...q, ...a); g.fill();
        g.strokeStyle = c.ink; g.lineWidth = sgn > 0 ? r * 0.2 : r * 0.11; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...q, ...b); g.stroke();
      };
      lid(1, e.top, (e.ang || 0) * r); lid(-1, e.bot, 0);
    }
    if (e.flash > 0.02) {
      const w = r * 2.6 * e.flash, z = x - r * 1.3 + w; g.fillStyle = c.flash; g.beginPath(); g.moveTo(z + r * 0.4, y - r * 1.1); g.lineTo(x - r * 1.4, y - r * 1.1); g.lineTo(x - r * 1.4, y + r * 1.1); g.lineTo(z - r * 0.5, y + r * 1.1); g.fill();
      if (e.flash > 0.6) { g.fillStyle = c.ink; for (const [o, q] of [[0.42, 0.1], [0.66, 0.2]]) { g.beginPath(); g.moveTo(x + r * o, y - r * 1.1); g.lineTo(x + r * (o + q), y - r * 1.1); g.lineTo(x + r * (o + q - 0.9), y + r * 1.1); g.lineTo(x + r * (o - 0.9), y + r * 1.1); g.fill(); } }
    }
    // it went off once with them on
    if (e.crack > 0.5 && !(e.screw > 0.5)) { line(g, [[x + r * 1.02, y - r * 0.5, 5], [x + r * 0.42, y - r * 0.14, 4.4, 1], [x + r * 0.54, y + r * 0.22, 3.6, 1], [x + r * 0.12, y + r * 0.74, 0.8]], c.ink); line(g, [[x + r * 0.44, y - r * 0.14, 4.2], [x + r * 0.1, y - r * 0.32, 3.4, 1], [x - r * 0.06, y - r * 0.82, 0.8]], c.ink); if (wet) dot(g, ...wet); }
    g.restore();
  }

  /* a mouth that can run. warp bends every point, so it melts with the face it is on.
     m: w half width, l / r corner heights, top middle of the upper lip, open, skew, tooth, low lengths of the teeth, grit 0..1, lip thickness
     c: {ink, lip, throat, teeth, tongue}  o: n teeth, gap index of the one that is missing, tongue 0..1, sag 0..1 the lower lip drips */
  function maw(g, m, warp, c, o = {}) {
    const N = 22, V = m.w, sk = (m.skew || 0) * V * 0.55, up = [], dn = [], q = [0, 0], cy = 2 * m.top - (m.l + m.r) / 2, low = m.top + Math.max(0, m.open), put = (x, y) => { warp(x, y, q); return [q[0], q[1]]; };
    const U = (k) => { const v = 1 - k; return [v * v * -V + 2 * v * k * sk + k * k * V, v * v * m.l + 2 * v * k * cy + k * k * m.r]; };
    const B = (k) => { const b = Math.pow(4 * k * (1 - k), 0.62), sag = (o.sag || 0) * (6 * Math.max(0, Math.sin(k * 19 + 1)) + 9 * Math.max(0, Math.sin(k * 11 + 3))) * b; return [lerp(-V, V, k) + sk * 0.35 * b, lerp(lerp(m.l, m.r, k), low, b) + sag]; };
    for (let i = 0; i <= N; i++) { up.push(put(...U(i / N))); dn.push(put(...B(i / N))); }
    const path = () => { g.beginPath(); up.forEach((a) => g.lineTo(a[0], a[1])); for (let i = N - 1; i > 0; i--) g.lineTo(dn[i][0], dn[i][1]); g.closePath(); };
    g.lineJoin = 'round'; path(); g.strokeStyle = c.ink; g.lineWidth = (c.lip ? m.lip * 2 + 6 : m.lip); g.stroke();
    if (c.lip) { g.save(); g.translate(0, 1.6); path(); g.strokeStyle = c.lip; g.lineWidth = m.lip * 2; g.stroke(); g.restore(); path(); g.strokeStyle = c.ink; g.lineWidth = 4; g.stroke(); }
    path(); g.fillStyle = c.throat || c.ink; g.fill(); if (m.open < 3) return;
    g.save(); path(); g.clip();
    const n = o.n || 7, grit = clamp(m.grit || 0), odd = 1 - grit, hU = lerp(m.tooth, m.open * 0.5 + 1.6, grit), hL = lerp(m.low || 0, m.open * 0.5 + 1.6, grit);       // clenched, two rows look like one
    if (o.tongue > 0.05) { const a = put(sk * 0.3, low + 4 - m.open * 0.12 * o.tongue); dot(g, a[0], a[1], V * 0.56, m.open * 0.36 * o.tongue + 3, c.ink); dot(g, a[0], a[1] + 3, V * 0.56 - 1, m.open * 0.36 * o.tongue, c.tongue); }
    const tooth = (k0, k1, h, f, dir) => { const a = f(k0), b = f(k1), P = [put(a[0], a[1] - dir * 4), put(b[0], b[1] - dir * 4), put(lerp(a[0], b[0], 1 - 0.08 * odd), b[1] + dir * h * (1 - 0.14 * odd)), put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + dir * h), put(lerp(a[0], b[0], 0.08 * odd), a[1] + dir * h * (1 - 0.16 * odd))]; g.beginPath(); P.forEach((z) => g.lineTo(z[0], z[1])); g.closePath(); g.fillStyle = c.teeth; g.fill(); };
    if (hL > 1 && !(o.tongue > 0.5 && odd > 0.5)) for (let i = 0; i < n; i++) tooth((i + 0.08) / n, (i + 0.92) / n, hL * (1 - 0.1 * odd + 0.12 * odd * F.hash(i * 7)), B, -1);
    if (hU > 1) for (let i = 0; i < n; i++) if (i !== o.gap) tooth((i + 0.06) / n, (i + 0.94) / n, hU * (1 - Math.abs((i + 0.5) / n - 0.5) * 0.5 * odd) * (1 + 0.1 * odd * F.hash(i * 5 + 2)), U, 1);
    g.restore();
  }
  /* there are always a dozen of them, so the usual ones are stamps, one for every size */
  function bubble(g, x, y, r, rim, ink, shine) {
    if (r < 2.6) return; const k = Math.round(r), set = W && k >= 3 && k < 19 && W.suds[rim + ink + shine]; if (!set) return bubbled(g, x, y, r, rim, ink, shine);
    const z = (r + 2.2) / (k + 2.2); g.save(); g.translate(x, y); g.scale(z, z); set[k].draw(g); g.restore();
  }
  function bubbled(g, x, y, r, rim, ink, shine) { dot(g, x, y, r + 2.2, r + 2.2, ink); dot(g, x, y, r, r, rim); if (r > 6) { const k = r - Math.max(2.8, r * 0.28); dot(g, x + r * 0.08, y + r * 0.08, k, k, ink); if (r > 8) dot(g, x - r * 0.38, y - r * 0.42, r * 0.24, r * 0.18, shine || rim, -0.7); } }

  /* ================================================================ COLOUR
     The whole fight is ink on paper. Only the bottles on her shelves begin to glow, when she has lost three quarters of her health (GLOW). Everything else, and she herself, waits for the last blow, and then all of it breaks out of her face at once.
     Her skin comes last. Before that it is not the same person: when the doctor goes home she leaves behind somebody who has got her colours back (flood: `home`, below), and is not green */
  const FLASH = 0, COAT = 0, ROOM = 0, JUICE = 0, TIPS = 0, SKIN = 1, wet = { k: [0, 0], glow: 0, at: null };
  function seep(g, t, s) { const f = s.flood || 0; wet.k[0] = clamp((f - 0.36) / 0.46); wet.k[1] = clamp((f - 0.88) / 0.1); wet.glow = smooth(0.02, 0.16, f); wet.at = g.getTransform(); }
  function front(g, i, pad) {
    const k = wet.k[i], r = (i ? lerp(10, 340, k) : lerp(60, 940, k * (0.45 + 0.55 * k))) + pad, n = 30; g.beginPath();
    for (let j = 0; j < n * 2; j++) { const q = j / (n * 2) * TAU, z = j % 2 ? 0.84 + 0.05 * F.hash(j * 7 + i) : 1 + 0.13 * F.hash(j * 13 + i * 5); g.lineTo(-36 + Math.cos(q) * r * z, -180 + Math.sin(q) * r * z * 0.9); } g.closePath();
  }
  /* paint(colour) in the old colour, in the new one, or half way from one to the other */
  function wash(g, i, old, now, paint) {
    const k = wet.k[i]; if (k <= 0 || k >= 1 || !wet.at) return paint(k >= 1 ? now : old);
    const m = g.getTransform(); paint(old); for (const [pad, c] of [[7, INK], [0, now]]) { g.save(); g.setTransform(wet.at); front(g, i, pad); g.clip(); g.setTransform(m); paint(c); g.restore(); }
  }
  const tint = (i, old, now) => (wet.k[i] >= 0.5 ? now : old);         // for things too small to watch

  /* ================================================================ ROOM
     Her laboratory, at night, and it has only just happened again. Three depths: the wall, black with soot except where she stood in the way, so there she is once more, in clean tiles, and half a size larger; a cabinet on the left, full of
     what she has made so far, and somebody lives in it; on the right what the school has put up against her. And in the far dark, pipes.
     The light is what she holds in her hand, and a small flame that she has forgotten.
       L.room   in ink      L.loud   in all of its colours.      What is in the bottles is a hole in both of them: that colour lies underneath, and so it can change without a third picture */
  const ROOMS = { bare: { ink: INK, pale: PAPER, far: '#5a5148', dim: '#2c2622', plate: PAPER, wall: PAPER, joint: INK, red: PAPER, wood: INK }, full: { ink: INK, pale: C.pale, far: '#4a2280', dim: '#2a1545', plate: C.pale, wall: C.deep, joint: '#3c1670', red: C.hot, wood: INK } };
  const STOVE = 338, LEAK = 243;
  const say = (g, str, x, y, size, turn, color, font = 'Thick') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const cut = (g, fn) => { g.globalCompositeOperation = 'destination-out'; fn(); g.globalCompositeOperation = 'source-over'; };
  const SHELF = {
    jar: '-26,0! -27,-56! -21,-63! -21,-72! 21,-72! 21,-63! 27,-56! 26,0!', cone: '-33,0! -38,-8 -12,-54! -12,-80! -17,-87! 17,-87! 12,-80! 12,-54! 38,-8 33,0!', round: '-15,0! -33,-13 -39,-34 -28,-56 -10,-65! -10,-92! -15,-98! 15,-98! 10,-92! 10,-65! 28,-56 39,-34 33,-13 15,0!',
    flask: '-17,0! -18,-50 -8,-62! -8,-78! 8,-78! 8,-62! 18,-50 17,0!', tube: '-8,0 -9,-8 -9,-62! -12,-66! 12,-66! 9,-62! 9,-8 8,0',
  };
  /* one piece of glass that stands at x, y. All there is of it is the edge that faces her (on its right), a wet line, and what is in it: a hole, level high. T: which colours. far: too far away for any of that */
  function ware(g, T, kind, x, y, k, level, o = {}) {
    at(g, x, y, o.turn || 0, k, () => {
      if (o.far) { blot(SHELF[kind], { rough: 1 }).fill(g, o.far); return; }
      const f = form(SHELF[kind], { w: [1.5, 4.4], shade: -0.1, rough: 0.6 }); f.draw(g, T.ink, T.pale);
      f.within(g, () => {
        if (level) { cut(g, () => blot(`-60,${-level}! -20,${-level - 2.4} 12,${-level + 1.6} 60,${-level - 1.6}! 60,20! -60,20!`, { rough: 0.6 }).fill(g, INK)); feather(`-27,${-level + 2} -30,${-level * 0.5} -27,2`, { n: 6, len: [12, 26], w: 9, dir: 0.1, flat: 1 }).fill(g, T.ink); for (let i = 0; i < 2; i++) dot(g, 6 + 6 * i, -level * (0.34 + 0.34 * i), 3 - i, 3 - i, T.ink); }
      });
      const top = kind === 'jar' ? -66 : -60; brush(kind === 'jar' ? `-17,-54,.8 -18,-44,3.4 -17,${-level - 7},1` : kind === 'flask' ? `-10,-48,.8 -11,-40,3 -11,${-level - 7},1` : `-2,${top},1 -3,${top - 9},3 -2,${top - 18},1`, { rough: 0.4 }).fill(g, T.pale);
    });
  }
  /* a paper label, glued on by somebody in a hurry. wide: half its width */
  const tag = (g, T, str, x, y, size, wide, turn = 0) => at(g, x, y, turn, 1, () => { form(`${-wide},${-size * 0.62}! ${wide},${-size * 0.66}! ${wide + 1},${size * 0.62}! ${-wide - 1},${size * 0.64}!`, { w: [1.2, 3], rough: 0.6 }).draw(g, T.plate, T.ink); say(g, str, 0, size * 0.06, size, 0, T.ink); });
  /* where the cabinet ends and the other things hang: a tall phone is narrow, a small one is wide */
  const hangs = (v) => { const wide = v.r > 330; return { wide, edge: v.side ? (v.l < -258 ? -236 : -300) : wide ? -240 : -222, sign: v.side ? v.r - 50 : wide ? 292 : v.r - 62, case: wide ? 328 : 320, top: v.side ? v.t : v.t + 26 / v.s }; };      // top: upright a line of the game is written over the first inch of the room. Whatever wants to be read hangs below it
  const SPIKES = [[-100, 22], [-154, 42], [-114, -8], [-184, -24], [-116, -50], [-180, -98], [-104, -86], [-142, -160], [-72, -116], [-74, -186], [-30, -126], [8, -190], [28, -126], [78, -184], [78, -112], [146, -150], [106, -82], [178, -88], [116, -46], [182, -14], [110, -6], [150, 42], [100, 24]];        // her hair: in between, out, in between. The wall remembers them as well
  function paintRoom(g, v, T) {
    seed(41060); const H = hangs(v), dim = T.dim, far = T.far, L0 = -v.cx / v.s - 50, R0 = (v.W - v.cx) / v.s + 50, T0 = -v.desk / v.s - 50;      // as far as the glass goes: nobody pays for bottles that stand behind the edge
    g.fillStyle = T.ink; g.fillRect(-900, -900, 1800, 1000);
    // ---- the far dark: tiles under soot, and the pipes that leave through the ceiling
    for (let y = -47 * Math.floor(-T0 / 47); y < 0; y += 47) brush(`${L0},${y},1.2 -180,${y + 1.4},2.2 120,${y - 1},1.6 ${R0},${y},1.2`, { rough: 1.2, step: 12 }).fill(g, dim); for (let x = -47 * Math.floor(-L0 / 47); x < R0; x += 47) brush(`${x},${T0},1.2 ${x + 1},-200,2.2 ${x - 1},0,1.4`, { rough: 1.2, step: 12 }).fill(g, dim);
    // ---- and where she stood
    const out = SPIKES.map(([x, y], i) => { const a = Math.atan2(y + 40, x), r = Math.hypot(x, y + 40) * 1.06 + (i % 2 ? 40 + 8 * F.hash(i) : 27); return [-32 + Math.cos(a) * r, -218 + Math.sin(a) * r, a]; }), glow = F.star(13, 88, 128, 17).replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${(+x + 166).toFixed(1)},${(+y - 152).toFixed(1)}`);
    const clean = merge(blot(`-190,-60! ${out.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}!`).join(' ')} 150,-60!`, { rough: 1.8 }), blot(glow, { rough: 1.4 }));
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + 0.1 * F.hash(i), c = Math.cos(a), d = Math.sin(a), r = 246 + 26 * F.hash(i * 3), l = 50 + 60 * Math.abs(F.hash(i * 5)); bristles(`${-20 + c * r},${-180 + d * r * 0.86},5 ${-20 + c * (r + l)},${-180 + d * (r + l) * 0.86},13`, { n: 4, w: 2 }).fill(g, i % 3 ? dim : far); }      // what the bang has drawn on the tiles, all of it away from her
    clean.fill(g, T.wall); g.save(); clean.clip(g);
    for (let y = -560; y < 0; y += 47) brush(`-300,${y},1 -100,${y + 1},1.9 100,${y - 1},1.4 320,${y},1`, { rough: 1, step: 9 }).fill(g, T.joint); for (let x = -282; x < 330; x += 47) brush(`${x},-500,1 ${x + 1},-250,1.9 ${x - 1},0,1`, { rough: 1, step: 9 }).fill(g, T.joint); g.restore();
    out.forEach(([x, y, a], i) => { if (!(i % 2)) return; const c = Math.cos(a), d = Math.sin(a), q = (r, w) => `${(x - c * r - d * w).toFixed(1)},${(y - d * r + c * w).toFixed(1)}`; hatch(`${q(-4, 0)}! ${q(44, -19)}! ${q(30, 0)}! ${q(50, 17)}!`, { a: a + 0.2, s: 5.4, w: 2.4, fray: 12 }).fill(g, T.ink); });      // the soot has crept in from the tips
    // ---- the cabinet
    const E = H.edge; if (E > L0) {
      g.fillStyle = T.ink; g.fillRect(-900, -900, 900 + E, 900); brush(`${E},-900,3 ${E + 1},-420,4 ${E - 1},-250,5 ${E},-100,4 ${E},20,3`, { rough: 1.1 }).fill(g, T.pale); brush(`${E - 9},-900,1 ${E - 8},-300,1.8 ${E - 9},0,1`, { rough: 1, step: 9 }).fill(g, far);
      const rows = [-500, -404, -308, -212, -116];
      rows.forEach((y, r) => {
        if (y < T0) return; for (let i = 0, x = E - 58; x > L0; x -= 52 + 9 * F.hash(i * 7 + r), i++) ware(g, T, ['round', 'flask', 'cone', 'jar'][(i * 3 + r) % 4], x, y - 1, 0.94, 0, { far: dim });      // somebody has to wash up
        blot(`-900,${y}! ${E},${y - 2}! ${E},${y + 9}! -900,${y + 11}!`, { rough: 1 }).fill(g, T.ink); brush(`-900,${y},1.6 ${E - 120},${y - 1},2.6 ${E},${y - 2},4.4`, { rough: 0.8, step: 8 }).fill(g, T.pale); brush(`${E - 170},${y + 9},.8 ${E - 60},${y + 8.5},1.6 ${E},${y + 8},2.2`, { rough: 0.8 }).fill(g, far);
      });
      const one = (r, dx, kind, k, level, o) => E - dx > L0 && rows[r] > T0 && ware(g, T, kind, E - dx, rows[r] - 1, k, level, o);
      one(2, 34, 'cone', 0.9, 24); one(2, 96, 'round', 0.84, 30); one(2, 160, 'jar', 0.9, 30); one(2, 226, 'cone', 0.9, 20); one(2, 290, 'flask', 1, 30); one(1, 40, 'round', 0.84, 24); one(1, 104, 'flask', 1, 36); one(1, 160, 'cone', 0.9, 22); one(1, 226, 'round', 0.84, 30); one(1, 290, 'jar', 0.9, 30);
      one(3, 102, 'round', 0.86, 28); one(3, 190, 'cone', 0.9, 26); one(3, 250, 'flask', 1, 20); one(3, 300, 'jar', 0.86, 34);
      one(4, 28, 'flask', 1.06, 0); one(4, 74, 'flask', 1.06, 0); one(4, 196, 'cone', 0.9, 30); one(4, 252, 'jar', 0.9, 30); one(4, 310, 'round', 0.84, 30);
      tag(g, T, 'NO', E - 28, rows[4] - 26, 16, 15, -0.05); tag(g, T, 'NO!', E - 74, rows[4] - 24, 15, 16, 0.06);
      jar(g, T, E - 31, rows[3] - 1);
      one(4, 122, 'round', 0.86, 34);
    }
    // ---- a pipe. It has been dripping since before her (drip)
    const P = LEAK, pipe = (q, w, c, o) => brush(q.map(([x, y]) => `${x},${y},${w}`).join(' '), { rough: 0.9, step: 9, ...o }).fill(g, c); for (const q of [[[P, -900], [P, -560], [P, H.top + 62]], [[P + 1, H.top + 76], [P + 90, H.top + 75], [900, H.top + 76]]]) { pipe(q, 15, far); pipe(q.map(([x, y], i) => (q[0][1] < -800 ? [x + 3.6, y] : [x, y - 3.6])), 2.2, T.pale, { dry: 0.3 }); }
    for (const [x, y, a] of [[P, H.top + 69, 0], [P, H.top - 40, 0], [P + 74, H.top + 75, Math.PI / 2], [P + 190, H.top + 75, Math.PI / 2]]) at(g, x, y, a, 1, () => { blot('-12,-9! 12,-9! 12,9! -12,9!', { rough: 0.7 }).fill(g, T.ink); blot('-9.6,-6.6! 9.6,-6.6! 9.6,6.6! -9.6,6.6!', { rough: 0.7 }).fill(g, far); brush('6,-6,2.4 6.4,0,2.8 6,6,2.4', { rough: 0.4 }).fill(g, T.pale); });
    // ---- what the school has to say about it
    at(g, H.case, v.side ? -166 : -148, 0.03, v.side ? 1 : 0.88, () => {
      form('-58,-72! 58,-74! 59,76! -59,75!', { w: [1.6, 4.4], rough: 0.9, shade: 2.6 }).draw(g, T.ink, T.pale); blot('-53,-67! 53,-69! 53,-29! -53,-28!', { rough: 1 }).fill(g, T.red); say(g, 'IN CASE OF', 0, -57, 15, 0, T.ink); say(g, 'MOLLY', 0, -40, 21, 0, T.ink);
      form('-15,66! -15,6 -10,-4 10,-4 15,6 15,66!', { w: [1, 3], shade: 2.8 }).draw(g, T.ink, T.pale); brush('0,-4,5 0,-13,5 -15,-16,3', { rough: 0.3 }).fill(g, T.pale); brush('4,-11,2 26,-6,3 27,22,1.6', { rough: 0.3 }).fill(g, T.pale); blot('-11,22! 11,21! 11,40! -11,41!').fill(g, T.pale); say(g, 'EMPTY', 0, 31.5, 7.6, 0, T.ink);
      for (const q of ['-53,-27,1 -30,2,2.6 -42,28,.6', '53,70,1 30,48,3 42,16,.6', '-30,2,2.4 -53,12,.6', '30,48,2.4 53,40,.6']) brush(q, { rough: 0.6 }).fill(g, T.pale); hatch('-53,-27! -20,-27! -53,30!', { a: -0.9, s: 6, w: 1.6, fray: 8 }).fill(g, far);
    });
    // ---- a flame that nobody has turned down since Tuesday (it moves: flame), and what has been standing over it
    if (H.wide) at(g, STOVE, -2, 0, 1, () => { for (const d of [-1, 1]) brush(`${d * 17},-44,2.6 ${d * 27},0,3.6`, { rough: 0.5 }).fill(g, T.pale); brush('-29,-45,2.6 0,-46,3.8 29,-45,2.6', { rough: 0.6 }).fill(g, T.pale); blot('-6,0! -5,-13! 5,-13! 6,0!').fill(g, T.pale); brush('6,-3,3 20,-1,3.4 40,-3,3 90,-2,2', { rough: 0.5 }).fill(g, far); ware(g, T, 'round', 0, -46, 0.52, 34); });
    // ---- the bench
    seed(41800); g.fillStyle = T.ink; g.fillRect(-900, 2, 1800, v.b + 20); if (!v.side) brush('-760,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 760,3,4', { rough: 1.2 }).fill(g, T.pale);      // its edge. Across, the window ends in the middle of it, and two slivers in the corners are no edge
  }
  /* somebody lives in here. It has found her eyebrows. Its eyes and the eyebrows move, so they are not in the picture (creature) */
  function jar(g, T, x, y) {
    at(g, x, y, 0, 1, () => { const f = form('-28,0! -30,-60! -24,-68! -24,-76! 24,-76! 24,-68! 30,-60! 28,0!', { w: [1.6, 5], shade: -0.1, rough: 0.8 }); f.draw(g, T.ink, T.pale); f.within(g, () => { cut(g, () => blot('-60,-54! -20,-58 12,-52 60,-56! 60,20! -60,20!', { rough: 1 }).fill(g, INK)); feather('-31,-54 -30,-30 -31,2', { n: 9, len: [8, 18], w: 9, dir: 0.1, flat: 1 }).fill(g, T.ink); });
      form('-27,-76! 27,-77! 27,-86! -27,-85!', { w: [1.4, 3.4], shade: 2 }).draw(g, T.pale, T.ink); tag(g, T, 'BROWS', 0, -11, 13, 25, 0.02); });
  }
  const signs = (g, T) => { form('-62,-26! 62,-27! 63,46! -63,45!', { w: [1.4, 4.4], rough: 0.9, shade: 2.4 }).draw(g, T.ink, T.pale); brush('-55,-20,1.4! 0,-21,2 56,-20,1.4! 56,39,2! 0,40,1.4 -56,39,2! -55,-20,1.4!', { rough: 0.6 }).fill(g, T.pale); say(g, 'DAYS', -23, -3, 21, 0, T.pale); say(g, 'since', -24, 13, 15, 0, T.pale, 'Hand'); say(g, 'fire', -23, 27, 15, 0, T.pale, 'Hand'); };
  const HOPE = 6.8;      // it nearly makes it to one. Every time
  function classroom(g, t, s) {
    color = false; seep(g, t, s); if (L.loud.dirty && ((s.flood || 0) > 0.02 || (s.mood === 'idle' && s.moodT > 1.2))) L.loud.paint();      // the second coat is mixed in a quiet moment
    const v = Stage.view, H = hangs(v), live = s.calm ? 0 : 1; R.sits = t;
    wash(g, ROOM, 0, 1, (c) => {
      if (c === INK) { g.fillStyle = INK; g.fillRect(-900, -900, 1800, 1800); return; }      // the rim of the wave
      const T = c ? ROOMS.full : ROOMS.bare, glow = Math.max(wet.glow, c); g.fillStyle = PAPER; g.fillRect(-900, -900, 1800, 920); if (glow > 0) { g.globalAlpha = glow; g.fillStyle = C.accent; g.fillRect(-900, -900, 1800, 920); g.globalAlpha = 1; }
      lay(g, c ? L.loud : L.room); creature(g, t, s, T, glow, H); if (H.wide) flame(g, t * live, T, c); drip(g, t, T, live, H.top + 83);
      const k = t % HOPE, flip = k > 4.4, drop = k > 4.4 && k < 4.55 ? (k - 4.4) / 0.15 : 1, jolt = k < 0.5 && t > 0.6 ? Math.sin(k * 44) * 0.1 * (1 - k * 2) : 0;
      at(g, H.sign, H.top - 90, Math.sin(t * 1.1) * 0.035 * live + jolt * live, v.side ? 0.8 : 0.88, () => { for (const d of [-40, 41]) line(g, [[d, -400, 1.4], [d, 84, 1.6]], T.pale); g.translate(0, v.side ? 146 : 134); R.sign[c].draw(g); at(g, 32, 10, flip ? 0 : -0.06, 1, () => { g.scale(1, drop); R.card.draw(g, T.plate, INK); say(g, flip ? '1' : '0', 0, 1, 36, 0, INK); }); });
    });
  }
  function drip(g, t, T, live, y) { const u = (t / 2.7) % 1, r = smooth(0, 0.7, u), d = Math.max(0, u - 0.7) / 0.3; F.drop(g, LEAK, y + 4 * r + (live ? 620 * d * d : 0), 1.5 + 4.2 * r, Math.PI / 2, T.pale, INK); }
  function flame(g, t, T, c) {
    const lick = (x, y, o) => { const k = clamp((-14 - y) / 34); o[0] = x + Math.sin(t * 13 + y * 0.14) * 3.2 * k; o[1] = y * (1 + 0.09 * Math.sin(t * 9) * k); };
    at(g, STOVE, -2, 0, 1, () => { R.flame.fill(g, c ? C.hot : PAPER, lick); R.core.fill(g, c ? C.pale : INK, lick); });
  }
  function creature(g, t, s, T, glow, H) {
    if (H.edge < Stage.view.l - 20) return; const x = H.edge - 31, y = -213 - 38 + Math.sin(t * 1.3) * 2.4, hit = s.hurt, up = Math.max(hit, s.mood === 'dread' || s.mood === 'rattled' ? 0.8 : 0), shut = F.blink(t, 3.1, 4) > 0.5 && !up, look = clamp(s.look.x / 200 + 0.4, -1, 1);
    for (const d of [-1, 1]) { const X = x + d * 9.5; if (shut) line(g, [[X - 7, y, 0.8], [X, y + 2, 3], [X + 7, y, 0.8]], INK); else { dot(g, X, y, 8.6, 8.8, INK); dot(g, X, y, 6.6, 6.8, T.pale); dot(g, X + look * 2.6, y + 1.6, 2.7 - up, 2.8 - up, INK); } line(g, [[X - 9, y - 11 - 7 * up + d * 2, 1.4], [X, y - 14.5 - 9 * up, 4.6], [X + 9, y - 11 - 7 * up - d * 2, 1.4]], INK); }
  }
  function buildRoom() {
    seed(41900); R = { sprites: [], edge: brush('-336,3,3.4 -200,3.4,3.6 -60,3,3.5 180,1.9,5 352,2.4,4', { rough: 1.2, step: 8 }), card: form('-19,-22! 19,-21! 20,22! -18,21!', { w: [1.8, 4], rough: 0.6 }), flame: blot('-5,-13! -11,-22 -9,-32 -3,-40 1,-52! 5,-38 11,-30 10,-21 5,-13!', { rough: 0.5 }), core: blot('-2.5,-14! -4.5,-21 -2,-28 1,-34! 4,-26 4,-20 2.5,-14!', { rough: 0.3 }) };
    R.sign = [ROOMS.bare, ROOMS.full].map((T) => { const q = F.sprite((g) => { seed(41950); signs(g, T); }, [-72, -36, 72, 56], { still: true, zoom: 1.2 }); R.sprites.push(q); return q; });
    L.room = Stage.layer((g, v) => paintRoom(g, v, ROOMS.bare), 0.55); L.loud = Stage.layer((g, v) => paintRoom(g, v, ROOMS.full), 0.55);
  }

  /* ================================================================ MOLLY
     Head space: 0,0 is between her goggles. The head hangs at scene -38,-176.
       head   x y turn size         eyes  see lens()          skew  how far the goggles have been knocked round
       brow   [dx, dy, turn] each: they are drawn on, so they do not bend. they jump
       flask  x y turn of the bulb she is holding, held 1 in the sleeve. fizz how hard it boils
       cuff   where the end of the right sleeve is, elbow      wrist, grip, back: the hand in it when it holds nothing. where its fingers point (0 is up), how they lie (F.hand), 1 from behind
       hair   0 calm .. 1 straight up, gloom shadow down over the brow, over the arm comes over the page
       boom   0..1 it went off next to her face, and everything soft on it leaves to the left      ext  0..1 the fire extinguisher is up. nobody has ever filled it      shut  0..1 a slow blink */
  /* idle, now and then: is it done? she holds the neck of it under her nose. it is done */
  const sniffs = (t, mt) => { const u = (t + 1.4) % 15.6; return mt > 1 ? pulse(u, 4.6, 5.1, 6.5, 7) * (1 - smooth(0.08, 0.3, M ? M.nerves : 0)) : 0; };
  const KID = {
    idle: (mt, t) => { const b = sniffs(t, mt); return {
      x: 5 * b, y: -3 * b, turn: -0.07 + 0.17 * b, size: 1, top: [0.04, lerp(0.3, 0.06, b)], bot: [0, 0.12], ang: 0.2, iris: 0.46, flash: 0, screw: 0, joy: 0, cross: 0, skew: 0, brow: [[0, -5 * b, -0.1 * b], [0, -13 * b, 0.12 * b]],
      mouth: { w: lerp(45, 24, b), l: -3, r: lerp(-19, -6, b), top: 6, open: lerp(21, 9, b), skew: 0.3, tooth: 15, low: 0, grit: 0, lip: 6 }, tongue: 0, hair: 0.2 + 0.5 * b, gloom: 0,
      flask: [lerp(164, 134, b), lerp(-150, -92, b) + 4 * b * Math.sin(t * 11), lerp(-0.12, -0.46, b)], held: 1, fizz: 0.3 + 0.9 * b, cuff: [lerp(174, 176, b), lerp(-62, -14, b)], elbow: [230, 36], wrist: 0, grip: F.hand.limp, back: 0, over: 0, sweat: 0, sink: 0, lead: [0.75, 0.75, b], drum: 1, shoulders: -5 * b, boom: 0, ext: 0, shut: 0, hug: 0,
    }; },
    /* giggles behind her hand, like the ladies in old films */
    smug: (mt, t) => { const ha = Math.abs(Math.sin(t * 8)); return {
      x: 4, y: 6 - 5 * ha, turn: 0.13, top: [0, 0], bot: [0, 0], joy: 1, brow: [[0, -7, -0.1], [2, -8, 0.12]], mouth: { w: 40, l: -10, r: -15, top: 6, open: 26, skew: 0.2, tooth: 12, low: 0, grit: 0, lip: 6 }, tongue: 0.6, hair: 0.3,
      flask: [172, -84, 0.1], held: 0, fizz: 0.2, cuff: [146, -22 - 4 * ha], elbow: [214, 2], wrist: -0.86 - 0.07 * ha, grip: { curl: [0.1, 0.06, 0.1, 0.02], spread: 0.35, thumb: -0.62, tuck: 0.3, lean: 0 }, back: 1, shoulders: -7 - 5 * ha,
    }; },
    think: (mt, t) => ({
      x: -6, y: 4, turn: 0.1, top: [0.06, 0.2], bot: [0, 0.2], ang: 0.05, lead: [0.62, -0.8, 1], brow: [[0, 6, 0.24], [0, -6, 0.1]], mouth: { w: 27, l: 2, r: -3, top: 5, open: 11, skew: 0.5, tooth: 0, lip: 6 }, tongue: 1.6,
      flask: [160 + Math.sin(t * 3) * 5, -232, 0.3 + Math.sin(t * 3) * 0.16], fizz: 0.7, cuff: [172 + Math.sin(t * 3) * 4, -146], elbow: [230, -20], drum: 2,
    }),
    /* it jumps out of her hand. she watches it go up, she watches it come down, and she shuts her hand on it when it is already past */
    rattled: (mt, t) => { const late = pulse(mt, 1.02, 1.08, 1.4, 1.62), shake = Stage.calm ? 0 : Math.sin(t * 24); return {
      x: -8, y: -8, turn: -0.03 + Math.sin(t * 34) * 0.01, lead: [0.8, lerp(-0.9, 0.9, smooth(0.5, 1.1, mt)), 0.9 * (1 - smooth(1.3, 1.5, mt))], top: [0, 0], bot: [0, 0], ang: -0.3, iris: 0.2, brow: [[-4, -13, -0.35], [4, -14, 0.3]], mouth: { w: 34, l: 10, r: 8, top: 0, open: 26 + Math.sin(t * 29) * 3, skew: 0, tooth: 11, low: 9, grit: 0.8, lip: 6 }, hair: 1, 
      flask: [166, Math.min(170, -188 - 250 * mt + 330 * mt * mt), mt < 1.36 ? 0.1 + mt * 5 : 0], held: 0, fizz: 1, cuff: [173 + shake * 3, -31 - 26 * late], elbow: [212, 34], wrist: 0.02 + shake * 0.06, grip: F.mix(F.hand.open, F.hand.fist, late * 0.8), back: 0, sweat: 1, drum: 0, shoulders: -9,
    }; },
    /* the flask goes off beside her ear. hair, cheeks, lips and eyebrows leave for the next room; the skull stays where it is */
    hurt: (mt, t, s) => { const f = kidHit(mt, s), hold = 0.36 + 0.22 * f, late = smooth(hold, hold + 0.16, mt), w = 1 - late; return {
      x: -14 - 12 * f * w, y: -2, turn: -0.2 * w - 0.06, size: 1.03, boom: lerp(0.16, 0.36 + 0.84 * f, w), iris: 0.16, top: [0, 0], bot: [0, 0], ang: 0, screw: w, skew: -0.13 * w, lead: [-0.15, 0.1, 0.8], shut: mt > hold + 0.26 && mt < hold + 0.35 ? 1 : 0, brow: [[-46 - 30 * f, -10 - 18 * f, -0.9], [-34 - 40 * f, -26 - 20 * f, -0.7]],
      mouth: late < 0.5 ? { w: 45 + 8 * f, l: -12, r: 4, top: -4, open: 40 + 12 * f, skew: -0.4, tooth: 15, low: 13, grit: 0.9, lip: 6 } : { w: 16, l: 8, r: 6, top: 0, open: 15, skew: 0, tooth: 0, low: 0, grit: 0, lip: 6 }, hair: 1, 
      flask: [178, -96, 0.12], held: 1, fizz: 1.2, cuff: [196, -10], elbow: [240, 60], drum: 0, sweat: 0, shoulders: 4,
    }; },
    /* she hides behind the flask. it is not as wide as she is, and it would rather hide behind her */
    dread: (mt, t) => { const j = Stage.calm ? 0 : Math.sin(t * 34) * 1.6; return {
      x: 0, y: -6, turn: -0.03, size: 1, top: [0, 0], bot: [0, 0], ang: -0.3, iris: 0.2, lead: [0.05, 0.1, 0.9], brow: [[-4, -12, -0.35], [6, -15, 0.4]], mouth: { w: 21, l: 9, r: 11, top: 0, open: 13 + Math.sin(t * 31) * 2, skew: 0, tooth: 6, low: 6, grit: 1, lip: 6 }, hair: 1,
      flask: [-36 + j, -66, 0.05 + j * 0.012], held: 1, fizz: 0.1, cuff: [72, 30], elbow: [206, 58], sweat: 1, drum: 0, shoulders: -12, joy: 0, cross: 0, hug: 1,
    }; },
    /* a line, from one ear to the other shoulder. she looks at it. it cannot be on her face, that is where her face is. so does the flask */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.5], [0.3, 0.42]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9), a = smooth(0.12, 0.26, mt); return {
      x: 28 * j, y: 20 * j - 4, turn: 0.2 * j - 0.05, size: 1.02, top: [0, 0], bot: [0, 0], iris: 0.3, cross: smooth(0.05, 0.16, mt), skew: 0.14 * j, brow: [[3 + 12 * j, -13 * a + 12 * j, 0.1 + 0.3 * j], [-6 + 12 * j, 7 * a, -0.34 * a]],
      mouth: { w: 15 + 10 * w, l: 6, r: 7, top: 2, open: 4 + 10 * w, skew: -0.3 * a, tooth: 0, low: 0, grit: 0, lip: 7 }, hair: 0.45 * w - 0.05, flask: [172 + 14 * w, -132 - 10 * w, 0.06 + 0.3 * w], fizz: 0, cuff: [180, -44], elbow: [232, 40], drum: 0, shoulders: -9,
    }; },
    /* the goggles go white. people in the next room put their coats on */
    windup: (mt, t) => {
      const j = smooth(0, 0.8, mt) * (Stage.calm ? 0 : 1);
      return {
        x: -2, y: 16, turn: 0.03, size: 1.07, top: [0.1, 0.1], bot: [0, 0], flash: 1, gloom: 1, brow: [[6, 9, 0.42], [-6, 13, -0.42]], mouth: { w: 56, l: -13, r: -18, top: 6, open: 29, skew: 0, tooth: 14, grit: 1, lip: 6 }, hair: 0.75, 
        flask: [170 + Math.sin(t * 47) * 2.4 * j, -168 + Math.sin(t * 41) * 2.4 * j, Math.sin(t * 38) * 0.07 * j], fizz: 1.4, cuff: [178, -80], elbow: [232, 26], drum: 0, shoulders: -11,
      };
    },
    attack: (mt) => ({
      x: track(mt, [[0, 0], [0.24, 8], [0.33, -10, 1], [1, 0]]), y: track(mt, [[0, 14], [0.24, -12], [0.33, 22, 1], [1, 2]]), size: track(mt, [[0, 1.05], [0.24, 1], [0.33, 1.14, 1], [1, 1]]), turn: track(mt, [[0, 0.03], [0.24, 0.16], [0.33, -0.12, 1], [1, 0]]), top: [0, 0], bot: [0, 0], ang: 0.4, iris: 0.3, flash: track(mt, [[0.1, 1], [0.3, 0]]), brow: [[4, 4, 0.36], [-4, 6, -0.36]],
      mouth: { w: 50, l: -8, r: -12, top: 0, open: track(mt, [[0, 30], [0.33, 54, 1], [1, 26]]), skew: 0, tooth: 14, low: 8, grit: 0, lip: 6 }, tongue: 1, hair: 0.9, fizz: 1.4,
      flask: track(mt, [[0, [170, -168, 0]], [0.24, [196, -230, 0.5]], [0.34, [92, -52, -2.5], 1], [0.8, [92, -48, -2.4]], [1.1, [164, -150, -0.12]]]), cuff: track(mt, [[0, [178, -80]], [0.24, [206, -170]], [0.34, [142, -92], 1], [0.8, [142, -88]], [1.1, [174, -62]]]), elbow: track(mt, [[0.2, [230, 10]], [0.34, [232, -110], 1], [0.8, [232, -106]], [1.1, [230, 36]]]), over: mt > 0.3 && mt < 0.9 ? 1 : 0, drum: 0, shoulders: -8,
    }),
    roar: (mt, t) => ({
      x: -4, y: -6 + Math.sin(t * 25) * 3, turn: -0.15 + Math.sin(t * 5) * 0.05, size: 1.04, joy: 1, brow: [[0, -14, -0.2], [0, -16, 0.2]], mouth: { w: 50, l: -14, r: -20, top: 0, open: 52 + Math.sin(t * 25) * 5, skew: 0, tooth: 14, low: 0, grit: 0, lip: 6 }, tongue: 1.1, hair: 0.8, 
      flask: [180, -220 + Math.sin(t * 25) * 4, 0.2 + Math.sin(t * 9) * 0.2], fizz: 1.6, cuff: [186, -134], elbow: [234, -4], drum: 0, shoulders: -10,
    }),
    /* the eyebrows come off, a small cough of smoke, and a hand that says goodbye for her. it is the last of her to go */
    dying: (mt, t) => {
      const k = smooth(1.55, 2.7, mt), u = Math.max(0, mt - 0.12), v = Math.max(0, mt - 0.3), up = outBack(clamp((mt - 0.42) / 0.3)), w = Math.sin(mt * 9);
      return {
        x: track(mt, [[0, 0], [0.3, -4], [0.55, -14], [3, -20]]), y: track(mt, [[0, -8], [0.3, 0], [0.55, 14]]), turn: track(mt, [[0, -0.02], [0.3, -0.02], [0.55, 0.2], [2.6, 0.36]]), top: [0.5 * smooth(0.3, 0.5, mt), 0.42 * smooth(0.3, 0.5, mt)], bot: [0, 0], ang: -0.4, iris: 0.26, skew: -0.14 * smooth(0.3, 0.5, mt),
        brow: [[-14 * Math.sin(u * 8), 230 * u * u - 14, -0.5 - u * 2.4], [22 * Math.sin(v * 7), 230 * v * v - 14, 0.5 + v * 3]], mouth: { w: 17, l: 7, r: 7, top: 0, open: 16 + 8 * Math.sin(clamp(mt * 2.4) * Math.PI) + Math.sin(t * 4) * 2, skew: 0, tooth: 0, lip: 6 }, hair: lerp(0.8, -0.7, smooth(0.25, 0.6, mt)), lead: [0, lerp(-0.9, -0.4, smooth(0.3, 0.6, mt)), 0.8],
        flask: [240, 90, 0.6], held: 0, fizz: 0, cuff: [166 + w * 7, lerp(41, -87, up) + 40 * k * k], elbow: [212, 20 - 30 * up + 60 * k * k], wrist: -0.1 + w * 0.3, grip: F.hand.limp, back: 0, sink: 250 * k * k, drum: 0, shoulders: 4,
      };
    },
  };
  const KID_PART = { x: 'head', y: 'head', turn: 'head', size: 'head', top: 'eyes', bot: 'eyes', ang: 'eyes', iris: 'eyes', lead: 'eyes', cross: 'eyes', flash: 'soft', screw: 'cut', joy: 'cut', shut: 'cut', skew: 'loose', brow: 'face', mouth: 'face', tongue: 'soft', hair: 'loose', gloom: 'soft',
    flask: 'hand', cuff: 'hand', elbow: 'elbow', wrist: 'loose', grip: 'fingers', back: 'cut', held: 'cut', over: 'cut', drum: 'cut', fizz: 'soft', sweat: 'soft', sink: 'soft', shoulders: 'body', boom: 'soft', ext: 'body', hug: 'soft' };
  const KID_TEMPO = { hurt: [3.3, 0, 1.6], crossed: [4, 0, 1.5], dread: [1.7, 0.4, 1.2], attack: [2.6, 0, 1.4], rattled: [1.8, 0.3, 1], windup: [1.05, 1.1, 1.1], dying: [1.8, 0.4, 1.2], roar: [1.2, 1, 1], idle: [0.95, 0.5, 1.1] };
  const ON_PAPER = { ink: INK, white: PAPER, iris: INK, lid: INK, skin: PAPER, flash: PAPER }, IMP = { ink: INK, white: PAPER, iris: INK, lid: INK, flash: PAPER };

  function buildMolly() {
    seed(42000); M = { pose: mover(KID.idle(0, 0), KID, KID_PART, KID_TEMPO), look: F.gaze(240), nerve: late(7, 1), nerves: 0, bead: 0, last: null, dip: late(15, 0.72), sprites: [], late: [], broken: false, down: 0, clock: 0 };
    M.hair = blot(`-92,40! ${SPIKES.map(([x, y]) => `${x},${y}!`).join(' ')} 92,40! 60,-40 0,-60 -60,-40`, { step: 6 });
    M.hairHi = merge(...[3, 5, 7, 9, 11, 13, 15, 17].map((i) => { const [a, b, c] = [SPIKES[i - 1], SPIKES[i], SPIKES[i + 1]], on = (u, k) => `${lerp(lerp(a[0], c[0], u), b[0], k).toFixed(1)},${lerp(lerp(a[1], c[1], u), b[1], k).toFixed(1)}!`; return blot(`${on(0.3, 0.2)} ${on(0.42, 0.86)} ${on(0.62, 0.12)}`); }));        // one side of a spike is in the flash
    M.face = form('-86,-76 -96,-22 -100,18 -96,56 -74,90 -36,109 6,112 46,104 80,80 97,44 98,4 92,-36 80,-80 30,-108 -36,-106', { w: [1.4, 3.8], shade: 0.5 });
    M.ear = form('84,-2! 106,-8 121,-3 122,10 113,25 99,29 86,20!', { w: [2, 3.8] }); M.earIn = brush('98,6,1 107,3,3.6 109,12,3.6 101,18,1');
    M.fringe = blot('-106,-10! -98,-56! -86,-48! -70,-88! -48,-85! -28,-106! -6,-87! 14,-107! 36,-87! 54,-98! 68,-80! 84,-74! 92,-44! 102,-54! 108,-10! 124,-70 90,-124 0,-142 -90,-124 -124,-70');
    M.dark = blot('-140,-140! -60,-140! -88,-70! -82,-40! -20,-20! -20,36! -62,58! -38,122! -140,130!');
    M.darkFe = [['-60,62 -49,92 -38,122', { n: 9, len: [10, 30], w: 6, dir: -0.35 }], ['-64,57 -42,46 -22,35', { n: 6, len: [6, 17], w: 5, dir: 0.9 }], ['-72,-112 -87,-70 -80,-40', { n: 9, len: [8, 22], w: 5, dir: 0.1 }], ['100,-20 99,30 94,64 82,100', { n: 13, len: [6, 17], w: 4.4, dir: Math.PI + 0.1 }]].map(([q, o]) => feather(q, { ...o, flat: 1 }));      // combed into the light
    const along = (a, b, c, u, k) => `${lerp(lerp(a[0], c[0], u), b[0], k).toFixed(1)},${lerp(lerp(a[1], c[1], u), b[1], k).toFixed(1)}`; M.comb = sparse(merge(...[3, 5, 7, 9, 11, 13, 15, 17, 19].map((i) => { const [a, b, c] = [SPIKES[i - 1], SPIKES[i], SPIKES[i + 1]], u = i < 11 ? 0.72 : 0.66; return bristles(`${along([a[0] * 0.86, a[1] * 0.9], b, [c[0] * 0.86, c[1] * 0.9], u, -0.1)},3 ${along(a, b, c, u, 0.34)},9 ${along(a, b, c, 0.55, 0.82)},1`, { n: 4, w: 1.5 }); })));       // a dry brush has been through it, and the flask shines on that side
    M.gloom = blot('-120,-150! 120,-150! 120,8! -120,8!');
    // eyebrows, from memory
    const DRAWN = ['-76,-50,6 -64,-64,9 -43,-69,10 -22,-59,6', '11,-56,6 23,-71,8.5 37,-58,9 51,-72,9 65,-59,8.5 77,-69,5']; M.brow = DRAWN.map((q) => brush(q)); M.browRim = DRAWN.map((q) => brush(q.replace(/,([\d.]+)( |$)/g, (_, w, z) => ',' + (+w + 6.5) + z)));
    M.nose = brush('-9,40,1 -10,49,3.6 0,54,4.4 11,49,3.6 10,40,1');
    M.burn = blot('-27,3! -13,-4! -22,-15! -7,-11! -4,-26! 4,-12! 17,-20! 13,-6! 28,-5! 14,5! 18,17! 4,11! -5,20! -8,9! -21,13!');
    M.plaster = form('-17,-7.5 17,-7.5 20,0 17,7.5 -17,7.5 -20,0', { w: [2.4, 3] });
    // coat, scene space
    M.neck = blot('-52,-120! -60,-70! -30,-40! 44,-40! 66,-74! 58,-120!');
    M.coat = form('-160,-8 -136,-42 -120,-61 -76,-78 -30,-86 38,-86 84,-76 130,-54 158,-12 172,60! -176,60!', { w: [1.6, 4], shade: 0.5 });
    M.coatSh = blot('-190,70! -190,-60! -100,-100! -56,-90! -72,-34! -46,70!'); M.folds = [feather('-56,-88 -71,-36 -54,46', { n: 11, len: [10, 30], w: 7, dir: 0.25, flat: 1 }), brush('132,-46,.8 116,-30,3.4 112,-4,3 118,26,.8', { rough: 0.6 }), brush('108,-58,.6 98,-40,2.6 97,-18,.6', { rough: 0.6 }), brush('150,-22,.6 134,-4,3 132,30,.8', { rough: 0.6 }), hatch('84,20! 122,-4! 168,-10! 176,60! 70,60!', { a: -0.95, s: 7.4, w: 2.5, fray: 16 }), blot(F.star(9, 5.5, 10.5, 23).replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${(+x + 84).toFixed(1)},${(+y - 30).toFixed(1)}`)), hatch('70,-46! 98,-46! 102,-16! 70,-14!', { a: 0.7, s: 4.4, w: 1.5, fray: 5 })]; M.yoke = blot('-136,-54! -118,-68! -84,-86! -50,-86! -70,-34! -112,-26!');
    M.shirt = blot('-38,-92! 48,-92! 30,-40 12,60! -6,60! -20,-30!', { rough: 0.8 }); M.lapel = [form('-36,-92! -66,-66! -50,-44! -56,-34! -8,40! -16,-20!', { w: [1.6, 4] }), form('46,-92! 78,-64! 60,-42! 66,-32! 16,44! 24,-20!', { w: [1.6, 4] })];
    M.fork = form('-19,114! -21,99 -30,86 -42,76 -53,66 -54,54! -42,50 -18,60 4,63 22,59 36,49! 42,62 36,80 23,96 19,114!', { w: [1.6, 4.2], shade: 0.8 }); M.forkSh = blot('7,122! 9,106 15,94 26,83 40,68! 64,60! 44,122!');
    // the flask she has been told about
    const BULB = '-13,-104! -20,-110! 20,-110! 13,-104! 13,-58 34,-50 56,-22 58,10 42,40 14,56 -16,55 -44,38 -58,8 -55,-24 -33,-51 -13,-58'; M.bulb = form(BULB, { w: [3, 6], shade: 0.9 }); M.rim = form(BULB, { w: [5, 8.6], shade: 0.9 }).out;      // rim: there is light all round it, or before the black wall it would be gone
    M.stuff = blot('-72,14! -54,-6! -44,-32! -29,-22! -15,-55! 0,-32! 17,-57! 28,-24! 45,-34! 54,-6! 72,14! 72,70! -72,70!');        // it wears its hair like hers
    M.shine = blot('-9,-100! -3.5,-100! -3.5,-66! -9,-62!'); M.gleam = brush('-46,24,.8 -51,2,5 -45,-18,.8');
    M.ext = form('-34,-52! -31,-68 -12,-80 12,-80 31,-68 34,-52! 35,0 34,78! 0,82 -34,78! -36,0', { w: [3, 7], shade: 0.4 }); M.extTop = merge(blot('-12,-78! 12,-78! 10,-98! -10,-98!'), blot('-8,-98! -42,-122! -48,-114! -14,-90! 26,-92! 28,-101!'), blot('4,-100! 30,-114! 34,-107! 12,-94!'));
    M.horn = blot('-6,-8! 14,-11! 46,-31! 50,0 46,31! 14,11! -6,8!'); M.hornHi = brush('8,-5,.6 24,-12,3.4 38,-20,.8', { rough: 0.2 });
    M.stump = form('-58,-2! -44,10! -34,-14! -20,8! -4,-6! 10,12! 24,-10! 36,10! 58,2! 54,24 42,40 14,56 -16,55 -44,38 -56,22', { w: [3, 6], shade: 0.9 }); M.bang = [[9, 40, 78, 7], [11, 66, 118, 4]].map((a) => blot(F.star(...a), { rough: 0.8 }));
    M.coats = cel(M.sprites, [PAPER, C.hot], (g, coat) => {
      const arm = [[-112, -28, 66], [-190, -4, 76], [-250, 50, 72]]; tube(g, arm, coat, { w: [1.8, 6] });
      M.neck.fill(g, INK); M.coat.draw(g, coat, INK); tube(g, arm, coat, { w: [0, 0], inside: cloth(3, -0.08) }); M.coat.within(g, () => { M.coatSh.fill(g, INK); M.folds.forEach((q) => q.fill(g, INK)); }); M.yoke.fill(g, INK); M.shirt.fill(g, INK); M.lapel.forEach((q) => q.draw(g, coat, INK));
    }, [-330, -130, 190, 110], 1);
    const roll = { w: [1.8, 4.6], round: 1 }; M.rolls = cel(M.sprites, [PAPER, C.hot], (g, c) => { tube(g, [[-33, 0, 16], [0, -9, 14], [33, 0, 16]], c, roll); dot(g, 0, 1, 33, 10, INK); }, [-52, -30, 52, 22]); M.hems = cel(M.sprites, [PAPER, C.hot], (g, c) => tube(g, [[-34, 1, 17], [0, 13, 21], [34, 1, 17]], c, roll), [-54, -20, 54, 38]);
    M.forks = cel(M.sprites, [PAPER, C.accent], (g, c) => { M.fork.draw(g, c, INK); M.fork.within(g, () => M.forkSh.fill(g, INK)); }, [-66, 40, 58, 120]);
    M.cups = cel(M.sprites, [C.hot], (g, rim) => { dot(g, 0, 0, 46, 45, INK); dot(g, 0, 0, 42.5, 41.5, rim); g.save(); g.beginPath(); g.arc(0, 0, 42.5, 0, TAU); g.clip(); dot(g, -9, -8, 44, 43, INK); g.restore(); line(g, [[-37, 14, 0.8], [-40, -8, 4], [-28, -29, 3.6], [-8, -40, 0.8]], rim); }, [-50, -50, 50, 50]);
    M.skins = cel(M.sprites, [PAPER, C.accent], (g, c) => { M.face.draw(g, c, INK); M.face.within(g, () => { M.dark.fill(g, INK); M.darkFe.forEach((q) => q.fill(g, INK)); at(g, 73, 67, 0.1, 1, () => M.burn.fill(g, INK)); }); }, [-112, -120, 112, 122]);
    M.bulbs = cel(M.sprites, [PAPER, C.pale], (g, c) => { M.rim.fill(g, c); M.bulb.draw(g, c, INK); }, [-76, -126, 78, 74]); M.pips = cel(M.sprites, [PAPER, C.hot], (g, c) => { M.plaster.draw(g, c, INK); for (const x of [-6, 6]) line(g, [[x, -7, 3], [x, 7, 3]], INK); }, [-28, -16, 28, 16], 1.5); for (const set of [M.coats, M.rolls, M.hems, M.forks, M.cups, M.skins, M.bulbs, M.pips]) for (const c in set) if (c !== 'live' && c !== PAPER) M.late.push(set[c]);          // the colors she does not have yet
    M.hem = form('-64,-12 -40,-18 0,-19 40,-17 64,-10 68,2 60,13 30,19 -10,20 -46,17 -66,8', { w: [2.4, 6], shade: 0.9 });
  }
  const cloth = (sd, off = 0.12) => (g, s, N) => { combed(g, s, N, off, INK, sd); };

  /* sleeve from the elbow to the cuff */
  function sleeve(g, t, p, front) { wash(g, COAT, PAPER, C.hot, (c) => sleeved(g, p, front, c)); }
  /* only 1 the upper half of it, 2 the lower one */
  function sleeved(g, p, front, coat, only = 0) {
    const [cx, cy] = p.cuff, [ex, ey] = p.elbow;
    if (!front) {
      const X = 104, Y = -34 + p.shoulders, b = Math.atan2(lerp(-34, ey, 0.6) + 8 - Y, lerp(104, ex, 0.6) - X), c = Math.cos(b), d = Math.sin(b);
      tube(g, [[104, -34 + p.shoulders, 60], [lerp(104, ex, 0.6), lerp(-34, ey, 0.6) + 8, 74], [ex, ey, 70]], coat, { w: [1.8, 6], root: 34 });
      line(g, [[X - d * 37 - c * 9, Y + c * 37 - d * 9, 14], [X - d * 37 + c * 26, Y + c * 37 + d * 26, 12], [X - d * 38 + c * 60, Y + c * 38 + d * 60, 1]], coat);             // the sleeve grows out of the shoulder: no seam where it begins, and none under the arm
    }
    if (only !== 1) tube(g, [[ex, ey, 70], [lerp(ex, cx, 0.5) + 6, lerp(ey, cy, 0.5), 68], [cx, cy, 60]], coat, { w: [1.8, 6], round: 1, blunt: 0.5, inside: cloth(9, 0.16) });
  }
  function flask(g, t, s, p, see, lit) {
    const [x, y, r] = p.flask, hold = p.held > 0.5; if (hold) holding(g, t, x, y, p.cuff, false); wash(g, JUICE, PAPER, C.accent, (c) => bulb(g, t, s, p, see, lit, x, y, r, hold, c));
    if (hold) holding(g, t, x, y, p.cuff, true);
  }
  function bulb(g, t, s, p, see, lit, x, y, r, hold, juice) {
    const wet = juice !== PAPER, glass = wet ? C.pale : PAPER, foam = wet ? C.accent : INK, LOOK = wet ? { ink: INK, white: C.pale, iris: C.hot, lid: C.deep, flash: C.pale } : IMP;
    if (M.broken) {                                                 // what is left of it
      const u = s.mood === 'hurt' ? s.moodT : 9, z = u < 0.07 ? 0.8 : 1.12 - 0.12 * smooth(0.07, 0.3, u), out = smooth(0.34, 0.5, u);
      if (out < 1) at(g, x + 10, y - 66, 0.2, z * (1 - out), () => { M.bang[1].fill(g, INK); at(g, 0, 0, 0, 0.88, () => M.bang[1].fill(g, wet ? C.accent : PAPER)); M.bang[0].fill(g, INK); at(g, 0, 0, 0, 0.7, () => M.bang[0].fill(g, wet ? C.hot : PAPER)); });
      for (let i = 0; i < 6; i++) { const a = -2.7 + i * 0.42, v = 210 + 90 * F.hash(i * 3), X = x + Math.cos(a) * v * u * 1.3, Y = y - 30 + Math.sin(a) * v * u + 420 * u * u; if (u < 1) at(g, X, Y, i + u * 9, 1, () => { g.beginPath(); g.moveTo(-10, 8); g.lineTo(2, -14); g.lineTo(11, 6); g.closePath(); g.fillStyle = PAPER; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }); }
      at(g, x, y, r, 1.12, () => M.stump.draw(g, glass, INK));
    } else at(g, x, y, r + (hold ? Math.sin(t * 2.6) * 0.05 : 0), 1.12, () => {
      put(g, M.bulbs, glass);
      M.bulb.within(g, () => { g.save(); g.rotate(-r * 0.92 + Math.sin(t * 2.6 - 0.8) * 0.1); const swill = (a, b, o) => { o[0] = a; o[1] = b + (b < 10 ? Math.sin(t * 4 + a * 0.1) * 3.4 * (0.6 + p.fizz) : 0) - p.fizz * 4; }; if (wet) { g.save(); g.translate(0, -5); M.stuff.fill(g, INK, swill); g.restore(); } M.stuff.fill(g, wet ? C.accent : INK, swill); if (wet) { dot(g, 0, 5, 42, 38, INK); dot(g, -2, 4, 37, 33, C.deep); } g.restore(); });
      // who is that
      g.save(); g.rotate(-r * 0.92); const glee = Math.max(p.fizz - 0.4, lit), you = s.mood === 'idle' && !lit ? F.beat(t, 51, 1.9, 0.06, 0.05, 27) * (1 - M.nerves) : 0, look = { x: lerp(see.x * 0.9, 0, you), y: lerp(see.y, 0.02, you) }, wob = Math.sin(t * 1.9) * 2 * (1 - you);      // once in a while it does not watch the page. it watches you. she has never noticed
      const dull = Math.max(p.cross, p.hug, you * 0.9), shut = Math.max(0.2 * (1 - dull), you > 0.1 ? 0 : F.blink(t, 3.3, 1), p.held > 0.5 ? 0 : 0.34 * p.joy), ey = -13 + Math.sin(t * 2.3) * 1.5;
      if (shut > 0.8) line(g, [[wob - 19, ey - 3, 0.8], [wob, ey + 6, 5], [wob + 19, ey - 3, 0.8]], glass);      // one eye is enough to see that it will not work
      else lens(g, wob, ey, 21, { look, cross: 0, iris: lerp(lerp(0.42, 0.24, dull), 0.56, you), pupil: wet ? 0.55 : 1, top: shut, bot: 0.06 + glee * 0.1, ang: lerp(0.16, 0, dull), flash: lit, screw: 0, side: 1, crack: 0 }, LOOK);
      bite(g, wob, 18, lerp(34 + glee * 4, 15, dull), lerp(-9, 5, dull), lerp(-14, 4, dull), lerp(5, 1, dull), lerp(17 + glee * 5 + Math.sin(t * 6) * 1.6, 9 + p.hug * Math.sin(t * 33) * 1.4, dull), glass); g.restore();
      M.shine.fill(g, INK); M.gleam.fill(g, glass);
      for (let i = 0; i < 2 + p.fizz * 3; i++) { const u = (t * (0.5 + p.fizz * 0.5) + i * 0.27) % 1, z = (4 + p.fizz * 5) * (0.5 + u) * (1 - smooth(0.78, 1, u)); if (z > 1.5) for (const [e, c] of [[2.4, INK], [0, wet ? foam : PAPER]]) dot(g, Math.sin(u * 6 + i * 2) * 7 * (1 + u), -112 - u * (22 + p.fizz * 46), z + e, z + e, c); }
    });
  }
  /* a grin that is nothing but teeth, and the one that is missing. w half its width, l / r its corners, a, b the middle of its upper and of its lower edge */
  function bite(g, x, y, w, l, r, a, b, color) {
    const edge = (u, m) => (1 - u) * (1 - u) * l + 2 * u * (1 - u) * (2 * m - (l + r) / 2) + u * u * r; g.fillStyle = color; g.beginPath(); for (let i = 0; i <= 12; i++) g.lineTo(x + lerp(-w, w, i / 12), y + edge(i / 12, a)); for (let i = 12; i >= 0; i--) g.lineTo(x + lerp(-w, w, i / 12), y + edge(i / 12, b)); g.closePath(); g.fill();
    for (const [u, z] of w < 24 ? [[0.3, 3], [0.5, 3], [0.7, 3]] : [[0.2, 3], [0.36, 3], [0.52, 3], [0.68, w * 0.32], [0.84, 3]]) line(g, [[x + lerp(-w, w, u), y + edge(u, a) - 3, z], [x + lerp(-w, w, u), y + edge(u, b) + 3, z]], INK);
  }
  /* the end of a sleeve, rolled up and open at the top. what is in it comes out between the back of the roll and the front */
  function cuffed(g, inside) {
    const coat = tint(COAT, PAPER, C.hot); M.rolls[coat].draw(g); inside(); M.hems[coat].draw(g);
  }
  /* the hand that carries it, palm up under the bulb: called before the glass (front false) and after it (true). 0,0 is the middle of the bulb, the arm comes from below.
     We look into the fork of the hand: thumb on the glass on the right, index finger up the left side, the middle finger looks out behind that one, and the bulb hides the other two. Its face stays free */
  function holding(g, t, x, y, cuff, front) {
    const skin = tint(SKIN, PAPER, C.accent), S = { fill: skin, ink: INK, nail: INK, hi: skin, nails: true }, u = (i) => Math.max(0, Math.sin(t * 5 - i)) * 2.4, o = { w: [1.5, 4.2], root: 0, bare: 1 };
    at(g, x, y, Math.atan2(cuff[1] - y, cuff[0] - x) - Math.PI / 2, 1, () => {
      if (!front) { at(g, 0, 111, 0, 1, () => M.rolls[tint(COAT, PAPER, C.hot)].draw(g)); return F.hold.digit(g, [[-52, 44, 18], [-70, 16, 17.5], [-70 - u(1), -8, 14.5]], S, o); }
      M.forks[skin].draw(g);
      F.hold.digit(g, [[-22, 73, 21], [-49, 59, 21.5], [-66, 38, 20], [-69 - u(0), 15, 15.4]], S, { ...o, root: 34 }); dot(g, -74 - u(0), 13, 3.2, 5.4, INK, 0.06);
      F.hold.digit(g, [[10, 84, 25], [33, 70, 24], [47, 50, 20], [43, 29, 15.4]], S, { ...o, root: 34, bare: 0 });
      at(g, 0, 111, 0, 1, () => M.hems[tint(COAT, PAPER, C.hot)].draw(g));
    });
  }
  /* black, all ten of them. she says it is varnish */
  const nail = (g, x, y, a, w) => dot(g, x, y, w * 0.27, w * 0.36, INK, a);
  /* the same hand with nothing in it. Palm, wrist, roll, sleeve, in this order: the heel of the hand stands clear of the roll, and the wrist grows out of the palm.
     From behind her thumb is on the far side of her face, but whoever is shown the palm sees it on the near one: d turns the hand over */
  const WRIST = 36;
  function bare(g, p) {
    const [x, y] = p.cuff, a = Math.atan2(y - p.elbow[1], x - p.elbow[0]) + Math.PI / 2, b = p.wrist - a, d = p.back > 0.5 ? -1 : 1, X = d * Math.sin(b), Y = Math.cos(b), skin = tint(SKIN, PAPER, C.accent);
    at(g, x, y, a, 1, () => cuffed(g, () => at(g, 0, -WRIST, b, 1.04 * d, () => {
      F.hand(g, p.grip, { fill: skin, ink: INK, hi: skin, nails: true }, { back: p.back > 0.5, under: p.back > 0.5, slim: 1.08 });
      tube(g, [[0, -10, 37], [X * 6, 10, 33], [X * 26, 4 + Y * 24, 33], [X * 46, Y * 46, 36]], skin, { w: [1.3, 4.2], root: 20, inside: (q, r, N) => combed(q, r, N, 0.16, INK, 7) }); line(g, [[7, -9.6 - X * 0.5, 2], [13, -9.6 - X, 6], [23, -9.6 - X * 2, 6]], INK);      // no seam in the shadow
    }, 1.04)));
  }
  /* pointed, as instructed, at the fire: her */
  function extinguisher(g, t, p, hx, hy) {
    const y = (1 - p.ext) * 320, j = Stage.calm ? 0 : noise1(t * 30, 4) * 5;
    at(g, 0, y, 0, 1, () => {
      const nx = hx + 122 + j, ny = hy + 58 + j * 0.6; line(g, [[166, -236, 12], [140, -276, 12], [106 + hx * 0.2, -232, 12], [nx + 26, ny - 30, 12], [nx, ny, 12]], INK);
      at(g, nx, ny, 2.98 + j * 0.02, 1, () => { dot(g, 49, 0, 9, 34, PAPER); M.horn.fill(g, INK); M.hornHi.fill(g, PAPER); dot(g, 47, 0, 6.5, 27, tint(ROOM, PAPER, C.hot)); dot(g, 48.5, 0, 5, 24, INK); });
      at(g, 168 + j * 0.5, -140, 0.1, 1.04, () => { M.ext.draw(g, INK, INK); line(g, [[-25, -46, 1], [-26, -56, 7], [-14, -68, 1.4]], PAPER); M.extTop.fill(g, INK); dot(g, -2, -88, 8.5, 8.5, INK); dot(g, -2, -88, 6.6, 6.6, PAPER); line(g, [[-2, -87, 1.8], [-6, -91, 1.8]], INK);
        g.save(); M.ext.inn.clip(g); g.fillStyle = tint(ROOM, PAPER, C.hot); g.fillRect(-60, -40, 120, 46); g.restore(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '19px Thick'; g.fillText('EMPTY', 0, -16); });
    });
  }
  /* the pose, and what it does not know: how much is loaded, what is broken, and that a hand stays on what it holds */
  function molly(s, t) {
    if (M.last && M.last.t === t && M.last.m === s.mood && M.last.mt === s.moodT) return M.last.p;
    if (t < M.clock || t - M.clock > 0.3) M.broken = false; M.clock = t;
    const m = s.mood, n = M.nerve(t, m === 'idle' || m === 'smug' || m === 'think' ? s.load || 0 : 0); let p = pulled(worry(M.pose(s, t), n, t), ['flask', 'cuff', 'elbow']); M.nerves = n; M.bead = smooth(0.34, 0.62, n);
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
    wash(g, COAT, PAPER, C.hot, (coat) => put(g, M.coats, coat));
    g.restore();
    // ---- head
    g.save(); g.translate(hx, hy); g.rotate(p.turn + Math.sin(t * 0.7) * 0.015 * still - blow * 0.08 + lean * 0.1); const size = 1.06 * p.size * (1 - blow * 0.05) * (1 + lean * 0.12); g.scale(size, size);
    const up = Math.max(p.hair, lit * 0.9), bris = (x, y, o) => { const r = Math.hypot(x, y + 30), d = clamp((r - 90) / 90), a = Math.sin(t * 2.1 + x * 0.05 + y * 0.03) * 3; o[0] = x * (1 + d * (up * 0.06)) + a * d + (up < 0 ? x * d * -up * 0.12 : Math.sin(t * 47 + Math.atan2(y + 30, x) * 3) * 3 * up * d * calm) - p.boom * d * (74 + 0.5 * Math.max(0, x)) * (1 + 0.1 * Math.sin(t * 40 * calm + y * 0.06)); o[1] = y + (up > 0 ? -up * d * 14 * clamp(-y / 60 + 0.3) : -up * d * 74 * clamp(-y / 90)); };
    // she draws them on herself: ink, with a rim of skin, or on her hair they would be gone. in the dark there is only the skin
    const skin = tint(SKIN, PAPER, C.accent), brows = (dark) => [0, 1].forEach((i) => { const [dx, dy, a] = p.brow[i], cx = i ? 52 : -48; at(g, cx + dx, -64 + dy - s.talk * 3, a, 1, () => { g.translate(-cx, 64); if (dark) return M.brow[i].fill(g, skin); M.browRim[i].fill(g, skin); M.brow[i].fill(g, INK); }); });
    M.hair.fill(g, INK, bris); wash(g, TIPS, INK, C.hot, (c) => { if (c !== INK) M.hairHi.fill(g, c, bris); M.comb.fill(g, c === INK ? PAPER : c, bris); });
    wash(g, SKIN, PAPER, C.accent, (c) => M.ear.draw(g, c, INK)); M.earIn.fill(g, INK);
    const drop = Math.max(0, p.mouth.open + s.talk * 9 - 22) * 0.85, boom = p.boom > 0.1,
      gale = (x, y, o) => { const k = p.boom * smooth(-6, 66, y) * clamp((110 - x) / 190), r = Math.sin(y * 0.16 - t * 52 * calm) * 7 * p.boom * smooth(0, 60, y) * clamp((70 - x) / 120); o[0] = x - 58 * k + r; o[1] = y - 7 * k; }, jaw = (x, y, o) => { const k = smooth(40, 108, y); gale(x * (1 - drop * 0.0014 * k), y + drop * k, o); };
    const wide = smooth(45.5, 56, p.mouth.w + 12 * lean), sore = [lerp(73, 76, wide), lerp(68, 79, wide) + drop * 0.6, lerp(-0.5, -1, wide)]; gale(sore[0], sore[1], sore);        // the burn and its plaster are there with every face she makes: a wide grin pushes them out along her jaw, the bang takes them along with the cheek
    if (!drop && !p.boom && !wide) wash(g, SKIN, PAPER, C.accent, (c) => put(g, M.skins, c)); else { wash(g, SKIN, PAPER, C.accent, (c) => M.face.draw(g, c, INK, jaw)); M.face.within(g, () => { M.dark.fill(g, INK, jaw); M.darkFe.forEach((q) => q.fill(g, INK, jaw)); at(g, sore[0], sore[1] - 1, sore[2] + 0.6, 1, () => M.burn.fill(g, INK)); }, jaw); }
    const gloom = Math.max(p.gloom, lit); if (gloom > 0.02) M.face.within(g, () => at(g, 0, (gloom - 1) * 110, 0, 1, () => M.gloom.fill(g, INK)), jaw);
    const roots = (x, y, o) => { bris(x, y, o); const k = p.boom * clamp((x + 40) / 90); o[0] = lerp(o[0], x, k); o[1] = lerp(o[1], y, k); };        // the hair leaves, its roots do not
    M.fringe.fill(g, INK, roots); brows(gloom > 0.5);
    // ---- goggles
    const white = tint(TIPS, PAPER, C.pale), rim = tint(TIPS, INK, C.hot);
    const tail = [0, 0], ce = Math.cos(p.skew), si = Math.sin(p.skew); bris(124, -15, tail); line(g, [[84 * ce + 2 * si, 84 * si - 2 * ce, 22], [tail[0], tail[1], 15]], INK);        // the strap ends in her hair, wherever that has gone
    g.save(); g.rotate(p.skew); line(g, [[-108, -8, 20], [-84, -2, 22]], INK);
    const held = boom || p.ext > 0.1 || p.cross > 0.1 || s.mood === 'dying', shut = lit > 0 || lean > 0.1 ? 0 : Math.max(held ? p.shut : F.blink(t, 3.6), blow > 0.5 && !held ? 1 : 0) > 0.4 ? 1 : 0, look = { x: lerp(lerp(see.x, p.lead[0], p.lead[2]), 0, lean), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.35, lean) }, K = lit > 0.3 ? { ...ON_PAPER, white: s.glow || PAPER, flash: s.glow || PAPER } : { ...ON_PAPER, white, lid: tint(SKIN, INK, C.accent), skin, flash: white, iris: tint(TIPS, INK, C.deep) };
    for (const [i, x, side] of [[0, -46, 1], [1, 46, -1]]) {
      if (rim === INK) dot(g, x, 0, 46, 45, INK); else at(g, x, 0, 0, 1, () => M.cups[rim].draw(g));
      lens(g, x, 0, 34, { look, cross: p.cross, iris: p.iris * (1 - lean * 0.4) * (1 - lit * 0.6), pupil: K.iris === INK ? 1 : 0.62, top: Math.max(p.top[i] * still, shut), bot: p.bot[i] * still, ang: p.ang * side * (1 - shut), flash: p.flash * (1 - lit), screw: boom && !i ? 0 : p.screw * (1 - lit), joy: p.joy * (1 - lit), side, crack: i }, K);
    }
    dot(g, 0, -2, 9, 11, INK); g.restore();
    M.nose.fill(g, INK, boom ? gale : undefined);
    const m = { ...p.mouth }; m.open += s.talk * 17 * Math.abs(Math.sin(t * 12)) + lit * 8; if (lean) { m.w += 12 * lean; m.l -= 12 * lean; m.r -= 4 * lean; m.grit = Math.max(m.grit, lean); m.open += 6 * lean; }
    maw(g, m, (x, y, o) => { gale(x + 4, y + 71, o); }, { ink: INK, teeth: white, tongue: tint(TIPS, PAPER, C.hot) }, { n: 7, gap: 4, tongue: Math.min(1, p.tongue) });
    if (p.tongue > 1.2) { const w = Math.sin(t * 5) * 2; tube(g, [[20, 78, 15], [30, 88 + w, 16], [32, 98 + w, 13]], tint(TIPS, PAPER, C.hot), { w: [1.6, 3.4] }); line(g, [[25, 82, 0.6], [31, 91 + w, 2]], INK); }
    if ((boom && p.boom < 0.3) || s.mood === 'dying') { const u = s.mood === 'dying' ? Math.max(0, s.moodT - 0.16) * 1.5 % 2.6 : (s.moodT * 1.15 + 0.62) % 1.3; if (u > 0 && u < 1) puffRing(g, 14 + u * 96, 74 - u * 34 - u * u * 22, 7 + 21 * u, 1 - u * u); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-46, 0, 36], [46, 0, 36]], mouth: [4 - p.boom * 34, 70, Math.max(24, m.w * 0.8)], chin: [4 - p.boom * 34, 110 + drop], brow: [2, -66, 60], top: [0, -104, 76, 70], k: 1.1 });
    at(g, sore[0], sore[1], sore[2], 1, () => M.pips[tint(SKIN, PAPER, C.hot)].draw(g));
    if (M.bead > 0.02) { const u = (t * 0.36) % 1, z = smooth(0, 0.2, u) * M.bead * (1 - smooth(0.93, 1, u)), y = -34 + 8 * smooth(0.1, 0.4, u) + 96 * smooth(0.4, 1, u); F.drop(g, -90 - 9 * Math.sin(smooth(0.4, 1, u) * 3), y, 10.5 * z + 0.01, Math.PI / 2, tint(JUICE, PAPER, C.pale), INK); }
    if (p.sweat > 0.2) for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.5 + i * 0.37) % 1; F.drop(g, d * (112 + u * 60), -40 - 10 * i + u * u * 80 - u * 40, 7 * p.sweat * (1 - u * 0.5), d > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, tint(JUICE, PAPER, C.pale), INK); }
    g.restore();
    const gives = p.ext > 0.02 && p.held <= 0.5; if (p.over < 0.5) { if (p.held > 0.5 || gives) sleeve(g, t, p); if (p.flask[1] < 90) flask(g, t, s, p, lit ? { x: 0, y: 0 } : lean > 0.2 ? { x: Math.sin(t * 1.3), y: 0.5 } : see, lit); if (p.ext > 0.02) extinguisher(g, t, p, hx, hy); if (gives) holding(g, t, 168, -120 + (1 - p.ext) * 320, p.cuff, 40); else if (p.held <= 0.5) { sleeve(g, t, p); bare(g, p); } }
    else wash(g, COAT, PAPER, C.hot, (c) => sleeved(g, p, false, c, 1));       // an arm that comes over the page does not begin at her elbow
    g.restore(); if (R.sits === t && !Stage.view.side) { g.fillStyle = INK; g.fillRect(-330, 4, 680, 260); wash(g, ROOM, PAPER, C.pale, (c) => R.edge.fill(g, c)); } R.sits = -1;      // in her room she sits behind the bench, and whatever she drops falls behind it. With GO! there is no room, and no bench
  }
  /* one cough */
  function puffRing(g, x, y, r, k) { for (const [e, c] of [[4, INK], [0, PAPER]]) { dot(g, x, y, r * 0.62 * k + e * k, r * 0.5 * k + e * k, c); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; dot(g, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.55, r * 0.5 * k + e * k, r * 0.46 * k + e * k, c); } } }
  function studentHand(g, t, s) {
    seep(g, t, s); const p = molly(s, t), side = Stage.view.side, q = beside(96, -8, 72, -5), sill = sills(g), up = smooth(0, 1, s.lift); if (up > 0.985) return;
    const tap = (i) => { const k = ((t * Math.max(1, p.drum)) % 2.1) * 3.8 - (3 - i) * 0.5; return p.drum > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    g.save(); if (p.sink) g.translate(-p.sink * 0.6, p.sink * 0.2);
    /* across the hand lies flat on the edge: four fingers over it, and the rest is that sleeve, which is too long for her */
    if (side) wash(g, SKIN, PAPER, C.accent, (skin) => F.grip(g, q.x, q.y, { fill: skin, ink: INK, nail: INK, hi: skin, nails: true }, { s: slim() ? 0.5 : 0.6, slim: 0.92, claws: 0.6, lift: s.lift, drum: (i) => tap(i) * (1 - M.bead), press: s.hurt, over: () => sill(g, () => wash(g, COAT, PAPER, C.hot, (coat) => {
      tube(g, [...(s.wide ? [[-2000, 70, 150]] : []), [-640, 60, 150], [-420, -14, 146], [-250, -44, 138], [-146, -34, 128]], coat, { w: [2.8, 8.5], shade: 1.1, blunt: 0.12, inside: cloth(12, 0.06) }); at(g, -128, -28, -1.45, 1.02, () => M.hem.draw(g, coat, INK));
    })) }));
    else at(g, q.x - up * 190, q.y - up * 230, -0.5 * up, 0.7, () => {
      if (up < 0.3) { g.fillStyle = INK; g.beginPath(); g.ellipse(26, 40, 78, 26 * (1 - up * 3), 0, 0, TAU); g.fill(); }
      wash(g, COAT, PAPER, C.hot, (coat) => { tube(g, [[-420, -64, 128], [-240, -86, 126], [-110, -72, 126], [-34, -30, 134]], coat, { w: [2.6, 8], shade: 1.1, blunt: 0.12, inside: cloth(12, 0.06) });
      at(g, -22, -20, -0.95, 1.06, () => M.hem.draw(g, coat, INK)); }); at(g, -14, -14, -0.95, 1, () => dot(g, 0, 0, 58, 11, INK));
      g.fillStyle = INK; g.beginPath(); for (const [x, y] of [[-40, 34], [-22, 4], [2, -18], [20, -46], [66, -14], [76, 36], [42, 58], [4, 58], [-34, 52]]) g.lineTo(x, y); g.closePath(); g.fill();        // what lies between her fingers is dark
      wash(g, SKIN, PAPER, C.accent, (skin) => [[[-44, 26], [-34, 46], [-34, 66]], [[-22, 0], [2, 28], [4, 76]], [[0, -24], [36, 8], [41, 74]], [[18, -50], [66, -16], [74, 56]]].forEach((f, i) => {
        const u = tap(i) * 13 * (1 - M.bead) - s.hurt * 5, w = [25, 28, 28, 25][i], [A, B, E] = f, y = E[1] - 14 - u;
        tube(g, [[A[0], A[1], w], [B[0], B[1] - u * 0.6, w * 1.06], [E[0], y, w * 0.9]], skin, { w: [2.2, 6], shade: 0.9, inside: (c) => { c.fillStyle = INK; c.beginPath(); c.moveTo(B[0] + w * 0.2, A[1]); c.quadraticCurveTo(B[0] + w * 0.4, B[1], E[0] + w * 0.14, y + 20); c.lineTo(E[0] + w, y + 20); c.lineTo(B[0] + w * 1.4, A[1] - 10); c.fill(); } });
        dot(g, E[0] - 1, y + 4, w * 0.28, w * 0.34, INK);
      }));
    });
    if (p.over >= 0.5) sill(g, () => { sleeve(g, t, p, true); flask(g, t, s, p, { x: 0, y: 1 }, 0); for (let i = 0; i < 6; i++) { const u = (t * 2.4 + i * 0.17) % 1; F.drop(g, 40 + F.hash(i) * 14 - u * 16, 40 + u * u * 150, 9 * (1 - u * 0.5), Math.PI / 2, tint(JUICE, PAPER, C.accent), INK); } });
    g.restore();
  }

  /* ================================================================ RUBBER GLOVES
     one pair, size XL. g: hot rubber, no nails, a wet shine down every finger. Wrist at 0,0, fingers up, thumb on the left.
     p: the same numbers as BT.Figure.hand, so poses blend with mix(). o: cuff false leaves it off, thumb false the thumb: whoever holds something puts that in front of it, see hug().
     o.back: seen from behind, as every hand that lies on her own face is. Then the thumb is on the right, the three lines are there, what is curled up is hidden behind its knuckle, and the little finger is the nearest to us */
  const KNUCK = [[-27, -56], [-9, -63], [11, -61], [30, -50]], LONG = [[31, 27], [35, 30], [32, 28], [25, 23]], WIDE = [27, 28, 27, 25];
  function glove(g, p, c, o = {}) {
    const { fill, ink, hi } = c, w = { w: [2, 5.5], ink, root: 24, shade: o.shade === undefined ? 0.8 : o.shade };
    const m = o.back ? -1 : 1; if (o.cuff !== false) D.cuffs[fill].draw(g); (o.back ? D.behind : D.palms)[fill].draw(g);
    for (let j = 3; j >= 0; j--) {
      const i = o.back ? 3 - j : j, u = clamp(p.curl[i], -0.1, 1.1), a = m * ((p.lean || 0) + (p.spread || 0) * (i - 1.5) * 0.24), t1 = u * 1.3, t2 = t1 + u * 1.7, dx = Math.sin(a), dy = -Math.cos(a), k = [KNUCK[i][0] * m, KNUCK[i][1]], l1 = LONG[i][0] * Math.cos(t1), l2 = LONG[i][1] * Math.cos(t2), z = WIDE[i] * (1 + 0.12 * u);
      const mx = k[0] + dx * l1, my = k[1] + dy * l1, x = mx + dx * l2, y = my + dy * l2, bx = k[0] - dx * 5, by = k[1] - dy * 5;
      if (u < 0.55) tube(g, [[bx, by, z], [mx, my, z * 0.98], [x, y, z * 0.92]], fill, { ...w, blunt: 1.1 });
      else { tube(g, [[bx, by, z], [mx, my, z * 1.04]], fill, { ...w, root: 14 }); if (!o.back) tube(g, [[mx, my, z * 1.06], [x, y, z]], fill, { ...w, root: 0, round: 1 }); }
      dot(g, k[0] - dx * 9, k[1] - dy * 9, z * 0.47, z * 0.5, fill);
      const h = -z * 0.22; if (u < 0.55) line(g, [[mx + h, my + 2, 0.8], [lerp(mx, x, 0.55) + h, lerp(my, y, 0.55), 5.4], [x + dx * z * 0.24 + h * 0.6, y + dy * z * 0.24, 1]], hi);        // wet rubber: one gleam to a finger
    }
    if (o.back) D.lines.fill(g, ink);
    if (o.thumb !== false) { const q = bend(p); thumb(g, c, q[0] * m, q[1], q[2] * m, q[3], m); }
  }
  /* where finger i ends, in the space of the glove, and which way it points there */
  const tipOf = (p, i, m = 1) => { const u = clamp(p.curl[i], -0.1, 1.1), a = (p.lean || 0) + (p.spread || 0) * (i - 1.5) * 0.24, l = LONG[i][0] * Math.cos(u * 1.3) + LONG[i][1] * Math.cos(u * 3); return { x: m * (KNUCK[i][0] + Math.sin(a) * l), y: KNUCK[i][1] - Math.cos(a) * l, a: a * m }; };
  const bend = (p) => { const a = p.thumb === undefined ? -0.9 : p.thumb, b = p.tuck || 0, jx = -25 + Math.sin(a) * 29, jy = -14 - Math.cos(a) * 29, tx = jx + Math.sin(a + b) * 25, ty = jy - Math.cos(a + b) * 25; return [jx, jy, tx, ty]; };
  function thumb(g, { fill, ink, hi }, jx, jy, tx, ty, m = 1) {
    tube(g, [[-14 * m, -4, 31], [jx, jy, 28], [tx, ty, 25]], fill, { w: [2, 5.5], ink, root: 24, shade: 0.8, blunt: 1.15 }); dot(g, -13 * m, -4, 14, 13, fill);
    line(g, [[lerp(-14 * m, jx, 0.4) - 5, lerp(-4, jy, 0.4) - 5, 0.8], [jx - 6, jy - 3, 5.4], [lerp(jx, tx, 0.8) - 5, lerp(jy, ty, 0.8) - 2, 1]], hi);
  }
  /* what comes in front of something as fat as the duck, when it sits in the glove: the thumb up over its breast, and four fingertips that come round from behind it on the other side.
     k 0 the hand is still open .. 1 closed on it. ROUND: where a finger comes round, and which way it points */
  const ROUND = [[40, -55, -2.55], [56, -78, -2.86], [60, -103, 3.05], [46, -127, 2.7]];
  function hug(g, c, p, k) {
    ROUND.forEach(([x, y, a], i) => { const w = [23, 25, 26, 25][i], b = a - (1 - k) * 1.5, X = x + Math.cos(b) * 22, Y = y + Math.sin(b) * 22; if (k > 0.1) { tube(g, i ? [[x + 7, y + 3, w], [x, y, w * 1.04], [X, Y, w * 0.9]] : [[15, -27, 26], [34, -38, 26], [x + 3, y + 3, w * 1.04], [x - 4, y - 6, w * 1.02], [X, Y, w * 0.9]], c.fill, { w: [2, 5.5], ink: c.ink, round: i, root: i ? 0 : 22, blunt: 1.1 }); line(g, [[x + 4, y - w * 0.24, 0.8], [lerp(x, X, 0.45), lerp(y, Y, 0.45) - w * 0.24, 4.6], [X, Y - w * 0.2, 1]], c.hi); } });
    const q = bend(p); thumb(g, c, lerp(q[0], -56, k), lerp(q[1], -46, k), lerp(q[2], -46, k), lerp(q[3], -82, k));
  }
  /* the same glove round the neck of the flask. Now we see the back of the hand: the neck lies across it, from side to side, its near edge at NEAR and its far one at FAR.
     Four fingers go over it and bend round the far edge, the thumb goes behind it from the near one and is gone */
  const NEAR = -20, FAR = -146, OVER = [[-31, -48, 24], [-11, -56, 27], [11, -56, 28], [31, -48, 26.5]];
  function clasp(g, c, near = NEAR) {
    const { fill, ink, hi } = c, w = { w: [2, 5.5], ink, shade: 0.8 }; D.cuffs.live(g, fill);
    g.save(); g.beginPath(); g.rect(-20, near, 120, 60); g.clip(); tube(g, [[14, 2, 34], [50, -16, 31], [60, -60, 27]], fill, { ...w, root: 20 }); g.restore();
    D.palm.draw(g, fill, ink);
    OVER.forEach(([x, y, v], i) => {
      const e = FAR + 6 + [6, 1, 0, 3][i], X = x * 1.06, m = lerp(y, e, 0.52);
      tube(g, [[x, y + 6, v], [X, m, v * 1.06], [X, e, v * 0.92]], fill, { ...w, root: 24, blunt: 0.9 });
      line(g, [[X - v * 0.36, m + 4, 0.8], [X, m, 4], [X + v * 0.36, m + 4, 0.8]], ink); line(g, [[X - v * 0.2, m - 6, 0.8], [X - v * 0.22, lerp(m, e, 0.5), 5], [X - v * 0.12, e + 2, 1]], hi);
      if (i) line(g, [[(x + OVER[i - 1][0]) / 2, y + 28, 0.8], [(x + OVER[i - 1][0]) / 2, y + 12, 5], [(x + OVER[i - 1][0]) / 2, y - 6, 3]], ink);
    });
  }
  /* corrugated hose: her arms */
  const hose = (g, q, c = C.deep, root = 0) => tube(g, q, c, { w: [3, 8], ink: C.ink, root, inside: (k, u, N) => { F.stripes(k, u, N, { gap: 13, bow: 7, color: C.ink }); combed(k, u, N, 0.2, C.ink, 7); } });
  /* the glove that has hold of the page. x, y is on the page's edge. SEAT is where its cuff sits: x, y, turn */
  const SEAT = [-88, -74, 2.72];
  const FAT = [[-92, 66, 50], [-46, 80, 54], [2, 78, 53], [47, 62, 46]];
  function clutch(g, x, y, o) {
    const lift = o.lift || 0, press = o.press || 0, fill = o.fill || C.hot; if (lift > 0.985) return;
    const up = smooth(0, 1, lift);
    at(g, off(x, up), y - up * 230, -0.6 * up, HAND(), () => {
      const Q = FAT.map((f, i) => { const d = Math.max(o.drum(i), clamp(lift * 2.4 - (3 - i) * 0.16)); return { x: f[0], y: f[1] + press * 5, w: f[2], up: d * 15 }; });
      if (lift < 0.3) { for (const f of Q) dot(g, f.x + 14, f.y - 16, f.w * 0.56, 25 * (1 - lift * 3), C.ink, 0.12); g.fillStyle = C.ink; g.fillRect(-112, 24, 196, (Stage.view.side ? 14 : 32) * (1 - lift * 3)); }
      at(g, SEAT[0], SEAT[1], SEAT[2], 1.16, () => D.cuffs[fill].draw(g));
      Q.forEach((f, i) => {
        const X = f.x, v = f.w, u = f.up;
        tube(g, [[X + 3, -16, v * 0.9], [X, 18 - u, v * 1.06], [X - 1, f.y - v * 0.5 - u * 1.4, v * 0.96]], fill, { w: [3, 8], shade: 0.9, blunt: 1.02, ink: C.ink, inside: (c) => { c.fillStyle = C.ink; c.beginPath(); c.moveTo(X + v * 0.2, -20); c.quadraticCurveTo(X + v * 0.44, 10, X + v * 0.24, 30 - u); c.quadraticCurveTo(X + v * 0.12, 44 - u, X + v * 0.3, f.y); c.lineTo(X + v, f.y); c.lineTo(X + v, -20); c.fill(); } });
        dot(g, X - v * 0.18, f.y - v * 0.34 - u * 1.4, 4.4, 7.5, C.pale, 0.3);
        if (o.torn && i % 2) { const w = Math.sin((o.t || 0) * 1.4 + i) * 4; tube(g, [[X - 1, f.y - 27, v * 0.62], [X, f.y - 8, v * 0.56], [X + 1, f.y + 6 + w, v * 0.3]], C.accent, { w: [2.4, 5], ink: C.ink }); }
      });
      D.backs[fill].draw(g);
    });
  }
  function buildGloves() {
    seed(44000);
    D.palm = form('-38,6 -45,-22 -42,-50! -20,-66 14,-68 42,-54! 47,-24 38,6 14,16 -14,16', { w: [2, 5.5], shade: 0.8 });
    D.palmSh = blot('50,-60! 26,-50 28,-30 16,-10 22,20! 60,20!', { rough: 0.8 });
    D.hind = form('-38,6 -47,-24 -42,-54! -14,-68 20,-66 42,-50! 45,-22 38,6 14,16 -14,16', { w: [2, 5.5], shade: 0.8 }); D.lines = all(['-21,-60,.8 -17,-44,5.4 -11,-25,1', '-1,-64,.8 -1,-46,5.6 0,-25,1', '18,-61,.8 15,-45,5.4 11,-25,1'], brush);
    D.cuff = form('-34,0! 34,0! 46,44! -46,44!', { w: [2, 5], shade: 0.8 }); D.cuffSh = blot('16,-4! 20,20 26,50! 70,50! 60,-4!', { rough: 0.8 });
    D.cuffRim = form('-50,38 -30,44 0,46 30,44 50,38 55,48 50,58 26,64 0,66 -26,64 -50,58 -55,48', { w: [2.4, 6], shade: 1.2 });
    D.cuffHi = brush('-44,49,1 -30,54,6 -8,56,5 4,56,1');
    D.back = form('-132,-50 -118,-84 -78,-104 -28,-98 24,-80 66,-46 78,-6 66,22 46,24 28,10! 20,28 0,30 -20,14! -28,28 -48,28 -68,12! -78,24 -102,24 -122,4 -134,-20', { w: [4, 9], shade: 1, rough: 0.8 });
    D.backSh = blot('96,-60! 46,-38! 30,10! 24,14! 10,20 -10,18 -20,8! -34,22 -56,20 -68,6! -84,16 -104,14 -122,-6! -140,20! 0,60! 100,50!');
    D.backLn = all(['-94,-6,.8 -100,-34,6.5 -90,-58,1.4', '-46,0,.8 -48,-32,6.5 -38,-58,1.4', '4,2,.8 0,-26,6.5 6,-48,1.4'], brush);
    D.backHi = blot('-108,-72 -84,-92 -46,-90 -30,-82 -52,-78 -84,-74 -100,-60');
    const two = [C.hot, C.deep];
    D.cuffs = cel(D.sprites, two, (g, c) => { D.cuff.draw(g, c, C.ink); D.cuff.within(g, () => D.cuffSh.fill(g, C.ink)); D.cuffRim.draw(g, c, C.ink); D.cuffHi.fill(g, C.pale); }, [-66, -10, 66, 76]);
    [D.clasps, D.shy] = [NEAR, NEAR - 34].map((near) => cel(D.sprites, two, (g, c) => clasp(g, { fill: c, ink: C.ink, hi: C.pale }, near), [-66, -166, 84, 78]));
    D.palms = cel(D.sprites, two, (g, c) => { D.palm.draw(g, c, C.ink); D.palm.within(g, () => D.palmSh.fill(g, C.ink)); }, [-56, -80, 58, 30]);
    D.behind = cel(D.sprites, two, (g, c) => { D.hind.draw(g, c, C.ink); D.hind.within(g, () => D.palmSh.fill(g, C.ink)); }, [-56, -80, 58, 30]);
    D.backs = cel(D.sprites, two, (g, c) => { D.back.draw(g, c, C.ink); D.back.within(g, () => D.backSh.fill(g, C.ink)); D.backLn.fill(g, C.ink); D.backHi.fill(g, C.pale); }, [-150, -120, 96, 46]);
  }

  /* ================================================================ THE LAB, LARGER THAN THE SCHOOL
     A cellar without an end. Two rows of boilers run back into the dark, towards her, and what is in them is called Uh, Oh and No. There is no lamp: she is the lamp. Whatever is turned towards the flask has a green edge, and behind it there is light on the wall.
     Round two: it has gone up. Nothing down there burns as high as she does, so the light comes from the floor, the boilers have gone soft, and they run.
     SHADE: her colours, as they look far away from her */
  const SHADE = { dusk: '#1b1032', plum: '#37196b', moss: '#2f5a10', ember: '#3a1406', burn: '#93390a' }, EYE = -190, ROW = [[-338, 1.12, 'Uh', 92], [338, 1.12, 'Oh', 8], [-216, 0.76, 'No', 102], [226, 0.76, 'No', 102], [-140, 0.52], [150, 0.52], [-600, 1.04, 'Er', 68], [600, 1.04, 'Er', 68], [-476, 0.72, 'No', 102], [482, 0.72, 'No', 102], [-740, 0.72, 'No', 102], [744, 0.72, 'No', 102]];      // EYE: how high the eye of the painter is. ROW: where a boiler stands, how near it is, what is in it. The last six are only seen when somebody holds the picture to look at all of it
  const inWide = (v) => ROW.map(([x, k, ...o]) => [x + Math.sign(x) * (v.r > 330 ? 0 : v.side ? -128 : -66) * (k > 1 ? 1 : 0.5), k, ...o]);      // a narrow window gets them nearer to her
  const seen = (v, paint, g) => inWide(v).map((q, i) => [q, i]).filter(([q]) => q[0] + 100 * q[1] > -v.cx / v.s && q[0] - 100 * q[1] < (v.W - v.cx) / v.s).sort((a, b) => a[0][1] - b[0][1]).forEach(([q, i]) => paint(g, q, i));      // the far ones first
  function boiler(g, [x, k, name, no], i) {
    const d = x < 0 ? 1 : -1, near = k > 1, mid = k > 0.6; at(g, x, EYE, 0, k, () => {
      const P = (q, o) => brush(q.map(([a, b, w]) => `${a},${b},${w}`).join(' '), { rough: 0.9, step: 8, ...o });
      P([[0, -700, 40], [0, -300, 40], [0, -100, 42]]).fill(g, near ? SHADE.dusk : C.ink); P([[d * 17, -700, 2], [d * 16, -300, 4], [d * 17, -106, 3]], { dry: 0.2 }).fill(g, near ? C.deep : SHADE.plum); blot('-34,-132! 34,-132! 34,-108! -34,-108!', { rough: 1 }).fill(g, C.ink); P([[d * 30, -130, 3], [d * 31, -120, 5], [d * 30, -109, 3]]).fill(g, near ? C.deep : SHADE.plum);
      const f = form('-82,260! -84,-64! -76,-90 -42,-108 0,-112 42,-108 76,-90 84,-64! 82,260!', { w: [3, 6], rough: 1 }); f.draw(g, near ? SHADE.dusk : mid ? '#150d26' : '#120c1e', C.ink); f.within(g, () => {
        blot(`${d * 84},-100! ${d * 60},-96! ${d * 50},-60 ${d * 56},60 ${d * 50},260! ${d * 90},260!`, { rough: 2 }).fill(g, near ? SHADE.plum : mid ? '#25124a' : SHADE.dusk); feather(d > 0 ? `${d * 52},250 ${d * 56},60 ${d * 50},-60 ${d * 60},-96` : `${d * 60},-96 ${d * 50},-60 ${d * 56},60 ${d * 52},250`, { n: 30, len: [14, 54], w: 8, dir: d > 0 ? Math.PI + 0.12 : -0.12, flat: 1 }).fill(g, near ? SHADE.plum : mid ? '#25124a' : SHADE.dusk);
        if (mid) { blot(`${d * 90},-90! ${d * 74},-84! ${d * 70},-40 ${d * 73},80 ${d * 70},260! ${d * 90},260!`, { rough: 1.4 }).fill(g, near ? C.deep : SHADE.plum); feather(d > 0 ? '71,250 73,80 70,-40 74,-84' : '-74,-84 -70,-40 -73,80 -71,250', { n: 34, len: [6, 26], w: 7, dir: d > 0 ? Math.PI + 0.1 : -0.1, flat: 1 }).fill(g, near ? C.deep : SHADE.plum); }
        if (near) { P([[d * 79, -80, 2], [d * 79, 0, 7], [d * 79, 140, 5]], { dry: 0.2 }).fill(g, C.accent); feather(d > 0 ? '77,200 77,60 76,-70' : '-76,-70 -77,60 -77,200', { n: 26, len: [4, 15], w: 5, dir: d > 0 ? Math.PI + 0.1 : -0.1, flat: 1 }).fill(g, C.accent); P([[d * 20, -101, 1], [d * 52, -94, 5], [d * 74, -79, 2]], { dry: 0.2 }).fill(g, C.deep); }
        for (const y of [-58, 66, 190]) { P([[-90, y, 9], [0, y + 11, 11], [90, y, 9]]).fill(g, C.ink); P([[d * 8, y - 4 + 10, 0.8], [d * 46, y - 4 + 7, 2.6], [d * 80, y - 4, 3.4]]).fill(g, near ? C.deep : SHADE.plum); if (mid) for (let j = -3; j <= 3; j++) { const a = j * 24, b = y + 11 * (1 - (a / 90) ** 2); dot(g, a, b, 3, 3, j * d > 0 ? (near ? C.deep : SHADE.plum) : SHADE.dusk); } }
      });
      if (!name || !mid) return; at(g, d * -6, near ? -8 : 2, 0.03 * d, near ? 0.94 : 0.9, () => {      // what is in it, as it hangs on a wall at school
        form('-34,-37! 34,-38! 35,37! -34,38!', { w: [2.4, 6], rough: 0.9 }).draw(g, near ? C.pale : SHADE.plum, C.ink); const c = near ? C.ink : '#120c1e'; say(g, String(no), -22, -26, 13, 0, c); say(g, name, 0, 5, 42, 0, c); if (near) hatch('-34,10! -6,38! -34,38!', { a: -0.8, s: 4.6, w: 1.8, fray: 4 }).fill(g, c); for (const [a, b] of [[28, -30], [29, 30], [-28, 31]]) dot(g, a, b, 2, 2, c);
      });
    });
  }
  function paintSky(g, v) {
    seed(43000); g.fillStyle = C.ink; g.fillRect(-900, -900, 1800, 2400);
    // the light she gives: a wall, far behind her, and it does not get any further than this
    const R0 = 262, ring = (r, a0, a1, n, w = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n), q = r * (1 + 0.07 * F.hash(i * 5 + n)); return `${(-14 + Math.cos(a) * q).toFixed(1)},${(-160 + Math.sin(a) * q * 0.94).toFixed(1)}`; }).join(' ');
    blot(ring(R0, 0, TAU * 0.96, 24), { rough: 2, step: 8 }).fill(g, SHADE.dusk); feather(ring(R0 - 4, TAU, 0, 40), { n: 90, len: [20, 84], w: 12, flat: 1 }).fill(g, SHADE.dusk);
    blot(ring(214, 0, TAU * 0.96, 24), { rough: 2, step: 8 }).fill(g, SHADE.plum); feather(ring(211, TAU, 0, 40), { n: 84, len: [16, 52], w: 11, flat: 1 }).fill(g, SHADE.plum);
    const bricks = []; for (let r = 0, y = -460; y < 30; y += 31, r++) { bricks.push(brush(`-330,${y},1.6 -14,${y + 2},3.4 300,${y},1.6`, { rough: 1.6, step: 10 })); for (let x = -330 + (r % 2) * 32; x < 300; x += 64) bricks.push(brush(`${x},${y + 2},2.6 ${x + 1},${y + 29},2.2`, { rough: 1 })); } bricks.forEach((q) => q.fill(g, C.ink));
    seen(v, boiler, g);
  }
  /* round two. tongues: one row of fire, its feet at y */
  const tongues = (y, h, step, sd, o) => { const q = []; for (let i = 0, x = -560; x < 560; i++) { const a = Math.abs(F.hash(i * 7 + sd)), w = step * (0.7 + 0.6 * Math.abs(F.hash(i * 3 + sd))); q.push(`${x.toFixed(0)},${(y - h * 0.16 * a).toFixed(0)}!`, `${(x + w * 0.3).toFixed(0)},${(y - h * (0.3 + 0.25 * a)).toFixed(0)}`, `${(x + w * (0.62 + 0.3 * F.hash(i + sd))).toFixed(0)},${(y - h * (0.55 + 0.45 * a)).toFixed(0)}!`, `${(x + w * 0.74).toFixed(0)},${(y - h * 0.3).toFixed(0)}`); x += w; } return blot(q.join(' ') + ` 620,${y}! 620,80! -620,80! -620,${y}!`, { rough: 1, step: 8, ...o }); };
  function molten(g, [x, k, name, no], i) {
    const d = x < 0 ? 1 : -1, near = k > 1, mid = k > 0.6; at(g, x, near ? -96 : EYE + 20, 0, k, () => {
      const X = (q) => q.replace(/(-?[\d.]+),/g, (_, a) => `${(a * d).toFixed(1)},`), body = X(['-96,260! -88,120 -98,20 -84,-20 -92,-58 -70,-96! -52,-74 -22,-70 4,-46! 22,-60 46,-50 60,-16 52,20 74,70 70,140 92,260!', '-90,260! -86,60 -94,-30 -70,-58 -40,-50! -20,-22 10,-30 34,-84! 56,-66 70,-10 64,70 84,160 88,260!'][i % 2]);
      const f = form(body, { w: [2, 4], rough: 1.6, step: 6 }); f.draw(g, near ? C.ink : '#170a08', C.ink); f.within(g, () => {
        const c = near ? C.hot : SHADE.burn, lit = X(['110,-40! 54,-30 42,24 62,74 58,140 78,270! 120,270!', '110,-70! 58,-60 56,-6 50,74 70,164 74,270! 120,270!'][i % 2]); blot(lit, { rough: 1.6, step: 6 }).fill(g, near ? SHADE.burn : SHADE.ember); feather(X(['54,-30 42,24 62,74 58,140 78,262', '58,-60 56,-6 50,74 70,164 74,262'][i % 2]), { n: 26, len: [12, 42], w: 8, dir: d > 0 ? Math.PI + 0.3 : -0.3, flat: 1 }).fill(g, near ? SHADE.burn : SHADE.ember);
        if (mid) brush(X(['50,-30,1 56,18,5 72,74,3 70,140,6 86,240,3', '60,-50,1 66,10,5 60,74,3 80,160,6 86,240,3'][i % 2]), { rough: 1, dry: 0.15 }).fill(g, c);
        for (const y of [20, 130]) brush(X(`-100,${y - 14},8 -30,${y + 12},12 40,${y + 2},9 100,${y + 26},8`), { rough: 1.6 }).fill(g, C.ink);
      });
      // it runs, like a candle
      for (const [a, b, l, w] of [[-70, -40, 74, 13], [-36, -58, 46, 10], [4, -44, 96, 15], [42, -44, 40, 9]]) { const q = `${a * d},${b},${w} ${a * d + 1},${b + l * 0.6},${w * 0.72} ${a * d},${b + l},${w * 1.06}`; brush(q, { rough: 0.8 }).fill(g, near ? C.ink : '#170a08'); dot(g, a * d, b + l, w * 0.7, w * 0.82, near ? C.ink : '#170a08'); if (mid) brush(`${(a + w * 0.3 * d) * d},${b + 8},.8 ${a * d + w * 0.3 * d},${b + l * 0.6},2.4 ${a * d + w * 0.4 * d},${b + l},2.6`, { rough: 0.5 }).fill(g, near ? C.hot : SHADE.burn); }
      if (near) at(g, d * -14, -14, 0.5 * d, 0.94, () => { form('-34,-37! 34,-38! 35,37! -34,38!', { w: [2.4, 6], rough: 0.9 }).draw(g, C.pale, C.ink); say(g, String(no), -22, -26, 13, 0, C.ink); say(g, name, 0, 5, 42, 0, C.ink); hatch('-34,-6! 16,38! -34,38!', { a: -0.8, s: 4.6, w: 2, fray: 4 }).fill(g, C.ink); dot(g, 28, -30, 2, 2, C.ink); });
    });
  }
  function paintFire(g, v) {
    seed(43300); g.fillStyle = C.ink; g.fillRect(-900, -900, 1800, 2400);
    tongues(-60, 380, 120, 3, { rough: 2.2 }).fill(g, SHADE.ember); tongues(-60, 290, 96, 9, { rough: 1.6 }).fill(g, SHADE.burn); g.save(); g.translate(0, 46); tongues(-60, 290, 96, 9, { rough: 1.6 }).fill(g, SHADE.ember); g.translate(0, 62); tongues(-60, 290, 96, 9, { rough: 1.6 }).fill(g, C.ink); g.restore();      // an edge of fire, and inside it gets dark again
    seen(v, molten, g);
    // smoke, as black as she could make it
    for (const [x, y, z, a] of [[-372, -376, 1.5, 0.2], [-232, -386, 1.3, -0.3], [-70, -394, 1.5, 0.1], [110, -392, 1.3, 0.4], [256, -382, 1.5, -0.2], [392, -372, 1.5, 0.3]]) at(g, x, y, a, z, () => { blot('-70,34! -88,4 -66,-28 -36,-34! -14,-64 34,-58 48,-28! 82,-20 92,14 66,38! 20,54 -30,50', { rough: 1.4 }).fill(g, C.ink); brush('-64,36,1 -30,49,6 20,52,5 62,38,1', { rough: 1.2, dry: 0.2 }).fill(g, SHADE.burn); brush('-40,16,1 -12,28,4 20,24,1', { rough: 0.8 }).fill(g, SHADE.ember); }); g.fillStyle = C.ink; g.fillRect(-900, -1000, 1800, 1000 - 400);
    // pipes that have let go of the ceiling
    const wide = v.r > 330; for (const [x, y, a] of [[wide ? -262 : -206, -262, 0.3], [wide ? 300 : 240, -250, -0.24]]) at(g, x, y, a, 1, () => { brush('0,-500,26 0,-120,26 3,-16,25', { rough: 1 }).fill(g, C.ink); brush(`${a > 0 ? 9 : -9},-420,2 ${a > 0 ? 9 : -9},-140,4 ${a > 0 ? 10 : -7},-20,3`, { rough: 0.8, dry: 0.2 }).fill(g, C.hot); blot('-18,-34! 18,-36! 19,-18! -17,-16!', { rough: 1 }).fill(g, C.ink); brush(`${a > 0 ? 12 : -12},-34,3 ${a > 0 ? 13 : -12},-18,4`, { rough: 0.5 }).fill(g, C.hot); blot('-14,-16! 16,-18! 11,2! 4,-8! -3,6! -9,-6!', { rough: 1 }).fill(g, C.ink); });
  }
  function paintGround(g, v) { seed(43900); g.fillStyle = C.ink; g.fillRect(-900, 6, 1800, v.b + 20); }
  function buildWorld() {
    seed(43600); W = { sprites: [] };
    const bake = (draw, box, o) => { const s = F.sprite(draw, box, { still: true, ...o }); W.sprites.push(s); return s; };
    W.suds = {}; for (const [rim, ink] of [[C.accent, C.ink], [C.pale, C.ink], [C.accent, C.deep], [C.pale, C.deep]]) { const set = W.suds[rim + ink + C.pale] = []; for (let k = 3; k < 19; k++) { set[k] = F.sprite((g) => bubbled(g, 0, 0, k, rim, ink, C.pale), [-k - 4, -k - 4, k + 4, k + 4], { still: true, tight: true, zoom: 1.5 }); W.sprites.push(set[k]); } }
    W.foam = ['-60,34! -74,10 -58,-14 -34,-16! -26,-44 10,-52 30,-30! 58,-34 78,-10 68,14! 84,24 70,40!', '-56,38! -78,22 -64,-2 -40,-4! -40,-32 -8,-46 16,-30! 36,-46 66,-30 64,-4! 86,4 84,30 62,40!'].map((q) => { const f = form(q, { w: [3, 7], shade: 1.1 }), b = blot(q); return bake((g) => { f.draw(g, C.accent, C.ink); f.within(g, () => { g.translate(-7, -15); b.fill(g, C.pale); g.translate(7, 15); feather('-66,30 -30,24 0,32 36,22 72,30', { n: 15, len: [14, 40], w: 9, dir: -1.35, flat: 1 }).fill(g, C.accent); hatch('20,-6! 90,-20! 90,50! 0,50!', { a: -0.8, s: 7, w: 2.6, fray: 10 }).fill(g, C.ink); }); }, [-92, -66, 96, 56]); });
    W.dial = bake((g) => { seed(43620); brush('-60,8,13 -34,6,13 0,2,13', { rough: 0.8 }).fill(g, C.ink); brush('-60,5,9 -30,3,9 0,0,9', { rough: 0.8 }).fill(g, SHADE.plum); dot(g, 0, 0, 25, 25, C.ink); dot(g, 0, 0, 22, 22, C.hot); dot(g, 0, 0, 18, 18, C.ink); dot(g, 0, 0, 16, 16, C.pale); g.fillStyle = C.hot; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 16, 0.25, 0.95); g.closePath(); g.fill(); for (let i = 0; i < 7; i++) { const a = -2.1 + i * 0.7; line(g, [[Math.sin(a) * 16, -Math.cos(a) * 16, 2], [Math.sin(a) * 11.5, -Math.cos(a) * 11.5, 2]], C.ink); } }, [-64, -28, 28, 28]);
    W.blaze = [['-46,6! -62,-30 -46,-66 -56,-112! -28,-90 -20,-122 -30,-172! 8,-142 18,-104 12,-76! 32,-92 34,-122! 58,-84 62,-34 48,6! 0,22', [3.4, 7]], ['-32,4! -44,-26 -30,-52 -36,-82! -16,-62 -8,-88 -12,-122! 12,-94 14,-66 6,-46! 26,-58 28,-76! 42,-48 42,-20 32,4! 0,16', null], ['-16,4! -24,-16 -14,-34 -14,-50! 0,-38 6,-62! 16,-40 12,-26! 22,-32! 26,-14 18,4! 0,10', null]].map(([q, w]) => (w ? form(q, { w, shade: 1, rough: 0.8, step: 7 }) : blot(q, { rough: 0.7, step: 7 })));
    W.flames = blot(Array.from({ length: 41 }, (_, i) => `${-500 + i * 25},${i % 2 ? 0 : 46 + 34 * F.hash(i * 7)}!`).join(' ') + ' 500,1100! -500,1100!', { rough: 2, step: 9 });
    W.sud = [[-396, 18, 1.2, 0], [-300, 30, 0.9, 1], [-216, 24, 0.8, 0], [214, 26, 0.86, 1], [300, 20, 1, 0], [398, 26, 1.2, 1], [-130, 34, 0.7, 1], [138, 36, 0.66, 0]];
    L.sky = Stage.layer(paintSky); L.fire = Stage.layer(paintFire); L.ground = Stage.crisp(paintGround);
  }
  /* what is left of a boiler burns with the lid off */
  function blaze(g, x, y, z, flip, t) { const lick = (a, b, o) => { const k = clamp(-b / 90, 0, 1.6); o[0] = a + Math.sin(t * 7 + b * 0.05) * 7 * k + Math.sin(t * 11 + a * 0.1) * 2.4 * k; o[1] = b * (1 + 0.09 * Math.sin(t * 9 + a * 0.12)); }; at(g, x, y, 0, z * flip, () => { W.blaze[0].draw(g, SHADE.burn, C.ink, lick); W.blaze[1].fill(g, C.hot, lick); W.blaze[2].fill(g, C.pale, lick); }, z); }
  /* it has been pointing at the last line for a while */
  function gauge(g, t, s) { const v = Stage.view, x = v.r > 330 ? -236 : -204, j = s.calm ? 0 : 1; at(g, x, v.side ? -300 : -262, 0.1, 1, () => { W.dial.draw(g); const a = 2.02 + (0.05 * Math.sin(t * 31) + 0.07 * noise1(t * 6, 8)) * j; line(g, [[-Math.sin(a) * 5, Math.cos(a) * 5, 4.4], [Math.sin(a) * 15, -Math.cos(a) * 15, 1.6]], C.ink); dot(g, 0, 0, 3.4, 3.4, C.ink); }); }
  function world(g, t, s) {
    color = true; const e = s.enraged;
    if (L.fire.dirty && (e > 0 || s.hp < 0.7)) L.fire.paint();             // the explosion is painted in a quiet moment before it is needed
    if (e < 1) { lay(g, L.sky); gauge(g, t, s); }
    if (e >= 1) lay(g, L.fire);
    else if (e > 0.02) { const y = lerp(30, -460, smooth(0.02, 0.9, e)), lick = (x, v, o) => { o[0] = x + Math.sin(t * 9 + x * 0.05) * 7; o[1] = v + y + Math.sin(t * 13 + x * 0.11) * 9; }; g.save(); g.translate(0, -12); W.flames.fill(g, C.ink, lick); g.restore(); g.save(); W.flames.clip(g, lick); lay(g, L.fire); g.restore(); }
    if (e > 0.6) { const v = Stage.view, n = v.r > 330 ? 0 : v.side ? 136 : 84, up = smooth(0.6, 1, e); for (const [x, y, z, f, i] of [[-338, -186, 1, 1, 0], [338, -182, 1.06, -1, 1], [-232, -214, 0.62, -1, 2], [262, -206, 0.56, 1, 3]]) blaze(g, x + (x < 0 ? n : -n), y, z * up, f, s.calm ? 0 : t + i * 1.7); }
    // bubbles go up everywhere, always
    for (let i = 0; i < 6; i++) { const v = 0.1 + 0.05 * F.hash(i * 7), u = (t * v * (1 + e) + i * 0.137) % 1, r = (9 + 9 * Math.abs(F.hash(i * 3))) * (u < 0.94 ? smooth(0, 0.3, u) : 1.35), x = F.hash(i * 11) * 380 + Math.sin(t * 1.1 + i) * 12, y = 10 - u * 380; if (x + r * 1.6 < Stage.view.l - 9 || x - r * 1.6 > Stage.view.r + 9) continue; if (u > 0.965) { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + i; line(g, [[x + Math.cos(a) * r, y + Math.sin(a) * r, 3], [x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6, 0.6]], C.pale); } } else bubble(g, x, y, r, i % 3 ? C.accent : C.pale, e > 0.5 ? C.deep : C.ink, C.pale); }
    lay(g, L.ground);
  }

  /* ================================================================ DR. MELTDOWN
     Flask space: 0,0 is the middle of the bulb. Glass space is the same, turned with the flask (the neck is up).
     Face space: 0,0 is between her goggles. run() carries a face point into flask space: it is where all the melting happens. */
  const BULB = 176, GLASS = 162, TIP = 0.92, LIP = 318, SIT = -216;            // SIT: how far up the neck the duck sits
  /* the pour, in seconds since the attack mood began. pose, stream and splashes all read it */
  const ACID = { dur: 1.35, leaves: 0.36, lands: 0.45, step: 0.07, hold: 0.36 };
  /*  flask  x y (middle of the bulb) tip size, slosh tilts the liquid        face [x, y] in the flask, turn, fat [w, h]
      melt   0 a face .. 1 a suggestion      apart / slip  the goggles drift off sideways / down      top bot ang iris pupil flash screw  see lens()
      hair   height of the splash            level  how far the liquid has drained                   boil  how alarmed the bubbles are
      glove  wrist x y turn, fingers see glove(), back 1 we see the back of it, elbow       tap  it knocks on the glass            over  glove and neck come out over the page
      grab   0 we see the palm of the glove .. 1 the back of it, and it is closed round the neck: see clasp()
      own    how much of the idle rhythm (swirl, swell, pop) is left       puff  steam from the neck
 plug   0 the duck is the stopper .. 1 it has popped out             gift   0..1 it is outside, in the glove, being offered      flat  0..1 pressed against the glass from the inside, with prints */
  const CRADLE = { curl: [0.12, 0.14, 0.2, 0.3], spread: 0.6, thumb: -0.8, tuck: 0.3, lean: -0.1 }, FIST = { curl: [1, 1, 1, 1], spread: 0.1, thumb: 0.7, tuck: 0.5, lean: 0 }, STAR = { curl: [-0.05, 0, 0, 0.04], spread: 1.25, thumb: -1.2, tuck: -0.1, lean: 0 }, POKE = { curl: [0, 1, 1, 1], spread: 0.1, thumb: -0.95, tuck: 0.5, lean: 0 }, GRAB = { curl: [0.42, 0.44, 0.48, 0.52], spread: 0.2, thumb: -0.5, tuck: 0.9, lean: 0 };
  /* idle, now and then: there is a spot on the glass. it is on the inside. it is her */
  const wipes = (t, mt) => { const u = (t + 3) % 16.8; return mt > 1 ? pulse(u, 5, 5.5, 7.5, 8.1) * (1 - smooth(0.08, 0.3, D ? D.nerves : 0)) : 0; };
  const DOC = {
    idle: (mt, t) => { const b = wipes(t, mt), q = Math.sin(t * 9); return {
      x: -14, y: -160, tip: TIP, size: 1, slosh: 0, face: [7 * b, -24], turn: -0.04 + 0.06 * b, fat: [1.1, 1.06], melt: 0.18, apart: 0, slip: [0, 0], top: [0.12, lerp(0.36, 0.1, b)], bot: [0, 0.1], ang: 0.2, iris: 0.4, pupil: 0.5, flash: 0, screw: 0, cross: 0,
      mouth: { w: lerp(72, 40, b), l: lerp(-8, 2, b), r: lerp(-26, -4, b), top: 8, open: lerp(38, 14, b), skew: 0.1, tooth: 17, low: 0, grit: 0, lip: 8 }, tongue: 0.6 * (1 - b), hair: 1, level: 0, boil: 0.3, 
      glove: [lerp(222 + 3 * Math.sin(t * 1.25), 176 + 22 * q, b), lerp(-104 + 5 * Math.sin(t * 2.5 - 1.1), -126 + 9 * Math.cos(t * 9), b), lerp(-0.42 + 0.05 * Math.sin(t * 1.25 - 0.8), -0.62 + 0.14 * q, b)], fingers: F.mix({ ...CRADLE, curl: CRADLE.curl.map((v, i) => v + 0.16 * Math.max(0, Math.sin(t * 1.7 - i * 0.55))) }, { curl: [0.06, 0.02, 0.04, 0.1], spread: 0.3, thumb: -0.7, tuck: 0.2, lean: 0.1 * q }, b), back: 1, elbow: [264, lerp(-4, -24, b)], tap: 0, over: 0, grab: 0, lead: [0.8, lerp(-0.1, 0.05, b), b], grip: 0, sink: 0, own: 1 - 0.8 * b, puff: 0.3, plug: 0, gift: 0, flat: 0, wipe: b,
    }; },
    /* thumbs down, from somebody without thumbs */
    smug: (mt, t) => ({
      face: [-6, -30], turn: 0.12, melt: 0.1, top: [0.44, 0.5], bot: [0.12, 0.2], ang: -0.12, iris: 0.46, hair: 1.08, slosh: 0.06, own: 0.6,
      mouth: { w: 64, l: 2, r: -32, top: 12, open: 20, skew: 0.7, tooth: 30, grit: 0.6, lip: 9 }, tongue: 0,
      glove: [214, -150 + Math.sin(t * 5) * 6, -1.3 + Math.sin(t * 5) * 0.09], fingers: { curl: [1, 1, 1, 1], spread: 0.1, thumb: -1.5, tuck: -0.1, lean: 0 }, back: 0, elbow: [282, -30],
    }),
    /* knocks on herself for ideas, and loses her shape a little while she has one */
    think: (mt, t) => ({
      face: [-10, -14], turn: -0.12, melt: 0.55, slip: [2, 12], top: [0.1, 0.44], bot: [0, 0.16], ang: 0.05, iris: 0.42, lead: [0.35, -0.95, 0.9], hair: 0.72, boil: 0.7,
      mouth: { w: 30, l: 4, r: -4, top: 4, open: 13, skew: 0.8, tooth: 0, lip: 10 }, tongue: 0, tap: 1,
      glove: [181 + Math.max(0, Math.sin(t * 8)) * 6, -97 + Math.max(0, Math.sin(t * 8)) * 5, -0.86], fingers: POKE, elbow: [274, -22],
    }),
    rattled: (mt, t) => ({
      x: -14 + Math.sin(t * 34) * 2.5, tip: 0.86 + Math.sin(t * 29) * 0.02, face: [0, -34], turn: 0.05, fat: [0.98, 1.14], apart: 0.3, slip: [-10, 6], top: [0, 0], bot: [0, 0], ang: -0.2, iris: 0.2, hair: 1.28, boil: 1, melt: 0.3, own: 0.2,
      mouth: { w: 50, l: 12, r: 8, top: 4, open: 34 + Math.sin(t * 27) * 4, skew: 0, tooth: 12, low: 10, grit: 0.7, lip: 9 }, tongue: 0,
      glove: [222 + Math.sin(t * 37) * 3, -132, 0.1], fingers: STAR, back: 0, elbow: [258, -10], puff: 1,
    }),
    /* thrown against her own window, and held there by the rest of her. then she slides down it, squeaking */
    hurt: (mt, t, s) => { const f = docHit(mt, s), hold = 0.34 + 0.24 * f, w = 1 - smooth(hold, hold + 0.5, mt); return {
      x: -14 - 16 * f * w, tip: TIP - (0.1 + 0.18 * f) * w, slosh: -0.24 * w, face: [-8, lerp(26, -14 - 12 * f, w)], turn: -0.16 - 0.14 * f, fat: [lerp(1.22, 1.26 + 0.34 * f, w), lerp(0.98, 1.0 + 0.1 * f, w)], melt: lerp(0.7, 0.1, w), apart: 0.12 + 0.2 * f * w, slip: [-14 * f, 16 + 14 * f], top: [0, 0], bot: [0, 0], iris: 0.18, lead: [0.1, -0.1, 0.9], screw: 1, hair: 0.62, boil: 1, own: 0, flat: w > 0.02 ? 1 : 0,
      mouth: { w: 27 + 5 * f, l: 13, r: 17, top: -6 - 5 * f, open: 22 + 8 * f, skew: 0, tooth: 0, low: 0, grit: 0, lip: 15 + 7 * f }, tongue: 0,
      glove: [226, -156, 0.3], fingers: STAR, back: 0, elbow: [262, -20], grip: 1, puff: 1,
    }; },
    /* take the duck. please. he has had a full life */
    dread: (mt, t) => ({
      x: -34 + Math.sin(t * 34) * 1.6, tip: TIP - 0.08, face: [-16, -26], turn: -0.12, fat: [1, 1.12], apart: 0.16, slip: [-6, 4], top: [0, 0], bot: [0, 0], ang: -0.25, iris: 0.2, hair: 1.24, boil: 1, melt: 0.3, own: 0,
      mouth: { w: 40, l: 16, r: 12, top: 0, open: 20 + Math.sin(t * 27) * 2, skew: 0.1, tooth: 9, low: 8, grit: 1, lip: 8 }, tongue: 0,
      glove: track(mt, [[0.14, [204, -214, -0.72]], [0.3, [186 + Math.sin(t * 31) * 2, -62, -0.12]]]), fingers: { curl: [0.12, 0.2, 0.2, 0.12], spread: 1, thumb: -1, tuck: 0.4, lean: 0 }, back: 0, elbow: [262, 4], gift: track(mt, [[0.14, 0], [0.3, 1]]), grip: 1, puff: 1,
    }),
    /* a line right across the safety glass. she has gone very flat and very quiet, and she would like it noted: on ME */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.45], [0.3, 0.36]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9), a = smooth(0.12, 0.28, mt); return {
      x: -14 + 22 * j, y: -160 + 13 * j, tip: TIP + 0.12 * j, slosh: 0.34 * w - 0.02, face: [16 * j, -22 + 16 * j], turn: 0.2 * j - 0.04, fat: [1.04 + 0.12 * w, 1.1 - 0.12 * w], melt: 0.04, apart: -0.08, slip: [-6 * a, 7 * a], top: [0, 0], bot: [0, 0], iris: 0.26, cross: smooth(0.05, 0.16, mt), hair: lerp(0.94, 1.25, w), boil: 0, own: 0, puff: 0, 
      mouth: { w: 20 + 26 * w, l: 8, r: 9, top: 6, open: 6 + 16 * w, skew: -0.3 * a, tooth: 0, low: 0, grit: 0, lip: 13 }, tongue: 0,
      glove: [track(mt, [[0.1, 226], [0.3, 186]]), track(mt, [[0.1, -150], [0.3, -72]]), track(mt, [[0.1, 0.1], [0.3, -1.02]])], fingers: mt < 0.1 ? STAR : POKE, back: mt < 0.1 ? 0 : 1, elbow: [272, -24], grip: 1,
    }; },
    /* thumb over the neck, pressure rising: the face fills the flask and the goggles go white */
    windup: (mt, t) => {
      const k = smooth(0, 0.8, mt), j = Stage.calm ? 0 : k;
      return {
        x: -14 + Math.sin(t * 47) * 2.6 * j, y: -158 + Math.sin(t * 41) * 2 * j, tip: 0.98 + Math.sin(t * 38) * 0.018 * j, size: 1 + 0.03 * k, face: [0, -16], turn: 0.02, fat: [1.24, 1.12], melt: 0.06, top: [0.2, 0.2], bot: [0.1, 0.1], ang: 0.34, iris: 0.24, flash: 1, hair: 1.2, boil: 1, own: 0, puff: 0,
        mouth: { w: 74, l: -16, r: -20, top: 10, open: 38, skew: 0, tooth: 17, grit: 1, lip: 8 }, tongue: 0,
        glove: [210 + Math.sin(t * 43) * 2 * j, -224, -0.72], fingers: GRAB, grab: 1, elbow: [250, -62], grip: 1, plug: 1,
      };
    },
    /* over goes the flask. it leaves the lip at ACID.leaves */
    attack: (mt, t) => ({
      x: track(mt, [[0, -14], [0.24, 6], [0.38, -54, 1], [0.95, -50], [1.3, -14]]), y: track(mt, [[0, -158], [0.24, -150], [0.38, -196, 1], [0.95, -192], [1.3, -160]]), tip: track(mt, [[0, 0.98], [0.24, 0.5], [0.38, 2.5, 1], [0.95, 2.44], [1.3, TIP]]), size: 1, slosh: track(mt, [[0.2, 0], [0.38, 0.34, 1], [0.9, 0.2], [1.2, 0]]),
      face: track(mt, [[0, [0, -20]], [0.24, [-10, -34]], [0.38, [16, -4], 1], [1, [8, -16]]]), turn: track(mt, [[0, 0], [0.24, -0.16], [0.38, 0.24, 1], [1, 0.05]]), fat: [1.16, 1.12], melt: track(mt, [[0.24, 0], [0.38, 0.4, 1]]), top: [0, 0], bot: [0, 0.05], ang: 0.4, iris: 0.24, flash: track(mt, [[0.1, 1], [0.26, 0]]), hair: 1.25, boil: 1, own: 0, puff: 0,
      mouth: { w: 74, l: -10, r: -14, top: 4, open: track(mt, [[0, 40], [0.24, 48], [0.38, 74, 1], [1, 44]]), skew: 0, tooth: 19, low: 11, grit: 0, lip: 8 }, tongue: 1,
      glove: track(mt, [[0, [210, -224, -0.72]], [0.24, [186, -270, -0.9]], [0.38, [150, -70, -2.1], 1], [0.95, [152, -76, -2.1]], [1.3, [222, -104, -0.42]]]), fingers: mt < 1.05 ? GRAB : CRADLE, grab: mt < 1.05 ? 1 : 0, elbow: track(mt, [[0.2, [250, -62]], [0.38, [262, -168], 1], [0.95, [262, -166]], [1.3, [264, -4]]]), over: mt > 0.3 && mt < 1.05 ? 1 : 0, grip: 1, plug: mt < 1.05 ? 1 : 0,
    }),
    roar: (mt, t) => ({
      x: Math.sin(t * 44) * 3, y: -170 + Math.sin(t * 37) * 2, tip: 0.94 + Math.sin(t * 5) * 0.05, size: 1.05, face: [0, -34], turn: Math.sin(t * 3.4) * 0.07, fat: [1.14, 1.1], melt: 0.12, top: [0, 0], bot: [0, 0], ang: 0.36, iris: 0.2, hair: 1.3 + Math.sin(t * 19) * 0.06, boil: 1, own: 0, puff: 1,
      mouth: { w: 76, l: -14, r: -18, top: -6, open: 92 + Math.sin(t * 21) * 5, skew: 0, tooth: 22, low: 13, grit: 0, lip: 8 }, tongue: 1.1,
      glove: [222 + Math.sin(t * 29) * 2, -196, 0.06], fingers: { curl: [0.34, 0.3, 0.32, 0.4], spread: 1, thumb: -1, tuck: 0.8, lean: 0 }, back: 0, elbow: [262, -50], grip: 1, plug: 1,
    }),
    /* somebody left the tap open. the eyebrows stay where they are */
    dying: (mt, t) => {
      const k = smooth(0.12, 1.3, mt), late = smooth(0.95, 2, mt), o = smooth(0, 0.14, mt) * (1 - smooth(0.3, 0.6, mt));
      return {
        x: -14, tip: TIP - 0.1 * k, face: [0, -24 + 126 * k], turn: -0.04 + 0.22 * k, fat: [1.08 + 0.34 * k, 1.1 - 0.56 * k], melt: 0.3 + 0.7 * k, apart: 0.12 * k, slip: [20 * k, 2 * k], top: [0.34 * k, 0.4 * k], bot: [0, 0.1], ang: -0.45, iris: 0.24 + 0.14 * k, lead: [0.05, -1, 0.9], hair: 1.1 - 0.9 * k, level: 88 * late, boil: 0.2, own: 0, puff: 0,
        mouth: { w: 44, l: 14, r: 12, top: -6 * o, open: 24 + 26 * o + Math.sin(t * 5) * 3, skew: 0, tooth: 8, grit: 0, lip: 8 }, tongue: 0.5,
        glove: [222, -160 + 130 * late, 0.2 + Math.sin(mt * 9) * 0.34 * (1 - late) + 0.9 * late], fingers: { curl: [0.24, 0.3, 0.36, 0.42], spread: 0.6, thumb: -0.6, tuck: 0.3, lean: 0 }, back: 0, elbow: [260, -14 + 40 * late], grip: 0,
      };
    },
  };
  const DOC_PART = { x: 'vessel', y: 'vessel', tip: 'vessel', size: 'vessel', slosh: 'jelly', face: 'head', turn: 'head', fat: 'jelly', melt: 'soft', apart: 'jelly', slip: 'jelly', top: 'eyes', bot: 'eyes', ang: 'eyes', iris: 'eyes', pupil: 'eyes', lead: 'eyes', cross: 'eyes', flash: 'soft', screw: 'cut', mouth: 'face', tongue: 'soft', hair: 'loose', level: 'soft', boil: 'soft', 
    glove: 'hand', fingers: 'fingers', back: 'soft', elbow: 'elbow', tap: 'cut', over: 'cut', grip: 'soft', sink: 'soft', own: 'soft', grab: 'soft', puff: 'soft', plug: 'hand', gift: 'soft', flat: 'cut', wipe: 'soft' };
  const DOC_TEMPO = { hurt: [3.2, 0, 1.5], crossed: [4, 0, 1.5], dread: [1.7, 0.4, 1.2], attack: [2.6, 0, 1.4], rattled: [1.7, 0.3, 1], windup: [0.95, 1.2, 1.1], dying: [1.7, 0, 1.2], roar: [1.6, 0.8, 1], idle: [0.85, 0.5, 1.1] };
  const RUBBER = { fill: C.hot, ink: C.ink, hi: C.pale }, BROW = [[-50, -92], [53, -98]];            // BROW: the middle of each eyebrow

  function buildDoctor() {
    seed(45000); D = { pose: mover(DOC.idle(0, 0), DOC, DOC_PART, DOC_TEMPO), look: F.gaze(300), nerve: late(7, 1), nerves: 0, bead: 0, whole: false, seen: 0, blew: -9, bang: null, sprites: [] }; buildGloves(); seed(45100);
    const ring = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return `${(Math.sin(a) * r).toFixed(1)},${(-Math.cos(a) * r).toFixed(1)}`; }).join(' ');
    D.glass = form(`-54,-300! -64,-304 -66,-316 -56,-320! 56,-320! 66,-316 64,-304 54,-300! 53,-204 58,-178! ${ring(BULB, 0.4, TAU - 0.4, 26)} -58,-178! -53,-204`, { w: [6, 11], shade: 0.75 - TIP, rough: 0.4, step: 6 });
    D.hollow = blot(`-43,-330! 43,-330! 43,-200 52,-164! ${ring(BULB - 10, 0.38, TAU - 0.38, 26)} -52,-164! -43,-200`, { rough: 0.4, step: 6 });
    D.glow = blot('-190,-20! -150,-34 -120,-10 -60,-40 0,-20 60,-44 120,-16 150,-40 190,-24! 190,190! -190,190!', { rough: 1.6, step: 8 }); D.glowFe = feather('-170,-26 -120,-12 -60,-38 0,-20 60,-42 120,-16 168,-34', { n: 30, len: [18, 62], w: 10, dir: -1.57, flat: 1 });        // she is the lamp
    // light on the glass, fixed to the room and not to the flask
    D.shine = brush([[-1.78, 1], [-1.5, 9], [-1.15, 11], [-0.84, 1]].map(([a, w]) => `${(Math.sin(a) * 151).toFixed(1)},${(-Math.cos(a) * 151).toFixed(1)},${w}`).join(' '));
    // her: one mass of liquid that remembers having been a woman. the hair is a splash that never came down
    D.hair = form(`-96,34! ${[-1.78, -1.3, -0.84, -0.36, 0.3, 0.8, 1.26, 1.74].map((a, i, all) => { const P = (b, r) => `${(Math.sin(b) * r).toFixed(1)},${(-Math.cos(b) * r - 4).toFixed(1)}`, d = a < 0 ? -1 : 1, R = [130, 134, 128, 118, 118, 128, 134, 130][i], up = all[i + 1], q = [`${P(a - d * 0.21, 92)}`, `${P(a - d * 0.05, R - 16)}`, `${P(a + d * 0.2, R)}!`, `${P(a + d * 0.12, 98)}`]; return `${(d < 0 ? q.reverse() : q).join(' ')}${up === undefined ? '' : ` ${P((a + up) / 2 + (i === 3 ? 0 : d * 0.02), 76)}!`}`; }).join(' ')} 100,36! 0,60`, { w: [3, 9], step: 6 });       // eight crests, four to each side, and all of them fit under the glass
    D.hairSh = blot('-110,50! -112,4! -92,-46! -54,-76! 0,-84! 54,-76! 92,-46! 112,4! 110,50!');        // what her head throws on it
    D.hairFe = sparse(merge(...[[-1.5, 1], [-1.02, 1], [-0.56, 1], [0.56, 1], [1.05, 1], [1.5, 1]].map(([a]) => { const P = (r, b = 0) => `${(Math.sin(a + b) * r).toFixed(1)},${(-Math.cos(a + b) * r - 4).toFixed(1)}`; return bristles(`${P(78)},5 ${P(100, 0.03)},11 ${P(124, 0.09)},3`, { n: 4, w: 2.2 }); })));
    D.face = form('-84,-52 -102,-30 -108,-4 -98,24! -112,44 -114,70 -104,88 -96,68! -84,92 -64,112 -60,140 -48,118! -28,134 -2,140 14,162 28,136! 54,126 80,102 92,122 100,92! 104,62 96,30! 110,0 104,-34 84,-56 46,-78 0,-84 -46,-76', { w: [3, 8], rough: 0.8, step: 6 });
    D.faceSh = blot('96,-120! 80,-84! 100,-40! 106,4! 86,28! 94,58! 72,96! 34,122! 34,180! 160,170! 160,-110!', { step: 7 });
    D.faceFe = sparse(feather('98,-34 103,4 86,28 91,58 71,96 40,124', { n: 24, len: [7, 24], w: 6.4, dir: Math.PI + 0.25, flat: 1 }), 2); D.cheekFe = [feather('-112,30 -92,44 -74,64 -69,86', { n: 7, len: [4, 11], w: 4.6, dir: -0.5, flat: 1 }), feather('-72,-66 -36,-74 0,-54 36,-74 84,-56', { n: 18, len: [5, 17], w: 5, dir: 1.5, flat: 1 })].map((q) => sparse(q, 2));       // combed into the light
    D.hollows = merge(blot('-116,26! -92,44 -74,64 -68,92! -88,74 -116,62!'), blot('-74,-64! -34,-76! 0,-52! 36,-76! 88,-54! 70,-94 0,-104!'));        // under the cheekbone, and where the hair meets in a point
    D.nose = form('-6,26! -10,36 -22,46 -20,58 -8,58 0,66 10,58 20,58 22,46 10,36 6,26!', { w: [2, 4.6], shade: 0.6 }); D.noseTop = blot('-10,12! 10,12! 7,30! -7,30!'); D.noseSh = blot('5,28! 9,42 13,49 7,60 0,70! 40,70! 26,30!'); D.nostril = all(['-15,56,.8 -9,51,3.6 -4,56,.8', '6,56,.8 11,51,3.6 17,56,.8'], brush);
    // safety goggles, evening wear
    D.frame = [1, -1].map((d) => form([[46, 0], [44, 18], [32, 36], [10, 46], [-14, 44], [-34, 32], [-45, 12], [-48, -10], [-62, -30], [-84, -50, 1], [-50, -47], [-26, -42], [0, -47], [24, -41], [40, -24]].map(([x, y, c]) => `${x * d},${y}${c ? '!' : ''}`).join(' '), { w: [3, 7], shade: 0.8, rough: 0.6 }));
    D.frameSh = [1, -1].map((d) => blot(`${44 * d},-10! ${40 * d},20 ${20 * d},40 ${-10 * d},46 ${-36 * d},34! ${-30 * d},52! ${50 * d},52! ${60 * d},-10!`, { rough: 0.5 })); D.frameHi = [1, -1].map((d) => brush(`${-70 * d},-42,1 ${-48 * d},-34,4.5 ${-40 * d},-20,1`, { rough: 0.3 }));
    // her eyebrows are not on her. they are on the glass, in marker
    D.brows = [form('-92,-88! -80,-104 -52,-110 -24,-94 -8,-74! -10,-68 -30,-80 -54,-92 -74,-90!', { w: [2.6, 2.6], rough: 1 }), form('8,-76! 24,-98 52,-118 82,-114 98,-98! 80,-100 56,-101 32,-84 12,-68!', { w: [2.6, 2.6], rough: 1 })];

    // phase two: what is left of the flask sits on her like a bonnet. same place as the whole one, cut in upright space
    const turn = (x, y) => `${(x * Math.cos(TIP) - y * Math.sin(TIP)).toFixed(1)},${(x * Math.sin(TIP) + y * Math.cos(TIP)).toFixed(1)}`;
    const jag = [[158, 40], [138, -26], [112, 8], [92, -62], [66, -40], [44, -84], [16, -52], [-8, -92], [-36, -56], [-64, -88], [-90, -34], [-114, -58], [-138, 22], [-158, -8]], edge = (dy, k = 1) => jag.map(([x, y]) => `${x * k},${y + dy}!`), neck = (w, h) => [turn(-w, -330), turn(w, -330), turn(w, h)];
    D.shell = form(`${turn(-54, -300)}! ${turn(-66, -316)} ${turn(66, -316)} ${turn(54, -300)}! ${turn(53, -204)} ${turn(58, -178)}! ${ring(BULB, 0.4 + TIP, 1.8, 6)}! ${edge(0).join(' ')} ${ring(BULB, -1.52, TIP - 0.4, 14)}! ${turn(-58, -178)}! ${turn(-53, -204)}`, { w: [5, 10], shade: 0.75, rough: 0.5, step: 6 });
    D.shellIn = blot(`${neck(43, -200).join('! ')}! ${turn(52, -164)}! ${ring(BULB - 11, 0.4 + TIP, 1.7, 6)}! ${edge(-13, 0.95).join(' ')} ${ring(BULB - 11, -1.44, TIP - 0.4, 14)}! ${turn(-52, -164)}! ${turn(-43, -200)}`, { rough: 0.4, step: 6 });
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
    const pic = (draw, box, zoom) => cel(D.sprites, [0], draw, box, zoom)[0]; D.duck = pic(rubber, [-44, -60, 58, 40], 2);
    D.flask = pic((g) => { D.glass.draw(g, C.pale, C.ink); D.hollow.fill(g, C.ink); }, [-196, -340, 196, 196]); D.half = pic((g) => { D.shell.draw(g, C.pale, C.ink); D.shellIn.fill(g, C.ink); }, [-300, -300, 300, 300]);
    D.rims = [0, 1].map((i) => pic((g) => { D.frame[i].draw(g, C.hot, C.ink); D.frame[i].within(g, () => D.frameSh[i].fill(g, C.ink)); D.frameHi[i].fill(g, C.pale); }, [-100, -64, 100, 62])); D.browed = [0, 1].map((i) => pic((g) => D.brows[i].draw(g, C.ink, C.pale), i ? [0, -128, 108, -58] : [-104, -120, 2, -58]));
  }
  /* the pose, and what is loaded on the page: she looks at it, the grin sets, and in the end she holds on to her own neck, the only thing up there with a grip */
  function doctor(s, t) {
    const m = s.mood; if (t !== D.clock) { D.clock = t; D.nerves = D.nerve(t, m === 'idle' || m === 'smug' || m === 'think' ? s.load || 0 : 0); D.bead = smooth(0.34, 0.62, D.nerves); }
    const p = pulled(D.pose(s, t), ['glove', 'elbow'], 0.5), n = D.nerves; if (n < 0.02) return p.grab > 0.5 ? onNeck(p) : p;
    const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.55) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.56 + 0.2 * b, 0.68 + 0.2 * b), c * 0.92), q = p.mouth, j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.6;
    return onNeck({ ...p, x: p.x - 12 * c, y: p.y - 4 * c, tip: p.tip - 0.15 * c, slosh: p.slosh - 0.12 * c, face: [p.face[0] - 12 * c, p.face[1] - 6 * c + 5 * peek * (1 - c)], turn: lerp(p.turn, -0.13, c), fat: [lerp(p.fat[0], 0.98, c), lerp(p.fat[1], 1.12, c)], lead: F.mix(p.lead, [0.05, 1, 1], peek), iris: p.iris * (1 - 0.45 * Math.max(b * 0.6, c)), top: p.top.map((v) => v * (1 - b)), bot: p.bot.map((v) => v * (1 - b)), own: p.own * (1 - 0.7 * b) * (1 - c), boil: Math.max(p.boil, c), hair: lerp(p.hair, 1.22, c), tap: b > 0.3 ? 0 : p.tap, grip: Math.max(p.grip, c), wipe: p.wipe * (1 - b),
      mouth: { ...q, w: lerp(q.w, 56, b), l: lerp(q.l, -4 + 12 * c, b), r: lerp(q.r, -6 + 14 * c, b), top: lerp(q.top, 6, b), open: lerp(q.open, 25 + j, b), skew: q.skew * (1 - b), tooth: lerp(q.tooth, 13, b), grit: Math.max(q.grit, b) }, tongue: p.tongue * (1 - b),
      glove: F.mix(p.glove, [178 + j, -212, -0.72], c), fingers: F.mix(p.fingers, GRAB, c), grab: Math.max(p.grab, c), elbow: F.mix(p.elbow, [240, -58], c) });
  }
  /* a glove that has hold of the neck stays on it, on whichever side it came from. If the duck is still in there it keeps lower and further out, so that one sees him, and more of the thumb (D.shy). GRIP: how far the wrist is from the middle of it */
  const GRIP = 84;
  function onNeck(p) {
    const c = Math.cos(p.tip), d = Math.sin(p.tip), x = p.glove[0] - p.x, y = p.glove[1] - p.y, off = x * c + y * d, side = off < 0 ? -1 : 1, k = smooth(0.5, 0.9, p.grab) * smooth(30, 60, Math.abs(off)), z = p.size, up = lerp(152, 210, p.plug) * z, out = lerp(118, GRIP, p.plug) * z, a = Math.atan2(-side * c, side * d); if (k <= 0) return p;
    return { ...p, glove: [lerp(p.glove[0], p.x + d * up + side * c * out, k), lerp(p.glove[1], p.y - c * up + side * d * out, k), lerp(p.glove[2], a, k)] };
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
    const k = { lean, swell, broke, e, see: D.look(s, t, f.x, f.y - 30), eyes: [] };
    g.save(); hoses(g, t, s, p, f, e);
    at(g, f.x, f.y, f.a, f.size, () => {
      if (!broke) {
        D.flask.draw(g);
        g.save(); D.hollow.clip(g); g.rotate(-f.a); inside(g, t, s, p, f, k); g.restore();
      } else at(g, 0, 0, -TIP, 1, () => D.half.draw(g));
      if (!broke && p.gift < 0.04 && p.plug < 0.98) at(g, 0, SIT - 260 * p.plug * p.plug, stuck(t, p), 1.06, () => D.duck.draw(g));
    });
    if (broke) at(g, f.x, f.y, 0, f.size, () => inside(g, t, s, p, f, k));
    if (e > 0.12 && !broke) at(g, f.x, f.y, f.a - TIP, f.size, () => { g.save(); g.translate(1.6, 2); D.cracks.fill(g, C.ink); g.restore(); D.cracks.fill(g, C.pale); });
    // brows, in marker, on the outside of the glass
    if (broke) at(g, f.x, f.y, f.a - TIP, f.size, () => D.brim.draw(g, C.pale, C.ink)); if (broke && k.pop && Math.abs(f.a - TIP) > 0.6) at(g, f.x, f.y, 0, f.size, k.pop);        // tipped over, what is left of the rim would run across her eye. so it pops out over it
    const slant = f.a - TIP, ci = Math.cos(slant), si = Math.sin(slant), own = smooth(0.24, 0.42, Math.abs(slant)), ct = Math.cos(p.turn), st = Math.sin(p.turn);        // but when the flask goes over, each of them stays above its own eye
    at(g, f.x, f.y, 0, f.size, () => [0, 1].forEach((i) => {
      const [bx, by] = BROW[i], [ex, ey] = k.eyes[i], up = 84, out = i ? 6 : -8;
      at(g, lerp(bx * ci - by * si, ex + ct * out + st * up, own), lerp(bx * si + by * ci, ey + st * out - ct * up, own) - (broke ? 27 : 0), lerp(slant, p.turn + (i ? -0.1 : 0.06), own), 1, () => { g.translate(-bx, -by); D.browed[i].draw(g); });
    }));
    if (D.bead > 0.02) { const u = (t * 0.33) % 1, z = smooth(0, 0.2, u) * D.bead * (1 - smooth(0.92, 1, u)), v = smooth(0.4, 1, u); F.drop(g, f.x - 104 - 20 * Math.sin(v * 3.1), f.y - 84 + 10 * smooth(0.1, 0.4, u) + 140 * v, 14 * z + 0.01, Math.PI / 2, C.pale, C.ink); }      // on the glass, but it is hers
    smash(g, t, f, broke);
    steam(g, t, p, f);
    if (p.over < 0.5) arm(g, t, p, e, f);
    g.restore();
    if (!broke) for (const [x, y, z, i] of W.sud) at(g, x + Math.sin(t * 0.5 + x) * 5, y + Math.sin(t * 0.9 + x) * 3, 0, z, () => W.foam[i].draw(g));
  }
  const DUCK_EYES = [[1, -43, 9], [19, -41, 9.6]];                    // he knows
  const stuck = (t, p) => -0.3 + 0.05 * Math.sin(t * 1.9) + (Stage.calm ? 0 : noise1(t * 24, 5) * 0.09 * p.boil);           // how the stopper sits in the neck: whole, and as wide as the glass is inside
  /* two arms of one hose each. they come out of the back of the flask, where the shoulders would be, and one can follow both of them to a glove */
  const wrist = (p, e) => { const lift = 104 * smooth(0.62, 0.78, e) * p.own; return { x: p.glove[0] + lift * 0.04 - F.within(p.glove[0] + lift * 0.04, 60) * (1 - clamp(p.over)), y: p.glove[1] - lift, a: p.glove[2] + 0.3 * lift / 104, up: lift }; };
  const slip = (s) => (Stage.view.side && s.mood === 'dying' ? track(s.moodT, [[0.12, 0], [0.24, -46], [0.52, 240]]) : 0);        // the last picture of a wide glass shows her without the glove on the edge: so it lets go, up, and slips down behind it, and the hose with it
  const HAND = () => (Stage.view.side ? (slim() ? 0.5 : 0.62) : 0.84), off = (x, up) => { const v = Stage.view; return x - up * (v.side ? Math.max(210, x - v.l + 130) : 210); };          // how large the resting glove is (across smaller and a little behind your heart, or it would lie on her grin), and where it goes when it lets go: across it leaves through the edge of the window, which is further away
  function hoses(g, t, s, p, f, e) {
    const c = e > 0.65 ? C.hot : C.deep, w = wrist(p, e), q = beside(96, -8, 56), up = smooth(0, 1, s.lift || 0), sway = Math.sin(t * 2.5 - 0.9) * 4 * p.own, k = HAND(), z = k / 0.84;
    const cx = off(q.x, up) + SEAT[0] * k, cy = q.y + slip(s) - up * 230 + SEAT[1] * k, b = SEAT[2] - 0.6 * up, ox = cx - Math.sin(b) * 56, oy = cy + Math.cos(b) * 56;
    const under = e > 0.55 && s.mood === 'dying' ? 1.6 * Math.max(0, p.face[1] + 24) : 0, root = f.y + 20 + under;        // they sink with her, or one could see that nobody is on the other end
    hose(g, [[f.x - 40, root, 66], [lerp(f.x - 40, ox, 0.62) + 6, Math.min(oy, root) - 34 + sway, 70 * z], [ox + (cx - ox) * 0.1, oy + (cy - oy) * 0.1, 66 * z], [cx, cy, 60 * z]], c);
    const ex = p.elbow[0] + 6, ey = p.elbow[1] - w.up * 0.55 + sway, out = Math.max(Stage.view.side ? clamp(p.over) : 0, smooth(80, 150, -p.elbow[1])), sx = lerp(f.x + 74, ex - 24, out), sy = lerp(f.y + 112 + under, 90, out);      // one sees the elbow of an arm that reaches over: then the other half of it comes up beside it, or it would be a stump
    hose(g, [[sx, sy, 80], [lerp(sx, ex, 0.5), lerp(sy, ey, 0.5) + 14, 82], [ex, ey, 80]], c); const hx = w.x - Math.sin(w.a) * 42, hy = w.y + Math.cos(w.a) * 42; hose(g, [[ex, ey, 80], [hx, hy, 70]], c, 26);        // in two pieces: a hose that is bent too far gets its rings in a knot
    // and round the outside of the elbow the rings go like a fan, from the one piece to the other
    const u1 = Math.atan2(sy - ey, sx - ex), u2 = Math.atan2(hy - ey, hx - ex), gap = Math.atan2(Math.sin(u2 - u1), Math.cos(u2 - u1)), mid = u1 + gap / 2 + Math.PI, half = (Math.PI - Math.abs(gap)) / 2, n = Math.max(1, Math.round(half / 0.34));
    g.save(); g.beginPath(); g.arc(ex, ey, 39, 0, TAU); g.clip(); for (let i = -n; i <= n; i++) { const b = mid + half * i / n, r = half * 39 / n * 0.5; line(g, [[ex + Math.cos(b) * 6, ey + Math.sin(b) * 6, 1], [ex + Math.cos(b) * 42, ey + Math.sin(b) * 42, r]], C.ink); } g.restore();
  }
  function arm(g, t, p, e, f) {
    const c = e > 0.65 ? { fill: C.deep, ink: C.ink, hi: C.pale } : RUBBER, { x, y, a, up } = wrist(p, e);
    const k = p.gift, shut = smooth(0.9, 0.985, k), turn = clamp(p.grab) * 2 - 1, side = clamp(p.back) * (1 - up / 104) * 2 - 1;        // it turns over while it flies. a hand seen from the side is still half as wide. On her own face it shows its back; once the glass is gone it waves beside her, and that is the palm again
    if (turn > 0) at(g, x, y, a, 0.45 + 0.55 * turn, () => (p.plug < 0.5 ? D.shy : D.clasps)[c.fill].draw(g), 1); else at(g, x, y, a, 0.45 + 0.55 * Math.min(-turn, Math.abs(side)), () => glove(g, p.fingers, c, { thumb: !shut, back: side > 0 }), 1);
    // out of the neck he comes. once the flask is broken she fishes him out of the pool
    const deep = e > 0.55; if (k >= 0.04) at(g, deep ? x - 14 : lerp(f.x - Math.sin(f.a) * SIT * f.size, x - 14, k), deep ? lerp(90, y - 98, k) : lerp(f.y + Math.cos(f.a) * SIT * f.size, y - 98, k), lerp(deep ? 0 : f.a + stuck(t, p), a + Math.sin(t * 29) * 0.03, k), deep ? -1.95 : lerp(1.06, -1.95, k), () => { D.duck.draw(g); for (const [ex, ey, r] of DUCK_EYES) { dot(g, ex, ey, r + 2, r + 2.4, C.ink); dot(g, ex, ey, r, r + 0.4, C.pale); dot(g, ex + 2.5 + Math.sin(t * 33) * 0.6, ey + 3, 2.2, 2.4, C.ink); } }, deep ? 1.95 : lerp(1.06, 1.95, k));
    if (shut) at(g, x, y, a, 1, () => hug(g, c, p.fingers, shut));        // not before he is there: a thumb that lies on him must also be where the hand is
    if (p.tap > 0.5 && Math.sin(t * 8) < -0.2) at(g, x, y, a, 1, () => { const q = tipOf(p.fingers, 0, side > 0 ? -1 : 1); for (let i = 0; i < 5; i++) { const b = q.a + (i - 2) * 0.5, c = Math.sin(b), d = -Math.cos(b); line(g, [[q.x + c * 21, q.y + d * 21, 1], [q.x + c * 28, q.y + d * 28, 4.5], [q.x + c * 42, q.y + d * 42, 0.6]], C.pale); } });        // it has knocked: the lines stand round the tip of that finger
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
    if (!broke) { D.glow.fill(g, SHADE.moss); D.glowFe.fill(g, SHADE.moss); }
    const c = Math.cos(p.turn), d = Math.sin(p.turn), fat = [p.fat[0] * (1 + k.swell * 0.07 + lean * 0.2) * (broke ? 1.06 : 1), p.fat[1] * (1 + k.swell * 0.09 + lean * 0.12) * (broke ? 0.98 : 1)], melt = p.melt + (broke ? 0.3 : 0) - lean * 0.1, fx = p.face[0] - Math.sin(t * 2.5 - 0.6) * 5 * p.own * still, fy = p.face[1] - k.swell * 7 + (broke ? 22 : 0), R0 = broke ? 170 : GLASS - 20;
    const run = (x, y, o) => {
      const low = smooth(-10, 130, y), drip = 0.5 + 0.5 * Math.sin(x * 0.088 + 1) * Math.sin(x * 0.043 + 4);
      const X = x * fat[0] + Math.sin(t * 1.9 + y * 0.03) * 3 * still, Y = y * fat[1] + melt * low * (20 + 80 * drip) + Math.sin(t * 2.3 + x * 0.035) * 2 * still;
      const u = X * c - Y * d + fx, v = X * d + Y * c + fy, r = Math.hypot(u, v), z = r > R0 ? (R0 + 20 * (1 - Math.exp((R0 - r) / 20))) / r : 1; o[0] = u * z; o[1] = v * z;
    };
    const high = p.hair * (1 + k.swell * 0.08), hair = (x, y, o) => run(x, y < -50 ? -50 + (y + 50) * high + Math.sin(t * 3.1 + x * 0.06) * 6 * clamp((-50 - y) / 60) * still : y, o);
    const n = Math.round(4 + p.boil * 9); if (still > 0.5) for (let i = 0; i < n; i++) { const u = (t * (0.4 + p.boil * 0.5) * (1 + 0.3 * F.hash(i * 5)) + i * 0.31) % 1, x = F.hash(i * 13) * 140 + Math.sin(t * 3 + i) * 5; bubble(g, x, 100 - u * 190, (3.4 + 5 * Math.abs(F.hash(i * 3))) * Math.min(1, u * 5) * (1 - smooth(0.8, 0.97, u)), C.accent, C.ink, C.pale); }
    if (broke) { g.save(); g.rotate(f.a - TIP); D.shellIn.clip(g); g.rotate(TIP - f.a); }
    D.hair.draw(g, C.deep, C.ink, hair); D.hair.within(g, () => { D.hairSh.fill(g, C.ink, hair); D.hairFe.fill(g, C.ink, hair); }, hair); if (broke) g.restore();
    // the pool she stands in, and is
    const wide = broke ? (s.wide ? 960 : 480) : 180, Y = 92 + p.level + (broke ? 18 : 0), surf = (x) => Y + (broke ? 0 : f.tilt * x) + Math.sin(x * 0.05 + t * 3 * still) * 3 - 34 * (1 - p.level / 90) * Math.exp(-(x - fx) * (x - fx) / 5000);
    for (const [e, col] of [[-6, C.ink], [0, C.accent]]) { g.beginPath(); for (let x = -wide; x <= wide; x += 15) g.lineTo(x, surf(x) + e); g.lineTo(wide, 220); g.lineTo(-wide, 220); g.fillStyle = col; g.fill(); }

    if (broke) for (let i = 0; i < 9; i++) { const u = (t * 0.05 + i * 0.37) % 1, x = -400 + i * 100 + 40 * F.hash(i), y = Y + 20 + (i * 11) % 27, l = (26 + 16 * F.hash(i * 3)) * Math.sin(u * Math.PI); if (l > 5) line(g, [[x - l, y, 0.6], [x, y + 3, 4], [x + l, y - 1, 0.6]], SHADE.moss); }      // it is deep
    D.face.draw(g, C.accent, C.ink, run); D.face.within(g, () => { D.faceSh.fill(g, C.ink, run); D.hollows.fill(g, C.ink, run); D.faceFe.fill(g, C.ink, run); D.cheekFe.forEach((q) => q.fill(g, C.ink, run)); }, run);
    const q = [0, 0], shut = lean > 0.1 || p.cross > 0.1 || s.mood === 'dying' || p.gift > 0.1 || p.top[0] + p.slip[1] > 14 ? 0 : Math.max(F.blink(t, 3.7), s.hurt > 0.6 ? 1 : 0), look = { x: lerp(lerp(see.x, p.lead[0], p.lead[2]), 0, lean), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.42, lean) };
    D.nose.draw(g, C.accent, C.ink, run); D.noseTop.fill(g, C.accent, run); D.nose.within(g, () => D.noseSh.fill(g, C.ink, run), run); D.nostril.fill(g, C.ink, run);
    const u = (t * 0.7) % 1; run(0, 66, q); if (still > 0.5 && u < 0.9) F.drop(g, q[0], q[1] + 4 + u * u * 74, 5.5 * smooth(0, 0.4, u), Math.PI / 2, C.accent, C.ink);
    const m = { ...p.mouth }; m.open += (Math.sin(t * 5) * 2 * p.own + k.swell * 4) * still + s.talk * 24 * Math.abs(Math.sin(t * 11)); if (lean) { m.w += 16 * lean; m.l -= 8 * lean; m.r -= 4 * lean; m.open = lerp(m.open, 30, lean); m.grit = lerp(m.grit, 1, lean); m.skew *= 1 - lean; }
    maw(g, m, (x, y, o) => run(x, y + 66, o), { ink: C.ink, throat: broke ? C.hot : C.ink, lip: C.deep, teeth: C.pale, tongue: broke ? C.ink : C.hot }, { n: 8, gap: 5, tongue: p.tongue * (1 - lean), sag: 0.3 + melt });
    if (p.flat > 0.5) {                                                 // where she touches the window
      const print = (x, y, r, h) => { run(x, y, q); dot(g, q[0], q[1], r + 2, h + 2, C.ink); dot(g, q[0], q[1], r, h, C.pale); line(g, [[q[0] - r * 0.6, q[1] + h * 0.2, 0.6], [q[0], q[1] + h * 0.4, 2.4], [q[0] + r * 0.6, q[1] + h * 0.1, 0.6]], C.accent); };
      print(-62, 58, 19, 25); print(64, 60, 18, 24); print(0, 40, 29, 17); run(0, 78 + m.top - m.lip * 0.6, q); dot(g, q[0] - 6, q[1], 17, 4.6, C.pale, p.turn); run(0, 70 + m.open + m.lip * 0.4, q); dot(g, q[0] + 4, q[1], 13, 4.2, C.pale, p.turn);
    }
    // a bubble from the gap in her teeth, one per breath
    if (p.own > 0.5 && still > 0.5) { const b = (t / RHYTHM) % 1; run(m.w * 0.36, 66 + (m.r + m.top) * 0.4 + 18, q); if (b < 0.94 && b > 0.55) bubble(g, q[0], q[1], 26 * Math.pow((b - 0.35) / 0.59, 1.6), C.accent, C.ink, C.pale); else if (b >= 0.94) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, r = 22 + (b - 0.94) * 300; line(g, [[q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r, 5], [q[0] + Math.cos(a) * (r + 15), q[1] + Math.sin(a) * (r + 15), 0.8]], C.pale); } }
    if (!broke) D.shine.fill(g, C.pale);
    // the goggles float. in the big idle one of them comes loose and goes on staring
    for (const [i, x, side] of [[1, 49, -1], [0, -49, 1]]) {
      run(x * (1 + p.apart), 0, q); const y = q[1] + p.slip[i] + (i ? lean * 30 + (broke ? 24 + Math.sin(t * 1.4) * 4 : 0) : 0), bob = Math.sin(t * 2.2 + i * 1.7) * 2.5 * still, X = q[0]; k.eyes[i] = [X, y]; const one = () => {
      at(g, X, y + bob, p.turn + side * 0.04 + (i ? lean * 0.2 + (broke ? 0.24 : 0) : 0), 1, () => D.rims[i].draw(g));
      lens(g, X, y + bob, 35, { look: p.flat > 0.5 ? { x: look.x - side * 0.5, y: look.y + side * 0.35 } : look, iris: p.iris * (1 - lean * 0.4) * (broke ? 0.8 : 1), pupil: p.pupil, cross: p.cross, top: Math.max(p.top[i] * (1 - lean), shut), bot: Math.max(p.bot[i] * (1 - lean), shut * 0.3), ang: p.ang * side * (1 - shut), flash: p.flash, screw: p.flat > 0.5 && i ? 0 : p.screw, side, crack: i || broke ? 1 : 0 }, { ink: C.ink, white: C.pale, iris: broke ? C.hot : C.deep, lid: C.accent, flash: broke ? C.hot : C.pale });
      }; one(); if (i) k.pop = one;
    }
    // somebody has been drawing on the glass. it runs with her all the same
    if (BT.Doodles) { const E = [-1, 1].map((d, i) => { run(d * 49 * (1 + p.apart), 0, q); return [q[0], q[1] + p.slip[i] + (i ? lean * 30 + (broke ? 24 : 0) : 0), 36]; }), M1 = [0, 0], N1 = [0, 0], B1 = [0, 0]; run(m.l * 0, 64 + m.top * 0.5, M1); run(0, 120 + m.open * 0.2, N1); run(0, -56, B1); BT.Doodles.draw(g, t, { eyes: E, mouth: [M1[0], M1[1], Math.min(58, m.w * 0.9)], chin: N1, brow: [B1[0], B1[1], 64], top: [B1[0] * 0.9, B1[1] - 28, 74, 66], k: 1.15 }); }
  }
  function bossHand(g, t, s) {
    s = leaving(s, t);
    const p = doctor(s, t), e = s.enraged, broke = e > 0.55, q = beside(100, -8, 60), sill = sills(g), down = slip(s), hold = () => clutch(g, q.x, q.y + down, { drum: tap, lift: s.lift, press: p.grip + s.hurt, fill: e > 0.65 ? C.deep : C.hot, torn: e > 0.8, t });
    const tap = (i) => { const k = (t % 2.7) * 3.4 - (3 - i) * 0.5; return p.grip < 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    if (broke) {                                                        // she is not staying on her side of the desk: upright it runs down over the top of the page, across over the edge that one still sees
      const k = clamp((e - 0.55) * 3), w = s.wide ? 910 : 420, low = Stage.view.side ? 40 : 0, runs = (pad) => { g.beginPath(); g.moveTo(-w, pad ? -6 : -11); for (let i = 0, x = -w; x < w; i++) { const v = 13 + 17 * Math.abs(F.hash(i * 7 + 2)), gap = 14 + 34 * Math.abs(F.hash(i * 5 + 9)), l = (12 + 34 * Math.pow(Math.abs(F.hash(i * 3 + 1)), 1.6) + Math.sin(t * 1.1 + i * 2) * 4) * k; g.quadraticCurveTo(x + gap * 0.5, 2 + pad + low, x + gap - pad * 0.6, 5 + pad + low); g.lineTo(x + gap - pad * 0.7, l + low); g.bezierCurveTo(x + gap - pad * 0.7, l + low + v * 0.7 + pad, x + gap + v + pad * 0.7, l + low + v * 0.7 + pad, x + gap + v + pad * 0.7, l + low); g.lineTo(x + gap + v + pad * 0.6, 5 + pad + low); x += gap + v; } if (pad) g.lineTo(w, -6); else for (let x = w; x >= -w; x -= 14) g.lineTo(x, -14.5 + Math.sin(x * 0.055 + t * 1.6) * 4 + Math.sin(x * 0.021 - t) * 3); g.closePath(); };        // its upper edge is a surface, too: what sinks into it is not cut off with a ruler. low: across the window ends before the drops begin, and of the gaps between them there would be nothing but a row of black dashes
      const v = Stage.view; g.save(); g.translate(0, v.side ? (v.foot - v.desk) / v.s - 9 : Stage.pageToScene(0, -v.pageH / 2).y); sill(g, () => { runs(5); g.fillStyle = C.ink; g.fill(); runs(0); g.fillStyle = C.accent; g.fill(); }); g.restore();
    }
    if (s.mood === 'dying' && s.moodT > 0.23) sill(g, hold); else hold();          // once it has let go it is behind the edge
    if (p.over >= 0.5) sill(g, () => {                                                // the neck comes down over the page, and the glove with it
      const f = vessel(t, p, s, 0); g.save(); g.beginPath(); g.rect(-500, -14, 1000, 500); g.clip(); at(g, f.x, f.y, f.a, f.size, () => { D.glass.draw(g, C.pale, C.ink); D.hollow.fill(g, C.accent); }); g.restore();
      arm(g, t, p, e, f);
    });
  }

  /* ================================================================ ACID  (page space) */
  const toPage = (x, y) => { const q = Stage.sceneToScreen(x, y); return Stage.screenToPage(q.x, q.y); };
  /* a flat round-lobed puddle */
  function splat(g, x, y, r, sd, wob = 0, sy = 1) {
    const n = 13, P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = r * (i % 2 ? 0.8 : 1.08) * (1 + 0.16 * F.hash(i * 7 + sd)) * (1 + 0.04 * Math.sin(wob + i * 2)); P.push([x + Math.cos(a) * k, y + Math.sin(a) * k * sy]); }
    for (let i = 0; i <= n; i++) { const a = P[i % n], b = P[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; i ? g.quadraticCurveTo(a[0], a[1], mx, my) : g.moveTo(mx, my); } g.closePath();
  }
  /* a drop hangs over every square that will get some. It is about to let go */
  function hanging(g, t, c, i, k = 1) {
    const u = (t * 0.7 + i * 0.31) % 1, long = 1 + 0.16 * smooth(0.3, 0.92, u) - 0.1 * smooth(0.92, 1, u), sag = 5 * smooth(0.3, 0.92, u);
    at(g, c.x, c.y - c.size * 0.42 + sag * c.size / 100, 0, c.size / 100 * 1.12 * k, () => {
      for (const [pad, col] of [[5.5, C.ink], [0, C.accent]]) { g.beginPath(); g.moveTo(0, -46 - pad * 1.9); g.bezierCurveTo(9, -22, 23 + pad, -8, 23 + pad, 8); g.bezierCurveTo(23 + pad, 23 + pad, 11, 28 + pad * 1.2, 0, 28 + pad * 1.2); g.bezierCurveTo(-11, 28 + pad * 1.2, -23 - pad, 23 + pad, -23 - pad, 8); g.bezierCurveTo(-23 - pad, -8, -9, -22, 0, -46 - pad * 1.9); g.closePath(); g.fillStyle = col; g.fill(); }
      line(g, [[-13, 14, 0.8], [-15, 2, 5], [-8, -12, 1]], C.pale); g.save(); g.beginPath(); g.moveTo(6, -30); g.bezierCurveTo(20, -8, 24, 4, 20, 14); g.bezierCurveTo(16, 24, 6, 28, -4, 28); g.bezierCurveTo(12, 20, 16, 4, 6, -30); g.closePath(); g.fillStyle = C.ink; g.fill(); g.restore();
    }, c.size / 100 * 1.12 * k * long);
  }
  function telegraph(g, t, a) { a.cells.forEach((c, i) => hanging(g, t, c, i)); }
  const attack = {
    dur: ACID.dur, hit: ACID.lands / ACID.dur,
    draw(g, p, a) {
      const t = p * ACID.dur, cells = a.cells.slice().sort((x, y) => x.y - y.y || x.x - y.x), pour = DOC.attack(Math.min(t, 0.95), t), from = toPage(pour.x + Math.sin(pour.tip) * LIP, pour.y - Math.cos(pour.tip) * LIP);
      const flat = Stage.calm ? 0.5 : 1;
      if (t < ACID.lands) cells.forEach((c, i) => hanging(g, t, c, i, 1 + 0.2 * clamp(t / ACID.leaves)));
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
          for (let j = 0; j < 7; j++) { const w = F.hash(sd + j * 3) * Math.PI, v = z * (3 + 2.2 * F.hash(sd + j * 7)) * flat, x = c.x + Math.cos(w) * v * u, y = c.y + Math.sin(w) * v * u * 0.8 - 190 * u + 900 * u * u, r = z * 0.085 * (1 + 0.5 * F.hash(sd + j)) * (1 - u / 0.62); if (r > 0.6) F.drop(g, x, y, r, Math.atan2(Math.sin(w) * v * 0.8 - 190 + 1800 * u, Math.cos(w) * v), j % 4 ? C.accent : C.pale, C.ink); }
          for (let j = 0; j < 3; j++) { const w = clamp((u - 0.12 - j * 0.07) * 1.5); if (w <= 0 || w >= 1) continue; const d = F.hash(sd + j * 2) > 0 ? 1 : -1, x = c.x + (j - 1) * z * 0.3, y = c.y - w * z * 1.05, b = 13 * Math.sin(w * Math.PI); line(g, [[x, y + 34, 0.6], [x + 10 * d, y + 16, b], [x - 7 * d, y - 4, b * 0.8], [x + 8 * d, y - 22, b * 0.4], [x + 2 * d, y - 32, 0.4]], j === 1 ? C.deep : C.ink); }
        }
        // ---- the rope of it, from the lip to the square
        if (t > go && t < end) {
          const head = clamp((t - go) / 0.1), tail = Math.pow(clamp((t - end + 0.12) / 0.12), 2), hx = (from.x + c.x) / 2 + (c.x < from.x ? -30 : 20), hy = Math.min(from.y, c.y) - 70 + i * 12, P = []; for (let j = 0; j <= 8; j++) { const k = lerp(tail, head * head, j / 8), v = 1 - k; P.push([v * v * from.x + 2 * v * k * hx + k * k * c.x + Math.sin(t * 40 + j * 1.8) * 3, v * v * from.y + 2 * v * k * hy + k * k * c.y, lerp(30, 20, k) * (0.8 + 0.25 * Math.sin(j * 2.2 - t * 50)) * z / 88 + 6]); }
          line(g, P.map((q) => [q[0], q[1], q[2] + 11]), C.ink); line(g, P, C.accent); line(g, P.map((q) => [q[0] - q[2] * 0.2, q[1] - 1, q[2] * 0.2]), C.pale); if (head < 1) { const q = P[8]; dot(g, q[0], q[1], 21, 21, C.ink); dot(g, q[0], q[1], 16, 16, C.accent); }
        }
      });
    },
  };
  /* during the change the flask comes down round her */
  function morphBeat(g, t, p) {
    const k = (p - 0.27) / 0.075; if (k < 0 || k > 1.7) return; const r = lerp(640, BULB, k < 1 ? k * k : 1) * (k > 1 ? 1 + 0.05 * Math.sin((k - 1) * 9) : 1), w = k > 1.4 ? 1 - (k - 1.4) / 0.3 : 1;
    for (const [e, col] of [[26, C.ink], [12, C.pale]]) { g.lineWidth = e * w; g.strokeStyle = col; g.beginPath(); g.arc(-14, -160, r, 0, TAU); g.stroke(); }
    if (k > 1) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; bubble(g, -14 + Math.cos(a) * (r + 30 * (k - 1)), -160 + Math.sin(a) * (r + 30 * (k - 1)), 16 * w * (0.6 + 0.4 * F.hash(i)), C.accent, C.ink, C.pale); }
  }

  function build() { L = {}; wet.k.fill(0); wet.t = -1; wet.on = -1; buildRoom(); buildMolly(); buildWorld(); buildDoctor(); for (const k in L) if (k !== 'fire' && k !== 'loud') L[k].paint(); [...R.sprites, ...M.sprites, ...W.sprites, ...D.sprites].forEach((q) => { if (!M.late.includes(q) && q !== D.half) q.bake(); }); }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...R.sprites, ...M.sprites, ...W.sprites, ...D.sprites].forEach((s) => s.free()); R = M = W = D = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.chemistry = { moods: ['crossed'], home: 0.86, sleeve: true, palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat };
})(window.BT = window.BT || {});

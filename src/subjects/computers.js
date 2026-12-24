/* BLEEDTHROUGH: Computers. Chip, who has been awake since Tuesday, and Blue Screen, who has never been asleep.

   The parts, in order:
     PIXELS   square brushes: everything on a screen is drawn on a grid, everything else is drawn by hand
     LAB      the classroom: a projector showing what Chip searched for
     CHIP     poses, then parts, then draw
     NETWORK  the world: one blue, later one red
     BLUE SCREEN  poses, then the wall of monitors, then phase two's skull
     CTRL+Z   telegraph, attack and twist, in page space
   The echo: two blank rectangles for eyes, the ears on top, braces, ":(" on the chest, cables where strings should be,
   and Feature, the bug, who has seniority. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, rnd, noise1, seed, merge, form, blot, brush, feather } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, combed, track, lay, corner, hash } = F, Stage = BT.Stage;

  const C = { ink: '#05070f', deep: '#0a3cff', hot: '#ff2f6a', accent: '#35f28a', pale: '#eef4ff' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const words = (g, str, x, y, size, color, font = 'Display', align = 'center') => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.font = `${size}px ${font}`; g.fillText(str, x, y); };
  /* force()(mood seconds, s): how hard the blow was, 0 a scratch .. 1. s.hurt falls by itself, so its top is remembered until the next one */
  function force() { let top = 0, last = 9; return (mt, s) => { if (mt < last) top = 0; last = mt; top = Math.max(top, s.hurt); return clamp((top - 0.35) / 0.6); }; }
  const kidHit = force(), blueHit = force();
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
  const leaving = once(1.39);
  let K = null, W = null, B = null, L = null, klass = false;            // Chip, network, Blue Screen, layers; which of the two is on

  /* ================================================================ MOVING
     A pose says where everything belongs, WAY how it gets there: [seconds it waits, how hard it is pulled, how soon it is quiet (1: no overshoot), how
     far it goes the wrong way first]. Eyes first, then the head, the elbow, the hand, what hangs on a string last. 'cut': there or not there */
  const WAY = {
    eyes: [0, 44, 0.95, 0], face: [0.03, 30, 0.62, 0], head: [0.035, 20, 0.5, 0.4], body: [0.055, 15, 0.55, 0.3], elbow: [0.015, 20, 0.62, 0.35], hand: [0.05, 19, 0.52, 0.5], wrist: [0.085, 21, 0.36, 0.6],
    fingers: [0.06, 28, 0.64, 0], loose: [0.09, 13, 0.26, 0.4], soft: [0, 17, 1, 0], cut: [0.03], now: [0],
  };
  const flat = (a, out = []) => { if (typeof a === 'number') out.push(a); else for (const k in a) flat(a[k], out); return out; };
  const fold = (a, v, q = { i: 0 }) => { if (typeof a === 'number') return v[q.i++]; if (Array.isArray(a)) return a.map((b) => fold(b, v, q)); const o = {}; for (const k in a) o[k] = fold(a[k], v, q); return o; };
  function spring(w, z, dt) { const a = z * w, d = w * Math.sqrt(1 - Math.min(0.9999, z * z)), e = Math.exp(-a * dt), c = Math.cos(d * dt), s = Math.sin(d * dt) / d; return [e * (c + a * s), e * s, -e * w * w * s, e * (c - a * s)]; }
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
  function late(pull, quiet) { let x = null, v = 0, last = 0; const f = (t, to) => { const dt = t - last; last = t; if (x === null || dt < 0 || dt > 0.3) { x = to; v = 0; } else if (dt > 0) { const [a, b, c, d] = spring(pull, quiet, dt), o = x - to; x = to + o * a + v * b; v = o * c + v * d; } return x; }; f.kick = (n) => { v += n; }; return f; }
  /* an empty hand does not suddenly hold something. If a mood wants another thing in it, the hand goes under the desk first and comes back with it.
     had(): what it holds now. holds(pose), give(pose, thing), down(pose, 0..1): how deep under the desk */
  const fetching = (poses, had, holds, give, down) => { const o = {}; for (const m in poses) { const q = poses[m]; o[m] = (mt, t, s) => { const p = typeof q === 'function' ? q(mt, t, s) : { ...q }, h = had(), want = holds(p); if (h === want) return p; if (m === 'crossed' && h === 'can') return p; if (m === 'hurt' || m === 'crossed') return give(p, h); return down(mt < 0.11 ? give(p, h) : p, mt < 0.11 ? 1 : 1 - outBack(clamp((mt - 0.11) / 0.17))); }; } return o; };
  const pulse = (u, a, b, c, d) => smooth(a, b, u) * (1 - smooth(c, d, u));       // up between a and b, down between c and d

  /* ================================================================ COLOUR
     s.flood 0 is ink on paper, 1 is as loud as the thing he turns into. Six things change on the way, the biggest first and the skin last, each in one go:
     a wet front runs out from his face, square like everything he looks at, with a dark rim, and is through in a fifth of a second */
  const WASH = [0.03, 0.2, 0.37, 0.54, 0.71, 0.88], REACH = [[70, 480], [60, 190], [90, 320], [60, 330], [6, 90], [10, 340]], ROOM = 0, EARS = 1, CANS = 2, HOODIE = 3, GLASS = 4, SKIN = 5;
  const wet = { k: [0, 0, 0, 0, 0, 0], t: -1, at: null, on: -1 };
  function seep(g, t, s) {
    const f = s.flood || 0; if (t !== wet.t) {
      const dt = t - wet.t, jump = dt < 0 || dt > 0.3; wet.t = t; wet.on = -1;
      for (let i = 0, open = true; i < 6; i++) { const k = wet.k[i]; if (f < WASH[i]) wet.k[i] = 0; else if (jump) wet.k[i] = 1; else if (open && !(i === ROOM && L.loud.dirty)) wet.k[i] = Math.min(1, k + dt / 0.21); if (wet.k[i] > 0 && wet.k[i] < 1) wet.on = i; if (wet.k[i] < 0.6 && f >= WASH[i]) open = false; }      // one after the other, even if one blow was enough for three
    }
    if (wet.on >= 0) wet.at = g.getTransform();
  }
  function wave(g, i, pad) {
    const [a, b] = REACH[i], k = wet.k[i], R = lerp(a, b, k * (1.3 - 0.3 * k)) + pad, n = 22, q = 14; g.beginPath(); let px = null, py = 0;
    for (let j = 0; j <= n; j++) { const v = j / n * TAU, z = 1 + 0.16 * hash(j % n * 13 + i * 5), x = Math.round(Math.cos(v) * R * z / q) * q + Math.sign(Math.cos(v)) * pad, y = Math.round((-186 + Math.sin(v) * R * z * 0.9) / q) * q + Math.sign(Math.sin(v)) * pad; if (px !== null) g.lineTo(x, py); g.lineTo(x, y); px = x; py = y; } g.closePath();
  }
  /* paint(colour) in the old colour, in the new one, or half way from one to the other */
  function wash(g, i, old, now, paint) {
    const k = wet.k[i]; if (k <= 0 || k >= 1 || !wet.at) return paint(k >= 1 ? now : old);
    const m = g.getTransform(); paint(old); for (const [pad, c] of [[7, Array.isArray(now) ? now.map(() => INK) : INK], [0, now]]) { g.save(); g.setTransform(wet.at); wave(g, i, pad); g.clip(); g.setTransform(m); paint(c); g.restore(); }
  }
  const tint = (i, old, now) => (wet.k[i] >= 0.5 ? now : old);         // for things too small to watch

  /* ================================================================ PIXELS
     box: [left, top, right, bottom] of the screen the pixels are on. nothing is drawn outside it, so no clip is needed */
  function bar(g, box, x0, y0, x1, y1) { const a = Math.max(x0, box[0]), b = Math.max(y0, box[1]), c = Math.min(x1, box[2]), d = Math.min(y1, box[3]); if (c > a && d > b) g.fillRect(a - 0.3, b - 0.3, c - a + 0.6, d - b + 0.6); }          // a hair of overlap, or the grid shows through
  const SEAM = 0.9;                                                    // every column reaches under the next one, or a tilted screen shows hairlines
  /* a round eye in columns of u. e: x y, r radius in pixels, open 0..1.2, slant + is angry (viewer's left eye), look, pupil share, joy, cross, load */
  function pixelEye(g, box, u, e, c, t) {
    const R = e.r, S = (v) => Math.round(v) * u;
    if (e.cross > 0.5) { g.fillStyle = c.white; for (let i = -R + 1; i < R; i++) for (const d of [-1, 1]) bar(g, box, e.x + i * u - u, e.y + d * i * u - u, e.x + i * u + u, e.y + d * i * u + u); return; }
    if (e.joy > 0.5) { g.fillStyle = c.white; for (let i = -R; i <= R; i++) { const h = S(Math.sqrt(Math.max(0, 1 - i * i / R / R)) * R * 0.9); bar(g, box, e.x + i * u, e.y + R * u * 0.42 - h, e.x + i * u + u, e.y + R * u * 0.42 - h + u * 2.6); } return; }
    if (e.load > 0.5) { const n = 8, k = Math.floor(t * 10) % n; for (let i = 0; i < n; i++) { const a = i / n * TAU, w = u * (((i - k + n) % n) < 3 ? 1 : 0.55) * (((i - k + n) % n) === 0 ? 1.5 : 1); g.fillStyle = ((i - k + n) % n) < 3 ? c.white : c.dim; const x = e.x + S(Math.cos(a) * R * 0.8), y = e.y + S(Math.sin(a) * R * 0.8); bar(g, box, x - w, y - w, x + w, y + w); } return; }
    const lid = (i) => S(lerp(R * 0.5, -R - 1, clamp(e.open)) + e.slant * i * 0.55 * Math.sign(e.flip || 1)), P = Math.max(1, Math.round(R * e.pupil)), px = Math.round(e.look.x * (R - P - 0.5)), py = Math.round(e.look.y * (R - P - 0.5) * 0.9);
    for (let i = -R; i <= R; i++) {
      const h = Math.round(Math.sqrt(Math.max(0, (R + 0.4) * (R + 0.4) - i * i))), top = Math.max(-h * u, lid(i)), x = e.x + i * u - u / 2;
      if (h * u + u <= top) { g.fillStyle = c.white; bar(g, box, x, e.y + h * u * 0.4, x + u + SEAM, e.y + h * u * 0.4 + u); continue; }
      g.fillStyle = c.white; bar(g, box, x, e.y + top - u / 2, x + u + SEAM, e.y + h * u + u / 2);
      const q = i - px; if (Math.abs(q) <= P) { const k = Math.round(Math.sqrt(Math.max(0, (P + 0.4) * (P + 0.4) - q * q))); g.fillStyle = c.pupil; bar(g, box, x, Math.max(e.y + top - u / 2, e.y + (py - k) * u - u / 2), x + u + SEAM, e.y + (py + k) * u + u / 2); }
    }
    if (P > 1) { g.fillStyle = c.white; const y = e.y + (py - P + 0.5) * u - u / 2; if (y > e.y + lid(px)) bar(g, box, e.x + (px - P + 0.5) * u, y, e.x + (px - P + 1.5) * u + u * 0.4, y + u * 1.4); }
  }
  /* the grin. m: w half width, up corners, open, wave. drawn in the wall's own coordinates, moved by dx, dy into one screen */
  function pixelMouth(g, box, u, m, dx, dy, c, t) {
    const n = Math.floor(m.w / u), Q = (v) => Math.round(v / u) * u;
    for (let i = -n; i < n; i++) {
      const x = i * u + dx, k = (i + 0.5) / n; if (x + u < box[0] || x > box[2]) continue;
      const y0 = Q(-m.up * k * k + m.wave * Math.sin(i * 0.9 + t * 20) + m.skew * k * 12) + dy, h = Q(Math.max(u, m.open * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(k), 3.4))))), y1 = y0 + h;
      g.fillStyle = c.line; bar(g, box, x, y0 - u, x + u + SEAM, y1 + u);
      if (h < u * 2) continue;
      g.fillStyle = C.ink; bar(g, box, x, y0, x + u + SEAM, y1);
      const gap = ((i % 4) + 4) % 4 === 3, th = Math.min(h * 0.46, u * 2.6);
      if (h > u * 6) { const q = Math.abs(k) < 0.55 ? Q((0.55 - Math.abs(k)) * m.open * 0.7) : 0; if (q) { g.fillStyle = c.tongue; bar(g, box, x, y1 - q, x + u + SEAM, y1); } }
      if (!gap) { g.fillStyle = c.teeth; bar(g, box, x, y0, x + u + SEAM, y0 + (h > u * 6 ? th : h * 0.5 - 1)); bar(g, box, x, y1 - (h > u * 6 ? th * 0.7 : h * 0.5 - 1), x + u + SEAM, y1); }
      if (((i % 4) + 4) % 4 === 1) { g.fillStyle = c.wire; bar(g, box, x - 1, y0 + u * 0.8, x + u + 1, y0 + u * 1.7); }
    }
  }
  /* letters for screens: 3 x 5, one bit each */
  const GLYPH = { ':': '000010000010000', '(': '011100100100011', 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', X: '101101010101101', O: '111101101101111', Y: '101101010010010', U: '101101101101111', L: '100100100100111', S: '111100111001111', E: '111100110100111', H: '101101111101101', I: '111010010010111', '!': '010010010000010', '?': '111001011000010', N: '110101101101101', '%': '101001010100101', 4: '101101111001001', 7: '111001010010010', Z: '111001010100111', C: '111100100100111', T: '111010010010010', R: '110101110101101', ' ': '000000000000000' };
  function type(g, box, str, x, y, u, color) { g.fillStyle = color; let q = x; for (const ch of String(str)) { const b = GLYPH[ch] || GLYPH['?']; for (let i = 0; i < 15; i++) if (b[i] === '1') bar(g, box, q + (i % 3) * u, y + Math.floor(i / 3) * u, q + (i % 3) * u + u + 0.4, y + Math.floor(i / 3) * u + u + 0.4); q += u * 4; } }

  /* ================================================================ THE LAB
     Lights off. The projector is still showing Chip's desktop to the whole class, and he knows. */
  const SKEW = -0.05;
  const tilted = (g, fn) => { g.save(); g.translate(0, -180); g.rotate(SKEW); g.translate(0, 180); fn(); g.restore(); };
  /* n: null for ink on paper, or the palette. blue is the colour of a projector with nothing to say */
  function paintLab(g, v, n) {
    const PAPER = n ? C.pale : BT.Ink.PAPER, wall = n ? C.deep : PAPER, says = n ? C.pale : INK, bad = n ? C.hot : INK;
    seed(141000); g.fillStyle = INK; g.fillRect(-500, -520, 1000, 1500);
    tilted(g, () => {
      blot('-296,-470! 300,-470! 292,-300 298,-120 286,-30! -288,-26! -292,-200!', { rough: 1.6 }).fill(g, wall);
      feather('290,-460 288,-240 284,-40', { n: 30, len: [12, 44], w: 11, dir: Math.PI, flat: 1 }).fill(g, INK); feather('-292,-460 -290,-240 -286,-40', { n: 26, len: [8, 30], w: 9, dir: 0, flat: 1 }).fill(g, INK);
      // what he looked up
      const field = (x, y, w, str, on) => { g.fillStyle = INK; g.fillRect(x - 4, y - 4, w + 8, 32); g.fillStyle = PAPER; g.fillRect(x, y, w, 24); words(g, str, x + 7, y + 18, 19, INK, 'Hand', 'left'); if (on) { g.fillStyle = INK; g.fillRect(x + w - 24, y, 24, 24); g.lineWidth = 3; g.strokeStyle = PAPER; g.beginPath(); g.arc(x + w - 14, y + 10, 5, 0, TAU); g.moveTo(x + w - 10, y + 14); g.lineTo(x + w - 5, y + 19); g.stroke(); } };
      field(-226, -340, 132, 'is 10 cans', 1); for (const [q, i] of [['is 10 cans a lot', 0], ['is 10 cans legal', 1], ['why can i', 2], ['  hear blue', 3]]) words(g, q, -219, -292 + i * 20, 17, says, 'Hand', 'left');
      // the other window has been like that for a year
      g.fillStyle = INK; g.fillRect(128, -342, 130, 96); g.fillStyle = PAPER; g.fillRect(132, -324, 122, 74); g.fillRect(238, -338, 12, 10); if (n) { g.fillStyle = C.hot; g.fillRect(132, -338, 102, 11); } words(g, 'PRINTER', 182, -300, 18, INK); words(g, 'NO.', 182, -268, 30, bad);
      // everything on the floor, and the cables that hold up the ceiling
      blot('-460,70! -440,-60 -380,-90! -340,-60 -300,-84! -250,-50 -190,-66 -120,-30! 130,-24! 200,-60 260,-44! 310,-86 380,-70 460,-90! 470,70!', { rough: 2 }).fill(g, INK);
      for (const q of ['-470,-380,12 -300,-352,14 -120,-372,11 80,-350,13 300,-376,12 470,-350,14', '-470,-396,8 -200,-372,9 40,-388,8 470,-376,9']) brush(q, { rough: 1.6 }).fill(g, INK);
      // the dead row. left: monitors nobody is at
      const dead = (x, y, w, h, eyes) => { form(`${x - w / 2 - 10},${y - h / 2 - 9}! ${x + w / 2 + 10},${y - h / 2 - 10}! ${x + w / 2 + 12},${y + h / 2 + 16}! ${x - w / 2 - 12},${y + h / 2 + 15}!`, { w: [1.8, 3.6], rough: 0.7 }).draw(g, INK, PAPER); g.fillStyle = PAPER; g.fillRect(x + w / 2 - 6, y + h / 2 + 5, 5, 4); if (n && eyes) { g.fillStyle = C.hot; g.fillRect(x - w / 2 + 6, y - h / 2 + 6, w - 12, h - 12); } if (eyes) type(g, [x - w / 2, y - h / 2, x + w / 2, y + h / 2], eyes, x - 21, y - 14, 6, PAPER); };
      dead(-352, -236, 92, 70); dead(-356, -112, 96, 72, ':('); dead(352, -262, 90, 66, '');
      // right: the printer. it is printing. nobody asked
      form('286,-116! 420,-122! 432,-24! 276,-20!', { w: [3, 7], rough: 0.8 }).draw(g, INK, PAPER); g.fillStyle = PAPER; g.fillRect(300, -64, 112, 9); for (const x of [392, 404]) { if (n) g.fillStyle = x < 400 ? C.hot : C.accent; g.fillRect(x, -100, 7, 7); }
    });
    seed(141700); g.fillStyle = INK; g.fillRect(-500, 2, 1000, v.b + 20); brush('-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4', { rough: 1.2 }).fill(g, PAPER);
    const Q = rnd(143); g.fillStyle = PAPER; for (let i = 0; i < 26; i++) { const d = i % 2 ? 1 : -1, x = d * Q.range(296, 400), y = 24 + Q() * Math.max(60, v.b - 40); g.fillRect(x, y, Q.range(4, 34), 3); }
  }
  function classroom(g, t, s) {
    klass = true; seep(g, t, s); if (L.loud.dirty && ((s.flood || 0) > 0.02 || (s.mood === 'idle' && s.moodT > 1.2))) L.loud.paint();
    if (wet.k[ROOM] >= 1) lay(g, L.loud); else { lay(g, L.lab); if (wet.k[ROOM] > 0) for (const pad of [7, 0]) { g.save(); wave(g, ROOM, pad); if (pad) { g.clip(); g.fillStyle = INK; g.fillRect(-500, -520, 1000, 560); } else { g.clip(); lay(g, L.loud); } g.restore(); } }
    tilted(g, () => {
      if (t % 1.1 < 0.6) { g.fillStyle = INK; g.fillRect(-134, -337, 3, 18); }
      // paper, endlessly
      const f = (t * 14) % 40; g.save(); g.beginPath(); g.rect(296, -62, 120, 160); g.clip(); g.fillStyle = PAPER; g.fillRect(304, -60, 104, 160); for (let i = -1; i < 5; i++) words(g, 'NO', 356 + (i % 2 ? 16 : -16), -40 + i * 40 + f, 30, tint(ROOM, INK, C.hot)); g.restore();
      // Feature, on his way across the search results
      const u = (t * 0.034 + 0.2) % 1, d = Math.floor(t * 0.034 + 0.2) % 2 ? -1 : 1, x = d * lerp(-270, 270, u), stop = Math.sin(t * 0.9) > 0.2; at(g, x, -226 + Math.sin(u * 9) * 26, d * Math.PI / 2 + Math.cos(u * 9) * 0.3, 0.8, () => bugDraw(g, wet.k[ROOM] >= 0.5 ? K.bugLoud : K.bug, t, stop));
    });
  }

  /* ================================================================ CHIP
     Head space: 0,0 is the bridge of his glasses; the head hangs at scene 0,-186.
       head   x y turn size       lens  what the glasses show: open 0..1, slant, and joy, cross, load, flat (a line, then nothing), blank (just glare)
       brow   [up, turn + is angry] of each, over the glasses: the glasses can lie
       slip   the glasses come off his nose: [x, y, turn]       lead looks elsewhere
       mouth  see BT.Figure.mouth       hood 0 down to his brows .. 1 thrown back       ears of the headset, 0 up .. 1 flat
       hand   wrist x, y, turn, fingers (BT.Figure.hand), elbow       hold 1 a can in it       crush, spill      over the arm is over the page
       pile   how badly the pyramid sways       typing speed of the left hand       grip, sink
       cinch  0..1 somebody pulled the drawstrings      esc  0..1 the key he would like to press now      zzz  0..1 */
  const KID = {
    idle: {
      x: 0, y: 0, turn: 0.05, size: 1, open: 0.5, slant: 0.1, brow: [[0, 0.1], [2, 0.1]], joy: 0, cross: 0, load: 0, flat: 0, blank: 0, slip: [0, 0, 0], lead: [0, 0, 0], hood: 0.2, ears: 0,
      mouth: { w: 27, l: 1, r: -4, top: 0, open: 1.5, skew: 0.5, tooth: 0, low: 0, grit: 0, tongue: 0, lip: 6 },
      hand: [184, -66], wrist: -1.32, fingers: { curl: [0.62, 0.66, 0.68, 0.7], spread: 0.1, thumb: 0.35, tuck: 0.3, lean: 0 }, elbow: [262, -6], hold: 1, tip: 0.08, crush: 0, spill: 0, over: 0, pile: 0.1, type: 1, grip: 0, sink: 0, shoulders: 0, stare: 1, cinch: 0, esc: 0, zzz: 0, nose: 0, sweat: 0, flop: 0,
    },
    /* a very long sip, round the edge of a grin */
    smug: (mt, t) => ({ y: 0, turn: 0.13, joy: 1, hood: 0.5, brow: [[-3, 0.35], [13, -0.2]], mouth: { w: 31, l: 5, r: -15, top: 1, open: 11, skew: 0.3, grit: 1, tooth: 8, lip: 7 }, hand: [108 + Math.sin(t * 17) * 1.2, -34], wrist: -1.12, tip: -0.34, elbow: [240, 24], ears: 0.2 + 0.2 * Math.sin(t * 7), type: 0, stare: 0 }),
    /* is there any left. there is one drop left */
    shake: (mt, t) => { const k = pulse(mt, 0.1, 0.3, 1.0, 1.2), up = pulse(mt, 1.1, 1.35, 2.3, 2.6), sh = Math.sin(mt * 38) * k; return { x: 6 + 4 * up, y: -2 - 6 * up, turn: 0.06 + 0.12 * up, lead: [0.9, -0.3 - 0.4 * up, Math.max(k, up)], open: 0.5 + 0.5 * up, mouth: { w: 20 - 4 * up, l: 1, r: lerp(-4, 1, up), top: 0, open: 1.5 + 9 * up, skew: 0.5 * (1 - up), tooth: 0, lip: 6 }, hand: [lerp(184, 128, up), -104 - 12 * k - 72 * up + 9 * sh], wrist: -1.32 + 0.12 * sh, tip: 0.08 + 0.1 * sh - 2.1 * up, elbow: [262, -14 - 40 * up], type: 1 - Math.max(k, up), ears: 0.2 * k + 0.3 * up, stare: 0 }; },
    /* gone. back. nobody saw that */
    nod: (mt, t) => { const k = smooth(0.15, 1.25, mt) * (1 - smooth(1.62, 1.7, mt)), j = mt > 1.64 ? Math.exp(-(mt - 1.64) * 5) : 0; return { x: -4 - 6 * k, y: 40 * k * k - 20 * j, turn: 0.05 + 0.2 * k - 0.12 * j, open: mt < 1.64 ? 0.5 - 0.5 * smooth(0.1, 0.7, mt) : 0.5 + 0.7 * j, slant: 0.1 * (1 - k), slip: [2 * k, 11 * k, 0.05 * k], ears: 0.7 * k + 0.4 * j, hood: 0.2 - 0.2 * k + 0.6 * j, mouth: { w: 22, l: 2, r: -2, top: 0, open: 1.5 + 9 * k + 6 * j, skew: 0.4, tooth: 0, grit: j > 0.4 ? 1 : 0, lip: 6 }, hand: [184, -66 + 14 * k - 20 * j], tip: 0.08 + 0.45 * k, elbow: [262, -6 + 14 * k], type: mt < 0.5 ? 0.6 : mt < 1.64 ? 0 : 3, grip: j, shoulders: 10 * k - 10 * j, pile: 0.1 + 0.6 * j, stare: 0 }; },
    think: (mt, t) => ({ x: -6, turn: -0.1, y: 5, load: 1, brow: [[14, -0.2], [-4, 0.4]], mouth: { w: 13, l: 1, r: -2, top: 0, open: 1, skew: 1, tooth: 0, lip: 7 }, hand: [168, -64], tip: 0.02, type: 3, ears: 0.1, stare: 0 }),
    rattled: (mt, t) => ({ y: -14, turn: -0.05 + Math.sin(t * 34) * 0.008, open: 1.2, slip: [4, 27, 0.14], brow: [[15, -0.9], [17, -0.9]], hood: 0.85, ears: 1, mouth: { w: 26, l: 9, r: 7, top: 0, open: 16 + Math.sin(t * 29) * 2, grit: 1, skew: 0, tooth: 8, lip: 6 }, hand: [200 + Math.sin(t * 37) * 2.5, -122], tip: 0.3, crush: 1, spill: 1, pile: 1, type: 0, grip: 1, shoulders: -12, stare: 0 }),
    /* closes. then opens again, and has to load */
    hurt: (mt, t, s) => { const f = kidHit(mt, s), hold = 0.4 + 0.26 * f, z = 1 - smooth(hold, hold + 0.07, mt), pop = Math.sin(clamp((mt - hold) * 5) * Math.PI); return {
      x: -8 - 14 * f * z, y: -4 - 12 * pop, turn: (-0.1 - 0.14 * f) * z, size: 1 + 0.06 * pop, cinch: z * (0.72 + 0.28 * f), cross: z > 0.5 ? 1 : 0, load: z > 0.5 ? 0 : 1, slip: [lerp(0, -6, z), lerp(4, 9, z), lerp(0.06, 0.3 + 0.12 * f, z)], hood: 0.4, ears: z, mouth: { w: 19, l: 5, r: 4, top: 0, open: 12 * (1 - z) + 4, grit: 0, skew: 0.4, tooth: 0, lip: 6 },
      hand: [214, -110], wrist: -0.7, tip: 1.1, spill: 1, crush: 1, pile: 1, type: 0, grip: 1, shoulders: -8 * z, stare: 0 }; },
    /* something is on his glasses. he can see it from here */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.15, 0.6], [0.3, 0.5]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9); return { x: 26 * j, y: 20 * j - 6, turn: 0.2 * j - 0.02, open: 1.2, nose: 1, brow: [[13, -0.7], [13, -0.7]], slip: [3, 5 + 6 * w, 0.1 + 0.1 * w], hood: 0.6, ears: 0.9 + 0.3 * w, flop: 1, mouth: { w: 14, l: 5, r: 6, top: 0, open: 2.2, skew: 0, tooth: 0, lip: 7 }, hand: [196, -148 - 10 * w], wrist: 0.12, fingers: { curl: [0.06, 0.03, 0.05, 0.12], spread: 1.05, thumb: -0.9, tuck: 0.15, lean: 0 }, elbow: [252, -20], hold: 0, pile: 0.8 * w + 0.1, type: 0, grip: 1, shoulders: -8, stare: 0 }; },
    /* it came off the keyboard. he keeps it on him */
    dread: (mt, t) => ({ x: -26, y: -6, turn: -0.07, open: 1.2, slant: -0.1, brow: [[13, -1.2], [13, -1.2]], hood: 0.7, ears: 0.8, slip: [0, 8, 0.05], mouth: { w: 19, l: 7, r: 6, top: 0, open: 11 + Math.sin(t * 31) * 1.5, grit: 1, skew: 0, tooth: 6, lip: 6 }, esc: 1, hand: [150, -72], wrist: 0.02, fingers: { curl: [0.6, 0.66, 0.68, 0.72], spread: 0.3, thumb: 0.65, tuck: 0.5, lean: 0 }, elbow: [258, 40], hold: 0, pile: 0.6, type: 0, grip: 1, shoulders: -12, stare: 0 }),
    /* pushes his glasses up. light catches them. everyone in the room knows what that means */
    windup: (mt, t) => {
      const k = smooth(0, 0.35, mt); return { y: 13, x: -4, turn: 0.02, size: 1.07, blank: 1, brow: [[-3, 0.9], [-3, 0.9]], hood: 0, slip: [0, lerp(10, -2, k), 0], mouth: { w: 40, l: -7, r: -15, top: 0, open: 14, skew: 0.2, grit: 1, tooth: 9, lip: 6 }, hand: [98 + 14 * (1 - k), lerp(-70, -102, k) + Math.sin(t * 40) * 0.8], wrist: -0.78, fingers: { curl: [0.12, 0.9, 1, 1], spread: 0, thumb: 0.5, tuck: 0.6, lean: -0.1 }, elbow: [244, 6], hold: 0, ears: 0.7, pile: 0.5, type: 0, grip: 1, shoulders: -8, stare: 0 };
    },
    /* one finger. ENTER */
    attack: (mt) => ({
      y: track(mt, [[0, 12], [0.24, -20], [0.33, 30, 1], [1.05, 0]]), size: track(mt, [[0, 1.07], [0.24, 0.98], [0.33, 1.19, 1], [1.05, 1]]), turn: track(mt, [[0, 0.02], [0.24, 0.14], [0.33, -0.08, 1], [1.05, 0.05]]), blank: 1, brow: [[2, 1], [2, 1]], hood: 0.4, ears: 1, pile: 1,
      mouth: { w: 38, l: -2, r: -4, top: -4, open: track(mt, [[0, 14], [0.24, 24], [0.33, 44, 1], [1.05, 6]]), tooth: 10, low: 6, tongue: 1, skew: 0, lip: 6, grit: 0 },
      hand: track(mt, [[0, [98, -102]], [0.24, [196, -286]], [0.33, [92, -66], 1], [0.74, [92, -62]], [0.86, [176, -84]], [1.05, [180, 60]]]), wrist: track(mt, [[0, -0.78], [0.24, -0.1], [0.33, -2.92, 1], [0.74, -2.92], [1.0, -1.32]]), fingers: F.hand.point, elbow: track(mt, [[0, [244, 6]], [0.24, [262, -150]], [0.33, [232, -164], 1], [0.74, [234, -160]], [0.86, [262, -60]], [1.05, [262, 40]]]), hold: 0, over: mt > 0.28 && mt < 0.82 ? 1 : 0, type: 0, grip: 1, stare: 0,
    }),
    roar: (mt, t) => ({ y: -12 + Math.sin(t * 27) * 3, turn: 0.1 + Math.sin(t * 5) * 0.04, size: 1.05, joy: 1, brow: [[10, 0.5], [10, 0.5]], hood: 0.9, ears: 0.4 + 0.4 * Math.sin(t * 27), mouth: { w: 38, l: -9, r: -12, top: 0, open: 44 + Math.sin(t * 27) * 5, tooth: 10, low: 0, tongue: 1, skew: 0, lip: 6 }, hand: [200, -146 + Math.sin(t * 13) * 6], tip: 0.5, spill: 0.7, pile: 0.8, type: 0, grip: 1, shoulders: -10, stare: 0 }),
    /* battery. and then, for the first time since Tuesday, sleep */
    dying: (mt, t) => {
      const k = smooth(0.56, 0.72, mt), z = smooth(1.9, 3, mt), br = Math.sin(t * 2.2) * 3 * smooth(0.9, 1.3, mt);
      return { y: track(mt, [[0, -6], [0.22, 0], [0.5, 10], [0.7, 150, 1], [0.8, 128], [0.92, 138]]) + br, x: 6 * k, turn: track(mt, [[0, 0.02], [0.5, 0.1], [0.7, 0.3, 1]]), open: 0.3, flat: smooth(0.1, 0.44, mt), brow: [[-2, -0.6], [-2, -0.6]], hood: 0, ears: smooth(0.1, 0.5, mt), mouth: { w: 18, l: 3, r: 3, top: 0, open: 9 * (1 - k), tooth: 0, lip: 6 }, hand: [186, -96 + 30 * k], tip: 0.5 * k, wrist: -1.3, type: 0, grip: 0, pile: Math.sin(clamp((mt - 0.64) * 1.6) * Math.PI), sink: 200 * z * z, stare: 0, zzz: smooth(0.95, 1.1, mt) };
    },
  };
  const KID_PART = { x: 'head', y: 'head', turn: 'head', size: 'head', open: 'eyes', slant: 'eyes', brow: 'eyes', joy: 'cut', cross: 'now', load: 'cut', flat: 'cut', blank: 'cut', slip: 'loose', lead: 'eyes', hood: 'loose', ears: 'loose', mouth: 'face', hand: 'hand', wrist: 'wrist', fingers: 'fingers', elbow: 'elbow', hold: 'now', tip: 'loose', crush: 'cut', spill: 'cut', over: 'now', pile: 'soft', type: 'soft', grip: 'soft', sink: 'soft', shoulders: 'body', stare: 'soft', cinch: 'face', esc: 'now', zzz: 'soft', nose: 'cut', sweat: 'soft', flop: 'loose' };
  const KID_TEMPO = { hurt: [3.4, 0, 1.6], crossed: [4, 0, 1.5], dread: [1.8, 0.2, 1.2], attack: [2.6, 0, 1.4], rattled: [1.8, 0.3, 1], windup: [1.2, 0.8, 1.15], roar: [1.5, 0.8, 1], dying: [1.8, 0.4, 1.3], shake: [0.9, 0.3, 1.2], nod: [0.9, 0, 1.3], idle: [0.92, 0.5, 1.15] };
  /* what happens to somebody who has been awake since Tuesday while he waits for you */
  const SHOW = ['shake', 'nod'], LAST = { shake: 2.8, nod: 2.3 }, WAIT = 3.4, ROUND = SHOW.reduce((n, k) => n + WAIT + LAST[k], 0);
  function stance(t, s) {
    if (s.mood !== K.was || s.moodT < K.wasT - 1e-4) { K.was = s.mood; K.held = K.has; if (s.mood === 'idle') K.turns++; } K.wasT = s.moodT;
    const idle = s.mood === 'idle' && !s.morph, calmly = !s.morph && (idle || s.mood === 'smug' || s.mood === 'think'), n = K.nerve(t, calmly ? s.load || 0 : 0); let m = s.mood, mt = s.moodT; K.show = false;
    if (idle && n < 0.25 && !(s.talk > 0.05)) { let u = mt % ROUND, i = K.turns; for (;;) { const k = SHOW[i++ % SHOW.length]; if (u < WAIT) break; u -= WAIT; if (u < LAST[k]) { m = k; mt = u; K.show = true; K.held = 'can'; break; } u -= LAST[k]; } }
    const p = K.pose(s, t, m, mt); K.has = p.hold > 0.5 ? 'can' : p.esc > 0.5 ? 'key' : ''; return worry(p, n, t);
  }
  /* s.load: there is something on the page and he did not put it there. a look, then the smile hangs, then he holds on to the last can */
  function worry(p, n, t) {
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.55) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.54 + 0.2 * b, 0.62 + 0.2 * b), c * 0.92), m = p.mouth, j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.4;
    return { ...p, x: lerp(p.x, -20, c), y: p.y - 3 * peek + 6 * c, turn: lerp(p.turn, -0.12, c), size: p.size * (1 - 0.05 * c), lead: F.mix(p.lead, [-0.1, 1.2, 1], peek), joy: a > 0.5 && peek > 0.4 || b > 0.4 ? 0 : p.joy, load: b > 0.4 ? 0 : p.load, open: lerp(p.open, 1.15, Math.max(b, peek * 0.5)), slant: lerp(p.slant, -0.05, b), brow: F.mix(p.brow, [[11 + 3 * c, -0.9], [12 + 3 * c, -0.9]], Math.max(b, a * peek * 0.5)), slip: F.mix(p.slip, [2, 12, 0.07], c), hood: lerp(p.hood, 0.55, b), ears: lerp(p.ears, 0.5 + 0.5 * c, b), mouth: { ...m, w: lerp(m.w, 26, b), l: lerp(m.l, 2 + 4 * c, b), r: lerp(m.r, 1 + 5 * c, b), open: lerp(m.open, 7 + 6 * c, b), skew: m.skew * (1 - b), grit: b > 0.4 ? 1 : m.grit, tooth: b > 0.4 ? 6 : m.tooth },
      hand: F.mix(p.hand, [112 + j, -58], c), elbow: F.mix(p.elbow, [246, 24], c), tip: lerp(p.tip, 0.1, c), crush: c > 0.7 ? 1 : p.crush, type: p.type * (1 - b), grip: Math.max(p.grip, c), sweat: b, shoulders: p.shoulders - 14 * c, pile: Math.max(p.pile, 0.4 * c), stare: p.stare * (1 - a) };
  }
  const PALM = { fill: PAPER, ink: INK, nail: INK, hi: PAPER }, WARM = { fill: C.pale, ink: INK, nail: C.hot, hi: C.pale }, INKY = { fill: INK, ink: INK, nail: INK, hi: INK };

  function buildChip() {
    seed(140100); K = { look: F.gaze(240), sprites: [], nerve: late(7, 1), was: null, wasT: 0, has: 'can', held: 'can', turns: 0, show: false, dragX: late(12, 0.24), dragY: late(15, 0.26) };
    K.pose = mover(KID.idle, fetching(KID, () => K.held, (p) => (p.hold === 0 ? (p.esc ? 'key' : '') : 'can'), (p, h) => ({ ...p, hold: h === 'can' ? 1 : 0, esc: h === 'key' ? 1 : 0 }), (p, k) => ({ ...p, hand: F.mix(p.hand || KID.idle.hand, [184, 74], k), elbow: F.mix(p.elbow || KID.idle.elbow, [262, 60], k) })), KID_PART, KID_TEMPO);
    const spr = (draw, box, o) => { const q = F.sprite(draw, box, o); K.sprites.push(q); return q; };
    // the hood: one black tent with a face in it. head space
    K.hood = blot('-150,150! -146,90 -128,40 -124,-20 -112,-80 -78,-132 -34,-162 14,-172! 62,-150 100,-104 122,-48 126,12 134,60 152,104 158,150! 40,196 -40,196', { rough: 1, step: 5 });
    K.hoodLn = all(['-134,96,1 -118,30,5 -114,-30,4 -96,-86,1', '-60,-138,.6 -22,-156,4.4 14,-160,3 40,-150,.6', '104,-88,1 118,-36,4.6 120,20,4 136,84,1', '-104,-20,.5 -100,20,3 -112,64,.6', '108,8,.5 106,44,2.6 118,80,.5'], brush, { rough: 0.6 });
    K.mouthOf = form('-78,40 -90,-10 -82,-66 -52,-108 0,-122 54,-108 86,-64 90,-8 76,42 44,82 0,98 -46,82', { w: [3.4, 7.5], shade: -1.4, rough: 0.7 });
    // his face, lit from below by whatever is on the screen
    K.face = form('-60,-60 -66,-6 -56,40 -30,72 0,82 30,72 58,38 66,-8 60,-60 0,-90', { w: [1.4, 3.6], shade: 0.6 });
    K.dusk = blot('-90,-120! 90,-120! 90,-6! 70,-14 52,-8 36,-20! 20,-10 4,-22! -14,-10 -30,-20! -50,-8 -70,-16 -90,-4!', { rough: 1 }); K.duskFe = feather('-66,-14 -30,-18 0,-18 36,-18 66,-12', { n: 22, len: [10, 28], w: 6, dir: Math.PI / 2, flat: 1 });
    K.side = blot('54,-30! 44,10 54,32 30,56 18,90! 100,90! 100,-30!', { rough: 0.8 }); K.sideFe = feather('48,-4 50,30 28,56 18,80', { n: 12, len: [7, 18], w: 5, dir: Math.PI - 0.2 });
    K.nose = merge(blot('3,-4! 10,10 16,24 12,32 1,33! 7,26 1,12!', { rough: 0.4 }), brush('-9,28,.7 -5,33,2.6 3,34,1.6 9,33,2.6 14,29,.8', { rough: 0.3 }));
    K.bags = all(['-50,26,.5 -34,33,3 -16,27,.5', '-46,34,.4 -34,39,2 -22,35,.4', '18,27,.5 36,33,3 50,25,.5', '24,35,.4 36,39,2 46,34,.4'], brush, { rough: 0.3 });
    // the headset. it came with ears. he has stopped explaining
    K.band = merge(brush('-122,-26,15 -112,-92,15 -66,-150,17 6,-178,18 76,-154,17 116,-96,15 126,-28,15', { rough: 0.7 })); K.bandIn = brush('-120,-26,6 -110,-90,6 -64,-146,7 6,-173,8 74,-150,7 113,-94,6 124,-28,6', { rough: 0.5 });
    K.ear = form('-34,12! -30,-26 -12,-66! 14,-46 34,-14! 22,2 -6,8!', { w: [3, 6], rough: 0.7 }); K.earIn = blot('-18,2! -17,-22 -9,-44! 8,-30 20,-12! 10,-4 -4,0!', { rough: 0.6 });
    K.cup = form('-19,-34 -24,0 -19,36 0,44 19,36 24,0 19,-34 0,-42', { w: [3, 6], rough: 0.6 }); K.cupIn = blot('-9,-22 -13,2 -9,24 1,30 11,24 14,2 10,-22 1,-28', { rough: 0.5 });
    // body, scene space
    K.torso = blot('-214,60! -206,-10 -176,-56 -120,-86 -60,-96 60,-96 122,-84 180,-52 208,-8 216,60!', { rough: 1.2 });
    K.torsoLn = all(['-172,-46,.6 -190,-8,5 -196,40,2', '-134,-74,.6 -150,-34,4 -146,40,1', '176,-42,.6 190,-6,5 196,40,2', '136,-70,.6 148,-30,4 142,40,1', '-60,-60,.6 -84,-20,3.4 -88,40,.8', '64,-58,.6 84,-18,3.4 88,40,.8'], brush, { rough: 0.8 });
    K.usb = spr((g) => { g.fillStyle = INK; g.fillRect(-13, -4, 26, 26); g.fillRect(-10, 20, 20, 20); g.fillStyle = PAPER; g.fillRect(-9, 0, 18, 18); g.fillRect(-6, 20, 12, 16); g.fillStyle = INK; g.fillRect(-3.4, 25, 2.6, 5); g.fillRect(1, 25, 2.6, 5); }, [-15, -6, 15, 42], { still: true });
    K.can = [0, 1, 2, 3].map((n) => { const k = n % 2, tin = n > 1 ? C.accent : PAPER; return spr((g) => {
      seed(140500 + k); const f = form(k ? '-18,-30! 0,-33 19,-28! 11,-8! 20,4 13,16! 19,33! 0,37 -18,32! -11,14! -20,2 -12,-12!' : '-17,-34! 0,-37 18,-34! 20,-28! 20,30! 16,38! 0,41 -16,38! -19,30! -19,-28!', { w: [2.4, 5.4], rough: 0.6 }); f.draw(g, tin, INK);
      f.within(g, () => { blot('10,-44! 8,0 12,44! 40,44! 40,-44!').fill(g, INK); g.fillStyle = INK; g.fillRect(-24, -28, 50, 3); g.fillRect(-24, 27, 50, 3); blot('4,-24! -13,4! -2,3! -8,25! 9,-3! -1,-2! 10,-24!', { rough: 0.4 }).fill(g, INK); });
    }, [-28, -44, 30, 48]); });
    K.mitt = blot('-168,-52! -126,-52 -98,-47 -30,-41 34,-27 62,-10 60,4! 44,3 34,12! 18,0 6,-1 -4,13! -22,0 -36,0 -48,14! -64,2 -80,1 -92,12! -106,0 -126,14 -168,24!', { rough: 0.7 }); K.knit = all(['-112,-30,.6 -98,-34,3.4 -84,-30,.6', '-70,-30,.6 -56,-34,3.4 -42,-29,.6', '-28,-27,.6 -14,-30,3.4 0,-25,.6', '14,-20,.6 26,-20,3.4 38,-14,.6', '-92,-14,.6 -78,-18,3.4 -64,-14,.6', '-48,-14,.6 -34,-17,3.4 -20,-13,.6', '-6,-12,.6 6,-14,3.4 20,-9,.6'], brush, { rough: 0.3 });
    K.bug = bugParts(140600, PAPER, INK, PAPER); K.bugLoud = { ...K.bug, shell: C.accent };
  }

  const LEAN = 7.7, SAYS = [['YOU', 'LOSE'], ['NICE', 'TRY!']];          // so often he leans in and lets the glasses talk
  /* what his glasses are showing. x, y centre of the lens, w, h half sizes */
  function lens(g, t, x, y, w, h, side, p, o, [PAPER, INK]) {                    // the two colours the picture is made of. the lids are black either way
    const u = 6, box = [x - w, y - h, x + w, y + h], tq = Math.floor(t * 10) / 10, lit = o.lit;
    const flat = clamp(p.flat), k = flat < 0.5 ? lerp(1, 0.07, flat * 2) : 0.07, m = flat < 0.5 ? 1 : 1 - (flat - 0.5) * 2;
    g.fillStyle = flat > 0.02 ? C.ink : lit > 0.3 ? o.glow : PAPER; g.fillRect(x - w, y - h, w * 2, h * 2);
    if (flat > 0.02) { g.fillStyle = PAPER; bar(g, box, x - w * m, y - h * k, x + w * m, y + h * k); return; }
    if (lit > 0.3) { g.fillStyle = INK; bar(g, box, x - 5, y - 9, x + 5, y + 9); return; }
    if (p.blank > 0.5) { g.fillStyle = INK; const q = clamp((t % 2.2) / 0.34) * 2 - 1; g.save(); g.beginPath(); g.rect(x - w, y - h, w * 2, h * 2); g.clip(); g.beginPath(); for (const [a, b] of [[q * 90 - 8, 5], [q * 90 + 6, 13]]) { g.moveTo(x + a, y - h); g.lineTo(x + a + b, y - h); g.lineTo(x + a + b - 22, y + h); g.lineTo(x + a - 22, y + h); } g.fill(); g.restore(); return; }
    if (o.lean > 0.35) { const w = SAYS[Math.floor(t / LEAN) % 5 === 3 ? 1 : 0][side < 0 ? 0 : 1], q = w.length > 3 ? 3.7 : 4; type(g, box, w, x - (w.length * 2 - 0.5) * q, y - 10, q, INK); return; }
    const c = { white: INK, dim: PAPER, pupil: PAPER }; if (p.nose > 0.5) { const q = x - side * 17; g.fillStyle = INK; bar(g, box, q - 9, y - 3, q + 9, y + 15); g.fillStyle = PAPER; bar(g, box, q - 5.4, y + 0.6, q + 0.6, y + 6.6); g.fillStyle = C.ink; bar(g, box, x - w, y - h, x + w, y - h + 6); return; }
    if (p.joy > 0.5 || p.cross > 0.5 || p.load > 0.5) {
      if (p.load > 0.5) { const q = Math.floor(t * 6 + (side > 0 ? 3 : 0)) % 6; g.fillStyle = INK; for (let i = 0; i < 3; i++) { const z = q === i ? 7 : 4.6; bar(g, box, x + (i - 1) * 17 - z, y - z - (q === i ? 3 : 0), x + (i - 1) * 17 + z, y + z - (q === i ? 3 : 0)); } return; }          // the three dots of somebody who is still typing
      if (p.cross > 0.5) { g.fillStyle = INK; for (let i = -2; i < 3; i++) { const q = side * (Math.abs(i) * 6 - 6); bar(g, box, x + q - 5, y + i * 6 - 3, x + q + 5, y + i * 6 + 3); } return; }
      pixelEye(g, box, 5, { x, y: y + 2, r: 4, joy: 1, cross: 0, load: 0, open: 1, slant: 0, look: o.look, pupil: 0.3 }, c, t); return;
    }
    const open = p.open * (1 - o.shut), lid = y - h + Math.round((1 - Math.min(1, open)) * h * 2 / 3) * 3;                     // lids are two black bars and a bad night
    const px = x + Math.round(o.look.x * 3.2) * u, py = y + Math.round(o.look.y * 1.6) * u, r = open > 1 ? 4 : 9; g.fillStyle = INK; bar(g, box, px - r, Math.max(lid, py - r), px + r, py + r); if (r > 5) { g.fillStyle = PAPER; bar(g, box, px - r + 2.6, Math.max(lid, py - r + 2.6), px - r + 8, py - r + 8); }
    g.fillStyle = C.ink; const n = 10; for (let i = 0; i < n; i++) { const q = lid + Math.round(p.slant * side * -(i - n / 2) * 1.6 / 3) * 3; bar(g, box, x - w + i * w * 2 / n, y - h, x - w + (i + 1) * w * 2 / n + 0.5, q); }
  }

  function student(g, t, s) {
    klass = true;
    const p = stance(t, s), calm = s.calm ? 0 : 1, lean = s.mood === 'idle' && !s.morph && !K.show ? F.beat(t, LEAN, 3.2, 0.3, 0.12, 1) * p.stare * calm : 0, lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, still = 1 - lean, breath = Math.sin(t * 1.2) * still, sway = Math.sin(t * 0.5) * still;
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, p.sink - 8 * blow);
    pyramid(g, t, p, blow, calm);
    // ---- body: a hoodie that has given up
    g.save(); g.translate(0, breath * -2.4 + p.shoulders); K.torso.fill(g, INK); wash(g, HOODIE, PAPER, C.hot, (c) => K.torsoLn.fill(g, c));
    g.restore();
    // ---- head
    const see = K.look(s, t, 0, -186), hx = p.x + sway * 2.4 + see.x * 3 * still, hy = -180 + p.y - breath * 1.6 + lean * 10 - s.beat * 3, size = 0.93 * p.size * (1 - blow * 0.05) * (1 + lean * 0.1), turn = (p.turn + sway * 0.02) * still * (1 - lit) - lean * 0.09;
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size);
    const lagX = clamp((K.dragX(t, hx) - hx) / 40, -1, 1) * calm, lagY = clamp((K.dragY(t, hy) - hy) / 40, -1, 1) * calm;        // whatever is loose arrives later
    const back = p.hood + lagY * 0.5, wh = (x, y, o) => { const d = clamp((-y - 20) / 150); o[0] = x * (1 + d * 0.02 * Math.sin(t * 1.1)) + (Math.sin(t * 0.8 + y * 0.02) * 2 + lagX * 16) * d; o[1] = y + d * (back - 0.2) * 14; };
    const flick = t % 5.3 < 0.24 ? Math.sin(t * 40) * 0.2 : 0;
    for (const d of [-1, 1]) at(g, d * 92, -118 + back * 4, d * (0.36 + p.ears * 0.75 * (d > 0 ? 1 - p.flop * 0.9 : 1) + lit * -0.16) + (d > 0 ? flick : 0) + lagX * 0.5 - d * lagY * 0.4, 1.06, () => { g.save(); g.scale(d, 1); wash(g, EARS, PAPER, C.accent, (c) => { K.ear.draw(g, INK, c); K.earIn.fill(g, c); }); g.restore(); });
    K.hood.fill(g, INK, wh); wash(g, EARS, PAPER, C.accent, (c) => K.band.fill(g, c)); K.bandIn.fill(g, INK); wash(g, HOODIE, PAPER, C.hot, (c) => K.hoodLn.fill(g, c, wh));
    for (const d of [-1, 1]) at(g, d * 126 + 2, 6, d * 0.06, 1, () => { wash(g, EARS, PAPER, C.accent, (c) => K.cup.draw(g, c, INK)); K.cupIn.fill(g, INK); if (Math.floor(t * 2 + (d > 0 ? 0.5 : 0)) % 2) dot(g, 1, 2, 5, 5, tint(EARS, PAPER, C.hot)); });
    const cn = p.cinch, hole = cn < 0.02 ? undefined : (x, y, o) => { const k = 1 - 0.36 * cn, a = Math.atan2(y - 8, x), w = 1 + 0.08 * cn * Math.sin(a * 9 + 0.5); o[0] = x * k * w; o[1] = 8 + (y - 8) * k * w; };
    wash(g, HOODIE, PAPER, C.hot, (c) => K.mouthOf.draw(g, INK, c, hole));
    const m = { ...p.mouth }; m.open += s.talk * 12 * Math.abs(Math.sin(t * 12)) + lit * 14; if (lean) { m.w += 8 * lean; m.l -= 7 * lean; m.r -= 10 * lean; m.skew *= 1 - lean; }
    const drop = Math.max(0, m.open - 8) * 0.9, jaw = (x, y, o) => { const k = smooth(24, 80, y); o[0] = x * (1 - drop * 0.0016 * k); o[1] = y + drop * k; };
    K.mouthOf.within(g, () => {
      if (hole) { g.translate(0, 4 * cn); g.scale(1 - 0.1 * cn, 1 - 0.1 * cn); }
      wash(g, SKIN, [PAPER, INK], [C.pale, C.hot], ([a, b]) => { K.face.draw(g, a, INK, jaw); K.face.within(g, () => { K.side.fill(g, b, jaw); K.sideFe.fill(g, b, jaw); g.save(); g.translate(0, -50 - back * 14 + lit * 46); K.dusk.fill(g, INK); K.duskFe.fill(g, INK); g.restore(); }, jaw); });
      K.bags.fill(g, INK);
      // his actual eyes. rarely seen
      if (Math.abs(p.slip[1]) > 12) for (const d of [-1, 1]) { dot(g, d * 33, -14, 16, 15, INK); dot(g, d * 33, -13, 13, 12.4, PAPER); if (p.cross > 0.5) line(g, [[d * 22, -9, 1.4], [d * 34, -4, 4.6], [d * 44, -9, 1.2]], INK); else dot(g, d * 33 + see.x * 5, -14 + see.y * 3, 3.6, 3.6, INK); }
    }, hole);
    if (hole) {                                                       // a drawstring bag with a boy in it. what stuck out sticks out. the pleats start where the edge goes in
      const pleat = tint(HOODIE, PAPER, C.hot); for (let i = 0; i < 9; i++) { const a = (i * TAU - Math.PI / 2 - 0.5) / 9, c = Math.cos(a), d = Math.sin(a), r = (1 - 0.4 * cn) / Math.hypot(c / 90, d / (d < 0 ? 128 : 90)), at2 = (n, b) => [Math.cos(a + b) * (r + n), 8 + Math.sin(a + b) * (r + n)], l = (44 + 16 * hash(i * 3)) * cn; line(g, [[...at2(0, 0), 8 * cn], [...at2(l * 0.45, 0.06), 5.4 * cn], [...at2(l, 0.2), 0.6]], pleat); }
    }
    if (cn < 0.5) K.nose.fill(g, INK);
    if (cn < 0.5) { g.save(); g.translate(2, 56); F.mouth(g, m, { ink: INK, teeth: PAPER, tongue: PAPER }, { n: 6 }); if (m.open > 9 && m.tooth) { g.fillStyle = INK; const y = m.top + (m.l + m.r) * 0.2 + 7, w = m.w * 0.72; line(g, [[-w, (m.l + y) * 0.6, 1.4], [0, y, 2.2], [w, (m.r + y) * 0.6, 1.4]], INK); for (let i = -2; i < 3; i++) g.fillRect(i * w * 0.4 - 2.6, y - 2.6 + (i * i) * 0.14 * (i < 0 ? m.l : m.r), 5, 5); } else line(g, [[-9, m.top + m.open + 10, 0.4], [2, m.top + m.open + 13, 2.6], [13, m.top + m.open + 10, 0.4]], INK); if (m.r < 0) line(g, [[m.w + 4, m.r - 8, 0.5], [m.w + 8, m.r, 3], [m.w + 4, m.r + 8, 0.5]], INK); g.restore(); }
    // ---- glasses
    const shut = lit > 0 || lean > 0.1 || p.esc > 0.1 ? 0 : F.blink(t, 5.2) > 0.3 ? 1 : 0, look = { x: lerp(see.x, p.lead[0], p.lead[2]), y: lerp(see.y, p.lead[1], p.lead[2]) }, info = { lit, glow: s.glow || PAPER, lean, shut, look };
    at(g, p.slip[0], -5 + p.slip[1], p.slip[2], (1 + lean * 0.05) * (1 - 0.05 * cn), () => {
      wash(g, GLASS, [PAPER, INK, PAPER], [C.deep, C.pale, C.pale], (c) => { for (const d of [-1, 1]) { const x = d * 36; g.fillStyle = INK; g.fillRect(x - 35, -26, 70, 52); g.fillStyle = c[2]; g.fillRect(x - 32.6, -23.6, 65.2, 47.2); g.fillStyle = INK; g.fillRect(x - 30.6, -21.6, 61.2, 43.2); lens(g, t, x, 0, 28, 19, d, p, info, c); } });
      g.fillStyle = PAPER; g.save(); g.rotate(-0.14); g.fillRect(-9, -13, 18, 15); g.restore(); g.fillStyle = INK; g.fillRect(-10, -5, 20, 2); g.fillRect(-9, 0, 18, 1.6);          // tape
    });
    if (cn < 0.3 && lit < 0.5) for (const [i, d] of [[0, -1], [1, 1]]) F.brow(g, d * 38 + p.slip[0] * 0.3, -14, { up: p.brow[i][0], ang: p.brow[i][1], arch: 0.3, w: 0.95, s: 0.92, flip: -d }, INK);
    if (p.sweat > 0.3) { const q = (t * 0.5) % 1, k = Math.min(1, q * 6) * smooth(0.3, 0.7, p.sweat); F.drop(g, -57, 24 + q * q * 46, 7.5 * k, Math.PI / 2, tint(SKIN, PAPER, C.pale), INK); }
    if (cn > 0.5) { const w = Math.sin(t * 30) * 1.4 * calm; dot(g, 3 + w, 33, 15, 13, INK); dot(g, 3 + w, 32, 12, 10.4, PAPER); dot(g, -2 + w, 37, 2.8, 2, INK); dot(g, 8 + w, 37, 2.8, 2, INK); line(g, [[-15, 57, 1], [-5, 53, 5.4], [9, 54, 5.4], [20, 59, 1]], INK); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-36 + p.slip[0], -5 + p.slip[1], 25], [36 + p.slip[0], -5 + p.slip[1], 25]], mouth: [2, 56, Math.max(24, m.w)], chin: [2, 84 + drop], brow: [0, -58, 48], top: [0, -128, 74, 56], k: 0.92 });
    g.restore();
    if (hy < -112) at(g, 0, breath * -2.4 + p.shoulders, 0, 1, () => type(g, [-60, -60, 60, 60], ':(', -21, -42, 6.6, tint(HOODIE, PAPER, C.accent)));          // not when he is asleep on it
    // drawstrings. they fit in the wall
    for (const d of [-1, 1]) { const x = d * 47, w = Math.sin(t * 1.5 + d) * 5 + noise1(t * 20, d + 5) * 9 * p.pile + lagX * 34, y0 = hy + (104 + 26 * cn) * size; const x0 = hx + d * (40 - 22 * cn), y1 = hy + 74 - 8 * cn; line(g, [[x0, y1, 8], [x + d * 6, y0, 9], [x + w * 0.5, y0 + 26, 8]], INK); line(g, [[x0, y1, 3.6], [x + d * 6, y0, 4.4], [x + w * 0.5, y0 + 26, 4]], tint(HOODIE, PAPER, C.pale)); at(g, x + w * 0.5, y0 + 26, -w * 0.02, 0.86, () => K.usb.draw(g)); }
    if (p.zzz > 0.05) for (let i = 0; i < 3; i++) { const u = (t * 0.42 + i / 3) % 1, z = (4 + 7 * u) * p.zzz * Math.min(1, (1 - u) * 5); g.save(); g.translate(hx + 62 + u * 96 + Math.sin(u * 7) * 10, hy - 96 - u * 130); g.rotate(0.14 * Math.sin(u * 6)); for (const q of [-2, 2]) { type(g, [-99, -99, 99, 99], 'Z', -z * 1.5 + q, -z * 2.5, z, PAPER); type(g, [-99, -99, 99, 99], 'Z', -z * 1.5, -z * 2.5 + q, z, PAPER); } type(g, [-99, -99, 99, 99], 'Z', -z * 1.5, -z * 2.5, z, INK); g.restore(); }
    if (s.mood === 'crossed' && K.held === 'can' && s.moodT > 0.03 && s.moodT < 0.7) { const u = s.moodT - 0.03; at(g, 156 - u * 60, -98 - 330 * u + 1150 * u * u, 0.1 - u * 7, 1.14, () => K.can[tint(CANS, 0, 2)].draw(g)); }          // that was a full one
    arm(g, t, s, p, breath, p.over < 0.5 ? 0 : 1);
    g.restore();
  }
  /* ten cans. he counted. four, three, two, one */
  function pyramid(g, t, p, blow, calm) {
    const sw = p.pile * calm; let k = 0;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) { const x = -222 + r * 20 + i * 40, y = -26 - r * 65, w = Math.sin(t * (2 + sw * 9) + k) * (0.012 + 0.05 * sw) * (r + 1), top = r === 3, dx = Math.sin(t * (1.1 + sw * 8)) * (1 + sw * 5) * r * 1.4; at(g, x + dx, y - (top ? Math.abs(Math.sin(t * 14)) * 9 * sw : 0) - blow * r * 7, w + (top ? 0.16 * Math.sin(t * 1.7) : 0), 1, () => wash(g, CANS, 0, 2, (c) => K.can[c === 2 ? 2 : 0].draw(g))); k++; }
  }
  function arm(g, t, s, p, breath, part) {
    const x = p.hand[0] + Math.sin(t * 0.7) * 2, y = p.hand[1] - breath * 2, a = p.wrist, c = Math.cos(a), d = Math.sin(a), ex = p.elbow[0], ey = p.elbow[1];
    // two bones: out of the shoulder, round the elbow, down to the wrist. over the page only the lower one is over the page
    const line1 = tint(HOODIE, PAPER, C.hot), W = 78, over = p.over > 0.5, dx = 190 - ex, dy = -34 - ey, len = Math.hypot(dx, dy) || 1, folds = (list, k) => (q, u, N) => { for (const [i, w] of list) if (u[i]) line(q, [[u[i][0] - N[i][0] * k, u[i][1] - N[i][1] * k, 0.6], [u[i][0] + 5, u[i][1] + 3, w], [u[i][0] + N[i][0] * k * 0.8, u[i][1] + N[i][1] * k * 0.8, 0.6]], line1); };
    if (part !== 2) tube(g, [[190, -34, 74], [190 - dx * 0.5 + 6, -34 - dy * 0.5 - 4, 82], [ex, ey, W]], INK, { w: [2, 4], ink: line1, round: 1 });
    if (part !== 2) dot(g, 178, -26, 44, 40, INK);                          // it grows out of the hoodie, it is not screwed on
    if (part === 1) return;
    tube(g, [[ex, ey, W], [lerp(ex, x - d * 16, 0.5) + 6, lerp(ey, y + c * 16, 0.5) + 3, 68], [x - d * 16, y + c * 16, 48]], INK, { w: [2, 4], ink: line1, round: 1, blunt: 0.3, inside: folds([[3, 3.4], [6, 4], [9, 3]], 28) });
    if (!over) tube(g, [[ex, ey, W + 0.5], [ex + dx / len * 34, ey + dy / len * 34, W + 1]], INK, { w: [0, 0], round: 1 });
    at(g, x - d * 12, y + c * 12, a, 1, () => { g.fillStyle = tint(HOODIE, PAPER, C.accent); g.fillRect(-25, -6, 50, 15); g.fillStyle = INK; for (let i = 0; i < 6; i++) g.fillRect(-22 + i * 8, -4, 3.6, 11); });
    const prop = p.hold > 0.97 ? () => at(g, 4, -40, -a + p.tip, 1.14, () => { g.translate(0, p.crush > 0.6 ? -4 : -12);
      if (p.crush < 0.6) { line(g, [[2, -34, 7], [0, -58, 7], [-16, -74, 6]], INK); line(g, [[2, -34, 3], [0, -58, 3], [-16, -74, 2.6]], PAPER); }
      K.can[(p.crush > 0.6 ? 1 : 0) + tint(CANS, 0, 2)].draw(g); if (p.spill > 0.3) for (let i = 0; i < 6; i++) { const u = (t * 1.9 + i / 6) % 1, q = -1.2 + hash(i * 5) * 0.9; F.drop(g, Math.cos(q) * 70 * u, -36 + Math.sin(q) * 80 * u + 110 * u * u, (6 - i * 0.4) * (1 - u * 0.4), Math.PI / 2 + q * 0.3, PAPER, INK); }
    }) : p.esc > 0.05 ? () => at(g, 2, -98, -a - 0.06, p.esc, () => {                // he has pressed it nine times
      const n = Math.max(0, Math.sin(t * 38)) * 5; g.fillStyle = INK; g.beginPath(); g.moveTo(-58, -46); g.lineTo(58, -48); g.lineTo(74, 46); g.lineTo(-74, 48); g.closePath(); g.fill(); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = PAPER; g.stroke();
      g.save(); g.translate(0, n - 5); g.fillStyle = PAPER; g.beginPath(); g.moveTo(-50, -42); g.lineTo(50, -44); g.quadraticCurveTo(57, -44, 58, -36); g.lineTo(62, 22); g.quadraticCurveTo(62, 30, 54, 30); g.lineTo(-54, 32); g.quadraticCurveTo(-62, 32, -62, 24); g.lineTo(-58, -36); g.quadraticCurveTo(-57, -42, -50, -42); g.fill(); type(g, [-90, -90, 90, 90], 'ESC', -44, -26, 8, INK); g.restore();
    }) : null;
    at(g, x, y, a, 1, () => wash(g, SKIN, PALM, WARM, (c) => F.hand(g, p.fingers, c.fill ? c : INKY, { long: 1.1, slim: 0.96, shade: false, prop })));
  }
  function studentHand(g, t, s) {
    const p = stance(t, s), q = corner(112, -10), w = p.type, tap = (i) => { if (w < 0.3) return 0; const n = Math.floor(t * 7 * Math.min(2, Math.max(0.8, w))), busy = w > 2 || n % 23 < 15; return busy && Math.floor((hash(n * 7) * 0.5 + 0.5) * 4) === i ? 1 : 0; };        // he types on everything
    g.save(); if (p.sink) g.translate(-p.sink * 0.6, p.sink * 0.2);
    wash(g, SKIN, PALM, WARM, (c) => F.grip(g, q.x, q.y, c.fill ? c : INKY, {
      s: 0.62, slim: 0.76, claws: 0.8, drum: tap, lift: s.lift, press: p.grip + s.hurt,
      arm: () => { tube(g, [[-380, 12, 128], [-240, -8, 118], [-128, -20, 92]], INK, { w: [2, 5], ink: tint(HOODIE, PAPER, C.hot), inside: (c) => { for (const x of [-300, -250, -205]) line(c, [[x, -70, 0.6], [x + 22, -20, 5], [x + 6, 40, 0.8]], tint(HOODIE, PAPER, C.hot)); } }); g.fillStyle = tint(HOODIE, PAPER, C.accent); g.fillRect(-143, -66, 17, 92); g.fillStyle = INK; for (let i = 0; i < 8; i++) g.fillRect(-141, -62 + i * 11, 13, 5); },
      over: () => {                                                      // half a glove, all winter
        K.mitt.fill(g, INK); K.knit.fill(g, tint(HOODIE, PAPER, C.accent));
      },
    }));
    if (p.over >= 0.5) { if (s.moodT > 0.32) enter(g, s.moodT - 0.32, p); arm(g, t, s, p, 0, 2); }
    g.restore();
  }
  /* the last key he will need */
  function enter(g, u, p) {
    const z = u < 0.05 ? 1.25 : 1; g.save(); g.translate(8, 34); at(g, p.hand[0] - 16, p.hand[1] + 98, -0.03, z, () => { g.fillStyle = INK; g.fillRect(-62, -20, 130, 50); g.fillStyle = PAPER; g.fillRect(-56, -16, 112, 32); words(g, 'ENTER', 0, 11, 28, INK); });
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.2, l = 76 + 24 * hash(i * 5); if (u < 0.3) line(g, [[p.hand[0] - 16 + Math.cos(a) * 74, p.hand[1] + 98 + Math.sin(a) * 40, 0.8], [p.hand[0] - 16 + Math.cos(a) * (l + 8), p.hand[1] + 98 + Math.sin(a) * (l * 0.62), 7 * (1 - u * 3)], [p.hand[0] - 16 + Math.cos(a) * (l + 34), p.hand[1] + 98 + Math.sin(a) * (l * 0.9), 0.6]], INK); }
    g.restore();
  }

  /* ================================================================ NETWORK */
  const rack = (g, x, w, top, ink, lit) => { g.fillStyle = ink; g.fillRect(x, top, w, 80 - top); const Q = rnd(Math.round(x * 3 + w)); for (let y = top + 12; y < 0; y += 17) { g.fillStyle = lit; const n = 1 + Q() * 4 | 0; for (let i = 0; i < n; i++) if (Q() < 0.7) g.fillRect(x + 8 + i * 11, y, 6, 4); if (Q() < 0.5) g.fillRect(x + w - 26, y, 18, 3); } };
  function dialog(g, x, y, w, h, bar1) { g.fillStyle = C.ink; g.fillRect(x - 4, y - 4, w + 10, h + 11); g.fillStyle = C.pale; g.fillRect(x, y, w, h); g.fillStyle = bar1; g.fillRect(x + 3, y + 3, w - 6, 15); g.fillStyle = C.ink; g.fillRect(x + w - 17, y + 5, 11, 11); }
  function paintNet(g, v, red) {
    seed(143100 + red * 50); g.fillStyle = red ? C.hot : C.deep; g.fillRect(-500, -520, 1000, 540);
    const Q = rnd(143 + red); g.fillStyle = C.ink;
    for (let y = -432; y < 0; y += 22) for (let x = -400 + Q() * 30; x < 380;) { const l = 10 + Q() * 60; if (Q() < 0.72) g.fillRect(x, y, l, red ? 7 : 4); x += l + 12; }
    for (const [x, w, top] of [[-420, 70, -300], [-356, 46, -208], [-250, 60, -330], [356, 74, -320], [300, 60, -230], [214, 70, -344], [-60, 60, -400], [70, 80, -392]]) rack(g, x, w, top, C.ink, red ? C.accent : C.hot);
    if (!red) for (let i = 0; i < 6; i++) dialog(g, 262 + i * 13, -372 + i * 11, 118, 70, C.hot);                    // somebody dragged it
    g.fillStyle = C.ink; g.fillRect(-500, 0, 1000, v.b + 20);
  }
  function buildNet() { W = { sprites: [] }; L.blue = Stage.layer((g, v) => paintNet(g, v, 0), 0); L.red = Stage.layer((g, v) => paintNet(g, v, 1), 0); }
  function world(g, t, s) {
    klass = false; const e = s.enraged;
    if (e > 0 || s.hp < 0.7) { if (L.red.dirty) L.red.paint(); else if (B.late.length) B.late.shift().bake(); }          // phase two is painted a piece at a time, in a quiet moment before it is needed
    lay(g, e >= 0.45 ? L.red : L.blue);
    g.fillStyle = e > 0.5 ? C.ink : C.accent; const v = Stage.view, w = Math.min(400, v.r + 10);
    for (let i = 0; i < 26; i++) { const x = Math.round(hash(i * 9) * w / 12) * 12, y = Math.floor(((t * (90 + 60 * (hash(i) + 1)) + i * 71) % 430) / 12) * 12 - 420; g.fillRect(x, y, 6, 6); g.fillRect(x, y - 12, 6, 6); if (i % 2) g.fillRect(x, y - 24, 6, 6); }
  }

  /* ================================================================ BLUE SCREEN
     Two eyes and a grin are lit. Everything they are plugged into is black, so that you look where it wants you to.
     The wall hangs from 0,0 of the scene. Each monitor: kind, x, y, screen w, h, turn, casing.
     A pose is plain numbers, so any two moods blend. Whatever is ON a screen changes nine times a second and no oftener; the furniture moves smoothly.
       x y turn size     jolt how far the monitors are knocked out of line     off how many have gone dark, in the order of OFF
       open [l, r], slant + angry, pupil share, joy, cross, load: what the two big screens show      lead looks elsewhere      brow [up, slant]: two error messages
       mouth w up open wave skew       red 0 .. 1 the screens turn, one after another      tray  the disc drive sticks its tongue out
       cap   the key it carries: x, y, turn, size       key which letter: KEYS       over the arms are over the page
       away  0..1 the hand on the page is reeled in. It has two, so CTRL is pressed with this one: ctrlAt x, y, turn. Below the desk it is not there
       jaw drops the bottom row      alert pop-ups      grip, sink
       nose 0..1 both eyes on the thing on its nose      sweat 0..1 one drop, in pixels      sure 1 it carries a question with one answer      sad 0..1 the two big screens show the oldest face in computing      trail 0..9 windows that did not redraw */
  const KEYS = ['Z', 'L', '?', '!', 'Z'];
  const BLUE = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, jolt: 0, off: 0, nose: 0, away: 0, sweat: 0, open: [0.86, 0.62], slant: 0.14, pupil: [0.36, 0.38], joy: 0, cross: 0, load: 0, lead: [0, 0, 0], brow: [[0, 0.06], [0, 0.02]],
      mouth: { w: 150, up: 30, open: 44, wave: 0, skew: 0.4 }, red: 0, tray: 0, cap: [190, -128, 0.08, 0.94], toss: 1, key: 0, ctrlAt: [-150, 130, 0], over: 0, jaw: 0, alert: 0, grip: 0, sink: 0, stare: 1, sure: 0, sad: 0, trail: 0,
    },
    /* have a letter */
    smug: (mt, t) => ({ y: -6, turn: 0.03, joy: 1, brow: [[10, -0.12], [16, -0.16]], mouth: { w: 162, up: 40, open: 40 + 8 * (Math.floor(t * 8) % 2), wave: 0, skew: 0 }, cap: [186, -196 + 6 * (Math.floor(t * 4) % 2), -0.16, 1.16], toss: 0, key: 1, tray: 1, stare: 0 }),
    think: (mt, t) => ({ turn: -0.03, load: 1, brow: [[14, -0.2], [-2, 0.2]], mouth: { w: 74, up: 0, open: 8, wave: 0, skew: 0 }, cap: [120, -52, -0.12 + 0.1 * (Math.floor(t * 3) % 2), 0.94], toss: 0, key: 2, stare: 0 }),
    rattled: (mt, t) => ({ y: -10, jolt: 0.42, open: [1.2, 1.2], slant: -0.25, pupil: [0.12, 0.12], brow: [[22, -0.25], [26, -0.3]], mouth: { w: 128, up: -10, open: 30, wave: 9, skew: 0 }, cap: [196 + 5 * noise1(t * 30, 2), -170 + 5 * noise1(t * 30, 4), 0.35, 1], toss: 0, key: 3, alert: 3, grip: 1, stare: 0 }),
    /* your opponent ran into a problem */
    hurt: (mt, t, s) => { const f = blueHit(mt, s), hold = 0.5 + 0.26 * f, z = 1 - smooth(hold, hold + 0.05, mt); return { x: 8 + 8 * f, y: -4, turn: -0.03 - 0.06 * f, jolt: (0.5 + 0.7 * f) * (0.4 + 0.6 * z), sad: z, load: z > 0.5 ? 0 : 1, brow: [[8 + 14 * f, -0.3], [14 + 16 * f, -0.4]], mouth: { w: 112, up: -24, open: 9, wave: 5 + 8 * f, skew: -0.5 }, off: 1.5 * z, trail: Math.min(mt * 30, 3 + 6 * f), cap: [214, -60, 0.7, 1], toss: 0, key: 3, grip: 1, stare: 0 }; },
    /* it would like you to think carefully */
    dread: (mt, t) => ({ x: -4, y: -12, turn: -0.02, jolt: 0.12, open: [1.2, 1.2], slant: -0.3, pupil: [0.16, 0.16], brow: [[20, -0.28], [24, -0.32]], mouth: { w: 40, up: -8, open: 12, wave: 3, skew: 0 }, cap: [114 + (Stage.calm ? 0 : 1.6 * Math.round(Math.sin(t * 34))), -128, -0.03, 1], toss: 0, key: 3, sure: 1, grip: 1, stare: 0 }),
    /* rolling back in 3, 2, please wait, 2 */
    windup: (mt, t) => {
      const k = smooth(0, 0.6, mt), j = Stage.calm ? 0 : k * 2;
      return { y: 8, size: 1.05, red: Math.min(1, mt * 1.5), open: [0.66, 0.66], slant: 0.62, pupil: [0.22, 0.22], brow: [[-8, 0.3], [-8, 0.3]], mouth: { w: 162, up: 26, open: 41, wave: 0, skew: 0 }, cap: [186 + j * noise1(t * 40, 1), -262 + j * noise1(t * 40, 2), 0.14, 1.2], toss: 0, key: 4, away: track(mt, [[0, 0], [0.05, -0.05], [0.17, 1]]), ctrlAt: track(mt, [[0.15, [-190, 130, 0.2]], [0.34, [-180, -164, -0.2]], [0.46, [-180 + j * noise1(t * 40, 3), -146 + j * noise1(t * 40, 5), -0.12]]]), grip: 1, stare: 0 };
    },
    attack: (mt, t) => ({
      y: track(mt, [[0, 8], [0.26, -30], [0.36, 34, 1], [1.15, 0]]), size: track(mt, [[0, 1.05], [0.26, 0.96], [0.36, 1.16, 1], [1.15, 1]]), jolt: track(mt, [[0.26, 0], [0.36, 0.7, 1], [1.15, 0]]), red: mt < 0.95 ? 1 : 0, open: [0.95, 0.95], slant: 0.6, pupil: [0.2, 0.2], brow: [[0, 0.3], [0, 0.3]],
      mouth: { w: 164, up: 20, open: track(mt, [[0, 46], [0.26, 60], [0.36, 92, 1], [1.15, 34]]), wave: 0, skew: 0 }, jaw: track(mt, [[0.26, 0], [0.36, 26, 1], [1.15, 0]]),
      cap: track(mt, [[0, [186, -262, 0.14, 1.2]], [0.26, [214, -322, 0.3, 1.2]], [0.345, [170, -150, -0.1, 1.4], 1], [0.35, [170, -150, -0.1, 0]], [1.0, [200, 130, 0, 0]], [1.02, [200, 130, 0, 0.94]], [1.15, [194, 20, 0.08, 0.94]]]), toss: 0, key: 4,
      away: track(mt, [[1.04, 1], [1.15, 0.5]]), ctrlAt: track(mt, [[0, [-180, -146, -0.12]], [0.24, [-186, -262, -0.32]], [0.36, [14, 22, 0.06], 1], [0.86, [14, 20, 0.06]], [0.94, [-70, -70, -0.2]], [1.06, [-170, 130, 0]]]), over: mt > 0.29 && mt < 0.93 ? 1 : 0, grip: 1, stare: 0, alert: 2,
    }),
    roar: (mt, t) => ({ y: -14, size: 1.04, jolt: 0.3 + (Stage.calm ? 0 : 0.12 * Math.sin(t * 40)), red: 1, open: [1.2, 1.2], slant: 0.5, pupil: [0.14, 0.14], brow: [[14, 0.2], [14, 0.2]], mouth: { w: 108, up: 24, open: 58 + 6 * (Math.floor(t * 9) % 2), wave: 0, skew: 0 }, jaw: 12, tray: 1, cap: [206, -300, 0.2, 1.1], toss: 0, key: 3, alert: 1, grip: 1, stare: 0 }),
    /* it is now safe to turn off your opponent */
    dying: (mt, t) => {
      const k = smooth(1.7, 3.2, mt);
      return { jolt: 0.5, turn: track(mt, [[0, 0], [0.5, 0.05], [2.4, -0.09]]), off: Math.min(10.4, Math.max(0, mt - 0.16) * 9.4), open: [0.9, 0.62], slant: -0.5, pupil: [0.24, 0.24], brow: [[18, -0.45], [18, -0.45]], mouth: { w: 90, up: -26, open: 16, wave: 2, skew: 0 }, cap: [206, -90 + 90 * k, 0.6, 1], toss: 0, key: 2, sink: 230 * k * k, stare: 0 };
    },
  };
  BLUE.crossed = (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.15, 0.55], [0.3, 0.45]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9); return { x: 26 * j, y: 16 * j - 4, turn: 0.11 * j - 0.01, jolt: 0.16 + 0.8 * w, open: [1.2, 1.2], slant: -0.1, pupil: [0.24, 0.26], nose: 1, brow: [[24, -0.34], [-6, 0.3]], mouth: { w: 40, up: -8, open: 4, wave: 0, skew: 0 }, cap: [194, -176 - 20 * w, 0.16, 1.04], toss: 0, key: 2, grip: 1, stare: 0 }; };
  const BLUE_PART = { x: 'head', y: 'head', turn: 'head', size: 'head', jolt: 'face', off: 'cut', open: 'eyes', slant: 'eyes', pupil: 'eyes', joy: 'cut', cross: 'cut', load: 'cut', lead: 'eyes', brow: 'loose', mouth: 'face', red: 'soft', tray: 'loose', cap: 'hand', toss: 'soft', key: 'cut', ctrlAt: 'hand', away: 'soft', over: 'cut', jaw: 'face', alert: 'soft', grip: 'soft', sink: 'soft', stare: 'soft', sure: 'now', sad: 'now', trail: 'now', nose: 'cut', sweat: 'soft' };
  const BLUE_TEMPO = { hurt: [3.4, 0, 1.6], crossed: [4, 0, 1.5], dread: [1.8, 0, 1.2], attack: [2.6, 0, 1.4], rattled: [1.8, 0.3, 1], windup: [1.2, 0.8, 1.1], roar: [1.5, 0.8, 1], dying: [1.7, 0.4, 1.3], smug: [0.95, 0.7, 1], think: [0.9, 0.6, 1.1], idle: [0.9, 0.5, 1.15] };
  const WALL = [
    ['side', -318, -252, 112, 82, -0.07, 1], ['side', 318, -258, 112, 82, 0.08, 1], ['side', -322, -124, 116, 84, 0.05, 1], ['side', 324, -124, 114, 84, -0.06, 1],
    ['bounce', 196, -228, 66, 50, 0.1, 1], ['mouth', -176, -110, 84, 72, 0.05, 1], ['mouth', 128, -112, 84, 72, 0.04, 1], ['eye', -112, -238, 164, 120, -0.05, 1], ['eye', 70, -240, 144, 116, 0.06, 1],
    ['mouth', -24, -100, 188, 88, -0.02, 1], ['nose', -26, -172, 44, 32, 0.1, 1],
  ];
  const OFF = [4, 0, 1, 3, 2, 5, 6, 10, 7, 9, 8];                      // who goes dark first. the right eye hangs on

  function casing(g, w, h, sd, o = {}) {
    seed(sd); const x = w / 2 + 14, y = h / 2 + 12, d = o.deep || 13, chin = o.chin === undefined ? 13 : o.chin, r = 8, fill = o.dark ? C.ink : C.pale, back = o.dark ? o.rim || C.deep : C.ink;
    const slab = (p) => `${-x + r},${-y}! ${x - r},${-y}! ${x},${-y + r} ${x + p},${y + chin - r} ${x - r + p},${y + chin}! ${-x + r - p},${y + chin}! ${-x - p},${y + chin - r} ${-x},${-y + r}`;
    g.save(); g.translate(d, d * 0.7); blot(slab(3), { rough: 0.8 }).fill(g, C.ink); g.restore();
    const f = form(slab(2), { w: o.dark ? [1.4, 3] : [2.6, 6.5], shade: 0.8, rough: 0.7 }); f.draw(g, fill, back);
    if (!o.dark) f.within(g, () => { blot(`${x - 7},${-y - 5}! ${x - 5},0 ${x - 9},${y + chin + 5}! ${x + 20},${y + chin + 5}! ${x + 20},${-y - 5}!`, { rough: 1 }).fill(g, C.ink); feather(`${x - 7},${-y} ${x - 6},0 ${x - 9},${y + chin}`, { n: Math.round(h / 9), len: [3, 10], w: 5, dir: Math.PI }).fill(g, C.ink); });
    blot(`${-w / 2 - 5},${-h / 2 + 4} ${-w / 2 + 4},${-h / 2 - 5} ${w / 2 - 4},${-h / 2 - 5} ${w / 2 + 5},${-h / 2 + 4} ${w / 2 + 5},${h / 2 - 4} ${w / 2 - 4},${h / 2 + 5} ${-w / 2 + 4},${h / 2 + 5} ${-w / 2 - 5},${h / 2 - 4}`, { rough: 0.5 }).fill(g, C.ink);
    if (chin > 6) { const by = h / 2 + 12 + chin * 0.3; for (let i = 0; i < 3; i++) dot(g, w / 2 - 6 - i * 11, by, 3.8, 3.8, back); dot(g, w / 2 - 6, by, 2.4, 2.4, o.led || C.hot); g.fillStyle = back; for (let i = 0; i < 4; i++) g.fillRect(-w / 2 + 2 + i * 6, by - 3, 3, 7); }
  }
  const screenPath = (g, w, h) => { const x = w / 2, y = h / 2; g.beginPath(); g.moveTo(-x + 5, -y); g.quadraticCurveTo(0, -y - 4, x - 5, -y); g.quadraticCurveTo(x, -y, x, -y + 5); g.quadraticCurveTo(x + 4, 0, x, y - 5); g.quadraticCurveTo(x, y, x - 5, y); g.quadraticCurveTo(0, y + 4, -x + 5, y); g.quadraticCurveTo(-x, y, -x, y - 5); g.quadraticCurveTo(-x - 4, 0, -x, -y + 5); g.quadraticCurveTo(-x, -y, -x + 5, -y); };

  function buildBlue() {
    seed(145000); B = { look: F.gaze(300), sprites: [], past: [], nerve: late(7, 1), has: 'key', held: 'key', was: null, drag: late(11, 0.3) };
    B.pose = mover(BLUE.idle, fetching(BLUE, () => B.held, (p) => (p.sure ? 'window' : 'key'), (p, h) => ({ ...p, sure: h === 'window' ? 1 : 0 }), (p, k) => ({ ...p, cap: [lerp((p.cap || BLUE.idle.cap)[0], 206, k), lerp((p.cap || BLUE.idle.cap)[1], 150, k), (p.cap || BLUE.idle.cap)[2], (p.cap || BLUE.idle.cap)[3]] })), BLUE_PART, BLUE_TEMPO);
    const spr = (draw, box, o) => { const q = F.sprite(draw, box, o); B.sprites.push(q); return q; };
    B.box = WALL.map(([kind, , , w, h, , dark], i) => spr((g) => casing(g, w, h, 145100 + i * 20, { dark, rim: kind === 'eye' || i === 9 || kind === 'nose' ? C.pale : C.deep, led: i % 3 ? C.hot : C.accent, chin: kind === 'nose' ? 6 : 13, deep: kind === 'nose' ? 7 : 13 }), [-w / 2 - 24, -h / 2 - 22, w / 2 + 40, h / 2 + 46], { still: kind === 'side' }));
    // what it is all standing in front of: the back of itself
    B.bulk = blot('-236,60! -252,-40 -214,-70! -246,-150 -206,-190! -236,-300 -190,-344! -120,-392 90,-400 150,-352! 206,-318 252,-290! 222,-190 262,-150! 224,-80 262,-30! 250,60!', { rough: 3 });
    // the hat: one tower, one keyboard for a brim, one pair of ears
    B.hat = spr((g) => {
      seed(145400); blot('-112,-24! 122,-26! 126,34! -108,36!').fill(g, C.ink); const f = form('-118,-32! 114,-34! 116,26! -118,28!', { w: [3, 7], rough: 0.8 }); f.draw(g, C.ink, C.pale);
      f.within(g, () => { g.fillStyle = C.deep; g.fillRect(-104, -14, 92, 6); g.fillRect(-72, -20, 26, 18); for (let i = 0; i < 6; i++) g.fillRect(4 + i * 7, -20, 3, 30); });
      dot(g, 66, -4, 7, 7, C.accent);
      form('-196,30! 182,24! 200,52! -210,58!', { w: [2, 4], rough: 0.8 }).draw(g, C.ink, C.pale); g.fillStyle = C.deep; for (const y of [34, 44]) for (let i = 0; i < 27; i++) g.fillRect(-188 + i * 13.6 + (y > 36 ? -4 : 0), y - i * 0.16, 10.6, 7);
    }, [-222, -46, 214, 72]);
    B.tray = spr((g) => { seed(145450); form('-40,-5! 40,-5! 36,14! -36,14!', { w: [2, 4] }).draw(g, C.pale, C.ink); g.fillStyle = C.hot; g.beginPath(); g.ellipse(0, -2, 28, 13, 0, 0, Math.PI); g.fill(); dot(g, 0, 1, 5, 2.6, C.ink); }, [-50, -12, 50, 24], { still: true });
    B.note = spr((g) => { seed(145500); form('-40,-22! 38,-24! 42,20! 12,26 -38,22!', { w: [1.4, 4.4], rough: 0.8 }).draw(g, C.accent, C.ink); words(g, 'password:', -1, -5, 17, C.ink, 'Hand'); words(g, 'password1', 0, 13, 17, C.ink, 'Hand'); }, [-50, -34, 54, 36], { still: true });
    B.vcr = spr((g) => { seed(145550); form('-72,-19! 72,-20! 74,20! -74,21!', { w: [1.6, 3], rough: 0.6 }).draw(g, C.ink, C.deep); g.fillStyle = C.deep; g.fillRect(-64, -11, 58, 13); g.fillStyle = C.ink; g.fillRect(-61, -8, 52, 7); g.fillStyle = C.deep; for (let i = 0; i < 4; i++) g.fillRect(-62 + i * 13, 9, 8, 4); }, [-82, -28, 84, 30], { still: true });
    B.bin = spr((g) => {                                                 // everything it has undone so far
      seed(145580); for (const [x, y, a, z] of [[-14, -32, 0.3, 1], [13, -35, -0.4, 0.9], [0, -46, 0.9, 0.8]]) at(g, x, y, a, z, () => { for (const [k, c] of [[16, C.pale], [11, '#1729b4']]) { g.lineWidth = k; g.lineCap = 'round'; g.strokeStyle = c; g.beginPath(); g.moveTo(-10, -10); g.lineTo(10, 10); g.moveTo(10, -10); g.lineTo(-10, 10); g.stroke(); } });
      const f = form('-32,-24! 32,-25! 25,30! -25,30!', { w: [2.4, 6], rough: 0.7 }); f.draw(g, C.ink, C.deep); f.within(g, () => { g.fillStyle = C.deep; for (let i = -3; i < 4; i++) { g.save(); g.translate(i * 9, 0); g.rotate(-i * 0.03); g.fillRect(-1.6, -30, 3.2, 70); g.restore(); } g.fillRect(-40, -3, 80, 3.4); g.fillRect(-40, 14, 80, 3.4); });
    }, [-44, -66, 44, 40], { still: true });
    B.bug = bugParts(145600, C.accent, C.ink, C.pale);
    // phase two is made of these
    const block = (fill, sd) => spr((g) => { seed(sd); g.fillStyle = C.ink; g.fillRect(-15, -15, 30, 30); blot('-13.2,-13.3! 13.3,-13.2! 13.2,13.3! -13.3,13.2!', { rough: 0.7 }).fill(g, fill); if (fill !== C.pale) { g.fillStyle = C.ink; g.fillRect(-7, -7, 5, 5); g.fillRect(3, -7, 5, 5); g.fillRect(-7, 3, 15, 4); } }, [-18, -18, 20, 20], { zoom: 1.1 });
    B.brick = [C.pale, C.deep, C.hot, C.accent].map((c, i) => block(c, 145700 + i * 9));
    B.skull = [spr((g) => bricks(g, 0, JAW), [-222, -205, 222, 100]), spr((g) => bricks(g, JAW, SKULL.length), [-222, 40, 222, 200])];
  }

  // ---- the key it carries, and the hand it carries it with
  function key(g, x, y, r, z, str, w = 34) {
    at(g, x, y, r, z, () => {
      g.fillStyle = C.ink; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = C.ink; g.beginPath(); g.moveTo(-w + 1, -36); g.lineTo(w - 1, -36); g.lineTo(w + 6, -20); g.lineTo(w + 15, 52); g.lineTo(-w - 8, 52); g.lineTo(-w - 4, -20); g.closePath(); g.stroke(); g.fill();
      g.fillStyle = C.deep; g.fillRect(-w - 4, 28, w * 2 + 9, 19); g.fillStyle = C.pale; g.beginPath(); g.moveTo(-w + 6, -32); g.lineTo(w - 6, -32); g.quadraticCurveTo(w, -32, w, -25); g.lineTo(w + 1, 26); g.quadraticCurveTo(w + 1, 33, w - 6, 33); g.lineTo(-w + 5, 33); g.quadraticCurveTo(-w - 1, 33, -w - 1, 26); g.lineTo(-w, -25); g.quadraticCurveTo(-w, -32, -w + 6, -32); g.fill();
      if (str === 'Z') { g.beginPath(); for (const [a, b] of [[-16, -20], [16, -20], [16, -11], [-3, 14], [16, 14], [16, 24], [-16, 24], [-16, 15], [3, -10], [-16, -10]]) g.lineTo(a, b); g.closePath(); g.fillStyle = C.ink; g.fill(); return; }          // on a 3 by 5 grid it reads as a 2
      const u = str.length > 1 ? 5.4 : 8; type(g, [-90, -90, 90, 90], str, -(str.length * 4 - 1) * u / 2, 7 - u * 2.5, u, C.ink);
    });
  }
  const WIRES = () => [[C.hot, -11], [C.accent, 10], [C.pale, 0]];
  /* three cables that agreed on a direction */
  function harness(g, q, t, w = 15) {
    WIRES().forEach(([c, o], i) => tube(g, q.map((a, k) => [a[0] + o * Math.cos(k * 1.9 + i) * 0.9, a[1] + o * Math.sin(k * 1.9 + i * 2) * 0.7 + Math.sin(t * 1.3 + k + i) * 2, w]), c, { w: [2, 5], ink: C.ink }));
    const m = q[1]; at(g, m[0], m[1], Math.atan2(q[2][1] - q[0][1], q[2][0] - q[0][0]) + Math.PI / 2, 1, () => { g.fillStyle = C.ink; g.fillRect(-27, -8, 54, 16); g.fillStyle = C.pale; g.fillRect(-24, -4, 48, 4); });
  }
  /* cable fingers over the edge of a key: [x offset] each */
  function claw(g, x, y, r, z, w = 34) { at(g, x, y, r, z, () => { for (const [q, c] of [[w * 0.7, C.accent], [0, C.hot], [-w * 0.66, C.pale]]) { tube(g, [[q + 5, -58, 14], [q + 1, -44, 15], [q - 1, -24, 13]], c, { w: [2, 4.6], ink: C.ink }); g.fillStyle = C.ink; g.fillRect(q - 9, -27, 17, 13); g.fillStyle = C.pale; g.fillRect(q - 6.6, -24.6, 12, 8); } for (const [e, c] of [[4, C.ink], [0, C.deep]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-13 - e, -98 - e); g.lineTo(21 + e, -98 - e); g.lineTo(w * 0.92 + e, -58 + e); g.lineTo(-w * 0.82 - e, -58 + e); g.closePath(); g.fill(); } g.fillStyle = C.ink; for (const y of [-90, -81, -72]) g.fillRect(-w * 0.5, y, w * 1.1, 3.4); g.beginPath(); g.moveTo(14, -98); g.lineTo(21, -98); g.lineTo(w * 0.92, -58); g.lineTo(w * 0.5, -58); g.fill(); }); }
  function arms(g, t, p) {
    const c = p.cap, k = (t * 0.62) % 1, drop = p.toss * (k < 0.5 ? Math.round(Math.sin(k * TAU) * 7) / 7 : 0) * 58;                    // at rest it is a yo-yo
    if (p.ctrlAt[1] < 92) { const [x, y, r] = p.ctrlAt; harness(g, [[-372, 230, 0], [lerp(-310, x, 0.4) - 40, lerp(60, y, 0.62), 0], [x - 14, y - 110, 0], [x + 2, y - 84, 0]], t); key(g, x, y, r, 0.92, 'CTRL', 50); claw(g, x, y, r, 0.92, 50); }
    if (c[3] < 0.05) return;                                           // it is on the page. see CTRL+Z
    harness(g, [[334, Stage.view.b + 60, 0], [340, 130, 0], [lerp(322, c[0], 0.2) + 14, lerp(100, c[1], 0.6), 0], [c[0] + 30, c[1] - 122, 0], [c[0] + 5, c[1] - 92, 0]], t);
    if (drop > 6) for (const d of [-10, 10]) line(g, [[c[0] + d, c[1] - 24, 5], [c[0] + d + Math.sin(t * 9) * 3, c[1] - 24 + drop, 4]], C.ink);
    if (p.sure > 0.5) { sure(g, t, c[0] - 52, c[1] + 38, c[2] * 0.8); claw(g, c[0], c[1], c[2], c[3]); return; }
    key(g, c[0], c[1] + drop, c[2] + (drop ? 0.06 * Math.sin(t * 9) : 0), c[3], KEYS[Math.round(clamp(p.key, 0, 4))]); claw(g, c[0], c[1], c[2], c[3]);
  }

  // ---- what is on the screens
  /* channels nobody asked for. k picks one */
  function channel(g, box, k, t, tq) {
    const [l, u, r, d] = box, w = r - l, h = d - u, Q = rnd(Math.floor(t * 9) * 7 + k);
    if (k === 0) { const c = [C.pale, C.accent, C.deep, C.hot, C.ink]; for (let i = 0; i < 5; i++) { g.fillStyle = c[i]; bar(g, box, l + i * w / 5, u, l + (i + 1) * w / 5, d); } g.fillStyle = C.ink; bar(g, box, l, d - h * 0.22, r, d); g.fillStyle = C.pale; bar(g, box, l + w * 0.3, d - h * 0.22, l + w * 0.5, d); }
    else if (k === 1) { g.fillStyle = C.ink; bar(g, box, l, u, r, d); g.fillStyle = C.pale; for (let i = 0; i < 46; i++) { const x = l + Q() * w, y = u + Math.floor(Q() * h / 5) * 5; bar(g, box, x, y, x + 4 + Q() * 18, y + 4); } }
    else if (k === 2) {                                                  // it has been playing itself since 2009. it is losing
      g.fillStyle = C.ink; bar(g, box, l, u, r, d); const z = h / 3.5, x0 = (l + r) / 2 - z * 1.5, y0 = (u + d) / 2 - z * 1.5, n = Math.floor(t * 2) % 11; g.fillStyle = C.pale; for (const i of [1, 2]) { bar(g, box, x0 + i * z - 1.5, y0, x0 + i * z + 1.5, y0 + z * 3); bar(g, box, x0, y0 + i * z - 1.5, x0 + z * 3, y0 + i * z + 1.5); }
      [4, 0, 2, 6, 3, 5, 1, 7, 8].slice(0, n).forEach((c, i) => type(g, box, i % 2 ? 'O' : 'X', x0 + (c % 3) * z + z * 0.27, y0 + Math.floor(c / 3) * z + z * 0.16, z * 0.15, i % 2 ? C.hot : C.accent));
    } else if (k === 3) { g.fillStyle = C.ink; bar(g, box, l, u, r, d); g.fillStyle = C.accent; const n = 26, q = Math.floor(t * 18) % n; for (let i = 0; i < n; i++) { const a = (i + 30 - q) % 9, y = [0, 0, 0, -0.1, 0.12, -0.42, 0.34, -0.06, 0][a] * h; bar(g, box, l + i * w / n, y - 2, l + (i + 1) * w / n, y + 3); if (a === 5 || a === 6) bar(g, box, l + i * w / n, Math.min(y, 0), l + i * w / n + 4, Math.max(y, 0)); } }
    else { g.fillStyle = C.deep; bar(g, box, l, u, r, d); type(g, box, ':(', l + w * 0.24, u + h * 0.2, h * 0.12, C.pale); }
  }
  /* the logo. everybody in the building is waiting for it to hit the corner. it does, every 23.4 seconds */
  const CORNER = 23.4;
  function logo(g, box, t) {
    const tri = (v, T) => Math.abs(((v / T) % 1) * 2 - 1), w = 30, h = 15, x = lerp(box[2] - w, box[0], tri(t, 3.6)), y = lerp(box[3] - h, box[1], tri(t, 2.6)), n = Math.floor(t / 1.8 + 0.001) + Math.floor(t / 1.3 + 0.001), win = t > 2 && t % CORNER < 1.2;
    g.fillStyle = win ? C.accent : C.ink; bar(g, box, ...box);
    if (win) { type(g, box, 'YES', box[0] + 10, box[1] + 11, 4.4, C.ink); return; }
    g.fillStyle = [C.hot, C.accent, C.pale][n % 3]; bar(g, box, x, y, x + w, y + h); type(g, box, 'LOL', x + 4, y + 2.4, 2, C.ink);
  }
  /* one eye, eleven monitors */
  function vast(g, t, s, red) {
    const x = 0, y = -182, bl = Math.max(0, 1 - Math.abs((t % 8.7) - 5.6) * 14);
    g.fillStyle = red ? C.hot : C.deep; g.fillRect(-420, -420, 840, 440); dot(g, x, y, 330, 158, C.ink); dot(g, x, y, 318, 146, C.pale); dot(g, x, y + 16, 124, 124, C.ink); dot(g, x, y + 16, 114, 114, red ? C.hot : C.accent);
    g.fillStyle = C.ink; g.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + 0.1; g.moveTo(x + Math.cos(a - 0.05) * 110, y + 16 + Math.sin(a - 0.05) * 110); g.lineTo(x + Math.cos(a) * (62 + 14 * hash(i)), y + 16 + Math.sin(a) * (62 + 14 * hash(i))); g.lineTo(x + Math.cos(a + 0.05) * 110, y + 16 + Math.sin(a + 0.05) * 110); } g.fill();
    dot(g, x, y + 16, 44 + 2 * Math.sin(t * 3), 44 + 2 * Math.sin(t * 3), C.ink); dot(g, x - 34, y - 22, 20, 24, C.pale);
    if (bl > 0.1) { g.fillStyle = red ? C.hot : C.deep; g.fillRect(-420, y - 160, 840, 170 * bl); }
  }
  /* s.load for a machine: it looks, the grin freezes and one screen begins to sweat, then it leans back and holds its key in front of its mouth */
  function stand(s, t) {
    if (s.mood !== B.was || s.moodT < B.wasT - 1e-4) { B.was = s.mood; B.held = B.has; } B.wasT = s.moodT;
    let p = B.pose(s, t); B.has = p.sure > 0.5 ? 'window' : 'key'; const calmly = !s.morph && (s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think'), n = B.nerve(t, calmly ? s.load || 0 : 0);
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.5) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.6 + 0.2 * b, 0.68 + 0.2 * b), c * 0.92), j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.6, m = p.mouth;
    return { ...p, x: lerp(p.x, -20, c), y: p.y - 8 * c, turn: lerp(p.turn, -0.075, c), size: p.size * (1 - 0.05 * c), jolt: p.jolt + 0.22 * c, joy: b > 0.4 ? 0 : p.joy, load: b > 0.4 ? 0 : p.load, lead: F.mix(p.lead, [0.25, 1, 1], peek), pupil: [lerp(p.pupil[0], 0.16, b), lerp(p.pupil[1], 0.16, b)], open: [lerp(p.open[0], 1.15, b), lerp(p.open[1], 1.15, b)], slant: lerp(p.slant, -0.25, b), brow: [[lerp(p.brow[0][0], 22, b), lerp(p.brow[0][1], -0.3, b)], [lerp(p.brow[1][0], 26, b), lerp(p.brow[1][1], -0.32, b)]],
      mouth: { w: lerp(m.w, 118, b), up: lerp(m.up, -4, b), open: lerp(m.open, 24, b), wave: m.wave + 5 * c, skew: m.skew * (1 - b) }, tray: p.tray * (1 - b), cap: F.mix(p.cap, [74 + j, -60, -0.1, 1.06], c), key: c > 0.4 ? 3 : p.key, toss: p.toss * (1 - b), sweat: b, grip: Math.max(p.grip, c), stare: p.stare * (1 - a) };
  }
  function boss(g, t, s) {
    s = leaving(s, t);
    klass = false;
    const p = stand(s, t), e = s.enraged, calm = s.calm ? 0 : 1, tq = Math.floor(t * 9) / 9, blow = s.hurt * s.hurt, idle = s.mood === 'idle', lean = idle ? F.beat(t, 9.3, 3, 0.2, 0.1, 1.2) * p.stare * calm : 0;
    const wait = idle ? clamp((t % CORNER - (CORNER - 2.4)) * 2) : 0, party = idle && t > 2 && t % CORNER < 1.2 ? 1 : 0, raw = B.look(s, t, -20, -230), see = wait > 0.3 && lean < 0.1 ? { x: 0.95, y: 0.1 } : { x: lerp(raw.x, p.lead[0], p.lead[2]), y: lerp(raw.y, p.lead[1], p.lead[2]) };
    // now and then the whole thing buffers, and then catches up
    const buff = idle && !s.morph && lean < 0.05 && t % 6.1 > 5.35 ? 1 : 0;
    remember(t, p.mouth);
    g.save(); g.translate((p.x + noise1(t * 40, 6) * 16 * blow * calm), p.y + p.sink - 8 * blow); g.translate(0, -170); g.rotate(p.turn + Math.sin(t * 0.7) * 0.012); g.scale(p.size, p.size); g.translate(0, 170);
    if (e < 1) wallFace(g, t, s, p, { e, tq, blow, lean, see, wait, party, buff, calm });
    if (e > 0) skull(g, t, s, p, { e, tq, blow, lean, see, calm });
    // whoever did this drew on the glass, all eleven pieces of it
    if (BT.Doodles) { const m = p.mouth, big = e > 0.5; BT.Doodles.draw(g, t, big ? { eyes: [[4 - 3.5 * CELL, -346 + 5.5 * CELL, 54], [4 + 3.5 * CELL, -346 + 5.5 * CELL, 54]], mouth: [4, -84, 74], chin: [4, -16], brow: [0, -322, 62], top: [0, -330, 120, 46], k: 1.7 } : { eyes: [[-112, -236, 56], [70, -238, 52]], mouth: [-26, -128, 62], chin: [-26, -48], brow: [-20, -300, 60], top: [-14, -336, 110, 48], k: 1.7 }); }
    g.restore();
    if (e < 0.4) front(g, t, p, tq);
    if (p.trail > 0.5) trail(g, Math.floor(p.trail));
    if (p.over < 0.5) { g.save(); g.translate(0, p.sink * 0.8); arms(g, t, p); g.restore(); }
  }
  /* the right-hand mouth is a quarter of a second behind the other two */
  function remember(t, m) { const h = B.past; if (h.length && Math.abs(t - h[h.length - 1][0]) > 0.4) h.length = 0; h.push([t, { ...m }]); while (h.length > 40 || (h.length > 2 && h[1][0] < t - 0.27)) h.shift(); }

  function wallFace(g, t, s, p, o) {
    const { e, tq, blow, lean, see, wait, party, buff } = o, idle = s.mood === 'idle', jolt = Math.max(p.jolt, blow * 0.8, e * 2.2), tick = Math.floor(t * 9);
    const jig = (i) => [Math.sin(tq * 1.7 + i * 2.1) * 2.4 + hash(i * 7 + 1) * 20 * jolt, Math.sin(t * 1.4 + i * 1.3) * 2.2 + hash(i * 5 + 2) * 15 * jolt, Math.sin(t * 0.9 + i) * 0.014 + hash(i * 3 + 9) * 0.2 * jolt];
    if (e < 0.3) B.bulk.fill(g, C.ink);
    // cable hair, both sides
    for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1, x = d * (150 + i * 14), w = Math.sin(t * 1.2 + i * 1.7) * 7; tube(g, [[d * 60, -330, 9], [x, -316 + i * 6, 11], [x + d * 40 + w, -210 + i * 9, 12], [x + d * 10 + w * 1.6, -80, 11], [x + d * 40, 30, 10]], C.ink, { w: [1.6, 2.6], ink: C.deep }); }
    // hat
    const hq = jig(40), hx = -14 + hq[0], hy = -326 + hq[1] - p.brow[0][0] * 0.3; for (const d of [-1, 1]) { const x = hx + d * 104, y = -398, bend = Math.sin(t * 5 + d) * 3 + jolt * 14 * Math.sin(t * 31 + d); line(g, [[hx + d * 24, -346, 10], [x + bend, y, 6]], C.ink); line(g, [[hx + d * 24, -346, 4.6], [x + bend, y, 2.4]], C.pale); dot(g, x + bend, y, 8, 8, C.ink); dot(g, x + bend, y, 5, 5, C.hot); }
    at(g, hx, hy, -0.05 + hq[2], 1, () => { B.hat.draw(g); });
    fan(g, t, 198 + jig(4)[0], -302 + jig(4)[1]);
    WALL.forEach(([kind, x, y, w, h, r], i) => {
      const gone = e > 0 ? clamp(e * 3.4 - i * 0.16) : 0; if (gone >= 1) return;
      const j = jig(i), low = kind === 'mouth' ? p.jaw * (i === 9 ? 1 : 0.8) : 0, box = [-w / 2, -h / 2, w / 2, h / 2], X = x + j[0], Y = y + j[1] + low, R = r + j[2], red = clamp(p.red * 1.6 - (i % 5) * 0.14) > 0.5, out = clamp(p.off - OFF.indexOf(i)), big = lean > 0.12 + (i * 7 % 11) * 0.05;
      at(g, X + (i === 9 ? p.jaw * 1.6 : 0), Y, R, (1 - gone) * (i === 9 ? 1 + p.jaw * 0.014 : 1), () => {
        B.box[i].draw(g); screenPath(g, w, h);
        if (out > 0) { g.fillStyle = C.ink; g.fill(); if (out < 1) { g.fillStyle = C.pale; const k = out < 0.4 ? lerp(1, 0.05, out / 0.4) : 0.05, m = out < 0.4 ? 1 : 1 - (out - 0.4) / 0.6; bar(g, box, -w / 2 * m, -h / 2 * k, w / 2 * m, h / 2 * k); } else if (i === 9) { words(g, 'SAFE TO', 26, -6, 21, C.accent); words(g, 'TURN OFF', 26, 19, 21, C.accent); } return; }
        g.fillStyle = kind === 'eye' && x > 0 ? (red ? C.ink : C.hot) : red ? C.hot : C.deep; g.fill();
        if (big) { g.save(); g.clip(); g.rotate(-R); g.translate(-X, -Y); vast(g, t, s, red); g.restore(); return; }
        if (kind === 'eye' && p.sad > 0.5) { g.fillStyle = red ? C.hot : C.deep; bar(g, box, ...box); frown(g, box, x < 0, 0, 4, 12); }
        else if (kind === 'eye') {
          const left = x < 0, skip = !left && tick % 47 < 3;
          if (skip) channel(g, box, 1, t, tq);
          else pixelEye(g, box, left ? 8 : 7.4, { x: 0, y: 5, r: left ? 6 : 5, open: lerp(p.open[left ? 0 : 1], 1.15, wait) * (1 - (F.blink(tq, 4.3, left ? 0 : 0.18) > 0.3 ? 1 : 0)), slant: p.slant * (1 - wait), flip: left ? 1 : -1, look: p.nose && (left || s.moodT > 0.3) ? { x: left ? 1 : -1, y: 0.5 } : see, pupil: p.pupil[left ? 0 : 1], joy: Math.max(p.joy, party), cross: p.cross, load: Math.max(p.load, buff) }, { white: C.pale, dim: left ? C.ink : C.ink, pupil: C.ink }, t);
          if (left) bead(g, box, -w * 0.33, -h * 0.5, 6, p.sweat, t);
        } else if (kind === 'mouth') {
          const m = { ...(i === 6 && B.past.length ? B.past[0][1] : p.mouth) }; if (wait > 0.5) { m.w = 34; m.up = 0; m.open = 30; } if (party) { m.up = 40; m.open = 52; } if (buff) m.wave = 0; m.open += s.talk * 26 * (Math.floor(t * 9) % 2);
          if (buff && i === 9) { g.fillStyle = C.ink; bar(g, box, -48, -9, 48, 13); g.fillStyle = C.accent; bar(g, box, -44, -5, -44 + 88 * 0.47, 9); }
          else pixelMouth(g, box, 7, m, -26 - x, -122 - y + low * 0.2, { line: red ? C.ink : C.hot, teeth: C.pale, tongue: C.hot, wire: C.deep }, tq);
        } else if (kind === 'nose') { g.save(); g.translate(see.x * 6 * (1 - buff), see.y * 4); if (buff) { g.scale(0.9, 0.9); g.fillStyle = C.pale; g.beginPath(); g.moveTo(-10, -13); g.lineTo(10, -13); g.lineTo(-10, 13); g.lineTo(10, 13); g.fill(); } else { dot(g, 0, 1, 13, 12, C.pale); dot(g, 0, 1, 7.6, 6.8, red ? C.hot : C.deep); g.fillStyle = red ? C.hot : C.deep; g.fillRect(-5, -14, 10, 14); g.fillStyle = C.pale; g.fillRect(-2.4, -13, 4.8, 13); } g.restore(); }
        // a button nose. it is the off button. nobody has dared
        else if (kind === 'bounce') { if (s.mood === 'windup' || s.mood === 'attack') type(g, box, [3, 2, 2, 2][Math.min(3, Math.floor(s.moodT / 0.5))], -19, -19, 7.6, C.pale); else logo(g, box, t); }
        else if (Math.floor(t / 4.2) % 4 !== i) { g.fillStyle = C.ink; g.fill(); bar(g, box, 0, 0, 0, 0); g.fillStyle = C.deep; bar(g, box, w / 2 - 16, h / 2 - 14, w / 2 - 9, h / 2 - 7); } else { const u = t / 4.2; channel(g, box, u % 1 < 0.05 ? 1 : [2, 3, 4, 0][Math.floor(u / 4 + i) % 4], t, tq); }        // one of the four at a time
        // one slow roll of the picture, and the window behind you
        const roll = ((t * 38 + i * 57) % (h * 2.6)) - h / 2; g.fillStyle = C.ink; bar(g, box, -w / 2, roll, w / 2, roll + 2.4); line(g, [[-w * 0.44, -h * 0.12, 0.6], [-w * 0.43, -h * 0.36, 3.4], [-w * 0.32, -h * 0.42, 0.6]], C.pale);
      });
    });
    if (e > 0.25) return;
    if (p.tray > 0.05) at(g, -86 + hq[0], hy - 2 + p.tray * 14, -0.05, p.tray, () => B.tray.draw(g));
    // error messages for eyebrows
    for (const [i, x, y, w, d] of [[0, -112, -296, 122, 1], [1, 66, -298, 100, -1]]) { const b = p.brow[i], j = jig(i ? 8 : 7); at(g, x + j[0], y + j[1] - b[0] + (idle ? Math.round(Math.sin(t * 0.9 + i)) * 2 : 0), (b[1] + (i ? 0.03 : -0.04)) * d + j[2], 1, () => { g.fillStyle = C.ink; g.fillRect(-w / 2 - 5, -14, w + 13, 32); g.fillStyle = C.pale; g.fillRect(-w / 2, -10, w, 21); g.fillStyle = C.hot; g.fillRect(-w / 2 + 3, -7, w - 6, 15); g.fillStyle = C.ink; g.fillRect(w / 2 - 20, -5.6, 14, 12); g.fillStyle = C.pale; for (const q of [-1, 1]) { g.save(); g.translate(w / 2 - 13, 0.4); g.rotate(q * 0.78); g.fillRect(-5.4, -1.2, 10.8, 2.4); g.restore(); } words(g, i ? 'OOPS' : 'ERROR', -w / 2 + 8, 6.4, 17, C.pale, 'Display', 'left'); }); }
    { const j = jig(7), fl = Math.sin(t * 5.1) * 0.07 + Math.sin(t * 2.3) * 0.05; at(g, -190 + j[0] + Math.max(0, p.size - 1) * 260, -176 + j[1], -0.1 + fl, 1, () => { g.transform(1, 0, fl * 0.8, 1, 0, 0); B.note.draw(g); }); }
    for (let i = 0; i < Math.floor(p.alert + 0.01); i++) { const Q = rnd(i * 31 + 5), age = (t * 1.4 + i * 0.37) % 1; dialogBox(g, [132, -66, 128, -216][i % 4] + Q.range(-6, 6) - (i % 2 ? 0 : Math.max(0, p.size - 1) * 260), [-176, -352, -86, -150][i % 4] + age * 6, i); }
    crawl(g, t);
  }
  /* the two halves of :( , each on its own screen. u: the size of a pixel */
  function bead(g, box, x, y, u, k, t) { if (k < 0.3) return; const q = (t * 0.42) % 1, Y = y + u + Math.floor(q * q * 15) * u, n = q < 0.12 ? 1 : 2; for (const [e, c] of [[u * 0.5, C.ink], [0, C.accent]]) { g.fillStyle = c; bar(g, box, x - u * 0.5 - e, Y - e, x + u * 0.5 + e, Y + u + e); bar(g, box, x - u * n + u * 0.5 - e, Y + u - e, x + u * n - u * 0.5 + e, Y + u * 3 + e); } }          // a machine should not be able to
  function frown(g, box, left, x, y, u) { g.fillStyle = C.pale; if (left) for (const d of [-2.4, 1]) bar(g, box, x - u * 0.2, y + d * u, x + u * 2, y + d * u + u * 1.9); else for (const [a, b, h] of [[1, -4, 1], [0, -3, 1], [-1, -2, 5], [0, 3, 1], [1, 4, 1]]) bar(g, box, x + a * u - u, y + b * u - u * 0.5, x + a * u + u * 0.8, y + (b + h) * u - u * 0.5); }
  /* it was dragged, and nobody redrew what was under it */
  function trail(g, n) { for (let i = 0; i < n; i++) { const k = i / 8; dialogBox(g, lerp(168, -58, k), lerp(-206, -72, k) - 26 * Math.sin(k * Math.PI), 2); } }
  /* there was another button. it has been removed for your convenience */
  function sure(g, t, x, y, r) {
    const w = 128; at(g, x, y, r, 1, () => {
      g.fillStyle = C.ink; g.fillRect(-w - 7, -72, w * 2 + 20, 154); g.fillStyle = C.pale; g.fillRect(-w, -65, w * 2, 134); g.fillStyle = C.hot; g.fillRect(-w + 5, -60, w * 2 - 10, 24); g.fillStyle = C.ink; g.fillRect(w - 28, -57, 18, 18); g.fillStyle = C.pale; for (const q of [-1, 1]) at(g, w - 19, -48, q * 0.785, 1, () => g.fillRect(-8, -1.6, 16, 3.2));
      words(g, 'BLUE SCREEN', -w + 12, -42, 18, C.pale, 'Display', 'left'); words(g, 'ARE YOU SURE?', 0, -5, 28, C.ink);
      g.fillStyle = C.ink; g.fillRect(-56, 8, 114, 54); g.fillStyle = C.accent; g.fillRect(-51, 13, 102, 42); words(g, 'YES', 0, 47, 39, C.ink);
      for (const [e, c] of [[5, C.ink], [0, C.pale]]) { g.fillStyle = c; g.fillRect(74 - e, 24 - e, 34 + e * 2, 22 + e * 2); }          // that was NO
    });
  }
  function dialogBox(g, x, y, i) { g.fillStyle = C.ink; g.fillRect(x - 4, y - 4, 101, 62); g.fillStyle = C.pale; g.fillRect(x, y, 90, 50); g.fillStyle = C.deep; g.fillRect(x + 3, y + 3, 84, 12); words(g, ['OH NO', '404', 'OW', 'NO.'][i % 4], x + 45, y + 38, 22, C.hot); }
  /* dusty. original dust */
  function fan(g, t, x, y) {
    const a = t * 13, tilt = Math.sin(t * 0.8) * 0.2; at(g, x, y, tilt, 1, () => {
      line(g, [[0, 26, 12], [2, 46, 15]], C.ink); dot(g, 0, 0, 37, 37, C.ink); dot(g, 0, 0, 33, 33, C.deep); dot(g, 0, 0, 30.5, 30.5, C.ink);
      for (let i = 0; i < 3; i++) at(g, 0, 0, a + i * TAU / 3, 1, () => { g.fillStyle = C.deep; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(6, -20, 22, -26, 24, -10); g.bezierCurveTo(24, 0, 10, 4, 0, 0); g.fill(); });
      g.strokeStyle = C.ink; g.lineWidth = 2.4; g.beginPath(); for (let i = 0; i < 12; i++) { const q = i / 12 * TAU; g.moveTo(Math.cos(q) * 9, Math.sin(q) * 9); g.lineTo(Math.cos(q + 0.3) * 31, Math.sin(q + 0.3) * 31); } g.moveTo(20, 0); g.arc(0, 0, 20, 0, TAU); g.stroke(); dot(g, 0, 0, 9, 9, C.ink); dot(g, 0, 0, 6, 6, C.hot);
      for (const [px, l] of [[-24, 13], [-8, 9], [12, 15]]) line(g, [[px, 28, 3.6], [px - 9 + Math.sin(t * 9 + px) * 4, 28 + l * 0.6, 2.6], [px - 20 + Math.sin(t * 8 + px) * 6, 26 + l, 0.6]], C.ink);
    });
  }
  /* the things on the floor. the clock has never been set */
  function front(g, t, p, tq) {
    g.save(); g.translate(0, Math.min(40, p.sink * 0.3));
    at(g, 24, -20, 0.02, 1, () => { B.vcr.draw(g); if (tq % 1.4 < 0.8) type(g, [0, -14, 70, 14], '12:00', 6, -9, 3.1, C.accent); });
    at(g, 130, -28, 0.05 + (p.jolt > 0.6 ? 0.1 * Math.sin(t * 30) : 0), 0.94, () => B.bin.draw(g));
    g.restore();
  }
  // ---- Feature. he came with the building
  function bugParts(sd, shell, ink, pale) { seed(sd); return { shell, ink, pale, body: form('0,-17! 11,-13 16,2 11,17 0,21 -11,17 -16,2 -11,-13', { w: [1.6, 3.4], rough: 0.5 }), head: blot('-9,-14! -7,-24 0,-27 7,-24 9,-14!', { rough: 0.4 }) }; }
  function bugDraw(g, b, t, walk) {
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const k = walk ? Math.sin(t * 22 + i * 2.1 + d) * 4 : 0; line(g, [[d * 9, -6 + i * 9, 3.6], [d * 21, -11 + i * 11 + k, 2.8], [d * 25, -3 + i * 13 + k, 1]], b.ink); }
    for (const d of [-1, 1]) line(g, [[d * 4, -24, 2.4], [d * 10, -34 + Math.sin(t * 7 + d) * 2, 0.8]], b.ink);
    b.head.fill(g, b.ink); b.body.draw(g, b.shell, b.ink); line(g, [[0, -14, 1.6], [0, 19, 2.6]], b.ink); for (const [x, y] of [[-8, -3], [8, -3], [-7, 9], [7, 9]]) { g.fillStyle = b.ink; g.fillRect(x - 2.6, y - 2.6, 5.4, 5.4); } for (const d of [-1, 1]) dot(g, d * 4, -21, 2, 2, b.pale);
  }
  /* round and round the furniture, in no hurry */
  function crawl(g, t) {
    const u0 = 4.2, P = [[-196, -300], [-24, -306], [130, -312], [150, -200], [160, -66], [30, -58], [-96, -62], [-214, -72], [-206, -170]], n = P.length, u = (t * 0.11 + u0) % n, i = Math.floor(u), f = clamp((u - i) * 1.5), a = P[i], b = P[(i + 1) % n], go = f > 0 && f < 1; at(g, lerp(a[0], b[0], f), lerp(a[1], b[1], f), Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, 0.8, () => bugDraw(g, B.bug, t, go));
  }

  /* ---------------------------------------------------------------- PHASE TWO
     # bone  e eye socket  n nose  t tooth  . air. each is a machine it took from somebody */
  const CELL = 27, JAW = 10, SKULL = [
    '...#########...',
    '..###########..',
    '.#############.',
    '###############',
    '##eeee###eeee##',
    '##eeee###eeee##',
    '##eeee#n#eeee##',
    '.#eeee#n#eeee#.',
    '..####nnn####..',
    '...t.t.t.t.t...',
    '...t.t.t.t.t...',
    '...#########...',
    '....#######....',
  ];
  const cellAt = (r, c) => [(c - 7) * CELL, -346 + r * CELL + 178];
  /* the bottom right corner has been installing since the fire drill */
  const pending = (r, c) => r > 6 && c + (r - 7) * 0.5 > 11.4;
  function bricks(g, r0, r1) {
    seed(145800 + r0); const cells = []; for (let r = r0; r < r1; r++) for (let c = 0; c < 15; c++) if (SKULL[r][c] !== '.' && !pending(r, c)) cells.push([r, c, ...cellAt(r, c), SKULL[r][c]]);
    g.fillStyle = C.ink; for (const [, , x, y] of cells) g.fillRect(x - 21, y - 21, 50, 48);                    // one thick outline and one shadow round the lot
    for (const [r, c, x, y, k] of cells) { if (k === 'e' || k === 'n') continue; const q = hash(r * 31 + c * 7); at(g, x, y, 0, 1, () => B.brick[q > 0.95 && r < 3 ? 1 : 0].draw(g)); }
    // the side away from the light, in one piece
    if (!r0) { const X = (c) => (c - 7.5) * CELL + CELL / 2 - 13.5, Y = (r) => -346 + r * CELL + 178 - 13.5; blot(`${X(12.4)},${Y(0)}! ${X(13.4)},${Y(2.4)} ${X(12.6)},${Y(4)}! ${X(14)},${Y(5)} ${X(13.2)},${Y(7.2)}! ${X(12.4)},${Y(9.4)}! ${X(16)},${Y(9.4)}! ${X(16)},${Y(0)}!`, { rough: 2 }).fill(g, C.ink); feather(`${X(12.4)},${Y(0)} ${X(13.4)},${Y(2.4)} ${X(12.6)},${Y(4)}`, { n: 12, len: [10, 34], w: 8, dir: Math.PI + 0.2 }).fill(g, C.ink); feather(`${X(14)},${Y(5)} ${X(13.2)},${Y(7.2)}`, { n: 6, len: [8, 20], w: 7, dir: Math.PI }).fill(g, C.ink);
      for (const [a, b, w] of [[1.2, 3.6, 4.6], [7.2, 3.4, 2.4], [9.4, 3.6, 3.4]]) blot(`${X(a)},${Y(3.7)}! ${X(a + w * 0.5)},${Y(b)} ${X(a + w)},${Y(3.8)}! ${X(a + w)},${Y(4.1)}! ${X(a)},${Y(4.1)}!`, { rough: 1.4 }).fill(g, C.ink); }          // brows
  }
  function skull(g, t, s, p, o) {
    const { e, tq, blow, see, lean, calm } = o, tick = Math.floor(t * 9), jaw = p.jaw + Math.max(0, p.mouth.open - 44) * 0.42 + s.talk * 14 * (tick % 2) + 3 + 3 * Math.round(Math.sin(tq * 2)), over = s.mood === 'dying' ? s.moodT * 1.5 : 0, done = e >= 1 && over < 0.4, drop = (r, c) => { const q0 = 0.4 + (hash(r * 17 + c * 5) * 0.5 + 0.5) * 1.5 + (SKULL.length - r) * 0.04, q = over - q0; return q > 0 && q0 < 1.28 ? 640 * q * q : 0; };          // some of it cannot be removed because it is in use
    g.save(); g.translate(4, -178); const z = 1 + lean * 0.08; g.scale(z, z);
    const put = (r, c, x, y, kind) => { const k = SKULL[r][c]; if (k === 'e' || k === 'n') { g.fillStyle = C.ink; g.fillRect(x - 15, y - 15, 31, 31); } else at(g, x, y, 0, 1, () => B.brick[kind].draw(g)); };
    if (over > 0.4 && e >= 1) { for (let r = 0; r < SKULL.length; r++) for (let c = 0; c < 15; c++) if (SKULL[r][c] !== '.' && !pending(r, c)) { const [x, y] = cellAt(r, c), d = drop(r, c); if (d < 420) put(r, c, x + hash(r + c * 3) * d * 0.12, y + d + (r >= JAW ? jaw : 0), 0); } }          // uninstalled
    else if (done && p.sad > 0.5) for (let i = 0; i < 6; i++) { const y = -205 + i * 66, d = hash(i * 5 + 3) * 34 * p.jolt * (0.6 + 0.4 * Math.sin(tick * 1.7 + i)); g.save(); g.beginPath(); g.rect(-330, y, 660, 66.5); g.clip(); g.translate(d, 0); B.skull[0].draw(g); g.translate(0, jaw); B.skull[1].draw(g); g.restore(); }          // the picture slips
    else if (done) { B.skull[0].draw(g); g.save(); g.translate(0, jaw); B.skull[1].draw(g); g.restore(); }
    else for (let r = 0; r < SKULL.length; r++) for (let c = 0; c < 15; c++) {   // every brick finds its own way
      if (SKULL[r][c] === '.' || pending(r, c)) continue; const n = hash(r * 17 + c * 5) * 0.5 + 0.5, k = clamp((e - 0.12 - n * 0.42) / 0.36); if (k <= 0) continue; const [x, y] = cellAt(r, c), a = n * 40, m = 1 - outBack(k); put(r, c, x + Math.cos(a) * 340 * m, y + Math.sin(a) * 260 * m + (r >= JAW ? jaw : 0), 0);
    }
    if (e < 0.6) { g.restore(); return; }
    // what is behind the eyes
    for (const [i, x] of [[0, -4.5 * CELL + CELL], [1, 3.5 * CELL]]) {
      const cx = i ? 3.5 * CELL : -3.5 * CELL, cy = -346 + 5.5 * CELL + 178, box = [cx - 2 * CELL, cy - 2 * CELL, cx + 2 * CELL, cy + 2 * CELL], hot = i ? C.accent : C.hot, shut = F.blink(tq, 3.7, i * 0.2) > 0.3 && lean < 0.1;
      if (over > 2.1) { g.fillStyle = hot; if (over < 2.6) bar(g, box, cx - 50 * (1 - (over - 2.1) * 2), cy - 3, cx + 50 * (1 - (over - 2.1) * 2), cy + 3); continue; }
      if (p.sad > 0.5) { g.fillStyle = C.deep; bar(g, box, ...box); frown(g, box, !i, cx, cy, 13); continue; }
      if (lean > 0.3) { type(g, box, tick % 9 < 7 ? (i ? 'U' : 'O') : 'X', cx - 27, cy - 45, 18, i ? C.accent : C.hot); continue; }
      pixelEye(g, box, 9, { x: cx, y: cy + 4, r: 5, open: shut ? 0 : Math.max(0.55, p.open[i]), slant: p.nose ? p.slant : lerp(Math.max(0.4, p.slant), p.slant, p.sweat), flip: i ? -1 : 1, look: p.nose && (!i || s.moodT > 0.3) ? { x: i ? -1 : 1, y: 0.6 } : see, pupil: p.pupil[i], joy: p.joy, cross: p.cross, load: p.load }, { white: hot, dim: C.deep, pupil: C.ink }, t);
    }
    bead(g, [-190, -168, 190, 20], -5.4 * CELL, -80, 9, p.sweat, t);
    // still installing
    const step = Math.floor(t * 7), all2 = []; for (let r = 0; r < SKULL.length; r++) for (let c = 0; c < 15; c++) if (SKULL[r][c] !== '.' && pending(r, c)) all2.push([r, c]);
    const n = step % (all2.length + 9); all2.forEach(([r, c], i) => { const [x, y0] = cellAt(r, c), y = y0 + (r >= JAW ? jaw : 0); if (i < n - 1 && i !== all2.length - 3) put(r, c, x, y, (r + c) % 4 === 0 ? 3 : 0); else { g.fillStyle = C.ink; g.fillRect(x - 14, y - 14, 28, 28); g.lineWidth = 2.4; g.strokeStyle = i === n ? C.pale : C.accent; g.strokeRect(x - 11, y - 11, 22, 22); } });
    // a few that have not been told where to go
    for (let i = 0; i < 3; i++) { const a = t * (0.5 + i * 0.07) + i * 2.1, x = Math.cos(a) * (232 + i * 9), y = Math.sin(a) * 110 - 40; at(g, x, y, Math.round(t * 1.5 + i) * 0.8, 0.9, () => B.brick[i % 4].draw(g)); }
    const f = Math.min(0.99, n / all2.length); at(g, 34, 128 + jaw, 0.02, 1, () => { g.fillStyle = C.ink; g.fillRect(-78, -27, 162, 56); g.fillStyle = C.pale; g.fillRect(-73, -23, 146, 44); words(g, over > 0.4 ? 'CANCELLED' : '1 OF 9,999', 0, -4, 20, over > 0.4 ? C.hot : C.ink); g.fillStyle = C.ink; g.fillRect(-66, 2, 132, 13); g.fillStyle = C.accent; for (let i = 0; i < Math.floor(f * 12); i++) g.fillRect(-63 + i * 10.6, 4.4, 8.6, 8.2); });
    g.restore();
    fan(g, t, 196, -318);
  }

  function bossHand(g, t, s) {
    s = leaving(s, t);
    const p = stand(s, t), q = corner(94, -12), up = smooth(0, 1, s.lift), gone = Math.max(clamp(p.away, -0.1, 1), smooth(96, 60, p.ctrlAt[1])), h = { ...s, lift: Math.max(s.lift, clamp(gone * 0.9)) };
    g.save(); if (p.sink) g.translate(-p.sink * 0.4, p.sink * 0.2);
    if (s.lift < 0.985 && gone < 0.985) at(g, q.x - up * 190 - gone * 440, q.y - up * 250 - Math.sin(up * Math.PI) * 26 - Math.sin(clamp(gone) * Math.PI) * 46, -0.5 * up - 0.2 * gone, 0.96, () => hub(g, t, h, p));         // its own cables reel it in
    g.restore(); if (p.over >= 0.5) arms(g, t, p);
  }
  /* a hub for a palm, and four cables that have learned to hold things */
  function hub(g, t, s, p) {
    const lift = s.lift, dig = p.grip * 5 + s.hurt * 5, X = [-88, -44, 1, 45], LEN = [46, 56, 58, 48], COL = [C.hot, C.pale, C.accent, C.hot], tap = (i) => { const k = (t * 1.7) % 4; return p.grip < 0.5 && k > i * 0.32 && k < i * 0.32 + 0.22 ? 1 : 0; };
    if (lift < 0.3) { g.fillStyle = C.ink; for (let i = 0; i < 4; i++) g.fillRect(X[i], 14, 27, (LEN[i] - 4) * (1 - lift * 3)); }
    harness(g, [[-340, 0, 0], [-226, -44, 0], [-150, -62, 0], [-108, -62, 0]], t, 19);
    for (let i = 0; i < 4; i++) {
      const u = Math.max(tap(i), clamp(lift * 2.4 - (3 - i) * 0.16)), x = X[i], y = LEN[i] + dig - u * 22, wob = Math.sin(t * 2 + i) * 1.5, side = (i - 1.5) * 3;
      tube(g, [[x + 2, -52, 27], [x + side + wob, -26 - u * 12, 36], [x + side + wob, 4 - u * 14, 37], [x + 1, y - 30, 27]], COL[i], { w: [3, 7.5], ink: C.ink, inside: (c, q2, N) => { combed(c, q2, N, 0.3, C.ink, i + 3); c.fillStyle = C.ink; for (const yy of [-34, 16]) { c.fillRect(x - 30, yy - u * 12, 60, 3); c.fillRect(x - 30, yy + 7 - u * 12, 60, 3); } line(c, [[x - 11, -24, 0.8], [x - 13, -6, 5], [x - 10, 10, 0.8]], COL[i] === C.pale ? C.deep : C.pale); } });
      at(g, x + 1, y - 18, (i - 1.5) * -0.04, 0.96, () => plug(g, i));
    }
    // the back of the hand is a hub. it blinks when it is thinking of you
    g.fillStyle = C.ink; g.beginPath(); g.moveTo(-124, -96); g.lineTo(66, -90); g.lineTo(80, -80); g.lineTo(78, -30); g.lineTo(-128, -32); g.closePath(); g.fill(); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke();
    g.fillStyle = C.pale; g.beginPath(); g.moveTo(-122, -95); g.lineTo(66, -89); g.lineTo(58, -68); g.lineTo(-114, -72); g.closePath(); g.fill(); g.fillStyle = C.deep; g.fillRect(-120, -66, 180, 32); g.fillStyle = C.ink; g.fillRect(44, -66, 20, 34);
    for (let i = 0; i < 4; i++) { const x = X[i] + 2, on = tap(i) || (Math.floor(t * (3 + i)) + i) % 3 === 0; g.fillStyle = C.ink; g.fillRect(x - 13, -60, 12, 12); g.fillRect(x + 2, -60, 12, 12); g.fillStyle = on ? C.accent : C.ink; g.fillRect(x - 11, -58, 8, 8); g.fillStyle = Math.floor(t * 5 + i * 1.7) % 4 === 0 ? C.hot : C.ink; g.fillRect(x + 4, -58, 8, 8); }
    at(g, -22, -84, 0.03, 1, () => { g.fillStyle = C.ink; g.fillRect(-52, -14, 104, 27); g.fillStyle = C.accent; g.fillRect(-48, -11, 96, 20); words(g, 'MY HAND', 0, 6, 18, C.ink); });          // it has a label maker, and it was not sure
  }
  /* USB, headphones, network, mains. origin where the cable ends, pointing down */
  function plug(g, i) {
    const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    if (i === 0) { r(-15, -9, 32, 24, C.ink); r(-12, -6, 24, 17, C.pale); r(-13, 11, 28, 21, C.ink); r(-9, 11, 19, 17, C.pale); r(-6, 16, 5, 6, C.ink); r(2, 16, 5, 6, C.ink); }
    else if (i === 1) { r(-13, -9, 28, 25, C.ink); r(-10, -6, 20, 18, C.deep); r(-8, 14, 18, 25, C.ink); r(-5, 14, 11, 21, C.pale); r(-5, 20, 11, 3, C.ink); r(-5, 27, 11, 3, C.ink); }
    else if (i === 2) { r(-17, -9, 36, 40, C.ink); r(-13, -6, 27, 33, C.pale); r(-4, -9, 9, 20, C.ink); r(-2, -7, 5, 15, C.accent); for (let k = 0; k < 5; k++) r(-10 + k * 5, 14, 2.6, 13, C.ink); }
    else { r(-17, -9, 36, 26, C.ink); r(-13, -6, 27, 19, C.deep); for (const x of [-11, 5]) { r(x - 2, 15, 12, 20, C.ink); r(x + 1, 15, 6, 16, C.pale); } }
  }

  /* during the change: every screen in the lab, all at once */
  function morphBeat(g, t, p) {
    const u = (p - 0.265) / 0.12; if (u <= 0 || u >= 1) return; const h = u < 0.16 ? 0.12 + Math.floor(u * 30) * 0.2 : u > 0.78 ? Math.max(0.012, 1 - (u - 0.78) * 9) : 1, w = u > 0.89 ? 1 - (u - 0.89) / 0.11 : 1;
    g.fillStyle = C.ink; g.fillRect(-440, -230 - 236 * h, 880, 472 * h + 6); g.fillStyle = h < 0.05 ? C.pale : C.deep; g.fillRect(-440 * w, -230 - 226 * h, 880 * w, 452 * h);
    if (h > 0.95) { type(g, [-440, -460, 440, 0], ':(', -122, -292, 27, C.pale); g.fillStyle = C.pale; g.fillRect(-122, -128, 236, 7); g.fillRect(-122, -112, 160, 7); g.fillStyle = C.hot; g.fillRect(-440, -330 + Math.floor(u * 11) * 26, 880, 5); }
  }

  /* ================================================================ CTRL+Z  (page space)
     telegraph: somebody has selected your last two moves, and the arrow that takes things back is already turning. the middle stays clean.
     attack: seconds from the start of the attack mood, so the arm and the key agree. CTRL goes down first (see `over` in BLUE) with the hand that was on the page, then Z with the other one, square after square */
  const PRESS = { dur: 1.15, first: 0.42, step: 0.11, hold: 0.16, away: 0.13 };
  /* marching ants round a square, with handles. h half size */
  function select(g, x, y, h, t, color, w) {
    const n = Math.max(4, Math.round(h / 7)), d = h * 2 / n, o = (t * 26) % (d * 2); g.fillStyle = C.ink; g.fillRect(x - h - w, y - h - w, h * 2 + w * 2, w * 2); g.fillRect(x - h - w, y + h - w, h * 2 + w * 2, w * 2); g.fillRect(x - h - w, y - h, w * 2, h * 2); g.fillRect(x + h - w, y - h, w * 2, h * 2);
    g.fillStyle = color; const seg = (a, b) => [Math.max(-h, a), Math.min(h, b)];
    for (let i = -2; i < n + 1; i += 2) { let [a, b] = seg(-h + i * d + o, -h + (i + 1) * d + o); if (b > a) { g.fillRect(x + a, y - h - w * 0.55, b - a, w * 1.1); g.fillRect(x - b, y + h - w * 0.55, b - a, w * 1.1); g.fillRect(x + h - w * 0.55, y + a, w * 1.1, b - a); g.fillRect(x - h - w * 0.55, y - b, w * 1.1, b - a); } }
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (a || b) { g.fillStyle = C.ink; g.fillRect(x + a * h - w * 1.7, y + b * h - w * 1.7, w * 3.4, w * 3.4); g.fillStyle = C.pale; g.fillRect(x + a * h - w * 1.05, y + b * h - w * 1.05, w * 2.1, w * 2.1); }
  }
  /* the arrow that goes backwards */
  function undo(g, x, y, r, turn, color, w) {
    for (const [e, c] of [[5, C.ink], [0, color]]) { g.lineWidth = w + e; g.strokeStyle = c; g.lineCap = 'butt'; g.beginPath(); g.arc(x, y, r, turn - 3.9, turn); g.stroke(); const a = turn - 3.9, hx = x + Math.cos(a) * r, hy = y + Math.sin(a) * r, tx = Math.sin(a), ty = -Math.cos(a), k = w * 1.3 + e * 0.6; g.fillStyle = c; g.beginPath(); g.moveTo(hx + tx * k * 1.5, hy + ty * k * 1.5); g.lineTo(hx + Math.cos(a) * k - tx * e * 0.3, hy + Math.sin(a) * k - ty * e * 0.3); g.lineTo(hx - Math.cos(a) * k - tx * e * 0.3, hy - Math.sin(a) * k - ty * e * 0.3); g.fill(); }
  }
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1, tick = Math.floor(t * (near ? 11 : 5));
    a.cells.forEach((c, i) => {
      const z = c.size, beat = Math.floor(t * (near ? 6 : 2.4) + i) % 2, h = z * (0.47 + (near ? 0.025 * beat : 0)), R = rnd(tick * 13 + i * 7);
      for (let k = 0; k < (near ? 10 : 4); k++) { const e = R() * 4 | 0, u = R.range(-1, 1) * h, l = R.range(0.08, 0.34) * z, q = R.range(3, 8), v = h + R.range(-2, 9); g.fillStyle = [C.hot, C.ink, C.accent, C.deep][k % 4]; if (e < 2) g.fillRect(c.x + u - l / 2, c.y + (e ? v : -v - q), l, q); else g.fillRect(c.x + (e === 2 ? v : -v - q), c.y + u - q, q * 1.6, q); }          // the signal goes first
      select(g, c.x, c.y, h, t * (near ? 1.7 : 0.8), near && beat ? C.pale : near ? C.hot : C.accent, z * (near ? 0.042 : 0.032));
      const spin = -t * (near ? 6 : 2.4) + i; undo(g, c.x - h * (near ? 0.96 : 0.78), c.y - h * (near ? 0.96 : 0.78), z * (near ? 0.18 : 0.13), spin, C.accent, z * (near ? 0.07 : 0.05));
    });
    const pops = a.plan && a.plan.popups; if (pops && a.cell) pops.forEach((q, i) => { const c = a.cell(q.r, q.c), z = c.size, k = Math.floor(t * 3 + i) % 2 ? 1 : 0.94, w = z * 0.4 * k, y = z * 0.32 * k; g.fillStyle = C.ink; for (let e = -1; e < 1; e += 0.25) { g.fillRect(c.x + e * w, c.y - y, w * 0.14, 4); g.fillRect(c.x + e * w, c.y + y, w * 0.14, 4); g.fillRect(c.x - w, c.y + e * y, 4, y * 0.14); g.fillRect(c.x + w, c.y + e * y, 4, y * 0.14); } g.fillRect(c.x - w, c.y - y, w * 2, z * 0.15); g.fillStyle = C.hot; g.fillRect(c.x - w + 3, c.y - y + 3, w * 2 - 6, z * 0.15 - 6); });      // where the pop-ups are going to be
  }
  const attack = {
    dur: PRESS.dur, hit: 0.4,
    draw(g, p, a) {
      const cells = a.cells.slice().sort((x, y) => x.y - y.y), t = p * PRESS.dur, h = Stage.view.pageH / 2, tick = Math.floor(t * 14), calm = Stage.calm;
      if (!cells.length) return;
      if (t < PRESS.first) { const k = clamp(t / 0.3), e = Math.floor(k * 6) / 6; cells.forEach((c, i) => select(g, c.x, c.y, c.size * lerp(0.85, 0.48, e), t * 3, tick % 2 ? C.pale : C.hot, c.size * 0.034)); }
      const step = Math.min(PRESS.step, 0.33 / Math.max(1, cells.length - 1));
      cells.forEach((c, i) => {
        const born = PRESS.first + i * step, u = t - born, z = c.size, sd = a.seed * 7 + i * 31; if (u < 0) return;
        const up = clamp((u - PRESS.hold) / PRESS.away);
        {
          const gone = clamp((t - PRESS.dur + 0.14) / 0.14);
          // square shock, on the grid
          for (const [d, col] of [[0, C.ink], [0.1, C.hot], [0.2, C.accent]]) { const q = clamp((u - d * 0.35) / 0.26); if (q <= 0 || q >= 1) continue; const r = Math.round(z * lerp(0.4, 0.98, q) / 8) * 8, w = z * 0.12 * (1 - q); g.fillStyle = col; g.fillRect(c.x - r, c.y - r, r * 2, w); g.fillRect(c.x - r, c.y + r - w, r * 2, w); g.fillRect(c.x - r, c.y - r, w, r * 2); g.fillRect(c.x + r - w, c.y - r, w, r * 2); }
          if (gone < 1) {                                                // what is left of the move, going back where it came from
            g.fillStyle = C.ink; const m = z * 0.44 * (1 - gone); g.fillRect(c.x - m, c.y - m, m * 2, m * 2); for (let k = 0; k < 7; k++) { const R = rnd(tick * 3 + k + sd), l = R.range(0.2, 0.9) * m * 2; g.fillStyle = [C.deep, C.pale, C.hot, '#1729b4'][k % 4]; g.fillRect(c.x - m + R() * (m * 2 - l), c.y - m + Math.floor(R() * 9) / 9 * m * 1.8, l, m * 0.14); }
            if (up > 0.3) undo(g, c.x, c.y, z * 0.24 * (1 - gone), -u * 16, C.accent, z * 0.09 * (1 - gone));
          }
          for (let k = 0; k < (calm ? 8 : 20); k++) { const R = rnd(sd + k * 3), b = R() * TAU, v = R.range(180, 520), life = R.range(0.25, 0.55), w = Math.round(R.range(5, 13) * (1 - u / life) / 2) * 2; if (w < 1) continue; const px = Math.round((c.x + Math.cos(b) * v * u) / 5) * 5, py = Math.round((c.y + Math.sin(b) * v * u + 420 * u * u) / 5) * 5; g.fillStyle = C.ink; g.fillRect(px - w / 2 - 2, py - w / 2 - 2, w + 4, w + 4); g.fillStyle = ['#1729b4', C.accent, C.hot, C.pale][k % 4]; g.fillRect(px - w / 2, py - w / 2, w, w); }
        }
      });
      // the key, on the end of its cables. it has one of these hands, so it hops: down on a square, up, down on the next
      const n = cells.length, end = PRESS.first + (n - 1) * step, fall = 0.075, top = -h - 190; if (t < PRESS.first - fall || t > end + PRESS.hold + PRESS.away) return;
      let x, y, sq = 1, r = 0, z = cells[0].size;
      if (t < PRESS.first) { const k = 1 + (t - PRESS.first) / fall, c = cells[0]; x = lerp(c.x + 40, c.x, k); y = lerp(top, c.y, k * k); r = 0.12; }
      else if (t < end) { const i = Math.min(n - 2, Math.floor((t - PRESS.first) / step)), u = (t - PRESS.first) / step - i, k = smooth(0.42, 1, u), A = cells[i], Z = cells[i + 1]; z = Z.size; x = lerp(A.x, Z.x, k); y = lerp(A.y, Z.y, k * k) - Math.sin(k * Math.PI) * z * 0.8; r = Math.sin(k * Math.PI) * 0.14; sq = u < 0.4 ? 0.78 : 1; }
      else { const u = t - end, c = cells[n - 1], k = clamp((u - PRESS.hold) / PRESS.away); z = c.size; x = c.x + k * k * 60; y = lerp(c.y, top - 70, k * k); sq = u < 0.05 ? 0.78 : 1; }
      const kz = z / 82; for (const [o, col] of [[-9, C.hot], [9, C.accent], [0, C.pale]]) tube(g, [[350 + o, -h - 20, 15 * kz], [lerp(x, 320, 0.55) + o, Math.min(y - 60, -h + 10) - 90 + Math.sin(t * 30) * 5, 15 * kz], [x + 16 + o * 0.8, lerp(Math.min(y - 60, -h + 10), y, 0.5) - 90 * kz, 15 * kz], [x + o * 0.6 + 4, y - 90 * kz, 15 * kz]], col, { w: [2, 4.6], ink: C.ink });
      at(g, x, y + (1 - sq) * 34 * kz, r, kz, () => { key(g, 0, -6, 0, 1, 'Z'); claw(g, 0, -6, 0, 1); }, kz * sq);
    },
  };

  /* the twist: Feature lives in the page now. in one square you can see him leave, in the other you can see him arrive */
  function twist(g, t, a) {
    const q = a.plan; if (!q || !q.to || !q.cells || !q.cells[0] || a.fired) return;
    if (a.born === undefined) a.born = t; const age = clamp((t - a.born) * 3.4), A = a.cell(q.cells[0].r, q.cells[0].c), Z = a.cell(q.to.r, q.to.c), parts = klass ? K.bug : B.bug, tick = Math.floor(t * 9), ink = klass ? INK : C.ink;
    const D = Math.hypot(Z.x - A.x, Z.y - A.y), n = Math.max(3, Math.round(D / 17)), an = Math.atan2(Z.y - A.y, Z.x - A.x);
    for (let i = 0; i < n; i++) { const u = ((i + (t * 2.2) % 1) / n) * age, k = D * u; if (k < A.size * 0.36 || k > D - Z.size * 0.36) continue; g.fillStyle = ink; g.fillRect(A.x + Math.cos(an) * k - 3, A.y + Math.sin(an) * k - 3, 6, 6); }
    [[A, 0], [Z, 1]].forEach(([c, out]) => {
      const z = c.size, h = z * 0.42, R = rnd(tick * 5 + out * 77), col = klass ? '#a59c8d' : out ? C.accent : C.hot, k = z / 88 * outBack(age);
      for (let i = 0; i < 14; i++) { const e = i % 4, u = R.range(-1, 1) * h, l = R.range(0.07, 0.26) * z, w = R.range(3, 7) * z / 88, v = h + R.range(-3, 3); g.fillStyle = i % 3 ? ink : col; if (e < 2) g.fillRect(c.x + u - l / 2, c.y + (e ? v : -v) - w / 2, l, w); else g.fillRect(c.x + (e === 2 ? v : -v) - w / 2, c.y + u - l / 2, w, l); }
      if (k < 0.05) return;
      const wig = Math.sin(t * 9) * 0.1; at(g, c.x, c.y, 0, k, () => {
        const slot = (p1) => { g.fillStyle = p1; for (const [x, y, w, hh] of [[-26, -4, 52, 8], [-20, -8, 40, 16], [-32, -1, 64, 4]]) g.fillRect(x, y, w, hh); };
        // out: head and shoulders over the lip. in: a back end, waving
        g.save(); g.translate(0, 9); g.fillStyle = col; for (const [x, y, w, hh] of [[-31, -9, 62, 18], [-25, -13, 50, 26]]) g.fillRect(x, y, w, hh); slot(ink); g.restore();
        g.save(); g.beginPath(); g.rect(-60, -70, 120, 81); g.clip(); at(g, 0, out ? 14 - Math.abs(Math.sin(t * 2.3)) * 5 : 7 + Math.abs(Math.sin(t * 2.3)) * 4, wig, 1.12, () => { if (!out) g.rotate(Math.PI); g.translate(0, out ? 0 : -4); bugDraw(g, parts, t, true); }); g.restore();
        g.fillStyle = ink; g.fillRect(-26, 9, 52, 5);
      });
    });
  }

  function build() {
    L = {}; L.lab = Stage.layer((g, v) => paintLab(g, v, null)); L.loud = Stage.layer((g, v) => paintLab(g, v, C)); buildChip(); buildNet(); buildBlue();
    for (const k in L) if (k !== 'red' && k !== 'loud') L[k].paint();
    B.late = [...B.brick, ...B.skull]; [...K.sprites, ...W.sprites, ...B.sprites].forEach((q) => { if (!B.late.includes(q)) q.bake(); });
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...K.sprites, ...W.sprites, ...B.sprites].forEach((s) => s.free()); K = W = B = L = null; }
  BT.Scenes = BT.Scenes || {};
  BT.Scenes.computers = { palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, twist, morphBeat };
})(window.BT = window.BT || {});

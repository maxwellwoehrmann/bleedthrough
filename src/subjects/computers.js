/* TIC TAC GO: Computers. Chip, who has been awake since Tuesday, and Blue Screen, who has never been asleep.

   The parts, in order:
     PIXELS   square brushes: everything on a screen is drawn on a grid, everything else is drawn by hand
     LAB      the classroom: a projector with nothing to say, and ten cans
     CHIP     poses, then parts, then draw
     NETWORK  the world: one blue, later one red
     BLUE SCREEN  poses, then the wall of monitors, then phase two's skull
     CTRL+Z   telegraph and attack, in page space
   The echo: two blank rectangles for eyes, the ears on top, braces, and cables where strings should be. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, rnd, noise1, seed, merge, form, blot, brush, feather, hatch } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner, sill, hash } = F, Stage = BT.Stage;
  /* a key is pressed down on your page. Across the page lies beside them, and it is pressed on the lower edge of their window: so much higher. low: how deep the whole thing reaches down upright */
  const rise = (low) => (Stage.view.side ? low - Stage.view.b : 0);

  const C = { ink: '#05070f', deep: '#0a3cff', hot: '#ff2f6a', accent: '#35f28a', pale: '#eef4ff' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const words = (g, str, x, y, size, color, font = 'Thick', align = 'center') => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.font = `${size}px ${font}`; g.fillText(str, x, y); };
  /* what moves but does not bend is painted once and stamped, one picture for every color it can have. cel(list, colors, draw(g, color), box, zoom) -> { color: picture }. They go on a list, and are let go with the scene */
  const cel = (list, colors, draw, box, zoom = 1.2) => { const o = { live: draw }; for (const c of colors) list.push(o[c] = F.sprite((g) => draw(g, c), box, { still: true, zoom })); return o; };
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
  let K = null, B = null, L = null;            // Chip, Blue Screen, layers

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
  function late(pull, quiet) { let x = null, v = 0, last = 0; const f = (t, to) => { const dt = t - last; last = t; if (x === null || dt < 0 || dt > 0.3) { x = to; v = 0; } else if (dt > 0) { const [a, b, c, d] = spring(pull, quiet, dt), o = x - to; x = to + o * a + v * b; v = o * c + v * d; } return x; }; f.kick = (n) => { v += n; }; return f; }
  /* an empty hand does not suddenly hold something. If a mood wants another thing in it, the hand goes under the desk first and comes back with it.
     had(): what it holds now. holds(pose), give(pose, thing), down(pose, 0..1): how deep under the desk */
  const fetching = (poses, had, holds, give, down) => { const o = {}; for (const m in poses) { const q = poses[m]; o[m] = (mt, t, s) => { const p = typeof q === 'function' ? q(mt, t, s) : { ...q }, h = had(), want = holds(p); if (h === want) return p; if (m === 'crossed' && h === 'can') return p; if (m === 'hurt' || m === 'crossed') return give(p, h); return down(mt < 0.11 ? give(p, h) : p, mt < 0.11 ? 1 : 1 - outBack(clamp((mt - 0.11) / 0.17))); }; } return o; };
  const pulse = (u, a, b, c, d) => smooth(a, b, u) * (1 - smooth(c, d, u));       // up between a and b, down between c and d

  /* ================================================================ COLOUR
     Two pots of paint. The whole fight is ink on paper. In the last quarter of his health one thing in the room gets its colour, the light on the wall (s.flood up to 0.3); and with the last blow everything else, all of it together,
     and it breaks out of his face. R is the pot the brush is in right now: everything that is painted asks it at that moment, and whatever is kept says with dyed() which one it is for */
  const POT = {
    bare: { ink: INK, tube: null, light: PAPER, says: INK, sheet: PAPER, bad: INK, far: '#6a6055', mid: '#3d3530', dim: '#2b2421', rim: PAPER, glint: PAPER, led: PAPER, led2: PAPER, shell: INK },
    dusk: { light: C.deep, says: PAPER },                                // ink on paper, and the light on the wall is that blue that everybody who has ever owned a computer knows
    full: { light: C.deep, says: C.pale, sheet: C.pale, bad: C.hot, far: '#2440b8', mid: '#172a86', dim: '#0d1644', rim: C.deep, glint: C.pale, led: C.accent, led2: C.hot, shell: C.accent, ink: INK, tube: null },
    // the same room at night, when everything in it is on; and the same room on emergency light
    net: { ink: C.ink, tube: ['#0b2085', '#0a2cc0', C.deep], far: '#0a2cc0', mid: '#0b1a5e', dim: '#090f30', rim: C.deep, glint: C.deep, sheet: '#0a2cc0', bad: C.ink, led: C.accent, led2: C.hot },
    alarm: { ink: C.ink, tube: ['#5e0c2a', '#a3123f', C.hot], far: '#a3123f', mid: '#4a0b22', dim: '#1f0713', rim: '#c21c4f', glint: C.hot, sheet: '#a3123f', bad: C.ink, led: C.hot, led2: C.hot },
  };
  POT.dusk = Object.assign({}, POT.bare, POT.dusk); const R = Object.assign({}, POT.bare); let pot = 'bare', loud = false;
  const dyed = (which, fn) => { const was = pot; if (was === which) return fn(); pot = which; loud = which === 'full'; Object.assign(R, POT[which]); try { return fn(); } finally { pot = was; loud = was === 'full'; Object.assign(R, POT[was]); } };
  const wash = (g, old, now, paint) => paint(loud ? now : old), tint = (old, now) => (loud ? now : old);
  const soaked = (s) => clamp(((s.flood || 0) - 0.36) / 0.6);
  /* fn paints once, with the pot it is given; only while the colour runs is anything painted twice. Its front is square, like everything he looks at */
  function twice(g, s, fn) {
    const k = soaked(s); if (k < 1) dyed('bare', fn); if (k <= 0) return; if (k >= 1) return dyed('full', fn);
    const r = 40 + 660 * k * (0.35 + 0.65 * k), n = 26, q = 16; g.save(); g.beginPath(); let px = null, py = 0;
    for (let j = 0; j <= n; j++) { const v = j / n * TAU, z = 1 + 0.16 * hash(j % n * 13 + 5), x = Math.round(Math.cos(v) * r * z / q) * q, y = Math.round((-190 + Math.sin(v) * r * z * 0.86) / q) * q; if (px !== null) g.lineTo(x, py); g.lineTo(x, y); px = x; py = y; }
    g.closePath(); g.clip(); dyed('full', fn); g.restore();
  }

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
    const tall = (i) => Math.round(Math.sqrt(Math.max(0, (R + 0.4) * (R + 0.4) - i * i))), edge = (i) => (Math.abs(i) > R ? 1e9 : Math.max(-tall(i) * u, lid(i)));
    for (const part of [0, 1]) for (let i = -R; i <= R; i++) {        // all of the white first, or a tilted pupil has stripes. no column stands higher than both of its neighbours, and the corners of a shut eye hang on to it
      const h = tall(i), top = Math.max(edge(i), Math.min(edge(i - 1), edge(i + 1))), x = e.x + i * u - u / 2, q = i - px, shut = h * u + u <= top;
      if (!part) { g.fillStyle = c.white; if (shut) bar(g, box, x, e.y + top - u * 1.5, x + u + SEAM, e.y + top - u / 2); else bar(g, box, x, e.y + top - u / 2, x + u + SEAM, e.y + h * u + u / 2); }
      else if (!shut && Math.abs(q) <= P) { const k = Math.round(Math.sqrt(Math.max(0, (P + 0.4) * (P + 0.4) - q * q))); g.fillStyle = c.pupil; bar(g, box, x, Math.max(e.y + top - u / 2, e.y + (py - k) * u - u / 2), x + u + SEAM, e.y + (py + k) * u + u / 2); }
    }
    if (P > 1) { g.fillStyle = c.white; const y = e.y + (py - P + 0.5) * u - u / 2; if (y > e.y + lid(px)) bar(g, box, e.x + (px - P + 0.5) * u, y, e.x + (px - P + 1.5) * u + u * 0.4, y + u * 1.4); }
  }
  /* the grin. m: w half width, up corners, open, wave. drawn in the wall's own coordinates, moved by dx, dy into one screen */
  function pixelMouth(g, box, u, m, dx, dy, c, t) {
    const n = Math.floor(m.w / u), Q = (v) => Math.round(v / u) * u, col = [];
    for (let i = -n; i < n; i++) {
      const x = i * u + dx, k = (i + 0.5) / n; if (x + u < box[0] || x > box[2]) continue;
      const y0 = Q(-m.up * k * k + m.wave * Math.sin(i * 0.9 + t * 20) + m.skew * k * 12) + dy, h = Q(Math.max(u, m.open * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(k), 3.4)))));
      col.push([((i % 4) + 4) % 4, x, x + u + SEAM, y0, h, y0 + h, k]);
    }
    /* one colour after the other, or a tooth is seven thin ones */
    g.fillStyle = c.line; for (const [, x, X, y0, , y1] of col) bar(g, box, x, y0 - u, X, y1 + u);
    g.fillStyle = C.ink; for (const [, x, X, y0, h, y1] of col) if (h >= u * 2) bar(g, box, x, y0, X, y1);
    g.fillStyle = c.tongue; for (const [, x, X, , h, y1, k] of col) if (h > u * 6 && Math.abs(k) < 0.55) { const q = Q((0.55 - Math.abs(k)) * m.open * 0.7); if (q) bar(g, box, x, y1 - q, X, y1); }
    g.fillStyle = c.teeth; for (const [i, x, X, y0, h, y1] of col) if (h >= u * 2 && i !== 3) { const wide = h > u * 6, th = wide ? Math.min(h * 0.46, u * 2.6) : h * 0.5 - 1.6, end = i === 2 ? X - SEAM : X; bar(g, box, x, y0, end, y0 + th); bar(g, box, x, y1 - (wide ? th * 0.7 : th), end, y1); }
    g.fillStyle = c.wire; for (const [i, x, X, y0, h] of col) if (i === 1 && h >= u * 2) bar(g, box, x - 1, y0 + u * 0.8, X, y0 + u * 1.7);
  }
  /* letters for screens: 3 x 5, one bit each */
  const GLYPH = { ':': '000010000010000', '(': '011100100100011', 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', X: '101101010101101', O: '111101101101111', Y: '101101010010010', U: '101101101101111', L: '100100100100111', S: '111100111001111', E: '111100110100111', H: '101101111101101', I: '111010010010111', '!': '010010010000010', '?': '111001011000010', N: '110101101101101', '%': '101001010100101', 4: '101101111001001', 7: '111001010010010', Z: '111001010100111', C: '111100100100111', T: '111010010010010', R: '110101110101101', ' ': '000000000000000' };
  function type(g, box, str, x, y, u, color) { g.fillStyle = color; let q = x; for (const ch of String(str)) { const b = GLYPH[ch] || GLYPH['?']; for (let i = 0; i < 15; i++) if (b[i] === '1') bar(g, box, q + (i % 3) * u, y + Math.floor(i / 3) * u, q + (i % 3) * u + u + 0.4, y + Math.floor(i / 3) * u + u + 0.4); q += u * 4; } }

  /* ================================================================ THE LAB
     The computer room after hours. The projector is still on and shows Chip's desktop to the whole class, and he knows. That is all the light there is. Left and right of it the dead monitors of thirty years go back into the
     dark on their shelves, three high, and out of the ceiling grow the cables. Three depths: the light on the screen with the last row of desks in front of it; the shelves, which all run to one point behind his head; and the printer.
       L.lab in ink      L.dusk the same, and the light is blue      L.loud the room in all of its colours.        They are painted down to the edge of the desk and hardly further: there lies the page */
  const SKEW = -0.05, EYE = -200, LEFT = -238, RIGHT = 168;              // where the light ends on either side, and the shelves begin
  const tilted = (g, fn) => { g.save(); g.translate(0, -180); g.rotate(SKEW); g.translate(0, 180); fn(); g.restore(); };
  const LEVELS = [165, 22, -122], WALLS = [[1, 404], [1, 322], [1, 254], [1, 200], [-1, 410], [-1, 328], [-1, 264]];      // how far below his eyes each board is, at 400 from the middle. [which wall, x] of everything that stands on one
  const along = (x, h) => EYE + h * Math.abs(x) / 400;                     // anything h below his eyes on one of the two walls
  const quad = (x0, x1, top, low) => `${x0},${along(x0, top)}! ${x1},${along(x1, top)}! ${x1},${along(x1, low)}! ${x0},${along(x0, low)}!`;
  /* where the face turns up now and then: a screen in the dark that one can see on this glass */
  const haunted = (v) => WALLS[v.r > 290 ? 2 : 3];
  /* a monitor on one of the walls. It looks across to the other one, so we see it from the side: everything level on it runs to the point behind his head. n: which one it is */
  function dead(g, d, X, h, n) {
    const x = d * X, k = X / 400, edge = X < 280 ? R.rim : R.far, w = 43 * k, a = x - d * w, b = x + d * w, Q = rnd(141200 + n * 7), up = h - 97 - 8 * Q(), lit = `${a},${along(a, up)}`, in1 = a + d * 9 * k, in2 = b - d * 10 * k;      // a: the edge towards the light
    blot(quad(x - d * 13 * k, x + d * 15 * k, h - 14, h), { rough: 0.6 }).fill(g, R.ink); form(`${a},${along(a, up + 5)} ${a + d * 5 * k},${along(a, up)} ${b - d * 6 * k},${along(b, up)} ${b},${along(b, up + 6)} ${b},${along(b, h - 16)} ${b - d * 5 * k},${along(b, h - 9)} ${a + d * 5 * k},${along(a, h - 9)} ${a},${along(a, h - 15)}`, { w: [1, 2.4], rough: 0.8 }).draw(g, R.mid, R.ink);
    const mid = (in1 + in2) / 2, glass = blot(`${in1},${along(in1, up + 15)} ${mid},${along(mid, up + 9)} ${in2},${along(in2, up + 15)} ${in2 + d * 2.4},${along(in2, h - 55)} ${in2},${along(in2, h - 29)} ${mid},${along(mid, h - 24)} ${in1},${along(in1, h - 29)} ${in1 - d * 2.4},${along(in1, h - 55)}`, { rough: 0.5 }); g.lineWidth = 5 * k; g.lineJoin = 'round'; g.strokeStyle = R.ink; glass.trace(g); g.stroke(); glass.fill(g, R.dim);
    const p = (u, q) => { const X = lerp(in1, in2, u); return `${X},${along(X, lerp(up + 15, h - 29, q))}`; };      // a place on the glass
    g.save(); glass.clip(g); blot(`${p(0.3, -0.3)}! ${p(0.5, 0.3)} ${p(0.48, 0.7)} ${p(0.24, 1.3)}! ${p(1.3, 1.3)}! ${p(1.3, -0.3)}!`, { rough: 0.8 }).fill(g, R.ink); hatch(quad(in1 - d * 4, in2 + d * 4, up, h), { a: d * 0.9, s: 9 * k + 2, w: 2.6 * k, fray: 30, dash: 40 }).fill(g, R.ink);
    if (n % 3 !== 1) { blot(`${p(0.1, 0.1)} ${p(0.3, 0.06)}! ${p(0.25, 0.46)}! ${p(0.06, 0.48)}!`, { rough: 0.4 }).fill(g, R.glint); brush(`${p(0.17, 0)},${2.4 * k} ${p(0.14, 0.52)},${2.4 * k}`, { rough: 0.3 }).fill(g, R.dim); brush(`${p(0.02, 0.27)},${2.2 * k} ${p(0.33, 0.25)},${2.2 * k}`, { rough: 0.3 }).fill(g, R.dim); } g.restore();
    if (R.tube && X > 300) brush(`${a + d * 1.5},${along(a, h - 30)},1 ${a + d * 1.5},${along(a, up + 20)},3`, { rough: 0.8, dry: 0.4 }).fill(g, R.far); else brush(`${a + d * 1.5},${along(a, h - 14)},1 ${a + d},${along(a, h - 50)},${4.6 * k + 1} ${a + d * 1.6},${along(a, up + 3)},${3 * k + 1}`, { rough: 0.7 }).fill(g, edge); brush(`${lit},${2.4 * k + 0.8} ${x},${along(x, up)},${2.6 * k} ${b - d * 10 * k},${along(b, up)},.5`, { rough: 0.7, dry: 0.3 }).fill(g, edge);      // the edge the light finds, as far as it gets
    for (let i = 0; i < 3; i++) { const q = a + d * (12 + i * 8) * k; dot(g, q, along(q, h - 18), 2.4 * k, 2.6 * k, i ? R.ink : n % 2 ? R.led : R.led2); }
    if (R.tube) { shows(g, glass, Math.min(in1, in2), Math.max(in1, in2), up + 12, h - 27, n, X); return; }
    if (n % 7 === 2) at(g, in2 - d * 14 * k, along(in2, h - 66), d * 0.1, k, () => { blot('-15,-15! 15,-14! 14,16! -14,15!', { rough: 0.5 }).fill(g, R.sheet); words(g, 'no', 0, 6, 20, R.bad, 'Hand'); });      // somebody has tried
    if (n % 7 === 5) for (const q of [-1, 1]) brush(`${x - q * 15 * k},${along(x, up + 24)},${3 * k} ${x + q * 15 * k},${along(x, h - 38)},${5 * k}`, { rough: 0.6 }).fill(g, R.mid);
  }
  /* and what is on them when they are on, which none of them should be. Black on their own light, and darker the nearer they are: it is the far end of the room that is bright */
  function shows(g, glass, x0, x1, top, low, n, X) {
    const q = Math.floor((hash(n * 37 + 11) + 1) * 4.5), m = (top + low) / 2, W = (x1 - x0) / 80; if (q > 7) return; g.save(); glass.clip(g);
    g.translate((x0 + x1) / 2, along((x0 + x1) / 2, m)); g.transform(W, (along(x1, m) - along(x0, m)) / 80, 0, (low - top) * X / 400 / 60, 0, 0); g.fillStyle = R.tube[X > 300 ? 0 : X > 215 ? 1 : 2]; g.fillRect(-50, -60, 100, 120); g.fillStyle = R.ink; const r = (x, y, w, h) => g.fillRect(x, y, w, h);
    if (q === 0) for (const [x, y, w, h] of [[-20, -14, 8, 9], [-20, 7, 8, 9], [-2, -12, 7, 24], [3, -18, 12, 7], [3, 11, 12, 7]]) r(x, y, w, h);
    else if (q === 1 || q === 5) for (let i = 0; i < 6; i++) { r(-34, -24 + i * 8, 20 + 22 * (hash(n * 5 + i) + 1), 3.6); }
    else if (q === 2) { r(-22, -20, 44, 40); g.fillStyle = R.tube[2]; r(-18, -16, 36, 32); g.fillStyle = R.ink; r(-9, -6, 18, 17); }            // it has an eye on you
    else if (q === 3) { r(-26, -18, 54, 38); g.fillStyle = R.tube[2]; r(-23, -9, 48, 26); g.fillStyle = R.ink; r(-2.6, -6, 6, 12); r(-2.6, 9, 6, 5); }
    else if (q === 4) for (let i = 0; i < 9; i++) { r(-40 + 30 * (hash(n + i * 3) + 1), -28 + i * 6.4, 8 + 14 * (hash(n + i) + 1), 3.4); }
    else if (q === 6) { for (const x of [-10, 7]) { r(x, -24, 3, 48); r(-26, x - 1, 52, 3); } r(-22, -20, 8, 8); r(12, 13, 8, 8); r(-5, -4, 8, 8); }
    else for (let i = 0; i < 6; i++) r(-32 + i * 11, -18 + i * 7, 7, 50);
    hatch('-44,-34! 44,-34! 44,34! -44,34!', { a: 0.02, s: 7, w: 1.6, fray: 8 }).fill(g, R.ink); if (n % 4 === 1) for (const p of ['-6,-34,3 2,-8,2 -12,2,2 -4,34,1', '2,-8,2 22,-16,1.6 44,-10,.6', '-12,2,2 -30,-4,1.4 -44,6,.5']) brush(p, { rough: 0.6 }).fill(g, R.ink); g.restore();
  }
  /* cables, as they grow out of any ceiling in such a room. Over the light they are black, in the dark the light runs along them; and every one of them ends in a plug that fits nothing */
  function creepers(g) {
    const wires = ['-214,-470,7 -246,-350,8 -226,-282,7 -250,-222,7 -232,-170,6', '-256,-470,9 -228,-390,9 -262,-300,8 -240,-236,7 -262,-178,6', '182,-470,9 160,-380,9 184,-300,8 158,-236,8 178,-176,7', '150,-470,6 174,-372,7 156,-322,6 166,-286,5', '206,-470,8 196,-350,7 222,-280,7 204,-214,6 226,-160,5', '-292,-470,7 -284,-380,7 -306,-330,6 -296,-302,5', '300,-470,8 312,-372,8 292,-318,7 306,-262,6', '352,-470,7 340,-360,7 362,-292,6 346,-236,5'];
    for (const q of wires) brush(q, { rough: 0.8 }).fill(g, R.ink);
    for (const q of ['-262,-300,1 -244,-240,2.6 -259,-190,1', '182,-320,1 162,-240,2.8 174,-190,1', '203,-340,1 226,-280,2.8 208,-214,2.4 224,-172,1', '-286,-380,1 -303,-330,2.6 -295,-308,1', '313,-380,1 295,-318,2.8 305,-270,1', '342,-360,1 364,-292,2.6 349,-242,1']) brush(q, { rough: 0.6, dry: 0.2 }).fill(g, R.rim);
    for (const [x, y, a] of [[-232, -168, 0.2], [-262, -176, 0.1], [178, -174, -0.3], [166, -284, -0.2], [226, -158, -0.4], [306, -260, -0.2], [346, -234, 0.3]]) at(g, x, y, a, 1, () => { blot('-7,-4! 7,-4! 7,12! -7,12!', { rough: 0.4 }).fill(g, R.ink); g.fillStyle = R.rim; g.fillRect(-4.4, -2, 8.8, 10); g.fillStyle = R.ink; g.fillRect(-4.4, 2, 8.8, 2); g.fillStyle = R.rim; g.fillRect(-3.4, 10, 2, 6); g.fillRect(1.4, 10, 2, 6); });
  }
  const atTop = (v) => Math.max(-332, v.t + 15);      // as high up on the screen as one can read under the bar with his name
  function paintLab(g, v) {
    seed(141000); g.fillStyle = INK; g.fillRect(-520, -700, 1040, 780); const far = v.r + 60;
    tilted(g, () => {
      // the walls behind the shelves: not quite nothing
      for (const d of [-1, 1]) hatch(`${d * 180},-440! ${d * 440},-440! ${d * 440},20! ${d * 180},-60!`, { a: d * 0.35, s: 15, w: 2, fray: 60, dash: 70 }).fill(g, R.dim);
      // the screen, and his desktop on it. It falls apart at its edges into the dark
      blot(`${LEFT},-560! ${RIGHT},-560! ${RIGHT - 2},-330 ${RIGHT + 1},-104! ${LEFT + 2},-100! ${LEFT - 2},-330`, { rough: 1.6 }).fill(g, R.light);
      feather(`${RIGHT + 1},-540 ${RIGHT - 1},-330 ${RIGHT + 1},-110`, { n: 40, len: [10, 40], w: 10, dir: Math.PI, flat: 1 }).fill(g, INK); feather(`${LEFT - 1},-540 ${LEFT - 1},-330 ${LEFT + 1},-110`, { n: 38, len: [6, 26], w: 9, dir: 0, flat: 1 }).fill(g, INK);
      // the case it hangs out of, and the cables that hold up the ceiling. Upright that is behind the bar with his name
      blot(`${LEFT - 30},-700! ${RIGHT + 30},-700! ${RIGHT + 26},-352! ${LEFT - 26},-348!`, { rough: 1.2 }).fill(g, INK); feather(`${RIGHT},-356 -40,-352 ${LEFT},-352`, { n: 46, len: [6, 24], w: 10, dir: 1.5, flat: 1 }).fill(g, INK); brush(`${LEFT - 24},-361,3 -30,-364,4 ${RIGHT + 24},-365,3`, { rough: 0.8, dry: 0.2 }).fill(g, R.rim);
      for (const q of ['-300,-392,9 -190,-334,10 -60,-366,9 40,-386,8', '-120,-392,7 20,-342,8 120,-358,8 260,-396,7']) brush(q, { rough: 1 }).fill(g, INK); brush('-230,-358,1 -180,-337,3 -120,-347,1', { rough: 0.6, dry: 0.2 }).fill(g, R.rim);
      // what he looked up
      const y = atTop(v), x = Math.max(-219, 14 - v.r); g.fillStyle = INK; g.fillRect(x - 4, y - 4, 134, 32); g.fillStyle = R.sheet; g.fillRect(x, y, 126, 24); words(g, 'is 10 cans', x + 7, y + 18, 19, INK, 'Hand', 'left'); g.fillStyle = INK; g.fillRect(x + 102, y, 24, 24); g.lineWidth = 3; g.strokeStyle = R.sheet; g.beginPath(); g.arc(x + 112, y + 10, 5, 0, TAU); g.moveTo(x + 116, y + 14); g.lineTo(x + 121, y + 19); g.stroke();
      ['is 10 cans a lot', 'is 10 cans legal', 'why can i', '  hear blue'].forEach((q, i) => { if (y + 45 + i * 18 < -236) words(g, q, x + 3, y + 45 + i * 18, 15.5, R.says, 'Hand', 'left'); });
      // the last row of desks, before the light
      for (let i = 0; i < 9; i++) at(g, -214 + i * 46, -104 - i * 0.4, 0, 0.44, () => { blot('-46,-92! 44,-94! 48,-14! -48,-12!', { rough: 1.4 }).fill(g, R.far); blot('-16,-16! 16,-16! 26,4! -26,4!').fill(g, R.far); if (i % 3 === 1) blot('-20,-92! -6,-118 10,-112! 22,-92!', { rough: 1 }).fill(g, R.far); });
      blot('-252,-106! 186,-110! 190,-78! -256,-74!', { rough: 1.4 }).fill(g, INK); brush('-250,-106,2 -60,-108,3 186,-110,2', { rough: 1, dry: 0.2 }).fill(g, R.far);
      for (let i = 0; i < 5; i++) at(g, -206 + i * 92, -92, 0, 0.62, () => { form('-48,-96! 46,-97! 50,-14! -50,-12!', { w: [1, 3], rough: 1 }).draw(g, INK, R.mid); blot('-38,-86 0,-89 37,-86 40,-56 37,-28 0,-25 -38,-28 -41,-56').fill(g, R.dim); blot('-18,-14! 18,-14! 30,6! -30,6!').fill(g, INK); brush('-46,-96,1.4 0,-98,5 45,-97,2', { rough: 0.8 }).fill(g, R.rim); brush('-30,-76,1 -34,-62,6 -32,-48,.8', { rough: 0.5 }).fill(g, R.glint); });
      // the two walls of them, the far ones first
      for (const d of [-1, 1]) LEVELS.forEach((h, l) => {
        const a = d > 0 ? RIGHT + 6 : -LEFT + 4; if (a > far) return; blot(quad(d * a, d * 470, h, h + 11), { rough: 0.8 }).fill(g, INK); WALLS.forEach(([side, X], i) => { if (side === d && X - 60 < far && !(d > 0 && !l && X > 300)) dead(g, d, X, h, i * 3 + l); });
        brush(`${d * 250},${along(250, h + 2)},2 ${d * 350},${along(350, h + 2)},4 ${d * 470},${along(470, h + 2)},4.6`, { rough: 0.8, dry: 0.2 }).fill(g, R.far); brush(`${d * a},${along(a, h + 2)},1.6 ${d * 250},${along(250, h + 2)},3.4 ${d * 350},${along(350, h + 2)},.6`, { rough: 0.8, dry: 0.3 }).fill(g, R.rim); hatch(quad(d * a, d * 470, h + 12, h + 34), { a: Math.PI / 2, s: 8, w: 2.2, fray: 14 }).fill(g, R.dim);
      });
      for (const d of [-1, 1]) { const a = d > 0 ? RIGHT + 4 : -LEFT + 2; blot(`${d * a},-560! ${d * (a + 9)},-560! ${d * (a + 9)},60! ${d * a},60!`, { rough: 1 }).fill(g, INK); brush(`${d * a},-420,2 ${d * (a + 0.6)},-250,3.4 ${d * a},-96,1.4`, { rough: 0.8 }).fill(g, R.rim); }
      creepers(g);
      // the printer, and what is the matter with it
      if (v.r > 290) at(g, -12, 0, 0, 1, () => {
        blot('326,-128! 334,-186! 398,-192! 404,-134!', { rough: 1 }).fill(g, R.sheet); blot('366,-140! 380,-194! 420,-196! 424,-134!', { rough: 1 }).fill(g, INK); feather('370,-188 364,-134', { n: 7, len: [6, 20], w: 5, dir: Math.PI, flat: 1 }).fill(g, INK);      // all the paper it says it has not got
        form('286,-108! 300,-132! 430,-140! 452,-112! 452,-16! 282,-14!', { w: [2, 6], rough: 1 }).draw(g, INK, R.rim); blot('304,-127! 428,-134! 434,-119! 298,-112!', { rough: 0.8 }).fill(g, R.mid); blot('298,-70! 442,-74! 442,-56! 298,-53!', { rough: 0.8 }).fill(g, R.dim); feather('289,-104 287,-20', { n: 12, len: [10, 30], w: 5, dir: 0, flat: 1 }).fill(g, R.mid);
        form('306,-104! 350,-106! 350,-86! 306,-84!', { w: [1, 2], rough: 0.5 }).draw(g, R.dim, R.rim); for (const x of [370, 384]) dot(g, x, -96, 3.6, 3.6, x < 380 ? R.led2 : R.led);
      });
      at(g, v.r > 340 ? 286 : Math.min(262, v.r - 54), Math.max(-284, v.t + 41), 0.07, v.t > -330 ? 0.88 : 1, () => { g.fillStyle = INK; g.fillRect(-50, -32, 104, 70); form('-47,-32! 46,-34! 48,32! -46,34!', { w: [1.6, 4], rough: 0.7 }).draw(g, R.sheet, INK); words(g, 'PRINTER', 0, -8, 21, INK); words(g, 'NO.', 0, 23, 32, R.bad); for (const d of [-1, 1]) at(g, d * 42, -33, -d * 0.7, 1, () => { g.fillStyle = R.far; g.fillRect(-11, -4, 22, 8); }); });
    });
    g.fillStyle = INK; g.fillRect(-520, 2, 1040, 78); brush('-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4', { rough: 1.2 }).fill(g, R.glint);
  }
  function buildLab() { L.lab = Stage.layer((g, v) => dyed('bare', () => paintLab(g, v))); L.dusk = Stage.layer((g, v) => dyed('dusk', () => paintLab(g, v))); L.loud = Stage.layer((g, v) => dyed('full', () => paintLab(g, v))); }
  function classroom(g, t, s) {
    const hp = s.hp === undefined ? 1 : s.hp, f = smooth(0.02, 0.15, s.flood || 0);
    for (const k of soaked(s) < 1 ? ['dusk', 'loud'] : ['loud']) if (L[k].dirty && (f > 0 || hp < 0.34) && g.canvas.width > 16) { L[k].paint(); break; }       // painted in a quiet moment before anybody needs them, one at a time
    twice(g, s, () => {
      if (loud) lay(g, L.loud); else if (f >= 1) lay(g, L.dusk); else { lay(g, L.lab); if (f > 0) { const n = 20, q = f * (n + 5); g.save(); g.beginPath(); for (let i = 0; i < n; i++) { const w = clamp((q - i) / 5); if (w > 0) g.rect(-420, -430 + i * 18, 840 * Math.ceil(w * 12) / 12, 18.6); } g.clip(); lay(g, L.dusk); g.restore(); } }          // the picture is built up again, line by line, and this time it is blue
      lives(g, t, s);
    });
  }
  /* what is still awake in here: the cursor; the lights of whatever nobody has ever switched off; the printer; Feature, on his way across the search results (he came with the building); and a face that has no business being there */
  function lives(g, t, s) {
    const v = Stage.view, calm = s.calm; tilted(g, () => {
      if (t % 1.1 < 0.6) { g.fillStyle = INK; g.fillRect(Math.max(-219, 14 - v.r) + 91, atTop(v) + 4, 3, 17); }
      g.fillStyle = R.led; for (let i = 0; i < 9; i++) { const [d, X] = WALLS[i % 7], h = LEVELS[i % 3]; if (X > v.r || Math.floor(t * (1.2 + 0.7 * (i % 4)) + i) % 3) continue; const x = d * X + d * 30 * X / 400; g.fillRect(x - 1.8, along(x, h - 18) - 1.8, 3.6, 3.6); }
      if (v.r > 290) { const f = calm ? 0 : (t * 9) % 40; g.save(); g.beginPath(); g.moveTo(296, -62); g.lineTo(412, -65); g.lineTo(426, 6); g.lineTo(284, 6); g.clip(); g.fillStyle = R.sheet; g.fillRect(276, -70, 160, 90); for (let i = -1; i < 3; i++) words(g, 'NO', 346 + (i % 2 ? 22 : -22), -34 + i * 40 + f, 32, R.bad); g.fillStyle = INK; g.fillRect(276, -70, 160, 12); g.restore(); }
      const [d, X] = haunted(v), u = (t + 7.4) % 13, on = u < 2.2 && !(u < 0.3 && Math.floor(u * 20) % 2); if (on) face(g, d * X, LEVELS[1], X / 400, t);
      const w = (t * 0.03 + 0.2) % 1, e = Math.floor(t * 0.03 + 0.2) % 2 ? -1 : 1, stop = Math.sin(t * 0.9) > 0.2; at(g, e * lerp(-236, 176, w), -248 + Math.sin(w * 9) * 22, e * Math.PI / 2 + Math.cos(w * 9) * 0.3, 0.74, () => bugDraw(g, K.bug, t, stop));
    });
  }
  /* two eyes and a grin, on a screen that has no cable in it. He has never met it. Not yet */
  function face(g, x, h, k, t) {
    const u = 5 * k, y = along(x, h - 57), q = Math.floor(t * 4) % 9 > 6 ? 0 : 1, px = (a, b, w, l, c) => { g.fillStyle = c; g.fillRect(x + a * u - 0.2, y + b * u - 0.2, w * u + 0.4, l * u + 0.4); };
    px(-5.5, -5.4, 11, 10.8, R.light === C.deep ? R.light : INK); for (const d of [-4, 1]) { px(d, -3.6, 3, 3, R.glint); if (q) px(d + 1.2, -2.4, 1.2, 1.2, INK); else px(d, -3.6, 3, 2, INK); } px(-4, 1, 8, 2.4, R.glint); for (let i = -3; i < 4; i += 1.5) px(i, 1, 0.34, 2.4, INK); px(-5, 0, 1, 1.4, R.glint); px(4, 0, 1, 1.4, R.glint);
  }
  // ---- Feature
  const bugParts = (sd) => { seed(sd); return { body: form('0,-17! 11,-13 16,2 11,17 0,21 -11,17 -16,2 -11,-13', { w: [1.6, 3.4], rough: 0.5 }), head: blot('-9,-14! -7,-24 0,-27 7,-24 9,-14!', { rough: 0.4 }) }; };
  function bugDraw(g, b, t, walk) {
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const k = walk ? Math.sin(t * 22 + i * 2.1 + d) * 4 : 0; line(g, [[d * 9, -6 + i * 9, 3.6], [d * 21, -11 + i * 11 + k, 2.8], [d * 25, -3 + i * 13 + k, 1]], INK); }
    for (const d of [-1, 1]) line(g, [[d * 4, -24, 3], [d * 10, -34 + Math.sin(t * 7 + d) * 2, 0.8]], INK); b.head.fill(g, INK); b.body.draw(g, R.shell, INK); line(g, [[0, -14, 2], [0, 19, 3]], R.shell === INK ? PAPER : INK);
  }

  /* ================================================================ CHIP
     Head space: 0,0 is the bridge of his glasses; the head hangs at scene 0,-186.
       head   x y turn size       lens  what the glasses show: open 0..1, slant, and joy, cross, load, flat (a line, then nothing), blank (just glare)
       brow   [up, turn + is angry] of each, over the glasses: the glasses can lie
       slip   the glasses come off his nose: [x, y, turn]       lead looks elsewhere
       mouth  see BT.Figure.mouth       hood 0 down to his brows .. 1 thrown back       ears of the headset, 0 up .. 1 flat
       hand   wrist x, y, turn, fingers (BT.Figure.hand), elbow       hold 1 a can in it       crush, spill      over the arm is over the page
       pile   how badly the pyramid sways       typing speed of the left hand       grip, sink
       cinch  0..1 somebody pulled the drawstrings      esc  0..1 the key he would like to press now      zzz  0..1
       jab    1: his index finger is out and we see the back of his hand, because it is him (or the page) he puts it on */
  const KID = {
    idle: {
      x: 0, y: 0, turn: 0.05, size: 1, open: 0.5, slant: 0.1, brow: [[0, 0.1], [2, 0.1]], joy: 0, cross: 0, load: 0, flat: 0, blank: 0, slip: [0, 0, 0], lead: [0, 0, 0], hood: 0.2, ears: 0,
      mouth: { w: 27, l: 1, r: -4, top: 0, open: 1.5, skew: 0.5, tooth: 0, low: 0, grit: 0, tongue: 0, lip: 6 },
      hand: [190, -62], wrist: -1.32, fingers: { curl: [0.62, 0.66, 0.68, 0.7], spread: 0.1, thumb: 0.35, tuck: 0.3, lean: 0 }, elbow: [262, -6], hold: 1, tip: 0.24, crush: 0, spill: 0, over: 0, pile: 0.1, type: 1, grip: 0, sink: 0, shoulders: 0, stare: 1, cinch: 0, esc: 0, jab: 0, zzz: 0, nose: 0, sweat: 0, flop: 0,
    },
    /* a very long sip, round the edge of a grin */
    smug: (mt, t) => ({ y: 0, turn: 0.13, joy: 1, hood: 0.5, brow: [[-3, 0.35], [13, -0.2]], mouth: { w: 31, l: 5, r: -15, top: 1, open: 11, skew: 0.3, grit: 1, tooth: 8, lip: 7 }, hand: [108 + Math.sin(t * 17) * 1.2, -34], wrist: -1.12, tip: -0.34, elbow: [240, 24], ears: 0.2 + 0.2 * Math.sin(t * 7), type: 0, stare: 0 }),
    /* is there any left. there is one drop left */
    shake: (mt, t) => { const k = pulse(mt, 0.1, 0.3, 1.0, 1.2), up = pulse(mt, 1.1, 1.35, 2.3, 2.6), sh = Math.sin(mt * 38) * k; return { x: 6 + 4 * up, y: -2 - 6 * up, turn: 0.06 + 0.12 * up, lead: [0.9, -0.3 - 0.4 * up, Math.max(k, up)], open: 0.5 + 0.5 * up, mouth: { w: 20 - 4 * up, l: 1, r: lerp(-4, 1, up), top: 0, open: 1.5 + 9 * up, skew: 0.5 * (1 - up), tooth: 0, lip: 6 }, hand: [lerp(184, 128, up), -104 - 12 * k - 72 * up + 9 * sh], wrist: -1.32 + 0.12 * sh + 0.5 * up, tip: 0.08 + 0.1 * sh - 2.4 * up, elbow: [262, -14 - 40 * up], type: 1 - Math.max(k, up), ears: 0.2 * k + 0.3 * up, stare: 0 }; },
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
      const k = smooth(0, 0.35, mt); return { y: 13, x: -4, turn: 0.02, size: 1.07, blank: 1, brow: [[-3, 0.9], [-3, 0.9]], hood: 0, slip: [0, lerp(10, -2, k), 0], mouth: { w: 40, l: -7, r: -15, top: 0, open: 14, skew: 0.2, grit: 1, tooth: 9, lip: 6 }, hand: [98 + 14 * (1 - k), lerp(-70, -102, k) + Math.sin(t * 40) * 0.8], wrist: -1.08, jab: 1, elbow: [244, 6], hold: 0, ears: 0.7, pile: 0.5, type: 0, grip: 1, shoulders: -8, stare: 0 };
    },
    /* one finger. ENTER */
    attack: (mt) => ({
      y: track(mt, [[0, 12], [0.24, -20], [0.33, 30, 1], [1.05, 0]]), size: track(mt, [[0, 1.07], [0.24, 0.98], [0.33, 1.19, 1], [1.05, 1]]), turn: track(mt, [[0, 0.02], [0.24, 0.14], [0.33, -0.08, 1], [1.05, 0.05]]), blank: 1, brow: [[2, 1], [2, 1]], hood: 0.4, ears: 1, pile: 1,
      mouth: { w: 38, l: -2, r: -4, top: -4, open: track(mt, [[0, 14], [0.24, 24], [0.33, 44, 1], [1.05, 6]]), tooth: 10, low: 6, tongue: 1, skew: 0, lip: 6, grit: 0 },
      hand: track(mt, [[0, [98, -102]], [0.24, [196, -286]], [0.33, [118, -57 - rise(96)], 1], [0.74, [118, -53 - rise(96)]], [0.86, [176, -84 - 0.4 * rise(96)]], [1.05, [180, 60]]]), wrist: track(mt, [[0, -1.08], [0.24, -0.1], [0.33, -2.94, 1], [0.74, -2.94], [1.0, -1.32]]), jab: 1, elbow: track(mt, [[0, [244, 6]], [0.24, [262, -150]], [0.33, [232, -164 - 0.4 * rise(96)], 1], [0.74, [234, -160 - 0.4 * rise(96)]], [0.86, [262, -60 - 0.2 * rise(96)]], [1.05, [262, 40]]]), hold: 0, over: mt > 0.28 && mt < 0.82 ? 1 : 0, type: 0, grip: 1, stare: 0,
    }),
    roar: (mt, t) => ({ y: -12 + Math.sin(t * 27) * 3, turn: 0.1 + Math.sin(t * 5) * 0.04, size: 1.05, joy: 1, brow: [[10, 0.5], [10, 0.5]], hood: 0.9, ears: 0.4 + 0.4 * Math.sin(t * 27), mouth: { w: 38, l: -9, r: -12, top: 0, open: 44 + Math.sin(t * 27) * 5, tooth: 10, low: 0, tongue: 1, skew: 0, lip: 6 }, hand: [200, -146 + Math.sin(t * 13) * 6], tip: 0.5, spill: 0.7, pile: 0.8, type: 0, grip: 1, shoulders: -10, stare: 0 }),
    /* battery. and then, for the first time since Tuesday, sleep */
    dying: (mt, t) => {
      const k = smooth(0.56, 0.72, mt), z = smooth(1.9, 3, mt), br = Math.sin(t * 2.2) * 3 * smooth(0.9, 1.3, mt);
      return { y: track(mt, [[0, -6], [0.22, 0], [0.5, 10], [0.7, 150, 1], [0.8, 128], [0.92, 138]]) + br - (Stage.view.side ? 0.7 * k * clamp(6 - Stage.view.b, 0, 60) : 0), x: 6 * k, turn: track(mt, [[0, 0.02], [0.5, 0.1], [0.7, 0.3, 1]]), open: 0.3, flat: smooth(0.1, 0.44, mt), brow: [[-2, -0.6], [-2, -0.6]], hood: 0, ears: smooth(0.1, 0.5, mt), mouth: { w: 18, l: 3, r: 3, top: 0, open: 9 * (1 - k), tooth: 0, lip: 6 }, hand: [186, -96 + 30 * k], tip: 0.5 * k, wrist: -1.3, type: 0, grip: 0, pile: Math.sin(clamp((mt - 0.64) * 1.6) * Math.PI), sink: 200 * z * z, stare: 0, zzz: smooth(0.95, 1.1, mt) };
    },
  };
  const KID_PART = { x: 'head', y: 'head', turn: 'head', size: 'head', open: 'eyes', slant: 'eyes', brow: 'eyes', joy: 'cut', cross: 'now', load: 'cut', flat: 'cut', blank: 'cut', slip: 'loose', lead: 'eyes', hood: 'loose', ears: 'loose', mouth: 'face', hand: 'hand', wrist: 'wrist', fingers: 'fingers', elbow: 'elbow', hold: 'now', tip: 'loose', crush: 'cut', spill: 'cut', over: 'now', pile: 'soft', type: 'soft', grip: 'soft', sink: 'soft', shoulders: 'body', stare: 'soft', cinch: 'face', esc: 'now', jab: 'now', zzz: 'soft', nose: 'cut', sweat: 'soft', flop: 'loose' };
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
  const PALM = { fill: PAPER, ink: INK, nail: INK, hi: PAPER, nails: true }, WARM = { fill: C.pale, ink: INK, nail: C.hot, hi: C.pale, nails: true }, INKY = { fill: INK, ink: INK, nail: INK, hi: INK };

  function buildChip() {
    seed(140100); K = { look: F.gaze(240), sprites: [], nerve: late(7, 1), was: null, wasT: 0, has: 'can', held: 'can', turns: 0, show: false, dragX: late(12, 0.24), dragY: late(15, 0.26) };
    K.pose = mover(KID.idle, fetching(KID, () => K.held, (p) => (p.hold === 0 ? (p.esc ? 'key' : '') : 'can'), (p, h) => ({ ...p, hold: h === 'can' ? 1 : 0, esc: h === 'key' ? 1 : 0 }), (p, k) => ({ ...p, hand: F.mix(p.hand || KID.idle.hand, [184, 74], k), elbow: F.mix(p.elbow || KID.idle.elbow, [262, 60], k) })), KID_PART, KID_TEMPO);
    const spr = (draw, box, o) => { const q = F.sprite(draw, box, o); K.sprites.push(q); return q; };
    // the hood: one black tent with a face in it. head space
    K.hood = blot('-150,150! -146,90 -128,40 -124,-20 -112,-80 -78,-132 -34,-162 14,-172! 62,-150 100,-104 122,-48 126,12 134,60 152,104 158,150! 40,196 -40,196', { rough: 1, step: 5 });
    K.hoodLn = all(['-134,96,1 -118,30,5.4 -114,-30,4 -98,-84,.8', '104,-88,1 118,-36,4.6 120,20,4.4 136,84,1', '-104,-20,.6 -101,20,3.4 -113,64,.6', '108,8,.6 107,44,3 118,80,.6', '-58,-140,.6 -20,-157,4.2 16,-161,3 42,-151,.6'], brush, { rough: 0.7, dry: 0.15 }); K.hoodFe = merge(feather('-124,-20 -118,30 -134,96', { n: 12, len: [6, 22], w: 5, dir: 0.1, flat: 1 }), feather('124,-44 124,16 140,84', { n: 12, len: [6, 20], w: 5, dir: Math.PI - 0.1, flat: 1 }));
    K.mouthOf = form('-78,40 -90,-10 -82,-66 -52,-108 0,-122 54,-108 86,-64 90,-8 76,42 44,82 0,98 -46,82', { w: [5.8, 8], shade: -1.4 });
    // his face, lit from below by whatever is on the screen
    K.face = form('-60,-60 -66,-6 -56,40 -30,72 0,82 30,72 58,38 66,-8 60,-60 0,-90', { w: [1.4, 3.6], shade: 0.6 });
    // he cuts his fringe himself. it is dark when he does it
    K.dusk = blot('-92,-130! 92,-130! 92,12! 68,-12! 60,7! 46,-13! 37,3! 24,-15! 5,15! -4,-13! -19,1! -29,-17! -45,5! -55,-12! -66,11! -92,14!');
    K.side = blot('80,-14! 57,26! 35,55! 23,96! 100,96! 100,-14!');       // it begins as a point behind the glasses, never above them
    K.sideFe = feather('64,16 46,42 34,58 24,90', { n: 11, len: [6, 17], w: 5, dir: Math.PI - 0.25, flat: 1 }); K.duskFe = feather('-84,8 -66,4', { n: 3, len: [8, 20], w: 5, dir: 1.5 });
    K.nose = merge(blot('3,-4! 10,10 16,24 12,32 1,33! 7,26 1,12!'), brush('-9,27,.9 -5,33,3.6 3,34.6,2.4 9,33.4,3.6 14,28,1'));
    K.bags = all(['-57,26,1 -35,39.5,5.8 -12,28,1', '-47,40,1 -32,47.5,4.2 -17,41,1', '15,28,1 36,39.5,5.6 53,27,1'], brush); K.bag = brush('20,41,1 32,47.5,4.2 44,40,1');      // since Tuesday
    // the headset. it came with ears. he has stopped explaining
    const bow = [[-122, -26], [-112, -92], [-66, -150], [6, -178], [76, -154], [116, -96], [126, -28]], strap = (k, w) => brush(bow.map(([x, y]) => `${x * k},${(y + 20) * k - 20},${w}`).join(' '));
    K.band = strap(1, 13); K.bandIn = strap(0.965, 36);
    K.ear = form('-32,18! -14,-70! 37,-14! 26,18!', { w: [4, 6] }); K.earIn = blot('-20,6! -10,-49! 22,-14! 16,6!');
    K.cup = form('-19,-34 -24,0 -19,36 0,44 19,36 24,0 19,-34 0,-42', { w: [3, 6], rough: 0.6 }); K.cupIn = blot('-9,-22 -13,2 -9,24 1,30 11,24 14,2 10,-22 1,-28', { rough: 0.5 });
    // body, scene space
    K.torso = blot('-214,60! -206,-10 -176,-56 -120,-86 -60,-96 60,-96 122,-84 180,-52 208,-8 216,60!', { rough: 1.2 });
    K.chest = ['bare', 'full'].map((w) => Object.assign(spr((g) => dyed(w, () => hoodie(g)), [-226, -106, 228, 62], { zoom: 1 }), { pot: w }));
    K.usb = spr((g) => { g.fillStyle = INK; g.fillRect(-13, -4, 26, 26); g.fillRect(-10, 20, 20, 20); g.fillStyle = PAPER; g.fillRect(-9, 0, 18, 18); g.fillRect(-6, 20, 12, 16); g.fillStyle = INK; g.fillRect(-3.4, 25, 2.6, 5); g.fillRect(1, 25, 2.6, 5); }, [-15, -6, 15, 42], { still: true });
    K.can = [0, 1, 2, 3].map((n) => { const k = n % 2, tin = n > 1 ? C.accent : PAPER; return spr((g) => {
      seed(140500 + k); const f = form(k ? '-18,-30! 0,-33 19,-28! 11,-8! 20,4 13,16! 19,33! 0,37 -18,32! -11,14! -20,2 -12,-12!' : '-17,-34! 0,-37 18,-34! 20,-28! 20,30! 16,38! 0,41 -16,38! -19,30! -19,-28!', { w: [2.4, 5.4], rough: 0.6 }); f.draw(g, tin, INK);
      f.within(g, () => { blot('10,-44! 8,0 12,44! 40,44! 40,-44!').fill(g, INK); g.fillStyle = INK; g.fillRect(-24, -28, 50, 3); g.fillRect(-24, 27, 50, 3); blot('4,-24! -13,4! -2,3! -8,25! 9,-3! -1,-2! 10,-24!', { rough: 0.4 }).fill(g, INK); });
    }, [-28, -44, 30, 48]); });
    K.bug = bugParts(140600);
    K.mitt = blot('-172,-49! -122,-59 -86,-67 -46,-69 -10,-61 22,-48 44,-29 57,-6 54,20! 44,15 30,13 16,15 8,33! -2,15 -16,12 -30,15 -38,33! -46,15 -60,12 -74,15 -81,33! -88,16 -100,13 -112,16 -121,35! -172,34!');
  }

  /* one wire and five brackets, in the middle of the teeth, or where they meet */
  function braces(g, m) {
    const W = m.w, sk = m.skew * W * 0.6, cy = 2 * m.top - (m.l + m.r) / 2, dy = m.grit > 0.5 ? m.open * 0.5 : m.tooth * 0.45, P = (k) => { const v = 1 - k; return [v * v * -W + 2 * v * k * sk + k * k * W, v * v * m.l + 2 * v * k * cy + k * k * m.r + dy * Math.min(1, 6 * k * v)]; };
    const z = clamp(m.open * 0.21, 2.5, 3.6); line(g, [0.04, 0.27, 0.5, 0.73, 0.96].map((k) => [...P(k), 3]), INK); g.fillStyle = INK; for (const k of z < 3 ? [0.2, 0.4, 0.6, 0.8] : [0.17, 0.34, 0.5, 0.66, 0.83]) { const [x, y] = P(k), a = P(k - 0.05), b = P(k + 0.05); at(g, x, y, Math.atan2(b[1] - a[1], b[0] - a[0]), 1, () => g.fillRect(-z, -z, z * 2, z * 2)); }
  }
  const LEAN = 7.7, SAYS = [['YOU', 'LOSE'], ['NICE', 'TRY!']];          // so often he leans in and lets the glasses talk
  /* what his glasses are showing. x, y centre of the lens, w, h half sizes */
  function lens(g, t, x, y, w, h, side, p, o, [PAPER, INK]) {                    // the two colours the picture is made of. the lids are black either way
    const u = 6, box = [x - w, y - h, x + w, y + h], tq = Math.floor(t * 10) / 10, lit = o.lit;
    const flat = clamp(p.flat), k = flat < 0.5 ? lerp(1, 0.07, flat * 2) : 0.07, m = flat < 0.5 ? 1 : 1 - (flat - 0.5) * 2;
    g.fillStyle = flat > 0.02 ? BT.Ink.INK : lit > 0.3 ? o.glow : PAPER; g.fillRect(x - w, y - h, w * 2, h * 2);
    if (flat > 0.02) { g.fillStyle = PAPER; bar(g, box, x - w * m, y - h * k, x + w * m, y + h * k); return; }
    if (lit > 0.3) { g.fillStyle = INK; bar(g, box, x - 5, y - 9, x + 5, y + 9); return; }
    if (p.blank > 0.5) { g.fillStyle = INK; const q = clamp((t % 2.2) / 0.34) * 2 - 1; g.save(); g.beginPath(); g.rect(x - w, y - h, w * 2, h * 2); g.clip(); g.beginPath(); for (const [a, b] of [[q * 90 - 8, 5], [q * 90 + 6, 13]]) { g.moveTo(x + a, y - h); g.lineTo(x + a + b, y - h); g.lineTo(x + a + b - 22, y + h); g.lineTo(x + a - 22, y + h); } g.fill(); g.restore(); return; }
    if (o.lean > 0.35) { const w = SAYS[Math.floor(t / LEAN) % 5 === 3 ? 1 : 0][side < 0 ? 0 : 1], q = w.length > 3 ? 3.2 : 4; type(g, box, w, x + side * 3.4 - (w.length * 2 - 0.5) * q, y - q * 2.5, q, INK); return; }
    const c = { white: INK, dim: PAPER, pupil: PAPER }; if (p.nose > 0.5) { const q = x - side * 17; g.fillStyle = INK; bar(g, box, q - 9, y - 3, q + 9, y + 15); g.fillStyle = PAPER; bar(g, box, q - 5.4, y + 0.6, q + 0.6, y + 6.6); g.fillStyle = BT.Ink.INK; bar(g, box, x - w, y - h, x + w, y - h + 6); return; }
    if (p.joy > 0.5 || p.cross > 0.5 || p.load > 0.5) {
      if (p.load > 0.5) { const q = Math.floor(t * 6 + (side > 0 ? 3 : 0)) % 6; g.fillStyle = INK; for (let i = 0; i < 3; i++) { const z = q === i ? 7 : 4.6; bar(g, box, x + (i - 1) * 17 - z, y - z - (q === i ? 3 : 0), x + (i - 1) * 17 + z, y + z - (q === i ? 3 : 0)); } return; }          // the three dots of somebody who is still typing
      if (p.cross > 0.5) { g.fillStyle = INK; for (let i = -2; i < 3; i++) { const q = side * (Math.abs(i) * 6 - 6); bar(g, box, x + q - 5, y + i * 6 - 3, x + q + 5, y + i * 6 + 3); } return; }
      pixelEye(g, box, 5, { x, y: y + 2, r: 4, joy: 1, cross: 0, load: 0, open: 1, slant: 0, look: o.look, pupil: 0.3 }, c, t); return;
    }
    const open = p.open * (1 - o.shut), lid = y - h + Math.round((1 - Math.min(1, open)) * h * 2 / 3) * 3;                     // lids are two black bars and a bad night
    const px = x + Math.round(o.look.x * 3.2) * u, py = y + Math.round(o.look.y * 1.6) * u, r = open > 1 ? 4 : 9; g.fillStyle = INK; bar(g, box, px - r, Math.max(lid, py - r), px + r, py + r); if (r > 5) { g.fillStyle = PAPER; bar(g, box, px - r + 2.6, Math.max(lid, py - r + 2.6), px - r + 8, py - r + 8); }
    g.fillStyle = BT.Ink.INK; const n = 10; for (let i = 0; i < n; i++) { const q = Math.min(y + h, lid + Math.round(p.slant * side * -(i - n / 2) * 1.6 / 3) * 3) - y + h; if (q > 0) g.fillRect(x - w + i * w * 2 / n - 1, y - h - 1, w * 2 / n + 2, q + 1); }        // they reach under the frame
  }

  /* black, and what the light in the room finds on it. */
  function hoodie(g) {
    seed(140300); K.torso.fill(g, INK); const c = tint(PAPER, C.hot);
all(['-74,-92,.6 -126,-80,4.6 -164,-58,3.4 -192,-26,.6', '-98,-76,.6 -134,-62,3 -156,-42,.6', '76,-92,.6 126,-79,4.6 164,-56,3.4 192,-24,.6', '100,-74,.6 136,-60,3 156,-40,.6'], brush, { rough: 0.8, dry: 0.2 }).fill(g, c);
  }
  const student = (g, t, s) => twice(g, s, () => kid(g, t, s)), studentHand = (g, t, s) => twice(g, s, () => kidHand(g, t, s));
  function kid(g, t, s) {
    const p = stance(t, s), calm = s.calm ? 0 : 1, lean = s.mood === 'idle' && !s.morph && !K.show ? F.beat(t, LEAN, 3.2, 0.3, 0.12, 1) * p.stare * calm : 0, lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, still = 1 - lean, breath = Math.sin(t * 1.2) * still, sway = Math.sin(t * 0.5) * still;
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, p.sink - 8 * blow);
    pyramid(g, t, p, blow, calm);
    // ---- body: a hoodie that has given up
    g.save(); g.translate(0, breath * -2.4 + p.shoulders); K.chest[loud ? 1 : 0].draw(g); g.restore();
    // ---- head
    const see = K.look(s, t, 0, -186), hx = p.x + sway * 2.4 + see.x * 3 * still, hy = -180 + p.y - breath * 1.6 + lean * 10 - s.beat * 3, size = 0.93 * p.size * (1 - blow * 0.05) * (1 + lean * 0.1), turn = (p.turn + sway * 0.02) * still * (1 - lit) - lean * 0.09;
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size);
    const lagX = clamp((K.dragX(t, hx) - hx) / 40, -1, 1) * calm, lagY = clamp((K.dragY(t, hy) - hy) / 40, -1, 1) * calm;        // whatever is loose arrives later
    const back = p.hood + lagY * 0.5, wh = (x, y, o) => { const d = clamp((-y - 20) / 150); o[0] = x * (1 + d * 0.02 * Math.sin(t * 1.1)) + (Math.sin(t * 0.8 + y * 0.02) * 2 + lagX * 16) * d; o[1] = y + d * (back - 0.2) * 14; };
    const flick = t % 5.3 < 0.24 ? Math.sin(t * 40) * 0.2 : 0;
    for (const d of [-1, 1]) at(g, d * 92, -118 + back * 4, d * (0.36 + p.ears * 0.75 * (d > 0 ? 1 - p.flop * 0.9 : 1) + lit * -0.16) + (d > 0 ? flick : 0) + lagX * 0.5 - d * lagY * 0.4, 1.06, () => { g.save(); g.scale(d, 1); wash(g, PAPER, C.accent, (c) => { K.ear.draw(g, INK, c); K.earIn.fill(g, c); }); g.restore(); });
    K.hood.fill(g, INK, wh); K.bandIn.fill(g, INK); wash(g, PAPER, C.accent, (c) => K.band.fill(g, c)); K.hoodLn.fill(g, tint(PAPER, C.hot), wh);
    for (const d of [-1, 1]) at(g, d * 126 + 2, 6, d * 0.06, 1, () => { wash(g, PAPER, C.accent, (c) => K.cup.draw(g, c, INK)); K.cupIn.fill(g, INK); if (Math.floor(t * 2 + (d > 0 ? 0.5 : 0)) % 2) dot(g, 1, 2, 5, 5, tint(PAPER, C.hot)); });
    const cn = p.cinch, hole = cn < 0.02 ? undefined : (x, y, o) => { const k = 1 - 0.36 * cn, a = Math.atan2(y - 8, x), w = 1 + 0.08 * cn * Math.sin(a * 9 + 0.5); o[0] = x * k * w; o[1] = 8 + (y - 8) * k * w; }, tight = hole && ((x, y, o) => { hole(x, y, o); o[0] *= 0.9; o[1] = 8 + (o[1] - 8) * 0.92; });
    wash(g, PAPER, C.hot, (c) => K.mouthOf.draw(g, INK, c, hole));
    const m = { ...p.mouth }; m.open += s.talk * 12 * Math.abs(Math.sin(t * 12)) + lit * 14; if (lean) { m.w += 8 * lean; m.l -= 7 * lean; m.r -= 10 * lean; m.skew *= 1 - lean; }
    const drop = Math.max(0, m.open - 8) * 0.9, jaw = (x, y, o) => { const k = smooth(24, 80, y); o[0] = x * (1 - drop * 0.0016 * k); o[1] = y + drop * k; };
    K.mouthOf.within(g, () => {
      if (hole) { g.translate(0, 4 * cn); g.scale(1 - 0.1 * cn, 1 - 0.1 * cn); }
      wash(g, [PAPER, INK], [C.pale, C.hot], ([a, b]) => { K.face.draw(g, a, INK, jaw); K.face.within(g, () => { K.side.fill(g, b, jaw); K.sideFe.fill(g, b, jaw); g.save(); g.translate(0, -50 - back * 14 + lit * 46); K.dusk.fill(g, INK); g.restore(); }, jaw); });
      if (Math.abs(p.slip[1]) <= 12) { K.bags.fill(g, INK); if (m.r > -8) K.bag.fill(g, INK); }        // a grin takes the room of the fourth one
      // his actual eyes. rarely seen
      if (Math.abs(p.slip[1]) > 12) for (const d of [-1, 1]) { dot(g, d * 33, -14, 16, 15, INK); dot(g, d * 33, -13, 13, 12.4, PAPER); if (p.cross > 0.5) line(g, [[d * 22, -9, 1.4], [d * 34, -4, 4.6], [d * 44, -9, 1.2]], INK); else dot(g, d * 33 + see.x * 5, -14 + see.y * 3, 3.6, 3.6, INK); }
    }, tight);
    g.lineWidth = 3; g.strokeStyle = INK; if (hole) { K.mouthOf.mid.trace(g, tight); g.stroke(); } else g.stroke(K.mouthOf.inn.p[0]);        // however wide he opens his mouth, there is a dark line between his chin and the hood
    if (hole) {                                                       // a drawstring bag with a boy in it. what stuck out sticks out. the pleats start where the edge goes in
      const pleat = tint(PAPER, C.hot); for (let i = 0; i < 9; i++) { const a = (i * TAU - Math.PI / 2 - 0.5) / 9, c = Math.cos(a), d = Math.sin(a), r = (1 - 0.4 * cn) / Math.hypot(c / 90, d / (d < 0 ? 128 : 90)), at2 = (n, b) => [Math.cos(a + b) * (r + n), 8 + Math.sin(a + b) * (r + n)], l = (30 + 12 * hash(i * 3)) * cn, b = 0.07 * (i % 2 ? 1 : -1); line(g, [[...at2(1, 0), 8 * cn], [...at2(8 + l * 0.4, b * 0.5), 4.4 * cn], [...at2(8 + l, b), 0.6]], pleat); }
    }
    if (cn < 0.5) K.nose.fill(g, INK);
    if (cn < 0.5) { g.save(); g.translate(2, 56); F.mouth(g, m, { ink: INK, teeth: PAPER, tongue: PAPER }, { n: 6 }); if (m.open > 9 && m.tooth) braces(g, m); if (m.r < -8 && p.tip > -0.2) line(g, [[m.w + 4, m.r - 9, 0.8], [m.w + 8.5, m.r, 4], [m.w + 4, m.r + 9, 0.8]], INK); g.restore(); }
    // ---- glasses
    const shut = lit > 0 || lean > 0.1 || p.esc > 0.1 ? 0 : F.blink(t, 5.2) > 0.3 ? 1 : 0, look = { x: lerp(see.x, p.lead[0], p.lead[2]), y: lerp(see.y, p.lead[1], p.lead[2]) }, info = { lit, glow: s.glow || PAPER, lean, shut, look };
    at(g, p.slip[0], -5 + p.slip[1], p.slip[2], (1 + lean * 0.05) * (1 - 0.05 * cn), () => {
      wash(g, [PAPER, INK, PAPER], [C.deep, C.pale, C.pale], (c) => { g.fillStyle = INK; g.fillRect(-75.5, -29.5, 151, 59); for (const d of [-1, 1]) { const x = d * 36.5; g.fillStyle = c[2]; g.fillRect(x - 35, -25.5, 70, 51); g.fillStyle = INK; g.fillRect(x - 31, -21.5, 62, 43); lens(g, t, x, 0, 28, 19, d, p, info, c); } });
      g.save(); g.rotate(-0.16); g.fillStyle = INK; g.fillRect(-13, -14, 26, 21); g.fillStyle = PAPER; g.fillRect(-9, -10, 18, 13); g.restore();          // tape
    });
    if (cn < 0.3 && lit < 0.5) for (const [i, d] of [[0, -1], [1, 1]]) F.brow(g, d * 38 + p.slip[0] * 0.3, -14, { up: p.brow[i][0], ang: p.brow[i][1], arch: 0.3, w: 0.95, s: 0.92, flip: -d }, INK);
    if (p.sweat > 0.3) { const q = (t * 0.5) % 1, k = Math.min(1, q * 6) * smooth(0.3, 0.7, p.sweat); F.drop(g, -57, 24 + q * q * 46, 7.5 * k, Math.PI / 2, tint(PAPER, C.pale), INK); }
    if (cn > 0.5) { const w = Math.sin(t * 30) * 1.4 * calm; dot(g, 3 + w, 33, 15, 13, INK); dot(g, 3 + w, 32, 12, 10.4, PAPER); dot(g, -2 + w, 37, 2.8, 2, INK); dot(g, 8 + w, 37, 2.8, 2, INK); line(g, [[-15, 57, 1], [-5, 53, 5.4], [9, 54, 5.4], [20, 59, 1]], INK); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-36 + p.slip[0], -5 + p.slip[1], 25], [36 + p.slip[0], -5 + p.slip[1], 25]], mouth: [2, 56, Math.max(24, m.w)], chin: [2, 84 + drop], brow: [0, -58, 48], top: [0, -128, 74, 56], k: 0.92 });
    g.restore();
    if (hy < -112) at(g, 0, breath * -2.4 + p.shoulders, 0, 1, () => type(g, [-60, -60, 60, 60], ':(', -21, -42, 6.6, tint(PAPER, C.accent)));          // how he feels, printed on the front. not when he is asleep on it
    // drawstrings. they fit in the wall
    for (const d of [-1, 1]) { const x = d * 47, w = Math.sin(t * 1.5 + d) * 5 + noise1(t * 20, d + 5) * 9 * p.pile + lagX * 34, y0 = hy + (104 + 26 * cn) * size; const x0 = hx + d * (40 - 22 * cn), y1 = hy + 74 - 8 * cn; line(g, [[x0, y1, 8], [x + d * 6, y0, 9], [x + w * 0.5, y0 + 26, 8]], INK); line(g, [[x0, y1, 3.6], [x + d * 6, y0, 4.4], [x + w * 0.5, y0 + 26, 4]], tint(PAPER, C.pale)); at(g, x + w * 0.5, y0 + 26, -w * 0.02, 0.86, () => K.usb.draw(g)); }
    if (p.zzz > 0.05) for (let i = 0; i < 3; i++) { const u = (t * 0.42 + i / 3) % 1, z = (4 + 7 * u) * p.zzz * Math.min(1, (1 - u) * 5); if (z < 3) continue; g.save(); g.translate(hx + 62 + u * 96 + Math.sin(u * 7) * 10, hy - 96 - u * 130); g.rotate(0.14 * Math.sin(u * 6)); for (const q of [-2, 2]) { type(g, [-99, -99, 99, 99], 'Z', -z * 1.5 + q, -z * 2.5, z, PAPER); type(g, [-99, -99, 99, 99], 'Z', -z * 1.5, -z * 2.5 + q, z, PAPER); } type(g, [-99, -99, 99, 99], 'Z', -z * 1.5, -z * 2.5, z, INK); g.restore(); }
    if (s.mood === 'crossed' && K.held === 'can' && s.moodT > 0.03 && s.moodT < 0.7) { const u = s.moodT - 0.03; at(g, 156 - u * 60, -98 - 330 * u + 1150 * u * u, 0.1 - u * 7, 1.14, () => K.can[tint(0, 2)].draw(g)); }          // that was a full one
    arm(g, t, s, p, breath, p.over < 0.5 ? 0 : 1);
    g.restore();
  }
  /* ten cans. he counted. four, three, two, one */
  function pyramid(g, t, p, blow, calm) {
    const sw = p.pile * calm; let k = 0;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) { const x = -222 + r * 20 + i * 40, y = -26 - r * 65, w = Math.sin(t * (2 + sw * 9) + k) * (0.012 + 0.05 * sw) * (r + 1), top = r === 3, dx = Math.sin(t * (1.1 + sw * 8)) * (1 + sw * 5) * r * 1.4; at(g, x + dx, y - (top ? Math.abs(Math.sin(t * 14)) * 9 * sw : 0) - blow * r * 7, w + (top ? 0.16 * Math.sin(t * 1.7) : 0), 1, () => wash(g, 0, 2, (c) => K.can[c === 2 ? 2 : 0].draw(g))); k++; }
  }
  /* the can in his left hand, held up the way people do it: the hand is on the right of it and behind it, four fingertips come round to the front and stop short of the lightning, the thumb is on the far side and only its tip looks out.
     0,0 is the middle of the grip, r half as wide as the can, wx, wy where the sleeve begins */
  const TIPS = [[-25, 16.4, 0], [-8.6, 16.8, -4], [7.8, 16, -1], [22.6, 13.8, 4]];
  function clutch(g, S, r, wx, wy, thing) {
    F.hold.digit(g, [[-8, -4, 17], [-21, -18, 17], [-27, -31, 14]], S, { bare: 1, root: 0, w: [2.6, 4.4] }); tube(g, [[wx, wy, 35], [lerp(wx, r + 22, 0.5), lerp(wy, 2, 0.5), 47], [r + 22, 0, 59], [r + 6, -0.6, 62]], S.fill, { w: [1.4, 4.4], ink: S.ink, blunt: 0.7 });
    thing(); for (let i = 3; i >= 0; i--) { const [y, w, e] = TIPS[i]; F.hold.digit(g, [[r + 20, y + 1.6, w * 0.94], [r + 9, y - 0.6, w * 1.06], [3 + e, y + 1, w * 0.92]], S, { root: i ? 10 : 3 }); }
  }
  /* something flat, by its lower edge at 0,0: the thumb is on it, the rest of the hand goes behind it and stays there. wx, wy as above */
  function nip(g, S, wx, wy, thing) {
    tube(g, [[wx, wy, 35], [lerp(wx, 8, 0.5), lerp(wy, 10, 0.55), 42], [4, 4, 44], [-6, -22, 38]], S.fill, { w: [1.4, 4.4], ink: S.ink });
    thing(); F.hold.digit(g, [[lerp(wx, 6, 0.55), lerp(wy, 10, 0.6), 27], [7, 11, 23], [-3, -6, 18.6], [-11, -22, 14.6]], S, { root: 30 });
  }
  /* his left hand from the back, with the index finger out. The other three turn away from us at the second joint, so there is nothing to see behind it. Wrist at 0,0, fingers up like BT.Figure.hand */
  function jab(g, S) {
    F.hold.digit(g, [[16, -6, 21], [31, -30, 18.5], [27, -56, 14]], S, { bare: 1, root: 0 });
    tube(g, [[0, 6, 44], [0, -18, 50], [-1, -48, 55]], S.fill, { w: [1.4, 4.6], ink: S.ink, blunt: 0.5 });
    [[-22, -45, -28, -66, 14.6], [-9.6, -51, -13, -78, 16.6], [4, -53, 2.6, -82, 17]].forEach(([a, b, c, d, w]) => F.hold.digit(g, [[a, b, w], [(a + c) / 2, (b + d) / 2, w * 1.04], [c, d, w * 1.04]], S, { bare: 1, root: 14 }));
    F.hold.digit(g, [[17, -46, 18], [20, -84, 17.4], [18, -114, 13.8]], S, { root: 16 });
  }
  function arm(g, t, s, p, breath, part) {
    const x = p.hand[0] + Math.sin(t * 0.7) * 2, y = p.hand[1] - breath * 2, a = p.wrist, c = Math.cos(a), d = Math.sin(a), ex = p.elbow[0], ey = p.elbow[1], can = p.hold > 0.97, drain = p.tip < -0.6, key = !can && p.esc > 0.05;
    // whatever he holds, the forearm runs straight into the hand: from the thing at gx, gy towards the elbow, and the sleeve begins at wx, wy
    let gx = x + c * 4 + d * 40, gy = y + d * 4 - c * 40, wx = x - d * 16, wy = y + c * 16, q = a;
    if (key) { gx = x + d * 134 + 24; gy = y - c * 134 + 47; }
    if (key || can && !drain) { const ux = ex - gx, uy = ey - gy, l = (key ? 74 : 66) / Math.hypot(ux, uy); wx = gx + ux * l; wy = gy + uy * l; q = Math.atan2(-ux, uy); }
    // two bones: out of the shoulder, round the elbow, down to the wrist. over the page only the lower one is over the page
    const line1 = tint(PAPER, C.hot), W = 78, over = p.over > 0.5, dx = 190 - ex, dy = -34 - ey;
    if (part !== 2) tube(g, [[190, -34, 74], [190 - dx * 0.5 + 6, -34 - dy * 0.5 - 4, 82], [ex, ey, W]], INK, { w: [0, 0], round: 1 });
    if (part === 1) return;
    tube(g, [[ex, ey, W], [lerp(ex, wx, 0.5) + 6, lerp(ey, wy, 0.5) + 3, 68], [wx, wy, 48]], INK, { w: [3, 5], ink: line1, blunt: 0.3, root: 50, ...(over ? { round: 1 } : {}) });       // its edge grows out of the elbow, also over the page: a line all the way round made a stump of it
    at(g, wx + Math.sin(q) * 4, wy - Math.cos(q) * 4, q, 1, () => { g.fillStyle = tint(PAPER, C.accent); g.fillRect(-25, -6, 50, 15); g.fillStyle = INK; for (let i = 0; i < 6; i++) g.fillRect(-22 + i * 8, -4, 3.6, 11); });
    const tin = () => { g.translate(0, p.crush > 0.6 ? -4 : -12);
      if (p.crush < 0.6) { line(g, [[2, -34, 7], [0, -58, 7], [-16, -74, 6]], INK); line(g, [[2, -34, 3], [0, -58, 3], [-16, -74, 2.6]], PAPER); }
      K.can[(p.crush > 0.6 ? 1 : 0) + tint(0, 2)].draw(g); if (p.spill > 0.3) for (let i = 0; i < 6; i++) { const u = (t * 1.9 + i / 6) % 1, q = -1.2 + hash(i * 5) * 0.9; F.drop(g, Math.cos(q) * 70 * u, -36 + Math.sin(q) * 80 * u + 110 * u * u, (6 - i * 0.4) * (1 - u * 0.4), Math.PI / 2 + q * 0.3, PAPER, INK); }
    };
    const esc = () => {                                                              // he has pressed it nine times
      const n = Math.max(0, Math.sin(t * 38)) * 5; g.fillStyle = INK; g.beginPath(); g.moveTo(-58, -46); g.lineTo(58, -48); g.lineTo(74, 46); g.lineTo(-74, 48); g.closePath(); g.fill(); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = PAPER; g.stroke();
      g.save(); g.translate(0, n - 5); g.fillStyle = PAPER; g.beginPath(); g.moveTo(-50, -49); g.lineTo(50, -51); g.quadraticCurveTo(57, -51, 58, -42); g.lineTo(62, 22); g.quadraticCurveTo(62, 30, 54, 30); g.lineTo(-54, 32); g.quadraticCurveTo(-62, 32, -62, 24); g.lineTo(-58, -42); g.quadraticCurveTo(-57, -49, -50, -49); g.fill(); type(g, [-90, -90, 90, 90], 'ESC', -44, -29, 8, INK); g.restore();
    };
    wash(g, PALM, WARM, (w) => { const S = w.fill ? w : INKY;
      if (key) {                                                                     // by its lower edge: the thumb on it, the fingers behind it
        at(g, gx, gy, 0, 1, () => nip(g, S, wx - gx, wy - gy, () => at(g, x + d * 134 - gx, y - c * 134 - gy, -0.06, p.esc, esc)));
      } else if (can && !drain) { const z = 0.94, cs = Math.cos(p.tip) / z, sn = Math.sin(p.tip) / z, vx = wx - gx, vy = wy - gy; at(g, gx, gy, p.tip, z, () => clutch(g, S, p.crush > 0.6 ? 19 : 24, vx * cs + vy * sn, vy * cs - vx * sn, () => at(g, 0, 0, 0, 1.14 / z, tin))); }
      else if (p.jab > 0.5 && !can) at(g, x, y, a, 1, () => jab(g, S));
      else at(g, x, y, a, 1, () => F.hand(g, p.fingers, S, { long: 1.1, slim: 0.96, shade: false, prop: can ? () => at(g, 4, -40, -a + p.tip, 1.14, tin) : null }));
    });
  }
  function kidHand(g, t, s) {
    const p = stance(t, s), side = Stage.view.side, q = corner(112, side ? -14 : -10), w = p.type, tap = (i) => { if (w < 0.3) return 0; const n = Math.floor(t * 7 * Math.min(2, Math.max(0.8, w))), busy = w > 2 || n % 23 < 15; return busy && Math.floor((hash(n * 7) * 0.5 + 0.5) * 4) === i ? 1 : 0; };        // he types on everything
    g.save(); if (p.sink) g.translate(-p.sink * 0.6, p.sink * 0.2);
    wash(g, PALM, WARM, (c) => F.grip(g, q.x, q.y, c.fill ? c : INKY, {
      s: 0.62, slim: 0.76, claws: 0.8, drum: tap, lift: s.lift, press: p.grip + s.hurt,
      arm: () => { tube(g, [...(side ? [[-900, 40, 132]] : []), [-380, 12, 128], [-240, -8, 118], [-128, -20, 92]], INK, { w: [3, 6], ink: tint(PAPER, C.hot) }); },
      over: () => {                                                      // half a glove, all winter
        K.mitt.fill(g, INK); g.beginPath(); [[-132, -24], [-110, -42], [-92, -26], [-72, -49], [-54, -30], [-34, -51], [-16, -30], [4, -45], [19, -23], [33, -35]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = 6; g.lineJoin = 'miter'; g.lineCap = 'butt'; g.strokeStyle = tint(PAPER, C.accent); g.stroke();
      },
    }));
    if (p.over >= 0.5) sill(g, () => { if (s.moodT > 0.32) enter(g, s.moodT - 0.32, p); arm(g, t, s, p, 0, 2); });
    g.restore();
  }
  /* the last key he will need */
  function enter(g, u, p) {
    const z = u < 0.05 ? 1.25 : 1, X = p.hand[0] - 42, Y = p.hand[1] + 89; g.save(); g.translate(8, 34); at(g, X, Y, -0.03, z, () => { g.fillStyle = INK; g.fillRect(-62, -20, 130, 50); g.fillStyle = PAPER; g.fillRect(-56, -16, 112, 32); words(g, 'ENTER', 0, 11, 28, INK); });
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.2, l = 76 + 24 * hash(i * 5); if (u < 0.3) line(g, [[X + Math.cos(a) * 74, Y + Math.sin(a) * 40, 0.8], [X + Math.cos(a) * (l + 8), Y + Math.sin(a) * (l * 0.62), 7 * (1 - u * 3)], [X + Math.cos(a) * (l + 34), Y + Math.sin(a) * (l * 0.9), 0.6]], INK); }
    g.restore();
  }

  /* ================================================================ NETWORK
     The same room, with everything in it switched on. Both walls go on and on into the dark, and the light is at the far end, so the thing in the middle stands black before it.
       L.blue    where it lives      L.red    after it has thrown everybody out of their own screens: emergency light, and half of the wall comes down */
  const AISLE = [410, 330, 266, 214, 172, 138, 112, 92];
  function paintNet(g, v, red) {
    seed(143100 + red * 50); g.fillStyle = C.ink; g.fillRect(-560, -700, 1120, 790); const far = v.r + 60;
    // the far end. What he asked it, before all this, is still up there
    blot('-118,-330! 116,-334! 104,-120! -108,-118!', { rough: 2 }).fill(g, red ? C.hot : C.deep); feather('-114,-330 -106,-220 -108,-118', { n: 14, len: [10, 50], w: 12, dir: 0, flat: 1 }).fill(g, C.ink); feather('114,-330 106,-220 104,-118', { n: 14, len: [10, 50], w: 12, dir: Math.PI, flat: 1 }).fill(g, C.ink);
    words(g, red ? 'yes.' : 'is 10 cans a lot', 0, -214, red ? 54 : 30, C.ink, 'Hand'); g.fillStyle = C.ink; g.fillRect(-120, -262, 240, 6);
    for (const d of [-1, 1]) {
      hatch(`${d * 90},-500! ${d * 440},-500! ${d * 440},40! ${d * 90},-90!`, { a: d * 0.35, s: 14, w: 2, fray: 60, dash: 70 }).fill(g, R.dim);
      for (let i = AISLE.length - 1; i >= 0; i--) LEVELS.concat([-266]).forEach((h, l) => {
        const X = AISLE[i], n = i * 5 + l * 3 + (d > 0 ? 40 : 0), torn = red && hash(n * 11 + 3) > 0.25; if (X - 60 > far) return;
        if (!torn) return dead(g, d, X, h, n); const k = X / 400; at(g, d * X * 0.96, along(X, h - 46) + 8 * k, d * 0.32 * hash(n), 1, () => { g.translate(-d * X, -along(X, h - 46)); dead(g, d, X, h, n); }); brush(`${d * X},${along(X, h - 100)},${3 * k} ${d * (X + 14 * k)},${along(X, h - 130)},${3 * k} ${d * (X - 4 * k)},${along(X, h - 150)},${2 * k}`, { rough: 0.7 }).fill(g, R.rim);
      });
      LEVELS.concat([-266]).forEach((h) => { blot(quad(d * 92, d * 470, h, h + 11), { rough: 0.8 }).fill(g, C.ink); brush(`${d * 92},${along(92, h + 2)},1 ${d * 240},${along(240, h + 2)},3.4 ${d * 360},${along(360, h + 2)},.8`, { rough: 0.9, dry: 0.3 }).fill(g, red && h < -200 ? R.far : R.rim); brush(`${d * 300},${along(300, h + 2)},1 ${d * 380},${along(380, h + 2)},4 ${d * 470},${along(470, h + 2)},4.6`, { rough: 0.8, dry: 0.3 }).fill(g, R.far); });
      // what it has plugged itself into: cables over the floor, as thick as arms, all going the same way
      for (const [q, w] of [['120,-96 210,-60 300,-52 470,-10', 15], ['100,-70 200,-34 290,-30 470,26', 20], ['140,-110 236,-96 330,-94 470,-66', 11]]) { const p = q.split(' ').map((c) => c.split(',').map(Number)), at2 = (o, z) => p.map(([x, y], i) => `${d * x},${y + o},${Math.max(0.6, z * (0.5 + i * 0.22))}`).join(' '); brush(at2(0, w), { rough: 1 }).fill(g, C.ink); brush(at2(-w * 0.36, 2.6), { rough: 0.8, dry: 0.25 }).fill(g, R.rim); }
    }
    creepers(g);
    if (red) {                                                            // the light is behind it now, and it is the wrong one
      blot('-120,-70 -214,-112 -232,-190 -222,-250 -244,-330 -150,-420 0,-440 150,-420 240,-336 222,-250 236,-190 214,-112 130,-70', { rough: 4 }).fill(g, C.hot); feather('-120,-70 -214,-112 -232,-190 -222,-250 -244,-330 -150,-420 0,-440 150,-420 240,-336 222,-250 236,-190 214,-112 130,-70', { n: 74, len: [14, 62], w: 15, dir: 0, flat: 0 }).fill(g, C.hot);
      for (const d of [-1, 1]) feather(`${d * 190},-84 ${d * 240},-180 ${d * 236},-300 ${d * 180},-400`, { n: 24, len: [8, 34], w: 11, dir: d > 0 ? Math.PI : 0, flat: 1 }).fill(g, C.ink);
    }
    g.fillStyle = C.ink; g.fillRect(-560, 2, 1120, v.b + 20);
  }
  function buildNet() { L.net = Stage.layer((g, v) => dyed('net', () => paintNet(g, v, 0))); L.red = Stage.layer((g, v) => dyed('alarm', () => paintNet(g, v, 1))); }
  function world(g, t, s) {
    const e = s.enraged, v = Stage.view, on = e >= 0.45;
    if (e > 0 || s.hp < 0.7) { if (L.red.dirty) L.red.paint(); else if (B.late.length) B.late.shift().bake(); }          // phase two is painted a piece at a time, in a quiet moment before it is needed
    lay(g, on ? L.red : L.net); if (!on) { g.fillStyle = C.accent; for (let i = 0; i < 8; i++) if (Math.floor(t * (1 + 0.6 * (i % 4)) + i) % 3 === 0) { const d = i % 2 ? 1 : -1, X = AISLE[i % 3]; if (X < v.r) g.fillRect(d * X * 1.06, along(X, LEVELS[i % 3] - 18) - 2, 4, 4); } return; }
    // the lamp that nobody tests, on its last wire
    const x = Math.min(232, v.r - 44), y = Math.max(v.t, -350) + 36, sw = s.calm ? 0 : Math.sin(t * 1.6) * 0.16, a = s.calm ? 0.5 : t * 2.1;
    line(g, [[x + 8, v.t - 30, 5], [x + 2, y - 26, 4]], C.ink); at(g, x, y, sw, 1, () => { g.fillStyle = C.ink; g.fillRect(-21, -25, 42, 46); g.fillStyle = C.pale; g.fillRect(-17, -21, 34, 9); g.fillStyle = C.hot; g.fillRect(-14, -10, 28, 24); g.fillStyle = Math.cos(a) > 0 ? C.pale : C.ink; g.fillRect(-14 + 20 * (0.5 + 0.5 * Math.sin(a)), -10, 8, 24); });
  }

  /* ================================================================ BLUE SCREEN
     Two eyes and a grin are lit. Everything they are plugged into is black, so that you look where it wants you to.
     The wall hangs from 0,0 of the scene. Each monitor: kind, x, y, screen w, h, turn, casing.
     A pose is plain numbers, so any two moods blend. Whatever is ON a screen changes nine times a second and no oftener; the furniture moves smoothly.
       x y turn size     jolt how far the monitors are knocked out of line     off how many have gone dark, in the order of OFF
       open [l, r], slant + angry, pupil share, joy, cross, load: what the two big screens show      lead looks elsewhere      brow [up, slant]: two error messages
       mouth w up open wave skew       red 0 .. 1 the screens turn, one after another
       cap   the key it carries: x, y, turn, size       key which letter: KEYS       over the arms are over the page
       away  0..1 the hand on the page is reeled in. It has two, so CTRL is pressed with this one: ctrlAt x, y, turn. Below the desk it is not there
       jaw drops the bottom row      grip, sink
       nose 0..1 both eyes on the thing on its nose      sweat 0..1 one drop, in pixels      sure 1 it carries a question with one answer      sad 0..1 the two big screens show the oldest face in computing      trail 0..9 copies of a window that was dragged and not redrawn */
  const KEYS = ['Z', 'L', '?', '!', 'Z'];
  const BLUE = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, jolt: 0, off: 0, nose: 0, away: 0, sweat: 0, open: [0.86, 0.62], slant: 0.14, pupil: [0.36, 0.38], joy: 0, cross: 0, load: 0, lead: [0, 0, 0], brow: [[0, 0.06], [0, 0.02]],
      mouth: { w: 150, up: 30, open: 44, wave: 0, skew: 0.4 }, red: 0, cap: [190, -128, 0.08, 0.94], toss: 1, key: 0, ctrlAt: [-150, 130, 0], over: 0, jaw: 0, grip: 0, sink: 0, stare: 1, sure: 0, sad: 0, trail: 0,
    },
    /* have a letter */
    smug: (mt, t) => ({ y: -6, turn: 0.03, joy: 1, brow: [[10, -0.12], [16, -0.16]], mouth: { w: 162, up: 40, open: 40 + 8 * (Math.floor(t * 8) % 2), wave: 0, skew: 0 }, cap: [186, -196 + F.below(-196, 130) + 6 * (Math.floor(t * 4) % 2), -0.16, 1.16], toss: 0, key: 1, stare: 0 }),
    think: (mt, t) => ({ turn: -0.03, load: 1, brow: [[14, -0.2], [-2, 0.2]], mouth: { w: 74, up: 0, open: 8, wave: 0, skew: 0 }, cap: [120, -52, -0.12 + 0.1 * (Math.floor(t * 3) % 2), 0.94], toss: 0, key: 2, stare: 0 }),
    rattled: (mt, t) => ({ y: -10, jolt: 0.42, open: [1.2, 1.2], slant: -0.25, pupil: [0.12, 0.12], brow: [[22, -0.25], [26, -0.3]], mouth: { w: 128, up: -10, open: 30, wave: 9, skew: 0 }, cap: [196 + 5 * noise1(t * 30, 2), -170 + 5 * noise1(t * 30, 4), 0.35, 1], toss: 0, key: 3, grip: 1, stare: 0 }),
    /* your opponent ran into a problem */
    hurt: (mt, t, s) => { const f = blueHit(mt, s), hold = 0.5 + 0.26 * f, z = 1 - smooth(hold, hold + 0.05, mt); return { x: 8 + 8 * f, y: -4, turn: -0.03 - 0.06 * f, jolt: (0.5 + 0.7 * f) * (0.4 + 0.6 * z), sad: z, load: z > 0.5 ? 0 : 1, brow: [[8 + 14 * f, -0.3], [14 + 16 * f, -0.4]], mouth: { w: 112, up: -24, open: 9, wave: 5 + 8 * f, skew: -0.5 }, off: 1.5 * z, trail: z > 0.5 ? Math.min(mt * 26, 3 + 6 * f) : 0, cap: [214, -60, 0.7, 1], toss: 0, key: 3, grip: 1, stare: 0 }; },
    /* it would like you to think carefully */
    dread: (mt, t) => ({ x: -4, y: -12, turn: -0.02, jolt: 0.12, open: [1.2, 1.2], slant: -0.3, pupil: [0.16, 0.16], brow: [[20, -0.28], [24, -0.32]], mouth: { w: 40, up: -8, open: 12, wave: 3, skew: 0 }, cap: [114 + (Stage.calm ? 0 : 1.6 * Math.round(Math.sin(t * 34))), -128, -0.03, 1], toss: 0, key: 3, sure: 1, grip: 1, stare: 0 }),
    /* rolling back */
    windup: (mt, t) => {
      const k = smooth(0, 0.6, mt), j = Stage.calm ? 0 : k * 2;
      return { y: 8, size: 1.05, red: Math.min(1, mt * 1.5), open: [0.66, 0.66], slant: 0.62, pupil: [0.22, 0.22], brow: [[-8, 0.3], [-8, 0.3]], mouth: { w: 162, up: 26, open: 41, wave: 0, skew: 0 }, cap: [186 + j * noise1(t * 40, 1), -262 + F.below(-262, 134) + j * noise1(t * 40, 2), 0.14, 1.2], toss: 0, key: 4, away: track(mt, [[0, 0], [0.05, -0.05], [0.17, 1]]), ctrlAt: track(mt, [[0.15, [-190, 130, 0.2]], [0.34, [-180, -164, -0.2]], [0.46, [-180 + j * noise1(t * 40, 3), -146 + j * noise1(t * 40, 5), -0.12]]]), grip: 1, stare: 0 };
    },
    attack: (mt, t) => ({
      y: track(mt, [[0, 8], [0.26, -30], [0.36, 34, 1], [1.15, 0]]), size: track(mt, [[0, 1.05], [0.26, 0.96], [0.36, 1.16, 1], [1.15, 1]]), jolt: track(mt, [[0.26, 0], [0.36, 0.7, 1], [1.15, 0]]), red: mt < 0.95 ? 1 : 0, open: [0.95, 0.95], slant: 0.6, pupil: [0.2, 0.2], brow: [[0, 0.3], [0, 0.3]],
      mouth: { w: 164, up: 20, open: track(mt, [[0, 46], [0.26, 60], [0.36, 92, 1], [1.15, 34]]), wave: 0, skew: 0 }, jaw: track(mt, [[0.26, 0], [0.36, 26, 1], [1.15, 0]]),
      cap: track(mt, [[0, [186, -262 + F.below(-262, 134), 0.14, 1.2]], [0.26, [214, -322 + F.below(-322, 134), 0.3, 1.2]], [0.345, [170, -150, -0.1, 1.4], 1], [0.35, [170, -150, -0.1, 0]], [1.0, [200, 130, 0, 0]], [1.02, [200, 130, 0, 0.94]], [1.15, [194, 20, 0.08, 0.94]]]), toss: 0, key: 4,
      away: track(mt, [[1.04, 1], [1.15, 0.5]]), ctrlAt: track(mt, [[0, [-180, -146, -0.12]], [0.24, [-186, -262, -0.32]], [0.36, [14, 22 - rise(76), 0.06], 1], [0.86, [14, 20 - rise(76), 0.06]], [0.94, [-70, -70, -0.2]], [1.06, [-170, 130, 0]]]), over: mt > 0.29 && mt < 0.93 ? 1 : 0, grip: 1, stare: 0, 
    }),
    roar: (mt, t) => ({ y: -14, size: 1.04, jolt: 0.3 + (Stage.calm ? 0 : 0.12 * Math.sin(t * 40)), red: 1, open: [1.2, 1.2], slant: 0.5, pupil: [0.14, 0.14], brow: [[14, 0.2], [14, 0.2]], mouth: { w: 108, up: 24, open: 58 + 6 * (Math.floor(t * 9) % 2), wave: 0, skew: 0 }, jaw: 12, cap: [206, -300 + F.below(-300, 122), 0.2, 1.1], toss: 0, key: 3, grip: 1, stare: 0 }),
    /* it is now safe to turn off your opponent */
    dying: (mt, t) => {
      const k = smooth(1.7, 3.2, mt);
      return { jolt: 0.5, turn: track(mt, [[0, 0], [0.5, 0.05], [2.4, -0.09]]), off: Math.min(10.4, Math.max(0, mt - 0.16) * 9.4), open: [0.9, 0.62], slant: -0.5, pupil: [0.24, 0.24], brow: [[18, -0.45], [18, -0.45]], mouth: { w: 90, up: -26, open: 16, wave: 2, skew: 0 }, cap: [206, -90 + 90 * k, 0.6, 1], toss: 0, key: 2, sink: 230 * k * k, stare: 0 };
    },
  };
  BLUE.crossed = (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.15, 0.55], [0.3, 0.45]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9); return { x: 26 * j, y: 16 * j - 4, turn: 0.11 * j - 0.01, jolt: 0.16 + 0.8 * w, open: [1.2, 1.2], slant: -0.1, pupil: [0.24, 0.26], nose: 1, brow: [[24, -0.34], [-6, 0.3]], mouth: { w: 40, up: -8, open: 4, wave: 0, skew: 0 }, cap: [194, -176 - 20 * w, 0.16, 1.04], toss: 0, key: 2, grip: 1, stare: 0 }; };
  const BLUE_PART = { x: 'head', y: 'head', turn: 'head', size: 'head', jolt: 'face', off: 'cut', open: 'eyes', slant: 'eyes', pupil: 'eyes', joy: 'cut', cross: 'cut', load: 'cut', lead: 'eyes', brow: 'loose', mouth: 'face', red: 'soft', cap: 'hand', toss: 'soft', key: 'cut', ctrlAt: 'hand', away: 'soft', over: 'cut', jaw: 'face', grip: 'soft', sink: 'soft', stare: 'soft', sure: 'now', sad: 'now', nose: 'cut', sweat: 'soft', trail: 'now' };
  const BLUE_TEMPO = { hurt: [3.4, 0, 1.6], crossed: [4, 0, 1.5], dread: [1.8, 0, 1.2], attack: [2.6, 0, 1.4], rattled: [1.8, 0.3, 1], windup: [1.2, 0.8, 1.1], roar: [1.5, 0.8, 1], dying: [1.7, 0.4, 1.3], smug: [0.95, 0.7, 1], think: [0.9, 0.6, 1.1], idle: [0.9, 0.5, 1.15] };
  const WALL = [
    ['side', -298, -272, 84, 62, -0.1, 1], ['side', 300, -262, 86, 64, 0.1, 1], ['side', -302, -152, 82, 62, 0.08, 1], ['side', 292, -116, 84, 62, -0.08, 1],
    ['bounce', 196, -228, 66, 50, 0.1, 1], ['mouth', -176, -110, 84, 72, 0.05, 1], ['mouth', 128, -112, 84, 72, 0.04, 1], ['eye', -112, -238, 164, 120, -0.05, 1], ['eye', 70, -240, 144, 116, 0.06, 1],
    ['mouth', -24, -100, 188, 88, -0.02, 1], ['nose', -26, -172, 44, 32, 0.1, 1],
  ];
  const OFF = [4, 0, 1, 3, 2, 5, 6, 10, 7, 9, 8];                      // who goes dark first. the right eye hangs on

  function casing(g, w, h, sd, o = {}) {
    seed(sd); const x = w / 2 + 14, y = h / 2 + 12, d = o.deep || 13, chin = o.chin === undefined ? 13 : o.chin, r = 8, fill = o.dark ? C.ink : C.pale, back = o.dark ? o.rim || C.deep : C.ink;
    const slab = (p) => `${-x + r},${-y}! ${x - r},${-y}! ${x},${-y + r} ${x + p},${y + chin - r} ${x - r + p},${y + chin}! ${-x + r - p},${y + chin}! ${-x - p},${y + chin - r} ${-x},${-y + r}`;
    g.save(); g.translate(d, d * 0.7); blot(slab(3), { rough: 0.8 }).fill(g, C.ink); g.restore();
    const f = form(slab(2), { w: o.dark ? [2.8, 4.6] : [3, 6.5], shade: 0.8 }); f.draw(g, fill, back);
    if (!o.dark) f.within(g, () => { blot(`${x - 7},${-y - 5}! ${x - 5},0 ${x - 9},${y + chin + 5}! ${x + 20},${y + chin + 5}! ${x + 20},${-y - 5}!`).fill(g, C.ink); });
    blot(`${-w / 2 - 5},${-h / 2 + 4} ${-w / 2 + 4},${-h / 2 - 5} ${w / 2 - 4},${-h / 2 - 5} ${w / 2 + 5},${-h / 2 + 4} ${w / 2 + 5},${h / 2 - 4} ${w / 2 - 4},${h / 2 + 5} ${-w / 2 + 4},${h / 2 + 5} ${-w / 2 - 5},${h / 2 - 4}`, { rough: 0.5 }).fill(g, C.ink);
    if (o.dark && w > 60) {
      const c = o.rim === C.pale ? C.deep : o.rim === C.deep ? '#0b2085' : '#4a0b22', X = w / 2 + 5, Y = h / 2 + 5;      // the light of the picture runs over the edge of the glass, more on one side than on the other
      if (w > 100) { hatch(`${-X + 4},${Y + 1}! ${X + 2},${Y + 1}! ${X + 2},${Y + 9}! ${-X + 30},${Y + 8}!`, { a: 1.15, s: 9, w: 2.6, fray: 5 }).fill(g, c); hatch(`${X},${-Y + 20}! ${X + 7},${-Y + 30}! ${X + 7},${Y}! ${X},${Y}!`, { a: 0.35, s: 9, w: 2.4, fray: 3 }).fill(g, c); }
      hatch(`${-x + 8},${-y + 3}! ${x - 8},${-y + 3}! ${x - 6},${-h / 2 - 7}! ${-x + 6},${-h / 2 - 7}!`, { a: 0.5, s: 7, w: 1.6, fray: 3 }).fill(g, c); brush(`${x - 3},${-y + 14},.6 ${x - 1},0,2.6 ${x - 2},${y - 4},.6`, { rough: 0.8, dry: 0.3 }).fill(g, c); brush(`${-x + 8},${-y + 1},1 ${-x * 0.3},${-y - 1},4.6 ${x * 0.4},${-y},1`, { rough: 1, dry: 0.3 }).fill(g, back);
    }
    if (chin > 6) { const by = h / 2 + 12 + chin * 0.3; for (let i = 0; i < 3; i++) dot(g, w / 2 - 6 - i * 11, by, 3.8, 3.8, back); dot(g, w / 2 - 6, by, 2.4, 2.4, o.led || C.hot); g.fillStyle = back; for (let i = 0; i < 4; i++) g.fillRect(-w / 2 + 2 + i * 6, by - 3, 3, 7); }
  }
  const screenPath = (g, w, h) => { const x = w / 2, y = h / 2; g.beginPath(); g.moveTo(-x + 5, -y); g.quadraticCurveTo(0, -y - 4, x - 5, -y); g.quadraticCurveTo(x, -y, x, -y + 5); g.quadraticCurveTo(x + 4, 0, x, y - 5); g.quadraticCurveTo(x, y, x - 5, y); g.quadraticCurveTo(0, y + 4, -x + 5, y); g.quadraticCurveTo(-x, y, -x, y - 5); g.quadraticCurveTo(-x - 4, 0, -x, -y + 5); g.quadraticCurveTo(-x, -y, -x + 5, -y); };

  function buildBlue() {
    seed(145000); B = { look: F.gaze(300), sprites: [], past: [], nerve: late(7, 1), has: 'key', held: 'key', was: null, drag: late(11, 0.3) };
    B.pose = mover(BLUE.idle, fetching(BLUE, () => B.held, (p) => (p.sure ? 'window' : 'key'), (p, h) => ({ ...p, sure: h === 'window' ? 1 : 0 }), (p, k) => ({ ...p, cap: [lerp((p.cap || BLUE.idle.cap)[0], 206, k), lerp((p.cap || BLUE.idle.cap)[1], 150, k), (p.cap || BLUE.idle.cap)[2], (p.cap || BLUE.idle.cap)[3]] })), BLUE_PART, BLUE_TEMPO);
    const spr = (draw, box, o) => { const q = F.sprite(draw, box, o); B.sprites.push(q); return q; };
    B.box = WALL.map(([kind, , , w, h, , dark], i) => spr((g) => casing(g, w, h, 145100 + i * 20, { dark, rim: kind === 'eye' || i === 9 || kind === 'nose' ? C.pale : C.deep, led: i % 3 ? C.hot : C.accent, chin: kind === 'nose' ? 6 : 13, deep: kind === 'nose' ? 7 : 13 }), [-w / 2 - 24, -h / 2 - 22, w / 2 + 40, h / 2 + 46], { still: kind === 'side' }));
    B.torn = [0, 1, 2, 3].map((i) => { const [, , , w, h, , dark] = WALL[i]; return spr((g) => casing(g, w, h, 145100 + i * 20, { dark, rim: '#c21c4f', led: C.hot }), [-w / 2 - 24, -h / 2 - 22, w / 2 + 40, h / 2 + 46], { still: true }); });
    // what it is all standing in front of: the back of itself
    const wide = Stage.view.short ? 400 : Math.max(290, Stage.view.r + 60); B.vast = cel(B.sprites, [0, 1], eyeball, [-Math.min(360, wide), -286, Math.min(308, wide), -30], 1.1);          // short: a phone on its side may be stood up, and then sees more of the eye
    B.bulk = spr((g) => {                                                // black. and then, if one looks longer: boards, ribs of cable, lights that mean something to somebody
      seed(145300); const o = '-236,60! -252,-40 -214,-70! -246,-150 -206,-190! -236,-300 -190,-344! -120,-392 90,-400 150,-352! 206,-318 252,-290! 222,-190 262,-150! 224,-80 262,-30! 250,60!'; blot(o, { rough: 3 }).fill(g, C.ink);
      hatch('-230,-330! -130,-380! -150,0! -240,0!', { a: 0.5, s: 11, w: 2, fray: 40, dash: 30 }).fill(g, '#0b1a5e'); hatch('140,-340! 240,-290! 250,0! 150,0!', { a: -0.5, s: 11, w: 2, fray: 40, dash: 30 }).fill(g, '#0b1a5e');
      all(['-232,40,1 -250,-40,4 -216,-70,1', '-214,-72,1 -244,-148,4.6 -208,-188,1', '-206,-194,1 -236,-296,4.6 -190,-344,1', '204,-320,1 250,-290,4 222,-194,1', '224,-188,1 260,-150,4.6 226,-82,1', '226,-78,1 260,-30,4 250,40,1'], brush, { rough: 1, dry: 0.3 }).fill(g, C.deep);
      for (const [x, y, n] of [[-226, -30, 3], [-216, -120, 4], [206, -60, 4], [212, -214, 3]]) for (let i = 0; i < n; i++) { g.fillStyle = '#0a2cc0'; g.fillRect(x, y + i * 9, 24, 4); g.fillStyle = i % 2 ? C.accent : C.hot; g.fillRect(x + 28, y + i * 9, 4, 4); }
    }, [-272, -408, 276, 66]);
    // the hat: one tower, one keyboard for a brim, one pair of ears
    B.hat = spr((g) => {
      seed(145400); blot('-112,-24! 122,-26! 126,34! -108,36!').fill(g, C.ink); const f = form('-118,-32! 114,-34! 116,26! -118,28!', { w: [3, 7], rough: 0.8 }); f.draw(g, C.ink, C.pale);
      f.within(g, () => { g.fillStyle = C.deep; g.fillRect(-104, -12, 92, 5); g.fillRect(-72, -18, 26, 16); for (let i = 0; i < 6; i++) g.fillRect(4 + i * 7, -20, 3, 28); hatch('-118,8! 116,6! 116,26! -118,28!', { a: 0.5, s: 7, w: 2, fray: 8 }).fill(g, '#0b2085'); });
      dot(g, 66, -4, 7, 7, C.accent);
      form('-196,30! 182,24! 200,52! -210,58!', { w: [2, 4], rough: 0.8 }).draw(g, C.ink, C.pale); for (const y of [34, 44]) for (let i = 0; i < 27; i++) { g.fillStyle = hash(i * 7 + y) > 0.72 ? C.ink : '#0a2cc0'; g.fillRect(-188 + i * 13.6 + (y > 36 ? -4 : 0), y - i * 0.16, 10.6, 7); }          // some of the keys it has already used
    }, [-222, -46, 214, 72]);
    B.note = spr((g) => { seed(145500); form('-40,-22! 38,-24! 42,20! 12,26 -38,22!', { w: [1.4, 4.4], rough: 0.8 }).draw(g, C.accent, C.ink); words(g, 'password:', -1, -5, 17, C.ink, 'Hand'); words(g, 'password1', 0, 13, 17, C.ink, 'Hand'); }, [-50, -34, 54, 36], { still: true });
    B.vcr = spr((g) => { seed(145550); form('-72,-19! 72,-20! 74,20! -74,21!', { w: [1.6, 3], rough: 0.8 }).draw(g, C.ink, C.deep); g.fillStyle = '#0a2cc0'; g.fillRect(-64, -11, 58, 13); g.fillStyle = C.ink; g.fillRect(-61, -8, 52, 7); g.fillStyle = '#0a2cc0'; for (let i = 0; i < 4; i++) g.fillRect(-62 + i * 13, 9, 8, 4); }, [-82, -28, 84, 30], { still: true });
    B.bin = spr((g) => {                                                 // everything it has undone so far
      seed(145580); for (const [x, y, a, z] of [[-14, -32, 0.3, 1], [13, -35, -0.4, 0.9], [0, -46, 0.9, 0.8]]) at(g, x, y, a, z, () => { for (const [k, c] of [[17, C.ink], [10, '#2b4be0']]) for (const d of [-1, 1]) brush(`${-10 * d},-10,${k} 0,0,${k * 1.1} ${10 * d},10,${k * 0.9}`, { rough: 0.8 }).fill(g, c); });
      const f = form('-32,-24! 32,-25! 25,30! -25,30!', { w: [2.4, 5], rough: 0.8 }); f.draw(g, C.ink, C.deep); f.within(g, () => { g.fillStyle = '#0a2cc0'; for (let i = -3; i < 4; i++) { g.save(); g.translate(i * 9, 0); g.rotate(-i * 0.03); g.fillRect(-1.3, -30, 2.6, 70); g.restore(); } g.fillRect(-40, -3, 80, 2.8); g.fillRect(-40, 14, 80, 2.8); });
    }, [-44, -66, 44, 40], { still: true });
    B.bug = bugParts(145600);
    // phase two is made of these
    const block = (fill, sd) => spr((g) => { seed(sd); g.fillStyle = C.ink; g.fillRect(-15, -15, 30, 30); blot('-13.2,-13.3! 13.3,-13.2! 13.2,13.3! -13.3,13.2!', { rough: 0.7 }).fill(g, fill); }, [-18, -18, 20, 20], { zoom: 1.1 });
    B.brick = [block(C.pale, 145700)];
    B.skull = [spr((g) => bricks(g, 0, JAW), [-222, -205, 222, 103]), spr((g) => bricks(g, JAW, SKULL.length), [-222, 40, 222, 200])];
  }

  // ---- the key it carries, and the hand it carries it with
  function key(g, x, y, r, z, str, w = 34) {
    at(g, x, y, r, z, () => {
      g.fillStyle = C.ink; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = C.ink; g.beginPath(); g.moveTo(-w + 1, -44); g.lineTo(w - 1, -44); g.lineTo(w + 6, -28); g.lineTo(w + 15, 52); g.lineTo(-w - 8, 52); g.lineTo(-w - 4, -28); g.closePath(); g.stroke(); g.fill();
      g.fillStyle = C.deep; g.fillRect(-w - 4, 28, w * 2 + 9, 19); g.fillStyle = C.pale; g.beginPath(); g.moveTo(-w + 6, -40); g.lineTo(w - 6, -40); g.quadraticCurveTo(w, -40, w, -33); g.lineTo(w + 1, 26); g.quadraticCurveTo(w + 1, 33, w - 6, 33); g.lineTo(-w + 5, 33); g.quadraticCurveTo(-w - 1, 33, -w - 1, 26); g.lineTo(-w, -33); g.quadraticCurveTo(-w, -40, -w + 6, -40); g.fill();
      if (str === 'Z') { g.beginPath(); for (const [a, b] of [[-17, -15], [17, -15], [17, -6], [-3, 15], [17, 15], [17, 25], [-17, 25], [-17, 16], [3, -5], [-17, -5]]) g.lineTo(a, b); g.closePath(); g.fillStyle = C.ink; g.fill(); return; }          // on a 3 by 5 grid it reads as a 2
      const u = str.length > 1 ? 5.4 : 8; type(g, [-90, -90, 90, 90], str, -(str.length * 4 - 1) * u / 2, 5 - u * 2.5, u, C.ink);
    });
  }
  /* one smooth band of ink along the side of a cable that looks down, and three ribs where it bends. rib: that place */
  function sheath(g, s, N, rib) {
    let d = 0; for (const n of N) d += n[1]; d = d < 0 ? -1 : 1; g.fillStyle = C.ink; g.beginPath(); s.forEach((p, i) => g.lineTo(p[0] + N[i][0] * p[2] * 0.2 * d, p[1] + N[i][1] * p[2] * 0.2 * d)); for (let i = s.length - 1; i >= 0; i--) g.lineTo(s[i][0] + N[i][0] * s[i][2] * 0.8 * d, s[i][1] + N[i][1] * s[i][2] * 0.8 * d); g.closePath(); g.fill();
    const R = F.ruler(s, N), off = (d) => { const p = R.at(d); return Math.hypot(p[0] - rib[0], p[1] - rib[1]); }; let k = 0, best = 1e9; for (let d = 0; d <= R.all; d += 6) if (off(d) < best) best = off(k = d); for (let h = 3; h > 0.1; h /= 2) for (const d of [k - h, k + h]) if (d > 0 && d < R.all && off(d) < best) best = off(k = d);
    for (const way of [-1, 0, 1]) { const p = R.at(clamp(k + way * 13, 0, R.all)), h = p[2] * 0.6; line(g, [[p[0] - p[3] * h, p[1] - p[4] * h, 4.4], [p[0] + p[3] * h, p[1] + p[4] * h, 4.4]], C.ink); }
  }
  /* an arm is one thick cable, with a tie round it */
  function harness(g, q, t, w = 30, rib = q[q.length - 2], tie = 1) {
    tube(g, q.map((a) => [a[0], a[1], w]), C.pale, { w: [2.4, 6], ink: C.ink, inside: (c, s, N) => sheath(c, s, N, rib) });
    const m = q[tie], a = q[tie - 1], b = q[tie + 1]; at(g, m[0], m[1], Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, 1, () => { g.fillStyle = C.ink; g.fillRect(-23, -8, 46, 16); });
  }
  /* it comes up from the desk through `way`, goes round in one clean bend and down into the collar of the claw that hangs at x, y, turn, size. m 1 from the right, -1 from the left; up: how high the claw sits */
  function reach(g, way, [x, y, r, z], up, m, t) {
    const R = 27, c = Math.cos(r), s = Math.sin(r), put = (a, b) => [x + z * (a * c - b * s), y + z * (a * s + b * c)], E = put(3, -92 - up), O = [E[0] + m * R * c, E[1] + m * R * s], q = way.map((p, k) => [p[0] + Math.sin(t * 1.3 + k) * 2, p[1], 0]), P = q[q.length - 1], X = (P[0] - O[0]) * m, Y = P[1] - O[1], d = Math.max(R + 1, Math.hypot(X, Y)), end = m * r - Math.PI;
    let a = Math.atan2(Y, X); if (a < end) a += TAU; a = Math.max(end + 0.9, a - Math.acos(R / d)); const n = Math.max(3, Math.round((a - end) / 0.42)), arc = []; for (let i = 0; i < n; i++) { const b = lerp(a, end, i / n); arc.push([O[0] + m * Math.cos(b) * R, O[1] + Math.sin(b) * R, 0]); }
    harness(g, [...q, ...arc, [...E, 0], [...put(3, -78 - up), 0]], t, 30, [O[0] + m * Math.cos((a + end) / 2) * R, O[1] + Math.sin((a + end) / 2) * R]);
  }
  /* four fingers over the edge of a key, and they all end in the same plug. up: only the plugs are on the key, so that its letter stays whole */
  const UP = 15;
  function claw(g, x, y, r, z, w = 34, up = UP) { at(g, x, y, r, z, () => { g.translate(0, -up); const f = w * 0.42; for (const k of [1.5, 0.5, -0.5, -1.5]) { const q = k * f; tube(g, [[q * 0.86 + 4, -58, f * 0.94], [q + 1, -42, f * 1.02], [q, -22, f * 0.88]], C.hot, { w: [2, 4.6], ink: C.ink }); g.fillStyle = C.ink; g.fillRect(q - f * 0.42, -26, f * 0.84, 15); g.fillStyle = C.pale; g.fillRect(q - f * 0.42 + 2.4, -23.6, f * 0.84 - 4.8, 9.6); } for (const [e, c] of [[4, C.ink], [0, C.deep]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-15 - e, -98 - e); g.lineTo(21 + e, -98 - e); g.lineTo(w * 0.94 + e, -56 + e); g.lineTo(-w * 0.88 - e, -56 + e); g.closePath(); g.fill(); } g.fillStyle = C.ink; g.beginPath(); g.moveTo(12, -98); g.lineTo(21, -98); g.lineTo(w * 0.94, -56); g.lineTo(w * 0.44, -56); g.fill(); }); }
  function arms(g, t, p) {
    const c = p.cap, k = (t * 0.62) % 1, drop = p.toss * (k < 0.5 ? Math.round(Math.sin(k * TAU) * 7) / 7 : 0) * 58;                    // at rest it is a yo-yo
    if (p.ctrlAt[1] < 92) { const [x, y, r] = p.ctrlAt; reach(g, [[-372, 230], [lerp(-310, x, 0.4) - 40, lerp(60, y, 0.62)]], [x, y, r, 0.92], UP, -1, t); key(g, x, y, r, 0.92, 'CTRL', 50); claw(g, x, y, r, 0.92, 50); }
    if (c[3] < 0.05) return;                                           // it is on the page. see CTRL+Z
    const up = p.sure > 0.5 ? 0 : UP; reach(g, [[334, Stage.view.b + 60], [340, 130], [lerp(322, c[0], 0.2) + 14, lerp(100, c[1], 0.6)]], c, up, 1, t);
    if (drop > 6) for (const d of [-10, 10]) line(g, [[c[0] + d, c[1] - 24 - up, 5], [c[0] + d + Math.sin(t * 9) * 3, c[1] - 24 - up + drop, 4]], C.ink);
    if (p.sure > 0.5) { sure(g, t, c[0] - 52, c[1] + 38, c[2] * 0.8); claw(g, c[0], c[1], c[2], c[3], 34, up); return; }
    key(g, c[0], c[1] + drop, c[2] + (drop ? 0.06 * Math.sin(t * 9) : 0), c[3], KEYS[Math.round(clamp(p.key, 0, 4))]); claw(g, c[0], c[1], c[2], c[3]);
  }

  // ---- what is on the screens
  /* one eye, eleven monitors. All of it but the hole is a picture; near: this screen has some of it */
  function eyeball(g, red) { const x = -26, y = -172; dot(g, x, y + 14, 330, 124, C.ink); g.save(); g.beginPath(); g.ellipse(x, y + 14, 318, 113, 0, 0, TAU); g.clip(); g.fillStyle = C.pale; g.fillRect(-420, -420, 840, 440); dot(g, x, y, 117, 117, C.ink); dot(g, x, y, 110, 110, red ? C.hot : C.accent); g.restore(); }
  function vast(g, t, s, red, near) {
    const x = -26, y = -172, r = 72 + 1.6 * Math.sin(t * 3), bl = Math.max(0, 1 - Math.abs((t % 8.7) - 5.6) * 14);
    if (near) { B.vast[red ? 1 : 0].draw(g); dot(g, x, y, r, r, C.ink); dot(g, x - 50, y - 50, 18, 21, C.pale); }          // the screens are the right color already. The hole is a good deal bigger than the nose in front of it, or one sees a wheel
    if (bl > 0.1) { g.fillStyle = red ? C.hot : C.deep; g.fillRect(-420, y - 150, 840, 170 * bl); }
  }
  /* s.load for a machine: it looks, the grin freezes and one screen begins to sweat, then it leans back and holds its key in front of its mouth */
  function stand(s, t) {
    if (s.mood !== B.was || s.moodT < B.wasT - 1e-4) { B.was = s.mood; B.held = B.has; } B.wasT = s.moodT;
    let p = B.pose(s, t); B.has = p.sure > 0.5 ? 'window' : 'key'; const calmly = !s.morph && (s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think'), n = B.nerve(t, calmly ? s.load || 0 : 0);
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.5) % 1, peek = Math.max(a * pulse(u, 0.3, 0.36, 0.6 + 0.2 * b, 0.68 + 0.2 * b), c * 0.92), j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.6, m = p.mouth;
    return { ...p, x: lerp(p.x, -20, c), y: p.y - 8 * c, turn: lerp(p.turn, -0.075, c), size: p.size * (1 - 0.05 * c), jolt: p.jolt + 0.22 * c, joy: b > 0.4 ? 0 : p.joy, load: b > 0.4 ? 0 : p.load, lead: F.mix(p.lead, [0.25, 1, 1], peek), pupil: [lerp(p.pupil[0], 0.16, b), lerp(p.pupil[1], 0.16, b)], open: [lerp(p.open[0], 1.15, b), lerp(p.open[1], 1.15, b)], slant: lerp(p.slant, -0.25, b), brow: [[lerp(p.brow[0][0], 22, b), lerp(p.brow[0][1], -0.3, b)], [lerp(p.brow[1][0], 26, b), lerp(p.brow[1][1], -0.32, b)]],
      mouth: { w: lerp(m.w, 118, b), up: lerp(m.up, -4, b), open: lerp(m.open, 24, b), wave: m.wave + 5 * c, skew: m.skew * (1 - b) }, cap: F.mix(p.cap, [74 + j, -60, -0.1, 1.06], c), key: c > 0.4 ? 3 : p.key, toss: p.toss * (1 - b), sweat: b, grip: Math.max(p.grip, c), stare: p.stare * (1 - a) };
  }
  function boss(g, t, s) {
    s = leaving(s, t);
    B.rage = s.enraged > 0.5; const p = stand(s, t), e = s.enraged, calm = s.calm ? 0 : 1, tq = Math.floor(t * 9) / 9, blow = s.hurt * s.hurt, idle = s.mood === 'idle', lean = idle ? F.beat(t, 9.3, 3, 0.2, 0.1, 1.2) * p.stare * calm : 0;
    const raw = B.look(s, t, -20, -230), see = { x: lerp(raw.x, p.lead[0], p.lead[2]), y: lerp(raw.y, p.lead[1], p.lead[2]) };
    // now and then the whole thing buffers, and then catches up
    const buff = idle && !s.morph && lean < 0.05 && t % 6.1 > 5.35 ? 1 : 0;
    remember(t, p.mouth);
    g.save(); g.translate((p.x + noise1(t * 40, 6) * 16 * blow * calm), p.y + p.sink - 8 * blow); g.translate(0, -170); g.rotate(p.turn + Math.sin(t * 0.7) * 0.012); g.scale(p.size, p.size); g.translate(0, 170);
    if (e < 1) wallFace(g, t, s, p, { e, tq, blow, lean, see, buff, calm });
    if (e >= 1) for (let i = 0; i < 4; i++) loose(g, i, t, s, clamp(p.off - OFF.indexOf(i)), blow, 0);
    if (e > 0) skull(g, t, s, p, { e, tq, blow, lean, see, calm });
    // whoever did this drew on the glass, all eleven pieces of it
    if (BT.Doodles) { const m = p.mouth, big = e > 0.5; BT.Doodles.draw(g, t, big ? { eyes: [[4 - 3.5 * CELL, -346 + 5.5 * CELL, 54], [4 + 3.5 * CELL, -346 + 5.5 * CELL, 54]], mouth: [4, -84, 74], chin: [4, -16], brow: [0, -322, 62], top: [0, -330, 120, 46], k: 1.7 } : { eyes: [[-112, -236, 56], [70, -238, 52]], mouth: [-26, -128, 62], chin: [-26, -48], brow: [-20, -300, 60], top: [-14, -336, 110, 48], k: 1.7 }); }
    g.restore();
    if (p.over < 0.5) { g.save(); g.translate(0, p.sink * 0.8); arms(g, t, p); g.restore(); }
  }
  /* the right-hand mouth is a quarter of a second behind the other two */
  function remember(t, m) { const h = B.past; if (h.length && Math.abs(t - h[h.length - 1][0]) > 0.4) h.length = 0; h.push([t, { ...m }]); while (h.length > 40 || (h.length > 2 && h[1][0] < t - 0.27)) h.shift(); }

  function wallFace(g, t, s, p, o) {
    const { e, tq, blow, lean, see, buff } = o, idle = s.mood === 'idle', jolt = Math.max(p.jolt, blow * 0.8, e * 2.2), tick = Math.floor(t * 9);
    const jig = (i) => [Math.sin(tq * 1.7 + i * 2.1) * 2.4 + hash(i * 7 + 1) * 20 * jolt, Math.sin(t * 1.4 + i * 1.3) * 2.2 + hash(i * 5 + 2) * 15 * jolt, Math.sin(t * 0.9 + i) * 0.014 + hash(i * 3 + 9) * 0.2 * jolt];
    if (e < 0.3) B.bulk.draw(g);
    // cable hair, two a side
    for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, x = d * (158 + (i >> 1) * 34), w = Math.sin(t * 1.2 + i * 1.7) * 7; tube(g, [[d * 60, -336, 15], [x, -322 + i * 7, 16], [x + d * 40 + w, -210 + i * 9, 17], [x + d * 10 + w * 1.6, -80, 16], [x + d * 40, 30, 15]], C.ink, { w: [3.6, 4.4], ink: C.deep }); }
    // hat
    const hq = jig(40), hx = -14 + hq[0], hy = -326 + hq[1] - p.brow[0][0] * 0.3; for (const d of [-1, 1]) { const x = hx + d * 104, y = -398, bend = Math.sin(t * 5 + d) * 3 + jolt * 14 * Math.sin(t * 31 + d); line(g, [[hx + d * 24, -346, 10], [x + bend, y, 6]], C.ink); line(g, [[hx + d * 24, -346, 4.6], [x + bend, y, 2.4]], C.pale); dot(g, x + bend, y, 8, 8, C.ink); dot(g, x + bend, y, 5, 5, C.hot); }
    at(g, hx, hy, -0.05 + hq[2], 1, () => { B.hat.draw(g); });
    if (e < 0.3) fan(g, s.calm ? 0.4 : t, 208, -302);
    WALL.forEach(([kind, x, y, w, h, r], i) => {
      if (kind === 'side') { loose(g, i, t, s, clamp(p.off - OFF.indexOf(i)), jolt, lean); return; }
      const gone = e > 0 ? clamp(e * 3.4 - i * 0.16) : 0; if (gone >= 1) return;
      const j = jig(i), low = kind === 'mouth' ? p.jaw * (i === 9 ? 1 : 0.8) : 0, box = [-w / 2, -h / 2, w / 2, h / 2], X = x + j[0], Y = y + j[1] + low, R = r + j[2], red = clamp(p.red * 1.6 - (i % 5) * 0.14) > 0.5, out = clamp(p.off - OFF.indexOf(i)), big = lean > 0.4;        // all of them in the same frame
      at(g, X + (i === 9 ? p.jaw * 1.6 : 0), Y, R, (1 - gone) * (i === 9 ? 1 + p.jaw * 0.014 : 1), () => {
        B.box[i].draw(g); screenPath(g, w, h);
        if (out > 0) { g.fillStyle = C.ink; g.fill(); if (out < 1) { g.fillStyle = C.pale; const k = out < 0.4 ? lerp(1, 0.05, out / 0.4) : 0.05, m = out < 0.4 ? 1 : 1 - (out - 0.4) / 0.6; bar(g, box, -w / 2 * m, -h / 2 * k, w / 2 * m, h / 2 * k); } else if (i === 9) { words(g, 'BYE', 0, 19, 52, C.accent); } return; }
        g.fillStyle = kind === 'eye' && x > 0 && !big ? (red ? C.ink : C.hot) : red ? C.hot : C.deep; g.fill();
        if (big) { g.save(); g.clip(); g.rotate(-R); g.translate(-X, -Y); vast(g, t, s, red, Math.abs(Y + 158) < 130 + h * 0.6); g.restore(); return; }
        if (kind === 'eye' && p.sad > 0.5) { g.fillStyle = red ? C.hot : C.deep; bar(g, box, ...box); frown(g, box, x < 0, 0, 4, 12); }
        else if (kind === 'eye') {
          const left = x < 0;
          pixelEye(g, box, left ? 8 : 7.4, { x: 0, y: 5, r: left ? 6 : 5, open: p.open[left ? 0 : 1] * (1 - (F.blink(tq, 4.3, left ? 0 : 0.18) > 0.3 ? 1 : 0)), slant: p.slant, flip: left ? 1 : -1, look: p.nose && (left || s.moodT > 0.3) ? { x: left ? 1 : -1, y: 0.5 } : see, pupil: p.pupil[left ? 0 : 1], joy: p.joy, cross: p.cross, load: Math.max(p.load, buff) }, { white: C.pale, dim: left ? C.ink : C.ink, pupil: C.ink }, t);
          if (left) bead(g, box, -w * 0.33, -h * 0.5, 6, p.sweat, t);
        } else if (kind === 'mouth') {
          const m = { ...(i === 6 && B.past.length ? B.past[0][1] : p.mouth) }; if (buff) m.wave = 0; m.open += s.talk * 26 * (Math.floor(t * 9) % 2);
          if (buff && i === 9) { g.fillStyle = C.ink; bar(g, box, -48, -9, 48, 13); g.fillStyle = C.accent; bar(g, box, -44, -5, -44 + 88 * 0.47, 9); }
          else pixelMouth(g, box, 7, m, -26 - x, -122 - y + low * 0.2, { line: red ? C.ink : C.hot, teeth: C.pale, tongue: C.hot, wire: C.deep }, tq);
        // a button nose. it is the off button. nobody has dared
        } else if (kind === 'nose') { g.save(); g.translate(see.x * 6 * (1 - buff), see.y * 4); if (buff) { g.scale(0.9, 0.9); g.fillStyle = C.pale; g.beginPath(); g.moveTo(-10, -13); g.lineTo(10, -13); g.lineTo(-10, 13); g.lineTo(10, 13); g.fill(); } else { dot(g, 0, 1, 13, 12, C.pale); dot(g, 0, 1, 7.6, 6.8, red ? C.hot : C.deep); g.fillStyle = red ? C.hot : C.deep; g.fillRect(-5, -14, 10, 14); g.fillStyle = C.pale; g.fillRect(-2.4, -13, 4.8, 13); } g.restore(); }
else if (kind === 'bounce') { if (s.mood === 'windup' || s.mood === 'attack') type(g, box, '321'[Math.min(2, Math.floor(s.moodT / 0.4))], -12, -19, 7.6, C.pale); else logo(g, box, t); return; }
        // one slow roll of the picture, on the eye that hangs on. the window behind you is in all of them
        if (kind === 'eye' && x > 0) { const roll = ((t * 38 + i * 57) % (h * 2.6)) - h / 2; g.fillStyle = C.ink; bar(g, box, -w / 2, roll, w / 2, roll + 5); } line(g, [[-w * 0.44, -h * 0.12, 0.6], [-w * 0.43, -h * 0.36, 3.4], [-w * 0.32, -h * 0.42, 0.6]], C.pale);
      });
    });
    if (e > 0.25) return;
    // two windows for eyebrows, waiting to be closed
    for (const [i, x, y, w, d] of [[0, -112, -296, 122, 1], [1, 66, -298, 100, -1]]) { const b = p.brow[i], j = jig(i ? 8 : 7); at(g, x + j[0], y + j[1] - b[0] + (idle ? Math.round(Math.sin(t * 0.9 + i)) * 2 : 0), (b[1] + (i ? 0.03 : -0.04)) * d + j[2], 1, () => { g.fillStyle = C.ink; g.fillRect(-w / 2 - 5, -14, w + 13, 32); g.fillStyle = C.pale; g.fillRect(-w / 2, -10, w, 21); g.fillStyle = C.hot; g.fillRect(-w / 2 + 3, -7, w - 6, 15); words(g, i ? 'OOPS' : 'ERROR', -w / 2 + 8, 6.4, 18, C.pale, 'Display', 'left'); g.fillStyle = C.ink; g.fillRect(w / 2 - 20, -5.6, 14, 12); g.fillStyle = C.pale; for (const q of [-1, 1]) { g.save(); g.translate(w / 2 - 13, 0.4); g.rotate(q * 0.78); g.fillRect(-5.4, -1.2, 10.8, 2.4); g.restore(); } }); }
    if (p.trail > 0.5) for (let i = 0; i < Math.floor(p.trail); i++) { const k = i / 8; dialog(g, lerp(128, 262, k), lerp(-346, -150, k) - 30 * Math.sin(k * Math.PI), 0); }          // it was dragged, and nobody redrew what was under it
    at(g, Math.max(-196, Stage.view.l + 46) + jig(5)[0], -178 + jig(5)[1], -0.09 + jolt * 0.3, 0.9, () => B.note.draw(g));
    at(g, 24, -19, 0.02, 1, () => { B.vcr.draw(g); if (tq % 1.4 < 0.8) type(g, [0, -14, 70, 14], '12:00', 6, -9, 3.1, C.accent); }); at(g, 138, -26, 0.05 + (jolt > 0.6 && !s.calm ? 0.08 * Math.sin(t * 30) : 0), 0.9, () => B.bin.draw(g)); crawl(g, t);      // the clock has never been set
  }
  /* the four at the sides. In round one they hang there and show what nobody is watching; in round two they have torn themselves off the wall and go round it on their cables */
  const ADRIFT = [[-312, -236, -0.34, 1.12], [338, -252, 0.42, 0.9], [-300, -122, 0.5, 0.86], [318, -98, -0.46, 1.1]];
  function loose(g, i, t, s, out, jolt, lean) {
    const e = s.enraged, [, x, y, w, h, r] = WALL[i], [X, Y, R0, z] = ADRIFT[i], k = e <= 0 ? 0 : outBack(smooth(0.04 + i * 0.07, 0.5 + i * 0.09, e)), c = s.calm ? 0.3 : 1, box = [-w / 2, -h / 2, w / 2, h / 2], tq = Math.floor(t * 9) / 9, red = e > 0.3, side = Math.min(Math.abs(X), Stage.view.r - 16) * Math.sign(X);
    const cx = lerp(x + Math.sin(tq * 1.7 + i * 2.1) * 2.4 + hash(i * 7 + 1) * 20 * jolt, side + Math.sin(t * 0.7 + i * 2) * 12 * c, k), cy = lerp(y + Math.sin(t * 1.4 + i * 1.3) * 2.2 + hash(i * 5 + 2) * 15 * jolt, Y + Math.sin(t * 0.9 + i * 1.7) * 13 * c, k), a = lerp(r + hash(i * 3 + 9) * 0.2 * jolt, R0 + Math.sin(t * 0.8 + i) * 0.16 * c, k);
    if (k > 0.1) { const q = Math.sin(t * 1.3 + i) * 10 * c; for (const [d, w2] of [[-16, 7], [12, 5]]) tube(g, [[cx + Math.sin(a) * 40 + d, cy - 40, w2], [cx + d * 1.6 + q, lerp(cy, -470, 0.45), w2], [side * 1.06 + d, -480, w2]], C.ink, { w: [1.8, 2.2], ink: C.hot }); if (c === 1 && (t + i * 0.9) % 2.9 < 0.16) { g.fillStyle = C.pale; for (let n = 0; n < 5; n++) g.fillRect(cx + 30 + hash(n + i) * 26, cy + 36 + hash(n * 3 + i) * 22, 5, 5); } }
    at(g, cx, cy, a, lerp(1, z, k), () => {
      (red ? B.torn : B.box)[i].draw(g); screenPath(g, w, h); g.fillStyle = C.ink; g.fill(); if (out >= 1) return; if (out > 0) { g.fillStyle = C.pale; bar(g, box, -w / 2 * (1 - out), -2, w / 2 * (1 - out), 2); return; }
      if (lean > 0.4 && !red) { g.fillStyle = C.deep; g.fill(); g.save(); g.clip(); g.rotate(-a); g.translate(-cx, -cy); vast(g, t, s, false, Math.abs(cy + 158) < 130 + h * 0.6); g.restore(); return; }
      channel(g, box, i, t, red);
      g.strokeStyle = C.ink; if (k > 0.5) { g.lineWidth = 2.6; g.beginPath(); g.moveTo(-w / 2, -6 + i * 3); g.lineTo(-6, 4); g.lineTo(4, -h / 2); g.moveTo(-6, 4); g.lineTo(10, h / 2); g.moveTo(-6, 4); g.lineTo(w / 2, 9 - i * 4); g.stroke(); }
    });
  }
  /* channels nobody asked for */
  function channel(g, box, k, t, red) {
    const [l, u, r, d] = box, w = r - l, h = d - u, on = red ? '#c21c4f' : '#0a2cc0', dull = red ? '#5e0c2a' : '#0b2085'; g.fillStyle = k === 3 || k === 1 ? C.ink : dull; bar(g, box, ...box);
    if (red) { if (k === 1 || k === 2) { type(g, box, ':(', l + w * 0.24, u + h * 0.2, h * 0.12, k === 1 ? C.hot : C.ink); return; } k = 1; }
    if (k === 0) type(g, box, ':(', l + w * 0.24, u + h * 0.2, h * 0.12, on);
    else if (k === 1) { const Q = rnd(Math.floor(t * 9) * 7 + k); g.fillStyle = on; for (let i = 0; i < 16; i++) { const x = l + Q() * w, y = u + Math.floor(Q() * h / 5) * 5; bar(g, box, x, y, x + 6 + Q() * 22, y + 3.6); } }
    else if (k === 2) {                                                  // it has been playing against itself since 2009. it is losing
      const z = h / 3.5, x0 = (l + r) / 2 - z * 1.5, y0 = (u + d) / 2 - z * 1.5, n = Math.floor(t * 1.2) % 11; g.fillStyle = C.ink; for (const i of [1, 2]) { bar(g, box, x0 + i * z - 1.5, y0, x0 + i * z + 1.5, y0 + z * 3); bar(g, box, x0, y0 + i * z - 1.5, x0 + z * 3, y0 + i * z + 1.5); }
      [4, 0, 2, 6, 3, 5, 1, 7, 8].slice(0, n).forEach((c, i) => type(g, box, i % 2 ? 'O' : 'X', x0 + (c % 3) * z + z * 0.27, y0 + Math.floor(c / 3) * z + z * 0.16, z * 0.15, i % 2 ? C.hot : C.accent));
    } else { const n = 20, q = Math.floor(t * 12) % n; g.fillStyle = on; for (let i = 0; i < n; i++) { const a = (i + 30 - q) % 9, y = [0, 0, 0, -0.1, 0.12, -0.42, 0.34, -0.06, 0][a] * h; bar(g, box, l + i * w / n, y - 2, l + (i + 1) * w / n, y + 2); if (a === 5 || a === 6) bar(g, box, l + i * w / n, Math.min(y, 0), l + i * w / n + 3.4, Math.max(y, 0)); } }
  }
  /* the logo. everybody in the building is waiting for it to hit the corner. it does, every 23.4 seconds */
  function logo(g, box, t) {
    const tri = (v, T) => Math.abs(((v / T) % 1) * 2 - 1), w = 30, h = 15, x = lerp(box[2] - w, box[0], tri(t, 3.6)), y = lerp(box[3] - h, box[1], tri(t, 2.6)), n = Math.floor(t / 1.8 + 0.001) + Math.floor(t / 1.3 + 0.001), win = t > 2 && t % 23.4 < 1.2;
    g.fillStyle = win ? C.accent : C.ink; bar(g, box, ...box); if (win) return type(g, box, 'YES', box[0] + 10, box[1] + 11, 4.4, C.ink);
    g.fillStyle = [C.hot, C.accent, C.pale][n % 3]; bar(g, box, x, y, x + w, y + h); type(g, box, 'LOL', x + 4, y + 2.4, 2, C.ink);
  }
  function dialog(g, x, y, i) { g.fillStyle = C.ink; g.fillRect(x - 4, y - 4, 101, 62); g.fillStyle = C.pale; g.fillRect(x, y, 90, 50); g.fillStyle = C.deep; g.fillRect(x + 3, y + 3, 84, 12); words(g, ['OW', 'OH NO', '404', 'NO.'][i % 4], x + 45, y + 38, 22, C.hot); }
  /* dusty. original dust */
  function fan(g, t, x, y, c = C.deep) {
    at(g, x, y, Math.sin(t * 0.8) * 0.2, 1, () => {
      dot(g, 0, 0, 37, 37, C.ink); dot(g, 0, 0, 33, 33, c); dot(g, 0, 0, 30.5, 30.5, C.ink); g.fillStyle = c;
      for (let i = 0; i < 3; i++) { g.save(); g.rotate(t * 5 + i * TAU / 3); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(6, -20, 22, -26, 24, -10); g.bezierCurveTo(24, 0, 10, 4, 0, 0); g.fill(); g.restore(); }
      g.strokeStyle = C.ink; g.lineWidth = 2.4; g.beginPath(); for (let i = 0; i < 10; i++) { const q = i / 10 * TAU; g.moveTo(Math.cos(q) * 9, Math.sin(q) * 9); g.lineTo(Math.cos(q + 0.3) * 31, Math.sin(q + 0.3) * 31); } g.moveTo(20, 0); g.arc(0, 0, 20, 0, TAU); g.stroke(); dot(g, 0, 0, 9, 9, C.ink); dot(g, 0, 0, 5, 5, C.hot);
    });
  }
  /* Feature, round and round the furniture, in no hurry. He liked it better upstairs */
  function crawl(g, t) {
    const P = [[-196, -312], [-24, -314], [136, -316], [152, -196], [160, -66], [30, -44], [-120, -48], [-206, -84], [-206, -206]], n = P.length, u = (t * 0.09 + 4.2) % n, i = Math.floor(u), f = clamp((u - i) * 1.5), a = P[i], b = P[(i + 1) % n], go = f > 0 && f < 1; at(g, lerp(a[0], b[0], f), lerp(a[1], b[1], f), Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, 0.7, () => dyed('full', () => bugDraw(g, B.bug, t, go)));
  }
  /* the two halves of :( , each on its own screen. u: the size of a pixel */
  function bead(g, box, x, y, u, k, t) { if (k < 0.3) return; const q = (t * 0.42) % 1, Y = y + u + Math.floor(q * q * 15) * u, n = q < 0.12 ? 1 : 2; for (const [e, c] of [[u * 0.5, C.ink], [0, C.accent]]) { g.fillStyle = c; bar(g, box, x - u * 0.5 - e, Y - e, x + u * 0.5 + e, Y + u + e); bar(g, box, x - u * n + u * 0.5 - e, Y + u - e, x + u * n - u * 0.5 + e, Y + u * 3 + e); } }          // a machine should not be able to
  function frown(g, box, left, x, y, u) { g.fillStyle = C.pale; if (left) for (const d of [-2.4, 1]) bar(g, box, x - u * 0.2, y + d * u, x + u * 2, y + d * u + u * 1.9); else for (const [a, b, h] of [[1, -4, 1], [0, -3, 1], [-1, -2, 5], [0, 3, 1], [1, 4, 1]]) bar(g, box, x + a * u - u, y + b * u - u * 0.5, x + a * u + u * 0.8, y + (b + h) * u - u * 0.5); }
  /* there was another button. it has been removed for your convenience */
  function sure(g, t, x, y, r) {
    const w = 128; at(g, x, y, r, 1, () => {
      g.fillStyle = C.ink; g.fillRect(-w - 7, -72, w * 2 + 20, 154); g.fillStyle = C.pale; g.fillRect(-w, -65, w * 2, 134); g.fillStyle = C.hot; g.fillRect(-w + 5, -60, w * 2 - 10, 24); g.fillStyle = C.ink; g.fillRect(w - 28, -57, 18, 18); g.fillStyle = C.pale; for (const q of [-1, 1]) at(g, w - 19, -48, q * 0.785, 1, () => g.fillRect(-8, -1.6, 16, 3.2));
      words(g, 'SURE?', 0, 14, 50, C.ink);
      for (const [x, k, c] of [[-46, 50, C.accent], [62, 24, C.pale]]) { g.fillStyle = C.ink; g.fillRect(x - k - 5, 26, k * 2 + 10, 36); g.fillStyle = c; g.fillRect(x - k, 31, k * 2, 26); }          // the big one is yes
    });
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
    seed(145800 + r0); const cells = []; for (let r = r0; r < r1; r++) for (let c = 0; c < 15; c++) if (SKULL[r][c] !== '.' && !pending(r, c)) cells.push([...cellAt(r, c), SKULL[r][c], r, c]);
    g.fillStyle = C.ink; for (const [x, y] of cells) g.fillRect(x - 21, y - 21, 50, 48); if (r0) g.fillRect(-4 * CELL - 21, 130, 8 * CELL + 50, 68);                    // one thick outline and one shadow round the lot, and a dark neck
    const bone = cells.filter((c) => c[2] !== 'e' && c[2] !== 'n'); g.fillStyle = C.pale; for (const [x, y] of bone) g.fillRect(x - 13.8, y - 13.8, 27.6, 27.6);
    // what it was built from. The joints have been open since the last time it crashed, and here and there something is missing
    const j = []; for (const [x, y, , r, c] of bone) { const h = hash(r * 31 + c * 7); if (hash(r * 13 + c * 29) > -0.5) j.push(`${x - 13.5},${y - 13 + 3 * h},1.6 ${x - 13.4},${y + 1},${2.4 + h} ${x - 13.5},${y + 12 - 4 * h},.8`); if (hash(r * 23 + c * 11) > -0.4) j.push(`${x - 12 + 4 * h},${y + 13.6},1.4 ${x},${y + 13.4},${2.6 - h} ${x + 12},${y + 13.6},.8`); } all(j, brush, { rough: 0.7 }).fill(g, C.ink);
    for (const [x, y, , r, c] of bone) { const h = hash(r * 41 + c * 17); if (h > 0.72) blot(`${x + 3},${y - 14}! ${x + 14},${y - 14}! ${x + 14},${y - 2}! ${x + 6},${y - 6}`, { rough: 1.2 }).fill(g, C.ink); else if (h < -0.8) brush(`${x - 10},${y + 9},.6 ${x - 1},${y + 1},2.4 ${x + 5},${y - 9},.6`, { rough: 1 }).fill(g, C.ink); }
    const X = (c) => (c - 7.5) * CELL, Y = (r) => -346 + (r - 0.5) * CELL + 178;
    if (r0) { feather(`${X(11)},${Y(9)} ${X(11.2)},${Y(13)}`, { n: 9, len: [10, 46], w: 9, dir: Math.PI, flat: 1 }).fill(g, C.ink); return; }
    // the side away from the lamp, in one piece; and the edge of it, which the red light behind it finds again
    blot(`${X(11.6)},${Y(-0.3)}! ${X(12.9)},${Y(2)} ${X(13.1)},${Y(4)}! ${X(13.9)},${Y(4.6)} ${X(13.5)},${Y(7)}! ${X(12.5)},${Y(9.3)}! ${X(15.3)},${Y(9.3)}! ${X(15.3)},${Y(-0.3)}!`, { rough: 2.4 }).fill(g, C.ink);
    feather(`${X(11.6)},${Y(0)} ${X(12.9)},${Y(2)} ${X(13.1)},${Y(4)}`, { n: 15, len: [12, 52], w: 10, dir: Math.PI + 0.25, flat: 1 }).fill(g, C.ink); feather(`${X(13.9)},${Y(4.6)} ${X(13.5)},${Y(7)} ${X(12.5)},${Y(9)}`, { n: 10, len: [5, 16], w: 8, dir: Math.PI, flat: 1 }).fill(g, C.ink);
    g.fillStyle = C.hot; for (const [r, c, x, l] of [[0, 11, 1, 0], [1, 12, 1, 0.3], [2, 13, 1, 0], [3, 14, 1, 0.2], [4, 14, 1, 0], [5, 14, 1, 0.45], [6, 14, 1, 0], [7, 13, 1, 0.1], [8, 12, 1, 0]]) { const [px, py] = cellAt(r, c); g.fillRect(px + 9, py - 13.8 + l * CELL, 4.8, CELL * (1 - l)); if (r < 4) g.fillRect(px - 8, py - 13.8, 22, 3.6); }
    for (const d of [-1, 1]) blot(`${d < 0 ? X(0.9) : X(8)},${Y(3.35)}! ${d < 0 ? X(3.4) : X(11.4)},${Y(3.25)} ${d < 0 ? X(7) : X(14)},${Y(d < 0 ? 3.65 : 3.3)}! ${d < 0 ? X(7) : X(14)},${Y(4.1)}! ${d < 0 ? X(2) : X(8)},${Y(4.1)}! ${d < 0 ? X(2) : X(8)},${Y(3.75)}!`, { rough: 1.6 }).fill(g, C.ink);          // brows
  }
  function skull(g, t, s, p, o) {
    const { e, tq, blow, see, lean, calm } = o, tick = Math.floor(t * 9), jaw = p.jaw + Math.max(0, p.mouth.open - 44) * 0.42 + s.talk * 14 * (tick % 2) + 3 + 3 * Math.round(Math.sin(tq * 2)), over = s.mood === 'dying' ? s.moodT * 1.5 : 0, done = e >= 1 && over < 0.4, drop = (r, c) => { const q0 = 0.4 + (hash(r * 17 + c * 5) * 0.5 + 0.5) * 1.5 + (SKULL.length - r) * 0.04, q = over - q0; return q > 0 && q0 < 1.28 ? 640 * q * q : 0; };          // some of it cannot be removed because it is in use
    g.save(); g.translate(4, -178); const z = 1 + lean * 0.08; g.scale(z, z);
    const put = (r, c, x, y, kind) => { const k = SKULL[r][c]; if (k === 'e' || k === 'n') { g.fillStyle = C.ink; g.fillRect(x - 15, y - 15, 31, 31); } else at(g, x, y, 0, 1, () => B.brick[kind].draw(g)); };
    const maw = () => { g.fillStyle = C.ink; g.fillRect(-4 * CELL - 21, 54, 223, 60 + jaw); };        // between its teeth it is dark, however far it opens its mouth
    if (over > 0.4 && e >= 1) { for (let r = 0; r < SKULL.length; r++) for (let c = 0; c < 15; c++) if (SKULL[r][c] !== '.' && !pending(r, c)) { const [x, y] = cellAt(r, c), d = drop(r, c); if (d < 420) put(r, c, x + hash(r + c * 3) * d * 0.12, y + d + (r >= JAW ? jaw : 0), 0); } }          // uninstalled
    else if (done && p.sad > 0.5) for (let i = 0; i < 6; i++) { const y = -205 + i * 66, d = hash(i * 5 + 3) * 34 * p.jolt * (0.6 + 0.4 * Math.sin(tick * 1.7 + i)); g.save(); g.beginPath(); g.rect(-330, y, 660, 66.5); g.clip(); g.translate(d, 0); maw(); B.skull[0].draw(g); g.translate(0, jaw); B.skull[1].draw(g); g.restore(); }          // the picture slips
    else if (done) { maw(); B.skull[0].draw(g); g.save(); g.translate(0, jaw); B.skull[1].draw(g); g.restore(); }
    else for (let r = 0; r < SKULL.length; r++) for (let c = 0; c < 15; c++) {   // every brick finds its own way
      if (SKULL[r][c] === '.' || pending(r, c)) continue; const n = hash(r * 17 + c * 5) * 0.5 + 0.5, k = clamp((e - 0.12 - n * 0.42) / 0.36); if (k <= 0) continue; const [x, y] = cellAt(r, c), a = n * 40, m = 1 - outBack(k); put(r, c, x + Math.cos(a) * 340 * m, y + Math.sin(a) * 260 * m + (r >= JAW ? jaw : 0), 0);
    }
    if (e < 0.6) { g.restore(); return; }
    // a few that have not been told where to go
    for (const [i, x, y] of [[0, -238, -116], [1, 226, 24], [2, -214, 34], [3, 246, -176]]) { const w = calm ? t * (0.5 + i * 0.09) + i * 1.9 : i; at(g, x + Math.cos(w) * 12, y + Math.sin(w * 1.3) * 22, Math.round(w * 2) * 0.4, 0.84 - i * 0.1, () => B.brick[0].draw(g)); }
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
    const n = step % (all2.length + 9); const lies = (i) => i < n - 1 && i !== all2.length - 3, each = (fn) => all2.forEach(([r, c], i) => { const [x, y] = cellAt(r, c); fn(i, x, y + (r >= JAW ? jaw : 0), SKULL[r][c], SKULL[r][c - 1] === '.' ? 7 : 0); });
    g.fillStyle = C.ink; each((i, x, y, k, l) => { if (lies(i)) g.fillRect(x - 13.8 - l, y - 13.8, 42.8 + l, 40.8); }); g.fillStyle = C.pale; each((i, x, y, k) => { if (lies(i) && k !== 'e' && k !== 'n') g.fillRect(x - 14, y - 14, 27.8, 27.8); });       // what is in place has no seams either
    each((i, x, y) => { if (!lies(i)) { g.fillStyle = C.ink; g.fillRect(x - 14, y - 14, 28, 28); g.lineWidth = 3; g.strokeStyle = i === n ? C.pale : C.accent; g.strokeRect(x - 11, y - 11, 22, 22); } });
    const f = Math.min(0.99, n / all2.length), dead2 = over > 0.4; at(g, 34, 124 + jaw, 0.02, 1, () => { g.fillStyle = C.ink; g.fillRect(-92, -33, 190, 64); g.fillStyle = C.pale; g.fillRect(-86, -28, 172, 52); words(g, dead2 ? 'CANCELLED' : '1 OF 9,999', 0, -7, 21, dead2 ? C.hot : C.ink); g.fillStyle = C.ink; g.fillRect(-80, -2, 160, 20); g.fillStyle = dead2 ? C.hot : C.accent; for (let i = 0; i < Math.floor((dead2 ? 1 - clamp(over - 0.4) : f) * 10); i++) g.fillRect(-76 + i * 15.4, 2, 12.4, 12); });
    g.restore();
  }

  function bossHand(g, t, s) {
    s = leaving(s, t);
    const p = stand(s, t), side = Stage.view.side, q = side ? corner(47, -2) : corner(94, -12), up = smooth(0, 1, s.lift), gone = Math.max(clamp(p.away, -0.1, 1), smooth(96, 60, p.ctrlAt[1])), h = { ...s, lift: Math.max(s.lift, clamp(gone * 0.9)) };
    g.save(); if (p.sink) g.translate(-p.sink * 0.4, p.sink * 0.2);
    if (s.lift < 0.985 && gone < 0.985) at(g, q.x - up * (side ? Math.max(190, q.x - Stage.view.l + 110) : 190) - gone * 440, q.y - up * 250 - Math.sin(up * Math.PI) * 26 - Math.sin(clamp(gone) * Math.PI) * 46, -0.5 * up - 0.2 * gone, side ? 0.8 : 0.96, () => hub(g, t, h, p));         // its own cables reel it in. Across, the mouth is right beside it: there it is a little smaller
    g.restore(); if (p.over >= 0.5) sill(g, () => arms(g, t, p));
  }
  /* a hub for a palm, and four cables that have learned to hold things */
  function hub(g, t, s, p) {
    const lift = s.lift, dig = p.grip * 5 + s.hurt * 5, X = [-88, -44, 1, 45], LEN = Stage.view.side ? [31, 40, 42, 33] : [46, 56, 58, 48], tap = (i) => { const k = (t * 1.7) % 4; return p.grip < 0.5 && k > i * 0.32 && k < i * 0.32 + 0.22 ? 1 : 0; };
    if (lift < 0.3) { g.fillStyle = C.ink; g.fillRect(-126, -40, 204, 52); for (let i = 0; i < 4; i++) g.fillRect(X[i], 14, 27, (LEN[i] - 4) * (1 - lift * 3)); }
    const far = Stage.view.side ? [[-900, 40, 0], [-600, 26, 0]] : [], way = [...far, [-340, 0, 0], [-226, -44, 0], [-150, -62, 0], [-108, -62, 0]]; harness(g, way, t, 36, way[way.length - 2], far.length + 1);      // across the last blow shows where it comes from
    for (let i = 0; i < 4; i++) {
      const u = Math.max(tap(i), clamp(lift * 2.4 - (3 - i) * 0.16)), x = X[i], y = LEN[i] + dig - u * 22, wob = Math.sin(t * 2 + i) * 1.5, side = (i - 1.5) * 3;
      tube(g, [[x + 2, -52, 27], [x + side + wob, -26 - u * 12, 36], [x + side + wob, 4 - u * 14, 37], [x + 1, y - 30, 27]], C.hot, { w: [3, 7.5], ink: C.ink, inside: (c) => { c.fillStyle = C.ink; c.fillRect(x + side + wob + 8, -90, 40, 180); c.fillRect(x - 30, y - 46, 60, 5); line(c, [[x - 10 + side, -26, 0.8], [x - 13 + side, -8, 5], [x - 9 + side, 8, 0.8]], C.pale); } });
      at(g, x + 1, y - 18, (i - 1.5) * -0.04, 0.96, () => plug(g));
    }
    // the back of the hand is a hub. it blinks when it is thinking of you
    g.fillStyle = C.ink; g.beginPath(); g.moveTo(-124, -96); g.lineTo(66, -90); g.lineTo(80, -80); g.lineTo(78, -30); g.lineTo(-128, -32); g.closePath(); g.fill(); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke();
    g.fillStyle = C.pale; g.beginPath(); g.moveTo(-122, -95); g.lineTo(66, -89); g.lineTo(58, -68); g.lineTo(-114, -72); g.closePath(); g.fill(); g.fillStyle = C.deep; g.fillRect(-120, -66, 180, 32); g.fillStyle = C.ink; g.fillRect(44, -66, 20, 34);
    for (let i = 0; i < 4; i++) { const x = X[i] + 2, on = tap(i) || (Math.floor(t * (3 + i)) + i) % 3 === 0; g.fillStyle = C.ink; g.fillRect(x - 8, -60, 18, 16); g.fillStyle = on ? C.accent : C.ink; g.fillRect(x - 5, -57, 12, 10); }
  }
  /* the same plug on every finger. origin where the cable ends, pointing down */
  function plug(g) { const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; r(-15, -9, 32, 24, C.ink); r(-12, -6, 24, 17, C.deep); r(-13, 11, 28, 23, C.ink); r(-9, 11, 19, 19, C.pale); r(-6, 17, 5, 7, C.ink); r(2, 17, 5, 7, C.ink); }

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
    a.cells.forEach((c, i) => {
      const z = c.size, h = z * (0.47 + (Math.floor(t * 4 + i) % 2 ? 0.02 : 0)); select(g, c.x, c.y, h, Stage.calm ? 0 : t * 1.2, C.hot, z * 0.036);
      undo(g, c.x - h * 0.92, c.y - h * 0.92, z * 0.17, (Stage.calm ? 0 : -t * 3) + i, C.accent, z * 0.07);
    });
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
          { const q = clamp(u / 0.26); if (q > 0 && q < 1) { const r = Math.round(z * lerp(0.4, 0.86, q) / 8) * 8, w = z * 0.11 * (1 - q); g.fillStyle = C.ink; g.fillRect(c.x - r, c.y - r, r * 2, w); g.fillRect(c.x - r, c.y + r - w, r * 2, w); g.fillRect(c.x - r, c.y - r, w, r * 2); g.fillRect(c.x + r - w, c.y - r, w, r * 2); } }
          if (gone < 1) {                                                // what is left of the move, going back where it came from
            g.fillStyle = C.ink; const m = z * 0.44 * (1 - gone); g.fillRect(c.x - m, c.y - m, m * 2, m * 2); for (let k = 0; k < 4; k++) { const R = rnd(tick * 3 + k + sd), l = R.range(0.2, 0.9) * m * 2; g.fillStyle = [C.deep, C.pale, C.hot, '#1729b4'][k % 4]; g.fillRect(c.x - m + R() * (m * 2 - l), c.y - m + Math.floor(R() * 9) / 9 * m * 1.8, l, m * 0.14); }
            if (up > 0.3) undo(g, c.x, c.y, z * 0.24 * (1 - gone), -u * 16, C.accent, z * 0.09 * (1 - gone));
          }
          for (let k = 0; k < (calm ? 0 : 6); k++) { const R = rnd(sd + k * 3), b = R() * TAU, v = R.range(180, 520), life = R.range(0.25, 0.55), w = Math.round(R.range(7, 14) * (1 - u / life) / 2) * 2; if (w < 4) continue; const px = Math.round((c.x + Math.cos(b) * v * u) / 5) * 5, py = Math.round((c.y + Math.sin(b) * v * u + 420 * u * u) / 5) * 5; g.fillStyle = C.ink; g.fillRect(px - w / 2 - 2, py - w / 2 - 2, w + 4, w + 4); g.fillStyle = ['#1729b4', C.accent, C.hot, C.pale][k % 4]; g.fillRect(px - w / 2, py - w / 2, w, w); }
        }
      });
      // the key, on the end of its cables. it has one of these hands, so it hops: down on a square, up, down on the next
      const n = cells.length, end = PRESS.first + (n - 1) * step, fall = 0.075, top = -h - 190; if (t < PRESS.first - fall || t > end + PRESS.hold + PRESS.away) return;
      let x, y, sq = 1, r = 0, z = cells[0].size;
      if (t < PRESS.first) { const k = 1 + (t - PRESS.first) / fall, c = cells[0]; x = lerp(c.x + 40, c.x, k); y = lerp(top, c.y, k * k); r = 0.12; }
      else if (t < end) { const i = Math.min(n - 2, Math.floor((t - PRESS.first) / step)), u = (t - PRESS.first) / step - i, k = smooth(0.42, 1, u), A = cells[i], Z = cells[i + 1]; z = Z.size; x = lerp(A.x, Z.x, k); y = lerp(A.y, Z.y, k * k) - Math.sin(k * Math.PI) * z * 0.8; r = Math.sin(k * Math.PI) * 0.14; sq = u < 0.4 ? 0.78 : 1; }
      else { const u = t - end, c = cells[n - 1], k = clamp((u - PRESS.hold) / PRESS.away); z = c.size; x = c.x + k * k * 60; y = lerp(c.y, top - 70, k * k); sq = u < 0.05 ? 0.78 : 1; }
      const kz = z / 82; tube(g, [[350, -h - 20, 28 * kz], [lerp(x, 320, 0.55), Math.min(y - 60, -h + 10) - 90 + Math.sin(t * 30) * 4, 28 * kz], [x + 16, lerp(Math.min(y - 60, -h + 10), y, 0.5) - 90 * kz, 27 * kz], [x + 4, y + ((1 - sq) * 34 - (92 + UP) * sq) * kz, 26 * kz]], C.pale, { w: [2.4, 6], ink: C.ink, inside: (c, s, N) => sheath(c, s, N, [x + 7, y - (128 + UP) * kz]) });
      at(g, x, y + (1 - sq) * 34 * kz, r, kz, () => { key(g, 0, -6, 0, 1, 'Z'); claw(g, 0, -6, 0, 1); }, kz * sq);
    },
  };

  function build() {
    L = {}; buildLab(); buildChip(); buildNet(); buildBlue();
    L.lab.paint(); L.net.paint();
    B.late = [...B.torn, ...B.brick, ...B.skull]; [...K.sprites, ...B.sprites].forEach((q) => { if (!B.late.includes(q) && q.pot !== 'full') q.bake(); });
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...K.sprites, ...B.sprites].forEach((s) => s.free()); K = B = L = null; }
  BT.Scenes = BT.Scenes || {};
  /* when everything goes black and white its screens go black, and what is on them stays: eyes, teeth, :( . In round two the eyes themselves are red, and so is the light behind it */
  const border = () => (B && B.rage ? [0.34, 0.44] : [0.5, 0.62]);
  BT.Scenes.computers = { moods: ['crossed'], palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat, border };
})(window.BT = window.BT || {});

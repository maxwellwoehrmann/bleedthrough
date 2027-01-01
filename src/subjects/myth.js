/* TIC TAC GO: Greek Mythology. Zoe across the desk, and Zeus, god of pop quizzes.

   This is the file the other subjects copy. docs/SCENES.md walks through it. The parts, in order:
     ACTING   how a pose becomes a movement: springs, waiting, winding up
     HANDS    raised, over the edge of the page, and from behind an edge. Two for everybody
     ROOM     the classroom at night: one baked layer, once in ink and once in color, plus the weather at the window and a goat
     ZOE      poses, then parts, then draw, then the color that soaks into all of it (s.flood)
     OLYMPUS  the world: baked skies (night, a strike, on fire) plus the lowest clouds, rain, fire and two pillars
     ZEUS     poses, then parts, then draw, then round two: the bolt he puts through the corner of the page
     BOLT     telegraph and attack, in page space
   The echo: her laurel, bedsheet toga, bolt pin, mole, the pencil held like a thunderbolt (and the thunderbolt behind his ear
   like a pencil) and the owl that lives in her hair all come back on him. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, hatch, bristles, puff } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner } = F, Stage = BT.Stage;

  const C = { ink: '#120c14', deep: '#0d6a72', hot: '#df3d1c', accent: '#ffc914', pale: '#f9ebd0' };
  const VOLT = { ink: C.ink, hot: C.accent, core: C.pale };          // his lightning
  const CHALK = { ink: INK, hot: PAPER, core: PAPER };               // hers is chalk
  const SKIN = { fill: C.hot, ink: C.ink, nail: C.pale, hi: C.pale };
  const PALE = { fill: PAPER, ink: INK, nail: INK, hi: PAPER, nails: true };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const mirror = (s) => s.replace(/(^|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');
  /* where a hand rests: the corner of the page. Across it is the lower edge of their window: there the middle of the hand is `half` to the right of your heart, so that all four fingers are seen, and never further right than `most`, or it is in front of a mouth. With a left thumb it lies between your pockets and the candy */
  const rest = (dx, half, most) => { const v = Stage.view, q = corner(dx, 0); if (v.side) q.x = Math.min(most, (v.rest - v.cx + (v.flip ? 46 * v.z : 0)) / v.s + (v.flip ? 0 : half)); return q; };
  /* a picture of parts that never bend. The knife does not tremble, so one is enough. zoom: baked bigger for a head that comes closer */
  const print = (list, draw, box, zoom = 1) => { const s = F.sprite(draw, box, { still: true, zoom }); list.push(s); return s; };
  /* A hand on the page rests most of the time. key: the numbers it depends on (null: it is not at rest). As long as they stay what they were it is one stamp, on the very pixels it was painted on, and while they move it is drawn. box: [left, top, right, bottom] of it.
     One small canvas, there from the first rehearsal on. Whoever has bent the brush (the map by night, a head cut off its body) gets the drawing itself */
  function hold(list) {
    let cv = null, was = null, on = null, x = 0, y = 0, e = 0, f = 0; const own = Object.prototype.hasOwnProperty, near = (p, q) => !!p && p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) < 0.004);
    const h = { bake() {}, free() { if (cv) BT.Ink.drop(cv); cv = was = on = null; }, draw(g, key, box, paint) {
      if (!key || own.call(g, 'drawImage') || own.call(g, 'save')) { was = null; paint(g); return; } const v = Stage.view, m = g.getTransform(), k = [m.a * 99, m.b * 99, m.c * 99, m.d * 99, v.W, v.H, v.dpr, v.cx, Stage.epoch || 0].concat(key);
      if (!near(on, k)) {
        const X = [box[0], box[2]].flatMap((p) => [box[1], box[3]].map((q) => m.a * p + m.c * q + m.e)), Y = [box[0], box[2]].flatMap((p) => [box[1], box[3]].map((q) => m.b * p + m.d * q + m.f)), l = Math.floor(Math.max(-30, Math.min(...X))), t = Math.floor(Math.max(-30, Math.min(...Y))), w = Math.ceil(Math.min(v.W * v.dpr + 30, Math.max(...X))) - l, d = Math.ceil(Math.min(v.H * v.dpr + 30, Math.max(...Y))) - t;
        if (w > 0 && d > 0 && (!cv || cv.width < w || cv.height < d) && !(cv && near(was, k))) { if (cv) BT.Ink.drop(cv); cv = BT.Ink.canvas(w + 2, d + 2); on = null; }
        if (!near(was, k) || g.canvas.width < 16 || !cv || cv.width < w || cv.height < d) { was = k; paint(g); return; }
        const q = cv.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, cv.width, cv.height); q.setTransform(m.a, m.b, m.c, m.d, m.e - l, m.f - t); q.save(); paint(q); q.restore(); on = k; x = l; y = t; e = m.e; f = m.f;
      }
      was = k; g.save(); g.setTransform(1, 0, 0, 1, x + Math.round(m.e - e), y + Math.round(m.f - f)); g.drawImage(cv, 0, 0); g.restore();
    } };
    list.push(h); return h;
  }
  const spun = (seconds) => Math.floor(seconds * 14);                 // crackle re-rolls 14 times a second

  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  let R = null, Z = null, O = null, G = null, L = null, wash = null;  // room, Zoe, Olympus, god, layers, how far the color has got

  /* ================================================================ ACTING
     F.poser moves every number of a pose at once, which is how paper dolls move. Here a body leaves in the right order: eyes, brow, mouth, hand, head, shoulders.
     Every number of a pose sits on a spring. Each part waits its turn, leans a little the other way, goes too far and comes back; hands travel in arcs.
       parts  {part: [seconds it waits, how fast, damping (1 never goes too far), share of the way it first goes backwards]}
       of     {key of the pose: its part}     arcs {key of a point [x, y]: how far it swings out on the way}
       cues   {'from>to', '>to': {lag, fast, soft, wind (factors), hard: seconds (no springs, the pose is followed to the letter), via: [[{pose}, until second], ...]}}
       loose  {name: [pose => number, how fast, damping]}: whatever hangs off somebody. pose.lag[name] is how far it is still behind: 2 to 5 frames
       act    (t, s, since) => [name, seconds into it] | null: the small surprises of somebody who sits still. nerves (pose, load, t, s) => pose: what s.load does to them
     Pictures that do not follow each other (a still, a portrait for the yearbook, the outline for the change) do not disturb the one that is playing: each gets a place of its own */
  const shake = (t, w) => (Stage.calm ? 0 : Math.sin(t * w));       // trembling, which some people have asked us not to do
  const flat = (v, out) => { if (typeof v === 'number') out.push(v); else if (Array.isArray(v)) for (const q of v) flat(q, out); else for (const k in v) flat(v[k], out); return out; };
  const fold = (like, a, i) => { if (typeof like === 'number') return a[i.n++]; if (Array.isArray(like)) return like.map((q) => fold(q, a, i)); const o = {}; for (const k in like) o[k] = fold(like[k], a, i); return o; };
  /* the numbers of a spring over a step of any length: it can not blow up, however slow the phone */
  const coil = (w, z, dt) => { const a = z * w, e = Math.exp(-a * dt); if (z > 0.995) return { c: e * (1 + w * dt), d: e * dt, f: -e * w * w * dt, h: e * (1 - w * dt) }; const q = w * Math.sqrt(1 - z * z), c = Math.cos(q * dt), d = Math.sin(q * dt) / q; return { c: e * (c + a * d), d: e * d, f: -e * w * w * d, h: e * (c - a * d) }; };
  function actor(o) {
    const { poses, parts, of } = o, cues = o.cues || {}, arcs = o.arcs || {}, loose = Object.entries(o.loose || {}), base = poses.idle, names = Object.keys(parts), part = [], spot = {}, slots = [];
    for (const k in base) { const n = part.length, p = names.indexOf(of[k] || names[0]); spot[k] = n; flat(base[k], []).forEach(() => part.push(p)); }
    const goal = (m, mt, t, s, load) => { const p = poses[m], q = !p || m === 'idle' ? base : F.mix(base, typeof p === 'function' ? p(mt, t, s) : p, 1); return o.nerves ? o.nerves(q, load, t, s, m) : q; };
    return function pose(s, t) {
      const asked = poses[s.mood] ? s.mood : 'idle', key = `${asked} ${s.moodT} ${s.enraged} ${s.load} ${s.cross} ${s.hurt}`; let c = null, sure = false;      // whoever is in this mood already goes on with it. Only if there is nobody, the last face goes over into it: a film begins a mood in the middle
      for (const q of slots) { if (t === q.t && q.key === key) return q.now; const dt = t - q.t, on = q.asked === asked && Math.abs(s.moodT - q.mt - dt) < 0.3; if (!sure && dt > 0 && dt < 0.4 && (on || (!c && s.moodT < 0.1 + dt * 2))) { c = q; sure = on; } }
      const load = clamp(s.load || 0), dt = c ? Math.min(t - c.t, 0.1) : 0; if (!c) { c = { load, blink: -9 }; if (slots.length > 2) slots.sort((a, b) => b.used - a.used).pop(); slots.push(c); } c.used = performance.now();
      c.load += (load - c.load) * (1 - Math.exp(-dt * 7)); if (Math.abs(load - c.load) < 0.004) c.load = load;
      const act = asked === 'idle' && o.act && !s.calm ? o.act(t, s, s.moodT) : null, want = act ? act[0] : asked, mt = act ? act[1] : s.moodT;
      let to = goal(want, mt, t, s, c.load);
      if (!c.x) { c.x = Float64Array.from(flat(to, [])); c.v = new Float64Array(c.x.length); c.g = c.x; c.from = c.x.slice(); c.mood = want; c.born = t - 9; c.cue = cues['>' + want] || {}; c.off = []; c.lx = loose.map(([, q]) => q[0](to)); c.lv = loose.map(() => 0); }
      else if (want !== c.mood || (!act && s.moodT < c.mt - 1e-3)) {
        c.cue = cues[c.mood + '>' + want] || cues['>' + want] || {}; if (c.cue.blink !== 0) c.blink = t; c.from = c.x.slice(); c.held = c.g; c.mood = want; c.born = t; c.off = names.map(() => false);
      }
      const q = c.cue, u = t - c.born, step = q.via && q.via.find(([, till]) => u < till); if (step) to = F.mix(to, step[0], 1);      // on the way there the hand has to be somewhere else first
      const g = Float64Array.from(flat(to, [])), n = g.length, x = c.x, v = c.v;
      if (dt > 0) {
        if (q.hard) { const k = smooth(0, q.hard, u); for (let i = 0; i < n; i++) { const a = c.from[i] + (g[i] - c.from[i]) * k; v[i] = (a - x[i]) / dt; x[i] = a; } }
        else {
          const P = names.map((name, j) => {
            const [lag, w, z, wind] = parts[name], L = lag * (q.lag === undefined ? 1 : q.lag), A = wind * (q.wind === undefined ? 1 : q.wind), W = A > 0 ? 0.07 : 0, now = u >= L + W; let kick = false; if (now && c.off[j] === false) { c.off[j] = true; kick = true; }
            return { held: u < L, wind: !now && u >= L ? A : 0, kick, w, k: now || u < L ? coil(w * (q.fast || 1), Math.min(1, z * (q.soft || 1)), dt) : coil(w * 1.6, 0.9, dt) };
          });
          for (const k in arcs) { const i = spot[k], p = P[part[i]]; if (p.kick) { const dx = g[i] - x[i], dy = g[i + 1] - x[i + 1], up = dx > 0 ? 1 : -1, a = arcs[k] * p.w * (q.arc === undefined ? 1 : q.arc); v[i] += dy * up * a; v[i + 1] -= dx * up * a; } }      // the long way round, over the top
          for (let i = 0; i < n; i++) { const p = P[part[i]], e = p.held && c.held ? c.held[i] : p.wind && c.from ? c.from[i] - (g[i] - c.from[i]) * p.wind : g[i], y = x[i] - e, k = p.k, w = v[i]; x[i] = e + y * k.c + w * k.d; v[i] = y * k.f + w * k.h; }
        }
      }
      const now = fold(base, x, { n: 0 }); now.lag = {}; loose.forEach(([name, [f, w, z]], i) => { const e = f(now); if (dt > 0) { const k = coil(w, z, dt), y = c.lx[i] - e, a = c.lv[i]; c.lx[i] = e + y * k.c + a * k.d; c.lv[i] = y * k.f + a * k.h; } now.lag[name] = c.lx[i] - e; });
      const b = t - c.blink; now.blink = b > 0.02 && b < 0.18 ? Math.sin((b - 0.02) / 0.16 * Math.PI) : 0; now.mood = want; now.mt = mt; now.load = c.load; now.u = u;
      Object.assign(c, { g, t, mt: s.moodT, asked, key, now }); return now;
    };
  }
  /* small acts for somebody who has nothing to do: which one runs at second t, or null. A list of [name, how long]; about `rest` seconds between two of them, never the same twice in a row */
  function idler(list, rest, first) {
    const plan = []; let end = first; for (let i = 0; i < list.length * 3; i++) { const k = (i * 5 + (i / list.length | 0) * 2) % list.length, [name, len] = list[k]; if (plan.length && plan[plan.length - 1][0] === name) continue; plan.push([name, end, len]); end += len + rest * (1 + 0.55 * F.hash(i * 17 + 3)); }
    const from = first, span = end - first; return (t, s, since) => { const u = from + (((t - from) % span) + span) % span, a = plan.find((q) => u >= q[1] && u < q[1] + q[2]); return a && t >= from && u - a[1] <= since - 0.9 ? [a[0], u - a[1]] : null; };
  }

  /* ================================================================ HANDS
     Two for everybody, and not one more. Hers are slim with black nails, his could close round a column. */
  /* knuckles [x, y], three bones, how thick. index, middle, ring, little */
  const BONES = [[-18.5, -57, 26, 17, 14, 16], [-5.5, -61.5, 29, 19, 15, 16.4], [8, -59.5, 27, 18, 14, 15.4], [20, -51.5, 20, 13, 12, 12.8]];
  let PALM = null, HERS = null, HIS = null, BACK = null;
  function buildHands() {
    if (PALM) return; const keep = 9301;                             // shapes nobody has to free
    BACK = { skin: form('34,-56 58,-44 76,0 66,44 40,58! 34,44 42,34! 32,22 42,10! 32,-2 42,-14! 32,-26 40,-38!', { w: [2.4, 7], shade: 1.1, seed: keep + 6 }), dark: blot('62,-50! 58,-10 64,24 44,60! 90,60! 90,-50!', { seed: keep + 7 }) };
    PALM = { skin: form('-17,14 -21,-4 -27,-20 -30,-38 -27.5,-54! -12,-63 8,-63 27,-53! 29,-38 28,-20 22,-4 18,14', { w: [1.4, 4.4], shade: 0.7, rough: 0.4, seed: keep }), dark: blot('34,-40! 27,-38 19,-31 12,-20 14,-8 7,4 8,24! 44,24! 44,-40!', { seed: keep + 1 }) };
    /* a hand over an edge: its back and the dark side of that, thumb [x, y, w] ..., fingers [root x y, middle joint x y, how far the tip leans, how far it reaches, how thick], sinews */
    HERS = { back: form('-60,-50! -34,-76! -10,-60 16,-46 36,-31 44,-14 40,0! -39,1! -43,-14 -50,-32', { w: [1.4, 3.6], shade: 1.2, rough: 0.4, seed: keep + 2 }), w: [1.6, 5], nail: 12.5, sinews: [],
      thumb: [[10, -26, 18], [44, -22, 18], [63, -11, 15], [73, -2, 11]], fingers: [[31, -13, 34, -9, 5, 34, 16.5], [11.5, -17, 13, -10, 1, 42, 17], [-8.5, -15.5, -9, -9, -2, 39, 16], [-27, -9, -30, -6, -5, 28, 13]] };
    HIS = { back: form('-128,-86! -96,-92 -58,-90 -18,-80 24,-62 58,-42 76,-18 72,4! -82,4! -92,-2 -128,8!', { w: [3, 8], shade: 1.2, rough: 0.7, seed: keep + 3 }), w: [2.8, 8.5], nail: 21,
      dark: blot('-140,14! -140,-12! -112,-14 -92,-22! -78,-14 -66,-24! -50,-12 -34,-24! -16,-12 2,-24! 18,-12 34,-24! 50,-14 90,-30! 90,20!', { seed: keep + 4, rough: 0.8 }),
      thumb: [[24, -38, 40], [76, -36, 38], [106, -18, 33], [119, -1, 25]], fingers: [[53, -20, 57, -14, 7, 50, 34], [17, -26, 18, -17, 2, 60, 36], [-21, -25, -22, -16, -2, 57, 35], [-57, -17, -60, -11, -7, 42, 29]],
      sinews: [[-60, -70, -14, -58, 34, -30], [-78, -62, -40, -54, -4, -34], [-92, -52, -66, -48, -42, -30]] };
  }
  /* His fist round something heavy: its knuckles to us, the arm on the right, four fingers across the thing. Local y runs along the thing; F.fist.back goes behind it, this in front.
     The thumb is behind the thing and behind the fingers, and nobody sees it: where it shut over the first finger it looked like a bean, and the owner wants it tucked away as on every other hand. open 0..1 lets go: everything flies straight */
  function clench(g, x, y, rot, s, skin, t, open = 0, rings = false) {
    const { fill, ink } = skin, c = { w: [2.2, 6], shade: 1.1, blunt: 0.9, ink };
    at(g, x, y, rot, s, () => {
      for (let i = 3; i >= 0; i--) {
        const yy = -36 + i * 25, q = Math.sin(t * 2.2 + i * 0.5) * 1.2, w = i === 3 ? 23 : 27, o = open * (34 + 9 * Math.sin(i * 1.3)), v = open * (i - 1.5) * 13;
        tube(g, [[44, yy + 4, w], [22 - o * 0.3, yy - 3 + v * 0.3, w * 1.06], [-6 - o * 0.8, yy - 3 + v * 0.7, w], [-27 + q - o * 1.3, yy + 4 + v * 1.4, w * 0.86]], fill, c);
        for (const [m, n] of [[18 - o * 0.3, 0.3], [-11 - o * 0.8, 0.7]]) line(g, [[m, yy - 12 + v * n, 0.6], [m - 4, yy - 1 + v * n, 3.4], [m - 1, yy + 8 + v * n, 0.8]], ink);
        if (rings && i === 2) for (const [m, z, k] of [[31, 21, ink], [24.5, 4, C.accent], [31, 4, C.accent], [37.5, 4, C.accent]]) { g.lineCap = 'butt'; g.lineWidth = z; g.strokeStyle = k; g.beginPath(); g.moveTo(m, yy - 13); g.quadraticCurveTo(m - 5, yy, m, yy + 15); g.stroke(); }       // the three rings go wherever this hand goes
      }
      BACK.skin.draw(g, fill, ink); BACK.skin.within(g, () => BACK.dark.fill(g, ink));
    });
  }
  const crease = (g, x, y, w, k, ink) => line(g, [[x - w, y, 0.4], [x, y + k * 1.4, k], [x + w, y - 0.4, 0.4]], ink), bare = { w: [0, 0] };
  /* varnish with one small light on it. dir points to the tip. night: black varnish over the dark panel, there the finger has to go on round it, or it looks cut off */
  function nail(g, x, y, dir, w, skin, night) {
    at(g, x, y, dir, w / 14, () => { if (night) { dot(g, 0, -1.4, 7.6, 10.2, skin.fill); } g.beginPath(); g.moveTo(-4.4, 5); g.quadraticCurveTo(-5.4, -4, -3.4, -8); g.quadraticCurveTo(0, -10.6, 3.4, -8); g.quadraticCurveTo(5.4, -4, 4.4, 5); g.quadraticCurveTo(0, 7.6, -4.4, 5); g.fillStyle = skin.nail; g.fill(); if (skin.nail === skin.ink) line(g, [[-1.9, 3, 0.5], [-2.4, -2, 1.9], [-1.4, -6, 0.5]], skin.hi); else { g.lineWidth = 1.6; g.strokeStyle = skin.ink; g.stroke(); } });
  }
  /* a raised hand, its palm to us. The wrist is at 0,0, the fingers point up, the thumb is on the left. p as in BT.Figure.hand. prop is drawn inside the grip */
  function raised(g, p, skin, o = {}) {
    const { fill, ink } = skin, c = { w: [1.5, 4.6], ink, shade: 0.7 };
    PALM.skin.draw(g, fill, ink); if (o.dark !== false) PALM.skin.within(g, () => PALM.dark.fill(g, ink));
    line(g, [[-25, -40, 0.5], [-10, -36, 2.2], [-2, -20, 3], [-6, -2, 0.6]], ink); line(g, [[-22, -50, 0.4], [-4, -46, 1.6], [14, -50, 0.4]], ink);       // the ball of the thumb and the line of a long life
    if (o.prop) o.prop(g);
    for (let i = 3; i >= 0; i--) {
      const [x, y, l1, l2, l3, w0] = BONES[i], u = clamp(p.curl[i], -0.12, 1.08), w = w0 * (1 + 0.1 * u), n = (p.lean || 0) + (p.spread || 0) * (i - 1.35) * 0.2 + (1 - Math.min(1, u)) * (i - 1.4) * -0.015, dx = Math.sin(n), dy = -Math.cos(n);
      const a1 = u * 1.36, a2 = u * 2.98, a3 = u * 3.68, h1 = l1 * Math.cos(a1), h2 = h1 + l2 * Math.cos(a2), h3 = h2 + l3 * Math.cos(a3), bow = (i - 1.4) * 0.5 * (1 - Math.min(1, u * 2)), P = (l, s, k) => [x + dx * l - dy * bow * s, y + dy * l + dx * bow * s, w * k];
      const down = a2 > 1.57, far = down ? h1 : h2;
      if (a3 < 1.2) { tube(g, [P(0.5, 0, 0.98), P(h1, 1, 0.99), P(h2, 0.7, 0.88), P(h3, 0, 0.68)], fill, { ...c, blunt: 1.1 }); tube(g, [P(-13, 0, 0.88), P(2, 0, 0.97), P(Math.max(4, h1 * 0.8), 0.8, 0.98)], fill, bare); }
      else {                                                         // the first bones point at us, the rest comes down over the palm
        tube(g, down ? [P(-6, 0, 0.98), P(h1, 1, 1.05)] : [P(0.5, 0, 0.98), P(h1, 1, 0.99), P(h2, 0.7, 0.94)], fill, c); tube(g, [P(-13, 0, 0.88), P(2, 0, 0.97), P(Math.max(3, far * 0.8), 0.6, 0.98)], fill, bare);
        tube(g, down ? [P(h1, 1, 1.08), P(h2, 1, 1), P(h3, 0.6, 0.8)] : [P(h2, 0.7, 0.94), P(h3, 0.3, 0.8)], fill, { ...c, round: 1 });
        const k = smooth(1.7, 2.7, a3); if (k > 0.05) nail(g, x + dx * (h3 + 1.5), y + dy * (h3 + 1.5), n + Math.PI, w * k, skin);
      }
      if (a1 < 0.9) { const q = P(h1, 1, 1); crease(g, q[0], q[1] + 1, w * 0.32, 1.8, ink); crease(g, x, y + 1.4, w * 0.34, 1.5, ink); if (a3 < 1.2) { const r = P(h2, 0.7, 1); crease(g, r[0], r[1] + 1, w * 0.24, 1.3, ink); } }
      else { const q = P(lerp(h1, h2, 0.7), 1, 1); crease(g, q[0], q[1] - 2, w * 0.34, -1.6, ink); }
    }
    const a = p.thumb === undefined ? -0.9 : p.thumb, b = p.tuck || 0, j = [-20 + Math.sin(a) * 27, -19 - Math.cos(a) * 27], e = [j[0] + Math.sin(a + b) * 23, j[1] - Math.cos(a + b) * 23];      // the thumb lies over all of it
    tube(g, [[-15, -11, 21], [lerp(-15, j[0], 0.55), lerp(-11, j[1], 0.55), 20], [j[0], j[1], 17], [e[0], e[1], 12.6]], fill, { ...c, blunt: 1.2 }); tube(g, [[-7, 1, 15], [-13, -9, 20], [lerp(-15, j[0], 0.5), lerp(-11, j[1], 0.5), 19]], fill, bare);
    crease(g, j[0], j[1] + 1, 5, 1.7, ink); if (a > -0.1) nail(g, e[0], e[1], a + b, 14, skin);
  }
  /* the same hand from behind, for when it is at her own face: nobody can show us the palm of a hand that lies on their lip. Drawn mirrored by whoever calls it. The thumb is behind it, the first finger next, the little one nearest to us, and a folded finger is a knuckle */
  function backhand(g, p, skin) {
    const { fill, ink } = skin, c = { w: [1.5, 4.6], ink, shade: 0.7 }, a = p.thumb === undefined ? -0.9 : p.thumb, b = p.tuck || 0, j = [-20 + Math.sin(a) * 27, -19 - Math.cos(a) * 27];
    tube(g, [[-15, -11, 21], [lerp(-15, j[0], 0.55), lerp(-11, j[1], 0.55), 20], [j[0], j[1], 17], [j[0] + Math.sin(a + b) * 23, j[1] - Math.cos(a + b) * 23, 12.6]], fill, { ...c, blunt: 1.2 }); PALM.skin.draw(g, fill, ink);
    for (let i = 0; i < 4; i++) {
      const [x, y, l1, l2, l3, w] = BONES[i], u = clamp(p.curl[i]), n = (p.lean || 0) + (p.spread || 0) * (i - 1.35) * 0.2, dx = Math.sin(n), dy = -Math.cos(n), P = (l, k) => [x + dx * l, y + dy * l, w * k], far = l1 * Math.cos(u * 0.9), tip = far + (l2 + l3) * Math.cos(u * 2);
      if (u < 0.5) { tube(g, [P(0.5, 0.98), P(far, 0.99), P(lerp(far, tip, 0.55), 0.88), P(tip, 0.68)], fill, { ...c, blunt: 1.1 }); tube(g, [P(-13, 0.88), P(2, 0.97), P(far * 0.8, 0.98)], fill, bare); crease(g, ...P(far, 1).slice(0, 2), w * 0.3, 1.8, ink); nail(g, ...P(tip - 2, 1).slice(0, 2), n, w, skin); }
      else { tube(g, [P(-8, 0.98), P(far * 0.5, 1.04), P(far, 1.06)], fill, { ...c, blunt: 1 }); tube(g, [P(-14, 0.86), P(2, 1), P(far * 0.6, 1.02)], fill, bare); crease(g, ...P(far - 1, 1).slice(0, 2), w * 0.3, 1.9, ink); }
      line(g, [[x - w * 0.3, y + 3, 0.5], [x, y - 1, 2], [x + w * 0.3, y + 2, 0.5]], ink);
    }
  }
  /* the back of a hand that lies over an edge (y 0) and lets four fingers hang down in front of it. The wrist is up on the left. H: HERS or HIS
     o: long how long the fingers are (1), drum(i) 0..1 lifts a finger (0 is the index), off 0..1 it comes up and hangs, dig 0..1 claws, fan 0..1 spreads, note() is drawn on its back, ring(i, finger, scale) round a finger. As long as it lies there its thumb is tucked away behind it, like every other thumb on an edge. It comes out while the hand is lifted (free) */
  function over(g, H, skin, o = {}) {
    const { fill, ink } = skin, off = o.off || 0, dig = o.dig || 0, fan = o.fan || 0, c = { w: H.w, ink, shade: 0.8 }, dr = o.drum || (() => 0), z = H.fingers[1][6] / 17;
    const Q = H.fingers.map(([x, y, mx, my, lean, len, w], i) => { const d = dr(i), up = d + off * 0.75, l = len * (o.long || 1) * (1 - 0.34 * up) - off * 18 * z + dig * -3 * z, f = fan * (1.5 - i) * 9 * z, bump = my - (d * 9 + off * 4 + dig * 5) * z; return { x, y, w, d, m: [mx + lean * 0.2 + f * 0.4, bump], t: [mx + lean + f + off * 3, l - w * 0.5 - d * 6 * z], e: [mx + lean * 0.7 + f * 0.75, lerp(bump, l, 0.56)] }; });
    if (off < 0.3) for (const f of Q) dot(g, f.t[0] + (7 + f.d * 5) * z, f.t[1] + (f.d * 7 - 2) * z, f.w * 0.52, f.w * 0.72 * (1 - off * 3.3) * (1 - f.d * 0.4), ink, 0.1);      // what it presses on is black
    const free = smooth(0.12, 0.6, off), th = free > 0.02 && H.thumb && H.thumb.map(([x, y, w], i) => [lerp(H.thumb[0][0], x + fan * i * 4 * z, free), lerp(H.thumb[0][1] + 6 * z, y - off * [0, 0, 6, 8][i] * z, free), w]); if (th) { tube(g, th, fill, { ...c, blunt: 1.15 }); const [x, y] = th[2], [u, v] = th[3]; crease(g, (th[1][0] + x) / 2 + 2 * z, (th[1][1] + y) / 2 + (3 - off * 5) * z, 5 * z, 1.8 * z, ink); nail(g, u - 2 * z, v - 3 * z, 2.5, H.nail, skin); }
    H.back.draw(g, fill, ink); if (H.dark) H.back.within(g, () => H.dark.fill(g, ink));          // the thumb comes from behind it
    for (const f of Q) { tube(g, [[f.x, f.y, f.w * 1.04], [f.m[0], f.m[1], f.w * 1.06], [f.e[0], f.e[1], f.w * 0.92], [f.t[0], f.t[1], f.w * 0.78]], fill, { ...c, blunt: 1.05, root: 22 * z }); tube(g, [[f.x - z, f.y - 9 * z, f.w * 0.9], [f.x, f.y, f.w * 1.1], [lerp(f.x, f.m[0], 0.75), lerp(f.y, f.m[1], 0.75), f.w * 1.07]], fill, bare); }
    Q.forEach((f, i) => {
      line(g, [[f.x - f.w * 0.42, f.y - z, 0.5 * z], [f.x + z, f.y - 5 * z, 2.8 * z], [f.x + f.w * 0.4, f.y - 1.5 * z, 0.5 * z]], ink);
      if (o.ring) o.ring(i, f, z);
      nail(g, f.t[0] + 0.4 * z, f.t[1] + 0.6 * z, Math.PI - 0.04 * (i - 1.5) - fan * (1.5 - i) * 0.12, f.w * 1.02, skin, Stage.view.side && skin.nail === ink);
    });
    for (const q of H.sinews) line(g, [[q[0], q[1], 0.4 * z], [q[2], q[3], 2.6 * z], [q[4], q[5], 0.5 * z]], ink);
    if (o.note) o.note(g);
  }
  /* four fingers from behind an edge (y 0), hooked over it: all one sees of a hand that holds something up in front of itself. d 1 or -1: which side the little finger is on */
  function hook(g, H, skin, d) {
    const { fill, ink } = skin, z = H.fingers[1][6] / 17, c = { w: H.w, ink, shade: 0.8, round: 1, blunt: 1.05 };
    for (let i = 3; i >= 0; i--) { const x = (i - 1.5) * 16 * z * d, w = H.fingers[i][6], l = [25, 28, 26, 20][i] * z, top = [-6, -8, -7, -3][i] * z; tube(g, [[x, top + w * 0.3, w], [x + d * (1.5 - i) * z, l * 0.45, w * 0.97], [x + d * (1.5 - i) * 1.6 * z, l - w * 0.4, w * 0.8]], fill, c); crease(g, x, top + 4 * z, w * 0.3, 1.8 * z, ink); crease(g, x + d * (1.5 - i) * z, l * 0.42, w * 0.3, 1.6 * z, ink); nail(g, x + d * (1.5 - i) * 1.6 * z, l - w * 0.34, Math.PI, w, skin); }
  }

  /* ================================================================ ROOM
     The school keeps its plaster casts where nobody has to look at them, and that is where she is being kept as well. It is night, and there is weather at the window: every few seconds it lights the whole room for a moment.
     Left, against the light: a column, and somebody with a broken nose whose birthday it was. There are NO GOATS. Right, where the light gives up: somebody without a head, today's quiz (it is an easy one), and a vase with a war going on round it.
     Everything is ink and thinned ink: STORM and FAR are outside, DIM and DULL stand in the dark in here. It is painted a second time in the colours of her subject, for the last blow. Before that, in the last quarter of her health, only the sky over the hills turns red: see classroom */
  const DUTCH = -0.075, DIM = '#2b2421', DULL = '#3d3530', FAR = '#6a6055', STORM = '#4a4139';
  const tilted = (g, fn) => { g.save(); g.translate(0, -180); g.rotate(DUTCH); g.translate(0, 180); fn(); g.restore(); };
  const BARE = { sky: PAPER, haze: FAR, storm: STORM, wall: DIM, cast: DULL, stone: PAPER, post: FAR, sign: '#a99e89', chalk: '#c9bfab', shout: PAPER, key: PAPER, sill: PAPER, hat: PAPER, slate: INK, fur: FAR, rim: PAPER };
  const FULL = { sky: C.hot, haze: '#7c1f12', storm: '#0a444b', wall: '#0a3a41', cast: C.deep, stone: C.pale, post: C.deep, sign: C.accent, chalk: C.pale, shout: C.accent, key: C.accent, sill: C.pale, hat: C.accent, slate: INK, fur: '#6b2416', rim: C.pale };
  /* where everything stands, for every width of window: [x, y, size]. What does not fit is not there, and the quiz hangs below the candy counter: half a joke is litter. A phone held upright sees 385 to the side or 284, across it is about 240 */
  const PLACE = (v) => (v.r > 330 ? { post: 214, bust: [-307, -8, 0.87], goat: [-386, -40, 0.92], list: v.t > -330 ? [331, -158, 0.7] : [331, -186, 0.84], vase: [334, -10, 0.74] } : v.r > 250 ? { bust: [-256, -136, 0.56], board: [-244, -34, 0.66], list: [248, -218, 0.72] } : { bust: [Math.max(-238, v.l + 26), -158, 0.5], board: [Math.max(-226, v.l + 28), -34, 0.6], post: 192 });

  function meander(g, x0, x1, y, h, color) {                          // greek key frieze
    const u = h / 5; g.fillStyle = color;
    g.fillRect(x0, y - u * 1.8, x1 - x0, u); g.fillRect(x0, y + h + u * 0.9, x1 - x0, u);
    for (let x = x0; x < x1; x += u * 7) for (const r of [[0, 0, 1, 5], [0, 0, 5, 1], [4, 0, 1, 4], [2, 3, 3, 1], [2, 2, 1, 2], [0, 4, 7, 1]]) g.fillRect(x + r[0] * u, y + r[1] * u, r[2] * u + 0.4, r[3] * u + 0.4);
  }
  /* a stroke of lightning: thick at the cloud, nothing at the ground */
  const fork = (w, ...q) => blot([...q.map(([x, y], i) => [x - w * (1 - i / q.length), y]), ...q.map(([x, y], i) => [x + w * (1 - i / q.length), y + w * 0.5]).reverse()].map(([x, y]) => `${x},${y}!`).join(' '));
  const inks = (g, list, color, o) => { for (const q of list) brush(q, Object.assign({ rough: 0.7, step: 6 }, o)).fill(g, color); };
  const say = (g, str, x, y, size, turn, color, font = 'Hand') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  function column(g, x, top, bot, w, K) {                             // plaster, school budget. The light comes from her side of it
    const l = x - w / 2, r = x + w / 2, s = form(`${l},${top}! ${r},${top}! ${r + 5},${bot}! ${l - 5},${bot}!`, { w: [3, 5], shade: 0, rough: 0.9 }); s.draw(g, K.post, INK);
    s.within(g, () => { for (const [u, e] of [[0.12, 12], [0.36, 9], [0.58, 6], [0.78, 4]]) brush(`${l + u * w},${top},${e * 0.7} ${l + u * w},${(top + bot) / 2},${e} ${l + u * w},${bot},${e}`, { rough: 1 }).fill(g, INK); feather(`${l},${top} ${l},${bot}`, { n: 34, len: [8, 36], w: 9, dir: 0.1, flat: 1 }).fill(g, INK); brush(`${r - 4},${top + 6},1 ${r - 3.4},${(top + bot) / 2},3.4 ${r - 2},${bot},2`, { rough: 0.7 }).fill(g, K.rim); });
    form(`${x - w * 0.72},${top - 24}! ${x + w * 0.72},${top - 24}! ${x + w * 0.66},${top - 2} ${x},${top + 4} ${x - w * 0.66},${top - 2}`, { w: [3, 5] }).draw(g, K.post, INK);
    for (const d of [-1, 1]) { const vx = x + d * w * 0.6, vy = top - 4, q = w * 0.27; form(`${vx - q},${vy} ${vx},${vy - q} ${vx + q},${vy} ${vx},${vy + q}`, { w: [3, 5] }).draw(g, d > 0 ? K.stone : K.post, INK); brush(`${vx - d * q},${vy - q * 0.5},1.4 ${vx + d * q * 0.5},${vy - q * 0.4},3.6 ${vx + d * q * 0.4},${vy + q * 0.5},3.6 ${vx - d * q * 0.4},${vy + q * 0.3},2.4 ${vx},${vy - q * 0.1},1.2`, { rough: 0.3 }).fill(g, INK); }
  }
  /* he was somebody once. 0,0 is the middle under his foot, he looks to the right, and the crown of his hat is 290 higher */
  function bust(g, K, x, y, k, worn) { at(g, x, y, 0.04, k, () => {
    form('-40,6! -40,-20! 40,-20! 40,6!', { w: [3, 6], rough: 0.8 }).draw(g, K.cast, INK); blot('-46,-26! -14,-26! -20,12! -46,12!', { rough: 1.4 }).fill(g, INK);
    const b = form('-22,-20! 24,-20! 22,-36 40,-50 50,-72! 38,-90 26,-98 24,-110! 40,-112 50,-122 49,-134! 44,-139! 51,-146 47,-152! 54,-158! 47,-168 45,-176 50,-188 44,-208 20,-224 -12,-226 -40,-212 -52,-186 -50,-156 -38,-132 -26,-116 -28,-102 -46,-92 -54,-70! -38,-50 -22,-36!', { w: [3, 7], rough: 0.9 }); b.draw(g, K.cast, INK);
    b.within(g, () => {
      blot('-70,-240! -34,-226 -30,-200 -22,-178 -24,-150 -10,-128 -4,-108 -12,-84 -20,-50 -24,0! -70,0!', { rough: 1.4 }).fill(g, INK); feather('-34,-214 -24,-180 -24,-150 -8,-124 -6,-100 -16,-70 -24,-40', { n: 26, len: [8, 30], w: 8, dir: 0.16, flat: 1 }).fill(g, INK);
      inks(g, ['8,-176,1 -2,-166,5 4,-152,1', '6,-198,1 -8,-192,5 -10,-178,1', '24,-214,1 8,-212,5 2,-202,1', '20,-130,1 10,-122,5 16,-110,1', '34,-128,1 26,-118,4.6 32,-110,1', '8,-148,1 2,-138,5 10,-126,1', '-2,-92,1 14,-74,6 38,-76,1', '-10,-66,1 8,-46,6 30,-46,1', '-10,-40,1 2,-28,5 16,-24,1'], INK);
    });
    inks(g, ['20,-182,1 34,-188,5.4 50,-180,2', '26,-170,1 34,-173,2.6 44,-169,1', '27,-163,1 35,-160,2.2 43,-163,1', '36,-141,1 42,-143,3 50,-140,1.4', '24,-128,1 36,-132,5 50,-128,2'], INK, { rough: 0.4 });
    // the elastic, and the hat. Nobody has had the heart to take it off
    inks(g, ['-14,-222,2 6,-170,2.4 20,-118,2.6 34,-110,2'], INK, { rough: 0.3 }); at(g, -4, -218, -0.24, 1, () => { const h = form('-31,4! -2,-70! 31,2! 2,10', { w: [3, 7], rough: 0.7 }); h.draw(g, K.hat, INK); h.within(g, () => { inks(g, ['-34,-12,8 0,-4,9 34,-16,8', '-26,-38,7 0,-30,8 26,-42,7'], INK); blot('-40,10! -4,-76! -12,-20 -16,14!').fill(g, INK); }); g.translate(-2, -74); blot(F.star(9, 7, 16, 3), { rough: 0.5 }).fill(g, INK); blot(F.star(9, 4, 10.5, 3), { rough: 0.5 }).fill(g, K.hat); });
    if (!worn) return; inks(g, ['-30,-98,2.4 -20,-84,2.8 4,-64,2', '26,-98,2.4 22,-84,2.8 8,-64,2'], K.rim, { rough: 0.3 }); board(g, K, 14, -40, 0.86);      // and since he stands there anyway, he wears the sign
  }); }
  /* somebody has had a bite of it */
  function board(g, K, x, y, k) { at(g, x, y, -0.05, k, () => { blot('-38,-28! 46,-30! 43,36! -24,38!', { rough: 1.2 }).fill(g, INK); form('-41,-30! 40,-31! 39,30! -22,30! -23,20! -32,17! -29,8! -41,4!', { w: [3, 6], rough: 0.9 }).draw(g, K.sign, INK); say(g, 'NO', 0, -12, 29, 0, INK, 'Thick'); say(g, 'GOATS', 5, 14, 17, 0, INK, 'Thick'); }); }
  /* today's quiz. It is an easy one */
  function quiz(g, K, x, y, k) { at(g, x, y, 0.02, k, () => {
    blot('-66,-104! 74,-106! 76,112! -62,110!', { rough: 1.4 }).fill(g, INK); form('-62,-102! 64,-104! 65,103! -61,104!', { w: [3, 5], rough: 1.1 }).draw(g, K.slate, K.chalk); inks(g, ['-58,92,3 0,95,5 62,91,3'], K.chalk, { dry: 0.3 });
    say(g, 'DAD?', 0, -76, 34, -0.03, K.shout, 'Thick'); inks(g, ['-34,-56,1 0,-54,3.4 36,-58,1'], K.shout); ['1 Zeus', '2 Zeus', '3 Zeus', '4 swan'].forEach((q, i) => say(g, q, -2 + (i % 2) * 4, -35 + i * 28, 26, -0.05 + (i % 3) * 0.02, K.chalk)); say(g, '(Zeus)', 2, 76, 24, -0.03, K.shout);
  }); }
  /* somebody is winning */
  function vase(g, K, x, y, k) { at(g, x, y, 0, k, () => {
    for (const d of [-1, 1]) { inks(g, [`${d * 15},-112,11 ${d * 42},-112,13 ${d * 42},-84,12 ${d * 30},-76,8`], INK, { rough: 0.5 }); inks(g, [`${d * 15},-112,4.6 ${d * 41},-111,6 ${d * 41},-86,5 ${d * 31},-78,3`], K.chalk, { rough: 0.4 }); }
    const b = form('-19,-124! 19,-124! 15,-100 36,-86 47,-62 38,-28 19,-6! 24,4! -24,4! -19,-6! -38,-28 -47,-62 -36,-86 -15,-100', { w: [3, 7], rough: 0.8 }); b.draw(g, K.chalk, INK);
    b.within(g, () => {
      g.fillStyle = INK; g.fillRect(-60, -98, 120, 14); g.fillRect(-60, -24, 120, 40); g.fillRect(-60, -130, 120, 8); inks(g, ['-50,-18,2 50,-18,2'], K.chalk);
      const man = (x, a, b, c, d) => { dot(g, x, -74, 4.6, 4.8, INK); for (const q of [[[x, -70, 3], [x, -52, 3]], [[x, -53, 3], [x - a, -33, 2.4]], [[x, -53, 3], [x + b, -33, 2.4]], [[x, -65, 2.6], [x + c, -65 + d, 2.2]]]) line(g, q, INK); };
      man(-25, 7, 5, 12, -3); line(g, [[-27, -61, 1.6], [3, -69, 1.8]], INK); man(8, 4, 8, -8, 7); dot(g, -1, -58, 6.4, 7.6, INK); dot(g, -1, -58, 3, 4, K.chalk); man(28, -2, 12, 9, -10); line(g, [[32, -84, 1.6], [42, -62, 1.8]], INK); line(g, [[-14, -32, 3], [0, -31, 3]], INK); dot(g, 4, -33, 4.4, 4, INK);      // the fourth one has had enough
      blot('24,-130! 30,-90 40,-60 30,-20 16,10! 70,10! 70,-130!', { rough: 1.2 }).fill(g, INK); feather('28,-88 37,-60 29,-26', { n: 10, len: [5, 18], w: 7, dir: Math.PI, flat: 1 }).fill(g, INK);
    });
  }); }
  /* what the sign is about, in profile, out of the left edge of the picture. 0,0 is the middle of its cheek */
  function goat(g, K) {
    inks(g, ['6,-26,14 -2,-52,12 -18,-70,9 -40,-74,4'], INK, { rough: 0.5 }); inks(g, ['6,-28,7 -1,-51,6 -18,-66,4.4 -34,-71,1'], K.fur, { rough: 0.5 });
    const h = form('-40,64! -38,10 -26,-20 -4,-32 18,-26 34,-6 56,10 64,20 60,32 44,35 30,33 14,44 -6,70!', { w: [3, 6], rough: 1 }); h.draw(g, K.fur, INK);
    h.within(g, () => { blot('-50,80! -50,-10! -26,8 -8,30 6,34 20,26 40,30 60,26! 60,80!', { rough: 1.4 }).fill(g, INK); feather('-34,0 -12,24 8,32 30,26 56,28', { n: 16, len: [6, 20], w: 7, dir: -1.2, flat: 1 }).fill(g, INK); });
    feather('30,33 38,35 46,34', { n: 6, len: [14, 28], w: 8, dir: 1.8, flat: 1 }).fill(g, INK); form('-10,-16! -30,-26 -52,-20 -60,-8! -40,-6 -18,-6!', { w: [2.4, 5], rough: 0.6 }).draw(g, K.fur, INK);
    inks(g, ['-20,-24,1 2,-30,3 18,-24,1', '36,-4,1 52,7,2.8 62,18,1'], K.rim); dot(g, 56, 17, 2.4, 1.8, INK); inks(g, ['40,26,1 50,28,2.6 60,25,1'], INK, { rough: 0.3 });
  }
  function paintRoom(g, v, K) {
    seed(1000); g.fillStyle = INK; g.fillRect(-500, -520, 1000, 1500); const Q = PLACE(v);
    tilted(g, () => {
      // ---- outside: the last of the light over the hills, and everything that is coming down on it. Somebody up there has a house with columns
      g.save(); R.pane.clip(g); g.fillStyle = K.sky; g.fillRect(-520, -540, 760, 560);
      blot('-520,-540! 260,-540! 260,-250 180,-236 110,-262 40,-240 -30,-264 -90,-238 -150,-256 -196,-226 -246,-250 -300,-224 -360,-246 -430,-226 -520,-240!', { rough: 2.4 }).fill(g, K.haze); feather('250,-254 180,-240 110,-264 40,-244 -30,-266 -90,-242 -150,-258 -196,-230 -246,-252 -300,-228 -360,-248 -430,-230 -510,-242', { n: 74, len: [18, 74], w: 12, dir: 1.9, flat: 1 }).fill(g, K.haze);
      blot('-520,-540! 260,-540! 260,-300 190,-284 120,-312 50,-290 -20,-316 -100,-288 -170,-306 -230,-280 -290,-304 -360,-282 -520,-300!', { rough: 2.4 }).fill(g, K.storm); feather('250,-300 190,-286 120,-312 50,-292 -20,-316 -100,-290 -170,-306 -230,-282 -290,-304 -360,-284 -510,-300', { n: 60, len: [16, 62], w: 12, dir: 1.9, flat: 1 }).fill(g, K.storm); hatch('-520,-540! 260,-540! 260,-330! -100,-322! -300,-330! -520,-322!', { a: -0.3, s: 8, w: 6, fray: 50, bow: 3 }).fill(g, INK);
      inks(g, ['-340,-176,1 -270,-184,9 -214,-178,3', '-250,-150,1 -200,-156,7 -120,-150,2'], K.haze, { rough: 2, dry: 0.34 });
      blot('-520,20! -520,-66 -400,-84 -310,-96 -264,-120 -238,-123! -206,-123! -180,-112 -130,-84 0,-70 200,-90 260,-80! 260,20!', { rough: 1.4 }).fill(g, K.haze);
      g.fillStyle = INK; for (let i = 0; i < 5; i++) g.fillRect(-241 + i * 8, -144, 4, 23); blot('-246,-143! -223,-158! -200,-143! -200,-139! -246,-139!', { rough: 0.5 }).fill(g, INK); g.fillRect(-246, -122, 46, 4);
      inks(g, ['-520,-50,40 -360,-56,46 -200,-60,40 0,-50,40 260,-56,40'], INK, { rough: 3 }); g.restore();
      // its frame, and the wall it is in
      inks(g, ['-312,-540,16 -309,-300,15 -312,20,17', '-206,-540,9 -207,-300,8 -205,20,9', '-320,-212,7 -200,-208,7 -60,-212,7'], INK, { rough: 1.2 }); feather('120,-540 128,-300 118,20', { n: 40, len: [20, 90], w: 13, dir: Math.PI - 0.1, flat: 1 }).fill(g, INK);
      // ---- inside. What the window has left over for the wall behind her, combed away at both ends
      const r = Math.min(440, v.r + 60); blot(`172,-540! ${r},-540! ${r},20! 236,20! 214,-120 190,-300`, { rough: 2 }).fill(g, K.wall); feather('176,-520 192,-300 214,-120 236,10', { n: 42, len: [14, 60], w: 10, dir: Math.PI + 0.3, flat: 1 }).fill(g, K.wall); hatch(`${r},20! 236,20! 226,-60! ${r},-130!`, { a: -0.5, s: 7, w: 5, fray: 40, bow: 2 }).fill(g, INK);
      if (Q.post) column(g, Q.post, -296, 40, 62, K); if (Q.list) quiz(g, K, ...Q.list);
      g.fillStyle = INK; g.fillRect(-520, -420, 1040, 100); [[-500, -100, K.key], [-100, 130, K.post], [130, 500, K.cast]].forEach(([a, b, c]) => meander(g, a, b, -354, 20, c));      // the frieze goes round the whole room, and the light does not
    });
    // the sill and the desk, and who stands on them
    g.fillStyle = INK; g.fillRect(-500, 2, 1000, v.b + 20); if (Q.board) { const [x, y, k] = Q.bust; form(`${x - 52 * k},${y + 4}! ${x + 52 * k},${y + 4}! ${x + 46 * k},30! ${x - 46 * k},30!`, { w: [3, 5], rough: 1 }).draw(g, K.cast, INK); inks(g, [`${x - 30 * k},${y + 16},2 ${x - 30 * k},30,8`, `${x + 24 * k},${y + 16},2 ${x + 24 * k},30,12`], INK); } bust(g, K, ...Q.bust, !Q.board); if (Q.board) board(g, K, ...Q.board);      // where there is little room he looks over her arm, and the sign leans on the sill
    if (Q.vase) vase(g, K, ...Q.vase); g.fillStyle = INK; g.fillRect(-500, 4, 1000, v.b + 20);
    if (K === FULL) { g.fillStyle = C.hot; g.fillRect(-500, 8, 1000, 20); } inks(g, ['-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4'], K.sill, { rough: 1.2 });
  }
  function buildRoom() {
    seed(990); R = { sprites: [], pane: blot('-520,-540! 180,-540! 190,-300 176,-160 186,-10! -520,-10!', { rough: 2 }), wet: blot(F.star(19, 78, 108, 31), { rough: 2 }), noise: 0, at: null };
    R.strikes = [merge(fork(7, [-226, -350], [-248, -300], [-234, -290], [-262, -232], [-246, -224], [-272, -150], [-258, -142], [-276, -96]), fork(4, [-234, -290], [-216, -250], [-226, -240], [-210, -196])), merge(fork(7, [-352, -350], [-366, -296], [-350, -286], [-374, -226], [-360, -216], [-384, -130]), fork(4, [-362, -262], [-346, -230], [-354, -220], [-342, -180]), fork(5, [-252, -350], [-238, -300], [-250, -290], [-230, -232], [-240, -222], [-226, -170]))];
    R.goat = [BARE, FULL].map((K) => print(R.sprites, (g) => { seed(1300); goat(g, K); }, [-66, -84, 72, 76]));
    L.room = Stage.layer((g, v) => paintRoom(g, v, BARE), 0.7); L.tint = Stage.layer((g, v) => paintRoom(g, v, FULL), 0.7);
    wash = { k: 0, t: -9, f: 0, m: null, asked: false }; soak();
  }
  /* the sky, without what stands in front of it: everything that happens out there stays out there */
  const PANE = [[-470, -331], [-14, -331], [-14, -84], [-470, -84]], BUST = [[-55, -60], [-58, -66], [-32, -110], [-56, -170], [-46, -208], [-37, -212], [-33, -290], [-38, -302], [-27, -316], [-14, -302], [-17, -288], [30, -226], [50, -206], [60, -158], [54, -116], [30, -102], [54, -72], [46, -60]], PLINTH = [[46, 130], [-46, 130]];
  function glass(g) {
    const Q = PLACE(Stage.view), [x, y, k] = Q.bust, m = g.getTransform(), path = (P) => { P.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); }; g.beginPath(); g.translate(x, y); g.rotate(0.04); g.scale(k, k); path(Q.board ? BUST.concat(PLINTH) : BUST);
    g.setTransform(m); g.translate(0, -180); g.rotate(DUTCH); g.translate(0, 180); path(PANE); g.clip('evenodd');
  }
  function classroom(g, t, s) {
    flood(g, t, s); const w = wash.k, v = Stage.view, Q = PLACE(v), dusk = smooth(0.02, 0.27, s.flood || 0), k = t % 6.3, hit = k < 0.08 || (k > 0.4 && k < 0.5), on = !s.calm && hit && w <= 0;
    if (BT.Ink.queue && !wash.asked) { wash.asked = true; L.tint.paint(); }       // for the first blow, in a quiet moment before it
    if (w < 1) lay(g, L.room); if (w > 0 && w < 1) { g.save(); front(g, w); lay(g, L.tint); g.restore(); } else if (w >= 1) lay(g, L.tint);
    if (on) { g.save(); g.globalCompositeOperation = 'color-dodge'; g.fillStyle = '#868e97'; g.fillRect(-520, -560, 1040, 600); g.restore(); }      // a strike, and for that moment everything that was hiding in here is seen. Black stays black, and a little more blue keeps the thinned ink from going brown
    if (w < 1) {
      // everything that happens behind the glass: the red that climbs up from the hills, and the rain
      g.save(); glass(g);
      if (dusk > 0) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#d2371c'; const y = lerp(-90, -360, dusk); g.beginPath(); g.moveTo(-480, -87); for (let i = 0; i < 18; i++) { g.lineTo(-480 + i * 28, y + 20 * F.hash(i * 7 + 3)); g.lineTo(-452 + i * 28, y - 9 + 20 * F.hash(i * 7 + 3)); } g.lineTo(40, -87); g.fill(); g.globalCompositeOperation = 'source-over'; }
      if (on) { const b = R.strikes[(t / 6.3 | 0) % 2]; g.fillStyle = PAPER; g.fillRect(-480, -420, 490, 333); g.fillStyle = INK; g.fillRect(-318, -340, 15, 260); g.fillRect(-210, -340, 8, 260); g.fillRect(-318, -214, 300, 6); b.fill(g, INK); }
      g.fillStyle = INK; g.beginPath();                               // straight, in rows, and every drop as long as the next
      for (let i = 0; i < 24; i++) { const c = i % 8, y = ((t * 780 + c * 173 + (i / 8 | 0) * 150) % 450) - 440, x = c * 31 - 440 + (v.r > 330 ? 0 : 130) - (y + 200) * 0.18; if (y > -88) continue; g.moveTo(x, y); g.lineTo(x + 9.4, y - 52); g.lineTo(x + 13, y - 52); g.lineTo(x + 3.6, y); }
      g.fill(); g.restore();
    }
    if (Q.goat) { if (w < 1) nanny(g, t, s, Q.goat, 0); if (w > 0) { g.save(); if (w < 1) front(g, w); nanny(g, t, s, Q.goat, 1); g.restore(); } }
  }
  /* there are no goats */
  function nanny(g, t, s, [x, y, k], i) {
    const shy = (R.noise += (('rattled dread hurt attack dying roar'.includes(s.mood) ? 1 : 0) - R.noise) * (R.at !== null && t >= R.at && t - R.at < 0.3 ? 1 - Math.exp(-(t - R.at) * 6) : 1)); R.at = t; if (shy > 0.97) return;
    const c = t % 8.2, chew = s.calm ? 0 : Math.sin(t * 7.4) * smooth(1, 1.3, c) * (1 - smooth(6, 6.3, c)); at(g, x - 90 * shy, y + 2 * Math.sin(t * 1.1) + chew * 1.4, 0.05 * Math.sin(t * 0.7) + chew * 0.02, k, () => {
      at(g, 50 + chew * 2, 30 + chew * 1.6, 0.4 + chew * 0.1, 1, () => { g.fillStyle = INK; g.fillRect(-9, -3, 25, 19); g.fillStyle = i ? C.accent : '#a99e89'; g.beginPath(); g.moveTo(-6, 0); g.lineTo(12, -1); g.lineTo(13, 8); g.lineTo(5, 7); g.lineTo(3, 13); g.lineTo(-5, 12); g.fill(); });
      R.goat[i].draw(g); if (c > 3 && c < 3.14) line(g, [[8, -8, 1], [15, -6, 3.4], [22, -8, 1]], INK); else { dot(g, 15, -8, 7.6, 7, INK); dot(g, 15, -8, 5.6, 5, i ? C.accent : PAPER); g.fillStyle = INK; g.fillRect(11.6 + 1.2 * Math.sin(t * 0.5), -9.4, 7, 2.8); }
    });
  }

  /* ================================================================ ZOE
     Head space: 0,0 is between her eyes; the head hangs at scene -4,-198 and is drawn 1.1 times up.
       head   x y turn size, shoulders    eyes  open [l, r], sq lower lids, slant (+ angry), iris size, wince 1 screws them shut, lead [x, y, weight] looks elsewhere,
              cross 1 both at her own nose, stare 1 does not blink      brow  [up, slant] each      mouth  see BT.Figure.mouth. puff: cheeks full of what she is not saying. blep: the tongue hangs out
       hand   wrist x, y, turn, elbow, and the fingers (raised()). held 1 pencil in the fist, tuck 1 pencil in her hair, else it is at pen [x, y, turn]. back 1 we see the back of it, because it is at her face. over 1 the arm is in front of the page
       page   1 the other hand lies on the page, 0 it has let go. fan, dig: how; drum 0..1 the nails drum; slap 0..1 it comes off and down again
       clutch 1 both hands have hold of something in front of her: grab [[x, y, turn], [x, y, turn]], which is the sheet (0..1 how far she has pulled it up) or the owl (shield 1)
       hair   0 calm .. 1 standing on end      gloom her fringe's shadow comes down over her eyes      owl alarm of the owl
       sweat, bead one single drop, tear, sink (she leaves the frame), blow 1 the fringe flies up, score the owl marks her performance */
  const KNOT = [92, -15, 0.52 - Math.PI];                              // where the pencil lives when she needs the hand: stuck in all that hair, lead and all, in head space [x, y, turn]
  const ha = (t) => { const u = t % 2.1; return u < 1.5 ? Math.abs(Math.sin(u * 8.4)) * (1 - u * 0.3) : 0; };      // five of them, and a breath
  const KID = {
    idle: {
      x: 0, y: 0, turn: 0.06, size: 1, shoulders: 0, open: [0.62, 0.5], sq: [0.12, 0.22], slant: [0.34, 0.2], iris: 1, wince: [0, 0], lead: [0, 0, 0], cross: 0, stare: 0, brow: [[-2, 0.45], [10, -0.1]],
      mouth: { w: 33, l: 5, r: -12, top: 4, open: 5, skew: 0.5, tooth: 9, low: 0, grit: 0, tongue: 0, lip: 7 }, puff: 0, blep: 0,
      hand: [208, -186], wrist: -1.08, fingers: F.hand.fist, elbow: [240, -10], held: 1, tuck: 0, back: 0, over: 0, pen: [128, -300, 0.5],
      page: 1, fan: 0, dig: 0, drum: 1, slap: 0, clutch: 0, grab: [[-110, -30, 0], [150, -110, 0]], sheet: 0, shield: 0,
      hair: 0, gloom: 0, owl: 0, sweat: 0, bead: 0, tear: 0, sink: 0, blow: 0, score: 0,
    },
    /* now and then she leans in, stops blinking, and the smile keeps going. Everything else goes still */
    'idle.stare': { y: 10, turn: 0.18, size: 1.12, open: [0.96, 0.88], iris: 0.62, lead: [0, 0.4, 1], stare: 1, mouth: { w: 46, l: -10, r: -17, open: 13, grit: 1, skew: 0 }, brow: [[2, 0.5], [6, 0.1]], hand: [214, -180], drum: 0, shoulders: 3 },
    'idle.twirl': (mt) => ({ turn: -0.02, hand: [210, -196], wrist: -0.9, fingers: { curl: [0.5, 0.42, 0.55, 0.7], spread: 0.3, thumb: 0.3, tuck: 0.4, lean: 0 }, brow: [[6, 0.1], [12, -0.3]], open: [0.5, 0.42], sq: [0.3, 0.4], mouth: { r: -16, l: 0 }, drum: 0, lead: [0.75, 0.05, mt < 0.75 ? 1 : 0] }),
    'idle.puff': (mt) => ({ turn: 0.02, lead: [0, -1, 1], open: [0.8, 0.76], slant: [0, 0], brow: [[4, 0], [6, 0]], mouth: { w: mt > 0.3 && mt < 0.95 ? 9 : 16, l: 4, r: 2, top: 7, open: mt > 0.3 && mt < 0.95 ? 8 : 3, tooth: 0, skew: 0 }, puff: mt < 0.3 ? 1 : 0, blow: mt > 0.32 && mt < 0.95 ? 1 : 0 }),
    'idle.owl': (mt) => ({ turn: 0.13, x: 3, lead: [-0.95, -0.85, mt < 1.5 ? 1 : 0], open: [0.75, 0.7], slant: [0.1, 0.1], brow: [[8, -0.1], [12, -0.2]], owl: 0.45, mouth: { l: 2, r: -14, open: 3 } }),
    'idle.tap': (mt) => ({ turn: 0.13, x: -3, hand: [176 + Math.max(0, Math.sin(mt * 11)) * 9, -196], wrist: -0.86, elbow: [234, -8], lead: [-0.6, -0.7, mt < 1.2 ? 0.9 : 0], brow: [[12, -0.1], [-2, 0.5]], mouth: { w: 24, l: 2, r: -7, open: 2, skew: 0.9 }, drum: 0 }),
    'idle.brows': (mt) => ({ size: 1.02, brow: Math.sin(mt * 15) > 0 ? [[15, -0.1], [-1, 0.4]] : [[-3, 0.5], [18, -0.3]], mouth: { l: 1, r: -17, w: 36 }, lead: [0, 0.35, 0.8] }),
    /* the laugh of a girl who has already told people she won. One eye stays open to see how it is going down */
    smug: (mt, t) => { const h = ha(mt + 0.05); return {
      y: -8 - h * 5, turn: -0.13 - h * 0.02, size: 1.01, open: [0, 0.36], sq: [1, 0.5], slant: [0, -0.1], brow: [[7, -0.2], [13, -0.35]],
      mouth: { w: 37, l: -8, r: -16, top: 3, open: 17 + h * 15, skew: 0.2, tooth: 10, low: 0, tongue: 0.7, lip: 7 },
      hand: [148, -92 - h * 5], wrist: -0.36, fingers: { curl: [0, 0.03, 0.1, 0.2], spread: 0.22, thumb: -0.5, tuck: 0.3, lean: -0.1 }, elbow: [226, 0], held: 0, tuck: 1, shoulders: -6 - h * 4, drum: 0,
    }; },
    /* a finger on the lip, a plan on the ceiling. Then she looks whether you have seen it */
    think: (mt, t) => ({
      x: 5, turn: 0.13, open: [0.78, 0.56], sq: [0, 0.2], slant: [0.12, 0.4], lead: mt % 2.6 < 1.7 ? [-0.55, -0.9, 0.9] : [0.1, 0.5, 0.9], brow: [[17, -0.2], [-4, 0.62]],
      mouth: { w: 19, l: 1, r: -4, top: 2, open: 1, skew: 0.9, tooth: 0, lip: 8 },
      hand: [88 + Math.sin(mt * 9) * 2, -38 + Math.max(0, Math.sin(mt * 9)) * -5], wrist: -0.92, fingers: { curl: [0.1, 0.84, 0.92, 1], spread: 0.1, thumb: -0.35, tuck: 0.2, lean: 0.04 }, back: 1, elbow: [212, 14], held: 0, tuck: 1, drum: 2.2,
    }),
    /* you took her square. The pencil goes up without her, turns over, and comes down in her hair */
    rattled: (mt, t) => {
      const u = mt / 0.6, calm = smooth(1.5, 2.3, mt), q = 1 - calm;
      return {
        y: -14 + calm * 9, x: -6, turn: -0.06 + shake(t, 34) * 0.007 * q + calm * 0.05, size: 0.99, shoulders: -12 + calm * 5, open: [1.32 - calm * 0.3, 1.34 - calm * 0.3], sq: [0, 0], slant: [-0.5, -0.5], iris: 0.32 + calm * 0.25, stare: q, brow: [[21, -0.75], [23, -0.8]],
        mouth: { w: 30 + calm * 6, l: 9 - calm * 11, r: 7 - calm * 11, top: 0, open: 17 - calm * 6 + shake(t, 29) * 2 * q, grit: 1, skew: 0, tooth: 9, lip: 7 },
        hand: [198 + shake(t, 38) * 2 * q, -128 + calm * 40], wrist: 0.08 - calm * 0.34, fingers: F.hand.open, elbow: [240, 0], held: 0, tuck: u >= 1 ? 1 : 0, pen: [lerp(196, 117, u), -232 - 560 * u * (0.965 - u), -1.08 + u * 10.97],
        hair: 0.85 - calm * 0.6, owl: 1 - calm * 0.5, dig: 1 - calm, fan: q, drum: calm * 2, sweat: q, bead: calm,
      };
    },
    /* like being hit by the thing she draws on everything: hair on end, one eye popped, tongue out. Held. Then it goes round and round */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.42, 1.2, mt) * 0.5, q = mt > 0.34 && !Stage.calm ? smooth(0.34, 0.5, mt) : 0, w = shake(t, 31) * q;
      return {
        x: -16 - 26 * b * k + w * 1.5, y: -8 - 12 * b * k, turn: -0.17 - 0.24 * b * k + w * 0.01, size: 1 + 0.05 * b, shoulders: 4 - 8 * b, wince: [1.05, 0], open: [0, 1.1 + 0.25 * b], slant: [0, -0.7], iris: 0.42 - 0.2 * b, stare: 1, brow: [[-8, 0.55], [18 + 16 * b, -0.9]], lead: [0.2 + 0.5 * Math.cos(t * 9) * q, 0.1 + 0.5 * Math.sin(t * 9) * q, 1],
        mouth: { w: 36 + 9 * b, l: 20 * b + 4, r: -7, top: -4, open: 26 + 24 * b + w * 2, grit: 0, skew: -0.7, tooth: 13, low: 8, tongue: 0, lip: 7 }, blep: 0.5 + 0.6 * b,
        hand: [194 + w * 2, -112 - 40 * b * k], wrist: 0.3 + 0.1 * b, fingers: { curl: [0.12, 0, 0.16, 0.05], spread: 1.35, thumb: -1.15, tuck: 0.4, lean: 0.1 }, elbow: [242, 6], held: 0, tuck: 0, pen: [230 + mt * 300, -230 - 260 * mt + 520 * mt * mt, 1 + mt * 14],
        hair: 0.8 + 1.5 * b * k, owl: 1, dig: 1, fan: 1, drum: 0, sweat: 0.7 * b,
      };
    },
    /* somebody has to take it, and it is not going to be her */
    dread: (mt, t) => ({
      x: 2, y: -16, turn: 0.05 + shake(t, 34) * 0.006, size: 0.98, shoulders: -16, lead: [0.02, 0.45, 0.75], open: [1.3, 1.32], sq: [0, 0], slant: [-0.6, -0.6], iris: 0.36, stare: 1, brow: [[24, -0.85], [26, -0.9]], mouth: { w: 17, l: 9, r: 9, top: 0, open: 4, tooth: 0, skew: 0, lip: 7 },
      held: 0, tuck: 1, page: 0, clutch: 1, shield: 1, grab: [[-48 + shake(t, 38) * 1.4, -30, -1.5], [52 + shake(t, 38) * 1.4, -34, 1.5]], hand: [62, -34], wrist: 0, elbow: [196, 30], hair: 0.6, owl: 1, drum: 0, sweat: 1,
    }),
    /* your stroke is across her face. She has a finger up to say something about it, and has never in her life been without words */
    crossed: (mt, t, s) => {
      const c = s.cross ? clamp(s.cross) : clamp(mt / 0.15), hit = mt < 0.15 ? 1 : 0, wait = smooth(0.2, 0.4, mt);
      return {
        x: hit ? lerp(-16, 22, c) : 12, y: hit ? lerp(-14, 14, c) : 4, turn: hit ? lerp(-0.16, 0.24, c) : 0.13, size: 1, shoulders: -8, open: [1.18, 1.22], sq: [0.05, 0.05], slant: [0.1, -0.2], iris: 0.62, stare: 1, cross: hit ? 0 : 1, lead: hit ? [lerp(-1, 1, c), lerp(-1, 0.8, c), 1] : [0, 0.62, 1],
        brow: [[-7, 0.8], [25, -0.75]], mouth: { w: 15 + wait * 2, l: 3, r: 1, top: 3, open: hit ? 13 : 1, skew: 0, tooth: 0, low: 0, lip: 8 }, puff: wait,
        hand: [200, -60], wrist: 0.06, fingers: F.hand.point, elbow: [230, 24], held: 0, tuck: 1, hair: hit ? 0.8 : 0.12, owl: 1, dig: 1, fan: hit, drum: 0,
      };
    },
    /* chin down, lights out, all teeth */
    windup: (mt, t) => {
      const k = smooth(0, 0.8, mt);
      return {
        x: -14, y: 15, turn: 0.1, size: 1.07, open: [0.8, 0.86], sq: [0.42, 0.42], slant: [0.95, 0.95], iris: 0.44, stare: 1, brow: [[-9, 0.9], [-9, 0.9]], gloom: 1,
        mouth: { w: 46, l: -10, r: -15, top: 2, open: 21, grit: 1, skew: 0, tooth: 9, lip: 7 },
        hand: [206 + shake(t, 46) * 1.8 * k, -222 + shake(t, 41) * 1.8 * k], wrist: -1.02, held: 1, hair: 0.45, owl: 0.7, dig: 1, drum: 0, shoulders: -12,
      };
    },
    attack: (mt) => ({
      x: track(mt, [[0, -14], [0.24, 10], [0.33, -22, 1], [1, 0]]), y: track(mt, [[0, 14], [0.24, -20], [0.33, 30, 1], [1, 4]]), size: track(mt, [[0, 1.06], [0.24, 1], [0.33, 1.2, 1], [1, 1.02]]), turn: track(mt, [[0, 0.1], [0.24, 0.2], [0.33, -0.1, 1], [1, 0.05]]),
      open: [1.2, 1.24], slant: [0.8, 0.8], iris: 0.5, stare: 1, brow: [[2, 0.8], [2, 0.8]], gloom: track(mt, [[0.2, 1], [0.34, 0]]), hair: 0.8, owl: 1, dig: 1, drum: 0, shoulders: track(mt, [[0, -10], [0.24, -18], [0.33, 6, 1], [1, -4]]),
      mouth: { w: 40, l: 2, r: 0, top: -6, open: track(mt, [[0, 24], [0.24, 36], [0.33, 56, 1], [1, 26]]), tooth: 11, low: 7, tongue: 1, lip: 7 },
      hand: track(mt, [[0, [206, -222]], [0.24, [224, -262]], [0.33, [96, 6], 1], [0.72, [98, 12]], [1.05, [190, -170]]]), wrist: track(mt, [[0, -1.02], [0.24, -0.7], [0.33, -1.7, 1], [0.72, -1.66], [1.05, -1.1]]), elbow: track(mt, [[0.2, [240, -20]], [0.33, [226, -84], 1], [0.72, [226, -80]], [1.05, [240, -14]]]), held: 1, over: mt > 0.3 && mt < 0.85 ? 1 : 0,
    }),
    /* she has won, and beats the table */
    roar: (mt, t) => { const h = ha(mt); return {
      y: -14 - h * 8, turn: -0.17 + Math.sin(mt * 4.2) * 0.05, size: 1.05, open: [0, 0], sq: [1, 1], brow: [[7, -0.3], [9, -0.35]],
      mouth: { w: 42, l: -10, r: -14, top: 0, open: 34 + h * 24, tooth: 11, low: 0, tongue: 1, lip: 7 }, hand: [212, -136 - h * 8], wrist: 0.1 + Math.sin(mt * 9) * 0.16, fingers: { curl: [0.1, 0.02, 0.06, 0.14], spread: 0.9, thumb: -0.9, tuck: 0.3, lean: 0 }, held: 0, tuck: 1, hair: 0.5, owl: 0.8, drum: 0, slap: Math.sin(mt * 12.6) > -0.2 && mt % 2.1 < 1.5 ? 1 : 0, shoulders: -10 - h * 6, tear: smooth(1.4, 2, mt),
    }; },
    /* a death scene. She has rehearsed it, and opens one eye to see what the owl thinks */
    dying: (mt, t) => {
      const k = smooth(2.3, 4.2, mt), a = mt < 0.14 ? 0 : 1, peek = mt > 1.12 && mt < 1.85 ? 1 : 0;
      return {
        x: lerp(-14, -34, a) - 16 * k, y: lerp(-24, -6, a) + peek * -5, turn: lerp(0.05, -0.36, a) + peek * 0.12 - 0.1 * k + Math.sin(mt * 2.6) * 0.02 * a, open: a ? [peek * 0.9, 0] : [1.34, 1.34], sq: [0, 0], slant: [peek * -0.3, 0], iris: a ? 0.75 : 0.3, stare: 1, lead: [1, 0.5, peek], brow: peek ? [[27, -0.5], [6, -0.2]] : [[22, -0.85], [24, -0.85]], hair: 0.7 * (1 - a), shoulders: 5,
        mouth: { w: 24, l: 9, r: 9, top: 0, open: a ? (peek ? 5 : 30 + Math.sin(mt * 7) * 7) : 34, tooth: 7, tongue: 0.8, skew: peek * 0.6, lip: 7 },
        hand: [lerp(206, 58, a) - 30 * k, lerp(-150, -240, a) + 20 * k], wrist: lerp(0.1, -1.42, a), fingers: a ? { curl: [0.04, 0.1, 0.17, 0.24], spread: 0.3, thumb: -0.6, tuck: 0.35, lean: 0.05 } : F.hand.open, elbow: [lerp(240, 206, a), lerp(-10, -168, a)], held: 0, tuck: 1, tear: a * (1 - peek), owl: 1, drum: 0, sink: 250 * k * k, score: mt > 0.26 ? 1 : 0,
      };
    },
  };
  /* what is loaded on the page and not struck yet. A glance, then the smile stays where it was and stops meaning anything, then the toga turns out to be a bedsheet after all */
  function nervous(p, k, t, s, m) {
    if (m === 'idle' && !s.calm && k < 0.3) { const n = Math.floor(t / 3.6); p = F.mix(p, { x: F.hash(n * 7) * 5, y: F.hash(n * 19) * 3, turn: p.turn + F.hash(n * 11) * 0.035, shoulders: F.hash(n * 13) * 3, hand: [p.hand[0] + F.hash(n * 5) * 6, p.hand[1] + F.hash(n * 3) * 9], wrist: p.wrist + F.hash(n * 23) * 0.07 }, 1); }      // nobody sits still: every few seconds the weight goes somewhere else, and stays there
    if (k < 0.02 || !/^(idle|smug|think)/.test(m)) return p;
    const every = lerp(2.3, 1.25, k), look = t % every < every * lerp(0.26, 0.6, k) ? smooth(0.05, 0.25, k) : 0, stiff = smooth(0.36, 0.62, k), away = smooth(0.7, 1, k), hold = k > 0.7 ? 1 : 0, shy = shake(t, 30) * away;
    let q = F.mix(p, { lead: [0.02, 0.95, look] }, look);
    if (stiff > 0) q = F.mix(q, { turn: 0.02, open: [0.95, 0.98], sq: [0.1, 0.12], slant: [-0.2, -0.24], iris: 0.62, brow: [[8, -0.35], [12, -0.5]], mouth: { w: 38, l: -7, r: -11, top: 3, open: 12, grit: 1, skew: 0, tongue: 0, tooth: 9 }, shoulders: -7, bead: 1, drum: 0, owl: 0.4 }, stiff);
    if (hold) q = F.mix(q, { x: -9 + shy, y: lerp(-4, -17, away), size: lerp(1, 0.94, away), turn: -0.05, open: [1.2, 1.24], sq: [0, 0], iris: 0.5, brow: [[18, -0.7], [20, -0.75]], shoulders: lerp(-8, -20, away), held: 0, tuck: 1, page: 0, clutch: 1, sheet: lerp(0.12, 1, away), grab: [[-62 + shy, lerp(-62, -134, away), 0.06], [62 + shy, lerp(-60, -131, away), -0.08]], hand: [70, -100], wrist: 0, elbow: [196, 30], hair: 0.3 * away, owl: 0.4 + 0.6 * away, dig: 0 }, 1);
    return q;
  }
  const KID_PARTS = {
    head: [0.05, 24, 0.56, 0.14], eyes: [0, 48, 0.9, 0], brow: [0.015, 40, 0.6, 0.1], mouth: [0.04, 36, 0.66, 0.06], hand: [0.03, 23, 0.62, 0.16], wrist: [0.065, 24, 0.5, 0.12], finger: [0.075, 34, 0.75, 0], body: [0.095, 19, 0.6, 0.12], flag: [0.035, 46, 1, 0], cut: [0, 400, 1, 0], slow: [0.03, 15, 0.85, 0],
  };
  const KID_OF = { open: 'eyes', sq: 'eyes', slant: 'eyes', iris: 'eyes', wince: 'eyes', lead: 'eyes', cross: 'eyes', stare: 'cut', brow: 'brow', mouth: 'mouth', puff: 'mouth', blep: 'mouth', hand: 'hand', elbow: 'hand', wrist: 'wrist', fingers: 'finger', held: 'flag', tuck: 'flag', back: 'flag', over: 'cut', pen: 'cut', page: 'flag', fan: 'finger', dig: 'finger', drum: 'cut', slap: 'cut', clutch: 'flag', grab: 'hand', sheet: 'hand', shield: 'hand', shoulders: 'body', hair: 'slow', gloom: 'slow', owl: 'slow', sweat: 'slow', bead: 'slow', tear: 'slow', sink: 'cut', blow: 'finger', score: 'hand' };
  const SHOT = { lag: 0, fast: 2.6, soft: 1.25, wind: 0, blink: 0 }, FETCH = { via: [[{ hand: [150, -190], wrist: -0.5, fingers: F.hand.claw, held: 0, tuck: 1 }, 0.17]] };
  const KID_CUES = {
    '>hurt': SHOT, '>rattled': { lag: 0.3, fast: 1.5, wind: 0, blink: 0 }, '>dread': { lag: 0.5, fast: 1.35, wind: 0.6, blink: 0 }, '>crossed': { lag: 0, fast: 2.4, soft: 1.1, wind: 0, blink: 0 }, '>windup': { fast: 0.55, wind: 1.3 }, '>attack': { hard: 0.07, blink: 0 }, '>dying': { lag: 0.6, fast: 0.95, soft: 0.95, wind: 0.8, blink: 0 },
    'smug>idle': FETCH, 'think>idle': FETCH, 'rattled>idle': FETCH, 'dread>idle': FETCH, 'crossed>idle': FETCH, 'roar>idle': FETCH,
    'hurt>idle': { via: [[{ hand: [226, 34], wrist: -0.6, elbow: [258, 60], fingers: F.hand.claw, held: 0, pen: [226, 40, 0] }, 0.2]] },          // the pencil has gone for ever. There are more under the desk
    'hurt>rattled': { via: [[{ hand: [226, 34], wrist: -0.6, elbow: [258, 60], fingers: F.hand.claw }, 0.12]] },
    '>smug': { via: [[{ hand: [158, -196], wrist: -0.6, fingers: F.hand.claw, tuck: 1, held: 0 }, 0.13]] }, '>idle.stare': { fast: 0.5, wind: 0.4, blink: 0 }, 'idle.stare>idle': { fast: 0.8 }, '>idle.brows': { fast: 1.6, wind: 0, blink: 0 },
  };
  /* from any kind of idling: her fist takes the pencil to her hair, and only there lets go of it */
  for (const m of Object.keys(KID)) if (/^idle/.test(m)) for (const to of ['smug', 'think']) KID_CUES[m + '>' + to] = { via: [[{ hand: [156, -190], wrist: -0.7, held: 1, tuck: 0 }, 0.13]] };
  const KID_LOOSE = { x: [(p) => p.x, 14, 0.3], y: [(p) => p.y + p.shoulders * 0.3, 15, 0.3], turn: [(p) => p.turn, 13, 0.3], top: [(p) => p.y, 21, 0.34], topTurn: [(p) => p.turn, 18, 0.32], ear: [(p) => p.x * 0.02 + p.turn, 11, 0.14], cloth: [(p) => p.shoulders, 12, 0.32], charm: [(p) => (p.hand[0] + p.hand[1]) * 0.012 + p.wrist, 12, 0.13], cheek: [(p) => p.y, 26, 0.3] };

  /* pulls of a nearly dry brush, as one shape: 'x,y,w x,y,w ..|how many hairs'. A hair needs a sixth of its points, and there are many of them in every frame */
  const thin = (every) => (q) => { const n = q.length >> 2, o = []; for (let h = 0; h < 2; h++) for (let i = 0; i < n; i++) if (i % every === 0 || i === n - 1) { const k = (h * n + i) * 2; o.push(q[k], q[k + 1]); } return new Float32Array(o); };
  const lean = (q, every = 3) => new BT.Ink.Shape(() => q.v.map((one) => one.map(thin(every))));      // the same for a comb that is alive: a straight tooth needs no points along its sides
  const pulls = (list, w) => lean(merge(...list.map((s) => { const [p, n] = s.split('|'); return bristles(p, { n: +n, w }); })), 6);
  function buildZoe() {
    seed(100); Z = { sprites: [], pose: actor({ poses: KID, parts: KID_PARTS, of: KID_OF, cues: KID_CUES, arcs: { hand: 0.42 }, loose: KID_LOOSE, nerves: nervous, act: idler([['idle.stare', 3], ['idle.brows', 0.95], ['idle.twirl', 1.5], ['idle.owl', 2.1], ['idle.puff', 1.25], ['idle.tap', 1.9]], 3.1, 6) }), look: F.gaze(240), held: { t: -9, lift: 0 } };
    // a storm cloud that happens to be hair. Zeus gets the same outline in white
    Z.hair = blot('-92,100! -112,116 -138,104 -140,80 -126,66! -150,74 -176,58 -180,26 -160,8! -182,8 -202,-14 -196,-44 -172,-54! -192,-66 -200,-92 -184,-116 -160,-118! -170,-140 -160,-166 -132,-172 -116,-162! -118,-186 -92,-206 -62,-202 -52,-190! -40,-214 -6,-224 24,-214 32,-196! 50,-216 88,-212 106,-190 104,-172! 128,-186 158,-174 168,-146 156,-126! 178,-126 196,-106 192,-76 172,-64! 198,-56 208,-22 194,6 172,10! 188,28 182,60 160,72 142,66! 156,84 146,110 124,118 104,104! 40,130 -40,130', { rough: 1, step: 6 });
    Z.shine = all(['-140,18,1 -157,38,8 -140,57,1', '-162,-42,1 -178,-20,9 -156,0,1', '-154,-108,1 -174,-90,8 -166,-68,1'], brush);       // a storm cloud is lit from one side, one crescent a lump
    Z.dry = pulls(['-112,-50,2 -140,-82,9 -138,-122,8 -116,-148,3|4', '-106,34,2 -128,8,7 -146,-22,7 -142,-54,3|3', '-104,92,2 -120,74,7 -122,48,5|3', '-104,-158,3 -66,-186,9 -26,-186,7 0,-170,3|4', '112,-44,2 146,-68,9 150,-108,8 132,-144,3|4', '120,-4,2 156,-10,7 178,-34,3|3', '36,-168,3 66,-188,9 92,-178,5|3'], 2);      // and where the brush ran dry on the way round a lump
    // the ends that will not lie down: one stroke of the brush each, fat at the root, gone at the tip
    Z.stray = ['-176,-40,11 -206,-34,8 -222,-48,4.6 -218,-62,2 -209,-60,.3', '-164,-140,11 -194,-150,8 -206,-168,4.4 -198,-181,1.8 -190,-176,.3', '168,-128,11 198,-140,8 206,-158,4.4 196,-170,1.8 189,-163,.3', '-30,-208,10 -44,-232,7 -34,-246,3.6 -22,-242,1.4 -24,-234,.3', '62,-206,10 78,-230,7 94,-230,3.6 96,-219,1.4 88,-217,.3'].map((s) => brush(s, { rough: 0.3 }));
    Z.face = form('-78,-60 -82,-12 -77,26 -62,58 -34,86 -4,102 24,94 54,70 76,42 84,8 80,-30 68,-66 0,-100', { w: [1.2, 3.4], shade: 0.4 });
    Z.fringe = blot('-98,60! -88,40 -88,8 -80,-20 -72,-40 -56,-56! -60,-44 -52,-40 -36,-50 -22,-68! -26,-50 -10,-46 6,-58 14,-74! 18,-50 40,-50 50,-70! 54,-46 70,-44 78,-24! 90,-6 82,34 92,66! 118,40 116,-60 80,-120 0,-140 -90,-110 -118,-30', { rough: 0.8 });
    Z.cheek = blot('96,-70! 78,-30! 66,4! 77,27! 46,74! 24,112! 42,112! 70,86! 90,46! 98,-20!');
    Z.cheekFe = lean(merge(feather('90,-66 82,-30 72,2 82,30', { n: 22, len: [8, 24], w: 5.4, dir: Math.PI - 0.16, flat: 1 }), feather('78,36 60,66 34,98', { n: 15, len: [7, 18], w: 5, dir: Math.PI + 0.3, flat: 1 }))); Z.pen = merge(hatch('-76,-44! -60,-48! -64,4! -76,8!', { a: 0.5, s: 5.4, w: 1.8, fray: 4 }), hatch('-46,62! -28,70! -14,92! -30,84! -44,72!', { a: 0.5, s: 5, w: 1.9, fray: 5 }));      // her shadow side is combed into the light, and a few lines of pen on the other
    Z.flush = blot('92,-60! 60,-40 58,-10 40,14 48,34 38,58 24,80 4,108! 70,112 120,60 110,-40!', { rough: 1 });
    Z.gloom = blot('-120,-150! 120,-150! 120,32! 40,32! 26,24! 15,-6! 5,16 -2,20 -9,16! -18,-6! -29,24! -43,32! -120,32!');
    Z.nose = blot('8,2! 14,22 24,42 18,51 5,53! 11,44 5,26!', { rough: 0.4 }); Z.nostril = brush('-11,46,.8 -6,51,2.8 3,53,1.6 10,53,3 17,49,1');
    Z.perch = true; Z.leaf = form('0,0! 12,-12 32,-13 52,0! 32,11 12,10', { w: [1.4, 4], shade: 1.2, rough: 0.5 }); Z.leafSh = blot('1,1! 30,-1 53,0! 33,14 11,13', { rough: 0.4 }); Z.paw = hold(Z.sprites); Z.sprig = sprig(Z.sprites, Z, [PAPER, C.accent], INK);
    Z.bolt = form('4,-26! -16,4! -3,3! -10,28! 17,-7! 4,-6! 15,-26!', { w: [1.6, 2.6], rough: 0.4 });
    // body, scene space
    Z.back = blot('-120,-190 -146,-130 -150,-92 -124,-66 -90,-40! 110,-40! 140,-70 164,-104 160,-150 130,-190', { rough: 1 });          // what hangs down behind her stays with her shoulders
    Z.neck = blot('-58,-132! -66,-84! -46,-60! 58,-60! 82,-84! 74,-132!');
    Z.torso = form('-150,-20 -132,-62 -88,-82 -44,-90 6,-78 58,-92 108,-86 150,-64 170,-24 176,60! -160,60!', { w: [1.5, 3] });
    // one bedsheet. The folds run together where it is pinned
    Z.toga = form('-30,-100! -80,-92 -126,-78 -156,-52 -170,-8 -178,60! 86,60! 52,14 16,-34 -8,-76!', { w: [2, 6], shade: 0.9, rough: 1 });
    Z.togaSh = all(['-24,-92! -16,-46 14,2 62,60! 92,60! 52,6 14,-42 -10,-88!', '-84,-46! -58,-14 -26,18 6,60! 34,60! 0,14 -34,-20 -78,-52!', '-100,-44! -96,-8 -78,24 -62,60! -34,60! -58,20 -80,-12 -92,-46!', '-118,-54! -140,-20 -146,20 -148,60! -122,60! -124,18 -122,-18 -110,-48!'], blot, { rough: 1.2 });
    Z.tag = form('-25,-19! 24,-20! 25,19! -24,20!', { w: [1.8, 4], rough: 0.6 });       // and it still says what it really is
    Z.sink = merge(blot('-184,60! 178,60! 178,76! -184,76!'), lean(feather('-180,68 0,66 176,68', { n: 42, len: [26, 64], w: 11, dir: -Math.PI / 2 + 0.12, flat: 1 })));      // without the page one sees how far down she goes: into the dark. No wider than she is, she is not always in front of a room
    // the same sheet, pulled up to the nose. Its upper edge is y 0
    Z.sheet = form('-92,16! -78,3 -62,-4 -34,5 0,9 34,4 62,-4 78,3 94,16! 128,54 172,86 204,130 214,240! -214,240! -204,130 -170,86 -126,54', { w: [2.4, 6], shade: 1, rough: 1 });
    Z.sheetSh = all(['-62,8! -58,60 -84,120 -116,240! -78,240! -58,140 -46,70 -54,8!', '-40,10! -18,50 -14,110 -30,240! 2,240! 6,120 -2,54 -30,9!', '30,9! 18,54 30,120 32,240! 64,240! 52,120 34,56 40,10!', '56,8! 62,60 92,128 118,240! 150,240! 116,130 76,62 64,8!', '-88,24! -108,58 -146,92 -176,132! -196,150! -166,92 -124,58!', '92,24! 112,58 150,92 178,132! 198,150! 168,92 126,58!'], blot, { rough: 1.2 });
    Z.wood = form('-66,-6! 58,-6! 58,6! -66,6! -96,0!', { w: [2, 2.8], rough: 0.4 }); Z.rubber = form('62,-6.4! 72,-6.6 77,-3 77,3 72,6.6 62,6.4!', { w: [1.8, 2.6], rough: 0.3 }); Z.ferrule = blot('50,-7! 63,-7.6! 63,7.6! 50,7!', { rough: 0.3 }); Z.cone = form('-66,-6! -61,0! -66,6! -96,0!', { w: [0.4, 0.8], rough: 0.2 }); Z.lead = blot('-99,0! -82,-4.2! -82,4.2!'); Z.woodLn = merge(brush('-63,1.5,1 0,2,1.8 60,1.5,1', { rough: 0.2 }), brush('-66,-6,1.4 -61,0,1.8 -66,6,1.4', { rough: 0.2 }));
    Z.owl = buildOwl(400);
  }

  /* abs: how far it is turned already, so that what dangles from its end can hang straight down */
  function pencil(g, t, spark, abs, swing) {
    at(g, 77, 0, swing - abs, 0.82, () => { line(g, [[0, 0, 2.4], [0, 12, 1.6]], INK); g.translate(0, 34); Z.bolt.draw(g, tone.gold, INK); });
    Z.wood.draw(g, tone.gold, INK); Z.cone.inn.fill(g, tone.skin); Z.lead.fill(g, INK); Z.woodLn.fill(g, INK); Z.rubber.draw(g, tone.skin, INK); Z.ferrule.fill(g, INK); g.fillStyle = tone.skin; g.fillRect(55.5, -5.6, 2.4, 11.2);
    if (spark > 0.2) for (const e of [-1, 1]) { const Q = rnd(spun(t) * 3 + e), x = e * Q.range(58, 74), d = Q() < 0.5 ? -1 : 1; zap(g, x, d * 9, x + e * Q.range(6, 34), d * Q.range(40, 58) * spark, spun(t) + e * 7, 11, CHALK); }        // one from each end: the middle is in her fist
  }
  /* bands round a sleeve, the first ones already on the bend of the elbow */
  const sleeve = (gap, start, bow) => (g, s, N) => {
    const R = F.ruler(s, N), at = [], [x, y, w] = s[0], a = [-N[0][1], N[0][0]]; for (let k = 3; k > 0; k--) if (gap * k < w * 0.5) at.push([x - a[0] * gap * k, y - a[1] * gap * k, 2 * Math.sqrt(w * w / 4 - gap * gap * k * k), ...N[0]]); at.push([x, y, w, ...N[0]]);
    for (let d = gap; d < R.all; d += gap) at.push(R.at(d)); at.push(R.at(R.all));
    const P = (q, u) => { const h = q[2] * 0.56 * u, z = bow * (1 - u * u); g.lineTo(q[0] + q[3] * h - q[4] * z, q[1] + q[4] * h + q[3] * z); }; g.fillStyle = INK;
    for (let k = start; k + 1 < at.length; k += 2) { g.beginPath(); for (let u = -1; u < 1.01; u += 0.25) P(at[k], u); for (let u = 1; u > -1.01; u -= 0.25) P(at[k + 1], u); g.fill(); }
  };
  /* the black band a hand comes out of */
  const cuff = (g, x, y, dir, w, h = 4) => at(g, x, y, dir, 1, () => { g.fillStyle = INK; g.beginPath(); g.moveTo(-w, -h); g.quadraticCurveTo(0, 5 - h, w, -h); g.lineTo(w * 1.06, 5); g.quadraticCurveTo(0, 11, -w * 1.06, 5); g.closePath(); g.fill(); });
  /* her hand on the page: where it is, and how far it has let go. lift 0 it holds the paper, 0.5 it hangs over it, 1 it is gone: down behind the desk, and
     from the middle on student() draws it, because then the page is in front of it. When she sinks it lets go as well */
  function resting(t, p, lift) {
    const c = rest(104, 34, -95), L = Math.max(lift, smooth(20, 90, p.sink)), go = clamp(1 - p.page), off = clamp(Math.max(smooth(0, 0.5, L), go * 1.5)), down = smooth(0.5, 1, lift), slap = p.slap * (1 - off), breath = Math.sin(t * 1.55), x = Math.max(c.x, Stage.view.side ? -300 : -164) - (24 * off - 16 * down) * (1 - go);
    return { x: lerp(x, p.grab[0][0] + 6, go), y: lerp(c.y + (Stage.view.side ? 2 : -2), p.grab[0][1] + 26, go) - 50 * off * (1 - go * 0.6) + 132 * down + Math.max(0, p.sink - 90) - Math.sin(off * Math.PI) * 14 * (1 - down) - slap * 15 - breath * off * 2, off: Math.max(off, slap * 0.5), turn: -0.16 * off - slap * 0.05, behind: lift > 0.5 || p.sink > 90 };
  }
  /* the arm belongs to the hand, and the hand is drawn later: how far had it let go a frame ago? */
  const letGo = (t, s) => { const dt = t - Z.held.t; return dt > 0 && dt < 0.12 ? Z.held.lift : s.lift || 0; };
  function handOnPage(g, t, p, q) {
    const busy = p.drum, tap = (i) => { const k = ((t * Math.max(1, busy)) % 2.7) * 3.6 - (3 - i) * 0.55; return busy > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    const dig = clamp(p.dig), fan = clamp(p.fan), wet = wash.k; Z.paw.draw(g, q.off > 0 || (wet > 0 && wet < 1) ? null : [q.x, q.y, q.turn * 99, dig, fan, wet, tap(0), tap(1), tap(2), tap(3)], [q.x - 110, q.y - 110, q.x + 120, q.y + 100], (g) => tint(g, 'skin', () => at(g, q.x, q.y, q.turn, REST, () => over(g, HERS, kid(), { off: q.off, dig, fan, drum: tap, long: Stage.view.side ? 0.94 : 1 }))));
  }
  const WRIST = [-43, -58], REST = 0.92;                               // the wrist of that hand, seen from the edge it lies on, and its size
  /* a sleeve with a forearm in it, from the elbow to where the hand comes out */
  const sleeved = (g, ex, ey, wx, wy, bend, start = 1) => tint(g, 'sleeve', () => tube(g, [[ex, ey, 62], [lerp(ex, wx, 0.5) + bend, lerp(ey, wy, 0.5), 54], [wx, wy, 40]], tone.sleeve, { w: [1.8, 6], round: 1, blunt: 0.25, inside: sleeve(13, start, 6) }));

  /* an open hand keeps its fingers in the picture */
  const zoe = (s, t) => { const p = Z.pose(s, t), c = Math.cos(p.wrist); return c > 0 ? F.shown(p, 'hand', 'elbow', (30 + 32 * clamp(1 - p.fingers.curl[3]) * (1 - clamp(p.held)) + 70 * Math.max(0, Math.sin(p.wrist))) * smooth(0, 0.5, c)) : p; };
  function student(g, t, s) {
    const p = zoe(s, t), calm = s.calm ? 0 : 1, lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, breath = Math.sin(t * 1.55), lag = p.lag; flood(g, t, s);
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, p.sink - 8 * blow);

    // ---- body. The arm on the page comes out from under the sheet
    const rest = resting(t, p, letGo(t, s)), wx = rest.x + WRIST[0] * REST, wy = rest.y + WRIST[1] * REST - p.sink, both = p.clutch > 0.85, on = !both;
    g.save(); g.translate(0, breath * -1.8 + p.shoulders); Z.back.fill(g, INK);
    tint(g, 'sleeve', () => {
      if (on) { const y = wy - p.shoulders, ex = wx - 32, ey = y - 88; if (ex < -214) tube(g, [[-108, -60, 58], [(ex - 108) / 2, (ey - 60) / 2 - 4, 62], [ex, ey, 60]], tone.sleeve, { w: [1.8, 5.5], inside: sleeve(14, 0, 8) }); tube(g, [[ex, ey, 60], [lerp(ex, wx, 0.5) - 7, lerp(ey, y, 0.5), 56], [wx, y - 1, 46]], tone.sleeve, { w: [1.8, 6], round: 1, blunt: 0.2, inside: sleeve(12, 0, 8) }); }
      else tube(g, [[-112, -46, 62], [-172, -22, 66], [-200, 34, 62]], tone.sleeve, { w: [1.8, 5.5], inside: sleeve(14, 1, 8) });
      const [ex, ey] = p.elbow, up = smooth(-20, -70, ey);           // an elbow in the air has an upper arm under it
      tube(g, [[130, -44, 62], [lerp(184, lerp(130, ex, 0.62) + 8, up), lerp(-26, lerp(-44, ey, 0.5) + 12, up), 66], [lerp(Math.max(150, ex + 4), ex, up), lerp(Math.max(ey, -20) + 28, ey - p.shoulders, up), 62]], tone.sleeve, { w: [1.8, 5.5], inside: sleeve(14, 0, 8) });
    });
    if (on) cuff(g, wx + 1, wy + 2 - p.shoulders, -0.62, 28, 14);
    Z.torso.black(g); Z.neck.fill(g, INK);
    const hang = (x, y, o) => { const d = clamp((y + 90) / 140); o[0] = x + Math.sin(t * 1.4 + y * 0.03 + x * 0.01) * 3 * d - lag.x * 0.25 * d; o[1] = y + lag.cloth * 0.5 * d; };
    tint(g, 'cloth', () => { Z.toga.draw(g, tone.cloth, INK, hang); Z.toga.within(g, () => { Z.togaSh.fill(g, INK, hang); if (tone.hem) { g.lineWidth = 6; g.strokeStyle = tone.hem; g.beginPath(); g.moveTo(-18, -84); g.quadraticCurveTo(4, -28, 74, 62); g.stroke(); } }, hang); });
    if (!both) tint(g, 'gold', () => at(g, -88 + lag.x * -0.1, -58 + lag.cloth * 0.3, -0.1 + lag.turn * 0.2, 1, () => { dot(g, 0, 0, 16.5, 16, INK); dot(g, 0, 0, 13, 12.6, tone.gold); g.scale(0.44, 0.44); g.translate(-1, 2); Z.bolt.black(g); }));      // what holds it up: somebody she knows has the same one
    if (!both) tint(g, 'cloth', () => label(g, 66 - lag.x * 0.1, -22 + lag.cloth * 0.4, 0.36 + Math.sin(t * 1.3) * 0.03 + lag.turn * 0.4, 0.84));
    g.restore();

    // ---- head
    const hx = -4 + p.x, hy = -198 + p.y - breath * 1.4 * (1 - p.stare) - s.beat * 3, size = 1.1 * p.size * (1 - blow * 0.05), hair = Math.max(p.hair, lit * 0.9), turn = p.turn * (1 - lit);
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size);
    const puffed = 1 + hair * 1.8, tick = Math.floor(t * 9) * calm, blown = (tuft) => (x, y, o) => {
      const r = Math.hypot(x, y + 40), d = clamp((r - 90) / 110), k = hair * d * (0.05 + tuft * Math.max(0, Math.sin(Math.atan2(y + 40, x) * 15 + tick))), a = lag.turn * d * 0.8;
      const X = x * 0.97 * (1 + k) + Math.sin(t * 0.9 * puffed + y * 0.018) * 3.4 * d + lag.x * d * 0.9, Y = y * (1 + k) + Math.cos(t * 0.75 * puffed + x * 0.02) * 2.6 * d + lag.y * d * 0.9; o[0] = X - Y * a; o[1] = Y + X * a;
    }, sw = blown(0.13);
    Z.stray.forEach((q, i) => { g.save(); g.rotate(Math.sin(t * 1.3 + i * 2) * 0.03 + lag.turn * 0.35); q.fill(g, INK, sw); g.restore(); });
    Z.hair.fill(g, INK, sw);
    const palm = both ? p.grab[1] : [p.hand[0] + 40 * Math.sin(p.wrist), p.hand[1] - 40 * Math.cos(p.wrist)], cr = Math.cos(turn) * size, sr = Math.sin(turn) * size, hid = Math.hypot(hx + 96 * cr - 88 * sr - palm[0], hy + 96 * sr + 88 * cr - palm[1]) < (both ? 42 : 56);
    tint(g, 'gold', () => { for (const d of hid ? [-1] : [-1, 1]) at(g, d * 98 - 2, 74, Math.sin(t * 1.7 + d) * 0.1 - turn - blow * d * 0.5 - lag.ear * 1.5, 0.74, () => { g.translate(0, 20); Z.bolt.draw(g, tone.gold, INK); }); });       // earrings. The one behind her hand is behind her hand: no corners of it look out
    const drop = Math.max(0, p.mouth.open + s.talk * 8 - 12) * 0.92, jaw = (x, y, o) => { const k = smooth(34, 100, y); o[0] = x * (1 - drop * 0.0016 * k) + Math.sign(x) * p.puff * 10 * Math.exp(-Math.pow((y - 52) / 24, 2)); o[1] = y + drop * k; };            // the chin follows the mouth
    tint(g, 'skin', () => { Z.face.draw(g, tone.skin, INK, jaw); if (tone.blush) Z.face.within(g, () => { Z.flush.fill(g, tone.blush, jaw); }, jaw); });
    Z.cheek.fill(g, INK, jaw); Z.face.within(g, () => { Z.cheekFe.fill(g, INK, jaw); Z.pen.fill(g, INK, jaw); for (const [x, y, r] of FRECKLES) dot(g, x, y, r, r, INK); const k = Math.max(p.gloom, lit); if (k > 0.02) at(g, 0, (k - 1) * 100 - 46, 0, 1, () => Z.gloom.fill(g, INK)); }, jaw);
    const see = Z.look(s, t, hx, hy), look = { x: lerp(see.x, p.lead[0], p.lead[2]) * (1 - lit), y: lerp(see.y, p.lead[1], p.lead[2]) * (1 - lit) }, shut = lit > 0 ? 0 : Math.max(F.blink(t, 4.3) * (1 - clamp(p.stare)) > 0.45 ? 1 : 0, p.blink > 0.45 ? 1 : 0, blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' && s.mood !== 'crossed' ? 1 : 0), glow = lit > 0.3 ? (s.glow || PAPER) : null, x2 = clamp(p.cross);
    for (const [i, x, y, flip] of [[0, -39, 6, 1], [1, 38, 8, -1]]) { const e = { x, y, flip, s: 1.12, open: lerp(p.open[i] * (1 - shut), 1.25, lit), sq: p.sq[i] * (1 - lit), ang: p.slant[i], tilt: 0.8, iris: p.iris * (1 - lit * 0.75), look: { x: lerp(look.x, flip * 1.35, x2), y: look.y }, wince: p.wince[i] * (1 - lit) }; F.eye(g, e, { glow, pale: tone.eye }); lids(g, e, INK); }
    const heavy = p.gloom > 0.5 || lit > 0.5 ? 8 : 0;            // the shadow of the fringe comes down to her brows and stops there: her face stays a face
    eyebrow(g, -40, 6 + heavy, p.brow[0], 0.5, 1, INK); eyebrow(g, 39, 7 + heavy, p.brow[1], 0.7, -1, INK, heavy ? null : tone.skin);
    Z.nose.fill(g, INK); Z.nostril.fill(g, INK); dot(g, -34 - p.puff * 4, 55 - Math.max(0, -p.mouth.l) * 0.5 + drop * 0.1, 2.6, 2.6, INK);
    const m = { ...p.mouth }; m.open += s.talk * 15 * Math.abs(Math.sin(t * 12)) + lit * 10;
    g.save(); g.translate(1, 72); F.mouth(g, m, { ink: INK, teeth: tone.eye, tongue: tone.blush || PAPER }, { n: 6, fang: 4 }); gaps(g, m, 6, INK); smirk(g, m, p.puff); if (p.blep > 0.1) blep(g, t, m, p.blep); g.restore();
    if (p.tear > 0.1) for (const i of [0, 1]) { const u = (t * 0.6 + i * 0.5) % 1; F.drop(g, -52 - u * 8, 20 + u * 66, 6 * p.tear * Math.min(1, u * 4, (1 - u) * 7), Math.PI / 2, PAPER, INK); }
    if (p.bead > 0.1) bead(g, t, p.bead);
    const lifted = p.blow, rise = p.brow.map((b) => clamp((b[0] - 9) * 1.7, 0, 30)), fw = lifted > 0.02 || rise[0] + rise[1] > 0.5 ? (x, y, o) => { sw(x, y, o); if (lifted > 0.02 && y > -76 && Math.abs(x) < 78) o[1] -= lifted * (y + 78) * (0.75 + 0.25 * Math.sin(t * 34 + x * 0.09)); o[1] -= lerp(rise[0], rise[1], smooth(-46, 46, x)) * (1 - smooth(-30, 30, y)); } : sw;        // it makes room for a brow that goes up
    g.save(); g.translate(0, -9); Z.fringe.fill(g, INK, fw); g.restore(); tint(g, 'cloth', () => { const w = blown(0); Z.shine.fill(g, tone.shine, w); Z.dry.fill(g, tone.strand, w); });
    if (p.tuck > 0.9 && p.held < 0.5) at(g, KNOT[0], KNOT[1], KNOT[2] + lag.turn * 0.5 + stuck(p) * 0.3, 0.9, () => inHair(g, t, 1));
    tint(g, 'gold', () => laurel(g, t, Z, 2 + hair * 4 + lag.x * 0.15, -98 - hair * 10 + Math.min(4, lag.top * 0.9), -0.1 + hair * 0.1 + lag.topTurn * 0.7, tone.gold));
    sweat(g, t, p.sweat, PAPER, INK, 92, -44);
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-39, 6, 29], [38, 8, 28]], mouth: [1, 72 + m.top, Math.max(26, m.w)], chin: [0, 104 + drop], brow: [-6, -46, 62], top: [0, -80, 64, 56] });
    g.restore();

    // ---- the owl, the arms, and whatever she holds up in front of herself
    const c = Math.cos(turn) * size, d = Math.sin(turn) * size, nx = hx + NEST[0] * c - NEST[1] * d, ny = hy + NEST[0] * d + NEST[1] * c + lag.y * 0.6, up = clamp(p.shield, 0, 1.2), sat = clamp(p.score, 0, 1.1);
    const perch = () => bird(g, t, s, lerp(nx, 2, up), lerp(ny, -34, up) - Math.sin(clamp(up) * Math.PI) * 60, lerp(1.15 * size / 1.1, 2.35, up), turn * 0.5 * (1 - up) + lag.turn * 0.4, Math.max(p.owl, lit), p.mood === 'idle.owl' && p.mt < 1.5 ? { x: 1, y: 0.8 } : null, p.cross);
    
    if (both) clutching(g, t, s, p, perch, up); else { if (sat < 0.02) perch(); if (rest.behind) handOnPage(g, t, p, { ...rest, y: rest.y - p.sink }); if (p.over < 0.5) penArm(g, t, s, p, breath); }
    if (sat > 0.02) judge(g, t, s, sat);
    g.restore(); Z.sink.fill(g, INK);
  }
  /* she is wearing a bedsheet, and nobody is to say so */
  const label = (g, x, y, turn, k) => at(g, x, y, turn, k, () => { Z.tag.draw(g, tone.tag, INK); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '17px Thick'; g.fillText('KING', 0, -7); g.fillText('SIZE', 1, 10); });
  /* the other end of it has gone into all that hair */
  const inHair = (g, t, k) => { if (k > 0) { g.beginPath(); g.rect(-120, -40, 120 + lerp(84, 11, k), 80); g.clip(); } tint(g, 'gold', () => pencil(g, t, 0, 0, 0)); };
  const NEST = [-150, -70], FRECKLES = [[-67, 27, 2.6], [-57, 34, 3.6], [-47, 30, 2.6], [-41, 38.5, 3.2], [-56, 45, 2.6]];
  /* one stroke, thin where the brush comes down, fat over the eye, and out to a point again. cut: the gap she shaves into it */
  function eyebrow(g, x, y, [up, ang], arch, f, color, cut) {
    const q = (a, b, w) => { const k = (a + 4) / 30; return [x + a * 1.1 * f, y + (b + k * ang * 15 - up - arch * 9 * (1 - k * k)) * 1.1, w * 1.19]; };
    line(g, [q(-37, -18, 0.6), q(-26, -26.5, 7), q(-6, -31, 11), q(12, -28.4, 10.4), q(25, -23.6, 5.6), q(34, -18.6, 0.7)], color); if (cut) line(g, [q(-19, -37, 2), q(-17, -29.6, 3.2), q(-15.4, -22.4, 2)], cut);
  }
  /* the lower lid, without which an eye is a hole, and the fold over the upper one. e: the numbers of the eye they belong to */
  function lids(g, e, ink) {
    const sq = clamp(e.sq || 0), open = clamp(e.open, 0, 1.35), ang = e.ang || 0, shut = lerp(8, -7, sq), top = lerp(shut, -17, open), bot = lerp(shut, 14, clamp(open * 1.6) * (1 - sq * 0.62)), O = 3 - (e.tilt || 0) * 7; if (e.wince > 0.5 || open <= 0.05) return;
    at(g, e.x, e.y, 0, e.s * e.flip, () => { line(g, [[-21, lerp(O, bot, 0.72), 0.9], [-3, bot + 1.6, 3.4], [16, bot - 0.5, 0.9]], ink); if (open < 1.05) line(g, [[-22, top - 5 - ang * 2, 0.9], [-9, top - 10 - ang * 2, 3.2], [5, top - 9 + ang * 5, 3], [15, top - 1 + ang * 9, 0.9]], ink); }, e.s);
  }
  /* F.mouth paints teeth in one piece. These are the gaps between n of them, and the line where they bite together. m: the numbers of the mouth they belong to */
  function gaps(g, m, n, ink, w = 3) {
    const W = m.w, open = Math.max(0, m.open), grit = clamp(m.grit || 0), h = lerp(m.tooth || 0, open, grit); if (open < 4 || h < 3) return;
    const sk = (m.skew || 0) * W * 0.6, cy = 2 * m.top - (m.l + m.r) / 2, low = (m.top + open - (m.l + m.r) * 0.125) / 0.75, T = (k) => { const v = 1 - k; return [v * v * -W + 2 * v * k * sk + k * k * W, v * v * m.l + 2 * v * k * cy + k * k * m.r]; };
    g.save(); g.beginPath(); g.moveTo(-W, m.l); g.quadraticCurveTo(sk, cy, W, m.r); g.bezierCurveTo(W * 0.95, lerp(m.r, low, 0.98), -W * 0.95, lerp(m.l, low, 0.98), -W, m.l); g.closePath(); g.clip();
    for (let i = 1; i < n; i++) { const [x, y] = T(i / n); line(g, [[x, y - 2, w * 0.6], [x + (i / n - 0.5) * -2, y + h + 1, w * 1.15]], ink); }
    if (grit < 0.5 && m.low > 10) for (let i = 1; i < n; i++) { const k = (i + 0.5) / (n + 1), y = lerp(m.l * (1 - k) + m.r * k, m.top + open, Math.pow(4 * k * (1 - k), 0.55)) + 4, x = -W + 2 * W * k; line(g, [[x, y + 6, w * 1.15], [x, y - m.low * 0.9, w * 0.7]], ink); }
    if (grit > 0.5) line(g, [0, 0.2, 0.5, 0.8, 1].map((k) => { const [x, y] = T(k); return [x, y + open * 0.5 * Math.pow(4 * k * (1 - k), 0.55), w * 1.1]; }), ink);
    g.restore();
  }
  /* it has only just gone in there, and is still shaking */
  const stuck = (p) => (p.mood === 'rattled' && p.mt > 0.6 && p.mt < 1.5 ? Math.exp((0.6 - p.mt) * 5) * Math.sin((p.mt - 0.6) * 46) : 0);
  /* one drop, all by itself, taking its time */
  function bead(g, t, k) { const u = (t * 0.42) % 1, y = u < 0.55 ? lerp(-34, -4, smooth(0, 0.3, u)) : lerp(-4, 74, Math.pow((u - 0.55) / 0.45, 2)); F.drop(g, -62 + smooth(-30, 60, y) * 12, y, 6.6 * k * Math.min(1, u * 7, (1 - u) * 9), Math.PI / 2 - 0.12, PAPER, INK); }
  /* what is left of a loud mouth */
  function blep(g, t, m, k) {
    const x = m.w * 0.2, y = m.top + m.open * 0.62, f = Math.sin(t * 8) * 5, q = [[x - 6, y, 22], [x + 4, y + 20 * k, 27], [x + 14 + f, y + 44 * k, 21]];
    tube(g, q, tone.blush || PAPER, { w: [2, 5], blunt: 1.3 }); line(g, [[x - 2, y + 4, 0.6], [x + 5, y + 22 * k, 3], [x + 11 + f * 0.8, y + 38 * k, 0.6]], INK);
  }
  /* six and a half. The swoon was good, the tears were a bit much */
  function judge(g, t, s, k) {
    const y = 52 - 84 * k, a = -0.06 + Math.sin(t * 3) * 0.03; at(g, 172, y - 62 - 42 * k, a, 0.6 + 0.4 * clamp(k), () => { line(g, [[0, 20, 6], [2, 74, 6]], INK); card(g, INK, 43, 33); card(g, PAPER, 38, 28); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '46px Thick'; g.fillText('6.5', 0, 3); });
    bird(g, t, s, 172, y, 1.6, 0, 0, { x: -0.7, y: -0.3 }, 0);
  }
  const bird = (g, t, s, x, y, size, rot, alarm, look, cross) => tint(g, 'gold', () => owl(g, t, Z.owl, x, y, size, { iris: tone.gold, ink: INK, pale: tone.cloth }, { rot, alarm, cross, look: look || { x: clamp((s.look.x - x) / 200, -1, 1), y: clamp((s.look.y - y) / 200, -1, 1) } }));
  const card = (g, c, x, y) => { g.fillStyle = c; g.beginPath(); g.moveTo(-x, -y + 2); g.lineTo(x - 2, -y); g.lineTo(x, y - 1); g.lineTo(-x + 1, y); g.fill(); };
  /* it goes over the page when she stabs at it, so both draw calls can own it */
  function penArm(g, t, s, p, breath) {
    /* She has the pencil the way he has his thunderbolt: her fist round it, the lead below the little finger, the forearm coming straight from the elbow. The pose says where the pencil is and how it is turned; the wrist goes where such a fist needs it */
    const v = Stage.view, hx = p.hand[0], hy = Math.min(p.hand[1], v.side && p.mood === 'attack' ? v.b - 29 : 999) - breath * 1.5, lie = p.wrist, held = clamp(p.held), mine = smooth(0.4, 0.95, held), grip = [hx + 37 * Math.sin(lie), hy - 37 * Math.cos(lie), lie], ea = Math.atan2(p.elbow[1] - grip[1], p.elbow[0] - grip[0]), x = lerp(hx, grip[0] + 58 * Math.cos(ea), mine), y = lerp(hy, grip[1] + 58 * Math.sin(ea), mine), up = lie + toward(0, ea - Math.PI / 2 - lie, mine), c = Math.cos(up), d = Math.sin(up), T = p.turn, k = 1.1 * p.size, tx = p.x - 4 + k * (KNOT[0] * Math.cos(T) - KNOT[1] * Math.sin(T)), ty = p.y - 198 + k * (KNOT[0] * Math.sin(T) + KNOT[1] * Math.cos(T)), tuck = clamp(p.tuck), spark = p.gloom * 0.9;
    sleeved(g, p.elbow[0], p.elbow[1], x - d * 13, y + c * 13, 10);
    const swing = p.lag.charm * 1.4 + Math.sin(t * 2.1) * 0.08, turning = p.mood === 'idle.twirl' && p.mt < 1.12 ? TAU * 2 * smooth(0.18, 1.12, p.mt) : 0, inside = held > 0.97 && !turning, twirl = held > 0.97 && turning;
    const loose = () => { const a = [lerp(p.pen[0], tx, tuck), lerp(p.pen[1], ty, tuck), toward(p.pen[2], KNOT[2] + T, tuck)], r = toward(a[2], grip[2], held) + turning; at(g, lerp(a[0], grip[0], held), lerp(a[1], grip[1], held), r, 1, () => (tuck > 0.5 && held < 0.6 ? inHair(g, t, (tuck - 0.5) * 2) : tint(g, 'gold', () => pencil(g, t, 0, r, held > 0.5 ? swing : r)))); };
    if (inside) { const f = lie + Math.PI / 2, a = ea - f; tint(g, 'skin', () => at(g, grip[0], grip[1], f, 0.96, () => F.hold.shaft(g, kid(), { r: 7, slim: 0.92, wrist: [Math.max(26, 66 * Math.cos(a)), 66 * Math.sin(a)] }, () => at(g, 0, 0, -Math.PI / 2, 1, () => tint(g, 'gold', () => pencil(g, t, spark, lie, swing)))))); }
    else tint(g, 'skin', () => at(g, x, y, up, 0.98, () => { if (p.back > 0.5) { g.scale(-1, 1); backhand(g, p.fingers, kid()); return; } raised(g, p.fingers, kid(), { dark: c > 0.4 }); if (twirl) at(g, 0, -56, lie + turning - up, 1, () => tint(g, 'gold', () => pencil(g, t, 0, lie + turning, swing))); }));       // while it goes round it goes round in front of her fingers, all of it
    cuff(g, x - d * 12, y + c * 12, up, 19);
    if (inside || twirl || (tuck > 0.9 && held < 0.5) || p.sink > 200) return; loose();
  }
  const toward = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; };
  const kid = () => { PALE.fill = tone.skin; PALE.nail = tone.nail; return PALE; };
  /* both hands up in front of her, and something between her and the world: the owl, or the bedsheet */
  function clutching(g, t, s, p, perch, up) {
    const [L, R] = p.grab, cloth = clamp(p.sheet) > 0.01 && up < 0.5;
    if (!cloth) perch();
    if (cloth) {
      perch(); const y = (L[1] + R[1]) / 2, w = (R[0] - L[0]) / 124, a = Math.atan2(R[1] - L[1], R[0] - L[0]);
      at(g, (L[0] + R[0]) / 2, y + 4, a, w, () => { const flow = (x, y, o) => { const k = clamp(y / 160); o[0] = x + Math.sin(t * 1.5 + y * 0.03 + x * 0.02) * 3 * k - p.lag.x * 0.4 * k; o[1] = y; }; tint(g, 'cloth', () => { Z.sheet.draw(g, tone.cloth, INK, flow); Z.sheet.within(g, () => Z.sheetSh.fill(g, INK, flow), flow); }); }, 1);
    } else { const s1 = up > 0.5 ? 1 : 0; sleeved(g, -190, 34, L[0] - 14 - 14 * s1, L[1] + 12, -10); sleeved(g, 190, 34, R[0] + 14 + 14 * s1, R[1] + 12, 10, 0); for (const [q, e] of [[L, -1], [R, 1]]) { tint(g, 'skin', () => tube(g, [[q[0] + 28 * e, q[1] + 11, 36], [q[0] + 10 * e, q[1] + 4, 48], [q[0] - 14 * e, q[1], 58]], tone.skin, { w: [1.6, 4.4], ink: INK })); cuff(g, q[0] + 26 * e, q[1] + 11, -1.2 * e, 19); } perch(); }        // between the sleeve and the fingers there is the back of a hand
    tint(g, 'skin', () => { at(g, L[0], L[1], L[2], 1, () => hook(g, HERS, kid(), -1)); at(g, R[0], R[1], R[2], 1, () => hook(g, HERS, kid(), 1)); });
  }
  /* creases that make the mouth a smirk, or keep it shut */
  function smirk(g, m, puff) {
    const W = m.w;
    if (puff > 0.3) { for (const d of [-1, 1]) line(g, [[d * (W + 5), -9 * puff, 0.5], [d * (W + 12), 2, 3.6 * puff], [d * (W + 6), 13 * puff, 0.5]], INK); return; }
    if (m.l < 4) line(g, [[-W - 5, m.l - 9, 0.5], [-W - 9, m.l, 3], [-W - 5, m.l + 9, 0.5]], INK);
    if (m.r < 4 && W + m.r < 34) line(g, [[W + 4, m.r - 10, 0.5], [W + 8, m.r - 1, 3.2], [W + 4, m.r + 8, 0.5]], INK);
    line(g, [[-W * 0.3, m.top + m.open + 10, 0.4], [2, m.top + m.open + 12.5, 2.6], [W * 0.34, m.top + m.open + 9, 0.4]], INK);
  }
  function studentHand(g, t, s) {
    const p = zoe(s, t); Z.held = { t, lift: s.lift || 0 }; if (p.clutch <= 0.85) { const q = resting(t, p, s.lift || 0); if (!q.behind) handOnPage(g, t, { ...p, dig: p.dig + s.hurt }, q); }
    if (p.over >= 0.5) penArm(g, t, s, p, 0);
  }
  /* during the change: the sky settles the argument */
  function morphBeat(g, t, p) {
    const k = (p - 0.265) / 0.1; if (k < 0 || k > 1.4) return;
    const w = k < 1 ? 1 : 1 - (k - 1) / 0.4; F.bolt(g, 60, -560, -6, -190, 5.5 * w, VOLT); if (w > 0.2) for (let i = 0; i < 4; i++) { const a = (i + 0.5 + 0.3 * F.hash(i * 7 + spun(t))) / 4 * TAU, r = 170 + 50 * F.hash(i * 3 + spun(t) * 5); zap(g, -6, -200, -6 + Math.cos(a) * r, -200 + Math.sin(a) * r * 0.8, spun(t) + i, 26 * w); }
  }

  /* ---- the colour of her subject, coming through. s.flood 0..1: ink and paper for the whole fight. Up to 0.3 only the sky outside turns red (see classroom). With the last blow everything gets its colour together, out of her face and over all there is:
     wash.k says how far that is. What it has reached is painted once more, in colour, on top: see tint() */
  const tone = {}, KEYS = ['sleeve', 'gold', 'cloth', 'skin'];
  function soak() { for (const k of KEYS) dye(k, wash.k >= 1); }
  function dye(key, on) {
    if (key === 'cloth') { tone.cloth = on ? C.pale : PAPER; tone.hem = on ? C.deep : null; tone.shine = on ? C.hot : PAPER; tone.strand = on ? C.hot : FAR; tone.tag = on ? C.accent : '#c9bfab'; } else if (key === 'skin') { tone.skin = on ? C.pale : PAPER; tone.eye = on ? C.pale : PAPER; tone.blush = on ? C.hot : null; tone.nail = on ? C.hot : INK; } else tone[key] = on ? { sleeve: C.deep, gold: C.accent }[key] : PAPER;
  }
  function flood(g, t, s) { if (g) wash.m = g.getTransform(); const f = s.flood === undefined ? wash.f : s.flood; if (t === wash.t && f === wash.f) return; wash.t = t; wash.f = f; wash.k = clamp((f - 0.36) / 0.6); soak(); }
  /* the edge of the wet ink, k of the way across the stage: a clip in the space the scene is drawn in */
  function front(g, k) { const m = g.getTransform(), z = 0.3 + 7.4 * k * (0.35 + 0.65 * k); g.setTransform(wash.m); g.translate(-4, -186); R.wet.clip(g, (x, y, o) => { o[0] = x * z; o[1] = y * z; }); g.setTransform(m); }
  function tint(g, key, paint) {
    paint(); const k = wash.k; if (k <= 0 || k >= 1) return;
    dye(key, true); g.save(); front(g, k); paint(); g.restore(); dye(key, false);
  }

  /* ================================================================ OLYMPUS
     The mountain at night, seen from where he sits: a pillar at his shoulder, storm in layers over it, and far out, on the last peak against what is left of the light, the temple. Five gouache colors, a few of them thinned into the dark, no gradients. Ink does all the shading.
     Round one is nearly all night. A strike far out shows for a moment that there are more mountains than one had thought, a near one turns all of it inside out. In round two Olympus burns: the light comes from behind everything, and the temple is in it */

  /* scalloped storm cloud with a flat streaming underside */
  function cloud(x0, x1, y, h, sd) {
    const Q = rnd(sd), a = [`${x0},${y}!`], n = Math.max(3, Math.round((x1 - x0) / (h * 0.9)));
    let x = x0;
    for (let i = 0; i < n; i++) {
      const w = (x1 - x0) / n * Q.range(0.75, 1.25), env = Math.sin(Math.PI * clamp((i + 0.7) / (n + 0.4))), top = y - h * env * Q.range(0.62, 1.05), nx = Math.min(x1, x + w);
      a.push(`${lerp(x, nx, 0.16)},${lerp(y, top, 0.72)}`, `${lerp(x, nx, 0.5)},${top}`, `${lerp(x, nx, 0.86)},${lerp(y, top, 0.74)}`);
      if (i < n - 1) a.push(`${nx},${lerp(y, top, 0.5)}!`);
      x = nx;
    }
    a.push(`${x1},${y}!`);
    for (let i = 1; i < 5; i++) a.push(`${lerp(x1, x0, i / 5)},${y + h * 0.25 * (i % 2 ? 1 : 0.25)}`);
    return a.join(' ');
  }
  function pillar(g, x, top, bot, w, broken) {                        // foreground column, one hard light
    const l = x - w / 2, r = x + w / 2, half = lerp(top, bot, 0.5);
    const s = form(broken ? `${l},${top + 34}! ${l + w * 0.16},${top + 10}! ${l + w * 0.3},${top + 26}! ${l + w * 0.5},${top - 6}! ${l + w * 0.7},${top + 20}! ${r},${top + 46}! ${r + 4},${bot}! ${l - 4},${bot}!` : `${l},${top}! ${r},${top}! ${r + 4},${bot}! ${l - 4},${bot}!`, { w: [2.5, 6], shade: 0, rough: 1 });
    s.draw(g, C.pale, C.ink);
    s.within(g, () => {
      for (let i = 0; i < 6; i++) { const u = (i + 0.4) / 6, xx = l + u * w, t = 3 + Math.pow(u, 1.3) * w * 0.17; brush(`${xx},${top - 10},${t} ${xx},${half},${t * 1.2} ${xx},${bot},${t}`, { rough: 0.7, step: 9 }).fill(g, C.ink); }
      blot(`${l + w * 0.66},${top - 20}! ${l + w * 0.58},${half} ${l + w * 0.68},${bot}! ${r + 9},${bot}! ${r + 9},${top - 20}!`, { rough: 1.5 }).fill(g, C.ink);
      blot(`${l + w * 0.8},${top - 20}! ${l + w * 0.84},${half} ${l + w * 0.8},${bot}! ${l + w * 0.9},${bot}! ${l + w * 0.93},${half} ${l + w * 0.9},${top - 20}!`, { rough: 1.5 }).fill(g, C.deep);
    });
  }
  function capital(g, x, y, w) {
    const part = (s) => form(s, { w: [2, 5] }).draw(g, C.pale, C.ink);
    part(`${x - w * 0.8},${y - 26}! ${x + w * 0.8},${y - 26}! ${x + w * 0.76},${y - 12}! ${x - w * 0.76},${y - 12}!`);
    part(`${x - w * 0.74},${y - 12}! ${x + w * 0.74},${y - 12}! ${x + w * 0.54},${y + 12} ${x},${y + 16} ${x - w * 0.54},${y + 12}`);
    for (const d of [-1, 1]) { const vx = x + d * w * 0.66, vy = y + 4, r = w * 0.24; part(`${vx - r},${vy} ${vx},${vy - r} ${vx + r},${vy} ${vx},${vy + r}`); brush(`${vx - d * r},${vy - r * 0.7},2 ${vx + d * r * 0.5},${vy - r * 0.5},4 ${vx + d * r * 0.4},${vy + r * 0.5},4 ${vx - d * r * 0.4},${vy + r * 0.3},3 ${vx},${vy - r * 0.15},1.6`, { rough: 0.5 }).fill(g, C.ink); }
    blot(`${x + w * 0.2},${y - 26}! ${x + w * 0.82},${y - 26}! ${x + w * 0.7},${y - 8}! ${x + w * 0.5},${y + 14}! ${x + w * 0.1},${y + 16}!`).fill(g, C.ink);
  }
  /* where the temple stands: [x, y, size]. On a narrow glass his arm is where it would be, so it stands on the other side */
  const SHRINE = () => (Stage.view.r > 330 ? [322, -222, 1] : [-258, -222, 0.74]);
  function temple(g, [x, y, k], color, floor) { at(g, x, y, 0, k, () => {
    blot('-46,8! -46,-2! -40,-2! -40,-6! 40,-6! 40,-2! 46,-2! 46,8!', { rough: 0.6 }).fill(g, color); g.fillStyle = color; for (let i = 0; i < 6; i++) g.fillRect(-36 + i * 13.2, -34, 6, 30);
    blot('-42,-42! 42,-42! 42,-33! -42,-33!', { rough: 0.6 }).fill(g, color); blot('-46,-43! 0,-64! 46,-43!', { rough: 0.6 }).fill(g, color); brush('-37,-46,1 0,-60,2.6 38,-46,1', { rough: 0.3 }).fill(g, floor);
  }); }
  /* mode 0 the night it happens, 1 the frame lightning strikes, 2 round two: it burns, and there is a black sun behind his head.
     low: the last of the light, over the mountains. mid: the far clouds, back: the far mountains, edge: light along the near ones */
  const SKIES = [{ low: '#0c5a63', mid: '#0a373f', back: '#0a2c33', edge: C.deep }, { low: C.pale, mid: C.accent, back: C.deep, edge: C.pale }, { low: C.accent, mid: '#6d170d', back: '#4a100b', edge: C.hot }];
  function paintSky(g, mode) {
    const K = SKIES[mode], ink = C.ink, T = SHRINE(), [tx, ty, tk] = T, right = tx > 0; seed(3000);
    g.fillStyle = K.low; g.fillRect(-500, -520, 1000, 1400);
    if (mode === 1) blot('-520,-150! -470,-236 -430,-250! -380,-200 -330,-262! -292,-284! -250,-226 -200,-246! -120,-190 120,-196 206,-252! 236,-262! 268,-216 300,-238! 372,-292! 392,-300! 440,-236 520,-250! 520,0! -520,0!', { rough: 1.4 }).fill(g, C.accent);       // mountains behind the mountains
    if (mode === 2) { blot('-520,-216 -380,-232 -240,-210 0,-226 220,-214 380,-236 520,-218! 520,0! -520,0!', { rough: 2 }).fill(g, C.hot); feather('-510,-220 -380,-230 -240,-212 0,-226 220,-216 380,-234 510,-218', { n: 84, len: [12, 46], w: 11, dir: -1.45, flat: 1 }).fill(g, C.hot); }
    // ---- two storeys of storm, combed down into the light
    blot('-520,-540! 520,-540! 520,-316 440,-302 380,-322 300,-300 236,-318 120,-296 0,-312 -120,-296 -226,-316 -300,-300 -380,-322 -440,-302 -520,-316!', { rough: 2.4 }).fill(g, K.mid); feather('510,-318 440,-304 380,-324 300,-302 236,-320 120,-298 0,-314 -120,-298 -226,-318 -300,-302 -380,-324 -440,-304 -510,-318', { n: 104, len: [14, 62], w: 11, dir: 1.86, flat: 1 }).fill(g, K.mid);
    blot('-520,-540! 520,-540! 520,-356 420,-340 340,-360 270,-338 180,-352 60,-336 -80,-350 -190,-336 -270,-354 -350,-338 -430,-358 -520,-342!', { rough: 2.4 }).fill(g, ink); feather('510,-358 420,-342 340,-362 270,-340 180,-354 60,-338 -80,-352 -190,-338 -270,-356 -350,-340 -430,-360 -510,-344', { n: 96, len: [12, 54], w: 11, dir: 1.86, flat: 1 }).fill(g, ink);
    // ---- far mountains, and the near one with the temple on it
    blot('-520,-120! -460,-214! -436,-222! -392,-170 -344,-236! -326,-246! -290,-196 -250,-222! -196,-160 0,-130 190,-168 232,-214! 250,-222! 286,-176 340,-224! 430,-204! 470,-238! 520,-190! 520,0! -520,0!', { rough: 1.6 }).fill(g, K.back);
    const near = right ? '170,0! 214,-92 250,-132! 268,-180 284,-218! 360,-218! 376,-182 398,-164! 420,-116 520,-60! 520,0!' : '-520,0! -520,-130! -360,-160 -306,-190! -292,-218! -224,-218! -208,-176 -180,-150! -150,-70 -90,0!'; blot(near, { rough: 2 }).fill(g, ink);
    blot(right ? '-520,0! -520,-150! -440,-128 -396,-172! -378,-180! -340,-120 -290,-150! -270,-156! -230,-96 -160,0!' : '170,0! 220,-110 262,-170! 280,-178! 320,-110 380,-150! 520,-70! 520,0!', { rough: 2 }).fill(g, ink);
    temple(g, [tx, ty, tk], ink, K.edge); const d = right ? 1 : 0.74, L = (a) => a.split(' ').map((q) => { const [x, y, w] = q.split(',').map(Number); return `${tx + x * d},${ty + y * d},${w}`; }).join(' ');
    for (const q of ['-34,10,1 -44,42,6 -62,74,3 -66,108,.6', '30,12,1 38,44,5 58,62,2 66,96,.6', '-4,16,.6 -14,46,4 -10,84,.6']) brush(L(q), { rough: 1.3 }).fill(g, mode === 1 ? C.accent : K.edge);
    if (mode === 2) {                                                // the black sun. Its rays go out into the fire
      g.save(); g.translate(0, -215); blot(F.star(23, 226, 330, 34, 1, 0.92), { rough: 2.4 }).fill(g, ink); g.restore();
    }
  }
  /* what is nearest to us, one hard light from behind him: two pillars, one of them no longer quite */
  function paintPillar(g, side) { seed(3700 + side); if (side < 0) { pillar(g, -372, -318, 70, 92, false); capital(g, -372, -328, 92); } else pillar(g, 372, -206, 70, 84, true); }
  function buildOlympus() {
    seed(3300); O = { sprites: [] };
    const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); O.sprites.push(s); return s; };
    O.clouds = [[-470, -236, -326, 70, 11, 0.05], [196, 520, -340, 80, 12, -0.05], [-230, 130, -336, 80, 13, 0.08]]       // and the lowest storey moves. Its underside is combed out as well
      .map((c) => ({ body: blot(cloud(...c), { rough: 1.6 }), fringe: lean(feather(`${c[1] - 6},${c[2] - 6} ${lerp(c[0], c[1], 0.5)},${c[2] - 2} ${c[0] + 6},${c[2] - 6}`, { n: 26, len: [14, 46], w: 12, dir: 1.9, flat: 1 })), v: c[5] }));
    O.far = [fork(4.4, [0, -84], [-12, -58], [-4, -54], [-18, -28], [-9, -25], [-20, 4]), fork(4.4, [0, -84], [10, -60], [2, -56], [14, -26], [6, -22], [12, 6])]; O.patch = blot(F.star(13, 74, 104, 12), { rough: 2 });
    O.tongue = ['-9,4! -14,-10 -8,-24 -10,-38! 0,-28 3,-46! 10,-26 8,-16 14,-22! 14,-6 9,4!', '-9,4! -13,-8 -12,-26! -4,-20 -3,-42! 6,-30 12,-34! 10,-18 14,-8 9,4!', '-9,4! -15,-14! -8,-16 -6,-34! 2,-24 8,-40! 11,-22 13,-6 9,4!'].map((q) => blot(q, { rough: 0.6 }));
    O.pillars = [-1, 1].map((d) => bake((g) => paintPillar(g, d), d < 0 ? [-452, -360, -286, 76] : [322, -222, 424, 76]));
    const lump = ['-90,40! -104,8 -84,-20 -58,-18! -50,-52 -10,-66 22,-46! 50,-56 84,-34 78,-6! 104,2 108,30 92,44! 0,60', '-80,44! -98,20 -88,-8 -62,-14! -64,-44 -30,-62 2,-50! 24,-64 66,-52 72,-20! 100,-18 112,16 92,42! 0,62'].map((s, i) => puff(s, 700 + i * 9));
    O.bank = lump.map((l) => [['#0b4a52', C.ink], ['#0c5a63', '#0a2c33']].map(([lit, cool]) => bake((g) => l.lump(g, lit, cool, C.ink, 1), [-118, -78, 124, 76])));
    // x, y, scale, which lump, row
    O.banks = [[-392, 26, 1.2, 0, 0], [-282, 42, 0.95, 1, 0], [404, 30, 1.2, 1, 0], [298, 46, 1, 0, 0], [-440, 72, 1.05, 1, 1], [-338, 80, 0.9, 0, 1], [232, 72, 0.86, 1, 1], [352, 82, 1.05, 0, 1], [460, 84, 0.9, 1, 1]];
    O.seam = blot('-520,72! -430,60 -330,76 -240,60 -120,74 0,64 120,72 230,62 330,78 430,64 520,74! 520,190! -520,190!', { rough: 2 });
    O.tear = blot(F.star(15, 70, 112, 44), { rough: 1 });
    O.bolts = ['-196,-376! -226,-300! -204,-298! -248,-212! -226,-212! -276,-120! -214,-226! -236,-228! -186,-314! -208,-318! -172,-376!', '300,-376! 268,-296! 292,-290! 246,-190! 270,-188! 228,-96! 296,-204! 272,-208! 320,-304! 296,-310! 330,-376!'].map((s) => blot(s));
    L.sky = Stage.crisp((g) => paintSky(g, 0)); L.flash = Stage.crisp((g) => paintSky(g, 1)); L.night = Stage.crisp((g) => paintSky(g, 2));
  }
  /* 1 on the frame it strikes, .4 as it dies. at most two strikes in half a second, none in calm mode */
  function flashAt(t, s) {
    if (s.calm) return 0;
    const k = t % lerp(5.2, 3.1, s.enraged);
    return k < 0.07 || (k > 0.36 && k < 0.44) ? 1 : k < 0.6 ? 0.4 : 0;
  }
  function world(g, t, s) {
    const f = flashAt(t, s), e = s.enraged, dark = e > 0.5, k = t % 5.2, v = Stage.view;
    if (L.night.dirty && (e > 0 || s.hp < 0.7)) L.night.paint();         // a picture nobody needs until phase two is painted in a quiet moment before it
    if (f === 1) lay(g, L.flash);
    else if (e <= 0) lay(g, L.sky);
    else if (e >= 1) lay(g, L.night);
    else {                                                            // night tears open from behind his head
      lay(g, L.sky); g.save(); g.translate(0, -200); O.tear.clip(g, (x, y, o) => { const k = e * e * 6.2; o[0] = x * k; o[1] = y * k; }); g.translate(0, 200); lay(g, L.night); g.restore();
    }
    if (e <= 0 && !s.calm && ((k > 2.7 && k < 2.78) || (k > 2.94 && k < 3.06))) {      // far out, behind the last mountains but one. Only that piece of the sky is lit, and there they are
      const i = (t / 5.2 | 0) % 2, x = (i ? 1 : -1) * (v.r > 330 ? [284, 300] : [254, 246])[i]; g.save(); g.translate(x, -262); O.patch.clip(g); g.translate(-x, 262); lay(g, L.flash); g.restore(); at(g, x, -250, 0, 1, () => O.far[i].fill(g, C.ink));
    }
    if (f > 0.02) { const b = (t / 3.7 | 0) % 2; O.bolts[b].fill(g, f > 0.5 ? C.pale : C.accent); if (dark) O.bolts[1 - b].fill(g, C.pale); }
    if (dark && f < 1) burning(g, t, s);
    for (const c of O.clouds) at(g, Math.sin(t * c.v * (1 + e) + c.v * 60) * 34, Math.sin(t * 0.3 + c.v * 90) * 4, 0, 1, () => { c.body.fill(g, C.ink); c.fringe.fill(g, C.ink); });
    rain(g, t, 40, dark ? C.ink : C.deep); if (dark) embers(g, t, 26); else rain(g, t + 9, 14, C.pale);
    g.fillStyle = C.ink; g.fillRect(-500, 0, 1000, v.b + 20); if (v.r > 290) for (const p of O.pillars) p.draw(g);
  }
  const lick = (x, y, o) => { o[0] = x * 1.3; o[1] = y * 1.16 + 1; };
  /* the temple, and who is going to tell them */
  function burning(g, t, s) {
    const [x, y, k] = SHRINE(), n = Math.floor(t * (s.calm ? 2 : 7)); for (let i = 0; i < 4; i++) at(g, x + [-32, -9, 14, 34][i] * k, y + [-40, -58, -54, -38][i] * k, 0, k * (0.9 + 0.35 * Math.abs(F.hash(i * 7 + n))), () => { const q = O.tongue[(n + i) % 3]; q.fill(g, C.ink, lick); q.fill(g, C.hot); g.scale(0.62, 0.62); q.fill(g, C.accent); });
  }
  /* what is left of it, on its way up */
  function embers(g, t, n) {
    const w = Math.min(420, Stage.view.r + 40); g.fillStyle = C.accent; g.beginPath();
    for (let i = 0; i < n; i++) { const u = (t * (0.16 + 0.1 * Math.abs(F.hash(i * 3))) + Math.abs(F.hash(i * 17))) % 1, x = F.hash(i * 71) * w + Math.sin(t * 2 + i) * 9 * u, y = -60 - u * 320, r = (2 + 2.6 * Math.abs(F.hash(i * 5))) * (1 - u * 0.7); g.moveTo(x, y - r * 1.5); g.lineTo(x + r, y); g.lineTo(x, y + r * 1.5); g.lineTo(x - r, y); }
    g.fill();
  }
  function rain(g, t, n, color) {
    const v = Stage.view, w = Math.min(420, v.r + 60);
    g.fillStyle = color; g.beginPath();
    for (let i = 0; i < n; i++) { const speed = 900 + 260 * F.hash(i * 13), l = 34 + 22 * F.hash(i * 5), y = ((t * speed + i * 137) % 620) - 430, x = F.hash(i * 71) * w - (y + 200) * 0.26; if (y > 0) continue; g.moveTo(x, y); g.lineTo(x + l * 0.26 + 1.7, y - l); g.lineTo(x + 1.3, y + 1); }
    g.fill();
  }
  const bank = (g, t, dark) => { for (const b of O.banks) at(g, b[0] + Math.sin(t * 0.23 + b[0]) * 14, b[1] + Math.sin(t * 0.6 + b[0]) * 5, 0, b[2], () => O.bank[b[3]][dark ? 0 : b[4]].draw(g)); O.seam.fill(g, C.ink); };

  /* ================================================================ ZEUS
     Head space: 0,0 is the bridge of his nose; the head hangs at scene 0,-206.
       head   x y turn size, shoulders       lids  top bot (0 open .. 1 shut) for each eye, slant (+ angry), wince 1 screws an eye shut, stare 1 does not blink
       pupil  share of the eye, lead [x, y, weight] looks elsewhere, cross 1 both at his own nose        brows  [up, slant (+ angry)] left and right
       mouth  see BT.Figure.mouth     tash   how far each moustache tip droops (- springs up), snarl lifts its middle off the teeth
       fist   where the bolt hand is, elbow, aim of the bolt (radians), bolt 0..1 length, fat, let 0..1 open hand, over 1 the arm passes in front, slam 1 the hand lies on the page's edge
       stow   1 the bolt is stuck in his hair, the way she does it with the pencil      limp the bolt wilts
       cup    1 the mug is in that fist, else it hangs from his moustache; held how near he brings it (its size)
       dig, fan, drum: the hand on the page     wild hair and beard blown about, spark crackle, rumble thunder in the beard, owl who lives there
       sweat, bead one single drop, laurel [x, y, turn], sink lowers the whole god, gap seconds since the gold tooth left, spill the mug tips */
  const SMOKE = '#0b4750';      // round two: his hair and his beard go out like a candle, and what is left of them belongs to the night. Brows, moustache and teeth do not
  const GOD = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, shoulders: 0, top: [0.06, 0.04], bot: [0, 0], slant: 0.1, pupil: [0.18, 0.2], wince: [0, 0], lead: [0, 0, 0], cross: 0, stare: 0, brow: [[0, 0], [0, 0]],
      mouth: { w: 70, l: 8, r: 5, top: -4, open: 40, skew: 0, tooth: 27, low: 14, grit: 0, tongue: 1, lip: 13 }, tash: [0, 0], snarl: 0,
      fist: [204, -252], elbow: [334, -66], aim: 1.62, bolt: 1, fat: 1, let: 0, over: 0, slam: 0, stow: 0, limp: 0, cup: 0, held: 1.45,
      dig: 0, fan: 0, drum: 1, wild: 0, spark: 0.4, rumble: 0, sweat: 0, bead: 0, laurel: [0, 0, 0], sink: 0, gap: -1, spill: 0,
    },
    /* he leans in, stops blinking, and the teeth come together. Everything else goes still */
    'idle.stare': { y: 30, turn: 0.12, size: 1.17, top: [0, 0], pupil: [0.09, 0.1], lead: [0, 0.42, 1], stare: 1, brow: [[-4, 0.06], [-4, 0.06]], mouth: { w: 82, l: -6, r: -9, open: 18, grit: 1, tongue: 0 }, snarl: 13, shoulders: 10, drum: 0, spark: 0.1 },
    /* up it goes, over it turns, and he does not even look */
    'idle.toss': (mt) => ({ fist: [204, mt < 0.2 ? -222 : mt < 0.36 ? -286 : mt < 1.02 ? -262 : mt < 1.14 ? -226 : -252], let: mt > 0.3 && mt < 1.0 ? 1 : 0, bolt: 1, lead: [0.55, -1, mt > 0.4 && mt < 0.95 ? 1 : 0], brow: mt > 1.02 ? [[6, 0], [16, -0.1]] : [[2, 0], [8, -0.06]], mouth: { l: 2, r: mt > 1.02 ? -14 : -2, open: 30 }, spark: 0.2, drum: 0 }),
    /* that was not the weather. That was breakfast */
    'idle.rumble': (mt) => ({ rumble: mt > 0.1 && mt < 1.15 ? 1 : 0, y: mt < 1.2 ? 8 : -2, lead: mt < 1.25 ? [0.1, 1, 1] : [0, 0.25, 1], top: [-0.05, -0.05], pupil: [0.12, 0.13], brow: mt < 1.25 ? [[14, -0.1], [18, -0.14]] : [[24, -0.24], [26, -0.26]], mouth: mt < 1.25 ? { w: 34, l: 8, r: 8, open: 7, tooth: 0, low: 0, tongue: 0 } : { w: 72, l: -8, r: -10, top: 0, open: 26, grit: 1, tongue: 0 }, tash: [10, 10], drum: 0, bead: mt > 1.25 ? 1 : 0 }),
    'idle.brows': (mt) => ({ brow: Math.sin(mt * 13) > 0 ? [[22, -0.14], [-6, 0.08]] : [[-6, 0.08], [24, -0.16]], lead: [0, 0.4, 0.8], mouth: { l: -4, r: -16, open: 30, grit: 1, tongue: 0 }, tash: Math.sin(mt * 13) > 0 ? [-20, 0] : [0, -24] }),
    'idle.snort': (mt) => { const h = ha(mt); return { y: -10 - h * 8, turn: -0.04 - h * 0.02, size: 1.02, top: [0.3, 0.26], bot: [0.24, 0.28], brow: [[4, 0], [8, -0.04]], mouth: { w: 74, l: -2, r: -8, open: 34 + h * 30 }, snarl: 6 + h * 8, tash: [-8 - h * 18, -10 - h * 18], shoulders: -h * 8 }; },
    /* clenched, gleaming, and one eyebrow has already told his friends */
    smug: (mt, t) => ({
      y: -8, turn: 0.075, size: 1.02, top: [0.36, 0.26], bot: [0.16, 0.2], slant: -0.04, brow: [[-3, 0], [19, -0.12]], tash: [-16, -26], pupil: [0.22, 0.24],
      mouth: { w: 82, l: -6, r: -20, top: 0, open: 34, grit: 1, tongue: 0 }, fist: [196, -236 + Math.sin(mt * 6) * 5], aim: 1.62 + Math.sin(mt * 6) * 0.07, shoulders: -4,
    }),
    /* scratches his head with a live thunderbolt */
    think: (mt, t) => ({
      x: -6, turn: -0.09, top: [0.02, 0.13], bot: [0, 0.16], brow: [[21, -0.12], [-3, 0.1]], tash: [Math.sin(mt * 5) * 12, -Math.sin(mt * 5) * 12], lead: mt % 2.8 < 1.9 ? [-0.45, -0.9, 0.85] : [0, 0.4, 0.8],
      mouth: { w: 40, l: 4, r: -2, top: 4, open: 5, skew: 0.8, tooth: 0, low: 0, tongue: 0, lip: 12 }, fist: [222 + Math.max(0, Math.sin(mt * 12)) * 11, -236 + Math.max(0, Math.sin(mt * 12)) * 6], elbow: [340, -50], aim: 3.5, bolt: 0.62, spark: 0.2, drum: 2,
    }),
    rattled: (mt, t) => { const calm = smooth(1.4, 2.2, mt), q = 1 - calm; return {
      y: -12 + calm * 8, turn: 0.05 + shake(t, 31) * 0.008 * q, size: 0.97, shoulders: -10 * q, top: [-0.05, -0.05], slant: -0.3, stare: q, pupil: [0.11 + calm * 0.04, 0.1 + calm * 0.04], brow: [[30, -0.34], [34, -0.36]], tash: [-46 * q, -52 * q],
      mouth: { w: 54 + calm * 14, l: 14 - calm * 18, r: 12 - calm * 18, top: 0, open: 26 + shake(t, 27) * 3 * q, grit: 1, tongue: 0 }, fist: [210 + shake(t, 37) * 4 * q, -238 + shake(t, 41) * 4 * q], aim: 1.62 + shake(t, 33) * 0.1 * q, bolt: 0.8, sweat: q, bead: calm, laurel: [4, -26 * q, 0.16], wild: 0.55 * q, spark: 0, dig: q, fan: q, drum: calm * 2,
    }; },
    /* the moustache goes up like a blind, and there is the mouth nobody has seen since the Bronze Age. The gold tooth leaves */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.45, 1.25, mt) * 0.6, q = mt > 0.35 ? smooth(0.35, 0.5, mt) : 0, w = shake(t, 33) * q;
      return {
        x: 10 + 22 * b * k + w * 1.6, y: -16 - 16 * b, turn: -0.12 - 0.14 * b * k, size: 0.98, shoulders: 8, top: [0, -0.05], slant: -0.3, wince: [1.05, 0], stare: 1, pupil: [0.12, 0.13 - 0.05 * b], brow: [[-12, 0.3], [30 + 22 * b, -0.42]], snarl: 26 + 22 * b, tash: [-70 - 90 * b * k + w * 4, -84 - 96 * b * k - w * 4], lead: [-0.3, 0.3, 0.6],
        mouth: { w: 66 + 16 * b, l: 30 * b, r: 22 * b, top: -20, open: 58 + 18 * b + w * 2, grit: 1, skew: -0.4, tongue: 0, lip: 13 }, fist: [238, -206], aim: 1.3, let: 0.3, sweat: 0.8, laurel: [-26 * b, -22 - 12 * b, -0.3 * b], wild: 0.8 + 0.5 * b, spark: 0, dig: 1, fan: 1, drum: 0, gap: b > 0.45 ? mt : -1,
      };
    },
    /* he is somebody's father */
    dread: (mt, t) => ({
      x: -4, y: 14, turn: 0.03 + shake(t, 36) * 0.006, size: 0.96, shoulders: -14, top: [-0.05, -0.05], slant: -0.34, stare: 1, pupil: [0.1, 0.1], brow: [[34, -0.4], [38, -0.42]], tash: [30, 34], mouth: { w: 30, l: 10, r: 10, top: 4, open: 8, tooth: 0, low: 0, tongue: 0 },
      fist: [152 + shake(t, 41) * 2, -86 + shake(t, 37) * 2], elbow: [344, 4], aim: 1.62, bolt: 0, stow: 1, cup: 1, held: 2.45, sweat: 1, laurel: [4, -22, 0.12], wild: 0.4, spark: 0, dig: 1, drum: 0,
    }),
    /* your stroke is across his face. Nobody has done that since his own father, and that one he put in a volcano */
    crossed: (mt, t, s) => {
      const c = s.cross ? clamp(s.cross) : clamp(mt / 0.15), hit = mt < 0.15 ? 1 : 0, sag = smooth(0.45, 1.15, mt);
      return {
        x: hit ? lerp(-26, 30, c) : 14, y: hit ? lerp(-18, 22, c) : 6, turn: hit ? lerp(-0.14, 0.2, c) : 0.09, size: 1, shoulders: 6, top: [-0.04, -0.04], bot: [0.02, 0.02], slant: 0, stare: 1, pupil: [0.2, 0.22], cross: hit ? 0 : 1, lead: hit ? [lerp(-1, 1, c), lerp(-1, 0.9, c), 1] : [0, 0.66, 1],
        brow: [[-14, 0.3], [36, -0.44]], tash: [hit ? -60 : -26, hit ? -80 : lerp(-34, 74, sag)], snarl: hit ? 24 : -4, mouth: { w: 34, l: 9, r: 5, top: 5, open: hit ? 34 : 2, tooth: 0, low: 0, tongue: 0, lip: 14 },
        fist: [212, -168], elbow: [334, -30], aim: 1.42, bolt: 0.82, spark: 0, laurel: [12, -8, 0.2], wild: hit ? 0.8 : 0.06, dig: 1, fan: hit, drum: 0, spill: smooth(0.3, 0.7, mt),
      };
    },
    /* the arm goes back and stays there, shaking. The bolt in it gets fatter */
    windup: (mt, t) => {
      const k = smooth(0, 0.9, mt);
      return {
        y: 16, x: -12 + shake(t, 34) * 1.4 * k, snarl: 9, turn: 0.075, size: 1.06, shoulders: -8, top: [0.18, 0.15], bot: [0.12, 0.12], slant: 0.34, stare: 1, pupil: [0.1, 0.11], brow: [[-9, 0.13], [-9, 0.13]], tash: [-12, -18],
        mouth: { w: 78, l: 0, r: -6, top: -2, open: 40, grit: 1, tongue: 0 }, fist: [214 + shake(t, 44) * 2.6 * k, -274 + shake(t, 39) * 2.6 * k], aim: 2.0, fat: 1.2 + 0.8 * k, spark: 1, wild: 0.5, dig: 1, drum: 0,
      };
    },
    /* reaches back, hangs there for three frames, then the whole arm comes over the top and the hand slams down on the page. The bolt leaves it at BOLT.leaves seconds */
    attack: (mt, t) => ({
      y: track(mt, [[0, 10], [0.24, -34], [0.33, -36], [0.39, 38, 1], [0.95, 26], [1.25, 0]]), x: track(mt, [[0, -10], [0.24, 14], [0.33, 16], [0.39, -26, 1], [0.95, -20], [1.25, 0]]), turn: track(mt, [[0, 0.06], [0.24, 0.17], [0.33, 0.18], [0.39, -0.12, 1], [0.95, -0.08], [1.25, 0]]), size: track(mt, [[0, 1.05], [0.24, 0.95], [0.33, 0.94], [0.39, 1.17, 1], [0.95, 1.1], [1.25, 1]]), shoulders: track(mt, [[0, -8], [0.33, -22], [0.39, 18, 1], [1.25, 0]]),
      top: [0, 0], slant: 0.3, stare: 1, pupil: [0.1, 0.1], brow: track(mt, [[0.1, [[-6, 0.16], [-6, 0.16]]], [0.24, [[10, 0.1], [12, 0.1]]], [0.39, [[-12, 0.2], [-12, 0.2]], 1]]), tash: track(mt, [[0, [-14, -18]], [0.3, [-46, -52]], [0.4, [24, 30], 1], [0.9, [0, 0]]]), snarl: track(mt, [[0.1, 4], [0.26, 24], [0.8, 26], [1.2, 0]]), wild: 0.9, dig: 1, drum: 0,
      mouth: { w: 74, l: 4, r: 2, top: -6, open: track(mt, [[0, 36], [0.24, 52], [0.39, 84, 1], [0.9, 62], [1.25, 40]]), tooth: 24, low: 15, tongue: 1, grit: 0 },
      fist: track(mt, [[0, [214, -274]], [0.24, [250, -330]], [0.33, [254, -334]], [0.375, [122, -40], 1], [0.9, [122, -30]], [1.25, [190, -210]]]), elbow: track(mt, [[0.24, [334, -110]], [0.375, [346, -196], 1], [0.9, [346, -190]], [1.25, [334, -70]]]),
      aim: track(mt, [[0, 2.0], [0.24, 2.5], [0.33, 2.55], [0.39, 1.9, 1], [0.9, 1.7]]), bolt: mt < BOLT.leaves ? 1 : 0, fat: 2.2, let: 0, over: mt > 0.32 && mt < 1.0 ? 1 : 0, slam: mt > 0.352 && mt < 0.94 ? 1 : 0, spark: mt < BOLT.leaves ? 1 : 0.1,
    }),
    /* a mouth like a cave. If you are out he can keep this up for a long time */
    roar: (mt, t) => { const long = smooth(1.5, 2.1, mt), h = ha(mt); return {
      y: -44 + shake(t, 43) * 2 * (1 - long) - h * 8 * long, x: shake(t, 51) * 3 * (1 - long), turn: Math.sin(mt * 3.1) * 0.05, size: 1.1, snarl: 30, top: [-0.05 + long * 0.4, -0.05 + long * 0.34], bot: [long * 0.26, long * 0.3], slant: 0.36 * (1 - long), stare: 1 - long, pupil: [0.07 + long * 0.1, 0.07 + long * 0.1], brow: [[2, 0.2 * (1 - long)], [2 + long * 8, 0.2 * (1 - long)]], tash: [-40 - h * 16 * long, -44 - h * 16 * long],
      mouth: { w: 78, l: 6 - long * 10, r: 6 - long * 14, top: -30 + long * 14, open: lerp(104 + Math.sin(t * 23) * 4, 56 + h * 40, long), tooth: 27, low: 18, tongue: 1.2 }, fist: [210, -284 - h * 8 * long], aim: 1.75, fat: 1.6, spark: 1, wild: 1 - long * 0.6, dig: 1, drum: 0, shoulders: -14 - h * 8 * long,
    }; },
    /* the bolt wilts in his hand. He looks at it. It has never done that before. Then he sets, like a sun with a grudge */
    dying: (mt, t) => {
      const wilt = smooth(0.2, 0.66, mt), k = smooth(0.95, 2.9, mt), shock = 1 - smooth(0.12, 0.3, mt), look = mt > 0.3 && mt < 1.25 ? 1 : 0;
      return {
        x: 6 * wilt, y: -14 * shock, turn: track(mt, [[0, -0.1], [0.14, -0.1], [0.5, 0.1], [0.95, 0.12], [2.6, 0.4]]), size: 0.98, top: [0.05 + 0.4 * k, 0.02 + 0.3 * k], slant: -0.36, stare: 1, pupil: [0.13, 0.13], brow: [[30 - 10 * wilt, -0.42], [38 - 8 * wilt, -0.46]], tash: [96 * wilt - 40 * shock, 108 * wilt - 40 * shock], lead: look ? [0.95, 0.05, 1] : [0, 0.3, wilt],
        mouth: { w: 34, l: 22, r: 18, top: 2, open: 22 + Math.sin(mt * 5) * 3, tooth: 9, low: 0, tongue: 0.6, grit: 0 }, fist: [204, lerp(-226, -128, wilt) + 70 * k], elbow: [334, -40], aim: 1.62 - 0.4 * k, bolt: 1 - 0.55 * wilt, limp: wilt, fat: 1, let: 0.5 * k, spark: 0, sweat: 0.4 * (1 - k), laurel: [-20 * k, 14 * wilt + 58 * k, 0.12 * wilt + 0.5 * k], sink: 215 * k * k, dig: 1, drum: 0, wild: shock * 0.6,
      };
    },
  };
  /* what is loaded and not struck yet. He glances at it, then the grin stops being one, then he would like his coffee back */
  function uneasy(p, k, t, s, m) {
    if (m === 'idle' && !s.calm && k < 0.3) { const n = Math.floor(t / 3.9); p = F.mix(p, { x: p.x + F.hash(n * 7) * 6, y: p.y + F.hash(n * 19) * 3, turn: p.turn + F.hash(n * 11) * 0.03, shoulders: p.shoulders + F.hash(n * 13) * 4, fist: [p.fist[0] + F.hash(n * 5) * 7, p.fist[1] + F.hash(n * 3) * 12], aim: p.aim + F.hash(n * 23) * 0.05 }, 1); }
    if (k < 0.02 || !/^(idle|smug|think)/.test(m)) return p;
    const every = lerp(2.5, 1.35, k), look = t % every < every * lerp(0.26, 0.6, k) ? smooth(0.05, 0.25, k) : 0, stiff = smooth(0.36, 0.62, k), away = smooth(0.7, 1, k), hold = k > 0.7 ? 1 : 0, j = shake(t, 34) * away;
    let q = F.mix(p, { lead: [0.02, 0.95, look] }, look);
    if (stiff > 0) q = F.mix(q, { turn: 0.02, top: [0, 0], bot: [0.02, 0.02], slant: -0.16, pupil: [0.13, 0.14], brow: [[15, -0.2], [20, -0.24]], mouth: { w: 74, l: -5, r: -9, top: 0, open: 25, grit: 1, skew: 0, tongue: 0, tooth: 27, low: 14, lip: 13 }, tash: [-6, -10], bead: 1, drum: 0, spark: 0.1, shoulders: -8 }, stiff);
    if (hold) q = F.mix(q, { x: 10 + j * 0.6, y: lerp(-6, -26, away), turn: 0.05, size: lerp(0.99, 0.92, away), top: [-0.05, -0.05], pupil: [0.1, 0.1], brow: [[26, -0.32], [30, -0.36]], shoulders: lerp(-10, -20, away), fist: [118 + j, lerp(-40, -50, away) + j * 0.7], elbow: [334, 24], aim: 1.62, bolt: 0, stow: 1, cup: 1, held: 1.55, spark: 0, dig: 1, tash: [4, 6] }, 1);
    return q;
  }
  const GOD_PARTS = {
    head: [0.055, 21, 0.55, 0.13], eyes: [0, 46, 0.9, 0], brow: [0.015, 34, 0.55, 0.12], mouth: [0.04, 32, 0.64, 0.06], hand: [0.03, 20, 0.6, 0.17], body: [0.1, 16, 0.6, 0.12], finger: [0.06, 30, 0.8, 0], flag: [0.04, 40, 1, 0], cut: [0, 400, 1, 0], slow: [0.03, 13, 0.8, 0], tash: [0.06, 23, 0.36, 0.1],
  };
  const GOD_OF = { shoulders: 'body', top: 'eyes', bot: 'eyes', slant: 'eyes', pupil: 'eyes', wince: 'cut', lead: 'eyes', cross: 'eyes', stare: 'cut', brow: 'brow', mouth: 'mouth', tash: 'tash', snarl: 'mouth', fist: 'hand', elbow: 'hand', aim: 'hand', bolt: 'flag', fat: 'slow', let: 'finger', over: 'cut', slam: 'cut', stow: 'flag', limp: 'cut', cup: 'hand', held: 'hand', dig: 'finger', fan: 'finger', drum: 'cut', wild: 'slow', spark: 'slow', rumble: 'cut', sweat: 'slow', bead: 'slow', laurel: 'head', sink: 'cut', gap: 'cut', spill: 'slow' };
  const GOD_CUES = {
    '>hurt': SHOT, '>rattled': { lag: 0.3, fast: 1.5, wind: 0, blink: 0 }, '>dread': { lag: 0.5, fast: 1.35, wind: 0.6, blink: 0 }, '>crossed': { lag: 0, fast: 2.3, soft: 1.1, wind: 0, blink: 0 }, '>windup': { fast: 0.6, wind: 1.6 }, '>attack': { hard: 0.05, blink: 0 }, '>roar': { lag: 0.7, fast: 1.25, wind: 1.5, blink: 0 }, '>dying': { lag: 0.4, fast: 1.1, soft: 1.1, wind: 0.6, blink: 0 },
    '>idle.stare': { fast: 0.45, wind: 0.3, blink: 0 }, 'idle.stare>idle': { fast: 0.8 }, '>idle.toss': { lag: 0, fast: 1.5, wind: 0, blink: 0 }, '>idle.brows': { lag: 0, fast: 1.5, wind: 0, blink: 0 }, '>idle.rumble': { fast: 0.9, blink: 0 },
  };
  const GOD_LOOSE = { x: [(p) => p.x, 11, 0.3], y: [(p) => p.y + p.shoulders * 0.3, 12, 0.3], turn: [(p) => p.turn, 11, 0.3], beardX: [(p) => p.x, 8, 0.26], beardY: [(p) => p.y, 9, 0.28], beardTurn: [(p) => p.turn, 8.5, 0.28], top: [(p) => p.y + p.laurel[1], 19, 0.32], topTurn: [(p) => p.turn, 16, 0.3], tip: [(p) => p.y + p.tash[0] * 0.4, 15, 0.2], cup: [(p) => p.x * 0.012 + p.turn + p.tash[0] * 0.004, 10, 0.12], cloth: [(p) => p.shoulders, 10, 0.3] };

  function buildZeus() {
    seed(5000); G = { pose: actor({ poses: GOD, parts: GOD_PARTS, of: GOD_OF, cues: GOD_CUES, arcs: { fist: 0.4 }, loose: GOD_LOOSE, nerves: uneasy, act: idler([['idle.stare', 3.3], ['idle.brows', 1.05], ['idle.toss', 1.35], ['idle.rumble', 2.4], ['idle.snort', 1.5]], 3.4, 6.4) }), look: F.gaze(300), sprites: [], rage: { t: -9, at: null } };
    const fine = { rough: 0.7 }, soft = { rough: 0.8 };
    G.mane = form('-96,40! -150,60 -190,40 -188,6! -226,8 -254,-26 -236,-60! -270,-74 -282,-120 -248,-146! -262,-180 -236,-214 -196,-204! -180,-240 -120,-250 -92,-220! -60,-256 10,-262 40,-224! 80,-256 140,-248 158,-208! 200,-222 244,-196 238,-154! 276,-146 290,-96 254,-72! 266,-34 236,4 200,0! 204,40 160,66 108,44! 0,60', { w: [3, 9], shade: 1, rough: 1.4, step: 6 });
    G.maneSh = all(['-96,70! -150,48 -170,16 -160,-14! -206,-14 -224,-44 -204,-74! -238,-92 -240,-126 -212,-146! -214,-180 -176,-196 -146,-180! -120,-150 -112,-110 -122,-40', '96,70! 150,52 176,18 166,-12! 214,-14 236,-44 218,-78! 252,-102 246,-140 214,-150! 214,-184 178,-200 142,-186! 122,-150 116,-90 122,-20'], blot, { rough: 1.4, step: 7 });
    G.maneLn = all(['-226,-22,.6 -240,-36,4 -238,-54,.6', '-252,-96,.6 -264,-124,5 -246,-138,.6', '-226,-170,.5 -220,-196,4 -198,-198,.6', '-86,-150,.6 -70,-200,6 -84,-236,1', '-40,-150,.6 -24,-200,6 -30,-250,1', '30,-150,.6 30,-200,6 44,-240,1', '86,-150,.6 80,-196,6 100,-236,1', '238,-26,.6 250,-46,4 246,-62,.6', '262,-90,.6 274,-116,5 256,-136,.6'], brush, { rough: 0.8, step: 7 });
    G.maneRim = all(['-132,30,.6 -150,-10,5 -140,-60,3 -160,-110,.6', '-176,-30,.6 -190,-60,4 -176,-96,.6', '-150,-130,.6 -170,-160,4 -150,-180,.6', '140,30,.6 154,-14,5 142,-60,3 160,-110,.6', '184,-34,.6 200,-64,4 184,-100,.6', '150,-134,.6 172,-162,4 160,-184,.6'], brush, { rough: 0.8, step: 7 });
    G.fore = form('-126,-60! -140,-126 -112,-198 -50,-226 50,-226 112,-198 140,-126 126,-62! 112,-84 100,-112! 92,-94 70,-100 62,-122! 44,-98 14,-104 6,-126! -12,-100 -44,-104 -52,-124! -66,-98 -92,-100 -100,-114! -108,-90', { w: [2.4, 7], shade: 1.5, rough: 1 });
    G.foreLn = all(['-112,-96,.5 -118,-130,5 -108,-164,1', '-76,-108,.5 -80,-134,6 -66,-166,1', '-26,-110,.5 -28,-134,6 -14,-166,1', '34,-108,.5 34,-134,6 26,-166,1', '82,-106,.5 90,-134,6 76,-166,1', '114,-96,.5 124,-126,5 112,-164,1'], brush, soft);
    G.face = form('-108,-84 -120,-34 -114,14 -98,52 -60,82 0,92 60,82 98,52 114,14 120,-34 108,-84 60,-116 0,-122 -60,-116', { w: [2.5, 5], rough: 0.8 });
    G.faceSh = blot('58,-130! 72,-60! 92,-8! 72,30! 86,58! 66,100! 150,90! 150,-130!');
    G.wrinkles = all(['-66,-88,.6 -34,-76,4.4 -8,-84,1.6', '10,-86,1.6 34,-80,4.4 62,-96,.6', '-48,-104,.5 -20,-96,3.4 0,-100,3 24,-98,3.4 46,-108,.5', '-6,-60,.5 -9,-42,4.6 -5,-24,1', '7,-62,.5 11,-44,5 8,-26,1'], brush, fine);
    G.sockets = merge(blot('-12,-20! -50,-34 -104,-50 -108,-16 -96,14 -66,30 -36,26 -14,8!', { rough: 1 }), blot('12,-20! 50,-38 104,-58 110,-18 98,16 66,32 36,26 14,8!', { rough: 1 }));
    G.browL = form('-4,4! -14,-26 -42,-48 -82,-58 -118,-76 -168,-122! -156,-92 -150,-84! -186,-90! -158,-64 -148,-60! -176,-50! -134,-36 -96,-28 -64,-18 -34,2 -18,16!', { w: [2, 7], shade: 1.5, rough: 1 });
    G.browR = form('4,2! 14,-32 44,-62 86,-76 122,-96 170,-146! 158,-112 154,-104! 190,-112! 162,-82 152,-78! 182,-70! 138,-54 98,-44 66,-32 36,-6 18,14!', { w: [2, 7], shade: 1.5, rough: 1 });
    // round two: the brows are lightning, the hair stands off him, and what is inside comes through the cracks
    G.boltL = form('-2,2! -24,-34! -70,-42! -58,-60! -118,-72! -104,-90! -196,-134! -128,-58! -142,-46! -86,-28! -98,-16! -42,-6! -18,20!', { w: [2.5, 7], shade: 1.5, rough: 0.6 }); G.boltR = form('2,0! 22,-38! 68,-52! 56,-70! 116,-88! 102,-106! 192,-158! 128,-72! 142,-60! 84,-38! 97,-26! 42,-12! 18,18!', { w: [2.5, 7], shade: 1.5, rough: 0.6 });
    G.boltHi = merge(blot('-8,4! -30,-24! -78,-34! -70,-46! -126,-62! -118,-74! -170,-112! -118,-66! -128,-56! -74,-38! -84,-28! -34,-16!', { rough: 0.4 }), blot('8,2! 28,-28! 76,-44! 68,-56! 124,-78! 116,-90! 166,-134! 116,-80! 126,-70! 72,-48! 82,-38! 32,-20!', { rough: 0.4 }));
    G.wildMane = form(spikes(17, 206, 330, 61), { w: [3, 10], shade: 1, rough: 1.4, step: 7 }); G.wildSh = all(spikeLines(17, 206, 330, 61), blot, { rough: 1.2, step: 8 });
    G.cracks = all(['-36,-104! -20,-86! -29,-78! -10,-58! -18,-80! -9,-88! -26,-106!', '44,-106! 40,-86! 49,-80! 33,-62! 38,-78! 29,-85! 33,-106!', '-104,-6! -84,14! -93,24! -66,56! -78,22! -69,12! -98,-16!'], blot);
    G.browLn = ['-26,-19,1 -60,-37,5.4 -104,-50,4 -142,-74,1', '28,-22,1 62,-48,5.4 104,-65,4 146,-98,1'].map((l) => brush(l));
    G.bags = all(['-98,22,.6 -78,40,4.6 -50,42,4 -30,30,.8', '-88,36,.4 -68,52,3 -46,52,.5', '96,24,.6 78,42,4.6 50,44,4 30,32,.8'], brush, { rough: 0.6 });
    G.nose = form('-13,2 -17,30 -28,46 -40,60 -38,76 -22,82 -10,78 0,86 12,78 24,82 40,76 42,60 30,46 18,30 13,2 0,-10', { w: [1.5, 5], shade: 0.6, rough: 0.7 });
    G.noseSh = blot('4,-14! 10,14 10,36 20,54 14,66 22,74 8,88! 60,90 60,30 20,-10!', { rough: 0.8 });
    G.noseHi = brush('-5,8,1 -8,32,6 -17,52,7 -22,60,1.6', { rough: 0.6 });
    G.nostril = merge(blot('-30,74! -24,66 -14,66 -10,76! -18,72', { rough: 0.4 }), brush('-40,58,.6 -30,54,3 -26,62,.8'));
    const tash = '-2,78! -34,74 -70,82 -108,100 -146,98 -174,80 -178,60 -160,46! -172,32 -198,42 -210,70 -198,104 -168,130 -124,140 -80,134 -44,118 -18,104 -2,92!';
    G.tash = [tash, mirror(tash).replace('160,46!', '162,40!').replace('198,42', '202,34').replace('210,70', '215,62')].map((s) => form(s, { w: [2.4, 8], shade: 1.4, rough: 1.1, step: 7 }));
    G.tashSh = ['-4,100! -40,100 -90,112 -130,118 -168,108 -186,84! -186,120 -140,150 -80,146 -20,128!', '4,92! 40,94 90,108 130,112 172,100 190,74! 200,120 140,150 80,146 20,128!'].map((s) => blot(s, { step: 7 }));
    G.tashLn = all(['-16,86,1 -54,88,5 -102,107,4 -144,111,1', '16,84,1 54,85,5 102,103,4 144,105,1'], brush);
    // beard: a cumulonimbus with a chin somewhere in it
    G.beard = form('-104,30! -138,40 -160,72 -152,100! -196,92 -232,120 -222,158! -262,158 -286,196 -262,226! -272,252 -240,276 -206,262! -186,288 -136,288 -116,262! -92,290 -44,292 -28,264! -4,286 50,288 66,258! 92,286 142,282 154,256! 184,284 236,272 240,236! 280,236 300,194 268,166! 276,128 240,96 204,104! 206,70 162,40 112,30! 0,90', { w: [3.4, 11], shade: 1.3, rough: 1.5, step: 7 });
    G.beardMid = blot('-90,130! -124,150 -156,176 -146,210! -190,200 -222,222 -210,250! -160,270 -60,280 0,262! 60,280 200,268 226,222! 236,190 200,166 164,190! 160,150 110,140 60,130! 0,140', { rough: 1.6, step: 7 });
    G.beardSh = all(['-100,20! -140,30 -176,60 -168,104 -150,116! -110,130 -70,150 0,160 70,150 112,130 150,116! 172,104 178,60 144,28 100,20! 100,0 0,40 -100,0', '-96,170! -112,196 -100,224 -128,246! -100,266 -60,254 -44,228! -20,262 30,258 48,226! 74,258 124,252 134,216! 166,240 206,226 210,190! 246,196 256,226 232,256! 160,300 40,296 -30,290 -120,288! -180,280 -210,250 -200,226! -160,226 -146,194 -156,160!', '-250,170! -222,172 -206,196 -218,226! -240,240 -262,236! -250,200'], blot, { rough: 1.6, step: 7 });
    // three lumps of weather in three moods: fair, struck by lightning, and phase two
    const lump = ['-52,20! -66,0 -54,-26 -32,-30! -20,-50 18,-52 34,-30! 58,-28 70,0 54,22! 0,40', '-60,18! -72,-8 -52,-34 -24,-32! -10,-54 32,-48 42,-22! 70,-16 72,14 50,28! 0,44', '-54,22! -70,2 -58,-26 -34,-30! -24,-52 16,-54 32,-32! 60,-28 70,2 52,24! 0,42'].map((s, i) => puff(s, 900 + i * 7));
    G.puffs = lump.map((l) => [[C.pale, C.deep, C.ink], [C.pale, C.accent, C.ink], [SMOKE, C.ink, C.ink]].map(([lit, cool, ink]) => { const s = F.sprite((g) => l.lump(g, lit, cool, ink, 1.15), [-84, -66, 86, 60]); G.sprites.push(s); return s; }));
    G.lumps = [[0, -102, 176, 1], [1, 104, 172, 1.04], [1, 0, 186, 1.02], [2, -158, 226, 1.06], [1, 164, 220, 1.08], [2, -58, 240, 1], [1, 56, 242, 1.05]];
    G.leaf = form('0,0! 12,-12 32,-13 52,0! 32,11 12,10', { w: [1.4, 4], shade: 1.2, rough: 0.5 }); G.leafSh = blot('1,1! 30,-1 53,0! 33,14 11,13', { rough: 0.4 });
    G.sprig = sprig(G.sprites, G, [C.accent], C.ink);
    // body, scene space
    G.torso = form('-150,-150! -220,-196 -300,-214 -384,-196 -446,-140 -480,-60 -500,60! 520,60! 500,-60 452,-150 390,-206 300,-218 220,-196 150,-150!', { w: [4, 9], rough: 1.6, step: 7 });
    G.torsoSh = all(['110,-170! 180,-150 214,-120 250,-108! 330,-110 420,-60 520,-20! 520,60! 100,60!', '-260,-130! -230,-90 -240,-40 -210,60! 0,60! 0,-160 -160,-160!', '452,-150! 420,-110 424,-50 400,60! 540,60! 520,-150!'], blot, { rough: 2, step: 7 });
    G.torsoLn = all(['300,-196,.6 340,-176,7 372,-128,5 376,-90,.8', '-400,-176,.6 -360,-190,5 -310,-190,.6'], brush, { rough: 1 });
    // upper arm, drawn from an elbow at 0,0
    G.arm = form('-252,-110 -202,-162 -120,-172 -44,-144 20,-80 46,-24 36,30 -14,46 -80,20 -148,-2 -220,-30 -258,-66', { w: [4, 10], shade: 1.2, rough: 1.4 });
    G.armSh = blot('-270,-50! -220,-68 -170,-60 -120,-28! -80,-40 -40,-32 -14,0! 0,-50 -10,-90 20,-100! 100,-60 80,100 -100,80 -270,20!', { rough: 1.6 });
    G.rimHand = brush('-104,-76,1 -64,-79,7.5 -18,-66,1');
    // a bedsheet, but make it eternal
    G.armFe = merge(feather('-250,-58 -218,-72 -168,-64 -120,-32', { n: 17, len: [10, 34], w: 9, dir: -1.1, flat: 1 }), feather('-100,-36 -78,-44 -40,-36 -16,-6', { n: 11, len: [8, 30], w: 9, dir: -1.3, flat: 1 }), feather('0,-50 -10,-86', { n: 7, len: [10, 30], w: 9, dir: -2.6, flat: 1 }));      // the dark side of it is combed into the light
    G.robe = form('-196,-206! -250,-222 -318,-222 -366,-206! -400,-150 -416,-70 -426,60! -120,60! -140,-60 -164,-140!', { w: [3, 8], rough: 1.4, step: 7 });
    G.robeSh = all(['-214,-210! -226,-140 -210,-60 -226,60! -100,60! -120,-160!', '-268,-222! -286,-140 -272,-60 -290,60! -262,60! -248,-60 -254,-140 -246,-222!', '-330,-218! -352,-130 -346,-40 -366,60! -326,60! -318,-40 -322,-130 -312,-220!', '-372,-196! -396,-110 -404,-20 -412,60! -386,60! -380,-30 -374,-110!'], blot, { rough: 1.4, step: 8 });
    G.brooch = form('-306,-206 -286,-222 -262,-210 -258,-186 -278,-170 -302,-180', { w: [2.4, 6] }); G.pin = blot('-276,-214! -296,-190! -284,-190! -290,-174! -266,-198! -278,-198!');
    // the one thing he did not get from her
    G.mug = F.sprite((g) => {
      g.lineCap = 'round'; for (const [w, c] of [[15, C.ink], [7, C.pale]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(22, -14); g.bezierCurveTo(50, -20, 52, 18, 22, 14); g.stroke(); }
      form('-30,-27! 26,-27! 24,26 18,31 -22,31 -28,26!', { w: [2.6, 6.5], shade: 0.9, rough: 0.5 }).draw(g, C.pale, C.ink); blot('12,-26! 27,-26! 25,26 18,32 11,32!', { rough: 0.5 }).fill(g, C.ink);
      dot(g, -2, -27, 30.5, 8, C.ink); dot(g, -2, -27.2, 27, 5.6, C.pale); dot(g, -2, -26.8, 21.5, 2.8, C.ink);
      g.fillStyle = C.hot; g.textAlign = 'center'; g.font = '21px Thick'; g.fillText('#1', -9, 4); g.font = '16px Thick'; g.fillText('DAD', -9, 22);
    }, [-38, -40, 58, 42], { still: true, zoom: 2.6 });              // baked for the day it has to be a shield
    G.sprites.push(G.mug);
    // what never bends, painted once: chest, upper arm, brooch, face and forelock, nose, brows. Round two has its own
    G.chest = print(G.sprites, (g) => { G.torso.draw(g, C.hot, C.ink); G.torso.within(g, () => G.torsoSh.fill(g, C.ink)); G.torsoLn.fill(g, C.ink); }, [-512, -230, 530, 72]);
    G.shoulder = print(G.sprites, (g) => { G.arm.draw(g, C.hot, C.ink); G.arm.within(g, () => { G.armSh.fill(g, C.ink); G.armFe.fill(g, C.ink); }); }, [-272, -186, 62, 62]); G.clasp = print(G.sprites, (g) => { G.brooch.draw(g, C.accent, C.ink); G.pin.fill(g, C.ink); }, [-316, -232, -248, -160]);
    const skin = (g) => { G.face.draw(g, C.hot, C.ink); G.face.within(g, () => G.faceSh.fill(g, C.ink)); G.wrinkles.fill(g, C.ink); }, fore = (g, cloth) => { G.fore.draw(g, cloth, C.ink); G.foreLn.fill(g, C.ink); }, NEAR = 1.12;
    G.mask = print(G.sprites, (g) => { skin(g); fore(g, C.pale); }, [-154, -240, 154, 102], NEAR); G.mask2 = print(G.sprites, (g) => { skin(g); G.cracks.fill(g, C.accent); }, [-134, -136, 134, 102], NEAR); G.fringe2 = print(G.sprites, (g) => fore(g, SMOKE), [-154, -240, 154, -50], NEAR);
    G.paw = hold(G.sprites); G.under = merge(G.sockets, G.bags);
    const beak = (hi) => print(G.sprites, (g) => { G.nose.draw(g, C.hot, C.ink); G.nose.within(g, () => G.noseSh.fill(g, C.ink)); G.noseHi.fill(g, hi); G.nostril.fill(g, C.ink); dot(g, -74, 62, 4, 4, C.ink); }, [-82, -18, 52, 96], NEAR); G.beak = [beak(C.pale), beak(C.accent)];       // and Zoe's mole
    G.brows = [[G.browL, G.boltL], [G.browR, G.boltR]].map((two, i) => two.map((form, dark) => print(G.sprites, (g) => { form.draw(g, dark ? C.accent : C.pale, C.ink); if (!dark) G.browLn[i].fill(g, C.ink); }, i ? [-12, -172, 208, 34] : [-212, -148, 12, 34], NEAR)));
  }

  /* hair that stands off somebody on all sides: n flames from left to right over the top */
  function flames(n, r0, r1, sd) { const Q = rnd(sd), list = []; for (let k = 0; k <= n; k++) list.push({ v: Math.PI * lerp(0.86, 2.14, k / n), rv: r0 * Q.range(0.92, 1.08), a: Math.PI * lerp(0.86, 2.14, (k + 0.62) / n), r: r1 * Q.range(0.8, 1.06) * (k % 2 ? 1 : 0.84) }); return list; }
  const polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r * 0.92];
  function spikes(n, r0, r1, sd) {
    const L = flames(n, r0, r1, sd), o = []; for (let k = 0; k < n; k++) { const f = L[k], q = L[k + 1], b = 0.4 * (q.v - f.v); for (const [a, r, hard] of [[f.v, f.rv, 1], [lerp(f.v, f.a, 0.35) + b * 0.1, lerp(f.rv, f.r, 0.55)], [f.a, f.r, 1], [lerp(f.a, q.v, 0.35) + b * 0.4, lerp(f.r, q.rv, 0.5)]]) { const [x, y] = polar(a, r); o.push(`${x.toFixed(1)},${y.toFixed(1)}${hard ? '!' : ''}`); } }
    return o.join(' ') + ' 170,96! 90,110 -90,110 -170,96!';
  }
  const spikeLines = (n, r0, r1, sd) => { const L = flames(n, r0, r1, sd); return L.slice(0, n).map((f, k) => { const q = L[k + 1], P = [[lerp(f.a, q.v, 0.15), lerp(f.r, q.rv, 0.24)], [lerp(f.a, q.v, 0.5), lerp(f.r, q.rv, 0.62)], [q.v, q.rv * 0.97], [q.v - 0.02, q.rv * 0.62], [lerp(f.a, q.v, 0.3), q.rv * 0.84]]; return P.map(([a, r]) => polar(a, r).map((z) => z.toFixed(1)).join(',') + '!').join(' '); }); };

  /* crackle, cut out of paper like the bolt it comes from: a few legs, each thinner than the one before */
  function zap(g, x0, y0, x1, y1, sd, w, c = VOLT) {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, dx = (x1 - x0) / L, dy = (y1 - y0) / L, n = L > 130 ? 5 : L > 55 ? 4 : 3, side = F.hash(sd * 7 + 1) > 0 ? 1 : -1, P = [];
    for (let i = 0; i <= n; i++) { const u = i / n + (i && i < n ? F.hash(sd + i * 13) * 0.07 : 0), a = i && i < n ? (i % 2 ? side : -side) * L * (0.12 + 0.05 * F.hash(sd * 3 + i)) : 0; P.push([x0 + dx * L * u - dy * a, y0 + dy * L * u + dx * a, w * 0.5 * Math.pow(1 - i / n, 0.8)]); }
    const path = (pad, k) => { g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(P[i][0] - dy * (P[i][2] * k + pad) + (i === n ? dx * pad * 2 : 0), P[i][1] + dx * (P[i][2] * k + pad) + (i === n ? dy * pad * 2 : 0)); for (let i = n; i >= 0; i--) g.lineTo(P[i][0] + dy * (P[i][2] * k + pad) + (i === n ? dx * pad * 2 : 0), P[i][1] - dx * (P[i][2] * k + pad) + (i === n ? dy * pad * 2 : 0)); g.closePath(); };
    path(2.4, 1); g.fillStyle = c.ink; g.fill(); path(0.5, 1); g.fillStyle = c.hot; g.fill(); if (w > 7) { path(0, 0.36); g.fillStyle = c.core; g.fill(); }
  }
  /* ink down the shadow side of a limb. Its edge is combed into the light, or clean: metal has no grain. flip: for a limb that is drawn mirrored, where the light comes from the other side */
  const dusk = (off, flip = 1, clean = false) => (g, s, N) => {
    const n = s.length, side = (i) => (N[i][0] * 0.7 * flip + N[i][1] * 0.7 > 0 ? 1 : -1), to = (i, k) => { const z = k * s[i][2] * side(i); g.lineTo(s[i][0] + N[i][0] * z, s[i][1] + N[i][1] * z); }; g.beginPath();
    for (let i = 0; i < n; i++) { to(i, off); const z = F.hash(i * 7 + 2); if (!clean && i % 2 && i < n - 1 && z > -0.5) to(i + 1, off - 0.05 - 0.09 * (z + 0.5)); }
    for (let i = n - 1; i >= 0; i--) to(i, 0.75); g.closePath(); g.fillStyle = C.ink; g.fill();
  };

  /* a bracelet: gold round a limb, with a raised edge at both ends */
  function band(g, pts, flip = 1) {
    const s = tube(g, pts, C.accent, { w: [4, 9], blunt: 0.02, ink: C.ink, shade: flip > 0 ? 0.75 : 2.39, inside: dusk(0.2, flip, true) }), n = s.length;
    for (const [i, j, k] of [[0, 1, 1], [n - 1, n - 2, -1]]) { const [x, y, w] = s[i], a = Math.atan2(s[j][1] - y, s[j][0] - x), c = Math.cos(a) * 4, d = Math.sin(a) * 4, nx = -Math.sin(a) * w * 0.53, ny = Math.cos(a) * w * 0.53; const e = k < 0 ? 0.35 : 0; line(g, [[x - nx - c * e, y - ny - d * e, k < 0 ? 9 : 5], [x - c * (0.8 + e), y - d * (0.8 + e), k < 0 ? 11 : 7], [x + nx - c * e, y + ny - d * e, k < 0 ? 9 : 5]], C.ink); line(g, [[x - nx * 0.8 + c * 3, y - ny * 0.8 + d * 3, 1], [x + c * 2.2, y + d * 2.2, 4.4], [x + nx * 0.8 + c * 3, y + ny * 0.8 + d * 3, 1]], C.ink); }
  }
  /* round two begins when he lets go of the page. When that was, on this clock; a picture out of the blue has it long behind it */
  function fury(t, s) { const r = G.rage, dt = t - r.t; if (dt === 0 && r.e === s.enraged) return; r.e = s.enraged; const live = dt > 0 && dt < 0.4; if (s.enraged <= 0.42) r.at = null; else if (r.at === null || !live) r.at = live ? t : t - 9; r.t = t; }
  const raging = (t) => (G.rage.at === null ? -1 : t - G.rage.at);
  const STAB = { off: 0.12, up: 0.2, down: 0.27, lands: 0.31 };         // seconds: the hand is off the page, is up and has a bolt in it, comes down, is through the paper

  /* s.hurt is the blow itself (it decays by itself); the hurt mood is how he takes it */
  function boss(g, t, s) {
    const p = G.pose(s, t); fury(t, s); const e = s.enraged, dark = e > 0.5, storm = Math.max(p.wild, e * 0.5), tick = spun(t), blow = s.hurt * s.hurt, flash = flashAt(t, s), jig = s.calm ? 0 : 1, lag = p.lag, still = 1 - clamp(p.stare), breath = Math.sin(t * 1.25) * (0.4 + 0.6 * still);
    g.save(); if (p.sink) g.translate(0, p.sink); if (blow) g.translate(noise1(t * 40, 6) * 12 * blow * jig, -9 * blow);

    // ---- body
    g.save(); g.translate(0, breath * -3.5 + p.shoulders);
    G.chest.draw(g);
    const hang = (x, y, o) => { const d = clamp((y + 210) / 200); o[0] = x + Math.sin(t * 1.4 + y * 0.025 + x * 0.01) * (6 + storm * 9) * d - lag.x * 0.3 * d; o[1] = y + lag.cloth * 0.5 * d; };
    G.robe.draw(g, C.pale, C.ink, hang); G.robe.within(g, () => G.robeSh.fill(g, C.ink, hang), hang); G.clasp.draw(g);
    g.restore();
    const h = reach(t, p, breath);
    if (p.slam < 0.5) upperArm(g, h);      // on the page the striking arm brings its own shoulder along

    // ---- head
    const hx = p.x + Math.sin(t * 0.8) * 3 * still + noise1(t * 34, 2) * blow * 9 * jig, hy = -206 - breath * 4 + p.y + e * 5, turn = -0.035 + Math.sin(t * 0.7) * 0.012 * still + p.turn + s.beat * 0.012 * Math.sin(t * 6), size = p.size * (1 + breath * 0.006 - blow * 0.05 + e * 0.035);
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size);
    const gust = 1 + storm * 1.6;
    const wm = (x, y, o) => { const r = Math.hypot(x, y), d = clamp((r - 110) / 150), k = storm * d * (0.05 + 0.07 * Math.sin(Math.atan2(y, x) * 13 + t * 9)), a = lag.turn * d * 0.8, X = x * (1 + k) + (Math.sin(t * 1.1 * gust + y * 0.022) * 7 + Math.sin(t * 2.3 * gust + x * 0.03) * 3) * d + lag.x * d, Y = y * (1 + k) + Math.cos(t * 0.95 * gust + x * 0.02) * 6 * d + lag.y * d; o[0] = X - Y * a; o[1] = Y + X * a; };
    g.fillStyle = C.ink; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(d * 176 + 76, 62); g.ellipse(d * 176, 62, 76, 72, 0, 0, TAU); } g.fill();        // nobody looks through between hair and beard, however he holds his head
    if (e > 0.4) { G.wildMane.draw(g, SMOKE, C.ink, wm); G.wildMane.within(g, () => { G.wildSh.fill(g, C.ink, wm); if (flash > 0.3) G.maneRim.fill(g, C.accent, wm); }, wm); }
    else { G.mane.draw(g, C.pale, C.ink, wm); G.mane.within(g, () => { G.maneSh.fill(g, C.ink, wm); if (flash > 0.3) G.maneRim.fill(g, C.accent, wm); }, wm); G.maneLn.fill(g, C.ink, wm); }
    if (p.stow > 0.05) { const k = clamp(p.stow), a = -0.86 + lag.turn * 0.6 + Math.sin(t * 2.1) * 0.02; F.bolt(g, 116, -30, 92 + Math.cos(a) * 246 * k, -4 + Math.sin(a) * 246 * k, 1.1, VOLT); }      // behind the ear, like a pencil
    if (dark) { G.mask2.draw(g); if (tick % 9 === 0) G.cracks.fill(g, C.pale); G.fringe2.draw(g); } else G.mask.draw(g);
    laurel(g, t, G, 2 + p.laurel[0] + lag.x * 0.2, -112 + p.laurel[1] - Math.max(0, p.brow[0][0]) * 0.5 + Math.min(5, lag.top * 0.8), 0.07 + p.laurel[2] + lag.topTurn * 0.6, C.accent);
    // eyes: tiny furious pupils
    G.under.fill(g, C.ink);
    const see = G.look(s, t, hx, hy), x2 = clamp(p.cross), blind = dark && x2 < 0.5, eye = (d) => ({ x: lerp(lerp(see.x, p.lead[0], p.lead[2]), d * 1.05, x2), y: lerp(see.y, p.lead[1], p.lead[2]) }), shut = Math.max(F.blink(t, 3.9) * still, p.blink, blow > 0.4 && s.mood !== 'hurt' && s.mood !== 'dying' && s.mood !== 'crossed' ? 0.7 : 0), paint = { fill: dark ? C.pale : C.accent, hi: C.pale, ink: C.ink, vein: C.hot };
    for (const [i, x, y, r, d] of [[0, -54, 0, 25, 1], [1, 55, -2, 28, -1]]) {
      if (p.wince[i] > 0.5) { F.eye(g, { x, y: y - 1, s: 1.5, flip: d, wince: p.wince[i], look: { x: 0, y: 0 } }, { ink: dark ? C.accent : C.pale }); continue; }
      F.ball(g, { x, y, r, look: eye(d), pupil: p.pupil[i], top: Math.max(p.top[i], shut), bot: Math.max(p.bot[i], shut * 0.4), ang: p.slant * d, blank: blind }, paint); g.lineWidth = 3.4; g.strokeStyle = C.ink; g.beginPath(); g.arc(x, y, r + 1.2, 0, TAU); g.stroke();      // the lids are cut off along a circle. The ring hides the seam
      if (Math.max(p.top[i], shut) + Math.max(p.bot[i], shut * 0.4) > 0.96) line(g, [[x - r * 0.94, y + r * 0.02, 1], [x, y + r * 0.42, 5.4], [x + r * 0.94, y + r * 0.02, 1]], C.hot);      // black lids on black sockets: shut eyes need a crease, or he has none
    }
    for (const [i, x, d] of [[0, -12, 1], [1, 12, -1]]) { const b = p.brow[i], up = b[0] + Math.sin(t * 1.7 + i) * 1.2 * still + s.talk * 3; at(g, x, 4 - up, b[1] * d, 1, () => { g.translate(-x, -4); G.brows[i][dark ? 1 : 0].draw(g); }); }
    if (blind && shut < 0.5) for (const d of [-1, 1]) if ((tick + d) % 6 < 2) { const v = Math.floor((tick + d) / 6); zap(g, d * 76, 8, d * (138 + 26 * F.hash(v * 3 + d)), 30 + 34 * F.hash(v * 5 + d), v * 7 + d, 14); }      // what is in there gets out at the corners
    G.beak[dark ? 1 : 0].draw(g);

    // ---- beard: fair weather, or in round two a live thunderhead
    const wb = (x, y, o) => { const d = clamp((Math.hypot(x, y - 60) - 40) / 190), a = lag.beardTurn * d * 0.8, X = x + ((Math.sin(t * 1.0 * gust + y * 0.02 + x * 0.006) * 8 + Math.sin(t * 2.1 * gust + x * 0.04) * 3.4) * (0.4 + 0.6 * still) + x * storm * 0.06 + lag.beardX) * d, Y = y + (Math.cos(t * 0.9 * gust + x * 0.017) * 6 + Math.sin(t * 2.4 * gust + x * 0.05) * 2.4) * d * (0.4 + 0.6 * still) + (p.mouth.open - 36) * 0.22 * d + lag.beardY * d; o[0] = X - (Y - 60) * a; o[1] = Y + X * a; };
    const boom = p.rumble > 0.5 && tick % 4 < 2, shock = flash > 0.3 || tick % 23 === 0 || boom;
    G.beard.draw(g, e > 0.4 ? SMOKE : C.pale, C.ink, wb); G.beard.within(g, () => { G.beardMid.fill(g, e > 0.4 ? C.ink : shock ? C.accent : C.deep, wb); G.beardSh.fill(g, C.ink, wb); }, wb);
    const q = [0, 0];
    G.lumps.forEach((l, i) => {
      wb(l[1], l[2], q); const k = (1 + Math.sin(t * 1.3 + l[1] * 0.03) * (0.025 + storm * 0.03)) * l[3], hot = flash > 0.3 || boom || (tick + (l[1] | 0)) % (dark ? 9 : 37) === 0; at(g, q[0], q[1], Math.sin(t * 0.8 + l[1]) * 0.05, k, () => G.puffs[l[0]][hot ? 1 : e > (i + 1) / 8 ? 2 : 0].draw(g));
    });
    const beats = dark ? 2.6 : 1.1, w = Math.floor(t * beats), Q = rnd(w + 5), loud = p.rumble > 0.5;
    if (loud || t * beats - w < (dark ? 0.42 : 0.2)) zap(g, Q.range(-170, -60), Q.range(146, 176), Q.range(-90, 30), Q.range(214, 246), loud ? tick : w * 3, dark || loud ? 17 : 13);
    if (loud || (t * 0.9) % 1 < (dark ? 0.4 : 0.14)) zap(g, Q.range(190, 226), Q.range(136, 156), Q.range(90, 160), Q.range(214, 242), loud ? tick + 9 : w * 3 + 9, dark || loud ? 16 : 12);

    // ---- mouth, then the moustache over it
    const m = { ...p.mouth }; m.open += Math.abs(Math.sin(t * 6)) * 4 * (m.grit < 0.5 ? 1 : 0.2) * still + s.talk * 20 * Math.abs(Math.sin(t * 11));
    g.save(); g.translate(0, 110); F.mouth(g, m, { ink: C.ink, throat: dark ? C.accent : C.ink, teeth: C.pale, tongue: C.hot }, { n: 7, gold: p.gap >= 0 ? -1 : 4, goldColor: C.accent }); gaps(g, m, 7, C.ink, 4.4);
    if (p.mood === 'smug' && p.mt % 1.9 < 0.42 && p.mt > 0.3) { const k = Math.sin((p.mt % 1.9) / 0.42 * Math.PI), y = (m.r + m.top) * 0.4 + 9; g.fillStyle = C.pale; for (const [a, b] of [[27, 4], [4, 27]]) { g.beginPath(); g.moveTo(31 - a * k, y); g.lineTo(31, y - b * k); g.lineTo(31 + a * k, y); g.lineTo(31, y + b * k); g.fill(); } }
    g.restore();
    const wt = (x, y, o) => { const d = clamp((Math.abs(x) - 30) / 160); o[0] = x + Math.sin(t * 1.6 + y * 0.03) * 3 * d; o[1] = y + (p.tash[x < 0 ? 0 : 1] - s.talk * 6 + lag.tip * (x < 0 ? 1.1 : 0.9)) * d * d - p.snarl * (1 - d) + Math.sin(t * 2.2 + x * 0.03) * 3.4 * d * still; };
    G.tash.forEach((f, i) => { f.draw(g, C.pale, C.ink, wt); f.within(g, () => G.tashSh[i].fill(g, C.deep, wt), wt); }); G.tashLn.fill(g, C.ink, wt);
    if (p.gap >= 0 && p.gap < 1) { const u = p.gap, x = 30 + 260 * u, y = 118 - 330 * u + 520 * u * u; at(g, x, y, u * 13, 1.5, () => { g.beginPath(); g.moveTo(-9, -11); g.lineTo(9, -11); g.quadraticCurveTo(9, 8, 5, 12); g.lineTo(1, 4); g.lineTo(-5, 12); g.quadraticCurveTo(-9, 4, -9, -11); g.closePath(); g.lineWidth = 5; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.accent; g.fill(); dot(g, -3, -5, 2, 3.4, C.pale); }); }
    wt(-188, 46, q); const tip = [hx + size * (q[0] * Math.cos(turn) - q[1] * Math.sin(turn)), hy + size * (q[0] * Math.sin(turn) + q[1] * Math.cos(turn))];
    sweat(g, t, p.sweat, C.pale, C.ink, 118, -70); if (p.bead > 0.1) { const u = (t * 0.42) % 1, y = u < 0.55 ? lerp(-52, -20, smooth(0, 0.3, u)) : lerp(-20, 78, Math.pow((u - 0.55) / 0.45, 2)); F.drop(g, 104 - smooth(-40, 70, y) * 6, y, 9 * p.bead * Math.min(1, u * 7, (1 - u) * 9), Math.PI / 2, C.pale, C.ink); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-54, 0, 32], [55, -2, 34]], mouth: [0, 106 + m.top, Math.max(48, m.w)], chin: [0, 172], brow: [0, -84, 92], top: [0, -92, 96, 54], k: 1.4 });
    g.restore();

    if (p.over < 0.5) { forearm(g, h); thunder(g, t, p, h, tick, dark, tip); }      // the arm comes round in front of the beard: a fist nobody can follow home is a third hand
    else if (raging(t) < STAB.lands) mug(g, t, tip[0] - 14, tip[1] + 33, -0.2 + lag.cup * 1.5, 1, 0, dark);
    g.restore();
    bank(g, t, dark);
  }
  /* where the bolt hand is this frame, and where its bolt points */
  function reach(t, p, breath) {
    const still = p.over ? 0 : 1 - clamp(p.stare), x = p.fist[0] + Math.sin(t * 0.83) * 3 * still, y = p.fist[1] + Math.sin(t * 1.1) * 5 * still - breath * 3.5;
    return { x, y, ex: p.elbow[0], ey: p.elbow[1], aim: p.aim + Math.sin(t * 0.7) * 0.02 * still };
  }
  function upperArm(g, h) { at(g, h.ex, h.ey, 0, 1, () => { G.shoulder.draw(g); }); }
  function forearm(g, h) {
    const { x, y, ex, ey } = h, P = (k, out, w) => [lerp(ex, x + 14, k) + out, lerp(ey, y + 26, k), w];
    tube(g, [P(0, 0, 102), P(0.36, 20, 124), P(0.72, 12, 96), P(1, 0, 74)], C.hot, { w: [4, 10], round: 1, ink: C.ink, inside: dusk(0.16) });
    band(g, [P(0.6, 15, 116), P(0.7, 12, 110), P(0.8, 9, 104)]);
  }
  /* his coffee. In round two there is weather in it */
  function mug(g, t, x, y, rot, size, spill, dark, held = false) {
    at(g, x, y, rot + spill * -0.95, size, () => {
      if (dark && size < 1.3) { const b = Math.floor(t * 2.2), k = t * 2.2 - b; if (k < 0.55) F.bolt(g, -2 + F.hash(b) * 9, -50, -3 + F.hash(b + 5) * 8, -18, 0.62, VOLT); at(g, -2, -62 + Math.sin(t * 2.3) * 2, 0, 0.46, () => G.puffs[1][k < 0.12 ? 1 : 0].draw(g)); }
      else if (spill < 0.1 && size < 1.05) for (const d of [-1, 1]) { const u = (t * 0.45 + (d > 0 ? 0.5 : 0)) % 1, k = Math.sin(u * Math.PI); line(g, [[d * 7 - 2, -34 - u * 8, 0.4], [d * 7 + 5 * Math.sin(t * 2 + d), -44 - u * 12, 5 * k], [d * 7 - 6 * Math.sin(t * 2 + d), -56 - u * 15, 3.4 * k], [d * 7, -66 - u * 18, 0.4]], C.pale); }
      if (held) { g.beginPath(); g.rect(-60, -60, 88, 120); g.clip(); } G.mug.draw(g);       // in the fist its ear is drawn there
    });
    if (spill > 0.3) for (let i = 0; i < 3; i++) { const u = (t * 1.1 + i / 3) % 1; F.drop(g, x - 34 * size + i * 2, y - 4 * size + u * u * 170, 5.5 * size * Math.min(1, u * 5), Math.PI / 2, C.deep, C.ink); }
  }
  function thunder(g, t, p, h, tick, dark, tip) {
    const { x, y, aim } = h, rot = aim + Math.PI * 1.5, c = Math.cos(aim), d = Math.sin(aim), len = 284 * p.bolt, tail = 150 * Math.min(1, p.bolt * 1.6), cup = clamp(p.cup), hung = raging(t) >= STAB.lands;
    const sway = p.lag.cup * 1.5 + Math.sin(t * 1.9) * 0.08, S = lerp(1, p.held, cup), home = hung ? hook2(t, p) : tip ? [tip[0] - 14, tip[1] + 33, -0.2 + sway] : [0, 0, 0];      // round two: it hangs from the bolt he has put through the page
    if (cup > 0.02) {                                                // the moustache throws it over, the fist catches it by the ear
      const mx = x - 46 * S - 8, wall = x - 24 * S - 8, z = lerp(0.86, 0.98, clamp((S - 1.5) / 0.9)), e = 6 * z, held = smooth(0.7, 1, cup), H = (w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(wall, y - 36 * z); g.bezierCurveTo(wall + 14, y - 60 * z, x - 18, y - 58 * z, x + 4, y - 55 * z); g.bezierCurveTo(x + 16, y - 20, x + 16, y + 20, x + 4, y + 57 * z); g.bezierCurveTo(x - 18, y + 66 * z, wall + 14, y + 62 * z, wall, y + 38 * z); g.stroke(); };
      F.fist.back(g, x, y, rot, z, SKIN); if (held > 0.5) { g.lineCap = 'round'; H(22 * z, C.ink); H(11 * z, C.pale); }        // a big fist needs a big ear: it goes in over the first finger and comes out under the last
      mug(g, t, lerp(home[0], mx, cup), lerp(home[1], y + 3 * S, cup) - Math.sin(cup * Math.PI) * 90, lerp(home[2], 0.04 + shake(t, 39) * 0.012, cup) + (1 - cup) * cup * 5, S, 0, dark, held > 0.5); clench(g, x, y, rot, z, SKIN, t, cup < 0.7 ? 0.6 : 0);
      if (cup > 0.8) for (let i = 0; i < 2; i++) { const u = (t * 1.7 + i * 0.5) % 1; F.drop(g, mx + (i ? 1 : -1) * S * (14 + u * 26), y - S * (30 + Math.sin(u * Math.PI) * 26 - u * u * 40), 3.2 * S * (1 - u * 0.7), i ? 0.9 : 2.2, C.ink, C.pale); }
      return;
    }
    if (!hung && tip) mug(g, t, home[0], home[1], home[2], 1, p.spill, dark);
    const mt = p.mood === 'idle.toss' ? p.mt : 0, air = clamp((mt - 0.34) / 0.7), up = mt > 0.34 && air < 1;
    if (up) { const a = aim + air * TAU * 2, z = -760 * air * (1 - air) * 1.6; F.bolt(g, x - Math.cos(a) * tail, y + z - Math.sin(a) * tail, x + Math.cos(a) * len, y + z + Math.sin(a) * len, p.fat, VOLT); }
    F.fist.back(g, x, y, rot, 0.98, SKIN);
    if (p.limp > 0.05) wilted(g, x, y, p.limp);
    else if (p.bolt > 0.06 && !up) {
      if (dark) { const a = aim + 0.3; F.bolt(g, x - Math.cos(a) * tail, y - Math.sin(a) * tail, x + Math.cos(a) * len * 0.86, y + Math.sin(a) * len * 0.86, p.fat * 0.8, VOLT); }
      F.bolt(g, x - c * tail, y - d * tail, x + c * len, y + d * len, p.fat, VOLT);
    }
    clench(g, x, y, rot, 0.98, SKIN, t, p.let);
    const live = Math.max(p.spark, dark ? 0.7 : 0), beat = tick % 7;
    if (p.bolt > 0.2 && p.limp < 0.05 && !up) for (let i = 0; i < (live > 0.8 ? 3 : 1); i++) {      // it spits now and then, and all the time when he means it
      if (live < 0.8 && beat > 2) break; const Q = rnd((live > 0.8 ? tick : Math.floor(tick / 7)) * 3 + i), k = (Q() < 0.3 ? Q.range(-0.42, -0.3) : Q.range(0.34, 0.8)) * len, a = aim + (Q() < 0.5 ? 1 : -1) * Q.range(0.5, 1.1), r = Q.range(52, 84) * (1 + live * 0.5); zap(g, x + c * k, y + d * k, x + c * k + Math.cos(a) * r, y + d * k + Math.sin(a) * r, tick + i * 5, 8 + live * 5);
    }
  }
  /* ---- round two: a bolt through the corner of the page, and his other hand on it. He has let go of the paper. He has not let go of the page */
  const PIN = { aim: 1.29, long: 330, grip: 84, barb: 236 };
  /* across, the page lies beside him, and the bolt goes through the edge of the desk, where his hand was */
  function pinPoint() { const v = Stage.view, q = v.side ? { x: rest(0, 20, -120).x, y: v.b + 7 } : Stage.pageToScene(-94, -v.pageH / 2 + 20); return { x: q.x, y: q.y, c: Math.cos(PIN.aim), d: Math.sin(PIN.aim) }; }
  const shiver2 = (t) => { const u = raging(t) - STAB.lands; return u > 0 && u < 0.8 ? 0.055 * Math.exp(-u * 7) * shake(u, 62) : 0; };
  /* where the mug hangs on it */
  function hook2(t, p) { const q = pinPoint(), a = PIN.aim + shiver2(t); return [Math.max(q.x - Math.cos(a) * PIN.barb - 18, Math.min(q.x - Math.cos(a) * PIN.barb + 4, Stage.view.l + 52)), q.y - Math.sin(a) * PIN.barb + 32, -0.14 + p.lag.cup * 0.7 + Math.sin(t * 1.9) * 0.05 + shiver2(t) * 6]; }
  function pinned(g, t, s, p, u) {
    const q = pinPoint(), k = u < STAB.up ? smooth(STAB.off, STAB.up, u) : 1, low = u < STAB.down ? 0 : clamp((u - STAB.down) / (STAB.lands - STAB.down)), stuckIn = u >= STAB.lands, drop = stuckIn ? 1 : low * low, a = PIN.aim + (1 - drop) * 0.24 + shiver2(t), c = Math.cos(a), d = Math.sin(a), jig = s.calm ? 0 : 1;
    const pull = Math.sqrt(clamp((s.lift - 0.1) / 0.6)), gone = Math.max(0, p.sink - 60), dx = lerp(-34, 0, drop) - pull * 70, dy = lerp(-216 - 30 * k, 0, drop) - pull * 440, tx = q.x + dx, ty = q.y + dy, fx = tx - c * PIN.grip, fy = ty - d * PIN.grip, tick = spun(t);      // a finger on the page: out it comes, and down again when the finger is gone
    if (stuckIn) {                                                   // what it has done to your page. Only in the margin: the squares are still yours
      if (!G.rage.hit) { G.rage.hit = true; if (u < 1) Stage.shake(0.8); }
      const born = clamp((u - STAB.lands) / 0.07) * (1 - smooth(60, 160, p.sink)); [[-2.8, 30], [-2.1, 22], [-0.42, 44], [0.12, 30], [2.6, 24], [3.1, 34]].forEach(([b, l], i) => crack(g, q.x, q.y, b, l * born, 7, C.ink, i + 3)); dot(g, q.x, q.y + 1, 15 * born, 8 * born, C.ink);
    }
    if (pull > 0.99) return;
    at(g, fx, fy, 0, -0.92, () => {
      const aim = Math.PI - a, rot = aim + Math.PI * 1.5, ex = (fx + 356) / 0.92, ey = (-64 - fy - pull * 380) / 0.92 + (1 - drop) * 60, P = (z, out, w) => [lerp(ex, 16, z), lerp(ey, 22, z) + out, w], o = { shade: 2.39, ink: C.ink };
      tube(g, (Stage.view.side ? [P(-0.9, -26, 124), P(-0.4, -8, 118)] : []).concat([P(0, 0, 118), P(0.4, 4, 130), P(0.76, 2, 100), P(1, 0, 78)]), C.hot, { ...o, w: [4, 10], round: 1, inside: dusk(0.16, -1) });      // across one sees further to the left than this arm is long
      band(g, [P(0.58, 3, 122), P(0.69, 2, 114), P(0.8, 1, 106)], -1);
      F.fist.back(g, 0, 0, rot, 1, SKIN);
      const cc = Math.cos(aim) / 0.92, dd = Math.sin(aim) / 0.92, tail = PIN.long - PIN.grip, end = PIN.grip + (stuckIn ? -2 : 14);
      if (p.limp > 0.05) wilted(g, 0, 0, p.limp); if (k > 0.3) F.bolt(g, -cc * (p.limp > 0.05 ? 20 : tail), -dd * (p.limp > 0.05 ? 20 : tail), cc * end, dd * end, 1.15, VOLT);
      clench(g, 0, 0, rot, 1, SKIN, t, u < STAB.up ? 1 - k : smooth(0, 50, gone), true);
    }, 0.92);
    if (!stuckIn) { if (u > STAB.off && u < STAB.down && jig) zap(g, fx + 40, -470, tx - c * PIN.long, ty - d * PIN.long, tick, 26); return; }
    if (p.limp < 0.05) { const m = hook2(t, p); if (p.cup < 0.02) mug(g, t, m[0] + dx, m[1] + dy, m[2], 1, p.spill, true); if (pull > 0.05) return; const w = Math.floor(t * 1.7), f = t * 1.7 - w; if (f < 0.32) zap(g, q.x, q.y - 3, q.x + 60 + 190 * Math.abs(F.hash(w)), q.y - 20 - 8 * F.hash(w + 3), w, 12); }       // it is still live, and lets the edge of the paper know
  }
  /* the hand on the page. Three rings on one finger: it's complicated */
  const vows = (g) => (i, f, z) => { if (i !== 2) return; const dx = f.m[0] - f.x, dy = f.m[1] - f.y; const x = f.x + dx * 0.3, y = f.y + dy * 0.12 + 3, w = f.w * 0.58, hoop = (y, h, e, c) => { g.beginPath(); g.moveTo(x - w - e, y); g.quadraticCurveTo(x, y + 6, x + w + e, y); g.lineTo(x + w + e, y + h); g.quadraticCurveTo(x, y + h + 6, x - w - e, y + h); g.closePath(); g.fillStyle = c; g.fill(); }; hoop(y - 2, 37, 3.4, C.ink); for (let k = 0; k < 3; k++) hoop(y + 2 + k * 10.7, 7, 0, C.accent); };
  function pageHand(g, t, s, p, go) {
    const side = Stage.view.side, FIST = side ? 0.78 : 0.84, c = rest(105, 30, -104), lift = Math.max(s.lift, smooth(30, 120, p.sink)), off = clamp(Math.max(smooth(0, 0.35, lift), go)), out = smooth(0.12, 1, lift), busy = p.drum; if (lift > 0.985) return;
    const tap = (i) => { const k = ((t * Math.max(1, busy)) % 3.1) * 3.4 - (3 - i) * 0.5; return busy > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    const X = c.x - out * (side ? Math.max(320, c.x - Stage.view.l + 130) : 320) - go * 50, Y = c.y + (side ? 10 : -4) - off * 34 - out * 90 - go * 150, dig = clamp(p.dig + s.hurt), fan = clamp(p.fan);
    G.paw.draw(g, off > 0 ? null : [X, Y, dig, fan, tap(0), tap(1), tap(2), tap(3)], [X - 352, Y - 236, X + 165, Y + 130], (g) => at(g, X, Y, -0.2 * off - 0.2 * out, FIST, () => {
      tube(g, [[-400, -168, 156], [-262, -108, 150], [-122, -42, 100]], C.hot, { w: [4, 11], shade: 1.4, round: 1, ink: C.ink, inside: dusk(0.1) });
      over(g, HIS, SKIN, { off, dig, fan, drum: tap, long: side ? 0.72 : 1, ring: vows(g) }); G.rimHand.fill(g, C.pale);
      band(g, [[-226, -92, 156], [-176, -68, 144], [-130, -47, 128]]);
    }));
  }
  /* what the eye sees of an arm that is faster than the eye: two frames of it, from where the fist was to where it is */
  function smear(g, mt) {
    const go = (from) => 1 - Math.pow(1 - clamp((mt - from) / 0.045), 4), tail = go(0.352), head = go(0.33), q = [], r = [], P = [[262, -350], [306, -250], [262, -120], [132, -40]]; if (head - tail < 0.08) return;
    for (let i = 0; i <= 6; i++) { const u = lerp(tail, head, i / 6), v = 1 - u, [x, y] = [0, 1].map((k) => v * v * v * P[0][k] + 3 * v * v * u * P[1][k] + 3 * v * u * u * P[2][k] + u * u * u * P[3][k]), w = 124 * Math.pow(i / 6, 0.6); q.push([x, y, Math.max(1, w)]); r.push([x - w * 0.2, y - w * 0.16, Math.max(0.5, w * 0.26)]); }
    tube(g, q, C.hot, { w: [4, 11], ink: C.ink, inside: dusk(0.14) }); line(g, r, C.accent); for (const o of [-0.2, 0.12, 0.3]) line(g, q.map(([x, y, w], i) => [x + o * w * 0.8, y + o * w, i === 6 ? 1 : 1 + i * 1.2]), C.ink);
  }
  function bossHand(g, t, s) {
    const p = G.pose(s, t); fury(t, s); const u = raging(t); if (u < 0) G.rage.hit = false;
    g.save(); if (p.sink) g.translate(0, p.sink * 0.35);
    if (u < STAB.off) pageHand(g, t, s, p, u < 0 ? 0 : u / STAB.off); else pinned(g, t, s, p, u);
    if (p.over >= 0.5) {                                              // the throw comes down over the page, and the hand that threw it slams on the paper
      if (p.mood === 'attack' && p.mt > 0.33 && p.mt < 0.4) smear(g, p.mt);
      const h = reach(t, p, 0), v = Stage.view, up = v.side ? v.b + v.reach * 0.45 / v.s - 28 - h.y - 38 : 0;      // across there is no page below the window: the hand slams on the edge of the window, and all of it is seen but for what your candy covers
      if (p.slam > 0.5) { const k = clamp((p.mt - 0.352) / 0.05), S = 1.02 + 0.16 * Math.sin(k * Math.PI); at(g, h.x, h.y + 38 + up, 0.05, -S, () => { const ex = -(h.ex - h.x) / S, ey = (h.ey - h.y - 38 - up) / S; tube(g, [[ex, ey, 150], [lerp(ex, -122, 0.55), lerp(ey, -42, 0.55) - 8, 146], [-122, -42, 102]], C.hot, { w: [4, 11], shade: 2.0, round: 1, ink: C.ink, inside: dusk(0.14, -1) }); over(g, HIS, SKIN, { fan: 1, dig: 0.6, long: v.side ? 0.6 : 1 }); band(g, [[lerp(ex, -122, 0.66), lerp(ey, -42, 0.66) - 7, 156], [lerp(ex, -122, 0.82), lerp(ey, -42, 0.82) - 5, 144], [lerp(ex, -122, 0.97), lerp(ey, -42, 0.97) - 3, 130]], -1); }, S); }
      else { forearm(g, h); thunder(g, t, { ...p, cup: 0, stow: 0 }, h, spun(t), s.enraged > 0.5, null); }
    }
    g.restore();
  }
  /* a thunderbolt with nothing left in it: the same zigzag, hanging over the side of his hand */
  function wilted(g, x, y, k) {
    const Z = [[0, 17], [0.24, 27], [0.22, 12], [0.52, 25], [0.49, 10], [0.78, 19], [0.75, 7], [1, 1]], L = 300, P = []; let a = -Math.PI / 2, px = x, py = y - 20;
    for (let i = 0; i <= 24; i++) { const u = i / 24; P.push([px, py, a]); a -= k * 0.2 * smooth(0.12, 0.42, u); px += Math.cos(a) * L / 24; py += Math.sin(a) * L / 24; }
    const on = (u, d) => { const i = Math.min(23, u * 24 | 0), f = u * 24 - i, p = P[i], q = P[i + 1], r = lerp(p[2], q[2], f); return [lerp(p[0], q[0], f) - Math.sin(r) * d, lerp(p[1], q[1], f) + Math.cos(r) * d]; };
    const path = (e) => { g.beginPath(); const S = [[], []]; for (const [j, sd] of [[0, 1], [1, -1]]) for (let i = 0; i < Z.length; i++) { const [u, w] = Z[i], n = Z[i + 1]; S[j].push(on(u, sd * (w + e))); if (n && n[0] > u) S[j].push(on((u + n[0]) / 2, sd * ((w + n[1]) / 2 + e))); } S[0].concat(S[1].reverse()).forEach((q) => g.lineTo(q[0], q[1])); g.closePath(); };
    path(6.5); g.fillStyle = C.ink; g.fill(); path(0); g.fillStyle = C.accent; g.fill(); line(g, [0.06, 0.3, 0.55, 0.8].map((u, i) => [...on(u, 0), [3, 9, 6, 1][i]]), C.pale);
  }

  // ---- parts Zoe and Zeus share
  const sprig = (list, q, fills, ink) => { const o = {}; for (const c of fills) o[c] = print(list, (g) => { q.leaf.draw(g, c, ink); q.leafSh.fill(g, ink); }, [-8, -22, 62, 24], 1.1); return o; };
  /* leaves on both sides of a parting, knocked crooked. parts needs a sprig: one leaf in every color it can have */
  function laurel(g, t, parts, x, y, rot, fill) {
    at(g, x, y, rot, 1, () => {
      for (const s of [-1, 1]) for (let i = parts.perch ? (s < 0 ? 4 : 5) : 3; i >= 0; i--) for (const v of [0, 1]) {
        const u = i / 5; g.save(); g.translate(s * (14 + u * 132), -16 + u * u * 34); g.scale(s * 0.78, 0.78); g.rotate(-0.1 + u * 0.75 + (v ? 0.62 : -0.5) + Math.sin(t * 1.3 + i + v) * 0.03); parts.sprig[fill].draw(g); g.restore();
      }
    });
  }
  function sweat(g, t, k, fill, ink, x, y) {
    if (k < 0.15) return;
    for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, u = (t * 1.5 + i * 0.37) % 1, a = -0.9 - i * 0.16; F.drop(g, s * (x + u * 74), y - 10 * i + Math.sin(a) * u * 60 + u * u * 96, (8.4 - i * 0.6) * (0.55 + 0.45 * k) * Math.min(1, u * 9, (1 - u) * 7), s > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, fill, ink); }
  }
  /* it came with the hair */
  function buildOwl(sd) {
    seed(sd); const out = '-17,14! -23,-6 -21,-24 -24,-42! -12,-36 0,-38 12,-36 24,-42! 21,-24 23,-6 17,14! 0,20', fine = { rough: 0.2 };
    return { body: blot(out, { rough: 0.6 }), rim: form(out, { w: [2, 3], rough: 0.6 }), marks: all(['-10,0,.3 -5,4,2 0,0,.3', '0,0,.3 5,4,2 10,0,.3', '-5,7,.3 0,11,2 5,7,.3', '-14,6,.3 -10,10,1.6 -6,8,.3', '6,8,.3 10,10,1.6 14,6,.3'], brush, fine), brow: all(['-22,-40,.6 -10,-32,3.4 -1,-26,1', '22,-40,.6 10,-32,3.4 1,-26,1'], brush, fine) };
  }
  /* c: {iris, ink, pale}. o: alarm 0 dozing in the hair .. 1 bolt upright and appalled, look {x, y} -1..1, cross 1 looks at its own beak, rot, stay 1 it does not hop */
  function owl(g, t, q, x, y, size, c, o = {}) {
    const w = clamp(o.alarm || 0), blink = t % 6.3 < 0.18 || (t + 1.1) % 9.1 < 0.14 ? 0.1 : lerp(0.62, 1, w), jump = (o.stay ? 0 : w * 14) + Math.abs(Math.sin(t * 9)) * 2.4 * w * (Stage.calm ? 0 : 1), nod = Math.sin(t * 0.55) > 0.2 ? 0.07 : -0.07, look = o.look || { x: 0, y: 0 }, X = clamp(o.cross || 0);
    at(g, x + w * noise1(t * 26, 4) * 1.6, y - jump, (o.rot || 0) + nod * (1 - w), size, () => {
      q.rim.draw(g, c.ink, w > 0.3 ? c.pale : c.ink); q.body.fill(g, c.ink); q.marks.fill(g, c.pale);
      const r = lerp(9, 10, w), pr = lerp(4.6, 4.2, w), apart = lerp(10, 11.4, w);       // two eyes and a gap between them, or it is no owl
      for (const d of [-1, 1]) { dot(g, d * apart, -18, r, r * blink, c.iris); dot(g, d * apart + lerp(look.x * 3.4, -d * 6, X), -17 + lerp(look.y * 2.4, 4, X) * Math.min(1, blink * 1.4), pr, Math.min(pr, r * blink), c.ink); }
      q.brow.fill(g, c.pale); g.fillStyle = c.pale; g.beginPath(); g.moveTo(-3, -13); g.lineTo(3, -13); g.lineTo(0, w > 0.5 ? -3 : -6); g.fill();
    });
  }

  /* ================================================================ BOLT  (page space)
     telegraph: a thunderbolt hangs over the X it will hit, with its tip on it. Write a higher one and it hangs over that.
     attack: seconds from the start of the attack mood, so hand and bolt agree. In round two the second mark is not struck from above: the bolt that
     is stuck in the corner sends its share through the paper */
  const inPage = (x, y) => { const q = Stage.sceneToScreen(x, y); return Stage.screenToPage(q.x, q.y); }, palm = () => inPage(136, -70);      // where the throwing hand lets go (a.from is only the middle of his face)
  const BOLT = { dur: 1.25, leaves: 0.355, lands: 0.42, step: 0.12, hold: 0.15 };

  function above(g, c, i, t, k = 1) { const y = -6 + 4 * Math.sin(t * 5 + i * 1.7); at(g, c.x, c.y, 0, c.size / 100, () => F.bolt(g, 10 + 46 * k, y - 104 * k, 10, y, 1.35 * k, VOLT)); }
  function telegraph(g, t, a) { a.cells.forEach((c, i) => above(g, c, i, t)); }
  const attack = {
    dur: BOLT.dur, hit: BOLT.lands / BOLT.dur,
    draw(g, p, a) {
      const cells = a.cells.slice().sort((x, y) => x.y - y.y);             // always down the page, never back up it
      const t = p * BOLT.dur, tick = spun(t), n = cells.length, end = BOLT.lands + BOLT.step * Math.max(0, n - 1) + BOLT.hold, h = Stage.view.pageH / 2, nail2 = G && G.rage.at !== null && n > 1 ? { x: -94, y: 20 - h } : null;
      if (!n) return;
      if (t < BOLT.leaves) cells.forEach((c, i) => above(g, c, i, t, 1 + 0.25 * clamp(t / BOLT.leaves)));
      const from = palm(), first = cells[0];
      if (t >= BOLT.leaves && t < BOLT.lands) {                       // hurled: the whole length of the page in four frames
        const k = (t - BOLT.leaves) / (BOLT.lands - BOLT.leaves), e = k * k, x = lerp(from.x, first.x, e), y = lerp(from.y, first.y, e), an = Math.atan2(first.y - from.y, first.x - from.x), L = lerp(190, 420, k), c = Math.cos(an), d = Math.sin(an);
        for (let i = 0; i < 5; i++) { const o = (i - 2) * 36, l = L * (1.2 - Math.abs(i - 2) * 0.2); line(g, [[x - c * l * 1.5 - d * o, y - d * l * 1.5 + c * o, 0.5], [x - c * l * 0.7 - d * o, y - d * l * 0.7 + c * o, 9], [x - c * 40 - d * o, y - d * 40 + c * o, 0.6]], C.ink); }
        F.bolt(g, x - c * L, y - d * L, x, y, 3.6, VOLT); return;
      }
      if (t < BOLT.lands) return;
      cells.forEach((c, i) => {
        const born = BOLT.lands + i * BOLT.step, u = t - born, prev = i ? nail2 || cells[i - 1] : from;
        if (u < 0) { if (nail2) { const k = 1 + u / BOLT.step; if (k > 0) zap(g, prev.x, prev.y, lerp(prev.x, c.x, k), lerp(prev.y, c.y, k), tick * 5 + i, 24); } return; }      // running through the paper
        const z = c.size, live = t < end, die = clamp((t - end) / 0.16), sd = a.seed * 13 + i * 97;
        if (!live) scorch(g, c, sd, clamp((t - born) / 0.1) * (1 - inCubic((t - BOLT.dur + 0.16) / 0.16)));
        if (live || die < 1) {
          const pop = u < 0.034 ? lerp(0.6, 1.34, u / 0.034) : lerp(1.04, 0.9, clamp((u - 0.034) / 0.2)), k = pop * (1 - die * die * die);
          for (let j = 0; j < 6; j++) { const b = j / 6 * TAU + F.hash(sd + j) * 0.5, l = z * (0.95 + F.hash(sd + j * 3) * 0.3) * (0.6 + 0.4 * k) * (1 - die); crack(g, c.x, c.y, b, l, z * 0.13 * (1 - die), C.ink, sd + j); }
          burst(g, c.x, c.y, z * 0.86 * k, C.ink, tick + i, 11); burst(g, c.x, c.y, z * 0.74 * k, C.accent, tick + i, 11); burst(g, c.x, c.y, z * 0.44 * k, C.pale, tick + i + 5, 8); if (u < 0.034) burst(g, c.x, c.y, z * 0.34, C.ink, tick, 7);
        }
        if (i && nail2) { if (live || die < 0.5) zap(g, prev.x, prev.y, c.x, c.y, tick * 5 + i, 24 * (1 - die)); }
        else if (live || die < 0.5) F.bolt(g, prev.x, prev.y, c.x, c.y, (i ? 2.4 : 3.6) * (1 - die), VOLT);
        shards(g, c, u, sd); if (t > end) smoke(g, c, t - end, sd);
      });
    },
  };
  function burst(g, x, y, r, color, sd, n) {
    if (r < 1) return; g.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = (i + 0.4 * F.hash(i * 5 + sd)) / (n * 2) * TAU, q = i % 2 ? r * 0.52 : r * (1 + 0.3 * F.hash(i * 11 + sd)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.closePath(); g.fillStyle = color; g.fill();
  }
  /* one jagged wedge running away from a hit */
  function crack(g, x, y, a, l, w, color, sd) {
    const c = Math.cos(a), d = Math.sin(a), P = [0, 0.3, 0.52, 0.78, 1].map((u, i) => [u * l, i && i < 4 ? F.hash(sd * 5 + i) * l * 0.12 : 0, w * (1 - u)]);
    g.beginPath(); for (const q of P) g.lineTo(x + c * q[0] - d * (q[1] + q[2]), y + d * q[0] + c * (q[1] + q[2])); for (const q of P.reverse()) g.lineTo(x + c * q[0] - d * (q[1] - q[2]), y + d * q[0] + c * (q[1] - q[2])); g.fillStyle = color; g.fill();
  }
  function scorch(g, c, sd, k) {
    burst(g, c.x, c.y, c.size * 0.6 * k, C.ink, sd, 10); burst(g, c.x, c.y, c.size * 0.24 * k, PAPER, sd + 3, 7);
    for (let j = 0; j < 5; j++) crack(g, c.x, c.y, j / 5 * TAU + F.hash(sd + j), c.size * (0.8 + 0.2 * F.hash(sd + j * 9)) * k, 4.5, C.ink, sd + j);
  }
  function shards(g, c, u, sd) {
    const Q = rnd(sd + 1);
    for (let i = 0; i < 10; i++) {
      const a = Q() * TAU, v = Q.range(190, 560), life = Q.range(0.35, 0.75), r = Q.range(8, 14) * (1 - u / life), col = [C.ink, C.accent, '#1729b4', C.ink, '#1729b4'][i % 5]; if (r <= 3) continue;
      const x = c.x + Math.cos(a) * v * u, y = c.y + Math.sin(a) * v * u + 520 * u * u, q = a + u * 9;
      g.beginPath(); for (let k = 0; k < 3; k++) g.lineTo(x + Math.cos(q + k * 2.2) * r * (k ? 1 : 1.9), y + Math.sin(q + k * 2.2) * r * (k ? 1 : 1.9)); g.closePath(); g.fillStyle = col; g.fill();
    }
  }
  function smoke(g, c, u, sd) {
    for (let i = 0; i < 3; i++) { const k = clamp(u * 1.8 - i * 0.12); if (k <= 0 || k >= 1) continue; const x = c.x + (i - 1) * c.size * 0.24, y = c.y - k * c.size * 0.9, w = 11 * Math.sin(k * Math.PI), s = F.hash(sd + i) > 0 ? 1 : -1; line(g, [[x, y + 30, 0.6], [x + 9 * s, y + 14, w], [x - 6 * s, y - 4, w * 0.8], [x + 7 * s, y - 20, w * 0.4], [x + 2 * s, y - 28, 0.4]], C.ink); }
  }

  /* ================================================================ */
  function build() {
    L = {}; buildHands(); buildRoom(); buildZoe(); buildOlympus(); buildZeus();
    for (const k in L) if (k !== 'night' && k !== 'tint') L[k].paint();               // pay for the pictures now, not on the first frame
    [...Z.sprites, ...O.sprites, ...G.sprites].forEach((s) => s.bake()); R.goat[0].bake();
  }
  function free() {
    if (!L) return;
    for (const k in L) L[k].free();
    [...R.sprites, ...Z.sprites, ...O.sprites, ...G.sprites].forEach((s) => s.free());
    R = Z = O = G = L = wash = null;
  }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.myth = { moods: ['crossed'],
    palette: C, build, free,
    classroom, student, studentHand,
    world, boss: F.back(boss), bossHand: F.back(bossHand),
    telegraph, attack, morphBeat,
  };
})(window.BT = window.BT || {});

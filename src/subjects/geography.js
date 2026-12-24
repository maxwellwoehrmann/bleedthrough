/* BLEEDTHROUGH: Geography. Rhodes, who is not lost, and Atlas, who would like somebody to scratch his nose.

   The parts, in order:
     MOVING   how anybody in here gets from one pose to the next
     WET      how the color comes into the classroom
     ROOM     the wall map, the clocks, and the route he took to get here
     RHODES   poses, then parts, then draw
     EDGE     the world: an old chart with a sea on it, and everything leans when he does
     ATLAS    poses, then parts, then draw. In round two he drops it, and it turns out to have a face
     ISLE     what holds the page, because both his hands are busy
     PLATES   telegraph, attack and twist, in page space
   The echo: hat and globe are the same shape and have something hanging off the rim. The ears, the brows, the nose with a stripe of
   sunblock on it, the gap in the teeth, the sunburn that stops at a line, the flag. And the fly, which was after him all along. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, rnd, noise1, seed, merge, form, blot, brush, feather, hatch, bristles } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner, hash, mix } = F, Stage = BT.Stage;

  const C = { ink: '#0b1418', deep: '#0f7fa8', hot: '#d4652f', accent: '#5fa845', pale: '#f3e2b8' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const pulls = (list, w) => merge(...list.map((s) => { const [p, n] = s.split('|'); return bristles(p, { n: +n, w }); }));
  const say = (g, str, x, y, size, turn, color, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  /* ink inside a form, right up to the outer edge of its contour: shadow and line are one mass, and nothing shines through between them */
  const shade = (g, f, fn, warp) => { g.save(); f.out.clip(g, warp); fn(); g.restore(); };
  /* up between a and b, down between c and d */
  const hump = (u, a, b, c, d) => smooth(a, b, u) * (1 - smooth(c, d, u));

  let R = null, K = null, W = null, A = null, L = null, worldly = false;               // room, kid, world, Atlas, layers; which half we are in

  /* ================================================================ MOVING
     Nobody arrives all in one piece. acting(poses, how, late, arms) gives pose(s, t), which is Figure.poser with manners:
       late[part]   seconds. The eyes go first, the head after them, then the body, then whatever he is holding
       how[mood]    [seconds, how far the other way first, how far past the mark, how much of `late` counts]
       arms[part]   how far a hand swings out on its way, as a share of the way
     poses.rest is complete, every mood says what is different: numbers, or (seconds, t, s, n) => numbers, n = how often this mood has come round.
     A mood with a 2 behind its name is taken in round two. pose.cut is true when nothing led up to this moment, as in a photograph: then whatever swings hangs still */
  const ease = (u, back, over) => {
    if (u <= 0) return 0; if (u >= 1) return 1; if (back) { if (u < 0.24) return -back * smooth(0, 0.17, u); u = (u - 0.24) / 0.76; }
    const v = u - 1, e = 1 + (over + 1) * v * v * v + over * v * v; return back ? (1 + back) * e - back : e;
  };
  function acting(poses, how, late, arms) {
    let now = null, from = null, mood = null, was = 0, last = -9, sig = null, round = false; const times = {};
    const pose = (s, t) => {
      const two = s.enraged > 0.5 && !!poses[s.mood + 2], m = two ? s.mood + 2 : poses[s.mood] ? s.mood : 'idle', mt = s.moodT, q = mt + s.hurt * 3.1 + (s.load || 0) * 7.7 + (s.cross || 0) * 11.3 + s.enraged * 13.9 + (s.morph || 0) * 17.1; if (now && t === last && m === mood && q === sig) return now;
      const dt = t - last, fresh = m !== mood; pose.cut = !now || !(dt >= 0 && dt < 0.25) || (dt < 1e-6 ? true : fresh && mt > dt * 3 + 0.12); pose.dt = pose.cut ? 0 : dt;
      if (pose.cut || two !== round) from = null; else if (fresh || mt < was - 1e-6) from = now; round = two;
      if (fresh) times[m] = (times[m] || 0) + 1; mood = m; was = mt; last = t; sig = q;
      const p = poses[m], to = mix(poses.rest, typeof p === 'function' ? p(mt, t, s, times[m]) : p, 1), [d, back, over, lag = 1] = how[m] || how.idle;
      if (!from || mt >= d + 0.24) { from = null; now = to; } else {
        now = {}; for (const k in to) {
          const u = (mt - (late[k] || 0) * lag) / d; now[k] = mix(from[k], to[k], ease(u, back, over));
          if (arms[k] && u > 0 && u < 1) { const a = from[k], b = to[k], far = Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.sin(u * Math.PI); now[k][0] += arms[k][0] * far; now[k][1] += arms[k][1] * far; }
        }
      }
      pose.since = mt; pose.own = back > 0; return now;
    };
    return pose;
  }
  /* what hangs on somebody arrives late, swings past and comes back. swing(stiff, tired)(goal, t, cut); asked twice in a frame it says the same twice */
  function swing(k, d) {
    let x = 0, v = 0, last = -9;
    return (goal, t, cut) => { const dt = t - last; last = t; if (cut || !(dt >= 0 && dt < 0.25)) { x = goal; v = 0; } else if (dt > 0) { const n = Math.ceil(dt * 125), h = dt / n; for (let i = 0; i < n; i++) { v += ((goal - x) * k - v * d) * h; x += v * h; } } return x; };
  }
  /* force()(mood seconds, s): how hard the blow was, 0 a scratch .. 1. s.hurt falls by itself, so its top is remembered until the next one */
  function force() { let top = 0, last = 9; return (mt, s) => { if (mt < last) top = 0; last = mt; top = Math.max(top, s.hurt); return clamp((top - 0.35) / 0.6); }; }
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
  /* idle surprises: one every `every` seconds, a different one each time. which(t) -> [number, seconds into it] */
  const turns = (every, n, off = 0) => (t) => { const u = (t + off) / every, i = Math.floor(u); return [((i % n) + n) % n, (u - i) * every]; };

  /* the fly. x, y are scene offsets from where it likes to be; sat 0..1 */
  function flyAt(t) {
    const T = 11.2, u = (t + 3.4) % T, sat = u > 6.2 && u < 9 ? 1 : 0, home = smooth(5.2, 6.2, u) * (1 - smooth(9, 9.5, u));
    const a = t * 2.1, x = Math.cos(a) * 150 + Math.sin(t * 5.3) * 34, y = -30 + Math.sin(a * 1.37) * 62 + Math.cos(t * 6.1) * 22;
    return { x: x * (1 - home), y: y * (1 - home), sat, near: home, walk: sat ? Math.sin(u * 5) * 6 * (Math.floor(u * 1.3) % 2) : 0 };
  }
  /* rim: a light edge, so that it can be seen on black as well */
  function fly(g, t, x, y, k, ink, wing, sat, rim) {
    at(g, x, y, sat ? 0.2 : Math.sin(t * 7) * 0.5, k, () => {
      const b = sat ? 0.5 + 0.06 * Math.sin(t * 40) * (Math.sin(t * 3) > 0 ? 1 : 0) : Math.floor(t * 28) % 2 ? 1.25 : 0.55, wings = (r, c) => { for (const d of [-1, 1]) dot(g, d * 7.4, -5.4, 10 + r, 4.8 + r * 0.8, c, d * b - Math.PI / 2 + d * 0.4); };
      if (rim) { wings(2.8, rim); dot(g, 0, 0.6, 8.4, 11.4, rim); dot(g, 0, 8.6, 8, 7.2, rim); }
      wings(0, ink); for (const d of [-1, 1]) dot(g, d * 7.4, -5.4, 7.4, 2.6, wing, d * b - Math.PI / 2 + d * 0.4);
      dot(g, 0, 0, 5.6, 8.4, ink); if (!sat) for (const d of [-1, 1]) line(g, [[d * 3, 2, 1.6], [d * 8, 6, 1.8], [d * 9, 11, 0.8]], ink); dot(g, 0, 8.4, 5, 4.2, ink); for (const d of [-1, 1]) { dot(g, d * 2.4, 9.4, 1.5, 1.7, wing); if (sat) for (let i = 0; i < 3; i++) line(g, [[d * 3, i * 3 - 2, 1.4], [d * 9, i * 4 - 2, 1.4], [d * 11, i * 4 + 3, 0.8]], ink); }
    });
  }
  /* A round eye. The ring swells on the shadow side, the lids are skin, and the pupil stays where it can be seen: nobody was ever looked at from behind a lid.
     e: x y r look pupil top bot, ang (+ is angry, for the left one), wince +-1 screws it shut, glad 1: when it closes, it smiles.  c: fill hi ink skin vein */
  function eyeball(g, e, c) {
    const { x, y, r } = e, d = (e.ang || 0) * r, f = e.wince;
    if (f) { line(g, [[x - f * r, y - r * 0.58, 2], [x + f * r * 0.1, y - r * 0.12, 8.5], [x + f * r * 0.84, y + r * 0.14, 10, 1], [x, y + r * 0.34, 7.5], [x - f * r * 0.9, y + r * 0.72, 2]], c.lash || c.ink); return; }
    if (e.top >= 0.93) { const b = e.glad ? -0.62 : 0.5, y0 = e.glad ? 0.34 : 0.04; if (c.shut && !e.glad) { dot(g, x + 0.9, y + 1.3, r + 3.6, r + 3.9, c.ink); dot(g, x, y, r, r, c.shut); } line(g, [[x - r * 1.04, y + r * y0, 1.6], [x - r * 0.52, y + r * (y0 + b * 0.86), 6.6], [x + r * 0.5, y + r * (y0 + b * 0.86), 7.4], [x + r * 1.04, y + r * y0, 1.6]], c.lash || c.ink); if (e.glad) line(g, [[x - r * 0.6, y + r * 0.74, 0.6], [x, y + r * 0.62, 2.6], [x + r * 0.6, y + r * 0.74, 0.6]], c.lash || c.ink); return; }
    dot(g, x + 0.9, y + 1.3, r + 3.6, r + 3.9, c.ink); g.save(); g.beginPath(); g.arc(x, y, r + 1, 0, TAU); g.clip(); dot(g, x, y, r, r, c.fill);
    const px = x + clamp(e.look.x, -1.1, 1.1) * r * 0.6, T = y - r + r * 2 * Math.max(0, e.top), B = y + r - r * 2 * Math.max(0, e.bot), pr = Math.max(1.8, e.pupil * r), hi = Math.max(y - r, T + d * (px - x) / r) + pr * 0.7, lo = Math.min(B - pr * 0.8, e.floor === undefined ? 1e9 : Math.max(y - r * 0.8, e.floor - pr * 1.3)), py = hi > lo ? (hi + lo) / 2 : clamp(y + e.look.y * r * 0.62, hi, lo);
    dot(g, px, py, pr, pr, c.ink); if (pr > 5) dot(g, px - pr * 0.32, py - pr * 0.36, pr * 0.28, pr * 0.28, c.hi || c.fill); if (c.vein) line(g, [[x - r * 0.72, y + r * 0.52, 0.4], [x - r * 0.1, y + r * 0.76, 1.5], [x + r * 0.55, y + r * 0.6, 0.4]], c.vein);
    const lid = (h, s, up) => { const z = up ? -1.4 : 1.4; g.beginPath(); g.moveTo(x - r * 1.3, y + r * z); g.lineTo(x + r * 1.3, y + r * z); g.lineTo(x + r * 1.2, h + s * 1.1); g.quadraticCurveTo(x, h - r * (up ? 0.2 : 0.26), x - r * 1.2, h - s * 1.1); g.closePath(); g.fillStyle = up && e.top < 0.15 ? c.ink : up && c.shut ? c.shut : c.skin; g.fill(); };
    if (e.top > 0.02) { lid(T, d, true); line(g, [[x - r * 1.1, T - d, 5], [x, T - r * 0.1, 7.5], [x + r * 1.1, T + d, 5.4]], c.ink); } if (e.bot > 0.02) { lid(B, r * 0.1, false); line(g, [[x - r, B, 2], [x, B - r * 0.13, 3.4], [x + r, B, 2]], c.ink); }
    g.restore();
  }
  /* the flag, pole at 0,0 and up. k 0 rolled up .. 1 open, limp 0 flies .. 1 hangs down, wind how fast it waves. It has been planted in eleven countries, if you count airports */
  function banner(g, t, k, limp, wind, fill, ink, fat = 1) {
    line(g, [[0, 66, 3 * fat], [1, 0, 5.6 * fat], [0, -132, 4.4 * fat]], ink); dot(g, 0, -133, 5.6 * fat, 5.6 * fat, ink); if (k < 0.06) return;
    const w = 108 * k, n = 8, wave = (u) => Math.sin(t * wind - u * 4) * 8 * u * (1 - limp * 0.6) + limp * u * u * 54, X = (u) => u * w * (1 - 0.3 * limp * u), top = [], low = [];
    for (let i = 0; i <= n; i++) { const u = i / n; top.push([X(u), -128 + wave(u)]); low.push([X(u) + 3 * u, -77 + wave(u - 0.04) + 3 * u]); }
    const path = (x, y) => { g.beginPath(); for (const q of top) g.lineTo(q[0] + x, q[1] + y); g.lineTo((top[n][0] + low[n][0]) / 2 - 15 * k + x, (top[n][1] + low[n][1]) / 2 + y); for (let i = n; i >= 0; i--) g.lineTo(low[i][0] + x, low[i][1] + y); g.closePath(); };
    g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = ink; path(1.6, 2.6); g.lineWidth = 5; g.fill(); g.stroke(); path(0, 0); g.fillStyle = fill; g.fill();
    g.save(); g.clip(); for (const u of [0.34, 0.86]) { const q = u + 0.05 * Math.sin(t * wind); line(g, [[X(q) - 2, -128 + wave(q), 0.8], [X(q) + 2, -103 + wave(q), 3.4], [X(q), -78 + wave(q), 0.8]], ink); }
    if (k > 0.7) { const s = Math.atan2(wave(0.62) - wave(0.32), w * 0.3); at(g, X(0.46), -102 + wave(0.46), s, k, () => say(g, 'MINE', 0, 0, 28, 0, ink, 'Display'), 1); } g.restore();
  }
  function sweat(g, t, k, fill, ink, x, y) {
    if (k < 0.15) return;
    for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, u = (t * 1.1 + i * 0.37) % 1; F.drop(g, s * (x + u * 50), y - 14 * i - Math.sin(u * 2.4) * 26 + u * u * 90, (8 - i * 0.7) * k * (1 - u * 0.5), s > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, fill, ink); }
  }
  /* one drop, and everybody watches it go down */
  function bead(g, t, k, fill, ink, x, y, far) { if (k < 0.05) return; const T = 2.3, u = ((t + 0.4) % T) / T, grow = smooth(0, 0.3, u), go = smooth(0.36, 0.95, u); F.drop(g, x + Math.sin(go * 5) * 3, y + go * far, 10.5 * k * grow * (1 - smooth(0.93, 1, u)), Math.PI / 2, fill, ink); }

  /* ================================================================ WET
     Every blow bleeds a little of the subject into the room. It comes in whole shapes, the loudest first, and each of them runs in like wet ink in a fifth of a second:
       1 the sea on the wall   2 the land in it   3 what he wears   4 the map in his hand, and everything that hangs there   5 the desk and the small things   6 last of all him: he has been in the sun
     wet[k] is how far step k has come, 0 ink on paper .. 1 color. A moment nothing led up to is simply as wet as it should be */
  const STEPS = 6, wet = new Array(STEPS + 1).fill(0), born = []; let soaked = 0, dried = -9;
  function soak(s, t) {
    const n = Math.max(0, Math.ceil(clamp(s.flood || 0) * STEPS - 0.04)), dt = t - dried, cut = !(dt >= 0 && dt < 0.25) || (dt === 0 && n !== soaked);
    if (cut) for (let i = 1; i <= n; i++) born[i] = -9; else for (let i = soaked + 1; i <= n; i++) born[i] = Math.max(t, i > 1 ? born[i - 1] + 0.15 : t);
    soaked = n; dried = t; for (let i = 1; i <= STEPS; i++) wet[i] = i <= n ? clamp((t - born[i]) / (Stage.calm ? 0.01 : 0.2)) : 0;
  }
  /* the wet edge on its way up through a box: it starts where the page is, and it does not run evenly */
  function tide(g, u, box) {
    const [x0, y0, x1, y1] = box, n = 16, w = x1 - x0 + 24, h = y1 - y0 + 20; g.beginPath(); g.moveTo(x0 - 12, y1 + 12);
    for (let i = 0; i <= n; i++) { const a = i / n, k = clamp(u * 1.55 - 0.42 * a - 0.12 * (0.5 + 0.5 * Math.sin(a * 21 + x0)) * (1 - u) + (i % 3 === 1 ? 0.14 * u : 0)); g.lineTo(x0 - 12 + w * a, y1 + 12 - h * k); } g.lineTo(x1 + 12, y1 + 12); g.closePath();
  }
  /* one color or the other, for lines and small things */
  const dye = (k, a, b) => (wet[k] > 0.5 ? b : a);
  /* a form or a blot whose color is on its way from a to b */
  function dip(g, f, k, a, b, ink, box, warp) {
    const u = wet[k], c = u >= 1 ? b : a; if (f.draw) f.draw(g, c, ink, warp); else f.fill(g, c, warp); if (u <= 0 || u >= 1) return;
    g.save(); (f.mid || f).clip(g, warp); tide(g, u, box); g.fillStyle = b; g.fill(); g.restore();
  }
  /* the same for something baked: two pictures of it */
  function dipped(g, k, a, b, box) { const u = wet[k]; if (u < 1) a.draw(g); if (u <= 0) return; if (u >= 1) { b.draw(g); return; } g.save(); tide(g, u, box); g.clip(); b.draw(g); g.restore(); }

  /* ================================================================ ROOM
     A wall map with the coast in the wrong places, three clocks, and a dotted line that shows how he got to this desk.
     L.room is only the ink, with holes in it. What shows in the holes is painted live underneath, so that it can take color. */
  const DUTCH = -0.05;
  const tilted = (g, fn) => { g.save(); g.translate(0, -180); g.rotate(DUTCH); g.translate(0, 180); fn(); g.restore(); };
  const CLOCKS = [[186, -304, 'LUNCH'], [276, -300, 'HERE'], [318, -196, 'THERE']], SHEET = '-262,-338! -40,-344 420,-336! 412,-180 420,-34! 120,-28 -258,-34! -252,-180';
  /* two continents, an island, and a mistake */
  const LAND = ['-280,-330! -190,-318 -120,-330! -84,-290 -110,-262! -92,-236 -128,-206 -160,-214! -172,-180 -146,-150! -132,-104 -160,-52 -184,-40! -206,-90 -200,-140! -232,-176 -224,-222! -262,-240 -280,-220!',
    '84,-330! 170,-342 260,-326 420,-334! 440,-250 400,-214! 372,-222 356,-186! 330,-206 306,-196! 296,-158 268,-150! 262,-196 232,-206! 216,-168 226,-110 196,-66! 160,-90 156,-150! 120,-162 104,-196! 128,-226 96,-250! 116,-284 76,-300!',
    '320,-120! 366,-136 404,-104! 396,-66 340,-62! 312,-90', '-30,-316! 14,-324 26,-296! 0,-276 -34,-290'];

  function paintRoom(g, v) {
    const hole = (sh) => { g.globalCompositeOperation = 'destination-out'; sh.fill(g, '#000'); g.globalCompositeOperation = 'source-over'; }, frame = (f) => { f.out.fill(g, INK); hole(f.inn); };
    seed(111000); g.fillStyle = INK; g.fillRect(-500, -520, 1000, 1500);
    tilted(g, () => {
      const m = blot(SHEET, { rough: 2, step: 7 }); hole(m);
      g.save(); m.clip(g);
      for (const q of ['-280,-250,1.6 80,-254,2 440,-248,1.6', '-280,-160,1.6 80,-164,2 440,-158,1.6', '-280,-78,1.6 80,-80,2 440,-76,1.6', '-170,-350,1.6 -174,-180,2 -168,-20,1.6', '-60,-350,1.6 -62,-180,2 -58,-20,1.6', '60,-350,1.6 62,-180,2 58,-20,1.6', '176,-350,1.6 180,-180,2 174,-20,1.6', '296,-350,1.6 300,-180,2 294,-20,1.6']) brush(q, { rough: 0.6, step: 9 }).fill(g, INK);
      // the land lies under this. Here is its coast, and the side of it that is in the dark. The very same coast as in buildRoom, line for line
      const keep = BT.Ink.boil; BT.Ink.boil = 0; seed(111600); for (const q of LAND) { const f = form(q, { w: [2.4, 5], rough: 3 }); frame(f); f.within(g, () => { f.inn.fill(g, INK); g.translate(-15, -13); hole(f.inn); }); } BT.Ink.boil = keep;
      for (const q of ['-104,-288 -126,-262', '-106,-240 -140,-208', '-150,-190 -160,-150', '-148,-120 -168,-60', '386,-236 356,-204', '282,-200 276,-160', '214,-150 206,-84', '150,-170 164,-104', '110,-270 116,-240']) feather(q, { n: 6, len: [8, 24], w: 6, dir: Math.PI + 0.5, flat: 1 }).fill(g, INK);
      g.restore();
      for (const q of ['-280,-348,20 80,-354,16 440,-346,20', '-270,-24,12 80,-20,10 440,-26,12']) brush(q, { rough: 1.2 }).fill(g, INK);
      feather('-262,-336 -254,-180 -260,-34', { n: 24, len: [10, 34], w: 9, dir: 0.1, flat: 1 }).fill(g, INK);
      for (const [x, y, name] of CLOCKS) {
        dot(g, x, y, 43, 43, INK); g.globalCompositeOperation = 'destination-out'; dot(g, x, y, 38, 38, INK); g.globalCompositeOperation = 'source-over'; dot(g, x + 1, y + 1, 34, 34, INK); g.globalCompositeOperation = 'destination-out'; dot(g, x, y, 28.6, 28.6, INK); g.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 12; i++) { const q = i / 12 * TAU, k = i % 3 ? 3.4 : 7; g.save(); g.translate(x, y); g.rotate(q); g.fillStyle = INK; g.fillRect(i % 3 ? -1.1 : -1.7, -27.6, i % 3 ? 2.2 : 3.4, k); g.restore(); }
        const z = name.length * 12 + 14; at(g, x, y + 51, hash(x) * 0.05, 1, () => { frame(form(`${-z / 2},-12! ${z / 2},-12! ${z / 2},12! ${-z / 2},12!`, { w: [1.8, 4.2], rough: 0.6 })); say(g, name, 0, 1, 17, 0, INK, 'Display'); });
      }
      // somebody has been looking for him
      at(g, -304, -128, -0.07, 0.9, () => { frame(form('-52,-66! 50,-70! 54,64! -50,68!', { w: [2, 5], rough: 0.8 })); say(g, 'LOST', 0, -46, 33, -0.03, INK, 'Display'); blot('-40,2! -22,-8 -20,-24 0,-31 20,-24 22,-8 40,0! 20,6 -20,8', { rough: 0.6 }).fill(g, INK); blot('-20,8! 20,6! 18,24 0,34 -18,24', { rough: 0.6 }).fill(g, INK); g.fillStyle = PAPER; g.fillRect(-10, 10, 7, 7); g.fillRect(5, 10, 7, 7); say(g, 'says he isnt', 1, 47, 20, -0.03, INK); dot(g, 0, -62, 4, 4, INK); });
      // a shelf for the globe
      brush('-420,-196,14 -300,-192,16 -176,-196,13', { rough: 1 }).fill(g, INK); hole(brush('-420,-203,2 -300,-200,3 -178,-203,2', { rough: 0.6 }));
    });
    seed(111400); g.fillStyle = INK; g.fillRect(-500, 2, 1000, v.b + 20); hole(brush('-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4', { rough: 1.2 }));
    const Q = rnd(27); for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1, y = 16 + Q() * Math.max(60, v.b - 20), x = side * Q.range(240, 420), l = Q.range(50, 150); hole(brush(`${x - l},${y},.2 ${x - l * 0.3},${y + 2},${Q.range(0.8, 1.8)} ${x + l},${y - 1},.2`, { rough: 0.6, step: 9 })); }
  }
  /* there is a door four steps away */
  const ROUTE = [[-226, -60], [-190, -120], [-236, -190], [-160, -230], [-96, -170], [-150, -110], [-70, -60], [20, -100], [-30, -190], [60, -250], [130, -200], [70, -130], [150, -60], [240, -110], [180, -190], [250, -240], [330, -190], [280, -120], [350, -60], [390, -130]];
  function buildRoom() {
    seed(110990); const q = BT.Ink.sample(ROUTE.map(([x, y]) => ({ x, y, w: 0 })), false, 13);
    R = { route: q.filter((_, i) => i % 2 === 0), sprites: [], spin: 0, last: 0 };
    R.stand = F.sprite((g) => { brush('-2,54,8 0,66,9 0,74,8', { rough: 0.4 }).fill(g, INK); form('-30,72! 30,72! 38,84! -38,84!', { w: [2, 4] }).draw(g, INK, PAPER); for (const s of ['-34,-46,4 -64,8,7 -34,62,4']) brush(s, { rough: 0.4 }).fill(g, INK); }, [-72, -56, 60, 90]); R.sprites.push(R.stand);
    seed(111600); R.land = LAND.map((s) => { const f = form(s, { w: [2.4, 5], rough: 3 }); return new BT.Ink.Shape(() => [f.out.v[0]]); }); R.box = [[-290, -340, -70, -30], [70, -350, 440, -50], [306, -140, 410, -50], [-40, -330, 30, -270]];
    L.room = Stage.layer(paintRoom);
  }
  function classroom(g, t, s) {
    worldly = false; soak(s, t); const odd = s.mood === 'rattled' || s.mood === 'hurt' || s.mood === 'crossed' || s.morph ? 1 : 0, lean = kidLean(t, s);
    tilted(g, () => {                                                // what shows through the holes
      g.fillStyle = wet[1] >= 1 ? C.deep : PAPER; g.fillRect(-440, -420, 900, 420); if (wet[1] > 0 && wet[1] < 1) { tide(g, wet[1], [-300, -350, 440, -10]); g.fillStyle = C.deep; g.fill(); }
      R.land.forEach((f, i) => dip(g, f, 2, INK, C.accent, INK, R.box[i]));
      const up = wet[4]; for (const [x, y] of CLOCKS) { dot(g, x, y, 41, 41, up > 0.5 ? C.hot : PAPER); dot(g, x, y, 31, 31, up > 0.5 ? C.pale : PAPER); }
      for (const [x, y, name] of CLOCKS) at(g, x, y + 51, hash(x) * 0.05, 1, () => { const z = name.length * 12 + 17; g.fillStyle = up > 0.5 ? C.pale : PAPER; g.fillRect(-z / 2, -13.5, z, 27); });
      at(g, -304, -128, -0.07, 0.9, () => { g.fillStyle = up > 0.5 ? C.pale : PAPER; g.beginPath(); for (const q of [[-54, -68], [52, -72], [56, 66], [-52, 70]]) g.lineTo(q[0], q[1]); g.fill(); });
    });
    g.fillStyle = dye(5, PAPER, C.hot); g.fillRect(-500, -3, 1000, 420); if (wet[5] > 0 && wet[5] < 0.5) { g.fillStyle = C.hot; g.fillRect(-500, -3, 1000 * wet[5] * 2, 420); }
    lay(g, L.room);
    tilted(g, () => {
      // the dotted line wanders on, and starts again
      const n = R.route.length, u = (t * 9) % (n + 40), from = Math.max(0, u - n - 18) * 3, c0 = dye(4, PAPER, C.pale), c1 = dye(4, INK, C.ink), cx = dye(4, INK, C.hot);
      for (let i = Math.floor(from); i < Math.min(n, u); i++) { const q = R.route[i]; dot(g, q[0], q[1], 5.6, 5.6, c0); dot(g, q[0], q[1], 3.8, 3.8, c1); }
      const z = R.route[Math.min(n - 1, Math.floor(u))]; if (u < n + 18) { for (const [w, c] of [[11.5, c0], [6, cx]]) for (const d of [-1, 1]) line(g, [[z[0] - 9, z[1] - 9 * d, w * 0.7], [z[0], z[1], w], [z[0] + 9, z[1] + 9 * d, w * 0.7]], c); }
      // three clocks, three opinions. lunch is not up for discussion
      CLOCKS.forEach(([x, y], i) => { const h = i === 0 ? 0 : t * (i === 1 ? 0.5 : -1.9) + i, m = i === 0 ? Math.sin(t * 9) * 0.05 : h * 6; for (const [an, l, w] of [[h, 15, 5.6], [m, 23, 3.6]]) line(g, [[x - Math.sin(an) * 4, y + Math.cos(an) * 4, w * 0.6], [x, y, w], [x + Math.sin(an) * l, y - Math.cos(an) * l, w * 0.6]], INK); dot(g, x, y, 3.8, 3.8, INK); });
      at(g, -212, -284, 0.16, 0.92, () => {                          // it turns the wrong way when he is upset
        dot(g, 1, 9.6, 48.6, 49, INK); dot(g, 0, 8, 44, 44, dye(4, PAPER, C.deep)); g.save(); g.beginPath(); g.arc(0, 8, 43, 0, TAU); g.clip(); const w = 150; R.spin += clamp(t - R.last, 0, 0.1) * (odd ? -230 : 26 * (1 - lean)); R.last = t; const o = (R.spin % w + w) % w; g.fillStyle = dye(4, INK, C.accent);
        for (let k = -1; k < 2; k++) { const x = o + k * w - 60; g.beginPath(); g.moveTo(x, -24); g.bezierCurveTo(x + 30, -44, x + 46, -12, x + 30, 0); g.bezierCurveTo(x + 52, 10, x + 20, 34, x + 14, 52); g.bezierCurveTo(x, 26, x - 18, 10, x - 6, -4); g.closePath(); g.fill(); g.beginPath(); g.ellipse(x + 78, 12, 18, 25, 0.4, 0, TAU); g.fill(); }
        g.fillStyle = INK; g.beginPath(); g.moveTo(24, -40); g.quadraticCurveTo(44, 8, 14, 54); g.lineTo(60, 60); g.lineTo(60, -50); g.fill(); g.restore(); R.stand.draw(g);
      });
    });
  }

  /* ================================================================ RHODES
     Head space: 0,0 is between his eyes, which hang at scene -26,-192.
       x y turn size squash   the head                    yaw pitch    where the face points, -1..1: eyes, nose and mouth move over it
       lid bot slant pupil brow mouth   as for any boss: his eyes are round.  glad 1 closed eyes smile   cross 1 they look at the nose
       hat [x, y, turn]       it has a will of its own    jolt   0..1 the corks stand out    crush 0..1 it has been hammered down
       map [x, y, turn]       held 1 his left hand has the edge of it, 0 it stands on the desk      here 0..1 he has turned it over
       hand [x, y] wrist fingers elbow      flag 0..1 how far it is open      over 1 the arm crosses the page      stuck 1 the flag is in the page
       slip 0..1 the hand on the page loses it, and goes down behind      grip drum sweat sink lead shoulders gloom: as for any student */
  const CLOSED = { curl: [0.86, 0.9, 0.94, 0.98], spread: 0, thumb: 0.5, tuck: 0.5, lean: 0 };
  const KID = {
    rest: {
      x: 0, y: 0, turn: 0.05, yaw: 0, pitch: 0, size: 1, squash: 0, lid: [0.28, 0.08], bot: [0.12, 0.05], slant: 0.06, pupil: [0.36, 0.36], brow: [[-3, 0.2], [14, -0.12]], glad: 0, cross: 0,
      mouth: { w: 40, l: 4, r: -13, top: 3, open: 13, skew: 0.35, tooth: 13, low: 0, grit: 0, tongue: 0, lip: 7 }, puff: 0, hat: [0, 0, 0], jolt: 0, gloom: 0, crush: 0,
      map: [40, -25, 0.03], held: 1, here: 0, hand: [206, -58], wrist: -0.42, fingers: CLOSED, elbow: [276, 58], flag: 0, pole: 0, over: 0, stuck: 0, slip: 0, grip: 0, drum: 1, sweat: 0, sink: 0, lead: [0, 0, 0], shoulders: 0,
    },
    /* The small things nobody asked him to do. Between them he is only proud */
    idle: (mt, t, s) => {
      const [n, u] = kidTurn(t), k = s.calm ? 0 : hump(u, 0, 0.22, 1.5, 1.8) * smooth(0.7, 1.1, mt);
      if (k < 0.01) return {};
      if (n === 0) return { turn: 0.05 + 0.5 * k, x: 10 * k, y: 12 * k, pitch: 0.7 * k, lead: [-0.1, 0.95, k], lid: [0.12, 0.3], brow: [[lerp(-3, 10, k), 0.1], [14, -0.3]], mouth: { w: lerp(40, 20, k), l: 4 - 3 * k, r: lerp(-13, 2, k), top: 3, open: lerp(13, 5, k), skew: 0.35, tooth: 13 * (1 - k) }, map: [40, -25 - 10 * k, 0.03 - 0.16 * k * Math.sin(u * 7)] };       // perhaps it makes more sense from over here
      if (n === 1) return { lead: [lerp(-0.9, 0.9, smooth(0.3, 1.5, u)), -0.25, k], yaw: lerp(-0.7, 0.8, smooth(0.35, 1.6, u)) * k, lid: [0.05, 0.05], brow: [[8 * k, 0], [14, -0.12]], drum: 2.4 };       // is somebody following him
      if (n === 2) { const tip = hump(u, 0.35, 0.5, 0.9, 1.05); return { hat: [0, 24 * hump(u, 0, 0.7, 0.78, 0.86) - 16 * tip, -0.1 * k], y: 6 * k - 16 * tip, turn: 0.05 - 0.1 * tip, lead: [0.1, -0.9, k * 0.9], mouth: { w: lerp(40, 15, tip), l: 4, r: lerp(-13, 3, tip), top: 3, open: lerp(13, 9, tip), skew: 0.5, tooth: 13 * (1 - tip) }, brow: [[lerp(-3, 8, k), 0.2], [16, -0.12]] }; }       // the hat comes down. he blows it up again
      return { yaw: 0.5 * k, turn: 0.05 + 0.08 * k, lead: [0.8, 0.35, k], map: [40, -25 - 26 * k, 0.03 + 0.05 * k], brow: [[4 * k - 3, 0.2], [14 + 8 * k, -0.2]], drum: 3 };       // he folds a corner of it down. there was a country there
    },
    /* he has a flag for this. it takes him a moment to find it */
    smug: (mt, t) => ({
      x: -8, y: track(mt, [[0, 0], [0.13, 12], [0.3, -14, 1], [0.6, -8]]), turn: -0.12, yaw: -0.25, pitch: -0.4, lid: [track(mt, [[0.12, 0.4], [0.2, 1]]), 0.5], bot: [0, 0.16], slant: -0.1, lead: [0.35, 0.4, 0.8], brow: [[6, -0.2], [19, -0.2]], mouth: { w: 50, l: -8, r: -17, top: 2, open: 26, skew: 0.1, tooth: 15 }, hat: [0, -4, -0.04],
      map: [30, 6, -0.05], held: 0, hand: track(mt, [[0, [186, -26]], [0.13, [168, 44]], [0.17, [160, 46]], [0.32, [122, -96], 1], [0.5, [126, -84]]]), wrist: -0.12 + Math.sin(t * 5.2) * 0.13 * smooth(0.3, 0.5, mt), fingers: F.hand.fist, elbow: [238, 24], flag: smooth(0.24, 0.4, mt), drum: 0, shoulders: -5,
    }),
    /* He tests the wind. indoors. Or he looks for himself on the map. He is good at both */
    think: (mt, t, s, n) => (n % 2 ? {
      x: 4, y: -2, turn: 0.13, yaw: 0.45, pitch: -0.5, lid: [0.08, 0.22], bot: [0, 0.12], slant: 0, lead: [0.75, -0.75, 0.95], brow: [[17, -0.2], [2, 0.4]], mouth: { w: 17, l: 1, r: -2, top: 2, open: 4, skew: 0.8, tooth: 0, lip: 8 }, hat: [0, 0, 0.03],
      map: [34, 2, -0.04], held: 0, hand: [174, -148], wrist: -0.05 + Math.sin(t * 3.1) * 0.09, fingers: F.hand.point, elbow: [240, 12], drum: 2.2,
    } : {
      x: 10, y: 6, turn: 0.02, yaw: Math.sin(mt * 6) * 0.55, pitch: 0.8, lid: [0.3, 0.22], bot: [0.2, 0.16], slant: 0.1, pupil: [0.3, 0.3], lead: [Math.sin(mt * 6 + 0.5) * 0.9, 0.9, 0.95], brow: [[-4, 0.5], [6, 0.1]], mouth: { w: 14, l: 2, r: 1, top: 2, open: 3, skew: -0.6, tooth: 0, lip: 8 },
      map: [38, -76, 0.02 + Math.sin(mt * 6) * 0.03], drum: 2.6, shoulders: -4,
    }),
    /* recalculating */
    rattled: (mt, t) => ({
      x: -4, y: track(mt, [[0, -22], [0.16, -10]]), turn: -0.04 + Math.sin(t * 34) * 0.01, yaw: 0.6 * Math.sin(mt * 8.6) * smooth(0.3, 0.5, mt), lid: [-0.1, -0.1], bot: [0, 0], slant: -0.3, pupil: [0.14, 0.16], lead: [Math.sin(mt * 8.6 + 0.4) * 0.9, 0.2, 0.9 * smooth(0.3, 0.42, mt)], brow: [[26, -0.6], [30, -0.65]],
      mouth: { w: 34, l: 12, r: 10, top: 0, open: 20 + Math.sin(t * 27) * 2, grit: 1, skew: 0, tooth: 12 }, hat: [0, track(mt, [[0, -46], [0.2, -34], [0.42, -14, 1], [0.52, -22], [0.66, -16]]), 0.07], jolt: 1 - 0.55 * smooth(0.3, 0.8, mt),
      map: [58, 20, 0.34], held: 0, hand: [184 + Math.sin(t * 38) * 2.5, -132], wrist: 0.2 + Math.sin(t * 31) * 0.03, fingers: F.hand.open, elbow: [250, 12], sweat: 1, grip: 1, drum: 0, shoulders: -10,
    }),
    /* driven into the ground like a tent peg. the compass has always wanted to be an eye */
    hurt: (mt, t, s) => { const f = kidHit(mt, s), hold = 0.4 + 0.26 * f, z = 1 - smooth(hold, hold + 0.12, mt), u = Math.max(0, mt - hold), b = u ? Math.cos(u * 21) * Math.exp(-u * 7) : 1, up = smooth(hold, hold + 0.1, mt); return {
      x: -10, y: lerp(-2, 22 + 8 * f, b), turn: -0.05 - 0.06 * f * z, squash: (0.13 + 0.11 * f) * b, crush: (0.5 + 0.5 * f) * z, lid: [lerp(0.6, 1, z), lerp(0.2, 1, z)], pupil: [0.2, 0.2], slant: -0.3, brow: [[2, -0.4], [18, -0.5]], mouth: { w: 47 + 8 * f * z, l: lerp(8, 13, z), r: lerp(6, 11, z), top: lerp(0, -8, z), open: lerp(16, 34 + 10 * f, z), grit: 1, skew: 0, tooth: 13 }, hat: [0, lerp(14, 74, z) - 26 * hump(u, 0, 0.1, 0.14, 0.34), lerp(-0.16, 0.03, up)], jolt: 1,
      map: [66, 84, 0.24], held: 0, hand: [186, -122], wrist: 0.34 + Math.sin(t * 40) * 0.05 * z, fingers: F.hand.open, elbow: [252, 20], sweat: 0.4, grip: 1, drum: 0, shoulders: 10 * z, lead: [0, 0.3, 0.7],
    }; },
    /* for the first time all year he knows exactly where he is */
    dread: (mt, t) => ({
      x: -34, y: -4, turn: -0.07, yaw: 0.35, lid: [-0.1, -0.1], bot: [0, 0], slant: -0.35, pupil: [0.15, 0.17], brow: [[25, -0.6], [29, -0.65]], mouth: { w: 22, l: 10, r: 9, top: 0, open: 12 + Math.sin(t * 29) * 1.5, grit: 1, skew: 0, tooth: 8 }, hat: [0, -18, 0.05], jolt: 0.5,
      map: [100 + Math.sin(t * 36) * 1.6, -104, 0.05 + Math.sin(t * 33) * 0.012], here: 1, lead: [0.25, 0.42, 0.7], elbow: [268, 66], sweat: 1, grip: 1, drum: 0, shoulders: -10,
    }),
    windup: (mt, t) => { const k = smooth(0, 0.8, mt), j = Stage.calm ? 0 : k; return {
      x: -10, y: 14, turn: 0.07, pitch: 0.3, size: 1.05, lid: [0.34, 0.32], bot: [0.12, 0.12], slant: 0.46, pupil: [0.18, 0.18], lead: [0, 0.35, 0.5], brow: [[-8, 0.8], [-8, 0.8]], gloom: 1, mouth: { w: 52, l: -6, r: -12, top: 2, open: 24, grit: 1, skew: 0, tooth: 14 }, hat: [0, 14, 0], jolt: 0.25 * k,
      map: [34, 40, 0.02], held: 0, hand: [186 + Math.sin(t * 46) * 1.8 * j, -164 + Math.sin(t * 41) * 1.8 * j], wrist: -0.62, fingers: F.hand.fist, elbow: [250, -20], flag: smooth(0.1, 0.3, mt), grip: 1, drum: 0, shoulders: -10,
    }; },
    /* annexed */
    attack: (mt) => ({
      x: track(mt, [[0, -10], [0.24, 14], [0.33, -18, 1], [1, 0]]), y: track(mt, [[0, 14], [0.24, -18], [0.33, 28, 1], [0.5, 22], [1, 0]]), size: track(mt, [[0, 1.05], [0.24, 1], [0.33, 1.16, 1], [0.5, 1.12], [1, 1]]), turn: track(mt, [[0, 0.07], [0.24, 0.2], [0.33, -0.1, 1], [1, -0.05]]), yaw: track(mt, [[0.24, 0], [0.33, 0.6, 1], [1, 0.1]]),
      lid: [track(mt, [[0.8, 0], [1.05, 0.4]]), track(mt, [[0.8, 0], [1.05, 0.4]])], slant: track(mt, [[0.5, 0.4], [1, 0]]), pupil: [0.18, 0.2], brow: [[track(mt, [[0.5, 0], [1, 12]]), track(mt, [[0.5, 0.7], [1, -0.1]])], [track(mt, [[0.5, 0], [1, 16]]), track(mt, [[0.5, 0.7], [1, -0.1]])]], gloom: track(mt, [[0.2, 1], [0.34, 0]]), mouth: { w: 48, l: track(mt, [[0.5, 2], [1, -8]]), r: track(mt, [[0.5, 0], [1, -12]]), top: track(mt, [[0.5, -6], [1, 0]]), open: track(mt, [[0, 26], [0.24, 34], [0.33, 50, 1], [1, 22]]), tooth: 15, low: track(mt, [[0.5, 7], [1, 0]]), tongue: track(mt, [[0.5, 1], [1, 0]]) }, hat: [0, track(mt, [[0.24, 0], [0.36, -30, 1], [0.6, 4], [0.8, 0]]), 0.05], jolt: track(mt, [[0.24, 0.3], [0.34, 1, 1], [0.9, 0]]),
      map: [30, 60, 0.05], held: 0, hand: track(mt, [[0, [186, -164]], [0.24, [206, -206]], [0.33, [141, -44], 1], [0.62, [141, -42]], [0.78, [160, -88]], [1.05, [170, -40]]]), pole: track(mt, [[0.24, 0], [0.32, 1, 1]]), wrist: track(mt, [[0, -0.62], [0.24, 0.1], [0.33, -1.12, 1], [0.62, -1.08], [1.05, -0.9]]), fingers: mt < 0.64 ? F.hand.fist : mix(F.hand.fist, F.hand.open, smooth(0.64, 0.74, mt)), elbow: track(mt, [[0.2, [250, -20]], [0.33, [262, -8], 1], [0.62, [262, -4]], [1.05, [256, 30]]]), flag: 1, stuck: smooth(0.32, 0.34, mt), over: mt > 0.3 && mt < 0.84 ? 1 : 0, grip: 1, drum: 0, shoulders: -8,
    }),
    /* that is not a country. that is a square */
    roar: (mt, t) => ({
      x: -6, y: -6 + Math.abs(Math.sin(t * 13)) * -9, turn: -0.15 + Math.sin(t * 6.5) * 0.045, yaw: -0.2, pitch: -0.5, size: 1.04, lid: [1, 1], bot: [0, 0], glad: 1, slant: -0.1, brow: [[15, -0.3], [17, -0.3]], mouth: { w: 56, l: -9, r: -13, top: 0, open: 52 + Math.sin(t * 26) * 7, tooth: 16, low: 0, tongue: 1 }, hat: [0, -14 + Math.abs(Math.sin(t * 13)) * -8, -0.06], jolt: 0.45,
      map: [30, 22, -0.05], held: 0, hand: [176, -112 + Math.sin(t * 13) * 5], wrist: -2.2 + Math.sin(t * 13) * 0.08, fingers: F.hand.point, elbow: [262, -96], grip: 1, drum: 0, shoulders: -10 + Math.abs(Math.sin(t * 13)) * -6,
    }),
    /* Your line goes right across it. He looks at it. He has never been so insulted, and he has been to Customs */
    crossed: (mt, t) => { const j = 1 - smooth(0.1, 0.3, mt), z = track(mt, [[0, 0], [0.1, 1, 1], [0.26, 0.16], [0.36, 0]]); return {
      x: -8 + 34 * z, y: -4 + 20 * z, turn: -0.03 + 0.2 * z, yaw: 0.8 * z, pitch: -0.1 + 0.5 * z, squash: 0.06 * z, lid: [lerp(-0.1, 0.2, 1 - j), lerp(-0.1, 0.02, 1 - j)], bot: [0.14 * (1 - j), 0.05], slant: 0.05, pupil: [0.24, 0.24], cross: 1, brow: [[lerp(10, -5, 1 - j), 0.35], [26, -0.35]], mouth: { w: lerp(30, 13, 1 - j), l: 5, r: lerp(8, 2, 1 - j), top: 1, open: lerp(16, 3, 1 - j), skew: -0.5, tooth: 8 * j, grit: j, lip: 8 }, puff: 1 - j, hat: [24, -8, 0.3], jolt: j,
      map: [34, 50, 0.1], held: 0, hand: [58, -30], wrist: -1.12, fingers: { curl: [0.06, 0.08, 0.12, 0.2], spread: 0.35, thumb: -0.75, tuck: 0.2, lean: 0 }, elbow: [214, 26], sweat: 0, grip: 1, drum: 0, shoulders: -8 + 10 * z,
    }; },
    /* He goes down with it. the salute is excellent. the hat goes last. And then he has to know */
    dying: (mt, t) => { const k = smooth(0.52, 1.35, mt), q = Math.sin(t * 27) * (1 - k), snap = clamp(mt / 0.12), peek = hump(mt, 2.3, 2.5, 3.5, 3.62); return {
      x: 0, y: -8 * snap, turn: 0.04 - 0.05 * k, pitch: -0.3 * (1 - k), lid: [0.1, 0.06], bot: [0.16, 0.16], slant: -0.6, pupil: [0.3, 0.32], lead: [lerp(0.1, Math.sin(mt * 5), peek), lerp(-0.7, 0.4, peek), 0.85], brow: [[24, -0.8], [26, -0.85]], mouth: { w: 25, l: 14 + q, r: 13 - q, top: 0, open: 8 + Math.abs(q) * 2, tooth: 0, grit: 0, tongue: 0 }, hat: [0, 0, 0.02], jolt: 0,
      map: [30, 34 + 90 * k, 0.1], held: 0, hand: [138, lerp(-120, -222, snap) + 60 * smooth(1.7, 2.1, mt)], wrist: -1.12, fingers: { curl: [0, 0, 0.02, 0.04], spread: 0, thumb: 0.5, tuck: 0.3, lean: 0 }, elbow: [246, -116 + 40 * k + 80 * smooth(1.7, 2.1, mt)], sweat: 0, drum: 0, sink: 250 * k * k - 92 * peek, slip: smooth(0.62, 1.12, mt), shoulders: -6 * (1 - k), crush: 0,
    }; },
  };
  const KID_HOW = { idle: [0.42, 0.05, 1.5], smug: [0.3, 0, 1.2], think: [0.36, 0.09, 1.7], rattled: [0.1, 0, 1.6, 0.4], hurt: [0.05, 0, 0, 0.2], dread: [0.15, 0, 1.6, 0.6], windup: [0.5, 0.12, 1.2], attack: [0.08, 0, 0, 0.2], roar: [0.3, 0.14, 2.2], crossed: [0.05, 0, 0, 0.2], dying: [0.13, 0, 0.6, 0.5] };
  const KID_LATE = { lead: 0, pupil: 0, lid: 0, bot: 0, slant: 0, brow: 0.02, glad: 0.02, yaw: 0.03, pitch: 0.03, x: 0.045, y: 0.045, turn: 0.045, size: 0.045, mouth: 0.05, puff: 0.05, gloom: 0.05, shoulders: 0.08, hand: 0.05, elbow: 0.07, wrist: 0.09, fingers: 0.07, map: 0.05, hat: 0.1, jolt: 0.09, flag: 0.08 };
  const KID_ARMS = { hand: [0.2, -0.1] };
  const kidHit = force(), kidTurn = turns(5.3, 4, 2.4);
  /* the unsettling one: the corks stop, and then they all hang the wrong way */
  const kidLean = (t, s) => (s.mood === 'idle' && !s.morph && !s.calm ? F.beat(t, 10.6, 3.2, 0.26, 0.1, 5.7) * (1 - clamp(s.hurt * 2)) : 0);

  const PALE = { fill: PAPER, ink: INK, nail: PAPER, hi: PAPER }, LIT = { fill: C.pale, ink: INK, nail: PAPER, hi: PAPER };
  const HEAD = [-112, -84, 112, 112];
  function buildRhodes() {
    seed(110100); K = { pose: acting(KID, KID_HOW, KID_LATE, KID_ARMS), look: F.gaze(230), sprites: [], late: [], yaw: swing(150, 21), hatY: swing(330, 13), hatA: swing(230, 11), corkX: swing(80, 3.4), mapY: swing(300, 15), mapA: swing(190, 8), nerve: swing(60, 15), eerie: swing(90, 19), limp: swing(80, 9), strap: swing(140, 7) };
    const bake = (draw, box, o) => { const q = F.sprite(draw, box, o); K.sprites.push(q); return q; };
    /* the second picture of something, for when the color has come. Nobody paints it before that */
    const later = (draw, box, o) => { const keep = BT.Ink.queue, born = keep && keep.born; if (born) keep.born = null; const q = F.sprite(draw, box, o); if (born) keep.born = born; K.late.push(q); return q; };
    K.face = form('-102,-60! -108,-20 -104,14 -98,44 -78,72 -44,92 -6,98 36,94 74,76 98,46 106,14 108,-22 102,-60! 0,-80', { w: [1.6, 5.4], shade: 0.7 });
    K.shade = blot('112,-60! 92,-30 98,-4 80,18 88,44 60,74 44,104! 130,104! 130,-60!', { rough: 0.9 }); K.shadeFe = feather('94,-30 98,-4 80,18 88,44 60,74', { n: 16, len: [8, 26], w: 5, dir: Math.PI + 0.2 });
    K.under = blot('-130,-90! 130,-90! 116,-38! 96,-30 70,-40! 44,-28 16,-40! -14,-28 -42,-40! -70,-28 -96,-38! -114,-30!', { rough: 0.9 });       // the shadow of the brim
    K.gloom = blot('-130,-90! 130,-90! 118,18! 92,28 74,12! 52,32 30,14! 8,32 -14,14! -38,32 -60,14! -84,28 -118,12!', { rough: 1 });
    // he fell asleep on the bus with his sunglasses on
    K.burn = merge(hatch('-104,20! -72,36 -30,30 -26,44 -60,62 -90,54!', { a: -0.9, s: 7, w: 2.6 }), hatch('28,42! 34,30 72,34 92,20 84,52 52,64!', { a: -0.9, s: 7, w: 2.6 }));
    K.red = blot('-124,8! -104,6 -72,20 -40,16 -14,2! 14,2! 42,18 74,20 104,6 124,8! 116,40 96,54 70,50 46,56 28,46 14,52 0,48 -16,54 -30,46 -50,58 -74,50 -98,56 -118,42', { rough: 1 });
    K.line = all(['-108,16,.6 -72,34,2.8 -34,28,1', '30,28,1 70,34,2.8 100,18,.6'], brush, { rough: 0.5 });
    K.nose = form('-13,2 -24,20 -26,36 -12,46 2,44 16,46 28,34 24,18 13,2 0,-6', { w: [1.6, 5], shade: 0.7, rough: 0.6 }); K.noseSh = blot('8,0! 14,20 12,34 18,48! 40,40! 30,0!', { rough: 0.5 });
    K.zinc = form('-36,16! -14,8 14,8 36,16! 34,28 12,24 -12,24 -36,30!', { w: [1.6, 3.4], rough: 0.8 });
    K.hair = all(['-96,-56! -132,-52 -146,-34! -126,-36 -142,-14! -118,-20 -126,4! -100,-6!', '96,-56! 132,-54 148,-38! 128,-38 144,-18! 120,-22 128,2! 100,-6!'], blot, { rough: 0.8 });
    K.hairLn = all(['-108,-46,.6 -122,-38,3 -134,-30,.6', '-108,-30,.6 -120,-22,2.8 -130,-14,.6', '110,-48,.6 124,-42,3 136,-36,.6', '110,-32,.6 122,-26,2.8 132,-20,.6'], brush, { rough: 0.4 });
    K.ear = form('0,-26 20,-34 36,-18 32,10 16,26 0,26! -6,4', { w: [1.8, 4.6], shade: 0.6 }); K.earLn = brush('6,-14,1 22,-18,3.4 20,4,3.4 8,10,1', { rough: 0.4 });
    // the hat
    K.brim = form('-186,20! -150,-16 -90,-38 0,-46 90,-40 152,-18 192,16! 130,24 66,12 0,16 -66,12 -130,26', { w: [2.4, 5.6], shade: 1.4, rough: 0.8 });
    K.brimLn = pulls(['-154,-4,5 -108,-20,12 -60,-26,5|5', '80,-26,5 122,-16,10 160,2,4|4'], 1.8); K.brimSh = blot('-192,24! -150,4 -96,-6! -60,8 -20,-8! 20,6 64,-10! 110,4 150,-8! 200,14! 150,40! -150,40!', { rough: 1 });
    K.crown = form('-108,-30! -120,-90 -104,-150 -66,-178 -30,-182! 2,-166 36,-184! 74,-176 110,-146 122,-88 108,-30! 0,-44', { w: [2.4, 4], shade: 1.2, rough: 0.8, step: 6 }); K.crownLn = pulls(['-96,-70,5 -100,-110,12 -80,-150,5|6', '0,-150,4 -6,-120,9 0,-96,4|4', '80,-150,5 100,-116,10 98,-76,5|5'], 2);
    K.crownSh = blot('130,-20! 40,-40! 58,-70 46,-96! 64,-120 40,-150! 30,-190! 130,-190!', { rough: 1.1 }); K.crownFe = feather('44,-44 58,-70 46,-96 62,-120 42,-150', { n: 12, len: [10, 30], w: 8, dir: Math.PI });
    K.band = form('-110,-66! 0,-82 111,-64! 109,-34! 0,-50 -109,-36!', { w: [1.8, 3.6], rough: 0.6 }); K.bandSh = blot('60,-84! 74,-60 62,-30! 130,-20! 130,-90!', { rough: 0.8 });
    const cork = (c) => (g) => { form('-8,0! 8,0! 10,20! -10,20!', { w: [1.8, 4], rough: 0.5, seed: 110300 }).draw(g, c, INK); for (const [x, y] of [[-3, 6], [4, 10], [-2, 15]]) dot(g, x, y, 1.4, 1.4, INK); g.fillStyle = INK; g.fillRect(3.4, 2, 6, 17); };
    K.cork = bake(cork(PAPER), [-15, -4, 16, 26]); K.corkC = later(cork(C.hot), [-15, -4, 16, 26]);
    K.corks = [[-182, 16, 26], [-154, 20, 46], [-126, 20, 30], [128, 18, 30], [156, 18, 46], [186, 12, 26]];
    K.badge = bake((g) => { dot(g, 1, 1.4, 26, 26.4, INK); dot(g, 0, 0, 21.4, 21.4, PAPER); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; dot(g, Math.sin(a) * 16.5, -Math.cos(a) * 16.5, i % 2 ? 1.1 : 2.2, i % 2 ? 1.1 : 2.2, INK); } }, [-28, -28, 29, 30], { still: true });
    // the shirt has more pockets than he has things
    K.torso = form('-184,60! -174,0 -140,-46 -86,-66 0,-72 86,-66 144,-46 180,0 194,60!', { w: [2, 3] }); K.torsoSh = blot('20,-90! 44,-40 26,-14! 60,10 44,70! 220,70! 220,-90!', { rough: 1.2 }); K.neck = blot('-54,-120! -58,-60! 62,-60! 58,-120!');
    K.scarf = form('-74,-74! -30,-60 30,-60 78,-76! 84,-46 40,-28 20,-26! 34,14! 4,2! -14,20! -14,-26! -46,-30 -80,-46', { w: [2, 5.4], shade: 1, rough: 0.8 }); K.scarfLn = all(['-60,-60,.6 -26,-44,3 0,-36,1', '64,-62,.6 34,-46,3 8,-38,1', '4,-30,1 10,-14,3 16,2,.6'], brush, { rough: 0.4 });
    K.pocket = all(['-140,-14,2 -96,-10,3 -94,30,2', '-142,2,2 -118,6,3 -96,2,2', '-160,-20,1 -168,20,3 -164,60,1'], brush, { rough: 0.6 });
    // the map. it is the right way up for somebody
    const map = (sea, land, text) => (g) => {
      seed(110450); const top = [-168, -100, -34, 34, 102, 168], yy = [-6, 12, -8, 12, -8, 6], P = top.map((x, i) => `${x},${-66 + yy[i]}!`).join(' ') + ' ' + top.slice().reverse().map((x, i) => `${x * 1.02},${70 + yy[5 - i]}!`).join(' '), f = form(P, { w: [2.4, 6.6], rough: 0.8, shade: 1.1 });
      f.draw(g, sea, INK);
      f.within(g, () => {
        g.save(); g.rotate(Math.PI);
        for (const q of ['-160,30! -118,46 -76,30! -90,8 -66,-6! -84,-40 -112,-50! -132,-20 -160,-16!', '76,52! 110,60 160,44! 160,-10 120,-22! 108,8 84,10! 88,34 70,38!']) { const w = form(q, { w: [2, 4], rough: 2.4 }); w.draw(g, land, INK); if (land !== INK) w.within(g, () => { g.fillStyle = INK; g.fillRect(-200, -80, 90, 60); g.fillRect(118, -60, 70, 74); }); }
        const J = BT.Ink.sample([[-140, -10], [-100, 4], [-72, 54], [-48, -14], [0, -34], [50, -20], [74, 20], [130, 20]].map(([x, y]) => ({ x, y, w: 0 })), false, 8); J.forEach((q, i) => { if (i % 2) { dot(g, q[0], q[1], 4.2, 4.2, sea === PAPER ? PAPER : C.pale); dot(g, q[0], q[1], 2.8, 2.8, INK); } });
        for (const d of [-1, 1]) { line(g, [[120, 20 - 11 * d, 8], [130, 20, 9], [140, 20 + 11 * d, 8]], sea === PAPER ? PAPER : C.pale); line(g, [[122, 20 - 9 * d, 4], [130, 20, 5], [138, 20 + 9 * d, 4]], text); }
        form('-54,2! 62,-3! 64,57! -56,61!', { w: [1.4, 3], rough: 1.2 }).draw(g, sea === PAPER ? PAPER : C.pale, sea === PAPER ? PAPER : INK); say(g, 'MAP', 3, 38, 42, -0.05, text, 'Display'); say(g, 'of somewhere', 5, 11, 19, -0.04, INK, 'Hand');
        g.restore();
        for (const [i, x] of [-100, -34, 34, 102].entries()) { brush(`${x},-90,2 ${x + 1},0,3.4 ${x},90,2`, { rough: 0.6 }).fill(g, INK); if (i % 2 === 0) feather(`${x + 2},-70 ${x + 2},0 ${x + 2},76`, { n: 15, len: [8, 26], w: 6, dir: 0.06, flat: 1 }).fill(g, INK); }
      });
    };
    K.map = bake(map(PAPER, INK, INK), [-184, -92, 188, 98]); K.mapC = later(map(C.deep, C.accent, C.hot), [-184, -92, 188, 98]);
    const here = (sea, land) => (g) => {                             // four folds, one road, one X
      seed(110700); const top = [-104, -36, 36, 104], yy = [-4, 10, -6, 6], P = top.map((x, i) => `${x},${-74 + yy[i]}!`).join(' ') + ' ' + top.slice().reverse().map((x, i) => `${x},${74 + yy[3 - i]}!`).join(' '), f = form(P, { w: [2.8, 7], rough: 0.8, shade: 1.1 }); f.draw(g, sea, INK);
      f.within(g, () => {
        blot('-120,-90! -120,-20! -96,-30 -84,-52 -58,-58 -46,-90!', { rough: 2 }).fill(g, land); blot('120,90! 120,46! 96,54 84,90!', { rough: 2 }).fill(g, land);
        for (const x of [-36, 36]) brush(`${x},-90,1.6 ${x + 1},0,3 ${x},90,1.6`, { rough: 0.6 }).fill(g, INK);
        const J = BT.Ink.sample([[-98, 34], [-80, 2], [-58, 26], [-38, 2]].map(([x, y]) => ({ x, y, w: 0 })), false, 7); J.forEach((q, i) => { if (i % 2) dot(g, q[0], q[1], 3.8, 3.8, INK); });
        say(g, 'YOU ARE', 22, -47, 27, 0.02, INK, 'Display'); say(g, 'HERE', -34, 55, 27, -0.02, INK, 'Display');
      });
      for (const [k, c] of [[24, sea], [15, '#1729b4']]) for (const d of [-1, 1]) line(g, [[12 - 34 * d, -24, k * 0.8], [12, 10, k], [12 + 35 * d, 46, k * 0.7]], c);
    };
    K.here = bake(here(PAPER, INK), [-116, -90, 116, 92], { still: true }); K.hereC = later(here(C.pale, C.accent), [-116, -90, 116, 92], { still: true });
    // the hand that has the edge of the map: what is seen of it behind the paper
    K.heel = form('-12,-40 8,-48 30,-43 46,-22 49,6 38,32 16,43 -8,38! 2,0', { w: [1.8, 5], shade: 0.8, rough: 0.6 }); K.heelSh = blot('52,-30! 30,-8 34,12 14,24 4,52! 60,52!', { rough: 0.8 }); K.heelLn = all(['8,-30,.6 22,-25,3 30,-14,.8', '9,-11,.6 24,-7,3 31,2,.8', '8,8,.6 20,12,2.6 26,18,.8'], brush, { rough: 0.4 });
    K.palm = form('-27,4 -31,-26 -28,-54! -10,-64 10,-63 27,-52! 30,-28 25,4 12,14 -12,14', { w: [1.6, 5], shade: 0.9, rough: 0.5 }); K.palmSh = blot('34,-62! 17,-46 20,-28 8,-10 12,18! 46,24! 46,-62!', { rough: 0.8 });
    K.plaster = form('-22,-11! 20,-13! 22,9! -21,12!', { w: [2, 4], rough: 0.5, seed: 110400 });
  }

  /* everything that has to know about everything else, worked out once a frame: where the head is, what swings behind it, where the map and the hand have got to */
  function rig(s, t) {
    const p = K.pose(s, t); if (K.r && K.r.p === p) return K.r;
    const cut = K.pose.cut, calm = s.calm ? 0 : 1, lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, hit = slam(s.morph || 0), open = 1 - lit;
    const lean = clamp(K.eerie(kidLean(t, s), t, cut)), load = clamp(K.nerve(s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0, t, cut));
    const breath = Math.sin(t * 1.6) * (1 - lean), sway = (Math.sin(t * 0.9) + 0.6 * Math.sin(t * 0.37 + 1)) * (1 - lean) * (1 - p.sink / 250);
    /* the page is loaded. First he only looks. Then the smile stays where it is and he goes away from behind it. At the end he hides behind a country */
    const l1 = smooth(0.12, 0.34, load), l2 = smooth(0.4, 0.68, load), l3 = smooth(0.7, 1, load), every = lerp(2.7, 1.3, load), g0 = ((t + 0.3) % every) / every, peek = l1 * hump(g0, 0, 0.05, lerp(0.2, 0.55, load), lerp(0.28, 0.62, load)), shiver = l3 * calm;
    const see = K.look(s, t, -26, -192), away = l1 * (1 - peek) * 0.85, w = p.lead[2];
    const lx = lerp(lerp(lerp(see.x, 0.5, away), 0.35, peek), p.lead[0], w * (1 - l1)), ly = lerp(lerp(lerp(see.y, -0.45, away), 1, peek), p.lead[1], w * (1 - l1));
    const across = s.cross > 0 && s.cross < 1 && s.mood !== 'crossed' ? 1 : 0, look = { x: (across ? lerp(-1, 1, s.cross) : lx) * open, y: lerp(across ? lerp(-0.9, 0.9, s.cross) : ly, 0.3, lean) * open };
    const yaw = clamp(K.yaw((p.yaw + look.x * 0.42 - 0.3 * l3) * open * (1 - lean), t, cut), -1.2, 1.2), pitch = clamp((p.pitch + look.y * 0.18) * open, -1, 1.2);
    const hx = -26 + p.x + sway * 4 - 24 * l3 + noise1(t * 26, 5) * 1.6 * shiver, hy = -192 + p.y - breath * 1.8 + lean * 6 - s.beat * 3 + p.sink + 7 * l3, sq = p.squash + hit * 0.1, size = 1.05 * p.size * (1 + lean * 0.07 - blow * 0.04 - 0.035 * l3), turn = p.turn * open + sway * 0.022 + lean * 0.05 - 0.13 * l3 + 0.03 * l2;
    const lagY = clamp(K.hatY(hy, t, cut) - hy, -30, 12) * (1 - p.crush) * (1 - clamp(p.sink / 60)), lagA = clamp(K.hatA(turn, t, cut) - turn, -0.3, 0.3);
    const up = -62 + p.hat[1] + lagY + hit * 40, c = Math.cos(turn), d = Math.sin(turn), stay = Math.max(0, p.sink - 176), hat = { x: hx + (c * (p.hat[0] + yaw * 3) - d * up) * size, y: hy + (d * p.hat[0] + c * up) * size - stay, a: turn + p.hat[2] + lagA };       // when he goes, it stops at the edge of the desk
    const rimX = hat.x + hat.a * 90, cork = clamp((rimX - K.corkX(rimX, t, cut)) * 0.03, -1, 1);
    /* the map. held, it goes where the hand goes; let go of, it drops onto the desk and rocks */
    const held = clamp(p.held), hide = l3 * held, ty = p.map[1] + Math.sin(t * 1.6 + 0.7) * 1.8 * held + p.sink * 0.4 - 66 * hide + noise1(t * 31, 9) * 1.4 * shiver, my = held > 0.5 && !cut ? lerp(K.mapY(ty, t, cut), ty, 0.55) : K.mapY(ty, t, cut), mx = p.map[0] - 16 * hide, ma = K.mapA(p.map[2] + Math.sin(t * 0.9) * 0.012 + 0.03 * hide, t, cut) + clamp((ty - my) * 0.004, -0.12, 0.12);
    const over2 = smooth(0, 1, clamp(p.here)), wide = Math.max(0.05, Math.abs(Math.cos(over2 * Math.PI))), half = p.here > 0.5 ? 104 : 146, ga = Math.cos(ma), gb = Math.sin(ma), grab = [mx + ga * half * wide + gb * 6, my + gb * half * wide - ga * 6], limp = K.limp(Math.max(l2 * 0.4 + l3 * 0.6, s.mood === 'dying' ? 1 : 0), t, cut);
    const sink = p.sink * 0.8, hand = { x: lerp(p.hand[0] - 26 * l3, grab[0], held) + (1 - held) * noise1(t * 27, 3) * 2 * shiver, y: lerp(p.hand[1] + sink + 14 * l3, grab[1], held), a: lerp(p.wrist, ma, held) };
    /* turning his mind to something, he blinks */
    const since = K.pose.since, nap = K.pose.own && !cut && since < 0.16 ? Math.sin(since / 0.16 * Math.PI) : 0;
    return (K.r = { p, cut, calm, lit, open, blow, hit, lean, load, l1, l2, l3, peek, breath, look, yaw, pitch, hx, hy, sq, size, turn, hat, cork, held, map: { x: mx, y: my, a: ma, wide, side: p.here > 0.5 ? 1 : 0 }, hand, limp, nap, strap: clamp((hx - K.strap(hx, t, cut)) * 0.8 + (turn - 0.05) * -30, -16, 16) });
  }

  function student(g, t, s) {
    soak(s, t); if (soaked > 1 && K.late.length && !K.asked) { K.asked = true; K.late.forEach((q) => q.bake()); } K.met = t;
    const r = rig(s, t), { p, calm, lit, open, blow, lean, yaw, pitch, look } = r, skin = [6, PAPER, C.pale], dark = Math.max(p.gloom, lit);
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, -7 * blow + r.hit * 16);
    // ---- body
    g.save(); g.translate(-8 * r.l3, r.breath * -1.6 + p.shoulders + p.sink - 8 * r.l3);
    tube(g, [[-120, -6, 72], [-200, 6, 70], [-260, 50, 64]], dye(3, INK, C.accent), { w: [1.6, 2.6], ink: PAPER, inside: wet[3] > 0.5 ? (q, u, n) => F.combed(q, u, n, 0.05, INK, 12) : null });
    dip(g, K.torso, 3, INK, C.accent, dye(3, PAPER, INK), [-190, -80, 200, 60]); if (wet[3] > 0.5) shade(g, K.torso, () => K.torsoSh.fill(g, INK)); K.pocket.fill(g, dye(3, PAPER, INK)); K.neck.fill(g, INK); const tail = (x, y, o) => { const k = smooth(-34, 14, y); o[0] = x + r.strap * 0.9 * k; o[1] = y - Math.abs(r.strap) * 0.12 * k; }; dip(g, K.scarf, 5, PAPER, C.hot, INK, [-84, -78, 88, 24], tail); K.scarfLn.fill(g, INK, tail); g.restore();
    // ---- head
    at(g, r.hx, r.hy, r.turn, r.size * (1 + r.sq * 0.5), () => {
      K.hair.fill(g, INK); if (wet[3] > 0.5) K.hairLn.fill(g, C.deep); for (const d of [-1, 1]) at(g, d * 104 - yaw * 5, -4 - pitch * 2, d * (0.1 + 0.05 * Math.sin(t * 2.1) * r.l3), d, () => { dip(g, K.ear, 6, PAPER, C.pale, INK, [-8, -36, 40, 28]); K.earLn.fill(g, INK); }, 1);
      const drop = Math.max(0, p.mouth.open + s.talk * 8 - 14) * 0.8, puff = p.puff * (1 + 0.1 * Math.sin(t * 3)), jaw = (x, y, o) => { const k = smooth(34, 96, y), q = puff * Math.exp(-((y - 58) * (y - 58)) / 900); o[0] = x * (1 + 0.1 * q) + yaw * 3 * k; o[1] = y + drop * k; };
      dip(g, K.face, 6, PAPER, C.pale, INK, HEAD, jaw);
      K.face.within(g, () => { if (wet[6] > 0) { g.save(); if (wet[6] < 1) { tide(g, wet[6], HEAD); g.clip(); } g.translate(yaw * 5, 0); K.red.fill(g, C.hot); g.restore(); } g.save(); g.translate(yaw * 5, pitch * 2); K.burn.fill(g, INK); g.restore(); }, jaw);
      shade(g, K.face, () => { K.shade.fill(g, INK, jaw); K.shadeFe.fill(g, INK, jaw); K.under.fill(g, INK); if (dark > 0.02) at(g, 0, (dark - 1) * 90 - 36, 0, 1, () => K.gloom.fill(g, INK)); }, jaw);
      { const S1 = [[-96 + yaw * 2, -40, 9], [-93, 10, 8.4], [-80, 52, 8], [-56, 92 + drop * 0.7, 7]]; if (wet[5] > 0.5) { line(g, S1, INK); line(g, S1.map(([x, y, w]) => [x, y, w - 5.2]), C.hot); } else line(g, S1.map(([x, y, w]) => [x, y, w * 0.55]), INK); }       // the strap
      const eyes = { fill: lit > 0.3 ? s.glow || PAPER : dye(6, PAPER, '#fff7e6'), hi: PAPER, ink: INK, skin: dye(6, PAPER, C.pale), lash: INK };
      g.save(); g.translate(yaw * 6, pitch * 4); if (dark < 0.5) K.line.fill(g, INK);
      const shut = lit > 0 || lean > 0.1 || p.glad || p.cross || s.mood === 'hurt' || s.mood === 'dying' || p.here > 0.1 ? 0 : Math.max(F.blink(t, 3.7), blow > 0.5 ? 1 : 0, r.nap), stiff = r.l2 * 0.1;
      for (const [i, x, y, rad] of [[0, -38, -2, 23], [1, 37, 0, 25]]) {
        const lx = lerp(look.x, i ? -1.05 : 1.05, p.cross), ly = lerp(look.y, 0.42, p.cross); eyeball(g, { x, y, r: rad * (1 + lit * 0.12), look: { x: lx, y: ly }, pupil: p.pupil[i] * (1 - lean * 0.45) * (1 - lit * 0.6) * (1 - 0.4 * r.l2), top: Math.max(lerp(p.lid[i], -0.1, Math.max(r.l3, stiff)) * (1 - lean) * open, shut), bot: Math.max(p.bot[i] * open * (1 - r.l3), shut * 0.3), ang: (i ? -1 : 1) * lerp(p.slant, -0.3, r.l3), glad: p.glad > 0.5 }, eyes);
      }
      const bc = dark > 0.5 ? PAPER : INK, by = dark > 0.5 ? 6 : 0, lift = r.l1 * r.peek * 5 + 13 * r.l3; F.brow(g, -40 + yaw, 4 + by, { up: p.brow[0][0] + lean * 4 + lift + s.talk * 3, ang: lerp(p.brow[0][1], -0.6, r.l3), arch: 0.3, w: 1.6, s: 1.06 }, bc); F.brow(g, 40 + yaw, 5 + by, { up: p.brow[1][0] + lift * 0.8 + s.talk * 2, ang: lerp(p.brow[1][1], -0.65, r.l3), arch: 0.5, w: 1.6, s: 1.06, flip: -1 }, bc);
      g.restore();
      const m = { ...p.mouth }; m.open += s.talk * 16 * Math.abs(Math.sin(t * 12)) + lit * 8; if (lean) { m.w += 14 * lean; m.l -= 12 * lean; m.r -= 4 * lean; m.open += 6 * lean; m.skew *= 1 - lean; }
      if (r.l2 > 0.01) { const k = r.l2; m.grit = lerp(m.grit, 1, k); m.skew *= 1 - k; m.l = lerp(m.l, -1, k); m.r = lerp(m.r, -3, k); m.w = lerp(m.w, 44, k); m.open = lerp(m.open, 15, k) + Math.sin(t * 31) * 0.9 * k; m.tooth = lerp(m.tooth, 12, k); }
      g.save(); g.translate(yaw * 8, 62 + pitch * 5); F.mouth(g, m, { ink: INK, teeth: PAPER, tongue: dye(6, PAPER, C.hot) }, { n: 6 });
      if (m.open > 6 && m.grit < 0.5 && m.tooth > 2) { const y = (m.l + m.r) * 0.25 + m.top * 0.5; g.fillStyle = INK; g.fillRect(-2.6, y - 4, 5.2, Math.min(m.open, m.tooth) + 8); }       // the gap has been to more countries than he has
      for (const [x, y, d] of [[-m.w - 7, m.l, -1], [m.w + 8, m.r, 1]]) line(g, [[x - d * 3, y - 9, 0.6], [x + d * 2, y, 3.8], [x - d * 3, y + 9, 0.6]], INK);
      if (p.puff > 0.3) for (const d of [-1, 1]) line(g, [[d * 58, -16, 0.6], [d * 72, 2, 3.4 * p.puff], [d * 60, 18, 0.6]], INK);       // he is holding his breath
      g.restore();
      g.save(); g.translate(yaw * 12, pitch * 7); dip(g, K.nose, 6, PAPER, C.hot, INK, [-30, -8, 30, 48]); shade(g, K.nose, () => K.noseSh.fill(g, INK)); K.zinc.draw(g, PAPER, INK); dot(g, -11, 40, 3, 2.2, INK); dot(g, 9, 40, 3, 2.2, INK); g.restore();
      { const sx = r.strap; const S2 = [[-57, 91 + drop * 0.7, 7], [-22 + sx, 114 + drop, 8], [2 + sx, 120 + drop, 8.4], [26 + sx, 114 + drop, 8], [62, 89 + drop * 0.7, 6]]; if (wet[5] > 0.5) { line(g, S2, INK); line(g, S2.map(([x, y, w]) => [x, y, w - 5.2]), C.hot); } else line(g, S2.map(([x, y, w]) => [x, y, w * 0.55]), INK); dot(g, 3 + sx, 122 + drop, 9, 9, INK); dot(g, 2 + sx, 121 + drop, 6, 6, dye(5, PAPER, C.hot)); }
      sweat(g, t, p.sweat, PAPER, INK, 96, 6); bead(g, t, r.l2, PAPER, INK, -84 + yaw * 4, -22, 96);
    }, r.size * (1 - r.sq));
    hat(g, t, s, r);
    if (BT.Doodles) at(g, r.hx, r.hy, r.turn, r.size * (1 + r.sq * 0.5), () => BT.Doodles.draw(g, t, { eyes: [[-38 + yaw * 6, -2 + pitch * 4, 27], [37 + yaw * 6, pitch * 4, 28]], mouth: [yaw * 8, 60 + pitch * 5, clamp(p.mouth.w, 26, 44)], chin: [yaw * 3, 98 + Math.max(0, p.mouth.open - 14) * 0.8], brow: [2, -72 + p.hat[1], 50], top: [0, -226 + p.hat[1] + 60 * p.crush, 90, 44], k: 1 }), r.size * (1 - r.sq));
    if (!s.morph) { const f = flyAt(t * 0.8 + 3), bx = -20 + f.x * 1.25, by = -236 + f.y; fly(g, t, bx, by, 0.9, INK, PAPER, 0, PAPER); }        // it has been round eleven countries with him
    if (p.slip > 0.5) pageHand(g, t, s, r, true); reach(g, t, s, r);
    g.restore();
  }
  /* 1 while something the size of the world is sitting on him. p of the metamorphosis */
  const slam = (p) => (p > 0.232 && p < 0.38 ? (p < 0.242 ? (p - 0.232) / 0.01 : p < 0.3 ? 1 : 1 - (p - 0.3) / 0.08) : 0);
  function hat(g, t, s, r) {
    const { p, calm, lean, size, hat: h } = r, jig = s.hurt * s.hurt, felt = dye(3, INK, C.pale), rim = dye(3, PAPER, INK);
    at(g, h.x, h.y, h.a, size, () => {
      const cork = (i) => { const [cx, cy, l] = K.corks[i], side = cx < 0 ? -1 : 1, swingBy = lerp(Math.sin(t * 2.3 + i * 0.9) * 0.12 + r.cork * (0.85 + 0.12 * (i % 3)) + 0.05 * Math.sin(t * 23 + i) * r.l3 * calm, 0.72, lean) - side * (p.jolt * (1.15 + 0.25 * Math.sin(t * 17 + i * 2) * calm) + jig * 1.2) - h.a; at(g, cx, cy, swingBy, 1, () => { line(g, [[0, -4, 4.8], [1, l * 0.5, 4.6], [0, l, 4.8]], dye(3, PAPER, C.pale)); line(g, [[0, -4, 2.2], [1, l * 0.5, 2], [0, l, 2.2]], INK); g.translate(0, l); dipped(g, 5, K.cork, K.corkC, [-12, -2, 12, 24]); }); };
      for (let i = 0; i < 6; i++) cork(i);
      const cr = p.crush, W2 = cr < 0.02 ? undefined : (x, y, o) => { const q = -36 - y; o[0] = x * (1 + 0.12 * cr) + (q > 0 ? Math.sign(x) * Math.abs(Math.sin(q * 0.085)) * 17 * cr : 0); o[1] = q > 0 ? -36 - q * (1 - 0.34 * cr) : y; };          // a hat, folded twice
      dip(g, K.crown, 3, INK, C.pale, rim, [-124, -190, 126, -28], W2); if (wet[3] > 0.5) shade(g, K.crown, () => { K.crownSh.fill(g, INK, W2); K.crownFe.fill(g, INK, W2); }, W2); else K.crownLn.fill(g, PAPER, W2);
      if (cr > 0.02) for (const q of [44, 80]) line(g, [[-124, -36 - q * (1 - 0.34 * cr), 1], [0, -48 - q * (1 - 0.34 * cr), 4.8], [124, -36 - q * (1 - 0.34 * cr), 1]], rim);
      dip(g, K.band, 3, PAPER, C.hot, INK, [-112, -84, 112, -32]); shade(g, K.band, () => K.bandSh.fill(g, INK)); dip(g, K.brim, 3, INK, C.pale, rim, [-190, -48, 196, 28]); if (wet[3] > 0.5) shade(g, K.brim, () => K.brimSh.fill(g, INK)); else K.brimLn.fill(g, PAPER);
      at(g, r.yaw * 9, -62 + 6 * cr, 0, 1.06 + 0.95 * cr, () => {
        K.badge.draw(g); const w = cr > 0.1 || s.mood === 'rattled' ? t * 31 : s.mood === 'crossed' ? 2.36 + Math.sin(t * 24) * 0.05 : lerp(t * 0.9 + Math.sin(t * 3.1) * 1.4 + Math.sin(t * 7.3) * 0.3, Math.PI, lean > 0.25 ? 1 : 0), q = lean > 0.25 ? Math.PI + Math.sin(t * 30) * 0.03 : w;
        at(g, 0, 0, q, 1, () => { g.fillStyle = dye(3, INK, C.hot); g.beginPath(); g.moveTo(-5, 0); g.lineTo(0, -18); g.lineTo(5, 0); g.closePath(); g.fill(); g.fillStyle = INK; g.beginPath(); g.moveTo(-5, 0); g.lineTo(0, 17); g.lineTo(5, 0); g.closePath(); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.moveTo(-2.4, 2); g.lineTo(0, 12.4); g.lineTo(2.4, 2); g.closePath(); g.fill(); }); dot(g, 0, 0, 3.4, 3.4, INK); dot(g, 0, 0, 1.6, 1.6, PAPER);
      });
    });
  }
  /* His hands, palm to us, wrist at 0,0, thumb on the left; the numbers are those of Figure.hand. The palm and every finger that is stretched have one edge between them, and
     whatever is folded lies on top */
  const ROOT = [[-20, -56], [-6.5, -60.5], [8, -58.5], [20.5, -50]], BONE = [[28, 23], [31, 26], [29, 24], [22, 18]], THICK = [17.6, 18.2, 17.2, 14.8];
  function mitt(g, p, skin, o = {}) {
    const { fill, nail } = skin, W2 = { w: [0, 0] }, D = ROOT.map((k, i) => { const u = clamp(p.curl[i], -0.1, 1.1), a = p.lean + p.spread * (i - 1.4) * 0.21, t1 = u * 1.38, t2 = t1 + u * 1.72, sn = Math.sin(a), cs = Math.cos(a), l1 = BONE[i][0] * Math.cos(t1), l2 = BONE[i][1] * Math.cos(t2), w = THICK[i] * (1 + 0.12 * u), mx = k[0] + sn * l1, my = k[1] - cs * l1; return { u, a, w, sn, cs, k, m: [mx, my], e: [mx + sn * l2, my - cs * l2] }; }), long = D.filter((f) => f.u < 0.5);
    const limb = (f, deep) => [[f.k[0] - f.sn * deep, f.k[1] + f.cs * deep, f.w * 1.02], [f.m[0] - f.sn * 8, f.m[1] + f.cs * 8, f.w], [f.m[0], f.m[1], f.w * 1.03], [f.e[0], f.e[1], f.w * 0.8]];
    K.palm.black(g, INK); for (const f of long) tube(g, limb(f, 6), INK, { w: [1.8, 5], ink: INK, blunt: 1.25 }); K.palm.inn.fill(g, fill); for (const f of long) tube(g, limb(f, 16), fill, { ...W2, blunt: 1.25 });
    if (o.shade !== false) shade(g, K.palm, () => K.palmSh.fill(g, INK)); line(g, [[-25, -33, 0.6], [-9, -30, 3], [-1, -15, 2.8], [-5, 4, 0.6]], INK); if (long.length > 2) line(g, [[-20, -47, 0.5], [2, -42, 2.4], [16, -45, 0.5]], INK);
    for (let i = 0; i < 3; i++) { const a = D[i], b = D[i + 1]; if (a.u >= 0.5 || b.u >= 0.5) continue; const x = (a.k[0] + b.k[0]) / 2 + 0.4, y = (a.k[1] + b.k[1]) / 2 - 3, d = (a.a + b.a) / 2; line(g, [[x + Math.sin(d) * 26, y - Math.cos(d) * 26, 0.8], [x, y, 3.6], [x - Math.sin(d) * 7, y + Math.cos(d) * 7, 0.6]], INK); }       // where two of them part
    for (const f of long) line(g, [[f.m[0] - f.cs * f.w * 0.3, f.m[1] - f.sn * f.w * 0.3 + 1.6, 0.5], [f.m[0], f.m[1] + 2.4, 2.2], [f.m[0] + f.cs * f.w * 0.3, f.m[1] + f.sn * f.w * 0.3 + 1.6, 0.5]], INK);
    if (o.prop) o.prop(g);
    const rim = { w: [1.6, 5], shade: 0.9, ink: INK }; for (let i = 3; i >= 0; i--) { const f = D[i]; if (f.u < 0.5) continue; tube(g, [[f.k[0] - f.sn * 9, f.k[1] + f.cs * 9, f.w], [f.m[0], f.m[1], f.w * 1.04]], fill, rim); tube(g, [[f.m[0], f.m[1], f.w * 1.06], [f.e[0], f.e[1], f.w * 0.9]], fill, { ...rim, round: 1 }); const z = smooth(0.55, 0.8, f.u); if (z > 0.05) at(g, f.e[0] - f.sn * f.w * 0.16, f.e[1] + f.cs * f.w * 0.16, f.a + Math.PI, z, () => { dot(g, 0, 0, f.w * 0.33, f.w * 0.48, INK); dot(g, 0, 0.4, f.w * 0.33 - 1.9, f.w * 0.48 - 2, nail); }); }
    const a = p.thumb, b = p.tuck, jx = -19 + Math.sin(a) * 27, jy = -17 - Math.cos(a) * 27, tx = jx + Math.sin(a + b) * 21.6, ty = jy - Math.cos(a + b) * 21.6;
    tube(g, [[-13, -8, 22], [jx, jy, 19.4], [tx, ty, 14.4]], fill, { ...rim, blunt: 1.25 }); dot(g, -12, -6, 10, 9.6, fill); line(g, [[jx - 6, jy + 1, 0.4], [jx, jy + 3, 2.2], [jx + 6, jy + 1.5, 0.4]], INK);
    if (a > -0.1) at(g, tx + Math.sin(a + b) * 2, ty - Math.cos(a + b) * 2, a + b, 1, () => { dot(g, 0, 0, 5, 7, INK); dot(g, 0, 0.3, 3.2, 5, nail); });
  }
  /* map, arm, hand, and whatever is in it. With `over` the hand is drawn on top of the page (above) and the arm stays behind it */
  function reach(g, t, s, r, above) {
    const { p, map: m, hand: h, held } = r, skin = wet[6] > 0.5 ? LIT : PALE, sleeve = dye(3, INK, C.accent), c = Math.cos(h.a), d = Math.sin(h.a), has = held > 0.5;
    const sheet = () => { if (p.sink < 240) at(g, m.x, m.y, m.a, 0.87 * m.wide, () => (m.side ? dipped(g, 4, K.here, K.hereC, [-110, -84, 110, 86]) : dipped(g, 4, K.map, K.mapC, [-176, -84, 178, 90])), 0.87); };
    const [ex, ey] = p.elbow, wx = has ? h.x + 34 : h.x - d * 26, wy = has ? h.y + 18 : h.y + c * 26, mx = lerp(ex, wx, 0.5) + 10, my = lerp(ey, wy, 0.5) + (has ? 8 : 0);
    const arm = () => {
      // from the shoulder to the elbow. A short phone shows more of the room, and there the sleeve hung in the air
      const sy = 14 + p.shoulders + p.sink; if (!has && Stage.view.r > 205) tube(g, [[118, sy, 78], [lerp(118, ex, 0.55), lerp(sy, ey, 0.42) + 16, 80], [ex + 8, ey + 14, 76]], sleeve, { w: [2, 3.6], ink: dye(3, PAPER, INK), round: 1, inside: wet[3] > 0.5 ? (q, u, n) => F.combed(q, u, n, 0.06, INK, 7) : null });
      tube(g, [[lerp(ex, mx, 0.4), lerp(ey, my, 0.4), 62], [mx, my, 56], [wx, wy, has ? 42 : 44]], skin.fill, { w: [1.8, 5.8], round: 1, inside: (q, u, n) => F.combed(q, u, n, 0.16, INK, 4) });
      tube(g, [[ex + 10, ey + 16, 82], [lerp(ex, wx, 0.34) + 8, lerp(ey, wy, 0.34), 72]], sleeve, { w: [2, 3.6], ink: dye(3, PAPER, INK), blunt: Stage.view.r > 205 ? 0.8 : 0.2, inside: wet[3] > 0.5 ? (q, u, n) => F.combed(q, u, n, 0.06, INK, 7) : null });
      const wu = has ? [[lerp(mx, wx, 0.62), lerp(my, wy, 0.62), 46], [lerp(mx, wx, 0.82), lerp(my, wy, 0.82), 45]] : [[h.x - d * 24, h.y + c * 24, 46], [h.x - d * 11, h.y + c * 11, 45]]; tube(g, wu, INK, { w: [1.4, 2.6], ink: dye(5, PAPER, C.hot), blunt: 0.2 });         // a watch. it does not agree with the wall either
    };
    if (has) {
      if (above) return; arm(); at(g, h.x, h.y, h.a, 1, () => { K.heel.draw(g, skin.fill, INK); shade(g, K.heel, () => K.heelSh.fill(g, INK)); K.heelLn.fill(g, INK); }); sheet();
      at(g, h.x, h.y, h.a, 1, () => {                                // four fingers that came round the edge
        const tap = (i) => { const k = ((t * Math.max(1, p.drum) + 0.9) % 2.7) * 3.8 - (3 - i) * 0.4; return p.drum > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; }, tight = Math.max(r.l3, p.grip * 0.7), DG = [[-27, 37, 17.5], [-9.4, 45, 18.6], [8.8, 43, 18], [25.6, 34, 15.6]];
        for (const [y, l, w] of DG) dot(g, -l * 0.52 + 3, y + 6.5, l * 0.52, w * 0.5, INK);
        DG.forEach(([y, l, w], i) => { const u = tap(i) * 7, q = l - 5 * tight, z = y + (y > 0 ? -1 : 1) * tight; tube(g, [[13, z, w * 0.98], [-q * 0.42, z - 1.6 - u * 0.5, w * 1.05], [-q + w * 0.4, z + 0.6 - u, w * 0.88]], skin.fill, { w: [1.6, 5], shade: 1.1, ink: INK, blunt: 1.1 }); line(g, [[-q * 0.36, z - w * 0.4, 0.5], [-q * 0.36 + 5, z - u * 0.4, 2.4], [-q * 0.36, z + w * 0.34, 0.5]], INK); at(g, -q + w * 0.18, z + 0.2 - u, 0, 1, () => { dot(g, 0, 0, 5.8, 4.7, INK); dot(g, -0.4, -0.2, 4.1, 3.2, skin.nail); }); });
        dot(g, 12, 0, 6, 33, skin.fill); for (const y of [-18, -0.4, 17]) line(g, [[-4, y, 0.5], [6, y + 0.4, 3.2], [15, y + 1.4, 0.6]], INK);
      });
      return;
    }
    if (!above) { sheet(); arm(); if (p.over >= 0.5) return; }
    const flag = p.flag > 0.04 && !(p.stuck > 0.5 && K.pose.since > 0.64); at(g, h.x, h.y, h.a, 1, () => mitt(g, p.fingers, skin, { shade: c > 0.4, prop: flag ? () => at(g, 4, -22, lerp(0.1, -0.18 - h.a, p.pole), 1, () => banner(g, t, clamp(p.flag), r.limp, 5.4, dye(4, PAPER, C.pale), INK)) : null }));
  }
  /* the flag, once it has a country */
  function planted(g, t, r) { const u = K.pose.since - 0.64; if (r.p.stuck < 0.5 || u < 0) return; const b = Math.exp(-u * 5) * Math.sin(u * 30) * 0.22; at(g, 136, 7, -0.18 + b, 1, () => { dot(g, 3, 1, 17, 5, INK); g.translate(0, -66); banner(g, t, 1, 0, 5.4, dye(4, PAPER, C.pale), INK); }); }
  /* the hand on the page. It loses its grip a finger at a time, and once there is nothing of it left on the paper it goes down behind it */
  function pageHand(g, t, s, r, behind) {
    const p = r.p, skin = wet[6] > 0.5 ? LIT : PALE, sl = clamp(p.slip), down = behind ? smooth(0.5, 1, sl) * 190 : 0; if (behind && down > 170) return;
    const q = corner(112 + 6 * r.l3, -8), tap = (i) => { const k = ((t * Math.max(1, p.drum)) % 2.1) * 3.8 - (3 - i) * 0.4; return sl > 0 ? 0.5 * smooth(i * 0.1, i * 0.1 + 0.14, sl) : p.drum > 0.5 && r.l3 < 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    F.grip(g, q.x - 12 * smooth(0, 0.5, sl), q.y - 50 * smooth(0.12, 0.5, sl) + down, skin, { s: 0.63, slim: 0.94, drum: tap, lift: s.lift, press: Math.max(p.grip, r.l3) * (1 - sl) + s.hurt,
      arm: () => { tube(g, [[-380, 0, 126], [-240, -14, 108], [-150, -20, 86]], skin.fill, { w: [2.4, 8], shade: 1.2, inside: (c, u, n) => F.combed(c, u, n, 0.2, INK, 9) }); tube(g, [[-400, -10, 160], [-300, -16, 146]], dye(3, INK, C.accent), { w: [3, 5], ink: dye(3, PAPER, INK), blunt: 0.2, inside: wet[3] > 0.5 ? (c, u, n) => F.combed(c, u, n, 0.02, INK, 5) : null }); tube(g, [[-196, -18, 100], [-176, -19, 98]], INK, { w: [2, 4.4], ink: dye(5, PAPER, C.hot), blunt: 0.2 }); },
      over: () => at(g, -46, 0, -0.06, 1, () => { K.plaster.draw(g, dye(5, PAPER, C.pale), INK); for (const [x, y] of [[-14, -5], [-14, 4], [13, -6], [14, 3]]) dot(g, x, y, 1.7, 1.7, INK); }) });       // paper cut. from the map
  }
  function studentHand(g, t, s) {
    const r = rig(s, t); g.save(); if (r.p.slip <= 0.5) pageHand(g, t, s, r, false); if (r.p.over >= 0.5) reach(g, t, s, r, true); planted(g, t, r); g.restore();
  }

  /* ================================================================ EDGE
     An old chart. The sea on it is real, it is not level, and it stops. In round two the sky has caught fire, so that whoever stands in front of it is a black shape with eyes. */
  function paintChart(g, v, mode) {
    seed(113000 + mode * 300); g.fillStyle = mode ? C.hot : C.pale; g.fillRect(-500, -520, 1000, 1500);
    if (!mode) {
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + 0.1; brush(`${318 + Math.cos(a) * 62},${-252 + Math.sin(a) * 62},1 ${318 + Math.cos(a) * 400},${-252 + Math.sin(a) * 400},${i % 4 ? 1.6 : 3} ${318 + Math.cos(a) * 900},${-252 + Math.sin(a) * 900},1`, { rough: 0.5, step: 12 }).fill(g, C.ink); }
      form('-364,-312! -244,-318! -248,-250! -360,-246!', { w: [2.4, 6], rough: 1 }).draw(g, C.pale, C.ink); say(g, 'NOT TO', -307, -294, 20, -0.03, C.ink, 'Display'); say(g, 'SCALE', -307, -268, 21, -0.03, C.hot, 'Display');
    } else {
      const m = (d, q) => q.map(([x, y, w]) => `${d * x},${y}${w === undefined ? '!' : ',' + w}`).join(' ');
      // a sun that has seen better days
      blot('-203,-262 -180,-362 -92,-440 0,-452 96,-438 184,-358 205,-258 182,-156 96,-84 0,-70 -92,-84 -180,-158', { rough: 1.6 }).fill(g, C.pale);
      for (const q of ['-420,-318,1 -300,-306,12 -196,-314,2', '-330,-196,1 -250,-186,10 -180,-194,1.6', '196,-292,2 290,-284,12 410,-296,1', '184,-178,1.6 250,-170,9 340,-180,1']) brush(q, { rough: 2, dry: 0.2 }).fill(g, C.ink);
      // the smoke comes down from both sides
      for (const d of [-1, 1]) {
        blot(m(d, [[520, -520], [120, -520], [150, -424, 0], [186, -398], [214, -360, 0], [206, -330], [246, -338, 0], [272, -300], [296, -322, 0], [330, -290], [342, -252, 0], [376, -262], [404, -214, 0], [440, -226], [520, -170]]).replace(/,0(?= |$)/g, ''), { rough: 2.6 }).fill(g, C.ink);
        const cone = form(m(d, [[222, 40], [276, -64, 0], [304, -96], [326, -170, 0], [348, -156], [372, -176, 0], [388, -106], [432, -58, 0], [516, 40]]).replace(/,0(?= |$)/g, ''), { w: [3, 7], rough: 2.2, shade: 0.6 }); cone.draw(g, C.ink, C.ink);
        for (const q of [[[344, -162, 16], [336, -112, 11], [352, -60, 17], [334, 6, 8]], [[330, -166, 7], [312, -96, 6], [290, -46, 1]], [[366, -164, 7], [382, -104, 6], [412, -58, 1]]]) { brush(m(d, q), { rough: 1.4 }).fill(g, C.hot); brush(m(d, q.map(([x, y, w]) => [x, y, w * 0.36])), { rough: 0.8 }).fill(g, C.pale); }
        brush(m(d, [[348, -162, 20], [334, -232, 44], [366, -300, 70], [336, -390, 40]]), { rough: 3 }).fill(g, C.ink);
      }
      blot('-520,-44! -420,-60 -330,-40! -250,-52 -160,-34! -60,-46 60,-34! 150,-50 250,-38! 340,-56 430,-40! 520,-52! 520,80! -520,80!', { rough: 2 }).fill(g, C.ink);
    }
    g.fillStyle = C.ink; g.fillRect(-500, 24, 1000, v.b + 20);
  }
  function buildEdge() {
    seed(113600); W = { sprites: [], turned: -9, was: null }; L.chart = Stage.layer((g, v) => paintChart(g, v, 0)); L.flood = Stage.layer((g, v) => paintChart(g, v, 1));
    const bake = (draw, box, o) => { const q = F.sprite(draw, box, o); W.sprites.push(q); return q; };
    W.sea = blot('-620,-74! -540,-84 -500,-70! -440,-84 -390,-68! -330,-82 -280,-68! -220,-84 -170,-70! -110,-84 -60,-68! 0,-82 50,-68! 110,-84 160,-70! 220,-84 270,-68! 330,-82 380,-70! 440,-84 490,-68! 540,-84 620,-72! 620,140! -620,140!', { rough: 1.2, step: 7 });
    W.foam = all(['-440,-40,.6 -380,-50,5 -330,-38,.6', '-300,-14,.6 -250,-24,6 -200,-12,.6', '-420,2,.6 -350,-8,7 -290,4,.6', '240,-42,.6 300,-52,5 350,-40,.6', '320,-14,.6 380,-24,6 430,-12,.6', '230,4,.6 290,-6,7 350,6,.6', '-120,-34,.6 -70,-44,5 -20,-32,.6', '40,-30,.6 100,-40,5 150,-28,.6'], brush, { rough: 0.8 });
    W.rose = bake((g) => { const star = (n, r0, r1, o) => { let q = ''; for (let i = 0; i < n * 2; i++) { const a = o + i / (n * 2) * TAU, r = i % 2 ? r0 : r1; q += `${(Math.sin(a) * r).toFixed(1)},${(-Math.cos(a) * r).toFixed(1)}! `; } return q; }; dot(g, 1, 1.6, 41, 41.6, C.ink); dot(g, 0, 0, 35, 35, C.pale); form(star(4, 10, 44, TAU / 8), { w: [1.6, 3] }).draw(g, C.deep, C.ink); form(star(4, 13, 60, 0), { w: [2, 4.4] }).draw(g, C.hot, C.ink); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * TAU / 4); g.fillStyle = C.ink; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -58); g.lineTo(9, -9); g.fill(); g.restore(); } }, [-68, -68, 68, 68], { still: true });
    W.ship = bake((g) => { form('-34,2! 34,0! 24,20 -22,20!', { w: [2, 5] }).draw(g, C.hot, C.ink); brush('0,0,4 1,-30,4 0,-62,3', { rough: 0.3 }).fill(g, C.ink); form('3,-56! 30,-46 34,-22 28,-8! 4,-10!', { w: [2, 4] }).draw(g, C.pale, C.ink); form('-3,-50! -24,-38 -28,-14! -4,-10!', { w: [2, 4] }).draw(g, C.pale, C.ink); blot('18,-50! 32,-44 34,-22 28,-8! 18,-9! 24,-30').fill(g, C.ink); form('0,-62! 18,-58! 0,-52!', { w: [1, 2] }).draw(g, C.accent, C.ink); }, [-42, -70, 42, 28]);
  }
  /* how much the world leans: he does this to the horizon too */
  const leaning = (t, s) => (s.calm ? 0.25 : 1) * (Math.sin(t * 0.52) * 0.035 + Math.sin(t * 0.21 + 1) * 0.02);
  function world(g, t, s) {
    s = leaving(s, t); worldly = true; if (K.asked && Math.abs(t - K.met) > 2) { K.asked = false; K.late.forEach((q) => q.free()); }      // his things in color: nobody will ask for them again
    const r = bear(s, t), dark = s.enraged > 0.5, a = r.a;
    if (L.flood.dirty && (s.enraged > 0 || s.hp < 0.7)) L.flood.paint();
    /* the sky does not change, it catches: from the top, in a fifth of a second */
    if (W.was !== null && W.was !== dark && !r.cut) W.turned = t; else if (r.cut) W.turned = -9; W.was = dark; const u = clamp((t - W.turned) / 0.2);
    lay(g, (u < 1 ? !dark : dark) ? L.flood : L.chart); if (u < 1) { g.save(); g.scale(1, -1); tide(g, u, [-420, -60, 420, 460]); g.scale(1, -1); g.clip(); lay(g, dark ? L.flood : L.chart); g.restore(); }
    if (!dark) at(g, 318, -252, Math.sin(t * 0.7) * 2.4 + (Math.floor(t * 0.5) % 3) * 2, 0.94, () => W.rose.draw(g));
    at(g, 0, -40, a * 1.5, 1, () => {
      g.translate(0, 40); if (!dark) { const q = (t * 0.045) % 1, x = lerp(210, 440, q), fall = smooth(0.8, 1, q); at(g, x, -76 + Math.sin(t * 1.7) * 3 + fall * fall * 120, Math.sin(t * 1.3) * 0.09 + fall * 1.4, 0.86, () => W.ship.draw(g)); }
      const wave = (x, y, o) => { o[0] = x + Math.sin(t * 0.7) * 14; o[1] = y + (y < 0 ? Math.sin(t * 1.5 + x * 0.02) * 4 : 0) + (dark ? 26 : 0); }; W.sea.fill(g, C.ink, wave); g.save(); g.translate(0, 7); W.sea.fill(g, dark ? C.ink : C.deep, wave); g.restore(); if (!dark) W.foam.fill(g, C.ink, wave);
    });
    g.fillStyle = C.ink; g.fillRect(-500, 40, 1000, Stage.view.b);
  }

  /* ================================================================ ATLAS
     Head space: 0,0 is between his eyes, which hang at scene 0,-118. The globe's middle is at scene 0,-538 and it is 365 across the half.
     In round two the globe is 146 across the half, sits at `orb` and does the frowning, and his own eyes look over the top of it.
       x y turn squash      the head; squash 0..1 flattens it      yaw where his nose points      lift   how far he has got the world up (- is up)
       roll [x, y]          the world, leaving him                 tilt   everything he carries leans, and so does the sea
       lid bot slant pupil brow mouth        as for any boss       glad 1 closed eyes smile   cross 1 they look at the nose     nose   -1..1 it twitches
       left right [x, y, turn]  the two hands, as they sit on the world when it is level: they go where it goes, unless free [l, r] is 1
       curl spread thumb of the fingers, drum 1 they walk
       shake strain, sweat, lead, sink, orb [x, y, r], squish the orb is flattened, tall lowers his face in round two, doze 1 the globe has shut its eyes
       duck 0..1 he gets in under it (round two: its eyes are covered, for its own good)      flat 0..1 it got in on top of him
       up 0..1 both hands in the air, empty
       o   round two, the globe's own face: lid bot slant pupil brow lead as above, smile -1..1, wide 0..1, open, grit 1 teeth shut
       isle  what holds the page: heat 0..1 how close it is to going off, hop scene units off the page, puff how much it smokes
     A mood with a 2 behind it is the same mood in round two. There he is no longer the one to be afraid of. He is afraid as well. */
  const GRIN = { lid: [0.06, 0.02], bot: [0.14, 0.12], slant: 0.16, pupil: [0.24, 0.26], brow: [[2, 0.1], [6, 0]], lead: [0, 0, 0], cross: 0, smile: 1, wide: 0.7, open: 26, grit: 1 };
  const SCARED = { x: 0, y: 0, turn: 0, lid: [0, 0], bot: [0, 0], slant: -0.35, pupil: [0.2, 0.2], lead: [0, 0.9, 1], brow: [[14, -0.6], [18, -0.65]], mouth: { w: 30, l: 11, r: 10, top: 0, open: 14, grit: 1, tooth: 8, low: 0, tongue: 0, skew: 0, lip: 9 }, left: [0, 0, 0], right: [0, 0, 0], curl: 0.2, sweat: 0.8, shake: 0.6 };
  const TITAN = {
    rest: {
      x: 6, y: 0, turn: -0.03, yaw: 0, squash: 0, lift: 0, roll: [0, 0], tilt: 0, lid: [0.2, 0.1], bot: [0.08, 0.12], slant: -0.14, pupil: [0.2, 0.22], brow: [[3, -0.3], [10, -0.4]], glad: 0, cross: 0,
      mouth: { w: 60, l: 7, r: 0, top: -2, open: 26, skew: 0.15, tooth: 14, low: 10, grit: 1, tongue: 0, lip: 9 }, nose: 0,
      left: [-212, -188, 0.12], right: [216, -190, -0.12], free: [0, 0], curl: 0.14, spread: 1, thumb: -0.28, shake: 0.6, sweat: 0.5, stare: 1, lead: [0, 0, 0], sink: 0, drum: 0, orb: [0, -128, 146], squish: 0, tall: 0, doze: 0, duck: 0, flat: 0, up: 0, o: GRIN, isle: { heat: 0, hop: 0, puff: 0.7 },
    },
    /* When the fly has gone and the sea has shut its eye, it slips. It always slips. Or his neck needs a word */
    idle: (mt, t, s) => {
      const [n, u] = slip(t), k = s.calm ? 0 : smooth(0.6, 1, mt), heave = Math.sin(t * 0.95); if (u > 2.6 || k < 0.01) return { lift: heave * 4 };
      if (n % 2) { const a = track(u, [[0, 0], [0.4, -0.2], [0.72, -0.2], [0.8, 0.17, 1], [1.5, 0.15], [1.9, 0]]) * k, c = hump(u, 0.76, 0.8, 0.95, 1.2) * k; return { lift: heave * 4 * (1 - k) - 7 * Math.abs(a) * 5, turn: -0.03 + a, x: 6 + a * 60, lid: [lerp(0.2, 0.62, clamp(Math.abs(a) * 5)) - 0.5 * c, lerp(0.1, 0.56, clamp(Math.abs(a) * 5)) - 0.5 * c], brow: [[3 + 14 * c, -0.3], [10 + 14 * c, -0.4]], tilt: -a * 0.35 }; }       // left. right. there it goes
      const a = track(u, [[0, 0], [0.3, 0.14], [0.36, 0.15, 1], [1.05, 0.13], [1.3, -0.045], [1.6, 0.01], [2, 0]]) * k, f = hump(u, 0.08, 0.2, 1.05, 1.3) * k, phew = hump(u, 1.35, 1.45, 1.9, 2.2) * k; return {
        tilt: a, lift: heave * 4 * (1 - k) + 26 * f - 8 * phew, x: 6 + 12 * f, y: 7 * f, turn: -0.03 + 0.07 * f, squash: 0.07 * f, lid: [lerp(lerp(0.2, -0.1, f), 0.6, phew), lerp(lerp(0.1, -0.1, f), 0.55, phew)], pupil: [lerp(0.2, 0.13, f), lerp(0.22, 0.13, f)], lead: [0.8, -0.8, f * 0.9], brow: [[lerp(3, 18, f), -0.5], [lerp(10, 22, f), -0.55]],
        mouth: { w: lerp(lerp(60, 70, f), 18, phew), l: lerp(7, 12, f), r: lerp(lerp(0, 8, f), 2, phew), top: -2, open: lerp(lerp(26, 32, f), 10, phew), grit: 1 - phew, tooth: 14 * (1 - phew), low: 10 * (1 - phew), skew: 0.15 }, shake: 0.6 + 2.2 * f, sweat: 0.5 + 0.5 * f, right: [216 + 8 * f, -190 - 10 * f, -0.12 - 0.1 * f], curl: 0.14 + 0.2 * f, isle: { heat: 0, hop: 9 * hump(u, 0.3, 0.36, 0.4, 0.5), puff: 0.7 } };
    },
    /* look, one hand. oh, and hello */
    smug: (mt, t) => ({
      x: 2, y: track(mt, [[0, 6], [0.16, 8], [0.34, -14, 1], [0.6, -10]]), turn: 0.07, yaw: 0.2, lift: track(mt, [[0, 8], [0.16, 12], [0.34, -28, 1], [0.6, -20]]), tilt: 0.055 + Math.sin(t * 2.3) * 0.035, lid: [0.4, 0.3], bot: [0.2, 0.24], slant: -0.04, lead: [0.15, 0.1, 0.8], brow: [[8, -0.1], [20, -0.3]], mouth: { w: 74, l: -8, r: -20, top: 0, open: 34, grit: 1, skew: 0.1 },
      left: [-166, -186, 0.2], right: track(mt, [[0, [216, -190, -0.12]], [0.14, [224, -160, -0.2]], [0.36, [218, -108, 0.1], 1], [0.4, [218, -108, 0.12]]]).map((v, i) => v + smooth(0.34, 0.5, mt) * [Math.sin(t * 7) * 5, 0, Math.sin(t * 7) * 0.24][i]), free: [0, 1], curl: 0.04, shake: 0.3, sweat: 0.2, stare: 0,
    }),
    /* fingers go for a walk along the coast. the itch travels */
    think: (mt, t) => ({
      x: 2, turn: -0.09, yaw: 0.25, tilt: -0.05, lid: [0.04, 0.14], bot: [0, 0.1], slant: 0, lead: [0.5, -0.95, 0.9], brow: [[14, -0.2], [-2, 0.2]], mouth: { w: 28, l: 4, r: 0, top: 2, open: 6, skew: 0.9, tooth: 0, low: 0, grit: 0, lip: 10 },
      right: [204 - 30 * smooth(0.1, 0.8, mt), -196 - Math.abs(Math.sin(t * 8)) * 3, -0.26], drum: 1, nose: Math.sin(t * 9) * 0.7, shake: 0.3, sweat: 0.3, stare: 0,
    }),
    /* you are standing on the equator */
    rattled: (mt, t) => ({
      y: track(mt, [[0, -20], [0.14, -22], [0.3, -4]]), turn: 0.03 + Math.sin(t * 33) * 0.01, lift: track(mt, [[0, -40], [0.1, -52], [0.28, 6, 1], [0.44, -12]]), tilt: 0.1 * smooth(0.05, 0.2, mt) + Math.sin(t * 5) * 0.045, lid: [-0.1, -0.1], bot: [0, 0], slant: -0.3, pupil: [0.12, 0.13], brow: [[20, -0.55], [24, -0.6]], mouth: { w: 40, l: 16, r: 14, top: 0, open: 28 + Math.sin(t * 27) * 3, grit: 0, tooth: 11, low: 7, tongue: 0.5 },
      left: [-204, -196, 0.02], right: [208, -196, -0.02], curl: 0, spread: 1.25, shake: 2.4, sweat: 1, stare: 0, isle: { heat: 0.25, hop: track(mt, [[0, 26], [0.1, 38], [0.26, 0], [0.33, 9], [0.42, 0]]), puff: 1 },
    }),
    /* he let go for one second */
    hurt: (mt, t, s) => { const f = titanHit(mt, s), hold = 0.4 + 0.26 * f, z = 1 - smooth(hold, hold + 0.09, mt), u = Math.max(0, mt - hold), bo = u ? Math.cos(u * 17) * Math.exp(-u * 5) : 1; return {
      x: 0, y: lerp(0, 40 + 16 * f, z), turn: 0.03 * f, squash: bo > 0 ? lerp(0, 0.4 + 0.2 * f, bo) : bo * 0.2, flat: z, lift: lerp(-6, 66 + 22 * f, z) + (u ? -30 * Math.sin(u * 13) * Math.exp(-u * 5) : 0), tilt: (-0.05 - 0.05 * f) * z, lid: [lerp(0.5, -0.1, z), lerp(0.1, -0.1, z)], bot: [0, 0], slant: -0.2, pupil: [0.13, 0.13], brow: [[lerp(4, 16, z), -0.3], [lerp(14, 18, z), -0.4]],
      mouth: { w: lerp(50, 84, z), l: lerp(12, 15, z), r: lerp(8, 14, z), top: lerp(0, -6, z), open: lerp(24, 42 + 10 * f, z), grit: 1, tooth: 14, low: 12, tongue: 0, skew: 0 }, left: [-208, lerp(-188, -196, z), lerp(0.12, -0.12, z)], right: [212, lerp(-190, -198, z), lerp(-0.12, 0.12, z)], curl: 0, spread: 1 + 0.35 * z, shake: 2.6, sweat: 1, stare: 0, isle: { heat: 0.3 * z, hop: 0, puff: 1 } }; },
    /* it is a very good thing to hide behind. it is the best thing. everything else is on it */
    dread: (mt, t) => ({
      x: 0, y: 40 + Math.sin(t * 33) * 1.2, turn: 0.01, lift: 46 + Math.sin(t * 33) * 1.5, tilt: 0.02, lid: [-0.1, -0.1], bot: [0, 0], slant: -0.3, pupil: [0.13, 0.14], brow: [[12, -0.6], [14, -0.65]], mouth: { w: 26, l: 12, r: 11, top: 0, open: 12, grit: 1, tooth: 8, low: 0, skew: 0 },
      left: [-204, -134, 0.3], right: [212, -138, -0.3], curl: 0.42, thumb: -0.35, shake: 1.6, sweat: 1, stare: 0, isle: { heat: 0, hop: 0, puff: 0 },
    }),
    /* he is going to shift his grip. hold on to a country */
    windup: (mt, t) => { const k = smooth(0, 0.9, mt), j = Stage.calm ? 0 : k, throb = 0.5 + 0.5 * Math.sin(t * 6.5); return {
      x: 8 + Math.sin(t * 37) * 1.5 * j, y: -8, turn: 0.05, lift: -46 * k - 5 * throb * k, tilt: 0.09 * k, lid: [0.34, 0.28], bot: [0.18, 0.18], slant: 0.42, pupil: [0.14, 0.15], lead: [0, 0.5, 0.5], brow: [[-8, 0.7], [-8, 0.72]], mouth: { w: 74, l: -2, r: -4, top: -2, open: 36, grit: 1 },
      left: [-206, -190, 0.05], right: [210, -192, -0.05], curl: 0.36, shake: 2.6 * k, sweat: 1, stare: 0, isle: { heat: 0.55 + 0.45 * k * (0.7 + 0.3 * throb), hop: 0, puff: 1.2 },
    }; },
    /* Up as far as his arms go, one breath, and then he lets it have its way. There. So much better. QUAKE.hit is the frame it lands */
    attack: (mt) => ({
      x: track(mt, [[0.35, 0], [0.42, 24, 1], [0.58, 22], [0.76, -4], [0.95, 0]]), y: track(mt, [[0, -8], [0.27, -52], [0.35, -50], [0.42, 48, 1], [0.58, 44], [0.72, -10], [0.95, 0]]), squash: track(mt, [[0, 0], [0.27, -0.12], [0.35, -0.12], [0.42, 0.46, 1], [0.58, 0.42], [0.7, -0.1], [0.9, 0]]), flat: track(mt, [[0.35, 0], [0.42, 1, 1], [0.58, 1], [0.66, 0]]), turn: track(mt, [[0, 0.05], [0.27, -0.02], [0.42, 0, 1], [0.8, 0.05], [1.3, 0.02]]), lift: track(mt, [[0, -46], [0.27, -168], [0.35, -160], [0.42, 72, 1], [0.58, 68], [0.76, -34], [0.98, 0]]), tilt: track(mt, [[0, 0.09], [0.27, 0], [0.42, -0.07, 1], [0.58, -0.06], [0.9, 0.05], [1.3, 0]]),
      lid: [track(mt, [[0.27, -0.1], [0.62, -0.1], [0.8, 1]]), track(mt, [[0.27, -0.1], [0.62, -0.1], [0.8, 1]])], glad: 1, slant: track(mt, [[0.1, 0.4], [0.3, -0.2]]), pupil: [0.13, 0.13], lead: [0, track(mt, [[0.1, 0.4], [0.27, -0.9], [0.42, 0.4, 1]]), 0.9], brow: [[track(mt, [[0, -8], [0.27, 22], [0.7, 6]]), track(mt, [[0, 0.7], [0.27, -0.5]])], [track(mt, [[0, -8], [0.27, 24], [0.7, 14]]), track(mt, [[0, 0.7], [0.27, -0.5]])]],
      mouth: { w: track(mt, [[0, 74], [0.27, 40], [0.42, 88, 1], [0.62, 84], [0.8, 66]]), l: track(mt, [[0, -2], [0.27, 8], [0.42, 14, 1], [0.62, 14], [0.8, -10]]), r: track(mt, [[0, -4], [0.27, 8], [0.42, 13, 1], [0.62, 13], [0.8, -14]]), top: track(mt, [[0, -2], [0.27, -10], [0.42, -4, 1]]), open: track(mt, [[0, 36], [0.27, 62], [0.35, 64], [0.42, 46, 1], [0.6, 44], [0.8, 26]]), tooth: track(mt, [[0.3, 10], [0.42, 15, 1]]), low: 10, grit: track(mt, [[0, 1], [0.12, 0], [0.35, 0], [0.42, 1, 1], [0.66, 1], [0.8, 0]]), tongue: track(mt, [[0.1, 0], [0.27, 1], [0.42, 0, 1]]), skew: 0 },
      left: track(mt, [[0, [-206, -190, 0.05]], [0.27, [-196, -176, 0]], [0.42, [-212, -196, -0.16], 1], [0.6, [-212, -196, -0.16]], [0.95, [-212, -188, 0.12]]]), right: track(mt, [[0, [210, -192, -0.05]], [0.27, [200, -178, 0]], [0.42, [216, -198, 0.16], 1], [0.6, [216, -198, 0.16]], [0.95, [216, -190, -0.12]]]), curl: track(mt, [[0, 0.36], [0.27, 0.2], [0.42, 0, 1], [0.9, 0.14]]), spread: track(mt, [[0.35, 1], [0.42, 1.4, 1], [0.8, 1]]),
      shake: track(mt, [[0, 2.6], [0.27, 3.4], [0.42, 4, 1], [0.7, 1], [1, 0.3]]), sweat: track(mt, [[0.5, 1], [0.9, 0.2]]), stare: 0, isle: { heat: track(mt, [[0, 1], [0.6, 1], [1.2, 0.1]]), hop: track(mt, [[0.41, 0], [0.46, 16, 1], [0.62, 0]]), puff: 1.2 },
    }),
    /* EONS. and he gets it right up over his head */
    roar: (mt, t) => ({
      x: 0, y: -78 + Math.sin(t * 41) * 2, turn: Math.sin(t * 3.3) * 0.05, squash: -0.1, lift: -124, tilt: Math.sin(t * 2.6) * 0.09, lid: [0.1, 0.08], bot: [0.06, 0.06], slant: 0.36, pupil: [0.12, 0.12], lead: [0, 0.2, 0.7], brow: [[6, 0.6], [6, 0.6]],
      mouth: { w: 76, l: 0, r: 0, top: -18, open: 98 + Math.sin(t * 23) * 4, tooth: 20, low: 14, tongue: 1.2, grit: 0, skew: 0 }, left: [-200, -156, 0.02], right: [204, -160, -0.02], curl: 0.34, shake: 3, sweat: 1, stare: 0, isle: { heat: 0.8, hop: 0, puff: 1.2 },
    }),
    /* Your line, right across. He would wipe it off. He would need a hand for that */
    crossed: (mt, t) => { const z = track(mt, [[0, 0], [0.09, 1, 1], [0.24, 0.1], [0.36, 0]]), k = smooth(0.12, 0.34, mt), itch = Math.sin(t * 11) * (Math.sin(t * 1.9) > 0.3 ? 1 : 0); return {
      x: 2 + 30 * z, y: 2 + 20 * z, turn: -0.02 + 0.13 * z, yaw: 0.7 * z, squash: 0.1 * z, lift: 10 * z - 4 * k, tilt: 0.03 + 0.12 * z, lid: [lerp(-0.1, 0.16, k), lerp(-0.1, 0, k)], bot: [0.12 * k, 0.04], slant: 0.02, pupil: [0.19, 0.2], cross: 1, brow: [[lerp(16, -5, k), 0.3], [24, -0.4]], mouth: { w: lerp(56, 23, k), l: lerp(10, 5, k), r: lerp(10, 1, k), top: 1, open: lerp(34, 5, k), grit: 1 - k, tooth: 14 * (1 - k), low: 10 * (1 - k), skew: -0.6, lip: 10 }, nose: itch * k,
      left: [-206, -190, 0.06], right: [210, -192, -0.06], curl: 0.3 + 0.2 * k * Math.abs(itch), shake: 1.2, sweat: 0, stare: 0, isle: { heat: 0.1, hop: 14 * z, puff: 0.2 },
    }; },
    /* he puts the world down. nothing happens. four billion years, and it has a flat side */
    dying: (mt, t) => { const k = smooth(0.12, 0.62, mt), oh = smooth(1.04, 1.22, mt); return {
      x: -30 * k, y: -58 * k - 12 * Math.sin(clamp((mt - 1) * 4) * Math.PI), turn: track(mt, [[0, -0.08], [0.62, 0.1], [1, 0.1], [1.14, -0.06, 1]]), yaw: 0.6 * k * (1 - oh), squash: -0.14 * k, roll: [430 * k, 120 * k * k], tilt: 1.4 * k, lid: [0.5 * oh, 0.42 * oh], bot: [0.24 * oh, 0.24 * oh], slant: -0.2, pupil: [0.15, 0.15], lead: [track(mt, [[0.6, 0.85], [0.9, 0.85], [1, 0, 1]]), track(mt, [[0.6, 0.5], [0.9, 0.5], [1, 0.1, 1]]), k], brow: [[lerp(6, 26, k) - 8 * oh, -0.4], [lerp(6, 32, k), -0.45]],
      mouth: { w: lerp(56, 26, k) + 40 * oh, l: lerp(14, -12, oh), r: lerp(13, -18, oh), top: 0, open: lerp(26, 18, k) + 10 * oh, grit: lerp(1 - k, 1, oh), tooth: 9 + 4 * oh, low: 0, tongue: 0 }, left: [-212, lerp(-188, -130, k), 0.12 - 0.24 * k], right: [lerp(216, 206, k), lerp(-190, -112, k), -0.12 + 0.3 * k], free: [k, k], up: smooth(0.72, 0.98, mt), curl: 0.1, shake: 0.6 * (1 - k), sweat: 0.6 * (1 - oh), stare: 0, isle: { heat: 0, hop: 0, puff: 0.7 * (1 - k) },
    }; },
    // ---- round two
    /* It grins. He looks from it to you and back. Now and then it has a go at his fingers */
    idle2: (mt, t, s) => {
      const [n, u] = nip(t), k = s.calm ? 0 : smooth(0.6, 1, mt), at2 = u < 2.4 && k > 0.01, d = n % 2 ? -1 : 1, eye = at2 ? hump(u, 0, 0.12, 0.95, 1.2) * k : 0, snap = at2 ? hump(u, 0.6, 0.66, 0.74, 0.9) * k : 0, off = at2 ? hump(u, 0.64, 0.7, 1.3, 1.9) * k : 0, you = 0.5 + 0.5 * Math.sin(t * 0.9 + 0.6) > 0.55 ? 1 : 0;
      return { ...SCARED, lead: [lerp(0, d * 0.7, eye), lerp(you ? -0.1 : 0.95, 0.9, eye), 1], pupil: [lerp(0.2, 0.12, off), lerp(0.2, 0.12, off)], brow: [[14 + 8 * off, -0.6], [18 + 8 * off, -0.65]], turn: -0.02 + Math.sin(t * 0.7) * 0.02, left: [d < 0 ? -14 * off : 0, d < 0 ? -44 * off : 0, d < 0 ? 0.2 * off : 0], right: [d > 0 ? 40 * off : 0, d > 0 ? 10 * off : 0, d > 0 ? -0.3 * off : 0], curl: 0.2 + 0.5 * off,
        orb: [d * 26 * snap, -128 + 8 * snap, 146 + 6 * snap], tilt: d * 0.12 * snap, o: { ...GRIN, lead: [d * 1.1, 0.35, eye], slant: 0.16 + 0.3 * eye, open: 26 + 34 * hump(u, 0.5, 0.62, 0.66, 0.7) * (at2 ? k : 0), grit: at2 && u > 0.45 && u < 0.7 ? 0 : 1, wide: 0.7 + 0.25 * snap } };
    },
    /* who is a big strong planet */
    smug2: (mt, t) => ({ ...SCARED, y: -6 + Math.sin(t * 5.2) * 4, turn: Math.sin(t * 2.6) * 0.07, lid: [0.4, 0.34], bot: [0.24, 0.26], slant: -0.1, pupil: [0.22, 0.22], lead: [0, 0.7, 1], brow: [[12, -0.35], [16, -0.4]], tilt: Math.sin(t * 2.6) * 0.17, orb: [Math.sin(t * 2.6) * 12, -132 + Math.abs(Math.cos(t * 2.6)) * -8, 148], o: { ...GRIN, lid: [0.4, 0.36], bot: [0.24, 0.24], slant: 0.05, pupil: [0.22, 0.24], lead: [0, 0.3, 0.6], brow: [[-2, 0.1], [10, -0.2]], wide: 0.95, open: 30 }, shake: 0.2, sweat: 0.4, stare: 0 }),
    /* they both have an idea. it is the same one */
    think2: (mt, t) => ({ ...SCARED, lead: [0.7, -0.8, 1], lid: [0.1, 0.24], brow: [[18, -0.3], [4, 0.1]], turn: -0.05, tilt: -0.1, drum: 1, orb: [4, -124, 146], o: { ...GRIN, lid: [0, 0.2], slant: 0, lead: [0.7, -0.85, 1], brow: [[16, -0.3], [-4, 0.3]], smile: 0.15, wide: 0.24, open: 18 }, shake: 0.2, stare: 0 }),
    /* butterfingers */
    rattled2: (mt, t) => { const y = track(mt, [[0, -40], [0.12, -66], [0.3, 26, 1], [0.38, 10], [0.5, -10], [0.62, 0]]), loose = hump(mt, 0, 0.05, 0.2, 0.28); return { ...SCARED, y: track(mt, [[0, -14], [0.12, -20], [0.3, 12, 1], [0.6, 0]]), lid: [-0.1, -0.1], pupil: [0.12, 0.13], lead: [0, 0.95, 1], brow: [[26, -0.7], [28, -0.75]], left: [-34 * loose, 26 * loose, -0.3 * loose], right: [34 * loose, 26 * loose, 0.3 * loose], curl: 0.05, spread: 1.3, orb: [Math.sin(mt * 16) * 10 * (1 - smooth(0.3, 0.7, mt)), -128 + y, 146], squish: track(mt, [[0.2, 0], [0.3, 0.18, 1], [0.42, -0.06], [0.6, 0]]), tilt: 0.16 * Math.sin(mt * 11) * (1 - smooth(0.4, 1, mt)), o: { ...GRIN, lid: [-0.1, -0.1], bot: [0, 0], slant: -0.35, pupil: [0.12, 0.13], brow: [[18, -0.5], [22, -0.55]], smile: -0.9, wide: 0.5, open: 26 + Math.sin(t * 27) * 3 }, shake: 2.2, sweat: 1, stare: 0, isle: { heat: 0.4, hop: track(mt, [[0, 26], [0.1, 38], [0.26, 0], [0.33, 9], [0.42, 0]]), puff: 1 } }; },
    /* it goes the way of all balls */
    hurt2: (mt, t, s) => { const f = titanHit(mt, s), hold = 0.4 + 0.26 * f, z = 1 - smooth(hold, hold + 0.09, mt), u = Math.max(0, mt - hold), bo = u ? Math.cos(u * 19) * Math.exp(-u * 5) : 1; return { ...SCARED,
      y: 18 * f * z, lid: [z > 0.5 ? 1 : 0.1, z > 0.5 ? 1 : 0.1], lead: [0, 0.9, 1], brow: [[lerp(14, 2, z), -0.5], [lerp(18, 4, z), -0.6]], squash: 0.1 * z, flat: z, squish: -(0.2 + 0.16 * f) * bo, orb: [0, -132 + 6 * bo, 146], left: [14 * z, 8 * z, 0.12 * z], right: [-14 * z, 8 * z, -0.12 * z], curl: 0.05, spread: 1.2, tilt: 0.05 * Math.sin(u * 14) * Math.exp(-u * 4),
      o: { ...GRIN, lid: [lerp(0.3, -0.1, z), lerp(0.1, -0.1, z)], bot: [0, 0], slant: -0.3, pupil: [0.13, 0.13], brow: [[10, -0.4], [14, -0.5]], smile: lerp(-0.4, -1, z), wide: lerp(0.5, 0.75, z), open: 34 }, shake: 2.6, sweat: 1, stare: 0, isle: { heat: 0.5, hop: 0, puff: 1 } }; },
    /* do not look. neither of us is going to look */
    dread2: (mt, t) => ({ ...SCARED, y: 10 + Math.sin(t * 33) * 1.2, duck: 1, lid: [-0.1, -0.1], pupil: [0.13, 0.14], lead: [0, 0.6, 0.5], brow: [[24, -0.7], [26, -0.75]], curl: 0.36, thumb: 0.1, o: { ...GRIN, smile: -0.8, wide: 0.5, open: 24 }, shake: 1.6, sweat: 1, stare: 0, isle: { heat: 0.2, hop: 0, puff: 0 } }),
    /* it wants to be thrown. it is asking to be thrown */
    windup2: (mt, t) => { const k = smooth(0, 0.8, mt), j = Stage.calm ? 0 : k, throb = 0.5 + 0.5 * Math.sin(t * 6.5); return { ...SCARED, y: 8 * k, lid: [0, 0], pupil: [0.13, 0.14], lead: [0, 0.8, 0.8], brow: [[22, -0.65], [24, -0.7]], orb: [Math.sin(t * 37) * 2.4 * j, -128 - 22 * k + Math.sin(t * 41) * 1.6 * j, 150 + 4 * throb * k], tilt: 0.1 * Math.sin(t * 3.1) * k, curl: 0.4, o: { ...GRIN, lid: [0.26, 0.24], bot: [0.16, 0.16], slant: 0.5, pupil: [0.13, 0.14], lead: [0, 0.4, 0.5], brow: [[-10, 0.75], [-8, 0.75]], smile: 0.75, wide: 0.9, open: 34 }, shake: 2.6 * k, sweat: 1, stare: 0, isle: { heat: 0.6 + 0.4 * k * (0.7 + 0.3 * throb), hop: 0, puff: 1.2 } }; },
    /* up over his head, and down on the desk with its mouth open */
    attack2: (mt) => ({ ...SCARED, y: track(mt, [[0, 8], [0.27, 26], [0.35, 26], [0.42, -20, 1], [0.6, -14], [1, 0]]), tall: track(mt, [[0, 0], [0.27, 60], [0.42, -8, 1], [1, 0]]), squash: track(mt, [[0.35, 0], [0.42, 0.14, 1], [0.7, 0]]), lid: [-0.1, -0.1], pupil: [0.12, 0.12], lead: [0, track(mt, [[0.1, 0.4], [0.27, -0.95], [0.42, 1, 1]]), 1], brow: [[24, -0.7], [26, -0.75]],
      orb: track(mt, [[0, [0, -150, 152]], [0.27, [0, -282, 150]], [0.35, [0, -276, 154]], [0.42, [0, -72, 160], 1], [0.58, [0, -74, 158]], [0.78, [0, -144, 146]], [1.05, [0, -128, 146]]]), squish: track(mt, [[0.27, -0.06], [0.36, -0.16], [0.42, 0.34, 1], [0.58, 0.3], [0.74, -0.1], [0.95, 0]]), tilt: track(mt, [[0, 0], [0.27, -0.1], [0.42, 0.03, 1], [0.9, 0]]), curl: track(mt, [[0, 0.4], [0.27, 0.2], [0.42, 0, 1], [0.9, 0.2]]), spread: track(mt, [[0.35, 1], [0.42, 1.35, 1], [0.8, 1]]),
      o: { lid: [track(mt, [[0, 0.2], [0.2, -0.1], [0.62, -0.1], [0.9, 0.36]]), track(mt, [[0, 0.2], [0.2, -0.1], [0.62, -0.1], [0.9, 0.36]])], bot: [track(mt, [[0.62, 0], [0.9, 0.24]]), track(mt, [[0.62, 0], [0.9, 0.24]])], slant: track(mt, [[0.6, 0.5], [0.9, 0.1]]), pupil: [0.12, 0.13], lead: [0, 1, track(mt, [[0.6, 1], [0.9, 0]])], brow: [[track(mt, [[0, -10], [0.2, 4], [0.42, -12, 1], [0.9, 2]]), track(mt, [[0.6, 0.75], [0.9, 0.1]])], [track(mt, [[0, -8], [0.2, 4], [0.42, -12, 1], [0.9, 8]]), track(mt, [[0.6, 0.75], [0.9, -0.1]])]], cross: 0, smile: track(mt, [[0.3, 0.8], [0.42, 0.35, 1], [0.8, 1]]), wide: track(mt, [[0, 0.9], [0.27, 0.9], [0.42, 1.12, 1], [0.8, 0.8]]), open: track(mt, [[0, 34], [0.12, 40], [0.27, 104], [0.35, 108], [0.42, 38, 1], [0.7, 34], [0.82, 46], [0.94, 26]]), grit: mt > 0.08 && mt < 0.385 ? 0 : 1 },
      shake: track(mt, [[0, 2.6], [0.42, 4, 1], [0.7, 1]]), sweat: 1, stare: 0, isle: { heat: 1, hop: track(mt, [[0.41, 0], [0.46, 16, 1], [0.62, 0]]), puff: 1.2 } }),
    /* The first time you see this the light has just come back on, and he has just dropped it. n: after that it only roars */
    roar2: (mt, t, s, n) => { const u = n > 1 ? mt + 0.2 : mt, k = smooth(0.17, 0.27, u); return { ...SCARED, y: track(u, [[0, 26], [0.1, 22], [0.24, -10, 1], [0.5, -2]]), lid: [u < 0.13 ? 1 : -0.1, u < 0.13 ? 1 : -0.1], pupil: [0.11, 0.12], lead: [0, 0.95, 1], brow: [[26, -0.75], [28, -0.8]], turn: Math.sin(t * 29) * 0.012 * k,
      orb: track(u, [[0, [0, -70, 140]], [0.1, [0, -76, 142]], [0.26, [0, -140, 172], 1], [0.42, [0, -120, 164]], [0.74, [0, -128, 158]], [0.86, [0, -116, 176], 1], [1.3, [0, -120, 168]], [1.7, [0, -124, 160]]]), squish: track(u, [[0, 0.36], [0.1, 0.3], [0.24, -0.16, 1], [0.4, 0.03], [0.5, 0]]), tilt: Math.sin(t * 3.3) * 0.08 * k, left: [-26 * (1 - k), 30 * (1 - k), 0], right: [26 * (1 - k), 30 * (1 - k), 0], curl: 0.3, spread: 1.25,
      o: { lid: [u < 0.15 ? 1 : 0.02, u < 0.15 ? 1 : 0.02], bot: [0.08 * k, 0.08 * k], slant: 0.42 * k, pupil: [0.1, 0.1], lead: [0, 0.15, 0.8], brow: [[lerp(-6, 8, k), 0.65], [lerp(-6, 8, k), 0.65]], cross: 0, smile: lerp(-0.5, 0.55, k), wide: lerp(0.5, 1.14, k), open: lerp(16, 100 - 34 * hump(u, 0.56, 0.7, 0.76, 0.84) + 12 * hump(u, 0.8, 0.86, 1.1, 1.5) + Math.sin(t * 23) * 5, k), grit: k > 0.3 ? 0 : 1 }, shake: 3, sweat: 1, stare: 0, isle: { heat: 1, hop: 20 * hump(u, 0, 0.03, 0.05, 0.2), puff: 1.2 } }; },
    /* it has never been so insulted. he has nothing to do with this. he has never seen this planet before */
    crossed2: (mt, t) => { const z = track(mt, [[0, 0], [0.09, 1, 1], [0.24, 0.1], [0.36, 0]]), k = smooth(0.12, 0.34, mt), oh = smooth(0.5, 0.62, mt); return { ...SCARED, y: 8 * z, lid: [-0.1, -0.1], pupil: [0.15, 0.15], lead: [lerp(0, 0.95, oh), lerp(0.95, -0.6, oh), 1], brow: [[24, -0.7], [26, -0.75]], orb: [24 * z, -128 + 18 * z, 146], tilt: 0.02 + 0.16 * z, squish: 0.06 * z, curl: 0.26,
      o: { ...GRIN, lid: [lerp(-0.1, 0.18, k), lerp(-0.1, 0.02, k)], bot: [0.1 * k, 0.02], slant: 0.04, pupil: [0.2, 0.21], cross: 1, brow: [[lerp(14, -6, k), 0.35], [18, -0.45]], smile: lerp(-0.7, -0.35, k), wide: lerp(0.6, 0.16, k), open: lerp(34, 13, k) }, shake: 0.6, sweat: 0.6, stare: 0, isle: { heat: 0.3, hop: 14 * z, puff: 0.3 } }; },
    /* He puts it down, gently, on your desk. It goes to sleep. Nothing happens. He looks at it. He could have done that the whole time */
    dying2: (mt, t) => { const k = smooth(0.12, 0.62, mt), oh = smooth(1.1, 1.26, mt), set = smooth(0.56, 0.62, mt); return { ...SCARED,
      x: lerp(0, -14, k), y: -16 * k - 12 * Math.sin(clamp((mt - 1.06) * 4) * Math.PI), turn: track(mt, [[0, 0], [0.62, 0.13], [1.02, 0.13], [1.16, -0.07, 1]]), yaw: 0.6 * k * (1 - oh), lid: [lerp(0, 0.5, oh), lerp(0, 0.42, oh)], bot: [0.24 * oh, 0.24 * oh], pupil: [lerp(0.13, 0.19, k), lerp(0.13, 0.19, k)], lead: [track(mt, [[0.12, 0], [0.62, 0.75], [0.98, 0.75], [1.08, 0, 1]]), track(mt, [[0.62, 0.95], [0.98, 0.95], [1.08, 0.05, 1]]), 1], brow: [[lerp(20, 26, k) - 12 * oh, -0.5 + 0.2 * oh], [lerp(22, 32, k), -0.55 + 0.1 * oh]],
      mouth: { w: lerp(40, 24, k) + 46 * oh, l: lerp(12, -12, oh), r: lerp(12, -19, oh), top: 0, open: lerp(24, 13, k) + 17 * oh, grit: lerp(1 - k, 1, oh), tooth: 9 + 5 * oh, low: 0, tongue: 0, skew: 0.1 },
      left: [-14 * set, 4 * set, -0.1 * set], right: [14 * set, 4 * set, 0.1 * set], up: smooth(0.72, 0.98, mt), curl: lerp(0.3, 0.06, set), spread: 1 + 0.25 * set, shake: 0.6 * (1 - k), sweat: 0.7 * (1 - oh), orb: [lerp(0, 96, k), lerp(-128, -66, k), lerp(146, 74, k)], squish: 0.16 * hump(mt, 0.56, 0.62, 0.64, 0.78), tall: 96 * k, doze: k, o: { ...GRIN, lid: [lerp(0.1, 1, k), lerp(0.1, 1, k)], smile: 0.8, wide: 0.2, open: 6 }, stare: 0, isle: { heat: 0.2 * (1 - k), hop: 0, puff: 0.7 * (1 - k) },
    }; },
  };
  const TITAN_HOW = { idle: [0.42, 0.05, 1.3], smug: [0.12, 0, 0.6], think: [0.36, 0.07, 1.5], rattled: [0.09, 0, 1.4, 0.3], hurt: [0.05, 0, 0, 0.2], dread: [0.14, 0, 1.2, 0.5], windup: [0.5, 0.1, 1], attack: [0.07, 0, 0, 0.1], roar: [0.2, 0.1, 1.6, 0.5], crossed: [0.05, 0, 0, 0.2], dying: [0.13, 0, 0.4, 0.4] };
  for (const m of Object.keys(TITAN_HOW)) TITAN_HOW[m + '2'] = TITAN_HOW[m]; TITAN_HOW.roar2 = [0.03, 0, 0, 0]; TITAN_HOW.smug2 = [0.36, 0.08, 1.3];
  const TITAN_LATE = { lead: 0, pupil: 0, lid: 0, bot: 0, slant: 0, o: 0.03, brow: 0.02, yaw: 0.03, x: 0.05, y: 0.05, turn: 0.05, mouth: 0.05, squash: 0.05, lift: 0.08, tilt: 0.1, left: 0.09, right: 0.06, up: 0.02, curl: 0.09, spread: 0.09, orb: 0.07, isle: 0.05 };
  const titanHit = force(), leaving = once(1.6), slip = turns(11.2, 2, 4.2), nip = turns(7.3, 2, 3.4);

  function buildAtlas() {
    seed(115000); A = { pose: acting(TITAN, TITAN_HOW, TITAN_LATE, { left: [-0.12, 0], right: [0.12, 0] }), look: F.gaze(300), sprites: [], yaw: swing(130, 19), tilt: swing(150, 13), jowl: swing(210, 9), eerie: swing(90, 19), nerve: swing(60, 15), hop: swing(300, 16), palm: swing(70, 4.5) };
    const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); A.sprites.push(s); return s; };
    // the face. it used to be longer
    A.face = form('-146,-100! -178,-76 -176,-34 -164,2 -176,36 -184,70 -160,100 -104,116 -44,122 0,114 46,122 106,116 162,100 188,68 180,34 166,2 178,-36 180,-78 148,-102! 80,-90 0,-84 -80,-90', { w: [3, 9], shade: 0.8, rough: 0.9, step: 6 });
    A.faceSh = blot('150,-130! 136,-90 150,-50 128,-12! 150,24 138,60 160,92! 110,132! 230,150! 230,-130!', { rough: 1.2 });
    A.faceFe = feather('142,-96 148,-52 130,-10 148,28 140,62 152,92', { n: 17, len: [10, 30], w: 7, dir: Math.PI + 0.1 });
    A.jaw = blot('-190,84! -120,104 -40,108 0,100 40,108 120,102 190,80! 190,140! -190,140!', { rough: 1 });
    A.top = blot('-200,-150! -186,-66! -140,-84 -104,-58! -66,-76 -34,-52! 0,-70 36,-52! 70,-76 106,-56! 142,-84 186,-62! 200,-150!', { rough: 1 });
    // he fell asleep on a beach once, holding all of this, with his sunglasses on
    A.shades = merge(blot('-112,-30! -66,-40 -18,-34! -12,-6 -22,26 -54,40 -92,32 -112,4', { rough: 0.5 }), blot('112,-32! 68,-42 18,-36! 12,-8 24,28 60,42 98,34 114,4', { rough: 0.5 }), blot('-24,-28! 24,-30! 20,-14! -20,-12!', { rough: 0.4 }), blot('-108,-28! -108,-14! -190,-18! -190,-30!', { rough: 0.6 }), blot('108,-30! 108,-16! 190,-20! 190,-32!', { rough: 0.6 }));
    A.lids = merge(blot('-14,-22! -44,-36 -92,-38 -110,-20! -98,-2 -90,8 -80,-20 -50,-28 -24,-14!', { rough: 0.7 }), blot('14,-24! 46,-38 96,-40 114,-22! 100,-2 92,10 82,-22 52,-30 26,-16!', { rough: 0.7 }));
    A.cheeks = all(['-40,58,.8 -84,68,6 -104,96,1', '40,58,.8 88,66,6 108,94,1', '-160,20,.6 -140,36,5 -118,38,.8', '-168,60,.6 -146,70,4 -128,68,.6', '-94,40,.5 -66,50,3.4 -36,44,.5', '34,46,.5 64,52,3.4 98,40,.5', '-6,104,1 0,112,4 -2,120,1', '-26,100,.6 0,96,3 28,100,.6', '-150,-6,.6 -140,4,3 -126,8,.6', '-152,10,.6 -140,18,2.6 -128,20,.6'], brush, { rough: 0.6 });
    A.nose = form('-13,-14 -16,14 -36,30 -42,50 -28,62 -12,58 0,66 14,58 30,62 44,48 38,28 18,12 13,-14 0,-20', { w: [2, 6], shade: 0.7, rough: 0.7 });
    A.noseSh = blot('6,-20! 12,12 28,30 18,46 28,74! 70,74! 56,10 24,-20!', { rough: 0.8 }); A.nares = merge(blot('-28,52! -23,43 -12,45 -10,56!', { rough: 0.3 }), blot('12,56! 15,45 26,43 29,52!', { rough: 0.3 }));
    A.zinc = form('-30,14! -8,6 12,6 32,12! 40,26! 14,24 -10,26 -38,30!', { w: [1.6, 3.8], rough: 0.8 });
    A.ear = form('0,-30 22,-40 42,-22 40,8 22,30 0,32! -8,6 -8,-14', { w: [2.4, 6], shade: 0.6 }); A.earLn = brush('8,-18,1 26,-22,4 26,0,4 12,10,1', { rough: 0.4 });
    // what hair he has comes out at the sides, like jam
    const curl = form('-22,4 -20,-14 -6,-22 12,-18 22,-4 18,14 2,22 -14,18', { w: [2, 3], rough: 0.8 }), cl = brush('-10,6,1 -8,-8,3.4 4,-12,3.4 11,-2,2.6 3,6,1', { rough: 0.3 });
    A.hair = bake((g) => { for (const [x, y, k] of [[0, 0, 1.2], [30, 14, 1], [14, 34, 0.9], [40, -10, 0.8], [-24, -14, 1]]) at(g, x, y, x * 0.02, k, () => { curl.draw(g, C.pale, C.ink); cl.fill(g, C.ink); }); }, [-56, -44, 68, 64]);
    A.mop = bake((g) => { for (let i = 0; i < 15; i++) { const u = (i - 7) / 7; for (const r of [0, 1]) at(g, u * (r ? 118 : 146), -20 - (1 - u * u) * (r ? 40 : 18) + (r ? -16 : 0), u, 1.1 - 0.2 * r, () => { curl.draw(g, C.pale, C.ink); cl.fill(g, C.ink); }); } }, [-180, -112, 180, 20]);       // it was under there the whole time
    // shoulders: two hills with a road between them
    A.hump = form('-470,90! -462,-50 -404,-136 -310,-172 -220,-164 -150,-126 0,-150 150,-126 222,-166 312,-174 404,-138 464,-50 474,90!', { w: [4, 10], shade: 1.4, rough: 1.4, step: 8 });
    A.humpSh = blot('-240,-190! -262,-120 -226,-60 -250,10 -220,100! 500,100! 500,-60 420,-84 380,-150! 340,-130 250,-150 200,-200!', { rough: 1.8, step: 8 });
    A.humpFe = feather('-246,-170 -262,-120 -228,-60 -250,10 -224,80', { n: 18, len: [18, 54], w: 11, dir: Math.PI - 0.1 });
    A.strap = merge(blot('-370,-172! -330,-186! -300,-120 -296,60! -340,60! -346,-90!', { rough: 1 }), blot('330,-186! 372,-172! 350,-90 344,60! 300,60! 304,-110!', { rough: 1 }));       // the tan line of a vest he no longer owns
    // the world: the underside he knows by heart
    A.globe = bake(paintGlobe, [-380, 60, 380, 378]);
    A.crumb = bake((g) => { form('-10,-6! 2,-11! 12,-3! 6,9! -7,8!', { w: [1.8, 4] }).draw(g, C.accent, C.ink); blot('2,-11! 12,-3! 6,9! 1,1!').fill(g, C.ink); }, [-16, -16, 18, 16]);
    A.orb = bake(paintOrb, [-164, -164, 164, 164]);
    A.ridge = form('-66,4! -48,-22! -34,-14! -14,-38! 4,-20! 22,-30! 40,-8! 62,10! 30,12 -20,16', { w: [2.4, 6], shade: 1.2, rough: 0.8 });
  }
  function paintGlobe(g) {
    seed(115400); const r = 365;
    dot(g, 0, 0, r + 9, r + 9, C.ink); dot(g, 0, 0, r, r, C.deep);
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip();
    for (const q of ['-380,120,2 -200,186,4.4 0,206,4.4 200,186,4.4 380,120,2', '-150,0,3 -128,200,4.4 -70,370,2', '160,0,3 134,200,4.4 76,370,2']) brush(q, { rough: 0.8, step: 8 }).fill(g, C.ink);
    const land = (str, sh) => { const f = form(str, { w: [2.4, 6], shade: 1, rough: 2.2 }); f.draw(g, C.accent, C.ink); f.within(g, () => { for (const q of sh) blot(q, { rough: 2 }).fill(g, C.ink); }); };
    land('-400,40! -300,80 -210,60! -160,100 -176,146 -132,166! -118,200 -146,222 -130,262! -166,290 -184,262! -214,250 -250,262 -300,240 -400,220!', ['-230,60! -196,120 -222,170 -180,206 -200,262! -150,330! -110,220 -130,160 -160,110!']);
    land('90,60! 130,130 112,166 142,184! 132,214 158,240! 196,240 208,262 236,240! 262,226 300,240 420,140! 420,40!', ['210,60! 236,120 214,160 246,200 224,240! 300,280! 420,180! 420,60!']);
    // here be Greg
    say(g, 'HERE BE', -40, 214, 17, 0.02, C.pale, 'Display'); say(g, 'GREG', -40, 236, 23, 0.02, C.pale, 'Display');
    // it says so right on it
    at(g, 90, 220, Math.PI - 0.16, 1, () => { form('-52,-21! 52,-23! 53,21! -53,22!', { w: [2, 5.4], rough: 0.7 }).draw(g, C.pale, C.ink); say(g, 'THIS WAY', 0, -9, 17, 0, C.hot, 'Display'); say(g, 'UP', 14, 10, 18, 0, C.hot, 'Display'); g.fillStyle = C.hot; g.beginPath(); g.moveTo(-22, 0); g.lineTo(-9, 11); g.lineTo(-17, 11); g.lineTo(-17, 18); g.lineTo(-27, 18); g.lineTo(-27, 11); g.lineTo(-35, 11); g.fill(); });
    blot('-380,214! -290,252 -200,296 -100,322 0,332 100,324 200,296 300,246 380,204! 380,400! -380,400!', { rough: 1.6 }).fill(g, C.ink);
    feather('-300,248 -200,294 -100,320 0,330 100,322 200,294 300,244', { n: 44, len: [12, 36], w: 10, dir: -Math.PI / 2 + 0.2, flat: 1 }).fill(g, C.ink);
    g.restore(); g.beginPath(); g.arc(0, 0, r + 1, 0.05, Math.PI - 0.05); g.lineWidth = 14; g.strokeStyle = C.ink; g.stroke();
  }
  /* the same world, once he has got a proper look at it */
  function paintOrb(g) {
    seed(115600); const r = 146; dot(g, 0, 0, r + 12, r + 12, C.ink); dot(g, 0, 0, r + 6, r + 6, C.pale); dot(g, 0, 0, r + 1, r + 1, C.ink);
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.fillStyle = C.deep; g.fillRect(-r, -r, r * 2, r * 2); for (const q of ['-150,-10,2 -60,8,3.4 60,8,3.4 150,-10,2', '-150,64,2 -60,96,3.4 60,96,3.4 150,64,2', '-60,-150,2 -84,0,3.4 -60,150,2', '60,-150,2 84,0,3.4 60,150,2']) brush(q, { rough: 0.6, step: 8 }).fill(g, C.ink);
    const land = (str) => { const f = form(str, { w: [2, 4.4], shade: 0.7, rough: 1.8 }); f.draw(g, C.accent, C.ink); };
    land('-160,-60! -120,-110 -60,-140 -20,-150! -30,-116 -8,-100! -30,-78 -70,-84 -100,-60! -120,-30 -160,-20!'); land('10,-150! 70,-140 124,-100 160,-50! 130,-40 104,-60! 70,-84 36,-78 20,-100! 34,-122!');
    land('-160,10! -122,0 -112,34! -128,70 -100,96! -70,110 -60,140! -120,130 -160,80!'); land('160,0! 122,6 108,36! 122,74 96,92! 70,100 66,140! 120,130 160,80!'); land('-34,122! 0,112 40,120! 30,160! -30,160!');
    blot('60,-160! 116,-80 128,0 104,80 40,150! 170,170! 170,-160!', { rough: 1.6 }).fill(g, C.ink); feather('70,-140 116,-80 128,0 104,80 50,140', { n: 22, len: [8, 24], w: 6, dir: Math.PI }).fill(g, C.ink);
    g.restore();
  }

  /* the ball drop: 0 it is on his back .. 1 it is in his hands */
  const dropAt = (e) => clamp((e - 0.3) / 0.6);
  const stareAt = (t, s, p) => (s.mood === 'idle' && !s.calm ? F.beat(t, 11.2, 3.4, 0.26, 0.12, 0.6) * p.stare * (1 - clamp(s.hurt * 2)) : 0);
  /* everything he has to bear, worked out once a frame */
  function bear(s, t) {
    const p = A.pose(s, t); if (A.r && A.r.p === p) return A.r;
    const cut = A.pose.cut, calm = s.calm ? 0 : 1, blow = s.hurt * s.hurt, k = dropAt(s.enraged), dark = k > 0.5, down = k < 1 ? k * k : 1, two = s.enraged > 0.5, lean = clamp(A.eerie(stareAt(t, s, p), t, cut)), load = clamp(A.nerve(s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0, t, cut));
    /* the page is loaded. He looks. He smiles with all his teeth. He holds on to the only thing there is to hold on to, and that is the world */
    const l1 = smooth(0.12, 0.34, load), l2 = smooth(0.4, 0.68, load), l3 = smooth(0.7, 1, load), every = lerp(2.9, 1.35, load), g0 = ((t + 0.9) % every) / every, peek = l1 * hump(g0, 0, 0.05, lerp(0.2, 0.55, load), lerp(0.28, 0.62, load));
    const breath = Math.sin(t * 1.9) * (1 - lean), strain = (p.shake + 1.4 * l3) * calm * (1 - lean) * (1 - k * 0.5), tr = (n) => noise1(t * 21, n) * 1.7 * strain, lift = p.lift + 30 * l3 * (1 - down) - 4 * s.beat, a = (leaning(t, s) + A.tilt(p.tilt + 0.075 * l3, t, cut)) * (dark ? 0.55 : 1);
    const see = A.look(s, t, p.x, dark ? -300 : -118), away = l1 * (1 - peek) * 0.85, w = p.lead[2] * (1 - l1), lx = lerp(lerp(lerp(see.x, 0.55, away), -0.1, peek), p.lead[0], w), ly = lerp(lerp(lerp(see.y, -0.5, away), 1, peek), p.lead[1], w), across = s.cross > 0 && s.cross < 1 && s.mood !== 'crossed' ? 1 : 0, look = across ? { x: lerp(-1, 1, s.cross), y: lerp(-0.9, 0.9, s.cross) } : { x: lx, y: ly };
    const yaw = clamp(A.yaw((p.yaw + look.x * 0.4 + 0.5 * l3) * (1 - lean), t, cut), -1.2, 1.2);
    const [ox, oy, or] = p.orb, orb = { x: ox + tr(8) + 20 * l3 * down, y: lerp(-538, oy + breath * 2 - 10 * l3, down) + lift * (dark ? 0 : 1), r: lerp(365, or, down), a: a + (dark ? p.tilt * 0.5 : 0) };
    /* round one: hands go where the world goes. round two: they are wherever its cheeks are */
    // in round two the left hand holds on higher up, and when it is bitten it goes up, not out: the volcano hid all of it but the fingertips
    const ca = Math.cos(a), sa = Math.sin(a), rest = TITAN.rest, hands = [0, 1].map((i) => {
      const d = i ? 1 : -1, h = two ? (i ? rest.right : rest.left) : i ? p.right : p.left, e = two ? (i ? p.right : p.left) : [0, 0, 0], loose = clamp(p.free[i]), dy = h[1] + 538, X = lerp(h[0] * ca - dy * sa, h[0], loose), Y = lerp(-538 + h[0] * sa + dy * ca + lift, h[1], loose);
      const or2 = orb.r * (1 + p.squish * 0.55), ob = orb.a * 0.8 * d, cx = orb.x + d * (or2 * 0.97 + 34) + e[0], cy = orb.y + orb.r * (0.62 - ob) + (i ? 26 : 14) + e[1], duck = p.duck;
      return [lerp(X, lerp(cx, orb.x + d * 84, duck), down) + tr(3 + i), lerp(Y, lerp(cy, orb.y + 22, duck), down) + tr(5 + i), lerp(h[2] + a * (1 - loose), lerp(-0.52 * d + e[2], -0.42 * d, duck), down)].map((v, n) => lerp(v, [d * 208 + tr(3 + i), -168 + d * 6 + Math.sin(t * 2.2 + i) * 3 + tr(5 + i), -0.1 * d][n], clamp(p.up)));
    });
    const fy = lerp(-118, -300 + p.tall, down), hy = fy + p.y * (dark ? 0.5 : 1) + breath * 1.6 + tr(2) - lean * 4 + 9 * l3 * (1 - down), jig = clamp((A.jowl(hy, t, cut) - hy) * 0.9, -20, 20);
    const since = A.pose.since, nap = A.pose.own && !cut && since < 0.16 ? Math.sin(since / 0.16 * Math.PI) : 0, hop = Math.max(0, A.hop(p.isle.hop + 26 * blow + 3 * s.beat, t, cut)), gust = clamp((hop - A.palm(hop, t, cut)) * 0.03 + 0.1 * Math.sin(t * 0.8) - 0.25 * l3, -1, 1);
    return (A.r = { p, cut, calm, blow, k, dark, down, lean, l1, l2, l3, breath, tr, a, look, yaw, orb, hands, jig, nap, hop, gust, me: { x: p.x + 16 * (1 - down) * (1 - p.flat) + tr(1) + 18 * l3 * (1 - down), y: hy, k: lerp(1, 0.84, down) } });
  }
  function boss(g, t, s) {
    s = leaving(s, t); const r = bear(s, t), { p, calm, blow, dark, down, lean, orb, hands, me, breath } = r;
    g.save(); if (p.sink) g.translate(0, p.sink); if (blow) g.translate(noise1(t * 40, 6) * 11 * blow * calm, 8 * blow);
    // ---- the back that holds everything
    at(g, 0, 40, r.a * 0.4, 1, () => { g.translate(0, -40 + breath * 2 - down * 96 + p.lift * 0.12 * (1 - down)); const night = dark && p.doze < 0.5; A.hump.draw(g, night ? C.ink : C.hot, night ? C.hot : C.ink); if (!night) { A.hump.within(g, () => A.strap.fill(g, C.pale)); shade(g, A.hump, () => { A.humpSh.fill(g, C.ink); A.humpFe.fill(g, C.ink); }); } });
    const arms = () => { arm(g, hands[0], -1, down); arm(g, hands[1], 1, down); }; if (dark) arms();
    // ---- the face, and what is on top of it. In round one the arms come up in FRONT of his ears: behind them a hand was a hand with nobody on it
    face(g, t, s, r); if (!dark) arms();
    if (!dark) {
      at(g, orb.x + p.roll[0], orb.y + p.roll[1], orb.a, orb.r / 365, () => { A.globe.draw(g); greg(g, t, lean); lash(g, t, s, lean); });
      for (let i = 0; i < 6; i++) { const u = (t * 0.62 + i * 0.37) % 1, x = hash(i * 7 + Math.floor(t * 0.62 + i * 0.37)) * 220; if (i > (p.shake + 1.5 * r.l3) * 1.3 || p.doze > 0.2) continue; at(g, x, -196 + u * u * 230 - Math.abs(x) * 0.12, t * 5 + i, 0.8 * (1 - u * 0.4), () => A.crumb.draw(g)); }       // that was Belgium
      // the forehead is behind the ocean, so that is where the rest of it goes
      const sq = p.squash + blow * 0.1; if (BT.Doodles) at(g, me.x, me.y, p.turn + lean * 0.05, me.k * (1 + sq * 0.36), () => BT.Doodles.draw(g, t, { eyes: [[-56 + r.yaw * 6, 0, 28], [60 + r.yaw * 6, -2, 30]], mouth: [r.yaw * 6, 82, clamp(p.mouth.w * 0.85, 34, 60)], chin: [0, 122 + Math.max(0, p.mouth.open - 34) * 0.9], brow: [0, -92, 52], top: [0, -118, 100, 70], k: 1.35 }), me.k * (1 - sq));
    } else orbFace(g, t, s, r);
    hand(g, t, r, hands[0], -1); hand(g, t, r, hands[1], 1); if (!dark && !down) { wrist(g, hands[0], -1); wrist(g, hands[1], 1); }
    g.restore();
  }
  /* shoulder, elbow, hand. On a narrow phone he keeps his elbows in, or there would be two hands and no arms */
  function arm(g, h, d, down) {
    const r = Stage.view.r, sx = d * lerp(Math.min(236, r - 10), 380, down), sy = lerp(66, 20, down), ex = d * lerp(Math.min(300, r + 24), Math.min(330, r + 70), down), ey = lerp(-62, -40, down), wx = h[0] - Math.sin(h[2]) * 26, wy = h[1] + Math.cos(h[2]) * 34;
    tube(g, [[sx, sy, 150], [lerp(sx, ex, 0.62), lerp(sy, ey, 0.5), 146], [ex, ey, 118], [lerp(ex, wx, 0.55) + d * 6, lerp(ey, wy, 0.55), 92], [wx, wy, 62]], C.hot, { w: [2.4, 6], ink: C.ink, inside: (c, u, n) => F.combed(c, u, n, d < 0 ? 0.22 : 0.02, C.ink, 5 + d) });
    const on = (u, off, w) => [lerp(ex, wx, u) - d * off, lerp(ey, wy, u) + off * 0.2, w];
    line(g, [on(0.1, 26, 0.8), on(0.42, 22, 4.6), on(0.8, 12, 0.8)], C.ink);
  }
  /* the two edges of the wrist, over the seam between hand and arm, so that the outline runs through from the thumb to the elbow */
  function wrist(g, h, d) {
    const r = Stage.view.r, ex = d * Math.min(300, r + 24), c = Math.cos(h[2]), n = Math.sin(h[2]), P = (x, y, w) => [h[0] + (c * x - n * y) * 1.14, h[1] + (n * x + c * y) * 1.14, w], b = P(0, 30), q = Math.atan2(-62 - b[1], ex - b[0]), X = [b[0] + Math.cos(q) * 30, b[1] + Math.sin(q) * 30], nx = -Math.sin(q), ny = Math.cos(q);
    for (const e of [-1, 1]) line(g, [P(e * 27, 6, 1.4), P(e * 29, 24, 3.8), [X[0] - e * nx * 39, X[1] - e * ny * 39, 1.2]], C.ink);
  }
  /* The back of a hand, wrist at 0,0, fingers up, thumb toward the middle of the picture. They are as sunburnt as the rest of him, in every round.
     One silhouette: first all of it in ink, then all of it in skin, so there is no seam where a finger grows out */
  const DIGIT = [[27, -58, 24, 60, 0.17], [8, -67, 25, 70, 0.0], [-12, -65, 24, 63, -0.17], [-30, -52, 20, 47, -0.37]];
  function hand(g, t, r, h, d) {
    const p = r.p, walk = (i) => (p.drum > 0.5 && d > 0 ? Math.max(0, Math.sin(t * 8 - i * 1.1)) * 0.4 : Math.max(0, Math.sin(t * 1.7 + d + i * 0.8) - 0.7) * 0.6 * (1 - r.lean)), pull = clamp(0.35 + p.shake * 0.3 + r.l3), curl = lerp(p.curl, 0.5, r.l3);
    at(g, h[0], h[1], h[2], -d * 1.14, () => {
      const D = DIGIT.map(([x, y, w, l, a], i) => { const c = clamp(curl * (0.8 + 0.2 * i) + walk(i), 0, 1), k = l * (1 - 0.62 * c), q = a * p.spread + 0.05, sn = Math.sin(q), cs = Math.cos(q), bow = (i - 1.2) * -1.6 * (1 - c) + 2; return { w, c, q, pts: [[x - sn * 16, y + cs * 16, w * 1.02], [x + sn * k * 0.42 + bow, y - cs * k * 0.42, w * 1.04], [x + sn * k * 0.8 + bow, y - cs * k * 0.8, w * 0.95], [x + sn * k + bow * 0.4, y - cs * k, w * 0.86]] }; });
      const a = p.thumb, ux = Math.cos(a), uy = Math.sin(a), T2 = [[12, -12, 30], [34, -24, 27], [34 + ux * 27, -24 + uy * 27, 24], [34 + ux * 48, -24 + uy * 48 - 2, 20]], P1 = [[0, 14, 52], [0, -6, 58], [-1, -34, 73], [0, -50, 70]], P2 = [[0, 34, 50], [0, -6, 58], [-1, -34, 73], [0, -50, 70]];
      tube(g, P1, C.ink, { w: [2.4, 5.4], ink: C.ink, blunt: 0.36 }); for (const f of D) tube(g, f.pts, C.ink, { w: [2.2, 5.2], ink: C.ink, blunt: 1.1 }); tube(g, T2, C.ink, { w: [2.2, 5.2], ink: C.ink, blunt: 1.15 });
      tube(g, P2, C.hot, { w: [0, 0], blunt: 0.36 }); for (const f of D) tube(g, f.pts, C.hot, { w: [0, 0], blunt: 1.1 }); tube(g, T2, C.hot, { w: [0, 0], blunt: 1.15 });
      D.forEach((f, i) => {
        const [b, m, n, e] = f.pts, sn = Math.sin(f.q), cs = Math.cos(f.q); if (i < 3) { const z = D[i + 1].pts, wx = (b[0] + z[0][0]) / 2, wy = Math.min(b[1], z[0][1]) - 6; line(g, [[wx + (m[0] - z[1][0]) * 0.1, wy - 17, 0.6], [wx, wy - 4, 3.6], [wx * 0.94, wy + 9, 0.6]], C.ink); }       // where two fingers part
        line(g, [[b[0] - 7, b[1] + 1, 0.6], [b[0] - 1, b[1] - 6, 3.8], [b[0] + 7, b[1], 0.6]], C.ink);                                   // the knuckle
        if (pull > 0.4) line(g, [[b[0], b[1] + 8, 0.6], [b[0] * 0.72, -26, 2.8 * pull], [b[0] * 0.4, 2, 0.6]], C.ink);                    // the sinew behind it, when he has to hold tight
        if (f.c < 0.62) for (const [q, w] of [[m, 2.6], [n, 2]]) line(g, [[q[0] - cs * f.w * 0.26, q[1] - sn * f.w * 0.26 + 1.6, 0.5], [q[0], q[1] - 1, w], [q[0] + cs * f.w * 0.26, q[1] + sn * f.w * 0.26 + 1.6, 0.5]], C.ink);
        at(g, e[0], e[1] - 2, f.q, 1, () => { dot(g, 0, 0, f.w * 0.37, f.w * 0.5, C.ink); dot(g, 0, 0.6, f.w * 0.37 - 2, f.w * 0.5 - 2.2, C.pale); });
      });
      const e = T2[3], m = T2[2]; line(g, [[m[0] - 3, m[1] + 8, 0.5], [m[0], m[1] - 1, 2.8], [m[0] - 1, m[1] - 9, 0.5]], C.ink); line(g, [[8, -34, 0.6], [22, -30, 3.6], [30, -12, 0.6]], C.ink); at(g, e[0] + 1, e[1], a + Math.PI / 2, 1, () => { dot(g, 0, 0, 7.6, 10.4, C.ink); dot(g, 0, 0.6, 5.6, 8.2, C.pale); });
    }, 1.14);
  }
  function face(g, t, s, r) {
    const { p, lean, dark, me: f, yaw, look, l2, l3, blow } = r, shy = dark && p.doze < 0.5, itch = flyAt(t), here = s.mood === 'idle' && !s.calm && !dark ? (1 - lean) * (1 - r.l1) : 0, sat = itch.near * here, tw = p.nose + sat * Math.sin(t * 13) * (Math.sin(t * 2.3) > -0.2 ? 1 : 0), sq = (dark ? p.squash * 0.4 : p.squash) + blow * 0.1;
    at(g, f.x, f.y, p.turn + lean * 0.05 + 0.06 * l3, f.k * (1 + sq * 0.36), () => {
      for (const d of [-1, 1]) { at(g, d * 172 - yaw * 4, -84, d * (0.25 + 0.03 * Math.sin(t * 2 + d)) - r.jig * 0.008 * d, d * 1.02, () => A.hair.draw(g), 1.02); at(g, d * 168 - yaw * 6, -22, d * (0.1 + 0.06 * Math.max(0, Math.sin(t * 1.3) - 0.8)) + r.jig * 0.012 * d, d, () => { A.ear.draw(g, C.hot, C.ink); A.earLn.fill(g, C.ink); }, 1); }
      const drop = Math.max(0, p.mouth.open + s.talk * 12 - 34) * 0.9, jaw = (x, y, o) => { const k = smooth(40, 118, y), q = smooth(10, 100, y); o[0] = x * (1 - drop * 0.0012 * k + r.jig * 0.004 * q); o[1] = y + drop * k + r.jig * q; };
      A.face.draw(g, C.hot, C.ink, jaw); A.face.within(g, () => { g.save(); g.translate(yaw * 5, 0); A.shades.fill(g, C.pale); g.restore(); }, jaw); shade(g, A.face, () => { A.faceSh.fill(g, C.ink); A.faceFe.fill(g, C.ink); A.jaw.fill(g, C.ink, jaw); if (!dark) A.top.fill(g, C.ink); }, jaw);
      g.save(); g.translate(yaw * 6, 0); A.lids.fill(g, C.ink); A.cheeks.fill(g, C.ink, jaw);
      const nx = lerp(look.x, 0, sat), ny = lerp(look.y, 0.62, sat), shut = lean > 0.1 || sat > 0.5 || p.glad > 0.5 || p.cross || s.mood === 'hurt' || p.duck > 0.1 || s.mood === 'dying' ? 0 : Math.max(F.blink(t, 3.3), blow > 0.4 ? 0.8 : 0, r.nap), paint = { fill: C.pale, hi: C.pale, ink: C.ink, vein: C.hot, skin: C.pale, shut: C.hot, lash: C.ink };
      /* round two: he looks over the top of it, so whatever he looks at has to be up here */
      const brink = shy ? (r.orb.y - Math.sqrt(Math.max(0, r.orb.r * r.orb.r - 3000)) * (1 - p.squish) - 9 - f.y) / f.k : undefined;
      for (const [i, x, y, z] of [[0, -56, 0, 25], [1, 60, -2, 29]]) {
        const cross = sat * (i ? -0.85 : 0.85) + p.flat * (dark ? 0 : i ? 0.7 : -0.35), pop = sq > 0.2 && !dark, wince = shut < 0.5 && !pop && p.lid[i] < 0.9 && (sq > 0.05 || s.mood === 'hurt') && s.mood !== 'attack' && s.mood !== 'crossed' && s.mood !== 'idle' ? (i ? -1 : 1) : 0;
        if (pop) { g.save(); g.translate(x * 1.16, y); g.scale(1.05, 1.05 * (1 + sq * 0.36) / (1 - sq)); g.translate(-x, -y); } if (!wince && p.lid[i] < 0.9) dot(g, x, y, z + 6.4, z + 5.8, C.ink);
        eyeball(g, { x, y, r: z, wince: dark && s.mood === 'hurt' && p.lid[i] > 0.9 ? (i ? -1 : 1) : wince, look: { x: lerp(lerp(nx, i ? -1.05 : 1.05, p.cross), 0, lean) + cross, y: lerp(lerp(ny, 0.5, p.cross), 0.3, lean) - p.flat * (dark || i ? 0 : 1.15) }, pupil: p.pupil[i] * (1 - lean * 0.4) * (1 - 0.3 * l2), top: Math.max(lerp(p.lid[i], -0.1, Math.max(l3, l2 * 0.4)) * (1 - lean), shut), bot: Math.max(p.bot[i] * (1 - l3), shut * 0.4), ang: (i ? -1 : 1) * lerp(p.slant, -0.3, l3), glad: p.glad > 0.5, floor: brink }, paint); if (pop) g.restore();
      }
      const bz = sat * 8, bl = 12 * l3 + 5 * r.l1; F.brow(g, -56, 0, { up: p.brow[0][0] + bz + bl + s.talk * 3, ang: lerp(lerp(p.brow[0][1], 0, lean), -0.6, l3), arch: 0.4, w: 1.7, s: 1.4 }, C.ink); F.brow(g, 58, 0, { up: p.brow[1][0] - bz * 0.6 + bl + s.talk * 3, ang: lerp(lerp(p.brow[1][1], 0, lean), -0.65, l3), arch: 0.4, w: 1.7, s: 1.4, flip: -1 }, C.ink); g.restore();
      const m = { ...p.mouth }; m.open += s.talk * 18 * Math.abs(Math.sin(t * 11)); m.grit *= 1 - s.talk * 0.8; if (lean) { m.w += 26 * lean; m.l -= 18 * lean; m.r -= 14 * lean; m.open = lerp(m.open, 20, lean); }
      if (l2 > 0.01) { m.grit = lerp(m.grit, 1, l2); m.w = lerp(m.w, 78, l2); m.l = lerp(m.l, -6, l2); m.r = lerp(m.r, -8, l2); m.skew *= 1 - l2; m.open = lerp(m.open, 24, l2) + Math.sin(t * 31) * l2; m.tooth = lerp(m.tooth, 14, l2); }
      if (sat > 0.3) { m.w = lerp(m.w, 24, sat); m.skew = 0.9; m.l -= 10 * sat; m.open = lerp(m.open, 9, sat); m.grit *= 1 - sat; m.tooth *= 1 - sat; m.low *= 1 - sat; if (Math.sin(t * 5.4) > 0.3) for (let i = 0; i < 3; i++) line(g, [[24 + i * 7, 70, 0.6], [26 + i * 9, 58, 3.4], [22 + i * 12, 44, 0.6]], C.ink); }       // he tries to blow it off
      g.save(); g.translate(yaw * 7, 84 + r.jig * 0.7); F.mouth(g, m, { ink: C.ink, teeth: C.pale, tongue: C.pale, throat: C.ink }, { n: 8 }); if (m.open > 14 && !sat && m.tooth > 3) { const y = m.top * 0.5 + (m.l + m.r) * 0.25; g.fillStyle = C.ink; g.fillRect(-3, y - 4, 6, m.grit > 0.5 ? m.open * 0.56 : Math.min(m.open, m.tooth) + 8); } g.restore();
      at(g, tw * 4 + yaw * 11, -Math.abs(tw) * 3 + r.jig * 0.25, tw * 0.07, 0.7, () => { A.nose.draw(g, C.hot, C.ink); shade(g, A.nose, () => A.noseSh.fill(g, C.ink)); A.nares.fill(g, C.ink); A.zinc.draw(g, C.pale, C.ink); }, 1);
      if (dark) at(g, 0, -84, Math.sin(t * 1.1) * 0.02 - r.jig * 0.004, 1.06, () => A.mop.draw(g));
      if (here > 0.4) fly(g, t, itch.x + tw * 4 + 2 + itch.walk + yaw * 11, lerp(itch.y + 30, 12, itch.near) - Math.abs(tw) * 3, 1.15, C.ink, C.pale, itch.sat, itch.sat ? null : C.pale);
      sweat(g, t, p.sweat * (1 - lean), C.pale, C.ink, 118, -20); bead(g, t, l2, C.pale, C.ink, -128, -44, 112);
    }, f.k * (1 - sq));
  }
  /* one serpent, small, unbothered. it lives between the two big ones */
  function greg(g, t, hide) {
    const u = t % 6.4, dive = Math.max(hide > 0.05 ? 1 : 0, u > 5.4 ? Math.sin((u - 5.4) * Math.PI) : 0), y = 278 + dive * 34, w = (i) => Math.sin(t * 2.2 - i * 0.9) * 3;
    g.save(); g.translate(-12, 0); g.save(); g.beginPath(); g.rect(-130, 180, 240, 104); g.clip();
    for (const [x, r] of [[34, 10], [8, 13], [-22, 15]]) { const q = y + 6 + w(x * 0.1); line(g, [[x - r, q + 14, 12], [x - r * 0.6, q - r * 0.7, 14], [x + r * 0.6, q - r * 0.7, 14], [x + r, q + 14, 12]], C.ink); line(g, [[x - r, q + 14, 6], [x - r * 0.6, q - r * 0.7, 8], [x + r * 0.6, q - r * 0.7, 8], [x + r, q + 14, 6]], C.accent); }
    const hy = y - 14 + w(6); line(g, [[-50, y + 20, 15], [-54, hy + 6, 15], [-66, hy, 16], [-82, hy + 4, 10]], C.ink); line(g, [[-50, y + 20, 9], [-54, hy + 6, 9], [-66, hy, 10], [-81, hy + 4, 5]], C.accent); dot(g, -65, hy - 5, 4.6, 4.6, C.ink); dot(g, -65, hy - 5, 3.2, 3.2, C.pale); dot(g, -66 + Math.sin(t * 0.8) * 1.2, hy - 5, 1.5, 1.7, C.ink);
    g.restore(); line(g, [[-104, 284, 0.6], [-60, 281, 3.4], [10, 283, 3.8], [58, 281, 0.6]], C.ink); g.restore();
  }
  /* now and then the ocean opens, and looks at you, and closes */
  function lash(g, t, s, k) {
    if (k < 0.02) return; const h = 40 * smooth(0, 0.6, k), w = 104, y = 236; g.save(); g.translate(-22, y);
    const lens = (e) => { g.beginPath(); g.moveTo(-w - e, 6); g.bezierCurveTo(-w * 0.5, -h * 1.5 - e, w * 0.5, -h * 1.5 - e, w + e, 2); g.bezierCurveTo(w * 0.5, h * 1.2 + e, -w * 0.5, h * 1.2 + e, -w - e, 6); g.closePath(); };
    lens(9); g.fillStyle = C.ink; g.fill(); lens(0); g.fillStyle = C.pale; g.fill(); g.save(); g.clip(); const q = { x: clamp(s.look.x / 300, -1, 1) * 16 * (1 - k), y: 6 + 5 * k }; dot(g, q.x, q.y, 34, 34, C.ink); dot(g, q.x, q.y, 30, 30, C.hot); dot(g, q.x, q.y, 13 - 4 * k, 13 - 4 * k, C.ink); dot(g, q.x - 11, q.y - 11, 5, 5, C.pale); lens(0); g.lineWidth = 9; g.strokeStyle = C.ink; g.stroke(); g.restore();
    for (let i = 0; i < 7; i++) { const u = (i - 3) / 3, x = u * w * 0.8, b = -h * 1.05 * (1 - u * u * 0.8); line(g, [[x, b, 7], [x + u * 10, b - 10 * k, 5], [x + u * 16, b - 22 * k, 1]], C.ink); }
    g.restore();
  }
  /* round two: it was only ever pretending to be a floor */
  function orbFace(g, t, s, r) {
    const { p, orb: o, lean, blow, l2, l3 } = r, f = p.o, k = o.r / 146, doze = p.doze > 0.5, breath = Math.sin(t * 2.3), roll = lean > 0.02 ? 0 : Math.sin(t * 0.9) * 0.06 * (1 - clamp(p.squish * 5)), sy = 1 - p.squish - 0.05 * blow, sx = 1 + p.squish * 0.55;
    const gx = lerp(lerp(clamp(s.look.x / 260, -1, 1), 0.6, r.l1 * 0.6), f.lead[0], f.lead[2]), gy = lerp(lerp(0.5, -0.3, r.l1 * 0.6), f.lead[1], f.lead[2]), grow = k * (1 + breath * 0.008 + lean * 0.05);
    at(g, o.x, o.y, o.a + roll, grow * sx, () => {
      A.orb.draw(g);
      const shut = doze ? 1 : lean > 0.1 || p.flat || p.duck || f.cross ? 0 : Math.max(F.blink(t, 4.4, 1.7), blow > 0.4 ? 0.8 : 0), c = { fill: C.pale, hi: C.pale, ink: C.ink, vein: C.hot, skin: C.deep };
      for (const [i, x, y, z] of [[0, -58, -42, 31], [1, 54, -46, 35]]) {
        const top = Math.max(lerp(f.lid[i], -0.05, l3) * (1 - lean), shut), ouch = s.mood === 'hurt' && p.flat < 0.5; dot(g, x + 1, y + 1.4, z + 12.4, z + 12, C.ink); dot(g, x, y, z + 8, z + 7.6, top > 0.93 || ouch ? C.deep : C.hot);
        eyeball(g, { x, y, r: z, wince: ouch ? (i ? -1 : 1) : 0, look: { x: lerp(lerp(gx, i ? -1.05 : 1.05, f.cross), 0, lean) + p.flat * (i ? 0.8 : -0.8), y: lerp(lerp(gy, 0.75, f.cross), 0.3, lean) }, pupil: f.pupil[i] * (1 - lean * 0.4) * (1 - 0.35 * l2), top, bot: Math.max(f.bot[i] * (1 - l3), shut && !doze ? 0.4 * shut : 0), ang: (i ? -1 : 1) * lerp(f.slant, -0.3, Math.max(l3, p.flat)), glad: 0 }, c);
      }
      for (const [i, x] of [[0, -58], [1, 56]]) at(g, x, -84 - f.brow[i][0] * 0.7 - 10 * l3, (i ? -1 : 1) * (0.2 + lerp(f.brow[i][1], -0.5, l3) * 0.35) - (i ? 0.1 : 0), i ? -1.02 : 1.02, () => A.ridge.black(g, C.ink), 1.02);
      plates(g, t, s, f, lean, doze, l2);
      if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-58, -42, 32], [54, -46, 34]], mouth: [0, 30, 62], chin: [0, 92], brow: [0, -96, 50], top: [0, -128, 84, 54], k: 1.35 });
      if (l2 > 0.05) bead(g, t, l2, C.pale, C.ink, -112, -60, 96);
    }, grow * sy);
  }
  /* its mouth is a fault line, and it grinds: two rows of teeth that slide past each other over something hot */
  function plates(g, t, s, f, lean, doze, l2) {
    const w = 60 + 52 * lerp(f.wide, 0.95, l2) + lean * 8, open = doze ? 3 : clamp(f.open + s.talk * 22 * Math.abs(Math.sin(t * 9)) + (f.grit > 0.5 ? Math.abs(Math.sin(t * 1.4)) * 3 : 0) + lean * 10, 3, 118), slide = doze ? 0 : Math.sin(t * 1.4) * 0.05 + (f.grit > 0.5 ? Math.sin(t * 24) * 0.006 : 0), y0 = 34, up = 30 * lerp(f.smile, 0.3, l2), n = 7;
    const edge = (u, d) => { const e = Math.pow(Math.max(0, 1 - u * u), 0.6); return y0 - up * u * u + (d < 0 ? -0.42 : 0.62) * open * e; }, path = () => { g.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 7 - 1; g.lineTo(u * w, edge(u, -1)); } for (let i = 14; i >= 0; i--) { const u = i / 7 - 1; g.lineTo(u * w, edge(u, 1)); } g.closePath(); };
    g.lineJoin = 'round'; path(); g.lineWidth = 15; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = doze ? C.ink : C.hot; g.fill(); if (doze) return;
    g.save(); path(); g.clip(); if (open > 34) dot(g, 0, y0 + open * 0.34, w * 0.5, open * 0.3, C.ink);
    for (const d of [-1, 1]) { g.beginPath(); for (let i = 0; i < n + 1; i++) { const u = (i + (d < 0 ? 0 : 0.5)) / n * 2 - 1 + slide * d, h = 1 / n * 1.04, gap = edge(clamp(u, -1, 1), 1) - edge(clamp(u, -1, 1), -1), len = Math.min(gap * 0.92, 21 + 6 * hash(i * 5 + d) + open * 0.06) + 5; g.moveTo((u - h) * w, edge(clamp(u - h, -1, 1), d) + d * 4); g.lineTo(u * w + hash(i * 9 + d) * 3, edge(clamp(u, -1, 1), d) - d * len); g.lineTo((u + h) * w, edge(clamp(u + h, -1, 1), d) + d * 4); } g.closePath(); g.lineWidth = 4.6; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.pale; g.fill(); }
    g.restore();
    for (const d of [-1, 1]) line(g, [[d * (w - 2), y0 - up - 12, 0.8], [d * (w + 9), y0 - up + 1, 6.4], [d * (w + 2), y0 - up + 15, 0.8]], C.ink);
  }

  /* ================================================================ ISLE
     Both his hands are busy. What holds the page is a piece that came off the world: one volcano, one palm tree, and a flag, because he had been there first. It stands in the
     paper as if the paper were the sea, and when your thumb comes near it goes under.
     Its own space: 0,0 is the middle of the shore, on the page's edge. What is below 0 lies on the page, so there is not much of that.
       heat 0..1 how close it is to going off    blow 0..1 the fountain    under 0..1 how deep    hop it has been thrown up    gust the palm leans    fire 1 round two    puff how much it smokes */
  const SHORE = { x: 66, y: -3, k: 0.94 }, CRATER = [-3, -90];
  function buildIsle() {
    seed(116000); const I = (A.isle = {});
    I.cone = form('-80,16! -60,-16 -46,-46 -33,-84! -23,-93 -11,-87 1,-95 13,-89 26,-85! 41,-48 60,-14 86,16! 42,24 -36,24', { w: [2.4, 8], shade: 0.7, rough: 1.1 });
    I.dark = blot('16,-104! 12,-84 23,-66! 14,-46 31,-28! 21,-6 40,34! 120,34! 100,-104!', { rough: 1.2 }); I.comb = feather('14,-90 22,-66 14,-46 30,-28 22,-6 36,18', { n: 14, len: [7, 24], w: 7, dir: Math.PI + 0.25 });
    I.snow = form('-46,-50! -31,-90! -11,-96 12,-96 28,-90! 44,-48! 34,-60 26,-38! 14,-60 5,-30! -6,-58 -14,-40! -22,-62 -32,-36! -38,-54', { w: [1.4, 3.4], rough: 0.8 });
    I.beach = form('-108,14 -98,-2 -70,-10 -20,-12 40,-11 84,-6 106,8 107,20 90,29 46,35 -6,37 -58,34 -94,27', { w: [2.6, 6.5], shade: 1.2, rough: 1 });
    I.wood = form('-98,12 -94,0 -82,-10! -76,-22 -64,-12! -56,-26 -42,-10! -30,-18 -20,-7! -8,-14 6,-6! 16,-18 30,-6! 42,-22 56,-7! 68,-18 82,-3! 96,8 93,16 66,24 10,27 -50,25 -86,20', { w: [2, 5.4], shade: 1.1, rough: 0.8 });
    I.woodSh = blot('-110,22! -60,17 -10,20 20,8! 34,17 60,3! 78,8 110,-10! 120,50! -110,50!', { rough: 1 }); I.tufts = all(['-70,-2,.6 -66,-9,2.6 -60,-3,.6', '-44,2,.6 -39,-5,2.6 -34,1,.6', '-12,6,.6 -7,-1,2.6 -2,5,.6', '-88,8,.6 -84,1,2.4 -79,7,.6'], brush, { rough: 0.4 });
    I.rings = all(['-120,14,1 -106,28,3 -62,40,3.8 -4,45,4.2 56,42,3.8 100,33,3 121,17,1', '-127,32,.6 -100,42,2 -52,50,2.6 -2,53,2.6 50,51,2.4 104,42,1.6 126,32,.6'], brush, { rough: 0.9 });
    I.frond = form('0,0! 10,-12 27,-14 42,-3! 33,-4 34,3! 25,-3 24,5! 15,-1 13,6! 7,1', { w: [1.6, 3.6], rough: 0.5 });
  }
  function isle(g, t, q, k) {
    const I = A.isle, calm = Stage.calm ? 0 : 1, down = k.under * 150, z = SHORE.k; if (k.under > 0.985) return;
    at(g, q.x, q.y, 0, z, () => {
      const wet2 = k.under > 0.02, part = (yb, rx, ry, fn) => { if (!wet2) return fn(); g.save(); g.beginPath(); g.moveTo(-200, -360); g.lineTo(200, -360); g.lineTo(200, yb); g.lineTo(rx, yb); g.ellipse(0, yb, rx, ry, 0, 0, Math.PI); g.lineTo(-200, yb); g.closePath(); g.clip(); fn(); g.restore(); };       // cut off where the water stands
      if (wet2) { const w = 1 - Math.pow(clamp((k.under - 0.6) / 0.4), 2); dot(g, 2, 17, 114 * w, 25 * w, C.ink); dot(g, 0, 15.6, 106 * w, 20 * w, C.deep); if (w > 0.3) for (const [y, l] of [[12, 50], [22, 34]]) line(g, [[-l * w - 6, y, 0.6], [0, y + 4 * w, 3.6 * w], [l * w, y - 1, 0.6]], C.pale); }
      else { dot(g, 12, 23, 112, 23, C.ink); if (k.hop < 3) I.rings.fill(g, C.ink); }
      g.translate(noise1(t * 34, 3) * 2.6 * k.heat * calm, -k.hop); if (k.hop > 1) g.rotate(Math.sin(k.hop * 0.13) * 0.05);
      const low = (fn) => { g.save(); g.translate(0, down); fn(); g.restore(); };
      part(16, 106, 19, () => low(() => I.beach.draw(g, C.pale, C.ink)));
      if (k.puff * (1 - k.under) > 0.03 || k.blow > 0) part(16, 80, 10, () => low(() => { smoke(g, t, k); fountain(g, t, k); }));
      part(14, 82, 10, () => low(() => { I.cone.draw(g, C.deep, C.ink); if (k.fire < 0.5) I.cone.within(g, () => I.snow.draw(g, C.pale, C.ink)); shade(g, I.cone, () => { I.dark.fill(g, C.ink); I.comb.fill(g, C.ink); }); lava(g, t, k); crater(g, t, k); }));
      part(8, 200, 0.1, () => low(() => palm(g, t, k)));
      part(14, 98, 15, () => low(() => { I.wood.draw(g, C.accent, C.ink); shade(g, I.wood, () => I.woodSh.fill(g, C.ink)); I.tufts.fill(g, C.ink); }));
      part(12, 200, 0.1, () => low(() => at(g, -66, 9, -0.1 + k.gust * 0.3, 0.5, () => { dot(g, 4, 0, 12, 4, C.ink); g.translate(0, -8); banner(g, t, 1, clamp(-k.gust * 1.6), 4.2 + 5 * k.heat, C.pale, C.ink, 1.7); })));
    });
  }
  function crater(g, t, k) {
    const h = Math.max(k.heat, k.fire * 0.75, k.blow), [x, y] = CRATER, w = 26 + 5 * k.blow; dot(g, x, y + 1, w + 5, 9.5, C.ink); if (h < 0.08) return;
    dot(g, x, y + 1, w, 6.4, C.hot); if (h > 0.35) dot(g, x - 1, y + 1, (w - 7) * h, 3.6, C.pale); for (const [a, b] of [[-0.7, 5], [0.1, 7], [0.75, 4]]) dot(g, x + a * w, y + 6, 6, b, C.hot);
  }
  /* three streams. they start fast and thick, get slow and cold, and end in a drop */
  function lava(g, t, k) {
    const h = Math.max(smooth(0.35, 1, k.heat), k.fire, k.blow); if (h < 0.05) return;
    for (const [x0, x1, l, w, i] of [[-17, -46, 80, 12, 0], [1, 2, 62, 10, 1], [18, 46, 72, 11, 2]]) {
      const e = h * (0.8 + 0.2 * Math.sin(t * 1.1 + i * 2)), Q = (n) => { const u = n / 6 * e; return [lerp(x0, x1, u) + Math.sin(u * 8 + i * 2.4) * 6 * u, -86 + l * u + 6 * u * u, w * (1.15 - 0.5 * u + 0.22 * Math.sin(n * 2.3 + t * 3 + i * 4)) * (n === 6 ? 1.5 : 1)]; }, P = [0, 1, 2, 3, 4, 5, 6].map(Q), end = P[6];
      line(g, P.map(([x, y, z]) => [x + 0.8, y + 1, z + 6]), C.ink); dot(g, end[0] + 0.8, end[1] + 1.4, end[2] * 0.5 + 3.4, end[2] * 0.56 + 4, C.ink); line(g, P, C.hot); dot(g, end[0], end[1], end[2] * 0.5, end[2] * 0.56, C.hot); line(g, P.slice(0, 4).map(([x, y, z], n) => [x - 1.4, y, z * 0.34 * (1 - n / 4)]), C.pale);
    }
  }
  /* it smokes the way other people hum */
  function smoke(g, t, k) {
    const n = 4, sp = 0.3 + 0.9 * k.heat + 0.3 * k.fire, rate = k.puff * (1 - k.under), bad = k.heat > 0.5; if (rate < 0.03) return;
    for (let i = 0; i < n; i++) {
      const w = t * sp + i / n, u = w % 1, id = Math.floor(w) * 7 + i, z = rate * (0.55 + 0.45 * Math.abs(hash(id))) * (bad ? 1.4 : 1), r = (5 + 15 * Math.pow(u, 0.7)) * z * (1 - Math.pow(u, 5)), x = CRATER[0] + Math.sin(u * 5 + id) * 7 * u - u * 24 + k.gust * 30 * u, y = CRATER[1] - 6 - u * 74; if (r < 1.5) continue;
      const lump = (d, c, q = 1, ox = 0, oy = 0) => { g.fillStyle = c; g.beginPath(); for (const [a, b, s] of [[0, 0, 1], [-0.8, 0.25, 0.7], [0.75, 0.2, 0.75], [0.1, -0.7, 0.66]]) { g.moveTo(x + a * r * q + s * r * q + d + ox, y + b * r * q + oy); g.arc(x + a * r * q + ox, y + b * r * q + oy, s * r * q + d, 0, TAU); } g.fill(); };
      lump(3.4, C.ink); lump(0, bad ? C.hot : C.pale); if (bad) lump(0, C.ink, 0.8, r * 0.34, -r * 0.2); else if (r > 7) { g.fillStyle = C.ink; g.beginPath(); g.arc(x + r * 0.62, y + r * 0.42, r * 0.34, 0, TAU); g.fill(); }
    }
  }
  /* everything it had been holding back: five jets, one of them serious. Black, hot, pale */
  const JETS = [[-78, 0.58, 13], [74, 0.62, 14], [-42, 0.86, 18], [40, 0.92, 19], [-3, 1.08, 27]];
  function fountain(g, t, k) {
    if (k.blow < 0.02) return; const [x, y] = CRATER, h = 158 * k.blow, j = Stage.calm ? 0 : Math.floor(t * 20), P = JETS.map(([dx, f, w], i) => { const a = 1 + 0.13 * hash(i * 7 + j), b = 9 * hash(i * 13 + j); return i === 4 ? [[x, y + 6, w], [x + b * 0.4, y - h * 0.44, w * 0.9], [x + b * 0.8, y - h * 0.84 * a, w * 1.15], [x + b, y - h * 1.3 * a, 1]] : [[x + dx * 0.05, y + 6, w * 0.9], [x + dx * 0.3 + b * 0.5, y - h * f * 0.52 * a, w * 0.86], [x + dx * 0.74 + b, y - h * f * a, w * 1.08], [x + dx * 1.06 + b, y - h * f * a * (0.9 - Math.abs(dx) * 0.0034), w * 0.7]]; });
    for (const [pad, s, c] of [[9, 1, C.ink], [0, 1, C.hot], [0, 0.42, C.pale]]) for (const q of P) { line(g, q.map(([a, b, w], n) => [a, b, (w * s + pad) * (s < 1 && n === 3 ? 0.4 : 1)]), c); if (s === 1 && q[3][2] > 2) dot(g, q[3][0], q[3][1] + 2, q[3][2] * 0.68 + pad * 0.5, q[3][2] * 0.8 + pad * 0.5, c); }
    for (let i = 0; i < 7; i++) { const w = (t * 2.6 + i / 7) % 1, dx = 110 * hash(i * 5 + 3), r = 6.4 * (1 - w) * k.blow; if (r < 1) continue; F.drop(g, x + dx * w, y - h * (0.5 + 0.9 * Math.sin(w * 2.4)) , r, Math.atan2(w - 0.5, dx * 0.02), C.hot, C.ink); }
  }
  function palm(g, t, k) {
    const b = k.gust + Math.sin(t * 1.3) * 0.05, x = 66, y = 2, tx = x + 12 + b * 46, ty = y - 58 + Math.abs(b) * 18; for (const [w, c] of [[4.4, C.ink], [0, C.hot]]) line(g, [[x, y + 6, 7 + w], [x + 2 + b * 10, y - 26, 5.4 + w], [tx, ty, 4 + w]], c); for (const u of [0.25, 0.5, 0.75]) { const px = lerp(x + 1, tx, u * u + 0.1), py = lerp(y, ty, u); line(g, [[px - 4, py + 1, 0.6], [px, py - 1, 2], [px + 4, py + 1, 0.6]], C.ink); }
    for (const [a, z, f] of [[0.15, 1, 1], [0.75, 0.86, 1], [-0.62, 0.86, 1], [0.2, 0.96, -1], [0.8, 0.84, -1], [-0.6, 0.9, -1]]) at(g, tx, ty, f * a + b * 0.8 + Math.sin(t * 2 + a * 5) * 0.05, f * z * 0.92, () => A.isle.frond.draw(g, C.accent, C.ink), z * 0.92); dot(g, tx - 3, ty + 4, 4.6, 4.6, C.ink); dot(g, tx + 4, ty + 3, 3.8, 3.8, C.ink);
  }
  function bossHand(g, t, s) {
    s = leaving(s, t); const r = bear(s, t), i = r.p.isle, u = s.mood === 'attack' ? s.moodT - QUAKE.hit : -1, blow = u > 0 ? Math.min(1, u / 0.05) * (1 - smooth(0.2, 0.46, u)) : 0;
    isle(g, t, corner(SHORE.x, SHORE.y), { heat: clamp(i.heat + 0.25 * r.blow), blow, under: smooth(0, 1, s.lift), hop: r.hop, gust: r.gust, fire: s.enraged > 0.5 ? 1 : 0, puff: i.puff });
  }

  /* ================================================================ PLATES  (page space)
     His own trick aims at no square: every row slides, one left, one right. So the warning and the blow belong to the seams between the
     rows. Given squares instead (somebody borrowed the trick), the same cracks go looking for exactly those. */
  const QUAKE = { dur: 1.3, hit: 0.42 };
  const grid = (a) => { const z = a.size, x0 = a.x0 === undefined ? -152 + (336 - z * a.cols) / 2 : a.x0, y0 = a.y0 === undefined ? -z * a.rows / 2 + 8 : a.y0; return { z, x0, y0, x1: x0 + z * a.cols, y1: y0 + z * a.rows }; };
  const dirsOf = (a) => (a.plan && a.plan.dirs) || Array.from({ length: a.rows }, (_, r) => (r % 2 ? 1 : -1));
  /* a split in the paper through these points. w: how far it gapes */
  function split(g, q, w, hot) { if (w < 0.6 || q.length < 2) return; const n = q.length - 1, P = (k, pad) => q.map(([x, y], i) => [x, y, (w * k * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, (i + 0.35) / n))) * (0.72 + 0.42 * Math.abs(hash(i * 7 + (y | 0))))) + pad, 1]); line(g, P(1, 5), C.ink); if (hot) { line(g, P(0.66, 0), C.hot); if (w > 9) line(g, P(0.22, 0), C.pale); } }
  const seam = (G, y, sd, from, to, n = 11) => { const out = [], i0 = Math.floor(from * n), i1 = Math.ceil(to * n); for (let i = i0; i <= i1; i++) { const u = clamp(i / n, from, to); out.push([lerp(G.x0 - 14, G.x1 + 12, u), y + hash(i * 13 + sd) * G.z * 0.11]); } return out; };
  function arrow(g, x, y, d, k, fill, ink) { if (k < 0.05) return; at(g, x, y, 0, d * k, () => { const P = [[21, 0], [-1, -20], [1, -9], [-17, -11], [-12, 0], [-17, 11], [1, 9], [-1, 20]]; g.lineJoin = 'round'; g.beginPath(); P.forEach((q) => g.lineTo(q[0] + 1, q[1] + 2)); g.closePath(); g.lineWidth = 9; g.strokeStyle = g.fillStyle = ink; g.stroke(); g.fill(); g.beginPath(); P.forEach((q) => g.lineTo(q[0], q[1])); g.closePath(); g.fillStyle = fill; g.fill(); g.fillStyle = ink; g.beginPath(); g.moveTo(-13, 2); g.lineTo(-17, 11); g.lineTo(1, 9); g.lineTo(-1, 20); g.lineTo(8, 11.6); g.lineTo(2, 4); g.closePath(); g.fill(); }, k); }
  function fault(g, c, r, w, sd, hot) { const q = [], n = 11; for (let i = 0; i <= n; i++) { const a = i / n * TAU + sd, k = r * (1 + 0.13 * hash((i % n) * 5 + (sd * 10 | 0))); q.push([c.x + Math.cos(a) * k, c.y + Math.sin(a) * k]); } split(g, q, w, hot); for (let i = 0; i < 5; i++) { const a = sd + i / 5 * TAU + hash(i) * 0.3, m = r * 1.04, e = r * (1.36 + 0.2 * hash(i * 3 + (sd | 0))); split(g, [[c.x + Math.cos(a) * m, c.y + Math.sin(a) * m], [c.x + Math.cos(a + 0.12) * (m + e) * 0.5, c.y + Math.sin(a + 0.12) * (m + e) * 0.5], [c.x + Math.cos(a) * e, c.y + Math.sin(a) * e]], w * 0.6, false); } }
  /* a pebble that has noticed */
  const pebble = (g, x, y, r, a, c) => at(g, x, y, a, r / 6, () => { g.beginPath(); for (const q of [[-6, 2], [-3, -5], [4, -5], [7, 1], [2, 5]]) g.lineTo(q[0], q[1]); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = c; g.fill(); });

  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1, G = grid(a), calm = Stage.calm, jit = calm ? 0 : near ? 1.6 : 0.4, beat = 0.5 + 0.5 * Math.sin(t * (near ? 6.5 : 3));
    if (a.cells.length) { a.cells.forEach((c, i) => { fault(g, { x: c.x + noise1(t * 30, i) * jit, y: c.y + noise1(t * 30, i + 9) * jit }, c.size * 0.5, near ? 8 + beat * 4 : 4, i * 2.1, near); if (near && !calm) for (let j = 0; j < 3; j++) { const u = (t * 1.7 + j / 3 + i * 0.21) % 1, an = hash(j * 7 + i + Math.floor(t * 1.7 + j / 3 + i * 0.21)) * Math.PI; pebble(g, c.x + Math.cos(an) * c.size * 0.5, c.y + Math.sin(an) * c.size * 0.5 - Math.sin(u * Math.PI) * 17, 4.4 * (1 - u * 0.4), u * 6, j % 2 ? C.accent : C.hot); } }); return; }
    const D = dirsOf(a), k = G.z / 88;
    for (let r = 1; r < a.rows; r++) {                               // the seams are working loose
      const y = G.y0 + G.z * r + noise1(t * 26, r) * jit;
      if (near) { split(g, seam(G, y, r * 31, 0, 1), (8 + 4 * Math.sin(t * 6.5 + r * 1.7)) * Math.max(0.7, k), true); if (!calm) for (let j = 0; j < 4; j++) { const u = (t * 1.5 + j / 4 + r * 0.31) % 1, id = Math.floor(t * 1.5 + j / 4 + r * 0.31) * 5 + j + r * 11; pebble(g, lerp(G.x0, G.x1, 0.5 + 0.48 * hash(id)), y - Math.sin(u * Math.PI) * 15, 4.2 * (1 - u * 0.4), u * 7, id % 3 ? C.accent : C.hot); } }
      else for (let i = 0; i < 3; i++) split(g, seam(G, y, r * 31, 0.06 + i * 0.32, 0.22 + i * 0.32 + 0.05 * Math.sin(t * 2 + i)), 4.4, false);
    }
    D.forEach((d, r) => {                                            // which way each of them is leaving
      const y = G.y0 + G.z * (r + 0.5), x = d > 0 ? G.x1 - 4 : G.x0 + 1, w = (t * (near ? 2.2 : 1.1) + r * 0.3) % 1, push = near ? Math.pow(Math.sin(w * Math.PI), 2) : 0.4 * w, z = Math.max(0.74, k);
      arrow(g, x + d * push * 7, y + noise1(t * 26, r + 20) * jit, d, z * (near ? 0.88 + 0.12 * push : 0.72), near && push > 0.7 ? C.pale : near ? C.hot : C.accent, C.ink);
      const bx = d > 0 ? G.x0 : G.x1; for (let i = 0; i < 2; i++) { const u = (w + i * 0.5) % 1, q = Math.sin(u * Math.PI); if (q > 0.15) line(g, [[bx + d * (u * 18 - 8) - d * 6, y - 11 * q, 2], [bx + d * (u * 18 - 8), y, 6 * q], [bx + d * (u * 18 - 8) - d * 6, y + 11 * q, 2]], C.ink); }
    });
    // Greg has noticed
    if (near && a.rows > 1 && t % 5.2 > 2.2 && t % 5.2 < 4.4) { const r = 1 + Math.floor(t / 5.2) % (a.rows - 1), q = G.z / 118; at(g, lerp(G.x0, G.x1, 0.62), G.y0 + G.z * r - 2, 0, q, () => { g.translate(0, -284); greg(g, t, Math.abs(((t % 5.2) - 3.3) / 1.1) > 0.8 ? 1 : 0); }); }
  }
  /* page units: the mouth of the volcano, or where it would be if this were his desk */
  const mouth = () => { const q = corner(SHORE.x + CRATER[0] * SHORE.k, SHORE.y + CRATER[1] * SHORE.k), z = Stage.sceneToScreen(q.x, q.y); return Stage.screenToPage(z.x, z.y); };
  /* and the foot of it, where the paper starts to tear. rx, ry: how much of the page the island covers */
  const shore = () => { const q = corner(SHORE.x, SHORE.y + 16), z = Stage.sceneToScreen(q.x, q.y), v = Stage.view, k = v.s / v.p * SHORE.k; return Object.assign(Stage.screenToPage(z.x, z.y), { rx: 112 * k, ry: 26 * k }); };
  /* a bit of a country, on its way out */
  function shard(g, x, y, a, k, i) { if (k < 0.06) return; at(g, x, y, a, k, () => { const q = [[[-14, -8], [4, -14], [15, -2], [6, 12], [-9, 10]], [[-12, -11], [12, -9], [9, 8], [-4, 13]], [[-15, 0], [-2, -13], [14, -6], [10, 10], [-6, 9]]][i % 3]; g.beginPath(); q.forEach((z) => g.lineTo(z[0], z[1])); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6.4; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = i % 4 === 3 ? C.pale : i % 4 === 1 ? C.hot : C.accent; g.fill(); g.beginPath(); g.moveTo(q[1][0], q[1][1]); g.lineTo(q[2][0], q[2][1]); g.lineTo(q[3][0], q[3][1]); g.lineTo(2, 0); g.closePath(); g.fillStyle = C.ink; g.fill(); }); }
  /* a ragged shape round x, y: n points, half of them at `inn` of the way */
  function rag(g, x, y, rx, ry, color, sd, n, inn = 0.6) { if (rx < 1) return; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i + 0.4 * hash(i * 5 + sd)) / (n * 2) * TAU, q = i % 2 ? inn : 1 + 0.26 * hash(i * 11 + sd); g.lineTo(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q); } g.closePath(); g.fillStyle = color; g.fill(); }
  /* The ground opens in one square and comes up through it: spikes all round, the longest straight up. v seconds since it broke, z the size of the square */
  function vent(g, x, y, z, v, sd) {
    const up = v < 0.05 ? v / 0.05 : 1 + 0.16 * Math.exp(-(v - 0.05) * 20), die = clamp((v - 0.18) / 0.15), k = up * (1 - die * die), j = Stage.calm ? sd : sd + Math.floor(v * 24), n = 12; if (k < 0.04) return;
    const star = (s, pad, c) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = Math.PI * 1.5 + i / n * Math.PI, high = Math.max(0, -Math.sin(a)), q = i % 2 ? 0.4 + 0.14 * high : (0.6 + 0.62 * Math.pow(high, 1.6)) * (1 + 0.2 * hash(i * 11 + j)); g.lineTo(x + Math.cos(a) * (z * q * s * k + pad), y + z * 0.13 + Math.sin(a) * (z * q * s * k + pad)); } g.closePath(); g.fillStyle = c; g.fill(); };
    star(1, 8, C.ink); star(1, 0, C.hot); star(0.58, 0, C.pale);
  }
  const attack = {
    dur: QUAKE.dur, hit: QUAKE.hit / QUAKE.dur,
    draw(g, p, a) {
      const t = p * QUAKE.dur, G = grid(a), from = mouth(), root = shore(), u = t - QUAKE.hit, calm = Stage.calm, tick = calm ? 1 : Math.floor(t * 20), end = 1 - smooth(QUAKE.dur - 0.34, QUAKE.dur - 0.08, t), D = dirsOf(a), rows = !a.cells.length, top = -Stage.view.pageH / 2, z = G.z;
      if (u < 0) {                                                   // the light goes out over the page: something is on its way down
        const k = clamp(t / QUAKE.hit), q = k * k; g.save(); g.beginPath(); g.rect(-220, top + 1, 440, 90); if (A) g.ellipse(root.x, root.y, root.rx, root.ry, 0, 0, TAU); g.clip('evenodd'); dot(g, 24, top - 4, 40 + 190 * q, 8 + 40 * q, C.ink); g.restore();
        if (rows) for (let r = 1; r < a.rows; r++) split(g, seam(G, G.y0 + z * r + noise1(t * 30, r) * 2.4 * k, r * 31, 0, 1), 7 + 4 * k, true); else a.cells.forEach((c, i) => fault(g, { x: c.x + noise1(t * 34, i) * 2 * k, y: c.y }, c.size * lerp(0.5, 0.42, k), 7 + 5 * k, i * 2.1, true));
        return;
      }
      g.save(); if (!calm) g.translate(noise1(t * 60, 2) * 6 * Math.max(0, 1 - u / 0.4), noise1(t * 60, 5) * 4 * Math.max(0, 1 - u / 0.4));
      const gape = (u < 0.06 ? lerp(10, 30, u / 0.06) : lerp(30, 14, smooth(0.14, 0.44, u))) * end * Math.max(0.66, Math.min(1, z / 84));
      /* the blow itself comes through the top edge: held for as long as he is flat, then gone */
      { const hold = 1 - smooth(0.13, 0.24, u), pop = u < 0.04 ? 0.6 + 10 * u : 1; if (hold > 0.02) { rag(g, 6, top - 2, 222 * pop, 40 * hold, C.ink, 3 + tick % 2, 21, 0.5); rag(g, 6, top - 5, 200 * pop, 25 * hold, C.hot, 3 + tick % 2, 21, 0.5); rag(g, 6, top - 8, 168 * pop, 11 * hold, C.pale, 5 + tick % 2, 17, 0.5); } }
      if (rows) {
        for (let r = 1; r < a.rows; r++) { const run = clamp((u - (r - 1) * 0.02) / 0.075); split(g, seam(G, G.y0 + z * r, r * 31, 0, Math.max(0.1, run)), gape, true); if (run > 0.05 && run < 1 && !calm) { const x = lerp(G.x0, G.x1, run); rag(g, x, G.y0 + z * r, 30, 26, C.ink, tick, 8, 0.5); rag(g, x, G.y0 + z * r, 21, 18, C.hot, tick, 8, 0.5); rag(g, x, G.y0 + z * r, 11, 9, C.pale, tick, 7, 0.5); } }
        // each strip goes its own way
        if (u > 0.03 && u < 0.5) D.forEach((d, r) => { for (let i = 0; i < 4; i++) { const v = clamp((u - 0.03 - i * 0.03) / 0.3); if (v <= 0 || v >= 1) continue; const y = G.y0 + z * (r + 0.17 + i * 0.22), len = z * (1 + 0.6 * hash(i + r * 5)), x = lerp(d > 0 ? G.x0 - 30 : G.x1 + 30, d > 0 ? G.x1 + 30 : G.x0 - 30, v); line(g, [[x - d * len, y, 0.6], [x - d * len * 0.4, y, 8 * Math.sin(v * Math.PI)], [x, y, 0.6]], C.ink); } });
        D.forEach((d, r) => { const y = G.y0 + z * (r + 0.5), x = d > 0 ? G.x1 : G.x0, k = Math.sin(clamp((u - 0.04) / 0.56) * Math.PI); arrow(g, x + d * 12 * k, y, d, (0.5 + 0.86 * k) * (k > 0.04 ? 1 : 0) * Math.max(0.74, z / 88), u < 0.16 ? C.pale : C.hot, C.ink);
          for (let i = 0; i < 4; i++) { const w = (u - 0.05 - i * 0.015) / (0.5 + 0.16 * hash(i + r * 9)); if (w <= 0 || w >= 1) continue; shard(g, x + d * (8 + 52 * w * (0.6 + 0.4 * Math.abs(hash(i * 3 + r)))), y + hash(i * 7 + r) * z * 0.3 - Math.sin(w * Math.PI) * 26 + w * w * 46, w * 7 * hash(i + r) + i, (1 - w * w) * 0.62 * Math.max(0.7, z / 88), i + r); } });
      } else {
        a.cells.forEach((c, i) => {                                  // straight to the ones he wants
          const run = clamp((u - i * 0.03) / 0.06), n = 7, q = []; for (let j = 0; j <= Math.ceil(n * run); j++) { const k = Math.min(j / n, run), x0 = root.x + root.rx * 0.5, y0 = root.y + root.ry * 0.7, dx = c.x - x0, dy = c.y - y0, o = j && j < n ? hash(j * 11 + i * 7) * 0.09 : 0; q.push([x0 + dx * k - dy * o, y0 + dy * k + dx * o]); } split(g, q, gape * 0.8, true);
        });
        a.cells.forEach((c, i) => { const v = u - i * 0.03 - 0.06; if (v < 0) return; if (v > 0.2) { fault(g, c, c.size * 0.46, gape * 0.7, i * 2.1, true); const h = c.size * 0.2 * end * (1 - smooth(0.3, 0.8, v)); rag(g, c.x, c.y + c.size * 0.1, h + 6 * end, h * 0.7 + 5 * end, C.ink, i + 4, 8, 0.76); rag(g, c.x, c.y + c.size * 0.1, h, h * 0.66, C.hot, i + 4, 8, 0.76); } vent(g, c.x, c.y, c.size, v, i * 5 + 3);
          for (let j = 0; j < 7; j++) { const w = v / (0.52 + 0.2 * Math.abs(hash(j * 3 + i))); if (w >= 1) continue; const an = hash(j * 17 + i * 5); shard(g, c.x + an * c.size * (0.3 + 1.1 * w), c.y - Math.sin(w * Math.PI * 0.8) * c.size * (0.9 + 0.5 * Math.abs(hash(j * 5 + i))) + w * w * c.size * 1.1, w * 8 * hash(j) + j, (1 - w * w) * c.size / 100, j); } });
      }
      // what the volcano had been keeping
      if (A) for (let i = 0; i < 8; i++) { const w = (u - 0.02) / (0.56 + 0.26 * Math.abs(hash(i * 3 + 1))); if (w <= 0 || w >= 1) continue; const vx = lerp(-60, 300, i / 7 + 0.1 * hash(i * 7 + 2)), up = 46 + 50 * Math.abs(hash(i * 5)), x = from.x + vx * w, y = from.y - Math.sin(Math.min(1, w * 1.6) * Math.PI) * up + w * w * (190 + 120 * hash(i * 11 + 4)); if (i % 3 === 0) line(g, [[x - vx * 0.07, y + (w < 0.5 ? 22 : -22), 0.6], [x, y, 9 * (1 - w)]], C.ink); shard(g, x, y, w * 9 * hash(i) + i, (1 - Math.pow(w, 4)) * 0.8, i); }
      g.restore();
    },
  };

  /* Continental Drift: a strip of map with a scale down each side. The boat shows what happens at the edge: it comes back on the other */
  function twist(g, t, a) {
    if (!a.dir || (a.row === undefined && a.col === undefined)) return;
    const G = grid(a), d = a.dir, v = a.row === undefined, ink = worldly ? C.ink : INK, lite = worldly ? C.pale : PAPER, wet5 = !worldly && wet[5] > 0.5, col = worldly || wet5 ? C.accent : PAPER, len = (v ? a.rows : a.cols) * G.z, z = G.z, now = a.fired ? clamp((t - a.fired) / 0.5) : 1, run = t * 15 * d + (1 - now) * (1 - now) * z * -d;
    g.save(); if (v) { g.translate(G.x0 + z * (a.col + 1), G.y0); g.rotate(Math.PI / 2); } else g.translate(G.x0, G.y0 + z * a.row);       // from here x runs along the strip, y across it
    const u0 = 15, k = z / 88;
    for (const y of [2, z - 9]) {
      g.fillStyle = ink; g.beginPath(); g.moveTo(-5, y - 3); g.lineTo(len + 4, y - 2); g.lineTo(len + 5, y + 9.8); g.lineTo(-4, y + 9.2); g.fill();
      g.fillStyle = col; const o = ((run % (u0 * 2)) + u0 * 2) % (u0 * 2); for (let x = o - u0 * 2; x < len; x += u0 * 2) { const p0 = clamp(x, 0, len), p1 = clamp(x + u0, 0, len); if (p1 > p0) g.fillRect(p0, y, p1 - p0, 6.4); }
    }
    { const w = (t * 1.3) % 1, q = Math.sin(w * Math.PI); arrow(g, (d > 0 ? len - 4 : 4) + d * q * 7, z / 2, d, 0.74 * k, worldly || wet5 ? (q > 0.8 ? C.pale : C.accent) : PAPER, ink); }
    // out one side, in at the other
    const w = ((t * 0.16) % 1 + 1) % 1, bx = d > 0 ? lerp(-16, len + 16, w) : lerp(len + 16, -16, w), edge = clamp(Math.min(bx + 16, len + 16 - bx) / 16);
    g.translate(bx, v ? z - 4 : 2); g.scale(edge * k, edge * k); if (v) g.rotate(-Math.PI / 2); g.rotate(Math.sin(t * 4) * 0.09); if (!v) g.scale(d, 1);
    const poly = (q, f) => { g.beginPath(); q.forEach((c) => g.lineTo(c[0], c[1])); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 4.6; g.strokeStyle = ink; g.stroke(); g.fillStyle = f; g.fill(); };
    poly([[-15, -7], [16, -8], [10, 3], [-10, 3]], worldly || wet5 ? C.hot : ink); poly([[1, -30], [15, -12], [1, -10]], lite); poly([[-2, -26], [-12, -11], [-2, -10]], lite);
    g.restore();
  }
  /* during the change: somebody has to hold it, and he is standing right there */
  function morphBeat(g, t, p) {
    if (p < 0.19 || p > 0.38) return;
    const y = p < 0.234 ? lerp(-1180, -604, Math.pow((p - 0.19) / 0.044, 1.6)) : p < 0.3 ? -604 + Math.sin((p - 0.234) / 0.066 * Math.PI) * 14 : lerp(-604, -1100, Math.pow((p - 0.3) / 0.08, 2));
    at(g, -20 + noise1(t * 40, 3) * (p > 0.234 ? 4 : 0), y, -0.06 + p * 0.4, 1, () => { g.fillStyle = C.deep; g.fillRect(-300, -160, 600, 224); A.globe.draw(g); });
  }

  function build() {
    L = {}; soaked = 0; dried = -9; born.length = 0; wet.fill(0); buildRoom(); buildRhodes(); buildEdge(); buildAtlas(); buildIsle();
    for (const k in L) if (k !== 'flood') L[k].paint();
    [...R.sprites, ...K.sprites, ...W.sprites, ...A.sprites].forEach((s) => s.bake());
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...R.sprites, ...K.sprites, ...K.late, ...W.sprites, ...A.sprites].forEach((s) => s.free()); R = K = W = A = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.geography = { palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, twist, morphBeat };
})(window.BT = window.BT || {});

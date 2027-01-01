/* TIC TAC GO: Geography. Rhodes, who is not lost, and Atlas, who would like somebody to scratch his nose.

   The parts, in order:
     MOVING   how anybody in here gets from one pose to the next
     WET      how the color comes into the classroom
     ROOM     a wall map and his shadow on it, three clocks, and behind him the way out
     RHODES   poses, then parts, then draw
     EDGE     the world: an old chart with a sea on it, and everything leans when he does
     ATLAS    poses, then parts, then draw. In round two he has taken it off his neck, and holds it in one hand
     ISLE     what holds the page, because both his hands are busy
     PLATES   telegraph and attack, in page space
   The echo: hat and globe are the same shape. The ears, the brows, the nose with a stripe of sunblock on it, the gap in the teeth,
   the sunburn that stops at a line, and the flag. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, noise1, seed, merge, form, blot, brush, feather, hatch, bristles } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner, sill, hash, mix } = F, Stage = BT.Stage;
  /* his flag goes into your page. Across the page lies beside them, and it goes into the lower edge of their window: so much higher */
  const rise = () => (Stage.view.side ? 11 - Stage.view.b : 0);

  const C = { ink: '#0b1418', deep: '#0f7fa8', hot: '#d4652f', accent: '#5fa845', pale: '#f3e2b8' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const say = (g, str, x, y, size, turn, color, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  /* ink inside a form, right up to the outer edge of its contour: shadow and line are one mass, and nothing shines through between them */
  const shade = (g, f, fn, warp) => { g.save(); f.out.clip(g, warp); fn(); g.restore(); };
  /* up between a and b, down between c and d */
  const hump = (u, a, b, c, d) => smooth(a, b, u) * (1 - smooth(c, d, u));

  let R = null, K = null, W = null, A = null, L = null;               // room, kid, world, Atlas, layers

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
  /* what moves but does not bend is painted once and stamped, one picture for every color it can have. cel(list, colors, draw(g, color), box, zoom) -> { color: picture }. They go on a list, and are let go with the scene */
  const cel = (list, colors, draw, box, zoom = 1.2) => { const o = { live: draw }; for (const c of colors) list.push(o[c] = F.sprite((g) => draw(g, c), box, { still: true, zoom })); return o; };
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

  /* the fly. x, y are scene offsets from where it likes to be */
  function flyAt(t) { const u = (t + 3.4) % 11.2, home = smooth(5.2, 6.2, u) * (1 - smooth(9, 9.5, u)), a = t * 2.1; return { x: (Math.cos(a) * 150 + Math.sin(t * 5.3) * 34) * (1 - home * 0.5), y: (-30 + Math.sin(a * 1.37) * 62 + Math.cos(t * 6.1) * 22) * (1 - home * 0.5) }; }
  /* rim: a light edge, so that it can be seen on black as well. It never goes across his face, but over the top of his hat */
  function fly(g, t, x, y, k, ink, wing, rim) {
    at(g, x, y, Math.sin(t * 7) * 0.5, k, () => {
      const b = Math.floor(t * 28) % 2 ? 1.25 : 0.55, wings = (r, c) => { for (const d of [-1, 1]) dot(g, d * 7.4, -5.4, 10 + r, 4.8 + r * 0.8, c, d * b - Math.PI / 2 + d * 0.4); };
      if (rim) { wings(2.8, rim); dot(g, 0, 0.6, 8.4, 11.4, rim); dot(g, 0, 8.6, 8, 7.2, rim); }
      wings(0, ink); for (const d of [-1, 1]) dot(g, d * 7.4, -5.4, 7.4, 2.6, wing, d * b - Math.PI / 2 + d * 0.4);
      dot(g, 0, 0, 5.6, 8.4, ink); dot(g, 0, 8.4, 5, 4.2, ink); for (const d of [-1, 1]) { line(g, [[d * 3, 2, 1.6], [d * 8, 6, 1.8], [d * 9, 11, 0.8]], ink); dot(g, d * 2.4, 9.4, 1.5, 1.7, wing); }
    });
  }
  /* now and then his nose itches. Both his hands are busy */
  const itchAt = (t) => { const u = (t + 3.4) % 11.2; return smooth(5.6, 6.2, u) * (1 - smooth(8.6, 9, u)); };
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
  /* the flag, pole at 0,0 and up, foot how far down. k 0 rolled up .. 1 open, limp 0 flies .. 1 hangs down, wind how fast it waves, d which way it flies, rim a light edge for the pole. It has been planted in eleven countries, if you count airports */
  function banner(g, t, k, limp, wind, fill, ink, fat = 1, d = 1, rim, foot = 66) {
    if (rim) { line(g, [[0, foot, 3 * fat + 5], [1, 0, 5.6 * fat + 5], [0, -132, 4.4 * fat + 5]], rim); dot(g, 0, -133, 5.6 * fat + 2.6, 5.6 * fat + 2.6, rim); }
    line(g, [[0, foot, 3 * fat], [1, 0, 5.6 * fat], [0, -132, 4.4 * fat]], ink); dot(g, 0, -133, 5.6 * fat, 5.6 * fat, ink); if (k < 0.06) return;
    const w = 108 * k, n = 8, wave = (u) => Math.sin(t * wind - u * 4) * 8 * u * (1 - limp * 0.6) + limp * u * u * 54, X = (u) => d * u * w * (1 - 0.3 * limp * u), top = [], low = [];
    for (let i = 0; i <= n; i++) { const u = i / n; top.push([X(u), -128 + wave(u)]); low.push([X(u) + 3 * u * d, -77 + wave(u - 0.04) + 3 * u]); }
    const path = (x, y) => { g.beginPath(); for (const q of top) g.lineTo(q[0] + x, q[1] + y); g.lineTo((top[n][0] + low[n][0]) / 2 - 15 * k * d + x, (top[n][1] + low[n][1]) / 2 + y); for (let i = n; i >= 0; i--) g.lineTo(low[i][0] + x, low[i][1] + y); g.closePath(); };
    g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = ink; path(0.9, 1.6); g.lineWidth = 8; g.fill(); g.stroke(); path(0, 0); g.fillStyle = fill; g.fill();
    if (k > 0.7) { const s = d * Math.atan2(wave(0.62) - wave(0.32), w * 0.3); g.save(); g.clip(); at(g, X(0.46), -102 + wave(0.46), s, k, () => say(g, 'MINE', 0, 0, 28, 0, ink, 'Thick'), 1); g.restore(); }
  }
  function sweat(g, t, k, fill, ink, x, y) {
    if (k < 0.35) return;
    for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, u = (t * 1.1 + i * 0.37) % 1; F.drop(g, s * (x + u * 50), y - 16 * i - Math.sin(u * 2.4) * 26 + u * u * 90, (8.6 - i * 0.7) * (0.5 + 0.5 * k) * (1 - u * 0.36), s > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, fill, ink); }
  }
  /* teeth shut, for a mouth Figure.mouth has just drawn: where the two rows meet, and the gap in the upper one */
  function clench(g, m, ink) {
    if (m.open < 6) return; const W2 = m.w, cy = 2 * m.top - (m.l + m.r) / 2, sk = (m.skew || 0) * W2 * 0.6, at1 = (k) => { const v = 1 - k, y = v * v * m.l + 2 * v * k * cy + k * k * m.r; return [v * v * -W2 + 2 * v * k * sk + k * k * W2, y, lerp(y, lerp(m.l * v + m.r * k, m.top + m.open, Math.pow(4 * k * v, 0.55)), 0.54)]; };
    line(g, [[0.05, 1.8], [0.27, 4], [0.5, 4.6], [0.73, 4], [0.95, 1.8]].map(([k, w]) => { const q = at1(k); return [q[0], q[2], w]; }), ink); const a = at1(0.435), b = at1(0.565); g.fillStyle = ink; g.beginPath(); g.moveTo(a[0], a[1] - 2); g.lineTo(b[0], b[1] - 2); g.lineTo(b[0], b[2]); g.lineTo(a[0], a[2]); g.closePath(); g.fill();
  }
  /* eyebrows like two doormats: flat underneath, so that they go under a hat brim in one piece. The numbers are those of Figure.brow */
  function brow(g, x, y, b, color) {
    const f = b.flip || 1, s = b.s || 1; g.fillStyle = color; g.beginPath(); for (const [px, py] of [[-37, -21], [-25, -33], [8, -38], [29, -35], [26, -20], [-16, -21]]) g.lineTo(x + px * s * f, y + (py + (px + 4) / 2 * (b.ang || 0) - (b.up || 0)) * s); g.closePath(); g.fill();
  }
  /* one drop, and everybody watches it go down */
  function bead(g, t, k, fill, ink, x, y, far) { if (k < 0.05) return; const T = 2.3, u = ((t + 0.4) % T) / T, grow = smooth(0, 0.3, u), go = smooth(0.36, 0.95, u); F.drop(g, x + Math.sin(go * 5) * 3, y + go * far, 10.5 * k * grow * (1 - smooth(0.93, 1, u)), Math.PI / 2, fill, ink); }

  /* ================================================================ WET
     s.flood 0 is ink on paper, and that is how it stays for most of a fight. In the last quarter of his health (up to about 0.3) one thing changes: the tide comes in on the map behind him, and it takes its time.
     All the rest waits for the last blow (flood 1) and comes at once then, one wave on the heels of the other:
       1 the sea on the wall   2 the whole room   3 what he wears, and he has been wearing that sun since the holidays   4 the map in his hand   5 the small things   6 last of all him
     wet[k] is how far step k has come, 0 ink on paper .. 1 color. A moment nothing led up to is simply as wet as it should be */
  const STEPS = 6, AT = [0, 0.03, 0.5, 0.52, 0.54, 0.56, 0.58], wet = new Array(STEPS + 1).fill(0), born = []; let soaked = 0, dried = -9;
  function soak(s, t) {
    const f = clamp(s.flood || 0), dt = t - dried; let n = 0; while (n < STEPS && f >= AT[n + 1]) n++; const cut = !(dt >= 0 && dt < 0.25) || (dt === 0 && n !== soaked);
    if (cut) for (let i = 1; i <= n; i++) born[i] = -9; else for (let i = soaked + 1; i <= n; i++) born[i] = Math.max(t, i > 2 ? born[i - 1] + 0.06 : t);
    if (!cut && L) for (let i = 1; i <= n; i++) if (born[i] + 1 > t && (i === 1 ? L.tint : L.loud).dirty) born[i] = Math.max(born[i], t + (i > 1 ? i * 0.06 : 0));      // nothing runs into a picture that is not painted yet
    soaked = n; dried = t; for (let i = 1; i <= STEPS; i++) wet[i] = i <= n ? clamp((t - born[i]) / (Stage.calm ? 0.01 : i === 1 && n === 1 ? 1.5 : 0.24)) : 0;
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
     The last lesson of a winter day. From the back to the front:
       the corridor     lockers, and at the end of it a door with daylight behind it. EXIT, it says, and it has said so all the time. He is not lost
       the wall         the world, pulled down from a roller and lit from the left. Three clocks, three opinions. Somebody has been looking for him
       in front of it   his shadow on the sea, a globe that turns (the wrong way when he is upset), and a dotted line that shows how he got to this desk
     Painted three times per size and kept: L.room ink on paper, L.tint with the sea, L.loud with everything. Nothing under the edge of the desk is in those pictures. Where things hang depends on how much of the wall this glass shows (hung) */
  const DUTCH = -0.05, TIDE = '#0e6b8f', DUSK = '#40372e';       // DUSK: what stands furthest back. One finds it at the second look, and the negative of a blow swallows it. TIDE: the sea before the last blow, a little deeper
  const tilted = (g, fn) => { g.save(); g.translate(0, -180); g.rotate(DUTCH); g.translate(0, 180); fn(); g.restore(); };
  /* South America, North America, Africa, and Europe with what hangs on it. All of them the right way up, for once, and the Atlantic is exactly as wide as he is. Australia fell off. [shape, and where its middle is: see hung] */
  const LAND = ['-54,-93! -8,-99! 24,-69! 68,-35! 52,3! 20,39! -12,99! -32,33! -68,-43!', '-120,-43! 120,-43! 114,1! 74,63! 46,43! 14,81! -36,23! -120,13!', '-47,-96! 35,-96! 57,-50! 87,-40! 53,32! 9,96! -7,36! -15,-2! -57,-6! -75,-34!', '-161,49! -155,23! -125,19! -111,-17! -75,-49! 161,-49! 161,77! 117,127! 85,77! 57,145! 23,75! -21,117! -41,49! -103,43!'];
  function hung(v) {
    const r = Math.min(v.r, 392), l = Math.max(v.l, -392), top = v.t + (v.side ? 24 : 22) / v.s;      // top: where the rule under his name ends
    if (r > 320) return { r, l, top, sheet: [-262, 200], land: [[-202, -146, 0.62], [-226, top + 6, 0.62], [146, -140, 0.6], [196, top - 6, 0.6]], way: [214, r + 20, 300, -112], exit: [300, -148, 0.92], clocks: [[238, top + 40, 0.7, 'LUNCH'], [304, top + 38, 0.7, 'HERE'], [370, top + 42, 0.7, 'THERE']], lost: [-328, -160, 0.94], globe: [352, -74, 0.7] };
    if (r > 260) return { r, l, top, sheet: [-l > 300 ? -262 : l - 20, 188], land: [[-214, -140, 0.66], [-196, -276, 0.6], [146, -140, 0.6], [150, -290, 0.6]], way: [202, r + 20, 250, -122], exit: [245, -170, 0.84], clocks: [[192, top + 39, 0.84, 'LUNCH'], [r - 29, top + 45, 0.72, 'HERE']], lost: [l + 36, -276, 0.6], globe: [r - 32, -80, 0.58] };
    return { r, l, top, sheet: [l - 20, 132], land: [[-184, -138, 0.56], [-150, top - 10, 0.6], [110, -140, 0.5], [90, top - 20, 0.6]], way: [142, r + 20, r - 36, -106], exit: [r - 38, -157, 0.8], clocks: [[r - 40, top + 40, 0.84, 'LUNCH']], lost: null, globe: [l + 46, top + 32, 0.56] };
  }
  /* X, Y are measured from the middle of the corridor, z is how far away: 1 where we stand, 5 the door at its end */
  function paintWay(g, [x0, x1, vx, vy], c) {
    const P = (X, Y, z) => [vx + X / z, vy + Y / z], W2 = 150, T = -250, fl = -vy, far = 5, Z = [1, 1.22, 1.5, 1.86, 2.34, 3, 3.9, far], quad = (q, color) => { g.beginPath(); for (const p of q) g.lineTo(p[0], p[1]); g.closePath(); g.fillStyle = color; g.fill(); }, rim = c ? c.accent : PAPER, dusk = c ? '#0c4a5f' : DUSK;
    g.save(); g.beginPath(); g.rect(x0, -440, x1 - x0, 452); g.clip(); g.fillStyle = INK; g.fillRect(x0, -440, x1 - x0, 452);
    quad([P(-W2, T, far), P(W2, T, far), P(W2, fl, far), P(-W2, fl, far)], dusk);
    for (const s of [-1, 1]) for (let i = 0; i < Z.length - 1; i++) {      // lockers. Most of them are only known to be there
      const a = Z[i] * 1.02, b = Z[i + 1] * 0.99, h = -150, m = Math.sqrt(a * b); quad([P(s * W2, h, a), P(s * W2, h, b), P(s * W2, fl, b), P(s * W2, fl, a)], i % 3 === 1 ? dusk : INK);
      const p = P(s * W2, h, a), q = P(s * W2, fl, a), u = P(s * W2, h, b); brush(`${p[0]},${p[1]},${3 / a} ${(p[0] + q[0]) / 2},${(p[1] + q[1]) / 2},${5.4 / a} ${q[0]},${q[1]},${3 / a}`, { rough: 0.3 }).fill(g, i < 4 ? rim : dusk); brush(`${p[0]},${p[1]},${4 / a} ${u[0]},${u[1]},${4 / b}`, { rough: 0.2 }).fill(g, i < 4 ? rim : dusk);
      for (const y of [-112, -98, -84]) { const e = P(s * W2, y, lerp(a, m, 0.5)), f = P(s * W2, y, lerp(m, b, 0.5)); line(g, [[e[0], e[1], 2.4 / a], [f[0], f[1], 2.4 / b]], i % 3 === 1 ? INK : rim, 2.4 / a); }
    }
    for (const s of [-1, 1]) { const a = P(s * W2, fl, 0.9), b = P(s * W2, fl, far); brush(`${a[0]},${a[1]},4 ${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2},2.4 ${b[0]},${b[1]},1`, { rough: 0.4 }).fill(g, rim); }
    for (const s of [-1, 1]) { quad([P(s * 6, -130, far), P(s * 96, -130, far), P(s * 96, fl, far), P(s * 6, fl, far)], INK); quad([P(s * 24, -104, far), P(s * 78, -104, far), P(s * 78, 20, far), P(s * 24, 20, far)], c ? '#fff7e6' : PAPER); }      // a door with two windows. It is still light outside
    for (let i = 0; i < 9; i++) { const z = 4.7 - i * 0.42, a = P(-lerp(92, 60, i / 9) * F.hash(i * 3 + 1) * 0.3 - lerp(70, 34, i / 9), fl, z), b = P(lerp(70, 34, i / 9) + 20 * F.hash(i * 5), fl, z), w = 5.4 / z; brush(`${a[0]},${a[1]},.3 ${vx},${a[1]},${w} ${b[0]},${b[1]},.3`, { rough: 0.5 }).fill(g, c ? c.pale : PAPER); }      // and on the floor that somebody has just polished
    g.restore(); brush(`${x0},-440,8 ${x0 + 1},-200,6 ${x0 - 1},10,8`, { rough: 0.8 }).fill(g, INK);
  }
  const DIAL = 28.6;
  function paintClock(g, [x, y, k, name], c) {
    at(g, x, y, 0, k, () => {
      dot(g, 2, 3, 43, 43, INK); dot(g, 0, 0, 38, 38, c ? c.hot : PAPER); dot(g, 1, 1, 34, 34, INK); dot(g, 0, 0, DIAL, DIAL, c ? c.pale : PAPER);
      for (let i = 0; i < 12; i++) { g.save(); g.rotate(i / 12 * TAU); g.fillStyle = INK; g.fillRect(i % 3 ? -1.1 : -1.9, -27, i % 3 ? 2.2 : 3.8, i % 3 ? 3.6 : 7); g.restore(); }
      const z = name.length * 13 + 14; at(g, 0, 52, hash(x) * 0.05, 1, () => { blot(`${-z / 2 - 3},-15! ${z / 2 + 4},-15! ${z / 2 + 5},17! ${-z / 2 - 2},17!`, { rough: 0.6 }).fill(g, INK); form(`${-z / 2},-12! ${z / 2},-13! ${z / 2},13! ${-z / 2},12!`, { w: [1.4, 3], rough: 0.6 }).draw(g, c ? c.pale : PAPER, INK); say(g, name, 0, 1, 19, 0, INK, 'Thick'); });
    });
  }
  /* c: null, ink on paper; C, the same room after the last blow. sea: only the water has come in */
  function paintRoom(g, v, c, sea) {
    const H = hung(v), lit = (q) => (c ? q : PAPER), [s0, s1] = H.sheet, dusk = c ? '#0a3543' : DUSK, keep = BT.Ink.boil; BT.Ink.boil = 0;
    seed(111000); g.save(); g.beginPath(); g.rect(-560, -620, 1120, 632); g.clip(); g.fillStyle = INK; g.fillRect(-560, -620, 1120, 640);
    tilted(g, () => {
      hatch(`-440,-440! ${s0},-440! ${s0},10! -440,10!`, { a: -0.95, s: 11, w: 3.2, dash: 60, fray: 20 }).fill(g, dusk);
      seed(111040); paintWay(g, H.way, c);
      // the world. The lamp is on the left, and it does not get far
      seed(111100); const m = blot(`${s0},-440! ${s1},-440! ${s1 + 2},-36! ${(s0 + s1) / 2},-30! ${s0 - 3},-34!`, { rough: 1.4 }); m.fill(g, c ? C.deep : sea ? TIDE : PAPER); g.save(); m.clip(g);
      for (const y of [-314, -250, -186, -122, -58]) brush(`${s0 - 10},${y},1.4 ${(s0 + s1) / 2},${y - 5},2.2 ${s1 + 10},${y + 2},1.4`, { rough: 0.6, step: 9 }).fill(g, INK); for (let x = -270; x < s1; x += 72) brush(`${x},-450,1.4 ${x - 4},-220,2.2 ${x},-20,1.4`, { rough: 0.6, step: 9 }).fill(g, INK);
      LAND.forEach((q, i) => { const [x, y, k] = H.land[i]; seed(111200 + i * 20); at(g, x, y, 0, k, () => {
        const f = form(q, { w: [6, 11], rough: 2.4 }); f.out.fill(g, INK); if (c) { f.within(g, () => { g.translate(-15, -13); f.inn.fill(g, c.accent); }); } else f.within(g, () => hatch(q, { a: -0.7, s: 13, w: 3.4, dash: 26, fray: 16 }).fill(g, DUSK));       // mountains, probably
        feather(q.replace(/!/g, ''), { n: 20, len: [8, 30], w: 8, dir: 0.5, flat: 1 }).fill(g, INK);
      }); });
      seed(111300); feather(`${s1 + 6},-440 ${s1 + 8},-220 ${s1 + 8},-30`, { n: 30, len: [24, 84], w: 20, dir: Math.PI - 0.2, flat: 1 }).fill(g, INK); feather(`${s0 - 6},-24 ${(s0 + s1) / 2},-20 ${s1 + 6},-24`, { n: 26, len: [10, 40], w: 16, dir: -Math.PI / 2 + 0.3, flat: 1 }).fill(g, INK); feather(`${s0 - 6},${H.top - 8} 0,${H.top - 14} ${s1 + 6},${H.top - 10}`, { n: 24, len: [14, 54], w: 17, dir: Math.PI / 2 + 0.25, flat: 1 }).fill(g, INK);
      hatch(`${s1 - 52},-440! ${s1 + 8},-440! ${s1 + 8},-20! ${s1 - 40},-20!`, { a: 2.1, s: 9, w: 2.4, fray: 24, dens: (x) => (x - s1 + 64) / 70 }).fill(g, INK); g.restore();
      if (s0 > H.l) { seed(111400); feather(`${s0 - 1},-440 ${s0 - 3},-200 ${s0 - 2},-30`, { n: 15, len: [8, 30], w: 17, dir: Math.PI - 0.15, flat: 1 }).fill(g, c ? c.deep : PAPER); }
      // somebody has been looking for him
      if (H.lost) { seed(111440); at(g, H.lost[0], H.lost[1], -0.07, H.lost[2], () => { blot('-48,-62! 58,-66! 62,72! -44,74!', { rough: 1 }).fill(g, INK); form('-52,-66! 50,-70! 54,64! -50,68!', { w: [1.6, 5], rough: 0.8 }).draw(g, c ? c.pale : PAPER, INK); say(g, 'LOST', 0, -44, 36, -0.03, c ? c.hot : INK, 'Thick'); blot('-40,2! -22,-8 -20,-24 0,-31 20,-24 22,-8 40,0! 20,6 -20,8', { rough: 0.5 }).fill(g, INK); blot('-20,8! 20,6! 18,24 0,34 -18,24', { rough: 0.5 }).fill(g, INK); dot(g, -7, 14, 4, 4.4, c ? c.pale : PAPER); dot(g, 8, 13, 4, 4.4, c ? c.pale : PAPER); say(g, "says he isn't", 1, 49, 19, -0.03, INK); dot(g, 0, -62, 4, 4, INK); feather('54,-60 56,0 54,60', { n: 9, len: [5, 15], w: 6, dir: Math.PI, flat: 1 }).fill(g, INK); }); }
      // it is not far
      seed(111600); at(g, H.exit[0], H.exit[1], -DUTCH * 0.4, H.exit[2], () => { for (const x of [-30, 30]) brush(`${x},-16,2.2 ${x},-90,2.2`, { rough: 0.3 }).fill(g, lit(C.pale)); blot('-47,-22! 49,-23! 50,24! -46,23!', { rough: 0.5 }).fill(g, INK); form('-42,-17! 42,-18! 43,18! -42,17!', { w: [1.6, 3.4], rough: 0.5 }).draw(g, c ? c.accent : PAPER, INK); say(g, 'EXIT', 0, 1.5, 32, 0, INK, 'Thick'); });
      H.clocks.forEach((q, i) => { seed(111500 + i * 20); paintClock(g, q, c); });
      // what the globe stands on
      const [gx, gy, gk] = H.globe, y = gy + 82 * gk, w = 56 * gk; seed(111660); if (v.side) { brush(`${gx - w - 22},${y + 2},5 ${gx + w + 10},${y + 2},6`, { rough: 0.5 }).fill(g, lit(C.pale)); brush(`${gx - w - 20},${y + 7},5 ${gx + w + 8},${y + 7},6`, { rough: 0.6 }).fill(g, INK); } else { g.fillStyle = INK; g.fillRect(gx - w, y, w * 2, 60); brush(`${gx - w},${y + 1},4 ${gx + w},${y + 1},5`, { rough: 0.4 }).fill(g, lit(C.pale)); for (const d of [-1, 1]) brush(`${gx + d * w},${y},3 ${gx + d * w},8,3`, { rough: 0.4 }).fill(g, d < 0 ? lit(C.pale) : dusk); }
    });
    if (!v.side) { seed(111700); g.fillStyle = INK; g.fillRect(-560, 2, 1120, 20); brush('-480,3,4 -240,2,5 -60,3,3 180,2,5 480,3,4', { rough: 1.2 }).fill(g, lit(C.hot)); }      // the edge of the desk. Across, the window ends in the middle of it
    g.restore(); BT.Ink.boil = keep;
  }
  /* there is a door four steps away */
  const ROUTE = [[-276, -66], [-236, -58], [-172, -70], [-150, -112], [-164, -158], [-232, -190], [-212, -222], [-150, -262], [-60, -300], [60, -290], [130, -236], [112, -196], [150, -182], [176, -214], [188, -176], [126, -84], [176, -96]];
  function buildRoom() {
    seed(110990); const q = BT.Ink.sample(ROUTE.map(([x, y]) => ({ x, y, w: 0 })), false, 12.5);
    R = { route: q.filter((_, i) => i % 2 === 0), sprites: [], spin: 0, last: 0 };
    R.stand = F.sprite((g) => { const a = '-22,-44,2 -52,-16,6 -52,30,7 -22,62,5 0,68,3', b = brush(a, { rough: 0.4 }); g.save(); g.translate(-2.6, -1); brush(a, { rough: 0.4, seed: 110995 }).fill(g, PAPER); g.restore(); b.fill(g, INK); brush('-2,54,9 0,66,10 0,74,9', { rough: 0.4 }).fill(g, INK); form('-30,72! 30,72! 38,84! -38,84!', { w: [2, 4] }).draw(g, INK, PAPER); }, [-72, -56, 60, 90], { still: true }); R.sprites.push(R.stand);
    L.room = Stage.layer((g, v) => paintRoom(g, v, null, false), 0.5); L.tint = Stage.layer((g, v) => paintRoom(g, v, null, true), 0.5); L.loud = Stage.layer((g, v) => paintRoom(g, v, C, true), 0.5);
  }
  const ALL = [-400, -370, 400, 0];
  function classroom(g, t, s) {
    soak(s, t); const f = s.flood || 0, lazy = (l, from) => { if (!l.dirty || !(f >= from || (s.mood === 'idle' && s.moodT > 1.2))) return false; l.paint(); return true; }; if (!lazy(L.tint, AT[1] - 0.02)) lazy(L.loud, AT[2] - 0.06);      // one after the other, and while he is only sitting there
    const a = wet[1], b = wet[2], H = hung(Stage.view), odd = s.mood === 'rattled' || s.mood === 'hurt' || s.mood === 'crossed' || s.morph, lean = kidLean(t, s), up = b > 0.5;
    if (a <= 0) lay(g, L.room); else if (b < 1) { if (a < 1) { lay(g, L.room); g.save(); tide(g, a, ALL); g.clip(); } lay(g, L.tint); if (a < 1) g.restore(); }      // the tide comes in
    if (b > 0) { g.save(); if (b < 1) { tide(g, b, ALL); g.clip(); } lay(g, L.loud); g.restore(); }
    const r = K.r; if (r && Math.abs(t - K.met) < 0.15 && r.p.sink < 40 && !s.morph) { g.save(); g.beginPath(); g.rect(H.sheet[0], -440, H.sheet[1] - H.sheet[0] + 2, 440); g.clip(); g.translate(r.hx + 20, r.hy + 46); g.rotate(r.turn); g.scale(r.size, r.size); K.cast.draw(g); g.restore(); }      // his shadow
    g.fillStyle = INK; g.fillRect(-560, 9, 1120, Stage.view.b + 60);
    tilted(g, () => {
      // the dotted line wanders on, and starts again
      const n = R.route.length, u = (t * 7) % (n + 34), from = Math.max(0, u - n - 16) * 3, c0 = up ? C.pale : PAPER, seen = ([x, y]) => x > H.sheet[0] + 6 && x < H.sheet[1] - 8 && y > H.top && (x < -128 || x > 84 || y < -262);      // not behind his head
      for (let i = Math.floor(from); i < Math.min(n, u); i++) { const q = R.route[i]; if (!seen(q)) continue; dot(g, q[0], q[1], 5.2, 5.2, c0); dot(g, q[0], q[1], 3.4, 3.4, INK); }
      const z = R.route[Math.min(n - 1, Math.floor(u))]; if (u < n + 16 && seen(z)) for (const [w, c] of [[11, c0], [5.6, up ? C.hot : INK]]) for (const d of [-1, 1]) line(g, [[z[0] - 9, z[1] - 9 * d, w * 0.7], [z[0], z[1], w], [z[0] + 9, z[1] + 9 * d, w * 0.7]], c);
      // lunch is not up for discussion
      H.clocks.forEach(([x, y, k], i) => at(g, x, y, 0, k, () => { const h = i === 0 ? 0 : t * (i === 1 ? 0.5 : -1.9) + i, m = i === 0 ? Math.sin(t * 9) * 0.05 : h * 6; for (const [an, l, w] of [[h, 15, 6.4], [m, 23, 4]]) line(g, [[-Math.sin(an) * 4, Math.cos(an) * 4, w * 0.6], [0, 0, w], [Math.sin(an) * l, -Math.cos(an) * l, w * 0.6]], INK); dot(g, 0, 0, 3.8, 3.8, INK); }));
      const buzz = (t + 3) % 8.3; if (!s.calm && (buzz < 0.07 || (buzz > 0.2 && buzz < 0.26))) { g.fillStyle = INK; g.fillRect(H.exit[0] - 44 * H.exit[2], H.exit[1] - 19 * H.exit[2], 88 * H.exit[2], 38 * H.exit[2]); }      // the lamp in the sign is not well
      at(g, H.globe[0], H.globe[1], 0.16, H.globe[2], () => {
        dot(g, 0, 8, 48, 48, INK); dot(g, 0, 8, 44, 44, up ? C.deep : PAPER); g.save(); g.beginPath(); g.arc(0, 8, 43, 0, TAU); g.clip(); const w = 150; R.spin += clamp(t - R.last, 0, 0.1) * (odd ? -230 : 26 * (1 - lean)); R.last = t; const o = (R.spin % w + w) % w; g.fillStyle = up ? C.accent : INK;
        for (let k = -1; k < 2; k++) { const x = o + k * w - 60; g.beginPath(); g.moveTo(x, -24); g.bezierCurveTo(x + 30, -44, x + 46, -12, x + 30, 0); g.bezierCurveTo(x + 52, 10, x + 20, 34, x + 14, 52); g.bezierCurveTo(x, 26, x - 18, 10, x - 6, -4); g.closePath(); g.fill(); g.beginPath(); g.ellipse(x + 78, 12, 18, 25, 0.4, 0, TAU); g.fill(); }
        g.fillStyle = INK; g.beginPath(); g.moveTo(24, -40); g.quadraticCurveTo(44, 8, 14, 54); g.lineTo(60, 60); g.lineTo(60, -50); g.fill(); g.restore(); R.stand.draw(g);
      });
    });
  }

  /* ================================================================ RHODES
     Head space: 0,0 is between his eyes, which hang at scene -26,-192.
       x y turn size squash   the head                    yaw pitch    where the face points, -1..1: eyes, nose and mouth move over it
       lid bot slant pupil brow mouth   as for any boss: his eyes are round.  glad 1 closed eyes smile   cross 1 they look at the nose
       hat [x, y, turn]       it has a will of its own    crush 0..1 it has been hammered down
       map [x, y, turn]       it is always there: his moods change after nearly every turn, and a map that came and went with them looked like a fault. held 1 his left hand has the edge of it, 0 he has let go and it stands on the desk by itself, folded as it is.
                              front 1 the arm passes in front of it, else behind      here 0..1 he has turned it over      Only when he goes down (dying) it goes too
       hand [x, y] wrist fingers elbow, back 1 we see the back of it      flag 0..1 how far it is open      over 1 the arm crosses the page      stuck 1 the flag is in the page
       slip 0..1 the hand on the page loses it, and goes down behind      grip drum sweat sink lead shoulders gloom: as for any student */
  const CLOSED = { curl: [0.86, 0.9, 0.94, 0.98], spread: 0, thumb: 0.5, tuck: 0.5, lean: 0 };
  const KID = {
    rest: {
      x: 0, y: 0, turn: 0.05, yaw: 0, pitch: 0, size: 1, squash: 0, lid: [0.28, 0.08], bot: [0.12, 0.05], slant: 0.06, pupil: [0.36, 0.36], brow: [[-3, 0.2], [14, -0.12]], glad: 0, cross: 0,
      mouth: { w: 40, l: 4, r: -13, top: 3, open: 13, skew: 0.35, tooth: 13, low: 0, grit: 0, tongue: 0, lip: 7 }, puff: 0, hat: [0, 0, 0], gloom: 0, crush: 0,
      map: [40, -25, 0.03], held: 1, front: 0, here: 0, hand: [206, -58], wrist: -0.42, fingers: CLOSED, elbow: [276, 58], back: 0, flag: 0, pole: 0, over: 0, stuck: 0, slip: 0, grip: 0, drum: 1, sweat: 0, sink: 0, lead: [0, 0, 0], shoulders: 0,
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
      map: [32, -22, -0.02], held: 0, hand: track(mt, [[0, [186, -26]], [0.13, [168, 44]], [0.17, [160, 46]], [0.32, [122, -96], 1], [0.5, [126, -84]]]), wrist: -0.12 + Math.sin(t * 5.2) * 0.13 * smooth(0.3, 0.5, mt), fingers: F.hand.fist, elbow: [238, 24], flag: smooth(0.24, 0.4, mt), drum: 0, shoulders: -5,
    }),
    /* He tests the wind. indoors. Or he looks for himself on the map. He is good at both */
    think: (mt, t, s, n) => (n % 2 ? {
      x: 4, y: -2, turn: 0.13, yaw: 0.45, pitch: -0.5, lid: [0.08, 0.22], bot: [0, 0.12], slant: 0, lead: [0.75, -0.75, 0.95], brow: [[17, -0.2], [2, 0.4]], mouth: { w: 17, l: 1, r: -2, top: 2, open: 4, skew: 0.8, tooth: 0, lip: 8 }, hat: [0, 0, 0.03],
      map: [34, -22, 0.02], held: 0, hand: [174, -148], wrist: -0.05 + Math.sin(t * 3.1) * 0.09, fingers: F.hand.point, elbow: [240, 12], drum: 2.2,
    } : {
      x: 10, y: 6, turn: 0.02, yaw: Math.sin(mt * 6) * 0.55, pitch: 0.8, lid: [0.3, 0.22], bot: [0.2, 0.16], slant: 0.1, pupil: [0.3, 0.3], lead: [Math.sin(mt * 6 + 0.5) * 0.9, 0.9, 0.95], brow: [[-4, 0.5], [6, 0.1]], mouth: { w: 14, l: 2, r: 1, top: 2, open: 3, skew: -0.6, tooth: 0, lip: 8 },
      map: [38, -76, 0.02 + Math.sin(mt * 6) * 0.03], drum: 2.6, shoulders: -4,
    }),
    /* recalculating */
    rattled: (mt, t) => ({
      x: -4, y: track(mt, [[0, -22], [0.16, -10]]), turn: -0.04 + Math.sin(t * 34) * 0.01, yaw: 0.6 * Math.sin(mt * 8.6) * smooth(0.3, 0.5, mt), lid: [-0.1, -0.1], bot: [0, 0], slant: -0.3, pupil: [0.14, 0.16], lead: [Math.sin(mt * 8.6 + 0.4) * 0.9, 0.2, 0.9 * smooth(0.3, 0.42, mt)], brow: [[26, -0.6], [30, -0.65]],
      mouth: { w: 34, l: 12, r: 10, top: 0, open: 20 + Math.sin(t * 27) * 2, grit: 1, skew: 0, tooth: 12 }, hat: [0, track(mt, [[0, -46], [0.2, -34], [0.42, -14, 1], [0.52, -22], [0.66, -16]]), 0.07], 
      map: [36 + Math.sin(t * 36) * 1.2, -21, Math.sin(t * 33) * 0.01], held: 0, hand: [184 + Math.sin(t * 38) * 2.5, -132], wrist: 0.2 + Math.sin(t * 31) * 0.03, fingers: F.hand.open, elbow: [250, 12], sweat: 1, grip: 1, drum: 0, shoulders: -10,
    }),
    /* driven into the ground like a tent peg. the compass has always wanted to be an eye */
    hurt: (mt, t, s) => { const f = kidHit(mt, s), hold = 0.4 + 0.26 * f, z = 1 - smooth(hold, hold + 0.12, mt), u = Math.max(0, mt - hold), b = u ? Math.cos(u * 21) * Math.exp(-u * 7) : 1, up = smooth(hold, hold + 0.1, mt); return {
      x: -10, y: lerp(-2, 22 + 8 * f, b), turn: -0.05 - 0.06 * f * z, squash: (0.13 + 0.11 * f) * b, crush: (0.5 + 0.5 * f) * z, lid: [lerp(0.6, 1, z), lerp(0.2, 1, z)], pupil: [0.2, 0.2], slant: -0.3, brow: [[2, -0.4], [18, -0.5]], mouth: { w: 47 + 8 * f * z, l: lerp(8, 13, z), r: lerp(6, 11, z), top: lerp(0, -8, z), open: lerp(16, 34 + 10 * f, z), grit: 1, skew: 0, tooth: 13 }, hat: [0, lerp(14, 74, z) - 26 * hump(u, 0, 0.1, 0.14, 0.34), lerp(-0.16, 0.03, up)], 
      map: [34, lerp(-21, 4, z), -0.05 * z], held: 0, hand: [186, -122], wrist: 0.34 + Math.sin(t * 40) * 0.05 * z, fingers: F.hand.open, elbow: [252, 20], grip: 1, drum: 0, shoulders: 10 * z, lead: [0, 0.3, 0.7],
    }; },
    /* for the first time all year he knows exactly where he is */
    dread: (mt, t) => ({
      x: -34, y: -4, turn: -0.07, yaw: 0.35, lid: [-0.1, -0.1], bot: [0, 0], slant: -0.35, pupil: [0.15, 0.17], brow: [[25, -0.6], [29, -0.65]], mouth: { w: 22, l: 10, r: 9, top: 0, open: 12 + Math.sin(t * 29) * 1.5, grit: 1, skew: 0, tooth: 8 }, hat: [0, -18, 0.05], 
      map: [100 + Math.sin(t * 36) * 1.6, -104, 0.05 + Math.sin(t * 33) * 0.012], here: 1, lead: [0.25, 0.42, 0.7], elbow: [268, 66], sweat: 1, grip: 1, drum: 0, shoulders: -10,
    }),
    windup: (mt, t) => { const k = smooth(0, 0.8, mt), j = Stage.calm ? 0 : k; return {
      x: -10, y: 14, turn: 0.07, pitch: 0.3, size: 1.05, lid: [0.34, 0.32], bot: [0.12, 0.12], slant: 0.46, pupil: [0.18, 0.18], lead: [0, 0.35, 0.5], brow: [[-8, 0.8], [-8, 0.8]], gloom: 1, mouth: { w: 52, l: -6, r: -12, top: 2, open: 24, grit: 1, skew: 0, tooth: 14 }, hat: [0, 14, 0], 
      map: [32, -20, 0], held: 0, hand: [186 + Math.sin(t * 46) * 1.8 * j, -164 + Math.sin(t * 41) * 1.8 * j], wrist: -0.62, fingers: F.hand.fist, elbow: [250, -20], flag: smooth(0.1, 0.3, mt), grip: 1, drum: 0, shoulders: -10,
    }; },
    /* annexed */
    attack: (mt) => ({
      x: track(mt, [[0, -10], [0.24, 14], [0.33, -18, 1], [1, 0]]), y: track(mt, [[0, 14], [0.24, -18], [0.33, 28, 1], [0.5, 22], [1, 0]]), size: track(mt, [[0, 1.05], [0.24, 1], [0.33, 1.16, 1], [0.5, 1.12], [1, 1]]), turn: track(mt, [[0, 0.07], [0.24, 0.2], [0.33, -0.1, 1], [1, -0.05]]), yaw: track(mt, [[0.24, 0], [0.33, 0.6, 1], [1, 0.1]]),
      lid: [track(mt, [[0.8, 0], [1.05, 0.4]]), track(mt, [[0.8, 0], [1.05, 0.4]])], slant: track(mt, [[0.5, 0.4], [1, 0]]), pupil: [0.18, 0.2], brow: [[track(mt, [[0.5, 0], [1, 12]]), track(mt, [[0.5, 0.7], [1, -0.1]])], [track(mt, [[0.5, 0], [1, 16]]), track(mt, [[0.5, 0.7], [1, -0.1]])]], gloom: track(mt, [[0.2, 1], [0.34, 0]]), mouth: { w: 48, l: track(mt, [[0.5, 2], [1, -8]]), r: track(mt, [[0.5, 0], [1, -12]]), top: track(mt, [[0.5, -6], [1, 0]]), open: track(mt, [[0, 26], [0.24, 34], [0.33, 50, 1], [1, 22]]), tooth: 15, low: track(mt, [[0.5, 7], [1, 0]]), tongue: track(mt, [[0.5, 1], [1, 0]]) }, hat: [0, track(mt, [[0.24, 0], [0.36, -30, 1], [0.6, 4], [0.8, 0]]), 0.05], 
      map: [30, track(mt, [[0.12, -20], [0.32, 14, 1], [0.6, 14], [1, -14]]), 0], held: 0, front: 1, hand: track(mt, [[0, [186, -164]], [0.24, [206, -206]], [0.33, [141, -44 - rise()], 1], [0.62, [141, -42 - rise()]], [0.78, [160, -88 - rise()]], [1.05, [170, -40]]]), pole: track(mt, [[0.24, 0], [0.32, 1, 1]]), wrist: track(mt, [[0, -0.62], [0.24, 0.1], [0.33, -1.12, 1], [0.62, -1.08], [1.05, -0.9]]), fingers: mt < 0.6 ? F.hand.fist : mix(F.hand.fist, F.hand.open, smooth(0.6, 0.68, mt)), elbow: track(mt, [[0.2, [250, -20]], [0.33, [262, -8], 1], [0.62, [262, -4]], [1.05, [256, 30]]]), flag: 1, stuck: smooth(0.32, 0.34, mt), over: mt > 0.3 && mt < 0.84 ? 1 : 0, grip: 1, drum: 0, shoulders: -8,
    }),
    /* that is not a country. that is a square */
    roar: (mt, t) => ({
      x: -6, y: -6 + Math.abs(Math.sin(t * 13)) * -9, turn: -0.15 + Math.sin(t * 6.5) * 0.045, yaw: -0.2, pitch: -0.5, size: 1.04, lid: [1, 1], bot: [0, 0], glad: 1, slant: -0.1, brow: [[15, -0.3], [17, -0.3]], mouth: { w: 56, l: -9, r: -13, top: 0, open: 52 + Math.sin(t * 26) * 7, tooth: 16, low: 0, tongue: 1 }, hat: [0, -14 + Math.abs(Math.sin(t * 13)) * -8, -0.06], 
      map: [36, 2 - Math.abs(Math.sin(t * 13)) * 5, Math.sin(t * 13) * 0.012], held: 0, hand: [186, -118 + Math.sin(t * 13) * 5], wrist: -2.12 + Math.sin(t * 13) * 0.08, fingers: { curl: [0, 0.96, 1, 1], spread: 0, thumb: -0.42, tuck: 0.16, lean: 0 }, back: 1, elbow: [268, -84], grip: 1, drum: 0, shoulders: -10 + Math.abs(Math.sin(t * 13)) * -6,
    }),
    /* Your line goes right across it. He looks at it. He has never been so insulted, and he has been to Customs */
    crossed: (mt, t) => { const j = 1 - smooth(0.1, 0.3, mt), z = track(mt, [[0, 0], [0.1, 1, 1], [0.26, 0.16], [0.36, 0]]); return {
      x: -8 + 34 * z, y: -4 + 20 * z, turn: -0.03 + 0.2 * z, yaw: 0.8 * z, pitch: -0.1 + 0.5 * z, squash: 0.06 * z, lid: [lerp(-0.1, 0.2, 1 - j), lerp(-0.1, 0.02, 1 - j)], bot: [0.14 * (1 - j), 0.05], slant: 0.05, pupil: [0.24, 0.24], cross: 1, brow: [[lerp(10, -5, 1 - j), 0.35], [26, -0.35]], mouth: { w: lerp(30, 13, 1 - j), l: 5, r: lerp(8, 2, 1 - j), top: 1, open: lerp(16, 3, 1 - j), skew: -0.5, tooth: 8 * j, grit: j, lip: 8 }, puff: 1 - j, hat: [24, -8, 0.3], 
      map: [30 + 10 * z, -34 + 14 * z, 0.08], sweat: 0, grip: 1, drum: 0, shoulders: -8 + 10 * z,
    }; },
    /* He goes down with it. the salute is excellent. the hat goes last. And then he has to know */
    dying: (mt, t) => { const k = smooth(0.52, 1.35, mt), q = Math.sin(t * 27) * (1 - k), snap = clamp(mt / 0.12), peek = hump(mt, 2.3, 2.5, 3.5, 3.62); return {
      x: 0, y: -8 * snap, turn: 0.04 - 0.05 * k, pitch: -0.3 * (1 - k), lid: [0.1, 0.06], bot: [0.16, 0.16], slant: -0.6, pupil: [0.3, 0.32], lead: [lerp(0.1, Math.sin(mt * 5), peek), lerp(-0.7, 0.4, peek), 0.85], brow: [[24, -0.8], [26, -0.85]], mouth: { w: 25, l: 14 + q, r: 13 - q, top: 0, open: 8 + Math.abs(q) * 2, tooth: 0, grit: 0, tongue: 0 }, hat: [0, 0, 0.02], 
      map: [30, -20 + 150 * smooth(0.4, 1.2, mt), 0.1 * smooth(0.3, 1, mt)], held: 0, hand: [138, lerp(-120, -222, snap) + 60 * smooth(1.7, 2.1, mt)], wrist: -1.12, fingers: { curl: [0, 0, 0.02, 0.04], spread: 0, thumb: 0.5, tuck: 0.3, lean: 0 }, elbow: [246, -116 + 40 * k + 80 * smooth(1.7, 2.1, mt)], sweat: 0, drum: 0, sink: 250 * k * k - 92 * peek, slip: smooth(0.62, 1.12, mt), shoulders: -6 * (1 - k), crush: 0,
    }; },
  };
  const KID_HOW = { idle: [0.42, 0.05, 1.5], smug: [0.3, 0, 1.2], think: [0.36, 0.09, 1.7], rattled: [0.1, 0, 1.6, 0.4], hurt: [0.05, 0, 0, 0.2], dread: [0.15, 0, 1.6, 0.6], windup: [0.5, 0.12, 1.2], attack: [0.08, 0, 0, 0.2], roar: [0.3, 0.14, 2.2], crossed: [0.05, 0, 0, 0.2], dying: [0.13, 0, 0.6, 0.5] };
  const KID_LATE = { lead: 0, pupil: 0, lid: 0, bot: 0, slant: 0, brow: 0.02, glad: 0.02, yaw: 0.03, pitch: 0.03, x: 0.045, y: 0.045, turn: 0.045, size: 0.045, mouth: 0.05, puff: 0.05, gloom: 0.05, shoulders: 0.08, hand: 0.05, elbow: 0.07, wrist: 0.09, fingers: 0.07, map: 0.05, hat: 0.1, flag: 0.08 };
  const KID_ARMS = { hand: [0.2, -0.1] };
  const kidHit = force(), kidTurn = turns(5.3, 4, 2.4);
  /* the unsettling one: he stops, and so does the needle */
  const kidLean = (t, s) => (s.mood === 'idle' && !s.morph && !s.calm ? F.beat(t, 10.6, 3.2, 0.26, 0.1, 5.7) * (1 - clamp(s.hurt * 2)) : 0);

  const PALE = { fill: PAPER, ink: INK, nail: PAPER, hi: PAPER }, LIT = { fill: C.pale, ink: INK, nail: PAPER, hi: PAPER };
  const HEAD = [-112, -84, 112, 112], pull = (q) => { const [a, n] = q.split('|'); return bristles(a, { n: +n, w: 2.1 }); };
  function buildRhodes() {
    seed(110100); K = { pose: acting(KID, KID_HOW, KID_LATE, KID_ARMS), look: F.gaze(230), sprites: [], late: [], yaw: swing(150, 21), hatY: swing(330, 13), hatA: swing(230, 11), mapY: swing(300, 15), mapA: swing(190, 8), flip: swing(210, 27), nerve: swing(60, 15), eerie: swing(90, 19), limp: swing(80, 9), strap: swing(140, 7), corkX: swing(80, 3.4) };
    const bake = (draw, box, o) => { const q = F.sprite(draw, box, o); K.sprites.push(q); return q; };
    /* the second picture of something, for when the color has come. Nobody paints it before that */
    const later = (draw, box, o) => { const keep = BT.Ink.queue, born = keep && keep.born; if (born) keep.born = null; const q = F.sprite(draw, box, o); if (born) keep.born = born; K.late.push(q); return q; };
    K.face = form('-102,-60! -108,-20 -104,14 -98,44 -78,72 -44,92 -6,98 36,94 74,76 98,46 106,14 108,-22 102,-60! 0,-80', { w: [1.6, 5.4], shade: 0.7 });
    K.shade = blot('108,-70! 86,-42! 69,-29! 90,-12 94,18 86,50! 61,65! 69,78! 34,110! 140,120! 140,-70!');       // a corner at the temple and one at the jaw
    K.shadeFe = merge(feather('84,-42 69,-29 89,-12 94,18 86,48 62,65', { n: 19, len: [7, 24], w: 5.5, dir: Math.PI + 0.18, flat: 1 }), feather('67,80 50,96 36,108', { n: 5, len: [6, 15], w: 5, dir: Math.PI + 0.5, flat: 1 }));
    K.underFe = feather('-112,-28 -60,-38 0,-41 60,-39 112,-31', { n: 26, len: [5, 15], w: 5, dir: 1.72, flat: 1 });
    K.under = blot('-130,-90! 130,-90! 118,-30! 60,-37 0,-39 -60,-36 -118,-26!');       // the shadow of the brim
    K.gloom = blot('-130,-90! 130,-90! 118,4! 70,14 14,36! -14,36! -70,14 -118,0!');       // and what it does when he means it: it comes down over his eyes and frowns for him
    // he fell asleep on the bus with his sunglasses on. Everything under them stayed the way it was: what the sun got has a clean edge, and that edge is a pair of glasses
    K.red = all(['-126,2! -106,8 -88,25 -64,37 -40,33 -22,16! -22,46! -46,52 -74,64 -100,60 -126,44!', '22,16! 40,35 64,39 88,27 106,8 126,2! 126,44! 100,62 74,66 46,54 22,46!'], blot);
    K.burn = [0, 1, 2, 3, 4, 5, 6, 13, 14, 15, 16, 17, 18].map((i) => { const x = i * 13.2 - 118; return { x, bar: blot(`${x + 20},0! ${x + 27},0! ${x - 13},70! ${x - 20},70!`) }; });       // on paper red is a row of bars
    K.nose = form('-13,2 -24,20 -26,36 -12,46 2,44 16,46 28,34 24,18 13,2 0,-6', { w: [1.6, 5], shade: 0.7, rough: 0.6 }); K.noseSh = blot('17,24! 20,36 8,52! 44,56! 44,18!');
    K.zinc = form('-37,15! -14,7 14,7 37,15! 35,29 12,25 -12,25 -37,31!', { w: [2, 4] });
    K.hair = all(['-96,-56! -132,-52 -146,-34! -126,-36 -142,-14! -118,-20 -126,4! -100,-6!', '96,-56! 132,-54 148,-38! 128,-38 144,-18! 120,-22 128,2! 100,-6!'], blot, { rough: 0.8 });
    K.hairLn = all(['-108,-46,.6 -122,-38,3 -134,-30,.6', '-108,-30,.6 -120,-22,2.8 -130,-14,.6', '110,-48,.6 124,-42,3 136,-36,.6', '110,-32,.6 122,-26,2.8 132,-20,.6'], brush, { rough: 0.4 });
    K.ear = form('0,-26 20,-34 36,-18 32,10 16,26 0,26! -6,4', { w: [1.8, 4.6], shade: 0.6 }); K.earLn = brush('6,-14,1 22,-18,3.4 20,4,3.4 8,10,1', { rough: 0.4 });
    // the hat
    K.brim = form('-186,20! -150,-16 -90,-38 0,-46 90,-40 152,-18 192,16! 130,24 66,12 0,16 -66,12 -130,26', { w: [2.4, 5.6], shade: 1.4, rough: 0.8 });
    K.brimLn = merge(...['-158,-3,5 -108,-21,14 -56,-28,5|7', '76,-27,5 122,-17,11 162,3,4|5', '-30,-30,3 10,-32,7 56,-30,3|3'].map(pull)); K.brimSh = merge(blot('-196,24! -130,6 -60,-2 0,-4 70,-4 140,2 204,16! 150,44! -150,44!', { rough: 0.9 }), feather('-150,12 -60,-1 0,-3 70,-3 160,8', { n: 26, len: [6, 18], w: 7, dir: -Math.PI / 2 - 0.3, flat: 1 }));
    K.crown = form('-108,-30! -120,-90 -104,-150 -66,-178 -30,-182! 2,-166 36,-184! 74,-176 110,-146 122,-88 108,-30! 0,-44', { w: [2.4, 4], shade: 1.2, rough: 0.8, step: 6 });
    K.crownLn = merge(...['-98,-66,5 -103,-112,14 -82,-154,5|8', '-44,-166,4 -58,-130,9 -50,-98,4|4', '4,-150,4 -4,-120,10 2,-94,4|5', '84,-150,4 102,-116,9 99,-78,4|4'].map(pull)); K.crownSh = merge(blot('46,-196! 64,-110 52,-20! 140,-20! 140,-196!', { rough: 1 }), feather('48,-190 62,-110 53,-26', { n: 18, len: [10, 32], w: 9, dir: Math.PI + 0.1, flat: 1 }));
    K.band = form('-110,-66! 0,-82 111,-64! 109,-22! 0,-38 -109,-24!', { w: [1.8, 3.6], rough: 0.6 }); K.bandSh = blot('60,-90! 66,-20! 130,-20! 130,-90!');
    // he was told they keep the flies away. Corks, on strings. It works with all of them but one
    const cork = (c) => (g) => { form('-8,0! 8,0! 10,20! -10,20!', { w: [1.8, 4], rough: 0.5, seed: 110300 }).draw(g, c, INK); for (const [x, y] of [[-3, 6], [4, 10], [-2, 15]]) dot(g, x, y, 1.4, 1.4, INK); g.fillStyle = INK; g.fillRect(3.4, 2, 6, 17); };
    K.cork = bake(cork(PAPER), [-15, -4, 16, 26], { still: true }); K.corkC = later(cork(C.hot), [-15, -4, 16, 26], { still: true }); K.corks = [[-182, 16, 24], [-153, 20, 44], [157, 18, 44], [187, 12, 24]];
    K.badge = bake((g) => { dot(g, 1, 1.4, 27, 27.4, INK); dot(g, 0, 0, 21.8, 21.8, PAPER); for (const [x, y] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) line(g, [[x * 20, y * 20, 4.4], [x * 14.5, y * 14.5, 4.4]], INK); }, [-28, -28, 30, 31], { still: true });
    K.torso = form('-184,60! -174,0 -140,-46 -86,-66 0,-72 86,-66 144,-46 180,0 194,60!', { w: [2, 3] }); K.torsoSh = merge(blot('30,-90! 46,-10 36,70! 220,70! 220,-90!', { rough: 1 }), feather('34,-84 46,-10 38,66', { n: 15, len: [10, 30], w: 9, dir: Math.PI + 0.1, flat: 1 })); K.torsoLn = merge(all(['-140,-14,1 -118,-9,3 -94,-11,2', '-140,-14,1 -141,10,3 -138,40,2', '-94,-11,1 -94,14,3 -92,40,2', '-144,2,1 -118,8,3 -91,3,1', '-172,0,1 -178,24,3.4 -180,56,1'], brush, { rough: 0.5 }), bristles('-96,-58,4 -60,-62,8 -30,-60,3', { n: 4, w: 1.7 }), bristles('100,-56,4 140,-38,9 170,-6,4', { n: 5, w: 1.8 })); K.neck = blot('-54,-120! -58,-60! 62,-60! 58,-120!');       // the shirt has more pockets than he has things
    K.scarf = form('-74,-74! -30,-60 30,-60 78,-76! 84,-46 40,-28 20,-26! 34,14! 4,2! -14,20! -14,-26! -46,-30 -80,-46', { w: [2, 5.4], shade: 1, rough: 0.8 }); K.scarfLn = merge(all(['-60,-60,.6 -26,-44,3.4 0,-36,1', '64,-62,.6 34,-46,3.4 8,-38,1', '4,-30,1 10,-14,3.4 16,2,.6', '-56,-50,.6 -30,-36,2.4 -12,-32,.6'], brush, { rough: 0.4 }), feather('82,-72 80,-48 44,-30 26,-22 32,10', { n: 13, len: [6, 18], w: 5, dir: Math.PI + 0.3, flat: 1 }));
    // the map. One road, one X. He is sure about the X
    const trail = (g, q, r) => BT.Ink.sample(q.map(([x, y]) => ({ x, y, w: 0 })), false, r * 1.7).forEach((z, i) => { if (i % 2) dot(g, z[0], z[1], r, r, INK); });
    const spot = (g, x, y, k, w, c) => { for (const d of [-1, 1]) line(g, [[x - 40 * k * d, y - 43 * k, w * 0.8], [x, y, w], [x + 42 * k * d, y + 45 * k, w * 0.72]], c); };
    const folded = (top, yy, h, w) => form(top.map((x, i) => `${x},${yy[i] - h}!`).join(' ') + ' ' + top.slice().reverse().map((x, i) => `${x},${yy[yy.length - 1 - i] + h}!`).join(' '), { w, rough: 0.8, shade: 1.1 });
    const map = (sheet, mark) => (g) => {
      seed(110450); const f = folded([-168, -100, -34, 34, 102, 168], [-6, 12, -8, 12, -8, 6], 68, [2.4, 6.6]); f.draw(g, sheet, INK);
      f.within(g, () => { for (const x of [-100, -34, 34, 102]) brush(`${x},-90,2 ${x + 1},0,3.4 ${x},90,2`, { rough: 0.6 }).fill(g, INK); for (const x of [-100, 34, 102]) feather(`${x + 2},-76 ${x + 2},0 ${x + 2},80`, { n: 17, len: [6, 22], w: 6, dir: 0.08, flat: 1 }).fill(g, INK); say(g, 'MAP', 10, 13, 24, Math.PI + 0.06, INK, 'Thick'); trail(g, [[-152, 30], [-134, -16], [-92, -36], [-62, -2], [-24, 4], [2, -28], [34, -34]], 5.4); });
      spot(g, 76, -20, 0.5, 11, mark);
    };
    K.map = bake(map(PAPER, INK), [-184, -92, 188, 98]); K.mapC = later(map(C.pale, C.hot), [-184, -92, 188, 98]);
    const here = (sheet) => (g) => {                                 // the other side: he is the X
      seed(110700); const f = folded([-104, -36, 36, 104], [-4, 10, -6, 6], 74, [2.8, 7]); f.draw(g, sheet, INK);
      f.within(g, () => { for (const x of [-36, 36]) { brush(`${x},-90,1.6 ${x + 1},0,3 ${x},90,1.6`, { rough: 0.6 }).fill(g, INK); feather(`${x + 2},-76 ${x + 2},0 ${x + 2},80`, { n: 15, len: [5, 18], w: 6, dir: 0.08, flat: 1 }).fill(g, INK); } trail(g, [[-100, 62], [-88, 24], [-62, 34], [-46, 16]], 6); });
      spot(g, 18, 0, 1.06, 32, sheet); spot(g, 18, 0, 1, 21, '#1729b4');
    };
    K.here = bake(here(PAPER), [-116, -90, 116, 92], { still: true }); K.hereC = later(here(C.pale), [-116, -90, 116, 92], { still: true });
    K.back = form('-168,-56! -132,-70 -92,-82 -48,-84 -4,-76 36,-58 62,-34 74,-6 66,18! 20,14! -40,14! -96,16! -134,22 -168,24!', { w: [2.6, 7.4], shade: 0.8, step: 6 });
    K.palm = form('-27,4 -31,-26 -28,-54! -10,-64 10,-63 27,-52! 30,-28 25,4 12,14 -12,14', { w: [1.6, 5], shade: 0.9, rough: 0.5 });
    const both = cel(K.sprites, [0, 1], (g, on) => {
      const rim = on ? INK : PAPER; K.crown.draw(g, on ? C.pale : INK, rim); if (on) shade(g, K.crown, () => K.crownSh.fill(g, INK)); else K.crownLn.fill(g, PAPER);
      K.band.draw(g, on ? C.hot : PAPER, INK); shade(g, K.band, () => K.bandSh.fill(g, INK)); K.brim.draw(g, on ? C.pale : INK, rim); if (on) shade(g, K.brim, () => K.brimSh.fill(g, INK)); else K.brimLn.fill(g, PAPER);
    }, [-200, -200, 206, 40]); K.hats = both;
    K.noses = cel(K.sprites, [0, 1], (g, on) => { K.nose.draw(g, on ? C.hot : PAPER, INK); shade(g, K.nose, () => K.noseSh.fill(g, INK)); K.zinc.draw(g, PAPER, INK); dot(g, -11, 39, 3.4, 2.6, INK); dot(g, 9, 39, 3.4, 2.6, INK); }, [-40, -20, 43, 58]);
    seed(110800); const head = merge(blot('-102,-60! -108,-20 -104,14 -98,44 -78,72 -44,92 -6,98 36,94 74,76 98,46 106,14 108,-22 102,-60!'), blot('-186,-42! -150,-78 -106,-94! -120,-152 -104,-212 -66,-240 -30,-244! 2,-228 36,-246! 74,-238 110,-208 122,-150 110,-94! 152,-80 192,-46! 130,-38! -130,-36!'), blot('-60,60! 60,60! 110,112 190,150 210,240! -210,240! -190,150 -110,112!')), comb = merge(feather('110,-60 110,-20 106,14 98,46 74,78', { n: 12, len: [12, 34], w: 13, dir: -0.3, flat: 1 }), feather('192,-46 150,-80 112,-96 122,-150 110,-206', { n: 10, len: [8, 26], w: 12, dir: -0.5, flat: 1 }));
    K.cast = bake((g) => { head.fill(g, INK); comb.fill(g, INK); }, [-216, -252, 236, 246], { still: true, zoom: 0.8 });
    for (const q of [K.hats[1], K.noses[1]]) { K.sprites.splice(K.sprites.indexOf(q), 1); K.late.push(q); }          // these are for after the flood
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
    const held = clamp(p.held), hide = l3 * held, ty = p.map[1] + Math.sin(t * 1.6 + 0.7) * 1.8 * held + p.sink * 0.4 - 66 * hide + noise1(t * 31, 9) * 1.4 * shiver, my = lerp(K.mapY(ty, t, cut), ty, 0.55 * held), mx = p.map[0] - 16 * hide, ma = K.mapA(p.map[2] + Math.sin(t * 0.9) * 0.012 + 0.03 * hide, t, cut) + clamp((ty - my) * 0.004, -0.12, 0.12);
    const over2 = clamp(K.flip(p.here, t, cut)), other = over2 > 0.5, wide = Math.max(0.22, Math.abs(Math.cos(over2 * Math.PI))), half = other ? 104 : 146, ga = Math.cos(ma), gb = Math.sin(ma), grab = [mx + ga * half * wide + gb * 6, my + gb * half * wide - ga * 6], limp = K.limp(Math.max(l2 * 0.4 + l3 * 0.6, s.mood === 'dying' ? 1 : 0), t, cut);
    const sink = p.sink * 0.8, hand = { x: lerp(p.hand[0] - 26 * l3, grab[0], held) + (1 - held) * noise1(t * 27, 3) * 2 * shiver, y: lerp(p.hand[1] + sink + 14 * l3, grab[1], held), a: lerp(p.wrist, ma, held) };
    /* the flag goes back to where it came from, under the desk, and the hand comes up again without it */
    const put = s.mood === 'smug' || s.mood === 'windup' || s.mood === 'attack' || s.mood === 'dying' ? 0 : Math.sin(clamp(p.flag) * Math.PI), has = held > 0.8 && p.flag < 0.5; hand.y += put * 130;
    /* turning his mind to something, he blinks */
    const since = K.pose.since, nap = K.pose.own && !cut && since < 0.16 ? Math.sin(since / 0.16 * Math.PI) : 0;
    return (K.r = { p, cut, calm, lit, open, blow, hit, lean, load, l1, l2, l3, peek, breath, look, yaw, pitch, hx, hy, sq, size, turn, hat, cork, held, has, map: { x: mx, y: my, a: ma, wide, side: other ? 1 : 0 }, hand, limp, nap, strap: clamp((hx - K.strap(hx, t, cut)) * 0.8 + (turn - 0.05) * -30, -16, 16) });
  }

  /* how high a brow goes under a hat: it stops at the brim as long as it can, and then it is gone altogether. Half a brow is a splinter */
  const under = (up) => (up < 7 ? up : 7 + 25 * smooth(17, 23, up));
  /* the bars of the sunburn that have room. The mouth pushes some of them away, and a stump of a bar is only dirt. m: the mouth he is making, the numbers of Figure.mouth */
  const TAN = [[22, 16, 46], [40, 35, 52], [64, 39, 62], [88, 27, 63.5], [106, 8, 57], [126, 2, 44]];       // x, where the glasses ended, where the sun gave up
  function rows(m, yaw, pitch, puff) {
    const cy = 2 * (m.top || 0) - (m.l + m.r) / 2, sk = (m.skew || 0) * m.w * 0.6, L = [0, 0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 0.9, 1].map((k) => { const v = 1 - k; return [yaw * 3 - v * v * m.w + 2 * v * k * sk + k * k * m.w, 62 + pitch * 3 + v * v * m.l + 2 * v * k * cy + k * k * m.r]; });
    const room = (x, y) => { const a = Math.abs(x); if (a > 97) return false; let i = 0; while (i < 4 && TAN[i + 1][0] < a) i++; const u = (a - TAN[i][0]) / (TAN[i + 1][0] - TAN[i][0]); if (u < 0 || y < lerp(TAN[i][1], TAN[i + 1][1], u) || y > lerp(TAN[i][2], TAN[i + 1][2], u)) return false; return !L.some(([p, q]) => (x - p) * (x - p) + (y - q) * (y - q) < 96) && !(puff > 0.3 && a < 77); };
    return K.burn.filter(({ x }) => { let n = 0, most = 0; for (let y = 3; y < 70; y += 3) { n = room(x + 23.5 - y * 0.571, y) ? n + 1 : 0; most = Math.max(most, n); } return most > 4; });
  }

  function student(g, t, s) {
    soak(s, t); if (soaked > 0 && K.late.length && !K.asked) { K.asked = true; K.late.forEach((q) => q.bake()); } K.met = t;
    const r = rig(s, t), { p, calm, lit, open, blow, lean, yaw, pitch, look } = r, skin = [6, PAPER, C.pale];
    g.save(); g.beginPath(); g.rect(-560, -620, 1120, 630); g.clip(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, -7 * blow + r.hit * 16);
    // ---- body
    g.save(); g.translate(-8 * r.l3, r.breath * -1.6 + p.shoulders + p.sink - 8 * r.l3);
    tube(g, [[-120, -6, 72], [-200, 6, 70], [-260, 50, 64]], dye(3, INK, C.accent), { w: [1.6, 2.6], ink: PAPER, inside: wet[3] > 0.5 ? (q, u, n) => F.combed(q, u, n, 0.05, INK, 12) : null });
    dip(g, K.torso, 3, INK, C.accent, dye(3, PAPER, INK), [-190, -80, 200, 60]); if (wet[3] > 0.5) shade(g, K.torso, () => K.torsoSh.fill(g, INK)); K.torsoLn.fill(g, dye(3, PAPER, INK)); K.neck.fill(g, INK); const behind = !r.map.side && p.sink < 30, tail = (x, y, o) => { const k = smooth(-34, 14, y); o[0] = x + r.strap * 0.9 * k; o[1] = y - Math.abs(r.strap) * 0.12 * k; }; if (!behind) { dip(g, K.scarf, 5, PAPER, C.hot, INK, [-84, -78, 88, 24], tail); K.scarfLn.fill(g, INK, tail); } g.restore();
    // ---- head
    at(g, r.hx, r.hy, r.turn, r.size * (1 + r.sq * 0.5), () => {
      K.hair.fill(g, INK); K.hairLn.fill(g, PAPER); for (const d of [-1, 1]) at(g, d * 104 - yaw * 5, -4 - pitch * 2, d * (0.1 + 0.05 * Math.sin(t * 2.1) * r.l3), d, () => { dip(g, K.ear, 6, PAPER, C.pale, INK, [-8, -36, 40, 28]); K.earLn.fill(g, INK); }, 1);
      const drop = Math.max(0, p.mouth.open + s.talk * 8 - 14) * 0.8, puff = p.puff * (1 + 0.1 * Math.sin(t * 3)), jaw = (x, y, o) => { const k = smooth(34, 96, y), q = puff * Math.exp(-((y - 58) * (y - 58)) / 900); o[0] = x * (1 + 0.1 * q) + yaw * 3 * k; o[1] = y + drop * k; };
      const m = { ...p.mouth }; m.open += s.talk * 16 * Math.abs(Math.sin(t * 12)) + lit * 8; if (lean) { m.w += 14 * lean; m.l -= 12 * lean; m.r -= 4 * lean; m.open += 6 * lean; m.skew *= 1 - lean; }
      if (r.l2 > 0.01) { const k = r.l2; m.grit = lerp(m.grit, 1, k); m.skew *= 1 - k; m.l = lerp(m.l, -1, k); m.r = lerp(m.r, -3, k); m.w = lerp(m.w, 44, k); m.open = lerp(m.open, 15, k) + Math.sin(t * 31) * 0.9 * k; m.tooth = lerp(m.tooth, 12, k); }
      dip(g, K.face, 6, PAPER, C.pale, INK, HEAD, jaw);
      K.face.within(g, () => {
        g.translate(yaw * 5, pitch * 2); if (wet[3] >= 1) { K.red.fill(g, C.hot); return; } K.red.clip(g); if (p.crush < 0.3) rows(m, yaw, pitch, p.puff).forEach((b) => b.bar.fill(g, INK)); if (wet[3] > 0) { tide(g, wet[3], HEAD); g.fillStyle = C.hot; g.fill(); }
      }, jaw);
      shade(g, K.face, () => { K.shade.fill(g, INK, jaw); K.shadeFe.fill(g, INK, jaw); K.under.fill(g, INK); K.underFe.fill(g, INK); if (lit > 0.02) at(g, 0, (lit - 1) * 90 - 36, 0, 1, () => K.gloom.fill(g, INK)); }, jaw);
      const eyes = { fill: lit > 0.3 ? s.glow || PAPER : dye(6, PAPER, '#fff7e6'), hi: PAPER, ink: INK, skin: dye(6, PAPER, C.pale), lash: INK };
      g.save(); g.translate(yaw * 6, pitch * 4);
      const shut = lit > 0 || lean > 0.1 || p.glad || p.cross || s.mood === 'hurt' || s.mood === 'dying' || p.here > 0.1 ? 0 : Math.max(F.blink(t, 3.7), blow > 0.5 ? 1 : 0, r.nap), stiff = r.l2 * 0.1;
      for (const [i, x, y, rad] of [[0, -38, -2, 23], [1, 37, 0, 25]]) {
        const lx = lerp(look.x, i ? -1.05 : 1.05, p.cross), ly = lerp(look.y, 0.42, p.cross); eyeball(g, { x, y, r: rad * (1 + lit * 0.12), look: { x: lx, y: ly }, pupil: p.pupil[i] * (1 - lean * 0.45) * (1 - lit * 0.6) * (1 - 0.4 * r.l2), top: Math.max(lerp(p.lid[i], -0.1, Math.max(r.l3, stiff)) * (1 - lean) * open, shut), bot: Math.max(p.bot[i] * open * (1 - r.l3), shut * 0.3), ang: (i ? -1 : 1) * lerp(p.slant, -0.3, r.l3), glad: p.glad > 0.5 }, eyes);
      }
      const bc = lit > 0.5 ? PAPER : INK, by = lit > 0.5 ? 6 : 0, lift = r.l1 * r.peek * 5 + 13 * r.l3; if (p.gloom < 0.5) { brow(g, -40 + yaw, 4 + by, { up: under(p.brow[0][0] + lean * 4 + lift + s.talk * 3), ang: lerp(p.brow[0][1], -0.6, r.l3), s: 1.06 }, bc); brow(g, 40 + yaw, 5 + by, { up: under(p.brow[1][0] + lift * 0.8 + s.talk * 2), ang: lerp(p.brow[1][1], -0.65, r.l3), s: 1.06, flip: -1 }, bc); }
      g.restore(); if (p.gloom > 0.02) shade(g, K.face, () => at(g, yaw * 5, (p.gloom - 1) * 90 - 36, 0, 1, () => K.gloom.fill(g, INK)), jaw);
      g.save(); g.translate(yaw * 8, 62 + pitch * 5); if (wet[3] < 0.5) F.mouth(g, { ...m, open: 0, lip: 18 }, { ink: PAPER }); F.mouth(g, m, { ink: INK, teeth: PAPER, tongue: dye(6, PAPER, C.hot) }, { n: 7, gapAt: m.grit > 0.5 ? undefined : 3 });       // the gap has been to more countries than he has
      if (m.grit > 0.5) clench(g, m, INK);

      if (p.puff > 0.3) for (const d of [-1, 1]) line(g, [[d * 58, -16, 0.6], [d * 72, 2, 3.4 * p.puff], [d * 60, 18, 0.6]], INK);       // he is holding his breath
      g.restore();
      g.save(); g.translate(yaw * 12, pitch * 7); if (wet[3] <= 0) K.noses[0].draw(g); else if (wet[3] >= 1) K.noses[1].draw(g); else { dip(g, K.nose, 3, PAPER, C.hot, INK, [-30, -8, 30, 48]); shade(g, K.nose, () => K.noseSh.fill(g, INK)); K.zinc.draw(g, PAPER, INK); dot(g, -11, 39, 3.4, 2.6, INK); dot(g, 9, 39, 3.4, 2.6, INK); } g.restore();
      if (!behind) { const sx = r.strap; const S2 = [[-57, 91 + drop * 0.7, 7], [-22 + sx, 114 + drop, 8], [2 + sx, 120 + drop, 8.4], [26 + sx, 114 + drop, 8], [62, 89 + drop * 0.7, 6]]; if (wet[5] > 0.5) { line(g, S2, INK); line(g, S2.map(([x, y, w]) => [x, y, w - 5.2]), C.hot); } else line(g, S2.map(([x, y, w]) => [x, y, w * 0.55]), INK); dot(g, 3 + sx, 122 + drop, 9, 9, INK); dot(g, 2 + sx, 121 + drop, 6, 6, dye(5, PAPER, C.hot)); }
      sweat(g, t, p.sweat, PAPER, INK, 96, 6); bead(g, t, r.l2, PAPER, INK, -84 + yaw * 4, -22, 96);
    }, r.size * (1 - r.sq));
    hat(g, t, s, r);
    if (BT.Doodles) at(g, r.hx, r.hy, r.turn, r.size * (1 + r.sq * 0.5), () => BT.Doodles.draw(g, t, { eyes: [[-38 + yaw * 6, -2 + pitch * 4, 27], [37 + yaw * 6, pitch * 4, 28]], mouth: [yaw * 8, 60 + pitch * 5, clamp(p.mouth.w, 26, 44)], chin: [yaw * 3, 98 + Math.max(0, p.mouth.open - 14) * 0.8], brow: [2, -72 + p.hat[1], 50], top: [0, -226 + p.hat[1] + 60 * p.crush, 90, 44], k: 1 }), r.size * (1 - r.sq));
    if (!s.morph) { const f = flyAt(t * 0.8 + 3); fly(g, t, -20 + f.x * 1.35, -214 + f.y - 84 * Math.exp(-f.x * f.x / 9000), 0.9, INK, PAPER, PAPER); }        // it has been round eleven countries with him
    if (p.slip > 0.5) pageHand(g, t, s, r, true); reach(g, t, s, r);
    g.restore();
  }
  /* 1 while something the size of the world is sitting on him. p of the metamorphosis */
  const slam = (p) => (p > 0.232 && p < 0.38 ? (p < 0.242 ? (p - 0.232) / 0.01 : p < 0.3 ? 1 : 1 - (p - 0.3) / 0.08) : 0);
  function hat(g, t, s, r) {
    const { p, lean, size, calm, hat: h } = r, rim = dye(3, PAPER, INK), jig = s.hurt * s.hurt;
    at(g, h.x, h.y, h.a, size, () => {
      K.corks.forEach(([cx, cy, l], i) => { const a = lerp(Math.sin(t * 2.3 + i * 0.9) * 0.1 + r.cork * (0.85 + 0.12 * (i % 3)) + 0.05 * Math.sin(t * 23 + i) * r.l3 * calm, 0.72, lean) - Math.sign(cx) * jig * 1.2 - h.a; at(g, cx, cy, a, 1, () => { line(g, [[0, -4, 5.4], [1, l * 0.5, 5], [0, l, 5.4]], dye(3, PAPER, C.pale)); line(g, [[0, -4, 2.4], [1, l * 0.5, 2.2], [0, l, 2.4]], INK); g.translate(0, l); dipped(g, 5, K.cork, K.corkC, [-12, -2, 12, 24]); }); });      // when he stands still like that, they all hang the same wrong way
      const cr = p.crush, W2 = cr < 0.02 ? undefined : (x, y, o) => { const q = -36 - y; o[0] = x * (1 + 0.12 * cr) + (q > 0 ? Math.sign(x) * Math.abs(Math.sin(q * 0.085)) * 17 * cr : 0); o[1] = q > 0 ? -36 - q * (1 - 0.34 * cr) : y; };          // a hat, folded twice
      const done = wet[3] <= 0 ? 0 : wet[3] >= 1 ? 1 : -1; if (!W2 && done >= 0) K.hats[done].draw(g); else {
      dip(g, K.crown, 3, INK, C.pale, rim, [-124, -190, 126, -28], W2); if (wet[3] > 0.5) shade(g, K.crown, () => K.crownSh.fill(g, INK, W2), W2); else K.crownLn.fill(g, PAPER, W2);
      if (cr > 0.02) for (const q of [44, 80]) line(g, [[-124, -36 - q * (1 - 0.34 * cr), 1], [0, -48 - q * (1 - 0.34 * cr), 4.8], [124, -36 - q * (1 - 0.34 * cr), 1]], rim);
      dip(g, K.band, 3, PAPER, C.hot, INK, [-112, -84, 112, -32]); shade(g, K.band, () => K.bandSh.fill(g, INK)); dip(g, K.brim, 3, INK, C.pale, rim, [-190, -48, 196, 28]); if (wet[3] > 0.5) shade(g, K.brim, () => K.brimSh.fill(g, INK)); else K.brimLn.fill(g, PAPER); }
      at(g, r.yaw * 9, -62 + 6 * cr, 0, 1.06 + 0.95 * cr, () => {
        K.badge.draw(g); const w = cr > 0.1 || s.mood === 'rattled' ? t * 31 : s.mood === 'crossed' ? 2.36 + Math.sin(t * 24) * 0.05 : lerp(t * 0.9 + Math.sin(t * 3.1) * 1.4 + Math.sin(t * 7.3) * 0.3, Math.PI, lean > 0.25 ? 1 : 0), q = lean > 0.25 ? Math.PI + Math.sin(t * 30) * 0.03 : w;
        at(g, 0, 0, q, 1, () => { g.fillStyle = dye(3, INK, C.hot); g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, -19); g.lineTo(6, 0); g.closePath(); g.fill(); g.fillStyle = INK; g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, 19); g.lineTo(6, 0); g.closePath(); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.moveTo(-3, 2); g.lineTo(0, 12.6); g.lineTo(3, 2); g.closePath(); g.fill(); });
      });
    });
  }
  /* His hands, palm to us, wrist at 0,0, thumb on the left; the numbers are those of Figure.hand. The palm and every finger that is stretched have one edge between them, and
     whatever is folded lies on top */
  const ROOT = [[-20, -56], [-6.5, -60.5], [8, -58.5], [20.5, -50]], BONE = [[28, 23], [31, 26], [29, 24], [22, 18]], THICK = [17.6, 18.2, 17.2, 14.8];
  function mitt(g, p, skin) {
    const { fill } = skin, W2 = { w: [0, 0] }, D = ROOT.map((k, i) => { const u = clamp(p.curl[i], -0.1, 1.1), a = p.lean + p.spread * (i - 1.4) * 0.21, t1 = u * 1.38, t2 = t1 + u * 1.72, sn = Math.sin(a), cs = Math.cos(a), l1 = BONE[i][0] * Math.cos(t1), l2 = BONE[i][1] * Math.cos(t2), w = THICK[i] * (1 + 0.12 * u), mx = k[0] + sn * l1, my = k[1] - cs * l1; return { u, a, w, sn, cs, k, m: [mx, my], e: [mx + sn * l2, my - cs * l2] }; }), long = D.filter((f) => f.u < 0.5);
    const limb = (f, deep) => [[f.k[0] - f.sn * deep, f.k[1] + f.cs * deep, f.w * 1.02], [f.m[0] - f.sn * 8, f.m[1] + f.cs * 8, f.w], [f.m[0], f.m[1], f.w * 1.03], [f.e[0], f.e[1], f.w * 0.8]];
    K.palm.black(g, INK); for (const f of long) tube(g, limb(f, 6), INK, { w: [1.8, 5], ink: INK, blunt: 1.25 }); K.palm.inn.fill(g, fill); for (const f of long) tube(g, limb(f, 16), fill, { ...W2, blunt: 1.25 });
    line(g, [[-25, -33, 0.8], [-9, -30, 3.6], [-1, -15, 3.6], [-5, 4, 0.8]], INK);
    for (let i = 0; i < 3; i++) { const a = D[i], b = D[i + 1]; if (a.u >= 0.5 || b.u >= 0.5) continue; const x = (a.k[0] + b.k[0]) / 2 + 0.4, y = (a.k[1] + b.k[1]) / 2 - 3, d = (a.a + b.a) / 2; line(g, [[x + Math.sin(d) * 26, y - Math.cos(d) * 26, 0.8], [x, y, 3.6], [x - Math.sin(d) * 7, y + Math.cos(d) * 7, 0.6]], INK); }       // where two of them part
    const rim = { w: [1.6, 5], shade: 0.9, ink: INK }; for (let i = 3; i >= 0; i--) { const f = D[i]; if (f.u < 0.5) continue; tube(g, [[f.k[0] - f.sn * 9, f.k[1] + f.cs * 9, f.w], [f.m[0], f.m[1], f.w * 1.04]], fill, rim); tube(g, [[f.m[0], f.m[1], f.w * 1.06], [f.e[0], f.e[1], f.w * 0.9]], fill, { ...rim, round: 1 }); }
    const a = p.thumb, b = p.tuck, jx = -19 + Math.sin(a) * 27, jy = -17 - Math.cos(a) * 27, tx = jx + Math.sin(a + b) * 21.6, ty = jy - Math.cos(a + b) * 21.6;
    tube(g, [[-13, -8, 22], [jx, jy, 19.4], [tx, ty, 14.4]], fill, { ...rim, blunt: 1.25 }); dot(g, -12, -6, 10, 9.6, fill);
  }
  /* the same hand from behind (turned over it is his left one). Here a finger that folds goes away from us: what is left to see of it is the piece up to the first joint, and no nail */
  function backhand(g, p, skin) {
    const fill = skin.fill, rim = { w: [1.8, 5], ink: INK }, a = p.thumb, F4 = ROOT.map((k, i) => { const u = clamp(p.curl[i]), q = p.lean + p.spread * (i - 1.4) * 0.21, sn = Math.sin(q), cs = Math.cos(q), l = lerp(BONE[i][0] + BONE[i][1], BONE[i][0] * 0.52, u); return [[k[0] - sn * 12, k[1] + cs * 12, THICK[i]], [k[0] + sn * l * 0.5, k[1] - cs * l * 0.5, THICK[i] * 1.03], [k[0] + sn * l, k[1] - cs * l, THICK[i] * lerp(0.8, 1, u)]]; });
    tube(g, [[-13, -8, 22], [-19 + Math.sin(a) * 27, -17 - Math.cos(a) * 27, 19], [-19 + Math.sin(a) * 27 + Math.sin(a + p.tuck) * 20, -17 - Math.cos(a) * 27 - Math.cos(a + p.tuck) * 20, 14.4]], fill, { ...rim, blunt: 1.25 });
    K.palm.black(g, INK); for (const i of [3, 2, 1, 0]) tube(g, F4[i], fill, { ...rim, blunt: 1.2, shade: 0.7 }); K.palm.inn.fill(g, fill);
    for (let i = 0; i < 3; i++) { const x = (ROOT[i][0] + ROOT[i + 1][0]) / 2, y = (ROOT[i][1] + ROOT[i + 1][1]) / 2; line(g, [[x, y - 9, 3], [x, y, 3.4], [x - 2, y + 9, 0.6]], INK); }       // where two of them part
  }
  /* map, arm, hand, and whatever is in it. With `over` the hand is drawn on top of the page (above) and the arm stays behind it.
     The map and the flag are really in his hand: part of it is behind them, part in front (hold.wrap, hold.shaft) */
  function reach(g, t, s, r, above) {
    const { p, map: m, hand: h, held } = r, skin = wet[6] > 0.5 ? LIT : PALE, sleeve = dye(3, INK, C.accent), c = Math.cos(h.a), d = Math.sin(h.a), has = r.has, Q = 1.1;
    const sheet = () => { if (p.sink < 240) at(g, m.x, m.y, m.a, 0.87 * m.wide, () => (m.side ? dipped(g, 4, K.here, K.hereC, [-110, -84, 110, 86]) : dipped(g, 4, K.map, K.mapC, [-176, -84, 178, 90])), 0.87); };
    const flag = !has && (p.flag > 0.04 || (s.mood === 'smug' && s.moodT > 0.18)) && !(p.stuck > 0.5 && K.pose.since >= 0.64), [ex, ey] = p.elbow;       // he brings the pole up from under the desk, and then it opens
    /* where the pole runs, and the fist on it. In the page it is lower, and there is the whole pole below it */
    const fa = lerp(h.a + 0.1, -0.18, p.pole), fx = h.x + 4 * c + 22 * d, fy = h.y + 4 * d - 22 * c, fs = lerp(-28, 0, p.pole), px = fx - Math.sin(fa) * fs, py = fy + Math.cos(fa) * fs;
    const X = has ? h.x : px, Y = has ? h.y : py, a = has ? h.a : fa, sd = has ? -Q : Q, ca = Math.cos(a), sa = Math.sin(a), out = (x, y, w) => [X + sd * x * ca - Q * y * sa, Y + sd * x * sa + Q * y * ca, w];       // from the space of the hand to the room
    /* the wrist goes to where the elbow is, as far as a wrist can turn */
    const l = 66 / Math.hypot(ex - X, ey - Y), u = (ex - X) * l, v = (ey - Y) * l, wr = [(u * ca + v * sa) * Math.sign(sd), v * ca - u * sa]; if (flag && wr[0] < 30) { wr[0] = 30; wr[1] = 60; }
    const q = has || flag ? out(wr[0], wr[1], 37) : [h.x - d * 26, h.y + c * 26, 44], [wx, wy] = q, mx = lerp(ex, wx, 0.5) + 10, my = lerp(ey, wy, 0.5) + (has ? 8 : 0);
    const arm = () => {
      // from the shoulder to the elbow. A short phone shows more of the room, and there the sleeve hung in the air
      const sy = 14 + p.shoulders + p.sink; if (!has && Stage.view.r > 205) tube(g, [[118, sy, 78], [lerp(118, ex, 0.55), lerp(sy, ey, 0.42) + 16, 80], [ex + 8, ey + 14, 76]], sleeve, { w: [2, 3.6], ink: dye(3, PAPER, INK), round: 1, inside: wet[3] > 0.5 ? (q, u, n) => F.combed(q, u, n, 0.06, INK, 7) : null });
      const limb = [[lerp(ex, mx, 0.4), lerp(ey, my, 0.4), 62], [mx, my, 56], q]; if (has) limb.push(out(lerp(wr[0], -4, 0.55), lerp(wr[1], 8, 0.6), 42), out(-3, -2, 68)); else if (flag) limb.push(out(lerp(wr[0], 20, 0.55), lerp(wr[1], 8, 0.6), 42), out(20, 1, 63));       // the arm and what of the hand is behind the thing are one piece, without a seam
      tube(g, limb, skin.fill, { w: [1.8, 5.8], inside: has || flag ? fade : (q, u, n) => F.combed(q, u, n, 0.16, INK, 4) });
      // (it begins inside the sleeve and flat: with a round end there, a piece of it looked out behind the elbow as soon as the arm was short)
      const cuff = has ? 0.6 : 0.34; tube(g, [[ex + 10, ey + 16, 82], [lerp(ex, wx, cuff) + 8, lerp(ey, wy, cuff), 72]], sleeve, { w: [2, 3.6], ink: dye(3, PAPER, INK), blunt: Stage.view.r > 205 ? 0.8 : 0.2, inside: wet[3] > 0.5 ? (q, u, n) => F.combed(q, u, n, 0.06, INK, 7) : null });
      if (!has && Stage.view.r > 205 && wet[3] < 0.5) dot(g, ex + 9, ey + 15, 34, 34, sleeve);       // both sleeves are one: no seam at the elbow
    };
    if (has) {
      if (above) return; arm(); sheet();
      at(g, X, Y, a, -Q, () => {                                // four fingers that came round the edge. They drum on it, and when he is afraid they dig in
        const tap = (i) => { const k = ((t * Math.max(1, p.drum) + 0.9) % 2.7) * 3.8 - (3 - i) * 0.4; return p.drum > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; }, tight = Math.max(r.l3, p.grip * 0.7);
        for (let i = 3; i >= 0; i--) { const [y, n, w] = ROUND[i], u = tap(i) * 6; F.hold.digit(g, [[-14, y + 2, w * 0.96], [2, y - u * 0.4, w * 1.08], [n - 4 * tight, y + 1 - u, w * 0.92]], skin, { w: [1.8, 5], root: 14 }); }
      }, Q);
      return;
    }
    if (!above) { if (p.front > 0.5) sheet(); arm(); if (p.over >= 0.5) { if (p.front <= 0.5) sheet(); return; } }
    if (flag) {
      if (p.stuck > 0.5) hole(g);
      at(g, 0, 0, 0, 1, () => { g.translate(X, Y); g.rotate(a); g.save(); g.translate(0, -fs); banner(g, t, clamp(p.flag), r.limp, 5.4, dye(4, PAPER, C.pale), INK, 1, 1, dye(4, PAPER, C.pale), lerp(34, 66, p.pole)); g.restore(); g.scale(Q, Q); F.hold.shaft(g, skin, { r: 4, wrist: wr, part: 'front' }); });
    } else at(g, h.x, h.y, h.a, 1, () => { if (p.back > 0.5) { g.scale(-1, 1); backhand(g, p.fingers, skin); } else mitt(g, p.fingers, skin); tube(g, [[0, 34, 36], [0, 14, 43], [0, 4, 49], [0, -4, 46]], skin.fill, { w: [0, 0] }); });       // hand and arm are one piece
    if (!above && p.front <= 0.5) sheet();
  }
  /* the dark side of an arm that ends in a hand: it is widest at the sleeve and runs out to a point where the hand begins. An arm that lies along the light has none */
  function fade(g, s, N, ink = INK) {
    const n = Math.round(s.length * 0.72); let k = 0; for (let i = 0; i < n; i++) k += N[i][0] + N[i][1]; k = clamp(k / n * 1.4, -1, 1); const d = Math.sign(k), P = (i, v) => g.lineTo(s[i][0] + N[i][0] * s[i][2] * v * d, s[i][1] + N[i][1] * s[i][2] * v * d);
    g.fillStyle = ink; g.beginPath(); for (let i = 0; i < n; i++) P(i, 0.52 - 0.34 * d * k * (1 - smooth(0.1, 1, i / (n - 1)))); for (let i = n - 1; i >= 0; i--) P(i, 0.7); g.closePath(); g.fill();
  }
  const ROUND = [[-23, 31, 16.6], [-7, 35, 17], [9, 33, 16], [23.6, 26, 13.6]];       // the fingers round the edge of the map: how high, how far over it, how thick
  /* where the flag went into the page */
  const hole = (g) => at(g, 136, 7 - rise(), -0.18, 1, () => dot(g, 3, 1, 17, 5, INK));
  /* the flag, once it has a country */
  function planted(g, t, r) { const u = K.pose.since - 0.64; if (r.p.stuck < 0.5 || u < 0) return; const b = Math.exp(-u * 5) * Math.sin(u * 30) * 0.22; at(g, 136, 7 - rise(), -0.18 + b, 1, () => { dot(g, 3, 1, 17, 5, INK); g.translate(0, -66); banner(g, t, 1, 0, 5.4, dye(4, PAPER, C.pale), INK, 1, 1, dye(4, PAPER, C.pale)); }); }
  /* a hand that has hold of the page, the thumb behind the paper. x, y is on the page's edge. Every finger comes out of the back of the hand without a seam, and what it throws on the paper has the shape of the finger.
     tap(i) 0..1 raises finger i (0 is the little one), lift 0..1 lets go and leaves, press 0..1 digs in, arm() what comes before the wrist, over() what hides the seam to it */
  const GRIP = [[-94, -18, -108, 12, -108, 42, -101, 62, 32], [-55, -28, -63, 8, -63, 50, -57, 77, 36], [-10, -30, -13, 7, -12, 54, -6, 85, 37], [34, -22, 39, 11, 39, 48, 33, 71, 34]], EDGE = 17;
  function grip(g, x, y, skin, o) {
    if (o.lift > 0.985) return; const up = smooth(0, 1, o.lift), c = { w: [2.6, 7.4], shade: 0.8, ink: INK, step: 8 }, on = 1 - o.lift * 3, half = (y0, h, fn) => { if (on <= 0.1) return fn(); g.save(); g.beginPath(); g.rect(-300, y0, 600, h); g.clip(); fn(); g.restore(); };
    const v = Stage.view, here = { x: x - up * (v.side ? Math.max(190, x - v.l + 110) : 190), y: y - up * 250 - Math.sin(up * Math.PI) * 26, rot: -0.5 * up, s: 0.63 };          // across the window begins further away
    at(g, here.x, here.y, here.rot, here.s, () => {
      const D = GRIP.map((f, i) => { const d = Math.max(o.tap(i), clamp(o.lift * 2.4 - (3 - i) * 0.16)), b = Math.sin(clamp(d) * Math.PI / 2), z = (i - 1.5) * b; return { d, q: [[f[0], f[1], f[8] * 0.98], [f[2], f[3] - 8 * b, f[8] * 1.07], [f[4] + z * 3, f[5] - 24 * b - o.press * 2, f[8] * 0.96], [f[6] + z * 8, f[7] - 38 * b + o.press * 4, f[8] * 0.74]] }; });
      if (on > 0.1) half(EDGE, 200, () => { for (const { d, q } of D) tube(g, q.map(([a, b, w]) => [a + (12 + d * 12) * on, b + (4 + d * 9) * on, w]), INK, { w: [0, 0], blunt: 1.2, step: 14 }); });
      sill(g, o.arm, here); K.back.draw(g, skin.fill, INK); o.over();
      for (const { q } of D) tube(g, q, skin.fill, { ...c, blunt: 1.2, root: 64 }); for (let i = 0; i < 3; i++) { const a = D[i].q[1], b = D[i + 1].q[1], X = (a[0] + a[2] / 2 + b[0] - b[2] / 2) / 2; line(g, [[X + 4, -34 + i * 2, 0.8], [X, -4, 6], [X - 1, 22, 7], [X - 3, 48, 1]], INK); }
    });
  }
  /* the hand on the page. It loses its grip a finger at a time, and once there is nothing of it left on the paper it goes down behind it */
  function pageHand(g, t, s, r, behind) {
    const p = r.p, skin = wet[6] > 0.5 ? LIT : PALE, sl = clamp(p.slip), down = behind ? smooth(0.5, 1, sl) * 190 : 0; if (behind && down > 170) return;
    const side = Stage.view.side, q = corner((side ? 92 : 112) + 6 * r.l3, side ? -20 : -8), tap = (i) => { const k = ((t * Math.max(1, p.drum)) % 2.1) * 3.8 - (3 - i) * 0.4; return sl > 0 ? 0.5 * smooth(i * 0.1, i * 0.1 + 0.14, sl) : p.drum > 0.5 && r.l3 < 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    grip(g, q.x - 12 * smooth(0, 0.5, sl), q.y - 50 * smooth(0.12, 0.5, sl) + down, skin, { tap, lift: s.lift, press: Math.max(p.grip, r.l3) * (1 - sl) + s.hurt,
      arm: () => { tube(g, [[-380, 0, 126], [-240, -14, 108], [-150, -20, 86]], skin.fill, { w: [2.4, 8], shade: 1.2, inside: (c, u, n) => F.combed(c, u, n, 0.2, INK, 9) }); tube(g, [[side ? -900 : -400, side ? 30 : -10, 160], [-300, -16, 146]], dye(3, INK, C.accent), { w: [3, 5], ink: dye(3, PAPER, INK), blunt: 0.2, inside: wet[3] > 0.5 ? (c, u, n) => F.combed(c, u, n, 0.02, INK, 5) : null }); },      // across, the last blow shows more of his sleeve than his window does
      over: () => tube(g, [[-236, -15, 100], [-176, -18, 90], [-148, -20, 86], [-128, -24, 60]], skin.fill, { w: [0, 0], step: 12 }) });
  }
  function studentHand(g, t, s) {
    const r = rig(s, t); g.save(); if (r.p.slip <= 0.5) pageHand(g, t, s, r, false); if (r.p.over >= 0.5) reach(g, t, s, r, true); planted(g, t, r); g.restore();
  }

  /* ================================================================ EDGE
     Night, at the edge of the world. From the back to the front:
       the sky        stars, the dust between them, and low on the left what is left of the day. There is no other light, so everything in here is lit from the left: mountains, globe, arms, face
       the land       mountains, combed out of the black, a sea, and then there is no more sea. Somebody has put a lighthouse there, and it has never helped anybody. All of it leans when he does
       a ship         on its way to find out
     In round two he does not hold any of it any more, and what nobody holds goes down. The land has broken off on the left, under it everything is red hot, the stars run, and the pieces slide past behind him into the dark */
  const DIM = { night: '#10262f', deep: '#0b4359', hot: '#7e3216', ember: '#3d1a12', accent: '#2b5a33', pale: '#ab966f' };       // the same colors where the light does not get to
  /* a mountain, foot at x, y: black, and only the side that looks to the left is lit. From the ridge the gullies run down into the light, as somebody would cut them into wood */
  function peak(g, x, y, w, h, lit, sd, o = {}) {
    const Z = BT.Ink.rnd(sd), P = (a, b) => `${(x + a * w).toFixed(1)},${(y - b * h).toFixed(1)}`, T = (q) => q.map(([a, b]) => P(a, b) + '!').join(' '), L = [[-1.08, 0], [-0.9, 0.17], [-0.82, 0.16], [-0.6, 0.4], [-0.53, 0.38], [-0.3, 0.7], [-0.22, 0.68], [-0.06, 0.95]].map(([a, b]) => [a + 0.05 * (Z() - 0.5), b + 0.04 * (Z() - 0.5)]), R = [[0, 1], [0.08, 0.8], [0.01, 0.66], [0.13, 0.45], [0.05, 0.3], [0.2, 0.12], [0.16, 0]];
    blot(T([...L, [0, 1], [0.13, 0.84], [0.2, 0.85], [0.44, 0.5], [0.52, 0.51], [0.8, 0.18], [1.05, 0]]), { rough: 1, step: 6 }).fill(g, C.ink); const face = blot(T([...L, ...R]), { rough: 0.8, step: 6 }); face.fill(g, o.rim || lit); g.save(); face.clip(g); if (o.rim) { g.save(); g.translate(2 + w * 0.035, 1 + h * 0.02); face.fill(g, lit); g.restore(); }
    if (o.low) { blot(T([[-1.2, 0.3], [-0.86, 0.36], [-0.7, 0.22], [-0.5, 0.4], [-0.34, 0.24], [-0.18, 0.38], [0, 0.22], [0.3, 0.34], [0.3, -0.1], [-1.2, -0.1]]), { rough: 1.4 }).fill(g, o.low); }
    if (o.snow) blot(T([[-0.5, 0.62], [-0.33, 0.56], [-0.27, 0.68], [-0.17, 0.5], [-0.09, 0.66], [-0.02, 0.58], [0.12, 0.74], [0.3, 1.1], [-0.4, 1.1]]), { rough: 1 }).fill(g, o.snow);
    for (let k = 0; k < 7; k++) { const b = 0.93 - k * 0.13, a = [0.02, 0.06, 0.03, 0.1, 0.07, 0.14, 0.17][k], l = 0.16 + 0.1 * k * (0.6 + 0.5 * Z()); brush(`${P(a + 0.04, b)},${h * 0.055} ${P(a - l * 0.45, b - l * 0.34)},${h * (0.05 + 0.02 * Z())} ${P(a - l, b - l * 0.95)},.5`, { rough: 1 }).fill(g, C.ink); }
    for (const [a, b] of [[-0.34, 0.6], [-0.58, 0.34], [-0.82, 0.12]]) brush(`${P(a, b)},1 ${P(a + 0.04, b * 0.7)},${h * 0.045} ${P(a - 0.07, b * 0.2)},1`, { rough: 1 }).fill(g, C.ink); g.restore();
  }
  const dab = (g, x0, y0, x1, y1, w, c, o) => brush(`${x0},${y0},.4 ${(x0 + x1) / 2},${(y0 + y1) / 2},${w} ${x1},${y1},.4`, o || { rough: 0.5 }).fill(g, c);
  function paintSky(g, v) {
    seed(113000); g.fillStyle = C.ink; g.fillRect(-500, -520, 1000, v.b + 560); const Z = BT.Ink.rnd(31), arc = (r, a0, a1, w, c) => { const q = (a) => `${(Math.cos(a) * r).toFixed(1)},${(-538 + Math.sin(a) * r).toFixed(1)}`; brush(`${q(a0)},.4 ${q(lerp(a0, a1, 0.3))},${w} ${q(lerp(a0, a1, 0.7))},${w * 0.8} ${q(a1)},.4`, { rough: 0.7, step: 7 }).fill(g, c); };
    // the night goes round the world in strokes, the way one cuts it into wood. Close to the globe there is a little air left, and that is blue
    for (let r = 388, n = 0; r < 660; r += 10 + n * 0.28, n++) for (let a = -0.1 + 0.2 * Z(); a < Math.PI + 0.1; ) { const l = (34 + 120 * Z()) / r, y = -538 + Math.sin(a + l / 2) * r; if (y > -470 && y < -150 && Z() < 0.94 - n * 0.022) arc(r + 3 * Z(), a, a + l, (n < 5 ? 5.4 : 4.4) * (0.6 + 0.6 * Z()), n < 3 ? DIM.deep : DIM.night); a += l + (8 + 26 * Z()) / r; }
    for (let i = 0; i < 120; i++) { const r = 0.9 + 1.9 * Math.pow(Z(), 4); dot(g, -480 + 960 * Z(), -430 + 260 * Z(), r, r, i % 3 ? DIM.pale : C.pale); }
    for (const [x, y, r] of [[-356, -322, 9], [-236, -306, 6.4], [300, -322, 9], [262, -270, 5.4], [-120, -250, 6], [120, -300, 7], [382, -300, 6]]) { dot(g, x, y, r * 0.9, r * 0.9, C.ink); blot(F.star(4, r * 0.2, r, 7 + r), { rough: 0.2 }).fill(g, C.pale); }
    // what is left of the day
    for (const q of ['-500,-214,58 -390,-224,64 -270,-206,40 -120,-186,8', '-500,-262,9 -400,-268,15 -290,-254,2', '-290,-236,2 -200,-236,10 -110,-222,1']) brush(q, { rough: 3, dry: 0.2, step: 6 }).fill(g, DIM.ember); for (const q of ['-500,-216,34 -400,-226,42 -290,-210,24 -170,-192,2', '-500,-250,4 -430,-254,7 -340,-246,1']) brush(q, { rough: 2, dry: 0.2, step: 6 }).fill(g, DIM.hot);
    for (const q of ['-500,-218,20 -410,-228,26 -310,-214,13 -210,-200,1', '-500,-240,4 -400,-244,7 -300,-236,1']) brush(q, { rough: 1.6, dry: 0.16, step: 5 }).fill(g, C.hot); brush('-500,-221,8 -420,-229,12 -330,-217,1', { rough: 1.2, dry: 0.16, step: 5 }).fill(g, C.pale);
  }
  /* mountains, sea, and where it stops: the brink is at BRINK, and it pours */
  const BRINK = 300, SEA = -232;
  function paintLand(g) {
    seed(113100); for (const [x, w, h, k] of [[-470, 70, 54, 3], [-208, 76, 118, 9], [-150, 70, 74, 11], [-76, 70, 86, 13], [0, 64, 54, 15], [62, 50, 36, 17]]) peak(g, x, -176, w, h, DIM.night, k);
    peak(g, -410, -142, 74, 62, DIM.deep, 23, { low: DIM.night, rim: C.hot }); peak(g, -286, -140, 108, 186, C.deep, 25, { low: DIM.deep, rim: C.hot, snow: C.pale }); peak(g, -140, -140, 110, 104, DIM.deep, 27, { low: DIM.night, rim: DIM.hot }); peak(g, 0, -140, 96, 70, DIM.deep, 29, { low: DIM.night });
    seed(113160); blot('-500,-60! -500,-166! -452,-158 -420,-176 -380,-150! -330,-162 -290,-142! -240,-156 -190,-140! -130,-154 -70,-138! 0,-148 60,-140! 90,-60!', { rough: 1.6 }).fill(g, C.ink); for (const x of [-474, -462, -446, -404, -392, -376, -352, -250, -238, -222, -206]) { const h = 16 + 12 * Math.abs(hash(x)); blot(`${x - 6},-148! ${x - 3},${-150 - h * 0.6}! ${x},${-154 - h}! ${x + 4},${-150 - h * 0.5}! ${x + 7},-148!`, { rough: 1 }).fill(g, C.ink); }      // and a wood before them
    // the sea. It is not level, and it is not deep either: one sees how thick it is where it stops
    const top = `10,${SEA + 40}! 80,${SEA + 26} 150,${SEA + 9} 210,${SEA}! ${BRINK - 8},${SEA}! ${BRINK + 6},${SEA + 8}`;
    blot(`${top} ${BRINK + 4},-60! 0,-60!`, { rough: 1.2 }).fill(g, C.ink); blot(`${top} ${BRINK + 2},${SEA + 44}! 210,${SEA + 60} 110,${SEA + 74} 10,${SEA + 84}!`, { rough: 1.6 }).fill(g, DIM.deep);
    for (const [x0, x1, y, w, c] of [[206, 262, 8, 4, C.deep], [236, 298, 15, 5, C.deep], [150, 224, 19, 5, C.deep], [224, 276, 25, 5, C.ink], [254, 300, 32, 5, C.deep], [90, 190, 34, 6, C.ink], [180, 246, 39, 5, C.deep], [216, 296, 47, 7, C.ink], [40, 130, 54, 6, C.deep], [150, 220, 56, 6, C.ink]]) dab(g, x0, SEA + y, x1, SEA + y + 1, w, c, { rough: 1, dry: 0.2 });
    brush(`196,${SEA + 1},1 250,${SEA},2.6 ${BRINK - 6},${SEA + 1},3.4`, { rough: 0.5 }).fill(g, C.pale); feather(`60,${SEA + 82} 180,${SEA + 70} ${BRINK},${SEA + 54}`, { n: 22, len: [10, 30], w: 11, dir: -1.3, flat: 1 }).fill(g, C.ink);
    // the last rock, and on it the lighthouse
    seed(113240); at(g, 366, -206, 0, 1.24, () => {
      blot('-30,150! -28,50 -34,22! -24,10 -18,-12! -4,-16 18,-14! 32,4 28,30! 44,50 40,150!', { rough: 1.4 }).fill(g, C.ink); const rock = blot('-28,140! -23,50 -30,22! -20,10 -14,-9! 0,-13 4,8! -6,34 2,70! -10,140!', { rough: 1.1 }); rock.fill(g, DIM.deep); g.save(); rock.clip(g); feather('6,-12 4,10 -5,34 2,70 -10,140', { n: 15, len: [6, 20], w: 7, dir: 2.7, flat: 1 }).fill(g, C.ink); g.restore();
      form('-14,-12! -9,-62! 11,-62! 17,-12!', { w: [1.6, 3.6] }).draw(g, C.pale, C.ink); blot('-12,-38! 14,-38! 15.5,-25! -13.2,-25!', { rough: 0.5 }).fill(g, C.hot); blot('3,-62! 12,-62! 18,-11! 4,-11!', { rough: 0.7 }).fill(g, C.ink); feather('4,-60 5,-14', { n: 7, len: [3, 8], w: 5, dir: Math.PI, flat: 1 }).fill(g, C.ink);
      blot('-16,-61! 18,-61! 15,-66! -13,-66!', { rough: 0.4 }).fill(g, C.ink); blot('-12,-77! 1,-88 14,-77!', { rough: 0.4 }).fill(g, C.ink); g.fillStyle = C.ink; g.fillRect(-10, -79, 22, 15); g.fillStyle = C.pale; g.fillRect(-7, -76, 15, 9); brush('1,-86,2.4 1,-98,1', { rough: 0.2 }).fill(g, C.ink);
    });
  }
  const LAMP = [367.5, -295.5];
  /* what comes over the brink, three pictures of it: every streak has gone on by a third */
  function paintFall(g, u) {
    seed(113300); blot(`${BRINK - 14},${SEA}! ${BRINK + 4},${SEA + 3} ${BRINK + 18},${SEA + 30} ${BRINK + 22},-60! ${BRINK - 10},-60!`, { rough: 1 }).fill(g, DIM.deep); g.save(); g.beginPath(); g.rect(BRINK - 20, SEA - 6, 60, 170); g.clip();
    for (let i = 0; i < 9; i++) { const x = BRINK - 9 + i * 3.6, bow = 8 * smooth(0, 1, (x - BRINK + 9) / 30); for (let k = -1; k < 4; k++) { const y = SEA + (k + u + ((i * 0.37) % 1)) * 56, c = i % 3 === 0 ? C.pale : i % 3 === 1 ? C.deep : C.ink; brush(`${x + bow * 0.5},${y},.5 ${x + bow},${y + 16},2.8 ${x + bow},${y + 34},.5`, { rough: 0.3 }).fill(g, c); } }
    g.restore(); brush(`${BRINK - 16},${SEA},2 ${BRINK + 2},${SEA + 2},5 ${BRINK + 16},${SEA + 26},1`, { rough: 0.8 }).fill(g, C.pale); feather(`${BRINK - 12},-62 ${BRINK + 24},-62`, { n: 9, len: [20, 60], w: 8, dir: -1.5, flat: 1 }).fill(g, C.ink);
  }
  /* nobody holds it any more. What is still there hangs on the left, and under it one sees what the whole thing was full of */
  const SLIDE = 0.34;       // which way is down now
  function paintRuin(g, v) {
    seed(113600); g.fillStyle = C.ink; g.fillRect(-500, -520, 1000, v.b + 560); const Z = BT.Ink.rnd(77), sx = Math.cos(SLIDE), sy = Math.sin(SLIDE);
    for (let i = 0; i < 210; i++) { const x = -560 + 1040 * Z(), y = -600 + 520 * Z(), l = 50 + 190 * Z(), far = clamp((x + 200) / 600); dab(g, x, y, x + sx * l, y + sy * l + 14 * far, 3 + 7 * Z() * (1 - far * 0.5), i % 5 === 0 && x < 60 ? DIM.hot : DIM.ember, { rough: 0.9, step: 8 }); }       // the whole night runs one way, and so do the stars
    for (let i = 0; i < 46; i++) { const x = -480 + 980 * Z(), y = -440 + 330 * Z(), l = 16 + 70 * Z() * Z(), w = 1.4 + 2 * Z(); brush(`${x},${y},.4 ${x + sx * l * 0.7},${y + sy * l * 0.66},${w} ${x + sx * l},${y + sy * l},${w * 0.9}`, { rough: 0.2 }).fill(g, i % 3 ? DIM.pale : C.pale); dot(g, x + sx * l, y + sy * l, w * 0.9, w * 0.9, i % 3 ? DIM.pale : C.pale); }
    // it glows from under the break
    for (const [c, list] of [[C.ink, ['-520,-214,110 -380,-200,104 -240,-176,60 -120,-140,10']], [DIM.hot, ['-500,-226,66 -380,-208,74 -260,-182,44 -140,-150,8', '-500,-170,50 -300,-150,60 -60,-130,10']], [C.hot, ['-500,-214,40 -390,-198,50 -290,-178,28 -190,-160,3', '-500,-164,22 -340,-150,30 -180,-136,4']], [C.pale, ['-500,-206,14 -420,-196,20 -330,-182,9 -250,-170,1']]]) for (const q of list) brush(q, { rough: 3, dry: 0.24, step: 6 }).fill(g, c);
    const slab = '-520,-326! -470,-334 -440,-322! -404,-338 -372,-320! -330,-322 -300,-302! -262,-296 -232,-272! -208,-266 -218,-250! -250,-256 -260,-226! -290,-248 -310,-206! -344,-238 -364,-194! -392,-230 -424,-196! -452,-226 -474,-190! -520,-214!';
    const f = blot(slab, { rough: 1.6 }); f.fill(g, C.ink); g.save(); f.clip(g); for (const q of ['-520,-286,3 -430,-294,7 -330,-278,6 -236,-258,2', '-520,-258,4 -440,-262,9 -360,-250,7 -290,-240,1', '-520,-232,3 -450,-236,7 -400,-228,2']) brush(q, { rough: 1.6, dry: 0.2 }).fill(g, DIM.hot); g.restore();
    for (const q of ['-260,-226,1 -284,-246,4 -310,-206,6 -342,-236,4 -364,-194,1', '-364,-194,1 -392,-230,5 -424,-196,7 -452,-226,4 -474,-190,1', '-218,-250,1 -246,-256,5 -260,-226,1']) brush(q, { rough: 1, step: 3 }).fill(g, C.pale);      // the lower edge has caught it
    peak(g, -462, -312, 62, 78, DIM.hot, 43, { rim: C.hot }); peak(g, -380, -304, 50, 58, DIM.hot, 47, { rim: C.hot }); peak(g, -312, -290, 38, 44, DIM.hot, 49, { rim: C.hot });
    blot('-520,-150! -400,-128 -300,-140! -180,-110 -60,-118! 60,-96 200,-110! 340,-90 520,-96! 520,20! -520,20!', { rough: 2 }).fill(g, C.ink);
  }
  /* the pieces. Every one of them on a root of its own, and the break still glows. 0,0 is the middle of its floor */
  const root = (g, w, h, sd) => { const q = `${-w},0! ${-w * 0.74},${h * 0.46}! ${-w * 0.6},${h * 0.3}! ${-w * 0.36},${h * 0.86}! ${-w * 0.22},${h * 0.5}! ${-w * 0.02},${h * 1.16}! ${w * 0.14},${h * 0.56}! ${w * 0.34},${h * 0.8}! ${w * 0.48},${h * 0.34}! ${w * 0.72},${h * 0.5}! ${w},0!`, f = form(q, { w: [1.4, 4.4], shade: 2.4, rough: 1.2, seed: sd }); f.out.fill(g, C.hot); f.inn.fill(g, C.ink); brush(`${-w * 0.8},${h * 0.2},.8 ${-w * 0.2},${h * 0.3},3.4 ${w * 0.5},${h * 0.18},.8`, { rough: 1, seed: sd + 1 }).fill(g, DIM.hot); };
  const PIECES = [
    (g) => { peak(g, 0, 4, 60, 92, C.hot, 61, { snow: C.pale, low: DIM.hot }); root(g, 62, 46, 113710); },
    (g) => {      // the school. It had a flat roof
      root(g, 58, 40, 113720); form('-40,2! -40,-34! 40,-34! 40,2!', { w: [2, 5] }).draw(g, C.hot, C.ink); form('-50,-34! 0,-62! 50,-34!', { w: [2, 5] }).draw(g, DIM.hot, C.ink); blot('8,-34! 42,-34! 42,2! 14,2!', { rough: 1 }).fill(g, C.ink); g.fillStyle = C.pale; for (const x of [-32, -14, 18]) g.fillRect(x, -26, 10, 11); g.fillStyle = C.ink; g.fillRect(-6, -14, 11, 16); brush('0,-60,3 0,-92,2', { rough: 0.3 }).fill(g, C.pale); form('1,-92! 24,-85! 1,-76!', { w: [1, 2] }).draw(g, C.accent, C.ink);
    },
    (g) => { root(g, 46, 52, 113730); form('-17,2! -11,-58! 13,-58! 19,2!', { w: [2, 4] }).draw(g, C.pale, C.ink); blot('-13.5,-28! 15.5,-28! 17,-12! -15,-12!').fill(g, C.hot); blot('5,-58! 14,-58! 20,2! 6,2!', { rough: 0.8 }).fill(g, C.ink); blot('-18,-57! 20,-57! 16,-64! -14,-64!').fill(g, C.ink); g.fillStyle = C.hot; g.fillRect(-8, -76, 17, 12); blot('-14,-75! 1,-88 15,-75!').fill(g, C.ink); },
    (g) => {      // a piece of the sea, and it runs out on both sides
      blot('-66,-10! 66,-12! 70,2 62,10! 60,60! 48,20! 40,48! 30,14! -30,16! -40,58! -50,20! -58,44! -62,8! -70,0', { rough: 1.2 }).fill(g, C.ink); blot('-62,-7! 62,-9! 65,1 58,6! 57,46! 50,8! -46,10! -52,40! -57,6! -65,0', { rough: 0.8 }).fill(g, C.deep); for (const q of ['-52,-3,.6 -30,-5,3 -10,-3,.6', '8,-4,.6 28,-2,3.4 50,-5,.6', '-26,4,.6 0,2,3 24,5,.6']) brush(q).fill(g, C.pale); feather('-60,12 0,14 60,10', { n: 14, len: [4, 12], w: 7, dir: -1.5, flat: 1 }).fill(g, C.ink); at(g, 2, -14, -0.12, 0.72, () => ship(g));
    },
  ];
  function ship(g) { seed(113500); form('-34,2! 34,0! 24,20 -22,20!', { w: [2, 5] }).draw(g, C.hot, C.ink); brush('0,0,4 1,-30,4 0,-62,3', { rough: 0.3 }).fill(g, C.ink); form('3,-56! 30,-46 34,-22 28,-8! 4,-10!', { w: [2, 4] }).draw(g, C.pale, C.ink); form('-3,-50! -24,-38 -28,-14! -4,-10!', { w: [2, 4] }).draw(g, C.pale, C.ink); blot('18,-50! 32,-44 34,-22 28,-8! 18,-9! 24,-30').fill(g, C.ink); form('0,-62! 18,-58! 0,-52!', { w: [1, 2] }).draw(g, C.accent, C.ink); }
  function buildEdge() {
    seed(113600); W = { turned: -9, was: null, sprites: [], late: [] }; L.chart = Stage.layer((g, v) => paintSky(g, v), 0.5); L.flood = Stage.layer((g, v) => paintRuin(g, v), 0.5);
    const bake = (draw, box, late) => { const q = F.sprite(draw, box, { still: true }); W.sprites.push(q); if (late) W.late.push(q); return q; };
    W.land = bake(paintLand, [-490, -334, 440, -62]); W.fall = [0, 1, 2].map((i) => bake((g) => paintFall(g, i / 3), [BRINK - 24, SEA - 8, BRINK + 44, -60]));
    W.ship = bake(ship, [-42, -70, 42, 28]);
    W.piece = PIECES.map((draw, i) => bake((g) => { seed(113700 + i * 40); draw(g); }, [-72, -98, 72, 66], true)); W.crumb = bake((g) => { seed(113480); form('-10,-6! 2,-11! 12,-3! 6,9! -7,8!', { w: [1.8, 4] }).draw(g, C.accent, C.ink); blot('2,-11! 12,-3! 6,9! 1,1!').fill(g, C.ink); }, [-16, -16, 18, 16]);
  }
  /* how much the world leans: he does this to the horizon too */
  const leaning = (t, s) => (s.calm ? 0.25 : 1) * (Math.sin(t * 0.52) * 0.035 + Math.sin(t * 0.21 + 1) * 0.02);
  /* The land is as wide as the glass: on a narrow phone the mountains stand closer together, or nobody would ever see where it stops */
  const narrow = () => clamp(Stage.view.r / 385, 0.6, 1.04);
  function night(g, t, a) {
    lay(g, L.chart); const calm = Stage.calm, n = narrow();
    g.fillStyle = C.pale; g.beginPath(); for (let i = 0; i < 5; i++) { const k = Math.sin(t * (1.3 + i * 0.37) + i * 2.1); if (k < 0.2) continue; const [x, y] = [[-300, -338], [-186, -330], [226, -330], [318, -296], [380, -344]][i], r = 7.5 * k; for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, q = j % 2 ? 1.5 : r; g[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); } g.fill();
    { const u = (t + 2) % 9.4; if (u < 0.5 && !calm) { const q = u / 0.5, x = lerp(-380, -250, q), y = lerp(-340, -290, q); line(g, [[x - 60 * (1 - q), y - 23 * (1 - q), 0.3], [x, y, 3 * (1 - q * q)]], C.pale, 2.4); } }
    at(g, 0, -40, a * 1.5, 1, () => {
      g.translate(0, 40); g.scale(n, 1); const turn = t * 0.9, c = Math.cos(turn), far = 210 * c, w = 15 + 13 * (1 - Math.abs(c)); g.fillStyle = DIM.night; g.beginPath(); g.moveTo(LAMP[0], LAMP[1]); g.lineTo(LAMP[0] + far, LAMP[1] - w - 20 * (1 - Math.abs(c))); g.lineTo(LAMP[0] + far, LAMP[1] + w); g.closePath(); g.fill();        // its light goes round and round, and finds nothing
      W.land.draw(g); W.fall[calm ? 0 : Math.floor(t * 9) % 3].draw(g); if (Math.sin(turn) > 0.6) dot(g, LAMP[0], LAMP[1], 4 + 9 * Math.sin(turn), 4 + 9 * Math.sin(turn), C.pale);
      // the ship. It had the wind behind it the whole way
      const q = ((t + 9) * 0.042) % 1, x = q < 0.8 ? lerp(120, BRINK + 2, q / 0.8) : BRINK + 2 + 26 * ((q - 0.8) / 0.2), fall = smooth(0.78, 1, q), dy = fall * fall * 170; if (x > 150) { g.save(); at(g, x, SEA + 4 + Math.sin(t * 1.7) * 2 + dy, Math.sin(t * 1.3) * 0.08 + Math.min(1, fall * 1.9) * 1.3, 0.72 / n, () => W.ship.draw(g), 0.72); g.restore(); }
    });
  }
  function ruin(g, t, a) {
    lay(g, L.flood); const calm = Stage.calm, top = Math.max(Stage.view.t, -400) + 30, n = narrow(), T = 21, sl = calm ? 0.25 : 1;
    /* one piece after the other lets go on the left, goes past behind him, and gets small */
    for (let i = 0; i < 5; i++) { const u = (((t * sl) / T + i / 5 + 0.16) % 1), x = lerp(-250, 470, u) * n, y = top + 190 * u * u + 74 * u + 16, k = lerp(1.2, 0.66, u * u); at(g, x, y, (i % 2 ? -1 : 1) * (0.16 + 1.5 * u * u) + Math.sin(t * 0.8 + i) * 0.05, k, () => W.piece[i * 3 % 4].draw(g)); }
    g.fillStyle = C.ink; g.beginPath(); for (let i = 0; i < 9; i++) { const u = (t * sl * (0.16 + 0.07 * Math.abs(hash(i * 3))) + i * 0.381) % 1, x = (-262 + 420 * hash(i * 7) * 0.3 + 560 * u * (0.5 + Math.abs(hash(i * 11)))) * n, y = top + 60 + 240 * u * u + 40 * hash(i * 5), r = (7 + 5 * hash(i * 13)) * (1 - 0.5 * u), q = t * (1 + hash(i)) + i, c = Math.cos(q) * r, d = Math.sin(q) * r; g.moveTo(x + c, y + d); g.lineTo(x - d * 0.8, y + c * 0.7); g.lineTo(x - c, y - d * 0.9); g.lineTo(x + d * 0.6, y - c * 0.8); g.closePath(); } g.lineJoin = 'round'; g.strokeStyle = DIM.hot; g.lineWidth = 3.4; g.stroke(); g.fill();
  }
  function world(g, t, s) {
    s = leaving(s, t); if (K.asked && Math.abs(t - K.met) > 2) { K.asked = false; K.late.forEach((q) => q.free()); }      // his things in color: nobody will ask for them again
    const r = bear(s, t), dark = s.enraged > 0.5, a = r.a;
    if (L.flood.dirty && (s.enraged > 0 || s.hp < 0.7)) { L.flood.paint(); W.late.forEach((q) => q.bake()); }
    /* the sky does not change, it catches: from the top, in a fifth of a second */
    if (W.was !== null && W.was !== dark && !r.cut) W.turned = t; else if (r.cut) W.turned = -9; W.was = dark; const u = clamp((t - W.turned) / 0.2), see = (d) => (d ? ruin : night)(g, t, a);
    see(u < 1 ? !dark : dark); if (u < 1) { g.save(); g.scale(1, -1); tide(g, u, [-420, -60, 420, 460]); g.scale(1, -1); g.clip(); see(dark); g.restore(); }
    g.fillStyle = C.ink; g.fillRect(-500, -20, 1000, Stage.view.b + 60);
  }

  /* ================================================================ ATLAS
     Head space: 0,0 is between his eyes, which hang at scene 0,-118. The globe's middle is at scene 0,-538 and it is 365 across the half.
     In round two he has put it down from his neck. It is 88 across the half, he has got it in his right hand like a ball he may throw, and there is nothing in front of his face any more.
       x y turn squash      the head; squash 0..1 flattens it      yaw where his nose points      lift   how far he has got the world up (- is up)
       roll [x, y]          the world, leaving him                 tilt   everything he carries leans, and so does the sea
       lid bot slant pupil brow mouth        as for any boss       glad 1 closed eyes smile   cross 1 they look at the nose     nose   -1..1 it twitches
       left right [x, y, turn]  the two hands, as they sit on the world when it is level: they go where it goes, unless free [l, r] is 1. Round two: where they are in the scene
       curl spread thumb of the fingers, fist the same for the free hand in round two, drum 1 they walk
       shake strain, sweat, lead, sink, orb [x, y, r] where the ball is in round two, squish it is flattened, doze 1 it lies on the desk and is nobody's any more
       flat 0..1 it got in on top of him
       up 0..1 both hands in the air, empty
       isle  what holds the page: heat 0..1 how close it is to going off, hop scene units off the page, puff how much it smokes
     A mood with a 2 behind it is the same mood in round two. The world never had a face, and it does not get one there either: whatever happens, happens in his. */
  /* a face in few words: smile -1..1, wide 0..1, open, grit 1 teeth shut. The rest as above */
  const mien = (o) => ({ lid: o.lid, bot: o.bot || [0.14, 0.14], slant: o.slant, pupil: o.pupil || [0.16, 0.17], brow: o.brow, lead: o.lead || [0, 0, 0], cross: o.cross || 0, mouth: { w: 42 + 38 * o.wide, l: -14 * o.smile, r: -14 * o.smile, top: o.open > 46 ? -0.2 * o.open : -2, open: o.open, skew: 0.08, tooth: 13 + 0.07 * o.open, low: 10 + 0.04 * o.open, grit: o.grit === undefined ? 1 : o.grit, tongue: o.open > 60 ? 1.1 : 0, lip: 9 } });
  /* the ball at x, y, and his hand on it. off: how far the hand has let go of it */
  const ball = (x, y, r = 88, off = [0, 0, 0]) => ({ orb: [x, y, r], right: [x + 0.24 * r + off[0], y + 0.6 * r + off[1], -0.28 + off[2]] });
  const MAD = { x: -24, y: 0, turn: -0.02, left: [-258, -138, 0.06], curl: 0.4, fist: 0.9, spread: 1, sweat: 0.15, shake: 0.7, stare: 0, ...ball(184, -98), ...mien({ lid: [0.22, 0.2], slant: 0.36, brow: [[-4, 0.5], [-3, 0.5]], smile: -0.3, wide: 0.6, open: 26 }) };
  const TITAN = {
    rest: {
      x: 6, y: 0, turn: -0.03, yaw: 0, squash: 0, lift: 0, roll: [0, 0], tilt: 0, lid: [0.2, 0.1], bot: [0.08, 0.12], slant: -0.14, pupil: [0.2, 0.22], brow: [[3, -0.3], [10, -0.4]], glad: 0, cross: 0,
      mouth: { w: 60, l: 7, r: 0, top: -2, open: 26, skew: 0.15, tooth: 14, low: 10, grit: 1, tongue: 0, lip: 9 }, nose: 0,
      left: [-212, -188, 0.12], right: [216, -190, -0.12], free: [0, 0], curl: 0.14, fist: 0.14, spread: 1, thumb: -0.28, shake: 0.6, sweat: 0.5, stare: 1, lead: [0, 0, 0], sink: 0, drum: 0, orb: [184, -98, 88], squish: 0, doze: 0, flat: 0, up: 0, isle: { heat: 0, hop: 0, puff: 0.7 },
    },
    /* When the fly has gone and he has stopped staring, it slips. It always slips. Or his neck needs a word */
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
    /* It is off his neck. Four billion years, and that was all it took. Now and then he squeezes it, to see which of you gives first */
    idle2: (mt, t, s) => {
      const [, u] = nip(t), k = s.calm || u > 2.4 ? 0 : smooth(0.6, 1, mt), z = hump(u, 0.45, 0.62, 1.1, 1.4) * k, at2 = hump(u, 0, 0.2, 0.4, 0.55) * k, w = Math.sin(t * 0.7);
      return { ...MAD, ...ball(184, -98 + 4 * z), ...mien({ lid: [0.22 - 0.1 * z, 0.2 - 0.1 * z], slant: 0.36 + 0.14 * z, brow: [[-4 - 5 * z, 0.5 + 0.2 * z], [-3 - 5 * z, 0.5 + 0.2 * z]], lead: [0.95, 0.55, at2], pupil: [0.16 - 0.03 * z, 0.17 - 0.03 * z], smile: -0.3 - 0.3 * z, wide: 0.6 + 0.25 * z, open: 26 + 10 * z }), turn: -0.02 + 0.03 * w + 0.05 * z, x: -24 + 4 * w, squish: 0.2 * z + 0.05 * z * Math.sin(t * 31), curl: 0.4 + 0.25 * z, shake: 0.7 + 1.6 * z, left: [-258, -138 - 10 * z, 0.06 + 0.05 * w] };
    },
    /* look, one hand. It goes up, and it comes down again. It always comes down again */
    smug2: (mt, t) => { const q = (t * 0.8) % 1, h = 4 * q * (1 - q), c = q < 0.08 || q > 0.92 ? 1 : 0; return { ...MAD, x: -30, turn: 0.05 * Math.sin(t * 2.5) - 0.03, tilt: Math.sin(t * 2.5) * 0.05, ...ball(188, -92 - 62 * h, 88, [10 * h, 122 * h - 6 * c, 0.12 * h]), squish: 0.1 * c, ...mien({ lid: [0.46, 0.42], bot: [0.24, 0.24], slant: 0.14, brow: [[4, 0.1], [18, -0.25]], pupil: [0.2, 0.21], lead: [0.8, 0.2 - 0.7 * h, 0.35], smile: 0.95, wide: 0.9, open: 30 }), left: [-262, -110, 0.1], curl: 0.2 + 0.36 * smooth(0.1, 0.7, h), fist: 0.5, shake: 0.2, sweat: 0 }; },       // while it is in the air the hand is under it and does not lie on it
    /* where on your page would it do the most good */
    think2: (mt, t) => ({ ...MAD, turn: -0.07, ...ball(190, -88), ...mien({ lid: [0.1, 0.3], slant: 0.1, brow: [[14, -0.1], [-6, 0.45]], lead: [-0.5, 0.95, 0.9], smile: -0.3, wide: 0.05, open: 12, grit: 0 }), left: [-172, -44 - Math.abs(Math.sin(t * 5)) * 4, 0.42], curl: 0.3, fist: 0.55, drum: 1, shake: 0.2, sweat: 0 }),
    /* butterfingers */
    rattled2: (mt, t) => { const y = track(mt, [[0, -30], [0.12, -72], [0.3, 8, 1], [0.38, 0], [0.5, -10], [0.62, 0]]), loose = hump(mt, 0, 0.05, 0.2, 0.28); return { ...MAD, y: track(mt, [[0, -10], [0.12, -14], [0.3, 6, 1], [0.6, 0]]), turn: 0.05 * loose, ...ball(184 + Math.sin(mt * 16) * 10 * (1 - smooth(0.3, 0.7, mt)), -98 + y, 88, [18 * loose, 84 * loose - y * 0.5 * loose, -0.1 * loose]), squish: track(mt, [[0.2, 0], [0.3, 0.18, 1], [0.42, -0.06], [0.6, 0]]), ...mien({ lid: [-0.1, -0.1], bot: [0, 0], slant: -0.2, pupil: [0.12, 0.13], brow: [[20, -0.45], [24, -0.5]], lead: [lerp(1, 0, smooth(0.5, 0.8, mt)), 0.6, 0.8], smile: -0.9, wide: 0.35, open: 28 + Math.sin(t * 27) * 3 }), left: [-266, -140, -0.04], curl: 0.05 + 0.3 * loose, fist: 0.05, spread: 1.3, shake: 2.2, sweat: 0.8, isle: { heat: 0.4, hop: track(mt, [[0, 26], [0.1, 38], [0.26, 0], [0.33, 9], [0.42, 0]]), puff: 1 } }; },
    /* it goes the way of all balls: the harder he is hit, the harder he holds on to it */
    hurt2: (mt, t, s) => { const f = titanHit(mt, s), hold = 0.4 + 0.26 * f, z = 1 - smooth(hold, hold + 0.09, mt), u = Math.max(0, mt - hold), bo = u ? Math.cos(u * 19) * Math.exp(-u * 5) : 1; return { ...MAD, x: -24 - 14 * z, y: (14 + 12 * f) * z, turn: -(0.05 + 0.06 * f) * z, squash: (0.16 + 0.14 * f) * Math.max(0, bo), ...ball(184 - 10 * z, -98 + 10 * bo), squish: (0.2 + 0.14 * f) * bo, tilt: 0.05 * Math.sin(u * 14) * Math.exp(-u * 4),
      ...mien({ lid: [lerp(0.4, -0.1, z), lerp(0.1, -0.1, z)], bot: [0, 0], slant: -0.1, pupil: [0.13, 0.13], brow: [[4, 0.2], [10, -0.1]], smile: lerp(-0.6, -1, z), wide: lerp(0.4, 0.9, z), open: 34 + 8 * f * z }), left: [-260, -140, 0], curl: lerp(0.4, 0.62, z), fist: lerp(0.9, 0.1, z), shake: 2.6, sweat: 0.8, isle: { heat: 0.5, hop: 0, puff: 1 } }; },
    /* there is only one of them, and he is not going to be the one who drops it */
    dread2: (mt, t) => ({ ...MAD, x: -14, y: 14 + Math.sin(t * 33) * 1.2, turn: 0.05, ...ball(150, -86 + Math.sin(t * 35) * 1.2), ...mien({ lid: [-0.1, -0.1], bot: [0, 0], slant: -0.3, pupil: [0.13, 0.14], brow: [[18, -0.6], [20, -0.65]], smile: -0.85, wide: 0.1, open: 14 }), left: [-244, -104, 0.2], curl: 0.5, fist: 0.5, shake: 1.6, sweat: 1, isle: { heat: 0.2, hop: 0, puff: 0 } }),
    /* it wants to be thrown. Everything about it is made for being thrown */
    windup2: (mt, t) => { const k = smooth(0, 0.8, mt), j = Stage.calm ? 0 : k, throb = 0.5 + 0.5 * Math.sin(t * 6.5); return { ...MAD, x: -24 - 16 * k, y: 8 * k, turn: 0.09 * k, ...ball(184 + 16 * k + Math.sin(t * 37) * 2.2 * j, -98 - 74 * k + Math.sin(t * 41) * 1.6 * j, 88 + 3 * throb * k), tilt: 0.1 * Math.sin(t * 3.1) * k, squish: 0.05 * throb * k, ...mien({ lid: [0.26, 0.24], bot: [0.18, 0.18], slant: 0.5, pupil: [0.13, 0.14], lead: [0, 0.5, 0.5], brow: [[-9, 0.75], [-8, 0.75]], smile: 0.2, wide: 0.95, open: 36 }), left: [-258, -120, 0.1], curl: 0.5, fist: 1, shake: 2.4 * k, isle: { heat: 0.6 + 0.4 * k * (0.7 + 0.3 * throb), hop: 0, puff: 1.2 } }; },
    /* up over his head, and down on your desk, all of it */
    attack2: (mt) => ({ ...MAD, x: track(mt, [[0, -40], [0.27, -54], [0.35, -52], [0.42, -10, 1], [0.6, -12], [1, -24]]), y: track(mt, [[0, 8], [0.27, -14], [0.35, -14], [0.42, 30, 1], [0.6, 24], [1, 0]]), turn: track(mt, [[0, 0.09], [0.27, 0.16], [0.35, 0.16], [0.42, -0.12, 1], [0.6, -0.1], [1, -0.02]]), squash: track(mt, [[0.35, 0], [0.42, 0.14, 1], [0.7, 0]]),
      ...(([x, y, r]) => ball(x, y, r))(track(mt, [[0, [200, -172, 90]], [0.27, [196, -300, 92]], [0.35, [192, -296, 94]], [0.42, [150, -62, 112], 1], [0.58, [150, -60, 110]], [0.78, [178, -120, 90]], [1.05, [184, -98, 88]]])), squish: track(mt, [[0.27, -0.06], [0.36, -0.16], [0.42, 0.34, 1], [0.58, 0.3], [0.74, -0.1], [0.95, 0]]), tilt: track(mt, [[0, 0], [0.27, -0.1], [0.42, 0.03, 1], [0.9, 0]]), curl: track(mt, [[0, 0.5], [0.27, 0.3], [0.42, 0.1, 1], [0.9, 0.4]]),
      ...mien({ lid: [track(mt, [[0, 0.2], [0.2, -0.05], [0.62, -0.05], [0.9, 0.36]]), track(mt, [[0, 0.2], [0.2, -0.05], [0.62, -0.05], [0.9, 0.36]])], bot: [0.1, 0.1], slant: track(mt, [[0.6, 0.5], [0.9, 0.3]]), pupil: [0.12, 0.13], lead: [0, 1, track(mt, [[0.6, 1], [0.9, 0]])], brow: [[track(mt, [[0, -9], [0.2, 4], [0.42, -10, 1], [0.9, -2]]), 0.7], [track(mt, [[0, -8], [0.2, 4], [0.42, -10, 1], [0.9, 4]]), track(mt, [[0.6, 0.7], [0.9, 0.1]])]], smile: track(mt, [[0.3, 0.1], [0.42, -0.2, 1], [0.8, 0.8]]), wide: track(mt, [[0, 0.9], [0.27, 0.8], [0.42, 1.1, 1], [0.8, 0.8]]), open: track(mt, [[0, 34], [0.12, 44], [0.27, 88], [0.35, 90], [0.42, 40, 1], [0.7, 34], [0.94, 28]]), grit: mt > 0.1 && mt < 0.385 ? 0 : 1 }),
      left: track(mt, [[0, [-258, -120, 0.1]], [0.27, [-264, -100, 0.06]], [0.42, [-252, -160, 0], 1], [0.7, [-256, -150, 0.04]], [1, [-258, -138, 0.06]]]), fist: 1, shake: track(mt, [[0, 2.4], [0.42, 4, 1], [0.7, 1]]), sweat: 0.3, isle: { heat: 1, hop: track(mt, [[0.41, 0], [0.46, 16, 1], [0.62, 0]]), puff: 1.2 } }),
    /* The first time you see this the light has just come back on. He has let it go, he has caught it again with one hand, and this is what he wanted to say the whole time. n: after that it is only said again */
    roar2: (mt, t, s, n) => { const u = n > 1 ? mt + 0.2 : mt, k = smooth(0.1, 0.22, u); return { ...MAD, x: -24, y: track(u, [[0, 30], [0.1, 24], [0.22, -20, 1], [0.5, -14]]) + Math.sin(t * 41) * 2 * k, turn: Math.sin(t * 3.3) * 0.05 * k, squash: -0.05 * k,
      ...ball(...track(u, [[0, [176, -50, 88]], [0.1, [176, -46, 88]], [0.24, [192, -126, 92], 1], [0.42, [188, -108, 88]]])), squish: track(u, [[0, 0.24], [0.1, 0.2], [0.24, -0.1, 1], [0.4, 0.14], [0.5, 0.12]]) + 0.04 * Math.sin(t * 29) * k, tilt: Math.sin(t * 3.3) * 0.08 * k,
      ...mien({ lid: [lerp(0.5, 0.06, k), lerp(0.5, 0.04, k)], bot: [0.08, 0.08], slant: 0.42, pupil: [0.1, 0.1], lead: [0, 0.3, 0.8], brow: [[lerp(-8, 3, k), 0.68], [lerp(-8, 3, k), 0.68]], smile: lerp(-0.4, 0.1, k), wide: lerp(0.4, 1, k), open: lerp(20, 98 + Math.sin(t * 23) * 4, k), grit: k > 0.3 ? 0 : 1 }), left: [-262, lerp(-90, -168, k) + Math.sin(t * 21) * 5 * k, 0.12 * Math.sin(t * 9) * k], curl: 0.55, fist: 1, shake: 3, sweat: 0.5, isle: { heat: 1, hop: 20 * hump(u, 0, 0.03, 0.05, 0.2), puff: 1.2 } }; },
    /* right across his face, and this time there is nothing in the way */
    crossed2: (mt, t) => { const z = track(mt, [[0, 0], [0.09, 1, 1], [0.24, 0.1], [0.36, 0]]), k = smooth(0.12, 0.34, mt); return { ...MAD, x: -24 + 20 * z, y: 14 * z, turn: -0.02 + 0.12 * z, yaw: 0.6 * z, ...ball(184 + 10 * z, -98 + 14 * z), tilt: 0.02 + 0.16 * z, squish: 0.06 * z, ...mien({ lid: [lerp(-0.1, 0.18, k), lerp(-0.1, 0.02, k)], bot: [0.1 * k, 0.02], slant: 0.04, pupil: [0.2, 0.21], cross: 1, brow: [[lerp(14, -6, k), 0.35], [18, -0.45]], smile: lerp(-0.7, -0.35, k), wide: lerp(0.5, 0, k), open: lerp(34, 8, k), grit: 1 - k }), curl: 0.3, shake: 0.6, sweat: 0.3, isle: { heat: 0.3, hop: 14 * z, puff: 0.3 }, fist: 0.7 }; },
    /* He puts it down, gently, on your desk. Nothing happens. He looks at it. He could have done that the whole time */
    dying2: (mt, t) => { const k = smooth(0.12, 0.62, mt), oh = smooth(1.1, 1.26, mt), set = smooth(0.56, 0.62, mt); return { ...MAD,
      x: lerp(-24, -30, k), y: 6 * k - 12 * Math.sin(clamp((mt - 1.06) * 4) * Math.PI), turn: track(mt, [[0, 0], [0.62, 0.13], [1.02, 0.13], [1.16, -0.07, 1]]), yaw: 0.6 * k * (1 - oh), ...ball(lerp(184, 158, k), lerp(-98, -72, k), lerp(88, 78, k), [14 * set, 4 * set, 0.1 * set]), squish: 0.16 * hump(mt, 0.56, 0.62, 0.64, 0.78), doze: k,
      ...mien({ lid: [lerp(0, 0.5, oh), lerp(0, 0.42, oh)], bot: [0.24 * oh, 0.24 * oh], slant: -0.3, pupil: [lerp(0.13, 0.19, k), lerp(0.13, 0.19, k)], lead: [track(mt, [[0.12, 0], [0.62, 0.85], [0.98, 0.85], [1.08, 0, 1]]), track(mt, [[0.62, 0.8], [0.98, 0.8], [1.08, 0.05, 1]]), 1], brow: [[lerp(20, 26, k) - 12 * oh, -0.5 + 0.2 * oh], [lerp(22, 32, k), -0.55 + 0.1 * oh]], smile: 0, wide: 0, open: 10 }),
      mouth: { w: lerp(40, 24, k) + 46 * oh, l: lerp(12, -12, oh), r: lerp(12, -19, oh), top: 0, open: lerp(24, 13, k) + 17 * oh, grit: lerp(1 - k, 1, oh), tooth: 9 + 5 * oh, low: 0, tongue: 0, skew: 0.1 },
      left: [-256, lerp(-138, -110, k), 0.06], fist: lerp(0.9, 0.06, set), up: smooth(0.72, 0.98, mt), curl: lerp(0.4, 0.06, set), spread: 1 + 0.25 * set, shake: 0.6 * (1 - k), sweat: 0.5 * (1 - oh), isle: { heat: 0.2 * (1 - k), hop: 0, puff: 0.7 * (1 - k) },
    }; },
  };
  const TITAN_HOW = { idle: [0.42, 0.05, 1.3], smug: [0.12, 0, 0.6], think: [0.36, 0.07, 1.5], rattled: [0.09, 0, 1.4, 0.3], hurt: [0.05, 0, 0, 0.2], dread: [0.14, 0, 1.2, 0.5], windup: [0.5, 0.1, 1], attack: [0.07, 0, 0, 0.1], roar: [0.2, 0.1, 1.6, 0.5], crossed: [0.05, 0, 0, 0.2], dying: [0.13, 0, 0.4, 0.4] };
  for (const m of Object.keys(TITAN_HOW)) TITAN_HOW[m + '2'] = TITAN_HOW[m]; TITAN_HOW.roar2 = [0.03, 0, 0, 0]; TITAN_HOW.smug2 = [0.36, 0.08, 1.3];
  const TITAN_LATE = { lead: 0, pupil: 0, lid: 0, bot: 0, slant: 0, brow: 0.02, yaw: 0.03, x: 0.05, y: 0.05, turn: 0.05, mouth: 0.05, squash: 0.05, lift: 0.08, tilt: 0.1, left: 0.09, right: 0.06, up: 0.02, curl: 0.09, spread: 0.09, orb: 0.07, isle: 0.05 };
  const titanHit = force(), leaving = once(1.6), slip = turns(11.2, 2, 4.2), nip = turns(7.3, 2, 3.4);

  /* black with its edge combed into the light: a blot and its feathers as one fill. A feather runs round the other way than a blot, and where two that run against each other overlap there would be a hole */
  const back = (q) => { const o = []; for (let i = q.length / 2 - 1; i >= 0; i--) if (q.length !== 24 || i === 0 || i === 3 || i === 5 || i === 8 || i === 11) o.push(q[i * 2], q[i * 2 + 1]); return new Float32Array(o); };      // and a wedge has twelve points where five do: these are filled sixty times a second
  const comb = (b, ...list) => merge(b, ...list.map((f) => new BT.Ink.Shape(() => f.v.map((polys) => polys.map(back)))));
  function buildAtlas() {
    seed(115000); A = { pose: acting(TITAN, TITAN_HOW, TITAN_LATE, { left: [-0.12, 0], right: [0.12, 0] }), look: F.gaze(300), sprites: [], yaw: swing(130, 19), tilt: swing(150, 13), jowl: swing(210, 9), eerie: swing(90, 19), nerve: swing(60, 15), hop: swing(300, 16), palm: swing(70, 4.5) };
    const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); A.sprites.push(s); return s; };
    // the face. it used to be longer
    A.face = form('-146,-100! -178,-76 -176,-34 -164,2 -176,36 -184,70 -160,100 -104,116 -44,122 0,114 46,122 106,116 162,100 188,68 180,34 166,2 178,-36 180,-78 148,-102! 80,-90 0,-84 -80,-90', { w: [3, 9], shade: 0.8, rough: 0.9, step: 6 });
    // the light comes from the left. First the side where it only just gets to, then the one where it does not, and then the night that comes down from the globe
    A.half = comb(blot('132,-130! 118,-70 126,-30 112,8! 128,34 104,62! 96,80 62,100! 24,111! 64,114! 108,106 130,88! 152,64 164,34! 150,4 164,-30! 160,-70 170,-130!', { rough: 1 }), feather('124,-90 126,-30 114,8 126,36 104,64 92,84 62,100', { n: 26, len: [10, 34], w: 8, dir: Math.PI + 0.12, flat: 1 }));
    A.faceSh = comb(blot('158,-130! 148,-70 152,-30! 138,4 152,34! 140,62 118,84! 96,104 60,126! 230,150! 230,-130!', { rough: 1 }), feather('150,-90 150,-30 140,4 150,36 138,64 116,86 92,106', { n: 24, len: [10, 32], w: 9, dir: Math.PI + 0.16, flat: 1 }));
    // round two: there is half as much light, and it comes from below
    A.half2 = comb(blot('20,-130! 10,-84 30,-52! 88,-36 92,6! 66,34 40,46! 34,70 12,92! -16,108! 20,114! 62,106 86,86! 96,58 102,40! 122,8 116,-44! 96,-90 92,-130!', { rough: 1 }), feather('14,-100 12,-80 30,-52', { n: 8, len: [14, 40], w: 9, dir: Math.PI + 0.1, flat: 1 }), feather('62,36 40,48 34,70 12,92 -14,106', { n: 16, len: [10, 30], w: 8, dir: Math.PI + 0.3, flat: 1 }));
    A.faceSh2 = comb(blot('58,-130! 46,-90 72,-50! 100,-36 104,10! 84,36 66,48! 56,70 48,88! 30,104 -6,124! 230,150! 230,-130!', { rough: 1 }), feather('54,-110 47,-88 72,-52', { n: 10, len: [12, 40], w: 10, dir: Math.PI + 0.1, flat: 1 }), feather('104,12 82,38 64,50 54,74 28,102', { n: 15, len: [10, 30], w: 9, dir: Math.PI + 0.3, flat: 1 }));
    A.jaw = comb(blot('-190,92! -150,102 -104,106! -60,112 -20,104! 24,108 70,106! 120,104 190,80! 190,140! -190,140!', { rough: 1 }), feather('20,107 70,107 130,102', { n: 11, len: [6, 18], w: 8, dir: -1.7, flat: 1 }));
    A.top = comb(blot('-200,-150! -200,-62! -150,-70 -60,-66 0,-62 110,-68 200,-56! 200,-150!'), feather('-180,-66 -110,-70 0,-64 110,-69 150,-64', { n: 30, len: [8, 30], w: 9, dir: Math.PI / 2 + 0.24, flat: 1 }));
    A.top2 = comb(blot('-200,-150! -190,-84! -120,-92 -60,-88 0,-84 60,-86 130,-80! 200,-150!'), feather('-170,-88 -110,-92 0,-85 60,-86 110,-82', { n: 24, len: [6, 30], w: 10, dir: Math.PI / 2 - 0.3, flat: 1 }));        // and his hair throws a shadow of its own
    A.night = merge(A.faceSh, A.jaw, A.top); A.night2 = merge(A.faceSh2, A.jaw, A.top2);      // one fill
    // where the light only just gets to, the glasses he had on are not as pale
    A.shadesDim = blot('92,-38! 112,-32! 114,4 98,34 80,40! 92,22 94,-10!', { rough: 0.6 }); A.shadesDim2 = blot('18,-36! 68,-42 112,-32! 114,4 98,34 60,42 24,28 12,-8!', { rough: 0.5 });
    // and a dry brush along the side that has all of it
    A.gleam = all(['-166,-50,.6 -165,-30,2.6 -160,-12,.6', '-158,-52,.6 -157,-38,2 -154,-26,.6', '-171,46,.6 -174,66,3 -160,88,.6', '-163,52,.6 -165,66,2.2 -155,80,.6'], brush, { rough: 0.3 });
    // he fell asleep on a beach once, holding all of this, with his sunglasses on
    A.shades = merge(blot('-112,-30! -66,-40 -18,-34! -12,-6 -22,26 -54,40 -92,32 -112,4', { rough: 0.5 }), blot('112,-32! 68,-42 18,-36! 12,-8 24,28 60,42 98,34 114,4', { rough: 0.5 }), blot('-24,-28! 24,-30! 20,-14! -20,-12!', { rough: 0.4 }), blot('-108,-28! -108,-14! -190,-18! -190,-30!', { rough: 0.6 }), blot('108,-30! 108,-16! 190,-20! 190,-32!', { rough: 0.6 }));
    A.lids = merge(blot('-14,-22! -44,-36 -92,-38 -110,-20! -98,-2 -90,8 -80,-20 -50,-28 -24,-14!', { rough: 0.7 }), blot('14,-24! 46,-38 96,-40 114,-22! 100,-2 92,10 82,-22 52,-30 26,-16!', { rough: 0.7 }));
    // what four billion years do to a face: one bag under each lens, one fold in each cheek
    A.cheeks = all(['-42,60,.8 -84,70,7 -106,98,1', '42,60,.8 88,68,7 110,96,1', '-98,42,.8 -68,55,5 -36,48,.8', '36,50,.8 66,57,5 100,42,.8', '-164,16,.6 -142,32,5 -120,34,.8', '-170,40,.6 -150,52,4.6 -128,52,.6', '-152,-4,.6 -138,6,3.6 -124,10,.6', '-28,100,.6 0,95,3.4 28,99,.6'], brush, { rough: 0.6 });
    A.nose = form('-13,-14 -16,14 -36,30 -42,50 -28,62 -12,58 0,66 14,58 30,62 44,48 38,28 18,12 13,-14 0,-20', { w: [2, 6], shade: 0.7, rough: 0.7 });
    A.noseSh = blot('10,-24! 17,14 32,36 26,58 4,78! 70,80! 60,-24!'); A.nares = merge(blot('-28,52! -23,43 -12,45 -10,56!', { rough: 0.3 }), blot('12,56! 15,45 26,43 29,52!', { rough: 0.3 }));
    A.zinc = form('-30,14! -8,6 12,6 32,12! 40,26! 14,24 -10,26 -38,30!', { w: [1.6, 3.8], rough: 0.8 });
    A.ear = form('0,-30 22,-40 42,-22 40,8 22,30 0,32! -8,6 -8,-14', { w: [2.4, 6], shade: 0.6 }); A.earLn = brush('8,-18,1 26,-22,4 26,0,4 12,10,1', { rough: 0.4 });
    // what hair he has comes out at the sides, like jam
    // every tuft is a ball: lit from the left, and the black is combed round it from the right
    const wool = (g, list, dim) => { for (const [x, y, r] of list) dot(g, x, y, r + 4.4, r + 4.4, C.ink); for (const [x, y, r] of list) { dot(g, x, y, r + 3.4, r + 3.4, C.ink); dot(g, x, y, r, r, dim ? DIM.pale : C.pale); const moon = (rim, k, q, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r + rim, 0, TAU); g.arc(x - r * k, y - r * k * 0.9, r * q, 0, TAU, true); g.fill(); }, e = []; g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); if (!dim) moon(1, 0.26, 1, DIM.pale); for (let k = 0; k < 6; k++) { const a = -0.5 + k * 0.5; e.push(`${(x + Math.cos(a) * r * 0.9).toFixed(1)},${(y + Math.sin(a) * r * 0.9).toFixed(1)}`); } feather(e.join(' '), { n: 8, len: [r * 0.16, r * (dim ? 0.9 : 0.5)], w: 5, dir: -2.5, flat: 1 }).fill(g, C.ink); g.restore(); moon(3, dim ? 0.4 : 0.13, dim ? 0.94 : 1, C.ink); } }, cl = brush('-12,8,1 -11,-8,5 4,-14,5 13,-3,4 5,6,1');
    A.hair = [0, 1].map((dim) => bake((g) => wool(g, [[-6, -6, 30], [34, -14, 24], [42, 16, 22], [14, 34, 26], [20, 8, 20]], dim), [-46, -46, 74, 68]));
    A.mop = bake((g) => { blot('-150,-24! -90,-52 0,-64 90,-52 150,-24! 150,8! 80,0 0,2 -80,0 -150,8!').fill(g, C.ink); const q = [-3, -2, -1, 0, 1, 2, 3].map((i) => [i * 46, -16 - (9 - i * i) * 5, 36 - Math.abs(i) * 2]); wool(g, q.slice(4), 1); wool(g, q.slice(0, 4)); for (const i of [-2, 0, 2]) at(g, i * 46, -16 - (9 - i * i) * 5, i * 0.2, 1.2, () => cl.fill(g, C.ink)); }, [-182, -112, 182, 30]);       // it was under there the whole time
    // shoulders: two hills with a road between them
    A.hump = form('-470,240! -462,-50 -404,-136 -310,-172 -220,-164 -150,-126 0,-150 150,-126 222,-166 312,-174 404,-138 464,-50 474,240!', { w: [4, 10], shade: 1.4, rough: 1.4, step: 8 });
    A.wide = Stage.view.side ? 480 : Math.min(480, Math.max(290, Stage.view.r + 60)); A.humps = cel(A.sprites, [0, 1], paintBack, [-A.wide - 8, -190, A.wide + 8, 130], 1);          // only as wide as the glass, and what the desk hides is left out. Across, the last blow shows him from shoulder to shoulder
    A.eared = cel(A.sprites, [C.hot, DIM.hot], (g, c) => { A.ear.draw(g, c, C.ink); A.ear.within(g, () => blot('2,-44! 50,-44! 50,-4! 30,-10 24,-26 8,-30!').fill(g, c === C.hot ? DIM.hot : C.ink)); A.earLn.fill(g, C.ink); }, [-20, -50, 54, 44]);
    // the world: the underside he knows by heart
    A.globe = bake(paintGlobe, [-380, 60, 380, 378]);
    A.orb = bake(paintOrb, [-164, -164, 164, 164]);
  }
  /* his back. Out of the black come only the two hills, and only where they look at the light. He used to have a vest, and one still sees where it was. night: round two, and the light is a fire now */
  function paintBack(g, night) {
    seed(115300); const lit = night ? DIM.hot : C.hot, half = night ? DIM.ember : DIM.hot, wedge = (q, o) => feather(q, { flat: 1, ...o }); A.hump.draw(g, C.ink, C.ink);
    A.hump.within(g, () => {
      blot('-490,260! -490,-60 -410,-150 -310,-190 -200,-180 -150,-140! -196,-128 -214,-108! -250,-92 -262,-60! -300,-34 -306,20! -338,80 -336,260!', { rough: 1.6 }).fill(g, half); wedge('-150,-136 -196,-126 -250,-92 -264,-58 -302,-32 -310,24 -340,90', { n: 34, len: [18, 58], w: 13, dir: 0.5 }).fill(g, half);
      blot('-490,260! -490,-60 -410,-150 -310,-190 -226,-180 -190,-150! -236,-136 -262,-118! -296,-100 -310,-64! -344,-40 -350,10! -380,70 -384,260!', { rough: 1.6 }).fill(g, lit); wedge('-190,-148 -238,-134 -296,-100 -312,-62 -346,-38 -354,16 -384,80', { n: 32, len: [16, 52], w: 12, dir: 0.55 }).fill(g, lit);
      // what the vest left
      const strap = blot('-382,-180! -340,-192! -318,-128 -324,-60 -352,10! -388,6! -366,-70 -366,-130!', { rough: 1 }); strap.fill(g, night ? half : DIM.pale); wedge('-318,-150 -318,-100 -330,-40 -350,6', { n: 15, len: [8, 30], w: 8, dir: Math.PI - 0.3 }).fill(g, night ? C.ink : half);
      for (const q of ['-430,-96,1 -404,-62,6 -396,-10,1', '-300,-150,1 -268,-138,6 -244,-112,1', '-420,20,1 -396,40,5 -384,80,1']) brush(q, { rough: 1, dry: 0.2 }).fill(g, C.ink);
      // the other hill: a rim of light is all it gets
      blot('140,-150! 190,-160 222,-182 312,-190 404,-150 470,-60! 452,-62 392,-120 312,-154! 250,-150 210,-136 176,-112!', { rough: 1.4 }).fill(g, half); wedge('178,-114 212,-134 252,-148 314,-152 392,-118 440,-74', { n: 26, len: [10, 40], w: 11, dir: 1.1 }).fill(g, half);
      blot('150,-146! 196,-158 222,-180 312,-188 380,-166! 316,-166 250,-162 212,-148 190,-130!', { rough: 1.2 }).fill(g, lit); wedge('192,-132 214,-147 252,-160 318,-165 372,-162', { n: 18, len: [6, 24], w: 9, dir: 1.1 }).fill(g, lit);
    });
    if (night) { brush('-470,-56,2 -404,-137,5 -310,-173,6 -222,-165,5 -152,-128,1', { rough: 1 }).fill(g, C.hot); brush('152,-128,1 222,-167,4 312,-175,5 380,-150,1', { rough: 1 }).fill(g, C.hot); }
  }
  /* a country: a pale line of surf round it, ink, and then the land. Mountains on it, and where it is night, its towns */
  function country(g, str, o) {
    const sd = o.sd, surf = form(str, { w: [5.4, 8], shade: 2.6, rough: 1.8, seed: sd }); surf.out.fill(g, o.surf); const f = form(str, { w: [2.4, 4.6], shade: 1, rough: 1.8, seed: sd }); f.draw(g, o.fill, C.ink);
    f.within(g, () => { if (o.dark) blot(o.dark, { rough: 1.6, seed: sd + 1 }).fill(g, o.low || C.ink); (o.tops || []).forEach(([x, y, w, h], i) => peak(g, x, y, w, h, o.lit || C.pale, sd + 3 + i)); (o.comb || []).forEach((q, i) => feather(q, { n: o.n || 16, len: [8, 26], w: 8, dir: o.dir || 0.5, flat: 1, seed: sd + 20 + i }).fill(g, C.ink)); });
    const Z = BT.Ink.rnd(sd); for (const [x, y, n, far] of o.towns || []) { for (let i = 0; i < n; i++) { const a = Z() * TAU, d = far * Math.pow(Z(), 0.7), q = i < 2 ? 3.4 : 1.3 + 1.1 * Z(); dot(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, q, q, i % 3 ? C.hot : C.pale); } }
  }
  /* one cloud: its shadow on the sea, and then itself, and it frays where the wind comes from */
  const cloud = (g, q, lit = C.pale) => { g.save(); g.translate(5, 9); brush(q, { rough: 1.6, dry: 0.2, step: 4, seed: 115490 }).fill(g, C.ink); g.restore(); brush(q, { rough: 1.6, dry: 0.2, step: 4, seed: 115490 }).fill(g, lit); };
  function paintGlobe(g) {
    seed(115400); const r = 365;
    dot(g, 0, 0, r + 9, r + 9, C.ink); dot(g, 0, 0, r, r, DIM.deep);
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip();
    // day on the left, night on the right, and the sea runs from one into the other
    const day = '30,40 14,120 26,190 6,250 -22,300 -60,352'; blot('-400,0! 30,40! 14,120 26,190 6,250 -22,300 -60,352! -400,380!', { rough: 2 }).fill(g, C.deep); feather(day, { n: 34, len: [14, 60], w: 11, dir: 0.16, flat: 1 }).fill(g, C.deep);
    const dusk2 = '196,40 168,130 178,200 142,262 96,310 40,350'; blot('400,0! 196,40! 168,130 178,200 142,262 96,310 40,350! 400,400!', { rough: 2 }).fill(g, C.ink); feather(dusk2, { n: 30, len: [16, 64], w: 12, dir: Math.PI + 0.1, flat: 1 }).fill(g, C.ink);
    for (const q of ['-380,120,2 -200,186,4 0,206,4 200,186,4 380,120,2', '-360,210,2 -200,266,4 0,288,4 200,266,4 360,210,2', '-150,0,2 -128,200,4 -70,370,2', '160,0,2 134,200,4 76,370,2', '6,0,2 6,200,4 4,370,2']) brush(q, { rough: 0.8, step: 8 }).fill(g, C.ink);
    for (const [x0, y0, x1, y1, w] of [[-90, 224, -20, 232, 4], [-118, 248, -60, 256, 5], [-60, 268, 10, 272, 4], [-100, 300, -46, 308, 4], [-40, 212, 24, 214, 4]]) dab(g, x0, y0, x1, y1, w, DIM.deep, { rough: 1, dry: 0.2 }); for (const [x0, y0, x1, y1, w] of [[40, 226, 104, 222, 4], [56, 252, 110, 246, 4], [30, 292, 84, 284, 4]]) dab(g, x0, y0, x1, y1, w, C.deep, { rough: 1, dry: 0.2 });
    country(g, '-400,40! -210,60! -156,104! -182,146! -120,168! -136,206! -98,222! -106,250! -128,256! -120,284! -152,300! -176,272! -260,272! -400,220!', { sd: 115420, fill: C.accent, surf: C.pale, dark: '-250,60! -206,122! -232,170! -190,206! -206,300! -150,310! -138,262! -160,232! -150,190! -190,150! -170,100!', low: DIM.accent, tops: [[-250, 180, 30, 46], [-206, 214, 26, 40], [-164, 250, 20, 32], [-290, 232, 30, 42], [-196, 152, 22, 30]], comb: ['-300,276 -200,284 -130,300'], dir: -1.3 });
    country(g, '88,60! 132,128! 108,166! 140,182! 116,206! 128,236! 158,248! 176,288! 204,292! 214,268! 242,236! 310,240! 420,140! 420,40!', { sd: 115450, fill: DIM.accent, surf: DIM.pale, dark: '190,60! 200,120! 170,160! 206,196! 180,240! 214,300! 420,300! 420,40!', tops: [[158, 214, 20, 30], [180, 176, 24, 34]], lit: C.accent, comb: ['200,60 190,130 176,170 206,206 186,260'], dir: Math.PI, towns: [[150, 228, 9, 15], [188, 256, 12, 18], [134, 196, 7, 11], [226, 212, 14, 22], [170, 150, 8, 14], [262, 180, 12, 20], [270, 226, 9, 14]] });
    for (const q of ['-210,206,1 -170,194,10 -128,200,13 -92,190,7 -66,194,1', '-60,238,1 -34,228,7 0,232,9 34,224,5 54,226,.6', '-22,190,1 20,178,8 60,186,11 96,176,1']) cloud(g, q);
    // the underside, where nobody lives
    blot('-380,214! -290,256 -200,302 -100,330 0,340 100,332 200,302 300,250 380,204! 380,400! -380,400!', { rough: 1.6 }).fill(g, C.ink); feather('-300,252 -200,300 -100,328 0,338 100,330 200,300 300,248', { n: 46, len: [14, 44], w: 12, dir: -Math.PI / 2 + 0.24, flat: 1 }).fill(g, C.ink);
    // it says so right on it
    at(g, 92, 312, Math.PI - 0.15, 1, () => { blot('-50,-15! 56,-17! 57,26! -48,27!', { rough: 0.8 }).fill(g, C.ink); form('-52,-20! 52,-22! 53,20! -53,21!', { w: [1.6, 3.4], rough: 0.7 }).draw(g, C.pale, C.ink); say(g, 'THIS WAY', 0, -9, 19, 0, C.hot, 'Thick'); say(g, 'UP', 14, 10, 19, 0, C.hot, 'Thick'); g.fillStyle = C.hot; g.beginPath(); for (const [x, y] of [[-22, 0], [-9, 11], [-17, 11], [-17, 18], [-27, 18], [-27, 11], [-35, 11]]) g.lineTo(x, y); g.fill(); });
    g.restore(); g.beginPath(); g.arc(0, 0, r + 1, 0.05, Math.PI - 0.05); g.lineWidth = 14; g.strokeStyle = C.ink; g.stroke();
    // and along the edge that looks at the light a thin line of air
    for (const [a0, a1, w, c] of [[2.02, 2.95, 4.4, C.pale], [1.66, 2.1, 2.6, DIM.pale]]) { const q = (a) => `${(Math.cos(a) * (r - 1)).toFixed(1)},${(Math.sin(a) * (r - 1)).toFixed(1)}`; brush(`${q(a0)},.6 ${q(lerp(a0, a1, 0.35))},${w} ${q(lerp(a0, a1, 0.7))},${w} ${q(a1)},.6`, { rough: 0.6, step: 7 }).fill(g, c); }
  }
  /* the same world, once he has got a proper look at it */
  function paintOrb(g) {
    seed(115600); const r = 146; dot(g, 0, 0, r + 12, r + 12, C.ink); dot(g, 0, 0, r + 6, r + 6, C.pale); dot(g, 5, 3, r + 3, r + 4, DIM.hot); dot(g, 0, 0, r, r, C.ink);
    g.save(); g.beginPath(); g.arc(0, 0, r - 4, 0, TAU); g.clip(); g.fillStyle = DIM.deep; g.fillRect(-r, -r, r * 2, r * 2); blot('-170,-170! 0,-170! 20,-90 4,0 16,80 -10,170! -170,170!', { rough: 1.6 }).fill(g, C.deep); feather('10,-160 20,-90 4,0 16,80 -6,160', { n: 22, len: [10, 34], w: 9, dir: 0.1, flat: 1 }).fill(g, C.deep);
    for (const q of ['-150,-10,2 -60,8,3.4 60,8,3.4 150,-10,2', '-150,64,2 -60,96,3.4 60,96,3.4 150,64,2', '-60,-150,2 -84,0,3.4 -60,150,2', '60,-150,2 84,0,3.4 60,150,2']) brush(q, { rough: 0.6, step: 8 }).fill(g, C.ink);
    country(g, '-160,-60! -120,-110! -60,-140! -20,-150! -30,-116! -8,-100! -30,-78! -70,-84! -100,-60! -120,-30! -160,-20!', { sd: 115620, fill: C.accent, surf: C.pale, dark: '-60,-150! -50,-110! -84,-90! -110,-50! -100,-10! 0,-60! 0,-160!', low: DIM.accent, tops: [[-92, -84, 18, 26], [-60, -100, 16, 24]] });
    country(g, '10,-150! 70,-140! 124,-100! 160,-50! 130,-40! 104,-60! 70,-84! 36,-78! 20,-100! 34,-122!', { sd: 115640, fill: DIM.accent, surf: DIM.pale, tops: [[66, -96, 18, 28]], lit: C.accent, towns: [[100, -84, 8, 13], [126, -60, 7, 10]] });
    country(g, '-160,10! -122,0! -112,34! -128,70! -100,96! -70,110! -60,140! -120,130! -160,80!', { sd: 115660, fill: C.accent, surf: C.pale, dark: '-130,0! -120,60! -104,100! -70,150! -50,120! -100,60! -100,0!', low: DIM.accent, tops: [[-126, 50, 16, 24]] });
    country(g, '160,0! 122,6! 108,36! 122,74! 96,92! 70,100! 66,140! 120,130! 160,80!', { sd: 115680, fill: DIM.accent, surf: DIM.pale, towns: [[126, 50, 8, 13], [104, 100, 8, 12], [88, 122, 5, 8]] }); country(g, '-34,122! 0,112! 40,120! 30,160! -30,160!', { sd: 115690, fill: DIM.accent, surf: DIM.pale });
    for (const q of ['-96,-40,.6 -60,-52,7 -16,-46,10 24,-56,6 44,-54,.6', '-70,40,.6 -36,30,7 0,36,9 36,26,.6']) cloud(g, q);
    const nt = '70,-160 118,-80 128,0 104,80 46,150'; blot('70,-160! 118,-80 128,0 104,80 46,150! 170,170! 170,-160!', { rough: 1.6 }).fill(g, C.ink); feather(nt, { n: 24, len: [8, 34], w: 9, dir: Math.PI, flat: 1 }).fill(g, C.ink); country(g, '134,-20! 146,-30! 150,10! 138,14!', { sd: 115700, fill: C.ink, surf: C.ink, towns: [[126, 4, 6, 9], [116, -34, 5, 8]] });
    g.restore(); g.beginPath(); g.arc(0, 0, r - 2.6, 0, TAU); g.lineWidth = 7; g.strokeStyle = C.ink; g.stroke();
  }

  /* the ball drop: 0 it is on his back .. 1 it is in his hands */
  const dropAt = (e) => clamp((e - 0.3) / 0.6), FACE_Y = -196;      // and where his eyes are then
  const stareAt = (t, s, p) => (s.mood === 'idle' && !s.calm ? F.beat(t, 11.2, 3.4, 0.26, 0.12, 0.6) * p.stare * (1 - clamp(s.hurt * 2)) : 0);
  /* everything he has to bear, worked out once a frame */
  function bear(s, t) {
    const p = A.pose(s, t); if (A.r && A.r.p === p) return A.r;
    const cut = A.pose.cut, calm = s.calm ? 0 : 1, blow = s.hurt * s.hurt, k = dropAt(s.enraged), dark = k > 0.5, down = k < 1 ? k * k : 1, two = s.enraged > 0.5, lean = clamp(A.eerie(stareAt(t, s, p), t, cut)), load = clamp(A.nerve(s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0, t, cut));
    /* the page is loaded. He looks. He smiles with all his teeth. He holds on to the only thing there is to hold on to, and that is the world */
    const l1 = smooth(0.12, 0.34, load), l2 = smooth(0.4, 0.68, load), l3 = smooth(0.7, 1, load), every = lerp(2.9, 1.35, load), g0 = ((t + 0.9) % every) / every, peek = l1 * hump(g0, 0, 0.05, lerp(0.2, 0.55, load), lerp(0.28, 0.62, load));
    const breath = Math.sin(t * 1.9) * (1 - lean), strain = (p.shake + 1.4 * l3) * calm * (1 - lean) * (1 - k * 0.5), tr = (n) => noise1(t * 21, n) * 1.7 * strain, lift = p.lift + 30 * l3 * (1 - down) - 4 * s.beat, a = (leaning(t, s) + A.tilt(p.tilt + 0.075 * l3, t, cut)) * (dark ? 0.55 : 1);
    const see = A.look(s, t, p.x, dark ? FACE_Y : -118), away = l1 * (1 - peek) * 0.85, w = p.lead[2] * (1 - l1), lx = lerp(lerp(lerp(see.x, 0.55, away), -0.1, peek), p.lead[0], w), ly = lerp(lerp(lerp(see.y, -0.5, away), 1, peek), p.lead[1], w), across = s.cross > 0 && s.cross < 1 && s.mood !== 'crossed' ? 1 : 0, look = across ? { x: lerp(-1, 1, s.cross), y: lerp(-0.9, 0.9, s.cross) } : { x: lx, y: ly };
    const yaw = clamp(A.yaw((p.yaw + look.x * 0.4 + 0.5 * l3) * (1 - lean), t, cut), -1.2, 1.2);
    const [ox, oy, or] = p.orb, orb = { x: lerp(0, ox, down) + tr(8) + 14 * l3 * down, y: lerp(-538, oy + breath * 2 - 8 * l3, down) + lift * (dark ? 0 : 1), r: lerp(365, or, down), a: a + (dark ? p.tilt * 0.5 : 0) };
    /* round one: hands go where the world goes. round two: one of them has the world, and the other one is free */
    const ca = Math.cos(a), sa = Math.sin(a), rest = TITAN.rest, hands = [0, 1].map((i) => {
      const d = i ? 1 : -1, own = i ? p.right : p.left, h = two ? (i ? rest.right : rest.left) : own, there = two ? own : i ? MAD.right : MAD.left, loose = clamp(p.free[i]), dy = h[1] + 538, X = lerp(h[0] * ca - dy * sa, h[0], loose), Y = lerp(-538 + h[0] * sa + dy * ca + lift, h[1], loose), l = i ? 14 * l3 : 0;
      return [lerp(X, there[0] + l, down) + tr(3 + i), lerp(Y, there[1] + breath * 2 - 8 * l3, down) + tr(5 + i), lerp(h[2] + a * (1 - loose), there[2] + orb.a * 0.4 * i, down)].map((v, n) => lerp(v, [d * (dark ? 246 : 208) + tr(3 + i), -168 + d * 6 + Math.sin(t * 2.2 + i) * 3 + tr(5 + i), -0.1 * d][n], clamp(p.up)));
    });
    { const u = down * F.below(orb.y, or + 14); orb.y += u; hands[1][1] += u; }      // his world goes up as high as the window is, and no higher: on a narrow phone it was half gone behind the bar
    const fy = lerp(-118, FACE_Y, down), hy = fy + p.y + breath * 1.6 + tr(2) - lean * 4 + 9 * l3 * (1 - down), jig = clamp((A.jowl(hy, t, cut) - hy) * 0.9, -20, 20);
    const since = A.pose.since, nap = A.pose.own && !cut && since < 0.16 ? Math.sin(since / 0.16 * Math.PI) : 0, hop = Math.max(0, A.hop(p.isle.hop + 26 * blow + 3 * s.beat, t, cut)), gust = clamp((hop - A.palm(hop, t, cut)) * 0.03 + 0.1 * Math.sin(t * 0.8) - 0.25 * l3, -1, 1);
    return (A.r = { p, cut, calm, blow, k, dark, down, lean, l1, l2, l3, breath, tr, a, look, yaw, orb, hands, jig, nap, hop, gust, me: { x: p.x + 16 * (1 - down) * (1 - p.flat) + tr(1) + 18 * l3 * (1 - down), y: hy, k: lerp(1, 1.04, down) } });
  }
  function boss(g, t, s) {
    s = leaving(s, t); const r = bear(s, t), { p, calm, blow, dark, down, lean, orb, hands, me, breath } = r;
    g.save(); g.beginPath(); g.rect(-560, -720, 1120, 760); g.clip(); if (p.sink) g.translate(0, p.sink); if (Stage.view.side) g.translate(0, -0.45 * clamp(6 - Stage.view.b, 0, 60)); if (blow) g.translate(noise1(t * 40, 6) * 11 * blow * calm, 8 * blow);       // from here down it is your desk. On a phone that lies across, their window ends above it, and he stands a little taller: his mouth is part of it
    // ---- the back that holds everything
    at(g, 0, 40, r.a * 0.4, 1, () => { g.translate(0, -40 + breath * 2 - down * 36 + p.lift * 0.12 * (1 - down)); const night = dark && p.doze < 0.5; if (Stage.view.r + 50 > A.wide || Math.abs(r.a) > 0.35) A.humps.live(g, night ? 1 : 0); else A.humps[night ? 1 : 0].draw(g); });
    const arms = () => { arm(g, hands[0], -1, down); if (!dark) arm(g, hands[1], 1, down); }; if (dark) arms();
    // ---- the face, and what is on top of it. In round one the arms come up in FRONT of his ears: behind them a hand was a hand with nobody on it
    face(g, t, s, r); if (!dark) arms();
    const scrawl = () => { const sq = (dark ? p.squash * 0.4 : p.squash) + blow * 0.1; if (BT.Doodles) at(g, me.x, me.y, p.turn + lean * 0.05, me.k * (1 + sq * 0.36), () => BT.Doodles.draw(g, t, { eyes: [[-56 + r.yaw * 6, 0, 28], [60 + r.yaw * 6, -2, 30]], mouth: [r.yaw * 6, 82, clamp(p.mouth.w * 0.85, 34, 60)], chin: [0, 122 + Math.max(0, p.mouth.open - 34) * 0.9], brow: [0, -92, 52], top: [0, -118, 100, 70], k: 1.35 }), me.k * (1 - sq)); };
    if (dark) { scrawl(); globe(g, r); arm(g, hands[1], 1, down, true); } else {
      at(g, orb.x + p.roll[0], orb.y + p.roll[1], orb.a, orb.r / 365, () => { A.globe.draw(g); greg(g, t, lean); });
      for (let i = 0; i < 6; i++) { const w = t * 0.62 + i * 0.37, u = w % 1, x = hash(i * 7 + Math.floor(w)) * 220; if (i > (p.shake + 1.5 * r.l3) * 1.3 || p.doze > 0.2 || p.roll[0] > 4) continue; at(g, x, orb.y + Math.sqrt(365 * 365 - x * x) - 12 + u * u * 240, t * 5 + i, 0.9 * (1 - u * 0.4), () => W.crumb.draw(g)); }       // that was Belgium
      scrawl();      // the forehead is behind the ocean, so that is where the rest of it goes
    }
    hand(g, t, r, hands[0], -1); hand(g, t, r, hands[1], 1); if (!dark && !down) { wrist(g, hands[0], -1, down); wrist(g, hands[1], 1, down); }
    g.restore();
  }
  /* shoulder, elbow, hand. On a narrow phone he keeps his elbows in, or there would be two hands and no arms */
  function bones(h, d, down) {
    const r = Stage.view.r, sx = d * lerp(Math.min(236, r - 10), 380, down), sy = lerp(66, 20, down), ex = d * lerp(Math.min(300, r + 24), Math.min(330, r + 70), down), ey = lerp(-62, -40, down), wx = h[0] - Math.sin(h[2]) * 26, wy = h[1] + Math.cos(h[2]) * 34;
    // a hand that comes down takes its elbow with it: a forearm is never shorter than the one he stands there with, or it folds up into splinters
    const long = Math.hypot(Math.abs(ex) - 205, 91), dip = Math.max(0, wy + Math.sqrt(Math.max(0, long * long - (ex - wx) * (ex - wx))) - ey) * (1 - down); return { sx, sy: sy + dip, ex, ey: ey + dip, wx, wy, low: clamp(dip / 50) };
  }
  /* his shadow lies on one side of an arm from end to end, the one away from the light. A piece at a time: where the arm folds, one long shape would have a hole in it */
  function dusk(g, s, N, off, color = C.ink, far = 0.53, sd = 0) {
    const n = s.length, twisted = [], turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); g.fillStyle = color; g.beginPath();
    for (let i = 0; i + 1 < n; i += 2) { const j = Math.min(n - 1, i + 2), P = (k, v) => [s[k][0] - N[k][0] * s[k][2] * v, s[k][1] - N[k][1] * s[k][2] * v], a = P(i, off), b = P(j, off), c = P(j, far), d = P(i, far), one = turn(a, b, c), two = turn(a, c, d); if (one * two <= 0) { twisted.push([a, b, c, d]); continue; } const q = one < 0 ? [d, c, b, a] : [a, b, c, d]; q.forEach((v, k) => k ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.closePath(); }          // all of them the same way round, so that where two lie on each other neither makes a hole
    /* and its edge is combed. Every wedge has its own number along the arm (that is what `per` is for), so that none of them hops when he stretches. They run the same way round as the pieces and go into the same fill */
    if (sd) for (let i = 1, P = (k, v) => [s[k][0] - N[k][0] * s[k][2] * v, s[k][1] - N[k][1] * s[k][2] * v]; i + 6 < n; i += 3) { const l = 0.1 + 0.2 * Math.abs(hash(i * 7 + sd)), a = P(i, off + 0.03), b = P(i + 3, off + 0.03), t = P(i + 5, off - l), u = P(i + 2, off - l * 0.45), v = P(i + 3, off - l * 0.2), way = turn(a, t, b) > 0; const q = way ? [a, u, t, v, b] : [b, v, t, u, a]; g.moveTo(q[0][0], q[0][1]); g.quadraticCurveTo(q[1][0], q[1][1], q[2][0], q[2][1]); g.quadraticCurveTo(q[3][0], q[3][1], q[4][0], q[4][1]); g.closePath(); }
    g.fill(); for (const q of twisted) { g.beginPath(); q.forEach((v, k) => g.lineTo(v[0], v[1])); g.closePath(); g.fill(); }      // where the elbow is sharp a piece crosses itself: in one path with the others it would cut a hole
  }
  function arm(g, h, d, down, over) {
    const { sx, sy, ex, ey, wx, wy, low } = bones(h, d, down);
    tube(g, [[sx, sy, 150], [lerp(sx, ex, 0.62), lerp(sy, ey, 0.5), 146], [ex, ey, 118], [lerp(ex, wx, 0.55) + d * 6, lerp(ey, wy, 0.55), 92], [wx, wy, 62]], C.hot, { w: [2.4, 6], ink: C.ink, per: 12, inside: (c, u, n) => {
      const ink = over ? 0.12 : d < 0 ? 0.16 : lerp(0.02, 0.24, low), P = (k, v, w) => [u[k][0] - n[k][0] * u[k][2] * v, u[k][1] - n[k][1] * u[k][2] * v, w]; dusk(c, u, n, ink - 0.17, DIM.hot, ink + 0.05, 5 + d); dusk(c, u, n, ink, C.ink, 0.53, 11 + d);
      F.lines(c, [[26, 32, 39, -0.16], [29, 34, 41, -0.3]].map(([a, b, e, v]) => [P(a, v, 0.6), P(b, v - 0.03, 4.4), P(e, v + 0.06, 0.6)]), C.ink);      // what it costs to hold it
    } });
  }
  /* the two edges of the wrist, over the seam between hand and arm, so that the outline runs through from the thumb to the elbow */
  function wrist(g, h, d, down) {
    const { ex, ey } = bones(h, d, down), c = Math.cos(h[2]), n = Math.sin(h[2]), P = (x, y, w) => [h[0] + (c * x - n * y) * 1.14, h[1] + (n * x + c * y) * 1.14, w], b = P(0, 30), q = Math.atan2(ey - b[1], ex - b[0]), X = [b[0] + Math.cos(q) * 30, b[1] + Math.sin(q) * 30], nx = -Math.sin(q), ny = Math.cos(q);
    for (const e of [-1, 1]) line(g, [P(e * 27, 6, 1.4), P(e * 29, 24, 3.8), [X[0] - e * nx * 39, X[1] - e * ny * 39, 1.2]], C.ink);
  }
  /* The back of a hand (one sees the nails), wrist at 0,0, fingers up, so the thumb points away from him, and there is no ball of the thumb to be seen. They are as sunburnt as the rest of him, in every round.
     One silhouette: first all of it in ink, then all of it in skin, so there is no seam where a finger grows out */
  /* The ball in round two: he has got it the way a handball player has his, spread fingers over the front of it and the thumb round the other side. bend(x, y) takes a point of the flat hand and lays it on the
     ball: near the middle it stays where it is, further out it goes round, so that every tip ends just over the edge. on 0..1 how much of the ball he has got: it comes and goes with the ball, nobody has to say so */
  function lying(r, h) {
    const { orb: o, p, blow } = r, sx = 1 + p.squish * 0.55, sy = 1 - p.squish - 0.05 * blow, c = Math.cos(h[2]), n = Math.sin(h[2]), a = Math.cos(o.a), b = Math.sin(o.a), on = r.dark ? 1 - smooth(10, 44, Math.hypot(h[0] - o.x - 0.24 * o.r, h[1] - o.y - 0.6 * o.r)) : 0;
    const bend = (x, y, q = 0) => {
      const X = h[0] + (c * x - n * y) * 1.14 - o.x, Y = h[1] + (n * x + c * y) * 1.14 - o.y, u = (a * X + b * Y) / sx, v = (a * Y - b * X) / sy, far = Math.hypot(u, v) || 1, w = Math.min(far / o.r, 1.5), k = lerp(1, (o.r + 11) * Math.sin(w) / far, on), U = u * k * sx, V = v * k * sy, P = a * U - b * V + o.x - h[0], Q = b * U + a * V + o.y - h[1];
      if (q) return [Math.atan2(V, U) + o.a - h[2], lerp(1, Math.cos(w), on)]; return [(c * P + n * Q) / 1.14, (c * Q - n * P) / 1.14];
    };
    return { on, bend };
  }
  const DIGIT = [[27, -58, 24, 60, 0.17], [8, -67, 25, 70, 0.0], [-12, -65, 24, 63, -0.17], [-30, -52, 20, 47, -0.37]];
  function hand(g, t, r, h, d) {
    const p = r.p, walk = (i) => (p.drum > 0.5 && d > 0 ? Math.max(0, Math.sin(t * 8 - i * 1.1)) * 0.4 : Math.max(0, Math.sin(t * 1.7 + d + i * 0.8) - 0.7) * 0.6 * (1 - r.lean)), pull = clamp(0.35 + p.shake * 0.3 + r.l3), curl = lerp(r.dark && d < 0 ? p.fist : p.curl, 0.5, r.l3);
    const { on, bend } = d > 0 ? lying(r, h) : { on: 0 }, lay2 = (q) => (on ? q.map(([x, y, w]) => { const v = bend(x, y); return [v[0], v[1], w]; }) : q);
    at(g, h[0], h[1], h[2], d * 1.14, () => {
      const D = DIGIT.map(([x, y, w, l, a], i) => { const c = clamp(curl * (0.8 + 0.2 * i) + walk(i), 0, 1), k = l * lerp(1 - 0.62 * c, 1.32 - 0.3 * c, on), q = a * p.spread + 0.05, sn = Math.sin(q), cs = Math.cos(q), bow = (i - 1.2) * -1.6 * (1 - c) + 2; return { w, c, q, pts: lay2([[x - sn * 16, y + cs * 16, w * 1.02], [x + sn * k * 0.42 + bow, y - cs * k * 0.42, w * 1.04], [x + sn * k * 0.8 + bow, y - cs * k * 0.8, w * 0.95], [x + sn * k + bow * 0.4, y - cs * k, w * 0.86]]), tip: on ? bend(x + sn * k, y - cs * k, 1) : null }; });
      const a = p.thumb, ux = Math.cos(a), uy = Math.sin(a), far = 48 + 12 * on, T2 = lay2([[12, -12, 30], [34, -24, 27], [34 + ux * 27, -24 + uy * 27, 24], [34 + ux * far, -24 + uy * far - 2, 20]]), P1 = [[0, 14, 52], [0, -6, 58], [-1, -34, 73], [0, -50, 70]], P2 = [[0, 34, 50], [0, -6, 58], [-1, -34, 73], [0, -50, 70]];
      tube(g, P1, C.ink, { w: [2.4, 5.4], ink: C.ink, blunt: 0.36 }); for (const f of D) tube(g, f.pts, C.ink, { w: [2.2, 5.2], ink: C.ink, blunt: 1.1 }); tube(g, T2, C.ink, { w: [2.2, 5.2], ink: C.ink, blunt: 1.15 });
      tube(g, P2, C.hot, { w: [0, 0], blunt: 0.36 }); for (const f of D) tube(g, f.pts, C.hot, { w: [0, 0], blunt: 1.1 }); tube(g, T2, C.hot, { w: [0, 0], blunt: 1.15 });
      D.forEach((f, i) => {
        const [b, m, , e] = f.pts; if (i < 3) { const z = D[i + 1].pts, lap = (k) => z[k][0] + z[k][2] / 2 - f.pts[k][0] + f.pts[k][2] / 2, o0 = lap(0), o1 = lap(1), u = o1 < 0 && o0 > 0 ? Math.min(1, o0 / (o0 - o1)) : 0.9, mid = (k) => (f.pts[k][0] - f.pts[k][2] / 2 + z[k][0] + z[k][2] / 2) / 2, up = (v, w) => [lerp(mid(0), mid(1), v), lerp(b[1] + z[0][1], m[1] + z[1][1], v) / 2, w], wx = (b[0] + z[0][0]) / 2, wy = Math.min(b[1], z[0][1]); line(g, [up(u + 0.34, 1), up(u, 3.8), [wx, wy - 10, 4.8], [wx * 0.9, wy + 10, 0.8]], C.ink); }       // from where two fingers part, and a little further
        const away = smooth(0.56, 0.74, f.c) * (1 - on); if (away < 0.9) nail(e[0] + Math.sin(f.q) * away * 7, e[1] - 2 * (1 - on) - away * 7, f.q, f.tip, f.w * 0.37, f.w * 0.5 * (1 - 0.6 * away));       // a finger that folds away from us takes its nail along
      });
      /* the light comes from the left here as well: one side of every finger and the heel of the hand are in the shade. Sinews, because it is heavy */
      const sh = (q, k, w) => [q[0] + d * q[2] * k, q[1], q[2] * w]; F.lines(g, D.map(({ pts: [b, m, n, e2] }) => [[b[0] + d * b[2] * 0.2, b[1] + 4, 1], sh(m, 0.33, 0.36), sh(n, 0.34, 0.34), [e2[0] + d * e2[2] * 0.3, e2[1] - 2, 1]]), DIM.hot);
      if (!on) { const w = d > 0 ? [[28, -6], [20, 0], [14, 8], [18, 16], [11, 22], [17, 27], [13, 38], [24, 34], [25, 12]] : [[-35, -50], [-25, -46], [-28, -28], [-16, -8], [-19, 6], [-11, 14], [-16, 22], [-9, 38], [-24, 34], [-25, 12], [-28, -6]]; g.beginPath(); w.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fillStyle = DIM.hot; g.fill(); }
      F.lines(g, [0, 1, 2].map((i) => { const a = D[i].pts[0], b = D[i + 1].pts[0], x = (a[0] + b[0]) / 2, y = Math.min(a[1], b[1]); return [[x * 0.84, y + 15, 0.5], [x * 0.66, y + 31, 2 + 2 * pull], [x * 0.5, y + 50, 0.5]]; }), C.ink);
      const e = T2[3]; nail(e[0] + 1, e[1], a + Math.PI / 2, on ? bend(34 + ux * far, -24 + uy * far, 1) : null, 7.6, 10.4);
      /* on the ball a nail goes round with its finger: we see it from the side, and it is short */
      function nail(x, y, q, tip, w, l) { const s2 = tip ? lerp(1, 0.62, on) : 1; at(g, x, y, tip ? lerp(q, tip[0] + Math.PI / 2 - (tip[0] > 0 && q < 1 ? TAU : 0), on) : q, 1, () => { dot(g, 0, 0, w, l * s2, C.ink); dot(g, 0, 0.6 * s2, w - 2, l * s2 - 2.2, C.pale); }); }
    }, 1.14);
  }
  function face(g, t, s, r) {
    const { p, lean, dark, me: f, yaw, look, l2, l3, blow } = r, here = s.mood === 'idle' && !s.calm && !dark ? (1 - lean) * (1 - r.l1) : 0, sat = itchAt(t) * here, tw = p.nose + sat * Math.sin(t * 13) * (Math.sin(t * 2.3) > -0.2 ? 1 : 0), sq = (dark ? p.squash * 0.4 : p.squash) + blow * 0.1;
    at(g, f.x, f.y, p.turn + lean * 0.05 + 0.06 * l3, f.k * (1 + sq * 0.36), () => {
      for (const d of [-1, 1]) { at(g, d * 172 - yaw * 4, -84, d * (0.25 + 0.03 * Math.sin(t * 2 + d)) - r.jig * 0.008 * d, d * 1.02, () => A.hair[dark && d > 0 ? 1 : 0].draw(g), 1.02); at(g, d * 168 - yaw * 6, -22, d * (0.1 + 0.06 * Math.max(0, Math.sin(t * 1.3) - 0.8)) + r.jig * 0.012 * d, d, () => A.eared[d > 0 ? DIM.hot : C.hot].draw(g), 1); }
      const drop = Math.max(0, p.mouth.open + s.talk * 12 - 34) * 0.9, jaw = (x, y, o) => { const k = smooth(40, 118, y), q = smooth(10, 100, y); o[0] = x * (1 - drop * 0.0012 * k + r.jig * 0.004 * q); o[1] = y + drop * k + r.jig * q; };
      A.face.draw(g, C.hot, C.ink, jaw); A.face.within(g, () => { (dark ? A.half2 : A.half).fill(g, DIM.hot, jaw); g.save(); g.translate(yaw * 5, 0); A.shades.fill(g, C.pale); (dark ? A.shadesDim2 : A.shadesDim).fill(g, DIM.pale); g.restore(); (dark ? A.night2 : A.night).fill(g, C.ink, jaw); A.gleam.fill(g, C.pale, jaw); }, jaw);
      g.save(); g.translate(yaw * 6, 0); A.lids.fill(g, C.ink); if (sq < 0.2) A.cheeks.fill(g, C.ink, jaw);
      const nx = lerp(look.x, 0, sat), ny = lerp(look.y, 0.62, sat), shut = lean > 0.1 || sat > 0.5 || p.glad > 0.5 || p.cross || s.mood === 'hurt' || s.mood === 'dying' ? 0 : Math.max(F.blink(t, 3.3), blow > 0.4 ? 0.8 : 0, r.nap), paint = { fill: C.pale, hi: C.pale, ink: C.ink, vein: C.hot, skin: C.pale, shut: C.hot, lash: C.ink };
      for (const [i, x, y, z] of [[0, -56, 0, 25], [1, 60, -2, 29]]) {
        const cross = sat * (i ? -0.85 : 0.85) + p.flat * (dark ? 0 : i ? 0.7 : -0.35), pop = sq > 0.2 && !dark, wince = shut < 0.5 && !pop && p.lid[i] < 0.9 && (sq > 0.05 || s.mood === 'hurt') && s.mood !== 'attack' && s.mood !== 'crossed' && s.mood !== 'idle' ? (i ? -1 : 1) : 0;
        if (pop) { g.save(); g.translate(x * 1.16, y); g.scale(1.05, 1.05 * (1 + sq * 0.36) / (1 - sq)); g.translate(-x, -y); } if (!wince && p.lid[i] < 0.9) dot(g, x, y, z + 6.4, z + 5.8, C.ink);
        eyeball(g, { x, y, r: z, wince: dark && s.mood === 'hurt' && p.lid[i] > 0.9 ? (i ? -1 : 1) : wince, look: { x: lerp(lerp(nx, i ? -1.05 : 1.05, p.cross), 0, lean) + cross, y: lerp(lerp(ny, 0.5, p.cross), 0.3, lean) - p.flat * (dark || i ? 0 : 1.15) }, pupil: p.pupil[i] * (1 - lean * 0.4) * (1 - 0.3 * l2), top: Math.max(lerp(p.lid[i], -0.1, Math.max(l3, l2 * 0.4)) * (1 - lean), shut), bot: Math.max(p.bot[i] * (1 - l3), shut * 0.4), ang: (i ? -1 : 1) * lerp(p.slant, -0.3, l3), glad: p.glad > 0.5 }, paint); if (pop) g.restore();
      }
      const bz = sat * 8, bl = 12 * l3 + 5 * r.l1; brow(g, -56, 0, { up: p.brow[0][0] + bz + bl + s.talk * 3, ang: lerp(lerp(p.brow[0][1], 0, lean), -0.6, l3), s: 1.4 }, C.ink); brow(g, 58, 0, { up: p.brow[1][0] - bz * 0.6 + bl + s.talk * 3, ang: lerp(lerp(p.brow[1][1], 0, lean), -0.65, l3), s: 1.4, flip: -1 }, C.ink); g.restore();
      const m = { ...p.mouth }; m.open += s.talk * 18 * Math.abs(Math.sin(t * 11)); m.grit *= 1 - s.talk * 0.8; if (lean) { m.w += 26 * lean; m.l -= 18 * lean; m.r -= 14 * lean; m.open = lerp(m.open, 20, lean); }
      if (l2 > 0.01) { m.grit = lerp(m.grit, 1, l2); m.w = lerp(m.w, 78, l2); m.l = lerp(m.l, -6, l2); m.r = lerp(m.r, -8, l2); m.skew *= 1 - l2; m.open = lerp(m.open, 24, l2) + Math.sin(t * 31) * l2; m.tooth = lerp(m.tooth, 14, l2); }
      if (sat > 0.3) { m.w = lerp(m.w, 24, sat); m.skew = 0.9; m.l -= 10 * sat; m.open = lerp(m.open, 9, sat); m.grit *= 1 - sat; m.tooth *= 1 - sat; m.low *= 1 - sat; }       // he tries to blow it away
      g.save(); g.translate(yaw * 7, 84 + r.jig * 0.7); F.mouth(g, m, { ink: C.ink, teeth: C.pale, tongue: C.pale, throat: C.ink }, { n: 7, gapAt: m.grit > 0.5 ? undefined : 3 }); if (m.grit > 0.5) clench(g, m, C.ink); g.restore();
      at(g, tw * 4 + yaw * 11, -Math.abs(tw) * 3 + r.jig * 0.25, tw * 0.07, 0.7, () => { A.nose.draw(g, C.hot, C.ink); shade(g, A.nose, () => A.noseSh.fill(g, C.ink)); A.nares.fill(g, C.ink); A.zinc.draw(g, C.pale, C.ink); }, 1);
      if (dark) at(g, 0, -84, Math.sin(t * 1.1) * 0.02 - r.jig * 0.004, 1.06, () => A.mop.draw(g));
      sweat(g, t, p.sweat * (1 - lean), C.pale, C.ink, 118, -20); bead(g, t, l2, C.pale, C.ink, -128, -44, 112);
    }, f.k * (1 - sq));
  }
  /* here be Greg. One serpent, unbothered, in all that sea */
  function greg(g, t, hide) {
    const u = t % 6.4, dive = Math.max(hide > 0.05 ? 1 : 0, u > 5.4 ? Math.sin((u - 5.4) * Math.PI) : 0), y = 278 + dive * 34, w = (i) => Math.sin(t * 2.2 - i * 0.9) * 3;
    g.save(); g.translate(18, 284); g.scale(1.6, 1.6); g.translate(0, -284); g.save(); g.beginPath(); g.rect(-130, 180, 240, 104); g.clip();
    for (const [x, r] of [[34, 10], [8, 13], [-22, 15]]) { const q = y + 6 + w(x * 0.1); line(g, [[x - r, q + 14, 12], [x - r * 0.6, q - r * 0.7, 14], [x + r * 0.6, q - r * 0.7, 14], [x + r, q + 14, 12]], C.ink); line(g, [[x - r, q + 14, 6], [x - r * 0.6, q - r * 0.7, 8], [x + r * 0.6, q - r * 0.7, 8], [x + r, q + 14, 6]], C.accent); }
    const hy = y - 14 + w(6); line(g, [[-50, y + 20, 15], [-54, hy + 6, 15], [-66, hy, 16], [-82, hy + 4, 10]], C.ink); line(g, [[-50, y + 20, 9], [-54, hy + 6, 9], [-66, hy, 10], [-81, hy + 4, 5]], C.accent); dot(g, -65, hy - 5, 4.6, 4.6, C.ink); dot(g, -65, hy - 5, 3.2, 3.2, C.pale); dot(g, -66 + Math.sin(t * 0.8) * 1.2, hy - 5, 1.5, 1.7, C.ink);
    g.restore(); line(g, [[-104, 284, 0.6], [-60, 281, 3.4], [10, 283, 3.8], [58, 281, 0.6]], C.ink); g.restore();
  }
  /* round two: it was only ever as big as he made it look */
  function globe(g, r) {
    const { p, orb: o, blow, breath } = r, sy = 1 - p.squish - 0.05 * blow, sx = 1 + p.squish * 0.55, k = o.r / 146 * (1 + breath * 0.006);
    at(g, o.x, o.y, o.a, k * sx, () => A.orb.draw(g), k * sy);
  }

  /* ================================================================ ISLE
     Both his hands are busy. What holds the page is a piece that came off the world: one volcano and a flag, because he had been there first. It stands in the
     paper as if the paper were the sea, and when your thumb comes near it goes under.
     Its own space: 0,0 is the middle of the shore, on the page's edge. What is below 0 lies on the page, so there is not much of that.
       heat 0..1 how close it is to going off    blow 0..1 the fountain    under 0..1 how deep    hop it has been thrown up    gust the flag leans    fire 1 round two    puff how much it smokes */
  const SHORE = { x: 66, y: -3, k: 0.94 }, CRATER = [-3, -90];
  function buildIsle() {
    seed(116000); const I = (A.isle = {});
    I.cone = form('-80,16! -60,-16 -46,-46 -33,-84! -23,-93 -11,-87 1,-95 13,-89 26,-85! 41,-48 60,-14 86,16! 42,24 -36,24', { w: [2.4, 8], shade: 0.7, rough: 1.1 });
    I.dark = comb(blot('12,-104! 24,-58! 17,-40! 42,34! 120,34! 100,-104!'), feather('16,-90 24,-58 18,-40 30,0 42,30', { n: 12, len: [6, 22], w: 7, dir: 2.5, flat: 1 })); I.half = blot('-4,-104! 6,-62! -6,-42! 12,-6! 6,34! 60,34! 60,-104!', { rough: 1 });
    I.gully = all(['-22,-82,1 -34,-54,4.4 -52,-20,1', '-6,-84,1 -14,-48,5 -30,-14,1', '-40,-40,1 -52,-18,3.4 -66,2,.8'], brush, { rough: 0.8 });
    I.snow = form('-50,-46! -31,-90! -11,-96 12,-96 28,-90! 50,-40! 32,-58! 20,-28! 2,-56! -14,-30! -26,-58! -40,-38!', { w: [2, 4] });
    I.beach = form('-108,14 -98,-2 -70,-10 -20,-12 40,-11 84,-6 106,8 107,20 90,29 46,35 -6,37 -58,34 -94,27', { w: [2.6, 6.5], shade: 1.2, rough: 1 });
    I.shade = blot('20,-20! 50,8 30,24 -40,42! 120,50! 120,-20!');
    I.wood = form('-98,12 -94,0 -82,-10! -76,-22 -64,-12! -56,-26 -42,-10! -30,-18 -20,-7! -8,-14 6,-6! 16,-18 30,-6! 42,-22 56,-7! 68,-18 82,-3! 96,8 93,16 66,24 10,27 -50,25 -86,20', { w: [2, 5.4], shade: 1.1, rough: 0.8 });
    I.woodSh = comb(blot('-110,24! -50,18 10,16 60,4 110,-10! 120,50! -110,50!'), feather('-90,20 -50,18 10,16 60,4 98,-6', { n: 26, len: [6, 17], w: 8, dir: -1.9, flat: 1 })); I.woodHalf = blot('-90,2! -70,-4 -52,-10! -46,0 -30,-6! -20,4 -4,-2! 8,2 22,-16! 34,2 46,-14! 56,0 74,-12! 78,4 96,-4! 110,40! -100,40!', { rough: 1 });

  }
  function isle(g, t, q, k) {
    const I = A.isle, calm = Stage.calm ? 0 : 1, down = k.under * 150, z = SHORE.k; if (k.under > 0.985) return;
    at(g, q.x, q.y, 0, z, () => {
      const wet2 = k.under > 0.02, part = (yb, rx, ry, fn) => { if (!wet2) return fn(); g.save(); g.beginPath(); g.moveTo(-200, -360); g.lineTo(200, -360); g.lineTo(200, yb); g.lineTo(rx, yb); g.ellipse(0, yb, rx, ry, 0, 0, Math.PI); g.lineTo(-200, yb); g.closePath(); g.clip(); fn(); g.restore(); };       // cut off where the water stands
      if (wet2) { const w = 1 - Math.pow(clamp((k.under - 0.6) / 0.4), 2); dot(g, 2, 17, 114 * w, 25 * w, C.ink); dot(g, 0, 15.6, 106 * w, 20 * w, C.deep); if (w > 0.3) for (const [y, l] of [[12, 50], [22, 34]]) line(g, [[-l * w - 6, y, 0.6], [0, y + 4 * w, 3.6 * w], [l * w, y - 1, 0.6]], C.pale); }
      else dot(g, 12, 23, 112, 23, C.ink);
      g.translate(noise1(t * 34, 3) * 2.6 * k.heat * calm, -k.hop); if (k.hop > 1) g.rotate(Math.sin(k.hop * 0.13) * 0.05);
      const low = (fn) => { g.save(); g.translate(0, down); fn(); g.restore(); };
      part(16, 106, 19, () => low(() => { I.beach.draw(g, C.pale, C.ink); I.beach.within(g, () => I.shade.fill(g, DIM.pale)); }));
      if (k.puff * (1 - k.under) > 0.03 || k.blow > 0) part(16, 80, 10, () => low(() => { smoke(g, t, k); fountain(g, t, k); }));
      part(14, 82, 10, () => low(() => { I.cone.draw(g, C.deep, C.ink); I.cone.within(g, () => { I.half.fill(g, DIM.deep); I.gully.fill(g, C.ink); if (k.fire < 0.5) I.snow.draw(g, C.pale, C.ink); }); shade(g, I.cone, () => I.dark.fill(g, C.ink)); lava(g, t, k); crater(g, t, k); }));
      part(12, 200, 0.1, () => low(() => { g.save(); g.beginPath(); g.rect(-220, -400, 440, 408); g.clip(); at(g, 64, 22, 0.05 + k.gust * 0.2, 0.72, () => banner(g, t, 1, clamp(k.gust * 1.6), 4.2 + 5 * k.heat, C.pale, C.ink, 1.4, -1)); g.restore(); }));
      part(14, 98, 15, () => low(() => { I.wood.draw(g, C.accent, C.ink); I.wood.within(g, () => I.woodHalf.fill(g, DIM.accent)); shade(g, I.wood, () => I.woodSh.fill(g, C.ink)); }));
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
      const w = t * sp + i / n, u = w % 1, id = Math.floor(w) * 7 + i, z = rate * (0.55 + 0.45 * Math.abs(hash(id))) * (bad ? 1.4 : 1), r = (5 + 15 * Math.pow(u, 0.7)) * z * (1 - Math.pow(u, 5)), x = CRATER[0] + Math.sin(u * 5 + id) * 7 * u - u * 24 + k.gust * 30 * u, y = CRATER[1] - 6 - u * 74; if (r < 4) continue;
      const lump = (d, c, q = 1, ox = 0, oy = 0) => { g.fillStyle = c; g.beginPath(); for (const [a, b, s] of [[0, 0, 1], [-0.8, 0.25, 0.7], [0.75, 0.2, 0.75], [0.1, -0.7, 0.66]]) { g.moveTo(x + a * r * q + s * r * q + d + ox, y + b * r * q + oy); g.arc(x + a * r * q + ox, y + b * r * q + oy, s * r * q + d, 0, TAU); } g.fill(); };
      lump(3.4, C.ink); lump(0, bad ? C.hot : C.pale); if (bad) lump(0, C.ink, 0.8, r * 0.34, -r * 0.2);
    }
  }
  /* everything it had been holding back: five jets, one of them serious. Black, hot, pale */
  const JETS = [[-78, 0.58, 13], [74, 0.62, 14], [-42, 0.86, 18], [40, 0.92, 19], [-3, 1.08, 27]];
  function fountain(g, t, k) {
    if (k.blow < 0.02) return; const [x, y] = CRATER, h = 158 * k.blow, j = Stage.calm ? 0 : Math.floor(t * 20), P = JETS.map(([dx, f, w], i) => { const a = 1 + 0.13 * hash(i * 7 + j), b = 9 * hash(i * 13 + j); return i === 4 ? [[x, y + 6, w], [x + b * 0.4, y - h * 0.44, w * 0.9], [x + b * 0.8, y - h * 0.84 * a, w * 1.15], [x + b, y - h * 1.3 * a, 1]] : [[x + dx * 0.05, y + 6, w * 0.9], [x + dx * 0.3 + b * 0.5, y - h * f * 0.52 * a, w * 0.86], [x + dx * 0.74 + b, y - h * f * a, w * 1.08], [x + dx * 1.06 + b, y - h * f * a * (0.9 - Math.abs(dx) * 0.0034), w * 0.7]]; });
    for (const [pad, s, c] of [[9, 1, C.ink], [0, 1, C.hot], [0, 0.42, C.pale]]) for (const q of P) { line(g, q.map(([a, b, w], n) => [a, b, (w * s + pad) * (s < 1 && n === 3 ? 0.4 : 1)]), c); if (s === 1 && q[3][2] > 2) dot(g, q[3][0], q[3][1] + 2, q[3][2] * 0.68 + pad * 0.5, q[3][2] * 0.8 + pad * 0.5, c); }
    for (let i = 0; i < 7; i++) { const w = (t * 2.6 + i / 7) % 1, dx = 110 * hash(i * 5 + 3), r = 7 * (1 - w) * k.blow; if (r < 3) continue; F.drop(g, x + dx * w, y - h * (0.5 + 0.9 * Math.sin(w * 2.4)) , r, Math.atan2(w - 0.5, dx * 0.02), C.hot, C.ink); }
  }
  function bossHand(g, t, s) {
    s = leaving(s, t); const r = bear(s, t), i = r.p.isle, u = s.mood === 'attack' ? s.moodT - QUAKE.hit : -1, blow = u > 0 ? Math.min(1, u / 0.05) * (1 - smooth(0.2, 0.46, u)) : 0;
    isle(g, t, corner(SHORE.x, SHORE.y), { heat: clamp(i.heat + 0.25 * r.blow), blow, under: smooth(0, 1, s.lift), hop: r.hop, gust: r.gust, fire: s.enraged > 0.5 ? 1 : 0, puff: i.puff });
  }

  /* ================================================================ PLATES  (page space)
     Every row slides, one left, one right: `dirs` says where to, `far` how many squares. So the warning and the blow belong to the seams between the rows,
     and every row has one arrow on the side where it leaves. */
  const QUAKE = { dur: 1.3, hit: 0.42 };
  const grid = (a) => { const z = a.size, x0 = a.x0 === undefined ? -152 + (336 - z * a.cols) / 2 : a.x0, y0 = a.y0 === undefined ? -z * a.rows / 2 + 8 : a.y0; return { z, x0, y0, x1: x0 + z * a.cols, y1: y0 + z * a.rows }; };
  const dirsOf = (a) => (a.plan && a.plan.dirs) || Array.from({ length: a.rows }, (_, r) => (r % 2 ? 1 : -1));
  /* a split in the paper through these points, and from every bend of it a smaller one runs off into the squares. w: how far it gapes */
  function split(g, q, w, hot) { if (w < 0.6 || q.length < 2) return; const n = q.length - 1, P = (k, pad) => q.map(([x, y], i) => [x, y, (w * k * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, (i + 0.35) / n))) * (0.72 + 0.42 * Math.abs(hash(i * 7 + (y | 0))))) + pad, 1]); g.fillStyle = C.ink; g.beginPath(); for (let i = 1; i < n; i++) { const [x, y] = q[i], h = hash(i * 17 + (y | 0)), u = (i % 2 ? -1 : 1), l = (4 + w * 1.25) * (0.5 + Math.abs(h)), b = 2 + w * 0.2; g.moveTo(x - b, y); g.quadraticCurveTo(x + h * 4, y + u * l * 0.5, x + h * 9, y + u * l); g.quadraticCurveTo(x + h * 6 + b, y + u * l * 0.4, x + b * 1.4, y); g.closePath(); } g.fill(); line(g, P(1, 5), C.ink); if (hot) { line(g, P(0.66, 0), C.hot); if (w > 9) line(g, P(0.22, 0), C.pale); } }
  const seam = (G, y, sd, from, to, n = 11) => { const out = [], i0 = Math.floor(from * n), i1 = Math.ceil(to * n); for (let i = i0; i <= i1; i++) { const u = clamp(i / n, from, to); out.push([lerp(G.x0 - 14, G.x1 + 12, u), y + hash(i * 13 + sd) * G.z * 0.11]); } return out; };
  function arrow(g, x, y, d, k, fill, ink) { if (k < 0.05) return; at(g, x, y, 0, d * k, () => { const P = [[21, 0], [-1, -20], [1, -9], [-17, -11], [-12, 0], [-17, 11], [1, 9], [-1, 20]]; g.lineJoin = 'round'; g.beginPath(); P.forEach((q) => g.lineTo(q[0] + 1, q[1] + 2)); g.closePath(); g.lineWidth = 9; g.strokeStyle = g.fillStyle = ink; g.stroke(); g.fill(); g.beginPath(); P.forEach((q) => g.lineTo(q[0], q[1])); g.closePath(); g.fillStyle = fill; g.fill(); g.fillStyle = ink; g.beginPath(); g.moveTo(-13, 2); g.lineTo(-17, 11); g.lineTo(1, 9); g.lineTo(-1, 20); g.lineTo(8, 11.6); g.lineTo(2, 4); g.closePath(); g.fill(); }, k); }
  /* where row r leaves the page: an arrow, or one behind the other when it goes two squares */
  function leaves(g, a, G, d, r, out, k, fill) { if (k < 0.05) return; const n = a.plan && a.plan.far > 1 ? 2 : 1, z = Math.max(0.74, G.z / 88) * (n > 1 ? 0.76 : 0.94); for (let i = n - 1; i >= 0; i--) arrow(g, (d > 0 ? G.x1 - 10 : G.x0 + 8) + d * (out - i * 25 * z), G.y0 + G.z * (r + 0.5), d, z * k, fill, C.ink); }
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1, G = grid(a), k = Math.max(0.74, G.z / 88);
    for (let r = 1; r < a.rows; r++) split(g, seam(G, G.y0 + G.z * r, r * 31, 0, 1), (near ? 7 + 1.6 * Math.sin(t * 3 + r * 1.7) : 4) * k, near);
    dirsOf(a).slice(0, a.rows).forEach((d, r) => leaves(g, a, G, d, r, Stage.calm ? 2 : 3 + 4 * Math.sin(t * 4.6 + r * 0.5), near ? 1 : 0.8, near ? C.hot : C.accent));
  }
  /* a ragged shape round x, y: n points, half of them at `inn` of the way */
  function rag(g, x, y, rx, ry, color, sd, n, inn = 0.6) { if (rx < 1) return; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i + 0.4 * hash(i * 5 + sd)) / (n * 2) * TAU, q = i % 2 ? inn : 1 + 0.26 * hash(i * 11 + sd); g.lineTo(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q); } g.closePath(); g.fillStyle = color; g.fill(); }
  const attack = {
    dur: QUAKE.dur, hit: QUAKE.hit / QUAKE.dur,
    draw(g, p, a) {
      const t = p * QUAKE.dur, G = grid(a), u = t - QUAKE.hit, calm = Stage.calm, tick = calm ? 1 : Math.floor(t * 20), end = 1 - smooth(QUAKE.dur - 0.34, QUAKE.dur - 0.08, t), D = dirsOf(a).slice(0, a.rows), top = -Stage.view.pageH / 2, z = G.z;
      if (u < 0) {                                                   // the seams gape: something is on its way down
        const k = clamp(t / QUAKE.hit); for (let r = 1; r < a.rows; r++) split(g, seam(G, G.y0 + z * r + (calm ? 0 : noise1(t * 30, r) * 2.4 * k), r * 31, 0, 1), 7 + 4 * k, true);
        D.forEach((d, r) => leaves(g, a, G, d, r, -7 * k, 1, C.hot)); return;
      }
      g.save(); if (!calm) g.translate(noise1(t * 60, 2) * 6 * Math.max(0, 1 - u / 0.4), noise1(t * 60, 5) * 4 * Math.max(0, 1 - u / 0.4));
      const gape = (u < 0.06 ? lerp(10, 26, u / 0.06) : lerp(26, 12, smooth(0.14, 0.44, u))) * end * Math.max(0.66, Math.min(1, z / 84));
      /* the blow itself comes through the top edge: held for as long as he is flat, then gone */
      { const hold = 1 - smooth(0.13, 0.24, u), pop = u < 0.04 ? 0.6 + 10 * u : 1; if (hold > 0.02) { rag(g, 6, top - 2, 222 * pop, 40 * hold, C.ink, 3 + tick % 2, 21, 0.5); rag(g, 6, top - 5, 200 * pop, 25 * hold, C.hot, 3 + tick % 2, 21, 0.5); rag(g, 6, top - 8, 168 * pop, 11 * hold, C.pale, 5 + tick % 2, 17, 0.5); } }
      // and some of the world comes along
      if (u < 0.5) for (let i = 0; i < 9; i++) { const h = hash(i * 23), v = u / 0.5, x = 6 + (i - 4) * 44 + h * 190 * v, y = top - 10 - (150 + 90 * Math.abs(h)) * v * (1 - v) * 1.6 + 130 * v * v, k = (9 + 6 * Math.abs(hash(i * 7))) * (1 - v * v * v), q = i + v * 9 * (h < 0 ? -1 : 1); if (k < 2) continue; for (const [pad, c] of [[3, i % 3 ? C.hot : C.accent], [0, C.ink]]) { g.fillStyle = c; g.beginPath(); for (let j = 0; j < 5; j++) { const a = q + j / 5 * TAU, z = k * (0.8 + 0.3 * hash(i * 5 + j)) + pad; g.lineTo(x + Math.cos(a) * z, y + Math.sin(a) * z); } g.closePath(); g.fill(); } }
      for (let r = 1; r < a.rows; r++) split(g, seam(G, G.y0 + z * r, r * 31, 0, Math.max(0.1, clamp((u - (r - 1) * 0.02) / 0.075))), gape, true);
      // each strip goes its own way
      if (u > 0.03 && u < 0.5) D.forEach((d, r) => { for (let i = 0; i < 2; i++) { const v = clamp((u - 0.03 - i * 0.04) / 0.3); if (v <= 0 || v >= 1) continue; const y = G.y0 + z * (r + 0.3 + i * 0.4), len = z * (1.1 + 0.5 * hash(i + r * 5)), x = lerp(d > 0 ? G.x0 - 30 : G.x1 + 30, d > 0 ? G.x1 + 30 : G.x0 - 30, v); line(g, [[x - d * len, y, 0.8], [x, y, 3 + 5 * Math.sin(v * Math.PI)]], C.ink); } });
      { const k = Math.sin(clamp((u + 0.06) / 0.66) * Math.PI); D.forEach((d, r) => leaves(g, a, G, d, r, 12 * k, (0.4 + 1 * k) * end, u < 0.16 ? C.pale : C.hot)); }
      g.restore();
    },
  };

  /* during the change: somebody has to hold it, and he is standing right there */
  function morphBeat(g, t, p) {
    if (p < 0.19 || p > 0.38) return;
    const y = p < 0.234 ? lerp(-1180, -604, Math.pow((p - 0.19) / 0.044, 1.6)) : p < 0.3 ? -604 + Math.sin((p - 0.234) / 0.066 * Math.PI) * 14 : lerp(-604, -1100, Math.pow((p - 0.3) / 0.08, 2));
    at(g, -20 + noise1(t * 40, 3) * (p > 0.234 ? 4 : 0), y, -0.06 + p * 0.4, 1, () => { g.fillStyle = C.deep; g.fillRect(-300, -160, 600, 224); A.globe.draw(g); });
  }

  function build() {
    L = {}; soaked = 0; dried = -9; born.length = 0; wet.fill(0); buildRoom(); buildRhodes(); buildEdge(); buildAtlas(); buildIsle();
    for (const k in L) if (k !== 'flood' && k !== 'tint' && k !== 'loud') L[k].paint();
    seed(113000);      // Rhodes' pictures are inked from here on: a number of their own, so that nothing drawn before them (the far edge of the world) can move a hair of his
    [...R.sprites, ...K.sprites, ...W.sprites.filter((s) => !W.late.includes(s)), ...A.sprites].forEach((s) => s.bake());
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...R.sprites, ...K.sprites, ...K.late, ...W.sprites, ...A.sprites].forEach((s) => s.free()); R = K = W = A = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.geography = { moods: ['crossed'], sleeve: true, palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat };
})(window.BT = window.BT || {});

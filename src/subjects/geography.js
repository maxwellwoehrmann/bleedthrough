/* TIC TAC GO: Geography. Rhodes, who is not lost, and Atlas, who would like somebody to scratch his nose.

   The parts, in order:
     MOVING   how anybody in here gets from one pose to the next
     WET      how the color comes into the classroom
     ROOM     a wall map, and nothing else on it
     RHODES   poses, then parts, then draw
     EDGE     the world: an old chart with a sea on it, and everything leans when he does
     ATLAS    poses, then parts, then draw. In round two he drops it, and it turns out to have a face
     ISLE     what holds the page, because both his hands are busy
     PLATES   telegraph and attack, in page space
   The echo: hat and globe are the same shape. The ears, the brows, the nose with a stripe of sunblock on it, the gap in the teeth,
   the sunburn that stops at a line, and the flag. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, noise1, seed, merge, form, blot, brush } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner, hash, mix } = F, Stage = BT.Stage;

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
    if (k > 0.7) { const s = d * Math.atan2(wave(0.62) - wave(0.32), w * 0.3); g.save(); g.clip(); at(g, X(0.46), -102 + wave(0.46), s, k, () => say(g, 'MINE', 0, 0, 28, 0, ink, 'Display'), 1); g.restore(); }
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
     Every blow bleeds a little of the subject into the room. It comes in whole shapes, the loudest first, and each of them runs in like wet ink in a fifth of a second:
       1 the sea on the wall   2 the land in it   3 what he wears, and he has been wearing that sun since the holidays   4 the map in his hand, and everything that hangs there   5 the small things   6 last of all him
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
     A wall map. L.room is only the ink, with holes in it. What shows in the holes is painted live underneath, so that it can take color. */
  const DUTCH = -0.05;
  const tilted = (g, fn) => { g.save(); g.translate(0, -180); g.rotate(DUTCH); g.translate(0, 180); fn(); g.restore(); };
  const SHEET = '-430,-342! 430,-340! 430,-31! -430,-34!';
  /* South America, North America, Africa, everything else, and Australia. Where they belong, for once. Madagascar fell off */
  const LAND = ['-300,-230! -254,-236! -222,-206! -178,-172! -194,-134! -226,-98! -258,-38! -278,-104! -314,-180!',
    '-430,-362! -190,-362! -196,-318! -236,-256! -264,-276! -296,-238! -346,-296! -430,-306!',
    '124,-240! 206,-240! 228,-194! 258,-184! 224,-112! 180,-48! 164,-108! 156,-146! 114,-150! 96,-178!',
    '118,-264! 124,-290! 154,-294! 168,-330! 204,-362! 440,-362! 440,-236! 396,-186! 364,-236! 336,-168! 302,-238! 258,-196! 238,-264! 176,-270!',
    '338,-114! 360,-144! 386,-132! 404,-150! 416,-112! 390,-84! 352,-94!'];

  function paintRoom(g, v) {
    const hole = (sh) => { g.globalCompositeOperation = 'destination-out'; sh.fill(g, '#000'); g.globalCompositeOperation = 'source-over'; };
    g.fillStyle = INK; g.fillRect(-500, -520, 1000, 1500);
    tilted(g, () => {
      const m = blot(SHEET); hole(m); g.save(); m.clip(g);
      // the land lies under this. Here is its coast, and the side of it that is in the dark. The very same coast as in buildRoom, line for line
      for (const q of LAND) { const f = form(q, COAST); f.out.fill(g, INK); f.within(g, () => { g.translate(-15, -13); hole(f.inn); }); }
      g.restore();
    });
    g.fillStyle = INK; g.fillRect(-500, 0, 1000, v.b + 20);
  }
  const COAST = { w: [3, 6] };
  function buildRoom() {
    R = { sprites: [], land: LAND.map((s) => form(s, COAST).out), box: [[-320, -240, -170, -30], [-440, -370, -180, -230], [90, -250, 266, -40], [110, -370, 450, -160], [330, -156, 420, -80]] };
    L.room = Stage.crisp(paintRoom);
  }
  function classroom(g, t, s) {
    soak(s, t);
    tilted(g, () => {                                                // what shows through the holes
      g.fillStyle = wet[1] >= 1 ? C.deep : PAPER; g.fillRect(-440, -420, 900, 420); if (wet[1] > 0 && wet[1] < 1) { tide(g, wet[1], [-300, -350, 440, -10]); g.fillStyle = C.deep; g.fill(); }
      R.land.forEach((f, i) => dip(g, f, 2, INK, C.accent, INK, R.box[i]));
    });
    lay(g, L.room);
  }

  /* ================================================================ RHODES
     Head space: 0,0 is between his eyes, which hang at scene -26,-192.
       x y turn size squash   the head                    yaw pitch    where the face points, -1..1: eyes, nose and mouth move over it
       lid bot slant pupil brow mouth   as for any boss: his eyes are round.  glad 1 closed eyes smile   cross 1 they look at the nose
       hat [x, y, turn]       it has a will of its own    crush 0..1 it has been hammered down
       map [x, y, turn]       held 1 his left hand has the edge of it, 0 he has let go and it is behind the desk (y AWAY): one thing at a time      here 0..1 he has turned it over
       hand [x, y] wrist fingers elbow, back 1 we see the back of it      flag 0..1 how far it is open      over 1 the arm crosses the page      stuck 1 the flag is in the page
       slip 0..1 the hand on the page loses it, and goes down behind      grip drum sweat sink lead shoulders gloom: as for any student */
  const CLOSED = { curl: [0.86, 0.9, 0.94, 0.98], spread: 0, thumb: 0.5, tuck: 0.5, lean: 0 };
  const AWAY = 122;
  const KID = {
    rest: {
      x: 0, y: 0, turn: 0.05, yaw: 0, pitch: 0, size: 1, squash: 0, lid: [0.28, 0.08], bot: [0.12, 0.05], slant: 0.06, pupil: [0.36, 0.36], brow: [[-3, 0.2], [14, -0.12]], glad: 0, cross: 0,
      mouth: { w: 40, l: 4, r: -13, top: 3, open: 13, skew: 0.35, tooth: 13, low: 0, grit: 0, tongue: 0, lip: 7 }, puff: 0, hat: [0, 0, 0], gloom: 0, crush: 0,
      map: [40, -25, 0.03], held: 1, here: 0, hand: [206, -58], wrist: -0.42, fingers: CLOSED, elbow: [276, 58], back: 0, flag: 0, pole: 0, over: 0, stuck: 0, slip: 0, grip: 0, drum: 1, sweat: 0, sink: 0, lead: [0, 0, 0], shoulders: 0,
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
      map: [30, AWAY, -0.05], held: 0, hand: track(mt, [[0, [186, -26]], [0.13, [168, 44]], [0.17, [160, 46]], [0.32, [122, -96], 1], [0.5, [126, -84]]]), wrist: -0.12 + Math.sin(t * 5.2) * 0.13 * smooth(0.3, 0.5, mt), fingers: F.hand.fist, elbow: [238, 24], flag: smooth(0.24, 0.4, mt), drum: 0, shoulders: -5,
    }),
    /* He tests the wind. indoors. Or he looks for himself on the map. He is good at both */
    think: (mt, t, s, n) => (n % 2 ? {
      x: 4, y: -2, turn: 0.13, yaw: 0.45, pitch: -0.5, lid: [0.08, 0.22], bot: [0, 0.12], slant: 0, lead: [0.75, -0.75, 0.95], brow: [[17, -0.2], [2, 0.4]], mouth: { w: 17, l: 1, r: -2, top: 2, open: 4, skew: 0.8, tooth: 0, lip: 8 }, hat: [0, 0, 0.03],
      map: [34, AWAY, -0.04], held: 0, hand: [174, -148], wrist: -0.05 + Math.sin(t * 3.1) * 0.09, fingers: F.hand.point, elbow: [240, 12], drum: 2.2,
    } : {
      x: 10, y: 6, turn: 0.02, yaw: Math.sin(mt * 6) * 0.55, pitch: 0.8, lid: [0.3, 0.22], bot: [0.2, 0.16], slant: 0.1, pupil: [0.3, 0.3], lead: [Math.sin(mt * 6 + 0.5) * 0.9, 0.9, 0.95], brow: [[-4, 0.5], [6, 0.1]], mouth: { w: 14, l: 2, r: 1, top: 2, open: 3, skew: -0.6, tooth: 0, lip: 8 },
      map: [38, -76, 0.02 + Math.sin(mt * 6) * 0.03], drum: 2.6, shoulders: -4,
    }),
    /* recalculating */
    rattled: (mt, t) => ({
      x: -4, y: track(mt, [[0, -22], [0.16, -10]]), turn: -0.04 + Math.sin(t * 34) * 0.01, yaw: 0.6 * Math.sin(mt * 8.6) * smooth(0.3, 0.5, mt), lid: [-0.1, -0.1], bot: [0, 0], slant: -0.3, pupil: [0.14, 0.16], lead: [Math.sin(mt * 8.6 + 0.4) * 0.9, 0.2, 0.9 * smooth(0.3, 0.42, mt)], brow: [[26, -0.6], [30, -0.65]],
      mouth: { w: 34, l: 12, r: 10, top: 0, open: 20 + Math.sin(t * 27) * 2, grit: 1, skew: 0, tooth: 12 }, hat: [0, track(mt, [[0, -46], [0.2, -34], [0.42, -14, 1], [0.52, -22], [0.66, -16]]), 0.07], 
      map: [58, AWAY, 0.34], held: 0, hand: [184 + Math.sin(t * 38) * 2.5, -132], wrist: 0.2 + Math.sin(t * 31) * 0.03, fingers: F.hand.open, elbow: [250, 12], sweat: 1, grip: 1, drum: 0, shoulders: -10,
    }),
    /* driven into the ground like a tent peg. the compass has always wanted to be an eye */
    hurt: (mt, t, s) => { const f = kidHit(mt, s), hold = 0.4 + 0.26 * f, z = 1 - smooth(hold, hold + 0.12, mt), u = Math.max(0, mt - hold), b = u ? Math.cos(u * 21) * Math.exp(-u * 7) : 1, up = smooth(hold, hold + 0.1, mt); return {
      x: -10, y: lerp(-2, 22 + 8 * f, b), turn: -0.05 - 0.06 * f * z, squash: (0.13 + 0.11 * f) * b, crush: (0.5 + 0.5 * f) * z, lid: [lerp(0.6, 1, z), lerp(0.2, 1, z)], pupil: [0.2, 0.2], slant: -0.3, brow: [[2, -0.4], [18, -0.5]], mouth: { w: 47 + 8 * f * z, l: lerp(8, 13, z), r: lerp(6, 11, z), top: lerp(0, -8, z), open: lerp(16, 34 + 10 * f, z), grit: 1, skew: 0, tooth: 13 }, hat: [0, lerp(14, 74, z) - 26 * hump(u, 0, 0.1, 0.14, 0.34), lerp(-0.16, 0.03, up)], 
      map: [66, AWAY, 0.24], held: 0, hand: [186, -122], wrist: 0.34 + Math.sin(t * 40) * 0.05 * z, fingers: F.hand.open, elbow: [252, 20], grip: 1, drum: 0, shoulders: 10 * z, lead: [0, 0.3, 0.7],
    }; },
    /* for the first time all year he knows exactly where he is */
    dread: (mt, t) => ({
      x: -34, y: -4, turn: -0.07, yaw: 0.35, lid: [-0.1, -0.1], bot: [0, 0], slant: -0.35, pupil: [0.15, 0.17], brow: [[25, -0.6], [29, -0.65]], mouth: { w: 22, l: 10, r: 9, top: 0, open: 12 + Math.sin(t * 29) * 1.5, grit: 1, skew: 0, tooth: 8 }, hat: [0, -18, 0.05], 
      map: [100 + Math.sin(t * 36) * 1.6, -104, 0.05 + Math.sin(t * 33) * 0.012], here: 1, lead: [0.25, 0.42, 0.7], elbow: [268, 66], sweat: 1, grip: 1, drum: 0, shoulders: -10,
    }),
    windup: (mt, t) => { const k = smooth(0, 0.8, mt), j = Stage.calm ? 0 : k; return {
      x: -10, y: 14, turn: 0.07, pitch: 0.3, size: 1.05, lid: [0.34, 0.32], bot: [0.12, 0.12], slant: 0.46, pupil: [0.18, 0.18], lead: [0, 0.35, 0.5], brow: [[-8, 0.8], [-8, 0.8]], gloom: 1, mouth: { w: 52, l: -6, r: -12, top: 2, open: 24, grit: 1, skew: 0, tooth: 14 }, hat: [0, 14, 0], 
      map: [34, AWAY, 0.02], held: 0, hand: [186 + Math.sin(t * 46) * 1.8 * j, -164 + Math.sin(t * 41) * 1.8 * j], wrist: -0.62, fingers: F.hand.fist, elbow: [250, -20], flag: smooth(0.1, 0.3, mt), grip: 1, drum: 0, shoulders: -10,
    }; },
    /* annexed */
    attack: (mt) => ({
      x: track(mt, [[0, -10], [0.24, 14], [0.33, -18, 1], [1, 0]]), y: track(mt, [[0, 14], [0.24, -18], [0.33, 28, 1], [0.5, 22], [1, 0]]), size: track(mt, [[0, 1.05], [0.24, 1], [0.33, 1.16, 1], [0.5, 1.12], [1, 1]]), turn: track(mt, [[0, 0.07], [0.24, 0.2], [0.33, -0.1, 1], [1, -0.05]]), yaw: track(mt, [[0.24, 0], [0.33, 0.6, 1], [1, 0.1]]),
      lid: [track(mt, [[0.8, 0], [1.05, 0.4]]), track(mt, [[0.8, 0], [1.05, 0.4]])], slant: track(mt, [[0.5, 0.4], [1, 0]]), pupil: [0.18, 0.2], brow: [[track(mt, [[0.5, 0], [1, 12]]), track(mt, [[0.5, 0.7], [1, -0.1]])], [track(mt, [[0.5, 0], [1, 16]]), track(mt, [[0.5, 0.7], [1, -0.1]])]], gloom: track(mt, [[0.2, 1], [0.34, 0]]), mouth: { w: 48, l: track(mt, [[0.5, 2], [1, -8]]), r: track(mt, [[0.5, 0], [1, -12]]), top: track(mt, [[0.5, -6], [1, 0]]), open: track(mt, [[0, 26], [0.24, 34], [0.33, 50, 1], [1, 22]]), tooth: 15, low: track(mt, [[0.5, 7], [1, 0]]), tongue: track(mt, [[0.5, 1], [1, 0]]) }, hat: [0, track(mt, [[0.24, 0], [0.36, -30, 1], [0.6, 4], [0.8, 0]]), 0.05], 
      map: [30, AWAY, 0.05], held: 0, hand: track(mt, [[0, [186, -164]], [0.24, [206, -206]], [0.33, [141, -44], 1], [0.62, [141, -42]], [0.78, [160, -88]], [1.05, [170, -40]]]), pole: track(mt, [[0.24, 0], [0.32, 1, 1]]), wrist: track(mt, [[0, -0.62], [0.24, 0.1], [0.33, -1.12, 1], [0.62, -1.08], [1.05, -0.9]]), fingers: mt < 0.64 ? F.hand.fist : mix(F.hand.fist, F.hand.open, smooth(0.64, 0.74, mt)), elbow: track(mt, [[0.2, [250, -20]], [0.33, [262, -8], 1], [0.62, [262, -4]], [1.05, [256, 30]]]), flag: 1, stuck: smooth(0.32, 0.34, mt), over: mt > 0.3 && mt < 0.84 ? 1 : 0, grip: 1, drum: 0, shoulders: -8,
    }),
    /* that is not a country. that is a square */
    roar: (mt, t) => ({
      x: -6, y: -6 + Math.abs(Math.sin(t * 13)) * -9, turn: -0.15 + Math.sin(t * 6.5) * 0.045, yaw: -0.2, pitch: -0.5, size: 1.04, lid: [1, 1], bot: [0, 0], glad: 1, slant: -0.1, brow: [[15, -0.3], [17, -0.3]], mouth: { w: 56, l: -9, r: -13, top: 0, open: 52 + Math.sin(t * 26) * 7, tooth: 16, low: 0, tongue: 1 }, hat: [0, -14 + Math.abs(Math.sin(t * 13)) * -8, -0.06], 
      map: [30, AWAY, -0.05], held: 0, hand: [186, -118 + Math.sin(t * 13) * 5], wrist: -2.12 + Math.sin(t * 13) * 0.08, fingers: { curl: [0, 0.96, 1, 1], spread: 0, thumb: -0.42, tuck: 0.16, lean: 0 }, back: 1, elbow: [268, -84], grip: 1, drum: 0, shoulders: -10 + Math.abs(Math.sin(t * 13)) * -6,
    }),
    /* Your line goes right across it. He looks at it. He has never been so insulted, and he has been to Customs */
    crossed: (mt, t) => { const j = 1 - smooth(0.1, 0.3, mt), z = track(mt, [[0, 0], [0.1, 1, 1], [0.26, 0.16], [0.36, 0]]); return {
      x: -8 + 34 * z, y: -4 + 20 * z, turn: -0.03 + 0.2 * z, yaw: 0.8 * z, pitch: -0.1 + 0.5 * z, squash: 0.06 * z, lid: [lerp(-0.1, 0.2, 1 - j), lerp(-0.1, 0.02, 1 - j)], bot: [0.14 * (1 - j), 0.05], slant: 0.05, pupil: [0.24, 0.24], cross: 1, brow: [[lerp(10, -5, 1 - j), 0.35], [26, -0.35]], mouth: { w: lerp(30, 13, 1 - j), l: 5, r: lerp(8, 2, 1 - j), top: 1, open: lerp(16, 3, 1 - j), skew: -0.5, tooth: 8 * j, grit: j, lip: 8 }, puff: 1 - j, hat: [24, -8, 0.3], 
      map: [34, AWAY, 0.1], held: 0, hand: [58, -30], wrist: -1.12, fingers: { curl: [0.06, 0.08, 0.12, 0.2], spread: 0.35, thumb: -0.75, tuck: 0.2, lean: 0 }, elbow: [214, 26], sweat: 0, grip: 1, drum: 0, shoulders: -8 + 10 * z,
    }; },
    /* He goes down with it. the salute is excellent. the hat goes last. And then he has to know */
    dying: (mt, t) => { const k = smooth(0.52, 1.35, mt), q = Math.sin(t * 27) * (1 - k), snap = clamp(mt / 0.12), peek = hump(mt, 2.3, 2.5, 3.5, 3.62); return {
      x: 0, y: -8 * snap, turn: 0.04 - 0.05 * k, pitch: -0.3 * (1 - k), lid: [0.1, 0.06], bot: [0.16, 0.16], slant: -0.6, pupil: [0.3, 0.32], lead: [lerp(0.1, Math.sin(mt * 5), peek), lerp(-0.7, 0.4, peek), 0.85], brow: [[24, -0.8], [26, -0.85]], mouth: { w: 25, l: 14 + q, r: 13 - q, top: 0, open: 8 + Math.abs(q) * 2, tooth: 0, grit: 0, tongue: 0 }, hat: [0, 0, 0.02], 
      map: [30, AWAY, 0.1], held: 0, hand: [138, lerp(-120, -222, snap) + 60 * smooth(1.7, 2.1, mt)], wrist: -1.12, fingers: { curl: [0, 0, 0.02, 0.04], spread: 0, thumb: 0.5, tuck: 0.3, lean: 0 }, elbow: [246, -116 + 40 * k + 80 * smooth(1.7, 2.1, mt)], sweat: 0, drum: 0, sink: 250 * k * k - 92 * peek, slip: smooth(0.62, 1.12, mt), shoulders: -6 * (1 - k), crush: 0,
    }; },
  };
  const KID_HOW = { idle: [0.42, 0.05, 1.5], smug: [0.3, 0, 1.2], think: [0.36, 0.09, 1.7], rattled: [0.1, 0, 1.6, 0.4], hurt: [0.05, 0, 0, 0.2], dread: [0.15, 0, 1.6, 0.6], windup: [0.5, 0.12, 1.2], attack: [0.08, 0, 0, 0.2], roar: [0.3, 0.14, 2.2], crossed: [0.05, 0, 0, 0.2], dying: [0.13, 0, 0.6, 0.5] };
  const KID_LATE = { lead: 0, pupil: 0, lid: 0, bot: 0, slant: 0, brow: 0.02, glad: 0.02, yaw: 0.03, pitch: 0.03, x: 0.045, y: 0.045, turn: 0.045, size: 0.045, mouth: 0.05, puff: 0.05, gloom: 0.05, shoulders: 0.08, hand: 0.05, elbow: 0.07, wrist: 0.09, fingers: 0.07, map: 0.05, hat: 0.1, flag: 0.08 };
  const KID_ARMS = { hand: [0.2, -0.1] };
  const kidHit = force(), kidTurn = turns(5.3, 4, 2.4);
  /* the unsettling one: he stops, and so does the needle */
  const kidLean = (t, s) => (s.mood === 'idle' && !s.morph && !s.calm ? F.beat(t, 10.6, 3.2, 0.26, 0.1, 5.7) * (1 - clamp(s.hurt * 2)) : 0);

  const PALE = { fill: PAPER, ink: INK, nail: PAPER, hi: PAPER }, LIT = { fill: C.pale, ink: INK, nail: PAPER, hi: PAPER };
  const HEAD = [-112, -84, 112, 112];
  function buildRhodes() {
    seed(110100); K = { pose: acting(KID, KID_HOW, KID_LATE, KID_ARMS), look: F.gaze(230), sprites: [], late: [], yaw: swing(150, 21), hatY: swing(330, 13), hatA: swing(230, 11), mapY: swing(300, 15), mapA: swing(190, 8), nerve: swing(60, 15), eerie: swing(90, 19), limp: swing(80, 9), strap: swing(140, 7) };
    const bake = (draw, box, o) => { const q = F.sprite(draw, box, o); K.sprites.push(q); return q; };
    /* the second picture of something, for when the color has come. Nobody paints it before that */
    const later = (draw, box, o) => { const keep = BT.Ink.queue, born = keep && keep.born; if (born) keep.born = null; const q = F.sprite(draw, box, o); if (born) keep.born = born; K.late.push(q); return q; };
    K.face = form('-102,-60! -108,-20 -104,14 -98,44 -78,72 -44,92 -6,98 36,94 74,76 98,46 106,14 108,-22 102,-60! 0,-80', { w: [1.6, 5.4], shade: 0.7 });
    K.shade = blot('108,-70! 86,-42! 69,-29! 90,-12 94,18 86,50! 61,65! 69,78! 34,110! 140,120! 140,-70!');       // a corner at the temple and one at the jaw
    K.under = blot('-130,-90! 130,-90! 118,-30! 60,-37 0,-39 -60,-36 -118,-26!');       // the shadow of the brim
    K.gloom = blot('-130,-90! 130,-90! 118,4! 70,14 14,36! -14,36! -70,14 -118,0!');       // and what it does when he means it: it comes down over his eyes and frowns for him
    // he fell asleep on the bus with his sunglasses on. Everything under them stayed the way it was: what the sun got has a clean edge, and that edge is a pair of glasses
    K.red = all(['-126,2! -106,8 -88,25 -64,37 -40,33 -22,16! -22,46! -46,52 -74,64 -100,60 -126,44!', '22,16! 40,35 64,39 88,27 106,8 126,2! 126,44! 100,62 74,66 46,54 22,46!'], blot);
    K.burn = [0, 1, 2, 3, 4, 5, 6, 13, 14, 15, 16, 17, 18].map((i) => { const x = i * 13.2 - 118; return { x, bar: blot(`${x + 20},0! ${x + 27},0! ${x - 13},70! ${x - 20},70!`) }; });       // on paper red is a row of bars
    K.nose = form('-13,2 -24,20 -26,36 -12,46 2,44 16,46 28,34 24,18 13,2 0,-6', { w: [1.6, 5], shade: 0.7, rough: 0.6 }); K.noseSh = blot('17,24! 20,36 8,52! 44,56! 44,18!');
    K.zinc = form('-37,15! -14,7 14,7 37,15! 35,29 12,25 -12,25 -37,31!', { w: [2, 4] });
    K.hair = all(['-96,-56! -132,-52 -146,-34! -126,-36 -142,-14! -118,-20 -126,4! -100,-6!', '96,-56! 132,-54 148,-38! 128,-38 144,-18! 120,-22 128,2! 100,-6!'], blot, { rough: 0.8 });
    K.ear = form('0,-26 20,-34 36,-18 32,10 16,26 0,26! -6,4', { w: [1.8, 4.6], shade: 0.6 }); K.earLn = brush('6,-14,1 22,-18,3.4 20,4,3.4 8,10,1', { rough: 0.4 });
    // the hat
    K.brim = form('-186,20! -150,-16 -90,-38 0,-46 90,-40 152,-18 192,16! 130,24 66,12 0,16 -66,12 -130,26', { w: [2.4, 5.6], shade: 1.4, rough: 0.8 });
    K.brimSh = blot('-196,24! -130,6 -60,-2 0,-4 70,-4 140,2 204,16! 150,44! -150,44!');
    K.crown = form('-108,-30! -120,-90 -104,-150 -66,-178 -30,-182! 2,-166 36,-184! 74,-176 110,-146 122,-88 108,-30! 0,-44', { w: [2.4, 4], shade: 1.2, rough: 0.8, step: 6 });
    K.crownSh = blot('46,-196! 64,-110 52,-20! 140,-20! 140,-196!');
    K.band = form('-110,-66! 0,-82 111,-64! 109,-22! 0,-38 -109,-24!', { w: [1.8, 3.6], rough: 0.6 }); K.bandSh = blot('60,-90! 66,-20! 130,-20! 130,-90!');
    K.badge = bake((g) => { dot(g, 1, 1.4, 27, 27.4, INK); dot(g, 0, 0, 21.8, 21.8, PAPER); for (const [x, y] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) line(g, [[x * 20, y * 20, 4.4], [x * 14.5, y * 14.5, 4.4]], INK); }, [-28, -28, 30, 31], { still: true });
    K.torso = form('-184,60! -174,0 -140,-46 -86,-66 0,-72 86,-66 144,-46 180,0 194,60!', { w: [2, 3] }); K.torsoSh = blot('30,-90! 46,-10 36,70! 220,70! 220,-90!'); K.neck = blot('-54,-120! -58,-60! 62,-60! 58,-120!');
    K.scarf = form('-74,-74! -30,-60 30,-60 78,-76! 84,-46 40,-28 20,-26! 34,14! 4,2! -14,20! -14,-26! -46,-30 -80,-46', { w: [2, 5.4], shade: 1, rough: 0.8 });
    // the map. One road, one X. He is sure about the X
    const trail = (g, q, r) => BT.Ink.sample(q.map(([x, y]) => ({ x, y, w: 0 })), false, r * 1.7).forEach((z, i) => { if (i % 2) dot(g, z[0], z[1], r, r, INK); });
    const spot = (g, x, y, k, w, c) => { for (const d of [-1, 1]) line(g, [[x - 40 * k * d, y - 43 * k, w * 0.8], [x, y, w], [x + 42 * k * d, y + 45 * k, w * 0.72]], c); };
    const folded = (top, yy, h, w) => form(top.map((x, i) => `${x},${yy[i] - h}!`).join(' ') + ' ' + top.slice().reverse().map((x, i) => `${x},${yy[yy.length - 1 - i] + h}!`).join(' '), { w, rough: 0.8, shade: 1.1 });
    const map = (sheet, mark) => (g) => {
      seed(110450); const f = folded([-168, -100, -34, 34, 102, 168], [-6, 12, -8, 12, -8, 6], 68, [2.4, 6.6]); f.draw(g, sheet, INK);
      f.within(g, () => { for (const x of [-100, -34, 34, 102]) brush(`${x},-90,2 ${x + 1},0,3.4 ${x},90,2`, { rough: 0.6 }).fill(g, INK); trail(g, [[-152, 30], [-134, -16], [-92, -36], [-62, -2], [-24, 4], [2, -28], [34, -34]], 5.4); });
      spot(g, 76, -20, 0.5, 11, mark);
    };
    K.map = bake(map(PAPER, INK), [-184, -92, 188, 98]); K.mapC = later(map(C.pale, C.hot), [-184, -92, 188, 98]);
    const here = (sheet) => (g) => {                                 // the other side: he is the X
      seed(110700); const f = folded([-104, -36, 36, 104], [-4, 10, -6, 6], 74, [2.8, 7]); f.draw(g, sheet, INK);
      f.within(g, () => { for (const x of [-36, 36]) brush(`${x},-90,1.6 ${x + 1},0,3 ${x},90,1.6`, { rough: 0.6 }).fill(g, INK); trail(g, [[-100, 62], [-88, 24], [-62, 34], [-46, 16]], 6); });
      spot(g, 18, 0, 1.06, 32, sheet); spot(g, 18, 0, 1, 21, '#1729b4');
    };
    K.here = bake(here(PAPER), [-116, -90, 116, 92], { still: true }); K.hereC = later(here(C.pale), [-116, -90, 116, 92], { still: true });
    K.back = form('-168,-56! -132,-70 -92,-82 -48,-84 -4,-76 36,-58 62,-34 74,-6 66,18! 20,14! -40,14! -96,16! -134,22 -168,24!', { w: [2.6, 7.4], shade: 0.8, step: 6 });
    // the hand that has the edge of the map: what is seen of it behind the paper
    K.heel = form('-12,-40 8,-48 30,-43 46,-22 49,6 38,32 16,43 -8,38! 2,0', { w: [1.8, 5], shade: 0.8, rough: 0.6 }); K.heelSh = blot('54,-34! 38,0 6,54! 62,54!');
    K.palm = form('-27,4 -31,-26 -28,-54! -10,-64 10,-63 27,-52! 30,-28 25,4 12,14 -12,14', { w: [1.6, 5], shade: 0.9, rough: 0.5 });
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
    /* the map. held, it goes where the hand goes; let go of, it drops onto the desk and rocks */
    const held = clamp(p.held), hide = l3 * held, ty = p.map[1] + Math.sin(t * 1.6 + 0.7) * 1.8 * held + p.sink * 0.4 - 66 * hide + noise1(t * 31, 9) * 1.4 * shiver, my = held > 0.5 && !cut ? lerp(K.mapY(ty, t, cut), ty, 0.55) : K.mapY(ty, t, cut), mx = p.map[0] - 16 * hide, ma = K.mapA(p.map[2] + Math.sin(t * 0.9) * 0.012 + 0.03 * hide, t, cut) + clamp((ty - my) * 0.004, -0.12, 0.12);
    const over2 = smooth(0, 1, clamp(p.here)), wide = Math.max(0.05, Math.abs(Math.cos(over2 * Math.PI))), half = p.here > 0.5 ? 104 : 146, ga = Math.cos(ma), gb = Math.sin(ma), grab = [mx + ga * half * wide + gb * 6, my + gb * half * wide - ga * 6], limp = K.limp(Math.max(l2 * 0.4 + l3 * 0.6, s.mood === 'dying' ? 1 : 0), t, cut);
    const sink = p.sink * 0.8, hand = { x: lerp(p.hand[0] - 26 * l3, grab[0], held) + (1 - held) * noise1(t * 27, 3) * 2 * shiver, y: lerp(p.hand[1] + sink + 14 * l3, grab[1], held), a: lerp(p.wrist, ma, held) };
    /* turning his mind to something, he blinks */
    const since = K.pose.since, nap = K.pose.own && !cut && since < 0.16 ? Math.sin(since / 0.16 * Math.PI) : 0;
    return (K.r = { p, cut, calm, lit, open, blow, hit, lean, load, l1, l2, l3, peek, breath, look, yaw, pitch, hx, hy, sq, size, turn, hat, held, map: { x: mx, y: my, a: ma, wide, side: p.here > 0.5 ? 1 : 0 }, hand, limp, nap, strap: clamp((hx - K.strap(hx, t, cut)) * 0.8 + (turn - 0.05) * -30, -16, 16) });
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
    soak(s, t); if (soaked > 1 && K.late.length && !K.asked) { K.asked = true; K.late.forEach((q) => q.bake()); } K.met = t;
    const r = rig(s, t), { p, calm, lit, open, blow, lean, yaw, pitch, look } = r, skin = [6, PAPER, C.pale];
    g.save(); g.beginPath(); g.rect(-560, -620, 1120, 630); g.clip(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, -7 * blow + r.hit * 16);
    // ---- body
    g.save(); g.translate(-8 * r.l3, r.breath * -1.6 + p.shoulders + p.sink - 8 * r.l3);
    tube(g, [[-120, -6, 72], [-200, 6, 70], [-260, 50, 64]], dye(3, INK, C.accent), { w: [1.6, 2.6], ink: PAPER, inside: wet[3] > 0.5 ? (q, u, n) => F.combed(q, u, n, 0.05, INK, 12) : null });
    dip(g, K.torso, 3, INK, C.accent, dye(3, PAPER, INK), [-190, -80, 200, 60]); if (wet[3] > 0.5) shade(g, K.torso, () => K.torsoSh.fill(g, INK)); K.neck.fill(g, INK); const behind = r.map.y < -8 && p.here < 0.5, tail = (x, y, o) => { const k = smooth(-34, 14, y); o[0] = x + r.strap * 0.9 * k; o[1] = y - Math.abs(r.strap) * 0.12 * k; }; if (!behind) dip(g, K.scarf, 5, PAPER, C.hot, INK, [-84, -78, 88, 24], tail); g.restore();
    // ---- head
    at(g, r.hx, r.hy, r.turn, r.size * (1 + r.sq * 0.5), () => {
      K.hair.fill(g, INK); for (const d of [-1, 1]) at(g, d * 104 - yaw * 5, -4 - pitch * 2, d * (0.1 + 0.05 * Math.sin(t * 2.1) * r.l3), d, () => { dip(g, K.ear, 6, PAPER, C.pale, INK, [-8, -36, 40, 28]); K.earLn.fill(g, INK); }, 1);
      const drop = Math.max(0, p.mouth.open + s.talk * 8 - 14) * 0.8, puff = p.puff * (1 + 0.1 * Math.sin(t * 3)), jaw = (x, y, o) => { const k = smooth(34, 96, y), q = puff * Math.exp(-((y - 58) * (y - 58)) / 900); o[0] = x * (1 + 0.1 * q) + yaw * 3 * k; o[1] = y + drop * k; };
      const m = { ...p.mouth }; m.open += s.talk * 16 * Math.abs(Math.sin(t * 12)) + lit * 8; if (lean) { m.w += 14 * lean; m.l -= 12 * lean; m.r -= 4 * lean; m.open += 6 * lean; m.skew *= 1 - lean; }
      if (r.l2 > 0.01) { const k = r.l2; m.grit = lerp(m.grit, 1, k); m.skew *= 1 - k; m.l = lerp(m.l, -1, k); m.r = lerp(m.r, -3, k); m.w = lerp(m.w, 44, k); m.open = lerp(m.open, 15, k) + Math.sin(t * 31) * 0.9 * k; m.tooth = lerp(m.tooth, 12, k); }
      dip(g, K.face, 6, PAPER, C.pale, INK, HEAD, jaw);
      K.face.within(g, () => {
        g.translate(yaw * 5, pitch * 2); if (wet[3] >= 1) { K.red.fill(g, C.hot); return; } K.red.clip(g); if (p.crush < 0.3) rows(m, yaw, pitch, p.puff).forEach((b) => b.bar.fill(g, INK)); if (wet[3] > 0) { tide(g, wet[3], HEAD); g.fillStyle = C.hot; g.fill(); }
      }, jaw);
      shade(g, K.face, () => { K.shade.fill(g, INK, jaw); K.under.fill(g, INK); if (lit > 0.02) at(g, 0, (lit - 1) * 90 - 36, 0, 1, () => K.gloom.fill(g, INK)); }, jaw);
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
      g.save(); g.translate(yaw * 12, pitch * 7); dip(g, K.nose, 3, PAPER, C.hot, INK, [-30, -8, 30, 48]); shade(g, K.nose, () => K.noseSh.fill(g, INK)); K.zinc.draw(g, PAPER, INK); dot(g, -11, 39, 3.4, 2.6, INK); dot(g, 9, 39, 3.4, 2.6, INK); g.restore();
      if (!behind) { const sx = r.strap; const S2 = [[-57, 91 + drop * 0.7, 7], [-22 + sx, 114 + drop, 8], [2 + sx, 120 + drop, 8.4], [26 + sx, 114 + drop, 8], [62, 89 + drop * 0.7, 6]]; if (wet[5] > 0.5) { line(g, S2, INK); line(g, S2.map(([x, y, w]) => [x, y, w - 5.2]), C.hot); } else line(g, S2.map(([x, y, w]) => [x, y, w * 0.55]), INK); dot(g, 3 + sx, 122 + drop, 9, 9, INK); dot(g, 2 + sx, 121 + drop, 6, 6, dye(5, PAPER, C.hot)); }
      sweat(g, t, p.sweat, PAPER, INK, 96, 6); bead(g, t, r.l2, PAPER, INK, -84 + yaw * 4, -22, 96);
    }, r.size * (1 - r.sq));
    hat(g, t, s, r);
    if (BT.Doodles) at(g, r.hx, r.hy, r.turn, r.size * (1 + r.sq * 0.5), () => BT.Doodles.draw(g, t, { eyes: [[-38 + yaw * 6, -2 + pitch * 4, 27], [37 + yaw * 6, pitch * 4, 28]], mouth: [yaw * 8, 60 + pitch * 5, clamp(p.mouth.w, 26, 44)], chin: [yaw * 3, 98 + Math.max(0, p.mouth.open - 14) * 0.8], brow: [2, -72 + p.hat[1], 50], top: [0, -226 + p.hat[1] + 60 * p.crush, 90, 44], k: 1 }), r.size * (1 - r.sq));
    if (p.slip > 0.5) pageHand(g, t, s, r, true); reach(g, t, s, r);
    g.restore();
  }
  /* 1 while something the size of the world is sitting on him. p of the metamorphosis */
  const slam = (p) => (p > 0.232 && p < 0.38 ? (p < 0.242 ? (p - 0.232) / 0.01 : p < 0.3 ? 1 : 1 - (p - 0.3) / 0.08) : 0);
  function hat(g, t, s, r) {
    const { p, lean, size, hat: h } = r, rim = dye(3, PAPER, INK);
    at(g, h.x, h.y, h.a, size, () => {
      const cr = p.crush, W2 = cr < 0.02 ? undefined : (x, y, o) => { const q = -36 - y; o[0] = x * (1 + 0.12 * cr) + (q > 0 ? Math.sign(x) * Math.abs(Math.sin(q * 0.085)) * 17 * cr : 0); o[1] = q > 0 ? -36 - q * (1 - 0.34 * cr) : y; };          // a hat, folded twice
      dip(g, K.crown, 3, INK, C.pale, rim, [-124, -190, 126, -28], W2); if (wet[3] > 0.5) shade(g, K.crown, () => K.crownSh.fill(g, INK, W2), W2);
      if (cr > 0.02) for (const q of [44, 80]) line(g, [[-124, -36 - q * (1 - 0.34 * cr), 1], [0, -48 - q * (1 - 0.34 * cr), 4.8], [124, -36 - q * (1 - 0.34 * cr), 1]], rim);
      dip(g, K.band, 3, PAPER, C.hot, INK, [-112, -84, 112, -32]); shade(g, K.band, () => K.bandSh.fill(g, INK)); dip(g, K.brim, 3, INK, C.pale, rim, [-190, -48, 196, 28]); if (wet[3] > 0.5) shade(g, K.brim, () => K.brimSh.fill(g, INK));
      at(g, r.yaw * 9, -62 + 6 * cr, 0, 1.06 + 0.95 * cr, () => {
        K.badge.draw(g); const w = cr > 0.1 || s.mood === 'rattled' ? t * 31 : s.mood === 'crossed' ? 2.36 + Math.sin(t * 24) * 0.05 : lerp(t * 0.9 + Math.sin(t * 3.1) * 1.4 + Math.sin(t * 7.3) * 0.3, Math.PI, lean > 0.25 ? 1 : 0), q = lean > 0.25 ? Math.PI + Math.sin(t * 30) * 0.03 : w;
        at(g, 0, 0, q, 1, () => { g.fillStyle = dye(3, INK, C.hot); g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, -19); g.lineTo(6, 0); g.closePath(); g.fill(); g.fillStyle = INK; g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, 19); g.lineTo(6, 0); g.closePath(); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.moveTo(-3, 2); g.lineTo(0, 12.6); g.lineTo(3, 2); g.closePath(); g.fill(); });
      });
    });
  }
  /* His hands, palm to us, wrist at 0,0, thumb on the left; the numbers are those of Figure.hand. The palm and every finger that is stretched have one edge between them, and
     whatever is folded lies on top */
  const ROOT = [[-20, -56], [-6.5, -60.5], [8, -58.5], [20.5, -50]], BONE = [[28, 23], [31, 26], [29, 24], [22, 18]], THICK = [17.6, 18.2, 17.2, 14.8];
  function mitt(g, p, skin, o = {}) {
    const { fill } = skin, W2 = { w: [0, 0] }, D = ROOT.map((k, i) => { const u = clamp(p.curl[i], -0.1, 1.1), a = p.lean + p.spread * (i - 1.4) * 0.21, t1 = u * 1.38, t2 = t1 + u * 1.72, sn = Math.sin(a), cs = Math.cos(a), l1 = BONE[i][0] * Math.cos(t1), l2 = BONE[i][1] * Math.cos(t2), w = THICK[i] * (1 + 0.12 * u), mx = k[0] + sn * l1, my = k[1] - cs * l1; return { u, a, w, sn, cs, k, m: [mx, my], e: [mx + sn * l2, my - cs * l2] }; }), long = D.filter((f) => f.u < 0.5);
    const limb = (f, deep) => [[f.k[0] - f.sn * deep, f.k[1] + f.cs * deep, f.w * 1.02], [f.m[0] - f.sn * 8, f.m[1] + f.cs * 8, f.w], [f.m[0], f.m[1], f.w * 1.03], [f.e[0], f.e[1], f.w * 0.8]];
    K.palm.black(g, INK); for (const f of long) tube(g, limb(f, 6), INK, { w: [1.8, 5], ink: INK, blunt: 1.25 }); K.palm.inn.fill(g, fill); for (const f of long) tube(g, limb(f, 16), fill, { ...W2, blunt: 1.25 });
    line(g, [[-25, -33, 0.8], [-9, -30, 3.6], [-1, -15, 3.6], [-5, 4, 0.8]], INK);
    for (let i = 0; i < 3; i++) { const a = D[i], b = D[i + 1]; if (a.u >= 0.5 || b.u >= 0.5) continue; const x = (a.k[0] + b.k[0]) / 2 + 0.4, y = (a.k[1] + b.k[1]) / 2 - 3, d = (a.a + b.a) / 2; line(g, [[x + Math.sin(d) * 26, y - Math.cos(d) * 26, 0.8], [x, y, 3.6], [x - Math.sin(d) * 7, y + Math.cos(d) * 7, 0.6]], INK); }       // where two of them part
    if (o.prop) o.prop(g);
    const rim = { w: [1.6, 5], shade: 0.9, ink: INK }; for (let i = 3; i >= 0; i--) { const f = D[i]; if (f.u < 0.5) continue; tube(g, [[f.k[0] - f.sn * 9, f.k[1] + f.cs * 9, f.w], [f.m[0], f.m[1], f.w * 1.04]], fill, rim); tube(g, [[f.m[0], f.m[1], f.w * 1.06], [f.e[0], f.e[1], f.w * 0.9]], fill, { ...rim, round: 1 }); }
    const a = p.thumb, b = p.tuck, jx = -19 + Math.sin(a) * 27, jy = -17 - Math.cos(a) * 27, tx = jx + Math.sin(a + b) * 21.6, ty = jy - Math.cos(a + b) * 21.6;
    tube(g, [[-13, -8, 22], [jx, jy, 19.4], [tx, ty, 14.4]], fill, { ...rim, blunt: 1.25 }); dot(g, -12, -6, 10, 9.6, fill);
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
      const cuff = has ? 0.6 : 0.34; tube(g, [[ex + 10, ey + 16, 82], [lerp(ex, wx, cuff) + 8, lerp(ey, wy, cuff), 72]], sleeve, { w: [2, 3.6], ink: dye(3, PAPER, INK), blunt: Stage.view.r > 205 ? 0.8 : 0.2, inside: wet[3] > 0.5 ? (q, u, n) => F.combed(q, u, n, 0.06, INK, 7) : null });
    };
    if (has) {
      if (above) return; arm(); at(g, h.x, h.y, h.a, 1, () => { K.heel.draw(g, skin.fill, INK); shade(g, K.heel, () => K.heelSh.fill(g, INK)); }); sheet();
      at(g, h.x, h.y, h.a, 1, () => {                                // four fingers that came round the edge
        const tap = (i) => { const k = ((t * Math.max(1, p.drum) + 0.9) % 2.7) * 3.8 - (3 - i) * 0.4; return p.drum > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; }, tight = Math.max(r.l3, p.grip * 0.7), DG = [[-27, 37, 17.5], [-9.4, 45, 18.6], [8.8, 43, 18], [25.6, 34, 15.6]];
        for (const [y, l, w] of DG) dot(g, -l * 0.52 + 3, y + 6.5, l * 0.52, w * 0.5, INK);
        DG.forEach(([y, l, w], i) => { const u = tap(i) * 7, q = l - 5 * tight, z = y + (y > 0 ? -1 : 1) * tight; tube(g, [[13, z, w * 0.98], [-q * 0.42, z - 1.6 - u * 0.5, w * 1.05], [-q + w * 0.4, z + 0.6 - u, w * 0.88]], skin.fill, { w: [1.8, 5], shade: 1.1, ink: INK, blunt: 1.1, root: 24 }); });
        for (const y of [-18, -0.6, 17]) line(g, [[20, y + 2, 0.8], [6, y + 0.4, 3.8], [-14, y - 0.4, 0.8]], INK);
      });
      return;
    }
    if (!above) { sheet(); arm(); if (p.over >= 0.5) return; }
    const flag = p.flag > 0.04 && !(p.stuck > 0.5 && K.pose.since > 0.64); at(g, h.x, h.y, h.a, 1, () => { if (p.back > 0.5) { g.scale(-1, 1); F.hand(g, p.fingers, skin, { back: true, shade: false, slim: 1.06 }); } else mitt(g, p.fingers, skin, { prop: flag ? () => at(g, 4, -22, lerp(0.1, -0.18 - h.a, p.pole), 1, () => banner(g, t, clamp(p.flag), r.limp, 5.4, dye(4, PAPER, C.pale), INK, 1, 1, dye(4, PAPER, C.pale), 30)) : null }); tube(g, [[0, 34, 36], [0, 14, 43], [0, 4, 49], [0, -4, 46]], skin.fill, { w: [0, 0] }); });       // hand and arm are one piece
  }
  /* the flag, once it has a country */
  function planted(g, t, r) { const u = K.pose.since - 0.64; if (r.p.stuck < 0.5 || u < 0) return; const b = Math.exp(-u * 5) * Math.sin(u * 30) * 0.22; at(g, 136, 7, -0.18 + b, 1, () => { dot(g, 3, 1, 17, 5, INK); g.translate(0, -66); banner(g, t, 1, 0, 5.4, dye(4, PAPER, C.pale), INK, 1, 1, dye(4, PAPER, C.pale)); }); }
  /* a hand that has hold of the page, the thumb behind the paper. x, y is on the page's edge. Every finger comes out of the back of the hand without a seam, and what it throws on the paper has the shape of the finger.
     tap(i) 0..1 raises finger i (0 is the little one), lift 0..1 lets go and leaves, press 0..1 digs in, arm() what comes before the wrist, over() what hides the seam to it */
  const GRIP = [[-94, -18, -108, 12, -108, 42, -101, 62, 32], [-55, -28, -63, 8, -63, 50, -57, 77, 36], [-10, -30, -13, 7, -12, 54, -6, 85, 37], [34, -22, 39, 11, 39, 48, 33, 71, 34]], EDGE = 17;
  function grip(g, x, y, skin, o) {
    if (o.lift > 0.985) return; const up = smooth(0, 1, o.lift), c = { w: [2.6, 7.4], shade: 0.8, ink: INK, step: 8 }, on = 1 - o.lift * 3, half = (y0, h, fn) => { if (on <= 0.1) return fn(); g.save(); g.beginPath(); g.rect(-300, y0, 600, h); g.clip(); fn(); g.restore(); };
    at(g, x - up * 190, y - up * 250 - Math.sin(up * Math.PI) * 26, -0.5 * up, 0.63, () => {
      const D = GRIP.map((f, i) => { const d = Math.max(o.tap(i), clamp(o.lift * 2.4 - (3 - i) * 0.16)), b = Math.sin(clamp(d) * Math.PI / 2), z = (i - 1.5) * b; return { d, q: [[f[0], f[1], f[8] * 0.98], [f[2], f[3] - 8 * b, f[8] * 1.07], [f[4] + z * 3, f[5] - 24 * b - o.press * 2, f[8] * 0.96], [f[6] + z * 8, f[7] - 38 * b + o.press * 4, f[8] * 0.74]] }; });
      if (on > 0.1) half(EDGE, 200, () => { for (const { d, q } of D) tube(g, q.map(([a, b, w]) => [a + (12 + d * 12) * on, b + (4 + d * 9) * on, w]), INK, { w: [0, 0], blunt: 1.2, step: 14 }); });
      o.arm(); half(-200, 200 + EDGE, () => tube(g, [[34, -40, 40], [76, -30, 36], [99, -4, 32], [102, 30, 27]], skin.fill, c)); K.back.draw(g, skin.fill, INK); o.over();
      for (const { q } of D) tube(g, q, skin.fill, { ...c, blunt: 1.2, root: 64 }); for (let i = 0; i < 3; i++) { const a = D[i].q[1], b = D[i + 1].q[1], X = (a[0] + a[2] / 2 + b[0] - b[2] / 2) / 2; line(g, [[X + 4, -34 + i * 2, 0.8], [X, -4, 6], [X - 1, 22, 7], [X - 3, 48, 1]], INK); }
    });
  }
  /* the hand on the page. It loses its grip a finger at a time, and once there is nothing of it left on the paper it goes down behind it */
  function pageHand(g, t, s, r, behind) {
    const p = r.p, skin = wet[6] > 0.5 ? LIT : PALE, sl = clamp(p.slip), down = behind ? smooth(0.5, 1, sl) * 190 : 0; if (behind && down > 170) return;
    const q = corner(112 + 6 * r.l3, -8), tap = (i) => { const k = ((t * Math.max(1, p.drum)) % 2.1) * 3.8 - (3 - i) * 0.4; return sl > 0 ? 0.5 * smooth(i * 0.1, i * 0.1 + 0.14, sl) : p.drum > 0.5 && r.l3 < 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    grip(g, q.x - 12 * smooth(0, 0.5, sl), q.y - 50 * smooth(0.12, 0.5, sl) + down, skin, { tap, lift: s.lift, press: Math.max(p.grip, r.l3) * (1 - sl) + s.hurt,
      arm: () => { tube(g, [[-380, 0, 126], [-240, -14, 108], [-150, -20, 86]], skin.fill, { w: [2.4, 8], shade: 1.2, inside: (c, u, n) => F.combed(c, u, n, 0.2, INK, 9) }); tube(g, [[-400, -10, 160], [-300, -16, 146]], dye(3, INK, C.accent), { w: [3, 5], ink: dye(3, PAPER, INK), blunt: 0.2, inside: wet[3] > 0.5 ? (c, u, n) => F.combed(c, u, n, 0.02, INK, 5) : null }); },
      over: () => tube(g, [[-236, -15, 100], [-176, -18, 90], [-148, -20, 86], [-128, -24, 60]], skin.fill, { w: [0, 0], step: 12 }) });
  }
  function studentHand(g, t, s) {
    const r = rig(s, t); g.save(); if (r.p.slip <= 0.5) pageHand(g, t, s, r, false); if (r.p.over >= 0.5) reach(g, t, s, r, true); planted(g, t, r); g.restore();
  }

  /* ================================================================ EDGE
     A sheet of old paper. The sea on it is real, it is not level, and it stops. In round two the sky has caught fire, so that whoever stands in front of it is a black shape with eyes. */
  function paintChart(g, v, mode) {
    seed(113000 + mode * 300); g.fillStyle = mode ? C.hot : C.pale; g.fillRect(-500, -520, 1000, 1500);
    if (mode) {
      const m = (d, q) => q.map(([x, y, w]) => `${d * x},${y}${w === undefined ? '!' : ',' + w}`).join(' ');
      // a sun that has seen better days
      blot('-203,-262 -180,-362 -92,-440 0,-452 96,-438 184,-358 205,-258 182,-156 96,-84 0,-70 -92,-84 -180,-158', { rough: 1.6 }).fill(g, C.pale);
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
    seed(113600); W = { turned: -9, was: null }; L.chart = Stage.crisp((g, v) => paintChart(g, v, 0)); L.flood = Stage.crisp((g, v) => paintChart(g, v, 1));
    W.sea = blot('-620,-74! -540,-84 -500,-70! -440,-84 -390,-68! -330,-82 -280,-68! -220,-84 -170,-70! -110,-84 -60,-68! 0,-82 50,-68! 110,-84 160,-70! 220,-84 270,-68! 330,-82 380,-70! 440,-84 490,-68! 540,-84 620,-72! 620,140! -620,140!', { rough: 1.2, step: 7 });
    W.foam = all(['-440,-40,.6 -380,-50,5 -330,-38,.6', '-300,-14,.6 -250,-24,6 -200,-12,.6', '-420,2,.6 -350,-8,7 -290,4,.6', '240,-42,.6 300,-52,5 350,-40,.6', '320,-14,.6 380,-24,6 430,-12,.6', '230,4,.6 290,-6,7 350,6,.6', '-120,-34,.6 -70,-44,5 -20,-32,.6', '40,-30,.6 100,-40,5 150,-28,.6'], brush, { rough: 0.8 });
  }
  /* how much the world leans: he does this to the horizon too */
  const leaning = (t, s) => (s.calm ? 0.25 : 1) * (Math.sin(t * 0.52) * 0.035 + Math.sin(t * 0.21 + 1) * 0.02);
  function world(g, t, s) {
    s = leaving(s, t); if (K.asked && Math.abs(t - K.met) > 2) { K.asked = false; K.late.forEach((q) => q.free()); }      // his things in color: nobody will ask for them again
    const r = bear(s, t), dark = s.enraged > 0.5, a = r.a;
    if (L.flood.dirty && (s.enraged > 0 || s.hp < 0.7)) L.flood.paint();
    /* the sky does not change, it catches: from the top, in a fifth of a second */
    if (W.was !== null && W.was !== dark && !r.cut) W.turned = t; else if (r.cut) W.turned = -9; W.was = dark; const u = clamp((t - W.turned) / 0.2);
    lay(g, (u < 1 ? !dark : dark) ? L.flood : L.chart); if (u < 1) { g.save(); g.scale(1, -1); tide(g, u, [-420, -60, 420, 460]); g.scale(1, -1); g.clip(); lay(g, dark ? L.flood : L.chart); g.restore(); }
    at(g, 0, -40, a * 1.5, 1, () => {
      g.translate(0, 40);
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
    A.faceSh = blot('158,-130! 144,-64 134,-2! 158,42 150,86 108,136! 230,150! 230,-130!');
    A.jaw = blot('-190,84! -120,104 -40,108 0,100 40,108 120,102 190,80! 190,140! -190,140!', { rough: 1 });
    A.top = blot('-200,-150! -200,-60! -110,-68 0,-62 110,-68 200,-56! 200,-150!');
    // he fell asleep on a beach once, holding all of this, with his sunglasses on
    A.shades = merge(blot('-112,-30! -66,-40 -18,-34! -12,-6 -22,26 -54,40 -92,32 -112,4', { rough: 0.5 }), blot('112,-32! 68,-42 18,-36! 12,-8 24,28 60,42 98,34 114,4', { rough: 0.5 }), blot('-24,-28! 24,-30! 20,-14! -20,-12!', { rough: 0.4 }), blot('-108,-28! -108,-14! -190,-18! -190,-30!', { rough: 0.6 }), blot('108,-30! 108,-16! 190,-20! 190,-32!', { rough: 0.6 }));
    A.lids = merge(blot('-14,-22! -44,-36 -92,-38 -110,-20! -98,-2 -90,8 -80,-20 -50,-28 -24,-14!', { rough: 0.7 }), blot('14,-24! 46,-38 96,-40 114,-22! 100,-2 92,10 82,-22 52,-30 26,-16!', { rough: 0.7 }));
    // what four billion years do to a face: one bag under each lens, one fold in each cheek
    A.cheeks = all(['-42,60,.8 -84,70,7 -106,98,1', '42,60,.8 88,68,7 110,96,1', '-98,42,.8 -68,55,5 -36,48,.8', '36,50,.8 66,57,5 100,42,.8'], brush);
    A.nose = form('-13,-14 -16,14 -36,30 -42,50 -28,62 -12,58 0,66 14,58 30,62 44,48 38,28 18,12 13,-14 0,-20', { w: [2, 6], shade: 0.7, rough: 0.7 });
    A.noseSh = blot('10,-24! 17,14 32,36 26,58 4,78! 70,80! 60,-24!'); A.nares = merge(blot('-28,52! -23,43 -12,45 -10,56!', { rough: 0.3 }), blot('12,56! 15,45 26,43 29,52!', { rough: 0.3 }));
    A.zinc = form('-30,14! -8,6 12,6 32,12! 40,26! 14,24 -10,26 -38,30!', { w: [1.6, 3.8], rough: 0.8 });
    A.ear = form('0,-30 22,-40 42,-22 40,8 22,30 0,32! -8,6 -8,-14', { w: [2.4, 6], shade: 0.6 }); A.earLn = brush('8,-18,1 26,-22,4 26,0,4 12,10,1', { rough: 0.4 });
    // what hair he has comes out at the sides, like jam
    const wool = (g, list) => { for (const [e, c] of [[4.4, C.ink], [0, C.pale]]) for (const [x, y, r] of list) dot(g, x, y, r + e, r + e, c); }, cl = brush('-12,8,1 -11,-8,5 4,-14,5 13,-3,4 5,6,1');
    A.hair = bake((g) => wool(g, [[-6, -6, 30], [34, -14, 24], [42, 16, 22], [14, 34, 26], [20, 8, 20]]), [-46, -46, 74, 68]);
    A.mop = bake((g) => { wool(g, [-3, -2, -1, 0, 1, 2, 3].map((i) => [i * 46, -16 - (9 - i * i) * 5, 36 - Math.abs(i) * 2])); for (const i of [-2, 0, 2]) at(g, i * 46, -16 - (9 - i * i) * 5, i * 0.2, 1.2, () => cl.fill(g, C.ink)); }, [-182, -112, 182, 30]);       // it was under there the whole time
    // shoulders: two hills with a road between them
    A.hump = form('-470,240! -462,-50 -404,-136 -310,-172 -220,-164 -150,-126 0,-150 150,-126 222,-166 312,-174 404,-138 464,-50 474,240!', { w: [4, 10], shade: 1.4, rough: 1.4, step: 8 });
    A.humpSh = blot('-230,-200! -250,250! 500,250! 500,-60! 400,-126! 300,-146! 200,-200!');
    // the world: the underside he knows by heart
    A.globe = bake(paintGlobe, [-380, 60, 380, 378]);
    A.orb = bake(paintOrb, [-164, -164, 164, 164]);
    A.ridge = form('-66,4! -48,-22! -34,-14! -14,-38! 4,-20! 22,-30! 40,-8! 62,10! 30,12 -20,16', { w: [2.4, 6], shade: 1.2, rough: 0.8 });
  }
  function paintGlobe(g) {
    seed(115400); const r = 365;
    dot(g, 0, 0, r + 9, r + 9, C.ink); dot(g, 0, 0, r, r, C.deep);
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip();
    const land = (str, sh) => { const f = form(str, { w: [3, 7], shade: 1 }); f.draw(g, C.accent, C.ink); f.within(g, () => blot(sh).fill(g, C.ink)); };
    land('-400,40! -210,60! -156,104! -182,146! -124,172! -146,226! -128,266! -168,294! -194,262! -260,262! -400,220!', '-212,50! -192,122! -226,168! -184,206! -200,300! -100,300! -100,60!');
    land('88,60! 132,128! 108,166! 148,186! 132,216! 162,244! 200,240! 214,268! 242,236! 310,240! 420,140! 420,40!', '214,60! 238,120! 214,164! 250,202! 228,280! 420,280! 420,60!');
    blot('-380,214! -290,252 -200,296 -100,322 0,332 100,324 200,296 300,246 380,204! 380,400! -380,400!', { rough: 1.6 }).fill(g, C.ink);
    g.restore(); g.beginPath(); g.arc(0, 0, r + 1, 0.05, Math.PI - 0.05); g.lineWidth = 14; g.strokeStyle = C.ink; g.stroke();
  }
  /* the same world, once he has got a proper look at it */
  function paintOrb(g) {
    seed(115600); const r = 146; dot(g, 0, 0, r + 12, r + 12, C.ink); dot(g, 0, 0, r + 6, r + 6, C.pale); dot(g, 0, 0, r, r, C.ink);
    g.save(); g.beginPath(); g.arc(0, 0, r - 4, 0, TAU); g.clip(); g.fillStyle = C.deep; g.fillRect(-r, -r, r * 2, r * 2); for (const q of ['-150,-10,2 -60,8,3.4 60,8,3.4 150,-10,2', '-150,64,2 -60,96,3.4 60,96,3.4 150,64,2', '-60,-150,2 -84,0,3.4 -60,150,2', '60,-150,2 84,0,3.4 60,150,2']) brush(q, { rough: 0.6, step: 8 }).fill(g, C.ink);
    const land = (str) => { const f = form(str, { w: [2, 4.4], shade: 0.7, rough: 1.8 }); f.draw(g, C.accent, C.ink); };
    land('-160,-60! -120,-110 -60,-140 -20,-150! -30,-116 -8,-100! -30,-78 -70,-84 -100,-60! -120,-30 -160,-20!'); land('10,-150! 70,-140 124,-100 160,-50! 130,-40 104,-60! 70,-84 36,-78 20,-100! 34,-122!');
    land('-160,10! -122,0 -112,34! -128,70 -100,96! -70,110 -60,140! -120,130 -160,80!'); land('160,0! 122,6 108,36! 122,74 96,92! 70,100 66,140! 120,130 160,80!'); land('-34,122! 0,112 40,120! 30,160! -30,160!');
    blot('60,-160! 116,-80 128,0 104,80 40,150! 170,170! 170,-160!', { rough: 1.6 }).fill(g, C.ink);
    g.restore(); g.beginPath(); g.arc(0, 0, r - 2.6, 0, TAU); g.lineWidth = 7; g.strokeStyle = C.ink; g.stroke();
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
    g.save(); g.beginPath(); g.rect(-560, -720, 1120, 760); g.clip(); if (p.sink) g.translate(0, p.sink); if (blow) g.translate(noise1(t * 40, 6) * 11 * blow * calm, 8 * blow);       // from here down it is your desk
    // ---- the back that holds everything
    at(g, 0, 40, r.a * 0.4, 1, () => { g.translate(0, -40 + breath * 2 - down * 96 + p.lift * 0.12 * (1 - down)); const night = dark && p.doze < 0.5; A.hump.draw(g, night ? C.ink : C.hot, night ? C.hot : C.ink); if (!night) shade(g, A.hump, () => A.humpSh.fill(g, C.ink)); });
    const over = dark && p.duck > 0.5, arms = () => { arm(g, hands[0], -1, down, p.duck); arm(g, hands[1], 1, down, p.duck); }; if (dark && !over) arms();        // over: he holds its eyes shut, and then his arms are in front of it as well
    // ---- the face, and what is on top of it. In round one the arms come up in FRONT of his ears: behind them a hand was a hand with nobody on it
    face(g, t, s, r); if (!dark) arms();
    if (!dark) {
      at(g, orb.x + p.roll[0], orb.y + p.roll[1], orb.a, orb.r / 365, () => { A.globe.draw(g); greg(g, t, lean); lash(g, t, s, lean); });
      // the forehead is behind the ocean, so that is where the rest of it goes
      const sq = p.squash + blow * 0.1; if (BT.Doodles) at(g, me.x, me.y, p.turn + lean * 0.05, me.k * (1 + sq * 0.36), () => BT.Doodles.draw(g, t, { eyes: [[-56 + r.yaw * 6, 0, 28], [60 + r.yaw * 6, -2, 30]], mouth: [r.yaw * 6, 82, clamp(p.mouth.w * 0.85, 34, 60)], chin: [0, 122 + Math.max(0, p.mouth.open - 34) * 0.9], brow: [0, -92, 52], top: [0, -118, 100, 70], k: 1.35 }), me.k * (1 - sq));
    } else orbFace(g, t, s, r);
    if (over) arms(); hand(g, t, r, hands[0], -1); hand(g, t, r, hands[1], 1); if ((!dark && !down) || over) { wrist(g, hands[0], -1, down, p.duck); wrist(g, hands[1], 1, down, p.duck); }
    g.restore();
  }
  /* shoulder, elbow, hand. On a narrow phone he keeps his elbows in, or there would be two hands and no arms */
  function bones(h, d, down, duck = 0) {
    const r = Stage.view.r, u = down * duck, sx = d * lerp(Math.min(236, r - 10), 380, down), sy = lerp(66, 20, down), ex = d * lerp(lerp(Math.min(300, r + 24), Math.min(330, r + 70), down), 178, u), ey = lerp(lerp(-62, -40, down), 74, u), wx = h[0] - Math.sin(h[2]) * 26, wy = h[1] + Math.cos(h[2]) * 34;
    // a hand that comes down takes its elbow with it: a forearm is never shorter than the one he stands there with, or it folds up into splinters
    const long = Math.hypot(Math.abs(ex) - 205, 91), dip = Math.max(0, wy + Math.sqrt(Math.max(0, long * long - (ex - wx) * (ex - wx))) - ey) * (1 - down); return { sx, sy: sy + dip, ex, ey: ey + dip, wx, wy, low: clamp(dip / 50) };
  }
  /* his shadow lies on one side of an arm from end to end, the one away from the light. A piece at a time: where the arm folds, one long shape would have a hole in it */
  function dusk(g, s, N, off) {
    const n = s.length, to = (j, v) => g.lineTo(s[j][0] - N[j][0] * s[j][2] * v, s[j][1] - N[j][1] * s[j][2] * v); g.fillStyle = C.ink;
    for (let i = 0; i + 1 < n; i++) { const j = Math.min(n - 1, i + 2); g.beginPath(); to(i, off); to(j, off); to(j, 0.53); to(i, 0.53); g.closePath(); g.fill(); }
  }
  function arm(g, h, d, down, duck) {
    const { sx, sy, ex, ey, wx, wy, low } = bones(h, d, down, duck);
    tube(g, [[sx, sy, 150], [lerp(sx, ex, 0.62), lerp(sy, ey, 0.5), 146], [ex, ey, 118], [lerp(ex, wx, 0.55) + d * 6, lerp(ey, wy, 0.55), 92], [wx, wy, 62]], C.hot, { w: [2.4, 6], ink: C.ink, inside: (c, u, n) => dusk(c, u, n, duck > 0.5 ? 0.3 : d < 0 ? 0.24 : lerp(0.1, 0.26, low)) });
  }
  /* the two edges of the wrist, over the seam between hand and arm, so that the outline runs through from the thumb to the elbow */
  function wrist(g, h, d, down, duck) {
    const { ex, ey } = bones(h, d, down, duck), c = Math.cos(h[2]), n = Math.sin(h[2]), P = (x, y, w) => [h[0] + (c * x - n * y) * 1.14, h[1] + (n * x + c * y) * 1.14, w], b = P(0, 30), q = Math.atan2(ey - b[1], ex - b[0]), X = [b[0] + Math.cos(q) * 30, b[1] + Math.sin(q) * 30], nx = -Math.sin(q), ny = Math.cos(q);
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
        const [b, m, , e] = f.pts; if (i < 3) { const z = D[i + 1].pts, lap = (k) => z[k][0] + z[k][2] / 2 - f.pts[k][0] + f.pts[k][2] / 2, o0 = lap(0), o1 = lap(1), u = o1 < 0 && o0 > 0 ? Math.min(1, o0 / (o0 - o1)) : 0.9, mid = (k) => (f.pts[k][0] - f.pts[k][2] / 2 + z[k][0] + z[k][2] / 2) / 2, up = (v, w) => [lerp(mid(0), mid(1), v), lerp(b[1] + z[0][1], m[1] + z[1][1], v) / 2, w], wx = (b[0] + z[0][0]) / 2, wy = Math.min(b[1], z[0][1]); line(g, [up(u + 0.34, 1), up(u, 3.8), [wx, wy - 10, 4.8], [wx * 0.9, wy + 10, 0.8]], C.ink); }       // from where two fingers part, and a little further
        at(g, e[0], e[1] - 2, f.q, 1, () => { dot(g, 0, 0, f.w * 0.37, f.w * 0.5, C.ink); dot(g, 0, 0.6, f.w * 0.37 - 2, f.w * 0.5 - 2.2, C.pale); });
      });
      const e = T2[3]; line(g, [[6, -36, 0.8], [22, -31, 4.4], [31, -10, 0.8]], C.ink); at(g, e[0] + 1, e[1], a + Math.PI / 2, 1, () => { dot(g, 0, 0, 7.6, 10.4, C.ink); dot(g, 0, 0.6, 5.6, 8.2, C.pale); });
    }, 1.14);
  }
  function face(g, t, s, r) {
    const { p, lean, dark, me: f, yaw, look, l2, l3, blow } = r, shy = dark && p.doze < 0.5, here = s.mood === 'idle' && !s.calm && !dark ? (1 - lean) * (1 - r.l1) : 0, sat = itchAt(t) * here, tw = p.nose + sat * Math.sin(t * 13) * (Math.sin(t * 2.3) > -0.2 ? 1 : 0), sq = (dark ? p.squash * 0.4 : p.squash) + blow * 0.1;
    at(g, f.x, f.y, p.turn + lean * 0.05 + 0.06 * l3, f.k * (1 + sq * 0.36), () => {
      for (const d of [-1, 1]) { at(g, d * 172 - yaw * 4, -84, d * (0.25 + 0.03 * Math.sin(t * 2 + d)) - r.jig * 0.008 * d, d * 1.02, () => A.hair.draw(g), 1.02); at(g, d * 168 - yaw * 6, -22, d * (0.1 + 0.06 * Math.max(0, Math.sin(t * 1.3) - 0.8)) + r.jig * 0.012 * d, d, () => { A.ear.draw(g, C.hot, C.ink); A.earLn.fill(g, C.ink); }, 1); }
      const drop = Math.max(0, p.mouth.open + s.talk * 12 - 34) * 0.9, jaw = (x, y, o) => { const k = smooth(40, 118, y), q = smooth(10, 100, y); o[0] = x * (1 - drop * 0.0012 * k + r.jig * 0.004 * q); o[1] = y + drop * k + r.jig * q; };
      A.face.draw(g, C.hot, C.ink, jaw); A.face.within(g, () => { g.save(); g.translate(yaw * 5, 0); A.shades.fill(g, C.pale); g.restore(); }, jaw); shade(g, A.face, () => { A.faceSh.fill(g, C.ink); A.jaw.fill(g, C.ink, jaw); if (!dark) A.top.fill(g, C.ink); }, jaw);
      /* round two: he looks over the top of it, so whatever he looks at has to be up here */
      const brink = shy ? (r.orb.y - Math.sqrt(Math.max(0, r.orb.r * r.orb.r - 3000)) * (1 - p.squish) - 9 - f.y) / f.k : undefined;
      g.save(); g.translate(yaw * 6, 0); A.lids.fill(g, C.ink); if (sq < 0.2 && !(brink < 90)) A.cheeks.fill(g, C.ink, jaw);       // no ends of them sticking out from behind something
      const nx = lerp(look.x, 0, sat), ny = lerp(look.y, 0.62, sat), shut = lean > 0.1 || sat > 0.5 || p.glad > 0.5 || p.cross || s.mood === 'hurt' || p.duck > 0.1 || s.mood === 'dying' ? 0 : Math.max(F.blink(t, 3.3), blow > 0.4 ? 0.8 : 0, r.nap), paint = { fill: C.pale, hi: C.pale, ink: C.ink, vein: C.hot, skin: C.pale, shut: C.hot, lash: C.ink };
      for (const [i, x, y, z] of [[0, -56, 0, 25], [1, 60, -2, 29]]) {
        const cross = sat * (i ? -0.85 : 0.85) + p.flat * (dark ? 0 : i ? 0.7 : -0.35), pop = sq > 0.2 && !dark, wince = shut < 0.5 && !pop && p.lid[i] < 0.9 && (sq > 0.05 || s.mood === 'hurt') && s.mood !== 'attack' && s.mood !== 'crossed' && s.mood !== 'idle' ? (i ? -1 : 1) : 0;
        if (pop) { g.save(); g.translate(x * 1.16, y); g.scale(1.05, 1.05 * (1 + sq * 0.36) / (1 - sq)); g.translate(-x, -y); } if (!wince && p.lid[i] < 0.9) dot(g, x, y, z + 6.4, z + 5.8, C.ink);
        eyeball(g, { x, y, r: z, wince: dark && s.mood === 'hurt' && p.lid[i] > 0.9 ? (i ? -1 : 1) : wince, look: { x: lerp(lerp(nx, i ? -1.05 : 1.05, p.cross), 0, lean) + cross, y: lerp(lerp(ny, 0.5, p.cross), 0.3, lean) - p.flat * (dark || i ? 0 : 1.15) }, pupil: p.pupil[i] * (1 - lean * 0.4) * (1 - 0.3 * l2), top: Math.max(lerp(p.lid[i], -0.1, Math.max(l3, l2 * 0.4)) * (1 - lean), shut), bot: Math.max(p.bot[i] * (1 - l3), shut * 0.4), ang: (i ? -1 : 1) * lerp(p.slant, -0.3, l3), glad: p.glad > 0.5, floor: brink }, paint); if (pop) g.restore();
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
     Both his hands are busy. What holds the page is a piece that came off the world: one volcano and a flag, because he had been there first. It stands in the
     paper as if the paper were the sea, and when your thumb comes near it goes under.
     Its own space: 0,0 is the middle of the shore, on the page's edge. What is below 0 lies on the page, so there is not much of that.
       heat 0..1 how close it is to going off    blow 0..1 the fountain    under 0..1 how deep    hop it has been thrown up    gust the flag leans    fire 1 round two    puff how much it smokes */
  const SHORE = { x: 66, y: -3, k: 0.94 }, CRATER = [-3, -90];
  function buildIsle() {
    seed(116000); const I = (A.isle = {});
    I.cone = form('-80,16! -60,-16 -46,-46 -33,-84! -23,-93 -11,-87 1,-95 13,-89 26,-85! 41,-48 60,-14 86,16! 42,24 -36,24', { w: [2.4, 8], shade: 0.7, rough: 1.1 });
    I.dark = blot('10,-104! 22,-58! 14,-40! 38,34! 120,34! 100,-104!');
    I.snow = form('-50,-46! -31,-90! -11,-96 12,-96 28,-90! 50,-40! 32,-58! 20,-28! 2,-56! -14,-30! -26,-58! -40,-38!', { w: [2, 4] });
    I.beach = form('-108,14 -98,-2 -70,-10 -20,-12 40,-11 84,-6 106,8 107,20 90,29 46,35 -6,37 -58,34 -94,27', { w: [2.6, 6.5], shade: 1.2, rough: 1 });
    I.wood = form('-98,12 -94,0 -82,-10! -76,-22 -64,-12! -56,-26 -42,-10! -30,-18 -20,-7! -8,-14 6,-6! 16,-18 30,-6! 42,-22 56,-7! 68,-18 82,-3! 96,8 93,16 66,24 10,27 -50,25 -86,20', { w: [2, 5.4], shade: 1.1, rough: 0.8 });
    I.woodSh = blot('-110,24! -50,18 10,16 60,4 110,-10! 120,50! -110,50!');

  }
  function isle(g, t, q, k) {
    const I = A.isle, calm = Stage.calm ? 0 : 1, down = k.under * 150, z = SHORE.k; if (k.under > 0.985) return;
    at(g, q.x, q.y, 0, z, () => {
      const wet2 = k.under > 0.02, part = (yb, rx, ry, fn) => { if (!wet2) return fn(); g.save(); g.beginPath(); g.moveTo(-200, -360); g.lineTo(200, -360); g.lineTo(200, yb); g.lineTo(rx, yb); g.ellipse(0, yb, rx, ry, 0, 0, Math.PI); g.lineTo(-200, yb); g.closePath(); g.clip(); fn(); g.restore(); };       // cut off where the water stands
      if (wet2) { const w = 1 - Math.pow(clamp((k.under - 0.6) / 0.4), 2); dot(g, 2, 17, 114 * w, 25 * w, C.ink); dot(g, 0, 15.6, 106 * w, 20 * w, C.deep); if (w > 0.3) for (const [y, l] of [[12, 50], [22, 34]]) line(g, [[-l * w - 6, y, 0.6], [0, y + 4 * w, 3.6 * w], [l * w, y - 1, 0.6]], C.pale); }
      else dot(g, 12, 23, 112, 23, C.ink);
      g.translate(noise1(t * 34, 3) * 2.6 * k.heat * calm, -k.hop); if (k.hop > 1) g.rotate(Math.sin(k.hop * 0.13) * 0.05);
      const low = (fn) => { g.save(); g.translate(0, down); fn(); g.restore(); };
      part(16, 106, 19, () => low(() => I.beach.draw(g, C.pale, C.ink)));
      if (k.puff * (1 - k.under) > 0.03 || k.blow > 0) part(16, 80, 10, () => low(() => { smoke(g, t, k); fountain(g, t, k); }));
      part(14, 82, 10, () => low(() => { I.cone.draw(g, C.deep, C.ink); if (k.fire < 0.5) I.cone.within(g, () => I.snow.draw(g, C.pale, C.ink)); shade(g, I.cone, () => I.dark.fill(g, C.ink)); lava(g, t, k); crater(g, t, k); }));
      part(12, 200, 0.1, () => low(() => { g.save(); g.beginPath(); g.rect(-220, -400, 440, 408); g.clip(); at(g, 64, 22, 0.05 + k.gust * 0.2, 0.72, () => banner(g, t, 1, clamp(k.gust * 1.6), 4.2 + 5 * k.heat, C.pale, C.ink, 1.4, -1)); g.restore(); }));
      part(14, 98, 15, () => low(() => { I.wood.draw(g, C.accent, C.ink); shade(g, I.wood, () => I.woodSh.fill(g, C.ink)); }));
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
  /* a split in the paper through these points. w: how far it gapes */
  function split(g, q, w, hot) { if (w < 0.6 || q.length < 2) return; const n = q.length - 1, P = (k, pad) => q.map(([x, y], i) => [x, y, (w * k * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, (i + 0.35) / n))) * (0.72 + 0.42 * Math.abs(hash(i * 7 + (y | 0))))) + pad, 1]); line(g, P(1, 5), C.ink); if (hot) { line(g, P(0.66, 0), C.hot); if (w > 9) line(g, P(0.22, 0), C.pale); } }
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
    for (const k in L) if (k !== 'flood') L[k].paint();
    [...R.sprites, ...K.sprites, ...A.sprites].forEach((s) => s.bake());
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...R.sprites, ...K.sprites, ...K.late, ...A.sprites].forEach((s) => s.free()); R = K = W = A = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.geography = { moods: ['crossed'], palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat };
})(window.BT = window.BT || {});

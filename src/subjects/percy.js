/* BLEEDTHROUGH: Detention. Percy, teacher's pet.

   He was made with a ruler and a pair of compasses: round eyes, a three-cornered nose, a square smile, freckles in rank and file. One thing
   about him is not under control, and that is the arm. It has been up since September. The parts, in order:
     ROOM     a blackboard that can turn over, and the apples nobody ever took
     ONE TWO  his poses before and after half health. After it the arm has grown all the way round and come back down to point at him
     PERCY    parts, then draw
     APPLE    his other hand, and the only honest face in the room: what the apple sees is always the opposite of what you see
     TWIST    the neat line through the middle of the page
   Everything about him is a mirror, because that is his trick. At half health the whole picture changes to its opposite, green for red */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, bristles } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, track, mix, lay, corner, hash } = F, Stage = BT.Stage;

  const C = { ink: '#101018', deep: '#c21f3a', hot: '#3fae5a', accent: '#ffd84d', pale: '#f6f0e6' };
  const SKIN = { fill: C.pale, ink: C.ink, nail: C.pale, hi: C.pale };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const mirror = (s) => s.replace(/(^|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');

  /* how hard this blow was, 0.35 .. 1: s.hurt is over in half a second, the face he pulls lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  /* like Figure.poser, but nothing starts and stops together: the eyes are there first, the head follows, the body is dragged along and the hands
     come last. Before a slow move there is a small one the other way. WHEN: [seconds later than the eyes, how long, as a share of the mood's speed].
     Hit again before the last blow is over he stays in it, instead of coming to it once more */
  const WHEN = { lead: [0, 0.28], iris: [0, 0.4], cross: [0, 0.6], open: [0, 0.4], sq: [0, 0.5], wince: [0, 0.6], brow: [0.012, 0.6], mouth: [0.03, 0.75], body: [0.06, 1.1], s: [0.05, 1.05], j1: [0.045, 1.15], j2: [0.03, 1.25], w: [0.03, 1.35], hr: [0.05, 1.25], fg: [0.05, 0.9], ap: [0.02, 1.15], hd: [0.02, 1.15], el: [0.05, 1.1], tr: [0.1, 0.5], page: [0, 1] };
  function actor(poses, speed) {
    let now = null, from = null, mood = null, was = 0, d = 0; const lean = (u) => (u <= 0 ? 0 : u < 0.2 ? -0.085 * Math.sin(u / 0.2 * Math.PI) : outBack((u - 0.2) / 0.8));
    return (s, t) => {
      const m = poses[s.mood] ? s.mood : 'idle', again = m === 'hurt' && mood === m && s.moodT < was, p = poses[m], to = m === 'idle' ? poses.idle : mix(poses.idle, p(s.moodT, t, s), 1);
      // crossed out already: then he goes gently
      if (again) from = null; else if (m !== mood || s.moodT < was) { from = now; d = m === 'dying' && mood === 'crossed' ? 0.6 : speed[m] || 0.34; } mood = m; was = s.moodT; const slow = d >= 0.2; if (!from || s.moodT > d * 1.4 + 0.08) return (now = to);
      now = {}; for (const k in to) { const [late, share] = WHEN[k] || [0.03, 1], u = (s.moodT - late * (slow ? 1 : 0.35)) / (d * share); now[k] = u >= 1 ? to[k] : mix(from[k], to[k], slow ? lean(u) : clamp(u)); } return now;
    };
  }
  /* a value that arrives a little late and a little too far, for whatever hangs off him. k stiffness, d damping */
  function spring(k, d) { let x = null, v = 0, last = 0; return (t, to) => { const dt = t - last; last = t; if (x === null || dt <= 0 || dt > 0.25) { v = 0; return (x = to); } for (let n = Math.ceil(dt / 0.012), h = dt / n; n > 0; n--) { v += ((to - x) * k - v * d) * h; x += v * h; } return x; }; }

  let R = null, K = null, L = null;                                    // room, kid, layers

  /* ================================================================ ROOM */
  const chalk = (g, str, x, y, size, color, font = 'Hand') => { g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, x, y); };
  const APPLE = '0,-40! -14,-50 -36,-48 -52,-28 -55,2 -43,32 -21,49 0,45 21,49 43,32 55,2 52,-28 36,-48 14,-50', SHADE = '64,-60! 41,-42 48,-8 33,26 3,41 -34,40! -30,70! 80,70!';
  const slab = (g, a, y, w, h, s) => { g.beginPath(); g.moveTo(a, y); g.lineTo(a + s, y - h); g.lineTo(a + s + w, y - h - 2); g.lineTo(a + w, y - 2); g.fill(); };      // one pane of the window, on anything that has been polished
  /* one a day, the oldest on the left. age 0 this morning .. 1 September */
  function oldApple(g, x, y, r, age, sd) {
    at(g, x, y, hash(sd) * 0.1, r / 50, () => {
      if (age >= 1) {                                                  // it has given up being an apple
        brush('0,-34,9 -5,-56,8 -18,-66,5', { rough: 0.3 }).fill(g, C.ink); form('-34,-42! 0,-32 34,-44! 13,-16 12,14 36,46! 0,38 -36,46! -13,14 -13,-16', { w: [3.4, 9], rough: 0.6 }).draw(g, C.pale, C.ink); blot('6,-36! 34,-44! 13,-16 12,14 36,46! 8,42 14,10 6,-10!').fill(g, C.ink); for (const [y0, y1] of [[-42, -26], [46, 31]]) blot(`-34,${y0}! 0,${y0 + (y1 - y0) * 0.6} 34,${y0 - 2}! 24,${y1} 0,${y1 + (y1 - y0) * 0.45} -24,${y1}!`, { rough: 0.6 }).fill(g, C.deep); dot(g, -3, 2, 4, 7, C.ink, 0.2); return;
      }
      const s = age * 11, body = form(`0,${-38 + s}! -14,${-48 + s} -36,${-46 + s * 1.5} -52,${-26 + s} -54,4 -44,32 -22,48 0,44 22,48 44,32 54,4 52,-26 36,${-46 + s} 14,${-48 + s}`, { w: [3, 9], rough: 0.4 + age * 1.6 });
      brush(`0,${-32 + s},8 ${3 - age * 18},${-50 + s},7 ${11 - age * 40},${-62 + s * 2.4},8`, { rough: 0.4 }).fill(g, C.ink); if (age < 0.4) form('5,-54! 20,-73 46,-73! 35,-54 18,-49', { w: [2, 5], rough: 0.4 }).draw(g, C.hot, C.ink);
      body.draw(g, C.deep, C.ink); body.within(g, () => { blot(SHADE, { rough: 1 }).fill(g, C.ink); if (age > 0.6) blot('-60,8! -36,-4 -22,14 -4,10 8,28! 0,60! -60,60!', { rough: 1.6 }).fill(g, C.accent); if (age > 0.6) for (const [a, b, q] of [[-34, 20, 6], [-16, 30, 5], [-24, -20, 7]]) dot(g, a, b, q, q * 0.8, C.ink); if (age > 0.3) all(['-42,-18,1.4 -30,-8,6 -30,6,1.4', '-20,-34,1.4 -10,-20,6 -14,-4,1.4'], brush, { rough: 0.6 }).fill(g, C.ink); });
      if (age < 0.4) { g.fillStyle = C.pale; slab(g, -44, -2, 9, 26, 6); slab(g, -30, -4, 4, 26, 6); }
    });
  }
  /* after half health they have all come round to his way of thinking */
  function fanApple(g, x, y, r, sd) {
    at(g, x, y, hash(sd) * 0.12, r / 50, () => {
      brush('0,-34,8 4,-52,7 13,-66,9', { rough: 0.4 }).fill(g, C.ink); form('5,-54! 20,-73 46,-73! 35,-54 18,-49', { w: [2, 5], rough: 0.4 }).draw(g, C.accent, C.ink);
      const b = form(APPLE, { w: [3, 9], rough: 0.6 }); b.draw(g, C.hot, C.ink); b.within(g, () => blot(SHADE, { rough: 1 }).fill(g, C.ink));
      for (const d of [-1, 1]) { dot(g, d * 19 - 2, -13, 16, 16, C.ink); dot(g, d * 19 - 2, -13, 12, 12, C.pale); }
      g.fillStyle = C.ink; g.beginPath(); g.moveTo(-40, 5); g.quadraticCurveTo(-2, 12, 36, 5); g.quadraticCurveTo(40, 26, 32, 33); g.quadraticCurveTo(-2, 42, -36, 33); g.quadraticCurveTo(-44, 26, -40, 5); g.fill(); g.fillStyle = C.pale; for (let i = 0; i < 5; i++) for (const q of [0, 1]) g.fillRect(-34 + i * 13.2, 11.6 + q * 11.6, 10.6, 9.4);
    });
  }
  const BOT = -146;                                                    // where the board ends and the ledge begins
  const ROW = [[-352, 1], [-300, 1], [-252, 0.9], [-204, 0.62], [-150, 0.35], [214, 0], [268, 0], [322, 0], [376, 0]];      // x, age
  function paintRoom(g, v, worse) {
    seed(260000 + worse * 300); g.fillStyle = C.ink; g.fillRect(-520, -520, 1040, 1500);
    blot(`-440,-440! 440,-440! 436,${BOT}! 0,${BOT + 1} -438,${BOT}!`, { rough: 1.4, step: 9 }).fill(g, worse ? C.deep : C.hot);
    // the light comes from the left. On a phone that is wide enough you can see where it stops
    blot('296,-440! 288,-330 300,-240 286,-140! 460,-140! 460,-440!', { rough: 1.6, step: 8 }).fill(g, C.ink); feather('296,-436 288,-330 300,-240 288,-146', { n: 24, len: [14, 44], w: 12, dir: Math.PI - 0.1, flat: 1 }).fill(g, C.ink);
    if (!worse) for (const x of [-226, -346]) for (let i = 0; i < 6; i++) chalk(g, ['I will put', 'my hand', 'down.'][i % 3], x, -326 + i * 24.5, 21.5, C.pale);
    else {                                                             // the same neat hand to begin with
      chalk(g, 'me me me', -350, -322, 21.5, C.pale); for (const [x, y, z, a] of [[-352, -262, 76, -0.07]]) at(g, x, y, a, 1, () => chalk(g, 'ME', 0, 0, z, C.ink, 'Display'));
    }
    // the ledge
    blot(`-460,${BOT - 3}! 460,${BOT - 3}! 460,${BOT + 14}! -460,${BOT + 14}!`, { rough: 0.7 }).fill(g, C.ink); blot(`-460,${BOT + 0.5}! 460,${BOT + 0.5}! 460,${BOT + 8.5}! -460,${BOT + 8.5}!`, { rough: 0.5 }).fill(g, C.accent);
    ROW.forEach(([x, age], i) => (worse ? fanApple(g, x, BOT - 28, 28, i + 3) : oldApple(g, x, BOT - 27, 27, age, i + 3)));
    // under the ledge: a notice, for phones with room for it
    if (!worse) at(g, 276, -74, 0.03, 1, () => { form('-61,-44! 67,-46! 67,44! -60,46!', { w: [2.4, 6], rough: 0.8 }).draw(g, C.pale, C.ink); chalk(g, 'days since', -40, -27, 19, C.ink); chalk(g, 'anybody asked', -53, 31, 18, C.ink); chalk(g, '94', -24, 1, 40, C.deep, 'Display'); dot(g, 0, -44, 6, 6, C.ink); dot(g, -0.8, -44.8, 3.8, 3.8, C.accent); });
    // the desk
    g.fillStyle = C.ink; g.fillRect(-520, 2, 1040, v.b + 30); const Q = rnd(26);
    for (let i = 0; i < 14; i++) { const d = i % 2 ? 1 : -1, y = 16 + Q() * Math.max(60, v.b - 20), x = d * Q.range(236, 420), l = Q.range(50, 150); brush(`${x - l},${y},.2 ${x - l * 0.3},${y + 2},${Q.range(1, 2.2)} ${x + l},${y - 1},.2`, { rough: 0.6, step: 9 }).fill(g, worse ? C.deep : C.hot); }
  }
  function buildRoom() { R = {}; L.room = Stage.layer((g, v) => paintRoom(g, v, 0)); L.worse = Stage.layer((g, v) => paintRoom(g, v, 1)); }
  /* old blackboards turn over. On the back it only says one thing */
  function classroom(g, t, s) {
    const e = s.enraged; if (L.worse.dirty && (e > 0 || s.hp < 0.7)) L.worse.paint();
    const u = smooth(0.1, 0.9, e); lay(g, u > 0.5 ? L.worse : L.room);
    if (u > 0.01 && u < 0.99) { const k = Math.abs(Math.cos(u * Math.PI)), mid = -300, h = 154 * k; g.fillStyle = C.ink; g.fillRect(-470, -470, 940, mid - h + 470); g.fillRect(-470, mid + h, 940, BOT - 4 - mid - h); g.fillStyle = C.accent; g.fillRect(-470, mid - h - 5, 940, 5); g.fillRect(-470, mid + h, 940, 5); }
    else if (u >= 0.99) {                                              // his public. It looks where he looks, all of it, and it blinks as one
      const lids = F.blink(t, 5.7, 2) > 0.3, w = s.mood === 'dread' ? Math.sin(t * 9) : 0; g.fillStyle = C.ink; g.beginPath(); for (const [x] of ROW) for (const d of [-1, 1]) { const cx = x + (d * 19 - 2) * 0.56, cy = BOT - 28 - 13 * 0.56, dx = clamp((s.look.x - x) / 160, -1, 1) * (w ? 0 : 1) + w, dy = clamp((s.look.y - cy) / 200, -1, 1); if (lids) { g.moveTo(cx + 7.4, cy); g.arc(cx, cy, 7.4, 0, TAU); } else { g.moveTo(cx + dx * 3.6 + 2.8, cy + dy * 3.4); g.arc(cx + dx * 3.6, cy + dy * 3.4, 2.8, 0, TAU); } } g.fill();
    }
    if (u < 0.5) for (let i = 0; i < 3; i++) {                         // somebody appreciates the old ones
      const a = t * (2.1 + i * 0.4) + i * 2.1, x = -238 - i * 34 + Math.sin(a) * (20 + i * 5) + Math.sin(a * 2.7) * 7, y = -206 - i * 7 + Math.cos(a * 1.3) * 15, f = Math.sin(t * 70 + i) > 0 ? 1 : 0.4; dot(g, x, y, 3.4, 2.7, C.ink, a); for (const d of [-1, 1]) dot(g, x + d * 3.4, y - 3.4 * f, 3, 1.7, C.ink, d * 0.7 * f);
    }
  }

  /* ================================================================ ONE and TWO
     Head space: 0,0 is between his eyes; the head hangs at HEAD. Everything else is in scene space. A pose is plain numbers:
       head   x y turn size       eyes  open [l, r] 0 shut .. 1 .. 1.3, sq [l, r] 1 laughs them shut, iris size, wince [l, r], lead [x, y, weight], cross 1 both look at his own nose
       brow   [up, slant (+ angry)] each        mouth see smile(): on 1 as practised .. 0 what is underneath        bite 1 the apple is in it        tongue 1 has its hand up as well
       hair   one hair: 0 where it belongs .. 1 in his face      mess freckles out of line      wild 0 combed .. 1 not       gloom the shade goes across his forehead, by ruler. Never further down than the brows
       body   x y turn       bow turn of the bow tie, which is only a clip       sweat, sink
       s j1 j2 w   THE arm: shoulder, elbow, the corner it goes round, wrist. hr fg hb: turn, fingers, 1 the back of the hand. shake how much it trembles. over: it is above the page
       ap     the apple: x y turn size. page 1 it stands on the corner of your page, if it may. grip 1 holds it, 2 let go of it, 3 has hold of his own sleeve. hd the hand without apple, el the elbow
       crush  0..1           gift 1 it stays on your page whatever happens, leave 0..1 without the hand           tr what the apple sees: [brow (- worried), mouth (- down), open, tears, eyes shut] */
  const HEAD = [-24, -197], H = F.hand;
  const REST = { curl: [0.14, 0.12, 0.16, 0.24], spread: 0.3, thumb: -0.4, tuck: 0.3, lean: 0 }, SCRATCH = { curl: [0.42, 0.4, 0.44, 0.5], spread: 0.3, thumb: -0.6, tuck: 0.4, lean: 0 };
  const SLAP = { up: 0.24, down: 0.33, ding: [0.62, 0.76], off: 0.84, back: 1.16 };      // seconds into the attack mood. It says ooh, ooh, ooh, and then he taps twice, where the teacher has her bell
  const add = (v, dx, dy) => [v[0] + dx, v[1] + dy, ...v.slice(2)];
  const ding = (mt) => { let k = 0; for (const at of SLAP.ding) { const u = mt - at; k += u < -0.09 || u > 0 ? 0 : u < -0.03 ? smooth(-0.09, -0.04, u) : -u / 0.03; } return k; };
  const pat = (mt, a) => { const k = (mt - a) / 0.26; return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
  /* the only time anybody pats him on the head it is himself. Then he does not need the apple any more. from: the arm as it was */
  const goodbye = (from) => (mt, t) => {
    const go = smooth(0.2, 0.86, mt), arc = Math.sin(go * Math.PI), p = pat(mt, 0.98) + pat(mt, 1.36), real = smooth(1.02, 1.2, mt), zz = smooth(1.9, 2.4, mt), jolt = 1 - smooth(0.1, 0.24, mt), to = { s: [128, -78], j1: [186, -292], j2: [58, -338], w: [-22, -300] }, L2 = (k) => [lerp(from[k][0], to[k][0], go), lerp(from[k][1], to[k][1], go)];
    const w = L2('w'); w[0] -= arc * 30; w[1] = Math.max(w[1], -520) + p * 15 - pat(mt, 0.84) * 6 + zz * 8; const j2 = L2('j2'); j2[1] -= arc * 10;
    return { x: -8 * jolt - 2 * go, y: lerp(from.y - 10 * jolt, 58, go) + p * 14, turn: -0.12 * jolt - 0.08 * real + 0.05 * pat(mt, 1.36), size: 0.97, open: [1.25 - 0.95 * go - 0.3 * real, 1.25 - 0.95 * go - 0.3 * real], sq: [real, real], iris: 0.8, lead: [0.35, -0.95, 1 - jolt], brow: [[18, -0.7], [20, -0.7]], cross: 0,
      mouth: { on: 1 - smooth(0.05, 0.15, mt), w: 50, h: 35, up: 8, jaw: 0, skew: 0.5 * real, sad: 0.8 - 2.4 * real }, hair: 1, mess: 1, wild: from.wild * (1 - real * 0.7), body: [0, 26 * go, 0.02], bow: 0.3, s: L2('s'), j1: [lerp(from.j1[0], to.j1[0], go) + 24 * arc, lerp(from.j1[1], to.j1[1], go)], j2, w, hr: lerp(from.hr, 3.12, go), fg: mix(H.point, REST, smooth(0.14, 0.4, mt)), hb: 1, shake: 0,
      ap: [-158, -46, -0.16, 1], page: smooth(1.5, 1.74, mt), gift: mt > 1.5 ? 1 : 0, leave: smooth(1.86, 2.2, mt), grip: 1, tr: [0, real ? 1 : -0.6, 0, 0, zz], sweat: 0, sink: 330 * inCubic(clamp((mt - 2) / 1.7)), };
  };
  const ONE = {
    /* composed. All of him is a school photograph except the arm */
    idle: {
      x: 0, y: 0, turn: -0.05, size: 1, open: [1, 1], sq: [0, 0], iris: 1, wince: [0, 0], lead: [0, 0, 0], cross: 0, brow: [[0, 0], [2, 0]],
      mouth: { on: 1, w: 58, h: 35, up: 9, jaw: 0, skew: 0, sad: 0 }, bite: 0, tongue: 0, hair: 0, mess: 0, wild: 0, gloom: 0, body: [0, 0, 0], bow: 0, sweat: 0, sink: 0,
      s: [122, -104], j1: [147, -262], j2: [164, -420], w: [172, -600], hr: 2.62, fg: H.point, hb: 1, shake: 1, over: 0,
      ap: [-130, -45, -0.08, 1], page: 1, gift: 0, leave: 0, grip: 1, hd: [-120, -40, 0], el: [-140, 80], crush: 0, tr: [1, -1, 0, 0, 0],
    },
    /* polishes it on his lapel, holds it out, admires it. Yours is probably fine too */
    smug: (mt, t) => { const k = (t % 2.5) / 2.5, out = smooth(0.52, 0.6, k) * (1 - smooth(0.9, 0.98, k)), r = Math.sin(t * 17) * (1 - out); return {
      x: -4 - out * 8, y: -8 + r * 1.4, turn: 0.13 - out * 0.17, open: [0.36 + out * 0.4, 0.3 + out * 0.4], lead: [lerp(0.1, -0.9, out), lerp(0.95, 0.3, out), 0.9], brow: [[10 + 6 * out, -0.2], [13, -0.3]], mouth: { on: 1, w: 62, h: 31, up: 17, jaw: 0 },
      ap: [lerp(-76, -170, out), lerp(-52, -112, out) + r * 11, 1.18 - out * 1.3, 1], page: 0, el: [lerp(-232, -196, out), lerp(6, 60, out)], shake: 0.7, tr: [-1, -0.9, 0.2, 1, 0], s: [124, -110], body: [0, -4, 0.02],
    }; },
    /* asks the only person in the room who understands him. The smile is off, nobody is looking */
    think: (mt, t) => ({
      x: -14, y: 2, turn: -0.12, open: [0.8, 0.92], lead: [-0.96, 0.02 + 0.05 * Math.sin(t * 2), 0.95], brow: [[12, -0.25], [-3, 0.35]], mouth: { on: 0, w: 44, h: 30, up: 6, jaw: 0, skew: 0.8, sad: -0.3 + 0.5 * Math.sin(t * 5) },
      ap: [-187, -178 + Math.sin(t * 1.7) * 4, -0.08 + Math.sin(t * 1.7) * 0.05, 1.04], page: 0, el: [-206, 64], shake: 0.8, tr: [0.3, 0, 0.25 + 0.6 * Math.abs(Math.sin(t * 6.4)), 0, 0], hair: 0.15,
    }),
    /* that was his square. The smile stays where it is, everything round it leaves */
    rattled: (mt, t) => { const hop = Math.abs(Math.cos(mt * 7.4)) * Math.exp(-mt * 0.9); return {
      x: 16 + Math.sin(t * 38) * 1.3, y: -20, turn: 0.07, open: [1.3, 1.32], iris: 0.46, brow: [[20, -0.6], [23, -0.6]], mouth: { on: 1, w: 46, h: 31, up: -5, jaw: 17 + Math.sin(t * 31) * 2.4 }, hair: 1, mess: 0.55, body: [-2, -20, 0.01], bow: 0.12,
      s: [120, -134], j1: [143, -296], shake: 2.4, sweat: 1, ap: [-186, -182 - 84 * hop, mt * 5, 0.94], page: 0, grip: 2, hd: [-182, -34 - 16 * hop, -0.1], el: [-200, 80], tr: [-0.3, 1, 0.7, 0, 1],
    }; },
    /* he swings from his own arm like a coat. The apple is safe. The apple is always safe */
    hurt: (mt, t, s) => { const b = force(s), k = 1 - smooth(0.3, 1.1, mt) * 0.45, sw = Math.sin(clamp(mt - 0.12, 0, 9) * 8.6) * Math.exp(-mt * 1.5) * (0.6 + b), w = mt > 0.3 && !Stage.calm ? Math.sin(t * 33) : 0; return {
      x: (26 + 22 * b) * k - 34 * sw + w * 1.6, y: 2 - 12 * b + 6 * Math.abs(sw), turn: 0.2 + 0.24 * b * k - 0.26 * sw, size: 1 + 0.03 * b, wince: [1.05, 0], open: [0, 1.26], iris: 0.42, brow: [[-6, 0.5], [24, -0.8]], lead: [-0.5 + 0.3 * w, 0.2, 1], mouth: { on: 1, w: 50, h: 33, up: 3, jaw: 15 + 13 * b + w, skew: -1.7 * k },
      hair: 1.2, mess: 1, body: [(20 + 14 * b) * k - 26 * sw, -10, 0.09 * k - 0.06 * sw], bow: -1.05 * b * k - 0.4 + 0.5 * sw, s: [122 + (20 + 14 * b) * k - 26 * sw, -124], j1: [146 + (22 + 12 * b) * k - 18 * sw, -276], j2: [166, -420], shake: 0.6, sweat: 0.7,
      ap: [-176 - 6 * sw, -246 - 26 * b * k + 8 * sw, -0.24 - 0.2 * b, 1], page: 0, el: [-212, -40], tr: [0, 1, 1, 0, 1],
    }; },
    /* for once he would rather not be asked, and it will not come down */
    dread: (mt, t) => { const pull = Math.sin(t * 9); return {
      x: 2 + pull * 2, y: 6 + pull * 3, turn: 0.09 + pull * 0.012, open: [1.3, 1.3], iris: 0.38, lead: t % 1.7 < 0.7 ? [0.9, -0.6, 0.9] : [0, 0.7, 0.7], brow: [[22, -0.8], [24, -0.8]], mouth: { on: 1, w: 42, h: 30, up: -3, jaw: 46 }, bite: 1, hair: 0.8, mess: 0.4, body: [2, 6 + pull * 3, 0.03],
      s: [126, -92 + pull * 4], j1: [184 + pull * 7, -222 + pull * 8], j2: [158, -404], shake: 2.6, sweat: 1, page: 0, grip: 3, hd: [96 + pull * 2, -152 + pull * 8, 1.05], el: [-30, 34], ap: [-22, -108, 0, 0.8], tr: [0.9, 1, 0, 0, 0],
    }; },
    /* the lights go out from the top down, and the smile does not know about it */
    windup: (mt, t) => { const k = smooth(0, 0.8, mt), j = k * (Stage.calm ? 0.2 : 1); return {
      x: -18 + Math.sin(t * 43) * 1.2 * j, y: 22, turn: -0.05, size: 1.08, open: [0.9, 0.92], iris: 0.5, brow: [[-9, 0.8], [-9, 0.8]], gloom: k, mouth: { on: 1, w: lerp(58, 73, k), h: lerp(35, 42, k), up: 20 }, s: [lerp(122, 130, k), -106], j1: [lerp(146, 196, k), -262 + 12 * k], j2: [lerp(164, 158, k), lerp(-420, -388, k)], w: [lerp(172, 112, k), -580], shake: 1 + 2.6 * k, body: [-4, 4, -0.02],
      ap: [-164 + Math.sin(t * 47) * 1.6 * j, -128 + Math.sin(t * 41) * 1.6 * j, -0.16, 1], page: 0, el: [-196, 60], crush: k, tr: [-1, -1, 0.9, 0.5, 0],
    }; },
    /* it does come down. Once, and then it is up again as if nothing had happened */
    attack: (mt) => { const d = ding(mt); return {
      x: track(mt, [[0, -18], [SLAP.up, 12], [SLAP.down, -32, 1], [SLAP.off, -28], [SLAP.back, 0]]), y: track(mt, [[0, 22], [SLAP.up, -22], [SLAP.down, 30, 1], [SLAP.off, 26], [SLAP.back, 0]]) - 9 * d, size: track(mt, [[0, 1.06], [SLAP.up, 0.97], [SLAP.down, 1.13, 1], [SLAP.back, 1]]), turn: track(mt, [[0, 0.02], [SLAP.up, 0.14], [SLAP.down, -0.18, 1], [SLAP.off, -0.16], [SLAP.back, -0.05]]),
      open: [1.2, 1.2], iris: 0.5, brow: [[4 + 14 * d, 0.7], [4 + 14 * d, 0.7]], gloom: track(mt, [[0.1, 1], [SLAP.up, 0]]), mouth: { on: 1, w: 60, h: 36, up: 10, jaw: track(mt, [[0, 0], [SLAP.up, 30], [SLAP.down, 54, 1], [SLAP.off, 40], [SLAP.back, 0]]) }, hair: 1, body: [track(mt, [[SLAP.up, 0], [SLAP.down, -20, 1], [SLAP.off, -16], [SLAP.back, 0]]), track(mt, [[SLAP.up, -18], [SLAP.down, 16, 1], [SLAP.back, 0]]), 0],
      s: track(mt, [[0, [130, -106]], [SLAP.up, [128, -138]], [SLAP.down, [160, -70], 1], [SLAP.off, [156, -72]], [SLAP.back, [122, -104]]]), j1: track(mt, [[0, [196, -250]], [SLAP.up, [200, -300]], [SLAP.down, [206, -214], 1], [SLAP.off, [204, -216]], [SLAP.back, [146, -262]]]), j2: track(mt, [[0, [158, -388]], [SLAP.up, [168, -430]], [SLAP.down, [120, -124], 1], [SLAP.off, [122, -128]], [SLAP.back, [156, -420]]]), w: add(track(mt, [[0, [112, -580]], [SLAP.up, [128, -620]], [SLAP.down, [44, -44], 1], [SLAP.off, [46, -48]], [SLAP.back, [162, -600]]]), 5 * d, -17 * d),
      hr: track(mt, [[SLAP.up, 3.3], [SLAP.down, 3.5, 1], [SLAP.back, 3]]) - 0.1 * d, fg: H.open, over: mt > 0.26 && mt < 1.06 ? 1 : 0, shake: 1, ap: [-150, -84, -0.2, 1], page: 0, el: [-186, 70], tr: [-1, -1, 1, 1, 1],
    }; },
    /* ME. Even the tongue has its hand up */
    roar: (mt, t) => ({
      x: 12 + Math.sin(t * 47) * 2.4, y: -14 + Math.sin(t * 41) * 2, turn: 0.07 + Math.sin(t * 5) * 0.04, size: 1.05, open: [1.28, 1.28], iris: 0.42, brow: [[12, 0.4], [12, 0.4]], mouth: { on: 1, w: 57, h: 30, up: 4, jaw: 68 + Math.sin(t * 29) * 4 }, tongue: 1, hair: 1, mess: 0.5, body: [0, -14, 0], bow: Math.sin(t * 31) * 0.1,
      s: [120, -130], j1: [146, -300], shake: 3, sweat: 0.6, ap: [-190, -196 + Math.sin(t * 13) * 7, -0.24, 0.96], page: 0, el: [-214, -6], tr: [0, 0.2, 0, 0, 1],
    }),
    /* a cross. On him. The arm goes the way of a road sign that has been hit by a car */
    crossed: (mt, t) => { const j = 1 - smooth(0.05, 0.2, mt), h = smooth(0.12, 0.4, mt), flop = h + 0.1 * Math.sin(clamp((mt - 0.4) * 4) * Math.PI); return {
      x: 22 * j - 4, y: 16 * j + 2, turn: 0.17 * j - 0.02, open: [1.12, 1.12], iris: 0.72, cross: 1 - j, brow: [[6 + 8 * h, -0.1], [6 + 8 * h, -0.1]], mouth: { on: 0, w: 40, h: 30, up: 0, sad: 0.9, skew: 0 }, hair: 1, mess: 0.8, body: [10 * j, 4 * j, 0], bow: 0.42 * h,
      s: [122, -100], j1: [150, -262 - 8 * j], j2: [lerp(156, 262, flop), lerp(-420, -276 + 14 * flop, flop)], w: [lerp(162, 440, flop), lerp(-600, -250, flop)], shake: j, ap: [-112, -50, -0.12, 1], page: 0, tr: [0, 1, 1, 0, 1],
    }; },
    dying: goodbye({ s: [122, -104], j1: [146, -262], j2: [156, -430], w: [164, -520], hr: 3.3, wild: 0, y: 0 }),
  };
  const GRIN = { on: 1, w: 68, h: 58, up: 17, jaw: 0, skew: 0, sad: 0 };
  const TWO = {
    /* me. me. me. One eye is on your square, the other is on his already */
    idle: {
      x: 2, y: 44, turn: -0.06, size: 0.95, open: [1.12, 1.12], sq: [0, 0], iris: 0.72, wince: [0, 0], lead: [0, 0, 0], cross: 0, brow: [[5, 0.25], [7, 0.25]],
      mouth: GRIN, bite: 0, tongue: 0, hair: 1, mess: 1, wild: 1, gloom: 0, body: [0, 24, 0], bow: 0.34, sweat: 0, sink: 0,
      s: [130, -70], j1: [172, -322], j2: [-174, -325], w: [-178, -272], hr: 2.62, fg: H.point, hb: 1, shake: 1.2, over: 0,
      ap: [-134, -42, -0.08, 1], page: 1, gift: 0, leave: 0, grip: 1, hd: [-120, -40, 0], el: [-140, 80], crush: 0, tr: [-1, -1, 0.5, 1, 0],
    },
    /* behind the ear. He does it best himself */
    smug: (mt, t) => { const q = Math.sin(t * 25) * (t % 2.1 < 1.6 ? 1 : 0.1); return {
      x: -8 + q * 0.8, y: 48, turn: -0.2 + q * 0.012, open: [0, 0.3], sq: [1, 0], lead: [0.3, 0.8, 0.8], brow: [[6, -0.3], [13, -0.3]], mouth: { ...GRIN, w: 70, h: 44, up: 26, skew: -0.4 }, w: [-172, -238 + q * 4], hr: 2.46 + q * 0.07, fg: { ...SCRATCH, curl: SCRATCH.curl.map((c, i) => c + 0.14 * q * (i % 2 ? 1 : -0.6)) }, bow: 0.34 + q * 0.02, shake: 0.4, tr: [-1, -1, 0.3, 1, 0],
    }; },
    /* taps his teeth to see which one is loose */
    think: (mt, t) => { const k = Math.floor(t * 4.6), tap = Math.pow(Math.abs(Math.sin(t * 4.6 * Math.PI)), 3), at = [0, 1, 2, 3, 2, 1][k % 6]; return {
      x: 8, y: 42, turn: 0.1, open: [0.7, 0.95], lead: [0.5, -0.9, 0.7], brow: [[-3, 0.4], [14, -0.2]], mouth: { ...GRIN, w: 62, h: 46, up: 9 }, w: [-148 + at * 10 - 7 * tap, -150 + 3 * tap], hr: 2.13, fg: H.point, shake: 0.5, tr: [-0.8, -0.4, 0.5 + 0.4 * Math.sin(t * 9), 0, 0],
    }; },
    rattled: (mt, t) => { const hop = Math.abs(Math.cos(mt * 7.4)) * Math.exp(-mt * 0.9); return {
      x: 18 + Math.sin(t * 38) * 1.4, y: 36, turn: 0.08, open: [1.34, 1.34], iris: 0.4, brow: [[20, -0.6], [23, -0.6]], mouth: { on: 1, w: 50, h: 40, up: -8, jaw: 16 + Math.sin(t * 31) * 2.4 }, body: [0, 18, 0], j1: [172, -330], j2: [-176, -333], w: [-184, -282], hr: 3.06 + Math.sin(t * 33) * 0.05, fg: H.open, hb: 0, shake: 2.6, sweat: 1,
      ap: [-176, -92 - 34 * hop, mt * 5, 0.92], page: 0, grip: 2, hd: [-172, 22 - 12 * hop, -0.06], el: [-190, 100], tr: [-0.3, 1, 0.7, 0, 1],
    }; },
    hurt: (mt, t, s) => { const b = force(s), k = 1 - smooth(0.3, 1.1, mt) * 0.45, sw = Math.sin(clamp(mt - 0.12, 0, 9) * 8.6) * Math.exp(-mt * 1.5) * (0.6 + b), w = mt > 0.3 && !Stage.calm ? Math.sin(t * 33) : 0; return {
      x: (30 + 22 * b) * k - 32 * sw + w * 1.6, y: 40 - 10 * b + 6 * Math.abs(sw), turn: 0.18 + 0.22 * b * k - 0.24 * sw, size: 0.97, wince: [1.05, 0], open: [0, 1.3], iris: 0.42, brow: [[-6, 0.5], [24, -0.8]], lead: [-0.5 + 0.3 * w, 0.2, 1], mouth: { on: 1, w: 58, h: 50, up: 4, jaw: 16 + 13 * b + w, skew: -1.7 * k }, body: [(20 + 12 * b) * k - 20 * sw, 18, 0.08 * k - 0.05 * sw], bow: -1.1 * b * k - 0.3 + 0.5 * sw,
      s: [130 + 20 * b * k, -80], j1: [176 + 18 * b * k - 8 * sw, -324], j2: [-170 + 22 * b * k - 14 * sw, -336 + 16 * b * k], w: [-184 + 30 * b * k - 34 * sw, -272 + 6 * b], hr: 3.2 - 0.8 * sw + 0.5 * b * k, fg: H.limp, shake: 0.6, sweat: 0.7, ap: [-168 - 8 * sw, -66 - 10 * b * k, -0.3 - 0.2 * b, 1], page: 0, el: [-206, 70], tr: [0, 1, 1, 0, 1],
    }; },
    /* him. Ask him */
    dread: (mt, t) => { const q = Math.pow(Math.abs(Math.sin(t * 5.2)), 4); return {
      x: 30 + Math.sin(t * 36) * 1.2, y: 48, turn: 0.13, open: [1.32, 1.32], iris: 0.4, lead: t % 1.5 < 0.6 ? [-0.98, -0.2, 0.95] : [0, 0.75, 0.8], brow: [[20, -0.75], [23, -0.75]], mouth: { on: 1, w: 48, h: 30, up: 3, jaw: 0, skew: -0.5 }, body: [12, 26, 0.03], j2: [-108, -326], w: [-120 - 9 * q, -268], hr: 4.68, fg: H.point, shake: 1.8, sweat: 1, ap: [-86, -52, 0.1, 1], page: 0, tr: [0.9, 1, 0, 0, 0],
    }; },
    windup: (mt, t) => { const k = smooth(0, 0.8, mt), j = k * (Stage.calm ? 0.2 : 1); return {
      x: Math.sin(t * 43) * 1.2 * j, y: 54, turn: 0.03, size: 1.02, open: [0.92, 0.94], iris: 0.5, brow: [[-9, 0.8], [-9, 0.8]], gloom: k, mouth: { ...GRIN, w: lerp(68, 80, k), h: lerp(58, 64, k), up: 24 }, j1: [170, -330], j2: [lerp(-174, -136, k), -334], w: [lerp(-178, -176, k), lerp(-272, -296, k)], hr: 2.7 + 1.0 * k, fg: H.claw, shake: 1.2 + 2.4 * k,
      ap: [-158 + Math.sin(t * 47) * 1.6 * j, -104 + Math.sin(t * 41) * 1.6 * j, -0.16, 1], page: 0, el: [-192, 70], crush: k, tr: [-1, -1, 1, 1, 0],
    }; },
    attack: (mt) => { const d = ding(mt); return {
      x: track(mt, [[0, 0], [SLAP.up, 12], [SLAP.down, -16, 1], [SLAP.off, -14], [SLAP.back, 2]]), y: track(mt, [[0, 54], [SLAP.up, 34], [SLAP.down, 80, 1], [SLAP.off, 74], [SLAP.back, 44]]) - 9 * d, size: track(mt, [[0, 1.02], [SLAP.up, 0.94], [SLAP.down, 1.04, 1], [SLAP.back, 0.95]]), turn: track(mt, [[0, 0.03], [SLAP.up, 0.12], [SLAP.down, -0.14, 1], [SLAP.back, -0.06]]),
      open: [1.24, 1.24], iris: 0.46, brow: [[4 + 14 * d, 0.7], [4 + 14 * d, 0.7]], gloom: track(mt, [[0.1, 1], [SLAP.up, 0]]), mouth: { on: 1, w: 66, h: 46, up: 10, jaw: track(mt, [[0, 0], [SLAP.up, 26], [SLAP.down, 46, 1], [SLAP.off, 34], [SLAP.back, 0]]) },
      j1: track(mt, [[0, [170, -330]], [SLAP.up, [168, -340]], [SLAP.down, [178, -300], 1], [SLAP.off, [178, -302]], [SLAP.back, [172, -322]]]), j2: track(mt, [[0, [-136, -334]], [SLAP.up, [-150, -346]], [SLAP.down, [-168, -300], 1], [SLAP.off, [-168, -302]], [SLAP.back, [-174, -325]]]), w: add(track(mt, [[0, [-176, -296]], [SLAP.up, [-190, -322]], [SLAP.down, [-150, -52], 1], [SLAP.off, [-150, -56]], [SLAP.back, [-178, -272]]]), 0, -17 * d),
      hr: track(mt, [[0, 3.7], [SLAP.up, 4.3], [SLAP.down, 3, 1], [SLAP.off, 3], [SLAP.back, 2.62]]) - 0.08 * d, fg: H.open, over: mt > 0.26 && mt < 1.06 ? 1 : 0, ap: track(mt, [[0, [-158, -96, -0.2, 1]], [SLAP.up, [6, -40, 0.1, 1]], [SLAP.down, [70, -56, 0.98, 1]], [1, [66, -54, 0.92, 1]], [SLAP.back, [-102, -52, 0, 1]]]), page: 0, el: track(mt, [[0, [-192, 70]], [SLAP.up, [-196, 44]], [SLAP.down, [-104, 10], 1], [1, [-108, 14]], [SLAP.back, [-190, 74]]]), tr: [-1, -1, 1, 1, 1],
    }; },
    roar: (mt, t) => ({
      x: 14 + Math.sin(t * 47) * 2.6, y: 36 + Math.sin(t * 41) * 2, turn: 0.03 + Math.sin(t * 5) * 0.05, size: 0.99, open: [1.3, 1.3], iris: 0.38, brow: [[12, 0.4], [12, 0.4]], mouth: { on: 1, w: 64, h: 44, up: 6, jaw: 58 + Math.sin(t * 29) * 4 }, tongue: 1, body: [0, 14, 0], bow: 0.34 + Math.sin(t * 31) * 0.1, j1: [172, -328], j2: [-178, -331], w: [-186, -286], hr: 3.24 + Math.sin(t * 17) * 0.34, fg: H.open, hb: 0, shake: 3, sweat: 0.6,
      ap: [-164, -78 + Math.sin(t * 13) * 5, -0.2, 0.96], page: 0, el: [-196, 80], tr: [0, 0.2, 0, 0, 1],
    }),
    /* for the first time both eyes look at the same thing */
    crossed: (mt, t) => { const j = 1 - smooth(0.05, 0.2, mt), h = smooth(0.12, 0.4, mt); return {
      x: 22 * j, y: 46 + 16 * j, turn: 0.17 * j - 0.02, open: [1.16, 1.16], iris: 0.66, cross: 1 - j, brow: [[8 + 8 * h, -0.1], [8 + 8 * h, -0.1]], mouth: { on: 0, w: 46, h: 30, up: 0, sad: 1, skew: 0 }, body: [10 * j, 26, 0], bow: 0.6, j1: [172, -322], j2: [-174, -325 + 10 * h], w: [-182, -268 + 14 * h], hr: 2.62 + 0.42 * h, fg: mix(H.point, H.limp, h), shake: j, ap: [-112, -46, -0.12, 1], page: 0, tr: [0, 1, 1, 0, 1],
    }; },
    dying: goodbye({ s: [130, -70], j1: [172, -322], j2: [-174, -325], w: [-178, -272], hr: 2.62, wild: 1, y: 44 }),
  };
  /* everything you have loaded, and he has done the sum: behind his own arm, as if it were a lamp post. After half health behind his own hand */
  const HIDE = [{ x: 112, y: 6, turn: 0.07, open: [1.3, 1.3], iris: 0.42, brow: [[22, -0.75], [22, -0.75]], body: [34, 4, 0.04], sweat: 1, hair: 0.7, mouth: { on: 1, w: 44, h: 26, up: 2, jaw: 0 }, page: 0, ap: [-6, -52, 0.1, 1], el: [-70, 80], shake: 2, tr: [0.9, 1, 0, 0, 0] },
    { x: 34, y: 50, turn: 0.16, open: [1.3, 1.34], iris: 0.42, brow: [[22, -0.75], [24, -0.75]], body: [16, 28, 0.04], sweat: 1, mouth: { on: 1, w: 46, h: 30, up: 2, jaw: 0 }, page: 0, ap: [-78, -52, 0.1, 1], w: [-134, -226], hr: 2.02, fg: { curl: [0.06, 0.08, 0.1, 0.14], spread: 0.9, thumb: -0.7, tuck: 0.2, lean: 0 }, shake: 2, tr: [0.9, 1, 0, 0, 0] }];
  const SPEED = { hurt: 0.05, dread: 0.12, attack: 0.08, rattled: 0.14, windup: 0.42, roar: 0.16, smug: 0.36, think: 0.4, crossed: 0.05, dying: 0.07 };

  /* ================================================================ PERCY */
  function buildPercy() {
    seed(261000); K = { sprites: [], one: actor(ONE, SPEED), two: actor(TWO, SPEED), look: F.gaze(240), rest: spring(60, 15), ease: spring(60, 15), still: spring(90, 19), tuft: spring(420, 9), lagX: spring(150, 11), lagT: spring(130, 9), tag: spring(90, 5), bow: spring(260, 10), elbow: spring(200, 12), now: null };
    const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); K.sprites.push(s); return s; };
    // ---- the head: a circle, a triangle and a rectangle, on an egg
    K.face = form('-88,-56! -96,-12 -97,24 -88,64 -68,99 -38,119 0,123 38,119 68,99 88,64 97,24 96,-12 88,-56! 60,-112 0,-126 -60,-112', { w: [1.8, 5.6], shade: 0.55, rough: 0.4 });
    K.dark = blot('42,-130! 44,-70 36,-24 43,14 32,50 38,84 20,140! 130,140! 130,-130!', { rough: 0.6 }); K.darkFe = feather('44,-74 36,-24 43,14 32,50 38,84 26,116', { n: 19, len: [15, 24], w: 6.4, dir: Math.PI, flat: 1 });
    K.ear = form('0,-24 -13,-29 -24,-17 -24,5 -13,24 2,27', { w: [1.8, 5], shade: 2.4, rough: 0.3 }); K.earLn = brush('-5,-15,.8 -16,-13,3.6 -16,4,3.2 -7,13,1', { rough: 0.2 });
    K.nose = form('2,10! 21,43! 0,46 -19,42!', { w: [1.8, 5], shade: 0.75, rough: 0.3 }); K.noseSh = blot('3,6! 6,26 5,48! 30,50!', { rough: 0.3 });
    // hair. It does what it is told. The parting was made with a ruler and has kept the marks
    K.scalp = blot('-51,-70! -47,-145! -28,-147! -29,-72!', { rough: 0.3 }); K.skin = blot('-47.4,-64! -46.4,-78 -43.4,-143! -32,-145! -33.4,-80 -32.4,-66!', { rough: 0.2 }); K.ticks = all(['-45,-90,1.8 -39,-90.6,2.4', '-44.6,-99,1.8 -35.4,-99.6,2.4', '-44.2,-108,1.8 -38.4,-108.6,2.4', '-43.8,-117,1.8 -34.6,-117.6,2.4', '-43.4,-126,1.8 -37.6,-126.6,2.4', '-43,-135,1.8 -34,-135.6,2.4'], brush, { rough: 0.1 });
    K.left = form('-47,-83! -62,-76 -79,-60 -91,-34! -97,-20 -103,0! -112,-42 -109,-84 -93,-118 -68,-137 -44,-143!', { w: [2, 5.5], shade: 0.9, rough: 0.5 });
    K.leftLn = all([0, 1, 2, 3, 4].map((i) => { const u = i / 4; return `${-49 + u * 2},${-90 - u * 44},1.8 ${lerp(-65, -73, u)},${lerp(-80, -120, u)},3.4 ${lerp(-82, -97, u)},${lerp(-58, -84, u)},3.2 ${lerp(-94, -108, u)},${lerp(-26, -34, u)},1`; }), brush, { rough: 0.25 });
    K.right = form('-34,-86! -31,-146! -4,-156 42,-153 80,-134 103,-102 113,-60 111,-20 105,2! 98,-22 91,-40! 85,-59 40,-78 2,-85', { w: [2.2, 6.5], shade: 0.6, rough: 0.5 });
    K.rightLn = all([0, 1, 2, 3, 4, 5, 6].map((i) => { const u = i / 6; return `${-32 + u * 2},${-94 - u * 45},1.8 ${lerp(18, 22, u)},${lerp(-92, -146, u)},3.5 ${lerp(62, 74, u)},${lerp(-78, -130, u)},3.6 ${lerp(90, 105, u)},${lerp(-48, -82, u)},3 ${lerp(100, 110, u)},${lerp(-18, -26, u)},1`; }), brush, { rough: 0.25 });
    K.rightSh = blot('74,-190! 66,-124 82,-98 76,-76 96,-44 98,10! 160,10! 160,-190!', { rough: 0.6 }); K.gleam = all(['-6,-146! 12,-148! 2,-116! -14,-114!', '20,-148! 26,-148! 17,-118! 11,-117!'], blot, { rough: 0.2 });
    // the same hair, after
    K.wild = form('-34,-86! -31,-146! -27,-132 -19,-150 -17,-182! -4,-158 0,-134! 12,-150 24,-166 48,-184! 40,-156 42,-134! 58,-144 78,-152 104,-154! 88,-136 76,-114! 96,-120 118,-120 140,-108! 118,-100 98,-86! 118,-80 132,-68 142,-46! 122,-56 108,-52! 118,-36 118,-18 108,10! 104,-10 91,-40! 85,-59 40,-78 2,-85', { w: [2.4, 6.5], shade: 0.6, rough: 0.6 });
    K.wildLn = all(['-28,-94,1.4 -23,-120,4.4 -18,-160,.6', '-12,-92,1.4 -6,-118,4.4 -3,-146,.6', '6,-92,1.4 18,-126,4.6 40,-166,.6', '30,-86,1.4 48,-118,4.4 84,-142,.6', '54,-78,1.4 80,-98,4.2 122,-110,.6', '76,-66,1.4 102,-70,4 132,-58,.6'], brush, { rough: 0.4 });
    K.wildRim = all(['74,-138,.6 86,-146,3.4 101,-150,.6', '92,-112,.6 114,-114,3.6 134,-107,.6', '108,-79,.6 126,-70,3.6 138,-52,.6', '110,-48,.6 115,-28,3 110,2,.6'], brush, { rough: 0.4 });
    // ---- the uniform
    K.torso = form('-22,-88! -78,-79 -120,-62 -148,-36 -164,4 -170,110! 130,110! 120,-10 104,-70 60,-88!', { w: [2.4, 7.5], shade: 1, rough: 0.8 }); K.torsoSh = blot('14,-100! 4,-60 -4,-20 -12,110! 160,110! 160,-100!', { rough: 0.8 });
    K.shirt = blot('-62,-92! 24,-92! -14,64! -22,64!', { rough: 0.3 }); K.lapel = [form('-60,-90! -92,-76! -84,-34! -66,-36! -20,60! -16,34! -42,-40', { w: [1.6, 4.6], rough: 0.4 }), blot('20,-90! 60,-80! 52,-40! 34,-40! -14,70! -18,36! 6,-36', { rough: 0.4 })]; K.piping = brush('-92,-76,2 -84,-34,3.6! -66,-36,3! -20,58,3.6', { rough: 0.3 }); K.pipingR = brush('36,-46,2 10,8,3.6 -14,62,3', { rough: 0.3 }); K.buttons = [[-17, 8]];
    K.collar = [form('-6,4! -46,-20! -62,2! -34,30! -4,10!', { w: [1.8, 5], rough: 0.3 }), form('6,4! 38,-20! 46,-6! 30,14! 4,10!', { w: [1.8, 5], rough: 0.3 })];
    const wing = '7,-8! 30,-24 53,-23! 49,0 53,23! 30,24 7,8!'; K.wing = [mirror(wing), wing].map((s) => form(s, { w: [2, 5.4], rough: 0.4 })); K.knot = form('-10,-11! 10,-11! 11,11! -11,11!', { w: [2, 4.6], rough: 0.3 }); K.wingLn = all(['14,-4,3.6 26,-9,2 34,-10,.5', '14,4,3.6 26,8,2 32,9,.5', '-14,-4,3.6 -26,-9,2 -34,-10,.5', '-14,4,3.6 -26,8,2 -32,9,.5'], brush, { rough: 0.2 });
    // he had it made himself
    K.bone = bake((g) => { seed(262400); form('-20,-7! -24,-14 -32,-13 -34,-4! -34,4! -32,13 -24,14 -20,7! 20,7! 24,14 32,13 34,4! 34,-4! 32,-13 24,-14 20,-7!', { w: [1.8, 4.4], rough: 0.3 }).draw(g, C.accent, C.ink); g.fillStyle = C.ink; g.font = '11px Display'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PERCY', 0, 0.6); }, [-42, -22, 42, 22], { still: true });
    K.cuff = form('-41,20! -43,-8! -28,-15 0,-18 28,-15 43,-8! 41,20! 0,14', { w: [2.2, 6], rough: 0.4 });
    // ---- the apple, 50 units round
    K.apple = form(APPLE, { w: [2.4, 7.5], rough: 0.5 }); K.appleSh = blot(SHADE, { rough: 0.7 }); K.leaf = form('5,-54! 20,-73 46,-73! 35,-54 18,-49', { w: [1.6, 4.4], rough: 0.4 }); K.leafLn = brush('10,-55,1 26,-62,2.6 40,-69,.6', { rough: 0.2 }); K.stem = brush('-1,-36,7 3,-53,6 12,-66,8', { rough: 0.4 }); K.dimple = brush('-14,-41,1 0,-34,4.4 15,-42,1', { rough: 0.3 });
    K.cloth = form('-55,-58! -20,-68 20,-68 54,-60! 60,-34 62,2! 48,-14 40,-22! 24,-12 8,-24! -8,-13 -26,-24! -38,-12 -58,8! -60,-30', { w: [1.8, 5], rough: 0.4 }); K.clothLn = all(['-42,-52,1 -44,-28,3.6 -54,-4,.6', '-22,-56,1 -22,-38,3 -26,-26,.6', '10,-56,1 10,-40,3 8,-26,.6', '42,-52,1 46,-30,3.6 58,-6,.6'], brush, { rough: 0.3 });
    K.clothLow = form('-52,18! -72,38 -66,66! -44,56 -30,72! -10,60 14,74! 26,58 52,64! 56,40 50,18!', { w: [1.8, 5], rough: 0.4 }); K.clothLowLn = all(['-52,30,1 -58,46,3.4 -62,60,.6', '-26,48,1 -28,58,3 -30,68,.6', '16,50,1 14,62,3 14,70,.6'], brush, { rough: 0.3 });
    K.back = form('-66,-70 -62,-92 -40,-106 -6,-107 28,-96 47,-77 43,-58! 34,-50 25,-51 19,-60! 11,-50 2,-50 -4,-59! -12,-50 -21,-50 -27,-59! -35,-50 -45,-52 -50,-64! -58,-58', { w: [1.8, 5.4], shade: 0.6, rough: 0.4 }); K.cuffSh = blot('10,30! 14,-22! 60,-22! 60,30!', { rough: 0.5 });
  }

  /* ---- an eye, by compasses. e: open 0..1.3, sq 1 laughed shut from below, wince. night: it is on the dark side of his face */
  const shutEye = (e) => e.wince > 0.5 || e.sq > 0.6 || e.open < 0.08;
  function orb(g, x, y, f, e, night) {
    if (shutEye(e)) return; const r = 24.5 * (1 + Math.max(0, e.open - 1) * 0.35), h = lerp(r * 0.7, -r - 2, e.open), lid = e.open < 0.98; g.save(); g.translate(x, y); g.scale(f, 1);
    dot(g, f * 0.8, 1.1, r + 4.3, r + 4.3, C.ink); if (!lid || !night) dot(g, 0, 0, r, r, C.pale); g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); if (lid && night) { g.beginPath(); g.moveTo(-r - 4, h + 4); g.quadraticCurveTo(0, h - 4, r + 4, h + 4); g.lineTo(r + 4, r + 4); g.lineTo(-r - 4, r + 4); g.fillStyle = C.pale; g.fill(); }
    const m = r - 9, q = 9.4 * e.iris, ix = e.look.x * m * f, iy = e.look.y * m; dot(g, ix, iy, q + 2, q + 2, C.ink); if (q > 3.2) { dot(g, ix, iy, q, q, C.hot); dot(g, ix, iy, q * 0.5, q * 0.5, C.ink); dot(g, ix - 3 * f, iy - 3.4, 2, 2, C.pale); }
    if (lid) { g.beginPath(); g.moveTo(-r - 4, -r - 4); g.lineTo(r + 4, -r - 4); g.lineTo(r + 4, h + 4); g.quadraticCurveTo(0, h - 4, -r - 4, h + 4); g.fillStyle = night ? C.ink : C.pale; g.fill(); line(g, [[-r - 2, h + 4, 3], [0, h - 0.6, 5.4], [r + 2, h + 4, 3]], night ? C.pale : C.ink); }
    g.restore(); g.restore();
  }
  /* everything round it that is a line: brow [up, slant], a shut lid, and the bags. He has not slept since the arm went up */
  function strokes(g, x, y, f, e, b, dy, pen, bags) {
    g.save(); g.translate(x, y); g.scale(f, 1);
    if (e.wince > 0.5) { line(g, [[-27, -16, 1.4], [-6, -4, 7.5], [21, 2, 8.8, 1], [-4, 8, 6.4], [-25, 18, 1.4]], pen); line(g, [[27, -10, 0.6], [32, 2, 3.4], [27, 13, 0.6]], pen); }
    else if (shutEye(e)) { const u = e.sq > 0.6 ? -1 : 1; line(g, [[-26, 4 - u * 5, 1.6], [-12, 4 + u * 7, 7], [6, 4 + u * 8, 7.8], [26, 4 - u * 6, 1.8]], pen); }
    if (bags) { line(g, [[-24, 30, 0.8], [0, 40, 5.4], [24, 29, 0.8]], bags); line(g, [[-15, 43, 0.5], [2, 48, 2.8], [18, 42, 0.5]], bags); }
    const [up, a] = b; line(g, [[-28, dy - 31 - up - a * 5, 1.4], [-14, dy - 43 - up - a * 2, 6], [4, dy - 45 - up + a * 5, 6.4], [26, dy - 33 - up + a * 15, 2]], pen); g.restore();
  }
  /* three by three. mess 0..1 knocks them out of line, and they fall in again one after the other */
  function freckles(g, x, y, f, mess, color) { g.fillStyle = color; g.beginPath(); for (let i = 0; i < 9; i++) { const k = clamp(mess * 1.7 - i * 0.08), a = hash(i * 31 + 7) * TAU, d = 11 * k * (0.6 + 0.6 * Math.abs(hash(i * 13 + 5))), X = x + f * (((i % 3) - 1) * 9 + Math.cos(a) * d), Y = y + (Math.floor(i / 3) - 1) * 8.6 + Math.sin(a) * d; g.moveTo(X + 2.5, Y); g.arc(X, Y, 2.5, 0, TAU); } g.fill(); }

  /* ---- the smile. He has practised it. m: on 1 as practised .. 0 what is underneath, w half width, h height, up how far the corners lift, jaw how far the
     lower half has dropped, skew, sad (what is underneath: 1 corners down, -1 up). rows of n teeth; tongue 0..1 stands up */
  function smile(g, m, rows, n, t, tongue) {
    const { w, up } = m, on = clamp(m.on), h = m.h * on, sk = m.skew * 10;
    if (on < 0.12) { const s = m.sad * 9, q = w * 0.52; line(g, [[-q, s + sk * 0.6, 1.6], [-q * 0.45, m.sad * -1.5, 5.8], [q * 0.45, m.sad * -1.5, 5.8], [q, s - sk * 0.6, 1.6]], C.ink); line(g, [[-q * 0.4, 14, 0.5], [0, 16.5, 3], [q * 0.4, 14, 0.5]], C.ink); return; }
    const T = (u) => -up * u * u + sk * u, B = (u) => h + m.jaw - up * 0.4 * u * u + sk * u * (1 + m.jaw * 0.02), path = () => {
      g.beginPath(); g.moveTo(-w, T(-1)); g.quadraticCurveTo(0, T(0) * 2 - (T(-1) + T(1)) / 2, w, T(1)); g.bezierCurveTo(w + 4, lerp(T(1), B(1), 0.4), w + 3, B(1) - 4, w - 6, B(0.9)); g.quadraticCurveTo(0, B(0) * 2 - (B(-0.9) + B(0.9)) / 2, -w + 6, B(-0.9)); g.bezierCurveTo(-w - 3, B(-1) - 4, -w - 4, lerp(T(-1), B(-1), 0.4), -w, T(-1)); g.closePath(); };
    path(); g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill();
    g.save(); path(); g.clip(); const half = rows / 2, bw = w * 2 / n;
    if (m.jaw > 12) { const y = h * 0.5 + m.jaw, r = Math.min(1, m.jaw / 40); if (tongue > 0.5) { const q = Math.sin(t * 37) * 3, top = y - m.jaw * 0.74, P = [[-2, y + 30, 58], [-3, y, 47], [q * 0.3 - 2, lerp(y, top, 0.55), 40], [q, top + 6, 37]]; tube(g, P, C.deep, { w: [0, 0], blunt: 0.95 }); line(g, [[-2, y + 8, 1], [-2, y - 12, 4.6], [q * 0.6, top + 14, 0.8]], C.ink); line(g, [[q - 11, top + 10, 0.8], [q - 8, top - 4, 4], [q + 2, top - 9, 0.8]], C.pale); } else dot(g, sk * 0.3, y + 6, w * 0.6, 20 * r + 4, C.deep); }
    g.fillStyle = C.ink; if (m.jaw > 12) for (const [a, b] of [[-0.9, 0], [half - 0.1, 1]]) { const y = b ? lerp(T(0), B(0) - m.jaw, half / rows) + m.jaw - 3 : T(0) - 20; g.fillRect(-w - 9, b ? y - up : y, w * 2 + 18, b ? h : h * 0.5 + 22 - up * 0.3); }
    g.fillStyle = C.pale; g.beginPath(); for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, x = -w + bw * i, a = T(u), b = B(u) - m.jaw, d = r >= half ? m.jaw : 0, y = lerp(a, b, r / rows) + d, q = lerp(a, b, (r + 1) / rows) + d; g.rect(x + 1.1, y + (r ? 1.1 : 0.4), bw - 2.2, q - y - (r === rows - 1 ? 0.8 : 1.9)); } g.fill(); g.restore();
    for (const d of [-1, 1]) line(g, [[d * (w + 9), T(d) - 9, 0.8], [d * (w + 14), T(d) + 4, 5], [d * (w + 10), T(d) + 18, 0.8]], d > 0 ? C.pale : C.ink);
  }

  /* ---- what he does when nobody has done anything, in 17 seconds. up: ooh, me, me. off: the smile comes off for a moment, and click, click, click, it is back.
     sag: the arm gets tired, and he notices */
  function antics(t) {
    const k = ((t + 1.4) % 17 + 17) % 17, A = { up: 0, off: 0, click: 0, sag: 0, jerk: 0, dust: 0, pet: 0, pat: 0 };
    if (k > 3.6 && k < 5.9) { const u = k - 3.6; A.up = u < 0.2 ? -0.24 * Math.sin(u / 0.2 * Math.PI) : u < 1.9 ? outBack((u - 0.2) / 0.22) * (0.72 + 0.28 * Math.pow(Math.abs(Math.sin((u - 0.2) * 7.4)), 0.7)) : 1 - smooth(1.9, 2.3, u); }
    if (k > 8.8 && k < 11.9) { const u = k - 8.8; A.off = u < 2.05 ? smooth(0, 0.12, u) : 1 - smooth(2.6, 2.66, u); A.click = u < 2.05 ? 0 : u < 2.32 ? 1 : u < 2.6 ? 2 : 3; A.ping = u > 2.62 ? clamp((u - 2.62) / 0.4) : 0; }
    if (k > 13.2 && k < 16.2) { const u = k - 13.2; A.sag = u < 2.1 ? Math.pow(u / 2.1, 1.6) : 1 - outBack((u - 2.1) / 0.16); A.jerk = u > 2.1 ? Math.exp(-(u - 2.1) * 5) : 0; A.dust = u > 2.18 ? u - 2.18 : 0; }
    // the long arm has come all the way round to do what nobody else does: well done, Percy. Four times
    if (k > 6.4 && k < 9.8) { const u = k - 6.4; A.pet = u < 0.22 ? -0.16 * Math.sin(u / 0.22 * Math.PI) : u < 2.7 ? outBack((u - 0.22) / 0.42) : 1 - smooth(2.7, 3.3, u); A.pat = u > 0.72 && u < 2.6 ? Math.pow(Math.abs(Math.sin((u - 0.72) / 0.47 * Math.PI)), 1.6) : 0; }
    return A;
  }
  /* everything one frame needs to know, worked out once: student() makes it, studentHand() uses it again */
  function moment(t, s) {
    const e = s.enraged, k = smooth(0.12, 0.88, e), a = k < 1 ? K.one(s, t) : null, b = k > 0 ? K.two(s, t) : null, jig = s.calm ? 0.25 : 1, blow = s.hurt * s.hurt, idle = s.mood === 'idle';
    let p = { ...(!b ? a : !a ? b : mix(a, b, k)) }; const load = clamp(s.load || 0) * (idle || s.mood === 'smug' || s.mood === 'think' ? 1 : 0);
    const rest = clamp(K.rest(t, idle && s.moodT > 1.1 && load < 0.3 && !(s.talk > 0.05) && !(s.lift > 0.5) ? 1 : 0)), A = rest > 0.03 ? antics(t) : { up: 0, off: 0, click: 0, sag: 0, jerk: 0, dust: 0, pet: 0, pat: 0 }; for (const q of ['up', 'off', 'sag', 'jerk', 'pet', 'pat']) A[q] *= rest;
    const m = (p.mouth = { ...p.mouth }); let poke = 0;
    // what never stops: he shifts his weight, and every few seconds it is all too much and he bounces, or his eyebrows ask again
    const ease = clamp(K.ease(t, idle || s.mood === 'smug' || s.mood === 'think' ? 1 : 0)) * (1 - A.off) * (s.calm ? 0.4 : 1), sw = Math.sin(t * 0.83) * 0.6 + Math.sin(t * 0.47 + 1) * 0.5, c1 = (t + 0.6) % 3.7, hop = c1 < 0.62 ? Math.abs(Math.sin(c1 / 0.62 * TAU)) * (1 - c1 * 0.8) : 0, c2 = (t + 3.1) % 6.1, ask = c2 < 0.66 ? Math.pow(Math.abs(Math.sin(c2 / 0.66 * TAU)), 0.7) : 0;
    if (ease > 0.01) { p.x += ease * sw * 8; p.turn += ease * (sw * 0.045 - hop * 0.03); p.y -= ease * hop * 5; p.body = add(p.body, ease * sw * 2.2, -ease * hop * 5); p.s = add(p.s, ease * sw * 1.6, -ease * hop * 10); p.j1 = add(p.j1, ease * (sw * 3 + hop * 3), -ease * hop * 13); p.j2 = add(p.j2, ease * sw * 5, k > 0.5 ? -ease * hop * 5 : 0); p.w = add(p.w, ease * sw * 5, k > 0.5 ? -ease * hop * 9 : 0); p.brow = p.brow.map((b) => add(b, 9 * ask * ease, -0.12 * ask * ease)); }
    // the gags of the idle fade when something happens, they are not switched off
    const still = clamp(K.still(t, idle ? 1 : 0)); if (still > 0.01) {
      if (k < 1) { const u = A.up * (1 - k), g = A.sag * (1 - k), o = A.off * (1 - k);
        p.x += -34 * u; p.y += -13 * u + 7 * o + 4 * g; p.turn += -0.27 * u + 0.05 * o + 0.06 * g; p.body = add(p.body, -14 * u, -16 * u + 5 * o); p.s = add(p.s, -8 * u, -28 * u + 7 * o + 6 * g); p.j1 = add(p.j1, 16 * u + 24 * g, -34 * u + 9 * o + 26 * g); p.j2 = add(p.j2, 46 * u - 34 * g, 10 * g); p.shake += 1.9 * Math.max(0, u) + 1.6 * g;
        m.jaw += 32 * Math.max(0, u) * Math.abs(Math.sin(t * 7.4)); m.w -= 8 * Math.max(0, u); p.brow = [add(p.brow[0], 9 * u + 3 * o, -0.3 * u), add(p.brow[1], 9 * u - 2 * o, -0.3 * u)]; p.iris *= 1 - 0.3 * Math.max(0, u); p.sweat = Math.max(p.sweat, g);
        if (o > 0.02) { m.on = 1 - o; m.sad = [0.75, 0.1, -1, -1][A.click]; m.skew = [0, -1.5, 0, 0][A.click]; const lid = A.click ? 1 : 0.5; p.open = p.open.map((v) => lerp(v, lid, o)); p.lead = [0.72, -0.72, o * (A.click ? 0 : 0.9)]; }
        if (g > 0.86) p.lead = [0.95, -0.8, 0.95]; p.hair = Math.max(p.hair, A.jerk);
      }
      if (k > 0) { const pet = A.pet * k * still, down = A.pat * k * still, ks = k * still * (1 - clamp(pet));                               // his head snaps from one tilt to the next like a bird's, and after every snap: me, me, me
        const q = (t + 0.4) / 1.9, i = Math.floor(q), f = (q - i) * 1.9, v = outBack(clamp(f / 0.13)) * (s.calm ? 0.4 : 1), a = hash(i * 7 + 2), b = hash(i * 7 - 5), n = f > 0.3 && f < 1.25 ? Math.pow(Math.abs(Math.sin((f - 0.3) / 0.317 * Math.PI)), 2.4) : 0; poke = n * ks * (s.calm ? 0.5 : 1);
        p.turn += ks * lerp(b, a, v) * 0.17 + 0.07 * poke; p.x += ks * lerp(b, a, v) * 15 + 8 * poke; p.y += 3 * poke; p.w = add(p.w, 15 * poke - 5 * ks, 17 * poke - 7 * ks); p.j2 = add(p.j2, 4 * poke, 5 * poke); m.up += 3 * poke; p.brow = [add(p.brow[0], 7 * ks * a, 0), add(p.brow[1], -7 * ks * a, 0)];
        if (pet) { const u = clamp(pet), z = smooth(0.35, 0.8, pet); p.w = mix(p.w, [-112, -262 - 26 * (1 - down)], pet); p.j2 = mix(p.j2, [-164, -342 - 5 * (1 - down)], pet); p.hr = lerp(p.hr, 2.12 - 0.12 * down, pet); p.fg = mix(p.fg, REST, u);
          p.y += 12 * pet + 13 * down; p.x -= 6 * pet; p.turn += -0.1 * pet - 0.03 * down; p.size *= 1 - 0.015 * down; p.open = p.open.map((q) => q * (1 - z)); p.sq = [z, z]; p.brow = p.brow.map((b) => add(b, 5 * z, -0.4 * z)); m.up += 5 * z; p.bow += 0.12 * down; }
      }
    }
    // loaded: a glance, then the smile goes stiff, then he is behind something
    if (load > 0.02) { const gl = smooth(0.12, 0.4, load) * (0.5 + 0.5 * Math.sign(Math.sin(t * 2.3) + 0.2)), st = smooth(0.42, 0.68, load), c = Stage.pageToScene(0, 0), q = [clamp((c.x - HEAD[0]) / 200, -1, 1), clamp((c.y - HEAD[1]) / 240, -1, 1)]; p.lead = [q[0], q[1], Math.max(p.lead[2], gl)]; m.h = lerp(m.h, m.h * 0.72, st); m.up = lerp(m.up, 1, st); m.skew += st * 0.22 * Math.sin(t * 23) * jig; p.iris *= 1 - 0.36 * st; p.sweat = Math.max(p.sweat, st * 0.8); p.shake += st; p.x += 8 * st; const hide = smooth(0.7, 0.98, load); if (hide > 0) p = mix(p, HIDE[k > 0.5 ? 1 : 0], hide); }
    if (s.cross > 0 && s.cross < 1) p.lead = [lerp(-0.95, 0.9, s.cross), lerp(-0.9, 0.95, s.cross), 1];      // he watches the pen all the way
    const n = (o) => (noise1(t * 21, 40 + o) * 0.7 + Math.sin(t * 61 + o * 1.7) * 0.5) * p.shake * jig, sway = k * Math.sin(t * 0.9) * 3;             // it trembles from being up, more the further it is from him
    const j1 = [p.j1[0] + n(0) * 1.2, p.j1[1] + n(1) * 0.6 + sway * 0.4], j2 = [p.j2[0] + n(2) * 1.9, p.j2[1] + n(3) * 1.3 + sway], w = [p.w[0] + n(4) * 2.2, p.w[1] + n(5) * 1.8 + sway];
    return { p, e, k, A, j1, j2, w, blow, jig, load, idle, poke, breath: Math.sin(t * 1.5), coat: e > 0.34 ? C.hot : C.deep, trim: e > 0.46 ? C.deep : C.hot, fruit: e > 0.58 ? C.hot : C.deep, drop: 0 };
  }

  function student(g, t, s) {
    const M = (K.now = moment(t, s)), { p, breath, coat, trim, blow, jig } = M, bx = p.body[0], by = p.body[1] - breath * 1.6;
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * jig, p.sink - 6 * blow);
    // ---- the uniform
    g.save(); g.translate(bx, by); g.rotate(p.body[2]); K.torso.draw(g, coat, C.ink); if (p.grip < 2.5 && p.leave < 0.5) { const on = clamp(p.page) * (p.gift ? 1 : 1 - s.lift) >= 0.5; g.save(); g.rotate(-p.body[2]); g.translate(-bx, -by); upper(g, M, on ? pageElbow() : p.el); g.restore(); dot(g, -84, -26, 33, 38, coat); } K.shirt.fill(g, C.pale); K.torso.within(g, () => { K.torsoSh.fill(g, C.ink); }); K.lapel[1].fill(g, C.ink); K.lapel[0].draw(g, coat, C.ink); K.piping.fill(g, C.pale); K.pipingR.fill(g, C.pale); dot(g, -18, 10, 3.4, 3.6, C.ink); g.restore();
    const hx = HEAD[0] + p.x, hy = HEAD[1] + p.y - breath * 1.2 - s.beat * 3, lag = clamp((K.lagX(t, hx) - hx) / 40, -1, 1), nod = clamp(K.lagT(t, p.turn) - p.turn, -0.5, 0.5);
    g.fillStyle = C.ink; g.fillRect(hx - 32, hy + 84, 64, 70); at(g, bx - 22, by - 60, p.body[2], 1, () => { K.collar[0].draw(g, C.pale, C.ink); K.collar[1].draw(g, C.pale, C.ink); });
    // ---- head, and under it the bow tie, which is dead level until you unclip it
    g.save(); g.translate(hx, hy); g.rotate(p.turn); g.scale(p.size, p.size); head(g, t, s, M, hx, hy, lag, nod); g.restore();
    const bow = K.bow(t, p.bow), swing = K.tag(t, bow + p.turn * 0.4 + p.body[2]); at(g, bx - 22 + 14 * bow, Math.max(by - 58, hy + (134 + M.drop) * p.size), 0, 1.02, () => {
      at(g, 8 * bow, 8 + 4 * bow, clamp((swing - bow) * 1.2, -0.9, 0.9) + Math.sin(t * 2.1) * 0.05 + Math.sin(t * 61) * 0.012 * p.shake * jig, 1, () => { g.translate(0, 19); K.bone.draw(g); });
      g.rotate(bow); for (const f of K.wing) f.draw(g, trim, C.ink); g.fillStyle = C.pale; g.beginPath(); for (const d of [-1, 1]) for (const [x, y] of [[24, -13], [24, 13], [38, -1], [46, -15], [46, 14]]) { g.moveTo(d * x + 3.2, y); g.arc(d * x, y, 3.2, 0, TAU); } g.fill(); K.wingLn.fill(g, C.ink); K.knot.draw(g, trim, C.ink); });
    if (!p.over) forearm(g, t, M, false); sleeve(g, t, M); if (M.k < 0.5 && !p.over) web(g, t, M, hx, hy); if (M.A.dust > 0 && M.k < 0.5) plaster(g, M.A.dust); fruit(g, t, s, M, false);
    g.restore();
  }

  function head(g, t, s, M, hx, hy, lag, nod) {
    const { p, blow } = M, m = { ...p.mouth }, two = p.wild > 0.5, talk = s.talk * (Math.sin(t * 19) > -0.1 ? 1 : 0.15); if (talk > 0.05) m.on = Math.max(m.on, 0.6 * s.talk); m.jaw += talk * 17; const rows = M.k > 0.5 ? 4 : 2, n = M.k > 0.5 ? 13 : 12;
    const drop = (M.drop = m.jaw * 0.86 + (m.on > 0.4 ? Math.max(0, m.h * m.on - 42) * 0.6 : 0)), jaw = (x, y, o) => { const k = smooth(44, 106, y); o[0] = x + m.skew * 5 * k; o[1] = y + drop * k; };
    const sway = (x, y, o) => { const d = clamp((-y - 70) / 90); o[0] = x + lag * 26 * d - nod * 60 * d; o[1] = y + Math.abs(lag) * 5 * d; };
    for (const d of two ? [-1] : [-1, 1]) at(g, d * 94, 4, d * 0.02, -d, () => { K.ear.draw(g, C.pale, C.ink); K.earLn.fill(g, C.ink); }, 1);
    K.face.draw(g, C.pale, C.ink, jaw); const gl = p.gloom; K.face.within(g, () => { K.dark.fill(g, C.ink, jaw); K.darkFe.fill(g, C.ink, jaw); if (gl > 0.02) { g.fillStyle = C.ink; const e = lerp(100, -240, clamp(gl * 1.5)); g.beginPath(); g.moveTo(e + 118, -150); g.lineTo(130, -150); g.lineTo(130, -57); g.lineTo(e, -57); g.closePath(); g.fill(); } }, jaw);
    // ---- hair
    const sw = two ? sway : null; K.scalp.fill(g, C.ink, sw); K.skin.fill(g, C.pale, sw); K.ticks.fill(g, C.ink, sw); if (gl > 0.5) { g.fillStyle = C.ink; g.fillRect(-54, -80, 28, 22); } K.left.draw(g, C.accent, C.ink, sw); K.leftLn.fill(g, C.ink, sw);
    if (two) { K.wild.draw(g, C.accent, C.ink, sway); K.wild.within(g, () => K.rightSh.fill(g, C.ink), sway); K.wildLn.fill(g, C.ink, sway); K.wildRim.fill(g, C.accent, sway); } else { K.right.draw(g, C.accent, C.ink); K.right.within(g, () => { K.rightLn.fill(g, C.ink); K.rightSh.fill(g, C.ink); }); K.gleam.fill(g, C.pale); }
    // one hair. It moved
    const tuft = K.tuft(t, p.hair); if (tuft > 0.05) {
      const u = clamp(tuft, 0, 1.5), q = -lag * 20 + nod * 46 + Math.sin(t * 2.3) * 1.6 + (tuft - p.hair) * 16, x = -33, y = -93, P = [[x - 3, y - 8, 9], [x + 10 * u, y - 15 * u + 2, 10], [x + 25 * u + q * 0.3, y + 6 * u, 10.4], [x + 21 * u + q * 0.8, y + 29 * u, 8.6], [x + 7 * u + q, y + 39 * u, 6.4], [x + 3 * u + q, y + 30 * u, 3.4]]; line(g, P, C.ink); line(g, P.map((e, i) => [e[0] - 0.4, e[1] - 0.4, [4, 4.8, 5, 3.8, 2, 0.4][i]]), C.accent);
    }
    // ---- eyes. After half health one of them watches your square and the other one is already on his
    const E = [], see = K.look(s, t, hx, hy), o = Stage.pageToScene(0, 0), far = [clamp((2 * o.x - s.look.x - hx) / 240, -1, 1), clamp((2 * o.y - s.look.y - hy) / 260, -1, 1)], stare = p.lead[2], hush = blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' ? 1 : 0;
    for (const [i, x, f] of [[0, -38, 1], [1, 39, -1]]) {              // he blinks once on every turn of the head, one eye a little after the other
      let lx = lerp(see.x, p.lead[0], stare), ly = lerp(see.y, p.lead[1], stare); if (i) { const w = M.k * (1 - stare); lx = lerp(lx, far[0], w); ly = lerp(ly, far[1], w); } lx = lerp(lx, f * 0.95, p.cross); ly = lerp(ly, 0.55, p.cross);
      const shut = p.cross > 0.5 || M.load > 0.5 || (s.mood !== 'idle' && s.mood !== 'smug' && s.mood !== 'think') ? 0 : Math.max(F.blink(t - i * 0.09, 4.9), s.moodT > 0.03 && s.moodT < 0.2 && t > 1 ? Math.sin((s.moodT - 0.03) / 0.17 * Math.PI) : 0), d = Math.hypot(lx, ly); if (d > 1) { lx /= d; ly /= d; }
      const e = { open: p.open[i] * (1 - Math.max(shut, hush)), sq: p.sq[i], iris: p.iris, wince: p.wince[i], look: { x: lx, y: ly } }, y = i ? -1 : 0, dy = 0; E.push([x, y, f, e, dy]);
      strokes(g, x, y, f, e, p.brow[i], dy, C.ink, C.ink); if (!i) orb(g, x, y, f, e, false);
    }
    freckles(g, -78.5, 34, 1, p.mess, C.ink); freckles(g, 79.5, 33, -1, p.mess, C.ink);
    // what is ink in the light is paper in the dark
    { const [x, y, f, e, dy] = E[1]; g.save(); K.dark.clip(g, jaw); strokes(g, x, y, f, e, p.brow[1], dy, C.pale, C.pale); freckles(g, 79.5, 33, -1, p.mess, C.pale); g.restore(); orb(g, x, y, f, e, true); } K.nose.draw(g, C.pale, C.ink); K.nose.within(g, () => K.noseSh.fill(g, C.ink));
    // ---- the smile
    at(g, 0, M.k > 0.5 ? 63 : 67, 0, 1, () => {
      smile(g, m, rows, n, t, p.tongue);
      if (p.bite > 0.5) { at(g, 0, 36, 0, 0.8, () => apple(g, t, M, 0)); g.fillStyle = C.ink; g.fillRect(-m.w + 2, -4, m.w * 2 - 4, 17); g.fillStyle = C.pale; for (let i = 0; i < 9; i++) g.fillRect(-m.w + 4 + i * (m.w * 2 - 8) / 9 + 1, -2, (m.w * 2 - 8) / 9 - 2, 12.6 + (i % 4 === 1 ? 2.6 : 0)); }
      if (M.A.ping > 0 && M.A.ping < 1) star4(g, -30, 8, 30 * Math.sin(M.A.ping * Math.PI), C.accent);
      if (s.mood === 'smug' && M.k < 0.5) { const u = (t % 2.5) / 0.5 - 2.5; if (u > 0 && u < 1) star4(g, 34, 2, 30 * Math.sin(u * Math.PI), C.accent); }
    });
    if (p.sweat > 0.12) for (let i = 0; i < 4; i++) { const u = (t * 1.1 + i * 0.27) % 1, d = i % 2 ? 1 : -1; if (d > 0 && M.k < 0.5) continue; F.drop(g, d * (92 + u * 30), -44 - i * 9 + u * u * 120, 8.4 * p.sweat * (1 - u * 0.5), d > 0 ? 1.1 : 2.04, C.pale, C.ink); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-38, 0, 25], [39, -1, 25]], mouth: [0, 65, 60], chin: [0, 124 + drop], brow: [2, -62, 60], top: [-4, -88, 88, 74], own: DUNCE });
  }
  /* that is how far up it goes */
  function plaster(g, u) { const Q = rnd(94); for (let i = 0; i < 9; i++) { const x = 146 + Q.range(-46, 62), late = Q() * 0.12, v = u - late, y = -372 + v * Q.range(40, 110) + 620 * v * v, r = Q.range(3, 8), a = Q() * 6 + v * 7; if (v < 0 || y > 4) continue; for (const [e, c] of [[2.6, C.ink], [0, C.pale]]) { g.beginPath(); for (let k = 0; k < 4; k++) g.lineTo(x + Math.cos(a + k * 1.6) * (r * (k % 2 ? 1 : 1.5) + e), y + Math.sin(a + k * 1.6) * (r * (k % 2 ? 1 : 1.5) + e)); g.closePath(); g.fillStyle = c; g.fill(); } } }
  const star4 = (g, x, y, r, c = C.pale) => { if (r < 1) return; g.lineJoin = 'miter'; g.fillStyle = c; g.strokeStyle = C.ink; g.lineWidth = 4; for (const pass of [0, 1]) for (const [a, b] of [[r, r * 0.15], [r * 0.15, r]]) { g.beginPath(); g.moveTo(x - a, y); g.lineTo(x, y - b); g.lineTo(x + a, y); g.lineTo(x, y + b); g.closePath(); pass ? g.fill() : g.stroke(); } };
  /* what anybody would put on the head of the teacher's pet */
  const DUNCE = { horns: [{ on: 'top', s: ['=-.72,.12,1.1! -.3,-.5,1.1 .06,-1.02,1! .34,-.44,1.1 .7,.14,1.1! 0,.3,1.2 -.74,.14,1!', '-.2,-.22,1 -.2,.1,1! -.02,.08,1 .1,-.06,1 -.02,-.2,1 -.24,-.22,.9', '.06,-1.02,1.8'], drip: [[0, 0.5, 26], [1, 0.4, 16]] }] };

  /* ================================================================ THE ARM */
  /* points for one tube that goes round as many corners as it takes. a: joints, w0 w1: how thick at both ends, r: how tight the corners are */
  function limb(a, w0, w1, r) {
    const P = [a[0]], n = a.length - 1; for (let i = 1; i < n; i++) { const A = a[i - 1], B = a[i], D = a[i + 1], l = Math.hypot(A[0] - B[0], A[1] - B[1]) || 1, m = Math.hypot(D[0] - B[0], D[1] - B[1]) || 1, u = Math.min(0.45, r / l), v = Math.min(0.45, r / m), p = [lerp(B[0], A[0], u), lerp(B[1], A[1], u)], q = [lerp(B[0], D[0], v), lerp(B[1], D[1], v)]; P.push(p, [(p[0] + q[0]) * 0.17 + B[0] * 0.66, (p[1] + q[1]) * 0.17 + B[1] * 0.66], q); } P.push(a[n]);
    return P.map((p, i) => [p[0], p[1], lerp(w0, w1, i / (P.length - 1))]);
  }
  /* the skin of an elbow, on the outside of the corner */
  function crease(g, A, B, D, w) {
    const a = Math.atan2(A[1] - B[1], A[0] - B[0]), b = Math.atan2(D[1] - B[1], D[0] - B[0]); let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; const bend = Math.PI - Math.abs(d); if (bend < 0.7) return;
    const m = a + d / 2, k = Math.min(1, bend - 0.4), x = B[0] + Math.cos(m) * w * 0.1, y = B[1] + Math.sin(m) * w * 0.1; at(g, x, y, m, 1, () => { for (const [q, r] of [[0, 10], [7.5, 6.5]]) line(g, [[q - 3, -r, 0.6], [q + 1, 0, 3.4 * k], [q - 3, r, 0.6]], C.ink); });
  }
  /* where the sleeve ends, and which way it points */
  const cuffAt = (M) => { const S = M.p.s, j = M.j1, c = [lerp(S[0], j[0], 0.95), lerp(S[1], j[1], lerp(0.95, 0.62, M.k))]; return { c, d: Math.atan2(c[0] - S[0], -(c[1] - S[1])) }; };
  /* an open hand seen this big: the lines between the fingers run out in the palm instead of ending in a step */
  function roots(g, f) {
    [[-20, -57, 17], [-7, -61, 17.5], [8, -59, 16.5], [20.5, -51, 14]].forEach(([x, y, w], i) => { if (f.curl[i] >= 0.5) return; const a = (f.lean || 0) + (f.spread || 0) * (i - 1.4) * 0.21, u = i ? i > 2 ? -2.6 : 0 : 2.6; at(g, x - Math.sin(a) * 7.5, y + Math.cos(a) * 7.5, a, 1, () => dot(g, u, 0, w * 0.5 + 1.6 - Math.abs(u), 5.5, C.pale)); });
  }
  /* over: it is coming down on the page, in front of everything, its own sleeve included */
  function forearm(g, t, M, over) {
    const { p, j1, j2, w, k } = M, S = p.s, a = over ? cuffAt(M).c : [lerp(S[0], j1[0], 0.4), lerp(S[1], j1[1], 0.4)], seen = w[1] > -480 && w[0] < 420, big = over ? 1.4 : 1.06;
    if (seen) at(g, w[0], w[1], p.hr, big, () => { g.scale(-1, 1); F.hand(g, p.fg, SKIN, { back: p.hb > 0.5, shade: false, prop: p.hb > 0.5 ? null : answers }); roots(g, p.fg); if (p.hb > 0.5 && p.fg.curl[0] < 0.3) { dot(g, -20, -49, 7.2, 7.5, C.pale); line(g, [[-26, -56, 0.6], [-20, -59.5, 2.8], [-14, -56, 0.6]], C.ink); } });
    tube(g, limb([a, j1, j2, w], 54, over ? 54 : 40, 34), C.pale, { w: [2.4, 7], ink: C.ink, blunt: 0.3, inside: (c1, u, N) => F.combed(c1, u, N, 0.24, C.ink, 9) }); crease(g, j1, j2, w, 46);
    if (k > 0.5) tally(g, j1, j2); else folds(g, j1, j2);
    if (seen) at(g, w[0], w[1], Math.atan2(w[0] - j2[0], -(w[1] - j2[1])), over ? 1.3 : 1, () => { band(g, 26, 14, C.pale); dot(g, -15, 4, 4.6, 4.6, C.ink); dot(g, -15.4, 3.6, 2.8, 2.8, C.accent); });
    if (over) hem(g, M, true);
  }
  function sleeve(g, t, M) {
    const { p, coat } = M, S = p.s, { c } = cuffAt(M), mid = [lerp(S[0], c[0], 0.55), lerp(S[1], c[1], 0.55)];
    tube(g, [[S[0] - 30, 120, 156], [S[0] - 20, 6, 144], [S[0], S[1], 106], [mid[0], mid[1], 88], [c[0], c[1], 78]], coat, { w: [2.8, 8.5], ink: C.ink, blunt: 0.22, inside: (q, u, N) => {
      F.combed(q, u, N, p.over && M.k < 0.5 ? 0.3 : 0.05, C.ink, 5);
      // pulled tight: everything runs up to the shoulder
      for (const [x0, y0, x1, y1, w] of [[14, 92, -74, 58, 7], [12, 58, -64, 18, 8], [16, 26, -56, -16, 7], [18, -4, -46, -40, 5]]) line(g, [[S[0] + x0, S[1] + y0, w * 1.3], [S[0] + lerp(x0, x1, 0.45), S[1] + lerp(y0, y1, 0.45) + 7, w * 0.8], [S[0] + x1 * 0.86, S[1] + y1, 0.5]], C.ink);
    } });
    hem(g, M);
  }
  /* the end of the sleeve. It was a good blazer */
  function hem(g, M, over) {
    const { coat, k } = M, { c, d } = cuffAt(M); at(g, c[0], c[1], d, 1, () => {
      if (k < 0.5) { K.cuff.draw(g, coat, C.ink); K.cuff.within(g, () => K.cuffSh.fill(g, C.ink)); line(g, [[-41, 9, 3], [0, 3.4, 4.4], [41, 9, 3]], C.pale); }
      else { const path = () => { g.beginPath(); g.moveTo(-41, 22); for (let i = 0; i <= 8; i++) g.lineTo(-43 + i * 10.7, i % 2 ? -18 - 11 * Math.abs(hash(i * 5)) : -2); g.lineTo(41, 22); g.quadraticCurveTo(0, 14, -41, 22); g.closePath(); }; path(); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = g.fillStyle = C.ink; g.stroke(); g.fill(); g.save(); g.beginPath(); g.moveTo(-60, -60); g.lineTo(16, -60); g.lineTo(9, 40); g.lineTo(-60, 40); g.clip(); path(); g.fillStyle = coat; g.fill(); g.restore(); line(g, [[-41, 12, 3], [0, 6.4, 4.4], [41, 12, 3]], C.pale); }
      if (!over) for (const y of [26, 38, 50]) { dot(g, -25, y, 5.2, 5.2, C.ink); dot(g, -25.4, y - 0.4, 3.3, 3.3, C.accent); }
    });
  }
  /* since September. It is tied to the arm on one side and to him on the other */
  function web(g, t, M, hx, hy) {
    const { p, j1, j2 } = M, { c, d } = cuffAt(M), cs = Math.cos(p.turn) * p.size, sn = Math.sin(p.turn) * p.size, H2 = (x, y) => [hx + x * cs - y * sn, hy + x * sn + y * cs], u = 0.46, l = Math.hypot(j2[0] - j1[0], j2[1] - j1[1]) || 1;
    const A = [lerp(j1[0], j2[0], u) + (j2[1] - j1[1]) / l * 24, lerp(j1[1], j2[1], u) - (j2[0] - j1[0]) / l * 24], B = [c[0] + Math.cos(d) * -41 + Math.sin(d) * 8, c[1] + Math.sin(d) * -41 - Math.cos(d) * 8], D = H2(108, -78), E = H2(62, -146), span = Math.hypot(A[0] - E[0], A[1] - E[1]); if (span > 150 || A[0] < E[0] || p.gloom > 0.6) return;
    const O = [(A[0] + B[0] + D[0] + E[0]) / 4 + Math.sin(t * 1.3) * 1.4, (A[1] + B[1] + D[1] + E[1]) / 4 + 5], q = [E, A, B, D], at2 = (P, k) => [lerp(O[0], P[0], k), lerp(O[1], P[1], k)]; for (const P of q) line(g, [[P[0], P[1], 4.4], [lerp(O[0], P[0], 0.5), lerp(O[1], P[1], 0.5) + 1.4, 2], [O[0], O[1], 2.2]], C.ink);
    g.strokeStyle = C.ink; g.lineCap = 'round'; g.beginPath(); for (const k of [0.34, 0.66]) for (let i = 0; i < 4; i++) { const a = at2(q[i], k), b = at2(q[(i + 1) % 4], k), m = [lerp((a[0] + b[0]) / 2, O[0], 0.24), lerp((a[1] + b[1]) / 2, O[1], 0.24)]; g.moveTo(a[0], a[1]); g.quadraticCurveTo(m[0], m[1], b[0], b[1]); } g.lineWidth = 2; g.stroke();
    // whoever built it has moved in
    const k = smooth(0.2, 0.8, 0.5 + 0.5 * Math.sin(t * 0.55)), [x, y] = at2(q[1], 0.1 + 0.26 * k), w = Math.sin(t * 9) * 1.2 * (k > 0.02 && k < 0.98 ? 1 : 0); g.beginPath(); for (const s of [-1, 1]) for (const a of [-7, -2, 3, 8]) { g.moveTo(x, y); g.quadraticCurveTo(x + s * 7, y + a - 4 + w * s, x + s * 10, y + a + 3 - w * s); } g.lineWidth = 1.9; g.stroke(); dot(g, x, y + 2, 4.8, 6, C.ink); dot(g, x - 1.6, y - 0.6, 1.2, 1.2, C.pale); dot(g, x + 1.6, y - 0.6, 1.2, 1.2, C.pale);
  }
  const band = (g, w, h, color) => { for (const [e, c] of [[4, C.ink], [0, color]]) { g.beginPath(); g.moveTo(-w - e, -h * 0.5 - e); g.quadraticCurveTo(0, -h * 0.5 - 5 - e, w + e, -h * 0.5 - e); g.lineTo(w + 1 + e, h * 0.5 + e); g.quadraticCurveTo(0, h * 0.5 - 4 + e, -w - 1 - e, h * 0.5 + e); g.closePath(); g.fillStyle = c; g.fill(); } };
  /* a shirt, ironed */
  function folds(g, j1, j2) { const dx = j2[0] - j1[0], dy = j2[1] - j1[1], l = Math.hypot(dx, dy) || 1, u = dx / l, v = dy / l, P = (a, b) => [j1[0] + u * a - v * b, j1[1] + v * a + u * b]; for (const [a, n] of [[26, 22], [48, 15], [82, 20]]) line(g, [[...P(a, -26), 5], [...P(a + 5, -26 + n * 0.5), 3.4], [...P(a + 14, -26 + n), 0.5]], C.ink); }
  /* one stroke for every day it has been up. He ran out of wall */
  function tally(g, j1, j2) {
    const dx = j2[0] - j1[0], dy = j2[1] - j1[1], l = Math.hypot(dx, dy); if (l < 150) return; g.save(); g.translate(j1[0], j1[1]); g.rotate(Math.atan2(dy, dx) + Math.PI); g.translate(-l, 0);
    for (let i = 0, n = Math.min(5, Math.floor((l - 70) / 52)); i < n; i++) { const x = l - 62 - (n - i) * 52 + 14 + hash(i * 9) * 3, q = hash(i * 5 + 1) * 1.6; for (let m = 0; m < (i === n - 1 ? 2 : 4); m++) line(g, [[x + m * 8.2 + 2, -17 + q, 1], [x + m * 8.2 + hash(i * 4 + m) * 1.4, -7, 4], [x + m * 8.2 - 1, 4 + q, 0.8]], C.ink); if (i < n - 1) line(g, [[x - 7, 1 + q, 0.8], [x + 12, -7, 4], [x + 32, -15 + q, 0.8]], C.ink); } g.restore();
  }
  /* so that is why it is up. It is all written on there */
  function answers(g) { g.save(); g.scale(-1, 1); g.fillStyle = C.ink; g.font = '13px Hand'; g.textAlign = 'center'; g.textBaseline = 'middle'; ['x = 7', '1066', 'H2O'].forEach((w, i) => g.fillText(w, (i % 2 ? 3 : -2), -43 + i * 12.6)); g.restore(); }

  /* ================================================================ APPLE
     His other hand never lets go of it. It stands on the corner of your page to be polished, and leaves as soon as your thumb comes near.
     Local space of everything here: the middle of the apple is 0,0 and it is 50 units round */
  /* a very small Percy who has never learned to be polite. m: [brow (+ angry), mouth (- down), open, tears, eyes shut] */
  function truth(g, t, x, y, k, m, trim) {
    const [br, mo, op, te, sh] = m; at(g, x, y, 0.05, k, () => {
      for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 2, 27); g.lineTo(d * 15, 21); g.lineTo(d * 14, 34); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = trim; g.fill(); }
      for (const d of [-1, 1]) { dot(g, d * 20.5, 1, 5.6, 6.8, C.ink); dot(g, d * 20, 0.6, 3.4, 4.6, C.pale); } dot(g, 0.8, 1.2, 21.6, 25, C.ink); dot(g, 0, 0, 19.4, 22.6, C.pale);
      g.save(); g.beginPath(); g.ellipse(0, 0, 19.4, 22.6, 0, 0, TAU); g.clip(); g.fillStyle = C.ink; g.beginPath(); g.moveTo(-26, -30); g.lineTo(26, -30); g.lineTo(26, -1); g.quadraticCurveTo(17, -13, 7, -13); g.quadraticCurveTo(-13, -12, -26, 4); g.fill(); g.fillStyle = C.accent; g.beginPath(); g.moveTo(-26, -30); g.lineTo(5, -30); g.lineTo(5.6, -15); g.quadraticCurveTo(-12, -14.6, -26, 0); g.fill(); g.beginPath(); g.moveTo(8, -30); g.lineTo(26, -30); g.lineTo(26, -4); g.quadraticCurveTo(17, -15, 8.4, -15); g.fill(); g.restore();
      for (const d of [-1, 1]) {
        if (sh > 0.5) line(g, [[d * 13, 2, 1], [d * 8, -1.6, 3], [d * 3.4, 2, 1]], C.ink); else { dot(g, d * 8.2, 0, 5.7, 5.9, C.ink); dot(g, d * 8.2, 0, 3.9, 4.1, C.pale); dot(g, d * 8.2, 0.8, 1.9, 1.9, C.ink); }
        line(g, [[d * 14.4, -7.4 - br * 1.4, 1.2], [d * 8.4, -8 + br * 1.2, 3], [d * 2.6, -7.6 + br * 3.6, 1.8]], C.ink);
        if (te > 0.3) { const u = (t * 0.9 + (d > 0 ? 0.5 : 0)) % 1; F.drop(g, d * (9 + u * 3), 6 + u * 15, 2.9 * Math.min(1, u * 5) * te, Math.PI / 2, C.pale, C.ink); }
      }
      if (op > 0.12) { const h = 3 + op * 7, w = 7 + Math.abs(mo) * 1.6, y = 12 - mo * 1.4; g.fillStyle = C.ink; g.beginPath(); g.moveTo(-w, y - mo * 2.4); g.quadraticCurveTo(0, y + mo * 2.4, w, y - mo * 2.4); g.quadraticCurveTo(w * 0.9, y + h * 1.25, 0, y + h * 1.25); g.quadraticCurveTo(-w * 0.9, y + h * 1.25, -w, y - mo * 2.4); g.fill(); if (op > 0.45) dot(g, 0, y + h * 0.95, w * 0.42, h * 0.26, C.deep); }
      else line(g, [[-8, 13.4 - mo * 3, 1.2], [0, 13.4 + mo * 2.4, 3.2], [8, 13.4 - mo * 3, 1.2]], C.ink);
    });
  }
  /* the thing itself. It turns, but the light on it and what you see in it do not */
  function apple(g, t, M, rot, x = -4, y = 10) {
    at(g, 0, 0, rot, 1, () => { K.stem.fill(g, C.ink); K.leaf.draw(g, M.e > 0.46 ? C.accent : C.hot, C.ink); K.leafLn.fill(g, C.ink); K.apple.draw(g, M.fruit, C.ink); K.apple.within(g, () => { g.rotate(-rot); K.appleSh.fill(g, C.ink); g.fillStyle = C.pale; slab(g, -47, -4, 8, 25, 6); slab(g, -35, -6, 3.6, 25, 6); }); K.dimple.fill(g, C.ink); });
    if (M.p.sink < 200) truth(g, t, x, y, 0.99, M.p.tr, M.trim); else if (t % 2.6 < 0.4) star4(g, -38, -18, 20 * Math.sin((t % 2.6) / 0.4 * Math.PI));      // nobody there any more
  }
  const nail = (g, x, y, a, k = 1) => at(g, x, y, a, k, () => { dot(g, 0, 0, 5.8, 6.8, C.ink); dot(g, 0, 0.5, 4, 5, C.pale); });
  const SKN = { w: [1.8, 5], ink: C.ink, blunt: 1.1 }, SKR = { ...SKN, round: 1 };
  function cloth(g, q, coat, sd = 12) { tube(g, q, coat, { w: [2.4, 7.5], ink: C.ink, round: 1, blunt: 0.04, inside: (c, s, N) => F.combed(c, s, N, 0.08, C.ink, sd) }); }
  function cufflink(g, x, y, a, k) { at(g, x, y, a, k, () => { band(g, 26, 15, C.pale); dot(g, 13, 1, 4.6, 4.6, C.ink); dot(g, 12.6, 0.6, 2.8, 2.8, C.accent); }); }
  /* on the page: a yellow duster and a circular motion. work 0..1, away 0..1 the hand has gone without it */
  function rub(g, t, M, work, away) {
    const q = Math.sin(t * 8.6) * 6.5 * work, u = Math.cos(t * 8.6) * 1.8 * work; apple(g, t, M, away > 0.5 ? Math.sin((away - 0.5) * 16) * 0.09 * (1 - away) * 2 : 0, -4, 12); if (away >= 1) return;
    g.save(); g.translate(q - 210 * away * away, u - 40 * Math.sin(away * Math.PI) + 60 * away); K.cloth.draw(g, C.accent, C.ink); K.clothLn.fill(g, C.ink);
    cloth(g, [[M.elbow[0] - M.at[0], M.elbow[1] - M.at[1], 98], [-122, -12, 84], [-76, -60, 57]], M.coat);
    tube(g, [[30, -78, 26], [58, -63, 24], [65, -36, 19]], C.pale, SKN); line(g, [[52, -62, 0.5], [59, -58, 2.4], [64, -52, 0.5]], C.ink); nail(g, 64.4, -37, 0.16);
    for (let i = 3; i >= 0; i--) { const x = -37 + i * 23, l = [-34, -27, -26, -32][i]; tube(g, [[x + 3, -70, 25], [x + 1, -52, 25], [x - 1, l, 20]], C.pale, SKN); nail(g, x - 1, l, 0.02 * (i - 1.5)); }
    K.back.draw(g, C.pale, C.ink); for (const [x, y] of [[-37, -76], [-14, -78], [9, -76], [30, -70]]) line(g, [[x - 6, y - 14, 0.6], [x - 1, y - 4, 3.4], [x + 5, y, 0.8]], C.ink); cufflink(g, -70, -70, 0.86, 1.1);
    g.restore();
    if (work > 0.5 && t % 1.9 < 0.4) star4(g, -40, -8, 17 * Math.sin((t % 1.9) / 0.4 * Math.PI));
  }
  /* shoulder, elbow, wrist. Most of the time the elbow is under the desk and nobody sees it */
  function armTo(g, M, w) {
    const { p, coat } = M, e = p.el, o = { w: [2.4, 7.5], ink: C.ink, round: 1, blunt: 0.9 }; if (p.grip > 2.5) upper(g, M);
    tube(g, [[e[0], e[1], 86], [lerp(e[0], w[0], 0.5) - 5, lerp(e[1], w[1], 0.5) + 3, 76], [w[0], w[1], 53]], coat, { ...o, blunt: 0.04, inside: (c, s, N) => F.combed(c, s, N, lerp(0.52, 0.08, smooth(-10, 56, e[1])), C.ink, 12) });          // with the elbow above the desk it is one arm, not two pieces with the night in between
  }
  const upper = (g, M, e = M.p.el) => { const { p, coat } = M, a = Math.min(1, Math.hypot(e[0] - p.body[0] + 112, e[1] - p.body[1] + 26) / 60); tube(g, [[p.body[0] - 112, p.body[1] - 24, 90], [lerp(p.body[0] - 112, e[0], a), lerp(p.body[1] - 24, e[1], a), 86]], coat, { w: [2.4, 7.5], ink: C.ink, round: 1, blunt: 0.9, inside: (c, s, N) => F.combed(c, s, N, 0.14, C.ink, 14) }); };
  /* in the hand, in its napkin */
  function hold(g, t, M, x, y, rot, size, roll = 0) {
    const up = rot; rot += roll; const { p, coat } = M, c = Math.cos(rot), d = Math.sin(rot), wx = x + (4 * c - 92 * d) * size, wy = y + (4 * d + 92 * c) * size, k = p.crush, sq = Stage.calm ? 0 : Math.sin(t * 53) * 0.02 * k;
    armTo(g, M, [wx - d * 6, wy + c * 6]);
    at(g, x, y, rot, size, () => { tube(g, [[4, 98, 42], [3, 66, 56], [-2, 34, 74]], C.pale, { w: [2.2, 6], ink: C.ink, blunt: 0.8 }); K.clothLow.draw(g, C.accent, C.ink); K.clothLowLn.fill(g, C.ink); });
    at(g, x, y, 0, size * (1 - 0.17 * k + sq), () => apple(g, t, M, up, 1, 9), size * (1 + 0.05 * k - sq));
    at(g, x, y, rot, size, () => {
      for (let i = 3; i >= 0; i--) { const a = 3.56 - i * 0.37, r = 62 - 13 * k, u = Math.cos(a), v = Math.sin(a), b = a + 0.12, n = r - 33 - k * 4; tube(g, [[u * r, v * r + 6, 23], [u * (r - 13), v * (r - 13) + 4, 23], [Math.cos(b) * (n + 3), Math.sin(b) * (n + 3) + 3, 18]], C.pale, SKR); nail(g, Math.cos(b) * (n + 3) + 1, Math.sin(b) * (n + 3) + 3, b - Math.PI * 0.5, 0.92); }
      tube(g, [[16, 90, 34], [42 - 6 * k, 58, 30], [55 - 14 * k, 27, 25], [47 - 13 * k, 0, 19]], C.pale, SKN); line(g, [[47 - 14 * k, 26, 0.5], [54 - 14 * k, 23, 2.4], [61 - 14 * k, 25, 0.5]], C.ink); nail(g, 47 - 13 * k, 0.6, -0.3, 0.95); cufflink(g, 4, 90, 0, 0.98);
      if (k > 0.35) { for (const [a, l] of [[-2.2, 26], [-1.1, 30], [0.2, 22]]) line(g, [[Math.cos(a) * 46, Math.sin(a) * 42, 6 * k], [Math.cos(a + 0.2) * (46 - l * 0.6), Math.sin(a + 0.2) * (42 - l * 0.6), 4 * k], [Math.cos(a - 0.1) * (46 - l), Math.sin(a - 0.1) * (42 - l), 0.6]], C.ink); for (let i = 0; i < 5; i++) { const u = (t * 1.6 + i * 0.2) % 1, a = -2.7 + i * 0.55; F.drop(g, Math.cos(a) * (50 + u * 46), Math.sin(a) * (46 + u * 40) + u * u * 90, 6.4 * k * (1 - u * 0.6), a + u * 1.6, C.accent, C.ink); } }
    });
  }
  const pageElbow = () => { const q = corner(84, -23); return [q.x - 146, 34]; };
  /* page: is it the drawing over the page that asks, or the one behind it */
  // on its way to the page the hand rolls round the apple, from under it to on top of it
  function fruit(g, t, s, M, page) {
    const { p, A } = M, q = corner(84, -23), on = clamp(p.page) * (p.gift ? 1 : 1 - smooth(0, 1, s.lift)); if ((on > 0.5) !== page || p.bite > 0.5 && page) return;
    const x = lerp(p.ap[0], q.x, on), y = lerp(p.ap[1], q.y, on) - Math.sin(on * Math.PI) * 24;
    if (page) { M.at = [x, y]; M.elbow = pageElbow(); at(g, x, y - (p.gift ? 0 : M.breath * 0.6), 0, 1, () => rub(g, t, M, p.gift ? 0 : (1 - Math.min(1, A.off * 1.4)) * (1 - 0.8 * M.load) * (M.idle ? 1 : 0.4), p.leave)); return; }
    if (p.grip < 1.5) { const r = M.idle && !(M.load > 0.4) ? Math.sin(t * 9) * (t % 3.3 < 1.9 ? 1 : 0.06) : 0; hold(g, t, M, x + r * 2.4, y - M.breath + r * 4.5, p.ap[2] + r * 0.05, p.ap[3], 1.25 * smooth(0, 0.5, on)); return; }
    // nothing in it for the moment
    const [hx, hy, ha] = p.hd, c = Math.cos(ha), d = Math.sin(ha); armTo(g, M, [hx - d * 12, hy + c * 12]);
    if (p.grip < 2.5) { at(g, hx, hy, ha, 1.04, () => { g.scale(-1, 1); F.hand(g, H.open, SKIN, { shade: false }); roots(g, H.open); }); cufflink(g, hx, hy, ha, 1); at(g, p.ap[0], p.ap[1], 0, p.ap[3], () => apple(g, t, M, p.ap[2])); }
    else { at(g, hx, hy, ha, 1.08, () => F.hand(g, { curl: [0.5, 0.54, 0.56, 0.62], spread: 0.35, thumb: -0.75, tuck: 0.5, lean: 0 }, SKIN, { back: true, shade: false })); cufflink(g, hx, hy, ha, 1); }
  }
  function studentHand(g, t, s) {
    const M = K.now || (K.now = moment(t, s)); g.save(); if (!M.p.gift) g.translate(0, M.p.sink); fruit(g, t, s, M, true); if (M.p.over) { slapped(g, t, s, M); forearm(g, t, M, true); if (s.mood === 'attack') for (const at of SLAP.ding) { const u = (s.moodT - at) / 0.15; if (u >= 0 && u < 1) star4(g, M.w[0] + Math.sin(M.p.hr) * 132, M.w[1] - Math.cos(M.p.hr) * 132, 46 * Math.sin((0.35 + 0.65 * u) * Math.PI), C.accent); } } g.restore();
  }
  /* what the desk does when that comes down on it: two frames of everything, then it falls together */
  function slapped(g, t, s, M) {
    const u = s.mood === 'attack' ? s.moodT - SLAP.down + 0.015 : -1; if (u < 0 || u > 0.36) return; const a = M.p.hr, x = M.w[0] + Math.sin(a) * 74, y = M.w[1] - Math.cos(a) * 74, k = u < 0.05 ? 1.2 : u < 0.16 ? 1 : 1 - Math.pow((u - 0.16) / 0.2, 1.5), T = Math.floor(t * 15); if (k < 0.04) return;
    for (const [r, c, n, d] of [[176, C.ink, 13, 0], [140, C.accent, 13, 0], [96, C.pale, 9, 4]]) { if (c === C.pale && u > 0.16) continue; g.beginPath(); for (let i = 0; i < n * 2; i++) { const b = i / (n * 2) * TAU + 0.2, q = (i % 2 ? r * 0.62 : r * (1 + 0.28 * hash(i * 7 + T + d))) * k; g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q * 0.72); } g.closePath(); g.fillStyle = c; g.fill(); }
  }

  /* ================================================================ TWIST  (page space)
     A gold star is pinned through the middle of the page, and a dotted line turns on it like the needle of a compass: blue on your side, red
     on his. As long as a finger is on a square it shows where his O will be.
       a.cells   [0] the square of your X, [1] his, if the rules want it somewhere else than straight across. More pairs are fine. Without any: the square under the finger
       a.stage   'aim' a finger is wondering, 'set' your X stands and his O is still to come, 'fire' he writes it now. Without it: 'aim' with a finger, 'set' with cells
       a.x0 y0 size rows cols    where the squares are        a.fired  the same as 'fire' */
  const BLUE = '#1729b4', RED = '#d3231b', SHEET = '#f7f1e3', needle = { an: 0, l: 0, va: 0, vl: 0, last: -9, key: '', born: 0, seen: 0 };
  function twist(g, t, a) {
    if (a.x0 === undefined) return; const z = a.size, cx = a.x0 + z * a.cols / 2, cy = a.y0 + z * a.rows / 2, st = BT.Board && BT.Board.state, P = st && st.preview, n = needle, k = z / 86;
    const cell = (r, c) => ({ r, c, x: a.x0 + z * (c + 0.5), y: a.y0 + z * (r + 0.5) }), over = (q) => cell(a.rows - 1 - q.r, a.cols - 1 - q.c), who = (q) => { if (q.mark !== undefined) return q.mark; try { const m = st.on.get((q.r + 1) * 20 + q.c + 1); return m ? m.who : null; } catch (e) { return null; } };
    const pairs = []; for (const q of a.cells || []) { const c = q.x === undefined ? { ...cell(q.r, q.c), mark: q.mark } : q, l = pairs[pairs.length - 1]; if (l && !l[1]) { l[1] = c; continue; } pairs.push([c, null]); } if (!pairs.length && P) pairs.push([cell(P.r, P.c), null]);
    const stage = a.stage || (a.fired ? 'fire' : (a.cells || []).length ? 'set' : P ? 'aim' : 'rest'); if (pairs.length) n.mem = { q: pairs[0], t }; else if (stage === 'fire' && n.mem && t - n.mem.t < 5) pairs.push(n.mem.q);      // he remembers where you were
    const dt = clamp(t - n.last, 0, 0.05), fresh = t - n.last > 0.4 || t < n.last; n.last = t;
    const key = stage + pairs.map(([q]) => q.r + ',' + q.c).join(); if (key !== n.key) { if (stage === 'fire' || !n.key.endsWith(pairs.map(([q]) => q.r + ',' + q.c).join())) n.born = t; n.key = key; } const age = t - n.born;
    pairs.forEach(([q, o], i) => { const to = o || over(q); if (i) line2(g, t, a, q, to, stage, age, k, who, cx, cy, null); });
    /* the first line is the needle itself: it swings over from where it was, and a little too far */
    const [q, o] = pairs[0] || [null, null], to = q ? o || over(q) : null, goal = q ? Math.atan2(q.y - cy, q.x - cx) : n.an + 0.3, len = q ? Math.hypot(q.x - cx, q.y - cy) : z * 0.36; let da = goal - n.an; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
    if (fresh) { n.an = q ? goal : -0.6; n.l = len; n.va = n.vl = 0; } else for (let i = 0, h = dt / 3; i < 3; i++) { n.va += (da * (q ? 420 : 3) - n.va * (q ? 24 : 5)) * h; n.an += n.va * h; da -= n.va * h; n.vl += ((len - n.l) * 460 - n.vl * 34) * h; n.l += n.vl * h; }
    if (q) line2(g, t, a, q, to, stage, age, k, who, cx, cy, n); else for (const d of [-1, 1]) for (let i = 1; i < 3; i++) pip(g, cx + Math.cos(n.an) * d * (10 + i * 9) * k, cy + Math.sin(n.an) * d * (10 + i * 9) * k, 2.7 * k, C.ink);
    // the pin
    const spin = stage === 'fire' ? TAU * smooth(0, 0.4, age) : 0, s = k * (1 + (stage === 'fire' ? 0.5 * Math.exp(-age * 5) : 0) + 0.05 * Math.sin(t * 3)); at(g, cx, cy, n.an + spin, s, () => { for (const [r, c] of [[17.5, C.ink], [12.6, C.accent]]) { g.beginPath(); for (let i = 0; i < 10; i++) { const b = i / 10 * TAU, m = i % 2 ? r * 0.5 : r; g.lineTo(Math.cos(b) * m, Math.sin(b) * m); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 2.4; g.strokeStyle = c; g.stroke(); g.fillStyle = c; g.fill(); } dot(g, 0, 0, 2.6, 2.6, C.ink); });
  }
  const pip = (g, x, y, r, c) => { dot(g, x, y, r + 1.9, r + 1.9, SHEET); dot(g, x, y, r, r, c); };
  /* from your square through the pin to his. n: the needle, while it is still swinging */
  function line2(g, t, a, q, to, stage, age, k, who, cx, cy, n) {
    const z = a.size, L = Math.hypot(q.x - cx, q.y - cy), fire = stage === 'fire', set = stage === 'set', same = L < 2 && Math.hypot(to.x - cx, to.y - cy) < 2, taken = !same && !fire && !!who(to);
    if (same) { ring2(g, t, cx, cy, z * 0.41 * outBack(clamp(age / 0.2)), RED, k); at(g, cx + z * 0.6, cy - z * 0.6, 0.12, 1.25 * k * outBack(clamp((age - 0.08) / 0.2)), () => tag(g, '?')); return; }      // the middle has no opposite. He hates the middle
    const an = n ? n.an : Math.atan2(q.y - cy, q.x - cx), l1 = n ? n.l : L, l2 = Math.hypot(to.x - cx, to.y - cy) * (n ? n.l / (L || 1) : 1), a2 = n ? an + Math.PI + (Math.atan2(to.y - cy, to.x - cx) - Math.atan2(cy - q.y, cx - q.x)) : Math.atan2(to.y - cy, to.x - cx), step = 13.5 * k, run = Stage.calm ? 0.5 : (t * 1.5) % 1;
    const gone = fire ? 1 - smooth(0.55, 0.8, age) : 1, front = fire ? lerp(-l1, l2, clamp(age / 0.26)) : 1e4, dot1 = (d) => { const mine = d < 0, e = mine ? an : a2, r = Math.abs(d), x = cx + Math.cos(e) * r, y = cy + Math.sin(e) * r, near = Math.exp(-Math.pow((d - front) / (z * 0.3), 2)), b = (4.1 + (set ? 0.5 : 0) + 4.6 * near) * k * gone * Math.min(1, (r - 15 * k) / (6 * k)); if (b > 0.4) pip(g, x, y, b, mine ? BLUE : taken ? C.ink : RED); };
    for (let d = -l1 + z * 0.4 + run * step; d < l2 - z * (taken ? 0.56 : 0.45); d += step) if (fire && d > front + z * 0.2) break; else dot1(d);
    const ex = cx + Math.cos(a2) * l2, ey = cy + Math.sin(a2) * l2;
    if (taken) { const c = Math.cos(a2), s = Math.sin(a2), x = ex - c * z * 0.5, y = ey - s * z * 0.5; for (const [w, col] of [[9.5, SHEET], [5.4, C.ink]]) { g.lineCap = 'round'; g.lineWidth = w * k; g.strokeStyle = col; g.beginPath(); g.moveTo(x - s * z * 0.2, y + c * z * 0.2); g.lineTo(x + s * z * 0.2, y - c * z * 0.2); g.stroke(); } return; }      // somebody sits there already. Good
    const pop = fire ? 1 + 0.55 * Math.exp(-Math.max(0, age - 0.24) * 12) * (age > 0.2 ? 1 : 0) : outBack(clamp((age - 0.04) / 0.18)); if (pop * gone > 0.05) { ring2(g, t, ex, ey, z * 0.43 * pop * gone, RED, k); if (!fire || age > 0.22) at(g, ex + z * 0.33 * (to.c === a.cols - 1 ? -1 : 1), ey - z * 0.34, 0.1 * Math.sin(t * 7) + 0.08, k * pop * gone * (fire ? 1.3 : 1), () => tag(g, 'me')); }
  }
  /* a circle made with a pair of compasses */
  function ring2(g, t, x, y, r, c, k) { if (r < 2) return; const n = 16; for (const [w, col] of [[7, SHEET], [3.4, c]]) { g.lineWidth = w * k; g.strokeStyle = col; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < n; i++) { const a = (i + (Stage.calm ? 0 : t * 0.6 % 1)) / n * TAU; g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.arc(x, y, r, a, a + TAU / n * 0.45); } g.stroke(); } }
  function tag(g, str) { g.fillStyle = C.ink; g.beginPath(); g.moveTo(-17, -12); g.lineTo(17, -13); g.lineTo(18, 10); g.lineTo(2, 11); g.lineTo(-4, 18); g.lineTo(-6, 11); g.lineTo(-17, 11); g.fill(); g.fillStyle = C.accent; g.font = '19px Display'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(str, 0, -0.6); }

  /* ================================================================ */
  function build() { L = {}; buildRoom(); buildPercy(); L.room.paint(); K.sprites.forEach((s) => s.bake()); }          // the back of the board is painted in a quiet moment before anybody needs it
  function free() { if (!L) return; for (const k in L) L[k].free(); K.sprites.forEach((s) => s.free()); R = K = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.percy = { solo: true, palette: C, build, free, classroom, student, studentHand, twist };
})(window.BT = window.BT || {});
